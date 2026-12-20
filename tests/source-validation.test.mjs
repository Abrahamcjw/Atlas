// Q07.05. A two-field reference check on already parsed JSON, not an Ajv substitute.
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
const fields = ['references','ref_urls'];
const position = (table,index) => JSON.stringify([snapshot,table,index]);
const original = new Map();
for (const prefix of ['', 'TW_', 'EN_', 'RU_']) {
  for (const table of tables) {
    const name = prefix + table;
    data[name].value.forEach((row,index) => original.set(position(name,index),row));
  }
}

function structure(row) {
  if (row === null || typeof row !== 'object' || Array.isArray(row)) return [''];
  const errors = [];
  for (const key of fields) {
    if (!Object.hasOwn(row,key)) continue;
    const values = row[key];
    if (!Array.isArray(values)) { errors.push('/' + key); continue; }
    for (const [index,value] of values.entries()) {
      if (typeof value !== 'string' && !(key === 'ref_urls' && value === null))
        errors.push('/' + key + '/' + index);
    }
  }
  return errors;
}

// Check a candidate against the pinned source, never against a preceding candidate.
function audit(source,row) {
  const invalid = structure(row);
  if (invalid.length) return {source, invalid};
  const before = original.get(source);
  if (!before || before.id !== row.id) return {source, unresolved:true};
  const changed = [], review = [];
  for (const key of fields) {
    if (Object.hasOwn(row,key) !== Object.hasOwn(before,key)) {
      changed.push('/' + key);
    } else if (Object.hasOwn(row,key)) {
      const slots = Math.max(before[key].length,row[key].length);
      for (let i=0; i<slots; i++) {
        if (row[key][i] !== before[key][i]) changed.push('/' + key + '/' + i);
      }
    }
    for (const [i,value] of (row[key] ?? []).entries()) {
      const path = '/' + key + '/' + i;
      if (value !== null && !value.trim()) review.push([path,'blank']);
      if (key === 'ref_urls' && value !== null && i >= (row.references?.length ?? 0))
        review.push([path,'no citation']);
    }
  }
  return {source,changed,review};
}

test('Q07.05 all 24 source arrays preserve optional fields and every position', () => {
  assert.equal(original.size,1023);
  const totals = {texts:0,missing:0,empty:0,short:0,extra:0,nulls:0,strings:0};
  for (const [source,row] of original) {
    const candidate = JSON.parse(JSON.stringify(row));
    assert.deepEqual(audit(source,candidate), {source,changed:[],review:[]});
    assert.deepEqual(candidate,row);
    totals.texts += row.references.length;
    if (!Object.hasOwn(row,'ref_urls')) { totals.missing++; continue; }
    if (row.ref_urls.length === 0) totals.empty++;
    const delta = row.ref_urls.length - row.references.length;
    if (delta < 0) totals.short -= delta;
    else totals.extra += delta;
    for (const value of row.ref_urls) totals[value === null ? 'nulls' : 'strings']++;
  }
  assert.deepEqual(totals,{texts:3499,missing:45,empty:6,short:192,extra:164,nulls:2615,strings:763});
});

test('Q07.05 malformed fields and items are reported without coercion', () => {
  const source = position('ROUTES',28);
  const cases = [
    [null,['']], [[],['']], [{references:null},['/references']],
    [{ref_urls:null},['/ref_urls']], [{ref_urls:'x'},['/ref_urls']],
    [{references:['valid',null]},['/references/1']],
    [{references:[false],ref_urls:[null,23,{}]},['/references/0','/ref_urls/1','/ref_urls/2']]
  ];
  for (const [row,invalid] of cases) {
    const saved = structuredClone(row);
    assert.deepEqual(audit(source,row),{source,invalid});
    assert.deepEqual(row,saved);
  }
  for (const accepted of [{},{references:[]},{ref_urls:[null]},{other:123}])
    assert.deepEqual(structure(accepted),[]);
});

test('Q07.05 well-typed replacements, reordered links and trailing null loss must differ', () => {
  const source = position('ROUTES',28);
  const row = original.get(source);
  assert.equal(row.id,'vitkevich_1837');
  assert.match(row.references[1],/Dalrymple/);
  const [first,link,...rest] = row.ref_urls;
  assert.equal(first,null);
  assert.match(link,/818449910/);
  const moved = {ref_urls:[link,first,...rest]};
  const swapped = {references:[row.references[1],row.references[0],...row.references.slice(2)]};
  function changed(table,index,patch,expected) {
    const key = position(table,index);
    const updated = {...structuredClone(original.get(key)),...patch};
    const saved = structuredClone(updated);
    assert.deepEqual(structure(updated),[]);
    assert.deepEqual(audit(key,updated).changed,expected);
    assert.deepEqual(updated,saved);
  }
  changed('ROUTES',28,moved,['/ref_urls/0','/ref_urls/1']);
  changed('ROUTES',28,swapped,['/references/0','/references/1']);
  changed('ROUTES',28,{...moved,...swapped},['/references/0','/references/1','/ref_urls/0','/ref_urls/1']);
  changed('MARKERS',0,{ref_urls:[]},['/ref_urls']);
  changed('CULTURE_ROUTES',2,{ref_urls:[null]},['/ref_urls/0']);
  changed('TRADE_ROUTES',0,{ref_urls:[null,null,null]},['/ref_urls/2']);
  const darcy = original.get(position('RU_TRADE_ROUTES',0));
  assert.deepEqual(darcy.ref_urls.slice(2),[null,null]);
  changed('RU_TRADE_ROUTES',0,{ref_urls:darcy.ref_urls.slice(0,2)},['/ref_urls/2','/ref_urls/3']);
});

test('Q07.05 blank text and extra links are review items, unresolved origins stay unresolved', () => {
  const source = position('ROUTES',28);
  const row = original.get(source);
  const candidate = {...row,references:[' '],ref_urls:['',row.ref_urls[1]]};
  assert.deepEqual(audit(source,candidate).review,
    [['/references/0','blank'],['/ref_urls/0','blank'],['/ref_urls/1','no citation']]);
  for (const other of [position('ROUTES',27),JSON.stringify(['other','ROUTES',28])])
    assert.deepEqual(audit(other,row),{source:other,unresolved:true});
});
