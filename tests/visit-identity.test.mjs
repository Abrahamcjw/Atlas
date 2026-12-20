// Q02-S01/S04. All object IDs, revisions and decisions below are test fixtures.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {extractBaseline} from '../scripts/baseline-data.mjs';

const html = readFileSync(new URL('../site/index.html', import.meta.url),'utf8');
const snapshot = createHash('sha256').update(html).digest('hex');
const data = extractBaseline(html);
const nodes = Object.entries(data.WAYPOINTS.value).flatMap(([route,points]) =>
  points.map((row,i) => ({
    source:JSON.stringify([snapshot,'WAYPOINTS',route,i]),
    legacy:'node_'+route+'_'+row.name, row
  })));
// Allocate fixture identities once, before any display or revision changes.
const originals = new Map(nodes.map(n=>[n.source,structuredClone(n.row)]));
const objects = new Map(nodes.map((n,i)=>['occurrence-'+i,n]));
const groups = Map.groupBy([...objects.keys()],id=>objects.get(id).legacy);
const tehran = groups.get('node_persian_constitutional_1906_德黑兰');
const fort = groups.get('node_bekovich_秋普卡拉甘');

test('legacy labels do not identify route occurrences or cross-category objects',()=>{
  assert.equal(nodes.length,509);
  assert.equal(originals.size,509);
  assert.equal(groups.size,507);
  assert.deepEqual([tehran.length,fort.length],[2,2]);
  const [a,b]=tehran.map(id=>objects.get(id).row);
  assert.deepEqual([a.lat,a.lon],[b.lat,b.lon]);
  assert.match(a.events[0],/1908/);
  assert.match(b.events[0],/1909/);
  assert.deepEqual(objects.get(fort[0]).row,objects.get(fort[1]).row);
  assert.notEqual(objects.get(fort[0]).source,objects.get(fort[1]).source);
  const legacy='sobraon_1846';
  const byType=['ROUTES','MARKERS'].flatMap(table=>data[table].value
    .filter(r=>r.id===legacy).map(r=>[table,r.id]));
  assert.deepEqual(byType,[['ROUTES',legacy],['MARKERS',legacy]]);
});

test('reordering and adding a revision preserve exact historical references',()=>{
  const history=new Map();
  function save(id,revision,note) {
    const key=JSON.stringify([id,revision]);
    if(history.has(key)) throw new Error('duplicate revision');
    history.set(key,{id,source:objects.get(id).source,note});
    return key;
  }
  const first=[...tehran,...fort].map(id=>save(id,1,''));
  const second=save(tehran[0],2,'synthetic annotation');
  const reordered=[first[3],first[1],second,first[2]];
  assert.throws(()=>save(tehran[0],1,'overwrite'),/duplicate revision/);
  assert.equal(history.get(first[0]).note,'');
  assert.equal(history.get(second).source,history.get(first[0]).source);
  assert.equal(new Set([...first,...reordered].map(k=>history.get(k).id)).size,4);
  for(const k of [...first,...reordered]) {
    const {id,source}=history.get(k);
    assert.deepEqual(originals.get(source),objects.get(id).row);
    assert.equal(source,objects.get(id).source);
  }
});

test('multiple themes and coincident points alone establish no visits',()=>{
  const themes=[tehran,[...fort,...tehran]];
  const membership=new Set(themes.flat());
  function counts(decisions) {
    const places=new Set(),visits=new Set();
    for(const {id,place,visit,confirmed} of decisions) {
      if(!membership.has(id) || !confirmed) continue;
      if(place) places.add(place);
      if(visit) visits.add(visit);
    }
    return [membership.size,places.size,visits.size];
  }
  const pending=[...membership].map(id=>({id,place:'P',visit:'V',confirmed:false}));
  assert.deepEqual(counts(pending),[4,0,0]);
  // Synthetic decisions exercise counting only. No claim about actual travel.
  const linked=tehran.map(id=>({id,place:'test-place',confirmed:true}));
  assert.deepEqual(counts(linked),[4,1,0]);
  const visits=linked.map((d,i)=>({...d,visit:'test-visit-'+i}));
  assert.deepEqual(counts([...visits,...visits,...pending]),[4,1,2]);
});

test('composition accepts shared children and rejects direct and indirect cycles',()=>{
  const children=new Map();
  function reaches(a,b) {
    return a===b || [...(children.get(a)??[])].some(c=>reaches(c,b));
  }
  function add(parent,child) {
    if(reaches(child,parent)) throw new Error('cycle');
    if(!children.has(parent)) children.set(parent,new Set());
    children.get(parent).add(child);
  }
  const route='persian_constitutional_1906';
  add(route,'test-segment');
  add('test-segment',tehran[0]);
  add('other-test-segment',tehran[0]);
  add('test-segment',tehran[0]);
  assert.equal(children.get('test-segment').size,1);
  assert.throws(()=>add(route,route),/cycle/);
  assert.throws(()=>add(tehran[0],route),/cycle/);
  assert.equal(reaches(tehran[0],route),false);
});
