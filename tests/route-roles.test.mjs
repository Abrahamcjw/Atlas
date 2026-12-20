// Q02-S02.01: source facets only. No inferred visits, completed journeys or new subjects.
import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { extractBaseline } from '../scripts/baseline-data.mjs';

const data = extractBaseline(readFileSync(new URL('../site/index.html', import.meta.url), 'utf8'));
const tables = ['ROUTES', 'TRADE_ROUTES', 'CULTURE_ROUTES'];
const types = ['actual', 'planned_uncompleted', 'antecedent', 'trade', 'cultural'];

function indexRow(row, table, index, lang = '') {
  const roles = new Set();
  if (table === 'TRADE_ROUTES' || row.type === 'trade') roles.add('trade');
  if (table === 'CULTURE_ROUTES' || row.type === 'cultural') roles.add('cultural');
  if (types.includes(row.type)) roles.add(row.type);
  return {
    source: lang + table + '#' + index, table, index, id: row.id,
    type: row.type, actor: row.actor, unknown: !types.includes(row.type), roles,
  };
}
const read = lang => tables.flatMap(t =>
  data[lang + t].value.map((r,i) => indexRow(r,t,i,lang)));
const routes = read('');
const find = id => routes.find(r => r.id === id);
const select = role => routes.filter(r => r.roles.has(role));
const ids = rows => rows.map(r => r.id).sort();

test('Q02-S02.01 source table, literal type and actor survive role indexing', () => {
  const before = JSON.stringify(data);
  assert.deepEqual(tables.map(t => types.map(type =>
    routes.filter(r => r.table === t && r.type === type).length)), [
    [134,5,1,1,1], [0,1,0,18,0], [0,0,0,0,26],
  ]);
  for (const [lang,size] of [['',187],['TW_',187],['EN_',187],['RU_',11]]) {
    const rows = read(lang);
    assert.equal(rows.length,size);
    assert.equal(new Set(ids(rows)).size,size);
    for (const r of rows) {
      const src = data[lang+r.table].value[r.index];
      assert.deepEqual([r.id,r.type,r.actor],[src.id,src.type,src.actor]);
      const ref = find(r.id);
      assert.deepEqual([r.table,r.type,r.actor],[ref.table,ref.type,ref.actor]);
      assert.equal(r.unknown,false);
    }
  }
  const movement = find('basmachi_1918');
  assert.deepEqual([movement.table,movement.actor,movement.type],['ROUTES','Central Asian','actual']);
  assert.deepEqual([...movement.roles],['actual']);
  assert.equal(JSON.stringify(data),before);
});

test('Q02-S02.01 cross-table roles, intersections and unions count each source once', () => {
  const trade = select('trade');
  const culture = select('cultural');
  const plans = select('planned_uncompleted');
  assert.deepEqual([trade.length,culture.length,plans.length],[20,27,6]);
  assert.deepEqual(ids(trade.filter(r => r.table !== 'TRADE_ROUTES')),['transcaspian_railway_1898']);
  assert.deepEqual(ids(culture.filter(r => r.table !== 'CULTURE_ROUTES')),['ottoman_caliphal_response']);
  const railway = find('berlin_baghdad_railway');
  assert.deepEqual([railway.table,railway.type,railway.actor],['TRADE_ROUTES','planned_uncompleted','German']);
  assert.deepEqual(ids(trade.filter(r => r.roles.has('planned_uncompleted'))),[railway.id]);
  const union = new Set([...trade,...plans].map(r => r.source));
  assert.equal(union.size,25);
  assert.ok(union.has(railway.source));
  assert.deepEqual(select('antecedent').map(r => r.id),['bekovich']);
  assert.ok(!plans.some(r => r.id === 'bekovich'));
  for (const id of ['paul_expedition','kashmir_mission_planned']) {
    assert.deepEqual([...find(id).roles],['planned_uncompleted']);
  }
  assert.match(data.ROUTES.value[find('paul_expedition').index].connection,/下令折返/);
  assert.match(data.ROUTES.value[find('kashmir_mission_planned').index].name,/未执行/);
});

test('Q02-S02.01 unknown type stays unresolved; labels and appearance cannot determine it', () => {
  const raw = data.ROUTES.value[find('basmachi_1918').index];
  const probe = {...raw, type:'unmapped_sample', actor:'trade', color:'#7B2D8B'};
  const ordinary = indexRow(probe,'ROUTES',0);
  assert.equal(ordinary.type,probe.type);
  assert.equal(ordinary.unknown,true);
  assert.equal(ordinary.roles.size,0);
  const trade = indexRow(probe,'TRADE_ROUTES',0);
  assert.equal(trade.unknown,true);
  assert.deepEqual([...trade.roles],['trade']);
  assert.equal(raw.type,'actual');
});
