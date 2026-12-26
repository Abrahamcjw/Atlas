import { useEffect, useMemo, useRef, useState } from 'react';
import { elevationScale } from './editorModel';
import { PHASE_NAMES, within, type Phase } from '../reading';
import { ChevronLeft, ChevronRight, RotateCcw, SlidersHorizontal } from 'lucide-react';
import {
  TIMELINE_STAGE_META,
  type TimelineBeat,
  type TimelineStageId,
} from '../data/everestEntities';

interface TimelineElevationBarProps {
  readonly phase: Phase;
  readonly onPhase: (next: Phase) => void;
  readonly even: boolean;
  readonly onScale: () => void;
  readonly beats: readonly TimelineBeat[];
  readonly rangePct: readonly [number, number];
  readonly selectedBeatId: string | null;
  readonly collapsed: boolean;
  readonly onToggleCollapsed: () => void;
  readonly onChangeRange: (range: readonly [number, number]) => void;
  readonly onSelectBeat: (beat: TimelineBeat) => void;
  readonly onReset: () => void;
  readonly canEdit: boolean;
  readonly onOpenEditor: () => void;
}

const PAD_LEFT = 42;
const PAD_RIGHT = 20;
const PAD_TOP = 14;
const PAD_BOTTOM = 28;

export function TimelineElevationBar({
  beats, phase, onPhase, even, onScale,
  rangePct,
  selectedBeatId,
  collapsed,
  onToggleCollapsed,
  onChangeRange,
  onSelectBeat,
  onReset,
  onOpenEditor, canEdit,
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

  const plotW = Math.max(120, size.width - PAD_LEFT - PAD_RIGHT);
  const plotH = Math.max(40, size.height - PAD_TOP - PAD_BOTTOM);
  const plotBottom = PAD_TOP + plotH;

  const xOfPct = (pct: number) => PAD_LEFT + (pct / 100) * plotW;
  const { low, high, marks } = elevationScale(beats);
  const yOfElev = (elev: number) => plotBottom - ((elev - low) / (high - low)) * plotH;

  const clientXToPct = (clientX: number): number => {
    const svg = svgRef.current;
    if (!svg) return 0;
    const rect = svg.getBoundingClientRect();
    if (rect.width <= 0) return 0;
    const localX = clientX - rect.left;
    const pct = ((localX - PAD_LEFT) / plotW) * 100;
    return Math.max(0, Math.min(100, Number(pct.toFixed(1))));
  };

  const points = useMemo(
    () =>
      beats.map(beat => {
        const pct = beat.nonlinearX;
        const inRange = within(beat, rangePct);
        return {
          beat,
          pct,
          x: xOfPct(pct),
          y: beat.elevationM === null ? plotBottom - 8 : yOfElev(beat.elevationM),
          inRange,
        };
      }),
    [beats, rangePct, size.width, size.height],
  );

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
      const nextStart = Math.max(0, Math.min(rangePct[1] - 0.25, d.initStart + delta));
      onChangeRange([nextStart, rangePct[1]]);
    } else if (d.mode === 'end') {
      const nextEnd = Math.min(100, Math.max(rangePct[0] + 0.25, d.initEnd + delta));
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
    const matched = points.filter((p) => p.beat.stage === stageId);
    if (!matched.length) return;
    const start = points.indexOf(matched[0]);
    const end = points.indexOf(matched[matched.length - 1]);
    const minP = start ? (points[start - 1].pct + points[start].pct) / 2 : 0;
    const maxP = end < points.length - 1 ? (points[end + 1].pct + points[end].pct) / 2 : 100;
    onChangeRange([minP, maxP]);
  };

  const rx1 = xOfPct(rangePct[0]);
  const rx2 = xOfPct(rangePct[1]);
  const activePoints = points.filter((p) => p.inRange);
  const windowLabel = activePoints.length
    ? activePoints.length === 1 ? activePoints[0].beat.shortLabel
      : `${activePoints[0].beat.shortLabel} — ${activePoints[activePoints.length - 1].beat.shortLabel}`
    : '当前区间无节点';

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
  const minLabelGap = phase === 'summit_hourly' ? 75 : 58;
  let lastLabelX = -999;
  const focusX = points.find(p => p.beat.id === selectedBeatId)?.x;

  return (
    <section className="timeline-dock" aria-label="时间与海拔联动轴">
      <div className="timeline-toolbar">
        <div className="phase-switch" aria-label="行程层级">
          {(Object.keys(PHASE_NAMES) as Phase[]).map(id => (
            <button key={id} type="button" aria-pressed={id === phase} onClick={() => onPhase(id)}>
              {PHASE_NAMES[id]}
            </button>
          ))}
        </div>
        <div className="timeline-stage-strip">
          {(Object.keys(TIMELINE_STAGE_META) as TimelineStageId[]).map((sid) => {
            if (!beats.some(b => b.stage === sid)) return null;
            const st = TIMELINE_STAGE_META[sid];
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
          <span className="timeline-window-readout">{windowLabel}</span>
          <button
            type="button"
            className="mini-btn"
            onClick={onScale}
            title="切换非线性时间尺度 / 等距事件序"
          >
            {even ? '等距事件' : '分段时间'}
          </button>
          <button type="button" className="mini-btn" onClick={onOpenEditor} disabled={!canEdit} title="编辑本层事件的本地草稿">
            <SlidersHorizontal size={12} />
            <span>编辑事件</span>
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

      <div className="axis-note">
        <span>记载海拔（米）</span>
        <span>{even ? '各事件等距排列' : '时间按段展开'}　·　空心点为约略或推算　·　拖动两端竖线筛选</span>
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
          {marks.map((e) => {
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
            if (pt.beat.elevationM === null || next.beat.elevationM === null) return null;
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
            const noHeight = pt.beat.elevationM === null;
            const label = pt.beat.shortLabel || pt.beat.date.slice(5);
            const nearFocus = focusX !== undefined && Math.abs(focusX - pt.x) < minLabelGap;
            const showLabel = (pt.x - lastLabelX >= minLabelGap && !nearFocus) || isSel;
            if (showLabel) lastLabelX = pt.x;
            return (
              <g key={pt.beat.id} className="tl-node" data-event={pt.beat.id} role="button" tabIndex={0}
                aria-label={pt.beat.timeLabel + ' ' + pt.beat.title}
                onKeyDown={e => {
                  if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelectBeat(pt.beat); }
                }} onClick={() => onSelectBeat(pt.beat)}>
                <title>{pt.beat.timeLabel} · {pt.beat.title}{noHeight ? '' : ' · ' + pt.beat.elevationM + ' 米'}</title>
                <rect x={pt.x-11} y={pt.y-9} width={22} height={Math.max(20,plotBottom + 27 - pt.y)}
                  fill="transparent" />
                {isSel && <circle cx={pt.x} cy={pt.y} r={10} fill={color} fillOpacity={0.18} />}
                <circle cx={pt.x} cy={pt.y} r={10} fill="transparent" />
                {noHeight ? (
                  <text x={pt.x} y={pt.y} fill={pt.inRange ? '#526174' : '#aeb7c4'} textAnchor="middle" fontSize={11}>
                    {pt.beat.precision === 'missing' ? '缺项' : '未记'}
                  </text>
                ) : (
                  <circle cx={pt.x} cy={pt.y} r={isSel ? 6 : pt.inRange ? 4.8 : 3}
                    fill={pt.beat.precision === 'exact' ? color : '#fff'}
                    stroke={pt.beat.precision === 'exact' ? '#fff' : color} strokeWidth={2}/>
                )}
                {showLabel && (
                  <text
                    x={pt.x}
                    y={plotBottom + 16}
                    textAnchor="middle"
                    fontSize={11.5}
                    fontWeight={isSel ? 600 : pt.inRange ? 500 : 400}
                    fill={isSel ? '#0f172a' : pt.inRange ? '#334155' : '#94a3b8'}
                  >
                    {label}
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
