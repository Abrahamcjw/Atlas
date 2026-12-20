// Q01 / Q02-S05. Fixture-only checks: no source CRS is established by these tests.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {extractBaseline} from '../scripts/baseline-data.mjs';

const html = readFileSync(new URL('../site/index.html', import.meta.url), 'utf8');
const data = extractBaseline(html);
const original = JSON.stringify(data);
const tables = names => names.flatMap(name => data[name].value);
const routes = tables(['ROUTES','TRADE_ROUTES','CULTURE_ROUTES']);
const markers = tables(['MARKERS','NONCOMBATANT_MARKERS','PERIODIZATION_MARKERS']);
const waypoints = Object.values(data.WAYPOINTS.value).flat();
const events = data.GLOBAL_EVENTS.value;
const boundaries = data.boundaryGeoJSON.value.features;
const point = p => [p.lon ?? p.lng, p.lat];
const simulated = 'SIMULATED_CONFIRMED_CRS84';
const valid = p => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite)
  && Math.abs(p[0]) <= 180 && Math.abs(p[1]) <= 90;
function positions(type, coordinates) {
  if (type === 'Point') return [coordinates];
  if (type === 'Polygon') return coordinates.flat();
  return coordinates;
}
const area2 = ring => ring.slice(1).reduce((sum,[x,y],i) =>
  sum + ring[i][0] * y - x * ring[i][1], 0);

// Keep source pointers even when no geometry can safely be exchanged.
function exchange(source, {type,coordinates}, crs) {
  const feature = {type:'Feature', properties:{source}, geometry:null};
  const reject = reason => ({...feature,properties:{source,reason}});
  if (crs !== simulated) return reject('unconfirmed-crs');
  if (!['Point','MultiPoint','LineString','Polygon'].includes(type)) return reject('unsupported-type');
  if (!Array.isArray(coordinates) || (type === 'Polygon' && !coordinates.every(Array.isArray)))
    return reject('invalid-position');
  const points = positions(type, coordinates);
  if (!points.length || !points.every(valid)) return reject('invalid-position');
  if (type === 'LineString' && points.length < 2) return reject('insufficient-positions');
  const copy = structuredClone(coordinates);
  if (type === 'Polygon') {
    feature.properties.reversed = [];
    for (const [index,ring] of copy.entries()) {
      if (ring.length < 4 || ring[0].some((v,i) => v !== ring.at(-1)[i]) || !area2(ring))
        return reject('invalid-ring');
      if ((area2(ring) > 0) !== (index === 0)) {
        ring.reverse();
        feature.properties.reversed.push(index);
      }
    }
  }
  feature.geometry = {type,coordinates:copy};
  return feature;
}

test('Q01 count source positions and verify axis order including multi-location events', () => {
  const routePoints = routes.flatMap(r=>r.coords);
  const places = markers.map(point);
  const stops = waypoints.map(point);
  const occurrences = events.flatMap(e=>(e.locs ?? [e.loc]).map(point));
  const edges = boundaries.flatMap(({geometry:g})=>positions(g.type,g.coordinates));
  const groups = [routePoints,places,stops,occurrences,edges];
  assert.deepEqual(groups.map(a=>a.length),[846,144,509,314,166]);
  assert.equal(groups.flat().length,1979);
  assert.ok(groups.flat().every(valid));
  assert.deepEqual(routePoints[0],[51.42,35.69]);
  assert.deepEqual(places[0],[66.0217,29.5556]);
  assert.deepEqual(stops[0],[77.2,28.6]);
  // Both orders pass range validation. Only the named fields settle the order.
  const tabriz = point(data.WAYPOINTS.value.morier_persia[1]);
  assert.deepEqual(tabriz,[46.3,38.07]);
  assert.ok(valid(tabriz) && valid([...tabriz].reverse()));
  assert.equal(exchange('morier_persia#1',{type:'Point',coordinates:tabriz}).geometry,null);
  assert.deepEqual(edges[0],[41.65,41.55]);
  for (const [kind,rows] of [['marker',markers],['waypoint',waypoints]]) {
    for (const [index,row] of rows.entries()) {
      const g = {type:'Point',coordinates:point(row)};
      const source = kind+'#'+index;
      const pending = exchange(source,g);
      assert.equal(pending.geometry,null);
      assert.equal(pending.properties.reason,'unconfirmed-crs');
      assert.deepEqual(exchange(source,g,simulated).geometry.coordinates,[row.lon,row.lat]);
    }
  }
  assert.equal(events.length,309);
  const multiple = events.filter(e=>e.locs);
  assert.deepEqual(multiple.map(e=>[e.y,e.locs.length]),[[1820,3],[1821,3],[1824,2]]);
  for (const e of multiple) {
    const g = {type:'MultiPoint',coordinates:e.locs.map(point)};
    const f = exchange('GLOBAL_EVENTS#'+events.indexOf(e),g,simulated);
    assert.deepEqual(f.geometry.coordinates.map(([lng,lat])=>({lng,lat})),
      e.locs.map(({lng,lat})=>({lng,lat})));
  }
  assert.equal(JSON.stringify(data),original);
});

test('Q02-S05 preserve every route and never construct a line from one position', () => {
  const singles = [];
  for (const [index,r] of routes.entries()) {
    const g = {type:'LineString',coordinates:r.coords};
    const f = exchange(index,g,simulated);
    if (f.geometry) assert.deepEqual(f.geometry.coordinates,r.coords);
    else {
      assert.equal(f.properties.reason,'insufficient-positions');
      singles.push(routes[f.properties.source].id);
    }
  }
  assert.equal(routes.length,187);
  assert.deepEqual(singles,['culture_sikh_empire_fall','culture_churchill_malakand']);
  const zeng = routes.find(r=>r.id==='zeng_jize_mission_1880');
  assert.deepEqual(zeng.coords.slice(3,5),[[30.33,59.93],[30.33,59.93]]);
  const g = {type:'Point',coordinates:zeng.coords[0]};
  assert.deepEqual(exchange(zeng.id,g),{type:'Feature',properties:{source:zeng.id,reason:'unconfirmed-crs'},geometry:null});
  assert.equal(exchange(zeng.id,{type:'Point',coordinates:[...g.coordinates].reverse()},simulated).properties.reason,'invalid-position');
  // This 2D fixture must not silently discard a third axis or coerce unknown values.
  for (const coords of [null,[null,39.9],[116.4,39.9,42],[NaN,39.9]]) {
    const f = exchange(zeng.id,{type:'Point',coordinates:coords},simulated);
    assert.equal(f.geometry,null);
    assert.equal(f.properties.reason,'invalid-position');
  }
  assert.equal(JSON.stringify(data),original);
});

test('Q01 reverse only the clockwise outer ring in the exchange copy and undo it exactly', () => {
  const changes = [];
  const types = {Point:0,LineString:0,Polygon:0};
  for (const [index,{geometry}] of boundaries.entries()) {
    const f = JSON.parse(JSON.stringify(exchange(index,geometry,simulated)));
    const restored = structuredClone(f.geometry);
    types[restored.type]++;
    for (const ring of f.properties.reversed ?? []) {
      changes.push([index,ring]);
      restored.coordinates[ring].reverse();
    }
    if (restored.type==='Polygon') assert.ok(area2(f.geometry.coordinates[0])>0);
    assert.deepEqual(restored,boundaries[f.properties.source].geometry);
  }
  assert.deepEqual(types,{Point:1,LineString:19,Polygon:2});
  assert.deepEqual(changes,[[6,0]]);
  const open = structuredClone(boundaries[6].geometry);
  open.coordinates[0].pop();
  assert.equal(exchange(6,open,simulated).properties.reason,'invalid-ring');
  assert.equal(JSON.stringify(data),original);
});
