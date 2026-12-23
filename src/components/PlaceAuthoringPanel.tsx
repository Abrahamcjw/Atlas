import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Download,
  Edit3,
  Link2,
  MapPin,
  Plus,
  Route as RouteIcon,
  Search,
  Trash2,
} from 'lucide-react';
import {
  deriveRouteGeometryFromStops,
  matchPlaceCandidates,
  type AuthoringCitation,
  type AuthoringPlace,
  type AuthoringRoute,
  type AuthoringSource,
  type CitationStance,
  type CitationTargetType,
  type DeleteBlockedResponse,
  type GeoPosition,
  type PlaceReferenceItem,
  type RouteStop,
} from '../../shared/index.js';
import {
  createProjectCitation,
  createProjectPlace,
  createProjectRoute,
  createProjectSource,
  deleteProjectCitation,
  deleteProjectPlace,
  deleteProjectRoute,
  fetchPlaceReferences,
  updateProjectPlace,
} from '../api/authoringClient.js';

export interface DraftStopInput {
  readonly clientKey: string;
  readonly placeId: string;
  readonly placeName: string;
  readonly rawCoordsText: string;
  readonly arrivalDateRaw: string;
  readonly eventsText: string;
}

interface PlaceAuthoringPanelProps {
  readonly projectId: string;
  readonly places: readonly AuthoringPlace[];
  readonly sources: readonly AuthoringSource[];
  readonly routes: readonly AuthoringRoute[];
  readonly citations: readonly AuthoringCitation[];
  readonly pendingCoords: GeoPosition | null;
  readonly draftStops: readonly DraftStopInput[];
  readonly onClearPendingCoords: () => void;
  readonly onAppendStop: (placeId: string) => void;
  readonly onUpdateDraftStop: (index: number, patch: Partial<DraftStopInput>) => void;
  readonly onRemoveStop: (index: number) => void;
  readonly onClearDraftStops: () => void;
  readonly onRefresh: () => Promise<boolean>;
  readonly onSelectRouteUid: (routeUid: string) => void;
}

type PanelTab = 'places' | 'routes' | 'citations';

const COORDS_ERROR = '请输入完整且有效的经纬度，例如 64.42, 39.77';

function parseCoordsInput(raw: string): GeoPosition | null | undefined {
  const cleaned = raw.trim();
  if (!cleaned) return null;
  const parts = /[,，]/.test(cleaned) ? cleaned.split(/[,，]/).map(part => part.trim()) : cleaned.split(/\s+/);
  const decimal = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i;
  if (parts.length !== 2 || !parts.every(part => decimal.test(part))) return undefined;
  const [lon, lat] = parts.map(Number);
  if (
    lon === undefined ||
    lat === undefined ||
    !Number.isFinite(lon) ||
    !Number.isFinite(lat) ||
    lon < -180 ||
    lon > 180 ||
    lat < -90 ||
    lat > 90
  ) {
    return undefined;
  }
  return [lon, lat];
}

export function PlaceAuthoringPanel({
  projectId,
  places,
  sources,
  routes,
  citations,
  pendingCoords,
  draftStops,
  onClearPendingCoords,
  onAppendStop,
  onUpdateDraftStop,
  onRemoveStop,
  onClearDraftStops,
  onRefresh,
  onSelectRouteUid,
}: PlaceAuthoringPanelProps) {
  const [tab, setTab] = useState<PanelTab>('places');
  const [notice, setNotice] = useState<{ readonly tone: 'info' | 'warn' | 'error'; readonly text: string } | null>(
    null,
  );
  const [busy, setBusy] = useState(false);

  // Place tab state
  const [placeQuery, setPlaceQuery] = useState('');
  const [newPlaceName, setNewPlaceName] = useState('');
  const [newPlaceNameEn, setNewPlaceNameEn] = useState('');
  const [newPlaceAliases, setNewPlaceAliases] = useState('');
  const [newPlaceCoordsText, setNewPlaceCoordsText] = useState('');
  const [editingPlaceId, setEditingPlaceId] = useState<string | null>(null);
  const [editCoordsText, setEditCoordsText] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [inspectedPlace, setInspectedPlace] = useState<{
    readonly place: AuthoringPlace;
    readonly references: readonly PlaceReferenceItem[];
  } | null>(null);
  const [deleteBlocked, setDeleteBlocked] = useState<DeleteBlockedResponse | null>(null);

  // Route tab state
  const [routeName, setRouteName] = useState('');
  const [startYear, setStartYear] = useState('');
  const [endYear, setEndYear] = useState('');
  const [connectionText, setConnectionText] = useState('');

  // Citation / Source tab state
  const [sourceTitle, setSourceTitle] = useState('');
  const [sourceAuthor, setSourceAuthor] = useState('');
  const [sourceYear, setSourceYear] = useState('');
  const [citTargetType, setCitTargetType] = useState<CitationTargetType>('route_stop');
  const [citTargetId, setCitTargetId] = useState('');
  const [citTargetField, setCitTargetField] = useState('');
  const [citSourceId, setCitSourceId] = useState('');
  const [citLocator, setCitLocator] = useState('');
  const [citQuote, setCitQuote] = useState('');
  const [citStance, setCitStance] = useState<CitationStance>('supporting');

  const placesById = useMemo(() => new Map(places.map((p) => [p.placeId, p])), [places]);

  const placeMatch = useMemo(
    () => matchPlaceCandidates(placeQuery, places),
    [placeQuery, places],
  );

  const visiblePlaces = placeQuery.trim() ? placeMatch.candidates : places;

  const builderStops: RouteStop[] = useMemo(
    () =>
      draftStops.map((s, idx) => ({
        routeUid: 'draft-preview',
        stopOrder: idx + 1,
        placeId: s.placeId,
        placeName: s.placeName,
        arrivalDateRaw: s.arrivalDateRaw.trim() || null,
        eventsText: s.eventsText,
        references: [],
      })),
    [draftStops],
  );

  const derived = useMemo(
    () => deriveRouteGeometryFromStops(builderStops, placesById),
    [builderStops, placesById],
  );

  const allStopsFlat = useMemo(
    () =>
      routes.flatMap((r) =>
        r.stops.map((s) => ({
          stopId: s.stopId,
          label: `《${r.name}》第 ${s.stopOrder} 站：${s.placeName}`,
        })),
      ),
    [routes],
  );

  const handleCreatePlace = async () => {
    const trimmed = newPlaceName.trim();
    if (!trimmed) return;
    const coordinates = pendingCoords ?? parseCoordsInput(newPlaceCoordsText);
    if (coordinates === undefined) {
      setNotice({ tone: 'error', text: COORDS_ERROR });
      return;
    }
    setBusy(true);
    setNotice(null);
    setDeleteBlocked(null);
    try {
      const aliases = newPlaceAliases
        .split(/[,，、;；]/)
        .map((s) => s.trim())
        .filter(Boolean);
      const created = await createProjectPlace(projectId, {
        name: trimmed,
        nameEn: newPlaceNameEn.trim() || null,
        aliases,
        coordinates,
      });
      const refreshed = await onRefresh();
      setNewPlaceName('');
      setNewPlaceNameEn('');
      setNewPlaceAliases('');
      setNewPlaceCoordsText('');
      onClearPendingCoords();
      setNotice({
        tone: refreshed ? 'info' : 'warn',
        text: !refreshed
          ? `已保存地点「${created.name}」，列表刷新失败。请重新加载页面查看。`
          : created.coordinates
          ? `已保存地点「${created.name}」，可随时被路线复用。`
          : `已暂存地点「${created.name}」（待补坐标），可先关联路线、稍后补录坐标。`,
      });
    } catch (err) {
      setNotice({ tone: 'error', text: err instanceof Error ? err.message : String(err) });
    } finally {
      setBusy(false);
    }
  };

  const handleStartEditPlace = (place: AuthoringPlace) => {
    setEditingPlaceId(place.placeId);
    setEditCoordsText(place.coordinates ? `${place.coordinates[0]}, ${place.coordinates[1]}` : '');
    setEditNotes(place.notes);
    setDeleteBlocked(null);
  };

  const handleSaveEditPlace = async (place: AuthoringPlace) => {
    const parsed = parseCoordsInput(editCoordsText);
    if (parsed === undefined) {
      setNotice({ tone: 'error', text: COORDS_ERROR });
      return;
    }
    setBusy(true);
    setNotice(null);
    try {
      const { impact } = await updateProjectPlace(projectId, place.placeId, {
        coordinates: parsed,
        notes: editNotes,
        expectedRevision: place.revision,
      });
      await onRefresh();
      setEditingPlaceId(null);

      const messages: string[] = [`已更新「${place.name}」`];
      if (impact.autoUpdatedRoutes.length > 0) {
        messages.push(`已同步更新 ${impact.autoUpdatedRoutes.length} 条自动连线路线`);
      }
      if (impact.reviewNeededRoutes.length > 0) {
        messages.push(
          `另有 ${impact.reviewNeededRoutes.length} 条手工调整曲线未覆盖，建议复核端点`,
        );
      }
      setNotice({
        tone: impact.reviewNeededRoutes.length > 0 ? 'warn' : 'info',
        text: `${messages.join('；')}。`,
      });
    } catch (err) {
      setNotice({ tone: 'error', text: err instanceof Error ? err.message : String(err) });
    } finally {
      setBusy(false);
    }
  };

  const handleInspectPlace = async (place: AuthoringPlace) => {
    setBusy(true);
    setDeleteBlocked(null);
    try {
      const res = await fetchPlaceReferences(projectId, place.placeId);
      setInspectedPlace({ place, references: res.references });
    } catch (err) {
      setNotice({ tone: 'error', text: err instanceof Error ? err.message : String(err) });
    } finally {
      setBusy(false);
    }
  };

  const handleDeletePlace = async (place: AuthoringPlace) => {
    setBusy(true);
    setNotice(null);
    setDeleteBlocked(null);
    try {
      const res = await deleteProjectPlace(projectId, place.placeId);
      if ('blocked' in res && res.blocked) {
        setDeleteBlocked(res);
      } else {
        await onRefresh();
        if (inspectedPlace?.place.placeId === place.placeId) {
          setInspectedPlace(null);
        }
        setNotice({ tone: 'info', text: `已移出未被引用的地点「${place.name}」。` });
      }
    } catch (err) {
      setNotice({ tone: 'error', text: err instanceof Error ? err.message : String(err) });
    } finally {
      setBusy(false);
    }
  };

  const handleSaveRoute = async () => {
    const trimmed = routeName.trim();
    if (!trimmed || draftStops.length === 0) return;
    const stops = [];
    for (const [index, stop] of draftStops.entries()) {
      const rawCoords = parseCoordsInput(stop.rawCoordsText);
      if (rawCoords === undefined) {
        setNotice({ tone: 'error', text: `第 ${index + 1} 站。${COORDS_ERROR}` });
        return;
      }
      stops.push({
        placeId: stop.placeId,
        rawCoords,
        arrivalDateRaw: stop.arrivalDateRaw.trim() || null,
        eventsText: stop.eventsText.trim(),
      });
    }
    setBusy(true);
    setNotice(null);
    try {
      const created = await createProjectRoute(projectId, {
        name: trimmed,
        startYear: startYear.trim() ? Number(startYear) : null,
        endYear: endYear.trim() ? Number(endYear) : null,
        connectionText: connectionText.trim(),
        stops,
      });
      await onRefresh();
      setRouteName('');
      setStartYear('');
      setEndYear('');
      setConnectionText('');
      onClearDraftStops();
      onSelectRouteUid(created.routeUid);
      setNotice({
        tone: 'info',
        text: created.isDrawablePolyline
          ? `已保存路线《${created.name}》到本机数据库，并按 ${created.stops.length} 站自动连线。`
          : `已保存路线《${created.name}》到本机数据库（当前有站待补坐标，补全后将自动连线）。`,
      });
    } catch (err) {
      setNotice({ tone: 'error', text: err instanceof Error ? err.message : String(err) });
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteRoute = async (route: AuthoringRoute) => {
    setBusy(true);
    setNotice(null);
    try {
      await deleteProjectRoute(projectId, route.routeUid);
      await onRefresh();
      setNotice({ tone: 'info', text: `已删除路线《${route.name}》。` });
    } catch (err) {
      setNotice({ tone: 'error', text: err instanceof Error ? err.message : String(err) });
    } finally {
      setBusy(false);
    }
  };

  const handleCreateSource = async () => {
    const trimmed = sourceTitle.trim();
    if (!trimmed) return;
    setBusy(true);
    setNotice(null);
    try {
      const created = await createProjectSource(projectId, {
        title: trimmed,
        author: sourceAuthor.trim(),
        year: sourceYear.trim(),
      });
      await onRefresh();
      setSourceTitle('');
      setSourceAuthor('');
      setSourceYear('');
      setCitSourceId(created.sourceId);
      setNotice({ tone: 'info', text: `已收录书目《${created.title}》。` });
    } catch (err) {
      setNotice({ tone: 'error', text: err instanceof Error ? err.message : String(err) });
    } finally {
      setBusy(false);
    }
  };

  const handleAttachCitation = async () => {
    if (!citTargetId || !citSourceId) return;
    setBusy(true);
    setNotice(null);
    try {
      const { deduplicated } = await createProjectCitation(projectId, {
        targetType: citTargetType,
        targetId: citTargetId,
        targetField: citTargetField,
        sourceId: citSourceId,
        locator: citLocator.trim(),
        quoteText: citQuote.trim(),
        stance: citStance,
      });
      await onRefresh();
      setCitLocator('');
      setCitQuote('');
      setNotice({
        tone: 'info',
        text: deduplicated ? '已存在相同书目与页码的出处记录，已自动去重。' : '已挂接出处到目标记录。',
      });
    } catch (err) {
      setNotice({ tone: 'error', text: err instanceof Error ? err.message : String(err) });
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteCitation = async (citationId: string) => {
    setBusy(true);
    try {
      await deleteProjectCitation(projectId, citationId);
      await onRefresh();
    } catch (err) {
      setNotice({ tone: 'error', text: err instanceof Error ? err.message : String(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <aside
      style={{
        position: 'fixed',
        top: 52,
        right: 12,
        bottom: 128,
        width: 430,
        maxWidth: 'calc(100vw - 24px)',
        background: '#ffffff',
        border: '1px solid var(--border)',
        borderRadius: 6,
        boxShadow: '0 8px 28px rgba(15, 23, 42, 0.14)',
        zIndex: 22,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
      }}
    >
      {/* Header */}
      <div
        style={{
          padding: '10px 14px',
          borderBottom: '1px solid var(--border)',
          background: '#f8fafc',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
        }}
      >
        <div>
          <div style={{ fontSize: 13.5, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
            <RouteIcon size={15} /> 史料录入与关联工作台
          </div>
          <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 2 }}>
            数据自动保存在本机数据库，刷新不丢失
          </div>
        </div>
        <a
          href={`/api/projects/${encodeURIComponent(projectId)}/export.json`}
          download={`${projectId}-authoring-backup.json`}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 4,
            fontSize: 11.5,
            padding: '4px 8px',
            borderRadius: 4,
            border: '1px solid var(--border)',
            background: '#ffffff',
            color: 'var(--ink)',
            textDecoration: 'none',
          }}
        >
          <Download size={12} /> 导出备份
        </a>
      </div>

      {/* Tabs */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr 1fr',
          borderBottom: '1px solid var(--border)',
          background: '#ffffff',
        }}
      >
        <button type="button" onClick={() => setTab('places')} style={tabBtnStyle(tab === 'places')}>
          <MapPin size={12} /> 地点库 ({places.length})
        </button>
        <button type="button" onClick={() => setTab('routes')} style={tabBtnStyle(tab === 'routes')}>
          <RouteIcon size={12} /> 路线 ({routes.length})
        </button>
        <button type="button" onClick={() => setTab('citations')} style={tabBtnStyle(tab === 'citations')}>
          <BookOpen size={12} /> 书目出处 ({citations.length})
        </button>
      </div>

      {/* Status Notice */}
      {notice && (
        <div
          style={{
            padding: '7px 12px',
            fontSize: 11.5,
            display: 'flex',
            alignItems: 'flex-start',
            gap: 6,
            background:
              notice.tone === 'error' ? '#fef2f2' : notice.tone === 'warn' ? '#fffbeb' : '#f0fdf4',
            color:
              notice.tone === 'error' ? '#991b1b' : notice.tone === 'warn' ? '#92400e' : '#166534',
            borderBottom: '1px solid var(--border)',
          }}
        >
          {notice.tone === 'info' ? <CheckCircle2 size={14} style={{ flexShrink: 0, marginTop: 1 }} /> : <AlertTriangle size={14} style={{ flexShrink: 0, marginTop: 1 }} />}
          <span>{notice.text}</span>
        </div>
      )}

      {/* Delete Blocked Friendly Reference List (Q19.02) */}
      {deleteBlocked && (
        <div
          style={{
            padding: '8px 12px',
            background: '#fffbeb',
            borderBottom: '1px solid #fde68a',
            fontSize: 11.5,
            color: '#92400e',
          }}
        >
          <div style={{ fontWeight: 700, marginBottom: 4 }}>{deleteBlocked.message}</div>
          <ul style={{ margin: '0 0 6px', paddingLeft: 18 }}>
            {deleteBlocked.references.map((ref) => (
              <li key={ref.id}>{ref.summary}</li>
            ))}
          </ul>
          <button
            type="button"
            onClick={() => setDeleteBlocked(null)}
            style={{ ...btnSecondary, height: 22, fontSize: 11 }}
          >
            我知道了
          </button>
        </div>
      )}

      {/* Body */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '12px 14px', fontSize: 12, display: 'flex', flexDirection: 'column', gap: 12 }}>
        {tab === 'places' && (
          <>
            {/* New Place Form */}
            <section style={cardStyle}>
              <div style={cardTitle}>新建地点（仅地名必填，坐标可先留空后补）</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <input
                  type="text"
                  value={newPlaceName}
                  onChange={(e) => setNewPlaceName(e.target.value)}
                  placeholder="地名，如：赫拉特、希瓦"
                  style={inputStyle}
                />
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                  <input
                    type="text"
                    value={newPlaceNameEn}
                    onChange={(e) => setNewPlaceNameEn(e.target.value)}
                    placeholder="外文名（可选，如 Herat）"
                    style={inputStyle}
                  />
                  <input
                    type="text"
                    value={newPlaceAliases}
                    onChange={(e) => setNewPlaceAliases(e.target.value)}
                    placeholder="历史别名（逗号分隔）"
                    style={inputStyle}
                  />
                </div>
                <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                  <input
                    type="text"
                    value={pendingCoords ? `${pendingCoords[0]}, ${pendingCoords[1]}` : newPlaceCoordsText}
                    onChange={(e) => {
                      if (pendingCoords) onClearPendingCoords();
                      setNewPlaceCoordsText(e.target.value);
                    }}
                    placeholder="经度, 纬度（可选，或点击左侧地图拾取）"
                    style={inputStyle}
                  />
                  <button
                    type="button"
                    disabled={busy || !newPlaceName.trim()}
                    onClick={() => void handleCreatePlace()}
                    style={btnPrimary}
                  >
                    <Plus size={12} /> 存入地点库
                  </button>
                </div>
              </div>
            </section>

            {/* Search & Disambiguation (Q19.01) */}
            <section style={cardStyle}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
                <Search size={13} color="#64748b" />
                <input
                  type="text"
                  value={placeQuery}
                  onChange={(e) => setPlaceQuery(e.target.value)}
                  placeholder="按中文、英文、俄文或别名查找已有地点…"
                  style={inputStyle}
                />
              </div>
              {placeQuery.trim() && (
                <div style={{ fontSize: 11, color: 'var(--muted)', marginBottom: 8 }}>
                  {placeMatch.status === 'exact_match' && placeMatch.exactPlace
                    ? `已精确匹配到「${placeMatch.exactPlace.name}」，可直接复用，无需重复建点。`
                    : placeMatch.status === 'ambiguous'
                      ? `找到 ${placeMatch.candidates.length} 个相近词条，请核对后选择复用或新建。`
                      : '地点库暂无此词条，可在上方直接新建。'}
                </div>
              )}

              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {visiblePlaces.map((p) => (
                  <div
                    key={p.placeId}
                    data-place-card={p.name}
                    style={{
                      padding: '7px 9px',
                      background: '#ffffff',
                      border: '1px solid var(--border)',
                      borderRadius: 4,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                      <div>
                        <strong>{p.name}</strong>
                        {p.nameEn && <span style={{ color: 'var(--muted)', marginLeft: 5 }}>{p.nameEn}</span>}
                        {!p.coordinates && (
                          <span
                            style={{
                              marginLeft: 6,
                              fontSize: 10.5,
                              padding: '1px 5px',
                              borderRadius: 3,
                              background: '#fef3c7',
                              color: '#92400e',
                            }}
                          >
                            待补坐标
                          </span>
                        )}
                      </div>
                      <span style={{ fontSize: 11, color: 'var(--muted)' }}>引用 {p.referenceCount}</span>
                    </div>

                    <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 2 }}>
                      {p.coordinates ? `坐标：${p.coordinates[0]}, ${p.coordinates[1]}` : '暂无坐标（不显示在地图上，可先建关联）'}
                      {p.aliases.length > 0 ? ` · 别名：${p.aliases.join('、')}` : ''}
                    </div>

                    {editingPlaceId === p.placeId ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 5, marginTop: 6 }}>
                        <input
                          type="text"
                          value={editCoordsText}
                          onChange={(e) => setEditCoordsText(e.target.value)}
                          placeholder="经度, 纬度（留空则标为待补坐标）"
                          style={inputStyle}
                        />
                        <input
                          type="text"
                          value={editNotes}
                          onChange={(e) => setEditNotes(e.target.value)}
                          placeholder="考证备注（可选）"
                          style={inputStyle}
                        />
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleSaveEditPlace(p)}
                            style={btnPrimary}
                          >
                            保存修改
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingPlaceId(null)}
                            style={btnSecondary}
                          >
                            取消
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginTop: 6 }}>
                        <button
                          type="button"
                          onClick={() => {
                            onAppendStop(p.placeId);
                            setTab('routes');
                          }}
                          style={btnSecondary}
                        >
                          + 加为途经站
                        </button>
                        <button
                          type="button"
                          onClick={() => handleStartEditPlace(p)}
                          style={btnSecondary}
                        >
                          <Edit3 size={11} /> {p.coordinates ? '改坐标' : '补坐标'}
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleInspectPlace(p)}
                          style={btnSecondary}
                        >
                          <Link2 size={11} /> 查关联
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleDeletePlace(p)}
                          style={{ ...btnSecondary, color: '#b91c1c' }}
                        >
                          <Trash2 size={11} /> 删除
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </section>

            {/* Cross-Referenced Reverse Lookup Panel */}
            {inspectedPlace && (
              <section style={{ ...cardStyle, background: '#eff6ff', borderColor: '#bfdbfe' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <strong style={{ fontSize: 12 }}>「{inspectedPlace.place.name}」的反向关联清单</strong>
                  <button
                    type="button"
                    onClick={() => setInspectedPlace(null)}
                    style={{ ...btnSecondary, height: 22, fontSize: 11 }}
                  >
                    收起
                  </button>
                </div>
                {inspectedPlace.references.length === 0 ? (
                  <div style={{ fontSize: 11.5, color: 'var(--muted)' }}>目前暂无路线或出处引用此地点。</div>
                ) : (
                  <ul style={{ margin: 0, paddingLeft: 18, fontSize: 11.5 }}>
                    {inspectedPlace.references.map((ref) => (
                      <li key={ref.id} style={{ marginBottom: 3 }}>
                        {ref.summary}
                        {ref.rawCoords ? ` · 史料原始坐标 (${ref.rawCoords[0]}, ${ref.rawCoords[1]})` : ''}
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            )}
          </>
        )}

        {tab === 'routes' && (
          <>
            {/* Quick place picker */}
            <section style={cardStyle}>
              <div style={cardTitle}>1. 点选地点加入途经顺序（不填日期也可自动连线）</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginBottom: 8 }}>
                {places.map((p) => (
                  <button
                    key={p.placeId}
                    type="button"
                    onClick={() => onAppendStop(p.placeId)}
                    style={btnSecondary}
                  >
                    <MapPin size={11} color="#25589c" /> {p.name}
                    {!p.coordinates ? '（待补）' : ''}
                  </button>
                ))}
              </div>

              {draftStops.length === 0 ? (
                <div style={{ fontSize: 11.5, color: 'var(--muted)' }}>
                  点击上方地点按钮或地图蓝点，按行程顺序添加至少 2 站。
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 8 }}>
                  {draftStops.map((s, idx) => (
                    <div
                      key={s.clientKey}
                      style={{
                        padding: '6px 8px',
                        background: '#ffffff',
                        border: '1px solid var(--border)',
                        borderRadius: 4,
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                        <strong>
                          第 {idx + 1} 站：{s.placeName}
                        </strong>
                        <button
                          type="button"
                          onClick={() => onRemoveStop(idx)}
                          style={{ border: 'none', background: 'transparent', color: 'var(--muted)', cursor: 'pointer' }}
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 5 }}>
                        <input
                          type="text"
                          value={s.rawCoordsText}
                          onChange={(e) => onUpdateDraftStop(idx, { rawCoordsText: e.target.value })}
                          placeholder="史料原坐标（可选，如 64.4167, 39.7667）"
                          style={{ ...inputStyle, height: 24, fontSize: 11 }}
                        />
                        <input
                          type="text"
                          value={s.arrivalDateRaw}
                          onChange={(e) => onUpdateDraftStop(idx, { arrivalDateRaw: e.target.value })}
                          placeholder="到访日期（可选，留空可连线）"
                          style={{ ...inputStyle, height: 24, fontSize: 11 }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <input
                  type="text"
                  value={routeName}
                  onChange={(e) => setRouteName(e.target.value)}
                  placeholder="路线名称，如：1820 梅延多夫使团赴布哈拉"
                  style={inputStyle}
                />
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                  <input
                    type="number"
                    value={startYear}
                    onChange={(e) => setStartYear(e.target.value)}
                    placeholder="起始年（可选，如 1820）"
                    style={inputStyle}
                  />
                  <input
                    type="number"
                    value={endYear}
                    onChange={(e) => setEndYear(e.target.value)}
                    placeholder="结束年（可选，如 1821）"
                    style={inputStyle}
                  />
                </div>
                <input
                  type="text"
                  value={connectionText}
                  onChange={(e) => setConnectionText(e.target.value)}
                  placeholder="简要脉络说明（可选）"
                  style={inputStyle}
                />
                <button
                  type="button"
                  disabled={busy || !routeName.trim() || draftStops.length === 0}
                  onClick={() => void handleSaveRoute()}
                  style={{
                    ...btnPrimary,
                    justifyContent: 'center',
                    opacity: !routeName.trim() || draftStops.length === 0 ? 0.5 : 1,
                  }}
                >
                  保存路线到库（{derived.resolvedStopCount} 站已定位
                  {derived.isDrawablePolyline ? ' · 自动连线' : ''}）
                </button>
              </div>
            </section>

            {/* Saved Routes List */}
            <section style={cardStyle}>
              <div style={cardTitle}>2. 已保存的路线（{routes.length} 条）</div>
              {routes.length === 0 ? (
                <div style={{ fontSize: 11.5, color: 'var(--muted)' }}>
                  尚无自建路线。按上方步骤点选地点保存后，刷新页面仍会保留。
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {routes.map((r) => (
                    <div
                      key={r.routeUid}
                      style={{
                        padding: '7px 9px',
                        background: '#ffffff',
                        border: '1px solid var(--border)',
                        borderRadius: 4,
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <strong>{r.name}</strong>
                        <button
                          type="button"
                          onClick={() => void handleDeleteRoute(r)}
                          style={{ ...btnSecondary, height: 22, color: '#b91c1c' }}
                        >
                          <Trash2 size={11} /> 删除
                        </button>
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 2 }}>
                        途经：{r.stops.map((s) => s.placeName).join(' → ') || '暂无站序'}
                        {r.needsGeometryReview ? ' · 建议复核手工曲线端点' : ''}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </>
        )}

        {tab === 'citations' && (
          <>
            {/* Add Source */}
            <section style={cardStyle}>
              <div style={cardTitle}>1. 书目与档案库（现有 {sources.length} 部）</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 5, marginBottom: 8 }}>
                <input
                  type="text"
                  value={sourceTitle}
                  onChange={(e) => setSourceTitle(e.target.value)}
                  placeholder="书名或档案卷宗名"
                  style={inputStyle}
                />
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 90px auto', gap: 5 }}>
                  <input
                    type="text"
                    value={sourceAuthor}
                    onChange={(e) => setSourceAuthor(e.target.value)}
                    placeholder="作者（可选）"
                    style={inputStyle}
                  />
                  <input
                    type="text"
                    value={sourceYear}
                    onChange={(e) => setSourceYear(e.target.value)}
                    placeholder="年份"
                    style={inputStyle}
                  />
                  <button
                    type="button"
                    disabled={busy || !sourceTitle.trim()}
                    onClick={() => void handleCreateSource()}
                    style={btnPrimary}
                  >
                    <Plus size={12} /> 收录
                  </button>
                </div>
              </div>
              <div style={{ fontSize: 11, color: 'var(--muted)' }}>
                已收录：{sources.map((s) => `${s.title}${s.year ? ` (${s.year})` : ''}`).join('；')}
              </div>
            </section>

            {/* Attach 4-level Citation */}
            <section style={cardStyle}>
              <div style={cardTitle}>2. 按具体对象或途经站挂接出处与页码</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                  <select
                    value={citTargetType}
                    onChange={(e) => {
                      setCitTargetType(e.target.value as CitationTargetType);
                      setCitTargetId('');
                    }}
                    style={inputStyle}
                  >
                    <option value="route_stop">具体途经站</option>
                    <option value="route">整条路线</option>
                    <option value="place">地点词条</option>
                  </select>
                  <select
                    value={citTargetField}
                    onChange={(e) => setCitTargetField(e.target.value)}
                    style={inputStyle}
                  >
                    <option value="">整条记录</option>
                    <option value="coordinates">坐标字段</option>
                    <option value="arrivalDateRaw">到访时间字段</option>
                    <option value="eventsText">经过事件字段</option>
                  </select>
                </div>

                <select
                  value={citTargetId}
                  onChange={(e) => setCitTargetId(e.target.value)}
                  style={inputStyle}
                >
                  <option value="">— 选择要挂接出处的对象 —</option>
                  {citTargetType === 'place' &&
                    places.map((p) => (
                      <option key={p.placeId} value={p.placeId}>
                        {p.name}
                      </option>
                    ))}
                  {citTargetType === 'route' &&
                    routes.map((r) => (
                      <option key={r.routeUid} value={r.routeUid}>
                        {r.name}
                      </option>
                    ))}
                  {citTargetType === 'route_stop' &&
                    allStopsFlat.map((s) => (
                      <option key={s.stopId} value={s.stopId}>
                        {s.label}
                      </option>
                    ))}
                </select>

                <select
                  value={citSourceId}
                  onChange={(e) => setCitSourceId(e.target.value)}
                  style={inputStyle}
                >
                  <option value="">— 选择来源书目 —</option>
                  {sources.map((s) => (
                    <option key={s.sourceId} value={s.sourceId}>
                      {s.title} {s.year ? `(${s.year})` : ''}
                    </option>
                  ))}
                </select>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 95px', gap: 6 }}>
                  <input
                    type="text"
                    value={citLocator}
                    onChange={(e) => setCitLocator(e.target.value)}
                    placeholder="页码/卷次，如 p. 112"
                    style={inputStyle}
                  />
                  <select
                    value={citStance}
                    onChange={(e) => setCitStance(e.target.value as CitationStance)}
                    style={inputStyle}
                  >
                    <option value="supporting">支持记载</option>
                    <option value="conflicting">史料冲突</option>
                    <option value="uncertain">尚待考证</option>
                  </select>
                </div>

                <input
                  type="text"
                  value={citQuote}
                  onChange={(e) => setCitQuote(e.target.value)}
                  placeholder="原文摘句或说明（可选）"
                  style={inputStyle}
                />

                <button
                  type="button"
                  disabled={busy || !citTargetId || !citSourceId}
                  onClick={() => void handleAttachCitation()}
                  style={{ ...btnPrimary, justifyContent: 'center' }}
                >
                  挂接出处
                </button>
              </div>
            </section>

            {/* Existing Citations */}
            <section style={cardStyle}>
              <div style={cardTitle}>3. 已挂接的出处（{citations.length} 条）</div>
              {citations.length === 0 ? (
                <div style={{ fontSize: 11.5, color: 'var(--muted)' }}>暂未挂接出处。</div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                  {citations.map((c) => (
                    <div
                      key={c.citationId}
                      style={{
                        padding: '6px 8px',
                        background: '#ffffff',
                        border: '1px solid var(--border)',
                        borderRadius: 4,
                        fontSize: 11.5,
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <strong>
                          《{c.sourceTitle}》{c.locator ? ` · ${c.locator}` : ''}
                        </strong>
                        <button
                          type="button"
                          onClick={() => void handleDeleteCitation(c.citationId)}
                          style={{ border: 'none', background: 'transparent', color: 'var(--muted)', cursor: 'pointer' }}
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                      <div style={{ color: 'var(--muted)', marginTop: 2 }}>
                        对象：{c.targetType}
                        {c.targetField ? ` / ${c.targetField}` : ''} · 立场：{c.stance}
                      </div>
                      {c.quoteText && <div style={{ marginTop: 2 }}>「{c.quoteText}」</div>}
                    </div>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </aside>
  );
}

function tabBtnStyle(active: boolean): React.CSSProperties {
  return {
    height: 34,
    border: 'none',
    borderBottom: active ? '2px solid #25589c' : '2px solid transparent',
    background: active ? '#f8fafc' : '#ffffff',
    color: active ? '#1d4ed8' : 'var(--muted)',
    fontSize: 11.5,
    fontWeight: active ? 700 : 500,
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    cursor: 'pointer',
  };
}

const cardStyle: React.CSSProperties = {
  padding: '10px 12px',
  background: '#f8fafc',
  border: '1px solid var(--border)',
  borderRadius: 5,
};

const cardTitle: React.CSSProperties = {
  fontSize: 11.5,
  fontWeight: 700,
  color: 'var(--ink)',
  marginBottom: 8,
};

const inputStyle: React.CSSProperties = {
  flex: 1,
  minWidth: 0,
  height: 28,
  padding: '0 8px',
  border: '1px solid #cbd5e1',
  borderRadius: 4,
  background: '#ffffff',
  fontSize: 12,
};

const btnPrimary: React.CSSProperties = {
  height: 28,
  padding: '0 10px',
  border: 'none',
  borderRadius: 4,
  background: '#25589c',
  color: '#ffffff',
  fontSize: 11.5,
  fontWeight: 600,
  display: 'inline-flex',
  alignItems: 'center',
  gap: 4,
  cursor: 'pointer',
};

const btnSecondary: React.CSSProperties = {
  height: 24,
  padding: '0 8px',
  border: '1px solid var(--border)',
  borderRadius: 4,
  background: '#ffffff',
  color: 'var(--ink)',
  fontSize: 11,
  display: 'inline-flex',
  alignItems: 'center',
  gap: 3,
  cursor: 'pointer',
};
