import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { parseDataset, extractBaseline, checkBaseline } from '../scripts/baseline-data.mjs';

test('quoted delimiters and escaped quotes are preserved', () => {
  const input = "var ROUTES = [{\"name\":\"a } ] \\\" b\",\"coords\":[[1,2]]}];";
  assert.equal(parseDataset(input, 'ROUTES').value[0].name, "a } ] \" b");
});

test('reject duplicate, malformed or executable declarations', () => {
  for (const input of ["var ROUTES = [{\"x\":1}];\nvar ROUTES = [];","var ROUTES = [{\"x\":1];","var ROUTES = [alert(1)];","var ROUTES = [] + [];"]) {
    assert.throws(() => parseDataset(input, 'ROUTES'));
  }
});

test('original HTML dataset counts', async () => {
  const html = await readFile(new URL('../site/index.html', import.meta.url), 'utf8');
  const data = extractBaseline(html);
  assert.deepEqual(checkBaseline(data), {"routes":187,"markers":144,"waypointGroups":117,"waypoints":509,"globalEvents":309,"boundaryFeatures":22,"periods":6,"periodOverviews":6,"datasets":44});
});
