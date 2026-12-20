import { computeEffectiveYearIntervals, matchTemporalToYearIntervals } from './time.js';
import type {
  HistoricalRecord,
  ProjectConfig,
  QueryResult,
  ResearchQuery,
  TimeMatchStatus,
} from './types.js';

function matchesSearchText(
  record: HistoricalRecord,
  normalizedTerm: string,
  includeReferences: boolean,
): boolean {
  if (!normalizedTerm) {
    return true;
  }
  const haystackParts = [
    record.name,
    record.nameEn ?? '',
    record.actor ?? '',
    record.connectionText,
    record.eventsText,
    record.mapRefTitle ?? '',
    ...record.figures,
  ];
  if (includeReferences) {
    // Only search references explicitly marked readable (ADR-0013 / Q04-S01.02)
    for (const ref of record.references) {
      if (ref.readable) {
        haystackParts.push(ref.text);
      }
    }
  }
  return haystackParts.some((part) => part.toLowerCase().includes(normalizedTerm));
}

export function evaluateQuery(
  records: readonly HistoricalRecord[],
  projectConfig: ProjectConfig,
  query: ResearchQuery,
): QueryResult {
  // 1. Permission-first isolation
  const readableRecords = records.filter(
    (r) => r.readable && r.projectId === projectConfig.projectId,
  );

  // 2. Effective time intervals
  const hasTimeConstraint =
    query.manualYearRange !== null || query.selectedPeriodIds.length > 0;
  const effectiveYearIntervals = computeEffectiveYearIntervals(
    query.manualYearRange,
    query.selectedPeriodIds,
    projectConfig.periods,
  );

  const kindSet = query.kinds ? new Set(query.kinds) : null;
  const visibleLayerSet = query.visibleLayers ? new Set(query.visibleLayers) : null;
  const normalizedSearch = query.searchText.trim().toLowerCase();

  const matchedRecords: HistoricalRecord[] = [];
  const outOfFilterSearchRecords: HistoricalRecord[] = [];
  const timeMatchByUid: Record<string, TimeMatchStatus> = {};

  for (const record of readableRecords) {
    const kindPass = !kindSet || kindSet.has(record.kind);

    let timeStatus: TimeMatchStatus;
    let timePass: boolean;
    if (!hasTimeConstraint) {
      timeStatus = record.temporal.start ? 'definite' : 'unknown';
      timePass = true;
    } else {
      timeStatus = matchTemporalToYearIntervals(record.temporal, effectiveYearIntervals);
      timePass =
        timeStatus === 'definite' ||
        timeStatus === 'possible' ||
        (timeStatus === 'unknown' && query.includeUnknownTime);
    }

    const searchPass = matchesSearchText(
      record,
      normalizedSearch,
      query.includeReferencesInSearch,
    );

    if (kindPass && timePass && searchPass) {
      matchedRecords.push(record);
      timeMatchByUid[record.uid] = timeStatus;
    } else if (normalizedSearch && searchPass) {
      outOfFilterSearchRecords.push(record);
    }
  }

  // 4. Map visibility projection (requires usable geometry + layer visible)
  const mapVisibleRecords = matchedRecords.filter((r) => {
    if (r.geometry === null) return false;
    if (visibleLayerSet && !visibleLayerSet.has(r.layerId)) return false;
    return true;
  });

  let routeRecords = 0;
  let drawablePolylines = 0;
  let markerRecords = 0;
  let waypointRecords = 0;
  let globalEventRecords = 0;
  let boundaryRecords = 0;

  for (const r of matchedRecords) {
    if (r.kind === 'route') {
      routeRecords += 1;
      if (r.isDrawablePolyline) drawablePolylines += 1;
    } else if (r.kind === 'marker') {
      markerRecords += 1;
    } else if (r.kind === 'waypoint') {
      waypointRecords += 1;
    } else if (r.kind === 'global_event') {
      globalEventRecords += 1;
    } else if (r.kind === 'boundary') {
      boundaryRecords += 1;
    }
  }

  return {
    effectiveYearIntervals,
    matchedRecords,
    timeMatchByUid,
    mapVisibleRecords,
    outOfFilterSearchRecords,
    counts: {
      totalMatched: matchedRecords.length,
      routeRecords,
      drawablePolylines,
      markerRecords,
      waypointRecords,
      globalEventRecords,
      boundaryRecords,
      mapVisibleCount: mapVisibleRecords.length,
      outOfFilterSearchHits: outOfFilterSearchRecords.length,
    },
  };
}
