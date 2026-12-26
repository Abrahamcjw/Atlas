import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { checkRecords, readAdrStatus } from '../scripts/check-records.mjs';

const checklist = 'specs/acceptance-checklist.md';
const adr = new Map([
  ['ADR-0028', 'Accepted'], ['ADR-0029', 'Accepted'],
  ['ADR-0019', 'Suspended'], ['ADR-0025', 'Superseded'],
]);
const main = {
  'AGENTS.md': '现行依据　ADR-0028、ADR-0029\n历史材料 ADR-0019 与 ADR-0025。',
  'discovery/topics/platform.md': '### Q02.03 旧问题\n历史案例 C99.Q09 与 C99.AC.route。',
  [checklist]: '## 基线验收\n| AC-A01 | Q02 | 未执行 |',
};

function sample(id, name) {
  const dir = 'cases/' + name;
  const manifest = dir + '/records.json';
  const entry = dir + '/TASKS.md';
  const topic = 'discovery/topics/' + name + '.md';
  const spec = 'specs/' + name + '.md';
  const source = dir + '/sources/notes.md';
  const pointer = 'data/references/' + name + '.md';
  const declaration = { id, entry, spec, sources: [{ source, pointer }] };
  const files = {
    [manifest]: JSON.stringify(declaration),
    [entry]: '# Case-' + id.slice(1) + ' 任务',
    [topic]: [
      '### ' + id + '.Q09.edit-read 编辑和阅读', '### ' + id + '.Q09.journey 验收场景',
      '旧号 ' + id + '.Q09。', '~~~', '### ' + id + '.Q09.edit-read 示例', '~~~',
    ].join('\n'),
    [spec]: '### ' + id + '.AC.route 路段核查\n关联问题　' + id + '.Q09.journey、' + id + '.Q09.edit-read',
    [pointer]: '# 资料目录\n\n允许多个说明段落。\n\n[原件](../../' + source + '#notes)',
    [source]: '# Notes\n\n记录待核。',
  };
  const results = [
    '## Case-' + id.slice(1) + ' 独立案例', '| 验收项 | 版本 | 状态 | 证据 |', '| --- | --- | --- | --- |',
    '| [' + id + '.AC.route](' + name + '.md) | 9f0973e | 待核 | 缺少定位依据 |',
    '| ' + id + '.AC.route | patch-abcdef12 | 通过 | 案例执行记录第 3 项 |',
  ].join('\n');
  return { files, results, declaration, manifest, entry, topic, spec, source, pointer };
}

function check(context) {
  return checkRecords(new Map(Object.entries(context)), adr);
}

const first = sample('C02', 'river');
const second = sample('C03', 'port');
const { manifest, declaration, entry, topic, spec, source, pointer } = first;
const docs = { ...main, ...first.files, [checklist]: main[checklist] + '\n' + first.results };
const both = { ...docs, ...second.files, [checklist]: docs[checklist] + '\n' + second.results };

test('无案例时保留主规格编号、旧号和历史 ADR 引用', () => {
  assert.deepEqual(check(main), []);
});

test('仅 C02，题号带后缀、代码示例、不同版本及多段索引可并存', () => {
  assert.deepEqual(check(docs), []);
  assert.deepEqual(check(Object.fromEntries(Object.entries(docs).reverse())), []);
});

test('多案例可复用同一局部题号与验收项名称', () => {
  assert.deepEqual(check(both), []);
});

test('无需另设史料索引的案例可以使用案内规格', () => {
  const local = { ...docs };
  const localSpec = 'cases/river/requirements.md';
  local[manifest] = JSON.stringify({ ...declaration, spec: localSpec, sources: [] });
  local[localSpec] = local[spec];
  local[checklist] = local[checklist].replace('river.md', '../' + localSpec);
  for (const file of [spec, pointer, source]) delete local[file];
  assert.deepEqual(check(local), []);
});

test('案例与正式引用一起退出，剩余案例和主仓仍可单独检查', () => {
  const remaining = { ...both };
  for (const item of [first, second]) {
    for (const path of Object.keys(item.files)) delete remaining[path];
    remaining[checklist] = remaining[checklist].replace('\n' + item.results, '');
    assert.deepEqual(check(remaining), []);
  }
});

test('只有正式记录、没有声明时拒绝孤立引用', () => {
  const orphan = { ...docs };
  delete orphan[manifest];
  assert.match(check(orphan).join('\n'), /unknown-case.*C02/);
  assert.match(check({ ...main, [checklist]: first.results }).join('\n'), /unknown-ac.*C02/);
});

test('跨案例不得借用已定义的题号或调换已声明的规格', () => {
  assert.match(check({ ...both, [spec]: docs[spec].replace('C02.Q09.journey', 'C03.Q09.journey') }).join('\n'),
    /unknown-question.*C03.Q09/);
  assert.match(check({ ...both, [spec]: both[second.spec], [second.spec]: both[spec] }).join('\n'), /case-spec/);
});

test('ADR 正文仅接受单一完整状态，保留带注释的状态声明', () => {
  assert.equal(readAdrStatus('- 状态：Accepted（已确认）'), 'Accepted');
  for (const body of ['', '- 状态：AcceptedOld', '- 状态：Accepted\n- 状态：Suspended', '- 状态：Accepted（已确认） Suspended']) {
    assert.notEqual(readAdrStatus(body), 'Accepted');
  }
});

test('文档命令从仓库根发现登记，拒绝 ADR 状态不一致和失效链接', t => {
  const cwd = mkdtempSync(join(tmpdir(), 'check-docs-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const script = fileURLToPath(new URL('../scripts/check-docs.mjs', import.meta.url));
  const run = () => spawnSync(process.execPath, [script], { cwd, encoding: 'utf8' });
  function write(files) {
    for (const [file, text] of Object.entries(files)) {
      const destination = join(cwd, file);
      mkdirSync(dirname(destination), { recursive: true });
      writeFileSync(destination, text);
    }
  }
  write({
    ...main,
    'discovery/index.md': '| D02 | 记录 |',
    'adr/README.md': '| [0028-a.md](0028-a.md) | Accepted |\n| [0029-b.md](0029-b.md) | Accepted |',
    'adr/0028-a.md': '- 状态：Accepted',
    'adr/0029-b.md': '- 状态：Accepted',
  });
  for (const fixture of [main, docs, both]) {
    write(fixture);
    const result = run();
    assert.equal(result.status, 0, result.stderr);
  }
  write({
    'adr/0029-b.md': '- 状态：Suspended',
    [pointer]: '[索引](../../' + source + '#absent) [入口](../../cases/removed/TASKS.md)',
    [second.manifest]: '{',
  });
  const result = run();
  assert.equal(result.status, 1);
  for (const rule of ['adr-status-mismatch', 'broken-link', 'broken-anchor', 'case-manifest']) {
    assert.ok(result.stderr.includes('[' + rule + ']'), result.stderr);
  }
});

test('登记的入口、主档、证据指针与规格都必须存在', () => {
  for (const file of [entry, source, pointer, spec]) {
    const missing = { ...docs };
    delete missing[file];
    assert.ok(check(missing).some(error => error.startsWith('[case-file]') && error.includes(file)), file);
  }
});

const bad = [
  ['声明无法解析', manifest, '{', 'case-manifest'],
  ['声明缺字段', manifest, '{}', 'case-manifest'],
  ['错误的证据清单', manifest, JSON.stringify({ ...declaration, sources: [null] }), 'case-manifest'],
  ['案例号重复', 'cases/copy/records.json', docs[manifest], 'duplicate-case'],
  ['声明路径越出仓库', manifest, JSON.stringify({ ...declaration, spec: '../else.md' }), 'case-file'],
  ['入口借用其他案例', manifest, JSON.stringify({ ...declaration, entry: second.entry }), 'case-file'],
  ['主档空白', source, '  ', 'case-file'],
  ['指针链接到其他材料', pointer, '[引用](../../AGENTS.md)', 'source-pointer'],
  ['只在示例中保留链接', pointer, '~~~\n' + docs[pointer] + '\n~~~', 'source-pointer'],
  ['声明的规格无正式条件', spec, '# 仅留标题', 'case-spec'],
  ['跨专题题号重复', 'discovery/topics/other.md', '### C02.Q09.edit-read 重复', 'duplicate-record'],
  ['代码格式不能绕过唯一性', 'specs/other.md', '### `C02.AC.route` 重复', 'duplicate-record'],
  ['验收条件重复', 'specs/other.md', docs[spec], 'duplicate-record'],
  ['缺题干', topic, docs[topic].replace(' 验收场景', ''), 'record-heading'],
  ['只留旧号', spec, docs[spec].replace('.journey', ''), 'unknown-question'],
  ['漏关联问题', spec, docs[spec].split('\n')[0], 'missing-question'],
  ['验收项未定义', spec, '', 'unknown-ac'],
  ['验收表未覆盖', checklist, '', 'missing-result'],
  ['验收项串案例', checklist, docs[checklist].replace('Case-02', 'Case-03'), 'result-row'],
  ['验收结果离开所属章节', checklist, docs[checklist].replace('## Case-02 独立案例', ''), 'result-row'],
  ['版本缺失', checklist, docs[checklist].replace('9f0973e', ''), 'result-version'],
  ['多个版本拼成通过', checklist, docs[checklist].replace('patch-abcdef12', '9f0973e、e4b7813'), 'result-version'],
  ['同版结论互相冲突', checklist, docs[checklist].replace('patch-abcdef12', '9F0973E'), 'conflicting-result'],
  ['短号与完整提交不能各报一个状态', checklist, docs[checklist].replace('patch-abcdef12', '9f0973e570ce1070d2f1a7146d3358a2fb134cab'), 'conflicting-result'],
  ['缺少通过证据', checklist, docs[checklist].replace('案例执行记录第 3 项', ''), 'result-evidence'],
  ['待核项缺说明', checklist, docs[checklist].replace('缺少定位依据', '—'), 'result-evidence'],
  ['漏现行依据', 'AGENTS.md', '历史 ADR-0028', 'missing-basis'],
  ['引用已暂停决策', 'AGENTS.md', '现行依据　ADR-0028、ADR-0019', 'inactive-basis'],
  ['专题误用已替代决策', topic, docs[topic] + '\n现行依据 ADR-0025', 'inactive-basis'],
  ['误用未登记决策', spec, docs[spec] + '\n现行依据 ADR-9999', 'inactive-basis'],
];
for (const [scenario, file, content, rule] of bad) {
  test(scenario, () => {
    const errors = check({ ...docs, [file]: content });
    assert.ok(errors.some(error => error.startsWith('[' + rule + ']')), errors.join('\n'));
  });
}
