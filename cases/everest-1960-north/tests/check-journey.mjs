// Optional browser check. Uses the workspace's Playwright and this case's own Vite.
// The map handle is injected into the test page only. No map or tile is mocked.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';

const { points } = JSON.parse(await readFile(new URL('../src/data/corridor-dem.json', import.meta.url)));
const phone = process.argv.includes('--phone');
const viewport = phone ? { width: 390, height: 844 } : { width: 1366, height: 820 };
const server = await createServer({ server: { port: 0, strictPort: false, watch: null } });
let browser;
try {
  await server.listen();
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
    args: ['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'],
  });
  const page = await browser.newPage({ viewport });
  page.setDefaultTimeout(60_000);
  const failures = [];
  const assets = new Set();
  page.on('pageerror', error => failures.push(error.message));
  page.on('console', message => {
    if (message.type() === 'error') failures.push(message.text().slice(0, 180));
  });
  page.on('response', response => {
    const path = new URL(response.url()).pathname;
    if (response.status() >= 400) failures.push(path);
    if (!/^\/(tiles|maps|media)\//.test(path)) return;
    assets.add(path);
    if (!response.headers()['content-type']?.startsWith('image/')) failures.push('Invalid image ' + path);
  });
  await page.route('**/src/components/EverestMap.tsx*', async route => {
    const response = await route.fetch();
    const src = await response.text();
    await route.fulfill({ response, body: src.replace('mapRef.current = map;', 'mapRef.current = map; window.caseMap = map;') });
  });
  await page.goto(server.resolvedUrls.local[0], { waitUntil: 'domcontentloaded' });
  const waitMap = () => page.waitForFunction(() => window.caseMap?.loaded() && !window.caseMap.isMoving());
  const click = selector => page.locator(selector).first().click();
  const label = name => page.getByText(name, { exact: true }).first().click();
  const body = () => page.locator('.sidebar-body').innerText();
  const scope = value => page.locator('.timeline-scope').selectOption(value);
  const time = id => click('[data-event="' + id + '"] circle');
  const record = id => click('[data-record="' + id + '"]');
  const profile = id => click('[data-person="' + id + '"]');
  const raw = () => page.evaluate(async () => {
    const m = window.caseMap;
    const nodes = (await m.getSource('nodes').getData()).features.map(f => f.properties.id);
    const legs = (await m.getSource('corridor_active').getData()).features.map(f => f.properties.from + '>' + f.properties.to);
    return { nodes, legs, center: m.getCenter().toArray() };
  });
  const checkVisible = async () => {
    await waitMap();
    const visible = await page.evaluate(async () => {
      const m = window.caseMap;
      const selected = (await m.getSource('nodes').getData()).features.find(f => f.properties.selected);
      if (!selected) return false;
      const { x, y } = m.project(selected.geometry.coordinates);
      const panel = document.querySelector('.context-sidebar').getBoundingClientRect();
      return x > 12 && x < m.getContainer().clientWidth - 12 && y > 52 && y < m.getContainer().clientHeight - 16 &&
        (x > panel.right + 8 || y < panel.top - 8);
    });
    assert.ok(visible, 'Selected marker should be inside the uncovered map');
  };
  await waitMap();
  const samples = await page.evaluate(async points => {
    const tiles = new Map();
    const mismatches = [];
    for (const { lon, lat, demElevM } of points) {
      const x = (lon + 180) / 360 * 4096;
      const y = (1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) / 2 * 4096;
      const key = '/tiles/dem/12/' + Math.floor(x) + '/' + Math.floor(y) + '.png';
      if (!tiles.has(key)) {
        const tile = await createImageBitmap(await (await fetch(key)).blob());
        const ctx = new OffscreenCanvas(tile.width, tile.height).getContext('2d', { willReadFrequently: true });
        ctx.drawImage(tile, 0, 0);
        tile.close();
        tiles.set(key, ctx);
      }
      const ctx = tiles.get(key);
      const [r, g, b] = ctx.getImageData(Math.floor((x % 1) * 256), Math.floor((y % 1) * 256), 1, 1).data;
      const value = r * 256 + g - 32768 + b / 256;
      if (Math.abs(demElevM - value) > 0.01) mismatches.push([lon, lat, demElevM, value]);
    }
    return { count: points.length, tiles: tiles.size, mismatches };
  }, points);
  assert.deepEqual(samples, { count: 172, tiles: 6, mismatches: [] });
  console.log('DEM', samples.count, 'points');
  await scope('hourly');
  await label('人物');
  await profile('liu_lianman');
  await waitMap();
  assert.equal(await page.locator('[data-record="hr_06"]').count(), 0);
  const liu = await raw();
  assert.ok(!liu.nodes.includes('summit_everest') && !liu.nodes.includes('liu_niche_8700'));
  assert.deepEqual(liu.legs, ['c8_8500>second_step']);
  await record('hr_04');
  assert.match(await body(), /05-24 ~19:00/);
  assert.match(await body(), /没有确切坐标/);
  await label('下一条');
  assert.match(await body(), /05-25 天亮后/);
  assert.match(await body(), /会合刘连满/);
  assert.deepEqual((await raw()).center, liu.center);
  console.log('Liu', liu.legs);
  await label('人物档案');
  await label('人物目录');
  await profile('wang_fuzhou');
  await record('hr_06');
  assert.match(await body(), /04:20.*04:35（回推）/);
  await checkVisible();
  const wang = await raw();
  assert.ok(wang.nodes.includes('summit_everest'));
  assert.ok(wang.legs.includes('summit_everest>c8_8500'));
  await label('下一条');
  assert.match(await body(), /天亮后/);
  await label('下一条');
  await label('考据');
  assert.match(await body(), /18:00/);
  assert.match(await body(), /21:00/);
  assert.equal(await page.locator('.ref-list a').count(), 5);
  await checkVisible();
  console.log('Wang', wang.legs);
  await label('下撤会合');
  await label('非线性时间');
  assert.deepEqual((await raw()).legs, ['summit_everest>c8_8500']);
  await click('.drawer-toggle-btn');
  for (const [text, source] of [['薄板样条纠偏', 'tps'], ['线性对照', 'linear']]) {
    await label(text);
    await page.waitForFunction(id => window.caseMap.getLayoutProperty('rgs-' + id + '-layer', 'visibility') === 'visible', source);
    await waitMap();
    assert.ok([...assets].some(url => url.includes('rgs1922-' + source + '-tiles')));
  }
  await label('关闭');
  await click('.drawer-toggle-btn');
  await click('[title="重置全段时间轴"]');
  await scope('daily');
  await time('day_0520');
  assert.match(await body(), /未关联地点/);
  assert.equal(await page.locator('.detail-tab').count(), 0);
  await time('day_0519');
  assert.match(await body(), /7400m/);
  await checkVisible();
  const handle = await page.locator('.tl-handle').first().boundingBox();
  const end = await page.locator('.tl-handle').last().boundingBox();
  const gripX = handle.x + handle.width / 2;
  const gripY = handle.y + handle.height * 0.3;
  await page.mouse.move(gripX, gripY);
  await page.mouse.down();
  await page.mouse.move(gripX + (end.x - handle.x) * 0.55, gripY, { steps: 4 });
  await page.mouse.up();
  await page.waitForFunction(() => document.querySelector('[data-event="day_0519"]').getAttribute('aria-disabled') === 'true');
  assert.ok(!(await raw()).nodes.includes('camp_7400'));
  await label('编辑折线');
  assert.equal(await page.locator('.editor-node-row').count(), 12);
  await page.locator('.editor-node-row').filter({ hasText: '1960-05-20' }).click();
  assert.ok(await page.locator('.form-field input[type=number]').first().isDisabled());
  assert.deepEqual(failures, []);
  console.log('C01.Q09 passed', viewport, assets.size, 'distinct image URLs');
} finally {
  await browser?.close();
  await server.close();
}
