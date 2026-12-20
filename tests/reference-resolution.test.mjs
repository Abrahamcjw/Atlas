// Q04-S04.01 / S05. A local author simulation, never a catalogue or a permission service.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {extractBaseline} from '../scripts/baseline-data.mjs';

const html = readFileSync(new URL('../site/index.html', import.meta.url), 'utf8');
const snapshot = createHash('sha256').update(html).digest('hex');
const data = extractBaseline(html);
const tables = ['ROUTES', 'TRADE_ROUTES', 'CULTURE_ROUTES',
  'MARKERS', 'NONCOMBATANT_MARKERS', 'PERIODIZATION_MARKERS'];
const refs = tables.flatMap(table => data[table].value.flatMap((row, i) =>
  row.references.map((text, k) => ({
    key: JSON.stringify([snapshot, table, i, k]), id: row.id, text, url: row.ref_urls?.[k]
  }))));
const original = structuredClone(refs);
const byKey = new Map(refs.map(ref => [ref.key, ref]));
const lan = refs.filter(ref => ref.text === '蓝琪《中亚史》. 商务印书馆.');
const combined = refs.find(ref => ref.id === 'period_anglo_russian_1907');
const longForm = refs.find(ref => ref.id === 'period_sergeev_1856' && ref.url === combined.url);

// All positions are in one pre-authorized snapshot. A label addresses a piece of
// the bibliographic string, never an excerpt from the cited book.
function piece(ref, label = ref.text) {
  const start = ref.text.indexOf(label);
  assert.ok(start >= 0 && start === ref.text.lastIndexOf(label));
  return {key: ref.key, start, label, work: null, edition: null, locator: null};
}

function notebook() {
  const history = [{rows: [], parent: null}];
  const current = () => history.at(-1);
  function save(author, reason, rows, parent = history.length - 1) {
    assert.ok(author === 'mock-author' && reason.trim(), 'author and reason required');
    const occupied = new Map();
    for (const row of rows) {
      const ref = byKey.get(row.key);
      assert.ok(ref && Number.isInteger(row.start) && row.start >= 0 &&
        row.label.trim() && ref.text.startsWith(row.label, row.start), 'stale source');
      assert.ok(Object.keys(row).every(k => ['key', 'start', 'label', 'work', 'edition', 'locator'].includes(k)),
        'unexpected field');
      const end = row.start + row.label.length;
      const ranges = occupied.get(row.key) ?? [];
      assert.ok(ranges.every(([a,b]) => b <= row.start || a >= end), 'overlapping annotations');
      occupied.set(row.key, [...ranges, [row.start, end]]);
    }
    history.push({author, reason, rows: structuredClone(rows), parent});
  }
  return {
    history,
    read: (index = history.length - 1) => structuredClone(history[index].rows),
    split(author, ref, labels) {
      // Only this hand-selected delimiter and a complete ordered split are tested.
      const source = byKey.get(ref.key);
      assert.ok(source && source.text === ref.text, 'stale source');
      assert.deepEqual(labels, source.text.split('; '));
      assert.ok(labels.length > 1, 'expected a composite');
      assert.ok(!current().rows.some(r => r.key === ref.key), 'already split');
      save(author, 'simulate split', [...current().rows, ...labels.map(s => piece(ref, s))]);
    },
    add(author, rows) {
      assert.ok(rows.every(r => byKey.get(r.key)?.text === r.label), 'stale source');
      save(author, 'simulate separate attributions', [...current().rows, ...rows]);
    },
    attribute(author, target, work) {
      const rows = current().rows;
      const i = rows.findIndex(r => r.key === target.key && r.start === target.start && r.label === target.label);
      assert.ok(i >= 0 && !rows[i].work && work);
      save(author, 'simulate author attribution', rows.map((r, j) => j === i ? {...r, work} : r));
    },
    merge(author, from, to) {
      const rows = current().rows;
      assert.ok(from && to && from !== to && [from, to].every(w => rows.some(r => r.work === w)));
      save(author, 'simulate same work', rows.map(r => r.work === from ? {...r, work: to} : r));
    },
    undo(author) {
      const target = current().parent;
      assert.notEqual(target, null);
      save(author, 'undo revision ' + (history.length - 1), history[target].rows, history[target].parent);
    }
  };
}

const author = 'mock-author';
test('Q04-S04.01 same text is a prompt only; even distinct link targets stay local', () => {
  const book = notebook();
  const linked = lan.filter(ref => ref.url);
  assert.deepEqual([refs.length, byKey.size, lan.length, linked.length, new Set(linked.map(r => r.url)).size],
    [1142, 1142, 38, 5, 5]);
  assert.deepEqual(book.read(), []);
  const rows = linked.map((r, i) => ({...piece(r), work: 'mock-' + i}));
  assert.throws(() => book.add('matcher', rows), /author/);
  book.add(author, rows);
  assert.throws(() => book.merge('matcher', 'mock-1', 'mock-0'), /author/);
  book.merge(author, 'mock-1', 'mock-0');
  assert.equal(new Set(book.read().map(r => r.work)).size, 4);
  assert.deepEqual(book.read().map(r => byKey.get(r.key).url), linked.map(r => r.url));
  assert.ok(book.read().every(r => r.edition === null && r.locator === null && !('url' in r)));
  assert.deepEqual(book.read(1), rows);
  book.undo(author);
  assert.deepEqual(book.read(), rows);
  assert.deepEqual(refs, original);
});

test('Q04-S04.01 three labels, one source slot, no inherited DOI; undo in reverse order', () => {
  const book = notebook();
  const labels = ['Sergeev 2013', 'Klein 1971', '傅正 2024'];
  assert.equal(combined.url, 'https://doi.org/10.1353/book.49277');
  assert.equal(refs.filter(r => r.id === combined.id).length, 1);
  assert.equal(new Set(refs.filter(r => r.id === longForm.id).map(r => JSON.parse(r.key)[2])).size, 3);
  assert.equal(longForm.text, 'Sergeev, Evgeny. The Great Game, 1856-1907. 2013.');
  assert.throws(() => book.split('matcher', combined, labels), /author/);
  assert.throws(() => book.split(author, combined, labels.slice().reverse()));
  book.split(author, combined, labels);
  const split = book.read();
  assert.deepEqual(split.map(r => r.label), labels);
  assert.ok(split.every(r => r.key === combined.key && r.work === null && !('url' in r)));
  assert.throws(() => book.split(author, combined, labels), /already split/);
  book.add(author, [{...piece(longForm), work: 'mock-long'}]);
  book.attribute(author, split[0], 'mock-short');
  const beforeMerge = book.read();
  book.merge(author, 'mock-short', 'mock-long');
  assert.deepEqual(book.read().map(r => r.work), ['mock-long', null, null, 'mock-long']);
  assert.deepEqual(book.read().map(r => r.key), [combined.key, combined.key, combined.key, longForm.key]);
  assert.ok(book.read().every(r => !('url' in r) && r.edition === null && r.locator === null));
  book.undo(author);
  assert.deepEqual(book.read(), beforeMerge);
  book.undo(author);
  assert.deepEqual(book.read().slice(0, 3), split);
  book.undo(author);
  assert.deepEqual(book.read(), split);
  book.undo(author);
  assert.deepEqual(book.read(), []);
  assert.deepEqual(book.read(1), split);
  assert.equal(book.history.length, 9);
  assert.deepEqual(refs, original);
});

test('Q04-S05 article page range cannot supply a locator; merge preserves edition-specific evidence', () => {
  const book = notebook();
  const pair = refs.filter(r => r.text.includes('Sistan in British Indian Frontier Policy') &&
    r.text.includes('pp. 90–102'));
  assert.deepEqual(pair.map(r => r.id), ['pottinger_route', 'christie_route']);
  const rows = pair.map(r => piece(r));
  assert.ok(rows.every(r => r.locator === null && r.edition === null));
  // These two hypothetical editions and locators do not describe the historical material.
  const annotated = rows.map((r, i) => ({...r, work: 'w' + i, edition: 'mock-edition-' + i,
    locator: 'mock-page-' + i}));
  book.add(author, annotated);
  book.merge(author, 'w1', 'w0');
  assert.deepEqual(book.read(), annotated.map(r => ({...r, work: 'w0'})));
  book.undo(author);
  assert.deepEqual(book.read(), annotated);
  assert.deepEqual(book.read(2), annotated.map(r => ({...r, work: 'w0'})));
});

test('Q04-S04.01 reject stale targets and unauthorized undo without adding revisions', () => {
  const book = notebook();
  book.add(author, [piece(longForm)]);
  const good = book.read();
  for (const change of [{key: 'another-snapshot'}, {key: combined.key}, {start: -1}, {start: 1}, {label: 'Klein'}]) {
    assert.throws(() => book.add(author, [{...good[0], ...change}]), /stale source/);
  }
  assert.throws(() => book.undo('matcher'), /author/);
  assert.equal(book.history.length, 2);
  assert.deepEqual(book.read(), good);
  assert.deepEqual(refs, original);
});

test('Q04-S04.01 reject truncated originals, duplicate annotations and copied links', () => {
  const book = notebook();
  const labels = combined.text.split('; ');
  const shorter = labels.slice(0, 2);
  assert.throws(() => book.split(author, {...combined, text: shorter.join('; ')}, shorter), /stale source/);
  assert.throws(() => book.add(author, [{...piece(longForm), url: combined.url}]), /unexpected field/);
  book.split(author, combined, labels);
  const initial = book.read();
  assert.throws(() => book.add(author, [{...initial[1], url: combined.url, work: 'mock-b'}]), /stale source/);
  assert.throws(() => book.add(author, [piece(combined)]), /overlapping annotations/);
  assert.throws(() => book.add(author, [piece(longForm), piece(longForm)]), /overlapping annotations/);
  assert.deepEqual(book.read(), initial);
  assert.equal(book.history.length, 2);
});
