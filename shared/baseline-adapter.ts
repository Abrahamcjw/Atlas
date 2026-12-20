import { buildTemporalInterval } from './time.js';
import type {
  AdaptedProjectBundle,
  BoundaryStyleHint,
  FigureOccurrence,
  GeoGeometry,
  GeoPosition,
  HistoricalMapArchive,
  HistoricalPeriod,
  HistoricalRecord,
  LanguageCode,
  PeriodOverviewArchive,
  ProjectConfig,
  ReferenceOccurrence,
  SyncPairLink,
} from './types.js';

export interface RawBaselineDataset<T = unknown> {
  readonly line: number;
  readonly value: T;
}

export interface RawRoute {
  readonly id?: string;
  readonly name?: string;
  readonly name_en?: string;
  readonly actor?: string;
  readonly year_start?: number | string;
  readonly year_end?: number | string;
  readonly type?: string;
  /** Baseline route coords are already stored in [lon, lat] order */
  readonly coords?: readonly (readonly [number, number])[];
  readonly connection?: string;
  readonly events?: string | readonly string[];
  readonly figures?: readonly string[];
  readonly figure_urls?: readonly (string | null)[];
  readonly references?: readonly string[];
  readonly ref_urls?: readonly (string | null)[];
}

export interface RawMarker {
  readonly id?: string;
  readonly name?: string;
  readonly name_en?: string;
  readonly lat?: number;
  readonly lon?: number;
  readonly type?: string;
  readonly date_start?: string | number;
  readonly date_end?: string | number;
  readonly events?: string | readonly string[];
  readonly figures?: readonly string[];
  readonly figure_urls?: readonly (string | null)[];
  readonly references?: readonly string[];
  readonly ref_urls?: readonly (string | null)[];
}

export interface RawWaypoint {
  readonly name?: string;
  readonly name_en?: string;
  readonly lat?: number;
  readonly lon?: number;
  readonly events?: string | readonly string[];
  readonly references?: readonly string[];
  readonly ref_urls?: readonly (string | null)[];
}

export interface RawGlobalEventLoc {
  readonly lat?: number;
  readonly lng?: number;
  readonly name?: string;
}

export interface RawGlobalEvent {
  readonly y?: number | string;
  readonly r?: string;
  readonly e?: string;
  readonly loc?: RawGlobalEventLoc;
  readonly locs?: readonly RawGlobalEventLoc[];
}

export interface RawBoundaryFeature {
  readonly type: 'Feature';
  readonly properties?: {
    readonly name?: string;
    readonly name_en?: string;
    readonly desc?: string;
    readonly color?: string;
    readonly dash?: string;
    readonly fill?: string;
    readonly opacity?: number;
  };
  readonly geometry?: {
    readonly type: 'Point' | 'LineString' | 'Polygon';
    readonly coordinates: unknown;
  };
}

export interface RawPipMap {
  readonly title?: string;
  readonly year?: number;
  readonly url?: string;
  readonly desc?: string;
  readonly search?: string;
  readonly note?: string;
}

export interface RawPeriodOverview {
  readonly id?: string;
  readonly title?: string;
  readonly html?: string;
}

export type RawBaselineDatasets = Record<string, RawBaselineDataset>;

const LANG_PREFIX: Record<LanguageCode, string> = {
  zh: '',
  tw: 'TW_',
  en: 'EN_',
  ru: 'RU_',
};

function isValidLonLat(lon: unknown, lat: unknown): lon is number {
  return (
    typeof lon === 'number' &&
    typeof lat === 'number' &&
    Number.isFinite(lon) &&
    Number.isFinite(lat) &&
    lon >= -180 &&
    lon <= 180 &&
    lat >= -90 &&
    lat <= 90
  );
}

function toGeoPosition(lon: unknown, lat: unknown): GeoPosition | null {
  if (!isValidLonLat(lon, lat)) {
    return null;
  }
  return [lon, lat as number];
}

function buildUid(snapshot: string, language: LanguageCode, table: string, index: number): string {
  return `${snapshot}:${language}:${table}:${index}`;
}

function normalizeEventsText(events: string | readonly string[] | undefined): string {
  if (typeof events === 'string') return events;
  if (Array.isArray(events)) return events.map((item) => String(item)).join('\n');
  return '';
}

function normalizeReferences(
  references: readonly string[] | undefined,
  refUrls: readonly (string | null)[] | undefined,
): ReferenceOccurrence[] {
  if (!Array.isArray(references)) {
    return [];
  }
  return references.map((text, slot) => {
    const rawUrl = Array.isArray(refUrls) ? refUrls[slot] : null;
    const url = typeof rawUrl === 'string' && rawUrl.trim().length > 0 ? rawUrl : null;
    return {
      slot,
      text: String(text),
      url,
      readable: true,
    };
  });
}

function normalizeFigures(
  figures: readonly string[] | undefined,
  figureUrls: readonly (string | null)[] | undefined,
): FigureOccurrence[] {
  if (!Array.isArray(figures)) {
    return [];
  }
  return figures.map((name, slot) => {
    const rawUrl = Array.isArray(figureUrls) ? figureUrls[slot] : null;
    const url = typeof rawUrl === 'string' && rawUrl.trim().length > 0 ? rawUrl : null;
    return {
      slot,
      name: String(name),
      url,
    };
  });
}

function parseBoundaryGeometry(rawGeom: RawBoundaryFeature['geometry']): GeoGeometry {
  if (!rawGeom) return null;
  if (rawGeom.type === 'Point' && Array.isArray(rawGeom.coordinates)) {
    const pos = toGeoPosition(rawGeom.coordinates[0], rawGeom.coordinates[1]);
    return pos ? { type: 'Point', coordinates: pos } : null;
  }
  if (rawGeom.type === 'LineString' && Array.isArray(rawGeom.coordinates)) {
    const pts: GeoPosition[] = [];
    for (const pair of rawGeom.coordinates) {
      if (Array.isArray(pair) && pair.length >= 2) {
        const pos = toGeoPosition(pair[0], pair[1]);
        if (pos) pts.push(pos);
      }
    }
    return pts.length >= 2 ? { type: 'LineString', coordinates: pts } : null;
  }
  if (rawGeom.type === 'Polygon' && Array.isArray(rawGeom.coordinates)) {
    const rings: GeoPosition[][] = [];
    for (const ring of rawGeom.coordinates) {
      if (!Array.isArray(ring)) continue;
      const pts: GeoPosition[] = [];
      for (const pair of ring) {
        if (Array.isArray(pair) && pair.length >= 2) {
          const pos = toGeoPosition(pair[0], pair[1]);
          if (pos) pts.push(pos);
        }
      }
      if (pts.length >= 4) rings.push(pts);
    }
    return rings.length >= 1 ? { type: 'Polygon', coordinates: rings } : null;
  }
  return null;
}

function routeLayerId(tableBase: string, legacyType: string | null): string {
  if (tableBase === 'TRADE_ROUTES') return 'trade_routes';
  if (tableBase === 'CULTURE_ROUTES') return 'culture_routes';
  if (legacyType === 'planned_uncompleted') return 'planned_routes';
  return 'routes';
}

function markerLayerId(tableBase: string): string {
  if (tableBase === 'NONCOMBATANT_MARKERS') return 'noncombatant_markers';
  if (tableBase === 'PERIODIZATION_MARKERS') return 'periodization_markers';
  return 'markers';
}

export function buildGreatGameProjectConfig(datasets: RawBaselineDatasets): ProjectConfig {
  const rawPeriods = (datasets.PERIODS?.value ?? []) as readonly HistoricalPeriod[];
  return {
    projectId: 'great-game',
    defaultYearRange: [1797, 1921],
    periods: rawPeriods.map((p) => ({ id: p.id, start: p.start, end: p.end })),
  };
}

/**
 * Convert extracted baseline datasets for a single language into standardized
 * HistoricalRecord objects (routes, markers, waypoints, global events).
 * Preserves `connection`, `figure_urls`, and `routeMapRefs` with zero text loss.
 */
export function adaptBaselineLanguage(
  datasets: RawBaselineDatasets,
  language: LanguageCode,
  snapshot: string,
  projectId = 'great-game',
): HistoricalRecord[] {
  const prefix = LANG_PREFIX[language];
  const records: HistoricalRecord[] = [];
  const routeVerticesByLegacyId = new Map<string, readonly GeoPosition[]>();
  const mapRefs = (datasets[`${prefix}routeMapRefs`]?.value ?? {}) as Record<string, string>;

  const routeTables = ['ROUTES', 'TRADE_ROUTES', 'CULTURE_ROUTES'] as const;
  for (const baseTable of routeTables) {
    const tableName = `${prefix}${baseTable}`;
    const rows = (datasets[tableName]?.value ?? []) as readonly RawRoute[];
    rows.forEach((row, index) => {
      const positions: GeoPosition[] = [];
      if (Array.isArray(row.coords)) {
        for (const pair of row.coords) {
          if (Array.isArray(pair) && pair.length >= 2) {
            const pos = toGeoPosition(pair[0], pair[1]);
            if (pos) positions.push(pos);
          }
        }
      }

      let geometry: GeoGeometry = null;
      let unlocatedReason: string | null = null;
      let isDrawablePolyline = false;

      if (positions.length >= 2) {
        geometry = { type: 'LineString', coordinates: positions };
        isDrawablePolyline = true;
      } else if (positions.length === 1 && positions[0]) {
        geometry = { type: 'Point', coordinates: positions[0] };
        unlocatedReason = 'single_point_route';
      } else {
        geometry = null;
        unlocatedReason = 'missing_coordinates';
      }

      if (row.id && !routeVerticesByLegacyId.has(row.id)) {
        routeVerticesByLegacyId.set(row.id, positions);
      }

      const figureOccurrences = normalizeFigures(row.figures, row.figure_urls);

      records.push({
        uid: buildUid(snapshot, language, tableName, index),
        projectId,
        kind: 'route',
        source: {
          snapshot,
          language,
          table: tableName,
          index,
          ...(row.id ? { legacyId: row.id } : {}),
        },
        revision: 1,
        readable: true,
        name: row.name ?? '',
        nameEn: row.name_en ?? null,
        actor: row.actor ?? null,
        legacyType: row.type ?? null,
        connectionText: typeof row.connection === 'string' ? row.connection : '',
        eventsText: normalizeEventsText(row.events),
        figures: figureOccurrences.map((f) => f.name),
        figureOccurrences,
        temporal: buildTemporalInterval(row.year_start, row.year_end ?? row.year_start, true),
        geometry,
        unlocatedReason,
        isDrawablePolyline,
        layerId: routeLayerId(baseTable, row.type ?? null),
        mapRefTitle: row.id && typeof mapRefs[row.id] === 'string' ? mapRefs[row.id] ?? null : null,
        boundaryStyle: null,
        parentRouteLegacyId: null,
        waypointCandidateVertexIndices: [],
        references: normalizeReferences(row.references, row.ref_urls),
      });
    });
  }

  const markerTables = ['MARKERS', 'NONCOMBATANT_MARKERS', 'PERIODIZATION_MARKERS'] as const;
  for (const baseTable of markerTables) {
    const tableName = `${prefix}${baseTable}`;
    const rows = (datasets[tableName]?.value ?? []) as readonly RawMarker[];
    rows.forEach((row, index) => {
      const pos = toGeoPosition(row.lon, row.lat);
      const isContinuous = Boolean(row.date_end && row.date_end !== row.date_start);
      const figureOccurrences = normalizeFigures(row.figures, row.figure_urls);

      records.push({
        uid: buildUid(snapshot, language, tableName, index),
        projectId,
        kind: 'marker',
        source: {
          snapshot,
          language,
          table: tableName,
          index,
          ...(row.id ? { legacyId: row.id } : {}),
        },
        revision: 1,
        readable: true,
        name: row.name ?? '',
        nameEn: row.name_en ?? null,
        actor: null,
        legacyType: row.type ?? null,
        connectionText: '',
        eventsText: normalizeEventsText(row.events),
        figures: figureOccurrences.map((f) => f.name),
        figureOccurrences,
        temporal: buildTemporalInterval(row.date_start, row.date_end ?? row.date_start, isContinuous),
        geometry: pos ? { type: 'Point', coordinates: pos } : null,
        unlocatedReason: pos ? null : 'missing_or_invalid_coordinates',
        isDrawablePolyline: false,
        layerId: markerLayerId(baseTable),
        mapRefTitle: null,
        boundaryStyle: null,
        parentRouteLegacyId: null,
        waypointCandidateVertexIndices: [],
        references: normalizeReferences(row.references, row.ref_urls),
      });
    });
  }

  const wpTableName = `${prefix}WAYPOINTS`;
  const wpGroups = (datasets[wpTableName]?.value ?? {}) as Record<string, readonly RawWaypoint[]>;
  let wpFlatIndex = 0;
  for (const [routeLegacyId, items] of Object.entries(wpGroups)) {
    const parentVertices = routeVerticesByLegacyId.get(routeLegacyId) ?? [];
    for (const wp of items) {
      const pos = toGeoPosition(wp.lon, wp.lat);
      const candidateIndices: number[] = [];
      if (pos) {
        parentVertices.forEach((v, idx) => {
          if (v[0] === pos[0] && v[1] === pos[1]) {
            candidateIndices.push(idx);
          }
        });
      }

      records.push({
        uid: buildUid(snapshot, language, `${wpTableName}:${routeLegacyId}`, wpFlatIndex),
        projectId,
        kind: 'waypoint',
        source: {
          snapshot,
          language,
          table: wpTableName,
          index: wpFlatIndex,
          legacyId: routeLegacyId,
        },
        revision: 1,
        readable: true,
        name: wp.name ?? '',
        nameEn: wp.name_en ?? null,
        actor: null,
        legacyType: 'waypoint',
        connectionText: '',
        eventsText: normalizeEventsText(wp.events),
        figures: [],
        figureOccurrences: [],
        temporal: { start: null, end: null, isContinuous: false },
        geometry: pos ? { type: 'Point', coordinates: pos } : null,
        unlocatedReason: pos ? null : 'missing_or_invalid_coordinates',
        isDrawablePolyline: false,
        layerId: 'waypoints',
        mapRefTitle: null,
        boundaryStyle: null,
        parentRouteLegacyId: routeLegacyId,
        waypointCandidateVertexIndices: candidateIndices,
        references: normalizeReferences(wp.references, wp.ref_urls),
      });
      wpFlatIndex += 1;
    }
  }

  const geTableName = `${prefix}GLOBAL_EVENTS`;
  const geRows = (datasets[geTableName]?.value ?? []) as readonly RawGlobalEvent[];
  geRows.forEach((row, index) => {
    const points: GeoPosition[] = [];
    const locNames: string[] = [];
    if (Array.isArray(row.locs) && row.locs.length > 0) {
      for (const item of row.locs) {
        const pos = toGeoPosition(item.lng, item.lat);
        if (pos) points.push(pos);
        if (typeof item.name === 'string' && item.name.length > 0) locNames.push(item.name);
      }
    } else if (row.loc) {
      const pos = toGeoPosition(row.loc.lng, row.loc.lat);
      if (pos) points.push(pos);
      if (typeof row.loc.name === 'string' && row.loc.name.length > 0) locNames.push(row.loc.name);
    }

    let geometry: GeoGeometry = null;
    if (points.length === 1 && points[0]) {
      geometry = { type: 'Point', coordinates: points[0] };
    } else if (points.length > 1) {
      geometry = { type: 'MultiPoint', coordinates: points };
    }

    records.push({
      uid: buildUid(snapshot, language, geTableName, index),
      projectId,
      kind: 'global_event',
      source: {
        snapshot,
        language,
        table: geTableName,
        index,
      },
      revision: 1,
      readable: true,
      name: row.e ?? '',
      nameEn: null,
      actor: row.r ?? null,
      legacyType: 'global_event',
      connectionText: locNames.join('；'),
      eventsText: row.e ?? '',
      figures: [],
      figureOccurrences: [],
      temporal: buildTemporalInterval(row.y, row.y, false),
      geometry,
      unlocatedReason: geometry ? null : 'missing_coordinates',
      isDrawablePolyline: false,
      layerId: 'global_events',
      mapRefTitle: null,
      boundaryStyle: null,
      parentRouteLegacyId: null,
      waypointCandidateVertexIndices: [],
      references: [],
    });
  });

  return records;
}

/**
 * Full zero-loss adaptation bundle for a language (ADR-0027):
 * Includes routes, markers, waypoints, global events, boundary GeoJSON (with 40k+ chars `desc`),
 * 29 `pipMaps` historical map archives, 6 `PERIOD_OVERVIEWS` essays, and 4 `syncPairs`.
 */
export function adaptBaselineFullBundle(
  datasets: RawBaselineDatasets,
  language: LanguageCode,
  snapshot: string,
  projectId = 'great-game',
): AdaptedProjectBundle {
  const prefix = LANG_PREFIX[language];
  const projectConfig = buildGreatGameProjectConfig(datasets);
  const coreRecords = adaptBaselineLanguage(datasets, language, snapshot, projectId);

  // 22 boundaryGeoJSON features (with full `desc` historical commentary & style hints)
  const boundaryFc = datasets.boundaryGeoJSON?.value as
    | { readonly features?: readonly RawBoundaryFeature[] }
    | undefined;
  const boundaryRecords: HistoricalRecord[] = (boundaryFc?.features ?? []).map((feat, index) => {
    const props = feat.properties ?? {};
    const geometry = parseBoundaryGeometry(feat.geometry);
    const boundaryStyle: BoundaryStyleHint = {
      color: typeof props.color === 'string' ? props.color : null,
      dash: typeof props.dash === 'string' ? props.dash : null,
      fill: typeof props.fill === 'string' ? props.fill : null,
      opacity: typeof props.opacity === 'number' ? props.opacity : null,
    };
    return {
      uid: buildUid(snapshot, language, 'boundaryGeoJSON', index),
      projectId,
      kind: 'boundary',
      source: {
        snapshot,
        language,
        table: 'boundaryGeoJSON',
        index,
      },
      revision: 1,
      readable: true,
      name: props.name ?? '',
      nameEn: props.name_en ?? null,
      actor: null,
      legacyType: feat.geometry?.type ?? 'boundary',
      connectionText: typeof props.desc === 'string' ? props.desc : '',
      eventsText: '',
      figures: [],
      figureOccurrences: [],
      // Boundary features have no independent structured validity dates (ADR-0006)
      temporal: { start: null, end: null, isContinuous: false },
      geometry,
      unlocatedReason: geometry ? null : 'invalid_boundary_geometry',
      isDrawablePolyline: geometry?.type === 'LineString',
      layerId: 'boundaries',
      mapRefTitle: null,
      boundaryStyle,
      parentRouteLegacyId: null,
      waypointCandidateVertexIndices: [],
      references: [],
    };
  });

  // 29 pipMaps historical map archives
  const rawPipMaps = (datasets[`${prefix}pipMaps`]?.value ?? {}) as Record<string, RawPipMap>;
  const mapArchives: HistoricalMapArchive[] = Object.entries(rawPipMaps).map(([mapId, m]) => ({
    mapId,
    projectId,
    language,
    title: m.title ?? '',
    year: typeof m.year === 'number' ? m.year : null,
    url: typeof m.url === 'string' && m.url.trim().length > 0 ? m.url : null,
    desc: m.desc ?? '',
    searchGuideHtml: m.search ?? '',
    note: m.note ?? '',
  }));

  // 6 PERIOD_OVERVIEWS
  const rawOverviews = (datasets.PERIOD_OVERVIEWS?.value ?? []) as readonly RawPeriodOverview[];
  const periodOverviews: PeriodOverviewArchive[] = rawOverviews.map((ov) => ({
    id: ov.id ?? '',
    projectId,
    title: ov.title ?? '',
    html: ov.html ?? '',
  }));

  // 4 syncPairs
  const rawPairs = (datasets.syncPairs?.value ?? []) as readonly (readonly [string, string])[];
  const syncPairs: SyncPairLink[] = rawPairs.map(([leftLegacyId, rightLegacyId]) => ({
    leftLegacyId,
    rightLegacyId,
  }));

  return {
    projectConfig,
    records: [...coreRecords, ...boundaryRecords],
    mapArchives,
    periodOverviews,
    syncPairs,
  };
}
