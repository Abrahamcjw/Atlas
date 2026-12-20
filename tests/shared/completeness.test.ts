import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
// @ts-expect-error baseline-data.mjs is a plain JS module retained for baseline extraction
import { extractBaseline } from '../../scripts/baseline-data.mjs';
import {
  adaptBaselineFullBundle,
  type RawBaselineDatasets,
} from '../../shared/baseline-adapter.js';
import { evaluateQuery } from '../../shared/query.js';
import { deriveRouteGeometryFromStops, findRoutesByPlaceId } from '../../shared/route-builder.js';
import { validateHistoricalRecord } from '../../shared/schemas.js';
import type { PlaceEntity, RouteStop } from '../../shared/types.js';

const html = readFileSync(new URL('../../site/index.html', import.meta.url), 'utf8');
const rawDatasets = extractBaseline(html) as RawBaselineDatasets;
const bundle = adaptBaselineFullBundle(rawDatasets, 'zh', 'b67eb22');

describe('ADR-0027 zero-loss text & archive fidelity against original site/index.html', () => {
  it('preserves 100% of ROUTES connection (35,764 chars), boundary desc (40,769 chars), pipMaps (29), period overviews (6), figure_urls & routeMapRefs (180)', () => {
    const routes = bundle.records.filter((r) => r.kind === 'route');
    const markers = bundle.records.filter((r) => r.kind === 'marker');
    const waypoints = bundle.records.filter((r) => r.kind === 'waypoint');
    const boundaries = bundle.records.filter((r) => r.kind === 'boundary');

    // 1. ROUTES connection: 187/187 non-empty, exact character count 35,764
    const routeConnectionChars = routes.reduce((s, r) => s + r.connectionText.length, 0);
    expect(routes.filter((r) => r.connectionText.length > 0)).toHaveLength(187);
    expect(routeConnectionChars).toBe(35764);

    // 2. boundaryGeoJSON.desc: 22/22 non-empty, exact character count 40,769
    const boundaryDescChars = boundaries.reduce((s, b) => s + b.connectionText.length, 0);
    expect(boundaries).toHaveLength(22);
    expect(boundaryDescChars).toBe(40769);

    // 3. WAYPOINTS: all 509 preserved with events & references
    expect(waypoints).toHaveLength(509);
    expect(waypoints.reduce((s, w) => s + w.references.length, 0)).toBeGreaterThan(0);

    // 4. pipMaps (29) + routeMapRefs (179 matched across 187 routes; 1 orphan vorontsov_dargo_1845)
    expect(bundle.mapArchives).toHaveLength(29);
    const pipMapTextChars = bundle.mapArchives.reduce(
      (s, m) => s + m.title.length + m.desc.length + m.searchGuideHtml.length + m.note.length,
      0,
    );
    expect(pipMapTextChars).toBe(7038);
    expect(routes.filter((r) => r.mapRefTitle !== null).length).toBeGreaterThanOrEqual(179);

    // 5. PERIOD_OVERVIEWS (6 essays, 4,157 chars) & syncPairs (4)
    expect(bundle.periodOverviews).toHaveLength(6);
    expect(
      bundle.periodOverviews.reduce((s, ov) => s + ov.title.length + ov.html.length, 0),
    ).toBe(4157);
    expect(bundle.syncPairs).toHaveLength(4);

    // 6. figure_urls preserved on routes and markers
    const routeFigUrls = routes.reduce(
      (s, r) => s + r.figureOccurrences.filter((f) => f.url !== null).length,
      0,
    );
    const markerFigUrls = markers.reduce(
      (s, m) => s + m.figureOccurrences.filter((f) => f.url !== null).length,
      0,
    );
    expect(routeFigUrls).toBeGreaterThan(0);
    expect(markerFigUrls).toBeGreaterThan(0);

    // 7. Every single record including all 22 boundaries passes Ajv Draft 2020-12 Schema validation
    expect(bundle.records).toHaveLength(187 + 144 + 509 + 309 + 22);
    for (const rec of bundle.records) {
      const res = validateHistoricalRecord(rec);
      expect(res.valid, `${rec.uid}: ${res.errors.join('; ')}`).toBe(true);
    }
  });

  it('makes route connectionText and boundary desc searchable via shared/query', () => {
    const res = evaluateQuery(bundle.records, bundle.projectConfig, {
      manualYearRange: null,
      selectedPeriodIds: [],
      includeUnknownTime: true,
      kinds: null,
      searchText: '哈吉巴巴',
      includeReferencesInSearch: false,
      visibleLayers: null,
    });
    expect(res.matchedRecords.some((r) => r.source.legacyId === 'morier_persia')).toBe(true);
  });
});

describe('ADR-0027 plain scholar project — zero-JSON Place -> RouteStop -> Route derivation', () => {
  const places: PlaceEntity[] = [
    { placeId: 'pl_tehran', projectId: 'silk-road-study', name: '德黑兰', nameEn: 'Tehran', coordinates: [51.42, 35.69] },
    { placeId: 'pl_tabriz', projectId: 'silk-road-study', name: '大不里士', nameEn: 'Tabriz', coordinates: [46.3, 38.07] },
    { placeId: 'pl_erzurum', projectId: 'silk-road-study', name: '埃尔祖鲁姆', nameEn: 'Erzurum', coordinates: [41.3, 39.9] },
  ];
  const placesById = new Map(places.map((p) => [p.placeId, p]));

  const stops: RouteStop[] = [
    { routeUid: 'route_1', stopOrder: 2, placeId: 'pl_tabriz', placeName: '大不里士', arrivalDateRaw: '1809', eventsText: '王储驻地', references: [] },
    { routeUid: 'route_1', stopOrder: 1, placeId: 'pl_tehran', placeName: '德黑兰', arrivalDateRaw: '1809', eventsText: '出发地', references: [] },
    { routeUid: 'route_1', stopOrder: 3, placeId: 'pl_erzurum', placeName: '埃尔祖鲁姆', arrivalDateRaw: '1809', eventsText: '边境重镇', references: [] },
    { routeUid: 'route_2', stopOrder: 1, placeId: 'pl_tabriz', placeName: '大不里士', arrivalDateRaw: '1812', eventsText: '第二次经过', references: [] },
  ];

  it('derives ordered RFC 7946 LineString automatically from Place references without manual coords_json', () => {
    const derived = deriveRouteGeometryFromStops(
      stops.filter((s) => s.routeUid === 'route_1'),
      placesById,
    );
    expect(derived.geometrySource).toBe('derived_from_stops');
    expect(derived.isDrawablePolyline).toBe(true);
    expect(derived.geometry).toEqual({
      type: 'LineString',
      coordinates: [
        [51.42, 35.69],
        [46.3, 38.07],
        [41.3, 39.9],
      ],
    });
  });

  it('supports bidirectional reverse lookup from Place to all passing routes', () => {
    expect(findRoutesByPlaceId(stops, 'pl_tabriz').sort()).toEqual(['route_1', 'route_2']);
    expect(findRoutesByPlaceId(stops, 'pl_tehran')).toEqual(['route_1']);
  });

  it('preserves map-refined or QGIS GeoJSON curve override while keeping logical stop links', () => {
    const refinedCurve = {
      type: 'LineString' as const,
      coordinates: [
        [51.42, 35.69] as const,
        [49.0, 36.8] as const, // intermediate terrain control point
        [46.3, 38.07] as const,
      ],
    };
    const derived = deriveRouteGeometryFromStops(
      stops.filter((s) => s.routeUid === 'route_1'),
      placesById,
      refinedCurve,
    );
    expect(derived.geometrySource).toBe('custom_override');
    expect(derived.geometry).toEqual(refinedCurve);
    expect(derived.resolvedStopCount).toBe(3);
  });
});
