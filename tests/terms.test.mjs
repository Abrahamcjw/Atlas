import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { excerpt, find, load, parseTopic, readerTerm, render, validate } from '../scripts/terms.mjs';

const read = name => readFileSync(name, 'utf8').replaceAll('\r\n', '\n');
const items = load(false);
const legacy = JSON.parse(read('glossary/legacy.json'));
const approvals = JSON.parse(read('glossary/reading.json'));
const template = read('scripts/term-reader.html');
const get = id => items.find(t => t.id === id);
const first = items[0];
const digest = t => createHash('sha256').update(JSON.stringify(readerTerm(t))).digest('hex');

test('旧行、旧称与对应概念均可追溯', () => {
  assert.equal(validate(items, legacy), 289);
  for (const [id, name] of Object.values(legacy)) {
    assert.ok(find(items,name).some(row => row.startsWith(id + '　')), name);
  }
  assert.equal(legacy[225][0], legacy[349][0]);
  assert.notEqual(legacy[149][0], legacy[374][0]);
  assert.equal(legacy[204][0], 'ui.default');
  assert.throws(() => validate(items.filter(t => t.id !== 'dev.hmr'), legacy), /缺少旧表/);
  assert.throws(() => validate(items, {...legacy, 225:['dev.hmr','错别名']}), /遗失旧称/);
});
test('名称与缩写匹配，范围消歧，定位不泄露全文', () => {
  for (const q of ['hmr','模块热更新','模块热替换','Hot Module Replacement'])
    assert.match(find(items,q)[0], /^dev\.hmr/);
  assert.match(find(items,'选择器')[0], /^dev\.selector/);
  assert.match(find(items,'ZUSTAND')[0], /^dev\.zustand/);
  assert.match(find(items,'视野')[0], /^geo\.extent/);
  assert.match(find(items,'视口')[0], /^ui\.viewport/);
  assert.equal(find(items,'矢量瓦片').length,2);
  assert.equal(find(items,'地图').length,3);
  assert.equal(find(items,'未收录随机短语').length,0);
  assert.throws(() => find(items,''), /请给出/);
});
test('摘要和分段受限，缺 ID 或章节不退回全文', () => {
  for (const t of items) {
    assert.ok(Buffer.byteLength(excerpt(t) + '\n') <= 420);
    assert.ok(!excerpt(t).includes(t.example));
    assert.ok(Buffer.byteLength(excerpt(t,'example') + '\n') <= 1500);
  }
  assert.match(excerpt(get('time.intersection'),'example'),/1828/);
  assert.match(excerpt(get('dev.zustand'),'counter'),/selectedUid/);
  assert.throws(() => excerpt(undefined), /未收录/);
  assert.throws(() => excerpt(get('dev.hmr'),'counter'), /未收录/);
  assert.throws(() => excerpt(first,'constructor'), /未收录/);
});
test('结构、同范围重名、错误行号、长摘要能阻断', () => {
  assert.throws(() => parseTopic('demo','# 目录'),/缺少/);
  assert.throws(() => validate([first,first], legacy), /重复 ID/);
  assert.throws(() => validate([first,{...first,id:'new.id'}],legacy),/同范围重名/);
  assert.throws(() => validate([{...first,brief:'长'.repeat(150)}],legacy), /420/);
  assert.throws(() => validate([{...first,sources:'[坏行](../package.json#L9999)'}],legacy),/行号/);
  assert.throws(() => validate([{...first,sources:'[错误](../absent.txt)'}],legacy),/缺少/);
});
test('选读字段与正文一致，未列入、改过、含地址的内容不导出', () => {
  const html = render(items, approvals, template);
  const payload = JSON.parse(html.match(/<script type="application\/json" id="data">(.+?)<\/script>/s)[1]);
  assert.deepEqual(payload.terms, Object.keys(approvals).map(id => readerTerm(get(id))));
  assert.ok(payload.terms.length < items.length);
  assert.doesNotMatch(JSON.stringify(payload), /\.\.\/|github\.com|glossary\.md/);
  assert.equal(render(load(false),approvals,template),html);
  const one = get('dev.zustand');
  assert.throws(() => render([{...one,brief:'改过'}],{[one.id]:digest(one)},template), /需复核/);
  assert.throws(() => render([{...one,scope:'旧方案'}],{[one.id]:digest(one)},template), /需复核/);
  const path = {...one,example:'tests/fixture.mjs'};
  assert.throws(() => render([path],{[one.id]:digest(path)},template), /路径/);
  const unsafe = {...one,example:'https://example.org'};
  assert.throws(() => render([unsafe],{[one.id]:digest(unsafe)},template), /外链/);
  const escaped = {...one,example:'</script><script>oops</script> $&'};
  assert.doesNotMatch(render([escaped],{[one.id]:digest(escaped)},template),/<script>oops/);
});
test('离线索引可丢弃，损坏或源文变更后读取新条目', t => {
  const dir = mkdtempSync(join(tmpdir(),'terms-test-'));
  t.after(() => rmSync(dir,{force:true,recursive:true}));
  for (const d of ['glossary','scripts']) mkdirSync(join(dir,d));
  const target = join(dir,'glossary','frontend.md');
  cpSync('glossary/frontend.md',target);
  cpSync('scripts/terms.mjs',join(dir,'scripts','terms.mjs'));
  function cli(...args) {
    return spawnSync(process.execPath,['scripts/terms.mjs',...args],{cwd:dir,encoding:'utf8'});
  }
  const before = cli('get','dev.zustand');
  assert.equal(before.status,0);
  writeFileSync(join(dir,'.local-data','terms-index.json'),'{');
  assert.equal(cli('get','dev.zustand').stdout,before.stdout);
  writeFileSync(target,read(target).replace('Zustand 以状态仓','测试更新以状态仓'));
  assert.match(cli('get','dev.zustand').stdout,/测试更新/);
  assert.equal(cli('find','无匹配的查询').stdout.trim(),'未收录');
  assert.equal(cli('get','bad.id').status,1);
});
