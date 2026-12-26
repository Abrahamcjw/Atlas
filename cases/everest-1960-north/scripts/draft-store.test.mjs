import assert from 'node:assert/strict';
import { once } from 'node:events';
import {
  mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createCaseServer } from './serve.mjs';
import { validDraft } from './validate.mjs';

// npm run test:store needs only Node. The same suite can run in the case's Vitest discovery.
const { test } = process.env.VITEST ? await import('vitest') : await import('node:test');

function sample() {
  return ['acclimatization', 'summit_daily', 'summit_hourly'].map((phase, i) => ({
    id: 'test_' + i, phase, nonlinearX: 50, date: '1960-05-01', timeLabel: '05-01',
    shortLabel: '示例', title: '本地测试', summary: '', stage: 'ridge',
    precision: 'exact', elevationM: null, nodeId: null, routeNodeIds: [],
    personIds: [], sources: [], variants: [], hasDispute: false,
  }));
}

async function run(root, check) {
  const server = createCaseServer(root).listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = 'http://127.0.0.1:' + server.address().port;
  const get = (path = '/api/draft', init = {}) => fetch(base + path, init);
  const put = (body, headers = {}) => get('/api/draft', {
    method: 'PUT', headers: { Origin: base, 'Content-Type': 'application/json', ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
  try {
    await check({ get, put });
  } finally {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
  }
}

async function fixture(check) {
  const root = mkdtempSync(join(tmpdir(), 'case01-'));
  try {
    mkdirSync(join(root, 'dist'));
    writeFileSync(join(root, 'dist', 'index.html'), '<title>离线自测</title>');
    await check(root);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

test('三层校验覆盖缺项、引用、日期、异说来源和同层次序', () => {
  const rows = sample();
  assert.equal(validDraft(rows), true);
  assert.equal(validDraft(rows.slice(1)), false);
  for (const patch of [
    { extra: 1 }, { id: rows[1].id }, { phase: 'missing' }, { title: null }, { nodeId: 'absent' },
    { personIds: ['absent'] }, { routeNodeIds: ['absent'] }, {nodeId:'c3_6400',routeNodeIds:['c4_north_col']}, { elevationM: 0 },
    { sources: [{}] }, { sources: [' '] }, { sources: null }, { hasDispute: true },
    { hasDispute: true, variants: [{ label: '甲', text: '乙', sources: [null] }] },
    { timeLabel: '05-02' }, { date: '1960-02-30', timeLabel: '02-30' },
    { nonlinearX: Infinity }, { nonlinearX: 100 },
    { precision: 'missing', nodeId: 'c3_6400' }, { precision: 'missing', elevationM: 6680 },
    { precision: 'missing', routeNodeIds: ['c3_6400'] }, { precision: 'missing', personIds: ['xu_jing'] },
  ]) {
    assert.equal(validDraft([{ ...rows[0], ...patch }, ...rows.slice(1)]), false, JSON.stringify(patch));
  }
  const later = { ...rows[2], id: 'fourth', nonlinearX: 70 };
  assert.equal(validDraft([...rows, later]), true);
  assert.equal(validDraft([...rows, { ...later, nonlinearX: 50 }]), false);
  assert.equal(validDraft([...rows, { ...later, date: '1960-04-30', timeLabel: '04-30' }]), false);
});

test('日期范围核验拒绝倒序和不存在的终止日，跨月、夜间、约时记录不受影响', () => {
  const rows = sample();
  const valid = timeLabel => validDraft([{...rows[0], timeLabel}, ...rows.slice(1)]);
  for (const label of ['05-01 → 04-30','1960-05-01→1960-02-29','05-01 → 06-31',
      '05-01 23:00 → 04-30 01:00']) assert.equal(valid(label), false, label);
  for (const label of ['05-01 → 05-01','05-01 → 06-01','05-01 夜间 → 05-02 凌晨',
      '05-01 23:00 → 1960-05-02 01:00','05-01 22:00 → ~04:35（回推）',
      '05-01 18:00 / ~21:00']) assert.equal(valid(label), true, label);
});

test('写入三层记录，重启后恢复，两个窗口并发保存只成功一次', () => fixture(async (root) => {
  const rows = sample();
  rows[1] = { ...rows[1], precision: 'missing' };
  rows[2] = { ...rows[2], sources: ['甲'], hasDispute: true,
    variants: [{ label: '异说', text: '待考', sources: [] }] };
  await run(root, async ({ get, put }) => {
    assert.deepEqual(await (await get()).json(), { revision: 0, rows: null });
    assert.deepEqual(await (await put({ revision: 0, rows })).json(), { revision: 1, rows });
  });
  await run(root, async ({ get, put }) => {
    assert.deepEqual(await (await get()).json(), { revision: 1, rows });
    const attempts = ['窗口一', '窗口二'].map((title) => [{ ...rows[0], title }, ...rows.slice(1)]);
    const replies = await Promise.all(attempts.map((values) => put({ revision: 1, rows: values })));
    assert.deepEqual(replies.map((r) => r.status).sort(), [200, 409]);
    const winner = attempts[replies.findIndex((r) => r.ok)];
    assert.deepEqual(await (await get()).json(), { revision: 2, rows: winner });
    assert.deepEqual(readdirSync(join(root, '.local-data')), ['draft.json']);
  });
}));

test('非同源、损坏、过大和不完整的请求均不得写入', () => fixture(async (root) => {
  await run(root, async ({ get, put }) => {
    const draft = { revision: 0, rows: sample() };
    assert.equal((await put(draft, { Origin: 'http://other.invalid' })).status, 403);
    assert.equal((await get('/api/draft', { method: 'PUT' })).status, 403);
    assert.equal((await put(draft, { 'Content-Type': 'text/plain' })).status, 415);
    assert.equal((await put('{')).status, 400);
    assert.equal((await put(' '.repeat(2 * 1024 * 1024 + 1))).status, 413);
    assert.equal((await put({ ...draft, rows: [] })).status, 422);
    draft.rows[0].timeLabel = '05-01 → 04-30';
    assert.equal((await put(draft)).status, 422);
    assert.equal((await get('/api/draft', { method: 'DELETE' })).status, 405);
    assert.deepEqual(await (await get()).json(), { revision: 0, rows: null });
    assert.deepEqual(readdirSync(root), ['dist']);
  });
}));

test('损坏草稿与源码均不会被覆盖，静态服务只提供 dist 内资源', () => fixture(async (root) => {
  const data = join(root, '.local-data');
  mkdirSync(data);
  writeFileSync(join(data, 'draft.json'), '{');
  writeFileSync(join(root, 'source.json'), 'private');
  if (process.platform !== 'win32') symlinkSync(join(root, 'source.json'), join(root, 'dist', 'outside.json'));
  await run(root, async ({ get, put }) => {
    assert.equal((await get()).status, 500);
    assert.equal((await put({ revision: 0, rows: sample() })).status, 500);
    assert.equal(readFileSync(join(data, 'draft.json'), 'utf8'), '{');
    assert.equal(await (await get('/')).text(), '<title>离线自测</title>');
    assert.equal((await get('/index.html?v=1', { method: 'HEAD' })).status, 200);
    for (const path of ['/.local-data/draft.json', '/..%2Fsource.json', '/source.json', '/outside.json', '/%fe']) {
      assert.equal((await get(path)).status, 404, path);
    }
  });
}));

test('本机草稿目录不可重定向到静态目录', () => fixture(async (root) => {
  symlinkSync(join(root, 'dist'), join(root, '.local-data'), 'junction');
  await run(root, async ({ get, put }) => {
    assert.equal((await get()).status, 500);
    assert.equal((await put({ revision: 0, rows: sample() })).status, 500);
    assert.deepEqual(readdirSync(join(root, 'dist')), ['index.html']);
  });
}));
