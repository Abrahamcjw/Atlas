// Q04-S01.01. Check source positions, never the identity of works or destination content.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {extractBaseline} from '../scripts/baseline-data.mjs';

const html = readFileSync(new URL('../site/index.html',import.meta.url),'utf8');
const snapshot = createHash('sha256').update(html).digest('hex');
const data = extractBaseline(html);
const tables = ['ROUTES','TRADE_ROUTES','CULTURE_ROUTES',
  'MARKERS','NONCOMBATANT_MARKERS','PERIODIZATION_MARKERS'];
const rows = tables.flatMap(table=>data[table].value.map((row,index)=>({
  source:JSON.stringify([snapshot,table,index]),row
})));
const original = structuredClone(rows);

// Preserve absent arrays, short arrays and trailing slots, including explicit nulls.
const slots = rows.flatMap(({source,row})=>{
  const {references,ref_urls:urls}=row;
  return Array.from({length:Math.max(references.length,urls?.length??0)},(_,k)=>{
    const text=references[k];
    const url=urls?.[k];
    const state=!Object.hasOwn(row,'ref_urls') ? 'absent-array'
      : k>=urls.length ? 'absent-slot' : url===null ? 'null' : 'link';
    return {source,k,text,state,url};
  });
});
const refs = slots.filter(x=>x.text!==undefined);
const byText = Map.groupBy(refs,x=>x.text);

test('Q04-S01.01 separate exact text, reference occurrence, link slot and surplus',()=>{
  assert.equal(rows.length,331);
  assert.equal(refs.length,1142);
  assert.ok(refs.every(r=>typeof r.text==='string' && r.text.trim().length));
  const emptyArrays=rows.filter(({row})=>row.ref_urls?.length===0);
  assert.deepEqual(emptyArrays.map(({row})=>[row.id,row.references.length]).sort(),
    [['culture_public_panic',4],['nc_irish_famine',1]]);
  assert.equal(byText.size,646);
  const reused = [...byText.values()].filter(g=>new Set(g.map(r=>r.source)).size>1);
  assert.equal(reused.length,100);
  assert.equal(reused.flat().length,596);
  const counts = Map.groupBy(refs,x=>x.state);
  assert.deepEqual(['link','null','absent-array','absent-slot'].map(k=>counts.get(k).length),
    [248,799,31,64]);
  assert.ok(counts.get('link').every(x=>typeof x.url==='string' && x.url.trim().length>0));
  const delta = rows.map(({row})=>Math.sign((row.ref_urls?.length??0)-row.references.length));
  assert.deepEqual([-1,0,1].map(d=>delta.filter(x=>x===d).length),[52,258,21]);
  assert.equal(rows.filter(({row})=>!Object.hasOwn(row,'ref_urls')).length,15);
  const extras=slots.filter(x=>x.text===undefined);
  assert.equal(extras.length,41);
  assert.ok(extras.every(x=>x.state==='null'));
});

test('Q04-S01.01 exact-text candidates do not share links or date fields',()=>{
  const lan=byText.get('蓝琪《中亚史》. 商务印书馆.');
  const linked=lan.filter(x=>x.state==='link');
  assert.equal(lan.length,38);
  assert.equal(linked.length,5);
  assert.equal(new Set(linked.map(x=>x.url)).size,5);
  const hedin=['hedin_central_asia_1890','culture_hedin_scientific']
    .map(id=>rows.find(x=>x.row.id===id));
  const pair=hedin.map(({source})=>refs.filter(x=>x.source===source && x.text.startsWith('斯文·赫定《')));
  assert.deepEqual(pair.map(g=>g.map(x=>x.k+1)),[[4,5],[2,3]]);
  assert.deepEqual(pair[0].map(x=>x.text),pair[1].map(x=>x.text));
  assert.match(pair[0][0].text,/亚洲腹地旅行记.*2016/);
  assert.match(pair[0][1].text,/穿越亚洲腹地.*2022/);
  assert.deepEqual(pair[0].map(x=>x.url),[null,null]);
  assert.deepEqual(pair[1].map(x=>x.state),['link','link']);
  assert.notEqual(pair[1][0].url,pair[1][1].url);
  assert.deepEqual(hedin.map(({row})=>[row.year_start,row.year_end]),[[1890,1902],[1899,1907]]);
});

test('Q04-S01.01 reordered positions round-trip every raw string and link array',()=>{
  const reordered=Map.groupBy(slots.slice().reverse(),x=>x.source);
  for(const {source,row} of original){
    const group=reordered.get(source).sort((a,b)=>a.k-b.k);
    assert.deepEqual(group.map(x=>x.k),Array.from({length:group.length},(_,i)=>i));
    assert.deepEqual(group.filter(x=>x.text!==undefined).map(x=>x.text),row.references);
    const restored=group[0].state==='absent-array' ? undefined
      : group.filter(x=>x.state!=='absent-slot').map(x=>x.url);
    assert.deepEqual(restored,row.ref_urls);
  }
  assert.deepEqual(rows,original);
});
