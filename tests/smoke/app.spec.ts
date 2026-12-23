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

test('拆分工作台切换页签保留三类草稿并复验地点保存与清理流程', async ({ page }) => {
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
  await expect(page.getByText('布哈拉', { exact: true })).toBeVisible();

  // 1. Fill Place tab draft + inline edit draft
  const draftPlaceName = `草稿保留地点_${Date.now()}`;
  const placeNameInput = page.getByPlaceholder('地名，如：赫拉特、希瓦');
  const placeEnInput = page.getByPlaceholder('外文名（可选，如 Herat）');
  const placeAliasesInput = page.getByPlaceholder('历史别名（逗号分隔）');
  const placeCoordsInput = page.getByPlaceholder('经度, 纬度（可选，或点击左侧地图拾取）');
  await placeNameInput.fill(draftPlaceName);
  await placeEnInput.fill('DraftHerat');
  await placeAliasesInput.fill('哈烈, Heri');
  await placeCoordsInput.fill('62.2, 34.35');

  const bukharaCard = page.locator('[data-place-card="布哈拉"]');
  await bukharaCard.getByRole('button', { name: '改坐标' }).click();
  await bukharaCard.getByPlaceholder('考证备注（可选）').fill('未保存行内编辑备注');

  // 2. Switch to Routes tab and fill route draft + 2 stops
  await page.getByRole('button', { name: /^路线 \(/ }).click();
  await page.getByRole('button', { name: /奥伦堡/ }).click();
  await page.getByRole('button', { name: /布哈拉/ }).click();
  await expect(page.getByRole('button', { name: /2 站已定位 · 自动连线/ })).toBeVisible();

  const stopRawCoordsInputs = page.getByPlaceholder('史料原坐标（可选，如 64.4167, 39.7667）');
  const stopDateInputs = page.getByPlaceholder('到访日期（可选，留空可连线）');
  await stopRawCoordsInputs.nth(1).fill('64.4167, 39.7667');
  await stopDateInputs.nth(1).fill('1820-12');

  const routeNameInput = page.getByPlaceholder('路线名称，如：1820 梅延多夫使团赴布哈拉');
  const startYearInput = page.getByPlaceholder('起始年（可选，如 1820）');
  const endYearInput = page.getByPlaceholder('结束年（可选，如 1821）');
  const connInput = page.getByPlaceholder('简要脉络说明（可选）');
  const draftRouteName = `草稿保留路线_${Date.now()}`;
  await routeNameInput.fill(draftRouteName);
  await startYearInput.fill('1820');
  await endYearInput.fill('1821');
  await connInput.fill('跨页签路线草稿说明');

  // 3. Switch to Citations tab and fill source + citation draft
  await page.getByRole('button', { name: /^书目出处 \(/ }).click();
  const draftSourceTitle = `草稿保留书目_${Date.now()}`;
  const sourceTitleInput = page.getByPlaceholder('书名或档案卷宗名');
  const sourceAuthorInput = page.getByPlaceholder('作者（可选）');
  const sourceYearInput = page.getByPlaceholder('年份');
  const citLocatorInput = page.getByPlaceholder('页码/卷次，如 p. 112');
  const citQuoteInput = page.getByPlaceholder('原文摘句或说明（可选）');
  await sourceTitleInput.fill(draftSourceTitle);
  await sourceAuthorInput.fill('Meyendorff');
  await sourceYearInput.fill('1826');
  await citLocatorInput.fill('p. 88');
  await citQuoteInput.fill('未保存引文摘录');

  // 4. Switch back across all 3 tabs and assert drafts are preserved
  await page.getByRole('button', { name: /^地点库 \(/ }).click();
  await expect(placeNameInput).toHaveValue(draftPlaceName);
  await expect(placeEnInput).toHaveValue('DraftHerat');
  await expect(placeAliasesInput).toHaveValue('哈烈, Heri');
  await expect(placeCoordsInput).toHaveValue('62.2, 34.35');
  await expect(bukharaCard.getByPlaceholder('考证备注（可选）')).toHaveValue('未保存行内编辑备注');
  await bukharaCard.getByRole('button', { name: '取消' }).click();

  await page.getByRole('button', { name: /^路线 \(/ }).click();
  await expect(routeNameInput).toHaveValue(draftRouteName);
  await expect(startYearInput).toHaveValue('1820');
  await expect(endYearInput).toHaveValue('1821');
  await expect(connInput).toHaveValue('跨页签路线草稿说明');
  await expect(stopRawCoordsInputs.nth(1)).toHaveValue('64.4167, 39.7667');
  await expect(stopDateInputs.nth(1)).toHaveValue('1820-12');

  await page.getByRole('button', { name: /^书目出处 \(/ }).click();
  await expect(sourceTitleInput).toHaveValue(draftSourceTitle);
  await expect(sourceAuthorInput).toHaveValue('Meyendorff');
  await expect(sourceYearInput).toHaveValue('1826');
  await expect(citLocatorInput).toHaveValue('p. 88');
  await expect(citQuoteInput).toHaveValue('未保存引文摘录');

  // 5. Exercise all 3 tabs' actual save paths, reload readback, then clean up
  await page.getByRole('button', { name: /^地点库 \(/ }).click();
  await page.getByRole('button', { name: '存入地点库' }).click();
  await expect(page.getByText(`已保存地点「${draftPlaceName}」，可随时被路线复用。`)).toBeVisible();

  await page.getByRole('button', { name: /^路线 \(/ }).click();
  await page.getByRole('button', { name: /保存路线到库/ }).click();
  await expect(page.getByText(`已保存路线《${draftRouteName}》到本机数据库，并按 2 站自动连线。`)).toBeVisible();

  await page.getByRole('button', { name: /^书目出处 \(/ }).click();
  await page.getByRole('button', { name: '收录' }).click();
  await expect(page.getByText(`已收录书目《${draftSourceTitle}》。`)).toBeVisible();

  const citationsSection = page.locator('section').filter({ hasText: '2. 按具体对象或途经站挂接出处与页码' });
  const selects = citationsSection.locator('select');
  await selects.nth(0).selectOption('route');
  const routeOption = selects.nth(2).locator('option', { hasText: draftRouteName });
  const routeUid = await routeOption.getAttribute('value');
  if (!routeUid) throw new Error('未能找到已保存路线的选项');
  await selects.nth(2).selectOption(routeUid);
  await page.getByRole('button', { name: '挂接出处' }).click();
  await expect(page.getByText('已挂接出处到目标记录。')).toBeVisible();

  // Reload and verify all saved records persist across tabs
  await page.reload();
  await page.getByRole('button', { name: '录入与关联工作台' }).click();
  const savedCard = page.locator('[data-place-card]').filter({ hasText: draftPlaceName });
  await expect(savedCard).toBeVisible();

  await page.getByRole('button', { name: /^路线 \(/ }).click();
  const savedRouteCard = page.locator(`[data-route-card="${draftRouteName}"]`);
  await expect(savedRouteCard).toBeVisible();

  await page.getByRole('button', { name: /^书目出处 \(/ }).click();
  await expect(page.getByText(`《${draftSourceTitle}》 · p. 88`)).toBeVisible();
  await expect(page.getByText('「未保存引文摘录」')).toBeVisible();

  // Clean up citation, created source, route, and place
  const snapshotRes = await page.request.get('/api/projects/great-game/snapshot');
  expect(snapshotRes.ok()).toBe(true);
  const snapshot = (await snapshotRes.json()) as {
    sources: Array<{ sourceId: string; title: string }>;
  };
  const createdSource = snapshot.sources.find((s) => s.title === draftSourceTitle);

  await page.getByRole('button', { name: `删除出处 ${draftSourceTitle}` }).click();
  await expect(page.getByText(`《${draftSourceTitle}》 · p. 88`)).toHaveCount(0);

  if (createdSource) {
    const delSourceRes = await page.request.delete(
      `/api/projects/great-game/sources/${encodeURIComponent(createdSource.sourceId)}`,
    );
    expect(delSourceRes.ok()).toBe(true);
  }

  await page.getByRole('button', { name: /^路线 \(/ }).click();
  await savedRouteCard.getByRole('button', { name: '删除' }).click();
  await expect(page.getByText(`已删除路线《${draftRouteName}》。`)).toBeVisible();

  await page.getByRole('button', { name: /^地点库 \(/ }).click();
  await savedCard.getByRole('button', { name: '删除' }).click();
  await expect(page.getByText(`已移出未被引用的地点「${draftPlaceName}」。`)).toBeVisible();

  expect(errors).toEqual([]);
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
