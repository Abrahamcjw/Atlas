// Read-only occurrence report for the pinned Demo. Mirrors demo-source-control
// and demo-reference-control without applying the preview or opening any URL.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {extractBaseline} from '../scripts/baseline-data.mjs';

const demo = new URL('../../great-game-demo/', import.meta.url);
const git = (...args) => execFileSync('git', ['--no-optional-locks', ...args],
  {cwd: demo, encoding: 'utf8'}).trim();
assert.equal(git('rev-parse', 'HEAD'), 'da6ba24448759bf9f3b32ead81dcb7c01a9dc9ac');
assert.equal(git('status', '--porcelain', '--', 'src', 'package.json', 'package-lock.json'), '');
const {inspectAndParseWorkbook} = await import(new URL('src/domain/xlsxImporter.ts', demo));
const {normalizeBaseline} = await import(new URL('src/domain/queryEngine.ts', demo));

function sample(name, expected) {
  const bytes = readFileSync(new URL('public/data/' + name, demo));
  assert.equal(createHash('sha256').update(bytes).digest('hex'), expected, name);
  return bytes;
}
function byUniqueId(items, count, key = 'id') {
  const result = new Map(items.map(row => [row[key], row]));
  assert.equal(items.length, count);
  assert.equal(result.size, count);
  return result;
}

export function demoFindings() {
  const source = extractBaseline(readFileSync(new URL('../site/index.html', import.meta.url), 'utf8'));
  const zh = JSON.parse(sample('baseline-zh.json', 'de76fc06061f1b2a9df43168680775672eea2d0be7e44c0d279745963c4a6084'));
  const routes = ['ROUTES', 'TRADE_ROUTES', 'CULTURE_ROUTES'];
  const markers = ['MARKERS', 'NONCOMBATANT_MARKERS', 'PERIODIZATION_MARKERS'];
  const keys = ['routes', 'tradeRoutes', 'cultureRoutes', 'markers', 'noncombatantMarkers',
    'periodizationMarkers', 'waypoints', 'boundaryGeoJSON'];
  [...routes, ...markers, 'WAYPOINTS', 'boundaryGeoJSON'].forEach((table, i) =>
    assert.deepEqual(zh[keys[i]], source[table].value, table));
  const name = 'great-game-baseline-plain.xlsx';
  const bytes = sample(name, 'a1795e9f4b8418a902e5c0dd4f0c92122e7c64968de020c7197e7e3b1d411034');
  const preview = inspectAndParseWorkbook(
    bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), name, zh.boundaryGeoJSON);
  assert.equal(preview.schemaMode, 'legacy-flat');
  const draft = preview.dataset;
  const results = [];
  function add(rule, {table, index, id}, field, before, after) {
    results.push({rule, table, index, id, field, before, after});
  }
  // Physical row in each flat sheet is not the ordinal in its original table.
  function locate(tables, sheetName) {
    const cells = preview.editableSheets.find(s => s.sheetName === sheetName).rows;
    const records = tables.flatMap(table => source[table].value.map((row, index) =>
      ({table, index, id: row.id, row})));
    assert.deepEqual(cells.map(c => [c.dataset, c.id, c.type]),
      records.map(r => [r.table, r.id, r.row.type]));
    return records.map((r, i) => ({...r, cell: cells[i]}));
  }
  const m = locate(markers, 'Markers'), r = locate(routes, 'Routes');
  const rawItems = normalizeBaseline(zh), items = normalizeBaseline(draft);
  assert.deepEqual(source.GLOBAL_EVENTS.value, zh.globalEvents);
  const events = rawItems.filter(x=>x.kind==='global_event');
  assert.equal(events.length,309);
  let positions=0;
  zh.globalEvents.forEach((event,index)=>{
    if (!event.locs?.length) return;
    assert.equal(events[index].point,undefined);
    positions += event.locs.length;
    add('D08',{table:'GLOBAL_EVENTS',index,id:''},'locs',event.locs.length+' 个位置','原型直接查询未带入位置');
  });
  assert.equal(positions,8);
  const blocked = new Set();
  for (const f of preview.gateFindings.filter(x => x.severity === 'BLOCK')) {
    assert.ok(f.sheetName === 'Markers' && f.colName === 'id' && f.ruleRef.includes('重复'));
    assert.equal(m[f.rowIndex].id, f.targetId);
    assert.ok(!blocked.has(f.rowIndex));
    blocked.add(f.rowIndex);
    add('D01', m[f.rowIndex], 'id', '原表有记录', '重复标识，拦截');
  }
  const admitted = m.filter((_, i) => !blocked.has(i));
  byUniqueId(admitted, 139);
  const parsed = byUniqueId([...draft.markers, ...draft.noncombatantMarkers, ...draft.periodizationMarkers], 139);
  for (const {cell, row} of m) {
    assert.deepEqual([cell.date_start, cell.date_end], [row.date_start, row.date_end]);
  }
  for (const rec of admitted) {
    const {date_start, date_end} = rec.row, output = parsed.get(rec.id);
    assert.equal(output.date_end, date_end);
    if (date_start !== output.date_start) {
      assert.match(date_start, /^\d{4}-\d{2}(-\d{2})?$/);
      assert.equal(output.date_start, date_start.slice(0, 4));
      add('D02', rec, 'date_start', date_start, output.date_start);
    }
  }
  function categories(records, kind, targets) {
    const raw = rawItems.filter(x => x.kind === kind);
    assert.deepEqual(raw.map(x => x.rawId), records.map(x => x.id));
    records.forEach((rec, i) => {
      if (kind === 'marker' && blocked.has(i)) return;
      const after = targets.get(rec.id).category;
      if (raw[i].category !== after) add('D03', rec, 'category', raw[i].category, after);
    });
  }
  byUniqueId(r, 187);
  const routeItems = byUniqueId(items.filter(x => x.kind === 'route'), 187, 'rawId');
  categories(r, 'route', routeItems);
  categories(m, 'marker', byUniqueId(items.filter(x => x.kind === 'marker'), 139, 'rawId'));

  const groups = Object.entries(source.WAYPOINTS.value);
  assert.equal(groups.flatMap(([, points]) => points).length, 509);
  assert.equal(Object.keys(draft.waypoints).length, 0);
  groups.forEach(([id, points], index) =>
    add('D04', {table: 'WAYPOINTS', index, id}, 'waypoints', points.length, '未带入'));
  assert.equal(draft.boundaryGeoJSON, zh.boundaryGeoJSON);
  draft.boundaryGeoJSON.features.forEach((feature, index) => {
    assert.equal(feature.id, undefined);
    add('D05', {table: 'boundaryGeoJSON', index, id: ''}, 'features', '原版边界', '调用方补入');
  });
  let urls = 0, same = 0;
  for (const rec of r) {
    const refs = rec.row.references ?? [], links = rec.row.ref_urls ?? [];
    const item = routeItems.get(rec.id);
    assert.ok(item.references.length >= refs.length);
    if (item.references.length > refs.length)
      add('D06', rec, 'references', refs.length, item.references.length);
    assert.deepEqual(item.refUrls, links.filter(Boolean));
    // Match ordered occurrences, never search by URL value. Display slots start at 1.
    let target = 0;
    for (const [slot, link] of links.entries()) {
      if (!link) continue;
      urls++;
      assert.equal(item.refUrls[target], link);
      if (refs[slot]?.trim() !== item.references[target]) {
        if (slot === target) same++;
        add('D07', rec, 'ref_urls[' + slot + ']', '第' + (slot + 1) + '位原配文',
          '第' + (target + 1) + '位' + (slot === target ? '同位配文变动' : '移位且配文变动'));
      }
      target++;
    }
  }
  assert.deepEqual([urls, same], [189, 9]);
  assert.equal(new Set(results.filter(x => x.rule === 'D07').map(x => x.id)).size, 32);
  assert.equal(results.filter(x => x.rule === 'D02' && x.before.length === 10).length, 82);
  assert.deepEqual(Object.fromEntries(Object.entries(Object.groupBy(results, x => x.rule))
    .map(([rule, rows]) => [rule, rows.length])),
    {D01: 5, D02: 99, D03: 3, D04: 117, D05: 22, D06: 73, D07: 46, D08: 3});
  return results;
}

if (import.meta.main) console.log('Demo findings:', demoFindings().length);
