// Q03-S07.02 / Q07.05 / Q04-S07.01. Read-only comparison against a pinned local Demo.
// Success reproduces known discrepancies. The workbook preview is never applied.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {extractBaseline} from '../scripts/baseline-data.mjs';

const demo = new URL('../../great-game-demo/',import.meta.url);
const git = (...args) => execFileSync('git',['--no-optional-locks',...args],{cwd:demo,encoding:'utf8'}).trim();
assert.equal(git('rev-parse','HEAD'),'da6ba24448759bf9f3b32ead81dcb7c01a9dc9ac');
assert.equal(git('status','--porcelain','--','src','package.json','package-lock.json'),'');
function sample(name,hash) {
  const bytes=readFileSync(new URL('public/data/'+name,demo));
  assert.equal(createHash('sha256').update(bytes).digest('hex'),hash,name);
  return bytes;
}
const {inspectAndParseWorkbook}=await import(new URL('src/domain/xlsxImporter.ts',demo));
const {normalizeBaseline,evaluateQuery}=await import(new URL('src/domain/queryEngine.ts',demo));
const source=extractBaseline(readFileSync(new URL('../site/index.html',import.meta.url),'utf8'));
const zh=JSON.parse(sample('baseline-zh.json','de76fc06061f1b2a9df43168680775672eea2d0be7e44c0d279745963c4a6084'));
const tables=['ROUTES','TRADE_ROUTES','CULTURE_ROUTES','MARKERS','NONCOMBATANT_MARKERS','PERIODIZATION_MARKERS'];
const keys=['routes','tradeRoutes','cultureRoutes','markers','noncombatantMarkers','periodizationMarkers'];
for (const [i,table] of tables.entries()) assert.deepEqual(zh[keys[i]],source[table].value,table);
const name='great-game-baseline-plain.xlsx';
const bytes=sample(name,'a1795e9f4b8418a902e5c0dd4f0c92122e7c64968de020c7197e7e3b1d411034');
const preview=inspectAndParseWorkbook(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),
  name,zh.boundaryGeoJSON);
assert.equal(preview.schemaMode,'legacy-flat');
const draft=preview.dataset;
const sheet = name => preview.editableSheets.find(x=>x.sheetName===name).rows;
const rawItems=normalizeBaseline(zh), previewItems=normalizeBaseline(draft);
assert.deepEqual([rawItems.length,previewItems.length],[640,635]);
const markers=data=>keys.slice(3).flatMap(k=>data[k]);
const original=markers(zh), cells=sheet('Markers'), parsed=markers(draft);
assert.deepEqual([original.length,cells.length,parsed.length],[144,144,139]);
const dates=rows=>rows.map(r=>[r.id,r.date_start,r.date_end]);
assert.deepEqual(dates(cells),dates(original));
// Use sheet positions and the actual block list, never silently drop duplicate IDs.
const blocked=preview.gateFindings.filter(f=>f.severity==='BLOCK');
assert.equal(blocked.length,5);
assert.ok(blocked.every(f=>f.sheetName==='Markers' && f.colName==='id' &&
  f.ruleRef.includes('重复') && f.targetId===cells[f.rowIndex].id));
const admitted=original.filter((_,i)=>!blocked.some(f=>f.rowIndex===i));
const mapped=new Map(parsed.map(row=>[row.id,row]));
assert.equal(mapped.size,139);
const precision={day:0,month:0,unchanged:0};
for(const row of admitted){
  const output=mapped.get(row.id);
  assert.equal(output.date_end,row.date_end,row.id);
  if(output.date_start===row.date_start) precision.unchanged++;
  else {
    assert.match(row.date_start,/^\d{4}-\d{2}(-\d{2})?$/);
    assert.equal(output.date_start,row.date_start.slice(0,4));
    precision[row.date_start.length===10?'day':'month']++;
  }
}
assert.deepEqual(precision,{day:82,month:17,unchanged:40});
const unique=original.filter(row=>original.filter(r=>r.id===row.id).length===1);
assert.deepEqual([unique.length,unique.filter(row=>row.date_start!==mapped.get(row.id).date_start).length],[135,95]);
const treaty='period_anglo_russian_1907';
assert.deepEqual(dates(cells.filter(r=>r.id===treaty)),[[treaty,'1907-08-31','1907-08-31']]);
assert.deepEqual(dates([mapped.get(treaty)]),[[treaty,'1907','1907-08-31']]);
console.log('Markers: 144 originals match workbook dates, 5 duplicate rows blocked. Of 139 previews, 82 day and 17 month starts become years. Ends retained.');

function query(items,year,category,boundaries=true) {
  return evaluateQuery(items,{yearMin:year,yearMax:year,activePeriodId:null,selectedActorGroups:[],
    selectedCategories:[category],searchText:'',searchScope:'filtered',includeUnknownTime:false},
    {[category]:true,boundaries}).queriedItems.map(x=>x.rawId);
}
// A bibliographical year in this occurrence must not extend the event's date.
for(const items of [rawItems,previewItems]){
  const event=items.find(x=>x.rawId===treaty);
  assert.ok(event.references.some(text=>text.includes('傅正 2024')));
  assert.ok(query(items,1907,event.category).includes(treaty));
  assert.ok(!query(items,2024,event.category).includes(treaty));
}
// Original table and type can disagree. Exercise the effect in the real category filter.
const moves=[
  ['ottoman_caliphal_response','ROUTES','route_military','route_culture',1868],
  ['transcaspian_railway_1898','ROUTES','route_military','route_trade',1885],
  ['conolly_first_use_mk','MARKERS','marker_key','marker_periodization',1834],
];
for(const [id,table,from,to,year] of moves){
  const cell=sheet(table==='ROUTES'?'Routes':'Markers').find(row=>row.id===id);
  assert.equal(cell.dataset,table);
  assert.equal(cell.type,source[table].value.find(r=>r.id===id).type);
  assert.ok(query(rawItems,year,from).includes(id));
  assert.ok(!query(previewItems,year,from).includes(id));
  assert.ok(query(previewItems,year,to).includes(id));
}
console.log('Preview reclassified two routes and one marker. 1907 convention matches 1907, not the reference year 2024.');

// Missing array and an explicit null both flatten to an empty workbook cell.
const nushki=original.find(r=>r.id==='nushki'), tehran=original.find(r=>r.id==='tehran_gardane_1807');
assert.ok(!Object.hasOwn(nushki,'ref_urls'));
assert.deepEqual(tehran.ref_urls,[null]);
for(const {id} of [nushki,tehran]){
  assert.equal(cells.find(r=>r.id===id).ref_urls,'');
  assert.deepEqual(mapped.get(id).ref_urls,[]);
}
assert.deepEqual(zh.boundaryGeoJSON,source.boundaryGeoJSON.value);
assert.equal(draft.boundaryGeoJSON,zh.boundaryGeoJSON); // passed in by the caller
const features=draft.boundaryGeoJSON.features;
const links=features.map(f=>f.properties.desc.match(/https?:\/\//gi)??[]);
assert.deepEqual([features.length,links.filter(row=>row.length).length,links.flat().length],[22,11,27]);
assert.deepEqual(query(previewItems,1907,'marker_periodization',true),query(previewItems,1907,'marker_periodization',false));
assert.deepEqual(zh.waypoints,source.WAYPOINTS.value);
assert.equal(Object.keys(draft.waypoints).length,0);
const counts=['','TW_','EN_','RU_'].map(prefix=>{
  const rows=tables.flatMap(table=>source[prefix+table].value);
  const points=Object.values(source[prefix+'WAYPOINTS'].value).flat();
  const urls=rows.flatMap(row=>row.figure_urls??[]).filter(x=>/^https?:\/\//i.test(x));
  return [rows.length,points.length,urls.length];
});
assert.deepEqual(counts,[[331,509,199],[331,509,199],[331,509,199],[30,57,15]]);
assert.equal(keys.flatMap(k=>zh[k]).filter(r=>r.figure_urls?.some(x=>/^https?:\/\//i.test(x))).length,122);
assert.ok([...rawItems,...previewItems].every(x=>!Object.hasOwn(x,'figure_urls')&&!Object.hasOwn(x,'figureUrls')));
assert.ok(![...sheet('Routes'),...cells].some(r=>Object.hasOwn(r,'figure_urls')));
console.log('Source only, [records,waypoints,figure HTTP(S) slots] zh/tw/en/ru:',counts);
console.log('Demo zh only: 509 waypoints absent in flat preview. Figure URL fields absent in normalized items. 22 fallback boundaries include 27 URL occurrences in 11 descriptions.');
console.log('No draft written. No UI, publication, permissions, network requests or external destinations tested.');
