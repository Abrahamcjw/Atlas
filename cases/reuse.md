# 按功能查已有实现和实测

在 Atlas 根目录执行 `node scripts/reuse.mjs find "调宽文字栏还要读到原句"`。用自己的说法替换引号内的文字。多项需求按操作分开查。`node scripts/reuse.mjs list` 列出全部功能。查人物、地点、图幅和研究资料用[研究成果索引](README.md#按研究问题查找)。

“代码”列出接口相符时可直接取用的片段。“做法”说明哪些步骤可借鉴。首个链接后的 12 位摘要只用于核对该片段。“实测”只指记录中的操作和版本。新案按“复查”核对差异，单独测试。案外链接按[案例目录](README.md)定位。缺文件或片段已变时，按说明查原记录，暂不直接取用。

## 阅读与行程

### 调整分栏后保留原句

- 检索　分栏、分隔条、分割线、拖宽、调宽、栏宽、侧栏、文字栏、折叠、收起面板、阅读位置、原句跳走、原处、拖动边框、拖拽调整、左右窗口、调整宽度、改变宽度、折起来、左右两栏、分屏、调节大小、splitter、左右栏、调整栏宽、阅读栏、文字区宽度、缩放文字区、面板大小
- 代码　[楼兰 splitter 和 bind](../../great-game-demo/loulan/resize.js#L3-L61) `2b05b51c6928`。拖动前用 locate 记下原文位置。松手后用 restore 恢复，取消拖动时还原宽度。需提供面板状态、布局和改宽回调。另见[重排时的滚动处理](../../great-game-demo/loulan/resize.js#L116-L143)和[斯坦因的接入](../../great-game-cases/stein-1906/site/reader/resize.mjs#L2-L62)。
- 实测　楼兰未提交。[桌面自测](../../great-game-demo/engineering/retrospective.md#L121-L122)检查手柄尺寸、点击和折叠。[用例](../../great-game-cases/hedin7/tests/integrated.js#L34-L48)在窄屏检查手柄隐藏。[片段试验](../specs/acceptance-checklist.md#L181)复测拖动、按键与展开后的原词位置。
- 复查　按本案布局核对拖动、方向键、取消和重排后的原句。区分重排引发的滚动和主动换段。旧案桌面自测未确认新案的手机手势。

### 拖动行程滑块预览和跳转

- 检索　时间轴、行程条、行程滑块、进度条、拖动进度、拖日期、滑动预览、拖到某天、按步骤、行程进度、阅读进度、滑块、timeline、拖时间轴地图跳切、地图频繁跳转、地名换位、保留地图参照、显示所有站点
- 代码　[楼兰滑块事件](../../great-game-demo/loulan/timeline.js#L106-L132) `804a29c5af38`。沿轨道宽度把指针位置换成步骤序号。限制在首尾之间，拖动时捕获指针。需有可见轨道、非空步骤、预览和选择回调。[斯坦因接入](../../great-game-cases/stein-1906/site/reader/journey.mjs#L53-L79)。[斯坦因地图跟随](../../great-game-cases/stein-1906/site/follow.mjs)在拖到视野外时连续拉远一次。先排布常驻地名，再显示行程高亮。
- 实测　楼兰未提交。[联读记录](../../great-game-demo/engineering/retrospective.md#L94-L95)涵盖中英文各 55 处点选和英文滚动。[桌面用例](../../great-game-cases/hedin7/tests/integrated.js#L49-L51)另查滑块跳转。[片段试验](../specs/acceptance-checklist.md#L182)复测拖过轨道末端及松手后按键。斯坦因地图跟随版本 `e0477ae81d9d` 的[本机复测](../../great-game-cases/stein-1906/specs/acceptance-checklist.md#L67-L73)包含全程、放大后往返、松手与取消拖动。
- 复查　测试首尾、单步、无步骤、键盘和拖出轨道。按原文前进与按日期筛选是两项操作。日期筛选另查“用两条线选日期区间”。地图另查放大、反向和取消时的视角及地名字位。

### 用两条线选日期区间

- 检索　时间轴、双线、两条线、两条竖线、两根线、起止日、拉一段时间、日期区间、日期范围、时间段、时间窗、区间筛选、选几天、全程、只看几天、日期筛选、某几天、哪几天、连续几天、开始日期、结束日期、上排圆点误触、拖蓝条、平移选区、全程路线灰色
- 做法　[斯坦因时间轴](../../great-game-cases/stein-1906/site/timeline.mjs)把地图选区与日期跟读放在各自的轨道，按同一日期刻度对齐。选区两端都计入。拖中间同时挪动两端，保留天数和正文位置。[日期查询](../../great-game-cases/stein-1906/site/reader.mjs#L208-L219)分列当日步骤、可能在当日的步骤和同日记载。
- 实测　斯坦因查询模块 `66ba8bf15813` 的[案内记录 Q04、Q06](../../great-game-cases/stein-1906/specs/acceptance-checklist.md#L20-L28)覆盖 36 天按日查询。斯坦因时间轴版本 `6257d1a8c46d` 的[试读和复查](../../great-game-cases/stein-1906/specs/acceptance-checklist.md#L85-L109)涵盖桌面鼠标、模拟触屏、五天整段平移、取消恢复、圆点拖读与选区内的图例。[珠峰时间窗](../../great-game-cases/everest-1960-north/specs/acceptance-checklist.md#L34)在 `28f9e10e22` 测过按人切换、空日和选区恢复。
- 复查　核对圆点靠近竖线时的点击与拖动，以及选区和跟读位置的显示。按本案检查两端围住同一天、恢复全程、未定日期、分段日期和翻页后的选区。原图上无日期的线不按长度推算日期。

### 在一条时间轴上跟读和筛地图

- 检索　单时间轴、单轨、一条时间线、同一条时间轴、圆手柄、长手柄、蓝色区间、三手柄、跟读和选区、连续拖动时间轴、地图同步停住、慢拖反向、平移起停、蓝线接着走
- 做法　[单时间轴](../../great-game-cases/stein-1906/site/timeline.mjs#L33)让日期跟读和地图选区共用刻度。长手柄控制跟读。两个圆手柄选择起止日，蓝条整体平移。保留选区内的天数和正文读位。[地图联动](../../great-game-cases/stein-1906/site/reader/map-follow.mjs#L24)按当前手柄位置同时更新地图和蓝线。目标在画面中央时保持视角。放大后按需平移，保留缩放级数。手柄停住时地图和蓝线随之停住。松手切换正文和原页。
- 实测　斯坦因提交 `75e4070`。案内[Q08 验收表](../../great-game-cases/stein-1906/specs/acceptance-checklist.md)的「单时间轴设为默认入口」和「地图与正在拖动的时间轴同步」记录默认入口、选同一天、选区平移、日期待核和 14 级连续拖动。另见[平移逻辑测试](../../great-game-cases/stein-1906/tests/calendar.test.mjs)与[桌面浏览器测试](../../great-game-cases/stein-1906/tests/desk.mjs)。
- 复查　未测实体手机。接入其他案例时核对日期表、已绘路线和地图平移接口。按新案复查手柄相邻、日期待核、反向拖动和暂停。

### 正文滚动时让地图和资料跟随行动

- 检索　地图联读、滚动正文、滚动跟随、跟着读、跟着走、地图跟随、地图跟着、跟读、读到哪、读到哪儿、自动定位、书页联动、滚到、同一地点、资料栏、地图联动、文图联动、翻页定位、翻页时地图、自动跟随、自动换地点、往下读、往下翻、地图自动移动、换资料、同地点、边读边看地图、图文联动、书页和地图、地图和书页、原文联动、地图同步、边看地图、读到哪里、跟到哪里、定位到地图
- 做法　[楼兰滚动定位](../../great-game-demo/loulan/study.js#L435-L456)按原文片段切换步骤。[资料选页](../../great-game-demo/loulan/study.js#L388-L395)按发现切换。同地发生多件事时可只换资料。跨日的同一段按短语分开。
- 实测　楼兰未提交。[旧营短段](../../great-game-demo/engineering/retrospective.md#L84-L86)在 1440 × 880 窗口以 214 像素步长复测。[资料栏](../../great-game-demo/engineering/retrospective.md#L102-L103)检查 55 步各 10 种尺寸。
- 复查　逐段核对快速跳读、同地换页和跨日短语。用本案事件与片段关联，旧案数组次序、页码和营地编号只在原书内有效。

### 页码分隔线滚到扫描图上沿时切页

- 检索　原书对照、正文分隔线、扫描图上沿、图版分隔线、联动切页、切换位置、页码对齐、滚动切页、扫描页跟随
- 做法　[斯坦因正文滚动](../../great-game-cases/stein-1906/site/reading.mjs)用页码分隔线的高度选择扫描页。[原书对照](../../great-game-cases/stein-1906/site/reading-room.mjs)读取图像上沿。相邻扫描图高度改变时，连续滚动只沿当前方向换页。
- 实测　斯坦因未提交，正文跟随函数 `182f033fac79`，扫描图上沿函数 `f22125381169`。[案内记录 Q09](../../great-game-cases/stein-1906/specs/acceptance-checklist.md#L29-L35)覆盖两个桌面窗口尺寸、行记图版正反切换和报告滚动切页。
- 复查　另测桌面程序、触屏和拖动或缩放扫描图后的切页。

### 回忆、转述和分队时保留本人位置

- 检索　回忆、转述、分队、往事、折返、回头路、去年、插叙、谁在走、本人位置、原地不动、地图别动、地图不动、地图不挪、本人还在、别人说、停在原地、行动主体、同地多事
- 做法　[斯坦因原文定位](../../great-game-cases/stein-1906/site/reader.mjs#L220-L246)按片段查当前行动。把当事人、提到的地点和被回忆的事件分开。转述时保留上次已知位置。[本页时间标签](../../great-game-cases/stein-1906/site/reader/time-context.mjs)按原文标注区分回忆与其他时间，点开原句时保留跟读位置。对照[楼兰问答](../../great-game-cases/hedin7/HOW.md#L246-L251)。
- 实测　斯坦因查询模块 `66ba8bf15813`。[Q02](../../great-game-cases/stein-1906/specs/acceptance-checklist.md#L23)检查 95 处短语，含回忆、分队和折返。[测试](../../great-game-cases/stein-1906/tests/reader.test.mjs#L40-L76)含倒序回查。时间标签版本 `d668e327b9e9` 的[复查](../../great-game-cases/stein-1906/specs/acceptance-checklist.md#L111-L125)覆盖 1904 年回忆、4 月 24 日行李先行、两处 1897 年记载及第 94 页同年回忆区分与空行收起。
- 复查　按本案原文确认是谁、哪次行动、位置是否已知。未定位的行动与回忆要分别处理。直接跳入段落和从头阅读应取到相同位置。

### 两本书按同一事件互查

- 检索　两本书、两书、两部书、两本游记、两本原书、对读、两书配对、同一事件、同一件事、行记和报告、游记和报告、查原文、原页、扫描页、图版出处、脚注、数字文、联读、对应书页、回查书页、原书页码、事件对照、哪些书页、两书互查
- 做法　[斯坦因查事件](../../great-game-cases/stein-1906/site/reader.mjs#L167-L207)用事件编号关联两书段落，保留书名、扫描页、正文块和片段位置。同一侧可有多段。总事件和子事件分别查。
- 实测　斯坦因查询模块 `66ba8bf15813`。[Q01、Q03](../../great-game-cases/stein-1906/specs/acceptance-checklist.md#L20-L25)检查 1,147 个文本块、34 个片段及贡巴特五项行动。[对应测试](../../great-game-cases/stein-1906/tests/reader.test.mjs#L27-L39)含图版与脚注。
- 复查　测只有一书记载、同址不同年、插图与正文异页。段首相同仍须核对全文。同类实物图与该次发现的实物分开说明。

### 从原页查相关资料并逐步返回

- 检索　相关资料、原文出处、图版、放大原页、扫描图、下拉菜单、本页记载、返回原句、逐级返回、日期出处
- 做法　[原页与图版](../../great-game-cases/stein-1906/site/reader/plate.mjs#L5-L127)按书页和选项数显示入口。单项直接打开，多项在原栏选择。[保存阅读位置](../../great-game-cases/stein-1906/site/reader/return.mjs#L24-L54)保留原句、资料、放大图和地图视角。依赖本页的书目、图号和浏览器历史。
- 实测　斯坦因本机未提交，原页组件 `e9b6fe4ecbb4`。[第 12、16、79 页](../../great-game-cases/stein-1906/specs/acceptance-checklist.md#L43-L49)核对日期出处、原句、同页两图和返回。[浏览器用例](../../great-game-cases/stein-1906/tests/reading.mjs)另查缩放与两书互查。
- 复查　按书区分同号插图。核对单项和多项、正文和脚注、放大页返回、跨页原句。手机实机未测。

### 用旧编号查回原条目和现用编号

- 检索　旧编号、新编号、编号变了、旧码、展示码、换编号、编号改了、重新编号、七位编号、编号对照
- 做法　[斯坦因编号表](../../great-game-cases/stein-1906/site/reader.mjs#L49-L56)用固定编号关联现用和旧展示码。[查询](../../great-game-cases/stein-1906/site/reader.mjs#L82-L96)时去掉连字符。多项同码时提示改查固定编号。保留是否用旧码查到的标记。
- 实测　斯坦因查询模块 `66ba8bf15813`。[Q03](../../great-game-cases/stein-1906/specs/acceptance-checklist.md#L24)记录六类共 6,097 个固定编号、5,787 个现用展示码和已有旧码的回查。[对应测试](../../great-game-cases/stein-1906/tests/reader.test.mjs#L11-L25)也查了缺展示码的条目。
- 复查　新案按自身的编号格式和历史记录另测。检查同码多义、无展示码和换码后旧链接能否指向原条目。

### 逐次查相对时间所指的日期和事件

- 检索　相对时间、相对日期、次日、翌日、隔天、从哪一天算、以哪天为准、时间参照、参照时间、参照日期、起日未明、几天后
- 做法　[斯坦因时间查询](../../great-game-cases/stein-1906/site/reader.mjs#L121-L132)从原句逐次查参照日期和事件。保留每种解释、原文位置和未定日期。再次遇到同一个时间编号时停止并报错。
- 实测　斯坦因查询模块 `66ba8bf15813`。[Q04](../../great-game-cases/stein-1906/specs/acceptance-checklist.md#L25)记录多种解释、起日未明和错误参照。[对应测试](../../great-game-cases/stein-1906/tests/reader.test.mjs#L124-L137)核对连续四次参照、两种解释和日期未知的情况。
- 复查　另核原文的计日方式、参照对象和约数。起日未定时保留缺项，多种解释分开显示。另测循环参照。

### 标明同类实物与原物的区别

- 检索　同类文物、同类实物、同类参考、参考图、原物、图录、图中实物、出土位置、出土地点、实物照片、照片说明、实物图、原件怎么标、实物对应
- 做法　[楼兰资料选页](../../great-game-demo/loulan/study.js#L388-L395)把拾获经过与图录放在同一步。按[使用者确认的条件](../../great-game-cases/hedin7/HOW.md#L61-L67)，具体实物未认定时在图旁标明仅供同类参考。地图仍按正文中的行动定位。
- 未测　楼兰未提交。[案内记录 Q07](../../great-game-cases/hedin7/HOW.md#L67)列出了木片图版，读者看图时能否直接看到说明尚未实测。
- 复查　核对图录编号、说明是否随图可见，以及参考图是否误用行程位置作为出土位置。确定为同一件物品后再更新关系。

### 中英文逐段对照和跨页返回

- 检索　双语、中英文、英汉、译本、译文、翻译对照、逐段、跨页、段落对齐、段落对照、中译、拆段、合段、换语言、切换语言
- 做法　[楼兰对照阅读](../../great-game-demo/loulan/parallel.js)按内容关联两版片段，分别保存页码。跨页或拆合时用[段落关系](../../great-game-demo/loulan/parallel-rows.js)，返回时优先恢复刚才阅读的那一版。
- 实测　楼兰未提交。[浏览器复测](../../great-game-demo/engineering/retrospective.md#L91-L98)覆盖英文 147 页对应中文 116、117 页，切换后仍回到 117 页。两章有 82 组对照。
- 复查　新译本另配片段。核对一对多、漏译、译注、跨页词和语言切换。识别稿与本地数据一致不代表逐字校对完成。

### 从地图返回原文时保持阅读进度

- 检索　返回原文、从地图回、回到正文、回到原来、回到原文、上次的位置、原来的页、返回书页、阅读进度、记住页码、接着读、读到上次、章节定位、原段落、切回阅读
- 做法　[楼兰定位和恢复](../../great-game-demo/loulan/study.js#L695-L708)记录内容块、块内位置及这一行与窗口顶部的距离。切换视图后按新排版找回该行。[进出地图](../../great-game-demo/loulan/study.js#L751-L807)分别处理单语、对照和延迟加载。
- 实测　楼兰未提交。[阅读页记录](../../great-game-demo/engineering/retrospective.md#L91-L98)复测切换语言后保留第 117 页，以及从英文第 124 页和中文第 94 页转到同一天。
- 复查　分别测单纯往返、在地图中换段、字体迟到、调整栏宽和跨章。会话内返回的结果未覆盖关闭程序后续读。

### 浏览器返回时恢复原句与资料

- 检索　浏览器返回、浏览器前进、后退、返回空白页、返回后丢页、查完回原句、离开阅读器
- 做法　[斯坦因返回](../../great-game-cases/stein-1906/site/reader/return.mjs)只给主动查阅和跳转增加浏览器历史。正文锚点、资料栏及地图视角留在当前文档。较早条目保留阅读位置。
- 实测　[斯坦因 Q09](../../great-game-cases/stein-1906/specs/acceptance-checklist.md#L52-L62)记录检索、地图点和原页资料的前后退。返回模块 `5ff0d0ef7233`，未提交。
- 复查　另查浏览器与页内返回混用，从入口正常离站及刷新后建立新记录。刷新后，旧文档的面板快照失效。

### 从地名索引选中原文

- 检索　地名索引、地名表、检索地名、地名跳转、地名定位、选中原文、选区、同名词、跨标记、反查地名、地名高亮、地名出现
- 代码　[楼兰 rangeOf](../../great-game-demo/loulan/place-index.js#L9-L32) `2caa1c8c5b0d`。传入正文元素、原词和从零开始的字符偏移，遍历文字节点创建选区。原位置不符时找最近的同词。
- 实测　楼兰未提交。[阅读页复测](../../great-game-demo/engineering/retrospective.md#L97-L98)核对桌面和窄屏的段首、跨页词和关闭索引后的定位。[片段试验](../specs/acceptance-checklist.md#L183)核对同名词跨标签和偏移一字的定位。
- 复查　同词多次出现时，最近的匹配只作候选。浏览器字符串按 UTF-16 编码单元计位。按字符从 1 编号的资料需先换算。另测改字、跨标记和生僻字。

### 点正文人名或地名查原句和出处

- 检索　点击人名、人物与出处、同名人物、点地点、地名与行程、地名详情、为什么出现、原文摘句、同页两处、显示原书标注、隐藏原书标注、原书标注显隐、个人高亮覆盖原词
- 做法　[斯坦因阅读卡](../../great-game-cases/stein-1906/site/reading.mjs)保留点中的原词和句子，支持在“字号与标注”显隐原书标注底色同时保留个人高亮与点击入口。已有集合身份列成员。地点按各次出现显示原句及书页，并可跳到对应字位。被个人高亮覆盖时，[个人批注气泡](../../great-game-cases/stein-1906/site/notes.mjs)按实际字位透传原词并接入返回栈。
- 实测　[斯坦因 Q09](../../great-game-cases/stein-1906/specs/acceptance-checklist.md#L52-L62)核对 Ram Singhs、Hassan Abdal 和 Aornos。[本轮回归](../../great-game-cases/stein-1906/specs/acceptance-checklist.md#L111-L125)核对标注显隐开关、刷新保持及跨词高亮覆盖后的原词回查。阅读界面 `459117c50aa8`，批注 `57901ddf7bea`，未提交。
- 复查　核对同页多次出现、跨页词、人物集合与个人、地点缺定位、关闭原书标注后的两书与个人高亮兼容。

### 点正文地名或旧图图符查测绘原页

- 检索　辅助定位、测绘记录、测站表、堡垒图符、天文定纬点、测绘原文摘抄、点旧图图符看原页、图符核对
- 做法　[斯坦因辅助定位条目](../../great-game-cases/stein-1906/site/reader/survey-sources.mjs)用地点号和原图符号关联合适的记录。[原页卡片](../../great-game-cases/stein-1906/site/reader/plate.mjs)单列测绘摘录。查看完整原页沿用阅读返回路径。
- 实测　[塔什库尔干浏览器验收](../../great-game-cases/stein-1906/specs/acceptance-checklist.md#L129)。本机未提交。Chrome 实点正文地名与堡垒图符，分别查营地和堡垒的测绘原页，逐级返回后核对阅读位置、地图视角和图层。[检索复测](../../great-game-cases/stein-1906/specs/acceptance-checklist.md#L139)从中文地名、简称和原书拼写查到同一入口。
- 复查　另案按原图图例、地物所指和测绘表定位。按图符选择出处，各版坐标另核。注意原页是否可本机查阅，测非本案地点和小窗返回。

### 点脚注上标查原注

- 检索　脚注、上标数字、点击脚注、原注、跨页脚注、查注释后回正文、个人高亮覆盖脚注、个人高亮覆盖图版
- 做法　[斯坦因脚注](../../great-game-cases/stein-1906/site/reader/footnotes.mjs)同时核对原文块关系和上标号。只有唯一对应时才开放点击。续段沿用已有原文块关联。被个人高亮覆盖时，[个人批注气泡](../../great-game-cases/stein-1906/site/notes.mjs)保留编辑并提供脚注与图版入口，经统一返回栈回原处。
- 实测　[斯坦因 Q09](../../great-game-cases/stein-1906/specs/acceptance-checklist.md#L52-L62)记录脚注 58 的鼠标、键盘和返回位置。[本轮回归](../../great-game-cases/stein-1906/specs/acceptance-checklist.md#L111-L125)核对报告脚注 1 与行记 Fig. 1 被个人高亮覆盖后的打开与返回。脚注模块 `6a76717c53cb`，批注 `57901ddf7bea`，未提交。
- 复查　查同号脚注、缺项、跨页续段和返回后的焦点。

### 校改文字后复核高亮和索引

- 检索　改字、改错字、错字、错别字、校对、校改、文字识别、OCR、标注偏移、高亮、错位、画重点、修改正文、修改原文、批注、增删字、划线
- 做法　[楼兰标注](../../great-game-demo/loulan/highlights.js)按文字范围重建高亮。保存个人修改时保留原稿，检查受影响的选区、地名和关联。查[斯坦因检索](../../great-game-cases/stein-1906/site/reader.mjs#L24-L40)时注意搜索用的简化文本与原文长度可能不同。
- 实测　楼兰未提交。[联读记录](../../great-game-demo/engineering/retrospective.md#L94-L95)复测了重排后的高亮。[校改说明](../../great-game-cases/hedin7/README.md#L27)注明地名索引仍取校对稿。
- 复查　增删字符后，原有偏移可能失效。重排检查未覆盖改字后自动校准。[斯坦因阅读页](../../great-game-cases/stein-1906/site/reading.mjs#L17-L39)按原文位置显示标记。新案要测插入、删除、同词、组合字符和重开，避免把新标注套在旧稿上。

## 历史图与地形

### 淡化纸底并保留墨线

- 检索　纸底、去底、去白底、去黄底、纸色、底色、发黄、发灰、太灰、纸张、黄纸、纸面、保留线条、看不清线、墨色、墨迹、墨线、透明度、透明背景、去背景、去纸、老地图叠加、调透明、背景透明、调淡、去掉背景、黑线、淡化背景
- 做法　[楼兰图层计算](../../great-game-demo/loulan/overlay-stack.js#L100-L107) `0732969b6363`。分两种图计算。整图不透明度 t 和纸张比例 b 均取 0 到 1。纸张图层用 `p = t * b`。该层本身含墨线时，另叠的墨线用 `p >= 1 ? 0 : (t - p) / (1 - p)`。若该层仅含纸张，独立重绘的墨线直接用 t。
- 实测　楼兰未提交。[桌面用例](../../great-game-cases/hedin7/tests/integrated.js#L52-L62)核对两图分别保存纸张比例和切换三维。[斯坦因 Q05](../../great-game-cases/stein-1906/specs/acceptance-checklist.md#L26-L31)记录四图复算与局部抽看。[片段试验](../specs/acceptance-checklist.md#L187)核对 64 组模拟图层数值，未测图像。
- 复查　[楼兰图层顺序](../../great-game-demo/loulan/drape.js#L11-L17)随是否重绘而变。[斯坦因纸张图层](../../great-game-cases/stein-1906/tools/map_layers.py#L119-L123)含墨线。核对生成方式和叠放顺序，测全透明、全不透明和中间值。重复叠墨会加深笔画。只沿用算法，图件另取。

### 历史图矢量化时保留原字形

- 检索　矢量化、转矢量、重绘、描图、描线、图上文字、字形、色圈、轮廓、笔画、图符、提取线条、原图对照
- 做法　[楼兰整图生成](../../great-game-demo/scripts/vector-pages.cjs)使用[笔画轮廓](../../great-game-demo/scripts/atlas-contours.cjs)提取墨色。原件字形、另描的文字和重绘测线分开核对。先对照原图，再检查转弯处的线条是否相交。
- 实测　楼兰未提交。[第 51 幅检查](../../great-game-demo/engineering/retrospective.md#L94-L95)覆盖 768 个图形的轮廓。[浏览器记录](../../great-game-demo/engineering/retrospective.md#L108-L110)覆盖六张整图和二维、三维的 17 级抽查。
- 复查　旧脚本依赖本机解码工具和各图裁剪范围。新图须重新检查文字内孔、墨色、符号交叠、原图偏差。重绘线也需另核年代和归属。

### 把历史图配准到现代地图

- 检索　地图配准、配准、历史地图配准、历史图套合、旧地图配准、老地图套合、古地图配准、古图定位、老图校正、对准、对齐地图、套合、对齐底图、对到现代、套到、控制点、经纬网、图上坐标、变换模型、定位误差、反算、图幅校正、Allmaps、@allmaps/transform、QGIS、GCP、georeference
- 做法　[楼兰配准脚本](../../great-game-cases/hedin7/research/georeferencing/plate-051-allmaps/build.mjs#L17-L42)调用 Allmaps 地图配准库的 GeneralGcpTransformer。统一像素原点、轴向和投影，减去局部原点后计算。[斯坦因正反算](../../great-game-cases/stein-1906/tools/allmaps-core.mjs)用本案经纬网，图像和图上要素共用变换。
- 实测　楼兰未提交。[QGIS 地理信息系统复算](../../great-game-cases/hedin7/research/georeferencing/plate-051-qgis/README.md#L5-L11)在两版图各比对 35 段。[斯坦因记录](../../great-game-cases/stein-1906/specs/acceptance-checklist.md#L14-L27)中的配准文件为 `dcbb40484921`。同一输入复算一致只说明计算可重复。
- 复查　每张新图另选控制点，保留未参加拟合的检核点。比较模型、边缘误差和反算位置。旧图、坐标、变换参数和地面精度不跨案沿用。

### 切换图幅时保留视角

- 检索　切图、切换图幅、切换图层、换图、叠图、多图叠加、历史图层、图层开关、保持视角、保留视角、别跳、跳回全图、原视角、图层透明度、底图切换、切换地图、切换旧图、两张旧图、两张旧地图、另一幅图、换地图、切换底图、同一视角、切换两幅、切换两张图、图层切换、换一张图、镜头别动、镜头跳动
- 做法　[楼兰图层控制](../../great-game-demo/loulan/overlay-stack.js#L24-L99)按图幅分别保存显示和透明度，切换时保留镜头。仅在主动查看整幅时改变范围，并保留返回位置。
- 实测　楼兰未提交。[切图记录](../../great-game-demo/engineering/retrospective.md#L112-L113)说明两种比例尺引发的跳动。[桌面用例](../../great-game-cases/hedin7/tests/integrated.js#L52-L62)检查两幅图独立保存设置。
- 复查　用比例尺相差大的两幅图复查中心、缩放、朝向和返回操作。分别测试手动切图和正文触发换图。

### 离线加载历史图和三维地形

- 检索　离线地图、本地切片、本地瓦片、离线瓦片、瓦片、历史图叠加、三维叠加、三维地形、3D地图、3D地形、地形叠加、贴地、地形图、卫星底图、地形遮挡、MapLibre、三维上贴、贴地形、三维地图、三维底图
- 做法　[珠峰离线图层](../../great-game-cases/everest-1960-north/src/components/offlineLayers.ts)为各级影像设置实际覆盖范围。低分辨率图层保留全景，局部补充细节。倾斜时给高程图层留出边缘。按图幅分开控制历史图。
- 实测　[珠峰 C01.AC.map-fit](../../great-game-cases/everest-1960-north/specs/acceptance-checklist.md#L31)在 `28f9e10e22` 核对两种历史图、透明度、二维和三维加载。仓外迁移版为 `2f6ae29`。
- 复查　原验收项仍待核。显示成功未验证配准精度和跨视角漂移。按本案图源检查缺片、倾斜边缘、缩放级别和独立检核点。

### 放大地图时说明高程插值

- 检索　高程、插值、放大变糊、放大模糊、放大后模糊、山体变糊、变模糊、地形精度、分辨率、数字高程、海拔精度、山体细节、DEM、Terrarium、放大就糊、放大看不清、地形模糊、地图模糊
- 做法　[楼兰地图提示](../../great-game-demo/loulan/earth.js#L126)比较实际使用的地形级别与原始数据级别。超出原始级别时标明插值。放大画面不会增加实测的地形细节。
- 未测　楼兰未提交。[Q05](../../great-game-cases/hedin7/HOW.md#L45-L49)记载原始高程到第 13 级。未找到提示在临界级别的独立实测记录。
- 复查　查新图源的原始级别、瓦片尺寸和覆盖，分别测试切换临界值前后。第 13 级只适用于原图源。地形放大倍数与观察者高度分开。

### 滚轮缩放及时停止和反向

- 检索　地图缩放、滚轮、缩放过快、缩放太慢、缩放惯性、反向缩放、缩放不停、还在放大、滚一下、鼠标滚动、wheel
- 代码　[楼兰 wheelStep 和 wheelMotion](../../great-game-demo/loulan/wheel.js#L3-L19) `0848bae3eec3`。给每张图保留独立函数，传入滚轮事件和瓦片就绪状态。按事件间隔限制缩放量。方向反转时清除余量。
- 实测　楼兰未提交。[桌面浏览器模拟](../../great-game-demo/engineering/retrospective.md#L108-L110)检查二维和三维连续 12 格滚轮。停止后 160 和 530 毫秒两次读数一致。[片段试验](../specs/acceptance-checklist.md#L184)核对同一时刻重复输入、反向和慢速缩放。
- 复查　另接[缩放中心与目标限制](../../great-game-demo/loulan/wheel.js#L20-L42)。测试反向、慢加载和触控板，防止和地图自带滚轮处理重复触发。

## 查询与编辑

### 按分期和起止年份共同筛选

- 检索　分期、手动年份、起止年份、年份筛选、时间筛选、年份区间、时间交集、空交集、选了年份、年范围、时期筛选、时间范围
- 代码　[Atlas 年份交集](../shared/time.ts#L102-L161) `14d79fe6003b`。传入手工起止年、分期编号及本案分期表。先合并选中的分期，再和手工区间求交集，保留两端。需带入 YearInterval 和 HistoricalPeriod 类型。
- 实测　Atlas `15781f6`。[单元测试](../tests/shared/time.test.ts#L63-L83)覆盖 1800 年空交集、1828 年边界和不相邻分期。[AC-B08](../specs/acceptance-checklist.md#L50)正式验收另计。[片段试验](../specs/acceptance-checklist.md#L185)复测倒序、端点与空交集。
- 复查　无条件和有条件但交集为空都可能返回空数组。调用方须保留是否有筛选条件。按天或约数查询另查时间精度。

### 从地点反查经过的路线

- 检索　地点复用、共用地点、同一地点、地点反查、反查路线、途经路线、经过的路线、经过这里、经过这个地方、去过这里、经过哪些、哪些路线、地名复用、按站查、删地点、删除地点、查出经过、经过它的、查出路线、经过此地、经过该地、经过某地、途经这里、路过这里、途经此地、地名查路线
- 代码　[Atlas findRoutesByPlaceId](../shared/route-builder.ts#L87-L98) `8260fd13679b`。传入同一项目的 RouteStop 站点和地点编号，按路线编号去重。可用于删除前提示受影响的路线。
- 实测　Atlas `15781f6`。[单元测试](../tests/shared/completeness.test.ts#L89-L123)检查大不里士关联两条路线，德黑兰关联一条。[片段试验](../specs/acceptance-checklist.md#L186)复测同一路线多次途经和查无此地。
- 复查　同名地点先核对编号。反查只覆盖站点关系，其他引用另查。删除后是否保留原名和原位由本案决定。

### 区分途经点连线与实际路线

- 检索　路线绘制、画路线、路线构建、点连线、连接站点、路线连线、缺坐标、缺站、途经点、路径中断、断线、跨山、路线断掉、中间站、实际轨迹、单点路线、折线、手绘路线
- 做法　[Atlas 站点几何](../shared/route-builder.ts#L21-L82)按站序取可用坐标，单点和无坐标分别处理。缺站时仍可能把前后点相连。[珠峰检查](../../great-game-cases/everest-1960-north/tests/route-evidence.test.ts)比较原始锚点和推算点。
- 实测　[珠峰 C01.AC.route-source](../../great-game-cases/everest-1960-north/specs/acceptance-checklist.md#L30)在 `28f9e10e22` 识别出 28 个锚点间的 144 个直线等分点，9 处营址仍待核。
- 复查　按序连线只表示先后。新案若要求保留路线缺口，按未定位的站点分段。分开检查原图线、推定连接和实测轨迹。

### 同一事件的不同记载分别保留时间和出处

- 检索　返营时间、两种时间、两种说法、时间说法、不同记载、时间不一致、时间冲突、异说、两组出处、记载不同
- 做法　[珠峰返营记录](../../great-game-cases/everest-1960-north/src/data/everest1960.ts#L826-L842)把两种说法归在同一事件下。分别保存原句、时间和文献编号。查看其中一种说法时只列出支持它的文献。
- 实测　珠峰 `28f9e10e22` 的[行程验收](../../great-game-cases/everest-1960-north/specs/acceptance-checklist.md#L33)保留 18 时和约 21 时两组出处。[来源测试](../../great-game-cases/everest-1960-north/tests/event-sources.test.ts#L16-L27)检查两组文献编号。
- 复查　核对是否确为同一事件。保留约数和记载日期。另测未定时间、缺少出处以及修改其中一种说法后另一种是否保持原样。

### 保存草稿并从地图和时间轴查回

- 检索　草稿、保存修改、编辑保存、重开、重新打开、刷新丢失、原稿、读写、编辑后、重载、改完保存、改完再打开、恢复修改、修改丢失、原文备份
- 做法　[珠峰草稿读写](../../great-game-cases/everest-1960-north/scripts/draft-store.mjs)把个人修订和原稿分开，核对写入版本。重载后从不同入口查同一项。[存储测试](../../great-game-cases/everest-1960-north/scripts/draft-store.test.mjs)可作对照。
- 实测　[珠峰 C01.AC.edit-read](../../great-game-cases/everest-1960-north/specs/acceptance-checklist.md#L32)在 `28f9e10e22` 从时间轴、旧图和人物档案查回返营修订。另测同时写入和损坏草稿。
- 复查　换存储方式后另测版本冲突、删除、重开和原稿保护。桌面文件和浏览器本地记录各自保存，测试结果分开。

### 对照历史照片与三维地形，选择对应点

- 检索　历史照片定位、历史照片三维定位、Smapshot、拍摄视角、照片配准、对应点、照片透明度、山体遮挡
- 做法　[模型运算](../../great-game-cases/historical-photography/smapshot/model.mjs) · [网站操作](../../great-game-cases/historical-photography/smapshot/play.mjs)
- 实测　[历史照片定位，2026-12-30 本地脚本](../../great-game-cases/historical-photography/specs/acceptance-checklist.md#L5-L11)，案例提交 `8ca21f4`。核对不透明度、模型缩放和一对点的选取与清除。
- 复查　[试用归档](../../great-game-cases/historical-photography/smapshot/ARCHIVE.md)列照片、截图、标准、开源工具与共用技能。[归档检查](../../great-game-cases/historical-photography/specs/acceptance-checklist.md#L13)核对文件摘要。定位精度待核。

### 查询历史路线的大致走向、旧照和分期卫星影像

- 检索　历史路线后端、沿河谷转弯、路线大致走向、旧照试配、分期卫星影像、同网格裁切、STAC、历史路线研究技能
- 做法　[路段查询快照](../../great-game-cases/stein-1906/research/reaches/darband-archive/reach.json)收有原书站序、现代河道与参考走向。[影像脚本](../../great-game-cases/stein-1906/research/reaches/darband-archive/satellite/trial-code/reach_imagery.py)读 STAC 条目，按同一网格裁切 GeoTIFF 和质量波段。
- 实测　[达尔班德归档复查](../../great-game-cases/stein-1906/specs/acceptance-checklist.md)记录 22 景判读裁片、两景后端裁片、原书扫描及 120 个档内文件摘要。案例提交 `8dbaa1b`。
- 复查　[达尔班德资料归档](../../great-game-cases/stein-1906/research/reaches/darband-archive/README.md)保存裁片、试配和标准登记。新案分别核对原书站序、河道来源、影像日期和原始分辨率。后续案例复验得到可迁移的方法或限制时，更新共用技能。实际路径、河岸和渡口无出处时保留缺项。

### 把旧照叠在三维地形上并调透明度

- 检索　巴罗吉尔图 24 三维叠加、把旧照叠在三维地形上、拖照片透明度、标近处山嘴、切换试配机位
- 做法　[图 24 叠加页面](../../great-game-cases/stein-1906/site/field/baroghil/overlay.mjs)用地面相机视角将旧照放在三维地形前。圆圈记照片取点，菱形为近景地形参照。
- 实测　[巴罗吉尔图 24 复测](../../great-game-cases/stein-1906/specs/acceptance-checklist.md#L430)。案例提交 `4830a43`。复测同屏透明度、左移机位切换、近处山嘴圆圈与 M1 待核标记。
- 复查　[试配与归档入口](../../great-game-cases/stein-1906/research/photo-pose/baroghil/README.md)保存两期卫星图、原网格高程裁片和 QGIS 工程。新案另核照片裁切、近景与远景对应点、相机朝向及贴地高度。

### 用旧照的山脊控制点求相机机位

- 检索　OpenCV solvePnP、QGIS 复核旧照机位、照片重投影、离地高度、巴罗吉尔图 24、旧照山脊配准
- 做法　[巴罗吉尔试配](../../great-game-cases/stein-1906/research/photo-pose/baroghil/README.md)先从高程模型选择山脊对应点，由 OpenCV 求位置与角度。QGIS 在原始高程图块查各点高程、离地高度与视线遮挡。
- 实测　[斯坦因案验收记录](../../great-game-cases/stein-1906/specs/acceptance-checklist.md#L422)。案例提交 `4830a43`。三个保留点的误差为自由解 8.7、贴地候选 10.8 像素。QGIS 查得自由解高出地面 562 米。贴地候选和 M1 待核。
- 复查　[试配记录](../../great-game-cases/stein-1906/research/photo-pose/baroghil/README.md)所附结果保留镜头内参变化和逐点剔除结果。新案分别核对近景与远景，登记照片版本、对应点和坐标来源。低像素残差仅说明图上贴合程度。[近处山嘴复查](../../great-game-cases/stein-1906/research/photo-pose/baroghil/spur-check/README.md)记录地面机位平移、分段轮廓的误差与双源高程。

## 已核对的案例验收表

按[检查方法](../engineering/testing.md#功能索引检查)核对各项变化后更新摘要。摘要只标识上次查过的表格版本。

- 验收表　[英俄大博弈与中亚历史地理，资料仍在主仓](../specs/acceptance-checklist.md) `4b6bbfdda818`
- 验收表　[珠峰北坡](../../great-game-cases/everest-1960-north/specs/acceptance-checklist.md) `482fd6827244`
- 验收表　[楼兰](../../great-game-cases/hedin7/specs/acceptance-checklist.md) `dc9f1e2cc5a1`
- 验收表　[斯坦因 1906](../../great-game-cases/stein-1906/specs/acceptance-checklist.md) `8962fdf39138`
- 验收表　[演示仓，含楼兰联读源码](../../great-game-demo/engineering/testing.md) `9af4947c214c`
- 验收表　[历史照片定位试用](../../great-game-cases/historical-photography/specs/acceptance-checklist.md) `e46158c7a94b`
