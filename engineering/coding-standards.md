# 编码与自动检查原则

可机械判断的规则优先通过类型系统、Linter、数据结构校验、数据库约束和自动测试检查。禁止用静态类型代替外部输入运行时校验。规则应明确适用范围及例外。

依据 [ADR-0010](../adr/0010-frontend-architecture.md)，新业务代码采用 TypeScript strict，使用 JSON Schema Draft 2020-12 + Ajv 实施结构校验，独立检查业务规则。限制 any、Linter、具体配置及例外规则待设计。未启用的检查不视为已执行。
