import { expect, test } from '@playwright/test';

test('主仓开发页打开研究视图、搜索、时间栏和地图，无页面异常或控制台错误', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.stack ?? error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });

  // 只替代外部底图瓦片。页面、地图引擎和基线数据均来自本次启动的主仓。
  const tile = /^https:\/\/server\.arcgisonline\.com\/ArcGIS\/rest\/services\/Canvas\/World_Light_Gray_(Base|Reference)\/MapServer\/tile\//;
  await page.route(tile, (route) => route.fulfill({
    contentType: 'image/png',
    body: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=', 'base64'),
  }));
  const [baseline, worker, firstTile] = await Promise.all([
    page.waitForResponse('**/__dev/baseline.json'),
    page.waitForResponse(/\/maplibre-gl-worker(?:-dev)?\.mjs(?:\?|$)/),
    page.waitForResponse(tile),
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
