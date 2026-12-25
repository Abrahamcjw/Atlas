# ADR-0022 已注册学者通过邀请加入研究项目

- 日期：2026-12-16
- 状态：Superseded
- Superseded by：[ADR-0024](0024-account-and-project-permissions.md)
- 范围：D06.03，已注册学者如何加入已有研究项目

## 背景

平台账号可用于不同研究项目。项目需要独立组织合作，学者可以选择是否参与。

## 候选方案

[D06.03](../discovery/topics/scholar-platform.md#加入已有研究项目) 比较了平台管理员添加、项目负责人邀请和学者申请后审批。用户答复「B」。

## 决策

项目负责人向已注册学者发出项目邀请。受邀学者接受后，成为该项目成员。发出邀请时先保持原有成员状态。加入该项目不改变其他项目的成员资格。

## 影响

平台管理员负责邀请学者注册账号。项目负责人邀请已注册学者参与具体研究，无须再为每位学者开通新账号。项目内编辑权限见 [ADR-0023](0023-project-editing-permission.md)。其他成员管理权限、未公开资料的查阅范围、删除和发布权限待定。详细删除规则按 D01 留待详细需求阶段。邀请的发送方式、有效期与撤销规则待设计。

## 关联 ADR

沿用 [ADR-0020](0020-shared-platform-deployment.md) 的统一账号体系，与 [ADR-0021](0021-invitation-registration.md) 的平台注册邀请分别处理。见[首期要求](../specs/scholar-platform.md)和[任务](../discovery/archive/tasks-2026-12-23.md#多学者平台首期补充任务)。

## 状态变更记录

| 日期 | 原状态 | 新状态 | 原因 |
| --- | --- | --- | --- |
| 2026-12-16 | Proposed | Accepted | 用户在 D06.03 选择 B，确认项目负责人邀请、学者接受后加入 |
| 2026-12-16 | Accepted | Accepted | 补充项目编辑授权的关联决策。原决策不变 |
| 2026-12-16 | Accepted | Superseded | 用户同意合并 0021–0023，原决策内容完整并入 [ADR-0024](0024-account-and-project-permissions.md) |
