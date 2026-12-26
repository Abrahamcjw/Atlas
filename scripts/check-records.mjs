// These checks validate explicit Markdown records, not the truth of a historical claim.
import { posix as path } from 'node:path';

const checklist = 'specs/acceptance-checklist.md';
const version = /^(?:[a-f0-9]{7,40}|patch-[a-f0-9]{7,64})$/i;
const outcomes = new Set(['通过', '失败', '待核', '未测', '待复验', '不适用']);

function plain(text) {
  return text.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/`/g, '').trim();
}

// Accept a parenthetical note, never a status prefix or several competing declarations.
export function readAdrStatus(body) {
  const lines = body.split(/\r?\n/).filter(line => /^-\s*状态[：:]/.test(line));
  if (lines.length !== 1) return '(missing or duplicate)';
  const status = lines[0].replace(/^-\s*状态[：:]/, '').trim();
  return status.replace(/\s*(?:（.*）|\(.*\))$/, '');
}

// Preserve line numbers for diagnostics, but skip fenced examples.
function* records(text) {
  let fence;
  for (const [i, line] of text.split(/\r?\n/).entries()) {
    const marker = line.match(/^ {0,3}(`{3,}|~{3,})/);
    if (fence) {
      if (marker?.[1].startsWith(fence) && line.trim() === marker[1]) fence = undefined;
    } else if (marker) {
      fence = marker[1];
    } else {
      yield [i + 1, line.trim()];
    }
  }
}

export function isCaseManifest(file) {
  return /^cases\/[^/]+\/records\.json$/.test(file);
}

// The declaration uses repository paths. Only Markdown links are relative to the pointer.
function pointsTo(text, pointer, source) {
  for (const [, line] of records(text)) {
    for (const [, href] of line.matchAll(/\[[^\]]*\]\(([^)]+)\)/g)) {
      const target = href.split('#')[0].trim();
      if (!target || path.isAbsolute(target)) continue;
      try {
        if (path.join(path.dirname(pointer), decodeURIComponent(target)) === source) return true;
      } catch {
        // A malformed URL cannot identify the declared source.
      }
    }
  }
  return false;
}

function readCases(docs, errors) {
  const cases = new Map();
  for (const [file, text] of docs) {
    if (!isCaseManifest(file)) continue;
    let item;
    try {
      item = JSON.parse(text);
    } catch {
      errors.push(`[case-manifest] ${file} 不是有效的 JSON`);
      continue;
    }
    if (typeof item?.id !== 'string' || !/^C\d+$/.test(item.id) ||
        typeof item.entry !== 'string' || typeof item.spec !== 'string' ||
        !Array.isArray(item.sources) || item.sources.some(pair =>
          typeof pair?.source !== 'string' || typeof pair.pointer !== 'string')) {
      errors.push(`[case-manifest] ${file} 请核对 id、entry、spec 和 sources 中的 source、pointer`);
      continue;
    }
    const { id, entry, spec, sources } = item;
    if (cases.has(id)) {
      errors.push(`[duplicate-case] ${file} ${id} 已在 ${cases.get(id).file} 登记`);
      continue;
    }
    cases.set(id, { file, spec, hasCriteria: false });
    const dir = path.dirname(file) + '/';
    function checkFile(target, local = false) {
      if (!target.endsWith('.md') || path.normalize(target) !== target || path.isAbsolute(target) ||
          target.startsWith('../') || target.includes('\\') || !docs.get(target)?.trim() ||
          ((local || target.startsWith('cases/')) && !target.startsWith(dir))) {
        errors.push(`[case-file] ${file} ${id} 缺失、为空或不在范围内的文档 ${target}`);
        return false;
      }
      return true;
    }
    checkFile(entry, true);
    checkFile(spec);
    for (const { source, pointer } of sources) {
      const hasSource = checkFile(source);
      const hasPointer = checkFile(pointer);
      if (hasSource && hasPointer && (pointer === source || !pointsTo(docs.get(pointer), pointer, source))) {
        errors.push(`[source-pointer] ${file} ${pointer} 缺少指向 ${source} 的链接`);
      }
    }
  }
  return cases;
}

export function checkRecords(docs, adrStatuses) {
  const errors = [];
  const cases = readCases(docs, errors);
  const caseSpecs = new Set([...cases.values()].map(item => item.spec));
  const questions = new Map();
  const criteria = new Map();
  const results = [];
  let rootBasis = false;
  for (const [file, text] of docs) {
    const topic = file.startsWith('discovery/topics/');
    const spec = (file.startsWith('specs/') || caseSpecs.has(file)) && file !== checklist;
    if (!topic && !spec && file !== checklist && !text.includes('现行依据')) continue;
    let current, section;
    for (const [lineNo, line] of records(text)) {
      const at = file + ':' + lineNo;
      const basis = line.match(/^现行依据\s+(.+)$/);
      if (basis) {
        if (file === 'AGENTS.md') rootBasis = true;
        for (const adr of plain(basis[1]).split(/[\s、，,]+/)) {
          if (adrStatuses.get(adr) !== 'Accepted') {
            errors.push(`[inactive-basis] ${at} 现行依据 ${adr} 必须是 Accepted`);
          }
        }
      }

      if (/^#{1,3}\s/.test(line)) current = undefined;
      const heading = line.startsWith('###') && line.replace(/`/g, '').match(/^###\s+(C\d+\.(Q|AC)\S*)\s*(.*)$/);
      if (heading && ((topic && heading[2] === 'Q') || (spec && heading[2] === 'AC'))) {
        const [, id, kind, title] = heading;
        const group = kind === 'Q' ? questions : criteria;
        const scope = id.split('.')[0];
        const owner = cases.get(scope);
        if (!owner) {
          errors.push(`[unknown-case] ${at} ${scope} 未登记案例`);
        } else if (kind === 'AC') {
          if (owner.spec === file) owner.hasCriteria = true;
          else errors.push(`[case-spec] ${at} ${id} 应在 ${owner.spec} 定义`);
        }
        if (!/^C\d+\.(?:Q\d+(?:\.[\w-]+)?|AC\.[\w-]+)$/.test(id) || !title) {
          errors.push(`[record-heading] ${at} 请检查 ${id} 的编号和题干`);
        }
        if (group.has(id)) errors.push(`[duplicate-record] ${at} ${id} 已在 ${group.get(id).at} 定义`);
        current = { at, refs: [] };
        group.set(id, current);
      }
      const link = line.match(/^关联问题\s+(.+)$/);
      if (spec && current && link) current.refs.push(...plain(link[1]).split(/[\s、，,]+/));

      if (file !== checklist) continue;
      if (/^#{1,2}\s/.test(line)) {
        section = line.match(/^##\s+Case-(\d+)\s+独立案例/)?.[1];
        if (section && !cases.has('C' + section)) errors.push(`[unknown-case] ${at} C${section} 未登记案例`);
      }
      if (!line.startsWith('|')) continue;
      const cells = line.slice(1).replace(/\|$/, '').split(/(?<!\\)\|/).map(plain);
      const [id, ref, status, evidence] = cells;
      if (!section && !/^C\d+\.AC\./.test(id)) continue;
      if (id === '验收项' || /^:?-+:?$/.test(id)) continue;
      if (cells.length !== 4 || !id.startsWith('C' + section + '.AC.') || !outcomes.has(status)) {
        errors.push(`[result-row] ${at} ${id} 核对案例编号、验收项、版本、状态和证据`);
        continue;
      }
      if (!version.test(ref)) errors.push(`[result-version] ${at} ${id} 每行只写一个提交 SHA 或 patch-哈希`);
      if (!evidence || /^[-—–/]+$/.test(evidence)) errors.push(`[result-evidence] ${at} ${id} 缺少证据或待核原因`);
      results.push({ id, at, ref: ref.toLowerCase(), status });
    }
  }
  if (!rootBasis) errors.push('[missing-basis] AGENTS.md 缺少现行依据');
  for (const [id, item] of cases) {
    if (!item.hasCriteria) errors.push(`[case-spec] ${item.spec} 缺少 ${id} 的正式验收条件`);
  }
  const versions = new Map();
  for (const { id, at, ref, status } of results) {
    if (!criteria.has(id)) errors.push(`[unknown-ac] ${at} ${id} 未在 specs 中定义`);
    const seen = versions.get(id) ?? [];
    // An abbreviated hash and its full spelling can describe the same revision.
    const clash = seen.find(r => r.status !== status && (r.ref.startsWith(ref) || ref.startsWith(r.ref)));
    if (clash) {
      errors.push(`[conflicting-result] ${at} ${id}@${ref} 与 ${clash.at} 矛盾，请核对版本及状态`);
    }
    seen.push({ ref, at, status });
    versions.set(id, seen);
  }
  for (const [id, { at, refs }] of criteria) {
    if (!refs.length) errors.push(`[missing-question] ${at} ${id} 缺少关联问题`);
    for (const ref of refs) {
      if (!questions.has(ref) || id.split('.')[0] !== ref.split('.')[0]) {
        errors.push(`[unknown-question] ${at} ${id} 在本案例中未定义关联问题 ${ref}`);
      }
    }
    if (!versions.has(id)) errors.push(`[missing-result] ${at} ${id} 未登记验收结果，未测也应说明`);
  }

  return errors;
}
