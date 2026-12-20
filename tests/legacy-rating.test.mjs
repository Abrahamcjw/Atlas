// Q04-S03.01. Fixed source b67eb22. Do not execute embedded HTML scripts.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {extractBaseline} from '../scripts/baseline-data.mjs';

const html = readFileSync(new URL('../site/index.html',import.meta.url),'utf8');
const data = extractBaseline(html);
const hash = text=>createHash('sha256').update(text).digest('hex');
const prefixes = ['','TW_','EN_','RU_'];
const tables = ['ROUTES','TRADE_ROUTES','CULTURE_ROUTES'];
const routes = lang=>tables.flatMap(k=>data[lang+k].value);
const base = routes('');
const find = id=>base.find(r=>r.id===id);
const lines = base.filter(r=>r.coords.length>=2);

// The note is a localization key used by the old popup, not a source classification.
function legacy(row) {
  const n=row.references?.length??0, p=row.coords?.length??0;
  if(['planned_uncompleted','antecedent'].includes(row.type)) return [2,'rel_note_planned'];
  if(n>=3 && p>=4) return [5,'rel_note_map'];
  if(n>=1 && p>=3) return [4,'rel_note_diary4'];
  if(n>=1 && p>=2) return [3,'rel_note_diary3'];
  return [2,'rel_note_start'];
}
const stars = row=>legacy(row)[0];
const distribution = rows=>[2,3,4,5].map(n=>rows.filter(r=>stars(r)===n).length);

test('Q04-S03.01 pin source rule and input positions independently of popup selection',()=>{
  const source=html.match(/function getReliability\(r\)\{[^]*?\n\}/)[0].replaceAll('\r\n','\n');
  assert.equal(hash(source),'465f3836d6567da40c414f9a29f241e18479bdddbb549e463dcacee1e1f859fa');
  const facts=prefixes.flatMap(lang=>tables.flatMap(key=>{
    const table=lang+key;
    return data[table].value.map((r,i)=>[table,i,r.id,r.type,r.references.length,r.coords.length,stars(r)]);
  }));
  assert.equal(facts.length,572);
  assert.equal(hash(JSON.stringify(facts)),'2e35c8dfd910ab6a1bfbe41457102d5a3d76b5237699e3eca8440fe6a3a97669');
  for(const lang of prefixes.slice(0,3)) assert.deepEqual(distribution(routes(lang)),[9,36,32,110]);
  assert.deepEqual(distribution(routes('RU_')),[1,1,4,5]);
  assert.deepEqual(distribution(lines),[7,36,32,110]);
  const skipped=base.filter(r=>!lines.includes(r));
  assert.deepEqual(skipped.map(r=>r.id),['culture_sikh_empire_fall','culture_churchill_malakand']);
  for(const row of skipped) assert.deepEqual(legacy(row),[2,'rel_note_start']);
});

test('Q04-S03.01 reconstruct the mixed lookup collision separately from route scores',()=>{
  // site/index.html 62830, 62875, 64525. Static lookup model, no browser execution.
  const order=['ROUTES','MARKERS','PERIODIZATION_MARKERS','NONCOMBATANT_MARKERS',
    'TRADE_ROUTES','CULTURE_ROUTES'];
  for(const lang of prefixes.slice(1)){
    assert.ok(html.includes('var _a=['+order.map(k=>lang+k).join(',')+']'));
    const map=new Map(order.flatMap(k=>data[lang+k].value).map(r=>[r.id,r]));
    const selected=lines.map(r=>map.get(r.id)??r);
    const changes=lines.flatMap((r,i)=>stars(r)===stars(selected[i])?[]:
      [[r.id,stars(r),stars(selected[i])]]);
    const ru=lang==='RU_';
    assert.equal(lines.filter(r=>!map.has(r.id)).length,ru?174:0);
    assert.deepEqual(changes,ru?[]:[['miani_1843',4,2],['sobraon_1846',3,2],['gujrat_1849',3,2]]);
    assert.deepEqual(distribution(selected),ru?[7,36,32,110]:[10,34,31,110]);
  }
});

test('Q04-S03.01 duplicate slots and vertices change the old rule without adding evidence',()=>{
  const nishi=find('nishi_central_asia_1890s'), route=find('kotlyarevsky');
  assert.deepEqual(legacy(nishi),[4,'rel_note_diary4']);
  const extraRef={...nishi,references:[...nishi.references,nishi.references[0]]};
  const extraPoint={...route,coords:[...route.coords,route.coords[0]]};
  assert.equal(new Set(extraRef.references).size,new Set(nishi.references).size);
  assert.equal(new Set(extraPoint.coords.map(p=>JSON.stringify(p))).size,route.coords.length);
  assert.deepEqual([nishi,extraRef,route,extraPoint].map(stars),[4,5,4,5]);
  for(const id of ['bekovich','perovsky_1839']){
    assert.deepEqual(legacy(find(id)),[2,'rel_note_planned']);
    assert.equal(stars({...find(id),type:'actual'}),5);
  }
  assert.deepEqual(legacy(find('muravyov')),[3,'rel_note_diary3']);
  assert.equal(base.filter(r=>stars(r)===5 && !data.routeMapRefs.value[r.id]).length,6);
});

test('Q04-S03.01 simulated public route summary excludes migration and private review fields',()=>{
  // Only the granted ID is public in this fixture. No academic verdict inferred.
  const migrate=(r,review=null)=>({id:r.id,rawCounts:[r.references.length,r.coords.length],
    legacy:legacy(r),review});
  const granted=new Set(['bekovich']);
  const publicIds=records=>records.filter(r=>granted.has(r.id)).map(r=>({id:r.id}));
  const records=base.map(r=>migrate(r));
  assert.ok(records.every(r=>r.review===null));
  const reviewed=migrate(find('bekovich'),{reason:'TEST ONLY',source:'test-reference'});
  assert.deepEqual(publicIds(records),[{id:'bekovich'}]);
  assert.deepEqual(publicIds([reviewed]),publicIds(records));
  granted.clear();
  assert.deepEqual(publicIds([reviewed]),[]);
});
