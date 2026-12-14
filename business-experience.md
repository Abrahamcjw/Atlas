# 业务知识与设计经验

状态：基线观察，尚未确认的规则不作为开发要求。来源：[site/index.html](site/index.html)，参考提交 `b67eb22ed080363bb19986bfa6769d52c1e20108`。

| 主题 | 原版观察 | 源码位置 |
| --- | --- | --- |
| 路线分类 | 142 条 ROUTES、19 条 TRADE_ROUTES、26 条 CULTURE_ROUTES，合计 187 条 | 530、32781、35619 行 |
| 地标分类 | 87 条 MARKERS、31 条 NONCOMBATANT_MARKERS、26 条 PERIODIZATION_MARKERS，合计 144 条 | 26727、39780、42007 行 |
| 路线节点 | 117 组、509 条节点，通过路线 ID 关联 | 43705、63972 行 |
| 历史叙事 | events、figures、connection 保存历史文字 | 530 行起 |
| 历史时间 | 年份数字、日期字符串及分期区间并存 | 530、26727、64058 行 |
| 时间筛选 | 原版使用时间区间重合条件 | 64073 行 |
| 全球背景 | 309 条同期事件，具有单个或多个地点 | 62961 行 |
| 边界 | 22 个 GeoJSON 要素：19 条线、2 个面、1 个点 | 62970 行 |
| 同期关联 | syncPairs 保存路线 ID 配对 | 64053 行 |
| 文献 | references、ref_urls、figure_urls 分别保存文字和链接；部分长度不同 | 530 行起 |
| 历史地图资料 | routeMapRefs 按路线 ID 关联历史地图，pipMaps 保存资料介绍及检索链接 | 62616、64334 行 |
| 可靠性 | getReliability 根据文献数、坐标数及路线类型计算星级，未核实资料内容 | 62740 行 |
| 多语言 | 简繁英俄采用独立对象数组；俄文覆盖部分历史记录 | 9107、17684、26258 行等 |
| 制图 | actor、type、color 及渲染函数共同决定样式和图层 | 62869、62882 行 |
| 搜索 | 浏览器按文字匹配并定位历史对象 | 64207、64234 行 |
| 反馈 | 复刻版本保留相对路径留言接口，本地服务器保存测试留言 | 64970 行；scripts/serve.mjs |

可复用设计方向：共享历史对象、独立空间表达、统一文献引用、语言无关属性与翻译分开、公共地图及详情组件。具体方案以 ADR 和 Specs 确认为准。

## 原版对象标识复核（2026-12-15）

固定基线 `b67eb22ed080363bb19986bfa6769d52c1e20108`。抽查 ROUTES（530 行起，`morier_persia`）、MARKERS（26727 行起，`nushki`、`isfahan`）、TRADE_ROUTES（32781 行起，`trade_orenburg_bukhara`）、CULTURE_ROUTES（35619 行起，`culture_travel_writing`）及 PERIOD_OVERVIEWS（64058 行附近，`P0`–`P5`）有独立 ID。WAYPOINTS（43705 行起）以 `elphinstone_mission` 等路线 ID 为键，所抽查节点包含名称、坐标、事件、文献，未见独立 ID；syncPairs（64053 行）保存路线 ID 配对。抽查 GLOBAL_EVENTS（62961 行）记录包含 y、r、e、loc/locs，未见独立 ID；路线/地标的 events、figures、references 抽查为文字数组。现有标识可用于迁移和关联核对；尚未全量检查 ID 唯一性、跨语言对应及引用完整性。原有标识与正式对象 ID 的映射为待设计事项。
