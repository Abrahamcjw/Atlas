// These checks validate explicit Markdown records, not the truth of a historical claim.
const checklist = 'specs/acceptance-checklist.md';
const everest = 'specs/everest-1960.md';
const register = '1960-珠穆朗玛峰北坡首登-史料核验.md';
const source = 'cases/everest-1960-north/sources/' + register;
const index = 'data/references/' + register;
const version = /^(?:[a-f0-9]{7,40}|patch-[a-f0-9]{7,64})$/i;
const outcomes = new Set(['通过', '失败', '待核', '未测', '待复验', '不适用']);

function plain(text) {
  return text.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/`/g, '').trim();
}

// Accept a parenthetical note, never a status prefix or several competing declarations.
export function readAdrStatus(body) {
  const lines = body.split(/\r?\n/).filter(line => /^-\s*状态[：:]/.test(line));
  if (lines.length !== 1) return '(missing or duplicate)';
  return lines[0].replace(/^-\s*状态[：:]/, '').split(/[（(]/, 1)[0].trim();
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

export function checkRecords(docs, adrStatuses) {
  const errors = [];
  const questions = new Map();
  const criteria = new Map();
  const results = [];
  let rootBasis = false;
  for (const [file, text] of docs) {
    const topic = file.startsWith('discovery/topics/');
    const spec = file.startsWith('specs/') && file !== checklist;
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
      if (/^#{1,2}\s/.test(line)) section = line.match(/^##\s+Case-(\d+)\s+独立案例/)?.[1];
      if (!section || !line.startsWith('|')) continue;
      const cells = line.slice(1).replace(/\|$/, '').split(/(?<!\\)\|/).map(plain);
      const [id, ref, status, evidence] = cells;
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
  if (![...criteria].some(([id, item]) => id.startsWith('C01.') && item.at.startsWith(everest + ':'))) {
    errors.push(`[missing-case] ${everest} 缺少 C01 的正式验收条件`);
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

  const pointer = (docs.get(index) ?? '').split(/\r?\n/).filter(line => line.trim());
  if (!docs.get(source)?.trim() || pointer.length !== 2 || !/^#\s+\S/.test(pointer[0]) ||
      pointer[1].trim().match(/^\[[^\]]+\]\((.+)\)$/)?.[1] !== '../../' + source) {
    errors.push(`[source-owner] ${index} 仅留索引，核验内容维护在 ${source}`);
  }
  return errors;
}
