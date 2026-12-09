import type {
  EnemyKind,
  HordeOrbitalRanks,
  OrbitalSubWeaponId,
  SpeedrunBestRecord,
  SpeedrunMedal,
  UpgradeDef,
} from './types';

/* ============================================================================
 * V13 Modes Pure Helpers:
 *   1. Vertical Escape Tower (Rising Lava + 10s Dopamine Adrenaline + Summit Tesseract)
 *   2. Extraction Delve (5-Depth Risk/Reward Loop + Stash + Secure Case)
 *   3. Horde Bonk 3D (5-Minute Survivor Chaos + XP Gems + 4 Orbital Sub-Weapons)
 * ============================================================================ */

export const TOWER_BEST_STORAGE_KEY = 'kairos-fps-tower-best-v1';
export const HORDE_BEST_STORAGE_KEY = 'kairos-fps-horde-best-v1';

export const TOWER_TARGET_HEIGHT_M = 102;
export const TOWER_LAVA_START_Y = -8.0;
export const TOWER_LAVA_LOCK_Y = 96.0;
export const TOWER_ADRENALINE_MAX_SEC = 10.0;

export interface TowerFloorDef {
  index: number;
  y: number;
  label: string;
}

export const TOWER_FLOORS: readonly TowerFloorDef[] = [
  { index: 1, y: 0.0, label: '底层竖井 · 0m' },
  { index: 2, y: 22.0, label: '熔炉栈道 · 22m' },
  { index: 3, y: 44.0, label: '高压风道 · 44m' },
  { index: 4, y: 66.0, label: '磁轨断廊 · 66m' },
  { index: 5, y: 88.0, label: '云巅跳台 · 88m' },
  { index: 6, y: 102.0, label: '塔顶魔方穹台 · 102m' },
];

export const TOWER_PAR = {
  devSec: 75.0,
  aceSec: 105.0,
  sSec: 145.0,
  aSec: 200.0,
} as const;

export function computeTowerMedal(sec: number): SpeedrunMedal {
  if (sec <= TOWER_PAR.devSec) return 'DEV';
  if (sec <= TOWER_PAR.aceSec) return 'ACE';
  if (sec <= TOWER_PAR.sSec) return 'S';
  if (sec <= TOWER_PAR.aSec) return 'A';
  return 'B';
}

export function computeTowerLavaSpeed(
  elapsedSec: number,
  lavaY: number,
  playerY: number
): number {
  if (elapsedSec < 3.0) return 0;
  // Base rising speed climbs smoothly from 1.45 -> 2.35 m/s
  const progress = Math.min(1, Math.max(0, lavaY / TOWER_LAVA_LOCK_Y));
  let spd = 1.45 + progress * 0.9;
  const gap = playerY - lavaY;
  // Gentle rubberband when far ahead so lava stays visible and tense
  if (gap > 28) {
    spd += Math.min(2.2, (gap - 28) * 0.08);
  } else if (gap < 7) {
    // Forgiving slowdown when right at player's heels so skilled jumps can recover
    spd = Math.max(1.05, spd * 0.72);
  }
  return spd;
}

export function loadTowerBestRecord(): SpeedrunBestRecord | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(TOWER_BEST_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SpeedrunBestRecord | null;
    return parsed && typeof parsed.bestTimeSec === 'number' ? parsed : null;
  } catch {
    return null;
  }
}

export function saveTowerBestRecord(
  timeSec: number,
  medal: SpeedrunMedal,
  bulletTimeUsed: boolean
): { isNewBest: boolean; prevBestSec: number | null; record: SpeedrunBestRecord } {
  const prev = loadTowerBestRecord();
  const rounded = Number(timeSec.toFixed(2));
  const now = new Date();
  const dateLabel = `${now.getMonth() + 1}/${now.getDate()}`;
  const isNewBest = !prev || rounded < prev.bestTimeSec;
  const record: SpeedrunBestRecord = isNewBest
    ? { bestTimeSec: rounded, medal, bulletTimeUsed, dateLabel }
    : prev;
  if (isNewBest && typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(TOWER_BEST_STORAGE_KEY, JSON.stringify(record));
    } catch {
      // ignore storage errors
    }
  }
  return { isNewBest, prevBestSec: prev ? prev.bestTimeSec : null, record };
}

/* ============================================================================
 * Extraction Delve Constants
 * ============================================================================ */

export const DELVE_MAX_DEPTH = 5;
export const DELVE_EXTRACT_DURATION_SEC = 15.0;

export interface DelveDepthConfig {
  depth: number;
  title: string;
  enemyCount: number;
  eliteChance: number;
  lootCount: number;
  minRarityBoost: number;
  hasVaultChest: boolean;
  hasBoss: boolean;
  bossKind?: 'boss' | 'archon' | 'tesseract';
}

export function getDelveDepthConfig(depth: number): DelveDepthConfig {
  const d = Math.max(1, Math.min(DELVE_MAX_DEPTH, Math.floor(depth)));
  const configs: Record<number, DelveDepthConfig> = {
    1: {
      depth: 1,
      title: '深潜 1 层 · 外围秘库前厅',
      enemyCount: 7,
      eliteChance: 0.15,
      lootCount: 2,
      minRarityBoost: 0.08,
      hasVaultChest: false,
      hasBoss: false,
    },
    2: {
      depth: 2,
      title: '深潜 2 层 · 军火分拣车间',
      enemyCount: 9,
      eliteChance: 0.28,
      lootCount: 3,
      minRarityBoost: 0.18,
      hasVaultChest: false,
      hasBoss: false,
    },
    3: {
      depth: 3,
      title: '深潜 3 层 · 黄金秘藏金库（高危）',
      enemyCount: 11,
      eliteChance: 0.42,
      lootCount: 4,
      minRarityBoost: 0.32,
      hasVaultChest: true,
      hasBoss: false,
    },
    4: {
      depth: 4,
      title: '深潜 4 层 · 裂隙守卫回廊（极危）',
      enemyCount: 12,
      eliteChance: 0.55,
      lootCount: 4,
      minRarityBoost: 0.46,
      hasVaultChest: true,
      hasBoss: false,
    },
    5: {
      depth: 5,
      title: '深潜 5 层 · 魔方秘藏核心室（终层）',
      enemyCount: 6,
      eliteChance: 0.65,
      lootCount: 5,
      minRarityBoost: 0.65,
      hasVaultChest: true,
      hasBoss: true,
      bossKind: 'tesseract',
    },
  };
  return configs[d] ?? configs[1];
}

/* ============================================================================
 * Horde Bonk 3D Constants & Orbital Sub-Weapons
 * ============================================================================ */

export const HORDE_DURATION_SEC = 300;
export const HORDE_MAX_ENEMIES = 38;
export const HORDE_MAX_XP_GEMS = 48;

export interface OrbitalSubWeaponMeta {
  id: OrbitalSubWeaponId;
  code: string;
  name: string;
  shortTag: string;
  desc: string;
  accentHex: string;
  maxRank: number;
}

export const ORBITAL_SUBWEAPON_LIST: readonly OrbitalSubWeaponId[] = [
  'orbit-blades',
  'auto-drones',
  'slide-arc',
  'orbital-strike',
];

export const ORBITAL_SUBWEAPON_META: Record<OrbitalSubWeaponId, OrbitalSubWeaponMeta> = {
  'orbit-blades': {
    id: 'orbit-blades',
    code: 'ORB-01',
    name: '环身相刃阵',
    shortTag: '飞刀公转',
    desc: '召唤高速环绕身周的相能飞刀切割近身敌群，升级增加刀数与转速',
    accentHex: '#00E5FF',
    maxRank: 5,
  },
  'auto-drones': {
    id: 'auto-drones',
    code: 'ORB-02',
    name: '浮游追踪炮台',
    shortTag: '自动点射',
    desc: '头顶悬浮自主炮台自动索敌点射，升级增数量并提升射速与暴击',
    accentHex: '#FFB900',
    maxRank: 5,
  },
  'slide-arc': {
    id: 'slide-arc',
    code: 'ORB-03',
    name: '滑铲电弧尾迹',
    shortTag: '电弧连锁',
    desc: '滑铲与踩头落地沿途布下高压电击池与连锁闪电，升级扩半径增伤',
    accentHex: '#B66CFF',
    maxRank: 5,
  },
  'orbital-strike': {
    id: 'orbital-strike',
    code: 'ORB-04',
    name: '轨降奇点核爆',
    shortTag: '自动空袭',
    desc: '每隔数秒自动锁定敌群最密集处空降奇点震波核爆，升级减冷却扩范围',
    accentHex: '#FF4D6D',
    maxRank: 5,
  },
};

export function defaultHordeOrbitalRanks(): HordeOrbitalRanks {
  return {
    'orbit-blades': 0,
    'auto-drones': 0,
    'slide-arc': 0,
    'orbital-strike': 0,
  };
}

export function getHordeXpForLevel(level: number): number {
  return Math.round(40 + (Math.max(1, level) - 1) * 28 + Math.pow(Math.max(0, level - 1), 1.35) * 8);
}

export function buildHordeOrbitalUpgradeDefs(ranks: HordeOrbitalRanks): UpgradeDef[] {
  const out: UpgradeDef[] = [];
  for (const id of ORBITAL_SUBWEAPON_LIST) {
    const meta = ORBITAL_SUBWEAPON_META[id];
    const cur = ranks[id] ?? 0;
    if (cur >= meta.maxRank) continue;
    out.push({
      id: `horde-${id}`,
      code: `${meta.code} · Lv.${cur + 1}`,
      name: `${meta.name} ${cur === 0 ? '解锁' : `升至 Lv.${cur + 1}`}`,
      rarity: cur >= 3 ? 'legendary' : cur >= 1 ? 'epic' : 'rare',
      desc: meta.desc,
      tag: meta.shortTag,
    });
  }
  return out;
}

export function pickHordeEnemyKind(elapsedSec: number, rng: () => number): EnemyKind {
  const r = rng();
  if (elapsedSec < 60) {
    return r < 0.6 ? 'raider' : r < 0.85 ? 'trooper' : 'drone';
  }
  if (elapsedSec < 150) {
    return r < 0.35 ? 'raider' : r < 0.6 ? 'trooper' : r < 0.78 ? 'drone' : r < 0.9 ? 'loader' : 'stalker';
  }
  return r < 0.24 ? 'raider' : r < 0.46 ? 'trooper' : r < 0.64 ? 'drone' : r < 0.8 ? 'loader' : r < 0.9 ? 'stalker' : 'weaver';
}

export function loadHordeBestKills(): number {
  if (typeof window === 'undefined') return 0;
  try {
    const raw = window.localStorage.getItem(HORDE_BEST_STORAGE_KEY);
    const n = raw ? Number(raw) : 0;
    return Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0;
  } catch {
    return 0;
  }
}

export function saveHordeBestKills(kills: number): { isNewBest: boolean; best: number } {
  const prev = loadHordeBestKills();
  const cur = Math.max(0, Math.floor(kills));
  const isNewBest = cur > prev;
  const best = Math.max(prev, cur);
  if (isNewBest && typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(HORDE_BEST_STORAGE_KEY, String(best));
    } catch {
      // ignore storage errors
    }
  }
  return { isNewBest, best };
}
