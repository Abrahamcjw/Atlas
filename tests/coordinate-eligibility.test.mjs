// Isolated reference model. No writes, product code, or inference of a real CRS.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {extractBaseline} from '../scripts/baseline-data.mjs';

const baseline = extractBaseline(readFileSync(new URL('../site/index.html', import.meta.url), 'utf8'));
const records = ['MARKERS', 'NONCOMBATANT_MARKERS', 'PERIODIZATION_MARKERS'].flatMap(table =>
  baseline[table].value.map((row, index) => ({
    key: JSON.stringify(['great-game', 'b67eb22', 'zh', table, index, row.id]),
    row, point: [row.lon, row.lat]
  })));
const ids = ['mechetnoye', 'st_petersburg_1907_mk', 'nc_cossack_deaths', 'period_anglo_russian_1907'];
const held = records.filter(r => ids.includes(r.row.id));
const approved = {read: true, exchange: true, location: true, reviewed: true, crs84: true, axes: true};

// Grants and decisions are assumed current for this request, per source occurrence.
function derive(records, decisions, layer = true) {
  const query = [], map = [], exchange = [];
  for (const {key, row, point} of records) {
    const grant = decisions.get(key);
    if (grant?.read !== true) continue;
    const usable = grant.location === true && grant.reviewed === true &&
      grant.crs84 === true && grant.axes === true && Array.isArray(point) &&
      point.length === 2 && Number.isFinite(point[0]) && Number.isFinite(point[1]) &&
      Math.abs(point[0]) <= 180 && Math.abs(point[1]) <= 90 &&
      grant.source === key && point[0] === row.lon && point[1] === row.lat &&
      point[0] === grant.lon && point[1] === grant.lat;
    const properties = {name: row.name};
    const geometry = usable ? {type: 'Point', coordinates: [...point]} : null;
    query.push(usable ? {...properties, point: [...point]} : {...properties});
    if (usable && layer) map.push([...point]);
    if (grant.exchange === true) exchange.push({
      type: 'Feature', geometry, properties: usable ? properties : {...properties, reason: 'unlocated'}
    });
  }
  return {query, map, exchange};
}
// Capture scalar values at review time; no aliases to the mutable input arrays.
const review = (r, overrides) => Object.freeze({
  ...approved, ...overrides, source:r.key, lon:r.row.lon, lat:r.row.lat
});
const grants = (rows, overrides) => new Map(rows.map(r => [r.key, review(r, overrides)]));
const sample = point => ({...held[0], point, row:{...held[0].row, lon:point?.[0], lat:point?.[1]}});

test('Q01 preserve five source occurrences despite four preview IDs and coincident locations', () => {
  assert.equal(records.length, 144);
  assert.deepEqual(held.map(r => r.point), [[45,51],[30.33,59.93],[30.31,59.93],[45,51],[30.33,59.93]]);
  const before = structuredClone(held);
  const result = derive(held, grants(held, {reviewed:false}));
  assert.deepEqual(result.query, held.map(r => ({name:r.row.name})));
  assert.deepEqual(result.map, []);
  assert.deepEqual(JSON.parse(JSON.stringify(result.exchange)), held.map(r => ({
    type:'Feature', geometry:null, properties:{name:r.row.name, reason:'unlocated'}
  })));
  assert.deepEqual(held, before);
});

test('Q05 review is local to the occurrence and snapshot, never the shared ID or point', () => {
  const decisions = grants(held, {reviewed:false});
  decisions.set(held[2].key, review(held[2]));
  const result = derive(held.toReversed(), decisions);
  assert.deepEqual(result.map, [[30.31,59.93]]);
  assert.deepEqual(result.exchange.filter(f => f.geometry).map(f => f.properties.name), [held[2].row.name]);
  assert.deepEqual(derive([{...held[2],key:'new-snapshot'}], decisions).query, []);
  const hidden = derive(held.toReversed(), decisions, false);
  assert.deepEqual(hidden, {...result, map:[]});
  decisions.set(held[2].key, review(held[2], {reviewed:false}));
  assert.deepEqual(derive(held, decisions).map, []);
});

test('Q01 invalid points never become spatial inputs, even after JSON roundtrip', () => {
  for (const point of [[NaN,NaN],[10,Infinity],[-Infinity,0],[0,91],[-181,0],['0',0],
    [null,null],null,undefined,[1],Array(2),[1,2,3],JSON.parse(JSON.stringify([NaN,NaN]))]) {
    const input = [sample(point)];
    const result = derive(input, grants(input));
    assert.deepEqual(result.map, []);
    assert.equal(result.exchange[0].geometry, null);
    assert.ok(!('point' in result.query[0]));
  }
  for (const point of [[0,0],[180,90],[-180,-90]]) {
    const input = [sample(point)];
    const result = derive(input, grants(input));
    assert.deepEqual(result.map, [point]);
    assert.deepEqual(result.exchange[0].geometry.coordinates, point);
  }
});

test('Q01 changed values invalidate old review even when the source key is reused', () => {
  const input = structuredClone(held[0]);
  const old = grants([input]);
  assert.deepEqual(derive([input], old).map, [[45,51]]);
  const unavailable = derive([input], grants([input], {reviewed:false}));
  input.point.splice(0, 2, 30, 60);
  assert.deepEqual(derive([input], old), unavailable);
  input.row.lon = 30;
  input.row.lat = 60;
  assert.deepEqual(derive([input], old), unavailable);
  input.key = 'simulated-new-revision';
  const replay = new Map([[input.key, review(sample([30,60]))]]);
  assert.deepEqual(derive([input], replay), unavailable);
  const renewed = derive([input], grants([input]));
  assert.deepEqual(renewed.query[0].point, [30,60]);
  assert.deepEqual(renewed.map, [[30,60]]);
  assert.deepEqual(renewed.exchange[0].geometry.coordinates, [30,60]);
});

test('Q01 finite values require evidence, authorized projection conceals private reasons and fields', () => {
  const record = {...held[1], row:{...held[1].row, note:'private review 30.33'}};
  const blocked = derive([record], grants(held, {location:false}));
  assert.deepEqual(blocked, {
    query:[{name:record.row.name}], map:[],
    exchange:[{type:'Feature', geometry:null, properties:{name:record.row.name, reason:'unlocated'}}]
  });
  for (const field of ['reviewed','axes','crs84','location']) {
    for (const state of [false,undefined,'true'])
      assert.deepEqual(derive([record], grants(held, {[field]:state})), blocked);
  }
  assert.deepEqual(derive(held, grants(held, {read:false})), {query:[],map:[],exchange:[]});
  assert.deepEqual(derive(held, grants(held, {exchange:false})).exchange, []);
});

test('Q05 period display offset does not enter the exchanged point', () => {
  const input = [held.at(-1)];
  const result = derive(input, grants(input));
  result.map[0][0] -= 0.12;
  result.map[0][1] += 0.12;
  assert.deepEqual(result.exchange[0].geometry.coordinates, [30.33,59.93]);
  assert.deepEqual(result.query[0].point, [30.33,59.93]);
  assert.deepEqual(input[0].point, [30.33,59.93]);
});
