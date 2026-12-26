import { eventRoute } from './components/mapScene';
import { EVEREST_1960_NODES } from './data/everest1960';
import { EVEREST_PEOPLE, type PersonProfile, type TimelineBeat, type TimelineStageId } from './data/everestEntities';

// "All" is a reading view only. Drafts and evidence keep their three original layers.
export type Phase = TimelineBeat['phase'] | 'all';
export type WindowPct = readonly [number, number];
export const PHASE_NAMES = {
  all: '全程',
  acclimatization: '适应行军',
  summit_daily: '逐日行程',
  summit_hourly: '冲顶与下撤',
} as const satisfies Record<Phase, string>;

const phaseOrder = { acclimatization: 0, summit_daily: 1, summit_hourly: 2 };

/** One projection for the graph, map, list and entries opened from people. */
export function projectBeats(rows: readonly TimelineBeat[], even: boolean): readonly TimelineBeat[] {
  if (!even) return rows;
  return rows.map((row, i) => ({
    ...row, nonlinearX: rows.length === 1 ? 50 : 3 + (94 * i) / (rows.length - 1),
  }));
}

export function readingBeats(records: readonly TimelineBeat[], phase: Phase, even: boolean): readonly TimelineBeat[] {
  if (phase !== 'all') return projectBeats(records.filter(b => b.phase === phase), even);

  // Only the two known summaries are expanded. Preserve new events on the same
  // dates and keep a summary if its hourly records were removed in a draft.
  const expanded = new Set(records.filter(b => b.phase === 'summit_hourly').map(b => b.date));
  const rows = records.filter(b => {
    const summary = (b.id === 'day_0524' && b.date === '1960-05-24')
      || (b.id === 'day_0525' && b.date === '1960-05-25');
    return !summary || b.precision === 'missing' || !expanded.has(b.date);
  }).sort((a, b) => a.date.localeCompare(b.date) || phaseOrder[a.phase] - phaseOrder[b.phase]);
  if (even || rows.length <= 1) return projectBeats(rows, true);

  // Each layer has its own 0–100 layout. Use a separate overview scale with
  // wider gaps between hourly accounts. Within-day order comes from the editor.
  let width = 0;
  const offsets = rows.map((row, i) => {
    if (i) width += row.phase === 'summit_hourly' ? 5 : 4;
    return width;
  });
  return rows.map((row, i) => ({ ...row, nonlinearX: 3 + 94 * offsets[i] / width }));
}

export function within(row: TimelineBeat, [a, b]: WindowPct): boolean {
  return row.nonlinearX >= a && row.nonlinearX <= b;
}

export function visibleBeats(beats: readonly TimelineBeat[], range: WindowPct, person: PersonProfile | null) {
  return beats.filter(b => within(b, range) && (!person || (b.precision !== 'missing' && b.personIds.includes(person.id))));
}

type Focus = Pick<TimelineBeat, 'nodeId' | 'elevationM'>;
const noFocus: Focus = { nodeId: null, elevationM: null };

/** An individual reading anchor never replaces the group's record or supplies coordinates. */
export function readingFocus(beat: TimelineBeat, person: PersonProfile | null): Focus {
  if (beat.precision === 'missing' || (person && !beat.personIds.includes(person.id))) return noFocus;
  const { nodeId, elevationM } = beat;
  if (!person || !nodeId) return { nodeId, elevationM };
  const stops = eventRoute(beat, person);
  if (stops.includes(nodeId)) return { nodeId, elevationM };

  // 核验稿 §2.2、§3.1、§3.3。许竞退出和刘连满返营均在八号营有记载。
  // Do not infer an alternative from a segment maximum or a nearby place.
  const left = beat.id === 'day_0524' && beat.date === '1960-05-24'
    && nodeId === 'second_step' && person.id === 'xu_jing';
  const returned = beat.id === 'day_0525' && beat.date === '1960-05-25'
    && nodeId === 'summit_everest' && person.id === 'liu_lianman';
  if ((left || returned) && stops.includes('c8_8500')) {
    const camp = EVEREST_1960_NODES.find(n => n.id === 'c8_8500')!;
    return { nodeId: camp.id, elevationM: camp.histElevationNumM };
  }
  return noFocus;
}

export function connectHeights(a: TimelineBeat, b: TimelineBeat, person: PersonProfile | null) {
  // The acclimatization marches are separate expeditions. Adjacent accounts
  // without a recorded personal height must break the line, even within a day.
  return a.phase !== 'acclimatization' && b.phase !== 'acclimatization'
    && readingFocus(a, person).elevationM !== null && readingFocus(b, person).elevationM !== null;
}

// Use midpoints to leave room for both handles around even a single event.
function windowAround(rows: readonly TimelineBeat[], first: number, last: number): WindowPct {
  return [
    first ? (rows[first - 1].nonlinearX + rows[first].nonlinearX) / 2 : 0,
    last + 1 < rows.length ? (rows[last].nonlinearX + rows[last + 1].nonlinearX) / 2 : 100,
  ];
}

export function stageRange(rows: readonly TimelineBeat[], stage: TimelineStageId): WindowPct | null {
  const marchesOnly = rows.every(b => b.phase === 'acclimatization');
  const indices = rows.flatMap((b, i) => b.stage === stage
    && (marchesOnly || b.phase !== 'acclimatization') ? [i] : []);
  if (!indices.length) return null;
  let first = indices[0];
  // The descent starts at the summit. The person filter still excludes it for Liu.
  const previous = rows[first - 1];
  if (stage === 'descent' && (previous?.id === 'hr_06' || previous?.id === 'day_0525')) first--;
  return windowAround(rows, first, indices[indices.length - 1]);
}

export function lastDate(beat: TimelineBeat) {
  // Clock-only arrows such as "04:20 → ~04:35" provide no additional date.
  const end = /→\s*(?:1960-)?(\d{2}-\d{2})(?!\d)/.exec(beat.timeLabel);
  return end ? '1960-' + end[1] : beat.date;
}

function acrossLayers(old: readonly TimelineBeat[], next: readonly TimelineBeat[], range: WindowPct): WindowPct {
  const chosen = old.filter(b => within(b, range));
  const available = new Set(next.map(b => b.id));
  const kept = new Set(chosen.map(b => b.id));
  const replaced = chosen.filter(b => !available.has(b.id));
  // Retain shared IDs first so selecting one hour doesn't expand the whole day.
  const indices = next.flatMap((row, i) => kept.has(row.id)
    || replaced.some(b => b.date <= lastDate(row) && row.date <= lastDate(b)) ? [i] : []);
  if (indices.length) return windowAround(next, indices[0], indices[indices.length - 1]);

  // Keep an empty selection empty, near the corresponding edge or gap. A user
  // can then widen the brush or return to the entire layer in one action.
  const date = old.find(b => b.nonlinearX >= range[0])?.date;
  const right = date && next.find(b => b.date >= date);
  const end = right ? right.nonlinearX : 100;
  const start = next.filter(b => b.nonlinearX < end).at(-1)?.nonlinearX ?? 0;
  return [start + (end - start) / 3, end - (end - start) / 3];
}

export function reprojectWindow(old: readonly TimelineBeat[], next: readonly TimelineBeat[], range: WindowPct): WindowPct {
  if (range[0] === 0 && range[1] === 100) return range;
  if (old.length !== next.length || old.some((b, i) => b.id !== next[i].id)) {
    return acrossLayers(old, next, range);
  }

  // When only changing scale, project each handle between the same neighbours.
  const from = [0, ...old.map(b => b.nonlinearX), 100];
  const to = [0, ...next.map(b => b.nonlinearX), 100];
  function project(p: number) {
    const i = from.findIndex(x => x >= p);
    if (i < 0) return 100;
    if (from[i] === p || !i) return to[i];
    const ratio = (p - from[i - 1]) / (from[i] - from[i - 1]);
    return to[i - 1] + ratio * (to[i] - to[i - 1]);
  }
  return [project(range[0]), project(range[1])];
}

export function peopleFor(beat: TimelineBeat | null, placeId: string | null, visible: readonly TimelineBeat[]) {
  if (beat) return EVEREST_PEOPLE.filter(p => beat.personIds.includes(p.id));
  if (!placeId) return [];
  return EVEREST_PEOPLE.filter(p => visible.some(b =>
    b.personIds.includes(p.id) && eventRoute(b, p).includes(placeId)
  ));
}
