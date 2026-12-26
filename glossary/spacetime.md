# 历史对象与时间

[检索与维护](../glossary.md) · 用“依据”核对原文与当前实现。例子用于解释概念，验收结论另查[分版本记录](../specs/acceptance-checklist.md)。

<a id="model.route"></a>

### Route（路线）

范围　历史对象与时间

别名　历史路线、Route、路线

速查　原版把路线记作带空间序列和历史时间范围的记录。记录身份、路线类型、几何是否可连线要分别判断。

#### 实例

中文基线共 187 条路线，其中两条仅有一点。把它们从路线表剔除会少计，硬接到最近地点则会虚构行程。

#### 依据

[ADR-0005](../adr/0005-historical-object-model.md) · [基线适配](../shared/baseline-adapter.ts) · [旧表 7](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L7)

<a id="model.waypoint"></a>

### Waypoint（路线节点、途经点）

范围　历史对象与时间

别名　节点、Waypoint、路线节点、途经点

速查　某条路线里的一次途经记载。顺序属于该路线，地点身份和实际到访另据史料判定。

#### 实例

布哈拉商路有赫拉特条目。查到它可以解释路线次序，不能用整条路线的结束年充当抵达日。

#### 依据

[ADR-0005](../adr/0005-historical-object-model.md) · [基线适配](../shared/baseline-adapter.ts) · [旧表 8](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L8)

<a id="model.marker"></a>

### Marker（地标）

范围　历史对象与时间

别名　Marker、地标

速查　用于把一条历史标记放在地图上的记录。图标、地点和历史事件可能各有自己的身份。

#### 实例

核查两个同名标记时，先看各自的来源表、原位置和时代。同名也可能分属不同对象。

#### 依据

[ADR-0005](../adr/0005-historical-object-model.md) · [基线适配](../shared/baseline-adapter.ts) · [旧表 9](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L9)

<a id="model.period"></a>

### Period（分期）

范围　历史对象与时间

别名　Period、分期

速查　专题定义的历史年份区间。分期服务于研究问题，不能替代对象的起止时间。

#### 实例

大博弈的 P1 从 1828 到 1842 年。换一个专题时，从新配置取边界，不能沿用 P1 的数字。

#### 依据

[ADR-0005](../adr/0005-historical-object-model.md) · [基线适配](../shared/baseline-adapter.ts) · [旧表 10](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L10)

<a id="model.global-event"></a>

### Global Event（全球同期事件）

范围　历史对象与时间

别名　Global Event、全球同期事件

速查　同一时期其他地区的背景记录，用于对照当前专题。年代相同还不足以证明因果。

#### 实例

中文基线 309 条背景事件含 314 个坐标点。点数、事件数和同一时期的交集数回答三个问题。

#### 依据

[ADR-0005](../adr/0005-historical-object-model.md) · [基线适配](../shared/baseline-adapter.ts) · [旧表 11](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L11)

<a id="time.edtf"></a>

### EDTF（Extended Date/Time Format，扩展日期与时间格式）

范围　历史对象与时间

别名　EDTF、Extended Date/Time Format、扩展日期与时间格式

速查　描述日期和区间的交换写法，可表达不同时间精度。项目采纳的方向与当前解析器覆盖范围应分别核查。

#### 实例

先试年份、年月、完整日期，再试不确定日期。若解析器不支持某种写法，保存原始文字和原因，别默认转成某一天。

#### 依据

[ADR-0006](../adr/0006-historical-time-model.md) · [规格 date-match](../specs/date-match.md) · [旧表 29](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L29)

<a id="time.time-span"></a>

### Time-Span（时间区间）

范围　历史对象与时间

别名　Time-Span、时间区间

速查　起止两端定义一段时间。先问资料描述的是活动持续多久，还是只知道某事发生在这个范围内。

#### 实例

“使团在 1828 至 1830 年间到访一次”不能展开成连续三年在场记录。

#### 依据

[ADR-0006](../adr/0006-historical-time-model.md) · [规格 date-match](../specs/date-match.md) · [旧表 30](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L30)

<a id="time.temporal-precision"></a>

### Temporal Precision / Granularity（时间精度 / 粒度）

范围　历史对象与时间

别名　Temporal Precision、Granularity、时间精度、粒度

速查　起日和止日各有各的记载精度。能够按年查中，不代表月、日信息已妥善保留。

#### 实例

导入前后逐项比较 1838-02-19 和 1838。即使同样命中 1838 年，回写时也不能互换。

#### 依据

[ADR-0006](../adr/0006-historical-time-model.md) · [规格 date-match](../specs/date-match.md) · [旧表 31](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L31)

<a id="time.temporal-uncertainty"></a>

### Temporal Uncertainty（时间不确定性）

范围　历史对象与时间

别名　Temporal Uncertainty、时间不确定性

速查　资料留下的疑问或近似范围，与记录写到了年、月还是日分开。

#### 实例

两封信分别明确写了两个相差一天的日期。二者都有日级精度，究竟哪一天发生仍须核对。

#### 依据

[ADR-0006](../adr/0006-historical-time-model.md) · [规格 date-match](../specs/date-match.md) · [旧表 32](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L32)

<a id="time.relative-chronology"></a>

### Relative Chronology（相对年代学）

范围　历史对象与时间

别名　Relative Chronology、相对年代学

速查　借助“早于、晚于、同时”等关系排列事件，允许暂时没有绝对日期。

#### 实例

已知出发后才过关，可以约束顺序。没有更多证据时不要为过关自动补一个年份。

#### 依据

[ADR-0006](../adr/0006-historical-time-model.md) · [规格 date-match](../specs/date-match.md) · [旧表 33](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L33)

<a id="time.absolute-chronology"></a>

### Absolute Chronology（绝对年代学）

范围　历史对象与时间

别名　Absolute Chronology、绝对年代学

速查　将事件放在有历法依据的日期或日期区间上，方便跨资料比较。

#### 实例

如果两份日记使用不同历法，记录换算前的写法与换算方法，再按统一基准排序。

#### 依据

[ADR-0006](../adr/0006-historical-time-model.md) · [规格 date-match](../specs/date-match.md) · [旧表 34](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L34)

<a id="time.gregorian"></a>

### Gregorian Calendar（格里高利历）

范围　历史对象与时间

别名　Gregorian Calendar、格里高利历

速查　项目用于可比日期的公历基准。保留原历法、原文、转换依据及不确定项。

#### 实例

遇到文献同时列旧历和新历，先辨明原文已有的换算。二次换算可能把同一天错开。

#### 依据

[ADR-0006](../adr/0006-historical-time-model.md) · [规格 date-match](../specs/date-match.md) · [旧表 35](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L35)

<a id="time.dual-calendar"></a>

### 双历并记

范围　历史对象与时间

别名　—

速查　同一出处用两种历法表达一次发生。先核实历法和语境，斜线也可能是两个备选日期。

#### 实例

对照《帕米尔协议》记录，分别存两种写法，不能把它们解释为条约持续了数日。

#### 依据

[ADR-0006](../adr/0006-historical-time-model.md) · [规格 date-match](../specs/date-match.md) · [旧表 36](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L36)

<a id="time.valid-time"></a>

### Valid Time（有效时间）

范围　历史对象与时间

别名　Valid Time、有效时间

速查　某一属性、边界或关系适用的历史期间。与资料入库、修订、发布的日期分开。

#### 实例

今天补录的边界可以在 19 世纪有效。按历史年份筛选时使用该边界的有效期。

#### 依据

[ADR-0006](../adr/0006-historical-time-model.md) · [规格 time-roles](../specs/time-roles.md) · [旧表 37](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L37)

<a id="time.time-role"></a>

### 时间角色

范围　历史对象与时间

别名　—

速查　指明一个日期描述何事。发生、成文、出版、记述对象及有效期间是不同角色。

#### 实例

回忆录的出版年明确、旅程日期缺失时，按出版年可以查书，按行程年份不能直接补值。

#### 依据

[ADR-0006](../adr/0006-historical-time-model.md) · [规格 time-roles](../specs/time-roles.md) · [旧表 38](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L38)

<a id="time.title-year"></a>

### 标题年份与筛选年份

范围　历史对象与时间

别名　—

速查　标题中的年份是原文的一部分。筛选字段按数据定义解释，二者冲突时各自保留。

#### 实例

先比较标题、原始起止值和日记，再决定是否修订。直接从标题提取所有数字会把卷号也算进去。

#### 依据

[ADR-0006](../adr/0006-historical-time-model.md) · [规格 time-roles](../specs/time-roles.md) · [旧表 39](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L39)

<a id="time.periodization"></a>

### Periodization（历史分期）

范围　历史对象与时间

别名　Periodization、历史分期

速查　按研究问题组织年代的方案。同一个活动可能跨越多个分期。

#### 实例

按多个分期合计路线时，先按记录身份取并集，不能把各期的小计直接相加。

#### 依据

[ADR-0006](../adr/0006-historical-time-model.md) · [规格 date-match](../specs/date-match.md) · [旧表 40](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L40)

<a id="time.temporal-match"></a>

### Temporal Match（时间匹配）

范围　历史对象与时间

别名　年份筛选、Temporal Match、时间匹配

速查　评估一条记录与目标时间范围的关系，区分确定、可能、不匹配和时间未知。

#### 实例

先确定记录的精度和筛选条件。勾选“包含未知”可以让未知项保留在结果中，但不会给它补出有效日期。

#### 依据

[ADR-0006](../adr/0006-historical-time-model.md) · [规格 date-match](../specs/date-match.md) · [旧表 41](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L41)

<a id="time.route-hit"></a>

### 路线关联命中

范围　历史对象与时间

别名　—

速查　由命中的父路线找到途经记录。父级和节点的时间条件必须分别说明。

#### 实例

1828 年能找到布哈拉商路的赫拉特条目，仍不能由此断言某一人于 1828 年抵达赫拉特。

#### 依据

[ADR-0006](../adr/0006-historical-time-model.md) · [规格 time-roles](../specs/time-roles.md) · [旧表 42](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L42)

<a id="model.object"></a>

### Historical Object（历史对象）

范围　历史对象与时间

别名　Historical Object、历史对象

速查　历史对象是可独立辨认、引用和修订的研究单元，人物、事件、路线、地点和组织都可分别建档。

#### 实例

一份游记同时提及旅行者、驿站和一次停留。整理时分别标出人物、地点和事件，再列出原文能支持的关联，便于从不同问题回查。

#### 依据

[ADR-0005](../adr/0005-historical-object-model.md) · [规格 classification-relations](../specs/classification-relations.md) · [旧表 96](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L96)

<a id="model.source-type"></a>

### 来源表与原始分类

范围　历史对象与时间

别名　—

速查　来源表记录原数组归属，原始类型和参与方分别取自 type 与 actor。字段不明时保留缺项。

#### 实例

某条记录位于商路数组，名称又含军队字样。先抄录数组名和两个原字段，类型若为空，不能凭路线颜色或名称补成军事行动。

#### 依据

[ADR-0005](../adr/0005-historical-object-model.md) · [规格 classification-relations](../specs/classification-relations.md) · [旧表 97](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L97)

<a id="model.categories"></a>

### 路线检索与显示分类

范围　历史对象与时间

别名　路线分类

速查　检索可兼顾来源表和原类型，显示则按图层分组。同一来源记录命中多类时合并计一次。

#### 实例

分别检索商路和未完成计划，再按来源定位合并。若同一条计划在两组出现，保留两个命中理由，同时避免把计划当成已完成行程。

#### 依据

[ADR-0005](../adr/0005-historical-object-model.md) · [规格 classification-relations](../specs/classification-relations.md) · [旧表 98](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L98)

<a id="model.pid"></a>

### Persistent Identifier（永久标识符）

范围　历史对象与时间

别名　Persistent Identifier、永久标识符

速查　永久标识随同一对象跨修订保留，并与原版标识建立可追溯的映射。原数组中的行号会随重排变化。

#### 实例

将两条同名地标交换顺序后再打开旧引用，核对指向的来源和坐标。若对象随排序改变，应检查是否误把下标或重名键当成身份。

#### 依据

[ADR-0005](../adr/0005-historical-object-model.md) · [规格 classification-relations](../specs/classification-relations.md) · [旧表 99](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L99)

<a id="model.revision"></a>

### Revision ID（修订标识） / Release ID（发布版本标识）

范围　历史对象与时间

别名　Release ID、Revision ID、修订标识、发布版本标识

速查　修订标识定位对象某次保存的内容，发布版本标识定位对外发布的一批资料，另须保留对象本身的身份。

#### 实例

路线注释已改，公开地图仍沿用上次发布。核对旧引文时同时查对象、修订和发布版本，旧版不可用就说明缺失，不能代入新注释。

#### 依据

[ADR-0005](../adr/0005-historical-object-model.md) · [规格 classification-relations](../specs/classification-relations.md) · [旧表 100](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L100)

<a id="model.visits"></a>

### 途经记录与到访计数

范围　历史对象与时间

别名　—

速查　途经记录按来源保留，地点和到访按各自已确认的身份计数。多份记载可指向一次到访，待核项另列。

#### 实例

德黑兰两条记载年份不同。若仅模拟确认地点相同，可计一个地点，到访次数仍待核。还需分别核实两次行程，才能计两次到访。

#### 依据

[ADR-0005](../adr/0005-historical-object-model.md) · [规格 classification-relations](../specs/classification-relations.md) · [旧表 101](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L101)

<a id="model.relationship"></a>

### Relationship（关系）

范围　历史对象与时间

别名　Relationship、关系

速查　关系用受控类型连接两个明确的对象，方向随关系含义和证据确定。显示顺序或检索方向都不能代替查证。

#### 实例

从驿站查到某人，不等于驿站是动作发起者。拟登记到访关系时，先找原文的行动者和目的地，再确认两端身份及时间依据。

#### 依据

[ADR-0005](../adr/0005-historical-object-model.md) · [规格 classification-relations](../specs/classification-relations.md) · [旧表 102](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L102)

<a id="model.part-whole"></a>

### Part–Whole Relation（整体与组成关系）

范围　历史对象与时间

别名　Part–Whole Relation、整体与组成关系

速查　整体与组成部分各有身份，组成关系说明何时、按何种范围构成整体。共享部件可供多个整体引用。

#### 实例

把同一段驿道纳入两条长途路线，分别核对组成依据。再试把长路线反挂为该路段的组成部分，出现循环时应保留原关系并拒绝新增。

#### 依据

[ADR-0005](../adr/0005-historical-object-model.md) · [规格 classification-relations](../specs/classification-relations.md) · [旧表 103](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L103)

<a id="model.vocabulary"></a>

### Controlled Vocabulary（受控词表）

范围　历史对象与时间

别名　Controlled Vocabulary、受控词表

速查　受控词表约定分类和关系的名称、含义与新增规则，便于跨专题检索，也保留回查原词的线索。

#### 实例

遇到“经由”和“驻留”两个原词，先用同一段行记核对是否都指停留。若经由只说明过境，就应保留差别，避免抬高驻留次数。

#### 依据

[ADR-0005](../adr/0005-historical-object-model.md) · [规格 classification-relations](../specs/classification-relations.md) · [旧表 104](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L104)

<a id="model.cidoc-crm"></a>

### CIDOC CRM（概念参考模型）

范围　历史对象与时间

别名　CIDOC CRM、概念参考模型

速查　CIDOC CRM 可供梳理文化遗产对象、事件及其关系时参考。首期无需一次实现整套概念模型。

#### 实例

试把“某人绘制一幅地图”拆成创作者、绘制活动与作品，标出原文支持的关联。若只知道收藏人，作者一项仍应留待考证。

#### 依据

[ADR-0005](../adr/0005-historical-object-model.md) · [旧表 105](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L105)

<a id="model.unlocated"></a>

### Unlocated Object（无定位对象）

范围　历史对象与时间

别名　Unlocated Object、无定位对象

速查　无定位对象虽缺可靠的空间位置，仍有独立研究价值，可保留文字、时间、来源和已确认的关系。

#### 实例

某次会晤有日期和双方姓名，地点只说“途中”。按日期与人物检索仍应找到记录，地图上不要借用出发城或终点城的位置。

#### 依据

[ADR-0005](../adr/0005-historical-object-model.md) · [旧表 106](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L106)

<a id="model.historical-gis"></a>

### Historical GIS（历史地理信息系统）

范围　历史对象与时间 · 探索

别名　Historical GIS、历史地理信息系统

速查　历史地理信息系统把历史记载、有效时间与空间位置联系起来，支持在特定年代查证地点、路线和边界。

#### 实例

研究商路是否经过某辖区，先固定行程年代，再选取当时有效的边界版本。若只有今天的行政区图，应注明借作定位参照，不能据此认定历史管辖。

#### 依据

[研究议题 D09](../discovery/topics/historical-journey-demo.md) · [工作空间 D10](../discovery/topics/configurable-research-workspace.md) · [旧表 320](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L320)

<a id="model.time-geography"></a>

### Time Geography（时间地理学）

范围　历史对象与时间 · 探索

别名　Time Geography、时间地理学

速查　时间地理学研究人在时间与空间约束下可能进行的活动。两次到达记录只能限制途中可能性，不能补出完整行程。

#### 实例

某人月初抵达甲地，月底见于乙地。可按已知交通条件比较备选路径，注明速度假设与资料空白，切勿把等速插值点登记为逐日到访记录。

#### 依据

[研究议题 D09](../discovery/topics/historical-journey-demo.md) · [工作空间 D10](../discovery/topics/configurable-research-workspace.md) · [旧表 321](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L321)

<a id="model.narratology"></a>

### Narratology（叙事学）

范围　历史对象与时间 · 探索

别名　Narratology、叙事学

速查　叙事学研究讲述者如何选择、排列与呈现事件。分析游记时要区分行旅发生的时序与作者组织叙述的方式。

#### 实例

旅行者先写抵达终点，再追述途中遭遇。把叙述视角、回忆段落与可核实日期分别标出，检查地图按日期重排后是否遮蔽了原文的倒叙关系。

#### 依据

[研究议题 D09](../discovery/topics/historical-journey-demo.md) · [工作空间 D10](../discovery/topics/configurable-research-workspace.md) · [旧表 322](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L322)

<a id="model.narrative-order"></a>

### Narrative Order（叙事顺序）

范围　历史对象与时间 · 探索

别名　Narrative Order、叙事顺序

速查　叙事顺序是内容在文献中的先后位置。倒叙、插叙或补记可能使它与事件发生顺序不同。

#### 实例

把游记中先出现的归程和后出现的出发记载各自标上页段。按年代查看时仍应能返回原段，不能把页码先后直接写成出发与到达时间。

#### 依据

[研究议题 D09](../discovery/topics/historical-journey-demo.md) · [工作空间 D10](../discovery/topics/configurable-research-workspace.md) · [旧表 323](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L323)

<a id="model.analysis"></a>

### Spatiotemporal Analysis（时空分析）

范围　历史对象与时间 · 探索

别名　Spatiotemporal Analysis、时空分析

速查　时空分析把时间条件与空间关系放在一起判断。时间重叠和路线相交可筛出线索，仍需独立证据确认相遇。

#### 实例

两支队伍同年经过同一山口，先核对各自到达该节点的日期。仅整段远征时间重叠，或只有一方记载日期时，应把会面保留为待考问题。

#### 依据

[研究议题 D09](../discovery/topics/historical-journey-demo.md) · [工作空间 D10](../discovery/topics/configurable-research-workspace.md) · [旧表 324](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L324)

<a id="time.intersection"></a>

### 有效时间交集（Effective time intersection）

范围　主应用 · 时间计算

别名　时间交集、有效时间交集、分期交集、P1、有效年份、Effective time intersection

速查　同时选择分期和手填年份时，先求共同时间范围，再匹配每条记录。空交集与未设置时间条件含义相反。

#### 机制

闭区间相交取较晚的起点和较早的终点。起点晚于终点即为空，相等则保留边界年。多选分期时先合并所选时段，再与手填范围相交，不能填平两个时段之间的空档。

用同一份有效范围匹配所有记录，可以把“用户没有指定条件”与“指定了不可能同时成立的条件”分开处理。

#### 实例

中文路线中，布哈拉—赫拉特—波斯内陆商路记作 1700–1828 年。只查 1800 年可命中。再选 P1（1828–1842 年）时没有共同年份，查询结果为空。改查 1828 年并保留 P1，商路重新命中。

主仓运行 npm run test:examples，对照三组输入。再把 P1 取消，检查恢复的究竟是查询条件还是某次缓存的列表。

#### 反例

先问商路是否经过 1800 年，再问商路是否与 P1 有交集，两次都能回答“是”。但这两个命中来自不同年份。即便 1828 年命中，也推不出某人在这一年抵达赫拉特。

#### 依据

[规格 time-intersection](../specs/time-intersection.md) · [年份函数](../shared/time.ts) · [中文基线 trade_bukhara_herat_persia（32863–32870 行）](../site/index.html#L32863-L32870) · [复算用例 reading-examples.test.ts](../tests/shared/reading-examples.test.ts)
