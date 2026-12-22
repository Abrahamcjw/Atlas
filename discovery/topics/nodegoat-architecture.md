# D06｜nodegoat 全仓架构与组件研究

2026-12-17 · [调研汇总](frontend-reconciliation.md) · [双站操作记录](ui-visual-review.md)

研究问题是读者从地图打开名单时，哪些数据已由发布者选好，哪些由浏览器重新计算，哪些须再次向服务端查询。

## 版本和范围

[官方仓库的固定版本](https://github.com/nodegoat/nodegoat/tree/51cfdcec168d40eb912e10696c4025fc74d17968)为 51cfdce，提交标题 Update 8.6。用 `git ls-files` 清点全部 207 个文件。下文按调用路径检查关键实现。第三方压缩库、字体、图片、转换模板和框架引用只计入目录清单。未逐行评审全部实现。未安装框架、启动服务或登录后台。[美国政治史场景 3](https://uspolitics.nodegoat.net/viewer.p/28/455/scenario/3/geo/) 的部署提交未知。文中行号仅指开源版本。

| 路径 | 文件数 | 职责与依赖 |
|---|---:|---|
| 根目录直属文件 | 6 | 项目说明、变更、许可、安装、升级及编辑配置。[安装说明](https://github.com/nodegoat/nodegoat/blob/51cfdcec168d40eb912e10696c4025fc74d17968/SETUP.md#L3-L20)要求先配置 1100CC 框架、站点、用户与作业进程 |
| APP | 185 | 含 SETTINGS 的站点设置、STORAGE 的模板样式和 nodegoat 应用。CMS 是内容管理系统。CMS/modules 提供模型、项目、导入、接口、公开展示和发布配置。CMS/classes 包含 49 个直接子文件及文档导出模板。应用 modules 同时包含资料工作区和公开阅读模块 |
| setup | 6 | [安装顺序](https://github.com/nodegoat/nodegoat/blob/51cfdcec168d40eb912e10696c4025fc74d17968/SETUP.md#L21-L48)列出管理、站点、内容三个数据库的脚本。站点库保存项目和场景，内容库保存研究对象。只取应用目录无法重建完整站点 |
| PROGRAMS | 10 | graph_analysis 负责图分析，information_retrieval 负责信息检索。两者各有 C++ 入口与构建文件。[安装说明](https://github.com/nodegoat/nodegoat/blob/51cfdcec168d40eb912e10696c4025fc74d17968/SETUP.md#L80-L101)另列地理数据转换工具 ogr2ogr 和图分析依赖 |

[资源注册](https://github.com/nodegoat/nodegoat/blob/51cfdcec168d40eb912e10696c4025fc74d17968/APP/nodegoat/js_css.php#L12-L39)列出地图脚本、三份应用样式和框架提供的 MapScroller 滚动缩放组件。模块还可在 PHP 服务端代码中生成网页结构、脚本和样式。仅检索 js 目录会漏掉图例、选集和详情交互。

## 从资料维护到公开阅读

```text
模型、项目、公开界面配置
    ├─ 表单／文件／外部资源 → 对象、字段、子记录、来源与版本
    ├─ 研究工作区 → 选择类型路径、筛选和显示条件 ─┐
    └─ 公开入口 → 项目、场景或单个对象 ─────────┘
                 ↓
       按路径收集对象 → 组装可视化数据包
                 ↓
       浏览器整理日期与几何 → 地图／网络／时间图
                 ↓
       选定时间内的对象编号 → 名单查询 → 详情及关联视图
```

图示归纳主要依赖。分析、接口读写和发布归档各有独立入口。一次阅读无需经过所有模块。

| 操作 | 源码与数据变化 | 对本项目的意义 |
|---|---|---|
| 定义项目与资料 | [站点表](https://github.com/nodegoat/nodegoat/blob/51cfdcec168d40eb912e10696c4025fc74d17968/setup/nodegoat_home.sql#L1-L59)分别保存场景缓存、已存选集、接口与项目。[内容表](https://github.com/nodegoat/nodegoat/blob/51cfdcec168d40eb912e10696c4025fc74d17968/setup/nodegoat_content.sql#L42-L204)区分对象、字段值、子记录和日期。[字段与子记录来源](https://github.com/nodegoat/nodegoat/blob/51cfdcec168d40eb912e10696c4025fc74d17968/setup/nodegoat_content.sql#L244-L282)可分别关联 | 人物有多次经历。整个人物有出处，仍须能定位某次经历所用的资料 |
| 录入和修订 | [510-data_entry](https://github.com/nodegoat/nodegoat/blob/51cfdcec168d40eb912e10696c4025fc74d17968/APP/nodegoat/modules/510-data_entry.php#L154) 调用 [StoreTypeObjects](https://github.com/nodegoat/nodegoat/blob/51cfdcec168d40eb912e10696c4025fc74d17968/APP/nodegoat/CMS/classes/StoreTypeObjects.php#L190)，传入对象、字段和子记录。另有 [save](https://github.com/nodegoat/nodegoat/blob/51cfdcec168d40eb912e10696c4025fc74d17968/APP/nodegoat/CMS/classes/StoreTypeObjects.php#L2329)、[commit 与 discard](https://github.com/nodegoat/nodegoat/blob/51cfdcec168d40eb912e10696c4025fc74d17968/APP/nodegoat/CMS/classes/StoreTypeObjects.php#L2578-L2615) | 对象修订与项目发布的范围不同。项目负责人发布与回退仍按[本项目权限](../../specs/scholar-platform.md) |
| 导入与整理 | [521-data_import](https://github.com/nodegoat/nodegoat/blob/51cfdcec168d40eb912e10696c4025fc74d17968/APP/nodegoat/modules/521-data_import.php#L318) 使用文件导入类，[514-data_ingest](https://github.com/nodegoat/nodegoat/blob/51cfdcec168d40eb912e10696c4025fc74d17968/APP/nodegoat/modules/514-data_ingest.php#L239) 使用外部资源导入类。515-data_reconcile、522-data_linked_data、523-data_pattern_pairs 分别提供核对、关联数据和配对入口 | 表格录入需要核对引用与重复对象。外部采集能力不随参考研究加入首期 |
| 通过接口读取或修改 | [513-data_api 读取](https://github.com/nodegoat/nodegoat/blob/51cfdcec168d40eb912e10696c4025fc74d17968/APP/nodegoat/modules/513-data_api.php#L335)复用对象收集器，[写入路径](https://github.com/nodegoat/nodegoat/blob/51cfdcec168d40eb912e10696c4025fc74d17968/APP/nodegoat/modules/513-data_api.php#L887-L928)另有筛选、锁和存储对象 | 同一对象可有多个入口。须分别检查读取范围和修改权限 |
| 分析与检索 | [531-data_analysis](https://github.com/nodegoat/nodegoat/blob/51cfdcec168d40eb912e10696c4025fc74d17968/APP/nodegoat/modules/531-data_analysis.php#L814-L834) 依分析范围收集数据。[AnalyseTypeObjectsServer](https://github.com/nodegoat/nodegoat/blob/51cfdcec168d40eb912e10696c4025fc74d17968/APP/nodegoat/CMS/classes/AnalyseTypeObjectsServer.php#L37-L52) 调用外部程序。[IndexTypeObjectsInformationRetrieval](https://github.com/nodegoat/nodegoat/blob/51cfdcec168d40eb912e10696c4025fc74d17968/APP/nodegoat/CMS/classes/IndexTypeObjectsInformationRetrieval.php#L57) 与 [QueryTypeObjectsInformationRetrieval](https://github.com/nodegoat/nodegoat/blob/51cfdcec168d40eb912e10696c4025fc74d17968/APP/nodegoat/CMS/classes/QueryTypeObjectsInformationRetrieval.php#L119) 分别调用索引与查询程序 | 浏览器绘图、网络统计和信息检索各有输入。网络布局位置无法说明史料可靠性 |
| 发布与输出 | [590-publish](https://github.com/nodegoat/nodegoat/blob/51cfdcec168d40eb912e10696c4025fc74d17968/APP/nodegoat/modules/590-publish.php#L71) 读取发布实例。[PublishInstanceProject](https://github.com/nodegoat/nodegoat/blob/51cfdcec168d40eb912e10696c4025fc74d17968/APP/nodegoat/CMS/classes/PublishInstanceProject.php#L45-L79) 操作归档文件，[生成过程](https://github.com/nodegoat/nodegoat/blob/51cfdcec168d40eb912e10696c4025fc74d17968/APP/nodegoat/CMS/classes/PublishInstanceProject.php#L139-L155)构建项目概览。另有 CSV 表格与 ODT 文档导出类 | 从发布实例、当前查询导出和保存研究视图得到的内容不同。检查时要指明版本、对象范围和用途 |

## 公开场景如何取得数据

1. **选择入口。** [582-ui](https://github.com/nodegoat/nodegoat/blob/51cfdcec168d40eb912e10696c4025fc74d17968/APP/nodegoat/modules/582-ui.php#L54-L83) 读取公开界面设置，选择响应式布局、全屏以及新版或旧版模板。旧版[组装筛选和内容容器](https://github.com/nodegoat/nodegoat/blob/51cfdcec168d40eb912e10696c4025fc74d17968/APP/nodegoat/modules/582-ui.php#L147-L205)。[585-ui_filter](https://github.com/nodegoat/nodegoat/blob/51cfdcec168d40eb912e10696c4025fc74d17968/APP/nodegoat/modules/585-ui_filter.php#L26-L50) 生成筛选入口，[解析链接条件](https://github.com/nodegoat/nodegoat/blob/51cfdcec168d40eb912e10696c4025fc74d17968/APP/nodegoat/modules/585-ui_filter.php#L332)。[583-ui_data](https://github.com/nodegoat/nodegoat/blob/51cfdcec168d40eb912e10696c4025fc74d17968/APP/nodegoat/modules/583-ui_data.php#L195-L225) 按配置生成视图按钮。公开页有独立模块，样式隐藏导航只解释部分外观。
2. **确定研究范围。** [583-ui_visualise](https://github.com/nodegoat/nodegoat/blob/51cfdcec168d40eb912e10696c4025fc74d17968/APP/nodegoat/modules/583-ui_visualise.php#L127-L156) 从场景取得类型并调用工具栏配置。[收集器入口](https://github.com/nodegoat/nodegoat/blob/51cfdcec168d40eb912e10696c4025fc74d17968/APP/nodegoat/modules/530-data_visualise.php#L1781-L1805)在指定范围时用 [TraceTypesNetwork](https://github.com/nodegoat/nodegoat/blob/51cfdcec168d40eb912e10696c4025fc74d17968/APP/nodegoat/CMS/classes/TraceTypesNetwork.php#L257-L286) 查找类型路径，再建立对象收集器。[CollectTypesObjects](https://github.com/nodegoat/nodegoat/blob/51cfdcec168d40eb912e10696c4025fc74d17968/APP/nodegoat/CMS/classes/CollectTypesObjects.php#L1220) 调用 [FilterTypeObjects](https://github.com/nodegoat/nodegoat/blob/51cfdcec168d40eb912e10696c4025fc74d17968/APP/nodegoat/CMS/classes/FilterTypeObjects.php#L12-L27)。类型之间允许关联，与某两个人确有关系，分别需要模型定义和记录支持。
3. **判断是否重取。** [场景与数据标识](https://github.com/nodegoat/nodegoat/blob/51cfdcec168d40eb912e10696c4025fc74d17968/APP/nodegoat/modules/583-ui_visualise.php#L189-L241)使用收集信息、上下文和更新时间判断能否复用数据。[CacheProjectTypeScenario](https://github.com/nodegoat/nodegoat/blob/51cfdcec168d40eb912e10696c4025fc74d17968/APP/nodegoat/CMS/classes/CacheProjectTypeScenario.php#L46-L124) 分别检查筛选和绘图缓存。缓存命中只反映该实现的复用条件。恢复指定研究版本还需核对版本是否存在和用户当前权限。
4. **组装绘图资料。** [CreateVisualisationPackage](https://github.com/nodegoat/nodegoat/blob/51cfdcec168d40eb912e10696c4025fc74d17968/APP/nodegoat/CMS/classes/CreateVisualisationPackage.php#L44-L118) 按类型加入筛选、范围、条件及对象路径。[附加场景](https://github.com/nodegoat/nodegoat/blob/51cfdcec168d40eb912e10696c4025fc74d17968/APP/nodegoat/modules/583-ui_visualise.php#L241-L286)可补入上下文。[getPackage](https://github.com/nodegoat/nodegoat/blob/51cfdcec168d40eb912e10696c4025fc74d17968/APP/nodegoat/CMS/classes/CreateVisualisationPackage.php#L978-L1002)汇总信息、图例和几何。[MapData](https://github.com/nodegoat/nodegoat/blob/51cfdcec168d40eb912e10696c4025fc74d17968/APP/nodegoat/js/MapData.js#L33-L67) 合并分包，保留序列化数据供再次处理。这份输入已受查询与场景配置影响。

## 组件与操作

| 组件 | 输入与行为 | 适用限制 |
|---|---|---|
| 视图管理 MapManager | [公开入口](https://github.com/nodegoat/nodegoat/blob/51cfdcec168d40eb912e10696c4025fc74d17968/APP/nodegoat/modules/583-ui_visualise.php#L676-L795)与[研究入口](https://github.com/nodegoat/nodegoat/blob/51cfdcec168d40eb912e10696c4025fc74d17968/APP/nodegoat/modules/530-data_visualise.php#L603-L699)分别传入绘制类和数据类。[MapManager](https://github.com/nodegoat/nodegoat/blob/51cfdcec168d40eb912e10696c4025fc74d17968/APP/nodegoat/js/MapManager.js#L97-L127) 在绘制设置或数据变化时可关闭旧绘制实例并新建。若容器离开页面，[定时检查](https://github.com/nodegoat/nodegoat/blob/51cfdcec168d40eb912e10696c4025fc74d17968/APP/nodegoat/modules/583-ui_visualise.php#L831-L846)可触发 [close](https://github.com/nodegoat/nodegoat/blob/51cfdcec168d40eb912e10696c4025fc74d17968/APP/nodegoat/js/MapManager.js#L158-L170) | 返回时范围相同，仍可能经历重建。应分别检查视野、选择和实例释放 |
| 日期与位置 MapData | [未知值选项](https://github.com/nodegoat/nodegoat/blob/51cfdcec168d40eb912e10696c4025fc74d17968/APP/nodegoat/js/MapData.js#L130-L154)支持忽略、跨越显示范围、放在首尾等日期处理。启用相应位置选项时可生成零经纬度点。[赋值位置](https://github.com/nodegoat/nodegoat/blob/51cfdcec168d40eb912e10696c4025fc74d17968/APP/nodegoat/js/MapData.js#L264-L280) | 这是绘制处理，未核实场景 3 是否启用。大博弈按既有规则保留未知值，无位置对象仍可查详情 |
| 地理图 MapGeo | [像素模式](https://github.com/nodegoat/nodegoat/blob/51cfdcec168d40eb912e10696c4025fc74d17968/APP/nodegoat/js/MapGeo.js#L470-L485)加载 PixiJS 图形库。[移动模式](https://github.com/nodegoat/nodegoat/blob/51cfdcec168d40eb912e10696c4025fc74d17968/APP/nodegoat/js/MapGeo.js#L603-L637)分别建立几何、连接线、位置、活动和点五块画布。另一分支单列线条绘制 | 五块画布各自承载不同图形。它们与出生、死亡、教育三类经历没有一一对应关系 |
| 网络图 MapSocial | [图形库分支](https://github.com/nodegoat/nodegoat/blob/51cfdcec168d40eb912e10696c4025fc74d17968/APP/nodegoat/js/MapSocial.js#L523-L541)和[可缩放矢量图形分支](https://github.com/nodegoat/nodegoat/blob/51cfdcec168d40eb912e10696c4025fc74d17968/APP/nodegoat/js/MapSocial.js#L576-L595)共存。[MapNetworkMetrics](https://github.com/nodegoat/nodegoat/blob/51cfdcec168d40eb912e10696c4025fc74d17968/APP/nodegoat/js/MapNetworkMetrics.js#L20-L27) 可启动浏览器后台线程并接收进度 | 单次对象页使用矢量图，无法推出所有网络图的绘制方法。关系方向和亲属语义仍需查记录 |
| 时间控件与时间图 | [管理器](https://github.com/nodegoat/nodegoat/blob/51cfdcec168d40eb912e10696c4025fc74d17968/APP/nodegoat/js/MapManager.js#L205-L225)创建时间控件。[重绘](https://github.com/nodegoat/nodegoat/blob/51cfdcec168d40eb912e10696c4025fc74d17968/APP/nodegoat/js/MapManager.js#L313-L320)传入当前区间、边界和控件设置。[MapTimeline](https://github.com/nodegoat/nodegoat/blob/51cfdcec168d40eb912e10696c4025fc74d17968/APP/nodegoat/js/MapTimeline.js#L1042) 是单独的时间图绘制入口 | 底部滑块可控制地图。出现滑块不表示已进入时间图。播放、暂停、停止的实测只覆盖[一种模式](ui-visual-review.md#L189-L214) |
| 图例与工具 | [图例事件](https://github.com/nodegoat/nodegoat/blob/51cfdcec168d40eb912e10696c4025fc74d17968/APP/nodegoat/modules/583-ui_visualise.php#L626-L638)更新状态再重绘。[MapData](https://github.com/nodegoat/nodegoat/blob/51cfdcec168d40eb912e10696c4025fc74d17968/APP/nodegoat/js/MapData.js#L412-L447) 分别保存关闭的条件、子记录类别和类型。[MapGeo](https://github.com/nodegoat/nodegoat/blob/51cfdcec168d40eb912e10696c4025fc74d17968/APP/nodegoat/js/MapGeo.js#L2176) 绘制时检查子记录类别 | [样式](https://github.com/nodegoat/nodegoat/blob/51cfdcec168d40eb912e10696c4025fc74d17968/APP/nodegoat/css/labmap.css#L89-L111)淡化关闭项，工具开关隐藏指定控件。没有据此认定全部控件都会消失 |
| 名单、详情与收藏 | [583-ui_view_objects](https://github.com/nodegoat/nodegoat/blob/51cfdcec168d40eb912e10696c4025fc74d17968/APP/nodegoat/modules/583-ui_view_objects.php#L193-L205) 建立列表。[583-ui_view_object](https://github.com/nodegoat/nodegoat/blob/51cfdcec168d40eb912e10696c4025fc74d17968/APP/nodegoat/modules/583-ui_view_object.php#L119-L137) 提供对象地图和网络入口。[子记录显示检查](https://github.com/nodegoat/nodegoat/blob/51cfdcec168d40eb912e10696c4025fc74d17968/APP/nodegoat/modules/583-ui_view_object.php#L527-L555)读取权限与项目配置。[584-ui_selection](https://github.com/nodegoat/nodegoat/blob/51cfdcec168d40eb912e10696c4025fc74d17968/APP/nodegoat/modules/584-ui_selection.php#L26-L66) 另有选集容器和文档输出 | 查看当前结果、打开某人、保存选集是不同操作。查看结果本身没有证明已保存可分享版本 |
| 容器样式 | [labmap](https://github.com/nodegoat/nodegoat/blob/51cfdcec168d40eb912e10696c4025fc74d17968/APP/nodegoat/css/labmap.css#L64-L73) 对地图容器宽度作判断。小于 575 像素隐藏日期输入，小于 340 像素隐藏按钮组 | [窄屏实拍](ui-visual-review.md#L273-L293)显示入口变化。桌面打开侧栏也会改变容器宽度。替代入口须另测 |

## 名单为何可能与画面不同

[查看选集的处理函数](https://github.com/nodegoat/nodegoat/blob/51cfdcec168d40eb912e10696c4025fc74d17968/APP/nodegoat/modules/583-ui_visualise.php#L348-L460)分别遍历单日索引和日期区间。单日包含端点。区间只要端点落在窗口内，或完整覆盖窗口，即可入选。两条路径均跳过占位子记录，按类型和对象编号去重，并加入范围内关联的其他对象。

```js
arr_type_object_ids[type_id][object_id] = object_id;
```

[名单查询](https://github.com/nodegoat/nodegoat/blob/51cfdcec168d40eb912e10696c4025fc74d17968/APP/nodegoat/modules/583-ui_view_objects.php#L764-L799)继续处理编号与筛选。上述日期循环没有读取图例关闭集合，也没有逐个统计当前画布上的点。某人有三次经历可能只占一行，关联对象也可能进入名单。这解释了两种计数为何可能不同。[实拍](ui-visual-review.md#L234-L249)的 10,896、10,892、9,677 分属不同范围或操作状态。缺少当时的完整对象集和服务端查询结果，无法归因四条差额。

本项目的对应检查见[汇总中的基线案例](frontend-reconciliation.md#基线案例)。

## 独立原子化拆解库与跨项目 MCP（2026-12-21）

为深入吸收 nodegoat 的元模型、录入消歧、多跳查询与前端架构，已在统一参考目录建立独立拆解库 [`../great-game-refs/nodegoat-anatomy/`](../../../great-game-refs/nodegoat-anatomy/README.md)（只读克隆固定基线 `51cfdce`），并按能力原子沉淀卡片与本地只读 MCP 服务：

- **原子总索引**：[INDEX.md](../../../great-game-refs/nodegoat-anatomy/INDEX.md)（已完成五大源码域 + 生态案例全闭环：26 张代码级原子卡 `NG-DM-01`–`06`、`NG-IN-01`–`06`、`NG-QN-01`–`03`、`NG-FE-01`–`08`、`NG-PA-01`–`03` + 4 份生态/案例拆解）
- **跨项目统一只读 MCP Server**：[great-game-refs/_mcp/README.md](../../../great-game-refs/_mcp/README.md)（已注册至全局 `~/.gemini/config/mcp_config.json`，统一检索 `nodegoat-anatomy`、`timemap-anatomy`、`allmaps-anatomy`、`lpf-whg-anatomy`）

