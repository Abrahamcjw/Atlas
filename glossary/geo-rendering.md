# 空间数据与地图渲染

[检索与维护](../glossary.md) · 用“依据”核对原文与当前实现。例子用于解释概念，验收结论另查[分版本记录](../specs/acceptance-checklist.md)。

<a id="geo.gis"></a>

### GIS（地理信息系统）

范围　空间数据与地图渲染

别名　GIS、地理信息系统

速查　把空间位置与属性联系起来，用于组织、分析和表达地理资料的方法与工具。

#### 实例

问一条商路经过哪些地区，先说明采用哪个年代的边界。现代行政区只能回答另一个问题。

#### 依据

[ADR-0004](../adr/0004-gis-data-standards.md) · [旧表 13](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L13)

<a id="geo.feature"></a>

### Feature（地理要素）

范围　空间数据与地图渲染

别名　Feature、地理要素

速查　带属性与几何字段的地理记录。交换模型允许几何为空，仍可保留可查的身份和属性。

#### 实例

核对无坐标地点导出再导入后，名称和来源仍能查到。不要给它填入经纬度零点。

#### 依据

[ADR-0004](../adr/0004-gis-data-standards.md) · [旧表 14](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L14)

<a id="geo.geometry"></a>

### Geometry（几何）

范围　空间数据与地图渲染

别名　Geometry、几何

速查　用坐标表示点、线、面或其组合。几何描述位置和形状，证据决定可以赋予它的历史含义。

#### 实例

同一条折线可以表达计划路径或示意连线。导出时连同用途和定位依据一起检查。

#### 依据

[ADR-0004](../adr/0004-gis-data-standards.md) · [旧表 15](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L15)

<a id="geo.layer"></a>

### Layer（图层）

范围　空间数据与地图渲染

别名　图层开关、Layer、图层

速查　地图上能按规则组织、开关或绘制的一组内容。业务分组和渲染引擎图层未必一一对应。

#### 实例

一条商路的线条、文字和高亮可以分开绘制。统计路线时只算一次。

#### 依据

[ADR-0004](../adr/0004-gis-data-standards.md) · [旧表 16](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L16)

<a id="geo.source"></a>

### Source（数据源）

范围　空间数据与地图渲染

别名　地图数据源、Source、数据源

速查　地图组件读取地理要素或影像的输入。做文献考证时另查史料来源与版本。

#### 实例

更换底图地址影响显示。研究者引用的地图版本及图页应继续跟随研究记录。

#### 依据

[ADR-0004](../adr/0004-gis-data-standards.md) · [旧表 17](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L17)

<a id="geo.geojson"></a>

### GeoJSON（地理 JSON）

范围　空间数据与地图渲染

别名　GeoJSON、地理 JSON

速查　项目默认按 RFC 7946 用 GeoJSON 交换空间要素。正式存储结构和地图绘制格式可另选。

#### 实例

导出一条多地点事件，再读回要素标识及全部位置。若拆成多个无关联事件，即使每个点都能显示，事件计数也会失真。

#### 依据

[ADR-0004](../adr/0004-gis-data-standards.md) · [规格 geometry-exchange](../specs/geometry-exchange.md) · [旧表 79](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L79)

<a id="geo.crs"></a>

### CRS（Coordinate Reference System，坐标参考系）

范围　空间数据与地图渲染

别名　CRS、Coordinate Reference System、坐标参考系

速查　坐标参考系说明一组数字怎样对应地球上的位置。原资料依据不足时，参考系应保留为未知。

#### 实例

接收一份只写横纵数值的旧表时，先找图例、测量说明和单位。试画后恰好落在附近，也不足以认定原表使用了哪个参考系。

#### 依据

[ADR-0004](../adr/0004-gis-data-standards.md) · [规格 geometry-exchange](../specs/geometry-exchange.md) · [旧表 80](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L80)

<a id="geo.axis-order"></a>

### WGS 84 / OGC CRS84

范围　空间数据与地图渲染

别名　WGS84、CRS84、WGS 84、OGC CRS84

速查　项目按 WGS 84 地理坐标交换，采用 OGC CRS84 的经度在前、纬度在后顺序。

#### 实例

大不里士的经度 46.3 和纬度 38.07 调换后仍在合法范围。按原字段核对交换数组，再检查地图调用处有没有重复调换。

#### 依据

[ADR-0004](../adr/0004-gis-data-standards.md) · [规格 geometry-exchange](../specs/geometry-exchange.md) · [旧表 81](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L81)

<a id="geo.bbox"></a>

### Bounding Box（外包矩形，bbox）

范围　空间数据与地图渲染

别名　bbox、Bounding Box、外包矩形

速查　外包矩形用一组边界值概括要素覆盖的空间范围，适合初步查找，还需用实际几何判断相交。

#### 实例

一条绕城的弧形路线，其外包矩形可能覆盖城心。先用矩形找出候选，再查路线各段是否穿过城区，避免把绕行写成进城。

#### 依据

[ADR-0004](../adr/0004-gis-data-standards.md) · [规格 geometry-exchange](../specs/geometry-exchange.md) · [旧表 82](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L82)

<a id="geo.derived"></a>

### Derived Geometry（派生几何）

范围　空间数据与地图渲染

别名　Derived Geometry、派生几何

速查　派生几何由原始研究几何经转换、简化或渲染产生。应能识别原件和处理方法，方便重新生成。

#### 实例

缩小地图后河湾消失，可对照原始折点和简化参数。若原件仍有河湾，先调整显示副本，再判断是否有必要修订研究资料。

#### 依据

[ADR-0004](../adr/0004-gis-data-standards.md) · [规格 geometry-exchange](../specs/geometry-exchange.md) · [旧表 83](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L83)

<a id="geo.exchange"></a>

### 交换几何

范围　空间数据与地图渲染

别名　—

速查　交换几何是按目标格式生成的副本。原坐标和次序另存，无法可靠转换时可保留空几何和原因。

#### 实例

路线只记有一个位置时，保留路线和来源，交换副本将几何置空并说明无法成线。复制同一个点拼成两点会掩盖资料缺口。

#### 依据

[ADR-0004](../adr/0004-gis-data-standards.md) · [规格 geometry-exchange](../specs/geometry-exchange.md) · [旧表 84](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L84)

<a id="geo.unresolved"></a>

### 暂缓落点

范围　空间数据与地图渲染

别名　—

速查　地标的位置依据、参考系、轴序或数值待核时，获准文字仍可检索，暂不参加地图定位、计数和空间筛选。

#### 实例

用地名检索后再按区域筛选。若文字可查却没有地图落点，先看坐标复核状态，切勿用同名城市中心补点来凑齐两边数量。

#### 依据

[ADR-0004](../adr/0004-gis-data-standards.md) · [规格 geometry-exchange](../specs/geometry-exchange.md) · [旧表 85](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L85)

<a id="geo.vertices"></a>

### 路线折点与折点候选

范围　空间数据与地图渲染

别名　—

速查　折点含路线两端。同一父路线内经纬度都与途经记录完全相等的折点可列为候选，仍需证据确认。

#### 实例

路线去程和回程经过同一坐标时，列出该快照下两个折点序号。先查途经记录的叙述顺序和日期，证据不足就保留两项。

#### 依据

[ADR-0004](../adr/0004-gis-data-standards.md) · [规格 geometry-exchange](../specs/geometry-exchange.md) · [旧表 86](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L86)

<a id="geo.geopackage"></a>

### GeoPackage（地理数据包）

范围　空间数据与地图渲染

别名　GeoPackage、地理数据包

速查　GeoPackage 可把空间数据装入便于离线携带的文件，项目仅将它列为交换方案候选。

#### 实例

评估离线交接时，选含多位置事件、中文地名和无定位对象的小样本，导出后在另一工具读回，逐项核对标识、文字和几何。

#### 依据

[ADR-0004](../adr/0004-gis-data-standards.md) · [旧表 87](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L87)

<a id="geo.mvt"></a>

### MVT（Mapbox Vector Tile，矢量瓦片） / PMTiles（单文件瓦片归档格式）

范围　瓦片格式与归档

别名　MVT、PMTiles、Mapbox Vector Tile、矢量瓦片、单文件瓦片归档格式

速查　MVT 编码分块显示的矢量要素，PMTiles 把瓦片归档到单个文件。两者均为候选，研究原件另存。

#### 实例

一条路线跨越三块瓦片时，抽查接缝处有无断线，并用对象标识回查完整路线。若直接按瓦片内的几何片段计数，就会重复。

#### 依据

[ADR-0004](../adr/0004-gis-data-standards.md) · [旧表 88](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L88)

<a id="geo.engine"></a>

### Map Engine（地图引擎）

范围　空间数据与地图渲染

别名　Map Engine、地图引擎

速查　地图引擎负责绘制地图和控制相机。项目优先评估 MapLibre GL JS，正式替换仍取决于比较测试。

#### 实例

选同一批密集路线和多语标注，在相同设备、视野与操作顺序下比较缩放、点击和文字遮挡。分别记录功能差异与响应时间。

#### 依据

[ADR-0008](../adr/0008-map-engine-and-cartography.md) · [旧表 125](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L125)

<a id="geo.logical-layer"></a>

### Logical Layer（逻辑图层） / Style Layer（样式图层）

范围　空间数据与地图渲染

别名　Logical Layer、逻辑图层、Style Layer、样式图层

速查　逻辑图层按研究含义归集要素，样式图层规定引擎如何绘制。一组业务对象可以对应多条绘制规则。

#### 实例

一条商路分别绘制外描边、线芯和名称。试关闭商路逻辑图层，若地图仍残留名称，检查三条样式规则是否都归入同一业务组。

#### 依据

[ADR-0008](../adr/0008-map-engine-and-cartography.md) · [旧表 126](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L126)

<a id="geo.layer-group"></a>

### Layer Group（图层组） / Thematic Preset（专题预设）

范围　空间数据与地图渲染

别名　Layer Group、图层组、Thematic Preset、专题预设

速查　图层组组织可共同操作的图层，专题预设记录研究所需的图层组合。预设由项目定义，不能假定引擎自带。

#### 实例

为驿路研究试配路线、驿站和河流三层，再切换到边界专题。返回时核对哪些开关按预设恢复，哪些属于临时调整。

#### 依据

[ADR-0008](../adr/0008-map-engine-and-cartography.md) · [旧表 127](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L127)

<a id="geo.basemap"></a>

### Basemap（底图） / Thematic Layer（专题图层）

范围　空间数据与地图渲染

别名　Basemap、底图、Thematic Layer、专题图层

速查　底图提供地形、河网等地理背景，专题图层承载本次研究的历史要素。两者应能分别管理和查证。

#### 实例

将现代道路底图换成地形背景，检查历史商路的来源、年份和几何是否保持。现代道路恰好重合时，也需另查古道的走向依据。

#### 依据

[ADR-0008](../adr/0008-map-engine-and-cartography.md) · [旧表 128](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L128)

<a id="geo.tile"></a>

### Raster Tile（栅格瓦片） / Vector Tile（矢量瓦片）

范围　瓦片绘制

别名　Raster Tile、栅格瓦片、Vector Tile、矢量瓦片

速查　栅格瓦片传输已绘好的像素，矢量瓦片传输可按规则绘制的要素。选型要看原图保真和样式调整需求。

#### 实例

影印古图需保留纸张纹理与手写注记，可试用栅格。若要按路线年代重设颜色，可试用含相应属性的矢量瓦片并核对缺失字段。

#### 依据

[ADR-0008](../adr/0008-map-engine-and-cartography.md) · [旧表 129](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L129)

<a id="geo.wmts"></a>

### WMTS（Web Map Tile Service，网络地图瓦片服务） / TileJSON（瓦片元数据格式）

范围　空间数据与地图渲染

别名　TileJSON、WMTS、Web Map Tile Service、网络地图瓦片服务、瓦片元数据格式

速查　WMTS 规定如何请求地图瓦片，TileJSON 描述瓦片来源及可用范围等信息。项目尚未选定具体供应方案。

#### 实例

评估候选底图时，先核对服务的瓦片矩阵、覆盖范围与缩放级别，再抽查边缘位置。超出覆盖范围造成的空白应与请求失败分开记录。

#### 依据

[ADR-0008](../adr/0008-map-engine-and-cartography.md) · [旧表 130](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L130)

<a id="geo.dem"></a>

### DEM（Digital Elevation Model，数字高程模型）

范围　空间数据与地图渲染

别名　DEM、Digital Elevation Model、数字高程模型

速查　数字高程模型以空间采样描述地形高度。现代模型读数与史料所载实测值须分开保存和解释。

#### 实例

复核山口高差时，记下采样坐标、模型版本、分辨率和垂直基准。若坡向与行记相反，先查点位和采样条件，再讨论史料差异。

#### 依据

[ADR-0008](../adr/0008-map-engine-and-cartography.md) · [旧表 131](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L131)

<a id="geo.dsm"></a>

### DSM（Digital Surface Model，数字表面模型）

范围　空间数据与地图渲染

别名　DSM、Digital Surface Model、数字表面模型

速查　数字表面模型表达含林冠、建筑等覆盖物的表面高度。候选的 Copernicus DEM 属于这一类。

#### 实例

旧城地面与现代模型读数相差数米时，可查采样格是否覆盖屋顶或林冠。若表面覆盖情况不明，保留疑点，避免直接解释为地面抬升。

#### 依据

[ADR-0008](../adr/0008-map-engine-and-cartography.md) · [旧表 132](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L132)

<a id="geo.vertical-datum"></a>

### Vertical Datum（垂直基准）

范围　空间数据与地图渲染

别名　Vertical Datum、垂直基准

速查　垂直基准规定高度以什么参考面为起点。高程同样用米表示，也可能采用不同基准，转换规则尚待设计。

#### 实例

一份数据给椭球高，另一份只写海拔。先查测量说明、参考面及可用转换依据，无法统一时分别列值，暂缓计算精确高差。

#### 依据

[ADR-0008](../adr/0008-map-engine-and-cartography.md) · [旧表 133](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L133)

<a id="geo.terrain"></a>

### Terrain Rendering（三维地形渲染，2.5D）

范围　空间数据与地图渲染

别名　Terrain Rendering、三维地形渲染、2.5D

速查　三维地形渲染用高程起伏表现地表，沿用二维地图的历史资料。它可辅助观察地势，无法还原完整历史场景。

#### 实例

用同一路线在平面和倾斜地形中对照，检查节点身份与坐标。若山脊挡住一段路线，改变相机位置复查，别把遮挡认作史料缺段。

#### 依据

[ADR-0008](../adr/0008-map-engine-and-cartography.md) · [旧表 134](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L134)

<a id="geo.exaggeration"></a>

### Terrain Exaggeration（地形夸张）

范围　空间数据与地图渲染

别名　Terrain Exaggeration、地形夸张

速查　地形夸张按比例放大或缩小显示的起伏，便于观察地貌。真实高程记录及研究计算应保持原值。

#### 实例

把夸张倍数从一倍调到两倍，比较两处山口的读数与高差。画面可变得更陡，若导出高度也翻倍，就要排查显示参数是否混入数据。

#### 依据

[ADR-0008](../adr/0008-map-engine-and-cartography.md) · [旧表 135](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L135)

<a id="geo.variables"></a>

### Visual Variables（视觉变量）

范围　空间数据与地图渲染

别名　Visual Variables、视觉变量

速查　颜色、大小、形状和线型是可编码研究属性的视觉变量。选用时要让读者能辨明类别、顺序或数量。

#### 实例

若实线表示有文献支持、虚线表示推定，可用同色绘制两段路线检查差异是否仍清楚。再看选中效果会不会遮掉虚线间隔。

#### 依据

[ADR-0008](../adr/0008-map-engine-and-cartography.md) · [旧表 136](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L136)

<a id="geo.hierarchy"></a>

### Visual Hierarchy（视觉层次）

范围　空间数据与地图渲染

别名　Visual Hierarchy、视觉层次

速查　视觉层次安排底图、专题要素与当前选择的醒目程度，帮助读者先找到研究重点，再辨认周围背景。

#### 实例

在道路密集的城市选中一条历史路线，缩小截图观察最先看见什么。若现代道路比目标更醒目，可先降低背景对比度再复查。

#### 依据

[ADR-0008](../adr/0008-map-engine-and-cartography.md) · [旧表 137](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L137)

<a id="geo.thematic"></a>

### Thematic Mapping（专题制图）

范围　空间数据与地图渲染

别名　Thematic Mapping、专题制图

速查　专题制图围绕明确的研究问题选择对象、范围和符号，让读者能从地图辨认所讨论的历史现象。

#### 实例

研究商道变迁时，先写明比较的时段和路线口径，再决定如何区分已通行与仅计划的道路。两种状态画成同一种线容易误导。

#### 依据

[ADR-0008](../adr/0008-map-engine-and-cartography.md) · [旧表 138](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L138)

<a id="geo.generalization"></a>

### Cartographic Generalization（地图综合）

范围　空间数据与地图渲染

别名　Cartographic Generalization、地图综合

速查　地图综合根据比例尺和用途取舍、简化显示细节。研究几何独立保留，便于放大后回查原始形态。

#### 实例

缩小河网时可以简化弯曲，但要抽查渡口与河流的相对位置。若简化使渡口看似远离河道，调整显示规则并保留原折点。

#### 依据

[ADR-0008](../adr/0008-map-engine-and-cartography.md) · [旧表 139](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L139)

<a id="geo.scale"></a>

### Scale-dependent Rendering（比例尺相关渲染）

范围　空间数据与地图渲染

别名　Scale-dependent Rendering、比例尺相关渲染

速查　比例尺相关渲染按当前显示级别控制图层、符号和文字的显隐或样式，减少不同尺度下的拥挤。

#### 实例

在驿站名称刚好出现的级别上下各缩放一次，分别记录点符号和文字。若仅文字隐藏，仍应能从资料中查到该站。

#### 依据

[ADR-0008](../adr/0008-map-engine-and-cartography.md) · [旧表 140](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L140)

<a id="geo.legend"></a>

### Legend（图例）

范围　空间数据与地图渲染

别名　Legend、图例

速查　图例解释地图上符号与研究含义的对应关系。图例和绘制样式应共用定义，避免同一符号出现两种解释。

#### 实例

把未完成计划的样式由虚线换成点线后，逐一对照图例、地图样本和专题切换后的显示。若图例仍画虚线，就可能误读线路状态。

#### 依据

[ADR-0008](../adr/0008-map-engine-and-cartography.md) · [旧表 141](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L141)

<a id="geo.trajectory"></a>

### Trajectory（运动轨迹） / Temporal Interpolation（时间插值）

范围　空间数据与地图渲染

别名　Trajectory、运动轨迹、Temporal Interpolation、时间插值

速查　轨迹记录位置随时间的变化。时间插值依据已知点和假设估算中间状态，估算值须与有记载的位置区分。

#### 实例

史料只写初一离城、初五抵站。演示初三位置时应说明采用何种路径和速度假设，不能把动画中的中点登记为初三到访地。

#### 依据

[ADR-0008](../adr/0008-map-engine-and-cartography.md) · [旧表 142](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L142)

<a id="geo.playback"></a>

### Spatial Playback（空间演示） / Historical-time Playback（历史时间推演）

范围　空间数据与地图渲染

别名　Spatial Playback、空间演示、Historical-time Playback、历史时间推演

速查　空间演示按沿线进度展示路线，历史时间推演依据有证据的日期推进。两种模式的进度含义各自独立。

#### 实例

两条路线都播放到一半，可能相隔数十年。要比较同日位置，先查各段的日期覆盖，缺少时间依据的片段只作空间演示。

#### 依据

[ADR-0008](../adr/0008-map-engine-and-cartography.md) · [旧表 143](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L143)

<a id="geo.georeferencing"></a>

### Georeferencing（地理配准）

范围　空间数据与地图渲染

别名　Georeferencing、地理配准

速查　地理配准建立原图像素与地理坐标之间的转换关系，使历史图像能与其他空间资料对照。

#### 实例

保存原图、控制点对及转换参数，另选未参与拟合的地标检查偏移。若图心重合而边缘偏离，应标出可用范围并查变形原因。

#### 依据

[ADR-0008](../adr/0008-map-engine-and-cartography.md) · [旧表 144](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L144)

<a id="geo.gcp"></a>

### Ground Control Point（地面控制点，GCP）

范围　空间数据与地图渲染

别名　GCP、Ground Control Point、地面控制点

速查　地面控制点把图像上的一个像素位置与参考空间中的同一地点配成一对，用于估计配准变换。

#### 实例

优先挑选两版地图都可辨认且位置稳定的地物，记录像素、坐标和识别依据。河道改线后的渡口即便同名，也要先核定位置。

#### 依据

[ADR-0008](../adr/0008-map-engine-and-cartography.md) · [旧表 145](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L145)

<a id="geo.residual"></a>

### Residual（残差）

范围　空间数据与地图渲染

别名　Residual、残差

速查　配准残差是控制点变换位置与参考位置之间的偏差。它反映所选点的拟合情况，不能代表全图历史精度。

#### 实例

控制点都在城市中心时，即使残差很小，也要在远郊找独立检查点。分区列出偏移方向、大小和单位，再决定可以比较到什么尺度。

#### 依据

[ADR-0008](../adr/0008-map-engine-and-cartography.md) · [旧表 146](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L146)

<a id="geo.overlay"></a>

### Raster Overlay（栅格叠加）

范围　空间数据与地图渲染

别名　Raster Overlay、栅格叠加

速查　栅格叠加将配准后的历史图像作为独立图层，便于与底图或研究要素对照，并保留原图的可查性。

#### 实例

逐步调整古图透明度，观察城门、河岸和道路的偏移。若各类地物都朝同一方向错开，先复核配准，再讨论实际迁移。

#### 依据

[ADR-0008](../adr/0008-map-engine-and-cartography.md) · [旧表 147](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L147)

<a id="geo.geotiff"></a>

### GeoTIFF（地理标记 TIFF）

范围　空间数据与地图渲染

别名　GeoTIFF、地理标记 TIFF

速查　GeoTIFF 可在栅格影像中携带地理定位信息，适合评估跨工具交换。项目的正式导入格式仍待选择。

#### 实例

把同一份候选影像导入两个工具，核对坐标参考系、四角坐标与像元尺寸。即使两边都能显示图像，也需检查定位信息是否读全。

#### 依据

[ADR-0008](../adr/0008-map-engine-and-cartography.md) · [旧表 148](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L148)

<a id="geo.extent"></a>

### Viewport（地图视野） / Camera（地图相机）

范围　空间数据与地图渲染

别名　视野、相机、Camera、地图视口与视野、Viewport、地图视野、地图相机

速查　地图视野是当前可见的地理范围，相机用中心、缩放、朝向和倾角等描述画面。视口则指渲染容器。

#### 实例

保持相机参数不动，展开侧栏使地图容器变窄，比较前后的可见范围。再核对已提交的空间条件，普通浏览不应悄悄改写查询。

#### 依据

[ADR-0008](../adr/0008-map-engine-and-cartography.md) · [旧表 149](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L149)

<a id="geo.event-group"></a>

### Event Group（事件组）

范围　空间数据与地图渲染

别名　Event Group、事件组

速查　事件组按资料中的分组依据组织多项事件。组内成员是否存在因果、传播或移动关系，需要另查证据。

#### 实例

同一次远征下归有两次谈判，先核对分组出处和各自日期。若没有使者行程或文书往来证据，地图上不要自动画出传播箭头。

#### 依据

[ADR-0008](../adr/0008-map-engine-and-cartography.md) · [旧表 150](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L150)

<a id="geo.auxiliary"></a>

### Auxiliary Layer（辅助图层）

范围　空间数据与地图渲染

别名　Auxiliary Layer、辅助图层

速查　辅助图层用于临时定位、提示或高亮。它生成的标记、连线和轮廓应与正式历史几何分开管理。

#### 实例

临时连起两个待比较的地点，再结束比较并导出研究资料。检查连线已经移除、导出内容没有新增路线，两处地标仍保留原坐标。

#### 依据

[ADR-0008](../adr/0008-map-engine-and-cartography.md) · [旧表 151](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L151)

<a id="geo.geometry-types"></a>

### Point / MultiPoint / LineString / Polygon / MultiPolygon（点 / 多点 / 线 / 多边形 / 多多边形）

范围　空间数据与地图渲染

别名　线串、Point、MultiPoint、LineString、Polygon、MultiPolygon、点、多点、线、多边形、多多边形

速查　GeoJSON 可用点、多点、线、面和多面表达已核定的空间形态。几何类型本身不能证明事件间的历史关系。

#### 实例

同一事件涉及三座城市而未记先后，可用多点保留一项事件和三个位置。若按数组顺序连成折线，读者可能误以为有明确行进路径。

#### 依据

[ADR-0008](../adr/0008-map-engine-and-cartography.md) · [旧表 152](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L152)

<a id="geo.projection"></a>

### Projection（地图投影）

范围　空间数据与地图渲染

别名　Projection、地图投影

速查　地图投影规定地球表面位置如何映到画面。显示投影、交换坐标与地形配置应分别管理。

#### 实例

切换投影后经纬网和路线外观可能改变。选一处已核准的交会点，检查其经纬度与导出副本是否保持，再单独核对地形设置。

#### 依据

[ADR-0008](../adr/0008-map-engine-and-cartography.md) · [旧表 153](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L153)

<a id="geo.mercator"></a>

### Web Mercator（网络墨卡托投影，EPSG:3857）

范围　空间数据与地图渲染

别名　EPSG:3857、Web Mercator、网络墨卡托投影

速查　网络墨卡托是原版默认平面投影，常用编号为 EPSG 3857。距离和面积会变形，不宜直接量读历史地理尺度。

#### 实例

比较高纬与低纬路线的长度时，不要用相同缩放下的屏幕像素相减。先核对原始坐标，再选适合研究区域的量测方法并记明口径。

#### 依据

[ADR-0008](../adr/0008-map-engine-and-cartography.md) · [旧表 154](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L154)

<a id="geo.globe"></a>

### Globe（地球视图）

范围　空间数据与地图渲染

别名　Globe、地球视图

速查　地球视图用于观察全球背景，与区域平面地图共用历史资料。可与哪些投影和地形功能组合仍需引擎测试。

#### 实例

考察跨洲行程时，可先看整体走向，再切到局部平面图查驿站。试验时记录引擎版本，并逐项核对跨日界线路线、标注和地形。

#### 依据

[ADR-0008](../adr/0008-map-engine-and-cartography.md) · [旧表 155](https://github.com/Abrahamcjw/british-russian-central-asia-great-game-yuan-ruoshui/blob/9f0973e570ce1070d2f1a7146d3358a2fb134cab/glossary.md#L155)
