// Q03-S01 / S02. Evidence checks on a fixed corpus, no calendar conversion.
import test from 'node:test';
import assert from 'node:assert/strict';
import {isDeepStrictEqual as same} from 'node:util';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {extractBaseline} from '../scripts/baseline-data.mjs';

const html = readFileSync(new URL('../site/index.html',import.meta.url),'utf8');
const data = extractBaseline(html);
const scope = {project:'great-game',snapshot:createHash('sha256').update(html).digest('hex'),lang:'zh'};
const evidence = [];
function scan(raw,path) {
  if (typeof raw==='string' && /俄历|儒略历|公历/.test(raw)) evidence.push({...scope,path,raw});
  if (raw && typeof raw==='object') {
    for (const [k,value] of Object.entries(raw)) scan(value,path+'.'+k);
  }
}
for (const [name,{value}] of Object.entries(data)) {
  if (!/^(TW|EN|RU)_/.test(name)) scan(value,name);
}
const at = path=>evidence.find(e=>e.path===path);
const boundary = i=>at('boundaryGeoJSON.features.'+i+'.properties.desc');
const pamir = at('ROUTES.118.connection');
const ganja = at('NONCOMBATANT_MARKERS.0.events.0');

// Only explicit quotes on the observed fields are eligible. The common year
// and month in a compressed quote are part of the reading, not converted dates.
function quotedDay(source) {
  let y,m,d;
  if (source.path==='ROUTES.118.connection') {
    const pair = source.raw.match(/^(\d{4})年\d+月\d+日（俄历）\/(\d+)月(\d+)日（公历）/);
    if (!pair) return null;
    [,y,m,d]=pair;
  } else if (/^boundaryGeoJSON\.features\.\d+\.properties\.desc$/.test(source.path)) {
    const pair = source.raw.match(/(\d{4})年(\d+)月\d+\/(\d+)日（儒略历\/公历）/);
    if (!pair) return null;
    [,y,m,d]=pair;
  } else return null;
  return y+'-'+m.padStart(2,'0')+'-'+d.padStart(2,'0');
}

// Only this small Gregorian subset is checked. Do not pass unlabelled or
// non-Gregorian evidence to the civil-day validator.
function gregorian(value) {
  if (typeof value!=='string') throw Error('unsupported');
  const parsed = /^([1-9]\d{3})(?:-(\d{2})(?:-(\d{2}))?)?([?~%]?)$/.exec(value);
  if (!parsed) throw Error('unsupported');
  const [,y,m,d,qualifier] = parsed;
  if (m && (+m<1 || +m>12)) throw Error('invalid month');
  if (d && (+d<1 || +d>new Date(Date.UTC(+y,+m,0)).getUTCDate())) throw Error('invalid day');
  return {value,precision:d?'day':m?'month':'year',qualifier};
}

// A separate, simulated reviewer decision references the complete source
// and the exact day as quoted. Only tests use the simulated decision list.
function onDay(source,query,decisions=[]) {
  const target=gregorian(query);
  if (target.precision!=='day' || target.qualifier) throw Error('exact query required');
  if (!evidence.some(e=>same(e,source)) || !Array.isArray(decisions)) return 'unknown';
  const day = quotedDay(source);
  if (!day) return 'unknown';
  const approvals = decisions.filter(d=>same(d?.source,source));
  if (approvals.length!==1 || approvals[0].approved!==true || approvals[0].day!==day) return 'unknown';
  return gregorian(day).value===query ? 'match' : 'outside';
}

test('Q03-S02 explicit Chinese labels are occurrence evidence, not independent historical events',()=>{
  assert.equal(evidence.length,16);
  assert.equal(evidence.flatMap(e=>e.raw.match(/俄历|儒略历|公历/g)).length,23);
  assert.deepEqual(evidence.map(quotedDay).filter(Boolean).sort(),[
    '1813-10-24','1828-02-22','1828-02-22','1828-02-22','1829-09-14','1829-09-14','1895-03-11',
  ]);
  assert.equal(evidence.filter(e=>onDay(e,'1895-03-11')==='unknown').length,16);
  assert.ok(boundary(12).raw.includes('1873年8月12日（俄历7月31日）'));
  assert.equal(quotedDay(boundary(12)),null);
  assert.equal(quotedDay(boundary(11)),null);
});

test('Q03-S02 dual dating does not extend a single act into an interval',()=>{
  assert.equal(data.ROUTES.value[118].id,'pamir_boundary_1895');
  assert.ok(pamir.raw.startsWith('1895年2月27日（俄历）/3月11日（公历）'));
  const simulated = [{source:structuredClone(pamir),approved:true,day:'1895-03-11'}];
  for (const missing of [null,undefined,{...pamir,raw:null},{...scope,path:pamir.path}])
    assert.equal(onDay(missing,'1895-03-11',simulated),'unknown');
  for (const query of ['1895-02-27','1895-03-01','1895-03-10','1895-03-12'])
    assert.equal(onDay(pamir,query,simulated),'outside');
  assert.equal(onDay(pamir,'1895-03-11',simulated),'match');
  const text = data.ROUTES.value[118].events[0];
  assert.ok(text.startsWith('1895年2月27日/3月11日'));
  assert.equal(onDay({...scope,path:'ROUTES.118.events.0',raw:text},'1895-03-11',simulated),'unknown');
  const marker = data.PERIODIZATION_MARKERS.value[19];
  assert.deepEqual([marker.id,marker.date_start,marker.date_end],['period_pamir_1895','1895-03-11','1895-08']);
  assert.equal(onDay({...scope,path:'PERIODIZATION_MARKERS.19.date_start',raw:marker.date_start},
    '1895-03-11',simulated),'unknown');
});

test('Q03-S02 approval does not transfer to another occurrence, revision, calendar order or date',()=>{
  const source=boundary(1), day='1828-02-22';
  const approved={source:structuredClone(source),day,approved:true};
  assert.equal(onDay(source,day,[approved]),'match');
  assert.equal(quotedDay(boundary(2)),day);
  assert.equal(onDay(boundary(2),day,[approved]),'unknown');
  for (const patch of [{path:boundary(2).path},{snapshot:'other'},{lang:'en'},{project:'other'},
    {raw:source.raw+' '},{raw:source.raw.replace('儒略历/公历','公历/儒略历')}])
    assert.equal(onDay({...source,...patch},day,[approved]),'unknown');
  for (const list of [[{...approved,day:'1828-02-10'}],[{...approved,approved:false}],
    [approved,{...approved,approved:false}]]) assert.equal(onDay(source,day,list),'unknown');
});

test('Q03-S01 distinct evidence for the same narrative date preserves literal precision',()=>{
  const site=data.MARKERS.value[2], civilians=data.NONCOMBATANT_MARKERS.value[0];
  assert.deepEqual([site.id,site.date_start,site.date_end],['ganja','1804','1804']);
  assert.deepEqual([civilians.id,civilians.date_start,civilians.date_end],['nc_ganja_1804','1804-01-03','1804-01-03']);
  for (const source of [at('MARKERS.2.events.0'),ganja]) {
    assert.ok(source.raw.startsWith('1804年1月3日（俄历）'));
    assert.equal(onDay(source,'1804-01-03',[{source,approved:true,day:'1804-01-03'}]),'unknown');
  }
  const markers=['MARKERS','NONCOMBATANT_MARKERS','PERIODIZATION_MARKERS'].flatMap(k=>data[k].value);
  assert.equal(markers.length,144);
  assert.ok(markers.every(r=>!Object.keys(r).some(k=>/calendar|chronology/i.test(k))));
});

test('Q03-S01 Gregorian fixtures keep qualifiers and precision and reject invalid dates',()=>{
  for (const [date,p] of [['1895','year'],['1895-08','month'],['1895-03-11','day']]) {
    for (const q of ['','?','~','%']) assert.deepEqual(gregorian(date+q),{value:date+q,precision:p,qualifier:q});
  }
  assert.equal(gregorian('2000-02-29').precision,'day');
  for (const date of ['1900-02-29','1895-02-29','1895-00','1895-08-00','1895-02-27/1895-03-11','1895?~',null])
    assert.throws(()=>gregorian(date),/invalid|unsupported/);
  for (const query of ['1895','1895-03','1895-03-11?']) assert.throws(()=>onDay(pamir,query),/exact/);
});
