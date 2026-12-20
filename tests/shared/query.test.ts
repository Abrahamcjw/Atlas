import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
// @ts-expect-error baseline-data.mjs is a plain JS module retained for baseline extraction
import { extractBaseline } from '../../scripts/baseline-data.mjs';
import {
  adaptBaselineLanguage,
  buildGreatGameProjectConfig,
  type RawBaselineDatasets,
} from '../../shared/baseline-adapter.js';
import { evaluateQuery } from '../../shared/query.js';
import type { HistoricalRecord, ResearchQuery } from '../../shared/types.js';

const html = readFileSync(new URL('../../site/index.html', import.meta.url), 'utf8');
const rawDatasets = extractBaseline(html) as RawBaselineDatasets;
const projectConfig = buildGreatGameProjectConfig(rawDatasets);
const zhRecords = adaptBaselineLanguage(rawDatasets, 'zh', 'b67eb22');

function makeQuery(overrides: Partial<ResearchQuery> = {}): ResearchQuery {
  return {
    manualYearRange: projectConfig.defaultYearRange,
    selectedPeriodIds: [],
    includeUnknownTime: true,
    kinds: null,
    searchText: '',
    includeReferencesInSearch: true,
    visibleLayers: null,
    ...overrides,
  };
}

describe('shared/baseline-adapter — real baseline fidelity (AC-B01)', () => {
  it('preserves all 187 routes, 144 markers, 509 waypoints, and 309 global events without duplicate-ID overwrites', () => {
    const routes = zhRecords.filter((r) => r.kind === 'route');
    const markers = zhRecords.filter((r) => r.kind === 'marker');
    const waypoints = zhRecords.filter((r) => r.kind === 'waypoint');
    const globalEvents = zhRecords.filter((r) => r.kind === 'global_event');

    expect(routes).toHaveLength(187);
    expect(markers).toHaveLength(144);
    expect(waypoints).toHaveLength(509);
    expect(globalEvents).toHaveLength(309);

    // Every record has a distinct uid even when legacyId repeats across or within tables
    const uniqueUids = new Set(zhRecords.map((r) => r.uid));
    expect(uniqueUids.size).toBe(zhRecords.length);

    // Multi-location global events preserve all 314 coordinate points
    const totalEventPoints = globalEvents.reduce((sum, ev) => {
      if (!ev.geometry) return sum;
      if (ev.geometry.type === 'Point') return sum + 1;
      if (ev.geometry.type === 'MultiPoint') return sum + ev.geometry.coordinates.length;
      return sum;
    }, 0);
    expect(totalEventPoints).toBe(314);
  });

  it('preserves single-point culture routes without fabricating polylines', () => {
    const singlePointRoutes = zhRecords.filter(
      (r) => r.kind === 'route' && !r.isDrawablePolyline,
    );
    expect(singlePointRoutes).toHaveLength(2);
    expect(singlePointRoutes.map((r) => r.source.legacyId).sort()).toEqual([
      'culture_churchill_malakand',
      'culture_sikh_empire_fall',
    ]);
    for (const r of singlePointRoutes) {
      expect(r.geometry?.type).toBe('Point');
    }
  });
});

describe('shared/query — AC-B04, AC-B08, layer separation & reference search', () => {
  it('AC-B04: default 1797–1921 hits 186 routes / 184 polylines; 1700–1921 hits 187 / 185', () => {
    const defaultRes = evaluateQuery(
      zhRecords,
      projectConfig,
      makeQuery({ kinds: ['route'], manualYearRange: [1797, 1921] }),
    );
    expect(defaultRes.counts.routeRecords).toBe(186);
    expect(defaultRes.counts.drawablePolylines).toBe(184);

    const expandedRes = evaluateQuery(
      zhRecords,
      projectConfig,
      makeQuery({ kinds: ['route'], manualYearRange: [1700, 1921] }),
    );
    expect(expandedRes.counts.routeRecords).toBe(187);
    expect(expandedRes.counts.drawablePolylines).toBe(185);
    expect(
      expandedRes.matchedRecords.some((r) => r.source.legacyId === 'bekovich'),
    ).toBe(true);
  });

  it('AC-B08: trade_bukhara_herat_persia is excluded under P1 + 1800 and included under P1 + 1828', () => {
    const emptyRes = evaluateQuery(
      zhRecords,
      projectConfig,
      makeQuery({
        kinds: ['route'],
        manualYearRange: [1800, 1800],
        selectedPeriodIds: ['P1'],
      }),
    );
    expect(emptyRes.effectiveYearIntervals).toEqual([]);
    expect(emptyRes.counts.routeRecords).toBe(0);

    const boundaryRes = evaluateQuery(
      zhRecords,
      projectConfig,
      makeQuery({
        kinds: ['route'],
        manualYearRange: [1828, 1828],
        selectedPeriodIds: ['P1'],
      }),
    );
    expect(
      boundaryRes.matchedRecords.some(
        (r) => r.source.legacyId === 'trade_bukhara_herat_persia',
      ),
    ).toBe(true);
  });

  it('separates layer visibility from business query counts (ADR-0009 / Q07-S08.02)', () => {
    const allVisible = evaluateQuery(
      zhRecords,
      projectConfig,
      makeQuery({ kinds: ['route'], manualYearRange: [1827, 1827], visibleLayers: null }),
    );
    const cultureHidden = evaluateQuery(
      zhRecords,
      projectConfig,
      makeQuery({
        kinds: ['route'],
        manualYearRange: [1827, 1827],
        visibleLayers: ['routes', 'trade_routes', 'planned_routes'],
      }),
    );
    expect(cultureHidden.counts.routeRecords).toBe(allVisible.counts.routeRecords);
    expect(cultureHidden.counts.mapVisibleCount).toBeLessThan(allVisible.counts.mapVisibleCount);
  });

  it('supports readable reference search with out-of-filter reporting and permission isolation', () => {
    const zhRoutes = zhRecords.filter((r) => r.kind === 'route');

    const inRange = evaluateQuery(
      zhRoutes,
      projectConfig,
      makeQuery({ kinds: ['route'], manualYearRange: [1921, 1921], searchText: 'Sonyel' }),
    );
    expect(inRange.counts.routeRecords).toBe(1);
    expect(inRange.counts.outOfFilterSearchHits).toBe(0);

    const outOfRange = evaluateQuery(
      zhRoutes,
      projectConfig,
      makeQuery({ kinds: ['route'], manualYearRange: [1926, 1926], searchText: 'Sonyel' }),
    );
    expect(outOfRange.counts.routeRecords).toBe(0);
    expect(outOfRange.counts.outOfFilterSearchHits).toBe(1);

    // Revoking reference read permission removes both in-range and out-of-range hits
    const revokedRecords: HistoricalRecord[] = zhRoutes.map((r) => ({
      ...r,
      references: r.references.map((ref) =>
        ref.text.includes('Sonyel') ? { ...ref, readable: false } : ref,
      ),
    }));
    const revokedRes = evaluateQuery(
      revokedRecords,
      projectConfig,
      makeQuery({ kinds: ['route'], manualYearRange: [1926, 1926], searchText: 'Sonyel' }),
    );
    expect(revokedRes.counts.routeRecords).toBe(0);
    expect(revokedRes.counts.outOfFilterSearchHits).toBe(0);
  });
});
