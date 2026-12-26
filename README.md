# 大博弈历史地图

主仓通过[案例索引](cases/README.md)接收案例。案例在仓外独立维护。主仓按[接收与记录流程](engineering/workflow.md#接收案例与记录经验)保存可供后续案例查用的经验。

本仓开发**通用历史时空研究平台**，以英俄大博弈与中亚历史地理为核心课题。研究者要能整理行程、比较记载和核对出处，读者要能从地图上的路线查到相关事件、人物与文献，再从文献返回对应地点。

平台共用历史模型、查询、制图和视图联动能力。分期、人物、分类、语言、图层与署名按课题配置。例如，[求分期与手工年份的交集](specs/time-intersection.md)是通用规则，第一段 P1 的起止年份由大博弈项目配置。

按 [ADR-0028](adr/0028-case-driven-vertical-slices.md) 在独立案例中验证专项技术和交互。跨案例对照后，候选能力须用真实中亚资料和反例[回到主项目验证](engineering/workflow.md#主项目回验)，再按采纳范围进入平台。多学者协作、权限、发布部署等[暂停事项](TASKS.md#暂缓范围)仍待确认恢复。

[任务与下一步](TASKS.md#当前状态与下一步) · [AI 工作入口](AGENTS.md) · [规格](specs/README.md) · [分版本验收](specs/acceptance-checklist.md)

## 目录

| 位置 | 职责 |
| --- | --- |
| `data/`、`upstream/`、`site/` | [主项目资料](data/README.md)、[只读快照记录](upstream/SNAPSHOT.md)和复刻基线。原始快照仅存于恢复机器，复刻页已断开旧反馈库 |
| `shared/` | 历史模型、日期、查询、路线计算与校验。共享计算独立于 React 和地图引擎 |
| [基线适配器](shared/baseline-adapter.ts) | 将大博弈原表转为统一记录，保留原位与回查依据 |
| `src/` | 主应用界面、状态与地图。组件读取查询结果，交互不覆盖研究原件 |
| `server/`、`migrations/` | 服务端读写、持久化与数据库迁移 |
| `cases/` | 案例索引。史料、实现和测试保存在各自的仓外仓库 |
| `engineering/`、`scripts/`、`tests/`、`.github/` | 工程约定、检查程序、自动测试与持续集成 |

## 本地运行

### 新应用与自动化工程检查

首次安装使用锁文件。持续集成配置使用 Node.js 24。以下命令在主仓根目录执行。

```powershell
npm ci
$env:PLAYWRIGHT_SKIP_BROWSER_GC = '1'
npx playwright install --only-shell chromium
npm run check
```

手动试用执行 `npm run dev:app`，打开 <http://localhost:5179>。运行 `npm run check` 前请释放 5179 端口。检查会自行启动和关闭开发服务。检查范围见[工程测试](engineering/testing.md)，复用决策见[开源优先准入规则](engineering/reuse.md)。

开发服务按需读取 `site/index.html`，通过 `/__dev/baseline.json` 提供测试数据。`npm run build` 仅检查类型并打包前端。构建后的数据加载已归档至[阶段 04 待办](discovery/archive/tasks-2026-12-23.md#04-应用技术架构总体方向已确认)，未过滤的派生数据禁止写入 `dist/`；公开版本隔离规则见 [ADR-0013](adr/0013-data-storage-and-release-isolation.md)（当前 `Suspended`）。

### 复刻基线

```powershell
npm run verify
npm run verify:upstream  # 仅在保存了原始快照的恢复机器运行
npm run dev
```

浏览器打开 <http://localhost:4173>。例如页面内的“第〇段”链接会走历史路径，但仍应加载同一张地图页面。

本地反馈会写入 `.local-data/comments.ndjson`，该目录已被 Git 忽略；它仅用于开发验证，不能作为正式用户留言库。

### 独立案例

验证独立案例时按本案说明（如[珠峰北坡](cases/README.md)）在案例目录安装锁定依赖，执行类型检查、测试和构建。主仓检查与案例验收分开。

## 工程目录与开发管理

[分层记录决定](adr/0029-scoped-project-records.md)明确谁负责哪份信息。按[任务类型](engineering/workflow.md)读取对应段落。

| 目标 | 入口 |
| --- | --- |
| 定位问题 | [任务表](TASKS.md) · [专题原答](discovery/index.md) · [主项目资料](data/README.md) |
| 查行为和验收 | [规格与验收条件](specs/README.md) → [实际结果](specs/acceptance-checklist.md) |
| 查决策与用语 | [决策状态](adr/README.md) · [术语](glossary.md) · [经验适用范围](business-experience.md) |
| 查设计 | [设计目录](design/README.md) · [前端与交互标准](AGENTS.md#前端与交互) |

## 原始资料提取

```sh
npm run test:baseline
npm run extract:baseline
```

使用 Node.js 内置模块提取原始数据。结果位于 `.local-data/baseline-data.json`，包含原始数据、来源行号和文件 SHA-256。该文件用于后续模型设计与核对，不是正式应用数据。

## 追溯

[2026-12-17 项目报告](项目报告.md) · [原版上线设想、旧目录规划和基线统计](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/README.md#原版复刻阶段的上线安排历史记录)。历史安排不代表当前授权。
