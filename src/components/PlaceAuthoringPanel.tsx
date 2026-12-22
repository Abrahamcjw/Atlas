import { useMemo, useState } from 'react';
import { MapPin, Plus, Route as RouteIcon, Trash2 } from 'lucide-react';
import { deriveRouteGeometryFromStops, findRoutesByPlaceId } from '../../shared/route-builder.js';
import type { GeoGeometry, GeoPosition, HistoricalRecord, PlaceEntity, RouteStop } from '../../shared/types.js';

interface PlaceAuthoringPanelProps {
  readonly places: readonly PlaceEntity[];
  readonly pendingCoords: GeoPosition | null;
  readonly savedStops: readonly RouteStop[];
  readonly savedRoutes: readonly HistoricalRecord[];
  readonly draftStops: readonly RouteStop[];
  readonly onAddPlace: (place: PlaceEntity) => void;
  readonly onAppendStop: (placeId: string) => void;
  readonly onRemoveStop: (stopOrder: number) => void;
  readonly onClearDraftStops: () => void;
  readonly onSaveDraftRoute: (name: string, startYear: number, endYear: number, geometry: GeoGeometry) => void;
}

export function PlaceAuthoringPanel({
  places,
  pendingCoords,
  savedStops,
  savedRoutes,
  draftStops,
  onAddPlace,
  onAppendStop,
  onRemoveStop,
  onClearDraftStops,
  onSaveDraftRoute,
}: PlaceAuthoringPanelProps) {
  const [newPlaceName, setNewPlaceName] = useState('');
  const [routeName, setRouteName] = useState('');
  const [startYear, setStartYear] = useState('1830');
  const [endYear, setEndYear] = useState('1832');
  const [inspectPlaceId, setInspectPlaceId] = useState<string>('');

  const placesById = useMemo(() => new Map(places.map((p) => [p.placeId, p])), [places]);

  const derived = useMemo(
    () => deriveRouteGeometryFromStops(draftStops, placesById),
    [draftStops, placesById],
  );

  const passingRoutes = useMemo(() => {
    if (!inspectPlaceId) return [];
    const uids = new Set(findRoutesByPlaceId(savedStops, inspectPlaceId));
    return savedRoutes.filter((r) => uids.has(r.uid));
  }, [inspectPlaceId, savedStops, savedRoutes]);

  const handleCreatePlace = () => {
    const trimmed = newPlaceName.trim();
    if (!trimmed || !pendingCoords) return;
    const placeId = `pl_${Date.now()}`;
    onAddPlace({
      placeId,
      projectId: 'great-game',
      name: trimmed,
      nameEn: null,
      coordinates: pendingCoords,
    });
    setNewPlaceName('');
  };

  const handleSaveRoute = () => {
    const trimmed = routeName.trim();
    if (!trimmed || !derived.isDrawablePolyline) return;
    onSaveDraftRoute(trimmed, Number(startYear) || 1830, Number(endYear) || 1832, derived.geometry);
    setRouteName('');
    onClearDraftStops();
  };

  return (
    <aside
      style={{
        position: 'fixed',
        top: 52,
        right: 12,
        bottom: 132,
        width: 390,
        maxWidth: 'calc(100vw - 24px)',
        background: '#ffffff',
        border: '1px solid var(--border)',
        borderRadius: 6,
        boxShadow: '0 8px 28px rgba(15, 23, 42, 0.12)',
        zIndex: 22,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
      }}
    >
      <div style={{ padding: '12px 14px', borderBottom: '1px solid var(--border)', background: '#f8fafc' }}>
        <div style={{ fontSize: 13.5, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
          <RouteIcon size={15} /> 地点连线建路（ADR-0027 实操）
        </div>
        <div style={{ fontSize: 11.5, color: 'var(--muted)', marginTop: 3 }}>
          无需手写坐标数组：点击地图蓝点复用地点，或点空白处新建地点，按顺序自动连成路线。
        </div>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '12px 14px', fontSize: 12, display: 'flex', flexDirection: 'column', gap: 14 }}>
        {/* Step 1: Click map to create reusable Place */}
        <section style={cardStyle}>
          <div style={cardTitle}>1. 地点库（一次建档，全项目复用）</div>
          {pendingCoords ? (
            <div style={{ display: 'flex', gap: 6, marginBottom: 8 }}>
              <input
                type="text"
                value={newPlaceName}
                onChange={(e) => setNewPlaceName(e.target.value)}
                placeholder={`输入地名 (${pendingCoords[0]}, ${pendingCoords[1]})`}
                style={inputStyle}
              />
              <button onClick={handleCreatePlace} style={btnPrimary}>
                <Plus size={12} /> 建点
              </button>
            </div>
          ) : (
            <div style={{ fontSize: 11.5, color: 'var(--muted)', marginBottom: 8 }}>
              点击左侧地图任意空白处拾取坐标，即可新建地点。
            </div>
          )}

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
            {places.map((p) => (
              <button
                key={p.placeId}
                onClick={() => onAppendStop(p.placeId)}
                title="点击加入当前路线下一站"
                style={{
                  padding: '3px 8px',
                  borderRadius: 4,
                  border: '1px solid var(--border)',
                  background: '#ffffff',
                  fontSize: 11.5,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                }}
              >
                <MapPin size={11} color="#25589c" /> {p.name}
              </button>
            ))}
          </div>
        </section>

        {/* Step 2: Ordered stops -> auto-derived LineString */}
        <section style={cardStyle}>
          <div style={cardTitle}>2. 当前路线途经顺序（自动连线预览）</div>
          {draftStops.length === 0 ? (
            <div style={{ fontSize: 11.5, color: 'var(--muted)' }}>
              点击上方地点标签或地图上的蓝色地点圆点，按行程顺序添加至少 2 站。
            </div>
          ) : (
            <ol style={{ margin: '0 0 8px', paddingLeft: 18 }}>
              {draftStops.map((s) => (
                <li key={`${s.placeId}-${s.stopOrder}`} style={{ marginBottom: 4 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span>{s.placeName}</span>
                    <button
                      onClick={() => onRemoveStop(s.stopOrder)}
                      style={{ border: 'none', background: 'transparent', color: 'var(--muted)', padding: 2 }}
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                </li>
              ))}
            </ol>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 8 }}>
            <input
              type="text"
              value={routeName}
              onChange={(e) => setRouteName(e.target.value)}
              placeholder="输入路线名称（如：1831 商队试行线）"
              style={inputStyle}
            />
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
              <input type="number" value={startYear} onChange={(e) => setStartYear(e.target.value)} placeholder="起始年" style={inputStyle} />
              <input type="number" value={endYear} onChange={(e) => setEndYear(e.target.value)} placeholder="结束年" style={inputStyle} />
            </div>
            <button
              onClick={handleSaveRoute}
              disabled={!routeName.trim() || !derived.isDrawablePolyline}
              style={{
                ...btnPrimary,
                opacity: !routeName.trim() || !derived.isDrawablePolyline ? 0.45 : 1,
                justifyContent: 'center',
              }}
            >
              生成并加入研究草稿（{derived.resolvedStopCount} 站自动连线）
            </button>
          </div>
        </section>

        {/* Step 3: Reverse lookup by Place */}
        <section style={cardStyle}>
          <div style={cardTitle}>3. 按地点反向查询经过的路线</div>
          <select
            value={inspectPlaceId}
            onChange={(e) => setInspectPlaceId(e.target.value)}
            style={{ ...inputStyle, width: '100%', marginBottom: 6 }}
          >
            <option value="">— 选择地点查看关联路线 —</option>
            {places.map((p) => (
              <option key={p.placeId} value={p.placeId}>
                {p.name}
              </option>
            ))}
          </select>
          {inspectPlaceId && (
            <div style={{ fontSize: 11.5, color: 'var(--muted)' }}>
              {passingRoutes.length === 0
                ? '暂无新建草稿路线经过此地。'
                : `共 ${passingRoutes.length} 条草稿路线经过：${passingRoutes.map((r) => r.name).join('、')}`}
            </div>
          )}
        </section>
      </div>
    </aside>
  );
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
  background: 'var(--ink)',
  color: '#ffffff',
  fontSize: 12,
  display: 'inline-flex',
  alignItems: 'center',
  gap: 4,
};
