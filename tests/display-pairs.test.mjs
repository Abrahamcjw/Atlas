// Q02-S03.01. Actual source rows, simulated scope and release decisions.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {extractBaseline} from '../scripts/baseline-data.mjs';

const html=readFileSync(new URL('../site/index.html',import.meta.url),'utf8');
const snapshot=createHash('sha256').update(html).digest('hex');
const data=extractBaseline(html);
const langs=['','TW_','EN_','RU_'];
const kinds=['ROUTES','TRADE_ROUTES','CULTURE_ROUTES'];
const rows=langs.flatMap(lang=>kinds.flatMap(kind=>data[lang+kind].value.map((row,index)=>({
  snapshot,lang,kind,index,row,project:'test',release:'v1',allowed:true
}))));
const pairs=data.syncPairs.value.map((ids,index)=>({
  snapshot,index,ids,project:'test',release:'v1',allowed:true
}));
const requested={snapshot,project:'test',release:'v1'};
const inScope=(x,scope)=>x.snapshot===scope.snapshot && x.project===scope.project &&
  x.release===scope.release;

// Resolve within the complete in-scope source set, before checking visibility.
function resolve(pair,lang,all=rows,scope=requested){
  if(!inScope(pair,scope) || !pair.allowed || pair.ids.length!==2 ||
     pair.ids[0]===pair.ids[1])return null;
  const ends=pair.ids.map(id=>all.filter(x=>inScope(x,scope) && x.lang===lang &&
    kinds.includes(x.kind) && x.row.id===id));
  if(ends.some(group=>group.length!==1 || !group[0].allowed))return null;
  return {source:pair,ends:ends.map(g=>g[0])};
}
// Only emit a display edge if both endpoints already match the current query.
function project(records,lang,hits,all=rows,scope=requested){
  const edges=new Map();
  for(const pair of records){
    const resolved=resolve(pair,lang,all,scope);
    if(!resolved)continue;
    const ids=resolved.ends.map(x=>x.row.id).sort();
    // Hits contain resolved source objects for this snapshot, never unqualified legacy IDs.
    if(resolved.ends.every(e=>hits.has(e)))edges.set(JSON.stringify(ids),{kind:'display',ids});
  }
  return [...edges.values()];
}

test('Q02-S03.01 four display pairs have 8 unique ends in each language, only one year overlap',()=>{
  assert.equal(pairs.length,4);
  const flat=pairs.flatMap(p=>p.ids);
  assert.equal(new Set(flat).size,8);
  const movement=resolve(pairs[2],'').ends[1].row;
  assert.equal(movement.id,'basmachi_1918');
  assert.match(movement.name,/1926/);
  assert.equal(movement.year_end,1921);
  const years=[[1906,1911],[1908,1911],[1915,1916],[1919,1919],
    [1916,1917],[1918,1921],[1918,1919],[1920,1920]];
  for(const lang of langs){
    const matched=pairs.map(p=>resolve(p,lang));
    const ends=matched.flatMap(r=>r.ends);
    assert.deepEqual(ends.map(e=>e.row.id),flat);
    assert.deepEqual(ends.map(e=>[e.row.year_start,e.row.year_end]),years);
    assert.equal(ends.filter(e=>e.kind==='ROUTES').length,7);
    assert.equal(ends[1].kind,'CULTURE_ROUTES');
    for(const {source,ends} of matched){
      assert.deepEqual(data.syncPairs.value[source.index],ends.map(e=>e.row.id));
      for(const e of ends)assert.equal(data[e.lang+e.kind].value[e.index],e.row);
    }
    assert.deepEqual(matched.map(({ends:[a,b]})=>a.row.year_start<=b.row.year_end &&
      b.row.year_start<=a.row.year_end),[true,false,false,false]);
    const reversed=pairs.map(p=>({...p,ids:[...p.ids].reverse()}));
    const hits=new Set(ends);
    const expected=pairs.map(p=>({kind:'display',ids:[...p.ids].sort()}));
    assert.deepEqual(project([...reversed,...pairs],lang,hits),expected);
    assert.deepEqual([...hits],ends);
    const in1915=new Set(rows.filter(e=>e.lang===lang && e.row.year_start<=1915 &&
      e.row.year_end>=1915));
    assert.ok(in1915.has(ends[2]) && !in1915.has(ends[3]));
    const before=[...in1915];
    assert.deepEqual(project(pairs,lang,in1915),[]);
    assert.deepEqual([...in1915],before);
    const in1919=new Set(rows.filter(e=>e.lang===lang && e.row.year_start<=1919 &&
      e.row.year_end>=1919));
    assert.deepEqual(ends.filter(e=>in1919.has(e)).map(e=>e.row.id),[flat[3],flat[5],flat[6]]);
    const later=[...in1919];
    assert.deepEqual(project(pairs,lang,in1919),[]);
    assert.deepEqual([...in1919],later);
  }
});

test('Q02-S03.01 withheld links expose neither endpoints nor reasons in the public edge list',()=>{
  for(const lang of langs)for(const pair of pairs){
    const hits=new Set(resolve(pair,lang).ends);
    for(const endpoint of resolve(pair,lang).ends){
      const rest=rows.filter(x=>x!==endpoint);
      // Include the replacement itself in hits. An object mismatch must not
      // mask a missing permission check. The authorized clone must still work.
      const clone={...endpoint};
      const other=resolve(pair,lang).ends.find(e=>e!==endpoint);
      const matchingHits=new Set([clone,other]);
      const poolWithClone=[...rest,clone];
      assert.equal(project([pair],lang,matchingHits,poolWithClone).length,1);
      clone.allowed=false;
      assert.equal(resolve(pair,lang,poolWithClone),null);
      assert.deepEqual(project([pair],lang,matchingHits,poolWithClone),[]);
      for(const pool of [rest,[...rows,endpoint],[...rows,{...endpoint,allowed:false}],
        ...[{allowed:false},{project:'other'},{release:'v2'},{snapshot:'other'}]
          .map(patch=>[...rest,{...endpoint,...patch}])]){
        assert.equal(resolve(pair,lang,pool),null);
        assert.deepEqual(project([pair],lang,hits,pool),[]);
      }
    }
    for(const patch of [{allowed:false},{release:'v2'},{project:'other'},{snapshot:'other'},
      {ids:[pair.ids[0],pair.ids[0]]}]){
      assert.equal(resolve({...pair,...patch},lang),null);
      assert.deepEqual(project([{...pair,...patch}],lang,hits),[]);
    }
    assert.deepEqual([...hits].map(e=>e.row.id),pair.ids);
  }
});

test('Q02-S03.01 marker hits cannot stand in for routes with identical source IDs',()=>{
  const pair={...pairs[0],ids:['sobraon_1846','miani_1843']};
  const routes=resolve(pair,'').ends;
  const markers=pair.ids.map(id=>data.MARKERS.value.find(m=>m.id===id));
  assert.deepEqual(markers.map(m=>m.id),pair.ids);
  assert.deepEqual(project([pair],'',new Set(markers)),[]);
  assert.deepEqual(project([pair],'',new Set([routes[0],markers[1]])),[]);
  assert.equal(project([pair],'',new Set(routes)).length,1);
});
