# D03：时空交互与终端

状态：探索中。关联 Q05–Q09、Q14–Q15、D02。

拓展场景：[D09 局部历史旅行研究 Demo](historical-journey-demo.md)验证日级时间轴、三维地形、历史地图配准、空间不确定性、多源对照及交汇查询；[D10 Plain 可配置研究工作空间](configurable-research-workspace.md)验证视图的自由组合与统一联动、局部筛选和布局保存。两项均为探索，沿用已确认 Q05–Q09。

用户关切：如何降低时间、空间、文献矛盾及不同层级结构的理解门槛；手机与 PC 尺寸比例不同；移动端兼容 Android 与 iOS。

已确认：ADR-0002 采用 PC 与移动端独立布局，共用 Web 应用及业务模块。

候选：协调多视图、渐进式展示、语义缩放、比较视图；研究 CHGIS、Palladio 等参考项目。待确认具体组件、地图引擎、交互流程及设备范围。

## 零费用条件下复用 Palladio（2026-12-15）

用户指出此前讨论的 Stanford Palladio 未列入零费用架构。候选：优先评估将 Palladio 作为独立本地研究探索工具，从正式历史数据模型导出 CSV/TSV 及关联数据供其使用；公众地图与移动端仍独立评估 MapLibre 和自定义交互。Palladio 支持地图、关系图、表格、图库及联动时间筛选，可本地构建，不要求付费订阅。官方站点标 MIT，而 GitHub palladio 与 palladio-app 仓库标 BSD-3-Clause；实际复用需按所选版本 LICENSE 及依赖核对。框架 master package.json 版本 1.3.0，依赖 AngularJS 1.5.x、D3 3.5.x、Leaflet 0.7.x，直接作为主应用框架会增加升级、安全及移动端适配工作。候选路径为独立运行、数据导出对接、选择性复用或参考交互设计；具体兼容性、实际数据规模、离线依赖与复用成本未测试。来源：https://hdlab.stanford.edu/palladio/ 、https://hdlab.stanford.edu/palladio/tutorials/data/ 、https://github.com/humanitiesplusdesign/palladio 、https://github.com/humanitiesplusdesign/palladio-app 、https://github.com/humanitiesplusdesign/palladio/blob/master/package.json 。关联 D02 零费用方案、Q06、Q08。未确认集成方式或新增实施任务。

## Palladio 源码初查及运行评估（2026-12-15）

用户询问部署观察或遍历源码的方式。建议源码检查与官方在线体验结合，暂不部署线上。已读取 palladio-app/main 的 package.json、webpack.config.js、index.html、js/app.js、js/controllers.js（筛选相关行）、README.md，以及 palladio/master 的 package.json、webpack.config.js、src/entrypoint.js、README.md。应用依赖独立 map、graph、timeline、timespan、facet、table、cards 组件仓库；入口注册 AngularJS 模块及公共 dataService；控制器使用 xfilter 与 palladioService/filterService；核心入口提供 crossfilterHelpers、d3.graph、多选 brush 等共享依赖及部分全局变量。由此可知独立仓库不等于无框架依赖。候选评估顺序：分析数据导入、关系关联、共同筛选与各组件依赖，体验官方应用；有必要时在隔离的本地环境使用公开样例及基线数据测试构建和交互，不修改项目现有应用，不上传未公开资料。官方应用：https://hdlab.stanford.edu/palladio/ 。当前仅源码初查，未遍历全部组件、未构建或运行，未测试容量、移动端或安全维护成本，未决定复用方式。

## Palladio 核心数据与联动机制源码检查（2026-12-15）

已读取 palladio/master 的 src/js/services/{services,data,filter,parse,validation,load,export,component}.js、src/js/palladio.js，以及 palladio-app/main 的 html/visualization.html。data.js blob 23483649be7affae561b423aef6d99fe90127617；validation.js blob 69675a6154e93fe421d3ab159c0e961466cb46e2；filter.js blob 1260eb60b50ccf44fd4e662fb3ad7f68eec44964。参考源码：https://github.com/humanitiesplusdesign/palladio/tree/master/src/js/services 。

源码观察：parseService 识别分隔符、字段类型、空值、唯一值及特殊字符；validationService 检查数字、日期及经纬度字符串，但经纬度分支仅检查纬度范围，不能代替正式 GIS 质量检查。dataService 支持表间关联、匹配统计、多值及层级转换，递归 lookup 并将中央表按 3000 行分批处理，最终累积分析记录并加入 Crossfilter2；3000 是处理批次而非容量上限。多值组合及重复行可能扩大分析数据和内存需求，计数须区分历史对象与展开行。palladioService 注册更新监听、搜索、重置、高亮及状态导入导出；filterService 统一通知更新；componentService 通过 AngularJS scope/$compile 注册及加载组件。loadService 恢复表、链接、布局及视图状态，exportService 提供 SVG 导出。Palladio 主视图切换和筛选联动值得参考，不直接等于同时展示所有视图的 CMV。

候选复用：D01 的导入预览、字段映射、关联匹配统计；D03 的共享筛选状态、视图注册、研究会话恢复及跨视图高亮；D02 的独立关系数据与按需生成分析投影。Crossfilter2 可以作为有限数据集客户端筛选候选，长期规模需评估浏览器内存、数据展开及统计正确性；不作为唯一查询引擎，不以 Palladio 文件替代正式研究数据库。优先复用交互设计与算法思路，是否直接复用代码另行检查许可、依赖及维护成本。

限制：七个独立组件仓库的猜测源码路径及构建配置请求均返回 404，公开网页工具也无法打开地图、关系图及时间轴仓库首页；尚未读取独立组件内部实现，不能推断仓库不存在。未运行官方应用交互、未本地构建、未进行性能测试。后续有必要时取得固定版本组件源码及公开样例，在独立环境评估；不改变现有架构或部署。关联 D01、D02、Q06、Q08。

## Palladio 九仓库源码复查与参考计划（2026-12-15）

状态：已完成静态遍历及参考规划；各新增功能、具体实现、首期范围和选型仍待对应 Q 项确认。用户要求遍历、给出新结论、规划可学习事项、检查冲突并更新项目文件。此次修正上文独立组件源码访问失败的状态。

### 固定检查范围

读取九个默认分支的完整文件树（均未截断），逐文件取得第一方 JS/HTML 全文并扫描职责、函数、模型及相关关键词，共 82 个文件：核心正式源码 32、核心测试 6、未完成组件 14、应用 12、七个独立组件及其测试页面 18。另读取九份 LICENSE 和九份 package.json。重点函数按源码行复查。排除生成的 dist、第三方 vendor/lib、测试中 vendored/bower_components、构建配置、CSS、图片及样例数据文件；不是逐行人工复核全部代码。版本为本次默认分支快照，不保证与线上部署或 app 指定的分支/tag 依赖完全一致。未运行构建、浏览器、测试、容量或依赖安全检查。

| 仓库 | 固定快照 | package.json 版本 |
| --- | --- | --- |
| palladio | [2973f870e2d89be5578c310eee6c9ecd13ffe6d8](https://github.com/humanitiesplusdesign/palladio/tree/2973f870e2d89be5578c310eee6c9ecd13ffe6d8) | 1.3.0 |
| palladio-app | [b074d5b3815baebe66f962801e6978b6b1ca3b9b](https://github.com/humanitiesplusdesign/palladio-app/tree/b074d5b3815baebe66f962801e6978b6b1ca3b9b) | 未声明 |
| palladio-map-component | [3aaf224d120de1466bda9c649afa3a285c799024](https://github.com/humanitiesplusdesign/palladio-map-component/tree/3aaf224d120de1466bda9c649afa3a285c799024) | 1.3.0 |
| palladio-graph-component | [303e2363d85286f9fdfb4a5d6773bc82aab46ea8](https://github.com/humanitiesplusdesign/palladio-graph-component/tree/303e2363d85286f9fdfb4a5d6773bc82aab46ea8) | 1.2.1 |
| palladio-timeline-component | [f977954cbcf27b4f1235e1b2112c054e1fddbc42](https://github.com/humanitiesplusdesign/palladio-timeline-component/tree/f977954cbcf27b4f1235e1b2112c054e1fddbc42) | 1.1.0 |
| palladio-timespan-component | [8bac1c8870b113c5c02a33aa4b0fd1da35f5432b](https://github.com/humanitiesplusdesign/palladio-timespan-component/tree/8bac1c8870b113c5c02a33aa4b0fd1da35f5432b) | 1.2.0 |
| palladio-table-component | [e276567a1d56be9a2689c8d9d85e8dfca73b9c8b](https://github.com/humanitiesplusdesign/palladio-table-component/tree/e276567a1d56be9a2689c8d9d85e8dfca73b9c8b) | 1.2.0 |
| palladio-cards-component | [ca064974a827c0adcbea3ee082bed78840e8a272](https://github.com/humanitiesplusdesign/palladio-cards-component/tree/ca064974a827c0adcbea3ee082bed78840e8a272) | 1.1.0 |
| palladio-facet-component | [863af0f0f261f980810ecee10e24e7ce87f4c251](https://github.com/humanitiesplusdesign/palladio-facet-component/tree/863af0f0f261f980810ecee10e24e7ce87f4c251) | 1.2.0 |

### 全部正式视图的观察

| 组件 | 实际行为与源码 | 候选参考及限制 |
| --- | --- | --- |
| Map | [点/线生成](https://github.com/humanitiesplusdesign/palladio-map-component/blob/3aaf224d120de1466bda9c649afa3a285c799024/palladio-map-view.js#L98-L143)、[两点连线](https://github.com/humanitiesplusdesign/palladio-map-component/blob/3aaf224d120de1466bda9c649afa3a285c799024/palladio-map-view.js#L397-L412)、[不同坐标投影](https://github.com/humanitiesplusdesign/palladio-map-component/blob/3aaf224d120de1466bda9c649afa3a285c799024/palladio-map-view.js#L885-L900)、[GeoJSON 图层](https://github.com/humanitiesplusdesign/palladio-map-component/blob/3aaf224d120de1466bda9c649afa3a285c799024/palladio-map-view.js#L1787-L1810)、[底图](https://github.com/humanitiesplusdesign/palladio-map-component/blob/3aaf224d120de1466bda9c649afa3a285c799024/palladio-map-view.js#L1115-L1140) | 图层排序、点与关系连线、底图配置；保留原版多节点路线和独立历史几何，连线不得冒充实际路线；正式交换须遵循 ADR-0004 |
| Graph | [中心性计算](https://github.com/humanitiesplusdesign/palladio-graph-component/blob/303e2363d85286f9fdfb4a5d6773bc82aab46ea8/palladio-graph-view.js#L115-L150)、[视图状态](https://github.com/humanitiesplusdesign/palladio-graph-component/blob/303e2363d85286f9fdfb4a5d6773bc82aab46ea8/palladio-graph-view.js#L497-L529) | 关系探索、节点筛选及度数、中介中心性、特征向量中心性；指标不代表历史因果、人物重要性或资料可靠性 |
| Timeline | [多段 brush](https://github.com/humanitiesplusdesign/palladio-timeline-component/blob/f977954cbcf27b4f1235e1b2112c054e1fddbc42/palladio-timeline-filter.js#L727-L742)、[状态保存](https://github.com/humanitiesplusdesign/palladio-timeline-component/blob/f977954cbcf27b4f1235e1b2112c054e1fddbc42/palladio-timeline-filter.js#L1345-L1382) | 多个不连续时间区间、聚合与时间粒度显示；查询使用 ADR-0006 的四类匹配语义，禁止以补齐的日期改变历史精度 |
| TimeSpan | [开始/结束/持续期间选择](https://github.com/humanitiesplusdesign/palladio-timespan-component/blob/8bac1c8870b113c5c02a33aa4b0fd1da35f5432b/palladio-partime-filter.js#L322-L365)、[状态保存](https://github.com/humanitiesplusdesign/palladio-timespan-component/blob/8bac1c8870b113c5c02a33aa4b0fd1da35f5432b/palladio-partime-filter.js#L704-L751) | 独立时间角色和区间查询；实际持续与可能发生范围分别显示 |
| Table | [CSV、排序、搜索](https://github.com/humanitiesplusdesign/palladio-table-component/blob/e276567a1d56be9a2689c8d9d85e8dfca73b9c8b/palladio-table-view.js#L78-L174)、[状态](https://github.com/humanitiesplusdesign/palladio-table-component/blob/e276567a1d56be9a2689c8d9d85e8dfca73b9c8b/palladio-table-view.js#L364-L384) | 研究结果表、按对象计数、筛选结果导出；保留来源、版本、ID 与导出条件，界面表不等于正式数据存储 |
| Cards | [字段映射](https://github.com/humanitiesplusdesign/palladio-cards-component/blob/ca064974a827c0adcbea3ee082bed78840e8a272/palladio-list-view.js#L129-L170)、[状态](https://github.com/humanitiesplusdesign/palladio-cards-component/blob/ca064974a827c0adcbea3ee082bed78840e8a272/palladio-list-view.js#L422-L446) | 人物、文献、地图资料卡片、链接与图像；遵循 Q04 文献模型和 Q14 原版内容；外部图像许可与移动端加载另行确认 |
| Facet | [初始和当前计数](https://github.com/humanitiesplusdesign/palladio-facet-component/blob/863af0f0f261f980810ecee10e24e7ce87f4c251/elastic-lists.js#L156-L227)、[状态](https://github.com/humanitiesplusdesign/palladio-facet-component/blob/863af0f0f261f980810ecee10e24e7ce87f4c251/palladio-facet-filter.js#L619-L687) | 分面筛选、当前/总数对比、可撤销筛选；定义统计对象、去重和未知分类 |

七个独立正式视图均有 importState/exportState 及 registerStateFunctions。核心 [注册机制](https://github.com/humanitiesplusdesign/palladio/blob/2973f870e2d89be5578c310eee6c9ecd13ffe6d8/src/js/palladio.js#L174-L203)、[筛选服务](https://github.com/humanitiesplusdesign/palladio/blob/2973f870e2d89be5578c310eee6c9ecd13ffe6d8/src/js/services/filter.js#L1-L61) 和选择视图连接多组件。组件仓库独立，但依赖 AngularJS、D3、Crossfilter、核心服务等共享环境。未完成目录包含 idiograph、duration、histogram、palette、parduration、timespan 及 component template；未发现新增正式历史模型，未完成组件不计入正式组件能力。

### 新增候选规划及验收方向

PALL-01 至 PALL-08 是参考事项编号，不是新 Q 编号。对应 TASKS 中有跟踪项；完整实现范围需用户确认。

| 编号 | 候选方向 | 责任 | 检查方向 |
| --- | --- | --- | --- |
| PALL-01 | 数据导入及质量预览 | D01、阶段01/03、Q10/Q11/Q15 | 原文不变、字段映射、重复、关联缺失、导入确认、失败不进入正式研究资料；详见 D01 |
| PALL-02 | 正式对象与分析数据分离 | D02、Q02-S10、Q04/Q10/Q15 | 多值和跨表关联不构造虚假关系；原对象 ID、版本、来源、数量可追溯；详见 D02 |
| PALL-03 | 共享筛选状态和分面统计 | Q06/Q08、D03、Q15 | 图层、表格、图和时间筛选结果一致；清除单项或全部筛选；对象去重、未知值、初始/当前计数；视图切换不丢业务筛选 |
| PALL-04 | 时间区间与关系探索 | Q05/Q06/Q08/Q15 | 多区间组合、开始/结束/期间、四类时间匹配、独立路线节点、关系方向及来源；PC/移动端分别设计 |
| PALL-05 | 可复现研究会话及状态接口 | Q02-S10、Q06/Q07/Q08/Q10/Q15 | 稳定视图标识、数据发布/修订版本、过滤条件、视图配置、模式版本；恢复相同研究结果；旧配置兼容、缺组件提示、历史资料不被覆盖 |
| PALL-06 | 研究结果及外部工具交换 | Q01/Q04/Q08/Q10/Q14/Q15 | 评估 CSV/TSV、GeoJSON、SVG 与独立 Palladio 分析文件；导出带来源与筛选条件，发布版本可复查；外部数据导入不自动变成作者确认资料 |
| PALL-07 | 组件复用及本地运行评估 | Q02-S10、Q05/Q07/Q08/Q09/Q12/Q15 | 独立环境公开样例与基线脱敏数据；依赖、许可证、浏览器、触控和可维护性；默认不引入旧框架；独立工具对接与自研方案比较 |
| PALL-08 | 数据展开、筛选与性能风险 | D04、Q10–Q12/Q15 | 记录量、关系展开倍数、内存、筛选延迟、快速连续筛选、网络失败和恢复；不以内部处理批次当容量指标 |

研究会话设计参考核心 [项目导出](https://github.com/humanitiesplusdesign/palladio/blob/2973f870e2d89be5578c310eee6c9ecd13ffe6d8/src/components/palladio-data-download/palladio-data-download.js#L20-L83) 与 [恢复](https://github.com/humanitiesplusdesign/palladio/blob/2973f870e2d89be5578c310eee6c9ecd13ffe6d8/src/js/services/load.js#L9-L105)。Palladio 将 files、links、layout、metadata、vis 和 version 写进同一 JSON，URL 来源可只保存地址、恢复时重新下载；视图恢复按 type 和注册顺序。应学习数据与视图状态分项及恢复机制，但本项目候选方案将研究数据和会话分别管理，会话引用确定的数据版本，视图按稳定实例标识恢复，不按注册顺序猜测，不把变化中的 URL 当作可复现快照。历史记录、发布版本、会话配置是不同对象。

### 冲突核对及选型限制

- ADR-0001/0003：参考结果归现有 D01/D02/D03/D04 和 TASKS，未新增正式需求、ADR 或代码目录。正式选型仍逐项确认。
- ADR-0002：公共业务筛选可共用，PC 和移动端布局独立；Palladio 原桌面布局、鼠标 brush 和旧 AngularJS 依赖不直接继承。
- ADR-0004：GeoJSON 标准交换、坐标参考系及原始几何保持；Palladio 的纬经度输入、内部点线表示及有限坐标检查须经适配，外部底图费用与联网需求另行验证。
- ADR-0005：独立历史对象、永久对象 ID、关系类型及来源保留；序号生成 ID、表连接复制行和笛卡尔积只可作为分析实现参考。
- ADR-0006：EDTF、历法、时间精度、四类匹配、分期及关系有效期间继续生效。Palladio 日期转换及视觉筛选不得替代历史时间模型。
- Q04.01：保留独立文献、版本、片段、记载与观点；本轮未发现专用来源及学术争议模型，SPARQL/表格/链接只作为输入与展示渠道。Q04 继续讨论。
- D01：研究维护、修订、发布及撤回分别管理。Palladio 项目文件、视图状态及数据清理并不提供这些完整业务流程。
- Q14：原版内容、分期路径、图层及交互保留范围仍按 Q14 确认；参考组件不替代原作者设计。首期零新增服务费用及当前专题范围保持不变。

九份固定版本 LICENSE 均为 BSD 3-Clause License（Stanford University 2019）；后续实际复制代码或分发时保留版权、许可条件、免责声明并核查第三方依赖及数据/地图素材许可。开源许可不代表无运行费用或无维护成本。应用依赖 [package.json](https://github.com/humanitiesplusdesign/palladio-app/blob/b074d5b3815baebe66f962801e6978b6b1ca3b9b/package.json#L11-L22) 与核心 package.json 所列 AngularJS 1.5.x、D3 3.5.x、Leaflet 0.7.x、Crossfilter2 1.4.x，均未在本项目选型。优先参考设计及独立本地分析工具交换，直接集成只在 Q07/Q08 测试和比较后决定。

结论：采用 Palladio 的研究工具思路作为候选参考，无需修改 Q01–Q03 已确认方向或 Q04.01。所有新增规划均待相关 Q 项确认；无已执行的运行测试，无集成或线上变更。详细数据限制见 D01/D02，性能见 D04。

## Q05 地图引擎与图层功能

### Q05.01 地图引擎选型：Leaflet 与 MapLibre GL JS

状态：总体方向已确认（2026-12-15）。用户答复「C」。正式引擎替换仍以专项测试通过为条件。

原版检查：固定基线 site/index.html（b67eb22ed080363bb19986bfa6769d52c1e20108）开头内嵌 Leaflet 1.9.4 CSS；63500–63575 行布哈拉保护国边界使用 GeoJSON LineString、经纬度轴序；63955–64020 行使用 L.geoJSON、L.circleMarker、L.divIcon、L.marker 及图层组加载边界、节点、箭头和地标；64065–64105 行按年份和分期添加/移除图层对象。上述为源码观察，未验证实际浏览器行为或历史几何准确性。

候选 A：延续 Leaflet，优先复用原版地图代码。B：直接采用 MapLibre GL JS 重建地图功能。C（用户确认）：优先选择 MapLibre GL JS，使用同一份原版实际数据与 Leaflet 进行专项对比测试，满足已确认需求及验收条件后正式替换；公共历史模型、业务筛选与地图渲染分离，保留地图引擎独立接口。不要求长期维护双引擎，不预先认定 MapLibre GL JS 在全部场景性能更高。未确认具体引擎版本、底图服务或付费资源。沿用 ADR-0002、0004–0007、Q01 零新增费用约束；PALL-07 参考规划继续独立跟踪。

参考：RFC 7946（https://www.rfc-editor.org/rfc/rfc7946.html）、Leaflet API（https://leafletjs.com/reference.html）、MapLibre GL JS 文档（https://maplibre.org/maplibre-gl-js/docs/）及 MapLibre Style Specification（https://maplibre.org/maplibre-style-spec/）。两者可读取 GeoJSON；MapLibre GL JS 原生支持矢量瓦片和样式表达式，Leaflet 原生支持 SVG/Canvas 及栅格瓦片。实际设备兼容、资源费用、渲染正确性和性能待测试。

后续归属：阶段02/04、Q05–Q09、Q10–Q12、Q14/Q15、D04、PALL-07。以同一数据版本、范围、底图条件及设备进行比较，核对路线、边界、方向箭头、节点、标记、弹窗、时间筛选、四种语言、图层切换和移动端；记录加载时间、内存、交互帧率及显示正确性。具体测试环境、设备、数据规模、验收阈值及失败处理待 Specs。测试未通过时保留 Leaflet 候选并复查原因，正式替换及发布另行确认。当前未执行运行测试、迁移、业务实现或部署。

### Q05.02 图层组织与专题扩展

状态：总体方向已确认（2026-12-15）。用户答复「C」。

原版检查：固定基线 site/index.html（b67eb22ed080363bb19986bfa6769d52c1e20108）63995–64065 行，presetLayers 定义12个图层 britL、rusL、planL、antL、tradeL、cultL、markerLayer、periodLayer、ncLayer、nodeLayer、arrowLayer、boundaryL，以及 all、none、military、economic、cultural 预设。军事9层、经济2层、文化5层。toggleLayer 和 presetLayers 直接控制 Leaflet 图层及复选框。该观察仅对应代码中的预设，不代表节点已按专题严格过滤；原版 addWaypointsForRoutes 将普通及贸易路线节点加入共同 nodeLayer（63955–64020 行）。实际筛选和显示效果仍须核对。

候选 A：保留原图层与固定代码预设。B：首期建立用户自由配置的可视化专题编辑器。C（用户确认）：保留原版12个逻辑图层及专题预设，将图层、专题配置与具体引擎及正式历史对象分离；通过受控配置扩展新专题和图层组合，多个专题可引用同一历史对象，不重复创建对象。首期服务原作者研究，不要求可视化专题编辑器或通用研究平台；逻辑图层不强制与 MapLibre 样式图层一一对应。Q05.01 引擎专项测试条件不变。具体制图样式另行讨论；专题与历史时间筛选的组合规则交 Q06，原版功能保留验收交 Q14/Q15。

参考：Source（数据源）、Layer（图层）、Layer Group（图层组）、Thematic Mapping（专题制图）；MapLibre Style Specification 的 sources、layers、filter、layout.visibility、minzoom/maxzoom（https://maplibre.org/maplibre-style-spec/）。专题预设是本项目配置能力，不视为该规范定义的原生图层组。

后续归属：阶段02/04、Q05/Q06/Q08/Q10/Q11/Q14/Q15、Q02-S10、PALL-03/07。定义稳定逻辑图层标识、专题配置、数据来源、样式映射、图层顺序、可见性及共享筛选接口；检查12个逻辑图层、全部/关闭及三种预设、单层切换、节点/箭头与路线的关联、多个专题共享对象、统计去重、语言切换与配置扩展；检查原版经济预设共享节点可能显示其他路线节点的问题，具体预期由 Q06/Q14 确认。未确定配置文件格式、引擎样式层数量、专题编辑器或最终显示规则，未执行运行测试或修改业务代码。

### Q05.03 底图来源与历史制图体系

状态：总体方向已确认（2026-12-15）。用户认为原版五种底图的组织不够专业，经调整候选方案后答复「C」。

候选 A：继续原版五种服务。B：完全自行制作底图。C（用户确认）：采用开放基础地理数据统一制图，以自然地理模式为默认，提供地形分析和现代参考模式；现代行政边界及道路按研究用途显示，历史疆域、历史地名和历史原图作为独立研究图层。二维与三维共用底图配置、历史研究图层和地形接口。原版五种服务及配置保留作迁移参考，不要求全部继续公开。历史疆域依据独立时间及来源，不将现代国界当作历史疆域；现代 DEM 不代表历史时期完整地貌。Natural Earth、OSM、Protomaps/PMTiles 为待验证数据及供应候选，不在此选定数据版本、托管商、具体样式或许可范围。沿用 ADR-0004、Q05.01/02/04 及零新增服务费用条件。

原版检查：固定基线 site/index.html（b67eb22ed080363bb19986bfa6769d52c1e20108）62553–62586 行，OSM、OpenTopoMap、CARTO Positron、Esri NatGeo、天地图均通过 L.tileLayer 请求已绘制的栅格瓦片；天地图通过 L.layerGroup 合并 vec_w 与 cva_w，默认为天地图。switchBasemap 移除原底图并加载新底图，调整最大缩放级别。63961–63968 行使用 L.geoJSON 加载独立历史边界，调用 processRoute 加载历史路线。所查底图接口未提供客户端可解码的 DEM；OpenTopoMap 服务端使用 OSM 与高程数据制作地形图，但原版接收的是绘制后的 PNG。未全量扫描所有地形相关文字和代码、未运行浏览器或核验外部服务当前可用性、额度及授权。原密钥不复制到讨论记录。

参考：OpenTopoMap 官方说明 https://opentopomap.org/ 、https://services.opentopomap.org/about ；底图与地形数据源独立。Natural Earth https://www.naturalearthdata.com/ 、Protomaps https://docs.protomaps.com/ 、TileJSON https://github.com/mapbox/tilejson-spec 、OGC WMTS https://www.ogc.org/standard/wmts/ 为参考；具体技术版本待选。

后续归属：阶段02/04、Q01/Q05/Q06/Q09/Q10–Q12/Q14/Q15、D04。定义基础地理数据、制图样式、地图模式、来源版本、许可及署名、缩放范围、坐标基准、现代与历史要素区分、服务失败和替换机制。比较外部服务及自主托管的实际费用、文件容量、访问情况和维护成本；验收同一历史对象跨底图/二维三维模式保持 ID、时间、专题、选择状态及几何，默认自然地理、现代边界按需显示，历史原图和疆域独立加载。具体数据、样式及服务名单待 Specs；未运行地图、测试或实施迁移。

### Q05.04 二维与三维地形切换（必要需求已确认）

用户答复「纳入这个是必要的需求原始的底图有用到他们的什么呢代码怎么呈现出来的」，明确将三维地形能力纳入项目必要需求。结合上一轮讨论，范围为共享 Q01–Q04 历史数据与公共地图接口的二维/三维地形切换（2.5D），不是另建完整三维研究系统；复杂场景重建、独立三维引擎等暂为扩展候选，未获实施授权。

MapLibre GL JS 可通过 raster-dem 数据源和 setTerrain 构建三维地形，底图、历史图层与高程数据分别管理。参考官方 https://maplibre.org/maplibre-gl-js/docs/examples/3d-terrain/ 、https://maplibre.org/maplibre-style-spec/sources/#raster-dem 、https://maplibre.org/maplibre-style-spec/terrain/ 。高程数据来源、测量时间、水平/垂直基准、分辨率、覆盖、授权、编码、地形夸张及历史地貌差异待设计和核对；缺失或现代数据不得冒充历史实测高度。二维历史路线贴合地形的显示派生结果不改变原始几何、来源、历史时间或对象身份。

后续归属：阶段02/04、Q01/Q05/Q06/Q09/Q10–Q12/Q14/Q15、D04。纳入 Q05.01 引擎专项验收：原版数据在二维与三维地形中正确显示，切换保持已选对象、历史时间、专题与图层状态；核对地形遮挡、标签、路线节点及历史边界、相机状态、地形夸张说明、DEM 缺失和网络失败的二维回退、PC/Android/iOS 兼容性、性能及零新增服务费用。首期必要能力明确，具体 DEM 选型、范围、交互、测试阈值及部署待 Specs。未实现、未运行测试；Q05.03 底图总体方向已确认，Q05.04 具体地形方案 C 已确认（2026-12-16），用户答复「C」。

原版案例：b67eb22ed080363bb19986bfa6769d52c1e20108 的 site/index.html 43793–43804 行，moorcroft_travels 列城节点 lat=34.16、lon=77.58，包含历史活动与文献，未设独立高程字段。该观察限于所查节点；未读取实际 DEM 值。此前图像和地形剖面为参考及模拟，不代表实际计算结果。

候选 A：单一固定 DEM。B：全区域统一高分辨率并全面修正历史地貌。C（用户确认）：高程数据按区域与显示级别配置，总览采用较低分辨率、局部按需采用较高分辨率；统一高程数据源接口，现代 DEM 推算高程与历史实测高程独立记录，保留来源、年代、基准、精度及未知状态；地形加载失败回退二维，历史地貌按研究需要扩展。不因地形贴合或派生高程改变正式历史几何。不同分辨率衔接、数据覆盖、缓存、精度及垂直基准转换规则待 Specs。Copernicus DEM GLO-30/GLO-90、SRTM 为候选资料，未选定数据集、版本、服务商、托管方式或免费额度。参考 https://dataspace.copernicus.eu/explore-data/data-collections/copernicus-contributing-missions/collections-description/COP-DEM 、https://www.earthdata.nasa.gov/data/instruments/srtm 。

新增检查：总览与局部切换时地形连续性、采样来源与分辨率标识、现代派生高程与历史实测高程区分、无数据状态、二维回退、资源体积、移动端性能及费用。沿用前述 Q05.04 责任归属，具体技术与阈值待 Specs。未下载 DEM、运行地形计算或实现三维地图。

### Q05.05 历史专题制图与视觉编码

状态：总体方向已确认（2026-12-16）。用户答复「我觉得C方案除了第一个的其他方案可以留，然后重新设计一套标准做好规范」。此前用户指出原版线条观感混乱。修订 C 的第一项：重新设计制图视觉规则，不要求保留原版视觉规则或其具体视觉编码；其余 C 项保留。

原版检查：固定基线 site/index.html（b67eb22ed080363bb19986bfa6769d52c1e20108）62869–62874 行，processRoute 根据 type 决定 dashArray 和 weight，颜色取 r.color，opacity 为0.85。planned_uncompleted 为15,8，antecedent 为8,6，trade 为8,5，cultural 为4,6，其余实线；前史线宽2，贸易2.5，其余3.5。32781–32815 行 trade_orenburg_bukhara 使用 color #D4A017、type trade、三个经纬度坐标。63995–64020 行 addMarkers 使用固定 emoji 图标表；分期标记有渲染坐标偏移。未发现所查绘制函数附有专业制图规范的说明，不推断原作者完全未参考标准。原版线型和颜色的可区分程度仍需实际地图及设备测试。

修订 C（用户确认）：在完整保留原始研究数据、历史分类、几何、对象身份、文献、原始参数及功能语义的前提下，重新设计历史专题制图规则。原版色值、线型、线宽、图标、排版及其对应视觉编码仅作迁移参考，不作为新样式或像素复刻要求。历史事实、分类及关联的调整仍遵循 ADR-0004–0007 与 D01，制图设计不擅自改写研究资料。保留 C 的其余四项：独立标准制图配置；图例与地图由同一套样式规则生成或关联；二维/三维统一业务含义并适配显示；色觉差异及移动端适配。

规范编写范围（具体参数和验收阈值待 Specs）：(1) 视觉变量及分类映射，颜色、线型、线宽、透明度、点和面符号、箭头；(2) 视觉层次，底图、历史对象、选择及高亮；(3) 比例尺相关渲染、地图综合及标注避让，路线重叠、密集区域与缩放；(4) 时间、专题和选择状态的显示规则，与 Q06 共享业务筛选；(5) 图例与样式同源、版本及配置校验；(6) 二维/三维、PC/移动端、四种语言及色觉差异适配；(7) 原始几何与渲染几何分离，偏移、抽稀及视觉简化不改变历史数据；(8) 使用原版真实路线、标记及历史边界组成测试样本，记录显示正确性、可区分性、可读性、遮挡和性能。具体样式设计需按研究场景比较，不预先固定某种配色或线型，也不以模拟示意代替真实地图测试。

参考：Visual Variables（视觉变量）、Visual Hierarchy（视觉层次）、Cartographic Generalization（地图综合）、Scale-dependent Rendering（比例尺相关渲染）；MapLibre Style Specification https://maplibre.org/maplibre-style-spec/ ；OGC SLD https://www.ogc.org/standard/sld/ 及 Symbology Encoding https://www.ogc.org/standard/se/ 作为开放样式规范参考；WCAG 2.2 https://www.w3.org/TR/WCAG22/ 的 1.4.1 Use of Color 与 1.4.11 Non-text Contrast 作为适用范围内的无障碍设计参考，不直接等同历史地图专业制图规范。

后续归属：阶段02/04、Q05/Q06/Q08/Q09/Q14/Q15、D04。独立编写历史专题制图 Specs，检查与 Q05.01–04、ADR-0002/0004–0007 的一致性；Q06 承接筛选、选中及多视图联动，Q09 承接设备与语言适配，Q14/Q15 验收原研究数据与功能保持、新视觉规范及实际地图。当前仅确认重新设计方向、规范范围和任务归属；具体制图参数、标准映射、真实地图验证、业务代码及部署均未完成。

### Q05.06 路线动态推演与历史时间重建

状态：总体方向已确认。用户答复「C」。

原版检查：固定基线 site/index.html（b67eb22ed080363bb19986bfa6769d52c1e20108）64121–64165 行，animateRoute 按相邻坐标距离计算插值步数（每段至少8步，约15km一步），经纬度线性插值，stepAnimation 以 Math.round(500/animSpeed) 毫秒间隔推进，支持多实例播放，不读取历史时间。32826–32848 行 trade_bombay_bushire 记录1763–1828年及孟买、布什尔两个坐标，未记录单次航行日期和完整航迹；路线范围不能当作单次航行持续时间。此前交互为原坐标插值示意，未加载真实海岸线、未运行原版动画。

候选 A：保留空间推演。B：强制历史时间驱动。C（用户确认）：保留空间演示与多路线播放；在历史资料足够时支持独立的历史时间推演及多路线共同时间基准。空间进度同步属于演示，不等同历史同时发生；历史时间沿用 ADR-0006/EDTF、节点独立时间及不确定性规则，未知日期保持未知，不为动画补造日期、速度、实际轨迹或地点。贸易路线有效期间不解释为一次旅行。区分已知位置、插值及未知状态；不以动画插值改写原始几何。二维与三维共用业务状态，适配渲染。具体插值算法、暂停、速度、播放控件及时间轴联动交 Q06，Q08/Q09 组件及终端适配，Q14/Q15 原版功能及验收。参考 OGC Moving Features JSON（https://www.ogc.org/standard/movingfeatures/）、Temporal Interpolation、Trajectory；具体交换规范适用性待 Specs。

后续归属：阶段02/04、Q03/Q05/Q06/Q08/Q09/Q14/Q15、D04。定义空间与时间两种推演的模式标识、数据条件、同步规则、估算/未知显示、路线和节点身份、插值和多实例资源管理；检查贸易路线范围、未知及不确定日期、独立节点时间、多路线同一历史时刻、二维三维切换、原始几何保持、暂停/停止、筛选状态、移动端及性能。未实现业务代码、未完成运行测试。

### Q05.07 历史原图的地理配准与叠加

状态：2026-12-26 用户确认内置 Allmaps 配准核心，保留 QGIS 专业处理及独立校验。原答 C 优先外部配准，本次调整计算位置，仍不要求首期交付完整在线编辑器。

原版检查：固定基线 site/index.html（b67eb22ed080363bb19986bfa6769d52c1e20108）63541–63571 行希瓦保护国边界（1873）为四个坐标组成的 GeoJSON LineString；62555–62578 行底图为外部栅格瓦片，63961–63964 行通过 L.geoJSON 显示历史边界。上述范围无历史原图地理配准相关代码，未全量核查其他代码，也未核实边界与历史原图的对应关系。

原候选 A 仅查阅原图，B 首期自建在线工具，C 外部配准后导入。采用[开源复用原则](../../engineering/reuse.md#选择顺序)后，已有控制点即可在平台内调用 [Allmaps Transform](https://docs.allmaps.org/packages/transform) 完成坐标转换。优先兼容 IIIF 配准标注，继续接收外部配准成果。计算与渲染分离，避免因地图引擎限制重复开发算法。

平台支持独立查阅原图、叠加配准图、透明度对照及文献关联。保留原始地图及独立配准衍生文件，记录来源、版本、授权、地图制作时间和内容所指时间、坐标参考系、控制点、转换方法、参数、误差及适用范围。未经配准的原图不作为精确地理叠加；配准结果不自动改写原始历史几何，也不等同历史地理准确性。预留在线配准编辑扩展接口，不要求首期开发。沿用 Q01–Q04、Q05.03–05 及零新增服务费用原则。

参考：Georeferencing（地理配准）、Ground Control Point（地面控制点）、Raster Overlay（栅格叠加）；QGIS Georeferencer（https://docs.qgis.org/latest/en/docs/user_manual/working_with_raster/georeferencer.html）、OGC GeoTIFF（https://www.ogc.org/standard/geotiff/）、MapLibre Style Specification 的 image/raster sources（https://maplibre.org/maplibre-style-spec/sources/）。具体导入格式、转换方法、配准误差要求及瓦片生成方式待 Specs，IIIF 与 Q04 文献模型衔接。

验证顺序：二维先验证 [Allmaps MapLibre 图层](https://docs.allmaps.org/packages/maplibre)。三维单独验证倾斜视角与地形贴合，若不兼容则适配或重构渲染层。无法可靠叠加时提示原因并允许返回二维或原图。用同一坐标系、控制点和可比转换方法与 QGIS 对照，按[主项目回验](../../engineering/workflow.md#主项目回验)用未参与拟合的检查点核查误差，两工具结果一致也须独立核验。

后续归属：阶段02/04、Q01/Q03/Q04/Q05/Q06/Q09/Q10–Q12/Q14/Q15、D01/D04。核查历史地图资源、许可和成本，定义原图与派生图的关联、元数据、导入校验、坐标转换、图层透明度、独立显示及对照、时间筛选和误差提示；验收配准图与现代参考底图对齐情况、原图可追溯、历史几何保持、二维三维适配、移动端和加载失败处理。未选定地图资料、未完成实际配准、未实施或部署。

### Q05.08 地图视野、定位及研究区域配置

状态：自动配置优先与受约束人工调整的方向已由用户明确。用户答复「原作者估计自己没意识到这个，这个人为一个一个改工程量太大了，按标准自动配置就行如果要单独修改必须要按标准给用户有限调整空间，你说的C是不是这个意思」。修订 C，明确自动配置优先；保留项目级研究范围配置、按对象类型定位、二维三维视野保持及研究视图保存恢复的候选能力。

原版检查：固定基线 site/index.html（b67eb22ed080363bb19986bfa6769d52c1e20108）62565–62578 行初始化中心 [35,55]、缩放4，底图切换调整最大缩放；64021、64107 行总览 fitBounds([[20,40],[50,92]])；64266 行地点定位 setView([lat,lon],8)，64288 行路线定位 fitBounds(line.getBounds(),{padding:[80,80],maxZoom:10})。原版已具备根据路线范围自动定位的能力，研究总览范围和部分定位参数写在程序中。不推断原作者的个人认知。

修订 C：由公共规则根据有效空间数据、研究范围、对象类型、窗口尺寸及地图模式自动计算初始视野、对象定位范围、中心和缩放等参数；无须逐个对象手工配置。原版总览范围作为当前专题的迁移参考，可作为经过校验的项目级配置，不强制每个项目采用固定范围。允许用户在统一规范下有限调整，明确可配置项、合法取值、默认值、优先级、校验、恢复默认及权限；单独调整不改写历史对象坐标，不允许绕过公共约束。具体人工调整范围、权限角色、默认值及保存方式待 Specs。二维三维切换尽量保持当前研究对象及区域，不要求不同投影及设备逐像素一致；研究视图保存恢复与 Q06/PALL-05 衔接。

参考：RFC 7946 第5节 bbox（https://www.rfc-editor.org/rfc/rfc7946.html#section-5），Bounding Box、Viewport、Camera、fitBounds。RFC 7946 规定空间范围表达，不规定地图相机自动配置或用户调整策略；后者由项目制图与交互规范定义。应处理空数据、无坐标、单点、异常/离群位置、跨反经线、屏幕尺寸及二维三维视野差异；不自动排除有效研究对象或改写其数据，具体规则待验证。

后续归属：阶段02/04、Q01/Q05/Q06/Q09/Q14/Q15、D04、PALL-05。制定自动视野计算与受约束配置规范，检查批量新增历史对象无需逐条设置视野、总览和对象定位、有效数据范围、异常/空数据、人工调整校验、恢复默认、二维三维及终端适配、视图恢复。未确定具体数值、算法、用户权限及配置形式，未实现或运行测试。Q05.08 其余视图保存等细节待后续相关问题确认。

### Q05.09 历史事件的空间表达

状态：总体方向已确认。用户答复「C，你这个例子多年历史事件用虚线确实误导太大了，那按照C的标准合理的空间表达示意是什么呢」。所举欧洲革命案例在原版记录中为同一年不同月份；跨年事件组适用相同原则。

原版检查：固定基线 site/index.html（b67eb22ed080363bb19986bfa6769d52c1e20108）62902–62941 行 flyToEvent 对 locs 逐个定位，绘制半径50000米高亮圆及相邻地点虚线；loc.bounds 绘制矩形，单点 loc 使用指定 radius 或默认80000米圆。上述为辅助图形，不能直接视为实际事件影响区、疆域或移动路线。62961 行 GLOBAL_EVENTS 中1820年欧洲革命记录马德里（-3.7,40.42，1月）、那不勒斯（14.27,40.85，7月）、里斯本（-9.14,38.72，8月）。原版将这些地点列在同一事件组，未提供连接三地的实际移动轨迹；不以该数组顺序推定因果、传播或移动关系。地点及日期为原版记载，未独立核实其历史准确性。

候选 A：沿用原版自动连线。B：移除全部辅助图形。C（用户确认）：基于明确的空间关系自动选择表达方式，将历史几何与定位、高亮等临时辅助图形分离；单地点用 Point，多地点可用 MultiPoint 或关联独立地点对象，具有实际路线资料时才使用 LineString，确认区域几何时才使用 Polygon/MultiPolygon。按实际对象类型及关系确定，不强制一个事件组使用单一几何或固定的点线面类型。事件组的成员和时间次序由关系及时间轴表达，不自动连接地点，不自动生成历史影响范围或因果关系；定位圆、包围矩形、选择高亮如需显示，应明确为辅助显示，且不修改历史几何。不同年份及不同时间精度按 ADR-0006 处理，地点未知保留未知。允许统一规范内有限显示调整（Q05.08）；禁止由样式配置改变历史事实。示意使用原版三地点分别标记、时间轴列出各月记录，现代底图仅作位置参考，不代表1820年疆域。实际符号样式、交互及关联结构待 Specs/Q06。

参考：RFC 7946 GeoJSON（https://www.rfc-editor.org/rfc/rfc7946.html）第3节几何类型、第5节 bbox；Point、MultiPoint、LineString、Polygon、MultiPolygon、事件与地点关联、临时高亮。GeoJSON 定义几何表达，不自动判定历史语义。沿用 ADR-0004–0007、Q05.05/08。

后续归属：阶段02/04、Q01–Q06、Q08/Q09/Q14/Q15、D04。定义空间关系与几何类型的映射、事件组与成员、时间顺序、辅助图层、未知地点、选择与联动规则；使用1820年欧洲革命及跨年多地点案例验证不产生虚假路线、范围、因果及传播关系；检查单点、多点、实际路线、已知区域、辅助图形、二维三维、移动端、原始资料与几何保持。具体样式、显示调整范围和数据格式待 Specs；未修改原版历史数据、业务代码或运行地图测试。

Q05.09 交互衔接补充：用户询问三个地点如何关联以及关联信息在哪里查看。已说明关联语义由 Q02/Q04 决定，时间顺序由 Q03 决定，地图表达由 Q05 决定，关联面板、选择联动、信息位置和实际界面规范交 Q06/Specs。使用1820年欧洲革命原版记录示意事件组标题、三个地点、关联事件列表、选中高亮、关联类型及未知因果/传播关系。示意尚未获得正式交互方案确认，保留为 Q06 候选，不作为已实现功能。

### Q05 标准引用及术语维护核对（阶段性）

已核对 Q01–Q04 的 ADR、Q05.01–Q05.09 讨论记录及 Specs 索引。按已确认方向补充 glossary.md 中 Q01/Q02/Q05 的术语，未改变已有定义及决策。RFC 7946 是已确认空间交换标准；MapLibre Style Specification、OGC SLD/SE、WMTS、GeoTIFF、OGC Moving Features、WCAG 2.2 等为相应范围内参考规范，具体实现版本、适用条款、选型与符合性检查待后续 Specs，不声明全面符合。Q05.01–09 的标准及方法与源码检查见各节；原有引用尚未逐条在线重新核验。新增术语与标准引用随确认同步核对，未形成正式 Specs 的事项由 TASKS 继续跟踪。

### Q05.10 地图投影与全球视图

状态：总体方向已确认。用户答复「C」。

原版检查：固定基线 site/index.html（b67eb22ed080363bb19986bfa6769d52c1e20108）62567 行 L.map('map',{zoomControl:false,maxZoom:10}).setView([35,55],4) 未指定 CRS；62555–62578 行使用常规地图瓦片及缩放限制。Leaflet 1.9.4 默认 CRS 为 EPSG:3857。上述检查限于相关初始化和底图代码，未运行浏览器。

候选 A：仅平面视图。B：以地球视图为默认。C（用户确认）：区域平面地图为默认研究视图，地球视图作为全球历史背景研究的辅助能力；投影按场景配置，保留其他投影的扩展接口。两种视图共用历史对象、WGS 84/OGC CRS84 交换坐标、时间、文献、专题及选择状态，不以显示投影改变原始历史几何。地图投影与三维地形为独立能力；具体组合取决于正式引擎版本和测试，不承诺所有投影与地形组合可用。沿用 Q05.01 比较测试、Q05.03 底图、Q05.04 地形及 Q05.08 自动视野规则，人工配置受统一规范约束。地图投影带来的面积、距离与形状变形不得直接解释为历史地理关系；测量及空间分析使用适合的算法和坐标参考系。

参考：Projection（地图投影）、Web Mercator（网络墨卡托投影，EPSG:3857）、Globe（地球视图）；Leaflet 1.9.4 API https://leafletjs.com/reference.html#map-crs 、EPSG:3857 https://epsg.org/crs_3857/WGS-84-Pseudo-Mercator.html 、MapLibre Style Specification https://maplibre.org/maplibre-style-spec/projection/ 、RFC 7946 https://www.rfc-editor.org/rfc/rfc7946.html 。具体引擎版本及支持矩阵待 Specs；本次未重新联网核实各参考版本。

后续归属：阶段02/04、Q01/Q05/Q06/Q09/Q14/Q15、D04。检查默认区域平面、全球地球视图、跨反经线、高纬区域、坐标转换、底图与投影兼容、地形组合、相机及选择状态保持、移动端性能与失败回退；不修改原始坐标。正式引擎及投影组合、支持范围、相机参数和性能阈值待专项测试及 Specs。未实现、未运行测试。

### Q05 阶段性覆盖核对（待用户总体确认）

已确认 Q05.01–10 十项总体方向，具体实施均未完成。现有任务分别承接引擎、图层、底图、地形、制图、推演、配准、视野、事件空间表达和投影。待 Q06 承接地图与时间轴、事件、人物、文献联动、选择、高亮、配对关系、研究视图保存、播放控件；Q09 承接设备及浏览器支持、输入方式与布局；Q14 核对原版地图操作、历史分期、图层、关联功能、历史地图查阅及四种语言的完整保留/调整范围；Q15 制定真实数据和终端验收；Q10–12 承接数据存储、服务与发布。未预先决定其他主题的具体方案。原版历史内容、来源及正式空间几何保持，原版视觉编码及五种底图供应配置仅作迁移参考；辅助线、定位圆不得成为正式历史几何。新增地形、全球视图及历史原图叠加按已确认方向进入专项测试，零新增服务费用及公共接口约束保持。与 ADR-0002/0004–0007 的已确认方向无已知原则冲突；具体兼容性、数据准确性、资源许可、运行性能、正式选型及原版全功能覆盖仍待对应任务核查。此次核对限于已记录事项及此前相关源码检查，不宣称全量功能运行测试或标准符合性检查。Q05 尚未总体确认结束，不创建 Accepted ADR；待用户确认后更新 ADR 及各索引。

### Q05 总体方向已确认（2026-12-16）

用户回复「确认」，接受 Q05.01–10 总体方向及阶段回顾，建立 [ADR-0008](../../adr/0008-map-engine-and-cartography.md)，进入 Q06。此前覆盖核对、各项原始答复、标准引用及未执行任务全部保留。Q05 总体讨论结束不表示正式引擎选型、详细 Specs、迁移、测试或部署完成。Q06 继续逐项讨论时空及关联视图联动。

## Q06 时空与关联视图联动

### Q06.01 多视图联动机制

状态：总体方向已确认（2026-12-16）。用户答复「C」。

原版检查：固定基线 site/index.html（b67eb22ed080363bb19986bfa6769d52c1e20108）64073–64088 行 applyFilter 读取年份输入，分别筛选路线、贸易、文化、地标、节点和箭头，更新计数及全球事件面板；64072 行 togglePeriod 调用 syncYearInputs、applyFilter、renderOverview、filterLegend。原版具备部分联动，具体筛选逻辑与各界面和 Leaflet 对象直接结合。未执行运行测试。

候选 A：各组件独立筛选、局部联动。B：全部共享且强制同步。C（用户确认）：公共筛选及关联规则统一管理，各视图依据业务关系响应，允许局部筛选和独立研究对照，明确全局与局部作用范围；公共查询与视图组件分离，统一扩展接口。沿用 ADR-0004–0008 的空间、对象、时间、文献及地图规则，不把所有对象强制按同一日期字段判断；不因显示关系产生新历史事实。具体筛选优先级、时间角色、选择与高亮、状态保存和交互方式待后续 Q06/Specs；Q07 确定技术及状态管理实现，Q08/Q09 确定组件及设备适配。

参考：Coordinated Multiple Views（CMV，协调多视图），Jonathan C. Roberts (2007), State of the Art: Coordinated & Multiple Views in Exploratory Visualization, https://kar.kent.ac.uk/14569/ ；Brushing and Linking（刷选与联动）；Shared Filter State（共享筛选状态）；Palladio 官方 Timeline/Timespan/Facet 示例 https://hdlab.stanford.edu/palladio/tutorials/timeline/ 、https://hdlab.stanford.edu/palladio/tutorials/timespan/ 、https://hdlab.stanford.edu/palladio/tutorials/table/ 。CMV 为学术方法，Palladio 为实现参考，非强制技术标准；本项目全局/局部规则需独立设计，PALL-03/05/07 继续跟踪。

后续归属：阶段02/04、Q03–Q09/Q14/Q15、D04、PALL-03/05/07。定义公共筛选与关联查询接口、全局和局部状态及作用范围、对象身份、各视图映射、结果计数及空状态、选择与筛选区分、独立对照、终端适配；用真实原版数据检查各视图一致性、局部筛选不意外改变其他视图、无定位对象可读、不同时间角色及未知状态、语言切换、扩展与性能。未确定状态管理框架、详细界面或算法，未实施或运行测试。

### Q06.02 专题与时间筛选的组合规则

状态：总体方向已确认（2026-12-16）。用户答复「C」。

原版检查：固定基线 site/index.html（b67eb22ed080363bb19986bfa6769d52c1e20108）64038–64042 行经济预设 economic:{tradeL:1,nodeLayer:1}；63972–63981 行 addWaypointsForRoutes 将各路线节点加入共享 nodeLayer，节点时间取所属路线时间；64078–64087 行按时间分别更新路线、节点、箭头及计数。由此存在经济专题显示非贸易路线节点的可能，尚未运行验证。32863–32895 行 trade_bukhara_herat_persia 为1700–1828年贸易路线；43768–43804 行 moorcroft_travels 有独立节点记载。前述演示为候选筛选效果，不认定旅行节点没有经济研究关联。

候选 A：原版图层开关。B：仅按对象属性筛选，节点随路线。C（用户确认）：公共筛选规则组合历史对象属性与明确关联关系，按专题和时间自动决定对象及关联节点的显示；共享对象保持身份，统计去重；独立经济关联的地点可按实际关系显示，不因所属路线隐藏而一律排除，也不因共享图层自动纳入其他专题。避免逐个节点手工配置；沿用 Q02、Q03、Q05.02/08、Q06.01，区分业务筛选、样式图层可见性及选择高亮。时间判定使用各对象及关系适用时间，不以路线时间替代已知节点时间。具体同维度多选、跨维度组合、关联方向、独立节点条件、计数口径和未知状态待 Specs，不预先确认一律 AND/OR。

参考：Faceted Filtering（分面筛选）、Predicate（筛选谓词）、Set Intersection（集合交集）、Set Union（集合并集）；Palladio 分面及时间筛选为实现参考，见 D03 Palladio 源码复查及 Q06.01。上述为方法和数学概念，不属于强制 GIS 标准；外部引用版本本次未重新联网核查。

后续归属：阶段02/04、Q02/Q03/Q05/Q06/Q07–Q09/Q14/Q15、PALL-03、D04。定义专题成员及关联路径、时间角色、组合规则、图层可见性、共享对象去重及分母、未知/空结果、全局及局部作用范围；真实数据验证经济专题节点、跨专题共享、非连续分期、独立节点日期、箭头、统计及语言终端一致性。承接 Q05.02 共享节点问题，具体实现及原版功能验收仍待 Specs/Q14/Q15；未修改业务代码或运行地图测试。

### Q06.03 历史对象的选择与关联定位

状态：总体方向已确认（2026-12-16）。用户答复「C」。

原版检查：固定基线 site/index.html（b67eb22ed080363bb19986bfa6769d52c1e20108）64207–64232 行 buildSearchIndex 将路线所属事件、人物、文献、叙述及节点搜索结果关联 routeId；64260–64272 行 selectResult 优先按 routeId 调用 zoomToFlash，否则按坐标定位并查找地标弹窗。62875–62877 行路线点击以 _itemId 控制弹窗。搜索命中的文献、人物及事件在该交互路径未形成独立选择状态。32863–32895 行 trade_bukhara_herat_persia（1700–1828）列出五条文献，其中含 Noelle-Karimi, The Pearl in Its Midst (2014)；之前示意基于该原版关联，未独立核实书目或路线历史准确性。示意虚线仅为候选关联高亮，不是历史路线类型，正式样式须遵循 Q05.05/09，不以改变线型暗示历史关系。

候选 A：沿用所属路线定位。B：独立选择，仅对象自身坐标定位。C（用户确认）：人物、事件、文献、路线、地点等可按独立历史对象身份选择；地图按对象自身几何或明确关联响应，无坐标对象支持详情及关联视图。区分当前选中对象与关联对象，明确显示关系含义及地图响应原因，不为文献等对象补造地理位置，不将关联几何解释为对象自身几何。共享选择状态与筛选状态分别管理；沿用 Q02 独立身份及 Q04 文献关系、Q05.05/08/09、Q06.01/02，保留原版未结构化资料的阅读与搜索路径，不强制把未转换文本当作已存在独立对象。具体多选、超出筛选范围的定位、关系深度、返回及高亮规则待 Q06/Specs。

参考：Entity Selection（实体选择）、Linked Highlighting（关联高亮）、Focus + Context（焦点与上下文），为交互设计概念；沿用 Q06.01 CMV、Brushing and Linking 方法及 D03 Palladio 研究参考。无新增强制技术标准；原有学术引用本次未重新联网核查。

后续归属：阶段02/04、Q02–Q09/Q14/Q15、PALL-02/03/05、D04。定义选择身份、关联类型与方向、对象详情、无坐标、未结构化命中、定位理由、筛选与选择状态、地图高亮、事件组及文献的独立选择接口；以原版路线、节点、文献及其他历史对象验证正确关联、跨视图一致、未知关系不补造、时间角色分离、语言终端适配、返回及选择清除。具体界面和图形样式待 Specs，未实施或运行测试。

### Q06.04 默认展示与渐进式信息展开

状态：总体方向已确认（2026-12-16）。用户先询问「这个展开示意只是示意吧」，明确界面未定后答复「那行，C」。

原版检查：固定基线 site/index.html（b67eb22ed080363bb19986bfa6769d52c1e20108）62831–62838 行 buildRoutePopup 将事件 details 默认展开，人物及文献 details 默认折叠；62844–62856 行节点与地标采用类似方式。已有渐进式信息展开能力。此前以古利斯坦条约线为例的界面为交互原理示意，线条非真实边界坐标；未运行原版或验证界面。

候选 A：沿用原版弹窗。B：全部信息默认展开。C（用户确认）：默认展示核心历史信息，详细资料按需展开，学术研究信息有独立访问路径；根据对象类型自动组织内容，统一展示规则及受控配置，无需逐对象编写界面；PC 与移动端分别设计布局，共用历史业务模型。保留原始叙述、资料及关联的完整访问路径，沿用 ADR-0002/0004–0008、Q06.01–03。示意中的三个切换按钮、字段顺序、展开层级、默认展开项、地图位置及样式均未确认，不作为正式界面要求。具体数据字段、状态和交互由 Specs 决定。

参考：Progressive Disclosure（渐进式信息展开）、Overview + Detail（总览与详情）、Details-on-demand（按需查看详情）；Ben Shneiderman (1996), The Eyes Have It: A Task by Data Type Taxonomy for Information Visualizations, https://ieeexplore.ieee.org/abstract/document/545307 ，作者公开论文 https://www.cs.umd.edu/users/ben/papers/Shneiderman1996eyes.pdf 。本轮核对 IEEE 论文索引及公开搜索摘要；属于信息可视化方法，不是强制实现标准。

后续归属：阶段02/04、Q02–Q09/Q14/Q15、D04。定义对象类型与展示配置、核心信息、详情与研究资料访问、原始文本、未知或未录入状态、选择和返回、PC/移动端布局、语言和可访问性；真实数据验证完整资料可查、类型配置复用及信息展开时选择和筛选保持；具体界面和验收待 Specs/Q09，未实施或运行测试。

### Q06.05 搜索范围与当前筛选条件

状态：总体方向已确认（2026-12-16）。用户答复「C」。用户指出「这个绝对是之前原作者的疏忽应该是技术力不够的妥协」。此为用户对原版行为原因的推断；现有源码可确认交互机制及其限制，尚不足以确定作者意图或技术能力。

原版检查：固定基线 site/index.html（b67eb22ed080363bb19986bfa6769d52c1e20108）64234–64259 行 doSearch 遍历 searchIndex 并以文字子串匹配，未检查当前时间及专题条件；64260–64272 行选择结果按 routeId 定位；64274–64305 行查找路线并通过独立 glowLine.addTo(map) 绘制临时高亮，未见范围外结果提示。32863–32869 行 trade_bukhara_herat_persia 时间为1700–1828年；64058 行 P5 为1907–1921年。示例演示搜索该路线时保留当前时间范围。未运行原版浏览器测试。

候选 A：全局搜索并直接定位。B：只搜索当前筛选范围。C（用户确认）：支持全局与当前范围搜索，明确范围外结果及定位原因；默认保持已有研究筛选，允许用户主动调整。遵循 Q06.01–03 的公共查询及独立选择原则，不将原版未区分搜索与筛选的行为作为保留要求。具体默认范围、临时显示、提示及状态转换待确认，搜索技术交 Q11，交互与验收交 Specs。Search Scope（搜索范围）、Filter Context（筛选上下文）、Out-of-scope Result（范围外结果）为本次已确认方向相关交互术语；同步 glossary 和 Specs 索引。

后续归属：阶段02/04、Q02–Q04、Q06/Q07/Q09/Q11/Q14/Q15、PALL-03/05、D04。定义全局与当前范围搜索、查询条件、匹配类型及范围外提示、时间未知状态、选择和临时高亮、主动调整和返回、独立详情访问；原研究筛选保持，不把临时高亮计入正式筛选结果。用原版1700–1828年贸易路线与1907–1921年分期验证范围内/外匹配、无结果、筛选不被自动修改、地图与统计一致、语言和终端适配。具体默认搜索范围、界面、算法、索引、性能阈值及验收待 Specs/Q11。未执行运行测试或修改业务代码。无新增强制技术标准，沿用 Q06.01–03 的 CMV 与分面筛选方法。

### Q06.06 历史关联与比较研究

状态：总体方向已确认（2026-12-16）。用户答复「C」。

原版检查：固定基线 site/index.html（b67eb22ed080363bb19986bfa6769d52c1e20108）64052–64053 行 syncPairs 包含四组配对：persian_constitutional_1906 / istanbul_iranian_constitutionalists；niedermayer_hentig_1915 / third_anglo_afghan_1919；central_asian_revolt_1916 / basmachi_1918；malleson_mission_1918 / soviet_bukhara_1920。64308–64331 行 highlightPair 按双向 ID 匹配高亮另一条路线，通过 zoomToFlash 包装调用；配对数组本身未记录关系类型、方向、文献或研究判断。高亮会将 dashArray 设为 null，clearPairHighlight 未恢复该属性，存在改变原制图线型的风险，未运行测试。四组配对的具体学术含义及原研究资料对应情况待核实，不以配对或先后顺序推定因果关系。

候选 A：保留固定代码配对。B：移除配对，仅单对象查看。C（用户确认）：保留原作者四组配对记录，按 Q02/Q04 迁移至独立关系模型，记录关系类型、来源及研究判断，未知项保持未知，作者确认后纳入正式关系；允许按标准维护和扩展，不逐组修改业务代码。支持多个对象临时选择比较，提供并列及叠加比较方向；临时比较与正式历史关系独立，不自动建立事实关系。按已明确关联提供相关对象查看与高亮，遵循 Q05.05/09、Q06.01–03/05，不用高亮覆盖历史线型含义，不自动修改已有筛选。比较对象数量上限、同步相机与时间、独立筛选、颜色、比较维度和具体布局待 Specs/Q08/Q09；此前两图为方法示意，非实际历史几何或正式界面。

参考：Comparative Visualization（比较可视化）、Juxtaposition（并列比较）、Superposition（叠加比较），属于信息可视化方法，非强制技术标准；与 Q06.01 CMV、Q06.03 关联高亮及 PALL-02/03/05 衔接。

后续归属：阶段02/04、Q02–Q09/Q14/Q15、D01/D04、PALL-02/03/05。核对四组原始配对及研究来源，定义关系迁移、作者确认、临时比较集合、并列及叠加、共享/独立筛选与视图状态、范围外及未知对象、图例及高亮恢复；真实数据检查配对关系保持、无推定因果、临时比较不写入正式关系、多对象比较及原样式保持、终端与语言适配和资源限制。具体交互和验收待 Specs，未修改业务代码或运行测试。

### Q06.07 语义缩放与信息密度控制

状态：总体方向已确认（2026-12-16）。用户询问「这个对于输入有特殊要求吗，需要用户额外的提供信息吗」，明确常规录入无需新增字段后答复「C」。

原版检查：固定基线 site/index.html（b67eb22ed080363bb19986bfa6769d52c1e20108）63972–63995 行 addWaypointsForRoutes 使用 radius:5.5 的节点及固定尺寸箭头，此段没有随缩放改变信息密度的规则；32781–32815 行 trade_orenburg_bukhara 为1743–1828年商路，含三个几何坐标。此前宏观、区域、局部图为原理示意，不把中间几何点自动认定为独立历史地点，具体界面与级别未确认。未运行测试。

候选 A：固定显示。B：用户手动配置。C（用户确认）：根据已有对象类型、几何、时间、明确关联、统一制图规则、当前缩放、窗口尺寸及研究选择自动控制显示密度，保持选中对象可识别；按统一规范允许有限人工调整，不要求逐对象配置。常规历史资料录入沿用 Q01–Q04，不为语义缩放增加必填信息。特殊展示需求可通过受约束的可选配置表达，例如重要地点优先显示、指定路线在宏观视图保留、调整某类对象的默认显示级别。具体可配置项、作用范围、权限、校验、默认及恢复规则待 Specs。历史重要程度等学术判断由研究者确定；不得从资料数量、坐标密度或显示优先级自动推定学术重要程度。地图显示简化不改变原始研究资料、几何、筛选集合或统计口径。沿用 Q05.05/08、Q06.01–04，区分业务筛选与渲染可见性；保留全部资料的访问路径。

参考：Semantic Zoom（语义缩放）、Level of Detail（LOD，细节级别）、Scale-dependent Rendering（比例尺相关渲染，已有术语）；MapLibre Style Specification https://maplibre.org/maplibre-style-spec/layers/ 及 https://maplibre.org/maplibre-style-spec/expressions/ 为实现参考。具体引擎版本及规则待 Specs，本次未重新在线核查参考页面。

后续归属：阶段02/04、Q01–Q03/Q05/Q06/Q07–Q09/Q14/Q15、D01/D04。与 Q05.05 独立制图规范共同制定自动显示级别、优先级、重叠与标注、选中对象、可选调整、数据不足、二维三维及不同终端规则；验证批量录入无需额外必填字段、无坐标或未确认中间点处理、缩放时筛选及统计保持、原几何保持、可读性及性能。使用原版真实数据验收，具体阈值、配置及样式待 Specs；未实施业务代码或运行测试。

### Q06.08 路线推演控制与时间轴联动

状态：总体方向已确认（2026-12-16）。用户答复「C」。

原版检查：固定基线 site/index.html（b67eb22ed080363bb19986bfa6769d52c1e20108）64121–64140 行 animateRoute 生成插值坐标并启动路线动画；64162–64206 行 stepAnimation、stopAnimation、stopAllAnimations、updateAnimBar、setSpeed 等按坐标步数推进，支持多路线、速度调整、单路线及全部停止。所查控制代码未读取历史日期。32826–32848 行 trade_bombay_bushire 记录1763–1828年贸易活动及两个端点，未提供单次航行的起止日期。此前示意为两种模式的功能说明，不作为正式控件或实际航迹。

候选 A：沿用空间动画。B：统一采用历史时间驱动。C（用户确认）：沿用 Q05.06 的独立空间演示与历史时间推演，分别管理播放进度、暂停、速度、定位及多路线同步；空间演示依据几何数据运行，常规录入无需为此新增历史时间字段；历史时间推演依据已有日期、区间、精度及明确关系运行，缺少具体行程时间时说明限制，保留空间演示及活动期间展示，不将贸易活动期间解释为一次航行。空间进度同步不代表历史同时发生。共享筛选及选择状态统一管理，明确播放对各视图的作用范围，不自动改写历史资料或以插值生成史实；具体播放与时间筛选冲突、暂停与恢复、单路线/全部控制、同步基准、状态转换、二维三维切换及资源限制待 Specs。示意界面未确认。

参考：Playback Control（播放控制）、Playback Progress（播放进度）、Temporal Synchronization（时间同步）；沿用 Q05.06 Spatial Playback、Historical-time Playback、Temporal Interpolation、OGC Moving Features 参考及 ADR-0006 历史时间模型。无新增强制标准，原参考版本本次未重新联网核实。

后续归属：阶段02/04、Q03/Q05/Q06/Q07–Q09/Q14/Q15、D04。定义模式、播放条件、进度、速度、暂停恢复、停止、时间轴联动、独立/共同时间基准、已知/插值/未知状态、筛选与选择作用范围、资源清理；用原版贸易路线、具有独立节点时间的旅行及多路线数据验收，核对无额外常规必填项、不补造日期、原始几何保持、二维三维、终端性能及可访问性。未实施或运行测试。

### Q06.09 研究视图的保存、恢复与分享

状态：总体方向已确认（2026-12-16）。用户答复「C」。

原版检查：固定基线 site/index.html（b67eb22ed080363bb19986bfa6769d52c1e20108）64090–64109 行 showAll 重置分期、启用全部图层、设置1797–1921年输入、更新全局事件及地图视野，并在初始化时调用；62565–62579 行记录当前底图及地图视野，64062–64072 行维护分期与总览状态。所查路径没有恢复指定研究视图的逻辑；未对全文件持久化功能作穷尽检查或运行测试。

候选 A：恢复默认。B：仅恢复上次状态。C（用户确认）：支持自动记录当前研究状态、主动保存多个研究视图、恢复、重置和分享；沿用 PALL-05 可复现研究会话及 Q05.08 自动视野。系统自动采集时间及非连续分期、专题与筛选作用范围、地图模式及视野、选中/比较对象稳定 ID、数据发布或修订版本、视图配置版本等必要状态，无需重复录入历史资料；具体字段、临时播放状态是否保存、跨终端适配及状态优先级待 Specs。首期优先本地保存及可分享的视图配置，不引入新增付费服务；不预设账号、云同步或后端存储选型。研究状态保存与正式历史资料更新及发布分离。可复现性以对应历史数据、配置及所需资源仍可访问为条件；版本缺失、对象删除、权限变化、无效或旧配置需明确提示，不静默替换研究版本；分享仅包含授权可访问内容，接收端须校验配置，不泄露私有资料。可分享的稳定链接为功能方向，不承诺无限期有效或逐像素恢复。此前示意仅说明保存内容，具体界面未确认。

参考：View State（视图状态）、Session Persistence（会话持久化）、Reproducibility（可复现性）、Permalink（永久链接）；沿用 D03 PALL-05 及 Q06.01 CMV 方法。无新增强制技术标准；具体配置序列化与版本兼容方案待 Specs/Q10，Palladio 外部参考本轮未重新联网核实。

后续归属：阶段02/04、Q02–Q06/Q07–Q10/Q12–Q15、D01/D04、PALL-05。定义保存字段与版本、自动保存及主动保存/重置、分享权限、链接或配置导入校验、旧版本兼容、缺失对象和数据版本、跨设备恢复、数据与视图状态分离、资源和隐私限制；真实数据验证非连续分期、局部筛选、选中/比较对象、二维三维、语言及终端恢复、分享接收方权限、缺失版本提示和零新增服务费用。具体格式、技术选型及验收待 Specs，未实施或运行测试。

### Q06.10 筛选结果、地图显示与统计数量

状态：总体方向已确认（2026-12-16）。用户追问「原版的统计我的理解按照之前的文献和路线管理里面应该也有问题吧你的C是怎么考虑的呢」。扩充候选 C 后，用户答复「嗯采纳」，接受修订方向。

原版检查：固定基线 site/index.html（b67eb22ed080363bb19986bfa6769d52c1e20108）64073–64088 行 applyFilter 按各路线、节点及标记数组进行时间匹配计数；64038–64048 行专题配置另行控制图层；63972–63995 行节点按所属路线建立显示实例。64086 行地标计数包含 sM+sNC，不包含单独计算的 sP；是否有意排除分期标记待核实。62740–62749 行 getReliability 以 references.length 和 coords.length 等条件计算星级（已由 Q04.03 承接）。原版没有在上述统计路径按独立历史实体、文献版本或引用关系去重。不能据此认定所有原版统计均错误；未运行测试或全量统计。

实际例：43705–43766 行 elphinstone_mission 的德里、卢迪亚纳、德拉伊斯梅尔汗、科哈特、白沙瓦五个节点各有一条相同 Elphinstone, An Account of the Kingdom of Caubul, London, 1815 文献字符串；原始引用条目五条，经作者确认均指同一作品和版本后，作品数一、版本数一、节点与版本的引用关联五（以这五条原始记录为范围），具体引文次数尚未知。32816、32855、32895 行三条商路均含李明伟《丝绸之路贸易史》字符串，缺出版年份和版本，仅作为重复候选，不自动合并。上述原始字符串并不证明书目或历史事实已核实。

修订 C（用户确认）：统一统计单位、对象身份、关系粒度、查询范围、时间角色、数据版本及完整性状态；继承 ADR-0005/0006/0007 及 Q02-S04/S05、Q03-S04/S06、Q04.03/04/06、Q06.02/07。路线整体与组成路线分别统计并说明层级，同一地点与多次到访分别计算，人物/事件/地点等按已确认稳定 ID 去重；文献作品、出版版本、引用关联、实际引文片段、观点及原始条目分别计数，不混作同一指标。未经作者确认的重复候选、未结构化资料和未知时间分别保留状态，不静默并入已确认对象数量或当成零；文献出版时间不替代内容涉及历史时间。公共业务查询统计与地图当前可见要素数量分别计算；缩放、聚合、辅助高亮及图层显示不改变业务结果，跨主题去重，总体数与分项数在成员重叠时不得直接相加。资料数量和坐标数量不得自动转换为学术可靠性。系统根据现有已确认模型自动计算，不增加常规必填字段；资料身份与学术关系不明时仍沿用作者确认流程。原版统计保留为迁移核对指标，不等同新研究指标。

参考术语：Result Set（结果集）、Visible Set（可见集合）、Distinct Count（去重计数）、Unit of Analysis（分析单位）；沿用 Q02/Q04 的 CIDOC CRM、IFLA LRM 参考以及 Q06.02 集合规则。具体统计单位、分母、层级、关联计数、确定/可能/未知时间、未转换覆盖率、去重及数据版本语义待 Specs；算法及存储交 Q10/Q11，原版覆盖及验收交 Q14/Q15，维护确认交 D01。同步更新 TASKS、glossary、Specs 索引；本次未实施业务代码或运行测试。

### Q06.11 空间范围筛选与地图视野

状态：总体方向已确认（2026-12-16）。用户答复「C」。

原版检查：固定基线 site/index.html（b67eb22ed080363bb19986bfa6769d52c1e20108）64283–64293 行 zoomToFlash 调用 fitBounds 调整视野；64073–64088 行 applyFilter 处理时间及分期匹配，在该函数中未发现空间范围判断。未穷尽检查全部空间查询路径，未运行测试。

候选 A：仅移动地图，无主动空间查询。B：地图视野自动成为筛选范围。C（用户确认）：地图浏览与空间查询分别管理，默认平移及缩放只改变视野；支持用户主动按当前地图范围查询及选择自定义研究区域，与时间、专题及其他条件组合。依据 Q01 空间模型、Q02 明确关联及无位置对象规则、Q03 时间角色、Q06.01/02/07/09/10 公共筛选、显示与统计分离及研究状态恢复；依据现有有效几何自动计算，常规录入不增加必填项。区分对象自身几何与关联位置，明确空间未知、可能匹配和确定匹配；历史边界缺失时说明限制，不自动采用现代国界代替历史区域。明确范围固定与跟随视野的可选模式及作用范围，具体交互待 Specs，不预设视野变化自动修改研究条件。用户绘制研究范围属于查询配置，不修改正式历史几何。实际地理例子为功能说明，不代表已选定历史边界或计算结果。

参考：Spatial Query（空间查询）、Spatial Filter（空间筛选）、Spatial Predicate（空间关系判断）、Intersects（相交）、Within（位于内部）；OGC Simple Features Access https://www.ogc.org/standards/sfa/ 为几何及空间关系参考，具体版本、谓词适用条件、坐标参考系及实现待 Specs，本轮未重新联网核实。RFC 7946 及 Q01 已确认坐标交换规则继续适用，不将地图投影直接当作空间分析坐标。

后续归属：阶段02/04、Q01–Q03/Q05/Q06/Q07–Q11/Q14/Q15、D04。定义查询区域来源、有效期及版本、视野快照或主动跟随、组合规则、相交/内部等谓词、边界与不确定几何、无位置及关联位置、跨经线及投影转换、查询范围保存与统计。真实数据验证平移缩放不改变默认研究条件、路线部分相交与完全位于区域内的区别、历史与现代边界区分、无位置未知状态、多视图一致及二维三维适配。具体算法、控件和验收待 Specs，未修改业务代码或运行测试。

### Q06.12 筛选清除、显示清除与状态重置

状态：总体方向已确认（2026-12-16）。用户答复「C」。

原版检查：固定基线 site/index.html（b67eb22ed080363bb19986bfa6769d52c1e20108）64058–64065 行 clearAll 同时清除分期、重新加入图层要素、重置年份输入、关闭全部专题图层及清空全球事件面板；64090–64109 行 showAll 同时重置分期、开启全部图层、设置1797–1921年、更新全球事件面板及恢复地图范围。上述操作混合多个作用范围，尚未执行浏览器测试。

候选 A：沿用原版清除及全部显示。B：操作统一恢复全部默认状态。C（用户确认）：筛选状态、图层显示状态、对象选择及地图视野分别管理，单项操作按明确作用范围执行；支持项目级默认配置、明确的整体恢复默认操作及必要的误操作状态恢复。清除筛选不自动隐藏图层；隐藏图层不清除研究查询；取消选择不清除查询；重置研究视图不修改或删除历史资料，不删除已主动保存的其他视图。默认状态取受约束项目配置，不将原版固定年份和视野作为公共框架默认值。与 Q06.01/02/03/05/07/08/09/10/11 的公共查询、独立状态、临时辅助显示、播放及保存恢复衔接；具体恢复范围、撤销重做深度、临时高亮和播放的清理、局部与全局重置、空结果和隐藏状态、默认配置、历史版本、控件和确认提示待 Specs，示意按钮和布局未确认。不预设完整撤销重做系统或具体前端框架。

参考：State Management（状态管理）、State Reset（状态重置）、Undo / Redo（撤销与重做）、Default State（默认状态），为交互与软件设计术语；无新增强制技术标准。沿用 Q06.01 共享筛选状态、Q06.09 视图状态及 PALL-03/05。

后续归属：阶段02/04、Q05/Q06/Q07–Q09/Q14/Q15、D04、PALL-03/05。定义状态类别、操作作用范围及转换、项目默认配置、必要恢复、临时图形及播放资源清理、空结果和隐藏状态、保存视图保护；真实数据验证清除筛选、隐藏图层、取消选择、恢复默认、局部操作不改变其他独立状态、已保存视图和历史资料保持、语言及终端一致性。具体实现与验收待 Specs，未修改业务代码或运行测试。

### Q06 阶段性覆盖核对（待用户总体确认）

已核对 D03、TASKS、glossary、Specs 索引的 Q06.01–12：十二项用户确认记录、十二项对应未执行任务、十二项规范索引均存在，术语表覆盖本轮新增术语。已查阅 ADR-0002/0005/0006/0007/0008、D02 相关事项及 README，当前未发现已确认原则之间的冲突。核对范围为现有文档及此前局部基线源码分析；不声明全量功能核查、历史内容验证、标准符合性或运行测试通过。

| 事项 | 已确认方向及后续检查重点 |
| --- | --- |
| Q06.01 | 公共查询与协调多视图；局部和独立范围、空结果、一致性 |
| Q06.02 | 属性及明确关系筛选；专题、时间角色及关联节点组合 |
| Q06.03 | 独立选择及关联定位；无坐标对象、事件组成员、定位理由、返回 |
| Q06.04 | 核心信息及按需详情；原始资料完整访问、类型配置、可访问性 |
| Q06.05 | 全局/当前范围搜索；范围外提示、主动调整及原筛选保持 |
| Q06.06 | 原四组配对迁移；关系来源核实、临时比较、并列/叠加及高亮恢复 |
| Q06.07 | 自动语义缩放；可选调整、选中对象、显示与业务统计分离 |
| Q06.08 | 两种推演独立；历史日期、未知及插值、播放控制及资源清理 |
| Q06.09 | 研究视图保存、恢复与分享；版本、权限、缺失资源和本地优先 |
| Q06.10 | 统一研究统计；身份、单位、分母、层级、关系、未知及原版数量核对 |
| Q06.11 | 浏览与空间查询分离；空间谓词、历史区域、未知位置、组合查询 |
| Q06.12 | 按作用范围清除及重置；项目级默认、必要恢复、保存视图保护 |

跨主题承接：Q02-S04/S05 由 Q06.02/03/06/10/11 承接共享身份、组成关系、无坐标对象及统计；Q03-S04/S06/S12 由 Q06.01/02/08/10/12 承接时间匹配、独立日期、非连续分期、全球同期事件、图例、统计及清除行为；Q04-S01/S03/S04/S06 由 Q06.03/04/05/10 承接独立文献访问、版本/引用统计、学术可靠性分离及时间角色；Q05.02/05/06/08/09 由 Q06.02/03/06/07/08/09/11/12 承接共享图层、制图、高亮、推演、视野与事件组。PALL-03/04/05 的共享筛选、时间与关系探索、可复现会话进入上述任务；PALL-02/06/07/08 的分析投影、交换、组件评估及性能继续由原归属跟踪，不视为已实施或已选型。

常规检查补充（继承现有原则，具体规则待 Specs，不新增独立重大决策）：Q03-S12 的手工时间区间与非连续分期须核对实际交集。基线 64061、64073–64085 行分别检查对象与手工区间、对象与所选分期的重合；两个条件分别匹配并不必然意味着对象与二者共同交集重合。验收需包含手工区间与已选分期互不相交、跨期对象、共享端点、未知时间及空结果，不得仅凭两个独立布尔值推定同一时间命中。事件组关联列表、图例与各视图明确对应同一查询范围；图层隐藏、无位置、时间未知、未结构化、无匹配及载入失败状态需区分；临时高亮/播放不得计入正式历史统计。原始四组配对、全球同期事件、历史分期、路线节点、原始叙事与资料保留/调整范围由 Q14 全量核对；不自动新增史实或修订原文。此处尚无运行检查。

标准与术语：沿用 RFC 7946、历史时间 EDTF/OWL-Time、CIDOC CRM、IFLA LRM 及 Q05 制图原则；OGC Simple Features、Moving Features、MapLibre Style Specification 为按范围采用的规范或实现参考，CMV、渐进式信息展开及比较可视化为学术方法。当前术语和引用去向已核对，未重新逐条打开外部原文验证版本、条款及链接；此前引用不等同通过标准符合性验证，具体核实进入 Specs。

未决工作：Q07 前端框架、语言和状态实现；Q08 时间轴、关系图、文献比较及 Palladio 组件评估；Q09 终端、浏览器、布局及交互；Q10/Q11 查询、存储、搜索与接口；Q12/Q13 发布、离线及资源兼容；Q14 原版完整功能与语言覆盖；Q15 真实数据、终端、性能及可访问性验收；D01 作者确认及数据维护，D04 极端场景与容量。阶段02/04 负责规范及设计，阶段01/03 负责数据专项检查及迁移，实际实施依后续确认。首期仍专注原作者研究，公共接口复用、零新增服务费用、常规录入无新增必填项的约束保持。未选定框架、组件、字段格式、算法及阈值，未实施业务代码、迁移、测试或部署。

Q06.01–12 逐项确认完成，待用户总体确认后建立 Accepted ADR 并更新索引。

### Q06 总体方向已确认（2026-12-16）

用户回复「确认」，接受 Q06.01–12 及阶段性覆盖回顾，建立 [ADR-0009](../../adr/0009-coordinated-research-views.md)，进入 Q07。十二项未执行后续任务及 Q06-S13 全部保留。具体 Specs、技术选型、数据迁移、测试与发布仍待相应阶段；不授权修改原版或业务代码。

## Q07 前端技术架构

### Q07.01 前端框架选型

状态：已确认（2026-12-16）。用户答复「C」。

原版检查：固定基线 [site/index.html 64072–64088 行](../../site/index.html#L64072-L64088)（b67eb22ed080363bb19986bfa6769d52c1e20108）applyFilter 同时读取 DOM 年份、执行筛选、增删 Leaflet 图层、更新统计及全球事件面板。当前 package.json 未声明 React、Vue 或 Svelte 依赖。未运行框架性能测试。

A：Vue（单文件组件与响应式 API）；B：Svelte（编译式组件与 Runes）；C：React（函数组件、Hooks 及独立状态模块）。用户确认 C：采用 React 作为前端框架，公共历史对象、时间、空间、文献关联、统计及查询规则保持框架独立；共用业务接口与状态，PC/移动端独立布局，地图引擎独立接口。沿用 ADR-0002/0005/0008/0009、Q02-S10，首期仍服务原作者研究，零新增服务费用。候选比较主要考虑 GIS 与研究组件集成、长期维护扩展、复杂状态与多视图管理、性能、初期效率；讨论中的 30/25/20/15/10 权重为 Agent 判断，非实测评分或验收指标。Vue/Svelte 均可实现现有需求，不认定 React 性能优于其他框架。

参考：Component-based Architecture、Separation of Concerns、Declarative UI、Unidirectional Data Flow（设计方法，非强制框架标准）。[React TypeScript 文档](https://react.dev/learn/typescript)、[react-map-gl](https://visgl.github.io/react-map-gl/docs)、[deck.gl MapLibre 集成](https://deck.gl/docs/developer-guide/base-maps/using-with-maplibre)、[MapLibre GL JS](https://maplibre.org/maplibre-gl-js/docs/) 已查阅；TanStack Table、React Flow、useSyncExternalStore 等为候选实现参考，不纳入正式依赖；具体适用性及版本待核实。Palladio 继续按 PALL-05/07 独立评估。无新增强制技术标准。

后续归属：阶段04、Q07/Q08/Q09/Q10/Q11/Q14/Q15、D04、PALL-05/07。定义公共业务与框架接口、地图实例生命周期、共享及独立状态、布局切换、依赖许可及版本策略；以基线实际数据验证查询与统计一致性、多个研究视图、布局切换状态保持、地图集成及公共模块独立测试；性能与资源消耗待专项测试，具体验收阈值待 Specs。TypeScript、构建工具、状态库、具体版本及组件另行确认；未实施代码或运行测试。Q07 总体 ADR 在主要事项确认及阶段回顾后建立。

### Q07.02 开发语言与类型检查

状态：已确认（2026-12-16）。用户实际答复「c」。

原版检查：固定基线 [site/index.html 63971–63980 行](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/b67eb22ed080363bb19986bfa6769d52c1e20108/site/index.html#L63971-L63980) 中 addWaypointsForRoutes 通过 WAYPOINTS[r.id] 查找节点，检查数组是否存在及非空，直接使用 wp.lat、wp.lon 创建 Leaflet 标记；这段代码无静态类型声明及显式经纬度范围检查。原版其他校验尚未全量核查。当前 package.json 未声明 TypeScript 依赖。

候选 A：JavaScript；B：JavaScript + JSDoc 及类型检查；C（用户确认）：新业务代码统一采用严格 TypeScript，并对外部输入实施独立运行时数据校验。静态检查覆盖开发时可知的类型及接口；运行时校验依据已经确认的历史对象、时间、GIS 与文献规范检查实际输入。缺失与不确定资料依已确认模型处理，不自动修订或删除原始历史数据，不增加无业务依据的必填字段。保留原版 HTML 与现有提取脚本，按实际迁移任务处理，不要求本轮转换。具体校验库、类型定义、配置及版本待确认。

参考：[TypeScript strict](https://www.typescriptlang.org/tsconfig/strict.html)、[TypeScript Handbook: The Basics](https://www.typescriptlang.org/docs/handbook/2/basic-types.html)（已核实：类型标注不改变运行时行为）；Static Type Checking、Runtime Validation、Type Inference，属于语言工具及设计方法，无新增强制行业标准。经度 200 为数值类型但超出地理经度范围的示意仅用于说明两种检查的差异，不属于实际原版记录或运行测试。

后续归属：阶段01/02/03/04、Q01–Q04/Q07/Q10/Q11/Q14/Q15、D01、D04。设计严格类型检查、公共模型、未知状态、外部输入校验、错误报告及构建/持续集成检查；验证坐标范围、经纬度次序、时间表达、对象身份、引用完整性、版本兼容及原始资料保留；使用实际数据和异常测试样本。具体规则由对应 Specs 定义；校验工具及配置另行确认。未修改业务代码、安装依赖或执行测试。

### Q07.03 前端构建工具选型

状态：已确认（2026-12-16）。用户答复「C」。

原版检查：当前 package.json 的 scripts 使用 node scripts/serve.mjs、verify.mjs、verify-upstream.mjs、extract-baseline.mjs 及 Node 测试命令；未声明前端构建依赖。原版直接运行 HTML，现有基线及提取检查命令保留。

A：Parcel（自动配置优先）；B：Rsbuild（工程配置）；C（用户确认）：Vite，支持 React、TypeScript、CSS、静态资源及本地开发。保留独立类型检查（如 tsc --noEmit），不将 Vite 转换 TypeScript 视为类型检查通过；正式构建与发布须通过对应检查。首期静态产物优先，不增加构建工具线上服务，部署配置待 Q12，浏览器目标待 Q09；版本、插件及构建性能未确认。未安装依赖或修改业务代码。

参考：[Vite Features](https://vite.dev/guide/features)、[Static Deployment](https://vite.dev/guide/static-deploy)（已核实）；Build Tool、HMR（Hot Module Replacement）、Transpilation（代码转换）、Static Build（静态构建），为工程术语，无新增强制技术标准。推荐基于已确认 React/TypeScript、独立模块及静态部署方向，未进行候选性能对比。

后续归属：阶段04/08/09、Q07/Q09/Q12/Q14/Q15、D04。设计开发/构建/类型检查命令、资源路径及输出、依赖和锁定版本、环境配置、按需加载及兼容目标；保留原版运行与检查命令，验证历史分期路径、地图资源、语言资源、构建失败处理及部署产物。具体配置及验收待 Specs。

### Q07.04 共享状态管理方案

状态：已确认（2026-12-16）。用户实际答复「哦哦那就是C」。用户此前询问软件费用及 React 组件按需订阅状态的含义，明确后确认。

原版检查：固定基线 [site/index.html 64058–64065 行](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/b67eb22ed080363bb19986bfa6769d52c1e20108/site/index.html#L64058-L64065) 使用 activePeriods 全局对象，clearAll 同时修改分期、图层、年份输入和事件面板。当前 package.json 未声明状态管理库。沿用 ADR-0002/0009、Q06.01–12 与 Q07.01 的公共模块独立原则。

候选 A：React Context + Reducer；B：Redux Toolkit；C（用户确认）：Zustand + 独立状态模块。使用可独立于 React 创建的 store，按研究会话实例隔离状态，React 通过 selector 订阅所需状态；订阅值不变时该项订阅不触发重新渲染，但组件仍可能因其他 React 更新重新渲染。统一状态类型和允许的更新操作，分别管理筛选、选择、比较、地图视野、播放及会话；地图引擎对象与可保存状态分离，高频地图及动画更新按需处理；公共历史数据及业务计算不依赖 Zustand。示意中的年份与语言切换仅说明选择性订阅，不代表实际实现或性能测试。

参考：[Zustand createStore](https://zustand.docs.pmnd.rs/reference/apis/create-store)、[useStore](https://zustand.docs.pmnd.rs/reference/hooks/use-store)、[MIT License](https://github.com/pmndrs/zustand/blob/main/LICENSE)；[React Context + Reducer](https://react.dev/learn/scaling-up-with-reducer-and-context)、[Redux Toolkit](https://redux-toolkit.js.org/) 为候选参考。Store、Selector、Selective Subscription 为工程术语，无新增强制技术标准。Zustand 软件许可无使用、用户量或请求量收费，不要求云服务，分发保留许可及版权声明；未来云端存储/同步费用由 Q10/Q12 评估。具体版本、许可与依赖在实施时核对。

后续归属：阶段04/08、Q06/Q07/Q08/Q09/Q10/Q12/Q14/Q15、D04、PALL-03/05。定义状态实例生命周期、状态类别及作用范围、更新接口、订阅粒度、派生结果、地图及播放资源管理、序列化及版本恢复接口；验证独立研究会话隔离、双布局切换、全局/局部筛选、重置及保存恢复、历史数据与统计保持；测量高频交互及组件更新开销。具体持久化格式、性能阈值、版本及实现待 Specs；未安装依赖或执行测试。

### Q07.05 运行时数据校验方案

状态：已确认（2026-12-16）。用户答复「C」。

原版检查：[固定基线 63971–63980 行](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/b67eb22ed080363bb19986bfa6769d52c1e20108/site/index.html#L63971-L63980) 中 addWaypointsForRoutes 检查 WAYPOINTS[r.id] 是否存在及非空，直接读取节点经纬度；该段未实施完整数据结构或数值范围校验。当前 package.json 未声明相关校验库。

候选 A：手写校验；B：Zod；C（用户确认）：采用 JSON Schema Draft 2020-12 作为独立数据结构规范，以 Ajv 实施运行时结构校验。公共规范可供其他语言工具使用；复杂历史时间、空间关系及跨对象引用等独立业务规则另行检查，数据库约束及服务端写入校验由 Q10/Q11 承接。校验失败保留原始资料，报告具体问题；依据已确认模型处理缺失、不确定资料，不增加无业务依据的必填项，不自动修改史实。TypeScript 类型和 Schema 的一致性检查及生成方式待设计。校验结果不代表学术可靠性已核实。

参考：[JSON Schema Draft 2020-12](https://json-schema.org/draft/2020-12/)、[Ajv JSON Schema 支持](https://ajv.js.org/json-schema)、[Ajv MIT License](https://ajv.js.org/license.html)。Ajv 支持 Draft 2020-12，与旧草案需按适用版本分别配置；软件无许可使用费。Schema Validation、Referential Integrity、Business Rule Validation 为工程术语。具体版本、字段约束与跨语言校验一致性待 Specs 核对。

后续归属：阶段01–04/08、Q01–Q04/Q07/Q10/Q11/Q14/Q15、D01/D04、PALL-01。定义规范目录、版本、校验入口、结构与业务规则分工、错误位置、原始输入保留、未知状态、类型一致性及批量处理；验证实际与异常数据、导入及修改、跨语言复用、服务端重复检查和性能。未安装依赖、修改业务代码或运行测试。具体校验规则及验收待 Specs。

### Q07.06 数据读取与缓存方案

状态：已确认（2026-12-16）。用户答复「C」，此前要求演示实际案例。

原版检查：[固定基线 63966–63969 行](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/b67eb22ed080363bb19986bfa6769d52c1e20108/site/index.html#L63966-L63969) 直接遍历 ROUTES、TRADE_ROUTES、CULTURE_ROUTES 数组生成图层；当前 package.json 未声明异步查询管理库。案例为 [32826–32848 行](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/b67eb22ed080363bb19986bfa6769d52c1e20108/site/index.html#L32826-L32848) trade_bombay_bushire，孟买—布什尔海上贸易线，1763–1828 年。演示按相同资源及有效缓存共享读取结果，V1/V2 为假设版本，不代表实际历史修订或性能测试。

A：原生 Fetch 并自行实现缓存；B：SWR；C（用户确认）：TanStack Query + 独立数据访问接口。Zustand 管理研究操作状态，TanStack Query 管理异步数据读取及缓存、加载与失败状态、重新读取；公共业务计算不依赖两库。查询标识按实际资源身份、数据版本、查询条件及适用访问范围区分；同一有效缓存可供多个视图共用。恢复研究会话须按已保存版本读取，缺失版本明确提示，不自动切换其他版本；缓存不是原始数据或版本保存机制。首期按实际异步需求启用，不新增云服务；静态资料及未来服务通过独立数据接口适配，具体存储与服务由 Q10/Q11 确认。

参考：[TanStack Query Query Keys](https://tanstack.com/query/latest/docs/framework/react/guides/query-keys)、[Important Defaults](https://tanstack.com/query/latest/docs/framework/react/guides/important-defaults)、[QueryClient](https://tanstack.com/query/latest/docs/framework/react/reference/classes/QueryClient)（本次核实）。Data Fetching、Query Cache、Query Key、Cache Invalidation、Client State、Server State 为工程术语，无新增强制行业标准。默认缓存可能过期并重新读取，需明确有效期、回收及刷新策略；不保证读取次数或性能改善。具体版本及许可在实施前核对。

后续归属：阶段04/08、Q04/Q06/Q07/Q10/Q11/Q12/Q13/Q14/Q15、D04、PALL-05。定义数据访问接口、查询标识与版本、缓存有效期、失效、回收、错误与取消、并行请求合并及权限隔离规则；验证实际历史资料共享读取、版本隔离、保存视图恢复、旧版本缺失、数据更新、网络异常和资源消耗。离线持久化另由 Q13 确认。未安装依赖、修改业务代码或运行测试。

### Q07.07 前端自动化测试方案

状态：已确认（2026-12-16）。用户答复「C」，此前询问 Node.js 的常规使用情况，明确保留 node:test 后确认。

当前实现：[tests/baseline-data.test.mjs](../../tests/baseline-data.test.mjs)（blob 7535a9e9beb83cce6a15fb1523e74bc8f77e04a9）第1–17行使用 node:test 和 node:assert/strict，检查数据提取中的字符串转义、拒绝重复/错误/可执行声明及原版数据数量；package.json 通过 test:baseline 执行。原版数据检查预期含187条路线、144个标记、509个节点、309条全球同期事件等；本轮未执行测试。新前端测试框架未安装。

A：node:test + Playwright；B：Jest + Playwright；C（用户确认）：保留 node:test 用于现有基线及独立数据脚本，新前端使用 Vitest + Playwright。Vitest 负责公共业务规则、组件及模块集成测试，Playwright 负责完整浏览器用户流程及跨浏览器检查。Node.js 运行环境与测试框架区分。以已确认需求和公共接口为测试依据，复杂算法、异常及高风险集成增加专项测试；不要求同一行为在所有工具重复测试。自动化浏览器模拟不代替真实终端验收，工具不要求付费云服务。

参考：[Node.js Test runner](https://nodejs.org/api/test.html)、[Vitest Guide](https://vitest.dev/guide/)、[Playwright Browsers](https://playwright.dev/docs/browsers)（本次查阅）；Test Pyramid、Unit Test、Integration Test、End-to-end Test 为工程方法与术语，无新增强制技术标准。具体版本及兼容要求待实施前核对；未以流行度或未实测的性能作为验收结论。

后续归属：阶段04/08、Q05–Q09/Q14/Q15、D04/D05、engineering/testing.md。保留原版数据检查，建立公共类型、数据规则、模块、组件、浏览器操作的测试任务；以原版 trade_bukhara_herat_persia（1700–1828）检查1907–1921筛选、范围外搜索、选择保持筛选、双布局及指定版本恢复。定义执行命令、环境、异常用例、结果报告和 CI 检查；具体覆盖、阈值、终端及浏览器版本由 Q09/Q15、Specs 和 Engineering 承接。未安装工具、修改业务代码或运行测试。

### Q07 阶段性覆盖核对（待用户总体确认）

Q07.01–07 已逐项确认：React、严格 TypeScript、Vite、Zustand、JSON Schema Draft 2020-12 + Ajv、TanStack Query、Vitest + Playwright（保留 node:test）。现有目录规划及 ADR-0002/0008/0009 的双布局、独立公共业务、地图接口、查询与状态分离、版本恢复、零新增服务费用原则保持；MapLibre 仍须经同数据比较验收方可正式替换 Leaflet。当前未发现上述方向与已确认 ADR 冲突；未进行实际依赖兼容、许可证全量、性能或运行检查。

常规设计与待执行事项（Q07-S08，具体工具/配置仍待相应阶段确定）：阶段04/08/09、Engineering、Q08–Q15、D04/D05 负责选择受维护的 Node.js 及依赖兼容版本、包管理与锁文件、版本更新/回退、第三方许可与依赖风险检查、类型及 Schema 一致性、模块依赖检查、代码格式和 Linter、构建与持续集成检查、失败处理、环境配置及可重复构建；不提前固定版本或增加付费服务。Q08/Q09 负责研究与界面组件及适配、多语言和可访问性实现；Q10/Q11 负责数据访问实现、计算位置与接口；D04/Q15 负责按实际规模评估主线程开销、按需加载、Web Worker 等候选优化及性能阈值；Q12/Q13 负责发布、缓存与离线资源。验收需证明依赖安装及构建可重复、检查可运行、各类失败可报告、原版命令保持、独立业务可测试、双布局与真实资料正确、无未批准费用。候选优化、具体工具和阈值不视为已确认。Q14 全量核对原版功能及四种语言，Q15 完成验收。七项后续任务均继续保留。

Q07 总体 ADR 待用户确认本回顾后建立，当前仍处于 Discovery；不授权安装依赖、修改历史数据或业务代码、发布或部署。

### Q07 总体方向已确认（2026-12-16）

用户回复「确认」，接受 Q07.01–07 及阶段回顾，建立 [ADR-0010](../../adr/0010-frontend-architecture.md)，进入 Q08。七项后续任务及 Q07-S08 保留，未安装依赖或修改业务代码。

## Q08 研究可视化组件

2026-12-16 初始状态说明：本节开启时 Q08.01 时间轴组件选型待确认，关系图、文献对照及 Palladio 复用拟逐项讨论。截至 2026-12-16，Q08.01（用户确认）及 Q08.02–Q08.04/Q08 总体方向（Codex 受托确认）均已完成并归档至 [ADR-0011](../../adr/0011-research-visualization-components.md)，具体交互形态全部留待 Specs 阶段设计。

### Q08.01 时间轴组件选型：原型反馈（2026-12-16）

状态：待确认。用户先要求「这个不能静态示意了，最好你的示意完全贴合你的方案」，在交互原型后反馈「如果这个是实际的效果我不能接受的」。未确认 A/B/C，亦未明确拒绝 D3.js 技术本身。上一版 D3 HTML 为独立测试原型，展示年份查询、分期多选、浏览缩放、对象选择和日期未知分类；未集成 React/Zustand/地图，未完成浏览器运行验收，聊天内交互并非实际 D3 组件。该原型界面不作为产品设计或选型通过依据。

后续候选验证：以相同原版数据和实际地图研究场景，对照可运行的成熟时间轴组件及 D3 自定义实现；重点检查操作步骤、信息密度、分期及时间查询、缩放/拖动、对象选择、地图联动、PC/移动端布局及不确定时间表达。沿用 ADR-0002/0006/0009/0010，不预先确认界面位置、组件或视觉样式；明确用户具体不接受的部分后再评价方案。保留本轮意见，阶段04/08、Q08/Q09/Q15 承接实际原型与验收。未修改业务代码。

#### Q08.01 第二次原型反馈：操作复杂度与终端布局

用户原话：「极其繁琐，而且怎么能是整个页面呢手机怎么办，电脑尚且如此了」。明确拒绝上一版默认全页时间轴及繁琐操作方式；未确认具体新布局或技术库。依据 ADR-0002/0009，后续候选须以地图为主要研究界面，时间轴作为紧凑辅助组件，默认仅提供常用时间选择、当前范围及必要反馈，复杂查询、详细事件和研究信息按需展开。PC 与移动端分别设计，移动端不得仅缩小 PC 全页原型；共用历史时间模型、筛选和研究状态。候选：PC 地图底部紧凑时间轴，手机底部可折叠时间栏，直接拖动区间端点、分期快捷选择、按需展开高级查询、按屏幕自动调整信息密度、支持隐藏。上述位置及控件仍为候选，需用实际嵌入地图的双终端交互原型比较并经用户确认。组件技术选择以符合实际操作和布局要求为条件，不因 D3 可定制性提前确定。保留不连续分期、时间不确定性、未知记录、浏览和查询分离等前序规则；具体验收归阶段04/06/08、Q08/Q09/Q15。未实施新界面或测试。

#### Q08.01 用户确认：组件技术选型 C（2026-12-16）

- **用户原答复**：「组件没问题，就是交互要在specs里面重新设计」（此前就新版原型底色提出「黄不垃圾的底色去掉换成灰色」，已将原型底色调整为中性灰）。
- **最终确认方向（方案 C）**：采用 **React 双端独立 UI 组件 + 轻量 D3 纯数学原语（如 `d3-scale`、`d3-array`）** 构建历史时间轴。
  - 公共历史时间逻辑（EDTF 解析、六段/多方案分期、不连续分期组合、确定/可能/不匹配/未知四态分类）保持于独立 TypeScript 模块（承接 ADR-0006、ADR-0010）；
  - 仅引入 D3 纯数学子包负责时间比例尺、刻度与事件密度分箱计算，DOM 结构与双端布局完全交由 React 分别实现 PC 端与移动端组件，共享 Zustand 状态，不采用 `vis-timeline` 成品全宽甘特组件。
- **核心保留项与未定型边界**：
  - **两版交互原型（包括本次含真实 187 路线 / 144 地标 / 309 全球事件 / 22 边界 / 6 分期的双端原型）均不作为正式交互或视觉定稿**；
  - 时间轴的具体交互方式、控件形态、视觉编码、展开层次与移动端手势，**必须在后续 Specs 阶段重新专门设计并经用户确认**；
  - 既有硬约束保持不变：以地图为主研究界面、时间轴作为紧凑辅助层、PC/移动端独立布局共用状态、零新增付费服务。
- **对照源码与真实数据**：原版 [site/index.html#L136-L153](../../site/index.html#L136-L153) 与 [L64058-L64088](../../site/index.html#L64058-L64088)（基线 `b67eb22ed080363bb19986bfa6769d52c1e20108`）仅有年份数字输入与六段按钮，无可视化时间轴；实测原版数据包含前史（`bekovich` 1717、`trade_orenburg_bukhara` 1743–1828）、长尾（`culture_geok_tepe_muqam` 1881–2025）、日/月精细精度地标（`lake_victoria_wood_1838` `1838-02-19`、`simonich_mcneill_1838` `1838-04`–`1838-09`）及 22 个无独立起止年份的历史边界要素。
- **标准与术语**：沿用 ISO 8601-2 / EDTF（ADR-0006）、Brushing and Linking 与 Progressive Disclosure（glossary 既有定义）、WCAG 2.2 触控与键盘无障碍参考（ADR-0008）；新增组件术语登记于 [glossary.md](../../glossary.md#研究可视化组件术语q08)。
- **后续任务与验收归属**：阶段 04/06/08、Q08/Q09/Q15、Specs 承接重新设计双端时间轴交互规范、选定 D3 子包具体版本及打包体积检查、键盘与触控无障碍验收、以及与 MapLibre GL JS 联调实测。本次不安装依赖、不修改业务代码或基线 HTML。

### Q08.02–Q08.04 与 Q08 总体确认（2026-12-16，Codex 受托确认）

- **确认主体与原答复**：本次由 **Codex 受用户授权代为确认**，并明确以下修订生效：
  - **Q08.01 时间轴**：维持用户原决定（React 双端独立组件 + 轻量 D3 纯数学原语，具体交互须在 Specs 重新设计）。
  - **Q08.02 关系图**：采用 **`Cytoscape.js`（Canvas 2D）+ 独立图谱适配层**。对照基线 [site/index.html#L64053](../../site/index.html#L64053) `syncPairs`（4 组）、[L64310–L64318](../../site/index.html#L64310-L64318) 及 160 条路线 288 条人物记载（如阿列克谢·布塔科夫跨 4 条路线、多斯特·穆罕默德汗跨 4 条路线），原生支持有向多边、平行关系弧线与中文标签，且不与 MapLibre 抢占 WebGL 上下文；按需懒加载。网络中心性等指标仅作探索辅助，不代表历史因果或史料可靠性。移动端采用关系卡片列表或局部视图等**具体交互形态列为候选，留待 Specs 设计，不列入已确认要求**。
  - **Q08.03 文献对照与基础 UI（修订生效）**：文献、史料原译文及观点对照由 **React** 实现（对照原版 [site/index.html#L62838](../../site/index.html#L62838) 弹窗折行文献）；**虚拟列表（如 `@tanstack/react-virtual`）、Radix UI（或同类 Headless 无障碍原语）与 Tailwind CSS 仅列为候选，不作为本批已锁定依赖，按实际开发与数据规模需求验证后再选定**；文献对照的 PC 并列、移动端分页或折叠卡片等**具体交互形态亦仅列为候选，留待 Specs 设计**。
  - **Q08.04 Stanford Palladio**：仅走**标准数据交换**（CSV/GeoJSON 导出，承接 PALL-06/PALL-07），不集成旧版 AngularJS/D3 v3 源码。
- **总体产出**：建立 [ADR-0011](../../adr/0011-research-visualization-components.md)（Accepted），保留 Q08.01–Q08.04 全部后续规范与验收任务。

## Q09 终端兼容、双布局切换与降级策略

### Q09 总体确认与技术核实（2026-12-16，Codex 受托确认）

- **确认主体**：本次由 **Codex 受用户授权代为确认**，并补充以下两项技术核实与决策边界，正式写入 [ADR-0012](../../adr/0012-device-compatibility-and-layout.md)。
- **原版源码现状**：固定基线 [site/index.html#L5](../../site/index.html#L5) 仅有 `<meta name="viewport" content="width=device-width, initial-scale=1.0">`，无移动端 `@media` 适配规则。
- **已确认原则**：
  1. 同一 Web 应用采用**视口尺寸与输入能力联合判断**切换 PC/移动端布局；布局切换、窗口缩放及横竖屏旋转时**保留 Zustand 共享研究状态**（会话内是否提供手动切换布局入口列为候选，留待 Specs）。
  2. App 内置浏览器（微信、飞书等 WebView）以**基础浏览可用**为目标，不做专有平台 SDK 特化。
  3. 具体浏览器最低版本（目标：近两年主流 PC 浏览器、iOS Safari 16+、近两年主流 Android Chrome/Edge）与像素断点（目标：`768px`、`1024px`）均**列为待验证目标**；时间轴位置、抽屉形态及手动切换布局等**具体交互设计均列为候选，留待 Specs 设计与确认**。
- **专项核实 1：地形失败与 WebGL 完全不可用的分层处理**
  - **引擎运行条件核实**：经查阅 [MapLibre GL JS 官方文档](https://maplibre.org/maplibre-gl-js/docs/)，MapLibre GL JS 无论是 3D 地形还是 2D 矢量地图均强依赖 WebGL（现代主版本已移除 WebGL1 支持，严格要求 **WebGL2**；不支持或被阻断时构造函数抛出 `GPUInitializationError`，内部不存在非 WebGL 的二维回退路径）。因此**禁止承诺无 WebGL 时仍能使用同一引擎（MapLibre GL JS）显示二维地图**。
  - **场景 A（WebGL 可用，但 3D 地形失败或受限）**：如 DEM 加载失败、移动端 GPU 内存/帧率受限或 WebView 禁地形扩展，则在 **MapLibre GL JS 内关闭 `terrain` 回退至 2D 平面矢量地图**，保留全部筛选与选中状态（承接 ADR-0008 Q05.04）。
  - **场景 B（WebGL 完全不可用或上下文持续丢失无法恢复）**：捕获初始化/上下文错误，防止白屏崩溃；明确提示原因与切换系统浏览器/开启硬件加速指引，同时**保持所有非 WebGL 研究视图（时间轴、筛选、搜索、事件列表、对象详情、文献对照及 Canvas 2D 关系图）完整可用**；是否需要独立的极简非 WebGL 地图回退（如静态/Canvas 2D 概览图或独立按需懒加载 Leaflet 栅格兜底，不承诺长期双引擎维护）留待 Q05.01、Specs 与 Q15 评估决定。
- **专项核实 2：768–1023 像素及宽屏触控设备的布局选择规则（尺寸与版本均列待验证目标）**
  - 依据 W3C [Media Queries Level 4](https://www.w3.org/TR/mediaqueries-4/) 区分主输入（`pointer`/`hover`）与多输入（`any-pointer`/`any-hover`）：
    - **窄视口（待验证目标 `< 768px`）**：无论输入设备（含手机竖屏、折叠屏外屏、PC 窄分屏窗），统一走 **移动端布局**；
    - **中间视口（待验证目标 `768–1023px`）**：主输入为粗指针（`pointer: coarse`）或竖屏（`height > width`）时默认采用 **移动端布局**；主输入为精细指针（`pointer: fine`）且横屏（如 PC 半屏窗或外接键鼠平板）时默认采用 **PC 布局**（辅助面板默认收起等具体形态待 Specs）；
    - **宽视口（待验证目标 `>= 1024px`）**：主输入为鼠标/键盘（`pointer: fine`，含带触屏的 Windows/Surface 笔记本）走 **PC 桌面端布局**（检测到 `any-pointer: coarse` 时兼顾触控目标尺寸）；**纯宽屏触控设备**（如大尺寸 iPad / 安卓平板横屏，`pointer: coarse` 且宽 `>= 1024px`）采用 **PC 空间布局结构 + 触控交互增强模式**（放大触控热区、去除纯 `hover` 触发依赖），避免将单列手机布局硬拉伸到大屏。时间轴位置、抽屉形态与手动切换布局均列候选，待 Specs 设计。
- **专项核实 3（Codex 复核补充）：无主指针（`pointer: none`）或无法判断输入能力时的布局选择（待验证方案）**
  - 适用于纯键盘/辅助设备、无指针终端，或不支持 Media Queries Level 4 交互媒体查询的旧浏览器/受限 WebView。不依赖 User-Agent 猜设备，退回以**可用视口尺寸与方向**为主判据：`< 768px` 走移动端布局；`768–1023px` 竖屏默认移动端布局、横屏默认 PC 布局；`>= 1024px` 走 PC 布局。
  - 上述兜底模式统一启用**保守交互兼容约束**：保障完整键盘焦点导航、满足触控友好目标尺寸、禁止仅靠 `hover` 触发或显示核心功能；运行时不因延迟探测到辅助输入而在操作中途突兀跳切整套页面布局导致焦点/状态丢失。该策略作为待验证方案纳入 Q09-S03 实测验收后写入 Specs。
- **总体产出**：建立 [ADR-0012](../../adr/0012-device-compatibility-and-layout.md)（Accepted），保留 Q09 全部真机、WebView、WebGL 分层降级与断点验收任务。本次不安装依赖、不修改业务代码或基线 HTML。

## Q12–Q14 部署、网页优先与原版保留边界确认（2026-12-16，Codex 受托确认）

- **确认主体**：本次由 **Codex 受用户授权代为确认** Q12、Q13、Q14 总体方向，建立 [ADR-0015](../../adr/0015-deployment-routing-and-migration.md)、[ADR-0016](../../adr/0016-web-first-and-offline-boundaries.md) 与 [ADR-0017](../../adr/0017-baseline-parity-and-content-boundaries.md)。所有线上发布、域名/账号变更及涉及访问权限的改变仍须作者单独确认。
- **Q12 部署与路由隔离（ADR-0015）**：
  - 延续 [README.md](../../README.md) 原则：作者 GitHub 主仓、作者掌控的 Cloudflare 环境方向、过渡子域 `606935.xyz` 与历史页面路径延续；基线交付（阶段 A）与重构交付（阶段 B）严格分开，实际上线另行授权。
  - **专项核查 1（含 2026-12-16 补全核实）：四语两类历史页面路径 vs 缺失/已撤回数据文件隔离**：
    - **源码实查**：[site/index.html#L235](../../site/index.html#L235) 简体正文含 6 条无扩展名根相对路径（`/map_data_period0/period0_map`–`/map_data_period5/period5_map`），而 `data-tw`、`data-en`、`data-ru` 各含 6 条带 `.html` 且无前导 `/` 的文档相对路径（`map_data_period0/period0_map.html`–`map_data_period5/period5_map.html`）。全文件**无 `<base>` 标签**，`applyI18N()`（[L64523](../../site/index.html#L64523)）直接 `el.innerHTML = v`，**运行时无任何 URL 改写**。
    - **根页 vs 分期页连续点击解析差异**：简体因带前导 `/` 无论从根页 `/` 还是从分期页点击均解析为 `/map_data_periodN/periodN_map`（不嵌套）；繁/英/俄从根页 `/` 点击解析为 `/map_data_periodN/periodN_map.html`，但从任意分期页（如 `/map_data_period0/period0_map` 或 `.html`）连续点击下一分期时会按当前目录 `/map_data_period0/` 拼接出**嵌套错误路径**（如 `/map_data_period0/map_data_period1/period1_map.html`），此前仅被 `scripts/serve.mjs` 全局通配回退掩盖。
    - **正式路由白名单与重构目标**：严禁沿用全局通配回退；仅对 `/`、**显式列举的 12 条历史页面路径（6 个分期 × 无后缀与 `.html` 两种形式）**及声明的前端视图路由放行（`.html` 可兼容返回 `200 text/html` 或精确 301/308 重定向至无后缀规范路径），**绝不放开任意 `*.html`、嵌套错误路径、`/releases/*`、`/data/*`、`/assets/*`、`/api/*` 或 `/rest/*`**（缺失及已撤回项强制 `404/410` 非 HTML）。阶段 A 基线复刻如实记录原版繁/英/俄相对路径既有缺陷；阶段 B 重构版在四语下统一规范根相对导航，确保从分期页再次点击与刷新不产生嵌套错误路径。
- **Q13 网页优先与离线边界（ADR-0016）**：首期网页优先，不纳入 Android/iOS 原生应用及完整离线地图/全量离线缓存；后续轻量增强（如 Web App Manifest 或受控缓存）列为待验证项，须先验证与 ADR-0013 版本一致性及撤回失效的兼容性。
- **Q14 原版保留与调整（ADR-0017）**：
  - 保留全部原始资料及功能含义（12 逻辑图层、6 分期与历史路径、4 组配对、309 全球事件、180 原图引用）、四语及缺译标识、地区网络适配能力与原图查阅（**公开展示严格依许可状态执行**）；重构版 `getReliability()` 星级评分仅作内部迁移核对，不面向公众展示为“史料可靠性星级”；原欢迎流程与地区控件具体交互交 Specs 设计。
  - **专项核查 2：原版口令实际用途（不披露任何口令或密钥）**：复查 [site/index.html#L64665-L64671](../../site/index.html#L64665-L64671) 与 [L64778-L64819](../../site/index.html#L64778-L64819)，口令位于 5 步首次访问引导末尾（点击「跳过」亦跳转至该步骤，提示从作者公众号获取访问密码），技术上为纯前端字符串比对并写 `localStorage` 移除全屏遮罩，非服务端认证或数据加密，业务用途是作者公众阅读导流与轻量准入引导。因涉及访问准入与权限策略，**任何变更须由作者明确确认**；私有研究资料保护仍依 ADR-0014 走服务端/边缘鉴权。
  - **专项核查 3（含 2026-12-16 勘误）：187 条路线、`showAll()` 初始化与手工 `applyFilter()` 差异（固定基线 `b67eb22ed080363bb19986bfa6769d52c1e20108` 实测）**：
    - **原始路线记录数 = 187 条**（`ROUTES` 142 + `TRADE_ROUTES` 19 + `CULTURE_ROUTES` 26，无重复 ID）；**全时段折线可绘制数 = 185 条**（`CULTURE_ROUTES` 中 `culture_sikh_empire_fall`（1845–1849，L36504）与 `culture_churchill_malakand`（1897–1898，L36823）仅含 1 个坐标点，被原版 `processRoute()` [L62870](../../site/index.html#L62870) 跳过）；
    - **原版初始化 `showAll()`（[L64090–L64109](../../site/index.html#L64090-L64109)）**：虽把年份输入框设为 `1797–1921`，但并未调用 `applyFilter()`，而是将全部已创建图层加载上屏，故初始化实际对应 **187 条记录 / 185 条可绘制折线**（含 1717 年 `bekovich`）；
    - **手工按相同年份 `1797–1921` 执行 `applyFilter()`（[L64073–L64088](../../site/index.html#L64073-L64088)）**：排除 1717 年前史路线 `bekovich`（L1891，6 坐标点），业务命中 **186 条记录**、折线可绘制 **184 条**；
    - 上述差异仅作原版实况核对，**不作为新版必须复刻的默认行为**；迁移与统计依 ADR-0009 Q06.10 保留单点文化路线并区分记录数、筛选命中数与折线绘制数。
- **待定项与验收去向**：12 条精确历史分期白名单（6 分期 × 2 形式）与四语防嵌套验证、CDN Purge 实测、大陆/海外开放底图可达性、2 条单点文化路线几何归类、原图许可逐项核对及欢迎/访问口令作者确认，均登记于 [TASKS](../archive/tasks-2026-12-23.md#q12q14-覆盖与后续任务) 并由 Specs、阶段 01/03/04/08/09 及 Q15 验收承接。本次不推送、不部署、不修改业务代码。

## Q15 可执行验收体系确认（2026-12-16，Codex 受托确认）

- **确认主体**：本次由 **Codex 受用户授权代为确认** Q15 总体方向，建立 [ADR-0018](../../adr/0018-acceptance-and-verification-framework.md)（Accepted）与可执行检查表 [specs/acceptance-checklist.md](../../specs/acceptance-checklist.md)。
- **核心原则**：按**基线交付（阶段 A）、重构实施（阶段 B）、预发布演练、正式发布后烟测**四阶段分离验收；完整追溯 Q01–Q14；每项显式标注前提、动作、预期、检查方式与当前状态（全部未执行），**缺少实机设备或未固化性能阈值前严禁标记通过**。
- **Q06-S13 共同交集实证用例（写入检查表 AC-B08）**：
  - 使用原版 `trade_bukhara_herat_persia`（`1700–1828`，[L32863](../../site/index.html#L32863)），在 **第一段 P1（`1828–1842`）+ 手工年份 `1800`** 组合下，两条件共同交集 `[1828,1842] ∩ [1800,1800] = ∅`，预期结果为空（修正原版 [L64079](../../site/index.html#L64079) 分别判定导致 1800 与 1828 跨年误命中的缺陷）；同时覆盖共享端点（`1828`）与不连续分期（如 `P0 + P4` 与手工区间共同交集）。
- **仍需作者/用户明确决定的事项清单**：
  1. [ADR-0019](../../adr/0019-scholar-platform.md) 已确认取消原欢迎流程及共享口令。邀请注册、加入项目和编辑授权见[账号与项目权限](../../specs/scholar-platform.md#账号与项目权限)。草稿查阅权和访客可见范围分别按 D06.05、D06.07 执行。地区控件和手机登录页待定。
  2. 新版初始打开地图时的默认时间范围策略（是否默认全时段含 1717 前史，还是仅主区间 `1797–1921` 并提示前史开关，不照搬原版 `showAll`/`applyFilter` 不一致）；
  3. 180 组历史原图及未来数字副本的逐项公开许可状态（Q04 / Q14）；
  4. 基线是否单独上线、上线时间、平台云账号和代码主仓的管理归属。正式域名已确定为 `gis.606935.xyz`，实际配置和上线需另行授权。
  5. 已确定 Cloudflare 托管与在线维护。数据库、身份服务、导入细节和反馈防滥用措施待选。云账号开通、绑卡和费用须另行授权。
  6. 阶段 01 发现的重复 ID（如 `period_sergeev_1856`、`period_panjdeh_1885`）、2 条单点文化路线归类及 4 组 `syncPairs` 历史关系定性核实（阶段 01 / Q02 / Q06）。
- **必须等待实测后再固化的事项清单**：
  1. MapLibre GL JS 与 Leaflet 同数据专项对照结果及最终引擎版本与替换放行（Q05.01 / AC-B06）；
  2. 开放基础地理底图、区域/分级 DEM 源在大陆与海外网络的实际可达性、加载耗时、2D/3D 切换与弱机回退表现（Q05.03–04 / AC-B06、B07、L03）；
  3. 浏览器最低支持版本矩阵、`< 768px` / `768–1023px` / `>= 1024px` 像素断点、纯键盘/无主指针兜底、以及微信/飞书内置浏览器真机实测结果（Q09 / AC-B10、B11）；
  4. 无 WebGL2 场景下是否需要独立轻量化非 WebGL 地图回退的实测评估（Q09-S02 / AC-B07）；
  5. 虚拟列表、Radix UI（或同类无障碍原语）与 Tailwind CSS 等 Q08.03 候选库按实际需求验证结果（Q08.03 / ADR-0011）；
  6. 客户端筛选、空间查询、全文搜索与关系图在基线及扩展数据集下的实测性能基线，以及演进服务端检索/在线数据库的量化触发阈值（Q10-S03 / D04 / AC-B13）；
  7. 预发及线上路由四类断言（含 12 条精确历史白名单、四语连续点击防嵌套及非白名单 `.html`/数据 `404/410`）、下线物理清除与 CDN Purge 实测、防复活前向重建演练（Q10-S02 / Q12-S01 / AC-A02、P02、P03、L01、L02）。
- **边界声明**：本轮仅完成 Q15 文档归档与本地提交，**不自动启动开发、不安装依赖、不修改业务代码、不推送、不部署**。

## 2026-12-16 用户确认正式产品范围

[ADR-0019](../../adr/0019-scholar-platform.md) 更新了正式产品的适用对象、登录和维护方式。大博弈作为平台内的研究项目保留。详见[前后台与前端调研](scholar-platform.md)和[首期要求](../../specs/scholar-platform.md)。

### Q15-S02 大博弈初始时间范围

2026-12-17，已确认 A。用户提出「继续讨论吧任务下一个阶段」。按 [Q06.10 和 Q06.12](../../adr/0009-coordinated-research-views.md#L28-L30)，仅讨论大博弈项目首次打开普通入口与恢复默认视图时的时间筛选。默认年份由项目确定，无指定年份的通用标准。

基线 b67eb22 的[希瓦远征](../../site/index.html#L1891-L1896)发生于 1717 年。[原版初始化与筛选](../../site/index.html#L64073-L64109)的数量差异见 [ADR-0017](../../adr/0017-baseline-parity-and-content-boundaries.md#L25)。

候选 A 按题名限定 1797–1921 年，便于研究主体时期。B 不限年份，新增年代自动纳入。C 固定 1700–1921 年，含前史，后续扩大范围需调整配置。建议 A。三项均保留原始资料。阶段 06、08 按选定范围对照首次打开、原条件再次筛选及恢复默认时的年份、路线记录数与可绘折线数。

用户答复「确认采用 A，继续下一个问题。」大博弈普通入口首次打开和恢复默认均按 1797–1921 年筛选。前史资料保留。按相同条件再次筛选时结果一致。沿用[默认状态](../../glossary/visualization.md#ui.default)定义及项目级配置规则。阶段 06、08 见 [AC-B04](../../specs/acceptance-checklist.md#L34)，尚未实施或验收。

### Q15-S02.02 原图许可核对

2026-12-17，待确认。固定基线 b67eb22 的[简体中文原图引用](../../site/index.html#L62616)按路线标识计 180 条，按名称原文去重为 33 种。其中 11 条引用「Pottinger 1816年俾路支地图」。[路线弹窗](../../site/index.html#L62839)按路线标识读取图名并显示文字。此处未提供对应副本或许可。名称数量不足以确定原图版本和副本数量。

按 [Q04](../../adr/0007-historical-source-model.md#L29) 与 [Q14](../../adr/0017-baseline-parity-and-content-boundaries.md#L28) 保留引用及合法外链，许可未知的副本不公开。[都柏林核心元数据术语 license](https://www.dublincore.org/specifications/dublin-core/dcmi-terms/#license)描述许可文件，仅供记录方式参考。

待决定首期核对范围。A 仅整理原有引用，延后查找副本。B 逐组核对馆藏目录和合法外链，已有明确副本时逐份核对许可。C 同时为所有引用查找数字副本并逐份核对。建议 B。各方案均保留全部路线关联，同名不自动合并。阶段 01、03 登记可识别的版本、来源及未知项，阶段 08 按 AC-B03、AC-P01 检查。尚未确认任何副本的公开许可。

### 2026-12-19 分期与手工年份

[Q06-S13 状态联动](specs-review.md#状态联动)已核对两种输入顺序、单项解除及全球事件按年分组。原型未通过三项对照，转 AC-B08、AC-B09。交互方案仍由用户选择。

## 2026-12-19 查询与地图的交接

按[时间匹配](../../specs/date-match.md)区分独立时间、未知与父路线关联。地图和明细均不得由[候选折点](../../specs/geometry-exchange.md)推断到访，或按同名键覆盖[对象修订](../../specs/object-identity.md)。原型未独立查询途经点，三条多位置事件缺少点位，原型差异转 AC-B01、AC-B06、AC-B08、AC-B09。候选关系、时间未知及多位置的交互和视觉呈现仍由用户决定。

## 第六批检索与计数

[标题文字与筛选年份](../../specs/date-match.md#q03-s0701-标题与筛选年份)和[书目检索](../../specs/reference-occurrence.md#q04-s0102-书目检索)共用当前条件、全局查找及可读范围的界限。一个对象命中多个可读位置仍计一次。原型查询函数在全局模式中把范围外命中列为地图候选。地图如何表达范围外命中由用户决定，原型行为不作定稿。

## 前端搭建与读取范围

Q07-S08.01 依[前端构建条件](../../specs/frontend-build.md)先查主仓和原型差异。Q07.06 依[异步读取隔离](../../specs/query-isolation.md)核对项目、账号、权限、修订和版本。技术与工程分别实测，见[四条主线](../archive/tasks-2026-12-23.md#四条主线)。地图、时间轴、跨视图交互和视觉取舍保留给用户。

## 公共查询、统计年份与分期直达

Q07-S08.02 的[独立复算](../../specs/frontend-boundary.md)显示原型在 1717 年单例上出现统计年份与查询年份不同。Q08.01 设计时需区分资料年份与显示区间，未选择显示方案。Q12-S01 的[分期链接和本地请求](../../specs/release-files-and-routes.md#大博弈分期路径)按语言核对，实际浏览器和正式托管另验。
