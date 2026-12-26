import { INITIAL_TIMELINE_BEATS, type TimelineBeat } from '../data/everestEntities';
import { validTimeLabel } from '../../scripts/validate.mjs';

// A horizontal drag changes spacing, never evidence, a date, or the order of events.
export function moveTick(beats: readonly TimelineBeat[], index: number, pct: number) {
  const prev = beats[index - 1]?.nonlinearX ?? 0;
  const next = beats[index + 1]?.nonlinearX ?? 100;
  const gap = Math.min(2, (next - prev) / 3);
  return Math.min(next - gap, Math.max(prev + gap, pct));
}

// Insert after the other events on that day. Times such as "天亮后" cannot be sorted as clocks.
export function insertByDate(beats: readonly TimelineBeat[], event: TimelineBeat): TimelineBeat[] {
  const others = beats.filter(b => b.id !== event.id);
  const later = others.findIndex(b => b.date > event.date);
  const index = later < 0 ? others.length : later;
  const left = others[index - 1]?.nonlinearX ?? 0;
  const right = others[index]?.nonlinearX ?? 100;
  others.splice(index, 0, { ...event, nonlinearX: (left + right) / 2 });
  if (right - left >= 2) return others;
  // Repeated insertions in a small gap must not create coinciding control points.
  return others.map((b, i) => ({ ...b, nonlinearX: 100 * (i + 1) / (others.length + 1) }));
}

export function swapSameDay(beats: readonly TimelineBeat[], index: number, offset: 1 | -1) {
  const current = beats[index], adjacent = beats[index + offset];
  if (!adjacent || adjacent.date !== current.date) return beats;
  const copy = [...beats];
  copy[index] = { ...adjacent, nonlinearX: current.nonlinearX };
  copy[index + offset] = { ...current, nonlinearX: adjacent.nonlinearX };
  return copy;
}

export function elevationScale(beats: readonly TimelineBeat[]) {
  const hourly = beats[0]?.phase === 'summit_hourly';
  const heights = beats.flatMap(b => b.elevationM === null ? [] : [b.elevationM]);
  return {
    low: Math.min(hourly ? 8460 : 4800, ...heights),
    high: Math.max(hourly ? 8920 : 9050, ...heights),
    marks: hourly ? [8500, 8700, 8882] : [5000, 7000, 8882],
  };
}

export function orderedStops(event: TimelineBeat): readonly string[] {
  return event.routeNodeIds ?? (event.nodeId ? [event.nodeId] : []);
}

// Address an occurrence by its sequence number. A return journey can visit the same place twice.
export function changeStop(event: TimelineBeat, index: number, action: 'remove' | 'earlier' | 'later') {
  const stops = [...orderedStops(event)];
  if (!stops[index] || event.precision === 'missing') return null;
  if (action === 'remove') {
    stops.splice(index, 1);
    if (event.nodeId && !stops.includes(event.nodeId)) return null;
  } else {
    const other = index + (action === 'earlier' ? -1 : 1);
    if (!stops[other]) return null;
    [stops[index], stops[other]] = [stops[other], stops[index]];
  }
  return stops;
}

// Recompute only generated ticks. A researcher's own caption is independent of the date.
function generatedTick(event: TimelineBeat): string {
  const base = INITIAL_TIMELINE_BEATS.find(row => row.id === event.id);
  if (event.phase === 'summit_hourly' && base) {
    const action = base.shortLabel.replace(/^约?\d\d:\d\d /, '');
    const hour = /^(?:1960-)?\d\d-\d\d (~?\d\d:\d\d)(?!\d)/.exec(event.timeLabel);
    return hour && !/[／/]|另说|–/.test(event.timeLabel)
      ? hour[1].replace('~', '约') + ' ' + action : action;
  }
  if (event.phase === 'acclimatization' && base) return base.shortLabel;
  const span = /^(?:1960-)?(\d\d)-(\d\d)\s*→\s*(?:1960-)?\1-(\d\d)(?!\d)/.exec(event.timeLabel);
  return span ? span[2] + '–' + span[3] + '日' : event.date.slice(5);
}

export function updateEvent(event: TimelineBeat, patch: Partial<TimelineBeat>): TimelineBeat {
  const next = { ...event, ...patch };
  if (next.date !== event.date && patch.timeLabel === undefined) {
    const shifted = event.timeLabel.replace(/^(?:1960-)?\d\d-\d\d/, next.date);
    next.timeLabel = validTimeLabel(next.date, shifted) ? shifted : next.date;
  }
  if (next.timeLabel !== event.timeLabel && patch.shortLabel === undefined && event.shortLabel === generatedTick(event)) {
    next.shortLabel = generatedTick(next);
  }
  if (next.precision === 'missing') {
    return { ...next, nodeId: null, routeNodeIds: [], elevationM: null, personIds: [] };
  }
  if (event.precision === 'missing') {
    return { ...next, missingNote: undefined, sources: next.sources.filter(s => s !== '缺项') };
  }
  if (next.nodeId !== event.nodeId) {
    return { ...next, routeNodeIds: next.nodeId ? [next.nodeId] : [], elevationM: null };
  }
  if (patch.routeNodeIds && next.nodeId && !patch.routeNodeIds.includes(next.nodeId)) return event;
  return next;
}
