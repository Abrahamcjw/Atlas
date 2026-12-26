import { useCallback, useMemo, useRef, useState } from 'react';
import { useDraft } from './useDraft';
import { readingBeats, readingFocus, reprojectWindow, visibleBeats, type Phase, type WindowPct } from './reading';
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
  type MapView,
  type LayerFilterMode,
} from './components/EverestMap';
import { TimelineElevationBar } from './components/TimelineElevationBar';
import { TimelineEditorPage } from './components/TimelineEditorPage';
import { ContextualSidebar, type SidebarMode } from './components/ContextualSidebar';
import { LightboxModal } from './components/LightboxModal';

export function App() {
  // Freeze the source layer even when the current event is deleted or filtered out.
  const [editPhase, setEditPhase] = useState<TimelineBeat['phase'] | null>(null);
  const {rows: draft, save, store, status, preview, setPreview, pending} = useDraft();
  const [phase, setPhase] = useState<Phase>('summit_daily');
  const [even, setEven] = useState(false);
  const records = preview ? draft : INITIAL_TIMELINE_BEATS;
  const [selectedPerson, setSelectedPerson] = useState<PersonProfile | null>(null);
  const beats = useMemo(() => readingBeats(records, phase, even), [records, phase, even]);
  const hasDraft = draft !== INITIAL_TIMELINE_BEATS;
  const [rangePct, setRangePct] = useState<WindowPct>([0, 100]);
  const visible = useMemo(() => visibleBeats(beats, rangePct, selectedPerson), [beats, rangePct, selectedPerson]);
  const [timelineCollapsed, setTimelineCollapsed] = useState(false);

  const [sidebarOpen, setSidebarOpen] = useState(() => window.innerWidth >= 1080);
  const [sidebarMode, setSidebarMode] = useState<SidebarMode>('detail');
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [selectedBeatId, setSelectedBeatId] = useState<string | null>(null);
  const [focusTicket, setFocusTicket] = useState(0);
  const mapView = useRef<MapView | null>(null);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [layerFilterMode, setLayerFilterMode] = useState<LayerFilterMode>('routes_only');
  const [historicalMode, setHistoricalMode] = useState<HistoricalOverlayMode>('off');
  const [historicalOpacity, setHistoricalOpacity] = useState(0.76);
  const [compareLegacy, setCompareLegacy] = useState(false);
  const [is3D, setIs3D] = useState(true);

  const [lightboxMedia, setLightboxMedia] = useState<GeoMediaItem | null>(null);

  const selectedBeat = visible.find(b => b.id === selectedBeatId) ?? null;
  const placeId = selectedBeat ? readingFocus(selectedBeat, selectedPerson).nodeId : selectedNodeId;
  const selectedNode = EVEREST_1960_NODES.find(n => n.id === placeId) ?? null;
  const sourcePhase = phase === 'all' ? selectedBeat?.phase : phase;
  const missingFromDraft = !!selectedBeat && !draft.some(b =>
    b.phase === sourcePhase && b.id === selectedBeat.id);
  const mappedBeats = useMemo(() => selectedBeat ? [selectedBeat] : visible, [visible, selectedBeat]);

  const handleSelectNode = useCallback((node: EverestNode) => {
    setSelectedNodeId(node.id);
    setSelectedBeatId(null);
    setSidebarMode('detail');
    setSidebarOpen(true);
    setFocusTicket(t => t + 1);
  }, []);

  function openEvent(id: string) {
    setSelectedBeatId(id);
    setSelectedNodeId(null);
    setSidebarMode('detail');
    setSidebarOpen(true);
    setFocusTicket(t => t + 1);
  }

  function handleSelectBeat(beat: TimelineBeat) {
    if (visible.some(b => b.id === beat.id)) openEvent(beat.id);
  }

  function clearDetail() {
    setSelectedBeatId(null);
    setSelectedNodeId(null);
  }

  function showIndex() {
    clearDetail();
    setSidebarMode('detail');
  }

  function changePerson(person: PersonProfile | null) {
    clearDetail();
    setSelectedPerson(person);
  }

  function handleReturnFullRoute() {
    showIndex();
    setSelectedPerson(null);
    setRangePct([0, 100]);
    setFocusTicket(t => t + 1);
  }

  function changeRange(next: WindowPct) {
    setRangePct(next);
    if (!selectedBeat || !visibleBeats([selectedBeat], next, selectedPerson).length) clearDetail();
  }

  // Move the same time window across original records, drafts and reading layers.
  function projectView(rows: readonly TimelineBeat[], next: Phase, scale: boolean) {
    const projection = readingBeats(rows, next, scale);
    const range = reprojectWindow(beats, projection, rangePct);
    setRangePct(range);
    const candidates = visibleBeats(projection, range, selectedPerson);
    if (!candidates.some(b => b.id === selectedBeatId)) clearDetail();
    return candidates;
  }

  function changePhase(next: Phase) {
    if (phase === next) return;
    projectView(records, next, even);
    setPhase(next);
  }

  function saveDraft(next: readonly TimelineBeat[]) {
    if (editPhase) save([...draft.filter(b => b.phase !== editPhase), ...next]);
  }

  const timeline = (
    <TimelineElevationBar
      beats={beats}
      phase={phase}
      onPhase={changePhase}
      even={even}
      onScale={() => {
        projectView(records, phase, !even);
        setEven(!even);
      }}
      rangePct={rangePct}
      selectedBeatId={selectedBeat?.id ?? null}
      person={selectedPerson}
      onClearPerson={() => changePerson(null)}
      collapsed={timelineCollapsed}
      onToggleCollapsed={() => setTimelineCollapsed(v => !v)}
      onChangeRange={changeRange}
      onSelectBeat={handleSelectBeat}
      onReset={handleReturnFullRoute}
      canEdit={!!sourcePhase && store !== 'loading' && store !== 'protected'}
      missingFromDraft={missingFromDraft}
      onOpenEditor={() => sourcePhase && !missingFromDraft && setEditPhase(sourcePhase)}
    />
  );

  if (editPhase) {
    return (<>
      {pending && status.includes('重试') && <button className="retry-save" onClick={() => save(draft)}>重试保存</button>}
      <TimelineEditorPage
        beats={draft.filter(b => b.phase === editPhase)}
        initialId={selectedBeat?.id ?? null}
        saveStatus={status}
        onChangeBeats={saveDraft}
        onBackToMap={(id) => {
          setEditPhase(null);
          setPreview(hasDraft);
          const candidates = projectView(draft, phase, even);
          if (id && candidates.some(b => b.id === id)) openEvent(id);
          else showIndex();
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
          selectedNodeId={selectedNode?.id ?? null}
          selectedBeatId={selectedBeat?.id ?? null}
          selectedPerson={selectedPerson}
          layerFilterMode={layerFilterMode}
          historicalMode={historicalMode}
          historicalOpacity={historicalOpacity}
          is3D={is3D}
          compareLegacy={compareLegacy}
          sidebarOpen={sidebarOpen}
          focusTicket={focusTicket}
          mapView={mapView}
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
            onClick={() => {
              projectView(preview ? INITIAL_TIMELINE_BEATS : draft, phase, even);
              setPreview(!preview);
            }}>
            {preview ? '草稿预览 · 看原稿' : '原稿 · 看草稿'}
          </button>}
          <button
            type="button"
            className={`capsule-btn ${sidebarOpen && sidebarMode === 'detail' ? 'is-active' : ''}`}
            onClick={() => {
              showIndex();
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
          key={[preview, selectedPerson?.id, selectedBeat?.id, selectedNodeId].join('/')}
          visible={visible}
          phase={phase}
          onPhase={changePhase}
          onSelectBeat={handleSelectBeat}
          onIndex={showIndex}
          open={sidebarOpen}
          mode={sidebarMode}
          selectedNode={selectedNode}
          selectedBeat={selectedBeat}
          selectedPerson={selectedPerson}
          onChangeMode={setSidebarMode}
          onSelectNodeById={id => {
            const node = EVEREST_1960_NODES.find(n => n.id === id);
            if (node) handleSelectNode(node);
          }}
          onSelectPerson={changePerson}
          onOpenLightbox={setLightboxMedia}
          onReturnFullRoute={() => {
            setPhase('all');
            handleReturnFullRoute();
          }}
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
