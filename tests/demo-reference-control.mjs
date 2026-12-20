// Diagnostic only. Reproduces the Demo's legacy-flat import, without opening URLs.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { extractBaseline } from '../scripts/baseline-data.mjs';
import { inspectAndParseWorkbook } from '../../great-game-demo/src/domain/xlsxImporter.ts';
import { normalizeBaseline } from '../../great-game-demo/src/domain/queryEngine.ts';

const read = path => readFileSync(new URL(path, import.meta.url));
const source = extractBaseline(read('../site/index.html').toString('utf8'));
const original = ['ROUTES', 'TRADE_ROUTES', 'CULTURE_ROUTES'].flatMap(k => source[k].value);
const name = 'great-game-baseline-plain.xlsx';
const bytes = read('../../great-game-demo/public/data/' + name);
assert.equal(createHash('sha256').update(bytes).digest('hex'),
  'a1795e9f4b8418a902e5c0dd4f0c92122e7c64968de020c7197e7e3b1d411034');
const result = inspectAndParseWorkbook(
  bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length),
  name, source.boundaryGeoJSON.value
);
assert.equal(result.schemaMode, 'legacy-flat');
// The 187 route IDs are unique in these three fixed tables only.
function byId(rows, key = 'id') {
  const index = new Map(rows.map(r => [r[key], r]));
  assert.equal(rows.length, 187);
  assert.equal(index.size, rows.length);
  return index;
}
const raw = byId(original);
const cells = byId(result.editableSheets.find(s => s.sheetName === 'Routes').rows);
const parsed = byId(normalizeBaseline(result.dataset).filter(x => x.kind === 'route'), 'rawId');
// Comparison for this pinned workbook only. This cannot restore missing null slots.
const parts = value => String(value ?? '').split('|').map(s => s.trim()).filter(Boolean);
let before = 0, after = 0, expanded = 0, urls = 0, moved = 0;
let shiftedSlots = 0, changedLabels = 0, sameSlotChanges = 0, changedRoutes = 0, overlap = 0;
for (const [id, row] of raw) {
  const cell = cells.get(id), item = parsed.get(id);
  const refs = row.references ?? [], links = row.ref_urls ?? [];
  assert.deepEqual(parts(cell.references), refs.map(s => s.trim()), id);
  assert.deepEqual(parts(cell.ref_urls), links.filter(Boolean), id);
  assert.deepEqual(item.refUrls, links.filter(Boolean), id);
  before += refs.length;
  after += item.references.length;
  assert.ok(item.references.length >= refs.length, id);
  if (item.references.length > refs.length) expanded++;
  urls += item.refUrls.length;
  // Keep the ordinal of each nonempty occurrence, including repeated targets.
  // ObjectDrawer pairs each imported URL with the imported label at its index.
  let index = 0, shifted = false, changed = false;
  for (const [sourceIndex, url] of links.entries()) {
    if (!url) continue;
    assert.equal(item.refUrls[index], url, id);
    if (index !== sourceIndex) {
      shiftedSlots++;
      shifted = true;
    }
    if (refs[sourceIndex]?.trim() !== item.references[index]) {
      changedLabels++;
      changed = true;
      if (index === sourceIndex) sameSlotChanges++;
    }
    index++;
  }
  if (changed) changedRoutes++;
  if (shifted) {
    moved++;
    if (item.references.length > refs.length) overlap++;
  }
}
assert.deepEqual([before, after, expanded, urls, moved], [925, 1033, 73, 189, 31]);
assert.deepEqual([shiftedSlots, changedLabels, sameSlotChanges, changedRoutes, overlap],
  [37, 46, 9, 32, 11]);
const mission = 'morier_persia';
assert.equal(raw.get(mission).references.length, 5);
assert.equal(parsed.get(mission).references.length, 6);
assert.equal(parsed.get(mission).references.slice(4).join('、'), raw.get(mission).references[4]);
const envoy = 'vitkevich_1837';
const [empty, second] = raw.get(envoy).ref_urls;
assert.equal(empty, null);
assert.ok(second);
assert.equal(cells.get(envoy).ref_urls, second); // No leading placeholder in the workbook.
assert.deepEqual(parsed.get(envoy).refUrls, [second]);
assert.deepEqual(parsed.get(envoy).references, raw.get(envoy).references);
console.log('Demo legacy-flat: 187 routes, 925 -> 1033 references, 73 routes expanded.');
console.log('189 nonempty URLs retained, 31 routes have shifted URL positions. Defects reproduced.');
console.log('46 changed URL labels on 32 routes: 37 shifted and 9 at the same index.');
