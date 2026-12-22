import { useCallback, useEffect, useMemo, useState } from 'react';
import { Map as MapIcon, Route as RouteIcon, Search } from 'lucide-react';
import {
  adaptBaselineFullBundle,
  buildTemporalInterval,
  deriveRouteGeometryFromStops,
  evaluateQuery,
  type AdaptedProjectBundle,
  type AuthoringRoute,
  type AuthoringSnapshot,
  type GeoPosition,
  type HistoricalRecord,
  type RawBaselineDatasets,
  type RouteStop,
} from '../shared/index.js';
import { fetchAuthoringSnapshot } from './api/authoringClient.js';
import { MapLibreCanvas } from './map/MapLibreCanvas.js';
import { DetailDrawer } from './components/DetailDrawer.js';
import { TimelineBar } from './components/TimelineBar.js';
import { PlaceAuthoringPanel, type DraftStopInput } from './components/PlaceAuthoringPanel.js';

const DEFAULT_PROJECT_ID = 'great-game';

function authoringRouteToHistoricalRecord(route: AuthoringRoute, index: number): HistoricalRecord {
  const stopNames = route.stops.map((s) => s.placeName).join(' → ');
  return {
    uid: route.routeUid,
    projectId: route.projectId,
    kind: 'route',
    source: {
      snapshot: 'local-d1',
      language: 'zh',
      table: 'D1_ROUTES',
      index,
    },
    revision: route.revision,
    readable: true,
    name: route.name,
    nameEn: route.nameEn,
    actor: route.actor,
    legacyType: route.legacyType,
    connectionText:
      route.connectionText ||
      (stopNames ? `由地点库有序连线生成（途经：${stopNames}）` : '自建路线草稿'),
    eventsText: route.eventsText,
    figures: [],
    figureOccurrences: [],
    temporal: buildTemporalInterval(route.startYear, route.endYear, true),
    geometry: route.derivedGeometry,
    unlocatedReason: route.isDrawablePolyline ? null : 'missing_stop_coordinates',
    isDrawablePolyline: route.isDrawablePolyline,
    layerId: 'routes',
    mapRefTitle: null,
    boundaryStyle: null,
    parentRouteLegacyId: null,
    waypointCandidateVertexIndices: [],
    references: [],
  };
}

export function App() {
  const [bundle, setBundle] = useState<AdaptedProjectBundle | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [snapshot, setSnapshot] = useState<AuthoringSnapshot | null>(null);

  const [mode, setMode] = useState<'research' | 'author'>('research');
  const [manualYearRange, setManualYearRange] = useState<readonly [number, number] | null>([1797, 1921]);
  const [selectedPeriodIds, setSelectedPeriodIds] = useState<string[]>([]);
  const [searchText, setSearchText] = useState('');
  const [selectedUid, setSelectedUid] = useState<string | null>(null);

  const [pendingCoords, setPendingCoords] = useState<GeoPosition | null>(null);
  const [draftStops, setDraftStops] = useState<DraftStopInput[]>([]);

  const refreshAuthoring = useCallback(async () => {
    try {
      const next = await fetchAuthoringSnapshot(DEFAULT_PROJECT_ID);
      setSnapshot(next);
    } catch {
      // Keep research view operational even if local API is unavailable
    }
  }, []);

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

    void refreshAuthoring();
  }, [refreshAuthoring]);

  const places = snapshot?.places ?? [];
  const sources = snapshot?.sources ?? [];
  const persistedRoutes = snapshot?.routes ?? [];
  const citations = snapshot?.citations ?? [];

  const persistedRouteRecords = useMemo(
    () => persistedRoutes.map((r, idx) => authoringRouteToHistoricalRecord(r, idx)),
    [persistedRoutes],
  );

  const allRecords = useMemo(
    () => (bundle ? [...bundle.records, ...persistedRouteRecords] : []),
    [bundle, persistedRouteRecords],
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

  const draftPreviewStops: RouteStop[] = useMemo(
    () =>
      draftStops.map((s, idx) => ({
        routeUid: 'draft-pending',
        stopOrder: idx + 1,
        placeId: s.placeId,
        placeName: s.placeName,
        arrivalDateRaw: s.arrivalDateRaw.trim() || null,
        eventsText: s.eventsText,
        references: [],
      })),
    [draftStops],
  );

  const authoringDraftGeometry = useMemo(
    () => deriveRouteGeometryFromStops(draftPreviewStops, placesById).geometry,
    [draftPreviewStops, placesById],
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
        clientKey: `${place.placeId}_${Date.now()}_${prev.length}`,
        placeId: place.placeId,
        placeName: place.name,
        rawCoordsText: '',
        arrivalDateRaw: '',
        eventsText: '',
      },
    ]);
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
            type="button"
            onClick={() => setMode('research')}
            style={modeBtnStyle(mode === 'research')}
          >
            <MapIcon size={13} /> 研究视图
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('author');
              setSelectedUid(null);
            }}
            style={modeBtnStyle(mode === 'author')}
          >
            <RouteIcon size={13} /> 录入与关联工作台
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

      {/* Research Detail Drawer */}
      {mode === 'research' && (
        <DetailDrawer
          record={selectedRecord}
          waypoints={selectedWaypoints}
          linkedMapArchive={linkedMapArchive}
          onClose={() => setSelectedUid(null)}
        />
      )}

      {/* Slice B Local D1 Authoring & Linking Workbench */}
      {mode === 'author' && (
        <PlaceAuthoringPanel
          projectId={DEFAULT_PROJECT_ID}
          places={places}
          sources={sources}
          routes={persistedRoutes}
          citations={citations}
          pendingCoords={pendingCoords}
          draftStops={draftStops}
          onClearPendingCoords={() => setPendingCoords(null)}
          onAppendStop={handleAppendStop}
          onUpdateDraftStop={(index, patch) =>
            setDraftStops((prev) => prev.map((item, i) => (i === index ? { ...item, ...patch } : item)))
          }
          onRemoveStop={(index) => setDraftStops((prev) => prev.filter((_, i) => i !== index))}
          onClearDraftStops={() => setDraftStops([])}
          onRefresh={refreshAuthoring}
          onSelectRouteUid={(uid) => setSelectedUid(uid)}
        />
      )}

      {/* Bottom Compact Timeline */}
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
    cursor: 'pointer',
  };
}
