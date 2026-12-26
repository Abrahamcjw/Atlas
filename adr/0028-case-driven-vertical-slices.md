# ADR-0028：单案例高密度独立垂直切片驱动开发方法

主仓通过[案例索引](../cases/README.md)接收案例。案例在仓外独立维护。主仓按[接收与记录流程](../engineering/workflow.md#接收案例与记录经验)保存可供后续案例查用的经验。

- 日期：2026-12-23
- 状态：Accepted
- 范围：产品演进方法、专项技术验证方式、前端交互探索与通用平台抽象节奏
- Supersedes：[ADR-0025](0025-technical-prototype-evaluation.md)、[ADR-0026](0026-demo-version-retention.md)

## 背景

在前期采用“全量需求前置规范 + 主仓/全量 Demo 叠加验证”的开发方式中，暴露出三个结构性问题：

1. **全量环境干扰过大，无法逐条人工核实**：在已包含上百条路线、多套工作台的全量应用中直接叠加新专项技术测试，前端链路过长，破坏了最小可行性（MVP）原则，也难以分辨核心需求的技术缺口。
2. **核心专项技术容易流于表面**：在未隔离攻克单维度极限问题（如真实 3D 地形贴合、高程剖面、历史测绘图实景叠加）前，容易用粗点折线或外部链接占位，导致实际效果不达预期。
3. **过早投入通用大平台工程税**：在尚未通过多类具体历史研究案例验证“什么数据颗粒度和前端交互最顺手”之前，提前背负多学者权限、发布隔离、双端适配、114 条通用待办等重型包袱，严重拖慢核心价值产出。

## 候选方案

- **方案 A**：继续在主仓全量数据上按 Q01–Q25 线性推进通用多学者平台。
- **方案 B（采纳）**：**单案例高密度独立垂直切片驱动开发**。先暂停通用大平台/多人权限/部署等远期决策，挑选公开史料最全、颗粒度最细、边界特征鲜明的具体历史案例，逐个建立干净隔离的最小可行独立小项目；每个小项目专门攻克对应的专项技术与最舒服的前端交互；积累 N 个不同维度的垂直小项目后，再基于共性规律、概率模型或最优算法收敛回通用平台。

## 决策

1. **单案例独立隔离验证（MVP 原则）**：每个测试案例必须以干净、独立的最小可行小项目运行，**严禁塞入全量主仓数据或无关工作台**，确保用户可逐条人工核实史料、坐标、高程与界面交互。
2. **案例矩阵覆盖不同边界与压力维度**：
   - **极小空间 + 极高高程/地形密度**（时间跨度短、空间精度高）：首案采用**人类首次从北坡登顶珠峰（1960）**，专攻真·3D 地形贴合、高程剖面、营地级空间精度与历史测绘图叠加；
   - **大时空双向跨度**：如**丝绸之路**，专攻长时段、跨洲多尺度缩放、多语地名与历法；
   - **跨海迁徙与航线网络**：如**潮汕番客 / 红头船去泰国**，专攻季风航线、港口节点与人物/家族谱系网络；
   - 其他按需增补的边界压力案例。
3. **专项技术必须真打穿，禁止占位敷衍**：每个小项目聚焦 2–3 项核心专项技术（例如真基于 DEM/等高线的地形贴合、页面内可对照的历史地图实景加载），做到肉眼可验；未打穿前不扩大范围。
4. **先积累小项目，再抽象通用平台**：通用多学者平台、权限、发布管道、双端适配等相关 ADR 置为 `Suspended`（暂停而非废弃，保留恢复可能）；待多维度案例跑通并沉淀出稳定前端范式与数据模型后，再按需恢复并回流主仓。
5. **替代既有原型试用方式**：本决策替代 [ADR-0025](0025-technical-prototype-evaluation.md) 与 [ADR-0026](0026-demo-version-retention.md)。原版《大博弈》复刻基线（`site/index.html`）继续只读保留。

## 影响

- **已替代 ADR**：[ADR-0025](0025-technical-prototype-evaluation.md)、[ADR-0026](0026-demo-version-retention.md) 转为 `Superseded`。
- **已暂停 ADR**：[ADR-0002](0002-adaptive-multi-layout.md)、[ADR-0012](0012-device-compatibility-and-layout.md)、[ADR-0013](0013-data-storage-and-release-isolation.md)、[ADR-0014](0014-backend-services-and-access-isolation.md)、[ADR-0015](0015-deployment-routing-and-migration.md)、[ADR-0016](0016-web-first-and-offline-boundaries.md)、[ADR-0019](0019-scholar-platform.md)、[ADR-0020](0020-shared-platform-deployment.md)、[ADR-0024](0024-account-and-project-permissions.md) 转为 `Suspended`，待多案例积累成熟进入通用平台收敛阶段时按需恢复。
- **继续有效的基础 ADR（13 份）**：`0001`、`0003`、`0004`–`0011`、`0017`、`0018`、`0027` 继续作为所有独立小项目共用的底层标准与底线。
- **工程文档同步**：更新 [engineering/workflow.md](../engineering/workflow.md) 与 [TASKS.md](../TASKS.md)，旧通用大平台待办归档至 `discovery/archive/tasks-2026-12-23.md`。

## 关联 ADR

- Supersedes：[ADR-0025](0025-technical-prototype-evaluation.md)、[ADR-0026](0026-demo-version-retention.md)
- 底层标准基石：[ADR-0004](0004-gis-data-standards.md)–[ADR-0011](0011-research-visualization-components.md)、[ADR-0027](0027-place-based-route-authoring.md)

## 状态变更记录

| 日期 | 原状态 | 新状态 | 原因 |
| --- | --- | --- | --- |
| 2026-12-23 | Proposed | Accepted | 用户确认清理过时包袱，全面转向“单案例高密度独立垂直切片 → 积累多维度经验 → 抽象通用平台”的开发方法 |
