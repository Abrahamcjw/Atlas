import { expect, it } from 'vitest';
import { evidence } from '../src/evidence';
import { INITIAL_TIMELINE_BEATS as all } from '../src/data/everestEntities';
import { peopleFor, projectBeats, reprojectWindow, within } from '../src/reading';

it('读者从地图进入与从事件进入均按所选时段和草稿查人', () => {
  const event = all.find(b => b.id === 'hr_03')!;
  const names = (source: typeof event | null) =>
    peopleFor(source, event.nodeId, [event]).map(p => p.name).sort();
  expect(names(null)).toEqual(names(event));
  expect(names(null)).toHaveLength(4);
  const draft = {...event, personIds: ['liu_lianman']};
  expect(peopleFor(null, event.nodeId, [draft]).map(p => p.id)).toEqual(['liu_lianman']);
  expect(peopleFor(null, event.nodeId, [])).toEqual([]);
  const day = all.find(b => b.id === 'day_0525')!;
  expect(peopleFor(null, 'summit_everest', [day]).map(p => p.id)).not.toContain('liu_lianman');
});

it('切换间距时保留单点、空选和跨日区间', () => {
  for (const phase of ['acclimatization','summit_daily','summit_hourly']) {
    const a = all.filter(b => b.phase === phase);
    const b = projectBeats(a, true);
    for (let start = 0; start <= 100; start += 1) {
      for (const end of [start, Math.min(100, start+6), 100]) {
        const r = [start,end] as const;
        const next = reprojectWindow(a,b,r);
        expect(a.filter(t => within(t,r)).map(t => t.id)).toEqual(b.filter(t => within(t,next)).map(t => t.id));
      }
    }
  }
});

it('24 条基线均定位至核验稿，草稿新增不借用原出处', () => {
  for (const b of all) {
    const rows = evidence(b.id);
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.every(r => r.fields.length >= 3)).toBe(true);
  }
  expect(evidence('hr_08').flatMap(r=>r.fields).join(' ')).toContain('18:00／21:00');
  expect(evidence('day_0518')[0].fields[0]).toBe('5月18日');
  expect(evidence('custom_1')).toEqual([]);
});
