# 大博弈历史地图

[当前状态与下一步](TASKS.md#当前状态与下一步)列出项目进度、待决问题和授权范围。[项目报告](项目报告.md)记录 2026-12-17 的情况。

当前开发方法遵循 [ADR-0028](adr/0028-case-driven-vertical-slices.md)，以 `cases/` 下的**单案例高密度独立垂直切片**优先攻克专项技术与交互，积累多案例范式后再收敛回通用平台。远期多学者平台方向（[ADR-0019](adr/0019-scholar-platform.md)，Cloudflare 与 `gis.606935.xyz`）当前置为 `Suspended`，按需恢复。

本仓保留原版复刻基线，并在独立目录开发新应用。原版保留地图数据、分期路径、图层与交互，已断开旧反馈库。

## 目录

- `upstream/`：原始线上快照和校验信息，只读保留。原始快照因含旧反馈服务连接而被 Git 忽略，只留在恢复机器作核对证据。
- `site/`：本地可运行页面。它保留原有地图和界面；旧反馈连接已移除。
- `scripts/serve.mjs`：零依赖本地服务器，兼容历史分期路径，并接收本地测试留言。
- `scripts/verify.mjs`：检查复刻页面仍含原有地图内容，同时确认不会再访问旧反馈库。
- `src/`、`shared/`：新应用的界面与共享历史业务模块。
- `cases/`：按 [ADR-0028](adr/0028-case-driven-vertical-slices.md) 独立运行的单案例高密度垂直切片（各自维护独立 `package.json` 与离线资产，不污染主仓 `src/` 构建；首案见 [cases/everest-1960-north/](cases/everest-1960-north/README.md)）。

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

## 原版复刻阶段的上线安排（历史记录）

以下仅记录原版复刻方案。正式平台使用 `gis.606935.xyz`。云账号和代码主仓的管理归属待定。

1. 首版不改页面与内容，只替换托管和反馈基础设施。
2. 新的反馈服务要建立在作者最终掌控的 Cloudflare 环境中，旧留言不导入。
3. 作者的 GitHub 仓库是代码主仓；`606935.xyz` 子域名只作为过渡发布地址。
4. 通过页面、历史分期路径、图层/搜索/时间筛选和反馈提交后，才进入正式 Cloudflare 发布。

## 工程目录与开发管理（2026-12-14）

已确认采用分模块的仓库结构，参考 [lure-journal-midterm](https://github.com/Abrahamcjw/lure-journal-midterm) 的开发管理方式。现有复刻基线继续有效。

| 项目资源 | 职责 |
| --- | --- |
| [AGENTS.md](AGENTS.md) | 通用规则和各任务的必读文件 |
| [TASKS.md](TASKS.md) | 阶段任务与检查结果 |
| [glossary.md](glossary.md) | 术语 |
| [business-experience.md](business-experience.md) | 已识别的业务知识和设计经验 |
| [discovery/](discovery/README.md) | 产品、历史研究与技术探索 |
| [engineering/](engineering/README.md) | 开发流程与工程规范 |
| [adr/](adr/README.md) | 重要决策 |
| [specs/](specs/README.md) | 具体需求与验收条件 |
| [design/](design/README.md) | 界面、制图及技术设计 |
| upstream/、site/ | 原始快照记录、可运行复刻基线 |
| [data/](data/README.md) | 历史、空间、文献及多语言资料 |
| scripts/ | 本地服务、数据处理及检查 |
| [tests/](tests/README.md) | 自动测试 |

计划中的完整目录结构（尚未启用的代码目录随开发建立）：

```text
AGENTS.md
README.md
TASKS.md
glossary.md
business-experience.md
discovery/
  README.md
  inbox.md
  index.md
  topics/
  archive/
engineering/
  README.md
  workflow.md
  coding-standards.md
  module-design.md
  review.md
  testing.md
  risk-management.md
  retrospective.md
adr/
specs/
design/
upstream/
site/
data/
  historical/
  spatial/
  references/
  locales/
src/
  views/
    desktop/
    mobile/
  components/
  map/
  ui/
    desktop/
    mobile/
  platform/
    viewport/
    input/
    capabilities/
  state/
  api/
  styles/
shared/
server/
public/
migrations/
scripts/
tests/
.github/
  workflows/
.gitignore
.gitattributes
package.json
```

### 探索与工程管理（2026-12-15）

依据 [ADR-0003](adr/0003-discovery-and-engineering.md)，新想法记录于 Discovery，成熟问题进入 TASKS.md 的决策队列。工程规则由 Engineering 管理。正式提问和阶段回顾按[提问规范](discovery/question-protocol.md)执行。

具体专项技术与交互按 [ADR-0028](adr/0028-case-driven-vertical-slices.md) 通过 `cases/` 下的单案例独立垂直切片验证，用户亲自操作后确认（见[垂直切片工作流](engineering/workflow.md)）。早期独立原型机制 [ADR-0025](adr/0025-technical-prototype-evaluation.md) 与 [ADR-0026](adr/0026-demo-version-retention.md) 已由 ADR-0028 替代（`Superseded`），历史阶段 04 记录归档见 [tasks-2026-12-23.md](discovery/archive/tasks-2026-12-23.md#04-应用技术架构总体方向已确认)。

### 前端子目录分工

依据 [ADR-0002](adr/0002-adaptive-multi-layout.md)（当前 `Suspended`，待通用平台收敛期恢复），远期通用 Web 应用采用 PC 与移动端两套布局，共用数据和业务模块。

| 目录 | 职责 |
| --- | --- |
| `src/views/desktop/` | PC 页面布局、导航及视图组合 |
| `src/views/mobile/` | 移动端页面布局、导航及视图组合 |
| `src/ui/desktop/` | PC 专用交互组件 |
| `src/ui/mobile/` | 移动端专用交互组件 |
| `src/ui/`、`src/components/` | 公共界面基础组件及可复用业务组件 |
| `src/map/` | 地图引擎封装、图层及制图逻辑 |
| `src/platform/viewport/` | 可用视口、安全区域、屏幕方向及虚拟键盘适配 |
| `src/platform/input/` | 鼠标、键盘、触控与滚动兼容 |
| `src/platform/capabilities/` | 浏览器能力检测及兼容处理 |
| `src/state/` | 共享应用状态及视图联动 |
| `src/api/` | 统一业务接口及数据访问 |

表中目录按需建立，具体文件以所查版本为准。电脑与移动端共用网页应用，分别设计布局。浏览器最低版本与真机兼容性待验证。见[终端兼容与布局](adr/0012-device-compatibility-and-layout.md)。

[前端架构](adr/0010-frontend-architecture.md)采用 React 框架和 Zustand 状态管理库。[研究组件](adr/0011-research-visualization-components.md)已确定总体方案，具体版本与通用界面组件库待选。[地图引擎](adr/0008-map-engine-and-cartography.md)优先评估 MapLibre GL JS，使用同一批原版数据与 Leaflet 对照验收，通过后再正式替换。

基线 HTML 为 [site/index.html](site/index.html)，本轮固定参考版本为 `b67eb22ed080363bb19986bfa6769d52c1e20108`。静态解析识别出 187 条路线（142 + 19 + 26）、144 个地标（87 + 31 + 26）、509 条路线节点、309 条全球同期事件、22 个边界图层地理要素及 6 个历史分期。上述为原始记录数，未作历史对象去重。提供简体中文、繁体中文、英文及俄文选项，俄文历史内容仅覆盖部分记录。

空间数据遵循 [ADR-0004](adr/0004-gis-data-standards.md)。默认用 GeoJSON 交换，WGS 84 十进制度经度在前、纬度在后。保留原始空间资料，分别管理存储、交换和渲染。初期零新增服务费用。[Q18.01](specs/research-workflow.md#q18-01) 已确认 D1、R2 和 Workers 的分工。服务端和数据迁移进度见[当前状态](TASKS.md#当前状态与下一步)。

## 原始资料提取

```sh
npm run test:baseline
npm run extract:baseline
```

使用 Node.js 内置模块提取原始数据。结果位于 `.local-data/baseline-data.json`，包含原始数据、来源行号和文件 SHA-256。该文件用于后续模型设计与核对，不是正式应用数据。

### 前端技术架构

主仓已安装 React、严格模式 TypeScript、Vite、Zustand、Ajv、MapLibre GL JS、Vitest、Playwright 和 Biome。具体版本见 [package-lock.json](package-lock.json)。共享业务模块独立于界面框架。保留 Node.js 基线测试。TanStack Query 已由 [ADR-0010](adr/0010-frontend-architecture.md) 确认，尚未接入。
