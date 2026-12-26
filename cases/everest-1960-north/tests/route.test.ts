import { describe, expect, it } from 'vitest';
import { EVEREST_1960_NODES, CORRIDOR_DEM } from '../src/data/everest1960';
import { EVEREST_PEOPLE, INITIAL_TIMELINE_BEATS as beats } from '../src/data/everestEntities';
import { mapPosition, routeFor } from '../src/data/route';
import { changeDraft, connectHeights, positionBeats, remapRange, stageRange, visibleEvents } from '../src/data/timeline';

const at = (id: string) => beats.find(b => b.id === id)!;
const liu = EVEREST_PEOPLE.find(p => p.id === 'liu_lianman')!;
const wang = EVEREST_PEOPLE.find(p => p.id === 'wang_fuzhou')!;
const all = positionBeats(beats, 'all', 'nonlinear');
const hourly = positionBeats(beats, 'hourly', 'nonlinear');
const daily = positionBeats(beats, 'daily', 'nonlinear');

describe('C01.Q01 · 地点和海拔', () => {
  it('大风口与留守处保留文字，任何视图均不给出点位', () => {
    const unknown = EVEREST_1960_NODES.filter(n => n.spatialCertainty === 'approx_unlocated');
    expect(unknown.map(n => n.id)).toEqual(['wind_gap_7500', 'liu_niche_8700']);
    const full = routeFor(all, null, true);
    for (const n of unknown) {
      expect(mapPosition(n)).toBeNull();
      expect(full.ids.has(n.id)).toBe(false);
    }
    expect(routeFor([at('hr_04'), at('hr_07')], null, false).ids.size).toBe(0);
  });

  it('两处缺记均切断海拔折线。5 月 21 日独立记载的路段仍可显示', () => {
    for (const gap of ['day_0520', 'day_0529']) {
      const i = daily.findIndex(b => b.id === gap);
      expect(connectHeights(daily[i - 1], daily[i])).toBe(false);
      expect(connectHeights(daily[i], daily[i + 1])).toBe(false);
      const route = routeFor([at(gap)], null, false);
      expect(route.ids.size).toBe(0);
      expect(route.collection.features).toEqual([]);
    }
    expect(routeFor([at('day_0521')], null, false).collection.features[0].properties)
      .toMatchObject({ from: 'camp_7400', to: 'camp_7600' });
  });

  it('手动把草稿切换为缺项后，拖动或改地点均不产生高程或路线', () => {
    const missing = changeDraft(at('day_0523'), { precision: 'missing' });
    const result = changeDraft(missing, { elevationM: 6200, nodeId: 'c3_6400' });
    expect(result).toMatchObject({ nodeId: null, elevationM: null, personIds: [] });
    expect(routeFor([result], null, false).collection.features).toEqual([]);
    expect(at('day_0523').elevationM).toBe(8500);
  });

  it('历史高程与现代采样保持不同数值', () => {
    const { points, anchorIndices } = CORRIDOR_DEM;
    expect([at('day_0523').elevationM, points[anchorIndices.c8_8500].demElevM]).toEqual([8500, 7899]);
    expect([at('hr_06').elevationM, points[anchorIndices.summit_everest].demElevM]).toEqual([8882, 8732]);
  });
});

describe('C01.Q02、Q05、Q08 · 时间范围与地点联动', () => {
  it('全程用逐时记录展开 24–25 日，逐日视图保留两条概要', () => {
    expect(all).toHaveLength(22);
    expect(daily).toHaveLength(12);
    expect(hourly).toHaveLength(8);
    expect(new Set([...all, ...daily].map(b => b.id))).toHaveLength(24);
    expect(hourly.filter(b => b.nodeId === 'liu_niche_8700').map(b => b.id)).toEqual(['hr_04', 'hr_07']);
  });

  it('切换等距与非线性显示时，保留同一批事件，含边界、空窗与单个事件', () => {
    const even = positionBeats(beats, 'all', 'even');
    const atX = all.find(b => b.id === 'hr_06')!.pct;
    for (const range of [[0, 100], [24.2, 68], [atX, atX], [atX + 0.1, atX + 1], [atX, 97]] as const) {
      const moved = remapRange(range, all, even);
      const ids = visibleEvents(all, range, null).map(b => b.id);
      expect(visibleEvents(even, moved, null).map(b => b.id)).toEqual(ids);
      expect(visibleEvents(all, remapRange(moved, even, all), null).map(b => b.id)).toEqual(ids);
    }
    expect(visibleEvents(all, [atX + 0.1, atX + 1], null)).toHaveLength(0);
    expect(routeFor([], null, false).collection.features).toHaveLength(0);
  });

  it('下撤使用峰顶到八号营地的逆序地形采样，孤立事件不跨段连接', () => {
    const result = routeFor(hourly.slice(-3), null, false);
    expect(result.collection.features).toHaveLength(1);
    const leg = result.collection.features[0];
    expect(leg.properties).toMatchObject({ from: 'summit_everest', to: 'c8_8500', stage: 'descent' });
    expect(leg.geometry.coordinates).toEqual(CORRIDOR_DEM.points.slice(161).reverse().map(p => [p.lon, p.lat]));
    expect(routeFor([at('hr_06'), at('day_0530')], null, false).collection.features).toHaveLength(0);
    expect(routeFor([at('hr_06')], null, false).ids).toEqual(new Set(['summit_everest']));
  });

  it('选择人物与时间窗取交集。刘连满有留守和会合记录，无登顶轨迹', () => {
    const filter = (p: typeof liu) => visibleEvents(hourly, [0, 100], p);
    expect(filter(liu).map(b => b.id)).toEqual(['hr_01','hr_02','hr_03','hr_04','hr_07','hr_08']);
    expect(filter(wang).map(b => b.id)).toContain('hr_06');
    expect(routeFor(filter(liu), liu, false).ids.has('summit_everest')).toBe(false);
    expect(routeFor(filter(wang), wang, false).ids.has('summit_everest')).toBe(true);
    expect(routeFor(all, liu, true).collection.features[0].properties?.to).toBe('second_step');
    expect(routeFor(daily, liu, false).ids.has('summit_everest')).toBe(false);
    expect(routeFor([at('hr_06')], liu, false).ids.size).toBe(0);
  });

  it('所有人物链接都有档案，段落标签与事件标识唯一', () => {
    expect(new Set(beats.map(b => b.id)).size).toBe(beats.length);
    for (const b of beats) {
      for (const id of b.personIds) expect(EVEREST_PEOPLE.some(p => p.id === id)).toBe(true);
      if (b.nodeId) expect(EVEREST_1960_NODES.some(n => n.id === b.nodeId)).toBe(true);
    }
  });
});

describe('C01.Q09 · 5 月 24–25 日分队与会合', () => {
  it('同一逐日摘要定位到各人有记载的地方，保留全队原文', () => {
    const snapshot = (p: typeof liu, day: string) =>
      positionBeats(beats, 'daily', 'nonlinear', p).find(row => row.id === day)!;
    const returned = snapshot(liu, 'day_0525');
    expect(returned).toMatchObject({ nodeId: 'c8_8500', elevationM: 8500, summary: at('day_0525').summary });
    expect(routeFor([returned], liu, false).collection.features).toHaveLength(0);
    expect(snapshot(wang, 'day_0525')).toMatchObject({ nodeId: 'summit_everest', elevationM: 8882 });
    const xu = EVEREST_PEOPLE.find(p => p.id === 'xu_jing')!;
    const exited = snapshot(xu, 'day_0524');
    expect(exited.nodeId).toBe('c8_8500');
    expect(routeFor([exited], xu, false).ids).toEqual(new Set(['c8_8500']));
  });

  it('更换人物后沿用下撤时间窗，保留各自的起点与终点', () => {
    for (const scale of ['even', 'nonlinear'] as const) {
      const rows = positionBeats(beats, 'hourly', scale);
      const range = stageRange(rows, 'descent')!;
      const a = visibleEvents(rows, range, liu);
      const b = visibleEvents(rows, range, wang);
      expect(a.map(r => r.id)).toEqual(['hr_07', 'hr_08']);
      expect(b.map(r => r.id)).toEqual(['hr_06', 'hr_07', 'hr_08']);
      expect(routeFor(a, liu, false).ids).toEqual(new Set(['c8_8500']));
      expect(routeFor(b, wang, false).collection.features[0]?.properties)
        .toMatchObject({ from: 'summit_everest', to: 'c8_8500' });
    }
  });

  it('在同一地图范围内选登顶或返营时，重合路线按当条记录突出显示', () => {
    for (const [event, stage] of [['hr_06', 'summit'], ['hr_08', 'descent']] as const) {
      const segments = routeFor(hourly, wang, false, event).collection.features;
      expect(segments.filter(s => s.properties?.current)).toHaveLength(1);
      expect(segments.at(-1)?.properties).toMatchObject({ current: true, stage });
    }
    const liuReturn = routeFor(hourly, liu, false, 'hr_08');
    expect(liuReturn.ids.has('summit_everest')).toBe(false);
    expect(liuReturn.collection.features.some(s => s.properties?.current)).toBe(false);
  });

  it('阶段按钮只选择总攻期，不把适应性行军之间的记录选进来', () => {
    expect(visibleEvents(all, stageRange(all, 'glacier')!, null).map(b => b.id)).toEqual(['day_0517']);
    expect(visibleEvents(all, stageRange(all, 'ridge')!, null).every(b => b.stage === 'ridge' && b.phase !== 'acclimatization')).toBe(true);
  });

  it('内容变更后的草稿不沿用原文献和人物，单改刻度保留关联', () => {
    const original = at('hr_08');
    expect(changeDraft(original, { shortLabel: '返营' }).sources).toEqual(original.sources);
    expect(changeDraft(original, { summary: '另填内容' })).toMatchObject({
      draft: true, sources: [], variants: [], personIds: [],
    });
    expect(original.variants).toHaveLength(1);
  });
});
