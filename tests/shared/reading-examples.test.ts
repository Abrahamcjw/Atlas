import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
// @ts-expect-error baseline-data.mjs is a plain JS module retained for baseline extraction
import { extractBaseline } from '../../scripts/baseline-data.mjs';
import {
  adaptBaselineLanguage, buildGreatGameProjectConfig, type RawBaselineDatasets,
} from '../../shared/baseline-adapter.js';
import { evaluateQuery } from '../../shared/query.js';
import { createResearchStore } from '../../src/state/researchStore.js';

const raw = extractBaseline(readFileSync(new URL('../../site/index.html', import.meta.url), 'utf8')) as RawBaselineDatasets;
const config = buildGreatGameProjectConfig(raw);
const records = adaptBaselineLanguage(raw, 'zh', 'b67eb22');
const defaults = createResearchStore(config).getState().query;
function routes(year: number, p1: boolean, hideCulture = false) {
  return evaluateQuery(records, config, {
    ...defaults, kinds: ['route'], manualYearRange: [year, year],
    selectedPeriodIds: p1 ? ['P1'] : [],
    visibleLayers: hideCulture ? ['routes', 'trade_routes', 'planned_routes'] : null,
  });
}

it('query.map-eligible | 屏蔽文化图层仅改变地图候选', () => {
  const before = routes(1827, false);
  const after = routes(1827, false, true);
  expect(before.mapVisibleRecords).toHaveLength(13);
  expect(after.matchedRecords).toHaveLength(13);
  expect(after.matchedRecords).toEqual(before.matchedRecords);
  expect(after.counts.drawablePolylines).toBe(13);
  expect(after.mapVisibleRecords).toHaveLength(7);
});

it('time.intersection | P1 与商路在 1828 年相接', () => {
  const includesRoute = (year: number, p1: boolean) => routes(year, p1).matchedRecords
    .some(r => r.source.legacyId === 'trade_bukhara_herat_persia');
  expect(includesRoute(1800, false)).toBe(true);
  expect(routes(1800, true).matchedRecords).toHaveLength(0);
  expect(includesRoute(1828, true)).toBe(true);
});

it('dev.zustand | 独立实例、整仓通知和选择值变化各自计数', () => {
  const a = createResearchStore(config);
  const b = createResearchStore(config);
  let notifications = 0;
  let changes = 0;
  const unsubscribe = a.subscribe((next, prev) => {
    notifications++;
    if (next.query.searchText !== prev.query.searchText) changes++;
  });
  a.getState().setSearchText('布哈拉');
  a.getState().togglePeriod('P1');
  unsubscribe();
  expect(a.getState().query.searchText).toBe('布哈拉');
  expect(b.getState().query.searchText).toBe('');
  expect([notifications, changes]).toEqual([2, 1]);
});
