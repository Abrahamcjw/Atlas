import { useEffect, useMemo, useState } from 'react';
import { Map as MapIcon, Route as RouteIcon, Search } from 'lucide-react';
import {
  adaptBaselineFullBundle,
  buildTemporalInterval,
  deriveRouteGeometryFromStops,
  evaluateQuery,
  type AdaptedProjectBundle,
  type GeoGeometry,
  type GeoPosition,
  type HistoricalRecord,
  type PlaceEntity,
  type RawBaselineDatasets,
  type RouteStop,
} from '../shared/index.js';
import { MapLibreCanvas } from './map/MapLibreCanvas.js';
import { DetailDrawer } from './components/DetailDrawer.js';
import { TimelineBar } from './components/TimelineBar.js';
import { PlaceAuthoringPanel } from './components/PlaceAuthoringPanel.js';

const INITIAL_REUSABLE_PLACES: readonly PlaceEntity[] = [
  { placeId: 'pl_tehran', projectId: 'great-game', name: '德黑兰', nameEn: 'Tehran', coordinates: [51.42, 35.69] },
  { placeId: 'pl_tabriz', projectId: 'great-game', name: '大不里士', nameEn: 'Tabriz', coordinates: [46.3, 38.07] },
  { placeId: 'pl_bukhara', projectId: 'great-game', name: '布哈拉', nameEn: 'Bukhara', coordinates: [64.42, 39.77] },
  { placeId: 'pl_kabul', projectId: 'great-game', name: '喀布尔', nameEn: 'Kabul', coordinates: [69.17, 34.53] },
  { placeId: 'pl_orenburg', projectId: 'great-game', name: '奥伦堡', nameEn: 'Orenburg', coordinates: [55.1, 51.77] },
];

export function App() {
  const [bundle, setBundle] = useState<AdaptedProjectBundle | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [mode, setMode] = useState<'research' | 'author'>('research');
  const [manualYearRange, setManualYearRange] = useState<readonly [number, number] | null>([1797, 1921]);
  const [selectedPeriodIds, setSelectedPeriodIds] = useState<string[]>([]);
  const [searchText, setSearchText] = useState('');
  const [selectedUid, setSelectedUid] = useState<string | null>(null);

  // ADR-0027 Place-to-Route authoring draft state
  const [places, setPlaces] = useState<PlaceEntity[]>([...INITIAL_REUSABLE_PLACES]);
  const [pendingCoords, setPendingCoords] = useState<GeoPosition | null>(null);
  const [draftStops, setDraftStops] = useState<RouteStop[]>([]);
  const [savedDraftRoutes, setSavedDraftRoutes] = useState<HistoricalRecord[]>([]);
  const [savedDraftStops, setSavedDraftStops] = useState<RouteStop[]>([]);

  useEffect(() => {
    fetch('/__dev/baseline.json')
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<RawBaselineDatasets>;
      })
      .then((raw) => {
        setBundle(adaptBaselineFullBundle(raw, 'zh', 'b67eb22'));
      })
      .catch((err) => setLoadError(err instanceof Error ? err.message : String(err)));
  }, []);

  const allRecords = useMemo(
    () => (bundle ? [...bundle.records, ...savedDraftRoutes] : []),
    [bundle, savedDraftRoutes],
  );

  const queryResult = useMemo(() => {
    if (!bundle) return null;
    return evaluateQuery(allRecords, bundle.projectConfig, {
      manualYearRange,
      selectedPeriodIds,
      includeUnknownTime: true,
      kinds: null,
      searchText,
      includeReferencesInSearch: true,
      visibleLayers: null,
    });
  }, [bundle, allRecords, manualYearRange, selectedPeriodIds, searchText]);

  const selectedRecord = useMemo(
    () => allRecords.find((r) => r.uid === selectedUid) ?? null,
    [allRecords, selectedUid],
  );

  const selectedWaypoints = useMemo(() => {
    if (!selectedRecord || selectedRecord.kind !== 'route' || !selectedRecord.source.legacyId) {
      return [];
    }
    return allRecords.filter(
      (r) => r.kind === 'waypoint' && r.parentRouteLegacyId === selectedRecord.source.legacyId,
    );
  }, [allRecords, selectedRecord]);

  const linkedMapArchive = useMemo(() => {
    if (!bundle || !selectedRecord?.mapRefTitle) return null;
    return bundle.mapArchives.find((m) => m.title === selectedRecord.mapRefTitle) ?? null;
  }, [bundle, selectedRecord]);

  const placesById = useMemo(() => new Map(places.map((p) => [p.placeId, p])), [places]);
  const authoringDraftGeometry = useMemo(
    () => deriveRouteGeometryFromStops(draftStops, placesById).geometry,
    [draftStops, placesById],
  );

  const handleTogglePeriod = (periodId: string) => {
    setSelectedPeriodIds((prev) =>
      prev.includes(periodId) ? prev.filter((id) => id !== periodId) : [...prev, periodId],
    );
  };

  const handleAppendStop = (placeId: string) => {
    const place = placesById.get(placeId);
    if (!place) return;
    setDraftStops((prev) => [
      ...prev,
      {
        routeUid: 'draft-pending',
        stopOrder: prev.length + 1,
        placeId: place.placeId,
        placeName: place.name,
        arrivalDateRaw: null,
        eventsText: '',
        references: [],
      },
    ]);
  };

  const handleSaveDraftRoute = (
    name: string,
    startYear: number,
    endYear: number,
    geometry: GeoGeometry,
  ) => {
    const uid = `draft:route:${Date.now()}`;
    const newRoute: HistoricalRecord = {
      uid,
      projectId: bundle?.projectConfig.projectId ?? 'great-game',
      kind: 'route',
      source: {
        snapshot: 'local-draft',
        language: 'zh',
        table: 'DRAFT_ROUTES',
        index: savedDraftRoutes.length,
      },
      revision: 1,
      readable: true,
      name,
      nameEn: null,
      actor: 'Draft',
      legacyType: 'actual',
      connectionText: `由地点库有序连线自动生成（途经：${draftStops.map((s) => s.placeName).join(' → ')}）`,
      eventsText: '',
      figures: [],
      figureOccurrences: [],
      temporal: buildTemporalInterval(startYear, endYear, true),
      geometry,
      unlocatedReason: null,
      isDrawablePolyline: geometry?.type === 'LineString',
      layerId: 'routes',
      mapRefTitle: null,
      boundaryStyle: null,
      parentRouteLegacyId: null,
      waypointCandidateVertexIndices: [],
      references: [],
    };
    setSavedDraftRoutes((prev) => [...prev, newRoute]);
    setSavedDraftStops((prev) => [
      ...prev,
      ...draftStops.map((s) => ({ ...s, routeUid: uid })),
    ]);
    setSelectedUid(uid);
  };

  if (loadError) {
    return (
      <div style={{ padding: 28, color: 'var(--danger)' }}>
        基线数据加载失败：{loadError}（请使用 <code>npm run dev:app</code> 启动开发服务）
      </div>
    );
  }

  if (!bundle || !queryResult) {
    return (
      <div style={{ display: 'grid', placeItems: 'center', height: '100%', fontSize: 13, color: 'var(--muted)' }}>
        正在从原始基线载入完整零丢字历史数据（187 路线 · 144 地标 · 509 途经点 · 22 边界 · 29 原图档案）…
      </div>
    );
  }

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      {/* Top Bar */}
      <header
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          height: 44,
          background: 'rgba(255,255,255,0.96)',
          borderBottom: '1px solid var(--border)',
          zIndex: 25,
          display: 'flex',
          alignItems: 'center',
          padding: '0 14px',
          gap: 12,
        }}
      >
        <strong style={{ fontSize: 14 }}>多学者历史时空平台（主仓正式切片）</strong>

        <div style={{ display: 'flex', gap: 4 }}>
          <button
            onClick={() => setMode('research')}
            style={modeBtnStyle(mode === 'research')}
          >
            <MapIcon size={13} /> 研究视图
          </button>
          <button
            onClick={() => {
              setMode('author');
              setSelectedUid(null);
            }}
            style={modeBtnStyle(mode === 'author')}
          >
            <RouteIcon size={13} /> 地点连线建路
          </button>
        </div>

        <div style={{ flex: 1 }} />

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            height: 28,
            padding: '0 8px',
            background: '#f1f5f9',
            borderRadius: 4,
            border: '1px solid var(--border)',
          }}
        >
          <Search size={13} color="#64748b" />
          <input
            type="text"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="检索路线、脉络、边界、书目…"
            style={{ border: 'none', background: 'transparent', outline: 'none', fontSize: 12, width: 190 }}
          />
        </div>

        {queryResult.counts.outOfFilterSearchHits > 0 && (
          <span
            style={{
              fontSize: 11.5,
              padding: '2px 8px',
              borderRadius: 4,
              background: '#fef3c7',
              color: '#92400e',
            }}
          >
            当前时段外另有 {queryResult.counts.outOfFilterSearchHits} 条命中
          </span>
        )}
      </header>

      {/* Main MapLibre Canvas */}
      <main style={{ position: 'absolute', inset: 0, top: 44, bottom: 116 }}>
        <MapLibreCanvas
          records={queryResult.mapVisibleRecords}
          selectedUid={selectedUid}
          onSelectUid={(uid) => setSelectedUid(uid)}
          authoringMode={mode === 'author'}
          authoringPlaces={places}
          authoringDraftGeometry={authoringDraftGeometry}
          onAuthoringMapClick={(coords) => setPendingCoords(coords)}
          onAuthoringPlaceClick={handleAppendStop}
        />
      </main>

      {/* Research Detail Drawer (100% zero-loss text & pipMaps) */}
      {mode === 'research' && (
        <DetailDrawer
          record={selectedRecord}
          waypoints={selectedWaypoints}
          linkedMapArchive={linkedMapArchive}
          onClose={() => setSelectedUid(null)}
        />
      )}

      {/* ADR-0027 Place-to-Route Authoring Panel */}
      {mode === 'author' && (
        <PlaceAuthoringPanel
          places={places}
          pendingCoords={pendingCoords}
          savedStops={savedDraftStops}
          savedRoutes={savedDraftRoutes}
          draftStops={draftStops}
          onAddPlace={(p) => {
            setPlaces((prev) => [...prev, p]);
            setPendingCoords(null);
            handleAppendStop(p.placeId);
          }}
          onAppendStop={handleAppendStop}
          onRemoveStop={(order) =>
            setDraftStops((prev) =>
              prev.filter((s) => s.stopOrder !== order).map((s, idx) => ({ ...s, stopOrder: idx + 1 })),
            )
          }
          onClearDraftStops={() => setDraftStops([])}
          onSaveDraftRoute={handleSaveDraftRoute}
        />
      )}

      {/* Bottom Compact Timeline with Direct Vertical Handles */}
      <TimelineBar
        allRecords={allRecords}
        periods={bundle.projectConfig.periods}
        manualYearRange={manualYearRange}
        selectedPeriodIds={selectedPeriodIds}
        effectiveIntervals={queryResult.effectiveYearIntervals}
        counts={queryResult.counts}
        onChangeYearRange={(range) => setManualYearRange(range)}
        onTogglePeriod={handleTogglePeriod}
        onReset={() => {
          setManualYearRange(bundle.projectConfig.defaultYearRange);
          setSelectedPeriodIds([]);
          setSearchText('');
        }}
      />
    </div>
  );
}

function modeBtnStyle(active: boolean): React.CSSProperties {
  return {
    height: 28,
    padding: '0 10px',
    borderRadius: 4,
    border: active ? '1px solid var(--ink)' : '1px solid var(--border)',
    background: active ? 'var(--ink)' : '#ffffff',
    color: active ? '#ffffff' : 'var(--ink)',
    fontSize: 12,
    display: 'inline-flex',
    alignItems: 'center',
    gap: 5,
  };
}
