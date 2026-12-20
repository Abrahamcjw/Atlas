// Q10-S01. In-memory correspondence decisions and a private JSON round trip.
// No writes, workbook parser, real author decisions or production permissions.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {isDeepStrictEqual as equal} from 'node:util';
import test from 'node:test';
import {extractBaseline} from '../scripts/baseline-data.mjs';

const original = extractBaseline(readFileSync(new URL('../site/index.html', import.meta.url),'utf8')).MARKERS.value;
const key = (project,index) => [project,'b67eb22','zh','MARKERS',index,original[index]?.id];
const clone = structuredClone;
const groups = [62,64,30];
function sample(order=groups, columns=['id','name_en'], label='trial') {
  return {sheet:'Markers', columns, rows:order.map(index => columns.map(name =>
    name === 'name_en' ? original[index][name] + ' [' + label + ']' : original[index][name]))};
}
// File revisions and confirmed correspondences belong to the trusted project
// instance. The uploaded sheet cannot specify the project, target or permission.
function project(id) {
  assert.ok(typeof id === 'string' && id.trim());
  const history = [clone(original)], uploads = [], exports = new Map();
  let current, approval;
  const version = () => history.length-1;
  function receive(batch, file) {
    assert.equal(typeof batch,'string');
    assert.ok(batch.trim() && !uploads.some(u => u.batch === batch));
    current = {project:id, batch, fileVersion:uploads.length+1, file:clone(file)};
    uploads.push(current);
    approval = null;
  }
  // Represents an independent, explicitly reviewed decision on every row.
  // Never derive a decision from a bare ID, current row order or exported cells.
  function confirm(targets) {
    approval = null;
    assert.ok(current && !current.applied,'a completed supplement requires a new batch');
    const {file} = current;
    assert.equal(file.sheet,'Markers');
    assert.deepEqual([...file.columns].sort(),['id','name_en']);
    assert.ok(Array.isArray(file.rows) && Array.isArray(targets) &&
      file.rows.length > 0 && file.rows.length === targets.length);
    const seen = new Set();
    const positions = [];
    for (const [r,target] of targets.entries()) {
      const index = target[4], row = file.rows[r];
      assert.ok(Number.isInteger(index) && index >= 0 && index < original.length);
      assert.deepEqual(target,key(id,index));
      assert.ok(!seen.has(index));
      seen.add(index);
      assert.ok(Array.isArray(row) && row.length === file.columns.length);
      assert.equal(row[file.columns.indexOf('id')],original[index].id);
      const c = file.columns.indexOf('name_en');
      assert.ok(typeof row[c] === 'string' && row[c].trim());
      positions.push({row:r+2, column:c+1, target:clone(target)});
    }
    approval = {upload:current, base:version(), positions, token:{}};
    return approval.token;
  }
  function supplement(token,file) {
    if (!approval || token !== approval.token || approval.upload !== current ||
        version() !== approval.base || !equal(file,current.file)) return false;
    const draft = clone(history[version()]);
    for (const {row,column,target} of approval.positions)
      draft[target[4]].name_en = current.file.rows[row-2][column-1];
    current.applied = {positions:approval.positions, base:version(), revision:version()+1};
    history.push(draft);
    approval = null;
    return true;
  }
  // A private receipt kept separately lets a reordered export be reconstructed.
  // Compare the full row, including fields not provided by the supplement.
  function issue(revision=version()) {
    assert.ok(Number.isInteger(revision) && Object.hasOwn(history,revision));
    const rows = history[revision].map((record,i) => ({source:key(id,i),record,changes:[]}));
    for (const {batch,fileVersion,file,applied} of uploads) {
      if (!applied || applied.revision > revision) continue;
      for (const {row,column,target} of applied.positions) {
        rows[target[4]].changes.push({batch,fileVersion,sheet:file.sheet,row,column,
          field:file.columns[column-1],base:applied.base,revision:applied.revision});
      }
    }
    const receipt = {};
    exports.set(receipt,{revision, rows:clone(rows)});
    return {receipt, text:JSON.stringify({project:id, revision, rows})};
  }
  function recover(receipt,text) {
    const expected = exports.get(receipt);
    if (!expected) return null;
    if (typeof text !== 'string') return null;
    let data;
    try { data = JSON.parse(text); } catch { return null; }
    if (data?.project !== id || data.revision !== expected.revision ||
        !Array.isArray(data.rows) || data.rows.length !== expected.rows.length) return null;
    const restored = [];
    for (const row of data.rows) {
      const i = row?.source?.[4];
      if (!Number.isInteger(i) || i<0 || i>=expected.rows.length ||
          Object.hasOwn(restored,i) || !equal(row,expected.rows[i])) return null;
      restored[i] = row.record;
    }
    return restored;
  }
  return {receive,confirm,supplement,issue,recover,version,log:() => clone(uploads)};
}

const targets = (order=groups,id='A') => order.map(i=>key(id,i));
function rows(p,revision) {
  const {receipt,text} = p.issue(revision);
  return p.recover(receipt,text);
}
test('same marker ID and day, different English titles and sources survive partial updates', () => {
  const [a,b] = groups.map(i=>original[i]);
  assert.equal(original.length,87);
  for (const field of ['id','name','date_start','date_end']) assert.equal(a[field],b[field]);
  for (const field of ['name_en','events','references']) assert.notDeepEqual(a[field],b[field]);
  const p = project('A'), file = sample();
  p.receive('one',file);
  assert.ok(p.supplement(p.confirm(targets()),file));
  const expected = clone(original);
  for (const i of groups) expected[i].name_en += ' [trial]';
  assert.deepEqual(rows(p),expected);
  assert.deepEqual(rows(p,0),original);
  assert.equal(rows(p)[30].date_end,'1842-05-26');
});

test('reordered rows and columns need fresh mappings, old files and drafts remain available', () => {
  const p = project('A'), first = sample(), order = [64,30,62];
  p.receive('one',first);
  const old = p.confirm(targets());
  assert.ok(p.supplement(old,first));
  assert.equal(p.supplement(old,first),false);
  assert.throws(()=>p.confirm(targets([64,62,30])),/new batch/);
  assert.deepEqual(p.log()[0].applied.positions.map(x=>x.target[4]),groups);
  const second = sample(order,['name_en','id'],'second');
  p.receive('two',second);
  assert.equal(p.supplement(old,second),false);
  const next = p.confirm(targets(order));
  assert.ok(p.supplement(next,second));
  assert.equal(p.version(),2);
  const [one,two] = p.log();
  assert.deepEqual([one.file,two.file],[first,second]);
  assert.deepEqual(two.applied.positions.map(x=>[x.row,x.column,x.target[4]]),[[2,1,64],[3,1,30],[4,1,62]]);
  assert.deepEqual([two.applied.base,two.applied.revision],[1,2]);
  const changes = rev => JSON.parse(p.issue(rev).text).rows[64].changes;
  assert.deepEqual(changes(0),[]);
  assert.deepEqual(changes(1),changes(2).slice(0,1));
  assert.deepEqual(changes(2),[
    {batch:'one',fileVersion:1,sheet:'Markers',row:3,column:2,field:'name_en',base:0,revision:1},
    {batch:'two',fileVersion:2,sheet:'Markers',row:2,column:1,field:'name_en',base:1,revision:2}
  ]);
  for (const i of groups) {
    assert.equal(rows(p,1)[i].name_en,original[i].name_en+' [trial]');
    assert.equal(rows(p,2)[i].name_en,original[i].name_en+' [second]');
  }
});

test('same file, batch, identifiers and positions do not transfer authority between projects', () => {
  const a = project('A'), b = project('B'), file = sample();
  for (const p of [a,b]) p.receive('one',file);
  const decision = a.confirm(targets());
  assert.throws(()=>b.confirm(targets()));
  const other = b.confirm(targets(groups,'B'));
  assert.equal(b.supplement(decision,file),false);
  assert.ok(a.supplement(decision,file));
  const {receipt,text} = a.issue();
  assert.equal(b.recover(receipt,text),null);
  assert.deepEqual(rows(b),original);
  assert.ok(b.supplement(other,file));
});

test('a replacement, a new batch and renewed correspondence each invalidate old decisions', () => {
  const p = project('A'), file = sample();
  p.receive('one',file);
  const old = p.confirm(targets());
  const changed = sample(groups,undefined,'replacement');
  assert.equal(p.supplement(old,changed),false);
  assert.throws(()=>p.receive('one',changed));
  p.receive('two',file);
  const before = p.confirm(targets()), current = p.confirm(targets());
  for (const stale of [old,before]) assert.equal(p.supplement(stale,file),false);
  assert.equal(p.supplement(current,sample([64,62,30])),false);
  assert.equal(p.version(),0);
  assert.deepEqual(rows(p),original);
});

test('collisions, blank cells, duplicate headers, incomplete and wrong targets leave no partial update', () => {
  const p = project('A'), file = sample();
  p.receive('one',file);
  for (const bad of [targets([62,62,30]),targets([62,64]),targets([62,30,64]),
    targets().with(1,key('A',64).with(1,'other')),targets().with(1,key('A','64'))]) {
    const token = p.confirm(targets());
    assert.throws(()=>p.confirm(bad));
    assert.equal(p.supplement(token,file),false);
  }
  const files = [sample(groups,['id','name_en','name_en']),sample(groups,['id'])];
  for (const value of ['',null,'  ',false,0]) {
    const bad = clone(file);
    bad.rows[2][1] = value;
    files.push(bad);
  }
  for (const [idx,input] of files.entries()) {
    p.receive('bad-'+idx,input);
    assert.throws(()=>p.confirm(targets()));
    assert.equal(p.supplement(null,input),false);
  }
  assert.deepEqual(rows(p),original);
  assert.equal(p.version(),0);
});

test('all 87 positions recover after sorting, but swapped content, lost rows and stale receipts fail', () => {
  const p = project('A'), first = p.issue(), file = sample();
  p.receive('one',file);
  assert.ok(p.supplement(p.confirm(targets()),file));
  const {receipt,text} = p.issue();
  const data = JSON.parse(text);
  data.rows.reverse();
  assert.deepEqual(p.recover(receipt,JSON.stringify(data)),rows(p));
  assert.equal(p.recover(receipt,text.slice(0,-1)),null);
  assert.equal(p.recover(first.receipt,text),null);
  assert.equal(p.recover(receipt,first.text),null);
  for (const modify of [
    input=>input.rows.pop(),
    input=>input.rows[62]=input.rows[64],
    input=>input.rows[62].source[4]='62',
    input=>input.rows[64].changes[0].row=2,
    input=>input.rows[62].record.events=[],
    input=>delete input.rows[30].record.date_end,
    input=>[input.rows[62].record,input.rows[64].record]=[input.rows[64].record,input.rows[62].record]
  ]) {
    const modified = JSON.parse(text);
    modify(modified);
    assert.equal(p.recover(receipt,JSON.stringify(modified)),null);
  }
});
