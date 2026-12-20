// Q02-S02.02 / Q02-S03.02. Source audit, independent of the local Demo.
import test from 'node:test';
import assert from 'node:assert/strict';
import {isDeepStrictEqual as same} from 'node:util';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {extractBaseline} from '../scripts/baseline-data.mjs';

const html = readFileSync(new URL('../site/index.html', import.meta.url), 'utf8');
const data = extractBaseline(html);
const scope = {project:'great-game', snapshot:createHash('sha256').update(html).digest('hex')};
const routes = ['ROUTES','TRADE_ROUTES','CULTURE_ROUTES'];
const markers = ['MARKERS','NONCOMBATANT_MARKERS','PERIODIZATION_MARKERS'];
const langs = ['', 'TW_', 'EN_', 'RU_'];
const railway = 'transcaspian_railway_1898';
const ottoman = 'ottoman_caliphal_response';
const conolly = 'conolly_first_use_mk';
function sources(lang) {
  return [...routes,...markers].flatMap(table =>
    data[lang+table].value.map((row,index) => ({
      ref:{...scope,lang,table,index,id:row.id}, row,
    })));
}
const zh = sources('');
// Reproduce only the two flat-sheet grouping branches on original rows.
// Workbook admission and actual query UIDs are checked separately in the Demo.
function previewTable({ref:{table},row:{type}}) {
  if (routes.includes(table)) {
    if (table==='TRADE_ROUTES' || type==='trade') return 'TRADE_ROUTES';
    if (table==='CULTURE_ROUTES' || type==='cultural') return 'CULTURE_ROUTES';
    return 'ROUTES';
  }
  if (table==='NONCOMBATANT_MARKERS' || type==='noncombatant') return 'NONCOMBATANT_MARKERS';
  if (table==='PERIODIZATION_MARKERS' || type==='periodization') return 'PERIODIZATION_MARKERS';
  return 'MARKERS';
}

test('Q02-S02.02 three regroupings retain source positions and literal types', () => {
  const expected = [
    ['ROUTES',111,ottoman,'cultural','CULTURE_ROUTES'],
    ['ROUTES',113,railway,'trade','TRADE_ROUTES'],
    ['MARKERS',33,conolly,'periodization','PERIODIZATION_MARKERS'],
  ];
  for (const lang of langs) {
    const rows = sources(lang);
    const original = structuredClone(rows);
    assert.equal(rows.length,lang==='RU_' ? 30 : 331);
    const changes = rows.filter(s=>s.ref.table!==previewTable(s));
    assert.deepEqual(changes.map(s=>[s.ref.table,s.ref.index,s.ref.id,s.row.type,previewTable(s)]),
      lang==='RU_' ? [] : expected);
    assert.deepEqual(rows,original);
  }
});

test('Q02-S02.02 source table, type and union remain independently searchable', () => {
  const tradeRows = zh.filter(s=>s.ref.table==='TRADE_ROUTES');
  const tradeTypes = zh.filter(s=>routes.includes(s.ref.table) && s.row.type==='trade');
  assert.deepEqual([tradeRows.length,tradeTypes.length,new Set([...tradeRows,...tradeTypes]).size],[19,19,20]);
  assert.ok(!tradeRows.some(s=>s.ref.id===railway) && tradeTypes.some(s=>s.ref.id===railway));
  assert.deepEqual(zh.filter(s=>s.ref.table==='MARKERS' && s.row.type==='periodization')
    .map(s=>s.ref.id),[conolly]);
  for (const id of [ottoman,conolly]) assert.equal(Object.hasOwn(data.WAYPOINTS.value,id),false);
});

// The reference is always rebuilt from the trusted snapshot. Each occurrence is
// compared against its own expected edge, even if a different edge is also valid.
function inspect(lang,rows,groups) {
  const edges = [], issues = [];
  const byId = Map.groupBy(rows.filter(s=>routes.includes(s.ref.table)),s=>s.ref.id);
  for (const [parent,points] of Object.entries(data[lang+'WAYPOINTS'].value)) {
    const matches = byId.get(parent) ?? [];
    if (matches.length!==1) {
      issues.push([parent, matches.length ? 'ambiguous' : 'missing parent']);
      continue;
    }
    const {ref,row} = matches[0];
    if (!Number.isSafeInteger(ref.index) || ref.index<0 || ref.index>=data[lang+ref.table].value.length ||
        !same(ref,{...scope,lang,table:ref.table,index:ref.index,id:parent}) ||
        !same(row,data[lang+ref.table].value[ref.index])) {
      issues.push([parent,'changed parent']);
      continue;
    }
    if (!Object.hasOwn(groups,parent) || !same(points,groups[parent])) {
      issues.push([parent,'missing or changed points']);
      continue;
    }
    points.forEach((_,index)=>edges.push({
      from:ref, relation:'source route lists waypoint',
      to:{...scope,lang,table:'WAYPOINTS',parent,index},
    }));
  }
  for (const parent of Object.keys(groups)) {
    if (!Object.hasOwn(data[lang+'WAYPOINTS'].value,parent)) issues.push([parent,'unexpected group']);
  }
  return {edges,issues};
}
const groups = data.WAYPOINTS.value;
const baseline = inspect('',zh,groups);
const listed = baseline.edges.filter(e=>e.from.id===railway);

function auditEdges(expected,actual) {
  const key = e=>JSON.stringify([e.to.parent,e.to.index]);
  const found = Map.groupBy(actual,key);
  if (expected.length!==actual.length) return false;
  return expected.every(e=>{
    const matches = found.get(key(e));
    return matches?.length===1 && same(e,matches[0]);
  });
}

test('Q02-S03.02 each source waypoint has a unique parent in its own language', () => {
  for (const lang of langs) {
    const audit = inspect(lang,sources(lang).reverse(),data[lang+'WAYPOINTS'].value);
    assert.deepEqual(audit.issues,[]);
    assert.equal(audit.edges.length,lang==='RU_' ? 57 : 509);
    assert.equal(new Set(audit.edges.map(e=>e.to.parent)).size,lang==='RU_' ? 11 : 117);
    assert.equal(new Set(audit.edges.map(e=>JSON.stringify(e.to))).size,audit.edges.length);
    assert.deepEqual(audit.edges,inspect(lang,sources(lang),data[lang+'WAYPOINTS'].value).edges);
  }
  assert.equal(listed.length,7);
  assert.equal(groups[railway][0].name,'克拉斯诺沃茨克');
  assert.deepEqual(listed.map(e=>e.to.index),[0,1,2,3,4,5,6]);
  assert.deepEqual(listed.map(e=>baseline.edges.filter(x=>same(e.to,x.to)).map(x=>x.from)),
    listed.map(e=>[e.from]));
});

test('Q02-S03.02 wrong direction, sibling slot or other valid route cannot replace the source pair', () => {
  const edge = listed[0];
  const {from,to} = edge;
  const other = baseline.edges.find(e=>e.from.id!==railway);
  const bad = [
    {...edge,from:to,to:from}, {...edge,relation:'visited'},
    {...edge,from:other.from}, {...edge,to:other.to}, listed[1],
    {...edge,from:zh.find(s=>s.ref.id===conolly).ref},
    {...edge,from:{...from,table:'TRADE_ROUTES'}},
    {...edge,to:{...to,lang:'TW_'}}, {...edge,to:{...to,project:'other'}},
    {...edge,to:{...to,snapshot:'other'}},
  ];
  assert.ok(auditEdges(listed,structuredClone(listed).reverse()));
  assert.equal(auditEdges(listed,listed.slice(1)),false);
  assert.equal(auditEdges(listed,[...listed,edge]),false);
  for (const candidate of bad) assert.equal(auditEdges(listed,[candidate,...listed.slice(1)]),false);
});

test('Q02-S03.02 missing, ambiguous or mismatched endpoints never silently relink', () => {
  const source = zh.find(s=>s.ref.id===railway);
  const others = zh.filter(s=>s!==source);
  const different = patch=>({...source,ref:{...source.ref,...patch}});
  const marker = different({table:'MARKERS'});
  assert.deepEqual(inspect('',[...zh,marker],groups),baseline);
  const expectIssue = (rows,points,reason)=>{
    const result = inspect('',rows,points);
    assert.deepEqual(result.issues,[[railway,reason]]);
    assert.deepEqual(result.edges,baseline.edges.filter(e=>e.from.id!==railway));
  };
  expectIssue([...others,marker],groups,'missing parent');
  expectIssue([...zh,different({table:'TRADE_ROUTES'})],groups,'ambiguous');
  for (const patch of [{lang:'EN_'},{project:'other'},{snapshot:'older'},{index:111},{index:'113'},{table:'TRADE_ROUTES'}])
    expectIssue([...others,different(patch)],groups,'changed parent');
  expectIssue(zh,{...groups,[railway]:groups[railway].toReversed()},'missing or changed points');
  const missing = inspect('',zh,{});
  assert.equal(missing.edges.length,0);
  assert.equal(missing.issues.length,117);
  assert.equal(groups[railway].length,7);
});

test('Q02-S03.02 extra groups keyed by a marker or an unlisted route are reported', () => {
  for (const id of [conolly,ottoman]) {
    const extra = inspect('',zh,{...groups,[id]:groups[railway]});
    assert.deepEqual(extra.issues,[[id,'unexpected group']]);
    assert.deepEqual(extra.edges,baseline.edges);
  }
});
