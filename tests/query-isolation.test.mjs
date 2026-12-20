// Q07.06 / Q10. In-memory model only. No UI, network, real grants or published files.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {extractBaseline} from '../scripts/baseline-data.mjs';

const data = extractBaseline(readFileSync(new URL('../site/index.html',import.meta.url),'utf8'));
const route = data.TRADE_ROUTES.value.find(r=>r.id==='trade_bombay_bushire');
const travel = data.CULTURE_ROUTES.value.find(r=>r.id==='culture_travel_writing');
const initial = {
  project:'A', account:'reader', session:'one', access:'members', version:'v1', manifest:'m1',
  kind:'published', language:'zh', resource:'trade', year:1828,
};
const travelQuery = {...initial,kind:'draft',version:'revision-1',manifest:null,
  resource:'culture',year:1827};
const changes=[{project:'B'},{version:'v2'},{manifest:'m2'},{account:'reader2'},
  {kind:'draft'},{access:'public'},{language:'en'},{resource:'trade-detail'},{year:1829}];
const key = q=>JSON.stringify([q.project,q.account,q.session,q.access,q.kind,q.version,
  q.manifest,q.language,q.resource,q.year]);

// A tag is a probe for response order, not a change to source text.
function response(q,tag) {
  const record=q.resource==='culture' ? travel : route;
  return {identity:key(q),tag,ids:record.year_start<=q.year && q.year<=record.year_end ? [record.id] : []};
}

// One active read context. All consumers read the current result by identity.
// A switch or grant notification invalidates that context even on A -> B -> A.
function reader({notify=true}={}) {
  let scope={...initial}, generation=0, failure=null, pinned;
  const cache=new Map(), latest=new Map();
  // Test authority: only listed fixtures start readable. A synchronous lookup models
  // a trusted, current decision, never a revision supplied by a resource reply.
  const grants=new Map();
  const grantKey=q=>JSON.stringify([q.project,q.account,q.session,q.access,q.kind,
    q.version,q.resource,'read']);
  for(const q of [initial,...changes.map(delta=>({...initial,...delta})),
    {...initial,kind:'draft',version:'revision-1'},travelQuery,{...travelQuery,session:'two'}]) {
    const id=grantKey(q);
    grants.set(id,{id,allowed:true,revision:1});
  }
  let online=true;
  function decision(q) {
    const id=grantKey(q);
    return grants.get(id) ?? {id,allowed:false,revision:0};
  }
  const access={
    available:true,
    get allowed() {return decision(scope).allowed;},
    set allowed(value) {this.setGrant(scope,value);},
    setGrant(q,value) {
      const prior=decision(q);
      if(value===prior.allowed) return;
      grants.set(prior.id,{...prior,allowed:value,revision:prior.revision+1});
      if(notify && prior.id===grantKey(scope)) stop('denied');
    },
    disconnect() {online=false; stop('unverified');},
    reconnect() {online=true;},
  };
  function stop(reason) {
    generation++;
    pinned=undefined;
    failure=reason;
    cache.clear();
    latest.clear();
  }
  function lookup() {
    return online && access.available ? decision(scope) : undefined;
  }
  function verify(proof) {
    const current=lookup();
    if(!current || !proof) stop('unverified');
    else if(!current.allowed || !proof.allowed) stop('denied');
    else if(current.id!==proof.id || current.revision!==proof.revision) stop('changed');
    else return true;
    return false;
  }
  // Return a delayed completion to test a grant lookup crossing a disconnect,
  // a change of account or a second grant decision. Each reply is single-use.
  function beginSelection(next) {
    stop('unverified');
    scope={...next};
    const epoch=generation, proof=lookup();
    let settled=false;
    return ()=>{
      if(settled || epoch!==generation) return;
      settled=true;
      if(!verify(proof)) return;
      pinned=proof;
      failure=null;
    };
  }
  function select(next,allowed=true) {
    const complete=beginSelection(next);
    if(allowed) complete();
    else stop('denied');
  }
  select(initial);
  function authorized() {
    return !!pinned && verify(pinned);
  }
  function read(q) {
    return authorized() && key(q)===key(scope) ? structuredClone(cache.get(key(q))) : undefined;
  }
  function start() {
    if(!authorized()) throw Error('denied');
    const requested=key(scope), epoch=generation;
    const seq=(latest.get(requested)??0)+1;
    latest.set(requested,seq);
    const pending=Promise.withResolvers();
    const current=()=>epoch===generation && requested===key(scope) &&
      latest.get(requested)===seq && authorized();
    const done=pending.promise.then(value=>{
      if(!current()) return;
      // Represents validation of the returned resource and pinned manifest.
      if(value.identity!==requested) return stop('mismatch');
      cache.set(requested,structuredClone(value));
      failure=null;
    },status=>{
      if(!current()) return;
      if(status===401 || status===403) return stop('denied');
      if(status===404 || status===410) return stop('unavailable');
      cache.delete(requested);
      failure='failed';
    });
    return {...pending,done};
  }
  return {start,read,select,beginSelection,access,status:()=>failure,size:()=>cache.size};
}
async function load(c,q,tag) {
  const pending=c.start();
  pending.resolve(response(q,tag));
  await pending.done;
}

test('Q07.06 concurrent refresh ignores stale success and stale error for the same key',async()=>{
  const c=reader(), first=c.start(), second=c.start();
  await load(c,initial,'latest');
  first.resolve(response(initial,'older'));
  second.reject(403);
  await Promise.all([first.done,second.done]);
  assert.deepEqual(c.read(initial),response(initial,'latest'));
  assert.equal(c.status(),null);
  const clone=c.read(initial);
  clone.ids.length=0;
  assert.deepEqual(c.read(initial).ids,[route.id]);
  assert.equal(c.size(),1);
});

test('Q07.06 project, release, user, read scope and query changes isolate reads',async()=>{
  assert.deepEqual([route.year_start,route.year_end],[1763,1828]);
  for(const delta of changes) {
    const next={...initial,...delta},c=reader();
    await load(c,initial,'previous');
    assert.equal(c.read(next),undefined);
    const late=c.start();
    c.select(next);
    assert.equal(c.size(),0);
    await load(c,next,'current');
    late.resolve(response(initial,'late'));
    await late.done;
    assert.equal(c.read(initial),undefined);
    assert.deepEqual(c.read(next),response(next,'current'));
    if(delta.year) assert.deepEqual(c.read(next).ids,[]);
  }
});

test('Q07.06 returning to an identical context never revives a previous request',async()=>{
  for(const [next,allowed] of [[{...initial,project:'B'},true],[initial,false]]) {
    const c=reader(), late=c.start();
    c.select(next,allowed);
    if(!allowed) assert.throws(c.start,/denied/);
    c.select(initial,true);
    await load(c,initial,'new session');
    // Both requests have the same identity and sequence number.
    late.resolve(response(initial,'expired session'));
    await late.done;
    assert.equal(c.read(initial).tag,'new session');
  }
});

test('Q10 revoke and grant between reads invalidate cached and pending results',async()=>{
  const pending=reader();
  await load(pending,initial,'cached');
  const old=pending.start();
  pending.access.allowed=false;
  const onRevoke=pending.size();
  pending.access.allowed=true;
  old.resolve(response(initial,'obsolete'));
  await old.done;
  assert.deepEqual([onRevoke,pending.read(initial)?.tag,pending.status()],[0,undefined,'denied']);

  for(const outcome of ['success','error']) {
    const c=reader();
    await load(c,initial,'cached');
    const late=c.start();
    c.access.allowed=false;
    c.access.allowed=true;
    assert.equal(c.size(),0);
    assert.equal(c.status(),'denied');
    assert.equal(c.read(initial),undefined);
    assert.throws(c.start,/denied/);
    c.select(initial);
    assert.equal(c.read(initial),undefined);
    await load(c,initial,'new session');
    await load(c,initial,'fresh'); // Same key and second request in each session.
    if(outcome==='success') late.resolve(response(initial,'obsolete'));
    else late.reject(403);
    await late.done;
    assert.deepEqual(c.read(initial),response(initial,'fresh'));
    assert.equal(c.status(),null);
  }
});

test('Q10 without notifications, read and completion independently detect revoked draft access',async()=>{
  for(const checkAt of ['read','completion']) {
    const q={...initial,kind:'draft',version:'revision-1'},c=reader({notify:false});
    c.select(q);
    await load(c,q,'draft');
    const late=c.start();
    c.access.allowed=false;
    assert.equal(c.size(),1);
    if(checkAt==='read') {
      assert.equal(c.read(q),undefined);
      assert.equal(c.size(),0);
    }
    late.resolve(response(q,'stale draft'));
    await late.done;
    assert.equal(c.size(),0);
    assert.equal(c.status(),'denied');
    c.access.allowed=true;
    assert.throws(c.start,/denied/);
    c.select(initial);
    assert.equal(c.read(initial),undefined);
    await load(c,initial,'published');
    assert.equal(c.read(initial).tag,'published');
  }
});

test('Q10 missing, revoked or mismatched version never falls back to another version',async()=>{
  for(const [status,reason] of [[401,'denied'],[403,'denied'],[404,'unavailable'],
    [410,'unavailable'],[200,'mismatch'],[503,'failed']]) {
    const c=reader();
    await load(c,initial,'cached');
    const late=c.start(), current=c.start();
    if(status===200) current.resolve(response({...initial,manifest:'m2'},'wrong package'));
    else current.reject(status);
    await current.done;
    late.resolve(response(initial,'expired'));
    await late.done;
    assert.equal(c.status(),reason);
    assert.equal(c.read(initial),undefined);
    assert.equal(c.size(),0);
    if(status!==503) assert.throws(c.start,/denied/);
  }
});

test('Q07.06 missed revoke and regrant invalidate reads, new requests and both outcomes',async()=>{
  assert.deepEqual([travel.year_start,travel.year_end],[1815,1827]);
  for(const checkAt of ['read','start','success','error']) {
    const c=reader({notify:false});
    c.select(travelQuery);
    await load(c,travelQuery,'old');
    const late=c.start();
    c.access.allowed=false;
    c.access.allowed=true;
    assert.equal(c.size(),1); // No notification, no observation yet.
    if(checkAt==='read') assert.equal(c.read(travelQuery),undefined);
    if(checkAt==='start') assert.throws(c.start,/denied/);
    if(checkAt==='error') late.reject(503);
    else late.resolve(response(travelQuery,'obsolete'));
    await late.done;
    assert.equal(c.status(),'changed');
    assert.equal(c.size(),0);
    assert.throws(c.start,/denied/);
    c.select(travelQuery);
    assert.equal(c.read(travelQuery),undefined);
    await load(c,travelQuery,'authorized');
    assert.deepEqual(c.read(travelQuery).ids,[travel.id]);
  }
});

test('Q07.06 reconnect never revives a reader, even if the same rights are restored',async()=>{
  for(const mode of ['unchanged','revoked','restored']) {
    for(const outcome of ['success','error']) {
      const c=reader({notify:false});
      c.select(travelQuery);
      await load(c,travelQuery,'old');
      const late=c.start();
      c.access.disconnect();
      assert.equal(c.size(),0);
      assert.equal(c.read(travelQuery),undefined);
      c.select(travelQuery);
      assert.throws(c.start,/denied/);
      if(mode!=='unchanged') c.access.allowed=false;
      if(mode==='restored') c.access.allowed=true;
      c.access.reconnect();
      assert.throws(c.start,/denied/);
      c.select(travelQuery);
      if(mode==='revoked') {
        assert.equal(c.status(),'denied');
        assert.throws(c.start,/denied/);
        c.access.allowed=true;
        assert.throws(c.start,/denied/);
        c.select(travelQuery);
      }
      await load(c,travelQuery,'fresh');
      await load(c,travelQuery,'latest'); // Repeat the old request sequence.
      if(outcome==='success') late.resolve(response(travelQuery,'discard'));
      else late.reject(403);
      await late.done;
      assert.deepEqual(c.read(travelQuery),response(travelQuery,'latest'));
      assert.equal(c.status(),null);
    }
  }
});

test('Q07.06 an unavailable authority blocks cached, pending and newly selected reads',async()=>{
  for(const checkAt of ['read','completion','selection']) {
    const c=reader({notify:false});
    c.select(travelQuery);
    await load(c,travelQuery,'before failure');
    const late=c.start();
    c.access.available=false;
    if(checkAt==='read') assert.equal(c.read(travelQuery),undefined);
    if(checkAt==='selection') c.select(travelQuery);
    late.resolve(response(travelQuery,'obsolete'));
    await late.done;
    assert.equal(c.status(),'unverified');
    assert.equal(c.size(),0);
    c.access.available=true;
    assert.throws(c.start,/denied/);
    c.select(travelQuery);
    await load(c,travelQuery,'verified');
    assert.equal(c.read(travelQuery).tag,'verified');
  }
});

test('Q07.06 late authorization decisions cannot open or close another reading context',async()=>{
  const c=reader({notify:false});
  const missed=c.beginSelection(travelQuery);
  c.access.allowed=false;
  c.access.allowed=true;
  missed();
  assert.equal(c.status(),'changed');
  assert.throws(c.start,/denied/);
  const stale=c.beginSelection(travelQuery);
  c.access.disconnect();
  c.access.reconnect();
  stale();
  assert.throws(c.start,/denied/);
  c.access.allowed=false;
  const staleDenial=c.beginSelection(travelQuery);
  const fresh=c.beginSelection({...travelQuery,session:'two'});
  assert.throws(c.start,/denied/);
  fresh();
  const next={...travelQuery,session:'two'};
  await load(c,next,'new login');
  staleDenial();
  assert.equal(c.status(),null);
  assert.equal(c.read(travelQuery),undefined);
  assert.equal(c.read(next).tag,'new login');
});

test('Q07.06 a grant change is scoped to its project, account, session and resource',async()=>{
  const c=reader();
  c.select(travelQuery);
  await load(c,travelQuery,'authorized');
  for(const delta of [{project:'B'},{account:'other'},{session:'two'},{resource:'trade'},
    {kind:'published'},{version:'revision-2'}]) {
    const other={...travelQuery,...delta};
    c.access.setGrant(other,true);
    c.access.setGrant(other,false);
    assert.equal(c.read(travelQuery).tag,'authorized');
    c.select(other);
    assert.throws(c.start,/denied/);
    c.select(travelQuery);
    await load(c,travelQuery,'authorized');
  }
  c.select({...travelQuery,account:'unlisted'});
  assert.throws(c.start,/denied/);
});
