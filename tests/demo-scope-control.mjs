// Diagnostic control for great-game-demo da6ba24. Known gaps are expected here.
// No browser or geographic accuracy assertions. No files are written.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {extractBaseline} from '../scripts/baseline-data.mjs';
import {normalizeBaseline,evaluateQuery} from '../../great-game-demo/src/domain/queryEngine.ts';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const source=extractBaseline(read('../site/index.html'));
const data=JSON.parse(read('../../great-game-demo/public/data/baseline-zh.json'));
const tables={
  routes:'ROUTES',tradeRoutes:'TRADE_ROUTES',cultureRoutes:'CULTURE_ROUTES',
  markers:'MARKERS',noncombatantMarkers:'NONCOMBATANT_MARKERS',
  periodizationMarkers:'PERIODIZATION_MARKERS',globalEvents:'GLOBAL_EVENTS',
  boundaryGeoJSON:'boundaryGeoJSON',waypoints:'WAYPOINTS',syncPairs:'syncPairs',
  periods:'PERIODS',periodOverviews:'PERIOD_OVERVIEWS'
};
for(const [name,raw] of Object.entries(tables))assert.deepEqual(data[name],source[raw].value,name);
const items=normalizeBaseline(data);
const layers=Object.fromEntries(items.map(i=>[i.category,true]));
function run(rows,yearMin=1700,yearMax=1921,includeUnknownTime=false){
  return evaluateQuery(rows,{yearMin,yearMax,includeUnknownTime,selectedActorGroups:[],
    selectedCategories:[],searchText:'',searchScope:'filtered',activePeriodId:null},layers);
}
const routes=items.filter(i=>i.kind==='route');
const markers=items.filter(i=>i.kind==='marker');
const events=items.filter(i=>i.kind==='global_event');
assert.deepEqual([routes.length,markers.length,events.length],[187,144,309]);
assert.deepEqual(routes.map(i=>i.coords),[...data.routes,...data.tradeRoutes,...data.cultureRoutes].map(r=>r.coords));
assert.deepEqual(markers.map(i=>i.point),[...data.markers,...data.noncombatantMarkers,
  ...data.periodizationMarkers].map(m=>[m.lon,m.lat]));
assert.deepEqual(events.map(i=>i.point),data.globalEvents.map(g=>g.loc?[g.loc.lng,g.loc.lat]:undefined));
assert.equal(data.boundaryGeoJSON.features.length,22);
assert.equal(events.filter(i=>i.point).length,306);
const first=routes.find(i=>i.rawId==='morier_persia').coords;
assert.deepEqual(first[0],[51.42,35.69]);
assert.deepEqual(first[0],first[5]); // Non-adjacent returns are preserved.
const zeng=routes.find(i=>i.rawId==='zeng_jize_mission_1880').coords;
assert.deepEqual(zeng[3],zeng[4]); // A repeated vertex alone proves no second visit.
const {queriedItems:hits,mapVisibleItems:lines}=run(routes);
assert.deepEqual([hits.length,lines.length],[187,185]);
assert.deepEqual(hits.filter(i=>!lines.includes(i)).map(i=>i.rawId).sort(),
  ['culture_churchill_malakand','culture_sikh_empire_fall']);
console.log('12 datasets match. All route layers 1700–1921: 187 hits, 185 line candidates. Point coordinates: 144 markers, 306/309 global events.');

// Reproduce App.tsx:58–62 in memory. The count is of index keys, not objects.
const index=new Map(items.map(i=>[i.uid,i]));
assert.equal(index.size,635);
const displaced=items.filter(i=>index.get(i.uid)!==i);
assert.equal(displaced.length,5);
assert.equal(new Set(displaced.map(i=>i.uid)).size,4);
const treaty='marker_key:st_petersburg_1907_mk';
const matches=items.filter(i=>i.uid===treaty);
assert.deepEqual(matches.map(i=>i.point[0]),[30.33,30.31]);
assert.equal(index.get(treaty).point[0],30.31);
assert.equal(new Map([...matches].reverse().map(i=>[i.uid,i])).get(treaty).point[0],30.33);
console.log('Demo gap: 640 rows, 635 UID keys, 4 collision groups. Reversing treaty sources changes the indexed location.');

for(const [id,date] of [['lake_victoria_wood_1838','1838-02-19'],['simonich_mcneill_1838','1838-04']]){
  assert.equal(data.markers.find(m=>m.id===id).date_start,date);
  const item=markers.find(i=>i.rawId===id);
  assert.equal(item.yearStart,1838);
  assert.equal(run([item],1838,1838).queriedItems.length,1);
}
assert.equal(items.filter(i=>i.timeStatus==='unknown').length,0);
assert.equal(Object.values(data.waypoints).flat().length,509);
assert.equal(items.length,routes.length+markers.length+events.length);
console.log('Demo scope: day and month both queried as 1838. No unknown starts in 640 rows. 509 waypoints have no separate query rows.');

// Synthetic missing dates on in-memory copies only.
const noDate={...data.markers[0],date_start:null,date_end:null};
const missing=normalizeBaseline({...data,markers:[noDate]}).find(i=>i.rawId===noDate.id);
assert.equal(missing.timeStatus,'unknown');
assert.equal(run([missing],1838,1838,false).queriedItems.length,0);
assert.equal(run([missing],1838,1838,true).queriedItems.length,1);
const noYear={...data.globalEvents[0],y:null};
const event=normalizeBaseline({...data,globalEvents:[noYear]}).find(i=>i.kind==='global_event');
assert.equal(event.timeStatus,'known');
assert.equal(event.yearStart,null);
assert.equal(run([event],1838,1838,false).queriedItems.length,0);
assert.equal(run([event],1838,1838,true).queriedItems.length,1);
console.log('Synthetic gap: null-year global event labeled known but handled as unknown by the query. No source changes.');

// Q02-S03.01. Reproduce the sample boundary of GraphView.tsx, not a browser render.
for(const [a,b] of data.syncPairs){
  for(const [id,other] of [[a,b],[b,a]]){
    const ends=items.filter(i=>i.rawId===id);
    assert.equal(ends.length,1);
    assert.deepEqual(ends[0].pairedIds,[other]);
  }
}
function sampledPairs(firstYear){
  const sample=run(items,firstYear,1921).queriedItems.filter(i=>i.kind!=='global_event').slice(0,95);
  const ids=new Set(sample.map(i=>i.rawId));
  return data.syncPairs.filter(pair=>pair.every(id=>ids.has(id))).length;
}
assert.deepEqual([sampledPairs(1797),sampledPairs(1906)],[0,4]);
const [a,b]=data.syncPairs[0];
const changed=patch=>normalizeBaseline({...data,...patch}).find(i=>i.rawId===a).pairedIds;
assert.deepEqual(changed({cultureRoutes:data.cultureRoutes.filter(r=>r.id!==b)}),[b]);
assert.deepEqual(changed({syncPairs:[...data.syncPairs,[b,a]]}),[b,b]);
const syntheticPair=['sobraon_1846','miani_1843'];
const linked=normalizeBaseline({...data,syncPairs:[syntheticPair]}).filter(i=>i.pairedIds?.length);
assert.deepEqual(linked.map(i=>i.kind).sort(),['marker','marker','route','route']);
console.log('Pair sample for 1797/1906 to 1921: 0/4 and 4/4. Simulations reproduce a stale link, a duplicate and cross-category matches.');
