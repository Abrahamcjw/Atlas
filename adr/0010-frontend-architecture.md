# ADR-0010：前端技术架构

> Superseded by（部分替代）· [ADR-0019](0019-scholar-platform.md) 更新了影响第 2 项中的前端的服务对象。其余条款继续有效。

- 日期：2026-12-16
- 状态：Accepted
- 范围：Q07，前端框架、语言、构建、状态、数据校验、异步读取与测试

## 背景

原版 HTML 直接使用 JavaScript 和 Leaflet；现有 Node.js 脚本负责基线运行、提取及测试。依据 ADR-0002/0005–0009，重构采用同一 Web 应用的独立 PC/移动端布局，公共历史业务、地图接口、研究状态及数据访问分别管理。

## 候选方案

详见 [D03 Q07.01–07](../discovery/topics/spatiotemporal-interaction.md#q0701-前端框架选型)。用户逐项确认 C，并在阶段回顾后回复「确认」，接受总体方向及进入 Q08。

## 决策

1. React 作为前端框架；公共历史业务模型及计算保持框架独立，双布局共用业务接口。
2. 新业务代码采用严格 TypeScript，独立运行时数据校验；原版 HTML 和现有提取脚本保留。
3. Vite 负责开发与构建，独立执行类型检查，保留基线运行及检查命令；静态产物优先。
4. Zustand 独立状态模块，按会话隔离，按选择器订阅；统一状态更新接口。地图实例与可保存状态分离，高频更新按需处理。
5. JSON Schema Draft 2020-12 + Ajv 实施结构校验，复杂历史业务规则独立检查；保留原始输入与未知状态。前端检查不代替服务端和数据库约束。
6. TanStack Query 管理异步读取及缓存，通过独立数据接口获取资源；查询标识区分数据版本、条件及访问范围。恢复指定版本，缺失明确提示，缓存不代替历史版本存储。
7. 保留 node:test 用于基线及独立数据脚本；Vitest 用于新前端单元、组件及集成测试，Playwright 用于浏览器流程测试；真实终端另行验收。

## 影响

- 保留七项后续任务及 Q07-S08；版本兼容、锁文件、许可、类型与 Schema 一致性、模块依赖、Linter、可重复构建、CI、失败处理、回退及性能具体设计由 Engineering、Specs 与阶段04/08/09 承接。
- 仅服务原作者研究，公共业务可复用，零新增服务费用。MapLibre GL JS 仍为优先候选，须按 ADR-0008 同数据比较验收后正式替换 Leaflet。
- Q08 研究组件；Q09 终端；Q10–11 数据与服务；Q12–13 发布与离线；Q14 原版覆盖；Q15 验收；D04/D05 负责容量及工程检查。候选优化、具体版本、组件与阈值未确定。
- 本次仅确认方向，不授权安装依赖、修改业务代码、历史数据或部署。未运行依赖兼容、性能、许可全量及功能测试。

## 参考

- [D03](../discovery/topics/spatiotemporal-interaction.md)、[TASKS](../TASKS.md)、[Specs 索引](../specs/README.md)、[glossary](../glossary.md#前端技术架构术语q07)
- [JSON Schema 2020-12](https://json-schema.org/draft/2020-12/) 为已确认结构规范；其他工具文档及工程方法见 D03。

## 关联 ADR

- [ADR-0002](0002-adaptive-multi-layout.md)
- [ADR-0003](0003-discovery-and-engineering.md)
- [ADR-0005](0005-historical-object-model.md)
- [ADR-0006](0006-historical-time-model.md)
- [ADR-0007](0007-historical-source-model.md)
- [ADR-0008](0008-map-engine-and-cartography.md)
- [ADR-0009](0009-coordinated-research-views.md)

## 状态变更记录

| 日期 | 原状态 | 新状态 | 原因 |
| --- | --- | --- | --- |
| 2026-12-16 | Proposed | Accepted | 用户逐项确认 Q07.01–07，阶段回顾后答复「确认」 |
| 2026-12-16 | Accepted | Accepted | 前端的服务对象由 [ADR-0019](0019-scholar-platform.md) 部分替代 |
