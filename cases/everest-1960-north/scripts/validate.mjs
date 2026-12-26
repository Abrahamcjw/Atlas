// Keep this module browser-safe. tests/reading-data.test.ts compares both ID sets to the source data.
export const nodeIds = Object.freeze([
  'rongbuk_monastery', 'base_camp_1960', 'c1_5400', 'c2_5900', 'c3_6400', 'c4_north_col',
  'camp_7400', 'wind_gap_7500', 'camp_7600', 'camp_8100', 'yellow_band', 'c8_8500',
  'first_step', 'second_step', 'liu_niche_8700', 'third_step', 'summit_everest',
]);
export const personIds = Object.freeze([
  'wang_fuzhou', 'gonpo', 'qu_yinhua', 'liu_lianman', 'xu_jing', 'shi_zhanchun',
  'wang_fengtong', 'han_fudong', 'qian_zengjin', 'weng_qingzhang', 'shi_jing_laba', 'zhang_luo',
]);

const phases = ['acclimatization', 'summit_daily', 'summit_hourly'];
const stages = ['glacier', 'ridge', 'summit', 'descent'];
const precisions = ['exact', 'approximate', 'inferred', 'missing'];

const rowFields = new Set([
  'id', 'phase', 'date', 'timeLabel', 'shortLabel', 'title', 'nodeId', 'elevationM', 'routeNodeIds',
  'nonlinearX', 'stage', 'precision', 'hasDispute', 'summary', 'sources', 'variants', 'personIds', 'missingNote',
]);
const isString = (value) => typeof value === 'string';
const isRecord = (value) => !!value && typeof value === 'object' && !Array.isArray(value);
const uniqueList = (list, check) =>
  Array.isArray(list) && list.every(check) && new Set(list).size === list.length;

// Drafts may have no citation yet. Never coerce numeric IDs or null entries into source labels.
const validSources = (list) => uniqueList(list, (s) => isString(s) && !!s.trim());
const validVariant = (v) =>
  isRecord(v) && Object.keys(v).length === 3 && isString(v.label) && isString(v.text) && validSources(v.sources);

const calendarDate = day => Number.isFinite(Date.parse(day)) && new Date(day).toISOString().slice(0, 10) === day;

export function validTimeLabel(date, label) {
  // Clock-only arrows may cross midnight. Check only explicit calendar endpoints.
  const start = /^(?:1960-)?(\d{2}-\d{2})(?!\d)/.exec(label);
  if (!start || date !== '1960-' + start[1] || !calendarDate(date)) return false;
  let previous = date;
  for (const end of label.matchAll(/→\s*(?:(\d{4})-)?(\d{2}-\d{2})(?!\d)/g)) {
    const day = (end[1] ?? '1960') + '-' + end[2];
    if (!calendarDate(day) || day < previous) return false;
    previous = day;
  }
  return true;
}

function validRow(b) {
  if (!isRecord(b) || !Object.keys(b).every((k) => rowFields.has(k)) || !isString(b.id) || !b.id.trim() ||
      !phases.includes(b.phase) || !stages.includes(b.stage) || !precisions.includes(b.precision) ||
      ![b.title, b.shortLabel, b.summary, b.timeLabel, b.date].every(isString)) return false;

  if (!validTimeLabel(b.date, b.timeLabel)) return false;

  return Number.isFinite(b.nonlinearX) && b.nonlinearX > 0 && b.nonlinearX < 100 &&
    (b.nodeId === null || nodeIds.includes(b.nodeId)) &&
    (b.elevationM === null ||
      (Number.isFinite(b.elevationM) && b.elevationM >= 4800 && b.elevationM <= 9050)) &&
    (b.routeNodeIds === undefined ||
      (Array.isArray(b.routeNodeIds) && b.routeNodeIds.every((id) => nodeIds.includes(id)) &&
        (b.nodeId === null || b.routeNodeIds.includes(b.nodeId)))) &&
    uniqueList(b.personIds, (id) => personIds.includes(id)) &&
    validSources(b.sources) && Array.isArray(b.variants) && b.variants.every(validVariant) &&
    b.hasDispute === (b.variants.length > 0) &&
    (b.missingNote === undefined || isString(b.missingNote)) &&
    (b.precision !== 'missing' ||
      (b.nodeId === null && b.elevationM === null && !b.personIds.length && !b.routeNodeIds?.length));
}

export function validDraft(rows) {
  if (!Array.isArray(rows)) return false;
  const ids = new Set();
  const last = new Map();
  for (const row of rows) {
    if (!validRow(row) || ids.has(row.id)) return false;
    const previous = last.get(row.phase);
    if (previous && (row.nonlinearX <= previous.nonlinearX || row.date < previous.date)) return false;
    ids.add(row.id);
    last.set(row.phase, row);
  }
  return last.size === phases.length;
}
