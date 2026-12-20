// Q10-S01 / Q03. Read-only Demo control. Reproduce a discrepancy, never apply a preview.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {extractBaseline} from '../scripts/baseline-data.mjs';
import {compareSources} from './quality-compare.mjs';

const demo = new URL('../../great-game-demo/', import.meta.url);
const git = (...args) => execFileSync('git', ['--no-optional-locks', ...args], {cwd:demo, encoding:'utf8'}).trim();
assert.equal(git('rev-parse','HEAD'), 'da6ba24448759bf9f3b32ead81dcb7c01a9dc9ac');
assert.equal(git('status','--porcelain','--','src','package.json','package-lock.json'), '');
const XLSX = createRequire(new URL('package.json',demo))('xlsx-js-style');
const {inspectAndParseWorkbook} = await import(new URL('src/domain/xlsxImporter.ts',demo));
const {normalizeBaseline,evaluateQuery} = await import(new URL('src/domain/queryEngine.ts',demo));
const file = 'great-game-baseline-plain.xlsx';
const input = readFileSync(new URL('public/data/'+file,demo));
assert.equal(createHash('sha256').update(input).digest('hex'),
  'a1795e9f4b8418a902e5c0dd4f0c92122e7c64968de020c7197e7e3b1d411034');
const source = extractBaseline(readFileSync(new URL('../site/index.html',import.meta.url),'utf8'));
const id = 'kalat_ghilzai_mk';
const original = source.MARKERS.value.find(x => x.id === id);
assert.deepEqual([original.date_start,original.date_end],['1841-11','1842-05-26']);

function preview(mode) {
  const book = XLSX.read(input);
  const rows = XLSX.utils.sheet_to_json(book.Sheets.Markers,{header:1,defval:''});
  const end = rows[0].indexOf('date_end');
  const matches = rows.filter(r => r[rows[0].indexOf('id')] === id);
  assert.equal(matches.length,1);
  const [row] = matches;
  assert.deepEqual([row[rows[0].indexOf('date_start')],row[end]],[original.date_start,original.date_end]);
  if (mode === 'blank') row[end] = '';
  if (mode === 'omitted') for (const r of rows) r.splice(end,1);
  // Identical sheet reconstruction for the unchanged control and both probes.
  book.Sheets.Markers = XLSX.utils.aoa_to_sheet(rows);
  const bytes = XLSX.write(book,{type:'array',bookType:'xlsx'});
  const p = inspectAndParseWorkbook(bytes,file,source.boundaryGeoJSON.value);
  assert.equal(p.schemaMode,'legacy-flat');
  const cell = p.editableSheets.find(s=>s.sheetName==='Markers').rows.find(r=>r.id===id);
  assert.equal(Object.hasOwn(cell,'date_end'),mode!=='omitted');
  assert.equal(cell.date_end,mode==='omitted' ? undefined : mode==='blank' ? '' : original.date_end);
  const markers = normalizeBaseline(p.dataset).filter(x=>x.kind==='marker');
  assert.equal(markers.length,139);
  assert.equal(new Set(markers.map(x=>x.rawId)).size,139);
  const record = p.dataset.markers.find(m=>m.id===id);
  assert.equal(record.date_start,'1841');
  assert.equal(record.date_end,mode==='intact' ? original.date_end : null);
  const item = markers.find(x=>x.rawId===id);
  assert.equal(item.yearEnd,mode==='intact'?1842:1841);
  const hits = year => evaluateQuery(markers,{yearMin:year,yearMax:year,activePeriodId:null,
    selectedCategories:[],selectedActorGroups:[],includeUnknownTime:false,searchText:'',
    searchScope:'filtered'},{}).queriedItems.map(x=>x.rawId);
  assert.ok(hits(1841).includes(id));
  assert.equal(hits(1842).includes(id),mode==='intact');
  return {markers,hits};
}
const control = preview('intact');
for (const mode of ['blank','omitted']) {
  const probe = preview(mode);
  assert.deepEqual(probe.markers.map(x=>x.uid),control.markers.map(x=>x.uid));
  const changed = control.markers.filter((x,i)=>x.yearEnd!==probe.markers[i].yearEnd);
  const projectRows = result => result.markers.map((x,i)=>({
    at:['great-game','da6ba24-control','zh','Markers',i],
    fields:{uid:x.uid,yearStart:x.yearStart,yearEnd:x.yearEnd}
  }));
  // This pair of experiments keeps the 139 admitted UIDs in identical order (asserted above).
  const differences = compareSources(projectRows(control),projectRows(probe));
  assert.ok(differences.every(x=>x.kind==='changed' && x.field==='yearEnd'));
  assert.equal(differences.length,changed.length);
  const before = control.hits(1842), after = probe.hits(1842);
  const missing = before.filter(x=>!after.includes(x));
  assert.equal(changed.length,mode==='blank'?1:34);
  assert.deepEqual(missing, mode==='blank'?[id]:[
    'jalalabad_siege_mk',id,'opium_war_parallel_1839','nc_kabul_cantonment','nc_sepoy_camp_followers'
  ]);
  assert.deepEqual(after,before.filter(x=>!missing.includes(x)));
  console.log(mode,{changedEndYears:changed.length,missing1842:missing});
}
