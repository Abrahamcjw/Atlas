# ADR-0021 平台账号采用邀请注册

- 日期：2026-12-16
- 状态：Superseded
- Superseded by：[ADR-0024](0024-account-and-project-permissions.md)
- 范围：D06.02，首期平台账号开通方式

## 背景

研究前台和作者后台共用账号。平台需要为不同研究项目的学者开通账号。

## 候选方案

[D06.02](../discovery/topics/scholar-platform.md#账号开通方式) 比较了管理员逐个建号、邀请注册和开放注册。用户答复「B」。

## 决策

管理员发出邀请。受邀学者打开邀请链接，自行设置账号和密码，完成注册。首期不提供开放注册入口。

## 影响

注册只开通平台账号。加入具体研究项目见 [ADR-0022](0022-project-membership.md)。编辑资料和发布版本的权限分别处理。邀请的发送方式、有效期、撤销和异常处理待设计。本次没有发出邀请或开通账号。

## 关联 ADR

补充 [ADR-0019](0019-scholar-platform.md) 和 [ADR-0020](0020-shared-platform-deployment.md) 中的账号开通方式。见[首期要求](../specs/scholar-platform.md)和[任务](../discovery/archive/tasks-2026-12-23.md#多学者平台首期补充任务)。

## 状态变更记录

| 日期 | 原状态 | 新状态 | 原因 |
| --- | --- | --- | --- |
| 2026-12-16 | Proposed | Accepted | 用户在 D06.02 选择 B，确认邀请注册 |
| 2026-12-16 | Accepted | Superseded | 用户同意合并 0021–0023，原决策内容完整并入 [ADR-0024](0024-account-and-project-permissions.md) |
