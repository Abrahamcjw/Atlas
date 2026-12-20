import { describe, expect, it } from 'vitest';
import {
  buildTemporalInterval,
  computeEffectiveYearIntervals,
  matchTemporalToDayIntervals,
  matchTemporalToYearIntervals,
  parseEdtfLevel0,
} from '../../shared/time.js';
import type { HistoricalPeriod } from '../../shared/types.js';

const GREAT_GAME_PERIODS: readonly HistoricalPeriod[] = [
  { id: 'P0', start: 1797, end: 1828 },
  { id: 'P1', start: 1828, end: 1842 },
  { id: 'P2', start: 1842, end: 1856 },
  { id: 'P3', start: 1856, end: 1885 },
  { id: 'P4', start: 1885, end: 1907 },
  { id: 'P5', start: 1907, end: 1921 },
];

describe('shared/time — EDTF Level 0 & four-state temporal matching (AC-B02)', () => {
  it('preserves year, month, and day precision without fabricating missing parts', () => {
    expect(parseEdtfLevel0('1838-02-19')).toEqual({
      raw: '1838-02-19',
      precision: 'day',
      minDay: '1838-02-19',
      maxDay: '1838-02-19',
    });
    expect(parseEdtfLevel0('1838-04')).toEqual({
      raw: '1838-04',
      precision: 'month',
      minDay: '1838-04-01',
      maxDay: '1838-04-30',
    });
    expect(parseEdtfLevel0(1717)).toEqual({
      raw: '1717',
      precision: 'year',
      minDay: '1717-01-01',
      maxDay: '1717-12-31',
    });
    expect(parseEdtfLevel0('1842-02-30').precision).toBe('unknown');
    expect(parseEdtfLevel0(null).precision).toBe('unknown');
  });

  it('classifies point-in-time month precision as possible for a single day query and definite for full month', () => {
    const bukharaJune1842 = buildTemporalInterval('1842-06', '1842-06', false);
    expect(
      matchTemporalToDayIntervals(bukharaJune1842, [{ start: '1842-06-15', end: '1842-06-15' }]),
    ).toBe('possible');
    expect(
      matchTemporalToDayIntervals(bukharaJune1842, [{ start: '1842-06-01', end: '1842-06-30' }]),
    ).toBe('definite');
    expect(
      matchTemporalToDayIntervals(bukharaJune1842, [{ start: '1842-07-01', end: '1842-07-31' }]),
    ).toBe('none');
  });

  it('returns unknown for records without structured dates', () => {
    const unknown = buildTemporalInterval(null, null, false);
    expect(matchTemporalToYearIntervals(unknown, [{ start: 1797, end: 1921 }])).toBe('unknown');
  });
});

describe('shared/time — common intersection of periods and manual range (AC-B08 / Q06-S13)', () => {
  it('returns empty intersection for P1 (1828–1842) + manual 1800', () => {
    const intervals = computeEffectiveYearIntervals([1800, 1800], ['P1'], GREAT_GAME_PERIODS);
    expect(intervals).toEqual([]);
  });

  it('includes shared boundary endpoint 1828 for P1 + manual 1828', () => {
    const intervals = computeEffectiveYearIntervals([1828, 1828], ['P1'], GREAT_GAME_PERIODS);
    expect(intervals).toEqual([{ start: 1828, end: 1828 }]);
  });

  it('handles discontinuous periods P0 + P4 with gap and dual-segment intersection', () => {
    expect(
      computeEffectiveYearIntervals([1830, 1880], ['P0', 'P4'], GREAT_GAME_PERIODS),
    ).toEqual([]);

    expect(
      computeEffectiveYearIntervals([1820, 1890], ['P0', 'P4'], GREAT_GAME_PERIODS),
    ).toEqual([
      { start: 1820, end: 1828 },
      { start: 1885, end: 1890 },
    ]);
  });
});
