// Q03-S07.02 / S08 / Q04-S06. Year-only, one pre-authorized snapshot.
// No inference of validity, authorship, bibliographic identity or actual publication.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {extractBaseline} from '../scripts/baseline-data.mjs';

const data = extractBaseline(readFileSync(new URL('../site/index.html', import.meta.url), 'utf8'));
const boundaries = data.boundaryGeoJSON.value.features;
const mission = data.ROUTES.value.find(r => r.id === 'elphinstone_mission');
const stops = data.WAYPOINTS.value[mission.id];
const trade = data.TRADE_ROUTES.value.find(r => r.id === 'trade_orenburg_bukhara');
const original = structuredClone([boundaries, mission, stops, trade]);

// Only single-valued roles for one subject and one scope in these fixtures.
// Distinct editions, segments and separate periods need separate subjects.
const roles = ['valid', 'event', 'route', 'visit', 'issued', 'created', 'coverage'];
function match(evidence, subject, role, year) {
  assert.ok(roles.includes(role) && Number.isInteger(year));
  const relevant = evidence.filter(e => e.subject === subject && e.role === role);
  const adopted = relevant.filter(e => e.adopted === true);
  if (adopted.length !== 1) return 'unknown';
  const {source, from, to} = adopted[0];
  assert.ok(source && Number.isInteger(from) && Number.isInteger(to) && from <= to);
  return from <= year && year <= to ? 'match' : 'outside';
}
const routeEvidence = r => ({
  subject: r.id, role: 'route', source: r.id + '/year_start,year_end',
  from: r.year_start, to: r.year_end, adopted: true
});
// Negative control, never a date parser. Diagnostic excludes adjacent digits.
const numbers = s => (s.match(/(?<![0-9])(?:17|18|19|20)[0-9]{2}(?![0-9])/g) ?? []).map(Number);

test('Q03-S07.02 all 22 features lack independent validity; inspect names and descriptions separately', () => {
  assert.equal(boundaries.length, 22);
  for (const feature of boundaries) {
    assert.deepEqual(Object.keys(feature).sort(), ['geometry', 'properties', 'type']);
    assert.ok(Object.keys(feature.properties).every(k =>
      ['color','dash','desc','fill','name','name_en','opacity'].includes(k)));
    assert.deepEqual(Object.keys(feature.geometry).sort(), ['coordinates', 'type']);
  }
  assert.deepEqual(['LineString','Polygon','Point'].map(type =>
    boundaries.filter(f => f.geometry.type === type).length), [19,2,1]);
  assert.equal(boundaries.filter(f => numbers(f.properties.name).length).length, 12);
  assert.equal(boundaries.filter(f => numbers(f.properties.desc).length).length, 22);
  const texts = boundaries.map(({properties: p}) => numbers(p.name + ' ' + p.desc));
  const counts = [1809, 1815, 1893, 1919, 2013].map(year => [
    texts.filter(values => values.includes(year)).length,
    texts.filter(values => Math.min(...values) <= year && year <= Math.max(...values)).length
  ]);
  assert.deepEqual(counts, [[0,7],[1,8],[1,20],[1,21],[2,17]]);
  // A link path contains an item number. Removing markup here is a comparison
  // on fixed strings only, not a browser text extractor or a source correction.
  const plain = boundaries.map(({properties:p}) => numbers(p.name+' '+p.desc.replace(/<[^>]+>/g,' ')));
  const spans = (rows,year) => rows.filter(a => Math.min(...a)<=year && year<=Math.max(...a)).length;
  assert.equal(boundaries.filter(f=>f.properties.desc.includes('/2043-caucasian-battlefields-1828-1921')).length,2);
  assert.deepEqual([texts,plain].map(rows=>[spans(rows,2013),spans(rows,2043)]),[[17,2],[15,0]]);
});

test('Q03-S07.02 two contradictory statements and a reaffirmation cannot fill a validity interval', () => {
  const first = boundaries[17].properties, second = boundaries[21].properties;
  assert.match(first.name, /杜兰线.*1893/);
  assert.match(first.desc, /P4全时段（1885–1907）完全有效/);
  assert.match(first.desc, /P4内维系时长：<\/b>1893–1907/);
  assert.match(first.desc, /Palgrave Macmillan, 2025/);
  assert.match(second.name, /杜兰线.*1919 确认/);
  assert.match(second.desc, /1919年8月8日.*重申/);
  const candidates = [1885,1893].map((from,i) => ({
    subject: 17, role: 'valid', source: '17/desc/' + i, from, to: 1907, adopted: false
  }));
  const evidence = [...candidates,
    {subject: 21, role: 'event', source: '21/desc', from: 1919, to: 1919, adopted: true}];
  assert.equal(match(evidence, 21, 'event', 1919), 'match');
  for (const year of [1809,1815,1886,1893,1907,1919,2013,2025,2043]) {
    assert.ok(boundaries.every((_,i) => match(evidence, i, 'valid', year) === 'unknown'));
  }
  // Counterfactual only. Prevent fallback to either the first or the last claim.
  const simulate = index => candidates.map((r,i) => ({...r, adopted: i === index}));
  assert.equal(match(simulate(0), 17, 'valid', 1886), 'match');
  assert.equal(match(simulate(1), 17, 'valid', 1886), 'outside');
  assert.equal(match(simulate(1), 21, 'valid', 1893), 'unknown');
});

test('Q03-S08 / Q04-S06 1809 mission and 1815 bibliographic year have different subjects and roles', () => {
  assert.deepEqual([mission.year_start, mission.year_end], [1808,1809]);
  const ref = mission.references.find(s => s.includes('Kingdom of Caubul. London, 1815.'));
  assert.ok(ref);
  assert.equal(stops.length, 5);
  assert.ok(stops.every(s => s.references.length === 1 && s.references[0] === ref));
  assert.ok(stops.every(s => Object.keys(s).every(k =>
    ['name','name_en','lat','lon','events','references'].includes(k))));
  assert.match(stops[4].events[0], /1809年2月25日抵达/);
  const evidence = [routeEvidence(mission),
    {subject: 'book-a', role: 'issued', source: ref, from: 1815, to: 1815, adopted: true},
    {subject: 'local-claim', role: 'coverage', source: stops[4].events[0], from: 1809, to: 1809, adopted: true}];
  for (const [year, route, book] of [[1808,'match','outside'],[1809,'match','outside'],[1815,'outside','match']]) {
    assert.equal(match(evidence, mission.id, 'route', year), route);
    assert.equal(match(evidence, 'book-a', 'issued', year), book);
    assert.equal(match(evidence, 'book-a', 'created', year), 'unknown');
    assert.equal(match(evidence, 'book-a', 'coverage', year), 'unknown');
    assert.ok(stops.every((_,i) => match(evidence, 'stop-' + i, 'visit', year) === 'unknown'));
  }
  assert.equal(match(evidence, 'local-claim', 'coverage', 1809), 'match');
});

test('Q04-S06 one reference mentions two editions; conflicting claims retain their own evidence', () => {
  const ref = trade.references.find(s => /Eversmann.*1823.*俄译本.*1975/.test(s));
  assert.ok(ref);
  assert.deepEqual([trade.year_start, trade.year_end], [1743,1828]);
  const editions = [1823,1975].map((year,i) => ({
    subject: 'mock-edition-' + i, role: 'issued', source: ref, from: year, to: year, adopted: true
  }));
  const evidence = [routeEvidence(trade), ...editions];
  assert.equal(match(evidence, trade.id, 'route', 1975), 'outside');
  for (const [i, edition] of editions.entries()) {
    assert.equal(match(evidence, edition.subject, 'issued', edition.from), 'match');
    assert.equal(match(evidence, edition.subject, 'issued', editions[1-i].from), 'outside');
  }
  const other = {...editions[0], source: 'mock-disagreement', from: 1824, to: 1824};
  const conflict = [...evidence, other];
  for (const list of [conflict, conflict.slice().reverse()]) {
    assert.equal(match(list, editions[0].subject, 'issued', 1823), 'unknown');
    assert.equal(match(list, editions[1].subject, 'issued', 1975), 'match');
  }
  assert.deepEqual(conflict.filter(e => e.subject === editions[0].subject).map(e => e.source),
    [ref,'mock-disagreement']);
  assert.deepEqual([boundaries, mission, stops, trade], original);
});
