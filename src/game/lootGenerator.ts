import type {
  AchievementDef,
  ArchetypeId,
  CampaignStageDef,
  CrosshairPrefs,
  CrosshairShape,
  DiscardSkillId,
  DiscardSkillMeta,
  ElementId,
  ElementMeta,
  EliteAffixId,
  EliteAffixMeta,
  GameModeId,
  GameModeMeta,
  GrenadeModDef,
  GrenadeModId,
  HunterClassDef,
  HunterId,
  JiahaoAwmMilestoneDef,
  JiahaoMetaRankField,
  LegendaryEffectId,
  MagazineId,
  ManufacturerId,
  ManufacturerStyle,
  MayhemLevelDef,
  MetaProgression,
  MetaRankField,
  MusicSelectionId,
  NamedLegendaryDef,
  NextWaveRouteDef,
  OpticId,
  RarityId,
  RarityMeta,
  ShrineKind,
  ShrineMeta,
  SpeedrunBestRecord,
  SpeedrunCourseId,
  SpeedrunCourseMeta,
  SpeedrunMedal,
  StyleRankId,
  TrainRouteId,
  TrainRouteMeta,
  UpgradeDef,
  WaveModeId,
  WaveModeMeta,
  WeaponEnchantId,
  WeaponEnchantMeta,
  WeaponItem,
} from './types';

export const META_STORAGE_KEY = 'kairos-fps-meta-v1';
export const CROSSHAIR_STORAGE_KEY = 'kairos-fps-crosshair-v1';
export const RHYTHM_MODE_STORAGE_KEY = 'kairos-fps-rhythm-v1';
export const MUSIC_VOLUME_STORAGE_KEY = 'kairos-fps-music-vol-v1';
export const MUSIC_SELECTION_STORAGE_KEY = 'kairos-fps-music-sel-v1';
export const BULLET_TIME_STORAGE_KEY = 'kairos-fps-bullettime-v1';
export const SPEEDRUN_RECORDS_STORAGE_KEY = 'kairos-fps-speedrun-v1';
export const SPEEDRUN_RUSH_STORAGE_KEY = 'kairos-fps-speedrun-rush-v1';
export const CAMPAIGN_STORAGE_KEY = 'kairos-fps-grand-campaign-v1';
export const ENCHANT_SHARD_COST = 5;

export function loadBulletTimePref(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(BULLET_TIME_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function saveBulletTimePref(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(BULLET_TIME_STORAGE_KEY, enabled ? '1' : '0');
  } catch {
    // ignore storage quota errors
  }
}

export function loadSpeedrunRecords(): Partial<Record<SpeedrunCourseId, SpeedrunBestRecord>> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(SPEEDRUN_RECORDS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Partial<Record<SpeedrunCourseId, SpeedrunBestRecord>>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveSpeedrunRecord(
  courseId: SpeedrunCourseId,
  timeSec: number,
  medal: SpeedrunMedal,
  bulletTimeUsed: boolean
): { isNewBest: boolean; prevBestSec: number | null; record: SpeedrunBestRecord } {
  const all = loadSpeedrunRecords();
  const prev = all[courseId] ?? null;
  const rounded = Number(timeSec.toFixed(2));
  const now = new Date();
  const dateLabel = `${now.getMonth() + 1}/${now.getDate()}`;
  const isNewBest = !prev || rounded < prev.bestTimeSec;
  const record: SpeedrunBestRecord = isNewBest
    ? { bestTimeSec: rounded, medal, bulletTimeUsed, dateLabel }
    : prev;
  if (isNewBest && typeof window !== 'undefined') {
    try {
      all[courseId] = record;
      window.localStorage.setItem(SPEEDRUN_RECORDS_STORAGE_KEY, JSON.stringify(all));
    } catch {
      // ignore storage quota errors
    }
  }
  return { isNewBest, prevBestSec: prev ? prev.bestTimeSec : null, record };
}

export const SPEEDRUN_RUSH_PAR = {
  devSec: 72.0,
  aceSec: 94.0,
  sSec: 128.0,
  aSec: 172.0,
} as const;

export function computeSpeedrunRushMedal(totalTimeSec: number): SpeedrunMedal {
  if (totalTimeSec <= SPEEDRUN_RUSH_PAR.devSec) return 'DEV';
  if (totalTimeSec <= SPEEDRUN_RUSH_PAR.aceSec) return 'ACE';
  if (totalTimeSec <= SPEEDRUN_RUSH_PAR.sSec) return 'S';
  if (totalTimeSec <= SPEEDRUN_RUSH_PAR.aSec) return 'A';
  return 'B';
}

export function loadSpeedrunRushRecord(): SpeedrunBestRecord | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(SPEEDRUN_RUSH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SpeedrunBestRecord | null;
    return parsed && typeof parsed.bestTimeSec === 'number' ? parsed : null;
  } catch {
    return null;
  }
}

export function saveSpeedrunRushRecord(
  totalTimeSec: number,
  medal: SpeedrunMedal,
  bulletTimeUsed: boolean,
  stageSplits?: number[]
): { isNewBest: boolean; prevBestSec: number | null; record: SpeedrunBestRecord } {
  const prev = loadSpeedrunRushRecord();
  const rounded = Number(totalTimeSec.toFixed(2));
  const now = new Date();
  const dateLabel = `${now.getMonth() + 1}/${now.getDate()}`;
  const isNewBest = !prev || rounded < prev.bestTimeSec;
  const record: SpeedrunBestRecord = isNewBest
    ? {
        bestTimeSec: rounded,
        medal,
        bulletTimeUsed,
        dateLabel,
        ...(stageSplits && stageSplits.length > 0 ? { stageSplits: [...stageSplits] } : {}),
      }
    : prev;
  if (isNewBest && typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(SPEEDRUN_RUSH_STORAGE_KEY, JSON.stringify(record));
    } catch {
      // ignore storage quota errors
    }
  }
  return { isNewBest, prevBestSec: prev ? prev.bestTimeSec : null, record };
}

export const CAMPAIGN_STAGES: readonly CampaignStageDef[] = [
  {
    index: 1,
    arenaId: 'plaza',
    mode: 'arena',
    name: '竞技场 I · 圣城广场 (W1–W5)',
    shortName: '圣城广场',
    accentHex: '#00D2FF',
    worldTier: 1,
    startWave: 1,
    clearWave: 5,
  },
  {
    index: 2,
    arenaId: 'citadel',
    mode: 'arena',
    name: '竞技场 II · 轨道堡垒 (W6–W10)',
    shortName: '轨道堡垒',
    accentHex: '#FF4D4D',
    worldTier: 1,
    startWave: 6,
    clearWave: 10,
  },
  {
    index: 3,
    arenaId: 'sky-islands',
    mode: 'sky-islands',
    name: '浮空群岛 · 天穹游猎',
    shortName: '浮空群岛',
    accentHex: '#00E5FF',
    worldTier: 2,
  },
  {
    index: 4,
    arenaId: 'train-heist',
    mode: 'train-heist',
    name: '列车 I · 沙漠金库快车',
    shortName: '沙漠专列',
    accentHex: '#FFB900',
    worldTier: 2,
  },
  {
    index: 5,
    arenaId: 'train-orbital',
    mode: 'train-heist',
    name: '列车 II · 轨道磁浮专列',
    shortName: '磁浮专列',
    accentHex: '#00E5FF',
    worldTier: 3,
  },
  {
    index: 6,
    arenaId: 'train-foundry',
    mode: 'train-heist',
    name: '列车 III · 熔炉装甲列车',
    shortName: '熔炉专列',
    accentHex: '#FF5722',
    worldTier: 3,
  },
  {
    index: 7,
    arenaId: 'speedrun-1',
    mode: 'speedrun',
    name: '跑酷 01 · 霓虹天台突袭',
    shortName: '跑酷 01',
    accentHex: '#00E5FF',
    worldTier: 1,
  },
  {
    index: 8,
    arenaId: 'speedrun-2',
    mode: 'speedrun',
    name: '跑酷 02 · 裂隙垂直跃塔',
    shortName: '跑酷 02',
    accentHex: '#B66CFF',
    worldTier: 1,
  },
  {
    index: 9,
    arenaId: 'speedrun-3',
    mode: 'speedrun',
    name: '跑酷 03 · 熔炉极速走廊',
    shortName: '跑酷 03',
    accentHex: '#FF6A2A',
    worldTier: 1,
  },
  {
    index: 10,
    arenaId: 'speedrun-4',
    mode: 'speedrun',
    name: '跑酷 04 · 天穹弹射栈道',
    shortName: '跑酷 04',
    accentHex: '#00E5FF',
    worldTier: 1,
  },
  {
    index: 11,
    arenaId: 'speedrun-5',
    mode: 'speedrun',
    name: '跑酷 05 · 秘藏终极圣殿',
    shortName: '跑酷 05',
    accentHex: '#FF3B5C',
    worldTier: 1,
  },
  {
    index: 12,
    arenaId: 'vertical-tower',
    mode: 'vertical-tower',
    name: '逃生塔 · 深渊熔炉竖井',
    shortName: '垂直逃生塔',
    accentHex: '#FF6A2A',
    worldTier: 3,
  },
  {
    index: 13,
    arenaId: 'neon-viaduct',
    mode: 'campaign-finale',
    name: '终章 I · 霓虹断桥·裂隙突围',
    shortName: '霓虹断桥',
    accentHex: '#D875FF',
    worldTier: 4,
  },
  {
    index: 14,
    arenaId: 'orbital-reactor',
    mode: 'campaign-finale',
    name: '终章 II · 轨道星核·反应堆强攻',
    shortName: '轨道星核',
    accentHex: '#00E5FF',
    worldTier: 4,
  },
  {
    index: 15,
    arenaId: 'vault-throne',
    mode: 'campaign-finale',
    name: '终章 III · 秘藏终极王座',
    shortName: '终极王座',
    accentHex: '#FF2D6F',
    worldTier: 5,
  },
];

export const CAMPAIGN_PAR = {
  devSec: 780.0,
  aceSec: 1020.0,
  sSec: 1320.0,
  aSec: 1680.0,
} as const;

export function computeCampaignMedal(totalTimeSec: number): SpeedrunMedal {
  if (totalTimeSec <= CAMPAIGN_PAR.devSec) return 'DEV';
  if (totalTimeSec <= CAMPAIGN_PAR.aceSec) return 'ACE';
  if (totalTimeSec <= CAMPAIGN_PAR.sSec) return 'S';
  if (totalTimeSec <= CAMPAIGN_PAR.aSec) return 'A';
  return 'B';
}

export function formatDurationClock(totalSec: number, includeDecimals = false): string {
  const safe = Math.max(0, totalSec);
  const mins = Math.floor(safe / 60);
  const rem = safe - mins * 60;
  const secStr = includeDecimals
    ? rem.toFixed(2).padStart(5, '0')
    : String(Math.floor(rem)).padStart(2, '0');
  return `${String(mins).padStart(2, '0')}:${secStr}`;
}

export function loadCampaignRecord(): SpeedrunBestRecord | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(CAMPAIGN_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SpeedrunBestRecord | null;
    return parsed && typeof parsed.bestTimeSec === 'number' ? parsed : null;
  } catch {
    return null;
  }
}

export function saveCampaignRecord(
  totalTimeSec: number,
  medal: SpeedrunMedal,
  bulletTimeUsed: boolean,
  stageSplits?: number[]
): { isNewBest: boolean; prevBestSec: number | null; record: SpeedrunBestRecord } {
  const prev = loadCampaignRecord();
  const rounded = Number(totalTimeSec.toFixed(2));
  const now = new Date();
  const dateLabel = `${now.getMonth() + 1}/${now.getDate()}`;
  const isNewBest = !prev || rounded < prev.bestTimeSec;
  const record: SpeedrunBestRecord = isNewBest
    ? {
        bestTimeSec: rounded,
        medal,
        bulletTimeUsed,
        dateLabel,
        ...(stageSplits && stageSplits.length > 0 ? { stageSplits: [...stageSplits] } : {}),
      }
    : prev;
  if (isNewBest && typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(CAMPAIGN_STORAGE_KEY, JSON.stringify(record));
    } catch {
      // ignore storage quota errors
    }
  }
  return { isNewBest, prevBestSec: prev ? prev.bestTimeSec : null, record };
}

export const GAME_MODE_LIST: readonly GameModeId[] = [
  'vertical-tower',
  'extraction-delve',
  'horde-bonk',
  'sky-islands',
  'train-heist',
  'speedrun',
  'arena',
];

export const GAME_MODE_META: Record<GameModeId, GameModeMeta> = {
  'vertical-tower': {
    id: 'vertical-tower',
    name: '🌋 垂直逃生塔',
    enName: 'ABYSS ASCENT',
    badge: 'V13 · 熔岩+10s续命',
    desc: '102m 五层垂直攀升竖井！脚下虚空熔岩持续抬升 + 10 秒击杀续命表，靠飞索/踩头/飞踢冲上塔顶决战魔方 Boss！',
    accentHex: '#FF6A2A',
    defaultArena: 'vertical-tower',
  },
  'extraction-delve': {
    id: 'extraction-delve',
    name: '🔐 秘藏深潜·搜打撤',
    enName: 'VAULT DELVE',
    badge: 'V13 · 24格保险库',
    desc: '5 层风险博弈！清房抉择绿舱 15s 守点撤离入永久保险库 vs 红门深潜搏翻倍红字与芯片，1 格安全箱防爆保底！',
    accentHex: '#35F2A1',
    defaultArena: 'extraction-delve',
  },
  'horde-bonk': {
    id: 'horde-bonk',
    name: '⚡ 3D 割草潮汐',
    enName: 'HORDE BONK 3D',
    badge: 'V13 · 5分钟核弹流',
    desc: '5 分钟无休敌潮！吃磁吸经验晶块秒升 3 选 1，解锁飞刀阵/浮游炮/滑铲电网/奇点空袭 4 大自动轨道副武器！',
    accentHex: '#D875FF',
    defaultArena: 'horde-bonk',
  },
  'sky-islands': {
    id: 'sky-islands',
    name: '🏝 浮空群岛游猎',
    enName: 'SKY ARCHIPELAGO',
    badge: 'V11 · 9岛无限升层',
    desc: '9 座立体悬浮空岛 + 5 处精英核心据点 + 挑战祭坛/宝藏怪/裂隙尖塔 + 局内构筑卡 + 护盾巨像，通关可无限升层！',
    accentHex: '#00E5FF',
    defaultArena: 'sky-islands',
  },
  'train-heist': {
    id: 'train-heist',
    name: '🚂 疾驰列车劫案',
    enName: 'VAULT EXPRESS',
    badge: 'V11.2 · 3列专列轮换',
    desc: '3 条独立主题专列（沙漠金库 / 轨道磁浮 / 熔炉双核），5 节车厢各有建筑与机关，通关升阶自动换乘下一列！',
    accentHex: '#FFB900',
    defaultArena: 'train-heist',
  },
  speedrun: {
    id: 'speedrun',
    name: '⚡ 魂枪速通 & 连闯',
    enName: 'MICRO SPEEDRUN',
    badge: 'V11.2 · 重生点+RUSH',
    desc: '5 张高技巧赛道 + 5 关连闯马拉松！全关布设 3D 重生点，失误 0.1s 就近复活绝不踢回第一关！',
    accentHex: '#FF4D8D',
    defaultArena: 'speedrun-1',
  },
  arena: {
    id: 'arena',
    name: '🏟 经典秘藏竞技场',
    enName: 'CLASSIC ARENA',
    badge: '双幕肉鸽刷宝',
    desc: '经典第一幕广场 + 第二幕轨道裂隙堡垒纯歼灭刷宝、山神/鲜血祭坛、抛币瞬填与红字收藏。',
    accentHex: '#B66CFF',
    defaultArena: 'plaza',
  },
  'campaign-finale': {
    id: 'campaign-finale',
    name: '👑 终章秘藏远征',
    enName: 'VAULT FINALE',
    badge: 'V14 · 3大原创终章+零号收割者',
    desc: '霓虹断桥裂隙突围 → 轨道星核低重破核 → 秘藏终极王座决战全新原创 Boss 裂隙死神·零号收割者！',
    accentHex: '#FF2D6F',
    defaultArena: 'neon-viaduct',
  },
};

export const TRAIN_ROUTES: readonly TrainRouteMeta[] = [
  {
    id: 'train-heist',
    index: 1,
    name: '01 · 沙漠金库快车',
    shortName: '沙漠快车',
    badge: '经典4段 · 镇压者',
    subtitle: '荒漠红日五节装甲列 · Car 3 激光金库 + Car 4 双供能塔 + 车头镇压者',
    accentHex: '#FFB900',
  },
  {
    id: 'train-orbital',
    index: 2,
    name: '02 · 轨道磁浮专列',
    shortName: '磁浮专列',
    badge: '低重断轨 · 执政官',
    subtitle: '低重高空霓虹天轨 · 车厢断轨飞索跃迁 + 宝藏狂徒 + 飞行执政官 Boss',
    accentHex: '#00E5FF',
  },
  {
    id: 'train-foundry',
    index: 3,
    name: '03 · 熔炉装甲重列',
    shortName: '熔炉重列',
    badge: '双炉核心 · 风险祭坛',
    subtitle: '炽焰黑钢军火专列 · Car 2 风险祭坛 + 高频激光阵 + Car 5 左右双引擎核',
    accentHex: '#FF5722',
  },
];

export const TRAIN_ROUTE_MAP: Record<TrainRouteId, TrainRouteMeta> = {
  'train-heist': TRAIN_ROUTES[0],
  'train-orbital': TRAIN_ROUTES[1],
  'train-foundry': TRAIN_ROUTES[2],
};

export function isTrainArenaId(id: string): id is TrainRouteId {
  return id === 'train-heist' || id === 'train-orbital' || id === 'train-foundry';
}

export const SPEEDRUN_COURSES: readonly SpeedrunCourseMeta[] = [
  {
    id: 'speedrun-1',
    index: 1,
    name: '01 · 霓虹天台突袭',
    subtitle: '三段高楼天台飞跃 · 8 目标',
    devSec: 10.8,
    aceSec: 14.0,
    sSec: 19.0,
    aSec: 26.0,
    targetCount: 8,
    accentHex: '#00E5FF',
  },
  {
    id: 'speedrun-2',
    index: 2,
    name: '02 · 裂隙垂直跃塔',
    subtitle: '螺旋立体攀塔捷径 · 9 目标',
    devSec: 12.2,
    aceSec: 16.0,
    sSec: 22.0,
    aSec: 30.0,
    targetCount: 9,
    accentHex: '#B66CFF',
  },
  {
    id: 'speedrun-3',
    index: 3,
    name: '03 · 熔炉极速走廊',
    subtitle: '激光滑铲 + 跨渊飞索 · 10 目标',
    devSec: 14.0,
    aceSec: 18.0,
    sSec: 25.0,
    aSec: 34.0,
    targetCount: 10,
    accentHex: '#FF6A2A',
  },
  {
    id: 'speedrun-4',
    index: 4,
    name: '04 · 天穹弹射栈道',
    subtitle: '低重浮空叠台 + 弃枪捷径 · 12 目标',
    devSec: 15.5,
    aceSec: 20.0,
    sSec: 27.0,
    aSec: 36.0,
    targetCount: 12,
    accentHex: '#00E5FF',
  },
  {
    id: 'speedrun-5',
    index: 5,
    name: '05 · 秘藏终极圣殿',
    subtitle: '激光长廊 + 双层神殿 + 守门精英 · 14 目标',
    devSec: 18.5,
    aceSec: 24.0,
    sSec: 32.0,
    aSec: 42.0,
    targetCount: 14,
    accentHex: '#FF3B5C',
  },
];

export const SPEEDRUN_COURSE_MAP: Record<SpeedrunCourseId, SpeedrunCourseMeta> = {
  'speedrun-1': SPEEDRUN_COURSES[0],
  'speedrun-2': SPEEDRUN_COURSES[1],
  'speedrun-3': SPEEDRUN_COURSES[2],
  'speedrun-4': SPEEDRUN_COURSES[3],
  'speedrun-5': SPEEDRUN_COURSES[4],
};

export function computeSpeedrunMedal(courseId: SpeedrunCourseId, timeSec: number): SpeedrunMedal {
  const c = SPEEDRUN_COURSE_MAP[courseId];
  if (timeSec <= c.devSec) return 'DEV';
  if (timeSec <= c.aceSec) return 'ACE';
  if (timeSec <= c.sSec) return 'S';
  if (timeSec <= c.aSec) return 'A';
  return 'B';
}

export const DISCARD_SKILL_META: Record<DiscardSkillId, DiscardSkillMeta> = {
  'blast-jump': {
    id: 'blast-jump',
    name: '🚀 爆裂升空跳',
    shortTag: '弃枪升空',
    desc: '牺牲霰弹枪垂直爆射升空 + 震退周围敌人，轻松直上高楼！',
    hex: '#FF6A2A',
    rgb: [1.0, 0.42, 0.16],
  },
  'phantom-dash': {
    id: 'phantom-dash',
    name: '⚡ 幻影突刺斩',
    shortTag: '弃枪突刺',
    desc: '牺牲连发枪沿 3D 准星极速突刺 15m，沿途撞穿敌人瞬杀！',
    hex: '#00E5FF',
    rgb: [0.0, 0.9, 1.0],
  },
  'meteor-slam': {
    id: 'meteor-slam',
    name: '☄ 流星砸地 / 瞬闪',
    shortTag: '弃枪砸地',
    desc: '空中牺牲狙击/追踪枪极速俯冲 7m 震波秒杀；地面触发极速移速与双跳刷新！',
    hex: '#B66CFF',
    rgb: [0.71, 0.42, 1.0],
  },
};

export function getDiscardSkillForArchetype(archetype: ArchetypeId): DiscardSkillId {
  if (archetype === 'scatter') return 'blast-jump';
  if (archetype === 'rail' || archetype === 'seeker') return 'meteor-slam';
  // carbine, twin, sidearm -> fast mobility phantom-dash!
  return 'phantom-dash';
}

export function loadRhythmModePref(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(RHYTHM_MODE_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function saveRhythmModePref(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(RHYTHM_MODE_STORAGE_KEY, enabled ? '1' : '0');
  } catch {
    // Ignore storage errors
  }
}

const VALID_MUSIC_SELECTIONS: ReadonlySet<string> = new Set<MusicSelectionId>([
  'auto',
  'off',
  'lobby-horizon',
  'plaza-synthwave',
  'citadel-industrial',
  'sky-aurora',
  'train-desperado',
  'foundry-overdrive',
  'speedrun-hyper',
  'boss-overlord',
  'delve-noir',
  'tower-ascension',
  'orbital-drift',
  'jade-blade',
  'kairos-finale',
]);

export function loadMusicVolumePref(): number {
  if (typeof window === 'undefined') return 0.68;
  try {
    const raw = window.localStorage.getItem(MUSIC_VOLUME_STORAGE_KEY);
    if (raw === null) return 0.68;
    const parsed = Number(raw);
    return Number.isFinite(parsed) ? Math.max(0, Math.min(1, parsed)) : 0.68;
  } catch {
    return 0.68;
  }
}

export function saveMusicVolumePref(vol: number): void {
  if (typeof window === 'undefined') return;
  try {
    const clamped = Math.max(0, Math.min(1, Number.isFinite(vol) ? vol : 0.68));
    window.localStorage.setItem(MUSIC_VOLUME_STORAGE_KEY, String(Number(clamped.toFixed(2))));
  } catch {
    // Ignore storage errors
  }
}

export function loadMusicSelectionPref(): MusicSelectionId {
  if (typeof window === 'undefined') return 'auto';
  try {
    const raw = window.localStorage.getItem(MUSIC_SELECTION_STORAGE_KEY);
    if (raw && VALID_MUSIC_SELECTIONS.has(raw)) {
      return raw as MusicSelectionId;
    }
    return 'auto';
  } catch {
    return 'auto';
  }
}

export function saveMusicSelectionPref(sel: MusicSelectionId): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(MUSIC_SELECTION_STORAGE_KEY, sel);
  } catch {
    // Ignore storage errors
  }
}

export const WEAPON_ENCHANT_LIST: readonly WeaponEnchantId[] = [
  'micro-missiles',
  'acid-pool',
  'gravity-crit',
  'frost-reload',
  'coin-surge',
];

export const WEAPON_ENCHANT_META: Record<WeaponEnchantId, WeaponEnchantMeta> = {
  'micro-missiles': {
    id: 'micro-missiles',
    name: '微飞弹齐射',
    shortTag: '★ 微飞弹',
    desc: '每开火 3 发自动射出 1 枚追踪微型元素飞弹，撞击引发 3.2m 范围爆破！',
    hex: '#FF7833',
    rgb: [1.0, 0.47, 0.2],
  },
  'acid-pool': {
    id: 'acid-pool',
    name: '元素灼烧池',
    shortTag: '★ 元素池',
    desc: '暴击或击杀在落点留下 4.5s 地面元素池，持续灼伤踏入敌军并挂元素触发反应！',
    hex: '#3EC427',
    rgb: [0.24, 0.82, 0.2],
  },
  'gravity-crit': {
    id: 'gravity-crit',
    name: '引力暴击涡',
    shortTag: '★ 引力涡',
    desc: '暴击或爆头引发微型引力塌缩，把周围 5.5m 敌军强行拉向落点方便集火！',
    hex: '#B66CFF',
    rgb: [0.71, 0.42, 1.0],
  },
  'frost-reload': {
    id: 'frost-reload',
    name: '换弹极寒新星',
    shortTag: '★ 寒冰换弹',
    desc: '换弹瞬间在周身爆发 6.5m 极寒新星（击中金币瞬填升级至 9m），冻结敌军 2.5s 易触发碎冰！',
    hex: '#09C5C1',
    rgb: [0.04, 0.85, 0.88],
  },
  'coin-surge': {
    id: 'coin-surge',
    name: '金币共鸣炮',
    shortTag: '★ 金币共鸣',
    desc: '命中秘藏金币额外裂变 2 道副射线横扫次级目标，并立即返还 50% 金币充能！',
    hex: '#FFB900',
    rgb: [1.0, 0.76, 0.08],
  },
};

export const WAVE_MODE_META: Record<WaveModeId, WaveModeMeta> = {
  exterminate: {
    id: 'exterminate',
    name: '经典歼灭',
    shortTag: '全清突围',
    desc: '肃清本波全部敌军并应对词缀精英。',
    accentHex: '#00D2FF',
  },
  adrenaline: {
    id: 'adrenaline',
    name: '肾上腺素狂飙',
    shortTag: '⏱ 12秒死神倒计时',
    desc: '开局 12s 生命倒计时，移速+18%/射速+20%！普杀+2.8s，爆头/处决/弹反/金币+4.5s！',
    accentHex: '#FF4D4D',
  },
  beacon: {
    id: 'beacon',
    name: '秘藏信标占点',
    shortTag: '📡 占点核爆',
    desc: '站入发光信标圈充能至 100% 释放全屏清场核爆并赢额外 +6 碎片！',
    accentHex: '#FFB900',
  },
  pylons: {
    id: 'pylons',
    name: '裂隙母巢拆除',
    shortTag: '🔮 拆 3 座母巢',
    desc: '场地刷新 3 座持续吐怪的裂隙方尖碑，优先拆毁全部母巢并清掉残敌！',
    accentHex: '#B66CFF',
  },
};

export const SHRINE_META: Record<ShrineKind, ShrineMeta> = {
  mountain: {
    kind: 'mountain',
    name: '⛰ 山之挑战祭坛',
    subtitle: '额外召唤 2 只词缀精英 · 清波精选掉落翻倍 +6 碎片',
    costLabel: '高危豪赌',
    accentHex: '#00D2FF',
    rgb: [0.0, 0.86, 1.0],
  },
  blood: {
    kind: 'blood',
    name: '🩸 鲜血交易祭坛',
    subtitle: '献祭 35% 当前生命 → +8 碎片 + 全技能刷新 + 1 附魔卷轴',
    costLabel: '消耗 35% HP',
    accentHex: '#FF3B30',
    rgb: [1.0, 0.24, 0.22],
  },
};

export const GRENADE_MODS: readonly GrenadeModDef[] = [
  {
    id: 'singularity',
    name: '奇点黑洞雷',
    enName: 'SINGULARITY VORTEX',
    tag: '聚怪内爆',
    desc: '展开 1.8s 紫色引力奇点，把 9.5m 内敌军强力吸聚浮空后引爆！',
    accentHex: '#B66CFF',
    rgb: [0.71, 0.42, 1.0],
    cooldown: 8.5,
  },
  {
    id: 'cluster-bounce',
    name: '五连弹跳核弹',
    enName: 'MIRV BOUNCE CLUSTER',
    tag: '掩体清场',
    desc: '触地弹跳并裂变出 4 颗子母高爆雷，横扫掩体后与高台敌群！',
    accentHex: '#FF7833',
    rgb: [1.0, 0.47, 0.2],
    cooldown: 8.0,
  },
  {
    id: 'arc-seeker',
    name: '电弧追踪猎手雷',
    enName: 'ARC SEEKER ORDNANCE',
    tag: '追踪破盾',
    desc: '自动锁定高危敌军（狙击手/术士/Boss）并引爆高压连锁闪电！',
    accentHex: '#00D2FF',
    rgb: [0.0, 0.82, 1.0],
    cooldown: 7.5,
  },
];

export const GRENADE_MOD_MAP: Record<GrenadeModId, GrenadeModDef> = Object.fromEntries(
  GRENADE_MODS.map((g) => [g.id, g])
) as Record<GrenadeModId, GrenadeModDef>;

export const CROSSHAIR_COLOR_PRESETS: readonly { label: string; hex: string }[] = [
  { label: '青电', hex: '#00D2FF' },
  { label: '秘藏金', hex: '#FFB900' },
  { label: '极光绿', hex: '#6BE858' },
  { label: '绯红', hex: '#FF4D4D' },
  { label: '纯白', hex: '#FFFFFF' },
];

export const DEFAULT_CROSSHAIR_PREFS: CrosshairPrefs = {
  shape: 'cross',
  color: '#00D2FF',
  thickness: 2,
  centerDot: true,
  dynamicSpread: true,
};

const VALID_CROSSHAIR_SHAPES: readonly CrosshairShape[] = ['cross', 'dot', 'diamond', 'bracket'];

export function loadCrosshairPrefs(): CrosshairPrefs {
  const base: CrosshairPrefs = { ...DEFAULT_CROSSHAIR_PREFS };
  if (typeof window === 'undefined') return base;
  try {
    const raw = window.localStorage.getItem(CROSSHAIR_STORAGE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<CrosshairPrefs> | null;
    if (!parsed || typeof parsed !== 'object') return base;
    if (parsed.shape && VALID_CROSSHAIR_SHAPES.includes(parsed.shape)) base.shape = parsed.shape;
    if (typeof parsed.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(parsed.color)) base.color = parsed.color;
    if (typeof parsed.thickness === 'number' && Number.isFinite(parsed.thickness)) {
      base.thickness = Math.max(1.5, Math.min(4, Number(parsed.thickness.toFixed(1))));
    }
    if (typeof parsed.centerDot === 'boolean') base.centerDot = parsed.centerDot;
    if (typeof parsed.dynamicSpread === 'boolean') base.dynamicSpread = parsed.dynamicSpread;
  } catch {
    // Ignore storage errors
  }
  return base;
}

export function saveCrosshairPrefs(prefs: CrosshairPrefs): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CROSSHAIR_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage errors
  }
}

export const HUNTER_QUIPS: Record<
  HunterId,
  Record<'singularity' | 'grappleAirKill' | 'slotJackpot' | 'slotBomb' | 'styleSSS' | 'portal' | 'archonKill', string>
> = {
  vex: {
    singularity: '“全部聚到中心点了——这不就是现成的连环爆头靶场吗？”',
    grappleAirKill: '“飞索腾空一枪锁头！这才是真正的空中狙击艺术。”',
    slotJackpot: '“头奖！看来凯罗斯的概率女神今天站在准星这边。”',
    slotBomb: '“莫西！谁往老虎机里塞了实弹手雷——快滑铲！”',
    styleSSS: '“SSS 评级达成！全场都在我的慢动作镜头里。”',
    portal: '“秘藏传送门已开启——下一站，轨道裂隙堡垒！”',
    archonKill: '“猩红执政官已坠机！这就是精准爆头的终极答案。”',
  },
  titan: {
    singularity: '“奇点吸住他们了！都别跑，吃我一记重装齐射！”',
    grappleAirKill: '“重装战士照样飞索凌空轰炸！天降正义！”',
    slotJackpot: '“叮叮叮！红字神枪到手，这波门票赚翻了！”',
    slotBomb: '“哎哟喂，老虎机脾气还挺暴躁——举盾顶住！”',
    styleSSS: '“SSS 满格狂潮！凯罗斯重盾卫今天无人能挡！”',
    portal: '“时间守护者倒下了！迈进传送门，去拆了轨道堡垒！”',
    archonKill: '“飞得再高也照样给你轰下来！双幕全通！”',
  },
  rift: {
    singularity: '“吸成一团了？正好一记月牙剑气全斩了！”',
    grappleAirKill: '“飞索滞空瞬杀！速度感和帅气度双双爆表！”',
    slotJackpot: '“欧皇时刻！新神枪配我这把刀皮绝了！”',
    slotBomb: '“卧槽老虎机炸膛啦！滑铲跳闪人——！”',
    styleSSS: '“SSS 至高风范！慢一步都看不见我的尾灯！”',
    portal: '“走走走，跳进秘藏传送门去二楼天桥继续飙速！”',
    archonKill: '“猩红执政官也追不上我的剑刃风暴！凯罗斯归我了！”',
  },
  jiahao: {
    singularity: '“全挤在一块？AWM 穿糖葫芦，一枪不空！”',
    grappleAirKill: '“动力喷气凌空瞬狙——你不行，下一个！”',
    slotJackpot: '“头奖武器？不错，正好拆成秘藏碎片，我只要我把 AWM！”',
    slotBomb: '“老虎机塞雷？我有磁吸 C4，比它更炸！”',
    styleSSS: '“SSS 游龙身法拉满——我从来都唔会输！”',
    portal: '“传送门开了，来同下个赛场继续玩！”',
    archonKill: '“猩红执政官？一枪入魂，我从来都唔会输！”',
  },
};

/** Upgrades an existing weapon cleanly to targetWave (or +7% overcharge if already at/above targetWave) */
export function upgradeWeaponToWave(weapon: WeaponItem, targetWave: number): { weapon: WeaponItem; overcharged: boolean } {
  const curScale = 1 + Math.max(0, weapon.level - 1) * 0.085;
  const newWave = Math.max(weapon.level, targetWave);
  const targetScale = 1 + Math.max(0, newWave - 1) * 0.085;
  const overcharged = targetWave <= weapon.level;
  const mult = overcharged ? 1.07 : Math.max(1.07, targetScale / Math.max(0.5, curScale));
  const nextDamage = Math.max(weapon.damage + 2, Math.round(weapon.damage * mult));
  const rarityMeta = RARITY_TABLE[weapon.rarity];
  const nextScore = Math.round(
    nextDamage * weapon.pellets * weapon.fireRate * (1 + weapon.critChance * (weapon.critMult - 1)) * 0.45 +
      rarityMeta.pips * 52 +
      (weapon.rarity === 'pearl' ? 115 : weapon.rarity === 'seraph' ? 155 : weapon.rarity === 'legendary' ? 55 : 0)
  );
  return {
    overcharged,
    weapon: {
      ...weapon,
      level: overcharged ? weapon.level + 1 : newWave,
      damage: nextDamage,
      itemScore: Math.max(weapon.itemScore + 15, nextScore),
      ...(weapon.isAwm ? { isAwm: true, magSize: 999, ammo: 999 } : {}),
    },
  };
}

export const ELITE_AFFIX_LIST: readonly EliteAffixId[] = ['aegis', 'berserk', 'vampiric', 'cryo-nova'];

export const ELITE_AFFIX_META: Record<EliteAffixId, EliteAffixMeta> = {
  aegis: {
    id: 'aegis',
    label: '超载护盾',
    shortTag: '★ 护盾精英',
    desc: '附带厚重蓝盾且每 4.5s 自动微充，必须用电击/超载强破！',
    hex: '#00D2FF',
    rgb: [0.0, 0.82, 1.0],
  },
  berserk: {
    id: 'berserk',
    label: '狂暴猎杀',
    shortTag: '★ 狂暴精英',
    desc: '移速与射速 +32%，半血以下进入赤红狂暴冲锋！',
    hex: '#FF4D4D',
    rgb: [1.0, 0.28, 0.24],
  },
  vampiric: {
    id: 'vampiric',
    label: '汲血虹吸',
    shortTag: '★ 汲血精英',
    desc: '命中玩家时吸取回复自身护盾/生命，严禁站桩对射！',
    hex: '#D452FF',
    rgb: [0.83, 0.32, 1.0],
  },
  'cryo-nova': {
    id: 'cryo-nova',
    label: '极寒新星',
    shortTag: '★ 极寒精英',
    desc: '破盾或击杀瞬间释放 4.5m 冰霜脉冲波，切记拉开距离！',
    hex: '#09C5C1',
    rgb: [0.04, 0.85, 0.88],
  },
};

export const STYLE_RANK_ORDER: readonly StyleRankId[] = ['D', 'C', 'B', 'A', 'S', 'SS', 'SSS'];

export const STYLE_RANK_META: Record<
  StyleRankId,
  {
    threshold: number;
    title: string;
    color: string;
    scoreMult: number;
    damageMult: number;
    cooldownRate: number;
    speedBonus: number;
    luckBonus: number;
  }
> = {
  D: { threshold: 0, title: 'DULL', color: '#8D9DB5', scoreMult: 1.0, damageMult: 1.0, cooldownRate: 1.0, speedBonus: 0, luckBonus: 0 },
  C: { threshold: 20, title: 'CRISP', color: '#4FA1D9', scoreMult: 1.15, damageMult: 1.08, cooldownRate: 1.08, speedBonus: 0.03, luckBonus: 0.08 },
  B: { threshold: 45, title: 'BRUTAL', color: '#3EC427', scoreMult: 1.3, damageMult: 1.16, cooldownRate: 1.16, speedBonus: 0.06, luckBonus: 0.16 },
  A: { threshold: 75, title: 'ANARCHIC', color: '#FFB900', scoreMult: 1.5, damageMult: 1.25, cooldownRate: 1.25, speedBonus: 0.09, luckBonus: 0.32 },
  S: { threshold: 112, title: 'SAVAGE', color: '#FF7833', scoreMult: 1.75, damageMult: 1.36, cooldownRate: 1.35, speedBonus: 0.12, luckBonus: 0.55 },
  SS: { threshold: 158, title: 'STYLISH!', color: '#E298A7', scoreMult: 2.0, damageMult: 1.48, cooldownRate: 1.45, speedBonus: 0.14, luckBonus: 0.8 },
  SSS: { threshold: 215, title: 'SUPREME VAULT!', color: '#09C5C1', scoreMult: 2.25, damageMult: 1.62, cooldownRate: 1.6, speedBonus: 0.16, luckBonus: 1.15 },
};

export const RARITY_TABLE: Record<RarityId, RarityMeta> = {
  common: {
    id: 'common',
    name: '普通',
    enName: 'COMMON',
    hex: '#EAEAEA',
    lightHex: '#6E7480',
    rgb: [0.92, 0.92, 0.92],
    pips: 1,
    damageMult: 1.0,
    beamHeight: 4.6,
  },
  uncommon: {
    id: 'uncommon',
    name: '精良',
    enName: 'UNCOMMON',
    hex: '#3EC427',
    lightHex: '#239618',
    rgb: [0.24, 0.77, 0.15],
    pips: 2,
    damageMult: 1.05,
    beamHeight: 5.8,
  },
  rare: {
    id: 'rare',
    name: '稀有',
    enName: 'RARE',
    hex: '#4FA1D9',
    lightHex: '#1B75BC',
    rgb: [0.31, 0.63, 0.85],
    pips: 3,
    damageMult: 1.1,
    beamHeight: 7.4,
  },
  epic: {
    id: 'epic',
    name: '史诗',
    enName: 'EPIC',
    hex: '#AE4FCE',
    lightHex: '#852EA8',
    rgb: [0.68, 0.31, 0.81],
    pips: 4,
    damageMult: 1.16,
    beamHeight: 9.2,
  },
  legendary: {
    id: 'legendary',
    name: '传奇',
    enName: 'LEGENDARY',
    hex: '#FCB100',
    lightHex: '#D97A00',
    rgb: [0.99, 0.69, 0.0],
    pips: 5,
    damageMult: 1.24,
    beamHeight: 11.8,
  },
  pearl: {
    id: 'pearl',
    name: '珍珠',
    enName: 'PEARLESCENT',
    hex: '#09C5C1',
    lightHex: '#068F8C',
    rgb: [0.04, 0.77, 0.76],
    pips: 5,
    damageMult: 1.3,
    beamHeight: 13.6,
  },
  seraph: {
    id: 'seraph',
    name: '炽天使',
    enName: 'SERAPH',
    hex: '#E298A7',
    lightHex: '#BD4B6B',
    rgb: [0.89, 0.6, 0.65],
    pips: 5,
    damageMult: 1.35,
    beamHeight: 15.2,
  },
};

export const ELEMENT_TABLE: Record<ElementId, ElementMeta> = {
  kinetic: {
    id: 'kinetic',
    name: '动能穿甲',
    shortName: '动能',
    hex: '#E8EEF5',
    rgb: [0.91, 0.93, 0.96],
    vsShield: 0.85,
    vsArmor: 0.85,
    vsFlesh: 1.0,
    critBonus: 0.12,
    words: ['BLAM!', 'CRACK!', 'POW!'],
  },
  shock: {
    id: 'shock',
    name: '电击高频',
    shortName: '电击',
    hex: '#00D2FF',
    rgb: [0.0, 0.82, 1.0],
    vsShield: 2.2,
    vsArmor: 0.58,
    vsFlesh: 0.92,
    critBonus: 0,
    words: ['ZAP!', 'BZZT!', 'VOLT!'],
  },
  corrosive: {
    id: 'corrosive',
    name: '腐蚀强酸',
    shortName: '腐蚀',
    hex: '#3EC427',
    rgb: [0.24, 0.77, 0.15],
    vsShield: 0.58,
    vsArmor: 2.0,
    vsFlesh: 0.82,
    critBonus: 0,
    words: ['MELT!', 'ACID!', 'HISS!'],
  },
  incendiary: {
    id: 'incendiary',
    name: '炽焰爆燃',
    shortName: '火焰',
    hex: '#FF4D4D',
    rgb: [1.0, 0.3, 0.3],
    vsShield: 0.55,
    vsArmor: 0.55,
    vsFlesh: 2.0,
    critBonus: 0,
    words: ['BURN!', 'BOOM!', 'SCORCH!'],
  },
  cryo: {
    id: 'cryo',
    name: '极寒结晶',
    shortName: '冰霜',
    hex: '#09C5C1',
    rgb: [0.04, 0.77, 0.76],
    vsShield: 0.78,
    vsArmor: 1.45,
    vsFlesh: 1.12,
    critBonus: 0.25,
    words: ['SNAP!', 'FROST!', 'SHATTER!'],
  },
};

export const MANUFACTURER_STYLES: Record<ManufacturerId, ManufacturerStyle> = {
  daedalus: {
    id: 'daedalus',
    code: 'DAE',
    name: '代达罗斯 DAEDALUS',
    bodyColor: [0.22, 0.27, 0.36],
    trimColor: [1.0, 0.73, 0.0],
    accentHex: '#FFB900',
    perkLabel: '击杀回弹+提速',
    perkDetail: '击杀自动回填 30% 弹匣并获得 2.5s 射速 +18%',
  },
  order: {
    id: 'order',
    code: 'ORD',
    name: '秩序教团 ORDER',
    bodyColor: [0.85, 0.89, 0.94],
    trimColor: [0.0, 0.82, 1.0],
    accentHex: '#00D2FF',
    perkLabel: '开镜充能脉冲',
    perkDetail: '开镜蓄力至满后释放 2.15× 伤害穿透脉冲光束',
  },
  ripper: {
    id: 'ripper',
    code: 'RIP',
    name: '撕裂者 RIPPER',
    bodyColor: [0.3, 0.27, 0.24],
    trimColor: [0.96, 0.82, 0.25],
    accentHex: '#F4D03F',
    perkLabel: '热机加速+高热溅射',
    perkDetail: '持续射击最高额外 +45% 射速，高热附带元素溅射',
  },
  jakobs: {
    id: 'jakobs',
    code: 'JAK',
    name: '雅各布斯 JAKOBS',
    bodyColor: [0.24, 0.22, 0.21],
    trimColor: [0.82, 0.49, 0.22],
    accentHex: '#E7820B',
    perkLabel: '暴击天生跳弹',
    perkDetail: '暴击/爆头自动弹射 60% 伤害追踪跳弹',
  },
  tediore: {
    id: 'tediore',
    code: 'TED',
    name: '泰迪奥尔 TEDIORE',
    bodyColor: [0.86, 0.43, 0.14],
    trimColor: [0.94, 0.96, 0.98],
    accentHex: '#FF7833',
    perkLabel: 'R 抛枪爆破',
    perkDetail: '换弹丢出旋转飞枪引爆剩余弹药（可配分裂子母雷）',
  },
  maliwan: {
    id: 'maliwan',
    code: 'MAL',
    name: '马里旺 MALIWAN',
    bodyColor: [0.23, 0.16, 0.36],
    trimColor: [1.0, 0.31, 0.64],
    accentHex: '#FF4FA3',
    perkLabel: 'C 双元素切换',
    perkDetail: '随时切换双属性元素，轻松触发融化/超载元素反应',
  },
};

/** 10 True Rule-Bending Named Red-Text Legendary / Pearlescent / Seraph Weapons */
export const NAMED_LEGENDARIES: readonly NamedLegendaryDef[] = [
  {
    id: 'hellwalker',
    name: '地狱行者',
    enName: 'SPEEDLOADN HELLWALKER',
    rarity: 'legendary',
    manufacturer: 'jakobs',
    archetype: 'scatter',
    element: 'incendiary',
    perkTag: '地狱吉他火浪',
    perkDesc: '双管重金属烈焰喷子：每次开火奏响电吉他拨弦并放出击退火环！',
    redText: '“于是那家伙在凯罗斯奏响了第一记失真重金属和弦！”',
    dmgMult: 1.14,
    rofMult: 1.22,
    magOverride: 2,
    pelletsOverride: 8,
  },
  {
    id: 'conference-call',
    name: '会议召唤',
    enName: 'CONFERENCE CALL',
    rarity: 'legendary',
    manufacturer: 'daedalus',
    archetype: 'scatter',
    element: 'shock',
    perkTag: '双侧交叉光束',
    perkDesc: '命中目标后从左右两侧横向额外扫出 2 排交叉高能电束！',
    redText: '“让我们把整座竞技场的敌人都拉进这场电话会议吧。”',
    dmgMult: 1.02,
    rofMult: 1.18,
    pelletsOverride: 6,
    pierceAdd: 1,
  },
  {
    id: 'infinity',
    name: '无限',
    enName: 'INFINITY',
    rarity: 'legendary',
    manufacturer: 'ripper',
    archetype: 'twin',
    element: 'kinetic',
    perkTag: '无限弹药 · ∞ 弹道',
    perkDesc: '永不消耗弹药也无需换弹，以 ∞ 字形高密弹幕倾泻火力！',
    redText: '“比你想象的更接近无限大——松开扳机算我输。”',
    dmgMult: 0.92,
    rofMult: 1.32,
    magOverride: 1,
    pelletsOverride: 1,
  },
  {
    id: 'norfleet',
    name: '诺法特',
    enName: 'NORFLEET',
    rarity: 'pearl',
    manufacturer: 'maliwan',
    archetype: 'seeker',
    element: 'shock',
    altElement: 'incendiary',
    perkTag: '5.5m 能量核球',
    perkDesc: '发射高能元素等离子球，撞击敌军或墙体引发 5.5m 毁灭核爆！',
    redText: '“把整座轨道电站的电容塞进枪管，顺带附赠耳鸣警告。”',
    dmgMult: 1.48,
    rofMult: 0.42,
    magOverride: 6,
  },
  {
    id: 'chrono-rift',
    name: '时空裂隙',
    enName: 'CHRONO RIFT',
    rarity: 'pearl',
    manufacturer: 'order',
    archetype: 'rail',
    element: 'cryo',
    perkTag: '爆头时空停滞场',
    perkDesc: '爆头在目标周围 6m 展开 1.2s 时空力场，敌军大幅减速 75%！',
    redText: '“时间守护者看完面板沉默了三秒——因为他自己也被冻住了。”',
    dmgMult: 1.12,
    rofMult: 1.0,
    pierceAdd: 2,
  },
  {
    id: 'lyuda',
    name: '柳达',
    enName: 'LYUDA',
    rarity: 'legendary',
    manufacturer: 'jakobs',
    archetype: 'rail',
    element: 'corrosive',
    perkTag: '中程三分穿甲狙',
    perkDesc: '单发狙击弹飞行途中横向分裂为 3 发并排穿甲弹，一枪穿一排！',
    redText: '“男人死在枪下，传奇活在三联爆头音效里。”',
    dmgMult: 0.86,
    rofMult: 1.28,
    pelletsOverride: 1,
    pierceAdd: 2,
  },
  {
    id: 'plasma-coil',
    name: '等离子线圈',
    enName: 'PLASMA COIL',
    rarity: 'pearl',
    manufacturer: 'maliwan',
    archetype: 'carbine',
    element: 'shock',
    altElement: 'corrosive',
    perkTag: '双频过载四连发',
    perkDesc: '每次扣动扳机轰出高暴击四联过载电浆脉冲，破盾融甲双霸主！',
    redText: '“马里旺双频核心超载警告：请务必按 C 轮流给他们上电上酸。”',
    dmgMult: 0.68,
    rofMult: 0.92,
    pelletsOverride: 4,
    chainAdd: 1,
  },
  {
    id: 'anarchy',
    name: '无政府',
    enName: 'ANARCHY',
    rarity: 'legendary',
    manufacturer: 'tediore',
    archetype: 'scatter',
    element: 'incendiary',
    perkTag: '击杀/抛枪叠层×10',
    perkDesc: '击杀或抛枪叠加混乱层数（最高 10 层，伤害 +140%），越疯越强！',
    redText: '“精准度是什么？能吃吗？把弹匣扔出去炸就完事了！”',
    dmgMult: 1.0,
    rofMult: 1.15,
  },
  {
    id: 'sandhawk',
    name: '沙鹰',
    enName: 'SAND HAWK',
    rarity: 'legendary',
    manufacturer: 'daedalus',
    archetype: 'twin',
    element: 'cryo',
    perkTag: '飞鹰五发翼形阵',
    perkDesc: '每次开火展开 5 发飞鹰翼形水平弹幕，贴脸与中距瞬间融化 Boss！',
    redText: '“像凯罗斯沙暴里的猎鹰——振翅一击，五发齐中。”',
    dmgMult: 0.74,
    rofMult: 0.96,
    pelletsOverride: 5,
  },
  {
    id: 'vault-seraph',
    name: '炽天使圣裁',
    enName: 'SERAPH JUDGMENT',
    rarity: 'seraph',
    manufacturer: 'order',
    archetype: 'seeker',
    element: 'shock',
    perkTag: '击杀天基光柱爆',
    perkDesc: '穿透 + 连锁电弧，每次击杀在目标处轰下一道炽天使轨道光柱！',
    redText: '“炽天使翼纹激活：在凯罗斯的苍穹之下，没有掩体能挡住天罚。”',
    dmgMult: 1.15,
    rofMult: 1.1,
    pierceAdd: 2,
    chainAdd: 2,
  },
];

export const NAMED_LEGENDARY_MAP: Record<LegendaryEffectId, NamedLegendaryDef> = Object.fromEntries(
  NAMED_LEGENDARIES.map((d) => [d.id, d])
) as Record<LegendaryEffectId, NamedLegendaryDef>;

export const HUNTER_CLASSES: HunterClassDef[] = [
  {
    id: 'vex',
    code: 'VH-01 // VEX',
    name: '幽影神枪手 VEX',
    role: '精准爆头 · 时空狙杀',
    accentHex: '#00D2FF',
    maxHp: 115,
    maxShield: 120,
    moveSpeed: 8.6,
    critBonus: 0.14,
    fireRateMult: 1.04,
    reloadSpeedMult: 1.24,
    dashCooldown: 1.1,
    shieldNovaOnBreak: false,
    actionSkillId: 'phase-hunt',
    actionSkillName: '相位猎杀',
    actionSkillDesc: '4.5s 子弹时间（敌速×0.34）· 弱点锁定放大 +45% 爆头伤 · 爆头免费回弹并延长时间！',
    actionSkillDuration: 4.5,
    actionSkillCooldown: 18,
    perkSummary: '暴击 +14% · 换弹 +24% · 专属大招【相位猎杀】子弹时间弱点锁头',
    flavor: '“只要准星咬住青色锁定环，时间都会为你停下。”',
  },
  {
    id: 'titan',
    code: 'VH-02 // TITAN',
    name: '凯罗斯重盾卫 TITAN',
    role: '重装壁垒 · 破盾震荡',
    accentHex: '#FFB900',
    maxHp: 145,
    maxShield: 175,
    moveSpeed: 7.9,
    critBonus: 0.06,
    fireRateMult: 1.0,
    reloadSpeedMult: 1.0,
    dashCooldown: 1.3,
    shieldNovaOnBreak: true,
    actionSkillId: 'kairos-aegis',
    actionSkillName: '凯罗斯壁垒',
    actionSkillDesc: '满盾砸地释放 11m 聚怪冲击波，展开 7s 单向增伤六边形能量盾墙（穿盾子弹 +45% 伤 +1 穿透）！',
    actionSkillDuration: 7.0,
    actionSkillCooldown: 20,
    perkSummary: '护盾 175 · 破盾自动新星 · 专属大招【凯罗斯壁垒】挡弹增伤盾墙',
    flavor: '“躲在我的金色六边形壁垒后面，把每颗子弹都变成穿甲炮！”',
  },
  {
    id: 'rift',
    code: 'VH-03 // RIFT',
    name: '疾风撕裂者 RIFT',
    role: '裂隙刀客 · 零冷却滑铲',
    accentHex: '#FF4D4D',
    maxHp: 120,
    maxShield: 110,
    moveSpeed: 9.5,
    critBonus: 0.08,
    fireRateMult: 1.2,
    reloadSpeedMult: 1.08,
    dashCooldown: 0.8,
    shieldNovaOnBreak: false,
    actionSkillId: 'rift-blade-storm',
    actionSkillName: '裂隙剑刃风暴',
    actionSkillDesc: '6s 自动拔出 3D 刀皮超频：滑铲零冷却、移速 +28%，轻重斩挥出 14m 穿透月牙剑气波（击杀延长）！',
    actionSkillDuration: 6.0,
    actionSkillCooldown: 17,
    perkSummary: '移速 +15% · 射速 +20% · 专属大招【裂隙剑刃风暴】拔刀远程月牙剑气',
    flavor: '“谁说 3 号槽刀皮只能用来检视？看我六秒斩穿整座竞技场！”',
  },
  {
    id: 'jiahao',
    code: 'VH-04 // 嘉豪',
    name: '游龙狙神 嘉豪',
    role: '无限拉栓 AWM · 空枪阶梯 C4',
    accentHex: '#22E58A',
    maxHp: 120,
    maxShield: 120,
    moveSpeed: 6.6,
    critBonus: 0.16,
    fireRateMult: 1.0,
    reloadSpeedMult: 1.0,
    dashCooldown: 6.0,
    shieldNovaOnBreak: false,
    actionSkillId: 'jiahao-jet',
    actionSkillName: '动力喷气',
    actionSkillDesc: '动力喷气推进（默认 [V]，选人向导可自定义，击杀立刻刷新）；[G] 磁吸 C4；全枪械侧置翠绿镭射与 45° 战术据枪；走路默认龙游步（[Alt] 开关，亦可 [Z↔Shift] 手搓）！',
    actionSkillDuration: 0.28,
    actionSkillCooldown: 6.0,
    perkSummary: '无限拉栓 AWM 吞噬拆枪升阶 · 16张专属强化卡 · 局外永久成长树 · 动力喷气击杀刷新',
    flavor: '“我来同你玩——你不行，下一个。我从来都唔会输。”',
  },
];

export interface JiahaoMissPenaltyDef {
  id: 'off' | 'light' | 'escalating' | 'classic';
  label: string;
  shortBadge: string;
  accentHex: string;
  summary: string;
}

export const JIAHAO_MISS_PENALTY_TIERS: readonly JiahaoMissPenaltyDef[] = [
  {
    id: 'off',
    label: '关闭',
    shortBadge: '空枪无罚',
    accentHex: '#22E58A',
    summary: 'AWM 空枪无脚底 C4，纯享狙击与喷气身法',
  },
  {
    id: 'light',
    label: '轻罚',
    shortBadge: '原地可躲',
    accentHex: '#FFB900',
    summary: '每次空枪原地落 0.85s 可躲 C4（75 伤 · 喷气/走位可逃，顺带炸怪）',
  },
  {
    id: 'escalating',
    label: '阶梯',
    shortBadge: '3级阶梯',
    accentHex: '#FF7A2F',
    summary: '1 空原地可躲 → 2 空贴脚 140 伤 → 3 空进 FFYL 抢救（FFYL 再空自裁，命中清零）',
  },
  {
    id: 'classic',
    label: '经典',
    shortBadge: '1空自裁',
    accentHex: '#FF3B30',
    summary: '原版硬核：空枪 1 次即 0.60s 脚底 C4 自裁（跳过 FFYL 直接 Game Over）',
  },
];

export const MAYHEM_LEVELS: readonly MayhemLevelDef[] = [
  {
    level: 0,
    name: '标准突围',
    badge: 'M0',
    enemyHpMult: 1.0,
    enemyDmgMult: 1.0,
    scoreMult: 1.0,
    lootLuckBonus: 0,
    shardMult: 1.0,
    gravityMult: 1.0,
    headshotMultBonus: 0,
    grenadeCdMult: 1.0,
    reactionBoost: 1.0,
    modifierTitle: '经典平衡体验',
    modifierDesc: '无额外战场变异，原汁原味凯罗斯刷宝节奏。',
  },
  {
    level: 1,
    name: '混乱 I · 狂暴锁头',
    badge: 'M1',
    enemyHpMult: 1.22,
    enemyDmgMult: 1.12,
    scoreMult: 1.25,
    lootLuckBonus: 0.45,
    shardMult: 1.3,
    gravityMult: 1.0,
    headshotMultBonus: 0.45,
    grenadeCdMult: 1.0,
    reactionBoost: 1.0,
    modifierTitle: '精准赏金',
    modifierDesc: '敌军血量 +22%，全武器爆头倍率额外 +0.45×，传奇掉率提升！',
  },
  {
    level: 2,
    name: '混乱 II · 凯罗斯低重力',
    badge: 'M2',
    enemyHpMult: 1.45,
    enemyDmgMult: 1.22,
    scoreMult: 1.5,
    lootLuckBonus: 0.9,
    shardMult: 1.6,
    gravityMult: 0.68,
    headshotMultBonus: 0.3,
    grenadeCdMult: 0.9,
    reactionBoost: 1.1,
    modifierTitle: '低重力空战',
    modifierDesc: '全局重力降至 0.68×，跳跃与跳板滞空翻倍，畅爽空中狙杀！',
  },
  {
    level: 3,
    name: '混乱 III · 手雷超频狂潮',
    badge: 'M3',
    enemyHpMult: 1.72,
    enemyDmgMult: 1.34,
    scoreMult: 1.85,
    lootLuckBonus: 1.35,
    shardMult: 2.0,
    gravityMult: 0.84,
    headshotMultBonus: 0.35,
    grenadeCdMult: 0.7,
    reactionBoost: 1.25,
    modifierTitle: '战术手雷狂潮',
    modifierDesc: '战术手雷冷却缩减 30% 且元素反应 +25%，碎片收益翻倍！',
  },
  {
    level: 4,
    name: '混乱 IV · 元素过载',
    badge: 'M4',
    enemyHpMult: 2.05,
    enemyDmgMult: 1.48,
    scoreMult: 2.25,
    lootLuckBonus: 1.9,
    shardMult: 2.5,
    gravityMult: 0.84,
    headshotMultBonus: 0.45,
    grenadeCdMult: 0.7,
    reactionBoost: 1.6,
    modifierTitle: '元素反应狂暴',
    modifierDesc: '融化/超载/碎冰反应伤害 ×1.6，大幅提升珍珠级神枪掉率！',
  },
  {
    level: 5,
    name: '混乱 V · 秘藏终极混沌',
    badge: 'M5',
    enemyHpMult: 2.45,
    enemyDmgMult: 1.65,
    scoreMult: 2.8,
    lootLuckBonus: 2.6,
    shardMult: 3.2,
    gravityMult: 0.76,
    headshotMultBonus: 0.6,
    grenadeCdMult: 0.65,
    reactionBoost: 1.75,
    modifierTitle: '终极刷宝盛宴',
    modifierDesc: '低重力 + 极速手雷 + 反应 ×1.75 + 爆头 +0.6×，满地传奇/珍珠/炽天使光柱！',
  },
];

export const ACHIEVEMENTS: readonly AchievementDef[] = [
  { id: 'first-blood', title: '凯罗斯初战', desc: '单局击杀达到 15 名敌军', icon: '★' },
  { id: 'style-sss', title: '至高风范 SSS', desc: '战斗中将风格评级拉满至 SSS', icon: '⚡' },
  { id: 'goblin-slayer', title: '宝藏终结者', desc: '在逃逸前击杀 1 只黄金寻宝狂徒', icon: '💎' },
  { id: 'boss-breaker', title: '时间粉碎者', desc: '击碎护盾水晶并击杀时间守护者', icon: '☠' },
  { id: 'reaction-master', title: '元素炼金师', desc: '单局触发 6 次以上元素组合反应', icon: '✦' },
  { id: 'perfect-hands', title: '弹币神枪手', desc: '单局通过击中秘藏金币完成 5 次瞬填满弹', icon: '🪙' },
  { id: 'codex-collector', title: '红字收藏家', desc: '在图鉴中发现 5 把以上具名红字神枪', icon: '🔥' },
  { id: 'mayhem-survivor', title: '混乱征服者', desc: '在混乱 III 及以上难度通过第 5 波', icon: '♛' },
  { id: 'aerial-grapple', title: '飞索空战王', desc: '触发飞索抓钩并在滞空期间击杀 1 名敌军', icon: '⚡' },
  { id: 'citadel-conqueror', title: '堡垒终结者', desc: '在第二关轨道裂隙堡垒击败猩红执政官', icon: '👑' },
];

export const META_RANK_DEFS: readonly {
  field: MetaRankField;
  name: string;
  desc: string;
  perLevel: string;
  maxLevel: number;
  baseCost: number;
}[] = [
  { field: 'shield', name: '秘藏护盾电容', desc: '永久提升初始与最大护盾上限', perLevel: '+6% / 级', maxLevel: 5, baseCost: 8 },
  { field: 'crit', name: '弱点校准镜片', desc: '永久提升所有武器暴击倍率', perLevel: '+8% / 级', maxLevel: 5, baseCost: 10 },
  { field: 'luck', name: '黄金秘藏气运', desc: '永久提高传奇/珍珠/炽天使掉率', perLevel: '+10% / 级', maxLevel: 5, baseCost: 12 },
  { field: 'skill', name: 'ECHO-4 技能超频', desc: '永久加快专属 Q 大招充能速度', perLevel: '+6% / 级', maxLevel: 5, baseCost: 10 },
];

export const JIAHAO_META_RANK_FIELDS: readonly JiahaoMetaRankField[] = [
  'awmBolt',
  'jetDrive',
  'c4Payload',
  'dragonParry',
];

export const JIAHAO_META_RANK_DEFS: readonly {
  field: JiahaoMetaRankField;
  name: string;
  desc: string;
  perLevel: string;
  maxLevel: number;
  baseCost: number;
}[] = [
  {
    field: 'awmBolt',
    name: 'AWM 游龙枪管淬火',
    desc: '永久提升嘉豪 AWM 基础伤害与拉栓循环射速',
    perLevel: '+5% 伤 · +3% 栓速 / 级',
    maxLevel: 5,
    baseCost: 10,
  },
  {
    field: 'jetDrive',
    name: '威龙推进核心',
    desc: '永久缩短动力喷气冷却并延长落地动能辅助持续时长',
    perLevel: '-5% 冷却 · +0.3s 动能 / 级',
    maxLevel: 5,
    baseCost: 10,
  },
  {
    field: 'c4Payload',
    name: '高能磁吸药柱',
    desc: '永久增强嘉豪磁吸 C4 的爆炸伤害与覆盖半径',
    perLevel: '+10% 伤 · +5% 半径 / 级',
    maxLevel: 5,
    baseCost: 10,
  },
  {
    field: 'dragonParry',
    name: '游龙淬体与弹反',
    desc: '永久提高拆枪淬炼经验获取，并强化 3 号刀弹反范围与反击威能',
    perLevel: '+8% 淬炼 · +8% 弹反 / 级',
    maxLevel: 5,
    baseCost: 12,
  },
];

export const JIAHAO_AWM_MAX_TIER = 10;

export const JIAHAO_SALVAGE_XP_BY_RARITY: Readonly<Record<RarityId, number>> = {
  common: 20,
  uncommon: 30,
  rare: 45,
  epic: 70,
  legendary: 110,
  pearl: 150,
  seraph: 200,
};

export const JIAHAO_AWM_MILESTONES: readonly JiahaoAwmMilestoneDef[] = [
  {
    tier: 2,
    code: 'T2 · 游龙初醒',
    name: '穿云初鸣',
    desc: 'AWM 直线穿透 +1，动力喷气落地「动能辅助」持续时间 +0.8s。',
  },
  {
    tier: 4,
    code: 'T4 · 瞬栓破甲',
    name: '疾风回盾',
    desc: 'AWM 拉栓循环加速 +12%，爆头命中额外回复 18 护盾并缩减 1.5s 磁吸 C4 冷却。',
  },
  {
    tier: 6,
    code: 'T6 · 翠绿鹰眼',
    name: '绝镜反杀',
    desc: '45° 战术据枪与高倍开镜暴击倍率 +0.30×；空枪原地 C4 对敌溅射伤害 +50% 且半径扩至 6.5m。',
  },
  {
    tier: 8,
    code: 'T8 · 游龙狙神',
    name: '弹跳喷流',
    desc: 'AWM 暴击/爆头自动弹射 65% 追踪跳弹；磁吸 C4 爆炸命中敌人立刻刷新动力喷气冷却！',
  },
];

export function getJiahaoAwmXpForTier(tier: number): number {
  const safeTier = Math.max(1, Math.floor(tier));
  if (safeTier >= JIAHAO_AWM_MAX_TIER) {
    return 320;
  }
  return 90 + (safeTier - 1) * 35;
}

export function getJiahaoSalvageXp(rarity: RarityId, dragonParryRank = 0): number {
  const base = JIAHAO_SALVAGE_XP_BY_RARITY[rarity] ?? 20;
  const mult = 1 + Math.max(0, Math.min(5, Math.floor(dragonParryRank))) * 0.08;
  return Math.round(base * mult);
}

export function getJiahaoMetaRankUpgradeCost(field: JiahaoMetaRankField, currentLevel: number): number {
  const def = JIAHAO_META_RANK_DEFS.find((d) => d.field === field);
  const base = def ? def.baseCost : 10;
  return Math.round(base * (currentLevel + 1));
}

export function createDefaultMetaProgression(): MetaProgression {
  return {
    vaultShards: 0,
    totalShardsEarned: 0,
    ranks: { shield: 0, crit: 0, luck: 0, skill: 0 },
    jiahaoRanks: { awmBolt: 0, jetDrive: 0, c4Payload: 0, dragonParry: 0 },
    discoveredLegendaries: [],
    achievements: [],
    highestWave: 0,
    highestMayhemCleared: 0,
    highestStyleRank: 'D',
    bossKills: 0,
    totalRuns: 0,
  };
}

export function loadMetaProgression(): MetaProgression {
  const base = createDefaultMetaProgression();
  if (typeof window === 'undefined') return base;
  try {
    const raw = window.localStorage.getItem(META_STORAGE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<MetaProgression> | null;
    if (!parsed || typeof parsed !== 'object') return base;
    if (typeof parsed.vaultShards === 'number' && Number.isFinite(parsed.vaultShards)) {
      base.vaultShards = Math.max(0, Math.floor(parsed.vaultShards));
    }
    if (typeof parsed.totalShardsEarned === 'number' && Number.isFinite(parsed.totalShardsEarned)) {
      base.totalShardsEarned = Math.max(0, Math.floor(parsed.totalShardsEarned));
    }
    if (parsed.ranks && typeof parsed.ranks === 'object') {
      for (const f of ['shield', 'crit', 'luck', 'skill'] as MetaRankField[]) {
        const v = parsed.ranks[f];
        if (typeof v === 'number' && Number.isFinite(v)) {
          base.ranks[f] = Math.max(0, Math.min(5, Math.floor(v)));
        }
      }
    }
    if (parsed.jiahaoRanks && typeof parsed.jiahaoRanks === 'object') {
      for (const f of JIAHAO_META_RANK_FIELDS) {
        const v = parsed.jiahaoRanks[f];
        if (typeof v === 'number' && Number.isFinite(v)) {
          base.jiahaoRanks[f] = Math.max(0, Math.min(5, Math.floor(v)));
        }
      }
    }
    if (Array.isArray(parsed.discoveredLegendaries)) {
      base.discoveredLegendaries = parsed.discoveredLegendaries.filter(
        (id): id is LegendaryEffectId => typeof id === 'string' && id in NAMED_LEGENDARY_MAP
      );
    }
    if (Array.isArray(parsed.achievements)) {
      base.achievements = parsed.achievements.filter((a): a is string => typeof a === 'string');
    }
    if (typeof parsed.highestWave === 'number') base.highestWave = Math.max(0, Math.floor(parsed.highestWave));
    if (typeof parsed.highestMayhemCleared === 'number') {
      base.highestMayhemCleared = Math.max(0, Math.min(5, Math.floor(parsed.highestMayhemCleared)));
    }
    if (parsed.highestStyleRank && STYLE_RANK_ORDER.includes(parsed.highestStyleRank)) {
      base.highestStyleRank = parsed.highestStyleRank;
    }
    if (typeof parsed.bossKills === 'number') base.bossKills = Math.max(0, Math.floor(parsed.bossKills));
    if (typeof parsed.totalRuns === 'number') base.totalRuns = Math.max(0, Math.floor(parsed.totalRuns));
  } catch {
    // Ignore storage errors
  }
  return base;
}

export function saveMetaProgression(meta: MetaProgression): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(META_STORAGE_KEY, JSON.stringify(meta));
  } catch {
    // Ignore storage errors
  }
}

export function getMetaRankUpgradeCost(field: MetaRankField, currentLevel: number): number {
  const def = META_RANK_DEFS.find((d) => d.field === field);
  const base = def ? def.baseCost : 10;
  return Math.round(base * (currentLevel + 1));
}

/** Deterministic PRNG (Mulberry32) for Daily Seed Challenge runs */
export function hashSeedString(seedStr: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h || 0x9e3779b9;
}

export function createSeededRng(seedStr: string): () => number {
  let a = hashSeedString(seedStr) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function getDailySeedString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `KAIROS-${y}-${m}-${d}`;
}

export const UPGRADE_POOL: UpgradeDef[] = [
  {
    id: 'crit-ricochet',
    code: 'MOD-RIC',
    name: '雅各布斯暴击跳弹',
    rarity: 'legendary',
    desc: '暴击率 +10%，每次暴击或爆头向附近敌人弹射一枚 65% 伤害追踪跳弹（与雅各布斯厂牌叠加）。',
    tag: '输出质变',
  },
  {
    id: 'shield-nova',
    code: 'MOD-SHD',
    name: '破盾电光新星',
    rarity: 'epic',
    desc: '护盾上限 +45%，护盾瞬间回满，护盾破裂时释放大范围电击震荡波。',
    tag: '生存反打',
  },
  {
    id: 'dash-mines',
    code: 'MOD-MNE',
    name: '滑铲喷气布雷',
    rarity: 'epic',
    desc: '滑铲冷却缩短 25%，每次滑铲在起点留下一枚 3D 高爆元素地雷。',
    tag: '机动清群',
  },
  {
    id: 'overclock-rof',
    code: 'MOD-ROF',
    name: '撕裂者超频击锤',
    rarity: 'rare',
    desc: '全武器射速 +16%，单发伤害 +8%，倾泻火力节奏更紧凑。',
    tag: '射速狂潮',
  },
  {
    id: 'quick-hands',
    code: 'MOD-MAG',
    name: '代达罗斯快拔供弹',
    rarity: 'rare',
    desc: '换弹速度 +35%，全武器弹匣容量 +35%（基于基础弹容）并立即补满弹药。',
    tag: '续航拉满',
  },
  {
    id: 'elemental-surge',
    code: 'MOD-ELM',
    name: '凯罗斯元素共鸣',
    rarity: 'epic',
    desc: '元素伤害额外 +30%，猎人主动大招充能速度加快 25%。',
    tag: '元素破防',
  },
  {
    id: 'vamp-siphon',
    code: 'MOD-VMP',
    name: '秘藏血肉虹吸',
    rarity: 'rare',
    desc: '生命上限 +35 并回复 50 生命，每次击杀回复 10 生命与 16 护盾。',
    tag: '击杀回血',
  },
  {
    id: 'heavy-caliber',
    code: 'MOD-AP',
    name: '钨芯重型穿甲弹',
    rarity: 'legendary',
    desc: '全武器伤害 +16%，且全部子弹额外获得 +1 次直线穿透！',
    tag: '穿透爆发',
  },
  {
    id: 'orbital-echo',
    code: 'MOD-NOV',
    name: 'ECHO-4 技能核芯',
    rarity: 'epic',
    desc: '猎人主动大招冷却缩减 30%，技能伤害、范围与持续威力提升 40%。',
    tag: '大招强化',
  },
  {
    id: 'second-wind-pro',
    code: 'MOD-FFL',
    name: '绝境秘藏引擎',
    rarity: 'rare',
    desc: '「殊死一搏」时间 +3 秒（抵消单波递减压力），暴击倍率 +0.25×，反杀复活手感更稳。',
    tag: '绝地反击',
  },
  {
    id: 'lucky-vault',
    code: 'MOD-LUK',
    name: '黄金秘藏掉宝护符',
    rarity: 'legendary',
    desc: '大幅提高清波与悬赏空投出红字/珍珠/炽天使精选武器概率，且立刻在前方空投一把史诗以上神枪！',
    tag: '欧皇掉宝',
  },
  {
    id: 'cryo-shatter',
    code: 'MOD-CRT',
    name: '零度碎裂暴击核',
    rarity: 'epic',
    desc: '暴击倍率直接 +0.32×，并提升 +8% 暴击率，精准压制 Boss 厚甲。',
    tag: 'Boss 杀手',
  },
  // V4 Build Archetype Cards (10 new cards)
  {
    id: 'shadow-backstab',
    code: 'MOD-BST',
    name: '幽影背刺处决',
    rarity: 'epic',
    desc: '3 号刀槽背刺伤害额外 +85%，背刺击杀立刻重置滑铲冷却并回复 35 护盾！',
    tag: '近战刀客',
  },
  {
    id: 'blade-vortex',
    code: 'MOD-VTX',
    name: '刃风震荡斩',
    rarity: 'rare',
    desc: '近战攻击距离 +40%，右键重斩额外爆发 4.5m 范围震荡气浪。',
    tag: '近战刀客',
  },
  {
    id: 'combo-momentum',
    code: 'MOD-STY',
    name: '炫技肾上腺素',
    rarity: 'epic',
    desc: '风格评级（D→SSS）每升一阶额外提供 +5% 移速与 +8% 全武器射速！',
    tag: '风格连击',
  },
  {
    id: 'aerial-gunsmith',
    code: 'MOD-AIR',
    name: '空中枪神姿态',
    rarity: 'legendary',
    desc: '滑铲跳或踩弹射跳板滞空期间，全武器伤害 +60% 且散布缩减 40%！',
    tag: '空战身法',
  },
  {
    id: 'perfect-reload-pro',
    code: 'MOD-RLD',
    name: '弹币瞬填超载',
    rarity: 'rare',
    desc: '击中秘藏金币触发马上换弹时，整梭子增伤从 +25% 跃升至 +55%，且瞬间回复 20 护盾！',
    tag: '弹币瞬填',
  },
  {
    id: 'elemental-catalyst',
    code: 'MOD-CAT',
    name: '元素反应催化核',
    rarity: 'legendary',
    desc: '融化核爆、超载连锁闪电与碎冰斩杀伤害 +65%、爆发范围 +35%！',
    tag: '元素反应',
  },
  {
    id: 'tediore-cluster',
    code: 'MOD-CLU',
    name: '泰迪奥尔分裂子母雷',
    rarity: 'epic',
    desc: '泰迪奥尔抛枪引爆时裂变出 3 颗弹跳追踪子母雷，抛枪伤害 +35%！',
    tag: '抛枪爆破',
  },
  {
    id: 'chaos-glass-cannon',
    code: 'CHS-GLS',
    name: '混沌契约 · 玻璃大炮',
    rarity: 'seraph',
    desc: '全武器伤害 +42%，技能威力 +25%！',
    penaltyDesc: '代价：最大护盾上限永久 -35%。',
    tag: '混沌双刃',
    isChaos: true,
  },
  {
    id: 'chaos-headhunter',
    code: 'CHS-HED',
    name: '混沌契约 · 绝命赏金',
    rarity: 'seraph',
    desc: '爆头暴击倍率提升 +0.65×，精准弱点伤害爆发！',
    penaltyDesc: '代价：非爆头身体伤害 -28%。',
    tag: '混沌双刃',
    isChaos: true,
  },
  {
    id: 'chaos-blood-pact',
    code: 'CHS-BLD',
    name: '混沌契约 · 血色狂潮',
    rarity: 'seraph',
    desc: '生命上限 +110、移速 +22%、每次击杀狂吸 35 生命！',
    penaltyDesc: '代价：护盾上限归零锁定，全程血肉搏命。',
    tag: '混沌双刃',
    isChaos: true,
  },
];

/** V12.4 Exclusive 16-card Build Pool for Hunter VH-04 // 嘉豪 (0 dead cards; 4 core archetypes) */
export const JIAHAO_UPGRADE_POOL: UpgradeDef[] = [
  // 1. 拉栓瞬狙 (4)
  {
    id: 'jh-quick-bolt',
    code: 'JH-BLT',
    name: '疾风拉栓机匣',
    rarity: 'rare',
    desc: 'AWM 拉栓射速 +14%，单发基础伤害 +7%，连狙节奏稳健提速。',
    tag: '拉栓瞬狙',
    hunterOnly: 'jiahao',
  },
  {
    id: 'jh-dragon-pierce',
    code: 'JH-PRC',
    name: '穿云钨芯狙弹',
    rarity: 'legendary',
    desc: 'AWM 伤害 +14%，直线穿透 +2；每次穿透 1 名敌人后，后续穿透伤害递增 +12%！',
    tag: '拉栓瞬狙',
    hunterOnly: 'jiahao',
  },
  {
    id: 'jh-headshot-ricochet',
    code: 'JH-RIC',
    name: '游龙锁头跳弹',
    rarity: 'legendary',
    desc: '暴击率 +10%，每次暴击或爆头弹射追踪跳弹，且爆头命中立刻回复 15 护盾。',
    tag: '拉栓瞬狙',
    hunterOnly: 'jiahao',
  },
  {
    id: 'jh-tactical-focus',
    code: 'JH-TAC',
    name: '翠绿镭射瞬瞄',
    rarity: 'epic',
    desc: '45° 战术据枪与高倍开镜期间，AWM 伤害 +16% 且暴击倍率额外 +0.30×。',
    tag: '拉栓瞬狙',
    hunterOnly: 'jiahao',
  },
  // 2. 喷气滞空 (4)
  {
    id: 'jh-jet-overdrive',
    code: 'JH-JET',
    name: '威龙超频推进器',
    rarity: 'epic',
    desc: '动力喷气冷却缩减 22%，喷气滞空与落地「动能辅助」期间 AWM 伤害 +20%！',
    tag: '喷气滞空',
    hunterOnly: 'jiahao',
  },
  {
    id: 'jh-apex-sniper',
    code: 'JH-AIR',
    name: '凌空悬停瞬狙',
    rarity: 'legendary',
    desc: '离地滞空期间 AWM 伤害 +32%、散布缩减 45%，空中狙杀回复 16 生命与 22 护盾！',
    tag: '喷气滞空',
    hunterOnly: 'jiahao',
  },
  {
    id: 'jh-kinetic-surge',
    code: 'JH-KIN',
    name: '动能落地震荡',
    rarity: 'rare',
    desc: '触发落地「动能辅助」时爆发 6m 翠绿震荡波击退并震伤敌军，动能移速再 +12%。',
    tag: '喷气滞空',
    hunterOnly: 'jiahao',
  },
  {
    id: 'jh-jet-shrapnel',
    code: 'JH-EXP',
    name: '喷气尾焰破甲',
    rarity: 'epic',
    desc: '启动动力喷气瞬间在起点释放 5.5m 翠绿尾焰冲击，重创近身敌军并震碎周围来袭敌弹！',
    tag: '喷气滞空',
    hunterOnly: 'jiahao',
  },
  // 3. 战术 C4 (4)
  {
    id: 'jh-c4-twin',
    code: 'JH-C4X',
    name: '双联高爆磁吸 C4',
    rarity: 'epic',
    desc: '磁吸 C4 冷却缩减 22%，爆炸伤害 +28%，杀伤半径扩大 25%！',
    tag: '战术 C4',
    hunterOnly: 'jiahao',
  },
  {
    id: 'jh-c4-shockwave',
    code: 'JH-EMP',
    name: '电浆奇点 C4',
    rarity: 'legendary',
    desc: '遥控引爆磁吸 C4 时产生瞬时引力聚怪 + 连锁电击，引爆击杀返还 50% C4 冷却！',
    tag: '战术 C4',
    hunterOnly: 'jiahao',
  },
  {
    id: 'jh-c4-snipe-detonate',
    code: 'JH-DET',
    name: '一枪引爆 C4',
    rarity: 'epic',
    desc: '用 AWM 击中已投出的磁吸 C4（或附着 C4 的敌人）直接触发 1.75× 超载核爆，且该枪判定必中不吃空枪惩罚！',
    tag: '战术 C4',
    hunterOnly: 'jiahao',
  },
  {
    id: 'jh-gambler-nerve',
    code: 'JH-GMB',
    name: '空枪博弈胆识',
    rarity: 'epic',
    desc: 'AWM 连续命中叠「游龙准心」（最多 5 层，每层 +6% 伤 / +4% 拉栓速，空枪清零）；空枪落雷对敌溅射伤害 ×1.6！',
    tag: '战术 C4',
    hunterOnly: 'jiahao',
  },
  // 4. 游龙弹反 & 双刃混沌 (4)
  {
    id: 'jh-dragon-evade',
    code: 'JH-DRG',
    name: '游龙鬼步身法',
    rarity: 'epic',
    desc: '龙游步连段每层提供 +3% 移速与 +6% 闪避减伤（最高 5 层），风格评级每阶再 +4% 射速与 +3% 移速！',
    tag: '游龙弹反',
    hunterOnly: 'jiahao',
  },
  {
    id: 'jh-parry-master',
    code: 'JH-PRY',
    name: '极光刀锋弹反',
    rarity: 'legendary',
    desc: '3 号刀弹反范围 +45%、反击光弹伤害 ×2.0，成功弹反刷新喷气与 C4 冷却并使下一发 AWM 伤害 +35%！',
    tag: '游龙弹反',
    hunterOnly: 'jiahao',
  },
  {
    id: 'jh-chaos-one-shot',
    code: 'CHS-AWM',
    name: '混沌契约 · 一枪封神',
    rarity: 'seraph',
    desc: 'AWM 伤害 +40%，爆头暴击倍率提升 +0.55×，重创精英与 Boss 弱点！',
    penaltyDesc: '代价：最大护盾上限永久 -35%，非爆头身体伤害 -35%。',
    tag: '混沌双刃',
    isChaos: true,
    hunterOnly: 'jiahao',
  },
  {
    id: 'jh-chaos-zero-miss',
    code: 'CHS-DRG',
    name: '混沌契约 · 赌命游龙',
    rarity: 'seraph',
    desc: 'AWM 拉栓射速 +22%、移速 +16%，每次狙杀回复 18 生命与 20 护盾！',
    penaltyDesc: '代价：最大生命上限永久 -25%。',
    tag: '混沌双刃',
    isChaos: true,
    hunterOnly: 'jiahao',
  },
];

export const ALL_UPGRADE_POOL: UpgradeDef[] = [...UPGRADE_POOL, ...JIAHAO_UPGRADE_POOL];

const MFG_META: Record<
  ManufacturerId,
  { code: string; prefix: string[]; dmgMult: number; rofMult: number; magMult: number; critAdd: number; recoilMult: number }
> = {
  daedalus: {
    code: 'DAE',
    prefix: ['琥珀裁决', '凯罗斯协议', '代达罗斯零点'],
    dmgMult: 1.04,
    rofMult: 1.05,
    magMult: 1.05,
    critAdd: 0.04,
    recoilMult: 0.88,
  },
  order: {
    code: 'ORD',
    prefix: ['秩序律令', '先知脉冲', '苍穹矩阵'],
    dmgMult: 1.18,
    rofMult: 0.9,
    magMult: 0.92,
    critAdd: 0.1,
    recoilMult: 0.78,
  },
  ripper: {
    code: 'RIP',
    prefix: ['链锯狂徒', '铁幕暴走', '废土绞肉'],
    dmgMult: 0.88,
    rofMult: 1.32,
    magMult: 1.4,
    critAdd: 0.0,
    recoilMult: 1.18,
  },
  jakobs: {
    code: 'JAK',
    prefix: ['荒原绅士', '孤星审判', '重铅浪漫'],
    dmgMult: 1.38,
    rofMult: 0.76,
    magMult: 0.74,
    critAdd: 0.14,
    recoilMult: 1.36,
  },
  tediore: {
    code: 'TED',
    prefix: ['数字重构', '爆破快递', '一次性豪杰'],
    dmgMult: 0.96,
    rofMult: 1.12,
    magMult: 1.1,
    critAdd: 0.03,
    recoilMult: 0.92,
  },
  maliwan: {
    code: 'MAL',
    prefix: ['霓虹双频', '棱镜共鸣', '马里旺极光'],
    dmgMult: 1.08,
    rofMult: 1.02,
    magMult: 1.0,
    critAdd: 0.07,
    recoilMult: 0.84,
  },
};

const ARCHETYPE_META: Record<
  ArchetypeId,
  {
    name: string;
    dmg: number;
    pellets: number;
    fireRate: number;
    magSize: number;
    reload: number;
    spread: number;
    adsSpreadMult: number;
    tacSpreadMult: number;
    adsFovDeg: number;
    recoil: number;
    pierce: number;
    chain: number;
  }
> = {
  carbine: {
    name: '突击步枪',
    dmg: 32,
    pellets: 1,
    fireRate: 7.8,
    magSize: 28,
    reload: 1.35,
    spread: 0.055,
    adsSpreadMult: 0.112,
    tacSpreadMult: 0.112,
    adsFovDeg: 50,
    recoil: 0.75,
    pierce: 0,
    chain: 0,
  },
  twin: {
    name: '双联风暴',
    dmg: 22,
    pellets: 2,
    fireRate: 9.2,
    magSize: 36,
    reload: 1.55,
    spread: 0.072,
    adsSpreadMult: 0.246,
    tacSpreadMult: 0.246,
    adsFovDeg: 52,
    recoil: 0.95,
    pierce: 0,
    chain: 0,
  },
  rail: {
    name: '磁轨穿透炮',
    dmg: 78,
    pellets: 1,
    fireRate: 2.9,
    magSize: 10,
    reload: 1.5,
    spread: 0.058,
    adsSpreadMult: 0.019,
    tacSpreadMult: 0.053,
    adsFovDeg: 36,
    recoil: 1.25,
    pierce: 3,
    chain: 0,
  },
  scatter: {
    name: '裂盾霰弹枪',
    dmg: 19,
    pellets: 6,
    fireRate: 2.35,
    magSize: 8,
    reload: 1.65,
    spread: 0.13,
    adsSpreadMult: 0.495,
    tacSpreadMult: 0.495,
    adsFovDeg: 56,
    recoil: 1.55,
    pierce: 0,
    chain: 0,
  },
  seeker: {
    name: '秘藏电弧炮',
    dmg: 38,
    pellets: 1,
    fireRate: 6.4,
    magSize: 22,
    reload: 1.4,
    spread: 0.06,
    adsSpreadMult: 0.128,
    tacSpreadMult: 0.128,
    adsFovDeg: 48,
    recoil: 0.85,
    pierce: 0,
    chain: 2,
  },
  sidearm: {
    name: '战术手枪',
    dmg: 42,
    pellets: 1,
    fireRate: 4.2,
    magSize: 12,
    reload: 1.05,
    spread: 0.034,
    adsSpreadMult: 0.038,
    tacSpreadMult: 0.052,
    adsFovDeg: 54,
    recoil: 0.72,
    pierce: 0,
    chain: 0,
  },
};

const AWM_SPREAD_RAD = 0.06;
const AWM_ADS_SPREAD_MULT = 0.0;
const AWM_TAC_SPREAD_MULT = 0.0015;

export function getWeaponTacSpreadMult(weapon: WeaponItem): number {
  if (typeof weapon.tacSpreadMult === 'number' && Number.isFinite(weapon.tacSpreadMult)) {
    return weapon.tacSpreadMult;
  }
  if (weapon.isAwm) return AWM_TAC_SPREAD_MULT;
  return ARCHETYPE_META[weapon.archetype]?.tacSpreadMult ?? Math.max(weapon.adsSpreadMult, 0.112);
}

/** Refresh persisted/stashed weapon spread stats to current balance baselines without touching damage/mods */
export function syncWeaponSpreadStats(weapon: WeaponItem): WeaponItem {
  if (weapon.isAwm) {
    return {
      ...weapon,
      spreadRad: AWM_SPREAD_RAD,
      adsSpreadMult: AWM_ADS_SPREAD_MULT,
      tacSpreadMult: AWM_TAC_SPREAD_MULT,
    };
  }
  const arch = ARCHETYPE_META[weapon.archetype];
  if (!arch) return { ...weapon };
  return {
    ...weapon,
    spreadRad: arch.spread,
    adsSpreadMult: arch.adsSpreadMult,
    tacSpreadMult: arch.tacSpreadMult,
  };
}

const EPIC_FLAVOR_TEXTS = [
  '“秩序教团声明：这把枪绝对不符合凯罗斯武器管制条例。”',
  '“每一颗暴击跳弹都带着海伯利安式礼貌微笑。”',
  '“泰迪奥尔承诺：没打完的子弹一发都不浪费，直接连枪一起炸！”',
  '“马里旺双频核心：蓝盾电击、黄甲腐蚀，按一下 C 优雅切换。”',
];

let nextWeaponUid = 1;

function pick<T>(arr: readonly T[], rng: () => number = Math.random): T {
  return arr[Math.floor(rng() * arr.length) % arr.length];
}

export function formatWeaponName(baseNameCore: string, element: ElementId): string {
  const elemPrefix = element === 'kinetic' ? '' : `${ELEMENT_TABLE[element].shortName}·`;
  return `${elemPrefix}${baseNameCore}`;
}

export function syncWeaponElementName(weapon: WeaponItem): void {
  if (weapon.legendaryId) {
    const def = NAMED_LEGENDARY_MAP[weapon.legendaryId];
    if (def) {
      const elemPrefix = weapon.element === 'kinetic' ? '' : `${ELEMENT_TABLE[weapon.element].shortName}·`;
      weapon.name = `★ ${elemPrefix}${def.name}`;
      return;
    }
  }
  if (weapon.baseNameCore) {
    weapon.name = formatWeaponName(weapon.baseNameCore, weapon.element);
  }
}

export function rollRarity(
  wave: number,
  luckBonus = 0,
  guaranteedMin?: RarityId,
  rng: () => number = Math.random
): RarityId {
  const order: RarityId[] = ['common', 'uncommon', 'rare', 'epic', 'legendary', 'pearl', 'seraph'];
  const r = rng() * 100 + wave * 3.8 + luckBonus * 14;
  let picked: RarityId = 'common';
  if (r >= 122) picked = 'seraph';
  else if (r >= 109) picked = 'pearl';
  else if (r >= 90) picked = 'legendary';
  else if (r >= 70) picked = 'epic';
  else if (r >= 48) picked = 'rare';
  else if (r >= 24) picked = 'uncommon';

  if (guaranteedMin) {
    const minIdx = order.indexOf(guaranteedMin);
    const curIdx = order.indexOf(picked);
    if (curIdx < minIdx) return guaranteedMin;
  }
  return picked;
}

function chooseVisualMagazine(mfg: ManufacturerId, elem: ElementId, rarity: RarityId): MagazineId {
  if (mfg === 'ripper') return 'drum';
  if (mfg === 'maliwan') return 'plasma';
  if (elem !== 'kinetic' && (rarity === 'legendary' || rarity === 'pearl' || rarity === 'seraph')) {
    return 'plasma';
  }
  if (mfg === 'order') return 'plasma';
  if (mfg === 'jakobs' || mfg === 'tediore') return 'tactical';
  return rarity === 'epic' ? 'extended' : 'tactical';
}

function chooseVisualOptic(arch: ArchetypeId, rarity: RarityId): OpticId {
  if (arch === 'sidearm') return rarity === 'common' || rarity === 'uncommon' ? 'iron' : 'reflex';
  if (rarity === 'legendary' || rarity === 'pearl' || rarity === 'seraph') return 'vault';
  if (arch === 'rail') return 'thermal';
  if (arch === 'scatter') return 'iron';
  return 'reflex';
}

export function createNamedLegendaryWeapon(
  legendaryId: LegendaryEffectId,
  wave: number,
  rng: () => number = Math.random
): WeaponItem {
  const def = NAMED_LEGENDARY_MAP[legendaryId];
  const rarityMeta = RARITY_TABLE[def.rarity];
  const mfg = MFG_META[def.manufacturer];
  const arch = ARCHETYPE_META[def.archetype];
  const elemMeta = ELEMENT_TABLE[def.element];

  const waveScale = 1 + (wave - 1) * 0.11;
  const kineticBonus = def.element === 'kinetic' ? 1.18 : 1.0;
  const pellets = def.pelletsOverride ?? arch.pellets;
  const damage = Math.max(
    12,
    Math.round(
      arch.dmg * mfg.dmgMult * rarityMeta.damageMult * def.dmgMult * waveScale * kineticBonus * (0.96 + rng() * 0.08)
    )
  );
  const fireRate = Number(Math.max(1.1, arch.fireRate * mfg.rofMult * def.rofMult * 1.06).toFixed(1));
  const baseMagSize = def.magOverride ?? Math.max(5, Math.round(arch.magSize * mfg.magMult * 1.18));
  const reloadTime = Number(Math.max(0.7, arch.reload * 0.88).toFixed(2));
  const critChance = Number(Math.min(0.62, 0.22 + mfg.critAdd).toFixed(2));
  const critMult = Number((2.15 + elemMeta.critBonus).toFixed(2));
  const chainCount = arch.chain + (def.chainAdd ?? 0) + (def.rarity === 'pearl' || def.rarity === 'seraph' ? 1 : 0);
  const pierce = arch.pierce + (def.pierceAdd ?? 0) + (def.rarity === 'seraph' ? 1 : 0);

  const optic = chooseVisualOptic(def.archetype, def.rarity);
  const magazine = chooseVisualMagazine(def.manufacturer, def.element, def.rarity);
  const elemPrefix = def.element === 'kinetic' ? '' : `${elemMeta.shortName}·`;
  const name = `★ ${elemPrefix}${def.name}`;

  const itemScore = Math.round(
    damage * pellets * fireRate * (1 + critChance * (critMult - 1)) * 0.45 +
      rarityMeta.pips * 52 +
      (def.rarity === 'pearl' ? 115 : def.rarity === 'seraph' ? 155 : 55)
  );

  return {
    id: `wpn-${nextWeaponUid++}`,
    name,
    baseNameCore: def.name,
    manufacturer: def.manufacturer,
    mfgCode: mfg.code,
    archetype: def.archetype,
    archetypeName: arch.name,
    barrel: def.archetype,
    magazine,
    optic,
    element: def.element,
    ...(def.altElement ? { altElement: def.altElement } : {}),
    rarity: def.rarity,
    level: wave,
    damage,
    pellets,
    fireRate,
    baseMagSize,
    magSize: baseMagSize,
    ammo: baseMagSize,
    reloadTime,
    spreadRad: arch.spread,
    adsSpreadMult: arch.adsSpreadMult,
    tacSpreadMult: arch.tacSpreadMult,
    adsFovDeg: optic === 'thermal' ? 34 : arch.adsFovDeg,
    recoilKick: Number((arch.recoil * mfg.recoilMult).toFixed(2)),
    pierce,
    chainCount,
    critChance,
    critMult,
    itemScore,
    redText: def.redText,
    legendaryId: def.id,
    legendaryTag: def.perkTag,
    legendaryDesc: def.perkDesc,
  };
}

export function createWeapon(opts: {
  wave: number;
  rarity?: RarityId;
  manufacturer?: ManufacturerId;
  archetype?: ArchetypeId;
  element?: ElementId;
  altElement?: ElementId;
  luckBonus?: number;
  guaranteedMin?: RarityId;
  legendaryId?: LegendaryEffectId;
  rng?: () => number;
}): WeaponItem {
  const rng = opts.rng ?? Math.random;
  if (opts.legendaryId) {
    return createNamedLegendaryWeapon(opts.legendaryId, opts.wave, rng);
  }

  const rarity = opts.rarity ?? rollRarity(opts.wave, opts.luckBonus ?? 0, opts.guaranteedMin, rng);
  const isHighTier = rarity === 'legendary' || rarity === 'pearl' || rarity === 'seraph';

  // High-tier drops without explicit archetype/mfg override become authentic Named Red-Text Legendaries!
  if (isHighTier && !opts.manufacturer && !opts.archetype && !opts.element) {
    const tierPool = NAMED_LEGENDARIES.filter((d) => d.rarity === rarity);
    const chosen = tierPool.length > 0 ? pick(tierPool, rng) : pick(NAMED_LEGENDARIES, rng);
    return createNamedLegendaryWeapon(chosen.id, opts.wave, rng);
  }

  const rarityMeta = RARITY_TABLE[rarity];
  const mfgs: ManufacturerId[] = ['daedalus', 'order', 'ripper', 'jakobs', 'tediore', 'maliwan'];
  const manufacturer = opts.manufacturer ?? pick(mfgs, rng);
  const mfg = MFG_META[manufacturer];

  const archPool: ArchetypeId[] = isHighTier
    ? ['carbine', 'twin', 'rail', 'scatter', 'seeker', 'seeker', 'sidearm']
    : ['carbine', 'twin', 'rail', 'scatter', 'sidearm'];
  const archetype = opts.archetype ?? pick(archPool, rng);
  const arch = ARCHETYPE_META[archetype];

  const pureElems: ElementId[] = ['shock', 'corrosive', 'incendiary', 'cryo'];
  const elemPool: ElementId[] =
    manufacturer === 'maliwan' ? pureElems : ['kinetic', 'shock', 'corrosive', 'incendiary', 'cryo'];
  const element = opts.element ?? pick(elemPool, rng);
  let altElement: ElementId | undefined;
  if (manufacturer === 'maliwan') {
    if (opts.altElement && opts.altElement !== element) {
      altElement = opts.altElement;
    } else {
      const others = pureElems.filter((el) => el !== element);
      altElement = pick(others, rng);
    }
  }
  const elemMeta = ELEMENT_TABLE[element];

  const waveScale = 1 + (opts.wave - 1) * 0.085;
  const kineticBonus = element === 'kinetic' ? 1.15 : 1.0;
  const damage = Math.max(
    8,
    Math.round(
      arch.dmg * mfg.dmgMult * rarityMeta.damageMult * waveScale * kineticBonus * (0.94 + rng() * 0.12)
    )
  );
  const fireRate = Number(Math.max(1.4, arch.fireRate * mfg.rofMult * (isHighTier ? 1.08 : 1)).toFixed(1));
  const baseMagSize = Math.max(5, Math.round(arch.magSize * mfg.magMult * (isHighTier ? 1.15 : 1)));
  const reloadTime = Number(Math.max(0.75, arch.reload * (isHighTier ? 0.9 : 1)).toFixed(2));
  const critChance = Number(
    Math.min(0.58, 0.14 + mfg.critAdd + (archetype === 'sidearm' ? 0.05 : 0) + (isHighTier ? 0.08 : 0)).toFixed(2)
  );
  const critMult = Number((1.85 + elemMeta.critBonus + (isHighTier ? 0.3 : 0)).toFixed(2));
  const chainCount = arch.chain + (rarity === 'pearl' || rarity === 'seraph' ? 1 : 0);
  const pierce = arch.pierce + (rarity === 'seraph' ? 1 : 0);

  const optic = chooseVisualOptic(archetype, rarity);
  const magazine = chooseVisualMagazine(manufacturer, element, rarity);

  const baseNameCore = `${pick(mfg.prefix, rng)} ${arch.name}`;
  const name = formatWeaponName(baseNameCore, element);
  const itemScore = Math.round(
    damage * arch.pellets * fireRate * (1 + critChance * (critMult - 1)) * 0.45 +
      rarityMeta.pips * 45 +
      (rarity === 'pearl' ? 95 : rarity === 'seraph' ? 135 : 0)
  );

  return {
    id: `wpn-${nextWeaponUid++}`,
    name,
    baseNameCore,
    manufacturer,
    mfgCode: mfg.code,
    archetype,
    archetypeName: arch.name,
    barrel: archetype,
    magazine,
    optic,
    element,
    ...(altElement ? { altElement } : {}),
    rarity,
    level: opts.wave,
    damage,
    pellets: arch.pellets,
    fireRate,
    baseMagSize,
    magSize: baseMagSize,
    ammo: baseMagSize,
    reloadTime,
    spreadRad: arch.spread,
    adsSpreadMult: arch.adsSpreadMult,
    tacSpreadMult: arch.tacSpreadMult,
    adsFovDeg: optic === 'thermal' ? 34 : arch.adsFovDeg,
    recoilKick: Number((arch.recoil * mfg.recoilMult).toFixed(2)),
    pierce,
    chainCount,
    critChance,
    critMult,
    itemScore,
    redText: isHighTier || rarity === 'epic' ? pick(EPIC_FLAVOR_TEXTS, rng) : null,
  };
}

/** V12.2 Exclusive infinite-ammo bolt-action AWM for Hunter VH-04 // 嘉豪 */
export function createJiahaoAwm(level = 1): WeaponItem {
  const safeLevel = Math.max(1, Math.floor(level));
  const waveScale = 1 + (safeLevel - 1) * 0.085;
  const damage = Math.round(245 * waveScale);
  const rarityMeta = RARITY_TABLE.legendary;
  const fireRate = 0.95;
  const critChance = 0.22;
  const critMult = 2.65;
  const itemScore = Math.round(
    damage * fireRate * (1 + critChance * (critMult - 1)) * 0.45 + rarityMeta.pips * 52 + 55
  );
  return {
    id: `wpn-awm-${nextWeaponUid++}`,
    name: 'AWM · 游龙定制',
    baseNameCore: 'AWM · 游龙定制',
    manufacturer: 'jakobs',
    mfgCode: 'JAK',
    archetype: 'rail',
    archetypeName: '拉栓狙击枪',
    barrel: 'rail',
    magazine: 'extended',
    optic: 'vault',
    element: 'kinetic',
    rarity: 'legendary',
    level: safeLevel,
    damage,
    pellets: 1,
    fireRate,
    baseMagSize: 999,
    magSize: 999,
    ammo: 999,
    reloadTime: 0,
    spreadRad: AWM_SPREAD_RAD,
    adsSpreadMult: AWM_ADS_SPREAD_MULT,
    tacSpreadMult: AWM_TAC_SPREAD_MULT,
    adsFovDeg: 32,
    recoilKick: 1.45,
    pierce: 2,
    chainCount: 0,
    critChance,
    critMult,
    itemScore,
    redText: '“一枪不空，空枪脚底贴 C4。”',
    isAwm: true,
  };
}

export function createStarterLoadout(hunterId: HunterId, rng: () => number = Math.random): WeaponItem[] {
  if (hunterId === 'jiahao') {
    return [createJiahaoAwm(1)];
  }
  if (hunterId === 'vex') {
    return [
      createWeapon({ wave: 1, rarity: 'rare', manufacturer: 'daedalus', archetype: 'carbine', element: 'shock', rng }),
      createWeapon({ wave: 1, rarity: 'rare', manufacturer: 'order', archetype: 'rail', element: 'cryo', rng }),
      createWeapon({
        wave: 1,
        rarity: 'rare',
        manufacturer: 'maliwan',
        archetype: 'sidearm',
        element: 'incendiary',
        altElement: 'corrosive',
        rng,
      }),
    ];
  }
  if (hunterId === 'titan') {
    return [
      createWeapon({ wave: 1, rarity: 'rare', manufacturer: 'jakobs', archetype: 'scatter', element: 'kinetic', rng }),
      createWeapon({ wave: 1, rarity: 'rare', manufacturer: 'daedalus', archetype: 'carbine', element: 'corrosive', rng }),
      createWeapon({ wave: 1, rarity: 'rare', manufacturer: 'tediore', archetype: 'sidearm', element: 'shock', rng }),
    ];
  }
  return [
    createWeapon({ wave: 1, rarity: 'rare', manufacturer: 'ripper', archetype: 'twin', element: 'incendiary', rng }),
    createWeapon({
      wave: 1,
      rarity: 'rare',
      manufacturer: 'maliwan',
      archetype: 'carbine',
      element: 'shock',
      altElement: 'cryo',
      rng,
    }),
    createWeapon({ wave: 1, rarity: 'rare', manufacturer: 'jakobs', archetype: 'sidearm', element: 'corrosive', rng }),
  ];
}

export function pickUpgradeDraft(
  appliedIds: string[],
  rng: () => number = Math.random,
  hunterId?: HunterId
): UpgradeDef[] {
  const pool = hunterId === 'jiahao' ? [...JIAHAO_UPGRADE_POOL] : [...UPGRADE_POOL];
  const fresh = pool.filter((u) => !appliedIds.includes(u.id));
  const source = fresh.length >= 3 ? fresh : pool;
  // Deterministic Fisher-Yates shuffle when rng is seeded
  const shuffled = [...source];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = shuffled[i];
    shuffled[i] = shuffled[j];
    shuffled[j] = tmp;
  }
  // Guarantee at most 1 Chaos card per 3-card draft so player always has safe choices too
  const picked: UpgradeDef[] = [];
  let chaosCount = 0;
  for (const item of shuffled) {
    if (item.isChaos && chaosCount >= 1) continue;
    picked.push(item);
    if (item.isChaos) chaosCount++;
    if (picked.length === 3) break;
  }
  return picked.length === 3 ? picked : shuffled.slice(0, 3);
}

/** Generate 2 distinct high-agency next-wave route gates (mode + bonus + risk) */
export function generateWaveRouteChoices(
  nextWave: number,
  rng: () => number = Math.random
): NextWaveRouteDef[] {
  if (nextWave % 5 === 0) {
    return [
      {
        id: `route-boss-${nextWave}-scroll`,
        mode: 'exterminate',
        title: `WAVE ${nextWave} · 秘藏军械通道`,
        subtitle: '迎战守关巨型 Boss · 入场附赠 1 张武器附魔卷轴',
        bonus: 'enchant-scroll',
        bonusLabel: '🎁 入场 +1 附魔卷轴',
        eliteBonus: 0,
        accentHex: '#FFB900',
      },
      {
        id: `route-boss-${nextWave}-shards`,
        mode: 'exterminate',
        title: `WAVE ${nextWave} · 狂潮悬赏通道`,
        subtitle: '迎战守关 Boss + 1 只额外精英 · 碎片收益翻倍',
        bonus: 'double-shards',
        bonusLabel: '💎 本波碎片翻倍',
        eliteBonus: 1,
        accentHex: '#FF4D4D',
      },
    ];
  }

  const templates: Omit<NextWaveRouteDef, 'id'>[] = [
    {
      mode: 'adrenaline',
      title: '⏱ 肾上腺素狂飙门',
      subtitle: '12s 生命倒计时 · 移速+18%/射速+20% · 杀怪续命',
      bonus: 'enchant-scroll',
      bonusLabel: '✨ 清波必得 1 张附魔卷轴',
      eliteBonus: 0,
      accentHex: '#FF4D4D',
    },
    {
      mode: 'beacon',
      title: '📡 秘藏信标占点门',
      subtitle: '顶住火力占满 100% 秘藏信标引爆全屏清场核爆',
      bonus: 'double-shards',
      bonusLabel: '💎 本波秘藏碎片翻倍',
      eliteBonus: 0,
      accentHex: '#FFB900',
    },
    {
      mode: 'pylons',
      title: '🔮 裂隙母巢突袭门',
      subtitle: '拆毁 3 座持续刷怪的裂隙方尖碑，高空拉扯必玩',
      bonus: 'legendary-drop',
      bonusLabel: '★ 清波必掉红字传奇神枪',
      eliteBonus: 0,
      accentHex: '#B66CFF',
    },
    {
      mode: 'exterminate',
      title: '🔥 精英试炼双卡门',
      subtitle: '经典歼灭 + 额外 2 只词缀精英，高危高回报',
      bonus: 'extra-upgrade',
      bonusLabel: '✦ 清波可连选 2 张强化卡',
      eliteBonus: 2,
      accentHex: '#00D2FF',
    },
  ];

  // Deterministic Fisher-Yates pick 2 distinct modes
  const pool = [...templates];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = pool[i];
    pool[i] = pool[j];
    pool[j] = tmp;
  }
  return pool.slice(0, 2).map((t, idx) => ({
    ...t,
    id: `route-w${nextWave}-${t.mode}-${idx}`,
  }));
}
