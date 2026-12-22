import type { GeoGeometry, GeoPosition, PlaceEntity } from './types.js';

export type CitationTargetType = 'place' | 'route' | 'route_stop';

export type CitationStance = 'supporting' | 'conflicting' | 'uncertain';

export type GeometrySource = 'derived_from_stops' | 'custom_override' | 'unlocated';

export interface AuthoringPlace extends PlaceEntity {
  readonly nameRu: string | null;
  readonly aliases: readonly string[];
  readonly unlocatedReason: string | null;
  readonly unknownFlags: readonly string[];
  readonly notes: string;
  readonly revision: number;
  readonly referenceCount: number;
}

export interface AuthoringSource {
  readonly sourceId: string;
  readonly projectId: string;
  readonly title: string;
  readonly author: string;
  readonly year: string;
  readonly edition: string;
  readonly url: string | null;
  readonly notes: string;
  readonly revision: number;
  readonly referenceCount: number;
}

export interface AuthoringCitation {
  readonly citationId: string;
  readonly projectId: string;
  readonly targetType: CitationTargetType;
  readonly targetId: string;
  readonly targetField: string;
  readonly sourceId: string;
  readonly sourceTitle: string;
  readonly locator: string;
  readonly quoteText: string;
  readonly stance: CitationStance;
  readonly dedupeHash: string;
}

export interface AuthoringStop {
  readonly stopId: string;
  readonly routeUid: string;
  readonly stopOrder: number;
  readonly placeId: string;
  readonly placeName: string;
  readonly rawCoords: GeoPosition | null;
  readonly arrivalDateRaw: string | null;
  readonly eventsText: string;
}

export interface AuthoringRoute {
  readonly routeUid: string;
  readonly projectId: string;
  readonly name: string;
  readonly nameEn: string | null;
  readonly nameRu: string | null;
  readonly actor: string;
  readonly legacyType: string;
  readonly startYear: number | null;
  readonly endYear: number | null;
  readonly startDateRaw: string | null;
  readonly endDateRaw: string | null;
  readonly connectionText: string;
  readonly eventsText: string;
  readonly geometrySource: GeometrySource;
  readonly customGeometry: GeoGeometry;
  readonly derivedGeometry: GeoGeometry;
  readonly isDrawablePolyline: boolean;
  readonly needsGeometryReview: boolean;
  readonly revision: number;
  readonly stops: readonly AuthoringStop[];
}

export interface AuthoringSnapshot {
  readonly projectId: string;
  readonly projectName: string;
  readonly places: readonly AuthoringPlace[];
  readonly sources: readonly AuthoringSource[];
  readonly routes: readonly AuthoringRoute[];
  readonly citations: readonly AuthoringCitation[];
}

export interface PlaceReferenceItem {
  readonly kind: 'route_stop' | 'citation';
  readonly id: string;
  readonly routeUid?: string;
  readonly routeName?: string;
  readonly stopOrder?: number;
  readonly rawCoords?: GeoPosition | null;
  readonly arrivalDateRaw?: string | null;
  readonly summary: string;
}

export interface PlaceUpdateImpact {
  readonly autoUpdatedRoutes: readonly { readonly routeUid: string; readonly name: string }[];
  readonly reviewNeededRoutes: readonly { readonly routeUid: string; readonly name: string }[];
}

export interface DeleteBlockedResponse {
  readonly blocked: true;
  readonly message: string;
  readonly referenceCount: number;
  readonly references: readonly PlaceReferenceItem[];
}

export interface PlaceMatchResult {
  readonly status: 'exact_match' | 'ambiguous' | 'no_match';
  readonly exactPlace: AuthoringPlace | null;
  readonly candidates: readonly AuthoringPlace[];
}

/**
 * Deterministic deduplication key for 4-level citations (D06 NG-DM-02 rule).
 */
export function computeCitationDedupeHash(input: {
  readonly targetType: CitationTargetType;
  readonly targetId: string;
  readonly targetField: string;
  readonly sourceId: string;
  readonly locator: string;
  readonly stance: CitationStance;
}): string {
  const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, ' ');
  return [
    input.targetType,
    input.targetId.trim(),
    norm(input.targetField),
    input.sourceId.trim(),
    norm(input.locator),
    input.stance,
  ].join('|');
}

/**
 * Computes incremental field-level diff between two plain records (Q18.03).
 */
export function computeFieldDiff(
  before: Readonly<Record<string, unknown>>,
  after: Readonly<Record<string, unknown>>,
): Record<string, { readonly from: unknown; readonly to: unknown }> {
  const keys = new Set([...Object.keys(before), ...Object.keys(after)]);
  const diff: Record<string, { readonly from: unknown; readonly to: unknown }> = {};
  for (const key of keys) {
    const a = before[key];
    const b = after[key];
    if (JSON.stringify(a) !== JSON.stringify(b)) {
      diff[key] = { from: a ?? null, to: b ?? null };
    }
  }
  return diff;
}

/**
 * Q19.01 three-tier entity disambiguation across canonical name, foreign names, and SKOS aliases.
 */
export function matchPlaceCandidates(
  rawQuery: string,
  places: readonly AuthoringPlace[],
): PlaceMatchResult {
  const q = rawQuery.trim().toLowerCase();
  if (!q) {
    return { status: 'no_match', exactPlace: null, candidates: places.slice(0, 12) };
  }

  const exactMatches: AuthoringPlace[] = [];
  const fuzzyMatches: AuthoringPlace[] = [];

  for (const place of places) {
    const names = [place.name, place.nameEn ?? '', place.nameRu ?? '', ...place.aliases]
      .map((v) => v.trim().toLowerCase())
      .filter(Boolean);

    if (names.some((n) => n === q)) {
      exactMatches.push(place);
    } else if (names.some((n) => n.includes(q) || q.includes(n))) {
      fuzzyMatches.push(place);
    }
  }

  if (exactMatches.length === 1 && exactMatches[0]) {
    return {
      status: 'exact_match',
      exactPlace: exactMatches[0],
      candidates: [exactMatches[0], ...fuzzyMatches],
    };
  }

  const combined = [...exactMatches, ...fuzzyMatches];
  if (combined.length > 0) {
    return { status: 'ambiguous', exactPlace: null, candidates: combined };
  }

  return { status: 'no_match', exactPlace: null, candidates: [] };
}
