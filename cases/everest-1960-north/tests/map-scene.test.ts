import { describe, expect, it } from 'vitest';
import { buildMapScene, clearSightLine, displayPoint, eventRoute, nearestClearBearing, readingScene } from '../src/components/mapScene';
import { CORRIDOR_DEM, EVEREST_1960_NODES } from '../src/data/everest1960';
import { EVEREST_PEOPLE, INITIAL_TIMELINE_BEATS, TIMELINE_STAGE_META } from '../src/data/everestEntities';
import { projectBeats } from '../src/reading';

const daily = INITIAL_TIMELINE_BEATS.filter(b => b.phase === 'summit_daily');
const hourly = INITIAL_TIMELINE_BEATS.filter(b => b.phase === 'summit_hourly');
const person = (id: string) => EVEREST_PEOPLE.find(p => p.id === id)!;
const index = CORRIDOR_DEM.anchorIndices;
const location = (id: string) => {
  const { lon, lat } = CORRIDOR_DEM.points[index[id]];
  return [lon, lat];
};

describe('C01.Q01/Q05/Q08 地图按事件、时窗和人物共同取交集', () => {
  it('缺项日撤掉所有点、线、面，前后记录不自动补线', () => {
    for (const b of daily.filter(b => b.precision === 'missing')) {
      const gap = buildMapScene(daily, [b.nonlinearX, b.nonlinearX], null);
      expect(gap.extentPoints).toEqual([]);
      expect(gap.zones.features).toEqual([]);
    }
    const end = buildMapScene(daily, [83, 100], null);
    expect(end.nodes.some(n => n.id === 'base_camp_1960')).toBe(true);
    expect(end.lines.features.every(f => f.properties?.end >= index.c3_6400)).toBe(true);
  });

  it('区间边界和等距时间轴使用相同投影，不把相邻事件混入', () => {
    const rows = projectBeats(daily, true);
    const x = rows.find(b => b.id === 'day_0518')!.nonlinearX;
    const exact = buildMapScene(rows, [x, x], null);
    expect(exact.nodes.map(n => n.id)).toEqual(['c3_6400', 'c4_north_col']);
    expect(exact.zones.features.map(z => z.properties?.id)).toEqual(['c3_6400']);
    expect(exact.lines.features).toHaveLength(1);
    expect(buildMapScene(rows, [x + .1, x + 1], null).extentPoints).toEqual([]);
  });

  it('地点未知的留守处和大风口不落点，含估测端点的路线单独标记', () => {
    for (const id of ['liu_niche_8700', 'wind_gap_7500']) {
      expect(displayPoint(EVEREST_1960_NODES.find(n => n.id === id)!)).toBeNull();
    }
    const scene = buildMapScene(hourly, [45, 45], null);
    expect(scene.nodes.map(n => n.id)).toEqual(['second_step']);
    expect(scene.lines.features[0].properties?.approximate).toBe(true);
  });

  it('下撤由峰顶指向返营路段，往返同线时两个方向均保留', () => {
    const descent = buildMapScene(hourly, [83, 97], null).lines.features;
    expect(descent[0].geometry.coordinates[0]).toEqual(location('summit_everest'));
    expect(descent.at(-1)?.geometry.coordinates.at(-1)).toEqual(location('c8_8500'));
    expect(descent.every(f => f.properties?.color === TIMELINE_STAGE_META.descent.color)).toBe(true);
    const day = buildMapScene(daily, [69, 69], null).lines.features;
    expect(day[0].properties?.color).toBe(TIMELINE_STAGE_META.summit.color);
    expect(day[1].properties?.color).toBe(TIMELINE_STAGE_META.descent.color);
    expect(day[0].properties?.offset).toBeGreaterThan(0);
    expect(day[1].properties?.offset).toBeGreaterThan(0);
  });

  it('不会将留守者带上峰顶，也不会把第三次行军的侦察员带入最后冲顶', () => {
    const liu = person('liu_lianman');
    expect(buildMapScene(hourly, [56, 83], liu).extentPoints).toEqual([]);
    const day = buildMapScene(daily, [69, 69], liu);
    expect(day.lines.features.length).toBeGreaterThan(0);
    expect(day.nodes.some(n => n.id === 'summit_everest')).toBe(false);
    for (const f of day.lines.features) {
      expect(Math.max(f.properties?.start, f.properties?.end)).toBeLessThanOrEqual(index.liu_niche_8700);
    }
    expect(buildMapScene(hourly, [0, 100], person('shi_zhanchun')).extentPoints).toEqual([]);
    expect(buildMapScene(hourly, [0, 100], person('xu_jing')).lines.features).toEqual([]);
    expect(buildMapScene(hourly, [56, 70], person('wang_fuzhou')).nodes.some(n => n.id === 'summit_everest')).toBe(true);
  });

  it('第三次行军区分侦察、建营与高点未明。全期高度不能倒推某次行军', () => {
    const march = INITIAL_TIMELINE_BEATS.find(b => b.id === 'acc_3')!;
    for (const id of ['shi_zhanchun', 'wang_fengtong']) {
      expect(eventRoute(march, person(id)).at(-1)).toBe('second_step');
    }
    for (const id of ['gonpo', 'shi_jing_laba']) {
      expect(eventRoute(march, person(id)).at(-1)).toBe('c8_8500');
    }
    for (const id of ['liu_lianman', 'xu_jing']) expect(eventRoute(march, person(id))).toEqual([]);
    expect(eventRoute(daily.find(b => b.id === 'day_0524')!, person('xu_jing'))).toEqual(['c8_8500']);
    expect(eventRoute(daily.find(b => b.id === 'day_0525')!, person('liu_lianman')))
      .toEqual(['liu_niche_8700', 'second_step', 'c8_8500']);
  });

  it('未知标识不会回落为绒布寺，孤立记录不跨事件插值', () => {
    const scene = buildMapScene([{ ...hourly[0], routeNodeIds: ['second_step', 'unknown', 'summit_everest'] }, hourly[1]], [0, 100], null);
    expect(scene.lines.features).toEqual([]);
    expect(scene.nodes.some(n => n.id === 'rongbuk_monastery')).toBe(false);
  });
});

describe('C01.AC.journey 实际阅读图层', () => {
  it('旧点对照也不把留守、会合或缺记当作已定位的行程', () => {
    for (const beat of [...hourly, ...daily].filter(b =>
      b.nodeId === 'liu_niche_8700' || b.precision === 'missing')) {
      for (const compare of [false, true]) {
        const scene = readingScene([beat], [0, 100], null, compare);
        expect(scene.extentPoints, beat.id).toEqual([]);
        expect(scene.nodes).toEqual([]);
        expect(scene.lines.features).toEqual([]);
      }
    }
  });

  it('逐人过滤后，错误键、无坐标和不属于本人的站点仍会断开旧线', () => {
    for (const gap of ['unknown', 'liu_niche_8700', 'summit_everest']) {
      const edited = { ...hourly[2], routeNodeIds: ['c8_8500', gap, 'second_step'] };
      const scene = readingScene([edited], [0, 100], person('liu_lianman'), true);
      expect(scene.nodes.map(n => n.id)).toEqual(['c8_8500', 'second_step']);
      expect(scene.lines.features, gap).toEqual([]);
    }
  });

  it('人物与时间共同筛选，刘连满没有登顶段，王富洲有。折返保留下撤方向和旧线声明', () => {
    for (const name of ['liu_lianman', 'wang_fuzhou']) {
      const p = person(name);
      const old = readingScene(hourly, [0, 100], p, true);
      const lines = old.lines.features;
      const summit = name === 'wang_fuzhou';
      expect(old.nodes.some(n => n.id === 'summit_everest')).toBe(summit);
      expect(lines.some(f => f.properties?.to === 'summit_everest')).toBe(summit);
      expect(lines.every(f => f.properties?.origin === 'legacy' && f.properties.approximate)).toBe(true);
      expect(lines.every(f => f.properties?.start !== index.liu_niche_8700
        && f.properties?.end !== index.liu_niche_8700)).toBe(true);
      expect(lines.at(-1)?.properties).toMatchObject({
        eventId: 'hr_08', from: 'second_step', to: 'c8_8500', stage: 'descent',
      });
      expect(lines.at(-1)?.geometry.coordinates).toEqual([...lines[0].geometry.coordinates].reverse());
      expect(lines.at(-1)?.properties?.offset).toBeGreaterThan(0);
      const returned = readingScene(hourly, [83, 97], p, true);
      expect(returned.lines.features).toHaveLength(1);
      expect(returned.lines.features[0].properties?.offset).toBe(0);
      expect(readingScene(hourly, [56, 70], p).nodes.length).toBe(summit ? 1 : 0);
    }
  });

  it('无效、倒置、超出覆盖的坐标不能进入显示图层', () => {
    const base = EVEREST_1960_NODES[0];
    for (const coordinates of [[NaN, 28], [Infinity, 28], [28, 86], [87, 40]] as const)
      expect(displayPoint({ ...base, coordinates })).toBeNull();
  });
});

describe('C01.Q06 视线检测', () => {
  it('真实视线中间有阻挡时才判遮挡，缺测不当作无遮挡', () => {
    const sight = (terrain: (x: number) => number | null) =>
      clearSightLine([86, 28, 8300], [86.01, 28, 9300], terrain);
    expect(sight(() => 8200)).toBe(true);
    expect(sight(x => x > 86.003 && x < 86.006 ? 9120 : 8200)).toBe(false);
    expect(sight(() => null)).toBeNull();
    expect(sight(() => 0)).toBeNull();
  });

  it('当前可见或缺测时保持原角，遮挡时双向寻找最近可确认方向', () => {
    expect(nearestClearBearing(0, () => true)).toBeNull();
    expect(nearestClearBearing(5, () => null)).toBeNull();
    expect(nearestClearBearing(0, () => false)).toBeNull();
    expect(nearestClearBearing(170, angle => [150, 200].includes(angle))).toBe(150);
  });
});
