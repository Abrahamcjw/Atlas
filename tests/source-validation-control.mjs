// Q07.05. Read-only comparison with the pinned Demo. No installation or browser.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import test from 'node:test';
import ts from '../../great-game-demo/node_modules/typescript/lib/typescript.js';
import {extractBaseline} from '../scripts/baseline-data.mjs';

const demo = new URL('../../great-game-demo/',import.meta.url);
const commit = 'da6ba24448759bf9f3b32ead81dcb7c01a9dc9ac';
const git = (...args) => execFileSync('git',args,{cwd:demo,encoding:'utf8'}).trimEnd();
assert.equal(git('rev-parse','HEAD'),commit);
assert.equal(ts.version,'5.9.3');
function pinned(path) {
  const text = readFileSync(new URL(path,demo),'utf8').replaceAll('\r\n','\n').trimEnd();
  assert.equal(text,git('show',commit + ':' + path),path);
  return text;
}
const model = pinned('src/domain/types.ts');
pinned('src/domain/queryEngine.ts');
const {normalizeBaseline} = await import('../../great-game-demo/src/domain/queryEngine.ts');
const data = extractBaseline(readFileSync(new URL('../site/index.html',import.meta.url),'utf8'));
const dataset = {routes:[],markers:[],tradeRoutes:[],cultureRoutes:[],noncombatantMarkers:[],
  periodizationMarkers:[],globalEvents:[],syncPairs:[]};

test('Q07.05 Demo type declarations catch wrong literals, not a typed JSON.parse result', () => {
  const samples = [
    ['const a: Links = {};',false],
    ['const b: Links = {ref_urls:[]};',false],
    ['const c: Links = {ref_urls:[null,"url"]};',false],
    ['const d: Links = {ref_urls:[4]};',true],
    ['const e: Links = {ref_urls:null};',true],
    ['const f: Links = {references:[null]};',true],
    ['const g: Links = JSON.parse(\'{"ref_urls":[4]}\');',false],
  ];
  const source = model + '\ntype Links = Pick<RawRoute, "references" | "ref_urls">;\n';
  const content = source + samples.map(([line])=>line).join('\n');
  const filename = resolve('tests','virtual-q07-type-check.ts');
  const options = {strict:true,noEmit:true,types:[],target:ts.ScriptTarget.ES2022,lib:['lib.es2022.d.ts']};
  const host = ts.createCompilerHost(options);
  const get = host.getSourceFile.bind(host);
  host.getSourceFile = (name,...args) => resolve(name) === filename
    ? ts.createSourceFile(name,content,ts.ScriptTarget.ES2022,true)
    : get(name,...args);
  const program = ts.createProgram([filename],options,host);
  const diagnostics = ts.getPreEmitDiagnostics(program);
  const errors = diagnostics.map(d => {
    assert.equal(d.file?.text,content,d.messageText);
    assert.equal(d.code,2322);
    return d.file.getLineAndCharacterOfPosition(d.start).line - (source.split('\n').length-1);
  });
  assert.deepEqual(errors,samples.flatMap(([,bad],i) => bad ? [i] : []));
});

test('Q07.05 Demo display projection loses the distinction between absent and empty arrays', () => {
  const absent = data.MARKERS.value[0], empty = data.CULTURE_ROUTES.value[2];
  assert.equal(absent.id,'nushki');
  assert.equal(empty.id,'culture_public_panic');
  assert.equal(Object.hasOwn(absent,'ref_urls'),false);
  assert.deepEqual(empty.ref_urls,[]);
  const items = normalizeBaseline({...dataset,markers:[absent],cultureRoutes:[empty]});
  assert.deepEqual(items.map(i=>[i.rawId,i.refUrls]),[[empty.id,[]],[absent.id,[]]]);
  assert.equal(Object.hasOwn(absent,'ref_urls'),false);
});

test('Q07.05 Demo normalization accepts a non-string link and a well-typed transposition', () => {
  const route = data.ROUTES.value[28];
  assert.equal(route.id,'vitkevich_1837');
  const invalid = structuredClone(route), moved = structuredClone(route);
  invalid.ref_urls[1] = 4;
  [moved.ref_urls[0],moved.ref_urls[1]] = [moved.ref_urls[1],moved.ref_urls[0]];
  for (const candidate of [invalid,moved]) {
    const [item] = normalizeBaseline({...dataset,routes:[candidate]});
    assert.deepEqual(item.refUrls,candidate.ref_urls);
    assert.notDeepEqual(item.refUrls,route.ref_urls);
  }
});
