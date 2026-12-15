# 项目术语

状态：初始术语，依据基线 HTML。具体业务定义随 Specs 确认。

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
