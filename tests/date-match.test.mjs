// Q03-S04/S06 reference only. Roles assigned for these examples, never inferred
// from equal endpoints. Gregorian test dates do not assert the source calendar.
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {extractBaseline} from '../scripts/baseline-data.mjs';

const data=extractBaseline(readFileSync(new URL('../site/index.html',import.meta.url),'utf8'));
const marker=id=>data.MARKERS.value.find(m=>m.id===id);
const day=86400000;
function bounds(value) {
  if(!/^[1-9]\d{3}(-\d\d(-\d\d)?)?$/.test(value)) throw Error('unsupported precision');
  const [y,m,d]=value.split('-').map(Number);
  const lo=Date.UTC(y,(m??1)-1,d??1);
  if(!new Date(lo).toISOString().startsWith(value)) throw Error('invalid date');
  const hi=d ? lo : Date.UTC(y,m??12,0);
  return [lo/day,hi/day];
}

// A query is the union of its closed date ranges. Every feasible occurrence
// must intersect at least one part to classify the match as certain.
function classify(role,row,query) {
  if(!row.date_start || !['occurrence','duration'].includes(role)) return 'unknown';
  if(role==='duration' && !row.date_end) return 'unknown';
  const [a,b]=bounds(row.date_start);
  const [c,d]=role==='duration'?bounds(row.date_end):[a,b];
  const spans=query.map(([start,end=start])=>{
    const left=bounds(start)[0],right=bounds(end)[1];
    if(left>right) throw Error('invalid range');
    return [left,right];
  });
  let hit=false,miss=false;
  for(let s=a;s<=b;s++){
    const first=role==='duration'?Math.max(s,c):s;
    const last=role==='duration'?d:s;
    for(let e=first;e<=last;e++){
      if(spans.some(([x,y])=>s<=y && x<=e)) hit=true;
      else miss=true;
      if(hit && miss) return 'possible';
    }
  }
  if(!hit && !miss) throw Error('invalid range');
  return hit?'certain':'none';
}

test('Q03-S04 single events retain precision, including gaps and adjacent queries',()=>{
  const markers=['MARKERS','NONCOMBATANT_MARKERS','PERIODIZATION_MARKERS'].flatMap(k=>data[k].value);
  const pairs=Map.groupBy(markers,m=>[m.date_start.length,m.date_end.length].join('-'));
  assert.deepEqual(Object.fromEntries([...pairs].map(([k,v])=>[k,v.length])),
    {'4-4':40,'10-10':83,'7-7':15,'7-10':2,'10-7':3,'10-4':1});
  const cases=[
    ['nushki','1810','1810-01','1811','possible'],
    ['bukhara_execution','1842-06','1842-06-15','1842-07','possible'],
    ['turkmenchay_1828','1828-02-10','1828-02-10','1828-02-11','certain'],
  ];
  for(const [id,full,partial,outside,expected] of cases) {
    const m=marker(id);
    assert.deepEqual([m.date_start,m.date_end],[full,full]);
    assert.equal(classify('occurrence',m,[[full]]),'certain');
    assert.equal(classify('occurrence',m,[[partial]]),expected);
    assert.equal(classify('occurrence',m,[[outside]]),'none');
  }
  const m=marker('bukhara_execution');
  assert.equal(classify('occurrence',marker('nushki'),[['1810-01'],['1810-12']]),'possible');
  const first=['1842-06-01','1842-06-14'];
  assert.equal(classify('occurrence',m,[first,['1842-06-15','1842-06-30']]),'certain');
  assert.equal(classify('occurrence',m,[first,['1842-06-16','1842-06-30']]),'possible');
  assert.equal(classify('occurrence',m,[['1842-05'],['1842-07']]),'none');
  assert.equal(classify('occurrence',m,[]),'none');
  assert.equal(m.date_start,'1842-06');
});

test('Q03-S04 durations intersect even if neither endpoint is queried',()=>{
  const mixed=marker('kalat_ghilzai_mk');
  assert.deepEqual([mixed.date_start,mixed.date_end],['1841-11','1842-05-26']);
  assert.equal(classify('duration',mixed,[['1841-11-01']]),'possible');
  assert.equal(classify('duration',mixed,[['1841-11-30']]),'certain');
  assert.equal(classify('duration',mixed,[['1842-05-26']]),'certain');
  assert.equal(classify('duration',mixed,[['1842-05-27']]),'none');
  assert.equal(classify('duration',marker('jalalabad_siege_mk'),[['1842-01']]),'certain');
  // Repeated sieges are not proof of one continuous occupation.
  const multiple=data.NONCOMBATANT_MARKERS.value.find(m=>m.id==='nc_erivan_sieges');
  assert.match(multiple.events[0],/三次/);
  assert.equal(classify('unresolved',multiple,[['1815']]),'unknown');
});

test('Q03-S06 route overlap never supplies an arrival date',()=>{
  const nodes=Object.values(data.WAYPOINTS.value).flat();
  assert.equal(nodes.length,509);
  assert.ok(nodes.every(p=>!Object.keys(p).some(k=>/date|year/i.test(k))));
  const route=data.ROUTES.value.find(r=>r.id==='elphinstone_mission');
  const [delhi,ludhiana]=data.WAYPOINTS.value[route.id];
  assert.deepEqual([route.year_start,route.year_end],[1808,1809]);
  assert.match(delhi.events[0],/1808年10月/);
  assert.equal(ludhiana.name,'卢迪亚纳');
  assert.match(ludhiana.events[0],/^途经/);
  for(const wp of [delhi,ludhiana]) {
    const original=structuredClone(wp);
    for(const year of [1808,1809,1810]){
      const result={visit:classify('occurrence',wp,[[String(year)]]),
        associated:route.year_start<=year && year<=route.year_end};
      assert.deepEqual(result,{visit:'unknown',associated:year!==1810});
    }
    assert.deepEqual(wp,original);
  }
});

test('Q03-S04 synthetic validation cases reject invalid date normalization',()=>{
  assert.equal(bounds('1800-02')[1]-bounds('1800-02')[0]+1,28);
  assert.equal(bounds('1828-02')[1]-bounds('1828-02')[0]+1,29);
  assert.equal(classify('occurrence',{date_start:'1828-02-29'},[['1828-02']]),'certain');
  for(const bad of ['1800-02-29','1842-06-31','1842-13','1842-00','1842-06-00']) {
    assert.throws(()=>bounds(bad),/invalid date/);
  }
  assert.throws(()=>classify('duration',{date_start:'1842',date_end:'1841'},[['1842']]),/invalid range/);
});
