# 架构决策管理规则与索引

ADR（Architecture Decision Record，架构决策记录）用于记录重要产品和架构决策、决策原因、适用范围及影响。具体需求和验收条件记录于 `specs/`，进度归对应任务，正式检查结果归[验收表](../specs/acceptance-checklist.md)。

## 状态定义

| 状态 | 中文名称 | 含义 |
| --- | --- | --- |
| Proposed | 待确认 | 候选决策，尚未生效 |
| Accepted | 已确认 | 用户已确认，作为当前决策依据 |
| Rejected | 已拒绝 | 候选决策未获接受 |
| Suspended | 已暂停 | 原已确认决策暂停执行，保留恢复可能 |
| Deprecated | 已废弃 | 决策不再适用，且无明确替代 ADR |
| Superseded | 已被替代 | 决策已由另一份已确认 ADR 替代 |

Suspended 为本项目扩展状态。ADR 状态表示决策是否生效，不表示代码是否已实现、测试或部署。

## 状态转换

| 当前状态 | 允许转换为 | 条件 |
| --- | --- | --- |
| Proposed | Accepted | 用户确认决策 |
| Proposed | Rejected | 用户拒绝决策 |
| Accepted | Suspended | 用户确认暂停，记录原因及暂停范围 |
| Accepted | Deprecated | 用户确认废弃，无明确替代决策 |
| Accepted | Superseded | 替代 ADR 已获确认 |
| Suspended | Accepted | 用户确认恢复原决策，适用条件仍成立 |
| Suspended | Deprecated | 用户确认不再恢复，无明确替代决策 |
| Suspended | Superseded | 替代 ADR 已获确认 |

Rejected、Deprecated 和 Superseded 为终止状态。重新考虑相关方向时，新建 ADR 并引用原记录。

## 变更决策

1. 新建 ADR，记录新方向、变更原因、适用范围、影响及与原决策的关系。初始状态为 Proposed。
2. 新方案等待确认期间，原 Accepted 决策仍有效，除非用户另行确认将其设为 Suspended。
3. 用户确认新方案后，将新 ADR 设为 Accepted，将被替代的原 ADR 设为 Superseded。
4. 新 ADR 使用 `Supersedes` 引用原 ADR；原 ADR 使用 `Superseded by` 引用新 ADR。使用相对路径链接。
5. 同一次决策变更同步更新相关 ADR、状态变更记录及本索引。记录变更日期和原因。
6. 保留原 ADR 的编号、正文、背景、决策及影响。状态调整不删除历史记录，不复用编号。
7. 明确列出受影响的 Specs、设计、任务及实现。ADR 状态变更不自动授权代码、历史数据或线上服务变更。

暂停时记录暂停范围及恢复条件。暂停不表示废弃，也不自动撤销已有实现。若仅替代原决策的一部分，新 ADR 应说明保留和替代的范围；原 ADR 仍有有效内容时，不将整份记录标为 Superseded。

## 文件规则

- 文件名采用 `NNNN-topic.md`，编号依次递增，主题使用英文小写及连字符。
- 每份 ADR 记录一个可独立确认的决策或一组不可分离的决策。
- 讨论编号用于查找问题。是否新建 ADR 取决于是否有独立的重要产品或架构取舍。已有决策下的具体业务规则和验收场景集中写入相关需求规范，例如[账号与项目权限](../specs/scholar-platform.md#账号与项目权限)。
- 新 ADR 使用英文状态值，正文使用中文。原有“已确认”等状态按本表解释。
- Proposed 正文可随讨论修订。Accepted 后仅允许状态、关联链接、变更记录及不改变决策含义的文字修正。实质性方向变更新建 ADR。
- Agent 可提出候选 ADR，但须经用户确认才可接受、拒绝、暂停、恢复、废弃或替代决策。
- 本索引与各 ADR 的状态保持一致。

## 新 ADR 模板

```markdown
# ADR-NNNN：决策标题

- 日期：YYYY-MM-DD
- 状态：Proposed
- 范围：

## 背景

## 候选方案

## 决策

## 影响

## 关联 ADR

## 状态变更记录

| 日期 | 原状态 | 新状态 | 原因 |
| --- | --- | --- | --- |
```

## 架构决策索引

| 文件 | 状态 | 决策 |
| --- | --- | --- |
| [0001-repository-structure.md](0001-repository-structure.md) | Accepted | 已确认目录结构 |
| [0002-adaptive-multi-layout.md](0002-adaptive-multi-layout.md) | Suspended | PC 与移动端独立布局（2026-12-23 依 [ADR-0028](0028-case-driven-vertical-slices.md) 暂停，待通用平台收敛期按需确认恢复） |
| [0003-discovery-and-engineering.md](0003-discovery-and-engineering.md) | Accepted | 自由探索与工程管理目录及工作流程 |
| [0004-gis-data-standards.md](0004-gis-data-standards.md) | Accepted | Q01 空间数据标准与职责分离 |
| [0005-historical-object-model.md](0005-historical-object-model.md) | Accepted | Q02 历史对象与关联模型 |
| [0006-historical-time-model.md](0006-historical-time-model.md) | Accepted | Q03 历史时间模型 |
| [0007-historical-source-model.md](0007-historical-source-model.md) | Accepted | Q04 历史文献、记载与研究观点模型 |
| [0008-map-engine-and-cartography.md](0008-map-engine-and-cartography.md) | Accepted | Q05 地图引擎与历史专题制图总体方向 |
| [0009-coordinated-research-views.md](0009-coordinated-research-views.md) | Accepted | Q06 时空与关联研究视图联动总体方向 |
| [0010-frontend-architecture.md](0010-frontend-architecture.md) | Accepted | Q07 前端技术架构与自动化测试 |
| [0011-research-visualization-components.md](0011-research-visualization-components.md) | Accepted | Q08 研究可视化组件选型（Codex 受托确认） |
| [0012-device-compatibility-and-layout.md](0012-device-compatibility-and-layout.md) | Suspended | Q09 终端兼容、双布局切换与降级策略（2026-12-23 依 [ADR-0028](0028-case-driven-vertical-slices.md) 暂停） |
| [0013-data-storage-and-release-isolation.md](0013-data-storage-and-release-isolation.md) | Suspended | Q10 数据存储、公开版本隔离与发布一致性（2026-12-23 依 [ADR-0028](0028-case-driven-vertical-slices.md) 暂停） |
| [0014-backend-services-and-access-isolation.md](0014-backend-services-and-access-isolation.md) | Suspended | Q11 后端服务边界、反馈机制与权限隔离（2026-12-23 依 [ADR-0028](0028-case-driven-vertical-slices.md) 暂停） |
| [0015-deployment-routing-and-migration.md](0015-deployment-routing-and-migration.md) | Suspended | Q12 部署发布、路由隔离与分阶段迁移（2026-12-23 依 [ADR-0028](0028-case-driven-vertical-slices.md) 暂停） |
| [0016-web-first-and-offline-boundaries.md](0016-web-first-and-offline-boundaries.md) | Suspended | Q13 网页优先与离线能力边界（2026-12-23 依 [ADR-0028](0028-case-driven-vertical-slices.md) 暂停） |
| [0017-baseline-parity-and-content-boundaries.md](0017-baseline-parity-and-content-boundaries.md) | Accepted | Q14 原版资料、多语言与基线保留边界 |
| [0018-acceptance-and-verification-framework.md](0018-acceptance-and-verification-framework.md) | Accepted | Q15 分阶段可执行验收体系 |
| [0019-scholar-platform.md](0019-scholar-platform.md) | Suspended | 多学者平台、登录与在线维护（2026-12-23 依 [ADR-0028](0028-case-driven-vertical-slices.md) 暂停，待多案例积累成熟后按需确认恢复） |
| [0020-shared-platform-deployment.md](0020-shared-platform-deployment.md) | Suspended | D06.01 同一平台、前后台分入口与统一部署（2026-12-23 依 [ADR-0028](0028-case-driven-vertical-slices.md) 暂停） |
| [0021-invitation-registration.md](0021-invitation-registration.md) | Superseded | D06.02 平台账号采用邀请注册（已合并入 [ADR-0024](0024-account-and-project-permissions.md)） |
| [0022-project-membership.md](0022-project-membership.md) | Superseded | D06.03 项目负责人邀请已注册学者（已合并入 [ADR-0024](0024-account-and-project-permissions.md)） |
| [0023-project-editing-permission.md](0023-project-editing-permission.md) | Superseded | D06.04 项目负责人按成员授予编辑权限（已合并入 [ADR-0024](0024-account-and-project-permissions.md)） |
| [0024-account-and-project-permissions.md](0024-account-and-project-permissions.md) | Suspended | D06.02–D06.04 合并：平台账号与项目权限模型（2026-12-23 依 [ADR-0028](0028-case-driven-vertical-slices.md) 暂停） |
| [0025-technical-prototype-evaluation.md](0025-technical-prototype-evaluation.md) | Superseded | D07.01 按开发进度分阶段试用（已被 [ADR-0028](0028-case-driven-vertical-slices.md) 替代） |
| [0026-demo-version-retention.md](0026-demo-version-retention.md) | Superseded | D07.02 独立原型版本保存（已被 [ADR-0028](0028-case-driven-vertical-slices.md) 替代） |
| [0027-place-based-route-authoring.md](0027-place-based-route-authoring.md) | Accepted | 基于地点库的路线自动连线与微调、基础实体一次建档复用、地形拐点不计站及人文界面原则 |
| [0028-case-driven-vertical-slices.md](0028-case-driven-vertical-slices.md) | Accepted | 单案例高密度独立垂直切片驱动开发方法（替代 [ADR-0025](0025-technical-prototype-evaluation.md)、[ADR-0026](0026-demo-version-retention.md)） |
| [0029-scoped-project-records.md](0029-scoped-project-records.md) | Accepted | 研究、平台和独立验证按需读取，分别维护证据、决策、实现与验收 |

ADR-0001 的“已确认”对应 Accepted，任务与检查分工见 [ADR-0029](0029-scoped-project-records.md)。

本索引记录决策状态。实施进度与待决事项见[当前状态与下一步](../TASKS.md#当前状态与下一步)。未确定的选型不作为实施要求。
