// Q02-S07.03. Read an existing local export; never overwrite the user's copy.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {extractBaseline, checkBaseline} from '../scripts/baseline-data.mjs';

const read = file => readFileSync(new URL('../'+file,import.meta.url));
const original = read('site/index.html');
const html = original.toString('utf8');
const report = JSON.parse(read('.local-data/baseline-data.json'));
assert.equal(report.source,'site/index.html');
assert.equal(report.sha256,createHash('sha256').update(original).digest('hex'));
const extracted = extractBaseline(html);
assert.deepEqual(report.summary,checkBaseline(extracted));
assert.deepEqual(report.datasets,{...extracted});
const lines = html.split('\n');
for (const [name, dataset] of Object.entries(report.datasets)) {
  assert.ok(new RegExp('^\\s*var\\s+'+name+'\\s*=').test(lines[dataset.line-1]),name);
}
console.log('Verified original bytes, 44 exported datasets, declaration lines and summary');
const value = k => report.datasets[k].value;
const kinds = ['ROUTES','TRADE_ROUTES','CULTURE_ROUTES',
  'MARKERS','PERIODIZATION_MARKERS','NONCOMBATANT_MARKERS'];
function inventory(prefix) {
  const keys = new Map(), classes = new Map(), routes = new Set();
  let rows = 0;
  for (const kind of kinds) {
    for (const {id} of value(prefix+kind)) {
      assert.ok(typeof id==='string' && id.trim());
      rows++;
      const key = kind+'/'+id;
      keys.set(key,(keys.get(key)??0)+1);
      if (!classes.has(id)) classes.set(id,new Set());
      classes.get(id).add(kind);
      if (kind.endsWith('ROUTES')) routes.add(id);
    }
  }
  return {keys, classes, routes, rows};
}
const base = inventory('');
const repeated = new Map([
  ['MARKERS/panjdeh_1885_mk',2],['MARKERS/st_petersburg_1907_mk',2],
  ['PERIODIZATION_MARKERS/period_sergeev_1856',3],
  ['PERIODIZATION_MARKERS/period_panjdeh_1885',2]
]);
const cross = ['gujrat_1849','miani_1843','sobraon_1846'];
const expectedTitles = ['vorontsov_dargo_1845','hedin_central_asia_1890','dunmore_pamir_1892',
  'grombchevsky_pamir_1885','qing_pamir_defense_1889','bonvalot_pamir_1886','olufsen_pamir_1898'];
assert.equal(value('syncPairs').length,4);
assert.equal(new Set(value('PERIODS').map(p=>p.id)).size,6);
assert.deepEqual(value('PERIODS').map(p=>p.id),value('PERIOD_OVERVIEWS').map(p=>p.id));
assert.ok(value('boundaryGeoJSON').features.every(f=>!Object.hasOwn(f,'id') && !Object.hasOwn(f.properties,'id')));
for (const prefix of ['','TW_','EN_','RU_']) {
  const partial = prefix==='RU_';
  const {keys,classes,routes,rows} = inventory(prefix);
  assert.equal(rows,partial?30:331);
  assert.equal(classes.size,partial?30:323);
  if (!partial) assert.deepEqual(keys,base.keys);
  for (const [key,count] of keys) assert.ok(count<=base.keys.get(key),prefix+key);
  assert.deepEqual(new Map([...keys].filter(([,n])=>n>1)),partial?new Map():repeated);
  assert.deepEqual([...classes].filter(([,k])=>k.size>1).map(([id])=>id).sort(),partial?[]:cross);
  const groups = value(prefix+'WAYPOINTS');
  for (const kind of ['WAYPOINTS','GLOBAL_EVENTS','pipMaps']) {
    assert.ok(Object.values(value(prefix+kind)).flat().every(row=>!Object.hasOwn(row,'id')));
  }
  assert.equal(Object.keys(groups).length,partial?11:117);
  for (const [id,points] of Object.entries(groups)) {
    assert.ok(routes.has(id),id);
    assert.equal(points.length,value('WAYPOINTS')[id].length);
  }
  assert.equal(Object.values(groups).flat().length,partial?57:509);
  for (const pair of value('syncPairs')) {
    assert.equal(pair.length,2);
    for (const id of pair) assert.ok(routes.has(id),prefix+id);
  }
  const refs=value(prefix+'routeMapRefs'), ids=Object.keys(refs).sort();
  assert.equal(ids.length,180);
  assert.deepEqual(ids,Object.keys(value('routeMapRefs')).sort());
  const missing=ids.filter(id=>!base.routes.has(id));
  const untranslated=ids.filter(id=>base.routes.has(id)&&!routes.has(id));
  const local=ids.filter(id=>routes.has(id));
  assert.deepEqual(missing,['vorontsov_dargo_1845']);
  assert.deepEqual([local.length,untranslated.length],partial?[11,168]:[179,0]);
  const titles=new Set(value(prefix+'pipMaps').map(m=>m.title));
  const unmatched=ids.filter(id=>!titles.has(refs[id]));
  assert.deepEqual(unmatched,[...expectedTitles].sort());
  console.log(prefix||'ZH', {rows,distinctIDs:classes.size,local:local.length,
    untranslated:untranslated.length,missing,unmatchedTitles:unmatched.length});
}
