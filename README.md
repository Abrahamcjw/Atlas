# 大博弈历史地图

[当前主线](TASKS.md#当前状态与下一步) · [珠峰案例](cases/everest-1960-north/README.md) · [AI 工作入口](AGENTS.md) · [分版本验收](specs/acceptance-checklist.md)

保留原版历史地图，按 [ADR-0028](adr/0028-case-driven-vertical-slices.md) 在独立案例中验证研究操作，再把经过跨案例验证的能力提取到公共模块。多学者平台、多人权限和部署方向暂缓。

## 目录

| 位置 | 职责 |
| --- | --- |
| `cases/` | 每个案例有独立任务、史料、运行代码、离线资源和测试 |
| `data/`、`upstream/`、`site/` | [主项目资料](data/README.md)、只读快照记录和本地复刻页面。原始快照只在恢复机器保存 |
| `shared/`、`src/`、`server/`、`migrations/` | 共享历史业务、主应用、服务与数据库迁移 |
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

以[珠峰本地说明](cases/everest-1960-north/README.md)为准。在对应案例目录安装锁定依赖并执行类型检查、测试和构建。主仓测试与独立案例的验证范围分开。

## 工程目录与开发管理（2026-12-14）

[分层记录决定](adr/0029-scoped-project-records.md)明确谁负责哪份信息。按[任务类型](engineering/workflow.md)读取对应段落。

| 目标 | 入口 |
| --- | --- |
| 找到当前问题 | [主线](TASKS.md) → 目标案例任务 → [专题原答](discovery/index.md) |
| 查行为和验收 | [规格与验收条件](specs/README.md) → [实际结果](specs/acceptance-checklist.md) |
| 查跨案例约束 | [决策状态](adr/README.md) · [术语](glossary.md) · [经验适用范围](business-experience.md) |
| 查设计 | [设计目录](design/README.md) · [前端与交互参考](https://github.com/Abrahamcjw/open-ui) |

## 原始资料提取

```sh
npm run test:baseline
npm run extract:baseline
```

使用 Node.js 内置模块提取原始数据。结果位于 `.local-data/baseline-data.json`，包含原始数据、来源行号和文件 SHA-256。该文件用于后续模型设计与核对，不是正式应用数据。

## 追溯

[2026-12-17 项目报告](项目报告.md) · [原版上线设想、旧目录规划和基线统计](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/README.md#原版复刻阶段的上线安排历史记录)。历史安排不代表当前授权。
