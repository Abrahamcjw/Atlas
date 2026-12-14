# 项目术语

状态：初始术语，依据基线 HTML。具体业务定义随 Specs 确认。

| 术语 | 当前含义 | 源码 |
| --- | --- | --- |
| Route（路线） | 具有空间坐标序列及历史时间范围的记录 | ROUTES、TRADE_ROUTES、CULTURE_ROUTES |
| Waypoint（路线节点） | 关联某条路线的地点记录 | WAYPOINTS |
| Marker（地标） | 具有地点坐标的历史标记记录 | MARKERS、NONCOMBATANT_MARKERS、PERIODIZATION_MARKERS |
| Period（分期） | 项目采用的历史年份区间 | PERIODS |
| Global Event（全球同期事件） | 区域历史的同期背景记录 | GLOBAL_EVENTS |
| Reference（参考文献） | 历史记录所列的资料及链接 | references、ref_urls |
| GIS（地理信息系统） | 空间数据及相关处理体系 | coords、lat、lon、boundaryGeoJSON |
| Feature（地理要素） | 具有几何及属性的空间对象 | boundaryGeoJSON.features |
| Geometry（几何） | 点、线、面等空间表达 | geometry |
| Layer（图层） | 地图展示中的要素分组 | layerRefs |
| Source（数据源） | 提供地图或历史空间要素的数据集合 | basemaps 等 |
| ADR（架构决策记录） | 重要决策及原因 | adr/ |
| Specs（需求规范） | 具体业务、数据、交互规则及验收条件 | specs/ |

原有路线类型 actual、planned_uncompleted、antecedent、trade、cultural，以及地标类型等保留原值；完整分类及定义待确认。
