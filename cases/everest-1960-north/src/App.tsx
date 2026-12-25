import { useCallback, useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Layers, Map as MapIcon, Users } from 'lucide-react';
import { EVEREST_1960_NODES, type EverestNode } from './data/everest1960';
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
import { TimelineElevationBar } from './components/TimelineElevationBar';
import { TimelineEditorPage } from './components/TimelineEditorPage';
import { ContextualSidebar, type SidebarMode } from './components/ContextualSidebar';
import { LightboxModal } from './components/LightboxModal';

export function App() {
  const [viewMode, setViewMode] = useState<'map' | 'editor'>('map');
  const [beats, setBeats] = useState<readonly TimelineBeat[]>(INITIAL_TIMELINE_BEATS);
  const [rangePct, setRangePct] = useState<readonly [number, number]>([0, 100]);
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

  const selectedNode = useMemo(
    () => EVEREST_1960_NODES.find((n) => n.id === selectedNodeId) ?? null,
    [selectedNodeId],
  );

  const selectedBeat = useMemo(
    () => beats.find((b) => b.id === selectedBeatId) ?? null,
    [beats, selectedBeatId],
  );

  const handleSelectNode = useCallback((node: EverestNode) => {
    setSelectedPerson(null);
    setSelectedNodeId(node.id);
    setSelectedBeatId(null);
    setSidebarMode('detail');
    setSidebarOpen(true);
    setFocusTicket((t) => t + 1);
  }, []);

  const handleSelectNodeById = useCallback((nodeId: string) => {
    const found = EVEREST_1960_NODES.find((n) => n.id === nodeId);
    if (!found) return;
    setSelectedNodeId(found.id);
    setFocusTicket((t) => t + 1);
    // Keep person card open when clicking an Inline Entity Link inside person profile!
    setSidebarOpen(true);
  }, []);

  const handleSelectBeat = useCallback((beat: TimelineBeat) => {
    setSelectedPerson(null);
    setSelectedBeatId(beat.id);
    setSelectedNodeId(beat.nodeId);
    setSidebarMode('detail');
    setSidebarOpen(true);
    setFocusTicket((t) => t + 1);
  }, []);

  const handleReturnFullRoute = useCallback(() => {
    setSelectedPerson(null);
    setSelectedNodeId(null);
    setSelectedBeatId(null);
    setRangePct([0, 100]);
  }, []);

  if (viewMode === 'editor') {
    return (
      <TimelineEditorPage
        beats={beats}
        onChangeBeats={setBeats}
        onBackToMap={() => setViewMode('map')}
      />
    );
  }

  return (
    <div className="app-root">
      <div className="map-stage">
        <EverestMap
          beats={beats}
          rangePct={rangePct}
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
          mode={sidebarMode}
          selectedNode={selectedNode}
          selectedBeat={selectedBeat}
          selectedPerson={selectedPerson}
          onChangeMode={setSidebarMode}
          onSelectNodeById={handleSelectNodeById}
          onSelectPerson={(p) => {
            setSelectedPerson(p);
            if (p) setSelectedNodeId(null);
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
            aria-expanded={drawerOpen}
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
                <div className="drawer-label">1922 RGS 历史地形图（高清瓦片金字塔）</div>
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
                    TPS 纠偏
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

        {/* Bottom-Right Collapsed Pill renders inside map-stage when timeline is collapsed */}
        {timelineCollapsed && (
          <TimelineElevationBar
            beats={beats}
            rangePct={rangePct}
            selectedBeatId={selectedBeatId}
            collapsed={true}
            onToggleCollapsed={() => setTimelineCollapsed(false)}
            onChangeRange={(r) => {
              setSelectedPerson(null);
              setRangePct(r);
            }}
            onSelectBeat={handleSelectBeat}
            onReset={handleReturnFullRoute}
            onOpenEditor={() => setViewMode('editor')}
          />
        )}
      </div>

      {/* Expanded Bottom Dock physically separated from map-stage so MapLibre controls are never occluded */}
      {!timelineCollapsed && (
        <TimelineElevationBar
          beats={beats}
          rangePct={rangePct}
          selectedBeatId={selectedBeatId}
          collapsed={false}
          onToggleCollapsed={() => setTimelineCollapsed(true)}
          onChangeRange={(r) => {
            setSelectedPerson(null);
            setRangePct(r);
          }}
          onSelectBeat={handleSelectBeat}
          onReset={handleReturnFullRoute}
          onOpenEditor={() => setViewMode('editor')}
        />
      )}

      <LightboxModal media={lightboxMedia} onClose={() => setLightboxMedia(null)} />
    </div>
  );
}
export default App;
