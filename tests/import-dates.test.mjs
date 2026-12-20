// Q07.05 / Q10-S01. Read-only comparison, no workbook parser or draft writes.
import assert from 'node:assert/strict';
import test from 'node:test';
import {isDeepStrictEqual} from 'node:util';
import {readFileSync} from 'node:fs';
import {extractBaseline} from '../scripts/baseline-data.mjs';

const source = extractBaseline(readFileSync(new URL('../site/index.html', import.meta.url), 'utf8'));
const tables = ['MARKERS', 'NONCOMBATANT_MARKERS', 'PERIODIZATION_MARKERS'];
const fields = ['date_start', 'date_end'];
const records = ['', 'TW_', 'EN_', 'RU_'].flatMap(prefix => tables.flatMap(table =>
  source[prefix + table].value.map((row, index) => ({
    at: ['great-game', 'b67eb22', prefix || 'zh', table, index, row.id], row
  }))));
const example = id => records.find(r => r.at[2] === 'zh' && r.row.id === id);
const sampleAt = ['great-game','flat-example','zh','dataset',0,'sample'];
function located({at,row}, field) {
  if (!Array.isArray(at) || at.length !== 6) return false;
  if (['waypoints','boundaryGeoJSON'].includes(field)) return isDeepStrictEqual(at,sampleAt);
  return at[5] === row.id && records.some(r => isDeepStrictEqual(at,r.at));
}

// Gregorian comparison probe only. Never infer a calendar or fill missing components.
function date(raw) {
  if (typeof raw !== 'string') return {raw, status:'wrong-type'};
  if (!/^[1-9]\d{3}(-\d\d(-\d\d)?)?$/.test(raw)) return {raw, status:'unresolved'};
  const parts = raw.split('-').map(Number);
  const [year, month, day] = parts;
  if (month === 0 || month > 12 ||
      (day !== undefined && (day === 0 || day > new Date(Date.UTC(year,month,0)).getUTCDate()))) {
    return {raw, status:'invalid'};
  }
  return {raw, status:'parsed', precision:['year','month','day'][parts.length-1], parts};
}

// The import envelope is separate from the displayed preview. An omitted column
// and a missing cell under a supplied column produce different evidence.
function inspect(input, field) {
  if (!located(input,field)) return {status:'unlocated'};
  const matches = input.columns.filter(k => k.trim() === field);
  if (matches.length > 1 || (matches.length && matches[0] !== field))
    return {status:'ambiguous'};
  if (!input.columns.includes(field)) return {status:'no-column'};
  if (!Object.hasOwn(input.row, field)) return {status:'no-cell'};
  const raw = input.row[field];
  if (raw === null) return {raw, status:'null'};
  if (typeof raw === 'string' && !raw.trim()) return {raw, status:'blank'};
  if (field === 'boundaryGeoJSON' && (!Array.isArray(raw?.features) || !raw.features.length))
    return {raw, status:'check-collection'};
  if (raw && typeof raw === 'object' && !Object.keys(raw).length)
    return {raw, status:'empty-collection'};
  return fields.includes(field) ? date(raw) : {raw, status:'provided'};
}
function preview(input, field, existing, output) {
  const evidence = inspect(input, field);
  let result = 'review';
  if (['no-column','no-cell'].includes(evidence.status)) result = 'not-supplied';
  if (['parsed','provided'].includes(evidence.status)) {
    const expected = {at:[...input.at,field], origin:'input', evidence};
    result = isDeepStrictEqual(expected, output) ? 'candidate' : 'difference';
  }
  return {result, evidence, existing, output};
}
const inputOf = record => ({...record, columns:Object.keys(record.row)});
const fromCell = (input, field) => ({
  at:[...input.at,field], origin:'input', evidence:inspect(input,field)
});

test('451 original marker occurrences retain both ends, including 18 mixed-precision pairs', () => {
  const counts = [{}, {}];
  let mixed = 0;
  for (const record of records) {
    const input = inputOf(record);
    const ends = fields.map((field,i) => {
      const raw = input.row[field];
      const out = fromCell(input, field);
      const check = preview(input, field, undefined, structuredClone(out));
      assert.equal(check.result, 'candidate');
      assert.equal(check.evidence.raw, raw);
      assert.deepEqual(check.evidence.parts, raw.split('-').map(Number));
      assert.equal(check.evidence.parts.map(x => String(x).padStart(2,'0')).join('-'), raw);
      const p = check.evidence.precision;
      counts[i][p] = (counts[i][p] ?? 0) + 1;
      return p;
    });
    if (ends[0] !== ends[1]) mixed++;
  }
  assert.deepEqual([records.length, mixed], [451,18]);
  assert.deepEqual(counts, [{year:120, month:51, day:280}, {year:123, month:54, day:274}]);
});

test('legal replacement dates, endpoint swaps and changes to only parsed parts are detected', () => {
  const input = inputOf(example('nc_erivan_sieges'));
  assert.deepEqual(fields.map(k => input.row[k]), ['1804-07','1827-10-01']);
  assert.deepEqual(fields.map(k => example('nc_durand_line_tribes').row[k]), ['1893-11-12','1907']);
  for (const [field, values] of [
    ['date_start', ['1804','1804-06','1804-07-01','1827-10-01']],
    ['date_end', ['1827','1827-10','1827-10-02','1804-07']]
  ]) {
    const out = fromCell(input,field);
    for (const raw of values) {
      assert.equal(date(raw).status,'parsed');
      assert.equal(preview(input,field,null,{...out,evidence:date(raw)}).result,'difference');
    }
    for (const change of [{precision:'year'}, {parts:[1804]}])
      assert.equal(preview(input,field,null,{...out,evidence:{...out.evidence,...change}}).result,'difference');
    assert.equal(preview(input,field,null,{...out,origin:'existing'}).result,'difference');
    assert.equal(preview(input,field,null,{...out,at:out.at.with(4,999)}).result,'difference');
  }
});

test('identical Pamir dates cannot license swapping source records', () => {
  const villages = inputOf(example('nc_pamir_divided_villages'));
  const agreement = inputOf(example('period_pamir_1895'));
  assert.deepEqual(fields.map(k => villages.row[k]), ['1895-03-11','1895-08']);
  for (const field of fields) {
    const other = fromCell(agreement,field);
    assert.deepEqual(other.evidence,inspect(villages,field));
    assert.equal(preview(villages,field,null,other).result,'difference');
  }
});

test('no column, absent cell, null, blank, zero, false, unsupported and invalid dates stay distinct', () => {
  const field = 'date_end';
  const existing = '1842-05-26';
  const input = inputOf(example('kalat_ghilzai_mk'));
  assert.equal(input.row[field], existing);
  for (const [changed,status] of [
    [{columns:[], row:{id:input.row.id}},'no-column'], [{row:{id:input.row.id}},'no-cell'], [{at:null},'unlocated'],
    [{at:[]},'unlocated'], [{at:['great-game']},'unlocated'],
    [{at:input.at.with(4,'113')},'unlocated'], [{at:input.at.with(4,113)},'unlocated'],
    [{at:example('nc_erivan_sieges').at},'unlocated'],
    [{columns:[field,field]},'ambiguous'], [{columns:[field,' '+field]},'ambiguous']
  ]) {
    const check = preview({...input,...changed},field,existing,null);
    assert.equal(check.evidence.status,status);
    assert.equal(check.result,status.startsWith('no-') ? 'not-supplied' : 'review');
    assert.equal(check.existing,existing);
  }
  for (const [value,status] of [
    [null,'null'], ['','blank'], ['  ','blank'], [0,'wrong-type'], [false,'wrong-type'],
    ['1842?','unresolved'], ['1842-13','invalid'], ['1900-02-29','invalid'], ['1842-04-31','invalid']
  ]) {
    const check = preview({...input,row:{id:input.row.id,[field]:value}},field,existing,null);
    assert.deepEqual(check.evidence,{raw:value,status});
    assert.equal(check.result,'review');
    assert.equal(check.existing,existing);
  }
  assert.equal(date('1804-02-29').status,'parsed');
});

test('an empty preview cannot imply waypoint deletion or claim supplied boundaries', () => {
  const input = {at:sampleAt, columns:[], row:{}};
  const points = source.WAYPOINTS.value;
  const boundary = source.boundaryGeoJSON.value;
  assert.equal(Object.values(points).flat().length,509);
  assert.equal(boundary.features.length,22);
  for (const [field,existing,output] of [
    ['waypoints',points,{origin:'default',value:{}}],
    ['boundaryGeoJSON',boundary,{origin:'existing',value:boundary}]
  ]) {
    const check = preview(input,field,existing,output);
    assert.equal(check.result,'not-supplied');
    assert.equal(check.existing,existing);
    assert.equal(check.output.origin,output.origin);
    const supplied = {...input,columns:[field],row:{[field]:existing}};
    assert.equal(preview(supplied,field,existing,fromCell(supplied,field)).result,'candidate');
    const empty = {...supplied,row:{[field]:{}}};
    assert.equal(preview(empty,field,existing,fromCell(empty,field)).result,'review');
    if (field === 'boundaryGeoJSON') {
      const noFeatures = {...supplied,row:{[field]:{type:'FeatureCollection',features:[]}}};
      assert.equal(preview(noFeatures,field,existing,fromCell(noFeatures,field)).result,'review');
    }
  }
});

test('identical flattened blanks cannot reconstruct the original URL field', () => {
  const missing = inputOf(example('nushki'));
  const explicit = inputOf(example('tehran_gardane_1807'));
  const field = 'ref_urls';
  assert.equal(Object.hasOwn(missing.row,field),false);
  assert.deepEqual(inspect(explicit,field).raw,[null]);
  for (const original of [missing,explicit]) {
    const flat = {...original, columns:[field], row:{id:original.row.id,[field]:''}};
    const check = preview(flat,field,original.row[field],{origin:'default',value:[]});
    assert.equal(check.evidence.status,'blank');
    assert.equal(check.result,'review');
    assert.deepEqual(check.existing,original.row[field]);
  }
});
