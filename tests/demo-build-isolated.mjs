// Run with Node on the local Windows checkout. No install, npm hooks or dev server.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {cpSync,existsSync,lstatSync,mkdtempSync,readFileSync,readdirSync,realpathSync,rmSync} from 'node:fs';
import {basename,dirname,join,relative} from 'node:path';
import {fileURLToPath} from 'node:url';

const demo=fileURLToPath(new URL('../../great-game-demo/',import.meta.url));
const workspace=realpathSync.native('H:/workspace');
assert.equal(workspace,'H:\\workspace');
const inputs=['package.json','package-lock.json','tsconfig.json','vite.config.ts','index.html','src'];
const git=(...args)=>execFileSync('git',['--no-optional-locks',...args],{cwd:demo,encoding:'utf8'}).trim();
const revision=git('rev-parse','HEAD');
assert.equal(revision,'da6ba24448759bf9f3b32ead81dcb7c01a9dc9ac');
assert.equal(git('status','--porcelain','--',...inputs),'');
// public/data is untracked. Pin local test inputs separately from the source revision.
const sampleHashes={
  'baseline-zh.json':'de76fc06061f1b2a9df43168680775672eea2d0be7e44c0d279745963c4a6084',
  'great-game-baseline-plain.xlsx':'a1795e9f4b8418a902e5c0dd4f0c92122e7c64968de020c7197e7e3b1d411034',
  'great-game-dirty-stress.xlsx':'e7ba222153be0c54eea4731520ea39b5c52f9d7f7969a2817b005b3b6b2b6c87',
  'great-game-q1-q15-lite.xlsx':'b4b44ad745b7803d2c677d293a69e494e4289da0aaafeb90f8bab71ebc825967'
};
const samples=Object.keys(sampleHashes);
function checkSamples(dir){
  for(const name of samples){
    const file=join(dir,name);
    assert.equal(createHash('sha256').update(readFileSync(file)).digest('hex'),sampleHashes[name],file);
  }
}
console.log('四份本地样例仅用于隔离测试，不构成公开白名单。');
checkSamples(join(demo,'public','data'));
const tmp=mkdtempSync(join(workspace,'gg-demo-build-'));
try {
  const excluded=['.cache','.vite','.vite-temp'].map(name=>join('node_modules',name));
  for(const name of [...inputs,...samples.map(file=>join('public','data',file)),'node_modules']){
    cpSync(join(demo,name),join(tmp,name),{recursive:true,filter:path=>{
      if(excluded.includes(relative(demo,path)))return false;
      assert.ok(!lstatSync(path).isSymbolicLink(),path);
      return true;
    }});
  }
  checkSamples(join(tmp,'public','data'));
  const json=name=>JSON.parse(readFileSync(join(tmp,name),'utf8'));
  const lock=json('package-lock.json').packages;
  assert.equal(json('package.json').scripts.build,'tsc --noEmit && vite build');
  assert.equal(json('tsconfig.json').compilerOptions.strict,true);
  console.log('Demo',revision,'Node',process.version,process.platform,process.arch);
  const env={SystemRoot:process.env.SystemRoot,PATH:dirname(process.execPath),TEMP:tmp,TMP:tmp,
    npm_config_offline:'true',npm_config_cache:join(tmp,'npm-cache')};
  function run(pkg,bin,...args){
    const dir='node_modules/'+pkg;
    const {version}=json(dir+'/package.json');
    assert.equal(version,lock[dir].version);
    console.log(pkg,version,bin,...args);
    execFileSync(process.execPath,[join(tmp,dir,bin),...args],{cwd:tmp,env,stdio:'inherit'});
  }
  run('typescript','bin/tsc','--noEmit');
  assert.ok(!existsSync(join(tmp,'dist')));
  run('vite','bin/vite.js','build');
  const dist=join(tmp,'dist');
  const html=readFileSync(join(dist,'index.html'),'utf8');
  for(const ext of ['js','css']){
    assert.ok(readdirSync(join(dist,'assets')).some(name=>name.endsWith('.'+ext)
      && html.includes('/assets/'+name) && lstatSync(join(dist,'assets',name)).size>0));
  }
  checkSamples(join(dist,'data'));
  for(const name of samples){
    const expected=readFileSync(join(demo,'public','data',name));
    assert.ok(readFileSync(join(dist,'data',name)).equals(expected),name);
  }
  console.log('Checked HTML, JS, CSS and pinned SHA-256 for all four samples before copy, in the copy and in dist.');
} finally {
  assert.equal(dirname(tmp),workspace);
  assert.match(basename(tmp),/^gg-demo-build-[A-Za-z0-9]{6}$/);
  assert.equal(realpathSync.native(tmp),tmp);
  rmSync(tmp,{recursive:true,maxRetries:3});
  assert.ok(!existsSync(tmp));
  console.log('Temporary copy and artifacts removed.');
}
