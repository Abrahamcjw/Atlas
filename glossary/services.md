# 数据服务与隔离

[检索与维护](../glossary.md) · 用“依据”核对原文与当前实现。例子用于解释概念，验收结论另查[分版本记录](../specs/acceptance-checklist.md)。

<a id="svc.tanstack-query"></a>

### TanStack Query

范围　数据服务与隔离

别名　React Query

速查　项目已选定的异步数据读取与缓存管理库，可按查询标识复用结果，管理加载、刷新和失败状态。

#### 实例

主仓录入快照仍由 `fetch` 读取，主仓和珠峰案例均未直接声明该库。隔离测试用内存模拟请求顺序，尚未验证该库的真实缓存与重试行为。

#### 依据

[规格 query-isolation](../specs/query-isolation.md) · [旧表 238](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L238)

<a id="svc.fetching"></a>

### Data Fetching（数据读取）

范围　数据服务与隔离

别名　Data Fetching、数据读取

速查　按指定项目、资源与条件从数据源取得内容。读取成功、数据有效和界面显示正确分别核对。

#### 实例

主仓工作台通过 `fetchAuthoringSnapshot` 请求项目快照。新建地点的写入请求只返回单条地点，随后读取快照才取得整套录入资料。

#### 依据

[规格 query-isolation](../specs/query-isolation.md) · [旧表 239](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L239)

<a id="svc.query-cache"></a>

### Query Cache（查询缓存）

范围　数据服务与隔离

别名　Query Cache、查询缓存

速查　暂存一次查询的结果，供读取范围与条件相符的调用者复用。清除缓存后，仍需能从资料源重新取得指定版本。

#### 实例

在隔离试验的设计中，地图和列表可以共用 1828 年的贸易路线结果。把筛选改为 1829 年时，先前的孟买至布什尔航线不能再计入当前结果。

#### 依据

[规格 query-isolation](../specs/query-isolation.md) · [旧表 240](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L240)

<a id="svc.query-scope"></a>

### 查询作用域

范围　数据服务与隔离

别名　—

速查　限定读取结果可用范围的全部条件，包括项目、账号、会话、权限、资源、语言和筛选。草稿指定修订，发布版指定版本与清单。

#### 实例

同一账号查看甲、乙两个项目的 1871 年事件，模拟资料分别有三条和两条。即使巴黎公社在两处的原序位相同，也不能共用两份列表的计数。

#### 依据

[规格 session-recheck](../specs/session-recheck.md) · [旧表 241](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L241)

<a id="svc.query-key"></a>

### Query Key（查询标识）

范围　数据服务与隔离

别名　Query Key、查询标识

速查　用来区分缓存条目的标识，须包含影响返回内容的条件及读取范围。键相同仍要检查当前权限和请求是否有效。

#### 实例

独立测试把年份放进贸易路线的查询键。若先读整包再在本机筛选，年份可只进入派生结果的键，整包仍须严格区分项目、权限和版本。

#### 依据

[规格 query-isolation](../specs/query-isolation.md) · [旧表 242](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L242)

<a id="svc.access-revision"></a>

### 读取权限修订

范围　数据服务与隔离

别名　—

速查　在隔离试验中，模拟授权服务用这个编号区分某账号与会话对特定资源的不同许可阶段。它与字段公开资格的授权版本、资料修订各自独立。

#### 实例

模拟先撤销再恢复文化路线草稿的查阅权，并让两次通知都丢失。复查时虽已获准，修订却已变化，旧缓存和在途请求都应作废。

#### 依据

[规格 query-isolation](../specs/query-isolation.md) · [旧表 243](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L243)

<a id="svc.idle"></a>

### 静止页面

范围　数据服务与隔离

别名　—

速查　持续显示在前台、没有新操作也没有发起新读取的页面。此时漏收权限通知，旧内容可能留到下一次独立复查。

#### 实例

模拟中，未收到撤权通知的会话仍显示三条 1871 年事件。开始独立复查后先停显，拒绝时继续清空。画面清空不代表该年没有事件。

#### 依据

[规格 session-recheck](../specs/session-recheck.md) · [旧表 244](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L244)

<a id="svc.late-response"></a>

### 迟到响应

范围　数据服务与隔离

别名　—

速查　旧请求在切换读取范围或发起更新请求之后才返回。过时的成功数据与错误都应忽略，切回原范围也不能让旧请求重新生效。

#### 实例

隔离测试先发出多次同键刷新，让最新请求先成功，再送回旧数据和旧的 403 错误。检查最新内容仍在，错误提示也没有被旧请求改写。

#### 依据

[规格 query-isolation](../specs/query-isolation.md) · [旧表 245](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L245)

<a id="svc.invalidate"></a>

### Cache Invalidation（缓存失效）

范围　数据服务与隔离

别名　Cache Invalidation、缓存失效

速查　让已缓存的结果进入待复核或重读状态。撤权或切换范围时须立即停用旧内容，连同计数、片段等派生结果一起清理。

#### 实例

模拟锁定发布版后，分别让请求返回 404、410 或不匹配的清单。检查缓存是否清空、失败原因是否保留，不能自动拼入另一版数据。

#### 依据

[规格 query-isolation](../specs/query-isolation.md) · [旧表 246](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L246)

<a id="svc.client-state"></a>

### Client State（客户端状态）

范围　数据服务与隔离

别名　Client State、客户端状态

速查　由当前界面或研究会话掌握的状态，如正在输入的文字、选中的对象和年份区间。是否保存到下次打开需要单独约定。

#### 实例

主仓工作台切换页签时能保留未提交的路线名和书目草稿。要验证持久化，须先保存再刷新，查看是否能从新的项目快照读回。

#### 依据

[规格 query-isolation](../specs/query-isolation.md) · [旧表 247](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L247)

<a id="svc.server-state"></a>

### Server State（服务端数据状态）

范围　数据服务与隔离

别名　Server State、服务端数据状态

速查　以外部数据源为准的资料，以及客户端对这份资料的加载、错误和刷新状态。数据源也可以是静态文件。

#### 实例

主仓浏览器测试让新建地点成功，随后让快照请求返回 503。界面应提示地点已保存、列表刷新失败，恢复读取后可查回该地点。

#### 依据

[规格 query-isolation](../specs/query-isolation.md) · [旧表 248](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L248)

<a id="svc.snapshot"></a>

### Public Release Snapshot（公开版本快照）

范围　数据服务与隔离 · 方案暂停

别名　Public Release Snapshot、公开版本快照

速查　公开版本快照是按字段和关联白名单从私有研究资料生成的静态分包。该发布方案已暂停。

#### 实例

用带私人批注的商路作样本。解开候选包，逐一查记录、搜索索引和人物关联。只在网页上隐藏批注，下载文件仍能读到，就没有实现隔离。

#### 依据

[ADR-0013](../adr/0013-data-storage-and-release-isolation.md) · [旧表 285](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L285)

<a id="svc.manifest"></a>

### Manifest（发布清单）

范围　数据服务与隔离 · 方案暂停

别名　Manifest、发布清单

速查　发布清单列出同一公开版本的分包路径与内容校验值，可查缺件和混版。当前公开许可须另核。

#### 实例

以一份清单逐包比对文件和校验值。换入内容不同的旧图层包，检查能否发现错配。再查撤回记录，字节未变的图片也可能已失去公开许可。

#### 依据

[ADR-0013](../adr/0013-data-storage-and-release-isolation.md) · [旧表 286](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L286)

<a id="svc.tombstone"></a>

### Revocation List / Tombstone（永久撤回清单）

范围　数据服务与隔离 · 方案暂停

别名　Revocation List、Tombstone、永久撤回清单

速查　永久撤回清单在私有研究侧独立保存禁止再公开的条目，回退旧版时仍要执行。相关发布流程暂缓。

#### 实例

一张历史地图撤销公开许可后，试选仍含原图的旧版。核对原图、缩略图和下载关联，若回退同时恢复旧清单，这次撤回就会失效。

#### 依据

[ADR-0013](../adr/0013-data-storage-and-release-isolation.md) · [旧表 287](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L287)

<a id="svc.rollback"></a>

### Forward Rollback（前向重建回退）

范围　数据服务与隔离 · 方案暂停

别名　Forward Rollback、前向重建回退

速查　前向重建回退以旧修订为基础，排除已撤回内容、重查关联并生成新版本，适用于不能直接恢复的旧快照。

#### 实例

在暂缓的发布方案中，旧版含禁用图件时先剔除副本，复查剩余书目许可与失效引用。新候选经作者确认后，仅项目负责人可发布。

#### 依据

[ADR-0013](../adr/0013-data-storage-and-release-isolation.md) · [旧表 288](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L288)

<a id="svc.publish"></a>

### Two-Phase Publish（两阶段发布）

范围　数据服务与隔离 · 方案暂停

别名　Two-Phase Publish、两阶段发布

速查　两阶段发布先上传并核验带版本号与内容哈希的全部分包，最后一次性切换入口。该流程暂缓。

#### 实例

模拟上传路线包后中断，地点包尚未就绪。此时从入口打开地图仍应读到完整旧版。补齐并核验全部新包后再切换，检查有无跨版引用。

#### 依据

[ADR-0013](../adr/0013-data-storage-and-release-isolation.md) · [旧表 289](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L289)

<a id="svc.pinning"></a>

### Session Release Pinning（单会话版本锁定）

范围　数据服务与隔离 · 方案暂停

别名　Session Release Pinning、单会话版本锁定

速查　单会话版本锁定要求按入口解析出的同一发布版本与清单取包，缓存键也区分版本，防止新旧数据混用。

#### 实例

按暂缓方案试验，在读者打开旧版路线后切换发布入口，再展开地点详情。核对请求和缓存中的版本号，不能用新版地名解释旧版路线。

#### 依据

[ADR-0013](../adr/0013-data-storage-and-release-isolation.md) · [旧表 290](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L290)

<a id="svc.platform"></a>

### 多学者研究平台

范围　数据服务与隔离 · 方案暂停

别名　—

速查　多学者研究平台让不同学者在线共用研究工具，各自维护课题资料与配置。多人协作方案现已暂停。

#### 实例

设两个课题分别按王朝和十年段划分时间。切换课题后核对分期、分类与署名是否同步切换，尤其检查大博弈六段分期有没有被带入另一个项目。

#### 依据

[ADR-0019](../adr/0019-scholar-platform.md) · [权限 ADR-0024](../adr/0024-account-and-project-permissions.md) · [旧表 298](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L298)

<a id="svc.project"></a>

### 研究项目

范围　数据服务与隔离 · 方案暂停

别名　—

速查　研究项目把同一课题的资料、专题配置和研究版本组织在一起。大博弈六段分期只在本项目内适用。

#### 实例

核对一条商路时，先确定项目与资料版本，再解释分期编号。另一课题即便也用 P1，起止年份仍须从该课题配置读取。

#### 依据

[ADR-0019](../adr/0019-scholar-platform.md) · [权限 ADR-0024](../adr/0024-account-and-project-permissions.md) · [旧表 299](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L299)

<a id="svc.login"></a>

### 多用户登录

范围　数据服务与隔离 · 方案暂停

别名　—

速查　多用户登录用个人账号识别学者身份。暂缓的账号方案将注册资格、项目成员身份与编辑权分开判断。

#### 实例

同一学者在甲项目可编辑，在乙项目只读。登录后切换项目，分别尝试改一条草稿和提交一张表，核对两项操作是否都按目标项目授权。

#### 依据

[ADR-0019](../adr/0019-scholar-platform.md) · [权限 ADR-0024](../adr/0024-account-and-project-permissions.md) · [旧表 300](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L300)

<a id="svc.admin"></a>

### 平台管理员

范围　数据服务与隔离 · 方案暂停

别名　—

速查　平台管理员在暂缓方案中负责邀请注册。唯一负责人失联或账号停用时，可例外指定新的项目负责人。

#### 实例

遇到成员无法发布时，先查项目是否仍有有效负责人。普通成员缺少发布权应由负责人处理，不能直接按唯一负责人失联的情形接管。

#### 依据

[ADR-0019](../adr/0019-scholar-platform.md) · [权限 ADR-0024](../adr/0024-account-and-project-permissions.md) · [旧表 301](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L301)

<a id="svc.owner"></a>

### 项目负责人

范围　数据服务与隔离 · 方案暂停

别名　—

速查　项目负责人管理本项目成员、权限、公开范围及研究版本发布与回退。暂缓方案要求始终至少有一名有效负责人。

#### 实例

模拟唯一负责人移交项目。先确认接任人已取得有效负责人身份，再撤销原有资格。核对中间步骤，不能留下无人能处理撤回的空档。

#### 依据

[ADR-0019](../adr/0019-scholar-platform.md) · [权限 ADR-0024](../adr/0024-account-and-project-permissions.md) · [旧表 302](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L302)

<a id="svc.drafts"></a>

### 草稿查阅权

范围　数据服务与隔离 · 方案暂停

别名　—

速查　草稿查阅权覆盖本项目全部未发布草稿。暂缓方案中负责人和编辑成员具备此权，只读成员须逐人获授。

#### 实例

给一名只读成员开通草稿查阅权。用他和另一位未获授权的只读成员对照查找未发布路线，前者应可查看但仍不能修改，后者不应看到草稿。

#### 依据

[ADR-0019](../adr/0019-scholar-platform.md) · [权限 ADR-0024](../adr/0024-account-and-project-permissions.md) · [旧表 303](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L303)

<a id="svc.visibility"></a>

### 项目公开级别

范围　数据服务与隔离 · 方案暂停

别名　—

速查　项目公开级别决定谁能查阅已发布版本。暂缓方案提供公开与仅成员可见两级，新项目默认仅成员登录后可见。

#### 实例

先用访客和成员分别打开同一条已发布行程。改为仅成员可见后，重试旧链接和附件地址。若访客仍能下载，单改首页入口不足以限制访问。

#### 依据

[ADR-0019](../adr/0019-scholar-platform.md) · [权限 ADR-0024](../adr/0024-account-and-project-permissions.md) · [旧表 304](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L304)

<a id="svc.registration"></a>

### 邀请注册

范围　数据服务与隔离 · 方案暂停

别名　—

速查　邀请注册是管理员向学者开放创建个人账号的步骤。按暂缓方案，学者自行设置凭据，注册后尚无项目成员资格。

#### 实例

模拟学者收到注册链接并完成注册，但尚未加入任何课题。用新账号打开仅成员可见的研究版本，检查能否把登录成功与获准查阅区分开。

#### 依据

[ADR-0019](../adr/0019-scholar-platform.md) · [权限 ADR-0024](../adr/0024-account-and-project-permissions.md) · [旧表 305](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L305)

<a id="svc.invitation"></a>

### 项目邀请

范围　数据服务与隔离 · 方案暂停

别名　—

速查　项目邀请由项目负责人发给已注册学者。按暂缓方案，接受邀请后才加入指定项目，编辑权需另授。

#### 实例

对照邀请发出和接受后的两次访问。先查仅成员可见的地图，再尝试上传表格。接受邀请可改变查阅结果，不能直接打开批量写入权限。

#### 依据

[ADR-0019](../adr/0019-scholar-platform.md) · [权限 ADR-0024](../adr/0024-account-and-project-permissions.md) · [旧表 306](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L306)

<a id="svc.reader"></a>

### 只读成员

范围　数据服务与隔离 · 方案暂停

别名　—

速查　只读成员可查阅项目内获准访问的内容，不能新增、改写草稿或导入表格。授予草稿查阅权也不改变此边界。

#### 实例

按暂缓的权限方案，让能看草稿的只读成员提交单条纠错和批量表格。分别核对写入结果与草稿版本，防止只禁用表单却放行导入。

#### 依据

[ADR-0019](../adr/0019-scholar-platform.md) · [权限 ADR-0024](../adr/0024-account-and-project-permissions.md) · [旧表 307](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L307)

<a id="svc.editor"></a>

### 编辑成员

范围　数据服务与隔离 · 方案暂停

别名　—

速查　编辑成员由负责人按项目逐人授权，可新增资料、修改草稿和批量导入表格。发布与回退仍归负责人。

#### 实例

在暂缓方案的权限对照中，编辑成员导入一批译名后应能查看新草稿。换到读者端核对已发布版本，不能因编辑保存而看到尚未发布的改动。

#### 依据

[ADR-0019](../adr/0019-scholar-platform.md) · [权限 ADR-0024](../adr/0024-account-and-project-permissions.md) · [旧表 308](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L308)

<a id="svc.public-view"></a>

### 研究前台

范围　数据服务与隔离 · 方案暂停

别名　—

速查　研究前台面向已发布研究内容，读者可借地图、时间轴、人物关系、文献与检索查阅获准资料。前后台分设暂缓。

#### 实例

以同一路线的旧版和修订草稿作对照。从前台地图、搜索摘要和文献反向链接分别打开路线，三个入口都应指向读者获准阅读的版本。

#### 依据

[ADR-0019](../adr/0019-scholar-platform.md) · [权限 ADR-0024](../adr/0024-account-and-project-permissions.md) · [旧表 309](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L309)

<a id="svc.author-view"></a>

### 作者后台

范围　数据服务与隔离 · 方案暂停

别名　—

速查　作者后台是维护研究资料的工作界面。暂缓方案让它与研究前台共用账号、分设入口，操作能力按项目权限确定。

#### 实例

用同一账号先读已发布路线，再进维护入口校订地名。分别核对后台预览和前台详情，确认能区分作者当前草稿与读者正在查阅的版本。

#### 依据

[ADR-0019](../adr/0019-scholar-platform.md) · [权限 ADR-0024](../adr/0024-account-and-project-permissions.md) · [旧表 310](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L310)

<a id="svc.deployment"></a>

### 统一部署

范围　数据服务与隔离 · 方案暂停

别名　—

速查　统一部署指研究前台与作者后台一起更新到同一应用版本。该方案已暂停，软件升级与研究内容发布分开。

#### 实例

假设本次只修复地图缩放。对照升级前后的前后台应用版本，再核对公开研究版本号与一条未发布译注，应用升级不得把草稿带给读者。

#### 依据

[ADR-0019](../adr/0019-scholar-platform.md) · [权限 ADR-0024](../adr/0024-account-and-project-permissions.md) · [旧表 311](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L311)

<a id="svc.maintenance"></a>

### 在线维护

范围　数据服务与隔离 · 方案暂停

别名　—

速查　在线维护让作者用网页表单逐条编辑或用表格批量录入。暂缓的协作方案把草稿保存与正式发布分成两步。

#### 实例

选一条缺译名的路线，用表单补录，再用表格更新另一条。核对两处草稿的来源和修订记录，并确认读者仍在使用上次发布的研究版本。

#### 依据

[ADR-0019](../adr/0019-scholar-platform.md) · [权限 ADR-0024](../adr/0024-account-and-project-permissions.md) · [旧表 312](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L312)
