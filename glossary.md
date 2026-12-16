# 项目术语

状态：依据基线 HTML、已确认 ADR 和 Discovery 持续维护。具体业务定义、字段及算法随 Specs 确认；参考技术不因进入术语表而成为正式选型。

| 术语 | 当前含义 | 源码 |
| --- | --- | --- |
| Route（路线） | 具有空间坐标序列及历史时间范围的记录 | ROUTES、TRADE_ROUTES、CULTURE_ROUTES |
| Waypoint（路线节点） | 关联某条路线的地点记录 | WAYPOINTS |
| Marker（地标） | 具有地点坐标的历史标记记录 | MARKERS、NONCOMBATANT_MARKERS、PERIODIZATION_MARKERS |
| Period（分期） | 项目采用的历史年份区间 | PERIODS |
| Global Event（全球同期事件） | 区域历史的同期背景记录 | GLOBAL_EVENTS |
| Reference（参考文献） | 历史记录所列的资料及链接 | references、ref_urls |
| GIS（地理信息系统） | 空间数据及相关处理体系 | coords、lat、lon、boundaryGeoJSON |
| Feature（地理要素） | 具有几何及属性的空间对象 | boundaryGeoJSON.features |
| Geometry（几何） | 点、线、面等空间表达 | geometry |
| Layer（图层） | 地图展示中的要素分组 | layerRefs |
| Source（数据源） | 提供地图或历史空间要素的数据集合 | basemaps 等 |
| ADR（架构决策记录） | 重要决策及原因 | adr/ |
| Specs（需求规范） | 具体业务、数据、交互规则及验收条件 | specs/ |

原有路线类型 actual、planned_uncompleted、antecedent、trade、cultural，以及地标类型等保留原值；完整分类及定义待确认。

## 历史时间术语（Q03）

依据 [ADR-0006](adr/0006-historical-time-model.md)；以下为总体语义，具体字段、映射及算法留待 Specs。

| 术语 | 项目含义 |
| --- | --- |
| EDTF（Extended Date/Time Format，扩展日期与时间格式） | 统一时间记录及交换标准，首期覆盖 Level 0/1，按需扩展 Level 2 |
| Time-Span（时间区间） | 参考 CIDOC CRM E52，区分持续时间与可能发生范围 |
| Temporal Precision / Granularity（时间精度 / 粒度） | 年、月、日等记载精度或时间单位；不任意补充更细日期 |
| Temporal Uncertainty（时间不确定性） | 记载日期的可能性或近似程度，与日期精度分别表达 |
| Relative Chronology（相对年代学） | 通过事件间时间关系表达先后等顺序，参考 OWL-Time |
| Absolute Chronology（绝对年代学） | 以日期或时间区间表达历史事件或状态的时间 |
| Gregorian Calendar（格里高利历） | 统一时间基准；保留原历法、日期及转换依据 |
| Valid Time（有效时间） | 历史状态、属性或关系适用的期间，与修订和发布时间分开 |
| Periodization（历史分期） | 组织历史资料及叙事的分期方案，与对象实际时间分开 |
| Temporal Match（时间匹配） | 确定匹配、可能匹配、不匹配、时间未知四类；具体判断算法待设计 |

## 文献与研究术语（Q04）

依据 [ADR-0007](adr/0007-historical-source-model.md)；以下为总体语义，具体字段、词表及标准映射待 Specs。

| 术语 | 项目含义 |
| --- | --- |
| Bibliographic Resource（书目资源） | 独立管理的文献身份及描述，与地图数据源术语区分 |
| Work / Expression / Manifestation / Item（作品 / 内容表达 / 出版载体 / 具体副本） | 参考 IFLA LRM 区分文献身份层次，按实际研究需求逐步表达 |
| Passage（文献片段） | 关联具体文献版本的可定位局部内容 |
| Assertion（历史记载） | 可与来源及历史对象关联的具体历史陈述 |
| Interpretation（研究观点） | 对历史事件、关系或范围的学术解释 |
| Belief（研究判断） | 参考 CRMinf，记录研究者对具体命题的判断及理由 |
| Source Criticism（史料批判） | 检查史料来源、形成背景及内容的学术研究方法 |
| Corroboration（史料互证） | 比较不同史料记载 |
| Locator（引文位置） | 具体引用的页、卷、章、段或档案位置，与书目页码范围区分 |
| CSL（Citation Style Language，引用样式语言） | 参考的学术引文及参考文献生成标准 |
| IIIF（International Image Interoperability Framework，国际图像互操作框架） | 数字资料定位和展示的扩展接口参考 |
| Access Rights / License（访问权限 / 使用许可） | 分别记录资源访问限制和合法使用条件 |

## GIS 空间数据术语（Q01）

依据 [ADR-0004](adr/0004-gis-data-standards.md)。具体格式、精度及转换要求待 Specs。

| 术语 | 项目含义 |
| --- | --- |
| GeoJSON（地理 JSON） | RFC 7946 规定的默认空间交换格式；不限定正式存储或渲染格式 |
| CRS（Coordinate Reference System，坐标参考系） | 定义坐标位置所依赖的参考系统；原始参考系未知时保留未知 |
| WGS 84 / OGC CRS84 | 默认 GeoJSON 地理坐标基准及经度在前、纬度在后的轴序 |
| Bounding Box（外包矩形，bbox） | 表达空间范围；不等于对象实际边界 |
| Derived Geometry（派生几何） | 转换、简化或渲染生成的几何，与原始研究几何分开 |
| GeoPackage（地理数据包） | 可选离线空间交换候选，尚未选定 |
| MVT（Mapbox Vector Tile，矢量瓦片） / PMTiles（单文件瓦片归档格式） | 显示数据组织与传输候选，不替代正式历史数据；尚未选定 |

## 历史对象与关联术语（Q02）

依据 [ADR-0005](adr/0005-historical-object-model.md)。正式类型、关系词表及标准映射待 Specs。

| 术语 | 项目含义 |
| --- | --- |
| Historical Object（历史对象） | 独立管理的人物、事件、路线、地点、组织等研究对象 |
| Persistent Identifier（永久标识符） | 对象身份不变时保持稳定的 ID；与原版 ID 建立映射 |
| Revision ID（修订标识） / Release ID（发布版本标识） | 区分对象内容修订与对外发布版本，不替代对象 ID |
| Relationship（关系） | 独立对象间的明确关联，使用受控类型并允许扩展 |
| Part–Whole Relation（整体与组成关系） | 表达对象与组成部分，保留各自身份及适用条件 |
| Controlled Vocabulary（受控词表） | 统一分类与关系名称、含义及扩展规则 |
| CIDOC CRM（概念参考模型） | 历史及文化遗产对象和关系的语义参考；不要求首期完整实现 |
| Unlocated Object（无定位对象） | 允许空间位置未知的独立研究对象，不补造位置 |

## 地图与历史专题制图术语（Q05）

依据 [ADR-0008](adr/0008-map-engine-and-cartography.md) 及 [D03 的 Q05.01–Q05.10](discovery/topics/spatiotemporal-interaction.md#q05-地图引擎与图层功能)。以下为已讨论的业务含义、方法和参考技术；不代表全部候选技术已选定。

| 术语 | 项目含义 | 对应事项 |
| --- | --- | --- |
| Map Engine（地图引擎） | 地图渲染和相机操作模块；优先 MapLibre GL JS，正式替换须通过比较测试 | Q05.01 |
| Logical Layer（逻辑图层） / Style Layer（样式图层） | 业务要素分组与具体引擎绘制规则分别管理 | Q05.02 |
| Layer Group（图层组） / Thematic Preset（专题预设） | 可配置的图层组合；预设为项目能力，不视为 MapLibre 原生图层组 | Q05.02 |
| Basemap（底图） / Thematic Layer（专题图层） | 地理背景与历史研究内容独立管理 | Q05.03 |
| Raster Tile（栅格瓦片） / Vector Tile（矢量瓦片） | 已绘制像素瓦片与编码矢量要素的瓦片，分别适用不同数据和渲染流程 | Q05.03 |
| WMTS（Web Map Tile Service，网络地图瓦片服务） / TileJSON（瓦片元数据格式） | 瓦片服务及来源描述参考，未选定具体供应方案 | Q05.03 |
| DEM（Digital Elevation Model，数字高程模型） | 地形高度数据；现代采样结果与历史实测高程分开管理 | Q05.04 |
| DSM（Digital Surface Model，数字表面模型） | 表达地表及其覆盖物的高度；Copernicus DEM 候选数据属于此类 | Q05.04 |
| Vertical Datum（垂直基准） | 高程所依赖的参考基准；转换规则待设计 | Q05.04 |
| Terrain Rendering（三维地形渲染，2.5D） | 使用高程数据构建地表，历史数据与二维共用；不等同完整三维场景重建 | Q05.04 |
| Terrain Exaggeration（地形夸张） | 地形显示高度的缩放参数，不改变真实高程记录 | Q05.04 |
| Visual Variables（视觉变量） | 用颜色、线型、大小、形状等表达分类或属性 | Q05.05 |
| Visual Hierarchy（视觉层次） | 区分底图、历史要素和选中对象的视觉优先级 | Q05.05 |
| Thematic Mapping（专题制图） | 以研究主题和明确业务含义组织地图表达 | Q05.02/05 |
| Cartographic Generalization（地图综合） | 根据比例尺与研究用途简化显示，原始几何保持 | Q05.05 |
| Scale-dependent Rendering（比例尺相关渲染） | 根据显示级别决定图层、符号和标注的显示规则 | Q05.05 |
| Legend（图例） | 说明地图符号含义，与制图样式同源 | Q05.05 |
| Trajectory（运动轨迹） / Temporal Interpolation（时间插值） | 随时间变化的空间路径及中间状态估算；估算与已知记录分开 | Q05.06 |
| Spatial Playback（空间演示） / Historical-time Playback（历史时间推演） | 按空间进度演示与依据历史时间推进的两种独立模式 | Q05.06 |
| Georeferencing（地理配准） | 建立原图像素位置与地理坐标之间的转换关系 | Q05.07 |
| Ground Control Point（地面控制点，GCP） | 配准时使用的图像与参考空间坐标对应点 | Q05.07 |
| Residual（残差） | 配准转换后的控制点位置差；不等于历史地图整体准确性 | Q05.07 |
| Raster Overlay（栅格叠加） | 将配准后的历史地图作为独立图层显示和对照 | Q05.07 |
| GeoTIFF（地理标记 TIFF） | 带地理定位信息的栅格交换格式参考，具体导入格式待选 | Q05.07 |
| Viewport（地图视野） / Camera（地图相机） | 当前地图可见区域及中心、缩放、方向、倾斜等显示状态 | Q05.08 |
| Event Group（事件组） | 研究资料中归于同组的事件集合，不自动推定成员间因果、传播或移动关系 | Q05.09 |
| Auxiliary Layer（辅助图层） | 临时定位、高亮等显示图形，与正式历史几何分离 | Q05.09 |
| Point / MultiPoint / LineString / Polygon / MultiPolygon（点 / 多点 / 线 / 多边形 / 多多边形） | GeoJSON 几何类型，依据已确认的空间语义表达，不以几何类型推定历史关系 | Q05.09 |
| Projection（地图投影） | 将地球表面位置转换为地图显示位置的规则；显示投影与原始交换坐标、地形配置分开 | Q05.10 |
| Web Mercator（网络墨卡托投影，EPSG:3857） | 原版默认平面投影；具有面积与距离变形，不直接用于历史地理量测 | Q05.10 |
| Globe（地球视图） | 全球背景研究辅助视图；与区域平面地图共用历史数据，支持组合待引擎测试 | Q05.10 |

地图相关正式标准、实现规范及适用范围统一从 D03 及后续 Specs 引用；术语表不代替标准正文。

## 时空与关联视图联动术语（Q06）

依据 [ADR-0009](adr/0009-coordinated-research-views.md) 及 [D03 Q06.01–Q06.12](discovery/topics/spatiotemporal-interaction.md#q0601-多视图联动机制)，具体行为及接口待 Specs。

| 术语 | 项目含义 |
| --- | --- |
| CMV（Coordinated Multiple Views，协调多视图） | 地图、时间轴、对象及文献视图按统一业务规则协调响应 |
| Brushing and Linking（刷选与联动） | 在一个视图选择对象或范围，关联视图按规则响应；选择不必等同筛选 |
| Shared Filter State（共享筛选状态） | 公共筛选条件及其作用范围，与具体组件实现分离 |
| Global Filter / Local Filter（全局筛选 / 局部筛选） | 分别作用于共享研究范围或指定视图；具体组合和优先级待设计 |
| Faceted Filtering（分面筛选） | 按专题、时间、人物等维度组合筛选，具体维度与组合规则待 Specs |
| Predicate（筛选谓词） | 对象是否满足某项查询条件的判断规则 |
| Set Intersection / Set Union（集合交集 / 集合并集） | 组合查询结果的数学操作；具体同维度及跨维度逻辑待 Specs |
| Entity Selection（实体选择） | 按独立历史对象身份选择当前研究对象，与筛选条件分别管理 |
| Linked Highlighting（关联高亮） | 根据明确关系突出关联对象，区分当前对象、关联对象及辅助显示 |
| Focus + Context（焦点与上下文） | 突出当前研究对象并保留相关背景，具体显示规则待 Specs |
| Progressive Disclosure（渐进式信息展开） | 默认呈现核心信息，按研究需要展开详情；具体界面待 Specs |
| Overview + Detail（总览与详情） | 研究总览与具体对象详情之间的协调展示 |
| Details-on-demand（按需查看详情） | 由用户操作访问进一步资料，保留原始信息的完整访问路径 |
| Search Scope（搜索范围） | 当前筛选范围或全部可访问研究资料；具体默认范围待 Specs |
| Filter Context（筛选上下文） | 当前研究的时间、专题等筛选条件及作用范围 |
| Out-of-scope Result（范围外结果） | 搜索匹配但不满足当前筛选的对象；明确提示，保持原筛选 |
| Comparative Visualization（比较可视化） | 对多个历史对象或研究范围进行对照，临时比较与正式历史关系分离 |
| Juxtaposition（并列比较） | 将对象或研究视图分别展示以供对照 |
| Superposition（叠加比较） | 将多个对象在同一参考空间或视图中叠加以供对照 |
| Semantic Zoom（语义缩放） | 随显示级别及研究状态调整信息表达；常规资料无需新增必填字段，不改变历史数据及筛选结果 |
| LOD（Level of Detail，细节级别） | 按显示条件自动提供适当细节；具体级别和可选调整待 Specs |
| Playback Control（播放控制） | 分别管理空间演示与历史时间推演的启动、暂停、速度、进度及停止 |
| Playback Progress（播放进度） | 空间模式的演示进度或历史时间模式的当前时间状态，两者含义独立 |
| Temporal Synchronization（时间同步） | 在时间资料允许时按共同历史时间协调多个对象；空间进度同步不代表历史同时发生 |
| View State（视图状态） | 当前筛选、选择、比较、地图及其他研究视图的配置状态，与历史资料分离 |
| Session Persistence（会话持久化） | 保存并恢复研究会话状态，首期本地优先 |
| Reproducibility（可复现性） | 在对应数据及配置版本可用时重现研究条件与结果；缺失版本明确提示 |
| Permalink（永久链接） | 指向指定资源或研究视图的稳定链接，其可用性受版本、资源和访问权限约束 |
| Result Set（结果集） | 满足明确研究查询条件的对象集合，记录作用范围、时间匹配类别及数据版本 |
| Visible Set（可见集合） | 当前视图实际显示的对象集合，与业务查询结果分别计算 |
| Distinct Count（去重计数） | 按已确认的统计单位及稳定身份计数；不以未确认的同名或重复候选自动合并 |
| Unit of Analysis（分析单位） | 研究统计所采用的对象或关系粒度，例如路线、地点、到访、作品、出版版本、引用关联 |
| Spatial Query / Spatial Filter（空间查询 / 空间筛选） | 按明确空间范围及关系查询历史对象，与默认地图浏览分离 |
| Spatial Predicate（空间关系判断） | 按指定空间关系判断对象几何与查询区域是否匹配，具体未知及不确定规则待 Specs |
| Intersects / Within（相交 / 位于内部） | 空间关系谓词参考；具体边界条件、几何及坐标参考系按 OGC 规则和 Specs 确定 |
| State Management（状态管理） | 统一管理研究状态及各独立状态类别、作用范围和转换规则 |
| State Reset（状态重置） | 按明确作用范围恢复状态，不修改正式历史资料 |
| Undo / Redo（撤销与重做） | 研究视图操作的必要恢复机制参考，具体支持范围及深度待 Specs |
| Default State（默认状态） | 由受约束项目级配置确定的初始或重置状态 |

## 前端技术架构术语（Q07）

| 术语 | 项目含义 |
| --- | --- |
| Component-based Architecture（组件化架构） | 按独立职责组织可复用界面组件 |
| Separation of Concerns（职责分离） | 分别管理界面、历史业务计算、状态及外部接口 |
| Declarative UI（声明式界面） | 根据数据及状态描述界面输出 |
| Unidirectional Data Flow（单向数据流） | 状态和操作按明确路径传递；具体实现待 Q07 |
| Framework Independence（框架独立性） | 公共历史业务模型与规则不依赖 React 或其他界面框架 |
| React | Q07.01 已确认的前端框架方向；具体版本及依赖待选 |
| TypeScript | Q07.02 已确认的新业务代码开发语言，具体版本待定 |
| Static Type Checking（静态类型检查） | 开发及构建检查程序的类型与接口，不代替实际数据校验 |
| TypeScript strict（严格类型检查） | 启用严格类型检查选项，与 ECMAScript 运行时 strict mode 区分 |
| Runtime Validation（运行时数据校验） | 对实际输入执行结构、数值范围及业务规则检查，保留原始资料及未知状态 |
| Type Inference（类型推导） | TypeScript 根据表达式及上下文推导类型 |
| Vite | Q07.03 已确认的前端构建工具，版本及插件待选 |
| Build Tool（构建工具） | 组织源代码转换、本地开发及发布产物生成 |
| HMR（Hot Module Replacement，模块热替换） | 开发时更新变更模块，尽量保留页面状态 |
| Transpilation（代码转换） | 将 TypeScript 等源代码转换为目标 JavaScript，不等同类型检查 |
| Static Build（静态构建） | 生成可由静态托管服务提供的前端文件 |
| Zustand | Q07.04 已确认的状态管理库，支持独立 store；版本待选 |
| Store（状态容器） | 保存指定作用范围的应用状态并提供受约束更新接口 |
| Selector（状态选择器） | 读取状态中组件或计算所需的部分 |
| Selective Subscription（选择性订阅） | 按选择器结果订阅状态变化，减少无关更新；不等同付费订阅 |
| Store Instance（状态实例） | 独立状态容器实例，用于隔离研究会话等明确作用范围 |
| JSON Schema Draft 2020-12 | Q07.05 已确认的数据结构描述及校验规范；具体 Schema 待 Specs |
| Ajv | Q07.05 已确认的 JSON Schema 运行时校验库；版本待选 |
| Schema Validation（数据结构校验） | 检查输入结构、类型、必填条件及可表达的数值范围等 |
| Referential Integrity（引用完整性） | 检查对象引用的目标、类型及适用关系约束 |
| Business Rule Validation（业务规则校验） | 检查历史时间、空间、关联等具体业务规则，与结构校验分别管理 |
| TanStack Query | Q07.06 已确认的异步数据读取及缓存管理库，版本待选 |
| Data Fetching（数据读取） | 通过统一数据接口获取指定资源 |
| Query Cache（查询缓存） | 暂存读取结果以供复用，与原始资料及版本保存分离 |
| Query Key（查询标识） | 区分资源、版本、查询条件及适用访问范围的标识 |
| Cache Invalidation（缓存失效） | 将缓存标记为需重新确认或读取的状态 |
| Client State（客户端状态） | 用户操作与研究会话状态，由 Zustand 等独立模块管理 |
| Server State（服务端数据状态） | 从外部数据源读取的资料及相关加载、失败、刷新状态；首期可为静态数据源 |

| Node.js | JavaScript 运行环境；保留原有数据脚本运行方式，版本待实施核对 |
| node:test | Node.js 内置测试工具，保留原版基线及独立数据脚本测试 |
| Vitest | Q07.07 确认的新前端业务规则、组件与模块集成测试工具 |
| Playwright | Q07.07 确认的浏览器自动化测试工具，真实设备另行验收 |
| Test Pyramid（测试金字塔） | 按测试范围及成本组织单元、集成和端到端测试的方法，不规定固定比例 |
| Unit Test（单元测试） | 检查独立业务规则或模块行为 |
| Integration Test（集成测试） | 检查多个模块或组件协作行为 |
| End-to-end Test（端到端测试） | 按完整用户流程检查应用行为 |

## 研究可视化组件术语（Q08）

| 术语 | 项目含义 |
| --- | --- |
| D3 Math Primitives（D3 纯数学原语） | 仅使用 `d3-scale`、`d3-array` 等无 DOM 耦合子包完成比例尺与分箱计算，视图渲染由 React 独立控制（Q08.01 已确认方向） |
| Compact Map-Integrated Timeline（地图嵌入紧凑时间轴） | 以地图为主研究视口、时间轴作为紧凑辅助层按需展开的设计约束；具体交互及视觉形态待 Specs 重新设计 |
| Cytoscape.js | Q08.02 已确认的历史关系图 Canvas 2D 渲染库，通过独立适配层接入，具体版本待实施核对 |
| Property Graph（属性图） | 节点与有向边均可携带类型与属性的图模型，支持同对节点间多条平行历史关系 |
| Ego Network（自我中心局部关系网） | 以单个选中历史对象为中心展开 1–2 跳关联对象的局部关系视图，用于避免全图过密 |
| Network Centrality（网络中心性） | 度、中介中心性等图拓扑指标；本项目仅作探索辅助，不代表历史因果、人物重要性或史料可靠性 |

## 终端兼容与布局切换术语（Q09）

| 术语 | 项目含义 |
| --- | --- |
| Interaction Media Features（交互媒体特性） | CSS Media Queries Level 4 的 `pointer`/`hover`/`any-pointer`/`any-hover`，用于联合视口判断主输入与多输入能力 |
| Touch-Enhanced Desktop Layout（触控增强桌面布局） | 宽屏纯触控设备沿用 PC 空间信息架构并放大触控热区、去除纯悬停依赖的布局策略 |
| Layered Degradation（分层降级） | 严格区分「WebGL 可用但 3D 地形失败→同引擎回退 2D」与「WebGL 不可用→错误提示 + 非 WebGL 视图保持可用」的两层容错机制 |

## 数据存储、发布与权限隔离术语（Q10–Q11）

| 术语 | 项目含义 |
| --- | --- |
| Public Release Snapshot（公开版本快照） | 由受信发布流程按允许公开的字段与关联白名单生成的只含公开内容的分包静态产物，物理隔离于私有研究资料 |
| Revocation List / Tombstone（永久撤回清单） | 在私有研究侧独立持久化的不可再公开条目清单（隐私/版权等），用于回退前预检以防已撤回资料复活 |
| Forward Rollback（前向重建回退） | 当目标旧快照包含已永久撤回资料或已物理清除时，禁止直接切指针回退，而是基于旧修订基线剔除撤回项后重新生成新版本号发布 |
| Two-Phase Publish（两阶段发布） | 先将带 `release_id` 与内容哈希的新版本分包全部上传校验，最后一步原子更新入口指针索引，防止发布窗口期混包 |
| Session Release Pinning（单会话版本锁定） | 客户端会话按入口指针解析出单一 `release_id` 与 `manifest` 后，会话内全部分包与缓存标识均锁定同一版本，防止新旧索引与分包混用 |

## 多学者研究平台

适用范围见 [ADR-0019](adr/0019-scholar-platform.md) 和[首期要求](specs/scholar-platform.md)。

| 术语 | 项目含义 |
| --- | --- |
| 多学者研究平台 | 为不同学者提供时空研究工具的在线系统。多个研究项目可以使用同一套工具。 |
| 研究项目 | 一项研究的资料、专题配置与发布版本。大博弈是其中一个项目。六段分期仅适用于该项目。 |
| 多用户登录 | 学者通过邀请注册，各自使用账号和密码登录。项目成员资格和编辑权限按项目分别确定。见[账号与项目权限](specs/scholar-platform.md#账号与项目权限)。 |
| 平台管理员 | 负责邀请学者注册。在项目唯一负责人失联或账号停用等异常情况下，可重新指定负责人。 |
| 项目负责人 | 在所负责的项目内管理成员及权限、发布与回退研究版本、设置项目公开级别。每个项目至少有一名有效负责人。 |
| 草稿查阅权 | 查阅当前项目全部未发布研究草稿的权限。项目负责人和编辑成员拥有此权。只读成员须获负责人逐人授权，授权后仍无编辑权。 |
| 项目公开级别 | 项目负责人为已发布版本设置的查阅范围。可选公开或仅本项目成员登录后可见。新建项目默认采用后者。见[账号与项目权限](specs/scholar-platform.md#账号与项目权限)。 |
| 邀请注册 | 管理员发出邀请，受邀学者通过链接自行设置账号和密码。注册不自动授予项目成员资格。见 [ADR-0024](adr/0024-account-and-project-permissions.md)。 |
| 项目邀请 | 项目负责人邀请已注册学者加入指定项目。接受后才取得该项目的成员资格。见 [ADR-0024](adr/0024-account-and-project-permissions.md)。 |
| 只读成员 | 项目内未获授编辑权的成员，可查阅获准访问的资料，不可新增、修改草稿或批量导入表格。见 [ADR-0024](adr/0024-account-and-project-permissions.md)。 |
| 编辑成员 | 由项目负责人按成员授予编辑权的项目成员，除查阅获准访问资料外，还可新增资料、修改研究草稿及批量导入表格。见 [ADR-0024](adr/0024-account-and-project-permissions.md)。 |
| 研究前台 | 查阅已发布研究内容的界面，包括地图、时间轴、人物关系、文献和搜索筛选。 |
| 作者后台 | 作者在线维护资料的界面。与研究前台分设入口，共用账号。 |
| 统一部署 | 研究前台和作者后台一起部署同一应用版本。草稿另由作者确认发布。见 [ADR-0020](adr/0020-shared-platform-deployment.md)。 |
| 在线维护 | 作者通过网页表单逐条维护资料，或上传表格批量录入。保存草稿和发布版本是两项独立操作。 |
