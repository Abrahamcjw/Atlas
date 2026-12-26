# 设计资源

## 前端与交互

[open-ui](https://github.com/Abrahamcjw/open-ui) 是现行前端与交互标准。这里只记录本项目的界面、交互、组件、制图和无障碍设计。技术与交互定义见[本仓术语](../glossary.md)，数据含义、史料与证据要求见[项目规格](../specs/README.md)。

1. **选参考。** 先读 open-ui 的 `AI.md`，按任务和设备查 `guides/index.json`。选主例及约束不同的对照，实际观看相关录像。记录版本、编号、触发动作、固定参照、手势中断和结束状态。未能查看时标明缺口，不整库复制。
2. **定设计。** 写清采纳范围、差异与理由。说明初始状态、触发、反馈、中断、结束、异常恢复及键盘或按钮替代。例如拖动地图只改变视野，用户明确指定空间范围才改变查询，见[联动决定](../adr/0009-coordinated-research-views.md)。
3. **验实现。** 查实际调用和运行效果，复核触控、快速重复、返回和减少动态效果。既有界面待重验，按版本将实测结果写入[验收表](../specs/acceptance-checklist.md)。

[复刻基线](../site/index.html)只读，原路线配色、线型、图层、图例和旧原型仅供迁移对照。制图按 [Q05](../adr/0008-map-engine-and-cartography.md) 单独核对。双布局与终端适配方案 [ADR-0002](../adr/0002-adaptive-multi-layout.md)、[ADR-0012](../adr/0012-device-compatibility-and-layout.md) 仍暂停。
