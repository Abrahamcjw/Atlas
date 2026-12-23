import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, BookOpen, CheckCircle2, Download, MapPin, Route as RouteIcon } from 'lucide-react';
import {
  matchPlaceCandidates,
  type AuthoringCitation,
  type AuthoringPlace,
  type AuthoringRoute,
  type AuthoringSource,
  type DeleteBlockedResponse,
  type GeoPosition,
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
import {
  COORDS_ERROR,
  parseCoordsInput,
  type DerivedDraftRoute,
  type DraftStopInput,
} from './authoring/authoringHelpers.js';
import {
  buttonStyle,
  deleteBlockedStyle,
  exportLinkStyle,
  noticeBannerStyle,
  panelAsideStyle,
  panelBodyStyle,
  panelHeaderStyle,
  tabButtonStyle,
  tabsBarStyle,
  type NoticeTone,
} from './authoring/authoringStyles.js';
import {
  CitationsTab,
  type CitationFormDraft,
  type SourceFormDraft,
} from './authoring/CitationsTab.js';
import {
  PlacesTab,
  type EditPlaceDraft,
  type InspectedPlaceState,
  type NewPlaceDraft,
} from './authoring/PlacesTab.js';
import { RoutesTab, type RouteFormDraft } from './authoring/RoutesTab.js';

interface PlaceAuthoringPanelProps {
  readonly projectId: string;
  readonly places: readonly AuthoringPlace[];
  readonly sources: readonly AuthoringSource[];
  readonly routes: readonly AuthoringRoute[];
  readonly citations: readonly AuthoringCitation[];
  readonly pendingCoords: GeoPosition | null;
  readonly draftStops: readonly DraftStopInput[];
  readonly derivedRoute: DerivedDraftRoute;
  readonly onClearPendingCoords: () => void;
  readonly onAppendStop: (placeId: string) => void;
  readonly onUpdateDraftStop: (index: number, patch: Partial<DraftStopInput>) => void;
  readonly onRemoveStop: (index: number) => void;
  readonly onClearDraftStops: () => void;
  readonly onRefresh: () => Promise<boolean>;
  readonly onSelectRouteUid: (routeUid: string) => void;
}

type PanelTab = 'places' | 'routes' | 'citations';

const INITIAL_NEW_PLACE_DRAFT: NewPlaceDraft = {
  name: '',
  nameEn: '',
  aliases: '',
  coordsText: '',
};

const INITIAL_ROUTE_DRAFT: RouteFormDraft = {
  name: '',
  startYear: '',
  endYear: '',
  connectionText: '',
};

const INITIAL_SOURCE_DRAFT: SourceFormDraft = {
  title: '',
  author: '',
  year: '',
};

const INITIAL_CITATION_DRAFT: CitationFormDraft = {
  targetType: 'route_stop',
  targetId: '',
  targetField: '',
  sourceId: '',
  locator: '',
  quoteText: '',
  stance: 'supporting',
};

export function PlaceAuthoringPanel({
  projectId,
  places,
  sources,
  routes,
  citations,
  pendingCoords,
  draftStops,
  derivedRoute,
  onClearPendingCoords,
  onAppendStop,
  onUpdateDraftStop,
  onRemoveStop,
  onClearDraftStops,
  onRefresh,
  onSelectRouteUid,
}: PlaceAuthoringPanelProps) {
  const [tab, setTab] = useState<PanelTab>('places');
  const [notice, setNotice] = useState<{ readonly tone: NoticeTone; readonly text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  // Lifted drafts so switching tabs preserves unsaved inputs across all 3 tabs
  const [placeQuery, setPlaceQuery] = useState('');
  const [newPlaceDraft, setNewPlaceDraft] = useState<NewPlaceDraft>(INITIAL_NEW_PLACE_DRAFT);
  const [editDraft, setEditDraft] = useState<EditPlaceDraft | null>(null);
  const [inspectedPlace, setInspectedPlace] = useState<InspectedPlaceState | null>(null);
  const [deleteBlocked, setDeleteBlocked] = useState<DeleteBlockedResponse | null>(null);

  const [routeDraft, setRouteDraft] = useState<RouteFormDraft>(INITIAL_ROUTE_DRAFT);
  const [sourceDraft, setSourceDraft] = useState<SourceFormDraft>(INITIAL_SOURCE_DRAFT);
  const [citationDraft, setCitationDraft] = useState<CitationFormDraft>(INITIAL_CITATION_DRAFT);

  // Clear hidden stale coordinate text once map click provides pendingCoords
  useEffect(() => {
    if (pendingCoords) {
      setNewPlaceDraft((prev) => (prev.coordsText ? { ...prev, coordsText: '' } : prev));
    }
  }, [pendingCoords]);

  const placeMatch = useMemo(() => matchPlaceCandidates(placeQuery, places), [placeQuery, places]);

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
    const trimmed = newPlaceDraft.name.trim();
    if (!trimmed) return;
    const coordinates = pendingCoords ?? parseCoordsInput(newPlaceDraft.coordsText);
    if (coordinates === undefined) {
      setNotice({ tone: 'error', text: COORDS_ERROR });
      return;
    }
    setBusy(true);
    setNotice(null);
    setDeleteBlocked(null);
    try {
      const aliases = newPlaceDraft.aliases
        .split(/[,，、;；]/)
        .map((s) => s.trim())
        .filter(Boolean);
      const created = await createProjectPlace(projectId, {
        name: trimmed,
        nameEn: newPlaceDraft.nameEn.trim() || null,
        aliases,
        coordinates,
      });
      const refreshed = await onRefresh();
      setNewPlaceDraft(INITIAL_NEW_PLACE_DRAFT);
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
    setEditDraft({
      placeId: place.placeId,
      coordsText: place.coordinates ? `${place.coordinates[0]}, ${place.coordinates[1]}` : '',
      notes: place.notes,
    });
    setDeleteBlocked(null);
  };

  const handleSaveEditPlace = async (place: AuthoringPlace) => {
    if (!editDraft) return;
    const parsed = parseCoordsInput(editDraft.coordsText);
    if (parsed === undefined) {
      setNotice({ tone: 'error', text: COORDS_ERROR });
      return;
    }
    setBusy(true);
    setNotice(null);
    try {
      const { impact } = await updateProjectPlace(projectId, place.placeId, {
        coordinates: parsed,
        notes: editDraft.notes,
        expectedRevision: place.revision,
      });
      const refreshed = await onRefresh();
      setEditDraft(null);

      const messages: string[] = [`已更新「${place.name}」`];
      if (impact.autoUpdatedRoutes.length > 0) {
        messages.push(`已同步更新 ${impact.autoUpdatedRoutes.length} 条自动连线路线`);
      }
      if (impact.reviewNeededRoutes.length > 0) {
        messages.push(`另有 ${impact.reviewNeededRoutes.length} 条手工调整曲线未覆盖，建议复核端点`);
      }
      if (!refreshed) {
        messages.push('列表刷新失败，请重新加载页面查看');
      }
      setNotice({
        tone: !refreshed || impact.reviewNeededRoutes.length > 0 ? 'warn' : 'info',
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
        const refreshed = await onRefresh();
        if (inspectedPlace?.place.placeId === place.placeId) {
          setInspectedPlace(null);
        }
        setNotice({
          tone: refreshed ? 'info' : 'warn',
          text: refreshed
            ? `已移出未被引用的地点「${place.name}」。`
            : `已移出地点「${place.name}」，列表刷新失败。请重新加载页面查看。`,
        });
      }
    } catch (err) {
      setNotice({ tone: 'error', text: err instanceof Error ? err.message : String(err) });
    } finally {
      setBusy(false);
    }
  };

  const handleSaveRoute = async () => {
    const trimmed = routeDraft.name.trim();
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
        startYear: routeDraft.startYear.trim() ? Number(routeDraft.startYear) : null,
        endYear: routeDraft.endYear.trim() ? Number(routeDraft.endYear) : null,
        connectionText: routeDraft.connectionText.trim(),
        stops,
      });
      const refreshed = await onRefresh();
      setRouteDraft(INITIAL_ROUTE_DRAFT);
      onClearDraftStops();
      onSelectRouteUid(created.routeUid);
      setNotice({
        tone: refreshed ? 'info' : 'warn',
        text: !refreshed
          ? `已保存路线《${created.name}》，列表刷新失败。请重新加载页面查看。`
          : created.isDrawablePolyline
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
      const refreshed = await onRefresh();
      setNotice({
        tone: refreshed ? 'info' : 'warn',
        text: refreshed
          ? `已删除路线《${route.name}》。`
          : `已删除路线《${route.name}》，列表刷新失败。请重新加载页面查看。`,
      });
    } catch (err) {
      setNotice({ tone: 'error', text: err instanceof Error ? err.message : String(err) });
    } finally {
      setBusy(false);
    }
  };

  const handleCreateSource = async () => {
    const trimmed = sourceDraft.title.trim();
    if (!trimmed) return;
    setBusy(true);
    setNotice(null);
    try {
      const created = await createProjectSource(projectId, {
        title: trimmed,
        author: sourceDraft.author.trim(),
        year: sourceDraft.year.trim(),
      });
      const refreshed = await onRefresh();
      setSourceDraft(INITIAL_SOURCE_DRAFT);
      setCitationDraft((prev) => ({ ...prev, sourceId: created.sourceId }));
      setNotice({
        tone: refreshed ? 'info' : 'warn',
        text: refreshed
          ? `已收录书目《${created.title}》。`
          : `已收录书目《${created.title}》，列表刷新失败。请重新加载页面查看。`,
      });
    } catch (err) {
      setNotice({ tone: 'error', text: err instanceof Error ? err.message : String(err) });
    } finally {
      setBusy(false);
    }
  };

  const handleAttachCitation = async () => {
    if (!citationDraft.targetId || !citationDraft.sourceId) return;
    setBusy(true);
    setNotice(null);
    try {
      const { deduplicated } = await createProjectCitation(projectId, {
        targetType: citationDraft.targetType,
        targetId: citationDraft.targetId,
        targetField: citationDraft.targetField,
        sourceId: citationDraft.sourceId,
        locator: citationDraft.locator.trim(),
        quoteText: citationDraft.quoteText.trim(),
        stance: citationDraft.stance,
      });
      const refreshed = await onRefresh();
      setCitationDraft((prev) => ({ ...prev, locator: '', quoteText: '' }));
      setNotice({
        tone: refreshed ? 'info' : 'warn',
        text: !refreshed
          ? '已挂接出处到目标记录，列表刷新失败。请重新加载页面查看。'
          : deduplicated
            ? '已存在相同书目与页码的出处记录，已自动去重。'
            : '已挂接出处到目标记录。',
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
      const refreshed = await onRefresh();
      if (!refreshed) {
        setNotice({ tone: 'warn', text: '已删除出处记录，列表刷新失败。请重新加载页面查看。' });
      }
    } catch (err) {
      setNotice({ tone: 'error', text: err instanceof Error ? err.message : String(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <aside style={panelAsideStyle}>
      {/* Header */}
      <div style={panelHeaderStyle}>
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
          style={exportLinkStyle}
        >
          <Download size={12} /> 导出备份
        </a>
      </div>

      {/* Tabs */}
      <div style={tabsBarStyle}>
        <button type="button" onClick={() => setTab('places')} style={tabButtonStyle(tab === 'places')}>
          <MapPin size={12} /> 地点库 ({places.length})
        </button>
        <button type="button" onClick={() => setTab('routes')} style={tabButtonStyle(tab === 'routes')}>
          <RouteIcon size={12} /> 路线 ({routes.length})
        </button>
        <button type="button" onClick={() => setTab('citations')} style={tabButtonStyle(tab === 'citations')}>
          <BookOpen size={12} /> 书目出处 ({citations.length})
        </button>
      </div>

      {/* Status Notice */}
      {notice && (
        <div style={noticeBannerStyle(notice.tone)}>
          {notice.tone === 'info' ? (
            <CheckCircle2 size={14} style={{ flexShrink: 0, marginTop: 1 }} />
          ) : (
            <AlertTriangle size={14} style={{ flexShrink: 0, marginTop: 1 }} />
          )}
          <span>{notice.text}</span>
        </div>
      )}

      {/* Delete Blocked Friendly Reference List (Q19.02) */}
      {deleteBlocked && (
        <div style={deleteBlockedStyle}>
          <div style={{ fontWeight: 700, marginBottom: 4 }}>{deleteBlocked.message}</div>
          <ul style={{ margin: '0 0 6px', paddingLeft: 18 }}>
            {deleteBlocked.references.map((ref) => (
              <li key={ref.id}>{ref.summary}</li>
            ))}
          </ul>
          <button
            type="button"
            onClick={() => setDeleteBlocked(null)}
            style={buttonStyle('secondaryCompact')}
          >
            我知道了
          </button>
        </div>
      )}

      {/* Body */}
      <div style={panelBodyStyle}>
        {tab === 'places' && (
          <PlacesTab
            places={places}
            placeQuery={placeQuery}
            placeMatch={placeMatch}
            newPlaceDraft={newPlaceDraft}
            pendingCoords={pendingCoords}
            editDraft={editDraft}
            inspectedPlace={inspectedPlace}
            busy={busy}
            onPlaceQueryChange={setPlaceQuery}
            onNewPlaceDraftChange={(patch) => setNewPlaceDraft((prev) => ({ ...prev, ...patch }))}
            onClearPendingCoords={onClearPendingCoords}
            onCreatePlace={() => void handleCreatePlace()}
            onStartEditPlace={handleStartEditPlace}
            onEditDraftChange={(patch) =>
              setEditDraft((prev) => (prev ? { ...prev, ...patch } : prev))
            }
            onCancelEditPlace={() => setEditDraft(null)}
            onSaveEditPlace={(place) => void handleSaveEditPlace(place)}
            onInspectPlace={(place) => void handleInspectPlace(place)}
            onCloseInspectedPlace={() => setInspectedPlace(null)}
            onDeletePlace={(place) => void handleDeletePlace(place)}
            onAppendStopAndSwitchToRoutes={(placeId) => {
              onAppendStop(placeId);
              setTab('routes');
            }}
          />
        )}

        {tab === 'routes' && (
          <RoutesTab
            places={places}
            routes={routes}
            draftStops={draftStops}
            routeDraft={routeDraft}
            derivedRoute={derivedRoute}
            busy={busy}
            onRouteDraftChange={(patch) => setRouteDraft((prev) => ({ ...prev, ...patch }))}
            onAppendStop={onAppendStop}
            onUpdateDraftStop={onUpdateDraftStop}
            onRemoveStop={onRemoveStop}
            onSaveRoute={() => void handleSaveRoute()}
            onDeleteRoute={(route) => void handleDeleteRoute(route)}
          />
        )}

        {tab === 'citations' && (
          <CitationsTab
            places={places}
            sources={sources}
            routes={routes}
            citations={citations}
            allStopsFlat={allStopsFlat}
            sourceDraft={sourceDraft}
            citationDraft={citationDraft}
            busy={busy}
            onSourceDraftChange={(patch) => setSourceDraft((prev) => ({ ...prev, ...patch }))}
            onCitationDraftChange={(patch) => setCitationDraft((prev) => ({ ...prev, ...patch }))}
            onCreateSource={() => void handleCreateSource()}
            onAttachCitation={() => void handleAttachCitation()}
            onDeleteCitation={(id) => void handleDeleteCitation(id)}
          />
        )}
      </div>
    </aside>
  );
}
