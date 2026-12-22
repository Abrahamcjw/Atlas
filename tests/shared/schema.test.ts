import { readFileSync } from 'node:fs';
import { relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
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
    const sample = zhRecords[0];
    if (!sample) throw new Error('缺少基线样本');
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
  it('checks nested files and resolved imports without browser globals', () => {
    const root = fileURLToPath(new URL('../../', import.meta.url));
    // 用主仓的模块解析方式检查整个依赖图，包括转出和字符串字面量动态导入。
    const config = ts.parseJsonConfigFileContent({
      extends: './tsconfig.json',
      include: ['shared/**/*'],
      compilerOptions: {
        lib: ['ES2022'],
        types: [],
        rootDir: 'shared',
        allowJs: true,
        checkJs: true,
        noUncheckedSideEffectImports: true,
      },
    }, ts.sys, root);
    // 主应用的 react-jsx 设置会自动引入 React 类型。共享模块禁用 JSX。
    delete config.options.jsx;
    const program = ts.createProgram(config.fileNames, config.options);
    const diagnostics = [...config.errors, ...ts.getPreEmitDiagnostics(program)];
    expect(ts.formatDiagnostics(diagnostics, {
      getCanonicalFileName: (name) => name,
      getCurrentDirectory: () => root,
      getNewLine: () => '\n',
    })).toBe('');
    expect(config.fileNames.length).toBeGreaterThan(0);

    const forbidden = /(?:^|\/)node_modules\/(?:@types\/)?(?:react|react-dom|zustand|maplibre-gl|leaflet|lucide-react)(?:\/|$)|\/lib\.dom(?:\.|$)/;
    const violations = program.getSourceFiles()
      .map((file) => relative(root, file.fileName).replaceAll('\\', '/'))
      .filter((name) => forbidden.test(name) || name.startsWith('src/'));
    expect(violations).toEqual([]);
  }, 20_000);
});
