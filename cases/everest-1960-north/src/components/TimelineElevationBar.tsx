import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, RotateCcw, SlidersHorizontal } from 'lucide-react';
import {
  TIMELINE_STAGE_META,
  type TimelineBeat,
  type PersonProfile,
  type TimelineStageId,
} from '../data/everestEntities';

import { connectHeights, stageRange, type PositionedBeat, type Scale, type Scope } from '../data/timeline';

interface TimelineElevationBarProps {
  readonly beats: readonly PositionedBeat[];
  readonly active: readonly PositionedBeat[];
  readonly scale: Scale;
  readonly scope: Scope;
  readonly person: PersonProfile | null;
  readonly onClearPerson: () => void;
  readonly onChangeScope: (scope: Scope) => void;
  readonly onChangeScale: (scale: Scale) => void;
  readonly rangePct: readonly [number, number];
  readonly selectedBeatId: string | null;
  readonly collapsed: boolean;
  readonly onToggleCollapsed: () => void;
  readonly onChangeRange: (range: readonly [number, number]) => void;
  readonly onSelectBeat: (beat: TimelineBeat) => void;
  readonly onReset: () => void;
  readonly onOpenEditor: () => void;
}

const PAD_LEFT = 42;
const PAD_RIGHT = 20;
const PAD_TOP = 14;
const PAD_BOTTOM = 26;

export function TimelineElevationBar({
  beats, active, scope, scale, person, onClearPerson, onChangeScope, onChangeScale,
  rangePct,
  selectedBeatId,
  collapsed,
  onToggleCollapsed,
  onChangeRange,
  onSelectBeat,
  onReset,
  onOpenEditor,
}: TimelineElevationBarProps) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [size, setSize] = useState({ width: 920, height: 108 });
  const dragRef = useRef<{
    mode: 'start' | 'end' | 'window';
    initStart: number;
    initEnd: number;
    anchorPct: number;
  } | null>(null);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el || collapsed) return;
    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 120 && rect.height > 40) {
        setSize({ width: Math.round(rect.width), height: Math.round(rect.height) });
      }
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [collapsed]);

  const high = scope === 'hourly' && beats.every(b => b.elevationM === null || (b.elevationM >= 8350 && b.elevationM <= 8950));
  const MIN_ELEV = high ? 8350 : 4800;
  const MAX_ELEV = high ? 8950 : 9050;
  const plotW = Math.max(120, size.width - PAD_LEFT - PAD_RIGHT);
  const plotH = Math.max(40, size.height - PAD_TOP - PAD_BOTTOM);
  const plotBottom = PAD_TOP + plotH;

  const xOfPct = (pct: number) => PAD_LEFT + (pct / 100) * plotW;
  const yOfElev = (elev: number) =>
    plotBottom - ((Math.max(MIN_ELEV, Math.min(MAX_ELEV, elev)) - MIN_ELEV) / (MAX_ELEV - MIN_ELEV)) * plotH;

  const clientXToPct = (clientX: number): number => {
    const svg = svgRef.current;
    if (!svg) return 0;
    const rect = svg.getBoundingClientRect();
    if (rect.width <= 0) return 0;
    const localX = clientX - rect.left;
    const pct = ((localX - PAD_LEFT) / plotW) * 100;
    return Math.max(0, Math.min(100, Number(pct.toFixed(1))));
  };

  const points = beats.map(beat => ({
    beat, pct: beat.pct, x: xOfPct(beat.pct),
    y: beat.elevationM === null ? plotBottom - 7 : yOfElev(beat.elevationM),
    inRange: active.includes(beat),
  }));

  const startDrag = (mode: 'start' | 'end' | 'window', e: React.PointerEvent<SVGElement>) => {
    e.stopPropagation();
    e.preventDefault();
    dragRef.current = {
      mode,
      initStart: rangePct[0],
      initEnd: rangePct[1],
      anchorPct: clientXToPct(e.clientX),
    };
    svgRef.current?.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const d = dragRef.current;
    if (!d) return;
    const curPct = clientXToPct(e.clientX);
    const delta = curPct - d.anchorPct;
    if (d.mode === 'start') {
      const nextStart = Math.max(0, Math.min(rangePct[1] - 1, d.initStart + delta));
      onChangeRange([nextStart, rangePct[1]]);
    } else if (d.mode === 'end') {
      const nextEnd = Math.min(100, Math.max(rangePct[0] + 1, d.initEnd + delta));
      onChangeRange([rangePct[0], nextEnd]);
    } else {
      const width = d.initEnd - d.initStart;
      const nextStart = Math.max(0, Math.min(100 - width, d.initStart + delta));
      onChangeRange([nextStart, nextStart + width]);
    }
  };

  const endDrag = (e: React.PointerEvent<SVGSVGElement>) => {
    if (dragRef.current) {
      dragRef.current = null;
      svgRef.current?.releasePointerCapture(e.pointerId);
    }
  };

  const selectStage = (stageId: TimelineStageId) => {
    const range = stageRange(beats, stageId);
    if (range) onChangeRange(range);
  };

  const rx1 = xOfPct(rangePct[0]);
  const rx2 = xOfPct(rangePct[1]);
  const activePoints = points.filter((p) => p.inRange);
  const windowLabel = activePoints.length
    ? `${activePoints[0].beat.shortLabel} → ${activePoints[activePoints.length - 1].beat.shortLabel}`
    : '区间内无关联记录';

  if (collapsed) {
    return (
      <button
        type="button"
        className="timeline-collapsed-pill"
        onClick={onToggleCollapsed}
        title="向左展开时间-海拔折线轴"
      >
        <ChevronLeft size={15} />
        <span>时间海拔轴</span>
        <span className="timeline-collapsed-meta">{windowLabel}</span>
      </button>
    );
  }

  // Decide tick label stride dynamically so labels never collide on narrower screens
  const minLabelGap = size.width < 600 ? 56 : 62;
  let lastLabelX = -999;
  const selectedX = points.find(p => p.beat.id === selectedBeatId)?.x;
  const keyLabels = points.filter(p => p.beat.elevationM === null).map(p => p.x);

  return (
    <section className="timeline-dock" aria-label="时间与海拔联动轴">
      <div className="timeline-toolbar">
        <div className="timeline-stage-strip">
          <select className="timeline-scope" aria-label="时间层次" value={scope}
            onChange={e => onChangeScope(e.target.value as Scope)}>
            <option value="all">3–5 月全程</option>
            <option value="daily">总攻逐日</option>
            <option value="hourly">冲顶逐时</option>
          </select>
          {person && <button type="button" className="mini-btn" title="取消人物筛选" onClick={onClearPerson}>
            {person.name} ×
          </button>}
          {(Object.keys(TIMELINE_STAGE_META) as TimelineStageId[]).map((sid) => {
            const st = TIMELINE_STAGE_META[sid];
            if (!stageRange(beats, sid)) return null;
            return (
              <button
                key={sid}
                type="button"
                className="stage-chip"
                onClick={() => selectStage(sid)}
                title={`一键刷选：${st.label}`}
              >
                <span className="stage-dot" style={{ background: st.color }} />
                <span>{st.label}</span>
              </button>
            );
          })}
        </div>

        <div className="timeline-actions">
          <span className="axis-note">1960 年记载 · 米</span>
          <span className="timeline-window-readout" aria-live="polite">{windowLabel}</span>
          <button
            type="button"
            className={`mini-btn ${scale === 'nonlinear' ? 'is-active' : ''}`}
            onClick={() => onChangeScale(scale === 'nonlinear' ? 'even' : 'nonlinear')}
            title="切换非线性时间尺度 / 等距事件序"
          >
            {scale === 'nonlinear' ? '非线性时间' : '等距事件序'}
          </button>
          <button type="button" className="mini-btn" onClick={onOpenEditor} title="进入 40%/60% 通用折线编辑器">
            <SlidersHorizontal size={12} />
            <span>编辑折线</span>
          </button>
          <button type="button" className="icon-btn-sm" onClick={onReset} title="重置全段时间轴">
            <RotateCcw size={13} />
          </button>
          <button
            type="button"
            className="icon-btn-sm"
            onClick={onToggleCollapsed}
            title="向右收缩至右下角"
          >
            <ChevronRight size={15} />
          </button>
        </div>
      </div>

      <div className="timeline-chart-wrap" ref={wrapRef}>
        <svg
          ref={svgRef}
          width={size.width}
          height={size.height}
          className="timeline-svg"
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
        >
          {/* Subtle Elevation Grid */}
          {(high ? [8500, 8700, 8882] : [5000, 7000, 8882]).map((e) => {
            const y = yOfElev(e);
            return (
              <g key={e}>
                <line x1={PAD_LEFT} y1={y} x2={size.width - PAD_RIGHT} y2={y} stroke="#f1f5f9" strokeWidth={1} />
                <text x={PAD_LEFT - 6} y={y + 3} textAnchor="end" fontSize={10} fill="#94a3b8">
                  {e}
                </text>
              </g>
            );
          })}

          {/* Multi-color Segments & Area */}
          {points.map((pt, i) => {
            if (i === points.length - 1) return null;
            const next = points[i + 1];
            if (!connectHeights(pt.beat, next.beat)) return null;
            const st = TIMELINE_STAGE_META[next.beat.stage];
            const segInRange = pt.inRange && next.inRange;
            const strokeColor = segInRange ? st.color : '#cbd5e1';
            const fillColor = segInRange ? st.tint : 'rgba(148, 163, 184, 0.08)';
            return (
              <g key={`${pt.beat.id}-${next.beat.id}`}>
                <polygon
                  points={`${pt.x},${plotBottom} ${pt.x},${pt.y} ${next.x},${next.y} ${next.x},${plotBottom}`}
                  fill={fillColor}
                />
                <line
                  x1={pt.x}
                  y1={pt.y}
                  x2={next.x}
                  y2={next.y}
                  stroke={strokeColor}
                  strokeWidth={segInRange ? 2.4 : 1.5}
                />
              </g>
            );
          })}

          {/* Exterior Gray Masks (outside brush window) */}
          {rx1 > PAD_LEFT && (
            <rect
              x={PAD_LEFT}
              y={PAD_TOP - 4}
              width={Math.max(0, rx1 - PAD_LEFT)}
              height={plotH + 6}
              fill="rgba(241, 245, 249, 0.68)"
              pointerEvents="none"
            />
          )}
          {rx2 < size.width - PAD_RIGHT && (
            <rect
              x={rx2}
              y={PAD_TOP - 4}
              width={Math.max(0, size.width - PAD_RIGHT - rx2)}
              height={plotH + 6}
              fill="rgba(241, 245, 249, 0.68)"
              pointerEvents="none"
            />
          )}

          {/* Draggable Window Interior */}
          <rect
            x={rx1}
            y={PAD_TOP - 4}
            width={Math.max(4, rx2 - rx1)}
            height={plotH + 6}
            fill="transparent"
            className="tl-window"
            onPointerDown={(e) => startDrag('window', e)}
          />

          {/* Clean Straight Vertical Brush Lines (invisible 14px hit area + crisp 1.8px line) */}
          <g className="tl-handle" onPointerDown={(e) => startDrag('start', e)}>
            <line x1={rx1} y1={PAD_TOP - 6} x2={rx1} y2={plotBottom + 4} stroke="transparent" strokeWidth={14} />
            <line x1={rx1} y1={PAD_TOP - 6} x2={rx1} y2={plotBottom + 4} stroke="#0f172a" strokeWidth={1.8} />
          </g>
          <g className="tl-handle" onPointerDown={(e) => startDrag('end', e)}>
            <line x1={rx2} y1={PAD_TOP - 6} x2={rx2} y2={plotBottom + 4} stroke="transparent" strokeWidth={14} />
            <line x1={rx2} y1={PAD_TOP - 6} x2={rx2} y2={plotBottom + 4} stroke="#0f172a" strokeWidth={1.8} />
          </g>

          {/* Beat Nodes & Responsive Time Ticks */}
          {points.map((pt) => {
            const st = TIMELINE_STAGE_META[pt.beat.stage];
            const isSel = pt.beat.id === selectedBeatId;
            const color = pt.inRange ? st.color : '#94a3b8';
            const missing = pt.beat.elevationM === null;
            const nearSelected = selectedX !== undefined && Math.abs(pt.x - selectedX) < minLabelGap;
            const showLabel = isSel || (!nearSelected && (missing || (pt.x - lastLabelX >= minLabelGap &&
              !keyLabels.some(x => Math.abs(x - pt.x) < minLabelGap))));
            if (showLabel) lastLabelX = pt.x;
            return (
              <g key={pt.beat.id} className="tl-node" role="button" tabIndex={pt.inRange ? 0 : -1} aria-disabled={!pt.inRange}
                data-event={pt.beat.id} aria-pressed={isSel}
                aria-label={`${pt.beat.timeLabel} ${pt.beat.title}`}
                onKeyDown={e => {
                  if (pt.inRange && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); onSelectBeat(pt.beat); }
                }}
                onClick={() => pt.inRange && onSelectBeat(pt.beat)}>
                <title>{pt.beat.timeLabel} · {pt.beat.title} · {missing ? '无高程' : pt.beat.elevationM + ' 米'}</title>
                <circle cx={pt.x} cy={pt.y} r={9} fill="transparent" />
                {missing ? (
                  <text x={pt.x} y={pt.y} textAnchor="middle" fontSize={11} fill={isSel ? '#b91c1c' : color}>
                    {pt.beat.precision === 'missing' ? '缺' : '—'}
                  </text>
                ) : <>

                {isSel && <circle cx={pt.x} cy={pt.y} r={9} fill={color} fillOpacity={0.18} />}
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isSel ? 5.2 : pt.inRange ? 4 : 3}
                  fill={color}
                  stroke={isSel ? '#0f172a' : '#ffffff'}
                  strokeWidth={isSel ? 1.8 : 1.4}
                />
                </>}
                {showLabel && (
                  <text
                    x={Math.min(size.width - 32, pt.x)}
                    y={plotBottom + 16}
                    textAnchor="middle"
                    fontSize={10.5}
                    fontWeight={isSel ? 600 : pt.inRange ? 500 : 400}
                    fill={isSel ? '#0f172a' : pt.inRange ? '#334155' : '#94a3b8'}
                  >
                    {pt.beat.shortLabel}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    </section>
  );
}
