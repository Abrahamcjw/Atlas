import { eventRoute } from './components/mapScene';
import { EVEREST_PEOPLE, type TimelineBeat } from './data/everestEntities';

export type Phase = TimelineBeat['phase'];
export type WindowPct = readonly [number, number];
export const PHASE_NAMES = {
  acclimatization: '适应行军',
  summit_daily: '逐日行程',
  summit_hourly: '冲顶与下撤',
} as const satisfies Record<Phase, string>;

/** One projection for the graph, map, result list and entries opened from people. */
export function projectBeats(rows: readonly TimelineBeat[], even: boolean): readonly TimelineBeat[] {
  if (!even) return rows;
  return rows.map((row, i) => ({
    ...row, nonlinearX: rows.length === 1 ? 50 : 3 + (94 * i) / (rows.length - 1),
  }));
}

export function within(row: TimelineBeat, [a, b]: WindowPct): boolean {
  return row.nonlinearX >= a && row.nonlinearX <= b;
}

// Move the brush, not its event membership, when switching between views.
export function reprojectWindow(old: readonly TimelineBeat[], next: readonly TimelineBeat[], range: WindowPct): WindowPct {
  const from = [0, ...old.map(b => b.nonlinearX), 100];
  const to = [0, ...next.map(b => b.nonlinearX), 100];
  function project(p: number) {
    const i = from.findIndex(x => x >= p);
    if (i < 0) return 100;
    if (from[i] === p || !i) return to[i];
    const ratio = (p - from[i-1]) / (from[i] - from[i-1]);
    return to[i-1] + ratio * (to[i] - to[i-1]);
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
