// AC-P01 diagnostic. Read the existing local Demo dist. No file is approved for release.
// Separately run demo-build-isolated.mjs to reproduce the four sample copies from da6ba24.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { lstatSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../great-game-demo/', import.meta.url));
const sha = data => createHash('sha256').update(data).digest('hex');
const app = new Map([
  ['index.html', '84bd58a3cad27586f07039a779a578b22719db7d0b95f13a354a0c937170f339'],
  ['assets/cytoscape.esm-DxaRbQyT.js', 'd85c00b3f8a51e428961f19e0ddd876eab231fdaf873bf30f7e3d0a51d9e4bb1'],
  ['assets/index-CFVHwTzq.css', '09a3cd013044ba943787fe92a9a0c75cb9e4d744a585530655226c6a7ae79e35'],
  ['assets/index-DhT9nAIo.js', '77afb218311f5dc44a2677f27f06a0d2f480c2545432489d5886522c34db76ba']
]);
const samples = new Map([
  ['data/baseline-zh.json', 'de76fc06061f1b2a9df43168680775672eea2d0be7e44c0d279745963c4a6084'],
  ['data/great-game-baseline-plain.xlsx', 'a1795e9f4b8418a902e5c0dd4f0c92122e7c64968de020c7197e7e3b1d411034'],
  ['data/great-game-dirty-stress.xlsx', 'e7ba222153be0c54eea4731520ea39b5c52f9d7f7969a2817b005b3b6b2b6c87'],
  ['data/great-game-q1-q15-lite.xlsx', 'b4b44ad745b7803d2c677d293a69e494e4289da0aaafeb90f8bab71ebc825967']
]);
const files = new Map();
function visit(path, prefix = '') {
  assert.ok(lstatSync(path).isDirectory(), 'Expected a directory without redirection');
  for (const name of readdirSync(path)) {
    const full = join(path, name), info = lstatSync(full);
    if (info.isDirectory()) visit(full, prefix + name + '/');
    else {
      assert.ok(info.isFile(), 'Unexpected filesystem entry');
      files.set(prefix + name, sha(readFileSync(full)));
    }
  }
}
visit(join(root, 'dist'));
assert.deepEqual(files, new Map([...app, ...samples]), 'Local dist changed. Recheck the pinned fixture.');
const script = readFileSync(join(root, 'dist/assets/index-DhT9nAIo.js'), 'utf8');
for (const [path, hash] of samples) {
  assert.equal(sha(readFileSync(join(root, 'public', path))), hash, path);
  assert.ok(script.includes(path.slice('data/'.length)), path);
}
console.log('Observed local dist: 8 files. Three XLSX and one JSON match public/data. JS names all four.');

// Simulated file-level allowlist only. The four app files are local comparison fixtures.
// Matching bytes do not establish licensing, data permissions or a usable deployment.
function differences(actual, expected) {
  return [...new Set([...actual.keys(), ...expected.keys()])]
    .filter(path => actual.get(path) !== expected.get(path)).sort();
}
assert.deepEqual(differences(files, app), [...samples.keys()].sort());
const control = new Map([...files].filter(([name]) => app.has(name)));
assert.deepEqual(differences(control, app), []);
const workbook = samples.get('data/great-game-dirty-stress.xlsx');
const renamed = new Map(control).set('assets/nested/notes.bin', workbook);
assert.deepEqual(differences(renamed, app), ['assets/nested/notes.bin']);
const swapped = new Map(control).set('index.html', workbook);
assert.deepEqual(differences(swapped, app), ['index.html']);
const missing = new Map(control);
missing.delete('index.html');
assert.deepEqual(differences(missing, app), ['index.html']);
console.log('Simulated allowlist rejects 4 samples, renamed extra, replacement and missing file. No release.');
