# 视图联动与查询

[检索与维护](../glossary.md) · 用“依据”核对原文与当前实现。例子用于解释概念，验收结论另查[分版本记录](../specs/acceptance-checklist.md)。

<a id="ui.cmv"></a>

### CMV（Coordinated Multiple Views，协调多视图）

范围　视图联动与查询

别名　协调视图、CMV、Coordinated Multiple Views、协调多视图

速查　协调多视图让地图、时间轴、对象详情和文献视图按共同研究规则响应，同时允许各自展示不同信息。

#### 实例

选择一段年代后，分别核对时间轴命中、地图候选和文献入口。没有坐标的事件可保留在清单里，不能为追求各视图数量相同而删去。

#### 依据

[ADR-0009](../adr/0009-coordinated-research-views.md) · [查询函数](../shared/query.ts) · [旧表 165](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L165)

<a id="ui.brushing"></a>

### Brushing and Linking（刷选与联动）

范围　视图联动与查询

别名　Brushing and Linking、刷选与联动

速查　刷选指在某个视图中圈定对象或范围，联动指其他视图按约定响应。突出选择与缩小结果范围是两种操作。

#### 实例

试在时间轴上拖出十年范围，先约定只高亮相关路线，再核对地图和清单总数。若未选路线从结果中消失，就应排查是否误触筛选。

#### 依据

[ADR-0009](../adr/0009-coordinated-research-views.md) · [查询函数](../shared/query.ts) · [旧表 166](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L166)

<a id="ui.shared-filter"></a>

### Shared Filter State（共享筛选状态）

范围　视图联动与查询

别名　Shared Filter State、共享筛选状态

速查　共享筛选状态记录多个视图共同使用的条件及其作用范围。各组件应能从同一条件解释各自的查询结果。

#### 实例

先选分期再选年份，然后调换操作顺序。对比两次提交的有效时间范围及路线标识，若只在某个视图残留旧年份，检查它的条件来源。

#### 依据

[ADR-0009](../adr/0009-coordinated-research-views.md) · [查询函数](../shared/query.ts) · [旧表 167](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L167)

<a id="ui.filter-scope"></a>

### Global Filter / Local Filter（全局筛选 / 局部筛选）

范围　视图联动与查询

别名　Global Filter、Local Filter、全局筛选、局部筛选

速查　全局筛选限定共同研究范围，局部筛选只影响指定视图。两类条件相遇时的组合方式和优先级仍需设计。

#### 实例

全局选定一个世纪，只在文献列表里限定俄文。核对地图是否仍覆盖同一世纪，再试清除列表条件，记录各视图应保留的范围。

#### 依据

[ADR-0009](../adr/0009-coordinated-research-views.md) · [查询函数](../shared/query.ts) · [旧表 168](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L168)

<a id="ui.facet"></a>

### Faceted Filtering（分面筛选）

范围　视图联动与查询

别名　Faceted Filtering、分面筛选

速查　分面筛选把专题、时期、人物等条件分成可组合的维度。每个维度允许哪些选择、如何组合须明确约定。

#### 实例

研究某人参与的商贸活动时，分别记下人物、商贸、年代三个条件单独命中的记录，再核对组合结果，尤其留意多选究竟要求任一还是全部。

#### 依据

[ADR-0009](../adr/0009-coordinated-research-views.md) · [查询函数](../shared/query.ts) · [旧表 169](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L169)

<a id="ui.predicate"></a>

### Predicate（筛选谓词）

范围　视图联动与查询

别名　Predicate、筛选谓词

速查　筛选谓词是一条可逐项判定的规则，说明记录满足什么条件才算命中，便于独立核查边界和例外。

#### 实例

若约定起止年都计入时段，用一条覆盖 1815 至 1827 年的记录试查。1827 年应命中，1828 年应退出，再单测日期缺失的情况。

#### 依据

[ADR-0009](../adr/0009-coordinated-research-views.md) · [查询函数](../shared/query.ts) · [旧表 170](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L170)

<a id="ui.sets"></a>

### Set Intersection / Set Union（集合交集 / 集合并集）

范围　视图联动与查询

别名　Set Intersection、Set Union、集合交集、集合并集

速查　交集只保留两组共同命中的对象，并集合并两组后去重。筛选使用哪种运算，要结合具体维度和规则。

#### 实例

按简体来源核查，商贸命中 20 条，未完成计划命中 6 条。柏林至巴格达铁路同时出现，因此交集为 1 条，按来源去重的并集为 25 条。

#### 依据

[ADR-0009](../adr/0009-coordinated-research-views.md) · [查询函数](../shared/query.ts) · [旧表 171](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L171)

<a id="ui.selection"></a>

### Entity Selection（实体选择）

范围　视图联动与查询

别名　选中、Entity Selection、实体选择

速查　实体选择通过独立身份指明当前关注的历史对象。选择和筛选分别管理，同一对象在不同视图中可有不同表现。

#### 实例

从清单选中一条没有坐标的事件，核对详情和文献是否仍可访问。切换到地图时，不应改选附近同名地点或擅自放宽年代条件。

#### 依据

[ADR-0009](../adr/0009-coordinated-research-views.md) · [查询函数](../shared/query.ts) · [旧表 172](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L172)

<a id="ui.highlight"></a>

### Linked Highlighting（关联高亮）

范围　视图联动与查询

别名　Linked Highlighting、关联高亮

速查　关联高亮按已有的展示配对或已核实关系突出相关对象。读者还需查看关联依据，才能判断它的历史含义。

#### 实例

点击一条路线后另一条也变亮，先查触发规则是展示配对还是有出处的历史关系。撰写说明时，只能引用查到的关系类型及其证据。

#### 依据

[ADR-0009](../adr/0009-coordinated-research-views.md) · [查询函数](../shared/query.ts) · [旧表 173](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L173)

<a id="ui.sync-pairs"></a>

### 原版展示配对（`syncPairs`，原称「同步事件配对高亮」）

范围　视图联动与查询

别名　syncPairs、同步事件配对高亮、原版展示配对

速查　原版 syncPairs 记录四组可双向查找的路线配对。保留来源与两端原序，配对本身不说明同期、先后或因果。

#### 实例

查 1919 年时，第二组只命中第三次英阿战争。即使可由配对找到另一条路线，也不能把那条 1915 至 1916 年的记录计入当年。

#### 依据

[ADR-0009](../adr/0009-coordinated-research-views.md) · [查询函数](../shared/query.ts) · [旧表 174](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L174)

<a id="ui.focus-context"></a>

### Focus + Context（焦点与上下文）

范围　视图联动与查询

别名　Focus + Context、焦点与上下文

速查　焦点与上下文强调当前对象，同时保留解释其位置或意义所需的周边信息。具体突出方式仍待设计。

#### 实例

阅读一条越岭路线时，可试着减淡其他线路并保留山口和河谷。请读者指出路线穿过哪处山口，若背景全被遮住，就难以判断。

#### 依据

[ADR-0009](../adr/0009-coordinated-research-views.md) · [查询函数](../shared/query.ts) · [旧表 175](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L175)

<a id="ui.disclosure"></a>

### Progressive Disclosure（渐进式信息展开）

范围　视图联动与查询

别名　Progressive Disclosure、渐进式信息展开

速查　渐进式信息展开把常用信息放在前面，随研究深入再提供更多细节，具体顺序可按对象类型设计。

#### 实例

为一条年代有争议的路线设计摘要时，首页先交代争议存在，展开后并列各说和出处。若只在末级页面说明存疑，摘要容易造成误读。

#### 依据

[ADR-0009](../adr/0009-coordinated-research-views.md) · [查询函数](../shared/query.ts) · [旧表 176](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L176)

<a id="ui.overview"></a>

### Overview + Detail（总览与详情）

范围　视图联动与查询

别名　Overview + Detail、总览与详情

速查　总览与详情把整体分布和单个对象的细节联系起来，读者查看局部资料时仍能辨认它在全局中的位置。

#### 实例

试从商路总图进入一处驿站的详情，再返回原路线。检查读者能否认出刚才查看的站点，以及它前后相接的路段和当时的筛选范围。

#### 依据

[ADR-0009](../adr/0009-coordinated-research-views.md) · [查询函数](../shared/query.ts) · [旧表 177](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L177)

<a id="ui.details"></a>

### Details-on-demand（按需查看详情）

范围　视图联动与查询

别名　Details-on-demand、按需查看详情

速查　按需查看详情指读者主动调取进一步资料，简略显示仍要保留通向获准原文、注释和出处的完整路径。

#### 实例

从地图上的简短地名开始，沿详情入口查到异名、引用版本和原文位置。若只能看到截断的摘录，记录缺失的回查步骤。

#### 依据

[ADR-0009](../adr/0009-coordinated-research-views.md) · [查询函数](../shared/query.ts) · [旧表 178](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L178)

<a id="ui.search-scope"></a>

### Search Scope（搜索范围）

范围　视图联动与查询

别名　Search Scope、搜索范围

速查　搜索范围界定关键词可查哪些资料，可限当前筛选或扩至全部有权访问的内容。默认选择仍待规格明确。

#### 实例

用同一地名分别在当前年代与全部可读资料中查找，列出多出的记录及其年份。两次都查不到时，再检查名称异写和可访问的数据版本。

#### 依据

[ADR-0009](../adr/0009-coordinated-research-views.md) · [查询函数](../shared/query.ts) · [旧表 179](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L179)

<a id="ui.filter-context"></a>

### Filter Context（筛选上下文）

范围　视图联动与查询

别名　Filter Context、筛选上下文

速查　筛选上下文说明当前研究采用的条件以及各自适用的视图，解释为什么同一个关键词在不同场景下命中不同。

#### 实例

复查“1800 年为何没有商路”时，同时记录分期和年份。若仍选着 P1，先求两者共同范围，再单独清除分期重查并对比结果。

#### 依据

[ADR-0009](../adr/0009-coordinated-research-views.md) · [查询函数](../shared/query.ts) · [旧表 180](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L180)

<a id="ui.out-of-scope"></a>

### Out-of-scope Result（范围外结果）

范围　视图联动与查询

别名　Out-of-scope Result、范围外结果

速查　范围外结果符合搜索词且有权读取，但不满足当前筛选。应保留原条件并另作提示，未授权内容不提示也不计数。

#### 实例

用某个地名命中三条记录，一条在当前年代，一条跨出年代，还有一条无读取权。只对可读的第二条提示超出范围，提示总数也要排除第三条。

#### 依据

[ADR-0009](../adr/0009-coordinated-research-views.md) · [查询函数](../shared/query.ts) · [旧表 181](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L181)

<a id="ui.comparison"></a>

### Comparative Visualization（比较可视化）

范围　视图联动与查询

别名　Comparative Visualization、比较可视化

速查　比较可视化让研究者对照多个对象或范围。临时放在一起比较，只能说明研究意图，不能据此建立历史关系。

#### 实例

并看两次远征的渡河位置，先统一地图尺度并查各自日期。结束比较后检查正式关系清单，避免把临时选择写成两军会合。

#### 依据

[ADR-0009](../adr/0009-coordinated-research-views.md) · [查询函数](../shared/query.ts) · [旧表 182](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L182)

<a id="ui.juxtaposition"></a>

### Juxtaposition（并列比较）

范围　视图联动与查询

别名　Juxtaposition、并列比较

速查　并列比较把对象或研究视图分开放置，适合在保留各自内容的同时观察差异，尤其能减少互相遮挡。

#### 实例

两幅图并列比较两个时期的道路密度，先统一范围、比例尺和筛选口径。若一幅图多显示了支路，视觉上的疏密差就需另作解释。

#### 依据

[ADR-0009](../adr/0009-coordinated-research-views.md) · [查询函数](../shared/query.ts) · [旧表 183](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L183)

<a id="ui.superposition"></a>

### Superposition（叠加比较）

范围　视图联动与查询

别名　Superposition、叠加比较

速查　叠加比较把多组要素放入相同的参考空间或视图，便于辨认重合与偏移，前提是各组资料可以对齐。

#### 实例

叠加两版边界时，先用稳定地标检查配准，再调低上层透明度。若城镇与边界一起平移，先排除坐标转换误差再判断边界变化。

#### 依据

[ADR-0009](../adr/0009-coordinated-research-views.md) · [查询函数](../shared/query.ts) · [旧表 184](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L184)

<a id="ui.semantic-zoom"></a>

### Semantic Zoom（语义缩放）

范围　视图联动与查询

别名　Semantic Zoom、语义缩放

速查　语义缩放随显示级别和研究状态改变信息表达，保持历史资料和查询命中不变，常规记录无须新增必填项。

#### 实例

远看商路网络时显示区域概况，放大后展开驿站与名称。固定筛选后比较前后命中标识，确认变化来自表达方式，原记录也无须补字段。

#### 依据

[ADR-0009](../adr/0009-coordinated-research-views.md) · [查询函数](../shared/query.ts) · [旧表 185](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L185)

<a id="ui.lod"></a>

### LOD（Level of Detail，细节级别）

范围　视图联动与查询

别名　LOD、Level of Detail、细节级别

速查　细节级别决定在当前显示条件下提供多精细的几何或符号。具体分级以及能否手动调整仍待规格确定。

#### 实例

在大区域和街区两个尺度观察同一段曲折河道，记录折点数量和绘制耗时。简化若使河流越过已核实的桥位，应复查该级别的处理方法。

#### 依据

[ADR-0009](../adr/0009-coordinated-research-views.md) · [查询函数](../shared/query.ts) · [旧表 186](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L186)

<a id="ui.playback-control"></a>

### Playback Control（播放控制）

范围　视图联动与查询

别名　Playback Control、播放控制

速查　播放控制负责启动、暂停、调速、定位进度和停止。空间演示与历史时间推演需要分别解释这些操作。

#### 实例

暂停一段路线演示，调整速度再继续，检查位置是否意外跳动。换到历史时间模式后，另查速度代表每秒推进多少天或多少年。

#### 依据

[ADR-0009](../adr/0009-coordinated-research-views.md) · [查询函数](../shared/query.ts) · [旧表 187](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L187)

<a id="ui.progress"></a>

### Playback Progress（播放进度）

范围　视图联动与查询

别名　Playback Progress、播放进度

速查　播放进度在空间演示中表示沿路线的演示位置，在历史时间推演中表示当前时刻。两种数值不能直接互换。

#### 实例

某队前半程用一天，后半程用九天。若按距离走到全程一半，不能直接显示为第五天，只有查到日期依据才可标注史实时间。

#### 依据

[ADR-0009](../adr/0009-coordinated-research-views.md) · [查询函数](../shared/query.ts) · [旧表 188](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L188)

<a id="ui.sync"></a>

### Temporal Synchronization（时间同步）

范围　视图联动与查询

别名　Temporal Synchronization、时间同步

速查　时间同步依据共同的历史时间协调多个对象，前提是有足够的日期资料。相同的空间进度不能证明同时发生。

#### 实例

比较两支队伍在某日的位置，一队有逐日记录，另一队只知到达月份。后一队应保留月份精度，不能借前一队的进度补出同日位置。

#### 依据

[ADR-0009](../adr/0009-coordinated-research-views.md) · [查询函数](../shared/query.ts) · [旧表 189](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L189)

<a id="ui.view-state"></a>

### View State（视图状态）

范围　视图联动与查询

别名　View State、视图状态

速查　视图状态记录当前筛选、选择、比较、相机和各视图配置，说明研究者怎样看资料，与资料本身分开。

#### 实例

旋转地图、选中一条路线并打开文献对照，再比较操作前后的研究记录。若来源文本或路线版本随这些浏览操作改变，应追查写入位置。

#### 依据

[ADR-0009](../adr/0009-coordinated-research-views.md) · [查询函数](../shared/query.ts) · [旧表 190](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L190)

<a id="ui.session"></a>

### Session Persistence（会话持久化）

范围　视图联动与查询

别名　Session Persistence、会话持久化

速查　会话持久化让研究者下次打开时恢复先前的工作状态。首期优先考虑本地保存，跨设备恢复需另行验证。

#### 实例

在同一设备保存年代、专题和当前选择，关闭后重新打开，逐项核对恢复结果。若引用的版本已不可用，应提示缺项并避免静默换版。

#### 依据

[ADR-0009](../adr/0009-coordinated-research-views.md) · [查询函数](../shared/query.ts) · [旧表 191](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L191)

<a id="ui.reproducibility"></a>

### Reproducibility（可复现性）

范围　视图联动与查询

别名　Reproducibility、可复现性

速查　可复现性要求能用对应的数据和配置版本重建研究条件并核对结果。缺少关键版本时应明示复现限制。

#### 实例

分享路线计数时附上数据版本、语言、时间规则、去重单位和命中标识。复算即使总数相同，也要逐条比对是否有一进一出的替换。

#### 依据

[ADR-0009](../adr/0009-coordinated-research-views.md) · [查询函数](../shared/query.ts) · [旧表 192](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L192)

<a id="ui.permalink"></a>

### Permalink（永久链接）

范围　视图联动与查询

别名　Permalink、永久链接

速查　永久链接为资源或研究视图提供稳定地址。能否重新打开仍取决于目标版本、资源存续和访问者的权限。

#### 实例

分别用有权和无权的身份打开同一条旧版引文链接。前者应定位指定修订，后者不得看到受限内容。旧版撤回后也不能自动跳到新版冒充原文。

#### 依据

[ADR-0009](../adr/0009-coordinated-research-views.md) · [查询函数](../shared/query.ts) · [旧表 193](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L193)

<a id="ui.results"></a>

### Result Set（结果集）

范围　视图联动与查询

别名　Result Set、结果集

速查　结果集包含满足明确研究条件的对象。解释结果时须交代查询范围、数据版本，以及时间条件按何种方式匹配。

#### 实例

复算某年路线数量，保留命中记录的来源标识及时间依据，分别检查起止端点与缺年项。只截取地图上显示的线条无法重建查询结果。

#### 依据

[ADR-0009](../adr/0009-coordinated-research-views.md) · [查询函数](../shared/query.ts) · [旧表 194](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L194)

<a id="ui.visible"></a>

### Visible Set（可见集合）

范围　视图联动与查询

别名　可见集、Visible Set、可见集合

速查　可见集合只统计指定视图当下实际呈现的对象。业务查询命中、具备绘制条件和屏幕实见要分开核对。

#### 实例

若一次复算得到 13 条命中和 7 条地图候选，仍要检查视野、缩放、图层开关及遮挡。未看实际画面前，不能宣称屏幕显示了 7 条。

#### 依据

[ADR-0009](../adr/0009-coordinated-research-views.md) · [查询函数](../shared/query.ts) · [旧表 195](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L195)

<a id="ui.distinct"></a>

### Distinct Count（去重计数）

范围　视图联动与查询

别名　Distinct Count、去重计数

速查　去重计数先确定统计单位，再按已核实的稳定身份计算。同名、同坐标或候选重复都不足以自动合并。

#### 实例

同一条路线被两个专题引用，合并统计路线时按已核身份计一次。若两个同名驿站的身份尚未厘清，保留来源并单列待核项。

#### 依据

[ADR-0009](../adr/0009-coordinated-research-views.md) · [查询函数](../shared/query.ts) · [旧表 196](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L196)

<a id="ui.unit"></a>

### Unit of Analysis（分析单位）

范围　视图联动与查询

别名　Unit of Analysis、分析单位

速查　分析单位说明统计中的一个单位代表什么。路线、地点、到访、作品、出版版本和引用关系可以分别计量。

#### 实例

一部游记有两个版本，三条路线都引用过。先问要统计作品数、版次数还是引用关联数，再列出每条关联的两端，避免把引用数当成作品数。

#### 依据

[ADR-0009](../adr/0009-coordinated-research-views.md) · [查询函数](../shared/query.ts) · [旧表 197](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L197)

<a id="ui.spatial-filter"></a>

### Spatial Query / Spatial Filter（空间查询 / 空间筛选）

范围　视图联动与查询

别名　空间筛选、Spatial Query、Spatial Filter、空间查询

速查　空间查询要求明确指定区域和空间关系，再据此筛选历史对象。平移或缩放地图通常只改变浏览范围。

#### 实例

把地图移到某个山谷，记下查询条件与命中数。再明确提交“与山谷区域相交”的条件，比对新增或排除的路线，区分浏览和筛选。

#### 依据

[ADR-0009](../adr/0009-coordinated-research-views.md) · [查询函数](../shared/query.ts) · [旧表 198](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L198)

<a id="ui.spatial-predicate"></a>

### Spatial Predicate（空间关系判断）

范围　视图联动与查询

别名　Spatial Predicate、空间关系判断

速查　空间关系判断说明如何根据对象几何与查询区域的关系判定命中，位置未知或范围存疑时的处理仍需明确。

#### 实例

试查城界内的地点，分别放入城中点、边界点和无坐标记录。先写清边界与未知项的处理规则，再核对结果，缺坐标不能直接判为城外。

#### 依据

[ADR-0009](../adr/0009-coordinated-research-views.md) · [查询函数](../shared/query.ts) · [旧表 199](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L199)

<a id="ui.intersects"></a>

### Intersects / Within（相交 / 位于内部）

范围　视图联动与查询

别名　Intersects、Within、相交、位于内部

速查　相交关注是否有公共部分，位于内部还要求满足包含条件。边界接触、几何类型及坐标参考系须按适用规则核对。

#### 实例

一条路线从区域外穿过城区再离开，与城区相交，却未全在城区内。另取一条只触及城界的路线，按选定的空间谓词单独验证边界行为。

#### 依据

[ADR-0009](../adr/0009-coordinated-research-views.md) · [查询函数](../shared/query.ts) · [旧表 200](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L200)

<a id="ui.state"></a>

### State Management（状态管理）

范围　视图联动与查询

别名　State Management、状态管理

速查　状态管理规定筛选、选择、比较等状态由谁维护、作用于哪里，以及操作后如何变化。工具选型另行核对。

#### 实例

基线主页面把列表选择交给 setSelectedUid，再由 selectedUid 到记录中找出详情。关闭时清空选择。检查这段路径时要同时看到写入、读取和复位。只在依赖清单看到 Zustand，还回答不了选择由谁管理。

#### 依据

[ADR-0009](../adr/0009-coordinated-research-views.md) · [主页面选择与读取（App 第 69、126–128 行）](../src/App.tsx#L126-L128) · [选择处理（App 第 275 行）](../src/App.tsx#L274-L275) · [旧表 201](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L201)

<a id="ui.reset"></a>

### State Reset（状态重置）

范围　视图联动与查询

别名　State Reset、状态重置

速查　状态重置只在指定范围内恢复研究配置，清除某项筛选、重置地图和恢复全部视图应有明确区别。

#### 实例

同时设定分期、年份和地图朝向，再只清除年份。检查分期与朝向是否保留，命中按剩余条件重算，原始年代字段也应保持不变。

#### 依据

[ADR-0009](../adr/0009-coordinated-research-views.md) · [查询函数](../shared/query.ts) · [旧表 202](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L202)

<a id="ui.undo"></a>

### Undo / Redo（撤销与重做）

范围　视图联动与查询

别名　Undo、Redo、撤销与重做

速查　撤销与重做让研究者回到前一步视图操作或再次应用它。哪些操作可恢复、可回退多少步仍待规格明确。

#### 实例

拟验证筛选撤销时，依次选专题、设年份，再撤销一次。核对是否只撤掉年份，重做后能否还原同一批命中，同时确认史料修订记录未变。

#### 依据

[ADR-0009](../adr/0009-coordinated-research-views.md) · [查询函数](../shared/query.ts) · [旧表 203](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L203)

<a id="ui.default"></a>

### Default State（默认状态）

范围　视图联动与查询

别名　缺省状态、Default State、默认状态

速查　默认状态由项目允许的配置确定，规定首次进入或执行相应重置时采用哪些初始条件和视图设置。

#### 实例

用没有已存会话的环境打开项目，记下默认年代、图层和相机位置。修改后执行完整重置，逐项对照项目配置，避免把个人上次选择误当默认值。

#### 依据

[ADR-0009](../adr/0009-coordinated-research-views.md) · [查询函数](../shared/query.ts) · [旧表 204](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L204)

<a id="ui.d3"></a>

### D3 Math Primitives（D3 纯数学原语）

范围　视图联动与查询

别名　D3 Math Primitives、D3 纯数学原语

速查　项目已确定用 D3 做时间轴计算，例如用 `d3-scale` 换算位置、用 `d3-array` 分箱。界面仍由 React 绘制。

#### 实例

主仓时间栏目前自行换算年份并按五年分箱，两处工程均未直接声明这两个包。将来接入时，可用 1717 年远征核对它仍归入 1715 至 1719 年这一组。

#### 依据

[ADR-0011](../adr/0011-research-visualization-components.md) · [旧表 266](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L266)

<a id="ui.timeline"></a>

### Compact Map-Integrated Timeline（地图嵌入紧凑时间轴）

范围　视图联动与查询

别名　紧凑时间轴、Compact Map-Integrated Timeline、地图嵌入紧凑时间轴

速查　把时间选择和概览放在地图工作区内，平时占用较小空间，需要细查时再展开。项目已确认此方向，摆放与手势仍需专门设计。

#### 实例

珠峰旧版展开时给底部时间轴单独留位，收起后在右下角保留区间摘要。复验时检查收展前后的选区、地形控件与当前标点是否仍可用。

#### 依据

[ADR-0011](../adr/0011-research-visualization-components.md) · [旧表 267](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L267)

<a id="ui.cytoscape"></a>

### Cytoscape.js

范围　视图联动与查询

别名　—

速查　项目为历史关系图选定的图库，计划通过独立适配层把历史对象与关联送入 Canvas 2D 绘制。

#### 实例

主仓和珠峰案例均未直接声明该库。建议接入时构造同一人物与事件之间的两条不同来源关系，核对边的方向、各自出处和中文标签。

#### 依据

[ADR-0011](../adr/0011-research-visualization-components.md) · [旧表 268](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L268)

<a id="ui.graph"></a>

### Property Graph（属性图）

范围　视图联动与查询

别名　Property Graph、属性图

速查　用节点表示对象，用有向边表示关系，两者都可以带类型和属性。同一对节点之间可有多条独立的边。

#### 实例

建议把刘连满与「四人会合」分别作为人物、事件节点，在「参与」这条边上注明依据。若另一条记载有不同说法，可另存一条带出处的边。

#### 依据

[ADR-0011](../adr/0011-research-visualization-components.md) · [旧表 269](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L269)

<a id="ui.ego"></a>

### Ego Network（自我中心局部关系网）

范围　视图联动与查询

别名　Ego Network、自我中心局部关系网

速查　以一个选定对象为中心，只展开相隔一两条关系的邻近对象。「跳」按经过的边计数，与地图距离无关。

#### 实例

若图中只连人物与事件，从刘连满出发，第一跳可到「四人会合」，经这件事第二跳可到王富洲。共同参与同一事件不能直接证明两人有私人交往。

#### 依据

[ADR-0011](../adr/0011-research-visualization-components.md) · [旧表 270](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L270)

<a id="ui.centrality"></a>

### Network Centrality（网络中心性）

范围　视图联动与查询

别名　Network Centrality、网络中心性

速查　衡量节点在指定网络中所处位置的一组指标。度数看直接相连的边，中介中心性关注其他节点间的最短路径有多少经过该节点。

#### 实例

若只录入冲顶队员，运输队员的关联就会缺失。补入运输记录后再比较中心性排名，不能据某次排名断定人物的历史贡献或资料可信度。

#### 依据

[ADR-0011](../adr/0011-research-visualization-components.md) · [旧表 271](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L271)

<a id="ui.visual-analytics"></a>

### Visual Analytics（可视分析）

范围　视图联动与查询 · 探索

别名　Visual Analytics、可视分析

速查　可视分析结合计算与交互图形，让研究者从汇总结果追查个例、修改条件并复核判断。

#### 实例

某一时期地图上的路线突然变少，可对照查询命中数、可绘折线数与图层开关，再回查单点记录。先排除显示条件变化，再解释活动规模。

#### 依据

[研究议题 D09](../discovery/topics/historical-journey-demo.md) · [工作空间 D10](../discovery/topics/configurable-research-workspace.md) · [旧表 325](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L325)

<a id="ui.uncertainty"></a>

### Uncertainty Visualization（不确定性可视化）

范围　视图联动与查询 · 探索

别名　Uncertainty Visualization、不确定性可视化

速查　不确定性可视化用符号、范围和注释区分精确位置、推定区域与未知信息，避免把推测画成确定边界。

#### 实例

史料只称某城以北，可保留方位描述并标注依据。若无距离证据，不随意画固定半径的圆，更不能让推定范围与同期行政区使用同一图例。

#### 依据

[研究议题 D09](../discovery/topics/historical-journey-demo.md) · [工作空间 D10](../discovery/topics/configurable-research-workspace.md) · [旧表 326](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L326)

<a id="ui.map-centric"></a>

### Map-centric Layout（以地图为中心的布局）

范围　视图联动与查询 · 案例用语

别名　Map-centric Layout、以地图为中心的布局

速查　让地图承担定位、比较和选择对象的主要工作，其他面板围绕读图任务组织。地图可以与时间轴分区，也可以承载浮层。

#### 实例

复验珠峰界面时，选中北坳后依次打开人物资料和图层控制。检查目标、邻近山脊与操作按钮是否还能看清，并能继续平移和缩放。

#### 依据

[视觉与交互标准](../design/README.md) · [研究视图 ADR-0009](../adr/0009-coordinated-research-views.md) · [旧表 372](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L372)

<a id="ui.shell"></a>

### App Shell（应用外壳）

范围　视图联动与查询 · 案例用语

别名　App Shell、应用外壳

速查　跨内容切换仍保留的界面框架，通常包含项目身份、主要视图入口和常用导航。

#### 实例

珠峰旧版地图左上角保留案例标题、「路线」与「人物」入口。切换人物时变的是侧栏内容，用户仍能从同一位置回到路线。

#### 依据

[视觉与交互标准](../design/README.md) · [研究视图 ADR-0009](../adr/0009-coordinated-research-views.md) · [旧表 373](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L373)

<a id="ui.viewport"></a>

### Map Viewport（地图视口）

范围　交互 · 设计示例

别名　视口、容器视口、地图容器、Viewport、Map Viewport、地图视口

速查　地图视口是承载地图画面的容器区域。地图视野是镜头覆盖的地理范围。空间查询还需单独约定何时提交。

#### 机制

容器宽高用屏幕单位表示，相机由中心、缩放、方向和俯仰等参数描述，查询保存研究者明确采用的空间条件。侧栏打开时容器可能变窄，也可能只是被遮挡。两种情形对视野的影响不同。

对照实验可以保持相机不动，只变更容器宽度。再固定容器，单独平移相机。分别核对画面、条件和结果集。若设计为自动刷新，应明示触发时机和取消机制，并单独验证键盘替代、手势打断和返回。

#### 实例

验收设计示例。研究者搜索布哈拉，平移到赫拉特。先观察相机改变时原查询是否保留。若提供“在此范围搜索”，再提交当前范围、比较对象 ID，并撤销提交。拖动、主动提交、撤销应能分别追踪。尚未据此判定产品通过。

#### 反例

屏幕上看不到某个标记，可能因为被面板遮住、移到屏外或在当前级别被聚合。用当前显示的标记倒推研究对象是否命中，会把界面状态混进史料检索。

#### 依据

[研究视图 ADR-0009](../adr/0009-coordinated-research-views.md) · [设计依据](../design/README.md) · [查询边界](../shared/query.ts) · [旧表 374](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L374)

<a id="ui.sidebar"></a>

### Docked Sidebar（停靠侧栏）

范围　视图联动与查询 · 案例用语

别名　Docked Sidebar、停靠侧栏

速查　依附窗口或工作区一侧的固定面板。采用独立分栏时，侧栏占用自己的布局空间，地图按余下空间重新排布。

#### 实例

珠峰旧版侧栏虽靠左显示，实际用绝对定位覆盖地图。若改用分栏停靠，可比较展开前后地图宽度是否随之缩小。

#### 依据

[视觉与交互标准](../design/README.md) · [研究视图 ADR-0009](../adr/0009-coordinated-research-views.md) · [旧表 375](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L375)

<a id="ui.toolbar"></a>

### Floating Toolbar / Overlay UI（悬浮工具栏 / 浮层界面）

范围　视图联动与查询 · 案例用语

别名　Floating Toolbar、Overlay UI、悬浮工具栏、浮层界面

速查　浮层覆盖在已有内容上，通常不改变下层容器尺寸。悬浮工具栏是把一组常用操作放进浮层的一种做法。

#### 实例

珠峰旧版右上角的「地图与图层」展开后覆盖部分地图。复验时可在面板内拖动透明度滑块，检查底图是否被意外拖动。

#### 依据

[视觉与交互标准](../design/README.md) · [研究视图 ADR-0009](../adr/0009-coordinated-research-views.md) · [旧表 376](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L376)

<a id="ui.panel"></a>

### Contextual Panel / Details Panel（上下文面板 / 详情面板）

范围　视图联动与查询 · 案例用语

别名　Contextual Panel、Details Panel、上下文面板、详情面板

速查　围绕当前选择展示信息的阅读区。选择不同对象时，标题、关联资料和可执行操作应随之更新。

#### 实例

从时间轴点入第二台阶，再从地图选北坳。对照两次面板的对象名、时间和考据，检查前一个事件的时刻有没有留在后一个地点下。

#### 依据

[视觉与交互标准](../design/README.md) · [研究视图 ADR-0009](../adr/0009-coordinated-research-views.md) · [旧表 377](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L377)

<a id="ui.tabs"></a>

### Tabbed Interface（标签式界面）

范围　视图联动与查询 · 案例用语

别名　Tabbed Interface、标签式界面

速查　在同一块区域内切换并列的信息分组，一次显示当前页签对应的内容。切换分组可以保留正在查看的对象。

#### 实例

珠峰旧版的地点详情分为「概况」「人物」「影像」「考据」。从北坳概况切到影像，检查所列照片是否仍关联北坳。

#### 依据

[视觉与交互标准](../design/README.md) · [研究视图 ADR-0009](../adr/0009-coordinated-research-views.md) · [旧表 378](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L378)

<a id="ui.master-detail"></a>

### Master-Detail Pattern（主从式交互）

范围　视图联动与查询 · 案例用语

别名　Master-Detail Pattern、主从式交互

速查　先在列表或时间轴等总览区选中一项，再在详情区展开该项。主从关系取决于选择如何驱动内容，与左右或上下位置无关。

#### 实例

珠峰旧版可在底部时间轴选中节点，侧栏随之读取关联地点和时间。复验时连续点选相邻节点，检查详情与地图焦点是否对应同一次选择。

#### 依据

[视觉与交互标准](../design/README.md) · [研究视图 ADR-0009](../adr/0009-coordinated-research-views.md) · [旧表 379](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L379)

<a id="ui.accordion"></a>

### Accordion（折叠面板）

范围　视图联动与查询 · 案例用语

别名　Accordion、折叠面板

速查　用一组可展开的标题收纳各自的内容。展开一项后是否收起其他项取决于设计，单个显示开关也不必组成手风琴式面板。

#### 实例

建议用返营异说试排两组折叠内容。展开「18 时」核对郭60、史61，展开「约 21 时」核对屈00、李王04、北凌19，再看能否同时对读。

#### 依据

[视觉与交互标准](../design/README.md) · [研究视图 ADR-0009](../adr/0009-coordinated-research-views.md) · [旧表 380](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L380)

<a id="ui.slider"></a>

### Temporal Slider（时间滑块）

范围　视图联动与查询 · 案例用语

别名　Temporal Slider、时间滑块

速查　把时间点或时间范围映射到可拖动的手柄。单个手柄可选时点，两个手柄可分别设定区间起止。

#### 实例

主仓默认年份为 1797 至 1921 年。保留右端、把左端拖到 1700 年，在无附加筛选的简体基线中检查 1717 年希瓦远征是否进入结果。

#### 依据

[视觉与交互标准](../design/README.md) · [研究视图 ADR-0009](../adr/0009-coordinated-research-views.md) · [旧表 381](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L381)

<a id="ui.time-filter"></a>

### Temporal Filtering（时间筛选）

范围　视图联动与查询 · 案例用语

别名　Temporal Filtering、时间筛选

速查　按研究时段和记录本身的时间判断哪些对象或路段入选。能否绘出区间内的路线，还取决于是否有对应的行程依据。

#### 实例

按珠峰验收条件单选 5 月 20 日或 29 日，应保留资料缺项。即使相邻日期有路线，也不能用插值给当天添加人物、位置或行进线。

#### 依据

[视觉与交互标准](../design/README.md) · [研究视图 ADR-0009](../adr/0009-coordinated-research-views.md) · [旧表 382](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L382)

<a id="ui.scrubbing"></a>

### Timeline Scrubbing（拖动时间轴浏览）

范围　视图联动与查询 · 案例用语

别名　Timeline Scrubbing、拖动时间轴浏览

速查　沿时间轴连续拖动时，相关视图随当前位置或选区变化，便于在松手前浏览过程。

#### 实例

在珠峰旧版拖动手柄改变起点，再拖动整块选区。观察区间摘要和地图高亮是否在拖动中更新，并核对平移时选区宽度是否保持。

#### 依据

[视觉与交互标准](../design/README.md) · [研究视图 ADR-0009](../adr/0009-coordinated-research-views.md) · [旧表 383](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L383)

<a id="ui.time-scale"></a>

### Non-linear Time Scale（非线性时间刻度）

范围　视图联动与查询 · 案例用语

别名　Non-linear Time Scale、非线性时间刻度

速查　在同一时间轴的不同区段采用不同的时间与像素比例，给密集事件留出空间。沿轴量出的等长距离可能代表不同的时长。

#### 实例

珠峰旧版用预设位置展开冲顶阶段，还能切到「等距事件序」。后者按事件次序等距摆放，两种画法都不能直接用线段长度推算行军耗时。

#### 依据

[视觉与交互标准](../design/README.md) · [研究视图 ADR-0009](../adr/0009-coordinated-research-views.md) · [旧表 384](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L384)

<a id="ui.spatiotemporal"></a>

### Spatiotemporal Query（时空查询）

范围　视图联动与查询 · 案例用语

别名　Spatiotemporal Query、时空查询

速查　同时指定时间范围、地理区域和空间关系来筛选对象。只移动地图视野通常不会改变查询条件。

#### 实例

建议试查「5 月 25 日与八号营范围相交的事件」。约 8700 米的会合记录只有高度依据时，不能因日期相符就把它算作营内事件。

#### 依据

[视觉与交互标准](../design/README.md) · [研究视图 ADR-0009](../adr/0009-coordinated-research-views.md) · [旧表 385](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L385)

<a id="ui.opacity"></a>

### Opacity Control / Alpha Blending（透明度控制 / 透明混合）

范围　视图联动与查询 · 案例用语

别名　Opacity Control、Alpha Blending、透明度控制、透明混合

速查　不透明度控制叠加图对画面的贡献，透明混合负责把它与底图合成。调整混合比例不会改变图上的地理位置。

#### 实例

在珠峰旧版开启 1922 年地形图，把滑块从 100% 调到 50%，对照同一条山脊。底图应更容易辨认，原有位置误差仍须单独测量。

#### 依据

[视觉与交互标准](../design/README.md) · [研究视图 ADR-0009](../adr/0009-coordinated-research-views.md) · [旧表 386](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L386)

<a id="ui.warp"></a>

### Image Warping（图像非线性变形）

范围　视图联动与查询 · 案例用语

别名　Image Warping、图像非线性变形

速查　借助控制点建立原图到目标坐标的非线性变换，再重采样生成新图像。局部贴合得更好，仍可能在其他区域产生偏差。

#### 实例

对照 1922 年地形图的线性与薄板样条（TPS）版本。应先找回控制点和变换记录，用未参与拟合的检查点比较平面偏差，再核对三维视角下的漂移。

#### 依据

[视觉与交互标准](../design/README.md) · [研究视图 ADR-0009](../adr/0009-coordinated-research-views.md) · [旧表 387](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L387)

<a id="ui.pastel"></a>

### Pastel Color Palette（柔和低饱和色板）

范围　视图联动与查询 · 案例用语

别名　Pastel Color Palette、柔和低饱和色板

速查　用较柔和的颜色区分阶段或背景，给文字、路线和当前选中对象留出对比。颜色饱和度和图层透明度可以分别调整。

#### 实例

珠峰旧版为冰川推进、山脊、冲顶和下撤分别设定主色与浅色背景。建议用灰度显示检查阶段名称能否独立辨认，再按 open-ui 复核实际配色。

#### 依据

[视觉与交互标准](../design/README.md) · [研究视图 ADR-0009](../adr/0009-coordinated-research-views.md) · [旧表 388](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L388)

<a id="ui.halo"></a>

### Label Halo（标注描边光晕）

范围　视图联动与查询 · 案例用语

别名　Label Halo、标注描边光晕

速查　沿文字轮廓加一圈对比色，让字形在复杂底图上仍能辨认。它与标点周围表示选中的亮圈用途不同。

#### 实例

珠峰旧版给地点文字设置白色描边，另设圆形标点光晕。切换卫星图和历史图，检查北坳文字能否读清，再单独核对选中标点是否醒目。

#### 依据

[视觉与交互标准](../design/README.md) · [研究视图 ADR-0009](../adr/0009-coordinated-research-views.md) · [旧表 389](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L389)

<a id="ui.mask"></a>

### Gradient Mask（渐变遮罩）

范围　视图联动与查询 · 案例用语

别名　遮罩、Gradient Mask、渐变遮罩

速查　用逐渐变化的透明度控制图像不同位置的可见程度，常用于软化图幅边缘。遮罩不能补出缺失的地图内容。

#### 实例

若给 1922 年地形图加边缘渐隐，建议保留可查看的原始覆盖范围。关闭遮罩后复查边缘，避免把缺瓦片或错位误当作自然过渡。

#### 依据

[视觉与交互标准](../design/README.md) · [研究视图 ADR-0009](../adr/0009-coordinated-research-views.md) · [旧表 390](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L390)

<a id="ui.elevation"></a>

### Elevation & Shadow（层级与轻阴影）

范围　视图联动与查询 · 案例用语

别名　Elevation & Shadow、层级与轻阴影

速查　界面通过叠放顺序和投影提示哪些元素位于上层。这里的高度表达视觉层次，与地图上的地形高程无关。

#### 实例

珠峰旧版给常驻工具条和展开的图层面板使用不同阴影。可在深浅底图上检查面板边界，并实际点按以确认遮挡关系。阴影样式只供对照。

#### 依据

[视觉与交互标准](../design/README.md) · [研究视图 ADR-0009](../adr/0009-coordinated-research-views.md) · [旧表 391](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L391)

<a id="ui.transition"></a>

### Slide Transition / Fade Transition（滑动过渡 / 淡入淡出）

范围　视图联动与查询 · 案例用语

别名　Slide Transition、Fade Transition、滑动过渡、淡入淡出

速查　滑动通过改变位置提示面板从哪里进入或退出，淡入淡出通过改变不透明度表现内容的出现、消失或替换。

#### 实例

建议按 open-ui 对照时间轴收展和影像切换。连续操作时，检查已消失的面板是否还挡住地图点按，旧影像的标题是否残留。

#### 依据

[视觉与交互标准](../design/README.md) · [研究视图 ADR-0009](../adr/0009-coordinated-research-views.md) · [旧表 392](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L392)

<a id="ui.tour"></a>

### Guided Tour（引导式叙事漫游）

范围　视图联动与查询 · 案例用语

别名　Guided Tour、引导式叙事漫游

速查　按预设叙事顺序自动推进一系列事件，在每一步协调地图镜头、选中对象和说明文字。单次点击后的移镜只完成一次定位。

#### 实例

若试做珠峰下撤漫游，可分别停在会合与返营两步。会合位置未核定时保留文字和高度，不能让连续的镜头轨迹暗示已有准确行走路线。

#### 依据

[视觉与交互标准](../design/README.md) · [研究视图 ADR-0009](../adr/0009-coordinated-research-views.md) · [旧表 393](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L393)

<a id="ui.easing"></a>

### Ease-out（缓出曲线）

范围　视图联动与查询 · 案例用语

别名　Ease-out、缓出曲线

速查　让动画开始时变化较快，接近终点时逐渐放慢。缓动曲线决定进度随时间怎样变化，持续时长和空间路径另行设置。

#### 实例

珠峰旧版在影像标记和灯箱图片的变换上使用 `ease-out`。地图移镜另由引擎控制，不能从这两条样式推定镜头的速度或遮挡表现。

#### 依据

[视觉与交互标准](../design/README.md) · [研究视图 ADR-0009](../adr/0009-coordinated-research-views.md) · [旧表 394](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L394)

<a id="ui.photo-marker"></a>

### Geotagged Image / Photo Marker（地理标记影像 / 影像标记）

范围　视图联动与查询 · 案例用语

别名　Geotagged Image、Photo Marker、地理标记影像、影像标记

速查　地理标记影像关联拍摄点、所摄地点或一片区域。地图上的缩略图是查看影像的入口，标记精度须结合关联依据判断。

#### 实例

珠峰的 1922 年摄影器材照只关联东绒布冰川三号营一带。开启影像层看到一个缩略图，也不能把它的显示坐标当作当年相机的精确位置。

#### 依据

[视觉与交互标准](../design/README.md) · [研究视图 ADR-0009](../adr/0009-coordinated-research-views.md) · [旧表 395](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L395)

<a id="ui.referenced-image"></a>

### Georeferenced Image（地理配准影像）

范围　视图联动与查询 · 案例用语

别名　Georeferenced Image、地理配准影像

速查　给图像像素建立到地理坐标的映射，便于把整张图与其他空间资料叠合。仅给照片附一个位置无法确定画面内各点的位置。

#### 实例

珠峰案例把 1922 年地形图制成多级瓦片叠加。能放大查看图面只说明有相应显示资源，山脊和峰顶是否对准还要用独立检查点复核。

#### 依据

[视觉与交互标准](../design/README.md) · [研究视图 ADR-0009](../adr/0009-coordinated-research-views.md) · [旧表 396](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L396)

<a id="ui.anchoring"></a>

### Marker Anchoring / Marker Offset（标记锚定 / 标记偏移）

范围　视图联动与查询 · 案例用语

别名　Marker Anchoring、Marker Offset、标记锚定、标记偏移

速查　锚点指定图标哪一部分对准地图位置，偏移量让图标在屏幕上移动一段距离，以避开其他符号。两者都无需修改地理坐标。

#### 实例

珠峰旧版用缩略图底部作锚点。「仅影像资料」时上移 4 像素，「全部显示」时上移 12 像素。切换后可核对同一张照片的经纬度没有变化。

#### 依据

[视觉与交互标准](../design/README.md) · [研究视图 ADR-0009](../adr/0009-coordinated-research-views.md) · [旧表 397](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L397)

<a id="ui.clustering"></a>

### Zoom-dependent Clustering（随缩放级别聚合）

范围　视图联动与查询 · 案例用语

别名　Zoom-dependent Clustering、随缩放级别聚合

速查　按当前缩放下标记在屏幕上的距离，把靠得很近的多项暂时合并显示。放大后相距变远的标记可重新分开。

#### 实例

珠峰旧版把距组内首个标记不足 68 像素的影像归入同组，角标显示张数。缩放前后比较各组张数与单张之和，检查是否漏掉或重复了照片。

#### 依据

[视觉与交互标准](../design/README.md) · [研究视图 ADR-0009](../adr/0009-coordinated-research-views.md) · [旧表 398](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L398)

<a id="ui.lightbox"></a>

### Lightbox（图片灯箱）

范围　视图联动与查询 · 案例用语

别名　Lightbox、图片灯箱

速查　在当前页面上层打开大图和出处，让读者放大、平移或还原画面，关闭后继续原来的阅读。

#### 实例

在珠峰影像目录打开大本营照片，核对 2006 年地貌对照说明与来源。放大后拖动画面，按 Esc 关闭，再开另一张图检查缩放和偏移是否重置。

#### 依据

[视觉与交互标准](../design/README.md) · [研究视图 ADR-0009](../adr/0009-coordinated-research-views.md) · [旧表 399](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L399)

<a id="ui.navigation"></a>

### Object-centric Navigation（以对象为中心的导航）

范围　视图联动与查询 · 案例用语

别名　Object-centric Navigation、以对象为中心的导航

速查　按正在研究的对象组织浏览路径。读者可以沿关联从地点转到人物或影像，并保留地图作空间参照。

#### 实例

珠峰旧版可从第二台阶的「人物」页签进入刘连满档案，再在简介内点选北坳。核对侧栏仍能读到人物介绍，同时地图能定位所选地点。

#### 依据

[视觉与交互标准](../design/README.md) · [研究视图 ADR-0009](../adr/0009-coordinated-research-views.md) · [旧表 400](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L400)

<a id="ui.participation"></a>

### Segment-based Participation（分段参与 / 路线分段）

范围　视图联动与查询 · 案例用语

别名　Segment-based Participation、分段参与、路线分段

速查　把人物与有依据的路段、日期和行动方向相联系。即使几人共同出发，也要分开记录后来的留守、登顶和下撤。

#### 实例

按珠峰验收条件固定 5 月 24 至 25 日，分别查刘连满和王富洲。刘连满有留守与下撤记录，不能高亮登顶段。王富洲应能查到夜攀及登顶。

#### 依据

[视觉与交互标准](../design/README.md) · [研究视图 ADR-0009](../adr/0009-coordinated-research-views.md) · [旧表 401](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L401)

<a id="ui.inline-link"></a>

### Inline Entity Link（行内实体锚文本）

范围　视图联动与查询 · 案例用语

别名　Inline Entity Link、行内实体锚文本

速查　在正文中把词语关联到有明确类型和标识的对象。点击时按目标类型执行定位或切换详情，避免仅凭同名文字猜测对象。

#### 实例

珠峰旧版刘连满简介里的「第二台阶」指向地点，点击后地图聚焦并保留人物卡。「屈银华」则指向另一位人物，点击后改读其档案。

#### 依据

[视觉与交互标准](../design/README.md) · [研究视图 ADR-0009](../adr/0009-coordinated-research-views.md) · [旧表 402](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L402)

<a id="query.map-eligible"></a>

### 地图候选集（Map-eligible records）

范围　主应用 · 查询与显示

别名　地图候选、地图候选集、mapVisibleRecords、地图可见数、Map-eligible records

速查　查询命中后，几何非空且图层获准显示的记录进入地图候选集。它和可画折线数、屏幕符号数分别计算。

#### 机制

evaluateQuery 先用类型、有效年份和文本形成 matchedRecords，再按几何与图层形成 mapVisibleRecords。可画折线数在命中记录里另算。默认区间 1797–1921 年有 186 条路线命中，184 条能画成折线。两个单点仍是有效记录。

复核顺序从记录 ID 到几何、图层、相机，再到渲染和遮挡。这样能把业务错误与绘图问题分开。

#### 实例

中文基线、只查路线、无搜索词、保留时间未知项，手填 1827 年，不选分期。允许全部图层时，命中与地图候选各 13 条。改为只允许 routes、trade_routes、planned_routes，命中仍为 13 条，地图候选降到 7 条。

运行 npm run test:examples，比较开关前后的命中 ID 和候选数。若命中 ID 也发生变化，先核实产品要求图层开关改变的是呈现还是检索。

#### 反例

页面基线把 visibleLayers 传为 null。这里是给共享函数传入两组参数的对照实验。它没有证明页面提供对应开关，也没有观察屏幕上实际出现的符号数。

#### 依据

[查询函数 evaluateQuery](../shared/query.ts#L87-L140) · [页面调用 App](../src/App.tsx#L113-L124) · [复算用例 reading-examples.test.ts](../tests/shared/reading-examples.test.ts)
