// Reproduce observed defects in a pinned local prototype. Workbooks stay in memory.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createRequire} from 'node:module';

const root = new URL('../../great-game-demo/', import.meta.url);
const git = (...args) => execFileSync('git', ['--no-optional-locks', ...args],
  {cwd: root, encoding: 'utf8'}).trim();
assert.equal(git('rev-parse', 'HEAD'), 'da6ba24448759bf9f3b32ead81dcb7c01a9dc9ac');
assert.equal(git('status', '--porcelain', '--', 'src', 'package.json', 'package-lock.json'), '');
const xlsx = createRequire(new URL('package.json', root))('xlsx-js-style');
const {inspectAndParseWorkbook, applyColumnDispositions, exportAnnotatedWorkbookBytes, FEEDBACK_COL_NAME} =
  await import(new URL('src/domain/xlsxImporter.ts', root));
const {normalizeBaseline, evaluateQuery} = await import(new URL('src/domain/queryEngine.ts', root));
const sample = (path, sha) => {
  const bytes = readFileSync(new URL(path, root));
  assert.equal(createHash('sha256').update(bytes).digest('hex'), sha);
  return xlsx.read(bytes);
};
const local = sample('public/data/great-game-baseline-plain.xlsx',
  'a1795e9f4b8418a902e5c0dd4f0c92122e7c64968de020c7197e7e3b1d411034');
const foreign = sample('discovery/external-samples/palladio_sample_People_Places.xlsx',
  '43ad9217870929962de4452b6a4dca0669800a8ba5c4c67ff420073705f3bf4f');
const inspect = bytes => inspectAndParseWorkbook(bytes, 'probe.xlsx', {type:'FeatureCollection', features:[]});
const query = {yearMin:0, yearMax:9999, activePeriodId:null, selectedActorGroups:[],
  selectedCategories:[], searchText:'', searchScope:'filtered', includeUnknownTime:true};
const layers = {marker_key:true, marker_noncombatant:true, marker_periodization:true};
const ids = ['mechetnoye', 'st_petersburg_1907_mk', 'nc_cossack_deaths', 'period_anglo_russian_1907'];
const read = sheet => xlsx.utils.sheet_to_json(sheet, {defval:''});
let onlyMarkers;
for (const sheets of [['People','Places'], ['Markers'], ['Markers','People','Places'], ['Places','People','Markers']]) {
  const wb = xlsx.utils.book_new();
  for (const name of sheets) xlsx.utils.book_append_sheet(wb, local.Sheets[name] ?? foreign.Sheets[name], name);
  const p = inspect(xlsx.write(wb, {type:'array', bookType:'xlsx'}));
  const items = normalizeBaseline(applyColumnDispositions(p.dataset, {}));
  assert.deepEqual(items, normalizeBaseline(p.dataset));
  const {queriedItems, mapVisibleItems} = evaluateQuery(items, query, layers);
  const hasMarkers = sheets.includes('Markers');
  if (sheets.length === 1) onlyMarkers = items;
  assert.deepEqual(items, hasMarkers ? onlyMarkers : []);
  assert.deepEqual([p.totalRows, p.blockCount, queriedItems.length, mapVisibleItems.length,
    mapVisibleItems.filter(i=>i.point.every(Number.isFinite)).length],
    hasMarkers ? [sheets.length===1 ? 144 : 286, 5,139,139,135] : [142,0,0,0,0]);
  const output = exportAnnotatedWorkbookBytes(p);
  const out = xlsx.read(output);
  assert.deepEqual(out.SheetNames, sheets);
  const rerun = inspect(output.buffer.slice(output.byteOffset,output.byteOffset+output.byteLength));
  assert.deepEqual(rerun.editableSheets, p.editableSheets);
  assert.deepEqual(rerun.sheets.map(s=>s.detectedRole),p.sheets.map(s=>s.detectedRole));
  assert.deepEqual(normalizeBaseline(rerun.dataset), items);
  for (const name of sheets) {
    const raw = read(wb.Sheets[name]), annotated = read(out.Sheets[name]);
    assert.deepEqual(annotated.map(({[FEEDBACK_COL_NAME]:feedback,...rest})=>rest), raw);
    if (name !== 'Markers') {
      assert.equal(p.sheets.find(s=>s.sheetName===name).detectedRole, 'unknown');
      assert.equal(raw.length, name === 'People' ? 73 : 69);
      assert.ok(annotated.every(r=>r[FEEDBACK_COL_NAME] === ''));
      assert.ok(!p.gateFindings.some(f=>f.sheetName===name));
    } else {
      assert.deepEqual(annotated.filter(r=>r[FEEDBACK_COL_NAME].includes('经纬度顺序疑倒置')).map(r=>r.id), ids);
      assert.deepEqual(mapVisibleItems.filter(i=>!i.point.every(Number.isFinite)).map(i=>i.rawId), ids);
      // Simulated transport only, never a claim that the prototype has a JSON exporter.
      const roundtrip = value => JSON.parse(JSON.stringify(value));
      const before = evaluateQuery(normalizeBaseline(roundtrip(p.dataset)),query,layers);
      const after = evaluateQuery(roundtrip(items),query,layers);
      assert.equal(before.queriedItems.length,139);
      assert.deepEqual(before.mapVisibleItems.map(i=>i.uid),
        mapVisibleItems.filter(i=>!ids.includes(i.rawId)).map(i=>i.uid));
      assert.equal(after.mapVisibleItems.length,139);
      assert.deepEqual(after.mapVisibleItems.filter(i=>ids.includes(i.rawId)).map(i=>i.point),
        ids.map(()=>[null,null]));
      for (const id of ids) {
        const marker = items.find(i=>i.rawId===id);
        assert.ok(marker.point.every(Number.isNaN));
        const seek = {...query, searchText:marker.name};
        assert.ok(evaluateQuery(items, seek, layers).mapVisibleItems.includes(marker));
        const hidden = evaluateQuery(items, seek, {...layers, [marker.category]:false});
        assert.ok(hidden.queriedItems.includes(marker));
        assert.ok(!hidden.mapVisibleItems.includes(marker));
      }
    }
  }
  console.log(sheets.join('+'),p.totalRows,p.blockCount,queriedItems.length,mapVisibleItems.length,
    mapVisibleItems.filter(i=>i.point.every(Number.isFinite)).length);
}
