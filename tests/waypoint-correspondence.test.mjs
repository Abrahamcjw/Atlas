// Q02-S05.01. Candidate indices reference this snapshot only.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {extractBaseline} from '../scripts/baseline-data.mjs';

const data = extractBaseline(readFileSync(new URL('../site/index.html',import.meta.url),'utf8'));
const routes = ['ROUTES','TRADE_ROUTES','CULTURE_ROUTES'].flatMap(k=>data[k].value);
const byId = Map.groupBy(routes,r=>r.id);
function inspect(id, nodes) {
  const parents = byId.get(id);
  assert.equal(parents?.length,1,id);
  const {coords} = parents[0];
  const rows = nodes.map(({lon,lat},i)=>({
    parent:id, ordinal:i,
    candidates:coords.flatMap(([x,y],j)=>x===lon && y===lat ? [j] : []),
    boundVertex:null
  }));
  return {coords,rows};
}

test('Q02-S05.01 retain every waypoint even with zero or multiple vertex candidates',()=>{
  const groups = Object.entries(data.WAYPOINTS.value).map(([id,pts])=>inspect(id,pts));
  assert.equal(groups.length,117);
  assert.equal(groups.flatMap(g=>g.coords).length,549);
  const equal = groups.filter(g=>g.coords.length===g.rows.length);
  const same = equal.filter(g=>g.rows.every(r=>r.candidates.includes(r.ordinal)));
  assert.deepEqual([groups.length-equal.length,equal.length-same.length,same.length],[41,22,54]);
  const rows = groups.flatMap(g=>g.rows);
  assert.equal(rows.length,509);
  assert.ok(rows.every(r=>r.parent && r.boundVertex===null));
  const counts = [0,0,0,0];
  for (const {candidates:c,ordinal:i} of rows) {
    counts[c.length===0 ? 0 : c.length>1 ? 3 : c[0]===i ? 1 : 2]++;
  }
  assert.deepEqual(counts,[138,317,29,25]);
});

test('Q02-S05.01 a unique match per waypoint still need not be one-to-one',()=>{
  const wp = data.WAYPOINTS.value;
  const {rows,coords} = inspect('bekovich',wp.bekovich);
  assert.equal(rows.length,coords.length);
  assert.deepEqual(coords[2],[50.25,44.5]);
  assert.deepEqual(rows.slice(1,3).map(r=>r.candidates),[[1],[1]]);
  assert.notEqual(rows[1].ordinal,rows[2].ordinal);
  const mission = inspect('morier_persia',wp.morier_persia);
  assert.deepEqual([mission.rows.length,mission.coords.length],[5,7]);
  assert.deepEqual(mission.rows[0].candidates,[0,5]);
});
