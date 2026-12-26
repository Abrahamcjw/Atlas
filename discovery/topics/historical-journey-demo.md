# D09：局部历史旅行研究 Demo

- 日期：2026-12-25（2026-12-26 合并主仓时因 D08 已分配给数字资产主题，统一重编为 D09）
- 状态：探索中。用户提出独立局部原型场景，尚未确认实现范围、界面或新增技术选型。
- 关联：[D02 空间与历史数据模型](spatial-data-model.md)、[D03 时空交互与终端](spatiotemporal-interaction.md)、[D08 数字资产与原文定位](digital-asset-source-linkage.md)、[D10 可配置研究工作空间](configurable-research-workspace.md)、[五阶段工作流](../../specs/research-workflow.md)、Q03–Q06、Q08、Q21–Q25。

## 案例进展（2026-12-26）

[C01.Q09.edit-read](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9921c0a4f9d1e115f2375b198a2cdd9cf12b8809/cases/everest-1960-north/alignment.md) 已确认用事件把维护、查证与阅读连起来。[C01.Q09.journey](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9921c0a4f9d1e115f2375b198a2cdd9cf12b8809/discovery/topics/everest-1960.md#journey) 用分队、会合、异说与无精确位置的事件检查同一段行程。D09 的多旅行者交汇假设、叙事时间与实际时间独立编排仍在探索中。

## 用户提出的研究场景

用独立的局部垂直 Demo 展示一次历史旅行。按线性历史时间查看日记、文字、影像和三维地图中的路线、地点。保留旅行者绘制的手绘图及测绘图，支持历史地图与现代地理空间配准。资料中的地点可能具有明确坐标，也可能仅能定位到一个区域。

在单一旅行者视角上增加其他旅行者、书信、测绘者等来源，比较叙事顺序、历史发生时间及空间交汇。研究目的包括发现仅阅读单份文本难以察觉的关系，形成待核查的假设。界面须明确表达位置、日期和关系的不确定性，避免把推测展示成已知事实。

“局部历史旅行研究 Demo”为项目描述名，并非学科名称。

## 研究对象与时间、空间语义

| 对象或关系 | 候选结构与操作 |
| --- | --- |
| 旅行及组成事件 | 旅行者、旅行、独立到访、出发/到达、路线段、活动；同地多次到访分开记录 |
| 文献及片段 | 作品、版本、原文片段、原始顺序、页码或段落锚点、影像及出处；同一事件可关联多份独立记载 |
| 叙事顺序 | 保留作者原文排列、回忆、提前叙述等；不强制随历史时间排序 |
| 历史发生时间 | 独立于成文、出版、资料修订时间；支持日级、模糊日期、可能发生范围、持续区间、未知时间；沿用 EDTF 和既有时间角色规则 |
| 点、线、面、无几何 | 已定位点、来源明确的路线段、推测连接段、可能到访区域、未知位置；图层、图例和数据语义分别表达，区域位置与行政区边界不可混用 |
| 历史地图及配准 | 原图、配准派生图、地图年代、来源、许可、控制点、转换方法、残差独立保存；现代 DEM 与历史实测高程独立 |
| 多源对照 | 来源、片段、对应对象、时间和几何各自保留；冲突记载并列，不自动合并为单一历史结论 |
| 研究假设 | 独立的假设、相关原文和空间/时间条件、核查记录及研究者判断；不把候选交汇作为正式关系 |

沿用 [ADR-0005](../../adr/0005-historical-object-model.md)、[ADR-0006](../../adr/0006-historical-time-model.md)、[ADR-0007](../../adr/0007-historical-source-model.md)、[ADR-0008](../../adr/0008-map-engine-and-cartography.md)、[ADR-0009](../../adr/0009-coordinated-research-views.md)。相关规范：[时间角色](../../specs/time-roles.md)、[日期匹配](../../specs/date-match.md)、[几何交换](../../specs/geometry-exchange.md)。

## 前端与研究查询的候选设计

1. 旅行阅读：叙事顺序阅读和历史时间阅读可切换；原文锚点、影像、地图选中对象双向联动。紧凑日级时间轴，不采用全页时间轴。
2. 多源对照：每个来源可单独显示、选择和筛选。允许统一历史时间窗口，也允许局部独立浏览。采用相同对象标识与查询规则；不同来源的日期、空间与判断保持独立。
3. 空间表达：来源明确的路线、推测连接、区域范围和未知位置分别表达。缺失位置留空；现代 DEM 仅作现代地形参考。历史地图支持原件查看、叠加、透明度对照；配准区域及误差可查。
4. 交汇查询：分别计算几何相交、可能到访时间重叠、共同时间与空间范围；缺少条件时显示未知。仅几何相交和时间范围相交不足以证明两人实际同时到场，更不足以确认相遇或因果关系。
5. 假设核查：点击候选交汇查看参与来源、具体片段、时间范围、空间范围以及未确定项；研究者另行记录核查结论。假设不自动转换为事实关系。

示例（虚构，用于界面及查询设计）：A 可能于 6 月 11–15 日经过某山口，B 可能于 13–18 日经过。同一区域且可能日期交汇 13–15 日，仅生成“可能交汇”候选；两者未必同时在该山口。日记可能在 14 日段落回忆 10 日经历，叙事顺序保留而历史时间定位为 10 日。对照同源文本与原图寻找支持或相反的资料。

## 远程 Git 技术现况

检查基准：`61020204577c532411fcef6f1a7a0dd67bc60a73`（GitHub main 2026-12-22）。只读源码及文档，未运行浏览器或构建；本地较新版本未知。

| 能力 | 已检查文件与当前行为 | 候选补充 |
| --- | --- | --- |
| 前端工程 | [package.json](../../package.json) 已有 React、TypeScript、Vite、Zustand、Ajv、MapLibre GL JS、Vitest | 沿用，不另选框架 |
| 地图 | [MapLibreCanvas.tsx](../../src/map/MapLibreCanvas.tsx) 已有栅格底图、点线及边界面图层；未配置 raster-dem 地形 | DEM、三维地形及独立可能区域图层 |
| 时间 | [time.ts](../../shared/time.ts) 解析年/月/日 Level 0 日期；[TimelineBar.tsx](../../src/components/TimelineBar.tsx) 固定 1700–1925 年整数年份；[query.ts](../../shared/query.ts) 年份区间匹配 | EDTF 模糊日期，日级可变范围，多源轨道及独立时间角色 |
| 路线 | [route-builder.ts](../../shared/route-builder.ts) 连接有坐标的途经点，跳过无坐标记录并保留 missingPlaceIds | 区分来源几何、派生连接及缺失路段，避免连线被误读为实际路线 |
| 对象 | [types.ts](../../shared/types.ts)、[schemas.ts](../../shared/schemas.ts) 支持部分点线面、无几何及源位置；现有类型为 route/marker/waypoint/global_event/boundary | 旅行事件、独立来源记载、可能区域与假设的数据语义 |
| 阅读 | [DetailDrawer.tsx](../../src/components/DetailDrawer.tsx) 展示长文、节点、人物、原图档案及参考文献 | 连续阅读、原文片段定位、影像查阅及多源并列 |
| 视图联动 | [App.tsx](../../src/App.tsx) 以选中对象及年份筛选关联地图、详情和时间轴 | 共享/局部时间与空间条件、多源对照；由 D10 验证组件复用 |

## 实现候选与参考资料

已有 ADR 继续有效：MapLibre GL JS、React、TypeScript、Vite、Zustand；Q08.01 已确认 React 双端时间轴配 D3 数学原语。其余工具只按当前用例评估。

| 优先顺序（建议） | 技术 | 用途与限制 |
| --- | --- | --- |
| 首轮 | MapLibre Terrain + DEM | [官方三维地形示例](https://maplibre.org/maplibre-gl-js/docs/examples/3d-terrain/)；数据来源、覆盖、精度、历史与现代地貌差异及性能待验 |
| 首轮 | Allmaps | 按 [Q05.07](spatiotemporal-interaction.md#q0507-历史原图的地理配准与叠加) 验证内置转换和二维叠加。手绘图、IIIF 标注、三维倾斜与地形、失效处理分别验证 |
| 辅助 | QGIS / GDAL | 专业配准、独立校验与栅格预处理，具体导出格式待试用 |
| 首轮 | D3-scale | 按 Q08.01 建议实现日级比例及多轨道，不改变既有界面约束 |
| 首轮 | Turf.js | [lineIntersect](https://turfjs.org/docs/api/lineIntersect)、[booleanIntersects](https://turfjs.org/docs/api/booleanIntersects)；几何查询结果不等于历史关系 |
| 后续候选 | IIIF、W3C Web Annotation、OpenSeadragon | [IIIF](https://iiif.io/api/presentation/3.0/)、[Web Annotation](https://www.w3.org/TR/annotation-model/)、[OpenSeadragon](https://openseadragon.github.io/)；高分辨率原件与片段定位，具体格式、许可和使用流程未定 |
| 后续候选 | Cytoscape.js | Q08.02 已确认总体方向；本 Demo 可延后关系图，优先核对时空与原文 |

学科与方法参考：Historical GIS（历史地理信息系统）、Time Geography（时间地理学）、Narratology（叙事学）、Spatiotemporal Analysis（时空分析）、Visual Analytics（可视分析）、Uncertainty Visualization（不确定性可视化）、CMV（协调多视图）；词义见 [术语表](../../glossary.md)，现有 Georeferencing、EDTF、CMV 等定义继续使用。上述学科术语不表示本项目已实现全部对应方法。

## 独立原型范围及待确认事项

建议用同一局部地理范围、两位旅行者、数十条日记记录、两张存在差异的历史地图和一个可能交汇问题，分单源重建、多源对照、假设核查三个可运行阶段。实际课题、文献与图像许可、位置和日期精度由用户确定。不提前建设通用录入系统、权限系统、完整关系图谱或新服务。

验收候选：精确点/可能区域/未知位置不混用；缺失途经位置未自动变为已知轨迹；日记回忆可按原文顺序和历史日期分别定位；单源文献可反查，多源并列保留差异；只相交而缺少同时到场记载的例子不产生确定相遇；同样的数据在不同 D10 工作空间内查询含义一致。独立原型、实际数据、运行检查均未启动。
