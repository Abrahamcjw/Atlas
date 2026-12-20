// Q07-S08.02. Main repo only. Load the existing extractor without a sibling
// directory, DOM, map, or any relative module resolution.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {extractBaseline} from '../scripts/baseline-data.mjs';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const html = read('site/index.html');
const rows = extractBaseline(html).CULTURE_ROUTES.value;

test('baseline extraction can run without the original map page or module neighbours', async () => {
  assert.equal(typeof document, 'undefined');
  const code = Buffer.from(read('scripts/baseline-data.mjs')).toString('base64');
  const standalone = await import('data:text/javascript;base64,' + code);
  assert.deepEqual(standalone.extractBaseline(html).CULTURE_ROUTES.value, rows);
  assert.equal(rows.length, 26);
});

test('culture routes at the end of travel writing in 1827 provide a fixed replay case', () => {
  const at = year => rows.filter(r => r.year_start <= year && r.year_end >= year).map(r => r.id);
  assert.deepEqual(at(1827), [
    'culture_travel_writing', 'culture_qajar_portraiture', 'culture_trigonometrical_survey',
    'culture_russian_orientalism', 'culture_khanates_diplomacy', 'culture_naqshbandi_network'
  ]);
  assert.deepEqual(at(1828), at(1827).slice(1));
});
