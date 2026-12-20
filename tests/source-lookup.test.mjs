// Q02-S07.02 reference checks. No writes, rendering or automatic merging.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {extractBaseline} from '../scripts/baseline-data.mjs';

const html = readFileSync(new URL('../site/index.html', import.meta.url),'utf8');
const snapshot = createHash('sha256').update(html).digest('hex');
const data = extractBaseline(html);
const languages = ['', 'TW_', 'EN_', 'RU_'];
const kinds = ['MARKERS','PERIODIZATION_MARKERS','NONCOMBATANT_MARKERS',
  'ROUTES','CULTURE_ROUTES','TRADE_ROUTES','GLOBAL_EVENTS','WAYPOINTS'];
const sources = languages.flatMap(lang => kinds.flatMap(kind => {
  const table = lang + kind;
  const value = data[table].value;
  const groups = kind === 'WAYPOINTS' ? Object.entries(value) : [[null,value]];
  return groups.flatMap(([parent,rows]) => rows.map((row,index) => ({
    snapshot,lang,kind,row,key:JSON.stringify([snapshot,table,parent,index])
  })));
}));

function resolve(rows,{version,lang,kind,id,key}) {
  const matches = rows.filter(s => s.snapshot === version && s.lang === lang &&
    (kind === undefined || s.kind === kind) &&
    (key !== undefined || Boolean(id)) && (key === undefined || s.key === key) &&
    (id === undefined || s.row.id === id));
  const status = !matches.length ? 'missing' : matches.length === 1 ? 'unique' : 'ambiguous';
  return {status,matches};
}

const pair = (a,b) => Number.isFinite(a) && Number.isFinite(b);
function located({kind,row}) {
  if (kind.endsWith('ROUTES')) return row.coords?.some(([a,b])=>pair(a,b)) ?? false;
  if (kind === 'GLOBAL_EVENTS') return [row.loc,...(row.locs ?? [])].some(p=>pair(p?.lat,p?.lng));
  return pair(row.lat,row.lon);
}
const eligible = source => located(source) &&
  Boolean(source.row.references?.some(ref => typeof ref === 'string' && ref.trim()));

test('Q02-S07.02 old references keep zero, one and multiple matches separate', () => {
  const scope = {version:snapshot,lang:''};
  const legacy = {...scope,id:'miani_1843'};
  const both = resolve(sources,legacy);
  assert.equal(both.status,'ambiguous');
  assert.deepEqual(both.matches.map(s=>s.kind).sort(),['MARKERS','ROUTES']);
  for (const kind of ['MARKERS','ROUTES']) {
    assert.equal(resolve(sources,{...legacy,kind}).status,'unique');
  }
  assert.ok(Object.hasOwn(data.routeMapRefs.value,'vorontsov_dargo_1845'));
  assert.equal(resolve(sources,{...scope,id:'vorontsov_dargo_1845'}).status,'missing');
  assert.equal(resolve(sources,scope).status,'missing');
  const query = {...scope,id:'period_sergeev_1856',kind:'PERIODIZATION_MARKERS'};
  const {status,matches} = resolve(sources,query);
  assert.equal(status,'ambiguous');
  assert.equal(matches.length,3);
  assert.equal(new Set(matches.map(s=>JSON.stringify(s.row.references))).size,3);
  const originals = structuredClone(matches);
  // Simulated later snapshot with the same old ID.
  const later = {...matches[0],snapshot:'simulation',key:'simulation:0'};
  const shuffled = [later,...sources.slice().reverse()];
  assert.equal(resolve(shuffled,query).matches.length,3);
  for (const source of originals) {
    const exact = {...query,key:source.key};
    assert.deepEqual(resolve(shuffled,exact),{status:'unique',matches:[source]});
    assert.equal(resolve(shuffled,{...exact,version:'simulation'}).status,'missing');
    assert.equal(resolve(shuffled,{...exact,lang:'EN_'}).status,'missing');
  }
});

test('Q02-S07.02 missing values do not create links or erase sources', () => {
  assert.equal(sources.length,3564);
  assert.equal(new Set(sources.map(s=>s.key)).size,sources.length);
  assert.ok(sources.every(located));
  const points = sources.filter(s=>s.kind==='WAYPOINTS' && s.lang==='');
  assert.equal(points.filter(s=>!eligible(s)).length,174);
  const point = points.find(s=>s.row.name_en==='Kokchetav');
  assert.deepEqual(point.row.references,[]);
  assert.equal(eligible(point),false);
  assert.deepEqual(resolve(sources,{version:snapshot,lang:'',key:point.key}).matches,[point]);
  const source = sources.find(s=>s.row.id==='period_sergeev_1856');
  const original = structuredClone(source.row);
  // Synthetic edge cases only. Both zero coordinates are valid numeric values.
  for (const [change,expected] of [[{lat:0,lon:0},true],[{lat:null},false],
    [{lon:undefined},false],[{references:[]},false],[{references:[' ']},false]]) {
    const copy = {...source,snapshot:'simulation',key:'simulation:1',
      row:{...structuredClone(original),...change}};
    const retained = structuredClone(copy);
    assert.equal(eligible(copy),expected);
    assert.deepEqual(resolve([copy],{version:'simulation',lang:'',key:copy.key}).matches,[retained]);
  }
  assert.deepEqual(source.row,original);
});
