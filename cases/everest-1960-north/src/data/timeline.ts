import { EVEREST_1960_NODES } from './everest1960';
import { type PersonProfile, type TimelineBeat, type TimelineStageId } from './everestEntities';

export type Range = readonly [number, number];
export type Scope = 'all' | 'daily' | 'hourly';
export type Scale = 'nonlinear' | 'even';
export type PositionedBeat = TimelineBeat & { readonly pct: number };

// In the continuous view, the hourly entries replace the two daily summaries.
// They remain available in the daily view. Do not count a summary as another visit.
export function inScope(b: TimelineBeat, scope: Scope) {
  if (scope === 'daily') return b.phase === 'summit_daily';
  if (scope === 'hourly') return b.phase === 'summit_hourly';
  return b.id !== 'day_0524' && b.id !== 'day_0525';
}

// A group summary has one default map anchor. When the parties split use only the
// place explicitly recorded for that person. Keep the entire group text for context.
export function eventForPerson<T extends TimelineBeat>(b: T, person: PersonProfile | null): T {
  if (!person || b.draft || !b.personIds.includes(person.id)) return b;
  let id: string | undefined;
  if (b.id === 'day_0524' && person.id === 'xu_jing') id = 'c8_8500';
  if (b.id === 'day_0525' && person.id === 'liu_lianman') id = 'c8_8500';
  if (!id) return b;
  const node = EVEREST_1960_NODES.find(n => n.id === id)!;
  return { ...b, nodeId: node.id, elevationM: node.histElevationNumM };
}

export function positionBeats(beats: readonly TimelineBeat[], scope: Scope, scale: Scale, person: PersonProfile | null = null): PositionedBeat[] {
  const rows = beats.filter(b => inScope(b, scope)).map(b => eventForPerson(b, person));
  const start = rows[0]?.nonlinearX ?? 0;
  const span = (rows.at(-1)?.nonlinearX ?? 0) - start;
  return rows.map((b, i) => {
    const fraction = scale === 'even' ? i / (rows.length - 1) : (b.nonlinearX - start) / span;
    return { ...b, pct: Number.isFinite(fraction) ? 2 + fraction * 96 : 50 };
  });
}

export function stageRange(rows: readonly PositionedBeat[], stage: TimelineStageId): Range | null {
  const part = rows.filter(b => b.phase !== 'acclimatization' && b.stage === stage);
  if (!part.length) return null;
  const start = stage === 'descent' ? rows.find(b => b.id === 'hr_06') ?? part[0] : part[0];
  const end = part.at(-1)!;
  // Leave a small handle margin for a single event, without including its neighbours.
  const margin = Math.min(1, ...rows.filter(b => b.pct < start.pct || b.pct > end.pct)
    .map(b => Math.min(Math.abs(b.pct - start.pct), Math.abs(b.pct - end.pct)) / 3));
  return [Math.min(start.pct, end.pct) - margin, Math.max(start.pct, end.pct) + margin];
}

export function inWindow(b: PositionedBeat, range: Range) {
  return b.pct >= range[0] && b.pct <= range[1];
}

export function visibleEvents(rows: readonly PositionedBeat[], range: Range, person: PersonProfile | null) {
  return rows.filter(b => inWindow(b, range) && (!person || b.personIds.includes(person.id)));
}

// Scale changes remap the handles between the same adjacent records, including empty gaps.
export function remapRange(range: Range, from: readonly PositionedBeat[], to: readonly PositionedBeat[]): Range {
  const convert = (value: number) => {
    const next = from.findIndex(b => b.pct >= value);
    if (next <= 0) return value;
    const before = from[next - 1].pct;
    if (value === from[next].pct) return to[next].pct;
    return to[next - 1].pct + (value - before) / (from[next].pct - before) * (to[next].pct - to[next - 1].pct);
  };
  return [convert(range[0]), convert(range[1])];
}

export function changeDraft(b: TimelineBeat, patch: Partial<TimelineBeat>): TimelineBeat {
  if (Object.keys(patch).every(key => key === 'nonlinearX' || key === 'shortLabel')) return { ...b, ...patch };
  const next = { ...b, ...patch, draft: true, variants: [], sources: [], personIds: [] };
  if (next.precision === 'missing') {
    return { ...next, nodeId: null, elevationM: null, personIds: [], variants: [],
      missingNote: next.missingNote ?? '缺项不参与地图定位和连线。' };
  }
  if (patch.nodeId !== undefined && patch.nodeId !== b.nodeId) {
    next.elevationM = EVEREST_1960_NODES.find(n => n.id === next.nodeId)?.histElevationNumM ?? null;
  }
  return { ...next, missingNote: undefined };
}

export function connectHeights(a: TimelineBeat, b: TimelineBeat) {
  // The three acclimatization expeditions are separate journeys.
  return a.elevationM !== null && b.elevationM !== null &&
    a.phase !== 'acclimatization' && b.phase !== 'acclimatization';
}
