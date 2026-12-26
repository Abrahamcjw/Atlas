import { describe, expect, it } from 'vitest';
import { CORE_SOURCES, EVEREST_1960_NODES, TIMELINE_ENTRIES } from '../src/data/everest1960';

// 核验表 §3.3 约束资料关联。界面表现和历史定位另行复核。
describe('C01.AC.journey · 会合与返营的证据', () => {
  const meeting = TIMELINE_ENTRIES.find(event => event.id === 'hr_07');
  const camp = TIMELINE_ENTRIES.find(event => event.id === 'hr_08');

  it('天亮后的会合没有精确坐标，不能指向八号营地', () => {
    expect(meeting?.linkedNodeId).toBe('liu_niche_8700');
    const place = EVEREST_1960_NODES.find(node => node.id === meeting?.linkedNodeId);
    expect(place?.coordinates).toBeNull();
    expect(camp?.linkedNodeId).toBe('c8_8500');
  });

  it('返营的两种说法各自保留可查的文献', () => {
    expect(camp?.primaryText).toContain('18:00');
    expect(camp?.primarySources).toEqual(expect.arrayContaining(['郭60', '史61']));
    const later = camp?.variants?.find(v => v.text.includes('21:00'));
    expect(later?.sources).toEqual(expect.arrayContaining(['屈00', '李王04', '北凌19']));
    const known = new Set(CORE_SOURCES.map(s => s.abbr));
    for (const source of [...(camp?.primarySources ?? []), ...(later?.sources ?? [])]) {
      expect(known.has(source), source).toBe(true);
    }
    expect(camp?.primarySources).not.toContain('屈00');
    expect(later?.sources).not.toContain('郭60');
  });
});
