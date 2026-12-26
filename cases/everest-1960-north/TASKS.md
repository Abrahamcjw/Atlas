# Case-01 · 珠峰北坡

## 当前状态

本轮只验证 1922 年历史地图配准及三维地形叠加。按[配准条件](../../specs/everest-1960.md#map)判断本轮是否完成。仅修复妨碍对照、测量或复现的技术故障。

| 工作 | 负责角色 | 阶段 | 下一步与阻塞 |
| --- | --- | --- | --- |
| 控制点与二维配准 | 空间复核 | 待核 | 查找原图、控制点和变换记录。另选未参与拟合的检查点，测量各处偏差 |
| 三维叠加与图层操作 | 开发与空间复核 | 待实测 | 在相同检查点切换图层、调节透明度，比较不同缩放、方位和倾角下的位置变化 |

**另行处理**　[路线核查](route-research.md)和[逐条观察](src/data/route-evidence.json)保留。9 处旧营地坐标仍待核，不作配准参照。路线与时间轴联动、详情卡片、人物与分队、编辑与反查、全局交互和双端布局留待单独开发。保留已有实现与回归测试。这些工作均不影响本轮结束。

本案整合 `a32833e` 的路线考证和本机草稿、`e4b7813` 的按人反查、全程阅读及地图交互。结论保留在[本案经验](business-experience.md)，提议推广时按[主项目回验](../../engineering/workflow.md#主项目回验)对照中亚材料。

[分版本验收表](../../specs/acceptance-checklist.md#case-01-独立案例) · [早期对齐表与两道同号问题](../../discovery/topics/everest-1960.md) · [运行说明](README.md)

## 版本与证据

[维护与互查原案](alignment.md)对应 C01.Q09.edit-read。[分队与返营场景](../../discovery/topics/everest-1960.md#journey)对应 C01.Q09.journey。两题分别保留。核对时以同一目标代码和资料版本为准。

### 既有版本与复验入口

路线版的[首次复算](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/a32833e4eeef636a6457511e33a638754a3a9716/cases/everest-1960-north/TASKS.md#本轮检查)、[推送前复核](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/a32833e4eeef636a6457511e33a638754a3a9716/cases/everest-1960-north/TASKS.md#推送前复核)与[前轮工程检查](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/a32833e4eeef636a6457511e33a638754a3a9716/cases/everest-1960-north/TASKS.md#前轮工程检查)仅说明各自当时的环境及覆盖。当前检查命令见[运行说明](README.md#案例检查)。真实设备、控制点误差和史实另验。

[行程修复版](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/e4b7813d22bb7d0827e0a5440009ad0b17f8d442/specs/everest-1960.md)采用刷新即恢复的内存草稿，旧图显示和测试入口也不同。其[复盘](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/e4b7813d22bb7d0827e0a5440009ad0b17f8d442/cases/everest-1960-north/retrospective.md)可用于设计日期、遮挡和瓦片反例，原分支结果不计入当前组合。
