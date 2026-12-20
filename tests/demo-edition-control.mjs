// Compare three previews in memory. Neither a display label nor a year establishes an edition.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';

const demo = new URL('../../great-game-demo/', import.meta.url);
const git = (...args) => execFileSync('git', ['--no-optional-locks', ...args],
  {cwd: demo, encoding: 'utf8'}).trim();
assert.equal(git('rev-parse', 'HEAD'), 'da6ba24448759bf9f3b32ead81dcb7c01a9dc9ac');
assert.equal(git('status', '--porcelain', '--', 'src', 'package.json', 'package-lock.json'), '');
const name = 'great-game-q1-q15-lite.xlsx';
const bytes = readFileSync(new URL('public/data/' + name, demo));
assert.equal(createHash('sha256').update(bytes).digest('hex'),
  'b4b44ad745b7803d2c677d293a69e494e4289da0aaafeb90f8bab71ebc825967');
const {inspectAndParseWorkbook, inspectEditableSheets} =
  await import(new URL('src/domain/xlsxImporter.ts', demo));
const original = inspectAndParseWorkbook(Uint8Array.from(bytes).buffer, name, []);
assert.equal(original.schemaMode, 'q1-q15-normalized');
const source = sheets => sheets.find(s => s.sheetName === 'Sources').rows
  .find(r => r.source_id === 'src_pottinger_1816');
const label = result => {
  const found = Object.values(result.dataset).filter(Array.isArray).flat()
    .filter(r => r.id === 'obj_nushki');
  assert.equal(found.length, 1);
  assert.equal(found[0].references.length, 1);
  return found[0].references[0];
};
const blocks = result => result.gateFindings.filter(f => f.severity === 'BLOCK').map(f => f.targetId);
assert.deepEqual(blocks(original), ['obj_revoked_tombstone', 'rel_06_gate_trap', 'src_private_scan_unknown']);
assert.equal(source(original.editableSheets).edition, 'London, 1816');
assert.equal(source(original.editableSheets).pub_year_edtf, '1816');
assert.match(label(original), /\(London, 1816\) \[Ch\. 5–7\]/);
function simulate(edition) {
  const sheets = structuredClone(original.editableSheets);
  source(sheets).edition = edition;
  const result = inspectEditableSheets(sheets, name, bytes.length, []);
  assert.deepEqual(blocks(result), blocks(original));
  assert.equal(source(result.editableSheets).edition, edition);
  return label(result);
}
const blank = simulate('');
assert.match(blank, /\(1816\) \[Ch\. 5–7\]/);
assert.equal(blank, simulate('1816'));
assert.notEqual(blank, label(original));
assert.equal(source(original.editableSheets).edition, 'London, 1816');
console.log('obj_nushki | original:', label(original), '| both simulated labels:', blank);
