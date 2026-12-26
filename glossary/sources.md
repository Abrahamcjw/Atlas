# 文献与证据

[检索与维护](../glossary.md) · 用“依据”核对原文与当前实现。例子用于解释概念，验收结论另查[分版本记录](../specs/acceptance-checklist.md)。

<a id="source.reference"></a>

### Reference（参考文献）

范围　文献与证据

别名　Reference、参考文献

速查　一条研究记录引用的资料线索。原始文字、链接、对应的作品和具体引文位置各自保存。

#### 实例

两条记载指向同一书名，先查各自卷次、版本、页码，再判断是否引用同一段。

#### 依据

[ADR-0007](../adr/0007-historical-source-model.md) · [基线适配](../shared/baseline-adapter.ts) · [旧表 12](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L12)

<a id="source.bibliographic-resource"></a>

### Bibliographic Resource（书目资源）

范围　文献与证据

别名　书目、Bibliographic Resource、书目资源

速查　单独管理的书目身份和描述。地图数据源、网页地址与文献身份各有用途。

#### 实例

同一本书在三张图上被引用，应能从书目反查三处，同时保留原始写法。

#### 依据

[ADR-0007](../adr/0007-historical-source-model.md) · [规格 reference-occurrence](../specs/reference-occurrence.md) · [旧表 50](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L50)

<a id="source.occurrence"></a>

### 书目出现位置

范围　文献与证据

别名　—

速查　用来源记录和资料数组的原始序位标记一次书目出现。重复文字也有独立出处。

#### 实例

两行同文可能是两处引用。统计出现次数、去重文字与已确认作品时分别报数。

#### 依据

[ADR-0007](../adr/0007-historical-source-model.md) · [规格 reference-occurrence](../specs/reference-occurrence.md) · [旧表 51](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L51)

<a id="source.composite"></a>

### 组合书目

范围　文献与证据

别名　—

速查　同一书目栏里并列多条文献线索。先保留原串和链接归属，拆条只是核查步骤。

#### 实例

1907 年分期的一处记录有三条线索却仅有一个同位链接。直接把同一个网址发给三条会制造错误关联。

#### 依据

[ADR-0007](../adr/0007-historical-source-model.md) · [规格 reference-occurrence](../specs/reference-occurrence.md) · [旧表 52](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L52)

<a id="source.literal-match"></a>

### 书目字面命中与同文候选

范围　文献与证据

别名　—

速查　文字检索的命中是候选。全文逐字相同、书目身份相同和版本相同是三种不同判断。

#### 实例

核对前后空白、大小写和部分命中。原文检索能找齐候选后，再核定卷次和版本。

#### 依据

[ADR-0007](../adr/0007-historical-source-model.md) · [规格 reference-occurrence](../specs/reference-occurrence.md) · [旧表 53](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L53)

<a id="source.citation-count"></a>

### 命中引用数与对象数

范围　文献与证据

别名　—

速查　引用按出现位置计数，研究对象按已核实的身份计数。待判定者另列。

#### 实例

同一条路线中两处书目命中同一检索词，应该是两次引用命中、一条路线命中。

#### 依据

[ADR-0007](../adr/0007-historical-source-model.md) · [规格 reference-occurrence](../specs/reference-occurrence.md) · [旧表 54](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L54)

<a id="source.link-slot"></a>

### 书目链接槽位

范围　文献与证据

别名　—

速查　链接数组中与书目原序位配对的位置。缺失、越界、显式空值、空串及额外槽位须区别处理。

#### 实例

用 A、B、C 三条书目测试。中间网址缺失时 C 仍在第三位。压缩空值会把 C 的网址配给 B。

#### 依据

[ADR-0007](../adr/0007-historical-source-model.md) · [规格 reference-occurrence](../specs/reference-occurrence.md) · [旧表 55](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L55)

<a id="source.url-count"></a>

### 网址出现次数

范围　文献与证据

别名　—

速查　按原始字段实际出现的位置计网址次数。相同链接的次数不能代表独立资源数。

#### 实例

文献正文与单独的网址栏各有同一地址时记两次出现。检查可访问性和分享资格要另行取证。

#### 依据

[ADR-0007](../adr/0007-historical-source-model.md) · [规格 reference-occurrence](../specs/reference-occurrence.md) · [旧表 56](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L56)

<a id="source.embedded-url"></a>

### 书目正文内嵌网址

范围　文献与证据

别名　—

速查　直接写在引文正文里的网址。即使与独立链接相同，仍需分别核对保留和对外展示范围。

#### 实例

不能只清除链接栏就认定正文没有网址。对外摘录前再查文字中的内嵌地址。

#### 依据

[ADR-0007](../adr/0007-historical-source-model.md) · [规格 reference-occurrence](../specs/reference-occurrence.md) · [旧表 57](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L57)

<a id="source.work-edition"></a>

### Work / Expression / Manifestation / Item（作品 / 内容表达 / 出版载体 / 具体副本）

范围　文献与证据

别名　Work、Expression、Manifestation、Item、作品、内容表达、出版载体、具体副本

速查　作品、具体内容表达、出版载体和手中副本分层描述，避免把译本、再版与复印件混成一条。

#### 实例

同一著作的俄文原版和中译本可能页码完全不同。引文定位必须指明读的是哪一版。

#### 依据

[ADR-0007](../adr/0007-historical-source-model.md) · [旧表 58](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L58)

<a id="source.passage"></a>

### Passage（文献片段）

范围　文献与证据

别名　Passage、文献片段

速查　能够在指定文献版本中回查的一段文字、图像或局部材料。

#### 实例

引用地图局部时同时记录图幅、版本和范围。只留一张裁图，后来难以判断裁掉了什么。

#### 依据

[ADR-0007](../adr/0007-historical-source-model.md) · [旧表 59](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L59)

<a id="source.assertion"></a>

### Assertion（历史记载）

范围　文献与证据

别名　史料记载、Assertion、历史记载

速查　可以单独核查的一条陈述，关联对象、出处和适用条件。一个事件可以有多种互相抵触的陈述。

#### 实例

将“某使团在春季到访”和“共停留三周”拆开，分别标注出处。修订停留时长不应抹去到访依据。

#### 依据

[ADR-0007](../adr/0007-historical-source-model.md) · [旧表 60](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L60)

<a id="source.interpretation"></a>

### Interpretation（研究观点）

范围　文献与证据

别名　Interpretation、研究观点

速查　研究者对事件、关系或范围的解释。要能分辨引用的原话和作者的推论。

#### 实例

某信件提到驻军，能否解释为长期控制要另查年代、行政和其他方面的证据。

#### 依据

[ADR-0007](../adr/0007-historical-source-model.md) · [旧表 61](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L61)

<a id="source.judgment"></a>

### Belief（研究判断）

范围　文献与证据

别名　判断、Belief、研究判断

速查　研究者针对具体命题给出的判断及理由。保留评者、依据、适用范围与后续修订。

#### 实例

当新版本推翻旧译名对应关系时，保留旧判断和替代原因，防止他人重复做同一轮核查。

#### 依据

[ADR-0007](../adr/0007-historical-source-model.md) · [旧表 62](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L62)

<a id="source.legacy-score"></a>

### 原版评分

范围　文献与证据

别名　—

速查　原版依据路线类别与若干数组长度生成的星级。它衡量的输入与学术可信度不同。

#### 实例

复制同一链接可能改变数组长度，却没增加独立证据。星级用于原版迁移核对。

#### 依据

[ADR-0007](../adr/0007-historical-source-model.md) · [规格 legacy-rating](../specs/legacy-rating.md) · [旧表 63](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L63)

<a id="source.completeness"></a>

### 资料完整性

范围　文献与证据

别名　—

速查　按字段分别核对资料是否存在、可读、已关联及已复核。完整性和可信度分开评估。

#### 实例

书目齐全的记录也可能误译地名。给出具体缺项比一个综合百分数更方便返工。

#### 依据

[ADR-0007](../adr/0007-historical-source-model.md) · [规格 legacy-rating](../specs/legacy-rating.md) · [旧表 64](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L64)

<a id="source.appraisal"></a>

### 学术评价

范围　文献与证据

别名　—

速查　对特定对象的学术判断，须交待作者、资料、理由及修订范围。未评价时保留未知。

#### 实例

一张图可以适合研究交通网络，同时缺少核定地理坐标的精度。评价应说明用途。

#### 依据

[ADR-0007](../adr/0007-historical-source-model.md) · [规格 legacy-rating](../specs/legacy-rating.md) · [旧表 65](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L65)

<a id="source.criticism"></a>

### Source Criticism（史料批判）

范围　文献与证据

别名　Source Criticism、史料批判

速查　审查材料由谁、在何时、以何种目的形成，经过哪些转述、节录或修订。

#### 实例

研究使团见闻时，先分清作者亲历、采访转述和后来的编者补注，再决定一段文字能证明什么。

#### 依据

[ADR-0007](../adr/0007-historical-source-model.md) · [旧表 66](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L66)

<a id="source.corroboration"></a>

### Corroboration（史料互证）

范围　文献与证据

别名　互证、Corroboration、史料互证

速查　将多种材料拆到同一命题，核对原始出处、成文时间和相互依赖，再比较相合与冲突处。

#### 实例

两本书都引同一份电报，只能确认这份电报流传到两处。若要核实抵达时间，需再查独立日记或沿途记录。

#### 依据

[ADR-0007](../adr/0007-historical-source-model.md) · [旧表 67](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L67)

<a id="source.locator"></a>

### Locator（引文位置）

范围　文献与证据

别名　Locator、引文位置

速查　具体引用在某一版本里的页、卷、章、段或档案位置。论文整段页码与本次所引位置须分开。

#### 实例

更换译本后先按引文内容重新查页，不能沿用原版页码。修订应保留原引用位置。

#### 依据

[ADR-0007](../adr/0007-historical-source-model.md) · [旧表 68](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L68)

<a id="source.csl"></a>

### CSL（Citation Style Language，引用样式语言）

范围　文献与证据

别名　CSL、Citation Style Language、引用样式语言

速查　以样式规则生成引文和参考文献显示。格式转换不负责核实作者、版次和出处。

#### 实例

标题缺失时，先回到来源补核字段，再处理展示格式。把占位文字写入书名会影响检索。

#### 依据

[ADR-0007](../adr/0007-historical-source-model.md) · [旧表 69](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L69)

<a id="source.iiif"></a>

### IIIF（International Image Interoperability Framework，国际图像互操作框架）

范围　文献与证据

别名　IIIF、International Image Interoperability Framework、国际图像互操作框架

速查　数字影像与展示服务的互操作框架。项目把它作为定位数字资料的参考。

#### 实例

定位手稿细节时，记录影像身份、页与局部区域，核查服务可用性。截图单独留存无法说明原页位置。

#### 依据

[ADR-0007](../adr/0007-historical-source-model.md) · [旧表 70](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L70)

<a id="source.access"></a>

### Access Rights / License（访问权限 / 使用许可）

范围　文献与证据

别名　Access Rights、License、访问权限、使用许可

速查　读取一件材料的权限与复制、再发布的使用条件分开管理。

#### 实例

团队可查原图也要另核公开范围。条件不明时仅在内部保留核查线索。

#### 依据

[ADR-0007](../adr/0007-historical-source-model.md) · [旧表 71](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L71)

<a id="source.language-coverage"></a>

### 本语覆盖与本语缺项

范围　文献与证据

别名　—

速查　本语覆盖要在指定快照中分层核对父路线、途经点组和组内记录。某一层齐全不能证明下一层齐全。

#### 实例

英文版查到路线却没看到某个驿站，先定位英文父路线，再查对应点组和逐条原文。分别记录组缺失、组为空或其中一条待核。

#### 依据

[规格 source-correspondence](../specs/source-correspondence.md) · [旧表 114](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L114)

<a id="source.fallback"></a>

### 回退显示（回落显示）

范围　文献与证据

别名　回落显示、回退显示

速查　本语缺项或对应待核时可标明原因并展示原文。回退内容不计入本语原始记录，也不能证明翻译对应。

#### 实例

切到俄语后若页面仍显示中文地名，检查来源语言和回退说明。统计俄语覆盖率时只数俄语原始资料，另列实际回退展示的条目。

#### 依据

[规格 source-correspondence](../specs/source-correspondence.md) · [旧表 115](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L115)

<a id="source.no-candidate"></a>

### 无候选

范围　文献与证据

别名　—

速查　无候选须说明是本语路线内无同坐标折点，还是跨语规则未筛出匹配记录。父路线不明时无法核对折点。

#### 实例

两条父路线共用旧标识时，先登记解析歧义，不能填零个折点候选。跨语核对也应另记采用的证据范围，查无候选仍可能有译文。

#### 依据

[规格 source-correspondence](../specs/source-correspondence.md) · [旧表 116](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L116)

<a id="source.cross-language"></a>

### 跨语待核

范围　文献与证据

别名　—

速查　跨语待核表示不同语言记录的对应关系尚未确认。即使只找到一个候选，也应保留各自来源和计数。

#### 实例

两种语言的途经点名称相近且位置相同，可再对照父路线、书目与行程上下文。若一条写去程、一条写返程，先分开登记。

#### 依据

[规格 source-correspondence](../specs/source-correspondence.md) · [旧表 117](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L117)

<a id="source.entry"></a>

### 来源记录

范围　文献与证据

别名　—

速查　来源记录用快照、语言、原表和序位定位一份原始记载。途经点还需父路线键，多份记载可对应同一历史对象。

#### 实例

核对两条路线的第一个途经点时，同时保留各自的父路线键与路线内序号。若在另一语种也找到同名点，先保留其独立出处，再判断能否配对。

#### 依据

[规格 import-accounting](../specs/import-accounting.md) · [规格 tabular-import](../specs/tabular-import.md) · [旧表 355](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L355)

<a id="source.missing"></a>

### 本次未提供

范围　文献与证据

别名　—

速查　本次未提供表示当前输入未携带某项内容，应与明确传入空值、空集合和沿用旧资料分开，不能推断删除意图。

#### 实例

重传一张只含路线名称和年份的表。先标记未提供途经点，再对照另一份明确给出空列表的输入，核对两者是否被错误合并为清空旧路线节点。

#### 依据

[规格 import-accounting](../specs/import-accounting.md) · [规格 tabular-import](../specs/tabular-import.md) · [旧表 356](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L356)

<a id="source.unmapped"></a>

### 未归类工作表

范围　文献与证据

别名　—

速查　未归类工作表已被读取，但当前规则未识别它承载的资料类型。即使部分列名匹配，行内容也可能没有成为可查对象。

#### 实例

上传人物和地点两张表，分别检查读到的行数、已识别类型和可检索对象。若地点表只显示列名却搜不到地名，应追查映射，不能因无报错判定成功。

#### 依据

[规格 import-accounting](../specs/import-accounting.md) · [规格 tabular-import](../specs/tabular-import.md) · [旧表 357](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L357)

<a id="source.position"></a>

### 原位置与本次位置

范围　文献与证据

别名　—

速查　原位置标明原件版本、工作表与行列号，本次位置记录重传或导出后的坐标。位置会变动，不能单靠行号认定身份。

#### 实例

把第七行的商路按年份重排到第二行后重传。查回原件时仍应定位第七行，核对本轮错误提示则看第二行，同时检查占用原行号的新记录未被误配。

#### 依据

[规格 import-accounting](../specs/import-accounting.md) · [规格 tabular-import](../specs/tabular-import.md) · [旧表 358](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L358)

<a id="source.destination"></a>

### 来源行去向

范围　文献与证据

别名　—

速查　来源行去向说明每一输入行生成或依附哪些对象，或为何待映射、受阻。行与对象允许多对多，外部补入和默认值另计。

#### 实例

一行并列两个人物，另一行补充其中一人的别名。逐行列出对象和依附关系，再单列自动补入的值。输入行数与人物数相等也不能证明没有漏行。

#### 依据

[规格 import-accounting](../specs/import-accounting.md) · [规格 tabular-import](../specs/tabular-import.md) · [旧表 359](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L359)

<a id="source.extra-column"></a>

### 附加列

范围　文献与证据

别名　—

速查　附加列是本次表格中尚未直接映射到核心字段的列。按来源保存表头与原值，同名列在不同表里可有不同含义。

#### 实例

人物表的“备注”保存传记异说，地点表的“备注”可能含私人核查意见。分别核对原表、列号、值及处理选择，不能按表头合并公开。

#### 依据

[规格 import-accounting](../specs/import-accounting.md) · [规格 tabular-import](../specs/tabular-import.md) · [旧表 360](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L360)

<a id="source.candidate"></a>

### 公开候选

范围　文献与证据

别名　—

速查　公开候选表示内容获准进入发布检查。许可、项目权限及负责人发布仍须分别核实，候选状态本身不开放读者访问。

#### 实例

一条书目可公开，附带的扫描件未必取得许可。按暂缓的发布方案分别核对书目、附件和预览图，防止把书目的候选资格传给受限副本。

#### 依据

[规格 import-accounting](../specs/import-accounting.md) · [规格 tabular-import](../specs/tabular-import.md) · [旧表 361](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L361)

<a id="source.field-id"></a>

### 稳定字段标识

范围　文献与证据

别名　—

速查　稳定字段标识在同一项目和资料类型内持续标识字段。表头、物理列号和公开资格各自变化，不宜充当字段身份。

#### 实例

把地点表的“旧称”改名为“历史地名”并移动列序。先按稳定标识核对是否仍为同一字段，再查本轮处理选择，不能沿用另一项目同名列的公开资格。

#### 依据

[规格 import-accounting](../specs/import-accounting.md) · [规格 tabular-import](../specs/tabular-import.md) · [旧表 362](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L362)

<a id="source.mapping"></a>

### 映射版本

范围　文献与证据

别名　—

速查　映射版本标明某一来源列在特定修订中对应哪个目标字段。改绑或发生冲突后，先前基于旧关系的选择须重新核对。

#### 实例

原把“年份”列对应到出发年，后确认它记录的是到达年。重开改绑前的导入预览并核对版本，若仍按原选择写入出发年，就发生了旧映射误用。

#### 依据

[规格 import-accounting](../specs/import-accounting.md) · [规格 tabular-import](../specs/tabular-import.md) · [旧表 363](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L363)

<a id="source.access-version"></a>

### 授权版本

范围　文献与证据

别名　—

速查　授权版本标识当前字段公开资格的决定，可识别撤权前留下的待处理选择。执行者是否有项目权限还要另查。

#### 实例

在预览中选定可公开的译注，提交前撤销这一资格。重用旧预览时应识别决定已变，再单独核对成员权限。即使提交人仍有编辑权，也不能恢复旧资格。

#### 依据

[规格 import-accounting](../specs/import-accounting.md) · [规格 tabular-import](../specs/tabular-import.md) · [旧表 364](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L364)
