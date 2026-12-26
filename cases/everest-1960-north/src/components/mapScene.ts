import { CORRIDOR_DEM, EVEREST_1960_NODES, type EverestNode } from '../data/everest1960';
import { TIMELINE_STAGE_META, type PersonProfile, type TimelineBeat } from '../data/everestEntities';
import { BASE_BOUNDS } from './offlineLayers';

const byId = new Map(EVEREST_1960_NODES.map((node) => [node.id, node]));
function anchor(id: string): number | undefined {
  const node = byId.get(id);
  // A missing ID must never fall back to index zero (Rongbuk Monastery).
  const index = node && CORRIDOR_DEM.anchorIndices[node.anchorKey];
  return index !== undefined && CORRIDOR_DEM.points[index] ? index : undefined;
}

export function displayPoint(
  node: Pick<EverestNode, 'spatialCertainty' | 'coordinates'> | undefined,
  [west, south, east, north]: readonly [number, number, number, number] = BASE_BOUNDS,
): [number, number] | null {
  if (!node?.coordinates || node.spatialCertainty === 'approx_unlocated') return null;
  const [x, y] = node.coordinates;
  return Number.isFinite(x) && Number.isFinite(y) && x >= west && x <= east && y >= south && y <= north
    ? [x, y] : null;
}

// The expedition-wide maximum is only an upper bound. The source study (§2.1,
// §4.1, lines 66 and 169–176) gives these different roles on the third march.
// No individual high point is documented for Xu Jing or Liu Lianman on that march.
const thirdMarchLimit: Readonly<Record<string, string>> = {
  shi_zhanchun: 'second_step',
  wang_fengtong: 'second_step',
  gonpo: 'c8_8500',
  shi_jing_laba: 'c8_8500',
};

// Preserve gaps until adjacent legs have been checked. Filtering first would
// silently join the stops on opposite sides of a split party or a missing ID.
function stops(beat: TimelineBeat, person: PersonProfile | null): readonly (string | null)[] {
  if (beat.precision === 'missing') return [];
  const route = beat.routeNodeIds ?? (beat.nodeId ? [beat.nodeId] : []);
  if (!person) return route;
  if (!beat.personIds.includes(person.id)) return [];
  const a = anchor(person.segmentRange[0]);
  const b = anchor(person.segmentRange[1]);
  const limit = beat.id === 'acc_3' ? thirdMarchLimit[person.id] : person.segmentRange[1];
  if (!limit || a === undefined || b === undefined) return [];
  const cap = anchor(limit);
  if (cap === undefined) return [];
  const low = Math.min(a, b);
  const high = Math.min(Math.max(a, b), cap);
  return route.map(id => {
    const at = anchor(id);
    return at !== undefined && at >= low && at <= high ? id : null;
  });
}

export function eventRoute(beat: TimelineBeat, person: PersonProfile | null): readonly string[] {
  // A return to the waiting area is one location for the person who remained there.
  return stops(beat, person).filter(id => id !== null)
    .filter((id, i, ids) => !person || !i || id !== ids[i - 1]);
}

type Leg = {
  eventId: string;
  from: string;
  to: string;
  stage: TimelineBeat['stage'];
  direction: 'ascent' | 'descent';
  start: number;
  end: number;
  color: string;
  approximate: boolean;
};

/** Legacy diagnostic geometry. Only for explicit comparison, never a 1960 track. */
export function buildMapScene(
  beats: readonly TimelineBeat[],
  range: readonly [number, number],
  person: PersonProfile | null,
  mode: 'diagnostic' | 'comparison' = 'diagnostic',
) {
  const nodeIds = new Set<string>();
  const legs: Leg[] = [];
  for (const beat of beats) {
    if (beat.nonlinearX < range[0] || beat.nonlinearX > range[1]) continue;
    const route = stops(beat, person);
    for (let i = 0; i < route.length; i++) {
      const to = route[i];
      if (!to) continue;
      const end = anchor(to);
      if (end === undefined) continue;
      nodeIds.add(to);
      const from = route[i - 1];
      if (!from) continue;
      const start = anchor(from);
      if (start === undefined || start === end) continue;
      const unlocated = !displayPoint(byId.get(from)) || !displayPoint(byId.get(to));
      if (mode === 'comparison' && unlocated) continue;
      // A single day can include both an ascent and a descent.
      const stage = end < start ? 'descent' : beat.stage;
      legs.push({
        eventId: beat.id,
        from, to, start, end, stage, direction: end < start ? 'descent' : 'ascent',
        color: person?.accentColor ?? TIMELINE_STAGE_META[stage].color,
        approximate: unlocated,
      });
    }
  }

  const lines: GeoJSON.FeatureCollection<GeoJSON.LineString> = {
    type: 'FeatureCollection',
    features: legs.map((leg) => {
      const low = Math.min(leg.start, leg.end);
      const high = Math.max(leg.start, leg.end);
      const path = CORRIDOR_DEM.points.slice(low, high + 1);
      if (leg.start > leg.end) path.reverse();
      // Positive line-offset points to opposite sides on oppositely directed paths.
      const shared = legs.some((other) =>
        (other.end > other.start) !== (leg.end > leg.start)
        && Math.max(other.start, other.end) > low && Math.min(other.start, other.end) < high,
      );
      const style = mode === 'comparison'
        ? { approximate: true, color: '#6e5367', origin: 'legacy' }
        : {};
      return {
        type: 'Feature',
        properties: { ...leg, ...style, offset: shared ? 2.6 : 0 },
        geometry: { type: 'LineString', coordinates: path.map((p) => [p.lon, p.lat]) },
      };
    }),
  };
  const nodes = EVEREST_1960_NODES.filter((node) => nodeIds.has(node.id) && displayPoint(node));
  const zones: GeoJSON.FeatureCollection<GeoJSON.Polygon> = {
    type: 'FeatureCollection',
    features: mode === 'comparison' ? [] : nodes.flatMap((node) => node.zonePolygon ? [{
      type: 'Feature',
      properties: { id: node.id, kind: node.spatialCertainty },
      geometry: { type: 'Polygon', coordinates: [node.zonePolygon.map(([x, y]) => [x, y])] },
    }] : []),
  };
  const extentPoints = [
    ...lines.features.flatMap((f) => f.geometry.coordinates),
    ...nodes.flatMap((n) => n.coordinates ? [n.coordinates] : []),
  ];
  return { nodes, lines, zones, extentPoints };
}

// Geometry is opt-in. Until there is independently registered historical evidence,
// map only the modern summit reference on applicable events. Never generate a
// segment by slicing the old corridor between visits in the default reading view.
export function readingScene(
  beats: readonly TimelineBeat[],
  range: readonly [number, number],
  person: PersonProfile | null,
  compareLegacy = false,
): ReturnType<typeof buildMapScene> {
  // A known departure point is not a location for an unlocated event such as
  // the dawn reunion. Keep the written record but no marker, line or extent.
  const located = beats.filter(b => b.nodeId && displayPoint(byId.get(b.nodeId)));
  if (compareLegacy) return buildMapScene(located, range, person, 'comparison');
  const summit = byId.get('summit_everest')!;
  const show = located.some(b => b.nonlinearX >= range[0] && b.nonlinearX <= range[1]
    && eventRoute(b, person).includes(summit.id));
  return {
    nodes: show ? [summit] : [],
    extentPoints: show ? [displayPoint(summit)!] : [],
    zones: { type: 'FeatureCollection', features: [] },
    lines: { type: 'FeatureCollection', features: [] },
  };
}

/** Test the rendered terrain, never historical elevations. Unknown terrain cannot confirm visibility. */
export function nearestClearBearing(
  bearing: number,
  visible: (candidate: number) => boolean | null,
): number | null {
  if (visible(bearing) !== false) return null;
  for (let delta = 10; delta <= 180; delta += 10) {
    if (visible(bearing + delta)) return bearing + delta;
    if (delta < 180 && visible(bearing - delta)) return bearing - delta;
  }
  return null;
}

export function clearSightLine(
  target: [number, number, number],
  camera: [number, number, number],
  sample: (lon: number, lat: number) => number | null,
): boolean | null {
  const [x, y, z] = target;
  if (![...target, ...camera].every(Number.isFinite) || z <= 0 || camera[2] <= 0) return null;
  const dx = camera[0] - x;
  const dy = camera[1] - y;
  const distance = 111_000 * Math.hypot(dx * Math.cos(y * Math.PI / 180), dy);
  // z12 Terrarium pixels at 28° are ~34 m. Cap work in the far overview.
  const steps = Math.max(2, Math.min(96, Math.ceil(distance / 34)));
  let complete = true;
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const terrain = sample(x + t * dx, y + t * dy);
    if (terrain === null || !Number.isFinite(terrain) || terrain <= 0) complete = false;
    else if (terrain > z + t * (camera[2] - z) + 2) return false;
  }
  return complete ? true : null;
}
