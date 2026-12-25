# ADR-0015：部署发布、路由隔离与分阶段迁移

> Superseded by（部分替代）· [ADR-0019](0019-scholar-platform.md) 更新了决策第 1 项中的正式域名与管理归属。其余条款继续有效。
>
> 平台适用范围（2026-12-17）。依据 [ADR-0019](0019-scholar-platform.md)，第 3 项的 12 条历史分期路径仅对应大博弈项目。其他项目使用各自的路由，具体格式待定。

- 日期：2026-12-16
- 状态：Suspended（2026-12-23 依 [ADR-0028](0028-case-driven-vertical-slices.md) 暂停，待多案例垂直切片积累成熟进入通用平台收敛期后按需恢复）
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
   - **显式历史页面路径白名单（6 个分期 × 2 种形式，共 12 条精确例外）**：
     - 经源码核查 [site/index.html#L235](../site/index.html#L235) 与 `applyI18N()`（L64523），全文件无 `<base>` 标签且运行时不对 `data-tw`/`data-en`/`data-ru` 链接做 URL 改写：简体正文使用 6 条无后缀根相对路径（`/map_data_period0/period0_map` 至 `/map_data_period5/period5_map`），繁/英/俄使用 6 条带 `.html` 且无前导 `/` 的文档相对路径（`map_data_period0/period0_map.html` 至 `map_data_period5/period5_map.html`）。因此原版在繁/英/俄下从分期页二次点击会解析出嵌套路径（如 `/map_data_period0/map_data_period1/period1_map.html`），此前仅被 `scripts/serve.mjs` 全局通配回退掩盖。
     - 正式白名单仅精确列举根路径 `/`、**12 条原版历史页面路径**（无后缀 `/map_data_period0/period0_map`–`/map_data_period5/period5_map` 与带后缀 `/map_data_period0/period0_map.html`–`/map_data_period5/period5_map.html`，后者可兼容返回 `200 text/html` 或精确 301/308 重定向至无后缀规范路径）以及后续正式声明的前端视图路由。**仅上述明确列举的 12 条历史页面可作 `.html` 例外，绝不放开任意 `*.html` 或嵌套错误路径（如 `/map_data_period0/map_data_period1/period1_map.html`）**。
     - **区分原版行为与重构版目标**：阶段 A 基线复刻不擅改 `site/index.html` 原文，须在验收中如实记录繁/英/俄分期页二次点击的既有相对路径缺陷；阶段 B 重构版在四语界面内统一使用根相对规范路径（或受控 SPA 路由），确保从根页直达、从分期页连续点击其他分期及刷新均不产生嵌套错误路径。
   - **数据、静态资产与 API 命名空间严格禁回退**：对公开数据快照路径（如 `/releases/*`、`/data/*`）、构建静态资产路径（如 `/assets/*` 及任意非白名单 `.html`、`.json`、`.geojson`、`.pmtiles`、`.js`、`.css`、`.png`、`.webp` 等扩展名路径）以及后端接口路径（如 `/api/*`、`/rest/*`），**绝不得重写为 `index.html` 返回 `200 OK`**；文件不存在或版本已下线/撤回时，必须直接返回 `404 Not Found` 或 `410 Gone`（且 `Content-Type` 不得为 `text/html`）。
   - **路由与缓存验收要求**：在本地预检与部署后烟测中强制校验四类路径断言——(a) `/` 与 6 个分期 × 2 种形式（12 条白名单）均正确响应（`200 text/html` 或精确重定向至规范路径）；(b) 四语下从根页直达、分期页连续点击与刷新（重构版）不产生嵌套错误路径；(c) 不存在及已撤回的 `/releases/<id>/*` 数据文件、任意非白名单 `*.html`、嵌套错误路径及未知 `/assets/*`、`/data/*`、`/api/*` 均返回 `404/410` 且不含 HTML 壳；(d) 下线旧版本后叠加 CDN Purge 复测直链不残留旧缓存。

## 影响

- 保留全部路由白名单清单整理、缓存头验证、CDN 失效验证及分阶段发布检查任务，归入 [TASKS](../discovery/archive/tasks-2026-12-23.md#q12q14-覆盖与后续任务)、[Specs 索引](../specs/README.md) 与 Q15。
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
| 2026-12-16 | Accepted | Accepted | 按 Codex 复核补全 `data-tw`/`data-en`/`data-ru` 6 条带 `.html` 相对链接核实，明确 12 条精确白名单例外、不放开任意 `.html` 与嵌套错误路径，并区分原版既有缺陷与重构版防嵌套目标 |
| 2026-12-16 | Accepted | Accepted | 正式域名与管理归属由 [ADR-0019](0019-scholar-platform.md) 部分替代 |
| 2026-12-23 | Accepted | Suspended | 依 [ADR-0028](0028-case-driven-vertical-slices.md) 暂停通用大平台/多人/部署/双端适配推进，先完成多维度单案例独立垂直切片验证；待进入通用平台收敛阶段按需恢复 |
