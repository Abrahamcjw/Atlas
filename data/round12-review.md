# 第十二批交叉核对

2026-12-20 · 主仓 5ab1d4b 及本地修订，原版 b67eb22，原型 da6ba24。核查问题是原文仍在、可以查到、可以标在地图上、允许交换或发布，这些结论各自有什么证据。

| 核对对象 | 发现与处理 | 尚需验证 |
| --- | --- | --- |
| [文献版本与本次引文位置](../specs/citation-locators.md) | [原版文章页段](../site/index.html#L698)和[繁体同文](../site/index.html#L9275)不能互证具体引页。原型在版本为空时显示出版年，留空版本与填入年份能得到相同展示。按 [ADR-0007](../adr/0007-historical-source-model.md) 分别回查每次引用、所据版本及当前修订。甲版换乙版再换回，参考检查已拒绝原样重交的首次核定。 | Q04、Q10 核实实际版本、原译文、修订与撤销。AC-B03、AC-B09 查详情与许可。 |
| [工作表和来源行](../specs/import-accounting.md) | [上批浏览器](transfer-checks.md)看到双表 142 行均显示通过。[本批混合表](disposition-checks.md)是函数实跑，两种表序都只查到地标。纠错表保留原值却缺少未归类原因。逐行参考检查能拦下未映射表，尚未验证真实原因传递。按 [ADR-0013](../adr/0013-data-storage-and-release-isolation.md) 将私有纠错与获准发布分开。 | Q10-S01 按 AC-B01 复查行、列和关联，AC-P01、AC-P04 查实际项目授权与隔离。 |
| [暂缓落点](../specs/coordinate-eligibility.md) | 四个原型标识对应五处原始记录。计入地图的 139 条中只有 135 条坐标为有限数，后者也未核定参考系。按 [ADR-0004](../adr/0004-gis-data-standards.md) 区分原件、交换与绘制。参考函数现按原位及核准值核对，同键改值不再继承原坐标决定。 | Q01、Q05、Q11 查真实修订、字段授权与地图输入。AC-B06、AC-B09 另测落点与视野，AC-P01 检查受限原因不会外发。 |

独立复跑三组参考检查共 19 项通过，另跑 [版本显示](../tests/demo-edition-control.mjs) 和 [混合表](../tests/demo-disposition-control.mjs) 复现上述差异。修订限于参考检查，原型差异仍在。按 [ADR-0025](../adr/0025-technical-prototype-evaluation.md) 分开记录开发者复验、用户试用和正式验收。

末次核对已区分上批浏览器观察和本批函数复算。[讨论](../discovery/topics/specs-review.md#第十二批)、[术语](../glossary.md)、[任务记录](../discovery/archive/tasks-2026-12-23.md#第十二批验证记录)及[验收交接](../specs/acceptance-checklist.md#第十二批并行验证交接)一致。按[复跑说明](../tests/README.md#第十二批并行验证)独立复跑主仓 143 项全过，含上述 19 项。正式验收状态未变。
