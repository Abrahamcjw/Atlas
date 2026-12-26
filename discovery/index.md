# 探索主题索引

进度见[当前状态与下一步](../TASKS.md#当前状态与下一步)。提问、回顾和参考库检索见[正式提问与阶段回顾](question-protocol.md)。

大博弈与中亚资料问题先查[原件待核记录](../data/README.md)，数据模型与维护查 D01、D02。平台交互查 D03，极端场景和工程查 D04、D05，专题研究工具查 D08–D10。独立案例按 [ADR-0028](../adr/0028-case-driven-vertical-slices.md) 验证技术。表中已确认的历史答复按[决策现状](../adr/README.md#架构决策索引)分辨适用范围。

| ID | 主题 | 观察维度 | 状态 | 关联 |
| --- | --- | --- | --- | --- |
| D01 | [历史数据维护](topics/historical-data-management.md) | 使用场景、产品、工程、运营 | Q10–Q11 原答保留，存储与服务方案暂停 | Q02–Q04、[ADR-0013](../adr/0013-data-storage-and-release-isolation.md)、[ADR-0014](../adr/0014-backend-services-and-access-isolation.md) |
| D02 | [空间与历史数据模型](topics/spatial-data-model.md) | 历史研究、作者意图、工程 | 探索中（Q01–Q04 已确认） | [ADR-0004](../adr/0004-gis-data-standards.md)、[ADR-0005](../adr/0005-historical-object-model.md)、[ADR-0006](../adr/0006-historical-time-model.md)、[ADR-0007](../adr/0007-historical-source-model.md) |
| D03 | [时空交互与终端](topics/spatiotemporal-interaction.md) · [珠峰专项验证](topics/everest-1960.md) | 使用场景、产品、工程 | Q05–Q08、Q14–Q15 有效，Q09、Q12–Q13 方案暂停 | [ADR-0008](../adr/0008-map-engine-and-cartography.md)、[ADR-0009](../adr/0009-coordinated-research-views.md)、[ADR-0010](../adr/0010-frontend-architecture.md)、[ADR-0011](../adr/0011-research-visualization-components.md)、[ADR-0012](../adr/0012-device-compatibility-and-layout.md)、[ADR-0015](../adr/0015-deployment-routing-and-migration.md)、[ADR-0016](../adr/0016-web-first-and-offline-boundaries.md)、[ADR-0017](../adr/0017-baseline-parity-and-content-boundaries.md)、[ADR-0018](../adr/0018-acceptance-and-verification-framework.md) |
| D04 | [极端运行场景](topics/extreme-operating-scenarios.md) | 极端场景、工程、运营 | 探索中 | Q10–Q12、Q15 |
| D05 | [AI 辅助工程约束](topics/ai-engineering-workflow.md) | 工程、运营 | [按需读取与记录分工](topics/ai-engineering-workflow.md#scoped-reading)已确认 | [ADR-0029](../adr/0029-scoped-project-records.md) |
| D06 | [多学者平台与前端调研](topics/scholar-platform.md) · [双站界面对照](topics/palladio-nodegoat-ui.md) · [交互实拍](topics/ui-visual-review.md) · [调研汇总](topics/frontend-reconciliation.md) · [nodegoat 源码](topics/nodegoat-architecture.md) | 产品、交互、资料维护 | 多学者协作、统一部署及账号权限暂停。保留调研，[前端标准](../design/README.md)另查 | [ADR-0019](../adr/0019-scholar-platform.md)、[ADR-0020](../adr/0020-shared-platform-deployment.md)、[ADR-0024](../adr/0024-account-and-project-permissions.md)、[账号与项目权限](../specs/scholar-platform.md#账号与项目权限) |
| D07 | [技术方案的原型试用与迭代](topics/prototype-evaluation.md) | 使用场景、工程、交互 | 已结束。旧决定已被 ADR-0028 替代。分阶段试用、独立版本库与重要网页存档、[按问题编号互引](topics/prototype-evaluation.md#d0703-如何核对两处的试用结论) | [阶段 04 归档记录](archive/tasks-2026-12-23.md#04-应用技术架构总体方向已确认)、[D05](topics/ai-engineering-workflow.md)、[ADR-0025](../adr/0025-technical-prototype-evaluation.md)、[ADR-0026](../adr/0026-demo-version-retention.md)、[ADR-0018](../adr/0018-acceptance-and-verification-framework.md) |
| D08 | [数字资产、原文定位与关联研究工作台](topics/digital-asset-source-linkage.md) | 使用场景、历史研究、产品、工程、资料维护 | 探索中（斯坦因案例；数字资产接入、全文与语义检索、双向原文定位、唯一身份、并列研究与编辑） | [D01](topics/historical-data-management.md)、[D02](topics/spatial-data-model.md)、[D03](topics/spatiotemporal-interaction.md)、[D07](topics/prototype-evaluation.md)、[对象身份](../specs/object-identity.md)、[引文位置](../specs/citation-locators.md)、[Q16–Q25](../specs/research-workflow.md) |
| D09 | [局部历史旅行研究 Demo](topics/historical-journey-demo.md) | 历史研究、产品、交互、工程 | 探索中 | [D02](topics/spatial-data-model.md)、[D03](topics/spatiotemporal-interaction.md)、[D10](topics/configurable-research-workspace.md)、Q03–Q06、Q08、Q21–Q25 |
| D10 | [Plain 可配置研究工作空间](topics/configurable-research-workspace.md) | 产品、交互、工程、跨课题复用 | 探索中 | [D03](topics/spatiotemporal-interaction.md)、[D06](topics/scholar-platform.md)、[D09](topics/historical-journey-demo.md)、Q06、Q08、Q09、Q16.01、Q20–Q25 |

编号仅用于探索跟踪，不代表正式需求或任务。当前内容为此前讨论的简要整理，后续按主题补充。

[D05 委托评审记录](topics/specs-review.md)汇总 D01、D02、D03 的跨专题评选，按原问题编号跟踪。
