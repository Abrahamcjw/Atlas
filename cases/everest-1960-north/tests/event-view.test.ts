import { describe, expect, it } from 'vitest';
import { CORE_SOURCES, TIMELINE_ENTRIES } from '../src/data/everest1960';
import { INITIAL_TIMELINE_BEATS as beats } from '../src/data/everestEntities';

describe('C01.Q01–02 · 显示事件与核验表', () => {
  it('5 月 18、19、21 日使用逐日记录对应的地点和历史高程', () => {
    for (const [date, node, height] of [
      ['05-18', 'c4_north_col', 7007], ['05-19', 'camp_7400', 7400], ['05-21', 'camp_7600', 7600],
    ] as const) {
      expect(beats.find(b => b.timeLabel.endsWith(date))).toMatchObject({ nodeId: node, elevationM: height });
    }
  });

  it('两个缺项只保留日期与说明', () => {
    const gaps = beats.filter(b => b.precision === 'missing');
    expect(gaps.map(b => b.timeLabel)).toEqual(['1960-05-20', '1960-05-29']);
    for (const gap of gaps) {
      expect(gap).toMatchObject({ nodeId: null, elevationM: null, personIds: [] });
    }
  });

  it('保留全部背景、逐日和逐时记录的身份、出处和异说', () => {
    expect(beats).toHaveLength(TIMELINE_ENTRIES.length);
    for (const entry of TIMELINE_ENTRIES) {
      expect(beats.find(b => b.id === entry.id)).toMatchObject({
        timeLabel: entry.timeLabel, summary: entry.primaryText, sources: entry.primarySources,
        variants: entry.variants ?? [],
      });
    }
  });

  it('有记载的时间条目和异说均可查到书目', () => {
    const index = new Set(CORE_SOURCES.map(s => s.abbr));
    for (const b of beats.filter(b => b.precision !== 'missing')) {
      for (const key of [...b.sources, ...b.variants.flatMap(v => v.sources)]) expect(index.has(key), key).toBe(true);
    }
  });

  it('留守、会合各有事件，登顶沿用 1960 年值', () => {
    expect(beats.filter(b => b.nodeId === 'liu_niche_8700').map(b => b.id)).toEqual(['hr_04', 'hr_07']);
    expect(beats.find(b => b.id === 'hr_06')?.elevationM).toBe(8882);
  });
});
