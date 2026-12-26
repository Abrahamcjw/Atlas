import corridorDemRaw from './corridor-dem.json';

export type SpatialCertainty =
  | 'exact_landmark'
  | 'camp_zone'
  | 'geological_band'
  | 'approx_unlocated';

export type GeometryBasis = 'modern_dem_corridor' | 'historical_text_estimate';

export type TimeCertainty = 'exact' | 'approximate' | 'inferred' | 'unknown';

export interface CorridorPoint {
  readonly lon: number;
  readonly lat: number;
  readonly demElevM: number;
  readonly distKm: number;
}

export interface CorridorDemDataset {
  readonly demSource: string;
  readonly tilesSampled: number;
  readonly pointCount: number;
  readonly totalDistanceKm: number;
  readonly minDemElevM: number;
  readonly maxDemElevM: number;
  readonly anchorIndices: Readonly<Record<string, number>>;
  readonly points: readonly CorridorPoint[];
}

export const CORRIDOR_DEM: CorridorDemDataset = corridorDemRaw as CorridorDemDataset;

export interface AccountVariant {
  readonly label: string;
  readonly text: string;
  readonly sources: readonly string[];
}

export interface EverestNode {
  readonly id: string;
  readonly orderLabel: string;
  readonly name: string;
  readonly histElevation1960: string;
  readonly histElevationNumM: number | null;
  readonly modernRefElevation: string;
  readonly spatialCertainty: SpatialCertainty;
  readonly geometryBasis: GeometryBasis;
  /** RFC 7946: exact_landmark -> Point; camp_zone/geological_band -> Polygon; approx_unlocated -> null */
  readonly anchorKey: string;
  readonly coordinates: readonly [number, number] | null;
  readonly zonePolygon?: readonly (readonly [number, number])[];
  readonly corridorElevRange?: readonly [number, number];
  readonly terrainSummary: string;
  readonly primary1960: AccountVariant;
  readonly variants: readonly AccountVariant[];
  readonly keyDateLabel: string;
  readonly timeCertainty: TimeCertainty;
}

export interface TimelineEntry {
  readonly id: string;
  readonly phase: 'acclimatization' | 'summit_daily' | 'summit_hourly';
  readonly timeLabel: string;
  readonly timeCertainty: TimeCertainty;
  readonly title: string;
  readonly linkedNodeId: string | null;
  readonly primaryText: string;
  readonly primarySources: readonly string[];
  readonly variants?: readonly AccountVariant[];
  readonly missingNote?: string;
}

export interface SourceReference {
  readonly abbr: string;
  readonly related?: readonly { readonly title: string; readonly url: string }[];
  readonly title: string;
  readonly url: string;
}

export const SPATIAL_CERTAINTY_META: Record<
  SpatialCertainty,
  { readonly label: string; readonly geomType: string; readonly badgeBg: string; readonly badgeColor: string }
> = {
  exact_landmark: {
    label: '精确地形地标',
    geomType: 'GeoJSON Point',
    badgeBg: '#dbeafe',
    badgeColor: '#1e40af',
  },
  camp_zone: {
    label: '历史营地区段',
    geomType: 'GeoJSON Polygon',
    badgeBg: '#fef3c7',
    badgeColor: '#92400e',
  },
  geological_band: {
    label: '面状地质岩层带',
    geomType: 'GeoJSON Polygon',
    badgeBg: '#fde68a',
    badgeColor: '#78350f',
  },
  approx_unlocated: {
    label: '无精确坐标（约高程区间）',
    geomType: 'GeoJSON null + 高程锚点',
    badgeBg: '#f3e8ff',
    badgeColor: '#6b21a8',
  },
};

function makeZoneBox(lon: number, lat: number, dLon: number, dLat: number): readonly (readonly [number, number])[] {
  return [
    [Number((lon - dLon).toFixed(5)), Number((lat - dLat).toFixed(5))],
    [Number((lon + dLon).toFixed(5)), Number((lat - dLat).toFixed(5))],
    [Number((lon + dLon).toFixed(5)), Number((lat + dLat).toFixed(5))],
    [Number((lon - dLon).toFixed(5)), Number((lat + dLat).toFixed(5))],
    [Number((lon - dLon).toFixed(5)), Number((lat - dLat).toFixed(5))],
  ];
}

export const EVEREST_1960_NODES: readonly EverestNode[] = [
  {
    id: 'rongbuk_monastery',
    orderLabel: '0',
    name: '绒布寺',
    histElevation1960: '1960年未列为营地',
    histElevationNumM: null,
    modernRefElevation: '约 4980m / 5154m（不同口径）',
    spatialCertainty: 'exact_landmark',
    geometryBasis: 'modern_dem_corridor',
    anchorKey: 'rongbuk_monastery',
    coordinates: [86.8278, 28.1972],
    terrainSummary: '绒布河谷下游寺庙地标，与1960年队部大本营不是同一个点；由此沿河谷南行进入中/东绒布冰川系统。',
    primary1960: {
      label: '1960 同时代口径',
      text: '1960年队方报道未将绒布寺本身列为登山营地，后世常泛称“绒布寺大本营”，不宜将寺海拔等同于大本营海拔。',
      sources: ['郭60', '新华社2008'],
    },
    variants: [],
    keyDateLabel: '1960-03',
    timeCertainty: 'approximate',
  },
  {
    id: 'base_camp_1960',
    orderLabel: 'BC',
    name: '登山队大本营（BC）',
    histElevation1960: '5120m',
    histElevationNumM: 5120,
    modernRefElevation: '今北坡大本营约 5200m（另有 5150m/5180m 口径）',
    spatialCertainty: 'camp_zone',
    geometryBasis: 'historical_text_estimate',
    anchorKey: 'base_camp_1960',
    coordinates: [86.8519, 28.1415],
    zonePolygon: makeZoneBox(86.8519, 28.1415, 0.0042, 0.0032),
    terrainSummary: '中绒布冰川舌北侧、古冰碛丘与侧碛之间的较平谷地；搭帐篷并设气象台、电台与医务站。',
    primary1960: {
      label: '1960 同时代口径',
      text: '3月3日先遣组192人抵此，3月19日主力抵达。5月17日9:00誓师、9:30出发冲顶；5月30日13:30全员安全返抵。',
      sources: ['郭60', '史61', '人日0602'],
    },
    variants: [
      {
        label: '海拔异说',
        text: '王富葆回忆大本营海拔作 5180m，后期科考营地常记 5150m，今旅游大本营约 5200m，均非同一测点。',
        sources: ['王富葆', '李王04'],
      },
    ],
    keyDateLabel: '1960-05-17 09:30',
    timeCertainty: 'exact',
  },
  {
    id: 'c1_5400',
    orderLabel: 'C1',
    name: '第一号营地（5400m）',
    histElevation1960: '5400m',
    histElevationNumM: 5400,
    modernRefElevation: '约当东绒布冰川舌侧碛台地区段',
    spatialCertainty: 'camp_zone',
    geometryBasis: 'historical_text_estimate',
    anchorKey: 'c1_5400',
    coordinates: [86.8735, 28.1185],
    zonePolygon: makeZoneBox(86.8735, 28.1185, 0.004, 0.003),
    terrainSummary: '东绒布冰川末端狭长冰碛石台阶，下临冰川融水、上靠强风化崖（有落石），附近可见20–30年代英国队旧营迹。',
    primary1960: {
      label: '1960 同时代口径',
      text: '3月25日第一次适应性行军12时出发、约18时抵达，耗时约6小时上升280米。',
      sources: ['郭60', '李王04'],
    },
    variants: [],
    keyDateLabel: '1960-03-25 ~18:00',
    timeCertainty: 'approximate',
  },
  {
    id: 'c2_5900',
    orderLabel: 'C2',
    name: '第二号营地（5900m）',
    histElevation1960: '5900m',
    histElevationNumM: 5900,
    modernRefElevation: '大体同今过渡营地约 5800m 区段',
    spatialCertainty: 'camp_zone',
    geometryBasis: 'historical_text_estimate',
    anchorKey: 'c2_5900',
    coordinates: [86.9195, 28.0785],
    zonePolygon: makeZoneBox(86.9195, 28.0785, 0.0042, 0.0032),
    terrainSummary: '进入东绒布冰川冰舌冰塔林区，冰塔崩塌、冰裂缝、冰崩与绕行雪坡为主要危险。',
    primary1960: {
      label: '1960 同时代口径',
      text: '3月26日穿行冰塔林区抵达5900米二号营地。',
      sources: ['郭60', '李王04'],
    },
    variants: [],
    keyDateLabel: '1960-03-26',
    timeCertainty: 'exact',
  },
  {
    id: 'c3_6400',
    orderLabel: 'C3',
    name: '第三号营地（6400m · 北坳底）',
    histElevation1960: '6400m',
    histElevationNumM: 6400,
    modernRefElevation: '大体同今前进营地 ABC 约 6500m 一线',
    spatialCertainty: 'camp_zone',
    geometryBasis: 'historical_text_estimate',
    anchorKey: 'c3_6400',
    coordinates: [86.9325, 28.0345],
    zonePolygon: makeZoneBox(86.9325, 28.0345, 0.004, 0.0032),
    terrainSummary: '北坳脚下冰碛与岩坡，储运物资最多，设流动气象台、电台与翁庆章主持的医务站，为突击中转枢纽。',
    primary1960: {
      label: '1960 同时代口径',
      text: '5月17日当晚一二线全员抵此；5月23日22:00自此发射信号弹通知8500米“24日为好天气”。',
      sources: ['郭60', '史61', '李王04'],
    },
    variants: [],
    keyDateLabel: '1960-05-17 / 05-23 22:00',
    timeCertainty: 'exact',
  },
  {
    id: 'c4_north_col',
    orderLabel: 'C4',
    name: '第四号营地（7007m · 北坳顶）',
    histElevation1960: '7007m',
    histElevationNumM: 7007,
    modernRefElevation: '今 C1 常记 7028m（另有 7000m / 7050m 口径）',
    spatialCertainty: 'exact_landmark',
    geometryBasis: 'modern_dem_corridor',
    anchorKey: 'c4_north_col',
    coordinates: [86.9275, 28.0176],
    terrainSummary: '北峰（章子峰）与主峰之间的冰雪鞍部，冰坡高约400米、坡度50–70°，含高约20米、宽约1米、超70°的“冰胡同”。',
    primary1960: {
      label: '1960 同时代口径',
      text: '4月11日第二次行军由刘连满先攀出“冰胡同”并拉绳2小时助大队登顶设C4；5月18日8:30前报告第四次行军全员抵北坳。',
      sources: ['郭60', '史61', '李王04'],
    },
    variants: [
      {
        label: '第一次侦察最高点异说',
        text: '3月28–31日北坳侦察最高点，1960通讯称抵7007米北坳顶，后来正式报告作约6940–6950米（距顶约50米）。',
        sources: ['郭60', '史61', '李王04'],
      },
    ],
    keyDateLabel: '1960-05-18',
    timeCertainty: 'exact',
  },
  {
    id: 'camp_7400',
    orderLabel: '6',
    name: '7400m 临时营地',
    histElevation1960: '7400m',
    histElevationNumM: 7400,
    modernRefElevation: '位于今 C1 与 C2 之间',
    spatialCertainty: 'camp_zone',
    geometryBasis: 'historical_text_estimate',
    anchorKey: 'camp_7400',
    coordinates: [86.9302, 28.0068],
    zonePolygon: makeZoneBox(86.9302, 28.0068, 0.0024, 0.002),
    terrainSummary: '沿东北山脊上升的雪坡营地，紧邻上方“大风口”强风通道。',
    primary1960: {
      label: '1960 同时代口径',
      text: '4月29日第三次行军在此遇突发暴风；5月19日第四次行军抵此宿营（5月20日行程史料未明）。',
      sources: ['郭60', '李王04'],
    },
    variants: [],
    keyDateLabel: '1960-05-19',
    timeCertainty: 'exact',
  },
  {
    id: 'wind_gap_7500',
    orderLabel: '7',
    name: '大风口（7400–7500m 山脊段）',
    histElevation1960: '约 7400–7500m（1960长通讯未用此名）',
    histElevationNumM: 7450,
    modernRefElevation: '今常记 7500m 狭管风口段',
    spatialCertainty: 'approx_unlocated',
    geometryBasis: 'historical_text_estimate',
    anchorKey: 'wind_gap_7500',
    coordinates: null,
    corridorElevRange: [7400, 7520],
    terrainSummary: '山脊收窄形成的西北风狭管通道，春季常6级以上、可达9–10级，极易滑坠冻伤。无单一精确点位。',
    primary1960: {
      label: '史料说明',
      text: '1960年新华社长通讯未以“大风口”定名，该称谓稳定见于后来的登山史、口述及现代路线说明，属区间地形标签。',
      sources: ['李王04', '屈00', '新华社2008'],
    },
    variants: [],
    keyDateLabel: '1960-05-19 / 05-21',
    timeCertainty: 'approximate',
  },
  {
    id: 'camp_7600',
    orderLabel: '8',
    name: '7600m 临时营地',
    histElevation1960: '7600m（1975图称第五号营地）',
    histElevationNumM: 7600,
    modernRefElevation: '今 C1 与 C2 之间高坡',
    spatialCertainty: 'camp_zone',
    geometryBasis: 'historical_text_estimate',
    anchorKey: 'camp_7600',
    coordinates: [86.9328, 28.0012],
    zonePolygon: makeZoneBox(86.9328, 28.0012, 0.0022, 0.0018),
    terrainSummary: '北坳上方陡峭冰雪坡后的山脊岩壁营地，为第三次行军向上推进及第四次行军中转点。',
    primary1960: {
      label: '1960 同时代口径',
      text: '5月1日傍晚第三次行军抵此；5月21日第四次行军一二线抵此。',
      sources: ['郭60', '李王04'],
    },
    variants: [],
    keyDateLabel: '1960-05-21',
    timeCertainty: 'exact',
  },
  {
    id: 'camp_8100',
    orderLabel: '9',
    name: '8100m 临时营地',
    histElevation1960: '8100m（后世部分整理称第七号营）',
    histElevationNumM: 8100,
    modernRefElevation: '今 C2（7790m）与 C3（8300m）之间',
    spatialCertainty: 'camp_zone',
    geometryBasis: 'historical_text_estimate',
    anchorKey: 'camp_8100',
    coordinates: [86.9358, 27.9952],
    zonePolygon: makeZoneBox(86.9358, 27.9952, 0.002, 0.0016),
    terrainSummary: '山脊雪坡与岩石坡之间的高空物资中转站。',
    primary1960: {
      label: '1960 同时代口径',
      text: '5月22日突击与运输队员共27人携250公斤物资抵此，次日由此向8500米运输。',
      sources: ['郭60', '李王04'],
    },
    variants: [],
    keyDateLabel: '1960-05-22',
    timeCertainty: 'exact',
  },
  {
    id: 'yellow_band',
    orderLabel: '带',
    name: '“黄色带子” / 黄带（面状岩层）',
    histElevation1960: '8500m 前后至第二台阶下（未精确记起止）',
    histElevationNumM: 8350,
    modernRefElevation: '约 8200–8600m 强风化石灰岩带',
    spatialCertainty: 'geological_band',
    geometryBasis: 'modern_dem_corridor',
    anchorKey: 'yellow_band_entry',
    coordinates: [86.9354, 27.9935],
    zonePolygon: [
      [86.9325, 27.9955],
      [86.9382, 27.9942],
      [86.9372, 27.9912],
      [86.9318, 27.9926],
      [86.9325, 27.9955],
    ],
    terrainSummary: '面状地质岩层带（非营地、非单点），黄色强风化石灰岩，石板碎屑重叠，踩踏极易滑崩。',
    primary1960: {
      label: '1960 同时代口径',
      text: '1960年称“黄色带子/黄色地带”，5月3日第三次行军侦察组史占春、王凤桐及运输骨干石竞、拉八才仁、贡布背负物资通过此岩带。',
      sources: ['郭60', '史61'],
    },
    variants: [],
    keyDateLabel: '1960-05-03 / 05-23',
    timeCertainty: 'approximate',
  },
  {
    id: 'c8_8500',
    orderLabel: 'C8',
    name: '第八号营地 / 突击营地（8500m）',
    histElevation1960: '8500m',
    histElevationNumM: 8500,
    modernRefElevation: '今标准线无8500m固定营（1975突击营8680m非1960数据）',
    spatialCertainty: 'camp_zone',
    geometryBasis: 'historical_text_estimate',
    anchorKey: 'c8_8500',
    coordinates: [86.9346, 27.9918],
    zonePolygon: makeZoneBox(86.9346, 27.9918, 0.0016, 0.0013),
    terrainSummary: '5月3日初建于风大岩坡，5月23日改建于倾角约30°的倾斜雪坡；最后补给点与冲顶出发地。',
    primary1960: {
      label: '1960 同时代口径',
      text: '5月23日约14时抵达，夜宿5人（许竞、王富洲、刘连满、屈银华、贡布）；24日09:30出发（许竞出帐不远力竭退出、屈银华顶替）；25日18:00四人返营（历时32.5小时）。',
      sources: ['郭60', '史61', '人日0602'],
    },
    variants: [
      {
        label: '出发与返营时刻异说',
        text: '李王04记24日09:00出帐结组；屈00、李王04、北凌19均记25日约21:00返抵8500米（历时35.5小时），与1960年18:00说相差3小时，并列保留。',
        sources: ['屈00', '李王04', '北凌19'],
      },
    ],
    keyDateLabel: '1960-05-24 09:30 → 05-25 18:00/21:00',
    timeCertainty: 'exact',
  },
  {
    id: 'first_step',
    orderLabel: '台1',
    name: '第一台阶',
    histElevation1960: '约 8500m',
    histElevationNumM: 8530,
    modernRefElevation: '约 8500–8560m（约3米岩台）',
    spatialCertainty: 'exact_landmark',
    geometryBasis: 'modern_dem_corridor',
    anchorKey: 'first_step',
    coordinates: [86.9334, 27.9908],
    terrainSummary: '东北山脊岩台，1960年绕过或快速通过，不构成主要瓶颈；此后路线微向西偏逼近第二台阶。',
    primary1960: {
      label: '1960 同时代口径',
      text: '1960年报道明确称“第一台阶”，第三次行军侦察时绕过，24日突击未在此长时间受阻。',
      sources: ['郭60'],
    },
    variants: [],
    keyDateLabel: '1960-05-24 上午',
    timeCertainty: 'approximate',
  },
  {
    id: 'second_step',
    orderLabel: '台2',
    name: '第二台阶（搭人梯绝壁）',
    histElevation1960: '8570–8600m（整段约30m，顶部直壁约3m）',
    histElevationNumM: 8600,
    modernRefElevation: '今常记 8650–8700m（1975年架设“中国梯”）',
    spatialCertainty: 'exact_landmark',
    geometryBasis: 'modern_dem_corridor',
    anchorKey: 'second_step',
    coordinates: [86.9314, 27.99],
    terrainSummary: '相对高约30米、平均60–70°岩壁，最上部3–4米近乎垂直光滑，裂缝仅拇指宽。',
    primary1960: {
      label: '1960 同时代口径',
      text: '24日出发约2小时（11:30–12:00）抵裂缝脚，鏖战约5小时至约17:00全员登顶：刘连满甘当“人梯”，屈银华脱靴踩肩打钢锥拉绳翻越（致双足严重冻伤）。',
      sources: ['郭60', '史61', '人日0602', '李王04'],
    },
    variants: [
      {
        label: '高差口径区分',
        text: '“3米（后多作4米）”指最上部光滑直壁，“30米”指整段台阶高度，并非矛盾而是不同对象。',
        sources: ['郭60', '北凌19'],
      },
    ],
    keyDateLabel: '1960-05-24 ~12:00–17:00',
    timeCertainty: 'approximate',
  },
  {
    id: 'liu_niche_8700',
    orderLabel: '留',
    name: '刘连满留守处（“刘连满石崖”）',
    histElevation1960: '约 8700m（非正式地名，无精确坐标）',
    histElevationNumM: 8700,
    modernRefElevation: '约 8700m 附近背风岩凹（无标准地名）',
    spatialCertainty: 'approx_unlocated',
    geometryBasis: 'historical_text_estimate',
    anchorKey: 'liu_niche_8700',
    coordinates: null,
    corridorElevRange: [8675, 8725],
    terrainSummary: '大岩石旁弧形背风凹槽，避风且无滑坠危险；1960年原稿只称“一块大岩石旁”，无精确点位坐标。',
    primary1960: {
      label: '1960 同时代口径',
      text: '24日傍晚（李王04作约19:00）刘连满力竭留守；三名党员开党小组会后王、屈、贡布继续。刘关死氧气阀将余氧留给战友，次日天亮后四人在此会合自行下撤。',
      sources: ['郭60', '人日0602', '李王04'],
    },
    variants: [
      {
        label: '绝笔信与糖果口述',
        text: '刘连满2017年访谈及李王04载其用铅笔写绝笔信托付余氧（未见原件影印，文字有异文，无确切钟点）；次日还拿出水果糖与氧气助队友下山。',
        sources: ['刘17', '李王04', '北凌19'],
      },
    ],
    keyDateLabel: '1960-05-24 ~19:00',
    timeCertainty: 'approximate',
  },
  {
    id: 'third_step',
    orderLabel: '台3',
    name: '近顶峰岩坎（今通称第三台阶）',
    histElevation1960: '约 8800–8830m（1960未用“第三台阶”定名）',
    histElevationNumM: 8800,
    modernRefElevation: '今通称第三台阶，约 8800m',
    spatialCertainty: 'exact_landmark',
    geometryBasis: 'modern_dem_corridor',
    anchorKey: 'third_step',
    coordinates: [86.9276, 27.9889],
    terrainSummary: '无照明星光夜攀区段，陡岩坎与东侧雪坡交错，每攀约1米岩石耗时半小时以上。',
    primary1960: {
      label: '1960 同时代口径',
      text: '约8830米处报道称人造氧气用尽遂抛弃空筒；贡布先攀过岩坎休息半小时后协助王、屈通过。',
      sources: ['郭60', '史61', '人日0602'],
    },
    variants: [
      {
        label: '氧气耗尽位置异说',
        text: '李王04所引队员自述称顶峰仍余1筒约24–28升氧气，下撤至约8800米、约06:00才分吸完毕，与1960年“8830米用尽”说并列保留。',
        sources: ['李王04'],
      },
    ],
    keyDateLabel: '1960-05-24 夜间 → 05-25 凌晨',
    timeCertainty: 'approximate',
  },
  {
    id: 'summit_everest',
    orderLabel: '顶',
    name: '珠穆朗玛峰顶峰',
    histElevation1960: '8882m（1960年公布“拔海8882米”）',
    histElevationNumM: 8882,
    modernRefElevation: '2020雪面 8848.86m / 1975岩面 8848.13m',
    spatialCertainty: 'exact_landmark',
    geometryBasis: 'modern_dem_corridor',
    anchorKey: 'summit_everest',
    coordinates: [86.925, 27.9881],
    terrainSummary: '狭窄雪岩脊顶；北京时间凌晨4:20当地尚处黎明前黑夜，便携电影摄影机无法曝光，故无顶峰现场照。',
    primary1960: {
      label: '1960 同时代一级受访',
      text: '5月25日04:20王富洲、贡布、屈银华登顶，停留约15分钟（据推约04:35下撤）：安放五星红旗与20cm毛主席半身石膏像，王富洲摸黑写条放入白色羊毛手套压于顶峰细石堆，采9块顶峰石。',
      sources: ['人日0602', '郭60', '史61'],
    },
    variants: [
      {
        label: '2019 口述异说（纸条位置）',
        text: '北凌19据后来口述称纸条预先写好并放入空罐头盒、置于顶峰下方约7–8米避风碎石堆；与1960年直接采访稿并列保留。',
        sources: ['北凌19'],
      },
    ],
    keyDateLabel: '1960-05-25 04:20',
    timeCertainty: 'exact',
  },
];

export const TIMELINE_ENTRIES: readonly TimelineEntry[] = [
  // Phase 1: Acclimatization (3–5月背景)
  {
    id: 'acc_0',
    phase: 'acclimatization',
    timeLabel: '1960-03-03 → 03-19',
    timeCertainty: 'exact',
    title: '先遣建营与主力抵大本营（5120m）',
    linkedNodeId: 'base_camp_1960',
    primaryText: '3月3日先遣组192人抵BC预建C1–C3；3月19日主力冒风雪抵BC设气象台、电台与医务站。',
    primarySources: ['郭60', '史61', '李王04'],
  },
  {
    id: 'acc_1',
    phase: 'acclimatization',
    timeLabel: '1960-03-25 → 03-31',
    timeCertainty: 'exact',
    title: '第一次适应性行军与北坳侦察',
    linkedNodeId: 'c3_6400',
    primaryText: '主力推进至C1(5400m)→C2(5900m)→C3(6400m)；侦察组探查北坳冰胡同，因暴风雪撤回。',
    primarySources: ['郭60', '史61', '李王04'],
    variants: [
      {
        label: '侦察最高点异说',
        text: '1960通讯称抵7007m北坳顶；后来正式报告作约6940–6950m（距顶约50m）。',
        sources: ['郭60', '史61', '李王04'],
      },
    ],
  },
  {
    id: 'acc_2',
    phase: 'acclimatization',
    timeLabel: '1960-04-06 → 04-14',
    timeCertainty: 'exact',
    title: '第二次适应性行军：建7007m北坳营、侦察至7300m',
    linkedNodeId: 'c4_north_col',
    primaryText: '4月11日大队修冰阶架金属梯翻越北坳建C4(7007m)，侦察组抵约7300m；强西北风阻挡继续上升。',
    primarySources: ['郭60', '史61', '李王04'],
    variants: [
      {
        label: '汪玑牺牲口径',
        text: '兰州大学教师汪玑因严重高原反应牺牲，地点与日期有7000m发病/6500m不治/6400m营地及4月/5月异说，不写成定论。',
        sources: ['北凌19'],
      },
    ],
  },
  {
    id: 'acc_3',
    phase: 'acclimatization',
    timeLabel: '1960-04-25 → 05-04',
    timeCertainty: 'exact',
    title: '第三次适应性行军：超额建8500m八号营、探至8600m',
    linkedNodeId: 'c8_8500',
    primaryText: '55名队员推进至7400→7600→8100→8500m（5月3日设第八号营），史占春、王凤桐探至第二台阶附近约8600m雪洞过夜；遇-37℃暴风致多人冻伤，邵子庆在7300m牺牲。',
    primarySources: ['郭60', '史61', '李王04', '北凌19'],
    variants: [
      {
        label: '冻伤人数口径',
        text: '全队冻伤人数有34人（翁庆章回忆）与50余人两种记载。',
        sources: ['北凌19', '李王04'],
      },
    ],
  },

  // Phase 2: 4th Summit Push Daily (5.17–5.30)
  {
    id: 'day_0517',
    phase: 'summit_daily',
    timeLabel: '1960-05-17',
    timeCertainty: 'exact',
    title: '09:30 大本营出发 → 当晚全员抵 C3（6400m）',
    linkedNodeId: 'base_camp_1960',
    primaryText: '9:00誓师、9:30出发；原定突击组长许竞，第一代理人王富洲，第二代理人刘连满。',
    primarySources: ['郭60', '史61', '李王04'],
  },
  {
    id: 'day_0518',
    phase: 'summit_daily',
    timeLabel: '1960-05-18',
    timeCertainty: 'exact',
    title: 'C3（6400m）→ 北坳 C4（7007m）',
    linkedNodeId: 'c4_north_col',
    primaryText: '8:30 C3 接北坳报告“已全部抵达”（为报告状态时刻，非到达时刻）。',
    primarySources: ['李王04'],
  },
  {
    id: 'day_0519',
    phase: 'summit_daily',
    timeLabel: '1960-05-19',
    timeCertainty: 'exact',
    title: 'C4（7007m）→ 7400m 临时营地',
    linkedNodeId: 'camp_7400',
    primaryText: '沿东北山脊上升至7400m营地，上逼大风口。',
    primarySources: ['李王04'],
  },
  {
    id: 'day_0520',
    phase: 'summit_daily',
    timeLabel: '1960-05-20',
    timeCertainty: 'unknown',
    title: '史料未明（缺项）',
    linkedNodeId: 'camp_7400',
    primaryText: '多数公开综述直接跳过此日，按核验原则不凭空补写为“休整日”。',
    primarySources: ['缺项'],
    missingNote: '公开史料缺项，显式保留空白。',
  },
  {
    id: 'day_0521',
    phase: 'summit_daily',
    timeLabel: '1960-05-21',
    timeCertainty: 'exact',
    title: '7400m → 7600m 临时营地',
    linkedNodeId: 'camp_7600',
    primaryText: '一、二线越过大风口区段抵达7600m营地。',
    primarySources: ['李王04'],
  },
  {
    id: 'day_0522',
    phase: 'summit_daily',
    timeLabel: '1960-05-22',
    timeCertainty: 'exact',
    title: '7600m → 8100m 营地（27人携250公斤物资）',
    linkedNodeId: 'camp_8100',
    primaryText: '重新调整编组后，突击与运输队员共27人携250公斤物资抵8100m营地。',
    primarySources: ['李王04'],
  },
  {
    id: 'day_0523',
    phase: 'summit_daily',
    timeLabel: '1960-05-23',
    timeCertainty: 'exact',
    title: '约14:00 抵 8500m 突击营 · 22:00 信号弹报晴',
    linkedNodeId: 'c8_8500',
    primaryText: '许竞、王富洲、刘连满、贡布约14时抵8500m改建雪坡营地，屈银华率运输队随后到达留营；22:00 C3发信号弹报“24日好天气”。',
    primarySources: ['郭60', '李王04', '北凌19'],
  },
  {
    id: 'day_0524',
    phase: 'summit_daily',
    timeLabel: '1960-05-24',
    timeCertainty: 'exact',
    title: '09:30 出发 → 第二台阶搭人梯 → ~19:00 刘连满8700m留守 → 夜攀',
    linkedNodeId: 'second_step',
    primaryText: '许竞出帐不远力竭退出，王富洲领队、屈银华顶替；第二台阶鏖战约5小时；19时抵8700m刘连满留守保存氧气；三人无照明夜攀。',
    primarySources: ['郭60', '史61', '人日0602', '李王04'],
  },
  {
    id: 'day_0525',
    phase: 'summit_daily',
    timeLabel: '1960-05-25',
    timeCertainty: 'exact',
    title: '04:20 夜间登顶（8882m）→ 下撤会合刘连满 → 返8500m',
    linkedNodeId: 'summit_everest',
    primaryText: '04:20王、贡、屈三人登顶停留约15分钟，天亮于8700m附近回拍并会合刘连满，四人结组下撤返8500m。',
    primarySources: ['郭60', '人日0602', '史61'],
    variants: [
      {
        label: '返抵 8500m 时刻异说',
        text: '1960年报道作18:00（32.5h）；2000/2004/2019口述作约21:00（35.5h）。',
        sources: ['屈00', '李王04', '北凌19'],
      },
    ],
  },
  {
    id: 'day_0526_28',
    phase: 'summit_daily',
    timeLabel: '1960-05-26 → 05-28',
    timeCertainty: 'approximate',
    title: '分批冒风雪下撤至北坳（7007m）与 C3（6400m）',
    linkedNodeId: 'c3_6400',
    primaryText: '26日贡布、刘连满先抵北坳传出喜讯；27–28日王富洲、屈银华下至6400m（屈双脚重度冻伤需剪靴）。28日《人民日报》头版发布登顶消息。',
    primarySources: ['李王04', '屈00', '人日0528', '北凌19'],
  },
  {
    id: 'day_0529',
    phase: 'summit_daily',
    timeLabel: '1960-05-29',
    timeCertainty: 'unknown',
    title: '史料未明（缺项）',
    linkedNodeId: 'c3_6400',
    primaryText: '公开逐日记录缺项，各线队员于6400m及以下陆续汇合下行，不补造具体活动。',
    primarySources: ['缺项'],
    missingNote: '公开史料缺项，显式保留空白。',
  },
  {
    id: 'day_0530',
    phase: 'summit_daily',
    timeLabel: '1960-05-30 13:30',
    timeCertainty: 'exact',
    title: '全员安全返回大本营（5120m）',
    linkedNodeId: 'base_camp_1960',
    primaryText: '13时30分参与第四次行军全体队员安全返抵大本营。',
    primarySources: ['郭60', '人日0602', '史61'],
  },

  // Phase 3: Anchored Hourly Beats (5.23 22:00 – 5.25 18:00/21:00)
  {
    id: 'hr_01',
    phase: 'summit_hourly',
    timeLabel: '05-23 22:00',
    timeCertainty: 'exact',
    title: 'C3 信号弹通知24日好天气 · 8500m 清点余氧8筒',
    linkedNodeId: 'c8_8500',
    primaryText: '无线电不稳，C3(6400m)发射信号弹确认24日天气窗口；8500m清点原计划10筒氧发现2筒空，仅余8筒。',
    primarySources: ['郭60', '李王04'],
  },
  {
    id: 'hr_02',
    phase: 'summit_hourly',
    timeLabel: '05-24 09:30（另说 09:00）',
    timeCertainty: 'exact',
    title: '8500m 出发 · 许竞力竭退出、屈银华顶替',
    linkedNodeId: 'c8_8500',
    primaryText: '1960年原稿记09:30出发；行约10米许竞不支扶回帐篷，王富洲接任队长、屈银华补入成最终四人组。',
    primarySources: ['郭60', '史61', '人日0602'],
    variants: [
      {
        label: '出帐时刻异说',
        text: '李王04记09:00出帐用尼龙绳结组出发。',
        sources: ['李王04'],
      },
    ],
  },
  {
    id: 'hr_03',
    phase: 'summit_hourly',
    timeLabel: '05-24 ~11:30–17:00',
    timeCertainty: 'approximate',
    title: '第二台阶鏖战约5小时 · 刘连满搭人梯、屈银华脱靴打锥',
    linkedNodeId: 'second_step',
    primaryText: '出发约2小时抵8570m裂缝脚；14:00–17:00攻顶部3–4m光滑直壁，刘连满当人梯，屈银华脱高山靴踩肩打钢锥拉绳，约17:00全员登顶第二台阶。',
    primarySources: ['郭60', '史61', '人日0602', '李王04'],
  },
  {
    id: 'hr_04',
    phase: 'summit_hourly',
    timeLabel: '05-24 ~19:00',
    timeCertainty: 'approximate',
    title: '8700m 党小组会 · 刘连满留守关阀保存氧气、写绝笔',
    linkedNodeId: 'liu_niche_8700',
    primaryText: '刘连满连续跌倒，三党员开会决定其留守背风岩凹；刘主动关死氧气阀将余氧留给战友并写铅笔信（无精确写信钟点）。',
    primarySources: ['郭60', '李王04', '刘17'],
  },
  {
    id: 'hr_05',
    phase: 'summit_hourly',
    timeLabel: '05-24 夜间（8750–8830m）',
    timeCertainty: 'approximate',
    title: '无照明星光夜攀 · 氧尽异说 · 翻越近顶岩坎',
    linkedNodeId: 'third_step',
    primaryText: '未带照明器材借星光雪光伏地攀行；1960报道称8830m人造氧用尽，贡布先攀近顶岩坎休息半小时后接应王、屈。',
    primarySources: ['郭60', '史61', '人日0602'],
    variants: [
      {
        label: '余氧异说',
        text: '李王04引自述称峰顶仍余一筒约24–28升氧气，下撤至8800m约06:00吸完。',
        sources: ['李王04'],
      },
    ],
  },
  {
    id: 'hr_06',
    phase: 'summit_hourly',
    timeLabel: '05-25 04:20 → ~04:35（回推）',
    timeCertainty: 'exact',
    title: '凌晨 04:20 夜间登顶（8882m）· 停留约15分钟',
    linkedNodeId: 'summit_everest',
    primaryText: '安放五星红旗与20cm毛主席半身石膏像，王富洲摸黑写条放入白羊毛手套压细石堆，采9块顶峰石；天黑无法曝光未拍顶峰照。约04:35（据15分钟回推）开始下撤。',
    primarySources: ['人日0602', '郭60', '史61'],
    variants: [
      {
        label: '2019 口述异说',
        text: '北凌19记纸条装入空罐头盒放于顶峰下方7–8米避风碎石堆。',
        sources: ['北凌19'],
      },
    ],
  },
  {
    id: 'hr_07',
    phase: 'summit_hourly',
    timeLabel: '05-25 天亮后（约8700m）',
    timeCertainty: 'approximate',
    title: '回拍顶峰方向胶片 · 会合刘连满分吸余氧',
    linkedNodeId: 'liu_niche_8700',
    primaryText: '天明后于8700m附近回头拍摄登顶脚印与顶峰方向；随后与生还的刘连满会合，分吸其保存的氧气，四人自行结组下撤。',
    primarySources: ['郭60', '人日0602', '史61'],
  },
  {
    id: 'hr_08',
    phase: 'summit_hourly',
    timeLabel: '05-25 18:00 / ~21:00',
    timeCertainty: 'approximate',
    title: '四人返抵 8500m 突击营地（32.5h / 35.5h 两说并列）',
    linkedNodeId: 'c8_8500',
    primaryText: '1960年新华社与史占春报告记18:00返营（历时32.5小时）。',
    primarySources: ['郭60', '史61'],
    variants: [
      {
        label: '后出口述异说',
        text: '屈银华2000口述、李王04与北凌19均记约21:00返抵8500m（历时35.5小时）。',
        sources: ['屈00', '李王04', '北凌19'],
      },
    ],
  },
];

export const HISTORICAL_MAP_CONFIG = {
  title: 'Preliminary Map of Mount Everest (RGS, 1922)',
  subtitle: '据 1921 年全景照片和草图编制 · 英国皇家地理学会 1922 年图 II',
  localUrl: '/maps/rgs-1922-everest-north.jpg',
  tpsUrl: '/maps/rgs-1922-everest-tps.png',
  disclaimer:
    '用于历史地形对照。线性与薄板样条图均为加工版本，控制点、独立检查点及误差待核。制图来源见 Hinks (1922), Alpine Journal 34, p.229。不能由本图判定 1960 年营址。',
  boundsCorners: [
    [86.703, 28.186],
    [87.173, 28.186],
    [87.173, 27.848],
    [86.703, 27.848],
  ] as [[number, number], [number, number], [number, number], [number, number]],
  tpsBoundsCorners: [
    [86.715, 28.18],
    [87.16, 28.18],
    [87.16, 27.86],
    [86.715, 27.86],
  ] as [[number, number], [number, number], [number, number], [number, number]],
};

export const CORE_SOURCES: readonly SourceReference[] = [
  {
    abbr: '郭60',
    title: '郭超人《红旗插上珠穆朗玛峰》（新华社 1960-05-29 电，国家体育总局重刊）',
    url: 'https://www.sport.gov.cn/dszx/n5414/c631728/content.html',
  },
  {
    abbr: '史61',
    title: '史占春 The Conquest of Mount Everest by the Chinese Mountaineering Team (Himalayan Journal 23, 1961)',
    url: 'https://www.himalayanclub.org/hj/23/16/the-conquest-of-mount-everest-by-the-chinese-mountaineering-team/',
  },
  {
    abbr: '人日0528',
    title: '《人民日报》1960-05-28 第 1 版登顶消息（报道日期不代表队员抵营日期）',
    url: 'https://zh.wikisource.org/zh-hans/人民日報/1960/05/28',
  },
  {
    abbr: '人日0529',
    title: '《人民日报》1960-05-29 队员名单及分工（维基文库转录）',
    url: 'https://zh.wikisource.org/zh-hans/人民日報/1960/05/29',
  },
  {
    abbr: '王富葆',
    title: '王富葆回忆北坡登山与大本营（南京大学校友网）',
    url: 'https://alumni.nju.edu.cn/32/37/c34402a471607/pagem.htm',
  },
  {
    abbr: '新华社2008',
    title: '北坡传统路线营地说明（2008 年现代对照，核验稿转载链接待复核）',
    url: 'http://2008.sina.com.cn/dt/other/2008-05-01/215277762.shtml',
  },
  {
    abbr: '气象96',
    title: '《登山离不开气象保障》（中国气象报，1996 年，中国气象局重刊）',
    url: 'https://www.cma.gov.cn/kppd/kppdqxyr/kppdtyqx/201211/t20121125_192145.html',
  },
  {
    abbr: '气象20',
    title: '中国气象报 2020 年珠峰气象保障回顾（核验稿转载链接待复核）',
    url: 'http://news.weather.com.cn/2020/05/3332679.shtml',
  },
  {
    abbr: '人日0602',
    title: '《人民日报》1960-06-02 第2版：王富洲等直接受访稿（维基文库）',
    url: 'https://zh.wikisource.org/zh-hans/%E4%BA%BA%E6%B0%91%E6%97%A5%E5%A0%B1/1960/06/02',
  },
  {
    abbr: '李王04',
    related: [{ title: '《九死一生攀高峰》第十一章（核验稿所列前章）',
      url: 'https://sports.sohu.com/2004/04/30/71/news220007192.shtml' }],
    title: '李致新、王勇峰《九死一生攀高峰》第十二章《突击主峰》（搜狐 2004 连载）',
    url: 'https://sports.sohu.com/2004/04/30/72/news220007228.shtml',
  },
  {
    abbr: '屈00',
    title: '屈银华《中国人首登珠峰亲历记》（2000-09-07 讲座记录）',
    url: 'https://sports.sohu.com/36/09/news209200936.shtml',
  },
  {
    abbr: '刘17',
    title: '《中国体育报》2017-03-30：刘连满访谈（留氧气与绝笔信）',
    url: 'https://www.sport.gov.cn/n20001280/n20745751/n20767277/c21379731/content.html',
  },
  {
    abbr: '北凌19',
    related: [{ title: '第 5 页 · 登顶、下撤与返营（核验稿转载链接待复核）',
      url: 'http://news.china.com.cn/2019-10/03/content_75269577_5.htm' }],
    title: '杨丽娟《北凌绝顶——1960年中国首次登顶珠穆朗玛峰始末》（《北京日报》2019-10-03）',
    url: 'http://news.china.com.cn/2019-10/03/content_75269577_4.htm',
  },
];
