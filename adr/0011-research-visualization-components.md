# ADR-0011：研究可视化组件选型

- 日期：2026-12-16
- 状态：Accepted（Q08.01 由用户确认；Q08.02–Q08.04 及 Q08 总体方向由 Codex 受用户授权代为确认并修订）
- 范围：Q08，历史时间轴、历史关系图、文献对照视图及 Palladio 对接边界

## 背景

固定基线 `site/index.html`（`b67eb22ed080363bb19986bfa6769d52c1e20108`）仅有年份输入框与六段分期按钮（L136–L153）、四组硬编码配对 `syncPairs`（L64053）及弹窗折叠文献列表（L62838、L62856），无独立可视化时间轴、关系图或并列文献对照视图。依据 ADR-0002、ADR-0005–ADR-0010，重构须在地图为主视口的前提下，按 PC 与移动端分别提供紧凑、低干扰且共享公共历史模型与 Zustand 状态的研究视图组件。

## 候选方案

- **时间轴（Q08.01）**：对比 `vis-timeline` 成品组件、零依赖全自研、以及 React 双端组件 + 轻量 D3 纯数学原语。用户经真实数据双端原型验证后确认 C，并明确要求具体交互在 Specs 重新设计。
- **关系图（Q08.02）**：对比 `d3-force` + SVG、`Sigma.js` (WebGL) + Graphology、以及 `Cytoscape.js` (Canvas 2D) + 独立适配层。
- **文献对照与基础 UI（Q08.03）**：文献对照由 React 受控组件实现；虚拟列表（如 `@tanstack/react-virtual`）、Headless 无障碍 UI 原语（如 Radix UI）及 Tailwind CSS 经 Codex 修订列为候选，不提前定型。
- **Palladio（Q08.04）**：对比源码集成与标准数据交换；因旧版依赖 AngularJS 1.5 / D3 v3 / Leaflet 0.7，确认仅走数据交换。

详见 [D03 Q08](../discovery/topics/spatiotemporal-interaction.md#q08-研究可视化组件)。

## 决策

1. **Q08.01 历史时间轴**：采用 **React 双端独立 UI 组件 + 轻量 D3 纯数学原语**（如 `d3-scale`、`d3-array`），公共历史时间逻辑（EDTF、分期、四态匹配、前史/长尾/未知日期处理）独立于框架；不采用 `vis-timeline`。前期原型仅用于验证紧凑嵌入方向，**具体交互、视觉样式与手势须在 Specs 阶段重新专门设计**。
2. **Q08.02 历史关系图**：采用 **`Cytoscape.js`（Canvas 2D 渲染）+ 独立图谱适配层**。支持有向边、同对节点间多条平行边（表达多重关系及史料分歧）、复合分组与清晰中文标签，且不与 MapLibre GL JS 抢占 WebGL 上下文；重型图库按需懒加载。图论中心性等指标仅作探索辅助，不代表历史因果、人物重要性或史料可靠性。移动端采用关系卡片列表或简化局部视图等**具体呈现形态仅列为候选，留待 Specs 设计，不列入本次已确认要求**。
3. **Q08.03 文献对照与基础 UI 候选**：文献、史料原文/译文及学术观点对照由 **React** 受控实现（承接 ADR-0007）。**虚拟列表、Radix UI（或同类无障碍原语）与 Tailwind CSS 仅列为候选方案，须在实施阶段按实际数据规模、可访问性与样式需求验证后确定**，不作为本 ADR 已锁定依赖。文献对照的 PC 并列、移动端分页或折叠卡片等**具体交互形态仅列为候选，留待 Specs 设计，不列入本次已确认要求**。
4. **Q08.04 Stanford Palladio 定位**：不集成旧版 Palladio 源码或框架；仅作为外部独立探索工具，通过标准数据交换（如 CSV、GeoJSON 导出，承接 PALL-06/PALL-07）对接。

## 影响

- 保留 Q08.01–Q08.04 及 PALL-03/04/06/07 全部后续设计、规范与验收任务，详见 [TASKS](../discovery/archive/tasks-2026-12-23.md#q08-覆盖与后续任务) 与 [Specs 索引](../specs/README.md)。
- 维持零新增服务费用、公共历史业务与界面框架解耦、按需懒加载不拖慢地图首屏的既有原则。
- 具体组件版本号、时间轴及关系图交互规范、视觉编码、虚拟化及样式/无障碍组件库选型仍待 Specs 与阶段 04/06/08 确认；本次不安装依赖、不修改业务代码或基线 HTML。

## 参考

- [D03 Q08 记录与 Palladio 复查](../discovery/topics/spatiotemporal-interaction.md#q08-研究可视化组件)
- [TASKS](../TASKS.md)、[Specs 索引](../specs/README.md)、[术语表](../glossary.md#研究可视化组件术语q08)
- [Cytoscape.js](https://js.cytoscape.org/)、[D3](https://d3js.org/)（具体安装版本与许可在阶段 04/08 核实）

## 关联 ADR

- [ADR-0002](0002-adaptive-multi-layout.md)
- [ADR-0005](0005-historical-object-model.md)
- [ADR-0006](0006-historical-time-model.md)
- [ADR-0007](0007-historical-source-model.md)
- [ADR-0008](0008-map-engine-and-cartography.md)
- [ADR-0009](0009-coordinated-research-views.md)
- [ADR-0010](0010-frontend-architecture.md)

## 状态变更记录

| 日期 | 原状态 | 新状态 | 原因 |
| --- | --- | --- | --- |
| 2026-12-16 | Proposed | Accepted | 用户确认 Q08.01 并要求交互在 Specs 重设；Codex 受用户授权代为确认 Q08.02–Q08.04 及总体方向并修订 Q08.03 候选边界 |
| 2026-12-16 | Accepted | Accepted | 按 Codex 复核意见作文字澄清：明确移动端关系卡片、文献并列/分页/折叠等具体交互均属候选、留待 Specs，不改变已确认组件技术方向 |
