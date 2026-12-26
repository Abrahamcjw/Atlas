import assert from 'node:assert/strict';
import test from 'node:test';
import { checkRecords, readAdrStatus } from '../scripts/check-records.mjs';

const topic = 'discovery/topics/everest-1960.md';
const spec = 'specs/everest-1960.md';
const checklist = 'specs/acceptance-checklist.md';
const name = '1960-珠穆朗玛峰北坡首登-史料核验.md';
const source = 'cases/everest-1960-north/sources/' + name;
const index = 'data/references/' + name;
const adr = new Map([
  ['ADR-0028', 'Accepted'], ['ADR-0019', 'Suspended'], ['ADR-0025', 'Superseded'],
]);
const docs = {
  'AGENTS.md': '现行依据　ADR-0028\n历史材料 ADR-0019 与 ADR-0025。',
  [topic]: [
    '### C01.Q09.edit-read 编辑和阅读', '### C01.Q09.journey 验收场景',
    '旧号 C01.Q09。参见 C01.Q09.journey。', '~~~', '### C01.Q09.edit-read 示例', '~~~',
  ].join('\n'),
  [spec]: '### C01.AC.route 路段核查\n关联问题　C01.Q09.journey、C01.Q09.edit-read',
  [checklist]: [
    '## Case-01 独立案例', '| 验收项 | 版本 | 状态 | 证据 |', '| --- | --- | --- | --- |',
    '| [C01.AC.route](everest-1960.md#route) | 9f0973e | 待核 | 缺少营址定位依据 |',
    '| C01.AC.route | patch-abcdef12 | 通过 | 案例执行记录第 3 项 |',
  ].join('\n'),
  [index]: '# 核验表\n\n[原件](../../' + source + ')',
  [source]: '# 珠峰史料\n\n## 营址\n\n八号营地定位待核。',
};

function check(context) {
  return checkRecords(new Map(Object.entries(context)), adr);
}

test('同号异题、正文引用、示例、历史 ADR、分别登记版本可并存', () => {
  assert.deepEqual(check(docs), []);
  // File enumeration order cannot change whether the references resolve.
  assert.deepEqual(check(Object.fromEntries(Object.entries(docs).reverse())), []);
});

test('ADR 正文仅接受单一完整状态，保留带注释的状态声明', () => {
  assert.equal(readAdrStatus('- 状态：Accepted（已确认）'), 'Accepted');
  for (const body of ['', '- 状态：AcceptedOld', '- 状态：Accepted\n- 状态：Suspended']) {
    assert.notEqual(readAdrStatus(body), 'Accepted');
  }
});

test('不可同时删去珠峰规格和验收结果', () => {
  assert.match(check({ ...docs, [spec]: '', [checklist]: '' }).join('\n'), /missing-case/);
});

test('关联问题已在另一个案例定义也不能串用', () => {
  const result = check({
    ...docs, [topic]: docs[topic] + '\n### C02.Q10 另一案例',
    [spec]: docs[spec].replace('C01.Q09.journey', 'C02.Q10'),
  });
  assert.match(result.join('\n'), /unknown-question.*C02.Q10/);
});

const bad = [
  ['跨专题题号重复', 'discovery/topics/other.md', '### C01.Q09.edit-read 重复', 'duplicate-record'],
  ['代码格式不能绕过唯一性', 'specs/other.md', '### `C01.AC.route` 重复', 'duplicate-record'],
  ['验收条件重复', 'specs/other.md', docs[spec], 'duplicate-record'],
  ['缺题干', topic, docs[topic].replace(' 验收场景', ''), 'record-heading'],
  ['只留旧号', spec, docs[spec].replace('.journey', ''), 'unknown-question'],
  ['漏关联问题', spec, docs[spec].split('\n')[0], 'missing-question'],
  ['验收项未定义', spec, '', 'unknown-ac'],
  ['验收表未覆盖', checklist, '', 'missing-result'],
  ['验收项串案例', checklist, docs[checklist].replace('Case-01', 'Case-02'), 'result-row'],
  ['版本缺失', checklist, docs[checklist].replace('9f0973e', ''), 'result-version'],
  ['多个版本拼成通过', checklist, docs[checklist].replace('patch-abcdef12', '9f0973e、e4b7813'), 'result-version'],
  ['同版结论互相冲突', checklist, docs[checklist].replace('patch-abcdef12', '9F0973E'), 'conflicting-result'],
  ['短号与完整提交不能各报一个状态', checklist, docs[checklist].replace('patch-abcdef12', '9f0973e570ce1070d2f1a7146d3358a2fb134cab'), 'conflicting-result'],
  ['缺少通过证据', checklist, docs[checklist].replace('案例执行记录第 3 项', ''), 'result-evidence'],
  ['待核项缺说明', checklist, docs[checklist].replace('缺少营址定位依据', '—'), 'result-evidence'],
  ['漏现行依据', 'AGENTS.md', '历史 ADR-0028', 'missing-basis'],
  ['引用已暂停决策', 'AGENTS.md', '现行依据　ADR-0028、ADR-0019', 'inactive-basis'],
  ['专题误用已替代决策', topic, docs[topic] + '\n现行依据 ADR-0025', 'inactive-basis'],
  ['误用未登记决策', spec, docs[spec] + '\n现行依据 ADR-9999', 'inactive-basis'],
  ['索引写回全文', index, docs[index] + '\n' + docs[source], 'source-owner'],
  ['索引并列手抄说明', index, docs[index] + '\n擅自添加的结论', 'source-owner'],
  ['索引偏离研究主档', index, '[引用](../../other.md)', 'source-owner'],
  ['案例原件缺失', source, '', 'source-owner'],
];
for (const [scenario, file, content, rule] of bad) {
  test(scenario, () => {
    const errors = check({ ...docs, [file]: content });
    assert.ok(errors.some(error => error.startsWith('[' + rule + ']')), errors.join('\n'));
  });
}
