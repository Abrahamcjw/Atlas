# Case-01 · 珠峰北坡

## 当前状态

本次组合保留 `a32833e` 的案例程序，未叠加其他分支的应用改动。先看[路线核查](route-research.md)与[逐条观察](src/data/route-evidence.json)。两次八号营分列，9 处旧营地坐标尚未核定，旧线与旧点仅在主动选择时供对照。

本案例用短时段、分队和大高差检验出处追踪与可视化。结论先留在[本案经验](business-experience.md)，提议推广时按[主项目回验](../../engineering/workflow.md#主项目回验)对照中亚材料。

| 工作 | 负责角色 | 阶段 | 下一步与阻塞 | 依据 |
| --- | --- | --- | --- | --- |
| 路线与营址 | 史料研究 | 优先考证 | 先核三号营至北坳，分开核对 5 月 3 日与 23 日八号营。缺同期影像与独立定位依据 | [研究主档](sources/1960-珠穆朗玛峰北坡首登-史料核验.md#一全线营地与关键地形地标详表) · [路线条件](../../specs/everest-1960.md#route) |
| 历史地图配准 | 空间复核 | 待核 | 找原始控制点和变换记录，留出独立检查点，再比较二维与三维偏差 | [地图条件](../../specs/everest-1960.md#map) |
| 编辑与阅读 | 开发与独立复核 | 待整合复验 | 按[本地服务与独立试读](README.md#开发与本机运行)分别复验保存重开、旧版本冲突、原稿对照及按人物与日期反查 | [编辑条件](../../specs/everest-1960.md#edit-read) · [行程](../../specs/everest-1960.md#journey) · [日期](../../specs/everest-1960.md#timeline) |
| 前端与交互 | 前端开发 | 待整改 | 按 [open-ui](https://github.com/Abrahamcjw/open-ui) 重新评估镜头、运动、图层和操作，安排实机验证 | [用户反馈](../../discovery/topics/everest-1960.md#route) · [体验条件](../../specs/everest-1960.md#ui) |

[分版本验收表](../../specs/acceptance-checklist.md#case-01-独立案例) · [早期对齐表与两道同号问题](../../discovery/topics/everest-1960.md) · [运行说明](README.md)

## 版本与证据

[维护与互查原案](alignment.md)对应 C01.Q09.edit-read。[分队与返营场景](../../discovery/topics/everest-1960.md#journey)对应 C01.Q09.journey。两题分别保留。核对时以同一目标代码和资料版本为准。

### 本轮检查

路线版的[首次复算](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/a32833e4eeef636a6457511e33a638754a3a9716/cases/everest-1960-north/TASKS.md#本轮检查)、[推送前复核](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/a32833e4eeef636a6457511e33a638754a3a9716/cases/everest-1960-north/TASKS.md#推送前复核)与[前轮工程检查](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/a32833e4eeef636a6457511e33a638754a3a9716/cases/everest-1960-north/TASKS.md#前轮工程检查)仅说明各自当时的环境及覆盖。当前检查命令见[运行说明](README.md#案例检查)。真实设备、控制点误差和史实另验。

[行程修复版](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/e4b7813d22bb7d0827e0a5440009ad0b17f8d442/specs/everest-1960.md)采用刷新即恢复的内存草稿，旧图显示和测试入口也不同。其[复盘](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/e4b7813d22bb7d0827e0a5440009ad0b17f8d442/cases/everest-1960-north/retrospective.md)可用于设计日期、遮挡和瓦片反例，原分支结果不计入当前组合。
