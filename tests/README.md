# 测试

主仓统一入口为 `npm run check`。安装方法见[本地运行](../README.md#本地运行)，检查范围见[工程测试](../engineering/testing.md)。保存原始快照的机器还可执行 `npm run verify:upstream`。

正式验收状态只在[验收表](../specs/acceptance-checklist.md)维护。自动检查通过的范围以实际执行的用例为准。

下方各批次为独立参考检查，保留原版本前提。统一命令不执行依赖相邻演示仓或原始快照的历史脚本。

## 原始数据提取测试

`npm run test:baseline` 使用 Node.js 内置测试框架，检查字面量解析、异常输入拒绝及原始记录数。

## 规格参考验证

- 在主仓执行 `node --test tests/baseline-data.test.mjs tests/specs-evidence.test.mjs`。三项基线检查和两项规格参考检查仅依赖 Node.js 和现有 HTML。
- 单独执行 `node tests/import-preview/candidate.mjs`。需要相邻目录 great-game-demo 的 da6ba24、原样表和已安装的 xlsx-js-style。用支持直接载入 TypeScript 的 Node.js，已在 v25.8.1 运行。control.mjs 先复现旧版问题，candidate.mjs 再验证测试列的独立处理。原型版本改变后若对照断言失败，须复核差异，勿直接修改预期。
- 这些检查不计入正式验收。试验判定及未测范围见[委托评审](../discovery/topics/specs-review.md)。

## 第二批参考验证

在主仓根目录用 Node.js v25.8.1 执行。以下检查不会改写正式资料。

- `node --test tests/*.test.mjs` 覆盖原始解析、四语回查、年代计算与状态变化。若终端不展开通配符，可使用 `node --test`。
- `npm run extract:baseline` 生成 Git 忽略的本地导出，会写入 .local-data/baseline-data.json。已有导出先保留并检查。运行 `node tests/baseline-audit.mjs` 只读比对文件摘要、声明位置、内容、标识和引用。列出的已知差异是原版情况，仍需核实。
- `node tests/import-preview/remap.mjs` 使用上节相邻原型的样表及导出器。缺陷对照和候选逻辑分别输出。模拟字段、授权、撤销、可信导出记录仅用于验证规格。
- `node tests/demo-time-control.mjs` 对照相邻原型的真实状态模块。输出 matchesCount 为 false 表示与要求不符。脚本正常退出只代表采集完成。

## 第三批参考验证

在主仓以 Node.js v25.8.1 运行 `node --test tests/*.test.mjs`。第三批新增几何交换 3 项、途经点与折点 2 项、身份与到访 4 项、日期匹配 4 项。原版仅读。参考系确认、身份分配、到访判定、时间角色和公历均为隔离条件。

另跑 `node tests/demo-scope-control.mjs` 读取相邻 great-game-demo 的 da6ba24，核对 12 组简体数据、实际查询函数和内存模拟的索引。脚本明确断言现存缺陷，正常结束表示成功复现。若原型变更，必须先检查差异。未执行浏览器、正式数据迁移或阶段 08 验收。

## 第四及第五批参考验证

执行 `node --test tests/waypoint-language.test.mjs tests/display-pairs.test.mjs`。四语对照覆盖本语父路线、位置与书目、同坐标叙述重排、失效对应。配对检查使用同一快照的已解析对象，覆盖四组八端、年份交集、1915 与 1919 反向查询、模拟版本和读取范围、同标识地标。另用 `node tests/demo-scope-control.mjs` 重现原型前 95 条抽样与内存异常注入。模拟判定不代表界面切换、真实授权或发布检查通过。

## 第六批参考验证

在主仓运行 `node --test tests/title-period.test.mjs tests/route-roles.test.mjs tests/reference-occurrence.test.mjs tests/reference-search.test.mjs`。仅按固定原件读取四语路线及简体三类地标。标题严格比对与宽松误判对照、分类交并、书目原位还原和模拟读取权限分别检查。未访问书目网址。撤权反例含两处共用 DOI 的文字、图册内嵌网址、换链及同一对象的其他合法书目。仅模拟本快照的逐引用判断。

另运行 `node tests/demo-evidence-control.mjs`，读取相邻 great-game-demo 的 da6ba24 及简体输入。1926 超出原型控件上限，直接测查询函数。脚本核对范围外计数、书目漏查、分类和字符串清理的现状，不验证浏览器、发布服务或实际账户。

## 第七批并行验证

- 业务与工程分别执行 `node --test tests/legacy-rating.test.mjs`、`node --test tests/query-isolation.test.mjs`。前者静态回算固定快照，后者使用真实商路和可控异步响应，不连接服务。
- 技术执行 `node tests/frontend-build-control.mjs` 核对基线命令、独立原型的 17 个直接依赖和 12 项反例。再执行 `node tests/demo-build-isolated.mjs`。限本机 Windows、同级 great-game-demo 检出 da6ba24 且本地依赖及四份测试文件齐备。主仓和原型均保持原状。
- 隔离构建在 H 盘工作区新建一次性目录，复制已安装依赖和所需输入，逐项校验四份本地样本摘要，再做类型检查、打包与文件比对，最后清理临时目录。清单与复制目录核对不覆盖全部传递依赖，也不证明干净安装。构建包含三份测试表，严禁用于公开发布。

## 第八批并行验证

在主仓根目录用 Windows、Node.js v25.8.1 运行。按检查对象分开计数。

- `node scripts/verify.mjs` 核对基线。运行 `node --test tests/*.test.mjs` 执行主仓 66 项，含本批新增 12 项。专项可运行 `node --test tests/reference-resolution.test.mjs tests/frontend-boundary.test.mjs tests/query-isolation.test.mjs`，共 18 项，其中 6 项为上批读取测试。均不依赖相邻原型。
- `node --test tests/frontend-boundary-control.mjs` 另计 4 项，含 10 个依赖异常和单条 1717 年远征错组对照。需同级 great-game-demo 的 da6ba24 与已有 TypeScript 5.9.3。
- `node tests/demo-reference-control.mjs` 使用同级原型的平铺样表，核对 187 条路线的原文、空位和网址配文。只读导入器输出并按详情的同位取链规则比对，未操作浏览器。
- `node tests/demo-release-control.mjs` 检查同级原型本机现存 dist 八个文件，四份样本须存在于 public/data。清单只用于固定样本比对。另按第七批方法执行 `node tests/demo-build-isolated.mjs`，重新构建的临时产物不覆盖原目录。
- `node tests/period-routing-control.mjs` 单独运行。加载原版链接和现有开发服务器，仅在 127.0.0.1 临时端口执行 21 个 GET，结束时关闭。未提交留言、访问公网或操作正式版本。

上述对照中有意断言原型和基线的已知问题。脚本成功表示现状可复现。出现差异时先核对输入、版本和修复情况，不能直接替换预期值。

## 第九批并行验证

2026-12-20，主仓根目录，Windows、Node.js v25.8.1。各组分开计数。

- `node scripts/verify.mjs` 和 `node --test tests/*.test.mjs` 检查基线和 80 项主仓参考用例。第九批新增 14 项，可单独运行 `node --test tests/time-roles.test.mjs tests/source-validation.test.mjs tests/external-references.test.mjs`。使用本地资料，不请求文献网址。
- `pwsh -NoProfile -File tests/source-schema-control.ps1` 从[来源结构规格](../specs/source-validation.md)提取唯一 JSON 片段，用 PowerShell 7.7.0 的 Test-Json 独立复核 1,023 条原件、4 组允许和 7 组拒绝输入。已复核 GB2312 和 UTF-8。网址换位仍能通过结构检查，需再比较原位置。此项未调用 Ajv。
- `node --test tests/source-validation-control.mjs` 另计 3 项，对照原型实际类型和转换函数。`node tests/demo-source-control.mjs` 重现日期精度、类别、链接、途经点与边界差异。依赖同级 great-game-demo 的 da6ba24、已有 TypeScript 5.9.3、简体样本和原型自带平铺工作簿。脚本成功表示差异可重现。

## 第十批并行验证

2026-12-20 · Windows、Node.js v25.8.1，在主仓根目录执行。下列命令均为只读核对。

- `node scripts/verify.mjs` 检查原版。`node tests/baseline-audit.mjs` 比对本机已有的 44 组导出。
- `node --test tests/*.test.mjs` 全仓 103 项。专项运行 `node --test tests/classification-relations.test.mjs tests/import-dates.test.mjs tests/release-rollback.test.mjs tests/quality-compare.test.mjs` 共 23 项，含三线 6、6、8 及补充的 3 项。
- `node tests/quality-inventory.mjs` 逐行比对[原始资料明细](../data/source-findings.md)，不依赖原型。加 `--demo` 后另查[原型明细](../data/demo-findings.md)。校验源文件版本、原表、原序位、原标识、字段、规则和输出。初次建档使用的 `--create` 仅可创建缺少的文件，不覆盖既有明细。复查失败须核对来源与原因，不应直接刷新预期。
- `node tests/demo-date-query-control.mjs` 比较同样重建过的完整表、单个空白和整列缺失。三组均未写回。另分别运行 `node tests/demo-source-control.mjs`、`node tests/demo-reference-control.mjs`、`node tests/demo-scope-control.mjs`、`node tests/demo-release-control.mjs`。原型检查依赖同级 great-game-demo 的 da6ba24、本机已有依赖、样本及构建文件。重现已知问题单列，不计入 103 项。

[逐来源比较](quality-compare.mjs)仅供无损字段核对。输入是两组带有原始位置和字段值的记录，位置依次为项目、来源版本、语言、原表、可选父键及原序位。数组顺序、空值、缺字段与新增字段分别核查。输入转换时须独立保留位置，不能用输出顺序补写。其他项目目前只跑了模拟隔离反例，完整数据和正式接入均未验。

## 第十一批并行验证

2026-12-20 · Windows、Node.js v25.8.1。主仓根目录运行。各组单独计数，已知问题复现不算产品通过。

- `node --test tests/*.test.mjs` 合计 124 项。第十一批新加 21 项，可单跑 `node --test tests/calendar-evidence.test.mjs tests/import-roundtrip.test.mjs tests/session-recheck.test.mjs`。另跑 `node scripts/verify.mjs`、`node tests/baseline-audit.mjs` 及 `node tests/quality-inventory.mjs --demo`，第十批明细逐行一致。
- `node --test tests/external-quality-control.mjs` 另计 6 项。需相邻原型 da6ba24、本机已有依赖及 discovery/external-samples 的两份 Palladio 样本、OpenAtlas 人物 CSV、Linked Places GeoJSON。脚本校验本机文件摘要。外部样本没有随主仓提交。换文件时另核来源和条件，不可用新摘要覆盖旧证据。
- `node tests/demo-marker-order-control.mjs` 对照原版、平铺工作簿和内存重建的同序表，再做 5 次同号换序。检查实际保留的字段、被阻断的行与非有限坐标。只到预览与查询。
- `node tests/demo-external-control.mjs` 核对两表 142 行、未归类、默认时段、外部边界和零个可查对象。`node tests/demo-external-browser.mjs` 先执行同一检查，再使用本机已有的 Playwright 和 Chrome 159.0.8154.112 无头模式连接 127.0.0.1:5178。服务须已运行。脚本限制网络请求，禁用下载，以独立上下文选择本机工作簿并核对两个表的行状态。未点击载入草稿。只验导入预览，不验地图或权限。

见[跨样本结果和处理去向](../data/transfer-checks.md)。相邻版本、样本、依赖或浏览器不可用时注明缺项，不得以主仓测试代替。

## 第十二批并行验证

2026-12-20 · Windows、Node.js v25.8.1。主仓 5ab1d4b 加本地工作区。命令均在主仓根目录运行。

- `node --test tests/*.test.mjs` 全仓 143 项。单独复跑本批用 `node --test tests/citation-locators.test.mjs tests/import-accounting.test.mjs tests/coordinate-eligibility.test.mjs`，分别 6、7、6 项，已含在全仓数中。参考模型只在内存中核对。
- `node tests/demo-edition-control.mjs` 读取原型 public/data/great-game-q1-q15-lite.xlsx 的 obj_nushki。原版次 London, 1816，在内存副本分别留空和改成 1816。两种展示相同，编辑值仍不同，原有三项阻断不变。未核著作原文。
- `node tests/demo-disposition-control.mjs` 读取原型平铺样表和本机 Palladio 工作簿。单独导入及两种混合顺序、纠错导出重读、图层开关和模拟 JSON 往返见[实测记录](../data/disposition-checks.md)。两项原型检查均依赖相邻 great-game-demo 的 da6ba24、已有依赖和固定样本，成功表示差异可重现。没有写入草稿、打开真实地图或发布。
- `node scripts/verify.mjs`、`node tests/baseline-audit.mjs`、`node tests/quality-inventory.mjs --demo` 复核原版、44 组导出与既有明细。`node --test tests/external-quality-control.mjs` 另计 6 项，依赖同上批。
