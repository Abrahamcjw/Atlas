# 开发任务

## 当前状态与下一步

按本轮问题选范围。概括性需求从[需求探索](discovery/README.md#自由探索与正式决策)开始。接续讨论时从对应专题最近未决项继续。范围不明时先询问。表格顺序、案例进度和归档待办均不决定本轮任务。具体执行以用户授权为准。查讨论用[专题索引](discovery/index.md)，查正式结果用[分版本验收表](specs/acceptance-checklist.md)。

| 范围 | 状态与依据 | 下一步 |
| --- | --- | --- |
| 研究 · 大博弈与中亚 | 核心课题。保留[原件待核位置](data/source-findings.md)及[查询差异](data/demo-findings.md) | 按所问人物、行程、事件或文献[追查来源](data/README.md#资料处理规则)，区分缺项、异说和工程转换问题。 |
| 产品 · 通用历史时空研究平台 | 持续研发目标。已有[主应用](README.md#新应用与自动化工程检查)、[共享查询](shared/query.ts)及[回归用例](tests/shared/query.test.ts) | 按授权从[规格](specs/README.md)进入相关模块。案例能力推广前用中亚资料和反例[在主项目复验](engineering/workflow.md#主项目回验)。 |
| 技术验证 · Case-01 珠峰北坡 | 本轮只验证 1922 年历史地图配准及三维地形叠加 | 已迁入仓外独立仓库。主仓通过[案例索引](cases/README.md)接收问题和结果，通过[经验记录](business-experience.md#珠峰历史地图配准)供后续案例查用。 |
| 工程维护 · 记录与工具 | 按 [ADR-0029](adr/0029-scoped-project-records.md) 分工，按 [D05](discovery/topics/ai-engineering-workflow.md#question-first) 复核提问流程 | 按[工程检查](engineering/testing.md)复核记录、检索和各范围的独立性。 |

迁移记录：仓外原版 `41125f9`，迁移版 `2f6ae29`。已逐文件核对来自主仓 `9921c0a` 的 1,525 个文件。主仓完整检查通过。仓外类型检查、78 项测试、6 项草稿存储测试和构建通过。浏览器读写、桌面与窄屏二维行程及三维地图检查通过。配准精度仍待实测。

## 候选技术验证

- Case-02 丝绸之路可检验跨洲尺度、长时段、多语地名与历法。
- Case-03 潮汕番客与红头船可检验迁徙、季风航线、港口与家族关系。

两项均未立项。按 [ADR-0028](adr/0028-case-driven-vertical-slices.md) 分阶段验证，不把独立案例作为主应用运行依赖。

<a id="探索需求追踪表自由探索待按案例或收敛阶段吸收"></a>

## 待确认的研究与平台需求

| 议题 | 拟承接范围 |
| --- | --- |
| [D08 数字资产与原文定位](discovery/topics/digital-asset-source-linkage.md) | 数字史料研究与文献工具 |
| [D09 局部历史旅行研究](discovery/topics/historical-journey-demo.md) | 行程研究与不同尺度的案例对照 |
| [D10 可配置工作空间](discovery/topics/configurable-research-workspace.md) | 多案例验证后评估 |

## 暂缓范围

多学者协作、账号权限、存储与服务隔离、发布部署、双端适配和网页与离线边界等远期方案维持暂停（[ADR 索引](adr/README.md#架构决策索引)中的 0002、0012–0016、0019、0020、0024）。多案例验证后由用户按需确认恢复。已有实现、资料保护和生效的基础规范继续保留。

## 历史归档索引

[转向单案例前的 114 项待办](discovery/archive/tasks-2026-12-23.md) · [早期答复与检查](discovery/archive/tasks-2026-12-22.md) · [统一前后的主线记录](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/TASKS.md)
