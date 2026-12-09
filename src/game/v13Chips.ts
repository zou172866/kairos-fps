import type {
  ChipEffectId,
  ChipTriggerId,
  RarityId,
  TriggerChipItem,
} from './types';

export interface ChipTriggerMeta {
  id: ChipTriggerId;
  name: string;
  shortLabel: string;
  desc: string;
  accentHex: string;
}

export interface ChipEffectMeta {
  id: ChipEffectId;
  name: string;
  shortLabel: string;
  desc: string;
  baseCooldown: number;
  accentHex: string;
}

export const MAX_EQUIPPED_CHIPS = 3;
export const MAX_CHIP_INVENTORY = 10;
export const MAX_CHIP_CHAIN_DEPTH = 2;

export const CHIP_TRIGGER_LIST: readonly ChipTriggerId[] = [
  'on-slide',
  'on-perfect-reload',
  'on-air-headshot',
  'on-parry-or-kick',
  'on-pogo-stomp',
  'on-shield-break',
];

export const CHIP_EFFECT_LIST: readonly ChipEffectId[] = [
  'auto-toss-coin',
  'coin-lock-detonate',
  'spawn-gravity-vortex',
  'fire-rift-wave',
  'micro-missile-salvo',
  'instant-mag-overcharge',
];

export const CHIP_TRIGGER_META: Record<ChipTriggerId, ChipTriggerMeta> = {
  'on-slide': {
    id: 'on-slide',
    name: '滑铲起手',
    shortLabel: '滑铲时',
    desc: '触发滑铲冲刺瞬间激活',
    accentHex: '#00E5FF',
  },
  'on-perfect-reload': {
    id: 'on-perfect-reload',
    name: '完美换弹',
    shortLabel: '完美换弹',
    desc: '命中主动换弹金色甜区时激活',
    accentHex: '#FFB900',
  },
  'on-air-headshot': {
    id: 'on-air-headshot',
    name: '空中爆头',
    shortLabel: '滞空爆头',
    desc: '滞空状态命中敌人头部弱点时激活',
    accentHex: '#FF4D8D',
  },
  'on-parry-or-kick': {
    id: 'on-parry-or-kick',
    name: '弹反 / 飞踢',
    shortLabel: '飞踢/弹反',
    desc: '秘藏飞踢命中或成功弹反敌弹时激活',
    accentHex: '#FF7A26',
  },
  'on-pogo-stomp': {
    id: 'on-pogo-stomp',
    name: '踩头弹跳',
    shortLabel: '踩头时',
    desc: '空中踩踏敌人头顶借力弹起时激活',
    accentHex: '#35F2A1',
  },
  'on-shield-break': {
    id: 'on-shield-break',
    name: '破盾反击',
    shortLabel: '护盾破时',
    desc: '自身护盾被击破瞬间紧急触发',
    accentHex: '#B66CFF',
  },
};

export const CHIP_EFFECT_META: Record<ChipEffectId, ChipEffectMeta> = {
  'auto-toss-coin': {
    id: 'auto-toss-coin',
    name: '自动抛币',
    shortLabel: '抛秘藏币',
    desc: '免费向前上方抛出一枚浮空秘藏金币',
    baseCooldown: 2.2,
    accentHex: '#FFD53D',
  },
  'coin-lock-detonate': {
    id: 'coin-lock-detonate',
    name: '锁币折射',
    shortLabel: '锁头爆币',
    desc: '自动锁头引爆视野内 1 枚浮空金币触发超导折射',
    baseCooldown: 2.4,
    accentHex: '#FFB900',
  },
  'spawn-gravity-vortex': {
    id: 'spawn-gravity-vortex',
    name: '引力塌缩涡',
    shortLabel: '聚怪引力涡',
    desc: '在前方落点生成 3s 引力漩涡强力牵引敌群',
    baseCooldown: 3.6,
    accentHex: '#B66CFF',
  },
  'fire-rift-wave': {
    id: 'fire-rift-wave',
    name: '月牙裂隙刃',
    shortLabel: '免费剑气',
    desc: '沿准星免费斩出一道穿透敌军的能量月牙剑气',
    baseCooldown: 2.0,
    accentHex: '#00E5FF',
  },
  'micro-missile-salvo': {
    id: 'micro-missile-salvo',
    name: '三联微飞弹',
    shortLabel: '3 联追踪弹',
    desc: '齐射 3 枚自动索敌的元素追踪微型飞弹',
    baseCooldown: 2.8,
    accentHex: '#FF6B2B',
  },
  'instant-mag-overcharge': {
    id: 'instant-mag-overcharge',
    name: '瞬填超频',
    shortLabel: '满弹+射速',
    desc: '立刻补满当前武器弹匣并赋予 2.5s +25% 射速',
    baseCooldown: 3.2,
    accentHex: '#35F2A1',
  },
};

let chipSeq = 1;

function rarityCooldownScale(rarity: RarityId): number {
  switch (rarity) {
    case 'seraph':
      return 0.62;
    case 'pearl':
      return 0.68;
    case 'legendary':
      return 0.76;
    case 'epic':
      return 0.86;
    case 'rare':
      return 0.94;
    default:
      return 1.0;
  }
}

export function createTriggerChip(
  trigger: ChipTriggerId,
  effect: ChipEffectId,
  rarity: RarityId = 'epic',
  idOverride?: string
): TriggerChipItem {
  const tMeta = CHIP_TRIGGER_META[trigger];
  const eMeta = CHIP_EFFECT_META[effect];
  const cd = Number(Math.max(1.2, eMeta.baseCooldown * rarityCooldownScale(rarity)).toFixed(2));
  return {
    id: idOverride ?? `chip-${chipSeq++}-${trigger}-${effect}`,
    trigger,
    effect,
    rarity,
    name: `${tMeta.shortLabel} → ${eMeta.name}`,
    shortTag: `${tMeta.shortLabel}⇒${eMeta.shortLabel}`,
    desc: `${tMeta.desc}：${eMeta.desc}（内置冷却 ${cd}s）`,
    cooldown: cd,
    cooldownLeft: 0,
    flashTimer: 0,
    accentHex: eMeta.accentHex,
  };
}

export function pickRandomTriggerChip(
  rng: () => number,
  minRarity: RarityId = 'rare'
): TriggerChipItem {
  const trigger = CHIP_TRIGGER_LIST[Math.floor(rng() * CHIP_TRIGGER_LIST.length)] ?? 'on-slide';
  const effect = CHIP_EFFECT_LIST[Math.floor(rng() * CHIP_EFFECT_LIST.length)] ?? 'auto-toss-coin';
  const roll = rng();
  let rarity: RarityId = minRarity;
  if (minRarity === 'legendary') {
    rarity = roll < 0.25 ? 'pearl' : 'legendary';
  } else if (minRarity === 'epic') {
    rarity = roll < 0.12 ? 'pearl' : roll < 0.42 ? 'legendary' : 'epic';
  } else {
    rarity = roll < 0.08 ? 'legendary' : roll < 0.4 ? 'epic' : 'rare';
  }
  return createTriggerChip(trigger, effect, rarity);
}

export function cloneTriggerChip(chip: TriggerChipItem): TriggerChipItem {
  return {
    ...chip,
    cooldownLeft: 0,
    flashTimer: 0,
  };
}

export function getChipSalvageShards(rarity: RarityId): number {
  switch (rarity) {
    case 'seraph':
      return 12;
    case 'pearl':
      return 9;
    case 'legendary':
      return 6;
    case 'epic':
      return 4;
    default:
      return 2;
  }
}
