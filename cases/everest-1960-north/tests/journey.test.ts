import { describe, expect, it } from 'vitest';
import { EVEREST_PEOPLE, INITIAL_TIMELINE_BEATS as source, type TimelineBeat } from '../src/data/everestEntities';
import { connectHeights, readingBeats, readingFocus, reprojectWindow, stageRange, visibleBeats, type WindowPct } from '../src/reading';

const day = readingBeats(source, 'summit_daily', false);
const hour = readingBeats(source, 'summit_hourly', false);
const all = readingBeats(source, 'all', false);
const at = (id: string) => source.find(b => b.id === id)!;
const ids = (rows: readonly TimelineBeat[]) => rows.map(b => b.id);
const chosen = (rows: readonly TimelineBeat[], range: WindowPct) => ids(visibleBeats(rows, range, null));
const liu = EVEREST_PEOPLE.find(p => p.id === 'liu_lianman')!;
const wang = EVEREST_PEOPLE.find(p => p.id === 'wang_fuzhou')!;
const xu = EVEREST_PEOPLE.find(p => p.id === 'xu_jing')!;

describe('全程与三层原记录', () => {
  it('全程只展开 24、25 日的逐时记录，原层的顺序、原文和出处不变', () => {
    const marches = readingBeats(source, 'acclimatization', false);
    expect([marches.length, day.length, hour.length, all.length]).toEqual([4, 12, 8, 22]);
    expect(ids(all)).toEqual(ids([...marches, ...day.slice(0, 7), ...hour, ...day.slice(9)]));
    expect(ids([...marches, ...day, ...hour])).toEqual(ids(source));
    for (const [i, row] of all.entries()) {
      expect(row.nonlinearX).toBeGreaterThan(i ? all[i - 1].nonlinearX : 0);
      expect(row.nonlinearX).toBeLessThan(100);
      expect(row).toEqual({ ...at(row.id), nonlinearX: row.nonlinearX });
    }
  });

  it('分层保存顺序不影响全程，保留同日新增和同日排序，删除整天明细后仍可查日摘要', () => {
    const extra = { ...at('day_0524'), id: 'custom_1', nonlinearX: 58 };
    const saved = [...hour, ...source.filter(b => b.phase === 'acclimatization'),
      ...day.slice(0, 8), extra, ...day.slice(8)];
    const rows = readingBeats(saved, 'all', false);
    expect(rows).toHaveLength(23);
    expect(ids(rows.filter(r => r.date === extra.date))).toEqual(['custom_1', 'hr_02', 'hr_03', 'hr_04', 'hr_05']);
    const fewer = saved.filter(b => b.date !== extra.date || b.phase !== 'summit_hourly');
    expect(ids(readingBeats(fewer, 'all', true))).toContain('day_0524');
    expect(extra.nonlinearX).toBe(58);
  });
});

describe('切层与选区', () => {
  it('逐日 24–25 日展开到逐时，排除 23 日夜间的信号', () => {
    const brush: WindowPct = [54, 69];
    const next = reprojectWindow(day, hour, brush);
    expect(chosen(hour, next)).toEqual(ids(hour.slice(1)));
    expect(chosen(day, reprojectWindow(hour, day, next))).toEqual(['day_0524', 'day_0525']);
    expect(chosen(all, reprojectWindow(hour, all, [45, 45]))).toEqual(['hr_04']);
    expect(chosen(day, reprojectWindow(hour, day, [45, 45]))).toEqual(['day_0524']);
  });

  it('整层切换保留整层，无交集及原空窗保持为空', () => {
    for (const from of [day, hour, all]) {
      for (const to of [day, hour, all]) {
        expect(reprojectWindow(from, to, [0, 100])).toEqual([0, 100]);
        expect(chosen(to, reprojectWindow(from, to, [1, 2]))).toEqual([]);
      }
    }
    for (const x of [21, 90]) expect(chosen(hour, reprojectWindow(day, hour, [x, x]))).toEqual([]);
  });

  it('全程单点、空隙和闭区间边界在两种刻度间往返不丢失', () => {
    const even = readingBeats(source, 'all', true);
    for (const { nonlinearX: x } of all) {
      for (const range of [[x, x], [x + 0.1, x + 1], [x, 97], [3, x]] as const) {
        const next = reprojectWindow(all, even, range);
        expect(chosen(even, next)).toEqual(chosen(all, range));
        expect(chosen(all, reprojectWindow(even, all, next))).toEqual(chosen(all, range));
      }
    }
  });

  it('全程中总攻阶段不夹带前三次行军，两种刻度下按人查下撤仍保留登顶的分界', () => {
    expect(chosen(all, stageRange(all, 'glacier')!)).toEqual(['day_0517']);
    expect(chosen(all, stageRange(all, 'ridge')!).some(id => id.startsWith('acc_'))).toBe(false);
    for (const even of [false, true]) {
      const rows = readingBeats(source, 'summit_hourly', even);
      const range = stageRange(rows, 'descent')!;
      expect(ids(visibleBeats(rows, range, liu))).toEqual(['hr_07', 'hr_08']);
      expect(ids(visibleBeats(rows, range, wang))).toEqual(['hr_06', 'hr_07', 'hr_08']);
      expect(visibleBeats(rows, range, xu)).toEqual([]);
    }
  });
});

describe('队伍记载与个人阅读焦点', () => {
  it('同一条日摘要分开刘连满、许竞和王富洲，不改队伍位置与海拔', () => {
    const d24 = at('day_0524');
    const d25 = at('day_0525');
    const camp = { nodeId: 'c8_8500', elevationM: 8500 };
    expect(readingFocus(d24, xu)).toEqual(camp);
    expect(readingFocus(d25, liu)).toEqual(camp);
    expect(readingFocus(d25, wang)).toEqual({ nodeId: 'summit_everest', elevationM: 8882 });
    expect(d24).toMatchObject({ nodeId: 'second_step', elevationM: 8600 });
    expect(d25).toMatchObject({ nodeId: 'summit_everest', elevationM: 8882 });
    expect(readingFocus({ ...d25, routeNodeIds: ['summit_everest'] }, liu)).toEqual({ nodeId: null, elevationM: null });
    expect(readingFocus(at('acc_3'), liu)).toEqual({ nodeId: null, elevationM: null });
  });

  it('按人取交集，刘连满有留守和会合，个人折线不经过夜攀或峰顶', () => {
    expect(ids(visibleBeats(hour, [16, 97], liu))).toEqual(['hr_02', 'hr_03', 'hr_04', 'hr_07', 'hr_08']);
    expect(ids(visibleBeats(hour, [16, 97], wang))).toEqual(ids(hour.slice(1)));
    expect(readingFocus(at('hr_06'), liu)).toEqual({ nodeId: null, elevationM: null });
    expect(readingFocus(at('hr_07'), liu)).toEqual({ nodeId: 'liu_niche_8700', elevationM: 8700 });
    expect(connectHeights(at('hr_06'), at('hr_07'), liu)).toBe(false);
    expect(connectHeights(at('hr_06'), at('hr_07'), wang)).toBe(true);
    expect(visibleBeats([{ ...at('hr_08'), personIds: [wang.id] }], [0, 100], liu)).toEqual([]);
  });

  it('两处缺项无高度、地点和人物，前后断线，适应性行军之间也不连线', () => {
    for (const id of ['day_0520', 'day_0529']) {
      const i = day.findIndex(b => b.id === id);
      const x = day[i].nonlinearX;
      expect(chosen(day, [x, x])).toEqual([id]);
      expect(visibleBeats(day, [x, x], liu)).toEqual([]);
      expect(readingFocus(day[i], null)).toEqual({ nodeId: null, elevationM: null });
      expect(connectHeights(day[i - 1], day[i], null)).toBe(false);
      expect(connectHeights(day[i], day[i + 1], null)).toBe(false);
    }
    expect(connectHeights(at('acc_1'), at('acc_2'), null)).toBe(false);
    expect(connectHeights(at('acc_3'), at('day_0517'), null)).toBe(false);
  });
});
