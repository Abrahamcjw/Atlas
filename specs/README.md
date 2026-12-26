# 功能与数据规范

按问题查已确认的前提、操作、预期与禁止结果。每项验收条件（AC）指明适用范围并关联[原题](../discovery/index.md)。正式结果只在[验收表](acceptance-checklist.md)按范围和版本维护。

| 范围 | 入口与边界 |
| --- | --- |
| 通用历史时空研究平台 | [对象身份](object-identity.md)、[时间交集](time-intersection.md)、[坐标使用](coordinate-eligibility.md)、[引文位置](citation-locators.md)、[公共查询与界面边界](frontend-boundary.md)。公共规则独立于专题与界面。 |
| 大博弈与中亚研究 | [原版保留范围](../adr/0017-baseline-parity-and-content-boundaries.md)、[四语来源](source-correspondence.md)、[资料待核项](../data/README.md)。分期、分类、图层、语言与署名按本项目配置。例如 AC-B08 用布哈拉商路检验通用交集规则。 |
| 独立技术验证 | 只在对应案例内验证专项要求。推广须经[主项目回验](../engineering/workflow.md#主项目回验)。 |

## 独立案例

[珠峰规格](everest-1960.md) · [分版本验收](acceptance-checklist.md#case-01-独立案例) · [讨论与原答](../discovery/topics/everest-1960.md)。问题、验收项与旧号映射见[记录规则](../discovery/question-protocol.md#确认后的记录与核对)。

## 平台参考资料

第 1–12 批的 25 份参考规格及配套检查于 2026-12-20 冻结，停止按批新增零散规格和内存模拟测试。[学术工作流](research-workflow.md)和[验收条件](acceptance-checklist.md)随用户决定更新。

> **四条跨规范核心不变量**（贯穿以下 25 份参考规格，实施阶段直接由 Schema、领域模块与数据库约束统一落实）：
> 1. **来源可追溯**：每条记录保留快照、语言、原表与原位标识，不按易冲突的旧 ID 或展示字符串反推身份。
> 2. **修订防重放**：修改原值、换版或重传后生成新修订，旧核定/旧选择不得跨修订沿用。
> 3. **权限先隔离**：查询、搜索、计数、地图候选与交换均先按项目/版本/字段授权过滤，受限内容不泄露且不静默改写史料。
> 4. **原件不静默覆写**：未提供字段、缺译、无坐标、单点路线及待核冲突一律显式保留，不补值、不截断、不误删。

[暂缓范围](../TASKS.md#暂缓范围)包括多学者协作、权限、发布部署和双端适配等方案。[早期原型方案](../adr/0025-technical-prototype-evaluation.md)已由 [ADR-0028](../adr/0028-case-driven-vertical-slices.md) 替代。下表保留当期评估，候选和模拟结果不作正式验收结论。

## 已建立规范文件

| 文件 | 范围 | 状态 |
| --- | --- | --- |
| [tabular-import.md](tabular-import.md) | Q10-S01.01–02 附加列、重传与撤权 | 隔离试验通过，待实际集成 |
| [source-correspondence.md](source-correspondence.md) | Q02-S07.01–03、S05.02 四语来源、旧引用、导出和本语途经点 | 已核对，差异保留，作者判定待实现 |
| [time-intersection.md](time-intersection.md) | Q15-S02.03、Q06-S13 手工年份与分期 | 状态参考通过，原型三项不符，交互设计待定 |
| [geometry-exchange.md](geometry-exchange.md) | Q01、Q02-S05 原件、交换几何与途经点候选 | 二维参考通过，参考系待核 |
| [object-identity.md](object-identity.md) | Q02-S01、S02.01、S03.01、S04 身份、路线分类、同步配对与计数 | 模拟身份验证通过，原型索引有冲突 |
| [date-match.md](date-match.md) | Q03-S04、S06、S07.01 日期四态、路线关联与标题年份 | 指定时间角色下参考通过，完整历法及实际查询待验 |
| [time-roles.md](time-roles.md) | Q03-S07.02、S08、Q04-S06 边界有效期与文献时间 | 22 个要素无独立有效期，冲突留待核定 |
| [source-validation.md](source-validation.md) | Q07.05 书目和链接结构、顺序与原位 | 四语两字段对照通过，正式 Ajv 未验 |
| [classification-relations.md](classification-relations.md) | Q02-S02.02、S03.02 分类、来源路线及途经记录 | 四语来源检查，原型简体换类 3 条 |
| [import-dates.md](import-dates.md) | Q07.05、Q10-S01 日期原值、精度与未提供字段 | 已复现精度损失和结束日期遗漏造成的漏查。跨项目[资料核查](../data/quality.md)仅离线验证 |
| [release-rollback.md](release-rollback.md) | Q10-S02 分包、下线、撤回和回退 | 仅内存模拟，正式发布和权限服务未验 |
| [calendar-evidence.md](calendar-evidence.md) | Q03-S01、S02 历法名称、双历并记和公历对照 | 仅核原文证据，未实施转历 |
| [import-roundtrip.md](import-roundtrip.md) | Q10-S01 补充更新、重传、原位置回查 | 87 条内存记录复验。另有[真实样表换序与未归类工作表](../data/transfer-checks.md) |
| [session-recheck.md](session-recheck.md) | Q07.06 静止页面、跨会话撤权及恢复 | 手动触发复查，未实测清除时延 |
| [citation-locators.md](citation-locators.md) | Q04-S01、S05 书目页段、具体引文位置和版本 | 参考检查通过，未核定真实版本和引文 |
| [import-accounting.md](import-accounting.md) | Q10-S01 工作表、来源行、辅助资料和外部补入 | 参考检查通过，[混合表](../data/disposition-checks.md)复现未归类行无提示 |
| [coordinate-eligibility.md](coordinate-eligibility.md) | Q01、Q05 地标核定、查询、制图与交换 | 仅隔离验证，原型地图候选仍包含无效点 |
| [external-references.md](external-references.md) | Q04-S07.01 四语网址、正文线索和读取范围 | 已清点并模拟撤权，真实许可与公开产物未验 |
| [reference-occurrence.md](reference-occurrence.md) | Q04-S01.01 原始书目、出现位置与链接 | 简体六表回查通过，原型书目漏查，作品及版本未核定 |
| [reference-resolution.md](reference-resolution.md) | Q04-S04.01、S05 组合书目、作品合并和撤销 | 模拟回查通过，原型误拆和网址配文变化待处理 |
| [legacy-rating.md](legacy-rating.md) | 业务 Q04-S03.01 旧星级、完整性及学术评价边界 | 复算通过，真实公开产物待核 |
| [frontend-build.md](frontend-build.md) | 技术 Q07-S08.01 主仓与独立原型构建条件 | 原型复用现有依赖构建成功，正式构建未验 |
| [frontend-boundary.md](frontend-boundary.md) | Q07-S08.02 公共查询与框架依赖 | 原型查询可单独复算，1717 年错组待处理 |
| [query-isolation.md](query-isolation.md) | 工程 Q07.06 / Q10 返回顺序、漏通知与重连 | 内存模拟通过，真实授权、缓存和服务端未验 |
| [release-files-and-routes.md](release-files-and-routes.md) | Q10、Q12-S01 公开文件与分期路径 | 原型带入样表，本地服务全局回退，实际撤回与托管未验 |
| [scholar-platform.md](scholar-platform.md) | 多学者研究平台的首期范围、[账号与项目权限](scholar-platform.md#账号与项目权限) | 已暂停，保留历史要求 |
| [research-workflow.md](research-workflow.md) | 五阶段学术工作流（Q16–Q25）及 [D06 录入与关联](research-workflow.md#录入与关联) | 已确认要求和候选设计分列。旧进度见[归档队列](../discovery/archive/tasks-2026-12-23.md#五阶段使用工作流决策队列) |
| [acceptance-checklist.md](acceptance-checklist.md) | Q15 四阶段可执行验收检查表（追溯 Q01–Q14，承接 ADR-0018） | 主项目与独立验证分区，执行状态以表内对应记录为准 |

## 候选规范领域

- GIS 空间数据与历史时间
- 历史内容、对象关联及文献资料
- 地图、图层、制图及时间筛选
- 搜索、内容详情及路线动画
- PC 交互规范、移动端交互规范、共享视图状态及终端兼容验收（ADR-0002、ADR-0012 暂停，当前前端标准见[设计入口](../design/README.md)）
- 多语言、地区版本及反馈

标准 GIS 原则已确认；具体数据约束、交互行为及验收条件逐项确认后记录。原版代码是分析基准，不自动代表新应用的全部要求。

## 待编写规范的事项来源

- [Q02 历史对象与关联模型事项清单](../discovery/topics/spatial-data-model.md#q02-事项范围与后续工作清单2026-12-15)：Q02-S01–S10。编写相关 Specs 时逐项承接，标明规范位置、适用条件及验收要求；跨主题事项引用相应规范。清单中的候选内容尚不代表正式 Specs，具体要求需按项目规则确定。历史去向见归档队列。

- Q02-S10 · 数据、制图、维护、查询和发布规范需区分公共模块与专题配置。大博弈是核心研究课题。[多学者协作方案](../adr/0019-scholar-platform.md)已暂停，保留不同项目分期互不干扰的验证场景。

- [Q03 历史时间模型事项清单](../discovery/topics/spatial-data-model.md#q03-事项范围与阶段性回顾2026-12-15)：Q03-S01–S12，依据 [ADR-0006](../adr/0006-historical-time-model.md)。逐项承接时间表达、历法、分期、查询、相对时间、组成部分时间、有效期间、来源、修订发布、多语言、原始数据质量及查询呈现；标明规范位置、适用条件、验收要求及跨主题依赖。具体候选内容仍待确认，历史去向见归档队列。

- [Q04 文献与研究模型事项清单](../discovery/topics/spatial-data-model.md#q04-事项范围与阶段性回顾2026-12-15)：Q04-S01–S12，依据 [ADR-0007](../adr/0007-historical-source-model.md)。逐项承接文献、版本、片段、研究判断、可靠性、引用、时间角色、授权、书目交换、原始资料映射、多语言、维护及公共接口；具体规范和验收条件待设计，历史去向见归档队列。

- [Q05.05 历史专题制图与视觉编码](../discovery/topics/spatiotemporal-interaction.md#q0505-历史专题制图与视觉编码)：用户已确认重新设计制图规范，原版视觉配置仅作迁移参考。后续独立编写制图 Specs，覆盖符号映射、图例同源、视觉层次、比例尺相关渲染、地图综合、重叠及标注、二维三维、色觉差异、PC/移动端和真实数据验收。具体样式及阈值未确认；不改变原始历史数据及分类含义。

- [Q05 地图引擎与图层功能](../discovery/topics/spatiotemporal-interaction.md#q05-地图引擎与图层功能)：Q05.01–10 总体方向已确认，依据 [ADR-0008](../adr/0008-map-engine-and-cartography.md)；详细 Specs 及专项测试仍待完成。除独立制图规范外，逐项承接地图引擎比较、逻辑图层与专题配置、底图数据及样式、DEM、空间及历史时间推演、[历史原图配准](#q0507)、自动视野及受约束调整、历史事件空间表达、地图投影及全球地球视图。Q06 负责事件组关联信息查看、地图与列表/时间轴联动、选择及保存恢复；Q09 负责终端适配。各规范明确标准条款与适用性、业务规则、配置校验、失败处理、真实数据验收及未决技术选型；标准引用见 D03，术语见 [glossary](../glossary.md#地图与历史专题制图术语q05)。

- <a id="q0507"></a>[Q05.07 历史原图配准](../discovery/topics/spatiotemporal-interaction.md#q0507-历史原图的地理配准与叠加)（2026-12-26 修订，待实施）：提供原图与控制点后，平台可直接调用 Allmaps 完成转换，无需先用 QGIS 导出。保留外部成果导入和 QGIS 对照。原图、控制点、变换参数、误差及派生版本可追溯，禁止覆盖历史几何。二维叠加与三维倾斜地形分别验收，失败时保留原图查阅。完整在线编辑器不列入首期要求。
- [Q06.01 多视图联动机制](../discovery/topics/spatiotemporal-interaction.md#q0601-多视图联动机制)：公共筛选及关联规则、全局和局部作用范围、视图映射与独立对照方向已确认。后续设计具体查询、状态及作用范围、选择与筛选、时间角色、无定位对象、计数、空状态和真实数据验收；技术实现待 Q07/Q08，终端待 Q09。CMV 和 Palladio 为方法及实现参考。Q06 总体方向依据 ADR-0009 已确认。

- [Q06.02 专题与时间筛选的组合规则](../discovery/topics/spatiotemporal-interaction.md#q0602-专题与时间筛选的组合规则)：属性及明确关联共同筛选、节点自动显示、共享身份与统计去重。承接 Q05.02 公共节点图层问题；后续设计组合逻辑、时间角色、专题成员、关联路径、计数及显示规则，使用原版实际数据验收。具体规则仍待确认。

- [Q06.03 历史对象的选择与关联定位](../discovery/topics/spatiotemporal-interaction.md#q0603-历史对象的选择与关联定位)：独立对象选择、明确关联定位、无坐标对象详情与关联视图、区分当前及关联对象。后续定义身份、关联方向、未结构化资料命中、定位原因、筛选与选择状态、高亮及返回，沿用 Q02–Q05；真实数据验收和具体交互待 Specs。

- [Q06.04 默认展示与渐进式信息展开](../discovery/topics/spatiotemporal-interaction.md#q0604-默认展示与渐进式信息展开)：核心信息默认展示、详细资料按需展开、研究信息独立访问、按对象类型配置和终端适配；原示意布局未确认。后续设计字段、界面、展开及返回状态、完整资料访问、可访问性和真实数据验收。

- [Q06.05 搜索范围与当前筛选条件](../discovery/topics/spatiotemporal-interaction.md#q0605-搜索范围与当前筛选条件)：全局和当前范围搜索、范围外提示、原筛选保持及主动调整方向已确认。后续定义搜索范围、未知状态、定位及临时高亮、详情访问、返回、计数及真实数据验收；搜索技术待 Q11，具体交互待 Specs。

- [Q06.06 历史关联与比较研究](../discovery/topics/spatiotemporal-interaction.md#q0606-历史关联与比较研究)：保留原配对并迁移关系模型，支持多对象临时比较、并列及叠加，临时比较与正式历史关系分离。后续核对配对含义和来源，设计比较集合、筛选、视图同步、图例、高亮及恢复，实际界面与验收待 Specs。

- [Q06.07 语义缩放与信息密度控制](../discovery/topics/spatiotemporal-interaction.md#q0607-语义缩放与信息密度控制)：自动显示、常规录入无新增必填项、有限可选调整；与 Q05.05 制图规范共同定义细节级别、优先级、配置约束、选中对象及筛选计数保持、终端适配和真实数据验收。不以显示规则推定学术重要程度。

- [Q06.08 路线推演控制与时间轴联动](../discovery/topics/spatiotemporal-interaction.md#q0608-路线推演控制与时间轴联动)：两种推演模式分别控制、按模式同步、时间资料不足时说明限制、空间演示不增加常规必填项。承接 Q05.06，后续定义播放进度、速度、暂停、时间轴、筛选与选择状态、资源管理及真实数据验收，具体控件待 Specs。

- [Q06.09 研究视图的保存、恢复与分享](../discovery/topics/spatiotemporal-interaction.md#q0609-研究视图的保存恢复与分享)：自动记录、多个视图保存/恢复/重置/分享、数据与配置版本、首期本地优先。承接 PALL-05 与 Q05.08，后续定义状态字段、版本兼容、权限、导入校验、缺失资源、跨终端恢复和真实数据验收；具体格式及存储选型待 Specs/Q10。

- [Q06.10 筛选结果、地图显示与统计数量](../discovery/topics/spatiotemporal-interaction.md#q0610-筛选结果地图显示与统计数量)：修订 C 已确认，承接 ADR-0005/0006/0007、Q02-S04/S05、Q03-S04/S06、Q04.03/04/06 及 Q06.02/07。独立定义统计单位、对象身份、整体/组成、地点/到访、文献作品/版本/引用及原始条目、范围、时间匹配状态、数据版本、分母、去重和未转换覆盖范围；区分业务结果及地图可见数量，保留原版迁移核对指标，统计与学术可靠性分离。具体算法及真实数据验收待 Specs/Q10/Q11/Q14/Q15，作者确认流程归 D01。

- [Q06.11 空间范围筛选与地图视野](../discovery/topics/spatiotemporal-interaction.md#q0611-空间范围筛选与地图视野)：默认地图浏览与空间查询分离，主动视野及自定义区域查询，组合时间专题，未知位置独立处理，历史边界缺失不自动替代。后续定义区域来源、版本、空间谓词、坐标参考系、关联位置、视图及统计、保存恢复与真实数据验收；具体控件和算法待 Specs。

- [Q06.12 筛选清除、显示清除与状态重置](../discovery/topics/spatiotemporal-interaction.md#q0612-筛选清除显示清除与状态重置)：独立状态、按作用范围操作、项目级默认配置及必要恢复。后续定义清除、重置、恢复及临时资源清理，保护已保存视图及正式历史资料；具体转换、撤销范围、界面和真实数据验收待 Specs。

- [Q06 阶段性覆盖核对](../discovery/topics/spatiotemporal-interaction.md#q06-阶段性覆盖核对待用户总体确认)：Q06.01–12 已逐项确认，具体 Specs、实现与测试均待完成。承接 Q03-S12 的共同时间交集、事件组及图例范围、未知与空结果等专项检查（Q06-S13）；外部标准版本和条款按适用范围核实。总体方向已确认，依据 [ADR-0009](../adr/0009-coordinated-research-views.md)；十二项后续任务及 Q06-S13 全部保留。

- [Q07.01 前端框架选型](../discovery/topics/spatiotemporal-interaction.md#q0701-前端框架选型)：React 方向已确认，公共历史业务模块独立于框架，PC/移动端共用业务与独立地图接口。后续定义模块依赖、接口、地图生命周期、状态及终端切换、独立测试、依赖许可和性能验收。语言和构建工具见 Q07.02、Q07.03。依赖版本见[锁定文件](../package-lock.json)，组件按具体需求确认。Q07 总体方向已确认，依据 [ADR-0010](../adr/0010-frontend-architecture.md)。

- [Q07.02 开发语言与类型检查](../discovery/topics/spatiotemporal-interaction.md#q0702-开发语言与类型检查)：严格 TypeScript 和独立运行时数据校验已确认；保留原版 HTML 与提取脚本。后续定义公共类型、输入检查、未知状态、错误报告、自动检查及真实/异常数据验收；具体字段规则由相应业务 Specs 规定。校验库见 Q07.05，版本见[锁定文件](../package-lock.json)。

- [Q07.03 前端构建工具选型](../discovery/topics/spatiotemporal-interaction.md#q0703-前端构建工具选型)：Vite 与独立类型检查已确认，保留基线运行及检查命令；后续定义构建命令、资源路径、版本及环境配置、兼容目标、失败处理与静态产物验收，部署要求见 Q12。

- [Q07.04 共享状态管理方案](../discovery/topics/spatiotemporal-interaction.md#q0704-共享状态管理方案)：Zustand 与独立状态模块、选择性订阅及会话隔离已确认。承接 ADR-0009，后续定义实例生命周期、状态类别与作用范围、更新及订阅、派生结果、地图及播放资源、保存恢复接口；验证双布局、独立会话、查询与统计保持及高频交互，具体规范待设计。

- [Q07.05 运行时数据校验方案](../discovery/topics/spatiotemporal-interaction.md#q0705-运行时数据校验方案)：JSON Schema Draft 2020-12 + Ajv 及独立业务规则检查已确认；后续定义 Schema 版本、公共类型一致性、校验入口、错误报告、原始输入和未知状态处理、跨语言及批量验收；服务端写入和数据库约束由 Q10/Q11 承接。

- [Q07.06 数据读取与缓存方案](../discovery/topics/spatiotemporal-interaction.md#q0706-数据读取与缓存方案)：TanStack Query 与独立数据访问接口已确认，操作状态与异步读取分离；后续定义查询标识、版本、缓存有效期及失效、错误、取消、权限隔离及实际资料验收，保护研究会话指定版本；存储与服务由 Q10/Q11、离线由 Q13 承接。

- [Q07.07 前端自动化测试方案](../discovery/topics/spatiotemporal-interaction.md#q0707-前端自动化测试方案)：Vitest + Playwright 已确认，保留 node:test；业务规则、组件、集成及完整浏览器流程分别检查。具体测试案例、覆盖、设备、性能及通过条件由相关业务 Specs、Q09/Q15 与 Engineering 定义。

- [Q07 阶段性覆盖核对](../discovery/topics/spatiotemporal-interaction.md#q07-阶段性覆盖核对待用户总体确认)：七项及总体方向已确认，依据 [ADR-0010](../adr/0010-frontend-architecture.md)；Q07-S08 跟踪版本兼容、可重复构建、依赖与工程检查及资源专项设计，具体规范、实施和验收尚未完成。

- [Q08.01 历史时间轴组件与双端交互规范](../discovery/topics/spatiotemporal-interaction.md#q0801-用户确认组件技术选型-c2026-12-16)：已确认技术路线 C（React 双端独立组件 + 轻量 D3 纯数学原语，公共时间模型独立于框架）；**用户明确要求具体交互须在 Specs 阶段重新专门设计**，前期原型不作为正式交互或视觉定稿。后续规范须覆盖地图为主视图的紧凑嵌入形态、PC/移动端独立交互与手势、前史/长尾/混合精度/不连续分期与时间未知对象的呈现、无障碍及 MapLibre 联调验收。

- [Q08.02–Q08.04 关系图、文献对照与 Palladio 交换规范](../discovery/topics/spatiotemporal-interaction.md#q0802q0804-与-q08-总体确认2026-12-16codex-受托确认)：依据 [ADR-0011](../adr/0011-research-visualization-components.md)（Codex 受托确认），关系图采用 `Cytoscape.js`（Canvas 2D + 独立适配层，按需懒加载），文献对照由 React 实现（虚拟列表、Radix UI 与 Tailwind CSS 列为候选按实际需求验证），Palladio 仅通过标准 CSV/GeoJSON 数据交换对接。移动端关系卡片、文献并列/分页或折叠等具体交互、视觉编码、版本及性能验收均列候选并待 Specs 设计。

- [Q09 终端兼容、双布局切换与分层降级规范](../discovery/topics/spatiotemporal-interaction.md#q09-总体确认与技术核实2026-12-16codex-受托确认)（方案暂停）。原决定见 [ADR-0012](../adr/0012-device-compatibility-and-layout.md)（Codex 受托确认），采用视口尺寸与交互媒体特性（`pointer`/`hover`/`any-pointer`）联合判断布局，切换布局保留研究状态，内置浏览器以基础浏览为目标；严格区分 3D 地形失败（MapLibre 内回退 2D）与 WebGL 完全不可用（提示 + 非 WebGL 视图保持可用，禁止承诺同引擎 2D，按需评估独立地图回退）；明确 `< 768px`、`768–1023px`、宽屏触控及无主指针/无法判断输入能力时的视口+方向+保守兼容兜底策略（待验证方案）。时间轴位置、抽屉与手动切换布局均列候选留待 Specs，所有尺寸断点与浏览器最低版本均为待验证目标，须结合真实设备矩阵在 Specs/Q15 固化。

- [Q10–Q11 数据存储、公开版本发布一致性与权限隔离规范](../discovery/topics/historical-data-management.md#q10q11-数据存储发布隔离与后端边界确认2026-12-16codex-受托确认)（方案暂停）。原决定见 [ADR-0013](../adr/0013-data-storage-and-release-isolation.md) 与 [ADR-0014](../adr/0014-backend-services-and-access-isolation.md)（Codex 受托确认），定义私有研究资料与公开版本隔离、在线维护表单与表格上传（结构化数据选用 D1，见 [Q18.01](research-workflow.md#q18-01)，正式环境待验证）、白名单分包发布与客户端查询优先、未获许可副本与可公开书目分离、受限引用阻断提示（禁止自动改写史料）、旧版下线直链物理撤除与 CDN 失效、基于永久撤回清单的回退防复活与前向重建、两阶段发布与单会话版本锁定、以及反馈与维护分权（反馈默认仅作者可读）。采用 Cloudflare，收费、绑卡与外部账号开通未授权，待后续专项确认与实测。

- [Q12–Q14 部署路由隔离、网页优先与原版保留边界规范](../discovery/topics/spatiotemporal-interaction.md#q12q14-部署网页优先与原版保留边界确认2026-12-16codex-受托确认)。Q12–Q13 暂停，Q14 原版内容保护继续有效。原决定见 [ADR-0015](../adr/0015-deployment-routing-and-migration.md)、[ADR-0016](../adr/0016-web-first-and-offline-boundaries.md) 与 [ADR-0017](../adr/0017-baseline-parity-and-content-boundaries.md)（Codex 受托确认），定义基线与重构分离交付、原版 6 个分期 × 2 种形式共 12 条实查历史路径（无后缀 `/map_data_period0/period0_map`–`period5_map` 与带 `.html` 后缀）精确白名单兼容或重定向（仅此 12 条作 `.html` 例外，严禁放开任意 `.html`、嵌套错误路径或缺失/已撤回数据文件回退首页）、区分原版繁/英/俄相对路径二次点击嵌套缺陷与重构版四语防嵌套目标、首期排除原生与完整离线地图的网页优先边界、原版资料与功能保留（区分原版 `showAll()` 初始化 187 记录/185 折线与手工 `applyFilter(1797,1921)` 186 记录/184 折线且不作新版必须复刻行为，保留 2 条单点文化路线）、四语缺译标识、地区网络适配、原图许可过滤、星级仅内部迁移核对，新版取消原欢迎流程和旧口令，多用户登录方案暂停。地区控件待设计，实际发布另行确认。

- [Q15 分阶段可执行验收规范](../discovery/topics/spatiotemporal-interaction.md#q15-可执行验收体系确认2026-12-16codex-受托确认)：依据 [ADR-0018](../adr/0018-acceptance-and-verification-framework.md)（Codex 受托确认），由 [acceptance-checklist.md](acceptance-checklist.md) 统一跟踪基线交付、重构实施、预发布演练与正式发布后烟测四阶段检查，覆盖 Q01–Q14、Q06-S13 共同交集实证用例与 12 条精确历史路径四语防嵌套隔离验证；未执行、缺真机或未定量化阈值项严禁标通过。
