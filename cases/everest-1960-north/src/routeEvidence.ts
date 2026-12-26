import register from './data/route-evidence.json';
import { INITIAL_TIMELINE_BEATS, type TimelineBeat } from './data/everestEntities';

export const observations = register.records;
export const works: Readonly<Record<string, typeof register.sources.shi>> = register.sources;

// An observation concerns an occupation or passage, not a reusable coordinate.
// The ids link to the immutable editorial baseline. Do not silently certify a
// different event under an old id after a change of date, place or route.
export function observationsFor(beat: TimelineBeat | null, placeId: string | null) {
  if (!beat) return placeId ? observations.filter(r => r.places.includes(placeId)) : [];
  const base = INITIAL_TIMELINE_BEATS.find(b => b.id === beat.id);
  if (!base || beat.precision === 'missing' || beat.phase !== base.phase || beat.date !== base.date ||
    beat.timeLabel.replace(/^1960-/, '') !== base.timeLabel.replace(/^1960-/, '') ||
    beat.nodeId !== base.nodeId || JSON.stringify(beat.routeNodeIds) !== JSON.stringify(base.routeNodeIds)) return [];
  return observations.filter(r => r.eventIds.includes(beat.id));
}
