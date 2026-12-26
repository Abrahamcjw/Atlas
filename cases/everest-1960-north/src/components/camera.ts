import type { EaseToOptions, Map as TerrainMap } from 'maplibre-gl';
import type { EverestNode } from '../data/everest1960';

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
  if (!node?.coordinates || node.spatialCertainty === 'approx_unlocated') return null;
  if (!compareLegacy && node.id !== 'summit_everest') return null;
  const [x, y] = node.coordinates;
  const [west, south, east, north] = bounds;
  return Number.isFinite(x) && Number.isFinite(y) && x >= west && x <= east && y >= south && y <= north
    ? [x, y] : null;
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
