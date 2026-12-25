# Case-01：1960 中国登山队珠峰北坡首登（独立垂直切片）

## Why：为什么做这个切片

依据主仓 [ADR-0028（案例驱动的独立垂直切片方法）](../../adr/0028-case-driven-vertical-slices.md)，大博弈通用平台不再在缺乏实证的情况下抽象通用能力，而是先用 **N 个高密度、边界极端的独立单一案例** 跑通专项技术与最舒服的前端交互，沉淀经验后再反哺主仓。

本切片（Case-01）专测以下边界维度：

| 维度 | 本切片压力点 | 要验证的核心技术 |
| --- | --- | --- |
| 空间范围 | 极小空间（约 28 km 走廊） | 高密度 172 点真实 DEM 贴地采样，彻底告别两点直线拉线 |
| 高程落差 | 极端垂直跨度（5120m → 8848m） | 3D 地形视差控制、智能防遮挡视角旋转与缩放区间锁定 |
| 时间粒度 | 极端非均匀（3–5月粗粒度 → 5.23–25 逐小时冲顶） | 连续/非线性时间轴、多色阶段分段、刷选区间严格裁切地图路线 |
| 史料严谨度 | 同代原稿 vs 晚年口述异说、缺失日期、无精确坐标点 | 1960/现代双轨高程、四级空间确定性（含 `coordinates: null`）、异说并列 |
| 古图叠加 | 1922 RGS 手绘地形图内部存在畸变 | 14 控制点 Thin Plate Spline (TPS) 非线性纠偏 + 轻量 WebP 贴图 |

**明确不做的边界**：不包含多学者权限、账号、云端数据库、全量 187 条大博弈路线，不污染主仓代码。

---

## How：如何运行与维护

### 1. 本地离线运行（0 外部网络依赖）

本切片所有底图瓦片（336 张 Esri 卫星 + AWS Terrarium DEM，`public/tiles/`）和 1922 RGS 历史图（`public/maps/`）均已本地缓存。

```powershell
npm install
npm run dev
# 浏览器访问 http://127.0.0.1:5181/
```

### 2. 本地检查命令

```powershell
npm run typecheck   # TypeScript 严格类型检查
npm test            # Vitest 数据与业务规则测试
npm run build       # 生产构建检查
```

### 3. 目录结构

```text
everest-1960-north/
├─ README.md                 # Why & How（本文件）
├─ TASKS.md                  # 本切片 C01.Q01–Q08 对齐进度与验收状态
├─ retrospective.md          # 犯错与复盘（根因与防复发规则）
├─ business-experience.md    # 可复用历史 GIS 与交互经验
├─ sources/                  # 一手核验史料原文（只读基线）
├─ public/
│  ├─ tiles/                 # 本地离线卫星 + DEM 瓦片（336 张）
│  └─ maps/                  # 1922 RGS 原图、TPS 纠偏图及 WebGL 轻量 WebP
├─ src/
│  ├─ data/                  # everest1960.ts（结构化史料）与 corridor-dem.json（172 点 DEM）
│  ├─ components/            # EverestMap / TimelineElevationBar / DetailCard
│  └─ styles.css             # 纯白克制 UI 样式
└─ tests/                    # 史料完整性与数据结构回归测试
```

### 4. 核心数据源与上游约定

- 史料唯一真源：`sources/1960-珠穆朗玛峰北坡首登-史料核验.md`（不得编造日期、坐标、文献页码；明确缺失日期 `1960-05-20`、`1960-05-29` 必须显式保留）。
- 1922 RGS 公共领域地形图与 TPS 纠偏脚本保留在离线生成流程中，WebGL 仅加载压缩后的 `1024×819` WebP 贴图以保障交互帧率。
