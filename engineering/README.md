# Engineering（工程管理）

按 [ADR-0003](../adr/0003-discovery-and-engineering.md) 和 [ADR-0029](../adr/0029-scoped-project-records.md) 分工。研究与讨论见[工作流程](workflow.md)。

| 工作 | 入口 |
| --- | --- |
| 主仓开发与复核 | [主应用运行与检查](../README.md#新应用与自动化工程检查) · [规格与验收](../specs/README.md) |
| 独立技术验证 | [案例流程](workflow.md#单案例独立垂直切片流程adr-0028) · [主项目回验](workflow.md#主项目回验) |
| 开发与分工 | [短工单](workflow.md#短工单)、[复用与许可](reuse.md) |
| 改动模块或界面 | [模块边界](module-design.md)、[编码规范](coding-standards.md)、[前端与交互](../design/README.md) |
| 检查和独立复核 | [工程测试与验收](testing.md)、[评审](review.md) |
| 高风险操作与恢复 | [风险管理](risk-management.md)、[版本回退](workflow.md#版本管理与回退) |
| 同类问题再次发生 | [复盘](retrospective.md) |

## 实施与检查

保留历史内容、空间几何、制图规则和界面交互的各自边界。优先用类型、结构校验、数据库约束或测试保证可机械判定的要求。提取、转换和验证范围与改动相符。正式验收结论以[验收表](../specs/acceptance-checklist.md)为准。
