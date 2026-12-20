// Q07.06. Deterministic in-memory event order, no browser, timers or online permissions.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {extractBaseline} from '../scripts/baseline-data.mjs';

const source = readFileSync(new URL('../site/index.html', import.meta.url), 'utf8');
const events = extractBaseline(source).GLOBAL_EVENTS.value
  .map(({y, r, e}, slot) => ({slot, y, r, e})).filter(row => row.y === 1871);
const initial = {project:'A', account:'reader', session:'one', kind:'draft',
  dataset:'GLOBAL_EVENTS', version:'1', language:'zh', year:1871};
const otherSession = {...initial, session:'two'};
const otherProject = {...initial, project:'B'};
const released = {...initial, kind:'members'};
const otherAccount = {...initial, account:'peer', session:'three'};
const grantKey = q => JSON.stringify([q.project, q.account, q.kind, 'read']);
const loginKey = q => JSON.stringify([q.account, q.session]);
const identity = q => JSON.stringify([grantKey(q),loginKey(q),q.dataset,q.version,q.language,q.year]);

function experiment() {
  // The same resource grant applies to both sessions. A login can expire independently.
  const grants = new Map(), logins = new Map(), inventory = new Map();
  for (const q of [initial, otherSession, otherProject, released, otherAccount]) {
    grants.set(grantKey(q), {allowed:true, revision:1});
    logins.set(loginKey(q), {allowed:true, revision:1});
    inventory.set(identity(q), q.project === 'A' ? events : events.filter(row => row.r === '欧洲'));
  }
  let reachable = true;
  function change(map, key, allowed) {
    const prior = map.get(key);
    if (!prior) throw Error('unknown scope');
    if (prior.allowed !== allowed) map.set(key, {allowed, revision:prior.revision+1});
  }
  function proof(q) {
    const grant = grants.get(grantKey(q)), login = logins.get(loginKey(q));
    if (!reachable || !grant?.allowed || !login?.allowed || !inventory.has(identity(q))) return;
    return JSON.stringify([identity(q), grant.revision, login.revision]);
  }
  function page(scope) {
    const q = {...scope};
    let visible = true, connected = true, pinned, generation = 0, frame = null;
    let review = 0, waiting = false;
    function clear() {
      generation++;
      review++;
      waiting = false;
      pinned = undefined;
      frame = null;
    }
    function valid() {
      if (visible && connected && pinned && proof(q) === pinned) return true;
      clear();
      return false;
    }
    function select() {
      clear();
      if (visible && connected) pinned = proof(q);
      return !!pinned;
    }
    function begin() {
      if (!valid()) throw Error('unverified');
      const epoch = ++generation, request = identity(q);
      const result = structuredClone(inventory.get(request));
      let settled = false;
      return (success = true, received = request) => {
        if (settled || epoch !== generation) return;
        settled = true;
        if (!valid() || !success || received !== request) return clear();
        frame = {rows:result, count:result.length, titles:result.map(row => row.e)};
      };
    }
    function recheck() {
      // Hide even while an independent check remains unanswered.
      if (!valid()) return () => {};
      const then = proof(q), epoch = ++review;
      waiting = true;
      let settled = false;
      return (success = true) => {
        if (settled || epoch !== review) return;
        settled = true;
        if (!success || !then || then !== pinned || !valid()) return clear();
        waiting = false;
      };
    }
    return {
      select, begin, recheck,
      // Only test instrumentation looks at previously painted content without a read check.
      painted:() => waiting ? null : structuredClone(frame),
      read:() => valid() && !waiting ? structuredClone(frame) : null,
      notice(key) {
        if (key === grantKey(q) || key === loginKey(q)) valid();
      },
      hide() {visible = false; clear();},
      show() {visible = true; clear();},
      disconnect() {connected = false; clear();},
      reconnect() {connected = true; clear();},
    };
  }
  return {
    page,
    grant(q, allowed) {change(grants, grantKey(q), allowed);},
    login(q, allowed) {change(logins, loginKey(q), allowed);},
    authority(available) {reachable = available;},
  };
}

function load(page) {
  assert.equal(page.select(), true);
  page.begin()();
  return page;
}

test('1871 source positions survive distinct project selections with the same event and year', () => {
  assert.deepEqual(events.map(row => row.slot), [185,186,187]);
  assert.equal(events[2].e, '巴黎公社——三月至五月——梯也尔血腥镇压');
  const x = experiment(), a = load(x.page(initial)), b = load(x.page(otherProject));
  assert.deepEqual(a.read(), {rows:events, count:3, titles:events.map(row => row.e)});
  assert.deepEqual(b.read().rows.map(row => row.slot), [185,187]);
  assert.equal(b.read().count, 2);
  a.begin()(true, identity(otherProject));
  assert.equal(a.painted(), null);
  assert.equal(b.read().count, 2);
  assert.equal(x.page({...initial, account:'peer'}).select(), false);
});

test('a missed notice leaves the last frame on an idle page until a check actually runs', () => {
  const x = experiment(), a = load(x.page(initial)), idle = load(x.page(otherSession));
  const unaffected = [otherProject, released, otherAccount].map(q => load(x.page(q)));
  x.grant(initial, false);
  a.notice(grantKey(initial));
  assert.equal(a.painted(), null);
  assert.equal(idle.painted().count, 3); // observed limitation, not permission to use this frame
  const finish = idle.recheck();
  assert.equal(idle.painted(), null);
  finish();
  assert.equal(idle.painted(), null);
  assert.throws(idle.begin, /unverified/);
  for (const p of unaffected) p.notice(grantKey(initial));
  assert.deepEqual(unaffected.map(p => p.read().count), [2,3,3]);
});

test('every use checks the current scope even when the idle check has not run', () => {
  for (const action of ['read','start','complete']) {
    const x = experiment(), a = load(x.page(initial)), late = a.begin();
    x.grant(initial, false);
    if (action === 'read') assert.equal(a.read(), null);
    if (action === 'start') assert.throws(a.begin, /unverified/);
    if (action === 'complete') late();
    assert.equal(a.painted(), null);
  }
});

test('regrant after two lost notices cannot revive a frame or pending work', () => {
  const x = experiment(), a = load(x.page(initial)), b = load(x.page(otherSession));
  const late = a.begin();
  x.grant(initial, false);
  x.grant(initial, true);
  b.recheck()();
  late();
  for (const p of [a,b]) {
    p.notice(grantKey(initial));
    assert.equal(p.painted(), null);
    assert.throws(p.begin, /unverified/);
    load(p);
    assert.equal(p.read().count, 3);
  }
});

test('late check replies cannot replace a newer decision or interfere after explicit reselection', () => {
  for (const success of [true,false]) {
    const x = experiment(), a = load(x.page(initial));
    const old = a.recheck();
    x.grant(initial, false);
    x.grant(initial, true);
    load(a);
    old(success);
    assert.equal(a.read().count, 3);
    const pending = a.recheck();
    x.grant(initial, false);
    pending(success);
    assert.equal(a.painted(), null);
  }
});

test('hidden and restored pages require a fresh choice and fresh data', () => {
  const x = experiment(), a = load(x.page(initial));
  const late = a.begin();
  a.hide();
  assert.equal(a.painted(), null);
  assert.equal(a.select(), false);
  x.grant(initial, false);
  a.show();
  late();
  assert.equal(a.select(), false);
  x.grant(initial, true);
  a.notice(grantKey(initial));
  assert.equal(a.painted(), null);
  assert.equal(a.select(), true);
  assert.equal(a.read(), null);
  a.begin()();
  assert.equal(a.read().count, 3);
});

test('expiry in one session clears only that login across its projects', () => {
  const x = experiment();
  const pages = [initial, otherSession, otherProject, released, otherAccount].map(q => load(x.page(q)));
  x.login(initial, false);
  for (const p of pages) p.notice(loginKey(initial));
  assert.deepEqual(pages.map(p => p.painted()?.count), [undefined,3,undefined,undefined,3]);
  x.login(initial, true);
  assert.throws(pages[0].begin, /unverified/);
  assert.equal(load(pages[0]).read().count, 3);
});

test('an unavailable authority, an interrupted check and disconnect do not allow reuse', () => {
  const x = experiment(), a = load(x.page(initial));
  a.recheck()();
  assert.equal(a.read().count, 3);
  x.authority(false);
  const interrupted = a.recheck();
  assert.equal(a.painted(), null);
  x.authority(true);
  interrupted();
  assert.throws(a.begin, /unverified/);
  load(a);
  const delayed = a.recheck();
  a.disconnect();
  assert.equal(a.select(), false);
  a.reconnect();
  delayed();
  assert.equal(a.painted(), null);
  assert.throws(a.begin, /unverified/);
});

test('overlapping checks hide one retained frame until the newest check succeeds', () => {
  for (const newestFirst of [true, false]) {
    const a = load(experiment().page(initial));
    const first = a.recheck(), last = a.recheck();
    assert.equal(a.painted(), null);
    if (newestFirst) {
      last();
      first(false);
    } else {
      first();
      assert.equal(a.read(), null);
      last();
    }
    assert.equal(a.read().count, 3);
  }
  const x = experiment(), a = load(x.page(initial));
  const old = a.recheck(), latest = a.recheck();
  latest(false);
  old();
  assert.equal(a.read(), null);
  assert.throws(a.begin, /unverified/);
});

test('fresh data and independent checks can finish in either order without leaking or losing rows', () => {
  for (const checkFirst of [true, false]) {
    for (const revoke of [true, false]) {
      const x = experiment(), a = x.page(initial);
      assert.ok(a.select());
      const request = a.begin(), check = a.recheck();
      const [early, late] = checkFirst ? [check, request] : [request, check];
      early();
      assert.equal(a.painted(), null);
      if (revoke) x.grant(initial, false);
      late();
      if (revoke) assert.equal(a.painted(), null);
      else assert.deepEqual(a.read().rows, events);
    }
  }
});
