// Q02-S05.02 / Q02-S07. Fixed snapshot. Simulations operate on copies only.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {extractBaseline} from '../scripts/baseline-data.mjs';

const data=extractBaseline(readFileSync(new URL('../site/index.html',import.meta.url),'utf8'));
const languages=['','TW_','EN_','RU_'];
const waypoints=lang=>data[lang+'WAYPOINTS'].value;
const parents=lang=>['ROUTES','CULTURE_ROUTES','TRADE_ROUTES'].flatMap(t=>data[lang+t].value);
const tehran='persian_constitutional_1906';
const hasSource=row=>Boolean(row.references?.some(ref=>ref.trim()));
function records(lang,id) {
  return (waypoints(lang)[id]??[]).map((row,index)=>({
    key:JSON.stringify([lang+'WAYPOINTS',id,index]),lang,id,row
  }));
}
function inspect(lang,routes=parents(lang)) {
  const byId=Map.groupBy(routes,r=>r.id);
  const result=[];
  for(const id of Object.keys(waypoints(lang))){
    const matches=byId.get(id)??[];
    const coords=matches.length===1 ? matches[0].coords : null;
    const rows=records(lang,id).map(({key,row},index)=>({
      key,index,row,
      candidates:coords?.flatMap(([x,y],j)=>x===row.lon && y===row.lat?[j]:[])??null
    }));
    result.push({id,coords,rows});
  }
  return result;
}

test('native-language parent coverage and exact vertex candidates are separate from translation',()=>{
  for(const lang of languages){
    const groups=inspect(lang);
    assert.ok(groups.every(g=>g.coords!==null));
    const rows=groups.flatMap(g=>g.rows);
    const counts=[0,0,0,0]; // absent, unique same ordinal, unique other ordinal, multiple
    for(const {index,row,candidates:c} of rows){
      assert.ok(Number.isFinite(row.lat) && Number.isFinite(row.lon));
      counts[c.length===0?0:c.length>1?3:c[0]===index?1:2]++;
    }
    assert.deepEqual([groups.length,rows.length,groups.flatMap(g=>g.coords).length,
      rows.filter(r=>!hasSource(r.row)).length,counts],
      lang==='RU_' ? [11,57,39,57,[47,4,4,2]] : [117,509,549,174,[138,317,29,25]]);
    // Same-position coordinates are an observed property, never an identity test.
    for(const {id,rows} of groups){
      const shape=({row})=>[row.lon,row.lat];
      assert.deepEqual(rows.map(shape),records('',id).map(shape));
    }
  }
  const missing=Object.keys(waypoints('')).filter(id=>!Object.hasOwn(waypoints('RU_'),id));
  assert.equal(missing.length,106);
  assert.equal(missing.flatMap(id=>records('',id)).length,452);
  assert.ok(missing.every(id=>!parents('RU_').some(r=>r.id===id)));
  // A shared name does not imply that a label came from a language fallback.
  for(const [id,rows] of Object.entries(waypoints('RU_'))){
    rows.forEach((r,i)=>{
      assert.equal(r.name,waypoints('EN_')[id][i].name);
      assert.ok(r.events.some(text=>/\p{Script=Cyrillic}/u.test(text)));
    });
  }
});

test('synthetic Russian vertex, missing parent and duplicate parent never use Chinese geometry',()=>{
  const changed=structuredClone(parents('RU_'));
  const route=changed.find(r=>r.id===tehran);
  const pick=groups=>groups.find(g=>g.id===tehran).rows;
  const controls=languages.filter(lang=>lang!=='RU_');
  const before=structuredClone(controls.map(lang=>pick(inspect(lang))));
  assert.deepEqual(pick(inspect('RU_'))[1].candidates,[1,3]);
  route.coords[1]=[0,0];
  assert.deepEqual(pick(inspect('RU_',changed))[1].candidates,[3]);
  for(const routes of [changed.filter(r=>r!==route),[...changed,route]]){
    const unresolved=pick(inspect('RU_',routes));
    assert.equal(unresolved.length,5);
    assert.ok(unresolved.every(r=>r.candidates===null));
  }
  assert.deepEqual(pick(inspect('RU_'))[1].candidates,[1,3]);
  assert.deepEqual(controls.map(lang=>pick(inspect(lang))),before);
});

// A confirmed link below is simulated, not inferred from titles or positions.
function display(original,target,rows,links){
  const local=rows.filter(r=>r.lang===target && r.id===original.id);
  const linked=links.get(original.key);
  const match=local.filter(r=>r.key===linked);
  if(match.length===1)return {status:'linked',source:match[0]};
  // Internal review status only. Never expose inaccessible targets in public output.
  if(linked && !match.length)return {status:'stale',source:original};
  return {status:local.length?'pending':'missing',source:original};
}
test('reordered Tehran visits and missing translations do not silently switch narratives',()=>{
  const zh=records('',tehran), ru=records('RU_',tehran);
  assert.equal(ru[1].row.lon,ru[4].row.lon);
  assert.equal(ru[1].row.lat,ru[4].row.lat);
  assert.match(ru[1].row.events[0],/1908/);
  assert.match(ru[4].row.events[0],/1909/);
  const swapped=[ru[0],ru[4],ru[2],ru[3],ru[1]];
  assert.match(swapped[1].row.events[0],/1909/); // positional lookup would be wrong
  const links=new Map([[zh[1].key,ru[1].key],[zh[4].key,ru[4].key]]);
  for(const i of [1,4]){
    assert.deepEqual(display(zh[i],'RU_',swapped,new Map()),{status:'pending',source:zh[i]});
    assert.deepEqual(display(zh[i],'RU_',swapped,links),{status:'linked',source:ru[i]});
    const partial=swapped.filter(r=>r.key!==ru[i].key);
    assert.deepEqual(display(zh[i],'RU_',partial,links),{status:'stale',source:zh[i]});
    assert.deepEqual(display(zh[i],'RU_',[],links),{status:'stale',source:zh[i]});
  }
  const morier=records('','morier_persia')[0];
  assert.deepEqual(display(morier,'RU_',records('RU_',morier.id),links),
    {status:'missing',source:morier});
});
