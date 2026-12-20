// Q10-S01. Read-only reproduction against one local workbook, not a test of
// its provenance. Never apply a preview or resolve the workbook's own links.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {extractBaseline} from '../scripts/baseline-data.mjs';

const root = new URL('../../great-game-demo/', import.meta.url);
const git = (...args) => execFileSync('git', ['--no-optional-locks', ...args],
  {cwd: root, encoding: 'utf8'}).trim();
assert.equal(git('rev-parse', 'HEAD'), 'da6ba24448759bf9f3b32ead81dcb7c01a9dc9ac');
assert.equal(git('status', '--porcelain', '--', 'src', 'package.json', 'package-lock.json'), '');
const name = 'palladio_sample_People_Places.xlsx';
const bytes = readFileSync(new URL('discovery/external-samples/' + name, root));
assert.equal(createHash('sha256').update(bytes).digest('hex'),
  '43ad9217870929962de4452b6a4dca0669800a8ba5c4c67ff420073705f3bf4f');
const {inspectAndParseWorkbook} = await import(new URL('src/domain/xlsxImporter.ts', root));
const {normalizeBaseline} = await import(new URL('src/domain/queryEngine.ts', root));
const baseline = extractBaseline(readFileSync(new URL('../site/index.html', import.meta.url), 'utf8'));
const boundaries = baseline.boundaryGeoJSON.value;
assert.equal(boundaries.features.length, 22);
assert.equal(baseline.PERIODS.value.length, 6);

function inspect(fallback) {
  const p = inspectAndParseWorkbook(
    bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), name, fallback);
  assert.equal(p.schemaMode, 'legacy-flat');
  assert.equal(p.totalRows, 142);
  assert.deepEqual(p.sheets.map(s => [s.sheetName, s.detectedRole, s.rowCount, s.columns.length]),
    [['People', 'unknown', 73, 11], ['Places', 'unknown', 69, 2]]);
  assert.deepEqual(p.sheets.flatMap(s => s.columns.filter(c => c.mappedCoreField)
    .map(c => [s.sheetName, c.name, c.mappedCoreField])), [['People', 'Name', 'name']]);
  assert.equal(p.unknownColumns.length, 12);
  assert.ok(p.unknownColumns.every(c => c.defaultDisposition === 'raw_extra_private'));
  assert.deepEqual([p.totalWarnings, p.blockCount, p.warnCount, p.infoCount,
    p.autoCleanCount, p.gateFindings.length], [0, 0, 0, 0, 0, 0]);
  assert.deepEqual(p.rowStatus, {});
  // Count values exposed by the preview. Input cell types and lost values
  // before the workbook was created require an independent source comparison.
  const counts = p.editableSheets.map(({sheetName, headers, rows}, i) => {
    const present = headers.map(h => rows.filter(r => String(r[h] ?? '').trim() !== '').length);
    assert.deepEqual(present, p.sheets[i].columns.map(c => c.nonEmptyCount));
    const clean = rows.filter((_, j) => (p.rowStatus[sheetName]?.[j] ?? 'CLEAN') === 'CLEAN').length;
    return [sheetName, rows.length, headers.length, present.reduce((a, b) => a + b, 0), clean];
  });
  assert.deepEqual(counts, [['People', 73, 11, 665, 73], ['Places', 69, 2, 138, 69]]);
  const ds = p.dataset;
  assert.deepEqual(ds.meta.summary, {routes: 0, markers: 0, globalEvents: 0, periods: 0});
  assert.equal(normalizeBaseline(ds).length, 0);
  assert.deepEqual(ds.periods, [{id: 'ALL', start: 1797, end: 1921}]);
  assert.deepEqual(ds.periodOverviews, []);
  assert.deepEqual(ds.waypoints, {});
  assert.deepEqual(ds.syncPairs, []);
  assert.equal(ds.boundaryGeoJSON, fallback);
  return ds.boundaryGeoJSON.features.length;
}

// Same bytes, only the caller-supplied fallback changes.
assert.deepEqual([inspect(boundaries), inspect({type: 'FeatureCollection', features: []})], [22, 0]);
// Check the source used to interpret a missing row status, without mounting
// the React component or invoking its private-draft button.
const ui = readFileSync(new URL('src/features/DataImportView.tsx', root), 'utf8');
for (const code of ["unknown: '未归类工作表'", "CLEAN: '通过'",
  "inspection.rowStatus[shName]?.[rIdx] ?? 'CLEAN'", 'ROW_STATUS_LABEL[status]',
  'inspectAndParseWorkbook(buf, file.name, publishedDataset.boundaryGeoJSON)']) {
  assert.ok(ui.includes(code), 'Recheck the Demo UI source before interpreting the results');
}
console.log('People: 73 rows, 11 columns, 665 nonempty cells. Places: 69, 2, 138.');
console.log('2 unclassified sheets. 0 alerts, 142 fallback CLEAN labels by source, 0 query items.');
console.log('No input periods. Default ALL 1797–1921. Caller boundaries 22 vs 0. No draft applied.');
