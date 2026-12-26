# ADR-0008：地图引擎与历史专题制图

> Superseded by（部分替代）· [ADR-0019](0019-scholar-platform.md) 更新了影响第 1 项中的地图的服务对象。其余条款继续有效。

- 日期：2026-12-16
- 状态：Accepted
- 范围：Q05，地图引擎、图层、底图、地形、制图、推演、历史原图、视野、事件空间表达及投影总体方向

## 背景

原版 HTML 为固定分析基线 b67eb22ed080363bb19986bfa6769d52c1e20108。原版使用 Leaflet、12 个逻辑图层、外部底图、路线动画、全球事件定位及历史地图资料。用户要求专业历史制图、公共框架复用、自动配置优先、原研究资料保持、零新增服务费用。地图显示与历史数据及业务模型分离。

## 候选方案

各子项 A/B/C 及修订内容详见 [D03](../discovery/topics/spatiotemporal-interaction.md#q05-地图引擎与图层功能)。用户逐项确认 Q05.01–10，并回复「确认」接受总体方向及进入 Q06。

## 决策

1. Q05.01：优先 MapLibre GL JS；使用同一原版数据与 Leaflet 比较，满足需求及验收条件后正式替换；独立地图引擎接口，不要求长期双引擎维护。正式选型、版本及替换仍以测试通过为条件。
2. Q05.02：保留12个逻辑图层及专题预设，采用与引擎分离的受控配置，允许共享历史对象及扩展专题；首期不要求可视化专题编辑器。
3. Q05.03：开放基础地理数据统一制图，自然地理默认，地形分析与现代参考按需；历史疆域、地名及原图独立管理。原五种底图服务配置仅作迁移参考。
4. Q05.04：二维/三维地形切换为必要需求；按区域和显示级别配置 DEM，统一来源接口；现代推算高程与历史实测高程分离，保留来源、年代、基准、精度及未知状态；失败回退二维。复杂三维场景及历史地貌按需扩展，具体 DEM 未选定。
5. Q05.05：重新设计专业历史专题制图规则；保留原研究资料、分类、几何、身份、来源、原始参数及功能含义，不要求复刻原视觉编码。独立制图配置、图例同源、二维三维语义一致并适配显示、色觉及移动端适配；具体样式、参数及验收待 Specs。
6. Q05.06：空间演示与历史时间推演分别管理；支持多路线播放，在资料充分时按共同历史时间同步，区分已知、插值、未知；不补造日期、速度、位置或实际轨迹，不以插值改变原始几何。
7. [Q05.07](../discovery/topics/spatiotemporal-interaction.md#q0507-历史原图的地理配准与叠加)（2026-12-26 修订）：由外部配准优先改为内置 Allmaps 核心，复用成熟算法。QGIS 保留作专业处理和独立校验。二维与三维分验，渲染受限时保留计算核心并调整渲染层。系统支持原图查阅、配准图导入叠加、对照及文献关联；原图、派生文件、来源、授权、控制点、转换参数及误差独立记录。预留在线配准扩展，不要求首期编辑器。
8. Q05.08：按统一规范自动计算地图视野及对象定位，避免逐对象手工配置；允许有限人工调整并校验，不改变历史几何；二维三维尽量保持研究区域。具体调整项、权限及保存方式待 Specs/Q06。
9. Q05.09：按已明确的历史空间关系自动表达几何；事件组的成员及时间顺序由关系及时间轴表达，不自动生成地点连线、影响范围、因果或传播关系。临时定位与高亮图形独立于正式历史几何；关联查看及联动交 Q06。
10. Q05.10：默认区域平面地图，全球地球视图为辅助功能；投影按场景配置并预留扩展接口；显示投影、坐标交换及三维地形独立，具体投影与地形组合须通过引擎测试。

## 影响

- 沿用 ADR-0002/0004–0007 的终端布局、空间交换、独立历史对象、时间及文献模型。当前只服务原作者研究，公共接口支持复用；保持零新增服务费用。
- Q05.01–10 的设计、迁移、原版功能核对及测试任务全部保留，详见 [TASKS](../TASKS.md) 和 [D03](../discovery/topics/spatiotemporal-interaction.md)。Q06 承接联动、选择、播放及视图恢复；Q09 承接设备兼容；Q10–12 承接存储服务与部署；Q14/Q15 承接完整功能核对与验收。
- 具体引擎、数据来源、许可、版本、算法、配置格式、标准符合性、性能阈值及正式 Specs 仍待确定。未运行完整功能测试或完成实施，不授权修改原版历史内容、业务代码或线上部署。

## 参考

- [RFC 7946](https://www.rfc-editor.org/rfc/rfc7946.html)：已确认空间交换标准。
- [Leaflet API](https://leafletjs.com/reference.html)、[MapLibre GL JS](https://maplibre.org/maplibre-gl-js/docs/)、[MapLibre Style Specification](https://maplibre.org/maplibre-style-spec/)：引擎及实现参考。
- [OGC SLD](https://www.ogc.org/standard/sld/)、[OGC SE](https://www.ogc.org/standard/se/)、[WMTS](https://www.ogc.org/standard/wmts/)、[GeoTIFF](https://www.ogc.org/standard/geotiff/)、[Moving Features](https://www.ogc.org/standard/movingfeatures/)、[WCAG 2.2](https://www.w3.org/TR/WCAG22/)：按适用范围参考，不声明全面符合；版本及条款核实见后续 Specs。
- [D03 讨论及原版源码位置](../discovery/topics/spatiotemporal-interaction.md)、[术语表](../glossary.md)、[Specs 索引](../specs/README.md)。

## 关联 ADR

- [ADR-0002](0002-adaptive-multi-layout.md)
- [ADR-0004](0004-gis-data-standards.md)
- [ADR-0005](0005-historical-object-model.md)
- [ADR-0006](0006-historical-time-model.md)
- [ADR-0007](0007-historical-source-model.md)

## 状态变更记录

| 日期 | 原状态 | 新状态 | 原因 |
| --- | --- | --- | --- |
| 2026-12-16 | Proposed | Accepted | 用户逐项确认 Q05.01–10 并回复「确认」，接受总体方向及进入 Q06 |
| 2026-12-16 | Accepted | Accepted | 地图的服务对象由 [ADR-0019](0019-scholar-platform.md) 部分替代 |
