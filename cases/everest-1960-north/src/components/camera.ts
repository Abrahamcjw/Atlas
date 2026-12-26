import { LngLat, type EaseToOptions, type LngLatLike, type Map as TerrainMap } from 'maplibre-gl';
import { EVEREST_1960_NODES, type EverestNode } from '../data/everest1960';
import { clearSightLine, displayPoint, nearestClearBearing } from './mapScene';
import { BASE_BOUNDS, OFFLINE_RASTERS } from './offlineLayers';

// Use MapLibre's padded viewport centre as the common pivot. Never rotate
// back to north at the end of a gesture, or guess a bearing when tiles arrive.
export const pivotOptions = {
  bearingSnap: 0,
  aroundCenter: true,
  scrollZoom: { around: 'center' },
  touchZoomRotate: { around: 'center' },
} as const;

export function focusPoint(
  node: Pick<EverestNode, 'id' | 'spatialCertainty' | 'coordinates'> | undefined,
  compareLegacy: boolean,
  bounds: readonly [number, number, number, number],
): [number, number] | null {
  if (!compareLegacy && node?.id !== 'summit_everest') return null;
  return displayPoint(node, bounds);
}

export function focusTarget(nodes: readonly EverestNode[], id: string | null, options: {
  showRoutes: boolean;
  compareLegacy: boolean;
  placeIndex: boolean;
}) {
  if (!id || !options.showRoutes) return null;
  const current = nodes.find(node => node.id === id);
  // Only independent browsing of the old index may show an out-of-window
  // reference. Never insert it into another person's or event's geometry.
  const node = current ?? (options.compareLegacy && options.placeIndex
    ? EVEREST_1960_NODES.find(n => n.id === id) : undefined);
  const center = focusPoint(node, options.compareLegacy, BASE_BOUNDS);
  return node && center ? { node, center, external: !current } : null;
}

type Rect = Pick<DOMRectReadOnly, 'left' | 'top' | 'right' | 'bottom'>;

/** All rectangles share viewport coordinates. The timeline takes part in layout
 * and is already excluded from the map's own rectangle. */
export function visiblePadding(host: Rect, overlays: {
  header?: Rect;
  panel?: Rect;
  drawer?: Rect;
  note?: Rect;
}) {
  const { header, panel, drawer, note } = overlays;
  const width = host.right - host.left;
  const height = host.bottom - host.top;
  let left = Math.min(28, width * .15);
  let right = Math.min(52, width * .15);
  let top = Math.min(header ? header.bottom - host.top + 12 : 64, height * .28);
  let bottom = Math.min(44, height * .25);
  if (note && note.top - host.top - top >= 48) bottom = host.bottom - note.top + 8;
  if (panel) {
    const side = panel.right - host.left + 16;
    const sheet = host.bottom - panel.top + 12;
    if (width - side - right >= 100) left = Math.max(left, side);
    else if (height - top - sheet >= 40) bottom = Math.max(bottom, sheet);
  }
  if (drawer) {
    const side = host.right - drawer.left + 12;
    const above = drawer.bottom - host.top + 12;
    if (width - left - side >= 100) right = Math.max(right, side);
    else if (height - above - bottom >= 90) top = Math.max(top, above);
  }
  return { top: Math.round(top), bottom: Math.round(bottom), left: Math.round(left), right: Math.round(right) };
}

// MapLibre can retain an earlier center's elevation after a long move. Only
// use the rendered DEM. In this region zero means no sample is available.
export function terrainUpdate(map: TerrainMap | null, center: LngLatLike) {
  const elevation = map?.queryTerrainElevation(center);
  return elevation && Number.isFinite(elevation) && elevation > 0 ? { elevation } : {};
}

export function syncTerrainHeight(map: TerrainMap) {
  if (map.isMoving() || !map.getTerrain()) return;
  const { elevation } = terrainUpdate(map, map.getCenter());
  if (elevation !== undefined && Math.abs(map.getCenterElevation() - elevation) > 1) {
    map.setCenterElevation(elevation);
  }
}

/** Offer a rotation only when the selected point is still the pivot. Test a
 * cloned camera so DEM updates and manual gestures never change the bearing. */
export function suggestedBearing(map: TerrainMap, point: [number, number]): number | null {
  if (map.isMoving() || !map.getTerrain() || map.getPitch() < 1) return null;
  const center = map.getCenter();
  if (center.distanceTo(new LngLat(...point)) > 1) return null;
  const view = map.transform.clone();
  const sample = (x: number, y: number) => map.terrain.getElevationForLngLatZoom(
    new LngLat(x, y), OFFLINE_RASTERS.dem_terrain.maxzoom,
  );
  const height = sample(...point);
  if (!Number.isFinite(height) || height <= 0) return null;
  return nearestClearBearing(map.getBearing(), bearing => {
    view.setBearing(bearing);
    const camera = view.getCameraLngLat();
    return clearSightLine([point[0], point[1], height],
      [camera.lng, camera.lat, view.getCameraAltitude()], sample);
  });
}

export function focusView(center: [number, number], currentZoom: number): EaseToOptions {
  // Keep a close view intact. Avoid an abrupt jump to maximum magnification.
  return { center, zoom: Math.max(currentZoom, 13.4), duration: 520 };
}

export function moveCamera(map: TerrainMap, options: EaseToOptions) {
  const host = map.getContainer();
  const events = ['pointerdown', 'touchstart', 'wheel', 'keydown'] as const;
  let active = true;
  function done() {
    active = false;
    for (const name of events) host.removeEventListener(name, interrupt, true);
    map.off('moveend', done);
  }
  function interrupt() {
    if (!active) return;
    done();
    map.stop();
  }

  map.stop();
  for (const name of events) host.addEventListener(name, interrupt, { capture: true, passive: true });
  map.on('moveend', done);
  const reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  map.easeTo({ ...options, duration: reduced ? 0 : options.duration ?? 240, essential: false });
  return interrupt;
}
