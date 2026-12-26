import { useCallback, useMemo, useState } from 'react';
import { useDraft } from './useDraft';
import { projectBeats, reprojectWindow, within, type Phase, type WindowPct } from './reading';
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
  const {rows: draft, save, store, status, preview, setPreview, pending} = useDraft();
  const [phase, setPhase] = useState<Phase>('summit_daily');
  const [even, setEven] = useState(false);
  const records = preview ? draft : INITIAL_TIMELINE_BEATS;
  const phaseRows = useMemo(() => records.filter(b => b.phase === phase), [phase, records]);
  const beats = useMemo(() => projectBeats(phaseRows, even), [phaseRows, even]);
  const hasDraft = draft !== INITIAL_TIMELINE_BEATS;
  const [rangePct, setRangePct] = useState<readonly [number, number]>([0, 100]);
  const visible = useMemo(() => beats.filter(b => within(b, rangePct)), [beats, rangePct]);
  const [timelineCollapsed, setTimelineCollapsed] = useState(false);

  const [sidebarOpen, setSidebarOpen] = useState(() => window.innerWidth >= 1080);
  const [sidebarMode, setSidebarMode] = useState<SidebarMode>('detail');
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [selectedBeatId, setSelectedBeatId] = useState<string | null>(null);
  const [selectedPerson, setSelectedPerson] = useState<PersonProfile | null>(null);
  const [focusTicket, setFocusTicket] = useState(0);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [layerFilterMode, setLayerFilterMode] = useState<LayerFilterMode>('routes_only');
  const [historicalMode, setHistoricalMode] = useState<HistoricalOverlayMode>('off');
  const [historicalOpacity, setHistoricalOpacity] = useState(0.76);
  const [compareLegacy, setCompareLegacy] = useState(false);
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

  // Opening an event narrows the geometry only. Keep the list and the timeline
  // available for the previous/next links, even for days without a location.
  const mappedBeats = useMemo(() => selectedBeat ? [selectedBeat] : beats, [beats, selectedBeat]);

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
    setSelectedBeatId(null);
    setSelectedNodeId(found.id);
    setFocusTicket((t) => t + 1);
    // Keep person card open when clicking an Inline Entity Link inside person profile!
    setSidebarOpen(true);
  }, []);

  const handleSelectBeat = useCallback((beat: TimelineBeat) => {
    setSelectedPerson(null);
    if (!within(beat, rangePct)) setRangePct([0, 100]);
    setSelectedBeatId(beat.id);
    setSelectedNodeId(beat.nodeId);
    setSidebarMode('detail');
    setSidebarOpen(true);
    setFocusTicket((t) => t + 1);
  }, [rangePct]);

  const handleReturnFullRoute = useCallback(() => {
    setSelectedPerson(null);
    setSelectedNodeId(null);
    setSelectedBeatId(null);
    setRangePct([0, 100]);
    setFocusTicket(t => t + 1);
  }, []);

  const clearSelection = () => {
    setSelectedPerson(null);
    setSelectedBeatId(null);
    setSelectedNodeId(null);
    setSidebarMode('detail');
  };

  const changeRange = (next: WindowPct) => {
    setRangePct(next);
    if (selectedPerson) {
      setSelectedNodeId(null);
    } else {
      clearSelection();
    }
  };

  const changePhase = (next: Phase) => {
    if (phase === next) return;
    clearSelection();
    setPhase(next);
    setRangePct([0, 100]);
  };

  const saveDraft = (next: readonly TimelineBeat[]) => {
    const updated = [...draft.filter(b => b.phase !== phase), ...next];
    save(updated);
  };

  const timeline = (
    <TimelineElevationBar
      beats={beats}
      phase={phase}
      onPhase={changePhase}
      even={even}
      onScale={() => {
        setRangePct(reprojectWindow(beats, projectBeats(phaseRows, !even), rangePct));
        setEven(!even);
      }}
      rangePct={rangePct}
      selectedBeatId={selectedBeatId}
      collapsed={timelineCollapsed}
      onToggleCollapsed={() => setTimelineCollapsed(v => !v)}
      onChangeRange={changeRange}
      onSelectBeat={handleSelectBeat}
      onReset={handleReturnFullRoute}
      canEdit={store !== 'loading' && store !== 'protected'}
      onOpenEditor={() => setViewMode('editor')}
    />
  );

  if (viewMode === 'editor') {
    return (<>
      {pending && status.includes('重试') && <button className="retry-save" onClick={() => save(draft)}>重试保存</button>}
      <TimelineEditorPage
        beats={draft.filter(b => b.phase === phase)}
        initialId={selectedBeatId}
        saveStatus={status}
        onChangeBeats={saveDraft}
        onBackToMap={(id) => {
          setViewMode('map');
          setPreview(hasDraft);
          clearSelection();
          const target = projectBeats(draft.filter(b => b.phase === phase), even).find(b => b.id === id);
          if (target) handleSelectBeat(target);
        }}
      />
    </>);
  }

  return (
    <div className="app-root">
      <div className="map-stage">
        <EverestMap
          beats={mappedBeats}
          rangePct={rangePct}
          selectedNodeId={selectedNodeId}
          selectedPerson={selectedPerson}
          layerFilterMode={layerFilterMode}
          historicalMode={historicalMode}
          historicalOpacity={historicalOpacity}
          is3D={is3D}
          compareLegacy={compareLegacy}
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
          {hasDraft && <button type="button" className="capsule-btn draft-switch"
            title={preview ? '切换到原始记录，保留草稿' : '查看已保存的草稿'}
            onClick={() => { handleReturnFullRoute(); setPreview(!preview); }}>
            {preview ? '草稿预览 · 看原稿' : '原稿 · 看草稿'}
          </button>}
          <button
            type="button"
            className={`capsule-btn ${sidebarOpen && sidebarMode === 'detail' ? 'is-active' : ''}`}
            onClick={() => {
              clearSelection();
              setSidebarOpen(!sidebarOpen || sidebarMode !== 'detail' || !!selectedBeat || !!selectedNode);
            }}
          >
            <MapIcon size={13} />
            <span>行程</span>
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
          key={selectedBeatId ?? selectedNodeId ?? 'index'}
          visible={visible}
          phase={phase}
          onPhase={changePhase}
          onSelectBeat={handleSelectBeat}
          onIndex={clearSelection}
          open={sidebarOpen}
          mode={sidebarMode}
          selectedNode={selectedNode}
          selectedBeat={selectedBeat}
          selectedPerson={selectedPerson}
          onChangeMode={(m) => {
            setSidebarMode(m);
            if (m !== 'people') setSelectedPerson(null);
          }}
          onSelectNodeById={handleSelectNodeById}
          onSelectPerson={(p) => {
            setSelectedPerson(p);
            if (p) {
              setSelectedNodeId(null);
              setSelectedBeatId(null);
            }
          }}
          onOpenLightbox={setLightboxMedia}
          onReturnFullRoute={handleReturnFullRoute}
          onClose={() => setSidebarOpen(false)}
        />

        {/* Top-Right Collapsible Map & Layer Control Drawer (oldmapsonline.org inspired) */}
        <div className="top-right-drawer-wrap">
          <button
            type="button"
            aria-label="地图与图层"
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
                <div className="drawer-label">地图内容</div>
                <div className="segmented-3">
                  <button
                    type="button"
                    className={layerFilterMode === 'routes_only' ? 'is-active' : ''}
                    onClick={() => setLayerFilterMode('routes_only')}
                  >
                    地形与地标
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
                <label className="compare-old">
                  <input type="checkbox" checked={compareLegacy}
                    onChange={e => setCompareLegacy(e.target.checked)} />
                  对照旧示意线与旧点（未核定）
                </label>
                {layerFilterMode !== 'routes_only' && <>
                  <div className="drawer-label" role="status">
                    {compareLegacy ? '图钉沿用旧地点索引，拍摄机位待核。'
                      : '拍摄机位待核。勾选上方旧图对照可查看旧地点索引，也可直接浏览影像。'}
                  </div>
                  <button type="button" className="mini-btn" onClick={() => {
                    setSidebarMode('media');
                    setSidebarOpen(true);
                    setDrawerOpen(false);
                  }}>浏览影像资料</button>
                </>}
              </div>
              <div className="drawer-section">
                <div className="drawer-label">1922 年 RGS 地形图 · 配准误差待核</div>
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
                    试配图
                  </button>
                  <button
                    type="button"
                    className={historicalMode === 'linear' ? 'is-active' : ''}
                    onClick={() => setHistoricalMode('linear')}
                  >
                    线性配准图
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

        {(pending || store === 'protected') && <div role="status" className="save-alert">{status}</div>}
        <div className="map-note">
          {layerFilterMode === 'media_only' ? (compareLegacy ? '旧图影像索引 · 拍摄机位待核' : '影像位置待核 · 可从图层面板浏览资料')
            : selectedBeat?.precision === 'missing' ? '当日史料缺项，不绘行踪'
            : compareLegacy ? '旧图对照 · 点线未经核实' : '现代地形参照 · 1960 年营址待核'}
          {layerFilterMode === 'both' && compareLegacy && ' · 影像机位待核'}
          {historicalMode !== 'off' && '  /  1922 试配'} · Esri / Terrarium</div>
        {timelineCollapsed && timeline}
      </div>
      {!timelineCollapsed && timeline}

      <LightboxModal media={lightboxMedia} onClose={() => setLightboxMedia(null)} />
    </div>
  );
}
export default App;
