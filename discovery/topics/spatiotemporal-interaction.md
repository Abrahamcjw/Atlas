# D03：时空交互与终端

状态：探索中。关联 Q05–Q09、Q14–Q15、D02。

用户关切：如何降低时间、空间、文献矛盾及不同层级结构的理解门槛；手机与 PC 尺寸比例不同；移动端兼容 Android 与 iOS。

已确认：ADR-0002 采用 PC 与移动端独立布局，共用 Web 应用及业务模块。

候选：协调多视图、渐进式展示、语义缩放、比较视图；研究 CHGIS、Palladio 等参考项目。待确认具体组件、地图引擎、交互流程及设备范围。

## 零费用条件下复用 Palladio（2026-12-15）

用户指出此前讨论的 Stanford Palladio 未列入零费用架构。候选：优先评估将 Palladio 作为独立本地研究探索工具，从正式历史数据模型导出 CSV/TSV 及关联数据供其使用；公众地图与移动端仍独立评估 MapLibre 和自定义交互。Palladio 支持地图、关系图、表格、图库及联动时间筛选，可本地构建，不要求付费订阅。官方站点标 MIT，而 GitHub palladio 与 palladio-app 仓库标 BSD-3-Clause；实际复用需按所选版本 LICENSE 及依赖核对。框架 master package.json 版本 1.3.0，依赖 AngularJS 1.5.x、D3 3.5.x、Leaflet 0.7.x，直接作为主应用框架会增加升级、安全及移动端适配工作。候选路径为独立运行、数据导出对接、选择性复用或参考交互设计；具体兼容性、实际数据规模、离线依赖与复用成本未测试。来源：https://hdlab.stanford.edu/palladio/ 、https://hdlab.stanford.edu/palladio/tutorials/data/ 、https://github.com/humanitiesplusdesign/palladio 、https://github.com/humanitiesplusdesign/palladio-app 、https://github.com/humanitiesplusdesign/palladio/blob/master/package.json 。关联 D02 零费用方案、Q06、Q08。未确认集成方式或新增实施任务。
