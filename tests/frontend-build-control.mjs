// Q07-S08.01: read-only comparison against an existing Demo checkout. No install or build.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {existsSync, readFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

const main = fileURLToPath(new URL('../', import.meta.url));
const demo = fileURLToPath(new URL('../../great-game-demo/', import.meta.url));
const commit = 'da6ba24448759bf9f3b32ead81dcb7c01a9dc9ac';
const read = path => JSON.parse(readFileSync(path, 'utf8'));
const git = (...args) => execFileSync('git', ['-C', demo, ...args], {encoding:'utf8'}).trim();
const groups = ['dependencies','devDependencies'];
const required = {
  dev: 'node scripts/serve.mjs',
  verify: 'node scripts/verify.mjs',
  'verify:upstream': 'node scripts/verify-upstream.mjs',
  'extract:baseline': 'node scripts/extract-baseline.mjs',
  'test:baseline': 'node --test tests/baseline-data.test.mjs'
};
const baseline = read(join(main,'package.json'));
function checkBaseline(pkg) {
  for (const [key,command] of Object.entries(required)) {
    assert.equal(pkg.scripts[key],command,'baseline: '+key);
    assert.ok(existsSync(join(main,command.split(' ').at(-1))),'missing baseline file: '+key);
  }
}
checkBaseline(baseline);
const missing = structuredClone(baseline);
delete missing.scripts['test:baseline'];
assert.throws(()=>checkBaseline(missing),/baseline: test:baseline/);
console.log('Main (baseline only)', {
  commands: Object.keys(required).length, build: baseline.scripts.build ?? null,
  declarations: groups.map(g=>Object.keys(baseline[g] ?? {}).length),
  npmLock: existsSync(join(main,'package-lock.json'))
});

assert.equal(git('rev-parse','HEAD'),commit,'Demo revision changed; review the new snapshot');
function pinned(file) {
  const current = read(join(demo,file));
  assert.deepEqual(current, JSON.parse(git('show',commit+':'+file)),file+' differs from Demo reference');
  return current;
}
const pkg = pinned('package.json');
const lock = pinned('package-lock.json');
const config = pinned('tsconfig.json');
const names = groups.flatMap(g=>Object.keys(pkg[g]));
const installed = Object.fromEntries(names.map(name=>{
  const path=join(demo,'node_modules',name,'package.json');
  return [name,existsSync(path)?read(path).version:null];
}));
const sample = {pkg,lock,config,installed};
function check({pkg,lock,config,installed}) {
  assert.equal(lock?.lockfileVersion,3,'lock missing or changed');
  for (const group of groups) {
    assert.deepEqual(lock.packages[''][group],pkg[group],'root declarations: '+group);
  }
  for (const name of names) {
    const version = lock.packages['node_modules/'+name]?.version;
    assert.ok(version,'missing resolution: '+name);
    assert.equal(installed[name],version,'installed version: '+name);
  }
  assert.equal(config.compilerOptions.strict,true,'strict disabled');
  assert.equal(config.compilerOptions.noEmit,true,'emit enabled');
  assert.deepEqual(config.include,['src'],'source scope changed');
  assert.equal(pkg.scripts.build,'tsc --noEmit && vite build','check before build');
}
check(sample);
const absent = ['ajv','@tanstack/react-query','vitest','playwright','@playwright/test']
  .filter(name=>!names.includes(name));
console.log('Demo (direct dependencies only)', {
  commit, counts:groups.map(g=>Object.keys(pkg[g]).length),
  matched:names.length, absent, build:pkg.scripts.build,
  typecheckScript:pkg.scripts.typecheck ?? null, skipLibCheck:config.compilerOptions.skipLibCheck
});
const probes = [
  [s=>{ delete s.lock; }, /lock missing/],
  [s=>{ s.lock.packages[''].dependencies.react='^0.0.0'; }, /root declarations: dependencies/],
  [s=>{ delete s.lock.packages['node_modules/vite']; }, /missing resolution: vite/],
  [s=>{ s.installed.typescript=null; }, /installed version: typescript/],
  [s=>{ s.installed.react='0.0.0'; }, /installed version: react/],
  [s=>{ s.config.compilerOptions.strict=false; }, /strict disabled/],
  [s=>{ s.config.compilerOptions.noEmit=false; }, /emit enabled/],
  [s=>{ s.config.include=['tools']; }, /source scope changed/],
  [s=>{ s.pkg.scripts.build='vite build'; }, /check before build/],
  [s=>{ s.pkg.scripts.build='vite build && tsc --noEmit'; }, /check before build/],
  [s=>{ s.pkg.scripts.build='tsc --noEmit || vite build'; }, /check before build/]
];
for (const [change,reason] of probes) {
  const copy = structuredClone(sample);
  change(copy);
  assert.throws(()=>check(copy),reason);
}
check(sample);
console.log('PASS: 1 baseline and '+probes.length+' Demo negative controls; no install or compilation.');
