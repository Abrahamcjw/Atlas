// Run after the case build. Uses the parent workspace's Playwright and a disposable case server.
// --desktop / --phone select a viewport. --map-only checks the shorter camera and layer sequence.
// CASE_2D=1 explicitly selects hillshade. There is no fallback if a 3D check fails.
// Set CAPTURE_DIR for screenshots of the party, summit, reunion and return.
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { cpSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { chromium } from '@playwright/test';
import { createCaseServer } from './serve.mjs';

const { values: flags } = parseArgs({ options: {
  desktop: {type: 'boolean'}, phone: {type: 'boolean'}, 'map-only': {type: 'boolean'},
} });
assert.ok(!(flags.desktop && flags.phone), 'Omit both viewport flags to check both sizes.');
const planar = process.env.CASE_2D === '1';
const full = !flags['map-only'];
const dem = JSON.parse(readFileSync(new URL('../src/data/corridor-dem.json', import.meta.url), 'utf8'));
const summit = ['wang_fuzhou', 'qu_yinhua', 'gonpo'];
const party = [...summit, 'liu_lianman'];
const earlier = ['郭60', '史61'];
const later = ['屈00', '李王04', '北凌19'];

// Capture the real map while it updates the route source, only in the temporary
// build. Require a unique match, so a bundler change cannot silently bypass the checks.
function instrumentCopy(root) {
  const dist = join(root, 'dist');
  cpSync(new URL('../dist/', import.meta.url), dist, {recursive: true});
  let matches = 0;
  for (const name of readdirSync(join(dist, 'assets')).filter(name => name.endsWith('.js'))) {
    const path = join(dist, 'assets', name);
    const js = readFileSync(path, 'utf8');
    const testJs = js.replace(/([\w$]+)(\.getSource\(["']corridor_active["']\))/g, (_, map, method) => {
      matches++;
      return '(window.caseMap=' + map + ')' + method;
    });
    if (js !== testJs) writeFileSync(path, testJs);
  }
  assert.equal(matches, 1, 'Expected one MapLibre corridor_active source update in the build');
}

// The old corridor is a diagnostic sample, not a survey of the historical path.
async function checkTerrain(page) {
  const result = await page.evaluate(async points => {
    const tiles = new Map();
    const errors = [];
    for (const { lon, lat, demElevM } of points) {
      const x = (lon + 180) / 360 * 4096;
      const y = (1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) / 2 * 4096;
      const url = '/tiles/dem/12/' + Math.floor(x) + '/' + Math.floor(y) + '.png';
      if (!tiles.has(url)) {
        const image = await createImageBitmap(await (await fetch(url)).blob());
        if (image.width !== 256 || image.height !== 256) throw Error('Invalid tile ' + url);
        const ctx = new OffscreenCanvas(256, 256).getContext('2d', {willReadFrequently: true});
        ctx.drawImage(image, 0, 0);
        image.close();
        tiles.set(url, ctx);
      }
      const [r, g, b] = tiles.get(url).getImageData(Math.floor(x % 1 * 256), Math.floor(y % 1 * 256), 1, 1).data;
      const sampled = r * 256 + g - 32768 + b / 256;
      if (sampled !== demElevM) errors.push({lon, lat, sampled, demElevM});
    }
    return {count: points.length, tiles: tiles.size, errors};
  }, dem.points);
  assert.deepEqual(result, {count: 172, tiles: 6, errors: []});
  console.log('PASS 172 stored elevations against six decoded z12 Terrarium tiles');
}

async function checkPage(page, url, phone, first) {
  const assets = new Set();
  const errors = [];
  page.setDefaultTimeout(90_000);
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('response', response => {
    const path = new URL(response.url()).pathname;
    if (!response.ok() && response.status() !== 304) errors.push(response.status() + ' ' + path);
    if (!/^\/(tiles|maps|media)\//.test(path) || response.status() === 304) return;
    if (!response.headers()['content-type']?.startsWith('image/')) errors.push('Invalid image ' + path);
    assets.add(path);
  });
  page.on('requestfailed', request => {
    // MapLibre aborts obsolete requests while zooming. A transport failure is different.
    const reason = request.failure()?.errorText;
    if (reason !== 'net::ERR_ABORTED') errors.push(reason + ' ' + request.url());
  });
  const by = selector => page.locator(selector);
  const capture = async name => {
    if (!process.env.CAPTURE_DIR) return;
    const prefix = (phone ? 'phone' : 'desktop') + (planar ? '-2D-' : '-3D-');
    await page.screenshot({path: join(process.env.CAPTURE_DIR, prefix + name + '.png')});
  };
  const activate = target => phone ? target.tap() : target.click();
  const button = (name, scope = page) => activate(scope.getByRole('button', {name, exact: true}));
  const phase = name => button(name, by('.phase-switch'));
  const detail = by('.detail-header');
  const tick = id => by('[data-event="' + id + '"]');
  const ids = (selector, key) => by(selector).evaluateAll((els, key) => els.map(el => el.dataset[key]), key);
  const active = () => ids('.tl-node:not([aria-disabled=true])', 'event');
  const start = by('.tl-handle').first();
  const finish = by('.tl-handle').last();
  const reset = () => activate(by('[title="重置全段时间轴"]'));
  const handles = () => by('.tl-handle').evaluateAll(els => els.map(el => el.getAttribute('aria-valuenow')));
  const time = id => activate(tick(id));
  const selected = async id => {
    assert.equal(await detail.getAttribute('data-record'), id);
    assert.deepEqual(await ids('.tl-node[aria-pressed=true]', 'event'), [id]);
  };
  const next = async id => {
    await button('下一条');
    await selected(id);
  };
  const people = async expected => {
    await button('人物 (' + expected.length + ')');
    assert.deepEqual((await ids('.mini-person-card', 'person')).sort(), [...expected].sort());
  };
  const profile = async (personId, expected) => {
    await activate(by('[data-person="' + personId + '"]'));
    assert.deepEqual(await ids('.person-detail .event-row', 'record'), expected);
    assert.deepEqual(await active(), expected);
  };
  const evidence = async (primary, variant) => {
    await button('考据');
    const links = await by('.detail-section > a.ref-external').evaluateAll(els =>
      els.filter(el => /^https?:/.test(el.protocol)).map(el => el.innerText.trim().split(/\s/)[0]));
    for (const [selector, label, [claim, refs, ...notes]] of [
      ['.source-block', '.source-block-title', primary], ['.variant-item', '.variant-label', variant],
    ]) {
      assert.match(await by(selector + ' .body-copy').innerText(), claim);
      const citations = (await by(selector + ' ' + label).innerText()).split('·').at(-1).trim().split('、');
      assert.deepEqual(citations.sort(), [...refs, ...notes].sort(), claim.toString());
      for (const ref of refs) assert.ok(links.includes(ref), 'Missing bibliography link for ' + ref);
    }
  };
  const settled = async () => {
    await page.waitForFunction(() => window.caseMap?.loaded() && !window.caseMap.isMoving(),
      undefined, {polling: 100});
    assert.deepEqual(errors, []);
  };
  const scene = async () => {
    await settled();
    return page.evaluate(async () => {
      const map = window.caseMap;
      const data = async name => (await map.getSource(name).getData()).features;
      const nodes = await data('nodes');
      const legs = await data('corridor_active');
      return {
        center: map.getCenter().toArray(),
        nodes: nodes.map(f => f.properties.id),
        zones: (await data('zones')).length,
        legs: legs.map(({geometry, properties}) => ({
          ...properties, first: geometry.coordinates[0], last: geometry.coordinates.at(-1),
        })),
      };
    });
  };
  const visible = async id => {
    await settled();
    const projection = await page.evaluate(async () => {
      const map = window.caseMap;
      const nodes = (await map.getSource('nodes').getData()).features;
      return nodes.filter(f => f.properties.selected).map(f => {
        const point = map.project(f.geometry.coordinates);
        const canvas = map.getCanvas();
        const bounds = canvas.getBoundingClientRect();
        const x = point.x + bounds.left, y = point.y + bounds.top;
        const clear = [[0, 0], [0, 9], [0, -9], [9, 0], [-9, 0]].every(([dx, dy]) =>
          document.elementFromPoint(x + dx, y + dy) === canvas)
          && [...document.querySelectorAll('.context-sidebar, .map-note, .top-left-capsule')].every(el => {
            const box = el.getBoundingClientRect();
            return x + 9 < box.left || x - 9 > box.right || y + 9 < box.top || y - 9 > box.bottom;
          });
        const hits = map.queryRenderedFeatures(point, {layers: ['nodes-circle']});
        const elevation = map.queryTerrainElevation(f.geometry.coordinates);
        return {id: f.properties.id, x, y, clear, elevation, pitch: map.getPitch(),
          rendered: hits.some(hit => hit.properties.id === f.properties.id)};
      });
    });
    assert.deepEqual(projection.map(p => p.id), [id]);
    assert.ok(projection[0].clear && projection[0].rendered, JSON.stringify(projection));
    if (!planar) assert.ok(projection[0].pitch > 0 && projection[0].elevation > 0, JSON.stringify(projection));
    console.log('PASS projected focus', id, Math.round(projection[0].x), Math.round(projection[0].y));
    return projection[0];
  };
  const unlocated = async center => {
    assert.match(await detail.innerText(), /不标精确点/);
    const state = await scene();
    assert.deepEqual(state.nodes, []);
    assert.equal(await by('.maplibregl-marker').count(), 0);
    assert.equal(state.legs.length + state.zones, 0);
    assert.ok(state.center.every((v, i) => Math.abs(v - center[i]) < 1e-6), 'Camera moved to an unlocated stop');
  };
  const legacy = async () => {
    await button('地图与图层');
    const toggle = page.getByRole('checkbox', {name: /对照旧示意线/});
    assert.equal(await toggle.isChecked(), false);
    await toggle.check();
    await button('地图与图层');
    assert.match(await by('.map-note').innerText(), /点线未经核实/);
  };

  const setView = async () => {
    await tick('day_0518').waitFor();
    if (planar) {
      await button('地图与图层');
      await button('2D 山影');
      await button('地图与图层');
    }
    await settled();
    assert.equal(await page.evaluate(() => Boolean(window.caseMap.getTerrain())), !planar);
  };

  async function checkDraft() {
    // The combined view has 22 entries. Editing one of them must preserve the
    // two daily summaries it conceals, as well as the other source layers.
    await button('返回地图');
    await reset();
    const summaries = await Promise.all(['day_0524', 'day_0525'].map(id => tick(id).getAttribute('aria-label')));
    const originalIds = new Set(await active());
    await phase('全程');
    for (const id of await active()) originalIds.add(id);
    assert.equal(originalIds.size, 24);
    await time('hr_08');
    await selected('hr_08');
    await button('编辑事件');
    assert.equal(await by('.ed-compact').inputValue(), 'hr_08');
    assert.equal(await by('.editor-node-row').count(), 8);
    const title = by('.editor-form-grid').getByLabel('事件标题');
    const summary = by('.editor-form-grid').getByLabel('事件正文');
    const oldTitle = await title.inputValue();
    const oldSummary = await summary.inputValue();
    const newTitle = '试验草稿 ' + oldTitle;
    const newSummary = '试验草稿 ' + oldSummary;
    const primaryNote = '试验主记载补注';
    const variantNote = '试验异说补注';
    await title.fill(newTitle);
    await summary.fill(newSummary);
    for (const [index, note] of [primaryNote, variantNote].entries()) {
      const input = by('.ed-sources input').nth(index);
      await input.fill(note);
      await input.press('Enter');
    }
    await by('.ed-people').getByLabel('刘连满').uncheck();
    await page.getByText('已保存到本地项目', {exact: true}).waitFor();
    const {revision, rows} = await page.evaluate(async () => (await fetch('/api/draft')).json());
    assert.ok(revision > 0);
    assert.equal(rows.length, 24);
    assert.deepEqual(new Set(rows.map(r => r.id)), originalIds);
    const daily = rows.filter(r => r.phase === 'summit_daily');
    assert.equal(daily.length, 12);
    for (const [i, id] of ['day_0524', 'day_0525'].entries()) {
      const row = daily.find(b => b.id === id);
      assert.ok(row?.title && summaries[i].includes(row.title), 'Lost original summary ' + id);
    }
    await page.reload();
    await page.getByText('草稿预览 · 看原稿', {exact: true}).waitFor();
    await setView();
    await legacy();
    await phase('全程');
    const checkRevision = async () => {
      await selected('hr_08');
      assert.equal(await by('.detail-title-row h2').innerText(), newTitle);
      await people(summit);
      await evidence([/18:00/, earlier, primaryNote], [/约21:00/, later, variantNote]);
      assert.equal(await by('.source-block .body-copy').innerText(), newSummary);
      assert.doesNotMatch(await by('.evidence-block').innerText(), /试验/);
    };
    await time('hr_08');
    await checkRevision();
    // Click the rendered map feature, never an injected onSelect callback.
    const {x, y} = await visible('c8_8500');
    if (phone) await page.touchscreen.tap(x, y);
    else await page.mouse.click(x, y);
    const row = by('.event-row[data-record="hr_08"]');
    await row.waitFor();
    assert.equal(await detail.getAttribute('data-record'), null);
    assert.match(await by('.detail-title-row h2').innerText(), /八号营|8500/);
    await activate(row);
    await checkRevision();
    await button('人物档案');
    await activate(by('[data-person="wang_fuzhou"]'));
    await activate(row);
    await checkRevision();
    await button('草稿预览 · 看原稿');
    await selected('hr_08');
    assert.equal(await by('.detail-title-row h2').innerText(), oldTitle);
    await people(party);
    await evidence([/18:00/, earlier], [/约21:00/, later]);
    assert.equal(await by('.source-block .body-copy').innerText(), oldSummary);
    console.log('PASS all-layer edit, 24 records intact, same reloaded revision via timeline, map click and person, original unchanged');

    // A deletion in this disposable draft must never redirect an edit of
    // the original record to the first surviving row in the same layer.
    await button('编辑事件');
    assert.equal(await by('.ed-compact').inputValue(), 'hr_08');
    page.once('dialog', dialog => dialog.accept());
    await button('删除');
    await page.getByText('已保存到本地项目', {exact: true}).waitFor();
    await button('返回地图');
    await button('草稿预览 · 看原稿');
    await time('hr_08');
    await selected('hr_08');
    assert.equal(await by('.detail-title-row h2').innerText(), oldTitle);
    assert.ok(await page.getByRole('button', {name: '草稿中已删除'}).isDisabled());
    assert.equal(await by('.editor-page').count(), 0);
    await button('人物档案');
    await button('返回完整路线');
    assert.equal((await active()).length, 22);
    assert.equal(await by('.tl-person').count(), 0);
    console.log('PASS deleted draft cannot redirect editing, full journey restores all people');
  }

  try {
    await page.goto(url);
    await setView();
    for (const kind of ['sat', 'dem']) {
      assert.ok([...assets].some(url => url.startsWith('/tiles/' + kind + '/')), 'Missing ' + kind);
    }
    if (first) await checkTerrain(page);
    const original = await scene();
    assert.deepEqual(original.nodes, ['summit_everest']);
    assert.equal(original.legs.length + original.zones, 0);
    if (full) {
      await time('day_0518');
      await selected('day_0518');
      assert.match(await by('.detail-section').innerText(), /8:30.*报告.*非到达时刻/);
      await phase('全程');
      const all = await active();
      assert.equal(new Set(all).size, 22);
      assert.equal(all.length, 22);
      assert.ok(!all.includes('day_0524') && !all.includes('day_0525'));
    }

    await phase('冲顶与下撤');
    if (full) {
      await start.press('ArrowRight');
      await start.press('ArrowRight');
      const dates = await handles();
      const twoDays = ['hr_02', 'hr_03', 'hr_04', 'hr_05', 'hr_06', 'hr_07', 'hr_08'];
      assert.ok(Number(dates[0]) > 0 && Number(dates[1]) > Number(dates[0]));
      assert.deepEqual(await active(), twoDays);
      await time('hr_02');
      await selected('hr_02');
      await evidence([/09:30/, ['郭60', '史61', '人日0602']], [/09:00/, ['李王04']]);
      await people([...party, 'xu_jing']);
      await next('hr_03');
      await people(party);
      await profile('liu_lianman', ['hr_02', 'hr_03', 'hr_04', 'hr_07', 'hr_08']);
      assert.deepEqual(await handles(), dates);
      assert.deepEqual((await scene()).nodes, []);
      await capture('liu');
      await legacy();
      const liu = await scene();
      assert.ok(liu.nodes.includes('second_step') && !liu.nodes.includes('summit_everest'));
      assert.ok(liu.legs.some(leg => leg.from === 'c8_8500' && leg.to === 'second_step'));
      assert.ok(liu.legs.every(leg => Math.max(leg.start, leg.end) <= dem.anchorIndices.second_step));
      await activate(by('.event-row[data-record="hr_04"]'));
      await selected('hr_04');
      assert.match(await detail.innerText(), /05-24 ~19:00/);
      await unlocated(liu.center);
      await next('hr_07');
      assert.match(await detail.innerText(), /05-25 天亮后/);
      await unlocated(liu.center);
      await people(party);
      await button('人物档案');
      await button('人物目录');
      await profile('wang_fuzhou', twoDays);
      assert.deepEqual(await handles(), dates);
      assert.ok((await scene()).nodes.includes('summit_everest'));
      await activate(by('.event-row[data-record="hr_05"]'));
      await selected('hr_05');
      await people(summit);
      await next('hr_06');
      console.log('PASS May 24–25, departure sources, second step, Liu waiting → reunion, Wang night climb');
    } else {
      await time('hr_06');
      await selected('hr_06');
    }
    assert.match(await detail.innerText(), /04:20.*04:35（回推）/);
    assert.match(await detail.innerText(), /8882/);
    if (full) await people(summit);
    await visible('summit_everest');
    await capture('summit');
    const top = await scene();
    await next('hr_07');
    assert.match(await detail.innerText(), /会合刘连满/);
    await unlocated(top.center);
    await capture('reunion');
    if (!full) await legacy();
    await next('hr_08');
    await evidence([/18:00/, earlier], [/约21:00/, later]);
    await visible('c8_8500');
    await capture('return');
    const camp = await scene();
    const point = key => {
      const {lon, lat} = dem.points[dem.anchorIndices[key]];
      return [lon, lat];
    };
    assert.equal(camp.legs.length, 1);
    assert.equal(camp.legs[0].stage, 'descent');
    assert.deepEqual(camp.legs[0].first, point('second_step'));
    assert.deepEqual(camp.legs[0].last, point('c8_8500'));
    if (full) {
      await button('会合与下撤', by('.timeline-stage-strip'));
      await button('分段时间');
      assert.deepEqual(await active(), ['hr_06', 'hr_07', 'hr_08']);
      const range = await handles();
      await activate(by('#timeline-toggle'));
      assert.equal(await by('#timeline-toggle').getAttribute('aria-expanded'), 'false');
      await activate(by('#timeline-toggle'));
      assert.deepEqual(await handles(), range);
      assert.ok((await scene()).legs.some(leg => leg.from === 'second_step' && leg.to === 'c8_8500'));
    }
    console.log('PASS return direction, 18:00 郭60/史61, ~21:00 屈00/李王04/北凌19');

    await button('地图与图层');
    for (const [name, mode] of [['试配图', 'tps'], ['线性配准图', 'linear'], ['关闭', 'off']]) {
      await button(name, by('.map-drawer-card'));
      if (mode === 'tps') await by('.opacity-row input').press('Home');
      await settled();
      const layers = await page.evaluate(() => ['tps', 'linear'].map(key => {
        const id = 'rgs-' + key + '-layer';
        return {visible: window.caseMap.getLayoutProperty(id, 'visibility') === 'visible',
          opacity: window.caseMap.getPaintProperty(id, 'raster-opacity')};
      }));
      assert.deepEqual(layers.map(l => l.visible), [mode === 'tps', mode === 'linear']);
      if (mode !== 'off') {
        assert.equal(layers.find(l => l.visible).opacity, 0.15);
        assert.ok([...assets].some(path => path.startsWith('/maps/rgs1922-' + mode + '-tiles/')));
      }
    }
    await button('地图与图层');
    await reset();
    await phase('逐日行程');
    await time('day_0519');
    await selected('day_0519');
    assert.match(await detail.innerText(), /7400/);
    await visible('camp_7400');
    if (full) {
      // Chromium includes stroke overhang in an SVG line's bounding box.
      // Check the grip's actual hit area before starting a real pointer drag.
      const grip = await start.boundingBox();
      const end = await finish.boundingBox();
      const x = grip.x + grip.width / 2, y = grip.y + grip.height / 3;
      assert.ok(await start.evaluate((el, [x, y]) => el.contains(document.elementFromPoint(x, y)), [x, y]));
      const target = x + (end.x - grip.x) / 2;
      if (phone) {
        const cdp = await page.context().newCDPSession(page);
        const touch = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', {type, touchPoints});
        await touch('touchStart', [{x, y}]);
        // Slow the finger before release. A single 156px jump in one frame
        // can be treated as a fling, consuming the next tap to stop it.
        for (let i = 1; i <= 8; i++) {
          await touch('touchMove', [{x: target - (target - x) * (1 - i / 8) ** 2, y}]);
          await page.evaluate(() => new Promise(requestAnimationFrame));
        }
        await touch('touchEnd', []);
        await cdp.detach();
      } else {
        await page.mouse.move(x, y);
        await page.mouse.down();
        await page.mouse.move(target, y, {steps: 4});
        await page.mouse.up();
      }
      assert.equal(await tick('day_0519').getAttribute('aria-disabled'), 'true');
      assert.ok(!(await scene()).nodes.includes('camp_7400'));
      for (const id of ['day_0529', 'day_0520']) {
        await reset();
        await page.waitForFunction(() => document.querySelectorAll('.tl-node[aria-disabled=false]').length === 12);
        const days = await active();
        assert.equal(days.length, 12);
        const i = days.indexOf(id);
        assert.ok(i >= 0);
        if (i < days.length / 2) {
          for (let j = 0; j <= i; j++) await start.press('ArrowRight');
          await finish.press('Home');
        } else {
          for (let j = days.length - 1; j >= i; j--) await finish.press('ArrowLeft');
          await start.press('End');
        }
        assert.deepEqual(await active(), [id]);
        assert.deepEqual(await ids('.event-row', 'record'), [id]);
        await time(id);
        await selected(id);
        assert.match(await detail.innerText(), /史料缺项/);
        assert.doesNotMatch(await detail.innerText(), /记载海拔/);
        assert.equal(await by('.place-summary, .info-trigger').count(), 0);
        assert.equal(await by('[data-segment*="' + id + '"]').count(), 0);
        assert.match(await by('.map-note').innerText(), /不绘行踪/);
        const gap = await scene();
        assert.equal(gap.nodes.length + gap.zones + gap.legs.length, 0);
      }
      await button('编辑事件');
      assert.equal(await by('.ed-compact').inputValue(), 'day_0520');
      assert.equal(await by('.editor-node-row').count(), 12);
      assert.ok(await by('.form-field input[type=number]').isDisabled());
      assert.ok(await page.getByLabel('关联地点').isDisabled());
      assert.equal(await by('.ed-people input').count(), 0);
      console.log('PASS drag, reset, May 20/29 gaps, missing-day editor safeguards');
      await checkDraft();
    }
    assert.deepEqual(errors, []);
    console.log('PASS both historical layers, opacity,', assets.size, 'distinct local images, no browser errors');
  } catch (error) {
    if (errors.length) console.error('Browser errors', errors);
    throw error;
  }
}

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ['--enable-unsafe-swiftshader', '--disable-dev-shm-usage'],
});
try {
  const sizes = flags.desktop ? [false] : flags.phone ? [true] : [false, true];
  for (const [i, phone] of sizes.entries()) {
    const viewport = phone ? {width: 390, height: 844} : {width: 1366, height: 820};
    console.log('Chromium', browser.version(), viewport, planar ? '2D' : '3D', full ? 'journey' : 'map-only');
    const root = mkdtempSync(join(tmpdir(), 'everest-journey-'));
    let server;
    try {
      instrumentCopy(root);
      server = createCaseServer(root);
      server.listen(0, '127.0.0.1');
      await once(server, 'listening');
      const page = await browser.newPage({viewport, locale: 'zh-CN', reducedMotion: 'reduce', hasTouch: phone, isMobile: phone});
      await checkPage(page, 'http://127.0.0.1:' + server.address().port, phone, i === 0);
      await page.close();
    } finally {
      server?.close();
      rmSync(root, {recursive: true, force: true});
    }
  }
} finally {
  await browser.close();
}
