import { describe, expect, it } from 'vitest';
import { nodeIds, personIds, validDraft } from '../scripts/validate.mjs';
import { CORE_SOURCES, EVEREST_1960_NODES, TIMELINE_ENTRIES } from '../src/data/everest1960';
import { EVEREST_MEDIA, EVEREST_PEOPLE, INITIAL_TIMELINE_BEATS as beats } from '../src/data/everestEntities';

function event(id: string) {
  const result = beats.find((beat) => beat.id === id);
  if (!result) throw new Error(`阅读时间轴遗漏 ${id}`);
  return result;
}

describe('Case-01 · 阅读时间轴与核验稿', () => {
  it('供界面和编辑器使用的记录保留各层原文、异说及出处', () => {
    expect(beats.map((b) => b.id)).toEqual(TIMELINE_ENTRIES.map((e) => e.id));
    for (const entry of TIMELINE_ENTRIES) {
      expect(event(entry.id)).toMatchObject({
        phase: entry.phase, timeLabel: entry.timeLabel, title: entry.title,
        summary: entry.primaryText, sources: entry.primarySources, variants: entry.variants ?? [],
        hasDispute: Boolean(entry.variants?.length),
      });
    }
    for (const [phase, length] of Object.entries({
      acclimatization: 4, summit_daily: 12, summit_hourly: 8,
    })) {
      const rows = beats.filter((b) => b.phase === phase);
      expect(rows).toHaveLength(length);
      rows.forEach((row, index) => {
        expect(row.date).toMatch(/^1960-0[345]-\d\d$/);
        expect(row.nonlinearX).toBeGreaterThan(index ? rows[index - 1].nonlinearX : 0);
        expect(row.nonlinearX).toBeLessThan(100);
        if (index) expect(row.date >= rows[index - 1].date).toBe(true);
      });
    }
    expect(event('acc_3').date).toBe('1960-04-25');
    expect(event('day_0526_28').date).toBe('1960-05-26');
    expect(event('hr_06').date).toBe('1960-05-25');
  });

  it('逐日营地与核验稿 §2.2 一致，报告时刻独立于抵达时刻', () => {
    expect(['0517', '0518', '0519', '0521', '0522', '0523'].map((day) => {
      const { nodeId, elevationM } = event(`day_${day}`);
      return [nodeId, elevationM];
    })).toEqual([
      ['c3_6400', 6400], ['c4_north_col', 7007], ['camp_7400', 7400],
      ['camp_7600', 7600], ['camp_8100', 8100], ['c8_8500', 8500],
    ]);
    expect(event('day_0518').summary).toContain('非到达时刻');
    expect(event('day_0518').routeNodeIds).toEqual(['c3_6400', 'c4_north_col']);
  });

  it('5 月 20、29 日保留缺项，不关联营地、海拔、路线或人物', () => {
    const missing = beats.filter((b) => b.precision === 'missing');
    expect(missing.map((b) => b.date)).toEqual(['1960-05-20', '1960-05-29']);
    for (const row of missing) {
      expect(row).toMatchObject({ nodeId: null, elevationM: null, routeNodeIds: [], personIds: [] });
      expect(row.missingNote).toBeTruthy();
    }
  });

  it('同一地点的早期侦察、突击、会合有不同的人物和方向', () => {
    const summit = ['wang_fuzhou', 'qu_yinhua', 'gonpo'];
    const four = [...summit, 'liu_lianman'];
    expect(event('acc_3').personIds).toEqual(expect.arrayContaining(['shi_zhanchun', 'wang_fengtong']));
    expect(new Set(event('hr_02').personIds)).toEqual(new Set([...four, 'xu_jing']));
    expect(new Set(event('hr_03').personIds)).toEqual(new Set(four));
    expect(event('hr_04').nodeId).toBe('liu_niche_8700');
    expect(event('hr_04').precision).toBe('approximate');
    expect(new Set(event('hr_05').personIds)).toEqual(new Set(summit));
    expect(new Set(event('hr_06').personIds)).toEqual(new Set(summit));
    expect(event('hr_06')).toMatchObject({ elevationM: 8882, stage: 'summit' });
    expect(event('hr_07')).toMatchObject({ nodeId: 'liu_niche_8700', stage: 'descent' });
    expect(new Set(event('hr_07').personIds)).toEqual(new Set(four));
    expect(event('hr_08')).toMatchObject({ nodeId: 'c8_8500', stage: 'descent' });
    expect(event('hr_08').summary).toContain('18:00');
    expect(event('hr_08').variants[0].text).toContain('21:00');
    expect(event('hr_08').variants[0].sources).toContain('屈00');
    expect(event('day_0526_28').routeNodeIds).toEqual(['c8_8500', 'c4_north_col', 'c3_6400']);
  });

  it('全部人物、行程与焦点都能回查，图上高程使用历史口径', () => {
    const nodes = new Map(EVEREST_1960_NODES.map((n) => [n.id, n]));
    const people = new Set(EVEREST_PEOPLE.map((p) => p.id));
    expect(new Set(nodeIds)).toEqual(new Set(nodes.keys()));
    expect(new Set(personIds)).toEqual(people);
    expect(validDraft(JSON.parse(JSON.stringify(beats)))).toBe(true);
    for (const row of beats) {
      for (const id of row.personIds) expect(people.has(id)).toBe(true);
      for (const id of row.routeNodeIds ?? []) expect(nodes.has(id)).toBe(true);
      if (row.precision === 'missing') continue;
      const focus = nodes.get(row.nodeId ?? '');
      expect(focus).toBeDefined();
      expect(row.elevationM).toBe(focus?.histElevationNumM);
    }
  });
});

it('各条原稿及异说能查到对应文献，同一作品分页不重复登记', () => {
  const catalog = new Map(CORE_SOURCES.map(s => [s.abbr, s]));
  expect(catalog.size).toBe(CORE_SOURCES.length);
  const refs = [
    ...beats.flatMap(b => [...b.sources, ...b.variants.flatMap(v => v.sources)]),
    ...EVEREST_1960_NODES.flatMap(n => [...n.primary1960.sources, ...n.variants.flatMap(v => v.sources)]),
    ...EVEREST_PEOPLE.flatMap(p => p.sources),
  ];
  expect([...new Set(refs)].filter(k => k !== '缺项' && !catalog.has(k))).toEqual([]);
  expect(catalog.get('人日0528')?.url).toMatch(/1960\/05\/28$/);
  expect(catalog.get('北凌19')?.related?.some(link => link.url.endsWith('_5.htm'))).toBe(true);
  expect(catalog.get('李王04')?.related?.some(link => link.url.endsWith('220007192.shtml'))).toBe(true);
});

it('对照影像只保留旧图关联，不声称核验过拍摄机位', () => {
  for (const photo of EVEREST_MEDIA) {
    expect(photo.locationCertainty).toBe('associated_area');
    expect(photo).not.toHaveProperty('coordinates');
    expect(photo.legacyCoordinates).toHaveLength(2);
  }
});
