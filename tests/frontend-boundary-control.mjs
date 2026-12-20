// Q07-S08.02. Fixed local comparison, not a general TypeScript resolver.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {posix} from 'node:path';
import test from 'node:test';
import {runInNewContext} from 'node:vm';
import ts from '../../great-game-demo/node_modules/typescript/lib/typescript.js';
import {extractBaseline} from '../scripts/baseline-data.mjs';

const demo = new URL('../../great-game-demo/', import.meta.url);
const commit = 'da6ba24448759bf9f3b32ead81dcb7c01a9dc9ac';
const git = (...args) => execFileSync('git', args, {cwd:demo, encoding:'utf8'}).trimEnd();
assert.equal(git('rev-parse', 'HEAD'), commit, 'review the new Demo revision');
assert.equal(ts.version, '5.9.3');
const files = new Map(['queryEngine.ts','types.ts','xlsxImporter.ts'].map(name => {
  const path = 'src/domain/' + name;
  const text = git('show', commit + ':' + path);
  assert.equal(readFileSync(new URL(path, demo), 'utf8').replaceAll('\r\n','\n').trimEnd(), text, path);
  return [name, text];
}));
const entry = 'queryEngine.ts';
const environment = new Set(['window','document','globalThis','localStorage','sessionStorage',
  'navigator','fetch','XMLHttpRequest','indexedDB','WebSocket','require','process','eval','Function']);

// Follow all imports, even if they disappear at runtime. Follow only local
// files supplied by this fixture. Fail on unknown modules or loading patterns.
function inspect(sources) {
  const seen = new Set();
  function visit(name, chain) {
    if (seen.has(name)) return;
    assert.ok(sources.has(name), [...chain, name].join(' -> '));
    seen.add(name);
    const source = ts.createSourceFile(name, sources.get(name), ts.ScriptTarget.Latest, true);
    assert.equal(source.parseDiagnostics.length, 0, name + ' parse error');
    assert.equal(source.typeReferenceDirectives.length + source.referencedFiles.length +
      source.libReferenceDirectives.length, 0, name + ' reference directive');
    function walk(node) {
      const line = source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1;
      const path = [...chain, name + ':' + line];
      const reject = item => assert.fail([...path, item].join(' -> '));
      if (ts.isIdentifier(node) && environment.has(node.text)) reject(node.text);
      if (ts.isImportEqualsDeclaration(node)) reject('import equals');
      if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) {
        if (node.moduleSpecifier) follow(node.moduleSpecifier);
      }
      if (ts.isImportTypeNode(node)) follow(node.argument.literal);
      if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword)
        follow(node.arguments[0]);
      function follow(target) {
        if (!target || !ts.isStringLiteralLike(target)) reject('computed module');
        if (!target.text.startsWith('./') && !target.text.startsWith('../')) reject(target.text);
        const relative = posix.join(posix.dirname(name),target.text);
        visit(relative.endsWith('.ts') ? relative : relative + '.ts', path);
      }
      ts.forEachChild(node, walk);
    }
    walk(source);
  }
  visit(entry, []);
  return [...seen];
}

test('Demo query reaches only its model, including type imports', () => {
  assert.deepEqual(inspect(files), [entry,'types.ts']);
});

test('direct, indirect, type-only, dynamic and ambient dependencies are detected', () => {
  const changes = [
    [entry, "import 'react';", /queryEngine\.ts:\d+ -> react/],
    ['types.ts', "import type {ReactNode} from 'react';", /queryEngine.*types\.ts:\d+ -> react/],
    ['types.ts', "type Map = import('leaflet').Map;", /types\.ts:\d+ -> leaflet/],
    [entry, "export * from './bridge';", /bridge\.ts:1 -> zustand/],
    [entry, "import('./xlsxImporter');", /xlsxImporter\.ts:1 -> xlsx-js-style/],
    [entry, "function lazy() { return import('@tanstack/react-query'); }", /@tanstack\/react-query/],
    [entry, 'function lazy(name: string) { return import(name); }', /computed module/],
    [entry, "function hidden() { return document.title; }", /-> document/],
    [entry, "import '../state/researchStore';", /state\/researchStore\.ts/],
    [entry, "const load = require('maplibre-gl');", /-> require/],
  ];
  for (const [file,extra,pattern] of changes) {
    const changed = new Map(files);
    changed.set('bridge.ts',"export * from 'zustand';");
    changed.set(file,changed.get(file) + '\n' + extra);
    assert.throws(() => inspect(changed), pattern, extra);
  }
});

function standaloneQuery() {
  assert.deepEqual(inspect(files), [entry,'types.ts']);
  const js = ts.transpileModule(files.get(entry), {
    compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}
  }).outputText;
  // Execute trusted, pinned query code only. This context is not a security sandbox.
  const api = {};
  runInNewContext(js, {exports:api});
  return api;
}

test('Demo query replays 1827 and 1828 without UI, store, DOM, network or map', () => {
  const api = standaloneQuery();
  const data = extractBaseline(readFileSync(new URL('../site/index.html',import.meta.url),'utf8'));
  const items = api.normalizeBaseline({routes:[],tradeRoutes:[],cultureRoutes:data.CULTURE_ROUTES.value,
    markers:[],noncombatantMarkers:[],periodizationMarkers:[],globalEvents:[],syncPairs:[]});
  assert.equal(items.length,26);
  const ids = rows => Array.from(rows, r => r.rawId);
  for (const year of [1827,1828]) {
    const query = {yearMin:year,yearMax:year,activePeriodId:null,selectedActorGroups:[],
      selectedCategories:['route_culture'],searchText:'',searchScope:'filtered',includeUnknownTime:false};
    const expected = data.CULTURE_ROUTES.value
      .filter(r => r.year_start <= year && r.year_end >= year).map(r => r.id);
    assert.equal(expected.length,year === 1827 ? 6 : 5);
    for (const visible of [true,false,true]) {
      const result = api.evaluateQuery(items,query,{route_culture:visible});
      assert.deepEqual(ids(result.queriedItems), expected);
      assert.deepEqual(ids(result.mapVisibleItems), visible ? expected : []);
      assert.equal(result.yearHistogram.reduce((sum,b) => sum + b.count,0),expected.length);
    }
  }
});

test('known discrepancy: Demo puts the 1717 expedition in the 1795 histogram bin', () => {
  const api = standaloneQuery();
  const data = extractBaseline(readFileSync(new URL('../site/index.html',import.meta.url),'utf8'));
  const routes = data.ROUTES.value.filter(r => r.id === 'bekovich');
  assert.equal(routes.length,1);
  const items = api.normalizeBaseline({routes,tradeRoutes:[],cultureRoutes:[],markers:[],
    noncombatantMarkers:[],periodizationMarkers:[],globalEvents:[],syncPairs:[]});
  const result = api.evaluateQuery(items,{yearMin:1717,yearMax:1717,activePeriodId:null,
    selectedActorGroups:[],selectedCategories:[],searchText:'',searchScope:'filtered',
    includeUnknownTime:false},{route_military:true});
  assert.deepEqual(Array.from(result.queriedItems,r => r.yearStart), [1717]);
  assert.deepEqual(Array.from(result.yearHistogram).filter(b => b.count).map(b => [b.year,b.count]),
    [[1795,1]], 'reassess if the Demo no longer clamps the year');
});
