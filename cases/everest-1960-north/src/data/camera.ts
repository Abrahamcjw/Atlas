import type { Map as TerrainMap } from 'maplibre-gl';
import { LngLat } from 'maplibre-gl';

type Check = (bearing: number) => 'clear' | 'blocked' | 'unknown';

// Keep the current angle if visible or if the local DEM does not cover the ray.
// Search by increasing angular distance. This is a discrete test, not a global optimum.
export function clearBearing(current: number, check: Check): number | null {
  if (check(current) !== 'blocked') return null;
  for (let delta = 10; delta <= 180; delta += 10) {
    for (const candidate of [current + delta, current - delta]) {
      if (check(candidate) === 'clear') return candidate;
    }
  }
  return null;
}

export function focusBearing(map: TerrainMap, coord: [number, number], zoom: number): number | null {
  if (!map.getTerrain() || map.getPitch() < 18) return null;
  const target = new LngLat(...coord);
  // Both heights come from the same rendered terrain (including exaggeration).
  // In this mountain region a zero sample means that the DEM tile is unavailable.
  const sample = (point: LngLat) => map.terrain.getElevationForLngLatZoom(point, 12);
  const elevation = sample(target);
  if (!(elevation > 0)) return null;
  const view = map.transform.clone();
  view.setCenter(target);
  view.setZoom(zoom);
  view.setElevation(elevation);
  return clearBearing(map.getBearing(), bearing => {
    view.setBearing(bearing);
    const camera = view.getCameraLngLat();
    const height = view.getCameraAltitude();
    const steps = Math.min(128, Math.max(8, Math.ceil(target.distanceTo(camera) / 35)));
    for (let step = 1; step <= steps; step++) {
      const t = step / steps;
      const ground = sample(new LngLat(
        target.lng + t * (camera.lng - target.lng),
        target.lat + t * (camera.lat - target.lat),
      ));
      if (!(ground > 0)) return 'unknown';
      if (ground > elevation + t * (height - elevation) + 2) return 'blocked';
    }
    return 'clear';
  });
}
