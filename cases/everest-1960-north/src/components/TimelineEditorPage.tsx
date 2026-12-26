import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Plus, Trash2 } from 'lucide-react';
import { changeDraft, connectHeights } from '../data/timeline';
import { EVEREST_1960_NODES } from '../data/everest1960';
import {
  TIMELINE_STAGE_META,
  type BeatPrecision,
  type TimelineBeat,
  type TimelineStageId,
} from '../data/everestEntities';

interface TimelineEditorPageProps {
  readonly beats: readonly TimelineBeat[];
  readonly onChangeBeats: (next: readonly TimelineBeat[]) => void;
  readonly onBackToMap: () => void;
}

const MIN_ELEV = 4800;
const MAX_ELEV = 9050;
const PAD_LEFT = 48;
const PAD_RIGHT = 28;
const PAD_TOP = 24;
const PAD_BOTTOM = 34;

export function TimelineEditorPage({ beats, onChangeBeats, onBackToMap }: TimelineEditorPageProps) {
  const [selectedId, setSelectedId] = useState<string>(beats[0]?.id ?? '');
  const chartWrapRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [size, setSize] = useState({ width: 960, height: 220 });
  const dragNodeRef = useRef<string | null>(null);

  useEffect(() => {
    const el = chartWrapRef.current;
    if (!el) return;
    const update = () => {
      const r = el.getBoundingClientRect();
      if (r.width > 120 && r.height > 80) {
        setSize({ width: Math.round(r.width), height: Math.round(r.height) });
      }
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const selectedBeat = beats.find((b) => b.id === selectedId) ?? beats[0] ?? null;

  const plotW = Math.max(120, size.width - PAD_LEFT - PAD_RIGHT);
  const plotH = Math.max(60, size.height - PAD_TOP - PAD_BOTTOM);
  const plotBottom = PAD_TOP + plotH;

  const xOfPct = (pct: number) => PAD_LEFT + (pct / 100) * plotW;
  const yOfElev = (elev: number) =>
    plotBottom - ((Math.max(MIN_ELEV, Math.min(MAX_ELEV, elev)) - MIN_ELEV) / (MAX_ELEV - MIN_ELEV)) * plotH;

  const updateBeat = (id: string, patch: Partial<TimelineBeat>) => {
    const next = beats
      .map((b) => (b.id === id ? changeDraft(b, patch) : b))
      .sort((a, b) => a.nonlinearX - b.nonlinearX);
    onChangeBeats(next);
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const dragId = dragNodeRef.current;
    const svg = svgRef.current;
    if (!dragId || !svg) return;
    const rect = svg.getBoundingClientRect();
    const lx = e.clientX - rect.left;
    const ly = e.clientY - rect.top;
    const nextPct = Math.max(2, Math.min(98, Number((((lx - PAD_LEFT) / plotW) * 100).toFixed(1))));
    const elevRatio = Math.max(0, Math.min(1, (plotBottom - ly) / plotH));
    const nextElev = Math.round((MIN_ELEV + elevRatio * (MAX_ELEV - MIN_ELEV)) / 10) * 10;
    updateBeat(dragId, { nonlinearX: nextPct, elevationM: nextElev });
  };

  const handlePointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    if (dragNodeRef.current) {
      dragNodeRef.current = null;
      svgRef.current?.releasePointerCapture(e.pointerId);
    }
  };

  const addNode = () => {
    const id = `custom_${Date.now()}`;
    const gap = beats.slice(1).map((b, i) => ({ left: beats[i].nonlinearX, width: b.nonlinearX - beats[i].nonlinearX }))
      .sort((a, b) => b.width - a.width)[0];
    const nextX = gap ? gap.left + gap.width / 2 : 50;
    const created: TimelineBeat = {
      id,
      phase: selectedBeat?.phase ?? 'summit_daily',
      timeLabel: '待填时间',
      shortLabel: '新节点',
      title: '新增时间节点',
      nodeId: null,
      elevationM: null,
      nonlinearX: nextX,
      stage: 'descent',
      precision: 'inferred',
      variants: [],
      draft: true,
      summary: '在时间-海拔折线编辑器中新增的草稿节点。',
      sources: ['草稿'],
      personIds: [],
    };
    onChangeBeats([...beats, created].sort((a, b) => a.nonlinearX - b.nonlinearX));
    setSelectedId(id);
  };

  const deleteNode = (id: string) => {
    if (beats.length <= 2) return;
    const next = beats.filter((b) => b.id !== id);
    onChangeBeats(next);
    if (selectedId === id) setSelectedId(next[0]?.id ?? '');
  };

  return (
    <div className="editor-page">
      <header className="editor-topbar">
        <div className="editor-topbar-left">
          <button type="button" className="btn-outline" onClick={onBackToMap}>
            <ArrowLeft size={14} />
            <span>返回地图视图</span>
          </button>
          <span className="editor-title">时间-海拔折线通用编辑器</span>
          <span className="editor-hint">仅修改本页草稿。横向拖动调整排版，日期按文字记录。刷新后恢复原记录。</span>
        </div>
        <button type="button" className="btn-primary" onClick={addNode}>
          <Plus size={14} />
          <span>新增时间节点</span>
        </button>
      </header>

      {/* Top 40%: Live Interactive Time-Elevation Chart */}
      <section className="editor-top-40">
        <div className="editor-chart-wrap" ref={chartWrapRef}>
          <svg
            ref={svgRef}
            width={size.width}
            height={size.height}
            className="timeline-svg"
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
          >
            {[5000, 6000, 7000, 8000, 8882].map((e) => {
              const y = yOfElev(e);
              return (
                <g key={e}>
                  <line x1={PAD_LEFT} y1={y} x2={size.width - PAD_RIGHT} y2={y} stroke="#f1f5f9" strokeWidth={1} />
                  <text x={PAD_LEFT - 8} y={y + 4} textAnchor="end" fontSize={10.5} fill="#94a3b8">
                    {e}m
                  </text>
                </g>
              );
            })}

            {beats.map((b, i) => {
              if (i === beats.length - 1) return null;
              const next = beats[i + 1];
              if (!connectHeights(b, next) || b.elevationM === null || next.elevationM === null) return null;
              const x1 = xOfPct(b.nonlinearX);
              const y1 = yOfElev(b.elevationM);
              const x2 = xOfPct(next.nonlinearX);
              const y2 = yOfElev(next.elevationM);
              const st = TIMELINE_STAGE_META[next.stage];
              return (
                <g key={`${b.id}-${next.id}`}>
                  <polygon points={`${x1},${plotBottom} ${x1},${y1} ${x2},${y2} ${x2},${plotBottom}`} fill={st.tint} />
                  <line
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke={st.color}
                    strokeWidth={2.5}
                  />
                </g>
              );
            })}

            {beats.map((b) => {
              const x = xOfPct(b.nonlinearX);
              const y = b.elevationM === null ? plotBottom - 8 : yOfElev(b.elevationM);
              const st = TIMELINE_STAGE_META[b.stage];
              const isSel = selectedBeat?.id === b.id;
              return (
                <g
                  key={b.id}
                  style={{ cursor: 'grab' }}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    setSelectedId(b.id);
                    if (b.precision === 'missing') return;
                    dragNodeRef.current = b.id;
                    svgRef.current?.setPointerCapture(e.pointerId);
                  }}
                >
                  <title>{b.timeLabel} · {b.title}</title>
                  {b.elevationM === null ? <text x={x} y={y} fontSize={12} textAnchor="middle">{b.precision === 'missing' ? '缺' : '—'}</text> : <>
                  {isSel && <circle cx={x} cy={y} r={12} fill={st.color} fillOpacity={0.16} />}
                  <circle
                    cx={x}
                    cy={y}
                    r={isSel ? 6.5 : 5}
                    fill={b.precision === 'missing' ? '#ffffff' : st.color}
                    stroke={isSel ? '#0f172a' : '#ffffff'}
                    strokeWidth={2}
                  />
                  </>}
                  {(isSel || beats.length * 72 < plotW) && <text
                    x={x}
                    y={plotBottom + 18}
                    textAnchor="middle"
                    fontSize={10.5}
                    fontWeight={isSel ? 600 : 400}
                    fill={isSel ? '#0f172a' : '#64748b'}
                  >
                    {b.shortLabel}
                  </text>}
                </g>
              );
            })}
          </svg>
        </div>
      </section>

      {/* Bottom 60%: Node List + Free Property Editor */}
      <section className="editor-bottom-60">
        <aside className="editor-list-pane">
          <div className="editor-pane-head">
            <span>时间轴节点（{beats.length}）</span>
          </div>
          <div className="editor-node-list">
            {beats.map((b) => {
              const st = TIMELINE_STAGE_META[b.stage];
              const isSel = selectedBeat?.id === b.id;
              return (
                <div
                  key={b.id}
                  className={`editor-node-row ${isSel ? 'is-selected' : ''}`}
                  onClick={() => setSelectedId(b.id)}
                >
                  <div className="editor-node-row-main">
                    <span className="stage-dot" style={{ background: st.color }} />
                    <div>
                      <div className="editor-node-title">{b.title}</div>
                      <div className="editor-node-sub">
                        {b.timeLabel} · {st.label}
                      </div>
                    </div>
                  </div>
                  <span className="editor-node-elev">{b.elevationM === null ? "未载" : b.elevationM + " m"}</span>
                </div>
              );
            })}
          </div>
        </aside>

        <main className="editor-form-pane">
          {selectedBeat ? (
            <div className="editor-form-inner">
              <div className="editor-form-head">
                <h3>编辑节点：{selectedBeat.title}</h3>
                {beats.length > 2 && (
                  <button
                    type="button"
                    className="btn-danger-ghost"
                    onClick={() => deleteNode(selectedBeat.id)}
                    title="删除此节点"
                  >
                    <Trash2 size={14} />
                    <span>删除</span>
                  </button>
                )}
              </div>

              <div className="editor-form-grid">
                <label className="form-field">
                  <span>时间完整标签</span>
                  <input
                    type="text"
                    value={selectedBeat.timeLabel}
                    onChange={(e) => updateBeat(selectedBeat.id, { timeLabel: e.target.value })}
                  />
                </label>
                <label className="form-field">
                  <span>横轴简写刻度</span>
                  <input
                    type="text"
                    value={selectedBeat.shortLabel}
                    onChange={(e) => updateBeat(selectedBeat.id, { shortLabel: e.target.value })}
                  />
                </label>
                <label className="form-field">
                  <span>海拔高度（m，支持拖动折线点）</span>
                  <input
                    type="number"
                    min={4800}
                    max={9050}
                    step={10}
                    disabled={selectedBeat.precision === 'missing'}
                    value={selectedBeat.elevationM ?? ''}
                    onChange={(e) => updateBeat(selectedBeat.id, { elevationM: e.target.value === '' ? null : Number(e.target.value) })}
                  />
                </label>

                <label className="form-field span-2">
                  <span>事件标题</span>
                  <input
                    type="text"
                    value={selectedBeat.title}
                    onChange={(e) => updateBeat(selectedBeat.id, { title: e.target.value })}
                  />
                </label>
                <label className="form-field">
                  <span>非线性时间轴位置（0–100%）</span>
                  <input
                    type="number"
                    min={2}
                    max={98}
                    step={1}
                    value={selectedBeat.nonlinearX}
                    onChange={(e) =>
                      updateBeat(selectedBeat.id, {
                        nonlinearX: Math.max(2, Math.min(98, Number(e.target.value) || 50)),
                      })
                    }
                  />
                </label>

                <label className="form-field">
                  <span>预设事件阶段（色段）</span>
                  <select
                    value={selectedBeat.stage}
                    onChange={(e) => updateBeat(selectedBeat.id, { stage: e.target.value as TimelineStageId })}
                  >
                    {(Object.keys(TIMELINE_STAGE_META) as TimelineStageId[]).map((sid) => (
                      <option key={sid} value={sid}>
                        {TIMELINE_STAGE_META[sid].label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="form-field">
                  <span>关联地图地点</span>
                  <select
                    disabled={selectedBeat.precision === 'missing'}
                    value={selectedBeat.nodeId ?? ''}
                    onChange={(e) => updateBeat(selectedBeat.id, { nodeId: e.target.value || null })}
                  >
                    <option value="">无关联地点</option>
                    {EVEREST_1960_NODES.map((n) => (
                      <option key={n.id} value={n.id}>
                        {n.orderLabel} · {n.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="form-field">
                  <span>时间精度</span>
                  <select
                    value={selectedBeat.precision}
                    onChange={(e) => updateBeat(selectedBeat.id, { precision: e.target.value as BeatPrecision })}
                  >
                    <option value="exact">按原记载</option>
                    <option value="approximate">约略时间</option>
                    <option value="inferred">约计 / 回推</option>
                    <option value="missing">史料缺失日期</option>
                  </select>
                </label>

                <label className="form-field span-3">
                  <span>事件正文（用于纯白详情卡展示）</span>
                  <textarea
                    rows={3}
                    value={selectedBeat.summary}
                    onChange={(e) => updateBeat(selectedBeat.id, { summary: e.target.value })}
                  />
                </label>
              </div>
            </div>
          ) : null}
        </main>
      </section>
    </div>
  );
}
