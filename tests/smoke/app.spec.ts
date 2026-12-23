import { expect, test } from '@playwright/test';

const TILE_PATTERN =
  /^https:\/\/server\.arcgisonline\.com\/ArcGIS\/rest\/services\/Canvas\/World_Light_Gray_(Base|Reference)\/MapServer\/tile\//;
const BLANK_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
  'base64',
);

test('主仓开发页打开研究视图、搜索、时间栏和地图，无页面异常或控制台错误', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.stack ?? error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });

  // 只替代外部底图瓦片。页面、地图引擎和基线数据均来自本次启动的主仓。
  await page.route(TILE_PATTERN, (route) =>
    route.fulfill({ contentType: 'image/png', body: BLANK_PNG }),
  );
  const [baseline, worker, firstTile] = await Promise.all([
    page.waitForResponse('**/__dev/baseline.json'),
    page.waitForResponse(/\/maplibre-gl-worker(?:-dev)?\.mjs(?:\?|$)/),
    page.waitForResponse(TILE_PATTERN),
    page.goto('/'),
  ]);
  expect(baseline.ok()).toBe(true);
  expect(worker.ok()).toBe(true);
  expect(firstTile.ok()).toBe(true);
  await expect(page.getByRole('button', { name: '研究视图' })).toBeVisible();
  await expect(page.getByPlaceholder('检索路线', { exact: false })).toBeVisible();
  await expect(page.locator('footer')).toContainText('可绘折线');
  await expect(page.locator('canvas.maplibregl-canvas')).toBeVisible();
  expect(errors).toEqual([]);
});

test('录入与关联工作台可持久化新建无坐标地点、刷新后保留并清理', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.stack ?? error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });

  await page.route(TILE_PATTERN, (route) =>
    route.fulfill({ contentType: 'image/png', body: BLANK_PNG }),
  );

  await page.goto('/');
  await page.getByRole('button', { name: '录入与关联工作台' }).click();
  await expect(page.getByText('史料录入与关联工作台')).toBeVisible();
  await expect(page.getByText('布哈拉', { exact: true })).toBeVisible();

  const tempPlaceName = `冒烟测试地点_${Date.now()}`;
  await page.getByPlaceholder('地名，如：赫拉特、希瓦').fill(tempPlaceName);
  await page.getByRole('button', { name: '存入地点库' }).click();
  await expect(page.getByText(`已暂存地点「${tempPlaceName}」`)).toBeVisible();

  // Reload to prove true local D1 SQLite persistence
  await page.reload();
  await page.getByRole('button', { name: '录入与关联工作台' }).click();
  await expect(page.getByText(tempPlaceName, { exact: true })).toBeVisible();

  // Clean up test place so local DB stays tidy
  const card = page.locator(`[data-place-card="${tempPlaceName}"]`);
  await card.getByRole('button', { name: '删除' }).click();
  await expect(page.getByText(`已移出未被引用的地点「${tempPlaceName}」`)).toBeVisible();

  expect(errors).toEqual([]);
});

test('三处坐标输入拒绝缺项，新建地点保存后刷新一次', async ({ page }) => {
  await page.route(TILE_PATTERN, route =>
    route.fulfill({ contentType: 'image/png', body: BLANK_PNG }),
  );
  await page.goto('/');
  await page.getByRole('button', { name: '录入与关联工作台' }).click();
  await expect(page.getByText('布哈拉', { exact: true })).toBeVisible();
  let snapshots = 0;
  const writes: string[] = [];
  page.on('request', request => {
    const path = new URL(request.url()).pathname;
    if (!path.startsWith('/api/projects/')) return;
    if (path.endsWith('/snapshot')) snapshots++;
    if (request.method() === 'POST' || request.method() === 'PATCH') writes.push(request.method());
  });

  const name = `坐标回归测试_${Date.now()}`;
  await page.getByPlaceholder('地名，如：赫拉特、希瓦').fill(name);
  const coords = page.getByPlaceholder('经度, 纬度（可选，或点击左侧地图拾取）');
  const save = page.getByRole('button', { name: '存入地点库' });
  const error = '请输入完整且有效的经纬度，例如 64.42, 39.77';
  for (const invalid of [',45', '60,', ',', '60,,45', '0,91']) {
    await coords.fill(invalid);
    await save.click();
    await expect(page.getByText(error, { exact: true })).toBeVisible();
  }
  expect(writes).toEqual([]);
  expect(snapshots).toBe(0);

  await page.locator('.maplibregl-canvas').click({ position: { x: 100, y: 180 } });
  await expect(coords).toHaveValue(/^-?\d[\d.]*, -?\d[\d.]*$/);
  await coords.fill('60,');
  await save.click();
  await expect(page.getByText(error, { exact: true })).toBeVisible();
  expect(writes).toEqual([]);

  await coords.fill('0，45');
  await save.click();
  const card = page.locator('[data-place-card]').filter({ hasText: name });
  await expect(card).toContainText('坐标：0, 45');
  expect(snapshots).toBe(1);
  expect(writes).toEqual(['POST']);

  await card.getByRole('button', { name: '改坐标' }).click();
  const edit = card.getByPlaceholder('经度, 纬度（留空则标为待补坐标）');
  await edit.fill('60,');
  await card.getByRole('button', { name: '保存修改' }).click();
  await expect(page.getByText(error, { exact: true })).toBeVisible();
  await expect(card).toContainText('坐标：0, 45');
  expect(writes).toEqual(['POST']);
  await edit.fill('60 0');
  await card.getByRole('button', { name: '保存修改' }).click();
  await expect(card).toContainText('坐标：60, 0');

  await card.getByRole('button', { name: /加为途经站/ }).click();
  await page.getByPlaceholder('路线名称，如：1820 梅延多夫使团赴布哈拉').fill('坐标回归路线');
  await page.getByPlaceholder('史料原坐标（可选，如 64.4167, 39.7667）').fill(',');
  await page.getByRole('button', { name: /保存路线到库/ }).click();
  await expect(page.getByText(`第 1 站。${error}`, { exact: true })).toBeVisible();
  expect(writes).toEqual(['POST', 'PATCH']);
  await page.getByRole('button', { name: /地点库 \(/ }).click();
  await card.getByRole('button', { name: '删除' }).click();
  await expect(card).toHaveCount(0);
});

test('新建已保存但快照刷新失败时显示对应状态', async ({ page }) => {
  await page.route(TILE_PATTERN, route =>
    route.fulfill({ contentType: 'image/png', body: BLANK_PNG }),
  );
  await page.goto('/');
  await page.getByRole('button', { name: '录入与关联工作台' }).click();
  await expect(page.getByText('布哈拉', { exact: true })).toBeVisible();

  await page.route('**/api/projects/great-game/snapshot', route => route.fulfill({ status: 503 }));
  const name = `刷新失败回归_${Date.now()}`;
  const input = page.getByPlaceholder('地名，如：赫拉特、希瓦');
  await input.fill(name);
  await page.getByRole('button', { name: '存入地点库' }).click();
  await expect(page.getByText(`已保存地点「${name}」，列表刷新失败。请重新加载页面查看。`)).toBeVisible();
  await expect(input).toHaveValue('');

  await page.unroute('**/api/projects/great-game/snapshot');
  await page.reload();
  await page.getByRole('button', { name: '录入与关联工作台' }).click();
  const card = page.locator('[data-place-card]').filter({ hasText: name });
  await expect(card).toBeVisible();
  await card.getByRole('button', { name: '删除' }).click();
  await expect(card).toHaveCount(0);
});
