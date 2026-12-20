import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {extractBaseline} from '../scripts/baseline-data.mjs';
import {compareSources} from './quality-compare.mjs';

const data = extractBaseline(readFileSync(new URL('../site/index.html',import.meta.url),'utf8'));
const rows = ['ROUTES','MARKERS','TRADE_ROUTES','CULTURE_ROUTES',
  'NONCOMBATANT_MARKERS','PERIODIZATION_MARKERS'].flatMap(table =>
  data[table].value.map((fields,i)=>({at:['great-game','b67eb22','zh',table,i],fields})));

test('all 331 sources survive reordering, including duplicated original identifiers',()=>{
  assert.equal(rows.length,331);
  assert.deepEqual(compareSources(rows,structuredClone(rows).reverse()),[]);
  const copy = structuredClone(rows);
  copy[0] = copy[1];
  assert.deepEqual(compareSources(rows,copy).map(d=>d.kind),['missing','ambiguous']);
});

test('equal totals do not hide changed dates, reassigned links or a missing value',()=>{
  const copy = structuredClone(rows);
  const get = id => copy.find(x=>x.fields.id===id).fields;
  get('kalat_ghilzai_mk').date_start = '1841';
  const urls = get('vitkevich_1837').ref_urls;
  [urls[0],urls[1]] = [urls[1],urls[0]];
  get('nushki').ref_urls = [];
  delete get('tehran_gardane_1807').ref_urls;
  assert.deepEqual(compareSources(rows,copy).map(x=>x.kind+' '+x.field).sort(),
    ['changed date_start','changed ref_urls','introduced ref_urls','omitted ref_urls']);
});

test('separate projects, snapshots, languages, tables and parents never substitute for one another',()=>{
  const at=['another-project','edition-a','fr','observations','parent-a',0];
  const record = {at,fields:{notes:[null,''],participant:0}};
  for (const [i,v] of ['project-b','edition-b','en','places','parent-b',1].entries()) {
    const out = {...record,at:at.with(i,v)};
    assert.deepEqual(compareSources([record],[out]).map(x=>x.kind),['missing','extra']);
  }
  for (const bad of [[],at.with(0,''),at.with(-1,'0'),at.with(-1,-1)]) {
    assert.equal(compareSources([record],[{...record,at:bad}])[0].kind,'unlocated');
  }
});
