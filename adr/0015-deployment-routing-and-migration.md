# ADR-0015：部署发布、路由隔离与分阶段迁移

- 日期：2026-12-16
- 状态：Accepted（由 Codex 受用户授权代为确认；实际线上部署、账号开通、域名切换及收费/绑卡均未授权）
- 范围：Q12，代码主仓、托管方向、过渡域名、基线与重构分阶段交付及历史路径路由隔离规则

## 背景

依据 [README.md](../README.md) 既有上线原则，作者的 GitHub 仓库为代码主仓，新的托管与反馈基础设施拟建立在作者最终掌控的 Cloudflare 环境中，`606935.xyz` 子域名仅作过渡发布地址，历史分期路径须保持可访问。同时依据 ADR-0013，已下线或不存在的公开数据快照直链必须返回 `404/410` 而不可静默返回首页。本地开发脚本 [scripts/serve.mjs](../scripts/serve.mjs)（L82–L96）当前将所有缺失路径回退至 `site/index.html`，正式托管不可直接照搬全局通配回退。

## 候选方案

- 将所有未知路径全局重写回 `index.html`（沿用简化 SPA 通配回退）。
- 一步到位直接以未完成验收的新版替换线上基线。
- **延续 README 主仓与分阶段交付原则、建立严格命名空间与历史页面白名单路由，禁止将不存在或已撤回数据文件改回首页 200 响应（采纳）**。

详见 [D03 Q12–Q14 记录](../discovery/topics/spatiotemporal-interaction.md#q12q14-部署网页优先与原版保留边界确认2026-12-16codex-受托确认)。

## 决策

1. **遵循 README 主仓、托管方向与过渡域名策略**：
   - 作者 GitHub 仓库为代码主仓；托管与反馈运行环境延续作者最终掌控的 Cloudflare 方向（具体服务开通、付费、绑卡、账号及 DNS 切换均须另行明确授权）。
   - `606935.xyz` 子域名仅作过渡发布地址，保持向作者正式域名平滑迁移的能力。
   - 私有研究草稿、原始快照、本地留言与凭据严禁提交至公开仓库或进入公开构建产物。
2. **基线交付与重构交付严格分开**：
   - **基线交付（阶段 A）**：保持 `site/index.html` 复刻内容原状，仅在完成页面、历史分期路径、筛选及新反馈接口验证并获单独授权后独立发布。
   - **重构交付（阶段 B）**：基于 React + MapLibre 等新架构，通过全部 Specs 与 Q15 验收并获单独授权后切换发布；两阶段互不阻塞、可独立回退。
3. **历史页面路径兼容与数据/资产路径的严格隔离（禁止全局通配回退）**：
   - **显式历史页面路径白名单**：仅对根路径 `/`、原版实查的 6 条历史分期路径（`/map_data_period0/period0_map` 至 `/map_data_period5/period5_map`，见 [site/index.html#L235](../site/index.html#L235) 与 [scripts/verify.mjs#L31](../scripts/verify.mjs#L31)）及后续正式声明的前端视图路由（且不带静态文件扩展名）执行 SPA 回退至 `index.html`。
   - **数据、静态资产与 API 命名空间严格禁回退**：对公开数据快照路径（如 `/releases/*`、`/data/*`）、构建静态资产路径（如 `/assets/*` 及带 `.json`/`.geojson`/`.pmtiles`/`.js`/`.css`/`.png`/`.webp` 等扩展名的路径）以及后端接口路径（如 `/api/*`、`/rest/*`），**绝不得重写为 `index.html` 返回 `200 OK`**；文件不存在或版本已下线/撤回时，必须直接返回 `404 Not Found` 或 `410 Gone`（且 `Content-Type` 不得为 `text/html`）。
   - **路由与缓存验收要求**：在本地预检与部署后烟测中强制校验三类路径断言——(a) 合法历史页面路径返回 `200 text/html`；(b) 不存在及已撤回的 `/releases/<id>/*` 数据文件返回 `404/410` 且不含 HTML 壳；(c) 未知 `/assets/*`、`/data/*`、`/api/*` 返回 `404`；下线旧版本后叠加 CDN Purge 复测直链不残留旧缓存。

## 影响

- 保留全部路由白名单清单整理、缓存头验证、CDN 失效验证及分阶段发布检查任务，归入 [TASKS](../TASKS.md#q12q14-覆盖与后续任务)、[Specs 索引](../specs/README.md) 与 Q15。
- 与 ADR-0013 两阶段发布、单会话版本锁定及撤回物理清除形成闭环。
- 本次不执行任何部署、域名配置、外部账号操作或代码变更。

## 参考

- [README](../README.md)、[scripts/serve.mjs](../scripts/serve.mjs)
- [D03 Q12–Q14 记录](../discovery/topics/spatiotemporal-interaction.md#q12q14-部署网页优先与原版保留边界确认2026-12-16codex-受托确认)
- [TASKS](../TASKS.md)、[Specs 索引](../specs/README.md)

## 关联 ADR

- [ADR-0001](0001-repository-structure.md)
- [ADR-0010](0010-frontend-architecture.md)
- [ADR-0013](0013-data-storage-and-release-isolation.md)
- [ADR-0014](0014-backend-services-and-access-isolation.md)

## 状态变更记录

| 日期 | 原状态 | 新状态 | 原因 |
| --- | --- | --- | --- |
| 2026-12-16 | Proposed | Accepted | Codex 受用户授权代为确认 Q12 总体方向，明确基线与重构分离、上线另行授权及历史路径与缺失/已撤回数据文件的路由隔离与验证规则 |
| 2026-12-16 | Accepted | Accepted | 补充源码实查的 6 条原版实际历史分期路径（`/map_data_period0/period0_map`–`/map_data_period5/period5_map`，不改变决策方向） |
