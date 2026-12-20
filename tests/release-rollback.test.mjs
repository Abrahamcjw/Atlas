// Q10-S02. In-memory public release experiment, no hosting or real permissions.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {extractBaseline} from '../scripts/baseline-data.mjs';

const html = readFileSync(new URL('../site/index.html', import.meta.url), 'utf8');
const routes = extractBaseline(html).TRADE_ROUTES.value;
const [orenburg, bombay, herat] = routes.slice(0, 3).map(r => r.id);
const v1 = [orenburg, bombay], v2 = [orenburg, herat];
const digest = text => createHash('sha256').update(text).digest('hex');
const owner = 'A-owner';
const absent = {status:404, body:null};

// Only three preapproved source rows and four fields, not a generic export.
function project() {
  const archive = new Map(), online = new Map(), banned = new Set(), used = new Set();
  const permitted = new Set([orenburg, bombay, herat]);
  const members = new Set([owner, 'editor']);
  let current, revision = 0, policy = 0, visible = true, responsible = owner;
  function stage(id, ids) {
    if (used.has(id) || !/^v[1-9][0-9]*$/.test(id)) throw Error('version');
    if (!ids.length || new Set(ids).size !== ids.length ||
        ids.some(key => !permitted.has(key) || banned.has(key))) throw Error('ineligible');
    const detail = ids.map(key => {
      const {id, name, year_start, year_end} = routes.find(row => row.id === key);
      return {id, name, year_start, year_end};
    });
    const files = new Map();
    const path = '/A/releases/' + id + '/';
    function part(kind, rows) {
      const body = JSON.stringify({project:'A', id, kind, rows});
      const hash = digest(body);
      const url = path + 'zh-trade-' + kind + '-' + hash + '.json';
      files.set(url, body);
      return {url, hash};
    }
    const parts = {index:part('index', [...ids]), detail:part('detail', detail)};
    const manifest = path + 'manifest.json';
    const body = JSON.stringify({project:'A', id, parts});
    files.set(manifest, body);
    // Model a private, independent inventory. Never accept a scope from returned bytes.
    const pin = Object.freeze({id, manifest, hash:digest(body), keys:Object.freeze([...ids])});
    archive.set(id, {pin, files});
    used.add(id);
    return {files, manifest, ...parts}; // test fixture for upload and fault injection
  }
  function inspect(id) {
    const entry = archive.get(id);
    if (!entry || entry.pin.keys.some(k => banned.has(k))) throw Error('rebuild');
    const {pin, files} = entry;
    if (pin.keys.some(k => !permitted.has(k))) throw Error('ineligible');
    const body = files.get(pin.manifest);
    if (!body || digest(body) !== pin.hash || files.size !== 3) throw Error('integrity');
    const {parts} = JSON.parse(body);
    for (const {url, hash} of Object.values(parts)) {
      if (!files.has(url) || digest(files.get(url)) !== hash) throw Error('integrity');
    }
    return {pin, parts, files};
  }
  function prepare(id, actor) {
    const epoch = revision, grant = policy;
    function check() {
      if (!members.has(actor) || actor !== responsible || !visible) throw Error('denied');
      const {pin} = inspect(id);
      if (epoch !== revision || policy !== grant) throw Error('stale');
      return pin;
    }
    check();
    return confirmed => {
      if (confirmed !== true) throw Error('approval');
      const pin = check(); // recheck at switch, including rollback
      if (!online.has(id)) online.set(id, revision);
      current = pin;
      revision++;
    };
  }
  function withdraw(id, actor, remove = false) {
    if (!members.has(actor) || actor !== responsible) throw Error('denied');
    online.delete(id);
    if (current?.id === id) current = undefined;
    if (remove) archive.delete(id); // ID remains reserved in used
    revision++;
    policy++;
  }
  function read(id, path, who) {
    if (!online.has(id) || (!visible && !members.has(who))) return absent;
    try {
      const {files} = inspect(id);
      return files.has(path) ? {status:200, body:files.get(path)} : absent;
    } catch {
      return absent;
    }
  }
  function open(who, id = current?.id) {
    const pin = archive.get(id)?.pin, activation = online.get(id), wasPublic = visible;
    const manifest = pin && read(id, pin.manifest, who).body;
    if (!manifest || digest(manifest) !== pin.hash) throw Error('unavailable');
    const parts = JSON.parse(manifest).parts;
    let stopped = false;
    return {
      year:1828,
      get(kind, incoming = parts[kind]?.url) {
        const expected = parts[kind];
        const {body} = read(id, incoming, who);
        if (stopped || online.get(id) !== activation || wasPublic !== visible || !body || !expected ||
            expected.url !== incoming || digest(body) !== expected.hash) {
          stopped = true;
          throw Error('stop');
        }
        return JSON.parse(body).rows;
      },
    };
  }
  return {
    stage, prepare, withdraw, read, open,
    get current() {return current?.id;},
    // Independent changes at the simulated authority, never grants supplied by readers.
    transfer(actor) {
      if (!members.has(actor)) throw Error('denied');
      responsible = actor;
      policy++;
    },
    restrict() {visible = false; policy++;},
    removeMember(name) {members.delete(name); policy++;},
    revoke(key) {permitted.delete(key); policy++;},
    ban(key) {banned.add(key); policy++;},
  };
}

function setup() {
  const p = project();
  const old = p.stage('v1', v1);
  p.prepare('v1', owner)(true);
  const next = p.stage('v2', v2);
  return {p, old, next};
}

test('staging is private, an incomplete or extra upload cannot replace the entry', () => {
  assert.deepEqual(v1, ['trade_orenburg_bukhara', 'trade_bombay_bushire']);
  assert.equal(herat, 'trade_bukhara_herat_persia');
  const {p, next} = setup();
  assert.deepEqual(p.read('v2', next.manifest), absent);
  assert.throws(() => p.stage('v1', v2), /version/);
  assert.throws(() => p.stage('v3', [orenburg, 'draft']), /ineligible/);
  next.files.set('sample.xlsx', 'test');
  assert.throws(() => p.prepare('v2', owner), /integrity/);
  next.files.delete('sample.xlsx');
  const commit = p.prepare('v2', owner);
  next.files.delete(next.detail.url);
  assert.throws(() => commit(true), /integrity/);
  assert.equal(p.current, 'v1');
});

test('old session retains its approved release, an explicit mixed request stops it', () => {
  const {p, next} = setup();
  const oldReader = p.open();
  assert.deepEqual(oldReader.get('index'), v1);
  p.prepare('v2', owner)(true);
  assert.deepEqual(p.open().get('index'), v2);
  const rows = oldReader.get('detail');
  assert.deepEqual(rows.map(row => row.id), v1);
  assert.equal(rows[1].name, '孟买-布什尔海上贸易线');
  assert.equal(rows[1].year_end, oldReader.year);
  assert.throws(() => oldReader.get('detail', next.detail.url), /stop/);
  assert.throws(() => oldReader.get('detail'), /stop/);
  assert.equal(oldReader.year, 1828);
});

test('wrong bytes, missing chunks and a replacement manifest invalidate a pinned read', () => {
  for (const fault of ['missing', 'manifest', 'bytes']) {
    const {p, old, next} = setup();
    const reader = p.open();
    reader.get('index');
    p.prepare('v2', owner)(true);
    if (fault === 'missing') old.files.delete(old.detail.url);
    if (fault === 'manifest') old.files.set(old.manifest, next.files.get(next.manifest));
    if (fault === 'bytes') old.files.set(old.detail.url, next.files.get(next.detail.url));
    assert.throws(() => reader.get('detail'), /stop/);
    assert.throws(() => p.prepare('v1', owner), /integrity/);
    assert.equal(p.current, 'v2');
  }
});

test('current authority and entry are checked at switch, including competing decisions', () => {
  for (const actor of ['editor', 'B-owner', undefined]) {
    const {p} = setup();
    assert.throws(() => p.prepare('v2', actor), /denied/);
    assert.throws(() => p.withdraw('v1', actor), /denied/);
    if (actor !== 'editor') assert.throws(() => p.transfer(actor), /denied/);
  }
  const unavailable = setup().p;
  unavailable.removeMember(owner);
  assert.throws(() => unavailable.prepare('v2', owner), /denied/);
  assert.throws(() => unavailable.withdraw('v1', owner), /denied/);
  for (const change of [p => p.transfer('editor'), p => p.restrict(),
    p => p.revoke(herat), p => p.ban(herat)]) {
    const {p} = setup();
    const commit = p.prepare('v2', owner);
    change(p);
    assert.throws(() => commit(true), /denied|ineligible|rebuild/);
    assert.equal(p.current, 'v1');
  }
  const {p} = setup();
  const stale = p.prepare('v2', owner);
  p.prepare('v2', owner)(true);
  p.prepare('v1', owner)(true);
  assert.throws(() => stale(true), /stale/);
});

test('members-only access applies to a manifest, both parts and the existing session', () => {
  const {p, old} = setup();
  const reader = p.open();
  p.restrict();
  assert.throws(() => reader.get('detail'), /stop/);
  const member = p.open('editor');
  assert.deepEqual(member.get('index'), v1);
  for (const path of old.files.keys()) {
    assert.deepEqual(p.read('v1', path), absent);
    assert.deepEqual(p.read('v1', path, 'B-owner'), absent);
    assert.equal(p.read('v1', path, 'editor').status, 200);
  }
  p.removeMember('editor');
  assert.throws(() => member.get('detail'), /stop/);
  assert.deepEqual(p.read('v1', old.detail.url, 'editor'), absent);
});

test('ordinary delisting blocks links until an eligible, intact release is approved again', () => {
  const {p, old} = setup();
  const reader = p.open();
  const idle = p.open();
  p.prepare('v2', owner)(true);
  const unaffected = p.open();
  p.withdraw('v1', owner);
  for (const path of old.files.keys()) assert.deepEqual(p.read('v1', path), absent);
  assert.throws(() => p.open(undefined, 'v1'), /unavailable/);
  assert.throws(() => reader.get('detail'), /stop/);
  p.prepare('v1', owner)(true);
  assert.deepEqual(p.open().get('index'), v1);
  assert.throws(() => reader.get('index'), /stop/);
  assert.throws(() => idle.get('index'), /stop/);
  assert.deepEqual(unaffected.get('index'), v2);
});

test('a ban blocks every affected version, including an approved target before switch', () => {
  const {p, old} = setup();
  const reader = p.open();
  p.prepare('v2', owner)(true);
  const rollback = p.prepare('v1', owner);
  const unaffected = p.open();
  assert.deepEqual(unaffected.get('index'), v2);
  p.ban(bombay);
  assert.throws(() => rollback(true), /rebuild/);
  assert.throws(() => reader.get('detail'), /stop/);
  assert.deepEqual(p.read('v1', old.manifest), absent);
  assert.deepEqual(p.open().get('index'), v2);
  assert.deepEqual(unaffected.get('detail').map(row => row.id), v2);
  assert.throws(() => p.stage('v3', v1), /ineligible/);
});

test('withdrawal followed by a permanent ban or removal requires a new approved version', () => {
  for (const remove of [false, true]) {
    const {p, old} = setup();
    p.prepare('v2', owner)(true);
    p.withdraw('v1', owner, remove);
    if (!remove) p.ban(bombay);
    assert.throws(() => p.prepare('v1', owner), /rebuild/);
    assert.throws(() => p.stage('v1', [orenburg]), /version/);
    const rebuilt = p.stage('v3', [orenburg]); // explicitly supplied replacement selection
    const publish = p.prepare('v3', owner);
    assert.throws(() => publish(false), /approval/);
    assert.equal(p.current, 'v2');
    publish(true);
    assert.equal(p.current, 'v3');
    assert.deepEqual(p.open().get('index'), [orenburg]);
    assert.deepEqual(p.open().get('detail').map(row => row.id), [orenburg]);
    for (const body of rebuilt.files.values()) assert.ok(!body.includes(bombay));
    for (const path of old.files.keys()) assert.deepEqual(p.read('v1', path), absent);
  }
});
