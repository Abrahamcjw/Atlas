# 公共历史计算与前端框架的依赖边界

Q07-S08.02 · [第八批委托评审](../discovery/topics/specs-review.md#第八批)。沿用 [ADR-0010 第 1、4、6 项](../adr/0010-frontend-architecture.md)、[公共查询](../adr/0009-coordinated-research-views.md)、[多学者平台](../adr/0019-scholar-platform.md)与[框架独立性](../glossary.md#前端技术架构术语q07)。本轮核查已有代码并细化验收条件。正式前端尚未建立，未指定新的构建工具或目录。

## 实际问题

关闭文化路线图层后，研究者能否用相同的年份和资料在另一种布局中复算命中对象及统计？原版 b67eb22 的 [applyFilter](../site/index.html#L64073) 从页面读取年份，在[筛选文化路线](../site/index.html#L64080)时直接增删 Leaflet 图层，随后写回页面。主仓 5ab1d4b 的 [extractBaseline](../scripts/baseline-data.mjs#L83) 可单独解析原数据，尚无正式公共查询实现。

独立原型 da6ba24 的 [App](../../great-game-demo/src/App.tsx#L65) 调用 [evaluateQuery](../../great-game-demo/src/domain/queryEngine.ts#L259)。[状态模块](../../great-game-demo/src/state/researchStore.ts#L1)引入 Zustand 和查询类型。反向追查时，[查询入口](../../great-game-demo/src/domain/queryEngine.ts#L1)只有一条指向本地 types.ts 的类型依赖。同目录的 [xlsxImporter](../../great-game-demo/src/domain/xlsxImporter.ts#L1) 使用表格库，查询入口未引用它。

## 检查方式与适用边界

按[委托评选 C](../discovery/topics/specs-review.md#公共查询能否脱离界面)递归追查依赖并独立复算。依据 [TypeScript 3.8 关于类型导入与导出的说明](https://www.typescriptlang.org/docs/handbook/release-notes/typescript-3-8.html#type-only-imports-and-export)和[模块参考中的 import() 类型](https://www.typescriptlang.org/docs/handbook/modules/reference.html#import-types)，只运行编译结果看不到被擦除的纯类型依赖。语言说明解释检查必要性，具体依赖方向由本项目决定，无另行要求此方案的外部标准。

1. 阶段 04 列出实际公共历史模型、筛选、关系和统计入口，沿静态导入、再导出、类型引用及动态载入追到每个依赖。允许界面、状态或数据适配模块调用公共计算。公共计算及其输入输出类型不得反向依赖 React、Zustand、TanStack Query、地图实例或页面环境。调用方传入已获准读取的数据及明确查询条件，授权与服务端校验另验。
2. 对未解析模块、别名、运行时拼接路径或未核实外部库，列出入口、完整路径及原因，查明后再判定。不得用目录名替代依赖检查。新增入口、代码生成、模块解析配置或引入第三方计算库时，重审可达范围与隔离运行条件。
3. 阶段 06、08 以相同数据版本及筛选复算，图层开关只影响可见项。专题配色、线型与显示范围不得固化为所有项目的公共查询规则。分别对照对象身份、统计所用日期与数量，仅核总数不能识别年份错置。

## 复跑结果与限制

- 在主仓运行 `node --test tests/frontend-boundary.test.mjs`。[两项检查](../tests/frontend-boundary.test.mjs)在 Node.js v25.8.1 通过。提取脚本从独立模块载入，简体 26 条文化路线与常规提取相同。按起止年含端点，[游记出版与地理知识的生产](../site/index.html#L35621)在 1827 年命中，1828 年退出。这两年分别命中 6、5 条，逐条核对标识。
- 另运行 `node --test tests/frontend-boundary-control.mjs`。[四项对照](../tests/frontend-boundary-control.mjs)通过，需同级原型指定提交及已有 TypeScript 5.9.3。检查三份源码与指定提交相符。从查询入口可达两份文件，10 个内存反例均被识别，涵盖直接引用、类型、再导出、表格导入、动态路径、环境访问、状态模块和 require。单独转译原型查询函数后，在未提供浏览器、地图和状态模块的上下文执行。两年分别开、关、再开图层，可见项为 6、0、6 和 5、0、5，查询标识与统计总数保持。
- **复现差异**。只输入[1717 年希瓦远征](../site/index.html#L1891)一条记录，查询保留 1717，但[固定统计区间](../../great-game-demo/src/domain/queryEngine.ts#L295)把起始年[限制到 1795 年](../../great-game-demo/src/domain/queryEngine.ts#L300)，唯一非零组为 1795 年。该断言通过表示缺陷已复现。单条样本不代表[全量 1717 年命中数](time-intersection.md)。[颜色及线型](../../great-game-demo/src/domain/queryEngine.ts#L115)也仍在原型资料转换内。转 Q08.01 与 AC-B09 复核日期归组及各视图一致性，具体显示由用户决定。修复后先复核差异，再更新对照。
- 参考脚本只解析固定样本的相对 TS 路径，保守拒绝外部包与一组环境标识符，可能误报同名局部变量。未覆盖完整别名、全局声明、隐式注入或全部动态行为。没有对正式工程做类型检查、双端浏览器验证或授权测试。阶段 08 按 [AC-B12](acceptance-checklist.md#L62) 在正式工程按实际解析配置重新检查全部入口并独立运行，AC-B08 的分期交集另验。公开产物及样本混入仍由 AC-P01 负责。
