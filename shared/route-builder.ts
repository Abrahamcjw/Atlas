import type { GeoGeometry, GeoPosition, PlaceEntity, RouteStop } from './types.js';

export interface DerivedRouteGeometry {
  readonly geometry: GeoGeometry;
  readonly isDrawablePolyline: boolean;
  readonly unlocatedReason: string | null;
  readonly resolvedStopCount: number;
  readonly missingPlaceIds: readonly string[];
  readonly geometrySource: 'custom_override' | 'derived_from_stops' | 'unlocated';
}

/**
 * ADR-0027 core route builder for plain scholar projects:
 * Derives a route's LineString (or Point) directly from ordered RouteStops
 * referencing reusable PlaceEntity records — zero manual coords_json required.
 *
 * If a scholar later refines the curve on the map or attaches a QGIS GeoJSON
 * LineString (`overrideGeometry`), that fine geometry is preserved while still
 * keeping the logical stop-to-place links intact.
 */
export function deriveRouteGeometryFromStops(
  stops: readonly RouteStop[],
  placesById: ReadonlyMap<string, PlaceEntity>,
  overrideGeometry: GeoGeometry = null,
): DerivedRouteGeometry {
  const ordered = [...stops].sort((a, b) => a.stopOrder - b.stopOrder);
  const positions: GeoPosition[] = [];
  const missingPlaceIds: string[] = [];

  for (const stop of ordered) {
    const place = placesById.get(stop.placeId);
    if (place?.coordinates) {
      positions.push(place.coordinates);
    } else {
      missingPlaceIds.push(stop.placeId);
    }
  }

  if (overrideGeometry !== null) {
    const isPolyline =
      overrideGeometry.type === 'LineString' && overrideGeometry.coordinates.length >= 2;
    return {
      geometry: overrideGeometry,
      isDrawablePolyline: isPolyline,
      unlocatedReason: null,
      resolvedStopCount: positions.length,
      missingPlaceIds,
      geometrySource: 'custom_override',
    };
  }

  if (positions.length >= 2) {
    return {
      geometry: { type: 'LineString', coordinates: positions },
      isDrawablePolyline: true,
      unlocatedReason: null,
      resolvedStopCount: positions.length,
      missingPlaceIds,
      geometrySource: 'derived_from_stops',
    };
  }

  if (positions.length === 1 && positions[0]) {
    return {
      geometry: { type: 'Point', coordinates: positions[0] },
      isDrawablePolyline: false,
      unlocatedReason: 'single_point_route',
      resolvedStopCount: 1,
      missingPlaceIds,
      geometrySource: 'derived_from_stops',
    };
  }

  return {
    geometry: null,
    isDrawablePolyline: false,
    unlocatedReason: 'missing_stop_coordinates',
    resolvedStopCount: 0,
    missingPlaceIds,
    geometrySource: 'unlocated',
  };
}

/**
 * Reverse lookup: find all unique route UIDs passing through a given PlaceEntity.
 */
export function findRoutesByPlaceId(
  stops: readonly RouteStop[],
  placeId: string,
): string[] {
  const routeUids = new Set<string>();
  for (const stop of stops) {
    if (stop.placeId === placeId) {
      routeUids.add(stop.routeUid);
    }
  }
  return [...routeUids];
}
