# 工程与测试

[检索与维护](../glossary.md) · 用“依据”核对原文与当前实现。例子用于解释概念，验收结论另查[分版本记录](../specs/acceptance-checklist.md)。

<a id="dev.adr"></a>

### ADR（架构决策记录）

范围　工程与测试

别名　ADR、架构决策记录

速查　记录长期技术选择的背景、备选、理由、后果与生效范围。读结论前先查是否已暂停或被替代。

#### 实例

ADR-0028 决定先用独立项目验证。它没有把任何一个案例指定为平台唯一研究对象。

#### 依据

[决策状态](../adr/README.md) · [旧表 18](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L18)

<a id="dev.specs"></a>

### Specs（需求规范）

范围　工程与测试

别名　Specs、需求规范

速查　把已确认需求写成可核查的前提、动作、期望和禁止结果。实现状态及测试结果单独登记。

#### 实例

“分期和手填年份同时生效”要有交集为空与恰好压线两种输入，开发和复核才知道各验什么。

#### 依据

[规格分工](../specs/README.md) · [旧表 19](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L19)

<a id="dev.typescript"></a>

### TypeScript

范围　工程与测试

别名　TS

速查　为 JavaScript 增加静态类型的开发语言。项目已采用它编写新业务代码，保留原版页面和既有提取脚本。

#### 实例

主仓 `GeoPosition` 约定一对只读数字，顺序为经度、纬度。两个数写反时类型仍可能正确，需要用已知地点核对位置。

#### 依据

[ADR-0010](../adr/0010-frontend-architecture.md) · [主仓依赖与命令](../package.json) · [旧表 216](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L216)

<a id="dev.static-check"></a>

### Static Type Checking（静态类型检查）

范围　工程与测试

别名　Static Type Checking、静态类型检查

速查　在程序运行前检查类型和接口是否相容。它能发现调用代码的错误，无法保证实际传来的 JSON 符合声明。

#### 实例

在测试副本中给年份区间传入两个字符串，主仓 `npm run typecheck` 应报错。如果用类型断言声明网络响应的类型，仍须核对响应中的实际字段。

#### 依据

[ADR-0010](../adr/0010-frontend-architecture.md) · [主仓依赖与命令](../package.json) · [旧表 217](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L217)

<a id="dev.strict"></a>

### TypeScript strict（严格类型检查）

范围　工程与测试

别名　TypeScript strict、严格类型检查

速查　TypeScript 的一组严格检查选项，包括检查可能为空的值和隐式的 `any` 类型。它与 JavaScript 运行时严格模式分属不同阶段。

#### 实例

主仓开启 `strict`，还单独开启了 `noUncheckedIndexedAccess`。共享测试读取首条记录后先检查是否存在，不能只凭数组类型保证有首项。

#### 依据

[ADR-0010](../adr/0010-frontend-architecture.md) · [主仓依赖与命令](../package.json) · [旧表 218](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L218)

<a id="dev.runtime-check"></a>

### Runtime Validation（运行时数据校验）

范围　工程与测试

别名　Runtime Validation、运行时数据校验

速查　程序收到真实输入时检查它的结构、取值和业务约束，区分缺失、无效和明确填入的值。

#### 实例

主仓地点录入允许整栏留空，`60,` 缺纬度须阻止保存，`60,0` 则保留纬度零。浏览器测试还检查无效输入没有发出写入请求。

#### 依据

[ADR-0010](../adr/0010-frontend-architecture.md) · [主仓依赖与命令](../package.json) · [旧表 219](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L219)

<a id="dev.inference"></a>

### Type Inference（类型推导）

范围　工程与测试

别名　Type Inference、类型推导

速查　编译器根据表达式、初始值或调用位置确定类型，减少重复标注。推导依据是代码中已有的信息。

#### 实例

主仓时间栏的 `svgRef` 可能指向 SVG 元素，也可能为空。把 `svgRef.current` 赋给局部变量时无须重复写类型，编译器仍会要求先判空再调用元素方法。

#### 依据

[ADR-0010](../adr/0010-frontend-architecture.md) · [主仓依赖与命令](../package.json) · [旧表 220](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L220)

<a id="dev.vite"></a>

### Vite

范围　工程与测试

别名　—

速查　主仓和珠峰案例已采用的前端开发与构建工具，负责启动开发服务、处理模块和生成发布文件。

#### 实例

主仓 `npm run dev:app` 默认使用 5179 端口，珠峰目录的 `npm run dev` 使用 5181。主仓的 `npm run dev` 另用于启动原版复刻页。

#### 依据

[ADR-0010](../adr/0010-frontend-architecture.md) · [主仓依赖与命令](../package.json) · [旧表 221](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L221)

<a id="dev.build-tool"></a>

### Build Tool（构建工具）

范围　工程与测试

别名　Build Tool、构建工具

速查　按项目配置处理源码、模块依赖和静态资源，生成可供浏览器加载的文件。构建命令还可串联其他独立检查。

#### 实例

主仓 `npm run build` 先执行类型检查，成功后才让 Vite 打包。浏览器测试由另一条命令 `npm run test:smoke` 执行。

#### 依据

[ADR-0010](../adr/0010-frontend-architecture.md) · [主仓依赖与命令](../package.json) · [旧表 222](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L222)

<a id="dev.versions"></a>

### 依赖声明、锁定版本与实装版本

范围　工程与测试

别名　锁文件、lockfile、依赖声明、锁定版本与实装版本

速查　依赖声明给出允许的版本，锁文件记录解析结果，实装版本要从当前安装目录核实。三者需在同一工程中比对。

#### 实例

以主仓 Zustand 为例，清单写 `^5.0.3`，锁文件记录 `5.1.0`。在根目录运行 `npm ls zustand --depth=0` 核对本机直接依赖，间接依赖另查。

#### 依据

[ADR-0010](../adr/0010-frontend-architecture.md) · [主仓依赖与命令](../package.json) · [旧表 223](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L223)

<a id="dev.isolated-build"></a>

### 隔离打包

范围　工程与测试

别名　—

速查　在独立目录为指定源码生成并核对产物。若复用现有依赖，能证明的范围仅限该环境，干净安装与跨环境复建仍须另验。

#### 实例

旧原型 `da6ba24` 的隔离试验复用了本机依赖。除脚本外，三份测试工作簿也进入产物，说明还要核对实际文件清单才能判断哪些内容可公开。

#### 依据

[ADR-0010](../adr/0010-frontend-architecture.md) · [主仓依赖与命令](../package.json) · [旧表 224](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L224)

<a id="dev.hmr"></a>

### HMR（Hot Module Replacement，模块热替换）

范围　工程与测试

别名　模块热更新、热更新、热替换、模块热更新（Hot Module Replacement）、HMR、Hot Module Replacement、模块热替换

速查　开发服务在页面运行时替换发生变化的模块，尽可能保留已有界面状态。某些改动仍会触发整页刷新。

#### 实例

建议在主仓开发页输入检索词，再在测试副本里修改样式表中的文字颜色。观察新样式是否生效、检索词是否保留，并区分模块更新与整页重新加载。

#### 依据

[ADR-0010](../adr/0010-frontend-architecture.md) · [主仓依赖与命令](../package.json) · [旧表 225](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L225) · [旧表 349](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L349)

<a id="dev.transpilation"></a>

### Transpilation（代码转换）

范围　工程与测试

别名　Transpilation、代码转换

速查　把 TypeScript、JSX 等源代码转换成浏览器能执行的 JavaScript。擦除类型标注与检查类型正确性是两个步骤。

#### 实例

主仓开发页能显示 `TimelineBar`，说明浏览器已能执行转换后的组件。要核实它传出的年份区间类型，另看 `tsc --noEmit` 的结果。

#### 依据

[ADR-0010](../adr/0010-frontend-architecture.md) · [主仓依赖与命令](../package.json) · [旧表 226](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L226)

<a id="dev.static-build"></a>

### Static Build（静态构建）

范围　工程与测试

别名　Static Build、静态构建

速查　生成可由静态服务器直接提供的网页、脚本和样式文件。页面仍可能依赖外部接口与数据。

#### 实例

主仓开发服务从复刻页提取 `/__dev/baseline.json`，并提供本地录入接口。只把 `dist` 放到静态服务器上，无法由此获得这两项服务。

#### 依据

[ADR-0010](../adr/0010-frontend-architecture.md) · [主仓依赖与命令](../package.json) · [旧表 227](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L227)

<a id="dev.schema"></a>

### JSON Schema Draft 2020-12

范围　工程与测试

别名　JSON Schema

速查　项目选用的 JSON 结构描述规范版本。用一组关键字声明对象字段、数组位置、取值范围及可复用的约束。

#### 实例

主仓历史记录规则用 `prefixItems` 分别约束经度与纬度，并限定坐标只有两项。这里的二维限制来自项目规则，规范本身也可描述其他数组。

#### 依据

[ADR-0010](../adr/0010-frontend-architecture.md) · [旧表 233](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L233)

<a id="dev.ajv"></a>

### Ajv

范围　工程与测试

别名　—

速查　项目用来执行 JSON Schema 校验的库。主仓已将历史记录和研究查询两套规则分别编译成校验函数。

#### 实例

共享测试把一条记录的点坐标改成 `[181, 0]`，`validateHistoricalRecord` 应报告无效。可以沿返回的字段路径找到越界的经度。

#### 依据

[ADR-0010](../adr/0010-frontend-architecture.md) · [旧表 234](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L234)

<a id="dev.validation"></a>

### Schema Validation（数据结构校验）

范围　工程与测试

别名　Schema Validation、数据结构校验

速查　按事先声明的规则检查一份输入是否具备必填项、类型、枚举值和允许的范围。通过后仍要检查相关记录与业务条件。

#### 实例

取一份完整研究查询，只改 `manualYearRange`。主仓规则允许 `null` 或两个整数，单写 `[1797]` 会失败，起止年先后关系则需另查。

#### 依据

[ADR-0010](../adr/0010-frontend-architecture.md) · [旧表 235](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L235)

<a id="dev.integrity"></a>

### Referential Integrity（引用完整性）

范围　工程与测试

别名　Referential Integrity、引用完整性

速查　保证一条记录引用的目标存在、类型正确，并在修改或删除目标时继续满足关联约束。

#### 实例

主仓接口测试让两条路线共用布哈拉。尝试删除仍被引用的地点，预期收到 HTTP 409，并能查到阻止删除的关联记录。

#### 依据

[ADR-0010](../adr/0010-frontend-architecture.md) · [旧表 236](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L236)

<a id="dev.business-rule"></a>

### Business Rule Validation（业务规则校验）

范围　工程与测试

别名　Business Rule Validation、业务规则校验

速查　按领域规则检查输入是否有意义、组合是否合法。即使各字段的类型都正确，也可能违反历史时间、空间或关联约束。

#### 实例

`1842-02-30` 符合年月日写法，却超出了当月天数。主仓日期解析器保留原文并标为未知，防止日期自动顺延到三月。

#### 依据

[ADR-0010](../adr/0010-frontend-architecture.md) · [旧表 237](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L237)

<a id="dev.node"></a>

### Node.js

范围　工程与测试

别名　Node

速查　让 JavaScript 在浏览器以外执行的运行环境。主仓用它运行复刻服务、资料提取脚本和多种工程检查。

#### 实例

主仓持续集成配置使用 Node.js 24。复现提取结果时用 `node --version` 记录本机版本，再核对同一份复刻页和提取脚本。

#### 依据

[ADR-0010](../adr/0010-frontend-architecture.md) · [主仓依赖与命令](../package.json) · [旧表 250](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L250)

<a id="dev.node-test"></a>

### node:test

范围　工程与测试

别名　—

速查　Node.js 自带的测试工具。项目继续用它检查原版数据提取，也用来单独运行指定的规则与隔离试验。

#### 实例

主仓 `npm run test:baseline` 会检查字符串中的括号、转义引号和原版数组数量。要复查读取隔离，须另跑 `node --test tests/query-isolation.test.mjs`。

#### 依据

[ADR-0010](../adr/0010-frontend-architecture.md) · [主仓依赖与命令](../package.json) · [旧表 251](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L251)

<a id="dev.vitest"></a>

### Vitest

范围　工程与测试

别名　—

速查　项目选用的单元、组件和集成测试工具。具体测试范围与运行环境由所在工程的配置决定。

#### 实例

主仓 `npm test` 在 Node.js 环境收集共享模块和服务端的 TypeScript 测试。珠峰案例在自己的目录执行同名命令，结果需分别记录。

#### 依据

[ADR-0010](../adr/0010-frontend-architecture.md) · [主仓依赖与命令](../package.json) · [旧表 252](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L252)

<a id="dev.playwright"></a>

### Playwright

范围　工程与测试

别名　浏览器测试

速查　项目已采用的浏览器自动化工具。可操作页面、拦截指定请求，核对画面元素、网络结果及异常。

#### 实例

主仓冒烟脚本用 Chromium 载入真实开发页，把指定外部底图瓦片替换成小图片。它能检查画布与加载流程，真实瓦片细节和手机手势仍要另测。

#### 依据

[ADR-0010](../adr/0010-frontend-architecture.md) · [主仓依赖与命令](../package.json) · [旧表 253](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L253)

<a id="dev.harness"></a>

### Harness（自动化工程检查）

范围　工程与测试

别名　Harness、自动化工程检查

速查　把检查脚本、测试环境和失败判定组织成可重复运行的一套流程。覆盖范围以实际调用的命令和用例为准。

#### 实例

主仓 `npm run check` 依次检查文档、类型、代码规范、模块边界、业务测试、基线与开发页。它没有进入珠峰案例目录，也没有执行生产构建。

#### 依据

[ADR-0010](../adr/0010-frontend-architecture.md) · [主仓依赖与命令](../package.json) · [旧表 254](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L254)

<a id="dev.biome"></a>

### Biome

范围　工程与测试

别名　—

速查　主仓已使用的静态代码分析工具，按配置检查常见错误和代码规范。它只能检查纳入命令范围的文件。

#### 实例

主仓运行 `npm run lint` 时会检查 `src` 等目录，配置把直接使用 `dangerouslySetInnerHTML` 列为错误。珠峰案例不在这条命令的范围内。

#### 依据

[ADR-0010](../adr/0010-frontend-architecture.md) · [主仓依赖与命令](../package.json) · [旧表 255](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L255)

<a id="dev.smoke"></a>

### 冒烟测试

范围　工程与测试

别名　—

速查　用少量关键操作尽早发现会阻塞试用的问题，例如页面无法打开、地图初始化失败或基本保存流程中断。

#### 实例

主仓冒烟测试等待基线数据、地图工作线程和首张替代瓦片返回，再检查研究视图、检索框、时间栏与地图画布，并收集页面异常。

#### 依据

[ADR-0010](../adr/0010-frontend-architecture.md) · [主仓依赖与命令](../package.json) · [旧表 256](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L256)

<a id="dev.pyramid"></a>

### Test Pyramid（测试金字塔）

范围　工程与测试

别名　Test Pyramid、测试金字塔

速查　按测试范围、运行成本和定位故障的难易安排不同层次的测试。通常底层规则覆盖较广，完整流程聚焦关键风险，数量没有固定比例。

#### 实例

以坐标录入为例，先用函数测试覆盖空值和零值，再通过接口验证坏坐标不会写入，最后在浏览器检查错误提示及保存后的读回。

#### 依据

[ADR-0010](../adr/0010-frontend-architecture.md) · [主仓依赖与命令](../package.json) · [旧表 257](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L257)

<a id="dev.unit"></a>

### Unit Test（单元测试）

范围　工程与测试

别名　Unit Test、单元测试

速查　隔离检查一个函数或一条规则，固定输入与预期输出，尽量去掉数据库、网络和页面等无关条件。

#### 实例

主仓用仅知月份的 `1842-06` 测试时间匹配。查 6 月 15 日得到「可能」，查整个 6 月得到「确定」，查 7 月得到「不匹配」。

#### 依据

[ADR-0010](../adr/0010-frontend-architecture.md) · [主仓依赖与命令](../package.json) · [旧表 258](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L258)

<a id="dev.integration"></a>

### Integration Test（集成测试）

范围　工程与测试

别名　Integration Test、集成测试

速查　把几个真实模块接在一起，检查它们交换数据、处理错误和保持一致性的能力。无需覆盖完整用户界面。

#### 实例

主仓用 Hono 接口连接临时本地数据库，提交含越界坐标的途经站。除检查返回 400，还要比较提交前后的路线快照，确认没有写入半条路线。

#### 依据

[ADR-0010](../adr/0010-frontend-architecture.md) · [主仓依赖与命令](../package.json) · [旧表 259](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L259)

<a id="dev.e2e"></a>

### End-to-end Test（端到端测试）

范围　工程与测试

别名　End-to-end Test、端到端测试

速查　从用户入口执行一段完整操作，沿途经过实际界面、接口和相关存储，再从用户可见结果验证目标。替换的外部环节需另列。

#### 实例

主仓浏览器脚本新建地点、保存两站路线、收录书目并把页码挂到路线。重新加载后检查三类记录和原文摘录，最后清理测试数据。

#### 依据

[ADR-0010](../adr/0010-frontend-architecture.md) · [主仓依赖与命令](../package.json) · [旧表 260](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L260)

<a id="dev.context"></a>

### 使用情境（Context of use）

范围　工程与测试 · 试用

别名　使用情境、Context of use

速查　使用情境描述谁在什么环境下，借助哪些资源完成什么任务。评价界面时，操作条件决定结论的适用范围。

#### 实例

同一项查证引文任务，分别记录研究者在桌面双屏对读和读者在手机弱网下查阅的条件。后者若打不开图件，先区分加载失败和入口难找。

#### 依据

[试用讨论](../discovery/topics/prototype-evaluation.md) · [现行流程](../engineering/workflow.md) · [旧表 341](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L341)

<a id="dev.prototype"></a>

### 原型（Prototype）

范围　工程与测试 · 试用

别名　原型、Prototype

速查　原型是为分析、设计或评价而制作的系统模型，可只覆盖局部。旧 D07 所称 Demo 特指可实际操作的代码原型。

#### 实例

用能切换分期的演示页检查操作顺序是否清楚。若数据只存在内存，就把结论限定到该次交互，不能推出重新登录后仍可恢复研究状态。

#### 依据

[试用讨论](../discovery/topics/prototype-evaluation.md) · [现行流程](../engineering/workflow.md) · [旧表 342](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L342)

<a id="dev.beta"></a>

### 测试版

范围　工程与测试 · 试用

别名　—

速查　测试版指供人试用的软件构建，须说明来自独立原型还是主应用开发代码。研究资料的发布版本另记。

#### 实例

对比两次搜索结果前，分别列出各自的软件来源、提交和数据版本。若应用代码相同但更换了样本，命中数差异不能直接归因于程序回归。

#### 依据

[试用讨论](../discovery/topics/prototype-evaluation.md) · [现行流程](../engineering/workflow.md) · [旧表 343](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L343)

<a id="dev.configuration"></a>

### 配置管理（Configuration management）

范围　工程与测试 · 试用

别名　配置管理、Configuration management

速查　配置管理识别并记录代码、依赖、设置和数据的组合及变化，便于复建某轮试用环境并解释版本差异。

#### 实例

复查旧原型时先对照提交、锁文件、构建参数和样本版本。若程序相同但底图来源变了，先单独核对外部资源，再比较标注偏差。

#### 依据

[试用讨论](../discovery/topics/prototype-evaluation.md) · [现行流程](../engineering/workflow.md) · [旧表 344](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L344)

<a id="dev.commit"></a>

### Git 提交（Commit）

范围　工程与测试 · 试用

别名　Git 提交、Commit

速查　Git 提交用标识指向一次保存的受跟踪文件状态及其历史记录。未提交改动和忽略的本地资料不随提交保存。

#### 实例

试用前核对提交标识与工作区差异。若手头改过查询逻辑却只记提交号，复核者检出该提交仍看不到改动，应另留补丁依据和数据版本。

#### 依据

[试用讨论](../discovery/topics/prototype-evaluation.md) · [现行流程](../engineering/workflow.md) · [旧表 345](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L345)

<a id="dev.web-archive"></a>

### 网页存档

范围　工程与测试 · 试用

别名　—

速查　网页存档为本地重看保存构建文件与获准使用的样例，并关联代码提交。外部底图和地形可能无法原样重现。

#### 实例

重开旧存档时分别核对静态文件、样例与网络请求。断网后若路线仍在而底图消失，应记录外部资源依赖，不能直接认定归档路线数据丢失。

#### 依据

[试用讨论](../discovery/topics/prototype-evaluation.md) · [现行流程](../engineering/workflow.md) · [旧表 346](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L346)

<a id="dev.traceability"></a>

### 需求追溯

范围　工程与测试 · 试用

别名　—

速查　需求追溯用稳定问题编号连接用户原答、行为要求、验收条件和具体版本的实测记录，支持双向核对。

#### 实例

从 AC-B08 回查 Q06-S13 的交集规则，再从原题找出对应测试与版本。若只查到原型对照结果，仍须保留主应用正式验收的未测范围。

#### 依据

[试用讨论](../discovery/topics/prototype-evaluation.md) · [现行流程](../engineering/workflow.md) · [旧表 347](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L347)

<a id="dev.iteration"></a>

### 迭代设计（Iterative design）

范围　工程与测试 · 试用

别名　迭代设计、Iterative design

速查　迭代设计依据使用者完成任务时的表现与反馈修改方案，再用相同任务检验改动是否解决原问题。

#### 实例

若读者屡次把隐藏图层误解为删除记录，可试改按钮文字。让读者再次隐藏和恢复同一图层，观察能否正确解释命中数，保留仍会误判的步骤。

#### 依据

[试用讨论](../discovery/topics/prototype-evaluation.md) · [现行流程](../engineering/workflow.md) · [旧表 348](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L348)

<a id="dev.ci"></a>

### 持续集成（Continuous Integration）

范围　工程与测试

别名　CI、持续集成、Continuous Integration

速查　提交触发可重复的项目检查，结果只覆盖该提交和工作流实际执行的步骤。

#### 实例

主仓检查通过后，若修改了案例，另核案例工作流是否触发、目标提交是否一致。任一工作流未运行都不能填作通过。

#### 依据

[主仓工作流](../.github/workflows/check.yml)

<a id="dev.deep-module"></a>

### 深模块（Deep module）

范围　工程与测试

别名　深模块、接口设计、Deep module

速查　用少量稳定操作封装复杂的内部规则。调用方仍需能分辨不同结果和失败状态。

#### 实例

共享查询接收研究记录、配置和查询条件。若只返回一个数量，调用者就要重新猜测命中与地图候选的差别。保留两套结果能让统计与显示各取所需。

#### 依据

[公共查询](../shared/query.ts)
