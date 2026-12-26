import { EVEREST_1960_NODES, TIMELINE_ENTRIES, type AccountVariant, type TimeCertainty, type TimelineEntry } from './everest1960';

export type TimelineStageId = 'glacier' | 'ridge' | 'summit' | 'descent';

export interface StageMeta {
  readonly id: TimelineStageId;
  readonly label: string;
  readonly color: string;
  readonly tint: string;
}

export const TIMELINE_STAGE_META: Record<TimelineStageId, StageMeta> = {
  glacier: {
    id: 'glacier',
    label: '冰川推进',
    color: '#2563eb',
    tint: 'rgba(37, 99, 235, 0.14)',
  },
  ridge: {
    id: 'ridge',
    label: '北坳与山脊',
    color: '#d97706',
    tint: 'rgba(217, 119, 6, 0.15)',
  },
  summit: {
    id: 'summit',
    label: '冲顶',
    color: '#b91c1c',
    tint: 'rgba(185, 28, 28, 0.16)',
  },
  descent: {
    id: 'descent',
    label: '下撤会合',
    color: '#0f766e',
    tint: 'rgba(15, 118, 110, 0.14)',
  },
};

export type BeatPrecision = TimeCertainty | 'missing';
export type TimelinePhase = TimelineEntry['phase'];

export interface TimelineBeat {
  readonly id: string;
  readonly phase: TimelinePhase;
  readonly timeLabel: string;
  readonly shortLabel: string;
  readonly title: string;
  readonly nodeId: string | null;
  readonly elevationM: number | null;
  /** Display position. Never interpreted as a date or used as a route index. */
  readonly nonlinearX: number;
  readonly stage: TimelineStageId;
  readonly precision: BeatPrecision;
  readonly summary: string;
  readonly sources: readonly string[];
  readonly variants: readonly AccountVariant[];
  readonly personIds: readonly string[];
  readonly missingNote?: string;
  readonly draft?: boolean;
}

// C01.Q02: one source for time, text, position and citations. Only layout and explicit
// participant links belong here. A person mentioned in a report need not be at its map point.
// See sources/1960-珠穆朗玛峰北坡首登-史料核验.md §§ 二至五.
const summitParty = ['wang_fuzhou', 'qu_yinhua', 'gonpo'];
const four = [...summitParty, 'liu_lianman'];
const campParty = [...four, 'xu_jing'];

type BeatLayout = readonly [x: number, label: string, stage: TimelineStageId, people?: readonly string[]];
const layout: Readonly<Record<string, BeatLayout>> = {
  acc_0: [2, '3月建营', 'glacier', ['zhang_luo']],
  acc_1: [6, '第一次', 'glacier'],
  acc_2: [10, '第二次', 'ridge', ['liu_lianman']],
  acc_3: [14, '第三次', 'ridge', ['shi_zhanchun', 'wang_fengtong', 'gonpo', 'shi_jing_laba']],
  day_0517: [19, '05-17', 'glacier', ['xu_jing', 'wang_fuzhou', 'liu_lianman']],
  day_0518: [23, '05-18', 'ridge'],
  day_0519: [27, '05-19', 'ridge'],
  day_0520: [31, '05-20', 'ridge'],
  day_0521: [35, '05-21', 'ridge'],
  day_0522: [39, '05-22', 'ridge'],
  day_0523: [43, '05-23', 'ridge', campParty],
  day_0524: [56, '05-24', 'summit', campParty],
  day_0525: [75, '05-25', 'descent', four],
  day_0526_28: [90, '26–28日', 'descent', four],
  day_0529: [94, '05-29', 'descent'],
  day_0530: [98, '05-30', 'descent'],
  hr_01: [47, '23日 22时', 'ridge', campParty],
  hr_02: [52, '24日 出发', 'summit', campParty],
  hr_03: [57, '第二台阶', 'summit', four],
  hr_04: [62, '24日 留守', 'summit', four],
  hr_05: [67, '24日 夜间', 'summit', summitParty],
  hr_06: [73, '25日 登顶', 'summit', summitParty],
  hr_07: [79, '25日 会合', 'descent', four],
  hr_08: [85, '25日 返营', 'descent', four],
};

export const INITIAL_TIMELINE_BEATS: readonly TimelineBeat[] = TIMELINE_ENTRIES.map((entry): TimelineBeat => {
  const [nonlinearX, shortLabel, stage, people = []] = layout[entry.id];
  const missing = entry.timeCertainty === 'unknown';
  const node = missing ? undefined : EVEREST_1960_NODES.find(n => n.id === entry.linkedNodeId);
  return {
    id: entry.id, phase: entry.phase, timeLabel: entry.timeLabel, title: entry.title,
    nodeId: node?.id ?? null, elevationM: node?.histElevationNumM ?? null,
    nonlinearX, shortLabel, stage, precision: missing ? 'missing' : entry.timeCertainty,
    summary: entry.primaryText, sources: entry.primarySources, variants: entry.variants ?? [],
    personIds: missing ? [] : people, missingNote: entry.missingNote,
  };
}).sort((a, b) => a.nonlinearX - b.nonlinearX);

export interface InlineBioToken {
  readonly text: string;
  readonly entity?: {
    readonly type: 'node' | 'person' | 'stage';
    readonly id: string;
  };
}

export interface PersonProfile {
  readonly id: string;
  readonly name: string;
  readonly group: '突击组' | '指挥与侦察' | '保障与运输';
  readonly role: string;
  readonly age1960: string;
  readonly initials: string;
  readonly accentColor: string;
  readonly participationType: 'full_route' | 'segment';
  readonly segmentRange: readonly [string, string];
  readonly segmentLabel: string;
  readonly bioTokens: readonly InlineBioToken[];
  readonly segmentStatuses: readonly { readonly nodeId: string; readonly placeLabel: string; readonly status: string }[];
  readonly outcome: string;
  readonly sources: readonly string[];
}

export const EVEREST_PEOPLE: readonly PersonProfile[] = [
  {
    id: 'wang_fuzhou',
    name: '王富洲',
    group: '突击组',
    role: '突击组长（接替许竞）· 首登顶峰',
    age1960: '25岁 · 北京地质学院毕业',
    initials: '王',
    accentColor: '#b91c1c',
    participationType: 'full_route',
    segmentRange: ['base_camp_1960', 'summit_everest'],
    segmentLabel: '全程参与：BC (5120m) → 珠峰顶峰（1960 年记 8882 米）',
    bioTokens: [
      { text: '原突击组第一代理人。5月24日于 ' },
      { text: '8500m 突击营地', entity: { type: 'node', id: 'c8_8500' } },
      { text: ' 因 ' },
      { text: '许竞', entity: { type: 'person', id: 'xu_jing' } },
      { text: ' 力竭退出而临危受命任突击组长；在 ' },
      { text: '第二台阶', entity: { type: 'node', id: 'second_step' } },
      { text: ' 与 ' },
      { text: '刘连满', entity: { type: 'person', id: 'liu_lianman' } },
      { text: ' 配合突破绝壁；25日 04:20 率 ' },
      { text: '贡布', entity: { type: 'person', id: 'gonpo' } },
      { text: '、' },
      { text: '屈银华', entity: { type: 'person', id: 'qu_yinhua' } },
      { text: ' 登上 ' },
      { text: '珠峰顶峰', entity: { type: 'node', id: 'summit_everest' } },
      { text: '，摸黑写下纪念纸条并采集 9 块顶峰岩石标本。' },
    ],
    segmentStatuses: [
      { nodeId: 'c8_8500', placeLabel: '8500m 突击营地', status: '接替许竞担任突击组长，清点 8 筒余氧带队出发。' },
      { nodeId: 'liu_niche_8700', placeLabel: '8700m 留守处', status: '主持三人党小组会，忍痛安排刘连满留守背风岩凹。' },
      { nodeId: 'summit_everest', placeLabel: '珠峰顶峰', status: '凌晨 04:20 登顶，用铅笔摸黑写纸条并采顶峰石。' },
    ],
    outcome: '下山后四肢冻伤，康复后长期担任中国登山协会领导，2015 年逝世。',
    sources: ['郭60', '人日0602', '史61'],
  },
  {
    id: 'gonpo',
    name: '贡布',
    group: '突击组',
    role: '突击队员（藏族解放军战士）· 首登顶峰',
    age1960: '27岁 · 藏族战士',
    initials: '贡',
    accentColor: '#b91c1c',
    participationType: 'full_route',
    segmentRange: ['base_camp_1960', 'summit_everest'],
    segmentLabel: '全程参与：BC (5120m) → 珠峰顶峰（1960 年记 8882 米）',
    bioTokens: [
      { text: '原为运输队员，5月3日即与 ' },
      { text: '石竞、拉八才仁', entity: { type: 'person', id: 'shi_jing_laba' } },
      { text: ' 留守 ' },
      { text: '8500m 营地', entity: { type: 'node', id: 'c8_8500' } },
      { text: ' 建营。冲顶途中坚持多背五星红旗与毛主席半身石膏像；在 ' },
      { text: '近顶峰岩坎', entity: { type: 'node', id: 'third_step' } },
      { text: ' 率先翻越接应战友，最终与 ' },
      { text: '王富洲', entity: { type: 'person', id: 'wang_fuzhou' } },
      { text: '、' },
      { text: '屈银华', entity: { type: 'person', id: 'qu_yinhua' } },
      { text: ' 共同登顶 ' },
      { text: '珠峰顶峰', entity: { type: 'node', id: 'summit_everest' } },
      { text: '。' },
    ],
    segmentStatuses: [
      { nodeId: 'c8_8500', placeLabel: '8500m 营地', status: '第三次行军即参与 8500m 建营，高海拔适应力极强。' },
      { nodeId: 'third_step', placeLabel: '近顶峰岩坎', status: '星光夜攀率先登顶岩坎，休息半小时后接应王、屈。' },
      { nodeId: 'summit_everest', placeLabel: '珠峰顶峰', status: '安放五星红旗与 20cm 半身石膏像，参与封装纸条。' },
    ],
    outcome: '26 日先与刘连满撤抵北坳传回登顶捷报，后任西藏登山协会领导。',
    sources: ['郭60', '人日0602', '北凌19'],
  },
  {
    id: 'qu_yinhua',
    name: '屈银华',
    group: '突击组',
    role: '突击队员（临时顶替许竞）· 首登顶峰',
    age1960: '25岁 · 四川林业工人',
    initials: '屈',
    accentColor: '#b91c1c',
    participationType: 'full_route',
    segmentRange: ['base_camp_1960', 'summit_everest'],
    segmentLabel: '全程参与：BC (5120m) → 珠峰顶峰（1960 年记 8882 米）',
    bioTokens: [
      { text: '原负责运输与摄影。5月24日晨在 ' },
      { text: '8500m', entity: { type: 'node', id: 'c8_8500' } },
      { text: ' 临时顶替 ' },
      { text: '许竞', entity: { type: 'person', id: 'xu_jing' } },
      { text: ' 加入一线突击组。在 ' },
      { text: '第二台阶', entity: { type: 'node', id: 'second_step' } },
      { text: ' 为不踩伤 ' },
      { text: '刘连满', entity: { type: 'person', id: 'liu_lianman' } },
      { text: '，脱去高山靴与冰爪仅穿毛袜踩肩打钢锥开路；25日天明下撤至 ' },
      { text: '8700m 附近', entity: { type: 'node', id: 'liu_niche_8700' } },
      { text: ' 取出摄影机回拍顶峰脚印。' },
    ],
    segmentStatuses: [
      { nodeId: 'second_step', placeLabel: '第二台阶绝壁', status: '脱靴踩刘连满双肩打入岩锥，脚部严重冻伤。' },
      { nodeId: 'summit_everest', placeLabel: '珠峰顶峰', status: '与王、贡共同登顶；天明后下撤回拍顶峰方向影像。' },
      { nodeId: 'c3_6400', placeLabel: '6400m 医务站', status: '下撤至此靴鞋冻死，剪靴抢救，后截去 10 根脚趾及脚后跟。' },
    ],
    outcome: '因脱靴开路截去全部 10 根脚趾（手指冻伤系另一次打信号弹所致），2016 年逝世。',
    sources: ['郭60', '屈00', '人日0602'],
  },
  {
    id: 'liu_lianman',
    name: '刘连满',
    group: '突击组',
    role: '开路骨干 · “珠峰人梯” · 8700m 留守存氧',
    age1960: '27岁 · 哈尔滨消防员',
    initials: '刘',
    accentColor: '#d97706',
    participationType: 'segment',
    segmentRange: ['base_camp_1960', 'liu_niche_8700'],
    segmentLabel: '分段参与：BC (5120m) → 8700m 留守处（未登顶，生还下撤）',
    bioTokens: [
      { text: '第二次行军率先攀出 ' },
      { text: '北坳', entity: { type: 'node', id: 'c4_north_col' } },
      { text: ' 冰胡同拉绳 2 小时；在 ' },
      { text: '第二台阶', entity: { type: 'node', id: 'second_step' } },
      { text: ' 体力近乎透支仍蹲身充当人梯底座，托举 ' },
      { text: '屈银华', entity: { type: 'person', id: 'qu_yinhua' } },
      { text: '、' },
      { text: '王富洲', entity: { type: 'person', id: 'wang_fuzhou' } },
      { text: '、' },
      { text: '贡布', entity: { type: 'person', id: 'gonpo' } },
      { text: ' 翻越绝壁。至 ' },
      { text: '8700m 留守处', entity: { type: 'node', id: 'liu_niche_8700' } },
      { text: ' 力竭留守，主动关死氧气阀保存余氧并写下绝笔信；次日天明奇迹生还，与战友会合自行结组下撤。' },
    ],
    segmentStatuses: [
      { nodeId: 'c4_north_col', placeLabel: '北坳冰壁', status: '第二次行军首攀冰胡同，固定保护绳 2 小时。' },
      { nodeId: 'second_step', placeLabel: '第二台阶', status: '充当“人梯底座”托举三位战友越过 3–4m 光滑直壁。' },
      { nodeId: 'liu_niche_8700', placeLabel: '8700m 留守处', status: '关阀存氧写绝笔，次日生还分氧救回战友，四人共同下撤。' },
    ],
    outcome: '未登顶但保全了三位登顶队友的下撤生命线，2016 年逝世。',
    sources: ['郭60', '李王04', '刘17'],
  },
  {
    id: 'xu_jing',
    name: '许竞',
    group: '指挥与侦察',
    role: '副队长 · 历次侦察修路负责人 · 原突击组长',
    age1960: '副队长 · 一线先锋',
    initials: '许',
    accentColor: '#0284c7',
    participationType: 'segment',
    segmentRange: ['base_camp_1960', 'c8_8500'],
    segmentLabel: '分段参与：BC (5120m) → 8500m 突击营地（24日晨力竭退出）',
    bioTokens: [
      { text: '历次 ' },
      { text: '北坳', entity: { type: 'node', id: 'c4_north_col' } },
      { text: ' 侦察、修冰阶、架金属梯的一线负责人。第四次行军一路开路抵 ' },
      { text: '8500m 突击营地', entity: { type: 'node', id: 'c8_8500' } },
      { text: '，5月24日晨出帐约 10 米体力彻底透支，由队友扶回帐篷，交棒予 ' },
      { text: '王富洲', entity: { type: 'person', id: 'wang_fuzhou' } },
      { text: ' 与 ' },
      { text: '屈银华', entity: { type: 'person', id: 'qu_yinhua' } },
      { text: '。' },
    ],
    segmentStatuses: [
      { nodeId: 'c4_north_col', placeLabel: '北坳', status: '率队完成冰壁修路、架梯与绳索铺设。' },
      { nodeId: 'c8_8500', placeLabel: '8500m 突击营地', status: '24日晨出帐力竭退回，保留最后生力军交接给王富洲。' },
    ],
    outcome: '6 月 1 日在大本营群众大会作攀登初步总结，后继续担任中国登山队核心领导。',
    sources: ['郭60', '史61', '李王04'],
  },
  {
    id: 'shi_zhanchun',
    name: '史占春',
    group: '指挥与侦察',
    role: '登山队队长兼党委书记 · 第三次行军侦察领队',
    age1960: '队长 · 现场领导',
    initials: '史',
    accentColor: '#475569',
    participationType: 'segment',
    segmentRange: ['base_camp_1960', 'second_step'],
    segmentLabel: '分段参与：第三次行军 BC → 第二台阶顶部约 8600m（冻伤未入总攻）',
    bioTokens: [
      { text: '5月3日与 ' },
      { text: '王凤桐', entity: { type: 'person', id: 'wang_fengtong' } },
      { text: ' 越过 ' },
      { text: '黄带', entity: { type: 'node', id: 'yellow_band' } },
      { text: '，约 21:00 侦察至 ' },
      { text: '第二台阶', entity: { type: 'node', id: 'second_step' } },
      { text: ' 顶部附近 8600m 挖雪洞熬过寒夜；返营后因冻伤未参加第四次总攻，撰写 1960 中文与 1961《喜马拉雅杂志》英文署名报告。' },
    ],
    segmentStatuses: [
      { nodeId: 'yellow_band', placeLabel: '黄带岩层', status: '第三次行军亲率路线侦察穿越黄带。' },
      { nodeId: 'second_step', placeLabel: '8600m 雪洞', status: '5月3日夜宿雪洞摸清第二台阶实际地形，返营冻伤。' },
    ],
    outcome: '为总攻提供了第二台阶关键地形情报，留下重要中外文一手报告。',
    sources: ['史61', '郭60'],
  },
  {
    id: 'wang_fengtong',
    name: '王凤桐',
    group: '指挥与侦察',
    role: '队领导 · 第三次行军主要侦察员',
    age1960: '侦察骨干',
    initials: '桐',
    accentColor: '#475569',
    participationType: 'segment',
    segmentRange: ['base_camp_1960', 'second_step'],
    segmentLabel: '分段参与：第三次行军 BC → 8600m 侦察（冻伤未入总攻）',
    bioTokens: [
      { text: '与 ' },
      { text: '史占春', entity: { type: 'person', id: 'shi_zhanchun' } },
      { text: ' 共同在 ' },
      { text: '第二台阶', entity: { type: 'node', id: 'second_step' } },
      { text: ' 8600m 附近雪洞过夜，实地发现第二台阶高度小于西方文献原有估计，为 5 月 24 日总攻突破奠定信心。' },
    ],
    segmentStatuses: [
      { nodeId: 'second_step', placeLabel: '第二台阶侦察', status: '探明第二台阶实高与岩壁结构，返营冻伤。' },
    ],
    outcome: '后任中国登山协会副主席，撰有气象保障重要回忆（部分文献误作“王凤祥”）。',
    sources: ['郭60', '气象96'],
  },
  {
    id: 'han_fudong',
    name: '韩复东',
    group: '指挥与侦察',
    role: '中国登山队前线总指挥',
    age1960: '前线总指挥',
    initials: '韩',
    accentColor: '#475569',
    participationType: 'segment',
    segmentRange: ['base_camp_1960', 'base_camp_1960'],
    segmentLabel: '分段参与：常驻 BC 大本营（5120m）统筹指挥',
    bioTokens: [
      { text: '驻前线 ' },
      { text: '大本营（BC）', entity: { type: 'node', id: 'base_camp_1960' } },
      { text: ' 主持 5 月 13 日第四次行军部署，确定“分批分段运输、突击队与运输队分开”方案，并依据 ' },
      { text: '钱增进气象组', entity: { type: 'person', id: 'qian_zengjin' } },
      { text: ' 预报批准按天气窗口出击。' },
    ],
    segmentStatuses: [
      { nodeId: 'base_camp_1960', placeLabel: '5120m 大本营', status: '前线统筹运输、气象窗口研判与电台联络。' },
    ],
    outcome: '保障了多梯队分段协同冲顶组织运转。',
    sources: ['李王04', '郭60'],
  },
  {
    id: 'qian_zengjin',
    name: '钱增进等气象组',
    group: '保障与运输',
    role: '中央气象局驻珠峰气象组 · 流动气象台',
    age1960: '钱增进 / 王国产 / 周瑞朝',
    initials: '气',
    accentColor: '#0f766e',
    participationType: 'segment',
    segmentRange: ['base_camp_1960', 'c3_6400'],
    segmentLabel: '分段参与：BC (5120m) → C3 (6400m) 流动气象台',
    bioTokens: [
      { text: '5月中旬前出至 ' },
      { text: 'C3 营地（6400m）', entity: { type: 'node', id: 'c3_6400' } },
      { text: ' 设流动气象台，精准预报“南支西风槽 26 日起影响降水”，5月23日 22:00 发射信号弹通知 ' },
      { text: '8500m 突击队', entity: { type: 'node', id: 'c8_8500' } },
      { text: ' 抢占 24–25 日短暂好天气窗口。' },
    ],
    segmentStatuses: [
      { nodeId: 'c3_6400', placeLabel: '6400m 流动气象台', status: '23日 22:00 发信号弹确认 24 日好天气窗口。' },
    ],
    outcome: '关键气象窗口预报直接决定了总攻成败（26 日果真暴风雪封山）。',
    sources: ['气象20', '郭60'],
  },
  {
    id: 'weng_qingzhang',
    name: '翁庆章（医务组）',
    group: '保障与运输',
    role: '中国登山队医务组组长',
    age1960: '常驻 6400m 医务站',
    initials: '医',
    accentColor: '#0f766e',
    participationType: 'segment',
    segmentRange: ['base_camp_1960', 'c3_6400'],
    segmentLabel: '分段参与：BC (5120m) → C3 (6400m) 一线医务站',
    bioTokens: [
      { text: '常驻 ' },
      { text: 'C3（6400m）', entity: { type: 'node', id: 'c3_6400' } },
      { text: ' 救治高山病与冻伤队员。据其回忆，全队共 34 人轻重冻伤、2 名队员牺牲；' },
      { text: '王富洲', entity: { type: 'person', id: 'wang_fuzhou' } },
      { text: ' 出发前曾向他告别称“我这次豁出去了”。' },
    ],
    segmentStatuses: [
      { nodeId: 'c3_6400', placeLabel: '6400m 医务站', status: '接诊下撤重度冻伤队员，抢救屈银华双脚。' },
    ],
    outcome: '保全了大批重度冻伤队员生命。',
    sources: ['北凌19'],
  },
  {
    id: 'shi_jing_laba',
    name: '石竞、拉八才仁',
    group: '保障与运输',
    role: '高海拔运输与 8500m 建营骨干',
    age1960: '高营突击运输',
    initials: '建',
    accentColor: '#0f766e',
    participationType: 'segment',
    segmentRange: ['base_camp_1960', 'c8_8500'],
    segmentLabel: '分段参与：BC (5120m) → 8500m 第八号营地',
    bioTokens: [
      { text: '5月3日与 ' },
      { text: '贡布', entity: { type: 'person', id: 'gonpo' } },
      { text: ' 穿越 ' },
      { text: '黄带', entity: { type: 'node', id: 'yellow_band' } },
      { text: ' 留下建立 ' },
      { text: '8500m 第八号营地', entity: { type: 'node', id: 'c8_8500' } },
      { text: '，名列 1960 年 5 月 29 日《人民日报》公布的 13 名到达 8500 米队员名单。' },
    ],
    segmentStatuses: [
      { nodeId: 'c8_8500', placeLabel: '8500m 建营', status: '背负物资建立最高突击营地。' },
    ],
    outcome: '为总攻突击队创造了海拔 8500m 的出发跳板。',
    sources: ['人日0529', '郭60'],
  },
  {
    id: 'zhang_luo',
    name: '张俊岩、罗志升',
    group: '保障与运输',
    role: '先遣组与各海拔段物资运输负责人',
    age1960: '3月3日首批抵 BC',
    initials: '运',
    accentColor: '#0f766e',
    participationType: 'segment',
    segmentRange: ['base_camp_1960', 'camp_8100'],
    segmentLabel: '分段参与：BC (5120m) → 8100m 营地物资铺设',
    bioTokens: [
      { text: '3月3日率先遣组抵 ' },
      { text: '大本营（BC）', entity: { type: 'node', id: 'base_camp_1960' } },
      { text: '，预存数千公斤装备食品；5月22日将补给顶至 ' },
      { text: '8100m 营地', entity: { type: 'node', id: 'camp_8100' } },
      { text: '，保障突击组轻装冲刺。' },
    ],
    segmentStatuses: [
      { nodeId: 'base_camp_1960', placeLabel: 'BC 先遣建营', status: '建立 BC 至 C3 补给线。' },
      { nodeId: 'camp_8100', placeLabel: '8100m 物资站', status: '5月22日完成高海拔补给前送。' },
    ],
    outcome: '张俊岩名列 1960 年 5 月 29 日报道“到达 8100 米”11 人名单。',
    sources: ['人日0529', '郭60'],
  },
];

export interface GeoMediaItem {
  readonly id: string;
  readonly nodeId: string;
  readonly coordinates: readonly [number, number];
  readonly locationCertainty: 'exact_photo' | 'associated_area';
  readonly title: string;
  readonly captureYear: string;
  readonly mediaCategory: 'geotagged_photo' | 'historical_plate';
  readonly caption: string;
  readonly archiveNote: string;
  readonly sourceLabel: string;
  readonly thumbUrl: string;
  readonly fullUrl: string;
}

export const EVEREST_MEDIA: readonly GeoMediaItem[] = [
  {
    id: 'media_rongbuk_monastery',
    nodeId: 'rongbuk_monastery',
    coordinates: [86.8278, 28.1972],
    locationCertainty: 'exact_photo',
    title: '绒布寺与珠穆朗玛峰北坡远景',
    captureYear: '实景地貌对照',
    mediaCategory: 'geotagged_photo',
    caption: '位于绒布河谷下游的绒布寺远望珠峰北壁。1960 年登山队大本营位于绒布寺以南谷地，二者并非同一点。',
    archiveNote: '实景地貌对照图（Wikimedia Commons），用于区分绒布寺与 1960 年 5120m 登山队大本营。',
    sourceLabel: 'Wikimedia Commons (CC BY-SA 3.0)',
    thumbUrl: '/media/rongbuk_monastery-thumb.webp',
    fullUrl: '/media/rongbuk_monastery-full.webp',
  },
  {
    id: 'media_bc_north',
    nodeId: 'base_camp_1960',
    coordinates: [86.8519, 28.1415],
    locationCertainty: 'exact_photo',
    title: '绒布河谷大本营望珠峰北壁全景',
    captureYear: '2006 实景地貌对照',
    mediaCategory: 'geotagged_photo',
    caption: '自北坡绒布河谷大本营方向正望珠穆朗玛峰北壁与中绒布冰川谷口，可直观理解 1960 年 5120m 大本营所处谷地地貌。',
    archiveNote: '1960 年《人民画报》第 13 期载有大本营誓师与营地原照（见 Internet Archive CP197301）；此处本地离线配图为 Wikimedia Commons 实景地貌对照图。',
    sourceLabel: 'Luca Galuzzi / Wikimedia Commons (CC BY-SA 2.5)',
    thumbUrl: '/media/base_camp_north-thumb.webp',
    fullUrl: '/media/base_camp_north-full.webp',
  },
  {
    id: 'media_north_col',
    nodeId: 'c4_north_col',
    coordinates: [86.9275, 28.0176],
    locationCertainty: 'exact_photo',
    title: '北坳（Chang La · 7007m）冰雪陡壁实景',
    captureYear: '地貌实景对照',
    mediaCategory: 'geotagged_photo',
    caption: '连接东绒布冰川与东北山脊的咽喉隘口——北坳 400 米高冰雪陡壁与冰裂缝区。1960 年许竞、刘连满等在此反复修路架梯。',
    archiveNote: '1960 年《人民画报》第 13 期封面为陈雷生摄影《攀登珠穆朗玛峰》（北坳冰壁攀登）；此处本地离线配图为北坳实景地貌对照图。',
    sourceLabel: 'Wikimedia Commons (CC BY-SA)',
    thumbUrl: '/media/north_col-thumb.webp',
    fullUrl: '/media/north_col-full.webp',
  },
  {
    id: 'media_1922_expedition',
    nodeId: 'c3_6400',
    coordinates: [86.9122, 28.0531],
    locationCertainty: 'associated_area',
    title: '1922 年早期北坡摄影测绘设备历史照',
    captureYear: '1922 历史档案照（公版）',
    mediaCategory: 'geotagged_photo',
    caption: '1922 年英国珠峰北坡考察队摄影师 John Noel 在东绒布冰川区域架设摄影器材的历史原照，与本切片叠加的 1922 RGS 地形图同属早期北坡测绘史料。',
    archiveNote: '公版历史照片（Public Domain），关联至东绒布冰川 C3 区域。',
    sourceLabel: 'Wikimedia Commons / Public Domain (1922)',
    thumbUrl: '/media/expedition_1922-thumb.webp',
    fullUrl: '/media/expedition_1922-full.webp',
  },
  {
    id: 'media_iss_north',
    nodeId: 'second_step',
    coordinates: [86.9274, 27.9918],
    locationCertainty: 'associated_area',
    title: '空间站视角：东绒布冰川、北坳与东北山脊全走廊',
    captureYear: 'NASA ISS066 航拍实景',
    mediaCategory: 'geotagged_photo',
    caption: '国际空间站斜拍珠峰北侧完整地形：清晰呈现东绒布冰川、章子峰、北坳与东北山脊（黄带、8500m、第二台阶至顶峰）的空间关系。',
    archiveNote: 'NASA 公版影像（ISS066-E-86251），用于对照 1960 年 8500m→第二台阶→顶峰山脊走向；1960 年 5 月 25 日 04:20 夜间登顶因无照明未拍顶峰照，天明后屈银华于约 8700m 处回拍顶峰方向（见史61附评论）。',
    sourceLabel: 'NASA Earth Observatory / Wikimedia Commons (Public Domain)',
    thumbUrl: '/media/iss_north_side-thumb.webp',
    fullUrl: '/media/iss_north_side-full.webp',
  },
];
