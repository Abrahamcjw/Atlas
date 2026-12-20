# 待核地标的查询、地图与交换

2026-12-20 · Q01、Q05.05、Q05.08 · [第十二批评选](../discovery/topics/specs-review.md#第十二批) · [几何交换](geometry-exchange.md)的二维单点补充。沿用 [ADR-0004](../adr/0004-gis-data-standards.md)、[ADR-0008](../adr/0008-map-engine-and-cartography.md)、[ADR-0013](../adr/0013-data-storage-and-release-isolation.md)。范围限规格与隔离验证。

## 现有差异

固定版 b67eb22 的[地标制图](../site/index.html#L64005)给分期标记的显示纬度加 0.12、经度减 0.12。[检索](../site/index.html#L64218)仍用原值。[英俄协约分期](../site/index.html#L42435)与[签约地记录一](../site/index.html#L28303)均为经度 30.33、纬度 59.93，[记录二](../site/index.html#L28363)经度为 30.31。[折返点](../site/index.html#L26903)与[非战斗人员记录](../site/index.html#L39901)均为经度 45、纬度 51。五处来源、四个标识，不能按标识、位置或输入顺序代选。

原型 da6ba24 的[导入提醒](../../great-game-demo/src/domain/xlsxImporter.ts#L1118)依据范围暂缓落点，[缺失数值](../../great-game-demo/src/domain/xlsxImporter.ts#L1152)转成 NaN。[查询整理](../../great-game-demo/src/domain/queryEngine.ts#L154)只查数字类型，[地图候选](../../great-game-demo/src/domain/queryEngine.ts#L290)只查点数组是否存在，[地图输入](../../great-game-demo/src/engines/map/MapView.tsx#L99)及[详情定位](../../great-game-demo/src/features/ObjectDrawer.tsx#L32)也依赖该数组。该范围不能证明经纬写反。

离线调用原型平铺工作簿预览和 evaluateQuery，仅取地标，年份 0–2100、含未知、无其他筛选。144 行中 5 行重号阻断，三层全开时 139 条可查、139 条进入地图候选，仅 135 条坐标均为有限数。三层全关后仍有 139 条可查，地图候选为 0。四个异常数组序列化后均为 `[null,null]`。这里核对的是传入地图前的结果，未证明已绘出。原型[纠错工作簿](../../great-game-demo/src/domain/xlsxImporter.ts#L1369)供回查输入，与 GeoJSON 交换用途分开。

## 逐条处理

A 排除整条会丢失可研究的文字。B 只查数值可挡下 NaN，却放过数值合法但依据待核、权限不足的坐标。C 按[原始来源位置](source-correspondence.md)和当前授权分别判定，代价是改版、撤权和重新核定后需要重算。

1. **查询**。先限定项目、修订、对象和字段的可读范围。未获准读取的对象不能参与结果与计数。对象可读、点位不可用时仍可按获准文字和时间检索，查询副本不带点位。原始值、详细依据与候选留在有权限的研究资料中。
2. **地图**。每次派生和接收数据时检查当前点位权限、来源复核、参考系及轴序。仅对已确认的 WGS 84 交换副本取经度、纬度两个有限数，分别在闭区间 ±180、±90 内。已确认的零值有效。缺项、字符串、非有限值、空数组、额外维度等均不得强制转换、截断、对调或补零。无法通过时不参与落点、空间命中、定位、视野计算及地图候选计数。通过后再应用图层开关。图层与显示偏移不改变研究查询和交换原位。
3. **交换**。按交换授权再次筛选，仅对已准许单独交换的对象及字段生成副本。无可用位置时使用 `geometry: null` 和不暴露内部信息的通用原因。不得输出私有批注、原坐标副本或待核候选，也不能绕过受限引用的发布阻断。复核改变后从原件重算，不继承同标识、同点位或旧版本的结论。

[RFC 7946 §3.1.1](https://www.rfc-editor.org/rfc/rfc7946.html#section-3.1.1)、[§3.2](https://www.rfc-editor.org/rfc/rfc7946.html#section-3.2)、[§4](https://www.rfc-editor.org/rfc/rfc7946.html#section-4)规定位置、无定位要素与参考系。[RFC 8259 §6](https://www.rfc-editor.org/rfc/rfc8259.html#section-6)排除 NaN 和无穷值。二维限制、授权、复核和计数属于本项目规则。

## 检查与交接

`node --test tests/coordinate-eligibility.test.mjs` 的[六项对照](../tests/coordinate-eligibility.test.mjs)通过。仅在内存中假定姓名已获准、逐条授予读取及交换权限并模拟参考系和位置确认。只放行第二份签约位置时，重排后仍只有 30.31、59.93 一处可画，撤回确认后为零。另跑 `node tests/demo-marker-order-control.mjs`，五次换行复现[原型差异](../data/transfer-checks.md#待核坐标如何进入查询)。

**复核与修订**。主审在内存中将第一条的 [45,51] 换成 [30,60] 且沿用旧键与核准决定，初版参考函数仍会放行。修订后核准时独立留存来源键与原始经纬值，使用前与当次来源、原值和派生点逐项核对。仅替换点数组、同键同时改动来源与点数组、向新修订复制旧键的决定均不再放行位置。改值须产生新修订并重新核定，本例重新核准后查询、地图与交换才使用 [30,60]。试验仍假定核准记录可信、当次权限和文字字段已核，未验证正式快照存储、核准签发或整份资料防篡改。

阶段 02–03 核实参考系、来源和修订，阶段 05 检查地图、定位和视野，阶段 08 交 AC-B01、AC-B06、AC-B09、AC-P01。生产权限、受限引用发布阻断、真实交换文件与来源版本元数据、跨端地图渲染、区域查询、详情定位和历史地点真伪尚未验证。原型未修复。
