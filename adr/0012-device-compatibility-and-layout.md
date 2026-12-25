# ADR-0012：终端兼容、双布局切换与降级策略

- 日期：2026-12-16
- 状态：Suspended（2026-12-23 依 [ADR-0028](0028-case-driven-vertical-slices.md) 暂停，待多案例垂直切片积累成熟进入通用平台收敛期后按需恢复）
- 范围：Q09，PC/Android/iOS/平板/折叠屏支持目标、布局选择规则、内置浏览器基线及地形/WebGL 分层降级

## 背景

固定基线 `site/index.html`（`b67eb22ed080363bb19986bfa6769d52c1e20108`）仅有 `<meta name="viewport" content="width=device-width, initial-scale=1.0">`（L5），无移动端 CSS 适配或布局切换机制。依据 ADR-0002 与 ADR-0008–ADR-0010，同一 Web 应用需提供独立 PC 与移动端两套布局，共享研究状态，并明确 3D 地形失败、WebGL 不可用及 App 内置浏览器（WebView）下的真实运行边界。

## 候选方案

- 按 User-Agent 识别设备切换布局，不区分多输入与折叠屏窗口变化。
- 仅靠单套 CSS 断点微调，不区分鼠标精细操作与触控交互语义。
- **采用视口尺寸与输入能力（Media Queries Level 4）联合判断布局，分层区分地形降级与 WebGL 不可用，内置浏览器以基础浏览为目标（采纳）**。

详见 [D03 Q09](../discovery/topics/spatiotemporal-interaction.md#q09-终端兼容双布局切换与降级策略)。

## 决策

1. **浏览器兼容目标（具体最低版本列为待验证目标）**：
   - 待验证目标基线：PC 端近两年主流 Chrome / Edge / Firefox / Safari（需支持 ES2022 与 WebGL2）；移动端 iOS Safari 16+ 与近两年主流 Android Chrome / Edge。最终最低支持版本须在阶段 04/08 与 Q15 结合所选 MapLibre GL JS 确切版本及实机测试锁定。
   - **App 内置浏览器（微信、飞书等 WebView）**：以**基础浏览可用**（打开分享链接可完成基础地图浏览、时间筛选、搜索与历史详情查阅）为目标，不做专有平台 SDK 定制；复杂导出或受限高级能力引导至系统浏览器打开。
2. **地形失败与 WebGL 完全不可用的严格分层处理**（经核实 MapLibre GL JS 运行条件）：
   - **引擎运行条件核实**：MapLibre GL JS 无论是 3D 地形还是 2D 矢量地图均强依赖 WebGL（现代主版本已移除 WebGL1，严格要求 **WebGL2**；不支持或 GPU 上下文被拦截时初始化抛出 `GPUInitializationError`，引擎内部无非 WebGL 二维回退路径）。因此**明确禁止承诺在无 WebGL 环境下仍使用 MapLibre GL JS 显示二维地图**。
   - **层级 A（WebGL 可用，但 3D 地形失败或受限）**：如 DEM 瓦片加载失败、低端机 GPU 压力过高、帧率不达标或 WebView 限制地形扩展，则在 **MapLibre GL JS 同一引擎内关闭 `terrain` 配置，平滑回退为 MapLibre 2D 平面矢量地图**，保持当前筛选、选中对象与视野状态（承接 ADR-0008 Q05.04）。
   - **层级 B（WebGL 完全不可用 / 初始化失败或上下文持续丢失无法恢复）**：捕获初始化与上下文丢失错误，**不白屏崩溃**：
     - 立即明确提示 WebGL 不可用原因及操作建议（如开启硬件加速或使用系统浏览器打开）；
     - 保持非 WebGL 研究视图完整可用（时间轴、筛选、搜索、事件/路线列表、对象详情、文献对照及基于 Canvas 2D 的关系图）；
     - 是否提供独立的极简非 WebGL 地图回退（如静态/Canvas 2D 概览图或独立懒加载 Leaflet 栅格兜底，不承诺长期双引擎维护）留待 Q05.01 / Specs / Q15 按验收目标实测决定。
3. **布局选择规则与 768–1023px / 宽屏触控 / 无主指针设备处理（像素断点、最低版本与具体界面形态均列待验证/候选）**：
   - 使用 CSS Media Queries Level 4 的可用视口宽度、方向与输入能力（主输入 `pointer`/`hover` 与多输入 `any-pointer`/`any-hover`）联合判断，结合 `dvh` 与安全区域（`env(safe-area-inset-*)`）；布局切换、窗口缩放或横竖屏旋转时**保留 Zustand 共享研究状态**（筛选、选中对象、视野）。
   - **窄视口（待验证目标 `< 768px`）**：无论输入方式（含手机竖屏、折叠屏外屏、PC 窄分屏窗），一律采用 **移动端布局**，保护地图主视口。
   - **中间视口（待验证目标 `768–1023px`，如平板竖屏、折叠屏展开态、PC 半屏）**：
     - 若主输入为粗指针触控（`pointer: coarse`）或竖屏（`height > width`）→ 默认采用 **移动端布局**，保障大触控热区与地图视野；
     - 若主输入为精细指针（`pointer: fine`）且横屏（如 PC 半屏窗或接键鼠平板）→ 默认采用 **PC 布局**（采用收起辅助面板的紧凑态，具体控件形态待 Specs）。
   - **宽视口（待验证目标 `>= 1024px`）**：
     - 主输入为鼠标/键盘（`pointer: fine`，含带触屏的 Windows/Surface 笔记本）→ 采用 **PC 桌面端布局**；若检测到 `any-pointer: coarse`，关键控件同时满足触控友好尺寸；
     - **纯宽屏触控设备**（如大尺寸 iPad / 安卓平板横屏，`pointer: coarse` 且宽 `>= 1024px`）→ 采用 **PC 空间布局结构 + 触控交互增强模式**（放大触控热区、禁止依赖仅 `hover` 触发的关键信息或操作），避免将手机单列界面直接拉伸至大屏。
   - **无主指针（`pointer: none`）或无法判断输入能力时的兜底策略（待验证方案）**：
     - 适用于纯键盘/辅助设备、无指针终端，或不支持 Media Queries Level 4 交互媒体查询的旧浏览器/受限内置 WebView；不依赖 User-Agent 猜设备，退回以**可用视口尺寸与方向**为主判据：
       - 窄视口（`< 768px`）→ **移动端布局**；
       - 中间视口（`768–1023px`）→ 竖屏默认 **移动端布局**，横屏默认 **PC 布局**；
       - 宽视口（`>= 1024px`）→ **PC 布局**；
     - 在上述兜底模式下统一启用**保守交互兼容约束**：完整键盘导航与焦点可见、满足触控友好目标尺寸、禁止任何仅靠 `hover` 触发或显示的核心功能；若运行时后续可读取 `any-pointer` 等能力，亦不在用户交互中途突兀跳切整套页面布局导致焦点或状态丢失。
   - **候选交互边界（明确不列入本次已确认要求）**：时间轴摆放位置（如底部悬浮/顶部等）、抽屉形态（如侧栏抽屉/宽屏抽屉）、以及是否提供会话内手动切换布局按钮，**均为候选方向，具体交互留待 Specs 设计与确认**。

## 影响

- 保留 Q09 全部后续规范编写与真机验证任务，详见 [TASKS](../discovery/archive/tasks-2026-12-23.md#q09-覆盖与后续任务) 与 [Specs 索引](../specs/README.md)。
- 浏览器最低版本、像素断点阈值（768px / 1024px）、安全区域、WebView 实测表现及无 WebGL 是否配置独立轻量地图回退均标记为**待验证目标**，在 Q05.01 引擎验收、Specs、阶段 04/08 与 Q15 实机测试后固化。
- 本次不安装依赖、不修改业务代码、不改动基线 HTML，不产生新增付费服务。

## 参考

- [D03 Q09 讨论与技术核实](../discovery/topics/spatiotemporal-interaction.md#q09-终端兼容双布局切换与降级策略)
- [W3C Media Queries Level 4](https://www.w3.org/TR/mediaqueries-4/)（`pointer`、`hover`、`any-pointer`、`any-hover` 交互媒体特性）
- [MapLibre GL JS 官方文档](https://maplibre.org/maplibre-gl-js/docs/)（WebGL2 运行条件与 `GPUInitializationError`；具体版本条款须在安装验收时复核）
- [W3C WCAG 2.2](https://www.w3.org/TR/WCAG22/)（触控目标尺寸参考）
- [TASKS](../TASKS.md)、[Specs 索引](../specs/README.md)、[术语表](../glossary.md#终端兼容与布局切换术语q09)

## 关联 ADR

- [ADR-0002](0002-adaptive-multi-layout.md)
- [ADR-0008](0008-map-engine-and-cartography.md)
- [ADR-0009](0009-coordinated-research-views.md)
- [ADR-0010](0010-frontend-architecture.md)
- [ADR-0011](0011-research-visualization-components.md)

## 状态变更记录

| 日期 | 原状态 | 新状态 | 原因 |
| --- | --- | --- | --- |
| 2026-12-16 | Proposed | Accepted | Codex 受用户授权代为确认 Q09 总体方向，补充地形失败/WebGL 不可用分层降级及 768–1023px/宽屏触控布局规则，尺寸与版本列为待验证目标 |
| 2026-12-16 | Accepted | Accepted | 按 Codex 复核意见作文字澄清与补充：明确时间轴位置、抽屉与手动切换布局属候选留待 Specs；补充无主指针或无法判断输入能力时的待验证兜底方案 |
| 2026-12-23 | Accepted | Suspended | 依 [ADR-0028](0028-case-driven-vertical-slices.md) 暂停通用大平台/多人/部署/双端适配推进，先完成多维度单案例独立垂直切片验证；待进入通用平台收敛阶段按需恢复 |
