# D10：Plain 可配置研究工作空间

- 日期：2026-12-25（2026-12-26 合并主仓时因 D08 已分配给数字资产主题，顺延重编为 D10）
- 状态：探索中。用户提出产品形态，尚未确认组件目录、布局、通信协议或技术选型。
- 关联：[D08 数字资产与原文定位](digital-asset-source-linkage.md)、[D09 局部历史旅行研究 Demo](historical-journey-demo.md)、[D03 时空交互](spatiotemporal-interaction.md)、[D06 多学者平台](scholar-platform.md)、[五阶段研究工作流](../../specs/research-workflow.md)、Q06、Q08、Q09、Q16.01、Q20–Q25。

## 用户提出的方向

后台初始形态为 Plain（空白工作空间）。学者根据研究内容选择标准化可视化交互组件，自行组合工作区域，类似 iPhone 自定义页面的组织方式。平台规定组件的统一语义和交互标准，学者按研究方向与颗粒度选择组件。

这里的“后台”指学者登录后用于维护和研究的操作界面；数据库/API 等服务端仍按已确认架构组织。Q16.01 现有空白项目和起步模板定义项目初始化；D10 的工作空间在已建项目中组织研究视图，两者相关但独立。

## 产品形态与范围

- 同一研究项目允许保存多个工作空间，共享其历史对象、来源、几何及时间模型。改变工作空间不改变历史记录，不复制一份历史数据库。
- 初始空白空间和可选预设模板并存。用户选择、增加、移除、调整尺寸、排列组件，按需保存、恢复、复制工作空间。手机与 PC 布局分别设计，共享研究状态；不要求直接压缩桌面布局。
- 可选全局联动及局部独立筛选；用户清楚看到当前作用范围。每个组件只在适用数据存在时提供对应能力。
- 工作空间配置与历史内容、数据修订、发布版本及访问权限分别维护。正式权限及发布规则继续沿用既有 ADR。
- 组件按研究用途组合，不把所有工具常驻在单个页面。新增组件可以供其他适用研究复用；公共能力不解除 Q18.02 项目数据隔离。

| 场景及颗粒度 | 候选工作空间 |
| --- | --- |
| 单次旅行，日级 | 三维地图、旅行时间轴、日记阅读、影像档案 |
| 多源旅行对照，日级或区间 | 三维地图、多源时间轨道、原文对照、研究笔记 |
| 宏观历史，年/分期 | 专题地图、时期筛选、统计图、历史记录表 |
| 人物关系 | 局部关系图、人物卡、时间轴、文献片段 |
| 历史测绘 | 原图、配准叠加、现代地形、控制点及误差查看 |

组件库候选：三维地图、时间轴、文献阅读、关系图谱、影像档案、数据表、历史地图配准、多源对照、研究笔记。上述列表不代表首期必须开发的全部功能。

## 候选组件契约

| 层级 | 平台统一规定 | 学者可配置 |
| --- | --- | --- |
| 布局 | 尺寸限制、可用视口、双端规则、组件生命周期 | 位置、大小、组合及工作空间名称 |
| 数据 | 类型、稳定对象 ID、单位、时间角色、空间含义、来源、项目边界 | 数据集范围、研究对象、时间窗口 |
| 视觉 | 图例同源、不确定性、日期精度、可读性及必要来源标识 | 允许的图层与显示选项 |
| 交互 | 选中/取消、时间与空间查询、定位、局部筛选、清除及恢复等共同语义 | 联动对象、适用范围、独立对照 |
| 保存 | 组件类型及实例 ID、配置版本、布局、数据与查询版本、缺失资源提示 | 模板、自定义布局、保存名称 |

候选工程划分：组件注册表（类型及能力声明）→ 动态布局容器 → 组件适配接口 → 公共查询与联动状态 → 历史模型。组件各自渲染；公共层解析选择和筛选，不通过直接交叉调用形成组件依赖。空间范围查询与地图浏览分离，选择与筛选分离，历史资料与工作空间状态分离；沿用 ADR-0009。

工作空间配置可序列化，记录组件实例标识、数据范围、局部/全局联动配置和不同终端布局。数据变更后恢复工作空间须提示不再适用的引用或版本，不静默替换。确切字段、配置迁移、事件接口及布局权限待设计。

## 成熟项目参考

依据 2026-12-25 官方文档及公开仓库说明。未运行产品、未遍历源码及未确定复用许可，分别列入参考机制，不直接复制界面。既有 [Palladio 源码检查](spatiotemporal-interaction.md#palladio-核心数据与联动机制源码检查2026-12-15) 也提供视图注册、共用筛选和会话恢复参考。

| 项目 | 可借鉴机制 | 与本项目的差异或待查 |
| --- | --- | --- |
| ArcGIS Experience Builder（商业） | 组件布局、共享 data source/data view、消息动作、数据动作；[Widget communication](https://developers.arcgis.com/experience-builder/guide/widget-communication/)、[Layout](https://developers.arcgis.com/experience-builder/guide/core-concepts/layout/)、[Add and connect widgets](https://developers.arcgis.com/experience-builder/guide/add-widgets/) | 可配置地图应用构建器；历史时间、史料语义及许可不直接继承 |
| ParaView（开源） | 拆分视图、拖动和独立视图状态；[文档](https://docs.paraview.org/en/latest/UsersGuide/displayingData.html)、[GitHub](https://github.com/Kitware/ParaView) | 科学可视化桌面工作空间；Web、手机和史料阅读需独立设计 |
| Glue（开源） | 跨数据集逻辑关联、刷选与联动、可扩展视图；[文档](https://glueviz.org/en/stable/)、[GitHub](https://github.com/glue-viz/glue) | Python 科学研究工具；不作为现有 React 框架替代 |
| Voyant Tools（开源） | 文本分析工具与阅读、词汇、趋势、上下文联动；[Skins](https://voyant-tools.org/docs/tutorial-skins.html)、[GitHub](https://github.com/voyanttools/Voyant) | 数字人文文本工具；时空模型及自由布局范围待查 |
| Grafana（开源及商业版） | 面板独立查询、可调布局、共享变量；[Panels](https://grafana.com/docs/grafana/latest/visualizations/panels-visualizations/panel-overview/)、[Variables](https://grafana.com/docs/grafana/latest/visualizations/dashboards/variables/)、[GitHub](https://github.com/grafana/grafana) | 仪表盘用于数据监控与分析；不直接采用指标式界面表达史料 |
| Mosaic（开源） | 独立于可视化库的共享数据访问、selection 与客户组件接口；[Why Mosaic](https://idl.uw.edu/mosaic/why-mosaic/)、[GitHub](https://github.com/uwdata/mosaic) | 可视分析架构参考；历史类型、空间查询、来源冲突与数据库依赖待核实 |

优先研究 ArcGIS Experience Builder 的通信及组件配置、ParaView 的研究空间、Mosaic 的共享查询与选择抽象。遵循 [主仓外部参考准入](../../AGENTS.md#外部参考准入与独立性2026-12-21)，此轮只核公开说明，未读取本机独立参考库或变更其内容。

## 工程现况、开源候选与待决策项

Git 核对基准与 [D09 技术现况](historical-journey-demo.md#远程-git-技术现况) 相同。目前 React、Zustand、MapLibre、类型和基础查询已具备；[App.tsx](../../src/App.tsx) 固定组织地图、详情、时间轴、作者面板；[package.json](../../package.json) 未声明专用动态布局库。已核对的源码中未见通用组件注册表、组件实例配置、动态联动协议及完整工作空间恢复实现；未全量遍历其他分支或本地版本。

| 候选技术 | 能力 | 适用条件 |
| --- | --- | --- |
| [Dockview](https://github.com/dockview/dockview)（[文档](https://dockview.dev/)） | 停靠布局、标签页、分屏和布局序列化 | 适合桌面专业工作区，移动端交互与地图尺寸变化需实测 |
| [React Grid Layout](https://github.com/react-grid-layout/react-grid-layout) | 网格拖拽、尺寸调整、独立响应式布局与序列化 | 更贴近用户提出的页面组件组合；地图主视图、文本阅读空间及移动端重排待试 |
| Zustand + 公共查询 | 跨组件共享状态，与当前 ADR 一致 | 应明确局部状态与共享状态、不同来源及时间角色、避免交互循环 |

候选验收：从空白空间加入地图、时间轴、文献视图；更换为多源对照而保持同一对象标识；一个组件局部筛选不误改全局范围；加入/移除/调整尺寸组件不改历史数据；保存与恢复后布局、数据范围与联动一致；不同研究模板共享同一套组件、图例与历史语义；双端布局独立、研究状态连续。以 D09 单源及多源两种任务验证，后续再对照宏观、人物与测绘研究。

需用户确认：是否正式采用可配置工作空间方向、初始模板与默认地图地位、允许的布局自由度、联动配置方式、首期组件范围、工作空间保存及分享规则、Dockview 与网格布局的真实试用方案。D10 不替代现有 Q16–Q25 队列、不变更 Accepted ADR，也不授权代码或部署。
