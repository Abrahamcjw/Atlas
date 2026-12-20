export type LanguageCode = 'zh' | 'tw' | 'en' | 'ru';

export type RecordKind = 'route' | 'marker' | 'waypoint' | 'global_event' | 'boundary';

export type DatePrecision = 'year' | 'month' | 'day' | 'unknown';

export type TimeMatchStatus = 'definite' | 'possible' | 'none' | 'unknown';

/** RFC 7946 WGS 84 position: [longitude, latitude] */
export type GeoPosition = readonly [number, number];

export type GeoGeometry =
  | { readonly type: 'Point'; readonly coordinates: GeoPosition }
  | { readonly type: 'LineString'; readonly coordinates: readonly GeoPosition[] }
  | { readonly type: 'MultiPoint'; readonly coordinates: readonly GeoPosition[] }
  | { readonly type: 'Polygon'; readonly coordinates: readonly (readonly GeoPosition[])[] }
  | null;

export interface SourceLocation {
  readonly snapshot: string;
  readonly language: LanguageCode;
  readonly table: string;
  readonly index: number;
  readonly legacyId?: string;
}

export interface ParsedEdtfDate {
  readonly raw: string;
  readonly precision: DatePrecision;
  /** Inclusive Gregorian lower bound in YYYY-MM-DD (or null if unknown) */
  readonly minDay: string | null;
  /** Inclusive Gregorian upper bound in YYYY-MM-DD (or null if unknown) */
  readonly maxDay: string | null;
}

export interface TemporalInterval {
  readonly start: ParsedEdtfDate | null;
  readonly end: ParsedEdtfDate | null;
  readonly isContinuous: boolean;
}

export interface YearInterval {
  readonly start: number;
  readonly end: number;
}

export interface HistoricalPeriod {
  readonly id: string;
  readonly start: number;
  readonly end: number;
}

export interface ProjectConfig {
  readonly projectId: string;
  readonly defaultYearRange: readonly [number, number];
  readonly periods: readonly HistoricalPeriod[];
}

export interface ReferenceOccurrence {
  readonly slot: number;
  readonly text: string;
  readonly url: string | null;
  readonly readable: boolean;
}

export interface FigureOccurrence {
  readonly slot: number;
  readonly name: string;
  readonly url: string | null;
}

export interface BoundaryStyleHint {
  readonly color: string | null;
  readonly dash: string | null;
  readonly fill: string | null;
  readonly opacity: number | null;
}

/** ADR-0027 reusable Place entity (shared by standalone markers and route stops) */
export interface PlaceEntity {
  readonly placeId: string;
  readonly projectId: string;
  readonly name: string;
  readonly nameEn: string | null;
  readonly coordinates: GeoPosition | null;
}

/** ADR-0027 ordered stop linking a Route to a reusable Place */
export interface RouteStop {
  readonly routeUid: string;
  readonly stopOrder: number;
  readonly placeId: string;
  readonly placeName: string;
  readonly arrivalDateRaw: string | null;
  readonly eventsText: string;
  readonly references: readonly ReferenceOccurrence[];
}

/** Original historical map archive card (pipMaps) */
export interface HistoricalMapArchive {
  readonly mapId: string;
  readonly projectId: string;
  readonly language: LanguageCode;
  readonly title: string;
  readonly year: number | null;
  readonly url: string | null;
  readonly desc: string;
  readonly searchGuideHtml: string;
  readonly note: string;
}

/** Historical period overview essay (PERIOD_OVERVIEWS) */
export interface PeriodOverviewArchive {
  readonly id: string;
  readonly projectId: string;
  readonly title: string;
  readonly html: string;
}

/** Explicit route pair record (syncPairs) */
export interface SyncPairLink {
  readonly leftLegacyId: string;
  readonly rightLegacyId: string;
}

export interface HistoricalRecord {
  readonly uid: string;
  readonly projectId: string;
  readonly kind: RecordKind;
  readonly source: SourceLocation;
  readonly revision: number;
  readonly readable: boolean;
  readonly name: string;
  readonly nameEn: string | null;
  readonly actor: string | null;
  readonly legacyType: string | null;
  /** Route scholarly background / narrative (original `connection`) or boundary `desc` */
  readonly connectionText: string;
  readonly eventsText: string;
  readonly figures: readonly string[];
  readonly figureOccurrences: readonly FigureOccurrence[];
  readonly temporal: TemporalInterval;
  readonly geometry: GeoGeometry;
  readonly unlocatedReason: string | null;
  /** True only for routes with >= 2 valid coordinate vertices */
  readonly isDrawablePolyline: boolean;
  /** Logical layer identifier for visibility projection */
  readonly layerId: string;
  /** Linked historical map title (original `routeMapRefs`) */
  readonly mapRefTitle: string | null;
  /** Boundary styling hint preserved from original GeoJSON properties */
  readonly boundaryStyle: BoundaryStyleHint | null;
  /** For waypoints: parent route legacy id and exact-coordinate vertex candidates */
  readonly parentRouteLegacyId: string | null;
  readonly waypointCandidateVertexIndices: readonly number[];
  readonly references: readonly ReferenceOccurrence[];
}

export interface AdaptedProjectBundle {
  readonly projectConfig: ProjectConfig;
  readonly records: readonly HistoricalRecord[];
  readonly mapArchives: readonly HistoricalMapArchive[];
  readonly periodOverviews: readonly PeriodOverviewArchive[];
  readonly syncPairs: readonly SyncPairLink[];
}

export interface ResearchQuery {
  readonly manualYearRange: readonly [number, number] | null;
  readonly selectedPeriodIds: readonly string[];
  readonly includeUnknownTime: boolean;
  readonly kinds: readonly RecordKind[] | null;
  readonly searchText: string;
  readonly includeReferencesInSearch: boolean;
  /** Layer visibility affects map projection only, never business query hits */
  readonly visibleLayers: readonly string[] | null;
}

export interface QuerySummaryCounts {
  readonly totalMatched: number;
  readonly routeRecords: number;
  readonly drawablePolylines: number;
  readonly markerRecords: number;
  readonly waypointRecords: number;
  readonly globalEventRecords: number;
  readonly boundaryRecords: number;
  readonly mapVisibleCount: number;
  readonly outOfFilterSearchHits: number;
}

export interface QueryResult {
  readonly effectiveYearIntervals: readonly YearInterval[];
  readonly matchedRecords: readonly HistoricalRecord[];
  readonly timeMatchByUid: Readonly<Record<string, TimeMatchStatus>>;
  readonly mapVisibleRecords: readonly HistoricalRecord[];
  readonly outOfFilterSearchRecords: readonly HistoricalRecord[];
  readonly counts: QuerySummaryCounts;
}
