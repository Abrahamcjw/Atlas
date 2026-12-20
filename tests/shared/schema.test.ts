import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
// @ts-expect-error baseline-data.mjs is a plain JS module retained for baseline extraction
import { extractBaseline } from '../../scripts/baseline-data.mjs';
import { adaptBaselineLanguage, type RawBaselineDatasets } from '../../shared/baseline-adapter.js';
import { validateHistoricalRecord, validateResearchQuery } from '../../shared/schemas.js';

const html = readFileSync(new URL('../../site/index.html', import.meta.url), 'utf8');
const rawDatasets = extractBaseline(html) as RawBaselineDatasets;
const zhRecords = adaptBaselineLanguage(rawDatasets, 'zh', 'b67eb22');

describe('shared/schemas — JSON Schema Draft 2020-12 + Ajv runtime validation (ADR-0010)', () => {
  it('validates every adapted zh baseline record (routes, markers, waypoints, global events)', () => {
    expect(zhRecords.length).toBe(187 + 144 + 509 + 309);
    for (const record of zhRecords) {
      const outcome = validateHistoricalRecord(record);
      expect(outcome.valid, `${record.uid}: ${outcome.errors.join('; ')}`).toBe(true);
    }
  });

  it('rejects out-of-range WGS 84 coordinates and malformed queries', () => {
    const sample = zhRecords[0]!;
    const badCoord = {
      ...sample,
      geometry: { type: 'Point', coordinates: [181, 0] },
    };
    expect(validateHistoricalRecord(badCoord).valid).toBe(false);

    expect(
      validateResearchQuery({
        manualYearRange: [1797, 1921],
        selectedPeriodIds: ['P0'],
        includeUnknownTime: true,
        kinds: ['route'],
        searchText: '',
        includeReferencesInSearch: true,
        visibleLayers: null,
      }).valid,
    ).toBe(true);

    expect(validateResearchQuery({ manualYearRange: [1797] }).valid).toBe(false);
  });
});

describe('AC-B12 module boundary — shared/ has zero React, Zustand, or DOM dependencies', () => {
  it('forbids UI framework or browser globals imports inside shared/', () => {
    const sharedDirPath = fileURLToPath(new URL('../../shared/', import.meta.url));
    const files = readdirSync(sharedDirPath).filter((f) => f.endsWith('.ts'));
    expect(files.length).toBeGreaterThan(0);

    const forbidden = /\bfrom\s+['"](react|react-dom|zustand|maplibre-gl|leaflet)['"]|\b(window|document)\./;
    for (const file of files) {
      const source = readFileSync(join(sharedDirPath, file), 'utf8');
      expect(forbidden.test(source), `Forbidden UI/DOM reference in shared/${file}`).toBe(false);
    }
  });
});
