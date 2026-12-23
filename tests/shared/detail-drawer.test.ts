import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
// @ts-expect-error baseline-data.mjs is a plain JS module retained for baseline extraction
import { extractBaseline } from '../../scripts/baseline-data.mjs';
import { adaptBaselineFullBundle, type RawBaselineDatasets } from '../../shared/baseline-adapter.js';
import type { HistoricalMapArchive, HistoricalRecord } from '../../shared/types.js';
import { DetailDrawer } from '../../src/components/DetailDrawer.js';

const data = extractBaseline(readFileSync(new URL('../../site/index.html', import.meta.url), 'utf8')) as RawBaselineDatasets;
const bundle = adaptBaselineFullBundle(data, 'zh', 'b67eb22');
const boundaries = bundle.records.filter(r => r.kind === 'boundary');

function render(record: HistoricalRecord, linkedMapArchive: HistoricalMapArchive | null = null) {
  return renderToStaticMarkup(createElement(DetailDrawer, { record, linkedMapArchive, waypoints: [], onClose() {} }))
    .replaceAll('<br/>', '<br>').replaceAll('&#x27;', "'").replaceAll('&quot;', '"').replaceAll('&amp;', '&');
}

it('详情保留全部边界说明、原链接和四种语言的地图检索指南', () => {
  expect(boundaries).toHaveLength(22);
  for (const record of boundaries) {
    const expected = record.connectionText.replace(/<a href='([^']+)'[^>]*>/g, '<a href="$1" target="_blank" rel="noopener">');
    expect(render(record)).toContain(expected);
  }
  const route = bundle.records.find(r => r.kind === 'route');
  if (!route) throw new Error('缺少路线样本');
  for (const language of ['zh', 'tw', 'en', 'ru'] as const) {
    const { records, mapArchives } = adaptBaselineFullBundle(data, language, 'b67eb22');
    // 四种语言共用同一组边界说明。
    expect(records.filter(r => r.kind === 'boundary').map(r => r.connectionText))
      .toEqual(boundaries.map(r => r.connectionText));
    expect(mapArchives).toHaveLength(29);
    const guides = mapArchives.filter(m => m.searchGuideHtml);
    expect(guides).toHaveLength(27);
    for (const archive of guides) expect(render(route, archive)).toContain(archive.searchGuideHtml);
  }
});

it('两处详情均将未支持的标签与链接按文本显示', () => {
  const record = boundaries[0];
  const archive = bundle.mapArchives[0];
  if (!record || !archive) throw new Error('缺少详情样本');
  const text = "<em>原文</em><a href='data:text/plain,example' target='_blank'>来源</a>";
  const output = render({ ...record, connectionText: text }, { ...archive, searchGuideHtml: text });
  expect(output.match(/&lt;em&gt;原文&lt;\/em&gt;&lt;a href='data:text\/plain,example'/g)).toHaveLength(2);
  expect(output).not.toContain('<a href="data:');
});
