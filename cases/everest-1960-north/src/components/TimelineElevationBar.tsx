import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, RotateCcw, SlidersHorizontal, X } from 'lucide-react';
import { elevationScale } from './editorModel';
import { PHASE_NAMES, connectHeights, lastDate, readingFocus, stageRange, visibleBeats, type Phase, type WindowPct } from '../reading';
import {
  TIMELINE_STAGE_META,
  type PersonProfile,
  type TimelineBeat,
  type TimelineStageId,
} from '../data/everestEntities';
import './timeline.css';

interface TimelineElevationBarProps {
  readonly phase: Phase;
  readonly onPhase: (next: Phase) => void;
  readonly even: boolean;
  readonly onScale: () => void;
  readonly beats: readonly TimelineBeat[];
  readonly person: PersonProfile | null;
  readonly onClearPerson: () => void;
  readonly rangePct: WindowPct;
  readonly selectedBeatId: string | null;
  readonly collapsed: boolean;
  readonly onToggleCollapsed: () => void;
  readonly onChangeRange: (range: WindowPct) => void;
  readonly onSelectBeat: (beat: TimelineBeat) => void;
  readonly onReset: () => void;
  readonly canEdit: boolean;
  readonly missingFromDraft: boolean;
  readonly onOpenEditor: () => void;
}

const PAD_LEFT = 42;
const PAD_RIGHT = 20;
const PAD_TOP = 14;
const PAD_BOTTOM = 35;

type Drag = {
  id: number;
  mode: 'start' | 'end' | 'window';
  startX: number;
  initial: WindowPct;
};

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

function moveWindow({ mode, initial: [a, b] }: Drag, delta: number): WindowPct {
  if (mode === 'start') return [clamp(a + delta, 0, b), b];
  if (mode === 'end') return [a, clamp(b + delta, a, 100)];
  const step = clamp(delta, -a, 100 - b);
  return [a + step, b + step];
}

function windowText(timed: readonly TimelineBeat[], count: number) {
  if (!timed.length) return '区间内无关联记录';
  const first = timed[0].date.slice(5);
  const last = lastDate(timed[timed.length - 1]).slice(5);
  return (first === last ? first : first + ' — ' + last) + ' · ' + count + ' 条';
}

export function TimelineElevationBar({
  beats, phase, onPhase, even, onScale, person, onClearPerson,
  rangePct, selectedBeatId, collapsed, onToggleCollapsed, onChangeRange,
  onSelectBeat, onReset, onOpenEditor, canEdit, missingFromDraft,
}: TimelineElevationBarProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [size, setSize] = useState({ width: 920, height: 108 });
  const dragRef = useRef<Drag | null>(null);
  const [preview, setPreview] = useState<WindowPct | null>(null);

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

  const cancel = () => {
    const drag = dragRef.current;
    dragRef.current = null;
    if (drag && svgRef.current?.hasPointerCapture(drag.id)) svgRef.current.releasePointerCapture(drag.id);
    setPreview(null);
  };

  // A brush is a local preview until release. Interrupting it must not clear the
  // selected record or move the map, including when switching scales mid-drag.
  useEffect(() => {
    cancel();
    const escape = (e: KeyboardEvent) => { if (e.key === 'Escape') cancel(); };
    window.addEventListener('keydown', escape);
    window.addEventListener('blur', cancel);
    return () => {
      window.removeEventListener('keydown', escape);
      window.removeEventListener('blur', cancel);
    };
  }, [phase, even, person, rangePct, collapsed, size.width, size.height]);

  const plotW = Math.max(120, size.width - PAD_LEFT - PAD_RIGHT);
  const plotH = Math.max(24, size.height - PAD_TOP - PAD_BOTTOM);
  const plotBottom = PAD_TOP + plotH;
  const xOfPct = (pct: number) => PAD_LEFT + (pct / 100) * plotW;
  const { low, high, marks } = elevationScale(beats);
  const yOfElev = (elev: number) => plotBottom - ((elev - low) / (high - low)) * plotH;

  const startDrag = (mode: Drag['mode'], e: React.PointerEvent<SVGElement>) => {
    if (dragRef.current || e.button !== 0) return;
    e.preventDefault();
    dragRef.current = { id: e.pointerId, mode, startX: e.clientX, initial: rangePct };
    svgRef.current?.setPointerCapture(e.pointerId);
  };
  const updateDrag = (e: React.PointerEvent<SVGSVGElement>, commit: boolean) => {
    const drag = dragRef.current;
    if (!drag || drag.id !== e.pointerId) return;
    const next = moveWindow(drag, (e.clientX - drag.startX) * 100 / plotW);
    if (!commit) return setPreview(next);
    cancel();
    if (next[0] !== rangePct[0] || next[1] !== rangePct[1]) onChangeRange(next);
  };

  const brush = preview ?? rangePct;
  const timed = visibleBeats(beats, brush, null);
  const active = new Set(person ? visibleBeats(timed, brush, person) : timed);
  const windowLabel = windowText(timed, active.size);
  const toggle = () => {
    onToggleCollapsed();
    // The app mounts the collapsed button inside the map and the open dock below it.
    requestAnimationFrame(() => document.getElementById('timeline-toggle')?.focus({ preventScroll: true }));
  };
  if (collapsed) {
    return (
      <button type="button" id="timeline-toggle" className="timeline-collapsed-pill" onClick={toggle}
        aria-expanded={false} title="向左展开时间-海拔折线轴">
        <ChevronLeft size={15} />
        <span>时间海拔轴</span>
        <span className="timeline-collapsed-meta">{person && person.name + ' · '}{windowLabel}</span>
      </button>
    );
  }

  const rx1 = xOfPct(brush[0]);
  const rx2 = xOfPct(brush[1]);
  const points = beats.map(beat => {
    const related = !person || beat.personIds.includes(person.id);
    // Unrelated group records remain visible only as grey context. Never link
    // the two sides of a gap in an individual's recorded journey.
    const { elevationM } = readingFocus(beat, related ? person : null);
    const inRange = active.has(beat);
    return {
      beat, inRange, related, elevationM, selected: inRange && beat.id === selectedBeatId,
      x: xOfPct(beat.nonlinearX), y: elevationM === null ? plotBottom : yOfElev(elevationM),
    };
  });

  // Date labels sit in their own band. Reserve room for the selected record,
  // both gaps and the endpoints before filling any remaining space.
  const labels = new Map<string, { x: number; width: number; text: string }>();
  const priority = (p: typeof points[number], i: number) => p.selected ? 0
    : p.beat.precision === 'missing' ? 1 : i === 0 || i === points.length - 1 ? 2 : p.inRange ? 3 : 4;
  const ordered = points.map((point, i) => ({ point, rank: priority(point, i) })).sort((a, b) => a.rank - b.rank);
  for (const { point: { beat, x } } of ordered) {
    const text = beat.shortLabel && beat.shortLabel.length <= 12 ? beat.shortLabel : beat.date.slice(5);
    const width = Array.from(text).reduce((n, char) => n + (char.charCodeAt(0) < 128 ? 7 : 12), 4);
    const center = clamp(x, width / 2 + 3, size.width - width / 2 - 3);
    if (![...labels.values()].some(other => Math.abs(center - other.x) < (width + other.width) / 2 + 6)) {
      labels.set(beat.id, { x: center, width, text });
    }
  }

  const handle = (i: 0 | 1) => {
    const x = i ? rx2 : rx1;
    const min = i ? brush[0] : 0;
    const max = i ? 100 : brush[1];
    const label = i ? '选区终点' : '选区起点';
    const step = (e: React.KeyboardEvent) => {
      if (dragRef.current) return;
      const stops = beats.map(b => b.nonlinearX);
      let value: number;
      switch (e.key) {
        case 'Home': value = min; break;
        case 'End': value = max; break;
        case 'ArrowLeft': case 'ArrowDown':
          value = stops.filter(x => x < brush[i]).at(-1) ?? min;
          break;
        case 'ArrowRight': case 'ArrowUp':
          value = stops.find(x => x > brush[i]) ?? max;
          break;
        default: return;
      }
      e.preventDefault();
      value = clamp(value, min, max);
      if (value !== brush[i]) onChangeRange(i ? [brush[0], value] : [value, brush[1]]);
    };
    const hit = rx2 - rx1 < 22 ? x + (i ? 9 : -9) : x;
    const edge = i ? timed.at(-1) : timed[0];
    return (
      <g className="tl-handle" role="slider" tabIndex={0} aria-label={label}
        aria-valuemin={min} aria-valuemax={max} aria-valuenow={brush[i]}
        aria-valuetext={edge?.timeLabel ?? '区间内无记录'} onKeyDown={step}
        onPointerDown={e => startDrag(i ? 'end' : 'start', e)}>
        <title>{label}，拖动或用方向键逐条调整</title>
        <line x1={hit} y1={PAD_TOP - 10} x2={hit} y2={plotBottom + 6} stroke="transparent" strokeWidth={20} />
        <line x1={x} y1={PAD_TOP - 8} x2={x} y2={plotBottom + 6} stroke="#0f172a" strokeWidth={1.8} />
      </g>
    );
  };

  const limited = rangePct[0] > 0 || rangePct[1] < 100;
  const needsEvent = phase === 'all' && !selectedBeatId;
  return (
    <section className="timeline-dock" aria-label="时间与海拔联动轴">
      <div className="timeline-toolbar">
        <div className="phase-switch" role="group" aria-label="行程层级">
          {(Object.keys(PHASE_NAMES) as Phase[]).map(id => (
            <button key={id} type="button" aria-pressed={id === phase} onClick={() => onPhase(id)}>
              {PHASE_NAMES[id]}
            </button>
          ))}
        </div>
        <div className="timeline-stage-strip">
          {(Object.keys(TIMELINE_STAGE_META) as TimelineStageId[]).map(sid => {
            const next = stageRange(beats, sid);
            if (!next) return null;
            const st = TIMELINE_STAGE_META[sid];
            return (
              <button key={sid} type="button" className="stage-chip" onClick={() => onChangeRange(next)}
                title={'一键刷选：' + st.label}>
                <span className="stage-dot" style={{ background: st.color }} />
                <span>{st.label}</span>
              </button>
            );
          })}
        </div>
        <div className="timeline-actions">
          {person && <button type="button" className="mini-btn tl-person" title="取消人物筛选"
            aria-label={'取消人物筛选 ' + person.name} onClick={onClearPerson}>
            <span>{person.name}</span><X size={12} />
          </button>}
          <button type="button" className="mini-btn" onClick={onScale} title="切换非线性时间尺度 / 等距事件序">
            {even ? '等距事件' : '分段时间'}
          </button>
          <button type="button" className="mini-btn" onClick={onOpenEditor} disabled={!canEdit || needsEvent || missingFromDraft}
            title={missingFromDraft ? '这条原始记录已从草稿删除，请在草稿中选择其他记录'
              : needsEvent ? '请先在全程中选择一条记录，再编辑所属层' : '编辑本层事件的本地草稿'}>
            <SlidersHorizontal size={12} /><span>{missingFromDraft ? '草稿中已删除' : '编辑事件'}</span>
          </button>
          <button type="button" className="icon-btn-sm" onClick={onReset} title="重置全段时间轴">
            <RotateCcw size={13} />
          </button>
          <button type="button" id="timeline-toggle" className="icon-btn-sm" onClick={toggle}
            aria-expanded={true} title="向右收缩至右下角">
            <ChevronRight size={15} />
          </button>
        </div>
      </div>

      <div className="axis-note">
        <span>记载海拔（米）</span>
        <span className="tl-hint">空心点为约略或推算　·　拖动竖线或用方向键调整</span>
        {needsEvent && <span className="tl-edit-hint">先选记录再编辑</span>}
        <div className="tl-selection">
          <span className="timeline-window-readout" aria-live={preview ? 'off' : 'polite'}>
            {preview && '预览 · '}{windowLabel}
          </span>
          {limited && <button type="button" onClick={() => onChangeRange([0, 100])}>恢复本层时段</button>}
        </div>
      </div>
      <div className="timeline-chart-wrap" ref={wrapRef}>
        <svg ref={svgRef} width={size.width} height={size.height} className="timeline-svg"
          onPointerMove={e => updateDrag(e, false)} onPointerUp={e => updateDrag(e, true)}
          onPointerCancel={e => { if (dragRef.current?.id === e.pointerId) cancel(); }}
          onLostPointerCapture={e => { if (dragRef.current?.id === e.pointerId) cancel(); }}>
          <title>时间与记载海拔。横向间距不代表实际用时。</title>
          {marks.map(e => {
            const y = yOfElev(e);
            return (
              <g key={e}>
                <line x1={PAD_LEFT} y1={y} x2={size.width - PAD_RIGHT} y2={y} stroke="#e2e8f0" />
                <text x={PAD_LEFT - 7} y={y + 3} textAnchor="end" fontSize={10} fill="#64748b">{e}</text>
              </g>
            );
          })}

          {points.map((pt, i) => {
            const next = points[i + 1];
            if (!next || !connectHeights(pt.beat, next.beat, person)) return null;
            const st = TIMELINE_STAGE_META[next.beat.stage];
            const visible = pt.inRange && next.inRange;
            return (
              <g key={pt.beat.id} data-segment={pt.beat.id + '-' + next.beat.id}>
                <polygon points={[pt.x, plotBottom, pt.x, pt.y, next.x, next.y, next.x, plotBottom].join(' ')}
                  fill={visible ? st.tint : '#f1f5f9'} />
                <line x1={pt.x} y1={pt.y} x2={next.x} y2={next.y}
                  stroke={visible ? st.color : '#cbd5e1'} strokeWidth={visible ? 2.4 : 1.5} />
              </g>
            );
          })}

          <rect x={PAD_LEFT} y={PAD_TOP - 4} width={rx1 - PAD_LEFT} height={plotH + 10}
            fill="#f1f5f9" fillOpacity={0.68} pointerEvents="none" />
          <rect x={rx2} y={PAD_TOP - 4} width={Math.max(0, size.width - PAD_RIGHT - rx2)} height={plotH + 10}
            fill="#f1f5f9" fillOpacity={0.68} pointerEvents="none" />
          <rect x={rx1} y={PAD_TOP - 4} width={Math.max(0, rx2 - rx1)} height={plotH + 10}
            fill="transparent" className="tl-window" onPointerDown={e => startDrag('window', e)} />
          {handle(0)}
          {handle(1)}

          {points.map(({ beat, x, y, inRange, selected, related, elevationM }, i) => {
            const color = inRange ? TIMELINE_STAGE_META[beat.stage].color : '#94a3b8';
            const label = labels.get(beat.id);
            const distance = Math.min(x - (points[i - 1]?.x ?? 0), (points[i + 1]?.x ?? size.width) - x);
            const radius = clamp(distance / 2, 4, 12);
            const title = [beat.timeLabel, beat.title, !related ? '未关联该人物' :
              elevationM === null ? '无记载海拔' : elevationM + ' 米'].join(' · ');
            const select = () => { if (inRange && !dragRef.current) onSelectBeat(beat); };
            return (
              <g key={beat.id}>
                <g className="tl-node" data-event={beat.id} role="button" tabIndex={inRange ? 0 : -1}
                  aria-disabled={!inRange} aria-pressed={selected} aria-label={title} onClick={select}
                  onKeyDown={e => {
                    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(); }
                  }}>
                  <title>{title}</title>
                  <circle cx={x} cy={y} r={radius} fill="transparent" />
                  {selected && <circle cx={x} cy={y} r={9} fill={color} fillOpacity={0.18} />}
                  {elevationM === null ? (
                    <text x={x} y={y + 3} textAnchor="middle" fontSize={11}
                      fill={selected ? '#991b1b' : inRange ? '#334155' : '#94a3b8'}>
                      {beat.precision === 'missing' ? distance < 22 ? '缺' : '缺项' : '—'}
                    </text>
                  ) : (
                    <circle cx={x} cy={y} r={selected ? 5.6 : inRange ? 4.6 : 3}
                      fill={beat.precision === 'exact' ? color : '#fff'}
                      stroke={selected ? '#0f172a' : beat.precision === 'exact' ? '#fff' : color} strokeWidth={1.8}/>
                  )}
                </g>
                {label && <text className="tl-caption" x={label.x} y={plotBottom + 24} textAnchor="middle"
                  fontSize={11.5} fontWeight={selected ? 700 : 500} aria-hidden="true" onClick={select}
                  fill={selected ? '#991b1b' : inRange ? '#334155' : '#94a3b8'}>
                  {label.text}
                </text>}
              </g>
            );
          })}
        </svg>
      </div>
    </section>
  );
}
