// Q04-S01/S05. One pre-authorized snapshot. All decisions and editions are simulated.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {extractBaseline} from '../scripts/baseline-data.mjs';

const html = readFileSync(new URL('../site/index.html', import.meta.url), 'utf8');
const snapshot = createHash('sha256').update(html).digest('hex');
const source = extractBaseline(html);
const refs = new Map();
for (const table of ['ROUTES','TRADE_ROUTES','CULTURE_ROUTES',
  'MARKERS','NONCOMBATANT_MARKERS','PERIODIZATION_MARKERS']) {
  source[table].value.forEach((row, i) => row.references.forEach((text, k) => {
    const key = JSON.stringify([snapshot,table,i,k]);
    refs.set(key, Object.freeze({key, id:row.id, text}));
  }));
}
const all = [...refs.values()];
const greaves = all.find(r => r.id === 'pottinger_route' && r.text.startsWith('Greaves'));
// One additional traditional Chinese occurrence, outside the six-table inventory.
const twIndex = source.TW_ROUTES.value.findIndex(r => r.id === greaves.id);
const twRow = source.TW_ROUTES.value[twIndex];
const twSlot = twRow.references.indexOf(greaves.text);
const twKey = JSON.stringify([snapshot,'TW_ROUTES',twIndex,twSlot]);
const tw = Object.freeze({key:twKey, id:twRow.id, text:twRow.references[twSlot]});
refs.set(twKey, tw);
const bitis = all.find(r => r.id === 'paskevich' && r.text.startsWith('Bitis'));
const morrison = all.find(r => r.id === 'ionov_pamir_1891_94' && r.text.startsWith('Morrison'));
const hints = text => [...text.matchAll(/\bpp\.\s*\d+\s*[-–]\s*\d+/gi)].map(m => m[0]);

// An author selects an edition for one claim at one occurrence. A new selection
// starts a new revision even when returning to a previously selected edition.
function trial() {
  const editions = new Set(['mock-A','mock-B']);
  const revisions = [];
  const read = index => structuredClone(revisions[index]);
  function select(ref, claim, edition = null) {
    assert.deepEqual(refs.get(ref.key), ref, 'source mismatch');
    assert.ok(typeof claim === 'string' && claim.trim(), 'missing claim');
    assert.ok(edition === null || editions.has(edition), 'unverified edition');
    return revisions.push({key:ref.key, claim, edition, locations:[]}) - 1;
  }
  function confirm(index, evidence) {
    const row = read(index);
    assert.ok(row && row.edition, 'unknown edition');
    const {key, claim, edition, label, value, reason, author} = evidence;
    assert.equal(index, revisions.findLastIndex(r => r.key === row.key && r.claim === row.claim),
      'stale revision');
    assert.deepEqual([key,claim,edition], [row.key,row.claim,row.edition], 'wrong target');
    assert.equal(evidence.revision, index, 'stale evidence');
    assert.equal(author, 'mock-author');
    assert.ok(['page','chapter','archive'].includes(label) &&
      [value,reason].every(s => typeof s === 'string' && s.trim()), 'missing evidence');
    row.locations.push({label,value,reason,author});
    return revisions.push(row) - 1;
  }
  return {read,select,confirm};
}

const evidence = {key:morrison.key, claim:'mock-claim', edition:'mock-A', revision:0, label:'page',
  value:'模拟页甲', reason:'模拟查阅甲版', author:'mock-author'};

test('Q04-S05 pp. ranges are hints only, including chapter notes and arrows', () => {
  assert.equal(all.length, 1142);
  assert.equal(all.filter(r => hints(r.text).length).length, 15);
  assert.deepEqual([greaves,bitis,morrison].map(r => hints(r.text)),
    [['pp. 90–102'],['pp. 189–273'],['pp.495–512']]);
  const t = trial();
  for (const ref of all) {
    const row = t.read(t.select(ref, 'mock-claim'));
    assert.equal(row.edition, null);
    assert.deepEqual(row.locations, []);
    assert.equal(refs.get(row.key).text, ref.text);
  }
});

test('Q04-S05 unknown versions retain raw text and cannot verify a pinpoint', () => {
  const t = trial();
  const index = t.select(morrison, evidence.claim);
  assert.throws(() => t.confirm(index, evidence), /unknown edition/);
  assert.throws(() => t.select(morrison, evidence.claim, '2020'), /unverified edition/);
  assert.throws(() => t.select({...morrison,text:'edited'}, evidence.claim), /source mismatch/);
  assert.throws(() => t.select({...morrison,key:'other snapshot'}, evidence.claim), /source mismatch/);
  assert.deepEqual(t.read(index).locations, []);
});

test('Q04-S05 reject mismatched occurrence, claim, edition or missing attribution', () => {
  const t = trial();
  const index = t.select(morrison, evidence.claim, evidence.edition);
  for (const patch of [{key:bitis.key}, {claim:'other'}, {edition:'mock-B'},
    {label:''}, {value:' '}, {reason:null}, {author:'machine'}]) {
    assert.throws(() => t.confirm(index, {...evidence,...patch}), assert.AssertionError);
  }
  assert.equal(t.confirm(index, evidence), index+1);
});

test('Q04-S05 switching editions, including A to B to A, requires fresh verification', () => {
  const t = trial();
  const a = t.confirm(t.select(morrison, evidence.claim, 'mock-A'), evidence);
  const b = t.select(morrison, evidence.claim, 'mock-B');
  assert.deepEqual(t.read(b).locations, []);
  const verifiedB = t.confirm(b, {...evidence,revision:b,edition:'mock-B',value:'模拟页乙',reason:'模拟查阅乙版'});
  const again = t.select(morrison, evidence.claim, 'mock-A');
  assert.throws(() => t.confirm(a, evidence), /stale revision/);
  assert.throws(() => t.confirm(again, evidence), /stale evidence/);
  assert.deepEqual(t.read(again).locations, []);
  const checked = t.confirm(again, {...evidence, revision:again, reason:'模拟重新核查甲版'});
  assert.equal(t.read(checked).locations[0].value, evidence.value);
  assert.equal(t.read(a).locations[0].value, '模拟页甲');
  assert.equal(t.read(verifiedB).locations[0].value, '模拟页乙');
});

test('Q04-S05 multiple positions on one claim do not transfer to another', () => {
  const t = trial();
  const a = t.confirm(t.select(morrison, evidence.claim, evidence.edition), evidence);
  const b = t.select(morrison, 'other', evidence.edition);
  const c = t.confirm(a, {...evidence,revision:a,label:'chapter',value:'模拟章'});
  assert.deepEqual(t.read(c).locations.map(x => x.label), ['page','chapter']);
  assert.deepEqual(t.read(b).locations, []);
  assert.equal(t.read(a).locations.length, 1);
});

test('Q04-S05 identical text and route ID in two languages do not share a locator', () => {
  const t = trial();
  assert.equal(tw.text, greaves.text);
  assert.notEqual(tw.key, greaves.key);
  const first = t.select(greaves, evidence.claim, evidence.edition);
  const second = t.select(tw, evidence.claim, evidence.edition);
  const proof = {...evidence, key:greaves.key};
  const verified = t.confirm(first, proof);
  assert.throws(() => t.confirm(second, proof), /wrong target/);
  assert.deepEqual(t.read(second).locations, []);
  assert.equal(t.read(verified).locations.length, 1);
});
