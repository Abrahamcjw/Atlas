import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const root = new URL('../', import.meta.url);
const read = path => readFileSync(new URL(path, root), 'utf8').replaceAll('\r\n', '\n');
const hash = text => createHash('sha256').update(text).digest('hex');
const clean = value => value.replaceAll('`', '');
const fold = word => word.normalize('NFKC').toLowerCase().replace(/[\s_\-·]+/gu, '');
const length = text => Buffer.byteLength(text + '\n');
const parts = { '实例': 'example', '机制': 'mechanism', '反例': 'counter', '依据': 'sources' };
const local = '.local-data/';
const archive = '9f0973e570ce1070d2f1a7146d3358a2fb134cab';
const fail = message => { throw new Error(message); };

export function parseTopic(file, text) {
  const [intro, ...entries] = text.split(/^<a id="/m);
  const topic = intro.match(/^# (.+)$/m)?.[1];
  if (!topic || !entries.length) fail(file + ' 缺少主题或条目');
  return entries.map(block => {
    const found = block.match(/^([a-z][a-z0-9-]*\.[a-z0-9-]+)"><\/a>\n\n### (.+)\n\n范围　(.+)\n\n别名　(.+)\n\n速查　(.+)\n\n/);
    if (!found) fail(file + ' 条目格式错误 ' + block.slice(0, 45));
    const [, id, title, scope, alias, brief] = found;
    const aliases = alias === '—' ? [] : alias.split('、');
    const item = { id, title, topic, scope, aliases, brief, file };
    const sections = block.slice(found[0].length).trimEnd().split(/^#### (.+)\n/m);
    if (sections[0]) fail(id + ' 有游离段落');
    for (let i = 1; i < sections.length; i += 2) {
      const key = parts[sections[i]];
      if (!key || Object.hasOwn(item, key)) fail(id + ' 章节名无效或重复');
      item[key] = sections[i + 1].trim();
    }
    if (!item.example || !item.sources || aliases.some(a => !a.trim())) fail(id + ' 缺实例、依据或别名');
    return item;
  });
}

const label = t => t.id + '　' + clean(t.title) + '　' + t.scope;
export function excerpt(t, part = 'brief') {
  if (!t) fail('未收录该 ID');
  if (part === 'brief') return label(t) + '\n' + clean(t.brief);
  if (part === 'full') return [excerpt(t), ...Object.entries(parts).filter(([, k]) => t[k])
    .map(([h, k]) => h + '\n' + t[k])].join('\n\n');
  if (!Object.values(parts).includes(part) || !t[part]) fail(t.id + ' 未收录该章节');
  return label(t) + '\n' + t[part] + '\n' + t.file + '#' + t.id;
}

export function find(items, query) {
  const needle = fold(clean(query || ''));
  if (!needle) fail('请给出术语、别名或 ID');
  return items.map(t => {
    const keys = [t.id, clean(t.title), ...t.aliases].map(fold);
    const rank = keys.includes(needle) ? 0 : keys.some(k => k.startsWith(needle)) ? 1 :
      keys.some(k => k.includes(needle)) ? 2 : 3;
    return { t, rank };
  }).filter(x => x.rank < 3).sort((a,b) => a.rank - b.rank).slice(0,3).map(x => label(x.t));
}

function writeLocal(name, text) {
  mkdirSync(new URL(local, root), { recursive: true });
  const target = local + name;
  const tmp = new URL(target + '.' + process.pid + '.tmp', root);
  writeFileSync(tmp, text, { flag: 'wx' });
  renameSync(tmp, new URL(target, root));
  return target;
}

export function load(useCache = true) {
  const files = readdirSync(new URL('glossary/', root)).filter(n => n.endsWith('.md')).sort()
    .map(n => ['glossary/' + n, read('glossary/' + n)]);
  const version = hash(JSON.stringify(files) + read('scripts/terms.mjs'));
  if (useCache) {
    try {
      const { digest, payload } = JSON.parse(read(local + 'terms-index.json'));
      if (hash(version + payload) === digest) return JSON.parse(payload);
    } catch { /* absent or damaged cache */ }
  }
  const items = files.flatMap(([file, text]) => parseTopic(file, text));
  if (useCache) {
    const payload = JSON.stringify(items);
    try {
      writeLocal('terms-index.json', JSON.stringify({ digest: hash(version + payload), payload }));
    } catch { /* A read-only checkout can still search. */ }
  }
  return items;
}

export function validate(items, legacy) {
  const ids = new Set(), names = new Map(), origins = new Map();
  for (const t of items) {
    if (ids.has(t.id)) fail('重复 ID ' + t.id);
    ids.add(t.id);
    for (const key of [t.title, ...t.aliases]) {
      const k = t.scope + ' / ' + fold(clean(key));
      if (names.has(k) && names.get(k) !== t.id) fail('同范围重名 ' + k);
      names.set(k, t.id);
    }
    if (length(excerpt(t)) > 420) fail(t.id + ' 速查超过 420 字节');
    for (const part of Object.values(parts)) {
      if (t[part] && length(excerpt(t, part)) > 1500) fail(t.id + ' ' + part + ' 超过 1500 字节，请拆段');
    }
    if (!/\]\(\.\.\//.test(t.sources)) fail(t.id + ' 缺少项目依据');
    for (const m of t.sources.matchAll(/\]\((\.\.\/[^)]+)\)/g)) {
      const [path, line] = m[1].split('#');
      const url = new URL(path, new URL(t.file, root));
      if (!url.href.startsWith(root.href) || !existsSync(url)) fail(t.id + ' 缺少 ' + path);
      if (line?.startsWith('L') && /^L\d/.test(line)) {
        const [, a, b] = line.match(/^L(\d+)(?:-L(\d+))?$/) || [];
        if (!a || !+a || +(b || a) < +a || +(b || a) > readFileSync(url,'utf8').trimEnd().split('\n').length)
          fail(t.id + ' 行号错误 ' + line);
      }
    }
    for (const m of t.sources.matchAll(/\/blob\/([a-f0-9]+)\/glossary.md#L(\d+)\)/g)) {
      const n = m[2];
      if (m[1] !== archive || origins.has(n) || legacy[n]?.[0] !== t.id) fail(t.id + ' 旧表对应错误 ' + n);
      if (![t.title, ...t.aliases].includes(legacy[n][1])) fail(t.id + ' 遗失旧称 ' + legacy[n][1]);
      origins.set(n, t.id);
    }
  }
  for (const line of Object.keys(legacy)) if (!origins.has(line)) fail('缺少旧表第 ' + line + ' 行');
  if (origins.size !== 289) fail('旧表必须覆盖 289 行');
  return origins.size;
}

// Only the reviewed text fields are eligible. Re-review if their content changes.
export function readerTerm(t) {
  const item = { id:t.id, title:t.title, topic:t.topic, scope:t.scope, aliases:t.aliases, brief:t.brief,
    example:t.example, mechanism:t.mechanism || '', counter:t.counter || '',
    sources:t.sources.split(' · ').filter(x => !x.includes('/glossary.md#L'))
      .map(x => x.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')).join(' · ') };
  return JSON.parse(clean(JSON.stringify(item)));
}

export function render(items, approvals, template) {
  const byId = new Map(items.map(t => [t.id, t]));
  const terms = Object.entries(approvals).map(([id, digest]) => {
    if (!byId.has(id)) fail('找不到选读词条 ' + id);
    const t = readerTerm(byId.get(id));
    const body = JSON.stringify(t);
    if (!t.sources || hash(body) !== digest) fail(id + ' 分享文本有变，需复核');
    if (/https?:|(?:\.\.\/|[A-Z]:\\\\|\/mnt\/|\/workspace\/|(?:tests|src|cases|shared|scripts|glossary)\/)|[\w.-]+@[\w.-]+\./i.test(body))
      fail(id + ' 含有路径、外链或地址');
    return t;
  });
  if (!terms.length || template.split('__TERMS__').length !== 2) fail('缺少选读或模板位置错误');
  const version = '大博弈与中亚历史地理 · 基线 9f0973e · 文本 ' + hash(JSON.stringify(terms)).slice(0, 8);
  return template.replace('__TERMS__', () => JSON.stringify({version,terms}).replaceAll('<', '\\u003c'));
}

function run([cmd, name, flag, part, ...extra]) {
  if (extra.length) fail('参数过多');
  if (cmd === 'find' && !flag) return find(load(), name).join('\n') || '未收录';
  if (cmd === 'get' && (!flag || (flag === '--part' && part))) return excerpt(load().find(t => t.id === name), part);
  if ((cmd === 'check' || cmd === 'share') && !name) {
    const items = load(false), legacy = JSON.parse(read('glossary/legacy.json'));
    const count = validate(items, legacy);
    const approvals = JSON.parse(read('glossary/reading.json'));
    const html = render(items, approvals, read('scripts/term-reader.html'));
    if (cmd === 'share') return writeLocal('terms.html', html);
    return 'terms PASS · ' + items.length + ' 条 · 旧表 ' + count + ' 行 · 选读 ' + Object.keys(approvals).length + ' 条';
  }
  fail('用法：find 词 | get ID [--part brief|example|mechanism|counter|sources|full] | check | share');
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  try { console.log(run(process.argv.slice(2))); }
  catch (e) { console.error(e.message); process.exitCode = 1; }
}
