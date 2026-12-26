import { useCallback, useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Layers, Map as MapIcon, Users } from 'lucide-react';
import { EVEREST_1960_NODES, HISTORICAL_MAP_CONFIG, type EverestNode } from './data/everest1960';
import {
  INITIAL_TIMELINE_BEATS,
  type GeoMediaItem,
  type PersonProfile,
  type TimelineBeat,
} from './data/everestEntities';
import {
  EverestMap,
  type HistoricalOverlayMode,
  type LayerFilterMode,
} from './components/EverestMap';
import { inScope, positionBeats, remapRange, visibleEvents, type Range, type Scale, type Scope } from './data/timeline';
import { routeFor } from './data/route';
import { TimelineElevationBar } from './components/TimelineElevationBar';
import { TimelineEditorPage } from './components/TimelineEditorPage';
import { ContextualSidebar, type SidebarMode } from './components/ContextualSidebar';
import { LightboxModal } from './components/LightboxModal';

export function App() {
  const [viewMode, setViewMode] = useState<'map' | 'editor'>('map');
  const [beats, setBeats] = useState<readonly TimelineBeat[]>(INITIAL_TIMELINE_BEATS);
  const [rangePct, setRangePct] = useState<Range>([0, 100]);
  const [scale, setScale] = useState<Scale>('nonlinear');
  const [scope, setScope] = useState<Scope>('all');
  const [resetTicket, setResetTicket] = useState(0);
  const [timelineCollapsed, setTimelineCollapsed] = useState(false);

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarMode, setSidebarMode] = useState<SidebarMode>('detail');
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [selectedBeatId, setSelectedBeatId] = useState<string | null>(null);
  const [selectedPerson, setSelectedPerson] = useState<PersonProfile | null>(null);
  const [focusTicket, setFocusTicket] = useState(0);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [layerFilterMode, setLayerFilterMode] = useState<LayerFilterMode>('routes_only');
  const [historicalMode, setHistoricalMode] = useState<HistoricalOverlayMode>('off');
  const [historicalOpacity, setHistoricalOpacity] = useState(0.76);
  const [is3D, setIs3D] = useState(true);

  const [lightboxMedia, setLightboxMedia] = useState<GeoMediaItem | null>(null);

  const rows = useMemo(() => positionBeats(beats, scope, scale, selectedPerson), [beats, scope, scale, selectedPerson]);
  const active = useMemo(() => visibleEvents(rows, rangePct, selectedPerson), [rows, rangePct, selectedPerson]);
  const full = scope === 'all' && rangePct[0] === 0 && rangePct[1] === 100;
  const route = useMemo(() => routeFor(active, selectedPerson, full, selectedBeatId), [active, selectedPerson, full, selectedBeatId]);

  const selectedNode = useMemo(
    () => EVEREST_1960_NODES.find((n) => n.id === selectedNodeId) ?? null,
    [selectedNodeId],
  );

  const selectedBeat = useMemo(
    () => active.find((b) => b.id === selectedBeatId) ?? null,
    [active, selectedBeatId],
  );

  const handleSelectNode = useCallback((node: EverestNode) => {
    setSelectedNodeId(node.id);
    setSelectedBeatId(null);
    setSidebarMode('detail');
    setSidebarOpen(true);
    setFocusTicket((t) => t + 1);
  }, []);

  const handleSelectNodeById = useCallback((nodeId: string) => {
    const found = EVEREST_1960_NODES.find((n) => n.id === nodeId);
    if (!found) return;
    setSelectedBeatId(null);
    setSelectedNodeId(found.id);
    setFocusTicket((t) => t + 1);
    // Keep person card open when clicking an Inline Entity Link inside person profile!
    setSidebarOpen(true);
  }, []);

  const handleSelectBeat = useCallback((beat: TimelineBeat) => {
    if (!active.some(row => row.id === beat.id)) return;
    setSelectedBeatId(beat.id);
    setSelectedNodeId(beat.nodeId);
    setSidebarMode('detail');
    setSidebarOpen(true);
    setFocusTicket((t) => t + 1);
  }, [active]);

  const clearDetail = () => {
    setSelectedNodeId(null);
    setSelectedBeatId(null);
  };

  const handleReturnFullRoute = useCallback(() => {
    setSelectedPerson(null);
    setSelectedNodeId(null);
    setSelectedBeatId(null);
    setRangePct([0, 100]);
    setScope('all');
    setResetTicket(t => t + 1);
  }, []);

  if (viewMode === 'editor') {
    return (
      <TimelineEditorPage
        beats={beats.filter(b => inScope(b, scope))}
        onChangeBeats={next => {
          setBeats([...beats.filter(b => !inScope(b, scope)), ...next].sort((a, b) => a.nonlinearX - b.nonlinearX));
          setRangePct([0, 100]);
          clearDetail();
          setSelectedPerson(null);
        }}
        onBackToMap={() => setViewMode('map')}
      />
    );
  }

  const timeline = (
    <TimelineElevationBar
      beats={rows}
      active={active}
      rangePct={rangePct}
      scope={scope}
      scale={scale}
      person={selectedPerson}
      onClearPerson={() => { setSelectedPerson(null); clearDetail(); }}
      onChangeScope={next => {
        setScope(next);
        if (selectedPerson) setSidebarMode('people');
        setRangePct([0, 100]);
        clearDetail();
      }}
      onChangeScale={next => {
        setRangePct(remapRange(rangePct, rows, positionBeats(beats, scope, next)));
        setScale(next);
      }}
      selectedBeatId={selectedBeatId}
      collapsed={timelineCollapsed}
      onToggleCollapsed={() => setTimelineCollapsed(v => !v)}
      onChangeRange={range => {
        setRangePct(range);
        if (!selectedBeatId || !visibleEvents(rows, range, selectedPerson).some(b => b.id === selectedBeatId)) {
          clearDetail();
        }
      }}
      onSelectBeat={handleSelectBeat}
      onReset={handleReturnFullRoute}
      onOpenEditor={() => setViewMode('editor')}
    />
  );

  return (
    <div className="app-root">
      <div className="map-stage">
        <EverestMap
          route={route}
          full={full}
          resetTicket={resetTicket}
          selectedNodeId={selectedNodeId}
          selectedPerson={selectedPerson}
          layerFilterMode={layerFilterMode}
          historicalMode={historicalMode}
          historicalOpacity={historicalOpacity}
          is3D={is3D}
          sidebarOpen={sidebarOpen}
          focusTicket={focusTicket}
          onSelectNode={handleSelectNode}
          onOpenLightbox={setLightboxMedia}
        />

        {/* Top-Left Minimal App Shell Capsule */}
        <header className="top-left-capsule">
          <div className="brand-block">
            <span className="brand-dot" />
            <span className="brand-title">1960 珠峰北坡首登</span>
          </div>
          <div className="capsule-divider" />
          <button
            type="button"
            className={`capsule-btn ${sidebarOpen && sidebarMode === 'detail' ? 'is-active' : ''}`}
            onClick={() => {
              setSidebarMode('detail');
              setSidebarOpen((v) => (sidebarMode === 'detail' ? !v : true));
            }}
          >
            <MapIcon size={13} />
            <span>路线</span>
          </button>
          <button
            type="button"
            className={`capsule-btn ${sidebarOpen && sidebarMode === 'people' ? 'is-active' : ''}`}
            onClick={() => {
              setSidebarMode('people');
              setSidebarOpen((v) => (sidebarMode === 'people' ? !v : true));
            }}
          >
            <Users size={13} />
            <span>人物</span>
          </button>
        </header>

        {/* Single Shared Contextual Sidebar (Object-centric Navigation) */}
        <ContextualSidebar
          open={sidebarOpen}
          key={selectedBeatId ?? selectedNodeId ?? selectedPerson?.id ?? 'directory'}
          mode={sidebarMode}
          active={active}
          placeIds={route.ids}
          allPlaces={full && !selectedPerson}
          onSelectBeat={handleSelectBeat}
          selectedNode={selectedNode}
          selectedBeat={selectedBeat}
          selectedPerson={selectedPerson}
          onChangeMode={setSidebarMode}
          onSelectNodeById={handleSelectNodeById}
          onSelectPerson={(p) => {
            setSelectedPerson(p);
            clearDetail();
            setSidebarMode('people');
          }}
          onOpenLightbox={setLightboxMedia}
          onReturnFullRoute={handleReturnFullRoute}
          onClose={() => setSidebarOpen(false)}
        />

        {/* Top-Right Collapsible Map & Layer Control Drawer (oldmapsonline.org inspired) */}
        <div className="top-right-drawer-wrap">
          <button
            type="button"
            className="drawer-toggle-btn"
            onClick={() => setDrawerOpen((v) => !v)}
            aria-label="地图与图层" aria-expanded={drawerOpen}
          >
            <Layers size={14} />
            <span>地图与图层</span>
            {drawerOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>

          {drawerOpen && (
            <div className="map-drawer-card">
              <div className="drawer-section">
                <div className="drawer-label">显示筛选（路线 / 影像）</div>
                <div className="segmented-3">
                  <button
                    type="button"
                    className={layerFilterMode === 'routes_only' ? 'is-active' : ''}
                    onClick={() => setLayerFilterMode('routes_only')}
                  >
                    仅标点路线
                  </button>
                  <button
                    type="button"
                    className={layerFilterMode === 'media_only' ? 'is-active' : ''}
                    onClick={() => setLayerFilterMode('media_only')}
                  >
                    仅影像资料
                  </button>
                  <button
                    type="button"
                    className={layerFilterMode === 'both' ? 'is-active' : ''}
                    onClick={() => setLayerFilterMode('both')}
                  >
                    全部显示
                  </button>
                </div>
              </div>

              <div className="drawer-section">
                <div className="drawer-label">1922 年英国皇家地理学会地形图</div>
                <div className="segmented-3">
                  <button
                    type="button"
                    className={historicalMode === 'off' ? 'is-active' : ''}
                    onClick={() => setHistoricalMode('off')}
                  >
                    关闭
                  </button>
                  <button
                    type="button"
                    className={historicalMode === 'tps' ? 'is-active' : ''}
                    onClick={() => setHistoricalMode('tps')}
                  >
                    薄板样条纠偏
                  </button>
                  <button
                    type="button"
                    className={historicalMode === 'linear' ? 'is-active' : ''}
                    onClick={() => setHistoricalMode('linear')}
                  >
                    线性对照
                  </button>
                </div>
                {historicalMode !== 'off' && (
                  <>
                  <p className="map-note">{HISTORICAL_MAP_CONFIG.disclaimer}</p>
                  <label className="opacity-row">
                    <span>透明度</span>
                    <input
                      type="range"
                      min={0.15}
                      max={1}
                      step={0.05}
                      value={historicalOpacity}
                      onChange={(e) => setHistoricalOpacity(Number(e.target.value))}
                    />
                    <span>{Math.round(historicalOpacity * 100)}%</span>
                  </label>
                  </>
                )}
              </div>

              <div className="drawer-section">
                <div className="drawer-label">地形视角</div>
                <div className="segmented-2">
                  <button
                    type="button"
                    className={!is3D ? 'is-active' : ''}
                    onClick={() => setIs3D(false)}
                  >
                    2D 山影
                  </button>
                  <button
                    type="button"
                    className={is3D ? 'is-active' : ''}
                    onClick={() => setIs3D(true)}
                  >
                    3D 地形
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {timelineCollapsed && timeline}
      </div>
      {!timelineCollapsed && timeline}
      <LightboxModal media={lightboxMedia} onClose={() => setLightboxMedia(null)} />
    </div>
  );
}
export default App;
