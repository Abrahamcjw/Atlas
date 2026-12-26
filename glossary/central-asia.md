# 大博弈与中亚

[检索与维护](../glossary.md) · 用“依据”核对原文与当前实现。例子用于解释概念，验收结论另查[分版本记录](../specs/acceptance-checklist.md)。

<a id="research.plan"></a>

### 未完成计划与实际行动（Planned and actual journeys）

范围　中亚 · 原版分类

别名　计划未完成、未完成计划、planned_uncompleted、计划路线、实际行动、未完成计划与实际行动、Planned and actual journeys

速查　大博弈原版将不同执行状态的计划归入 planned_uncompleted。是否出发、折返或到访须另查行动记载。

#### 机制

先保留来源表、分类、名称及行动原文，再逐项判断记载是否支持出发、转向和到访。研究计划网络时可把两条纳入同类。研究人员实际活动时，折返与从未出发须分开统计，材料不足则保留未知。

#### 实例

对照中文路线两条记录。paul_expedition 的说明写到下令折返，kashmir_mission_planned 的名称明示未执行。两条都有同一分类。运行 npm run test:roles 能核对数据中的字段和用语。两项均属对原版记录的解读，史实仍要回查其文献。

#### 反例

给每一条计划线都生成途经地到访记录，会让一项未执行的使团计划产生虚假行程。反过来，把这一类全部排除出行动检索，也会漏掉已经出发的队伍。

#### 依据

[原版 paul_expedition（1434–1458 行）](../site/index.html#L1434-L1458) · [原版 kashmir_mission_planned（6980–6987 行）](../site/index.html#L6980-L6987) · [路线分类对照测试](../tests/route-roles.test.mjs#L65-L71)

<a id="research.period"></a>

### 大博弈分期（Project periodization）

范围　大博弈与中亚

别名　大博弈、中亚、P1、分期配置、大博弈分期、Project periodization

速查　本项目用分期组织英俄大博弈与中亚历史地理资料。P1 的 1828–1842 年界限属于项目配置，其他课题各自定义。

#### 实例

把 P1 标签和年份范围一起传给研究者。切换课题后，先核对分期定义，再比较相同年份的对象。仅凭编号相同不能把两段历史等同。

#### 依据

[分期适配](../shared/baseline-adapter.ts) · [规格 time-intersection](../specs/time-intersection.md)

<a id="research.caravan"></a>

### 布哈拉—赫拉特—波斯内陆商路（Bukhara–Herat）

范围　大博弈与中亚

别名　布哈拉、赫拉特、商路、Bukhara、Herat、trade_bukhara_herat_persia、布哈拉—赫拉特—波斯内陆商路、Bukhara–Herat

速查　中文基线把这条中亚商路记在 1700–1828 年。区间限定路线记录，无法给每个途经地补出精确日期。

#### 实例

核对赫拉特时先查路线 ID，再查节点的独立时间字段。在年份筛选页面，若因关联路线而显示该地，解释文字应能区分路线关联命中和该年发生的到访。

#### 依据

[原版商路（32863–32870 行）](../site/index.html#L32863-L32870) · [途经条目（45412–45423 行）](../site/index.html#L45412-L45423)

<a id="research.mission"></a>

### 使团计划（Planned mission）

范围　大博弈与中亚

别名　使团、未执行、kashmir_mission_planned、使团计划、Planned mission

速查　本项目的使团路线可能只记录计划。研究提议、派出、抵达和完成任务需要不同证据。

#### 实例

原版 kashmir_mission_planned 标题写明未执行。研究计划中的联系可以引用该条，统计到访时则不能把计划地列为已到。原文分类与实际行动分别保留。

#### 依据

[中文原版使团记录（6980–6987 行）](../site/index.html#L6980-L6987) · [路线分类测试](../tests/route-roles.test.mjs)
