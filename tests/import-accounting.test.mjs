// Q10-S01. Private, in-memory trace comparison. No production import or author decisions.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {extractBaseline} from '../scripts/baseline-data.mjs';
import {compareSources} from './quality-compare.mjs';

const base = extractBaseline(readFileSync(new URL('../site/index.html', import.meta.url), 'utf8'));
const markers = base.MARKERS.value;
const outside = base.boundaryGeoJSON.value.features.map((feature,i) => ({
  at:['trial','b67eb22','shared','boundaryGeoJSON',i], fields:{feature}
}));
const row = (sheet,i,raw,state,targets=[]) => ({
  at:['trial','batch-1','book-v1',sheet,i+2], fields:{raw,state,targets}
});

// Sheet positions refer to a simulated workbook with a header. Targets stand
// for separately reviewed local query entries, never an inference from raw IDs.
function plan() {
  const rows = markers.map((m,i) => row('Markers',i,m,'indexed',['m'+i]));
  const refs = markers.flatMap((m,i) => (m.references ?? []).map((text,j) =>
    ({parent:i, ordinal:j, text})));
  refs.forEach((r,i) => rows.push(row('References',i,r,'support',['m'+r.parent])));
  return {sheets:{Markers:'mapped',References:'mapped'}, rows, outside, query:markers.map((_,i) => 'm'+i)};
}

// The trusted reference is separate from uploaded or re-exported data.
function check(reference, actual) {
  assert.deepEqual(actual.sheets, reference.sheets);
  const states = Object.values(actual.sheets);
  assert.ok(states.every(s => s==='mapped' || s==='unknown'));
  assert.deepEqual(compareSources(reference.rows, actual.rows), []);
  assert.deepEqual(compareSources(reference.outside, actual.outside), []);
  const counts = {indexed:0, support:0, pending:0, blocked:0};
  const found = new Set();
  for (const {at,fields:{state,targets}} of actual.rows) {
    assert.ok(Object.hasOwn(actual.sheets, at[3]));
    if (actual.sheets[at[3]]==='unknown') assert.ok(state==='pending' || state==='blocked');
    assert.ok(Object.hasOwn(counts,state));
    counts[state]++;
    assert.ok(Array.isArray(targets) && targets.every(t => typeof t === 'string' && t.trim()));
    assert.equal(new Set(targets).size, targets.length);
    assert.equal(targets.length>0, state==='indexed' || state==='support');
    if (state==='indexed') for (const t of targets) found.add(t);
  }
  for (const {fields:{targets}} of actual.rows) for (const t of targets) assert.ok(found.has(t));
  assert.deepEqual([...actual.query].sort(), [...found].sort());
  return {...counts, objects:found.size, external:actual.outside.length,
    ready:actual.rows.length>0 && !states.includes('unknown') && counts.pending+counts.blocked===0};
}
const copy = x => JSON.parse(JSON.stringify(x));

test('Private export in reverse order preserves original rows and caller boundaries separately', () => {
  const source = plan(), back = copy(source);
  back.rows.reverse();
  back.query.reverse();
  assert.deepEqual(check(source,back),
    {indexed:87,support:123,pending:0,blocked:0,objects:87,external:22,ready:true});
});

test('A single source can supply several entries and several sources can share a target', () => {
  const p=plan();
  p.rows[0].fields.targets.push('extra');
  p.query.push('extra');
  assert.equal(check(p,copy(p)).objects,88);
  assert.equal(p.rows[62].fields.raw.id,p.rows[64].fields.raw.id);
  p.rows[64].fields.targets=['m62']; // hypothetical explicit decision, never based on ID
  for (const r of p.rows.slice(87)) if (r.fields.raw.parent===64) r.fields.targets=['m62'];
  p.query.splice(64,1);
  assert.equal(check(p,copy(p)).objects,87);
});

test('Unknown sheets and blocked rows stay private and prevent automatic adoption', () => {
  // Simulate the observed sheet sizes using placeholders only.
  const pending = [['People',73],['Places',69]].flatMap(([s,n]) =>
    Array.from({length:n},(_,i) => row(s,i,{sample:i},'pending')));
  const p={sheets:{People:'unknown',Places:'unknown'},rows:pending,outside,query:[]};
  assert.deepEqual(check(p,copy(p)),
    {indexed:0,support:0,pending:142,blocked:0,objects:0,external:22,ready:false});
  const mixed=plan();
  Object.assign(mixed.sheets,p.sheets);
  mixed.rows.push(...pending);
  assert.equal(check(mixed,copy(mixed)).ready,false);
  assert.throws(() => check(mixed,plan()));
  const lost=copy(mixed);
  lost.rows.splice(210);
  assert.throws(() => check(mixed,lost));
  const b=plan();
  b.rows.push(row('Markers',87,markers[62],'blocked'));
  assert.equal(check(b,copy(b)).ready,false);
});

test('Count-neutral omission, altered record, wrong project, batch, file, sheet or row fail', () => {
  const p=plan();
  const invalid = action => {
    const a=copy(p);
    action(a.rows);
    assert.throws(() => check(p,a));
  };
  invalid(rows => rows[62]=rows[64]);
  invalid(rows => rows[62].fields.raw=rows[64].fields.raw);
  invalid(rows => rows[87].fields.targets=['m1']);
  invalid(rows => rows[87].fields.state='indexed');
  for (const [i,value] of ['other','batch-2','book-v2','Elsewhere',902].entries())
    invalid(rows => rows[0].at[i]=value);
});

test('Query losses, duplicate results and borrowed or relabelled boundaries fail', () => {
  const p=plan();
  for (const change of [
    a => a.query.pop(), a => a.query[0]=a.query[1], a => a.query.push('boundary-1'),
    a => a.outside.pop(), a => a.outside[0].at[1]='book-v1',
    a => a.rows.push(a.outside.pop())
  ]) {
    const a=copy(p);
    change(a);
    assert.throws(() => check(p,a));
  }
});

test('Unknown sheets without data rows still need an explicit decision', () => {
  const p=plan();
  p.sheets.Empty='unknown';
  assert.equal(check(p,copy(p)).ready,false);
  assert.throws(() => check(p,plan()));
  p.sheets.Markers='unknown';
  assert.throws(() => check(p,copy(p)));
});

test('No automatic adoption for empty input, dangling support or invented status', () => {
  const empty = {sheets:{},rows:[],outside,query:[]};
  assert.equal(check(empty,copy(empty)).ready,false);
  for (const [state,targets] of [['support',['missing']],['pending',['m1']],
    ['blocked',['m1']],['indexed',[]],['clean',[]]]) {
    const p=plan();
    p.sheets.Extra='mapped';
    p.rows.push(row('Extra',0,{sample:1},state,targets));
    assert.throws(() => check(p,copy(p)));
  }
});
