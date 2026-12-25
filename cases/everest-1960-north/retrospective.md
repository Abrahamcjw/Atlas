# Case-01 犯错与复盘（Retrospective）

按主仓 [engineering/retrospective.md](../../大博弈/engineering/retrospective.md) 规则，记录本切片开发与试用中真实踩过的坑、发生条件、根因、解决办法及预防措施，避免在后续切片和通用平台重复犯错。

---

## 1. MapLibre v5 被 Vite 排除预打包导致构造函数崩溃

- **发生条件**：2026-12-23，在 `vite.config.ts` 中沿用旧经验设置 `optimizeDeps.exclude: ['maplibre-gl']`。
- **现象**：浏览器报错 `SyntaxError: does not provide an export named 'default'`，改命名导入后又报 `TypeError: maplibregl.Map is not a constructor`。
- **根因**：MapLibre GL JS v5 的分包为 UMD 格式，Vite 开发态必须经过 esbuild 预打包转换为 ESM 才能正确导出。
- **解决**：移除 `optimizeDeps.exclude`，并使用 `import * as maplibregl from 'maplibre-gl'`。
- **预防**：升级或引入地图引擎后，第一时间在真实浏览器跑通实例化与控制台零报错检查，不盲抄旧项目的 `vite.config.ts`。

## 2. `backdrop-filter` + 8MB 未压缩 PNG 导致本地离线地图拖拽旋转卡死

- **发生条件**：2026-12-23，本地离线瓦片已就绪，但旋转/倾斜 3D 地图时明显卡顿甚至假死。
- **根因**：
  1. 同时把 `rgs-1922-everest-tps.png`（7.91 MB，`2200×1760`）和 `rgs-1922-everest-north.jpg`（3.74 MB，`3840×3084`）作为 WebGL `image` 纹理加载，显存解压后超过 60 MB；
  2. 悬浮卡片使用 `backdrop-filter: blur(8px)` 覆盖在实时 WebGL `<canvas>` 上，Windows Chromium 每帧触发昂贵的 GPU→CPU 读回；
  3. 高 DPI（`devicePixelRatio > 1`）+ 默认 3D Terrain RTT 贴图导致填充率翻倍。
- **解决**：WebGL 叠加贴图统一压缩为 `1024×819` WebP（约 200 KB），全站移除覆盖在地图上的 `backdrop-filter`，固定 `pixelRatio: 1`，默认 2D+山影、按需开启 3D。
- **预防**：制定 WebGL 性能红线——历史图贴图不得直接喂原图给 WebGL（上限 ≤ 500 KB / 1024px 级），地图上方浮层严禁使用 `backdrop-filter`。

## 3. 事件选中与地点选中耦合导致不同时间事件误高亮

- **发生条件**：2026-12-23，点击 `05-24 ~19:00`（8700m 留守）或 `05-25 天亮后`（8700m 会合）。
- **现象**：两个不同时间的事件卡片同时被高亮，动画响应不匹配。
- **根因**：状态层只存了 `selectedNodeId`（地点），未独立跟踪 `selectedEventId`（事件），导致共享同一地点锚点的多个事件无法区分。
- **解决**：将 `selectedEventId` 与 `selectedNodeId` 拆分为独立状态。
- **预防**：任何时空地图应用，**事件身份（Event ID）与空间地点身份（Place/Node ID）必须解耦**，多事件可指向同一地点，但选中高亮与时间状态以事件为准。

## 4. 8700m 高海拔 3D 视差把目标标点顶出视口

- **发生条件**：2026-12-23，在 3D 地形模式下对 8500m–8848m 节点执行 `flyTo({ pitch: 68 })`。
- **现象**：目标标点被山体高度抬升到屏幕最顶端边缘，甚至被顶部胶囊栏遮挡。
- **根因**：`flyTo` 的中心点按海平面投影计算，在 8700m 高程 + 68° 大倾角下产生巨大垂直视差，且未考虑山体背面遮挡和当前缩放区间。
- **解决**：先调低倾角并增加视口 padding；进一步在 `C01.Q06` 中引入基于 `lure-journal-midterm` 的缩放区间锁定 + 3D 山体背面自动旋转逻辑。
- **预防**：高程落差 > 2000m 的 3D 场景禁止写死固定 `bearing / pitch / zoom` 的单一 `flyTo`。

## 5. 1922 RGS 古图峰顶控制点标在文字上而非山脊顶点，导致峰顶偏移约 600m

- **发生条件**：2026-12-23，为 1922 RGS 手绘地形图编写 14 点 TPS 纠偏脚本时。
- **现象**：四角和周边冰川基本对准，但珠峰顶峰在纠偏后反而偏离真实山顶。
- **根因**：`Mt. Everest` 控制点误选在图面文字 `MT. EVEREST` 附近 `(1760, 1795)`，而图上实际绘制的黑色山脊尖端在其东南侧约 60px（对应实地约 600m），TPS 把文字硬拉到了真实峰顶坐标上。
- **解决**：纳入 `C01.Q07`，基于像素网格图 `rgs_grid.jpg` 重新拾取真实黑色山脊尖端像素并重算 TPS。
- **预防**：手绘古图打 GCP（地面控制点）时，**绝对禁止以地名文字中心代替代替地形要素中心**，必须放大网格核对山峰符号/河谷交汇点的真实像素，并在叠图后逐点复核峰顶残差。

## 6. 固定底栏遮挡 MapLibre 原生控件

- **发生条件**：2026-12-23，底部时间轴使用 `position: fixed; bottom: 0` 覆盖在全屏地图容器上。
- **现象**：地图底部 137px 及右下角缩放/指南针按钮被底栏盖住，显示不全。
- **解决**：将根容器改为 `display: flex; flex-direction: column`，上方 `.map-stage { flex: 1; min-height: 0 }` 与下方 `.timeline-dock { flex-shrink: 0 }` 物理分区，互不遮挡。
- **预防**：常驻底栏/侧栏优先用 Flex/Grid 物理划分视口，不用 `position: fixed` 盖住地图原生控件区域。

## 7. 未先对齐前端组件/参考基准就批量产出 5 套 UI，全部返工

- **发生条件**：2026-12-23，未与用户对齐参考网站（`oldmapsonline.org`、Forensic Architecture、`TimelineBar`）及组件术语，直接输出 5 套独立 HTML 原型。
- **现象**：5 套全部不通过，丢失了地图全量点区、时间轴弱于大博弈原版、色块与下划线泛滥。
- **根因**：偷懒跳过参考拆解与组件对齐，且用简化数据做演示导致核心需求不可验证。
- **解决**：删除全部 5 套原型；先用用户发来的 7 张术语表锁定 `C01.Q04`，后续所有前端方案先出 HTML 示意图对齐后再写业务代码。
- **预防**：**前端改造前必须先对齐组件术语与参考基准，并用可交互 HTML 示意图确认，禁止闭门造车直接交终稿。**

## 8. 重构地图时写错本地瓦片目录名导致 3D 高程与卫星底图失效

- **发生条件**：2026-12-24，重构 `EverestMap.tsx` 时未核对 `public/tiles/` 实际子目录名，把已存在的 `/tiles/dem/` 和 `/tiles/sat/` 写成了 `/tiles/terrarium/` 和 `/tiles/esri/`。
- **现象**：3D 地形高程与 `z9–z13` 卫星底图加载不到真实图片，Vite 返回 HTML 回退触发 MapLibre `[object DOMException]`，且默认开了 2D 模式。
- **解决**：将新采的 `z14–z15` 卫星瓦片合并入 `public/tiles/sat/`，修正 `EverestMap.tsx` 路径为 `/tiles/sat/{z}/{x}/{y}.jpg` 和 `/tiles/dem/{z}/{x}/{y}.png`，拆分为 `dem_terrain` 与 `dem_hillshade` 两个独立 `raster-dem` 源，并默认开启 3D 地形。
- **预防**：修改瓦片路径前必须先 `ls public/tiles/` 核对实际目录结构，且浏览器验收时遇到任何 MapLibre `DOMException` 必须立刻排查图片解码失败的瓦片 URL，不得放过。
