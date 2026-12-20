# 混合工作簿、地图计数与纠错导出

2026-12-20 · 第十二批 · Q01、Q05、Q10-S01 · [上批样本与原版行号](transfer-checks.md) · [独立复跑脚本](../tests/demo-disposition-control.mjs)

**问题**　如果已识别的地标与未归类的人物、地点一起交付，能否仅凭地图有点、纠错表有原文判定资料可用？

## 对照方法

在主仓运行 `node tests/demo-disposition-control.mjs`。沿用相邻原型 da6ba24、两份原始工作簿及已有依赖，校验版本与文件摘要。用原工作表在内存中拼成四本新工作簿，不建立跨样本的历史联系。只选大博弈的 Markers，不带路线、分期表或边界。经[原型解析](../../great-game-demo/src/domain/xlsxImporter.ts#L482)和[列处理](../../great-game-demo/src/domain/xlsxImporter.ts#L1328)后查询，未提升额外列。检索范围为 0 至 9999 年并包含未知时间，地标三层均开，空搜索词。此处的测试范围不代表页面可选年份。

| 工作表顺序 | 输入行 | 阻断行 | 可查询 | 计入地图可见 | 两项坐标均为有限数 |
|---|---:|---:|---:|---:|---:|
| People、Places | 142 | 0 | 0 | 0 | 0 |
| Markers | 144 | 5 | 139 | 139 | 135 |
| Markers、People、Places | 286 | 5 | 139 | 139 | 135 |
| Places、People、Markers | 286 | 5 | 139 | 139 | 135 |

两本混合表的可查询对象逐项与单独的地标表相同。142 行未归类数据在[纠错工作簿](../../great-game-demo/src/domain/xlsxImporter.ts#L1369)中逐列原值仍在，纠错说明全空。四本导出再读，原表的列名、行值和生成的查询对象均与各自首次解析一致。原型[重新读取时移除纠错列](../../great-game-demo/src/domain/xlsxImporter.ts#L493)，重传本身不会补齐缺失的归类。此处只检验表内单元格值，不证明格式、公式或跨表关系一致。

## 四条待核地标

逐一用[上批四条记录](transfer-checks.md#待核坐标如何进入查询)的名称检索，均可进入[地图可见列表](../../great-game-demo/src/domain/queryEngine.ts#L287)。关闭各自对应的图层后仍能检索，且从地图列表移出。纠错表保留原经纬度及疑似倒置警告。以[梅切特诺耶](../site/index.html#L26903)为例，原纬度 51、经度 45，未根据警告自行互换两轴。

源码中[地图输入](../../great-game-demo/src/App.tsx#L306)与[可见计数](../../great-game-demo/src/features/FilterDock.tsx#L195)共用查询结果。[地图组点](../../great-game-demo/src/engines/map/MapView.tsx#L99)只检查点数组是否存在。实测到查询函数输出，未渲染地图，不能据此认定屏幕上出现了 139 个点。135 仅表示坐标是有限数，未核定史实、精度或参考系。

**传输反例，仅模拟。** 将解析结果经一次 JSON 写读再[生成查询对象](../../great-game-demo/src/domain/queryEngine.ts#L153)，四组非数值先变为空值，地图计数为 135。先生成查询对象再作同样写读，四组点变为 `[null,null]`，数组仍在，地图计数为 139。两条路径均可查 139 条。按[几何交换条件](../specs/geometry-exchange.md)，制图及几何交换分别核对每个坐标分量。原型实际调用的是[纠错工作簿导出](../../great-game-demo/src/features/DataImportView.tsx#L270)，此模拟不代表已实现地图数据导出。

本次只在本机内存执行函数，未载入草稿、写回任何工作簿或操作发布服务。后续验收分别检查各表去向、检索、真实地图、纠错表与获准发布的几何。不能用其中一项代替其余项。
