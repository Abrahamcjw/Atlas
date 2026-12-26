// Run after the case build. Uses the parent repository's existing Playwright dependency.
import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import { chromium } from '@playwright/test';
import { createCaseServer } from './serve.mjs';

const root = mkdtempSync(join(tmpdir(), 'everest-check-'));
cpSync(new URL('../dist/', import.meta.url), join(root, 'dist'), { recursive: true });
const server = createCaseServer(root);
let browser;
try {
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const url = 'http://127.0.0.1:' + server.address().port;
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
    args: ['--enable-unsafe-swiftshader','--disable-dev-shm-usage'],
  });
  const page = await browser.newPage({viewport:{width:1280,height:800}, locale:'zh-CN'});
  page.setDefaultTimeout(90000);
  const issues = [];
  page.on('pageerror', error => issues.push(error.message));
  page.on('response', r => { if (!r.ok() && r.status() !== 304) issues.push(r.status() + ' ' + r.url()); });
  page.on('console', msg => { if (msg.type() === 'error') issues.push(msg.text()); });
  const by = selector => page.locator(selector);
  const text = name => page.getByText(name, {exact:true});
  const event = id => by('[data-event="' + id + '"]');
  const check = async (selector, snippet) => assert.ok((await by(selector).innerText()).includes(snippet), snippet);
  const shot = async name => {
    if (process.env.CAPTURE_DIR) {
      await page.waitForTimeout(1500);
      await page.screenshot({path:join(process.env.CAPTURE_DIR, name + '.png')});
    }
  };
  await page.goto(url);
  await event('day_0518').waitFor();
  assert.equal(await by('.tl-node').count(), 12);
  await page.waitForFunction(() => document.querySelector('.maplibregl-canvas')?.width > 0);
  await shot('overview');
  if (process.env.CASE_2D === '1') {
    await text('地图与图层').click();
    await text('2D 山影').click();
    await text('地图与图层').click();
  }
  await event('day_0518').click();
  await check('.context-sidebar', '7007');
  await text('考据').click();
  await check('.evidence-block', '8时30分');
  for (const id of ['day_0520','day_0529']) {
    await event(id).click();
    await check('.context-sidebar', '史料缺项');
    await check('.map-note', '不绘行踪');
    assert.equal(await by('.info-trigger').count(),0);
  }
  console.log('PASS daily view, May 18, gaps, record links');
  await text('适应行军').click();
  assert.equal(await by('.tl-node').count(),4);
  await event('acc_3').click();
  await text('考据').click();
  await check('.route-notes','八号营旧址');
  assert.equal(await by('[data-observation="snow"]').count(),0);
  await text('逐日行程').click();
  await event('day_0523').click();
  await text('考据').click();
  await check('.route-notes','八号营改址');
  assert.equal(await by('[data-observation="rock"]').count(),0);
  console.log('PASS separate 3 May and 23 May sites');
  await text('冲顶与下撤').click();
  assert.equal(await by('.tl-node').count(),8);
  await event('hr_03').click();
  await text('人物 (4)').click();
  assert.doesNotMatch(await by('.mini-person-list').innerText(), /史占春|王凤桐/);
  await event('hr_04').click();
  await check('.context-sidebar','不标精确点');
  await event('hr_06').click();
  await check('.context-sidebar','人物 (3)');
  await event('hr_07').click();
  await check('.context-sidebar','人物 (4)');
  await check('.context-sidebar','会合刘连满');
  await text('人物 (4)').click();
  await by('.mini-person-card').filter({hasText:'刘连满'}).click();
  assert.ok(await by('.person-outcome .ref-external').count() > 0);
  const list=by('.person-detail .event-row');
  assert.doesNotMatch((await list.allInnerTexts()).join(' '),/04:20/);
  await list.filter({hasText:'天亮后'}).click();
  await check('.context-sidebar','不标精确点');
  await by('[title="取消人物筛选"]').click();
  await text('会合与下撤').click();
  await text('分段时间').click();
  await event('hr_08').click();
  await text('考据').click();
  await check('.evidence-block','18:00／21:00');
  assert.equal(await by('.detail-section a[href$="_5.htm"]').count(), 1);
  await shot('return');
  console.log('PASS time, people, competing claims and return');
  await text('编辑事件').click();
  const input = by('.editor-form-grid input').first();
  const old = await input.inputValue();
  assert.match(old,/四人返抵/);
  await shot('edit');
  const name = '试验草稿 ' + old;
  await input.fill(name);
  const citation = '试验用出处（主记载）', alternative = '试验用出处（异说）';
  const sources = by('.ed-sources input');
  for (const [i, label] of [citation, alternative].entries()) {
    await sources.nth(i).fill(label);
    await sources.nth(i).press('Enter');
  }
  await by('.ed-people').getByLabel('刘连满').uncheck();
  await text('已保存到本地项目').waitFor();
  await text('返回地图').click();
  await check('.context-sidebar', name);
  await page.reload();
  await text('草稿预览 · 看原稿').waitFor();
  await text('冲顶与下撤').click();
  await event('hr_08').click();
  await check('.context-sidebar', name);
  await check('.context-sidebar', '人物 (3)');
  await text('考据').click();
  await check('.source-block', citation);
  await check('.variant-item', alternative);
  assert.doesNotMatch(await by('.evidence-block').innerText(), /试验用出处/);
  await text('人物档案').click();
  await by('.people-directory [data-person="liu_lianman"]').click();
  assert.equal(await by('.person-detail [data-record="hr_08"]').count(), 0);
  await text('人物目录').click();
  await by('.people-directory [data-person="wang_fuzhou"]').click();
  await by('.person-detail [data-record="hr_08"]').click();
  await check('.detail-header', name);
  await text('考据').click();
  await check('.source-block', citation);
  await check('.variant-item', alternative);
  await text('草稿预览 · 看原稿').click();
  await event('hr_08').click();
  assert.equal(await by('.detail-title-row h2').innerText(),old);
  await check('.context-sidebar','人物 (4)');
  await text('考据').click();
  assert.doesNotMatch(await by('.context-sidebar').innerText(), /试验用出处/);
  console.log('PASS simultaneous title, citations, variant and participation edits isolated from original');
  await text('地图与图层').click();
  await text('试配图').click();
  const legacy = page.getByRole('checkbox', {name: /对照旧示意线/});
  assert.equal(await legacy.isChecked(), false);
  await legacy.check();
  await check('.map-note', '点线未经核实');
  await legacy.uncheck();
  await check('.map-note','1960 年营址待核');
  if (process.env.CASE_2D === '1') await text('2D 山影').click();
  const pins = by('.photo-marker');
  for (const mode of ['仅影像资料', '全部显示']) {
    await text(mode).click();
    await check('.map-drawer-card', '拍摄机位待核');
    assert.equal(await pins.count(), 0);
    await legacy.check();
    await pins.first().waitFor({state:'attached'});
    assert.match(await pins.first().getAttribute('aria-label'), /旧图影像索引.*拍摄机位待核/);
    // MapLibre writes the projected position to the outer transform on each frame.
    const anchorTransition = await pins.first().evaluate(el => getComputedStyle(el).transitionProperty);
    assert.doesNotMatch(anchorTransition, /\b(transform|all)\b/);
    if (mode === '仅影像资料') {
      await page.emulateMedia({reducedMotion:'reduce'});
      const thumb = pins.first().locator('.photo-marker-frame');
      assert.equal(await thumb.evaluate(el => getComputedStyle(el).transitionDuration), '0s');
      await page.emulateMedia({reducedMotion:'no-preference'});
    }
    await legacy.uncheck();
    await pins.first().waitFor({state:'detached'});
    assert.equal(await pins.count(), 0);
  }
  await text('浏览影像资料').click();
  await by('.context-sidebar .media-card').first().click();
  await by('.lightbox-card').waitFor();
  await page.keyboard.press('Escape');
  await by('.lightbox-card').waitFor({state:'detached'});
  assert.equal(await pins.count(), 0);
  console.log('PASS opt-in photo pins, immediate anchors, reduced motion, removal and independent browsing');
  await text('地图与图层').click();
  await text('地形与地标').click();
  await page.waitForTimeout(1500);
  await shot('overlay');
  assert.deepEqual(issues,[]);
  console.log('PASS edit, save, reload, original unchanged, map toggles, 0 HTTP/console errors');
} finally {
  await browser?.close();
  server.close();
  rmSync(root,{recursive:true,force:true});
}
