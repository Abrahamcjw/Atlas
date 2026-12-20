import type {
  HistoricalPeriod,
  ParsedEdtfDate,
  TemporalInterval,
  TimeMatchStatus,
  YearInterval,
} from './types.js';

const YEAR_RE = /^(\d{4})$/;
const MONTH_RE = /^(\d{4})-(\d{2})$/;
const DAY_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

function daysInMonth(year: number, month: number): number {
  const days = [31, isLeapYear(year) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return days[month - 1] ?? 0;
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function pad4(n: number): string {
  return String(n).padStart(4, '0');
}

/**
 * Parse EDTF Level 0 date strings (YYYY, YYYY-MM, YYYY-MM-DD) or integer years.
 * Never fabricates missing month/day values; invalid inputs return precision 'unknown'.
 */
export function parseEdtfLevel0(raw: string | number | null | undefined): ParsedEdtfDate {
  if (raw === null || raw === undefined) {
    return { raw: '', precision: 'unknown', minDay: null, maxDay: null };
  }
  const text = String(raw).trim();
  if (!text) {
    return { raw: text, precision: 'unknown', minDay: null, maxDay: null };
  }

  const dayMatch = DAY_RE.exec(text);
  if (dayMatch) {
    const year = Number(dayMatch[1]);
    const month = Number(dayMatch[2]);
    const day = Number(dayMatch[3]);
    if (month >= 1 && month <= 12 && day >= 1 && day <= daysInMonth(year, month)) {
      const iso = `${pad4(year)}-${pad2(month)}-${pad2(day)}`;
      return { raw: text, precision: 'day', minDay: iso, maxDay: iso };
    }
    return { raw: text, precision: 'unknown', minDay: null, maxDay: null };
  }

  const monthMatch = MONTH_RE.exec(text);
  if (monthMatch) {
    const year = Number(monthMatch[1]);
    const month = Number(monthMatch[2]);
    if (month >= 1 && month <= 12) {
      const last = daysInMonth(year, month);
      return {
        raw: text,
        precision: 'month',
        minDay: `${pad4(year)}-${pad2(month)}-01`,
        maxDay: `${pad4(year)}-${pad2(month)}-${pad2(last)}`,
      };
    }
    return { raw: text, precision: 'unknown', minDay: null, maxDay: null };
  }

  const yearMatch = YEAR_RE.exec(text);
  if (yearMatch) {
    const year = Number(yearMatch[1]);
    return {
      raw: text,
      precision: 'year',
      minDay: `${pad4(year)}-01-01`,
      maxDay: `${pad4(year)}-12-31`,
    };
  }

  return { raw: text, precision: 'unknown', minDay: null, maxDay: null };
}

export function buildTemporalInterval(
  startRaw: string | number | null | undefined,
  endRaw: string | number | null | undefined,
  isContinuous: boolean,
): TemporalInterval {
  const start = parseEdtfLevel0(startRaw);
  const end = parseEdtfLevel0(endRaw);
  const validStart = start.precision === 'unknown' ? null : start;
  const validEnd = end.precision === 'unknown' ? null : end;
  return {
    start: validStart,
    end: validEnd,
    isContinuous,
  };
}

/** Merge overlapping or directly adjacent integer year intervals. */
export function mergeYearIntervals(intervals: readonly YearInterval[]): YearInterval[] {
  const valid = intervals
    .filter((it) => Number.isFinite(it.start) && Number.isFinite(it.end) && it.start <= it.end)
    .map((it) => ({ start: Math.trunc(it.start), end: Math.trunc(it.end) }))
    .sort((a, b) => a.start - b.start || a.end - b.end);

  const merged: YearInterval[] = [];
  for (const current of valid) {
    const prev = merged[merged.length - 1];
    if (!prev || current.start > prev.end + 1) {
      merged.push(current);
    } else if (current.end > prev.end) {
      merged[merged.length - 1] = { start: prev.start, end: current.end };
    }
  }
  return merged;
}

/**
 * Compute the common intersection between the manual year range and the union
 * of selected historical periods (AC-B08 / Q06-S13).
 * Endpoint-inclusive. Order of selection never alters the result.
 */
export function computeEffectiveYearIntervals(
  manualYearRange: readonly [number, number] | null,
  selectedPeriodIds: readonly string[],
  periods: readonly HistoricalPeriod[],
): YearInterval[] {
  const manualInterval: YearInterval | null =
    manualYearRange !== null
      ? {
          start: Math.min(manualYearRange[0], manualYearRange[1]),
          end: Math.max(manualYearRange[0], manualYearRange[1]),
        }
      : null;

  if (selectedPeriodIds.length === 0) {
    return manualInterval ? [manualInterval] : [];
  }

  const periodSet = new Set(selectedPeriodIds);
  const selectedIntervals = periods
    .filter((p) => periodSet.has(p.id))
    .map((p) => ({ start: p.start, end: p.end }));

  const periodUnion = mergeYearIntervals(selectedIntervals);
  if (!manualInterval) {
    return periodUnion;
  }

  const intersected: YearInterval[] = [];
  for (const p of periodUnion) {
    const start = Math.max(p.start, manualInterval.start);
    const end = Math.min(p.end, manualInterval.end);
    if (start <= end) {
      intersected.push({ start, end });
    }
  }
  return mergeYearIntervals(intersected);
}

interface DayInterval {
  readonly start: string;
  readonly end: string;
}

function yearIntervalsToDayIntervals(yearIntervals: readonly YearInterval[]): DayInterval[] {
  return yearIntervals.map((y) => ({
    start: `${pad4(y.start)}-01-01`,
    end: `${pad4(y.end)}-12-31`,
  }));
}

function dayIntervalsOverlap(a: DayInterval, b: DayInterval): boolean {
  return a.start <= b.end && b.start <= a.end;
}

function dayIntervalCoveredByUnion(target: DayInterval, union: readonly DayInterval[]): boolean {
  // Union is already merged and sorted; because year intervals are whole-year
  // contiguous ranges, a single target interval is covered iff some merged span
  // completely contains [target.start, target.end].
  return union.some((span) => span.start <= target.start && target.end <= span.end);
}

/**
 * Evaluate four-state temporal match (definite / possible / none / unknown)
 * against a set of effective year intervals (ADR-0006 / AC-B02).
 */
export function matchTemporalToYearIntervals(
  temporal: TemporalInterval,
  queryYearIntervals: readonly YearInterval[],
): TimeMatchStatus {
  return matchTemporalToDayIntervals(temporal, yearIntervalsToDayIntervals(queryYearIntervals));
}

/**
 * Evaluate four-state temporal match against explicit YYYY-MM-DD day intervals.
 */
export function matchTemporalToDayIntervals(
  temporal: TemporalInterval,
  queryDayIntervals: readonly DayInterval[],
): TimeMatchStatus {
  const start = temporal.start;
  const end = temporal.end ?? temporal.start;

  if (!start || !start.minDay || !start.maxDay) {
    return 'unknown';
  }
  if (queryDayIntervals.length === 0) {
    return 'none';
  }

  const possibleSpan: DayInterval = {
    start: start.minDay,
    end: end?.maxDay ?? start.maxDay,
  };

  if (possibleSpan.start > possibleSpan.end) {
    return 'unknown';
  }

  const overlapsPossible = queryDayIntervals.some((q) => dayIntervalsOverlap(possibleSpan, q));
  if (!overlapsPossible) {
    return 'none';
  }

  if (temporal.isContinuous) {
    // Definite core: from start.maxDay to end.minDay (when start.maxDay <= end.minDay)
    const definiteStart = start.maxDay;
    const definiteEnd = end?.minDay ?? start.minDay;
    if (definiteStart <= definiteEnd) {
      const definiteSpan: DayInterval = { start: definiteStart, end: definiteEnd };
      if (queryDayIntervals.some((q) => dayIntervalsOverlap(definiteSpan, q))) {
        return 'definite';
      }
    }
    if (dayIntervalCoveredByUnion(possibleSpan, queryDayIntervals)) {
      return 'definite';
    }
    return 'possible';
  }

  // Non-continuous point event: definite only if the entire possible window is covered
  if (dayIntervalCoveredByUnion(possibleSpan, queryDayIntervals)) {
    return 'definite';
  }
  return 'possible';
}
