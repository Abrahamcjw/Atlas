// Q12-S01. Reproduce the local fallback; success here records a discrepancy.
// This script runs alone, on loopback only. No deployment, feedback or CDN calls.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {once} from 'node:events';
import {Server} from 'node:http';

const shell = readFileSync(new URL('../site/index.html', import.meta.url));
const html = shell.toString('utf8');
assert.doesNotMatch(html, /<base\b/i);
const overview = html.split('\n').find(line => line.includes('id="collapsible-ov"'));
const paths = Array.from({length:6}, (_,i) => '/map_data_period'+i+'/period'+i+'_map');
const pages = ['/', ...paths, ...paths.map(path => path+'.html')];
const nested = new Set();
for (const lang of ['zh','tw','en','ru']) {
  const content = lang === 'zh' ? overview.replace(/data-(tw|en|ru)="[^"]*"/g,'')
    : overview.split('data-'+lang+'="')[1].split('"')[0];
  const links = Array.from(content.replaceAll('&quot;', '"').matchAll(/href=['"]([^'"]*map_data_period[^'"]*)['"]/g), m=>m[1]);
  assert.deepEqual(links, lang === 'zh' ? paths : paths.map(path=>path.slice(1)+'.html'));
  let errors = 0;
  for (const start of pages) {
    for (const link of links) {
      const path = new URL(link, 'http://127.0.0.1'+start).pathname;
      if (!pages.includes(path)) {
        assert.notEqual(start, '/');
        nested.add(path);
        errors++;
      }
    }
  }
  assert.equal(errors, lang==='zh' ? 0 : 72);
  console.log(lang, 'nested links from 12 starting period paths x 6 targets:', errors);
}
assert.equal(nested.size,36);

// Import the unmodified local server, overriding only the listening address/port.
// Do not invoke its startup callback, which would describe the configured port.
const listen = Server.prototype.listen;
const original = Object.getOwnPropertyDescriptor(Server.prototype,'listen');
let local;
Server.prototype.listen = function() { local=this; return this; };
try {
  await import('../scripts/serve.mjs');
} finally {
  if (original) Object.defineProperty(Server.prototype,'listen',original);
  else delete Server.prototype.listen;
  assert.equal(Server.prototype.listen, listen);
}
assert.ok(local);
listen.call(local, 0, '127.0.0.1');
await once(local,'listening');
try {
  const origin = 'http://127.0.0.1:'+local.address().port;
  const absent = ['/other.html', [...nested][0], '/releases/absent/sample.json',
    '/releases/withdrawn/sample.geojson', '/data/absent.json', '/assets/absent.js',
    '/api/absent', '/rest/absent'];
  for (const path of [...pages, ...absent]) {
    const result = await fetch(origin+path, {redirect:'manual',signal:AbortSignal.timeout(10000)});
    const body = Buffer.from(await result.arrayBuffer());
    assert.equal(result.status,200,path);
    assert.match(result.headers.get('content-type'), /^text\/html\b/i, path);
    assert.ok(body.equals(shell),path);
  }
  console.log('Local HTML responses: 13 expected, 8 unexpected. No real version was withdrawn.');
} finally {
  await new Promise((resolve,reject) => local.close(err=>err?reject(err):resolve()));
}
