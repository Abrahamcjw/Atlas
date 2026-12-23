# 编码与自动检查原则

可机械判断的规则优先通过类型系统、Linter、数据结构校验、数据库约束和自动测试检查。禁止用静态类型代替外部输入运行时校验。规则应明确适用范围及例外。

依据 [ADR-0010](../adr/0010-frontend-architecture.md)，新业务代码采用 TypeScript strict，使用 JSON Schema Draft 2020-12 + Ajv 实施结构校验，独立检查业务规则。技术复用按[开源优先准入规则](reuse.md)执行。

`npm run lint` 对主仓应用、服务端、共享模块、服务端测试、共享测试、冒烟测试及其工具配置执行 Biome 推荐检查。错误会中止检查。第 0 阶段不改业务页面。[配置](../biome.json)将指定旧组件的按钮类型、SVG 标题和 HTML 直接插入规则列为警告，仍显示检查结果。该例外影响所列文件中同类新增代码，评审时须逐处核对。其他文件保留默认级别。

## 样式覆盖与旧实现

修改样式时优先改原定义。不同用途需要不同外观时，明确区分适用状态。自写 `src/` 代码不得新增 CSS `!important` 或通过脚本设置同等优先级来覆盖旧规则。复刻页面、第三方依赖和生成物不在此规则范围内。

| 检查对象 | `npm run check` 的行为 |
| --- | --- |
| `src/**/*.css` 声明 | [Biome](../biome.json) 将 `complexity/noImportantStyles` 作为错误。注释中的 `!important` 不触发。 |
| `src/` 脚本 | [源码检查](../tests/shared/source-checks.test.ts)识别浏览器样式接口 `CSSStyleDeclaration.setProperty`。第三个参数静态求值为 `important` 时失败，忽略大小写。覆盖字符串、简单常量、拼接和直接展开的数组字面量。 |
| 旧实现残留 | [类型检查](../tsconfig.json)检查未使用的局部声明和参数。源码检查对 `src/`、`shared/`、`server/` 中未见引用的直接具名导出仅提示。同文件和测试中的引用计入，单纯转出不计。默认导出和别名导出不列入提示。 |

`scripts/` 未列入[类型检查的默认目录](../tsconfig.json)和[静态检查命令](../package.json)。涉及该目录时单独核对。新增规则接入 `npm run check` 后，用正反例验证，再标为自动执行。
