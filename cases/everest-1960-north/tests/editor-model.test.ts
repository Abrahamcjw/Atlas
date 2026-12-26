import { describe, expect, it } from 'vitest';
import { INITIAL_TIMELINE_BEATS } from '../src/data/everestEntities';
import { changeStop, elevationScale, insertByDate, moveTick, swapSameDay, updateEvent } from '../src/components/editorModel';
import { buildMapScene } from '../src/components/mapScene';

const daily = INITIAL_TIMELINE_BEATS.filter(b => b.phase === 'summit_daily');
const hourly = INITIAL_TIMELINE_BEATS.filter(b => b.phase === 'summit_hourly');

describe('事件草稿与折线编辑', () => {
  it('冲顶与下撤使用局部海拔刻度，兼容草稿超出当前刻度的记载', () => {
    expect(elevationScale(hourly)).toEqual({ low: 8460, high: 8920, marks: [8500, 8700, 8882] });
    expect(elevationScale([{ ...hourly[0], elevationM: 8000 }]).low).toBe(8000);
    expect(elevationScale(daily).marks).toEqual([5000, 7000, 8882]);
  });

  it('按站序维护折返，焦点至少出现一次，单站不画线，缺项不加站', () => {
    const base = updateEvent(daily[1], { routeNodeIds: ['c4_north_col'] });
    const render = (row: typeof base) => buildMapScene([row], [0, 100], null).lines.features;
    expect(render(base)).toHaveLength(0);
    const roundTrip = updateEvent(base, { routeNodeIds: ['c4_north_col','c3_6400','c4_north_col'] });
    expect(render(roundTrip)).toHaveLength(2);
    const inbound = updateEvent(roundTrip, { routeNodeIds: changeStop(roundTrip, 0, 'remove')! });
    expect(inbound.routeNodeIds).toEqual(['c3_6400','c4_north_col']);
    expect(changeStop(inbound, 1, 'remove')).toBeNull();
    expect(updateEvent(inbound, { routeNodeIds: ['c3_6400'] })).toBe(inbound);
    const outbound = updateEvent(inbound, { routeNodeIds: changeStop(inbound, 1, 'earlier')! });
    expect(changeStop(outbound, 0, 'later')).toEqual(inbound.routeNodeIds);
    expect(render(outbound)[0].geometry.coordinates).toEqual(render(inbound)[0].geometry.coordinates.reverse());
    expect(updateEvent(daily[3], { routeNodeIds: ['c3_6400'] }).routeNodeIds).toEqual([]);
  });

  it('更改日期按首日重排，同日次序仅允许明确调整', () => {
    const next = insertByDate(daily, { ...daily.at(-1)!, date: '1960-05-18' });
    expect(next[2].id).toBe('day_0530');
    expect(next[2].nonlinearX).toBeGreaterThan(next[1].nonlinearX);
    expect(next[2].nonlinearX).toBeLessThan(next[3].nonlinearX);
    expect(swapSameDay(next, 2, -1)[1].id).toBe('day_0530');
    expect(swapSameDay(next, 2, 1)).toBe(next);
    expect(daily.at(-1)?.date).toBe('1960-05-30');
  });

  it('改起日保留仍有效的时段，不能自动生成倒序日期', () => {
    const retreat = daily.find(b => b.id === 'day_0526_28')!;
    expect(updateEvent(retreat, {date: '1960-05-27'})).toMatchObject({
      timeLabel: '1960-05-27 → 05-28', shortLabel: '27–28日',
    });
    expect(updateEvent(retreat, {date: '1960-05-30'})).toMatchObject({
      timeLabel: '1960-05-30', shortLabel: '05-30',
    });
    expect(updateEvent(hourly[5], {date: '1960-05-26'}).timeLabel)
      .toBe('1960-05-26 04:20 → ~04:35（回推）');
  });

  it('改动时段后只刷新自动生成的横轴时间，保留手写简称和异说', () => {
    const revised = updateEvent(hourly[5], {timeLabel:'1960-05-25 06:00'});
    expect(revised.shortLabel).toBe('06:00 登顶');
    expect(updateEvent(revised, {timeLabel:'1960-05-25 ~06:30'}).shortLabel).toBe('约06:30 登顶');
    expect(updateEvent(revised, {timeLabel:'1960-05-25 06:00 / 07:00'}).shortLabel).toBe('登顶');
    expect(updateEvent({...revised, shortLabel:'新说'}, {timeLabel:'1960-05-25 07:00'}).shortLabel).toBe('新说');
    expect(updateEvent(daily.find(b => b.id === 'day_0526_28')!,
      {timeLabel:'1960-05-26 → 05-29'}).shortLabel).toBe('26–29日');
  });

  it('反复插入同日记录也不会重合，拖动只在两侧事件之间移动', () => {
    let rows = hourly;
    for (let i = 0; i < 15; i++) rows = insertByDate(rows, { ...hourly[3], id: 'custom_' + i });
    for (const [i, row] of rows.entries()) {
      const left = rows[i - 1]?.nonlinearX ?? 0, right = rows[i + 1]?.nonlinearX ?? 100;
      expect(row.nonlinearX).toBeGreaterThan(left);
      expect(row.nonlinearX).toBeLessThan(right);
      expect(moveTick(rows, i, -1)).toBeGreaterThan(left);
      expect(moveTick(rows, i, 101)).toBeLessThan(right);
    }
  });

  it('变更地点不把旧行程与海拔带到新地点', () => {
    const before = daily[1];
    const after = updateEvent(before, { nodeId: 'camp_7400' });
    expect(after).toMatchObject({ nodeId: 'camp_7400', routeNodeIds: ['camp_7400'], elevationM: null });
    expect(updateEvent(after, { nodeId: null }).routeNodeIds).toEqual([]);
    expect(before.elevationM).toBe(7007);
    expect(updateEvent(before, { title: '草稿' }).routeNodeIds).toEqual(before.routeNodeIds);
  });

  it('缺项不补地点、路线、海拔或人物，解除缺项不恢复假值', () => {
    const missing = updateEvent(hourly[2], { precision: 'missing' });
    expect(missing).toMatchObject({ nodeId: null, routeNodeIds: [], elevationM: null, personIds: [] });
    expect(updateEvent(missing, { elevationM: 5000 }).elevationM).toBeNull();
    const restored = updateEvent(daily[3], { precision: 'approximate' });
    expect(restored).toMatchObject({ nodeId: null, elevationM: null, sources: [] });
    expect(restored.missingNote).toBeUndefined();
  });
});
