import type { Vec3 } from '../engine/math3d';

export type ThemeMode = 'mocha' | 'light';
export type LineworkMode = 'comic' | 'clean';

export type GraphicsPresetId = 'ultra' | 'balanced' | 'esports' | 'potato';
export type FpsLimitOption = 0 | 60 | 120 | 144 | 180 | 240 | 300;
export type ResolutionScaleOption = 0.6 | 0.75 | 0.85 | 1.0;

export interface GraphicsPresetMeta {
  id: GraphicsPresetId;
  label: string;
  shortLabel: string;
  desc: string;
}

export const GRAPHICS_PRESETS: readonly GraphicsPresetMeta[] = [
  { id: 'ultra', label: '原生高清', shortLabel: '高清', desc: '满血描边/折痕/氛围光效' },
  { id: 'balanced', label: '高帧均衡', shortLabel: '均衡', desc: '保留英雄/枪刀描边与关键细节' },
  { id: 'esports', label: '电竞 300Hz', shortLabel: '300Hz', desc: '去远景杂边，仅留敌人与枪刀锐利轮廓' },
  { id: 'potato', label: '低配流畅', shortLabel: '流畅', desc: '极简渲染与零残影，集显老机稳高帧' },
];

export const FPS_LIMIT_OPTIONS: readonly FpsLimitOption[] = [0, 300, 240, 180, 144, 120, 60];
export const RESOLUTION_SCALE_OPTIONS: readonly ResolutionScaleOption[] = [0.6, 0.75, 0.85, 1.0];

export type MusicTrackId =
  | 'lobby-horizon'
  | 'plaza-synthwave'
  | 'citadel-industrial'
  | 'sky-aurora'
  | 'train-desperado'
  | 'foundry-overdrive'
  | 'speedrun-hyper'
  | 'boss-overlord'
  | 'delve-noir'
  | 'tower-ascension'
  | 'orbital-drift'
  | 'jade-blade'
  | 'kairos-finale';

export type MusicSelectionId = 'auto' | 'off' | MusicTrackId;

export interface MusicTrackMeta {
  id: MusicTrackId;
  name: string;
  subtitle: string;
  bpm: number;
  keyLabel: string;
  rootMidi: number;
  scaleIntervals: readonly number[];
  accentHex: string;
  isFullAlbum?: boolean;
  durationSec?: number;
  styleTag?: string;
}

export type GameModeId =
  | 'arena'
  | 'sky-islands'
  | 'train-heist'
  | 'speedrun'
  | 'vertical-tower'
  | 'extraction-delve'
  | 'horde-bonk'
  | 'campaign-finale';
export type TrainRouteId = 'train-heist' | 'train-orbital' | 'train-foundry';
export type SpeedrunCourseId = 'speedrun-1' | 'speedrun-2' | 'speedrun-3' | 'speedrun-4' | 'speedrun-5';
export type ArenaId =
  | 'plaza'
  | 'citadel'
  | 'sky-islands'
  | TrainRouteId
  | SpeedrunCourseId
  | 'vertical-tower'
  | 'extraction-delve'
  | 'horde-bonk'
  | 'neon-viaduct'
  | 'orbital-reactor'
  | 'vault-throne';
export type DiscardSkillId = 'blast-jump' | 'phantom-dash' | 'meteor-slam';
export type SpeedrunMedal = 'DEV' | 'ACE' | 'S' | 'A' | 'B';
export type HunterId = 'vex' | 'titan' | 'rift' | 'jiahao';
export type SfxProfileId = 'realistic' | 'classic';
export type JiahaoMissPenaltyMode = 'off' | 'light' | 'escalating' | 'classic';
export type JiahaoMissC4Stage = 'ground' | 'heavy' | 'ffyl' | 'fatal';
export type JiahaoEmoteKind = 'none' | 'thumbs-down' | 'iced-tea-shot';
export type JiahaoC4ActionKind = 'none' | 'throw' | 'detonate';
export type TacticalWheelSector = 'none' | 'flashlight' | 'laser' | 'all';
export type TacticalStanceMode = 'dedicated' | 'scope-toggle';
export type AwmScopeZoom = 3 | 7;
export type ActionSkillId = 'phase-hunt' | 'kairos-aegis' | 'rift-blade-storm' | 'jiahao-jet';
export type GrenadeModId = 'singularity' | 'cluster-bounce' | 'arc-seeker';
export type CrosshairShape = 'cross' | 'dot' | 'diamond' | 'bracket';
export type ManufacturerId = 'daedalus' | 'order' | 'ripper' | 'jakobs' | 'tediore' | 'maliwan';
export type KnifeSkinId =
  | 'butterfly'
  | 'karambit'
  | 'katana'
  | 'phase'
  | 'kunai'
  | 'scythe';
export type MovementStance = 'stand' | 'sprint' | 'crouch' | 'prone' | 'slide' | 'slidejump';
export type StyleRankId = 'D' | 'C' | 'B' | 'A' | 'S' | 'SS' | 'SSS';
export type MayhemLevel = 0 | 1 | 2 | 3 | 4 | 5;
export type ElementalReactionId = 'melt' | 'overload' | 'shatter';
export type MetaRankField = 'shield' | 'crit' | 'luck' | 'skill';
export type JiahaoMetaRankField = 'awmBolt' | 'jetDrive' | 'c4Payload' | 'dragonParry';
export type EliteAffixId = 'aegis' | 'berserk' | 'vampiric' | 'cryo-nova';
export type WeaponEnchantId =
  | 'micro-missiles'
  | 'acid-pool'
  | 'gravity-crit'
  | 'frost-reload'
  | 'coin-surge';
export type WaveModeId = 'exterminate' | 'adrenaline' | 'beacon' | 'pylons';
export type ShrineKind = 'mountain' | 'blood';
export type NextWaveRouteBonus =
  | 'enchant-scroll'
  | 'double-shards'
  | 'legendary-drop'
  | 'extra-upgrade';

export interface WeaponEnchantMeta {
  id: WeaponEnchantId;
  name: string;
  shortTag: string;
  desc: string;
  hex: string;
  rgb: Vec3;
}

export interface WaveModeMeta {
  id: WaveModeId;
  name: string;
  shortTag: string;
  desc: string;
  accentHex: string;
}

export interface ShrineMeta {
  kind: ShrineKind;
  name: string;
  subtitle: string;
  costLabel: string;
  accentHex: string;
  rgb: Vec3;
}

export interface NextWaveRouteDef {
  id: string;
  mode: WaveModeId;
  title: string;
  subtitle: string;
  bonus: NextWaveRouteBonus;
  bonusLabel: string;
  eliteBonus: number;
  accentHex: string;
}

export interface EliteAffixMeta {
  id: EliteAffixId;
  label: string;
  shortTag: string;
  desc: string;
  hex: string;
  rgb: Vec3;
}

export type LegendaryEffectId =
  | 'hellwalker'
  | 'conference-call'
  | 'infinity'
  | 'norfleet'
  | 'chrono-rift'
  | 'lyuda'
  | 'plasma-coil'
  | 'anarchy'
  | 'sandhawk'
  | 'vault-seraph';

export type KeyAction =
  | 'moveForward'
  | 'moveBack'
  | 'moveLeft'
  | 'moveRight'
  | 'jump'
  | 'sprint'
  | 'crouch'
  | 'reload'
  | 'interact'
  | 'salvage'
  | 'nova'
  | 'grenade'
  | 'grapple'
  | 'tossCoin'
  | 'kick'
  | 'inventory'
  | 'inspect'
  | 'switchElement'
  | 'cycleKnife'
  | 'tacticalStance'
  | 'toggleLaser'
  | 'slot1'
  | 'slot2'
  | 'slot3'
  | 'slot4';

export type KeybindMap = Record<KeyAction, string>;
export type SecondaryKeybindMap = Partial<Record<KeyAction, string>>;
export type KeybindSlot = 'primary' | 'secondary';

export interface ControlPrefs {
  keybinds: KeybindMap;
  secondaryKeybinds?: SecondaryKeybindMap;
  sprintToggle: boolean;
  crouchToggle: boolean;
  tacticalStanceMode: TacticalStanceMode;
  tacticalStanceToggle: boolean;
  laserDefaultOn: boolean;
  flashlightDefaultOn?: boolean;
  flashlightPower?: number;
  flashlightConeScale?: number;
  flashlightRange?: number;
  strobeEyeCareMode?: boolean;
  jiahaoJetKey: string;
  jiahaoJetKeyAlt?: string;
  jiahaoStrobeKey: string;
  jiahaoStrobeKeyAlt?: string;
  jiahaoSetupCompleted: boolean;
}

export interface CrosshairPrefs {
  shape: CrosshairShape;
  color: string;
  thickness: number;
  centerDot: boolean;
  dynamicSpread: boolean;
}

export type AimPresetId = 'deltaForce' | 'cs2' | 'valorant' | 'native';
export type AdsSensitivityMode = 'mdv' | 'mdv-per-zoom' | 'per-zoom';
export type AimZoomBucket = 'z1x' | 'z2x' | 'z3x' | 'z4x' | 'z7x';
export type AimZoomMults = Record<AimZoomBucket, number>;
export type AspectRatioMode = 'native' | '4:3-stretched' | '4:3-bars';

export interface AimPrefs {
  preset: AimPresetId;
  /** In-game sensitivity in the active preset's scale (native uses rad/count * 1000, e.g. 2.2) */
  sensitivity: number;
  /** Calibratable deg/count for Delta Force preset (default 0.022) */
  customYawDeg: number;
  /** Reference mouse DPI for cm/360° & eDPI telemetry only (does not alter raw input) */
  mouseDpi: number;
  /** Horizontal (yaw) multiplier */
  horizMult: number;
  /** Vertical (pitch) multiplier */
  vertMult: number;
  /** Global ADS sensitivity multiplier */
  adsGlobalMult: number;
  /** Delta Force ADS scaling mode: MDV only, MDV + Per-Zoom, or Per-Zoom only */
  adsMode: AdsSensitivityMode;
  /** Monitor Distance Vertical coefficient (0 = center 1:1, 1.33 = default, 1.78 = 16:9 edge) */
  mdvCoeff: number;
  /** Per-magnification multipliers */
  zoomMults: AimZoomMults;
  /** 16:9 baseline horizontal FOV in degrees (90..120; 108.5° === 76° vertical FOV) */
  hipFovH16x9: number;
  /** Optional 0.75x horizontal compensation under 4:3 stretched (CS m_yaw 0.0165 style) */
  stretchHorizComp: boolean;
}

export interface GrenadeModDef {
  id: GrenadeModId;
  name: string;
  enName: string;
  tag: string;
  desc: string;
  accentHex: string;
  rgb: Vec3;
  cooldown: number;
}

export type ArchetypeId = 'carbine' | 'twin' | 'rail' | 'scatter' | 'seeker' | 'sidearm';
export type BarrelId = ArchetypeId;
export type MagazineId = 'tactical' | 'drum' | 'plasma' | 'extended';
export type OpticId = 'reflex' | 'thermal' | 'iron' | 'vault';
export type ElementId = 'kinetic' | 'shock' | 'corrosive' | 'incendiary' | 'cryo';
export type PureElementId = Exclude<ElementId, 'kinetic'>;
export type RarityId =
  | 'common'
  | 'uncommon'
  | 'rare'
  | 'epic'
  | 'legendary'
  | 'pearl'
  | 'seraph';

export type EnemyKind =
  | 'raider'
  | 'trooper'
  | 'loader'
  | 'drone'
  | 'goblin'
  | 'stalker'
  | 'weaver'
  | 'boss'
  | 'archon'
  | 'tesseract'
  | 'reaper';

export type GamePhase = 'title' | 'playing' | 'inventory' | 'upgrade' | 'paused' | 'gameover' | 'victory';

export interface EnemySpec {
  kind: EnemyKind;
  name: string;
  bodyRadius: number;
  bodyHeight: number;
  headOffsetY: number;
  headRadius: number;
  eyeHeight: number;
  isAerial: boolean;
}

/**
 * Single source of truth for 3D Enemy collision volumes & mesh alignment.
 * Shared verbatim by enemyGeometry.ts, physics3d.ts, and fpsEngine.ts.
 */
export const ENEMY_SPECS: Record<EnemyKind, EnemySpec> = {
  raider: {
    kind: 'raider',
    name: '狂徒突袭者',
    bodyRadius: 0.56,
    bodyHeight: 1.56,
    headOffsetY: 1.66,
    headRadius: 0.34,
    eyeHeight: 1.5,
    isAerial: false,
  },
  trooper: {
    kind: 'trooper',
    name: '教团护盾兵',
    bodyRadius: 0.62,
    bodyHeight: 1.66,
    headOffsetY: 1.76,
    headRadius: 0.36,
    eyeHeight: 1.6,
    isAerial: false,
  },
  loader: {
    kind: 'loader',
    name: '重装黄甲机甲',
    bodyRadius: 0.9,
    bodyHeight: 2.35,
    headOffsetY: 2.12,
    headRadius: 0.45,
    eyeHeight: 2.0,
    isAerial: false,
  },
  drone: {
    kind: 'drone',
    name: '自爆无人机',
    bodyRadius: 0.64,
    bodyHeight: 0.95,
    headOffsetY: 0.48,
    headRadius: 0.42,
    eyeHeight: 0.48,
    isAerial: true,
  },
  goblin: {
    kind: 'goblin',
    name: '黄金寻宝狂徒',
    bodyRadius: 0.54,
    bodyHeight: 1.38,
    headOffsetY: 1.48,
    headRadius: 0.34,
    eyeHeight: 1.32,
    isAerial: false,
  },
  stalker: {
    kind: 'stalker',
    name: '红线狙击幽灵',
    bodyRadius: 0.52,
    bodyHeight: 1.64,
    headOffsetY: 1.74,
    headRadius: 0.34,
    eyeHeight: 1.58,
    isAerial: false,
  },
  weaver: {
    kind: 'weaver',
    name: '虚空裂隙术士',
    bodyRadius: 0.58,
    bodyHeight: 1.72,
    headOffsetY: 1.82,
    headRadius: 0.36,
    eyeHeight: 1.64,
    isAerial: false,
  },
  boss: {
    kind: 'boss',
    name: '时间守护者 // TIMEKEEPER',
    bodyRadius: 1.42,
    bodyHeight: 3.45,
    headOffsetY: 3.68,
    headRadius: 0.68,
    eyeHeight: 3.3,
    isAerial: false,
  },
  archon: {
    kind: 'archon',
    name: '猩红执政官 // CRIMSON ARCHON',
    bodyRadius: 1.48,
    bodyHeight: 3.3,
    headOffsetY: 3.45,
    headRadius: 0.72,
    eyeHeight: 3.1,
    isAerial: true,
  },
  tesseract: {
    kind: 'tesseract',
    name: '魔方矩阵 // MATRIX TESSERACT',
    bodyRadius: 1.55,
    bodyHeight: 3.6,
    headOffsetY: 2.35,
    headRadius: 0.82,
    eyeHeight: 2.35,
    isAerial: true,
  },
  reaper: {
    kind: 'reaper',
    name: '裂隙死神 · 零号收割者 // ZERO REAPER',
    bodyRadius: 0.84,
    bodyHeight: 2.38,
    headOffsetY: 2.54,
    headRadius: 0.44,
    eyeHeight: 2.26,
    isAerial: false,
  },
};

export interface RarityMeta {
  id: RarityId;
  name: string;
  enName: string;
  hex: string;
  lightHex: string;
  rgb: Vec3;
  pips: number;
  damageMult: number;
  beamHeight: number;
}

export interface ElementMeta {
  id: ElementId;
  name: string;
  shortName: string;
  hex: string;
  rgb: Vec3;
  vsShield: number;
  vsArmor: number;
  vsFlesh: number;
  critBonus: number;
  words: string[];
}

export interface ManufacturerStyle {
  id: ManufacturerId;
  code: string;
  name: string;
  bodyColor: Vec3;
  trimColor: Vec3;
  accentHex: string;
  perkLabel?: string;
  perkDetail?: string;
}

export interface NamedLegendaryDef {
  id: LegendaryEffectId;
  name: string;
  enName: string;
  rarity: 'legendary' | 'pearl' | 'seraph';
  manufacturer: ManufacturerId;
  archetype: ArchetypeId;
  element: ElementId;
  altElement?: ElementId;
  perkTag: string;
  perkDesc: string;
  redText: string;
  dmgMult: number;
  rofMult: number;
  magOverride?: number;
  pelletsOverride?: number;
  pierceAdd?: number;
  chainAdd?: number;
}

export interface MayhemLevelDef {
  level: MayhemLevel;
  name: string;
  badge: string;
  enemyHpMult: number;
  enemyDmgMult: number;
  scoreMult: number;
  lootLuckBonus: number;
  shardMult: number;
  gravityMult: number;
  headshotMultBonus: number;
  grenadeCdMult: number;
  reactionBoost: number;
  modifierTitle: string;
  modifierDesc: string;
}

export interface AchievementDef {
  id: string;
  title: string;
  desc: string;
  icon: string;
}

export interface JiahaoAwmMilestoneDef {
  tier: number;
  code: string;
  name: string;
  desc: string;
}

export interface MetaProgression {
  vaultShards: number;
  totalShardsEarned: number;
  ranks: Record<MetaRankField, number>;
  jiahaoRanks: Record<JiahaoMetaRankField, number>;
  discoveredLegendaries: LegendaryEffectId[];
  achievements: string[];
  highestWave: number;
  highestMayhemCleared: number;
  highestStyleRank: StyleRankId;
  bossKills: number;
  totalRuns: number;
}

export interface KnifeCombatProfile {
  /** 3-hit light combo damage multipliers relative to baseline light damage (74) */
  lightDmgMults: readonly [number, number, number];
  /** Heavy stab/chop damage multiplier relative to baseline heavy damage (128) */
  heavyDmgMult: number;
  /** Headshot crit multiplier (baseline 2.25) */
  headshotMult: number;
  /** Cooldown (s) per light combo step [0, 1, 2] */
  lightCooldowns: readonly [number, number, number];
  /** Swing animation duration (s) per light combo step [0, 1, 2] */
  lightDurations: readonly [number, number, number];
  /** Heavy swing cooldown & animation duration (s) */
  heavyCooldown: number;
  heavyDuration: number;
  /** Melee reach (m) per light combo step [0, 1, 2] */
  lightReaches: readonly [number, number, number];
  /** Heavy attack melee reach (m) */
  heavyReach: number;
  /** Inherent melee damage element */
  element: ElementId;
  /** Concise combat feel badge displayed in knife selector UI */
  combatTag: string;
}

export interface KnifeSkinMeta {
  id: KnifeSkinId;
  code: string;
  name: string;
  enName: string;
  rarity: RarityId;
  accentHex: string;
  glowRgb: Vec3;
  inspectStyle: string;
  flavor: string;
  combat: KnifeCombatProfile;
}

export interface LeaderboardEntry {
  id: string;
  score: number;
  wave: number;
  kills: number;
  headshots: number;
  hunterId: HunterId;
  knifeSkin: KnifeSkinId;
  dateLabel: string;
  mayhemLevel?: MayhemLevel;
  dailySeed?: string | null;
  maxStyleRank?: StyleRankId;
  arenaId?: ArenaId;
  isCampaign?: boolean;
}

export interface WeaponItem {
  id: string;
  name: string;
  /** Core name without elemental prefix so Maliwan [C] switches update name dynamically */
  baseNameCore?: string;
  manufacturer: ManufacturerId;
  mfgCode: string;
  archetype: ArchetypeId;
  archetypeName: string;
  barrel: BarrelId;
  magazine: MagazineId;
  optic: OpticId;
  element: ElementId;
  /** Maliwan dual-element secondary mode toggled via [C] */
  altElement?: ElementId;
  rarity: RarityId;
  level: number;
  damage: number;
  pellets: number;
  fireRate: number;
  readonly baseMagSize: number;
  magSize: number;
  ammo: number;
  reloadTime: number;
  spreadRad: number;
  adsSpreadMult: number;
  /** 45° canted Tactical Stance spread multiplier (preserves tight stance precision after hipfire spread nerf) */
  tacSpreadMult?: number;
  adsFovDeg: number;
  recoilKick: number;
  pierce: number;
  chainCount: number;
  critChance: number;
  critMult: number;
  itemScore: number;
  redText: string | null;
  legendaryId?: LegendaryEffectId;
  legendaryTag?: string;
  legendaryDesc?: string;
  /** V9 Weapon Enchantment modifier installed in Backpack */
  enchant?: WeaponEnchantId;
  /** V12.2 Exclusive Jiahao infinite-ammo bolt-action AWM flag */
  isAwm?: boolean;
}

export interface HunterClassDef {
  id: HunterId;
  code: string;
  name: string;
  role: string;
  accentHex: string;
  maxHp: number;
  maxShield: number;
  moveSpeed: number;
  critBonus: number;
  fireRateMult: number;
  reloadSpeedMult: number;
  dashCooldown: number;
  shieldNovaOnBreak: boolean;
  actionSkillId: ActionSkillId;
  actionSkillName: string;
  actionSkillDesc: string;
  actionSkillDuration: number;
  actionSkillCooldown: number;
  perkSummary: string;
  flavor: string;
}

export interface UpgradeDef {
  id: string;
  code: string;
  name: string;
  rarity: RarityId;
  desc: string;
  tag: string;
  isChaos?: boolean;
  penaltyDesc?: string;
  hunterOnly?: HunterId;
}

export interface PlayerMods {
  damageMult: number;
  fireRateMult: number;
  reloadSpeedMult: number;
  magMult: number;
  critChanceBonus: number;
  critMultBonus: number;
  pierceBonus: number;
  critRicochet: boolean;
  shieldNova: boolean;
  dashMines: boolean;
  elementBonus: number;
  novaCooldownMult: number;
  novaPowerMult: number;
  vampHealHp: number;
  vampHealShield: number;
  ffylBonusTime: number;
  luckyLoot: number;
  // V4 build archetype & chaos modifiers
  backstabCritMult: number;
  backstabResetsSlide: boolean;
  meleeRangeMult: number;
  heavyMeleeShockwave: boolean;
  styleScaling: boolean;
  aerialDamageMult: number;
  aerialSpreadMult: number;
  perfectReloadDmgMult: number;
  perfectReloadShield: number;
  reactionDamageMult: number;
  reactionRadiusMult: number;
  tedioreCluster: boolean;
  bodyDamageMult: number;
  shieldLockedZero: boolean;
  chaosGlassCannon: boolean;
  // V12.4 Hunter Jiahao Exclusive Growth Modifiers
  jhPierceDamageStep: number;
  jhHeadshotShieldHeal: number;
  jhTacticalFocusDmgMult: number;
  jhTacticalFocusCritMultAdd: number;
  jhJetCooldownMult: number;
  jhJetStateDmgMult: number;
  jhAirKillHealHp: number;
  jhAirKillHealShield: number;
  jhKineticShockwave: boolean;
  jhKineticSpeedBonus: number;
  jhJetShrapnel: boolean;
  jhC4CooldownMult: number;
  jhC4RadiusMult: number;
  jhC4DamageMult: number;
  jhC4Shockwave: boolean;
  jhC4SnipeDetonate: boolean;
  jhGamblerNerve: boolean;
  jhDragonEvade: boolean;
  jhParryMaster: boolean;
}

export interface BoxCollider {
  id: string;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
  walkableTop: boolean;
  kind: 'wall' | 'platform' | 'dais' | 'pillar' | 'bunker' | 'parapet' | 'obelisk';
}

export interface RampDef {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  axis: 'x' | 'z';
  yLow: number;
  yHigh: number;
  /** 1 = rises toward +axis (maxX/maxZ); -1 = rises toward -axis (minX/minZ) */
  dir: 1 | -1;
}

export interface ArenaBounds {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface ArenaObjectiveSpot {
  id: string;
  label: string;
  pos: Vec3;
  kind: 'sky-core' | 'train-engine' | 'extract-pod' | 'finish-gate' | 'checkpoint' | 'delve-gate';
}

export interface TrainLaserSpotDef {
  id: string;
  z: number;
  minX: number;
  maxX: number;
  yLow: number;
  yHigh: number;
  period: number;
  phase: number;
}

export interface SpeedrunTargetDef {
  kind: EnemyKind;
  pos: Vec3;
  eliteAffix?: EliteAffixId;
}

export interface ArenaConfig {
  id: ArenaId;
  mode?: GameModeId;
  name: string;
  enName: string;
  subtitle: string;
  startWave: number;
  bossKind: 'boss' | 'archon' | 'tesseract' | 'reaper';
  deckY: number;
  daisY: number;
  bounds?: ArenaBounds;
  hasGroundPlane?: boolean;
  voidFloorY?: number;
  gravityMult?: number;
  hasTerminals?: boolean;
  playerSpawn: Vec3;
  bossSpawn: Vec3;
  boxes: readonly BoxCollider[];
  ramps: readonly RampDef[];
  rampEntries: readonly { side: 'w' | 'e' | 'n' | 's'; x: number; z: number }[];
  crateSpots: readonly Vec3[];
  jumpPadSpots: readonly { id: string; pos: Vec3; boostX: number; boostZ: number }[];
  crystalSpots: readonly Vec3[];
  enemySpawnPads: readonly Vec3[];
  grappleAnchors: readonly Vec3[];
  slotMachineSpot: Vec3;
  upgradeStationSpot: Vec3;
  portalSpot: Vec3;
  objectiveSpots?: readonly ArenaObjectiveSpot[];
  trainLaserSpots?: readonly TrainLaserSpotDef[];
  speedrunTargets?: readonly SpeedrunTargetDef[];
  speedrunPar?: { devSec: number; aceSec: number; sSec: number; aSec: number };
}

export interface ModeObjectiveNode3D {
  id: string;
  kind: 'sky-core' | 'train-engine' | 'extract-pod' | 'finish-gate' | 'checkpoint' | 'delve-gate';
  label: string;
  x: number;
  y: number;
  z: number;
  radius: number;
  height: number;
  hp: number;
  maxHp: number;
  flash: number;
  active: boolean;
  completed: boolean;
  pulse: number;
  locked?: boolean;
}

export interface TrainLaserGate3D {
  id: string;
  z: number;
  minX: number;
  maxX: number;
  yLow: number;
  yHigh: number;
  period: number;
  phase: number;
  active: boolean;
  beamOn: boolean;
}

export interface GameModeMeta {
  id: GameModeId;
  name: string;
  enName: string;
  badge: string;
  desc: string;
  accentHex: string;
  defaultArena: ArenaId;
}

export interface TrainRouteMeta {
  id: TrainRouteId;
  index: number;
  name: string;
  shortName: string;
  badge: string;
  subtitle: string;
  accentHex: string;
}

export interface SpeedrunCourseMeta {
  id: SpeedrunCourseId;
  index: number;
  name: string;
  subtitle: string;
  devSec: number;
  aceSec: number;
  sSec: number;
  aSec: number;
  targetCount: number;
  accentHex: string;
}

export interface SpeedrunBestRecord {
  bestTimeSec: number;
  medal: SpeedrunMedal;
  bulletTimeUsed: boolean;
  dateLabel: string;
  stageSplits?: number[];
}

export interface CampaignStageDef {
  index: number;
  arenaId: ArenaId;
  mode: GameModeId;
  name: string;
  shortName: string;
  accentHex: string;
  worldTier: number;
  startWave?: number;
  clearWave?: number;
}

export interface CampaignStageSplit {
  stageIndex: number;
  arenaId: ArenaId;
  shortName: string;
  elapsedSec: number;
}

export interface DiscardSkillMeta {
  id: DiscardSkillId;
  name: string;
  shortTag: string;
  desc: string;
  hex: string;
  rgb: Vec3;
}

export interface VictorySummary {
  mode: GameModeId;
  arenaId: ArenaId;
  title: string;
  subtitle: string;
  elapsedSec: number;
  medal?: SpeedrunMedal;
  isNewBest?: boolean;
  prevBestSec?: number | null;
  bulletTimeUsed: boolean;
  kills: number;
  headshots: number;
  score: number;
  shardsEarned: number;
  nextSpeedrunCourse?: SpeedrunCourseId | null;
  worldTier?: number;
  canContinueTier?: boolean;
  nextTierLabel?: string;
  isSpeedrunRush?: boolean;
  rushStageSplits?: number[];
  speedrunRespawns?: number;
  isCampaign?: boolean;
  campaignSplits?: CampaignStageSplit[];
  campaignRetries?: number;
}

export interface SupplyCrate3D {
  id: number;
  x: number;
  y: number;
  z: number;
  halfSize: number;
  height: number;
  hp: number;
  maxHp: number;
  flash: number;
}

export interface JumpPad3D {
  id: string;
  x: number;
  y: number;
  z: number;
  radius: number;
  boostX: number;
  boostZ: number;
  cooldown: number;
  pulse: number;
}

export interface GrappleAnchor3D {
  id: string;
  x: number;
  y: number;
  z: number;
}

export interface GrappleBeam3D {
  active: boolean;
  mode: 'anchor';
  targetX: number;
  targetY: number;
  targetZ: number;
  life: number;
  maxLife: number;
}

export interface ActiveGrenade3D {
  id: number;
  mod: GrenadeModId;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  bouncesLeft: number;
  isClusterChild?: boolean;
  isSlotTrap?: boolean;
  isStickyC4?: boolean;
  stuck?: boolean;
  stuckNormalX?: number;
  stuckNormalY?: number;
  stuckNormalZ?: number;
  stuckYaw?: number;
  maxFuse?: number;
  isFootSelfC4?: boolean;
  footC4Glued?: boolean;
  footC4Stage?: JiahaoMissC4Stage;
  footC4Fuse?: number;
  footC4BlastRadius?: number;
  footC4BeepAccum?: number;
  stuckEnemyId?: number | null;
  rgb: Vec3;
}

export interface SingularityField3D {
  id: number;
  x: number;
  y: number;
  z: number;
  radius: number;
  life: number;
  maxLife: number;
  damage: number;
  hostile?: boolean;
}

export interface HomingMissile3D {
  id: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  radius: number;
  hp: number;
  damage: number;
  life: number;
  maxLife: number;
  rgb: Vec3;
}

export interface MeteorStrike3D {
  id: number;
  x: number;
  y: number;
  z: number;
  radius: number;
  telegraphTimer: number;
  maxTelegraph: number;
  detonated: boolean;
  beamLife: number;
  damage: number;
}

export interface VaultPortal3D {
  active: boolean;
  x: number;
  y: number;
  z: number;
  radius: number;
  targetArena: ArenaId;
  pulse: number;
  title?: string;
  subtitle?: string;
  shortLabel?: string;
  accentHex?: string;
  accentRgb?: [number, number, number];
  isFinalVictoryGate?: boolean;
}

export type SlotMachineOutcome = 'jackpot' | 'goblin' | 'overcharge' | 'shards' | 'bomb';

export interface SlotMachine3D {
  x: number;
  y: number;
  z: number;
  spinningTimer: number;
  cooldown: number;
  lastOutcome: SlotMachineOutcome | null;
  lastOutcomeTimer: number;
  usesThisWave: number;
}

export interface UpgradeStation3D {
  x: number;
  y: number;
  z: number;
  flash: number;
  cooldown: number;
}

export interface NearbyTerminalPrompt {
  kind: 'portal' | 'slot' | 'forge' | 'shrine' | 'delve-gate' | 'extract-pod';
  title: string;
  subtitle: string;
  costLabel: string;
  canAfford: boolean;
  accentHex: string;
}

export interface VaultCoin3D {
  id: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  spin: number;
  life: number;
  maxLife: number;
  kicked?: boolean;
}

export interface ParriedProjectile3D {
  id: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  damage: number;
  radius: number;
  rgb: Vec3;
  life: number;
  maxLife: number;
}

export interface RiftPylon3D {
  id: number;
  x: number;
  y: number;
  z: number;
  radius: number;
  height: number;
  hp: number;
  maxHp: number;
  flash: number;
  spawnTimer: number;
  active: boolean;
}

export interface VaultBeacon3D {
  active: boolean;
  x: number;
  y: number;
  z: number;
  radius: number;
  progress: number;
  completed: boolean;
  inside: boolean;
  pulse: number;
}

export interface VaultShrine3D {
  id: number;
  kind: ShrineKind;
  x: number;
  y: number;
  z: number;
  used: boolean;
  pulse: number;
}

export interface HazardPool3D {
  id: number;
  x: number;
  y: number;
  z: number;
  radius: number;
  element: ElementId;
  rgb: Vec3;
  dps: number;
  life: number;
  maxLife: number;
  tickTimer: number;
}

export interface MicroMissile3D {
  id: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  element: ElementId;
  rgb: Vec3;
  damage: number;
  life: number;
  maxLife: number;
}

export interface ComicCallout {
  hunterId: HunterId;
  speaker: string;
  text: string;
  accentHex: string;
  life: number;
  maxLife: number;
}

export interface ActiveBarrier3D {
  x: number;
  y: number;
  z: number;
  yaw: number;
  halfWidth: number;
  height: number;
  life: number;
  maxLife: number;
  flash: number;
}

export interface SwordWave3D {
  id: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  yaw: number;
  roll: number;
  radius: number;
  damage: number;
  rgb: Vec3;
  life: number;
  maxLife: number;
  hitIds: number[];
}

export interface EnergyOrb3D {
  id: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  radius: number;
  blastRadius: number;
  damage: number;
  element: ElementId;
  rgb: Vec3;
  life: number;
  maxLife: number;
}

export interface BossCrystal3D {
  id: number;
  x: number;
  y: number;
  z: number;
  radius: number;
  hp: number;
  maxHp: number;
  flash: number;
  active: boolean;
}

export interface BossLaserBeam3D {
  active: boolean;
  telegraph: boolean;
  originX: number;
  originY: number;
  originZ: number;
  yaw: number;
  length: number;
  heightY: number;
  life: number;
  maxLife: number;
}

export interface WaveContract {
  id: string;
  kind: 'aerial-kills' | 'reactions' | 'melee-kills' | 'headshots' | 'speed-clear';
  title: string;
  progress: number;
  target: number;
  completed: boolean;
  rewardClaimed: boolean;
  timeLimit?: number;
  elapsed?: number;
}

export interface StyleEventEntry {
  label: string;
  points: number;
  color: string;
  life: number;
}

export interface ActiveReloadState {
  active: boolean;
  progress: number;
  sweetMin: number;
  sweetMax: number;
  attempted: boolean;
  jammedTimer: number;
  perfectBuffShots: number;
  perfectFlashTimer: number;
}

export interface EnemyEntity {
  id: number;
  kind: EnemyKind;
  name: string;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  yaw: number;
  bodyRadius: number;
  bodyHeight: number;
  headOffsetY: number;
  headRadius: number;
  dead: boolean;
  shield: number;
  maxShield: number;
  armor: number;
  maxArmor: number;
  flesh: number;
  maxFlesh: number;
  speed: number;
  fireCooldown: number;
  aiTimer: number;
  state: 'chase' | 'telegraph' | 'charge' | 'barrage' | 'flee' | 'stunned';
  telegraphTimer: number;
  hitFlash: number;
  cryoTimer: number;
  burnTimer: number;
  burnDps: number;
  corrodeTimer: number;
  corrodeDps: number;
  shockTimer: number;
  chronoSlowTimer: number;
  bobPhase: number;
  hoverAlt: number;
  scoreValue: number;
  escapeTimer?: number;
  shieldInvuln?: boolean;
  stunTimer?: number;
  phase2Triggered?: boolean;
  laserCooldown?: number;
  // V5 Tactical Enemy & Archon Boss state
  sniperAimPos?: Vec3;
  blinkCooldown?: number;
  buffLinkTargetIds?: number[];
  meteorCooldown?: number;
  missileCooldown?: number;
  // V7 Elite Affix state
  eliteAffix?: EliteAffixId;
  eliteRegenTimer?: number;
  // V8 Tactile Hit-Flinch & Uniform Pop state
  flinchTimer?: number;
  flinchPitch?: number;
  flinchRoll?: number;
  hitScalePop?: number;
  // V13 Kinetic Trio & Modular Tesseract Boss state
  kickedTimer?: number;
  pogoProtectTimer?: number;
  modularParts?: TesseractPart3D[];
  modularOrbitAngle?: number;
  // V14 Original Final Boss (Zero Reaper) state
  isPhantomClone?: boolean;
  reaperSingularityCd?: number;
  reaperSlashCd?: number;
  // V13.4 Jiahao Tactical Weapon Strobe blind & immunity state
  blindTimer?: number;
  blindImmuneTimer?: number;
}

export type TesseractPartKind = 'shield' | 'laser' | 'missile' | 'gravity';

export interface TesseractPart3D {
  id: number;
  index: number;
  kind: TesseractPartKind;
  label: string;
  hp: number;
  maxHp: number;
  alive: boolean;
  flash: number;
  localOffset: Vec3;
  worldPos: Vec3;
  radius: number;
  rgb: Vec3;
}

export type ChipTriggerId =
  | 'on-slide'
  | 'on-perfect-reload'
  | 'on-air-headshot'
  | 'on-parry-or-kick'
  | 'on-pogo-stomp'
  | 'on-shield-break';

export type ChipEffectId =
  | 'auto-toss-coin'
  | 'coin-lock-detonate'
  | 'spawn-gravity-vortex'
  | 'fire-rift-wave'
  | 'micro-missile-salvo'
  | 'instant-mag-overcharge';

export interface TriggerChipItem {
  id: string;
  trigger: ChipTriggerId;
  effect: ChipEffectId;
  rarity: RarityId;
  name: string;
  shortTag: string;
  desc: string;
  cooldown: number;
  cooldownLeft: number;
  flashTimer: number;
  accentHex: string;
}

export interface StashWeaponEntry {
  uid: string;
  kind: 'weapon';
  weapon: WeaponItem;
  savedAtLabel: string;
}

export interface StashChipEntry {
  uid: string;
  kind: 'chip';
  chip: TriggerChipItem;
  savedAtLabel: string;
}

export type StashItemEntry = StashWeaponEntry | StashChipEntry;

export interface VaultStashState {
  items: StashItemEntry[];
  maxCapacity: number;
  totalExtractions: number;
  deepestDelve: number;
}

export type OrbitalSubWeaponId = 'orbit-blades' | 'auto-drones' | 'slide-arc' | 'orbital-strike';

export type HordeOrbitalRanks = Record<OrbitalSubWeaponId, number>;

export interface XpGem3D {
  id: number;
  x: number;
  y: number;
  z: number;
  value: number;
  isGold: boolean;
  age: number;
}

export interface OrbitalBlade3D {
  angle: number;
  x: number;
  y: number;
  z: number;
}

export interface AutoDrone3D {
  angle: number;
  x: number;
  y: number;
  z: number;
  fireCooldown: number;
}

export interface EnemyProjectile3D {
  id: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  radius: number;
  damage: number;
  rgb: Vec3;
  life: number;
  maxLife: number;
  isCrescent?: boolean;
}

export interface GroundLoot3D {
  id: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  weapon: WeaponItem;
  age: number;
  pulsePhase: number;
}

export interface DashMine3D {
  id: number;
  x: number;
  y: number;
  z: number;
  radius: number;
  damage: number;
  element: ElementId;
  life: number;
}

export interface ThrownWeapon3D {
  id: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  spinAngle: number;
  damage: number;
  radius: number;
  element: ElementId;
  rgb: Vec3;
  life: number;
  maxLife: number;
  isClusterChild?: boolean;
}

export interface ThrownIcedTeaBottle3D {
  id: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  yaw: number;
  pitch: number;
  roll: number;
  spinPitch: number;
  spinRoll: number;
  life: number;
  maxLife: number;
  bounces: number;
  resting: boolean;
}

export interface Tracer3D {
  x0: number;
  y0: number;
  z0: number;
  x1: number;
  y1: number;
  z1: number;
  rgb: Vec3;
  life: number;
  maxLife: number;
  width?: number;
}

export interface ShockwaveRing3D {
  x: number;
  y: number;
  z: number;
  radius: number;
  maxRadius: number;
  rgb: Vec3;
  life: number;
  maxLife: number;
}

export interface Particle3D {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rgb: Vec3;
  size: number;
  life: number;
  maxLife: number;
  gravity: number;
}

export interface FloatingText3D {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  text: string;
  subText?: string;
  color: string;
  size: number;
  life: number;
  maxLife: number;
  isCrit: boolean;
  isHeadshot: boolean;
  kind?: 'damage' | 'status' | 'callout' | 'sfx';
  hitLayer?: 'shield' | 'armor' | 'flesh';
  effTag?: 'super' | 'resist' | 'normal';
  pelletCount?: number;
  isBackstab?: boolean;
}

export interface TargetDamageAccum {
  enemyId: number;
  x: number;
  y: number;
  z: number;
  total: number;
  hits: number;
  layer: 'shield' | 'armor' | 'flesh';
  hadCrit: boolean;
  hadHeadshot: boolean;
  pulseTimer: number;
  life: number;
  maxLife: number;
}

export interface DamageIndicator {
  sourceX: number;
  sourceZ: number;
  life: number;
  maxLife: number;
}

export interface ViewModelAnimState {
  recoilPos: number;
  recoilPitch: number;
  recoilRoll: number;
  muzzleFlash: number;
  adsAlpha: number;
  walkPhase: number;
  walkSpeedNorm: number;
  swayX: number;
  swayY: number;
  reloadProgress: number;
  swapDip: number;
  slideTilt: number;
  sprintAlpha: number;
  crouchAlpha: number;
  inspectProgress: number;
  inspectKind: 'none' | 'weapon' | KnifeSkinId;
  meleeSwingProgress: number;
  meleeSwingHeavy: boolean;
  /** 0..2 active 3-hit light melee combo step for bespoke multi-hit animations */
  meleeComboStep: 0 | 1 | 2;
  /** 0 = standard draw flourish, 1 = alternate draw variant */
  knifeDrawVariant: 0 | 1;
  /** 'snap' = 枪→刀快拔（刀不离手、lockSec 咬合）；'toss' = 换皮 / 非枪切入时的抛接展示拔刀 */
  knifeDrawStyle: 'snap' | 'toss';
  elementSwitchDip: number;
  knifeDrawProgress: number;
  inspectChainCount: number;
  inspectIsSidearm: boolean;
  /** 0..1 while gun smoothly tucks downward during rapid 3-1 quick-switch grace window */
  quickSwitchTuck: number;
  /** 0..1 snappy CS/Valorant gun-twitch & bolt-rack rebound after rapid 3-1 switch */
  weaponTwitchProgress: number;
  /** 0..1 smooth one-way upward gun pullout curve on normal weapon switch */
  weaponDrawProgress: number;
  /** V12.2 0..1 bolt-action AWM cycling animation progress */
  boltPullProgress: number;
  /** V12.2 0..1 prone stance interpolation for ViewModel tuck & Dragon-Step */
  proneAlpha: number;
  /** V12.3 0..1 canted tactical stance interpolation */
  tacticalStanceAlpha: number;
  /** V13.1 Hunter Jiahao pure-cosmetic first-person emote overlay state */
  jiahaoEmoteKind: JiahaoEmoteKind;
  jiahaoEmoteProgress: number;
  jiahaoEmoteBottleReleased: boolean;
  /** V13.5 Hunter Jiahao left-hand quick C4 throw & remote clacker detonator overlay */
  c4ActionKind: JiahaoC4ActionKind;
  c4ActionProgress: number;
  c4ActionReleased: boolean;
}

export interface ImpactVictimPose {
  id: number;
  kind: EnemyKind;
  x: number;
  y: number;
  z: number;
  yaw: number;
  scale: number;
  isBossOrArchon: boolean;
  isElite: boolean;
}

export interface RenderFrameState {
  phase: GamePhase;
  elapsed: number;
  theme: ThemeMode;
  linework: LineworkMode;
  arenaId: ArenaId;
  lowGravPulseAlpha: number;
  hunterId: HunterId;
  actionSkillId: ActionSkillId;
  actionSkillActive: boolean;
  actionSkillRemaining: number;
  actionSkillDuration: number;
  timeWarpAlpha: number;
  riftStormAlpha: number;
  slashArcFlash: number;
  slashArcHeavy: boolean;
  ampCrosshairActive: boolean;
  eyePos: Vec3;
  yaw: number;
  pitch: number;
  roll: number;
  fovDeg: number;
  fovKick: number;
  camPunchPitch: number;
  camPunchRoll: number;
  shakeMag: number;
  playerX: number;
  playerY: number;
  playerZ: number;
  activeWeapon: WeaponItem | null;
  isKnifeActive: boolean;
  knifeSkin: KnifeSkinId;
  viewModel: ViewModelAnimState;
  enemies: readonly EnemyEntity[];
  crates: readonly SupplyCrate3D[];
  jumpPads: readonly JumpPad3D[];
  grappleAnchors: readonly GrappleAnchor3D[];
  grappleBeam: GrappleBeam3D | null;
  activeGrenades: readonly ActiveGrenade3D[];
  singularities: readonly SingularityField3D[];
  homingMissiles: readonly HomingMissile3D[];
  meteorStrikes: readonly MeteorStrike3D[];
  vaultPortal: VaultPortal3D | null;
  slotMachine: SlotMachine3D;
  upgradeStation: UpgradeStation3D;
  activeBarrier: ActiveBarrier3D | null;
  swordWaves: readonly SwordWave3D[];
  energyOrbs: readonly EnergyOrb3D[];
  bossCrystals: readonly BossCrystal3D[];
  bossLaser: BossLaserBeam3D | null;
  mines: readonly DashMine3D[];
  thrownWeapons: readonly ThrownWeapon3D[];
  thrownIcedTeaBottles: readonly ThrownIcedTeaBottle3D[];
  loots: readonly GroundLoot3D[];
  inspectedLootId: number | null;
  enemyProjectiles: readonly EnemyProjectile3D[];
  tracers: readonly Tracer3D[];
  rings: readonly ShockwaveRing3D[];
  particles: readonly Particle3D[];
  floatingTexts: readonly FloatingText3D[];
  targetDamageAccums: readonly TargetDamageAccum[];
  damageIndicators: readonly DamageIndicator[];
  crosshairPrefs: CrosshairPrefs;
  crosshairSpreadPx: number;
  hitMarkerTimer: number;
  hitMarkerMaxTimer: number;
  hitMarkerCrit: boolean;
  hitMarkerHeadshot: boolean;
  hitMarkerKill: boolean;
  hitMarkerBreak: 'shield' | 'armor' | null;
  hitMarkerLayer: 'shield' | 'armor' | 'flesh' | null;
  killFlashTimer: number;
  slideSpeedLines: number;
  hitFlash: number;
  shieldBreakFlash: number;
  reactionFlashTimer: number;
  reactionFlashColor: string;
  ffylActive: boolean;
  reloading: boolean;
  reloadPct: number;
  activeReload: ActiveReloadState;
  styleRank: StyleRankId;
  styleMeterPct: number;
  styleDamageMult: number;
  styleCooldownRate: number;
  styleEvents: readonly StyleEventEntry[];
  styleRankPop: number;
  ripperHeat: number;
  orderCharge: number;
  anarchyStacks: number;
  // V9 Ultimate Gameplay Revolution entities & Rhythm Beat state
  vaultCoins: readonly VaultCoin3D[];
  parriedProjectiles: readonly ParriedProjectile3D[];
  riftPylons: readonly RiftPylon3D[];
  vaultBeacon: VaultBeacon3D | null;
  vaultShrine: VaultShrine3D | null;
  hazardPools: readonly HazardPool3D[];
  microMissiles: readonly MicroMissile3D[];
  parryFlashTimer: number;
  rhythmMode: boolean;
  beatPhase: number;
  beatOnWindow: boolean;
  beatStreak: number;
  beatHitFlashTimer: number;
  beatFlowActive: boolean;
  // V10 Four Worlds + Global SUPERHOT Bullet Time state
  gameMode: GameModeId;
  bulletTimeMode: boolean;
  worldTimeScale: number;
  trainScrollDist: number;
  objectiveNodes: readonly ModeObjectiveNode3D[];
  trainLasers: readonly TrainLaserGate3D[];
  speedrunTimerSec: number;
  speedrunTargetsLeft: number;
  speedrunTargetsTotal: number;
  activeDiscardSkill: DiscardSkillId | null;
  lastDiscardSkill: DiscardSkillId | null;
  discardFlashTimer: number;
  trainEscapeActive: boolean;
  trainEscapeTimer: number;
  trainVaultUnlocked: boolean;
  // V12.1 Wave B: 16ms Kill/Parry Impact Frame state
  impactFrameAlpha: number;
  impactVictimId: number | null;
  impactVictimPose?: ImpactVictimPose | null;
  // V12.2 Hunter Jiahao visual state
  jiahaoFootC4Timer: number;
  jiahaoFootC4MaxTimer: number;
  jiahaoFootC4Stage: JiahaoMissC4Stage | null;
  jiahaoJetBoostAlpha: number;
  jiahaoJetStallAlpha: number;
  jiahaoKineticBoostAlpha: number;
  // V12.3 Tactical Laser & Canted Tactical Stance state
  laserActive: boolean;
  laserFocused: boolean;
  laserHitPos: Vec3 | null;
  laserHitDist: number;
  laserHitEnemy: boolean;
  /** Jiahao AWM 3x / 7x variable sniper scope zoom */
  awmScopeZoom: AwmScopeZoom;
  awmScopeZoomAlpha: number;
  // V13 Kinetic Trio, Tower Lava, Extraction Delve & Horde Bonk render state
  kickAnimAlpha: number;
  towerLavaActive: boolean;
  towerLavaY: number;
  xpGems: readonly XpGem3D[];
  orbitalBlades: readonly OrbitalBlade3D[];
  autoDrones: readonly AutoDrone3D[];
  // V13.1 Hunter Jiahao orbitable third-person emote camera state (active during 'iced-tea-shot')
  jiahaoThirdPersonAlpha: number;
  jiahaoEmoteBodyYaw: number;
  jiahaoEmoteCamYaw: number;
  jiahaoEmoteCamPitch: number;
  jiahaoEmoteCamDist: number;
  // V13.4 Hunter Jiahao AWM tactical strobe flashlight state
  jiahaoStrobeActive: boolean;
  jiahaoStrobeAlpha: number;
  jiahaoStrobePulse: number;
  jiahaoStrobeEmitterDist: number;
  // V13.5 All-weapon tactical flashlight + GPU dynamic spotlight illumination state
  flashlightActive: boolean;
  flashlightIntensity: number;
  flashlightRange: number;
  flashlightConeScale?: number;
  flashlightStrobeColor: boolean;
  flashlightEyeCare?: boolean;
}

export interface InspectBannerInfo {
  title: string;
  subtitle: string;
  color: string;
  redText: string | null;
  chainCount?: number;
}

export interface NearbyLootEntry {
  id: number;
  distance: number;
  weapon: WeaponItem;
}

export interface PlayerStatsSummary {
  moveSpeed: number;
  damageMult: number;
  fireRateMult: number;
  reloadSpeedMult: number;
  critChanceBonus: number;
  critMultBonus: number;
  elementBonus: number;
  pierceBonus: number;
}

export interface BriefingCardSnapshot {
  kind: 'stage' | 'boss';
  kicker: string;
  title: string;
  summary: string;
  tips: string;
  accentHex: string;
  timeLeft: number;
  duration: number;
}

export interface HudSnapshot {
  phase: GamePhase;
  arenaId: ArenaId;
  arenaName: string;
  lowGravPulseActive: boolean;
  lowGravPulseLeft: number;
  hunterId: HunterId;
  actionSkillId: ActionSkillId;
  actionSkillName: string;
  actionSkillActive: boolean;
  actionSkillTimeLeft: number;
  actionSkillDuration: number;
  grenadeMod: GrenadeModId;
  grenadeReadyPct: number;
  grappleReadyPct: number;
  doubleJumpReady: boolean;
  nearbyTerminal: NearbyTerminalPrompt | null;
  vaultPortalActive: boolean;
  vaultPortalLabel: string | null;
  comicCallout: ComicCallout | null;
  crosshairPrefs: CrosshairPrefs;
  knifeSkin: KnifeSkinId;
  isKnifeActive: boolean;
  pointerLocked: boolean;
  sensitivity: number;
  aimPrefs: AimPrefs;
  masterVolume: number;
  wave: number;
  enemiesRemaining: number;
  score: number;
  bestScore: number;
  kills: number;
  headshots: number;
  combo: number;
  comboTimer: number;
  styleRank: StyleRankId;
  styleScoreMult: number;
  styleDamageMult: number;
  styleCooldownRate: number;
  maxStyleRankRun: StyleRankId;
  hp: number;
  maxHp: number;
  shield: number;
  maxShield: number;
  shieldRecharging: boolean;
  dashReadyPct: number;
  novaReadyPct: number;
  stance: MovementStance;
  controlPrefs: ControlPrefs;
  ffylActive: boolean;
  ffylTimeLeft: number;
  ffylMaxTime: number;
  waveFfylCount: number;
  secondWindBuffTimer: number;
  weapons: WeaponItem[];
  backpack: WeaponItem[];
  backpackCapacity: number;
  nearbyGroundLoots: NearbyLootEntry[];
  playerStats: PlayerStatsSummary;
  activeSlot: number;
  lastGunSlot: number;
  reloading: boolean;
  reloadPct: number;
  perfectReloadBuff: boolean;
  ripperHeat: number;
  orderCharge: number;
  anarchyStacks: number;
  adsActive: boolean;
  inspectedLoot: WeaponItem | null;
  inspectBanner: InspectBannerInfo | null;
  leaderboard: LeaderboardEntry[];
  lastRunRank: number | null;
  waveContract: WaveContract | null;
  goblinActive: boolean;
  goblinTimeLeft: number;
  mayhemLevel: MayhemLevel;
  mayhemModifierText: string;
  dailySeed: string | null;
  meta: MetaProgression;
  runShardsEarned: number;
  newCodexDiscoveries: LegendaryEffectId[];
  boss: {
    name: string;
    kind: 'boss' | 'archon' | 'tesseract' | 'reaper';
    shield: number;
    maxShield: number;
    armor: number;
    maxArmor: number;
    flesh: number;
    maxFlesh: number;
    shieldInvuln: boolean;
    crystalsAlive: number;
    stunned: boolean;
    overdrive: boolean;
    partsAlive?: number;
    partsTotal?: number;
    shieldPartsAlive?: number;
  } | null;
  upgradeChoices: UpgradeDef[];
  appliedUpgrades: string[];
  legendariesFound: number;
  bannerText: string | null;
  bannerColor: string;
  // V9 Ultimate Gameplay Revolution HUD state
  coinCharges: number;
  coinMaxCharges: number;
  coinChargePct: number;
  enchantScrolls: number;
  waveMode: WaveModeId;
  adrenalineTimer: number;
  adrenalineMaxTimer: number;
  beaconProgress: number;
  beaconInside: boolean;
  pylonsAlive: number;
  pylonsTotal: number;
  mountainStacks: number;
  pendingExtraUpgrades: number;
  routeChoices: NextWaveRouteDef[];
  rhythmMode: boolean;
  beatStreak: number;
  // V10 Four Worlds + Global SUPERHOT Bullet Time HUD state
  gameMode: GameModeId;
  bulletTimeMode: boolean;
  worldTimeScale: number;
  skyCoresBroken: number;
  skyCoresTotal: number;
  skyBossSpawned: boolean;
  skyVoidRespawns: number;
  trainCarIndex: number;
  trainEngineDestroyed: boolean;
  trainEscapeActive: boolean;
  trainEscapeTimer: number;
  speedrunCourseId: SpeedrunCourseId;
  speedrunTimerSec: number;
  speedrunTargetsLeft: number;
  speedrunTargetsTotal: number;
  speedrunBest: SpeedrunBestRecord | null;
  activeDiscardSkill: DiscardSkillId | null;
  victorySummary: VictorySummary | null;
  // V11 Deep Multi-Mode Expansion state
  worldTier: number;
  upgradeTitle: string;
  trainVaultUnlocked: boolean;
  trainBossSpawned: boolean;
  speedrunRushEnabled: boolean;
  speedrunRushActive: boolean;
  speedrunRushStageIndex: number;
  speedrunRushTotalStages: number;
  speedrunRushElapsedSec: number;
  speedrunRushBest: SpeedrunBestRecord | null;
  speedrunDeltaSec: number | null;
  // V11.2 Multi-Train Routes & Speedrun Checkpoints
  trainRouteId: TrainRouteId;
  trainEnginesBroken: number;
  trainEnginesTotal: number;
  speedrunRespawns: number;
  speedrunCheckpointIndex: number;
  speedrunCheckpointsTotal: number;
  // V11.3 Grand Campaign 11-Stage Seamless Marathon
  campaignEnabled: boolean;
  campaignActive: boolean;
  campaignStartStageIndex: number;
  campaignStageIndex: number;
  campaignTotalStages: number;
  campaignElapsedSec: number;
  campaignBest: SpeedrunBestRecord | null;
  campaignRetries: number;
  campaignCurrentStageName: string;
  campaignTimerFrozen: boolean;
  // V11.3.1 Dynamic Multi-Track Soundtrack state
  musicVolume: number;
  musicSelection: MusicSelectionId;
  activeMusicTrackId: MusicTrackId;
  activeMusicTrackName: string;
  activeMusicBpm: number;
  // V12.2 Hunter Jiahao HUD state
  isProne: boolean;
  dragonStepStreak: number;
  jiahaoAutoDragonStep: boolean;
  jiahaoMissPenaltyMode: JiahaoMissPenaltyMode;
  jiahaoMissStreak: number;
  jiahaoFootC4Timer: number;
  jiahaoFootC4MaxTimer: number;
  jiahaoFootC4Stage: JiahaoMissC4Stage | null;
  awmBoltPct: number;
  activeC4Count: number;
  // V12.3 Tactical Laser & Tactical Stance HUD state
  tacticalStanceActive: boolean;
  tacticalStancePreferred: boolean;
  laserEnabled: boolean;
  flashlightEnabled: boolean;
  tacWheelOpen: boolean;
  tacWheelHover: TacticalWheelSector;
  tacWheelCursorX: number;
  tacWheelCursorY: number;
  awmScopeZoom: AwmScopeZoom;
  // V12.4 Hunter Jiahao Exclusive Progression HUD state
  jiahaoAwmTier: number;
  jiahaoAwmXp: number;
  jiahaoAwmXpNext: number;
  jiahaoAwmOverclocks: number;
  jiahaoPrecisionStacks: number;
  jiahaoParryEmpoweredShots: number;
  jiahaoEmoteKind: JiahaoEmoteKind;
  // V13 Kinetic Trio, Trigger Chips, Vertical Tower, Extraction Delve & Horde Bonk HUD state
  kickReadyPct: number;
  pogoStreak: number;
  recoilJumpEnabled: boolean;
  equippedChips: TriggerChipItem[];
  chipInventory: TriggerChipItem[];
  chipFlashToast: string | null;
  towerLavaY: number;
  towerPlayerHeightM: number;
  towerTargetHeightM: number;
  towerFloorIndex: number;
  towerTotalFloors: number;
  towerAdrenalineEnabled: boolean;
  towerBest: SpeedrunBestRecord | null;
  delveDepth: number;
  delveMaxDepth: number;
  delveRoomCleared: boolean;
  delveExtractActive: boolean;
  delveExtractTimer: number;
  secureCaseItem: StashItemEntry | null;
  stashState: VaultStashState;
  selectedStashLoadoutUids: string[];
  hordeTimeLeft: number;
  hordeMaxTime: number;
  hordeLevel: number;
  hordeXp: number;
  hordeXpNext: number;
  hordeOrbitalRanks: HordeOrbitalRanks;
  hordeBestKills: number;
  // V13.2 Boss Direct-Retry & Stage/Boss Intro Briefing Card
  canRetryBoss: boolean;
  introCard: BriefingCardSnapshot | null;
  // V13.4 Hunter Jiahao AWM tactical strobe HUD state
  jiahaoStrobeActive: boolean;
  jiahaoStrobeCooldown: number;
  jiahaoStrobeMaxCooldown: number;
  jiahaoStrobeReadyPct: number;
  jiahaoStrobeDurationLeft: number;
}
