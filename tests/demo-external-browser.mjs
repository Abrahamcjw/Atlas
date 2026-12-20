// Optional Windows browser check. Use only a separate local test browser.
// The workbook never leaves the browser. Never apply a draft or click download.
import {createRequire} from 'node:module';
import {join} from 'node:path';
import {homedir} from 'node:os';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import './demo-external-control.mjs';

const require=createRequire(import.meta.url);
const {chromium}=require(join(homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
const origin='http://127.0.0.1:5178';
const sample=fileURLToPath(new URL('../../great-game-demo/discovery/external-samples/palladio_sample_People_Places.xlsx',import.meta.url));
const bytes=readFileSync(sample);
assert.equal(createHash('sha256').update(bytes).digest('hex'),
  '43ad9217870929962de4452b6a4dca0669800a8ba5c4c67ff420073705f3bf4f');
const browser=await chromium.launch({headless:true,executablePath:join(process.env.ProgramFiles,'Google/Chrome/Application/chrome.exe')});
try {
  const page=await browser.newPage({viewport:{width:1440,height:900},serviceWorkers:'block',acceptDownloads:false});
  page.setDefaultTimeout(8000);
  await page.route('**/*',route=>{
    const req=route.request();
    return new URL(req.url()).origin===origin && req.method()==='GET' ? route.continue() : route.abort();
  });
  await page.routeWebSocket('**/*',ws=>ws.close());
  await page.goto(origin,{waitUntil:'domcontentloaded'});
  await page.getByRole('button',{name:'数据上传',exact:true}).click();
  await page.locator('input[type=file]').setInputFiles({
    name:'palladio_sample_People_Places.xlsx',mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    buffer:bytes
  });
  for (const [sheet,count] of [['People',73],['Places',69]]) {
    await page.getByRole('button',{name:new RegExp('^'+sheet)}).first().click();
    const rows=page.locator('tbody:visible tr:visible');
    await page.waitForFunction(n=>[...document.querySelectorAll('tbody tr')].filter(r=>r.offsetHeight).length===n,count);
    assert.equal(await rows.count(),count);
    const clean=await rows.filter({hasText:'通过'}).count();
    assert.equal(clean,count);
    const body=await page.locator('body').innerText();
    assert.ok(body.includes('未归类工作表'));
    const enabled=await page.getByRole('button',{name:'按部分导入载入私有研究草稿'}).isEnabled();
    assert.equal(enabled,true);
    console.log(browser.version(),sheet,{rows:count,clean,unclassified:true,draftButtonEnabled:enabled});
  }
} finally {
  await browser.close();
}
