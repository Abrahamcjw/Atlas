// Diagnostic control for great-game-demo da6ba24. No browser, edits or historical adjudication.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {extractBaseline} from '../scripts/baseline-data.mjs';
import {normalizeBaseline,evaluateQuery} from '../../great-game-demo/src/domain/queryEngine.ts';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const source=extractBaseline(read('../site/index.html'));
const data=JSON.parse(read('../../great-game-demo/public/data/baseline-zh.json'));
const tables={routes:'ROUTES',tradeRoutes:'TRADE_ROUTES',cultureRoutes:'CULTURE_ROUTES'};
for(const [key,table] of Object.entries(tables))assert.deepEqual(data[key],source[table].value,table);
const raw=Object.values(tables).flatMap(table=>source[table].value);
const routes=normalizeBaseline(data).filter(item=>item.kind==='route');
assert.deepEqual(routes.map(r=>r.rawId),raw.map(r=>r.id));
assert.equal(new Set(routes.map(r=>r.rawId)).size,187);
const route=id=>routes.find(r=>r.rawId===id);

// Query one real row to isolate scope counts. 1926 exceeds the Demo slider maximum.
const b=route('basmachi_1918');
const original=raw.find(r=>r.id===b.rawId);
assert.deepEqual([original.year_start,original.year_end,b.yearStart,b.yearEnd],[1918,1921,1918,1921]);
assert.match(b.name,/1918–1926/);
assert.ok(b.events.some(text=>text.includes('1926')));
assert.deepEqual([b.references.length,b.refUrls.filter(Boolean).length],[5,1]);
assert.ok(b.references.some(text=>text.includes('Sonyel')));
function counts(year,searchText,searchScope,item=b){
  const result=evaluateQuery([item],{yearMin:year,yearMax:year,activePeriodId:null,
    selectedActorGroups:[],selectedCategories:[],includeUnknownTime:false,searchText,searchScope},
    {[b.category]:true});
  return [result.queriedItems.length,result.outsideScopeSearchCount,result.mapVisibleItems.length];
}
for(const scope of ['filtered','global']){
  assert.deepEqual(counts(1921,'',scope),[1,0,1]);
  assert.deepEqual(counts(1921,'1926',scope),[1,0,1]);
  assert.deepEqual(counts(1921,'Sonyel',scope),[0,0,0]);
  assert.deepEqual(counts(1926,'',scope),[0,0,0]);
  assert.deepEqual(counts(1926,'1926',scope),scope==='filtered'?[0,1,0]:[1,1,1]);
}
// Isolate the title: 1926 occurs in the narrative as well as the two names.
const titleOnly={...b,nameEn:'',events:[],figures:[],summary:'',references:[]};
const narrativeOnly={...titleOnly,name:'',events:b.events};
assert.deepEqual(counts(1921,'1926','filtered',narrativeOnly),[1,0,1]);
assert.deepEqual(counts(1921,'1926','filtered',titleOnly),[1,0,1]);
assert.deepEqual(counts(1921,'1926','filtered',{...titleOnly,name:''}),[0,0,0]);
assert.deepEqual(counts(1926,'1926','filtered',titleOnly),[0,1,0]);
assert.deepEqual(counts(1926,'1926','global',titleOnly),[1,1,1]);
console.log('Basmachi: 1921 includes text 1926, misses Sonyel. Query year 1926: filtered/global hits 0/1, outside 1/1, map candidates 0/1.');

for(const [table,id,type,category,style] of [
  ['ROUTES','ottoman_caliphal_response','cultural','route_military','solid'],
  ['ROUTES','transcaspian_railway_1898','trade','route_military','solid'],
  ['TRADE_ROUTES','berlin_baghdad_railway','planned_uncompleted','route_trade','dashed']
]){
  assert.equal(source[table].value.find(r=>r.id===id).type,type);
  assert.deepEqual([route(id).category,route(id).lineStyle],[category,style]);
}
console.log('Source table determines Demo category. Two ROUTES types cultural/trade remain route_military. Planned Berlin-Baghdad is dashed route_trade.');

const before=raw.flatMap(r=>r.references??[]);
const after=routes.flatMap(r=>r.references);
assert.deepEqual([raw.length,before.length,new Set(before).size,after.length,new Set(after).size],
  [187,925,486,925,485]);
assert.deepEqual(after,before.map(s=>s.trim()));
assert.equal(before.filter((s,i)=>s!==after[i]).length,1);
const paine='Paine, S.C.M. Imperial Rivals: China, Russia, and Their Disputed Frontier. 1996.';
for(const [id,prefix] of [['treaty_kulja_1851',' '],['russian_ili_1871','']]){
  const index=raw.find(r=>r.id===id).references.indexOf(prefix+paine);
  assert.ok(index>=0);
  assert.equal(route(id).references[index],paine);
}
console.log('187 routes, 925 reference occurrences. Distinct strings 486 to 485 after trimming Paine. No work count inferred.');
