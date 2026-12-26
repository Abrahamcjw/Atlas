import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Plus, Trash2 } from 'lucide-react';
import { CORE_SOURCES, EVEREST_1960_NODES, type AccountVariant } from '../data/everest1960';
import {
  EVEREST_PEOPLE, TIMELINE_STAGE_META,
  type BeatPrecision, type TimelineBeat, type TimelineStageId,
} from '../data/everestEntities';
import { changeStop, elevationScale, insertByDate, moveTick, orderedStops, swapSameDay, updateEvent } from './editorModel';
import { PHASE_NAMES } from '../reading';
import { validTimeLabel } from '../../scripts/validate.mjs';
import './editor.css';

interface TimelineEditorPageProps {
  readonly beats: readonly TimelineBeat[];
  readonly onChangeBeats: (next: readonly TimelineBeat[]) => void;
  readonly onBackToMap: (selectedId?: string) => void;
  readonly initialId?: string | null;
  readonly saveStatus?: string;
}

const stages = Object.values(TIMELINE_STAGE_META);
const isGap = (b: TimelineBeat) => b.precision === 'missing';
const timeDetail = (b: TimelineBeat) => b.timeLabel.replace(/^(?:1960-)?\d{2}-\d{2}\s*/, '');
const tickText = (b: TimelineBeat) => b.shortLabel || b.date.slice(5);

function ElevationField({ beat, onChange }: {
  beat: TimelineBeat;
  onChange: (value: number | null) => void;
}) {
  // Keep partial keystrokes out of the chart and the saved draft.
  const [invalid, setInvalid] = useState<string | null>(null);
  return (
    <label className="form-field">
      <span>史料海拔（米）</span>
      <input type="number" min="4800" max="9050" step="any" disabled={isGap(beat)}
        value={invalid ?? beat.elevationM ?? ''} placeholder="未记载" aria-invalid={invalid !== null}
        onChange={e => {
          if (!e.target.validity.valid) {
            setInvalid(e.target.value);
            return;
          }
          setInvalid(null);
          onChange(e.target.value === '' ? null : e.target.valueAsNumber);
        }}
        onBlur={() => setInvalid(null)}
      />
      {invalid !== null && <small role="alert">限 4800–9050 米，超出范围不保存。</small>}
    </label>
  );
}

function SourcePicker({ values, onChange }: {
  values: readonly string[];
  onChange: (next: string[]) => void;
}) {
  const [name, setName] = useState('');
  const add = () => {
    const ref = name.trim();
    if (ref && !values.includes(ref)) onChange([...values, ref]);
    setName('');
  };
  return (
    <div className="ed-sources">
      {values.map(s => (
        <button key={s} type="button" title={'移除 ' + s}
          onClick={() => onChange(values.filter(source => source !== s))}>{s} ×</button>
      ))}
      <input type="text" list="ed-refs" value={name} aria-label="来源名称或简称" placeholder="选择或输入来源"
        onChange={e => setName(e.target.value)}
        onKeyDown={e => {
          if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); add(); }
        }} />
      <button type="button" className="btn-outline" onClick={add} disabled={!name.trim()}>添加来源</button>
    </div>
  );
}

function RouteEditor({ beat, onChange }: {
  beat: TimelineBeat;
  onChange: (stops: readonly string[]) => void;
}) {
  const [place, setPlace] = useState('');
  const stops = orderedStops(beat);
  if (isGap(beat)) return <div className="ed-note">史料缺项，不能添加途经地点。</div>;
  const edit = (index: number, action: 'earlier' | 'later' | 'remove') => {
    const next = changeStop(beat, index, action);
    if (next) onChange(next);
  };
  return (
    <details className="ed-route">
      <summary>途经顺序（{stops.length} 站）</summary>
      {!beat.nodeId ? <p>请先在上方选择关联地点，作为本条事件的地图焦点。</p> : <>
        <p>按记载添加地点，往返可重复添加。仅一站时不画线。焦点至少保留一次，更换关联地点会清空原路线和海拔。</p>
        <ol>
          {stops.map((id, index) => {
            const place = EVEREST_1960_NODES.find(n => n.id === id);
            const locked = id === beat.nodeId && stops.indexOf(id) === stops.lastIndexOf(id);
            return (
              <li key={index}>
                <span>{index + 1}. {place?.name}{!place?.coordinates && '（约略位置）'}{id === beat.nodeId && <b>焦点</b>}</span>
                <div>
                  <button type="button" className="btn-outline" disabled={!index} onClick={() => edit(index, 'earlier')}>前移</button>
                  <button type="button" className="btn-outline" disabled={index === stops.length - 1} onClick={() => edit(index, 'later')}>后移</button>
                  <button type="button" className="btn-danger-ghost" disabled={locked}
                    title={locked ? '至少保留一次关联地点' : '移除这一站'} onClick={() => edit(index, 'remove')}>移除</button>
                </div>
              </li>
            );
          })}
        </ol>
        <div className="ed-route-add">
          <select aria-label="选择途经地点" value={place} onChange={e => setPlace(e.target.value)}>
            <option value="">选择途经地点</option>
            {EVEREST_1960_NODES.map(n => <option key={n.id} value={n.id}>{n.name}</option>)}
          </select>
          <button type="button" className="btn-outline" disabled={!place}
            onClick={() => { onChange([...stops, place]); setPlace(''); }}>添加一站</button>
        </div>
      </>}
    </details>
  );
}

function Chart({ beats, selected, select, space }: {
  beats: readonly TimelineBeat[];
  selected: number;
  select: (id: string) => void;
  space: (index: number, pct: number) => void;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const drag = useRef<{ index: number; startX: number; pct: number } | null>(null);
  const [size, setSize] = useState({ width: 900, height: 200 });
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setSize({
      width: Math.round(entry.contentRect.width), height: Math.round(entry.contentRect.height),
    }));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const w = Math.max(100, size.width - 80);
  const bottom = Math.max(50, size.height - 40);
  const { low, high, marks } = elevationScale(beats);
  const y = (height: number) => bottom - ((height - low) / (high - low)) * (bottom - 14);
  const points = beats.map(b => ({
    x: 46 + w * b.nonlinearX / 100,
    y: isGap(b) || b.elevationM === null ? null : y(b.elevationM),
  }));
  const ticks = new Map<number, { label: string; cx: number; radius: number }>();
  // Keep the selected label legible, then fill available space without overlaps.
  for (const index of [selected, ...beats.keys()]) {
    if (!points[index] || ticks.has(index)) continue;
    const raw = tickText(beats[index]);
    const label = raw.length > 13 ? raw.slice(0, 12) + '…' : raw;
    const radius = Array.from(label).reduce((width, c) => width + (c.charCodeAt(0) > 255 ? 6 : 3.5), 6);
    const cx = Math.max(radius, Math.min(size.width - radius, points[index].x));
    if (![...ticks.values()].some(t => Math.abs(t.cx - cx) < t.radius + radius))
      ticks.set(index, { label, cx, radius });
  }
  return (
    <div className="editor-chart-wrap" ref={wrap}>
      <svg width={size.width} height={size.height} className="timeline-svg"
        onPointerMove={e => {
          const d = drag.current;
          if (!d || Math.abs(e.clientX - d.startX) < 3) return;
          space(d.index, d.pct + 100 * (e.clientX - d.startX) / w);
        }}
        onPointerUp={() => { drag.current = null; }}
        onPointerCancel={() => { drag.current = null; }}
        onLostPointerCapture={() => { drag.current = null; }}
      >
        <title>事件与海拔。横向拖动只调整显示间距，空白处未记录海拔。</title>
        {marks.map(m =>
          <g key={m}>
            <line x1={45} x2={size.width - 12} y1={y(m)} y2={y(m)} stroke="#e9edf2" />
            <text x={39} y={y(m) + 4} textAnchor="end" fontSize={10} fill="#64748b">{m}m</text>
          </g>
        )}
        {points.map((p, i) => {
          const prev = points[i - 1];
          if (p.y === null || !prev || prev.y === null) return null;
          const stage = TIMELINE_STAGE_META[beats[i].stage];
          return (
            <g key={beats[i].id}>
              <polygon points={[prev.x, bottom, prev.x, prev.y, p.x, p.y, p.x, bottom].join(' ')} fill={stage.tint} />
              <line x1={prev.x} y1={prev.y} x2={p.x} y2={p.y} stroke={stage.color} strokeWidth={2.3} />
            </g>
          );
        })}
        {points.map((p, i) => {
          const b = beats[i], active = i === selected, tick = ticks.get(i);
          const color = TIMELINE_STAGE_META[b.stage].color;
          const cy = p.y ?? bottom + 8;
          return (
            <g key={b.id} className="ed-point" onPointerDown={e => {
              if (!e.isPrimary || e.button !== 0) return;
              select(b.id);
              drag.current = { index: i, startX: e.clientX, pct: b.nonlinearX };
              e.currentTarget.setPointerCapture(e.pointerId);
            }}>
              <title>{b.timeLabel} · {b.title}</title>
              {active && <line x1={p.x} x2={p.x} y1={6} y2={bottom + 8} stroke={color} strokeDasharray="3 4" />}
              <circle cx={p.x} cy={cy} r={11} fill="transparent" />
              {p.y === null
                ? <text x={p.x} y={cy + 3} textAnchor="middle" fontSize={10} fill={active ? '#b91c1c' : '#64748b'}>{isGap(b) ? '缺' : '—'}</text>
                : <circle cx={p.x} cy={cy} r={active ? 6 : 4.5}
                    stroke={active ? '#0f172a' : b.precision === 'exact' ? '#fff' : color}
                    strokeWidth={2} fill={b.precision === 'exact' ? color : '#fff'} />}
              {tick && <text x={tick.cx} y={bottom + 30} textAnchor="middle" fontSize={11}
                fill={active ? '#0f172a' : '#64748b'} fontWeight={active ? 700 : 400}>{tick.label}</text>}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export function TimelineEditorPage({ beats, onChangeBeats, onBackToMap, initialId, saveStatus }: TimelineEditorPageProps) {
  const [selectedId, select] = useState(initialId ?? beats[0]?.id);
  const selected = Math.max(0, beats.findIndex(b => b.id === selectedId));
  const beat = beats[selected];
  const list = useRef<HTMLDivElement>(null);
  const form = useRef<HTMLElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    list.current?.querySelector('[aria-current="true"]')?.scrollIntoView({ block: 'nearest' });
    form.current?.scrollTo(0, 0);
  }, [beat?.id]);
  if (!beat) return <button type="button" onClick={() => onBackToMap()}>返回地图</button>;

  const patch = (changes: Partial<TimelineBeat>) =>
    onChangeBeats(beats.map(b => b.id === beat.id ? updateEvent(b, changes) : b));
  const patchVariants = (variants: readonly AccountVariant[]) =>
    patch({ variants, hasDispute: variants.length > 0 });
  const changeVariant = (index: number, changes: Partial<AccountVariant>) =>
    patchVariants(beat.variants.map((v, i) => i === index ? { ...v, ...changes } : v));

  function addEvent(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const date = String(data.get('date'));
    const title = String(data.get('title')).trim();
    const stage = String(data.get('stage')) as TimelineStageId;
    const precision = String(data.get('precision')) as BeatPrecision;
    if (!title || !date || !stage || !precision) return;
    const event: TimelineBeat = {
      id: 'custom_' + Date.now(), phase: beat.phase, title, date, stage, precision,
      shortLabel: date.slice(5), timeLabel: date, nonlinearX: 0,
      summary: '', nodeId: null, elevationM: null, routeNodeIds: [], personIds: [],
      sources: [], variants: [], hasDispute: false,
    };
    onChangeBeats(insertByDate(beats, event));
    select(event.id);
    dialog.current?.close();
    e.currentTarget.reset();
  }

  function changeDate(date: string) {
    if (!/^1960-\d{2}-\d{2}$/.test(date) || date === beat.date) return;
    onChangeBeats(insertByDate(beats, updateEvent(beat, {date})));
  }

  function deleteEvent() {
    if (beats.length < 2 || !window.confirm('从当前草稿删除「' + beat.title + '」？原始记录保留。')) return;
    const next = beats.filter(b => b.id !== beat.id);
    select(next[Math.min(selected, next.length - 1)].id);
    onChangeBeats(next);
  }

  const precisionOptions = <>
    <option value="exact">明确记载</option>
    <option value="approximate">约略记载</option>
    <option value="inferred">推算</option>
    <option value="missing">史料缺项</option>
  </>;
  const stageOptions = stages.map(s => <option key={s.id} value={s.id}>{s.label}</option>);
  const canMove = (offset: number) => beats[selected + offset]?.date === beat.date;
  const phase = PHASE_NAMES[beat.phase];
  return (
    <div className="editor-page ed">
      <header className="editor-topbar">
        <div className="editor-topbar-left">
          <button type="button" className="btn-outline" onClick={() => onBackToMap(beat.id)}>
            <ArrowLeft size={14} />返回地图
          </button>
          <span className="editor-title">{phase} · 编辑草稿</span>
        </div>
        <span className="ed-status" role="status">{saveStatus}</span>
        <button type="button" className="btn-primary" onClick={() => dialog.current?.showModal()}>
          <Plus size={14} />新增事件
        </button>
      </header>

      <section className="editor-top-40">
        <div className="ed-preview">
          <strong>{beat.timeLabel}　{beat.title}</strong>
          <span>{isGap(beat) ? '史料缺项' : beat.elevationM === null ? '海拔未记载' : beat.elevationM + ' 米'}</span>
          <span className="ed-help">横向拖动只调整间距。日期和海拔请在下方修改。</span>
        </div>
        <Chart beats={beats} selected={selected} select={select} space={(i, pct) =>
          onChangeBeats(beats.map((b, k) => k === i ? { ...b, nonlinearX: moveTick(beats, i, pct) } : b))
        } />
      </section>

      <section className="editor-bottom-60">
        <aside className="editor-list-pane">
          <div className="editor-pane-head">事件记录（{beats.length}）</div>
          <div className="editor-node-list" ref={list}>
            {beats.map((b, i) =>
              <button key={b.id} type="button" aria-current={i === selected}
                className={'editor-node-row' + (i === selected ? ' is-selected' : '')}
                onClick={() => select(b.id)}>
                <span className="editor-node-row-main">
                  <span className="stage-dot" style={{ background: TIMELINE_STAGE_META[b.stage].color }} />
                  <span>
                    <span className="editor-node-sub">{b.timeLabel}</span>
                    <span className="editor-node-title">{b.title || '待填写标题'}</span>
                  </span>
                </span>
                <span className="editor-node-elev">{isGap(b) ? '缺项' : b.elevationM === null ? '—' : b.elevationM + 'm'}</span>
              </button>
            )}
          </div>
          <select className="ed-compact" aria-label="选择事件" value={beat.id} onChange={e => select(e.target.value)}>
            {beats.map(b => <option key={b.id} value={b.id}>{b.timeLabel} · {b.title}</option>)}
          </select>
        </aside>
        <main className="editor-form-pane" ref={form}>
          <div className="editor-form-inner" key={beat.id}>
            <div className="editor-form-head">
              <h3>事件详情</h3>
              {(canMove(-1) || canMove(1)) && <>
                <button type="button" className="btn-outline" disabled={!canMove(-1)}
                  onClick={() => onChangeBeats(swapSameDay(beats, selected, -1))}>同日前移</button>
                <button type="button" className="btn-outline" disabled={!canMove(1)}
                  onClick={() => onChangeBeats(swapSameDay(beats, selected, 1))}>同日后移</button>
              </>}
              <button type="button" className="btn-danger-ghost" disabled={beats.length < 2} onClick={deleteEvent}>
                <Trash2 size={14} />删除
              </button>
            </div>

            <div className="editor-form-grid">
              <label className="form-field span-2">
                <span>事件标题</span>
                <input value={beat.title} onChange={e => patch({ title: e.target.value })} />
              </label>
              <label className="form-field">
                <span>阶段</span>
                <select value={beat.stage} onChange={e => patch({ stage: e.target.value as TimelineStageId })}>
                  {stageOptions}
                </select>
              </label>
              <label className="form-field">
                <span>起始日期（决定先后）</span>
                <input type="date" min="1960-01-01" max="1960-12-31" value={beat.date}
                  onChange={e => changeDate(e.target.value)} />
              </label>
              <label className="form-field">
                <span>时刻或时段说明</span>
                <input value={timeDetail(beat)} placeholder="可留空" aria-invalid={!validTimeLabel(beat.date, beat.timeLabel)} onChange={e =>
                  patch({ timeLabel: beat.date + (e.target.value ? ' ' + e.target.value : '') })} />
                {!validTimeLabel(beat.date, beat.timeLabel) &&
                  <small role="alert">请检查结束日期是否有效且不早于起始日期，修正后将自动保存。</small>}
              </label>
              <label className="form-field">
                <span>时间依据</span>
                <select value={beat.precision} onChange={e => {
                  const precision = e.target.value as BeatPrecision;
                  if (precision === 'missing' && !window.confirm('标为缺项将清空草稿的地点、路线、海拔和参与人物。继续吗？')) return;
                  patch({ precision });
                }}>{precisionOptions}</select>
              </label>
              <label className="form-field">
                <span>横轴简称</span>
                <input value={beat.shortLabel} onChange={e => patch({ shortLabel: e.target.value })} />
              </label>
              <label className="form-field">
                <span>关联地点</span>
                <select disabled={isGap(beat)} value={beat.nodeId ?? ''} onChange={e => patch({ nodeId: e.target.value || null })}>
                  <option value="">未定位</option>
                  {EVEREST_1960_NODES.map(n => <option key={n.id} value={n.id}>{n.name}</option>)}
                </select>
              </label>
              <ElevationField beat={beat} onChange={elevationM => patch({ elevationM })} />
              {!isGap(beat) && <div className="ed-note">更换地点会清空原路线与海拔。未记载的海拔请留空。</div>}
              {isGap(beat) && <label className="form-field span-3">
                <span>缺项说明</span>
                <input value={beat.missingNote ?? ''} onChange={e => patch({ missingNote: e.target.value })} />
              </label>}
              <label className="form-field span-3">
                <span>事件正文</span>
                <textarea rows={3} value={beat.summary} onChange={e => patch({ summary: e.target.value })} />
              </label>
              {!isGap(beat) && <fieldset className="ed-group">
                <legend>参与人物</legend>
                <div className="ed-people">
                  {EVEREST_PEOPLE.map(p => (
                    <label key={p.id}>
                      <input type="checkbox" checked={beat.personIds.includes(p.id)} onChange={e =>
                        patch({ personIds: e.target.checked ? [...beat.personIds, p.id] : beat.personIds.filter(id => id !== p.id) })} />
                      {p.name}
                    </label>
                  ))}
                </div>
              </fieldset>}
              <fieldset className="ed-group">
                <legend>事件来源</legend>
                <SourcePicker values={beat.sources} onChange={sources => patch({ sources })} />
                <datalist id="ed-refs">
                  {CORE_SOURCES.map(s => <option value={s.abbr} key={s.abbr}>{s.title}</option>)}
                </datalist>
              </fieldset>
              <RouteEditor key={beat.nodeId} beat={beat} onChange={routeNodeIds => patch({ routeNodeIds })} />
              <fieldset className="ed-group">
                <legend>异说与出处</legend>
                {beat.variants.map((v, i) => (
                  <div key={i} className="ed-variant">
                    <label className="form-field"><span>异说名称</span>
                      <input value={v.label} onChange={e => changeVariant(i, { label: e.target.value })} />
                    </label>
                    <label className="form-field"><span>异说原意</span>
                      <textarea rows={2} value={v.text} onChange={e => changeVariant(i, { text: e.target.value })} />
                    </label>
                    <SourcePicker values={v.sources} onChange={sources => changeVariant(i, { sources })} />
                    <button className="btn-danger-ghost" type="button" onClick={() => {
                      if (window.confirm('从草稿移除这条异说及其出处？')) patchVariants(beat.variants.filter((_, j) => i !== j));
                    }}>移除异说</button>
                  </div>
                ))}
                <button className="btn-outline" type="button" onClick={() =>
                  patchVariants([...beat.variants, { label: '', text: '', sources: [] }])}>添加异说</button>
              </fieldset>
            </div>
          </div>
        </main>
      </section>

      <dialog ref={dialog} aria-label="新增事件">
        <form onSubmit={addEvent}>
          <h3>新增事件 · {phase}</h3>
          <label className="form-field"><span>起始日期</span>
            <input required name="date" type="date" min="1960-01-01" max="1960-12-31" />
          </label>
          <label className="form-field"><span>事件标题</span><input required name="title" pattern=".*\S.*" /></label>
          <label className="form-field"><span>阶段</span>
            <select name="stage" required defaultValue=""><option disabled value="">选择阶段</option>{stageOptions}</select>
          </label>
          <label className="form-field"><span>时间依据</span>
            <select name="precision" required defaultValue=""><option disabled value="">选择依据</option>{precisionOptions}</select>
          </label>
          <div>
            <button type="button" className="btn-outline" onClick={() => dialog.current?.close()}>取消</button>
            <button type="submit" className="btn-primary">加入草稿</button>
          </div>
        </form>
      </dialog>
    </div>
  );
}
