# 项目术语

开发、研究与讨论可以直接从当前问题进入。词义说明用途和容易混淆的边界。选型查[决策状态](adr/README.md)，实现查调用处，验收查[分版本结果](specs/acceptance-checklist.md)。专题分期和案例用语仅在对应范围内有效。

## 从问题查起

| 读者的问题 | 复验与延伸 |
| --- | --- |
| [换了分期，搜索词也变了吗](glossary/frontend.md#dev.zustand) | [状态管理](glossary/visualization.md#ui.state) · [选择器](glossary/frontend.md#dev.selector) · [实例](glossary/frontend.md#dev.instance) · [复算测试](tests/shared/reading-examples.test.ts) |
| [隐藏一个图层后，地图为何少六条](glossary/visualization.md#query.map-eligible) | [可见集合](glossary/visualization.md#ui.visible) · [共享查询](shared/query.ts) |
| [为何只查 1800 年有商路，加上分期却没有](glossary/spacetime.md#time.intersection) | [商路与途经地](glossary/central-asia.md#research.caravan) · [时间规格](specs/time-intersection.md) |
| [未完成计划能证明没有出发吗](glossary/central-asia.md#research.plan) | [史料互证](glossary/sources.md#source.corroboration) · [分类对照](tests/route-roles.test.mjs) |
| [拖动地图，检索范围会跟着变吗](glossary/visualization.md#ui.viewport) | [地图视野](glossary/geo-rendering.md#geo.extent) · [操作设计](design/README.md) |

## 按主题阅读

<a id="前端技术架构术语q07"></a>
<a id="原型与试用"></a>
<a id="终端兼容与布局切换术语q09"></a>

- [工程与测试](glossary/engineering.md)收录 TypeScript、依赖、Vite、构建与验证工具。
- [前端与交互](glossary/frontend.md)收录 React、状态管理、组件和可访问性。旧双端布局方案暂停。

<a id="数据存储发布与权限隔离术语q10q11"></a>
<a id="多学者研究平台"></a>

- [数据服务与隔离](glossary/services.md)覆盖查询缓存、权限、发布与多学者协作。暂停方案只供查证。

<a id="gis-空间数据术语q01"></a>
<a id="地图与历史专题制图术语q05"></a>
<a id="地图界面视觉渲染与动效术语c01q04"></a>
<a id="研究可视化组件术语q08"></a>
<a id="时空与关联视图联动术语q06"></a>

- [空间数据与地图渲染](glossary/geo-rendering.md)覆盖坐标、配准、地图相机、地形和瓦片。
- [视图联动与查询](glossary/visualization.md)覆盖检索、选择、视觉编码、视口和交互用语。案例的旧视觉风格只作历史对照。

<a id="历史时间术语q03"></a>
<a id="历史对象与关联术语q02"></a>
<a id="旅行研究与可配置工作空间d09d10"></a>
<a id="四语来源核对q02-s05.02、q02-s07"></a>
<a id="四语来源核对q02-s0502q02-s07"></a>
<a id="文献与研究术语q04"></a>
<a id="表格导入与来源"></a>

- [历史对象与时间](glossary/spacetime.md)区分路线、途经、到访、年份与时间角色。[工作空间](glossary/frontend.md#dev.workspace)仍在探索。
- [文献与证据](glossary/sources.md)覆盖书目、原文定位、互证、翻译与导入核查。
- [大博弈与中亚](glossary/central-asia.md)从分期、商路和使团回到具体原版记录。引述历史判断仍须核对原始文献。

## 查词与维护

从根目录执行。明确问题可直接查实现和验收，不自动读取术语。定位最多返回三个候选，按 ID 默认只取一条简释，含标题、范围与换行最多 420 个 UTF-8 字节。实例、机制、反例和依据每次只读一节，最多 1,500 字节。仅在主动指定 `full` 时取完整条目。同一任务按 ID 和源文版本复用，不自动展开关联词。

```sh
node scripts/terms.mjs find 视口
node scripts/terms.mjs get dev.zustand --part brief
node scripts/terms.mjs get time.intersection --part example
node scripts/terms.mjs get query.map-eligible --part sources
node scripts/terms.mjs check
npm run terms:share
```

- 无匹配时核对别名。脚本不可用时在主题文件里定位标题、别名或锚点，只读相应段落。离线索引和选读页在已忽略的 `.local-data/`，删除后再查词或导出即可重建。
- 最接近研究或实现的人负责查重。沿用主题正文的锚点、标题、范围、别名、速查、实例和依据格式。每条 ID 固定，别名用顿号分隔。高频误用另写“机制”和“反例”，说明输入、操作、结果、失效条件和复验方法。链接随版本改动复查，关键历史论断保留固定版本。
- [旧称对应表](glossary/legacy.json)保留基线 `9f0973e` 的原行、ID 和原名。默认一对一。225 与 349 讲的是同一热替换机制，保留两种译名。149 的地图视野与 374 的渲染容器分开。旧行可从各条“依据”回查。新概念不追加到旧表快照。
- [选读清单](glossary/reading.json)只包含审读过的 ID 和导出文本指纹。先核对可分享范围、署名、引用许可、版本和可复现性，再用 [readerTerm](scripts/terms.mjs) 取导出字段，按 JSON 序列计算 SHA-256。改文后须逐条复核。页内只带文字和依据名称，不含原始资料、图片、仓库链接、内部路径、其他词条或自动外发功能。对外发送仍需确认。打印使用当前单篇。

离线读本参考 [open-ui 9cb21bd](https://github.com/Abrahamcjw/open-ui/blob/9cb21bdeb84792eefdb07a08a99145890113c048/AI.md) 的目录与书内检索（Apple Books 1313653372）、保留正文位置的查找（Bear 1841361384）。窄屏从目录按钮查词，Esc 取消并恢复原阅读位置，回车打开匹配项。无动画依赖，打印隐藏导航。只用于阅读文档，不代表产品端交互已验收。
