# 前端与交互

[检索与维护](../glossary.md) · 用“依据”核对原文与当前实现。例子用于解释概念，验收结论另查[分版本记录](../specs/acceptance-checklist.md)。

<a id="dev.component"></a>

### Component-based Architecture（组件化架构）

范围　前端与交互

别名　Component-based Architecture、组件化架构

速查　把界面按职责分成可组合的部件，为每个部件约定接收的数据和发出的操作。组件之间可以复用同一份计算结果。

#### 实例

主仓把工作台拆成地点、路线、书目出处三个页签。分别填入草稿再来回切换，检查地点别名、途经日期和引文页码都还在。

#### 依据

[ADR-0010](../adr/0010-frontend-architecture.md) · [主仓依赖与命令](../package.json) · [旧表 210](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L210)

<a id="dev.separation"></a>

### Separation of Concerns（职责分离）

范围　前端与交互

别名　Separation of Concerns、职责分离

速查　按各自的职责划分逻辑。历史规则决定哪些记录命中，界面和地图决定怎样显示，数据接口负责读写。

#### 实例

在主仓的查询测试中固定 1827 年，隐藏文化路线图层。地图可见数应减少，命中路线总数应保持原值。

#### 依据

[ADR-0010](../adr/0010-frontend-architecture.md) · [主仓依赖与命令](../package.json) · [旧表 211](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L211)

<a id="dev.declarative"></a>

### Declarative UI（声明式界面）

范围　前端与交互

别名　Declarative UI、声明式界面

速查　在组件中写明每种状态下应显示什么，由框架随状态变化更新界面。

#### 实例

主仓研究视图根据所选记录显示详情。进入录入模式后，`App` 改为渲染录入面板，并清空所选记录的标识。

#### 依据

[ADR-0010](../adr/0010-frontend-architecture.md) · [主仓依赖与命令](../package.json) · [旧表 212](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L212)

<a id="dev.flow"></a>

### Unidirectional Data Flow（单向数据流）

范围　前端与交互

别名　Unidirectional Data Flow、单向数据流

速查　数据从持有状态的组件传给子组件。子组件通过回调报告用户操作，持有者更新状态后再把新结果传下去。

#### 实例

主仓拖动年份手柄时，`TimelineBar` 上报新区间，`App` 更新年份并调用 `evaluateQuery`，再将可见记录交给地图、统计值交给时间栏。

#### 依据

[ADR-0010](../adr/0010-frontend-architecture.md) · [主仓依赖与命令](../package.json) · [旧表 213](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L213)

<a id="dev.independence"></a>

### Framework Independence（框架独立性）

范围　前端与交互

别名　Framework Independence、框架独立性

速查　公共历史模型和计算可以脱离浏览器运行。输入输出类型和间接依赖也不能反向引用界面框架、状态库或地图实例。

#### 实例

主仓 `npm run check:boundary` 追查共享模块的导入、转出和使用字符串常量的动态导入。另用查询测试在无页面环境复算 1828 年的命中对象。运行时拼接的模块路径须另查。

#### 依据

[ADR-0010](../adr/0010-frontend-architecture.md) · [主仓依赖与命令](../package.json) · [旧表 214](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L214)

<a id="dev.react"></a>

### React

范围　前端与交互

别名　React.js

速查　项目选用的界面库，以组件描述视图，用状态和事件组织交互。主仓和珠峰案例都已使用。

#### 实例

从主仓入口 `createRoot` 跟到 `App`，可看到 React 负责挂载地图组件。具体底图和图层交给组件内的 MapLibre 实例绘制。

#### 依据

[ADR-0010](../adr/0010-frontend-architecture.md) · [主仓依赖与命令](../package.json) · [旧表 215](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L215)

<a id="dev.zustand"></a>

### Zustand

范围　主应用 · 状态管理

别名　状态仓库

速查　Zustand 以状态仓保存值和更新操作。仓库已选用它并提供工厂，页面的选中项仍由 React 局部状态维护。

#### 机制

同一查询可同时包含搜索词与分期。Selector 是取值函数，例如 s => s.query.searchText。整仓变化时，订阅者可以比较前后两次选出的值。只有两者不同才需要按新搜索词处理。这里在回调内手工比较，并未安装选择订阅中间件。

组件内状态适合只在当前界面使用的选择。多个独立视图需要同步时，共享状态能减少重复传参，也要求定义谁负责新建、复位和销毁实例。主仓基线声明 ^5.0.3，锁定 5.1.0，实际安装查 npm ls zustand。

#### 实例

调用 createResearchStore(config) 两次生成 A、B。订阅 A，在 A 依次设置搜索词“布哈拉”、切换 P1。整仓回调触发两次，新旧搜索词比较仅一次不同。B 的搜索词仍为空。最后取消订阅。

在主仓安装锁定依赖后运行 npm run test:examples。先把“只改变分期”作为对照，再检查搜索值是否确实变过。

#### 反例

有工厂不代表整个页面已经改接。基线 App 自己持有 selectedUid 和 manualYearRange。两次整仓通知不能用来计算 React 的渲染次数。若把 A、B 换成同一单例，B 也会读到“布哈拉”，这才是检查隔离时应捕捉的变化。

#### 依据

[选型 ADR-0010](../adr/0010-frontend-architecture.md) · [工厂 createResearchStore](../src/state/researchStore.ts#L14-L51) · [App 局部状态](../src/App.tsx#L60-L70) · [主仓锁文件](../package-lock.json) · [复算用例 reading-examples.test.ts](../tests/shared/reading-examples.test.ts) · [旧表 228](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L228)

<a id="dev.store"></a>

### Store（状态容器）

范围　前端与交互

别名　Store、状态容器

速查　集中保存某一范围内的状态，向调用者提供读取、更新和订阅接口。哪些数据放入其中取决于它负责的范围。

#### 实例

主仓研究容器保存项目配置和查询条件。调用 `resetToProjectDefault` 会重建查询、清空检索词，既有史料和地图实例都不在这次重置范围内。

#### 依据

[ADR-0010](../adr/0010-frontend-architecture.md) · [主仓依赖与命令](../package.json) · [旧表 229](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L229)

<a id="dev.selector"></a>

### Selector（状态选择器）

范围　前端与交互

别名　选择器、selector、状态选择器

速查　从完整状态中取出或算出所需值的函数。单次调用只读取当下的结果，持续接收变化还需要订阅。

#### 实例

以主仓容器为例，`s => s.query.searchText` 只取检索词。切换分期会替换查询对象，检索词仍可保持相同。

#### 依据

[ADR-0010](../adr/0010-frontend-architecture.md) · [主仓依赖与命令](../package.json) · [旧表 230](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L230)

<a id="dev.subscribe"></a>

### Selective Subscription（选择性订阅）

范围　前端与交互

别名　Selective Subscription、选择性订阅

速查　订阅者只在所选结果按比较规则发生变化时收到相应更新。选择的范围越宽，越容易受无关操作影响。

#### 实例

建议在接入时只订阅检索词，先切换分期，再输入「布哈拉」。记录这项订阅的通知次数，只有第二步应触发它。

#### 依据

[ADR-0010](../adr/0010-frontend-architecture.md) · [主仓依赖与命令](../package.json) · [旧表 231](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L231)

<a id="dev.instance"></a>

### Store Instance（状态实例）

范围　前端与交互

别名　Store Instance、状态实例

速查　按同一定义创建的一个独立状态容器。两个实例可以共用项目配置，各自保留不同的研究条件。

#### 实例

可调用两次 `createResearchStore`，只在甲实例选择 P1 并输入检索词。读取乙实例时，分期仍应为空，年份仍取项目默认范围。

#### 依据

[ADR-0010](../adr/0010-frontend-architecture.md) · [主仓依赖与命令](../package.json) · [旧表 232](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L232)

<a id="dev.media-features"></a>

### Interaction Media Features（交互媒体特性）

范围　前端与交互 · 方案暂停

别名　Interaction Media Features、交互媒体特性

速查　CSS 用 `pointer` 和 `hover` 判断主要指针的精度与悬停能力，用 `any-pointer` 和 `any-hover` 判断可用输入设备中是否有设备具备相应能力。

#### 实例

带触屏的笔记本可能同时符合 `pointer: fine` 和 `any-pointer: coarse`。这只说明有多种输入能力，无法据此确定刚才那次操作用了鼠标还是手指。

#### 依据

[ADR-0012](../adr/0012-device-compatibility-and-layout.md) · [旧表 277](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L277)

<a id="dev.touch-desktop"></a>

### Touch-Enhanced Desktop Layout（触控增强桌面布局）

范围　前端与交互 · 方案暂停

别名　Touch-Enhanced Desktop Layout、触控增强桌面布局

速查　通用适配暂停前确认的宽屏触控方向。保留桌面布局的并列区域，扩大可点范围，让关键信息也能通过点按取得。

#### 实例

建议在无鼠标的横屏平板上试拉时间轴手柄、打开影像说明，再旋转屏幕核对选区。早期的 1024 像素宽度只是待测断点。

#### 依据

[ADR-0012](../adr/0012-device-compatibility-and-layout.md) · [旧表 278](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L278)

<a id="dev.degrade"></a>

### Layered Degradation（分层降级）

范围　前端与交互 · 方案暂停

别名　Layered Degradation、分层降级

速查　按故障所在层次保留可用功能。地形数据失效时可关闭三维地形，WebGL 不可用时需提示原因并保留不依赖它的研究视图。

#### 实例

通用适配方案已暂停。原复验思路是分别模拟高程瓦片失败和 WebGL 初始化失败。前者检查平面地图与筛选能否保留，后者检查列表和详情，不能承诺 MapLibre 仍能绘制二维地图。

#### 依据

[ADR-0012](../adr/0012-device-compatibility-and-layout.md) · [旧表 279](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L279)

<a id="dev.composable"></a>

### Composable Architecture（可组合架构）

范围　前端与交互 · 探索

别名　Composable Architecture、可组合架构

速查　可组合架构把能力封装为接口明确的独立模块，使同一计算可由不同界面调用，替换显示方式时仍保留业务规则。

#### 实例

以时间筛选为例，单独输入分期和手填年份并核对交集，再让列表与地图读取同一输出。若运算必须先启动地图，计算与显示仍未分离。

#### 依据

[研究议题 D09](../discovery/topics/historical-journey-demo.md) · [工作空间 D10](../discovery/topics/configurable-research-workspace.md) · [旧表 327](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L327)

<a id="dev.modular"></a>

### Modular UI（模块化用户界面）

范围　前端与交互 · 探索

别名　Modular UI、模块化用户界面

速查　模块化用户界面把地图、时间轴、文献对照等功能分成可独立组织和复用的部分。界面拆分不决定数据归属。

#### 实例

可用同一条商路试排两种界面，一种地图配列表，一种地图配文献。观察切换侧栏时能否继续定位原对象，避免每个面板各建一套对象身份。

#### 依据

[研究议题 D09](../discovery/topics/historical-journey-demo.md) · [工作空间 D10](../discovery/topics/configurable-research-workspace.md) · [旧表 328](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L328)

<a id="dev.workspace"></a>

### Configurable Workspace（可配置工作空间）

范围　前端与交互 · 探索

别名　Configurable Workspace、可配置工作空间

速查　可配置工作空间是 D10 的候选设计，用户可选择视图、安排布局并保存查询状态，工作空间配置与历史原件分开。

#### 实例

试设一个工作空间对照地图和游记，另一个专看时间轴。保存或重开前者时，核对筛选范围和面板位置，同时检查原件的行程日期未随筛选改写。

#### 依据

[研究议题 D09](../discovery/topics/historical-journey-demo.md) · [工作空间 D10](../discovery/topics/configurable-research-workspace.md) · [旧表 329](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L329)

<a id="dev.widgets"></a>

### Widget-based UI（基于功能组件的界面）

范围　前端与交互 · 探索

别名　Widget-based UI、基于功能组件的界面

速查　基于功能组件的界面按统一约定装配地图、检索等工具。D10 讨论这种组合方式，具体接入机制尚待确定。

#### 实例

以两份文献对照为例，可试放两个同类型组件，分别指定不同版本。检查切换左侧文献时右侧能否保持原页，区分共享能力和各自的阅读状态。

#### 依据

[研究议题 D09](../discovery/topics/historical-journey-demo.md) · [工作空间 D10](../discovery/topics/configurable-research-workspace.md) · [旧表 330](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L330)

<a id="dev.registry"></a>

### Component Registry（组件注册表）

范围　前端与交互 · 探索

别名　Component Registry、组件注册表

速查　组件注册表描述有哪些组件类型、各自的能力和所需配置。D10 尚未确定具体接口，注册项与屏幕实例要分开。

#### 实例

试登记一种需要资料来源的地图组件，再放置两个地图实例。若其中一个缺少来源，应能定位该实例的配置缺口，不能据此判定组件类型不存在。

#### 依据

[研究议题 D09](../discovery/topics/historical-journey-demo.md) · [工作空间 D10](../discovery/topics/configurable-research-workspace.md) · [旧表 331](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L331)

<a id="dev.layout"></a>

### Layout Manager（布局管理器）

范围　前端与交互 · 探索

别名　Layout Manager、布局管理器

速查　布局管理器负责组件实例的位置、尺寸和布局恢复。在候选工作空间中，查询条件与历史数据含义由其他模块管理。

#### 实例

尝试拖宽文献栏，再恢复旧布局。检查地图容器大小是否更新，并比对前后选中的分期与命中对象。视野随尺寸变化不应自动触发新的空间筛选。

#### 依据

[研究议题 D09](../discovery/topics/historical-journey-demo.md) · [工作空间 D10](../discovery/topics/configurable-research-workspace.md) · [旧表 332](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L332)

<a id="dev.plain"></a>

### Plain（项目内描述名：空白工作空间）

范围　前端与交互 · 探索

别名　空白工作空间、Plain

速查　Plain 是 D10 对尚未组合视图的空白工作空间的项目内称呼。Q16.01 的空白研究项目指另一层对象。

#### 实例

已有大量史料的课题也可设想从空白工作空间开始。先核对项目记录是否仍在，再添加地图视图，不能仅凭屏幕空白判断需要重建项目或重导资料。

#### 依据

[研究议题 D09](../discovery/topics/historical-journey-demo.md) · [工作空间 D10](../discovery/topics/configurable-research-workspace.md) · [旧表 333](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L333)

<a id="dev.accessibility"></a>

### 可访问性（Accessibility）

范围　前端与交互

别名　可访问性、无障碍、a11y、Accessibility

速查　完成检索、选择和返回等核心操作时，应考虑不同输入方式、视觉条件和动作偏好。

#### 实例

关闭浮层后检查焦点能否回到触发按钮。再只用键盘检索与选择，检查焦点是否可见、切换结果是否可感知。只观察鼠标效果无法回答这些问题。

#### 依据

[交互评审](../design/README.md)
