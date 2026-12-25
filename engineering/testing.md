# 测试

## 第 0 阶段工程检查

在主仓执行 [README 中的安装步骤](../README.md#新应用与自动化工程检查)，运行 `npm run check`。本地与[持续集成](../.github/workflows/check.yml)使用同一命令。任一步失败即返回非零退出码。

1. `npm run check:docs` 运行 [scripts/check-docs.mjs](../scripts/check-docs.mjs)，扫描全仓 Markdown 冲突标记、`discovery/index.md` 与 `adr/README.md` 编号唯一性、全部 ADR 索引与正文状态一致性、全仓非归档文档断链及核心治理文档锚点有效性。
2. `npm run typecheck` 检查应用、共享模块和测试配置。
3. `npm run lint` 执行[静态代码检查](coding-standards.md)。
4. `npm run check:boundary` 执行 [schema.test.ts](../tests/shared/schema.test.ts) 的依赖检查和结构测试。TypeScript 递归解析共享模块、转出和字符串字面量动态导入，禁用 DOM 全局类型和 JSX，核对解析到的界面依赖。运行时拼接的模块名不在静态解析范围内。
5. Vitest 包含[样式优先级和导出检查](coding-standards.md#样式覆盖与旧实现)。按[配置](../vitest.config.ts)运行共享模块和服务端测试，排除上一步已运行的文件。单独执行 `npm test` 可运行这两组的全部测试。
6. `npm run verify` 和 `npm run test:baseline` 分别核对复刻页面、基线数据提取。
7. `npm run test:smoke` 启动主仓开发服务。Playwright 使用无界面 Chromium，读取本地基线，检查研究视图、搜索、时间栏、地图画布和页面错误。[工作台用例](../tests/smoke/app.spec.ts)检查新建无坐标地点、刷新后保留和删除。用透明图片替代指定外部底图瓦片。外部瓦片内容与网络可达性未测。

各独立垂直切片（如 `cases/everest-1960-north/`）在其自身目录内独立运行 `npm run typecheck`、`npm test` 与 `npm run build`，不混入主仓构建。

以上仅用于工程检查。未覆盖构建产物的数据加载、生产服务、真机或完整交互。冒烟通过不改变[正式验收表](../specs/acceptance-checklist.md)的 24 项状态。

## 防止问题重现

在授权范围内，把可重复的失败输入和正常对照加入对应测试。核对 `npm run check` 实际执行了该用例。专项检查在原验收项注明入口。未覆盖的界面操作写明入口、操作、预期结果和未测条件，交回原任务。自动测试已覆盖的步骤只保留链接。

## 试用与正式验收

按[垂直切片工作流](workflow.md)（依据 [ADR-0028](../adr/0028-case-driven-vertical-slices.md)）分别记录开发者实测和用户亲自试用的结果。复测时核对版本、数据和初始条件，注明模拟部分及未测项。计算错误保留可重复的用例。性能、权限、数据完整性等须按对应要求另行检查。

用户确认技术方案后，正式实现仍按[验收检查表](../specs/acceptance-checklist.md)逐项检查。原型的测试结果不计入正式通过项。

## 原型版本恢复检查

原独立原型版本保存机制（[ADR-0026](../adr/0026-demo-version-retention.md)）已由 [ADR-0028](../adr/0028-case-driven-vertical-slices.md) 替代，垂直切片现直接随主仓 `cases/` 统一版本管理。对旧独立原型仓（`great-game-demo`）的历史恢复检查按[工作流记录](workflow.md)核对对应提交。

恢复时保留当前改动。分别检查从指定提交重新构建、从重要版本网页存档直接预览。使用相同样例和初始条件，核对查询结果与用户实际操作，记录环境、差异、未测项和当前改动是否保留。仅核对校验值不足以确认恢复成功。

## 测试范围与记录

测试与已确认需求、数据约束及风险对应。优先验证公共接口、数据完整性和用户关键操作；必要时测试内部算法、异常、集成及端到端行为。

测试结果登记实际执行命令、范围、结果和未执行项。性能测试须明确负载、环境、持续时间及判定指标。基线保留 node:test。按 [D03 Q07.07](../discovery/topics/spatiotemporal-interaction.md#q0707-前端自动化测试方案)，新前端用 Vitest 检查业务规则与组件，用 Playwright 检查浏览器流程。真机检查单独执行。
