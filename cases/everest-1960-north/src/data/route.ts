import { CORRIDOR_DEM, EVEREST_1960_NODES, type EverestNode } from './everest1960';
import { TIMELINE_STAGE_META, type PersonProfile, type TimelineBeat, type TimelineStageId } from './everestEntities';
import { eventForPerson } from './timeline';

const nodes = new Map(EVEREST_1960_NODES.map(n => [n.id, n]));
export function mapPosition(node: EverestNode): [number, number] | null {
  if (node.spatialCertainty === 'approx_unlocated' || !node.coordinates) return null;
  const [lon, lat] = node.coordinates;
  return Number.isFinite(lon) && Math.abs(lon) <= 180 && Number.isFinite(lat) && Math.abs(lat) <= 90
    ? [lon, lat] : null;
}

function indexOfPlace(id: string): number | undefined {
  const node = nodes.get(id);
  if (!node || !mapPosition(node)) return;
  return CORRIDOR_DEM.anchorIndices[node.anchorKey];
}

// A recorded movement can span a single daily entry or require two hourly endpoints.
// The corridor is a modern terrain reference, never an observed 1960 track.
// Only the identified events authorize each leg (case source §§2.2, 3.1–3.3).
type Leg = readonly [events: readonly string[], from: string, to: string, stage: TimelineStageId];
const legs: readonly Leg[] = [
  [['day_0517'], 'base_camp_1960', 'c3_6400', 'glacier'],
  [['day_0518'], 'c3_6400', 'c4_north_col', 'ridge'],
  [['day_0519'], 'c4_north_col', 'camp_7400', 'ridge'],
  [['day_0521'], 'camp_7400', 'camp_7600', 'ridge'],
  [['day_0522'], 'camp_7600', 'camp_8100', 'ridge'],
  [['day_0523'], 'camp_8100', 'c8_8500', 'ridge'],
  [['day_0524'], 'c8_8500', 'second_step', 'summit'],
  [['day_0525'], 'summit_everest', 'c8_8500', 'descent'],
  [['hr_02', 'hr_03'], 'c8_8500', 'second_step', 'summit'],
  [['hr_03', 'hr_05'], 'second_step', 'third_step', 'summit'],
  [['hr_05', 'hr_06'], 'third_step', 'summit_everest', 'summit'],
  [['hr_06', 'hr_08'], 'summit_everest', 'c8_8500', 'descent'],
  [['day_0526_28'], 'c8_8500', 'c3_6400', 'descent'],
];

function line(from: string, to: string, stage: TimelineStageId | 'profile', color: string) {
  const a = indexOfPlace(from);
  const b = indexOfPlace(to);
  if (a === undefined || b === undefined || a === b) return;
  const points = CORRIDOR_DEM.points.slice(Math.min(a, b), Math.max(a, b) + 1);
  if (a > b) points.reverse();
  const feature: GeoJSON.Feature<GeoJSON.LineString> = {
    type: 'Feature', properties: { from, to, stage, color },
    geometry: { type: 'LineString', coordinates: points.map(p => [p.lon, p.lat]) },
  };
  return feature;
}

export function routeFor(events: readonly TimelineBeat[], person: PersonProfile | null, full: boolean, selectedEventId: string | null = null) {
  const features: GeoJSON.Feature<GeoJSON.LineString>[] = [];
  const ids = new Set<string>();
  const addPlace = (id: string) => {
    if (indexOfPlace(id) !== undefined) ids.add(id);
  };
  if (full && !person) EVEREST_1960_NODES.forEach(n => addPlace(n.id));
  const recorded = new Map<string, string>();
  for (const event of events) {
    if (event.precision === 'missing' || !event.nodeId || (person && !event.personIds.includes(person.id))) continue;
    const id = eventForPerson(event, person).nodeId;
    if (!id) continue;
    addPlace(id);
    if (!event.draft) recorded.set(event.id, id);
  }
  const focus = selectedEventId ? recorded.get(selectedEventId) : undefined;
  const focusLeg = !!focus && indexOfPlace(focus) !== undefined;
  if (person && full && !focusLeg) {
    // The profile describes an extent, not a chronological track. Do not invent a
    // coordinate for an unlocated endpoint. Stop at the last located status.
    const [start, end] = person.segmentRange;
    const last = indexOfPlace(end) !== undefined ? end :
      [...person.segmentStatuses].reverse().find(s => indexOfPlace(s.nodeId) !== undefined)?.nodeId;
    person.segmentStatuses.forEach(s => addPlace(s.nodeId));
    addPlace(start);
    if (last) {
      addPlace(last);
      const part = line(start, last, 'profile', person.accentColor);
      if (part) features.push(part);
    }
  } else {
    for (const [required, from, to, stage] of legs) {
      if (!required.every(id => recorded.has(id))) continue;
      if (required[0] === 'day_0524' && recorded.get(required[0]) !== to) continue;
      if (required[0] === 'day_0525' && recorded.get(required[0]) !== from) continue;
      const part = line(from, to, stage, person?.accentColor ?? TIMELINE_STAGE_META[stage].color);
      if (!part) continue;
      addPlace(from);
      addPlace(to);
      // Only a recorded arrival highlights a leg. The 04:20 event selects
      // the ascent. The return to camp selects the reverse, overlapping path.
      if (required.at(-1) === selectedEventId && part.properties) part.properties.current = true;
      features.push(part);
    }
    const selected = features.find(f => f.properties?.current);
    if (selected) {
      for (const feature of features) {
        if (feature !== selected && feature.properties) feature.properties.color = '#94a3b8';
      }
      features.splice(features.indexOf(selected), 1);
      features.push(selected);
    }
  }
  const collection: GeoJSON.FeatureCollection<GeoJSON.LineString> = { type: 'FeatureCollection', features };
  return { ids, collection };
}
