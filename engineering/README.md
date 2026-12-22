# Engineering（工程管理）

依据 [ADR-0003](../adr/0003-discovery-and-engineering.md)。本目录管理开发过程，不代替 ADR、Specs、Design 或 TASKS。

| 文件 | 职责 |
| --- | --- |
| [workflow.md](workflow.md) | 需求确认、任务拆分、实施流程 |
| [reuse.md](reuse.md) | 开源优先准入规则、许可证分级及复用台账 |
| [coding-standards.md](coding-standards.md) | 编码及自动检查原则 |
| [module-design.md](module-design.md) | 模块接口与共享业务规则 |
| [review.md](review.md) | 需求及规范评审 |
| [testing.md](testing.md) | 测试范围和实际结果 |
| [risk-management.md](risk-management.md) | 风险分级、人工确认与恢复 |
| [retrospective.md](retrospective.md) | 复盘与预防重复错误 |

第 0 阶段 Harness（自动化工程检查）按[短工单约定](workflow.md#短工单)限定范围，按[测试要求](testing.md)执行。业务验收条件仍以对应规范为准。探索记录见 [D05](../discovery/topics/ai-engineering-workflow.md)。

## 实施与检查

实施前按[工程流程](workflow.md)核对用户授权、需求和任务范围。可自动检查的规则优先由类型、结构校验、数据库约束或测试执行。复用符合要求的软件或组件时，可不新增代码。

按[主仓目录职责](../README.md#工程目录与开发管理2026-12-14)组织实现。同类数据和组件优先复用。历史内容、空间几何、制图规则和界面交互分别管理。保留现有运行脚本与历史分期路径。提取、转换、校验和测试范围应与修改对应。

按[评审要求](review.md)分别检查需求覆盖和规范符合情况。依[风险分级](risk-management.md)确定人工确认和回退要求。按阶段记录已执行的检查、结果和未运行项目。重复问题按[复盘规则](retrospective.md)登记预防措施。
