# 原始书目结构与位置校验

Q07.05 · 按 [ADR-0010 第 5 项](../adr/0010-frontend-architecture.md)、[来源定位](source-correspondence.md)和[书目原位](reference-occurrence.md)，对照原版 b67eb22、主仓 5ab1d4b 与独立原型 da6ba24。本轮仅检查四语路线及地标的 `references` 和 `ref_urls`，不为所有研究项目规定书目格式。

## 为什么要分两步

[维特克维奇使团](../site/index.html#L2407)的[五条书目](../site/index.html#L2451)只有第二项附有网址。原版 [buildRefsHTML](../site/index.html#L62594) 按序号配对。把第二个网址移到首项，输入仍是五个合法类型的值，但链接会从 Dalrymple 的书目转给档案报告。只看数组长度和类型无法发现错配。

原型 [RawRoute](../../great-game-demo/src/domain/types.ts#L26) 与 [RawMarker](../../great-game-demo/src/domain/types.ts#L44) 把两数组都声明为可选。[载入 JSON](../../great-game-demo/src/App.tsx#L41)时给结果标注 BaselineDataset，直接交给状态更新函数。[路线转换](../../great-game-demo/src/domain/queryEngine.ts#L122)和[地标转换](../../great-game-demo/src/domain/queryEngine.ts#L160)用空数组作为缺省值。两种原件可以产生相同的显示数据，不能从显示数据倒推原件。

### 第一步核对原始结构

先保存收到的原件及其来源。解析后在默认值、翻译、拆分和展示清理之前校验。下列片段只描述原始记录中的两个字段，供本批复测，未作为正式应用 Schema 发布。

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "type": "object",
  "properties": {
    "references": { "type": "array", "items": { "type": "string" } },
    "ref_urls": { "type": "array", "items": { "type": ["string", "null"] } }
  }
}
```

[JSON Schema Draft 2020-12 Validation §6.1.1、§6.5.3](https://json-schema.org/draft/2020-12/json-schema-validation)定义类型与必填，[Core §10.3.1.2、§10.3.2.1](https://json-schema.org/draft/2020-12/json-schema-core)定义数组项与属性校验。这里不设必填项，不限制额外字段。字段缺失和空数组都可以保留。整个字段为 null、书目项为 null、网址项为数字等均报告结构错误。只允许网址数组内的单项为 null。两个字段都没出现也不能据此判断整条记录完整、有效或获准发布。

### 第二步逐项回查

[RFC 8259 §1、§5](https://www.rfc-editor.org/rfc/rfc8259#section-5)规定 JSON 数组有序。两数组同位相配及不得改写原件来自项目规则。按项目、快照、语种、来源表、原记录位置核对原标识，再比较两字段是否存在、长度及每一位置的值。任何错位均保留前后位置和差异，不能直接替换原件。原始缺项本身不算转换错误，不能把缺项补齐后当作无损还原。

| 真实案例 | 保留要求 |
| --- | --- |
| [努什基分兵点](../site/index.html#L26729) | 没有网址字段，不能补成空数组 |
| [英国公众舆论](../site/index.html#L35707) | 有空数组，不能补一个 null 或删字段 |
| [奥伦堡至布哈拉商路](../site/index.html#L32783) | 六条书目只有前两个位置明确为 null，后四个位置不存在 |
| [俄文表中的达西石油特许权](../site/index.html#L35520) | 两条书目后仍有两个多余 null，保存原数组，不新增书目 |

结构错误报告来源与字段路径，错误项精确到从零计的数组序位，根对象错型时指向整条。保留原件，停止该记录的正常转换，不让错误值进入查询。来源不符或不可定位时标记未解析。结构合法但文字空白、多出非空链接时单列待核，不替作者配对。错误和待核列表按读取权限提供，不能借错误详情公开原文或网址。批次内其余记录继续检查，不以单条通过推断全批可写入。

## 参考结果与后续

Windows、Node.js v25.8.1。主仓运行 `node --test tests/source-validation.test.mjs`，[手写参考检查](../tests/source-validation.test.mjs) 4/4 通过。24 个来源数组共 1,023 条记录，3,499 次书目出现。网址数组内有 763 个字符串、2,615 个 null，后者含多出书目范围的 164 项。45 条缺整个网址字段，另有 6 条明确为空数组。只算字段存在的记录，比书目少 192 个序位，包含这 6 条空数组的缺位。四语按原件计数，不去重、不认定译文或书目身份。

7 组不合结构的输入均定位到错误路径。7 组结构合法的改动均检出差异，包括仅调换书目、仅调换网址、两者同步调换、补空数组、向空数组或短数组补 null、删除多余 null。另查空白、无对应书目的非空网址、错误快照和原序位。这里只核固定快照中已解析的值，不能证明原始文件逐字节一致、来源可信或链接许可有效。

另用 PowerShell 7.7.0 的 `Test-Json` 读取上文 Schema 片段，逐条传入原版记录，1,023/1,023 符合该片段。模拟网址字段整体为 null、数组内含布尔值均被拒绝。用[批量对照脚本](../tests/source-schema-control.ps1)复测全量，另有 4 组合法输入通过、7 组错误输入被拒。将维特克维奇使团的字符串与 null 交换顺序，结构检查仍通过。该独立对照仅覆盖本处关键词，未验证完整规范或正式 Ajv 集成。

另跑 `node --test tests/source-validation-control.mjs`，[原型对照](../tests/source-validation-control.mjs) 3/3 通过。需同级原型指定提交及其 TypeScript 5.9.3。严格类型检查用原型声明拒绝三种错误字面量，但给 JSON.parse 结果加类型标注仍接收相同错误。调用原型转换函数，缺字段与空数组均显示为空数组，数字及换位网址均保留在转换结果中。这里只复现原型现状，没有改写原件或验证浏览器流程。

阶段 01、03、04、08 依 [AC-B01、AC-B03、AC-B12](acceptance-checklist.md)核对完整结构、业务回查与正式类型一致性。正式应用须按已确认的 Ajv 方案另跑相同正反例，核实校验前后原件不变。更换快照、来源格式、类型声明、Schema 版本、导入或缺省处理时复查。正式服务端写入与数据库约束交 Q10、Q11。链接授权、发布日期、作品身份、节点与其他字段仍按各自专题处理。
