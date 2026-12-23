import {
  deriveRouteGeometryFromStops,
  type AuthoringPlace,
  type GeoGeometry,
  type GeoPosition,
  type RouteStop,
} from '../../../shared/index.js';

export interface DraftStopInput {
  readonly clientKey: string;
  readonly placeId: string;
  readonly placeName: string;
  readonly rawCoordsText: string;
  readonly arrivalDateRaw: string;
  readonly eventsText: string;
}

export interface DerivedDraftRoute {
  readonly geometry: GeoGeometry;
  readonly resolvedStopCount: number;
  readonly isDrawablePolyline: boolean;
}

export const COORDS_ERROR = '请输入完整且有效的经纬度，例如 64.42, 39.77';

/**
 * Three-state coordinate parser:
 * - `null`: empty input (allowed for unlocated drafts or clearing coordinates)
 * - `GeoPosition`: valid `[lon, lat]` in WGS 84 (preserves explicit `0` values)
 * - `undefined`: malformed or partial input (must block save)
 */
export function parseCoordsInput(raw: string): GeoPosition | null | undefined {
  const cleaned = raw.trim();
  if (!cleaned) return null;
  const parts = /[,，]/.test(cleaned)
    ? cleaned.split(/[,，]/).map((part) => part.trim())
    : cleaned.split(/\s+/);
  const decimal = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i;
  if (parts.length !== 2 || !parts.every((part) => decimal.test(part))) return undefined;
  const [lon, lat] = parts.map(Number);
  if (
    lon === undefined ||
    lat === undefined ||
    !Number.isFinite(lon) ||
    !Number.isFinite(lat) ||
    lon < -180 ||
    lon > 180 ||
    lat < -90 ||
    lat > 90
  ) {
    return undefined;
  }
  return [lon, lat];
}

/**
 * Single shared derivation for draft routes consumed by both the map canvas and the routes tab.
 */
export function deriveDraftRoute(
  draftStops: readonly DraftStopInput[],
  placesById: ReadonlyMap<string, AuthoringPlace>,
): DerivedDraftRoute {
  const builderStops: RouteStop[] = draftStops.map((s, idx) => ({
    routeUid: 'draft-preview',
    stopOrder: idx + 1,
    placeId: s.placeId,
    placeName: s.placeName,
    arrivalDateRaw: s.arrivalDateRaw.trim() || null,
    eventsText: s.eventsText,
    references: [],
  }));
  const derived = deriveRouteGeometryFromStops(builderStops, placesById);
  return {
    geometry: derived.geometry,
    resolvedStopCount: derived.resolvedStopCount,
    isDrawablePolyline: derived.isDrawablePolyline,
  };
}
