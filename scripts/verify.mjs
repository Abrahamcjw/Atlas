import { readFile, stat } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const projectDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const sitePath = resolve(projectDir, 'site/index.html');
const [site, siteInfo] = await Promise.all([readFile(sitePath, 'utf8'), stat(sitePath)]);

const inlineScripts = [...site.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map((match) => match[1]);
let inlineScriptsParse = true;
let syntaxFailure = '';
for (const script of inlineScripts) {
  try {
    // Compile only: browser globals such as document and L are intentionally not executed here.
    new Function(script);
  } catch (error) {
    inlineScriptsParse = false;
    syntaxFailure = error.message;
    break;
  }
}

const checks = [
  ['site snapshot is substantial', siteInfo.size > 3_000_000],
  ['title retained', site.includes('大博弈 英俄中亚百年竞逐')],
  ['route data retained', site.includes('ROUTES') && site.includes('CULTURE_ROUTES') && site.includes('TRADE_ROUTES')],
  ['marker data retained', site.includes('MARKERS') && site.includes('GLOBAL_EVENTS')],
  ['map runtime retained', site.includes('L.map') && site.includes('Leaflet')],
  ['seven inline scripts retained', inlineScripts.length === 7],
  ['inline scripts parse', inlineScriptsParse],
  ['period routes retained', site.includes('/map_data_period0/period0_map')],
  ['old feedback endpoint removed', !site.includes('.supabase.co')],
  ['local feedback route enabled', site.includes("var SUPA_URL='';") && site.includes("var SUPA_KEY='';")]
];

const failed = checks.filter(([, passed]) => !passed);
for (const [label, passed] of checks) {
  console.log(`${passed ? 'PASS' : 'FAIL'} ${label}`);
}

if (failed.length) {
  if (syntaxFailure) console.error(`Inline script syntax failure: ${syntaxFailure}`);
  process.exitCode = 1;
} else {
  console.log(`PASS site footprint: ${siteInfo.size} bytes`);
}
