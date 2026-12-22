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
