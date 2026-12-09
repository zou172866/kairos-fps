import { KNIFE_SKIN_MAP, KNIFE_SNAP_DRAW } from '../engine/knifeGeometry';
import { loadRunSave, writeRunSave, type RunSaveData } from './saveSystem';
import {
  calcBaseRadPerCount,
  calcEffectiveRadPerCount,
  cloneAimPrefs,
  DEFAULT_AIM_PREFS,
  hfov16x9ToVfovDeg,
  loadAimPrefs,
  loadAspectRatioMode,
  radPerCountToPresetSens,
  sanitizeAimPrefs,
  saveAimPrefs,
  scaleWeaponAdsVfovDeg,
} from './aimPrefs';
import {
  cameraForward,
  cameraRight,
  cameraUp,
  clamp,
  lerp,
  vec3Normalize,
  type Vec3,
} from '../engine/math3d';
import {
  getArenaBounds,
  getArenaConfig,
  PLAYER_EYE_CROUCH,
  PLAYER_EYE_FFYL,
  PLAYER_EYE_PRONE,
  PLAYER_EYE_SLIDE,
  PLAYER_EYE_STAND,
  PLAYER_HEIGHT,
  PLAYER_HEIGHT_CROUCH,
  PLAYER_HEIGHT_PRONE,
  PLAYER_HEIGHT_SLIDE,
  PLAYER_RADIUS,
  PLAYER_SPAWN,
  setActiveArena,
  STEP_HEIGHT,
} from './arenaLayout';
import {
  cloneControlPrefs,
  DEFAULT_CONTROL_PREFS,
  formatKeyCode,
  isActionHeld,
  isAnyBoundCode,
  isArrowFallbackHeld,
  isWheelBindCode,
  loadControlPrefs,
  matchesAction,
  matchesCustomBindCode,
  matchesWheelDelta,
  mouseButtonToCode,
  rebindAction,
  rebindJiahaoJetKey,
  rebindJiahaoStrobeKey,
  saveControlPrefs,
} from './keybinds';
import {
  ACHIEVEMENTS,
  CAMPAIGN_STAGES,
  computeCampaignMedal,
  computeSpeedrunMedal,
  computeSpeedrunRushMedal,
  createJiahaoAwm,
  createSeededRng,
  createStarterLoadout,
  createWeapon,
  DEFAULT_CROSSHAIR_PREFS,
  DISCARD_SKILL_META,
  ELEMENT_TABLE,
  ELITE_AFFIX_LIST,
  ELITE_AFFIX_META,
  ENCHANT_SHARD_COST,
  formatDurationClock,
  getDailySeedString,
  getDiscardSkillForArchetype,
  getJiahaoAwmXpForTier,
  getJiahaoMetaRankUpgradeCost,
  getJiahaoSalvageXp,
  getMetaRankUpgradeCost,
  getWeaponTacSpreadMult,
  GRENADE_MOD_MAP,
  HUNTER_CLASSES,
  HUNTER_QUIPS,
  JIAHAO_AWM_MAX_TIER,
  JIAHAO_AWM_MILESTONES,
  JIAHAO_META_RANK_DEFS,
  JIAHAO_SALVAGE_XP_BY_RARITY,
  loadBulletTimePref,
  loadCampaignRecord,
  loadCrosshairPrefs,
  loadMetaProgression,
  loadMusicSelectionPref,
  loadMusicVolumePref,
  loadRhythmModePref,
  isTrainArenaId,
  loadSpeedrunRecords,
  loadSpeedrunRushRecord,
  MANUFACTURER_STYLES,
  MAYHEM_LEVELS,
  META_RANK_DEFS,
  NAMED_LEGENDARY_MAP,
  pickUpgradeDraft,
  RARITY_TABLE,
  saveBulletTimePref,
  saveCampaignRecord,
  saveCrosshairPrefs,
  saveMetaProgression,
  saveMusicSelectionPref,
  saveMusicVolumePref,
  saveRhythmModePref,
  saveSpeedrunRecord,
  saveSpeedrunRushRecord,
  SHRINE_META,
  SPEEDRUN_COURSE_MAP,
  SPEEDRUN_COURSES,
  STYLE_RANK_META,
  STYLE_RANK_ORDER,
  syncWeaponElementName,
  syncWeaponSpreadStats,
  TRAIN_ROUTE_MAP,
  TRAIN_ROUTES,
  upgradeWeaponToWave,
  WEAPON_ENCHANT_META,
} from './lootGenerator';
import {
  hasLineOfSight,
  isAimingAtPoint,
  raycastCombatShot,
  raycastWorldGeometry,
  rayIntersectsBarrier,
  resolveHorizontalCollision,
  sampleCeilingHeight,
  sampleDropFloorHeight,
  sampleSupportHeight,
} from './physics3d';
import { getMusicTrackMeta } from './musicTracks';
import { FpsSoundSynth } from './soundSynth';
import {
  cloneTriggerChip,
  createTriggerChip,
  getChipSalvageShards,
  MAX_CHIP_CHAIN_DEPTH,
  MAX_CHIP_INVENTORY,
  MAX_EQUIPPED_CHIPS,
  pickRandomTriggerChip,
} from './v13Chips';
import {
  buildHordeOrbitalUpgradeDefs,
  computeTowerLavaSpeed,
  computeTowerMedal,
  defaultHordeOrbitalRanks,
  DELVE_EXTRACT_DURATION_SEC,
  DELVE_MAX_DEPTH,
  getDelveDepthConfig,
  getHordeXpForLevel,
  HORDE_DURATION_SEC,
  HORDE_MAX_ENEMIES,
  HORDE_MAX_XP_GEMS,
  loadHordeBestKills,
  loadTowerBestRecord,
  ORBITAL_SUBWEAPON_META,
  pickHordeEnemyKind,
  saveHordeBestKills,
  saveTowerBestRecord,
  TOWER_ADRENALINE_MAX_SEC,
  TOWER_FLOORS,
  TOWER_LAVA_LOCK_Y,
  TOWER_LAVA_START_Y,
  TOWER_TARGET_HEIGHT_M,
} from './v13Modes';
import {
  createStashChipEntry,
  createStashWeaponEntry,
  loadVaultStash,
  pushToVaultStash,
  removeStashEntry,
  saveVaultStash,
} from './v13Stash';
import {
  ENEMY_SPECS,
  type ActionSkillId,
  type ActiveBarrier3D,
  type ActiveGrenade3D,
  type ActiveReloadState,
  type AimPrefs,
  type ArchetypeId,
  type ArenaBounds,
  type ArenaConfig,
  type ArenaId,
  type AspectRatioMode,
  type AutoDrone3D,
  type AwmScopeZoom,
  type BossCrystal3D,
  type BossLaserBeam3D,
  type BriefingCardSnapshot,
  type CampaignStageSplit,
  type ChipTriggerId,
  type ComicCallout,
  type ControlPrefs,
  type CrosshairPrefs,
  type KeybindSlot,
  type DamageIndicator,
  type DashMine3D,
  type DiscardSkillId,
  type ElementalReactionId,
  type ElementId,
  type EliteAffixId,
  type EnemyEntity,
  type EnemyKind,
  type EnemyProjectile3D,
  type EnergyOrb3D,
  type FloatingText3D,
  type GameModeId,
  type GamePhase,
  type GrappleAnchor3D,
  type GrappleBeam3D,
  type GrenadeModId,
  type GroundLoot3D,
  type HazardPool3D,
  type HomingMissile3D,
  type HordeOrbitalRanks,
  type HudSnapshot,
  type HunterClassDef,
  type HunterId,
  type OrbitalBlade3D,
  type OrbitalSubWeaponId,
  type StashItemEntry,
  type TesseractPart3D,
  type TesseractPartKind,
  type TriggerChipItem,
  type VaultStashState,
  type XpGem3D,
  type ImpactVictimPose,
  type InspectBannerInfo,
  type JiahaoC4ActionKind,
  type JiahaoEmoteKind,
  type JiahaoMetaRankField,
  type JiahaoMissC4Stage,
  type JiahaoMissPenaltyMode,
  type JumpPad3D,
  type KeyAction,
  type TacticalStanceMode,
  type TacticalWheelSector,
  type KnifeSkinId,
  type LeaderboardEntry,
  type LegendaryEffectId,
  type LineworkMode,
  type MayhemLevel,
  type MayhemLevelDef,
  type MetaProgression,
  type MetaRankField,
  type MeteorStrike3D,
  type MicroMissile3D,
  type ModeObjectiveNode3D,
  type MovementStance,
  type MusicSelectionId,
  type MusicTrackId,
  type NearbyLootEntry,
  type NearbyTerminalPrompt,
  type NextWaveRouteDef,
  type ParriedProjectile3D,
  type Particle3D,
  type PlayerMods,
  type PlayerStatsSummary,
  type RarityId,
  type RenderFrameState,
  type RiftPylon3D,
  type SfxProfileId,
  type ShockwaveRing3D,
  type SingularityField3D,
  type SlotMachine3D,
  type SlotMachineOutcome,
  type SpeedrunBestRecord,
  type SpeedrunCourseId,
  type StyleEventEntry,
  type StyleRankId,
  type SupplyCrate3D,
  type SwordWave3D,
  type TargetDamageAccum,
  type ThemeMode,
  type ThrownIcedTeaBottle3D,
  type ThrownWeapon3D,
  type Tracer3D,
  type TrainLaserGate3D,
  type TrainRouteId,
  type UpgradeDef,
  type UpgradeStation3D,
  type VaultBeacon3D,
  type VaultCoin3D,
  type VaultPortal3D,
  type VaultShrine3D,
  type VictorySummary,
  type WaveContract,
  type WaveModeId,
  type WeaponEnchantId,
  type WeaponItem,
} from './types';

const BEST_SCORE_KEY = 'kairos-fps-best-score-v1';
const KNIFE_SKIN_KEY = 'kairos-fps-knife-skin-v1';
const LEADERBOARD_KEY = 'kairos-fps-leaderboard-v1';
const VOLUME_KEY = 'kairos-fps-volume-v1';
const KNIFE_SLOT = 3;
const GRAVITY = -24.5;
const JUMP_SPEED = 9.4;
const BASE_FOV_DEG = 76;
const AWM_SCOPE_FOV_3X = 32;
const AWM_SCOPE_FOV_7X = 14.5;
const SLIDE_DURATION = 0.48;
const IMPACT_FRAME_DURATION = 0.016;
const VALID_KNIFE_SKINS: readonly KnifeSkinId[] = [
  'butterfly',
  'karambit',
  'katana',
  'phase',
  'kunai',
  'scythe',
];

/** V13.1 Smooth hyperbolic soft-cap preventing multiplicative damage/ROF inflation past `knee` toward `cap`. */
export function compressMultiplier(raw: number, knee: number, cap: number): number {
  if (raw <= knee) return raw;
  const headroom = Math.max(0.05, cap - knee);
  const excess = raw - knee;
  return knee + headroom * (excess / (excess + headroom));
}

type KillSource = 'gun' | 'melee' | 'tediore' | 'grenade' | 'skill' | 'reaction' | 'dot' | 'coin' | 'parry';

interface DamageOpts {
  isMeleeOrRailCrit?: boolean;
  suppressReaction?: boolean;
  killSource?: KillSource;
  weaponLegendaryId?: LegendaryEffectId;
  weaponArchetype?: ArchetypeId;
  isExecute?: boolean;
  isHeavyMelee?: boolean;
  isExplosive?: boolean;
}

interface KillContext {
  isHeadshot?: boolean;
  isBackstab?: boolean;
  killSource?: KillSource;
  weaponLegendaryId?: LegendaryEffectId;
  weaponArchetype?: ArchetypeId;
  isExecute?: boolean;
  isHeavyMelee?: boolean;
  isExplosive?: boolean;
}

const SALVAGE_SHARDS_BY_RARITY: Record<RarityId, number> = {
  common: 1,
  uncommon: 1,
  rare: 2,
  epic: 3,
  legendary: 4,
  pearl: 5,
  seraph: 6,
};

/** Frame-rate independent exponential smoothing factor (consistent feel across 60/120/144/240Hz). */
function dampAlpha(rate: number, dt: number): number {
  return 1 - Math.exp(-rate * dt);
}

export function computeElementalMultiplier(
  element: ElementId,
  layer: 'shield' | 'armor' | 'flesh'
): number {
  const m = ELEMENT_TABLE[element];
  if (layer === 'shield') return m.vsShield;
  if (layer === 'armor') return m.vsArmor;
  return m.vsFlesh;
}

function defaultMods(): PlayerMods {
  return {
    damageMult: 1,
    fireRateMult: 1,
    reloadSpeedMult: 1,
    magMult: 1,
    critChanceBonus: 0,
    critMultBonus: 0,
    pierceBonus: 0,
    critRicochet: false,
    shieldNova: false,
    dashMines: false,
    elementBonus: 1,
    novaCooldownMult: 1,
    novaPowerMult: 1,
    vampHealHp: 0,
    vampHealShield: 0,
    ffylBonusTime: 0,
    luckyLoot: 0,
    backstabCritMult: 1,
    backstabResetsSlide: false,
    meleeRangeMult: 1,
    heavyMeleeShockwave: false,
    styleScaling: false,
    aerialDamageMult: 1,
    aerialSpreadMult: 1,
    perfectReloadDmgMult: 1.25,
    perfectReloadShield: 0,
    reactionDamageMult: 1,
    reactionRadiusMult: 1,
    tedioreCluster: false,
    bodyDamageMult: 1,
    shieldLockedZero: false,
    chaosGlassCannon: false,
    jhPierceDamageStep: 0,
    jhHeadshotShieldHeal: 0,
    jhTacticalFocusDmgMult: 1,
    jhTacticalFocusCritMultAdd: 0,
    jhJetCooldownMult: 1,
    jhJetStateDmgMult: 1,
    jhAirKillHealHp: 0,
    jhAirKillHealShield: 0,
    jhKineticShockwave: false,
    jhKineticSpeedBonus: 0,
    jhJetShrapnel: false,
    jhC4CooldownMult: 1,
    jhC4RadiusMult: 1,
    jhC4DamageMult: 1,
    jhC4Shockwave: false,
    jhC4SnipeDetonate: false,
    jhGamblerNerve: false,
    jhDragonEvade: false,
    jhParryMaster: false,
  };
}

function defaultActiveReload(): ActiveReloadState {
  return {
    active: false,
    progress: 0,
    sweetMin: 0.48,
    sweetMax: 0.68,
    attempted: false,
    jammedTimer: 0,
    perfectBuffShots: 0,
    perfectFlashTimer: 0,
  };
}

export class FpsGameEngine {
  public readonly sound = new FpsSoundSynth();
  private onHud: (snap: HudSnapshot) => void;
  private canvas: HTMLCanvasElement | null = null;

  // Theme & Settings
  public theme: ThemeMode = 'mocha';
  public linework: LineworkMode = 'comic';
  public aimPrefs: AimPrefs = cloneAimPrefs(DEFAULT_AIM_PREFS);
  public aspectRatioMode: AspectRatioMode = 'native';
  public sensitivity = calcBaseRadPerCount(DEFAULT_AIM_PREFS);
  public masterVolume = 0.85;
  public crosshairPrefs: CrosshairPrefs = loadCrosshairPrefs();

  // Stage / Dual Arena & Orbital Low-Gravity Pulse (V5)
  public arenaId: ArenaId = 'plaza';
  private startArenaId: ArenaId = 'plaza';
  public lowGravPulseTimer = 0;
  private lowGravPulseCooldown = 14;
  private lowGravPulseAlpha = 0;
  private awaitingPortalWarp = false;
  private portalAutoEnterDelay = 0;
  private archonSecondSalvoTimer = 0;

  // V5/V6 Tactical Grenades, BL4 Aerial Grapple & Double Jet Jump
  public grenadeMod: GrenadeModId = 'singularity';
  public grenadeCooldown = 0;
  private grenadeMaxCooldown = 8.5;
  public grappleCooldown = 0;
  private grappleMaxCooldown = 4.5;
  private grappleAirKillWindow = 0;
  public doubleJumpAvailable = true;

  // Lifecycle & Pointer Lock
  public phase: GamePhase = 'title';
  public pointerLocked = false;
  public hunterId: HunterId = 'jiahao';
  public elapsed = 0;
  private userSfxProfile: SfxProfileId = 'realistic';

  // Mayhem, Daily Seed & Meta Progression
  public mayhemLevel: MayhemLevel = 0;
  public dailySeedEnabled = false;
  public dailySeed: string | null = null;
  public meta: MetaProgression = loadMetaProgression();
  public runShardsEarned = 0;
  public newCodexDiscoveries: LegendaryEffectId[] = [];
  private rng: () => number = Math.random;

  // Player 3D Kinematics
  public playerX = PLAYER_SPAWN[0];
  public playerY = PLAYER_SPAWN[1];
  public playerZ = PLAYER_SPAWN[2];
  public playerVx = 0;
  public playerVy = 0;
  public playerVz = 0;
  public yaw = 0;
  public pitch = 0;
  public eyeHeight = PLAYER_EYE_STAND;
  public grounded = true;
  private coyoteTimer = 0;
  private jumpBufferTimer = 0;

  // Player Stats & Combat State (aligned with default hunter Jiahao)
  public maxHp = 120;
  public hp = 120;
  public maxShield = 120;
  public shield = 120;
  public moveSpeed = 6.6;
  public shieldRegenDelay = 0;
  public invulnTimer = 0;

  // Sprint, Crouch, Slide, Slide-Jump & Hunter Action Skill
  public controlPrefs: ControlPrefs = cloneControlPrefs(DEFAULT_CONTROL_PREFS);
  public isSprinting = false;
  public isCrouching = false;
  public isSliding = false;
  // V12.2 Hunter Jiahao (VH-04 // 嘉豪) state
  public isProne = false;
  private proneAlpha = 0;
  public dragonStepStreak = 0;
  public jiahaoAutoDragonStep = true;
  private autoDragonStepTimer = 0;
  private autoDragonProneActive = false;
  private autoDragonPhraseIdx = 0;
  private dragonStepDecayTimer = 0;
  private dragonLungeTimer = 0;
  private dragonDiveDipTimer = 0;
  private jiahaoProneHoldTimer = 0;
  private dragonShoulderSign = 1;
  private lastDragonCancelKind: 'prone' | 'sprint' | null = null;
  private lastDragonCancelTime = -10;
  private prevKeyZHeld = false;
  private prevSprintHeld = false;
  public jiahaoMissPenaltyMode: JiahaoMissPenaltyMode = 'escalating';
  public jiahaoMissStreak = 0;
  public jiahaoFootC4Timer = 0;
  public jiahaoFootC4MaxTimer = 0.6;
  public jiahaoFootC4Stage: JiahaoMissC4Stage | null = null;
  private inFootSelfC4Detonation = false;
  private jiahaoJetBoostTimer = 0;
  private readonly jiahaoJetBoostDuration = 0.22;
  private jiahaoJetStallTimer = 0;
  private readonly jiahaoJetStallDuration = 0.24;
  private jiahaoJetLockTimer = 0;
  private readonly jiahaoJetLockDuration = 0.2;
  private jiahaoJetBufferedFireTimer = 0;
  private jiahaoJetStallHissPlayed = false;
  private jiahaoJetArmedForLanding = false;
  private jiahaoKineticBoostTimer = 0;
  private readonly jiahaoKineticBoostDuration = 3.0;
  private jiahaoAirPeakY = 0;
  // V13.4 Hunter Jiahao AWM right-rail tactical strobe flashlight (1.2s ~14Hz pulse, 6.0s CD, kill-reset)
  public jiahaoStrobeCooldown = 0;
  public readonly jiahaoStrobeMaxCooldown = 6.0;
  public jiahaoStrobeTimer = 0;
  private readonly jiahaoStrobeDuration = 1.2;
  private jiahaoStrobePulse = 0;
  private jiahaoStrobeEmitterDist = 24;
  private jiahaoStrobeHitIds = new Set<number>();
  private jiahaoStrobeWarnCd = 0;
  private awmBoltDelayTimer = 0;
  private awmBoltTimer = 0;
  private awmBoltCurDuration = 0.94;
  private readonly awmBoltDuration = 0.94;
  private awmBoltSoundPlayed = false;
  private awmBoltShellEjected = false;
  private stickyC4BeepAccum = new Map<number, number>();
  // V12.4 Hunter Jiahao Exclusive In-Run AWM Evolution & Combat Stacks
  public jiahaoAwmTier = 1;
  public jiahaoAwmXp = 0;
  public jiahaoAwmOverclocks = 0;
  public jiahaoPrecisionStacks = 0;
  public jiahaoParryEmpoweredShots = 0;
  public dashCooldown = 0;
  public dashMaxCooldown = 1.1;
  public dashTimer = 0;
  private slideElapsed = 0;
  private slideJumpBoostTimer = 0;
  private bhopGraceTimer = 0;
  private camStepOffsetY = 0;
  private sprintToggleActive = false;
  private crouchToggleActive = false;
  private prevCrouchHeld = false;
  private crouchBufferTimer = 0;
  private dashDirX = 0;
  private dashDirZ = -1;
  private slideSpeedLines = 0;
  public novaCooldown = 0;
  public novaMaxCooldown = 6.0;
  public actionSkillActive = false;
  public actionSkillRemaining = 0;
  public actionSkillDuration = 0.28;
  private actionSkillExtended = 0;
  private timeWarpAlpha = 0;
  private riftStormAlpha = 0;
  private slashArcFlash = 0;
  private slashArcHeavy = false;
  private ampCrosshairActive = false;

  // Fight For Your Life (Second Wind)
  public ffylActive = false;
  public ffylTimeLeft = 0;
  public ffylMaxTime = 6;
  public waveFfylCount = 0;
  public secondWindBuffTimer = 0;
  private playerCryoSlowTimer = 0;

  // Weapons, Independent 8-Slot Backpack, Melee Knife Slot (3), Active Reload & Telemetry
  public weapons: WeaponItem[] = createStarterLoadout('jiahao');
  public backpack: WeaponItem[] = [];
  public readonly backpackCapacity = 8;
  public activeSlot = 0;
  private lastGunSlot = 0;
  public knifeSkin: KnifeSkinId = 'butterfly';
  public reloading = false;
  public reloadTimer = 0;
  public reloadDuration = 1.2;
  public activeReload: ActiveReloadState = defaultActiveReload();
  public ripperHeat = 0;
  public orderCharge = 0;
  public anarchyStacks = 0;
  private daedalusBuffTimer = 0;
  private infinityPhase = 0;
  private fireTimer = 0;
  private swapTimer = 0;
  private swapDuration = 0.24;
  private pendingSlot: number | null = null;
  public adsAlpha = 0;
  public tacticalStanceAlpha = 0;
  public tacticalStancePreferred = false;
  private lastWheelTacToggleElapsed = -999;
  public laserEnabled = true;
  // V13.5 All-weapon tactical flashlight & [Y] hold-radial selector wheel state
  public flashlightEnabled = true;
  private tacLastActiveMask = 3;
  private tacWheelKeyHeld = false;
  private tacWheelHoldElapsed = 0;
  private readonly tacWheelHoldThreshold = 0.2;
  public tacWheelOpen = false;
  public tacWheelCursorX = 0;
  public tacWheelCursorY = 0;
  public tacWheelHover: TacticalWheelSector = 'none';
  private tacWheelToggledDuringHold = false;
  // V13.5 Jiahao left-hand C4 quick sidearm toss (85ms release) & mini clacker remote detonate (55ms beat)
  private c4ActionKind: JiahaoC4ActionKind = 'none';
  private c4ActionTimer = 0;
  private c4ActionDuration = 0.4;
  private c4ActionReleased = false;
  private c4ThrowPending = false;
  private c4ThrowReleaseTimer = 0;
  private c4DetonatePending = false;
  private c4DetonateDelayTimer = 0;
  private c4DetonateTargetIds: number[] = [];
  private c4AdsSuppressTimer = 0;
  public awmScopeZoom: AwmScopeZoom = 3;
  private awmScopeZoomAlpha = 0;
  private laserHitPosBuf: Vec3 = [0, 0, 0];
  private laserHitValid = false;
  private laserHitDist = 45;
  private laserHitEnemy = false;
  private fovDeg = BASE_FOV_DEG;

  // Inspect, Knife Draw Flourish, Melee Swing & Maliwan Element Switch Timers
  private inspectTimer = 0;
  private inspectDuration = 1.6;
  private inspectKind: 'none' | 'weapon' | KnifeSkinId = 'none';
  private inspectBanner: InspectBannerInfo | null = null;
  private inspectChainCount = 0;
  // V13.1 Hunter Jiahao pure-cosmetic emotes ([2] 1P Direct Thumbs-Down / [4] 3P Orbitable Iced Tea Jump-Shot)
  private jiahaoEmoteKind: JiahaoEmoteKind = 'none';
  private jiahaoEmoteTimer = 0;
  private jiahaoEmoteDuration = 1.45;
  private jiahaoEmoteSfxMask = 0;
  private jiahaoEmoteBottleReleased = false;
  private jiahaoEmoteBodyYaw = 0;
  private jiahaoEmoteBodyPitch = 0;
  private jiahaoEmoteCamYawOffset = 2.52;
  private jiahaoEmoteCamPitch = -0.14;
  private jiahaoEmoteCamDist = 3.35;
  private unlockedOrbitDragging = false;
  private unlockedOrbitDragged = false;
  private unlockedOrbitLastX = 0;
  private unlockedOrbitLastY = 0;
  private knifeDrawTimer = 0;
  private knifeDrawDuration = 0.56;
  private knifeDrawVariant: 0 | 1 = 0;
  private knifeDrawSeq = 0;
  /** 'snap' = 枪→刀快拔（刀不离手）；'toss' = 换皮/非枪切入的抛接展示 */
  private knifeDrawStyle: 'snap' | 'toss' = 'toss';
  /** 快拔「咬合」时刻（秒，自拔刀开始计）；越过时补一记镜头微冲击，音画同帧 */
  private knifeDrawLockSec = 0;
  private knifeDrawLockPunched = true;
  /** 枪→刀切换时若 LMB 仍按住（刚开完枪），须先松开才允许长按连砍，避免自动出刀打断拔刀 */
  private meleeHoldArmed = true;
  /** 开镜状态下切刀：下一帧 FOV 直接落到腰射值（CS 式瞬间退镜），不再 0.3~0.5s 慢回 */
  private fovSnapPending = false;
  // V11.5.1 CS/Valorant rapid 3-1 quick-switch gun-twitch & smooth 1-way gun pullout state
  private knifeHolsterGraceTimer = 0;
  private knifeHolsterGraceDuration = 0.065;
  private knifeHolsterFromGunSlot = 0;
  private weaponTwitchTimer = 0;
  private weaponTwitchDuration = 0.16;
  private weaponDrawTimer = 0;
  private weaponDrawDuration = 0.28;
  private quickSwitchStreak = 0;
  private quickSwitchStreakTimer = 0;
  private meleeCooldown = 0;
  private meleeSwingTimer = 0;
  private meleeSwingDuration = 0.32;
  private meleeSwingHeavy = false;
  private meleeComboStep: 0 | 1 | 2 = 0;
  private meleeNextComboStep: 0 | 1 | 2 = 0;
  private meleeComboResetTimer = 0;
  private elementSwitchTimer = 0;

  // ViewModel spring physics (V12.1 Dual-Layer Snappy Recoil: Fast Kick + Sustained Climb)
  private vmRecoilPos = 0;
  private vmRecoilFast = 0;
  private vmRecoilFastVel = 0;
  private vmRecoilSlow = 0;
  private vmRecoilSlowVel = 0;
  private vmRecoilPitch = 0;
  private vmRecoilRoll = 0;
  private vmMuzzleFlash = 0;
  private vmWalkPhase = 0;
  private vmWalkSpeedNorm = 0;
  private vmSwayX = 0;
  private vmSwayY = 0;
  private slideTilt = 0;
  private sprintAlpha = 0;
  private crouchAlpha = 0;
  private camRoll = 0;

  // Input flags
  private keys = new Set<string>();
  private fireHeld = false;
  private adsHeld = false;
  private tacticalStanceHeld = false;
  private tacticalStanceToggled = false;

  // Wave, Style Rank, Contracts, Score & Upgrades
  public wave = 1;
  public score = 0;
  public bestScore = 0;
  public kills = 0;
  public headshots = 0;
  public combo = 0;
  public comboTimer = 0;
  public styleScore = 0;
  public styleRank: StyleRankId = 'D';
  public styleEvents: StyleEventEntry[] = [];
  public styleRankPop = 0;
  public maxStyleRankRun: StyleRankId = 'D';
  private styleLastEventKind = '';
  private styleSameKindStreak = 0;
  public legendariesFound = 0;
  public mods: PlayerMods = defaultMods();
  public upgradeChoices: UpgradeDef[] = [];
  public appliedUpgrades: string[] = [];
  public spawnQueue: EnemyKind[] = [];
  private spawnTimer = 0;
  public waveClearDelay = 0;
  public waveContract: WaveContract | null = null;
  private eliteQuota = 0;
  private protectedRewardLootIds = new Set<number>();
  private vampiricProjectileOwner = new Map<number, number>();

  // V9 Ultimate Gameplay Revolution state (Coins, Parry, Dynamic Wave Modes, Routes/Shrines, Enchants, ROBOBEAT Rhythm)
  public vaultCoins: VaultCoin3D[] = [];
  public parriedProjectiles: ParriedProjectile3D[] = [];
  public coinCharges = 3;
  public readonly coinMaxCharges = 3;
  private coinRechargeTimer = 0;
  private parryFlashTimer = 0;
  public waveMode: WaveModeId = 'exterminate';
  public adrenalineTimer = 0;
  public readonly adrenalineMaxTimer = 16.0;
  public vaultBeacon: VaultBeacon3D | null = null;
  public riftPylons: RiftPylon3D[] = [];
  public pylonsTotal = 0;
  public routeChoices: NextWaveRouteDef[] = [];
  public activeWaveRoute: NextWaveRouteDef | null = null;
  public vaultShrine: VaultShrine3D | null = null;
  public mountainStacks = 0;
  public enchantScrolls = 0;
  public pendingExtraUpgrades = 0;
  public hazardPools: HazardPool3D[] = [];
  public microMissiles: MicroMissile3D[] = [];
  private enchantShotCounter = 0;
  public rhythmMode = loadRhythmModePref();
  private musicVolume = loadMusicVolumePref();
  private musicSelection: MusicSelectionId = loadMusicSelectionPref();
  private activeMusicTrackId: MusicTrackId = 'lobby-horizon';
  private beatClock = 0;
  public beatStreak = 0;
  private beatHitFlashTimer = 0;
  private musicStepIndex = -1;
  private musicNextStepAudioTime: number | null = null;
  private musicPlayingActive = false;
  public beatFlowActive = false;
  private beatLastRewardedIdx = -1;
  private fireTriggerFresh = true;

  // V10 Four Worlds + Global SUPERHOT Bullet Time state
  public gameMode: GameModeId = 'arena';
  public speedrunCourseId: SpeedrunCourseId = 'speedrun-1';
  public bulletTimeMode: boolean = loadBulletTimePref();
  public worldTimeScale = 1.0;
  public trainScrollDist = 0;
  public objectiveNodes: ModeObjectiveNode3D[] = [];
  public trainLasers: TrainLaserGate3D[] = [];
  public speedrunTimerSec = 0;
  public speedrunTargetsTotal = 0;
  public discardFlashTimer = 0;
  public trainEscapeActive = false;
  public trainEscapeTimer = 0;
  public victorySummary: VictorySummary | null = null;
  private runElapsedSec = 0;
  private bulletTimeActionPulse = 0;
  private bulletTimeLookDelta = 0;
  private bulletTimeWasSlow = false;
  private bulletTimeUsedThisRun = false;
  private skyBossSpawned = false;
  private skyReinforceTimer = 0;
  private skyLastSafePos: Vec3 = [0, 2.0, 44.0];
  private skyLastSafeYaw = 0;
  public skyVoidRespawns = 0;
  private trainActivatedCars = new Set<number>();
  private trainEngineDestroyed = false;
  private trainAlarmTimer = 0;
  private trainLaserHitCd = 0;
  private speedrunSurgeTimer = 0;
  private speedrunKitIdx = 0;
  private speedrunBestCache: SpeedrunBestRecord | null = loadSpeedrunRecords()['speedrun-1'] ?? null;
  private lastDiscardSkill: DiscardSkillId | null = null;
  // V11 Deep Multi-Mode Expansion state
  public worldTier = 1;
  public upgradeTitle = '';
  public trainRouteId: TrainRouteId = 'train-heist';
  public trainVaultUnlocked = false;
  public trainBossSpawned = false;
  private trainVaultWaveSpawned = false;
  private trainEngineLockTextCd = 0;
  private trainEscapeMeteorTimer = 0;
  public speedrunRushEnabled = false;
  public speedrunRushActive = false;
  public speedrunRushStageIndex = 0;
  public speedrunRushElapsedSec = 0;
  private speedrunRushSplits: number[] = [];
  private speedrunRushBestCache: SpeedrunBestRecord | null = loadSpeedrunRushRecord();
  // V11.2 Speedrun Checkpoint & Stage-Preserving Respawn state
  private speedrunCheckpointPos: Vec3 = [0, 2.0, 12.0];
  private speedrunCheckpointYaw = 0;

  // V13 Kinetic Trio (Vault Kick + Pogo Stomp + Airborne Recoil Rocket-Jump)
  public kickCooldown = 0;
  public kickMaxCooldown = 1.1;
  private kickAnimTimer = 0;
  public pogoStreak = 0;
  public recoilJumpEnabled = true;
  private recoilJumpDampTimer = 0;

  // V13 Action Trigger Chips (3 active slots + 10-slot chip satchel + anti-recursion guard)
  public equippedChips: TriggerChipItem[] = [];
  public chipInventory: TriggerChipItem[] = [];
  private chipFlashToast: string | null = null;
  private chipFlashToastTimer = 0;
  private chipChainDepth = 0;
  private chipOverchargeTimer = 0;
  private pendingChipChoices = new Map<string, TriggerChipItem>();

  // V13 World 5: Vertical Escape Tower (Rising Lava + 10s Adrenaline + Summit Tesseract)
  public towerLavaY = TOWER_LAVA_START_Y;
  public towerHighestFloor = 1;
  private towerBossSpawned = false;
  public towerAdrenalineEnabled = true;
  private towerLavaHurtCd = 0;
  private towerBestCache: SpeedrunBestRecord | null = loadTowerBestRecord();
  private bossRetrySettlementLocked = false;
  private introCard: BriefingCardSnapshot | null = null;

  // V13 World 6A: Extraction Delve (5-Depth Risk/Reward + 24-Slot Stash + 1-Slot Secure Case)
  public delveDepth = 1;
  public delveRoomCleared = false;
  public delveExtractActive = false;
  public delveExtractTimer = 0;
  private delveExtractSpawnTimer = 0;
  public secureCaseItem: StashItemEntry | null = null;
  public stashState: VaultStashState = loadVaultStash();
  public selectedStashLoadoutUids: string[] = [];

  // V13 World 6B: Horde Bonk 3D (5-Min Survivor + Magnetic XP Gems + 4 Orbital Sub-Weapons)
  public hordeTimeLeft = HORDE_DURATION_SEC;
  public hordeLevel = 1;
  public hordeXp = 0;
  public hordeXpNext = getHordeXpForLevel(1);
  private hordeSpawnTimer = 0;
  public hordeOrbitalRanks: HordeOrbitalRanks = defaultHordeOrbitalRanks();
  public xpGems: XpGem3D[] = [];
  public orbitalBlades: OrbitalBlade3D[] = [];
  public autoDrones: AutoDrone3D[] = [];
  private hordeOrbitAngle = 0;
  private hordeBladeHitCds = new Map<number, number>();
  private hordeOrbitalStrikeTimer = 0;
  private hordeBoss3MinSpawned = false;
  private hordeBossFinalSpawned = false;
  private hordeBestKills = loadHordeBestKills();
  public speedrunCheckpointIndex = 0;
  public speedrunCheckpointsTotal = 0;
  public speedrunRespawns = 0;
  private speedrunStageStartRushSec = 0;
  // V11.3 Grand Campaign 11-Stage Seamless Marathon state (default start-page mode)
  public campaignEnabled = true;
  public campaignActive = false;
  public campaignStartStageIndex = 0;
  private campaignStartedFromStageIndex = 0;
  public campaignStageIndex = 0;
  public campaignElapsedSec = 0;
  public campaignStageElapsedSec = 0;
  public campaignSplits: CampaignStageSplit[] = [];
  public campaignRetries = 0;
  private campaignBestCache: SpeedrunBestRecord | null = loadCampaignRecord();
  private campaignStageEntrySnapshot: {
    weapons: WeaponItem[];
    backpack: WeaponItem[];
    activeSlot: number;
    lastGunSlot: number;
    mods: PlayerMods;
    appliedUpgrades: string[];
    maxHp: number;
    maxShield: number;
    moveSpeed: number;
    dashMaxCooldown: number;
    novaMaxCooldown: number;
    enchantScrolls: number;
    score: number;
    kills: number;
    headshots: number;
    legendariesFound: number;
    maxStyleRankRun: StyleRankId;
    jiahaoAwmTier: number;
    jiahaoAwmXp: number;
    jiahaoAwmOverclocks: number;
  } | null = null;
  private campaignPendingAdvance: {
    delay: number;
    shardsBonus: number;
    autoUpgradeGearToWave?: number;
    stashBonusRarity?: RarityId;
  } | null = null;
  private campaignGateAdvance: {
    shardsBonus: number;
    autoUpgradeGearToWave?: number;
    stashBonusRarity?: RarityId;
  } | null = null;
  private campaignVaultedArsenal: {
    weapons: WeaponItem[];
    backpack: WeaponItem[];
    activeSlot: number;
    lastGunSlot: number;
  } | null = null;
  public campaignTimerFrozen = false;

  // Run Achievement Counters
  private runReactions = 0;
  private runPerfectReloads = 0;
  private runGoblinKills = 0;
  private runBossCrystalKills = 0;
  private bossCrystalsBrokenThisBoss = false;
  private runGrappleAirKills = 0;
  private runArchonKills = 0;
  private sssQuipPlayedThisRun = false;

  // Entities (V3 + V4 + V5 + V6)
  public enemies: EnemyEntity[] = [];
  public crates: SupplyCrate3D[] = [];
  public jumpPads: JumpPad3D[] = [];
  public grappleAnchors: GrappleAnchor3D[] = [];
  public grappleBeam: GrappleBeam3D | null = null;
  public activeGrenades: ActiveGrenade3D[] = [];
  public singularities: SingularityField3D[] = [];
  private singularityPulledIds = new Map<number, Set<number>>();
  public homingMissiles: HomingMissile3D[] = [];
  public meteorStrikes: MeteorStrike3D[] = [];
  public vaultPortal: VaultPortal3D | null = null;
  public slotMachine: SlotMachine3D = {
    x: -7.5,
    y: 0,
    z: 21.5,
    spinningTimer: 0,
    cooldown: 0,
    lastOutcome: null,
    lastOutcomeTimer: 0,
    usesThisWave: 0,
  };
  private slotPendingOutcome: SlotMachineOutcome | null = null;
  public upgradeStation: UpgradeStation3D = {
    x: 7.5,
    y: 0,
    z: 21.5,
    flash: 0,
    cooldown: 0,
  };
  private nearbyTerminal: NearbyTerminalPrompt | null = null;
  private comicCallout: ComicCallout | null = null;
  private killBroadcastEnabled = true;
  public activeBarrier: ActiveBarrier3D | null = null;
  public swordWaves: SwordWave3D[] = [];
  public energyOrbs: EnergyOrb3D[] = [];
  public bossCrystals: BossCrystal3D[] = [];
  public bossLaser: BossLaserBeam3D | null = null;
  public mines: DashMine3D[] = [];
  public thrownWeapons: ThrownWeapon3D[] = [];
  public thrownIcedTeaBottles: ThrownIcedTeaBottle3D[] = [];
  public loots: GroundLoot3D[] = [];
  public enemyProjectiles: EnemyProjectile3D[] = [];
  public tracers: Tracer3D[] = [];
  public rings: ShockwaveRing3D[] = [];
  public particles: Particle3D[] = [];
  public floatingTexts: FloatingText3D[] = [];
  private targetDamageAccumMap = new Map<number, TargetDamageAccum>();
  public damageIndicators: DamageIndicator[] = [];
  private nextEntityId = 1;
  private dmgFanCursor = 0;

  // V11.4 Multi-Touch Mobile Input state (zero effect on desktop when touchModeActive === false)
  public touchModeActive = false;
  private touchMoveX = 0;
  private touchMoveY = 0;
  private touchSprint = false;
  private touchCrouchHeld = false;
  private touchSlideTimer = 0;

  // Persistent Leaderboard
  public leaderboard: LeaderboardEntry[] = [];
  public lastRunRank: number | null = null;

  // Feedback & HUD throttle
  private hitFlash = 0;
  private shieldBreakFlash = 0;
  private reactionFlashTimer = 0;
  private reactionFlashColor = '#FFB900';
  private bossInvulnTextCooldown = 0;
  private shakeMag = 0;
  private hitstopTimer = 0;
  private impactFrameTimer = 0;
  private impactVictimId: number | null = null;
  private impactVictimPose: ImpactVictimPose | null = null;
  private sfxOnomatopoeiaCooldown = 0;
  private camPunchPitch = 0;
  private camPunchPitchVel = 0;
  private camPunchRoll = 0;
  private camPunchRollVel = 0;
  private fovKick = 0;
  private fovKickVel = 0;
  private killFlashTimer = 0;
  private crosshairBloom = 0;
  private hipFireBloom = 0;
  private hipFireBloomHoldTimer = 0;
  private hitMarkerTimer = 0;
  private hitMarkerMaxTimer = 0.14;
  private hitMarkerCrit = false;
  private hitMarkerHeadshot = false;
  private hitMarkerKill = false;
  private hitMarkerBreak: 'shield' | 'armor' | null = null;
  private hitMarkerLayer: 'shield' | 'armor' | 'flesh' | null = null;
  private bannerText: string | null = null;
  private bannerColor = '#FFB900';
  private bannerTimer = 0;
  private hudEmitAccum = 0;
  private hudDirty = false;
  private hudFlushAccum = 0;
  private pendingMouseDx = 0;
  private pendingMouseDy = 0;
  private controlPrefsSnapDirty = true;
  private controlPrefsSnapCache: ControlPrefs | null = null;
  private leaderboardSnapDirty = true;
  private leaderboardSnapCache: LeaderboardEntry[] = [];
  private metaSnapDirty = true;
  private metaSnapCache: MetaProgression | null = null;
  private inspectedLootCache: GroundLoot3D | null = null;

  constructor(onHud: (snap: HudSnapshot) => void) {
    this.onHud = onHud;
    this.controlPrefs = loadControlPrefs();
    this.aimPrefs = loadAimPrefs();
    this.aspectRatioMode = loadAspectRatioMode();
    this.sensitivity = calcBaseRadPerCount(this.aimPrefs);
    this.fovDeg = this.getBaseHipVfovDeg();
    this.laserEnabled = this.controlPrefs.laserDefaultOn;
    this.flashlightEnabled = this.controlPrefs.flashlightDefaultOn ?? true;
    this.tacLastActiveMask = (this.laserEnabled ? 1 : 0) | (this.flashlightEnabled ? 2 : 0) || 3;
    this.meta = loadMetaProgression();
    if (typeof window !== 'undefined') {
      try {
        const saved = Number(window.localStorage.getItem(BEST_SCORE_KEY) || '0');
        if (Number.isFinite(saved) && saved > 0) this.bestScore = saved;
        const savedSkin = window.localStorage.getItem(KNIFE_SKIN_KEY) as KnifeSkinId | null;
        if (savedSkin && VALID_KNIFE_SKINS.includes(savedSkin)) {
          this.knifeSkin = savedSkin;
        } else if (savedSkin) {
          this.knifeSkin = 'butterfly';
          window.localStorage.setItem(KNIFE_SKIN_KEY, 'butterfly');
        }
        const rawVol = window.localStorage.getItem(VOLUME_KEY);
        if (rawVol !== null && rawVol.trim() !== '') {
          const savedVol = Number(rawVol);
          if (Number.isFinite(savedVol) && savedVol >= 0 && savedVol <= 1) {
            this.masterVolume = savedVol;
            this.sound.setMasterVolume(savedVol);
          }
        }
        const rawLb = window.localStorage.getItem(LEADERBOARD_KEY);
        if (rawLb) {
          const parsed = JSON.parse(rawLb);
          if (Array.isArray(parsed)) {
            this.leaderboard = parsed
              .filter(
                (r): r is LeaderboardEntry =>
                  Boolean(r) &&
                  typeof r.score === 'number' &&
                  typeof r.wave === 'number' &&
                  typeof r.kills === 'number' &&
                  typeof r.headshots === 'number'
              )
              .slice(0, 8);
            if (this.leaderboard[0] && this.leaderboard[0].score > this.bestScore) {
              this.bestScore = this.leaderboard[0].score;
            }
          }
        }
      } catch {
        // Ignore storage errors
      }
    }
    this.sound.setMusicVolume(this.musicVolume);
    this.syncEffectiveSfxProfile();
    this.resetTitlePreview();
  }

  private persistMeta(): void {
    this.metaSnapDirty = true;
    saveMetaProgression(this.meta);
  }

  private getCachedControlPrefsSnap(): ControlPrefs {
    if (this.controlPrefsSnapDirty || !this.controlPrefsSnapCache) {
      this.controlPrefsSnapCache = cloneControlPrefs(this.controlPrefs);
      this.controlPrefsSnapDirty = false;
    }
    return this.controlPrefsSnapCache;
  }

  private getCachedLeaderboardSnap(): LeaderboardEntry[] {
    if (this.leaderboardSnapDirty || this.leaderboardSnapCache.length !== this.leaderboard.length) {
      this.leaderboardSnapCache = this.leaderboard.map((r) => ({ ...r }));
      this.leaderboardSnapDirty = false;
    }
    return this.leaderboardSnapCache;
  }

  private getCachedMetaSnap(): MetaProgression {
    if (
      this.metaSnapDirty ||
      !this.metaSnapCache ||
      this.metaSnapCache.vaultShards !== this.meta.vaultShards ||
      this.metaSnapCache.achievements.length !== this.meta.achievements.length ||
      this.metaSnapCache.discoveredLegendaries.length !== this.meta.discoveredLegendaries.length
    ) {
      this.metaSnapCache = {
        ...this.meta,
        ranks: { ...this.meta.ranks },
        jiahaoRanks: { ...this.meta.jiahaoRanks },
        discoveredLegendaries: [...this.meta.discoveredLegendaries],
        achievements: [...this.meta.achievements],
      };
      this.metaSnapDirty = false;
    }
    return this.metaSnapCache;
  }

  private tickHudFlush(dt: number): void {
    this.hudFlushAccum += dt;
    this.hudEmitAccum += dt;
    if (
      this.knifeHolsterGraceTimer <= 0 &&
      ((this.hudDirty && this.hudFlushAccum >= 0.05) || this.hudEmitAccum >= 0.066)
    ) {
      this.emitHud(true);
    }
  }

  private getHunterDef(): HunterClassDef {
    return HUNTER_CLASSES.find((h) => h.id === this.hunterId) ?? HUNTER_CLASSES[0];
  }

  private getMayhemDef(): MayhemLevelDef {
    return MAYHEM_LEVELS[this.mayhemLevel] ?? MAYHEM_LEVELS[0];
  }

  private getTotalLootLuck(): number {
    const styleLuck = STYLE_RANK_META[this.styleRank].luckBonus;
    const mayhemLuck = this.getMayhemDef().lootLuckBonus;
    const metaLuck = this.meta.ranks.luck * 0.1;
    return this.mods.luckyLoot + styleLuck + mayhemLuck + metaLuck;
  }

  private getStyleDamageMult(): number {
    return STYLE_RANK_META[this.styleRank].damageMult;
  }

  private getStyleCooldownRate(): number {
    return STYLE_RANK_META[this.styleRank].cooldownRate;
  }

  public get actionSkillCooldown(): number {
    return this.novaCooldown;
  }

  public set actionSkillCooldown(v: number) {
    this.novaCooldown = v;
  }

  private clearJiahaoDragonStepStance(): void {
    this.isProne = false;
    this.autoDragonProneActive = false;
    this.autoDragonStepTimer = 0;
    this.dragonStepStreak = 0;
    this.dragonStepDecayTimer = 0;
    this.dragonLungeTimer = 0;
    this.dragonDiveDipTimer = 0;
    this.jiahaoProneHoldTimer = 0;
    this.dragonShoulderSign = 1;
    this.lastDragonCancelKind = null;
    this.lastDragonCancelTime = -10;
    this.prevKeyZHeld = false;
    this.prevSprintHeld = false;
  }

  private clearJiahaoJetFlightState(): void {
    this.jiahaoJetBoostTimer = 0;
    this.jiahaoJetStallTimer = 0;
    this.jiahaoJetLockTimer = 0;
    this.jiahaoJetBufferedFireTimer = 0;
    this.jiahaoJetStallHissPlayed = false;
    this.jiahaoJetArmedForLanding = false;
  }

  private stepJiahaoJetTimers(dt: number): void {
    if (this.jiahaoKineticBoostTimer > 0) {
      this.jiahaoKineticBoostTimer = Math.max(0, this.jiahaoKineticBoostTimer - dt);
    }
    if (this.jiahaoJetLockTimer > 0) {
      this.jiahaoJetLockTimer = Math.max(0, this.jiahaoJetLockTimer - dt);
    }
    if (this.jiahaoJetBufferedFireTimer > 0) {
      this.jiahaoJetBufferedFireTimer = Math.max(0, this.jiahaoJetBufferedFireTimer - dt);
    }
    if (this.jiahaoJetBoostTimer > 0) {
      const prevBoost = this.jiahaoJetBoostTimer;
      this.jiahaoJetBoostTimer = Math.max(0, this.jiahaoJetBoostTimer - dt);
      if (prevBoost > 0 && this.jiahaoJetBoostTimer <= 0) {
        if (!this.grounded && this.hunterId === 'jiahao' && !this.ffylActive) {
          const overshoot = Math.max(0, dt - prevBoost);
          this.jiahaoJetStallTimer = Math.max(0, this.jiahaoJetStallDuration - overshoot);
          // V12.2.5 Weilong Fluid Air-Brake (aligned to BV1EusE6jEqC ~0.60s rhythm): continuous aero drag, zero 1-frame velocity cliff or camera jolt!
          this.slideSpeedLines = Math.min(this.slideSpeedLines, 0.45);
          if (!this.jiahaoJetStallHissPlayed) {
            this.jiahaoJetStallHissPlayed = true;
            this.sound.playJetStallBrake();
          }
        } else {
          this.jiahaoJetStallTimer = 0;
        }
      }
    } else if (this.jiahaoJetStallTimer > 0) {
      this.jiahaoJetStallTimer = Math.max(0, this.jiahaoJetStallTimer - dt);
    }
  }

  private resetJiahaoState(): void {
    this.clearJiahaoDragonStepStance();
    this.proneAlpha = 0;
    this.jiahaoMissStreak = 0;
    this.jiahaoFootC4Timer = 0;
    this.jiahaoFootC4MaxTimer = 0.6;
    this.jiahaoFootC4Stage = null;
    this.inFootSelfC4Detonation = false;
    this.clearJiahaoJetFlightState();
    this.jiahaoKineticBoostTimer = 0;
    this.jiahaoStrobeTimer = 0;
    this.jiahaoStrobeCooldown = 0;
    this.jiahaoStrobePulse = 0;
    this.jiahaoStrobeEmitterDist = 24;
    this.jiahaoStrobeHitIds.clear();
    this.jiahaoStrobeWarnCd = 0;
    this.jiahaoAirPeakY = this.playerY;
    this.awmBoltDelayTimer = 0;
    this.awmBoltTimer = 0;
    this.awmBoltCurDuration = this.awmBoltDuration;
    this.awmBoltSoundPlayed = false;
    this.awmBoltShellEjected = false;
    this.stickyC4BeepAccum.clear();
    this.clearJiahaoC4Action();
    this.closeTacticalWheel(false);
    this.jiahaoPrecisionStacks = 0;
    this.jiahaoParryEmpoweredShots = 0;
    this.jiahaoEmoteKind = 'none';
    this.jiahaoEmoteTimer = 0;
    this.jiahaoEmoteSfxMask = 0;
    this.jiahaoEmoteBottleReleased = false;
    this.jiahaoEmoteCamYawOffset = 2.52;
    this.jiahaoEmoteCamPitch = -0.14;
    this.jiahaoEmoteCamDist = 3.35;
    this.unlockedOrbitDragging = false;
    this.unlockedOrbitDragged = false;
    this.thrownIcedTeaBottles = [];
  }

  private setJiahaoCallout(text: string, duration = 2.6): void {
    if (!this.killBroadcastEnabled && !text.startsWith('⚠')) return;
    const def = this.getHunterDef();
    this.comicCallout = {
      hunterId: this.hunterId,
      speaker: def.name,
      text,
      accentHex: def.accentHex,
      life: duration,
      maxLife: duration,
    };
    this.emitHud();
  }

  private getJiahaoMetaRank(field: JiahaoMetaRankField): number {
    if (this.hunterId !== 'jiahao') return 0;
    return this.meta.jiahaoRanks?.[field] ?? 0;
  }

  private getEffectiveJiahaoKineticDuration(): number {
    return (
      this.jiahaoKineticBoostDuration +
      this.getJiahaoMetaRank('jetDrive') * 0.3 +
      (this.jiahaoAwmTier >= 2 ? 0.8 : 0)
    );
  }

  private getEffectiveActionSkillCooldown(): number {
    const def = this.getHunterDef();
    if (def.actionSkillId === 'jiahao-jet') {
      const jetDriveMult = Math.max(0.55, 1 - this.getJiahaoMetaRank('jetDrive') * 0.05);
      return Math.max(2.2, Number((def.actionSkillCooldown * jetDriveMult * this.mods.jhJetCooldownMult).toFixed(2)));
    }
    const metaSkillBonus = 1 + this.meta.ranks.skill * 0.06;
    return Math.max(4, (def.actionSkillCooldown * this.mods.novaCooldownMult) / metaSkillBonus);
  }

  private isActionSkillActiveFor(id: ActionSkillId): boolean {
    return this.actionSkillActive && this.getHunterDef().actionSkillId === id;
  }

  private getArena(): ArenaConfig {
    return getArenaConfig(this.arenaId);
  }

  private getBounds(): ArenaBounds {
    return getArenaBounds(this.getArena());
  }

  private getEffectiveGravity(): number {
    const arenaG = this.getArena().gravityMult ?? 1.0;
    const mayhemG = this.getMayhemDef().gravityMult;
    const pulseG = this.lowGravPulseTimer > 0 ? 0.55 : 1.0;
    return GRAVITY * arenaG * mayhemG * pulseG;
  }

  private pulseBulletTime(dur = 0.24): void {
    if (!this.bulletTimeMode) return;
    this.bulletTimeActionPulse = Math.max(this.bulletTimeActionPulse, dur);
  }

  private getActiveDiscardSkill(): DiscardSkillId | null {
    if (this.gameMode !== 'speedrun' || this.hunterId === 'jiahao') return null;
    if (this.isKnifeActive() || this.weapons.length === 0) return null;
    const w = this.weapons[this.activeSlot];
    return w ? getDiscardSkillForArchetype(w.archetype) : null;
  }

  private getTrainCarIndex(): number {
    if (this.arenaId === 'train-orbital') {
      if (this.playerZ > -6) return 1;
      if (this.playerZ > -33) return 2;
      if (this.playerZ > -60) return 3;
      if (this.playerZ > -87) return 4;
      return 5;
    }
    if (this.playerZ > -7) return 1;
    if (this.playerZ > -31) return 2;
    if (this.playerZ > -55) return 3;
    if (this.playerZ > -79) return 4;
    return 5;
  }

  private getEffectiveGrenadeCooldown(): number {
    if (this.hunterId === 'jiahao') {
      return Math.max(2.5, Number((8.0 * this.mods.jhC4CooldownMult).toFixed(2)));
    }
    const baseCd = GRENADE_MOD_MAP[this.grenadeMod].cooldown;
    const mayhemMult = this.getMayhemDef().grenadeCdMult;
    const metaSkillBonus = 1 + this.meta.ranks.skill * 0.06;
    return Math.max(2.6, (baseCd * mayhemMult * this.mods.novaCooldownMult) / metaSkillBonus);
  }

  private resetTitlePreview(): void {
    this.phase = 'title';
    this.jiahaoAwmTier = 1;
    this.jiahaoAwmXp = 0;
    this.jiahaoAwmOverclocks = 0;
    this.resetJiahaoState();
    setActiveArena(this.arenaId);
    this.spawnCrates();
    this.spawnJumpPads();
    this.spawnGrappleAnchors();
    this.initTerminals();
    this.enemies = [];
    this.loots = [];
    this.backpack = [];
    this.mines = [];
    this.thrownWeapons = [];
    this.grappleAirKillWindow = 0;
    this.grappleBeam = null;
    this.activeGrenades = [];
    this.resetJiahaoState();
    this.singularities = [];
    this.singularityPulledIds.clear();
    this.homingMissiles = [];
    this.meteorStrikes = [];
    this.vaultPortal = null;
    this.nearbyTerminal = null;
    this.comicCallout = null;
    this.lowGravPulseTimer = 0;
    this.lowGravPulseAlpha = 0;
    this.activeBarrier = null;
    this.swordWaves = [];
    this.energyOrbs = [];
    this.bossCrystals = [];
    this.bossLaser = null;
    this.enemyProjectiles = [];
    this.tracers = [];
    this.rings = [];
    this.particles = [];
    this.floatingTexts = [];
    this.targetDamageAccumMap.clear();
    this.damageIndicators = [];
    this.inspectTimer = 0;
    this.inspectKind = 'none';
    this.inspectBanner = null;
    this.inspectChainCount = 0;
    this.knifeDrawTimer = 0;
    this.knifeHolsterGraceTimer = 0;
    this.weaponTwitchTimer = 0;
    this.weaponDrawTimer = 0;
    this.quickSwitchStreak = 0;
    this.quickSwitchStreakTimer = 0;
    this.actionSkillActive = false;
    this.actionSkillRemaining = 0;
    this.timeWarpAlpha = 0;
    this.riftStormAlpha = 0;
    this.ampCrosshairActive = false;
    this.waveContract = null;
    this.waveFfylCount = 0;
    this.eliteQuota = 0;
    this.playerCryoSlowTimer = 0;
    this.resetViewModelRecoil();
    this.impactFrameTimer = 0;
    this.impactVictimId = null;
    this.impactVictimPose = null;
    this.sfxOnomatopoeiaCooldown = 0;
    this.camPunchPitch = 0;
    this.camPunchPitchVel = 0;
    this.xpGems = [];
    this.orbitalBlades = [];
    this.autoDrones = [];
    this.towerLavaY = TOWER_LAVA_START_Y;
    this.camPunchRoll = 0;
    this.camPunchRollVel = 0;
    this.fovKick = 0;
    this.fovKickVel = 0;
    this.camStepOffsetY = 0;
    this.bhopGraceTimer = 0;
    this.killFlashTimer = 0;
    this.hitMarkerTimer = 0;
    this.hitMarkerMaxTimer = 0.14;
    this.hitMarkerKill = false;
    this.hitMarkerCrit = false;
    this.hitMarkerHeadshot = false;
    this.hitMarkerBreak = null;
    this.hitMarkerLayer = null;
    this.vaultCoins = [];
    this.parriedProjectiles = [];
    this.coinCharges = this.coinMaxCharges;
    this.coinRechargeTimer = 0;
    this.parryFlashTimer = 0;
    this.waveMode = 'exterminate';
    this.adrenalineTimer = 0;
    this.vaultBeacon = null;
    this.riftPylons = [];
    this.pylonsTotal = 0;
    this.routeChoices = [];
    this.activeWaveRoute = null;
    this.vaultShrine = null;
    this.mountainStacks = 0;
    this.enchantScrolls = 0;
    this.pendingExtraUpgrades = 0;
    this.hazardPools = [];
    this.microMissiles = [];
    this.enchantShotCounter = 0;
    this.beatClock = 0;
    this.beatStreak = 0;
    this.beatHitFlashTimer = 0;
    this.musicStepIndex = -1;
    this.musicNextStepAudioTime = null;
    this.beatLastRewardedIdx = -1;
    this.clearTriggerFlow();
    this.protectedRewardLootIds.clear();
    this.vampiricProjectileOwner.clear();
    this.syncActiveMusicTrack(false);
    // V10 Title Preview world objects
    const arena = this.getArena();
    this.worldTimeScale = 1.0;
    this.bulletTimeActionPulse = 0;
    this.bulletTimeLookDelta = 0;
    this.bulletTimeWasSlow = false;
    this.bulletTimeUsedThisRun = false;
    this.runElapsedSec = 0;
    this.skyBossSpawned = false;
    this.skyReinforceTimer = 0;
    this.skyLastSafePos = [...arena.playerSpawn];
    this.skyLastSafeYaw = 0;
    this.skyVoidRespawns = 0;
    this.trainActivatedCars.clear();
    this.trainEngineDestroyed = false;
    this.trainEscapeActive = false;
    this.trainEscapeTimer = 0;
    this.trainAlarmTimer = 0;
    this.trainLaserHitCd = 0;
    this.speedrunTimerSec = 0;
    this.speedrunTargetsTotal = arena.speedrunTargets?.length ?? 0;
    this.speedrunSurgeTimer = 0;
    this.discardFlashTimer = 0;
    this.lastDiscardSkill = null;
    this.victorySummary = null;
    this.worldTier = 1;
    this.upgradeTitle = '';
    this.trainVaultUnlocked = false;
    this.trainBossSpawned = false;
    this.trainVaultWaveSpawned = false;
    this.trainEngineLockTextCd = 0;
    this.speedrunRushActive = false;
    this.speedrunRushStageIndex = 0;
    this.speedrunRushElapsedSec = 0;
    this.speedrunRushSplits = [];
    this.speedrunRushBestCache = loadSpeedrunRushRecord();
    this.speedrunCheckpointPos = [...arena.playerSpawn];
    this.speedrunCheckpointYaw = 0;
    this.speedrunCheckpointIndex = 0;
    this.speedrunCheckpointsTotal = (arena.objectiveSpots ?? []).filter((s) => s.kind === 'checkpoint').length;
    this.speedrunRespawns = 0;
    this.speedrunStageStartRushSec = 0;
    this.campaignActive = false;
    this.campaignStageIndex = 0;
    this.campaignElapsedSec = 0;
    this.campaignStageElapsedSec = 0;
    this.campaignSplits = [];
    this.campaignRetries = 0;
    this.campaignBestCache = loadCampaignRecord();
    this.campaignStageEntrySnapshot = null;
    this.campaignPendingAdvance = null;
    this.campaignGateAdvance = null;
    this.campaignVaultedArsenal = null;
    this.campaignTimerFrozen = false;
    this.clearCameraFeedback();
    this.objectiveNodes = (arena.objectiveSpots ?? []).map((spot) => ({
      id: spot.id,
      kind: spot.kind,
      label: spot.label,
      x: spot.pos[0],
      y: spot.pos[1],
      z: spot.pos[2],
      radius: spot.kind === 'finish-gate' ? 2.2 : spot.kind === 'extract-pod' ? 1.8 : 1.3,
      height: 3.5,
      hp: 1450,
      maxHp: 1450,
      flash: 0,
      active: spot.kind !== 'extract-pod',
      completed: false,
      pulse: 0,
      locked: spot.kind === 'train-engine',
    }));
    this.trainLasers = (arena.trainLaserSpots ?? []).map((s) => ({
      ...s,
      active: true,
      beamOn: true,
    }));
    this.emitHud(true);
  }

  public isKnifeActive(): boolean {
    return this.activeSlot === KNIFE_SLOT;
  }

  public isAirborne(): boolean {
    return !this.grounded;
  }

  public setStartArena(arenaId: ArenaId): void {
    const cfg = getArenaConfig(arenaId);
    this.campaignEnabled = false;
    this.campaignActive = false;
    this.gameMode = cfg.mode ?? 'arena';
    if (this.gameMode === 'speedrun') {
      this.speedrunCourseId = arenaId as SpeedrunCourseId;
      this.speedrunBestCache = loadSpeedrunRecords()[this.speedrunCourseId] ?? null;
    } else if (isTrainArenaId(arenaId)) {
      this.trainRouteId = arenaId;
    }
    this.startArenaId = arenaId;
    this.arenaId = arenaId;
    setActiveArena(arenaId);
    if (this.phase === 'title') {
      this.resetTitlePreview();
    } else {
      this.emitHud(true);
    }
  }

  public setTrainRoute(routeId: TrainRouteId): void {
    if (!(routeId in TRAIN_ROUTE_MAP)) return;
    this.campaignEnabled = false;
    this.campaignActive = false;
    this.trainRouteId = routeId;
    this.gameMode = 'train-heist';
    this.startArenaId = routeId;
    this.arenaId = routeId;
    setActiveArena(routeId);
    if (this.phase === 'title') {
      this.resetTitlePreview();
    } else {
      this.emitHud(true);
    }
  }

  public setGameMode(mode: GameModeId): void {
    this.campaignEnabled = false;
    this.campaignActive = false;
    this.gameMode = mode;
    if (mode === 'sky-islands') {
      this.startArenaId = 'sky-islands';
    } else if (mode === 'vertical-tower') {
      this.startArenaId = 'vertical-tower';
      this.towerBestCache = loadTowerBestRecord();
    } else if (mode === 'extraction-delve') {
      this.startArenaId = 'extraction-delve';
      this.stashState = loadVaultStash();
    } else if (mode === 'horde-bonk') {
      this.startArenaId = 'horde-bonk';
      this.hordeBestKills = loadHordeBestKills();
    } else if (mode === 'train-heist') {
      this.startArenaId = this.trainRouteId;
    } else if (mode === 'speedrun') {
      this.startArenaId = this.speedrunCourseId;
      this.speedrunBestCache = loadSpeedrunRecords()[this.speedrunCourseId] ?? null;
    } else if (mode === 'campaign-finale') {
      if (
        this.startArenaId !== 'neon-viaduct' &&
        this.startArenaId !== 'orbital-reactor' &&
        this.startArenaId !== 'vault-throne'
      ) {
        this.startArenaId = 'neon-viaduct';
      }
    } else {
      if (this.startArenaId !== 'plaza' && this.startArenaId !== 'citadel') {
        this.startArenaId = 'plaza';
      }
    }
    this.arenaId = this.startArenaId;
    setActiveArena(this.arenaId);
    if (this.phase === 'title') {
      this.resetTitlePreview();
    } else {
      this.emitHud(true);
    }
  }

  public setSpeedrunCourse(courseId: SpeedrunCourseId): void {
    if (!(courseId in SPEEDRUN_COURSE_MAP)) return;
    this.campaignEnabled = false;
    this.campaignActive = false;
    this.speedrunRushEnabled = false;
    this.speedrunCourseId = courseId;
    this.gameMode = 'speedrun';
    this.startArenaId = courseId;
    this.arenaId = courseId;
    setActiveArena(courseId);
    this.speedrunBestCache = loadSpeedrunRecords()[courseId] ?? null;
    if (this.phase === 'title') {
      this.resetTitlePreview();
    } else {
      this.emitHud(true);
    }
  }

  public setSpeedrunRushEnabled(enabled: boolean): void {
    this.speedrunRushEnabled = Boolean(enabled);
    if (this.speedrunRushEnabled) {
      this.campaignEnabled = false;
      this.campaignActive = false;
      this.gameMode = 'speedrun';
      this.speedrunCourseId = 'speedrun-1';
      this.startArenaId = 'speedrun-1';
      this.arenaId = 'speedrun-1';
      setActiveArena('speedrun-1');
      this.speedrunRushBestCache = loadSpeedrunRushRecord();
      if (this.phase === 'title') {
        this.resetTitlePreview();
        return;
      }
    }
    this.emitHud(true);
  }

  public startSpeedrunRush(): void {
    this.campaignEnabled = false;
    this.campaignActive = false;
    this.gameMode = 'speedrun';
    this.speedrunRushEnabled = true;
    this.speedrunCourseId = 'speedrun-1';
    this.startArenaId = 'speedrun-1';
    this.arenaId = 'speedrun-1';
    this.startNewRun(this.hunterId);
  }

  public setCampaignStartStage(stageIndex: number): void {
    const idx = clamp(Math.floor(stageIndex), 0, CAMPAIGN_STAGES.length - 1);
    this.campaignStartStageIndex = idx;
    this.campaignEnabled = true;
    this.speedrunRushEnabled = false;
    const stage = CAMPAIGN_STAGES[idx];
    this.gameMode = stage.mode;
    this.startArenaId = stage.arenaId;
    this.arenaId = stage.arenaId;
    if (isTrainArenaId(stage.arenaId)) {
      this.trainRouteId = stage.arenaId;
    }
    if (stage.mode === 'speedrun') {
      this.speedrunCourseId = stage.arenaId as SpeedrunCourseId;
    }
    setActiveArena(stage.arenaId);
    this.campaignBestCache = loadCampaignRecord();
    if (this.phase === 'title') {
      this.resetTitlePreview();
      return;
    }
    this.emitHud(true);
  }

  public setCampaignEnabled(enabled: boolean): void {
    this.campaignEnabled = Boolean(enabled);
    if (this.campaignEnabled) {
      this.speedrunRushEnabled = false;
      const stage = CAMPAIGN_STAGES[clamp(this.campaignStartStageIndex, 0, CAMPAIGN_STAGES.length - 1)];
      this.gameMode = stage.mode;
      this.startArenaId = stage.arenaId;
      this.arenaId = stage.arenaId;
      if (isTrainArenaId(stage.arenaId)) {
        this.trainRouteId = stage.arenaId;
      }
      if (stage.mode === 'speedrun') {
        this.speedrunCourseId = stage.arenaId as SpeedrunCourseId;
      }
      setActiveArena(stage.arenaId);
      this.campaignBestCache = loadCampaignRecord();
      if (this.phase === 'title') {
        this.resetTitlePreview();
        return;
      }
    }
    this.emitHud(true);
  }

  public startCampaignRun(hunterId?: HunterId, stageIndex?: number): void {
    const targetIdx = clamp(
      stageIndex !== undefined ? Math.floor(stageIndex) : this.campaignStartStageIndex,
      0,
      CAMPAIGN_STAGES.length - 1
    );
    this.campaignEnabled = true;
    this.speedrunRushEnabled = false;
    const first = CAMPAIGN_STAGES[0];
    this.gameMode = first.mode;
    this.startArenaId = first.arenaId;
    this.arenaId = first.arenaId;
    this.startNewRun(hunterId ?? this.hunterId);
    this.campaignStartedFromStageIndex = targetIdx;

    if (targetIdx > 0) {
      const targetStage = CAMPAIGN_STAGES[targetIdx];
      const gearWave = targetStage.startWave ?? (targetIdx >= 11 ? Math.min(15, targetIdx + 1) : Math.min(10, targetIdx * 2 + 2));
      this.weapons = this.weapons.map((w) => {
        if (w.level >= gearWave) return w;
        const upgraded = upgradeWeaponToWave(w, gearWave).weapon;
        upgraded.ammo = upgraded.magSize;
        return upgraded;
      });
      if (targetIdx >= 3 && this.backpack.length < this.backpackCapacity) {
        const bonusRarity: RarityId = targetIdx >= 12 ? 'pearl' : 'legendary';
        const bonusGun = createWeapon({ wave: gearWave, rarity: bonusRarity, rng: this.rng });
        this.backpack.push(bonusGun);
        this.discoverLegendary(bonusGun.legendaryId);
      }
      if (this.hunterId === 'jiahao' && targetIdx >= 3) {
        this.grantJiahaoAwmXp(Math.min(450, targetIdx * 32), '选关战备淬炼');
      }
      this.enterCampaignStage(
        targetIdx,
        false,
        `🚩 选关空降第 ${targetStage.index}/${CAMPAIGN_STAGES.length} 关 · ${targetStage.shortName}（武器已同步至 W${gearWave}）`
      );
    }
  }

  public retryCurrentCampaignStage(): boolean {
    if (!this.campaignActive || this.phase === 'victory' || this.phase === 'title') return false;
    this.campaignRetries += 1;
    this.enterCampaignStage(this.campaignStageIndex, true);
    return true;
  }

  public canRetryActiveBoss(): boolean {
    if (this.phase === 'title' || this.phase === 'victory') return false;
    if (this.gameMode === 'vertical-tower' && (this.towerBossSpawned || this.towerHighestFloor >= TOWER_FLOORS.length)) {
      return true;
    }
    if (this.gameMode === 'sky-islands' && this.skyBossSpawned) {
      return true;
    }
    if (this.gameMode === 'arena' && this.wave > 0 && this.wave % 5 === 0) {
      return true;
    }
    if (this.gameMode === 'train-heist' && this.trainBossSpawned) {
      return true;
    }
    if (this.gameMode === 'extraction-delve' && this.delveDepth >= DELVE_MAX_DEPTH && !this.delveRoomCleared) {
      return true;
    }
    if (
      this.gameMode === 'horde-bonk' &&
      (this.hordeBossFinalSpawned || this.enemies.some((e) => !e.dead && (e.kind === 'archon' || e.kind === 'tesseract')))
    ) {
      return true;
    }
    return false;
  }

  /**
   * V13.2 Universal Direct Boss Rematch across ALL 6 Boss Modes:
   * Vertical Escape Tower, Sky Islands, Arena (W5/W10/...), Train Heist (Car 5), Extraction Delve (Depth 5), & Horde Bonk (3m/5m).
   * Preserves all earned weapons (refilled), backpack, trigger chips, upgrades, orbital ranks, mods & Jiahao AWM evolution.
   */
  public retryActiveBoss(): boolean {
    if (!this.canRetryActiveBoss()) return false;
    const arena = this.getArena();
    const hordeHadFinalBoss = this.hordeBossFinalSpawned;

    // Clear all transient combat entities, hazards & feedback without wiping earned build/weapons/chips!
    this.enemies = [];
    this.spawnQueue = [];
    this.loots = [];
    this.inspectedLootCache = null;
    this.protectedRewardLootIds.clear();
    this.vampiricProjectileOwner.clear();
    this.mines = [];
    this.thrownWeapons = [];
    this.grappleBeam = null;
    this.activeGrenades = [];
    this.singularities = [];
    this.singularityPulledIds.clear();
    this.homingMissiles = [];
    this.meteorStrikes = [];
    this.activeBarrier = null;
    this.swordWaves = [];
    this.energyOrbs = [];
    this.bossCrystals = [];
    this.bossLaser = null;
    this.bossCrystalsBrokenThisBoss = false;
    this.bossInvulnTextCooldown = 0;
    this.enemyProjectiles = [];
    this.tracers = [];
    this.rings = [];
    this.particles = [];
    this.floatingTexts = [];
    this.targetDamageAccumMap.clear();
    this.damageIndicators = [];
    this.vaultCoins = [];
    this.parriedProjectiles = [];
    this.hazardPools = [];
    this.microMissiles = [];
    this.vaultPortal = null;
    this.awaitingPortalWarp = false;
    this.portalAutoEnterDelay = 0;
    this.campaignGateAdvance = null;
    this.campaignTimerFrozen = false;
    this.comicCallout = null;
    this.archonSecondSalvoTimer = 0;
    this.waveClearDelay = 0;
    this.victorySummary = null;
    this.lastRunRank = null;
    this.anarchyStacks = 0;

    // Refill magazines & reset combat cooldowns while preserving full build/chips/upgrades/Jiahao AWM tier
    for (const w of this.weapons) {
      w.ammo = w.magSize;
    }
    if (this.activeSlot !== KNIFE_SLOT && (this.activeSlot < 0 || this.activeSlot >= this.weapons.length)) {
      this.activeSlot = 0;
    }
    this.hp = this.maxHp;
    this.shield = this.mods.shieldLockedZero ? 0 : this.maxShield;
    this.shieldRegenDelay = 0;
    this.invulnTimer = 1.6;
    this.ffylActive = false;
    this.ffylTimeLeft = 0;
    this.waveFfylCount = 0;
    this.secondWindBuffTimer = 0;
    this.daedalusBuffTimer = 0;
    this.grappleAirKillWindow = 0;
    this.grappleCooldown = 0;
    this.dashCooldown = 0;
    this.dashTimer = 0;
    this.grenadeCooldown = 0;
    this.novaCooldown = 0;
    this.kickCooldown = 0;
    this.kickAnimTimer = 0;
    this.pogoStreak = 0;
    this.actionSkillActive = false;
    this.actionSkillRemaining = 0;
    this.timeWarpAlpha = 0;
    this.riftStormAlpha = 0;
    this.ampCrosshairActive = false;
    this.slashArcFlash = 0;
    this.meleeCooldown = 0;
    this.meleeSwingTimer = 0;
    this.meleeComboStep = 0;
    this.meleeNextComboStep = 0;
    this.meleeComboResetTimer = 0;
    this.coinCharges = this.coinMaxCharges;
    this.coinRechargeTimer = 0;
    this.reloading = false;
    this.reloadTimer = 0;
    this.activeReload = defaultActiveReload();
    this.swapTimer = 0;
    this.pendingSlot = null;
    this.ripperHeat = 0;
    this.orderCharge = 0;
    this.cancelInspect();
    this.resetJiahaoState();
    this.playerVx = 0;
    this.playerVy = 0;
    this.playerVz = 0;
    this.eyeHeight = PLAYER_EYE_STAND;
    this.grounded = true;
    this.doubleJumpAvailable = true;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.isSprinting = false;
    this.isSliding = false;
    this.isCrouching = false;
    this.slideElapsed = 0;
    this.sprintToggleActive = false;
    this.crouchToggleActive = false;
    this.prevCrouchHeld = false;
    this.crouchBufferTimer = 0;
    this.sprintAlpha = 0;
    this.crouchAlpha = 0;
    this.slideJumpBoostTimer = 0;
    this.bhopGraceTimer = 0;
    this.camStepOffsetY = 0;
    this.playerCryoSlowTimer = 0;
    this.keys.clear();
    this.fireHeld = false;
    this.adsHeld = false;
    this.clearTriggerFlow();
    this.clearTouchInputs();
    this.clearCameraFeedback();

    this.phase = 'playing';
    this.spawnCrates();
    this.spawnJumpPads();
    this.spawnGrappleAnchors();

    if (this.gameMode === 'vertical-tower') {
      this.playerX = 0;
      this.playerY = 102.2;
      this.playerZ = 10.0;
      this.yaw = 0;
      this.pitch = 0;
      this.towerHighestFloor = TOWER_FLOORS.length;
      this.towerBossSpawned = true;
      this.towerLavaY = TOWER_LAVA_LOCK_Y;
      this.towerLavaHurtCd = 0;
      if (this.towerAdrenalineEnabled) {
        this.adrenalineTimer = TOWER_ADRENALINE_MAX_SEC;
      }
      this.spawnEnemy('tesseract', [...arena.bossSpawn]);
      this.showBanner('🧊 塔顶重战！构筑与芯片已保留 · 直接再战魔方矩阵 Boss！', '#FF4D8D', 2.4);
    } else if (this.gameMode === 'sky-islands') {
      for (const n of this.objectiveNodes) {
        if (n.kind === 'sky-core') {
          n.completed = true;
          n.hp = 0;
        }
      }
      this.skyBossSpawned = true;
      this.skyReinforceTimer = 999;
      this.playerX = 0;
      this.playerY = 3.6;
      this.playerZ = 11.5;
      this.yaw = 0;
      this.pitch = 0.14;
      this.skyLastSafePos = [0, 3.6, 11.5];
      this.skyLastSafeYaw = 0;
      const boss = this.spawnEnemy('archon', [0, 8.8, 0]);
      const tierBossBoost = 1 + (this.worldTier - 1) * 0.35;
      boss.maxShield = Math.round(boss.maxShield * 1.25 * tierBossBoost);
      boss.shield = boss.maxShield;
      boss.maxArmor = Math.round(boss.maxArmor * 1.25 * tierBossBoost);
      boss.armor = boss.maxArmor;
      boss.maxFlesh = Math.round(boss.maxFlesh * 1.25 * tierBossBoost);
      boss.flesh = boss.maxFlesh;
      this.spawnEnemy('drone', [-10, 10.5, 6], 'aegis');
      this.spawnEnemy('drone', [10, 10.5, -6], 'berserk');
      this.spawnRing(0, 5.0, 0, [1.0, 0.24, 0.22], 18);
      this.showBanner(`🔥 空岛重战！构筑已保留 · 直接再战天穹巨像 T${this.worldTier}！`, '#FF3B30', 2.4);
    } else if (this.gameMode === 'arena') {
      this.playerX = arena.playerSpawn[0];
      this.playerY = arena.playerSpawn[1];
      this.playerZ = arena.playerSpawn[2];
      this.yaw = 0;
      this.pitch = 0;
      this.startWave(this.wave);
      // Spawn the Boss immediately on frame 1 of the rematch instead of waiting for spawnQueue delay
      const bIdx = this.spawnQueue.indexOf(arena.bossKind);
      if (bIdx >= 0) this.spawnQueue.splice(bIdx, 1);
      this.spawnEnemy(arena.bossKind);
      this.showBanner(
        `⚔ W${this.wave} 重战！构筑已保留 · 直接再战${arena.bossKind === 'archon' ? '猩红执政官' : '时间守护者'}！`,
        arena.bossKind === 'archon' ? '#FF3B30' : '#FFB900',
        2.4
      );
    } else if (this.gameMode === 'train-heist') {
      const c5Deck = arena.boxes.find((b) => b.walkableTop && b.id.endsWith('-c5-deck'));
      this.playerX = 0;
      this.playerY = (c5Deck?.maxY ?? 1.0) + 0.15;
      this.playerZ = (c5Deck?.maxZ ?? -80.0) - 3.0;
      this.yaw = 0;
      this.pitch = this.arenaId === 'train-orbital' ? 0.14 : 0;
      this.trainVaultUnlocked = true;
      this.trainBossSpawned = true;
      this.trainEngineDestroyed = false;
      this.trainEscapeActive = false;
      this.trainEscapeTimer = 0;
      for (const n of this.objectiveNodes) {
        if (n.kind === 'train-engine') {
          n.active = true;
          n.locked = false;
          n.completed = false;
          n.hp = n.maxHp;
        }
      }
      this.trainActivatedCars.delete(5);
      this.spawnTrainCarSquad(5);
      this.showBanner(`🚂 5 车重战！构筑已保留 · 直接再战车头 Boss T${this.worldTier}！`, '#FFB900', 2.4);
    } else if (this.gameMode === 'extraction-delve') {
      this.initExtractionDelveDepth(DELVE_MAX_DEPTH);
      this.showBanner('🔐 深潜第 5 层重战！构筑与芯片已保留 · 直接再战魔方矩阵 Boss！', '#FF4D6D', 2.4);
    } else if (this.gameMode === 'horde-bonk') {
      this.playerX = 0;
      this.playerY = 0.6;
      this.playerZ = 12.0;
      this.yaw = 0;
      this.pitch = 0;
      this.xpGems = [];
      this.hordeSpawnTimer = 2.0;
      if (hordeHadFinalBoss) {
        this.hordeTimeLeft = 0;
        this.hordeBossFinalSpawned = true;
        this.spawnEnemy('tesseract', [...arena.bossSpawn]);
        this.showBanner('🧊 割草终战重开！轨道副武器全保留 · 直接再战魔方矩阵！', '#D875FF', 2.4);
      } else {
        this.hordeTimeLeft = Math.min(this.hordeTimeLeft, HORDE_DURATION_SEC - 180);
        this.hordeBoss3MinSpawned = true;
        this.spawnEnemy('archon', [...arena.bossSpawn]);
        this.showBanner('🔥 割草节点重开！轨道副武器全保留 · 直接再战猩红执政官！', '#FF3B30', 2.4);
      }
    }

    this.syncActiveMusicTrack(true);
    this.sound.playPortalWarp();
    this.spawnRing(this.playerX, this.playerY + 0.4, this.playerZ, [0.0, 0.9, 1.0], 6.0);
    this.requestPointerLock();
    this.emitHud(true);
    return true;
  }

  private triggerStageIntroBriefing(): void {
    // Never overwrite a freshly triggered Boss intro card from the same frame (e.g. Delve Depth 5)
    if (this.introCard && this.introCard.kind === 'boss' && this.introCard.timeLeft > this.introCard.duration - 0.2) {
      return;
    }
    const arena = this.getArena();
    const campStage = this.campaignActive ? CAMPAIGN_STAGES[this.campaignStageIndex] : null;
    const kicker = campStage
      ? `战役 ${campStage.index}/${CAMPAIGN_STAGES.length} · 关卡简报`
      : 'STAGE BRIEFING // 关卡简报';
    let title = arena.name;
    let summary = arena.subtitle;
    let tips = '善用滑铲跳、飞索与爆头压制敌群。';
    let accentHex = '#00E5FF';

    if (this.gameMode === 'arena') {
      if (this.arenaId === 'citadel') {
        title = '第二幕 · 轨道红堡';
        summary = '360° 环形二层要塞配周期低重力脉冲，高台狙击手与裂隙术士交错施压。';
        tips = '抢占环形高地清波发育，第 10 波迎战猩红执政官。';
        accentHex = '#FF4D6D';
      } else {
        title = '第一幕 · 凯罗斯秘藏广场';
        summary = '经典四方对称竞技场，东西双高台、跳板与中枢高台提供立体拉扯空间。';
        tips = '连杀叠高风格评级拿强力构筑，第 5 波决战时间守护者。';
        accentHex = '#00E5FF';
      }
    } else if (this.gameMode === 'sky-islands') {
      title = `浮空群岛 · 天穹游猎 T${this.worldTier}`;
      summary = '9 座悬空浮岛围合中央圣坛，岛间藏有秘藏祭坛、宝藏怪与 5 枚据点核心。';
      tips = '用 [V] 飞索与跳板飞跃浮岛击破 5 核召唤天穹巨像（Boss 战阵亡可直接重战）。';
      accentHex = '#00D2FF';
    } else if (this.gameMode === 'train-heist') {
      if (this.arenaId === 'train-orbital') {
        title = `轨道磁浮特快 · 线路 T${this.worldTier}`;
        summary = '高空磁浮装甲列车共 5 节车厢，4 车设双裂隙尖塔防线并由轨道执政官坐镇车头。';
        tips = '逐节突破激光闸门、击毁车头引擎后 35 秒内全速撤离。';
        accentHex = '#B66CFF';
      } else if (this.arenaId === 'train-foundry') {
        title = `熔炉重工专列 · 线路 T${this.worldTier}`;
        summary = '重装甲双核心工业货列，狭窄车厢火力密集且车头布防重型典狱长。';
        tips = '巧用掩体与飞踢破阵，摧毁双引擎并完成 35 秒逃生冲刺。';
        accentHex = '#FF6A2A';
      } else {
        title = `荒漠劫案特快 · 线路 T${this.worldTier}`;
        summary = '高速疾驰的 5 节凯罗斯武装专列，3 车藏有强化保险库、5 车锁定机车引擎。';
        tips = '激活 3 车信标拿强化后冲向车头击溃典狱长，毁引擎后 35 秒逃离。';
        accentHex = '#FFB900';
      }
    } else if (this.gameMode === 'vertical-tower') {
      title = '垂直逃生塔 · 深渊熔炉竖井';
      summary = '102m 顺时针螺旋攀升竖井，脚下熔岩持续上涨，击杀敌人或登层续满 10s 多巴胺。';
      tips = '顺着青色跳板箭头一路盘旋冲顶，102m 决战魔方矩阵（Boss 战阵亡可直接重战）。';
      accentHex = '#FF6A2A';
    } else if (this.gameMode === 'extraction-delve') {
      const dCfg = getDelveDepthConfig(this.delveDepth);
      title = dCfg.title;
      summary = `5 层高危搜打撤金库（第 ${dCfg.depth}/${DELVE_MAX_DEPTH} 层），层数越深红字与芯片爆率越高。`;
      tips = dCfg.hasBoss
        ? '终层坐镇魔方矩阵 Boss！清场后前往西侧绿舱 15s 安全撤离带走全套神装。'
        : '清场后二选一：西侧【绿舱】15s 安全撤离入保险库，或东侧【红门】深潜搏双倍爆率。';
      accentHex = dCfg.hasBoss ? '#FF4D6D' : '#35F2A1';
    } else if (this.gameMode === 'horde-bonk') {
      title = '3D 割草潮汐 · 5 分钟核弹狂潮';
      summary = '开阔滑铲竞技碗内潮水敌群不断涌来，击杀掉落磁吸经验晶块极速升级。';
      tips = '优先拉满 4 大自动轨道副武器，第 3 分钟迎击执政官、第 5 分钟收割魔方矩阵。';
      accentHex = '#D875FF';
    } else if (this.gameMode === 'campaign-finale') {
      if (this.arenaId === 'neon-viaduct') {
        title = '终章 I · 霓虹断桥·裂隙突围';
        summary = '三层悬浮赛博断桥，横跨脉冲激光闸与 4 座裂隙供能晶塔，北端驻守断桥守门领主。';
        tips = '滑铲穿越激光闸、优先拆毁 4 座裂隙晶塔并清光断桥守卫，北端高台即开启第 14 关大门！';
        accentHex = '#D875FF';
      } else if (this.arenaId === 'orbital-reactor') {
        title = '终章 II · 轨道星核·反应堆强攻';
        summary = '0.68× 低重力环轨反应堆室，外环四座星核堆维持护盾场，破 2 核获构筑强化、4 核全破唤醒守卫 Boss。';
        tips = '利用跳板与抓钩在低重力外环高速穿梭破核，击坠星核执政官后在中央星核台步入最终关大门！';
        accentHex = '#00E5FF';
      } else {
        title = '终章 III · 秘藏终极王座';
        summary = '凯罗斯黑曜石黄金王座殿堂，全新原创最终 Boss「裂隙死神·零号收割者」镇守中央王座。';
        tips = '入口庭院可先用老虎机与锻造台拉满战力；死神的月牙剑气波可用近战刀弹反，冲刺可挣脱黑洞奇点！';
        accentHex = '#FF2D6F';
      }
    } else if (this.gameMode === 'speedrun') {
      const courseMeta = SPEEDRUN_COURSE_MAP[this.speedrunCourseId];
      const targetsCount = arena.speedrunTargets?.length ?? 0;
      title = this.speedrunRushActive
        ? `连闯 RUSH ${this.speedrunRushStageIndex + 1}/${SPEEDRUN_COURSES.length} · ${courseMeta.name}`
        : `速通挑战 · ${courseMeta.name}`;
      summary = `全速肃清赛道内 ${targetsCount} 名目标后冲穿金色终点门（ACE 标线 ${arena.speedrunPar?.aceSec ?? 18}s）。`;
      tips = '善用跳板、滑铲跳、钩索与 [G] 弃枪爆发衔接捷径，全程不掉速。';
      accentHex = courseMeta.accentHex;
    }

    const duration = 4.6;
    this.introCard = {
      kind: 'stage',
      kicker,
      title,
      summary,
      tips,
      accentHex,
      timeLeft: duration,
      duration,
    };
  }

  private triggerBossIntroBriefing(kind: 'boss' | 'archon' | 'tesseract' | 'reaper'): void {
    const duration = 5.4;
    if (kind === 'reaper') {
      this.introCard = {
        kind: 'boss',
        kicker: 'FINAL BOSS // 终极王座死神',
        title: '裂隙死神 · 零号收割者 // ZERO REAPER',
        summary: '暗紫绯红高速镰刀刺客机神：擅长残影闪现突袭斩、三连月牙剑气波、黑洞奇点拉扯与半血双幻影分身。',
        tips: '打法：迎面月牙剑气波可用近战刀直接弹反暴击；被奇点拉扯时立即冲刺/钩索挣脱，半血后盯紧本体！',
        accentHex: '#FF2D6F',
        timeLeft: duration,
        duration,
      };
    } else if (kind === 'tesseract') {
      const locTag =
        this.gameMode === 'vertical-tower'
          ? '塔顶 102m 终极领主'
          : this.gameMode === 'extraction-delve'
            ? '深潜终层金库守卫'
            : this.gameMode === 'horde-bonk'
              ? '5 分钟收割终极领主'
              : '模块化立体领主';
      this.introCard = {
        kind: 'boss',
        kicker: `BOSS WARNING // ${locTag}`,
        title: '魔方矩阵 // MATRIX TESSERACT',
        summary: '由 8 块可破坏外甲方块环绕供能的立体核心，涵盖青色护盾块、紫色炮塔块与橙色雷击块。',
        tips: '打法：先打爆青色护盾块解除 75% 核心减伤，8/8 全碎后裸核暴走承受 2.5× 巨额伤害！',
        accentHex: '#B388FF',
        timeLeft: duration,
        duration,
      };
    } else if (kind === 'archon') {
      const locTag =
        this.gameMode === 'sky-islands'
          ? `空岛天穹巨像 T${this.worldTier}`
          : this.gameMode === 'train-heist'
            ? '列车车头空中统领'
            : '高空悬浮统领';
      this.introCard = {
        kind: 'boss',
        kicker: `BOSS WARNING // ${locTag}`,
        title: '猩红执政官 // CRIMSON ARCHON',
        summary: '高速悬浮机动领主，擅长齐射追踪飞弹、定点猩红陨石轰炸与二阶段无敌水晶护盾。',
        tips: '打法：优先点射空中拦截飞弹并移出红色落点圈，护盾无敌时击碎高空悬浮水晶破防！',
        accentHex: '#FF3B30',
        timeLeft: duration,
        duration,
      };
    } else {
      const locTag = this.gameMode === 'train-heist' ? '列车 5 车重装典狱长' : '凯罗斯重甲主宰';
      this.introCard = {
        kind: 'boss',
        kicker: `BOSS WARNING // ${locTag}`,
        title: '时间守护者 // TIMEKEEPER',
        summary: '重装三层血条统帅，可释放五向扇面能量弹幕、12 球环状新星与扫射激光束。',
        tips: '打法：电破蓝盾 / 酸融黄甲 / 火烧红血并瞄准王冠爆头，二阶段无敌时打爆高空水晶！',
        accentHex: '#FFB900',
        timeLeft: duration,
        duration,
      };
    }
  }

  private captureCampaignStageSnapshot(): void {
    this.campaignStageEntrySnapshot = {
      weapons: this.weapons.map((w) => ({ ...w })),
      backpack: this.backpack.map((w) => ({ ...w })),
      activeSlot: this.activeSlot,
      lastGunSlot: this.lastGunSlot,
      mods: { ...this.mods },
      appliedUpgrades: [...this.appliedUpgrades],
      maxHp: this.maxHp,
      maxShield: this.maxShield,
      moveSpeed: this.moveSpeed,
      dashMaxCooldown: this.dashMaxCooldown,
      novaMaxCooldown: this.novaMaxCooldown,
      enchantScrolls: this.enchantScrolls,
      score: this.score,
      kills: this.kills,
      headshots: this.headshots,
      legendariesFound: this.legendariesFound,
      maxStyleRankRun: this.maxStyleRankRun,
      jiahaoAwmTier: this.jiahaoAwmTier,
      jiahaoAwmXp: this.jiahaoAwmXp,
      jiahaoAwmOverclocks: this.jiahaoAwmOverclocks,
    };
  }

  private restoreCampaignStageSnapshot(restoreWeapons: boolean): void {
    const snap = this.campaignStageEntrySnapshot;
    if (!snap) return;
    this.mods = { ...snap.mods };
    this.appliedUpgrades = [...snap.appliedUpgrades];
    this.maxHp = snap.maxHp;
    this.maxShield = snap.mods.shieldLockedZero ? 0 : snap.maxShield;
    this.moveSpeed = snap.moveSpeed;
    this.dashMaxCooldown = snap.dashMaxCooldown;
    this.novaMaxCooldown = snap.novaMaxCooldown;
    this.enchantScrolls = snap.enchantScrolls;
    this.score = snap.score;
    this.kills = snap.kills;
    this.headshots = snap.headshots;
    this.legendariesFound = snap.legendariesFound;
    this.maxStyleRankRun = snap.maxStyleRankRun;
    this.jiahaoAwmTier = snap.jiahaoAwmTier;
    this.jiahaoAwmXp = snap.jiahaoAwmXp;
    this.jiahaoAwmOverclocks = snap.jiahaoAwmOverclocks;
    this.jiahaoPrecisionStacks = 0;
    this.jiahaoParryEmpoweredShots = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.styleScore = 0;
    this.styleRank = 'D';
    this.styleEvents = [];
    this.styleRankPop = 0;
    if (restoreWeapons) {
      this.weapons = snap.weapons.map((w) => ({ ...w, ammo: w.magSize }));
      this.backpack = snap.backpack.map((w) => ({ ...w }));
      this.activeSlot =
        snap.activeSlot === KNIFE_SLOT || (snap.activeSlot >= 0 && snap.activeSlot < this.weapons.length)
          ? snap.activeSlot
          : 0;
      this.lastGunSlot =
        snap.lastGunSlot >= 0 && snap.lastGunSlot < this.weapons.length ? snap.lastGunSlot : 0;
    } else {
      this.backpack = [];
    }
  }

  private enterCampaignStage(stageIndex: number, isRetry: boolean, prevClearToast?: string): void {
    const stage = CAMPAIGN_STAGES[clamp(stageIndex, 0, CAMPAIGN_STAGES.length - 1)];
    if (!stage) return;

    this.campaignPendingAdvance = null;
    this.campaignGateAdvance = null;
    this.campaignTimerFrozen = false;
    this.campaignStageIndex = stageIndex;
    // Keep campaignStageElapsedSec cumulative across retries so all 11 splits sum accurately to campaignElapsedSec
    if (!isRetry) {
      this.campaignStageElapsedSec = 0;
    }
    this.gameMode = stage.mode;
    this.worldTier = stage.worldTier;
    this.arenaId = stage.arenaId;
    this.startArenaId = stage.arenaId;
    if (isTrainArenaId(stage.arenaId)) {
      this.trainRouteId = stage.arenaId;
    }
    if (stage.mode === 'speedrun') {
      this.speedrunCourseId = stage.arenaId as SpeedrunCourseId;
    }
    setActiveArena(stage.arenaId);
    const arena = this.getArena();

    this.playerX = arena.playerSpawn[0];
    this.playerY = arena.playerSpawn[1];
    this.playerZ = arena.playerSpawn[2];
    this.skyLastSafePos = [...arena.playerSpawn];
    this.skyLastSafeYaw = 0;
    this.playerVx = 0;
    this.playerVy = 0;
    this.playerVz = 0;
    this.yaw = 0;
    this.pitch = 0;
    this.eyeHeight = PLAYER_EYE_STAND;
    this.grounded = true;
    this.doubleJumpAvailable = true;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.isSprinting = false;
    this.isSliding = false;
    this.isCrouching = false;
    this.slideElapsed = 0;
    this.sprintToggleActive = false;
    this.crouchToggleActive = false;
    this.prevCrouchHeld = false;
    this.crouchBufferTimer = 0;
    this.sprintAlpha = 0;
    this.crouchAlpha = 0;
    this.slideJumpBoostTimer = 0;
    this.bhopGraceTimer = 0;
    this.camStepOffsetY = 0;
    this.playerCryoSlowTimer = 0;

    // Clear all transient battlefield entities & feedback so stage swaps remain 100% leak-free
    this.enemies = [];
    this.spawnQueue = [];
    this.loots = [];
    this.inspectedLootCache = null;
    this.protectedRewardLootIds.clear();
    this.vampiricProjectileOwner.clear();
    this.mines = [];
    this.thrownWeapons = [];
    this.grappleBeam = null;
    this.activeGrenades = [];
    this.resetJiahaoState();
    this.singularities = [];
    this.singularityPulledIds.clear();
    this.homingMissiles = [];
    this.meteorStrikes = [];
    this.activeBarrier = null;
    this.swordWaves = [];
    this.energyOrbs = [];
    this.bossCrystals = [];
    this.bossLaser = null;
    this.bossCrystalsBrokenThisBoss = false;
    if (!isRetry) {
      this.bossRetrySettlementLocked = false;
    }
    this.introCard = null;
    this.enemyProjectiles = [];
    this.tracers = [];
    this.rings = [];
    this.particles = [];
    this.floatingTexts = [];
    this.targetDamageAccumMap.clear();
    this.damageIndicators = [];
    this.vaultCoins = [];
    this.parriedProjectiles = [];
    this.hazardPools = [];
    this.microMissiles = [];
    this.vaultPortal = null;
    this.awaitingPortalWarp = false;
    this.portalAutoEnterDelay = 0;
    this.nearbyTerminal = null;
    this.comicCallout = null;
    this.lowGravPulseTimer = 0;
    this.lowGravPulseCooldown = 14;
    this.lowGravPulseAlpha = 0;
    this.archonSecondSalvoTimer = 0;
    this.objectiveNodes = [];
    this.trainLasers = [];
    this.skyBossSpawned = false;
    this.skyReinforceTimer = 0;
    this.skyLastSafePos = [...arena.playerSpawn];
    this.skyLastSafeYaw = 0;
    this.skyVoidRespawns = 0;
    this.trainActivatedCars.clear();
    this.trainEngineDestroyed = false;
    this.trainEscapeActive = false;
    this.trainEscapeTimer = 0;
    this.trainAlarmTimer = 0;
    this.trainLaserHitCd = 0;
    this.trainVaultUnlocked = false;
    this.trainBossSpawned = false;
    this.trainVaultWaveSpawned = false;
    this.trainEngineLockTextCd = 0;
    this.trainEscapeMeteorTimer = 999;
    this.riftPylons = [];
    this.pylonsTotal = 0;
    this.vaultBeacon = null;
    this.vaultShrine = null;
    this.routeChoices = [];
    this.activeWaveRoute = null;
    this.mountainStacks = 0;
    this.pendingExtraUpgrades = 0;
    this.adrenalineTimer = 0;
    this.waveClearDelay = 0;
    this.upgradeTitle = '';
    this.victorySummary = null;
    this.runElapsedSec = 0;
    this.slotMachine.usesThisWave = 0;

    // Arsenal continuity across combat stages (1..6 & 12..15) + automatic vault/restore across speedrun stages (7..11)!
    let restoredVaultNote = '';
    if (isRetry) {
      this.restoreCampaignStageSnapshot(stage.mode !== 'speedrun');
      this.anarchyStacks = 0;
    } else if (stage.mode === 'speedrun') {
      if (!this.campaignVaultedArsenal && this.weapons.length > 0) {
        this.campaignVaultedArsenal = {
          weapons: this.weapons.map((w) => ({ ...w })),
          backpack: this.backpack.map((w) => ({ ...w })),
          activeSlot: this.activeSlot,
          lastGunSlot: this.lastGunSlot,
        };
      }
      this.backpack = [];
      this.anarchyStacks = 0;
    } else {
      if (this.campaignVaultedArsenal) {
        this.weapons = this.campaignVaultedArsenal.weapons.map((w) => ({ ...w, ammo: w.magSize }));
        this.backpack = this.campaignVaultedArsenal.backpack.map((w) => ({ ...w }));
        this.activeSlot = this.campaignVaultedArsenal.activeSlot;
        this.lastGunSlot = this.campaignVaultedArsenal.lastGunSlot;
        this.campaignVaultedArsenal = null;
        restoredVaultNote = ' · 全套战斗神装已归还!';
      }
      for (const w of this.weapons) {
        w.ammo = w.magSize;
      }
      if (this.activeSlot !== KNIFE_SLOT && (this.activeSlot < 0 || this.activeSlot >= this.weapons.length)) {
        this.activeSlot = 0;
      }
      this.captureCampaignStageSnapshot();
    }

    this.hp = this.maxHp;
    this.shield = this.mods.shieldLockedZero ? 0 : this.maxShield;
    this.shieldRegenDelay = 0;
    this.invulnTimer = 1.25;
    this.ffylActive = false;
    this.ffylTimeLeft = 0;
    this.waveFfylCount = 0;
    this.secondWindBuffTimer = 0;
    this.daedalusBuffTimer = 0;
    this.grappleAirKillWindow = 0;
    this.grappleCooldown = 0;
    this.dashCooldown = 0;
    this.dashTimer = 0;
    this.grenadeCooldown = 0;
    this.novaCooldown = 0;
    this.actionSkillActive = false;
    this.actionSkillRemaining = 0;
    this.timeWarpAlpha = 0;
    this.riftStormAlpha = 0;
    this.ampCrosshairActive = false;
    this.slashArcFlash = 0;
    this.slashArcHeavy = false;
    this.meleeCooldown = 0;
    this.meleeSwingTimer = 0;
    this.meleeSwingHeavy = false;
    this.meleeComboStep = 0;
    this.meleeNextComboStep = 0;
    this.meleeComboResetTimer = 0;
    this.knifeDrawVariant = 0;
    this.knifeDrawStyle = 'toss';
    this.knifeDrawLockPunched = true;
    this.meleeHoldArmed = true;
    this.elementSwitchTimer = 0;
    this.resetJiahaoState();
    this.coinCharges = this.coinMaxCharges;
    this.coinRechargeTimer = 0;
    this.reloading = false;
    this.reloadTimer = 0;
    this.activeReload = defaultActiveReload();
    this.swapTimer = 0;
    this.pendingSlot = null;
    this.ripperHeat = 0;
    this.orderCharge = 0;
    this.knifeDrawTimer = 0;
    this.knifeHolsterGraceTimer = 0;
    this.weaponTwitchTimer = 0;
    this.weaponDrawTimer = 0;
    this.quickSwitchStreak = 0;
    this.quickSwitchStreakTimer = 0;
    this.cancelInspect();
    this.hitMarkerTimer = 0;
    this.hitMarkerKill = false;
    this.hitMarkerCrit = false;
    this.hitMarkerHeadshot = false;
    this.hitMarkerBreak = null;
    this.hitMarkerLayer = null;
    this.reactionFlashTimer = 0;
    this.parryFlashTimer = 0;
    this.discardFlashTimer = 0;
    this.lastDiscardSkill = null;
    this.speedrunSurgeTimer = 0;
    this.keys.clear();
    this.clearTouchInputs();
    this.clearCameraFeedback();

    this.phase = 'playing';
    this.initTerminals();
    if (stage.mode === 'speedrun') {
      this.initSpeedrunStageEntities(true);
      if (!isRetry) {
        this.captureCampaignStageSnapshot();
      }
    } else {
      this.spawnCrates();
      this.spawnJumpPads();
      this.spawnGrappleAnchors();
      if (stage.mode === 'arena') {
        this.startWave(stage.startWave ?? 1);
      } else {
        this.initWorldModeRun();
      }
    }
    this.syncActiveMusicTrack(true);
    this.triggerStageIntroBriefing();

    this.sound.playPortalWarp();
    this.spawnRing(this.playerX, this.playerY + 0.4, this.playerZ, [1.0, 0.78, 0.1], 6.5);
    if (prevClearToast) {
      this.showBanner(`${prevClearToast}${restoredVaultNote}`, stage.accentHex, 2.8);
    } else if (isRetry) {
      this.showBanner(
        `🚩 重试第 ${stage.index}/${CAMPAIGN_STAGES.length} 关 · ${stage.shortName}（装备与进度已保留）`,
        stage.accentHex,
        2.0
      );
    }
    this.requestPointerLock();
    this.emitHud(true);
  }

  private advanceCampaignStage(opts: {
    shardsBonus: number;
    autoUpgradeGearToWave?: number;
    stashBonusRarity?: RarityId;
  }): boolean {
    if (!this.campaignActive) return false;
    const curStage = CAMPAIGN_STAGES[this.campaignStageIndex];
    if (!curStage) return false;

    const splitSec = Number(Math.max(0.01, this.campaignStageElapsedSec).toFixed(2));
    this.campaignSplits.push({
      stageIndex: curStage.index,
      arenaId: curStage.arenaId,
      shortName: curStage.shortName,
      elapsedSec: splitSec,
    });

    if (opts.shardsBonus > 0) {
      this.grantVaultShards(opts.shardsBonus);
    }

    if (opts.autoUpgradeGearToWave && curStage.mode !== 'speedrun') {
      const targetWave = opts.autoUpgradeGearToWave;
      this.weapons = this.weapons.map((w) => {
        if (w.level >= targetWave) return w;
        const upgraded = upgradeWeaponToWave(w, targetWave).weapon;
        upgraded.ammo = upgraded.magSize;
        return upgraded;
      });
    }

    if (opts.stashBonusRarity && curStage.mode !== 'speedrun' && this.backpack.length < this.backpackCapacity) {
      const highestGearLvl = this.weapons.reduce((acc, w) => Math.max(acc, w.level), 1);
      const rewardWave = Math.max(this.wave + 1, opts.autoUpgradeGearToWave ?? 1, highestGearLvl);
      const bonusGun = createWeapon({ wave: rewardWave, rarity: opts.stashBonusRarity, rng: this.rng });
      this.backpack.push(bonusGun);
      this.discoverLegendary(bonusGun.legendaryId);
    }

    if (this.campaignStageIndex < CAMPAIGN_STAGES.length - 1) {
      const nextIdx = this.campaignStageIndex + 1;
      const nextStage = CAMPAIGN_STAGES[nextIdx];
      const toast = `🏆 ${curStage.index}/${CAMPAIGN_STAGES.length} ${curStage.shortName}通关 (${splitSec.toFixed(1)}s) → 进入 ${nextStage.index}/${CAMPAIGN_STAGES.length} ${nextStage.shortName}`;
      this.enterCampaignStage(nextIdx, false, toast);
      return true;
    }

    // All 15 stages cleared -> GRAND CAMPAIGN VICTORY!
    const totalSec = this.campaignElapsedSec;
    const medal = computeCampaignMedal(totalSec);
    const isFullRun = this.campaignStartedFromStageIndex === 0;
    const saved = isFullRun
      ? saveCampaignRecord(
          totalSec,
          medal,
          this.bulletTimeUsedThisRun,
          this.campaignSplits.map((s) => s.elapsedSec)
        )
      : { isNewBest: false, prevBestSec: this.campaignBestCache?.bestTimeSec ?? null, record: this.campaignBestCache };
    if (saved.record) {
      this.campaignBestCache = saved.record;
    }
    const grandShards =
      medal === 'DEV' ? 75 : medal === 'ACE' ? 60 : medal === 'S' ? 45 : medal === 'A' ? 32 : 24;
    const retryNote =
      this.campaignRetries === 0 && this.speedrunRespawns === 0
        ? ' · ✨ 零失误一命全通!'
        : ` · 🚩 重试 ×${this.campaignRetries}${this.speedrunRespawns > 0 ? ` / 跑酷复活 ×${this.speedrunRespawns}` : ''}`;
    this.triggerVictory({
      title: `🏆 凯罗斯完整战役 (${CAMPAIGN_STAGES.length}/${CAMPAIGN_STAGES.length}) 全通关！`,
      subtitle: `横跨 6 大世界 ${CAMPAIGN_STAGES.length} 关斩杀零号收割者 · 总耗时 ${formatDurationClock(totalSec, true)} · 评级 ${medal} 牌${retryNote}${saved.isNewBest ? ' · ★ 刷新全战役纪录!' : ''}`,
      elapsedSec: totalSec,
      shardsBonus: grandShards,
      medal,
      isNewBest: saved.isNewBest,
      prevBestSec: saved.prevBestSec,
      isCampaign: true,
      campaignSplits: this.campaignSplits.map((s) => ({ ...s })),
      campaignRetries: this.campaignRetries,
      speedrunRespawns: this.speedrunRespawns,
    });
    return true;
  }

  private openCampaignNextGate(
    opts: {
      shardsBonus: number;
      autoUpgradeGearToWave?: number;
      stashBonusRarity?: RarityId;
    },
    cfg: {
      freezeTimer: boolean;
      autoEnterDelay: number;
      radius?: number;
      bannerText?: string;
    }
  ): boolean {
    if (!this.campaignActive) return false;
    const nextIdx = this.campaignStageIndex + 1;
    const nextStage = CAMPAIGN_STAGES[nextIdx];
    const isFinalVictoryGate = !nextStage;
    const arena = this.getArena();
    const portalSpot = arena.portalSpot;
    const hex = isFinalVictoryGate ? '#FFD700' : nextStage.accentHex || '#00D2FF';
    const cleanHex = hex.replace('#', '');
    const r = parseInt(cleanHex.slice(0, 2), 16) / 255;
    const g = parseInt(cleanHex.slice(2, 4), 16) / 255;
    const b = parseInt(cleanHex.slice(4, 6), 16) / 255;
    const accentRgb: [number, number, number] = isFinalVictoryGate
      ? [1.0, 0.84, 0.14]
      : Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)
        ? [r, g, b]
        : [0.0, 0.88, 1.0];

    this.campaignGateAdvance = { ...opts };
    this.awaitingPortalWarp = true;
    this.portalAutoEnterDelay = cfg.autoEnterDelay;
    this.routeChoices = [];
    if (cfg.freezeTimer) {
      this.campaignTimerFrozen = true;
      this.enemies = [];
      this.spawnQueue = [];
      this.enemyProjectiles = [];
      this.vampiricProjectileOwner.clear();
      this.bossCrystals = [];
      this.bossLaser = null;
      this.homingMissiles = [];
      this.meteorStrikes = [];
      this.hazardPools = [];
      this.singularities = this.singularities.filter((sg) => !sg.hostile);
      if (this.ffylActive) {
        this.ffylActive = false;
        this.ffylTimeLeft = 0;
        this.hp = Math.min(this.maxHp, Math.max(Math.round(this.maxHp * 0.45), this.hp));
        this.shield = this.mods.shieldLockedZero ? 0 : this.maxShield;
      }
    }
    this.vaultPortal = {
      active: true,
      x: portalSpot[0],
      y: portalSpot[1],
      z: portalSpot[2],
      radius: cfg.radius ?? (isFinalVictoryGate ? 2.8 : 2.6),
      targetArena: isFinalVictoryGate ? arena.id : nextStage.arenaId,
      pulse: 0,
      title: isFinalVictoryGate
        ? `👑 凯罗斯终极凯旋金门 (${CAMPAIGN_STAGES.length}/${CAMPAIGN_STAGES.length})`
        : `第 ${nextStage.index} 关传送门 · ${nextStage.shortName}`,
      subtitle: isFinalVictoryGate
        ? `零号收割者已伏诛 · 计时已冻结 · 走入终极凯旋金门或按交互键完成 ${CAMPAIGN_STAGES.length} 关完整战役大结局！`
        : cfg.freezeTimer
          ? `计时已冻结 · 可先捡掉落/整备，走入大门或按交互键进入【${nextStage.name}】`
          : `冲入 Car 1 传送大门或按交互键进入【${nextStage.name}】`,
      shortLabel: isFinalVictoryGate ? '终极凯旋金门' : `第${nextStage.index}关大门`,
      accentHex: hex,
      accentRgb,
      isFinalVictoryGate,
    };
    this.spawnRing(portalSpot[0], portalSpot[1] + 0.4, portalSpot[2], accentRgb, isFinalVictoryGate ? 10.5 : 7.5);
    this.triggerComicCallout('portal');
    if (cfg.bannerText) {
      this.showBanner(cfg.bannerText, hex, 3.4);
    }
    this.emitHud(true);
    return true;
  }

  public setBulletTimeMode(enabled: boolean): void {
    this.bulletTimeMode = Boolean(enabled);
    saveBulletTimePref(this.bulletTimeMode);
    if (this.bulletTimeMode && this.phase === 'playing') {
      this.bulletTimeUsedThisRun = true;
    }
    if (!this.bulletTimeMode) {
      this.worldTimeScale = 1.0;
      this.bulletTimeWasSlow = false;
      this.bulletTimeActionPulse = 0;
    }
    this.emitHud(true);
  }

  /**
   * V11.2 Stage-Preserving Restart:
   * - Mid-Rush Marathon (playing/paused): restarts ONLY the current stage (keeps Rush stageIndex & prior splits!).
   * - Single course or Victory replay: restarts the course cleanly (or restarts full Rush from Victory).
   */
  public restartSpeedrun(): void {
    if (this.campaignActive && this.gameMode === 'speedrun') {
      if (this.phase === 'playing' || this.phase === 'paused') {
        this.retryCurrentCampaignStage();
        return;
      }
      this.startCampaignRun(this.hunterId);
      return;
    }
    this.gameMode = 'speedrun';
    if (this.speedrunRushActive && (this.phase === 'playing' || this.phase === 'paused')) {
      this.speedrunRushElapsedSec = this.speedrunStageStartRushSec;
      this.speedrunTimerSec = 0;
      this.arenaId = this.speedrunCourseId;
      setActiveArena(this.speedrunCourseId);
      this.clearCameraFeedback();
      this.keys.clear();
      this.fireHeld = false;
      this.adsHeld = false;
      this.tacticalStanceHeld = false;
      this.tacticalStanceToggled = false;
      this.clearTriggerFlow();
      this.ffylActive = false;
      this.ffylTimeLeft = 0;
      this.invulnTimer = 0.6;
      this.phase = 'playing';
      this.initSpeedrunStageEntities(true);
      this.requestPointerLock();
      this.emitHud(true);
      return;
    }
    if (this.speedrunRushActive || this.speedrunRushEnabled) {
      this.speedrunRushEnabled = true;
      this.speedrunCourseId = 'speedrun-1';
      this.startArenaId = 'speedrun-1';
      this.arenaId = 'speedrun-1';
    } else {
      this.startArenaId = this.speedrunCourseId;
      this.arenaId = this.speedrunCourseId;
    }
    this.startNewRun(this.hunterId);
  }

  /** V11.2 Explicit full Rush Marathon reset back to Stage 1 (only when user explicitly chooses it!) */
  public restartSpeedrunRushFromStart(): void {
    this.startSpeedrunRush();
  }

  /**
   * V11.2 Speedrun & Rush Marathon Seamless Checkpoint Respawn:
   * Void fall or lethal HP=0 teleports in 0.1s to the latest activated Checkpoint on the CURRENT stage,
   * preserving Rush stageIndex, prior splits & already-cleared targets (never kicking back to Stage 1!).
   */
  public respawnAtSpeedrunCheckpoint(): boolean {
    if (this.gameMode !== 'speedrun' || this.phase !== 'playing') return false;
    this.speedrunRespawns += 1;
    const penaltySec = 1.5;
    this.speedrunTimerSec += penaltySec;
    if (this.speedrunRushActive) {
      this.speedrunRushElapsedSec += penaltySec;
    }
    if (this.campaignActive) {
      this.campaignElapsedSec += penaltySec;
      this.campaignStageElapsedSec += penaltySec;
    }
    this.playerX = this.speedrunCheckpointPos[0];
    this.playerY = this.speedrunCheckpointPos[1] + 0.15;
    this.playerZ = this.speedrunCheckpointPos[2];
    this.playerVx = 0;
    this.playerVy = 0;
    this.playerVz = 0;
    this.yaw = this.speedrunCheckpointYaw;
    this.pitch = 0;
    this.eyeHeight = PLAYER_EYE_STAND;
    this.grounded = true;
    this.doubleJumpAvailable = true;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.isSliding = false;
    this.isCrouching = false;
    this.slideJumpBoostTimer = 0;
    this.bhopGraceTimer = 0;
    this.camStepOffsetY = 0;
    this.grappleBeam = null;
    this.grappleCooldown = 0;
    this.dashCooldown = 0;
    this.novaCooldown = 0;
    this.dashTimer = 0;
    this.playerCryoSlowTimer = 0;
    this.hp = this.maxHp;
    this.shield = this.mods.shieldLockedZero ? 0 : this.maxShield;
    this.ffylActive = false;
    this.ffylTimeLeft = 0;
    this.invulnTimer = 1.25;
    this.enemyProjectiles = [];
    this.vampiricProjectileOwner.clear();
    this.homingMissiles = [];
    this.meteorStrikes = [];
    this.activeGrenades = this.activeGrenades.filter((g) => !g.isFootSelfC4);
    this.resetJiahaoState();
    this.clearCameraFeedback();

    // Prevent [X]-discard softlock: ensure 3 full-mag speedrun soul guns are ready immediately (or Jiahao's AWM)!
    if (this.hunterId === 'jiahao') {
      if (this.weapons.length === 0 || !this.weapons[0]?.isAwm) {
        this.weapons = [createJiahaoAwm(3)];
      } else {
        this.weapons = [this.weapons[0]];
      }
      this.weapons[0].magSize = 999;
      this.weapons[0].ammo = 999;
    } else {
      while (this.weapons.length < 3) {
        this.weapons.push(this.spawnSpeedrunSoulWeapon());
      }
      for (const w of this.weapons) {
        w.ammo = w.magSize;
      }
    }
    if (this.isKnifeActive() && this.weapons.length > 0) {
      this.activeSlot = 0;
      this.lastGunSlot = 0;
    }
    this.reloading = false;
    this.reloadTimer = 0;

    this.sound.playUpdraftBoost();
    this.spawnRing(this.playerX, this.playerY + 0.25, this.playerZ, [0.14, 1.0, 0.58], 4.2);
    this.pushText(
      this.playerX,
      this.playerY + 1.85,
      this.playerZ,
      `🚩 重生点复活 +${penaltySec.toFixed(1)}s`,
      '#22FF94',
      20,
      true,
      false,
      undefined,
      'callout'
    );
    const cpLabel = this.speedrunCheckpointIndex > 0 ? `重生点 ${this.speedrunCheckpointIndex}` : '本关起点';
    this.showBanner(`🚩 已回${cpLabel} (+${penaltySec.toFixed(1)}s · 进度已保留)`, '#22FF94', 1.7);
    this.emitHud(true);
    return true;
  }

  /** Checks whether (x, y, z) stands safely inside a walkable sky-island platform/dais away from razor edges & solid pillars */
  private isSafeSkyIslandStandPoint(
    x: number,
    y: number,
    z: number,
    arena: ArenaConfig,
    margin = 1.15
  ): boolean {
    let onWalkable = false;
    for (const box of arena.boxes) {
      if (!box.walkableTop || (box.kind !== 'platform' && box.kind !== 'dais')) continue;
      const effMargin = Math.min(margin, (box.maxX - box.minX) * 0.25, (box.maxZ - box.minZ) * 0.25);
      if (
        x >= box.minX + effMargin &&
        x <= box.maxX - effMargin &&
        z >= box.minZ + effMargin &&
        z <= box.maxZ - effMargin &&
        Math.abs(y - box.maxY) <= 0.48
      ) {
        onWalkable = true;
        break;
      }
    }
    if (!onWalkable) return false;
    const pad = PLAYER_RADIUS + 0.35;
    for (const box of arena.boxes) {
      if (box.maxY <= y + 0.45) continue;
      if (box.minY >= y + PLAYER_HEIGHT) continue;
      if (x >= box.minX - pad && x <= box.maxX + pad && z >= box.minZ - pad && z <= box.maxZ + pad) {
        return false;
      }
    }
    return true;
  }

  private findSafeSkyIslandRespawnPos(arena: ArenaConfig): { pos: Vec3; yaw: number } {
    if (
      this.isSafeSkyIslandStandPoint(
        this.skyLastSafePos[0],
        this.skyLastSafePos[1],
        this.skyLastSafePos[2],
        arena,
        0.85
      )
    ) {
      return {
        pos: [this.skyLastSafePos[0], this.skyLastSafePos[1] + 0.15, this.skyLastSafePos[2]],
        yaw: this.skyLastSafeYaw,
      };
    }

    const platforms = arena.boxes
      .filter((b) => b.kind === 'platform' && b.walkableTop)
      .map((b) => {
        const cx = (b.minX + b.maxX) * 0.5;
        const cz = (b.minZ + b.maxZ) * 0.5;
        return { box: b, cx, cz, dist: Math.hypot(cx - this.playerX, cz - this.playerZ) };
      })
      .sort((a, b) => a.dist - b.dist);

    for (const entry of platforms) {
      const b = entry.box;
      const clampedX = clamp(this.playerX, b.minX + 2.2, b.maxX - 2.2);
      const clampedZ = clamp(this.playerZ, b.minZ + 2.2, b.maxZ - 2.2);
      const candidates: ReadonlyArray<readonly [number, number]> = [
        [clampedX, clampedZ],
        [entry.cx, entry.cz],
        [b.minX + 2.5, b.minZ + 2.5],
        [b.maxX - 2.5, b.minZ + 2.5],
        [b.minX + 2.5, b.maxZ - 2.5],
        [b.maxX - 2.5, b.maxZ - 2.5],
      ];
      for (const [tx, tz] of candidates) {
        if (this.isSafeSkyIslandStandPoint(tx, b.maxY, tz, arena, 0.85)) {
          return {
            pos: [tx, b.maxY + 0.15, tz],
            yaw: Math.atan2(-tx, -tz),
          };
        }
      }
    }

    return {
      pos: [arena.playerSpawn[0], arena.playerSpawn[1] + 0.15, arena.playerSpawn[2]],
      yaw: 0,
    };
  }

  /**
   * V12.4 Sky Islands Safe-Island Void Respawn:
   * Falling into the void teleports cleanly back onto the last safe floating island surface
   * (zeroing fall velocity, resetting jump/grapple/jet recovery, granting 1.2s invulnerability,
   * applying a light non-lethal shield/HP penalty with 1 HP floor, and preserving all core/Boss progress).
   */
  public respawnOnSkyIsland(): boolean {
    if ((this.gameMode !== 'sky-islands' && this.gameMode !== 'campaign-finale') || this.phase !== 'playing') return false;
    const arena = this.getArena();
    const { pos, yaw } = this.findSafeSkyIslandRespawnPos(arena);

    this.skyVoidRespawns += 1;
    this.playerX = pos[0];
    this.playerY = pos[1];
    this.playerZ = pos[2];
    this.playerVx = 0;
    this.playerVy = 0;
    this.playerVz = 0;
    this.yaw = yaw;
    this.pitch = 0;
    this.eyeHeight = this.ffylActive ? PLAYER_EYE_FFYL : PLAYER_EYE_STAND;
    this.grounded = true;
    this.doubleJumpAvailable = true;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.isSliding = false;
    this.isCrouching = false;
    this.crouchToggleActive = false;
    this.touchCrouchHeld = false;
    this.slideJumpBoostTimer = 0;
    this.bhopGraceTimer = 0;
    this.camStepOffsetY = 0;
    this.slideSpeedLines = 0;
    this.grappleBeam = null;
    this.grappleCooldown = 0;
    this.dashCooldown = 0;
    this.dashTimer = 0;
    this.clearJiahaoJetFlightState();
    this.clearJiahaoDragonStepStance();
    this.jiahaoKineticBoostTimer = 0;
    this.jiahaoAirPeakY = this.playerY;
    if (this.hunterId === 'jiahao') {
      this.novaCooldown = 0;
      this.jiahaoStrobeCooldown = 0;
      this.jiahaoStrobeTimer = 0;
      this.jiahaoStrobePulse = 0;
      this.jiahaoStrobeHitIds.clear();
    }
    this.invulnTimer = Math.max(this.invulnTimer, 1.2);

    if (!this.ffylActive) {
      let pen = 18;
      if (!this.mods.shieldLockedZero && this.shield > 0) {
        const absorbed = Math.min(this.shield, pen);
        this.shield = Math.max(0, this.shield - absorbed);
        pen -= absorbed;
      }
      if (pen > 0) {
        this.hp = Math.max(1, this.hp - pen);
      }
      this.shieldRegenDelay = Math.max(this.shieldRegenDelay, 2.5);
    }

    this.sound.playUpdraftBoost();
    this.spawnRing(this.playerX, this.playerY + 0.25, this.playerZ, [0.0, 0.9, 1.0], 5.0);
    this.spawnBurst(this.playerX, this.playerY + 0.65, this.playerZ, [0.0, 0.9, 1.0], 22);
    this.pushText(
      this.playerX,
      this.playerY + 1.85,
      this.playerZ,
      '🏝 浮岛紧急重生!',
      '#00E5FF',
      22,
      true,
      false,
      undefined,
      'callout'
    );
    this.showBanner('🏝 坠落虚空 · 已瞬移重生至安全浮岛（1.2s 无敌 · 进度已保留）', '#00E5FF', 1.9);
    this.emitHud(true);
    return true;
  }

  public launchNextSpeedrunCourse(): void {
    const idx = SPEEDRUN_COURSES.findIndex((c) => c.id === this.speedrunCourseId);
    const nextCourse = SPEEDRUN_COURSES[(idx + 1) % SPEEDRUN_COURSES.length]?.id ?? 'speedrun-1';
    this.campaignEnabled = false;
    this.campaignActive = false;
    this.speedrunRushEnabled = false;
    this.speedrunRushActive = false;
    this.speedrunCourseId = nextCourse;
    this.gameMode = 'speedrun';
    this.startArenaId = nextCourse;
    this.arenaId = nextCourse;
    this.startNewRun(this.hunterId);
  }

  /** V11 Zero-Shake Safeguard: clear all transient screen shake, spring punches & flashes on phase exit */
  private clearCameraFeedback(): void {
    this.shakeMag = 0;
    this.camPunchPitch = 0;
    this.camPunchPitchVel = 0;
    this.xpGems = [];
    this.orbitalBlades = [];
    this.autoDrones = [];
    this.towerLavaY = TOWER_LAVA_START_Y;
    this.camPunchRoll = 0;
    this.camPunchRollVel = 0;
    this.fovKick = 0;
    this.fovKickVel = 0;
    this.hitFlash = 0;
    this.shieldBreakFlash = 0;
    this.killFlashTimer = 0;
    this.slideSpeedLines = 0;
    this.hitstopTimer = 0;
    this.impactFrameTimer = 0;
    this.impactVictimId = null;
    this.impactVictimPose = null;
    this.resetViewModelRecoil();
    this.knifeHolsterGraceTimer = 0;
    this.knifeDrawTimer = 0;
    this.weaponTwitchTimer = 0;
    this.weaponDrawTimer = 0;
    this.quickSwitchStreak = 0;
    this.quickSwitchStreakTimer = 0;
    this.pendingMouseDx = 0;
    this.pendingMouseDy = 0;
  }

  /** V11 Mid-Run Build Draft for Sky Islands & Train Heist (decoupled from Classic Arena startWave!) */
  private openWorldUpgradeDraft(title: string): void {
    if (this.phase !== 'playing') return;
    this.clearCameraFeedback();
    this.upgradeTitle = title;
    this.pendingExtraUpgrades = 0;
    this.routeChoices = [];
    this.upgradeChoices = pickUpgradeDraft(this.appliedUpgrades, this.rng, this.hunterId);
    this.hp = Math.min(this.maxHp, this.hp + Math.round(this.maxHp * 0.35));
    this.shield = this.mods.shieldLockedZero ? 0 : this.maxShield;
    this.ffylActive = false;
    this.ffylTimeLeft = 0;
    this.activeGrenades = this.activeGrenades.filter((g) => !g.isFootSelfC4);
    this.resetJiahaoState();
    this.keys.clear();
    this.clearTouchInputs();
    // Strict Red Line #5: ALWAYS set phase BEFORE releasePointerLock()!
    this.phase = 'upgrade';
    this.releasePointerLock();
    this.emitHud(true);
  }

  private spawnSpeedrunSoulWeapon(preferredArchetype?: ArchetypeId): WeaponItem {
    const cycle: readonly ArchetypeId[] = ['carbine', 'scatter', 'sidearm'];
    let arch: ArchetypeId;
    if (preferredArchetype) {
      arch = preferredArchetype;
    } else {
      const held = new Set(this.weapons.map((w) => w.archetype));
      const missing = cycle.find((a) => !held.has(a));
      arch = missing ?? cycle[this.speedrunKitIdx++ % cycle.length];
    }
    const mfg =
      arch === 'carbine'
        ? 'daedalus'
        : arch === 'scatter' || arch === 'sidearm'
          ? 'jakobs'
          : arch === 'twin'
            ? 'ripper'
            : 'order';
    const elem =
      arch === 'carbine'
        ? 'shock'
        : arch === 'scatter'
          ? 'incendiary'
          : arch === 'sidearm'
            ? 'cryo'
            : arch === 'twin'
              ? 'shock'
              : 'cryo';
    const w = createWeapon({ wave: 3, rarity: 'rare', manufacturer: mfg, archetype: arch, element: elem, rng: this.rng });
    const effMag = Math.max(1, Math.round(w.baseMagSize * this.mods.magMult));
    w.magSize = effMag;
    w.ammo = effMag;
    return w;
  }

  /** V10 Neon White-inspired [X] Weapon Discard Movement Skill (Speedrun Mode) */
  public triggerDiscardSkill(): boolean {
    if (
      this.hunterId === 'jiahao' ||
      this.phase !== 'playing' ||
      this.gameMode !== 'speedrun' ||
      this.isKnifeActive() ||
      this.weapons.length === 0
    ) {
      return false;
    }
    const w = this.weapons[this.activeSlot];
    if (!w) return false;
    const skill = getDiscardSkillForArchetype(w.archetype);
    const meta = DISCARD_SKILL_META[skill];

    this.weapons.splice(this.activeSlot, 1);
    if (this.weapons.length > 0) {
      this.activeSlot = clamp(this.activeSlot, 0, this.weapons.length - 1);
      this.lastGunSlot = this.activeSlot;
    } else {
      this.activeSlot = KNIFE_SLOT;
      this.lastGunSlot = 0;
    }
    this.reloading = false;
    this.reloadTimer = 0;
    this.activeReload.active = false;
    this.swapTimer = 0;
    this.pendingSlot = null;
    this.knifeHolsterGraceTimer = 0;
    this.knifeDrawTimer = 0;
    this.weaponTwitchTimer = 0;
    this.weaponDrawTimer = 0;
    this.quickSwitchStreak = 0;
    this.quickSwitchStreakTimer = 0;
    this.cancelInspect();
    if (this.activeSlot === KNIFE_SLOT) {
      this.startKnifeDrawFlourish(this.knifeSkin, false);
    } else {
      const promotedSidearm = this.weapons[this.activeSlot]?.archetype === 'sidearm';
      this.weaponDrawDuration = promotedSidearm ? 0.16 : 0.22;
      this.weaponDrawTimer = this.weaponDrawDuration;
    }

    this.pulseBulletTime(0.32);
    this.discardFlashTimer = 0.65;
    this.lastDiscardSkill = skill;
    this.sound.playDiscardBoost(skill);
    this.shakeMag = Math.max(this.shakeMag, skill === 'phantom-dash' ? 0.22 : 0.75);

    const eye = this.getEyePos();
    const fwd = cameraForward(this.yaw, this.pitch);
    const arena = this.getArena();
    const bounds = this.getBounds();

    let discardHit = false;
    let discardKill = false;
    let discardBreak: 'shield' | 'armor' | null = null;
    let discardLayer: 'shield' | 'armor' | 'flesh' | null = null;

    if (skill === 'blast-jump') {
      this.playerVy = 15.8;
      this.playerVx += fwd[0] * 4.8;
      this.playerVz += fwd[2] * 4.8;
      this.grounded = false;
      this.coyoteTimer = 0;
      this.isSliding = false;
      this.isCrouching = false;
      this.doubleJumpAvailable = true;
      this.slideJumpBoostTimer = Math.max(this.slideJumpBoostTimer, 1.65);
      this.bhopGraceTimer = 0;
      this.slideSpeedLines = 1.0;

      const rad = 5.5;
      const blastDmg = Math.round(145 * this.mods.damageMult * this.getStyleDamageMult());
      this.spawnRing(this.playerX, this.playerY + 0.3, this.playerZ, meta.rgb, rad);
      this.spawnBurst(this.playerX, this.playerY + 0.4, this.playerZ, meta.rgb, 28);
      this.pushText(this.playerX, this.playerY + 2.0, this.playerZ, '🚀 爆裂升空!', meta.hex, 22, true, false, undefined, 'callout');

      for (const e of [...this.enemies]) {
        if (e.dead || !this.enemies.includes(e)) continue;
        const dist = Math.hypot(e.x - this.playerX, e.y + e.bodyHeight * 0.5 - this.playerY, e.z - this.playerZ);
        if (dist <= rad + e.bodyRadius) {
          const res = this.damageEnemy(e, blastDmg, 'incendiary', true, 1.5, false, true, undefined, false, false, {
            killSource: 'skill',
          });
          discardHit = true;
          discardLayer = res.layer;
          if (res.killed) discardKill = true;
          if (res.broken === 'shield' || res.broken === 'armor') discardBreak = res.broken;
          if (!res.killed && !e.dead) {
            this.applyEnemyHitImpact(e, e.x - this.playerX, e.z - this.playerZ, 2.2, false);
          }
        }
      }
    } else if (skill === 'phantom-dash') {
      const startPos: Vec3 = [this.playerX, this.playerY + 0.9, this.playerZ];
      const maxDash = 15.0;
      const wall = raycastWorldGeometry(eye, fwd, maxDash);
      const travelDist = wall.hit ? Math.max(1.5, wall.dist - (PLAYER_RADIUS + 0.45)) : maxDash;
      const rawEndX = clamp(this.playerX + fwd[0] * travelDist, bounds.minX + PLAYER_RADIUS, bounds.maxX - PLAYER_RADIUS);
      const rawEndZ = clamp(this.playerZ + fwd[2] * travelDist, bounds.minZ + PLAYER_RADIUS, bounds.maxZ - PLAYER_RADIUS);
      const rawEndY = Math.max((arena.voidFloorY ?? -10) + 2.5, this.playerY + fwd[1] * travelDist);
      const resolved = resolveHorizontalCollision(rawEndX, rawEndY, rawEndZ, PLAYER_RADIUS, this.getPlayerBodyHeight(), this.crates);
      const sup = sampleSupportHeight(resolved.x, resolved.z, rawEndY, PLAYER_RADIUS);
      this.playerX = resolved.x;
      this.playerZ = resolved.z;
      this.playerY = Math.max(sup, rawEndY);
      this.playerVx = fwd[0] * 14.0;
      this.playerVz = fwd[2] * 14.0;
      this.playerVy = Math.max(3.2, fwd[1] * 10.0);
      this.grounded = false;
      this.coyoteTimer = 0;
      this.doubleJumpAvailable = true;
      this.isSliding = false;
      this.isCrouching = false;
      this.slideJumpBoostTimer = Math.max(this.slideJumpBoostTimer, 1.5);
      this.bhopGraceTimer = 0;
      this.camStepOffsetY = 0;
      this.slideSpeedLines = 1.0;
      this.invulnTimer = Math.max(this.invulnTimer, 0.35);

      const endPos: Vec3 = [this.playerX, this.playerY + 0.9, this.playerZ];
      this.tracers.push({
        x0: startPos[0],
        y0: startPos[1],
        z0: startPos[2],
        x1: endPos[0],
        y1: endPos[1],
        z1: endPos[2],
        rgb: meta.rgb,
        life: 0.3,
        maxLife: 0.3,
        width: 0.085,
      });
      this.spawnRing(endPos[0], endPos[1], endPos[2], meta.rgb, 3.8);
      this.spawnBurst(endPos[0], endPos[1], endPos[2], meta.rgb, 26);
      this.pushText(endPos[0], endPos[1] + 1.0, endPos[2], '⚡ 幻影突刺!', meta.hex, 22, true, false, undefined, 'callout');

      // Slice all enemies along the 3D lunge segment (Pitfall #1 snapshot guard)
      const segDx = endPos[0] - startPos[0];
      const segDy = endPos[1] - startPos[1];
      const segDz = endPos[2] - startPos[2];
      const segLenSq = Math.max(1e-4, segDx * segDx + segDy * segDy + segDz * segDz);
      for (const e of [...this.enemies]) {
        if (e.dead || !this.enemies.includes(e)) continue;
        const ex = e.x;
        const ey = e.y + e.bodyHeight * 0.55;
        const ez = e.z;
        const t = clamp(((ex - startPos[0]) * segDx + (ey - startPos[1]) * segDy + (ez - startPos[2]) * segDz) / segLenSq, 0, 1);
        const cx = startPos[0] + segDx * t;
        const cy = startPos[1] + segDy * t;
        const cz = startPos[2] + segDz * t;
        const d = Math.hypot(ex - cx, ey - cy, ez - cz);
        if (d <= 2.4 + e.bodyRadius) {
          const res = this.damageEnemy(e, 9999, 'shock', true, 1.5, false, true, [ex, ey, ez], false, false, {
            killSource: 'skill',
          });
          discardHit = true;
          discardLayer = res.layer;
          if (res.killed) discardKill = true;
          if (res.broken === 'shield' || res.broken === 'armor') discardBreak = res.broken;
        }
      }
    } else {
      // meteor-slam: airborne 7m dive slam if over walkable deck, else 2.5s ground speed surge + double-jump refresh!
      const dropFloor = sampleDropFloorHeight(this.playerX, this.playerZ);
      const safeLanding = dropFloor > (arena.voidFloorY ?? -10) + 1.5;
      if (!this.grounded && safeLanding && this.playerY > dropFloor + 0.8) {
        this.playerY = dropFloor;
        this.playerVy = 0;
        this.grounded = true;
        this.doubleJumpAvailable = true;
        this.isSliding = false;
        this.isCrouching = false;
        this.camStepOffsetY = 0;
        this.bhopGraceTimer = 0;
        const rad = 7.0;
        this.spawnRing(this.playerX, this.playerY + 0.3, this.playerZ, meta.rgb, rad);
        this.spawnRing(this.playerX, this.playerY + 0.5, this.playerZ, [1.0, 0.84, 0.14], rad * 0.65);
        this.spawnBurst(this.playerX, this.playerY + 0.6, this.playerZ, meta.rgb, 36);
        this.pushText(this.playerX, this.playerY + 2.2, this.playerZ, '☄ 流星砸地!', meta.hex, 24, true, false, undefined, 'callout');

        for (const e of [...this.enemies]) {
          if (e.dead || !this.enemies.includes(e)) continue;
          const dist = Math.hypot(e.x - this.playerX, e.y + e.bodyHeight * 0.5 - this.playerY, e.z - this.playerZ);
          if (dist <= rad + e.bodyRadius) {
            const res = this.damageEnemy(e, 9999, 'shock', true, 1.6, false, true, undefined, false, false, {
              killSource: 'skill',
            });
            discardHit = true;
            discardLayer = res.layer;
            if (res.killed) discardKill = true;
            if (res.broken === 'shield' || res.broken === 'armor') discardBreak = res.broken;
          }
        }
      } else {
        this.speedrunSurgeTimer = 2.5;
        this.doubleJumpAvailable = true;
        this.dashCooldown = 0;
        this.grappleCooldown = 0;
        this.playerVx += fwd[0] * 8.5;
        this.playerVz += fwd[2] * 8.5;
        this.slideSpeedLines = 1.0;
        this.spawnRing(this.playerX, this.playerY + 0.4, this.playerZ, meta.rgb, 4.5);
        this.spawnBurst(this.playerX, this.playerY + 0.8, this.playerZ, meta.rgb, 20);
        this.pushText(this.playerX, this.playerY + 2.0, this.playerZ, '⚡ 瞬闪超频!', meta.hex, 22, true, false, undefined, 'callout');
      }
    }

    if (discardKill) {
      this.hitMarkerTimer = 0.22;
      this.hitMarkerMaxTimer = 0.22;
      this.hitMarkerKill = true;
      this.hitMarkerCrit = true;
      this.hitMarkerHeadshot = false;
      this.hitMarkerBreak = discardBreak;
      this.hitMarkerLayer = discardLayer ?? 'flesh';
    } else if (discardHit) {
      this.hitMarkerTimer = Math.max(this.hitMarkerTimer, 0.14);
      this.hitMarkerMaxTimer = this.hitMarkerTimer;
      this.hitMarkerKill = false;
      this.hitMarkerCrit = true;
      this.hitMarkerHeadshot = false;
      this.hitMarkerBreak = discardBreak;
      this.hitMarkerLayer = discardLayer ?? 'flesh';
    }

    this.addStylePoints('discard-skill', meta.shortTag, 24, meta.hex);
    this.emitHud();
    return true;
  }

  public damageObjectiveNode(
    node: ModeObjectiveNode3D,
    dmg: number,
    hitPos?: Vec3
  ): { destroyed: boolean; splashKill: boolean } {
    if (!node.active || node.completed || node.hp <= 0) return { destroyed: false, splashKill: false };
    if (node.kind !== 'sky-core' && node.kind !== 'train-engine') return { destroyed: false, splashKill: false };
    // V11 Train Heist Engine Core stays shield-locked until Car 3 Vault Beacon is hacked to 100%!
    if (node.kind === 'train-engine' && node.locked) {
      const txL = hitPos ? hitPos[0] : node.x;
      const tyL = hitPos ? hitPos[1] : node.y + node.height * 0.6;
      const tzL = hitPos ? hitPos[2] : node.z;
      this.spawnBurst(txL, tyL, tzL, [0.0, 0.88, 1.0], 8);
      if (this.trainEngineLockTextCd <= 0) {
        this.trainEngineLockTextCd = 0.65;
        this.pushText(node.x, node.y + node.height + 0.6, node.z, '🔒 先破译 Car 3 金库信标!', '#00E5FF', 19, true, false, undefined, 'status');
        this.showBanner('🔒 引擎核锁定 · 先占领 Car 3 金库信标', '#00E5FF', 2.2);
      }
      return { destroyed: false, splashKill: false };
    }
    const dealt = Math.max(1, Math.round(dmg));
    node.hp = Math.max(0, node.hp - dealt);
    node.flash = 1.0;
    const tx = hitPos ? hitPos[0] : node.x;
    const ty = hitPos ? hitPos[1] : node.y + node.height * 0.62;
    const tz = hitPos ? hitPos[2] : node.z;
    const rgb: Vec3 = node.kind === 'sky-core' ? [0.0, 0.9, 1.0] : [1.0, 0.65, 0.12];
    const hex = node.kind === 'sky-core' ? '#00E5FF' : '#FFB900';
    this.spawnBurst(tx, ty, tz, rgb, 12);
    this.pushText(tx, ty + 0.4, tz, String(dealt), hex, 19, true, false, undefined, 'damage');

    let destroyed = false;
    let splashHit = false;
    let splashKill = false;
    let splashBreak: 'shield' | 'armor' | null = null;
    let splashLayer: 'shield' | 'armor' | 'flesh' | null = null;

    if (node.hp <= 0) {
      destroyed = true;
      node.completed = true;
      node.active = false;
      this.sound.playObjectiveBreak();
      this.shakeMag = Math.max(this.shakeMag, 1.25);
      this.hitstopTimer = Math.max(this.hitstopTimer, 0.048);
      this.spawnRing(node.x, node.y + 1.1, node.z, rgb, 8.5);
      this.spawnRing(node.x, node.y + 1.5, node.z, [1.0, 0.82, 0.14], 5.6);
      this.spawnBurst(node.x, node.y + 1.6, node.z, rgb, 44);
      this.pushText(node.x, node.y + node.height + 0.7, node.z, `★ ${node.label} 击破!`, hex, 24, true, false, undefined, 'callout');

      // 6.5m explosion splash against nearby enemies (Pitfall #1 snapshot guard + clean hitmarker hygiene)
      const blastDmg = Math.round((180 + this.wave * 32) * this.mods.damageMult * this.getStyleDamageMult());
      for (const e of [...this.enemies]) {
        if (e.dead || !this.enemies.includes(e)) continue;
        if (Math.hypot(e.x - node.x, e.y + e.bodyHeight * 0.5 - (node.y + 1.2), e.z - node.z) <= 6.5 + e.bodyRadius) {
          const res = this.damageEnemy(e, blastDmg, 'shock', true, 1.5, false, true, undefined, false, false, {
            killSource: 'skill',
          });
          splashHit = true;
          splashLayer = res.layer;
          if (res.killed) splashKill = true;
          if (res.broken === 'shield' || res.broken === 'armor') splashBreak = res.broken;
        }
      }
      if (splashKill) {
        this.hitMarkerTimer = 0.22;
        this.hitMarkerMaxTimer = 0.22;
        this.hitMarkerKill = true;
        this.hitMarkerCrit = true;
        this.hitMarkerHeadshot = false;
        this.hitMarkerBreak = splashBreak;
        this.hitMarkerLayer = splashLayer ?? 'flesh';
      } else if (splashHit) {
        this.hitMarkerTimer = Math.max(this.hitMarkerTimer, 0.14);
        this.hitMarkerMaxTimer = this.hitMarkerTimer;
        this.hitMarkerKill = false;
        this.hitMarkerCrit = true;
        this.hitMarkerHeadshot = false;
        this.hitMarkerBreak = splashBreak;
        this.hitMarkerLayer = splashLayer ?? 'flesh';
      } else {
        this.hitMarkerHeadshot = false;
      }

      if (node.kind === 'sky-core') {
        const dropRarity: RarityId = this.worldTier >= 2 ? 'legendary' : 'epic';
        const drop = this.dropLootAt(node.x, node.z + 1.6, this.wave + 2, dropRarity);
        this.protectedRewardLootIds.add(drop.id);
        this.grappleCooldown = 0;
        this.novaCooldown = Math.max(0, this.novaCooldown - 4.0);
        const coreShards = 5 * this.worldTier;
        this.grantVaultShards(coreShards);
        if (this.hunterId === 'jiahao') {
          this.grantJiahaoAwmXp(35, '破核淬炼');
        }
        this.addStylePoints('sky-core', '空岛核击破!', 36, '#00E5FF');
        const cores = this.objectiveNodes.filter((n) => n.kind === 'sky-core');
        const broken = cores.filter((n) => n.completed).length;
        if (broken >= cores.length && !this.skyBossSpawned) {
          this.skyBossSpawned = true;
          const isReactorArena = this.arenaId === 'orbital-reactor';
          const boss = this.spawnEnemy('archon', [0, isReactorArena ? 9.5 : 8.8, 0]);
          // Scale Sky Colossus / Reactor Archon with World Tier for an epic finale!
          const tierBossBoost = 1 + (this.worldTier - 1) * 0.35;
          boss.maxShield = Math.round(boss.maxShield * 1.25 * tierBossBoost);
          boss.shield = boss.maxShield;
          boss.maxArmor = Math.round(boss.maxArmor * 1.25 * tierBossBoost);
          boss.armor = boss.maxArmor;
          boss.maxFlesh = Math.round(boss.maxFlesh * 1.25 * tierBossBoost);
          boss.flesh = boss.maxFlesh;
          this.spawnEnemy('drone', [-10, 10.5, 6], 'aegis');
          this.spawnEnemy('drone', [10, 10.5, -6], 'berserk');
          this.spawnRing(0, 5.0, 0, [1.0, 0.24, 0.22], 18);
          this.showBanner(
            isReactorArena
              ? `⚠ 星核全破超载 · 轨道星核执政官降临中央核台!`
              : `⚠ 核心全破 · 天穹巨像 T${this.worldTier} 降临中央圣坛!`,
            '#FF3B30',
            2.4
          );
        } else {
          // Spawn a small reactive aerial counter-wave & open Build Draft on core #2 and #4!
          if (this.enemies.length < 14) {
            this.spawnEnemy('drone', [node.x + 3.5, node.y + 4.0, node.z - 2.0]);
          }
          if (broken === 2 || (broken === 4 && cores.length > 4)) {
            const draftTag = this.arenaId === 'orbital-reactor' ? '☢ 星核反应堆突破' : '🏝 空岛核心突破';
            this.showBanner(
              `✦ ${this.arenaId === 'orbital-reactor' ? '星核' : '空岛核心'} ${broken}/${cores.length} · 构筑强化三选一!`,
              '#FFB900',
              2.2
            );
            this.openWorldUpgradeDraft(`${draftTag} (${broken}/${cores.length}) · 构筑强化三选一`);
          } else {
            this.showBanner(
              `💎 核心击破 ${broken}/${cores.length} · 飞索瞬刷 +${coreShards} 碎片`,
              '#00E5FF',
              2.0
            );
          }
        }
      } else if (node.kind === 'train-engine') {
        const engineNodes = this.objectiveNodes.filter((n) => n.kind === 'train-engine');
        const brokenEngines = engineNodes.filter((n) => n.completed).length;
        if (brokenEngines < engineNodes.length) {
          // Multi-core train (Hellfire Foundry Twin Cores): reward partial break & keep fighting for the remaining core!
          const partialDrop = this.dropLootAt(node.x, node.z + 2.2, this.wave + 2, 'legendary');
          this.protectedRewardLootIds.add(partialDrop.id);
          this.grantVaultShards(6 * this.worldTier);
          this.addStylePoints('train-engine', '炉心击破!', 34, '#FFB900');
          this.showBanner(`🔥 熔炉核击破 (${brokenEngines}/${engineNodes.length}) · 轰碎另一座炉心!`, '#FF5722', 2.2);
          this.emitHud();
          return { destroyed, splashKill };
        }
        this.trainEngineDestroyed = true;
        this.trainEscapeActive = true;
        this.trainEscapeTimer = 35.0;
        this.trainAlarmTimer = 3.0;
        this.trainEscapeMeteorTimer = this.arenaId === 'train-orbital' ? 2.4 : 999;
        // Re-activate ALL laser gates at faster pulse during the frantic reverse escape!
        for (const gate of this.trainLasers) {
          gate.active = true;
          gate.period = Math.max(2.1, 2.6 - (this.worldTier - 1) * 0.15);
          gate.beamOn = gate.phase < gate.period * 0.56;
        }
        const pod = this.objectiveNodes.find((n) => n.kind === 'extract-pod');
        if (this.campaignActive) {
          if (pod) {
            pod.active = false;
            pod.completed = false;
          }
          const mBonus = this.mountainStacks > 0 ? this.mountainStacks * 8 : 0;
          this.openCampaignNextGate(
            {
              shardsBonus: 22 + mBonus,
              stashBonusRarity: 'legendary',
            },
            {
              freezeTimer: false,
              autoEnterDelay: 0,
              radius: 3.1,
            }
          );
        } else if (pod) {
          pod.active = true;
          pod.completed = false;
        }
        // Spawn frantic route-specific chase pursuers along Cars 4 -> 1 during 35s self-destruct escape!
        const chaseSpawns: Array<[EnemyKind, Vec3, EliteAffixId?]> =
          this.arenaId === 'train-orbital'
            ? [
                ['drone', [-2.0, 6.8, -74], 'aegis'],
                ['stalker', [8.0, 5.6, -72]],
                ['weaver', [0, 2.2, -46], 'berserk'],
                ['drone', [0, 5.6, -24]],
                ['raider', [0, 1.0, 2], 'vampiric'],
              ]
            : this.arenaId === 'train-foundry'
              ? [
                  ['raider', [-2.4, 1.0, -70], 'berserk'],
                  ['loader', [-3.6, 1.0, -59.5]],
                  ['trooper', [3.4, 1.0, -47.0], 'cryo-nova'],
                  ['drone', [0, 5.2, -22]],
                  ['raider', [0, 1.0, 2], 'berserk'],
                ]
              : [
                  ['raider', [-2.2, 1.0, -72], 'berserk'],
                  ['drone', [0, 5.2, -62]],
                  ['trooper', [2.2, 1.0, -45]],
                  ['stalker', [0, 4.1, -38]],
                  ['drone', [0, 4.8, -22]],
                  ['raider', [0, 1.0, 2], 'vampiric'],
                ];
        for (const [k, pos, affix] of chaseSpawns) {
          if (this.enemies.length < 16) {
            this.spawnEnemy(k, pos, affix);
          }
        }
        this.sound.playTrainAlarm();
        this.grantVaultShards(10 * this.worldTier);
        this.addStylePoints('train-engine', '引擎核爆破!', 52, '#FFB900');
        const nextCampTrainStage = this.campaignActive ? CAMPAIGN_STAGES[this.campaignStageIndex + 1] : null;
        this.showBanner(
          this.campaignActive && nextCampTrainStage
            ? this.arenaId === 'train-orbital'
              ? `🚨 磁浮核已毁 · 35s 陨石追击冲入 Car 1 第 ${nextCampTrainStage.index} 关传送大门!`
              : `🚨 引擎已毁 · 35s 自毁逃生冲入 Car 1 第 ${nextCampTrainStage.index} 关传送大门!`
            : this.arenaId === 'train-orbital'
              ? '🚨 磁浮核已毁 · 35s 陨石追击冲回 Car 1 撤离舱!'
              : '🚨 引擎已毁 · 35s 自毁撤离回 Car 1 撤离舱!',
          '#FF3B30',
          2.4
        );
      }
      this.emitHud();
    }
    return { destroyed, splashKill };
  }

  private triggerVictory(opts: {
    title: string;
    subtitle: string;
    elapsedSec: number;
    shardsBonus: number;
    medal?: VictorySummary['medal'];
    isNewBest?: boolean;
    prevBestSec?: number | null;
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
  }): void {
    if (this.phase === 'victory' || this.inFootSelfC4Detonation) return;
    this.activeGrenades = this.activeGrenades.filter((g) => !g.isFootSelfC4);
    this.resetJiahaoState();
    this.grantVaultShards(opts.shardsBonus);
    this.evaluateAchievements();
    this.persistMeta();
    if (this.score > 0) {
      this.recordRunToLeaderboard();
    }
    this.victorySummary = {
      mode: this.gameMode,
      arenaId: this.arenaId,
      title: opts.title,
      subtitle: opts.subtitle,
      elapsedSec: Number(opts.elapsedSec.toFixed(2)),
      medal: opts.medal,
      isNewBest: opts.isNewBest,
      prevBestSec: opts.prevBestSec,
      bulletTimeUsed: this.bulletTimeUsedThisRun,
      kills: this.kills,
      headshots: this.headshots,
      score: this.score,
      shardsEarned: this.runShardsEarned,
      nextSpeedrunCourse: opts.nextSpeedrunCourse ?? null,
      worldTier: opts.worldTier,
      canContinueTier: opts.canContinueTier,
      nextTierLabel: opts.nextTierLabel,
      isSpeedrunRush: opts.isSpeedrunRush,
      rushStageSplits: opts.rushStageSplits,
      speedrunRespawns: opts.speedrunRespawns,
      isCampaign: opts.isCampaign,
      campaignSplits: opts.campaignSplits,
      campaignRetries: opts.campaignRetries,
    };
    this.clearCameraFeedback();
    this.keys.clear();
    this.clearTouchInputs();
    this.ffylActive = false;
    this.ffylTimeLeft = 0;
    this.trainEscapeActive = false;
    this.campaignGateAdvance = null;
    this.campaignTimerFrozen = false;
    this.vaultPortal = null;
    this.awaitingPortalWarp = false;
    this.sound.playVictoryFanfare(opts.medal === 'DEV' || opts.medal === 'ACE');
    // Strict Red Line #5: ALWAYS set this.phase BEFORE releasePointerLock()!
    this.phase = 'victory';
    this.releasePointerLock();
    this.emitHud(true);
  }

  private spawnTrainCarSquad(carIdx: number): void {
    if (this.trainActivatedCars.has(carIdx)) return;
    this.trainActivatedCars.add(carIdx);
    const isOrbital = this.arenaId === 'train-orbital';
    const isFoundry = this.arenaId === 'train-foundry';
    const tierScale = 1 + (this.worldTier - 1) * 0.45;
    const mayhem = this.getMayhemDef();

    const squads: Record<number, Array<{ kind: EnemyKind; pos: Vec3; elite?: EliteAffixId }>> = isOrbital
      ? {
          1: [
            { kind: 'raider', pos: [-2.4, 1.0, 2.5] },
            { kind: 'trooper', pos: [2.4, 1.0, -1.0], elite: this.worldTier >= 2 ? 'aegis' : undefined },
            { kind: 'drone', pos: [-2.2, 5.4, -1.5] },
            { kind: 'drone', pos: [2.2, 5.4, 1.5] },
          ],
          2: [
            { kind: 'stalker', pos: [-8.5, 3.3, -19.0], elite: 'aegis' },
            { kind: 'stalker', pos: [8.5, 3.3, -19.0] },
            { kind: 'trooper', pos: [0, 1.6, -24.0] },
            { kind: 'drone', pos: [0, 6.2, -16.0] },
          ],
          3: [
            { kind: 'goblin', pos: [0, 2.2, -49.5] },
            { kind: 'weaver', pos: [-2.8, 2.2, -45.0], elite: 'aegis' },
            { kind: 'trooper', pos: [2.8, 2.2, -46.5] },
            { kind: 'stalker', pos: [0, 2.2, -54.5] },
          ],
          4: [
            { kind: 'stalker', pos: [-8.2, 5.6, -73.0], elite: 'vampiric' },
            { kind: 'stalker', pos: [8.2, 5.6, -73.0] },
            { kind: 'weaver', pos: [0, 3.2, -77.5] },
            { kind: 'drone', pos: [0, 7.6, -70.0], elite: 'berserk' },
          ],
          5: [
            { kind: 'archon', pos: [0, 8.2, -98.0] },
            { kind: 'drone', pos: [-5.5, 8.6, -94.0], elite: 'aegis' },
            { kind: 'drone', pos: [5.5, 8.6, -94.0], elite: 'berserk' },
          ],
        }
      : isFoundry
        ? {
            1: [
              { kind: 'raider', pos: [-2.4, 1.0, 2.5] },
              { kind: 'trooper', pos: [2.4, 1.0, -0.5], elite: 'berserk' },
              { kind: 'trooper', pos: [0, 1.0, -4.0] },
              { kind: 'drone', pos: [0, 5.2, -2.0] },
            ],
            2: [
              { kind: 'raider', pos: [-2.4, 1.0, -16.0], elite: 'berserk' },
              { kind: 'trooper', pos: [2.4, 1.0, -22.0] },
              { kind: 'stalker', pos: [0, 4.2, -26.0] },
              { kind: 'drone', pos: [0, 5.6, -18.5] },
            ],
            3: [
              { kind: 'trooper', pos: [-2.8, 1.0, -40.5], elite: 'aegis' },
              { kind: 'loader', pos: [0, 1.0, -50.5] },
              { kind: 'weaver', pos: [2.8, 1.0, -46.0] },
              { kind: 'drone', pos: [0, 5.4, -42.0] },
            ],
            4: [
              { kind: 'loader', pos: [-3.8, 1.0, -64.0], elite: 'cryo-nova' },
              { kind: 'loader', pos: [3.8, 1.0, -70.0], elite: 'vampiric' },
              { kind: 'weaver', pos: [0, 3.5, -67.0] },
              { kind: 'drone', pos: [0, 6.2, -68.0] },
            ],
            5: [
              { kind: 'boss', pos: [0, 1.0, -92.0] },
              { kind: 'trooper', pos: [-4.2, 1.0, -86.5], elite: 'berserk' },
              { kind: 'weaver', pos: [4.2, 1.0, -95.0] },
              { kind: 'drone', pos: [0, 5.8, -94.0] },
            ],
          }
        : {
            1: [
              { kind: 'raider', pos: [-2.4, 1.0, 2.5] },
              { kind: 'raider', pos: [2.4, 1.0, -1.0] },
              { kind: 'trooper', pos: [0, 1.0, -4.5], elite: this.worldTier >= 2 ? 'aegis' : undefined },
              { kind: 'drone', pos: [0, 5.2, -2.0] },
            ],
            2: [
              { kind: 'trooper', pos: [-2.6, 1.0, -14.0], elite: 'berserk' },
              { kind: 'trooper', pos: [2.6, 1.0, -21.0] },
              { kind: 'stalker', pos: [-6.8, 2.0, -19.0] },
              { kind: 'drone', pos: [2.2, 4.6, -18.0] },
            ],
            3: [
              { kind: 'trooper', pos: [-2.4, 1.0, -40.5], elite: 'aegis' },
              { kind: 'weaver', pos: [2.2, 1.0, -46.5] },
              { kind: 'trooper', pos: [0, 1.0, -52.0] },
              { kind: 'stalker', pos: [0, 4.1, -42.0] },
            ],
            4: [
              { kind: 'loader', pos: [0, 1.0, -64.0], elite: 'cryo-nova' },
              { kind: 'stalker', pos: [2.4, 3.5, -72.0] },
              { kind: 'weaver', pos: [-2.4, 1.0, -75.0] },
              { kind: 'drone', pos: [0, 5.5, -69.0] },
            ],
            5: [
              { kind: 'boss', pos: [0, 1.0, -91.5] },
              { kind: 'trooper', pos: [-3.0, 1.0, -85.0], elite: 'vampiric' },
              { kind: 'trooper', pos: [3.0, 1.0, -95.0] },
              { kind: 'drone', pos: [0, 5.0, -93.0] },
            ],
          };

    const list = squads[carIdx] ?? [];
    for (const item of list) {
      const e = this.spawnEnemy(item.kind, item.pos, item.elite);
      if (item.kind === 'boss') {
        this.trainBossSpawned = true;
        e.name = isFoundry
          ? `熔炉铁骑长 // FOUNDRY WARDEN T${this.worldTier}`
          : `铁轨镇压者 // EXPRESS WARDEN T${this.worldTier}`;
      } else if (item.kind === 'archon') {
        this.trainBossSpawned = true;
        e.name = `轨道猩红执政官 // ORBITAL ARCHON T${this.worldTier}`;
        const boost = 1 + (this.worldTier - 1) * 0.35;
        e.maxShield = Math.round(e.maxShield * 1.15 * boost);
        e.shield = e.maxShield;
        e.maxArmor = Math.round(e.maxArmor * 1.15 * boost);
        e.armor = e.maxArmor;
        e.maxFlesh = Math.round(e.maxFlesh * 1.15 * boost);
        e.flesh = e.maxFlesh;
      }
    }

    // V11.2 Car 4 Signature Mechanic across all 3 Train Routes: 2 Onboard Rift Supply Pylons!
    if (carIdx === 4 && this.riftPylons.length === 0) {
      const pylonHp = Math.round(520 * tierScale * mayhem.enemyHpMult);
      const pCoords: readonly Vec3[] = isOrbital
        ? [
            [-3.2, 3.2, -68.5],
            [3.2, 3.2, -77.5],
          ]
        : isFoundry
          ? [
              [-4.2, 1.0, -61.5],
              [4.2, 1.0, -73.0],
            ]
          : [
              [3.2, 1.0, -63.0],
              [3.2, 3.5, -72.0],
            ];
      this.riftPylons = pCoords.map((pt) => ({
        id: this.nextEntityId++,
        x: pt[0],
        y: pt[1],
        z: pt[2],
        radius: 1.05,
        height: 3.8,
        hp: pylonHp,
        maxHp: pylonHp,
        flash: 0,
        spawnTimer: 6.5,
        active: true,
      }));
      this.pylonsTotal = this.riftPylons.length;
    }

    if (carIdx === 2) {
      // Mid-train supply weapon drop on Car 2 floor (explicit baseY prevents roof capture under enclosed tunnels!)
      const midDrop = this.dropLootAt(
        0,
        -18.5,
        this.wave + 1,
        this.worldTier >= 2 ? 'legendary' : 'epic',
        isOrbital ? 1.6 : 1.0
      );
      this.protectedRewardLootIds.add(midDrop.id);
      this.showBanner(
        isOrbital
          ? '⚡ Car 2 磁浮平车 · 两侧浮翼绕后 · 前方断轨跃迁!'
          : isFoundry
            ? '🔥 Car 2 熔炉隧道 · 滑铲穿激光 · 中段含风险祭坛!'
            : '🚂 Car 2 露天平车 · 两侧护航翼板 + 军械补给',
        isOrbital ? '#00E5FF' : isFoundry ? '#FF5722' : '#FFB900',
        2.2
      );
    } else if (carIdx === 3) {
      this.showBanner(
        isOrbital
          ? '💎 Car 3 天窗金库 · 击杀宝藏狂徒并占满破译信标!'
          : '🔐 Car 3 激光金库 · 占满信标解除车头锁定',
        '#00E5FF',
        2.4
      );
    } else if (carIdx === 4) {
      this.showBanner(
        isFoundry
          ? '🔥 Car 4 双机甲钢桥 · 拆毁 2 座车载供能塔!'
          : '🔮 Car 4 炮塔车厢 · 炸毁 2 座车载供能塔触发电弧震爆!',
        '#B66CFF',
        2.2
      );
    } else if (carIdx === 5) {
      const bossTitle = isOrbital
        ? `轨道猩红执政官 T${this.worldTier}`
        : isFoundry
          ? `熔炉铁骑长 T${this.worldTier} & 双炉心`
          : `铁轨镇压者 T${this.worldTier}`;
      this.showBanner(
        this.trainVaultUnlocked
          ? `⚠ Car 5 决战 · 击溃 ${bossTitle}!`
          : '🔒 引擎仍锁 · 需先占领 Car 3 金库信标',
        '#FF3B30',
        2.4
      );
    }
  }

  private initWorldModeRun(): void {
    const arena = this.getArena();
    const mayhem = this.getMayhemDef();
    this.spawnQueue = [];
    this.waveContract = null;
    this.vaultShrine = null;
    this.vaultBeacon = null;
    this.riftPylons = [];
    this.pylonsTotal = 0;
    this.routeChoices = [];
    this.activeWaveRoute = null;
    this.waveMode = 'exterminate';
    this.objectiveNodes = [];
    this.trainLasers = [];
    this.bossCrystals = [];
    this.bossLaser = null;
    this.mountainStacks = 0;

    if (this.gameMode === 'sky-islands') {
      const tier = Math.max(1, this.worldTier);
      this.wave = Math.max(1, 1 + (tier - 1) * 3);
      const tierScale = 1 + (tier - 1) * 0.48;
      const coreHp = Math.round(1450 * tierScale * mayhem.enemyHpMult);
      this.objectiveNodes = (arena.objectiveSpots ?? []).map((spot) => ({
        id: spot.id,
        kind: spot.kind,
        label: spot.label,
        x: spot.pos[0],
        y: spot.pos[1],
        z: spot.pos[2],
        radius: 1.3,
        height: 3.5,
        hp: coreHp,
        maxHp: coreHp,
        flash: 0,
        active: true,
        completed: false,
        pulse: 0,
      }));
      this.skyBossSpawned = false;
      this.skyReinforceTimer = Math.max(8.5, 12.5 - (tier - 1) * 1.0);

      // NW Island interactive Vault Shrine (Mountain on odd tiers, Blood on even tiers!)
      const shrineKind: 'mountain' | 'blood' = tier % 2 === 1 ? 'mountain' : 'blood';
      this.vaultShrine = {
        id: this.nextEntityId++,
        kind: shrineKind,
        x: -27.0,
        y: 6.6,
        z: -25.0,
        used: false,
        pulse: 0,
      };

      // East High Island Rift Pylon guarding Sky Core #5
      const pylonHp = Math.round(620 * tierScale * mayhem.enemyHpMult);
      this.riftPylons = [
        {
          id: this.nextEntityId++,
          x: 59.0,
          y: 12.6,
          z: -20.0,
          radius: 1.15,
          height: 4.2,
          hp: pylonHp,
          maxHp: pylonHp,
          flash: 0,
          spawnTimer: 5.5,
          active: true,
        },
      ];
      this.pylonsTotal = 1;

      // 5 distinct elite-guarded Sky Core islands + NE Treasure Goblin + central patrols
      const guards: Array<[EnemyKind, Vec3, EliteAffixId?]> = [
        // West Sniper Spire
        ['stalker', [-40, 7.5, 13.0], 'aegis'],
        ['trooper', [-38, 7.5, 2.0]],
        ['drone', [-35, 11.2, 8.0]],
        // East Rift Quarry
        ['weaver', [38, 6.2, 0.0], 'berserk'],
        ['raider', [40, 6.2, 11.0]],
        ['trooper', [34, 6.2, 6.0]],
        // North High Reactor
        ['loader', [0, 9.5, -36.5], 'cryo-nova'],
        ['stalker', [7.5, 9.5, -40.5]],
        ['drone', [-6.5, 13.2, -39.0]],
        // V11 West High Star-Spire (Core #4)
        ['stalker', [-58, 13.2, -21.0], 'vampiric'],
        ['weaver', [-53, 13.2, -29.0]],
        ['drone', [-56, 17.0, -25.0]],
        // V11 East High Rift Obelisk (Core #5 + Pylon)
        ['loader', [54, 12.6, -28.0], 'aegis'],
        ['raider', [58, 12.6, -22.0]],
        ['drone', [55, 16.5, -25.0]],
        // NW & NE Mid-Islands (Shrine guard + Golden Loot Goblin!)
        ['raider', [-25, 6.6, -22.0]],
        ['goblin', [27, 6.6, -24.0]],
        ['trooper', [25, 6.6, -28.0]],
        // Central Patrol
        ['drone', [-12, 9.5, 14]],
        ['drone', [12, 9.5, -14]],
      ];
      for (const [k, pos, affix] of guards) {
        this.spawnEnemy(k, pos, affix);
      }
      this.showBanner(
        `🏝 浮空群岛 TIER ${tier} · 击破 5 枚核心唤出巨像`,
        '#00E5FF',
        2.4
      );
      return;
    }

    if (this.gameMode === 'train-heist') {
      const tier = Math.max(1, this.worldTier);
      this.wave = Math.max(1, 1 + (tier - 1) * 3);
      const tierScale = 1 + (tier - 1) * 0.5;
      const isOrbital = this.arenaId === 'train-orbital';
      const isFoundry = this.arenaId === 'train-foundry';
      const engBaseHp = isFoundry ? 1250 : 1800; // Twin Foundry Cores total 2500 HP
      const engHp = Math.round(engBaseHp * tierScale * mayhem.enemyHpMult);
      this.trainVaultUnlocked = false;
      this.trainBossSpawned = false;
      this.trainVaultWaveSpawned = false;
      this.trainEngineLockTextCd = 0;
      this.trainEscapeMeteorTimer = 999;

      this.objectiveNodes = (arena.objectiveSpots ?? []).map((spot) => ({
        id: spot.id,
        kind: spot.kind,
        label: spot.label,
        x: spot.pos[0],
        y: spot.pos[1],
        z: spot.pos[2],
        radius: spot.kind === 'extract-pod' ? 1.9 : 1.45,
        height: spot.kind === 'extract-pod' ? 3.2 : 3.6,
        hp: spot.kind === 'train-engine' ? engHp : 9999,
        maxHp: spot.kind === 'train-engine' ? engHp : 9999,
        flash: 0,
        active: spot.kind === 'train-engine',
        completed: false,
        pulse: 0,
        locked: spot.kind === 'train-engine',
      }));
      this.trainLasers = (arena.trainLaserSpots ?? []).map((s) => ({
        ...s,
        period: Math.max(2.3, s.period - (tier - 1) * 0.15),
        active: true,
        beamOn: s.phase < s.period * 0.56,
      }));
      // Car 3 Armored Laser Vault Hack Beacon (must reach 100% to unlock Car 5 Engine Core!)
      this.vaultBeacon = {
        x: 0,
        y: isOrbital ? 2.2 : 1.0,
        z: isOrbital ? -47.0 : isFoundry ? -43.5 : -41.5,
        radius: 4.3,
        progress: 0,
        active: true,
        completed: false,
        inside: false,
        pulse: 0,
      };
      // Hellfire Foundry exclusive: Onboard Mountain Risk Shrine in Car 2 tunnel!
      if (isFoundry) {
        this.vaultShrine = {
          id: this.nextEntityId++,
          kind: tier % 2 === 1 ? 'mountain' : 'blood',
          x: 0,
          y: 1.0,
          z: -19.0,
          used: false,
          pulse: 0,
        };
      }
      this.trainActivatedCars.clear();
      this.trainEngineDestroyed = false;
      this.trainEscapeActive = false;
      this.trainEscapeTimer = 0;
      this.spawnTrainCarSquad(1);
      const routeMeta = TRAIN_ROUTE_MAP[this.trainRouteId] ?? TRAIN_ROUTES[0];
      this.showBanner(
        `🚂 ${routeMeta.shortName} T${tier} · 破译 Car 3 金库 → ${isFoundry ? '炸毁双炉心' : '炸车头'} → 撤离`,
        routeMeta.accentHex,
        2.4
      );
      return;
    }

    // speedrun mode (single course or 5-stage RUSH MARATHON)
    if (this.gameMode === 'vertical-tower') {
      this.initVerticalTowerRun();
      return;
    }
    if (this.gameMode === 'extraction-delve') {
      this.initExtractionDelveDepth(1);
      return;
    }
    if (this.gameMode === 'horde-bonk') {
      this.initHordeBonkRun();
      return;
    }
    if (this.gameMode === 'campaign-finale') {
      this.initCampaignFinaleRun();
      return;
    }
    this.initSpeedrunStageEntities(false);
  }

  /** V14 Original Finale Stages 13 (Neon Viaduct), 14 (Orbital Reactor) & 15 (Vault Throne + Zero Reaper) */
  private initCampaignFinaleRun(): void {
    const arena = this.getArena();
    const mayhem = this.getMayhemDef();
    const tier = Math.max(1, this.worldTier);
    const tierScale = 1 + (tier - 1) * 0.26;
    this.waveMode = 'exterminate';
    this.skyBossSpawned = false;
    this.skyReinforceTimer = 9.5;
    this.objectiveNodes = [];
    this.trainLasers = [];
    this.riftPylons = [];
    this.pylonsTotal = 0;

    if (this.arenaId === 'neon-viaduct') {
      this.wave = 12;
      this.trainLasers = (arena.trainLaserSpots ?? []).map((s) => ({
        ...s,
        active: true,
        beamOn: s.phase < s.period * 0.56,
      }));
      const pylonHp = Math.round(720 * tierScale * mayhem.enemyHpMult);
      const viaductPylonSpots: readonly Vec3[] = [
        [-18.0, 3.0, -3.0],
        [18.0, 3.0, -3.0],
        [-11.5, 6.0, -41.0],
        [11.5, 6.0, -41.0],
      ];
      this.riftPylons = viaductPylonSpots.map((pt) => ({
        id: this.nextEntityId++,
        x: pt[0],
        y: pt[1],
        z: pt[2],
        radius: 1.18,
        height: 4.3,
        hp: pylonHp,
        maxHp: pylonHp,
        flash: 0,
        spawnTimer: 6.5,
        active: true,
      }));
      this.pylonsTotal = this.riftPylons.length;

      const guards: Array<[EnemyKind, Vec3, EliteAffixId?]> = [
        ['trooper', [-6.0, 3.0, 6.0]],
        ['raider', [6.0, 3.0, 6.0], 'berserk'],
        ['stalker', [-18.0, 3.0, -2.0], 'aegis'],
        ['weaver', [18.0, 3.0, -2.0]],
        ['loader', [0.0, 3.0, -10.0], 'cryo-nova'],
        ['stalker', [-8.0, 6.0, -34.0]],
        ['weaver', [8.0, 6.0, -34.0], 'vampiric'],
        ['drone', [-5.0, 9.5, -42.0]],
        ['drone', [5.0, 9.5, -42.0]],
      ];
      for (const [k, pos, affix] of guards) {
        this.spawnEnemy(k, pos, affix);
      }
      this.spawnEnemy('boss', [...arena.bossSpawn]);
      this.showBanner('⚡ 终章 I · 霓虹断桥 · 拆毁 4 座裂隙晶塔并清场开启第 14 关大门!', '#D875FF', 2.8);
      return;
    }

    if (this.arenaId === 'orbital-reactor') {
      this.wave = 14;
      const coreHp = Math.round(1650 * tierScale * mayhem.enemyHpMult);
      this.objectiveNodes = (arena.objectiveSpots ?? []).map((spot) => ({
        id: spot.id,
        kind: spot.kind,
        label: spot.label,
        x: spot.pos[0],
        y: spot.pos[1],
        z: spot.pos[2],
        radius: 1.5,
        height: 3.6,
        hp: coreHp,
        maxHp: coreHp,
        flash: 0,
        active: true,
        completed: false,
        pulse: 0,
      }));
      const guards: Array<[EnemyKind, Vec3, EliteAffixId?]> = [
        ['stalker', [0, 7.0, -30.0], 'aegis'],
        ['drone', [-6, 10.5, -33.0]],
        ['loader', [0, 6.5, 30.0], 'cryo-nova'],
        ['weaver', [-30.0, 8.0, 0], 'berserk'],
        ['trooper', [-28.0, 8.0, 4.0]],
        ['stalker', [30.0, 8.0, 0], 'vampiric'],
        ['drone', [28.0, 11.8, -4.0]],
        ['drone', [-19.0, 9.4, -19.0]],
        ['drone', [19.0, 9.4, 19.0]],
      ];
      for (const [k, pos, affix] of guards) {
        this.spawnEnemy(k, pos, affix);
      }
      this.showBanner('☢ 终章 II · 轨道星核 · 0.68×低重击破 4 座外环星核唤醒守卫 Boss!', '#00E5FF', 2.8);
      return;
    }

    // Stage 15: Vault Throne — Original Final Boss Zero Reaper!
    this.wave = 15;
    this.skyBossSpawned = true;
    const vanguard: Array<[EnemyKind, Vec3, EliteAffixId?]> = [
      ['weaver', [-24, 4.0, -6], 'aegis'],
      ['stalker', [24, 4.0, -6], 'vampiric'],
      ['drone', [-12, 6.5, -18]],
      ['drone', [12, 6.5, -18]],
    ];
    for (const [k, pos, affix] of vanguard) {
      this.spawnEnemy(k, pos, affix);
    }
    this.spawnEnemy('reaper', [...arena.bossSpawn]);
    this.showBanner('👑 终章 III · 秘藏终极王座 · 决战全新 Boss「裂隙死神·零号收割者」!', '#FF2D6F', 3.0);
  }

  private initVerticalTowerRun(): void {
    this.wave = this.campaignActive ? 11 : 1;
    this.towerLavaY = TOWER_LAVA_START_Y;
    this.towerHighestFloor = 1;
    this.towerBossSpawned = false;
    this.towerLavaHurtCd = 0;
    this.bossRetrySettlementLocked = false;
    this.introCard = null;
    this.towerBestCache = loadTowerBestRecord();
    this.waveMode = this.towerAdrenalineEnabled ? 'adrenaline' : 'exterminate';
    this.adrenalineTimer = this.towerAdrenalineEnabled ? TOWER_ADRENALINE_MAX_SEC : 0;

    const arena = this.getArena();
    this.objectiveNodes = (arena.objectiveSpots ?? []).map((spot) => ({
      id: spot.id,
      kind: spot.kind,
      label: spot.label,
      x: spot.pos[0],
      y: spot.pos[1],
      z: spot.pos[2],
      radius: 1.6,
      height: 3.2,
      hp: 9999,
      maxHp: 9999,
      flash: 0,
      active: true,
      completed: false,
      pulse: 0,
    }));
    // Populate initial guards across the lower tower tiers (y = 4.5m..44m)
    const lowerPads = arena.enemySpawnPads.filter((p) => p[1] <= 46);
    for (let i = 0; i < lowerPads.length; i++) {
      const p = lowerPads[i];
      const kind: EnemyKind = i % 4 === 0 ? 'drone' : i % 3 === 0 ? 'trooper' : 'raider';
      this.spawnEnemy(kind, [p[0], kind === 'drone' ? p[1] + 2.6 : p[1], p[2]]);
    }
    this.showBanner(
      this.towerAdrenalineEnabled
        ? '🌋 逃生塔启动！3 秒后熔岩上升 · 10s 击杀续命 · 冲上 102m 塔顶！'
        : '🌋 逃生塔启动！3 秒后熔岩上升 · 靠飞索/踩头/飞踢冲上 102m 塔顶！',
      '#FF6A2A',
      2.6
    );
  }

  private initExtractionDelveDepth(depth: number): void {
    const cfg = getDelveDepthConfig(depth);
    this.delveDepth = cfg.depth;
    this.wave = cfg.depth * 2 - 1;
    this.delveRoomCleared = false;
    this.delveExtractActive = false;
    this.delveExtractTimer = 0;
    this.delveExtractSpawnTimer = 0;
    this.enemies = [];
    this.enemyProjectiles = [];
    this.homingMissiles = [];
    this.meteorStrikes = [];
    this.bossCrystals = [];
    this.bossLaser = null;
    this.loots = [];

    const arena = this.getArena();
    this.playerX = arena.playerSpawn[0];
    this.playerY = arena.playerSpawn[1];
    this.playerZ = arena.playerSpawn[2];
    this.playerVx = 0;
    this.playerVy = 0;
    this.playerVz = 0;
    this.invulnTimer = 1.2;

    this.objectiveNodes = (arena.objectiveSpots ?? []).map((spot) => ({
      id: spot.id,
      kind: spot.kind,
      label: spot.label,
      x: spot.pos[0],
      y: spot.pos[1],
      z: spot.pos[2],
      radius: 1.5,
      height: 3.6,
      hp: 9999,
      maxHp: 9999,
      flash: 0,
      active: false,
      completed: false,
      pulse: 0,
      locked: true,
    }));

    const pads = arena.enemySpawnPads;
    for (let i = 0; i < cfg.enemyCount; i++) {
      const p = pads[i % pads.length] ?? [0, 0, -18];
      const roll = this.rng();
      const kind: EnemyKind =
        roll < 0.25 ? 'raider' : roll < 0.5 ? 'trooper' : roll < 0.7 ? 'loader' : roll < 0.86 ? 'stalker' : 'weaver';
      const affix: EliteAffixId | undefined =
        this.rng() < cfg.eliteChance
          ? ELITE_AFFIX_LIST[Math.floor(this.rng() * ELITE_AFFIX_LIST.length) % ELITE_AFFIX_LIST.length]
          : undefined;
      this.spawnEnemy(kind, [p[0] + (this.rng() - 0.5) * 2.2, p[1], p[2] + (this.rng() - 0.5) * 2.2], affix);
    }
    this.triggerStageIntroBriefing();
    if (cfg.hasBoss && cfg.bossKind) {
      this.spawnEnemy(cfg.bossKind, [...arena.bossSpawn]);
    }
    this.showBanner(
      `🔐 ${cfg.title} · 清场后抉择【绿舱撤离】或【红门深潜】`,
      cfg.hasBoss ? '#FF4D6D' : '#35F2A1',
      2.5
    );
  }

  private initHordeBonkRun(): void {
    this.wave = 1;
    this.hordeTimeLeft = HORDE_DURATION_SEC;
    this.hordeLevel = 1;
    this.hordeXp = 0;
    this.hordeXpNext = getHordeXpForLevel(1);
    this.hordeSpawnTimer = 0.2;
    this.hordeOrbitalRanks = defaultHordeOrbitalRanks();
    this.hordeOrbitalRanks['orbit-blades'] = 1; // Instant taste of orbital blades from second 1!
    this.xpGems = [];
    this.orbitalBlades = [];
    this.autoDrones = [];
    this.hordeOrbitAngle = 0;
    this.hordeBladeHitCds.clear();
    this.hordeOrbitalStrikeTimer = 3.0;
    this.hordeBoss3MinSpawned = false;
    this.hordeBossFinalSpawned = false;
    this.hordeBestKills = loadHordeBestKills();
    this.syncHordeOrbitals();

    // Seed initial pack around perimeter
    const pads = this.getArena().enemySpawnPads;
    for (let i = 0; i < 8; i++) {
      const p = pads[i % pads.length] ?? [0, 0, -24];
      this.spawnEnemy(i % 3 === 0 ? 'trooper' : 'raider', [p[0], p[1], p[2]]);
    }
    this.showBanner('⚡ 3D 割草潮汐开战！5 分钟生存 · 吃经验晶块进化 4 大自动副武器！', '#D875FF', 2.5);
  }

  private initSpeedrunStageEntities(isRushTransition: boolean): void {
    const arena = this.getArena();
    this.wave = 1;
    this.enemies = [];
    this.enemyProjectiles = [];
    this.tracers = [];
    this.rings = [];
    this.particles = [];
    this.floatingTexts = [];
    this.targetDamageAccumMap.clear();
    this.damageIndicators = [];
    this.thrownWeapons = [];
    this.activeGrenades = [];
    this.resetJiahaoState();
    this.singularities = [];
    this.singularityPulledIds.clear();
    this.homingMissiles = [];
    this.meteorStrikes = [];
    this.swordWaves = [];
    this.energyOrbs = [];
    this.vaultCoins = [];
    this.parriedProjectiles = [];
    this.microMissiles = [];
    this.hazardPools = [];
    this.bossCrystals = [];
    this.bossLaser = null;
    this.grappleBeam = null;
    this.activeBarrier = null;
    this.speedrunSurgeTimer = 0;

    this.speedrunKitIdx = 0;
    this.resetJiahaoState();
    this.weapons =
      this.hunterId === 'jiahao'
        ? [createJiahaoAwm(3)]
        : [
            this.spawnSpeedrunSoulWeapon('carbine'),
            this.spawnSpeedrunSoulWeapon('scatter'),
            this.spawnSpeedrunSoulWeapon('sidearm'),
          ];
    this.activeSlot = 0;
    this.lastGunSlot = 0;
    this.reloading = false;
    this.reloadTimer = 0;
    this.swapTimer = 0;
    this.pendingSlot = null;
    this.knifeDrawTimer = 0;
    this.knifeHolsterGraceTimer = 0;
    this.weaponTwitchTimer = 0;
    this.weaponDrawTimer = 0;
    this.quickSwitchStreak = 0;
    this.quickSwitchStreakTimer = 0;
    this.cancelInspect();
    this.speedrunTimerSec = 0;
    this.speedrunBestCache = loadSpeedrunRecords()[this.speedrunCourseId] ?? null;
    this.speedrunCheckpointPos = [...arena.playerSpawn];
    this.speedrunCheckpointYaw = 0;
    this.speedrunCheckpointIndex = 0;
    this.speedrunCheckpointsTotal = (arena.objectiveSpots ?? []).filter((s) => s.kind === 'checkpoint').length;
    if (isRushTransition) {
      this.speedrunStageStartRushSec = this.speedrunRushElapsedSec;
    } else {
      this.speedrunRespawns = 0;
      this.speedrunStageStartRushSec = 0;
    }

    if (isRushTransition) {
      this.playerX = arena.playerSpawn[0];
      this.playerY = arena.playerSpawn[1];
      this.playerZ = arena.playerSpawn[2];
      this.playerVx = 0;
      this.playerVy = 0;
      this.playerVz = 0;
      this.yaw = 0;
      this.pitch = 0;
      this.eyeHeight = PLAYER_EYE_STAND;
      this.grounded = true;
      this.doubleJumpAvailable = true;
      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;
      this.isSliding = false;
      this.isCrouching = false;
      this.slideJumpBoostTimer = 0;
      this.bhopGraceTimer = 0;
      this.camStepOffsetY = 0;
      this.hp = this.maxHp;
      this.shield = this.mods.shieldLockedZero ? 0 : this.maxShield;
      this.grappleCooldown = 0;
      this.dashCooldown = 0;
      this.spawnCrates();
      this.spawnJumpPads();
      this.spawnGrappleAnchors();
    }

    const targets = arena.speedrunTargets ?? [];
    this.speedrunTargetsTotal = targets.length;
    for (const t of targets) {
      const e = this.spawnEnemy(t.kind, t.pos, t.eliteAffix);
      // Crisp arcade speedrun HP tuning so rapid soul-gun chains & headshots achieve ACE / DEV par smoothly!
      e.shield = Math.round(e.shield * 0.5);
      e.maxShield = e.shield;
      e.armor = Math.round(e.armor * 0.5);
      e.maxArmor = e.armor;
      e.flesh = Math.max(45, Math.round(e.flesh * 0.56));
      e.maxFlesh = e.flesh;
    }

    this.objectiveNodes = (arena.objectiveSpots ?? []).map((spot) => ({
      id: spot.id,
      kind: spot.kind,
      label: spot.label,
      x: spot.pos[0],
      y: spot.pos[1],
      z: spot.pos[2],
      radius: spot.kind === 'checkpoint' ? 2.6 : 2.3,
      height: spot.kind === 'checkpoint' ? 1.8 : 3.6,
      hp: 9999,
      maxHp: 9999,
      flash: 0,
      active: true,
      completed: false,
      pulse: 0,
    }));
    this.trainLasers = (arena.trainLaserSpots ?? []).map((s) => ({
      ...s,
      active: true,
      beamOn: s.phase < s.period * 0.56,
    }));
    const courseMeta = SPEEDRUN_COURSE_MAP[this.speedrunCourseId];
    if (this.campaignActive) {
      const stage = CAMPAIGN_STAGES[this.campaignStageIndex];
      this.showBanner(
        `🏆 战役 ${stage.index}/${CAMPAIGN_STAGES.length} · ${courseMeta.name} (${targets.length} 目标)`,
        courseMeta.accentHex,
        2.0
      );
    } else if (this.speedrunRushActive) {
      const stageNum = this.speedrunRushStageIndex + 1;
      const prefix = isRushTransition
        ? `🔥 RUSH ${stageNum}/${SPEEDRUN_COURSES.length}`
        : `🔥 连闯 RUSH 1/${SPEEDRUN_COURSES.length}`;
      this.showBanner(
        `${prefix} · ${courseMeta.name} (${targets.length} 目标)`,
        courseMeta.accentHex,
        2.0
      );
    } else {
      this.showBanner(
        `⚡ ${courseMeta.name} · 清空 ${targets.length} 目标冲入金门`,
        courseMeta.accentHex,
        2.0
      );
    }
    this.triggerStageIntroBriefing();
  }

  /** V11/V11.2 Endless Tier Escalation for Sky Islands & Train Heist (Train automatically rotates to next distinct Express Route!) */
  public continueNextWorldTier(): boolean {
    if (this.gameMode !== 'sky-islands' && this.gameMode !== 'train-heist') return false;
    this.worldTier += 1;
    if (this.gameMode === 'train-heist') {
      const curIdx = TRAIN_ROUTES.findIndex((r) => r.id === this.trainRouteId);
      const nextRoute = TRAIN_ROUTES[(curIdx + 1) % TRAIN_ROUTES.length]?.id ?? 'train-heist';
      this.trainRouteId = nextRoute;
      this.startArenaId = nextRoute;
      this.arenaId = nextRoute;
      setActiveArena(nextRoute);
    }
    const arena = this.getArena();
    this.playerX = arena.playerSpawn[0];
    this.playerY = arena.playerSpawn[1];
    this.playerZ = arena.playerSpawn[2];
    this.skyLastSafePos = [...arena.playerSpawn];
    this.skyLastSafeYaw = 0;
    this.playerVx = 0;
    this.playerVy = 0;
    this.playerVz = 0;
    this.yaw = 0;
    this.pitch = 0;
    this.eyeHeight = PLAYER_EYE_STAND;
    this.grounded = true;
    this.doubleJumpAvailable = true;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.isSliding = false;
    this.isCrouching = false;
    this.slideJumpBoostTimer = 0;
    this.bhopGraceTimer = 0;
    this.camStepOffsetY = 0;
    this.hp = this.maxHp;
    this.shield = this.mods.shieldLockedZero ? 0 : this.maxShield;
    this.invulnTimer = 0.8;
    this.ffylActive = false;
    this.ffylTimeLeft = 0;
    this.grappleCooldown = 0;
    this.dashCooldown = 0;
    this.grenadeCooldown = 0;
    this.novaCooldown = 0;
    this.actionSkillActive = false;
    this.actionSkillRemaining = 0;
    this.runElapsedSec = 0;
    this.victorySummary = null;
    this.resetJiahaoState();
    this.clearCameraFeedback();

    // Clear transient battlefield entities while keeping player's entire build & arsenal!
    this.enemies = [];
    this.loots = [];
    this.protectedRewardLootIds.clear();
    this.vampiricProjectileOwner.clear();
    this.mines = [];
    this.thrownWeapons = [];
    this.grappleBeam = null;
    this.activeGrenades = [];
    this.resetJiahaoState();
    this.singularities = [];
    this.singularityPulledIds.clear();
    this.homingMissiles = [];
    this.meteorStrikes = [];
    this.activeBarrier = null;
    this.swordWaves = [];
    this.energyOrbs = [];
    this.bossCrystals = [];
    this.bossLaser = null;
    this.enemyProjectiles = [];
    this.tracers = [];
    this.rings = [];
    this.particles = [];
    this.floatingTexts = [];
    this.targetDamageAccumMap.clear();
    this.damageIndicators = [];
    this.vaultCoins = [];
    this.parriedProjectiles = [];
    this.hazardPools = [];
    this.microMissiles = [];
    this.keys.clear();
    this.fireHeld = false;
    this.clearTriggerFlow();
    this.adsHeld = false;
    this.tacticalStanceHeld = false;
    this.tacticalStanceToggled = false;
    // Refill magazines cleanly
    for (const w of this.weapons) {
      w.ammo = w.magSize;
    }
    this.reloading = false;
    this.reloadTimer = 0;

    this.phase = 'playing';
    this.bossRetrySettlementLocked = false;
    this.introCard = null;
    this.spawnCrates();
    this.spawnJumpPads();
    this.spawnGrappleAnchors();
    this.initTerminals();
    this.initWorldModeRun();
    this.triggerStageIntroBriefing();
    this.sound.playStyleRankUp();
    this.requestPointerLock();
    this.emitHud(true);
    return true;
  }

  public setGrenadeMod(mod: GrenadeModId): void {
    if (!(mod in GRENADE_MOD_MAP)) return;
    this.grenadeMod = mod;
    this.grenadeMaxCooldown = this.getEffectiveGrenadeCooldown();
    this.emitHud(true);
  }

  public setCrosshairPrefs(prefs: CrosshairPrefs): void {
    this.crosshairPrefs = {
      ...prefs,
      thickness: clamp(Number(prefs.thickness.toFixed(1)), 1.5, 4),
    };
    saveCrosshairPrefs(this.crosshairPrefs);
    this.emitHud(true);
  }

  public resetCrosshairPrefs(): void {
    this.crosshairPrefs = { ...DEFAULT_CROSSHAIR_PREFS };
    saveCrosshairPrefs(this.crosshairPrefs);
    this.emitHud(true);
  }

  public setMayhemLevel(level: MayhemLevel): void {
    const clamped = clamp(Math.floor(level), 0, 5) as MayhemLevel;
    this.mayhemLevel = clamped;
    this.grenadeMaxCooldown = this.getEffectiveGrenadeCooldown();
    this.emitHud(true);
  }

  public setDailySeedEnabled(enabled: boolean): void {
    this.dailySeedEnabled = Boolean(enabled);
    this.dailySeed = this.dailySeedEnabled ? getDailySeedString() : null;
    this.emitHud(true);
  }

  public setMasterVolume(vol: number): void {
    this.masterVolume = clamp(vol, 0, 1);
    this.sound.setMasterVolume(this.masterVolume);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(VOLUME_KEY, String(this.masterVolume));
      } catch {
        // Ignore storage errors
      }
    }
    this.emitHud(true);
  }

  public setJiahaoVoicesEnabled(enabled: boolean): void {
    this.sound.setJiahaoVoicesEnabled(Boolean(enabled));
  }

  private syncEffectiveSfxProfile(): void {
    // Keep Hunter Jiahao on the 'realistic' SFX profile (AWM room reverb, C4 filter/reverb & combat feel)
    // while standard hunters default to 'realistic' (V13.3 4-mic CC0 firearms) and follow user Audio settings.
    this.sound.setSfxProfile(this.hunterId === 'jiahao' ? 'realistic' : this.userSfxProfile);
  }

  public setSfxProfile(profile: SfxProfileId): void {
    this.userSfxProfile = profile === 'realistic' ? 'realistic' : 'classic';
    this.syncEffectiveSfxProfile();
  }

  public getSfxProfile(): SfxProfileId {
    return this.sound.getSfxProfile();
  }

  /** Instant audio preview when switching SFX profile in Audio settings */
  public previewSfxProfile(profile: SfxProfileId): void {
    this.userSfxProfile = profile === 'realistic' ? 'realistic' : 'classic';
    this.sound.setSfxProfile(this.userSfxProfile);
    this.sound.unlock();
    this.sound.playShoot('carbine', 'kinetic');
    this.syncEffectiveSfxProfile();
  }

  public setJiahaoAutoDragonStep(enabled: boolean): void {
    const next = Boolean(enabled);
    this.jiahaoAutoDragonStep = next;
    this.autoDragonStepTimer = 0;
    if (!next && this.autoDragonProneActive) {
      this.isProne = false;
      this.autoDragonProneActive = false;
      this.jiahaoProneHoldTimer = 0;
    }
    this.emitHud(true);
  }

  public toggleJiahaoAutoDragonStep(): boolean {
    const next = !this.jiahaoAutoDragonStep;
    this.setJiahaoAutoDragonStep(next);
    if (this.hunterId === 'jiahao' && this.phase === 'playing') {
      this.showBanner(
        next ? '🐉 龙游步自动走路：开 [Alt]' : '🚶 龙游步自动走路：关 [Alt]',
        next ? '#22E58A' : '#A6ADC8',
        1.15
      );
    }
    return next;
  }

  public setJiahaoMissPenaltyMode(mode: JiahaoMissPenaltyMode): void {
    if (mode !== 'off' && mode !== 'light' && mode !== 'escalating' && mode !== 'classic') return;
    this.jiahaoMissPenaltyMode = mode;
    if (mode !== 'escalating') {
      this.jiahaoMissStreak = 0;
    }
    if (mode === 'off') {
      this.activeGrenades = this.activeGrenades.filter((g) => !g.isFootSelfC4);
      this.syncJiahaoFootC4Summary();
    }
    this.emitHud(true);
  }

  public setKillBroadcastEnabled(enabled: boolean): void {
    this.killBroadcastEnabled = Boolean(enabled);
    if (!this.killBroadcastEnabled) {
      if (this.comicCallout && !this.comicCallout.text.startsWith('⚠')) {
        this.comicCallout = null;
      }
      if (
        this.bannerTimer > 0 &&
        this.bannerText &&
        /DOUBLE KILL|TRIPLE KILL|MEGA KILL|ULTRA KILL|VAULT GODLIKE/.test(this.bannerText)
      ) {
        this.bannerTimer = 0;
        this.bannerText = null;
      }
      this.emitHud(true);
    }
  }

  public setMusicVolume(vol: number): void {
    this.musicVolume = clamp(Number.isFinite(vol) ? vol : 0.68, 0, 1);
    saveMusicVolumePref(this.musicVolume);
    this.sound.setMusicVolume(this.musicVolume);
    this.emitHud(true);
  }

  public setMusicSelection(sel: MusicSelectionId): void {
    this.musicSelection = sel;
    saveMusicSelectionPref(sel);
    if (sel === 'off') {
      this.sound.stopMusicFadeOut();
      this.musicPlayingActive = false;
      this.musicNextStepAudioTime = null;
    } else {
      const target = sel === 'auto' ? this.resolveAutoMusicTrack() : sel;
      if (target !== this.activeMusicTrackId) {
        this.sound.stopMusicFadeOut(0.075);
        this.musicNextStepAudioTime = null;
        this.activeMusicTrackId = target;
        // Start newly picked manual tracks cleanly from Bar 0 Intro when outside active rhythm play
        if (sel !== 'auto' && (this.phase !== 'playing' || !this.rhythmMode)) {
          this.beatClock = 0;
          this.beatLastRewardedIdx = -1;
        }
      }
    }
    this.musicStepIndex = -1;
    this.emitHud(true);
  }

  public getActiveMusicTrackId(): MusicTrackId {
    return this.activeMusicTrackId;
  }

  public getActiveMusicBpm(): number {
    return getMusicTrackMeta(this.activeMusicTrackId).bpm;
  }

  public resolveAutoMusicTrack(): MusicTrackId {
    if (this.phase === 'title') return 'lobby-horizon';
    if (this.gameMode === 'campaign-finale') return 'kairos-finale';
    const hasLiveBoss = this.enemies.some((e) => (e.kind === 'boss' || e.kind === 'archon') && !e.dead);
    if (hasLiveBoss || this.trainEscapeActive) {
      return 'boss-overlord';
    }
    if (this.gameMode === 'vertical-tower') return 'tower-ascension';
    if (this.gameMode === 'extraction-delve') return 'delve-noir';
    if (this.gameMode === 'horde-bonk') return 'jade-blade';
    if (this.gameMode === 'speedrun') return 'speedrun-hyper';
    if (this.gameMode === 'train-heist') {
      if (this.trainRouteId === 'train-heist') return 'train-desperado';
      if (this.trainRouteId === 'train-orbital') return 'orbital-drift';
      return 'foundry-overdrive';
    }
    if (this.gameMode === 'sky-islands') return 'sky-aurora';
    if (this.arenaId === 'citadel') return 'citadel-industrial';
    return 'plaza-synthwave';
  }

  private syncActiveMusicTrack(preserveBeatPhase = true): void {
    if (this.musicSelection === 'off') return;
    const targetTrack: MusicTrackId =
      this.musicSelection === 'auto' ? this.resolveAutoMusicTrack() : this.musicSelection;
    if (targetTrack === this.activeMusicTrackId) return;
    this.sound.stopMusicFadeOut(0.075);
    this.musicNextStepAudioTime = null;
    const oldBeatSec = 60 / this.getActiveMusicBpm();
    this.activeMusicTrackId = targetTrack;
    const newBeatSec = 60 / this.getActiveMusicBpm();
    if (preserveBeatPhase && oldBeatSec > 0 && newBeatSec > 0) {
      this.beatClock = this.beatClock * (newBeatSec / oldBeatSec);
      const newStep16Sec = newBeatSec / 4;
      this.musicStepIndex = Math.floor(this.beatClock / newStep16Sec);
      this.beatLastRewardedIdx = Math.round(this.beatClock / newBeatSec) - 1;
    } else {
      this.musicStepIndex = -1;
      this.beatLastRewardedIdx = -1;
    }
  }

  public upgradeMetaRank(field: MetaRankField): boolean {
    const def = META_RANK_DEFS.find((d) => d.field === field);
    if (!def) return false;
    const curLvl = this.meta.ranks[field] ?? 0;
    if (curLvl >= def.maxLevel) return false;
    const cost = getMetaRankUpgradeCost(field, curLvl);
    if (this.meta.vaultShards < cost) return false;

    this.meta.vaultShards -= cost;
    this.meta.ranks[field] = curLvl + 1;
    this.persistMeta();
    this.sound.playSalvage();
    this.emitHud(true);
    return true;
  }

  public resetMetaRanks(): void {
    let refunded = 0;
    for (const def of META_RANK_DEFS) {
      const curLvl = this.meta.ranks[def.field] ?? 0;
      for (let l = 0; l < curLvl; l++) {
        refunded += getMetaRankUpgradeCost(def.field, l);
      }
      this.meta.ranks[def.field] = 0;
    }
    if (refunded > 0) {
      this.meta.vaultShards += refunded;
      this.persistMeta();
      this.sound.playSwap();
    }
    this.emitHud(true);
  }

  public upgradeJiahaoMetaRank(field: JiahaoMetaRankField): boolean {
    const def = JIAHAO_META_RANK_DEFS.find((d) => d.field === field);
    if (!def) return false;
    const curLvl = this.meta.jiahaoRanks?.[field] ?? 0;
    if (curLvl >= def.maxLevel) return false;
    const cost = getJiahaoMetaRankUpgradeCost(field, curLvl);
    if (this.meta.vaultShards < cost) return false;

    this.meta.vaultShards -= cost;
    this.meta.jiahaoRanks[field] = curLvl + 1;
    this.persistMeta();
    this.sound.playSalvage();
    this.emitHud(true);
    return true;
  }

  public resetJiahaoMetaRanks(): void {
    let refunded = 0;
    for (const def of JIAHAO_META_RANK_DEFS) {
      const curLvl = this.meta.jiahaoRanks?.[def.field] ?? 0;
      for (let l = 0; l < curLvl; l++) {
        refunded += getJiahaoMetaRankUpgradeCost(def.field, l);
      }
      this.meta.jiahaoRanks[def.field] = 0;
    }
    if (refunded > 0) {
      this.meta.vaultShards += refunded;
      this.persistMeta();
      this.sound.playSwap();
    }
    this.emitHud(true);
  }

  private recomputeJiahaoAwmScore(w: WeaponItem): void {
    const rarityMeta = RARITY_TABLE[w.rarity];
    w.itemScore = Math.round(
      w.damage * w.pellets * w.fireRate * (1 + w.critChance * (w.critMult - 1)) * 0.45 +
        rarityMeta.pips * 52 +
        55 +
        (this.jiahaoAwmTier - 1) * 18 +
        this.jiahaoAwmOverclocks * 24
    );
  }

  /** V12.4 Hunter Jiahao In-Run AWM Evolution: salvage weapons, headshot kills, boss/core breaks & parries evolve AWM Tier 1..10 + Overclocks! */
  public grantJiahaoAwmXp(rawXp: number, sourceLabel?: string): boolean {
    if (this.hunterId !== 'jiahao' || this.gameMode === 'speedrun' || rawXp <= 0) return false;
    const dragonRank = this.getJiahaoMetaRank('dragonParry');
    const gain = Math.max(1, Math.round(rawXp * (1 + dragonRank * 0.08)));
    this.jiahaoAwmXp += gain;

    let evolved = false;
    let latestMilestone = null as (typeof JIAHAO_AWM_MILESTONES)[number] | null;
    let overclocksAdded = 0;

    while (this.jiahaoAwmXp >= getJiahaoAwmXpForTier(this.jiahaoAwmTier)) {
      const need = getJiahaoAwmXpForTier(this.jiahaoAwmTier);
      this.jiahaoAwmXp -= need;
      const awm = this.weapons[0];
      if (this.jiahaoAwmTier < JIAHAO_AWM_MAX_TIER) {
        this.jiahaoAwmTier += 1;
        evolved = true;
        if (awm && awm.isAwm) {
          awm.level = Math.max(awm.level, this.jiahaoAwmTier);
          // V13.1 Controlled linear tier scaling (T1=245 -> T8=494 -> T10=565) instead of compounding 1.12^k blowup!
          awm.damage = Math.max(awm.damage + 14, Math.round(245 * (1 + (this.jiahaoAwmTier - 1) * 0.145)));
          awm.critChance = Math.min(0.55, Number((awm.critChance + 0.012).toFixed(3)));
          awm.fireRate = Math.min(1.22, Number((0.95 + (this.jiahaoAwmTier - 1) * 0.025).toFixed(2)));
          if (this.jiahaoAwmTier === 2) {
            awm.pierce += 1;
          }
          awm.magSize = 999;
          awm.ammo = 999;
          this.recomputeJiahaoAwmScore(awm);
        }
        const ms = JIAHAO_AWM_MILESTONES.find((m) => m.tier === this.jiahaoAwmTier);
        if (ms) {
          latestMilestone = ms;
        }
      } else {
        this.jiahaoAwmOverclocks += 1;
        overclocksAdded += 1;
        evolved = true;
        if (awm && awm.isAwm) {
          // V13.1 Capped linear overclock (+16/stack up to 725 ceiling, zero infinite exponential bloat)
          awm.damage = Math.min(725, awm.damage + 16);
          awm.magSize = 999;
          awm.ammo = 999;
          this.recomputeJiahaoAwmScore(awm);
        }
      }
    }

    if (evolved && this.phase === 'playing') {
      const awm = this.weapons[0];
      this.sound.playWeaponForge();
      this.spawnRing(this.playerX, this.playerY + 0.4, this.playerZ, [0.13, 0.94, 0.58], 4.8);
      this.spawnBurst(this.playerX, this.playerY + 1.1, this.playerZ, [0.13, 0.94, 0.58], 24);
      if (latestMilestone) {
        this.pushText(
          this.playerX,
          this.playerY + 2.0,
          this.playerZ,
          `🐉 AWM ${latestMilestone.code}!`,
          '#22E58A',
          22,
          true,
          false,
          undefined,
          'callout'
        );
        this.showBanner(
          `🐉 AWM 淬炼升至 T${this.jiahaoAwmTier} · 解锁【${latestMilestone.name}】：${latestMilestone.desc}`,
          '#22E58A',
          3.2
        );
      } else if (overclocksAdded > 0) {
        this.pushText(
          this.playerX,
          this.playerY + 2.0,
          this.playerZ,
          `🐉 AWM 超频 +${this.jiahaoAwmOverclocks}!`,
          '#22E58A',
          22,
          true,
          false,
          undefined,
          'callout'
        );
        this.showBanner(
          `🐉 AWM 超频淬炼 +${this.jiahaoAwmOverclocks}（当前单发伤害 ${awm?.damage ?? 0}）!`,
          '#22E58A',
          2.4
        );
      } else {
        this.pushText(
          this.playerX,
          this.playerY + 1.9,
          this.playerZ,
          `🐉 AWM 升阶 T${this.jiahaoAwmTier}!`,
          '#22E58A',
          21,
          true,
          false,
          undefined,
          'callout'
        );
        this.showBanner(
          `🐉 AWM 游龙淬炼升至 T${this.jiahaoAwmTier}${sourceLabel ? `（${sourceLabel}）` : ''} · 伤害 ${awm?.damage ?? 0} · 射速 ${awm?.fireRate ?? 0}/s`,
          '#22E58A',
          2.3
        );
      }
      this.emitHud();
    }
    return evolved;
  }

  private grantVaultShards(amount: number): void {
    const routeMult =
      this.phase === 'playing' && this.activeWaveRoute?.bonus === 'double-shards' ? 2 : 1;
    const add = Math.max(0, Math.round(amount * routeMult));
    if (add <= 0) return;
    this.runShardsEarned += add;
    this.meta.vaultShards += add;
    this.meta.totalShardsEarned += add;
    this.persistMeta();
  }

  private discoverLegendary(legendaryId?: LegendaryEffectId): void {
    if (!legendaryId || !(legendaryId in NAMED_LEGENDARY_MAP)) return;
    if (!this.meta.discoveredLegendaries.includes(legendaryId)) {
      this.meta.discoveredLegendaries = [...this.meta.discoveredLegendaries, legendaryId];
      if (!this.newCodexDiscoveries.includes(legendaryId)) {
        this.newCodexDiscoveries.push(legendaryId);
      }
      this.persistMeta();
      this.evaluateAchievements();
    }
  }

  private evaluateAchievements(): void {
    const checks: { id: string; ok: boolean }[] = [
      { id: 'first-blood', ok: this.kills >= 15 },
      { id: 'style-sss', ok: this.styleRank === 'SSS' || this.maxStyleRankRun === 'SSS' },
      { id: 'goblin-slayer', ok: this.runGoblinKills >= 1 },
      { id: 'boss-breaker', ok: this.runBossCrystalKills >= 1 },
      { id: 'reaction-master', ok: this.runReactions >= 6 },
      { id: 'perfect-hands', ok: this.runPerfectReloads >= 5 },
      { id: 'codex-collector', ok: this.meta.discoveredLegendaries.length >= 5 },
      { id: 'mayhem-survivor', ok: this.meta.highestMayhemCleared >= 3 },
      { id: 'aerial-grapple', ok: this.runGrappleAirKills >= 1 },
      { id: 'citadel-conqueror', ok: this.runArchonKills >= 1 },
    ];
    let changed = false;
    for (const c of checks) {
      if (c.ok && !this.meta.achievements.includes(c.id)) {
        this.meta.achievements = [...this.meta.achievements, c.id];
        changed = true;
        const def = ACHIEVEMENTS.find((a) => a.id === c.id);
        if (def && this.phase === 'playing') {
          this.showBanner(`🏆 成就解锁：${def.title}（${def.desc}）`, '#FFB900', 2.8);
        }
      }
    }
    if (changed) {
      this.persistMeta();
    }
  }

  private getKnifeDrawDuration(skin: KnifeSkinId, _style: 'snap' | 'toss' = 'toss'): number {
    // snap（枪→刀快拔）与 toss（换皮/技能展示）统一采用 4 整圈旋转切出时序（切出后续转 ≥3 圈）
    return KNIFE_SNAP_DRAW[skin].duration;
  }

  private startKnifeDrawFlourish(
    skin: KnifeSkinId = this.knifeSkin,
    playAudio = true,
    style: 'snap' | 'toss' = 'toss'
  ): void {
    this.knifeDrawSeq = (this.knifeDrawSeq + 1) % 10000;
    this.knifeDrawVariant = this.knifeDrawSeq % 2 === 0 ? 1 : 0;
    this.knifeDrawStyle = style;
    const dur = this.getKnifeDrawDuration(skin, style);
    // snap 与 toss 共用 KNIFE_SNAP_DRAW[skin].lockSec，确保画面咬合帧、镜头微冲击与音频锁定音精确同帧
    this.knifeDrawLockSec = KNIFE_SNAP_DRAW[skin].lockSec;
    this.knifeDrawLockPunched = false;
    this.knifeHolsterGraceTimer = 0;
    this.knifeDrawDuration = dur;
    this.knifeDrawTimer = dur;
    this.meleeSwingTimer = 0;
    this.meleeSwingHeavy = false;
    this.meleeComboStep = 0;
    this.meleeNextComboStep = 0;
    this.meleeComboResetTimer = 0;
    this.camPunchRoll = clamp(this.camPunchRoll + 0.003, -0.055, 0.055);
    if (playAudio) {
      this.sound.playKnifeDraw(skin, this.knifeDrawVariant, style, this.knifeDrawLockSec);
    }
  }

  public setKnifeSkin(skin: KnifeSkinId, playSwapDip = true): void {
    if (!VALID_KNIFE_SKINS.includes(skin)) return;
    this.knifeSkin = skin;
    this.meleeSwingTimer = 0;
    this.meleeSwingHeavy = false;
    this.meleeComboStep = 0;
    this.meleeNextComboStep = 0;
    this.meleeComboResetTimer = 0;
    this.knifeDrawTimer = 0;
    if (this.inspectKind !== 'weapon') {
      this.cancelInspect();
    }
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(KNIFE_SKIN_KEY, skin);
      } catch {
        // Ignore storage errors
      }
    }
    if (this.phase === 'playing' && this.isKnifeActive()) {
      this.cancelInspect();
      this.knifeHolsterGraceTimer = 0;
      if (playSwapDip) {
        this.swapTimer = 0;
        this.startKnifeDrawFlourish(skin, true);
      } else {
        this.sound.playKnifeDraw(skin);
      }
    }
    this.emitHud(true);
  }

  public cycleKnifeSkin(): KnifeSkinId {
    const idx = VALID_KNIFE_SKINS.indexOf(this.knifeSkin);
    const next = VALID_KNIFE_SKINS[(idx + 1) % VALID_KNIFE_SKINS.length];
    this.setKnifeSkin(next, false);
    const meta = KNIFE_SKIN_MAP[next];
    const kInsp = formatKeyCode(this.controlPrefs.keybinds.inspect);
    this.showBanner(`◆ 切换刀皮：${meta.name}（按 ${kInsp} 炫技检视）`, meta.accentHex, 2.0);
    if (this.phase === 'playing' && this.isKnifeActive()) {
      this.swapTimer = 0;
      this.knifeHolsterGraceTimer = 0;
      this.knifeDrawTimer = 0;
      this.triggerInspect();
    }
    return next;
  }

  private cancelInspect(): void {
    if (this.inspectTimer > 0 || this.inspectBanner || this.inspectChainCount > 0) {
      this.inspectTimer = 0;
      this.inspectKind = 'none';
      this.inspectBanner = null;
      this.inspectChainCount = 0;
    }
    this.cancelJiahaoEmote();
  }

  /** V13.1 Pure-cosmetic Jiahao emote cancel (zero combat interruption delay) */
  public cancelJiahaoEmote(): void {
    if (this.jiahaoEmoteKind !== 'none' || this.jiahaoEmoteTimer > 0) {
      this.jiahaoEmoteKind = 'none';
      this.jiahaoEmoteTimer = 0;
      this.jiahaoEmoteSfxMask = 0;
      this.jiahaoEmoteBottleReleased = false;
      this.unlockedOrbitDragging = false;
      this.unlockedOrbitDragged = false;
      this.emitHud();
    }
  }

  /** V13.1 Orbit third-person camera around Weilong without altering true player aim yaw/pitch */
  public orbitJiahaoEmoteCamera(dx: number, dy: number, sensMult = 1.15): boolean {
    if (this.phase !== 'playing' || this.jiahaoEmoteKind !== 'iced-tea-shot' || this.jiahaoEmoteTimer <= 0) {
      return false;
    }
    const cdx = clamp(Number.isFinite(dx) ? dx : 0, -180, 180);
    const cdy = clamp(Number.isFinite(dy) ? dy : 0, -180, 180);
    const sens = Math.max(0.0022, this.sensitivity) * sensMult;
    this.jiahaoEmoteCamYawOffset += cdx * sens;
    this.jiahaoEmoteCamPitch = clamp(this.jiahaoEmoteCamPitch - cdy * sens, -0.82, 0.38);
    return true;
  }

  /**
   * V13.1 Hunter Jiahao (威龙) Pure-Cosmetic Emotes:
   * - 'thumbs-down' ([2] slot2): direct 1st-person downward thumb stamp (no upward flip) + double downward jab + comic '逊!'
   * - 'iced-tea-shot' ([4] slot4): 360-deg orbitable 3rd-person Weilong chug + athletic jump-shot tossing a real 3D bouncing PET bottle
   * Strictly cosmetic: zero HP/shield/speed/damage/style/voice mutation, and never alters activeSlot.
   */
  public triggerJiahaoEmote(kind: Exclude<JiahaoEmoteKind, 'none'>): boolean {
    if (this.hunterId !== 'jiahao' || this.phase !== 'playing' || this.ffylActive) {
      return false;
    }
    if (this.swapTimer > 0 || this.meleeSwingTimer > 0) {
      return false;
    }
    // Clear inspect & exit sniper scope/tactical stance so the full animation reads cleanly
    if (this.inspectTimer > 0 || this.inspectBanner || this.inspectChainCount > 0) {
      this.inspectTimer = 0;
      this.inspectKind = 'none';
      this.inspectBanner = null;
      this.inspectChainCount = 0;
    }
    this.adsHeld = false;
    this.tacticalStanceHeld = false;
    this.tacticalStanceToggled = false;
    if (this.jiahaoStrobeTimer > 0) {
      this.jiahaoStrobeTimer = 0;
      this.jiahaoStrobePulse = 0;
      this.jiahaoStrobeHitIds.clear();
    }
    this.knifeHolsterGraceTimer = 0;
    this.knifeDrawTimer = 0;
    this.weaponTwitchTimer = 0;
    this.weaponDrawTimer = 0;

    this.jiahaoEmoteKind = kind;
    this.jiahaoEmoteDuration = kind === 'thumbs-down' ? 1.45 : 3.15;
    this.jiahaoEmoteTimer = this.jiahaoEmoteDuration;
    this.jiahaoEmoteSfxMask = 0;
    this.jiahaoEmoteBottleReleased = false;
    this.unlockedOrbitDragging = false;
    this.unlockedOrbitDragged = false;
    if (kind === 'iced-tea-shot') {
      this.jiahaoEmoteBodyYaw = this.yaw;
      this.jiahaoEmoteBodyPitch = clamp(this.pitch, -0.45, 0.55);
      // Hero front-right 3/4 starting angle so player sees Weilong's visor, chug & jump-shot immediately!
      this.jiahaoEmoteCamYawOffset = 2.52;
      this.jiahaoEmoteCamPitch = -0.14;
      this.jiahaoEmoteCamDist = 3.35;
    }
    this.emitHud();
    return true;
  }

  public triggerInspect(): boolean {
    if (this.phase !== 'playing' || this.reloading || this.swapTimer > 0 || this.meleeSwingTimer > 0) {
      return false;
    }
    this.cancelJiahaoEmote();
    this.knifeHolsterGraceTimer = 0;
    this.knifeDrawTimer = 0;
    this.weaponTwitchTimer = 0;
    this.weaponDrawTimer = 0;
    if (this.isKnifeActive()) {
      const meta = KNIFE_SKIN_MAP[this.knifeSkin];
      const isChained = this.inspectTimer > 0 && this.inspectKind === this.knifeSkin;
      this.inspectChainCount = isChained ? Math.min(9, this.inspectChainCount + 1) : 0;
      this.inspectKind = this.knifeSkin;
      this.inspectDuration = isChained ? 1.85 : 2.05;
      this.inspectTimer = this.inspectDuration;
      this.inspectBanner = {
        title: meta.name,
        subtitle: `${meta.code} · ${meta.combat.combatTag} · ${meta.inspectStyle}`,
        color: meta.accentHex,
        redText: meta.flavor,
        chainCount: this.inspectChainCount,
      };
      this.sound.playInspect(true, this.knifeSkin, false, this.inspectChainCount);
      this.emitHud();
      return true;
    }

    const w = this.getActiveWeapon();
    if (!w) return false;
    const isSidearm = w.archetype === 'sidearm';
    const isChained = this.inspectTimer > 0 && this.inspectKind === 'weapon';
    this.inspectChainCount = isChained ? Math.min(9, this.inspectChainCount + 1) : 0;
    const rar = RARITY_TABLE[w.rarity];
    const mfg = MANUFACTURER_STYLES[w.manufacturer];
    const elem = ELEMENT_TABLE[w.element];
    const altLabel = w.altElement ? ` / ${ELEMENT_TABLE[w.altElement].shortName}` : '';
    const dynamicPerk =
      w.manufacturer === 'tediore'
        ? `${formatKeyCode(this.controlPrefs.keybinds.reload)} 抛枪爆破`
        : w.manufacturer === 'maliwan'
          ? `${formatKeyCode(this.controlPrefs.keybinds.switchElement)} 双元素切换`
          : mfg.perkLabel;
    const perkPart = dynamicPerk ? ` · ${dynamicPerk}` : '';
    this.inspectKind = 'weapon';
    this.inspectDuration = isChained ? (isSidearm ? 1.45 : 1.4) : isSidearm ? 1.55 : 1.65;
    this.inspectTimer = this.inspectDuration;
    this.inspectBanner = {
      title: w.name,
      subtitle: `${mfg.name} · ${rar.name} · ${elem.shortName}${altLabel}${perkPart}`,
      color: rar.hex,
      redText: w.redText,
      chainCount: this.inspectChainCount,
    };
    this.sound.playInspect(false, undefined, isSidearm, this.inspectChainCount);
    this.emitHud();
    return true;
  }

  /** Maliwan dual-element hot-swap ([C] key) with dynamic name sync */
  public toggleWeaponElement(): boolean {
    if (this.phase !== 'playing' || this.isKnifeActive() || this.swapTimer > 0) return false;
    const w = this.getActiveWeapon();
    if (!w || w.manufacturer !== 'maliwan' || !w.altElement) return false;
    this.cancelInspect();
    const prev = w.element;
    w.element = w.altElement;
    w.altElement = prev;
    syncWeaponElementName(w);
    this.elementSwitchTimer = 0.22;
    this.sound.playElementSwitch();
    const newMeta = ELEMENT_TABLE[w.element];
    this.showBanner(`◆ 马里旺双核切换：${newMeta.name}（${newMeta.shortName}）`, newMeta.hex, 1.45);
    this.emitHud();
    return true;
  }

  public recordRunToLeaderboard(): number | null {
    if (this.score <= 0) {
      this.lastRunRank = null;
      return null;
    }
    const now = new Date();
    const dateLabel = `${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const entry: LeaderboardEntry = {
      id: `run-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      score: this.score,
      wave: this.wave,
      kills: this.kills,
      headshots: this.headshots,
      hunterId: this.hunterId,
      knifeSkin: this.knifeSkin,
      dateLabel,
      mayhemLevel: this.mayhemLevel,
      dailySeed: this.dailySeed,
      maxStyleRank: this.maxStyleRankRun,
      arenaId: this.arenaId,
      ...(this.campaignActive ? { isCampaign: true } : {}),
    };
    const merged = [...this.leaderboard, entry]
      .sort((a, b) => b.score - a.score || b.wave - a.wave)
      .slice(0, 8);
    this.leaderboard = merged;
    this.leaderboardSnapDirty = true;
    const rankIdx = merged.findIndex((r) => r.id === entry.id);
    this.lastRunRank = rankIdx >= 0 ? rankIdx + 1 : null;
    if (this.score > this.bestScore) {
      this.bestScore = this.score;
    }
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(LEADERBOARD_KEY, JSON.stringify(this.leaderboard));
        window.localStorage.setItem(BEST_SCORE_KEY, String(this.bestScore));
      } catch {
        // Ignore storage errors
      }
    }
    return this.lastRunRank;
  }

  public setStyle(theme: ThemeMode, linework: LineworkMode): void {
    this.theme = theme;
    this.linework = linework;
  }

  public getBaseHipVfovDeg(): number {
    return hfov16x9ToVfovDeg(this.aimPrefs.hipFovH16x9);
  }

  public setAimPrefs(patch: Partial<AimPrefs>): void {
    const merged: Partial<AimPrefs> = {
      ...this.aimPrefs,
      ...patch,
      zoomMults: patch.zoomMults
        ? { ...this.aimPrefs.zoomMults, ...patch.zoomMults }
        : { ...this.aimPrefs.zoomMults },
    };
    this.aimPrefs = sanitizeAimPrefs(merged);
    this.sensitivity = calcBaseRadPerCount(this.aimPrefs);
    if (this.adsAlpha < 0.05 && this.tacticalStanceAlpha < 0.05) {
      this.fovDeg = this.getBaseHipVfovDeg();
    }
    saveAimPrefs(this.aimPrefs);
    this.emitHud(true);
  }

  public resetAimPrefs(): void {
    this.aimPrefs = cloneAimPrefs(DEFAULT_AIM_PREFS);
    this.sensitivity = calcBaseRadPerCount(this.aimPrefs);
    if (this.adsAlpha < 0.05 && this.tacticalStanceAlpha < 0.05) {
      this.fovDeg = this.getBaseHipVfovDeg();
    }
    saveAimPrefs(this.aimPrefs);
    this.emitHud(true);
  }

  public setAspectRatioMode(mode: AspectRatioMode): void {
    if (this.aspectRatioMode === mode) return;
    this.aspectRatioMode = mode;
    this.emitHud(true);
  }

  public setSensitivity(sens: number): void {
    const clampedRad = clamp(sens, 0.0001, 0.025);
    const nextPresetSens = radPerCountToPresetSens(clampedRad, this.aimPrefs);
    this.setAimPrefs({ sensitivity: nextPresetSens });
  }

  public rebindKey(action: KeyAction, newCode: string, slot: KeybindSlot = 'primary'): void {
    this.controlPrefs = rebindAction(this.controlPrefs, action, newCode, slot);
    this.controlPrefsSnapDirty = true;
    saveControlPrefs(this.controlPrefs);
    this.keys.clear();
    this.sprintToggleActive = false;
    this.crouchToggleActive = false;
    this.emitHud(true);
  }

  public setMovementToggle(kind: 'sprint' | 'crouch', enabled: boolean): void {
    this.controlPrefs = {
      ...cloneControlPrefs(this.controlPrefs),
      sprintToggle: kind === 'sprint' ? enabled : this.controlPrefs.sprintToggle,
      crouchToggle: kind === 'crouch' ? enabled : this.controlPrefs.crouchToggle,
    };
    this.controlPrefsSnapDirty = true;
    this.sprintToggleActive = false;
    this.crouchToggleActive = false;
    saveControlPrefs(this.controlPrefs);
    this.emitHud(true);
  }

  public resetKeybinds(): void {
    this.controlPrefs = cloneControlPrefs(DEFAULT_CONTROL_PREFS);
    this.controlPrefsSnapDirty = true;
    saveControlPrefs(this.controlPrefs);
    this.keys.clear();
    this.sprintToggleActive = false;
    this.crouchToggleActive = false;
    this.tacticalStanceHeld = false;
    this.tacticalStanceToggled = false;
    this.tacticalStancePreferred = false;
    this.laserEnabled = this.controlPrefs.laserDefaultOn;
    this.flashlightEnabled = this.controlPrefs.flashlightDefaultOn ?? true;
    this.tacLastActiveMask = (this.laserEnabled ? 1 : 0) | (this.flashlightEnabled ? 2 : 0) || 3;
    this.closeTacticalWheel(false);
    this.emitHud(true);
  }

  public rebindJiahaoJetKey(newCode: string, slot: KeybindSlot = 'primary'): void {
    this.controlPrefs = rebindJiahaoJetKey(this.controlPrefs, newCode, slot);
    this.controlPrefsSnapDirty = true;
    saveControlPrefs(this.controlPrefs);
    this.keys.clear();
    this.emitHud(true);
  }

  public rebindJiahaoStrobeKey(newCode: string, slot: KeybindSlot = 'primary'): void {
    this.controlPrefs = rebindJiahaoStrobeKey(this.controlPrefs, newCode, slot);
    this.controlPrefsSnapDirty = true;
    saveControlPrefs(this.controlPrefs);
    this.keys.clear();
    this.emitHud(true);
  }

  public setTacticalStanceMode(mode: TacticalStanceMode): void {
    if (mode !== 'dedicated' && mode !== 'scope-toggle') return;
    this.controlPrefs = {
      ...cloneControlPrefs(this.controlPrefs),
      tacticalStanceMode: mode,
    };
    this.controlPrefsSnapDirty = true;
    this.tacticalStanceHeld = false;
    this.tacticalStanceToggled = false;
    saveControlPrefs(this.controlPrefs);
    this.emitHud(true);
  }

  public setTacticalStanceToggle(toggle: boolean): void {
    this.controlPrefs = {
      ...cloneControlPrefs(this.controlPrefs),
      tacticalStanceToggle: Boolean(toggle),
    };
    this.controlPrefsSnapDirty = true;
    this.tacticalStanceHeld = false;
    this.tacticalStanceToggled = false;
    saveControlPrefs(this.controlPrefs);
    this.emitHud(true);
  }

  public setLaserDefaultOn(enabled: boolean): void {
    this.controlPrefs = {
      ...cloneControlPrefs(this.controlPrefs),
      laserDefaultOn: Boolean(enabled),
    };
    this.laserEnabled = Boolean(enabled);
    if (this.laserEnabled || this.flashlightEnabled) {
      this.tacLastActiveMask = (this.laserEnabled ? 1 : 0) | (this.flashlightEnabled ? 2 : 0);
    }
    this.controlPrefsSnapDirty = true;
    saveControlPrefs(this.controlPrefs);
    this.emitHud(true);
  }

  public setFlashlightTuning(power: number, coneScale: number, range: number): void {
    const nextPower = clamp(Number.isFinite(power) ? power : 1.0, 0.2, 3.0);
    const nextCone = clamp(Number.isFinite(coneScale) ? coneScale : 1.0, 0.5, 2.0);
    const nextRange = Math.round(clamp(Number.isFinite(range) ? range : 30, 12, 60));
    this.controlPrefs = {
      ...cloneControlPrefs(this.controlPrefs),
      flashlightPower: nextPower,
      flashlightConeScale: nextCone,
      flashlightRange: nextRange,
    };
    this.controlPrefsSnapDirty = true;
    saveControlPrefs(this.controlPrefs);
    this.emitHud(true);
  }

  public setStrobeEyeCareMode(enabled: boolean): void {
    const nextEyeCare = Boolean(enabled);
    this.controlPrefs = {
      ...cloneControlPrefs(this.controlPrefs),
      strobeEyeCareMode: nextEyeCare,
      // Switching to ⚠ 少爷爆闪模式 loads the 1.7x / 1.5x / 60m flood-strobe profile; returning to default 柔光护眼 restores comfortable 1.0x / 1.0x / 30m
      flashlightPower: nextEyeCare ? 1.0 : 1.7,
      flashlightConeScale: nextEyeCare ? 1.0 : 1.5,
      flashlightRange: nextEyeCare ? 30 : 60,
    };
    this.controlPrefsSnapDirty = true;
    saveControlPrefs(this.controlPrefs);
    this.emitHud(true);
  }

  public setFlashlightDefaultOn(enabled: boolean): void {
    this.controlPrefs = {
      ...cloneControlPrefs(this.controlPrefs),
      flashlightDefaultOn: Boolean(enabled),
    };
    this.flashlightEnabled = Boolean(enabled);
    if (this.laserEnabled || this.flashlightEnabled) {
      this.tacLastActiveMask = (this.laserEnabled ? 1 : 0) | (this.flashlightEnabled ? 2 : 0);
    }
    this.controlPrefsSnapDirty = true;
    saveControlPrefs(this.controlPrefs);
    this.emitHud(true);
  }

  public applyJiahaoQuickSetup(opts: {
    tacticalStanceMode: TacticalStanceMode;
    tacticalStanceToggle: boolean;
    tacticalStanceKey: string;
    jiahaoJetKey: string;
    jiahaoStrobeKey?: string;
    aspectRatioMode?: AspectRatioMode;
    aimPatch?: Partial<AimPrefs>;
  }): void {
    let next = cloneControlPrefs(this.controlPrefs);
    next.tacticalStanceMode = opts.tacticalStanceMode;
    next.tacticalStanceToggle = Boolean(opts.tacticalStanceToggle);
    next = rebindAction(next, 'tacticalStance', opts.tacticalStanceKey);
    next = rebindJiahaoJetKey(next, opts.jiahaoJetKey);
    if (opts.jiahaoStrobeKey) {
      next = rebindJiahaoStrobeKey(next, opts.jiahaoStrobeKey);
    }
    next.jiahaoSetupCompleted = true;
    this.controlPrefs = next;
    this.controlPrefsSnapDirty = true;
    this.tacticalStanceHeld = false;
    this.tacticalStanceToggled = false;
    this.tacticalStancePreferred = false;
    if (opts.aspectRatioMode) {
      this.aspectRatioMode = opts.aspectRatioMode;
    }
    if (opts.aimPatch) {
      this.setAimPrefs(opts.aimPatch);
    }
    saveControlPrefs(this.controlPrefs);
    this.keys.clear();
    this.emitHud(true);
  }

  public markJiahaoSetupCompleted(): void {
    if (this.controlPrefs.jiahaoSetupCompleted) return;
    this.controlPrefs = {
      ...cloneControlPrefs(this.controlPrefs),
      jiahaoSetupCompleted: true,
    };
    this.controlPrefsSnapDirty = true;
    saveControlPrefs(this.controlPrefs);
    this.emitHud(true);
  }

  public setAwmScopeZoom(zoom: AwmScopeZoom): void {
    const next: AwmScopeZoom = zoom === 7 ? 7 : 3;
    if (this.awmScopeZoom === next) return;
    this.awmScopeZoom = next;
    this.sound.playTacticalStanceToggle(next === 7);
    this.emitHud(true);
  }

  public toggleAwmScopeZoom(): void {
    if (this.phase !== 'playing' || this.isKnifeActive() || !this.getActiveWeapon()?.isAwm) return;
    this.setAwmScopeZoom(this.awmScopeZoom === 3 ? 7 : 3);
  }

  public toggleLaser(): void {
    if (this.phase !== 'playing' || this.isKnifeActive() || !this.getActiveWeapon()) return;
    this.laserEnabled = !this.laserEnabled;
    if (this.laserEnabled || this.flashlightEnabled) {
      this.tacLastActiveMask = (this.laserEnabled ? 1 : 0) | (this.flashlightEnabled ? 2 : 0);
    }
    this.sound.playLaserToggle(this.laserEnabled);
    this.showBanner(
      this.laserEnabled ? '⚡ 战术镭射已开启（腰射收紧）' : '⚡ 战术镭射已关闭',
      this.laserEnabled ? '#22E58A' : '#A6B4C8',
      1.2
    );
    this.emitHud(true);
  }

  public toggleFlashlight(): void {
    if (this.phase !== 'playing' || this.isKnifeActive() || !this.getActiveWeapon()) return;
    this.flashlightEnabled = !this.flashlightEnabled;
    if (this.laserEnabled || this.flashlightEnabled) {
      this.tacLastActiveMask = (this.laserEnabled ? 1 : 0) | (this.flashlightEnabled ? 2 : 0);
    }
    this.sound.playFlashlightToggle(this.flashlightEnabled);
    this.showBanner(
      this.flashlightEnabled ? '🔦 战术手电已开启' : '🔦 战术手电已关闭',
      this.flashlightEnabled ? '#B8F2FF' : '#A6B4C8',
      1.2
    );
    this.emitHud(true);
  }

  /** V13.5 Short-tap [Y]: master toggle for weapon tactical devices (remembers active mask) */
  public toggleTacticalDevicesMaster(): void {
    if (this.phase !== 'playing' || this.isKnifeActive() || !this.getActiveWeapon()) return;
    if (this.laserEnabled || this.flashlightEnabled) {
      this.tacLastActiveMask = (this.laserEnabled ? 1 : 0) | (this.flashlightEnabled ? 2 : 0);
      this.laserEnabled = false;
      this.flashlightEnabled = false;
      this.sound.playFlashlightToggle(false);
      this.showBanner('○ 战术设备已关闭（长按可单独开关）', '#A6B4C8', 1.25);
    } else {
      const mask = this.tacLastActiveMask > 0 ? this.tacLastActiveMask : 3;
      this.laserEnabled = Boolean(mask & 1);
      this.flashlightEnabled = Boolean(mask & 2);
      if (this.flashlightEnabled) {
        this.sound.playFlashlightToggle(true);
      } else {
        this.sound.playLaserToggle(true);
      }
      const msg =
        this.flashlightEnabled && this.laserEnabled
          ? '🔦+⚡ 战术手电与镭射已开启'
          : this.flashlightEnabled
            ? '🔦 战术手电已开启'
            : '⚡ 战术镭射已开启';
      this.showBanner(msg, this.flashlightEnabled ? '#B8F2FF' : '#22E58A', 1.25);
    }
    this.emitHud(true);
  }

  public closeTacticalWheel(emit = true): void {
    const changed = this.tacWheelOpen || this.tacWheelKeyHeld || this.tacWheelHover !== 'none';
    this.tacWheelKeyHeld = false;
    this.tacWheelHoldElapsed = 0;
    this.tacWheelOpen = false;
    this.tacWheelCursorX = 0;
    this.tacWheelCursorY = 0;
    this.tacWheelHover = 'none';
    this.tacWheelToggledDuringHold = false;
    if (emit && changed) {
      this.emitHud(true);
    }
  }

  private stepTacticalWheel(dt: number): void {
    if (!this.tacWheelKeyHeld) return;
    if (this.phase !== 'playing' || this.ffylActive || this.isKnifeActive() || !this.getActiveWeapon()) {
      this.closeTacticalWheel(true);
      return;
    }
    this.tacWheelHoldElapsed += dt;
    if (!this.tacWheelOpen && this.tacWheelHoldElapsed >= this.tacWheelHoldThreshold) {
      this.tacWheelOpen = true;
      this.tacWheelCursorX = 0;
      this.tacWheelCursorY = 0;
      this.tacWheelHover = 'none';
      this.sound.playTacticalWheelTick();
      this.emitHud(true);
    }
  }

  private clearJiahaoC4Action(): void {
    this.c4ActionKind = 'none';
    this.c4ActionTimer = 0;
    this.c4ActionReleased = false;
    this.c4ThrowPending = false;
    this.c4ThrowReleaseTimer = 0;
    this.c4DetonatePending = false;
    this.c4DetonateDelayTimer = 0;
    this.c4DetonateTargetIds = [];
    this.c4AdsSuppressTimer = 0;
  }

  public triggerTacticalStancePress(): void {
    if (this.phase !== 'playing' || this.isKnifeActive() || !this.getActiveWeapon()) return;
    if (this.controlPrefs.tacticalStanceMode === 'scope-toggle') {
      this.tacticalStancePreferred = !this.tacticalStancePreferred;
      this.sound.playTacticalStanceToggle(this.tacticalStancePreferred);
      if (!this.adsHeld) {
        this.showBanner(
          this.tacticalStancePreferred ? '◉ 右键开镜模式：战术据枪' : '◎ 右键开镜模式：常规倍镜',
          this.tacticalStancePreferred ? '#22E58A' : '#00D2FF',
          1.25
        );
      }
      this.emitHud(true);
      return;
    }
    // Dedicated key mode
    if (this.controlPrefs.tacticalStanceToggle) {
      if (this.adsHeld) return;
      this.tacticalStanceToggled = !this.tacticalStanceToggled;
      if (this.tacticalStanceToggled) {
        this.cancelInspect();
      }
      this.sound.playTacticalStanceToggle(this.tacticalStanceToggled);
      this.emitHud(true);
    } else {
      if (!this.tacticalStanceHeld) {
        this.tacticalStanceHeld = true;
        if (!this.adsHeld) {
          this.cancelInspect();
          this.sound.playTacticalStanceToggle(true);
        }
        this.emitHud(true);
      }
    }
  }

  public releaseTacticalStanceHold(): void {
    if (!this.tacticalStanceHeld) return;
    this.tacticalStanceHeld = false;
    if (this.controlPrefs.tacticalStanceMode === 'dedicated' && !this.controlPrefs.tacticalStanceToggle) {
      if (!this.adsHeld && this.phase === 'playing') {
        this.sound.playTacticalStanceToggle(false);
      }
      this.emitHud(true);
    }
  }

  public toggleTouchTacticalStance(): void {
    if (this.phase !== 'playing') return;
    if (this.isKnifeActive() || !this.getActiveWeapon()) return;
    this.sound.unlock();
    if (this.controlPrefs.tacticalStanceMode === 'scope-toggle') {
      if (this.adsHeld) {
        this.tacticalStancePreferred = !this.tacticalStancePreferred;
        this.sound.playTacticalStanceToggle(this.tacticalStancePreferred);
      } else {
        this.tacticalStancePreferred = true;
        this.adsHeld = true;
        this.cancelInspect();
        this.sound.playTacticalStanceToggle(true);
      }
      this.emitHud(true);
      return;
    }
    const next = !this.tacticalStanceToggled;
    this.adsHeld = false;
    this.tacticalStanceToggled = next;
    this.tacticalStanceHeld = false;
    if (next) this.cancelInspect();
    this.sound.playTacticalStanceToggle(next);
    this.emitHud(true);
  }

  public getPlayerBodyHeight(): number {
    if (this.isProne) return PLAYER_HEIGHT_PRONE;
    if (this.isSliding) return PLAYER_HEIGHT_SLIDE;
    if (this.isCrouching || this.ffylActive) return PLAYER_HEIGHT_CROUCH;
    return PLAYER_HEIGHT;
  }

  public handleCrouchPress(): void {
    if (this.controlPrefs.crouchToggle) {
      this.crouchToggleActive = !this.crouchToggleActive;
      this.crouchBufferTimer = this.crouchToggleActive ? 0.12 : 0;
    } else {
      this.crouchBufferTimer = 0.12;
    }
  }

  public getMovementStance(): MovementStance {
    if (this.isProne) return 'prone';
    if (this.isSliding) return 'slide';
    if (!this.grounded && this.slideJumpBoostTimer > 0) return 'slidejump';
    if (this.isSprinting) return 'sprint';
    if (this.isCrouching) return 'crouch';
    return 'stand';
  }

  public selectHunter(hunterId: HunterId): void {
    this.hunterId = hunterId;
    this.syncEffectiveSfxProfile();
    const def = this.getHunterDef();
    this.actionSkillDuration = def.actionSkillDuration;
    this.novaMaxCooldown = def.actionSkillCooldown;
    this.weapons = createStarterLoadout(hunterId);
    this.activeSlot = 0;
    this.emitHud(true);
  }

  public requestPointerLock(): void {
    if (this.touchModeActive) return;
    if (!this.canvas || typeof document === 'undefined') return;
    if (document.pointerLockElement === this.canvas) return;
    const targetCanvas = this.canvas;
    const lockFn = (
      targetCanvas as HTMLCanvasElement & {
        requestPointerLock?: (opts?: { unadjustedMovement?: boolean }) => Promise<void> | void;
      }
    ).requestPointerLock;
    if (typeof lockFn !== 'function') return;
    const fallbackLock = () => {
      try {
        Promise.resolve(lockFn.call(targetCanvas)).catch(() => {
          // Gracefully ignore browser Esc cooldown rejection
        });
      } catch {
        // Ignore pointer lock rejection
      }
    };
    try {
      const res = lockFn.call(targetCanvas, { unadjustedMovement: true });
      if (res && typeof (res as Promise<void>).catch === 'function') {
        (res as Promise<void>).catch(() => {
          if (this.canvas === targetCanvas && document.pointerLockElement !== targetCanvas) {
            fallbackLock();
          }
        });
      }
    } catch {
      fallbackLock();
    }
  }

  private consumePendingMouseLook(): void {
    if (this.pendingMouseDx === 0 && this.pendingMouseDy === 0) return;
    const dx = clamp(this.pendingMouseDx, -600, 600);
    const dy = clamp(this.pendingMouseDy, -600, 600);
    this.pendingMouseDx = 0;
    this.pendingMouseDy = 0;
    if (this.tacWheelOpen) {
      // V13.5 Pointer-locked radial cursor steering while holding [Y] (zero camera jerk, zero pointer-lock drop!)
      this.tacWheelCursorX = clamp(this.tacWheelCursorX + dx * 0.0085, -1, 1);
      this.tacWheelCursorY = clamp(this.tacWheelCursorY + dy * 0.0085, -1, 1);
      const r = Math.hypot(this.tacWheelCursorX, this.tacWheelCursorY);
      let nextHover: TacticalWheelSector = 'none';
      if (r >= 0.24) {
        if (this.tacWheelCursorY > 0.34 && Math.abs(this.tacWheelCursorX) < this.tacWheelCursorY * 1.15) {
          nextHover = 'all';
        } else if (this.tacWheelCursorX < 0) {
          nextHover = 'flashlight';
        } else {
          nextHover = 'laser';
        }
      }
      if (nextHover !== this.tacWheelHover) {
        this.tacWheelHover = nextHover;
        if (nextHover !== 'none') {
          this.sound.playTacticalWheelTick();
        }
        this.emitHud(true);
      } else {
        this.emitHud();
      }
      return;
    }
    if (this.jiahaoEmoteKind === 'iced-tea-shot' && this.jiahaoEmoteTimer > 0) {
      this.orbitJiahaoEmoteCamera(dx, dy, 1.15);
      this.bulletTimeLookDelta += Math.abs(dx) + Math.abs(dy);
      return;
    }
    const baseHipVfov = this.getBaseHipVfovDeg();
    const { yawRadPerCount, pitchRadPerCount } = calcEffectiveRadPerCount(
      this.aimPrefs,
      this.aspectRatioMode,
      baseHipVfov,
      this.fovDeg,
      this.adsAlpha
    );
    this.yaw += dx * yawRadPerCount;
    this.pitch = clamp(this.pitch - dy * pitchRadPerCount, -1.43, 1.43);
    this.bulletTimeLookDelta += Math.abs(dx) + Math.abs(dy);
    this.vmSwayX = clamp(this.vmSwayX - dx * 0.00028, -0.028, 0.028);
    this.vmSwayY = clamp(this.vmSwayY + dy * 0.00024, -0.022, 0.022);
  }

  public releasePointerLock(): void {
    if (typeof document === 'undefined') return;
    if (document.pointerLockElement) {
      try {
        document.exitPointerLock();
      } catch {
        // Ignore
      }
    }
  }

  public setTouchMode(active: boolean): void {
    this.touchModeActive = Boolean(active);
    if (!this.touchModeActive) {
      this.touchMoveX = 0;
      this.touchMoveY = 0;
      this.touchSprint = false;
      this.touchCrouchHeld = false;
      this.touchSlideTimer = 0;
    }
  }

  public setTouchMove(nx: number, ny: number, autoSprint = false): void {
    const rx = Number.isFinite(nx) ? nx : 0;
    const ry = Number.isFinite(ny) ? ny : 0;
    const len = Math.hypot(rx, ry);
    if (len > 1.0) {
      this.touchMoveX = rx / len;
      this.touchMoveY = ry / len;
    } else {
      this.touchMoveX = rx;
      this.touchMoveY = ry;
    }
    this.touchSprint = Boolean(autoSprint);
  }

  public applyTouchLook(dx: number, dy: number): void {
    if (this.phase !== 'playing') return;
    const cdx = clamp(Number.isFinite(dx) ? dx : 0, -90, 90);
    const cdy = clamp(Number.isFinite(dy) ? dy : 0, -90, 90);
    if (this.tacWheelOpen) {
      // V13.5 Touch radial cursor steering while holding [Y]
      this.tacWheelCursorX = clamp(this.tacWheelCursorX + cdx * 0.012, -1, 1);
      this.tacWheelCursorY = clamp(this.tacWheelCursorY + cdy * 0.012, -1, 1);
      const r = Math.hypot(this.tacWheelCursorX, this.tacWheelCursorY);
      let nextHover: TacticalWheelSector = 'none';
      if (r >= 0.24) {
        if (this.tacWheelCursorY > 0.34 && Math.abs(this.tacWheelCursorX) < this.tacWheelCursorY * 1.15) {
          nextHover = 'all';
        } else if (this.tacWheelCursorX < 0) {
          nextHover = 'flashlight';
        } else {
          nextHover = 'laser';
        }
      }
      if (nextHover !== this.tacWheelHover) {
        this.tacWheelHover = nextHover;
        if (nextHover !== 'none') {
          this.sound.playTacticalWheelTick();
        }
        this.emitHud(true);
      } else {
        this.emitHud();
      }
      return;
    }
    if (this.jiahaoEmoteKind === 'iced-tea-shot' && this.jiahaoEmoteTimer > 0) {
      this.orbitJiahaoEmoteCamera(cdx, cdy, 1.55);
      this.bulletTimeLookDelta += Math.abs(cdx) + Math.abs(cdy);
      return;
    }
    const sens = Math.max(0.0022, this.sensitivity * 2.2) * 1.45 * lerp(1.0, 0.62, this.adsAlpha);
    this.yaw += cdx * sens * this.aimPrefs.horizMult;
    this.pitch = clamp(this.pitch - cdy * sens * this.aimPrefs.vertMult, -1.43, 1.43);
    this.bulletTimeLookDelta += Math.abs(cdx) + Math.abs(cdy);
    this.vmSwayX = clamp(this.vmSwayX - cdx * 0.00028, -0.028, 0.028);
    this.vmSwayY = clamp(this.vmSwayY + cdy * 0.00024, -0.022, 0.022);
  }

  public setTouchFire(held: boolean): void {
    if (this.phase !== 'playing') {
      this.fireHeld = false;
      this.clearTriggerFlow();
      return;
    }
    if (held) {
      this.sound.unlock();
      this.fireHeld = true;
      this.fireTriggerFresh = true;
      if (this.isKnifeActive()) {
        this.meleeHoldArmed = true;
        this.triggerMeleeAttack(false);
      } else if (this.hunterId === 'jiahao' && this.jiahaoJetLockTimer > 0) {
        this.jiahaoJetBufferedFireTimer = Math.max(
          this.jiahaoJetBufferedFireTimer,
          this.jiahaoJetLockTimer + 0.1
        );
      }
    } else {
      this.fireHeld = false;
      this.clearTriggerFlow();
    }
  }

  public setTouchAds(held: boolean): void {
    if (this.phase !== 'playing') {
      this.adsHeld = false;
      return;
    }
    if (this.isKnifeActive()) {
      if (held) {
        this.sound.unlock();
        this.triggerMeleeAttack(true);
      }
      return;
    }
    this.adsHeld = Boolean(held);
    if (this.adsHeld) {
      if (this.controlPrefs.tacticalStanceMode === 'dedicated') {
        this.tacticalStanceToggled = false;
      }
      this.cancelInspect();
    }
  }

  public toggleTouchAds(): void {
    if (this.phase !== 'playing') return;
    if (this.isKnifeActive()) {
      this.sound.unlock();
      this.triggerMeleeAttack(true);
      return;
    }
    this.adsHeld = !this.adsHeld;
    if (this.adsHeld) {
      if (this.controlPrefs.tacticalStanceMode === 'dedicated') {
        this.tacticalStanceToggled = false;
      }
      this.cancelInspect();
    }
    this.emitHud();
  }

  public triggerTouchJump(): void {
    if (this.phase !== 'playing') return;
    this.sound.unlock();
    this.jumpBufferTimer = 0.14;
  }

  public triggerTouchSlideOrCrouch(): void {
    if (this.phase !== 'playing') return;
    this.sound.unlock();
    const horizSpeed = Math.hypot(this.playerVx, this.playerVz);
    const stickMag = Math.hypot(this.touchMoveX, this.touchMoveY);
    const movingFast = horizSpeed > 2.5 || stickMag > 0.45;
    if ((this.isCrouching || this.isSliding) && !movingFast) {
      this.touchCrouchHeld = false;
      this.touchSlideTimer = 0;
      this.crouchToggleActive = false;
      return;
    }
    if (movingFast) {
      this.crouchBufferTimer = 0.14;
      this.touchSlideTimer = SLIDE_DURATION + 0.08;
      this.touchCrouchHeld = true;
      if (this.controlPrefs.crouchToggle) {
        this.crouchToggleActive = true;
      }
      return;
    }
    this.touchCrouchHeld = !this.touchCrouchHeld;
    this.touchSlideTimer = 0;
    if (this.controlPrefs.crouchToggle) {
      this.crouchToggleActive = this.touchCrouchHeld;
    }
    if (this.touchCrouchHeld) {
      this.crouchBufferTimer = 0.14;
    }
  }

  public triggerTouchReload(): void {
    if (this.phase !== 'playing') return;
    this.sound.unlock();
    if (this.gameMode === 'speedrun' && !this.reloading) {
      const activeW = this.getActiveWeapon();
      if (this.isKnifeActive() || !activeW || activeW.ammo >= activeW.magSize) {
        this.restartSpeedrun();
        return;
      }
    }
    if (this.reloading) {
      this.attemptActiveReload();
    } else {
      this.startReload();
    }
  }

  public triggerTouchInteract(): void {
    if (this.phase !== 'playing') return;
    this.sound.unlock();
    if (this.hunterId === 'jiahao') {
      this.triggerJiahaoJet();
      return;
    }
    this.handleInteractPress();
  }

  public triggerTouchSecondary(): void {
    if (this.phase !== 'playing') return;
    this.sound.unlock();
    if (this.hunterId === 'jiahao') {
      if (this.computeNearbyTerminal()) {
        this.interactNearbyTerminal();
      } else if (this.inspectedLootCache) {
        this.salvageInspectedLoot();
      }
      return;
    }
    if (this.gameMode === 'speedrun') {
      this.triggerDiscardSkill();
    } else if (this.inspectedLootCache) {
      this.salvageInspectedLoot();
    } else {
      this.tossVaultCoin();
    }
  }

  public clearTouchInputs(): void {
    this.touchMoveX = 0;
    this.touchMoveY = 0;
    this.touchSprint = false;
    this.touchCrouchHeld = false;
    this.touchSlideTimer = 0;
    this.fireHeld = false;
    this.adsHeld = false;
    this.tacticalStanceHeld = false;
    this.tacticalStanceToggled = false;
    this.jiahaoJetBufferedFireTimer = 0;
    this.clearTriggerFlow();
  }

  public attachDom(canvas: HTMLCanvasElement): () => void {
    this.canvas = canvas;

    const onMouseDown = (e: MouseEvent) => {
      if (this.phase !== 'playing') return;
      if (document.pointerLockElement !== canvas) {
        if (this.jiahaoEmoteKind === 'iced-tea-shot' && (e.button === 0 || e.button === 2)) {
          this.unlockedOrbitDragging = true;
          this.unlockedOrbitDragged = false;
          this.unlockedOrbitLastX = e.clientX;
          this.unlockedOrbitLastY = e.clientY;
          return;
        }
        this.requestPointerLock();
        return;
      }
      if (e.button === 0) {
        this.fireHeld = true;
        this.fireTriggerFresh = true;
        if (this.isKnifeActive()) {
          this.meleeHoldArmed = true;
          this.triggerMeleeAttack(false);
        } else if (this.hunterId === 'jiahao' && this.jiahaoJetLockTimer > 0) {
          this.jiahaoJetBufferedFireTimer = Math.max(
            this.jiahaoJetBufferedFireTimer,
            this.jiahaoJetLockTimer + 0.1
          );
        }
        // Forward MouseLeft so actions co-bound to MouseLeft (e.g., tacticalStance / strobe) fire alongside LMB fire!
        this.keys.add('MouseLeft');
        this.pressControlCode('MouseLeft');
      } else if (e.button === 2) {
        if (this.isKnifeActive()) {
          this.triggerMeleeAttack(true);
        } else {
          if (this.controlPrefs.tacticalStanceMode === 'dedicated') {
            this.tacticalStanceToggled = false;
          }
          this.adsHeld = true;
          this.cancelInspect();
        }
        // Forward MouseRight so actions co-bound to MouseRight fire alongside RMB ADS!
        this.keys.add('MouseRight');
        this.pressControlCode('MouseRight');
      } else {
        const mCode = mouseButtonToCode(e.button);
        if (mCode) {
          e.preventDefault();
          this.keys.add(mCode);
          this.pressControlCode(mCode);
        }
      }
    };

    const onMouseUp = (e: MouseEvent) => {
      if (this.unlockedOrbitDragging) {
        const wasDragged = this.unlockedOrbitDragged;
        this.unlockedOrbitDragging = false;
        this.unlockedOrbitDragged = false;
        if (!wasDragged && e.button === 0 && this.phase === 'playing' && document.pointerLockElement !== canvas) {
          this.requestPointerLock();
        }
        return;
      }
      if (e.button === 0) {
        this.fireHeld = false;
        this.clearTriggerFlow();
        this.keys.delete('MouseLeft');
        this.releaseControlCode('MouseLeft');
      } else if (e.button === 2) {
        this.adsHeld = false;
        this.keys.delete('MouseRight');
        this.releaseControlCode('MouseRight');
      } else {
        const mCode = mouseButtonToCode(e.button);
        if (mCode) {
          this.keys.delete(mCode);
          this.releaseControlCode(mCode);
        }
      }
    };

    const onAuxClick = (e: MouseEvent) => {
      if (this.phase === 'playing' && mouseButtonToCode(e.button)) {
        e.preventDefault();
      }
    };

    const onContextMenu = (e: MouseEvent) => {
      e.preventDefault();
    };

    const onMouseMove = (e: MouseEvent) => {
      if (this.phase !== 'playing') return;
      if (document.pointerLockElement !== canvas) {
        if (this.unlockedOrbitDragging && this.jiahaoEmoteKind === 'iced-tea-shot') {
          const ddx = clamp(e.clientX - this.unlockedOrbitLastX, -90, 90);
          const ddy = clamp(e.clientY - this.unlockedOrbitLastY, -90, 90);
          this.unlockedOrbitLastX = e.clientX;
          this.unlockedOrbitLastY = e.clientY;
          if (Math.abs(ddx) > 1 || Math.abs(ddy) > 1) {
            this.unlockedOrbitDragged = true;
          }
          this.pendingMouseDx += ddx * 1.4;
          this.pendingMouseDy += ddy * 1.4;
        }
        return;
      }
      // Filter extreme Chromium Windows Pointer Lock glitch spikes (>650px jump) without clipping high-DPI flicks
      if (Math.abs(e.movementX) > 650 || Math.abs(e.movementY) > 650) return;
      const dx = clamp(e.movementX, -400, 400);
      const dy = clamp(e.movementY, -400, 400);
      this.pendingMouseDx += dx;
      this.pendingMouseDy += dy;
    };

    const onWheel = (e: WheelEvent) => {
      this.cycleWeaponWheel(e.deltaY);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const code = e.code;
      const kb = this.controlPrefs.keybinds;
      const sec = this.controlPrefs.secondaryKeybinds;

      const isJiahaoJetBound =
        this.hunterId === 'jiahao' &&
        matchesCustomBindCode(code, this.controlPrefs.jiahaoJetKey, kb, sec, this.controlPrefs.jiahaoJetKeyAlt);
      const isJiahaoStrobeBound =
        this.hunterId === 'jiahao' &&
        matchesCustomBindCode(code, this.controlPrefs.jiahaoStrobeKey, kb, sec, this.controlPrefs.jiahaoStrobeKeyAlt);

      // V6 Independent ECHO-4 Backpack toggle ([Tab] or unbound [I] fallback; never shadow explicit Jiahao Jet/Strobe binds)
      const isInvKey =
        !isJiahaoJetBound &&
        !isJiahaoStrobeBound &&
        (matchesAction(code, 'inventory', kb, sec) ||
          (code === 'KeyI' && !isAnyBoundCode('KeyI', kb, sec)));
      if (isInvKey && (this.phase === 'playing' || this.phase === 'inventory')) {
        e.preventDefault();
        if (!e.repeat) {
          this.toggleInventory();
        }
        return;
      }

      if (code === 'Escape') {
        if (e.repeat) return;
        if (this.phase === 'inventory') {
          e.preventDefault();
          this.setInventoryOpen(false);
        } else if (this.phase === 'playing' && !this.pointerLocked) {
          this.setPaused(true);
        }
        return;
      }

      if (this.phase !== 'playing') return;

      if (
        code === 'Space' ||
        code === 'Tab' ||
        code === 'ArrowUp' ||
        code === 'ArrowDown' ||
        code === 'ArrowLeft' ||
        code === 'ArrowRight' ||
        ((code === 'KeyZ' || code === 'AltLeft' || code === 'AltRight') && this.hunterId === 'jiahao') ||
        isJiahaoJetBound ||
        isJiahaoStrobeBound ||
        e.ctrlKey ||
        isAnyBoundCode(code, kb, sec)
      ) {
        e.preventDefault();
      }

      this.keys.add(code);

      if (e.repeat) return;

      this.pressControlCode(code);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (
        (e.code === 'AltLeft' || e.code === 'AltRight') &&
        this.hunterId === 'jiahao' &&
        this.phase === 'playing'
      ) {
        e.preventDefault();
      }
      this.keys.delete(e.code);
      this.releaseControlCode(e.code);
    };

    const onPointerLockChange = () => {
      const nowLocked = document.pointerLockElement === canvas;
      const wasLocked = this.pointerLocked;
      this.pointerLocked = nowLocked;
      if (!nowLocked) {
        this.pendingMouseDx = 0;
        this.pendingMouseDy = 0;
      }
      if (wasLocked && !nowLocked && this.phase === 'playing') {
        this.setPaused(true);
        return;
      }
      this.emitHud(true);
    };

    const onBlur = () => {
      this.keys.clear();
      this.pendingMouseDx = 0;
      this.pendingMouseDy = 0;
      this.fireHeld = false;
      this.jiahaoJetBufferedFireTimer = 0;
      this.clearTriggerFlow();
      this.adsHeld = false;
      this.tacticalStanceHeld = false;
      this.tacticalStanceToggled = false;
      this.sprintToggleActive = false;
      this.crouchToggleActive = false;
      this.prevCrouchHeld = false;
      this.closeTacticalWheel(false);
      this.clearJiahaoDragonStepStance();
      if (this.phase === 'playing') {
        this.setPaused(true);
      }
    };

    canvas.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mouseup', onMouseUp);
    window.addEventListener('auxclick', onAuxClick);
    canvas.addEventListener('contextmenu', onContextMenu);
    window.addEventListener('mousemove', onMouseMove);
    canvas.addEventListener('wheel', onWheel, { passive: true });
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    document.addEventListener('pointerlockchange', onPointerLockChange);
    window.addEventListener('blur', onBlur);

    return () => {
      canvas.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('auxclick', onAuxClick);
      canvas.removeEventListener('contextmenu', onContextMenu);
      window.removeEventListener('mousemove', onMouseMove);
      canvas.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      document.removeEventListener('pointerlockchange', onPointerLockChange);
      window.removeEventListener('blur', onBlur);
      this.pendingMouseDx = 0;
      this.pendingMouseDy = 0;
      this.releasePointerLock();
      this.canvas = null;
    };
  }

  /** Unified keyboard + mouse-aux key dispatch (used by DOM listeners and headless tests) */
  public pressControlCode(code: string): void {
    if (this.phase !== 'playing') return;
    const kb = this.controlPrefs.keybinds;
    const sec = this.controlPrefs.secondaryKeybinds;

    // V13.5 Live instant number-key toggle while holding the [Y] tactical device wheel open
    if (this.tacWheelOpen) {
      if (code === 'Digit1') {
        this.toggleFlashlight();
        this.tacWheelToggledDuringHold = true;
        return;
      }
      if (code === 'Digit2') {
        this.toggleLaser();
        this.tacWheelToggledDuringHold = true;
        return;
      }
      if (code === 'Digit3') {
        this.toggleTacticalDevicesMaster();
        this.tacWheelToggledDuringHold = true;
        return;
      }
    }

    // Independent action checks so duplicate/shared keybinds (e.g., Space -> Jump + Strobe, MouseLeft -> Fire + Tactical Stance) ALL trigger simultaneously!
    const jiahaoJetMatched =
      this.hunterId === 'jiahao' &&
      matchesCustomBindCode(code, this.controlPrefs.jiahaoJetKey, kb, sec, this.controlPrefs.jiahaoJetKeyAlt);
    if (jiahaoJetMatched) {
      this.triggerJiahaoJet();
    }

    const jiahaoStrobeMatched =
      this.hunterId === 'jiahao' &&
      matchesCustomBindCode(code, this.controlPrefs.jiahaoStrobeKey, kb, sec, this.controlPrefs.jiahaoStrobeKeyAlt);
    if (jiahaoStrobeMatched) {
      this.triggerJiahaoStrobe();
    }

    if (code === 'KeyZ' && this.hunterId === 'jiahao') {
      this.prevKeyZHeld = true;
      this.triggerJiahaoPronePress(false);
    }
    if (
      (code === 'AltLeft' || code === 'AltRight') &&
      this.hunterId === 'jiahao' &&
      !isAnyBoundCode(code, kb, sec)
    ) {
      this.toggleJiahaoAutoDragonStep();
    }
    if (matchesAction(code, 'tacticalStance', kb, sec)) {
      this.triggerTacticalStancePress();
    }
    if (matchesAction(code, 'toggleLaser', kb, sec)) {
      if (!this.tacWheelKeyHeld && !this.isKnifeActive() && this.getActiveWeapon() && !this.ffylActive) {
        this.tacWheelKeyHeld = true;
        this.tacWheelHoldElapsed = 0;
        this.tacWheelCursorX = 0;
        this.tacWheelCursorY = 0;
        this.tacWheelHover = 'none';
        this.tacWheelToggledDuringHold = false;
      }
    }
    if (matchesAction(code, 'jump', kb, sec)) {
      this.jumpBufferTimer = 0.14;
    }
    if (matchesAction(code, 'sprint', kb, sec)) {
      this.prevSprintHeld = true;
      if (this.hunterId === 'jiahao' && this.isProne) {
        this.triggerJiahaoSprintCancelProne();
      } else if (
        this.hunterId === 'jiahao' &&
        !this.isKnifeActive() &&
        this.getActiveWeapon()?.isAwm &&
        (this.adsHeld || this.adsAlpha > 0.35) &&
        this.tacticalStanceAlpha < 0.35
      ) {
        this.toggleAwmScopeZoom();
      } else if (this.controlPrefs.sprintToggle) {
        this.sprintToggleActive = !this.sprintToggleActive;
      }
    }
    if (matchesAction(code, 'crouch', kb, sec)) {
      this.handleCrouchPress();
    }
    if (matchesAction(code, 'reload', kb, sec)) {
      if (this.gameMode === 'speedrun' && !this.reloading) {
        const activeW = this.getActiveWeapon();
        if (this.isKnifeActive() || !activeW || activeW.ammo >= activeW.magSize) {
          this.restartSpeedrun();
          return;
        }
      }
      if (this.reloading) {
        this.attemptActiveReload();
      } else {
        this.startReload();
      }
    }
    // Preserve Jiahao's dedicated Q/V isolation when Jet/Strobe uses Q/V while allowing explicit co-binds on all other keys
    if (matchesAction(code, 'interact', kb, sec) && !jiahaoJetMatched && !jiahaoStrobeMatched) {
      this.handleInteractPress();
    }
    if (matchesAction(code, 'salvage', kb, sec)) {
      if (this.hunterId === 'jiahao') {
        if (this.computeNearbyTerminal()) {
          this.interactNearbyTerminal();
        } else if (this.gameMode !== 'speedrun') {
          this.salvageInspectedLoot();
        }
      } else if (this.gameMode === 'speedrun') {
        this.triggerDiscardSkill();
      } else {
        this.salvageInspectedLoot();
      }
    }
    if (matchesAction(code, 'nova', kb, sec) && !jiahaoJetMatched && !jiahaoStrobeMatched) {
      this.triggerActionSkill();
    }
    if (matchesAction(code, 'grenade', kb, sec)) {
      this.triggerGrenade();
    }
    if (matchesAction(code, 'grapple', kb, sec) && !jiahaoJetMatched && !jiahaoStrobeMatched) {
      this.triggerGrapple();
    }
    if (matchesAction(code, 'tossCoin', kb, sec)) {
      this.tossVaultCoin();
    }
    if (
      matchesAction(code, 'kick', kb, sec) ||
      (code === 'MouseMiddle' && !isAnyBoundCode('MouseMiddle', kb, sec))
    ) {
      this.triggerKick();
    }
    if (matchesAction(code, 'inspect', kb, sec)) {
      this.triggerInspect();
    }
    if (matchesAction(code, 'switchElement', kb, sec)) {
      if (this.hunterId === 'jiahao') {
        // V12.2.2 Convenience alias (BV1mKbk6gENe 01:05): [C] can also sprint-cancel prone for Z <-> C left/right rhythm!
        if (this.isProne) {
          this.triggerJiahaoSprintCancelProne();
        }
      } else {
        this.toggleWeaponElement();
      }
    }
    if (matchesAction(code, 'cycleKnife', kb, sec)) {
      this.cycleKnifeSkin();
    }
    if (matchesAction(code, 'slot1', kb, sec)) {
      this.pressSlotKey('slot1');
    }
    if (matchesAction(code, 'slot2', kb, sec)) {
      this.pressSlotKey('slot2');
    }
    if (matchesAction(code, 'slot3', kb, sec)) {
      this.pressSlotKey('slot3');
    }
    if (matchesAction(code, 'slot4', kb, sec)) {
      this.pressSlotKey('slot4');
    }
  }

  public releaseControlCode(code: string): void {
    const kb = this.controlPrefs.keybinds;
    const sec = this.controlPrefs.secondaryKeybinds;
    if (code === 'KeyZ') {
      this.prevKeyZHeld = false;
    }
    if (matchesAction(code, 'sprint', kb, sec) && !isActionHeld(this.keys, 'sprint', kb, sec)) {
      this.prevSprintHeld = false;
    }
    if (
      matchesAction(code, 'toggleLaser', kb, sec) &&
      this.tacWheelKeyHeld &&
      !isActionHeld(this.keys, 'toggleLaser', kb, sec)
    ) {
      const wasOpen = this.tacWheelOpen;
      const hover = this.tacWheelHover;
      const toggledInside = this.tacWheelToggledDuringHold;
      this.closeTacticalWheel(true);
      if (!wasOpen) {
        this.toggleTacticalDevicesMaster();
      } else if (!toggledInside && hover !== 'none') {
        if (hover === 'flashlight') {
          this.toggleFlashlight();
        } else if (hover === 'laser') {
          this.toggleLaser();
        } else if (hover === 'all') {
          this.toggleTacticalDevicesMaster();
        }
      }
    }
    if (matchesAction(code, 'tacticalStance', kb, sec) && !isActionHeld(this.keys, 'tacticalStance', kb, sec)) {
      this.releaseTacticalStanceHold();
    }
  }

  public startNewRun(hunterId?: HunterId): void {
    this.pendingMouseDx = 0;
    this.pendingMouseDy = 0;
    if (hunterId) this.hunterId = hunterId;
    this.syncEffectiveSfxProfile();
    const def = this.getHunterDef();

    // Daily Seed PRNG setup
    if (this.dailySeedEnabled) {
      this.dailySeed = getDailySeedString();
      this.rng = createSeededRng(this.dailySeed);
    } else {
      this.dailySeed = null;
      this.rng = Math.random;
    }

    this.meta.totalRuns += 1;
    this.persistMeta();

    this.mods = defaultMods();
    this.mods.critChanceBonus = def.critBonus;
    this.mods.critMultBonus = this.meta.ranks.crit * 0.08;
    this.mods.fireRateMult = def.fireRateMult;
    this.mods.reloadSpeedMult = def.reloadSpeedMult;
    this.mods.shieldNova = def.shieldNovaOnBreak;
    if (this.hunterId === 'jiahao') {
      const awmBoltRank = this.meta.jiahaoRanks?.awmBolt ?? 0;
      if (awmBoltRank > 0) {
        this.mods.damageMult *= 1 + awmBoltRank * 0.05;
        this.mods.fireRateMult *= 1 + awmBoltRank * 0.03;
      }
    }
    this.jiahaoAwmTier = 1;
    this.jiahaoAwmXp = 0;
    this.jiahaoAwmOverclocks = 0;

    if (this.campaignEnabled) {
      const firstStage = CAMPAIGN_STAGES[0];
      this.gameMode = firstStage.mode;
      this.startArenaId = firstStage.arenaId;
      this.arenaId = firstStage.arenaId;
    } else if (this.gameMode === 'speedrun' && this.speedrunRushEnabled) {
      this.speedrunCourseId = 'speedrun-1';
      this.startArenaId = 'speedrun-1';
      this.arenaId = 'speedrun-1';
    } else {
      this.arenaId = this.startArenaId;
    }
    setActiveArena(this.arenaId);
    const arena = this.getArena();
    this.gameMode = arena.mode ?? 'arena';
    if (this.gameMode === 'speedrun') {
      this.speedrunCourseId = this.arenaId as SpeedrunCourseId;
    } else if (isTrainArenaId(this.arenaId)) {
      this.trainRouteId = this.arenaId;
    }
    const startWave = arena.startWave;

    this.maxHp = def.maxHp;
    this.hp = def.maxHp;
    this.maxShield = Math.round(def.maxShield * (1 + this.meta.ranks.shield * 0.06));
    this.shield = this.maxShield;
    this.moveSpeed = def.moveSpeed;
    this.dashMaxCooldown = def.dashCooldown;
    this.novaMaxCooldown = def.actionSkillCooldown;
    this.actionSkillDuration = def.actionSkillDuration;

    this.playerX = arena.playerSpawn[0];
    this.playerY = arena.playerSpawn[1];
    this.playerZ = arena.playerSpawn[2];
    this.skyLastSafePos = [...arena.playerSpawn];
    this.skyLastSafeYaw = 0;
    this.playerVx = 0;
    this.playerVy = 0;
    this.playerVz = 0;
    this.yaw = 0;
    this.pitch = 0;
    this.eyeHeight = PLAYER_EYE_STAND;
    this.grounded = true;
    this.doubleJumpAvailable = true;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;

    this.isSprinting = false;
    this.isCrouching = false;
    this.isSliding = false;
    this.resetJiahaoState();
    this.dashCooldown = 0;
    this.dashTimer = 0;
    this.slideElapsed = 0;
    this.slideJumpBoostTimer = 0;
    this.bhopGraceTimer = 0;
    this.camStepOffsetY = 0;
    this.sprintToggleActive = false;
    this.crouchToggleActive = false;
    this.prevCrouchHeld = false;
    this.crouchBufferTimer = 0;
    this.sprintAlpha = 0;
    this.crouchAlpha = 0;
    this.novaCooldown = 0;
    this.actionSkillActive = false;
    this.actionSkillRemaining = 0;
    this.actionSkillExtended = 0;
    this.timeWarpAlpha = 0;
    this.riftStormAlpha = 0;
    this.slashArcFlash = 0;
    this.slashArcHeavy = false;
    this.ampCrosshairActive = false;
    this.invulnTimer = 0.6;
    this.shieldRegenDelay = 0;
    this.ffylActive = false;
    this.ffylTimeLeft = 0;
    this.waveFfylCount = 0;
    this.secondWindBuffTimer = 0;
    this.playerCryoSlowTimer = 0;
    this.eliteQuota = 0;
    this.protectedRewardLootIds.clear();
    this.vampiricProjectileOwner.clear();
    this.vaultCoins = [];
    this.parriedProjectiles = [];
    this.coinCharges = this.coinMaxCharges;
    this.coinRechargeTimer = 0;
    this.parryFlashTimer = 0;
    this.waveMode = 'exterminate';
    this.adrenalineTimer = 0;
    this.vaultBeacon = null;
    this.riftPylons = [];
    this.pylonsTotal = 0;
    this.routeChoices = [];
    this.activeWaveRoute = null;
    this.vaultShrine = null;
    this.mountainStacks = 0;
    this.enchantScrolls = 0;
    this.pendingExtraUpgrades = 0;
    this.hazardPools = [];
    this.microMissiles = [];
    this.enchantShotCounter = 0;
    this.beatClock = 0;
    this.beatStreak = 0;
    this.beatHitFlashTimer = 0;
    this.musicStepIndex = -1;
    this.musicNextStepAudioTime = null;
    this.beatLastRewardedIdx = -1;
    this.clearTriggerFlow();
    // V10 run-level state reset
    this.worldTimeScale = 1.0;
    this.bulletTimeActionPulse = 0;
    this.bulletTimeLookDelta = 0;
    this.bulletTimeWasSlow = false;
    this.bulletTimeUsedThisRun = this.bulletTimeMode;
    this.runElapsedSec = 0;
    this.trainScrollDist = 0;
    this.objectiveNodes = [];
    this.trainLasers = [];
    this.skyBossSpawned = false;
    this.skyReinforceTimer = 0;
    this.skyLastSafePos = [...arena.playerSpawn];
    this.skyLastSafeYaw = 0;
    this.skyVoidRespawns = 0;
    this.trainActivatedCars.clear();
    this.trainEngineDestroyed = false;
    this.trainEscapeActive = false;
    this.trainEscapeTimer = 0;
    this.trainAlarmTimer = 0;
    this.trainLaserHitCd = 0;
    this.speedrunTimerSec = 0;
    this.speedrunTargetsTotal = 0;
    this.speedrunSurgeTimer = 0;
    this.discardFlashTimer = 0;
    this.lastDiscardSkill = null;
    this.victorySummary = null;
    // V11 run-level state reset
    this.worldTier = 1;
    this.upgradeTitle = '';
    this.trainVaultUnlocked = false;
    this.trainBossSpawned = false;
    this.trainVaultWaveSpawned = false;
    this.trainEngineLockTextCd = 0;
    this.trainEscapeMeteorTimer = 999;
    this.speedrunRushActive = !this.campaignEnabled && this.gameMode === 'speedrun' && this.speedrunRushEnabled;
    this.speedrunRushStageIndex = 0;
    this.speedrunRushElapsedSec = 0;
    this.speedrunRushSplits = [];
    this.speedrunRushBestCache = loadSpeedrunRushRecord();
    this.speedrunCheckpointPos = [...arena.playerSpawn];
    this.speedrunCheckpointYaw = 0;
    this.speedrunCheckpointIndex = 0;
    this.speedrunCheckpointsTotal = (arena.objectiveSpots ?? []).filter((s) => s.kind === 'checkpoint').length;
    this.speedrunRespawns = 0;
    this.speedrunStageStartRushSec = 0;
    this.campaignActive = this.campaignEnabled;
    this.campaignStageIndex = 0;
    this.campaignElapsedSec = 0;
    this.campaignStageElapsedSec = 0;
    this.campaignSplits = [];
    this.campaignRetries = 0;
    this.campaignBestCache = loadCampaignRecord();
    this.campaignStageEntrySnapshot = null;
    this.campaignPendingAdvance = null;
    this.campaignGateAdvance = null;
    this.campaignVaultedArsenal = null;
    this.campaignTimerFrozen = false;
    // V13 run-level reset
    this.kickCooldown = 0;
    this.kickAnimTimer = 0;
    this.pogoStreak = 0;
    this.recoilJumpDampTimer = 0;
    this.equippedChips = [];
    this.chipInventory = [];
    this.chipFlashToast = null;
    this.chipFlashToastTimer = 0;
    this.chipChainDepth = 0;
    this.chipOverchargeTimer = 0;
    this.pendingChipChoices.clear();
    this.towerLavaY = TOWER_LAVA_START_Y;
    this.towerHighestFloor = 1;
    this.towerBossSpawned = false;
    this.towerLavaHurtCd = 0;
    this.bossRetrySettlementLocked = false;
    this.introCard = null;
    this.delveDepth = 1;
    this.delveRoomCleared = false;
    this.delveExtractActive = false;
    this.delveExtractTimer = 0;
    this.delveExtractSpawnTimer = 0;
    this.secureCaseItem = null;
    this.stashState = loadVaultStash();
    this.hordeTimeLeft = HORDE_DURATION_SEC;
    this.hordeLevel = 1;
    this.hordeXp = 0;
    this.hordeXpNext = getHordeXpForLevel(1);
    this.hordeSpawnTimer = 0;
    this.hordeOrbitalRanks = defaultHordeOrbitalRanks();
    this.xpGems = [];
    this.orbitalBlades = [];
    this.autoDrones = [];
    this.hordeBladeHitCds.clear();
    this.hordeOrbitalStrikeTimer = 4.0;
    this.hordeBoss3MinSpawned = false;
    this.hordeBossFinalSpawned = false;

    const baseLoadout = createStarterLoadout(this.hunterId, this.rng);
    this.weapons =
      startWave > 1
        ? baseLoadout.map((w) => upgradeWeaponToWave(w, startWave).weapon)
        : baseLoadout;
    this.backpack = [];
    // V13 Starter Trigger Chip (non-speedrun) + Optional Vault Stash Bring-In!
    if (this.gameMode !== 'speedrun') {
      const starterChip =
        this.hunterId === 'jiahao'
          ? createTriggerChip('on-parry-or-kick', 'micro-missile-salvo', 'rare')
          : createTriggerChip('on-slide', 'auto-toss-coin', 'rare');
      this.equippedChips.push(starterChip);
      if (this.selectedStashLoadoutUids.length > 0 && this.hunterId !== 'jiahao') {
        let broughtSlot = 0;
        for (const uid of this.selectedStashLoadoutUids) {
          const entry = this.stashState.items.find((it) => it.uid === uid);
          if (!entry) continue;
          if (entry.kind === 'weapon' && broughtSlot < 2) {
            this.weapons[broughtSlot] = syncWeaponSpreadStats({ ...entry.weapon, ammo: entry.weapon.magSize });
            broughtSlot += 1;
          } else if (entry.kind === 'chip') {
            this.grantTriggerChip(cloneTriggerChip(entry.chip), true);
          }
        }
      }
    }
    this.activeSlot = 0;
    this.lastGunSlot = 0;
    this.grenadeCooldown = 0;
    this.grenadeMaxCooldown = this.getEffectiveGrenadeCooldown();
    this.grappleCooldown = 0;
    this.grappleAirKillWindow = 0;
    this.lowGravPulseTimer = 0;
    this.lowGravPulseCooldown = 14;
    this.lowGravPulseAlpha = 0;
    this.awaitingPortalWarp = false;
    this.portalAutoEnterDelay = 0;
    this.archonSecondSalvoTimer = 0;
    this.reloading = false;
    this.reloadTimer = 0;
    this.activeReload = defaultActiveReload();
    this.ripperHeat = 0;
    this.orderCharge = 0;
    this.anarchyStacks = 0;
    this.daedalusBuffTimer = 0;
    this.infinityPhase = 0;
    this.fireTimer = 0;
    this.swapTimer = 0;
    this.pendingSlot = null;
    this.adsAlpha = 0;
    this.tacticalStanceAlpha = 0;
    this.tacticalStanceHeld = false;
    this.tacticalStanceToggled = false;
    this.laserEnabled = this.controlPrefs.laserDefaultOn;
    this.flashlightEnabled = this.controlPrefs.flashlightDefaultOn ?? true;
    this.tacLastActiveMask = (this.laserEnabled ? 1 : 0) | (this.flashlightEnabled ? 2 : 0) || 3;
    this.closeTacticalWheel(false);
    this.clearJiahaoC4Action();
    this.awmScopeZoom = 3;
    this.awmScopeZoomAlpha = 0;
    this.laserHitValid = false;
    this.laserHitEnemy = false;
    this.fovDeg = this.getBaseHipVfovDeg();
    this.fovSnapPending = false;
    this.inspectTimer = 0;
    this.inspectKind = 'none';
    this.inspectBanner = null;
    this.inspectChainCount = 0;
    this.knifeDrawTimer = 0;
    this.knifeHolsterGraceTimer = 0;
    this.weaponTwitchTimer = 0;
    this.weaponDrawTimer = 0;
    this.quickSwitchStreak = 0;
    this.quickSwitchStreakTimer = 0;
    this.meleeCooldown = 0;
    this.meleeSwingTimer = 0;
    this.meleeSwingHeavy = false;
    this.meleeComboStep = 0;
    this.meleeNextComboStep = 0;
    this.meleeComboResetTimer = 0;
    this.knifeDrawVariant = 0;
    this.knifeDrawStyle = 'toss';
    this.knifeDrawLockPunched = true;
    this.meleeHoldArmed = true;
    this.elementSwitchTimer = 0;
    this.lastRunRank = null;
    this.hitMarkerTimer = 0;
    this.hitMarkerMaxTimer = 0.14;
    this.hitMarkerKill = false;
    this.hitMarkerCrit = false;
    this.hitMarkerHeadshot = false;
    this.hitMarkerBreak = null;
    this.hitMarkerLayer = null;
    this.killFlashTimer = 0;
    this.camPunchPitch = 0;
    this.camPunchPitchVel = 0;
    this.xpGems = [];
    this.orbitalBlades = [];
    this.autoDrones = [];
    this.towerLavaY = TOWER_LAVA_START_Y;
    this.camPunchRoll = 0;
    this.camPunchRollVel = 0;
    this.fovKick = 0;
    this.fovKickVel = 0;
    this.camStepOffsetY = 0;
    this.bhopGraceTimer = 0;
    this.reactionFlashTimer = 0;
    this.hitstopTimer = 0;
    this.impactFrameTimer = 0;
    this.impactVictimId = null;
    this.impactVictimPose = null;
    this.sfxOnomatopoeiaCooldown = 0;
    this.resetViewModelRecoil();
    this.shakeMag = 0;

    this.wave = startWave;
    this.score = 0;
    this.kills = 0;
    this.headshots = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.styleScore = 0;
    this.styleRank = 'D';
    this.styleEvents = [];
    this.styleRankPop = 0;
    this.maxStyleRankRun = 'D';
    this.styleLastEventKind = '';
    this.styleSameKindStreak = 0;
    this.legendariesFound = 0;
    this.runShardsEarned = 0;
    this.newCodexDiscoveries = [];
    this.runReactions = 0;
    this.runPerfectReloads = 0;
    this.runGoblinKills = 0;
    this.runBossCrystalKills = 0;
    this.bossCrystalsBrokenThisBoss = false;
    this.runGrappleAirKills = 0;
    this.runArchonKills = 0;
    this.sssQuipPlayedThisRun = false;
    this.upgradeChoices = [];
    this.appliedUpgrades = [];

    this.enemies = [];
    this.loots = [];
    this.mines = [];
    this.thrownWeapons = [];
    this.grappleBeam = null;
    this.activeGrenades = [];
    this.resetJiahaoState();
    this.singularities = [];
    this.singularityPulledIds.clear();
    this.homingMissiles = [];
    this.meteorStrikes = [];
    this.vaultPortal = null;
    this.nearbyTerminal = null;
    this.comicCallout = null;
    this.activeBarrier = null;
    this.swordWaves = [];
    this.energyOrbs = [];
    this.bossCrystals = [];
    this.bossLaser = null;
    this.enemyProjectiles = [];
    this.tracers = [];
    this.rings = [];
    this.particles = [];
    this.floatingTexts = [];
    this.targetDamageAccumMap.clear();
    this.damageIndicators = [];
    this.keys.clear();
    this.clearTouchInputs();

    this.phase = 'playing';
    if (this.campaignActive) {
      this.captureCampaignStageSnapshot();
    }
    this.spawnCrates();
    this.spawnJumpPads();
    this.spawnGrappleAnchors();
    this.initTerminals();
    if (this.gameMode === 'arena') {
      this.startWave(startWave);
      if (this.campaignActive) {
        const first = CAMPAIGN_STAGES[0];
        this.showBanner(`🏆 凯罗斯完整战役 1/${CAMPAIGN_STAGES.length} · ${first.name}`, first.accentHex, 2.4);
      }
    } else {
      this.initWorldModeRun();
    }
    this.triggerStageIntroBriefing();
    this.syncActiveMusicTrack(false);
    this.requestPointerLock();
    this.emitHud(true);
  }

  public setPaused(paused: boolean): void {
    if (paused && this.phase === 'playing') {
      this.clearCameraFeedback();
      this.closeTacticalWheel(false);
      this.phase = 'paused';
      this.keys.clear();
      this.clearTouchInputs();
      this.sprintToggleActive = false;
      this.crouchToggleActive = false;
      this.prevCrouchHeld = false;
      this.closeTacticalWheel(false);
      this.clearJiahaoDragonStepStance();
      this.releasePointerLock();
      this.emitHud(true);
    } else if (!paused && this.phase === 'paused') {
      this.phase = 'playing';
      this.keys.clear();
      this.clearTouchInputs();
      this.prevCrouchHeld = false;
      this.requestPointerLock();
      this.emitHud(true);
    }
  }

  public saveRunToSlot(slotIndex: number, customLabel?: string): boolean {
    if (
      this.phase !== 'playing' &&
      this.phase !== 'paused' &&
      this.phase !== 'inventory' &&
      this.phase !== 'upgrade'
    ) {
      return false;
    }
    const arenaName = this.getArena()?.name ?? this.arenaId;
    const data: RunSaveData = {
      version: 1,
      slotIndex,
      savedAt: Date.now(),
      label: customLabel?.trim() || `${arenaName} · W${this.wave}`,
      gameMode: this.gameMode,
      arenaId: this.arenaId,
      startArenaId: this.startArenaId,
      hunterId: this.hunterId,
      mayhemLevel: this.mayhemLevel,
      campaignEnabled: this.campaignEnabled,
      campaignStageIndex: this.campaignStageIndex,
      delveDepth: this.delveDepth,
      wave: this.wave,
      score: this.score,
      kills: this.kills,
      hp: Math.max(1, Math.round(this.hp)),
      maxHp: this.maxHp,
      shield: Math.max(0, Math.round(this.shield)),
      maxShield: this.maxShield,
      weapons: this.weapons.map((w) => ({ ...w })),
      activeWeaponIdx: this.activeSlot,
      backpack: this.backpack.map((w) => ({ ...w })),
      triggerChips: this.equippedChips.map((c) => ({ ...c })),
      mods: { ...this.mods },
      pickedUpgrades: [],
      jiahaoAwmTier: this.jiahaoAwmTier,
      jiahaoAwmXp: this.jiahaoAwmXp,
      jiahaoAwmOverclocks: this.jiahaoAwmOverclocks,
    };
    const ok = writeRunSave(slotIndex, data);
    if (ok) {
      this.emitHud(true);
    }
    return ok;
  }

  public loadRunFromSlot(slotIndex: number): boolean {
    const save = loadRunSave(slotIndex);
    if (!save) return false;

    this.campaignEnabled = save.campaignEnabled;
    this.mayhemLevel = save.mayhemLevel;
    this.startArenaId = save.startArenaId;
    this.arenaId = save.arenaId;
    this.gameMode = save.gameMode;
    this.campaignStageIndex = save.campaignStageIndex ?? 0;
    this.delveDepth = save.delveDepth ?? 1;

    this.startNewRun(save.hunterId);

    this.arenaId = save.arenaId;
    this.gameMode = save.gameMode;
    setActiveArena(this.arenaId);

    this.mods = { ...defaultMods(), ...save.mods };
    this.maxHp = Math.max(1, save.maxHp);
    this.hp = clamp(save.hp, 1, this.maxHp);
    this.maxShield = Math.max(0, save.maxShield);
    this.shield = clamp(save.shield, 0, this.maxShield);
    this.score = save.score ?? 0;
    this.kills = save.kills ?? 0;
    this.jiahaoAwmTier = save.jiahaoAwmTier ?? 1;
    this.jiahaoAwmXp = save.jiahaoAwmXp ?? 0;
    this.jiahaoAwmOverclocks = save.jiahaoAwmOverclocks ?? 0;

    if (Array.isArray(save.weapons) && save.weapons.length > 0) {
      this.weapons = save.weapons.map((w) => syncWeaponSpreadStats(w));
      this.activeSlot = clamp(save.activeWeaponIdx ?? 0, 0, Math.max(0, this.weapons.length - 1));
    }
    this.backpack = Array.isArray(save.backpack) ? save.backpack.map((w) => syncWeaponSpreadStats(w)) : [];
    this.equippedChips = Array.isArray(save.triggerChips)
      ? save.triggerChips.filter((c): c is NonNullable<typeof c> => c !== null).map((c) => ({ ...c }))
      : [];

    this.startWave(Math.max(1, save.wave || 1));
    this.phase = 'playing';
    this.requestPointerLock();
    this.emitHud(true);
    return true;
  }

  public setInventoryOpen(open: boolean): void {
    if (open && this.gameMode === 'speedrun') return;
    if (open && this.phase === 'playing') {
      this.clearCameraFeedback();
      // CRITICAL red line: set phase BEFORE releasePointerLock so pointerlockchange never switches to 'paused'!
      this.phase = 'inventory';
      if (this.pendingSlot !== null) {
        this.activeSlot = this.pendingSlot;
        this.pendingSlot = null;
        this.swapTimer = 0;
      }
      this.knifeHolsterGraceTimer = 0;
      this.weaponTwitchTimer = 0;
      this.weaponDrawTimer = 0;
      this.quickSwitchStreak = 0;
      this.quickSwitchStreakTimer = 0;
      this.keys.clear();
      this.clearTouchInputs();
      this.sprintToggleActive = false;
      this.crouchToggleActive = false;
      this.prevCrouchHeld = false;
      this.closeTacticalWheel(false);
      this.clearJiahaoDragonStepStance();
      this.cancelInspect();
      this.releasePointerLock();
      this.sound.playInventoryOpen(true);
      this.emitHud(true);
    } else if (!open && this.phase === 'inventory') {
      this.phase = 'playing';
      this.keys.clear();
      this.clearTouchInputs();
      this.prevCrouchHeld = false;
      this.sound.playInventoryOpen(false);
      this.requestPointerLock();
      this.emitHud(true);
    }
  }

  public toggleInventory(): void {
    if (this.phase === 'playing') {
      this.setInventoryOpen(true);
    } else if (this.phase === 'inventory') {
      this.setInventoryOpen(false);
    }
  }

  public returnToTitle(): void {
    this.pendingMouseDx = 0;
    this.pendingMouseDy = 0;
    this.clearCameraFeedback();
    this.closeTacticalWheel(false);
    this.clearJiahaoC4Action();
    this.resetJiahaoState();
    this.campaignPendingAdvance = null;
    this.campaignGateAdvance = null;
    this.campaignVaultedArsenal = null;
    this.campaignTimerFrozen = false;
    this.phase = 'title';
    this.keys.clear();
    this.clearTouchInputs();
    if (this.campaignEnabled) {
      const stage = CAMPAIGN_STAGES[clamp(this.campaignStartStageIndex, 0, CAMPAIGN_STAGES.length - 1)];
      this.gameMode = stage.mode;
      this.startArenaId = stage.arenaId;
      this.arenaId = stage.arenaId;
      setActiveArena(stage.arenaId);
    }
    this.releasePointerLock();
    this.sound.setMusicVolume(this.musicVolume);
    this.syncEffectiveSfxProfile();
    this.resetTitlePreview();
  }

  /** V11.5 Loadout slot key mapping: 1=Primary1(0), 2=Primary2(1), 3=Knife(3 / re-press chains inspect!), 4=Sidearm(2) */
  public pressSlotKey(action: 'slot1' | 'slot2' | 'slot3' | 'slot4'): void {
    if (this.phase !== 'playing') return;
    if (this.hunterId === 'jiahao' && (action === 'slot2' || action === 'slot4')) {
      this.triggerJiahaoEmote(action === 'slot2' ? 'thumbs-down' : 'iced-tea-shot');
      return;
    }
    if (action === 'slot1') {
      if (this.hunterId === 'jiahao' && this.jiahaoEmoteKind !== 'none' && this.activeSlot === 0 && this.pendingSlot === null) {
        this.cancelJiahaoEmote();
      }
      this.switchSlot(0);
    } else if (action === 'slot2') {
      this.switchSlot(1);
    } else if (action === 'slot3') {
      if (this.activeSlot === KNIFE_SLOT && this.pendingSlot === null) {
        this.knifeHolsterGraceTimer = 0;
        this.triggerInspect();
      } else {
        this.switchSlot(KNIFE_SLOT);
      }
    } else {
      this.switchSlot(2);
    }
  }

  /** V11.5 Wheel cycle order: [0 (主1), 1 (主2), KNIFE_SLOT (3 刀), 2 (副4)] — or AWM 3x/7x zoom / 3P orbit zoom! */
  public cycleWeaponWheel(deltaY: number): void {
    if (this.phase !== 'playing') return;
    if (this.tacWheelOpen) return;
    if (this.jiahaoEmoteKind === 'iced-tea-shot' && this.jiahaoEmoteTimer > 0) {
      this.jiahaoEmoteCamDist = clamp(
        this.jiahaoEmoteCamDist + (deltaY > 0 ? 0.28 : -0.28),
        2.2,
        4.6
      );
      return;
    }
    const tacBind = this.controlPrefs.keybinds.tacticalStance;
    const tacBindAlt = this.controlPrefs.secondaryKeybinds?.tacticalStance ?? '';
    const isAimingAny = this.adsHeld || this.adsAlpha > 0.2 || this.tacticalStanceAlpha > 0.2;
    if (
      !this.isKnifeActive() &&
      this.getActiveWeapon() &&
      this.controlPrefs.tacticalStanceMode === 'scope-toggle' &&
      (isWheelBindCode(tacBind) || isWheelBindCode(tacBindAlt)) &&
      isAimingAny
    ) {
      if (matchesWheelDelta(tacBind, deltaY) || matchesWheelDelta(tacBindAlt, deltaY)) {
        if (this.elapsed - this.lastWheelTacToggleElapsed >= 0.09) {
          this.lastWheelTacToggleElapsed = this.elapsed;
          this.triggerTacticalStancePress();
        }
        return;
      }
      // Guard: opposite-direction scroll while aiming/tactical-stance never accidentally swaps to knife mid-ADS
      if (!this.getActiveWeapon()?.isAwm || this.tacticalStanceAlpha >= 0.35) {
        return;
      }
    }
    if (
      !this.isKnifeActive() &&
      this.getActiveWeapon()?.isAwm &&
      (this.adsHeld || this.adsAlpha > 0.25) &&
      this.tacticalStanceAlpha < 0.35
    ) {
      if (deltaY < 0) {
        this.setAwmScopeZoom(7);
      } else if (deltaY > 0) {
        this.setAwmScopeZoom(3);
      }
      return;
    }
    const slots = [0, 1, KNIFE_SLOT, 2].filter((s) => s === KNIFE_SLOT || s < this.weapons.length);
    if (slots.length <= 1) return;
    const current = this.pendingSlot ?? this.activeSlot;
    const curIdx = Math.max(0, slots.indexOf(current));
    const dir = deltaY > 0 ? 1 : -1;
    const nextSlot = slots[(curIdx + dir + slots.length) % slots.length];
    this.switchSlot(nextSlot);
  }

  public switchSlot(idx: number): void {
    if (this.hunterId === 'jiahao' && idx !== 0 && idx !== KNIFE_SLOT) return;
    if (idx !== KNIFE_SLOT && (idx < 0 || idx >= this.weapons.length)) return;
    if (idx === this.activeSlot && this.pendingSlot === null) return;
    this.awmBoltDelayTimer = 0;
    this.awmBoltTimer = 0;
    const prevSlot = this.activeSlot;
    const prevWasGun = prevSlot !== KNIFE_SLOT && prevSlot >= 0 && prevSlot < this.weapons.length;
    const wasHolsterGrace = this.knifeHolsterGraceTimer > 0;
    const wasEarlyKnifeDraw =
      prevSlot === KNIFE_SLOT &&
      this.knifeDrawTimer > 0 &&
      this.knifeDrawDuration - this.knifeDrawTimer <= 0.26;

    this.clearTriggerFlow();
    this.reloading = false;
    this.reloadTimer = 0;
    this.activeReload.active = false;
    this.activeReload.progress = 0;
    this.activeReload.attempted = false;
    this.activeReload.perfectBuffShots = 0;
    this.orderCharge = 0;
    this.resetViewModelRecoil();
    this.cancelInspect();
    this.meleeSwingTimer = 0;
    this.meleeSwingHeavy = false;
    this.meleeComboStep = 0;
    this.meleeNextComboStep = 0;
    this.meleeComboResetTimer = 0;

    if (idx === KNIFE_SLOT) {
      this.adsHeld = false;
      this.tacticalStanceHeld = false;
      this.tacticalStanceToggled = false;
      // V13.4 Cross-feature guard: abort active weapon strobe when switching to knife so spin stays clean & zero phantom blind
      if (this.jiahaoStrobeTimer > 0) {
        this.jiahaoStrobeTimer = 0;
        this.jiahaoStrobePulse = 0;
        this.jiahaoStrobeHitIds.clear();
      }
      this.activeSlot = KNIFE_SLOT;
      this.pendingSlot = null;
      this.swapTimer = 0;
      this.weaponDrawTimer = 0;
      this.weaponTwitchTimer = 0;
      // 刚开完枪仍按着 LMB：先松开才允许长按连砍（新按下仍立即出刀）
      this.meleeHoldArmed = !this.fireHeld;
      if (prevWasGun) {
        // 开镜切刀 = 瞬间退镜：ADS/战术姿态归零，FOV 下一帧直接落腰射
        if (this.adsAlpha > 0.02 || this.tacticalStanceAlpha > 0.02) this.fovSnapPending = true;
        this.adsAlpha = 0;
        this.tacticalStanceAlpha = 0;
      }
      if (this.phase === 'inventory' || this.phase === 'paused') {
        this.knifeHolsterGraceTimer = 0;
        this.knifeDrawTimer = 0;
        this.sound.playKnifeDraw(this.knifeSkin);
      } else if (prevWasGun) {
        // CS/Valorant hyper 3-1 holster grace: gun snaps to full tuck in ~26ms while holding 68ms (150ms during streak)
        // so ultra-fast 3-1-3-1 spam never strobes the knife; LMB/RMB melee still cuts in at 0ms!
        const graceDur = this.quickSwitchStreak >= 1 ? 0.15 : 0.068;
        this.knifeHolsterGraceDuration = graceDur;
        this.knifeHolsterGraceTimer = graceDur;
        this.knifeHolsterFromGunSlot = prevSlot;
        this.knifeDrawTimer = 0;
        const prevIsSidearm = this.weapons[prevSlot]?.archetype === 'sidearm';
        this.sound.playQuickSwitchTick(prevIsSidearm, 'tuck', this.quickSwitchStreak);
      } else {
        this.startKnifeDrawFlourish(this.knifeSkin, true);
      }
      this.emitHud();
      return;
    }

    this.lastGunSlot = idx;
    this.knifeHolsterGraceTimer = 0;
    this.knifeDrawTimer = 0;
    this.activeSlot = idx;
    this.pendingSlot = null;

    if (this.phase === 'inventory' || this.phase === 'paused') {
      this.swapTimer = 0;
      this.weaponDrawTimer = 0;
      this.weaponTwitchTimer = 0;
      this.sound.playSwap(this.weapons[idx]?.archetype === 'sidearm');
    } else {
      const isSidearm = this.weapons[idx]?.archetype === 'sidearm';
      if (wasHolsterGrace || wasEarlyKnifeDraw) {
        // Hyper CS/Valorant 3-1 "鬼畜抖枪": explosive 78ms gun whip-back & bolt-slam (sidearm 64ms), zero sluggishness!
        this.quickSwitchStreak = Math.min(12, this.quickSwitchStreak + 1);
        this.quickSwitchStreakTimer = 0.65;
        this.weaponTwitchDuration = isSidearm ? 0.072 : 0.088;
        this.weaponTwitchTimer = this.weaponTwitchDuration;
        this.weaponDrawTimer = 0;
        this.swapDuration = isSidearm ? 0.045 : 0.052;
        this.swapTimer = this.swapDuration;
        this.sound.playQuickSwitchTick(isSidearm, 'snap', this.quickSwitchStreak);
      } else {
        this.quickSwitchStreak = 0;
        this.quickSwitchStreakTimer = 0;
        this.weaponTwitchTimer = 0;
        this.weaponDrawDuration = isSidearm ? 0.21 : 0.28;
        this.weaponDrawTimer = this.weaponDrawDuration;
        this.swapDuration = isSidearm ? 0.12 : 0.19;
        this.swapTimer = this.swapDuration;
        this.sound.playSwap(isSidearm);
      }
    }
    this.emitHud();
  }

  public applyUpgrade(upgradeId: string): void {
    if (this.phase !== 'upgrade') return;
    this.appliedUpgrades.push(upgradeId);

    // V13 Horde Bonk Orbital Sub-Weapons & Trigger Chip Draft Picks
    if (upgradeId.startsWith('horde-')) {
      const subId = upgradeId.slice(6) as OrbitalSubWeaponId;
      if (subId in this.hordeOrbitalRanks) {
        const meta = ORBITAL_SUBWEAPON_META[subId];
        this.hordeOrbitalRanks[subId] = Math.min(meta.maxRank, (this.hordeOrbitalRanks[subId] ?? 0) + 1);
        this.syncHordeOrbitals();
        this.showBanner(`⚡ ${meta.name} 升至 Lv.${this.hordeOrbitalRanks[subId]}!`, meta.accentHex, 1.8);
      }
    } else if (upgradeId.startsWith('v13-chip-')) {
      const chip = this.pendingChipChoices.get(upgradeId);
      if (chip) {
        this.pendingChipChoices.delete(upgradeId);
        this.grantTriggerChip(chip, true);
      }
    }

    switch (upgradeId) {
      case 'crit-ricochet':
        this.mods.critChanceBonus += 0.1;
        this.mods.critRicochet = true;
        break;
      case 'shield-nova':
        if (!this.mods.shieldLockedZero) {
          this.maxShield = Math.round(this.maxShield * 1.45);
          this.shield = this.maxShield;
        }
        this.mods.shieldNova = true;
        break;
      case 'dash-mines':
        this.dashMaxCooldown = Math.max(0.45, this.dashMaxCooldown * 0.75);
        this.mods.dashMines = true;
        break;
      case 'overclock-rof':
        this.mods.fireRateMult *= 1.16;
        this.mods.damageMult *= 1.08;
        break;
      case 'quick-hands':
        this.mods.reloadSpeedMult *= 1.35;
        this.mods.magMult *= 1.35;
        for (const w of this.weapons) {
          if (w.isAwm) {
            w.magSize = 999;
            w.ammo = 999;
            continue;
          }
          w.magSize = Math.max(1, Math.round(w.baseMagSize * this.mods.magMult));
          w.ammo = w.magSize;
        }
        break;
      case 'elemental-surge':
        this.mods.elementBonus *= 1.3;
        this.mods.novaCooldownMult *= 0.8;
        break;
      case 'vamp-siphon':
        this.maxHp += 35;
        this.hp = Math.min(this.maxHp, this.hp + 50);
        this.mods.vampHealHp += 10;
        this.mods.vampHealShield += 16;
        break;
      case 'heavy-caliber':
        this.mods.damageMult *= 1.16;
        this.mods.pierceBonus += 1;
        break;
      case 'orbital-echo':
        this.mods.novaCooldownMult *= 0.72;
        this.mods.novaPowerMult *= 1.32;
        break;
      case 'second-wind-pro':
        this.mods.ffylBonusTime += 3;
        this.mods.critMultBonus += 0.25;
        break;
      case 'lucky-vault': {
        this.mods.luckyLoot += 1.4;
        const fwd = cameraForward(this.yaw, 0);
        const luckyLoot = this.dropLootAt(
          this.playerX + fwd[0] * 3.4,
          this.playerZ + fwd[2] * 3.4,
          this.wave + 1,
          'epic'
        );
        this.protectedRewardLootIds.add(luckyLoot.id);
        break;
      }
      case 'cryo-shatter':
        this.mods.critMultBonus += 0.32;
        this.mods.critChanceBonus += 0.08;
        break;
      // V4 Build Archetype & Chaos Upgrades
      case 'shadow-backstab':
        this.mods.backstabCritMult *= 1.65;
        this.mods.backstabResetsSlide = true;
        break;
      case 'blade-vortex':
        this.mods.meleeRangeMult *= 1.4;
        this.mods.heavyMeleeShockwave = true;
        break;
      case 'combo-momentum':
        this.mods.styleScaling = true;
        break;
      case 'aerial-gunsmith':
        this.mods.aerialDamageMult *= 1.52;
        this.mods.aerialSpreadMult *= 0.6;
        break;
      case 'perfect-reload-pro':
        this.mods.perfectReloadDmgMult = Math.max(this.mods.perfectReloadDmgMult, 1.42);
        this.mods.perfectReloadShield += 20;
        break;
      case 'elemental-catalyst':
        this.mods.reactionDamageMult *= 1.52;
        this.mods.reactionRadiusMult *= 1.3;
        break;
      case 'tediore-cluster':
        this.mods.tedioreCluster = true;
        break;
      case 'chaos-glass-cannon':
        this.mods.chaosGlassCannon = true;
        this.mods.damageMult *= 1.42;
        this.mods.novaPowerMult *= 1.25;
        if (!this.mods.shieldLockedZero) {
          this.maxShield = Math.max(10, Math.round(this.maxShield * 0.65));
          this.shield = Math.min(this.shield, this.maxShield);
        }
        break;
      case 'chaos-headhunter':
        this.mods.critMultBonus += 0.65;
        this.mods.bodyDamageMult *= 0.72;
        break;
      case 'chaos-blood-pact':
        this.maxHp += 110;
        this.hp = Math.min(this.maxHp, this.hp + 110);
        this.moveSpeed = Number((this.moveSpeed * 1.22).toFixed(2));
        this.mods.vampHealHp += 35;
        this.mods.shieldLockedZero = true;
        this.maxShield = 0;
        this.shield = 0;
        break;
      // V12.4 Hunter Jiahao Exclusive 16-Card Build Pool (V13.1 anti-inflation tuned)
      case 'jh-quick-bolt':
        this.mods.fireRateMult *= 1.14;
        this.mods.damageMult *= 1.07;
        break;
      case 'jh-dragon-pierce':
        this.mods.damageMult *= 1.14;
        this.mods.pierceBonus += 2;
        this.mods.jhPierceDamageStep += 0.12;
        break;
      case 'jh-headshot-ricochet':
        this.mods.critChanceBonus += 0.1;
        this.mods.critRicochet = true;
        this.mods.jhHeadshotShieldHeal += 15;
        break;
      case 'jh-tactical-focus':
        this.mods.jhTacticalFocusDmgMult *= 1.16;
        this.mods.jhTacticalFocusCritMultAdd += 0.3;
        break;
      case 'jh-jet-overdrive':
        this.mods.jhJetCooldownMult *= 0.78;
        this.mods.jhJetStateDmgMult *= 1.2;
        this.novaMaxCooldown = this.getEffectiveActionSkillCooldown();
        this.dashMaxCooldown = this.novaMaxCooldown;
        break;
      case 'jh-apex-sniper':
        this.mods.aerialDamageMult *= 1.32;
        this.mods.aerialSpreadMult *= 0.55;
        this.mods.jhAirKillHealHp += 16;
        this.mods.jhAirKillHealShield += 22;
        break;
      case 'jh-kinetic-surge':
        this.mods.jhKineticShockwave = true;
        this.mods.jhKineticSpeedBonus += 0.12;
        break;
      case 'jh-jet-shrapnel':
        this.mods.jhJetShrapnel = true;
        break;
      case 'jh-c4-twin':
        this.mods.jhC4CooldownMult *= 0.78;
        this.mods.jhC4DamageMult *= 1.28;
        this.mods.jhC4RadiusMult *= 1.25;
        this.grenadeMaxCooldown = this.getEffectiveGrenadeCooldown();
        break;
      case 'jh-c4-shockwave':
        this.mods.jhC4Shockwave = true;
        break;
      case 'jh-c4-snipe-detonate':
        this.mods.jhC4SnipeDetonate = true;
        break;
      case 'jh-gambler-nerve':
        this.mods.jhGamblerNerve = true;
        break;
      case 'jh-dragon-evade':
        this.mods.jhDragonEvade = true;
        break;
      case 'jh-parry-master':
        this.mods.jhParryMaster = true;
        break;
      case 'jh-chaos-one-shot':
        this.mods.damageMult *= 1.4;
        this.mods.critMultBonus += 0.55;
        this.mods.bodyDamageMult *= 0.65;
        if (!this.mods.shieldLockedZero) {
          this.maxShield = Math.max(10, Math.round(this.maxShield * 0.65));
          this.shield = Math.min(this.shield, this.maxShield);
        }
        break;
      case 'jh-chaos-zero-miss':
        this.mods.fireRateMult *= 1.22;
        this.moveSpeed = Number((this.moveSpeed * 1.16).toFixed(2));
        this.mods.vampHealHp += 18;
        this.mods.vampHealShield += 20;
        this.maxHp = Math.max(40, Math.round(this.maxHp * 0.75));
        this.hp = Math.min(this.hp, this.maxHp);
        break;
    }

    if (this.mods.shieldLockedZero) {
      this.maxShield = 0;
      this.shield = 0;
    }

    this.sound.playLootDrop('legendary');

    // V9 Extra Upgrade Route Bonus: stay in 'upgrade' phase for 2nd card selection!
    if (this.pendingExtraUpgrades > 0) {
      this.pendingExtraUpgrades -= 1;
      this.upgradeChoices = pickUpgradeDraft(this.appliedUpgrades, this.rng, this.hunterId);
      this.emitHud(true);
      return;
    }

    this.phase = 'playing';

    // V11 World Modes (Sky Islands / Train Heist): resume seamlessly in-place without triggering Classic Arena startWave!
    if (this.gameMode !== 'arena') {
      this.upgradeTitle = '';
      this.requestPointerLock();
      this.emitHud(true);
      return;
    }

    // Stage 1 Wave 5 clear -> stay in Plaza intermission with Vault Portal active so player can loot Boss drops,
    // use Moxxi Slot / Marcus Forge, and warp seamlessly into Stage 2 (Citadel Wave 6) when ready!
    if (this.arenaId === 'plaza' && this.wave === 5) {
      const portalSpot = this.getArena().portalSpot;
      this.awaitingPortalWarp = true;
      this.portalAutoEnterDelay = 1.0;
      this.routeChoices = [];
      this.vaultPortal = {
        active: true,
        x: portalSpot[0],
        y: portalSpot[1],
        z: portalSpot[2],
        radius: 2.4,
        targetArena: 'citadel',
        pulse: 0,
      };
      this.spawnRing(portalSpot[0], portalSpot[1] + 0.4, portalSpot[2], [0.0, 0.88, 1.0], 7.5);
      this.triggerComicCallout('portal');
      this.showBanner('✦ 秘藏传送门已开 · 走入中央或按 [E] 进第二幕', '#00D2FF', 2.4);
      this.requestPointerLock();
      this.emitHud(true);
      return;
    }

    this.wave += 1;
    this.startWave(this.wave);
    this.requestPointerLock();
    this.emitHud(true);
  }

  public spawnCrates(): void {
    const arena = this.getArena();
    this.crates = arena.crateSpots.map((pos) => ({
      id: this.nextEntityId++,
      x: pos[0],
      y: pos[1],
      z: pos[2],
      halfSize: 0.68,
      height: 1.06,
      hp: 55,
      maxHp: 55,
      flash: 0,
    }));
  }

  public spawnJumpPads(): void {
    const arena = this.getArena();
    this.jumpPads = arena.jumpPadSpots.map((p) => ({
      id: p.id,
      x: p.pos[0],
      y: p.pos[1],
      z: p.pos[2],
      radius: 1.85,
      boostX: p.boostX,
      boostZ: p.boostZ,
      cooldown: 0,
      pulse: 0,
    }));
  }

  public spawnGrappleAnchors(): void {
    const arena = this.getArena();
    this.grappleAnchors = arena.grappleAnchors.map((pos, idx) => ({
      id: `${arena.id}-anchor-${idx}`,
      x: pos[0],
      y: pos[1],
      z: pos[2],
    }));
  }

  private initTerminals(): void {
    const arena = this.getArena();
    this.slotMachine = {
      x: arena.slotMachineSpot[0],
      y: arena.slotMachineSpot[1],
      z: arena.slotMachineSpot[2],
      spinningTimer: 0,
      cooldown: 0,
      lastOutcome: null,
      lastOutcomeTimer: 0,
      usesThisWave: 0,
    };
    this.slotPendingOutcome = null;
    this.upgradeStation = {
      x: arena.upgradeStationSpot[0],
      y: arena.upgradeStationSpot[1],
      z: arena.upgradeStationSpot[2],
      flash: 0,
      cooldown: 0,
    };
  }

  private generateWaveContract(waveNum: number): WaveContract {
    const kinds: WaveContract['kind'][] = [
      'aerial-kills',
      'reactions',
      'melee-kills',
      'headshots',
      'speed-clear',
    ];
    const kind = kinds[Math.floor(this.rng() * kinds.length) % kinds.length];
    if (kind === 'aerial-kills') {
      const target = waveNum >= 3 ? 3 : 2;
      return {
        id: `contract-w${waveNum}`,
        kind,
        title: `滞空击杀 ${target} 名敌军`,
        progress: 0,
        target,
        completed: false,
        rewardClaimed: false,
      };
    }
    if (kind === 'reactions') {
      const target = waveNum >= 4 ? 3 : 2;
      return {
        id: `contract-w${waveNum}`,
        kind,
        title: `触发 ${target} 次元素组合反应`,
        progress: 0,
        target,
        completed: false,
        rewardClaimed: false,
      };
    }
    if (kind === 'melee-kills') {
      const target = 2;
      return {
        id: `contract-w${waveNum}`,
        kind,
        title: `近战刀槽击杀 ${target} 名敌军`,
        progress: 0,
        target,
        completed: false,
        rewardClaimed: false,
      };
    }
    if (kind === 'headshots') {
      const target = waveNum >= 3 ? 4 : 3;
      return {
        id: `contract-w${waveNum}`,
        kind,
        title: `爆头击杀 ${target} 名敌军`,
        progress: 0,
        target,
        completed: false,
        rewardClaimed: false,
      };
    }
    const timeLimit = Math.max(24, 38 - waveNum);
    return {
      id: `contract-w${waveNum}`,
      kind: 'speed-clear',
      title: `${timeLimit} 秒内肃清本波敌军`,
      progress: 0,
      target: 1,
      completed: false,
      rewardClaimed: false,
      timeLimit,
      elapsed: 0,
    };
  }

  private advanceWaveContract(kind: WaveContract['kind'], amount = 1): void {
    const c = this.waveContract;
    if (!c || c.completed || c.kind !== kind) return;
    c.progress = Math.min(c.target, c.progress + amount);
    if (c.progress >= c.target) {
      this.completeWaveContract();
    }
  }

  private completeWaveContract(): void {
    const c = this.waveContract;
    if (!c || c.completed) return;
    c.completed = true;
    c.rewardClaimed = true;
    const mayhem = this.getMayhemDef();
    const shards = Math.max(5, Math.round(5 * mayhem.shardMult));
    this.grantVaultShards(shards);
    const minRarity: RarityId = this.wave >= 3 || this.mayhemLevel >= 2 ? 'legendary' : 'epic';
    const contractLoot = this.dropLootAt(0, 0, this.wave + 1, minRarity);
    this.protectedRewardLootIds.add(contractLoot.id);
    this.spawnRing(0, 0.9, 0, [1.0, 0.78, 0.1], 6.5);
    this.addStylePoints('contract', '悬赏完成!', 24, '#FFB900');
    this.sound.playContractComplete();
    this.showBanner(`★ 悬赏完成：${c.title} · 中央祭坛空投神枪 +${shards} 碎片!`, '#FFB900', 3.0);
    this.emitHud();
  }

  public startWave(waveNum: number): void {
    this.wave = waveNum;
    this.waveClearDelay = 0;
    this.waveFfylCount = 0;
    this.playerCryoSlowTimer = 0;
    this.spawnQueue = [];
    this.bossCrystals = [];
    this.bossLaser = null;
    this.homingMissiles = [];
    this.meteorStrikes = [];
    this.vampiricProjectileOwner.clear();
    this.bossCrystalsBrokenThisBoss = false;
    this.slotMachine.usesThisWave = 0;
    this.eliteQuota = waveNum >= 2 ? Math.min(4, Math.floor((waveNum + 1) / 2)) : 0;

    // V9.2 Per-Wave transient reset — pure Exterminate wave flow (no route gates, timers, beacons, or pylons)
    this.vaultCoins = [];
    this.parriedProjectiles = [];
    this.hazardPools = [];
    this.microMissiles = [];
    this.riftPylons = [];
    this.pylonsTotal = 0;
    this.vaultBeacon = null;
    this.adrenalineTimer = 0;
    this.mountainStacks = 0;
    this.routeChoices = [];
    this.pendingExtraUpgrades = 0;
    this.activeWaveRoute = null;
    const isBossWave = waveNum % 5 === 0;
    this.waveMode = 'exterminate';

    // V7 Clean Next-Wave Sweep: keep fresh protected reward drops for 1 wave, auto-salvage stale ground loot into shards!
    if (!this.awaitingPortalWarp && this.loots.length > 0) {
      const kept: GroundLoot3D[] = [];
      let sweptCount = 0;
      for (const l of this.loots) {
        if (this.protectedRewardLootIds.has(l.id)) {
          kept.push(l);
        } else {
          sweptCount += 1;
        }
      }
      this.loots = kept;
      if (sweptCount > 0) {
        const autoShards = Math.min(4, sweptCount);
        this.grantVaultShards(autoShards);
        this.pushText(
          this.playerX,
          this.playerY + 2.2,
          this.playerZ,
          `战场自动回收 +${autoShards} 碎片`,
          '#FFB900',
          17,
          false,
          false,
          undefined,
          'status'
        );
      }
    }
    this.protectedRewardLootIds.clear();

    this.spawnCrates();
    this.waveContract = this.generateWaveContract(waveNum);

    // V9 Spawn 1 Vault Shrine per wave at verified obstacle-free flank
    const shrineSpot: [number, number] = this.arenaId === 'citadel' ? [-14.0, 21.0] : [-10.5, 16.0];
    this.vaultShrine = {
      id: this.nextEntityId++,
      kind: waveNum % 2 === 1 ? 'mountain' : 'blood',
      x: shrineSpot[0],
      y: sampleDropFloorHeight(shrineSpot[0], shrineSpot[1]),
      z: shrineSpot[1],
      used: false,
      pulse: 0,
    };

    const arena = this.getArena();
    const isCitadel = this.arenaId === 'citadel';
    const totalCount = isBossWave ? 6 + Math.floor(waveNum * 0.7) : 6 + Math.min(18, waveNum * 2);
    for (let i = 0; i < totalCount; i++) {
      const r = this.rng();
      if (isCitadel) {
        if (r < 0.15) this.spawnQueue.push('raider');
        else if (r < 0.33) this.spawnQueue.push('trooper');
        else if (r < 0.48) this.spawnQueue.push('drone');
        else if (r < 0.62) this.spawnQueue.push('loader');
        else if (r < 0.82) this.spawnQueue.push('stalker');
        else this.spawnQueue.push('weaver');
      } else if (waveNum === 1) {
        this.spawnQueue.push(r < 0.62 ? 'raider' : 'trooper');
      } else if (waveNum === 2) {
        this.spawnQueue.push(r < 0.36 ? 'raider' : r < 0.72 ? 'trooper' : 'drone');
      } else if (waveNum === 3) {
        if (r < 0.25) this.spawnQueue.push('raider');
        else if (r < 0.54) this.spawnQueue.push('trooper');
        else if (r < 0.78) this.spawnQueue.push('drone');
        else this.spawnQueue.push('loader');
      } else {
        if (r < 0.18) this.spawnQueue.push('raider');
        else if (r < 0.4) this.spawnQueue.push('trooper');
        else if (r < 0.58) this.spawnQueue.push('drone');
        else if (r < 0.74) this.spawnQueue.push('loader');
        else if (r < 0.88) this.spawnQueue.push('stalker');
        else this.spawnQueue.push('weaver');
      }
    }

    // V7 Curated Rare Event: Golden Loot Goblin spawns starting Wave 3 at 35% chance!
    if (waveNum >= 3 && this.rng() < 0.35) {
      const midIdx = Math.min(this.spawnQueue.length, Math.max(2, Math.floor(this.spawnQueue.length * 0.45)));
      this.spawnQueue.splice(midIdx, 0, 'goblin');
    }

    if (isBossWave) {
      const bossKind = arena.bossKind;
      this.spawnQueue.unshift(bossKind);
      if (bossKind === 'archon') {
        this.showBanner(`⚠ W${waveNum} · BOSS「猩红执政官」降临!`, '#FF3B30', 2.4);
      } else {
        this.showBanner(`⚠ W${waveNum} · BOSS「时间守护者」降临!`, '#FFB900', 2.4);
      }
    } else {
      this.showBanner(
        `WAVE ${String(waveNum).padStart(2, '0')} · ${this.waveContract.title}`,
        isCitadel ? '#FF4D4D' : '#00D2FF',
        2.0
      );
    }
    this.spawnTimer = 0.25;
  }

  private showBanner(text: string, color: string, dur: number): void {
    this.bannerText = text;
    this.bannerColor = color;
    this.bannerTimer = Math.min(dur, 2.5);
  }

  public spawnEnemy(kind: EnemyKind, customPos?: Vec3, forcedEliteAffix?: EliteAffixId): EnemyEntity {
    const spec = ENEMY_SPECS[kind];
    const arena = this.getArena();
    const mayhem = this.getMayhemDef();
    let sx = 0;
    let sy = 0;
    let sz = -22;

    if (customPos) {
      sx = customPos[0];
      sy = customPos[1];
      sz = customPos[2];
    } else if (kind === 'boss' || kind === 'archon') {
      sx = arena.bossSpawn[0];
      sy = kind === 'archon' ? Math.max(3.6, arena.bossSpawn[1]) : arena.bossSpawn[1];
      sz = arena.bossSpawn[2];
    } else {
      const fwd = cameraForward(this.yaw, 0);
      const pads = arena.enemySpawnPads;
      let bestPad = pads[0];
      let bestScore = -1e9;
      for (const pad of pads) {
        const dx = pad[0] - this.playerX;
        const dz = pad[2] - this.playerZ;
        const d = Math.hypot(dx, dz) || 1;
        const frontDot = (dx / d) * fwd[0] + (dz / d) * fwd[2];
        const distScore = d >= 13 && d <= 36 ? 18 : d > 36 ? 12 : d * 0.8;
        const s = distScore + frontDot * 11 + this.rng() * 11;
        if (s > bestScore) {
          bestScore = s;
          bestPad = pad;
        }
      }
      sx = bestPad[0] + (this.rng() - 0.5) * 2.5;
      sz = bestPad[2] + (this.rng() - 0.5) * 2.5;
      sy = spec.isAerial ? Math.max(bestPad[1], sampleDropFloorHeight(sx, sz)) + 2.4 + this.rng() * 1.1 : sampleDropFloorHeight(sx, sz);
    }

    // V13.1 Stronger, more engaging enemy durability & agility scaling (prevents passive shooting-gallery fights)
    const scale = (1 + (this.wave - 1) * 0.34) * mayhem.enemyHpMult;
    const speedScale = 1 + Math.min(0.28, (this.wave - 1) * 0.032);
    let maxShield = 0;
    let maxArmor = 0;
    let maxFlesh = Math.round(145 * scale);
    let speed = 6.0;
    let scoreValue = 120;

    if (kind === 'raider') {
      maxFlesh = Math.round(155 * scale);
      speed = 6.7 * speedScale;
      scoreValue = 110;
    } else if (kind === 'trooper') {
      maxShield = Math.round(155 * scale);
      maxFlesh = Math.round(135 * scale);
      speed = 5.7 * speedScale;
      scoreValue = 165;
    } else if (kind === 'loader') {
      maxArmor = Math.round(360 * scale);
      maxFlesh = Math.round(185 * scale);
      speed = 4.3 * speedScale;
      scoreValue = 280;
    } else if (kind === 'drone') {
      maxShield = Math.round(95 * scale);
      maxArmor = Math.round(85 * scale);
      maxFlesh = 0;
      speed = 8.4 * speedScale;
      scoreValue = 190;
    } else if (kind === 'goblin') {
      maxShield = Math.round(195 * scale);
      maxFlesh = Math.round(265 * scale);
      speed = 8.2 * speedScale;
      scoreValue = 650;
    } else if (kind === 'stalker') {
      maxShield = Math.round(135 * scale);
      maxFlesh = Math.round(155 * scale);
      speed = 6.0 * speedScale;
      scoreValue = 260;
    } else if (kind === 'weaver') {
      maxShield = Math.round(230 * scale);
      maxFlesh = Math.round(165 * scale);
      speed = 5.4 * speedScale;
      scoreValue = 300;
    } else if (kind === 'archon') {
      maxShield = Math.round(1300 * scale);
      maxArmor = Math.round(1300 * scale);
      maxFlesh = Math.round(1450 * scale);
      speed = 6.3 * speedScale;
      scoreValue = 2600;
    } else if (kind === 'tesseract') {
      maxShield = Math.round(980 * scale);
      maxArmor = Math.round(1050 * scale);
      maxFlesh = Math.round(1750 * scale);
      speed = 4.8 * speedScale;
      scoreValue = 3200;
    } else if (kind === 'reaper') {
      maxShield = Math.round(1600 * scale);
      maxArmor = Math.round(1500 * scale);
      maxFlesh = Math.round(2150 * scale);
      speed = 8.4 * speedScale;
      scoreValue = 5000;
    } else {
      maxShield = Math.round(1150 * scale);
      maxArmor = Math.round(1200 * scale);
      maxFlesh = Math.round(1350 * scale);
      speed = 4.9 * speedScale;
      scoreValue = 1500;
    }

    // V7 4-Affix Elite Promotion
    let eliteAffix: EliteAffixId | undefined = forcedEliteAffix;
    if (
      !eliteAffix &&
      !customPos &&
      kind !== 'boss' &&
      kind !== 'archon' &&
      kind !== 'tesseract' &&
      kind !== 'reaper' &&
      kind !== 'goblin' &&
      this.eliteQuota > 0
    ) {
      this.eliteQuota -= 1;
      eliteAffix = ELITE_AFFIX_LIST[Math.floor(this.rng() * ELITE_AFFIX_LIST.length) % ELITE_AFFIX_LIST.length];
    }

    let bodyRadius = spec.bodyRadius;
    let bodyHeight = spec.bodyHeight;
    let headOffsetY = spec.headOffsetY;
    let headRadius = spec.headRadius;
    let enemyName = spec.name;

    if (eliteAffix) {
      const affixMeta = ELITE_AFFIX_META[eliteAffix];
      maxShield = Math.round(maxShield * 1.65);
      maxArmor = Math.round(maxArmor * 1.65);
      maxFlesh = Math.round(maxFlesh * 1.65);
      bodyRadius *= 1.12;
      bodyHeight *= 1.12;
      headOffsetY *= 1.12;
      headRadius *= 1.12;
      enemyName = `[精英·${affixMeta.label}] ${spec.name}`;
      scoreValue = Math.round(scoreValue * 1.6);
      if (eliteAffix === 'aegis') {
        maxShield += Math.round(115 * scale);
      } else if (eliteAffix === 'berserk') {
        speed *= 1.32;
      }
    }

    const e: EnemyEntity = {
      id: this.nextEntityId++,
      kind,
      name: enemyName,
      x: sx,
      y: sy,
      z: sz,
      vx: 0,
      vy: 0,
      vz: 0,
      yaw: Math.atan2(this.playerX - sx, this.playerZ - sz),
      bodyRadius,
      bodyHeight,
      headOffsetY,
      headRadius,
      dead: false,
      shield: maxShield,
      maxShield,
      armor: maxArmor,
      maxArmor,
      flesh: maxFlesh,
      maxFlesh,
      speed,
      fireCooldown: kind === 'stalker' ? 1.25 + this.rng() * 0.65 : 0.75 + this.rng() * 0.85,
      aiTimer: kind === 'weaver' ? 2.6 : 2.0 + this.rng() * 1.4,
      state: kind === 'goblin' ? 'flee' : 'chase',
      telegraphTimer: 0,
      hitFlash: 0,
      cryoTimer: 0,
      burnTimer: 0,
      burnDps: 0,
      corrodeTimer: 0,
      corrodeDps: 0,
      shockTimer: 0,
      chronoSlowTimer: 0,
      bobPhase: this.rng() * Math.PI * 2,
      hoverAlt: kind === 'archon' ? 3.5 : spec.isAerial ? 2.2 + this.rng() * 1.15 : 0,
      scoreValue,
      ...(eliteAffix ? { eliteAffix } : {}),
      ...(eliteAffix === 'aegis' ? { eliteRegenTimer: 4.5 } : {}),
      ...(kind === 'goblin' ? { escapeTimer: 22.0 } : {}),
      ...(kind === 'boss'
        ? { shieldInvuln: false, stunTimer: 0, phase2Triggered: false, laserCooldown: 4.5 }
        : {}),
      ...(kind === 'weaver' ? { blinkCooldown: 4.5 + this.rng() * 1.5, buffLinkTargetIds: [] } : {}),
      ...(kind === 'archon'
        ? {
            phase2Triggered: false,
            blinkCooldown: 6.5,
            meteorCooldown: 4.2,
            missileCooldown: 5.2,
          }
        : {}),
      ...(kind === 'tesseract'
        ? {
            phase2Triggered: false,
            laserCooldown: 5.0,
            missileCooldown: 4.4,
            meteorCooldown: 6.0,
            modularOrbitAngle: 0,
            modularParts: this.createTesseractParts(sx, sy + headOffsetY, sz, scale),
          }
        : {}),
      ...(kind === 'reaper'
        ? {
            phase2Triggered: false,
            isPhantomClone: false,
            blinkCooldown: 3.4,
            reaperSlashCd: 2.1,
            reaperSingularityCd: 6.2,
          }
        : {}),
    };

    this.enemies.push(e);
    if (kind === 'boss' || kind === 'archon' || kind === 'tesseract' || kind === 'reaper') {
      this.triggerBossIntroBriefing(kind);
    }
    if (kind === 'goblin' && arena.hasGroundPlane !== false) {
      this.sound.playGoblinLaugh();
      this.showBanner('💎 黄金狂徒出没 · 22s 内击杀掉红字神装!', '#FFB900', 2.2);
    }
    return e;
  }

  public getActiveWeapon(): WeaponItem | null {
    return this.weapons[this.activeSlot] ?? this.weapons[this.lastGunSlot] ?? this.weapons[0] ?? null;
  }

  public getEyePos(): Vec3 {
    return [this.playerX, this.playerY + this.eyeHeight + this.camStepOffsetY, this.playerZ];
  }

  private clearTriggerFlow(): void {
    this.beatFlowActive = false;
    this.fireTriggerFresh = true;
  }

  public setRhythmMode(enabled: boolean): void {
    this.rhythmMode = Boolean(enabled);
    saveRhythmModePref(this.rhythmMode);
    this.beatClock = 0;
    this.beatStreak = 0;
    this.beatHitFlashTimer = 0;
    this.musicStepIndex = -1;
    this.musicNextStepAudioTime = null;
    this.beatLastRewardedIdx = -1;
    this.clearTriggerFlow();
    this.emitHud(true);
  }

  private getBeatPhase(): number {
    const beatSec = 60 / this.getActiveMusicBpm();
    return (this.beatClock % beatSec) / beatSec;
  }

  private isOnBeatWindow(): boolean {
    const p = this.getBeatPhase();
    return p <= 0.23 || p >= 0.77;
  }

  private grantRhythmBeatReward(playLockSting = false): void {
    this.beatStreak += 1;
    this.beatHitFlashTimer = 0.28;
    this.sound.playBeatHit(this.beatStreak, this.activeMusicTrackId);
    if (playLockSting) {
      this.sound.playBeatFlowLock(this.activeMusicTrackId);
    }
    this.addStylePoints('on-beat', this.beatFlowActive ? '锁流重拍!' : '节拍暴击!', 10, '#FFB900');
    if (this.beatStreak % 4 === 0 && !this.ffylActive) {
      if (this.mods.shieldLockedZero) {
        this.hp = Math.min(this.maxHp, this.hp + 10);
      } else {
        this.shield = Math.min(this.maxShield, this.shield + 10);
      }
      this.novaCooldown = Math.max(0, this.novaCooldown - 0.8);
    }
  }

  private checkRhythmAction(): boolean {
    if (!this.rhythmMode) return false;
    if (this.isOnBeatWindow()) {
      this.grantRhythmBeatReward(false);
      return true;
    }
    this.beatStreak = 0;
    return false;
  }

  /**
   * V9.1/V11.3.1 Engage-on-Beat + Auto-Hold Flow synced to active track BPM:
   * - Fresh trigger pull checks the dynamic BPM beat window: on-beat locks `beatFlowActive` while trigger stays held;
   *   off-beat breaks streak with zero jam/penalty.
   * - Subsequent full-auto shots while `beatFlowActive` NEVER break streak, and automatically upgrade
   *   exactly 1 shot per main beat (deduped by `Math.round(beatClock / beatSec)`) into a golden heavy-beat crit!
   */
  private checkRhythmFire(isHeldAuto: boolean): boolean {
    if (!this.rhythmMode) return false;
    const beatSec = 60 / this.getActiveMusicBpm();
    const nearestBeatIdx = Math.round(this.beatClock / beatSec);
    const inWin = this.isOnBeatWindow();

    if (!isHeldAuto) {
      if (inWin) {
        const enteringFlow = this.fireHeld && !this.beatFlowActive;
        if (this.fireHeld) {
          this.beatFlowActive = true;
        }
        if (nearestBeatIdx !== this.beatLastRewardedIdx) {
          this.beatLastRewardedIdx = nearestBeatIdx;
          this.grantRhythmBeatReward(enteringFlow);
        }
        return true;
      }
      this.beatFlowActive = false;
      this.beatStreak = 0;
      return false;
    }

    if (!this.beatFlowActive) {
      return false;
    }
    if (inWin && nearestBeatIdx !== this.beatLastRewardedIdx) {
      this.beatLastRewardedIdx = nearestBeatIdx;
      this.grantRhythmBeatReward(false);
      return true;
    }
    return false;
  }

  private advanceDynamicMusic(rawDt: number): void {
    const canPlayPhase =
      this.phase === 'playing' ||
      this.phase === 'title' ||
      this.phase === 'paused' ||
      this.phase === 'upgrade';

    this.sound.setMusicMoodFilter({
      bulletTime: this.phase === 'playing' && this.bulletTimeMode && this.worldTimeScale < 0.55,
      paused: this.phase === 'paused' || this.phase === 'upgrade',
    });

    if (!canPlayPhase || this.musicSelection === 'off' || this.musicVolume <= 0.001) {
      if (this.musicPlayingActive) {
        this.sound.stopMusicFadeOut(0.09);
        this.musicPlayingActive = false;
      }
      this.musicNextStepAudioTime = null;
      if (canPlayPhase && this.phase === 'playing' && this.rhythmMode) {
        this.beatClock += rawDt;
      }
      return;
    }

    const prevTrack = this.activeMusicTrackId;
    this.syncActiveMusicTrack(true);
    if (this.activeMusicTrackId !== prevTrack && (this.phase === 'playing' || this.phase === 'title')) {
      this.emitHud();
    }

    const beatSec = 60 / this.getActiveMusicBpm();
    const step16Sec = beatSec / 4;
    this.beatClock += rawDt;

    const computeStepMood = (): { intensity: number; heavyMode: boolean } => {
      const hasBoss = this.enemies.some((e) => (e.kind === 'boss' || e.kind === 'archon') && !e.dead);
      let intensity = 0;
      if (this.phase === 'playing') {
        const highIntensity =
          this.beatStreak >= 4 ||
          this.styleRank === 'S' ||
          this.styleRank === 'SS' ||
          this.styleRank === 'SSS' ||
          this.actionSkillActive ||
          this.trainEscapeActive ||
          hasBoss;
        const midIntensity =
          this.beatFlowActive ||
          this.beatStreak >= 2 ||
          this.styleRank === 'A' ||
          this.styleRank === 'B' ||
          this.gameMode === 'speedrun' ||
          this.enemies.some((e) => !e.dead);
        intensity = highIntensity ? 2 : midIntensity ? 1 : 0;
      }
      const heavyMode = this.phase === 'playing' && (hasBoss || this.trainEscapeActive);
      return { intensity, heavyMode };
    };

    const audioNow = this.sound.getAudioTime();
    if (audioNow !== null && Number.isFinite(audioNow)) {
      // Sample-accurate Web Audio lookahead scheduler (0.000ms RAF timing jitter!)
      let nextStepTime: number;
      if (
        this.musicNextStepAudioTime === null ||
        this.musicNextStepAudioTime < audioNow - 0.12 ||
        this.musicNextStepAudioTime > audioNow + 0.35
      ) {
        nextStepTime = audioNow + 0.025;
        this.musicStepIndex = Math.max(-1, Math.floor(this.beatClock / step16Sec) - 1);
      } else {
        nextStepTime = this.musicNextStepAudioTime;
      }
      let scheduledCount = 0;
      while (nextStepTime <= audioNow + 0.085 && scheduledCount < 4) {
        this.musicStepIndex += 1;
        const { intensity, heavyMode } = computeStepMood();
        this.musicPlayingActive = true;
        this.sound.playMusicStep(
          this.musicStepIndex,
          intensity,
          heavyMode,
          this.activeMusicTrackId,
          nextStepTime
        );
        nextStepTime += step16Sec;
        scheduledCount += 1;
      }
      this.musicNextStepAudioTime = nextStepTime;
      // Phase-lock beatClock to the exact Web Audio hardware beat grid so ROBOBEAT has 0.000ms drift
      const exactAudioBeatClock = Math.max(
        0,
        (this.musicStepIndex + 1) * step16Sec - (nextStepTime - audioNow)
      );
      if (Number.isFinite(exactAudioBeatClock)) {
        this.beatClock = exactAudioBeatClock;
      }
      return;
    }

    // Headless / pre-unlock fallback path
    this.musicNextStepAudioTime = null;
    const step16 = Math.floor(this.beatClock / step16Sec);
    if (step16 !== this.musicStepIndex) {
      this.musicStepIndex = step16;
      const { intensity, heavyMode } = computeStepMood();
      this.musicPlayingActive = true;
      this.sound.playMusicStep(step16, intensity, heavyMode, this.activeMusicTrackId);
    }
  }

  public tossVaultCoin(): boolean {
    if (this.hunterId === 'jiahao') return false;
    if (this.phase !== 'playing' || this.coinCharges <= 0) return false;
    this.coinCharges -= 1;
    this.pulseBulletTime(0.24);
    this.checkRhythmAction();
    const eye = this.getEyePos();
    const fwd = cameraForward(this.yaw, this.pitch);
    const launchSpd = 10.5;
    const b = this.getBounds();
    this.vaultCoins.push({
      id: this.nextEntityId++,
      x: clamp(eye[0] + fwd[0] * 0.72, b.minX + 0.8, b.maxX - 0.8),
      y: eye[1] + fwd[1] * 0.48 - 0.08,
      z: clamp(eye[2] + fwd[2] * 0.72, b.minZ + 0.8, b.maxZ - 0.8),
      vx: this.playerVx * 0.85 + fwd[0] * launchSpd,
      vy: Math.max(4.6, fwd[1] * launchSpd + 5.2),
      vz: this.playerVz * 0.85 + fwd[2] * launchSpd,
      spin: 0,
      life: 4.5,
      maxLife: 4.5,
    });
    this.sound.playCoinToss();
    this.emitHud();
    return true;
  }

  public activateShrine(): boolean {
    if (this.phase !== 'playing' || this.ffylActive || !this.vaultShrine || this.vaultShrine.used) {
      return false;
    }
    const sh = this.vaultShrine;
    sh.used = true;
    const meta = SHRINE_META[sh.kind];
    this.sound.playShrineActivate(sh.kind);
    this.shakeMag = Math.max(this.shakeMag, 0.72);
    this.spawnRing(sh.x, sh.y + 0.5, sh.z, meta.rgb, 7.2);
    this.spawnBurst(sh.x, sh.y + 1.4, sh.z, meta.rgb, 34);

    if (sh.kind === 'mountain') {
      this.mountainStacks += 1;
      const eliteKinds: EnemyKind[] = this.wave >= 3 ? ['trooper', 'stalker', 'loader'] : ['raider', 'trooper'];
      for (let i = 0; i < 2; i++) {
        const affix = ELITE_AFFIX_LIST[Math.floor(this.rng() * ELITE_AFFIX_LIST.length) % ELITE_AFFIX_LIST.length];
        const kind = eliteKinds[Math.floor(this.rng() * eliteKinds.length) % eliteKinds.length];
        const customPos: Vec3 | undefined =
          this.gameMode === 'train-heist'
            ? [sh.x + (i === 0 ? -2.0 : 2.0), sh.y, sh.z + (i === 0 ? 3.2 : -3.2)]
            : undefined;
        this.spawnEnemy(kind, customPos, affix);
      }
      if (this.gameMode === 'train-heist') {
        const trainShrineDrop = this.dropLootAt(sh.x, sh.z + 1.8, this.wave + 2, 'legendary', sh.y);
        this.protectedRewardLootIds.add(trainShrineDrop.id);
      }
      this.addStylePoints('shrine-mountain', '山之挑战!', 22, '#00D2FF');
      this.pushText(sh.x, sh.y + 2.4, sh.z, '⛰ 山之挑战激活!', '#00D2FF', 22, true, false, undefined, 'callout');
      this.showBanner(
        this.gameMode === 'sky-islands'
          ? '⛰ 山之挑战激活 · 双精英降临 · 击坠巨像必爆炽天使 +8 碎片!'
          : this.gameMode === 'train-heist'
            ? '⛰ 车载山之挑战激活 · 立即爆红字神装 + 撤离额外 +8 碎片!'
            : '⛰ 山之挑战激活 · 双精英降临 · 清波掉落翻倍 +6 碎片!',
        '#00D2FF',
        2.4
      );
    } else {
      this.hp = Math.max(1, Math.round(this.hp * 0.65));
      this.grantVaultShards(8);
      this.novaCooldown = 0;
      this.jiahaoStrobeCooldown = 0;
      this.grenadeCooldown = 0;
      this.enchantScrolls += 1;
      if (this.gameMode === 'sky-islands') {
        const bloodDrop = this.dropLootAt(sh.x + 2.0, sh.z, this.wave + 2, 'legendary', sh.y);
        this.protectedRewardLootIds.add(bloodDrop.id);
      } else if (this.gameMode === 'train-heist') {
        const b1 = this.dropLootAt(sh.x - 1.4, sh.z + 1.4, this.wave + 2, 'legendary', sh.y);
        const b2 = this.dropLootAt(sh.x + 1.4, sh.z + 1.4, this.wave + 2, this.worldTier >= 2 ? 'pearl' : 'epic', sh.y);
        this.protectedRewardLootIds.add(b1.id);
        this.protectedRewardLootIds.add(b2.id);
      }
      this.addStylePoints('shrine-blood', '鲜血交易!', 20, '#FF3B30');
      this.pushText(sh.x, sh.y + 2.4, sh.z, '🩸 +8碎片 +1附魔卷轴!', '#FF3B30', 22, true, false, undefined, 'callout');
      this.showBanner(
        this.gameMode === 'sky-islands'
          ? '🩸 鲜血交易完成 · 爆红字神装 + 8 碎片 + 附魔卷轴!'
          : this.gameMode === 'train-heist'
            ? '🩸 车载鲜血交易 · 爆双神装 + 8 碎片 + 附魔卷轴!'
            : '🩸 鲜血交易完成 · +8 碎片 + 附魔卷轴 & 全技能刷新!',
        '#FF3B30',
        2.4
      );
    }
    this.emitHud();
    return true;
  }

  public enchantWeaponSlot(slotIdx: number, enchantId: WeaponEnchantId): boolean {
    if (slotIdx < 0 || slotIdx >= this.weapons.length) return false;
    if (!(enchantId in WEAPON_ENCHANT_META)) return false;
    const w = this.weapons[slotIdx];
    if (!w || w.enchant === enchantId) return false;

    if (this.enchantScrolls > 0) {
      this.enchantScrolls -= 1;
    } else if (this.meta.vaultShards >= ENCHANT_SHARD_COST) {
      this.meta.vaultShards -= ENCHANT_SHARD_COST;
      this.persistMeta();
    } else {
      return false;
    }

    w.enchant = enchantId;
    const em = WEAPON_ENCHANT_META[enchantId];
    this.sound.playEnchantForge();
    this.showBanner(`✨ 武器附魔成功：【${w.name}】注入「${em.name}」!`, em.hex, 2.5);
    this.emitHud(true);
    return true;
  }

  public damageRiftPylon(py: RiftPylon3D, dmg: number, hitPos?: Vec3): void {
    if (!py.active || py.hp <= 0) return;
    const dealt = Math.max(1, Math.round(dmg));
    py.hp = Math.max(0, py.hp - dealt);
    py.flash = 1.0;
    const tx = hitPos ? hitPos[0] : py.x;
    const ty = hitPos ? hitPos[1] : py.y + py.height * 0.72;
    const tz = hitPos ? hitPos[2] : py.z;
    this.spawnBurst(tx, ty, tz, [0.71, 0.42, 1.0], 10);
    this.pushText(tx, ty + 0.35, tz, String(dealt), '#B66CFF', 18, true, false, undefined, 'damage');

    if (py.hp <= 0) {
      py.active = false;
      this.sound.playCrystalShatter();
      this.shakeMag = Math.max(this.shakeMag, 0.92);
      this.spawnRing(py.x, py.y + 1.2, py.z, [0.71, 0.42, 1.0], 6.5);
      this.spawnRing(py.x, py.y + 1.6, py.z, [1.0, 0.78, 0.14], 4.2);
      this.spawnBurst(py.x, py.y + 1.8, py.z, [0.71, 0.42, 1.0], 34);
      this.pushText(py.x, py.y + py.height + 0.6, py.z, '🔮 裂隙母巢摧毁!', '#B66CFF', 23, true, false, undefined, 'callout');

      const blastDmg = Math.round((115 + this.wave * 26) * this.mods.damageMult * this.getStyleDamageMult());
      let anyHit = false;
      let anyKill = false;
      let anyBreak: 'shield' | 'armor' | null = null;
      let anyLayer: 'shield' | 'armor' | 'flesh' | null = null;
      for (const e of [...this.enemies]) {
        if (e.dead || !this.enemies.includes(e)) continue;
        const d = Math.hypot(e.x - py.x, e.y + e.bodyHeight * 0.5 - (py.y + 1.2), e.z - py.z);
        if (d <= 6.2 + e.bodyRadius) {
          const res = this.damageEnemy(e, blastDmg, 'shock', true, 1.45, false, true, undefined, false, false, {
            killSource: 'skill',
          });
          anyHit = true;
          anyLayer = res.layer;
          if (res.killed) anyKill = true;
          if (res.broken === 'shield' || res.broken === 'armor') anyBreak = res.broken;
        }
      }
      if (anyKill) {
        this.hitMarkerTimer = 0.22;
        this.hitMarkerMaxTimer = 0.22;
        this.hitMarkerKill = true;
        this.hitMarkerCrit = true;
        this.hitMarkerHeadshot = false;
        this.hitMarkerBreak = anyBreak;
        this.hitMarkerLayer = anyLayer ?? 'flesh';
      } else if (anyHit) {
        this.hitMarkerTimer = Math.max(this.hitMarkerTimer, 0.14);
        this.hitMarkerMaxTimer = this.hitMarkerTimer;
        this.hitMarkerKill = false;
        this.hitMarkerCrit = true;
        this.hitMarkerHeadshot = false;
        this.hitMarkerBreak = anyBreak;
        this.hitMarkerLayer = anyLayer ?? 'flesh';
      }
      this.grantVaultShards(2);
      this.addStylePoints('pylon-break', '母巢拆除!', 26, '#B66CFF');
      const rem = this.riftPylons.filter((p) => p.active && p.hp > 0).length;
      if (this.gameMode === 'train-heist') {
        if (rem === 0) {
          const pylonDrop = this.dropLootAt(py.x, py.z, this.wave + 2, this.worldTier >= 2 ? 'legendary' : 'epic');
          this.protectedRewardLootIds.add(pylonDrop.id);
          this.showBanner('🔮 Car 4 供能塔全毁 · 掉落高阶神装!', '#B66CFF', 2.0);
        } else {
          this.showBanner(`🔮 供能塔击破 · 剩余 ${rem} 座`, '#B66CFF', 1.8);
        }
      } else if (rem === 0) {
        this.showBanner(
          this.gameMode === 'sky-islands' ? '🔮 裂隙尖塔已摧毁!' : '🔮 裂隙母巢全毁 · 肃清残敌!',
          '#B66CFF',
          2.0
        );
      }
      this.emitHud();
    }
  }

  private triggerFrostReloadNova(radius: number): void {
    const styleDmgMult = this.getStyleDamageMult();
    const dmg = Math.round((68 + this.wave * 18) * this.mods.damageMult * styleDmgMult);
    this.spawnRing(this.playerX, this.playerY + 0.45, this.playerZ, [0.04, 0.88, 0.92], radius);
    this.spawnBurst(this.playerX, this.playerY + 0.95, this.playerZ, [0.04, 0.88, 0.92], radius >= 8 ? 30 : 20);
    this.pushText(
      this.playerX,
      this.playerY + 2.1,
      this.playerZ,
      radius >= 8 ? '❄ 完美极寒新星!' : '❄ 换弹极寒新星!',
      '#09C5C1',
      20,
      true,
      false,
      undefined,
      'callout'
    );
    let anyHit = false;
    let anyKill = false;
    let anyBreak: 'shield' | 'armor' | null = null;
    let anyLayer: 'shield' | 'armor' | 'flesh' | null = null;
    for (const e of [...this.enemies]) {
      if (e.dead || !this.enemies.includes(e)) continue;
      const d = Math.hypot(e.x - this.playerX, e.y + e.bodyHeight * 0.5 - (this.playerY + 0.8), e.z - this.playerZ);
      if (d <= radius + e.bodyRadius) {
        e.cryoTimer = Math.max(e.cryoTimer, 2.5);
        const res = this.damageEnemy(e, dmg, 'cryo', false, 1.4, false, true, undefined, false, false, {
          killSource: 'skill',
        });
        anyHit = true;
        anyLayer = res.layer;
        if (res.killed) anyKill = true;
        if (res.broken === 'shield' || res.broken === 'armor') anyBreak = res.broken;
      }
    }
    if (anyKill) {
      this.hitMarkerTimer = 0.22;
      this.hitMarkerMaxTimer = 0.22;
      this.hitMarkerKill = true;
      this.hitMarkerCrit = true;
      this.hitMarkerHeadshot = false;
      this.hitMarkerBreak = anyBreak;
      this.hitMarkerLayer = anyLayer ?? 'flesh';
    } else if (anyHit) {
      this.hitMarkerTimer = Math.max(this.hitMarkerTimer, 0.13);
      this.hitMarkerMaxTimer = this.hitMarkerTimer;
      this.hitMarkerKill = false;
      this.hitMarkerCrit = false;
      this.hitMarkerHeadshot = false;
      this.hitMarkerBreak = anyBreak;
      this.hitMarkerLayer = anyLayer ?? 'flesh';
    }
  }

  private spawnMicroMissile(muzzle: Vec3, fwd: Vec3, w: WeaponItem, baseDmg: number): void {
    const elem: ElementId = w.element === 'kinetic' ? 'incendiary' : w.element;
    const elemRgb = ELEMENT_TABLE[elem].rgb;
    const speed = 24;
    this.microMissiles.push({
      id: this.nextEntityId++,
      x: muzzle[0] + fwd[0] * 0.25,
      y: muzzle[1] + fwd[1] * 0.25,
      z: muzzle[2] + fwd[2] * 0.25,
      vx: fwd[0] * speed,
      vy: fwd[1] * speed + 1.2,
      vz: fwd[2] * speed,
      element: elem,
      rgb: elemRgb,
      damage: Math.max(28, Math.round(baseDmg * Math.max(1, w.pellets * 0.45) * 0.85)),
      life: 2.8,
      maxLife: 2.8,
    });
  }

  private spawnHazardPool(pos: Vec3, w: WeaponItem, baseDmg: number): void {
    const elem: ElementId = w.element === 'kinetic' ? 'corrosive' : w.element;
    const rgb = ELEMENT_TABLE[elem].rgb;
    if (this.hazardPools.length >= 6) {
      this.hazardPools.shift();
    }
    const b = this.getBounds();
    const px = clamp(pos[0], b.minX + 1.5, b.maxX - 1.5);
    const pz = clamp(pos[2], b.minZ + 1.5, b.maxZ - 1.5);
    const py = sampleDropFloorHeight(px, pz);
    this.hazardPools.push({
      id: this.nextEntityId++,
      x: px,
      y: py,
      z: pz,
      radius: 3.4,
      element: elem,
      rgb,
      dps: Math.max(24, Math.round(baseDmg * 0.65)),
      life: 4.5,
      maxLife: 4.5,
      tickTimer: 0.2,
    });
    this.spawnRing(px, py + 0.15, pz, rgb, 3.4);
  }

  private triggerGravityCritPull(center: Vec3): void {
    this.spawnRing(center[0], Math.max(0.25, center[1]), center[2], [0.71, 0.42, 1.0], 5.5);
    this.spawnBurst(center[0], center[1] + 0.3, center[2], [0.71, 0.42, 1.0], 14);
    for (const e of [...this.enemies]) {
      if (e.dead || !this.enemies.includes(e)) continue;
      const dx = center[0] - e.x;
      const dz = center[2] - e.z;
      const d = Math.hypot(dx, dz);
      if (d <= 5.5 && d > 0.65) {
        const isBossLike = e.kind === 'boss' || e.kind === 'archon';
        const pull = Math.min(d - 0.5, isBossLike ? 0.85 : 2.35);
        if (!ENEMY_SPECS[e.kind].isAerial) {
          const resolved = resolveHorizontalCollision(
            e.x + (dx / d) * pull,
            e.y,
            e.z + (dz / d) * pull,
            e.bodyRadius,
            e.bodyHeight,
            this.crates
          );
          e.x = resolved.x;
          e.z = resolved.z;
          e.y = sampleSupportHeight(e.x, e.z, e.y, e.bodyRadius);
        } else {
          const b = this.getBounds();
          e.x = clamp(e.x + (dx / d) * pull, b.minX + 2, b.maxX - 2);
          e.z = clamp(e.z + (dz / d) * pull, b.minZ + 2, b.maxZ - 2);
        }
      }
    }
  }

  private resolveCoinRicochet(
    startCoin: VaultCoin3D,
    hitPoint: Vec3,
    w: WeaponItem,
    shotBaseDmg: number,
    isAmped: boolean
  ): { hit: boolean; killed: boolean; headshot: boolean; layer: 'shield' | 'armor' | 'flesh' | null } {
    const startIdx = this.vaultCoins.indexOf(startCoin);
    if (startIdx >= 0) this.vaultCoins.splice(startIdx, 1);

    let curPos: Vec3 = [hitPoint[0], hitPoint[1], hitPoint[2]];
    let chainCount = 1;
    this.spawnRing(curPos[0], curPos[1], curPos[2], [1.0, 0.85, 0.16], 1.8);
    this.spawnBurst(curPos[0], curPos[1], curPos[2], [1.0, 0.85, 0.16], 18);

    // Chain through ALL remaining airborne coins nearest-first (ULTRAKILL multi-coin stack!)
    while (this.vaultCoins.length > 0) {
      let bestIdx = 0;
      let bestDist = Infinity;
      for (let i = 0; i < this.vaultCoins.length; i++) {
        const c = this.vaultCoins[i];
        const d = Math.hypot(c.x - curPos[0], c.y - curPos[1], c.z - curPos[2]);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = i;
        }
      }
      const nextCoin = this.vaultCoins.splice(bestIdx, 1)[0];
      const nextPos: Vec3 = [nextCoin.x, nextCoin.y, nextCoin.z];
      this.tracers.push({
        x0: curPos[0],
        y0: curPos[1],
        z0: curPos[2],
        x1: nextPos[0],
        y1: nextPos[1],
        z1: nextPos[2],
        rgb: [1.0, 0.86, 0.18],
        life: 0.28,
        maxLife: 0.28,
        width: 0.068,
      });
      this.spawnRing(nextPos[0], nextPos[1], nextPos[2], [1.0, 0.86, 0.18], 1.9);
      this.spawnBurst(nextPos[0], nextPos[1], nextPos[2], [1.0, 0.86, 0.18], 14);
      curPos = nextPos;
      chainCount += 1;
    }

    const ricMult = 2.2 * Math.pow(1.45, chainCount - 1) * (isAmped ? 1.45 : 1.0);
    const ricDmg = Math.max(30, Math.round(shotBaseDmg * Math.max(1, w.pellets * 0.55) * ricMult));

    // Target priority: nearest BossCrystal3D -> nearest RiftPylon3D -> nearest live EnemyEntity HEAD!
    let bestCrystal: BossCrystal3D | null = null;
    let bestCrystalD = Infinity;
    for (const cr of this.bossCrystals) {
      if (!cr.active || cr.hp <= 0) continue;
      const d = Math.hypot(cr.x - curPos[0], cr.y - curPos[1], cr.z - curPos[2]);
      if (d < bestCrystalD) {
        bestCrystalD = d;
        bestCrystal = cr;
      }
    }

    let bestPylon: RiftPylon3D | null = null;
    let bestPylonD = Infinity;
    if (!bestCrystal) {
      for (const py of this.riftPylons) {
        if (!py.active || py.hp <= 0) continue;
        const d = Math.hypot(py.x - curPos[0], py.y + py.height * 0.7 - curPos[1], py.z - curPos[2]);
        if (d < bestPylonD) {
          bestPylonD = d;
          bestPylon = py;
        }
      }
    }

    let bestObj: ModeObjectiveNode3D | null = null;
    let bestObjD = Infinity;
    if (!bestCrystal && !bestPylon) {
      for (const obj of this.objectiveNodes) {
        if (!obj.active || obj.completed || obj.locked || obj.hp <= 0) continue;
        if (obj.kind !== 'sky-core' && obj.kind !== 'train-engine') continue;
        const d = Math.hypot(obj.x - curPos[0], obj.y + obj.height * 0.62 - curPos[1], obj.z - curPos[2]);
        if (d < bestObjD) {
          bestObjD = d;
          bestObj = obj;
        }
      }
    }

    let bestEnemy: EnemyEntity | null = null;
    let bestEnemyD = Infinity;
    if (!bestCrystal && !bestPylon && !bestObj) {
      for (const e of this.enemies) {
        if (e.dead) continue;
        const d = Math.hypot(e.x - curPos[0], e.y + e.headOffsetY - curPos[1], e.z - curPos[2]);
        if (d < bestEnemyD) {
          bestEnemyD = d;
          bestEnemy = e;
        }
      }
    }

    let hit = false;
    let killed = false;
    let headshot = false;
    let layer: 'shield' | 'armor' | 'flesh' | null = null;

    if (bestCrystal) {
      hit = true;
      const tp: Vec3 = [bestCrystal.x, bestCrystal.y, bestCrystal.z];
      this.tracers.push({
        x0: curPos[0],
        y0: curPos[1],
        z0: curPos[2],
        x1: tp[0],
        y1: tp[1],
        z1: tp[2],
        rgb: [1.0, 0.86, 0.18],
        life: 0.3,
        maxLife: 0.3,
        width: 0.074,
      });
      bestCrystal.hp -= ricDmg;
      bestCrystal.flash = 1.0;
      this.spawnBurst(tp[0], tp[1], tp[2], [1.0, 0.86, 0.18], 18);
      this.pushText(tp[0], tp[1] + 0.4, tp[2], String(ricDmg), '#FFB900', 22, true, false, undefined, 'damage');
      if (bestCrystal.hp <= 0) {
        this.shatterBossCrystal(bestCrystal);
      }
      layer = 'shield';
    } else if (bestPylon) {
      hit = true;
      const tp: Vec3 = [bestPylon.x, bestPylon.y + bestPylon.height * 0.72, bestPylon.z];
      this.tracers.push({
        x0: curPos[0],
        y0: curPos[1],
        z0: curPos[2],
        x1: tp[0],
        y1: tp[1],
        z1: tp[2],
        rgb: [1.0, 0.86, 0.18],
        life: 0.3,
        maxLife: 0.3,
        width: 0.074,
      });
      this.damageRiftPylon(bestPylon, ricDmg, tp);
      layer = 'armor';
    } else if (bestObj) {
      hit = true;
      const tp: Vec3 = [bestObj.x, bestObj.y + bestObj.height * 0.62, bestObj.z];
      this.tracers.push({
        x0: curPos[0],
        y0: curPos[1],
        z0: curPos[2],
        x1: tp[0],
        y1: tp[1],
        z1: tp[2],
        rgb: [1.0, 0.86, 0.18],
        life: 0.3,
        maxLife: 0.3,
        width: 0.074,
      });
      const objRes = this.damageObjectiveNode(bestObj, ricDmg, tp);
      if (objRes.splashKill) killed = true;
      layer = 'shield';
    } else if (bestEnemy && !bestEnemy.dead && this.enemies.includes(bestEnemy)) {
      hit = true;
      headshot = true;
      const headPos: Vec3 = [bestEnemy.x, bestEnemy.y + bestEnemy.headOffsetY, bestEnemy.z];
      this.tracers.push({
        x0: curPos[0],
        y0: curPos[1],
        z0: curPos[2],
        x1: headPos[0],
        y1: headPos[1],
        z1: headPos[2],
        rgb: [1.0, 0.86, 0.18],
        life: 0.3,
        maxLife: 0.3,
        width: 0.074,
      });
      this.spawnRing(headPos[0], headPos[1], headPos[2], [1.0, 0.84, 0.14], 1.85);
      this.spawnBurst(headPos[0], headPos[1], headPos[2], [1.0, 0.84, 0.14], 22);
      const res = this.damageEnemy(
        bestEnemy,
        ricDmg,
        w.element,
        true,
        1.55,
        true,
        false,
        headPos,
        false,
        false,
        {
          isMeleeOrRailCrit: w.archetype === 'rail',
          killSource: 'coin',
          weaponLegendaryId: w.legendaryId,
        }
      );
      killed = res.killed;
      layer = res.layer;
      this.recordTargetDamageAccum(bestEnemy, res.dealt, res.layer, true, true);
      if (!res.killed && !bestEnemy.dead) {
        this.applyEnemyHitImpact(bestEnemy, bestEnemy.x - curPos[0], bestEnemy.z - curPos[2], 1.75, true);
      }
      if (w.enchant === 'acid-pool') {
        this.spawnHazardPool(headPos, w, shotBaseDmg);
      }
      if (w.enchant === 'gravity-crit') {
        this.triggerGravityCritPull(headPos);
      }
    } else {
      const skyEnd: Vec3 = [curPos[0], curPos[1] + 8.0, curPos[2]];
      this.tracers.push({
        x0: curPos[0],
        y0: curPos[1],
        z0: curPos[2],
        x1: skyEnd[0],
        y1: skyEnd[1],
        z1: skyEnd[2],
        rgb: [1.0, 0.86, 0.18],
        life: 0.24,
        maxLife: 0.24,
        width: 0.056,
      });
    }

    // Weapon Enchant 'coin-surge': 2 secondary beams at 2 other nearby enemies + 50% coin cooldown refund!
    if (w.enchant === 'coin-surge') {
      if (this.coinCharges < this.coinMaxCharges) {
        this.coinRechargeTimer += 1.6;
        if (this.coinRechargeTimer >= 3.2) {
          this.coinRechargeTimer -= 3.2;
          this.coinCharges = Math.min(this.coinMaxCharges, this.coinCharges + 1);
          if (this.coinCharges >= this.coinMaxCharges) {
            this.coinRechargeTimer = 0;
          }
        }
      }
      const primaryId = bestEnemy?.id ?? -1;
      const secondaryTargets = [...this.enemies]
        .filter((e) => !e.dead && this.enemies.includes(e) && e.id !== primaryId)
        .sort(
          (a, b) =>
            Math.hypot(a.x - curPos[0], a.z - curPos[2]) - Math.hypot(b.x - curPos[0], b.z - curPos[2])
        )
        .slice(0, 2);
      const secDmg = Math.max(20, Math.round(ricDmg * 0.65));
      for (const se of secondaryTargets) {
        if (se.dead || !this.enemies.includes(se)) continue;
        const sp: Vec3 = [se.x, se.y + se.bodyHeight * 0.68, se.z];
        this.tracers.push({
          x0: curPos[0],
          y0: curPos[1],
          z0: curPos[2],
          x1: sp[0],
          y1: sp[1],
          z1: sp[2],
          rgb: [1.0, 0.62, 0.14],
          life: 0.24,
          maxLife: 0.24,
          width: 0.054,
        });
        this.spawnBurst(sp[0], sp[1], sp[2], [1.0, 0.68, 0.16], 12);
        const sRes = this.damageEnemy(se, secDmg, w.element, true, 1.45, false, true, sp, false, false, {
          killSource: 'coin',
          weaponLegendaryId: w.legendaryId,
        });
        hit = true;
        if (!layer) layer = sRes.layer;
        if (sRes.killed) killed = true;
      }
    }

    this.sound.playCoinRicochet(chainCount);

    // V9.2 Coin Hit Instant Reload Reward: hitting any Vault Coin immediately refills the active magazine
    // (even on the final bullet!), clears reload state, and inherits instant-reload damage/shield/cryo synergies!
    w.ammo = w.magSize;
    this.reloading = false;
    this.reloadTimer = 0;
    this.activeReload.active = false;
    this.activeReload.progress = 0;
    this.activeReload.attempted = false;
    this.activeReload.jammedTimer = 0;
    this.activeReload.perfectBuffShots = w.magSize;
    this.activeReload.perfectFlashTimer = 0.9;
    this.runPerfectReloads += 1;
    if (this.mods.perfectReloadShield > 0 && !this.ffylActive && !this.mods.shieldLockedZero) {
      this.shield = Math.min(this.maxShield, this.shield + this.mods.perfectReloadShield);
    }
    if (w.enchant === 'frost-reload') {
      this.triggerFrostReloadNova(9.0);
    }
    this.sound.playPerfectReload();
    this.evaluateAchievements();

    if (hit) {
      this.hitstopTimer = Math.max(this.hitstopTimer, 0.036);
      this.shakeMag = Math.max(this.shakeMag, 0.55);
      this.pushText(
        curPos[0],
        curPos[1] + 0.65,
        curPos[2],
        chainCount > 1 ? `🪙 RICOSHOT ×${chainCount} · 瞬填满弹!` : '🪙 RICOSHOT · 瞬填满弹!',
        '#FFB900',
        22,
        true,
        headshot,
        undefined,
        'callout'
      );
      this.addStylePoints(
        'coin-ricochet',
        chainCount > 1 ? `连环弹币瞬填 ×${chainCount}!` : '弹币跳射瞬填!',
        36 + (chainCount - 1) * 14,
        '#FFB900'
      );
    }
    return { hit, killed, headshot, layer };
  }

  public startReload(_isAutoReload = false): void {
    if (this.isKnifeActive() || this.reloading) return;
    const w = this.getActiveWeapon();
    if (!w || w.isAwm || w.ammo >= w.magSize || w.legendaryId === 'infinity') return;
    this.cancelInspect();
    this.weaponTwitchTimer = 0;
    this.weaponDrawTimer = 0;
    this.hipFireBloom = 0;
    this.hipFireBloomHoldTimer = 0;
    this.clearTriggerFlow();
    this.reloading = true;
    this.reloadDuration = Math.max(0.45, w.reloadTime / this.mods.reloadSpeedMult);
    this.reloadTimer = this.reloadDuration;
    this.activeReload = {
      active: true,
      progress: 0,
      sweetMin: 0.44,
      sweetMax: 0.68,
      attempted: false,
      jammedTimer: 0,
      perfectBuffShots: this.activeReload.perfectBuffShots,
      perfectFlashTimer: this.activeReload.perfectFlashTimer,
    };

    // V9 Enchant 'frost-reload': 6.5m cryo freeze nova on reload start!
    if (w.enchant === 'frost-reload') {
      this.triggerFrostReloadNova(6.5);
    }

    // Tediore signature mechanic: throw remaining magazine as explosive digistruct ordnance!
    if (w.manufacturer === 'tediore') {
      this.spawnThrownTedioreWeapon(w);
      w.ammo = 0;
      this.sound.playTedioreThrow();
    } else {
      this.sound.playReload();
    }
    this.emitHud();
  }

  /** Zero-Penalty Perfect Active Reload: hit [0.44..0.68] for instant full-mag + damage buff; missing has zero jam or slowdown penalty! */
  public attemptActiveReload(): 'perfect' | 'missed' | 'ignored' {
    if (!this.reloading || !this.activeReload.active || this.activeReload.attempted) {
      return 'ignored';
    }
    // Accidental double-tap guard right when reload begins
    if (this.activeReload.progress < 0.12) {
      return 'ignored';
    }
    const w = this.getActiveWeapon();
    if (!w) {
      return 'ignored';
    }
    this.activeReload.attempted = true;

    if (
      this.activeReload.progress >= this.activeReload.sweetMin &&
      this.activeReload.progress <= this.activeReload.sweetMax
    ) {
      w.ammo = w.magSize;
      this.reloading = false;
      this.reloadTimer = 0;
      this.activeReload.active = false;
      this.activeReload.progress = 0;
      this.activeReload.jammedTimer = 0;
      this.activeReload.perfectBuffShots = w.magSize;
      this.activeReload.perfectFlashTimer = 0.95;
      this.runPerfectReloads += 1;
      if (this.mods.perfectReloadShield > 0 && !this.ffylActive && !this.mods.shieldLockedZero) {
        this.shield = Math.min(this.maxShield, this.shield + this.mods.perfectReloadShield);
      }
      if (w.enchant === 'frost-reload') {
        this.triggerFrostReloadNova(8.5);
      }
      this.sound.playPerfectReload();
      this.addStylePoints('perfect-reload', '完美换弹!', 20, '#FFD700');
      this.emitChipTrigger('on-perfect-reload');
      this.evaluateAchievements();
      this.emitHud();
      return 'perfect';
    }

    // Missed sweet spot: zero failure/jam/slowdown penalty — normal reload finishes cleanly!
    this.activeReload.active = false;
    this.activeReload.jammedTimer = 0;
    return 'missed';
  }

  private spawnThrownTedioreWeapon(w: WeaponItem): void {
    const eye = this.getEyePos();
    const fwd = cameraForward(this.yaw, this.pitch);
    const right = cameraRight(this.yaw);
    const ammoRatio = clamp(w.ammo / Math.max(1, w.magSize), 0, 1);
    const clusterDmgBonus = this.mods.tedioreCluster ? 1.35 : 1.0;
    const anarchyBonus = w.legendaryId === 'anarchy' ? 1 + this.anarchyStacks * 0.14 : 1.0;
    const styleDmgMult = this.getStyleDamageMult();
    const throwDmg = Math.max(
      45,
      Math.round(
        w.damage *
          w.pellets *
          (2.6 + ammoRatio * 3.6) *
          this.mods.damageMult *
          clusterDmgBonus *
          anarchyBonus *
          styleDmgMult
      )
    );
    if (w.legendaryId === 'anarchy') {
      this.anarchyStacks = Math.min(10, this.anarchyStacks + 1);
    }
    const elemRgb = ELEMENT_TABLE[w.element].rgb;
    this.thrownWeapons.push({
      id: this.nextEntityId++,
      x: eye[0] + fwd[0] * 0.65 + right[0] * 0.2,
      y: eye[1] + fwd[1] * 0.65 - 0.12,
      z: eye[2] + fwd[2] * 0.65 + right[2] * 0.2,
      vx: fwd[0] * 21.5,
      vy: fwd[1] * 21.5 + 3.2,
      vz: fwd[2] * 21.5,
      spinAngle: 0,
      damage: throwDmg,
      radius: 6.2,
      element: w.element,
      rgb: elemRgb,
      life: 2.8,
      maxLife: 2.8,
      isClusterChild: false,
    });
  }

  private detonateThrownWeapon(tw: ThrownWeapon3D): void {
    this.sound.playNova();
    this.shakeMag = Math.max(this.shakeMag, tw.isClusterChild ? 0.42 : 0.72);
    this.spawnRing(tw.x, Math.max(0.2, tw.y), tw.z, tw.rgb, tw.radius);
    this.spawnBurst(tw.x, Math.max(0.4, tw.y), tw.z, tw.rgb, tw.isClusterChild ? 16 : 26);
    if (!tw.isClusterChild) {
      this.pushText(tw.x, tw.y + 1.35, tw.z, 'TEDIORE BOOM!', '#FF7833', 21, true, false, undefined, 'callout');
    }

    let anyHit = false;
    let anyKill = false;
    // Pitfall #1 safeguard: iterate snapshot + alive check
    for (const e of [...this.enemies]) {
      if (e.dead || !this.enemies.includes(e)) continue;
      const dist = Math.hypot(e.x - tw.x, e.y + e.bodyHeight * 0.5 - tw.y, e.z - tw.z);
      if (dist <= tw.radius + e.bodyRadius) {
        const falloff = lerp(1.0, 0.62, clamp(dist / Math.max(0.1, tw.radius + e.bodyRadius), 0, 1));
        const res = this.damageEnemy(e, tw.damage * falloff, tw.element, false, 1.5, false, true, undefined, false, false, {
          killSource: 'tediore',
        });
        if (!res.killed && !e.dead) {
          this.applyEnemyHitImpact(e, e.x - tw.x, e.z - tw.z, 1.35 * falloff, false);
        }
        anyHit = true;
        if (res.killed) anyKill = true;
      }
    }
    for (const c of [...this.crates]) {
      if (c.hp <= 0) continue;
      if (Math.hypot(c.x - tw.x, c.y + 0.5 - tw.y, c.z - tw.z) <= tw.radius + c.halfSize) {
        c.hp = 0;
        this.handleCrateDestroyed(c);
        anyHit = true;
      }
    }

    // Tediore Cluster upgrade: spawn 3 bouncing homing cluster grenades!
    if (!tw.isClusterChild && this.mods.tedioreCluster) {
      for (let i = 0; i < 3; i++) {
        const ang = (i / 3) * Math.PI * 2 + this.rng() * 0.5;
        this.thrownWeapons.push({
          id: this.nextEntityId++,
          x: tw.x,
          y: Math.max(0.45, tw.y + 0.25),
          z: tw.z,
          vx: Math.cos(ang) * 7.2,
          vy: 6.4,
          vz: Math.sin(ang) * 7.2,
          spinAngle: 0,
          damage: Math.round(tw.damage * 0.48),
          radius: 3.6,
          element: tw.element,
          rgb: tw.rgb,
          life: 1.15,
          maxLife: 1.15,
          isClusterChild: true,
        });
      }
    }

    if (anyKill) {
      this.hitMarkerTimer = 0.22;
      this.hitMarkerMaxTimer = 0.22;
      this.hitMarkerKill = true;
      this.hitMarkerCrit = true;
      this.hitMarkerHeadshot = false;
      this.hitMarkerLayer = 'flesh';
    } else if (anyHit) {
      this.hitMarkerTimer = Math.max(this.hitMarkerTimer, 0.13);
      this.hitMarkerMaxTimer = this.hitMarkerTimer;
      this.hitMarkerCrit = true;
      this.hitMarkerHeadshot = false;
      this.hitMarkerLayer = 'flesh';
    }
  }

  private stepSpringToZero(
    val: number,
    vel: number,
    dt: number,
    minVal: number,
    maxVal: number
  ): [number, number] {
    if (val === 0 && vel === 0) return [0, 0];
    const k = 210;
    const c = 24;
    const steps = dt > 0.018 ? Math.ceil(dt / 0.016) : 1;
    const subDt = dt / steps;
    let x = val;
    let v = vel;
    for (let s = 0; s < steps; s++) {
      const accel = -k * x - c * v;
      v += accel * subDt;
      x = clamp(x + v * subDt, minVal, maxVal);
    }
    if (Math.abs(x) < 0.0005 && Math.abs(v) < 0.002) {
      return [0, 0];
    }
    return [x, v];
  }

  /** V8 Physical enemy hit-flinch, uniform scale pop & wall-safe knockback */
  private applyEnemyHitImpact(
    e: EnemyEntity,
    dirX: number,
    dirZ: number,
    strength: number,
    isHeadshot: boolean
  ): void {
    if (e.dead) return;
    const isBossLike = e.kind === 'boss' || e.kind === 'archon';
    const dLen = Math.hypot(dirX, dirZ) || 1;
    const nx = dirX / dLen;
    const nz = dirZ / dLen;

    const dur = clamp(0.16 + strength * 0.038 + (isHeadshot ? 0.03 : 0), 0.16, 0.24);
    e.flinchTimer = Math.max(e.flinchTimer ?? 0, dur);
    const pitchAmp = (isBossLike ? 0.11 : 0.22) * strength * (isHeadshot ? 1.38 : 1.0);
    e.flinchPitch = clamp(Math.max(e.flinchPitch ?? 0, pitchAmp), 0, 0.46);
    const rollSign = Math.random() < 0.5 ? -1 : 1;
    const rollAmp = (isBossLike ? 0.08 : 0.16) * strength * (isHeadshot ? 1.2 : 1.0);
    e.flinchRoll = clamp(rollSign * rollAmp, -0.34, 0.34);
    e.hitScalePop = clamp(Math.max(e.hitScalePop ?? 0, clamp(0.7 + strength * 0.16, 0.7, 1.0)), 0, 1.0);

    if (!isBossLike) {
      const weightMult = e.kind === 'loader' ? 0.65 : e.eliteAffix ? 0.78 : 1.0;
      const kbDist = clamp((0.14 + strength * 0.2) * weightMult, 0.14, 0.52);
      const resolved = resolveHorizontalCollision(
        e.x + nx * kbDist,
        e.y,
        e.z + nz * kbDist,
        e.bodyRadius,
        e.bodyHeight,
        this.crates
      );
      e.x = resolved.x;
      e.z = resolved.z;
      if (!ENEMY_SPECS[e.kind].isAerial) {
        e.y = sampleSupportHeight(e.x, e.z, e.y, e.bodyRadius);
      }
    }
  }

  /**
   * 4th-slot Melee Knife Attack: Left-Click light slash / Right-Click heavy stab.
   * Integrates RIFT Blade Storm crescent sword waves, shadow-backstab, blade-vortex & cryo shatter!
   */
  public triggerMeleeAttack(heavy: boolean): boolean {
    if (this.phase !== 'playing' || !this.isKnifeActive() || this.swapTimer > 0 || this.meleeCooldown > 0) {
      return false;
    }
    this.cancelInspect();
    this.knifeHolsterGraceTimer = 0;
    this.knifeDrawTimer = 0;
    this.pulseBulletTime(0.24);
    const skinMeta = KNIFE_SKIN_MAP[this.knifeSkin];
    const combat = skinMeta.combat;
    let activeComboStep: 0 | 1 | 2 = 0;
    if (heavy) {
      this.meleeComboStep = 0;
      this.meleeNextComboStep = 0;
      this.meleeComboResetTimer = 0;
    } else {
      activeComboStep = this.meleeComboResetTimer > 0 ? this.meleeNextComboStep : 0;
      this.meleeComboStep = activeComboStep;
      this.meleeNextComboStep = ((activeComboStep + 1) % 3) as 0 | 1 | 2;
      this.meleeComboResetTimer = combat.lightCooldowns[activeComboStep] + 0.72;
    }
    this.meleeSwingHeavy = heavy;
    this.meleeSwingDuration = heavy ? combat.heavyDuration : combat.lightDurations[activeComboStep];
    this.meleeSwingTimer = this.meleeSwingDuration;
    this.meleeCooldown = heavy ? combat.heavyCooldown : combat.lightCooldowns[activeComboStep];
    this.sound.playKnifeSwing(heavy, this.knifeSkin, activeComboStep);
    const finisherBoost = !heavy && activeComboStep === 2 ? 1.28 : 1.0;
    this.shakeMag = Math.max(this.shakeMag, heavy ? 0.34 : 0.16 * finisherBoost);
    // V8 Melee camera whip spring impulse (alternates roll direction across 3-hit light combo!)
    const whipSign = heavy ? -1 : activeComboStep === 1 ? -1 : 1;
    this.camPunchRollVel += whipSign * (heavy ? 0.85 : 0.56 * finisherBoost);
    this.camPunchPitchVel += heavy ? 0.34 : activeComboStep === 2 ? 0.24 : -0.16;
    this.fovKickVel += heavy ? 34 : 18 * finisherBoost;
    this.camPunchRoll = clamp(this.camPunchRoll + whipSign * (heavy ? 0.016 : 0.01 * finisherBoost), -0.055, 0.055);
    this.fovKick = clamp(this.fovKick + (heavy ? 0.65 : 0.32 * finisherBoost), -3.2, 4.2);

    const eye = this.getEyePos();
    const fwd = cameraForward(this.yaw, this.pitch);
    const right = cameraRight(this.yaw);
    const up = cameraUp(this.yaw, this.pitch);
    const inBladeStorm = this.isActionSkillActiveFor('rift-blade-storm');

    // Visual slash arc tracer in front of camera (mirrors direction on backhand step 1)
    const slashSpan = heavy ? 0.34 : activeComboStep === 1 ? -0.88 : 0.85;
    const slashDist = heavy ? 2.15 : 1.72 + (combat.lightReaches[activeComboStep] - 3.3) * 0.28;
    const yStart = heavy ? -0.25 : activeComboStep === 1 ? -0.18 : 0.22;
    const yEnd = heavy ? 0.05 : activeComboStep === 1 ? 0.26 : -0.26;
    const p0: Vec3 = [
      eye[0] + fwd[0] * slashDist - right[0] * slashSpan + up[0] * yStart,
      eye[1] + fwd[1] * slashDist - right[1] * slashSpan + up[1] * yStart,
      eye[2] + fwd[2] * slashDist - right[2] * slashSpan + up[2] * yStart,
    ];
    const p1: Vec3 = [
      eye[0] + fwd[0] * (slashDist + (heavy ? 0.8 : 0.14)) + right[0] * slashSpan + up[0] * yEnd,
      eye[1] + fwd[1] * (slashDist + (heavy ? 0.8 : 0.14)) + right[1] * slashSpan + up[1] * yEnd,
      eye[2] + fwd[2] * (slashDist + (heavy ? 0.8 : 0.14)) + right[2] * slashSpan + up[2] * yEnd,
    ];
    this.tracers.push({
      x0: p0[0],
      y0: p0[1],
      z0: p0[2],
      x1: p1[0],
      y1: p1[1],
      z1: p1[2],
      rgb: inBladeStorm ? [1.0, 0.22, 0.45] : skinMeta.glowRgb,
      life: heavy ? 0.16 : 0.11,
      maxLife: heavy ? 0.16 : 0.11,
      width: heavy ? 0.062 : activeComboStep === 2 ? 0.052 : 0.044,
    });

    const reach = (heavy ? combat.heavyReach : combat.lightReaches[activeComboStep]) * this.mods.meleeRangeMult;
    const coneMinDot = heavy ? 0.72 : 0.52;
    const aerialMult = this.isAirborne() ? this.mods.aerialDamageMult : 1;
    const styleDmgMult = this.getStyleDamageMult();
    const onBeatMelee = this.checkRhythmAction();
    const rawKnifeDmg = heavy ? 128 * combat.heavyDmgMult : 74 * combat.lightDmgMults[activeComboStep];
    const baseDmg = Math.round(
      rawKnifeDmg *
        (1 + (this.wave - 1) * 0.22) *
        this.mods.damageMult *
        aerialMult *
        (this.secondWindBuffTimer > 0 ? 1.25 : 1) *
        styleDmgMult *
        (onBeatMelee ? 1.35 : 1.0)
    );
    const meleeElem: ElementId = combat.element;

    // V9 4th-Slot Knife Projectile Parry (4.2m cone, 65deg): reflect enemy shots & homing missiles at >=48 m/s!
    const parryCos = Math.cos((65 * Math.PI) / 180);
    let parriedCount = 0;
    const spawnReflectedOrb = (ox: number, oy: number, oz: number, origSpd: number): void => {
      let dir: Vec3 = [fwd[0], fwd[1], fwd[2]];
      let bestTargetPos: Vec3 | null = null;
      let bestDist = Infinity;
      for (const e of this.enemies) {
        if (e.dead) continue;
        const d = Math.hypot(e.x - ox, e.y + e.bodyHeight * 0.6 - oy, e.z - oz);
        if (d < bestDist) {
          bestDist = d;
          bestTargetPos = [e.x, e.y + e.bodyHeight * 0.6, e.z];
        }
      }
      if (!bestTargetPos) {
        for (const py of this.riftPylons) {
          if (!py.active || py.hp <= 0) continue;
          const d = Math.hypot(py.x - ox, py.y + py.height * 0.7 - oy, py.z - oz);
          if (d < bestDist) {
            bestDist = d;
            bestTargetPos = [py.x, py.y + py.height * 0.7, py.z];
          }
        }
      }
      if (bestTargetPos) {
        dir = vec3Normalize([bestTargetPos[0] - ox, bestTargetPos[1] - oy, bestTargetPos[2] - oz]);
      }
      const speed = Math.max(48, origSpd * 3.0);
      const jhParryRank = this.getJiahaoMetaRank('dragonParry');
      const jhParryDmgMult =
        (1 + jhParryRank * 0.08) * (this.hunterId === 'jiahao' && this.mods.jhParryMaster ? 2.0 : 1.0);
      const parryDmg = Math.max(
        165,
        Math.round((135 + this.wave * 28) * this.mods.damageMult * styleDmgMult * jhParryDmgMult)
      );
      this.parriedProjectiles.push({
        id: this.nextEntityId++,
        x: ox,
        y: oy,
        z: oz,
        vx: dir[0] * speed,
        vy: dir[1] * speed,
        vz: dir[2] * speed,
        damage: parryDmg,
        radius: 0.45,
        rgb: [1.0, 0.85, 0.16],
        life: 3.0,
        maxLife: 3.0,
      });
    };

    const jhParryRangeMult =
      (1 + this.getJiahaoMetaRank('dragonParry') * 0.08) *
      (this.hunterId === 'jiahao' && this.mods.jhParryMaster ? 1.45 : 1.0);
    const parryDistMax = 4.2 * jhParryRangeMult;
    const parryCloseDist = 1.25 * jhParryRangeMult;

    for (let i = this.enemyProjectiles.length - 1; i >= 0; i--) {
      const pr = this.enemyProjectiles[i];
      const dx = pr.x - eye[0];
      const dy = pr.y - eye[1];
      const dz = pr.z - eye[2];
      const dist = Math.hypot(dx, dy, dz);
      if (dist <= parryDistMax) {
        const dot = dist > 0.01 ? (dx * fwd[0] + dy * fwd[1] + dz * fwd[2]) / dist : 1;
        if (dot >= parryCos || dist <= parryCloseDist) {
          const origSpd = Math.hypot(pr.vx, pr.vy, pr.vz);
          this.vampiricProjectileOwner.delete(pr.id);
          this.enemyProjectiles.splice(i, 1);
          spawnReflectedOrb(pr.x, pr.y, pr.z, origSpd);
          parriedCount += 1;
        }
      }
    }
    for (let i = this.homingMissiles.length - 1; i >= 0; i--) {
      const ms = this.homingMissiles[i];
      const dx = ms.x - eye[0];
      const dy = ms.y - eye[1];
      const dz = ms.z - eye[2];
      const dist = Math.hypot(dx, dy, dz);
      if (dist <= parryDistMax) {
        const dot = dist > 0.01 ? (dx * fwd[0] + dy * fwd[1] + dz * fwd[2]) / dist : 1;
        if (dot >= parryCos || dist <= parryCloseDist) {
          const origSpd = Math.hypot(ms.vx, ms.vy, ms.vz);
          this.homingMissiles.splice(i, 1);
          spawnReflectedOrb(ms.x, ms.y, ms.z, origSpd);
          parriedCount += 1;
        }
      }
    }
    if (parriedCount > 0) {
      this.hitstopTimer = Math.max(this.hitstopTimer, 0.055);
      this.triggerImpactFrame(null);
      this.parryFlashTimer = 0.28;
      this.sound.playParryClang();
      this.shakeMag = Math.max(this.shakeMag, 1.0);
      this.meleeCooldown = 0;
      if (!this.ffylActive) {
        if (this.mods.shieldLockedZero) {
          this.hp = Math.min(this.maxHp, this.hp + Math.round(this.maxHp * 0.45));
        } else {
          this.shield = this.maxShield;
        }
      }
      const px = eye[0] + fwd[0] * 1.6;
      const py = eye[1] + fwd[1] * 1.6;
      const pz = eye[2] + fwd[2] * 1.6;
      this.spawnRing(px, py, pz, [1.0, 0.85, 0.16], 3.8);
      this.spawnBurst(px, py, pz, [1.0, 0.85, 0.16], 24);
      this.pushText(px, py + 0.35, pz, '⚡ 弹反 PARRY!!', '#FFB900', 25, true, true, undefined, 'callout');
      this.emitComicSfx(px, py + 0.62, pz, '叮!', '#FFF3A1');
      this.addStylePoints('parry', '极光弹反!', 45, '#FFB900');
      this.emitChipTrigger('on-parry-or-kick', [px, py, pz]);
      if (this.hunterId === 'jiahao') {
        this.grantJiahaoAwmXp(18 * parriedCount, '极光弹反');
        if (this.mods.jhParryMaster) {
          this.novaCooldown = 0;
          this.dashCooldown = 0;
          this.grenadeCooldown = 0;
          this.jiahaoStrobeCooldown = 0;
          this.jiahaoParryEmpoweredShots = Math.min(3, this.jiahaoParryEmpoweredShots + 1);
          this.pushText(
            px,
            py + 0.75,
            pz,
            '⚡ 弹反充能 · 下发 AWM +60%!',
            '#22E58A',
            20,
            true,
            false,
            undefined,
            'callout'
          );
        }
      }
      this.emitHud();
    }

    // V12.2 Hunter Jiahao: 3-slot knife is strictly bullet-parry ONLY — 0 enemy damage!
    if (this.hunterId === 'jiahao') {
      const blockedTarget = this.enemies.find((e) => {
        if (e.dead) return false;
        const targetY = e.y + e.bodyHeight * 0.58;
        const dx = e.x - eye[0];
        const dy = targetY - eye[1];
        const dz = e.z - eye[2];
        const dist = Math.hypot(dx, dy, dz);
        if (dist > reach + e.bodyRadius) return false;
        const dot = (dx * fwd[0] + dy * fwd[1] + dz * fwd[2]) / Math.max(0.01, dist);
        return dot >= coneMinDot;
      });
      if (blockedTarget) {
        const sparkPos: Vec3 = [
          blockedTarget.x,
          blockedTarget.y + blockedTarget.bodyHeight * 0.62,
          blockedTarget.z,
        ];
        this.spawnBurst(sparkPos[0], sparkPos[1], sparkPos[2], [0.18, 0.92, 0.56], 8);
        this.pushText(
          sparkPos[0],
          blockedTarget.y + blockedTarget.headOffsetY + 0.5,
          sparkPos[2],
          '禁砍人!',
          '#22E58A',
          18,
          true,
          false,
          undefined,
          'callout'
        );
      }
      return true;
    }

    // RIFT Blade Storm: unleash 14m piercing crescent SwordWave3D(s)! (+30% V7 skill power)
    if (inBladeStorm) {
      this.slashArcFlash = 1.0;
      this.slashArcHeavy = heavy;
      this.sound.playSwordWave();
      const waveSpeed = 32;
      const waveLife = 14 / waveSpeed;
      const rolls = heavy ? [0.65, -0.65] : [0.15];
      const waveDmg = Math.round(baseDmg * (heavy ? 0.95 : 1.15) * 1.3 * this.mods.novaPowerMult);
      for (const roll of rolls) {
        this.swordWaves.push({
          id: this.nextEntityId++,
          x: eye[0] + fwd[0] * 1.1,
          y: eye[1] + fwd[1] * 1.1 - 0.1,
          z: eye[2] + fwd[2] * 1.1,
          vx: fwd[0] * waveSpeed,
          vy: fwd[1] * waveSpeed,
          vz: fwd[2] * waveSpeed,
          yaw: this.yaw,
          roll,
          radius: heavy ? 1.55 : 1.35,
          damage: waveDmg,
          rgb: heavy ? [1.0, 0.24, 0.42] : [0.04, 0.9, 1.0],
          life: waveLife,
          maxLife: waveLife,
          hitIds: [],
        });
      }
    }

    let anyHit = false;
    let anyEnemyHit = false;
    let anyCrit = false;
    let anyHeadshot = false;
    let anyKill = false;
    let anyBackstab = false;
    let anyExecute = false;
    let anyBreak: 'shield' | 'armor' | null = null;
    let anyLayer: 'shield' | 'armor' | 'flesh' | null = null;

    // 1. Instant supply crate breach & Rift Pylon melee chop
    for (const c of [...this.crates]) {
      if (c.hp <= 0) continue;
      const dx = c.x - eye[0];
      const dy = c.y + 0.55 - eye[1];
      const dz = c.z - eye[2];
      const dist = Math.hypot(dx, dy, dz);
      if (dist <= reach + c.halfSize) {
        const dot = (dx * fwd[0] + dy * fwd[1] + dz * fwd[2]) / Math.max(0.01, dist);
        if (dot >= coneMinDot) {
          c.hp = 0;
          this.handleCrateDestroyed(c);
          anyHit = true;
        }
      }
    }
    for (const py of this.riftPylons) {
      if (!py.active || py.hp <= 0) continue;
      const dx = py.x - eye[0];
      const dy = py.y + py.height * 0.5 - eye[1];
      const dz = py.z - eye[2];
      const dist = Math.hypot(dx, dy, dz);
      if (dist <= reach + py.radius) {
        const dot = (dx * fwd[0] + dy * fwd[1] + dz * fwd[2]) / Math.max(0.01, dist);
        if (dot >= coneMinDot) {
          this.damageRiftPylon(py, baseDmg * (heavy ? 1.65 : 1.15), [py.x, py.y + py.height * 0.55, py.z]);
          anyHit = true;
          anyCrit = true;
        }
      }
    }
    for (const obj of this.objectiveNodes) {
      if (!obj.active || obj.completed || obj.hp <= 0) continue;
      if (obj.kind !== 'sky-core' && obj.kind !== 'train-engine') continue;
      const dx = obj.x - eye[0];
      const dy = obj.y + obj.height * 0.55 - eye[1];
      const dz = obj.z - eye[2];
      const dist = Math.hypot(dx, dy, dz);
      if (dist <= reach + obj.radius) {
        const dot = (dx * fwd[0] + dy * fwd[1] + dz * fwd[2]) / Math.max(0.01, dist);
        if (dot >= coneMinDot) {
          this.damageObjectiveNode(obj, baseDmg * (heavy ? 1.65 : 1.15), [obj.x, obj.y + obj.height * 0.55, obj.z]);
          anyHit = true;
          anyCrit = true;
        }
      }
    }

    // 2. Enemy melee cone + head weakpoint / backstab detection (Pitfall #1 snapshot guard)
    const directRay = raycastCombatShot(eye, fwd, reach, this.enemies, this.crates);
    const headHitId = directRay.enemyHits.find((h) => h.isHeadshot)?.enemy.id ?? null;

    const candidates = [...this.enemies]
      .filter((e) => !e.dead && this.enemies.includes(e))
      .map((e) => {
        const targetY = e.y + e.bodyHeight * 0.58;
        const dx = e.x - eye[0];
        const dy = targetY - eye[1];
        const dz = e.z - eye[2];
        const dist = Math.hypot(dx, dy, dz);
        const dot = (dx * fwd[0] + dy * fwd[1] + dz * fwd[2]) / Math.max(0.01, dist);
        return { e, targetY, dist, dot };
      })
      .filter((c) => c.dist <= reach + c.e.bodyRadius && (c.dot >= coneMinDot || headHitId === c.e.id))
      .sort((a, b) => {
        if (headHitId === a.e.id) return -1;
        if (headHitId === b.e.id) return 1;
        return a.dist - b.dist;
      });

    for (const { e, targetY } of candidates) {
      if (e.dead || !this.enemies.includes(e)) continue;
      if (!hasLineOfSight(eye, [e.x, targetY, e.z])) continue;

      const horizD = Math.hypot(e.x - this.playerX, e.z - this.playerZ) || 1;
      const eFwdX = Math.sin(e.yaw);
      const eFwdZ = Math.cos(e.yaw);
      const backDot = ((e.x - this.playerX) / horizD) * eFwdX + ((e.z - this.playerZ) / horizD) * eFwdZ;
      const isBackstab = backDot > 0.32;
      const isHead = headHitId === e.id;
      const isExecute =
        e.kind !== 'boss' &&
        e.kind !== 'archon' &&
        e.shield <= 0 &&
        e.armor <= 0 &&
        e.flesh > 0 &&
        e.flesh <= e.maxFlesh * 0.35;
      const isCrit = heavy || isBackstab || isHead || isExecute;
      const critMult = isHead ? combat.headshotMult : isBackstab ? 2.25 : heavy ? 1.65 : 1.45;
      const finalMeleeBase = Math.round(
        (isBackstab ? baseDmg * this.mods.backstabCritMult : baseDmg) * (isExecute ? 2.4 : 1.0)
      );
      const impactPos: Vec3 = [e.x, isHead ? e.y + e.headOffsetY : targetY, e.z];

      const res = this.damageEnemy(
        e,
        finalMeleeBase,
        meleeElem,
        isCrit,
        critMult,
        isHead,
        true,
        impactPos,
        false,
        isBackstab,
        { isMeleeOrRailCrit: true, killSource: 'melee', isExecute, isHeavyMelee: heavy }
      );
      anyHit = true;
      anyEnemyHit = true;
      anyLayer = res.layer;
      if (res.broken === 'shield' || res.broken === 'armor') anyBreak = res.broken;
      if (isCrit) anyCrit = true;
      if (isHead) anyHeadshot = true;
      if (isBackstab) anyBackstab = true;
      if (isExecute) anyExecute = true;
      if (res.killed) anyKill = true;

      const matRgb: Vec3 =
        isHead || isExecute
          ? [1.0, 0.84, 0.14]
          : res.layer === 'shield'
            ? [0.0, 0.88, 1.0]
            : res.layer === 'armor'
              ? [1.0, 0.82, 0.16]
              : skinMeta.glowRgb;
      this.spawnBurst(impactPos[0], impactPos[1], impactPos[2], matRgb, heavy || isExecute ? 18 : 12);
      if (isHead) {
        this.spawnRing(impactPos[0], impactPos[1], impactPos[2], [1.0, 0.84, 0.14], 1.15);
      }
      if (!res.killed && !e.dead) {
        this.applyEnemyHitImpact(e, e.x - this.playerX, e.z - this.playerZ, heavy ? 2.2 : 1.6, isHead);
      }
      if (isExecute) {
        this.pushText(
          e.x,
          e.y + e.headOffsetY + 1.15,
          e.z,
          '⚡ 处决 EXECUTE!',
          '#FFB900',
          22,
          true,
          false,
          undefined,
          'callout'
        );
        if (res.killed) {
          if (!this.ffylActive) {
            if (this.mods.shieldLockedZero) {
              this.hp = Math.min(this.maxHp, this.hp + 25);
            } else {
              this.shield = Math.min(this.maxShield, this.shield + 30);
            }
          }
          this.novaCooldown = Math.max(0, this.novaCooldown - 3.5);
          this.addStylePoints('melee-execute', '残血处决!', 28, '#FFB900');
        }
      }
      if (isBackstab) {
        this.pushText(e.x, e.y + e.headOffsetY + 0.9, e.z, '背刺暴击! BACKSTAB!', '#FFB900', 18, true, false, undefined, 'callout');
        if (!res.killed) {
          this.emitComicSfx(e.x, e.y + e.headOffsetY + 0.55, e.z, '嚓!', '#FF4D6D');
        }
        this.addStylePoints('backstab', '幽影背刺!', 26, '#E298A7');
        if (res.killed && this.mods.backstabResetsSlide) {
          this.dashCooldown = 0;
          if (!this.ffylActive && !this.mods.shieldLockedZero) {
            this.shield = Math.min(this.maxShield, this.shield + 35);
          }
        }
      }
      if (!res.killed && !e.dead && horizD > 0.05) {
        const pushDist = (heavy ? 3.2 : 1.35) * (e.kind === 'boss' ? 0.3 : 1);
        const resolved = resolveHorizontalCollision(
          e.x + ((e.x - this.playerX) / horizD) * pushDist,
          e.y,
          e.z + ((e.z - this.playerZ) / horizD) * pushDist,
          e.bodyRadius,
          e.bodyHeight,
          this.crates
        );
        e.x = resolved.x;
        e.z = resolved.z;
        if (!ENEMY_SPECS[e.kind].isAerial) {
          e.y = sampleSupportHeight(e.x, e.z, e.y, e.bodyRadius);
        }
      }
      if (heavy) break;
    }

    // Blade Vortex upgrade: heavy melee emits 4.5m shockwave!
    if (heavy && this.mods.heavyMeleeShockwave) {
      const cx = this.playerX + fwd[0] * 2.2;
      const cy = this.playerY + 0.9;
      const cz = this.playerZ + fwd[2] * 2.2;
      this.spawnRing(cx, cy, cz, skinMeta.glowRgb, 4.5);
      this.spawnBurst(cx, cy, cz, skinMeta.glowRgb, 18);
      for (const e of [...this.enemies]) {
        if (e.dead || !this.enemies.includes(e)) continue;
        if (Math.hypot(e.x - cx, e.y + 0.8 - cy, e.z - cz) <= 4.5 + e.bodyRadius) {
          const res = this.damageEnemy(e, Math.round(baseDmg * 0.75), meleeElem, false, 1.4, false, true, undefined, false, false, {
            isMeleeOrRailCrit: true,
            killSource: 'melee',
            isHeavyMelee: true,
          });
          anyHit = true;
          anyEnemyHit = true;
          anyLayer = res.layer;
          if (res.broken === 'shield' || res.broken === 'armor') anyBreak = res.broken;
          if (!res.killed && !e.dead) {
            this.applyEnemyHitImpact(e, e.x - cx, e.z - cz, 1.4, false);
          }
          if (res.killed) anyKill = true;
        }
      }
    }

    if (anyEnemyHit) {
      this.sound.playMeleeHit(heavy, anyBackstab, anyExecute);
      this.camPunchRollVel += (heavy ? -0.45 : 0.35);
      this.fovKickVel += heavy || anyExecute ? 24 : 14;
    }

    if (anyKill) {
      this.hitMarkerTimer = 0.22;
      this.hitMarkerMaxTimer = 0.22;
      this.hitMarkerKill = true;
      this.hitMarkerCrit = true;
      this.hitMarkerHeadshot = anyHeadshot;
      this.hitMarkerBreak = anyBreak;
      this.hitMarkerLayer = anyLayer ?? 'flesh';
      this.hitstopTimer = Math.max(this.hitstopTimer, anyExecute || heavy ? 0.032 : anyHeadshot ? 0.028 : 0.018);
    } else if (anyHeadshot) {
      this.hitMarkerTimer = 0.16;
      this.hitMarkerMaxTimer = 0.16;
      this.hitMarkerKill = false;
      this.hitMarkerCrit = true;
      this.hitMarkerHeadshot = true;
      this.hitMarkerBreak = anyBreak;
      this.hitMarkerLayer = anyLayer ?? 'flesh';
      if (heavy && anyBackstab) {
        this.hitstopTimer = Math.max(this.hitstopTimer, 0.022);
      }
      this.sound.playHeadshotDing();
    } else if (anyHit) {
      this.hitMarkerTimer = 0.12;
      this.hitMarkerMaxTimer = 0.12;
      this.hitMarkerKill = false;
      this.hitMarkerCrit = anyCrit;
      this.hitMarkerHeadshot = false;
      this.hitMarkerBreak = anyBreak;
      this.hitMarkerLayer = anyLayer ?? 'flesh';
      if (heavy && anyBackstab) {
        this.hitstopTimer = Math.max(this.hitstopTimer, 0.022);
      }
      if (!anyEnemyHit) {
        this.sound.playHit(anyCrit, anyLayer ?? 'flesh');
      }
    }
    return true;
  }

  public triggerSlideDash(dirX?: number, dirZ?: number): boolean {
    if (this.hunterId === 'jiahao') return false;
    const zeroCd = this.isActionSkillActiveFor('rift-blade-storm');
    if (this.phase !== 'playing' || (!zeroCd && this.dashCooldown > 0) || this.isSliding || this.ffylActive) {
      return false;
    }

    const fwd = cameraForward(this.yaw, 0);
    const right = cameraRight(this.yaw);
    const kb = this.controlPrefs.keybinds;
    const sec = this.controlPrefs.secondaryKeybinds;
    let mx = dirX ?? 0;
    let mz = dirZ ?? 0;
    if (dirX === undefined || dirZ === undefined) {
      if (isActionHeld(this.keys, 'moveForward', kb, sec) || isArrowFallbackHeld(this.keys, 'ArrowUp', kb, sec)) {
        mx += fwd[0];
        mz += fwd[2];
      }
      if (isActionHeld(this.keys, 'moveBack', kb, sec) || isArrowFallbackHeld(this.keys, 'ArrowDown', kb, sec)) {
        mx -= fwd[0];
        mz -= fwd[2];
      }
      if (isActionHeld(this.keys, 'moveRight', kb, sec) || isArrowFallbackHeld(this.keys, 'ArrowRight', kb, sec)) {
        mx += right[0];
        mz += right[2];
      }
      if (isActionHeld(this.keys, 'moveLeft', kb, sec) || isArrowFallbackHeld(this.keys, 'ArrowLeft', kb, sec)) {
        mx -= right[0];
        mz -= right[2];
      }
    }

    const len = Math.hypot(mx, mz);
    if (len > 0.01) {
      this.dashDirX = mx / len;
      this.dashDirZ = mz / len;
    } else {
      this.dashDirX = fwd[0];
      this.dashDirZ = fwd[2];
    }

    this.isSliding = true;
    this.isSprinting = false;
    this.isCrouching = false;
    this.dashTimer = SLIDE_DURATION;
    this.slideElapsed = 0;
    this.slideJumpBoostTimer = 0;
    this.bhopGraceTimer = 0;
    this.dashCooldown = zeroCd ? 0 : this.dashMaxCooldown;
    this.invulnTimer = Math.max(this.invulnTimer, 0.26);
    this.slideSpeedLines = 1.0;
    this.pulseBulletTime(0.28);
    this.checkRhythmAction();
    this.sound.playSlideDash();
    this.emitChipTrigger('on-slide');
    if (this.gameMode === 'horde-bonk' && (this.hordeOrbitalRanks['slide-arc'] ?? 0) > 0) {
      this.spawnHordeSlideArc(this.playerX, this.playerY, this.playerZ);
    }

    if (this.mods.dashMines) {
      const w = this.getActiveWeapon();
      this.mines.push({
        id: this.nextEntityId++,
        x: this.playerX,
        y: this.playerY,
        z: this.playerZ,
        radius: 5.5,
        damage: Math.round((88 + this.wave * 24) * this.mods.damageMult * this.getStyleDamageMult()),
        element: !w || w.element === 'kinetic' ? 'incendiary' : w.element,
        life: 8.5,
      });
    }
    this.emitHud();
    return true;
  }

  /** Backward-compatible alias to the V4 Hunter-specific Action Skill */
  public triggerOrbitalNova(): boolean {
    return this.triggerActionSkill();
  }

  /**
   * Hunter-Specific V4 Q Action Skills:
   * - VEX (`phase-hunt`, 4.5s, cd 18s): Bullet time 0.34x, headshot lock radius 1.35x, +45% HS dmg, ammo refund + duration extend
   * - TITAN (`kairos-aegis`, 7.0s, cd 20s): Shield refill, 11m shockwave slam + pull, 3D hexagonal one-way Amp Barrier
   * - RIFT (`rift-blade-storm`, 6.0s, cd 17s): Auto-equip slot 4 knife, zero slide cd, +28% speed, 14m piercing crescent sword waves
   */
  public triggerActionSkill(): boolean {
    if (this.hunterId === 'jiahao') return false;
    if (this.phase !== 'playing' || this.actionSkillActive || this.novaCooldown > 0) {
      return false;
    }
    const def = this.getHunterDef();
    const styleDmgMult = this.getStyleDamageMult();
    this.pulseBulletTime(0.32);
    this.actionSkillActive = true;
    this.actionSkillDuration = def.actionSkillDuration;
    this.actionSkillRemaining = def.actionSkillDuration;
    this.actionSkillExtended = 0;
    this.novaCooldown = this.getEffectiveActionSkillCooldown();

    if (def.actionSkillId === 'phase-hunt') {
      this.sound.playPhaseHunt();
      this.shakeMag = Math.max(this.shakeMag, 0.72);
      const pulseRadius = 7.0 * this.mods.novaPowerMult;
      const pulseDmg = Math.round(
        (62 + this.wave * 12) * 1.3 * this.mods.damageMult * this.mods.novaPowerMult * styleDmgMult
      );
      this.spawnRing(this.playerX, this.playerY + 0.4, this.playerZ, [0.0, 0.88, 1.0], pulseRadius);
      this.spawnRing(this.playerX, this.playerY + 0.7, this.playerZ, [0.55, 0.35, 1.0], pulseRadius * 0.65);
      this.spawnBurst(this.playerX, this.playerY + 1.1, this.playerZ, [0.0, 0.88, 1.0], 26);
      this.showBanner('◆ 相位猎杀 PHASE HUNT — 子弹时间 & 弱点锁头激活!', '#00D2FF', 2.4);

      // Spatial phase disruption ripple (Pitfall #1 snapshot guard)
      for (const e of [...this.enemies]) {
        if (e.dead || !this.enemies.includes(e)) continue;
        const dist = Math.hypot(e.x - this.playerX, e.z - this.playerZ);
        if (dist <= pulseRadius + e.bodyRadius) {
          this.damageEnemy(e, pulseDmg, 'shock', true, 1.5, false, true, undefined, false, false, {
            killSource: 'skill',
          });
        }
      }
      this.emitHud();
      return true;
    }

    if (def.actionSkillId === 'kairos-aegis') {
      this.sound.playAegisDeploy();
      this.shakeMag = Math.max(this.shakeMag, 1.38);
      if (!this.ffylActive && !this.mods.shieldLockedZero) {
        this.shield = this.maxShield;
      }

      const slamRadius = 11.0 * this.mods.novaPowerMult;
      const slamDmg = Math.round(
        (150 + this.wave * 36) * 1.3 * this.mods.damageMult * this.mods.novaPowerMult * styleDmgMult
      );
      this.spawnRing(this.playerX, this.playerY + 0.25, this.playerZ, [1.0, 0.78, 0.1], slamRadius);
      this.spawnRing(this.playerX, this.playerY + 0.45, this.playerZ, [0.0, 0.86, 1.0], slamRadius * 0.72);
      this.spawnRing(this.playerX, this.playerY + 0.65, this.playerZ, [1.0, 0.55, 0.1], slamRadius * 0.44);
      this.spawnBurst(this.playerX, this.playerY + 0.9, this.playerZ, [1.0, 0.78, 0.1], 48);
      this.showBanner('◆ 凯罗斯壁垒 AEGIS — 震荡砸地 & 增伤六边形盾墙展开!', '#FFB900', 2.5);

      // Deploy 3D Hexagonal Energy Barrier 3.2m in front of player facing player yaw
      const fwd = cameraForward(this.yaw, 0);
      const b = this.getBounds();
      const bx = clamp(this.playerX + fwd[0] * 3.2, b.minX + 1.5, b.maxX - 1.5);
      const bz = clamp(this.playerZ + fwd[2] * 3.2, b.minZ + 1.5, b.maxZ - 1.5);
      const by = sampleDropFloorHeight(bx, bz);
      this.activeBarrier = {
        x: bx,
        y: by,
        z: bz,
        yaw: this.yaw,
        halfWidth: 2.4,
        height: 2.8,
        life: def.actionSkillDuration,
        maxLife: def.actionSkillDuration,
        flash: 1.0,
      };

      // Pitfall #1 snapshot guard: heavy shockwave slam + slight pull/stagger
      for (const e of [...this.enemies]) {
        if (e.dead || !this.enemies.includes(e)) continue;
        const dx = e.x - this.playerX;
        const dz = e.z - this.playerZ;
        const dist = Math.hypot(dx, dz);
        if (dist <= slamRadius + e.bodyRadius) {
          const res = this.damageEnemy(e, slamDmg, 'shock', true, 1.65, false, true, undefined, false, false, {
            killSource: 'skill',
          });
          if (!res.killed && !e.dead && dist > 2.2) {
            e.fireCooldown = Math.max(e.fireCooldown, 1.15);
            const pullDist = e.kind === 'boss' ? 0.5 : Math.min(2.0, dist - 2.0);
            const resolved = resolveHorizontalCollision(
              e.x - (dx / dist) * pullDist,
              e.y,
              e.z - (dz / dist) * pullDist,
              e.bodyRadius,
              e.bodyHeight,
              this.crates
            );
            e.x = resolved.x;
            e.z = resolved.z;
            if (!ENEMY_SPECS[e.kind].isAerial) {
              e.y = sampleSupportHeight(e.x, e.z, e.y, e.bodyRadius);
            }
          }
        }
      }
      this.emitHud();
      return true;
    }

    // RIFT: rift-blade-storm
    if (!this.isKnifeActive()) {
      this.lastGunSlot = this.activeSlot;
    }
    this.activeSlot = KNIFE_SLOT;
    this.pendingSlot = null;
    this.swapTimer = 0;
    this.weaponTwitchTimer = 0;
    this.weaponDrawTimer = 0;
    this.startKnifeDrawFlourish(this.knifeSkin, false);
    this.reloading = false;
    this.reloadTimer = 0;
    this.activeReload.active = false;
    this.adsHeld = false;
    this.tacticalStanceHeld = false;
    this.tacticalStanceToggled = false;
    this.dashCooldown = 0;
    this.cancelInspect();

    this.sound.playRiftBladeStorm();
    this.shakeMag = Math.max(this.shakeMag, 0.85);
    const slashRadius = 6.2 * this.mods.novaPowerMult;
    const unsheatheDmg = Math.round(
      (78 + this.wave * 18) * 1.3 * this.mods.damageMult * this.mods.novaPowerMult * styleDmgMult
    );
    this.spawnRing(this.playerX, this.playerY + 0.45, this.playerZ, [1.0, 0.22, 0.42], slashRadius);
    this.spawnBurst(this.playerX, this.playerY + 1.0, this.playerZ, [1.0, 0.22, 0.42], 32);
    this.showBanner('◆ 裂隙剑刃风暴 — 拔刀超频 · 零冷却滑铲 & 14m 月牙剑气!', '#FF4D4D', 2.5);

    for (const e of [...this.enemies]) {
      if (e.dead || !this.enemies.includes(e)) continue;
      const dist = Math.hypot(e.x - this.playerX, e.z - this.playerZ);
      if (dist <= slashRadius + e.bodyRadius) {
        this.damageEnemy(e, unsheatheDmg, 'kinetic', true, 1.6, false, true, undefined, false, false, {
          isMeleeOrRailCrit: true,
          killSource: 'melee',
        });
      }
    }
    this.emitHud();
    return true;
  }

  private getHeldMoveDirXZ(): { x: number; z: number; len: number } {
    const fwd = cameraForward(this.yaw, 0);
    const right = cameraRight(this.yaw);
    const kb = this.controlPrefs.keybinds;
    const sec = this.controlPrefs.secondaryKeybinds;
    let mx = 0;
    let mz = 0;
    if (isActionHeld(this.keys, 'moveForward', kb, sec) || isArrowFallbackHeld(this.keys, 'ArrowUp', kb, sec)) {
      mx += fwd[0];
      mz += fwd[2];
    }
    if (isActionHeld(this.keys, 'moveBack', kb, sec) || isArrowFallbackHeld(this.keys, 'ArrowDown', kb, sec)) {
      mx -= fwd[0];
      mz -= fwd[2];
    }
    if (isActionHeld(this.keys, 'moveRight', kb, sec) || isArrowFallbackHeld(this.keys, 'ArrowRight', kb, sec)) {
      mx += right[0];
      mz += right[2];
    }
    if (isActionHeld(this.keys, 'moveLeft', kb, sec) || isArrowFallbackHeld(this.keys, 'ArrowLeft', kb, sec)) {
      mx -= right[0];
      mz -= right[2];
    }
    if (Math.abs(this.touchMoveX) > 0.001 || Math.abs(this.touchMoveY) > 0.001) {
      mx += fwd[0] * this.touchMoveY + right[0] * this.touchMoveX;
      mz += fwd[2] * this.touchMoveY + right[2] * this.touchMoveX;
    }
    const len = Math.hypot(mx, mz);
    if (len > 0.01) {
      return { x: mx / len, z: mz / len, len };
    }
    return { x: fwd[0], z: fwd[2], len: 0 };
  }

  private recordDragonStepCancel(kind: 'prone' | 'sprint'): void {
    const gap = this.elapsed - this.lastDragonCancelTime;
    if (this.lastDragonCancelKind !== null && kind !== this.lastDragonCancelKind && gap <= 0.58) {
      this.dragonStepStreak = Math.min(5, this.dragonStepStreak + 1);
      this.dragonStepDecayTimer = 0.85;
    } else if (this.dragonStepStreak > 0 && gap <= 0.58) {
      this.dragonStepDecayTimer = Math.max(this.dragonStepDecayTimer, 0.65);
    }
    this.dragonShoulderSign = -this.dragonShoulderSign;
    this.lastDragonCancelKind = kind;
    this.lastDragonCancelTime = this.elapsed;
  }

  private static readonly AUTO_DRAGON_PRONE_PHRASE = [0.191, 0.201, 0.211, 0.221, 0.193, 0.199] as const;
  private static readonly AUTO_DRAGON_SPRINT_PHRASE = [0.181, 0.236, 0.223, 0.248, 0.207, 0.241] as const;

  private nextAutoDragonStepInterval(toProne: boolean): number {
    const phrase = toProne
      ? FpsGameEngine.AUTO_DRAGON_PRONE_PHRASE
      : FpsGameEngine.AUTO_DRAGON_SPRINT_PHRASE;
    const base = phrase[this.autoDragonPhraseIdx % phrase.length];
    if (!toProne) {
      this.autoDragonPhraseIdx = (this.autoDragonPhraseIdx + (Math.random() < 0.25 ? 2 : 1)) % phrase.length;
    }
    const tri = Math.random() + Math.random() - 1;
    const jitter = tri * (toProne ? 0.018 : 0.024);
    return toProne ? clamp(base + jitter, 0.175, 0.238) : clamp(base + jitter, 0.175, 0.27);
  }

  private getJiahaoManualDragonGlideSpeed(assumeSprint: boolean): number {
    const kb = this.controlPrefs.keybinds;
    const sec = this.controlPrefs.secondaryKeybinds;
    const aimingNow = this.adsHeld || this.adsAlpha > 0.25 || this.tacticalStanceAlpha > 0.25;
    const sprintHeld =
      isActionHeld(this.keys, 'sprint', kb, sec) || this.touchSprint || this.touchMoveY > 0.78;
    const sprintActive =
      !aimingNow &&
      !this.ffylActive &&
      (assumeSprint || (this.controlPrefs.sprintToggle ? this.sprintToggleActive : sprintHeld));
    const knifeMult = this.isKnifeActive() ? 1.14 : 1.0;
    const sprintMult = sprintActive ? 1.35 : 1.0;
    const kineticMult = this.jiahaoKineticBoostTimer > 0 ? 1.28 + this.mods.jhKineticSpeedBonus : 1.0;
    const cryoMult = this.playerCryoSlowTimer > 0 ? 0.68 : 1.0;
    const dragonStepBonus = this.mods.jhDragonEvade ? 0.03 : 0.015;
    return (
      this.moveSpeed *
      knifeMult *
      sprintMult *
      kineticMult *
      (1 + this.dragonStepStreak * dragonStepBonus) *
      lerp(1.0, 0.76, this.adsAlpha) *
      lerp(1.0, 0.9, this.tacticalStanceAlpha) *
      cryoMult
    );
  }

  /** V12.2.2 Hunter Jiahao: [Z] (or auto-walk) Prone push-up dip (BV1mKbk6gENe: steady horizon, smooth glide, open left-hand floor plant) */
  public triggerJiahaoPronePress(fromAuto = false): boolean {
    if (this.hunterId !== 'jiahao' || this.phase !== 'playing' || this.ffylActive) return false;
    if (!fromAuto) this.cancelJiahaoEmote();
    this.isProne = true;
    this.autoDragonProneActive = fromAuto;
    if (!fromAuto) {
      this.autoDragonStepTimer = this.nextAutoDragonStepInterval(true);
    }
    this.jiahaoProneHoldTimer = 0;
    this.isSprinting = false;
    this.isCrouching = false;
    this.isSliding = false;
    this.crouchToggleActive = false;
    this.recordDragonStepCancel('prone');
    const mv = this.getHeldMoveDirXZ();
    if (mv.len > 0.05) {
      this.dragonLungeTimer = 0.3;
      if (!fromAuto) {
        const curSpd = Math.hypot(this.playerVx, this.playerVz);
        const glideSpd = Math.max(curSpd, this.getJiahaoManualDragonGlideSpeed(false));
        this.playerVx = mv.x * glideSpd;
        this.playerVz = mv.z * glideSpd;
      }
    }
    const punch = 1 - this.adsAlpha;
    this.dragonDiveDipTimer = 0;
    // V12.2.4 Microscopic camera beat on rapid Dragon-Step — visual emphasis stays on natural left-hand floor plant!
    this.camPunchPitchVel -= 0.025 * punch;
    this.camPunchPitch = clamp(this.camPunchPitch - 0.0015 * punch, -0.04, 0.06);
    this.emitHud();
    return true;
  }

  /** V12.2.2 Hunter Jiahao: Manual [Shift] (or [C]) Sprint cancel out of prone (BV1mKbk6gENe push-up rhythm) */
  public triggerJiahaoSprintCancelProne(fromAuto = false): boolean {
    if (this.hunterId !== 'jiahao' || this.phase !== 'playing' || this.ffylActive || !this.isProne) {
      return false;
    }
    this.isProne = false;
    this.autoDragonProneActive = false;
    this.jiahaoProneHoldTimer = 0;
    if (!fromAuto) {
      this.isSprinting = true;
    }
    this.isCrouching = false;
    this.recordDragonStepCancel('sprint');
    const mv = this.getHeldMoveDirXZ();
    if (mv.len > 0.05) {
      this.dragonLungeTimer = 0.3;
      if (!fromAuto) {
        const curSpd = Math.hypot(this.playerVx, this.playerVz);
        const glideSpd = Math.max(curSpd, this.getJiahaoManualDragonGlideSpeed(true));
        this.playerVx = mv.x * glideSpd;
        this.playerVz = mv.z * glideSpd;
      }
    }
    const punch = 1 - this.adsAlpha;
    this.dragonDiveDipTimer = 0;
    this.camPunchPitchVel += 0.025 * punch;
    this.camPunchPitch = clamp(this.camPunchPitch + 0.0015 * punch, -0.04, 0.06);
    this.emitHud();
    return true;
  }

  /** V13.4 Hunter Jiahao: AWM right-rail high-frequency tactical strobe (1.2s ~14Hz, 6.0s CD, kill-reset) */
  public triggerJiahaoStrobe(): boolean {
    if (this.hunterId !== 'jiahao' || this.phase !== 'playing' || this.ffylActive) {
      return false;
    }
    if (this.isKnifeActive() || !this.getActiveWeapon()) {
      if (this.jiahaoStrobeWarnCd <= 0) {
        this.jiahaoStrobeWarnCd = 1.0;
        this.showBanner('⚡ 枪械爆闪仅持枪可用，切回 AWM 后激活', '#7DF4FF', 1.4);
      }
      return false;
    }
    if (this.jiahaoStrobeCooldown > 0 || this.jiahaoStrobeTimer > 0) {
      return false;
    }
    this.cancelJiahaoEmote();
    this.jiahaoStrobeTimer = this.jiahaoStrobeDuration;
    this.jiahaoStrobeCooldown = this.jiahaoStrobeMaxCooldown;
    this.jiahaoStrobePulse = 1.0;
    this.jiahaoStrobeHitIds.clear();
    this.sound.playJiahaoStrobePulse();
    this.pulseBulletTime(0.24);
    this.scanJiahaoStrobeCone();
    this.emitHud(true);
    return true;
  }

  private stepJiahaoStrobe(dt: number): void {
    if (this.jiahaoStrobeWarnCd > 0) {
      this.jiahaoStrobeWarnCd = Math.max(0, this.jiahaoStrobeWarnCd - dt);
    }
    if (this.jiahaoStrobeCooldown > 0) {
      this.jiahaoStrobeCooldown = Math.max(0, this.jiahaoStrobeCooldown - dt);
    }
    if (this.jiahaoStrobeTimer > 0) {
      if (
        this.hunterId !== 'jiahao' ||
        this.ffylActive ||
        this.isKnifeActive() ||
        !this.getActiveWeapon() ||
        this.jiahaoEmoteKind !== 'none'
      ) {
        this.jiahaoStrobeTimer = 0;
        this.jiahaoStrobePulse = 0;
        this.jiahaoStrobeHitIds.clear();
        this.emitHud();
        return;
      }
      this.jiahaoStrobeTimer = Math.max(0, this.jiahaoStrobeTimer - dt);
      const elapsedInStrobe = this.jiahaoStrobeDuration - this.jiahaoStrobeTimer;
      const fadeOut = clamp(this.jiahaoStrobeTimer / 0.16, 0, 1);
      if (this.controlPrefs.strobeEyeCareMode ?? true) {
        // Eye-care mode: smooth continuous warm glow with gentle 3Hz breath (zero 14Hz hard flicker / dark-frame jump)
        const breath = 0.5 + 0.5 * Math.sin(elapsedInStrobe * 3 * Math.PI * 2);
        this.jiahaoStrobePulse = this.jiahaoStrobeTimer > 0 ? (0.78 + 0.16 * breath) * fadeOut : 0;
      } else {
        const rawWave = 0.5 + 0.5 * Math.sin(elapsedInStrobe * 14 * Math.PI * 2 + Math.PI * 0.5);
        this.jiahaoStrobePulse =
          this.jiahaoStrobeTimer > 0
            ? (rawWave > 0.3 ? 0.34 + 0.66 * rawWave : 0.08) * fadeOut
            : 0;
      }
      this.scanJiahaoStrobeCone();
      if (this.jiahaoStrobeTimer === 0) {
        this.jiahaoStrobePulse = 0;
        this.jiahaoStrobeHitIds.clear();
        this.emitHud();
      }
    } else {
      this.jiahaoStrobePulse = 0;
    }
  }

  private scanJiahaoStrobeCone(): void {
    const eye = this.getEyePos();
    const fwd = cameraForward(this.yaw, this.pitch);
    const maxRange = 24.0;
    const minCos = 0.88; // ~28 deg half-angle cone
    const wallProbe = raycastCombatShot(eye, fwd, maxRange, [], this.crates, []);
    let beamDist = wallProbe.wallDist;
    if (wallProbe.crateHit && wallProbe.crateHit.dist < beamDist) {
      beamDist = wallProbe.crateHit.dist;
    }
    this.jiahaoStrobeEmitterDist = clamp(beamDist, 0.8, maxRange);

    for (const e of this.enemies) {
      if (e.dead || this.jiahaoStrobeHitIds.has(e.id)) continue;
      const ty = e.y + e.headOffsetY;
      const dx = e.x - eye[0];
      const dy = ty - eye[1];
      const dz = e.z - eye[2];
      const dist = Math.hypot(dx, dy, dz);
      if (dist < 0.05 || dist > maxRange) continue;
      const dot = (dx * fwd[0] + dy * fwd[1] + dz * fwd[2]) / dist;
      if (dot < minCos) continue;
      const targetPos: Vec3 = [e.x, ty, e.z];
      if (!hasLineOfSight(eye, targetPos)) continue;

      const isHeavyOrBoss = Boolean(
        e.eliteAffix ||
          e.kind === 'boss' ||
          e.kind === 'archon' ||
          e.kind === 'tesseract' ||
          e.kind === 'reaper'
      );
      if ((e.kind === 'boss' || e.kind === 'archon') && e.shieldInvuln) continue;
      if (isHeavyOrBoss && (e.blindImmuneTimer ?? 0) > 0) continue;

      this.jiahaoStrobeHitIds.add(e.id);
      const blindDur = isHeavyOrBoss ? 1.0 : 2.2;
      e.blindTimer = Math.max(e.blindTimer ?? 0, blindDur);
      if (isHeavyOrBoss) {
        e.blindImmuneTimer = 3.0;
      }
      if (e.state === 'telegraph') {
        e.state = 'chase';
        e.telegraphTimer = 0;
        e.sniperAimPos = undefined;
      }
      e.fireCooldown = Math.max(e.fireCooldown, blindDur);
      e.hitFlash = Math.max(e.hitFlash, 0.24);
      this.spawnBurst(e.x, ty, e.z, [0.76, 0.96, 1.0], 10);
      this.pushText(
        e.x,
        ty + 0.72,
        e.z,
        isHeavyOrBoss ? '☀ 致盲 1.0s' : '☀ 致盲!',
        '#8CF6FF',
        16,
        true,
        false,
        undefined,
        'status'
      );
    }
  }

  /** V12.2 Hunter Jiahao: [V] (default) Instant Jet Boost (6.0s CD, refreshed to 0 on every kill + Heavy-radio voice #1) */
  public triggerJiahaoJet(dirX?: number, dirZ?: number): boolean {
    if (this.hunterId !== 'jiahao' || this.phase !== 'playing' || this.ffylActive || this.novaCooldown > 0) {
      return false;
    }
    this.cancelJiahaoEmote();
    let jx: number;
    let jz: number;
    if (dirX !== undefined && dirZ !== undefined && Math.hypot(dirX, dirZ) > 0.01) {
      const len = Math.hypot(dirX, dirZ);
      jx = dirX / len;
      jz = dirZ / len;
    } else {
      const mv = this.getHeldMoveDirXZ();
      jx = mv.x;
      jz = mv.z;
    }

    const jetCd = this.getEffectiveActionSkillCooldown();
    this.novaMaxCooldown = jetCd;
    this.novaCooldown = jetCd;
    this.dashMaxCooldown = jetCd;
    this.dashCooldown = jetCd;
    this.jiahaoJetBoostTimer = this.jiahaoJetBoostDuration;
    this.jiahaoJetStallTimer = 0;
    this.jiahaoJetLockTimer = this.jiahaoJetLockDuration;
    this.jiahaoJetBufferedFireTimer = 0;
    this.jiahaoJetStallHissPlayed = false;
    this.jiahaoJetArmedForLanding = true;
    this.jiahaoAirPeakY = Math.max(this.jiahaoAirPeakY, this.playerY);
    this.isProne = false;
    this.autoDragonProneActive = false;
    this.autoDragonStepTimer = 0;
    this.jiahaoProneHoldTimer = 0;
    this.isCrouching = false;
    this.isSliding = false;
    this.crouchToggleActive = false;
    this.touchCrouchHeld = false;

    // V12.2.5 Weilong 3-stage jet: 0.22s flat burst -> 0.24s continuous air-brake & soft apex float (~0.62s land) -> 3.0s Kinetic Assist boost
    this.playerVx = jx * 24.0;
    this.playerVz = jz * 24.0;
    this.playerVy = Math.min(9.0, Math.max(0, this.playerVy) + 4.0);
    this.grounded = false;
    this.coyoteTimer = 0;
    this.slideJumpBoostTimer = Math.max(this.slideJumpBoostTimer, 0.75);
    this.slideSpeedLines = 1.0;
    this.fovKickVel += 32;
    this.fovKick = clamp(this.fovKick + 1.15, -3.2, 4.2);
    const jetRight = cameraRight(this.yaw);
    const lateralJetDot = jx * jetRight[0] + jz * jetRight[2];
    this.camPunchRollVel += -lateralJetDot * 0.22;
    this.shakeMag = Math.max(this.shakeMag, 0.26);
    this.pulseBulletTime(0.28);

    this.spawnRing(this.playerX, this.playerY + 0.35, this.playerZ, [0.13, 0.9, 0.54], 3.4);
    this.spawnBurst(this.playerX - jx * 0.45, this.playerY + 0.65, this.playerZ - jz * 0.45, [0.13, 0.9, 0.54], 20);
    if (this.mods.jhJetShrapnel) {
      const blastRad = 5.5;
      const blastDmg = Math.round((130 + this.wave * 26) * this.mods.damageMult * this.getStyleDamageMult());
      const bx = this.playerX;
      const by = this.playerY + 0.65;
      const bz = this.playerZ;
      this.spawnRing(bx, this.playerY + 0.25, bz, [0.13, 0.94, 0.58], blastRad);
      this.pushText(bx, by + 1.15, bz, '🔥 尾焰破甲!', '#22E58A', 20, true, false, undefined, 'callout');
      for (let i = this.enemyProjectiles.length - 1; i >= 0; i--) {
        const pr = this.enemyProjectiles[i];
        if (Math.hypot(pr.x - bx, pr.y - by, pr.z - bz) <= blastRad + pr.radius) {
          this.vampiricProjectileOwner.delete(pr.id);
          this.enemyProjectiles.splice(i, 1);
        }
      }
      for (const ms of [...this.homingMissiles]) {
        if (Math.hypot(ms.x - bx, ms.y - by, ms.z - bz) <= blastRad + ms.radius) {
          this.interceptHomingMissile(ms);
        }
      }
      for (const e of [...this.enemies]) {
        if (e.dead || !this.enemies.includes(e)) continue;
        if (Math.hypot(e.x - bx, e.y + e.bodyHeight * 0.5 - by, e.z - bz) <= blastRad + e.bodyRadius) {
          this.damageEnemy(e, blastDmg, 'incendiary', true, 1.4, false, true, undefined, false, false, {
            killSource: 'skill',
            isExplosive: true,
          });
        }
      }
    }
    this.sound.playJetBoost();
    this.sound.playJiahaoVoice('jet');
    this.setJiahaoCallout('我来同你玩', 2.4);
    this.emitHud();
    return true;
  }

  private spawnAwmShellParticles(): void {
    const eye = this.getEyePos();
    const fwd = cameraForward(this.yaw, this.pitch);
    const right = cameraRight(this.yaw);
    const up = cameraUp(this.yaw, this.pitch);
    const ox = eye[0] + right[0] * 0.24 + fwd[0] * 0.32 - up[0] * 0.12;
    const oy = eye[1] + right[1] * 0.24 + fwd[1] * 0.32 - up[1] * 0.12;
    const oz = eye[2] + right[2] * 0.24 + fwd[2] * 0.32 - up[2] * 0.12;
    for (let i = 0; i < 4; i++) {
      this.particles.push({
        x: ox,
        y: oy,
        z: oz,
        vx: this.playerVx * 0.3 + right[0] * (2.6 + Math.random() * 1.1) - fwd[0] * (0.4 + Math.random() * 0.4),
        vy: 1.9 + Math.random() * 0.9,
        vz: this.playerVz * 0.3 + right[2] * (2.6 + Math.random() * 1.1) - fwd[2] * (0.4 + Math.random() * 0.4),
        rgb: [1.0, 0.8, 0.25],
        size: i === 0 ? 0.085 : 0.055,
        life: 0.55 + Math.random() * 0.2,
        maxLife: 0.75,
        gravity: -15.0,
      });
    }
  }

  private stepAwmBolt(dt: number): void {
    if (this.awmBoltDelayTimer > 0) {
      this.awmBoltDelayTimer = Math.max(0, this.awmBoltDelayTimer - dt);
      if (this.awmBoltDelayTimer === 0 && this.awmBoltTimer > 0 && !this.awmBoltSoundPlayed) {
        this.awmBoltSoundPlayed = true;
        this.sound.playAwmBoltRack(this.awmBoltCurDuration);
      }
      return;
    }
    if (this.awmBoltTimer > 0) {
      if (!this.awmBoltSoundPlayed) {
        this.awmBoltSoundPlayed = true;
        this.sound.playAwmBoltRack(this.awmBoltCurDuration);
      }
      this.awmBoltTimer = Math.max(0, this.awmBoltTimer - dt);
      const prog = 1 - this.awmBoltTimer / Math.max(0.01, this.awmBoltCurDuration);
      if (!this.awmBoltShellEjected && prog >= 0.34) {
        this.awmBoltShellEjected = true;
        this.spawnAwmShellParticles();
      }
    }
  }

  private static getJiahaoFootC4StagePriority(stage: JiahaoMissC4Stage | undefined): number {
    switch (stage) {
      case 'fatal':
        return 4;
      case 'ffyl':
        return 3;
      case 'heavy':
        return 2;
      case 'ground':
        return 1;
      default:
        return 4;
    }
  }

  private syncJiahaoFootC4Summary(): void {
    let best: ActiveGrenade3D | null = null;
    let bestPri = -1;
    for (const g of this.activeGrenades) {
      if (!g.isFootSelfC4 || g.life <= 0) continue;
      const pri = FpsGameEngine.getJiahaoFootC4StagePriority(g.footC4Stage);
      if (!best || pri > bestPri || (pri === bestPri && g.life < best.life)) {
        best = g;
        bestPri = pri;
      }
    }
    if (best) {
      this.jiahaoFootC4Timer = best.life;
      this.jiahaoFootC4MaxTimer = best.footC4Fuse ?? 0.6;
      this.jiahaoFootC4Stage = best.footC4Stage ?? 'fatal';
    } else {
      this.jiahaoFootC4Timer = 0;
      this.jiahaoFootC4MaxTimer = 0.6;
      this.jiahaoFootC4Stage = null;
    }
  }

  private armJiahaoGluedFootC4(
    stage: 'heavy' | 'ffyl' | 'fatal',
    fuse: number,
    rgb: Vec3,
    calloutText: string,
    bannerText: string,
    bannerColor: string
  ): void {
    const existing = this.activeGrenades.find((g) => g.isFootSelfC4 && g.footC4Glued !== false);
    if (existing) {
      const curPri = FpsGameEngine.getJiahaoFootC4StagePriority(existing.footC4Stage);
      const nextPri = FpsGameEngine.getJiahaoFootC4StagePriority(stage);
      if (nextPri > curPri) {
        existing.footC4Stage = stage;
        existing.footC4Fuse = fuse;
        existing.life = Math.min(existing.life, fuse);
        existing.rgb = rgb;
        this.setJiahaoCallout(calloutText, 1.2);
        this.showBanner(bannerText, bannerColor, 1.1);
      }
      this.syncJiahaoFootC4Summary();
      this.sound.playC4Beep(true);
      this.emitHud();
      return;
    }

    this.activeGrenades.push({
      id: this.nextEntityId++,
      mod: this.grenadeMod,
      x: this.playerX,
      y: this.playerY + 0.08,
      z: this.playerZ,
      vx: 0,
      vy: 0,
      vz: 0,
      life: fuse,
      bouncesLeft: 0,
      isStickyC4: true,
      stuck: true,
      isFootSelfC4: true,
      footC4Glued: true,
      footC4Stage: stage,
      footC4Fuse: fuse,
      footC4BlastRadius: 5.5,
      footC4BeepAccum: 0,
      stuckEnemyId: null,
      rgb,
    });
    this.syncJiahaoFootC4Summary();
    this.sound.playC4Stick(true, 1.4);
    this.setJiahaoCallout(calloutText, 1.2);
    this.showBanner(bannerText, bannerColor, 1.1);
    this.emitHud();
  }

  private dropJiahaoGroundMissC4(
    calloutText: string,
    bannerText: string
  ): void {
    const fuse = 0.85;
    const dodgeRad = 3.4;
    const floorY = sampleSupportHeight(this.playerX, this.playerZ, this.playerY + 0.5, PLAYER_RADIUS, this.arenaId);
    const dropY =
      Number.isFinite(floorY) && floorY > -30 && this.playerY - floorY <= 8.0
        ? floorY + 0.08
        : this.playerY + 0.08;
    this.activeGrenades.push({
      id: this.nextEntityId++,
      mod: this.grenadeMod,
      x: this.playerX,
      y: dropY,
      z: this.playerZ,
      vx: 0,
      vy: 0,
      vz: 0,
      life: fuse,
      bouncesLeft: 0,
      isStickyC4: true,
      stuck: true,
      isFootSelfC4: true,
      footC4Glued: false,
      footC4Stage: 'ground',
      footC4Fuse: fuse,
      footC4BlastRadius: dodgeRad,
      footC4BeepAccum: 0,
      stuckEnemyId: null,
      rgb: [1.0, 0.68, 0.14],
    });
    this.syncJiahaoFootC4Summary();
    this.sound.playC4Stick(false, 1.6);
    this.setJiahaoCallout(calloutText, 1.15);
    this.showBanner(bannerText, '#FFB900', 1.1);
    this.emitHud();
  }

  private triggerJiahaoMissC4(): void {
    const mode = this.jiahaoMissPenaltyMode;
    if (mode === 'off') return;

    if (mode === 'classic') {
      this.armJiahaoGluedFootC4(
        'fatal',
        0.6,
        [1.0, 0.14, 0.14],
        '⚠ 空枪！脚底贴 C4！',
        '⚠ 空枪惩罚！0.6s 脚底 C4 锁定 · 不可逃生！',
        '#FF2E2E'
      );
      return;
    }

    if (mode === 'light') {
      this.dropJiahaoGroundMissC4(
        '⚠ 空枪落雷！快躲开！',
        '⚠ 轻罚空枪！原地 0.85s 可躲 C4 · 喷气/走位可逃（75 伤）'
      );
      return;
    }

    // mode === 'escalating': 1st ground dodgeable -> 2nd glued heavy (140) -> 3rd glued FFYL -> FFYL miss fatal
    if (this.ffylActive) {
      this.armJiahaoGluedFootC4(
        'fatal',
        0.6,
        [1.0, 0.12, 0.12],
        '⚠ 倒地空枪！自裁 C4！',
        '⚠ 殊死一搏空枪！0.6s 脚底自裁 C4 · 不可逃生！',
        '#FF2E2E'
      );
      return;
    }

    this.jiahaoMissStreak = Math.min(3, this.jiahaoMissStreak + 1);
    if (this.jiahaoMissStreak === 1) {
      this.dropJiahaoGroundMissC4(
        '⚠ 空枪 1/3 · 原地落 C4！',
        '⚠ 空枪 1/3！原地 0.85s 可躲 C4 · 喷气/走位可逃（命中清零）'
      );
      return;
    }

    if (this.jiahaoMissStreak === 2) {
      this.armJiahaoGluedFootC4(
        'heavy',
        0.75,
        [1.0, 0.36, 0.14],
        '⚠ 2 连空！贴脚重伤 C4！',
        '⚠ 2 连空！0.75s 贴脚重伤 C4 · 必炸 140 伤（下空进 FFYL）',
        '#FF6A2B'
      );
      return;
    }

    this.armJiahaoGluedFootC4(
      'ffyl',
      0.6,
      [1.0, 0.14, 0.14],
      '⚠ 3 连空！致命脚底 C4！',
      this.gameMode === 'speedrun'
        ? '⚠ 3 连空！0.6s 脚底 C4 引爆 · 即将退回检查点！'
        : '⚠ 3 连空！0.6s 致命脚底 C4 · 引爆打进殊死一搏（狙杀可翻盘）！',
      '#FF2E2E'
    );
  }

  private syncJiahaoFootC4Pos(): void {
    for (const g of this.activeGrenades) {
      if (g.isFootSelfC4 && g.footC4Glued !== false) {
        g.x = this.playerX;
        g.y = this.playerY + 0.08;
        g.z = this.playerZ;
      }
    }
  }

  private applyJiahaoMissC4EnemySplash(px: number, py: number, pz: number, guardDetonation: boolean): void {
    if (this.gameMode === 'speedrun') return;
    const runSplash = () => {
      const t6Boost = this.hunterId === 'jiahao' && this.jiahaoAwmTier >= 6;
      const blastRad = t6Boost ? 6.5 : 5.5;
      const gamblerMult = this.hunterId === 'jiahao' && this.mods.jhGamblerNerve ? 1.6 : 1.0;
      const blastDmg = Math.round(
        (165 + this.wave * 30) * compressMultiplier(this.mods.damageMult, 1.45, 2.25) * (t6Boost ? 1.5 : 1.0) * gamblerMult
      );
      for (const e of [...this.enemies]) {
        if (e.dead || !this.enemies.includes(e)) continue;
        const dist = Math.hypot(e.x - px, e.y + e.bodyHeight * 0.5 - py, e.z - pz);
        if (dist <= blastRad + e.bodyRadius) {
          this.damageEnemy(e, blastDmg, 'incendiary', false, 1.4, false, true, undefined, false, false, {
            killSource: 'grenade',
            isExplosive: true,
          });
        }
      }
    };
    if (guardDetonation) {
      this.inFootSelfC4Detonation = true;
      try {
        runSplash();
      } finally {
        this.inFootSelfC4Detonation = false;
      }
    } else {
      runSplash();
    }
  }

  private detonateJiahaoMissC4(g: ActiveGrenade3D): boolean {
    const glued = g.footC4Glued !== false;
    const stage: JiahaoMissC4Stage = g.footC4Stage ?? 'fatal';
    const px = glued ? this.playerX : g.x;
    const py = glued ? this.playerY + 0.1 : g.y + 0.02;
    const pz = glued ? this.playerZ : g.z;

    this.sound.playC4Detonate();
    if (stage === 'ground') {
      const dodgeRad = g.footC4BlastRadius ?? 3.4;
      this.shakeMag = Math.max(this.shakeMag, 0.85);
      this.spawnRing(px, py + 0.18, pz, [1.0, 0.68, 0.14], dodgeRad);
      this.spawnRing(px, py + 0.3, pz, [1.0, 0.36, 0.14], 2.1);
      this.spawnBurst(px, py + 0.35, pz, [1.0, 0.56, 0.16], 28);
      this.emitComicSfx(px, py + 1.8, pz, '砰!', '#FFB900');

      this.applyJiahaoMissC4EnemySplash(px, py, pz, false);
      if (this.phase !== 'playing') return true;

      const horizD = Math.hypot(this.playerX - px, this.playerZ - pz);
      const vertD = Math.abs(this.playerY - (py - 0.1));
      if (horizD <= dodgeRad && vertD <= 2.6) {
        this.pushText(px, py + 1.35, pz, '空枪 C4 -75!', '#FFB900', 21, true, false, undefined, 'callout');
        this.invulnTimer = 0;
        this.damagePlayer(75, px, pz);
      } else {
        this.pushText(
          this.playerX,
          this.playerY + 1.5,
          this.playerZ,
          '闪避 C4!',
          '#22E58A',
          19,
          true,
          false,
          undefined,
          'callout'
        );
      }
      return this.phase !== 'playing';
    }

    if (stage === 'heavy') {
      this.shakeMag = Math.max(this.shakeMag, 1.2);
      this.spawnRing(px, py + 0.2, pz, [1.0, 0.34, 0.14], 4.8);
      this.spawnRing(px, py + 0.35, pz, [1.0, 0.72, 0.16], 2.8);
      this.spawnBurst(px, py + 0.4, pz, [1.0, 0.32, 0.14], 36);
      this.pushText(px, py + 1.45, pz, '贴脚重伤 -140!', '#FF6A2B', 23, true, false, undefined, 'callout');
      this.emitComicSfx(px, py + 2.0, pz, '轰!', '#FF7A2F');

      this.applyJiahaoMissC4EnemySplash(px, py, pz, false);
      if (this.phase !== 'playing') return true;

      this.invulnTimer = 0;
      this.damagePlayer(140, px, pz);
      return this.phase !== 'playing';
    }

    if (stage === 'ffyl') {
      this.shakeMag = Math.max(this.shakeMag, 1.4);
      this.spawnRing(px, py + 0.2, pz, [1.0, 0.16, 0.14], 5.5);
      this.spawnRing(px, py + 0.35, pz, [1.0, 0.72, 0.16], 3.4);
      this.spawnBurst(px, py + 0.4, pz, [1.0, 0.22, 0.14], 42);
      this.pushText(px, py + 1.5, pz, '3连空倒地!', '#FF3B30', 25, true, false, undefined, 'callout');
      this.emitComicSfx(px, py + 2.0, pz, '轰!', '#FF7A2F');

      if (this.gameMode === 'speedrun') {
        this.respawnAtSpeedrunCheckpoint();
        return true;
      }

      this.applyJiahaoMissC4EnemySplash(px, py, pz, false);
      if (this.phase !== 'playing') return true;

      if (this.ffylActive) {
        this.hp = 0;
        this.shield = 0;
        this.ffylActive = false;
        this.ffylTimeLeft = 0;
        this.triggerGameOver('💥 空枪自裁！脚底 C4 引爆！');
        return true;
      }

      this.shield = 0;
      this.hp = 0;
      this.hitFlash = 0.28;
      this.shieldBreakFlash = 0.45;
      this.sound.playLayerBreak('shield');
      this.enterFightForYourLife();
      return false;
    }

    // stage === 'fatal' (classic 1-miss self-kill OR miss during FFYL)
    this.shakeMag = Math.max(this.shakeMag, 1.45);
    this.spawnRing(px, py + 0.2, pz, [1.0, 0.16, 0.14], 5.5);
    this.spawnRing(px, py + 0.35, pz, [1.0, 0.72, 0.16], 3.4);
    this.spawnBurst(px, py + 0.4, pz, [1.0, 0.22, 0.14], 44);
    this.pushText(px, py + 1.5, pz, '空枪自裁!', '#FF3B30', 26, true, false, undefined, 'callout');
    this.emitComicSfx(px, py + 2.0, pz, '轰!', '#FF7A2F');

    if (this.gameMode === 'speedrun') {
      this.respawnAtSpeedrunCheckpoint();
      return true;
    }

    this.applyJiahaoMissC4EnemySplash(px, py, pz, true);

    this.hp = 0;
    this.shield = 0;
    this.ffylActive = false;
    this.ffylTimeLeft = 0;
    this.triggerGameOver('💥 空枪自裁！脚底 C4 引爆！');
    return true;
  }

  private tickJiahaoFootC4(dt: number): boolean {
    let hasAny = false;
    for (const g of this.activeGrenades) {
      if (g.isFootSelfC4) {
        hasAny = true;
        break;
      }
    }
    if (!hasAny) {
      if (this.jiahaoFootC4Timer > 0 || this.jiahaoFootC4Stage !== null) {
        this.syncJiahaoFootC4Summary();
      }
      return false;
    }

    this.syncJiahaoFootC4Pos();
    const detonated: ActiveGrenade3D[] = [];
    for (let i = this.activeGrenades.length - 1; i >= 0; i--) {
      const g = this.activeGrenades[i];
      if (!g.isFootSelfC4) continue;
      g.life = Math.max(0, g.life - dt);
      const footFuse = Math.max(0.12, g.footC4Fuse ?? 0.6);
      const footUrgency = clamp(1 - g.life / footFuse, 0, 1);
      const beepInterval = lerp(
        g.footC4Stage === 'ground' ? 0.24 : 0.17,
        0.085,
        Math.pow(footUrgency, 1.25)
      );
      const nextBeep = (g.footC4BeepAccum ?? 0) + dt;
      if (g.life > 0 && nextBeep >= beepInterval) {
        g.footC4BeepAccum = nextBeep - beepInterval;
        this.sound.playC4Beep(footUrgency);
      } else {
        g.footC4BeepAccum = nextBeep;
      }
      if (g.life <= 0) {
        this.activeGrenades.splice(i, 1);
        detonated.push(g);
      }
    }
    this.syncJiahaoFootC4Pos();
    this.syncJiahaoFootC4Summary();

    if (detonated.length === 0) return false;
    // Resolve non-fatal detonations before fatal ones if multiple expire on the exact same tick
    detonated.sort(
      (a, b) =>
        FpsGameEngine.getJiahaoFootC4StagePriority(a.footC4Stage) -
        FpsGameEngine.getJiahaoFootC4StagePriority(b.footC4Stage)
    );
    for (const bomb of detonated) {
      if (this.detonateJiahaoMissC4(bomb)) {
        return true;
      }
    }
    return false;
  }

  private triggerGameOver(bannerMsg?: string): void {
    this.ffylActive = false;
    this.ffylTimeLeft = 0;
    this.jiahaoMissStreak = 0;
    this.jiahaoFootC4Timer = 0;
    this.jiahaoFootC4MaxTimer = 0.6;
    this.jiahaoFootC4Stage = null;
    this.victorySummary = null;
    this.campaignPendingAdvance = null;
    this.campaignGateAdvance = null;
    this.campaignTimerFrozen = false;
    this.activeGrenades = this.activeGrenades.filter((g) => !g.isFootSelfC4);
    this.clearCameraFeedback();
    if (bannerMsg) {
      this.showBanner(bannerMsg, '#FF3B30', 3.0);
    }
    this.phase = 'gameover';
    this.keys.clear();
    this.clearTouchInputs();
    this.anarchyStacks = 0;
    // V13 Extraction Delve: Preserve locked Secure Case item into persistent Vault Stash on death!
    if (this.gameMode === 'extraction-delve' && this.secureCaseItem) {
      const saved = pushToVaultStash(this.stashState, [this.secureCaseItem]);
      this.stashState = saved.next;
      saveVaultStash(this.stashState);
      this.secureCaseItem = null;
      this.showBanner('🔐 阵亡丢失临时背包 · 量子安全箱物品已保底存入永久保险库！', '#35F2A1', 3.2);
    }
    if (!this.campaignActive && !this.bossRetrySettlementLocked) {
      if (this.canRetryActiveBoss()) {
        this.bossRetrySettlementLocked = true;
      }
      const mayhem = this.getMayhemDef();
      const runEndShards = Math.max(
        1,
        Math.round((this.wave * 2 + Math.floor(this.kills / 5)) * mayhem.shardMult)
      );
      this.grantVaultShards(runEndShards);
      this.meta.highestWave = Math.max(this.meta.highestWave, this.wave);
      this.evaluateAchievements();
      this.persistMeta();
      this.recordRunToLeaderboard();
    }
    this.releasePointerLock();
    this.emitHud(true);
  }

  public fireActiveWeapon(isHeldAuto = false): void {
    if (this.isKnifeActive()) {
      this.triggerMeleeAttack(false);
      return;
    }
    const w = this.getActiveWeapon();
    if (!w || this.reloading || this.swapTimer > 0) return;
    if (this.hunterId === 'jiahao' && this.jiahaoJetLockTimer > 0) {
      this.jiahaoJetBufferedFireTimer = Math.max(
        this.jiahaoJetBufferedFireTimer,
        this.jiahaoJetLockTimer + 0.1
      );
      return;
    }

    if (w.isAwm) {
      w.magSize = 999;
      w.ammo = 999;
    } else if (w.legendaryId === 'infinity') {
      if (w.ammo < 1) w.ammo = 1;
    } else if (w.ammo <= 0) {
      this.startReload(true);
      return;
    }

    this.cancelInspect();
    this.weaponTwitchTimer = 0;
    this.weaponDrawTimer = 0;
    this.pulseBulletTime(0.24);
    if (w.legendaryId !== 'infinity' && !w.isAwm) {
      w.ammo -= 1;
    }

    // Ripper heat ramp on fire
    if (w.manufacturer === 'ripper') {
      this.ripperHeat = clamp(this.ripperHeat + Math.max(0.08, 0.48 / Math.max(1.5, w.fireRate)), 0, 1);
    }

    // Order ADS charge consumption
    let orderChargeUsed = 0;
    if (w.manufacturer === 'order' && this.orderCharge > 0.05) {
      orderChargeUsed = this.orderCharge;
      this.orderCharge = 0;
    }
    const orderDmgMult = orderChargeUsed > 0 ? lerp(1.0, 2.15, orderChargeUsed) : 1;
    const orderPierceBonus = orderChargeUsed >= 0.85 ? 2 : 0;

    // Active reload perfect buff
    let perfectReloadMult = 1;
    if (this.activeReload.perfectBuffShots > 0) {
      perfectReloadMult = this.mods.perfectReloadDmgMult;
      this.activeReload.perfectBuffShots = Math.max(0, this.activeReload.perfectBuffShots - 1);
    }

    const buffRof = this.secondWindBuffTimer > 0 ? 1.2 : 1;
    const ripperRof = w.manufacturer === 'ripper' ? 1 + this.ripperHeat * 0.42 : 1;
    const daedalusRof = this.daedalusBuffTimer > 0 ? 1.15 : 1;
    const styleIdx = STYLE_RANK_ORDER.indexOf(this.styleRank);
    const styleRof = this.mods.styleScaling ? 1 + styleIdx * 0.06 : 1;
    const jhDragonStyleRof = this.hunterId === 'jiahao' && this.mods.jhDragonEvade ? 1 + styleIdx * 0.04 : 1;
    const jhTierBoltRof = this.hunterId === 'jiahao' && w.isAwm && this.jiahaoAwmTier >= 4 ? 1.12 : 1;
    const jhPrecisionRof =
      this.hunterId === 'jiahao' && w.isAwm && this.mods.jhGamblerNerve ? 1 + this.jiahaoPrecisionStacks * 0.04 : 1;
    const adrenalineRof = this.waveMode === 'adrenaline' && this.adrenalineTimer > 0 ? 1.18 : 1;
    const chipRof = this.chipOverchargeTimer > 0 ? 1.22 : 1;
    // V13.1 Anti-inflation compressed fire-rate scaling (additive conditional pool + hyperbolic soft-cap)
    const effModRof = compressMultiplier(this.mods.fireRateMult, 1.35, 1.8);
    const rawCondRof =
      1 +
      (buffRof - 1) +
      (ripperRof - 1) +
      (daedalusRof - 1) +
      (styleRof - 1) +
      (jhDragonStyleRof - 1) +
      (jhTierBoltRof - 1) +
      (jhPrecisionRof - 1) +
      (adrenalineRof - 1) +
      (chipRof - 1);
    const effCondRof = compressMultiplier(rawCondRof, 1.45, 2.05);
    this.fireTimer = 1 / Math.max(0.8, w.fireRate * effModRof * effCondRof);
    if (w.isAwm) {
      const cycleBudget = Math.max(0.52, this.fireTimer - 0.03);
      this.awmBoltDelayTimer = Math.min(0.08, cycleBudget * 0.1);
      this.awmBoltCurDuration = Math.max(0.44, Math.min(this.awmBoltDuration, cycleBudget - this.awmBoltDelayTimer));
      this.awmBoltTimer = this.awmBoltCurDuration;
      this.awmBoltSoundPlayed = false;
      this.awmBoltShellEjected = false;
    }

    // Tactile Dual-Layer ViewModel spring kick (65% Fast Kick + 35% Sustained Climb) + V8 Camera Punch
    const recoilKickVel = 5.5 + w.recoilKick * 4.2;
    this.vmRecoilFastVel += recoilKickVel * 0.65;
    this.vmRecoilSlowVel += recoilKickVel * 0.35;
    this.vmRecoilPitch = clamp(this.vmRecoilPitch + 0.42 * w.recoilKick, 0, 1.3);
    this.vmRecoilRoll = (Math.random() - 0.5) * 0.85 * w.recoilKick;
    this.vmMuzzleFlash = 1.0;
    const aimRecoilScale = lerp(lerp(1.0, 0.58, this.tacticalStanceAlpha), 0.45, this.adsAlpha);
    this.pitch = clamp(this.pitch + 0.0045 * w.recoilKick * aimRecoilScale, -1.43, 1.43);
    this.crosshairBloom = clamp(this.crosshairBloom + 8 + w.recoilKick * 5, 0, 34);
    this.shakeMag = Math.max(this.shakeMag, 0.14 * w.recoilKick);

    const adsPunchScale = lerp(lerp(1.0, 0.62, this.tacticalStanceAlpha), 0.48, this.adsAlpha);
    const archPitchVel =
      w.archetype === 'scatter'
        ? 0.92
        : w.archetype === 'rail'
          ? 0.86
          : w.archetype === 'sidearm'
            ? 0.56
            : w.archetype === 'seeker'
              ? 0.48
              : w.archetype === 'carbine'
                ? 0.42
                : 0.26;
    const archRollVel =
      w.archetype === 'scatter'
        ? 0.56
        : w.archetype === 'rail'
          ? 0.34
          : w.archetype === 'sidearm'
            ? 0.3
            : w.archetype === 'seeker'
              ? 0.28
              : w.archetype === 'carbine'
                ? 0.25
                : 0.22;
    const archFovVel =
      w.archetype === 'scatter'
        ? 46
        : w.archetype === 'rail'
          ? 42
          : w.archetype === 'sidearm'
            ? 26
            : w.archetype === 'seeker'
              ? 25
              : w.archetype === 'carbine'
                ? 21
                : 14;
    const punchScale =
      (0.72 + w.recoilKick * 0.32) *
      adsPunchScale *
      (orderChargeUsed >= 0.5 || w.legendaryId === 'hellwalker' ? 1.28 : 1.0);
    const rollSign = Math.random() < 0.5 ? -1 : 1;
    this.camPunchPitchVel += archPitchVel * punchScale;
    this.camPunchRollVel += rollSign * archRollVel * punchScale;
    this.fovKickVel += archFovVel * punchScale;
    this.camPunchPitch = clamp(this.camPunchPitch + archPitchVel * punchScale * 0.012, -0.06, 0.085);
    this.camPunchRoll = clamp(this.camPunchRoll + rollSign * archRollVel * punchScale * 0.008, -0.055, 0.055);
    this.fovKick = clamp(this.fovKick + archFovVel * punchScale * 0.015, -3.2, 4.2);

    const eye = this.getEyePos();
    const fwd = cameraForward(this.yaw, this.pitch);
    const right = cameraRight(this.yaw);

    // V13 Kinetic Trio #3: Airborne Recoil Rocket-Jump (or backward slide boost — never disturbs standing aim or Jiahao Jet Flight!)
    if (
      this.recoilJumpEnabled &&
      !this.ffylActive &&
      this.jiahaoJetBoostTimer <= 0 &&
      this.jiahaoJetStallTimer <= 0
    ) {
      const airborne = !this.grounded;
      const backwardSlideBoost =
        this.isSliding && (w.archetype === 'scatter' || w.archetype === 'rail' || Boolean(w.isAwm));
      if (airborne || backwardSlideBoost) {
        const rawImpulse =
          w.archetype === 'scatter'
            ? 9.5
            : w.archetype === 'rail' || w.isAwm
              ? 7.8
              : w.archetype === 'seeker'
                ? 2.8
                : w.archetype === 'carbine'
                  ? 1.9
                  : 1.35;
        const damp = this.recoilJumpDampTimer > 0 ? 0.35 : 1.0;
        const impulse = rawImpulse * damp * (backwardSlideBoost && !airborne ? 0.65 : 1.0);
        this.playerVx = clamp(this.playerVx - fwd[0] * impulse, -26, 26);
        this.playerVz = clamp(this.playerVz - fwd[2] * impulse, -26, 26);
        if (airborne) {
          this.playerVy = clamp(this.playerVy - fwd[1] * impulse, -22, 18.5);
        }
        this.recoilJumpDampTimer = 0.18;
        if (rawImpulse >= 7.0 && airborne) {
          this.slideSpeedLines = Math.max(this.slideSpeedLines, 0.55);
          this.spawnRing(this.playerX, this.playerY + 0.3, this.playerZ, [1.0, 0.58, 0.18], 2.2);
        }
      }
    }
    const up = cameraUp(this.yaw, this.pitch);

    // Subtle Touch-Only Magnetism (3.5 deg cone, 0.65 blend — strictly zero effect on desktop mouse!)
    let aimFwd: Vec3 = fwd;
    if (this.touchModeActive) {
      let bestDot = 0.9981;
      let bestDir: Vec3 | null = null;
      for (const e of this.enemies) {
        if (e.dead) continue;
        const spec = ENEMY_SPECS[e.kind];
        const targets: readonly Vec3[] = [
          [e.x, e.y + spec.headOffsetY, e.z],
          [e.x, e.y + e.bodyHeight * 0.55, e.z],
        ];
        for (const tp of targets) {
          const dx = tp[0] - eye[0];
          const dy = tp[1] - eye[1];
          const dz = tp[2] - eye[2];
          const dist = Math.hypot(dx, dy, dz);
          if (dist < 0.4 || dist > 65) continue;
          const inv = 1 / dist;
          const dirX = dx * inv;
          const dirY = dy * inv;
          const dirZ = dz * inv;
          const dot = dirX * fwd[0] + dirY * fwd[1] + dirZ * fwd[2];
          if (dot >= bestDot) {
            bestDot = dot;
            bestDir = [dirX, dirY, dirZ];
          }
        }
      }
      if (bestDir) {
        aimFwd = vec3Normalize([
          lerp(fwd[0], bestDir[0], 0.65),
          lerp(fwd[1], bestDir[1], 0.65),
          lerp(fwd[2], bestDir[2], 0.65),
        ]);
      }
    }

    const muzzleWorld: Vec3 = [
      eye[0] + right[0] * lerp(0.24, 0.0, this.adsAlpha) + up[0] * lerp(-0.17, -0.075, this.adsAlpha) + fwd[0] * 0.55,
      eye[1] + right[1] * lerp(0.24, 0.0, this.adsAlpha) + up[1] * lerp(-0.17, -0.075, this.adsAlpha) + fwd[1] * 0.55,
      eye[2] + right[2] * lerp(0.24, 0.0, this.adsAlpha) + up[2] * lerp(-0.17, -0.075, this.adsAlpha) + fwd[2] * 0.55,
    ];

    if (w.legendaryId === 'hellwalker') {
      this.sound.playHellwalkerGuitar();
      this.spawnRing(
        eye[0] + fwd[0] * 1.8,
        Math.max(0.25, eye[1] + fwd[1] * 1.8 - 0.2),
        eye[2] + fwd[2] * 1.8,
        [1.0, 0.35, 0.12],
        4.6
      );
      this.spawnBurst(muzzleWorld[0], muzzleWorld[1], muzzleWorld[2], [1.0, 0.42, 0.1], 14);
    } else if (w.isAwm) {
      this.sound.playAwmShoot();
    } else {
      this.sound.playShoot(w.archetype, w.element);
    }

    const elemMeta = ELEMENT_TABLE[w.element];
    const buffDmg = this.secondWindBuffTimer > 0 ? 1.25 : 1;
    const anarchyDmgMult = w.legendaryId === 'anarchy' ? 1 + this.anarchyStacks * 0.14 : 1;
    const aerialDmgMult = this.isAirborne() ? this.mods.aerialDamageMult : 1;
    const isMobileFire = this.isSliding || this.slideJumpBoostTimer > 0 || this.isAirborne();
    const mobilityDmgMult = isMobileFire ? 1.25 : 1;
    const styleDmgMult = this.getStyleDamageMult();
    const plasmaCoilDmgMult = w.legendaryId === 'plasma-coil' ? 1.25 : 1;
    const plasmaCoilCritAdd = w.legendaryId === 'plasma-coil' ? 0.15 : 0;
    const plasmaCoilCritMultAdd = w.legendaryId === 'plasma-coil' ? 0.35 : 0;

    const onBeatFire = this.checkRhythmFire(isHeldAuto);
    const beatDmgMult = onBeatFire ? 1.35 : 1.0;
    const beatCritAdd = onBeatFire ? 0.2 : 0;

    const jhAimOrTactical =
      this.hunterId === 'jiahao' && w.isAwm && (this.adsAlpha > 0.3 || this.tacticalStanceAlpha > 0.3);
    const jhTacticalDmgMult = jhAimOrTactical ? this.mods.jhTacticalFocusDmgMult : 1;
    const jhJetStateDmgMult =
      this.hunterId === 'jiahao' &&
      w.isAwm &&
      (this.jiahaoJetBoostTimer > 0 || this.jiahaoJetStallTimer > 0 || this.jiahaoKineticBoostTimer > 0)
        ? this.mods.jhJetStateDmgMult
        : 1;
    const jhPrecisionDmgMult =
      this.hunterId === 'jiahao' && w.isAwm && this.mods.jhGamblerNerve ? 1 + this.jiahaoPrecisionStacks * 0.06 : 1;
    let jhParryShotMult = 1;
    if (this.hunterId === 'jiahao' && w.isAwm && this.jiahaoParryEmpoweredShots > 0) {
      jhParryShotMult = 1.35;
      this.jiahaoParryEmpoweredShots -= 1;
    }

    // V13.1 Anti-inflation damage compression:
    // Permanent card damageMult soft-caps at 1.45 -> 2.25; conditional combat bonuses sum additively and soft-cap at 1.72 -> 2.85.
    // Single bonuses (e.g. SSS 1.62x or airborne 1.25x) remain exact, while stacking 6+ multipliers can never explode into 40x melt!
    const effModDmg = compressMultiplier(this.mods.damageMult, 1.45, 2.25);
    const rawCondDmg =
      1 +
      (buffDmg - 1) +
      (orderDmgMult - 1) +
      (perfectReloadMult - 1) +
      (anarchyDmgMult - 1) +
      (aerialDmgMult - 1) +
      (mobilityDmgMult - 1) +
      (plasmaCoilDmgMult - 1) +
      (styleDmgMult - 1) +
      (beatDmgMult - 1) +
      (jhTacticalDmgMult - 1) +
      (jhJetStateDmgMult - 1) +
      (jhPrecisionDmgMult - 1) +
      (jhParryShotMult - 1);
    const effCondDmg = compressMultiplier(rawCondDmg, 1.72, 2.85);
    const baseDmg = w.damage * effModDmg * effCondDmg;

    // V9 Enchant 'micro-missiles': every 3rd shot launches a homing elemental micro-missile!
    if (w.enchant === 'micro-missiles') {
      this.enchantShotCounter = (this.enchantShotCounter + 1) % 3;
      if (this.enchantShotCounter === 0) {
        this.spawnMicroMissile(muzzleWorld, fwd, w, baseDmg);
      }
    }

    // Norfleet Legendary: launch high-energy 5.5m blast EnergyOrb3D!
    if (w.legendaryId === 'norfleet') {
      const barrierCheck = this.activeBarrier ? rayIntersectsBarrier(eye, fwd, this.activeBarrier, 40) : null;
      const orbDmg = Math.round(baseDmg * (barrierCheck ? 1.45 : 1.0));
      const orbRgb: Vec3 = barrierCheck ? [1.0, 0.85, 0.2] : elemMeta.rgb;
      const orbSpeed = 26;
      this.energyOrbs.push({
        id: this.nextEntityId++,
        x: muzzleWorld[0],
        y: muzzleWorld[1],
        z: muzzleWorld[2],
        vx: aimFwd[0] * orbSpeed,
        vy: aimFwd[1] * orbSpeed,
        vz: aimFwd[2] * orbSpeed,
        radius: 0.55,
        blastRadius: 5.5,
        damage: orbDmg,
        element: w.element,
        rgb: orbRgb,
        life: 4.0,
        maxLife: 4.0,
      });
      if (w.ammo <= 0) {
        this.startReload(true);
      }
      return;
    }

    const critChance = clamp(w.critChance + this.mods.critChanceBonus + plasmaCoilCritAdd + beatCritAdd, 0, 0.92);
    const jhAimCritMultAdd = jhAimOrTactical
      ? this.mods.jhTacticalFocusCritMultAdd + (this.jiahaoAwmTier >= 6 ? 0.3 : 0)
      : 0;
    const rawCritMult = w.critMult + this.mods.critMultBonus + plasmaCoilCritMultAdd + jhAimCritMultAdd;
    const critMult = compressMultiplier(rawCritMult, w.isAwm ? 3.0 : 2.5, w.isAwm ? 4.2 : 3.6);
    // Evaluate current ballistic spread BEFORE advancing hipFireBloom so shot #1 stays crisp
    const effectiveSpread = this.computeEffectiveSpreadRad(w);
    const bloomStep = clamp(0.2 + w.recoilKick * 0.08, 0.22, 0.32);
    this.hipFireBloom = clamp(this.hipFireBloom + bloomStep, 0, 1);
    this.hipFireBloomHoldTimer = Math.max(
      this.hipFireBloomHoldTimer,
      clamp(this.fireTimer * 1.08, 0.11, 0.24)
    );
    const baseMaxHitsPerPellet = 1 + w.pierce + this.mods.pierceBonus + orderPierceBonus;
    const isPhaseHunt = this.isActionSkillActiveFor('phase-hunt');
    const mayhem = this.getMayhemDef();

    // Build ray offsets per weapon / named legendary pattern
    const rayOffsets: Array<{ sx: number; sy: number }> = [];
    const aimTighten = Math.max(this.adsAlpha, this.tacticalStanceAlpha);
    const patternGroupJitter =
      w.legendaryId === 'lyuda' || w.legendaryId === 'sandhawk' || w.legendaryId === 'plasma-coil'
        ? {
            sx: (Math.random() - 0.5) * 2 * effectiveSpread,
            sy: (Math.random() - 0.5) * 2 * effectiveSpread,
          }
        : null;
    if (w.legendaryId === 'lyuda') {
      const gx = patternGroupJitter!.sx;
      const gy = patternGroupJitter!.sy;
      rayOffsets.push({ sx: -0.024 + gx, sy: gy }, { sx: gx, sy: gy }, { sx: 0.024 + gx, sy: gy });
    } else if (w.legendaryId === 'sandhawk') {
      const scale = lerp(1.0, 0.55, aimTighten);
      const gx = patternGroupJitter!.sx;
      const gy = patternGroupJitter!.sy;
      for (let p = 0; p < 5; p++) {
        const u = p - 2;
        const wingY = Math.abs(u) === 1 ? 0.012 : Math.abs(u) === 2 ? -0.006 : 0.004;
        rayOffsets.push({ sx: u * 0.024 * scale + gx, sy: wingY * scale + gy });
      }
    } else if (w.legendaryId === 'infinity') {
      this.infinityPhase += 0.55;
      const t = this.infinityPhase;
      const sx = Math.sin(t) * Math.max(0.02, effectiveSpread * 1.35);
      const sy = Math.sin(t * 2) * 0.5 * Math.max(0.014, effectiveSpread * 1.05);
      rayOffsets.push({ sx, sy });
    } else if (w.legendaryId === 'plasma-coil') {
      const s = lerp(1.0, 0.45, aimTighten);
      const gx = patternGroupJitter!.sx;
      const gy = patternGroupJitter!.sy;
      rayOffsets.push(
        { sx: -0.011 * s + gx, sy: 0.008 * s + gy },
        { sx: 0.011 * s + gx, sy: 0.008 * s + gy },
        { sx: -0.011 * s + gx, sy: -0.008 * s + gy },
        { sx: 0.011 * s + gx, sy: -0.008 * s + gy }
      );
    } else {
      for (let p = 0; p < w.pellets; p++) {
        rayOffsets.push({
          sx: (Math.random() - 0.5) * 2 * effectiveSpread,
          sy: (Math.random() - 0.5) * 2 * effectiveSpread,
        });
      }
    }

    const shotAgg = new Map<
      number,
      {
        enemy: EnemyEntity;
        totalDealt: number;
        pellets: number;
        isCrit: boolean;
        isHeadshot: boolean;
        bestMult: number;
        layer: 'shield' | 'armor' | 'flesh';
        impactPos: Vec3;
      }
    >();

    let anyHit = false;
    let shotConnected = false;
    let anyCrit = false;
    let anyHeadshot = false;
    let anyKill = false;
    let anyBreak: 'shield' | 'armor' | null = null;
    let anyLayer: 'shield' | 'armor' | 'flesh' | null = null;
    let phaseHuntRefunded = false;
    let chronoTriggered = false;
    const ccTriggeredIds = new Set<number>();
    const hellwalkerPushedIds = new Set<number>();
    const headshotRingIds = new Set<number>();

    for (let p = 0; p < rayOffsets.length; p++) {
      const { sx: spreadX, sy: spreadY } = rayOffsets[p];
      const rayDir = vec3Normalize([
        aimFwd[0] + right[0] * spreadX + up[0] * spreadY,
        aimFwd[1] + right[1] * spreadX + up[1] * spreadY,
        aimFwd[2] + right[2] * spreadX + up[2] * spreadY,
      ]);

      const shot = raycastCombatShot(
        eye,
        rayDir,
        110,
        this.enemies,
        this.crates,
        this.bossCrystals,
        this.activeBarrier,
        isPhaseHunt ? 1.35 : 1.0,
        this.homingMissiles,
        this.vaultCoins,
        this.riftPylons,
        this.objectiveNodes
      );
      let tracerEnd: Vec3 = shot.wallPoint;
      const isBarrierRay = shot.barrierHit !== null;

      const firstEnemyDist = shot.enemyHits.length > 0 ? shot.enemyHits[0].dist : Infinity;
      const crateDist = shot.crateHit ? shot.crateHit.dist : Infinity;
      const crystalDist = shot.crystalHit ? shot.crystalHit.dist : Infinity;
      const missileDist = shot.missileHit ? shot.missileHit.dist : Infinity;
      const pylonDist = shot.pylonHit ? shot.pylonHit.dist : Infinity;
      const objDist = shot.objectiveHit ? shot.objectiveHit.dist : Infinity;
      const minPropDist = Math.min(crateDist, crystalDist, missileDist, pylonDist, objDist);

      // V12.4 Jiahao [jh-c4-snipe-detonate]: direct AWM ray hit on active thrown C4 triggers 1.75x overload nuke & guarantees connected shot!
      let snipedC4: { c4: ActiveGrenade3D; dist: number; point: Vec3 } | null = null;
      if (this.hunterId === 'jiahao' && w.isAwm && this.mods.jhC4SnipeDetonate) {
        const wallDist = Math.hypot(
          shot.wallPoint[0] - eye[0],
          shot.wallPoint[1] - eye[1],
          shot.wallPoint[2] - eye[2]
        );
        let bestC4Dist = Math.min(wallDist + 0.5, firstEnemyDist + 0.5, minPropDist + 0.5);
        for (const g of this.activeGrenades) {
          if (!g.isStickyC4 || g.isFootSelfC4) continue;
          const ox = g.x - eye[0];
          const oy = g.y - eye[1];
          const oz = g.z - eye[2];
          const proj = ox * rayDir[0] + oy * rayDir[1] + oz * rayDir[2];
          if (proj <= 0.3 || proj >= bestC4Dist) continue;
          const px = eye[0] + rayDir[0] * proj;
          const py = eye[1] + rayDir[1] * proj;
          const pz = eye[2] + rayDir[2] * proj;
          if (Math.hypot(g.x - px, g.y - py, g.z - pz) <= 0.9) {
            bestC4Dist = proj;
            snipedC4 = { c4: g, dist: proj, point: [g.x, g.y, g.z] };
          }
        }
      }

      if (snipedC4 && this.activeGrenades.includes(snipedC4.c4)) {
        shotConnected = true;
        anyHit = true;
        anyCrit = true;
        tracerEnd = snipedC4.point;
        const c4Idx = this.activeGrenades.indexOf(snipedC4.c4);
        if (c4Idx >= 0) this.activeGrenades.splice(c4Idx, 1);
        this.pushText(
          snipedC4.point[0],
          snipedC4.point[1] + 1.85,
          snipedC4.point[2],
          '🎯 瞬狙引爆 C4 ×1.75!',
          '#22E58A',
          22,
          true,
          false,
          undefined,
          'callout'
        );
        this.detonateGrenade(snipedC4.c4, 1.75);
      } else if (shot.coinHit && this.vaultCoins.includes(shot.coinHit.coin)) {
        shotConnected = true;
        const isAmped = shot.barrierHit !== null && shot.coinHit.dist >= shot.barrierHit.dist - 0.2;
        tracerEnd = shot.coinHit.point;
        const coinRes = this.resolveCoinRicochet(shot.coinHit.coin, shot.coinHit.point, w, baseDmg, isAmped);
        if (coinRes.hit) {
          anyHit = true;
          anyCrit = true;
        }
        if (coinRes.headshot) anyHeadshot = true;
        if (coinRes.killed) anyKill = true;
        if (coinRes.layer) anyLayer = coinRes.layer;
      } else if (
        shot.tesseractPartHit &&
        shot.tesseractPartHit.part.alive &&
        shot.tesseractPartHit.dist < Math.min(firstEnemyDist, minPropDist)
      ) {
        shotConnected = true;
        const tp = shot.tesseractPartHit;
        const isAmped = shot.barrierHit !== null && tp.dist >= shot.barrierHit.dist - 0.2;
        const partDmg = Math.round(baseDmg * (isAmped ? 1.45 : 1.0));
        tracerEnd = tp.point;
        const brokePart = this.damageTesseractPart(tp.enemy, tp.part, partDmg, tp.point);
        anyHit = true;
        anyCrit = true;
        if (brokePart) {
          anyBreak = tp.part.kind === 'shield' ? 'shield' : 'armor';
        }
      } else if (minPropDist < firstEnemyDist && minPropDist < Infinity) {
        if (shot.missileHit && missileDist === minPropDist) {
          shotConnected = true;
          const ms = shot.missileHit.missile;
          const isAmped = shot.barrierHit !== null && missileDist >= shot.barrierHit.dist - 0.2;
          const msDmg = Math.round(baseDmg * (isAmped ? 1.45 : 1.0));
          ms.hp -= msDmg;
          tracerEnd = shot.missileHit.point;
          this.spawnBurst(tracerEnd[0], tracerEnd[1], tracerEnd[2], [0.0, 0.9, 1.0], 8);
          anyHit = true;
          anyCrit = true;
          if (ms.hp <= 0) {
            this.interceptHomingMissile(ms);
          }
        } else if (shot.crystalHit && crystalDist === minPropDist) {
          shotConnected = true;
          const cr = shot.crystalHit.crystal;
          const isAmped = shot.barrierHit !== null && crystalDist >= shot.barrierHit.dist - 0.2;
          const crystalDmg = Math.round(baseDmg * (isAmped ? 1.45 : 1.0));
          cr.hp -= crystalDmg;
          cr.flash = 1.0;
          tracerEnd = shot.crystalHit.point;
          this.spawnBurst(tracerEnd[0], tracerEnd[1], tracerEnd[2], [0.0, 0.9, 1.0], 10);
          this.pushText(tracerEnd[0], tracerEnd[1] + 0.35, tracerEnd[2], String(crystalDmg), '#00D2FF', 18, true, false, undefined, 'damage');
          anyHit = true;
          anyCrit = true;
          if (cr.hp <= 0) {
            this.shatterBossCrystal(cr);
          }
        } else if (shot.pylonHit && pylonDist === minPropDist) {
          shotConnected = true;
          const py = shot.pylonHit.pylon;
          const isAmped = shot.barrierHit !== null && pylonDist >= shot.barrierHit.dist - 0.2;
          const pylonDmg = Math.round(baseDmg * (isAmped ? 1.45 : 1.0));
          tracerEnd = shot.pylonHit.point;
          this.damageRiftPylon(py, pylonDmg, tracerEnd);
          anyHit = true;
          anyCrit = true;
        } else if (shot.objectiveHit && objDist === minPropDist) {
          shotConnected = true;
          const obj = shot.objectiveHit.node;
          const isAmped = shot.barrierHit !== null && objDist >= shot.barrierHit.dist - 0.2;
          const objDmg = Math.round(baseDmg * (isAmped ? 1.45 : 1.0));
          tracerEnd = shot.objectiveHit.point;
          const objRes = this.damageObjectiveNode(obj, objDmg, tracerEnd);
          anyHit = true;
          anyCrit = true;
          if (objRes.splashKill) anyKill = true;
        } else if (shot.crateHit) {
          shotConnected = true;
          const c = shot.crateHit.crate;
          c.hp -= baseDmg;
          c.flash = 0.85;
          tracerEnd = shot.crateHit.point;
          this.spawnBurst(tracerEnd[0], tracerEnd[1], tracerEnd[2], elemMeta.rgb, 7);
          anyHit = true;
          if (c.hp <= 0) {
            this.handleCrateDestroyed(c);
          }
        }
      } else if (shot.enemyHits.length > 0) {
        const pelletMaxHits = baseMaxHitsPerPellet + (isBarrierRay ? 1 : 0);
        const hitsToApply = shot.enemyHits.slice(0, pelletMaxHits);
        let jhPierceIdx = 0;
        let jhHeadshotBonusApplied = false;
        for (const h of hitsToApply) {
          if (h.enemy.dead || !this.enemies.includes(h.enemy)) continue;
          shotConnected = true;
          const isAmped = shot.barrierHit !== null && h.dist >= shot.barrierHit.dist - 0.2;
          const jhPierceMult =
            this.hunterId === 'jiahao' && this.mods.jhPierceDamageStep > 0
              ? 1 + jhPierceIdx * this.mods.jhPierceDamageStep
              : 1;
          jhPierceIdx += 1;
          const bodyFactor = w.isAwm ? 0.58 : 0.84;
          let hitBaseDmg = baseDmg * jhPierceMult * (isAmped ? 1.38 : 1.0) * (h.isHeadshot ? 1.0 : bodyFactor);
          const isCrit = h.isHeadshot || Math.random() < critChance;
          const mayhemHeadAdd = h.isHeadshot ? mayhem.headshotMultBonus : 0;
          const phaseHuntHeadMult = h.isHeadshot && isPhaseHunt ? 1.35 : 1.0;
          // Non-headshot AWM random crits cap cleanly at 1.28x so lazy bodyshots never replace real headshots!
          const effectiveBodyCrit = !h.isHeadshot && w.isAwm ? 1.28 : critMult;
          const appliedMult = (h.isHeadshot ? (critMult + mayhemHeadAdd) * 1.48 : effectiveBodyCrit) * phaseHuntHeadMult;

          const isBossKind =
            h.enemy.kind === 'boss' ||
            h.enemy.kind === 'archon' ||
            h.enemy.kind === 'tesseract' ||
            (h.enemy.kind === 'reaper' && !h.enemy.isPhantomClone);
          if (isBossKind) {
            // Boss precision armor plating + single-pellet 22% HP ceiling: prevents 1-shot boss cheese across all hunters!
            hitBaseDmg *= 0.72;
            const bossMaxTotal = h.enemy.maxShield + h.enemy.maxArmor + h.enemy.maxFlesh;
            const bossHitCap = Math.max(120, Math.round(bossMaxTotal * 0.22));
            const estMult = Math.max(1, isCrit ? appliedMult : 1);
            if (hitBaseDmg * estMult > bossHitCap) {
              hitBaseDmg = bossHitCap / estMult;
            }
          } else if (
            this.hunterId === 'jiahao' &&
            w.isAwm &&
            h.isHeadshot &&
            !h.enemy.eliteAffix &&
            h.enemy.kind !== 'goblin'
          ) {
            // V13.1 Hunter Jiahao Signature Contract: true AWM headshot ALWAYS cleanly 1-shots standard non-boss/non-elite mobs at their natural wave HP (accounting for elemental layer mult)!
            const foeLayer: 'shield' | 'armor' | 'flesh' =
              h.enemy.shield > 0 ? 'shield' : h.enemy.armor > 0 ? 'armor' : 'flesh';
            const layerMult = Math.max(0.25, computeElementalMultiplier(w.element, foeLayer));
            const enemyRemHp = h.enemy.shield + h.enemy.armor + h.enemy.flesh;
            const naturalMaxHp = h.enemy.maxShield + h.enemy.maxArmor + h.enemy.maxFlesh;
            if (enemyRemHp <= naturalMaxHp) {
              const minBaseForOneTap = (enemyRemHp + 6) / Math.max(0.25, appliedMult * layerMult);
              if (hitBaseDmg < minBaseForOneTap) {
                hitBaseDmg = minBaseForOneTap;
              }
            }
          }

          anyHit = true;
          if (isCrit) anyCrit = true;
          if (h.isHeadshot) anyHeadshot = true;

          const res = this.damageEnemy(
            h.enemy,
            hitBaseDmg,
            w.element,
            isCrit,
            appliedMult,
            h.isHeadshot,
            true,
            h.point,
            true,
            false,
            {
              isMeleeOrRailCrit: w.archetype === 'rail' && isCrit,
              killSource: 'gun',
              weaponLegendaryId: w.legendaryId,
              weaponArchetype: w.archetype,
            }
          );

          if (res.killed) anyKill = true;
          if (res.broken === 'shield' || res.broken === 'armor') anyBreak = res.broken;
          anyLayer = res.layer;

          const prev = shotAgg.get(h.enemy.id);
          if (prev) {
            prev.totalDealt += res.dealt;
            prev.pellets += 1;
            prev.isCrit = prev.isCrit || isCrit;
            prev.isHeadshot = prev.isHeadshot || h.isHeadshot;
            if (res.multiplier > prev.bestMult) prev.bestMult = res.multiplier;
            prev.layer = res.layer;
            if (h.isHeadshot) prev.impactPos = h.point;
          } else if (res.dealt > 0) {
            shotAgg.set(h.enemy.id, {
              enemy: h.enemy,
              totalDealt: res.dealt,
              pellets: 1,
              isCrit,
              isHeadshot: h.isHeadshot,
              bestMult: res.multiplier,
              layer: res.layer,
              impactPos: h.point,
            });
          }

          tracerEnd = h.point;
          const sparkRgb: Vec3 = isAmped
            ? [1.0, 0.86, 0.18]
            : h.isHeadshot
              ? [1.0, 0.82, 0.1]
              : res.layer === 'shield'
                ? [0.0, 0.88, 1.0]
                : res.layer === 'armor'
                  ? [1.0, 0.82, 0.16]
                  : w.element === 'kinetic'
                    ? [1.0, 0.28, 0.24]
                    : elemMeta.rgb;
          const sparkCount =
            rayOffsets.length > 2
              ? h.isHeadshot
                ? 8
                : 5
              : h.isHeadshot
                ? 18
                : isCrit
                  ? 14
                  : 10;
          this.spawnBurst(h.point[0], h.point[1], h.point[2], sparkRgb, sparkCount);
          if (h.isHeadshot && !headshotRingIds.has(h.enemy.id)) {
            headshotRingIds.add(h.enemy.id);
            this.spawnRing(h.point[0], h.point[1], h.point[2], [1.0, 0.84, 0.12], 1.15);
          }

          // VEX Phase Hunt headshot refund & duration extension
          if (isPhaseHunt && h.isHeadshot && !phaseHuntRefunded) {
            phaseHuntRefunded = true;
            if (w.legendaryId !== 'infinity') {
              w.ammo = Math.min(w.magSize, w.ammo + 1);
            }
            if (this.actionSkillExtended < 2.5) {
              const ext = Math.min(0.45, 2.5 - this.actionSkillExtended);
              this.actionSkillRemaining += ext;
              this.actionSkillExtended += ext;
            }
          }

          // Hellwalker heavy knockback on hit (per-enemy deduplicated across all 8 pellets)
          if (w.legendaryId === 'hellwalker' && !res.killed && !h.enemy.dead && !hellwalkerPushedIds.has(h.enemy.id)) {
            hellwalkerPushedIds.add(h.enemy.id);
            const dx = h.enemy.x - this.playerX;
            const dz = h.enemy.z - this.playerZ;
            const hd = Math.hypot(dx, dz) || 1;
            const push = h.enemy.kind === 'boss' ? 0.6 : 2.6;
            const resolved = resolveHorizontalCollision(
              h.enemy.x + (dx / hd) * push,
              h.enemy.y,
              h.enemy.z + (dz / hd) * push,
              h.enemy.bodyRadius,
              h.enemy.bodyHeight,
              this.crates
            );
            h.enemy.x = resolved.x;
            h.enemy.z = resolved.z;
          }

          // Conference Call: 2 crosswise horizontal piercing beams sweeping through hit point!
          if (w.legendaryId === 'conference-call' && !ccTriggeredIds.has(h.enemy.id)) {
            ccTriggeredIds.add(h.enemy.id);
            this.fireConferenceCallBeams(h.point, right, hitBaseDmg * 0.65, w.element, h.enemy.id);
          }

          // Chrono-Rift: headshot triggers 6m temporal stasis field (75% slow!)
          if (w.legendaryId === 'chrono-rift' && h.isHeadshot && !chronoTriggered) {
            chronoTriggered = true;
            this.triggerChronoStasisField(h.point);
          }

          // Seeker / Pearl / Seraph / Plasma Coil Chain Lightning
          const chainHops = w.chainCount + (w.legendaryId === 'plasma-coil' ? 1 : 0);
          if (chainHops > 0) {
            this.fireChainLightning(h.enemy, h.point, hitBaseDmg * 0.65, w.element, chainHops, elemMeta.rgb);
          }

          // V12.4 Jiahao headshot shield heal, T4 C4 CD refund & snipe-detonate C4 stuck to enemy
          if (this.hunterId === 'jiahao' && w.isAwm) {
            if (h.isHeadshot && !jhHeadshotBonusApplied) {
              jhHeadshotBonusApplied = true;
              const hsShield = this.mods.jhHeadshotShieldHeal + (this.jiahaoAwmTier >= 4 ? 18 : 0);
              if (hsShield > 0 && !this.ffylActive && !this.mods.shieldLockedZero) {
                this.shield = Math.min(this.maxShield, this.shield + hsShield);
              }
              if (this.jiahaoAwmTier >= 4) {
                this.grenadeCooldown = Math.max(0, this.grenadeCooldown - 1.5);
              }
            }
            if (this.mods.jhC4SnipeDetonate) {
              const stuckList: ActiveGrenade3D[] = [];
              for (let gi = this.activeGrenades.length - 1; gi >= 0; gi--) {
                const ag = this.activeGrenades[gi];
                if (ag.isStickyC4 && !ag.isFootSelfC4 && ag.stuckEnemyId === h.enemy.id) {
                  this.activeGrenades.splice(gi, 1);
                  stuckList.push(ag);
                }
              }
              for (const sc4 of stuckList) {
                this.pushText(sc4.x, sc4.y + 1.85, sc4.z, '🎯 瞬狙引爆 C4 ×1.75!', '#22E58A', 22, true, false, undefined, 'callout');
                this.detonateGrenade(sc4, 1.75);
              }
            }
          }

          // Jakobs innate 1x 60% crit ricochet + crit-ricochet mod + Jiahao T8 milestone ricochet!
          const jhTier8Ric = this.hunterId === 'jiahao' && w.isAwm && this.jiahaoAwmTier >= 8 ? 1 : 0;
          const ricochetHops = (w.manufacturer === 'jakobs' ? 1 : 0) + (this.mods.critRicochet ? 1 : 0) + jhTier8Ric;
          if (isCrit && ricochetHops > 0 && res.dealt > 0) {
            const ricMult = this.mods.critRicochet || jhTier8Ric > 0 ? 0.65 : 0.6;
            this.fireChainLightning(h.enemy, h.point, res.dealt * ricMult, w.element, ricochetHops, [1.0, 0.76, 0.08]);
          }

          // Ripper Overheat >= 0.75: 2.4m elemental splash + hot sparks!
          if (w.manufacturer === 'ripper' && this.ripperHeat >= 0.75) {
            this.triggerRipperHeatSplash(h.point, hitBaseDmg * 0.45, w.element, h.enemy.id);
          }
        }
      } else {
        this.spawnBurst(tracerEnd[0], tracerEnd[1], tracerEnd[2], elemMeta.rgb, 5);
        if (w.manufacturer === 'ripper' && this.ripperHeat >= 0.75) {
          this.triggerRipperHeatSplash(tracerEnd, baseDmg * 0.45, w.element, -1);
        }
      }

      if (orderChargeUsed >= 0.5 && p === 0) {
        this.spawnRing(tracerEnd[0], Math.max(0.2, tracerEnd[1]), tracerEnd[2], [0.25, 0.96, 1.0], 2.8);
      }

      const tracerRgb: Vec3 = isBarrierRay
        ? [1.0, 0.86, 0.2]
        : isPhaseHunt
          ? [0.62, 0.96, 1.0]
          : orderChargeUsed >= 0.5
            ? [0.25, 0.96, 1.0]
            : onBeatFire
              ? [1.0, 0.85, 0.16]
              : elemMeta.rgb;
      const isSpecialBeam = isPhaseHunt || isBarrierRay || w.archetype === 'rail' || orderChargeUsed >= 0.5;
      const isHighRof = !isSpecialBeam && (w.fireRate >= 6.5 || w.archetype === 'twin' || w.archetype === 'carbine');
      const tracerLife = isPhaseHunt
        ? 0.24
        : w.archetype === 'rail' || orderChargeUsed >= 0.5
          ? 0.14
          : isHighRof
            ? 0.042
            : 0.056;

      const baseTracerWidth = isBarrierRay
        ? 0.048
        : w.archetype === 'rail' || orderChargeUsed >= 0.5
          ? 0.054
          : isPhaseHunt
            ? 0.042
            : w.archetype === 'seeker'
              ? 0.036
              : w.archetype === 'sidearm'
                ? 0.028
                : w.archetype === 'scatter'
                  ? 0.025
                  : 0.022;
      const tracerWidth = onBeatFire ? Math.max(baseTracerWidth, 0.034) : baseTracerWidth;

      // Advance rapid-fire tracer origin slightly downrange so high-speed strafing never leaves lines in front of the camera
      const segDx = tracerEnd[0] - muzzleWorld[0];
      const segDy = tracerEnd[1] - muzzleWorld[1];
      const segDz = tracerEnd[2] - muzzleWorld[2];
      const segLen = Math.hypot(segDx, segDy, segDz);
      const startPush = !isSpecialBeam && segLen > 2.2 ? Math.min(1.45, segLen * 0.32) : 0;
      const startFrac = segLen > 1e-4 ? startPush / segLen : 0;
      const tx0 = muzzleWorld[0] + segDx * startFrac;
      const ty0 = muzzleWorld[1] + segDy * startFrac;
      const tz0 = muzzleWorld[2] + segDz * startFrac;

      if (this.tracers.length >= 22) {
        this.tracers.shift();
      }
      this.tracers.push({
        x0: tx0,
        y0: ty0,
        z0: tz0,
        x1: tracerEnd[0],
        y1: tracerEnd[1],
        z1: tracerEnd[2],
        rgb: tracerRgb,
        life: tracerLife,
        maxLife: tracerLife,
        width: tracerWidth,
      });

      // VEX Phase Hunt parallel cyan-violet temporal afterimage ribbon
      if (isPhaseHunt) {
        this.tracers.push({
          x0: muzzleWorld[0] + up[0] * 0.045,
          y0: muzzleWorld[1] + up[1] * 0.045,
          z0: muzzleWorld[2] + up[2] * 0.045,
          x1: tracerEnd[0] + up[0] * 0.045,
          y1: tracerEnd[1] + up[1] * 0.045,
          z1: tracerEnd[2] + up[2] * 0.045,
          rgb: [0.68, 0.45, 1.0],
          life: 0.22,
          maxLife: 0.22,
          width: 0.032,
        });
      }
    }

    // V8 Archetype-scaled physical hit-flinch, uniform pop & wall-safe knockback + aggregated comic readouts
    const impactStrength =
      w.archetype === 'rail'
        ? 1.45
        : w.archetype === 'scatter'
          ? 1.35
          : w.archetype === 'sidearm'
            ? 1.08
            : w.archetype === 'seeker'
              ? 1.0
              : w.archetype === 'carbine'
                ? 0.85
                : 0.65;
    let enchantPoolSpawned = false;
    let enchantGravityPulled = false;
    for (const agg of shotAgg.values()) {
      if (!agg.enemy.dead && this.enemies.includes(agg.enemy)) {
        this.applyEnemyHitImpact(
          agg.enemy,
          agg.enemy.x - this.playerX,
          agg.enemy.z - this.playerZ,
          impactStrength,
          agg.isHeadshot
        );
      }
      if (w.enchant === 'acid-pool' && !enchantPoolSpawned && (agg.isCrit || agg.enemy.dead)) {
        enchantPoolSpawned = true;
        this.spawnHazardPool(agg.impactPos, w, baseDmg);
      }
      if (w.enchant === 'gravity-crit' && !enchantGravityPulled && (agg.isCrit || agg.isHeadshot)) {
        enchantGravityPulled = true;
        this.triggerGravityCritPull(agg.impactPos);
      }
      this.pushDamageNumber(
        agg.enemy,
        agg.totalDealt,
        w.element,
        agg.layer,
        agg.bestMult,
        agg.isCrit,
        agg.isHeadshot,
        agg.impactPos,
        agg.pellets,
        false
      );
      this.recordTargetDamageAccum(agg.enemy, agg.totalDealt, agg.layer, agg.isCrit, agg.isHeadshot);
      if ((w.archetype === 'scatter' || w.archetype === 'rail') && agg.isCrit && !agg.enemy.dead) {
        this.emitComicSfx(agg.impactPos[0], agg.impactPos[1] + 0.48, agg.impactPos[2], '砰!', '#FFE14D');
      }
    }

    if (anyHeadshot) {
      this.novaCooldown = Math.max(0, this.novaCooldown - 0.6);
      this.grenadeCooldown = Math.max(0, this.grenadeCooldown - 0.4);
    }

    if (anyHeadshot && !anyKill) {
      this.addStylePoints('headshot-hit', '精准爆头', 5, '#FFB900');
      if (w.archetype === 'rail') {
        this.hitstopTimer = Math.max(this.hitstopTimer, 0.022);
      }
    }

    if (anyKill) {
      this.hitMarkerTimer = 0.22;
      this.hitMarkerMaxTimer = 0.22;
      this.hitMarkerKill = true;
      this.hitMarkerCrit = true;
      this.hitMarkerHeadshot = anyHeadshot;
      this.hitMarkerBreak = anyBreak;
      this.hitMarkerLayer = anyLayer ?? 'flesh';
      if (anyHeadshot) this.sound.playHeadshotDing();
    } else if (anyHeadshot) {
      this.hitMarkerTimer = 0.16;
      this.hitMarkerMaxTimer = 0.16;
      this.hitMarkerKill = false;
      this.hitMarkerCrit = true;
      this.hitMarkerHeadshot = true;
      this.hitMarkerBreak = anyBreak;
      this.hitMarkerLayer = anyLayer ?? 'flesh';
      this.sound.playHeadshotDing();
    } else if (anyHit) {
      this.hitMarkerTimer = 0.11;
      this.hitMarkerMaxTimer = 0.11;
      this.hitMarkerKill = false;
      this.hitMarkerCrit = anyCrit;
      this.hitMarkerHeadshot = false;
      this.hitMarkerBreak = anyBreak;
      this.hitMarkerLayer = anyLayer ?? 'flesh';
      this.sound.playHit(anyCrit, anyLayer ?? 'flesh');
    }

    if (this.hunterId === 'jiahao' && w.isAwm) {
      if (shotConnected) {
        if (this.mods.jhGamblerNerve) {
          this.jiahaoPrecisionStacks = Math.min(5, this.jiahaoPrecisionStacks + 1);
        }
        if (this.jiahaoMissStreak > 0) {
          this.jiahaoMissStreak = 0;
          this.emitHud();
        }
      } else {
        this.jiahaoPrecisionStacks = 0;
        this.triggerJiahaoMissC4();
      }
    }

    if (w.ammo <= 0 && w.legendaryId !== 'infinity' && !w.isAwm) {
      this.startReload(true);
    }
  }

  private fireConferenceCallBeams(
    hitPoint: Vec3,
    right: Vec3,
    dmg: number,
    element: ElementId,
    excludeEnemyId: number
  ): void {
    const rgb = ELEMENT_TABLE[element].rgb;
    const span = 12.0;
    const yOffsets = [0, 0.35];
    for (const yOff of yOffsets) {
      for (const dirSign of [1, -1]) {
        const origin: Vec3 = [hitPoint[0], hitPoint[1] + yOff, hitPoint[2]];
        const dir: Vec3 = [right[0] * dirSign, 0, right[2] * dirSign];
        const sweep = raycastCombatShot(origin, dir, span, this.enemies, this.crates);
        this.tracers.push({
          x0: origin[0],
          y0: origin[1],
          z0: origin[2],
          x1: sweep.wallPoint[0],
          y1: sweep.wallPoint[1],
          z1: sweep.wallPoint[2],
          rgb,
          life: 0.18,
          maxLife: 0.18,
          width: 0.048,
        });
        for (const h of sweep.enemyHits) {
          if (h.enemy.dead || !this.enemies.includes(h.enemy) || h.enemy.id === excludeEnemyId) continue;
          this.damageEnemy(h.enemy, dmg, element, false, 1.4, false, true, h.point, false, false, {
            killSource: 'gun',
            weaponLegendaryId: 'conference-call',
          });
        }
      }
    }
  }

  private triggerChronoStasisField(center: Vec3): void {
    this.spawnRing(center[0], Math.max(0.25, center[1] - 0.5), center[2], [0.04, 0.88, 0.96], 6.0);
    this.spawnBurst(center[0], center[1], center[2], [0.04, 0.88, 0.96], 24);
    this.pushText(center[0], center[1] + 1.0, center[2], 'CHRONO STASIS!', '#09C5C1', 19, true, false, undefined, 'callout');
    for (const e of [...this.enemies]) {
      if (e.dead || !this.enemies.includes(e)) continue;
      if (Math.hypot(e.x - center[0], e.y + 1.0 - center[1], e.z - center[2]) <= 6.0 + e.bodyRadius) {
        e.chronoSlowTimer = Math.max(e.chronoSlowTimer, 1.2);
      }
    }
  }

  private triggerRipperHeatSplash(center: Vec3, dmg: number, element: ElementId, excludeId: number): void {
    this.spawnBurst(center[0], center[1], center[2], [1.0, 0.52, 0.12], 10);
    this.spawnRing(center[0], Math.max(0.15, center[1]), center[2], [1.0, 0.52, 0.12], 2.4);
    for (const e of [...this.enemies]) {
      if (e.dead || !this.enemies.includes(e) || e.id === excludeId) continue;
      if (Math.hypot(e.x - center[0], e.y + e.bodyHeight * 0.5 - center[1], e.z - center[2]) <= 2.4 + e.bodyRadius) {
        this.damageEnemy(e, dmg, element, false, 1.2, false, true, undefined, false, false, {
          killSource: 'gun',
        });
      }
    }
  }

  private triggerVaultSeraphSmite(x: number, y: number, z: number): void {
    const pinkRgb: Vec3 = [0.95, 0.64, 0.74];
    const goldRgb: Vec3 = [1.0, 0.8, 0.22];
    this.tracers.push({
      x0: x,
      y0: y + 18,
      z0: z,
      x1: x,
      y1: y,
      z1: z,
      rgb: pinkRgb,
      life: 0.34,
      maxLife: 0.34,
      width: 0.22,
    });
    this.spawnRing(x, y + 0.35, z, pinkRgb, 4.5);
    this.spawnRing(x, y + 0.55, z, goldRgb, 2.9);
    this.spawnBurst(x, y + 1.0, z, pinkRgb, 28);
    this.pushText(x, y + 2.2, z, 'SERAPH SMITE!', '#E298A7', 20, true, false, undefined, 'callout');
    this.sound.playNova();
    const smiteDmg = Math.round((108 + this.wave * 26) * this.mods.damageMult * this.getStyleDamageMult());
    for (const other of [...this.enemies]) {
      if (other.dead || !this.enemies.includes(other)) continue;
      if (Math.hypot(other.x - x, other.y - y, other.z - z) <= 4.5 + other.bodyRadius) {
        this.damageEnemy(other, smiteDmg, 'shock', true, 1.5, false, true, undefined, false, false, {
          killSource: 'skill',
        });
      }
    }
  }

  public triggerElementalReaction(
    enemy: EnemyEntity,
    incomingElement: ElementId,
    baseDamage: number,
    isMeleeOrRailCrit = false
  ): ElementalReactionId | null {
    if (enemy.dead) return null;
    const mayhem = this.getMayhemDef();

    // 1. SHATTER: Cryo + Melee / Rail Crit (baseDamage already carries Style Rank damageMult from triggering hit)
    if (enemy.cryoTimer > 0 && isMeleeOrRailCrit) {
      enemy.cryoTimer = 0;
      const shatterDmg = Math.max(
        18,
        Math.round(baseDamage * 2.4 * 1.45 * this.mods.reactionDamageMult * mayhem.reactionBoost)
      );
      const radius = 4.2 * this.mods.reactionRadiusMult;
      this.spawnRing(enemy.x, enemy.y + 0.9, enemy.z, [0.04, 0.85, 0.96], radius);
      this.spawnBurst(enemy.x, enemy.y + 1.1, enemy.z, [0.35, 0.96, 1.0], 28);
      this.pushText(enemy.x, enemy.y + enemy.headOffsetY + 1.15, enemy.z, 'SHATTER!!', '#09C5C1', 24, true, false, '碎冰斩杀', 'callout');
      this.reactionFlashTimer = 0.35;
      this.reactionFlashColor = '#09C5C1';
      this.sound.playElementalReaction('shatter');
      this.onElementalReactionTriggered('shatter');

      if (!enemy.dead && enemy.flesh + enemy.armor + enemy.shield > 0) {
        this.damageEnemy(enemy, shatterDmg, 'cryo', true, 1.0, false, true, undefined, false, false, {
          suppressReaction: true,
          killSource: 'reaction',
        });
      }
      return 'shatter';
    }

    // 2. MELT: Cryo + Incendiary
    if (
      (enemy.cryoTimer > 0 && incomingElement === 'incendiary') ||
      (enemy.burnTimer > 0 && incomingElement === 'cryo')
    ) {
      enemy.cryoTimer = 0;
      enemy.burnTimer = 0;
      const radius = 5.2 * this.mods.reactionRadiusMult;
      const meltDmg = Math.max(
        24,
        Math.round(baseDamage * 1.75 * 1.45 * this.mods.reactionDamageMult * mayhem.reactionBoost)
      );
      this.spawnRing(enemy.x, enemy.y + 0.5, enemy.z, [1.0, 0.42, 0.15], radius);
      this.spawnRing(enemy.x, enemy.y + 0.8, enemy.z, [0.04, 0.77, 0.76], radius * 0.72);
      this.spawnBurst(enemy.x, enemy.y + 1.0, enemy.z, [1.0, 0.52, 0.14], 18);
      this.spawnBurst(enemy.x, enemy.y + 1.0, enemy.z, [0.04, 0.82, 0.86], 14);
      this.pushText(enemy.x, enemy.y + enemy.headOffsetY + 1.15, enemy.z, 'MELT!!', '#FF7833', 24, true, false, '融化核爆', 'callout');
      this.reactionFlashTimer = 0.42;
      this.reactionFlashColor = '#FF7833';
      this.sound.playElementalReaction('melt');
      this.onElementalReactionTriggered('melt');

      const cx = enemy.x;
      const cy = enemy.y + 0.8;
      const cz = enemy.z;
      for (const other of [...this.enemies]) {
        if (other.dead || !this.enemies.includes(other)) continue;
        if (other.id === enemy.id && other.flesh + other.armor + other.shield <= 0) continue;
        const d = Math.hypot(other.x - cx, other.y + other.bodyHeight * 0.5 - cy, other.z - cz);
        if (d <= radius + other.bodyRadius) {
          this.damageEnemy(other, meltDmg, 'incendiary', true, 1.0, false, true, undefined, false, false, {
            suppressReaction: true,
            killSource: 'reaction',
          });
        }
      }
      return 'melt';
    }

    // 3. OVERLOAD: Shock + Corrosive
    if (
      (enemy.shockTimer > 0 && incomingElement === 'corrosive') ||
      (enemy.corrodeTimer > 0 && incomingElement === 'shock')
    ) {
      enemy.shockTimer = 0;
      enemy.corrodeTimer = 0;
      const radius = 9.0 * this.mods.reactionRadiusMult;
      const overloadDmg = Math.max(
        22,
        Math.round(baseDamage * 1.45 * 1.45 * this.mods.reactionDamageMult * mayhem.reactionBoost)
      );
      const zigRgb: Vec3 = [0.18, 0.95, 0.52];
      this.spawnRing(enemy.x, enemy.y + 0.6, enemy.z, zigRgb, radius * 0.55);
      this.spawnBurst(enemy.x, enemy.y + 1.0, enemy.z, [0.0, 0.92, 0.78], 26);
      this.pushText(enemy.x, enemy.y + enemy.headOffsetY + 1.15, enemy.z, 'OVERLOAD!!', '#3EC427', 24, true, false, '超载连锁', 'callout');
      this.reactionFlashTimer = 0.38;
      this.reactionFlashColor = '#3EC427';
      this.sound.playElementalReaction('overload');
      this.onElementalReactionTriggered('overload');

      let prevPos: Vec3 = [enemy.x, enemy.y + enemy.bodyHeight * 0.65, enemy.z];
      if (!enemy.dead && enemy.flesh + enemy.armor + enemy.shield > 0) {
        this.damageEnemy(enemy, overloadDmg, 'shock', true, 1.0, false, true, undefined, false, false, {
          suppressReaction: true,
          killSource: 'reaction',
        });
      }

      const visited = new Set<number>([enemy.id]);
      for (let hop = 0; hop < 3; hop++) {
        let nearest: EnemyEntity | null = null;
        let bestDist = radius;
        for (const cand of [...this.enemies]) {
          if (cand.dead || !this.enemies.includes(cand) || visited.has(cand.id)) continue;
          const d = Math.hypot(cand.x - prevPos[0], cand.y + 0.8 - prevPos[1], cand.z - prevPos[2]);
          if (d <= bestDist) {
            bestDist = d;
            nearest = cand;
          }
        }
        if (!nearest) break;
        visited.add(nearest.id);
        const nextPos: Vec3 = [nearest.x, nearest.y + nearest.bodyHeight * 0.65, nearest.z];
        const midPos: Vec3 = [
          (prevPos[0] + nextPos[0]) * 0.5 + (Math.random() - 0.5) * 0.8,
          (prevPos[1] + nextPos[1]) * 0.5 + 0.45,
          (prevPos[2] + nextPos[2]) * 0.5 + (Math.random() - 0.5) * 0.8,
        ];
        this.tracers.push({
          x0: prevPos[0],
          y0: prevPos[1],
          z0: prevPos[2],
          x1: midPos[0],
          y1: midPos[1],
          z1: midPos[2],
          rgb: zigRgb,
          life: 0.22,
          maxLife: 0.22,
          width: 0.044,
        });
        this.tracers.push({
          x0: midPos[0],
          y0: midPos[1],
          z0: midPos[2],
          x1: nextPos[0],
          y1: nextPos[1],
          z1: nextPos[2],
          rgb: [0.0, 0.88, 1.0],
          life: 0.22,
          maxLife: 0.22,
          width: 0.044,
        });
        this.damageEnemy(nearest, overloadDmg, 'shock', true, 1.0, false, true, nextPos, false, false, {
          suppressReaction: true,
          killSource: 'reaction',
        });
        prevPos = nextPos;
      }
      return 'overload';
    }

    return null;
  }

  private onElementalReactionTriggered(kind: ElementalReactionId): void {
    this.runReactions += 1;
    const col = kind === 'melt' ? '#FF7833' : kind === 'overload' ? '#3EC427' : '#09C5C1';
    const label = kind === 'melt' ? '融化核爆!' : kind === 'overload' ? '超载连锁!' : '碎冰斩杀!';
    this.addStylePoints(`reaction-${kind}`, label, 24, col);
    this.advanceWaveContract('reactions', 1);
    this.evaluateAchievements();
  }

  private triggerBossPhase2(boss: EnemyEntity): void {
    boss.phase2Triggered = true;
    boss.shieldInvuln = true;
    boss.shield = Math.max(boss.shield, Math.round(boss.maxShield * 0.65));
    boss.laserCooldown = 3.2;

    const crystalHp = Math.round((260 + this.wave * 65) * (this.gameMode === 'arena' ? 1 : 1 + (this.worldTier - 1) * 0.35));
    const spots = this.getArena().crystalSpots;
    this.bossCrystals = spots.map((pos) => ({
      id: this.nextEntityId++,
      x: pos[0],
      y: pos[1],
      z: pos[2],
      radius: 0.98,
      hp: crystalHp,
      maxHp: crystalHp,
      flash: 1.0,
      active: true,
    }));

    this.sound.playNova();
    this.shakeMag = Math.max(this.shakeMag, 1.2);
    this.spawnRing(boss.x, boss.y + 1.2, boss.z, [0.0, 0.86, 1.0], 14);
    this.spawnRing(boss.x, boss.y + 1.8, boss.z, [1.0, 0.78, 0.1], 10);
    const phaseBanner =
      this.gameMode === 'sky-islands'
        ? `⚠ 天空巨像二阶段 · 击碎 ${spots.length} 枚护盾水晶!`
        : this.arenaId === 'train-orbital'
          ? `⚠ 轨道执政官二阶段 · 击碎 ${spots.length} 枚磁浮水晶!`
          : this.gameMode === 'train-heist'
            ? `⚠ 车头 Boss 二阶段 · 击碎 ${spots.length} 枚护盾水晶!`
            : '⚠ BOSS 二阶段 · 击碎 2 枚护盾水晶!';
    this.showBanner(phaseBanner, '#00D2FF', 2.4);
    this.emitHud();
  }

  private shatterBossCrystal(cr: BossCrystal3D): void {
    if (!cr.active) return;
    cr.active = false;
    cr.hp = 0;
    this.sound.playCrystalShatter();
    this.shakeMag = Math.max(this.shakeMag, 0.85);
    this.spawnRing(cr.x, cr.y, cr.z, [0.0, 0.9, 1.0], 6.0);
    this.spawnBurst(cr.x, cr.y, cr.z, [0.25, 0.95, 1.0], 32);
    this.pushText(cr.x, cr.y + 1.0, cr.z, '水晶击碎!', '#00D2FF', 22, true, false, undefined, 'callout');

    const remaining = this.bossCrystals.filter((c) => c.active && c.hp > 0).length;
    if (remaining === 0) {
      this.bossCrystals = [];
      this.bossCrystalsBrokenThisBoss = true;
      this.bossLaser = null;
      const boss = this.enemies.find((e) => (e.kind === 'boss' || e.kind === 'archon') && !e.dead);
      if (boss) {
        boss.shieldInvuln = false;
        boss.stunTimer = 3.5;
        boss.state = 'stunned';
        this.spawnRing(boss.x, boss.y + 1.2, boss.z, [1.0, 0.78, 0.1], 12);
        this.spawnBurst(boss.x, boss.y + 2.0, boss.z, [0.0, 0.88, 1.0], 36);
      }
      this.addStylePoints('crystal-break', '护盾瓦解!', 30, '#00D2FF');
      const bossLabel =
        this.arenaId === 'train-orbital'
          ? '轨道执政官'
          : boss?.kind === 'archon'
            ? '天空巨像'
            : this.gameMode === 'train-heist'
              ? '车头 Boss'
              : '时间守护者';
      this.showBanner(`★ 水晶全破 · ${bossLabel}陷入 3.5s 瘫痪!`, '#FFB900', 2.4);
      this.emitHud();
    }
  }

  private handleCrateDestroyed(c: SupplyCrate3D): void {
    const idx = this.crates.indexOf(c);
    if (idx >= 0) this.crates.splice(idx, 1);
    this.sound.playLayerBreak('armor');
    this.spawnBurst(c.x, c.y + 0.6, c.z, [0.0, 0.82, 1.0], 18);
    this.spawnRing(c.x, c.y + 0.2, c.z, [0.0, 0.82, 1.0], 3.2);
    if (!this.ffylActive) {
      if (!this.mods.shieldLockedZero) {
        this.shield = Math.min(this.maxShield, this.shield + Math.round(this.maxShield * 0.45));
      }
      this.hp = Math.min(this.maxHp, this.hp + 20);
    }
    const active = this.getActiveWeapon();
    if (active) {
      active.ammo = active.magSize;
    }
    this.reloading = false;
    this.activeReload.active = false;
    this.grenadeCooldown = Math.max(0, this.grenadeCooldown - 2.0);
    this.pushText(c.x, c.y + 1.4, c.z, '+护盾 +满弹匣 -2s雷', '#00D2FF', 18, true, false);
  }

  public damageEnemy(
    e: EnemyEntity,
    baseDamage: number,
    element: ElementId,
    isCrit: boolean,
    critMult: number,
    isHeadshot = false,
    suppressHitAudio = false,
    impactPos?: Vec3,
    suppressFloatingText = false,
    isBackstab = false,
    opts?: DamageOpts
  ): {
    dealt: number;
    killed: boolean;
    multiplier: number;
    layer: 'shield' | 'armor' | 'flesh';
    broken: 'shield' | 'armor' | 'flesh' | null;
  } {
    if (e.dead) {
      return { dealt: 0, killed: false, multiplier: 1, layer: 'flesh', broken: null };
    }

    // Boss / Sky Archon Phase 2 Crystal Shield Invulnerability
    if ((e.kind === 'boss' || e.kind === 'archon') && e.shieldInvuln) {
      const sp = impactPos ?? [e.x, e.y + 2.2, e.z];
      this.spawnBurst(sp[0], sp[1], sp[2], [0.0, 0.88, 1.0], 6);
      if (!suppressFloatingText && this.bossInvulnTextCooldown <= 0) {
        this.bossInvulnTextCooldown = 0.45;
        this.pushText(e.x, e.y + e.headOffsetY + 0.8, e.z, '护盾无敌! 击碎水晶!', '#00D2FF', 17, true, false, undefined, 'status');
      }
      return { dealt: 0, killed: false, multiplier: 0, layer: 'shield', broken: null };
    }

    const layer: 'shield' | 'armor' | 'flesh' =
      e.shield > 0 ? 'shield' : e.armor > 0 ? 'armor' : 'flesh';
    const mult = computeElementalMultiplier(element, layer);
    const elemBoost = element === 'kinetic' ? 1 : this.mods.elementBonus;
    const cryoBonus = e.cryoTimer > 0 && isCrit ? 1.25 : 1;
    const bodyMult = !isHeadshot ? this.mods.bodyDamageMult : 1;
    const stunBonus = e.state === 'stunned' ? 1.5 : 1;
    const blindBonus = (e.blindTimer ?? 0) > 0 ? 1.2 : 1;
    // V13 Matrix Tesseract Modular Armor Core Modifier: 75% DR while any shield cube lives; 2.5x exposed weakpoint when all 8 cubes shattered!
    let tesseractCoreMult = 1.0;
    if (e.kind === 'tesseract' && e.modularParts) {
      const aliveParts = e.modularParts.filter((p) => p.alive);
      const shieldParts = aliveParts.filter((p) => p.kind === 'shield');
      if (shieldParts.length > 0) {
        tesseractCoreMult = 0.25;
        if (!suppressFloatingText && this.bossInvulnTextCooldown <= 0) {
          this.bossInvulnTextCooldown = 0.7;
          this.pushText(e.x, e.y + e.headOffsetY + 1.1, e.z, '🛡 护盾块减伤 75%! 先打蓝色魔方!', '#00E5FF', 16, true, false, undefined, 'status');
        }
      } else if (aliveParts.length === 0) {
        tesseractCoreMult = 2.5;
      }
    }
    const total = Math.max(
      1,
      Math.round(
        baseDamage *
          mult *
          elemBoost *
          bodyMult *
          stunBonus *
          blindBonus *
          tesseractCoreMult *
          (isCrit ? critMult * cryoBonus : 1)
      )
    );

    let rem = total;
    let broken: 'shield' | 'armor' | 'flesh' | null = null;
    let brokeShield = false;
    let brokeArmor = false;

    if (e.shield > 0 && rem > 0) {
      if (rem >= e.shield) {
        rem -= e.shield;
        e.shield = 0;
        broken = 'shield';
        brokeShield = true;
      } else {
        e.shield -= rem;
        rem = 0;
      }
    }
    if (e.shield === 0 && e.armor > 0 && rem > 0) {
      if (rem >= e.armor) {
        rem -= e.armor;
        e.armor = 0;
        broken = 'armor';
        brokeArmor = true;
      } else {
        e.armor -= rem;
        rem = 0;
      }
    }
    if (e.shield === 0 && e.armor === 0 && e.flesh > 0 && rem > 0) {
      if (rem >= e.flesh) {
        e.flesh = 0;
        broken = 'flesh';
      } else {
        e.flesh -= rem;
      }
    }

    e.hitFlash = 0.13;

    // Check Boss Phase 2 / Crimson Archon Overdrive transition (< 50% total HP once per boss)
    if ((e.kind === 'boss' || e.kind === 'archon') && !e.phase2Triggered) {
      const remTotal = e.shield + e.armor + e.flesh;
      const maxTotal = Math.max(1, e.maxShield + e.maxArmor + e.maxFlesh);
      if (remTotal > 0 && remTotal <= maxTotal * 0.5) {
        if (e.kind === 'boss' || (e.kind === 'archon' && (this.gameMode === 'sky-islands' || this.arenaId === 'train-orbital'))) {
          this.triggerBossPhase2(e);
        } else {
          e.phase2Triggered = true;
          this.sound.playNova();
          this.shakeMag = Math.max(this.shakeMag, 1.15);
          this.spawnRing(e.x, e.y + 1.2, e.z, [1.0, 0.24, 0.22], 14);
          this.spawnRing(e.x, e.y + 1.8, e.z, [1.0, 0.78, 0.1], 10);
          this.showBanner('🔥 猩红执政官进入超载二阶段！陨石天罚与飞弹齐射加倍！', '#FF3B30', 3.4);
          this.emitHud();
        }
      }
    }

    // Check Elemental Reactions BEFORE overwriting status primers
    let reaction: ElementalReactionId | null = null;
    if (!opts?.suppressReaction) {
      reaction = this.triggerElementalReaction(e, element, total, Boolean(opts?.isMeleeOrRailCrit));
    }

    // Elemental status primers (if not consumed by a reaction)
    if (!e.dead && reaction === null) {
      if (element === 'cryo') {
        e.cryoTimer = Math.max(e.cryoTimer, 3.0);
      } else if (element === 'shock') {
        e.shockTimer = Math.max(e.shockTimer, 4.0);
      } else if (element === 'incendiary') {
        e.burnTimer = Math.max(e.burnTimer, 3.0);
        e.burnDps = Math.max(e.burnDps, Math.round(total * (layer === 'flesh' ? 0.24 : 0.1)));
      } else if (element === 'corrosive') {
        e.corrodeTimer = Math.max(e.corrodeTimer, 3.0);
        e.corrodeDps = Math.max(e.corrodeDps, Math.round(total * (layer === 'armor' ? 0.25 : 0.1)));
      }
    }

    if (!suppressFloatingText) {
      this.pushDamageNumber(e, total, element, layer, mult, isCrit, isHeadshot, impactPos, 1, isBackstab);
      this.recordTargetDamageAccum(e, total, layer, isCrit, isHeadshot);
    }

    if (isHeadshot && this.isAirborne() && opts?.killSource !== 'dot') {
      this.emitChipTrigger('on-air-headshot', impactPos ?? [e.x, e.y + e.headOffsetY, e.z]);
    }

    const killed = e.dead || (e.flesh <= 0 && e.armor <= 0 && e.shield <= 0);

    const isBgDot = opts?.killSource === 'dot';
    const hasPriorityKillSfx =
      killed &&
      (isHeadshot ||
        opts?.killSource === 'melee' ||
        opts?.killSource === 'grenade' ||
        opts?.killSource === 'tediore' ||
        opts?.isExplosive ||
        opts?.weaponLegendaryId === 'norfleet');
    if (brokeShield) {
      if (!isBgDot) {
        this.hitMarkerBreak = 'shield';
        if (!isHeadshot && !suppressHitAudio) this.hitMarkerHeadshot = false;
        if (!hasPriorityKillSfx) {
          this.emitComicSfx(e.x, e.y + e.headOffsetY + 0.65, e.z, '碎!', '#52E5FF');
        }
      }
      this.hitstopTimer = Math.max(this.hitstopTimer, 0.018);
      this.sound.playLayerBreak('shield');
      this.spawnRing(e.x, e.y + 1.0, e.z, [0.0, 0.82, 1.0], e.bodyRadius + 2.0);
      this.pushText(e.x, e.y + e.headOffsetY + 0.92, e.z, '破盾!', '#00D2FF', 16, true, false, undefined, 'status');
      if (element === 'shock') {
        this.novaCooldown = Math.max(0, this.novaCooldown - 2.0);
        for (const other of [...this.enemies]) {
          if (other.dead || !this.enemies.includes(other)) continue;
          if (Math.hypot(other.x - e.x, other.y - e.y, other.z - e.z) <= 3.5 + other.bodyRadius) {
            other.chronoSlowTimer = Math.max(other.chronoSlowTimer, 0.9);
          }
        }
        this.addStylePoints('elem-break', '电击破盾!', 14, '#00D2FF');
      }
      if (e.eliteAffix === 'cryo-nova' && !killed) {
        this.triggerCryoNovaElite(e);
      }
    }
    if (brokeArmor) {
      if (!isBgDot) {
        this.hitMarkerBreak = 'armor';
        if (!isHeadshot && !suppressHitAudio) this.hitMarkerHeadshot = false;
        if (!hasPriorityKillSfx) {
          this.emitComicSfx(e.x, e.y + e.headOffsetY + 0.65, e.z, '碎!', '#52E5FF');
        }
      }
      this.hitstopTimer = Math.max(this.hitstopTimer, 0.018);
      this.sound.playLayerBreak('armor');
      this.spawnRing(e.x, e.y + 1.0, e.z, [0.96, 0.82, 0.25], e.bodyRadius + 2.0);
      this.pushText(e.x, e.y + e.headOffsetY + 0.92, e.z, '破甲!', '#F4D03F', 16, true, false, undefined, 'status');
      if (element === 'corrosive') {
        this.novaCooldown = Math.max(0, this.novaCooldown - 2.0);
        for (const other of [...this.enemies]) {
          if (other.dead || !this.enemies.includes(other)) continue;
          if (Math.hypot(other.x - e.x, other.y - e.y, other.z - e.z) <= 3.5 + other.bodyRadius) {
            other.chronoSlowTimer = Math.max(other.chronoSlowTimer, 0.9);
          }
        }
        this.addStylePoints('elem-break', '强酸融甲!', 14, '#3EC427');
      }
    }

    if (killed && !e.dead) {
      if (isHeadshot) this.headshots += 1;
      this.handleEnemyKilled(e, {
        isHeadshot,
        isBackstab,
        killSource: opts?.killSource ?? 'gun',
        weaponLegendaryId: opts?.weaponLegendaryId,
        weaponArchetype: opts?.weaponArchetype,
        isExecute: opts?.isExecute,
        isHeavyMelee: opts?.isHeavyMelee,
        isExplosive: opts?.isExplosive,
      });
    } else if (!killed && !suppressHitAudio) {
      if (isHeadshot) this.sound.playHeadshotDing();
      else this.sound.playHit(isCrit, layer);
    }

    return { dealt: total, killed, multiplier: mult, layer, broken };
  }

  private pushDamageNumber(
    e: EnemyEntity,
    total: number,
    element: ElementId,
    layer: 'shield' | 'armor' | 'flesh',
    mult: number,
    isCrit: boolean,
    isHeadshot: boolean,
    impactPos?: Vec3,
    pelletCount = 1,
    isBackstab = false
  ): void {
    const elemMeta = ELEMENT_TABLE[element];
    const right = cameraRight(this.yaw);
    const fanSlots = [-0.95, 0.95, -0.42, 0.42, 0.0];
    const fanSign = fanSlots[this.dmgFanCursor % fanSlots.length];
    this.dmgFanCursor = (this.dmgFanCursor + 1) % 500;

    const baseX = impactPos ? impactPos[0] : e.x;
    const baseY = (impactPos ? impactPos[1] : e.y + e.headOffsetY) + 0.28;
    const baseZ = impactPos ? impactPos[2] : e.z;
    const lateral = fanSign * (isHeadshot ? 0.26 : 0.34);

    const effTag: 'super' | 'resist' | 'normal' =
      mult >= 1.4 ? 'super' : mult <= 0.85 ? 'resist' : 'normal';

    const dmgCol =
      isHeadshot || isCrit
        ? '#FFB900'
        : layer === 'shield'
          ? '#00D2FF'
          : layer === 'armor'
            ? '#F4D03F'
            : element === 'kinetic'
              ? '#FFF8F0'
              : elemMeta.hex;

    if (this.floatingTexts.length > 36) this.floatingTexts.shift();
    this.floatingTexts.push({
      x: baseX + right[0] * lateral,
      y: baseY,
      z: baseZ + right[2] * lateral,
      vx: right[0] * (fanSign * 1.45) + (Math.random() - 0.5) * 0.25,
      vy: isHeadshot ? 3.35 : isCrit ? 2.75 : 2.1,
      vz: right[2] * (fanSign * 1.45) + (Math.random() - 0.5) * 0.25,
      text: String(total),
      color: dmgCol,
      size: isHeadshot ? 23 : isCrit ? 19 : effTag === 'resist' ? 13 : 15,
      life: isHeadshot ? 0.85 : isCrit ? 0.72 : 0.56,
      maxLife: isHeadshot ? 0.85 : isCrit ? 0.72 : 0.56,
      isCrit,
      isHeadshot,
      kind: 'damage',
      hitLayer: layer,
      effTag,
      pelletCount,
      isBackstab,
    });
  }

  private recordTargetDamageAccum(
    e: EnemyEntity,
    dealt: number,
    layer: 'shield' | 'armor' | 'flesh',
    isCrit: boolean,
    isHeadshot: boolean
  ): void {
    const existing = this.targetDamageAccumMap.get(e.id);
    const ax = e.x;
    const ay = e.y + e.headOffsetY + e.headRadius + 0.62;
    const az = e.z;
    if (existing) {
      existing.total += dealt;
      existing.hits += 1;
      existing.x = ax;
      existing.y = ay;
      existing.z = az;
      existing.layer = layer;
      existing.hadCrit = existing.hadCrit || isCrit;
      existing.hadHeadshot = existing.hadHeadshot || isHeadshot;
      existing.pulseTimer = 0.16;
      existing.life = 1.2;
      existing.maxLife = 1.2;
    } else {
      this.targetDamageAccumMap.set(e.id, {
        enemyId: e.id,
        x: ax,
        y: ay,
        z: az,
        total: dealt,
        hits: 1,
        layer,
        hadCrit: isCrit,
        hadHeadshot: isHeadshot,
        pulseTimer: 0.16,
        life: 1.2,
        maxLife: 1.2,
      });
    }
  }

  private computeStyleRank(score: number): StyleRankId {
    let best: StyleRankId = 'D';
    for (const rank of STYLE_RANK_ORDER) {
      if (score >= STYLE_RANK_META[rank].threshold) {
        best = rank;
      }
    }
    return best;
  }

  private addStylePoints(kind: string, label: string, basePts: number, color: string): void {
    if (kind === this.styleLastEventKind) {
      this.styleSameKindStreak += 1;
    } else {
      this.styleLastEventKind = kind;
      this.styleSameKindStreak = 0;
    }
    const damping = Math.max(0.35, 1 - this.styleSameKindStreak * 0.2);
    const pts = Math.max(2, Math.round(basePts * damping));
    const prevRank = this.styleRank;
    this.styleScore = clamp(this.styleScore + pts, 0, 260);
    this.styleRank = this.computeStyleRank(this.styleScore);

    this.styleEvents.unshift({ label, points: pts, color, life: 2.6 });
    if (this.styleEvents.length > 4) {
      this.styleEvents.length = 4;
    }

    const prevIdx = STYLE_RANK_ORDER.indexOf(prevRank);
    const curIdx = STYLE_RANK_ORDER.indexOf(this.styleRank);
    if (curIdx > prevIdx) {
      this.styleRankPop = 1.0;
      this.sound.playStyleRankUp();
      if (curIdx > STYLE_RANK_ORDER.indexOf(this.maxStyleRankRun)) {
        this.maxStyleRankRun = this.styleRank;
      }
      if (curIdx > STYLE_RANK_ORDER.indexOf(this.meta.highestStyleRank)) {
        this.meta.highestStyleRank = this.styleRank;
        this.persistMeta();
      }
      if (this.styleRank === 'SSS') {
        if (!this.sssQuipPlayedThisRun) {
          this.sssQuipPlayedThisRun = true;
          this.triggerComicCallout('styleSSS');
        }
        this.evaluateAchievements();
      }
    }
  }

  private getStyleMeterPct(): number {
    const curIdx = STYLE_RANK_ORDER.indexOf(this.styleRank);
    if (curIdx >= STYLE_RANK_ORDER.length - 1) {
      return clamp((this.styleScore - STYLE_RANK_META.SSS.threshold) / 45, 0.35, 1);
    }
    const curT = STYLE_RANK_META[this.styleRank].threshold;
    const nextRank = STYLE_RANK_ORDER[curIdx + 1];
    const nextT = STYLE_RANK_META[nextRank].threshold;
    return clamp((this.styleScore - curT) / Math.max(1, nextT - curT), 0, 1);
  }

  private handleEnemyKilled(e: EnemyEntity, ctx: KillContext = {}): void {
    // Pitfall #1 safeguard: strictly idempotent kill guard
    if (e.dead) return;
    e.dead = true;
    const idx = this.enemies.indexOf(e);
    if (idx >= 0) this.enemies.splice(idx, 1);

    const mayhem = this.getMayhemDef();
    this.kills += 1;
    this.combo += 1;
    this.comboTimer = 4.2;
    const comboMult = 1 + Math.min(2.5, this.combo * 0.08);
    const styleMult = STYLE_RANK_META[this.styleRank].scoreMult;
    this.score += Math.round(e.scoreValue * comboMult * styleMult * mayhem.scoreMult);
    if (this.score > this.bestScore) {
      this.bestScore = this.score;
      if (typeof window !== 'undefined') {
        try {
          window.localStorage.setItem(BEST_SCORE_KEY, String(this.bestScore));
        } catch {
          // Ignore
        }
      }
    }

    // Style & Wave Contract tracking
    let awardedSpecialStyle = false;
    if (this.isAirborne()) {
      this.advanceWaveContract('aerial-kills', 1);
      if (this.grappleAirKillWindow > 0) {
        this.runGrappleAirKills += 1;
        this.addStylePoints('grapple-air-kill', '飞索空战!', 28, '#00D2FF');
        if (this.hunterId !== 'jiahao') {
          this.triggerComicCallout('grappleAirKill');
        }
      } else {
        this.addStylePoints('aerial-kill', '空战狙杀!', 24, '#00D2FF');
      }
      awardedSpecialStyle = true;
    }
    if (this.isSliding || this.slideJumpBoostTimer > 0) {
      this.addStylePoints('slide-kill', '滑铲斩杀!', 22, '#FF7833');
      awardedSpecialStyle = true;
    }
    if (ctx.isHeadshot) {
      this.addStylePoints('headshot-kill', '爆头击杀!', 18, '#FFB900');
      this.advanceWaveContract('headshots', 1);
      awardedSpecialStyle = true;
    }
    if (ctx.killSource === 'grenade') {
      this.addStylePoints('grenade-kill', '战术爆破!', 20, '#B66CFF');
      awardedSpecialStyle = true;
    } else if (ctx.killSource === 'tediore') {
      this.addStylePoints('tediore-kill', '抛枪爆破!', 22, '#FF7833');
      awardedSpecialStyle = true;
    } else if (ctx.killSource === 'coin') {
      awardedSpecialStyle = true;
    } else if (ctx.killSource === 'parry') {
      this.addStylePoints('parry-kill', '弹反斩杀!', 26, '#FFB900');
      awardedSpecialStyle = true;
    } else if (ctx.killSource === 'melee') {
      this.advanceWaveContract('melee-kills', 1);
      if (!ctx.isBackstab && !ctx.isExecute) {
        this.addStylePoints('melee-kill', '近战处决!', 18, '#E298A7');
      }
      awardedSpecialStyle = true;
    }
    if (!awardedSpecialStyle) {
      this.addStylePoints('kill', '击杀', 10, '#EAEAEA');
    }

    // V9 Adrenaline Rush & V13 Vertical Escape Tower 10s Dopamine kill timer extension
    if (this.waveMode === 'adrenaline') {
      const isTower = this.gameMode === 'vertical-tower';
      const maxCap = isTower ? TOWER_ADRENALINE_MAX_SEC : this.adrenalineMaxTimer;
      const ext = isTower
        ? ctx.isHeadshot || ctx.isExecute || ctx.killSource === 'parry' || ctx.killSource === 'skill'
          ? 3.5
          : 2.5
        : ctx.isHeadshot || ctx.isExecute || ctx.killSource === 'parry' || ctx.killSource === 'coin'
          ? 4.5
          : 2.8;
      this.adrenalineTimer = Math.min(maxCap, this.adrenalineTimer + ext);
    }

    // V13 Horde Bonk 3D: Drop magnetic XP gem at kill location
    if (this.gameMode === 'horde-bonk') {
      const xpVal =
        e.kind === 'tesseract'
          ? 120
          : e.kind === 'archon' || e.kind === 'boss'
            ? 85
            : e.eliteAffix
              ? 38
              : e.kind === 'loader'
                ? 24
                : 14;
      this.spawnXpGem(e.x, Math.max(0.25, e.y + 0.3), e.z, xpVal, xpVal >= 38);
    }

    // Daedalus manufacturer perk: kills auto-refill 30% mag + 2.5s +18% fire rate pulse!
    if (!this.isKnifeActive()) {
      const activeW = this.getActiveWeapon();
      if (activeW && activeW.manufacturer === 'daedalus') {
        const refill = Math.max(1, Math.round(activeW.magSize * 0.3));
        activeW.ammo = Math.min(activeW.magSize, activeW.ammo + refill);
        this.daedalusBuffTimer = 2.5;
      }
      if (
        ctx.weaponLegendaryId === 'anarchy' ||
        (activeW && activeW.legendaryId === 'anarchy')
      ) {
        this.anarchyStacks = Math.min(10, this.anarchyStacks + 1);
      }
    }

    // RIFT Blade Storm kill extension (+0.5s, cap +3.0s)
    if (this.isActionSkillActiveFor('rift-blade-storm') && this.actionSkillExtended < 3.0) {
      const ext = Math.min(0.5, 3.0 - this.actionSkillExtended);
      this.actionSkillRemaining += ext;
      this.actionSkillExtended += ext;
    }

    // Vamp Siphon / Blood Pact heal on kill
    if ((this.mods.vampHealHp > 0 || this.mods.vampHealShield > 0) && !this.ffylActive) {
      this.hp = Math.min(this.maxHp, this.hp + this.mods.vampHealHp);
      if (!this.mods.shieldLockedZero) {
        this.shield = Math.min(this.maxShield, this.shield + this.mods.vampHealShield);
      }
    }

    // Iconic Borderlands SECOND WIND revival on genuine player kill!
    if (this.ffylActive && !this.inFootSelfC4Detonation) {
      this.triggerSecondWind();
    }

    // V12.2/V12.4 Hunter Jiahao: Kill refreshes Jet & Tactical Strobe, grants AWM evolution XP, aerial kill heal & Cantonese radio voice!
    if (this.hunterId === 'jiahao' && !this.inFootSelfC4Detonation) {
      this.novaCooldown = 0;
      this.dashCooldown = 0;
      const strobeWasCooling = this.jiahaoStrobeCooldown > 0.05;
      this.jiahaoStrobeCooldown = 0;
      if (strobeWasCooling) {
        this.sound.playJiahaoStrobeReady();
        this.pushText(e.x, e.y + e.headOffsetY + 0.96, e.z, '⚡ 爆闪重置!', '#8CF6FF', 16, true, false, undefined, 'status');
      }
      const inAirOrJet = this.isAirborne() || this.jiahaoJetBoostTimer > 0 || this.jiahaoJetStallTimer > 0;
      if (inAirOrJet && !this.ffylActive && (this.mods.jhAirKillHealHp > 0 || this.mods.jhAirKillHealShield > 0)) {
        this.hp = Math.min(this.maxHp, this.hp + this.mods.jhAirKillHealHp);
        if (!this.mods.shieldLockedZero) {
          this.shield = Math.min(this.maxShield, this.shield + this.mods.jhAirKillHealShield);
        }
      }
      const killXp =
        12 +
        (ctx.isHeadshot ? 10 : 0) +
        (inAirOrJet || this.jiahaoKineticBoostTimer > 0 ? 12 : 0) +
        (e.eliteAffix ? 18 : 0) +
        (e.kind === 'boss' || e.kind === 'archon' ? 50 : 0);
      this.grantJiahaoAwmXp(killXp, ctx.isHeadshot ? '爆头狙杀' : '精准狙杀');
      const isWipe =
        e.kind === 'boss' ||
        e.kind === 'archon' ||
        (this.gameMode === 'speedrun' && this.enemies.length === 0) ||
        (this.gameMode === 'arena' &&
          this.enemies.length === 0 &&
          this.spawnQueue.length === 0 &&
          this.riftPylons.every((p) => !p.active || p.hp <= 0)) ||
        (this.gameMode !== 'arena' && this.gameMode !== 'speedrun' && this.enemies.length === 0);
      if (isWipe) {
        this.sound.playJiahaoVoice('wipe');
        this.setJiahaoCallout('我从来都唔会输', 3.2);
      } else {
        this.sound.playJiahaoVoice('kill');
        this.setJiahaoCallout('你不行，下一个', 2.6);
      }
    }

    this.sound.playLayerBreak('flesh');
    this.sound.playKillConfirm(this.combo);
    this.killFlashTimer = 0.22;
    this.hitMarkerKill = true;
    this.hitMarkerCrit = true;
    this.hitMarkerHeadshot = Boolean(ctx.isHeadshot);
    this.hitMarkerTimer = Math.max(this.hitMarkerTimer, 0.22);
    this.hitMarkerMaxTimer = Math.max(this.hitMarkerMaxTimer, this.hitMarkerTimer);

    // V12.1 16ms Kill Impact Frame (Headshot Kill or Melee Backstab/Heavy Kill)
    if (ctx.isHeadshot || (ctx.killSource === 'melee' && (ctx.isBackstab || ctx.isHeavyMelee))) {
      this.triggerImpactFrame(e.id, e);
    }

    // V12.1 3D Comic Onomatopoeia (rate-limited >= 0.14s, max 2 concurrent)
    if (
      ctx.killSource === 'grenade' ||
      ctx.killSource === 'tediore' ||
      ctx.isExplosive ||
      ctx.weaponLegendaryId === 'norfleet'
    ) {
      this.emitComicSfx(e.x, e.y + e.headOffsetY + 0.55, e.z, '轰!', '#FF7A2F');
    } else if (ctx.killSource === 'melee') {
      this.emitComicSfx(e.x, e.y + e.headOffsetY + 0.55, e.z, '嚓!', '#FF4D6D');
    } else if (ctx.isHeadshot || ctx.weaponArchetype === 'scatter' || ctx.weaponArchetype === 'rail') {
      this.emitComicSfx(e.x, e.y + e.headOffsetY + 0.55, e.z, '砰!', '#FFE14D');
    }

    if (this.combo >= 2) {
      this.sound.playKillStreak(this.combo);
      if (this.killBroadcastEnabled) {
        if (this.combo === 2) {
          this.showBanner('⚡ DOUBLE KILL! 双杀! ×2', '#00D2FF', 1.65);
        } else if (this.combo === 3) {
          this.showBanner('🔥 TRIPLE KILL! 三连杀! ×3', '#F4D03F', 1.85);
        } else if (this.combo === 4) {
          this.showBanner('💥 MEGA KILL! 四杀暴走! ×4', '#FF7833', 2.0);
        } else if (this.combo === 5) {
          this.showBanner('★ ULTRA KILL! 五杀主宰! ×5', '#AE4FCE', 2.1);
        } else {
          this.showBanner(`♛ VAULT GODLIKE! 秘藏超神 ×${this.combo}!`, '#FFB900', 2.2);
        }
      }
    }
    if (e.kind === 'boss' || e.kind === 'archon') {
      this.hitstopTimer = Math.max(this.hitstopTimer, 0.085);
      this.shakeMag = Math.max(this.shakeMag, 1.5);
    } else if (ctx.isHeadshot || ctx.isExecute || e.eliteAffix || e.kind === 'loader') {
      this.hitstopTimer = Math.max(this.hitstopTimer, 0.028);
      this.shakeMag = Math.max(this.shakeMag, e.kind === 'loader' || e.eliteAffix ? 0.65 : 0.42);
    }

    const burstCol: Vec3 =
      e.kind === 'archon'
        ? [1.0, 0.24, 0.22]
        : e.kind === 'boss' || e.kind === 'goblin'
          ? [1.0, 0.73, 0.0]
          : e.kind === 'loader'
            ? [0.96, 0.82, 0.25]
            : e.eliteAffix
              ? ELITE_AFFIX_META[e.eliteAffix].rgb
              : [1.0, 0.3, 0.3];
    const deathBurstCount = e.kind === 'boss' || e.kind === 'archon' ? 52 : e.eliteAffix ? 36 : 26;
    this.spawnRing(e.x, e.y + 0.4, e.z, burstCol, e.bodyRadius * 2.8);
    this.spawnBurst(e.x, e.y + 1.0, e.z, burstCol, deathBurstCount);
    if (ctx.isHeadshot) {
      this.spawnRing(e.x, e.y + e.headOffsetY, e.z, [1.0, 0.84, 0.12], Math.max(2.6, e.bodyRadius * 3.4));
      this.spawnBurst(e.x, e.y + e.headOffsetY, e.z, [1.0, 0.78, 0.14], 20);
    }

    // Vault Seraph legendary orbital golden-pink pillar explosion on kill!
    if (ctx.weaponLegendaryId === 'vault-seraph' && ctx.killSource !== 'skill' && ctx.killSource !== 'reaction') {
      this.triggerVaultSeraphSmite(e.x, e.y, e.z);
    }

    // Shooting down a drone triggers chain-explosion damaging nearby enemies!
    if (e.kind === 'drone') {
      this.spawnRing(e.x, e.y + 0.5, e.z, [0.68, 0.31, 0.81], 6.8);
      this.pushText(e.x, e.y + 1.3, e.z, 'KA-BOOM!', '#FFB900', 22, true, false);
      for (const other of [...this.enemies]) {
        if (other.dead || !this.enemies.includes(other)) continue;
        const dist = Math.hypot(other.x - e.x, other.y - e.y, other.z - e.z);
        if (dist < 6.8 + other.bodyRadius) {
          this.damageEnemy(other, 68 + this.wave * 18, 'shock', false, 1.5, false, true);
        }
      }
    }

    // V7 Elite Affix Kill Bounty, Cryo-Nova Death Pulse & V9 25% Enchant Scroll drop!
    if (e.eliteAffix) {
      const eliteShards = Math.max(3, Math.round(3 * mayhem.shardMult));
      this.grantVaultShards(eliteShards);
      if (this.rng() < 0.25) {
        this.enchantScrolls += 1;
        this.pushText(e.x, e.y + e.headOffsetY + 1.6, e.z, '+1 附魔卷轴!', '#FFB900', 19, true, false, undefined, 'callout');
      }
      this.addStylePoints('elite-kill', '精英斩首!', 32, ELITE_AFFIX_META[e.eliteAffix].hex);
      this.pushText(
        e.x,
        e.y + e.headOffsetY + 1.0,
        e.z,
        `+${eliteShards} 碎片 ★精英斩首!`,
        ELITE_AFFIX_META[e.eliteAffix].hex,
        19,
        true,
        false,
        undefined,
        'callout'
      );
      if (e.eliteAffix === 'cryo-nova') {
        this.triggerCryoNovaElite(e);
      }
    }

    // V7 Zero Trash Drops — Curated High-Value Rewards Only (Boss / Archon / Goblin / Loader Shards)
    if (e.kind === 'boss') {
      this.bossCrystals = [];
      this.bossLaser = null;
      this.meta.bossKills += 1;
      if (this.bossCrystalsBrokenThisBoss) {
        this.runBossCrystalKills += 1;
      }
      this.grantVaultShards(Math.round(10 * mayhem.shardMult));
      this.persistMeta();
      this.pushText(e.x, e.y + 3.8, e.z, 'VAULT FOUNTAIN! 秘藏喷泉!', '#FFB900', 26, true, false);
      const bossDrop1 = this.dropLootAt(e.x - 1.8, e.z + 0.6, this.wave + 1, 'legendary');
      const bossDrop2 = this.dropLootAt(e.x + 1.8, e.z + 0.6, this.wave + 2, 'pearl');
      this.protectedRewardLootIds.add(bossDrop1.id);
      this.protectedRewardLootIds.add(bossDrop2.id);

      // Keep Boss loot fountain intact & let Wave 5 clear -> UpgradeModal -> Vault Portal intermission flow cleanly!
      if (this.arenaId === 'plaza' && this.wave === 5) {
        this.showBanner(
          this.campaignActive
            ? '✦ 时间守护者陨落 · 清场后 0.1s 瞬切第 2 关轨道堡垒'
            : '✦ 时间守护者陨落 · 选卡后开启第二幕传送门',
          '#FFB900',
          2.4
        );
      } else if (this.gameMode === 'train-heist') {
        this.enchantScrolls += 1;
        const isFoundry = this.arenaId === 'train-foundry';
        const bossTitle = isFoundry ? '熔炉铁骑长' : '铁轨镇压者';
        this.showBanner(
          this.trainVaultUnlocked
            ? `★ ${bossTitle}已溃 · 轰碎${isFoundry ? '左右双炉心' : '车头引擎核'}!`
            : `★ ${bossTitle}已溃 · 先破译 Car 3 金库信标`,
          '#FFB900',
          2.4
        );
      }
    } else if (e.kind === 'tesseract') {
      this.homingMissiles = [];
      this.meteorStrikes = [];
      this.bossLaser = null;
      this.meta.bossKills += 1;
      this.grantVaultShards(Math.round(18 * mayhem.shardMult));
      this.persistMeta();
      this.pushText(e.x, e.y + 3.6, e.z, '🧊 魔方矩阵瓦解!', '#FF4D8D', 28, true, false);
      const tDrop1 = this.dropLootAt(e.x - 1.6, e.z + 0.5, this.wave + 2, 'legendary');
      const tDrop2 = this.dropLootAt(e.x + 1.6, e.z + 0.5, this.wave + 3, 'pearl');
      this.protectedRewardLootIds.add(tDrop1.id);
      this.protectedRewardLootIds.add(tDrop2.id);
      const bossChip = pickRandomTriggerChip(this.rng, 'legendary');
      this.grantTriggerChip(bossChip, true);

      if (this.gameMode === 'vertical-tower') {
        if (this.campaignActive && !this.inFootSelfC4Detonation) {
          if (!this.campaignPendingAdvance) {
            this.towerLavaY = Math.min(this.towerLavaY, TOWER_LAVA_LOCK_Y);
            this.enchantScrolls += 1;
            this.campaignPendingAdvance = {
              delay: 0.12,
              shardsBonus: 26,
              stashBonusRarity: 'pearl',
            };
            this.showBanner('★ 塔顶魔方瓦解 · 熔岩锁定 · 正在开启第 13 关传送大门!', '#FF6A2A', 1.8);
          }
          this.evaluateAchievements();
          return;
        }
        const medal = computeTowerMedal(this.runElapsedSec);
        const saved = saveTowerBestRecord(this.runElapsedSec, medal, this.bulletTimeUsedThisRun);
        this.towerBestCache = saved.record;
        const shards = medal === 'DEV' ? 28 : medal === 'ACE' ? 22 : medal === 'S' ? 16 : 10;
        this.triggerVictory({
          title: '🌋 垂直逃生塔登顶大捷！',
          subtitle: `冲破 102m 熔岩井并击溃魔方矩阵 · 耗时 ${this.runElapsedSec.toFixed(2)}s · ${medal} 牌${saved.isNewBest ? ' · ★ 刷新纪录!' : ''}`,
          elapsedSec: this.runElapsedSec,
          shardsBonus: shards,
          medal,
          isNewBest: saved.isNewBest,
          prevBestSec: saved.prevBestSec,
        });
      } else if (this.gameMode === 'horde-bonk') {
        const savedH = saveHordeBestKills(this.kills);
        this.hordeBestKills = savedH.best;
        this.triggerVictory({
          title: '⚡ 3D 割草潮汐 · 5 分钟核弹制霸！',
          subtitle: `斩杀 ${this.kills} 敌 · 进化 Lv.${this.hordeLevel} 并终结魔方矩阵${savedH.isNewBest ? ' · ★ 刷新最高击杀纪录!' : ''}`,
          elapsedSec: this.runElapsedSec,
          shardsBonus: 24,
          isNewBest: savedH.isNewBest,
        });
      }
    } else if (e.kind === 'archon') {
      this.homingMissiles = [];
      this.meteorStrikes = [];
      this.bossCrystals = [];
      this.bossLaser = null;
      this.archonSecondSalvoTimer = 0;
      this.runArchonKills += 1;
      this.meta.bossKills += 1;
      if (this.bossCrystalsBrokenThisBoss) {
        this.runBossCrystalKills += 1;
      }
      this.grantVaultShards(Math.round(15 * mayhem.shardMult));
      this.persistMeta();
      if (this.hunterId !== 'jiahao') {
        this.triggerComicCallout('archonKill');
      }
      this.pushText(e.x, e.y + 3.5, e.z, 'ARCHON SLAIN! 猩红执政官击坠!', '#FF3B30', 26, true, false);
      const archonDrop1 = this.dropLootAt(e.x - 1.8, e.z + 0.6, this.wave + 1, 'pearl');
      const archonDrop2 = this.dropLootAt(e.x + 1.8, e.z + 0.6, this.wave + 2, 'seraph');
      this.protectedRewardLootIds.add(archonDrop1.id);
      this.protectedRewardLootIds.add(archonDrop2.id);
      if ((this.gameMode === 'sky-islands' || this.arenaId === 'orbital-reactor') && !this.inFootSelfC4Detonation) {
        const mBonus = this.mountainStacks > 0 ? this.mountainStacks * 8 : 0;
        if (this.campaignActive) {
          // Defer transition to step() so active projectile/shot/mine loops finish safely without mid-loop array wipe!
          if (!this.campaignPendingAdvance) {
            const nextSt = CAMPAIGN_STAGES[this.campaignStageIndex + 1];
            this.enchantScrolls += 1;
            this.campaignPendingAdvance = {
              delay: 0.12,
              shardsBonus: this.arenaId === 'orbital-reactor' ? 30 + mBonus : 20 + mBonus,
              stashBonusRarity: this.mountainStacks > 0 || this.arenaId === 'orbital-reactor' ? 'seraph' : 'pearl',
            };
            this.showBanner(
              this.arenaId === 'orbital-reactor'
                ? `★ 星核执政官已击坠 · 正在开启第 ${nextSt?.index ?? 15} 关【${nextSt?.shortName ?? '终极王座'}】大门!`
                : '★ 天空巨像已击坠 · 正在开启第 4 关传送大门!',
              '#00E5FF',
              1.6
            );
          }
          this.evaluateAchievements();
          return;
        }
        if (this.mountainStacks > 0) {
          const extraDrop = this.dropLootAt(e.x, e.z + 1.8, this.wave + 2, 'seraph');
          this.protectedRewardLootIds.add(extraDrop.id);
        }
        this.enchantScrolls += 1;
        this.triggerVictory({
          title: `🏝 天穹游猎 TIER ${this.worldTier} 征讨大捷！`,
          subtitle: `9 座浮岛 5 核心全破 · 天空巨像已击坠${this.mountainStacks > 0 ? ` · ⛰ 山之挑战额外 +${mBonus} 碎片` : ''} · 可保留全套神装继续升层`,
          elapsedSec: this.runElapsedSec,
          shardsBonus: 20 + (this.worldTier - 1) * 10 + mBonus,
          worldTier: this.worldTier,
          canContinueTier: true,
          nextTierLabel: `▶ 继续升层：天穹 TIER ${this.worldTier + 1}`,
        });
      } else if (this.gameMode === 'train-heist') {
        this.enchantScrolls += 1;
        this.showBanner(
          this.trainVaultUnlocked
            ? '★ 轨道执政官已击坠 · 轰碎磁浮反应核!'
            : '★ 轨道执政官已击坠 · 先破译 Car 3 金库信标',
          '#00E5FF',
          2.4
        );
      }
    } else if (e.kind === 'reaper') {
      if (e.isPhantomClone) {
        this.spawnBurst(e.x, e.y + 1.4, e.z, [0.88, 0.24, 1.0], 26);
        this.spawnRing(e.x, e.y + 0.6, e.z, [1.0, 0.16, 0.56], 4.2);
        this.pushText(e.x, e.y + 2.8, e.z, '✦ 幻影消散!', '#D875FF', 20, true, false);
      } else {
        // Original Final Boss ZERO REAPER Slain! Shatter any lingering Phantom Clones & open Golden Final Victory Gate!
        for (let ci = this.enemies.length - 1; ci >= 0; ci--) {
          const clone = this.enemies[ci];
          if (clone.kind === 'reaper' && clone.isPhantomClone && !clone.dead) {
            clone.dead = true;
            this.spawnBurst(clone.x, clone.y + 1.4, clone.z, [0.88, 0.24, 1.0], 22);
            this.enemies.splice(ci, 1);
          }
        }
        this.singularities = this.singularities.filter((sg) => !sg.hostile);
        this.enemyProjectiles = [];
        this.meta.bossKills += 1;
        this.enchantScrolls += 1;
        this.grantVaultShards(Math.round(28 * mayhem.shardMult));
        this.persistMeta();
        this.spawnRing(e.x, e.y + 1.2, e.z, [1.0, 0.14, 0.48], 14.0);
        this.spawnRing(e.x, e.y + 1.6, e.z, [1.0, 0.84, 0.14], 9.5);
        this.spawnBurst(e.x, e.y + 1.8, e.z, [1.0, 0.18, 0.52], 56);
        this.pushText(e.x, e.y + 3.6, e.z, '☠ ZERO REAPER SLAIN! 零号收割者伏诛!', '#FFD700', 28, true, false);
        const rDrop1 = this.dropLootAt(e.x - 1.8, e.z + 0.6, this.wave + 2, 'pearl');
        const rDrop2 = this.dropLootAt(e.x + 1.8, e.z + 0.6, this.wave + 3, 'seraph');
        this.protectedRewardLootIds.add(rDrop1.id);
        this.protectedRewardLootIds.add(rDrop2.id);
        if (this.campaignActive && !this.inFootSelfC4Detonation) {
          if (!this.campaignPendingAdvance) {
            this.campaignPendingAdvance = {
              delay: 0.12,
              shardsBonus: 40,
              stashBonusRarity: 'seraph',
            };
            this.showBanner('👑 零号收割者已伏诛 · 正在王座升起「凯罗斯终极凯旋金门」!', '#FFD700', 2.4);
          }
          this.evaluateAchievements();
          return;
        }
      }
    } else if (e.kind === 'goblin') {
      this.runGoblinKills += 1;
      const shards = Math.max(12, Math.round(12 * mayhem.shardMult));
      this.grantVaultShards(shards);
      this.novaCooldown = 0;
      this.grenadeCooldown = 0;
      this.pushText(e.x, e.y + 2.2, e.z, `💎 宝藏爆发 +${shards} 碎片 全技能刷新!`, '#FFB900', 24, true, false, undefined, 'callout');
      this.showBanner(`💎 黄金寻宝狂徒击杀！精选红字传奇 + ${shards} 碎片 & 全技能刷新!`, '#FFB900', 3.0);
      const gobDrop = this.dropLootAt(e.x, e.z, this.wave + 1, 'legendary');
      this.protectedRewardLootIds.add(gobDrop.id);
    } else if (e.kind === 'loader') {
      const loaderShards = Math.max(2, Math.round(2 * mayhem.shardMult));
      this.grantVaultShards(loaderShards);
      this.novaCooldown = Math.max(0, this.novaCooldown - 1.5);
      this.pushText(e.x, e.y + 2.0, e.z, `+${loaderShards} 碎片 ⚡充能`, '#FFB900', 18, true, false, undefined, 'callout');
    }

    // V10 Speedrun kill hook: auto-replenish fresh full-mag soul gun into any empty slot (< 3) & announce Finish Gate unlock!
    if (this.gameMode === 'speedrun') {
      if (this.hunterId !== 'jiahao' && this.weapons.length < 3) {
        const freshGun = this.spawnSpeedrunSoulWeapon();
        this.weapons.push(freshGun);
        if (this.isKnifeActive()) {
          this.activeSlot = this.weapons.length - 1;
          this.lastGunSlot = this.activeSlot;
        }
      }
      if (this.enemies.length === 0) {
        this.showBanner('🏁 全部目标已肃清！全速冲入终点金门锁定成绩!', '#FFB900', 2.8);
      }
    }

    this.evaluateAchievements();
  }

  /**
   * Pitfall #2 safeguard: Kamikaze Drone self-destruct damages player WITHOUT
   * calling handleEnemyKilled -> zero kills counted, zero combo/score, NO free Second Wind!
   */
  public detonateKamikazeDrone(e: EnemyEntity): void {
    if (e.dead) return;
    e.dead = true;
    const idx = this.enemies.indexOf(e);
    if (idx >= 0) this.enemies.splice(idx, 1);

    this.sound.playLayerBreak('flesh');
    this.spawnRing(e.x, e.y + 0.4, e.z, [0.68, 0.31, 0.81], 5.6);
    this.spawnBurst(e.x, e.y + 0.5, e.z, [0.68, 0.31, 0.81], 20);
    this.pushText(e.x, e.y + 1.2, e.z, 'BOOM!', '#FF4D4D', 22, true, false);
    this.damagePlayer((36 + this.wave * 3.9) * this.getMayhemDef().enemyDmgMult, e.x, e.z);
  }

  public dropLootAt(
    x: number,
    z: number,
    waveLevel: number,
    guaranteedMin?: RarityId,
    baseY?: number
  ): GroundLoot3D {
    const weapon = createWeapon({
      wave: waveLevel,
      luckBonus: this.getTotalLootLuck(),
      guaranteedMin,
      rng: this.rng,
    });
    if (weapon.legendaryId) {
      this.discoverLegendary(weapon.legendaryId);
    }
    if (weapon.rarity === 'legendary' || weapon.rarity === 'pearl' || weapon.rarity === 'seraph') {
      this.legendariesFound += 1;
      const rar = RARITY_TABLE[weapon.rarity];
      this.showBanner(`★ ${rar.name}光柱冲天：${weapon.name}`, rar.hex, 2.8);
    }
    const b = this.getBounds();
    const clampedX = clamp(x, b.minX + 2.2, b.maxX - 2.2);
    const clampedZ = clamp(z, b.minZ + 2.2, b.maxZ - 2.2);
    const floorY =
      baseY !== undefined
        ? sampleSupportHeight(clampedX, clampedZ, baseY + 0.6, 0.25)
        : this.gameMode === 'train-heist'
          ? sampleSupportHeight(clampedX, clampedZ, this.playerY + 0.8, 0.25)
          : sampleDropFloorHeight(clampedX, clampedZ);
    const ang = this.rng() * Math.PI * 2;
    const loot: GroundLoot3D = {
      id: this.nextEntityId++,
      x: clampedX,
      y: floorY + 0.5,
      z: clampedZ,
      vx: Math.cos(ang) * (this.gameMode === 'train-heist' ? 1.1 : 2.2),
      vy: this.gameMode === 'train-heist' ? 2.2 : 3.4,
      vz: Math.sin(ang) * (this.gameMode === 'train-heist' ? 1.1 : 2.2),
      weapon,
      age: 0,
      pulsePhase: this.rng() * Math.PI * 2,
    };
    this.loots.push(loot);

    if (this.loots.length > 10) {
      const order: RarityId[] = ['common', 'uncommon', 'rare', 'epic', 'legendary', 'pearl', 'seraph'];
      let evictIdx = 0;
      let lowestRank = order.indexOf(this.loots[0].weapon.rarity);
      for (let i = 1; i < this.loots.length - 1; i++) {
        const rank = order.indexOf(this.loots[i].weapon.rarity);
        if (rank < lowestRank) {
          lowestRank = rank;
          evictIdx = i;
        }
      }
      this.loots.splice(evictIdx, 1);
    }

    this.sound.playLootDrop(weapon.rarity);
    return loot;
  }

  public findInspectedLoot(): GroundLoot3D | null {
    const eye = this.getEyePos();
    const fwd = cameraForward(this.yaw, this.pitch);
    let best: GroundLoot3D | null = null;
    let bestScore = Infinity;

    for (const l of this.loots) {
      const dist = Math.hypot(l.x - this.playerX, l.y - this.playerY, l.z - this.playerZ);
      if (dist > 7.0) continue;
      const aimedCase = isAimingAtPoint(eye, fwd, [l.x, l.y + 0.45, l.z], 7.0, 0.86);
      const aimedBeam = isAimingAtPoint(eye, fwd, [l.x, l.y + 1.5, l.z], 7.0, 0.88);
      if (aimedCase || aimedBeam || dist <= 2.5) {
        if (dist < bestScore) {
          bestScore = dist;
          best = l;
        }
      }
    }
    return best;
  }

  /**
   * Pitfall #3 safeguard: computes magSize deterministically from immutable baseMagSize,
   * and restores dropped weapon to baseMagSize so repeated E-swaps NEVER compound magMult!
   */
  public pickupInspectedLoot(): boolean {
    if (this.hunterId === 'jiahao') {
      const target = this.findInspectedLoot();
      if (target) {
        this.pushText(target.x, target.y + 1.2, target.z, '嘉豪锁死 AWM!', '#22E58A', 20, true, false, undefined, 'callout');
      }
      this.showBanner('⚠ 嘉豪锁死 AWM! 按 [X] 拆解武器喂养 AWM 淬炼升阶并换碎片', '#22E58A', 1.9);
      this.emitHud();
      return false;
    }
    const target = this.findInspectedLoot();
    if (!target) return false;
    const idx = this.loots.indexOf(target);
    if (idx >= 0) this.loots.splice(idx, 1);

    const gunSlot = this.isKnifeActive() ? this.lastGunSlot : this.activeSlot;
    const prev = this.weapons[gunSlot];
    const effectiveMag = Math.max(1, Math.round(target.weapon.baseMagSize * this.mods.magMult));
    const equipped: WeaponItem = {
      ...target.weapon,
      magSize: effectiveMag,
      ammo: effectiveMag,
    };
    if (equipped.legendaryId) {
      this.discoverLegendary(equipped.legendaryId);
    }
    this.weapons[gunSlot] = equipped;
    this.activeSlot = gunSlot;
    this.lastGunSlot = gunSlot;
    this.reloading = false;
    this.reloadTimer = 0;
    this.activeReload.active = false;
    this.activeReload.perfectBuffShots = 0;
    this.cancelInspect();
    this.knifeHolsterGraceTimer = 0;
    this.knifeDrawTimer = 0;
    this.weaponTwitchTimer = 0;
    this.weaponDrawDuration = 0.24;
    this.weaponDrawTimer = 0.24;
    this.swapDuration = 0.18;
    this.swapTimer = 0.18;
    this.pendingSlot = null;

    if (prev) {
      const fwd = cameraForward(this.yaw, 0);
      const b = this.getBounds();
      const dropX = clamp(this.playerX + fwd[0] * 1.4, b.minX + 2, b.maxX - 2);
      const dropZ = clamp(this.playerZ + fwd[2] * 1.4, b.minZ + 2, b.maxZ - 2);
      const dropY = sampleDropFloorHeight(dropX, dropZ);
      this.loots.push({
        id: this.nextEntityId++,
        x: dropX,
        y: dropY + 0.25,
        z: dropZ,
        vx: fwd[0] * 1.2,
        vy: 1.8,
        vz: fwd[2] * 1.2,
        weapon: { ...prev, magSize: prev.baseMagSize, ammo: prev.baseMagSize },
        age: 0,
        pulsePhase: Math.random() * Math.PI * 2,
      });
    }

    const rar = RARITY_TABLE[equipped.rarity];
    this.sound.playLootDrop(equipped.rarity);
    this.showBanner(`装备新武器：${equipped.name}`, rar.hex, 2.0);
    this.emitHud();
    return true;
  }

  private dropUnscaledWeaponInFront(weapon: WeaponItem): void {
    const fwd = cameraForward(this.yaw, 0);
    const b = this.getBounds();
    const dropX = clamp(this.playerX + fwd[0] * 1.4, b.minX + 2, b.maxX - 2);
    const dropZ = clamp(this.playerZ + fwd[2] * 1.4, b.minZ + 2, b.maxZ - 2);
    const dropY = sampleDropFloorHeight(dropX, dropZ);
    this.loots.push({
      id: this.nextEntityId++,
      x: dropX,
      y: dropY + 0.25,
      z: dropZ,
      vx: fwd[0] * 1.2,
      vy: 1.8,
      vz: fwd[2] * 1.2,
      weapon: { ...weapon, magSize: weapon.baseMagSize, ammo: weapon.baseMagSize },
      age: 0,
      pulsePhase: Math.random() * Math.PI * 2,
    });
  }

  private cancelReloadState(): void {
    this.reloading = false;
    this.reloadTimer = 0;
    this.activeReload.active = false;
    this.activeReload.progress = 0;
    this.activeReload.attempted = false;
    this.activeReload.perfectBuffShots = 0;
    this.orderCharge = 0;
  }

  private applySalvagePayout(weapon: WeaponItem, worldPos?: Vec3): void {
    if (!this.ffylActive) {
      if (this.mods.shieldLockedZero) {
        this.hp = Math.min(this.maxHp, this.hp + Math.round(this.maxHp * 0.15));
      } else {
        this.shield = Math.min(this.maxShield, this.shield + Math.round(this.maxShield * 0.25));
      }
    }

    const cdFull = this.getEffectiveActionSkillCooldown();
    this.novaCooldown = Math.max(0, this.novaCooldown - cdFull * 0.14);

    const baseShards = SALVAGE_SHARDS_BY_RARITY[weapon.rarity] ?? 1;
    const shards = Math.max(1, Math.round(baseShards * this.getMayhemDef().shardMult));
    this.grantVaultShards(shards);

    const isJiahaoFeed = this.hunterId === 'jiahao' && this.gameMode !== 'speedrun';
    const baseSalvageXp = isJiahaoFeed ? JIAHAO_SALVAGE_XP_BY_RARITY[weapon.rarity] ?? 20 : 0;
    const shownSalvageXp = isJiahaoFeed
      ? getJiahaoSalvageXp(weapon.rarity, this.getJiahaoMetaRank('dragonParry'))
      : 0;
    let evolvedFromSalvage = false;
    if (isJiahaoFeed && baseSalvageXp > 0) {
      evolvedFromSalvage = this.grantJiahaoAwmXp(baseSalvageXp, `拆解 ${weapon.name}`);
    }

    if (worldPos) {
      this.spawnBurst(
        worldPos[0],
        worldPos[1] + 0.5,
        worldPos[2],
        isJiahaoFeed ? [0.13, 0.94, 0.58] : [1.0, 0.78, 0.12],
        22
      );
      this.spawnRing(
        worldPos[0],
        worldPos[1] + 0.2,
        worldPos[2],
        isJiahaoFeed ? [0.13, 0.94, 0.58] : [1.0, 0.78, 0.12],
        3.4
      );
      this.pushText(
        worldPos[0],
        worldPos[1] + 1.3,
        worldPos[2],
        isJiahaoFeed ? `🐉 淬炼 +${shownSalvageXp}XP · +${shards}💎` : `拆解 +${shards} 秘藏碎片!`,
        isJiahaoFeed ? '#22E58A' : '#FFB900',
        18,
        true,
        false,
        undefined,
        'callout'
      );
    }
    this.sound.playSalvage();
    if (!evolvedFromSalvage) {
      this.showBanner(
        isJiahaoFeed
          ? `🐉 拆解淬炼 ${weapon.name}：AWM +${shownSalvageXp} 经验 · +${shards} 碎片 · ${this.mods.shieldLockedZero ? '+15% 生命' : '+25% 护盾'}`
          : `✦ 拆解 ${weapon.name}：${this.mods.shieldLockedZero ? '+15% 生命' : '+25% 护盾'} · +14% 大招 · +${shards} 碎片`,
        isJiahaoFeed ? '#22E58A' : '#FFB900',
        1.9
      );
    }
  }

  /** [X] Salvage inspected ground loot for shield/HP, +14% Action Skill charge & 1..6 Vault Shards! */
  public salvageInspectedLoot(): boolean {
    const target = this.findInspectedLoot();
    if (!target) return false;
    const idx = this.loots.indexOf(target);
    if (idx >= 0) this.loots.splice(idx, 1);
    this.applySalvagePayout(target.weapon, [target.x, target.y, target.z]);
    this.inspectedLootCache = this.findInspectedLoot();
    this.emitHud();
    return true;
  }

  /** V6 Backpack: swap two equipped weapon slots (0..2) */
  public swapWeaponSlots(slotA: number, slotB: number): boolean {
    if (this.hunterId === 'jiahao') {
      this.showBanner('⚠ 嘉豪锁死 AWM!', '#22E58A', 1.6);
      this.emitHud();
      return false;
    }
    if (
      slotA < 0 ||
      slotA >= this.weapons.length ||
      slotB < 0 ||
      slotB >= this.weapons.length ||
      slotA === slotB
    ) {
      return false;
    }
    const tmp = this.weapons[slotA];
    this.weapons[slotA] = this.weapons[slotB];
    this.weapons[slotB] = tmp;
    this.cancelReloadState();
    this.cancelInspect();
    this.sound.playSwap();
    this.emitHud();
    return true;
  }

  /** V6 Backpack: swap a stowed backpack weapon into an equipped slot (0..2) with baseMagSize safety */
  public equipFromBackpack(backpackIndex: number, targetSlot: number): boolean {
    if (this.hunterId === 'jiahao') {
      this.showBanner('⚠ 嘉豪锁死 AWM!', '#22E58A', 1.6);
      this.emitHud();
      return false;
    }
    if (
      backpackIndex < 0 ||
      backpackIndex >= this.backpack.length ||
      targetSlot < 0 ||
      targetSlot >= this.weapons.length
    ) {
      return false;
    }
    const incoming = this.backpack[backpackIndex];
    const displaced = this.weapons[targetSlot];
    const effectiveMag = Math.max(1, Math.round(incoming.baseMagSize * this.mods.magMult));
    const equipped: WeaponItem = {
      ...incoming,
      magSize: effectiveMag,
      ammo: incoming.ammo >= incoming.baseMagSize ? effectiveMag : Math.min(incoming.ammo, effectiveMag),
    };
    if (equipped.legendaryId) {
      this.discoverLegendary(equipped.legendaryId);
    }
    this.weapons[targetSlot] = equipped;
    this.backpack[backpackIndex] = {
      ...displaced,
      magSize: displaced.baseMagSize,
      ammo: displaced.baseMagSize,
    };
    if (!this.isKnifeActive() && this.activeSlot === targetSlot) {
      this.lastGunSlot = targetSlot;
    }
    this.cancelReloadState();
    this.cancelInspect();
    this.sound.playSwap();
    this.emitHud();
    return true;
  }

  /** V6 Backpack: stow a nearby ground loot item into the 8-slot backpack (unscaled baseMagSize) */
  public stowGroundLootToBackpack(lootId: number): boolean {
    if (this.backpack.length >= this.backpackCapacity) return false;
    const idx = this.loots.findIndex((l) => l.id === lootId);
    if (idx < 0) return false;
    const [loot] = this.loots.splice(idx, 1);
    const stowed: WeaponItem = {
      ...loot.weapon,
      magSize: loot.weapon.baseMagSize,
      ammo: loot.weapon.baseMagSize,
    };
    if (stowed.legendaryId) {
      this.discoverLegendary(stowed.legendaryId);
    }
    this.backpack.push(stowed);
    this.inspectedLootCache = this.findInspectedLoot();
    this.sound.playSwap();
    this.emitHud();
    return true;
  }

  /** V6 Backpack: equip a nearby ground loot item directly into slot 0..2, stowing displaced gun if space permits */
  public equipGroundLootDirect(lootId: number, targetSlot: number): boolean {
    if (this.hunterId === 'jiahao') {
      this.showBanner('⚠ 嘉豪锁死 AWM!', '#22E58A', 1.6);
      this.emitHud();
      return false;
    }
    if (targetSlot < 0 || targetSlot >= this.weapons.length) return false;
    const idx = this.loots.findIndex((l) => l.id === lootId);
    if (idx < 0) return false;
    const [loot] = this.loots.splice(idx, 1);
    const displaced = this.weapons[targetSlot];
    const effectiveMag = Math.max(1, Math.round(loot.weapon.baseMagSize * this.mods.magMult));
    const equipped: WeaponItem = {
      ...loot.weapon,
      magSize: effectiveMag,
      ammo: effectiveMag,
    };
    if (equipped.legendaryId) {
      this.discoverLegendary(equipped.legendaryId);
    }
    this.weapons[targetSlot] = equipped;
    if (displaced) {
      const unscaled: WeaponItem = {
        ...displaced,
        magSize: displaced.baseMagSize,
        ammo: displaced.baseMagSize,
      };
      if (this.backpack.length < this.backpackCapacity) {
        this.backpack.push(unscaled);
      } else {
        this.dropUnscaledWeaponInFront(unscaled);
      }
    }
    if (!this.isKnifeActive() && this.activeSlot === targetSlot) {
      this.lastGunSlot = targetSlot;
    }
    this.cancelReloadState();
    this.cancelInspect();
    this.inspectedLootCache = this.findInspectedLoot();
    this.sound.playSwap();
    this.emitHud();
    return true;
  }

  /** V6 Backpack: salvage a weapon directly from the backpack */
  public salvageFromBackpack(backpackIndex: number): boolean {
    if (backpackIndex < 0 || backpackIndex >= this.backpack.length) return false;
    const [weapon] = this.backpack.splice(backpackIndex, 1);
    this.applySalvagePayout(weapon);
    this.emitHud();
    return true;
  }

  /** V6 Backpack: salvage a specific ground loot pillar by ID */
  public salvageGroundLootById(lootId: number): boolean {
    const idx = this.loots.findIndex((l) => l.id === lootId);
    if (idx < 0) return false;
    const [target] = this.loots.splice(idx, 1);
    this.applySalvagePayout(target.weapon, [target.x, target.y, target.z]);
    this.inspectedLootCache = this.findInspectedLoot();
    this.emitHud();
    return true;
  }

  /** V6 Backpack: drop a weapon from the backpack onto the arena floor in front of player */
  public dropFromBackpack(backpackIndex: number): boolean {
    if (backpackIndex < 0 || backpackIndex >= this.backpack.length) return false;
    const [weapon] = this.backpack.splice(backpackIndex, 1);
    this.dropUnscaledWeaponInFront(weapon);
    this.inspectedLootCache = this.findInspectedLoot();
    this.sound.playSwap();
    this.emitHud();
    return true;
  }

  /** V6 Backpack: toggle Maliwan dual element on any equipped gun slot (0..2) */
  public toggleSlotWeaponElement(slotIdx: number): boolean {
    if (slotIdx < 0 || slotIdx >= this.weapons.length) return false;
    const w = this.weapons[slotIdx];
    if (!w || w.manufacturer !== 'maliwan' || !w.altElement) return false;
    const prev = w.element;
    w.element = w.altElement;
    w.altElement = prev;
    syncWeaponElementName(w);
    if (!this.isKnifeActive() && this.activeSlot === slotIdx) {
      this.elementSwitchTimer = 0.22;
    }
    this.sound.playElementSwitch();
    this.emitHud();
    return true;
  }

  public triggerComicCallout(
    key: 'singularity' | 'grappleAirKill' | 'slotJackpot' | 'slotBomb' | 'styleSSS' | 'portal' | 'archonKill'
  ): void {
    if (!this.killBroadcastEnabled) return;
    const def = this.getHunterDef();
    const text = HUNTER_QUIPS[this.hunterId][key];
    this.comicCallout = {
      hunterId: this.hunterId,
      speaker: def.name,
      text,
      accentHex: def.accentHex,
      life: 4.0,
      maxLife: 4.0,
    };
    this.emitHud();
  }

  /** V5 Tactical Grenade System ([G]): Singularity / Cluster-Bounce / Arc-Seeker (or V12.2 Jiahao Sticky C4!) */
  public triggerGrenade(): boolean {
    if (this.phase !== 'playing' || this.ffylActive) return false;

    if (this.hunterId === 'jiahao') {
      // Pressing [G] while a thrown sticky C4 is active triggers crisp 55ms clacker-to-boom remote detonation!
      const thrownC4Ids: number[] = [];
      for (let i = 0; i < this.activeGrenades.length; i++) {
        const g = this.activeGrenades[i];
        if (g.isStickyC4 && !g.isFootSelfC4) {
          thrownC4Ids.push(g.id);
        }
      }
      if (thrownC4Ids.length > 0) {
        if (this.c4DetonatePending) return false;
        this.cancelJiahaoEmote();
        this.c4ThrowPending = false;
        this.c4ActionKind = 'detonate';
        this.c4ActionDuration = 0.28;
        this.c4ActionTimer = 0.28;
        this.c4ActionReleased = false;
        this.c4DetonatePending = true;
        this.c4DetonateDelayTimer = 0.055;
        this.c4DetonateTargetIds = thrownC4Ids;
        this.sound.playC4DetonatorClick();
        this.pulseBulletTime(0.24);
        this.emitHud();
        return true;
      }

      if (this.grenadeCooldown > 0 || this.c4ThrowPending) return false;
      this.cancelJiahaoEmote();
      this.cancelInspect();
      const c4Cd = this.getEffectiveGrenadeCooldown();
      this.grenadeMaxCooldown = c4Cd;
      this.grenadeCooldown = c4Cd;
      this.pulseBulletTime(0.24);

      // V13.5 Left-hand quick sidearm toss (0.40s total, 85ms synced release frame; brief ADS drop with auto re-scope)
      this.c4ActionKind = 'throw';
      this.c4ActionDuration = 0.4;
      this.c4ActionTimer = 0.4;
      this.c4ActionReleased = false;
      this.c4ThrowPending = true;
      this.c4ThrowReleaseTimer = 0.085;
      if (this.adsHeld || this.adsAlpha > 0.14) {
        this.c4AdsSuppressTimer = 0.34;
      }
      this.sound.playC4Throw();
      this.emitHud();
      return true;
    }

    if (this.grenadeCooldown > 0) return false;
    const modDef = GRENADE_MOD_MAP[this.grenadeMod];
    this.grenadeMaxCooldown = this.getEffectiveGrenadeCooldown();
    this.grenadeCooldown = this.grenadeMaxCooldown;
    this.pulseBulletTime(0.24);

    const eye = this.getEyePos();
    const fwd = cameraForward(this.yaw, this.pitch);
    const right = cameraRight(this.yaw);
    const up = cameraUp(this.yaw, this.pitch);
    const isSeeker = this.grenadeMod === 'arc-seeker';
    const spd = isSeeker ? 20.0 : 21.0;

    this.activeGrenades.push({
      id: this.nextEntityId++,
      mod: this.grenadeMod,
      x: eye[0] + fwd[0] * 0.72 + right[0] * 0.22 - up[0] * 0.1,
      y: eye[1] + fwd[1] * 0.72 + right[1] * 0.22 - up[1] * 0.1,
      z: eye[2] + fwd[2] * 0.72 + right[2] * 0.22 - up[2] * 0.1,
      vx: fwd[0] * spd,
      vy: fwd[1] * spd + (isSeeker ? 1.6 : 4.4),
      vz: fwd[2] * spd,
      life: isSeeker ? 3.4 : 3.0,
      bouncesLeft: this.grenadeMod === 'cluster-bounce' ? 1 : 0,
      rgb: modDef.rgb,
    });

    this.sound.playGrenadeThrow();
    this.emitHud();
    return true;
  }

  /** V13.5 Advance Jiahao left-hand C4 throw (85ms synced release + momentum + heavy arc) & 55ms remote clacker beat */
  private stepJiahaoC4Action(dt: number): void {
    if (this.c4AdsSuppressTimer > 0) {
      this.c4AdsSuppressTimer = Math.max(0, this.c4AdsSuppressTimer - dt);
    }
    if (this.c4ActionTimer > 0) {
      this.c4ActionTimer = Math.max(0, this.c4ActionTimer - dt);
      if (this.c4ActionTimer === 0) {
        this.c4ActionKind = 'none';
        this.c4ActionReleased = false;
      }
    }
    if (this.c4ThrowPending) {
      if (this.phase !== 'playing' || this.ffylActive || this.hunterId !== 'jiahao') {
        this.c4ThrowPending = false;
      } else {
        this.c4ThrowReleaseTimer = Math.max(0, this.c4ThrowReleaseTimer - dt);
        if (this.c4ThrowReleaseTimer <= 0) {
          this.c4ThrowPending = false;
          this.c4ActionReleased = true;
          const eye = this.getEyePos();
          const fwd = cameraForward(this.yaw, this.pitch);
          const right = cameraRight(this.yaw);
          const up = cameraUp(this.yaw, this.pitch);
          // Inherit player running / jet-dash velocity cleanly while preserving weighty high-arc lob feel
          const inheritVx = clamp(this.playerVx * 0.58, -14, 14);
          const inheritVz = clamp(this.playerVz * 0.58, -14, 14);
          const inheritVy = clamp(this.playerVy * 0.35, -3.5, 5.5);
          const throwSpd = 19.6;
          const lobBoost = 4.25;
          const c4Id = this.nextEntityId++;
          this.activeGrenades.push({
            id: c4Id,
            mod: this.grenadeMod,
            x: eye[0] + fwd[0] * 0.68 - right[0] * 0.16 - up[0] * 0.08,
            y: eye[1] + fwd[1] * 0.68 - right[1] * 0.16 - up[1] * 0.08,
            z: eye[2] + fwd[2] * 0.68 - right[2] * 0.16 - up[2] * 0.08,
            vx: fwd[0] * throwSpd + inheritVx,
            vy: fwd[1] * throwSpd + lobBoost + inheritVy,
            vz: fwd[2] * throwSpd + inheritVz,
            life: 2.6,
            maxFuse: 2.6,
            bouncesLeft: 0,
            isStickyC4: true,
            stuck: false,
            isFootSelfC4: false,
            stuckEnemyId: null,
            rgb: [1.0, 0.22, 0.16],
          });
          this.stickyC4BeepAccum.set(c4Id, 0);
          // Crisp tactile sidearm-release camera roll & micro FOV pulse
          this.camPunchRoll = clamp(this.camPunchRoll - 0.036, -0.09, 0.09);
          this.camPunchPitch = clamp(this.camPunchPitch + 0.014, -0.08, 0.08);
          this.fovKick = Math.max(this.fovKick, 1.8);
          this.emitHud();
        }
      }
    }
    if (this.c4DetonatePending) {
      if (this.phase !== 'playing' || this.hunterId !== 'jiahao') {
        this.c4DetonatePending = false;
        this.c4DetonateTargetIds = [];
      } else {
        this.c4DetonateDelayTimer = Math.max(0, this.c4DetonateDelayTimer - dt);
        if (this.c4DetonateDelayTimer <= 0) {
          this.c4DetonatePending = false;
          this.c4ActionReleased = true;
          const targetSet = new Set(this.c4DetonateTargetIds);
          this.c4DetonateTargetIds = [];
          const toBlast: ActiveGrenade3D[] = [];
          for (let i = this.activeGrenades.length - 1; i >= 0; i--) {
            const g = this.activeGrenades[i];
            if (g.isStickyC4 && !g.isFootSelfC4 && (targetSet.has(g.id) || targetSet.size === 0)) {
              this.activeGrenades.splice(i, 1);
              toBlast.push(g);
            }
          }
          for (const c4 of toBlast) {
            this.detonateGrenade(c4);
          }
          this.emitHud();
        }
      }
    }
  }

  private updateActiveGrenades(dt: number): void {
    const gEff = this.getEffectiveGravity();
    for (let i = this.activeGrenades.length - 1; i >= 0; i--) {
      const g = this.activeGrenades[i];
      if (g.isFootSelfC4) {
        // Lifecycle, glued tracking & detonation are managed exclusively by tickJiahaoFootC4()
        continue;
      }

      g.life -= dt;
      if (g.life <= 0) {
        this.activeGrenades.splice(i, 1);
        this.detonateGrenade(g);
        continue;
      }

      const prev: Vec3 = [g.x, g.y, g.z];

      if (g.isStickyC4) {
        const fuse = Math.max(0.25, g.maxFuse ?? 1.6);
        const urgency = clamp(1 - g.life / fuse, 0, 1);
        const beepInterval = lerp(0.36, 0.1, Math.pow(urgency, 1.35));
        const nextAccum = (this.stickyC4BeepAccum.get(g.id) ?? 0) + dt;
        if (nextAccum >= beepInterval) {
          this.stickyC4BeepAccum.set(g.id, nextAccum - beepInterval);
          this.sound.playC4Beep(urgency);
        } else {
          this.stickyC4BeepAccum.set(g.id, nextAccum);
        }

        if (g.stuck) {
          if (g.stuckEnemyId !== null && g.stuckEnemyId !== undefined) {
            const host = this.enemies.find((e) => e.id === g.stuckEnemyId && !e.dead);
            if (host) {
              const nx = g.stuckNormalX ?? 0;
              const nz = g.stuckNormalZ ?? 1;
              const hLen = Math.hypot(nx, nz) || 1;
              const off = host.bodyRadius * 0.72;
              g.x = host.x + (nx / hLen) * off;
              g.y = host.y + host.bodyHeight * 0.58;
              g.z = host.z + (nz / hLen) * off;
            } else {
              g.stuckEnemyId = null;
            }
          }
          if (Math.random() < dt * 10) {
            this.spawnBurst(g.x, g.y + 0.08, g.z, [1.0, 0.22, 0.16], 1);
          }
          continue;
        }

        g.vy += gEff * 0.9 * dt;
        const stepX = g.vx * dt;
        const stepY = g.vy * dt;
        const stepZ = g.vz * dt;
        const stepDist = Math.hypot(stepX, stepY, stepZ);
        if (Math.random() < dt * 18) {
          this.spawnBurst(g.x, g.y, g.z, g.rgb, 1);
        }

        if (stepDist > 1e-4) {
          const dir: Vec3 = [stepX / stepDist, stepY / stepDist, stepZ / stepDist];
          const hitWall = raycastWorldGeometry(prev, dir, stepDist + 0.22);
          if (hitWall.hit) {
            const [nx, ny, nz] = hitWall.normal;
            g.x = hitWall.point[0] + nx * 0.085;
            g.y = hitWall.point[1] + ny * 0.085;
            g.z = hitWall.point[2] + nz * 0.085;
            g.vx = 0;
            g.vy = 0;
            g.vz = 0;
            g.stuck = true;
            g.stuckNormalX = nx;
            g.stuckNormalY = ny;
            g.stuckNormalZ = nz;
            g.stuckYaw = this.yaw;
            g.life = Math.min(g.life, 1.6);
            g.maxFuse = Math.max(g.life, 1.6);
            const dPlayer = Math.hypot(g.x - this.playerX, g.y - (this.playerY + 1.2), g.z - this.playerZ);
            this.sound.playC4Stick(false, dPlayer);
            this.spawnBurst(g.x, g.y, g.z, [1.0, 0.3, 0.18], 6);
            continue;
          }
        }

        const b = this.getBounds();
        g.x = clamp(g.x + stepX, b.minX + 1, b.maxX - 1);
        g.y += stepY;
        g.z = clamp(g.z + stepZ, b.minZ + 1, b.maxZ - 1);

        const hitEnemy = this.enemies.find(
          (e) => !e.dead && Math.hypot(e.x - g.x, e.y + e.bodyHeight * 0.55 - g.y, e.z - g.z) <= e.bodyRadius + 0.72
        );
        if (hitEnemy) {
          const ex = g.x - hitEnemy.x;
          const ez = g.z - hitEnemy.z;
          const eLen = Math.hypot(ex, ez) || 1;
          const nx = ex / eLen;
          const nz = ez / eLen;
          g.stuck = true;
          g.stuckEnemyId = hitEnemy.id;
          g.stuckNormalX = nx;
          g.stuckNormalY = 0.18;
          g.stuckNormalZ = nz;
          g.stuckYaw = Math.atan2(nx, nz);
          g.vx = 0;
          g.vy = 0;
          g.vz = 0;
          g.x = hitEnemy.x + nx * hitEnemy.bodyRadius * 0.72;
          g.y = hitEnemy.y + hitEnemy.bodyHeight * 0.58;
          g.z = hitEnemy.z + nz * hitEnemy.bodyRadius * 0.72;
          g.life = Math.min(g.life, 1.6);
          g.maxFuse = Math.max(g.life, 1.6);
          const dPlayer = Math.hypot(g.x - this.playerX, g.y - (this.playerY + 1.2), g.z - this.playerZ);
          this.sound.playC4Stick(true, dPlayer);
          this.spawnBurst(g.x, g.y, g.z, [1.0, 0.24, 0.16], 8);
          this.pushText(hitEnemy.x, hitEnemy.y + hitEnemy.headOffsetY + 0.5, hitEnemy.z, '贴上 C4!', '#FF4D3B', 18, true, false, undefined, 'callout');
          continue;
        }

        const hitCrate = this.crates.find(
          (c) => c.hp > 0 && Math.hypot(c.x - g.x, c.y + 0.5 - g.y, c.z - g.z) <= c.halfSize + 0.55
        );
        if (hitCrate) {
          const cdx = g.x - hitCrate.x;
          const cdy = g.y - (hitCrate.y + hitCrate.halfSize);
          const cdz = g.z - hitCrate.z;
          let nx = 0;
          let ny = 1;
          let nz = 0;
          if (cdy < hitCrate.halfSize * 0.65) {
            ny = 0;
            if (Math.abs(cdx) >= Math.abs(cdz)) {
              nx = cdx >= 0 ? 1 : -1;
            } else {
              nz = cdz >= 0 ? 1 : -1;
            }
          }
          g.stuck = true;
          g.stuckNormalX = nx;
          g.stuckNormalY = ny;
          g.stuckNormalZ = nz;
          g.stuckYaw = this.yaw;
          g.vx = 0;
          g.vy = 0;
          g.vz = 0;
          g.life = Math.min(g.life, 1.6);
          g.maxFuse = Math.max(g.life, 1.6);
          const dPlayer = Math.hypot(g.x - this.playerX, g.y - (this.playerY + 1.2), g.z - this.playerZ);
          this.sound.playC4Stick(false, dPlayer);
          this.spawnBurst(g.x, g.y, g.z, [1.0, 0.3, 0.18], 6);
          continue;
        }

        const floorY = sampleDropFloorHeight(g.x, g.z);
        if (g.y <= floorY + 0.12 && g.vy <= 0) {
          g.y = floorY + 0.095;
          g.stuck = true;
          g.stuckNormalX = 0;
          g.stuckNormalY = 1;
          g.stuckNormalZ = 0;
          g.stuckYaw = this.yaw;
          g.vx = 0;
          g.vy = 0;
          g.vz = 0;
          g.life = Math.min(g.life, 1.6);
          g.maxFuse = Math.max(g.life, 1.6);
          const dPlayer = Math.hypot(g.x - this.playerX, g.y - (this.playerY + 1.2), g.z - this.playerZ);
          this.sound.playC4Stick(false, dPlayer);
          this.spawnBurst(g.x, g.y, g.z, [1.0, 0.3, 0.18], 6);
        }
        continue;
      }

      if (g.isSlotTrap) {
        const b = this.getBounds();
        g.vy += gEff * 0.75 * dt;
        g.x = clamp(g.x + g.vx * dt, b.minX + 1.2, b.maxX - 1.2);
        g.z = clamp(g.z + g.vz * dt, b.minZ + 1.2, b.maxZ - 1.2);
        g.y += g.vy * dt;
        const floorY = sampleDropFloorHeight(g.x, g.z);
        if (g.y <= floorY + 0.18 && g.vy < 0) {
          g.y = floorY + 0.18;
          g.vy = Math.abs(g.vy) * 0.42;
          g.vx *= 0.65;
          g.vz *= 0.65;
        }
        if (Math.random() < dt * 24) {
          this.spawnBurst(g.x, g.y + 0.1, g.z, [1.0, 0.26, 0.16], 1);
        }
        continue;
      }

      if (g.mod === 'arc-seeker') {
        let bestE: EnemyEntity | null = null;
        let bestScore = -1e9;
        for (const e of this.enemies) {
          if (e.dead) continue;
          const d = Math.hypot(e.x - g.x, e.y + e.bodyHeight * 0.55 - g.y, e.z - g.z);
          if (d > 34) continue;
          const prio =
            e.kind === 'stalker'
              ? 50
              : e.kind === 'weaver' || e.kind === 'archon'
                ? 42
                : e.kind === 'boss'
                  ? 32
                  : 10;
          const s = prio - d;
          if (s > bestScore) {
            bestScore = s;
            bestE = e;
          }
        }
        if (bestE) {
          const tx = bestE.x - g.x;
          const ty = bestE.y + bestE.bodyHeight * 0.58 - g.y;
          const tz = bestE.z - g.z;
          const d = Math.hypot(tx, ty, tz) || 1;
          g.vx = lerp(g.vx, (tx / d) * 20.5, Math.min(1, dt * 8.0));
          g.vy = lerp(g.vy, (ty / d) * 20.5, Math.min(1, dt * 8.0));
          g.vz = lerp(g.vz, (tz / d) * 20.5, Math.min(1, dt * 8.0));
        } else {
          g.vy += gEff * 0.35 * dt;
        }
      } else {
        g.vy += gEff * 0.85 * dt;
      }

      const stepX = g.vx * dt;
      const stepY = g.vy * dt;
      const stepZ = g.vz * dt;
      const stepDist = Math.hypot(stepX, stepY, stepZ);

      if (Math.random() < dt * 24) {
        this.spawnBurst(g.x, g.y, g.z, g.rgb, 1);
      }

      if (stepDist > 1e-4) {
        const dir: Vec3 = [stepX / stepDist, stepY / stepDist, stepZ / stepDist];
        const hitWall = raycastWorldGeometry(prev, dir, stepDist + 0.22);
        if (hitWall.hit) {
          if (g.bouncesLeft > 0 && g.mod !== 'arc-seeker') {
            g.bouncesLeft -= 1;
            const floorAtHit = sampleDropFloorHeight(hitWall.point[0], hitWall.point[2]);
            const isFloorBounce = hitWall.point[1] <= floorAtHit + 0.35 && g.vy < 0;
            g.x = hitWall.point[0] - dir[0] * 0.24;
            g.y = hitWall.point[1] - dir[1] * 0.24;
            g.z = hitWall.point[2] - dir[2] * 0.24;
            if (isFloorBounce) {
              g.vx *= 0.65;
              g.vz *= 0.65;
              g.vy = Math.max(Math.abs(g.vy) * 0.56, 3.4);
            } else {
              g.vx = -g.vx * 0.52;
              g.vz = -g.vz * 0.52;
              g.vy = Math.max(g.vy * 0.5, 3.2);
            }
            continue;
          }
          g.x = hitWall.point[0];
          g.y = hitWall.point[1];
          g.z = hitWall.point[2];
          this.activeGrenades.splice(i, 1);
          this.detonateGrenade(g);
          continue;
        }
      }

      const b = this.getBounds();
      g.x = clamp(g.x + stepX, b.minX + 1, b.maxX - 1);
      g.y += stepY;
      g.z = clamp(g.z + stepZ, b.minZ + 1, b.maxZ - 1);

      const hitEnemy = this.enemies.some(
        (e) => !e.dead && Math.hypot(e.x - g.x, e.y + e.bodyHeight * 0.55 - g.y, e.z - g.z) <= e.bodyRadius + 0.7
      );
      const hitCrate = this.crates.some(
        (c) => c.hp > 0 && Math.hypot(c.x - g.x, c.y + 0.5 - g.y, c.z - g.z) <= c.halfSize + 0.55
      );

      if (hitEnemy || hitCrate) {
        this.activeGrenades.splice(i, 1);
        this.detonateGrenade(g);
        continue;
      }

      const floorY = sampleDropFloorHeight(g.x, g.z);
      if (g.y <= floorY + 0.16 && g.vy <= 0) {
        if (g.bouncesLeft > 0) {
          g.bouncesLeft -= 1;
          g.y = floorY + 0.16;
          g.vy = Math.max(4.6, Math.abs(g.vy) * 0.58);
          g.vx *= 0.78;
          g.vz *= 0.78;
          this.spawnBurst(g.x, g.y, g.z, g.rgb, 5);
        } else {
          g.y = floorY + 0.16;
          this.activeGrenades.splice(i, 1);
          this.detonateGrenade(g);
        }
      }
    }
  }

  private detonateGrenade(g: ActiveGrenade3D, overloadMult = 1.0): void {
    if (g.isSlotTrap) {
      const trapRad = 5.0;
      this.sound.playExplosion();
      this.shakeMag = Math.max(this.shakeMag, 0.92);
      this.spawnRing(g.x, Math.max(0.25, g.y), g.z, [1.0, 0.22, 0.18], trapRad);
      this.spawnBurst(g.x, Math.max(0.4, g.y), g.z, [1.0, 0.32, 0.15], 32);
      this.pushText(g.x, g.y + 1.4, g.z, 'MOXXI BOOM!', '#FF4D4D', 22, true, false, undefined, 'callout');
      const playerD = Math.hypot(this.playerX - g.x, this.playerY + 0.9 - g.y, this.playerZ - g.z);
      if (playerD <= trapRad) {
        this.damagePlayer((42 + this.wave * 4) * this.getMayhemDef().enemyDmgMult, g.x, g.z);
      }
      for (const e of [...this.enemies]) {
        if (e.dead || !this.enemies.includes(e)) continue;
        if (Math.hypot(e.x - g.x, e.y + e.bodyHeight * 0.5 - g.y, e.z - g.z) <= trapRad + e.bodyRadius) {
          this.damageEnemy(e, 110 + this.wave * 24, 'incendiary', false, 1.4, false, true, undefined, false, false, {
            killSource: 'grenade',
          });
        }
      }
      return;
    }

    const styleDmgMult = this.getStyleDamageMult();

    if (g.isStickyC4 && !g.isFootSelfC4) {
      this.stickyC4BeepAccum.delete(g.id);
      const c4Rank = this.getJiahaoMetaRank('c4Payload');
      const radius =
        6.5 *
        (1 + c4Rank * 0.05) *
        this.mods.jhC4RadiusMult *
        (overloadMult > 1 ? 1.22 : 1.0);
      const dmg = Math.round(
        (210 + this.wave * 42) *
          this.mods.damageMult *
          this.mods.novaPowerMult *
          styleDmgMult *
          (1 + c4Rank * 0.1) *
          this.mods.jhC4DamageMult *
          overloadMult
      );
      this.sound.playC4Detonate(overloadMult > 1);
      this.shakeMag = Math.max(this.shakeMag, overloadMult > 1 ? 1.35 : 1.15);
      this.spawnRing(g.x, Math.max(0.25, g.y), g.z, [1.0, 0.28, 0.14], radius);
      this.spawnRing(
        g.x,
        Math.max(0.35, g.y),
        g.z,
        this.mods.jhC4Shockwave ? [0.0, 0.88, 1.0] : [1.0, 0.78, 0.2],
        radius * 0.65
      );
      this.spawnBurst(g.x, Math.max(0.4, g.y), g.z, [1.0, 0.36, 0.14], 40);
      this.pushText(
        g.x,
        g.y + 1.5,
        g.z,
        overloadMult > 1 ? 'C4 超载核爆!' : this.mods.jhC4Shockwave ? '⚡ 电浆 C4 爆破!' : 'C4 爆破!',
        overloadMult > 1 ? '#22E58A' : '#FF4D3B',
        23,
        true,
        false,
        undefined,
        'callout'
      );
      this.emitComicSfx(g.x, g.y + 1.9, g.z, '轰!', '#FF7A2F');

      if (this.mods.jhC4Shockwave) {
        const pullRad = radius + 3.0;
        for (const e of [...this.enemies]) {
          if (e.dead || e.kind === 'boss' || e.kind === 'archon') continue;
          const dx = g.x - e.x;
          const dz = g.z - e.z;
          const hd = Math.hypot(dx, dz);
          if (hd > 0.6 && hd <= pullRad) {
            const pullStep = Math.min(hd - 0.5, 2.6);
            const resolved = resolveHorizontalCollision(
              e.x + (dx / hd) * pullStep,
              e.y,
              e.z + (dz / hd) * pullStep,
              e.bodyRadius,
              e.bodyHeight,
              this.crates
            );
            e.x = resolved.x;
            e.z = resolved.z;
          }
        }
      }

      let c4Hit = false;
      let c4Kill = false;
      let shockChainSource: EnemyEntity | null = null;
      for (const e of [...this.enemies]) {
        if (e.dead || !this.enemies.includes(e)) continue;
        const dist = Math.hypot(e.x - g.x, e.y + e.bodyHeight * 0.5 - g.y, e.z - g.z);
        if (dist <= radius + e.bodyRadius) {
          const falloff = lerp(1.0, 0.65, clamp(dist / Math.max(0.1, radius + e.bodyRadius), 0, 1));
          const elem: ElementId = this.mods.jhC4Shockwave ? 'shock' : 'incendiary';
          const res = this.damageEnemy(e, dmg * falloff, elem, true, 1.45, false, true, undefined, false, false, {
            killSource: 'grenade',
            isExplosive: true,
          });
          if (!res.killed && !e.dead) {
            this.applyEnemyHitImpact(e, e.x - g.x, e.z - g.z, 1.65 * falloff, false);
          }
          if (!shockChainSource) shockChainSource = e;
          c4Hit = true;
          if (res.killed) c4Kill = true;
        }
      }
      if (this.mods.jhC4Shockwave && shockChainSource) {
        this.fireChainLightning(
          shockChainSource,
          [g.x, Math.max(0.5, g.y + 0.5), g.z],
          dmg * 0.45,
          'shock',
          2,
          [0.0, 0.88, 1.0]
        );
      }
      if (this.mods.jhC4Shockwave && c4Kill) {
        this.grenadeCooldown = Math.max(0, this.grenadeCooldown - this.grenadeMaxCooldown * 0.5);
        this.addStylePoints('c4-shockwave', '电浆奇点 C4!', 26, '#00D2FF');
      }
      if (this.hunterId === 'jiahao' && this.jiahaoAwmTier >= 8 && c4Hit) {
        this.novaCooldown = 0;
        this.dashCooldown = 0;
      }
      for (const c of [...this.crates]) {
        if (c.hp <= 0) continue;
        if (Math.hypot(c.x - g.x, c.y + 0.5 - g.y, c.z - g.z) <= radius + c.halfSize) {
          c.hp = 0;
          this.handleCrateDestroyed(c);
          c4Hit = true;
        }
      }
      for (const ms of [...this.homingMissiles]) {
        if (Math.hypot(ms.x - g.x, ms.y - g.y, ms.z - g.z) <= radius + ms.radius) {
          this.interceptHomingMissile(ms);
          c4Hit = true;
        }
      }
      for (const py of this.riftPylons) {
        if (!py.active || py.hp <= 0) continue;
        if (Math.hypot(py.x - g.x, py.y + py.height * 0.5 - g.y, py.z - g.z) <= radius + py.radius) {
          this.damageRiftPylon(py, dmg, [py.x, py.y + py.height * 0.5, py.z]);
          c4Hit = true;
        }
      }
      for (const obj of this.objectiveNodes) {
        if (!obj.active || obj.completed || obj.hp <= 0) continue;
        if (obj.kind !== 'sky-core' && obj.kind !== 'train-engine') continue;
        if (Math.hypot(obj.x - g.x, obj.y + obj.height * 0.55 - g.y, obj.z - g.z) <= radius + obj.radius) {
          this.damageObjectiveNode(obj, dmg, [obj.x, obj.y + obj.height * 0.55, obj.z]);
          c4Hit = true;
        }
      }
      if (c4Kill) {
        this.hitMarkerTimer = 0.22;
        this.hitMarkerMaxTimer = 0.22;
        this.hitMarkerKill = true;
        this.hitMarkerCrit = true;
        this.hitMarkerHeadshot = false;
        this.hitMarkerLayer = 'flesh';
      } else if (c4Hit) {
        this.hitMarkerTimer = Math.max(this.hitMarkerTimer, 0.14);
        this.hitMarkerMaxTimer = this.hitMarkerTimer;
        this.hitMarkerCrit = true;
        this.hitMarkerHeadshot = false;
        this.hitMarkerLayer = 'flesh';
      }
      return;
    }

    if (g.mod === 'singularity') {
      const floorY = sampleDropFloorHeight(g.x, g.z);
      const field: SingularityField3D = {
        id: this.nextEntityId++,
        x: g.x,
        y: Math.max(floorY + 0.45, g.y),
        z: g.z,
        radius: 9.5,
        life: 1.8,
        maxLife: 1.8,
        damage: Math.round((138 + this.wave * 32) * 1.3 * this.mods.damageMult * this.mods.novaPowerMult * styleDmgMult),
      };
      this.singularities.push(field);
      this.singularityPulledIds.set(field.id, new Set());
      this.sound.playSingularityPull();
      this.spawnRing(field.x, field.y, field.z, [0.71, 0.42, 1.0], field.radius);
      this.spawnBurst(field.x, field.y, field.z, [0.71, 0.42, 1.0], 24);
      this.pushText(field.x, field.y + 1.5, field.z, 'SINGULARITY!', '#B66CFF', 21, true, false, undefined, 'callout');
      return;
    }

    let anyHit = false;
    let anyKill = false;

    if (g.mod === 'cluster-bounce') {
      const radius = g.isClusterChild ? 4.2 : 5.2;
      const dmg = Math.round(
        (g.isClusterChild ? 78 + this.wave * 18 : 118 + this.wave * 26) *
          1.3 *
          this.mods.damageMult *
          this.mods.novaPowerMult *
          styleDmgMult
      );
      this.sound.playExplosion();
      this.shakeMag = Math.max(this.shakeMag, g.isClusterChild ? 0.45 : 0.8);
      this.spawnRing(g.x, Math.max(0.25, g.y), g.z, [1.0, 0.47, 0.2], radius);
      this.spawnBurst(g.x, Math.max(0.4, g.y), g.z, [1.0, 0.47, 0.2], g.isClusterChild ? 18 : 30);
      if (!g.isClusterChild) {
        this.pushText(g.x, g.y + 1.4, g.z, 'CLUSTER MIRV!', '#FF7833', 21, true, false, undefined, 'callout');
        for (let k = 0; k < 4; k++) {
          const ang = (k / 4) * Math.PI * 2 + 0.35;
          this.activeGrenades.push({
            id: this.nextEntityId++,
            mod: 'cluster-bounce',
            x: g.x,
            y: Math.max(0.45, g.y + 0.28),
            z: g.z,
            vx: Math.cos(ang) * 6.8,
            vy: 6.4,
            vz: Math.sin(ang) * 6.8,
            life: 0.95,
            bouncesLeft: 1,
            isClusterChild: true,
            rgb: [1.0, 0.56, 0.22],
          });
        }
      }
      for (const e of [...this.enemies]) {
        if (e.dead || !this.enemies.includes(e)) continue;
        const dist = Math.hypot(e.x - g.x, e.y + e.bodyHeight * 0.5 - g.y, e.z - g.z);
        if (dist <= radius + e.bodyRadius) {
          const falloff = lerp(1.0, 0.65, clamp(dist / Math.max(0.1, radius + e.bodyRadius), 0, 1));
          const res = this.damageEnemy(e, dmg * falloff, 'incendiary', false, 1.45, false, true, undefined, false, false, {
            killSource: 'grenade',
          });
          if (!res.killed && !e.dead) {
            this.applyEnemyHitImpact(e, e.x - g.x, e.z - g.z, 1.3 * falloff, false);
          }
          anyHit = true;
          if (res.killed) anyKill = true;
        }
      }
      for (const c of [...this.crates]) {
        if (c.hp <= 0) continue;
        if (Math.hypot(c.x - g.x, c.y + 0.5 - g.y, c.z - g.z) <= radius + c.halfSize) {
          c.hp = 0;
          this.handleCrateDestroyed(c);
          anyHit = true;
        }
      }
      for (const ms of [...this.homingMissiles]) {
        if (Math.hypot(ms.x - g.x, ms.y - g.y, ms.z - g.z) <= radius + ms.radius) {
          this.interceptHomingMissile(ms);
          anyHit = true;
        }
      }
      for (const py of this.riftPylons) {
        if (!py.active || py.hp <= 0) continue;
        if (Math.hypot(py.x - g.x, py.y + py.height * 0.5 - g.y, py.z - g.z) <= radius + py.radius) {
          this.damageRiftPylon(py, dmg, [py.x, py.y + py.height * 0.5, py.z]);
          anyHit = true;
        }
      }
      for (const obj of this.objectiveNodes) {
        if (!obj.active || obj.completed || obj.hp <= 0) continue;
        if (obj.kind !== 'sky-core' && obj.kind !== 'train-engine') continue;
        if (Math.hypot(obj.x - g.x, obj.y + obj.height * 0.55 - g.y, obj.z - g.z) <= radius + obj.radius) {
          this.damageObjectiveNode(obj, dmg, [obj.x, obj.y + obj.height * 0.55, obj.z]);
          anyHit = true;
        }
      }
    } else {
      // arc-seeker
      const radius = 5.0;
      const dmg = Math.round(
        (130 + this.wave * 30) * 1.3 * this.mods.damageMult * this.mods.novaPowerMult * styleDmgMult
      );
      this.sound.playNova();
      this.shakeMag = Math.max(this.shakeMag, 0.72);
      this.spawnRing(g.x, Math.max(0.25, g.y), g.z, [0.0, 0.82, 1.0], radius);
      this.spawnBurst(g.x, Math.max(0.4, g.y), g.z, [0.0, 0.82, 1.0], 28);
      this.pushText(g.x, g.y + 1.4, g.z, 'ARC SEEKER!', '#00D2FF', 21, true, false, undefined, 'callout');

      let chainAnchor: EnemyEntity | null = null;
      let nearestD = Infinity;
      for (const e of [...this.enemies]) {
        if (e.dead || !this.enemies.includes(e)) continue;
        const dist = Math.hypot(e.x - g.x, e.y + e.bodyHeight * 0.5 - g.y, e.z - g.z);
        if (dist < nearestD && dist <= 12) {
          nearestD = dist;
          chainAnchor = e;
        }
        if (dist <= radius + e.bodyRadius) {
          const res = this.damageEnemy(e, dmg, 'shock', true, 1.5, false, true, undefined, false, false, {
            killSource: 'grenade',
          });
          if (!res.killed && !e.dead) {
            this.applyEnemyHitImpact(e, e.x - g.x, e.z - g.z, 1.25, false);
          }
          anyHit = true;
          if (res.killed) anyKill = true;
        }
      }
      if (chainAnchor) {
        this.fireChainLightning(
          chainAnchor,
          [g.x, g.y + 0.5, g.z],
          Math.round(dmg * 0.72),
          'shock',
          4,
          [0.0, 0.82, 1.0]
        );
      }
      for (const c of [...this.crates]) {
        if (c.hp <= 0) continue;
        if (Math.hypot(c.x - g.x, c.y + 0.5 - g.y, c.z - g.z) <= radius + c.halfSize) {
          c.hp = 0;
          this.handleCrateDestroyed(c);
          anyHit = true;
        }
      }
      for (const ms of [...this.homingMissiles]) {
        if (Math.hypot(ms.x - g.x, ms.y - g.y, ms.z - g.z) <= radius + ms.radius) {
          this.interceptHomingMissile(ms);
          anyHit = true;
        }
      }
      for (const py of this.riftPylons) {
        if (!py.active || py.hp <= 0) continue;
        if (Math.hypot(py.x - g.x, py.y + py.height * 0.5 - g.y, py.z - g.z) <= radius + py.radius) {
          this.damageRiftPylon(py, dmg, [py.x, py.y + py.height * 0.5, py.z]);
          anyHit = true;
        }
      }
      for (const obj of this.objectiveNodes) {
        if (!obj.active || obj.completed || obj.hp <= 0) continue;
        if (obj.kind !== 'sky-core' && obj.kind !== 'train-engine') continue;
        if (Math.hypot(obj.x - g.x, obj.y + obj.height * 0.55 - g.y, obj.z - g.z) <= radius + obj.radius) {
          this.damageObjectiveNode(obj, dmg, [obj.x, obj.y + obj.height * 0.55, obj.z]);
          anyHit = true;
        }
      }
    }

    if (anyKill) {
      this.hitMarkerTimer = 0.22;
      this.hitMarkerMaxTimer = 0.22;
      this.hitMarkerKill = true;
      this.hitMarkerCrit = true;
      this.hitMarkerHeadshot = false;
      this.hitMarkerLayer = 'flesh';
    } else if (anyHit) {
      this.hitMarkerTimer = Math.max(this.hitMarkerTimer, 0.14);
      this.hitMarkerMaxTimer = this.hitMarkerTimer;
      this.hitMarkerCrit = true;
      this.hitMarkerHeadshot = false;
      this.hitMarkerLayer = 'flesh';
    }
  }

  private updateSingularities(dt: number): void {
    for (let i = this.singularities.length - 1; i >= 0; i--) {
      const s = this.singularities[i];
      s.life -= dt;
      let pulledSet = this.singularityPulledIds.get(s.id);
      if (!pulledSet) {
        pulledSet = new Set();
        this.singularityPulledIds.set(s.id, pulledSet);
      }

      if (s.hostile) {
        // V14 Zero Reaper Hostile Void Singularity Pull: pulls player toward vortex center (escapable with Dash/Grapple/Jump!)
        const pdx = s.x - this.playerX;
        const pdz = s.z - this.playerZ;
        const pd = Math.hypot(pdx, pdz);
        if (pd <= s.radius && pd > 0.65 && !this.ffylActive && !this.campaignTimerFrozen) {
          const pullSpd = 6.8 * (1 - pd / (s.radius * 1.35));
          const stepP = Math.min(pd - 0.55, Math.max(2.2, pullSpd) * dt);
          const resolvedP = resolveHorizontalCollision(
            this.playerX + (pdx / pd) * stepP,
            this.playerY,
            this.playerZ + (pdz / pd) * stepP,
            PLAYER_RADIUS,
            this.getPlayerBodyHeight(),
            this.crates
          );
          this.playerX = resolvedP.x;
          this.playerZ = resolvedP.z;
        }
        if (Math.random() < dt * 42 && this.particles.length < 660) {
          const ang = Math.random() * Math.PI * 2;
          const r = 1.1 + Math.random() * (s.radius * 0.6);
          this.particles.push({
            x: s.x + Math.cos(ang) * r,
            y: s.y + (Math.random() - 0.3) * 1.4,
            z: s.z + Math.sin(ang) * r,
            vx: -Math.cos(ang) * 8.2 - Math.sin(ang) * 3.8,
            vy: 0.7,
            vz: -Math.sin(ang) * 8.2 + Math.cos(ang) * 3.8,
            rgb: [1.0, 0.14, 0.48],
            size: 0.18,
            life: 0.28,
            maxLife: 0.28,
            gravity: 0,
          });
        }
        if (s.life <= 0) {
          this.singularities.splice(i, 1);
          this.singularityPulledIds.delete(s.id);
          this.sound.playSingularityBoom();
          this.shakeMag = Math.max(this.shakeMag, 0.85);
          this.spawnRing(s.x, s.y, s.z, [1.0, 0.14, 0.48], s.radius * 0.8);
          this.spawnBurst(s.x, s.y + 0.5, s.z, [0.78, 0.18, 1.0], 34);
          if (
            !this.ffylActive &&
            !this.campaignTimerFrozen &&
            Math.hypot(this.playerX - s.x, this.playerZ - s.z) <= s.radius * 0.72 &&
            Math.abs(this.playerY - s.y) <= 3.6
          ) {
            this.damagePlayer(s.damage, s.x, s.z);
            this.pushText(s.x, s.y + 1.8, s.z, '☠ 死神奇点内爆!', '#FF2D6F', 22, true, false, undefined, 'callout');
          }
        }
        continue;
      }

      // Pull enemies toward vortex center
      for (const e of [...this.enemies]) {
        if (e.dead || !this.enemies.includes(e)) continue;
        const dx = s.x - e.x;
        const dz = s.z - e.z;
        const d = Math.hypot(dx, dz);
        if (d <= s.radius) {
          pulledSet.add(e.id);
          if (d > 0.45) {
            const isBossLike = e.kind === 'boss' || e.kind === 'archon';
            const pullSpd = isBossLike ? 3.2 : 12.8;
            const step = Math.min(d - 0.35, pullSpd * dt);
            if (!ENEMY_SPECS[e.kind].isAerial) {
              const resolved = resolveHorizontalCollision(
                e.x + (dx / d) * step,
                e.y,
                e.z + (dz / d) * step,
                e.bodyRadius,
                e.bodyHeight,
                this.crates
              );
              e.x = resolved.x;
              e.z = resolved.z;
              if (!isBossLike) {
                const baseFloor = sampleSupportHeight(e.x, e.z, e.y, e.bodyRadius);
                e.y = lerp(e.y, Math.max(baseFloor, s.y + 0.55), Math.min(1, dt * 6));
              }
            } else {
              const b = this.getBounds();
              e.x = clamp(e.x + (dx / d) * step, b.minX + 2, b.maxX - 2);
              e.z = clamp(e.z + (dz / d) * step, b.minZ + 2, b.maxZ - 2);
              e.y = lerp(e.y, Math.max(1.5, s.y + 1.4), Math.min(1, dt * 2.5));
            }
          }
        }
      }

      if (pulledSet.size >= 2 && !pulledSet.has(-999)) {
        pulledSet.add(-999);
        this.triggerComicCallout('singularity');
      }

      if (Math.random() < dt * 40 && this.particles.length < 660) {
        const ang = Math.random() * Math.PI * 2;
        const r = 1.2 + Math.random() * (s.radius * 0.65);
        this.particles.push({
          x: s.x + Math.cos(ang) * r,
          y: s.y + (Math.random() - 0.3) * 1.4,
          z: s.z + Math.sin(ang) * r,
          vx: -Math.cos(ang) * 7.5 - Math.sin(ang) * 3.5,
          vy: 0.8,
          vz: -Math.sin(ang) * 7.5 + Math.cos(ang) * 3.5,
          rgb: [0.71, 0.42, 1.0],
          size: 0.16,
          life: 0.28,
          maxLife: 0.28,
          gravity: 0,
        });
      }

      if (s.life <= 0) {
        this.singularities.splice(i, 1);
        this.singularityPulledIds.delete(s.id);
        this.sound.playSingularityBoom();
        this.shakeMag = Math.max(this.shakeMag, 1.05);
        this.spawnRing(s.x, s.y, s.z, [0.71, 0.42, 1.0], s.radius);
        this.spawnRing(s.x, s.y + 0.3, s.z, [0.0, 0.85, 1.0], s.radius * 0.64);
        this.spawnBurst(s.x, s.y + 0.5, s.z, [0.71, 0.42, 1.0], 38);
        this.pushText(s.x, s.y + 1.8, s.z, '奇点内爆 IMPLOSION!', '#B66CFF', 24, true, false, undefined, 'callout');
        this.addStylePoints('singularity-boom', '奇点内爆!', 24, '#B66CFF');

        let anyKill = false;
        let anyHit = false;
        for (const e of [...this.enemies]) {
          if (e.dead || !this.enemies.includes(e)) continue;
          const dist = Math.hypot(e.x - s.x, e.y + e.bodyHeight * 0.5 - s.y, e.z - s.z);
          if (dist <= s.radius + e.bodyRadius) {
            const res = this.damageEnemy(e, s.damage, 'shock', true, 1.5, false, true, undefined, false, false, {
              killSource: 'grenade',
            });
            if (!res.killed && !e.dead) {
              this.applyEnemyHitImpact(e, e.x - s.x, e.z - s.z, 1.35, false);
            }
            anyHit = true;
            if (res.killed) anyKill = true;
          }
        }
        for (const c of [...this.crates]) {
          if (c.hp <= 0) continue;
          if (Math.hypot(c.x - s.x, c.y + 0.5 - s.y, c.z - s.z) <= s.radius + c.halfSize) {
            c.hp = 0;
            this.handleCrateDestroyed(c);
          }
        }
        for (const ms of [...this.homingMissiles]) {
          if (Math.hypot(ms.x - s.x, ms.y - s.y, ms.z - s.z) <= s.radius + ms.radius) {
            this.interceptHomingMissile(ms);
          }
        }
        for (const py of this.riftPylons) {
          if (!py.active || py.hp <= 0) continue;
          if (Math.hypot(py.x - s.x, py.y + py.height * 0.5 - s.y, py.z - s.z) <= s.radius + py.radius) {
            this.damageRiftPylon(py, s.damage, [py.x, py.y + py.height * 0.5, py.z]);
            anyHit = true;
          }
        }
        for (const obj of this.objectiveNodes) {
          if (!obj.active || obj.completed || obj.hp <= 0) continue;
          if (obj.kind !== 'sky-core' && obj.kind !== 'train-engine') continue;
          if (Math.hypot(obj.x - s.x, obj.y + obj.height * 0.55 - s.y, obj.z - s.z) <= s.radius + obj.radius) {
            this.damageObjectiveNode(obj, s.damage, [obj.x, obj.y + obj.height * 0.55, obj.z]);
            anyHit = true;
          }
        }
        if (anyKill) {
          this.hitMarkerTimer = 0.22;
          this.hitMarkerMaxTimer = 0.22;
          this.hitMarkerKill = true;
          this.hitMarkerCrit = true;
          this.hitMarkerHeadshot = false;
          this.hitMarkerLayer = 'flesh';
        } else if (anyHit) {
          this.hitMarkerTimer = Math.max(this.hitMarkerTimer, 0.14);
          this.hitMarkerMaxTimer = this.hitMarkerTimer;
          this.hitMarkerCrit = true;
          this.hitMarkerHeadshot = false;
          this.hitMarkerLayer = 'flesh';
        }
      }
    }
  }

  /** V6 Pure BL4 Aerial Anchor Zipline ([V]): zip to high-altitude Grapple Anchor & open 3.5s aerial-kill window */
  public triggerGrapple(): boolean {
    if (this.hunterId === 'jiahao') return false;
    if (this.phase !== 'playing' || this.ffylActive || this.grappleCooldown > 0) return false;

    const eye = this.getEyePos();
    const fwd = cameraForward(this.yaw, this.pitch);

    const anchorMinDot = Math.cos((18 * Math.PI) / 180);
    let bestAnchor: GrappleAnchor3D | null = null;
    let bestAnchorDot = anchorMinDot;
    for (const a of this.grappleAnchors) {
      const dx = a.x - eye[0];
      const dy = a.y - eye[1];
      const dz = a.z - eye[2];
      const d = Math.hypot(dx, dy, dz);
      if (d < 3.0 || d > 32) continue;
      const dot = (dx * fwd[0] + dy * fwd[1] + dz * fwd[2]) / d;
      if (dot >= bestAnchorDot) {
        bestAnchorDot = dot;
        bestAnchor = a;
      }
    }

    if (bestAnchor) {
      this.pulseBulletTime(0.3);
      const dx = bestAnchor.x - eye[0];
      const dy = bestAnchor.y - eye[1];
      const dz = bestAnchor.z - eye[2];
      const d = Math.hypot(dx, dy, dz) || 1;
      const launchSpd = 24;
      this.playerVx = (dx / d) * launchSpd;
      this.playerVz = (dz / d) * launchSpd;
      this.playerVy = Math.max(10.5, (dy / d) * launchSpd + 4.2);
      this.grounded = false;
      this.coyoteTimer = 0;
      this.isSliding = false;
      this.isCrouching = false;
      this.crouchToggleActive = false;
      this.doubleJumpAvailable = true;
      this.grappleAirKillWindow = 3.5;
      this.slideJumpBoostTimer = Math.max(this.slideJumpBoostTimer, 1.65);
      this.bhopGraceTimer = 0;
      this.slideSpeedLines = Math.max(this.slideSpeedLines, 1.0);
      this.grappleBeam = {
        active: true,
        mode: 'anchor',
        targetX: bestAnchor.x,
        targetY: bestAnchor.y,
        targetZ: bestAnchor.z,
        life: 0.34,
        maxLife: 0.34,
      };
      this.grappleCooldown = this.grappleMaxCooldown;
      this.sound.playGrappleShoot();
      this.spawnRing(bestAnchor.x, bestAnchor.y, bestAnchor.z, [0.0, 0.92, 1.0], 3.2);
      this.addStylePoints('grapple-zip', '飞索腾空!', 12, '#00D2FF');
      this.emitHud();
      return true;
    }

    return false;
  }

  private computeNearbyTerminal(): NearbyTerminalPrompt | null {
    if (this.phase !== 'playing' || this.ffylActive) return null;

    if (this.vaultPortal && this.vaultPortal.active) {
      const horizD = Math.hypot(this.playerX - this.vaultPortal.x, this.playerZ - this.vaultPortal.z);
      const dy = this.playerY - this.vaultPortal.y;
      if (horizD <= Math.max(3.8, this.vaultPortal.radius + 1.2) && dy >= -1.6 && dy <= 4.4) {
        const kb = this.controlPrefs.keybinds;
        const jiahaoJetUsesInteract =
          this.hunterId === 'jiahao' &&
          matchesCustomBindCode(kb.interact, this.controlPrefs.jiahaoJetKey, kb);
        const interactKey = jiahaoJetUsesInteract
          ? `[${formatKeyCode(kb.salvage)}]`
          : `[${formatKeyCode(kb.interact)}]`;
        return {
          kind: 'portal',
          title: this.vaultPortal.title ?? '凯罗斯秘藏传送门',
          subtitle: this.vaultPortal.subtitle ?? '保留全部装备、升级与分数，跃迁第二幕【轨道裂隙堡垒】',
          costLabel: `免费跃迁 ${interactKey}`,
          canAfford: true,
          accentHex: this.vaultPortal.accentHex ?? '#00D2FF',
        };
      }
    }

    if (this.getArena().hasTerminals !== false) {
      const sm = this.slotMachine;
      const smDist = Math.hypot(this.playerX - sm.x, this.playerZ - sm.z);
      if (smDist <= 3.6 && Math.abs(this.playerY - sm.y) <= 2.4) {
        const canPay = this.meta.vaultShards >= 3 || this.score >= 500;
        return {
          kind: 'slot',
          title: '莫西霓虹老虎机',
          subtitle:
            sm.spinningTimer > 0
              ? '霓虹转轮狂转中...'
              : '摇出红字传奇 / 宝藏狂徒 / 全员过载 / 炸弹陷阱',
          costLabel: this.meta.vaultShards >= 3 ? '3 秘藏碎片' : '500 积分',
          canAfford: canPay && sm.spinningTimer <= 0 && sm.cooldown <= 0,
          accentHex: '#E298A7',
        };
      }

      const us = this.upgradeStation;
      const usDist = Math.hypot(this.playerX - us.x, this.playerZ - us.z);
      if (usDist <= 3.6 && Math.abs(this.playerY - us.y) <= 2.4) {
        const gunSlot = this.isKnifeActive() ? this.lastGunSlot : this.activeSlot;
        const w = this.weapons[gunSlot];
        const modeText = w && this.wave > w.level ? `升至 W${this.wave} 级` : '超频伤害 +10%';
        return {
          kind: 'forge',
          title: '马库斯武器升级台',
          subtitle: w ? `强化【${w.name}】(${modeText})` : '强化当前主武器',
          costLabel: '3 秘藏碎片',
          canAfford: this.meta.vaultShards >= 3 && us.cooldown <= 0 && Boolean(w),
          accentHex: '#FFB900',
        };
      }
    }

    if (this.gameMode === 'extraction-delve' && this.delveRoomCleared && !this.delveExtractActive) {
      for (const obj of this.objectiveNodes) {
        if (!obj.active || obj.locked) continue;
        if (obj.kind !== 'extract-pod' && obj.kind !== 'delve-gate') continue;
        const d = Math.hypot(this.playerX - obj.x, this.playerY - obj.y, this.playerZ - obj.z);
        if (d <= 4.2) {
          const kb = this.controlPrefs.keybinds;
          const jiahaoJetUsesInteract =
            this.hunterId === 'jiahao' &&
            matchesCustomBindCode(kb.interact, this.controlPrefs.jiahaoJetKey, kb);
          const interactKey = jiahaoJetUsesInteract
            ? `[${formatKeyCode(kb.salvage)}]`
            : `[${formatKeyCode(kb.interact)}]`;
          if (obj.kind === 'extract-pod') {
            return {
              kind: 'extract-pod',
              title: '🟢 撤离空投舱（安全入库）',
              subtitle: `拉闸守点 ${DELVE_EXTRACT_DURATION_SEC}s，安全带出本局全部背包枪械与芯片进 24 格永久保险库！`,
              costLabel: `拉闸撤离 ${interactKey}`,
              canAfford: true,
              accentHex: '#35F2A1',
            };
          }
          if (this.delveDepth < DELVE_MAX_DEPTH) {
            return {
              kind: 'delve-gate',
              title: `🔴 深潜裂隙门 → 第 ${this.delveDepth + 1} 层`,
              subtitle: '继续深入更高危金库！红字/珍珠与稀有芯片爆率飙升，但阵亡仅保安全箱！',
              costLabel: `继续深潜 ${interactKey}`,
              canAfford: true,
              accentHex: '#FF4D6D',
            };
          }
        }
      }
    }

    if (this.vaultShrine && !this.vaultShrine.used) {
      const sh = this.vaultShrine;
      const shDist = Math.hypot(this.playerX - sh.x, this.playerZ - sh.z);
      if (shDist <= 3.6 && Math.abs(this.playerY - sh.y) <= 2.6) {
        const meta = SHRINE_META[sh.kind];
        return {
          kind: 'shrine',
          title: meta.name,
          subtitle: meta.subtitle,
          costLabel: meta.costLabel,
          canAfford: true,
          accentHex: meta.accentHex,
        };
      }
    }

    return null;
  }

  private handleInteractPress(): void {
    if (this.phase !== 'playing') return;
    if (this.hunterId === 'jiahao') {
      const kb = this.controlPrefs.keybinds;
      if (matchesCustomBindCode(kb.interact, this.controlPrefs.jiahaoJetKey, kb)) {
        this.triggerJiahaoJet();
      } else if (this.computeNearbyTerminal()) {
        this.interactNearbyTerminal();
      }
      return;
    }
    const loot = this.findInspectedLoot();
    const term = this.computeNearbyTerminal();
    if (loot && !term) {
      this.pickupInspectedLoot();
      return;
    }
    if (!loot && term) {
      this.interactNearbyTerminal();
      return;
    }
    if (loot && term) {
      const lootDist = Math.hypot(loot.x - this.playerX, loot.y - this.playerY, loot.z - this.playerZ);
      const tx =
        term.kind === 'portal' && this.vaultPortal
          ? this.vaultPortal.x
          : term.kind === 'slot'
            ? this.slotMachine.x
            : term.kind === 'shrine' && this.vaultShrine
              ? this.vaultShrine.x
              : this.upgradeStation.x;
      const tz =
        term.kind === 'portal' && this.vaultPortal
          ? this.vaultPortal.z
          : term.kind === 'slot'
            ? this.slotMachine.z
            : term.kind === 'shrine' && this.vaultShrine
              ? this.vaultShrine.z
              : this.upgradeStation.z;
      const termDist = Math.hypot(tx - this.playerX, tz - this.playerZ);
      if (lootDist <= termDist) {
        this.pickupInspectedLoot();
      } else {
        this.interactNearbyTerminal();
      }
    }
  }

  public interactNearbyTerminal(): boolean {
    const term = this.computeNearbyTerminal();
    this.nearbyTerminal = term;
    if (!term) return false;
    if (term.kind === 'portal') return this.enterVaultPortal();
    if (term.kind === 'slot') return this.spinSlotMachine();
    if (term.kind === 'shrine') return this.activateShrine();
    if (term.kind === 'extract-pod') return this.startDelveExtract();
    if (term.kind === 'delve-gate') return this.enterNextDelveDepth();
    return this.useUpgradeStation();
  }

  public enterVaultPortal(): boolean {
    if (this.phase !== 'playing' || !this.vaultPortal || !this.vaultPortal.active) return false;
    if (this.campaignActive && this.campaignGateAdvance) {
      const opts = this.campaignGateAdvance;
      const accentRgb = this.vaultPortal.accentRgb ?? [0.0, 0.88, 1.0];
      this.campaignGateAdvance = null;
      this.campaignTimerFrozen = false;
      this.vaultPortal = null;
      this.awaitingPortalWarp = false;
      this.portalAutoEnterDelay = 0;
      this.nearbyTerminal = null;
      this.trainEscapeActive = false;
      this.sound.playPortalWarp();
      const ok = this.advanceCampaignStage(opts);
      if (ok) {
        this.spawnRing(this.playerX, this.playerY + 0.5, this.playerZ, accentRgb, 8.0);
        this.triggerComicCallout('portal');
      }
      return ok;
    }
    const targetArena = this.vaultPortal.targetArena;
    this.arenaId = targetArena;
    setActiveArena(targetArena);
    const arena = this.getArena();

    this.playerX = arena.playerSpawn[0];
    this.playerY = arena.playerSpawn[1];
    this.playerZ = arena.playerSpawn[2];
    this.skyLastSafePos = [...arena.playerSpawn];
    this.skyLastSafeYaw = 0;
    this.playerVx = 0;
    this.playerVy = 0;
    this.playerVz = 0;
    this.yaw = 0;
    this.pitch = 0;
    this.grounded = true;
    this.doubleJumpAvailable = true;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.isSliding = false;
    this.isCrouching = false;
    this.bhopGraceTimer = 0;
    this.camStepOffsetY = 0;
    this.invulnTimer = 1.6;
    this.clearTriggerFlow();

    // Clear plaza transients while preserving full weapons, backpack, upgrades, mods, score, anarchyStacks, meta & style!
    this.enemies = [];
    this.enemyProjectiles = [];
    this.loots = [];
    this.mines = [];
    this.thrownWeapons = [];
    this.grappleAirKillWindow = 0;
    this.grappleBeam = null;
    this.activeGrenades = [];
    this.resetJiahaoState();
    this.singularities = [];
    this.singularityPulledIds.clear();
    this.homingMissiles = [];
    this.meteorStrikes = [];
    this.activeBarrier = null;
    this.swordWaves = [];
    this.energyOrbs = [];
    this.bossCrystals = [];
    this.bossLaser = null;
    this.tracers = [];
    this.rings = [];
    this.particles = [];
    this.floatingTexts = [];
    this.targetDamageAccumMap.clear();
    this.damageIndicators = [];
    this.vaultPortal = null;
    this.awaitingPortalWarp = false;
    this.portalAutoEnterDelay = 0;
    this.archonSecondSalvoTimer = 0;
    this.nearbyTerminal = null;
    this.lowGravPulseTimer = 0;
    this.lowGravPulseCooldown = 14;
    this.lowGravPulseAlpha = 0;
    this.playerCryoSlowTimer = 0;
    this.resetViewModelRecoil();
    this.impactFrameTimer = 0;
    this.impactVictimId = null;
    this.impactVictimPose = null;
    this.sfxOnomatopoeiaCooldown = 0;
    this.camPunchPitch = 0;
    this.camPunchPitchVel = 0;
    this.xpGems = [];
    this.orbitalBlades = [];
    this.autoDrones = [];
    this.towerLavaY = TOWER_LAVA_START_Y;
    this.camPunchRoll = 0;
    this.camPunchRollVel = 0;
    this.fovKick = 0;
    this.fovKickVel = 0;
    this.camStepOffsetY = 0;
    this.bhopGraceTimer = 0;
    this.killFlashTimer = 0;
    this.hitMarkerTimer = 0;
    this.hitMarkerMaxTimer = 0.14;
    this.hitMarkerKill = false;
    this.hitMarkerCrit = false;
    this.hitMarkerHeadshot = false;
    this.hitMarkerBreak = null;
    this.hitMarkerLayer = null;
    this.protectedRewardLootIds.clear();
    this.vampiricProjectileOwner.clear();
    // V9 Clear Act 1 arena transients while preserving weapons, enchants, scrolls, score & upgrades
    this.vaultCoins = [];
    this.parriedProjectiles = [];
    this.riftPylons = [];
    this.pylonsTotal = 0;
    this.vaultBeacon = null;
    this.vaultShrine = null;
    this.hazardPools = [];
    this.microMissiles = [];
    this.parryFlashTimer = 0;
    this.beatHitFlashTimer = 0;
    this.routeChoices = [];
    this.activeWaveRoute = null;
    this.mountainStacks = 0;
    this.pendingExtraUpgrades = 0;
    this.adrenalineTimer = 0;

    this.spawnCrates();
    this.spawnJumpPads();
    this.spawnGrappleAnchors();
    this.initTerminals();

    const nextWave = this.wave === 5 ? 6 : Math.max(6, this.wave);
    this.wave = nextWave;
    this.startWave(nextWave);
    this.syncActiveMusicTrack(true);
    this.triggerStageIntroBriefing();
    this.sound.playPortalWarp();
    this.spawnRing(this.playerX, this.playerY + 0.5, this.playerZ, [0.0, 0.88, 1.0], 8.0);
    this.triggerComicCallout('portal');
    this.showBanner('✦ 已跃迁至第二幕【轨道裂隙堡垒】· 全装备继承 · 准备迎战猩红执政官!', '#FF4D4D', 3.4);
    this.emitHud(true);
    return true;
  }

  public spinSlotMachine(forcedOutcome?: SlotMachineOutcome): boolean {
    if (this.phase !== 'playing' || this.ffylActive) return false;
    if (this.slotMachine.spinningTimer > 0 || this.slotMachine.cooldown > 0) return false;

    if (this.meta.vaultShards >= 3) {
      this.meta.vaultShards -= 3;
      this.persistMeta();
    } else if (this.score >= 500) {
      this.score -= 500;
    } else if (!forcedOutcome) {
      this.showBanner('🎰 莫西老虎机需要 3 秘藏碎片或 500 积分!', '#E298A7', 1.8);
      this.emitHud();
      return false;
    }

    let outcome: SlotMachineOutcome;
    if (forcedOutcome) {
      outcome = forcedOutcome;
    } else {
      const r = this.rng();
      outcome =
        r < 0.24 ? 'jackpot' : r < 0.42 ? 'goblin' : r < 0.64 ? 'overcharge' : r < 0.84 ? 'shards' : 'bomb';
    }

    this.slotPendingOutcome = outcome;
    this.slotMachine.spinningTimer = 1.2;
    this.slotMachine.usesThisWave += 1;
    this.sound.playSlotSpin();
    this.showBanner('🎰 莫西霓虹老虎机转轮狂转中...祝你好运，秘藏猎人!', '#E298A7', 1.3);
    this.emitHud();
    return true;
  }

  private resolveSlotMachineOutcome(): void {
    const outcome = this.slotPendingOutcome ?? 'shards';
    this.slotPendingOutcome = null;
    this.slotMachine.lastOutcome = outcome;
    this.slotMachine.lastOutcomeTimer = 3.2;
    this.slotMachine.cooldown = 1.0;
    const sm = this.slotMachine;

    if (outcome === 'jackpot') {
      const dropX = sm.x + (sm.x < 0 ? 1.6 : -1.6);
      const dropZ = sm.z - 1.6;
      const jackpotDrop = this.dropLootAt(dropX, dropZ, this.wave + 1, 'legendary');
      this.protectedRewardLootIds.add(jackpotDrop.id);
      this.sound.playSlotJackpot();
      this.spawnRing(sm.x, sm.y + 0.6, sm.z, [1.0, 0.78, 0.1], 5.5);
      this.spawnBurst(sm.x, sm.y + 1.4, sm.z, [1.0, 0.78, 0.1], 32);
      this.triggerComicCallout('slotJackpot');
      this.addStylePoints('slot-jackpot', '头奖神枪!', 25, '#FFB900');
      this.showBanner('🎰 JACKPOT! 莫西头奖——直接吐出一把具名红字传奇神枪!', '#FFB900', 3.0);
    } else if (outcome === 'goblin') {
      const b = this.getBounds();
      const gx = clamp(sm.x + (sm.x < 0 ? 2.2 : -2.2), b.minX + 3, b.maxX - 3);
      const gz = clamp(sm.z - 2.4, b.minZ + 3, b.maxZ - 3);
      this.spawnEnemy('goblin', [gx, sampleDropFloorHeight(gx, gz), gz]);
      this.spawnRing(sm.x, sm.y + 0.6, sm.z, [1.0, 0.82, 0.12], 5.0);
      this.showBanner('🎰 狂徒蹦机！一只黄金寻宝狂徒从老虎机里钻了出来!', '#FFB900', 2.8);
    } else if (outcome === 'overcharge') {
      this.ffylActive = false;
      this.ffylTimeLeft = 0;
      this.hp = this.maxHp;
      if (this.mods.shieldLockedZero) {
        this.shield = 0;
      } else {
        this.shield = this.maxShield;
      }
      this.novaCooldown = 0;
      this.jiahaoStrobeCooldown = 0;
      this.grenadeCooldown = 0;
      this.addStylePoints('slot-overcharge', '霓虹过载!', 40, '#00D2FF');
      this.sound.playSlotJackpot();
      this.spawnRing(sm.x, sm.y + 0.6, sm.z, [0.0, 0.88, 1.0], 5.5);
      this.showBanner('🎰 OVERCHARGE! 满血满盾 · 大招与手雷就绪 · +40 风格点数!', '#00D2FF', 2.8);
    } else if (outcome === 'shards') {
      this.grantVaultShards(8);
      this.sound.playSalvage();
      this.spawnBurst(sm.x, sm.y + 1.4, sm.z, [1.0, 0.8, 0.2], 24);
      this.showBanner('🎰 碎片喷泉！获得 +8 秘藏碎片!', '#FFB900', 2.4);
    } else {
      this.activeGrenades.push({
        id: this.nextEntityId++,
        mod: 'cluster-bounce',
        x: sm.x,
        y: sm.y + 1.35,
        z: sm.z - 1.15,
        vx: (this.playerX - sm.x) * 0.35,
        vy: 4.2,
        vz: (this.playerZ - sm.z) * 0.35,
        life: 1.6,
        bouncesLeft: 1,
        isSlotTrap: true,
        rgb: [1.0, 0.22, 0.2],
      });
      this.sound.playSlotBomb();
      this.triggerComicCallout('slotBomb');
      this.showBanner('💣 警告！莫西老虎机吐出一颗 1.6s 倒计时实弹手雷——快滑铲闪避!', '#FF4D4D', 2.4);
    }
    this.emitHud();
  }

  public useUpgradeStation(): boolean {
    if (this.phase !== 'playing' || this.ffylActive || this.upgradeStation.cooldown > 0) return false;
    if (this.meta.vaultShards < 3) {
      this.showBanner('🔧 马库斯武器升级台需要 3 秘藏碎片!', '#FFB900', 1.8);
      this.emitHud();
      return false;
    }
    const gunSlot = this.isKnifeActive() ? this.lastGunSlot : this.activeSlot;
    const cur = this.weapons[gunSlot];
    if (!cur) return false;

    this.meta.vaultShards -= 3;
    this.persistMeta();

    const { weapon: upgraded, overcharged } = upgradeWeaponToWave(cur, this.wave);
    if (upgraded.isAwm) {
      upgraded.magSize = 999;
      upgraded.ammo = 999;
    } else {
      upgraded.magSize = Math.max(1, Math.round(upgraded.baseMagSize * this.mods.magMult));
      upgraded.ammo = upgraded.magSize;
    }
    this.weapons[gunSlot] = upgraded;

    this.upgradeStation.flash = 1.0;
    this.upgradeStation.cooldown = 0.6;
    this.sound.playWeaponForge();
    this.spawnRing(this.upgradeStation.x, this.upgradeStation.y + 0.6, this.upgradeStation.z, [1.0, 0.78, 0.1], 4.8);
    this.spawnBurst(this.upgradeStation.x, this.upgradeStation.y + 1.4, this.upgradeStation.z, [1.0, 0.78, 0.1], 24);
    this.showBanner(
      `🔧 马库斯锻造完成：【${upgraded.name}】${overcharged ? '超频强化 +10% 伤害' : `升至 W${upgraded.level} 级`}（伤害 ${upgraded.damage}）!`,
      '#FFB900',
      2.8
    );
    if (this.hunterId === 'jiahao' && upgraded.isAwm) {
      this.grantJiahaoAwmXp(45, '马库斯锻造');
    }
    this.emitHud();
    return true;
  }

  public interceptHomingMissile(m: HomingMissile3D): void {
    const idx = this.homingMissiles.indexOf(m);
    if (idx < 0) return;
    this.homingMissiles.splice(idx, 1);
    this.sound.playMissileIntercept();
    this.spawnRing(m.x, m.y, m.z, [0.0, 0.92, 1.0], 4.0);
    this.spawnBurst(m.x, m.y, m.z, [1.0, 0.78, 0.14], 22);
    this.pushText(m.x, m.y + 0.6, m.z, '拦截飞弹! +18', '#00D2FF', 18, true, false, undefined, 'callout');
    this.addStylePoints('missile-intercept', '拦截飞弹!', 18, '#00D2FF');
    this.hitMarkerTimer = Math.max(this.hitMarkerTimer, 0.18);
    this.hitMarkerMaxTimer = this.hitMarkerTimer;
    this.hitMarkerCrit = true;
    this.hitMarkerHeadshot = false;
    this.hitMarkerLayer = 'armor';

    // 4m aerial splash explosion damaging nearby enemies (Pitfall #1 snapshot guard)
    const splashDmg = Math.max(45, Math.round(m.damage * 1.45));
    for (const e of [...this.enemies]) {
      if (e.dead || !this.enemies.includes(e)) continue;
      const d = Math.hypot(e.x - m.x, e.y + e.bodyHeight * 0.55 - m.y, e.z - m.z);
      if (d <= 4.0 + e.bodyRadius) {
        this.damageEnemy(e, splashDmg, 'incendiary', true, 1.35, false, false, [e.x, e.y + e.bodyHeight * 0.6, e.z], false, false, {
          killSource: 'gun',
        });
      }
    }
  }

  private updateHomingMissiles(dt: number): void {
    for (let i = this.homingMissiles.length - 1; i >= 0; i--) {
      const m = this.homingMissiles[i];
      m.life -= dt;
      if (m.life <= 0) {
        this.homingMissiles.splice(i, 1);
        this.spawnBurst(m.x, m.y, m.z, m.rgb, 10);
        continue;
      }

      const prevPos: Vec3 = [m.x, m.y, m.z];
      const tx = this.playerX - m.x;
      const ty = this.playerY + 1.15 - m.y;
      const tz = this.playerZ - m.z;
      const dist = Math.hypot(tx, ty, tz) || 1;
      const spd = 13.5;
      m.vx = lerp(m.vx, (tx / dist) * spd, Math.min(1, dt * 3.4));
      m.vy = lerp(m.vy, (ty / dist) * spd, Math.min(1, dt * 3.4));
      m.vz = lerp(m.vz, (tz / dist) * spd, Math.min(1, dt * 3.4));

      const stepX = m.vx * dt;
      const stepY = m.vy * dt;
      const stepZ = m.vz * dt;
      const stepDist = Math.hypot(stepX, stepY, stepZ);

      if (Math.random() < dt * 26) {
        this.spawnBurst(m.x, m.y, m.z, m.rgb, 1);
      }

      if (stepDist > 1e-4) {
        const dir: Vec3 = [stepX / stepDist, stepY / stepDist, stepZ / stepDist];
        if (this.activeBarrier) {
          const hitBarrier = rayIntersectsBarrier(prevPos, dir, this.activeBarrier, stepDist + m.radius, 0.16);
          if (hitBarrier) {
            this.activeBarrier.flash = 0.9;
            this.spawnBurst(hitBarrier.point[0], hitBarrier.point[1], hitBarrier.point[2], [1.0, 0.82, 0.2], 12);
            this.sound.playBarrierBlock();
            this.homingMissiles.splice(i, 1);
            continue;
          }
        }
        const hitWall = raycastWorldGeometry(prevPos, dir, stepDist + m.radius);
        if (hitWall.hit) {
          this.spawnBurst(hitWall.point[0], hitWall.point[1], hitWall.point[2], m.rgb, 10);
          this.homingMissiles.splice(i, 1);
          continue;
        }
      }

      m.x += stepX;
      m.y += stepY;
      m.z += stepZ;

      const horizD = Math.hypot(m.x - this.playerX, m.z - this.playerZ);
      if (
        horizD <= PLAYER_RADIUS + m.radius + 0.18 &&
        m.y >= this.playerY - 0.1 &&
        m.y <= this.playerY + this.getPlayerBodyHeight() + 0.2
      ) {
        this.homingMissiles.splice(i, 1);
        this.spawnRing(m.x, m.y, m.z, m.rgb, 3.2);
        this.spawnBurst(m.x, m.y, m.z, m.rgb, 18);
        this.damagePlayer(m.damage, prevPos[0], prevPos[2]);
      }
    }
  }

  private updateMeteorStrikes(dt: number): void {
    for (let i = this.meteorStrikes.length - 1; i >= 0; i--) {
      const ms = this.meteorStrikes[i];
      if (!ms.detonated) {
        ms.telegraphTimer -= dt;
        if (ms.telegraphTimer <= 0) {
          ms.detonated = true;
          ms.beamLife = 0.55;
          this.sound.playArchonMeteor();
          this.shakeMag = Math.max(this.shakeMag, 0.72);
          this.spawnRing(ms.x, ms.y + 0.25, ms.z, [1.0, 0.26, 0.16], ms.radius);
          this.spawnBurst(ms.x, ms.y + 0.6, ms.z, [1.0, 0.42, 0.16], 28);
          this.tracers.push({
            x0: ms.x,
            y0: ms.y + 24,
            z0: ms.z,
            x1: ms.x,
            y1: ms.y,
            z1: ms.z,
            rgb: [1.0, 0.24, 0.18],
            life: 0.42,
            maxLife: 0.42,
          });
          const horizD = Math.hypot(this.playerX - ms.x, this.playerZ - ms.z);
          if (horizD <= ms.radius + PLAYER_RADIUS && Math.abs(this.playerY - ms.y) <= 2.6) {
            this.damagePlayer(ms.damage, ms.x, ms.z);
          }
        }
      } else {
        ms.beamLife -= dt;
        if (ms.beamLife <= 0) {
          this.meteorStrikes.splice(i, 1);
        }
      }
    }
  }

  private updateArchonAi(e: EnemyEntity, dt: number, speedMult: number): void {
    // V11 Blocking #1 Fix: honor 3.5s stunned vulnerability after all 3 Sky Archon shield crystals shatter!
    if (e.state === 'stunned') {
      e.vx = 0;
      e.vy = 0;
      e.vz = 0;
      e.stunTimer = Math.max(0, (e.stunTimer ?? 0) - dt);
      if (e.stunTimer <= 0) {
        e.state = 'chase';
        e.fireCooldown = 1.2;
      }
      return;
    }

    const mayhem = this.getMayhemDef();
    const overdrive = Boolean(e.phase2Triggered);
    const toPlayerX = this.playerX - e.x;
    const toPlayerZ = this.playerZ - e.z;
    const horizDist = Math.hypot(toPlayerX, toPlayerZ) || 1;

    // Hovering flight & strafe orbit (y = 2.8..4.6m in Citadel, elevated 6.5..10.5m in Sky Islands & Orbital Train)
    const isSky = this.arenaId === 'sky-islands';
    const isOrbitalTrain = this.arenaId === 'train-orbital';
    const baseHoverY = isSky ? 8.2 : isOrbitalTrain ? 7.6 : 3.6;
    const targetY = baseHoverY + Math.sin(this.elapsed * 1.9 + e.bobPhase) * 0.85;
    const sign = Math.sin(this.elapsed * 0.35) >= 0 ? 1 : -1;
    const tanX = (-toPlayerZ / horizDist) * sign;
    const tanZ = (toPlayerX / horizDist) * sign;
    const radialFactor = horizDist > 20 ? 0.55 : horizDist < 12 ? -0.45 : 0;
    const dirX = tanX + (toPlayerX / horizDist) * radialFactor;
    const dirZ = tanZ + (toPlayerZ / horizDist) * radialFactor;
    const dirLen = Math.hypot(dirX, dirZ) || 1;
    const isBlinded = (e.blindTimer ?? 0) > 0;
    const spd = e.speed * (overdrive ? 1.2 : 1.0) * speedMult * (isBlinded ? 0.25 : 1.0);
    const b = this.getBounds();

    e.vx = (dirX / dirLen) * spd;
    e.vz = (dirZ / dirLen) * spd;
    e.vy = clamp((targetY - e.y) * (isBlinded ? 1.8 : 2.8), isBlinded ? -2.5 : -4.5, isBlinded ? 2.5 : 4.5);
    e.x = isOrbitalTrain
      ? clamp(e.x + e.vx * dt, -8.5, 8.5)
      : clamp(e.x + e.vx * dt, b.minX + 3.0, b.maxX - 3.0);
    e.z = isOrbitalTrain
      ? clamp(e.z + e.vz * dt, -108.0, -86.0)
      : clamp(e.z + e.vz * dt, b.minZ + 3.0, b.maxZ - 3.0);
    e.y = clamp(
      e.y + e.vy * dt,
      isSky ? 6.2 : isOrbitalTrain ? 6.0 : 2.8,
      isSky ? 10.6 : isOrbitalTrain ? 10.2 : 4.6
    );

    // V13.4 Strobe blind briefly interrupts Archon attacks & slows orbit to 25% while preserving safe aerial hover
    if (isBlinded) {
      return;
    }

    // 1. Phase Blink teleport across 4 obstacle-free elevated aerial vantage points
    e.blinkCooldown = (e.blinkCooldown ?? 6.5) - dt;
    if (e.blinkCooldown <= 0) {
      this.spawnRing(e.x, e.y + 1.0, e.z, [1.0, 0.24, 0.22], 4.5);
      this.spawnBurst(e.x, e.y + 1.2, e.z, [1.0, 0.24, 0.22], 22);
      const vantageSpots: readonly Vec3[] = isSky
        ? [
            [-14.0, 8.2, -14.0],
            [14.0, 8.2, -14.0],
            [-14.0, 8.2, 14.0],
            [14.0, 8.2, 14.0],
          ]
        : isOrbitalTrain
          ? [
              [-6.5, 7.6, -93.0],
              [6.5, 7.6, -93.0],
              [-6.5, 8.2, -104.0],
              [6.5, 8.2, -104.0],
            ]
          : [
              [-15.0, 3.8, -14.5],
              [15.0, 3.8, -14.5],
              [-15.0, 3.8, 14.5],
              [15.0, 3.8, 14.5],
            ];
      const candidates = vantageSpots.filter((p) => Math.hypot(p[0] - e.x, p[2] - e.z) > 8.0);
      const chosen = candidates[Math.floor(this.rng() * candidates.length) % candidates.length] ?? vantageSpots[0];
      e.x = chosen[0];
      e.y = chosen[1] + (this.rng() - 0.5) * 0.4;
      e.z = chosen[2];
      this.sound.playWeaverBlink();
      this.spawnRing(e.x, e.y + 1.0, e.z, [1.0, 0.24, 0.22], 4.5);
      e.blinkCooldown = overdrive ? 5.0 : 6.5;
    }

    // 2. Orbital Meteor Strike Barrage (4 normal / 6 overdrive)
    e.meteorCooldown = (e.meteorCooldown ?? 4.8) - dt;
    if (e.meteorCooldown <= 0) {
      const count = overdrive ? 6 : 4;
      const meteorDmg = (34 + this.wave * 3.25) * mayhem.enemyDmgMult;
      for (let m = 0; m < count; m++) {
        const mx =
          m === 0
            ? clamp(this.playerX + this.playerVx * 0.45, b.minX + 3, b.maxX - 3)
            : clamp(
                this.playerX + Math.cos((m / (count - 1)) * Math.PI * 2 + this.rng() * 0.6) * (4.5 + this.rng() * 7.0),
                b.minX + 3,
                b.maxX - 3
              );
        const mz =
          m === 0
            ? clamp(this.playerZ + this.playerVz * 0.45, b.minZ + 3, b.maxZ - 3)
            : clamp(
                this.playerZ + Math.sin((m / (count - 1)) * Math.PI * 2 + this.rng() * 0.6) * (4.5 + this.rng() * 7.0),
                b.minZ + 3,
                b.maxZ - 3
              );
        const my = sampleDropFloorHeight(mx, mz);
        this.meteorStrikes.push({
          id: this.nextEntityId++,
          x: mx,
          y: my,
          z: mz,
          radius: 3.2,
          telegraphTimer: 1.35 + m * 0.12,
          maxTelegraph: 1.35 + m * 0.12,
          detonated: false,
          beamLife: 0,
          damage: meteorDmg,
        });
      }
      this.pushText(e.x, e.y + 3.8, e.z, '☄ 轨道陨石轰炸!', '#FF3B30', 22, true, false, undefined, 'callout');
      this.showBanner('☄ 猩红执政官召唤轨道陨石！快滑铲或抓钩离开红圈预警区!', '#FF4D4D', 2.4);
      e.meteorCooldown = overdrive ? 3.8 : 5.2;
    }

    // 3. 4 Interceptable Homing Missiles (Overdrive fires Twin Staggered Salvoes: 4 + 4!)
    const launchMissileSalvo = (elevOffset: number) => {
      const rightX = Math.cos(e.yaw);
      const rightZ = -Math.sin(e.yaw);
      const fwdX = Math.sin(e.yaw);
      const fwdZ = Math.cos(e.yaw);
      const msHp = Math.max(28, Math.round(38 + this.wave * 5));
      const msDmg = (34 + this.wave * 3.1) * mayhem.enemyDmgMult;
      for (let k = 0; k < 4; k++) {
        const lat = (k - 1.5) * 1.15;
        this.homingMissiles.push({
          id: this.nextEntityId++,
          x: e.x + rightX * lat + fwdX * 0.9,
          y: e.y + 2.4 + elevOffset + (k % 2) * 0.45,
          z: e.z + rightZ * lat + fwdZ * 0.9,
          vx: fwdX * 11 + rightX * lat * 3.5,
          vy: 2.2 + elevOffset,
          vz: fwdZ * 11 + rightZ * lat * 3.5,
          radius: 0.45,
          hp: msHp,
          damage: msDmg,
          life: 6.0,
          maxLife: 6.0,
          rgb: [1.0, 0.34, 0.16],
        });
      }
      this.sound.playTedioreThrow();
    };

    if (this.archonSecondSalvoTimer > 0) {
      this.archonSecondSalvoTimer -= dt;
      if (this.archonSecondSalvoTimer <= 0) {
        this.archonSecondSalvoTimer = 0;
        launchMissileSalvo(0.55);
      }
    }

    e.missileCooldown = (e.missileCooldown ?? 5.6) - dt;
    if (e.missileCooldown <= 0) {
      launchMissileSalvo(0);
      if (overdrive) {
        this.archonSecondSalvoTimer = 0.65;
        this.showBanner('⚠ 猩红执政官超载发射双波追踪导弹！开火或挥剑可凌空击落 (+18 风格)!', '#FF4D4D', 2.6);
      } else {
        this.showBanner('⚠ 猩红执政官发射 4 枚追踪导弹！开火或挥剑可凌空击落 (+18 风格)!', '#FF4D4D', 2.4);
      }
      e.missileCooldown = overdrive ? 4.5 : 6.0;
    }

    // 4. Crimson Plasma Tri-Volley
    e.fireCooldown -= dt;
    const origin: Vec3 = [e.x, e.y + ENEMY_SPECS.archon.eyeHeight, e.z];
    const target: Vec3 = [this.playerX, this.playerY + 1.25, this.playerZ];
    if (e.fireCooldown <= 0 && hasLineOfSight(origin, target)) {
      for (const spread of [-0.08, 0, 0.08]) {
        this.spawnEnemyShot(origin, target, 32, (25 + this.wave * 3.0) * mayhem.enemyDmgMult, [1.0, 0.24, 0.22], spread, 0.56);
      }
      e.fireCooldown = overdrive ? 0.9 : 1.22;
    }
  }

  public damagePlayer(rawAmount: number, sourceX?: number, sourceZ?: number): boolean {
    if (this.invulnTimer > 0 || this.phase !== 'playing' || this.campaignPendingAdvance || this.campaignTimerFrozen) return false;
    const jhDragonDr =
      this.hunterId === 'jiahao' && this.mods.jhDragonEvade && this.dragonStepStreak > 0
        ? clamp(this.dragonStepStreak * 0.06, 0, 0.3)
        : 0;
    const dmg = Math.max(1, Math.round(rawAmount * (1 - jhDragonDr)));
    this.shieldRegenDelay = 4.8;
    this.hitFlash = 0.22;
    this.shakeMag = Math.max(this.shakeMag, 0.55);

    // Style meter drops on taking damage
    this.styleScore = Math.max(0, this.styleScore - 24);
    this.styleRank = this.computeStyleRank(this.styleScore);

    if (sourceX !== undefined && sourceZ !== undefined) {
      this.damageIndicators.push({
        sourceX,
        sourceZ,
        life: 0.75,
        maxLife: 0.75,
      });
    }

    if (this.ffylActive) {
      this.ffylTimeLeft = Math.max(0.15, this.ffylTimeLeft - 0.45);
      this.sound.playPlayerHurt(false);
      return true;
    }

    if (this.shield > 0) {
      const prevShield = this.shield;
      if (dmg >= this.shield) {
        const overflow = dmg - this.shield;
        this.shield = 0;
        this.hp = Math.max(0, this.hp - overflow);
        this.shieldBreakFlash = 0.4;
        this.sound.playLayerBreak('shield');
        this.spawnRing(this.playerX, this.playerY + 0.5, this.playerZ, [0.0, 0.82, 1.0], 5.0);
        if (prevShield > 0 && this.mods.shieldNova) {
          this.triggerShieldBreakNova();
        }
        if (prevShield > 0) {
          this.emitChipTrigger('on-shield-break');
        }
      } else {
        this.shield -= dmg;
        this.sound.playPlayerHurt(true);
      }
    } else {
      this.hp = Math.max(0, this.hp - dmg);
      this.sound.playPlayerHurt(false);
    }

    this.invulnTimer = 0.34;

    if (this.hp <= 0 && !this.ffylActive) {
      if (this.gameMode === 'speedrun') {
        this.respawnAtSpeedrunCheckpoint();
        return true;
      }
      this.enterFightForYourLife();
    }
    return true;
  }

  private triggerVampiricHeal(enemyId: number): void {
    const owner = this.enemies.find((en) => en.id === enemyId && !en.dead);
    if (!owner || owner.eliteAffix !== 'vampiric') return;
    const healAmt = Math.max(1, Math.round((owner.maxShield + owner.maxFlesh) * 0.16));
    let rem = healAmt;
    if (owner.maxFlesh > 0 && owner.flesh < owner.maxFlesh && rem > 0) {
      const addF = Math.min(owner.maxFlesh - owner.flesh, rem);
      owner.flesh += addF;
      rem -= addF;
    }
    if (owner.maxShield > 0 && owner.shield < owner.maxShield && rem > 0) {
      const addS = Math.min(owner.maxShield - owner.shield, rem);
      owner.shield += addS;
      rem -= addS;
    }
    if (owner.maxArmor > 0 && owner.armor < owner.maxArmor && rem > 0) {
      const addA = Math.min(owner.maxArmor - owner.armor, rem);
      owner.armor += addA;
    }
    this.spawnRing(owner.x, owner.y + 0.85, owner.z, [0.83, 0.32, 1.0], owner.bodyRadius + 1.5);
    this.pushText(owner.x, owner.y + owner.headOffsetY + 0.7, owner.z, '+汲血', '#D452FF', 15, true, false, undefined, 'status');
  }

  private triggerCryoNovaElite(e: EnemyEntity): void {
    const rad = 4.5;
    this.spawnRing(e.x, e.y + 0.6, e.z, [0.04, 0.85, 0.88], rad);
    this.spawnBurst(e.x, e.y + 0.9, e.z, [0.22, 0.94, 1.0], 22);
    this.pushText(e.x, e.y + e.headOffsetY + 0.85, e.z, '❄ 冰霜新星!', '#09C5C1', 18, true, false, undefined, 'callout');
    const d = Math.hypot(this.playerX - e.x, this.playerY + 0.8 - (e.y + 0.8), this.playerZ - e.z);
    if (d <= rad + PLAYER_RADIUS) {
      this.damagePlayer((18 + this.wave * 2) * this.getMayhemDef().enemyDmgMult, e.x, e.z);
      this.playerCryoSlowTimer = Math.max(this.playerCryoSlowTimer, 0.9);
    }
  }

  private triggerShieldBreakNova(): void {
    const rad = 11.5;
    this.spawnRing(this.playerX, this.playerY + 0.5, this.playerZ, [0.0, 0.82, 1.0], rad);
    this.pushText(this.playerX, this.playerY + 2.2, this.playerZ, 'SHIELD NOVA!', '#00D2FF', 20, true, false);
    for (const e of [...this.enemies]) {
      if (e.dead || !this.enemies.includes(e)) continue;
      const d = Math.hypot(e.x - this.playerX, e.z - this.playerZ);
      if (d <= rad + e.bodyRadius) {
        this.damageEnemy(e, 95 + this.wave * 24, 'shock', false, 1.5, false, true);
      }
    }
  }

  public enterFightForYourLife(): void {
    this.cancelInspect();
    this.ffylActive = true;
    this.clearJiahaoJetFlightState();
    this.jiahaoKineticBoostTimer = 0;
    this.jiahaoStrobeTimer = 0;
    this.jiahaoStrobePulse = 0;
    this.jiahaoStrobeHitIds.clear();
    this.jiahaoAirPeakY = this.playerY;
    this.grappleAirKillWindow = 0;
    this.waveFfylCount += 1;
    const baseDur = [6.0, 4.2, 2.8, 1.8][Math.min(3, this.waveFfylCount - 1)];
    this.ffylMaxTime = baseDur + this.mods.ffylBonusTime;
    this.ffylTimeLeft = this.ffylMaxTime;
    this.showBanner(
      `⚠ 殊死一搏! ${this.ffylMaxTime.toFixed(1)} 秒内击杀任意敌人即可复活（本波第 ${this.waveFfylCount} 次倒地）!`,
      '#FF4D4D',
      3.0
    );
    this.emitHud();
  }

  private triggerSecondWind(): void {
    this.ffylActive = false;
    this.ffylTimeLeft = 0;
    this.jiahaoMissStreak = 0;
    this.hp = Math.round(this.maxHp * 0.58);
    this.shield = this.mods.shieldLockedZero ? 0 : this.maxShield;
    this.invulnTimer = 1.6;
    this.secondWindBuffTimer = 3.6;
    if (this.waveMode === 'adrenaline') {
      this.adrenalineTimer = 8.0;
    }
    this.shakeMag = Math.max(this.shakeMag, 1.1);
    this.sound.playSecondWind();
    this.spawnRing(this.playerX, this.playerY + 0.4, this.playerZ, [1.0, 0.725, 0.0], 10.5);
    this.showBanner('★ SECOND WIND! 绝地反击复活 · 火力与射速激增!', '#FFB900', 2.6);

    for (const e of this.enemies) {
      if (e.dead) continue;
      const dx = e.x - this.playerX;
      const dz = e.z - this.playerZ;
      const d = Math.hypot(dx, dz);
      if (d < 11 && d > 0.1) {
        const res = resolveHorizontalCollision(
          e.x + (dx / d) * 4.5,
          e.y,
          e.z + (dz / d) * 4.5,
          e.bodyRadius,
          e.bodyHeight,
          this.crates
        );
        e.x = res.x;
        e.z = res.z;
      }
    }
    this.emitHud();
  }

  private fireChainLightning(
    originEnemy: EnemyEntity,
    originPoint: Vec3,
    dmg: number,
    element: ElementId,
    hops: number,
    rgb: Vec3
  ): void {
    let currPos: Vec3 = originPoint;
    const visited = new Set<number>([originEnemy.id]);
    for (let h = 0; h < hops; h++) {
      let best: EnemyEntity | null = null;
      let bestDist = 11.5;
      for (const cand of [...this.enemies]) {
        if (cand.dead || !this.enemies.includes(cand) || visited.has(cand.id)) continue;
        const d = Math.hypot(cand.x - currPos[0], cand.y + 1 - currPos[1], cand.z - currPos[2]);
        if (d < bestDist) {
          bestDist = d;
          best = cand;
        }
      }
      if (!best) break;
      visited.add(best.id);
      const nextPos: Vec3 = [best.x, best.y + best.bodyHeight * 0.65, best.z];
      this.tracers.push({
        x0: currPos[0],
        y0: currPos[1],
        z0: currPos[2],
        x1: nextPos[0],
        y1: nextPos[1],
        z1: nextPos[2],
        rgb,
        life: 0.16,
        maxLife: 0.16,
        width: 0.042,
      });
      this.damageEnemy(best, dmg, element, false, 1.4, false, true, nextPos);
      currPos = nextPos;
    }
  }

  private spawnRing(x: number, y: number, z: number, rgb: Vec3, maxRadius: number): void {
    this.rings.push({
      x,
      y,
      z,
      radius: 0.4,
      maxRadius,
      rgb,
      life: 0.34,
      maxLife: 0.34,
    });
  }

  private spawnBurst(x: number, y: number, z: number, rgb: Vec3, count: number): void {
    for (let i = 0; i < count; i++) {
      if (this.particles.length >= 680) this.particles.shift();
      const theta = Math.random() * Math.PI * 2;
      const spd = 2.2 + Math.random() * 6.5;
      this.particles.push({
        x,
        y,
        z,
        vx: Math.cos(theta) * spd,
        vy: 1.5 + Math.random() * 5.2,
        vz: Math.sin(theta) * spd,
        rgb,
        size: 0.12 + Math.random() * 0.16,
        life: 0.25 + Math.random() * 0.35,
        maxLife: 0.6,
        gravity: -12.0,
      });
    }
  }

  private pushText(
    x: number,
    y: number,
    z: number,
    text: string,
    color: string,
    size: number,
    isCrit: boolean,
    isHeadshot: boolean,
    subText?: string,
    kind: 'damage' | 'status' | 'callout' | 'sfx' = 'callout'
  ): void {
    if (this.floatingTexts.length > 52) this.floatingTexts.shift();
    this.floatingTexts.push({
      x,
      y,
      z,
      vx: (Math.random() - 0.5) * 1.1,
      vy: isHeadshot ? 3.2 : isCrit ? 2.5 : 1.85,
      vz: (Math.random() - 0.5) * 1.1,
      text,
      subText,
      color,
      size,
      life: isHeadshot ? 0.95 : isCrit ? 0.8 : 0.62,
      maxLife: isHeadshot ? 0.95 : isCrit ? 0.8 : 0.62,
      isCrit,
      isHeadshot,
      kind,
    });
  }

  private resetViewModelRecoil(): void {
    this.vmRecoilPos = 0;
    this.vmRecoilFast = 0;
    this.vmRecoilFastVel = 0;
    this.vmRecoilSlow = 0;
    this.vmRecoilSlowVel = 0;
    this.vmRecoilPitch = 0;
    this.vmRecoilRoll = 0;
    this.hipFireBloom = 0;
    this.hipFireBloomHoldTimer = 0;
  }

  private stepDualRecoilSprings(dt: number): void {
    // Sub-step <= 8ms so stiff Fast Kick (k=900, c=42, omega=30, zeta=0.70) remains unconditionally stable across 20Hz..300Hz.
    const subSteps = Math.max(1, Math.ceil(dt / 0.008));
    const h = dt / subSteps;
    for (let i = 0; i < subSteps; i++) {
      const fastForce = -900 * this.vmRecoilFast - 42 * this.vmRecoilFastVel;
      this.vmRecoilFastVel += fastForce * h;
      this.vmRecoilFast = clamp(this.vmRecoilFast + this.vmRecoilFastVel * h, -0.06, 0.45);

      const slowForce = -135 * this.vmRecoilSlow - 18 * this.vmRecoilSlowVel;
      this.vmRecoilSlowVel += slowForce * h;
      this.vmRecoilSlow = clamp(this.vmRecoilSlow + this.vmRecoilSlowVel * h, -0.06, 0.45);
    }
    this.vmRecoilPos = clamp(this.vmRecoilFast + this.vmRecoilSlow, -0.06, 0.55);
  }

  private triggerImpactFrame(victimId: number | null, victim?: EnemyEntity): void {
    if (this.phase !== 'playing') return;
    this.impactFrameTimer = IMPACT_FRAME_DURATION;
    this.impactVictimId = victimId;
    if (victim && victimId !== null) {
      const bob =
        victim.kind === 'drone'
          ? Math.sin(this.elapsed * 6.5 + victim.bobPhase) * 0.12
          : victim.kind === 'goblin'
            ? Math.abs(Math.sin(this.elapsed * 11.5 + victim.bobPhase)) * 0.08
            : victim.kind === 'weaver'
              ? Math.sin(this.elapsed * 3.8 + victim.bobPhase) * 0.14
              : victim.kind === 'archon'
                ? Math.sin(this.elapsed * 2.6 + victim.bobPhase) * 0.22
                : 0;
      this.impactVictimPose = {
        id: victim.id,
        kind: victim.kind,
        x: victim.x,
        y: victim.y + bob,
        z: victim.z,
        yaw: victim.yaw,
        scale: victim.eliteAffix ? 1.12 : 1.0,
        isBossOrArchon: victim.kind === 'boss' || victim.kind === 'archon',
        isElite: Boolean(victim.eliteAffix),
      };
    } else {
      this.impactVictimPose = null;
    }
  }

  private emitComicSfx(
    x: number,
    y: number,
    z: number,
    text: '砰!' | '嚓!' | '碎!' | '叮!' | '轰!' | '逊!' | '咕咚!' | '唰!',
    color: string
  ): boolean {
    if (this.phase !== 'playing') return false;
    if (this.sfxOnomatopoeiaCooldown > 0) return false;
    let activeSfx = 0;
    for (let i = 0; i < this.floatingTexts.length; i++) {
      if (this.floatingTexts[i].kind === 'sfx') activeSfx += 1;
    }
    if (activeSfx >= 2) return false;
    this.sfxOnomatopoeiaCooldown = 0.14;
    if (this.floatingTexts.length > 52) this.floatingTexts.shift();
    this.floatingTexts.push({
      x,
      y,
      z,
      vx: (Math.random() - 0.5) * 0.6,
      vy: 1.45,
      vz: (Math.random() - 0.5) * 0.6,
      text,
      color,
      size: 28,
      life: 0.35,
      maxLife: 0.35,
      isCrit: true,
      isHeadshot: false,
      kind: 'sfx',
    });
    return true;
  }

  public step(rawDt: number): void {
    const dt = clamp(rawDt, 0.0001, 0.05);
    this.elapsed += dt;

    if (this.phase === 'title') {
      this.impactFrameTimer = 0;
      this.impactVictimId = null;
      this.impactVictimPose = null;
      this.advanceDynamicMusic(dt);
      const a = this.elapsed * 0.24;
      if (this.arenaId === 'sky-islands') {
        this.playerX = Math.cos(a) * 44;
        this.playerZ = Math.sin(a) * 44;
        this.playerY = 17.5;
        this.eyeHeight = 0;
        this.yaw = Math.atan2(-this.playerX, this.playerZ);
        this.pitch = -0.26;
      } else if (isTrainArenaId(this.arenaId)) {
        this.trainScrollDist += 62 * dt;
        const tz = -42 + Math.sin(a * 0.85) * 28;
        this.playerX = 16.5 + Math.cos(a * 0.7) * 3.0;
        this.playerZ = tz;
        this.playerY = 7.4;
        this.eyeHeight = 0;
        const lookZ = tz - 18;
        this.yaw = Math.atan2(0 - this.playerX, -(lookZ - this.playerZ));
        this.pitch = -0.22;
      } else if (this.arenaId === 'vertical-tower') {
        // V13.2 Unobstructed scenic spiral ascent sweep inside the open vertical tower shaft
        this.playerX = Math.cos(a * 0.75) * 10.5;
        this.playerZ = Math.sin(a * 0.75) * 10.5;
        this.playerY = 26.0 + Math.sin(a * 0.4) * 14.0;
        this.eyeHeight = 0;
        this.yaw = Math.atan2(-this.playerX, this.playerZ) + 0.55;
        this.pitch = 0.24;
      } else if (this.arenaId === 'speedrun-2') {
        this.playerX = Math.cos(a * 1.1) * 27;
        this.playerZ = Math.sin(a * 1.1) * 27;
        this.playerY = 16.5;
        this.eyeHeight = 0;
        this.yaw = Math.atan2(-this.playerX, this.playerZ);
        this.pitch = -0.28;
      } else if (this.arenaId.startsWith('speedrun-')) {
        const tz = -38 + Math.sin(a * 0.9) * 36;
        this.playerX = 16.5 * Math.cos(a * 0.55);
        this.playerZ = tz;
        this.playerY = 13.5;
        this.eyeHeight = 0;
        const lookZ = tz - 24;
        this.yaw = Math.atan2(0 - this.playerX, -(lookZ - this.playerZ));
        this.pitch = -0.26;
      } else {
        // V12.3 Unobstructed scenic elevated title sweep facing the central Vault dais & North-East Twin Moons
        this.playerX = Math.sin(a * 0.72) * 6.5;
        this.playerZ = 14.5 + Math.cos(a * 0.72) * 2.2;
        this.playerY = 9.2;
        this.eyeHeight = 0;
        this.yaw = Math.atan2(-this.playerX * 0.45, 20.5) * 0.65;
        this.pitch = -0.1;
      }
      for (const pad of this.jumpPads) {
        pad.pulse = (pad.pulse + dt * 2.5) % (Math.PI * 2);
      }
      for (const obj of this.objectiveNodes) {
        obj.pulse = (obj.pulse + dt * 2.6) % (Math.PI * 2);
      }
      for (const gate of this.trainLasers) {
        gate.phase = (gate.phase + dt) % gate.period;
        gate.beamOn = gate.phase < gate.period * 0.56;
      }
      return;
    }

    if (this.phase !== 'playing') {
      // V11 Zero-Shake Safeguard + V12.1 Impact Frame zeroing on Victory/Pause/GameOver/Upgrade/Inventory!
      this.impactFrameTimer = 0;
      this.impactVictimId = null;
      this.impactVictimPose = null;
      this.shakeMag = 0;
      this.camPunchPitch = 0;
      this.camPunchPitchVel = 0;
      this.camPunchRoll = 0;
      this.camPunchRollVel = 0;
      this.fovKick = 0;
      this.fovKickVel = 0;
      this.advanceDynamicMusic(dt);
      return;
    }

    // V11.7 rAF-aligned raw mouse look accumulation (consumed once per rendered frame BEFORE hitstop & physics!)
    this.consumePendingMouseLook();

    this.runElapsedSec += dt;
    if (this.campaignActive) {
      if (!this.campaignTimerFrozen && !this.campaignPendingAdvance) {
        this.campaignElapsedSec += dt;
        this.campaignStageElapsedSec += dt;
      }
      if (this.campaignPendingAdvance) {
        this.campaignPendingAdvance.delay -= dt;
        if (this.campaignPendingAdvance.delay <= 0) {
          const pending = this.campaignPendingAdvance;
          this.campaignPendingAdvance = null;
          const nextStage = CAMPAIGN_STAGES[this.campaignStageIndex + 1];
          const curStage = CAMPAIGN_STAGES[this.campaignStageIndex];
          this.openCampaignNextGate(pending, {
            freezeTimer: true,
            autoEnterDelay: 1.0,
            bannerText: nextStage
              ? `✦ 第 ${curStage?.index ?? this.campaignStageIndex + 1} 关通关 · 计时已冻结 · 走入中央大门或按 [E] 进第 ${nextStage.index} 关【${nextStage.shortName}】`
              : `👑 零号收割者伏诛 · 计时已冻结 · 跨入王座「终极凯旋金门」或按 [E] 完成 ${CAMPAIGN_STAGES.length}/${CAMPAIGN_STAGES.length} 完整战役!`,
          });
          return;
        }
      }
    }
    this.discardFlashTimer = Math.max(0, this.discardFlashTimer - dt);
    this.speedrunSurgeTimer = Math.max(0, this.speedrunSurgeTimer - dt);
    this.trainLaserHitCd = Math.max(0, this.trainLaserHitCd - dt);
    this.trainEngineLockTextCd = Math.max(0, this.trainEngineLockTextCd - dt);

    // V10 Global SUPERHOT Bullet Time ("Time Moves Only When You Move")
    if (this.bulletTimeMode) {
      this.bulletTimeUsedThisRun = true;
      this.bulletTimeActionPulse = Math.max(0, this.bulletTimeActionPulse - dt);
      const kb = this.controlPrefs.keybinds;
      const sec = this.controlPrefs.secondaryKeybinds;
      const moveKeyHeld =
        isActionHeld(this.keys, 'moveForward', kb, sec) ||
        isActionHeld(this.keys, 'moveBack', kb, sec) ||
        isActionHeld(this.keys, 'moveLeft', kb, sec) ||
        isActionHeld(this.keys, 'moveRight', kb, sec) ||
        isArrowFallbackHeld(this.keys, 'ArrowUp', kb, sec) ||
        isArrowFallbackHeld(this.keys, 'ArrowDown', kb, sec) ||
        isArrowFallbackHeld(this.keys, 'ArrowLeft', kb, sec) ||
        isArrowFallbackHeld(this.keys, 'ArrowRight', kb, sec) ||
        Math.hypot(this.touchMoveX, this.touchMoveY) > 0.12;
      const speedMoving =
        Math.hypot(this.playerVx, this.playerVz) > 0.65 ||
        Math.abs(this.playerVy) > 0.65 ||
        this.isSliding;
      let targetScale = 0.055;
      if (moveKeyHeld || speedMoving || this.bulletTimeActionPulse > 0) {
        targetScale = 1.0;
      } else if (this.bulletTimeLookDelta > 1.5) {
        targetScale = 0.14;
      }
      this.bulletTimeLookDelta = 0;
      this.worldTimeScale = lerp(
        this.worldTimeScale,
        targetScale,
        Math.min(1, dt * (targetScale > this.worldTimeScale ? 18 : 12))
      );
      const nowSlow = this.worldTimeScale < 0.35;
      if (nowSlow !== this.bulletTimeWasSlow) {
        this.bulletTimeWasSlow = nowSlow;
        this.sound.playBulletTimeShift(nowSlow);
      }
    } else {
      this.worldTimeScale = 1.0;
      this.bulletTimeWasSlow = false;
      this.bulletTimeLookDelta = 0;
    }

    // V11.3.1 Global 8-Track Dynamic Soundtrack (runs at real wall-clock dt across hitstop & bullet time!)
    this.advanceDynamicMusic(dt);

    // V12.1 Real-dt Impact Frame (<= 16ms, never stalls on hitstop) & Comic Onomatopoeia rate-limit decay
    if (this.impactFrameTimer > 0) {
      this.impactFrameTimer = Math.max(0, this.impactFrameTimer - dt);
      if (this.impactFrameTimer === 0) {
        this.impactVictimId = null;
        this.impactVictimPose = null;
      }
    }
    if (this.sfxOnomatopoeiaCooldown > 0) {
      this.sfxOnomatopoeiaCooldown = Math.max(0, this.sfxOnomatopoeiaCooldown - dt);
    }

    // V10.1 Impact-Only Hitstop: briefly freeze combat/world simulation for tactile crunch while
    // keeping player locomotion, jump pads, ADS/FOV & camera smoothing 100% full-framerate silky!
    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      this.stepJiahaoJetTimers(dt);
      [this.camPunchPitch, this.camPunchPitchVel] = this.stepSpringToZero(
        this.camPunchPitch,
        this.camPunchPitchVel,
        dt,
        -0.06,
        0.085
      );
      [this.camPunchRoll, this.camPunchRollVel] = this.stepSpringToZero(
        this.camPunchRoll,
        this.camPunchRollVel,
        dt,
        -0.055,
        0.055
      );
      [this.fovKick, this.fovKickVel] = this.stepSpringToZero(this.fovKick, this.fovKickVel, dt, -3.2, 4.2);
      this.vmMuzzleFlash = Math.max(0, this.vmMuzzleFlash - dt * 13);
      this.vmRecoilPitch = Math.max(0, this.vmRecoilPitch - dt * 5.8);
      this.vmRecoilRoll = lerp(this.vmRecoilRoll, 0, dampAlpha(12, dt));
      this.vmSwayX = lerp(this.vmSwayX, 0, dampAlpha(10, dt));
      this.vmSwayY = lerp(this.vmSwayY, 0, dampAlpha(10, dt));
      this.shakeMag = Math.max(0, this.shakeMag - dt * 4.5);
      this.slideSpeedLines = Math.max(
        0,
        this.slideSpeedLines - dt * (this.jiahaoJetStallTimer > 0 ? 5.2 : 3.2)
      );
      this.stepQuickSwitchAndDrawTimers(dt);
      this.stepAwmBolt(dt);
      this.dragonLungeTimer = Math.max(0, this.dragonLungeTimer - dt);
      this.dragonDiveDipTimer = Math.max(0, this.dragonDiveDipTimer - dt);
      if (this.dragonStepDecayTimer > 0) {
        this.dragonStepDecayTimer = Math.max(0, this.dragonStepDecayTimer - dt);
        if (this.dragonStepDecayTimer === 0) this.dragonStepStreak = 0;
      }
      this.stepDualRecoilSprings(dt);
      this.updateAimAndLaser(dt);

      if (this.updatePlayerPhysics(dt)) {
        return;
      }
      this.syncJiahaoFootC4Pos();
      if (this.tickJiahaoFootC4(dt)) {
        return;
      }
      this.updateJumpPads(dt);
      // Keep Speedrun millisecond timer & Finish Gate touch frame-exact even during 28ms kill-hitstop!
      if (this.gameMode === 'speedrun') {
        this.updateWorldModeState(dt, 0);
        if (this.phase !== 'playing') return;
      }
      this.tickHudFlush(dt);
      return;
    }

    // Timers & decays
    if (this.bannerTimer > 0) {
      this.bannerTimer = Math.max(0, this.bannerTimer - dt);
      if (this.bannerTimer === 0) this.bannerText = null;
    }
    if (this.introCard) {
      this.introCard.timeLeft = Math.max(0, this.introCard.timeLeft - dt);
      if (this.introCard.timeLeft <= 0) {
        this.introCard = null;
      }
    }
    if (this.comboTimer > 0) {
      this.comboTimer = Math.max(0, this.comboTimer - dt);
      if (this.comboTimer === 0) this.combo = 0;
    }

    // Action skill duration, V7 Style Rank cooldown acceleration & visual alphas
    const styleCdRate = this.getStyleCooldownRate();
    if (this.actionSkillActive) {
      this.actionSkillRemaining = Math.max(0, this.actionSkillRemaining - dt);
      if (this.actionSkillRemaining <= 0) {
        this.actionSkillActive = false;
        this.actionSkillRemaining = 0;
        this.emitHud();
      }
    } else {
      const novaRate = this.hunterId === 'jiahao' ? 1.0 : styleCdRate;
      this.novaCooldown = Math.max(0, this.novaCooldown - dt * novaRate);
    }
    this.stepJiahaoJetTimers(dt);
    this.stepJiahaoStrobe(dt);
    this.stepJiahaoC4Action(dt);
    this.stepTacticalWheel(dt);
    this.dragonLungeTimer = Math.max(0, this.dragonLungeTimer - dt);
    this.dragonDiveDipTimer = Math.max(0, this.dragonDiveDipTimer - dt);
    if (this.dragonStepDecayTimer > 0) {
      this.dragonStepDecayTimer = Math.max(0, this.dragonStepDecayTimer - dt);
      if (this.dragonStepDecayTimer === 0) {
        this.dragonStepStreak = 0;
      }
    }
    this.stepAwmBolt(dt);
    this.playerCryoSlowTimer = Math.max(0, this.playerCryoSlowTimer - dt);

    this.timeWarpAlpha = lerp(
      this.timeWarpAlpha,
      this.isActionSkillActiveFor('phase-hunt') ? 1 : 0,
      Math.min(1, dt * 8)
    );
    this.riftStormAlpha = lerp(
      this.riftStormAlpha,
      this.isActionSkillActiveFor('rift-blade-storm') ? 1 : 0,
      Math.min(1, dt * 8)
    );
    this.slashArcFlash = Math.max(0, this.slashArcFlash - dt * 4.5);
    this.reactionFlashTimer = Math.max(0, this.reactionFlashTimer - dt);
    this.bossInvulnTextCooldown = Math.max(0, this.bossInvulnTextCooldown - dt);

    // V9 Coin Recharge (3.2s/charge), Parry Flash, ROBOBEAT 120 BPM Beat Clock & Adrenaline Countdown
    this.parryFlashTimer = Math.max(0, this.parryFlashTimer - dt);
    this.beatHitFlashTimer = Math.max(0, this.beatHitFlashTimer - dt);
    if (this.coinCharges < this.coinMaxCharges) {
      this.coinRechargeTimer += dt;
      if (this.coinRechargeTimer >= 3.2) {
        this.coinRechargeTimer -= 3.2;
        this.coinCharges = Math.min(this.coinMaxCharges, this.coinCharges + 1);
        if (this.coinCharges >= this.coinMaxCharges) {
          this.coinRechargeTimer = 0;
        }
      }
    } else {
      this.coinRechargeTimer = 0;
    }
    if (this.vaultShrine) {
      this.vaultShrine.pulse = (this.vaultShrine.pulse + dt * 2.4) % (Math.PI * 2);
    }
    if (
      this.gameMode !== 'vertical-tower' &&
      this.waveMode === 'adrenaline' &&
      !this.ffylActive &&
      (this.enemies.length > 0 || this.spawnQueue.length > 0) &&
      this.waveClearDelay === 0
    ) {
      this.adrenalineTimer = Math.max(0, this.adrenalineTimer - dt);
      if (this.adrenalineTimer <= 0) {
        this.enterFightForYourLife();
      }
    }

    // V5 Citadel Orbital Low-Gravity Pulse (every 22s for 7s)
    if (this.arenaId === 'citadel') {
      if (this.lowGravPulseTimer > 0) {
        this.lowGravPulseTimer = Math.max(0, this.lowGravPulseTimer - dt);
        if (this.lowGravPulseTimer === 0) {
          this.lowGravPulseCooldown = 22.0;
        }
      } else {
        this.lowGravPulseCooldown -= dt;
        if (this.lowGravPulseCooldown <= 0) {
          this.lowGravPulseTimer = 7.0;
          this.sound.playLowGravPulse();
          this.showBanner('✦ 轨道低重力脉冲启动！7 秒内重力减半，畅爽立体空战!', '#00D2FF', 2.4);
          this.emitHud();
        }
      }
    } else {
      this.lowGravPulseTimer = 0;
    }
    this.lowGravPulseAlpha = lerp(
      this.lowGravPulseAlpha,
      this.lowGravPulseTimer > 0 ? 1 : 0,
      Math.min(1, dt * 6)
    );

    // V5/V6/V7 Grenade (accelerated by Style Rank) / Grapple / Comic Callout / Slot Machine / Forge / Vault Portal ticks
    this.grenadeCooldown = Math.max(0, this.grenadeCooldown - dt * styleCdRate);
    this.grappleCooldown = Math.max(0, this.grappleCooldown - dt);
    if (this.grappleAirKillWindow > 0) {
      if (this.grounded) {
        this.grappleAirKillWindow = 0;
      } else {
        this.grappleAirKillWindow = Math.max(0, this.grappleAirKillWindow - dt);
      }
    }
    if (this.grappleBeam) {
      this.grappleBeam.life -= dt;
      if (this.grappleBeam.life <= 0) {
        this.grappleBeam = null;
      }
    }
    if (this.comicCallout) {
      this.comicCallout.life -= dt;
      if (this.comicCallout.life <= 0) {
        this.comicCallout = null;
      }
    }
    this.slotMachine.cooldown = Math.max(0, this.slotMachine.cooldown - dt);
    if (this.slotMachine.lastOutcomeTimer > 0) {
      this.slotMachine.lastOutcomeTimer = Math.max(0, this.slotMachine.lastOutcomeTimer - dt);
      if (this.slotMachine.lastOutcomeTimer === 0) {
        this.slotMachine.lastOutcome = null;
      }
    }
    if (this.slotMachine.spinningTimer > 0) {
      this.slotMachine.spinningTimer = Math.max(0, this.slotMachine.spinningTimer - dt);
      if (this.slotMachine.spinningTimer === 0) {
        this.resolveSlotMachineOutcome();
      }
    }
    this.upgradeStation.flash = Math.max(0, this.upgradeStation.flash - dt * 2.5);
    this.upgradeStation.cooldown = Math.max(0, this.upgradeStation.cooldown - dt);

    if (this.vaultPortal && this.vaultPortal.active) {
      this.vaultPortal.pulse = (this.vaultPortal.pulse + dt * 3.2) % (Math.PI * 2);
      if (this.portalAutoEnterDelay > 0) {
        this.portalAutoEnterDelay = Math.max(0, this.portalAutoEnterDelay - dt);
      } else {
        const horizDist = Math.hypot(
          this.playerX - this.vaultPortal.x,
          this.playerZ - this.vaultPortal.z
        );
        const dy = this.playerY - this.vaultPortal.y;
        if (horizDist <= this.vaultPortal.radius && dy >= -1.2 && dy <= 4.2 && !this.ffylActive) {
          this.enterVaultPortal();
          return;
        }
      }
    }

    // Style rank smooth decay
    const styleIdx = STYLE_RANK_ORDER.indexOf(this.styleRank);
    if (this.styleScore > 0) {
      const decayRate = 3.0 + styleIdx * 1.35;
      this.styleScore = Math.max(0, this.styleScore - decayRate * dt);
      this.styleRank = this.computeStyleRank(this.styleScore);
    }
    this.styleRankPop = Math.max(0, this.styleRankPop - dt * 2.4);
    for (let i = this.styleEvents.length - 1; i >= 0; i--) {
      this.styleEvents[i].life -= dt;
      if (this.styleEvents[i].life <= 0) this.styleEvents.splice(i, 1);
    }

    // Wave contract speed-clear timer
    if (this.waveContract && !this.waveContract.completed && this.waveContract.kind === 'speed-clear') {
      this.waveContract.elapsed = (this.waveContract.elapsed ?? 0) + dt;
    }

    // Active Barrier lifetime & crosshair amp detection
    if (this.activeBarrier) {
      this.activeBarrier.life -= dt;
      this.activeBarrier.flash = Math.max(0, this.activeBarrier.flash - dt * 4);
      if (this.activeBarrier.life <= 0) {
        this.activeBarrier = null;
      }
    }
    if (this.activeBarrier && !this.isKnifeActive()) {
      const eye = this.getEyePos();
      const fwd = cameraForward(this.yaw, this.pitch);
      const wall = raycastWorldGeometry(eye, fwd, 40);
      this.ampCrosshairActive = rayIntersectsBarrier(eye, fwd, this.activeBarrier, wall.dist) !== null;
    } else {
      this.ampCrosshairActive = false;
    }

    if (this.isActionSkillActiveFor('rift-blade-storm')) {
      this.dashCooldown = 0;
    } else {
      this.dashCooldown = Math.max(0, this.dashCooldown - dt);
    }
    this.daedalusBuffTimer = Math.max(0, this.daedalusBuffTimer - dt);
    this.kickCooldown = Math.max(0, this.kickCooldown - dt);
    this.kickAnimTimer = Math.max(0, this.kickAnimTimer - dt);
    this.recoilJumpDampTimer = Math.max(0, this.recoilJumpDampTimer - dt);
    this.chipOverchargeTimer = Math.max(0, this.chipOverchargeTimer - dt);
    if (this.chipFlashToastTimer > 0) {
      this.chipFlashToastTimer = Math.max(0, this.chipFlashToastTimer - dt);
      if (this.chipFlashToastTimer === 0) this.chipFlashToast = null;
    }
    for (const ch of this.equippedChips) {
      if (ch.cooldownLeft > 0) ch.cooldownLeft = Math.max(0, ch.cooldownLeft - dt);
      if (ch.flashTimer > 0) ch.flashTimer = Math.max(0, ch.flashTimer - dt);
    }
    this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    this.secondWindBuffTimer = Math.max(0, this.secondWindBuffTimer - dt);
    this.hitFlash = Math.max(0, this.hitFlash - dt * 1.8);
    this.shieldBreakFlash = Math.max(0, this.shieldBreakFlash - dt * 2.2);
    this.killFlashTimer = Math.max(0, this.killFlashTimer - dt);
    this.slideSpeedLines = Math.max(
      0,
      this.slideSpeedLines - dt * (this.jiahaoJetStallTimer > 0 ? 5.2 : 3.2)
    );
    this.shakeMag = Math.max(0, this.shakeMag - dt * 4.5);
    this.crosshairBloom = Math.max(0, this.crosshairBloom - dt * 44);
    if (this.hipFireBloomHoldTimer > 0) {
      this.hipFireBloomHoldTimer = Math.max(0, this.hipFireBloomHoldTimer - dt);
    } else if (this.hipFireBloom > 0) {
      this.hipFireBloom = Math.max(0, this.hipFireBloom - dt * 5.0);
    }
    this.hitMarkerTimer = Math.max(0, this.hitMarkerTimer - dt);
    if (this.hitMarkerTimer === 0) {
      this.hitMarkerKill = false;
      this.hitMarkerCrit = false;
      this.hitMarkerHeadshot = false;
      this.hitMarkerBreak = null;
      this.hitMarkerLayer = null;
    }

    // V8 Critically-damped auto-recovering camera punch & FOV kick springs (zero aim drift!)
    [this.camPunchPitch, this.camPunchPitchVel] = this.stepSpringToZero(
      this.camPunchPitch,
      this.camPunchPitchVel,
      dt,
      -0.06,
      0.085
    );
    [this.camPunchRoll, this.camPunchRollVel] = this.stepSpringToZero(
      this.camPunchRoll,
      this.camPunchRollVel,
      dt,
      -0.055,
      0.055
    );
    [this.fovKick, this.fovKickVel] = this.stepSpringToZero(this.fovKick, this.fovKickVel, dt, -3.2, 4.2);
    this.meleeCooldown = Math.max(0, this.meleeCooldown - dt);
    this.meleeSwingTimer = Math.max(0, this.meleeSwingTimer - dt);
    if (this.meleeComboResetTimer > 0) {
      this.meleeComboResetTimer = Math.max(0, this.meleeComboResetTimer - dt);
      if (this.meleeComboResetTimer === 0) {
        this.meleeNextComboStep = 0;
      }
    }
    this.elementSwitchTimer = Math.max(0, this.elementSwitchTimer - dt);
    this.stepQuickSwitchAndDrawTimers(dt);
    if (this.inspectTimer > 0) {
      this.inspectTimer = Math.max(0, this.inspectTimer - dt);
      if (this.inspectTimer === 0) {
        this.inspectKind = 'none';
        this.inspectBanner = null;
        this.inspectChainCount = 0;
        this.emitHud();
      }
    }
    this.stepJiahaoEmote(dt);
    this.vmMuzzleFlash = Math.max(0, this.vmMuzzleFlash - dt * 13);
    this.vmRecoilPitch = Math.max(0, this.vmRecoilPitch - dt * 5.8);
    this.vmRecoilRoll = lerp(this.vmRecoilRoll, 0, dampAlpha(12, dt));
    this.vmSwayX = lerp(this.vmSwayX, 0, dampAlpha(10, dt));
    this.vmSwayY = lerp(this.vmSwayY, 0, dampAlpha(10, dt));

    // V12.1 Dual-layer snappy ViewModel recoil (Fast Kick + Sustained Climb)
    this.stepDualRecoilSprings(dt);

    // Weapon swap dip & midpoint switch (handles both 0.24s primary and 0.14s fast sidearm draw!)
    if (this.swapTimer > 0) {
      const prevT = this.swapTimer;
      const mid = this.swapDuration * 0.5;
      this.swapTimer = Math.max(0, this.swapTimer - dt);
      if (this.pendingSlot !== null && ((prevT > mid && this.swapTimer <= mid) || this.swapTimer <= 0)) {
        this.activeSlot = this.pendingSlot;
        this.pendingSlot = null;
        this.emitHud();
      }
    }

    // ADS & Canted Tactical Stance interpolation + live 3D laser raycast
    this.updateAimAndLaser(dt);
    const activeW = this.getActiveWeapon();

    // Ripper heat & Order ADS charge ticks
    if (!this.isKnifeActive() && activeW && activeW.manufacturer === 'ripper') {
      if (this.fireHeld && !this.reloading && this.swapTimer <= 0) {
        this.ripperHeat = clamp(this.ripperHeat + dt * 0.42, 0, 1);
      } else {
        this.ripperHeat = Math.max(0, this.ripperHeat - dt * 0.55);
      }
    } else {
      this.ripperHeat = Math.max(0, this.ripperHeat - dt * 1.4);
    }

    if (
      !this.isKnifeActive() &&
      activeW &&
      activeW.manufacturer === 'order' &&
      (this.adsAlpha > 0.35 || this.tacticalStanceAlpha > 0.35) &&
      !this.reloading
    ) {
      this.orderCharge = clamp(this.orderCharge + dt / 1.1, 0, 1);
    } else {
      this.orderCharge = Math.max(0, this.orderCharge - dt * 1.8);
    }

    // FFYL countdown
    if (this.ffylActive) {
      this.ffylTimeLeft -= dt;
      if (this.ffylTimeLeft <= 0) {
        this.triggerGameOver();
        return;
      }
    } else if (!this.mods.shieldLockedZero) {
      if (this.shieldRegenDelay > 0) {
        this.shieldRegenDelay = Math.max(0, this.shieldRegenDelay - dt);
      } else if (this.shield < this.maxShield) {
        this.shield = Math.min(this.maxShield, this.shield + (20 + this.maxShield * 0.1) * dt);
      }
    } else {
      this.maxShield = 0;
      this.shield = 0;
    }

    // Reload timer (Zero-Penalty Perfect Active Reload: sweet-spot window active until attempted, never jams!)
    this.activeReload.jammedTimer = 0;
    this.activeReload.perfectFlashTimer = Math.max(0, this.activeReload.perfectFlashTimer - dt);
    if (this.reloading) {
      this.reloadTimer -= dt;
      this.activeReload.active = !this.activeReload.attempted;
      this.activeReload.progress = clamp(1 - this.reloadTimer / Math.max(0.01, this.reloadDuration), 0, 1);
      if (this.reloadTimer <= 0) {
        this.reloading = false;
        this.reloadTimer = 0;
        this.activeReload.active = false;
        this.activeReload.progress = 0;
        this.activeReload.attempted = false;
        if (activeW) {
          activeW.ammo = activeW.magSize;
        }
        this.emitHud();
      }
    }

    // Player 3D Movement, Jump, Jump Pads & Slide Physics
    if (this.updatePlayerPhysics(dt)) {
      return;
    }
    this.syncJiahaoFootC4Pos();
    if (this.tickJiahaoFootC4(dt)) {
      return;
    }
    this.updateJumpPads(dt);

    // Firing / melee slash tick
    this.fireTimer = Math.max(0, this.fireTimer - dt);
    if (this.isKnifeActive()) {
      this.jiahaoJetBufferedFireTimer = 0;
      if (!this.fireHeld) this.meleeHoldArmed = true;
      if (this.fireHeld && this.meleeHoldArmed && this.meleeCooldown <= 0 && this.swapTimer <= 0) {
        this.triggerMeleeAttack(false);
      }
    } else {
      const jetLocked = this.hunterId === 'jiahao' && this.jiahaoJetLockTimer > 0;
      const wantBufferedJetFire =
        this.hunterId === 'jiahao' && !jetLocked && this.jiahaoJetBufferedFireTimer > 0;
      if (
        !jetLocked &&
        (this.fireHeld || wantBufferedJetFire) &&
        this.fireTimer <= 0 &&
        !this.reloading &&
        this.swapTimer <= 0
      ) {
        const isFresh = this.fireTriggerFresh || wantBufferedJetFire;
        this.fireTriggerFresh = false;
        this.jiahaoJetBufferedFireTimer = 0;
        this.fireActiveWeapon(!isFresh);
      }
    }

    // Wave spawning & Pitfall #4: classic arena wave lifecycle (skip in V10 Sky Islands / Train Heist / Speedrun!)
    const pylonsAlive = this.riftPylons.filter((p) => p.active && p.hp > 0).length;
    if (this.gameMode !== 'arena') {
      // Handled by updateWorldModeState() below
    } else if (this.spawnQueue.length > 0) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0 && this.enemies.length < 16) {
        const nextKind = this.spawnQueue.shift()!;
        this.spawnEnemy(nextKind);
        this.spawnTimer = nextKind === 'boss' || nextKind === 'archon' ? 1.2 : Math.max(0.48, 1.15 - this.wave * 0.05);
      }
    } else if (this.enemies.length === 0 && pylonsAlive === 0 && !this.awaitingPortalWarp) {
      if (this.waveClearDelay === 0) {
        this.enemyProjectiles = [];
        this.vampiricProjectileOwner.clear();
        this.bossCrystals = [];
        this.bossLaser = null;
        this.energyOrbs = [];
        this.homingMissiles = [];
        this.meteorStrikes = [];
        this.parriedProjectiles = [];
        this.microMissiles = [];
        this.hazardPools = [];

        // Boss wave clear grants +1 free Weapon Enchant Scroll organically!
        if (this.wave % 5 === 0) {
          this.enchantScrolls += 1;
        }

        if (
          this.waveContract &&
          !this.waveContract.completed &&
          this.waveContract.kind === 'speed-clear' &&
          (this.waveContract.elapsed ?? 0) <= (this.waveContract.timeLimit ?? 35)
        ) {
          this.advanceWaveContract('speed-clear', 1);
        }

        if (this.ffylActive) {
          this.ffylActive = false;
          this.ffylTimeLeft = 0;
          this.hp = Math.min(this.maxHp, Math.max(Math.round(this.maxHp * 0.45), this.hp));
          this.shield = this.mods.shieldLockedZero ? 0 : this.maxShield;
          this.showBanner('★ 波次肃清 · 殊死一搏自动脱离!', '#6BE858', 1.6);
        }

        // V7/V9.2 Curated Wave-Clear Weapon Drop (honors Mountain Shrine +1 tier bump & Boss wave Mountain payout!)
        const bumpRarityTier = (base: RarityId, steps: number): RarityId => {
          const order: RarityId[] = ['common', 'uncommon', 'rare', 'epic', 'legendary', 'pearl', 'seraph'];
          return order[Math.min(order.length - 1, Math.max(0, order.indexOf(base) + steps))];
        };
        const dropZ = this.arenaId === 'citadel' ? -3.5 : -2.5;
        if (this.wave % 5 !== 0) {
          const dropCount = 1 + this.mountainStacks;
          const baseMin: RarityId = this.wave >= 3 ? 'epic' : 'rare';
          const minRarity: RarityId =
            this.mountainStacks > 0 ? bumpRarityTier(baseMin, this.mountainStacks) : baseMin;
          let primaryReward: GroundLoot3D | null = null;
          for (let dIdx = 0; dIdx < dropCount; dIdx++) {
            const offsetX = dropCount === 1 ? 0 : (dIdx - (dropCount - 1) * 0.5) * 1.9;
            const rewardLoot = this.dropLootAt(offsetX, dropZ, this.wave, minRarity);
            this.protectedRewardLootIds.add(rewardLoot.id);
            if (!primaryReward) primaryReward = rewardLoot;
          }
          if (this.mountainStacks > 0) {
            this.grantVaultShards(6 * this.mountainStacks);
          }
          const floorY = sampleDropFloorHeight(0, dropZ);
          this.spawnRing(0, floorY + 0.45, dropZ, [1.0, 0.78, 0.1], 5.5);
          if (primaryReward) {
            const extraTag = this.mountainStacks > 0 ? ` ×${dropCount} 提档 (+${6 * this.mountainStacks} 碎片)` : '';
            this.showBanner(
              `✦ 波次肃清！中央祭坛空投精选武器：【${primaryReward.weapon.name}】${extraTag}`,
              RARITY_TABLE[primaryReward.weapon.rarity].hex,
              2.8
            );
          }
        } else if (this.mountainStacks > 0) {
          // Boss wave Mountain Shrine payout: extra elevated drop(s) + 6 shards per stack alongside Boss fountain + 1 scroll!
          const bossMountRarity = bumpRarityTier('legendary', this.mountainStacks);
          for (let dIdx = 0; dIdx < this.mountainStacks; dIdx++) {
            const offsetX = (dIdx - (this.mountainStacks - 1) * 0.5) * 1.9;
            const bonusLoot = this.dropLootAt(offsetX, dropZ - 1.2, this.wave + 1, bossMountRarity);
            this.protectedRewardLootIds.add(bonusLoot.id);
          }
          this.grantVaultShards(6 * this.mountainStacks);
          const floorY = sampleDropFloorHeight(0, dropZ);
          this.spawnRing(0, floorY + 0.45, dropZ, [0.0, 0.88, 1.0], 6.0);
          this.showBanner(
            `⛰ 山之挑战兑现！额外空投 ${this.mountainStacks} 把高阶神装 + ${6 * this.mountainStacks} 碎片 + 1 附魔卷轴!`,
            '#00D2FF',
            3.0
          );
        } else {
          this.showBanner('✦ BOSS 击破！额外获赠 +1 武器附魔卷轴（按 [Tab] 背包镶嵌）!', '#FFB900', 2.8);
        }

        const mayhem = this.getMayhemDef();
        this.meta.highestWave = Math.max(this.meta.highestWave, this.wave);
        if (this.wave >= 5 && this.mayhemLevel > this.meta.highestMayhemCleared) {
          this.meta.highestMayhemCleared = this.mayhemLevel;
        }
        this.grantVaultShards(Math.max(1, Math.round((1 + Math.floor(this.wave / 2)) * mayhem.shardMult)));
        this.evaluateAchievements();
        this.persistMeta();
        this.emitHud();
      }
      this.waveClearDelay += dt;
      const campaignStage = this.campaignActive ? CAMPAIGN_STAGES[this.campaignStageIndex] : null;
      const isCampaignArenaClear = Boolean(
        campaignStage &&
          campaignStage.mode === 'arena' &&
          campaignStage.arenaId === this.arenaId &&
          campaignStage.clearWave === this.wave
      );
      if (isCampaignArenaClear && this.waveClearDelay >= 0.15) {
        const nextStage = CAMPAIGN_STAGES[this.campaignStageIndex + 1];
        this.waveClearDelay = 0;
        this.openCampaignNextGate(
          {
            shardsBonus: this.wave === 5 ? 15 : 20,
            autoUpgradeGearToWave: this.wave === 5 ? 6 : 10,
            stashBonusRarity: this.wave === 10 ? 'pearl' : 'legendary',
          },
          {
            freezeTimer: true,
            autoEnterDelay: 1.0,
            bannerText: nextStage
              ? `✦ 第 ${campaignStage!.index} 关通关 · 计时已冻结 · 走入中央大门或按 [E] 进第 ${nextStage.index} 关【${nextStage.shortName}】`
              : undefined,
          }
        );
        return;
      }
      if (this.waveClearDelay >= 1.15) {
        this.enemyProjectiles = [];
        this.vampiricProjectileOwner.clear();
        this.bossCrystals = [];
        this.bossLaser = null;
        this.homingMissiles = [];
        this.meteorStrikes = [];
        this.parriedProjectiles = [];
        this.microMissiles = [];
        this.hazardPools = [];
        this.activeGrenades = this.activeGrenades.filter((g) => !g.isFootSelfC4);
        this.resetJiahaoState();
        this.ffylActive = false;
        this.ffylTimeLeft = 0;
        this.pendingExtraUpgrades = 0;
        this.routeChoices = [];
        this.upgradeChoices = pickUpgradeDraft(this.appliedUpgrades, this.rng, this.hunterId);
        this.hp = Math.min(
          this.maxHp,
          Math.max(Math.round(this.maxHp * 0.4), this.hp + Math.round(this.maxHp * 0.25))
        );
        this.shield = this.mods.shieldLockedZero ? 0 : this.maxShield;
        this.keys.clear();
        this.clearTouchInputs();
        this.clearCameraFeedback();
        this.upgradeTitle = '';
        // Set phase BEFORE exitPointerLock so pointerlockchange never switches to paused!
        this.phase = 'upgrade';
        this.releasePointerLock();
        this.emitHud(true);
        return;
      }
    }

    // Update Dash Mines
    for (let i = this.mines.length - 1; i >= 0; i--) {
      const m = this.mines[i];
      m.life -= dt;
      if (m.life <= 0) {
        this.mines.splice(i, 1);
        continue;
      }
      const triggered = this.enemies.some(
        (e) => !e.dead && Math.hypot(e.x - m.x, e.y - m.y, e.z - m.z) < e.bodyRadius + 2.2
      );
      if (triggered) {
        this.mines.splice(i, 1);
        const col = ELEMENT_TABLE[m.element].rgb;
        this.spawnRing(m.x, m.y + 0.3, m.z, col, m.radius);
        this.spawnBurst(m.x, m.y + 0.6, m.z, col, 22);
        this.pushText(m.x, m.y + 1.5, m.z, 'BOOM!', '#FFB900', 20, true, false);
        this.sound.playNova();
        for (const e of [...this.enemies]) {
          if (e.dead || !this.enemies.includes(e)) continue;
          if (Math.hypot(e.x - m.x, e.y - m.y, e.z - m.z) <= m.radius + e.bodyRadius) {
            this.damageEnemy(e, m.damage, m.element, false, 1.5, false, true);
          }
        }
      }
    }

    // Bullet-time worldDt (Global SUPERHOT Bullet Time + VEX Phase Hunt multiplicative stacking!)
    const worldDt = dt * this.worldTimeScale;
    const enemyTimeScale = this.isActionSkillActiveFor('phase-hunt') ? 0.34 : 1.0;
    const enemyDt = worldDt * enemyTimeScale;

    this.updateWorldModeState(dt, worldDt);
    if (this.phase !== 'playing') return;

    this.updateThrownWeapons(worldDt);
    this.updateThrownIcedTeaBottles(worldDt);
    this.updateActiveGrenades(worldDt);
    this.updateSwordWaves(worldDt);
    this.updateEnergyOrbs(worldDt);
    this.updateVaultCoins(worldDt);
    this.updateParriedProjectiles(worldDt);
    this.updateMicroMissiles(worldDt);
    this.updateHazardPools(worldDt);
    this.updateVaultBeacon(dt);
    if (this.phase !== 'playing') return;
    this.updateRiftPylons(enemyDt);
    this.updateEnemies(enemyDt);
    this.updateSingularities(worldDt);
    this.updateEnemyProjectiles(enemyDt);
    this.updateHomingMissiles(enemyDt);
    this.updateMeteorStrikes(enemyDt);
    this.updateBossLaser(enemyDt);

    // Settle Ground Loot physics cleanly onto floor/platform/ramp
    const gravityEff = this.getEffectiveGravity();
    const lootBounds = this.getBounds();
    for (const l of this.loots) {
      l.age += dt;
      l.x = clamp(l.x + l.vx * dt, lootBounds.minX + 2, lootBounds.maxX - 2);
      l.z = clamp(l.z + l.vz * dt, lootBounds.minZ + 2, lootBounds.maxZ - 2);
      l.vx *= Math.max(0, 1 - dt * 5.5);
      l.vz *= Math.max(0, 1 - dt * 5.5);
      const floorY = sampleSupportHeight(l.x, l.z, l.y, 0.25);
      l.vy += gravityEff * dt;
      l.y += l.vy * dt;
      if (l.y <= floorY) {
        l.y = floorY;
        l.vy = 0;
      }
    }

    for (const c of this.crates) {
      c.flash = Math.max(0, c.flash - dt * 6);
    }
    for (const cr of this.bossCrystals) {
      cr.flash = Math.max(0, cr.flash - dt * 5);
    }

    this.updateFxArrays(dt);
    this.inspectedLootCache = this.findInspectedLoot();
    this.nearbyTerminal = this.computeNearbyTerminal();

    // Coalesced React HUD flush (max ~20Hz during active combat, zero DOM spikes during rapid 3-1 tuck!)
    this.tickHudFlush(dt);
  }

  private updateWorldModeState(dt: number, worldDt: number): void {
    // 1. Pulse & flash all ModeObjectiveNode3Ds
    for (const obj of this.objectiveNodes) {
      obj.pulse = (obj.pulse + worldDt * 2.8) % (Math.PI * 2);
      obj.flash = Math.max(0, obj.flash - dt * 5);
    }

    // 2. Pulsing Train / Foundry Laser Gates (sliding at 1.08m cleanly clears yLow + 0.08!)
    for (const gate of this.trainLasers) {
      if (!gate.active) continue;
      gate.phase = (gate.phase + worldDt) % gate.period;
      gate.beamOn = gate.phase < gate.period * 0.56;
      if (gate.beamOn && this.trainLaserHitCd <= 0 && !this.ffylActive) {
        const dz = Math.abs(this.playerZ - gate.z);
        if (dz <= PLAYER_RADIUS + 0.22 && this.playerX >= gate.minX && this.playerX <= gate.maxX) {
          const pTop = this.playerY + this.getPlayerBodyHeight();
          if (pTop > gate.yLow + 0.08 && this.playerY < gate.yHigh) {
            this.trainLaserHitCd = 0.55;
            this.damagePlayer(28 * this.getMayhemDef().enemyDmgMult, this.playerX, gate.z);
            this.pushText(this.playerX, this.playerY + 1.8, gate.z, '⚡ 激光灼伤! 滑铲通过!', '#FF4D4D', 19, true, false, undefined, 'callout');
          }
        }
      }
    }

    // 3. Sky Islands & Stage 14 Orbital Reactor: dynamic aerial/ground reinforcements while cores remain alive
    if ((this.gameMode === 'sky-islands' || this.arenaId === 'orbital-reactor') && !this.skyBossSpawned) {
      this.skyReinforceTimer -= worldDt;
      if (this.skyReinforceTimer <= 0) {
        this.skyReinforceTimer = Math.max(8.0, 12.0 - (this.worldTier - 1) * 1.0);
        if (this.enemies.length < 14) {
          const pads = this.getArena().enemySpawnPads;
          const pad = pads[Math.floor(this.rng() * pads.length) % pads.length] ?? [0, 3.5, 0];
          const roll = this.rng();
          const kind: EnemyKind = roll < 0.48 ? 'drone' : roll < 0.8 ? 'trooper' : 'stalker';
          const sy = kind === 'drone' ? pad[1] + 3.2 : pad[1];
          const affix: EliteAffixId | undefined =
            this.worldTier >= 2 && this.rng() < 0.35
              ? ELITE_AFFIX_LIST[Math.floor(this.rng() * ELITE_AFFIX_LIST.length) % ELITE_AFFIX_LIST.length]
              : undefined;
          this.spawnEnemy(kind, [pad[0], sy, pad[2]], affix);
        }
      }
    }

    // 3b. V14 Original Finale Stage 13 (Neon Viaduct): all 4 Rift Pylons + bridge enemies cleared -> Open Stage 14 Gate!
    if (
      this.gameMode === 'campaign-finale' &&
      this.arenaId === 'neon-viaduct' &&
      !this.awaitingPortalWarp &&
      !this.campaignPendingAdvance
    ) {
      const alivePylons = this.riftPylons.filter((p) => p.active && p.hp > 0).length;
      if (alivePylons === 0 && this.enemies.length === 0) {
        const nextSt = CAMPAIGN_STAGES[this.campaignStageIndex + 1];
        this.openCampaignNextGate(
          {
            shardsBonus: 28,
            stashBonusRarity: 'pearl',
          },
          {
            freezeTimer: true,
            autoEnterDelay: 1.0,
            bannerText: nextSt
              ? `✦ 霓虹断桥肃清 · 计时已冻结 · 走入北端大门或按 [E] 进第 ${nextSt.index} 关【${nextSt.shortName}】`
              : undefined,
          }
        );
        return;
      }
    }

    // 4. Train Heist: rushing desert parallax, progressive car ambush squads & 35s self-destruct escape!
    if (this.gameMode === 'train-heist') {
      this.trainScrollDist += 62 * worldDt;
      const carIdx = this.getTrainCarIndex();
      for (let c = 1; c <= carIdx; c++) {
        if (!this.trainActivatedCars.has(c)) {
          this.spawnTrainCarSquad(c);
        }
      }
      if (this.trainEscapeActive) {
        this.trainEscapeTimer = Math.max(0, this.trainEscapeTimer - worldDt);
        this.trainAlarmTimer -= worldDt;
        if (this.trainAlarmTimer <= 0 && this.trainEscapeTimer > 0) {
          this.trainAlarmTimer = 3.0;
          this.sound.playTrainAlarm();
        }
        // Orbital Maglev Escape Twist: orbital plasma meteors track player's frantic dash back to Car 1!
        if (this.arenaId === 'train-orbital' && this.trainEscapeTimer > 1.5) {
          this.trainEscapeMeteorTimer -= worldDt;
          if (this.trainEscapeMeteorTimer <= 0) {
            this.trainEscapeMeteorTimer = Math.max(1.8, 2.7 - (this.worldTier - 1) * 0.15);
            const targetZ = clamp(this.playerZ + 4.5, -104, 14);
            const targetY = Math.max(1.0, sampleDropFloorHeight(this.playerX, targetZ));
            this.meteorStrikes.push({
              id: this.nextEntityId++,
              x: clamp(this.playerX + (this.rng() - 0.5) * 3.0, -5.5, 5.5),
              y: targetY,
              z: targetZ,
              radius: 3.1,
              telegraphTimer: 1.45,
              maxTelegraph: 1.45,
              detonated: false,
              beamLife: 0,
              damage: Math.round(32 * this.getMayhemDef().enemyDmgMult),
            });
          }
        }
        const pod = this.objectiveNodes.find((n) => n.kind === 'extract-pod' && n.active);
        if (pod && !this.ffylActive) {
          const dPod = Math.hypot(this.playerX - pod.x, this.playerY - pod.y, this.playerZ - pod.z);
          if (dPod <= 3.3) {
            pod.completed = true;
            pod.active = false;
            const mBonus = this.mountainStacks > 0 ? this.mountainStacks * 8 : 0;
            if (this.campaignActive) {
              this.advanceCampaignStage({
                shardsBonus: 22 + mBonus,
                stashBonusRarity: 'legendary',
              });
              return;
            }
            const curRouteIdx = TRAIN_ROUTES.findIndex((r) => r.id === this.trainRouteId);
            const curRouteMeta = TRAIN_ROUTES[curRouteIdx >= 0 ? curRouteIdx : 0];
            const nextRouteMeta = TRAIN_ROUTES[(curRouteIdx + 1) % TRAIN_ROUTES.length];
            this.triggerVictory({
              title: `🚂 ${curRouteMeta.shortName} TIER ${this.worldTier} 大捷！`,
              subtitle: `破译 Car 3 金库 · 炸毁车头并在剩余 ${this.trainEscapeTimer.toFixed(1)}s 时撤离${mBonus > 0 ? ` · ⛰ 祭坛额外 +${mBonus} 碎片` : ''}`,
              elapsedSec: this.runElapsedSec,
              shardsBonus: 22 + (this.worldTier - 1) * 12 + mBonus,
              worldTier: this.worldTier,
              canContinueTier: true,
              nextTierLabel: `▶ 换乘下一列：${nextRouteMeta.shortName}（TIER ${this.worldTier + 1}）`,
            });
            return;
          }
        }
        if (this.trainEscapeTimer <= 0) {
          this.trainEscapeActive = false;
          this.ffylActive = false;
          this.ffylTimeLeft = 0;
          this.clearCameraFeedback();
          this.keys.clear();
          this.clearTouchInputs();
          this.anarchyStacks = 0;
          if (!this.campaignActive) {
            this.grantVaultShards(6);
            this.recordRunToLeaderboard();
          }
          this.showBanner('💥 列车自毁超时！未能及时赶回撤离舱!', '#FF3B30', 3.0);
          this.phase = 'gameover';
          this.releasePointerLock();
          this.emitHud();
          return;
        }
      }
    }

    // 5. Speedrun Mode: millisecond timer, 3D Checkpoints, 5-stage seamless RUSH MARATHON & DEV/ACE/S/A/B medals!
    if (this.gameMode === 'speedrun') {
      this.speedrunTimerSec += dt;
      if (this.speedrunRushActive) {
        this.speedrunRushElapsedSec += dt;
      }
      // V11.2 Auto-activate 3D Checkpoints on pass-through / fly-over (heals + refreshes grapple & double jump!)
      for (const cp of this.objectiveNodes) {
        if (cp.kind !== 'checkpoint' || cp.completed) continue;
        const hd = Math.hypot(this.playerX - cp.x, this.playerZ - cp.z);
        if (hd <= 4.4 && this.playerY >= cp.y - 1.5 && this.playerY <= cp.y + 6.5) {
          cp.completed = true;
          cp.flash = 1.0;
          this.speedrunCheckpointPos = [cp.x, cp.y, cp.z];
          this.speedrunCheckpointYaw = this.yaw;
          this.speedrunCheckpointIndex = this.objectiveNodes.filter((o) => o.kind === 'checkpoint' && o.completed).length;
          this.hp = this.maxHp;
          this.shield = this.mods.shieldLockedZero ? 0 : this.maxShield;
          this.grappleCooldown = 0;
          this.doubleJumpAvailable = true;
          this.sound.playStyleRankUp();
          this.spawnRing(cp.x, cp.y + 0.25, cp.z, [0.14, 1.0, 0.58], 4.8);
          this.pushText(cp.x, cp.y + 1.9, cp.z, `🚩 ${cp.label} 已存档`, '#22FF94', 20, true, false, undefined, 'callout');
          this.showBanner(`🚩 ${cp.label} 已存档 · 失误将原地复活`, '#22FF94', 1.4);
          this.emitHud();
        }
      }
      if (this.enemies.length === 0) {
        const gate = this.objectiveNodes.find((n) => n.kind === 'finish-gate' && n.active);
        if (gate) {
          const dGate = Math.hypot(this.playerX - gate.x, this.playerY - gate.y, this.playerZ - gate.z);
          if (dGate <= 3.1) {
            gate.completed = true;
            if (this.campaignActive) {
              this.advanceCampaignStage({ shardsBonus: 6 });
              return;
            }
            if (this.speedrunRushActive) {
              this.speedrunRushSplits.push(Number(this.speedrunTimerSec.toFixed(2)));
              // Seamless zero-loading transition to next stage in 5-stage Rush Marathon!
              if (this.speedrunRushStageIndex < SPEEDRUN_COURSES.length - 1) {
                this.speedrunRushStageIndex += 1;
                const nextMeta = SPEEDRUN_COURSES[this.speedrunRushStageIndex];
                this.speedrunCourseId = nextMeta.id;
                this.startArenaId = nextMeta.id;
                this.arenaId = nextMeta.id;
                setActiveArena(nextMeta.id);
                this.sound.playStyleRankUp();
                this.initSpeedrunStageEntities(true);
                this.emitHud();
                return;
              }
              // All 5 stages cleared -> Finish RUSH MARATHON!
              const totalRushSec = this.speedrunRushElapsedSec;
              const rushMedal = computeSpeedrunRushMedal(totalRushSec);
              const savedRush = saveSpeedrunRushRecord(
                totalRushSec,
                rushMedal,
                this.bulletTimeUsedThisRun,
                this.speedrunRushSplits
              );
              this.speedrunRushBestCache = savedRush.record;
              const rushShards =
                rushMedal === 'DEV' ? 30 : rushMedal === 'ACE' ? 24 : rushMedal === 'S' ? 16 : rushMedal === 'A' ? 10 : 6;
              this.triggerVictory({
                title: '🔥 5 关连闯马拉松 (RUSH) 通关！',
                subtitle: `五关无间断总耗时 ${totalRushSec.toFixed(2)}s · 评级 ${rushMedal} 牌${this.speedrunRespawns === 0 ? ' · ✨ 零失误无伤!' : ` · 🚩 复活 ×${this.speedrunRespawns}`}${savedRush.isNewBest ? ' · ★ 刷新马拉松纪录!' : ''}`,
                elapsedSec: totalRushSec,
                shardsBonus: rushShards,
                medal: rushMedal,
                isNewBest: savedRush.isNewBest,
                prevBestSec: savedRush.prevBestSec,
                nextSpeedrunCourse: null,
                isSpeedrunRush: true,
                rushStageSplits: [...this.speedrunRushSplits],
                speedrunRespawns: this.speedrunRespawns,
              });
              return;
            }

            const medal = computeSpeedrunMedal(this.speedrunCourseId, this.speedrunTimerSec);
            const saved = saveSpeedrunRecord(
              this.speedrunCourseId,
              this.speedrunTimerSec,
              medal,
              this.bulletTimeUsedThisRun
            );
            this.speedrunBestCache = saved.record;
            const curIdx = SPEEDRUN_COURSES.findIndex((c) => c.id === this.speedrunCourseId);
            const nextCourse: SpeedrunCourseId | null =
              curIdx >= 0 && curIdx < SPEEDRUN_COURSES.length - 1 ? SPEEDRUN_COURSES[curIdx + 1].id : null;
            const courseMeta = SPEEDRUN_COURSE_MAP[this.speedrunCourseId];
            const medalShards =
              medal === 'DEV' ? 18 : medal === 'ACE' ? 12 : medal === 'S' ? 8 : medal === 'A' ? 5 : 3;
            this.triggerVictory({
              title: `⚡ ${courseMeta.name} 通关！`,
              subtitle: `用时 ${this.speedrunTimerSec.toFixed(2)}s · 评级 ${medal} 牌${this.speedrunRespawns === 0 ? ' · ✨ 零失误无伤!' : ` · 🚩 复活 ×${this.speedrunRespawns}`}${saved.isNewBest ? ' · ★ 刷新个人纪录!' : ''}`,
              elapsedSec: this.speedrunTimerSec,
              shardsBonus: medalShards,
              medal,
              isNewBest: saved.isNewBest,
              prevBestSec: saved.prevBestSec,
              nextSpeedrunCourse: nextCourse,
              speedrunRespawns: this.speedrunRespawns,
            });
          }
        }
      }
    }

    // V13 Worlds 5, 6A, 6B update tick
    this.updateV13WorldModes(dt, worldDt);
  }

  private updateJumpPads(dt: number): void {
    for (const pad of this.jumpPads) {
      pad.cooldown = Math.max(0, pad.cooldown - dt);
      pad.pulse = (pad.pulse + dt * 2.5) % (Math.PI * 2);
      if (pad.cooldown > 0 || this.ffylActive) continue;
      const dist = Math.hypot(this.playerX - pad.x, this.playerZ - pad.z);
      if (dist <= pad.radius && Math.abs(this.playerY - pad.y) <= 0.85) {
        if (this.arenaId === 'vertical-tower') {
          // V13.2 Guided high-arc tower launch: clears 5.5m decks by +2.6m and lands squarely whether walking or sprinting!
          this.playerVy = 17.6;
          this.playerVx = pad.boostX + this.playerVx * 0.18;
          this.playerVz = pad.boostZ + this.playerVz * 0.18;
        } else {
          this.playerVy = 14.8;
          this.playerVx += pad.boostX;
          this.playerVz += pad.boostZ;
        }
        const padHorizSpd = Math.hypot(this.playerVx, this.playerVz);
        if (padHorizSpd > 26.0) {
          const capScale = 26.0 / padHorizSpd;
          this.playerVx *= capScale;
          this.playerVz *= capScale;
        }
        this.grounded = false;
        this.clearJiahaoJetFlightState();
        this.doubleJumpAvailable = true;
        this.coyoteTimer = 0;
        this.isSliding = false;
        this.isCrouching = false;
        this.slideJumpBoostTimer = Math.max(this.slideJumpBoostTimer, 1.65);
        this.bhopGraceTimer = 0;
        this.slideSpeedLines = Math.max(this.slideSpeedLines, 0.85);
        pad.cooldown = 0.75;
        this.spawnRing(pad.x, pad.y + 0.25, pad.z, [0.0, 0.92, 1.0], 4.2);
        this.spawnBurst(pad.x, pad.y + 0.4, pad.z, [0.0, 0.92, 1.0], 14);
        this.sound.playJumpPad();
      }
    }
  }

  private updateSwordWaves(dt: number): void {
    for (let i = this.swordWaves.length - 1; i >= 0; i--) {
      const sw = this.swordWaves[i];
      sw.life -= dt;
      if (sw.life <= 0) {
        this.swordWaves.splice(i, 1);
        continue;
      }
      const prev: Vec3 = [sw.x, sw.y, sw.z];
      const stepX = sw.vx * dt;
      const stepY = sw.vy * dt;
      const stepZ = sw.vz * dt;
      const stepDist = Math.hypot(stepX, stepY, stepZ);
      if (stepDist > 1e-4) {
        const dir: Vec3 = [stepX / stepDist, stepY / stepDist, stepZ / stepDist];
        const hitWall = raycastWorldGeometry(prev, dir, stepDist + 0.25);
        if (hitWall.hit) {
          this.spawnBurst(hitWall.point[0], hitWall.point[1], hitWall.point[2], sw.rgb, 10);
          this.swordWaves.splice(i, 1);
          continue;
        }
      }
      sw.x += stepX;
      sw.y += stepY;
      sw.z += stepZ;

      // RIFT Blade Storm magenta & cyan-violet flying ribbon particle trail
      if (this.particles.length < 700) {
        const rightX = Math.cos(sw.yaw);
        const rightZ = Math.sin(sw.yaw);
        const tipSpan = sw.radius * 0.78;
        this.particles.push(
          {
            x: sw.x + rightX * tipSpan + (Math.random() - 0.5) * 0.12,
            y: sw.y + (Math.random() - 0.5) * 0.14,
            z: sw.z + rightZ * tipSpan + (Math.random() - 0.5) * 0.12,
            vx: -sw.vx * 0.08 + (Math.random() - 0.5) * 1.4,
            vy: 0.4 + (Math.random() - 0.5) * 1.0,
            vz: -sw.vz * 0.08 + (Math.random() - 0.5) * 1.4,
            rgb: [1.0, 0.28, 0.85],
            size: 11,
            life: 0.26,
            maxLife: 0.26,
            gravity: 0.6,
          },
          {
            x: sw.x - rightX * tipSpan + (Math.random() - 0.5) * 0.12,
            y: sw.y + (Math.random() - 0.5) * 0.14,
            z: sw.z - rightZ * tipSpan + (Math.random() - 0.5) * 0.12,
            vx: -sw.vx * 0.08 + (Math.random() - 0.5) * 1.4,
            vy: 0.4 + (Math.random() - 0.5) * 1.0,
            vz: -sw.vz * 0.08 + (Math.random() - 0.5) * 1.4,
            rgb: [0.32, 0.78, 1.0],
            size: 10,
            life: 0.24,
            maxLife: 0.24,
            gravity: 0.6,
          }
        );
      }

      // Piercing enemy hits (Pitfall #1 snapshot guard)
      for (const e of [...this.enemies]) {
        if (e.dead || !this.enemies.includes(e) || sw.hitIds.includes(e.id)) continue;
        const d = Math.hypot(e.x - sw.x, e.y + e.bodyHeight * 0.55 - sw.y, e.z - sw.z);
        if (d <= sw.radius + e.bodyRadius) {
          sw.hitIds.push(e.id);
          const swRes = this.damageEnemy(e, sw.damage, 'kinetic', true, 1.5, false, false, [e.x, sw.y, e.z], false, false, {
            isMeleeOrRailCrit: true,
            killSource: 'melee',
          });
          if (!swRes.killed && !e.dead) {
            this.applyEnemyHitImpact(e, sw.vx, sw.vz, 1.4, false);
          }
          this.spawnBurst(e.x, sw.y, e.z, sw.rgb, 10);
        }
      }

      // Slice crates & crystals in path
      for (const c of [...this.crates]) {
        if (c.hp <= 0) continue;
        if (Math.hypot(c.x - sw.x, c.y + 0.5 - sw.y, c.z - sw.z) <= sw.radius + c.halfSize) {
          c.hp = 0;
          this.handleCrateDestroyed(c);
        }
      }
      for (const cr of this.bossCrystals) {
        if (!cr.active || cr.hp <= 0 || sw.hitIds.includes(-cr.id)) continue;
        if (Math.hypot(cr.x - sw.x, cr.y - sw.y, cr.z - sw.z) <= sw.radius + cr.radius) {
          sw.hitIds.push(-cr.id);
          cr.hp -= sw.damage;
          cr.flash = 1.0;
          if (cr.hp <= 0) this.shatterBossCrystal(cr);
        }
      }
      for (const ms of [...this.homingMissiles]) {
        if (Math.hypot(ms.x - sw.x, ms.y - sw.y, ms.z - sw.z) <= sw.radius + ms.radius + 0.35) {
          this.interceptHomingMissile(ms);
        }
      }
      for (const py of this.riftPylons) {
        if (!py.active || py.hp <= 0 || sw.hitIds.includes(-100000 - py.id)) continue;
        if (Math.hypot(py.x - sw.x, py.y + py.height * 0.5 - sw.y, py.z - sw.z) <= sw.radius + py.radius) {
          sw.hitIds.push(-100000 - py.id);
          this.damageRiftPylon(py, sw.damage, [py.x, sw.y, py.z]);
        }
      }
      for (let oi = 0; oi < this.objectiveNodes.length; oi++) {
        const obj = this.objectiveNodes[oi];
        if (!obj.active || obj.completed || obj.hp <= 0) continue;
        if (obj.kind !== 'sky-core' && obj.kind !== 'train-engine') continue;
        const hitKey = -200000 - oi;
        if (sw.hitIds.includes(hitKey)) continue;
        if (Math.hypot(obj.x - sw.x, obj.y + obj.height * 0.55 - sw.y, obj.z - sw.z) <= sw.radius + obj.radius) {
          sw.hitIds.push(hitKey);
          this.damageObjectiveNode(obj, sw.damage, [obj.x, sw.y, obj.z]);
        }
      }
    }
  }

  private updateEnergyOrbs(dt: number): void {
    for (let i = this.energyOrbs.length - 1; i >= 0; i--) {
      const orb = this.energyOrbs[i];
      orb.life -= dt;
      if (orb.life <= 0) {
        this.energyOrbs.splice(i, 1);
        this.detonateEnergyOrb(orb);
        continue;
      }

      const prev: Vec3 = [orb.x, orb.y, orb.z];
      const stepX = orb.vx * dt;
      const stepY = orb.vy * dt;
      const stepZ = orb.vz * dt;
      const stepDist = Math.hypot(stepX, stepY, stepZ);

      if (Math.random() < dt * 32) {
        this.spawnBurst(orb.x, orb.y, orb.z, orb.rgb, 1);
      }

      if (stepDist > 1e-4) {
        const dir: Vec3 = [stepX / stepDist, stepY / stepDist, stepZ / stepDist];
        const hitWall = raycastWorldGeometry(prev, dir, stepDist + orb.radius);
        if (hitWall.hit) {
          orb.x = hitWall.point[0];
          orb.y = hitWall.point[1];
          orb.z = hitWall.point[2];
          this.energyOrbs.splice(i, 1);
          this.detonateEnergyOrb(orb);
          continue;
        }
      }

      orb.x += stepX;
      orb.y += stepY;
      orb.z += stepZ;

      const hitEnemy = this.enemies.some(
        (e) => !e.dead && Math.hypot(e.x - orb.x, e.y + e.bodyHeight * 0.55 - orb.y, e.z - orb.z) <= e.bodyRadius + orb.radius
      );
      const hitCrate = this.crates.some(
        (c) => c.hp > 0 && Math.hypot(c.x - orb.x, c.y + 0.5 - orb.y, c.z - orb.z) <= c.halfSize + orb.radius
      );
      const hitCrystal = this.bossCrystals.some(
        (cr) => cr.active && cr.hp > 0 && Math.hypot(cr.x - orb.x, cr.y - orb.y, cr.z - orb.z) <= cr.radius + orb.radius
      );
      const hitPylon = this.riftPylons.some(
        (py) =>
          py.active &&
          py.hp > 0 &&
          Math.hypot(py.x - orb.x, py.y + py.height * 0.5 - orb.y, py.z - orb.z) <= py.radius + orb.radius
      );
      const hitObj = this.objectiveNodes.some(
        (obj) =>
          obj.active &&
          !obj.completed &&
          !obj.locked &&
          obj.hp > 0 &&
          (obj.kind === 'sky-core' || obj.kind === 'train-engine') &&
          Math.hypot(obj.x - orb.x, obj.y + obj.height * 0.55 - orb.y, obj.z - orb.z) <= obj.radius + orb.radius
      );

      if (hitEnemy || hitCrate || hitCrystal || hitPylon || hitObj) {
        this.energyOrbs.splice(i, 1);
        this.detonateEnergyOrb(orb);
      }
    }
  }

  private detonateEnergyOrb(orb: EnergyOrb3D): void {
    this.sound.playExplosion();
    this.shakeMag = Math.max(this.shakeMag, 0.88);
    this.spawnRing(orb.x, Math.max(0.25, orb.y), orb.z, orb.rgb, orb.blastRadius);
    this.spawnRing(orb.x, Math.max(0.45, orb.y), orb.z, [1.0, 0.85, 0.25], orb.blastRadius * 0.66);
    this.spawnBurst(orb.x, Math.max(0.4, orb.y), orb.z, orb.rgb, 36);
    this.pushText(orb.x, orb.y + 1.4, orb.z, 'NORFLEET BLAST!', ELEMENT_TABLE[orb.element].hex, 22, true, false, undefined, 'callout');

    let anyHit = false;
    let anyKill = false;
    for (const e of [...this.enemies]) {
      if (e.dead || !this.enemies.includes(e)) continue;
      const d = Math.hypot(e.x - orb.x, e.y + e.bodyHeight * 0.5 - orb.y, e.z - orb.z);
      if (d <= orb.blastRadius + e.bodyRadius) {
        const falloff = lerp(1.0, 0.65, clamp(d / Math.max(0.1, orb.blastRadius + e.bodyRadius), 0, 1));
        const res = this.damageEnemy(e, orb.damage * falloff, orb.element, false, 1.5, false, true, undefined, false, false, {
          killSource: 'gun',
          weaponLegendaryId: 'norfleet',
          isExplosive: true,
        });
        if (!res.killed && !e.dead) {
          this.applyEnemyHitImpact(e, e.x - orb.x, e.z - orb.z, 1.5, false);
        }
        anyHit = true;
        if (res.killed) anyKill = true;
      }
    }
    for (const c of [...this.crates]) {
      if (c.hp <= 0) continue;
      if (Math.hypot(c.x - orb.x, c.y + 0.5 - orb.y, c.z - orb.z) <= orb.blastRadius + c.halfSize) {
        c.hp = 0;
        this.handleCrateDestroyed(c);
        anyHit = true;
      }
    }
    for (const cr of this.bossCrystals) {
      if (!cr.active || cr.hp <= 0) continue;
      if (Math.hypot(cr.x - orb.x, cr.y - orb.y, cr.z - orb.z) <= orb.blastRadius + cr.radius) {
        cr.hp -= orb.damage;
        cr.flash = 1.0;
        anyHit = true;
        if (cr.hp <= 0) this.shatterBossCrystal(cr);
      }
    }
    for (const ms of [...this.homingMissiles]) {
      if (Math.hypot(ms.x - orb.x, ms.y - orb.y, ms.z - orb.z) <= orb.blastRadius + ms.radius) {
        this.interceptHomingMissile(ms);
        anyHit = true;
      }
    }
    for (const py of this.riftPylons) {
      if (!py.active || py.hp <= 0) continue;
      if (Math.hypot(py.x - orb.x, py.y + py.height * 0.5 - orb.y, py.z - orb.z) <= orb.blastRadius + py.radius) {
        this.damageRiftPylon(py, orb.damage, [py.x, py.y + py.height * 0.5, py.z]);
        anyHit = true;
      }
    }
    for (const obj of this.objectiveNodes) {
      if (!obj.active || obj.completed || obj.hp <= 0) continue;
      if (obj.kind !== 'sky-core' && obj.kind !== 'train-engine') continue;
      if (Math.hypot(obj.x - orb.x, obj.y + obj.height * 0.55 - orb.y, obj.z - orb.z) <= orb.blastRadius + obj.radius) {
        this.damageObjectiveNode(obj, orb.damage, [obj.x, obj.y + obj.height * 0.55, obj.z]);
        anyHit = true;
      }
    }

    if (anyKill) {
      this.hitMarkerTimer = 0.22;
      this.hitMarkerMaxTimer = 0.22;
      this.hitMarkerKill = true;
      this.hitMarkerCrit = true;
      this.hitMarkerHeadshot = false;
      this.hitMarkerLayer = 'flesh';
    } else if (anyHit) {
      this.hitMarkerTimer = Math.max(this.hitMarkerTimer, 0.14);
      this.hitMarkerMaxTimer = this.hitMarkerTimer;
      this.hitMarkerCrit = true;
      this.hitMarkerHeadshot = false;
      this.hitMarkerLayer = 'flesh';
    }
  }

  private updateBossLaser(dt: number): void {
    const laser = this.bossLaser;
    if (!laser || !laser.active) return;
    const boss = this.enemies.find((e) => e.kind === 'boss' && !e.dead);
    if (!boss || boss.state === 'stunned') {
      this.bossLaser = null;
      return;
    }

    laser.originX = boss.x;
    laser.originY = boss.y + laser.heightY;
    laser.originZ = boss.z;
    laser.life -= dt;

    if (laser.telegraph) {
      if (laser.life <= 0) {
        laser.telegraph = false;
        laser.life = 2.2;
        laser.maxLife = 2.2;
        this.sound.playNova();
      }
      return;
    }

    // Active sweeping laser beam!
    laser.yaw += dt * 0.92;
    const dirX = Math.sin(laser.yaw);
    const dirZ = Math.cos(laser.yaw);
    const relX = this.playerX - laser.originX;
    const relZ = this.playerZ - laser.originZ;
    const proj = relX * dirX + relZ * dirZ;
    if (proj > 0 && proj <= laser.length) {
      const perp = Math.abs(relX * dirZ - relZ * dirX);
      const playerTop = this.playerY + this.getPlayerBodyHeight();
      if (
        perp <= PLAYER_RADIUS + 0.25 &&
        laser.originY + 0.18 >= this.playerY &&
        laser.originY - 0.18 <= playerTop
      ) {
        if (
          hasLineOfSight(
            [laser.originX, laser.originY, laser.originZ],
            [this.playerX, laser.originY, this.playerZ]
          )
        ) {
          this.damagePlayer(
            (34 + this.wave * 3.9) * this.getMayhemDef().enemyDmgMult,
            laser.originX,
            laser.originZ
          );
        }
      }
    }

    if (laser.life <= 0) {
      this.bossLaser = null;
    }
  }

  private updateVaultCoins(dt: number): void {
    const b = this.getBounds();
    for (let i = this.vaultCoins.length - 1; i >= 0; i--) {
      const c = this.vaultCoins[i];
      c.life -= dt;
      c.spin += dt * (c.kicked ? 34.0 : 14.5);
      c.vy -= (c.kicked ? 3.2 : 13.5) * dt;
      c.x = clamp(c.x + c.vx * dt, b.minX + 0.8, b.maxX - 0.8);
      c.y += c.vy * dt;
      c.z = clamp(c.z + c.vz * dt, b.minZ + 0.8, b.maxZ - 0.8);
      if (c.kicked) {
        const hitE = this.enemies.find(
          (en) => !en.dead && Math.hypot(en.x - c.x, en.y + en.bodyHeight * 0.55 - c.y, en.z - c.z) <= en.bodyRadius + 0.95
        );
        if (hitE) {
          this.vaultCoins.splice(i, 1);
          const dmg = Math.round((185 + this.wave * 34) * this.mods.damageMult * this.getStyleDamageMult());
          this.sound.playCoinRicochet(2);
          this.spawnRing(c.x, c.y, c.z, [1.0, 0.84, 0.16], 4.2);
          this.spawnBurst(c.x, c.y, c.z, [1.0, 0.84, 0.16], 18);
          this.damageEnemy(hitE, dmg, 'shock', true, 1.8, false, false, [c.x, c.y, c.z], false, false, {
            killSource: 'coin',
          });
          this.addStylePoints('kick-coin', '🦶 飞踢超导币!', 36, '#FFD53D');
          continue;
        }
      }
      const floorY = sampleDropFloorHeight(c.x, c.z);
      if (c.life <= 0 || c.y <= floorY + 0.12) {
        this.spawnBurst(c.x, Math.max(floorY + 0.15, c.y), c.z, [1.0, 0.84, 0.16], 5);
        this.vaultCoins.splice(i, 1);
      }
    }
  }

  private updateParriedProjectiles(dt: number): void {
    for (let i = this.parriedProjectiles.length - 1; i >= 0; i--) {
      const pp = this.parriedProjectiles[i];
      pp.life -= dt;
      if (pp.life <= 0) {
        this.parriedProjectiles.splice(i, 1);
        this.detonateParriedProjectile(pp);
        continue;
      }

      // Gentle homing steering onto nearest live enemy or rift pylon
      let aimPos: Vec3 | null = null;
      let bestD = 32;
      for (const e of this.enemies) {
        if (e.dead) continue;
        const d = Math.hypot(e.x - pp.x, e.y + e.bodyHeight * 0.55 - pp.y, e.z - pp.z);
        if (d < bestD) {
          bestD = d;
          aimPos = [e.x, e.y + e.bodyHeight * 0.55, e.z];
        }
      }
      if (!aimPos) {
        for (const py of this.riftPylons) {
          if (!py.active || py.hp <= 0) continue;
          const d = Math.hypot(py.x - pp.x, py.y + py.height * 0.65 - pp.y, py.z - pp.z);
          if (d < bestD) {
            bestD = d;
            aimPos = [py.x, py.y + py.height * 0.65, py.z];
          }
        }
      }
      if (aimPos) {
        const curSpd = Math.max(48, Math.hypot(pp.vx, pp.vy, pp.vz));
        const desired = vec3Normalize([aimPos[0] - pp.x, aimPos[1] - pp.y, aimPos[2] - pp.z]);
        const blended = vec3Normalize([
          lerp(pp.vx / curSpd, desired[0], Math.min(1, dt * 8.5)),
          lerp(pp.vy / curSpd, desired[1], Math.min(1, dt * 8.5)),
          lerp(pp.vz / curSpd, desired[2], Math.min(1, dt * 8.5)),
        ]);
        pp.vx = blended[0] * curSpd;
        pp.vy = blended[1] * curSpd;
        pp.vz = blended[2] * curSpd;
      }

      const prev: Vec3 = [pp.x, pp.y, pp.z];
      const stepX = pp.vx * dt;
      const stepY = pp.vy * dt;
      const stepZ = pp.vz * dt;
      const stepDist = Math.hypot(stepX, stepY, stepZ);
      if (stepDist > 1e-4) {
        const dir: Vec3 = [stepX / stepDist, stepY / stepDist, stepZ / stepDist];
        const hitWall = raycastWorldGeometry(prev, dir, stepDist + pp.radius);
        if (hitWall.hit) {
          pp.x = hitWall.point[0];
          pp.y = hitWall.point[1];
          pp.z = hitWall.point[2];
          this.parriedProjectiles.splice(i, 1);
          this.detonateParriedProjectile(pp);
          continue;
        }
      }

      pp.x += stepX;
      pp.y += stepY;
      pp.z += stepZ;

      const hitEnemy = this.enemies.some(
        (e) =>
          !e.dead &&
          Math.hypot(e.x - pp.x, e.y + e.bodyHeight * 0.55 - pp.y, e.z - pp.z) <= e.bodyRadius + pp.radius + 0.35
      );
      const hitPylon = this.riftPylons.some(
        (py) =>
          py.active &&
          py.hp > 0 &&
          Math.hypot(py.x - pp.x, py.y + py.height * 0.55 - pp.y, py.z - pp.z) <= py.radius + pp.radius + 0.35
      );
      const hitObj = this.objectiveNodes.some(
        (obj) =>
          obj.active &&
          !obj.completed &&
          !obj.locked &&
          obj.hp > 0 &&
          (obj.kind === 'sky-core' || obj.kind === 'train-engine') &&
          Math.hypot(obj.x - pp.x, obj.y + obj.height * 0.55 - pp.y, obj.z - pp.z) <= obj.radius + pp.radius + 0.35
      );
      if (hitEnemy || hitPylon || hitObj) {
        this.parriedProjectiles.splice(i, 1);
        this.detonateParriedProjectile(pp);
      }
    }
  }

  private detonateParriedProjectile(pp: ParriedProjectile3D): void {
    const blastRad = 5.5;
    this.sound.playExplosion();
    this.shakeMag = Math.max(this.shakeMag, 0.85);
    this.spawnRing(pp.x, Math.max(0.25, pp.y), pp.z, [1.0, 0.85, 0.16], blastRad);
    this.spawnBurst(pp.x, Math.max(0.4, pp.y), pp.z, [1.0, 0.85, 0.16], 28);
    this.pushText(pp.x, pp.y + 1.2, pp.z, 'PARRY BLAST!', '#FFB900', 22, true, true, undefined, 'callout');

    let anyHit = false;
    let anyKill = false;
    let anyBreak: 'shield' | 'armor' | null = null;
    let anyLayer: 'shield' | 'armor' | 'flesh' | null = null;
    for (const e of [...this.enemies]) {
      if (e.dead || !this.enemies.includes(e)) continue;
      const d = Math.hypot(e.x - pp.x, e.y + e.bodyHeight * 0.5 - pp.y, e.z - pp.z);
      if (d <= blastRad + e.bodyRadius) {
        const res = this.damageEnemy(e, pp.damage, 'shock', true, 1.55, false, true, undefined, false, false, {
          killSource: 'parry',
        });
        anyHit = true;
        anyLayer = res.layer;
        if (res.killed) anyKill = true;
        if (res.broken === 'shield' || res.broken === 'armor') anyBreak = res.broken;
        if (!res.killed && !e.dead) {
          this.applyEnemyHitImpact(e, e.x - pp.x, e.z - pp.z, 1.85, false);
        }
      }
    }
    for (const py of this.riftPylons) {
      if (!py.active || py.hp <= 0) continue;
      if (Math.hypot(py.x - pp.x, py.y + py.height * 0.5 - pp.y, py.z - pp.z) <= blastRad + py.radius) {
        this.damageRiftPylon(py, pp.damage, [py.x, py.y + py.height * 0.5, py.z]);
        anyHit = true;
        if (!anyLayer) anyLayer = 'armor';
      }
    }
    for (const obj of this.objectiveNodes) {
      if (!obj.active || obj.completed || obj.hp <= 0) continue;
      if (obj.kind !== 'sky-core' && obj.kind !== 'train-engine') continue;
      if (Math.hypot(obj.x - pp.x, obj.y + obj.height * 0.55 - pp.y, obj.z - pp.z) <= blastRad + obj.radius) {
        this.damageObjectiveNode(obj, pp.damage, [obj.x, obj.y + obj.height * 0.55, obj.z]);
        anyHit = true;
        if (!anyLayer) anyLayer = 'shield';
      }
    }
    if (anyKill) {
      this.hitMarkerTimer = 0.22;
      this.hitMarkerMaxTimer = 0.22;
      this.hitMarkerKill = true;
      this.hitMarkerCrit = true;
      this.hitMarkerHeadshot = false;
      this.hitMarkerBreak = anyBreak;
      this.hitMarkerLayer = anyLayer ?? 'flesh';
    } else if (anyHit) {
      this.hitMarkerTimer = Math.max(this.hitMarkerTimer, 0.15);
      this.hitMarkerMaxTimer = this.hitMarkerTimer;
      this.hitMarkerKill = false;
      this.hitMarkerCrit = true;
      this.hitMarkerHeadshot = false;
      this.hitMarkerBreak = anyBreak;
      this.hitMarkerLayer = anyLayer ?? 'flesh';
    }
  }

  private updateMicroMissiles(dt: number): void {
    for (let i = this.microMissiles.length - 1; i >= 0; i--) {
      const mm = this.microMissiles[i];
      mm.life -= dt;
      if (mm.life <= 0) {
        this.microMissiles.splice(i, 1);
        this.detonateMicroMissile(mm);
        continue;
      }

      let aimPos: Vec3 | null = null;
      let bestD = 28;
      for (const e of this.enemies) {
        if (e.dead) continue;
        const d = Math.hypot(e.x - mm.x, e.y + e.bodyHeight * 0.55 - mm.y, e.z - mm.z);
        if (d < bestD) {
          bestD = d;
          aimPos = [e.x, e.y + e.bodyHeight * 0.55, e.z];
        }
      }
      if (!aimPos) {
        for (const py of this.riftPylons) {
          if (!py.active || py.hp <= 0) continue;
          const d = Math.hypot(py.x - mm.x, py.y + py.height * 0.6 - mm.y, py.z - mm.z);
          if (d < bestD) {
            bestD = d;
            aimPos = [py.x, py.y + py.height * 0.6, py.z];
          }
        }
      }
      if (aimPos) {
        const spd = 25;
        const desired = vec3Normalize([aimPos[0] - mm.x, aimPos[1] - mm.y, aimPos[2] - mm.z]);
        const blended = vec3Normalize([
          lerp(mm.vx / spd, desired[0], Math.min(1, dt * 6.5)),
          lerp(mm.vy / spd, desired[1], Math.min(1, dt * 6.5)),
          lerp(mm.vz / spd, desired[2], Math.min(1, dt * 6.5)),
        ]);
        mm.vx = blended[0] * spd;
        mm.vy = blended[1] * spd;
        mm.vz = blended[2] * spd;
      }

      const prev: Vec3 = [mm.x, mm.y, mm.z];
      const stepX = mm.vx * dt;
      const stepY = mm.vy * dt;
      const stepZ = mm.vz * dt;
      const stepDist = Math.hypot(stepX, stepY, stepZ);
      if (stepDist > 1e-4) {
        const dir: Vec3 = [stepX / stepDist, stepY / stepDist, stepZ / stepDist];
        const hitWall = raycastWorldGeometry(prev, dir, stepDist + 0.3);
        if (hitWall.hit) {
          mm.x = hitWall.point[0];
          mm.y = hitWall.point[1];
          mm.z = hitWall.point[2];
          this.microMissiles.splice(i, 1);
          this.detonateMicroMissile(mm);
          continue;
        }
      }

      mm.x += stepX;
      mm.y += stepY;
      mm.z += stepZ;

      const hitEnemy = this.enemies.some(
        (e) => !e.dead && Math.hypot(e.x - mm.x, e.y + e.bodyHeight * 0.55 - mm.y, e.z - mm.z) <= e.bodyRadius + 0.55
      );
      const hitPylon = this.riftPylons.some(
        (py) =>
          py.active &&
          py.hp > 0 &&
          Math.hypot(py.x - mm.x, py.y + py.height * 0.55 - mm.y, py.z - mm.z) <= py.radius + 0.55
      );
      const hitObj = this.objectiveNodes.some(
        (obj) =>
          obj.active &&
          !obj.completed &&
          !obj.locked &&
          obj.hp > 0 &&
          (obj.kind === 'sky-core' || obj.kind === 'train-engine') &&
          Math.hypot(obj.x - mm.x, obj.y + obj.height * 0.55 - mm.y, obj.z - mm.z) <= obj.radius + 0.55
      );
      if (hitEnemy || hitPylon || hitObj) {
        this.microMissiles.splice(i, 1);
        this.detonateMicroMissile(mm);
      }
    }
  }

  private detonateMicroMissile(mm: MicroMissile3D): void {
    const blastRad = 3.2;
    this.spawnRing(mm.x, Math.max(0.25, mm.y), mm.z, mm.rgb, blastRad);
    this.spawnBurst(mm.x, Math.max(0.35, mm.y), mm.z, mm.rgb, 14);
    let anyHit = false;
    let anyKill = false;
    let anyBreak: 'shield' | 'armor' | null = null;
    let anyLayer: 'shield' | 'armor' | 'flesh' | null = null;
    for (const e of [...this.enemies]) {
      if (e.dead || !this.enemies.includes(e)) continue;
      if (Math.hypot(e.x - mm.x, e.y + e.bodyHeight * 0.5 - mm.y, e.z - mm.z) <= blastRad + e.bodyRadius) {
        const res = this.damageEnemy(e, mm.damage, mm.element, false, 1.4, false, true, undefined, false, false, {
          killSource: 'gun',
          isExplosive: true,
        });
        anyHit = true;
        anyLayer = res.layer;
        if (res.killed) anyKill = true;
        if (res.broken === 'shield' || res.broken === 'armor') anyBreak = res.broken;
      }
    }
    for (const py of this.riftPylons) {
      if (!py.active || py.hp <= 0) continue;
      if (Math.hypot(py.x - mm.x, py.y + py.height * 0.5 - mm.y, py.z - mm.z) <= blastRad + py.radius) {
        this.damageRiftPylon(py, mm.damage, [py.x, py.y + py.height * 0.5, py.z]);
        anyHit = true;
        if (!anyLayer) anyLayer = 'armor';
      }
    }
    for (const obj of this.objectiveNodes) {
      if (!obj.active || obj.completed || obj.hp <= 0) continue;
      if (obj.kind !== 'sky-core' && obj.kind !== 'train-engine') continue;
      if (Math.hypot(obj.x - mm.x, obj.y + obj.height * 0.55 - mm.y, obj.z - mm.z) <= blastRad + obj.radius) {
        this.damageObjectiveNode(obj, mm.damage, [obj.x, obj.y + obj.height * 0.55, obj.z]);
        anyHit = true;
        if (!anyLayer) anyLayer = 'shield';
      }
    }
    if (anyKill) {
      this.hitMarkerTimer = 0.22;
      this.hitMarkerMaxTimer = 0.22;
      this.hitMarkerKill = true;
      this.hitMarkerCrit = true;
      this.hitMarkerHeadshot = false;
      this.hitMarkerBreak = anyBreak;
      this.hitMarkerLayer = anyLayer ?? 'flesh';
    } else if (anyHit) {
      this.hitMarkerTimer = Math.max(this.hitMarkerTimer, 0.13);
      this.hitMarkerMaxTimer = this.hitMarkerTimer;
      this.hitMarkerKill = false;
      this.hitMarkerCrit = false;
      this.hitMarkerHeadshot = false;
      this.hitMarkerBreak = anyBreak;
      this.hitMarkerLayer = anyLayer ?? 'flesh';
    }
  }

  private updateHazardPools(dt: number): void {
    for (let i = this.hazardPools.length - 1; i >= 0; i--) {
      const pool = this.hazardPools[i];
      pool.life -= dt;
      if (pool.life <= 0) {
        this.hazardPools.splice(i, 1);
        continue;
      }
      pool.tickTimer -= dt;
      if (pool.tickTimer <= 0) {
        pool.tickTimer = 0.45;
        const tickDmg = Math.max(8, Math.round(pool.dps * 0.45));
        for (const e of [...this.enemies]) {
          if (e.dead || !this.enemies.includes(e)) continue;
          const hd = Math.hypot(e.x - pool.x, e.z - pool.z);
          if (hd <= pool.radius + e.bodyRadius && Math.abs(e.y - pool.y) <= 2.4) {
            this.damageEnemy(e, tickDmg, pool.element, false, 1.3, false, true, undefined, false, false, {
              killSource: 'dot',
            });
          }
        }
      }
    }
  }

  private updateVaultBeacon(dt: number): void {
    const vb = this.vaultBeacon;
    if (!vb || !vb.active) return;
    vb.pulse = (vb.pulse + dt * 2.8) % (Math.PI * 2);
    if (vb.completed) return;

    const hd = Math.hypot(this.playerX - vb.x, this.playerZ - vb.z);
    vb.inside = hd <= vb.radius && Math.abs(this.playerY - vb.y) <= 2.8 && !this.ffylActive;
    if (vb.inside) {
      const chargeRate = this.gameMode === 'train-heist' ? 10.5 : 14;
      vb.progress = Math.min(100, vb.progress + dt * chargeRate);
      // Payday-style pincer ambush when Car 3 Vault Hack passes 18%!
      if (this.gameMode === 'train-heist' && vb.progress >= 18 && !this.trainVaultWaveSpawned) {
        this.trainVaultWaveSpawned = true;
        this.spawnEnemy('raider', [-2.2, vb.y, vb.z + 7.5], 'berserk');
        this.spawnEnemy('trooper', [2.2, vb.y, vb.z - 8.5]);
        this.spawnEnemy('drone', [0, vb.y + 4.2, vb.z]);
        this.showBanner('⚠ 金库警报 · 前后伏兵夹击 Car 3!', '#FF3B30', 2.2);
      }
    }

    if (vb.progress >= 100) {
      vb.completed = true;
      vb.active = false;
      vb.inside = false;
      this.spawnQueue = [];
      this.sound.playBeaconComplete();
      this.shakeMag = Math.max(this.shakeMag, 1.5);
      this.spawnRing(vb.x, vb.y + 0.5, vb.z, [1.0, 0.84, 0.14], 24);
      this.spawnRing(vb.x, vb.y + 0.9, vb.z, [0.0, 0.88, 1.0], 18);
      this.spawnBurst(vb.x, vb.y + 1.4, vb.z, [1.0, 0.84, 0.14], 56);

      if (this.gameMode === 'train-heist') {
        this.trainVaultUnlocked = true;
        // Unlock Car 5 Engine Core & disable Car 3 lasers until escape!
        for (const node of this.objectiveNodes) {
          if (node.kind === 'train-engine') {
            node.locked = false;
          }
        }
        for (const gate of this.trainLasers) {
          gate.active = false;
          gate.beamOn = false;
        }
        // Clear nearby Car 3 ambushers with orbital EMP blast (keep Car 4/5 ahead intact!)
        for (const e of [...this.enemies]) {
          if (e.dead || !this.enemies.includes(e)) continue;
          if (Math.hypot(e.x - vb.x, e.z - vb.z) <= 18) {
            this.damageEnemy(e, 99999, 'shock', true, 1.5, false, true, undefined, false, false, {
              killSource: 'skill',
            });
          }
        }
        const loot1 = this.dropLootAt(vb.x - 1.5, vb.z - 1.2, this.wave + 2, 'legendary', vb.y);
        const loot2 = this.dropLootAt(vb.x + 1.5, vb.z - 1.2, this.wave + 2, this.worldTier >= 2 ? 'pearl' : 'epic', vb.y);
        this.protectedRewardLootIds.add(loot1.id);
        this.protectedRewardLootIds.add(loot2.id);
        this.enchantScrolls += 1;
        this.grantVaultShards(10 * this.worldTier);
        this.addStylePoints('vault-hack', '金库破译!', 48, '#FFB900');
        this.showBanner('🔓 金库破译 100% · 车头引擎解锁 + 强化三选一!', '#FFB900', 2.4);
        this.openWorldUpgradeDraft(`🚂 Car 3 金库破译完成 (TIER ${this.worldTier}) · 劫案强化三选一`);
        return;
      }

      // Classic Arena Beacon Nuke: wipe all remaining enemies cleanly!
      for (const e of [...this.enemies]) {
        if (e.dead || !this.enemies.includes(e)) continue;
        this.damageEnemy(e, 99999, 'shock', true, 1.5, false, true, undefined, false, false, {
          killSource: 'skill',
        });
      }
      this.grantVaultShards(6);
      this.addStylePoints('beacon-nuke', '信标清场核爆!', 42, '#FFB900');
      this.showBanner('📡 秘藏信标充能 100%！轨道光柱清场核爆 +6 秘藏碎片!', '#FFB900', 3.0);
      this.emitHud();
    }
  }

  private updateRiftPylons(enemyDt: number): void {
    const arena = this.getArena();
    const voidFloor = arena.voidFloorY ?? -12;
    for (const py of this.riftPylons) {
      py.flash = Math.max(0, py.flash - enemyDt * 5);
      if (!py.active || py.hp <= 0) continue;
      py.spawnTimer -= enemyDt;
      if (py.spawnTimer <= 0) {
        py.spawnTimer = 5.5;
        if (this.enemies.length < 14) {
          const ang = this.rng() * Math.PI * 2;
          const b = this.getBounds();
          let sx = clamp(py.x + Math.cos(ang) * 2.2, b.minX + 2.4, b.maxX - 2.4);
          let sz = clamp(py.z + Math.sin(ang) * 2.2, b.minZ + 2.4, b.maxZ - 2.4);
          const kind: EnemyKind = this.rng() < 0.45 ? 'drone' : 'raider';
          let floorY = sampleSupportHeight(sx, sz, py.y + 0.8, 0.55);
          // Prevent pylon spawns from dropping off open-void decks (e.g. Train Car 4 flanks!)
          if (arena.hasGroundPlane === false && floorY <= voidFloor + 1.0) {
            sx = this.gameMode === 'train-heist' ? py.x * 0.4 : py.x;
            sz = py.z;
            floorY = Math.max(py.y, sampleSupportHeight(sx, sz, py.y + 0.8, 0.55));
          }
          const sy = kind === 'drone' ? floorY + 2.4 : floorY;
          this.spawnEnemy(kind, [sx, sy, sz]);
          this.spawnRing(py.x, py.y + 1.0, py.z, [0.71, 0.42, 1.0], 3.8);
        }
      }
    }
  }

  private resolveAimIntents(): { wantFullAds: boolean; wantTacticalStance: boolean } {
    const canAim =
      this.phase === 'playing' &&
      !this.isKnifeActive() &&
      Boolean(this.getActiveWeapon()) &&
      !this.reloading &&
      this.swapTimer <= 0 &&
      this.inspectTimer <= 0 &&
      this.jiahaoJetLockTimer <= 0 &&
      this.c4AdsSuppressTimer <= 0;
    if (!canAim) {
      return { wantFullAds: false, wantTacticalStance: false };
    }
    if (this.controlPrefs.tacticalStanceMode === 'scope-toggle') {
      if (!this.adsHeld) {
        return { wantFullAds: false, wantTacticalStance: false };
      }
      return this.tacticalStancePreferred
        ? { wantFullAds: false, wantTacticalStance: true }
        : { wantFullAds: true, wantTacticalStance: false };
    }
    // Dedicated key mode: Right-click ADS always enters normal scope; dedicated key enters canted tactical stance
    if (this.adsHeld) {
      return { wantFullAds: true, wantTacticalStance: false };
    }
    const wantTac = this.controlPrefs.tacticalStanceToggle
      ? this.tacticalStanceToggled
      : this.tacticalStanceHeld;
    return { wantFullAds: false, wantTacticalStance: wantTac };
  }

  public isLaserBeamVisible(): boolean {
    if (
      this.phase !== 'playing' ||
      this.isKnifeActive() ||
      !this.getActiveWeapon() ||
      this.reloading ||
      this.swapTimer > 0 ||
      this.inspectTimer > 0
    ) {
      return false;
    }
    return this.laserEnabled;
  }

  public isFlashlightVisuallyActive(): boolean {
    if (
      (this.phase !== 'playing' && this.phase !== 'paused') ||
      this.isKnifeActive() ||
      !this.getActiveWeapon() ||
      this.ffylActive
    ) {
      return false;
    }
    return this.flashlightEnabled;
  }

  private computeAimWeights(): { wHip: number; wAds: number; wTac: number } {
    const sum = this.adsAlpha + this.tacticalStanceAlpha;
    const norm = sum > 1 ? 1 / sum : 1;
    const wAds = this.adsAlpha * norm;
    const wTac = this.tacticalStanceAlpha * norm;
    const wHip = Math.max(0, 1 - wAds - wTac);
    return { wHip, wAds, wTac };
  }

  private computeAimSpreadMult(w: WeaponItem): number {
    const { wHip, wAds, wTac } = this.computeAimWeights();
    const laserHipMult = this.isLaserBeamVisible() ? 0.85 : 1.0;
    const tacTarget = getWeaponTacSpreadMult(w);
    return wHip * laserHipMult + wAds * w.adsSpreadMult + wTac * tacTarget;
  }

  /** Unified real ballistic spread cone (rad) shared by firing hitscan and dynamic 2D crosshair */
  public computeEffectiveSpreadRad(w: WeaponItem): number {
    if (w.spreadRad <= 0) return 0;
    const { wHip } = this.computeAimWeights();
    const spreadAimMult = this.computeAimSpreadMult(w);
    const anarchySpreadMult = w.legendaryId === 'anarchy' ? 1 + this.anarchyStacks * 0.09 : 1;

    // Apex-style posture & movement spread:
    // - Airborne: 1.90x (reduced by aerialSpreadMult cards); suppressed in ADS / 45° Tactical Stance
    // - Slide: 1.0x (Apex CQB slide hipfire privilege without double-shrink)
    // - Grounded walk/sprint: smooth 1.0 -> 1.35 (walk) -> 1.55 (sprint/high-speed); stationary crouch 0.80x
    let rawPostureMult = 1.0;
    if (this.isAirborne()) {
      rawPostureMult = 1.9 * this.mods.aerialSpreadMult;
    } else if (this.isSliding) {
      rawPostureMult = 1.0;
    } else {
      const horizSpd = Math.hypot(this.playerVx, this.playerVz);
      const speedFrac = clamp(horizSpd / Math.max(1, this.moveSpeed), 0, 1.45);
      let moveMult = 1.0;
      if (speedFrac > 0.15) {
        if (speedFrac <= 1.0) {
          moveMult = lerp(1.0, 1.35, (speedFrac - 0.15) / 0.85);
        } else {
          moveMult = lerp(1.35, 1.55, (speedFrac - 1.0) / 0.45);
        }
      }
      const crouchMult = this.isCrouching ? 0.8 : 1.0;
      rawPostureMult = moveMult * crouchMult;
    }
    const postureMult = rawPostureMult > 1.0 ? lerp(1.0, rawPostureMult, wHip) : rawPostureMult;
    const bloomSpreadMult = 1 + this.hipFireBloom * 0.45 * wHip;
    return w.spreadRad * spreadAimMult * postureMult * bloomSpreadMult * anarchySpreadMult;
  }

  private updateLaserRaycast(): void {
    if (!this.isLaserBeamVisible()) {
      this.laserHitValid = false;
      this.laserHitEnemy = false;
      return;
    }
    const eye = this.getEyePos();
    const fwd = cameraForward(this.yaw, this.pitch);
    const maxDist = 65;
    const shot = raycastCombatShot(eye, fwd, maxDist, this.enemies, this.crates, this.bossCrystals);
    let bestDist = shot.wallDist;
    let hitEnemy = false;
    if (shot.enemyHits.length > 0 && shot.enemyHits[0].dist < bestDist) {
      bestDist = shot.enemyHits[0].dist;
      hitEnemy = true;
    }
    if (shot.crateHit && shot.crateHit.dist < bestDist) {
      bestDist = shot.crateHit.dist;
      hitEnemy = false;
    }
    if (shot.crystalHit && shot.crystalHit.dist < bestDist) {
      bestDist = shot.crystalHit.dist;
      hitEnemy = false;
    }
    const clampedDist = clamp(bestDist, 0.65, maxDist);
    this.laserHitPosBuf[0] = eye[0] + fwd[0] * clampedDist;
    this.laserHitPosBuf[1] = eye[1] + fwd[1] * clampedDist;
    this.laserHitPosBuf[2] = eye[2] + fwd[2] * clampedDist;
    this.laserHitDist = clampedDist;
    this.laserHitEnemy = hitEnemy;
    this.laserHitValid = true;
  }

  private updateAimAndLaser(dt: number): void {
    const { wantFullAds, wantTacticalStance } = this.resolveAimIntents();
    const stallBoost = this.hunterId === 'jiahao' && this.jiahaoJetStallTimer > 0;
    const adsRate = stallBoost && wantFullAds ? 26 : 16;
    const tacRate = stallBoost && wantTacticalStance ? 28 : 20;
    this.adsAlpha = lerp(this.adsAlpha, wantFullAds ? 1 : 0, dampAlpha(adsRate, dt));
    this.tacticalStanceAlpha = lerp(
      this.tacticalStanceAlpha,
      wantTacticalStance ? 1 : 0,
      dampAlpha(tacRate, dt)
    );
    if (this.adsAlpha < 0.001 && !wantFullAds) this.adsAlpha = 0;
    if (this.tacticalStanceAlpha < 0.001 && !wantTacticalStance) this.tacticalStanceAlpha = 0;
    this.updateCameraFov(dt);
    this.updateLaserRaycast();
  }

  private updateCameraFov(dt: number): void {
    const activeW = this.getActiveWeapon();
    const knifeFovBonus = this.isKnifeActive() ? 3 : 0;
    const horizSpd = Math.hypot(this.playerVx, this.playerVz);
    const t = clamp((horizSpd - this.moveSpeed * 0.9) / Math.max(1, this.moveSpeed * 1.25), 0, 1);
    const smoothSpeedFov = t * t * (3 - 2 * t) * 8.5;
    const aimSum = clamp(this.adsAlpha + this.tacticalStanceAlpha, 0, 1);
    const jetFovBonus =
      this.hunterId === 'jiahao' && this.jiahaoJetBoostTimer > 0
        ? clamp(this.jiahaoJetBoostTimer / this.jiahaoJetBoostDuration, 0, 1) * 5.5
        : this.hunterId === 'jiahao' && this.jiahaoKineticBoostTimer > 0 && horizSpd > 2.5
          ? clamp(this.jiahaoKineticBoostTimer / Math.max(0.1, this.getEffectiveJiahaoKineticDuration()), 0, 1) * 2.0 * (1 - aimSum)
          : 0;
    const movementFovBonus =
      smoothSpeedFov +
      this.slideTilt * 3.0 +
      jetFovBonus +
      (this.isActionSkillActiveFor('rift-blade-storm') ? 3.5 : 0);
    this.awmScopeZoomAlpha = lerp(
      this.awmScopeZoomAlpha,
      this.awmScopeZoom === 7 ? 1 : 0,
      dampAlpha(18, dt)
    );
    const baseHipVfov = this.getBaseHipVfovDeg();
    const hipFov = baseHipVfov + knifeFovBonus + movementFovBonus;
    const rawAdsFov = activeW
      ? activeW.isAwm
        ? lerp(AWM_SCOPE_FOV_3X, AWM_SCOPE_FOV_7X, this.awmScopeZoomAlpha)
        : activeW.adsFovDeg
      : baseHipVfov;
    const adsFov = activeW ? scaleWeaponAdsVfovDeg(rawAdsFov, baseHipVfov) : baseHipVfov;
    const tacFov = activeW
      ? Math.max(adsFov + 14, baseHipVfov - 14)
      : baseHipVfov - 10;
    const rawSum = this.adsAlpha + this.tacticalStanceAlpha;
    const norm = rawSum > 1 ? 1 / rawSum : 1;
    const wAds = this.adsAlpha * norm;
    const wTac = this.tacticalStanceAlpha * norm;
    const wHip = Math.max(0, 1 - wAds - wTac);
    const targetFov = hipFov * wHip + adsFov * wAds + tacFov * wTac;
    const fovRate = this.hunterId === 'jiahao' && this.jiahaoJetStallTimer > 0 ? 14 : 8.5;
    if (this.fovSnapPending) {
      this.fovSnapPending = false;
      this.fovDeg = targetFov;
    } else {
      this.fovDeg = lerp(this.fovDeg, targetFov, dampAlpha(fovRate, dt));
    }
  }

  private updatePlayerPhysics(dt: number): boolean {
    const fwd = cameraForward(this.yaw, 0);
    const right = cameraRight(this.yaw);
    const kb = this.controlPrefs.keybinds;
    const sec = this.controlPrefs.secondaryKeybinds;
    let moveX = 0;
    let moveZ = 0;
    let strafeSign = 0;

    if (isActionHeld(this.keys, 'moveForward', kb, sec) || isArrowFallbackHeld(this.keys, 'ArrowUp', kb, sec)) {
      moveX += fwd[0];
      moveZ += fwd[2];
    }
    if (isActionHeld(this.keys, 'moveBack', kb, sec) || isArrowFallbackHeld(this.keys, 'ArrowDown', kb, sec)) {
      moveX -= fwd[0];
      moveZ -= fwd[2];
    }
    if (isActionHeld(this.keys, 'moveRight', kb, sec) || isArrowFallbackHeld(this.keys, 'ArrowRight', kb, sec)) {
      moveX += right[0];
      moveZ += right[2];
      strafeSign += 1;
    }
    if (isActionHeld(this.keys, 'moveLeft', kb, sec) || isArrowFallbackHeld(this.keys, 'ArrowLeft', kb, sec)) {
      moveX -= right[0];
      moveZ -= right[2];
      strafeSign -= 1;
    }

    // V11.4 Analog Touch Joystick integration (preserves analog speed <= 1 while capping diagonal at 1.0)
    if (Math.abs(this.touchMoveX) > 0.001 || Math.abs(this.touchMoveY) > 0.001) {
      moveX += fwd[0] * this.touchMoveY + right[0] * this.touchMoveX;
      moveZ += fwd[2] * this.touchMoveY + right[2] * this.touchMoveX;
      strafeSign = clamp(strafeSign + this.touchMoveX, -1, 1);
    }

    const rawMLen = Math.hypot(moveX, moveZ);
    if (rawMLen > 1.0) {
      moveX /= rawMLen;
      moveZ /= rawMLen;
    }
    const mLen = Math.min(1.0, rawMLen);

    if (this.touchSlideTimer > 0) {
      this.touchSlideTimer = Math.max(0, this.touchSlideTimer - dt);
      if (this.touchSlideTimer === 0 && !this.isSliding) {
        this.touchCrouchHeld = false;
        if (this.controlPrefs.crouchToggle) {
          this.crouchToggleActive = false;
        }
      }
    }

    const touchSprintWant = this.touchSprint || this.touchMoveY > 0.78;
    const sprintHeld = isActionHeld(this.keys, 'sprint', kb, sec) || touchSprintWant;
    const keyZHeld = this.keys.has('KeyZ');
    const keyZRisingEdge = keyZHeld && !this.prevKeyZHeld;
    this.prevKeyZHeld = keyZHeld;
    const sprintRisingEdge = sprintHeld && !this.prevSprintHeld;
    this.prevSprintHeld = sprintHeld;
    if (this.hunterId === 'jiahao' && !this.ffylActive) {
      if (keyZRisingEdge) {
        this.triggerJiahaoPronePress(false);
      } else if (sprintRisingEdge && this.isProne) {
        this.triggerJiahaoSprintCancelProne();
      }
    }
    if (this.ffylActive) {
      this.isProne = false;
      this.autoDragonProneActive = false;
      this.autoDragonStepTimer = 0;
    }
    const crouchHeld = isActionHeld(this.keys, 'crouch', kb, sec) || this.touchCrouchHeld;
    const crouchRisingEdge = crouchHeld && !this.prevCrouchHeld;
    this.prevCrouchHeld = crouchHeld;
    if (crouchRisingEdge && !this.controlPrefs.crouchToggle) {
      this.crouchBufferTimer = Math.max(this.crouchBufferTimer, 0.12);
    }

    const { wantFullAds: intentAds, wantTacticalStance: intentTac } = this.resolveAimIntents();
    const aimingNow = this.adsHeld || intentAds || intentTac || this.tacticalStanceAlpha > 0.25;
    if (this.controlPrefs.sprintToggle && (mLen <= 0.05 || aimingNow || this.ffylActive)) {
      this.sprintToggleActive = false;
    }
    const sprintWant =
      ((this.controlPrefs.sprintToggle ? this.sprintToggleActive : sprintHeld) || touchSprintWant) &&
      !aimingNow &&
      !this.ffylActive;
    let crouchWant =
      (this.controlPrefs.crouchToggle ? this.crouchToggleActive : crouchHeld) && !this.ffylActive;

    const curHorizSpeed = Math.hypot(this.playerVx, this.playerVz);
    const knifeSpeedMult = this.isKnifeActive() ? 1.14 : 1.0;
    const styleIdx = STYLE_RANK_ORDER.indexOf(this.styleRank);
    const styleSpeedMult =
      1 +
      STYLE_RANK_META[this.styleRank].speedBonus +
      (this.mods.styleScaling ? styleIdx * 0.05 : 0) +
      (this.hunterId === 'jiahao' && this.mods.jhDragonEvade ? styleIdx * 0.04 : 0);
    const skillSpeedMult = this.isActionSkillActiveFor('rift-blade-storm')
      ? 1.28
      : this.isActionSkillActiveFor('phase-hunt')
        ? 1.08
        : 1.0;

    // 1. SPRINT + CROUCH => SLIDE (Red Line #6 preserved verbatim: never re-slides on crouchToggle stand-up!)
    const crouchIntentToSlide = this.controlPrefs.crouchToggle ? this.crouchToggleActive : true;
    const canSlideLaunch =
      this.hunterId !== 'jiahao' &&
      !this.isSliding &&
      !this.isCrouching &&
      !this.ffylActive &&
      (this.dashCooldown <= 0 || this.isActionSkillActiveFor('rift-blade-storm')) &&
      (this.grounded || this.coyoteTimer > 0) &&
      this.crouchBufferTimer > 0 &&
      crouchIntentToSlide &&
      (sprintWant || curHorizSpeed >= this.moveSpeed * knifeSpeedMult * 1.18) &&
      (mLen > 0.05 || curHorizSpeed > 2.5);

    if (canSlideLaunch) {
      const sdx = mLen > 0.05 ? moveX : this.playerVx;
      const sdz = mLen > 0.05 ? moveZ : this.playerVz;
      this.triggerSlideDash(sdx, sdz);
      this.crouchBufferTimer = 0;
    }

    this.crouchBufferTimer = Math.max(0, this.crouchBufferTimer - dt);
    this.slideJumpBoostTimer = Math.max(0, this.slideJumpBoostTimer - dt);
    this.bhopGraceTimer = Math.max(0, this.bhopGraceTimer - dt);

    // 2. Coyote time & jump buffer
    if (this.grounded) {
      this.coyoteTimer = 0.1;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }
    this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);

    // 3. SLIDE-JUMP, BUNNY-HOP CARRY, Normal Jump & Directional Double Jump
    if (this.jumpBufferTimer > 0 && !this.ffylActive) {
      if (this.isSliding && (this.grounded || this.coyoteTimer > 0)) {
        this.isSliding = false;
        this.dashTimer = 0;
        this.slideElapsed = 0;
        this.isCrouching = false;
        this.crouchToggleActive = false;
        this.touchCrouchHeld = false;
        this.touchSlideTimer = 0;
        crouchWant = false;

        const slideCurSpd = Math.hypot(this.playerVx, this.playerVz);
        const launchSpd = Math.max(slideCurSpd * 1.06, this.moveSpeed * knifeSpeedMult * 1.92);
        const ldx = mLen > 0.05 ? moveX * 0.35 + this.dashDirX * 0.65 : this.dashDirX;
        const ldz = mLen > 0.05 ? moveZ * 0.35 + this.dashDirZ * 0.65 : this.dashDirZ;
        const lLen = Math.hypot(ldx, ldz) || 1;
        this.playerVx = (ldx / lLen) * launchSpd;
        this.playerVz = (ldz / lLen) * launchSpd;
        this.playerVy = JUMP_SPEED * 1.09;
        this.slideJumpBoostTimer = 1.65;
        this.bhopGraceTimer = 0;
        this.slideSpeedLines = Math.max(this.slideSpeedLines, 0.78);
        this.grounded = false;
        this.coyoteTimer = 0;
        this.jumpBufferTimer = 0;
        this.pulseBulletTime(0.24);
        this.sound.playJump();
      } else if (this.coyoteTimer > 0) {
        this.isProne = false;
        this.autoDragonProneActive = false;
        this.autoDragonStepTimer = 0;
        this.isCrouching = false;
        this.crouchToggleActive = false;
        this.touchCrouchHeld = false;
        this.touchSlideTimer = 0;
        crouchWant = false;
        // Seamless Bunny-Hop momentum carry when jumping inside the brief touchdown grace window
        if (this.bhopGraceTimer > 0 && curHorizSpeed > this.moveSpeed * knifeSpeedMult * 1.25) {
          const carrySpd = Math.min(23.2, curHorizSpeed * 1.02);
          const curNx = this.playerVx / Math.max(0.01, curHorizSpeed);
          const curNz = this.playerVz / Math.max(0.01, curHorizSpeed);
          const bdx = mLen > 0.05 ? curNx * 0.68 + moveX * 0.32 : curNx;
          const bdz = mLen > 0.05 ? curNz * 0.68 + moveZ * 0.32 : curNz;
          const bLen = Math.hypot(bdx, bdz) || 1;
          this.playerVx = (bdx / bLen) * carrySpd;
          this.playerVz = (bdz / bLen) * carrySpd;
          this.slideJumpBoostTimer = Math.max(this.slideJumpBoostTimer, 1.35);
          this.slideSpeedLines = Math.max(this.slideSpeedLines, 0.52);
        }
        this.bhopGraceTimer = 0;
        this.playerVy = JUMP_SPEED;
        this.grounded = false;
        this.coyoteTimer = 0;
        this.jumpBufferTimer = 0;
        this.pulseBulletTime(0.24);
        this.sound.playJump();
      } else if (!this.grounded && this.coyoteTimer <= 0 && this.doubleJumpAvailable) {
        this.doubleJumpAvailable = false;
        this.clearJiahaoJetFlightState();
        this.isCrouching = false;
        this.isSliding = false;
        this.crouchToggleActive = false;
        this.touchCrouchHeld = false;
        this.touchSlideTimer = 0;
        crouchWant = false;
        this.playerVy = 10.8;
        // Crisp directional mid-air double-jump redirect while preserving high flight speed!
        if (mLen > 0.05) {
          const keepSpd = Math.max(curHorizSpeed, this.moveSpeed * knifeSpeedMult * (sprintWant ? 1.34 : 1.05));
          const curNx = curHorizSpeed > 0.5 ? this.playerVx / curHorizSpeed : moveX;
          const curNz = curHorizSpeed > 0.5 ? this.playerVz / curHorizSpeed : moveZ;
          const rdx = curNx * 0.44 + moveX * 0.56;
          const rdz = curNz * 0.44 + moveZ * 0.56;
          const rLen = Math.hypot(rdx, rdz) || 1;
          this.playerVx = (rdx / rLen) * keepSpd;
          this.playerVz = (rdz / rLen) * keepSpd;
          if (keepSpd > this.moveSpeed * knifeSpeedMult * 1.38) {
            this.slideJumpBoostTimer = Math.max(this.slideJumpBoostTimer, 1.35);
          }
        }
        this.jumpBufferTimer = 0;
        this.pulseBulletTime(0.24);
        this.slideSpeedLines = Math.max(this.slideSpeedLines, 0.55);
        this.spawnRing(this.playerX, this.playerY + 0.15, this.playerZ, [0.0, 0.88, 1.0], 2.4);
        this.spawnBurst(this.playerX, this.playerY + 0.15, this.playerZ, [0.0, 0.88, 1.0], 12);
        this.sound.playDoubleJump();
      }
    }

    const cryoPlayerMult = this.playerCryoSlowTimer > 0 ? 0.68 : 1.0;

    // 4. Horizontal velocity resolution across Slide / Silky Momentum-Preserving Air / Ground
    if (this.isSliding && this.dashTimer > 0) {
      this.slideElapsed += dt;
      this.dashTimer = Math.max(0, this.dashTimer - dt);
      const t = clamp(this.slideElapsed / SLIDE_DURATION, 0, 1);
      if (mLen > 0.05) {
        const steerAlpha = dampAlpha(2.4, dt);
        const steerX = lerp(this.dashDirX, moveX, steerAlpha);
        const steerZ = lerp(this.dashDirZ, moveZ, steerAlpha);
        const sLen = Math.hypot(steerX, steerZ) || 1;
        this.dashDirX = steerX / sLen;
        this.dashDirZ = steerZ / sLen;
      }
      const prevFloor = sampleSupportHeight(this.playerX, this.playerZ, this.playerY, PLAYER_RADIUS);
      const aheadFloor = sampleSupportHeight(
        this.playerX + this.dashDirX * 0.9,
        this.playerZ + this.dashDirZ * 0.9,
        this.playerY,
        PLAYER_RADIUS
      );
      const downhillBonus = aheadFloor < prevFloor - 0.06 ? 2.8 : 0;
      const slideSpd =
        (lerp(21.5, 11.8, t * t) * lerp(1.0, 1.08, this.isKnifeActive() ? 1 : 0) * skillSpeedMult +
          downhillBonus) *
        cryoPlayerMult;
      this.playerVx = this.dashDirX * slideSpd;
      this.playerVz = this.dashDirZ * slideSpd;

      const earlyRelease = !this.controlPrefs.crouchToggle && !crouchHeld && this.slideElapsed >= 0.16;
      if (this.dashTimer <= 0 || earlyRelease) {
        this.isSliding = false;
        this.dashTimer = 0;
        if (this.touchSlideTimer > 0) {
          // 1-tap touch slide stands smoothly back up once slide concludes (unless low-ceiling headroom guard holds crouch)
          this.touchSlideTimer = 0;
          this.touchCrouchHeld = false;
          if (this.controlPrefs.crouchToggle) {
            this.crouchToggleActive = false;
          }
          crouchWant = false;
        }
        // Seamless transition straight into crouch (zero 1-frame stand/hitbox pop!)
        this.isCrouching = crouchWant && !this.ffylActive;
      } else {
        this.isCrouching = false;
      }
      this.isSprinting = false;
    } else if (!this.grounded) {
      // Full-arc momentum-preserving airborne control (zero mid-air air-brake wall on low-G Sky Islands or Speedrun!)
      this.isSliding = false;
      this.autoDragonStepTimer = 0;
      if (this.coyoteTimer <= 0 || this.autoDragonProneActive) {
        this.isProne = false;
        this.autoDragonProneActive = false;
      }
      this.isCrouching = false;
      this.isSprinting = sprintWant && mLen > 0.05 && !this.ffylActive;

      const sprintMult = this.isSprinting ? (this.hunterId === 'jiahao' ? 1.35 : 1.42) : 1.0;
      const kineticSpeedMult =
        this.hunterId === 'jiahao' && this.jiahaoKineticBoostTimer > 0 ? 1.28 + this.mods.jhKineticSpeedBonus : 1.0;
      const adrenalineSpeedMult = this.waveMode === 'adrenaline' && this.adrenalineTimer > 0 ? 1.18 : 1.0;
      const surgeMult = this.speedrunSurgeTimer > 0 ? 1.45 : 1.0;
      const wishSpd =
        (this.ffylActive
          ? this.moveSpeed * 0.42
          : this.moveSpeed *
            knifeSpeedMult *
            sprintMult *
            kineticSpeedMult *
            styleSpeedMult *
            skillSpeedMult *
            adrenalineSpeedMult *
            surgeMult *
            lerp(1.0, 0.76, this.adsAlpha) *
            lerp(1.0, 0.9, this.tacticalStanceAlpha)) * cryoPlayerMult;
      const maxAirSpd = Math.max(24.0, this.moveSpeed * knifeSpeedMult * 2.25 * skillSpeedMult);
      const curAirSpd = Math.hypot(this.playerVx, this.playerVz);

      if (this.hunterId === 'jiahao' && !this.ffylActive && this.jiahaoJetBoostTimer > 0) {
        // V12.2.5 Stage 1 Weilong jet burst: preserve explosive 24.0 m/s flat surge with gentle directional carving
        const burstSpd = Math.min(Math.max(maxAirSpd, 25.0), curAirSpd * Math.exp(-0.35 * dt));
        if (mLen > 0.05 && curAirSpd > 0.5) {
          const steerBlend = dampAlpha(2.0, dt);
          const curNx = this.playerVx / curAirSpd;
          const curNz = this.playerVz / curAirSpd;
          let dirX = curNx + (moveX - curNx) * steerBlend;
          let dirZ = curNz + (moveZ - curNz) * steerBlend;
          const dLen = Math.hypot(dirX, dirZ) || 1;
          dirX /= dLen;
          dirZ /= dLen;
          this.playerVx = dirX * burstSpd;
          this.playerVz = dirZ * burstSpd;
        } else {
          const drag = Math.exp(-0.35 * dt);
          this.playerVx *= drag;
          this.playerVz *= drag;
        }
      } else if (this.hunterId === 'jiahao' && !this.ffylActive && this.jiahaoJetStallTimer > 0) {
        // V12.2.5 Stage 2 Weilong continuous air-brake: crisp stop when releasing WASD, fluid 4.6->6.6 m/s peek-glide when holding WASD
        const stallFrac = clamp(this.jiahaoJetStallTimer / this.jiahaoJetStallDuration, 0, 1);
        const stallDriftSpd = (stallFrac > 0.35 ? 4.6 : 6.6) * cryoPlayerMult;
        const brakeAlpha = dampAlpha(mLen > 0.05 ? 17.5 : 16.5, dt);
        const targetVx = mLen > 0.05 ? moveX * stallDriftSpd : 0;
        const targetVz = mLen > 0.05 ? moveZ * stallDriftSpd : 0;
        this.playerVx = lerp(this.playerVx, targetVx, brakeAlpha);
        this.playerVz = lerp(this.playerVz, targetVz, brakeAlpha);
      } else if (mLen > 0.05) {
        if (curAirSpd > wishSpd + 0.4) {
          // High-speed airborne flight: smooth directional air-strafe carving with minimal aerodynamic drag
          const steerBlend = dampAlpha(3.4, dt);
          const curNx = this.playerVx / curAirSpd;
          const curNz = this.playerVz / curAirSpd;
          let dirX = curNx + (moveX - curNx) * steerBlend;
          let dirZ = curNz + (moveZ - curNz) * steerBlend;
          const dLen = Math.hypot(dirX, dirZ) || 1;
          dirX /= dLen;
          dirZ /= dLen;
          const keptSpd = Math.min(maxAirSpd, curAirSpd * Math.exp(-0.22 * dt));
          this.playerVx = dirX * keptSpd;
          this.playerVz = dirZ * keptSpd;
        } else {
          // Standard jump air control: snappy steering without braking below current flight speed
          const targetSpd = Math.max(curAirSpd, wishSpd);
          const airBlend = dampAlpha(8.5, dt);
          this.playerVx = lerp(this.playerVx, moveX * targetSpd, airBlend);
          this.playerVz = lerp(this.playerVz, moveZ * targetSpd, airBlend);
        }
      } else {
        // Coasting while aiming mid-air: preserve trajectory with gentle air drag instead of syrup braking
        const coastDrag = Math.exp(-0.48 * dt);
        this.playerVx *= coastDrag;
        this.playerVz *= coastDrag;
      }
    } else {
      this.isSliding = false;
      const groundFloor = sampleSupportHeight(this.playerX, this.playerZ, this.playerY, PLAYER_RADIUS);
      const groundCeil = sampleCeilingHeight(this.playerX, this.playerZ, this.playerY, PLAYER_RADIUS);
      const lowHeadroom = groundCeil < Infinity && groundFloor + PLAYER_HEIGHT > groundCeil - 0.04;

      if (this.hunterId === 'jiahao') {
        const canAutoDragon =
          this.jiahaoAutoDragonStep &&
          this.jiahaoEmoteKind === 'none' &&
          !this.ffylActive &&
          mLen > 0.05 &&
          !crouchWant &&
          !lowHeadroom &&
          !aimingNow;
        if (canAutoDragon) {
          this.autoDragonStepTimer -= dt;
          if (this.autoDragonStepTimer <= 0) {
            if (!this.isProne) {
              this.triggerJiahaoPronePress(true);
              this.autoDragonStepTimer = this.nextAutoDragonStepInterval(true);
            } else {
              this.triggerJiahaoSprintCancelProne(true);
              this.autoDragonStepTimer = this.nextAutoDragonStepInterval(false);
            }
          }
        } else {
          this.autoDragonStepTimer = 0;
          if (this.autoDragonProneActive && this.isProne) {
            this.isProne = false;
            this.autoDragonProneActive = false;
            this.jiahaoProneHoldTimer = 0;
            this.emitHud();
          }
        }
      }

      this.isCrouching = !this.isProne && (crouchWant || lowHeadroom) && !this.ffylActive;
      this.isSprinting = !this.isProne && sprintWant && mLen > 0.05 && !this.isCrouching && !this.ffylActive;

      const jiahaoDragonSprintCarry =
        this.hunterId === 'jiahao' &&
        this.isProne &&
        this.dragonLungeTimer > 0 &&
        sprintWant &&
        mLen > 0.05 &&
        !this.ffylActive;
      const sprintMult =
        this.isSprinting || jiahaoDragonSprintCarry
          ? this.hunterId === 'jiahao'
            ? 1.35
            : 1.42
          : 1.0;
      const crouchMult = this.isProne ? (this.dragonLungeTimer > 0 ? 1.0 : 0.56) : this.isCrouching ? 0.56 : 1.0;
      const dragonSpeedMult =
        this.hunterId === 'jiahao' ? 1 + this.dragonStepStreak * (this.mods.jhDragonEvade ? 0.03 : 0.01) : 1.0;
      const kineticSpeedMult =
        this.hunterId === 'jiahao' && this.jiahaoKineticBoostTimer > 0 ? 1.28 + this.mods.jhKineticSpeedBonus : 1.0;
      const adrenalineSpeedMult = this.waveMode === 'adrenaline' && this.adrenalineTimer > 0 ? 1.18 : 1.0;
      const surgeMult = this.speedrunSurgeTimer > 0 ? 1.45 : 1.0;
      const baseSpd =
        (this.ffylActive
          ? this.moveSpeed * 0.42
          : this.moveSpeed *
            knifeSpeedMult *
            sprintMult *
            crouchMult *
            dragonSpeedMult *
            kineticSpeedMult *
            styleSpeedMult *
            skillSpeedMult *
            adrenalineSpeedMult *
            surgeMult *
            lerp(1.0, 0.76, this.adsAlpha) *
            lerp(1.0, 0.9, this.tacticalStanceAlpha)) * cryoPlayerMult;
      const postDragonHorizSpeed = Math.hypot(this.playerVx, this.playerVz);
      const groundRate =
        this.dragonLungeTimer > 0 && postDragonHorizSpeed > baseSpd + 0.35
          ? 6.5
          : this.bhopGraceTimer > 0 && postDragonHorizSpeed > baseSpd + 0.5
            ? 5.2
            : mLen > 0.05
              ? this.hunterId === 'jiahao' && this.jiahaoKineticBoostTimer > 0
                ? 24.0
                : 17.5
              : 15.0;
      const gAlpha = dampAlpha(groundRate, dt);
      this.playerVx = lerp(this.playerVx, moveX * baseSpd, gAlpha);
      this.playerVz = lerp(this.playerVz, moveZ * baseSpd, gAlpha);
    }

    // V11.3.1 Sub-stepped swept locomotion: prevents high-speed steep-ramp lateral ejects,
    // thin-wall tunneling, wall hammering, and low-ceiling floor<->ceiling oscillation.
    const arena = this.getArena();
    const gravityEff = this.getEffectiveGravity();
    const stepDist = Math.hypot(this.playerVx * dt, this.playerVz * dt);
    const subSteps = Math.min(
      8,
      Math.max(1, Math.ceil(Math.max(stepDist / 0.22, Math.abs(this.playerVy * dt) / 0.28)))
    );
    const subDt = dt / subSteps;

    let landedThisFrame = false;
    let discreteStepDelta = 0;

    for (let s = 0; s < subSteps; s++) {
      const subWasGrounded = this.grounded;
      const subPrevY = this.playerY;

      // a) Low-ceiling headroom guard: stay smoothly crouched under low overhangs, NEVER push below curFloor!
      const curFloor = sampleSupportHeight(this.playerX, this.playerZ, this.playerY, PLAYER_RADIUS);
      const preCeilingY = sampleCeilingHeight(this.playerX, this.playerZ, this.playerY, PLAYER_RADIUS);
      if (
        !this.isProne &&
        !this.isSliding &&
        !this.isCrouching &&
        !this.ffylActive &&
        preCeilingY < Infinity &&
        curFloor + PLAYER_HEIGHT > preCeilingY - 0.04
      ) {
        this.isCrouching = true;
      }
      const bodyHeight = this.getPlayerBodyHeight();
      if (preCeilingY < Infinity && this.playerY + bodyHeight > preCeilingY - 0.02) {
        const clampedY = preCeilingY - bodyHeight - 0.02;
        if (clampedY >= curFloor && clampedY >= this.playerY - 0.65) {
          this.playerY = clampedY;
          if (this.playerVy > 0) this.playerVy = 0;
        }
      }

      // b) Horizontal swept move + collision (includes live supply crates)
      const candX = this.playerX + this.playerVx * subDt;
      const candZ = this.playerZ + this.playerVz * subDt;
      const resolved = resolveHorizontalCollision(
        candX,
        this.playerY,
        candZ,
        PLAYER_RADIUS,
        bodyHeight,
        this.crates
      );
      this.playerX = resolved.x;
      this.playerZ = resolved.z;

      // c) Wall-slide velocity projection (strip inward normal velocity so player glides cleanly along walls)
      const pushX = resolved.x - candX;
      const pushZ = resolved.z - candZ;
      const pushDist = Math.hypot(pushX, pushZ);
      if (pushDist > 1e-4) {
        const nx = pushX / pushDist;
        const nz = pushZ / pushDist;
        const vn = this.playerVx * nx + this.playerVz * nz;
        if (vn < 0) {
          this.playerVx -= vn * nx;
          this.playerVz -= vn * nz;
        }
      }

      // d) Vertical gravity, V12.2.5 Weilong soft apex float & natural ~0.62s touchdown, ceiling bonk clamp & downhill slope ground-snap
      let subGravityEff = gravityEff;
      if (this.hunterId === 'jiahao' && !this.grounded && !this.ffylActive) {
        if (this.jiahaoJetBoostTimer > 0) {
          subGravityEff = gravityEff * 0.52;
        } else if (this.jiahaoJetStallTimer > 0) {
          const stallFrac = clamp(this.jiahaoJetStallTimer / this.jiahaoJetStallDuration, 0, 1);
          this.playerVy *= Math.exp(-6.0 * subDt);
          const u = 1 - stallFrac;
          const gMult = lerp(0.22, 0.9, u * u);
          subGravityEff = gravityEff * gMult;
        }
      }
      this.playerVy += subGravityEff * subDt;
      this.playerY += this.playerVy * subDt;
      if (this.hunterId === 'jiahao' && !this.grounded && this.playerY > this.jiahaoAirPeakY) {
        this.jiahaoAirPeakY = this.playerY;
      }

      const ceilingY = sampleCeilingHeight(this.playerX, this.playerZ, subPrevY, PLAYER_RADIUS);
      const maxFeetY = ceilingY - bodyHeight - 0.03;
      if (ceilingY < Infinity && this.playerY > maxFeetY && maxFeetY >= subPrevY - 0.25) {
        this.playerY = Math.max(subPrevY, maxFeetY);
        if (this.playerVy > 0) this.playerVy = 0;
      }

      const floorY = sampleSupportHeight(this.playerX, this.playerZ, this.playerY, PLAYER_RADIUS);
      const slopeSnapDrop = subWasGrounded && this.playerVy <= 0 ? 0.38 : 0.025;
      if (this.playerVy <= 0 && this.playerY - floorY <= slopeSnapDrop) {
        this.playerY = floorY;
        this.playerVy = 0;
        if (!subWasGrounded) {
          landedThisFrame = true;
          if (this.hunterId === 'jiahao') {
            this.jiahaoJetBoostTimer = 0;
            this.jiahaoJetStallTimer = 0;
            this.jiahaoJetLockTimer = 0;
            this.jiahaoJetStallHissPlayed = false;
          }
        }
        this.grounded = true;
        this.doubleJumpAvailable = true;
        this.slideJumpBoostTimer = 0;
      } else {
        this.grounded = false;
      }

      if (subWasGrounded && this.grounded) {
        const subStepDelta = this.playerY - subPrevY;
        if (Math.abs(subStepDelta) > 0.16 && Math.abs(subStepDelta) <= STEP_HEIGHT + 0.08) {
          discreteStepDelta += subStepDelta;
        }
      }
    }

    if (landedThisFrame) {
      if (this.hunterId === 'jiahao' && !this.ffylActive) {
        const dropDist = Math.max(0, this.jiahaoAirPeakY - this.playerY);
        if (this.jiahaoJetArmedForLanding || dropDist >= 1.6) {
          this.jiahaoJetArmedForLanding = false;
          this.jiahaoKineticBoostTimer = this.getEffectiveJiahaoKineticDuration();
          if (this.mods.jhKineticShockwave) {
            const shockRad = 6.0;
            const shockDmg = Math.round((105 + this.wave * 22) * this.mods.damageMult * this.getStyleDamageMult());
            this.spawnRing(this.playerX, this.playerY + 0.18, this.playerZ, [0.13, 0.94, 0.58], shockRad);
            this.spawnBurst(this.playerX, this.playerY + 0.45, this.playerZ, [0.13, 0.94, 0.58], 22);
            this.pushText(
              this.playerX,
              this.playerY + 1.85,
              this.playerZ,
              '⚡ 动能震荡!',
              '#22E58A',
              20,
              true,
              false,
              undefined,
              'callout'
            );
            for (const e of [...this.enemies]) {
              if (e.dead || !this.enemies.includes(e)) continue;
              const d = Math.hypot(e.x - this.playerX, e.y + e.bodyHeight * 0.5 - (this.playerY + 0.5), e.z - this.playerZ);
              if (d <= shockRad + e.bodyRadius) {
                const res = this.damageEnemy(e, shockDmg, 'shock', false, 1.35, false, true, undefined, false, false, {
                  killSource: 'skill',
                });
                if (!res.killed && !e.dead) {
                  this.applyEnemyHitImpact(e, e.x - this.playerX, e.z - this.playerZ, 2.2, false);
                }
              }
            }
          }
          if (mLen > 0.05) {
            const kickSpd =
              this.moveSpeed *
              knifeSpeedMult *
              (sprintWant ? 1.56 : 1.26) *
              lerp(1.0, 0.82, this.adsAlpha) *
              cryoPlayerMult;
            const curLandSpd = Math.hypot(this.playerVx, this.playerVz);
            if (curLandSpd < kickSpd) {
              this.playerVx = lerp(this.playerVx, moveX * kickSpd, 0.72);
              this.playerVz = lerp(this.playerVz, moveZ * kickSpd, 0.72);
            }
          }
          this.bhopGraceTimer = Math.max(this.bhopGraceTimer, 0.18);
          this.fovKickVel += 9 * (1 - this.adsAlpha);
          this.spawnRing(this.playerX, this.playerY + 0.08, this.playerZ, [0.13, 0.94, 0.58], 2.2);
        }
        this.jiahaoAirPeakY = this.playerY;
      }
      const landSpd = Math.hypot(this.playerVx, this.playerVz);
      if (landSpd > this.moveSpeed * knifeSpeedMult * 1.15) {
        this.bhopGraceTimer = Math.max(this.bhopGraceTimer, 0.15);
      }
      this.pogoStreak = 0;
    } else if (this.grounded && this.hunterId === 'jiahao') {
      this.jiahaoAirPeakY = this.playerY;
    }

    // V13 Kinetic Trio #2: Pogo Head-Stomp Bounce (airborne falling onto any enemy head cylinder!)
    if (!this.grounded && !this.ffylActive && this.playerVy < -1.2) {
      for (const e of [...this.enemies]) {
        if (e.dead || !this.enemies.includes(e) || (e.pogoProtectTimer ?? 0) > 0) continue;
        const hd = Math.hypot(this.playerX - e.x, this.playerZ - e.z);
        const headTopY = e.y + e.headOffsetY;
        if (hd <= e.bodyRadius + 0.55 && Math.abs(this.playerY - headTopY) <= 0.85) {
          e.pogoProtectTimer = 0.35;
          this.pogoStreak += 1;
          this.playerVy = Math.max(13.5, Math.min(20.5, Math.abs(this.playerVy) * 0.9 + 7.5));
          this.grounded = false;
          this.doubleJumpAvailable = true;
          this.grappleCooldown = Math.max(0, this.grappleCooldown * 0.4);
          this.slideSpeedLines = Math.max(this.slideSpeedLines, 0.72);
          this.sound.playPogoBounce(this.pogoStreak);
          this.spawnRing(e.x, headTopY + 0.15, e.z, [0.2, 0.96, 0.62], 3.4);
          this.spawnBurst(e.x, headTopY + 0.2, e.z, [0.2, 0.96, 0.62], 14);
          const stompDmg = Math.round(
            (72 + this.wave * 16) * (1 + (this.pogoStreak - 1) * 0.25) * this.mods.damageMult * this.getStyleDamageMult()
          );
          const stompRes = this.damageEnemy(e, stompDmg, 'kinetic', true, 1.35, false, false, [e.x, headTopY, e.z], false, false, {
            killSource: 'melee',
          });
          if (!stompRes.killed && !e.dead && e.kind !== 'boss' && e.kind !== 'archon' && e.kind !== 'tesseract') {
            e.state = 'stunned';
            e.stunTimer = Math.max(e.stunTimer ?? 0, 1.2);
          }
          this.hitMarkerTimer = 0.18;
          this.hitMarkerMaxTimer = 0.18;
          this.hitMarkerKill = stompRes.killed;
          this.hitMarkerCrit = true;
          this.hitMarkerHeadshot = false;
          this.hitMarkerLayer = stompRes.layer;
          this.pushText(
            e.x,
            headTopY + 0.95,
            e.z,
            `🦘 踩头借力 ×${this.pogoStreak}!`,
            '#35F2A1',
            20,
            true,
            false,
            undefined,
            'callout'
          );
          this.addStylePoints('pogo-stomp', `踩头借力 ×${this.pogoStreak}!`, 26 + this.pogoStreak * 4, '#35F2A1');
          this.emitChipTrigger('on-pogo-stomp', [e.x, headTopY, e.z]);
          if (this.gameMode === 'horde-bonk' && (this.hordeOrbitalRanks['slide-arc'] ?? 0) > 0) {
            this.spawnHordeSlideArc(e.x, e.y, e.z);
          }
          break;
        }
      }
    }

    // V13 Vertical Escape Tower: Rising Molten Lava contact burn + thermal updraft rescue bounce!
    if (this.gameMode === 'vertical-tower' && !this.ffylActive) {
      this.towerLavaHurtCd = Math.max(0, this.towerLavaHurtCd - dt);
      if (this.playerY <= this.towerLavaY + 0.35) {
        this.playerY = this.towerLavaY + 0.55;
        this.playerVy = Math.max(this.playerVy, 18.8);
        this.grounded = false;
        this.doubleJumpAvailable = true;
        if (this.towerLavaHurtCd <= 0) {
          this.towerLavaHurtCd = 0.65;
          this.sound.playLavaSizzle();
          this.spawnRing(this.playerX, this.towerLavaY + 0.3, this.playerZ, [1.0, 0.38, 0.08], 4.5);
          this.pushText(this.playerX, this.playerY + 1.8, this.playerZ, '🌋 熔岩热浪灼伤! 速攀高台!', '#FF6A2A', 21, true, false, undefined, 'callout');
          this.damagePlayer(34 * this.getMayhemDef().enemyDmgMult, this.playerX, this.playerZ);
        }
      }
    }

    // Smooth ONLY genuine discrete step-ups (never continuous sub-stepped ramp climbs)
    if (Math.abs(discreteStepDelta) > 0.16 && Math.abs(discreteStepDelta) <= STEP_HEIGHT + 0.08) {
      this.camStepOffsetY = clamp(this.camStepOffsetY - discreteStepDelta, -0.22, 0.22);
    }
    this.camStepOffsetY *= Math.exp(-18 * dt);
    if (Math.abs(this.camStepOffsetY) < 0.001) {
      this.camStepOffsetY = 0;
    }

    // Record last safe standing position on Sky Islands & Finale void arenas for crisp void respawn
    if (
      (this.gameMode === 'sky-islands' || this.gameMode === 'campaign-finale') &&
      this.grounded &&
      !this.ffylActive &&
      this.isSafeSkyIslandStandPoint(this.playerX, this.playerY, this.playerZ, arena, 1.15)
    ) {
      this.skyLastSafePos = [this.playerX, this.playerY, this.playerZ];
      this.skyLastSafeYaw = this.yaw;
    }

    // V10/V12.4 Void Rescue: Speedrun Checkpoint / Train Rail Hook / Sky Islands Safe-Island Respawn
    if (arena.hasGroundPlane === false) {
      const voidThresh = (arena.voidFloorY ?? -12) + 2.0;
      if (this.playerY <= voidThresh) {
        if (this.gameMode === 'speedrun') {
          this.respawnAtSpeedrunCheckpoint();
          return true;
        }
        if (this.gameMode === 'train-heist') {
          // Snap onto the nearest walkable train car deck, strictly avoiding solid prow walls (-c5-nose)!
          let bestDeckZ = clamp(this.playerZ, -98, 15);
          let bestDeckY = 1.6;
          let bestGap = Infinity;
          for (const box of arena.boxes) {
            if (!box.walkableTop || !box.id.endsWith('-deck')) continue;
            let safeMinZ = box.minZ + 2.0;
            const safeMaxZ = box.maxZ - 2.0;
            // Exclude locomotive nose wall footprint at the front (-Z) of Car 5
            for (const wb of arena.boxes) {
              if (wb.walkableTop || wb.kind !== 'wall') continue;
              if (wb.minX <= 0 && wb.maxX >= 0 && wb.minZ <= box.minZ + 1.0 && wb.maxZ > safeMinZ - 1.5 && wb.maxZ < safeMaxZ) {
                safeMinZ = Math.max(safeMinZ, wb.maxZ + 2.2);
              }
            }
            const cz = clamp(this.playerZ, safeMinZ, safeMaxZ);
            const g = Math.abs(cz - this.playerZ);
            if (g < bestGap) {
              bestGap = g;
              bestDeckZ = cz;
              bestDeckY = box.maxY + 0.6;
            }
          }
          this.playerX = 0;
          this.playerZ = bestDeckZ;
          this.playerY = bestDeckY;
          this.playerVx = 0;
          this.playerVy = 5.5;
          this.playerVz = 0;
          this.clearJiahaoJetFlightState();
          this.jiahaoKineticBoostTimer = 0;
          this.jiahaoAirPeakY = this.playerY;
          this.grounded = false;
          this.doubleJumpAvailable = true;
          this.camStepOffsetY = 0;
          this.bhopGraceTimer = 0;
          if (!this.ffylActive) {
            if (!this.mods.shieldLockedZero && this.shield > 0) {
              this.shield = Math.max(0, this.shield - 15);
            } else {
              this.hp = Math.max(1, this.hp - 12);
            }
          }
          this.sound.playUpdraftBoost();
          this.spawnRing(this.playerX, this.playerY, this.playerZ, [1.0, 0.78, 0.14], 4.2);
          this.pushText(this.playerX, this.playerY + 1.8, this.playerZ, '🪝 铁轨紧急回拉!', '#FFB900', 20, true, false, undefined, 'callout');
        } else if (this.gameMode === 'vertical-tower') {
          // V13.2 Tower void safety rescue: snap onto the lowest safe platform above current lava instead of Sky Islands respawn!
          const safeFloorMin = Math.max(0, this.towerLavaY + 1.5);
          const safePlats = arena.boxes.filter((b) => b.walkableTop && b.kind === 'platform' && b.maxY >= safeFloorMin);
          const targetPlat = safePlats[0] ?? arena.boxes.find((b) => b.id === 'vt-summit') ?? arena.boxes[0];
          const rx = targetPlat ? (targetPlat.minX + targetPlat.maxX) * 0.5 : 0;
          const rz = targetPlat ? (targetPlat.minZ + targetPlat.maxZ) * 0.5 : 0;
          const ry = targetPlat ? targetPlat.maxY + 0.5 : Math.max(2, this.towerLavaY + 3.0);
          this.playerX = rx;
          this.playerY = ry;
          this.playerZ = rz;
          this.playerVx = 0;
          this.playerVy = 6.5;
          this.playerVz = 0;
          this.clearJiahaoJetFlightState();
          this.grounded = false;
          this.doubleJumpAvailable = true;
          this.camStepOffsetY = 0;
          this.sound.playUpdraftBoost();
          this.spawnRing(rx, ry, rz, [1.0, 0.48, 0.14], 4.2);
          this.pushText(rx, ry + 1.8, rz, '🌋 热浪紧急回弹!', '#FF6A2A', 20, true, false, undefined, 'callout');
          if (!this.ffylActive) {
            this.damagePlayer(24 * this.getMayhemDef().enemyDmgMult, rx, rz);
          }
          return true;
        } else {
          this.respawnOnSkyIsland();
          return true;
        }
      }
    }

    const targetEye = this.ffylActive
      ? PLAYER_EYE_FFYL
      : this.isProne
        ? PLAYER_EYE_PRONE
        : this.isSliding
          ? PLAYER_EYE_SLIDE
          : this.isCrouching
            ? PLAYER_EYE_CROUCH
            : PLAYER_EYE_STAND;
    if (this.hunterId === 'jiahao' && !this.ffylActive) {
      // V12.2.4 Dragon-Step micro-dip curve:
      // First 0.14s pre-drop grace glides eyeHeight down at only 0.85 m/s (~6-10cm micro-dip on rapid Z <-> Shift),
      // keeping the camera nearly locked while the left-hand push-up animates; holding Z past 0.14s settles at 6.2 m/s to 0.52m!
      if (this.isProne) {
        this.jiahaoProneHoldTimer += dt;
      } else {
        this.jiahaoProneHoldTimer = 0;
      }
      const descentRate = this.isProne
        ? this.autoDragonProneActive
          ? 0.55
          : this.jiahaoProneHoldTimer < 0.14
            ? 0.85
            : 6.2
        : 6.2;
      const maxEyeStep = (targetEye < this.eyeHeight ? descentRate : 5.2) * dt;
      this.eyeHeight += clamp(targetEye - this.eyeHeight, -maxEyeStep, maxEyeStep);
    } else {
      this.jiahaoProneHoldTimer = 0;
      this.eyeHeight = lerp(this.eyeHeight, targetEye, dampAlpha(16, dt));
    }
    this.proneAlpha = lerp(this.proneAlpha, this.isProne ? 1 : 0, dampAlpha(38, dt));
    this.slideTilt = lerp(this.slideTilt, this.isSliding ? 1 : 0, dampAlpha(14, dt));
    this.sprintAlpha = lerp(this.sprintAlpha, this.isSprinting ? 1 : 0, dampAlpha(12, dt));
    this.crouchAlpha = lerp(this.crouchAlpha, this.isCrouching ? 1 : 0, dampAlpha(14, dt));
    const snapAimStill = this.hunterId === 'jiahao' && (aimingNow || mLen < 0.05 || this.dragonStepStreak > 0);
    const targetRoll = snapAimStill
      ? 0
      : (this.isSliding ? 0.065 : 0) -
        strafeSign * (this.isSprinting ? 0.022 : 0.016) * (1 - clamp(this.adsAlpha + this.tacticalStanceAlpha * 0.7, 0, 1));
    this.camRoll = lerp(this.camRoll, targetRoll, dampAlpha(snapAimStill ? 60 : 11, dt));
    if (snapAimStill) {
      this.vmSwayX = lerp(this.vmSwayX, 0, dampAlpha(55, dt));
      this.vmSwayY = lerp(this.vmSwayY, 0, dampAlpha(55, dt));
      if (aimingNow || this.dragonStepStreak > 0) {
        this.camPunchRoll = lerp(this.camPunchRoll, 0, dampAlpha(48, dt));
        this.camPunchRollVel *= Math.exp(-32 * dt);
      }
    }

    const horizSpeed = Math.hypot(this.playerVx, this.playerVz);
    const speedNorm = this.grounded ? clamp(horizSpeed / Math.max(1, this.moveSpeed), 0, 1.55) : 0;
    this.vmWalkSpeedNorm = lerp(this.vmWalkSpeedNorm, speedNorm, dampAlpha(12, dt));
    if (speedNorm > 0.1) {
      this.vmWalkPhase += dt * (9.5 + speedNorm * 3.2);
    }
    return false;
  }

  private updateEnemies(dt: number): void {
    const mayhem = this.getMayhemDef();
    for (const e of [...this.enemies]) {
      if (e.dead || !this.enemies.includes(e)) continue;
      e.hitFlash = Math.max(0, e.hitFlash - dt);
      e.cryoTimer = Math.max(0, e.cryoTimer - dt);
      e.shockTimer = Math.max(0, e.shockTimer - dt);
      e.chronoSlowTimer = Math.max(0, e.chronoSlowTimer - dt);
      if (e.blindTimer && e.blindTimer > 0) {
        e.blindTimer = Math.max(0, e.blindTimer - dt);
      } else if (e.blindImmuneTimer && e.blindImmuneTimer > 0) {
        e.blindImmuneTimer = Math.max(0, e.blindImmuneTimer - dt);
      }
      if (e.pogoProtectTimer && e.pogoProtectTimer > 0) {
        e.pogoProtectTimer = Math.max(0, e.pogoProtectTimer - dt);
      }
      // V13 Vertical Escape Tower: Non-boss enemy knocked/fallen into rising lava -> instant lava kill!
      if (
        this.gameMode === 'vertical-tower' &&
        e.kind !== 'boss' &&
        e.kind !== 'archon' &&
        e.kind !== 'tesseract' &&
        e.y <= this.towerLavaY + 0.4
      ) {
        e.shield = 0;
        e.armor = 0;
        e.flesh = 0;
        this.sound.playLavaSizzle();
        this.spawnRing(e.x, this.towerLavaY + 0.3, e.z, [1.0, 0.42, 0.1], 3.8);
        this.pushText(e.x, Math.max(this.towerLavaY + 1.6, e.y + 1.5), e.z, '🔥 坠入熔岩!', '#FF6A2A', 22, true, false, undefined, 'callout');
        this.addStylePoints('lava-kill', '踹入熔岩!', 32, '#FF6A2A');
        this.handleEnemyKilled(e, { killSource: 'skill' });
        continue;
      }
      // V13 Kinetic Trio #1: Kicked Enemy Bowling Flight Physics (wall/enemy slam bonus damage + stun!)
      if (e.kickedTimer && e.kickedTimer > 0) {
        e.kickedTimer = Math.max(0, e.kickedTimer - dt);
        e.vy -= 22.0 * dt;
        const candKX = e.x + e.vx * dt;
        const candKZ = e.z + e.vz * dt;
        const resK = resolveHorizontalCollision(candKX, e.y, candKZ, e.bodyRadius, e.bodyHeight, this.crates);
        const wallHitDist = Math.hypot(resK.x - candKX, resK.z - candKZ);
        e.x = resK.x;
        e.z = resK.z;
        const supK = sampleSupportHeight(e.x, e.z, e.y, e.bodyRadius);
        e.y += e.vy * dt;
        if (e.y < supK && e.vy < 0) {
          e.y = supK;
          e.vy = 0;
        }
        // Check bowling impact against walls or other enemies!
        let bowled = wallHitDist > 0.08;
        let hitPeer: EnemyEntity | null = null;
        for (const other of [...this.enemies]) {
          if (other === e || other.dead || !this.enemies.includes(other)) continue;
          if (Math.hypot(other.x - e.x, other.y - e.y, other.z - e.z) <= e.bodyRadius + other.bodyRadius + 0.45) {
            bowled = true;
            hitPeer = other;
            break;
          }
        }
        if (bowled) {
          e.kickedTimer = 0;
          const slamDmg = Math.round((95 + this.wave * 22) * this.mods.damageMult * this.getStyleDamageMult());
          this.spawnRing(e.x, e.y + 0.9, e.z, [1.0, 0.56, 0.16], 4.2);
          this.spawnBurst(e.x, e.y + 0.9, e.z, [1.0, 0.56, 0.16], 18);
          this.pushText(
            e.x,
            e.y + e.headOffsetY + 0.6,
            e.z,
            hitPeer ? '🎳 保龄球撞击!' : '💥 撞墙重创!',
            '#FF7A26',
            21,
            true,
            false,
            undefined,
            'callout'
          );
          this.addStylePoints('kick-slam', hitPeer ? '保龄球全中!' : '撞墙重击!', 30, '#FF7A26');
          this.damageEnemy(e, slamDmg, 'kinetic', true, 1.4, false, false, [e.x, e.y + 1.0, e.z], false, false, {
            killSource: 'melee',
          });
          if (hitPeer && !hitPeer.dead) {
            this.damageEnemy(hitPeer, Math.round(slamDmg * 0.85), 'kinetic', true, 1.3, false, true, undefined, false, false, {
              killSource: 'melee',
            });
            if (!hitPeer.dead && hitPeer.kind !== 'boss' && hitPeer.kind !== 'archon' && hitPeer.kind !== 'tesseract') {
              hitPeer.state = 'stunned';
              hitPeer.stunTimer = 1.4;
            }
          }
          this.hitMarkerTimer = 0.2;
          this.hitMarkerMaxTimer = 0.2;
          this.hitMarkerCrit = true;
          this.hitMarkerHeadshot = false;
        }
        continue;
      }
      if (e.flinchTimer && e.flinchTimer > 0) {
        e.flinchTimer = Math.max(0, e.flinchTimer - dt);
        if (e.flinchTimer === 0) {
          e.flinchPitch = 0;
          e.flinchRoll = 0;
        } else {
          e.flinchPitch = lerp(e.flinchPitch ?? 0, 0, Math.min(1, dt * 11));
          e.flinchRoll = lerp(e.flinchRoll ?? 0, 0, Math.min(1, dt * 11));
        }
      }
      if (e.hitScalePop && e.hitScalePop > 0) {
        e.hitScalePop = Math.max(0, e.hitScalePop - dt * 7.5);
      }

      // Elemental Burn & Corrode DoTs
      if (e.burnTimer > 0) {
        e.burnTimer -= dt;
        if (Math.random() < dt * 3.8) {
          const res = this.damageEnemy(e, Math.max(4, e.burnDps * 0.25), 'incendiary', false, 1, false, true, undefined, false, false, {
            suppressReaction: true,
            killSource: 'dot',
          });
          if (res.killed || e.dead) continue;
        }
      }
      if (e.corrodeTimer > 0) {
        e.corrodeTimer -= dt;
        if (Math.random() < dt * 3.8) {
          const res = this.damageEnemy(e, Math.max(4, e.corrodeDps * 0.25), 'corrosive', false, 1, false, true, undefined, false, false, {
            suppressReaction: true,
            killSource: 'dot',
          });
          if (res.killed || e.dead) continue;
        }
      }

      // V7 Aegis Elite periodic shield regeneration (every 4.5s, +22% maxShield)
      if (e.eliteAffix === 'aegis') {
        e.eliteRegenTimer = (e.eliteRegenTimer ?? 4.5) - dt;
        if (e.eliteRegenTimer <= 0) {
          e.eliteRegenTimer = 4.5;
          if (e.maxShield > 0 && e.shield < e.maxShield) {
            e.shield = Math.min(e.maxShield, e.shield + Math.round(e.maxShield * 0.22));
            this.spawnRing(e.x, e.y + 0.9, e.z, [0.0, 0.82, 1.0], e.bodyRadius + 1.5);
            this.pushText(e.x, e.y + e.headOffsetY + 0.65, e.z, '+护盾再生', '#00D2FF', 14, false, false, undefined, 'status');
          }
        }
      }

      const cryoSlow = e.cryoTimer > 0 ? 0.54 : 1.0;
      const chronoSlow = e.chronoSlowTimer > 0 ? 0.25 : 1.0;
      const curTotalHp = e.shield + e.armor + e.flesh;
      const maxTotalHp = Math.max(1, e.maxShield + e.maxArmor + e.maxFlesh);
      const berserkEnrage = e.eliteAffix === 'berserk' && curTotalHp < maxTotalHp * 0.5;
      const berserkFireRate = e.eliteAffix === 'berserk' ? 1.32 : 1.0;
      const vampOwnerId = e.eliteAffix === 'vampiric' ? e.id : undefined;
      if (berserkEnrage && Math.random() < dt * 10) {
        this.spawnBurst(e.x, e.y + e.bodyHeight * 0.6, e.z, [1.0, 0.3, 0.2], 2);
      }
      const speedMult = cryoSlow * chronoSlow * (berserkEnrage ? 1.22 : 1.0);
      const toPlayerX = this.playerX - e.x;
      const toPlayerZ = this.playerZ - e.z;
      const horizDist = Math.hypot(toPlayerX, toPlayerZ) || 1;
      const fullDist = Math.hypot(toPlayerX, this.playerY + 0.9 - (e.y + e.headOffsetY), toPlayerZ);

      // Loot Goblin Flee AI & Escape Countdown (V11: Island-safe cliff guard & proximity activation on Sky Islands!)
      if (e.kind === 'goblin') {
        const gArena = this.getArena();
        const isOpenVoid = gArena.hasGroundPlane === false;
        const voidFloor = gArena.voidFloorY ?? -12;
        const engaged = !isOpenVoid || horizDist < 34 || e.shield < e.maxShield || e.flesh < e.maxFlesh;
        if (engaged && (e.blindTimer ?? 0) <= 0) {
          e.escapeTimer = Math.max(0, (e.escapeTimer ?? 22) - dt);
        }
        if (engaged && Math.random() < dt * 0.24) {
          this.sound.playGoblinLaugh();
        }
        if (e.escapeTimer !== undefined && e.escapeTimer <= 0) {
          e.dead = true;
          const gIdx = this.enemies.indexOf(e);
          if (gIdx >= 0) this.enemies.splice(gIdx, 1);
          this.spawnRing(e.x, e.y + 0.8, e.z, [1.0, 0.78, 0.1], 4.5);
          this.pushText(e.x, e.y + 1.8, e.z, '寻宝狂徒逃走了!', '#FFB900', 20, true, false, undefined, 'callout');
          this.showBanner('💨 黄金寻宝狂徒带着宝藏逃离了战场!', '#FFB900', 2.2);
          continue;
        }

        const awayX = (e.x - this.playerX) / horizDist;
        const awayZ = (e.z - this.playerZ) / horizDist;
        const sign = e.id % 2 === 0 ? 1 : -1;
        const tanX = -awayZ * sign;
        const tanZ = awayX * sign;
        let fleeX: number;
        let fleeZ: number;
        if (isOpenVoid && !engaged) {
          // Idle patrol smoothly on home island until player approaches or engages!
          const patrolAng = this.elapsed * 0.9 + e.bobPhase;
          fleeX = Math.cos(patrolAng);
          fleeZ = Math.sin(patrolAng);
        } else {
          const nearEdge = !isOpenVoid && (Math.abs(e.x) > 24 || Math.abs(e.z) > 24);
          const centerX = -e.x / Math.max(1, Math.hypot(e.x, e.z));
          const centerZ = -e.z / Math.max(1, Math.hypot(e.x, e.z));
          fleeX = awayX * 0.65 + tanX * 0.55 + (nearEdge ? centerX * 0.75 : 0);
          fleeZ = awayZ * 0.65 + tanZ * 0.55 + (nearEdge ? centerZ * 0.75 : 0);
        }
        const fLen = Math.hypot(fleeX, fleeZ) || 1;
        fleeX /= fLen;
        fleeZ /= fLen;

        const goblinBlindMult = (e.blindTimer ?? 0) > 0 ? 0.35 : 1.0;
        const moveSpd = (isOpenVoid && !engaged ? e.speed * 0.38 : e.speed) * speedMult * goblinBlindMult;
        if (isOpenVoid) {
          // Probe candidate directions with lookahead so Goblin NEVER walks off floating island into the abyss!
          const minSafeY = Math.max(voidFloor + 2.0, e.y - 1.5);
          const angleOffsets = [0, 0.95, -0.95, 1.9, -1.9, Math.PI];
          let chosenX = e.x;
          let chosenZ = e.z;
          let chosenY = e.y;
          let chosenVx = 0;
          let chosenVz = 0;
          for (const angOff of angleOffsets) {
            const ca = Math.cos(angOff);
            const sa = Math.sin(angOff);
            const dx = fleeX * ca - fleeZ * sa;
            const dz = fleeX * sa + fleeZ * ca;
            const res = resolveHorizontalCollision(
              e.x + dx * moveSpd * dt,
              e.y,
              e.z + dz * moveSpd * dt,
              e.bodyRadius,
              e.bodyHeight,
              this.crates
            );
            const stepSup = sampleSupportHeight(res.x, res.z, e.y + 0.5, e.bodyRadius);
            const aheadSup = sampleSupportHeight(res.x + dx * 1.15, res.z + dz * 1.15, e.y + 0.5, e.bodyRadius);
            if (stepSup >= minSafeY && aheadSup >= minSafeY) {
              chosenX = res.x;
              chosenZ = res.z;
              chosenY = stepSup;
              chosenVx = dx * moveSpd;
              chosenVz = dz * moveSpd;
              break;
            }
          }
          e.vx = chosenVx;
          e.vz = chosenVz;
          if (Math.hypot(chosenVx, chosenVz) > 0.2) {
            const targetYaw = Math.atan2(e.vx, e.vz);
            let dYaw = targetYaw - e.yaw;
            while (dYaw > Math.PI) dYaw -= Math.PI * 2;
            while (dYaw < -Math.PI) dYaw += Math.PI * 2;
            e.yaw += clamp(dYaw, -6 * dt, 6 * dt);
          }
          e.x = chosenX;
          e.z = chosenZ;
          e.y = lerp(e.y, chosenY, Math.min(1, dt * 16));
          continue;
        }

        e.vx = fleeX * moveSpd;
        e.vz = fleeZ * moveSpd;
        const targetYaw = Math.atan2(e.vx, e.vz);
        let dYaw = targetYaw - e.yaw;
        while (dYaw > Math.PI) dYaw -= Math.PI * 2;
        while (dYaw < -Math.PI) dYaw += Math.PI * 2;
        e.yaw += clamp(dYaw, -6 * dt, 6 * dt);

        const resolved = resolveHorizontalCollision(
          e.x + e.vx * dt,
          e.y,
          e.z + e.vz * dt,
          e.bodyRadius,
          e.bodyHeight,
          this.crates
        );
        e.x = resolved.x;
        e.z = resolved.z;
        e.y = lerp(e.y, sampleSupportHeight(e.x, e.z, e.y, e.bodyRadius), Math.min(1, dt * 16));
        continue;
      }

      // Finite angular turn speed (locked during boss/archon telegraph/stunned & slowed by cryo/chrono)
      if (!((e.kind === 'boss' || e.kind === 'archon') && (e.state === 'telegraph' || e.state === 'stunned'))) {
        const targetYaw = Math.atan2(toPlayerX, toPlayerZ);
        let deltaYaw = targetYaw - e.yaw;
        while (deltaYaw > Math.PI) deltaYaw -= Math.PI * 2;
        while (deltaYaw < -Math.PI) deltaYaw += Math.PI * 2;
        const baseTurnRate =
          e.kind === 'boss'
            ? 2.1
            : e.kind === 'loader'
              ? 2.4
              : e.kind === 'trooper'
                ? 3.6
                : e.kind === 'raider'
                  ? 4.2
                  : 5.0;
        const blindTurnMult = (e.blindTimer ?? 0) > 0 ? 0.18 : 1.0;
        const maxTurn = baseTurnRate * (e.cryoTimer > 0 ? 0.55 : 1.0) * chronoSlow * blindTurnMult * dt;
        e.yaw += clamp(deltaYaw, -maxTurn, maxTurn);
      }

      // Aerial Kamikaze Drone AI
      if (e.kind === 'drone') {
        const b = this.getBounds();
        const arena = this.getArena();
        if ((e.blindTimer ?? 0) > 0) {
          const swayAng = this.elapsed * 2.6 + e.bobPhase * 3.1 + e.id * 0.9;
          const wanderSpd = e.speed * 0.28 * speedMult;
          const targetY = Math.max(sampleDropFloorHeight(e.x, e.z) + 1.8, this.playerY + e.hoverAlt);
          e.vx = Math.cos(swayAng) * wanderSpd;
          e.vz = Math.sin(swayAng) * wanderSpd;
          e.vy = clamp((targetY - e.y) * 2.2, -3, 3);
          e.yaw += Math.sin(swayAng * 1.4) * 1.1 * dt;
          e.x = clamp(e.x + e.vx * dt, b.minX + 1.2, b.maxX - 1.2);
          e.z = clamp(e.z + e.vz * dt, b.minZ + 1.2, b.maxZ - 1.2);
          const maxDroneY = Math.max(7.5, arena.deckY + 7.0);
          const minDroneY = arena.hasGroundPlane === false ? Math.max(-4, (arena.voidFloorY ?? -12) + 4) : 0.7;
          e.y = clamp(e.y + e.vy * dt, minDroneY, maxDroneY);
          continue;
        }
        const diveMode = horizDist < 7.5;
        const targetY = diveMode
          ? this.playerY + 1.0
          : Math.max(sampleDropFloorHeight(e.x, e.z) + 1.8, this.playerY + e.hoverAlt);
        e.vx = (toPlayerX / horizDist) * e.speed * speedMult;
        e.vz = (toPlayerZ / horizDist) * e.speed * speedMult;
        e.vy = clamp((targetY - e.y) * 3.2, -5, 5);
        e.x = clamp(e.x + e.vx * dt, b.minX + 1.2, b.maxX - 1.2);
        e.z = clamp(e.z + e.vz * dt, b.minZ + 1.2, b.maxZ - 1.2);
        const maxDroneY = Math.max(7.5, arena.deckY + 7.0);
        const minDroneY = arena.hasGroundPlane === false ? Math.max(-4, (arena.voidFloorY ?? -12) + 4) : 0.7;
        e.y = clamp(e.y + e.vy * dt, minDroneY, maxDroneY);

        if (fullDist < e.bodyRadius + PLAYER_RADIUS + 0.85) {
          this.detonateKamikazeDrone(e);
        }
        continue;
      }

      // Aerial Crimson Archon Stage 2 Boss AI
      if (e.kind === 'archon') {
        this.updateArchonAi(e, dt, speedMult);
        continue;
      }

      // V13 Destructible Modular Matrix Tesseract Boss AI
      if (e.kind === 'tesseract') {
        this.updateTesseractAi(e, dt, speedMult);
        continue;
      }

      // V14 Original Final Boss: Zero Reaper (Blink-Dash Ambush, 3-Way Parryable Crescent Waves, Void Singularity Pull & Phase 2 Phantom Clones!)
      if (e.kind === 'reaper') {
        this.updateReaperAi(e, dt, speedMult);
        continue;
      }

      // Ramp-aware navigation target (supports both Plaza west/east ramps and Citadel 4-way inner ramps)
      let navX = this.playerX;
      let navZ = this.playerZ;
      const rampEntries = this.getArena().rampEntries;
      if (this.playerY > 1.3 && e.y < 1.2 && rampEntries.length > 0) {
        if (this.arenaId === 'plaza' && Math.abs(this.playerX) > 15.2) {
          const side: 'w' | 'e' = this.playerX < 0 ? 'w' : 'e';
          let bestEntry = rampEntries[0];
          let bestD = Infinity;
          for (const entry of rampEntries) {
            if (entry.side !== side) continue;
            const d = Math.hypot(entry.x - e.x, entry.z - e.z);
            if (d < bestD) {
              bestD = d;
              bestEntry = entry;
            }
          }
          if (bestD > 2.2) {
            navX = bestEntry.x;
            navZ = bestEntry.z;
          }
        } else if (this.arenaId === 'citadel' && (Math.abs(this.playerX) > 16.5 || Math.abs(this.playerZ) > 16.5)) {
          let bestEntry = rampEntries[0];
          let bestD = Infinity;
          for (const entry of rampEntries) {
            const d = Math.hypot(entry.x - e.x, entry.z - e.z);
            if (d < bestD) {
              bestD = d;
              bestEntry = entry;
            }
          }
          if (bestD > 2.2) {
            navX = bestEntry.x;
            navZ = bestEntry.z;
          }
        }
      }

      const ndx = navX - e.x;
      const ndz = navZ - e.z;
      const navDist = Math.hypot(ndx, ndz) || 1;
      const preferredDist =
        e.kind === 'raider'
          ? 3.2
          : e.kind === 'stalker'
            ? 22.0
            : e.kind === 'weaver'
              ? 15.5
              : e.kind === 'trooper'
                ? 13.5
                : e.kind === 'loader'
                  ? 15.5
                  : 13.0;

      if (e.kind === 'boss') {
        this.updateBossAi(e, dt, ndx, ndz, navDist, horizDist, speedMult);
      } else if ((e.blindTimer ?? 0) > 0) {
        // V13.4 Blinded ground enemy: cancel sniper lock & weaver tethers, wander slowly, hold fire,
        // and fall through to the shared cliff-guard + collision + void-kill tail below!
        if (e.state === 'telegraph') {
          e.state = 'chase';
          e.telegraphTimer = 0;
        }
        e.sniperAimPos = undefined;
        e.buffLinkTargetIds = undefined;
        const swayAng = this.elapsed * 2.6 + e.bobPhase * 3.1 + e.id * 0.9;
        const wanderSpd = e.speed * 0.28 * speedMult;
        e.vx = Math.cos(swayAng) * wanderSpd;
        e.vz = Math.sin(swayAng) * wanderSpd;
        e.yaw += Math.sin(swayAng * 1.4) * 1.1 * dt;
      } else if (e.kind === 'stalker') {
        // Red-Laser Sniper Phantom AI
        const origin: Vec3 = [e.x, e.y + ENEMY_SPECS.stalker.eyeHeight, e.z];
        const target: Vec3 = [this.playerX, this.playerY + 1.25, this.playerZ];
        if (e.state === 'telegraph') {
          e.vx = 0;
          e.vz = 0;
          e.telegraphTimer -= dt;
          if (e.telegraphTimer > 0.24) {
            e.sniperAimPos = [target[0], target[1], target[2]];
          }
          if (e.telegraphTimer <= 0) {
            const aimTarget = e.sniperAimPos ?? target;
            this.spawnEnemyShot(
              origin,
              aimTarget,
              62,
              (42 + this.wave * 3.6) * mayhem.enemyDmgMult,
              [1.0, 0.14, 0.24],
              0,
              0,
              vampOwnerId
            );
            this.tracers.push({
              x0: origin[0],
              y0: origin[1],
              z0: origin[2],
              x1: aimTarget[0],
              y1: aimTarget[1],
              z1: aimTarget[2],
              rgb: [1.0, 0.14, 0.24],
              life: 0.16,
              maxLife: 0.16,
            });
            e.state = 'chase';
            e.sniperAimPos = undefined;
            e.fireCooldown = 1.88;
          }
        } else {
          if (horizDist > preferredDist || navX !== this.playerX) {
            e.vx = (ndx / navDist) * e.speed * speedMult;
            e.vz = (ndz / navDist) * e.speed * speedMult;
          } else if (horizDist < 14.0) {
            e.vx = -(toPlayerX / horizDist) * e.speed * 0.78 * speedMult;
            e.vz = -(toPlayerZ / horizDist) * e.speed * 0.78 * speedMult;
          } else {
            const sign = Math.sin(this.elapsed * 1.45 + e.bobPhase * 2.1) >= 0 ? 1 : -1;
            e.vx = (-toPlayerZ / horizDist) * e.speed * 0.65 * sign * speedMult;
            e.vz = (toPlayerX / horizDist) * e.speed * 0.65 * sign * speedMult;
          }
          e.fireCooldown -= dt * berserkFireRate;
          if (e.fireCooldown <= 0 && hasLineOfSight(origin, target)) {
            e.state = 'telegraph';
            e.telegraphTimer = 1.12;
            e.sniperAimPos = [target[0], target[1], target[2]];
            this.sound.playSniperCharge();
          }
        }
      } else if (e.kind === 'weaver') {
        // Void Rift Warlock AI: phase blink + ally shield/armor buff links
        e.blinkCooldown = (e.blinkCooldown ?? 4.2) - dt;
        if (e.blinkCooldown <= 0) {
          const wArena = this.getArena();
          const isOpenVoid = wArena.hasGroundPlane === false;
          const voidFloor = wArena.voidFloorY ?? -12;
          const firstSign = this.rng() < 0.5 ? 1 : -1;
          const blinkAttempts: Array<[number, number]> = [
            [firstSign, 6.5],
            [-firstSign, 6.5],
            [firstSign, 3.6],
            [-firstSign, 3.6],
          ];
          let landed: { x: number; y: number; z: number } | null = null;
          for (const [sign, dist] of blinkAttempts) {
            const latX = (-toPlayerZ / horizDist) * sign;
            const latZ = (toPlayerX / horizDist) * sign;
            const blinked = resolveHorizontalCollision(
              e.x + latX * dist,
              e.y,
              e.z + latZ * dist,
              e.bodyRadius,
              e.bodyHeight,
              this.crates
            );
            const supY = sampleSupportHeight(blinked.x, blinked.z, e.y + 0.6, e.bodyRadius);
            if (!isOpenVoid || supY > voidFloor + 1.8) {
              landed = { x: blinked.x, y: supY, z: blinked.z };
              break;
            }
          }
          if (landed) {
            this.spawnRing(e.x, e.y + 0.6, e.z, [0.72, 0.36, 1.0], 2.6);
            e.x = landed.x;
            e.z = landed.z;
            e.y = landed.y;
            this.spawnRing(e.x, e.y + 0.6, e.z, [0.72, 0.36, 1.0], 2.6);
            this.sound.playWeaverBlink();
            e.blinkCooldown = 4.2;
          } else {
            e.blinkCooldown = 2.1;
          }
        }

        // Maintain up to 2 ally buff links within 11m
        const linkCands = this.enemies
          .filter(
            (other) =>
              !other.dead &&
              other.id !== e.id &&
              other.kind !== 'weaver' &&
              other.kind !== 'goblin' &&
              Math.hypot(other.x - e.x, other.z - e.z) <= 11.0
          )
          .sort((a, b) => Math.hypot(a.x - e.x, a.z - e.z) - Math.hypot(b.x - e.x, b.z - e.z))
          .slice(0, 2);
        e.buffLinkTargetIds = linkCands.map((a) => a.id);

        e.aiTimer -= dt;
        if (e.aiTimer <= 0 && linkCands.length > 0) {
          for (const ally of linkCands) {
            if (ally.maxShield > 0) {
              ally.shield = Math.min(ally.maxShield, ally.shield + Math.round(ally.maxShield * 0.35));
            } else if (ally.maxArmor > 0) {
              ally.armor = Math.min(ally.maxArmor, ally.armor + Math.round(ally.maxArmor * 0.35));
            } else {
              ally.flesh = Math.min(ally.maxFlesh, ally.flesh + Math.round(ally.maxFlesh * 0.18));
            }
            this.spawnBurst(ally.x, ally.y + ally.bodyHeight * 0.7, ally.z, [0.72, 0.36, 1.0], 8);
            this.pushText(ally.x, ally.y + ally.headOffsetY + 0.6, ally.z, '+虚空充能', '#B66CFF', 14, false, false, undefined, 'status');
          }
          e.aiTimer = 2.6;
        }

        if (horizDist > preferredDist || navX !== this.playerX) {
          e.vx = (ndx / navDist) * e.speed * speedMult;
          e.vz = (ndz / navDist) * e.speed * speedMult;
        } else if (horizDist < 9.5) {
          e.vx = -(toPlayerX / horizDist) * e.speed * 0.68 * speedMult;
          e.vz = -(toPlayerZ / horizDist) * e.speed * 0.68 * speedMult;
        } else {
          const sign = Math.sin(this.elapsed * 1.45 + e.bobPhase * 2.1) >= 0 ? 1 : -1;
          e.vx = (-toPlayerZ / horizDist) * e.speed * 0.56 * sign * speedMult;
          e.vz = (toPlayerX / horizDist) * e.speed * 0.56 * sign * speedMult;
        }

        e.fireCooldown -= dt * berserkFireRate;
        if (e.fireCooldown <= 0) {
          const origin: Vec3 = [e.x, e.y + ENEMY_SPECS.weaver.eyeHeight, e.z];
          const target: Vec3 = [this.playerX, this.playerY + 1.25, this.playerZ];
          if (hasLineOfSight(origin, target)) {
            this.spawnEnemyShot(
              origin,
              target,
              31,
              (21 + this.wave * 2.9) * mayhem.enemyDmgMult,
              [0.72, 0.36, 1.0],
              -0.04,
              0.56,
              vampOwnerId
            );
            this.spawnEnemyShot(
              origin,
              target,
              31,
              (21 + this.wave * 2.9) * mayhem.enemyDmgMult,
              [0.72, 0.36, 1.0],
              0.04,
              0.56,
              vampOwnerId
            );
            e.fireCooldown = 1.2;
          } else {
            e.fireCooldown = 0.4;
          }
        }
      } else {
        if (horizDist > preferredDist || navX !== this.playerX) {
          e.vx = (ndx / navDist) * e.speed * speedMult;
          e.vz = (ndz / navDist) * e.speed * speedMult;
        } else if (horizDist < preferredDist * 0.58 && e.kind !== 'raider') {
          e.vx = -(toPlayerX / horizDist) * e.speed * 0.64 * speedMult;
          e.vz = -(toPlayerZ / horizDist) * e.speed * 0.64 * speedMult;
        } else {
          const sign = Math.sin(this.elapsed * 1.45 + e.bobPhase * 2.1) >= 0 ? 1 : -1;
          e.vx = (-toPlayerZ / horizDist) * e.speed * 0.56 * sign * speedMult;
          e.vz = (toPlayerX / horizDist) * e.speed * 0.56 * sign * speedMult;
        }

        if (e.kind === 'raider' && fullDist < e.bodyRadius + PLAYER_RADIUS + 0.85) {
          const hitP = this.damagePlayer((24 + this.wave * 3.2) * mayhem.enemyDmgMult, e.x, e.z);
          if (hitP && vampOwnerId !== undefined) {
            this.triggerVampiricHeal(vampOwnerId);
          }
        }

        e.fireCooldown -= dt * berserkFireRate;
        const canFire = e.kind !== 'raider' || horizDist < 24;
        if (canFire && e.fireCooldown <= 0) {
          const origin: Vec3 = [e.x, e.y + ENEMY_SPECS[e.kind].eyeHeight, e.z];
          const target: Vec3 = [this.playerX, this.playerY + 1.25, this.playerZ];
          if (hasLineOfSight(origin, target)) {
            if (e.kind === 'loader') {
              for (const sp of [-0.075, 0, 0.075]) {
                this.spawnEnemyShot(origin, target, 28, (28 + this.wave * 3.6) * mayhem.enemyDmgMult, [1.0, 0.78, 0.1], sp, 0.56, vampOwnerId);
              }
              e.fireCooldown = 1.42;
            } else if (e.kind === 'trooper') {
              this.spawnEnemyShot(origin, target, 32, (20 + this.wave * 2.8) * mayhem.enemyDmgMult, [0.0, 0.84, 1.0], -0.022, 0.56, vampOwnerId);
              this.spawnEnemyShot(origin, target, 32, (20 + this.wave * 2.8) * mayhem.enemyDmgMult, [0.0, 0.84, 1.0], 0.022, 0.56, vampOwnerId);
              e.fireCooldown = 1.02;
            } else {
              this.spawnEnemyShot(origin, target, 29, (16 + this.wave * 2.4) * mayhem.enemyDmgMult, [1.0, 0.36, 0.24], 0.025, 0.56, vampOwnerId);
              e.fireCooldown = 1.2;
            }
          } else {
            e.fireCooldown = 0.38;
          }
        }
      }

      const arenaNow = this.getArena();
      const candX = e.x + e.vx * dt;
      const candZ = e.z + e.vz * dt;
      let moveX = candX;
      let moveZ = candZ;
      if (arenaNow.hasGroundPlane === false) {
        const vFloor = arenaNow.voidFloorY ?? -12;
        if (e.y > vFloor + 3.0) {
          const aheadSup = sampleSupportHeight(candX, candZ, e.y, e.bodyRadius);
          if (aheadSup <= vFloor + 1.0) {
            moveX = e.x;
            moveZ = e.z;
          }
        }
      }
      const resolved = resolveHorizontalCollision(
        moveX,
        e.y,
        moveZ,
        e.bodyRadius,
        e.bodyHeight,
        this.crates
      );
      e.x = resolved.x;
      e.z = resolved.z;

      const supY = sampleSupportHeight(e.x, e.z, e.y, e.bodyRadius);
      e.y = lerp(e.y, supY, Math.min(1, dt * 16));

      // V10 Void Knock-Off Instant Kill (Sky Islands / Train Heist / Speedrun)
      if (arenaNow.hasGroundPlane === false) {
        const vFloor = arenaNow.voidFloorY ?? -12;
        const trainFall = isTrainArenaId(this.arenaId) && Math.abs(e.x) > 5.8 && e.y <= vFloor + 2.0;
        const abyssFall = e.y <= vFloor + 1.5;
        if (trainFall || abyssFall) {
          e.shield = 0;
          e.armor = 0;
          e.flesh = 0;
          if (trainFall) {
            this.pushText(e.x, Math.max(0.5, e.y + 3.0), e.z, '🚂 甩落铁轨!', '#FFB900', 22, true, false, undefined, 'callout');
            this.addStylePoints('void-kill', '甩落铁轨!', 28, '#FFB900');
          } else {
            this.pushText(e.x, Math.max(0.5, e.y + 3.5), e.z, '☁ 坠落深渊!', '#00E5FF', 22, true, false, undefined, 'callout');
            this.addStylePoints('void-kill', '坠落深渊!', 28, '#00E5FF');
          }
          this.handleEnemyKilled(e, { killSource: 'skill' });
          continue;
        }
      }
    }

    // Soft enemy-enemy separation
    const sepBounds = this.getBounds();
    for (let i = 0; i < this.enemies.length; i++) {
      const a = this.enemies[i];
      if (a.dead || ENEMY_SPECS[a.kind].isAerial) continue;
      for (let j = i + 1; j < this.enemies.length; j++) {
        const b = this.enemies[j];
        if (b.dead || ENEMY_SPECS[b.kind].isAerial) continue;
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const minD = a.bodyRadius + b.bodyRadius + 0.2;
        const dSq = dx * dx + dz * dz;
        if (dSq > 0.001 && dSq < minD * minD) {
          const d = Math.sqrt(dSq);
          const push = (minD - d) * 0.25;
          const nx = dx / d;
          const nz = dz / d;
          a.x = clamp(a.x - nx * push, sepBounds.minX + a.bodyRadius, sepBounds.maxX - a.bodyRadius);
          a.z = clamp(a.z - nz * push, sepBounds.minZ + a.bodyRadius, sepBounds.maxZ - a.bodyRadius);
          b.x = clamp(b.x + nx * push, sepBounds.minX + b.bodyRadius, sepBounds.maxX - b.bodyRadius);
          b.z = clamp(b.z + nz * push, sepBounds.minZ + b.bodyRadius, sepBounds.maxZ - b.bodyRadius);
        }
      }
    }
  }

  private updateBossAi(
    e: EnemyEntity,
    dt: number,
    ndx: number,
    ndz: number,
    navDist: number,
    horizDist: number,
    speedMult: number
  ): void {
    const mayhem = this.getMayhemDef();

    // Boss Stunned state after shattering both shield crystals
    if (e.state === 'stunned') {
      e.vx = 0;
      e.vz = 0;
      e.stunTimer = Math.max(0, (e.stunTimer ?? 0) - dt);
      if (e.stunTimer <= 0) {
        e.state = 'chase';
      }
      return;
    }

    // V13.4 Tactical Strobe blind briefly interrupts non-invulnerable Boss telegraphs & attacks (dt-independent crawl)
    if ((e.blindTimer ?? 0) > 0) {
      if (e.state === 'telegraph') {
        e.state = 'chase';
        e.telegraphTimer = 0;
      }
      const crawlSpd = e.speed * 0.22 * speedMult;
      e.vx = (ndx / navDist) * crawlSpd;
      e.vz = (ndz / navDist) * crawlSpd;
      return;
    }

    e.aiTimer -= dt;
    const origin: Vec3 = [e.x, e.y + ENEMY_SPECS.boss.eyeHeight, e.z];
    const target: Vec3 = [this.playerX, this.playerY + 1.25, this.playerZ];

    // Boss Phase 2 Sweeping Laser Trigger
    if (e.phase2Triggered && (!this.bossLaser || !this.bossLaser.active)) {
      e.laserCooldown = (e.laserCooldown ?? 4.5) - dt;
      if (e.laserCooldown <= 0) {
        const heightY = this.rng() < 0.5 ? 1.05 : 1.55;
        const startYaw = Math.atan2(this.playerX - e.x, this.playerZ - e.z) - 0.85;
        this.bossLaser = {
          active: true,
          telegraph: true,
          originX: e.x,
          originY: e.y + heightY,
          originZ: e.z,
          yaw: startYaw,
          length: 36,
          heightY,
          life: 1.1,
          maxLife: 1.1,
        };
        this.showBanner(
          heightY < 1.3 ? '⚠ 低空横扫激光！快跳跃或踩跳板跃过！' : '⚠ 高空横扫激光！快蹲伏或滑铲钻过！',
          '#FF4D4D',
          2.2
        );
        e.laserCooldown = 5.8;
      }
    }

    if (e.state === 'telegraph') {
      e.vx = 0;
      e.vz = 0;
      e.telegraphTimer -= dt;
      if (e.telegraphTimer <= 0) {
        e.state = 'barrage';
        this.spawnRing(e.x, e.y + 0.5, e.z, [1.0, 0.725, 0.0], 11.5);
        this.sound.playNova();
        for (let i = 0; i < 12; i++) {
          const a = e.yaw + (i / 12) * Math.PI * 2;
          const dirTarget: Vec3 = [
            origin[0] + Math.sin(a) * 16,
            Math.max(1.2, this.playerY + 1.2),
            origin[2] + Math.cos(a) * 16,
          ];
          this.spawnEnemyShot(origin, dirTarget, 25, (28 + this.wave * 3.1) * mayhem.enemyDmgMult, [1.0, 0.76, 0.08], 0, 0);
        }
        e.aiTimer = 2.8;
        e.state = 'chase';
      }
      return;
    }

    if (horizDist > 12) {
      e.vx = (ndx / navDist) * e.speed * speedMult;
      e.vz = (ndz / navDist) * e.speed * speedMult;
    } else {
      e.vx = (-ndz / navDist) * e.speed * 0.48 * speedMult;
      e.vz = (ndx / navDist) * e.speed * 0.48 * speedMult;
    }

    e.fireCooldown -= dt;
    if (e.fireCooldown <= 0 && hasLineOfSight(origin, target)) {
      for (const spread of [-0.14, -0.07, 0, 0.07, 0.14]) {
        this.spawnEnemyShot(origin, target, 31, (25 + this.wave * 3.1) * mayhem.enemyDmgMult, [0.0, 0.84, 1.0], spread, 0.56);
      }
      e.fireCooldown = 1.1;
    }

    if (e.aiTimer <= 0) {
      e.state = 'telegraph';
      e.telegraphTimer = 0.75;
      this.pushText(e.x, e.y + 4.3, e.z, '⚠ 时空震荡弹幕!', '#FFB900', 22, true, false);
    }
  }

  private spawnEnemyShot(
    origin: Vec3,
    target: Vec3,
    speed: number,
    damage: number,
    rgb: Vec3,
    yawOffset: number,
    leadFactor = 0.56,
    ownerEnemyId?: number
  ): void {
    const rawDx = target[0] - origin[0];
    const rawDy = target[1] - origin[1];
    const rawDz = target[2] - origin[2];
    const rawDist = Math.hypot(rawDx, rawDy, rawDz) || 1;
    const leadTime = leadFactor > 0 ? clamp((rawDist / Math.max(1, speed)) * leadFactor, 0, 0.55) : 0;
    const predX = target[0] + this.playerVx * leadTime;
    const predY = target[1];
    const predZ = target[2] + this.playerVz * leadTime;

    const dx = predX - origin[0];
    const dy = predY - origin[1];
    const dz = predZ - origin[2];
    const len = Math.hypot(dx, dy, dz) || 1;
    let vx = dx / len;
    let vy = dy / len;
    let vz = dz / len;
    if (yawOffset !== 0) {
      const c = Math.cos(yawOffset);
      const s = Math.sin(yawOffset);
      const nx = vx * c + vz * s;
      const nz = -vx * s + vz * c;
      vx = nx;
      vz = nz;
    }
    // V12.2.2 Hunter Jiahao Dragon-Step (BV1mKbk6gENe 00:46): high real enemy aim scatter since opponents see full prone-stand cycles!
    if (this.hunterId === 'jiahao' && this.dragonStepStreak > 0) {
      const scatterScale = 0.095 + this.dragonStepStreak * 0.024;
      const dYaw = (Math.random() - 0.5) * 2 * scatterScale;
      const dPitch = (Math.random() - 0.5) * 2 * scatterScale;
      const c = Math.cos(dYaw);
      const s = Math.sin(dYaw);
      const rx = vx * c + vz * s;
      const rz = -vx * s + vz * c;
      vx = rx;
      vz = rz;
      vy = clamp(vy + dPitch, -0.95, 0.95);
      const nLen = Math.hypot(vx, vy, vz) || 1;
      vx /= nLen;
      vy /= nLen;
      vz /= nLen;
    }
    const projId = this.nextEntityId++;
    if (ownerEnemyId !== undefined) {
      this.vampiricProjectileOwner.set(projId, ownerEnemyId);
    }
    this.enemyProjectiles.push({
      id: projId,
      x: origin[0],
      y: origin[1],
      z: origin[2],
      vx: vx * speed,
      vy: vy * speed,
      vz: vz * speed,
      radius: 0.28,
      damage,
      rgb,
      life: 4.5,
      maxLife: 4.5,
    });
  }

  private updateEnemyProjectiles(dt: number): void {
    for (let i = this.enemyProjectiles.length - 1; i >= 0; i--) {
      const pr = this.enemyProjectiles[i];
      pr.life -= dt;
      if (pr.life <= 0) {
        this.vampiricProjectileOwner.delete(pr.id);
        this.enemyProjectiles.splice(i, 1);
        continue;
      }

      const prevPos: Vec3 = [pr.x, pr.y, pr.z];
      const stepX = pr.vx * dt;
      const stepY = pr.vy * dt;
      const stepZ = pr.vz * dt;
      const stepDist = Math.hypot(stepX, stepY, stepZ);

      if (stepDist > 1e-4) {
        const dir: Vec3 = [stepX / stepDist, stepY / stepDist, stepZ / stepDist];

        // TITAN Kairos Aegis hexagonal barrier blocks enemy fire!
        if (this.activeBarrier) {
          const hitBarrier = rayIntersectsBarrier(prevPos, dir, this.activeBarrier, stepDist + pr.radius, 0.14);
          if (hitBarrier) {
            this.activeBarrier.flash = 0.85;
            this.spawnBurst(hitBarrier.point[0], hitBarrier.point[1], hitBarrier.point[2], [1.0, 0.82, 0.2], 8);
            this.sound.playBarrierBlock();
            this.vampiricProjectileOwner.delete(pr.id);
            this.enemyProjectiles.splice(i, 1);
            continue;
          }
        }

        const hitWall = raycastWorldGeometry(prevPos, dir, stepDist + pr.radius);
        if (hitWall.hit) {
          this.spawnBurst(hitWall.point[0], hitWall.point[1], hitWall.point[2], pr.rgb, 5);
          this.vampiricProjectileOwner.delete(pr.id);
          this.enemyProjectiles.splice(i, 1);
          continue;
        }
      }

      pr.x += stepX;
      pr.y += stepY;
      pr.z += stepZ;

      const horizD = Math.hypot(pr.x - this.playerX, pr.z - this.playerZ);
      if (
        horizD <= PLAYER_RADIUS + pr.radius &&
        pr.y >= this.playerY &&
        pr.y <= this.playerY + this.getPlayerBodyHeight()
      ) {
        const vampOwnerId = this.vampiricProjectileOwner.get(pr.id);
        this.vampiricProjectileOwner.delete(pr.id);
        this.enemyProjectiles.splice(i, 1);
        const hitP = this.damagePlayer(pr.damage, prevPos[0], prevPos[2]);
        if (hitP && vampOwnerId !== undefined) {
          this.triggerVampiricHeal(vampOwnerId);
        }
        continue;
      }

      const prBounds = this.getBounds();
      const prArena = this.getArena();
      const prMinY = prArena.hasGroundPlane === false ? (prArena.voidFloorY ?? -14) - 6 : -0.2;
      if (
        pr.x < prBounds.minX - 4 ||
        pr.x > prBounds.maxX + 4 ||
        pr.z < prBounds.minZ - 4 ||
        pr.z > prBounds.maxZ + 4 ||
        pr.y < prMinY
      ) {
        this.vampiricProjectileOwner.delete(pr.id);
        this.enemyProjectiles.splice(i, 1);
      }
    }
  }

  private updateThrownWeapons(dt: number): void {
    for (let i = this.thrownWeapons.length - 1; i >= 0; i--) {
      const tw = this.thrownWeapons[i];
      tw.life -= dt;
      tw.spinAngle += dt * 16.5;
      if (tw.life <= 0) {
        this.thrownWeapons.splice(i, 1);
        this.detonateThrownWeapon(tw);
        continue;
      }

      // Gentle homing steering for Tediore cluster child grenades
      if (tw.isClusterChild && this.enemies.length > 0) {
        let bestE: EnemyEntity | null = null;
        let bestD = 16;
        for (const e of this.enemies) {
          if (e.dead) continue;
          const d = Math.hypot(e.x - tw.x, e.z - tw.z);
          if (d < bestD) {
            bestD = d;
            bestE = e;
          }
        }
        if (bestE && bestD > 0.2) {
          const tx = (bestE.x - tw.x) / bestD;
          const tz = (bestE.z - tw.z) / bestD;
          tw.vx = lerp(tw.vx, tx * 11.5, Math.min(1, dt * 5.2));
          tw.vz = lerp(tw.vz, tz * 11.5, Math.min(1, dt * 5.2));
        }
      }

      const prev: Vec3 = [tw.x, tw.y, tw.z];
      tw.vy -= 18.0 * dt;
      const stepX = tw.vx * dt;
      const stepY = tw.vy * dt;
      const stepZ = tw.vz * dt;
      const stepDist = Math.hypot(stepX, stepY, stepZ);

      if (Math.random() < dt * 28) {
        this.spawnBurst(tw.x, tw.y, tw.z, tw.rgb, 1);
      }

      if (!tw.isClusterChild && stepDist > 1e-4) {
        const dir: Vec3 = [stepX / stepDist, stepY / stepDist, stepZ / stepDist];
        const hitWall = raycastWorldGeometry(prev, dir, stepDist + 0.28);
        if (hitWall.hit) {
          tw.x = hitWall.point[0];
          tw.y = hitWall.point[1];
          tw.z = hitWall.point[2];
          this.thrownWeapons.splice(i, 1);
          this.detonateThrownWeapon(tw);
          continue;
        }
      }

      const twBounds = this.getBounds();
      tw.x = clamp(tw.x + stepX, twBounds.minX + 1, twBounds.maxX - 1);
      tw.y += stepY;
      tw.z = clamp(tw.z + stepZ, twBounds.minZ + 1, twBounds.maxZ - 1);

      const hitEnemy = this.enemies.some(
        (e) =>
          !e.dead &&
          Math.hypot(e.x - tw.x, e.y + e.bodyHeight * 0.55 - tw.y, e.z - tw.z) <= e.bodyRadius + 0.72
      );
      const hitCrate = this.crates.some(
        (c) => c.hp > 0 && Math.hypot(c.x - tw.x, c.y + 0.5 - tw.y, c.z - tw.z) <= c.halfSize + 0.55
      );
      const floorY = sampleDropFloorHeight(tw.x, tw.z);

      if (tw.isClusterChild) {
        if (hitEnemy || hitCrate) {
          this.thrownWeapons.splice(i, 1);
          this.detonateThrownWeapon(tw);
        } else if (tw.y <= floorY + 0.14 && tw.vy < 0) {
          tw.y = floorY + 0.14;
          tw.vy = Math.abs(tw.vy) * 0.55 + 2.4;
        }
      } else if (hitEnemy || hitCrate || tw.y <= floorY + 0.12) {
        this.thrownWeapons.splice(i, 1);
        this.detonateThrownWeapon(tw);
      }
    }
  }

  /** V13.1 Advance Hunter Jiahao pure-cosmetic first-person emote beats & release frame */
  private stepJiahaoEmote(dt: number): void {
    if (this.jiahaoEmoteKind === 'none' || this.jiahaoEmoteTimer <= 0) return;

    this.jiahaoEmoteTimer = Math.max(0, this.jiahaoEmoteTimer - dt);
    const p =
      this.jiahaoEmoteDuration > 0
        ? clamp(1 - this.jiahaoEmoteTimer / this.jiahaoEmoteDuration, 0, 1)
        : 1;

    const eye = this.getEyePos();
    const fwd = cameraForward(this.yaw, this.pitch);
    const right = cameraRight(this.yaw);
    const up = cameraUp(this.yaw, this.pitch);

    if (this.jiahaoEmoteKind === 'thumbs-down') {
      // Direct downward thumb punch lock moment (p >= 0.18, zero upward flip!)
      if (p >= 0.18 && (this.jiahaoEmoteSfxMask & 1) === 0) {
        this.jiahaoEmoteSfxMask |= 1;
        this.sound.playJiahaoThumbsDown();
        this.camPunchPitchVel -= 0.24;
        this.emitComicSfx(
          eye[0] + fwd[0] * 2.1 + right[0] * 0.44 + up[0] * 0.06,
          eye[1] + fwd[1] * 2.1 + right[1] * 0.44 + up[1] * 0.06,
          eye[2] + fwd[2] * 2.1 + right[2] * 0.44 + up[2] * 0.06,
          '逊!',
          '#FF4D6D'
        );
      }
    } else if (this.jiahaoEmoteKind === 'iced-tea-shot') {
      const bFwd = cameraForward(this.jiahaoEmoteBodyYaw, 0);
      const bRight = cameraRight(this.jiahaoEmoteBodyYaw);
      // Act 1a: Twist-crack cap open (p >= 0.07) + chilled frost mist near Weilong's right hand
      if (p >= 0.07 && (this.jiahaoEmoteSfxMask & 1) === 0) {
        this.jiahaoEmoteSfxMask |= 1;
        this.sound.playIcedTeaOpen();
        this.spawnBurst(
          this.playerX + bFwd[0] * 0.42 + bRight[0] * 0.18,
          this.playerY + 1.56,
          this.playerZ + bFwd[2] * 0.42 + bRight[2] * 0.18,
          [0.76, 0.96, 1.0],
          6
        );
      }
      // Act 1b: Three-beat rhythmic iced tea chug (p = 0.17, 0.26, 0.35)
      if (p >= 0.17 && (this.jiahaoEmoteSfxMask & 2) === 0) {
        this.jiahaoEmoteSfxMask |= 2;
        this.sound.playIcedTeaGulp(0);
        this.emitComicSfx(
          this.playerX + bRight[0] * 0.45,
          this.playerY + 2.08,
          this.playerZ + bRight[2] * 0.45,
          '咕咚!',
          '#FFD614'
        );
      }
      if (p >= 0.26 && (this.jiahaoEmoteSfxMask & 4) === 0) {
        this.jiahaoEmoteSfxMask |= 4;
        this.sound.playIcedTeaGulp(1);
      }
      if (p >= 0.35 && (this.jiahaoEmoteSfxMask & 8) === 0) {
        this.jiahaoEmoteSfxMask |= 8;
        this.sound.playIcedTeaGulp(2);
      }
      // Act 2: Jump-shot apex release frame (p >= 0.68)
      if (p >= 0.68 && (this.jiahaoEmoteSfxMask & 16) === 0) {
        this.jiahaoEmoteSfxMask |= 16;
        this.jiahaoEmoteBottleReleased = true;
        this.spawnThrownIcedTeaBottle();
        this.sound.playBottleShotRelease();
        this.emitComicSfx(
          this.playerX + bFwd[0] * 0.65 + bRight[0] * 0.35,
          this.playerY + 2.65,
          this.playerZ + bFwd[2] * 0.65 + bRight[2] * 0.35,
          '唰!',
          '#FFE14D'
        );
      }
    }

    if (this.jiahaoEmoteTimer <= 0) {
      this.jiahaoEmoteKind = 'none';
      this.jiahaoEmoteSfxMask = 0;
      this.jiahaoEmoteBottleReleased = false;
      this.unlockedOrbitDragging = false;
      this.unlockedOrbitDragged = false;
      this.emitHud();
    }
  }

  /** V13.1 Spawn a pure-cosmetic 3D bouncing iced black tea PET bottle from Weilong's 3P jump-shot release hand */
  private spawnThrownIcedTeaBottle(): void {
    const bYaw = this.jiahaoEmoteBodyYaw;
    const bPitch = this.jiahaoEmoteBodyPitch;
    const fwd = cameraForward(bYaw, bPitch);
    const flatFwd = cameraForward(bYaw, 0);
    const right = cameraRight(bYaw);

    // Anchor ray from Weilong's elevated upper-chest toward raised right jump-shot shooting hand (jumpY ~ +0.50m)
    const anchor: Vec3 = [this.playerX, this.playerY + 1.66, this.playerZ];
    const offX = flatFwd[0] * 0.38 + right[0] * 0.22;
    const offY = 0.72; // reaches ~playerY + 2.38m right at Weilong's extended jump-shot shooting hand!
    const offZ = flatFwd[2] * 0.38 + right[2] * 0.22;
    const offDist = Math.hypot(offX, offY, offZ);
    let sx = anchor[0] + offX;
    let sy = anchor[1] + offY;
    let sz = anchor[2] + offZ;

    // Guard against wall-flush / low-ceiling spawning inside solid geometry
    if (offDist > 1e-4) {
      const sDir: Vec3 = [offX / offDist, offY / offDist, offZ / offDist];
      const spawnBlock = raycastWorldGeometry(anchor, sDir, offDist + 0.16);
      if (spawnBlock.hit) {
        const safeDist = Math.max(0.06, spawnBlock.dist - 0.16);
        sx = anchor[0] + sDir[0] * safeDist;
        sy = anchor[1] + sDir[1] * safeDist;
        sz = anchor[2] + sDir[2] * safeDist;
      }
    }

    // Crisp basketball high-arc jump-shot trajectory inheriting mild player momentum
    const throwSpeed = 14.5;
    const vx = fwd[0] * throwSpeed + this.playerVx * 0.25;
    const vy = fwd[1] * throwSpeed + 4.9 + Math.max(0, this.playerVy * 0.22);
    const vz = fwd[2] * throwSpeed + this.playerVz * 0.25;

    if (this.thrownIcedTeaBottles.length >= 8) {
      this.thrownIcedTeaBottles.shift();
    }
    this.thrownIcedTeaBottles.push({
      id: this.nextEntityId++,
      x: sx,
      y: sy,
      z: sz,
      vx,
      vy,
      vz,
      yaw: -bYaw, // aligns local -Z with cameraForward(bYaw, 0) for true 360-deg backspin!
      pitch: -0.35,
      roll: 0.06,
      spinPitch: 11.8, // authentic basketball backspin!
      spinRoll: 0.65,
      life: 8.0,
      maxLife: 8.0,
      bounces: 0,
      resting: false,
    });
  }

  /** V13.1 Pure-cosmetic 3D iced tea bottle parabolic flight, separated wall/ceiling/floor bounces & flush cylinder roll */
  private updateThrownIcedTeaBottles(dt: number): void {
    if (this.thrownIcedTeaBottles.length === 0 || dt <= 0) return;

    const gEff = this.getEffectiveGravity();
    const b = this.getBounds();
    const cfg = this.getArena();
    const voidLimit = cfg.hasGroundPlane === false ? (cfg.voidFloorY ?? -14) - 4 : -24;
    const twoPi = Math.PI * 2;
    const wrapAngle = (a: number): number => (((a + Math.PI) % twoPi) + twoPi) % twoPi - Math.PI;

    for (let i = this.thrownIcedTeaBottles.length - 1; i >= 0; i--) {
      const bt = this.thrownIcedTeaBottles[i];
      bt.life -= dt;
      if (bt.life <= 0 || bt.y < voidLimit) {
        this.thrownIcedTeaBottles.splice(i, 1);
        continue;
      }

      if (bt.resting) {
        continue;
      }

      const prevX = bt.x;
      const prevY = bt.y;
      const prevZ = bt.z;

      // 1. Horizontal step with horizontal-only wall/pillar raycast (never traps flat floors!)
      const stepX = bt.vx * dt;
      const stepZ = bt.vz * dt;
      const stepH = Math.hypot(stepX, stepZ);
      if (stepH > 1e-4) {
        const hDir: Vec3 = [stepX / stepH, 0, stepZ / stepH];
        const hitWall = raycastWorldGeometry([prevX, prevY, prevZ], hDir, stepH + 0.12);
        if (hitWall.hit) {
          const wallSpeed = Math.hypot(bt.vx, bt.vz);
          bt.x = hitWall.point[0] - hDir[0] * 0.13;
          bt.z = hitWall.point[2] - hDir[2] * 0.13;
          bt.vx = -bt.vx * 0.48;
          bt.vz = -bt.vz * 0.48;
          bt.bounces += 1;
          bt.spinPitch = -bt.spinPitch * 0.6 + (Math.random() - 0.5) * 4.0;
          bt.spinRoll = (Math.random() - 0.5) * 8.0;
          if (wallSpeed > 1.8) {
            const dPlayer = Math.hypot(bt.x - this.playerX, bt.y - this.playerY, bt.z - this.playerZ);
            this.sound.playBottleBounce(clamp(wallSpeed / 10, 0.2, 1), dPlayer);
          }
        } else {
          bt.x += stepX;
          bt.z += stepZ;
          if (cfg.hasGroundPlane !== false) {
            if (bt.x < b.minX + 0.6 || bt.x > b.maxX - 0.6) {
              bt.x = clamp(bt.x, b.minX + 0.6, b.maxX - 0.6);
              bt.vx = -bt.vx * 0.5;
            }
            if (bt.z < b.minZ + 0.6 || bt.z > b.maxZ - 0.6) {
              bt.z = clamp(bt.z, b.minZ + 0.6, b.maxZ - 0.6);
              bt.vz = -bt.vz * 0.5;
            }
          }
        }
      }

      // 2. Vertical gravity & upward ceiling reflection (strictly downward vy on ceiling hit!)
      bt.vy += gEff * 0.78 * dt;
      const stepY = bt.vy * dt;
      if (stepY > 1e-4) {
        const hitCeil = raycastWorldGeometry([bt.x, prevY, bt.z], [0, 1, 0], stepY + 0.14);
        if (hitCeil.hit) {
          const impUp = Math.abs(bt.vy);
          bt.y = hitCeil.point[1] - 0.15;
          bt.vy = -Math.max(0.6, impUp * 0.42);
          bt.vx *= 0.84;
          bt.vz *= 0.84;
          bt.bounces += 1;
          bt.spinPitch = -bt.spinPitch * 0.65;
          if (impUp > 1.8) {
            const dPlayer = Math.hypot(bt.x - this.playerX, bt.y - this.playerY, bt.z - this.playerZ);
            this.sound.playBottleBounce(clamp(impUp / 10, 0.2, 1), dPlayer);
          }
        } else {
          bt.y += stepY;
        }
      } else {
        bt.y += stepY;
      }

      // 3. Floor bounce, flush lie-down & zero-gimbal-lock cylinder roll (roll -> +-pi/2, pitch rolls along cylinder axis!)
      const floorY = sampleDropFloorHeight(bt.x, bt.z, this.arenaId, prevY + 0.45);
      const lieBlend = Math.abs(Math.sin(bt.roll));
      const minCenterY = floorY + lerp(0.11, 0.052, lieBlend);
      if (bt.y <= minCenterY && bt.vy <= 0) {
        bt.y = minCenterY;
        const impY = Math.abs(bt.vy);
        if (impY > 1.35 && bt.bounces < 6) {
          bt.bounces += 1;
          bt.vy = impY * 0.48;
          bt.vx *= 0.72;
          bt.vz *= 0.72;
          bt.spinPitch = bt.spinPitch * -0.58 + (Math.random() - 0.5) * 3.8;
          bt.spinRoll = (Math.random() - 0.5) * 9.0;
          const dPlayer = Math.hypot(bt.x - this.playerX, bt.y - this.playerY, bt.z - this.playerZ);
          this.sound.playBottleBounce(clamp(impY / 8.5, 0.22, 1), dPlayer);
          if (bt.bounces === 1) {
            this.spawnBurst(bt.x, bt.y + 0.04, bt.z, [1.0, 0.84, 0.16], 4);
          }
        } else {
          // Settle flush onto side (roll -> +-pi/2) & roll smoothly around horizontal cylinder axis (pitch)
          bt.vy = 0;
          const rollDamp = Math.exp(-5.4 * dt);
          bt.vx *= rollDamp;
          bt.vz *= rollDamp;
          const horizSpd = Math.hypot(bt.vx, bt.vz);
          bt.roll = wrapAngle(bt.roll);
          const targetRoll = bt.roll >= 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
          bt.roll = lerp(bt.roll, targetRoll, Math.min(1, dt * 14));
          bt.pitch = wrapAngle(bt.pitch + (horizSpd * dt) / 0.052);
          bt.y = floorY + lerp(0.11, 0.052, Math.abs(Math.sin(bt.roll)));
          bt.spinPitch = 0;
          bt.spinRoll = 0;
          if (horizSpd < 0.12 && Math.abs(bt.roll - targetRoll) < 0.04) {
            bt.vx = 0;
            bt.vz = 0;
            bt.roll = targetRoll;
            bt.y = floorY + 0.052;
            bt.resting = true;
          }
        }
      } else {
        bt.pitch = wrapAngle(bt.pitch + bt.spinPitch * dt);
        bt.roll = wrapAngle(bt.roll + bt.spinRoll * dt);
      }
    }
  }

  private updateFxArrays(dt: number): void {
    for (let i = this.tracers.length - 1; i >= 0; i--) {
      this.tracers[i].life -= dt;
      if (this.tracers[i].life <= 0) this.tracers.splice(i, 1);
    }
    for (let i = this.rings.length - 1; i >= 0; i--) {
      this.rings[i].life -= dt;
      if (this.rings[i].life <= 0) this.rings.splice(i, 1);
    }
    const pMinY = this.getArena().hasGroundPlane === false ? (this.getArena().voidFloorY ?? -14) : 0.05;
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y = Math.max(pMinY, p.y + p.vy * dt);
      p.z += p.vz * dt;
    }
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life -= dt;
      if (ft.life <= 0) {
        this.floatingTexts.splice(i, 1);
        continue;
      }
      ft.x += ft.vx * dt;
      ft.y += ft.vy * dt;
      ft.z += ft.vz * dt;
      ft.vy -= 4.5 * dt;
    }
    for (let i = this.damageIndicators.length - 1; i >= 0; i--) {
      this.damageIndicators[i].life -= dt;
      if (this.damageIndicators[i].life <= 0) this.damageIndicators.splice(i, 1);
    }
    for (const [id, acc] of this.targetDamageAccumMap.entries()) {
      acc.life -= dt;
      acc.pulseTimer = Math.max(0, acc.pulseTimer - dt);
      if (acc.life <= 0) {
        this.targetDamageAccumMap.delete(id);
        continue;
      }
      const liveEnemy = this.enemies.find((e) => e.id === id && !e.dead);
      if (liveEnemy) {
        acc.x = liveEnemy.x;
        acc.y = liveEnemy.y + liveEnemy.headOffsetY + liveEnemy.headRadius + 0.62;
        acc.z = liveEnemy.z;
      }
    }
  }

  private stepQuickSwitchAndDrawTimers(dt: number): void {
    if (this.quickSwitchStreakTimer > 0) {
      this.quickSwitchStreakTimer = Math.max(0, this.quickSwitchStreakTimer - dt);
      if (this.quickSwitchStreakTimer === 0) {
        this.quickSwitchStreak = 0;
      }
    }
    let startedKnifeDrawThisTick = false;
    if (this.knifeHolsterGraceTimer > 0) {
      this.knifeHolsterGraceTimer = Math.max(0, this.knifeHolsterGraceTimer - dt);
      if (
        this.knifeHolsterGraceTimer === 0 &&
        this.isKnifeActive() &&
        this.meleeSwingTimer <= 0 &&
        this.inspectTimer <= 0
      ) {
        // 枪→刀：收枪宽限结束后走「快拔」—— 刀不离手，lockSec 处咬合
        this.startKnifeDrawFlourish(this.knifeSkin, true, 'snap');
        startedKnifeDrawThisTick = true;
      }
    }
    if (!startedKnifeDrawThisTick && this.knifeDrawTimer > 0) {
      this.knifeDrawTimer = Math.max(0, this.knifeDrawTimer - dt);
      if (
        !this.knifeDrawLockPunched &&
        this.knifeDrawDuration - this.knifeDrawTimer >= this.knifeDrawLockSec
      ) {
        // 咬合帧镜头微冲击：方向随变体镜像，与音频锁定音同帧
        this.knifeDrawLockPunched = true;
        const sign = this.knifeDrawVariant === 1 ? -1 : 1;
        const amt = this.knifeDrawStyle === 'snap' ? 0.006 : 0.004;
        this.camPunchRoll = clamp(this.camPunchRoll + amt * sign, -0.055, 0.055);
      }
    }
    if (this.weaponTwitchTimer > 0) {
      this.weaponTwitchTimer = Math.max(0, this.weaponTwitchTimer - dt);
    }
    if (this.weaponDrawTimer > 0) {
      this.weaponDrawTimer = Math.max(0, this.weaponDrawTimer - dt);
    }
  }

  /* ============================================================================
   * V13 Kinetic Trio, Action Trigger Chips, Modular Tesseract Boss,
   * Vertical Escape Tower, Extraction Delve & Horde Bonk 3D Implementations
   * ============================================================================ */

  public setRecoilJumpEnabled(enabled: boolean): void {
    this.recoilJumpEnabled = Boolean(enabled);
    this.emitHud(true);
  }

  public setTowerAdrenalineEnabled(enabled: boolean): void {
    this.towerAdrenalineEnabled = Boolean(enabled);
    this.emitHud(true);
  }

  /** V13 Kinetic Trio #1: Vault Kick — knock enemies into bowling flight, kick coins/missiles/projectiles/crates! */
  public triggerKick(): boolean {
    if (this.phase !== 'playing' || this.ffylActive || this.kickCooldown > 0) return false;
    this.cancelJiahaoEmote();
    this.kickCooldown = this.kickMaxCooldown;
    this.kickAnimTimer = 0.28;
    this.pulseBulletTime(0.26);
    this.camPunchPitchVel += 0.65;
    this.camPunchRollVel += 0.82;
    this.fovKickVel += 26;

    const eye = this.getEyePos();
    const fwd = cameraForward(this.yaw, this.pitch);
    const kickRange = 3.6;
    const kickCos = Math.cos((38 * Math.PI) / 180);
    let anyHit = false;
    let anyKill = false;
    let anyLayer: 'shield' | 'armor' | 'flesh' | null = null;

    // 1. Kick enemies in front 38-deg cone (strong 3D launch + 0.55s bowling state!)
    for (const e of [...this.enemies]) {
      if (e.dead || !this.enemies.includes(e)) continue;
      const dx = e.x - eye[0];
      const dy = e.y + e.bodyHeight * 0.5 - eye[1];
      const dz = e.z - eye[2];
      const dist = Math.hypot(dx, dy, dz);
      if (dist <= kickRange + e.bodyRadius) {
        const dot = dist > 0.01 ? (dx * fwd[0] + dy * fwd[1] + dz * fwd[2]) / dist : 1;
        if (dot >= kickCos || dist <= 1.85) {
          anyHit = true;
          const kickDmg = Math.round((64 + this.wave * 14) * this.mods.damageMult * this.getStyleDamageMult());
          const res = this.damageEnemy(e, kickDmg, 'kinetic', false, 1.35, false, false, [e.x, e.y + 1.0, e.z], false, false, {
            killSource: 'melee',
          });
          anyLayer = res.layer;
          if (res.killed) {
            anyKill = true;
          } else if (!e.dead && e.kind !== 'boss' && e.kind !== 'archon' && e.kind !== 'tesseract') {
            const hLen = Math.hypot(fwd[0], fwd[2]) || 1;
            e.vx = (fwd[0] / hLen) * 18.0;
            e.vz = (fwd[2] / hLen) * 18.0;
            e.vy = 6.5;
            e.kickedTimer = 0.55;
            e.hitScalePop = 1.0;
          }
          this.spawnRing(e.x, e.y + 1.0, e.z, [1.0, 0.58, 0.18], 3.2);
          this.spawnBurst(e.x, e.y + 1.0, e.z, [1.0, 0.58, 0.18], 14);
        }
      }
    }

    // 2. Kick airborne Vault Coins into high-speed piercing super-coins!
    for (const c of this.vaultCoins) {
      const dx = c.x - eye[0];
      const dy = c.y - eye[1];
      const dz = c.z - eye[2];
      const dist = Math.hypot(dx, dy, dz);
      if (dist <= kickRange + 1.1) {
        anyHit = true;
        c.kicked = true;
        c.vx = fwd[0] * 38.0;
        c.vy = fwd[1] * 38.0 + 1.5;
        c.vz = fwd[2] * 38.0;
        c.life = Math.max(c.life, 1.8);
        this.spawnRing(c.x, c.y, c.z, [1.0, 0.85, 0.16], 2.4);
        this.pushText(c.x, c.y + 0.5, c.z, '🦶 踢飞秘藏币!', '#FFD53D', 19, true, false, undefined, 'callout');
      }
    }

    // 3. Kick-Parry incoming EnemyProjectiles & HomingMissiles right back!
    let kickParried = 0;
    const parryDmg = Math.round((240 + this.wave * 42) * this.mods.damageMult * this.getStyleDamageMult());
    for (let i = this.enemyProjectiles.length - 1; i >= 0; i--) {
      const pr = this.enemyProjectiles[i];
      const dist = Math.hypot(pr.x - eye[0], pr.y - eye[1], pr.z - eye[2]);
      if (dist <= kickRange + 0.8) {
        this.vampiricProjectileOwner.delete(pr.id);
        this.enemyProjectiles.splice(i, 1);
        this.parriedProjectiles.push({
          id: this.nextEntityId++,
          x: pr.x,
          y: pr.y,
          z: pr.z,
          vx: fwd[0] * 52,
          vy: fwd[1] * 52,
          vz: fwd[2] * 52,
          damage: parryDmg,
          radius: 0.45,
          rgb: [1.0, 0.65, 0.16],
          life: 2.2,
          maxLife: 2.2,
        });
        kickParried += 1;
        anyHit = true;
      }
    }
    for (let i = this.homingMissiles.length - 1; i >= 0; i--) {
      const ms = this.homingMissiles[i];
      const dist = Math.hypot(ms.x - eye[0], ms.y - eye[1], ms.z - eye[2]);
      if (dist <= kickRange + 1.0) {
        this.homingMissiles.splice(i, 1);
        this.parriedProjectiles.push({
          id: this.nextEntityId++,
          x: ms.x,
          y: ms.y,
          z: ms.z,
          vx: fwd[0] * 54,
          vy: fwd[1] * 54,
          vz: fwd[2] * 54,
          damage: Math.round(parryDmg * 1.35),
          radius: 0.55,
          rgb: [1.0, 0.52, 0.12],
          life: 2.4,
          maxLife: 2.4,
        });
        kickParried += 1;
        anyHit = true;
      }
    }
    if (kickParried > 0) {
      this.hitstopTimer = Math.max(this.hitstopTimer, 0.045);
      this.triggerImpactFrame(null);
      this.parryFlashTimer = 0.25;
      this.sound.playParryClang();
      this.addStylePoints('kick-parry', '⚡ 脚踢弹反!', 44, '#FFB900');
      this.pushText(eye[0] + fwd[0] * 2.0, eye[1] + 0.3, eye[2] + fwd[2] * 2.0, '⚡ 脚踢弹反!!', '#FFB900', 23, true, false, undefined, 'callout');
    }

    // 4. Smash nearby supply crates with kick!
    for (const c of this.crates) {
      if (c.hp <= 0) continue;
      if (Math.hypot(c.x - eye[0], c.y + 0.5 - eye[1], c.z - eye[2]) <= kickRange + 0.8) {
        c.hp = 0;
        this.handleCrateDestroyed(c);
        anyHit = true;
      }
    }

    this.sound.playKick(anyHit);
    if (anyHit) {
      this.kickCooldown = Math.max(0.25, this.kickCooldown - 0.4);
      this.hitMarkerTimer = 0.2;
      this.hitMarkerMaxTimer = 0.2;
      this.hitMarkerKill = anyKill;
      this.hitMarkerCrit = kickParried > 0;
      this.hitMarkerHeadshot = false;
      this.hitMarkerLayer = anyLayer ?? 'flesh';
      this.emitChipTrigger('on-parry-or-kick', [eye[0] + fwd[0] * 2.4, eye[1], eye[2] + fwd[2] * 2.4]);
    }
    this.emitHud();
    return true;
  }

  /** V13 Action Trigger Chips: Grant, Equip, Unequip, Salvage & Anti-Recursion Dispatch */
  public grantTriggerChip(chip: TriggerChipItem, autoEquip = false): void {
    const clean = cloneTriggerChip(chip);
    if (autoEquip && this.equippedChips.length < MAX_EQUIPPED_CHIPS) {
      this.equippedChips.push(clean);
      this.showBanner(`🧩 自动装配芯片：${clean.name}`, clean.accentHex, 2.2);
    } else if (this.chipInventory.length < MAX_CHIP_INVENTORY) {
      this.chipInventory.push(clean);
      this.showBanner(`🧩 获得触发芯片：${clean.name}（按 Tab 背包插拔）`, clean.accentHex, 2.2);
    } else {
      const shards = getChipSalvageShards(clean.rarity);
      this.grantVaultShards(shards);
      this.showBanner(`🧩 芯片袋已满 · 自动拆解 +${shards} 碎片`, '#FFB900', 1.8);
    }
    this.emitHud();
  }

  public equipChipFromInventory(chipId: string, targetSlotIdx?: number): boolean {
    const idx = this.chipInventory.findIndex((c) => c.id === chipId);
    if (idx < 0) return false;
    const chip = this.chipInventory[idx];
    this.chipInventory.splice(idx, 1);
    if (targetSlotIdx !== undefined && targetSlotIdx >= 0 && targetSlotIdx < this.equippedChips.length) {
      const prev = this.equippedChips[targetSlotIdx];
      this.equippedChips[targetSlotIdx] = cloneTriggerChip(chip);
      if (this.chipInventory.length < MAX_CHIP_INVENTORY) {
        this.chipInventory.push(cloneTriggerChip(prev));
      }
    } else if (this.equippedChips.length < MAX_EQUIPPED_CHIPS) {
      this.equippedChips.push(cloneTriggerChip(chip));
    } else {
      const prev = this.equippedChips[MAX_EQUIPPED_CHIPS - 1];
      this.equippedChips[MAX_EQUIPPED_CHIPS - 1] = cloneTriggerChip(chip);
      if (this.chipInventory.length < MAX_CHIP_INVENTORY) {
        this.chipInventory.push(cloneTriggerChip(prev));
      }
    }
    this.sound.playChipTrigger();
    this.emitHud(true);
    return true;
  }

  public unequipChipSlot(slotIdx: number): boolean {
    if (slotIdx < 0 || slotIdx >= this.equippedChips.length) return false;
    if (this.chipInventory.length >= MAX_CHIP_INVENTORY) return false;
    const [removed] = this.equippedChips.splice(slotIdx, 1);
    this.chipInventory.push(cloneTriggerChip(removed));
    this.emitHud(true);
    return true;
  }

  public salvageChip(chipId: string): boolean {
    const invIdx = this.chipInventory.findIndex((c) => c.id === chipId);
    if (invIdx >= 0) {
      const [removed] = this.chipInventory.splice(invIdx, 1);
      const shards = getChipSalvageShards(removed.rarity);
      this.grantVaultShards(shards);
      this.emitHud(true);
      return true;
    }
    const eqIdx = this.equippedChips.findIndex((c) => c.id === chipId);
    if (eqIdx >= 0) {
      const [removed] = this.equippedChips.splice(eqIdx, 1);
      const shards = getChipSalvageShards(removed.rarity);
      this.grantVaultShards(shards);
      this.emitHud(true);
      return true;
    }
    return false;
  }

  public emitChipTrigger(trigger: ChipTriggerId, targetPos?: Vec3): number {
    if (this.phase !== 'playing' || this.ffylActive) return 0;
    if (this.chipChainDepth >= MAX_CHIP_CHAIN_DEPTH) return 0;

    let fired = 0;
    this.chipChainDepth += 1;
    try {
      for (const chip of this.equippedChips) {
        if (chip.trigger !== trigger || chip.cooldownLeft > 0) continue;
        chip.cooldownLeft = chip.cooldown;
        chip.flashTimer = 0.65;
        fired += 1;
        this.chipFlashToast = `⚡ ${chip.shortTag}`;
        this.chipFlashToastTimer = 1.35;
        this.sound.playChipTrigger();
        this.executeChipEffect(chip, targetPos);
      }
    } finally {
      this.chipChainDepth = Math.max(0, this.chipChainDepth - 1);
    }
    return fired;
  }

  private executeChipEffect(chip: TriggerChipItem, targetPos?: Vec3): void {
    const eye = this.getEyePos();
    const fwd = cameraForward(this.yaw, this.pitch);
    const activeW = this.getActiveWeapon();
    const baseDmg = Math.round((activeW ? activeW.damage * activeW.pellets : 80 + this.wave * 18) * this.mods.damageMult);

    if (chip.effect === 'auto-toss-coin') {
      const cx = eye[0] + fwd[0] * 1.1;
      const cy = eye[1] + 0.15;
      const cz = eye[2] + fwd[2] * 1.1;
      this.vaultCoins.push({
        id: this.nextEntityId++,
        x: cx,
        y: cy,
        z: cz,
        vx: this.playerVx * 0.55 + fwd[0] * 8.4,
        vy: Math.max(4.6, fwd[1] * 6.5 + 5.8),
        vz: this.playerVz * 0.55 + fwd[2] * 8.4,
        spin: 0,
        life: 3.6,
        maxLife: 3.6,
      });
      this.spawnRing(cx, cy, cz, [1.0, 0.84, 0.16], 1.8);
    } else if (chip.effect === 'coin-lock-detonate') {
      const coin = this.vaultCoins[0];
      if (coin && activeW) {
        this.resolveCoinRicochet(coin, [coin.x, coin.y, coin.z], activeW, Math.max(95, baseDmg), false);
      } else if (coin) {
        // Fallback when knife/0-gun active: detonate coin directly onto nearest enemy
        const cIdx = this.vaultCoins.indexOf(coin);
        if (cIdx >= 0) this.vaultCoins.splice(cIdx, 1);
        const nearest = this.enemies.find((en) => !en.dead);
        if (nearest) {
          this.tracers.push({
            x0: coin.x,
            y0: coin.y,
            z0: coin.z,
            x1: nearest.x,
            y1: nearest.y + nearest.headOffsetY,
            z1: nearest.z,
            rgb: [1.0, 0.85, 0.18],
            life: 0.22,
            maxLife: 0.22,
            width: 3,
          });
          this.damageEnemy(nearest, Math.max(140, baseDmg), 'shock', true, 1.8, false, false, undefined, false, false, {
            killSource: 'coin',
          });
          this.hitMarkerHeadshot = false;
        }
      }
    } else if (chip.effect === 'spawn-gravity-vortex') {
      const vx = targetPos ? targetPos[0] : eye[0] + fwd[0] * 7.5;
      const vy = targetPos ? targetPos[1] : Math.max(0.6, this.playerY + 0.8);
      const vz = targetPos ? targetPos[2] : eye[2] + fwd[2] * 7.5;
      this.singularities.push({
        id: this.nextEntityId++,
        x: vx,
        y: vy,
        z: vz,
        radius: 6.5,
        life: 3.0,
        maxLife: 3.0,
        damage: Math.round(80 + this.wave * 20),
      });
      this.spawnRing(vx, vy, vz, [0.74, 0.36, 1.0], 6.5);
    } else if (chip.effect === 'fire-rift-wave') {
      const waveDmg = Math.round((135 + this.wave * 26) * this.mods.damageMult * this.getStyleDamageMult());
      this.swordWaves.push({
        id: this.nextEntityId++,
        x: eye[0] + fwd[0] * 1.1,
        y: eye[1] - 0.1,
        z: eye[2] + fwd[2] * 1.1,
        vx: fwd[0] * 32,
        vy: fwd[1] * 32,
        vz: fwd[2] * 32,
        yaw: this.yaw,
        roll: 0.15,
        radius: 1.9,
        damage: waveDmg,
        rgb: [0.0, 0.9, 1.0],
        life: 0.65,
        maxLife: 0.65,
        hitIds: [],
      });
    } else if (chip.effect === 'micro-missile-salvo') {
      const right = cameraRight(this.yaw);
      const wRef =
        activeW ?? createWeapon({ wave: this.wave, rarity: 'rare', archetype: 'carbine', rng: this.rng });
      for (const spread of [-0.28, 0, 0.28]) {
        const dir = vec3Normalize([fwd[0] + right[0] * spread, fwd[1] + 0.12, fwd[2] + right[2] * spread]);
        this.spawnMicroMissile(
          [eye[0] + right[0] * spread * 1.2, eye[1] - 0.1, eye[2] + right[2] * spread * 1.2],
          dir,
          wRef,
          Math.max(55, Math.round(baseDmg * 0.55))
        );
      }
    } else if (chip.effect === 'instant-mag-overcharge') {
      for (const w of this.weapons) {
        if (!w.isAwm) w.ammo = w.magSize;
      }
      this.reloading = false;
      this.reloadTimer = 0;
      this.chipOverchargeTimer = 2.5;
      this.spawnRing(this.playerX, this.playerY + 0.6, this.playerZ, [0.2, 0.96, 0.62], 3.2);
    }
  }

  /** V13 Extraction Delve Stash & Secure Case Public APIs */
  public toggleStashLoadoutUid(uid: string): void {
    const idx = this.selectedStashLoadoutUids.indexOf(uid);
    if (idx >= 0) {
      this.selectedStashLoadoutUids.splice(idx, 1);
    } else if (this.selectedStashLoadoutUids.length < 3) {
      this.selectedStashLoadoutUids.push(uid);
    }
    this.emitHud(true);
  }

  public deleteStashItem(uid: string): void {
    this.stashState = removeStashEntry(this.stashState, uid);
    this.selectedStashLoadoutUids = this.selectedStashLoadoutUids.filter((id) => id !== uid);
    saveVaultStash(this.stashState);
    this.emitHud(true);
  }

  public lockWeaponToSecureCase(backpackIdx: number): boolean {
    if (this.gameMode !== 'extraction-delve') return false;
    if (backpackIdx < 0 || backpackIdx >= this.backpack.length) return false;
    const [picked] = this.backpack.splice(backpackIdx, 1);
    if (this.secureCaseItem) {
      // Return previous locked item to backpack or chip satchel cleanly
      if (this.secureCaseItem.kind === 'weapon' && this.backpack.length < this.backpackCapacity) {
        this.backpack.push({ ...this.secureCaseItem.weapon });
      } else if (this.secureCaseItem.kind === 'chip' && this.chipInventory.length < MAX_CHIP_INVENTORY) {
        this.chipInventory.push(cloneTriggerChip(this.secureCaseItem.chip));
      }
    }
    this.secureCaseItem = createStashWeaponEntry(picked);
    this.sound.playChipTrigger();
    this.emitHud(true);
    return true;
  }

  public lockChipToSecureCase(chipId: string): boolean {
    if (this.gameMode !== 'extraction-delve') return false;
    const idx = this.chipInventory.findIndex((c) => c.id === chipId);
    if (idx < 0) return false;
    const [picked] = this.chipInventory.splice(idx, 1);
    if (this.secureCaseItem) {
      if (this.secureCaseItem.kind === 'weapon' && this.backpack.length < this.backpackCapacity) {
        this.backpack.push({ ...this.secureCaseItem.weapon });
      } else if (this.secureCaseItem.kind === 'chip' && this.chipInventory.length < MAX_CHIP_INVENTORY) {
        this.chipInventory.push(cloneTriggerChip(this.secureCaseItem.chip));
      }
    }
    this.secureCaseItem = createStashChipEntry(picked);
    this.sound.playChipTrigger();
    this.emitHud(true);
    return true;
  }

  public unlockSecureCase(): boolean {
    if (!this.secureCaseItem) return false;
    if (this.secureCaseItem.kind === 'weapon') {
      if (this.backpack.length >= this.backpackCapacity) return false;
      this.backpack.push({ ...this.secureCaseItem.weapon });
    } else {
      if (this.chipInventory.length >= MAX_CHIP_INVENTORY) return false;
      this.chipInventory.push(cloneTriggerChip(this.secureCaseItem.chip));
    }
    this.secureCaseItem = null;
    this.emitHud(true);
    return true;
  }

  public startDelveExtract(): boolean {
    if (this.gameMode !== 'extraction-delve' || !this.delveRoomCleared || this.delveExtractActive) return false;
    this.delveExtractActive = true;
    this.delveExtractTimer = DELVE_EXTRACT_DURATION_SEC;
    this.delveExtractSpawnTimer = 1.6;
    this.sound.playTrainAlarm();
    this.showBanner(`🟢 撤离舱已启动！坚守 ${DELVE_EXTRACT_DURATION_SEC}s 扛过追兵即可满载入库！`, '#35F2A1', 2.8);
    this.emitHud(true);
    return true;
  }

  public enterNextDelveDepth(): boolean {
    if (this.gameMode !== 'extraction-delve' || !this.delveRoomCleared || this.delveExtractActive) return false;
    if (this.delveDepth >= DELVE_MAX_DEPTH) return false;
    this.hp = Math.min(this.maxHp, this.hp + Math.round(this.maxHp * 0.35));
    if (!this.mods.shieldLockedZero) this.shield = this.maxShield;
    this.sound.playStyleRankUp();
    this.initExtractionDelveDepth(this.delveDepth + 1);
    this.emitHud(true);
    return true;
  }

  /** V13 Destructible Modular Matrix Tesseract Boss Helpers */
  private createTesseractParts(cx: number, cy: number, cz: number, scale: number): TesseractPart3D[] {
    const defs: ReadonlyArray<{ kind: TesseractPartKind; label: string; rgb: Vec3; off: Vec3 }> = [
      { kind: 'shield', label: '护盾棱镜 A', rgb: [0.0, 0.88, 1.0], off: [-2.15, 1.25, 2.15] },
      { kind: 'shield', label: '护盾棱镜 B', rgb: [0.0, 0.88, 1.0], off: [2.15, 1.25, -2.15] },
      { kind: 'laser', label: '激光发射块 A', rgb: [1.0, 0.22, 0.32], off: [2.15, 1.25, 2.15] },
      { kind: 'laser', label: '激光发射块 B', rgb: [1.0, 0.22, 0.32], off: [-2.15, 1.25, -2.15] },
      { kind: 'missile', label: '导弹蜂巢块 A', rgb: [1.0, 0.56, 0.12], off: [-2.15, -1.15, 2.15] },
      { kind: 'missile', label: '导弹蜂巢块 B', rgb: [1.0, 0.56, 0.12], off: [2.15, -1.15, -2.15] },
      { kind: 'gravity', label: '引力增幅块 A', rgb: [0.74, 0.36, 1.0], off: [2.15, -1.15, 2.15] },
      { kind: 'gravity', label: '引力增幅块 B', rgb: [0.74, 0.36, 1.0], off: [-2.15, -1.15, -2.15] },
    ];
    const partHp = Math.round(420 * scale);
    return defs.map((d, index) => ({
      id: this.nextEntityId++,
      index,
      kind: d.kind,
      label: d.label,
      hp: partHp,
      maxHp: partHp,
      alive: true,
      flash: 0,
      localOffset: [...d.off] as Vec3,
      worldPos: [cx + d.off[0], cy + d.off[1], cz + d.off[2]],
      radius: 0.72,
      rgb: d.rgb,
    }));
  }

  public damageTesseractPart(enemy: EnemyEntity, part: TesseractPart3D, dmg: number, hitPos: Vec3): boolean {
    if (!part.alive || enemy.dead) return false;
    part.hp -= Math.max(1, Math.round(dmg));
    part.flash = 1.0;
    this.spawnBurst(hitPos[0], hitPos[1], hitPos[2], part.rgb, 10);
    this.pushText(hitPos[0], hitPos[1] + 0.5, hitPos[2], String(Math.round(dmg)), '#FFB900', 18, true, false, undefined, 'damage');
    if (part.hp > 0) {
      this.sound.playHit(true, part.kind === 'shield' ? 'shield' : 'armor');
      return false;
    }

    part.hp = 0;
    part.alive = false;
    this.sound.playTesseractPartBreak();
    this.hitstopTimer = Math.max(this.hitstopTimer, 0.042);
    this.triggerImpactFrame(enemy.id);
    this.shakeMag = Math.max(this.shakeMag, 0.9);
    this.spawnRing(part.worldPos[0], part.worldPos[1], part.worldPos[2], part.rgb, 5.2);
    this.spawnBurst(part.worldPos[0], part.worldPos[1], part.worldPos[2], part.rgb, 30);
    this.pushText(part.worldPos[0], part.worldPos[1] + 0.9, part.worldPos[2], `💥 击碎 ${part.label}!`, '#FFB900', 22, true, false, undefined, 'callout');
    this.addStylePoints('part-break', '模块崩裂!', 38, '#FFB900');

    // Sync Boss damage & check if all 8 blocks destroyed -> Exposed Core Overdrive!
    const aliveParts = (enemy.modularParts ?? []).filter((p) => p.alive);
    if (aliveParts.length === 0) {
      enemy.phase2Triggered = true;
      this.spawnRing(enemy.x, enemy.y + enemy.headOffsetY, enemy.z, [1.0, 0.24, 0.38], 11.0);
      this.showBanner('🔥 魔方 8 块全碎！裸核暴走暴露（弱点暴击 ×2.5）！', '#FF4D6D', 2.8);
    } else if (part.kind === 'shield' && !aliveParts.some((p) => p.kind === 'shield')) {
      this.showBanner('🛡 护盾棱镜全灭！魔方核心减伤解除！', '#00E5FF', 2.4);
    }
    this.emitHud();
    return true;
  }

  private updateTesseractAi(e: EnemyEntity, dt: number, speedMult: number): void {
    const parts = e.modularParts ?? [];
    const aliveParts = parts.filter((p) => p.alive);
    const orbitSpeed = 1.05 + (8 - aliveParts.length) * 0.26;
    e.modularOrbitAngle = ((e.modularOrbitAngle ?? 0) + dt * orbitSpeed) % (Math.PI * 2);

    // Hover & orbit smoothly around target elevation (respects summit y=102 in vertical-tower!)
    const baseFloor = Math.max(sampleDropFloorHeight(e.x, e.z), this.gameMode === 'vertical-tower' ? 102.0 : 0);
    const targetY = baseFloor + 2.6 + Math.sin(this.elapsed * 2.1 + e.bobPhase) * 0.45;
    e.y = lerp(e.y, targetY, Math.min(1, dt * 4.5));
    const dx = this.playerX - e.x;
    const dz = this.playerZ - e.z;
    const dist = Math.hypot(dx, dz) || 1;
    const b = this.getBounds();
    const isBlinded = (e.blindTimer ?? 0) > 0;
    const moveMult = speedMult * (isBlinded ? 0.25 : 1.0);
    if (dist > 13.5) {
      e.vx = (dx / dist) * e.speed * moveMult;
      e.vz = (dz / dist) * e.speed * moveMult;
    } else {
      e.vx = (-dz / dist) * e.speed * 0.65 * moveMult;
      e.vz = (dx / dist) * e.speed * 0.65 * moveMult;
    }
    e.x = clamp(e.x + e.vx * dt, b.minX + 3.5, b.maxX - 3.5);
    e.z = clamp(e.z + e.vz * dt, b.minZ + 3.5, b.maxZ - 3.5);

    // Sync world positions of all 8 modular cubes
    const ca = Math.cos(e.modularOrbitAngle);
    const sa = Math.sin(e.modularOrbitAngle);
    const centerY = e.y + e.headOffsetY;
    const radiusScale = aliveParts.length <= 4 ? 0.86 : 1.0;
    for (const p of parts) {
      p.flash = Math.max(0, p.flash - dt * 5.0);
      if (!p.alive) continue;
      const lx = p.localOffset[0] * radiusScale;
      const ly = p.localOffset[1] + Math.sin(this.elapsed * 3.0 + p.index) * 0.22;
      const lz = p.localOffset[2] * radiusScale;
      p.worldPos[0] = e.x + lx * ca - lz * sa;
      p.worldPos[1] = centerY + ly;
      p.worldPos[2] = e.z + lx * sa + lz * ca;
    }

    // V13.4 Tactical Strobe blind slows orbit to 25% & halts attacks while keeping modular cubes synced
    if (isBlinded) {
      return;
    }

    const mayhem = this.getMayhemDef();
    const hasLaser = aliveParts.some((p) => p.kind === 'laser');
    const hasMissile = aliveParts.some((p) => p.kind === 'missile');
    const hasGravity = aliveParts.some((p) => p.kind === 'gravity');

    // Skill 1: Laser Cube Sweeping Beam (permanently disabled once both laser cubes destroyed!)
    if (hasLaser && (!this.bossLaser || !this.bossLaser.active)) {
      e.laserCooldown = (e.laserCooldown ?? 5.0) - dt;
      if (e.laserCooldown <= 0) {
        e.laserCooldown = 6.8;
        const heightY = 1.15;
        this.bossLaser = {
          active: true,
          telegraph: true,
          originX: e.x,
          originY: baseFloor + heightY,
          originZ: e.z,
          yaw: Math.atan2(this.playerX - e.x, this.playerZ - e.z) - 0.8,
          length: 34,
          heightY,
          life: 1.05,
          maxLife: 1.05,
        };
      }
    }

    // Skill 2: Missile Hive Cubes launch interceptable / kick-parryable homing missiles
    if (hasMissile) {
      e.missileCooldown = (e.missileCooldown ?? 3.8) - dt;
      if (e.missileCooldown <= 0) {
        e.missileCooldown = 3.8;
        const mCube = aliveParts.find((p) => p.kind === 'missile');
        const mo = mCube ? mCube.worldPos : ([e.x, centerY, e.z] as Vec3);
        const toP = vec3Normalize([this.playerX - mo[0], this.playerY + 1.1 - mo[1], this.playerZ - mo[2]]);
        this.homingMissiles.push({
          id: this.nextEntityId++,
          x: mo[0],
          y: mo[1],
          z: mo[2],
          vx: toP[0] * 16,
          vy: toP[1] * 16,
          vz: toP[2] * 16,
          radius: 0.48,
          hp: Math.round(90 + this.wave * 18),
          damage: Math.round((27 + this.wave * 2.8) * mayhem.enemyDmgMult),
          life: 5.5,
          maxLife: 5.5,
          rgb: [1.0, 0.56, 0.12],
        });
      }
    }

    // Skill 3: Gravity Amplifier Cubes call meteor strikes
    if (hasGravity) {
      e.meteorCooldown = (e.meteorCooldown ?? 4.8) - dt;
      if (e.meteorCooldown <= 0) {
        e.meteorCooldown = 4.8;
        this.meteorStrikes.push({
          id: this.nextEntityId++,
          x: this.playerX + (this.rng() - 0.5) * 3.2,
          y: Math.max(baseFloor, this.playerY),
          z: this.playerZ + (this.rng() - 0.5) * 3.2,
          radius: 3.4,
          telegraphTimer: 1.35,
          maxTelegraph: 1.35,
          detonated: false,
          beamLife: 0,
          damage: Math.round((33 + this.wave * 3.0) * mayhem.enemyDmgMult),
        });
      }
    }

    // Core Plasma Volley (accelerates in Exposed Core Overdrive when all 8 cubes shattered!)
    e.fireCooldown -= dt * (aliveParts.length === 0 ? 1.65 : 1.0);
    if (e.fireCooldown <= 0) {
      e.fireCooldown = 1.18;
      const origin: Vec3 = [e.x, centerY, e.z];
      const target: Vec3 = [this.playerX, this.playerY + 1.2, this.playerZ];
      for (const spread of [-0.08, 0, 0.08]) {
        this.spawnEnemyShot(origin, target, 29, (24 + this.wave * 2.8) * mayhem.enemyDmgMult, [1.0, 0.28, 0.42], spread, 0.56);
      }
    }
  }

  /** V14 Original Final Boss: Spawn Phase-2 Mirage Phantom Clone flanking Zero Reaper */
  private spawnReaperPhantomClone(pos: Vec3): EnemyEntity {
    const spec = ENEMY_SPECS.reaper;
    const mayhem = this.getMayhemDef();
    const scale = (1 + (this.wave - 1) * 0.2) * mayhem.enemyHpMult;
    const maxShield = Math.round(280 * scale);
    const maxArmor = 0;
    const maxFlesh = Math.round(520 * scale);
    const b = this.getBounds();
    const cx = clamp(pos[0], b.minX + 3, b.maxX - 3);
    const cz = clamp(pos[2], b.minZ + 3, b.maxZ - 3);
    const cy = sampleDropFloorHeight(cx, cz);
    const clone: EnemyEntity = {
      id: this.nextEntityId++,
      kind: 'reaper',
      name: '零号幻影分身 // PHANTOM',
      x: cx,
      y: cy,
      z: cz,
      vx: 0,
      vy: 0,
      vz: 0,
      yaw: Math.atan2(this.playerX - cx, this.playerZ - cz),
      bodyRadius: spec.bodyRadius,
      bodyHeight: spec.bodyHeight,
      headOffsetY: spec.headOffsetY,
      headRadius: spec.headRadius,
      dead: false,
      shield: maxShield,
      maxShield,
      armor: maxArmor,
      maxArmor,
      flesh: maxFlesh,
      maxFlesh,
      speed: 9.2 * (1 + Math.min(0.35, this.mayhemLevel * 0.05)),
      fireCooldown: 1.4,
      aiTimer: 0,
      state: 'chase',
      telegraphTimer: 0,
      hitFlash: 0,
      cryoTimer: 0,
      burnTimer: 0,
      burnDps: 0,
      corrodeTimer: 0,
      corrodeDps: 0,
      shockTimer: 0,
      chronoSlowTimer: 0,
      bobPhase: this.rng() * Math.PI * 2,
      hoverAlt: 0,
      scoreValue: 650,
      isPhantomClone: true,
      phase2Triggered: false,
      blinkCooldown: 2.6 + this.rng() * 1.2,
      reaperSlashCd: 1.9 + this.rng() * 0.9,
      reaperSingularityCd: 999,
    };
    this.enemies.push(clone);
    this.spawnRing(cx, cy + 0.5, cz, [0.88, 0.24, 1.0], 4.6);
    this.spawnBurst(cx, cy + 1.4, cz, [1.0, 0.16, 0.56], 20);
    return clone;
  }

  /** V14 Original Final Boss AI: ZERO REAPER (Blink-Dash Ambush, 3-Way Parryable Crescent Waves, Void Singularity Pull & Phase-2 Phantom Clones) */
  private updateReaperAi(e: EnemyEntity, dt: number, speedMult: number): void {
    const mayhem = this.getMayhemDef();
    const toPlayerX = this.playerX - e.x;
    const toPlayerZ = this.playerZ - e.z;
    const horizDist = Math.hypot(toPlayerX, toPlayerZ) || 1;

    // V13.4 Tactical Strobe blind interrupts Reaper blink/charge, halts cooldown ticks & preserves slowed turn
    if ((e.blindTimer ?? 0) > 0) {
      if (e.state === 'telegraph' || e.state === 'charge') {
        e.state = 'chase';
        e.telegraphTimer = 0;
      }
      const damp = Math.min(1, dt * 8);
      e.vx = lerp(e.vx, 0, damp);
      e.vz = lerp(e.vz, 0, damp);
      return;
    }

    e.yaw = Math.atan2(toPlayerX, toPlayerZ);

    // Phase 2 (<50% total HP on main Zero Reaper): Overdrive + Summon 2 Phantom Clones!
    const totalMax = Math.max(1, e.maxShield + e.maxArmor + e.maxFlesh);
    const totalCur = e.shield + e.armor + e.flesh;
    if (!e.isPhantomClone && !e.phase2Triggered && totalCur <= totalMax * 0.5) {
      e.phase2Triggered = true;
      e.shield = Math.min(e.maxShield, e.shield + Math.round(e.maxShield * 0.25));
      this.sound.playNova();
      this.spawnRing(e.x, e.y + 0.8, e.z, [1.0, 0.14, 0.48], 10.5);
      this.spawnRing(e.x, e.y + 1.3, e.z, [0.78, 0.20, 1.0], 7.0);
      this.spawnBurst(e.x, e.y + 1.6, e.z, [1.0, 0.14, 0.48], 40);
      this.pushText(e.x, e.y + 3.4, e.z, '☠ 零号超载 · 幻影双分身!', '#FF2D6F', 25, true, false, undefined, 'callout');
      this.showBanner('☠ 零号收割者进入二阶段超载 · 幻影双分身降临!', '#FF2D6F', 2.8);
      const perpX = -toPlayerZ / horizDist;
      const perpZ = toPlayerX / horizDist;
      this.spawnReaperPhantomClone([e.x + perpX * 6.5, e.y, e.z + perpZ * 6.5]);
      this.spawnReaperPhantomClone([e.x - perpX * 6.5, e.y, e.z - perpZ * 6.5]);
    }

    const phaseMult = e.phase2Triggered ? 1.24 : 1.0;
    e.blinkCooldown = (e.blinkCooldown ?? 3.6) - dt * phaseMult;
    e.reaperSlashCd = (e.reaperSlashCd ?? 2.2) - dt * phaseMult;
    if (!e.isPhantomClone) {
      e.reaperSingularityCd = (e.reaperSingularityCd ?? 6.5) - dt * phaseMult;
    }

    const fireCrescentVolley = (offsets: readonly number[]) => {
      const origin: Vec3 = [e.x, e.y + 1.75, e.z];
      const target: Vec3 = [this.playerX, this.playerY + 1.15, this.playerZ];
      const dx = target[0] - origin[0];
      const dy = target[1] - origin[1];
      const dz = target[2] - origin[2];
      const len = Math.hypot(dx, dy, dz) || 1;
      const bvx = dx / len;
      const bvy = clamp(dy / len, -0.45, 0.45);
      const bvz = dz / len;
      const waveSpeed = e.phase2Triggered ? 31 : 27;
      const waveDmg = (e.isPhantomClone ? 18 : 26) * mayhem.enemyDmgMult;
      for (const yawOff of offsets) {
        const c = Math.cos(yawOff);
        const s = Math.sin(yawOff);
        const vx = bvx * c + bvz * s;
        const vz = -bvx * s + bvz * c;
        this.enemyProjectiles.push({
          id: this.nextEntityId++,
          x: origin[0],
          y: origin[1],
          z: origin[2],
          vx: vx * waveSpeed,
          vy: bvy * waveSpeed,
          vz: vz * waveSpeed,
          radius: 0.56,
          damage: waveDmg,
          rgb: e.isPhantomClone ? [0.88, 0.24, 1.0] : [1.0, 0.14, 0.52],
          life: 3.8,
          maxLife: 3.8,
          isCrescent: true,
        });
      }
      this.sound.playSwordWave();
      this.spawnRing(e.x, e.y + 1.4, e.z, [1.0, 0.14, 0.52], 3.4);
    };

    // State 1: Blink-Dash Telegraph -> Instant Shadow Blink to Flank + High-Speed Scythe Lunge
    if (e.state === 'telegraph') {
      e.vx = 0;
      e.vz = 0;
      e.telegraphTimer -= dt;
      if (e.telegraphTimer <= 0) {
        const flankSide = this.rng() < 0.5 ? 1 : -1;
        const angle = Math.atan2(-toPlayerZ, -toPlayerX) + flankSide * (0.65 + this.rng() * 0.7);
        const b = this.getBounds();
        const tx = clamp(this.playerX + Math.cos(angle) * 6.8, b.minX + 3.2, b.maxX - 3.2);
        const tz = clamp(this.playerZ + Math.sin(angle) * 6.8, b.minZ + 3.2, b.maxZ - 3.2);
        const ty = sampleDropFloorHeight(tx, tz);
        const resolved = resolveHorizontalCollision(tx, ty, tz, e.bodyRadius, e.bodyHeight, this.crates);
        this.spawnBurst(e.x, e.y + 1.4, e.z, [0.78, 0.18, 1.0], 18);
        e.x = resolved.x;
        e.z = resolved.z;
        e.y = sampleSupportHeight(e.x, e.z, ty, e.bodyRadius);
        this.spawnRing(e.x, e.y + 0.5, e.z, [1.0, 0.14, 0.48], 4.4);
        this.sound.playWeaverBlink();
        e.state = 'charge';
        e.aiTimer = 0.44;
        const ldx = this.playerX - e.x;
        const ldz = this.playerZ - e.z;
        const lLen = Math.hypot(ldx, ldz) || 1;
        e.vx = (ldx / lLen) * 18.5 * speedMult;
        e.vz = (ldz / lLen) * 18.5 * speedMult;
        e.blinkCooldown = (e.isPhantomClone ? 4.8 : 4.2) / phaseMult;
      }
      return;
    }

    // State 2: High-Speed Shadow Lunge + Scythe Cleave
    if (e.state === 'charge') {
      e.aiTimer -= dt;
      const nextPos = resolveHorizontalCollision(
        e.x + e.vx * dt,
        e.y,
        e.z + e.vz * dt,
        e.bodyRadius,
        e.bodyHeight,
        this.crates
      );
      e.x = nextPos.x;
      e.z = nextPos.z;
      e.y = sampleSupportHeight(e.x, e.z, e.y, e.bodyRadius);
      const strikeDist = Math.hypot(this.playerX - e.x, this.playerZ - e.z);
      if (strikeDist <= 3.45 && Math.abs(this.playerY - e.y) <= 2.4) {
        const cleaveDmg = (e.isPhantomClone ? 22 : 34) * mayhem.enemyDmgMult;
        this.damagePlayer(cleaveDmg, e.x, e.z);
        this.spawnRing(e.x, e.y + 1.3, e.z, [1.0, 0.14, 0.48], 5.2);
        this.pushText(e.x, e.y + 2.6, e.z, '⚔ 残影镰斩!', '#FF2D6F', 21, true, false, undefined, 'callout');
        e.state = 'chase';
        e.aiTimer = 0;
        return;
      }
      if (e.aiTimer <= 0) {
        e.state = 'chase';
      }
      return;
    }

    // State 3: Relentless Assassin Circling & Ability Cadence
    const strafeSign = Math.sin(this.elapsed * 1.9 + e.bobPhase * 2.0) >= 0 ? 1 : -1;
    const spd = e.speed * speedMult * phaseMult;
    if (horizDist > 12.5) {
      e.vx = (toPlayerX / horizDist) * spd;
      e.vz = (toPlayerZ / horizDist) * spd;
    } else if (horizDist < 5.2) {
      e.vx = (-toPlayerX / horizDist) * spd * 0.55 + (-toPlayerZ / horizDist) * spd * 0.72 * strafeSign;
      e.vz = (-toPlayerZ / horizDist) * spd * 0.55 + (toPlayerX / horizDist) * spd * 0.72 * strafeSign;
    } else {
      e.vx = (toPlayerX / horizDist) * spd * 0.35 + (-toPlayerZ / horizDist) * spd * 0.85 * strafeSign;
      e.vz = (toPlayerZ / horizDist) * spd * 0.35 + (toPlayerX / horizDist) * spd * 0.85 * strafeSign;
    }
    const moved = resolveHorizontalCollision(
      e.x + e.vx * dt,
      e.y,
      e.z + e.vz * dt,
      e.bodyRadius,
      e.bodyHeight,
      this.crates
    );
    e.x = moved.x;
    e.z = moved.z;
    e.y = sampleSupportHeight(e.x, e.z, e.y, e.bodyRadius);

    // Trigger Ability 1: Hostile Void Singularity Pull (Main Boss only)
    if (!e.isPhantomClone && (e.reaperSingularityCd ?? 0) <= 0 && horizDist <= 48) {
      e.reaperSingularityCd = e.phase2Triggered ? 6.4 : 8.2;
      const b = this.getBounds();
      const ang = this.rng() * Math.PI * 2;
      const sx = clamp(this.playerX + Math.cos(ang) * 4.2, b.minX + 3.5, b.maxX - 3.5);
      const sz = clamp(this.playerZ + Math.sin(ang) * 4.2, b.minZ + 3.5, b.maxZ - 3.5);
      const sy = sampleDropFloorHeight(sx, sz) + 1.0;
      this.singularities.push({
        id: this.nextEntityId++,
        x: sx,
        y: sy,
        z: sz,
        radius: 9.2,
        life: 2.3,
        maxLife: 2.3,
        damage: Math.round(32 * mayhem.enemyDmgMult),
        hostile: true,
      });
      this.sound.playSingularityPull();
      this.spawnRing(sx, sy, sz, [1.0, 0.14, 0.48], 6.5);
      this.pushText(sx, sy + 1.9, sz, '🌀 死神黑洞奇点 · 冲刺挣脱!', '#FF2D6F', 20, true, false, undefined, 'callout');
      return;
    }

    // Trigger Ability 2: Blink-Dash Ambush
    if ((e.blinkCooldown ?? 0) <= 0) {
      e.state = 'telegraph';
      e.telegraphTimer = e.isPhantomClone ? 0.58 : 0.48;
      this.spawnRing(e.x, e.y + 0.6, e.z, [0.88, 0.24, 1.0], 4.8);
      this.sound.playWeaverBlink();
      return;
    }

    // Trigger Ability 3: Parryable 3-Way Crescent Energy Waves
    if ((e.reaperSlashCd ?? 0) <= 0) {
      e.reaperSlashCd = (e.isPhantomClone ? 3.1 : 2.35) / phaseMult;
      fireCrescentVolley(e.isPhantomClone ? [0] : [-0.22, 0, 0.22]);
    }
  }

  /** V13 Horde Bonk 3D Helpers */
  private syncHordeOrbitals(): void {
    const bladeRank = this.hordeOrbitalRanks['orbit-blades'] ?? 0;
    const bladeCount = bladeRank > 0 ? 2 + bladeRank : 0;
    this.orbitalBlades = [];
    for (let i = 0; i < bladeCount; i++) {
      this.orbitalBlades.push({ angle: (i / Math.max(1, bladeCount)) * Math.PI * 2, x: this.playerX, y: this.playerY + 1.0, z: this.playerZ });
    }
    const droneRank = this.hordeOrbitalRanks['auto-drones'] ?? 0;
    const droneCount = droneRank > 0 ? Math.min(4, 1 + Math.ceil(droneRank * 0.6)) : 0;
    this.autoDrones = [];
    for (let i = 0; i < droneCount; i++) {
      this.autoDrones.push({
        angle: (i / Math.max(1, droneCount)) * Math.PI * 2,
        x: this.playerX,
        y: this.playerY + 2.1,
        z: this.playerZ,
        fireCooldown: 0.25 + i * 0.18,
      });
    }
  }

  private spawnHordeSlideArc(x: number, y: number, z: number): void {
    const rank = this.hordeOrbitalRanks['slide-arc'] ?? 0;
    if (rank <= 0) return;
    const rad = 3.4 + rank * 0.85;
    this.hazardPools.push({
      id: this.nextEntityId++,
      x,
      y: Math.max(0.08, y + 0.08),
      z,
      radius: rad,
      element: 'shock',
      rgb: [0.72, 0.42, 1.0],
      dps: Math.round((46 + rank * 24) * this.mods.damageMult),
      life: 4.0,
      maxLife: 4.0,
      tickTimer: 0.05,
    });
    this.spawnRing(x, Math.max(0.15, y + 0.15), z, [0.72, 0.42, 1.0], rad);
  }

  private spawnXpGem(x: number, y: number, z: number, value: number, isGold: boolean): void {
    // Cap gem count strictly <= HORDE_MAX_XP_GEMS by merging older green gems into a mega gold crystal!
    if (this.xpGems.length >= HORDE_MAX_XP_GEMS) {
      let mergedVal = value;
      let mergedCount = 0;
      for (let i = this.xpGems.length - 1; i >= 0 && mergedCount < 10; i--) {
        if (!this.xpGems[i].isGold) {
          mergedVal += this.xpGems[i].value;
          this.xpGems.splice(i, 1);
          mergedCount += 1;
        }
      }
      this.xpGems.push({ id: this.nextEntityId++, x, y, z, value: mergedVal, isGold: true, age: 0 });
      return;
    }
    this.xpGems.push({ id: this.nextEntityId++, x, y, z, value, isGold, age: 0 });
  }

  private openHordeUpgradeDraft(): void {
    if (this.phase !== 'playing') return;
    this.clearCameraFeedback();
    this.upgradeTitle = `⚡ 割草潮汐 Lv.${this.hordeLevel} 进化！选 1 项轨道副武器或强化`;
    this.pendingExtraUpgrades = 0;
    this.routeChoices = [];
    const orbitalDefs = buildHordeOrbitalUpgradeDefs(this.hordeOrbitalRanks);
    const stdDefs = pickUpgradeDraft(this.appliedUpgrades, this.rng, this.hunterId);
    const choices: UpgradeDef[] = [];
    if (orbitalDefs.length > 0) {
      const shuffled = [...orbitalDefs].sort(() => this.rng() - 0.5);
      choices.push(...shuffled.slice(0, Math.min(2, shuffled.length)));
    }
    for (const d of stdDefs) {
      if (choices.length >= 3) break;
      choices.push(d);
    }
    this.upgradeChoices = choices.slice(0, 3);
    this.hp = Math.min(this.maxHp, this.hp + Math.round(this.maxHp * 0.28));
    if (!this.mods.shieldLockedZero) this.shield = this.maxShield;
    this.keys.clear();
    this.clearTouchInputs();
    this.phase = 'upgrade';
    this.releasePointerLock();
    this.emitHud(true);
  }

  private openTowerFloorDraft(floorLabel: string): void {
    if (this.phase !== 'playing') return;
    this.clearCameraFeedback();
    this.upgradeTitle = `🌋 抵达 ${floorLabel}！选 1 项强化或动作触发芯片`;
    this.pendingExtraUpgrades = 0;
    this.routeChoices = [];
    const chip = pickRandomTriggerChip(this.rng, this.towerHighestFloor >= 4 ? 'legendary' : 'epic');
    const chipId = `v13-chip-${chip.id}`;
    this.pendingChipChoices.set(chipId, chip);
    const chipCard: UpgradeDef = {
      id: chipId,
      code: 'CHIP · 触发器',
      name: `🧩 ${chip.name}`,
      rarity: chip.rarity,
      desc: chip.desc,
      tag: chip.shortTag,
    };
    const std = pickUpgradeDraft(this.appliedUpgrades, this.rng, this.hunterId);
    this.upgradeChoices = [chipCard, ...std.slice(0, 2)];
    this.hp = Math.min(this.maxHp, this.hp + Math.round(this.maxHp * 0.35));
    if (!this.mods.shieldLockedZero) this.shield = this.maxShield;
    this.keys.clear();
    this.clearTouchInputs();
    this.phase = 'upgrade';
    this.releasePointerLock();
    this.emitHud(true);
  }

  /** V13 Worlds 5 (Vertical Tower), 6A (Extraction Delve) & 6B (Horde Bonk) Per-Frame Update */
  private updateV13WorldModes(_dt: number, worldDt: number): void {
    // 1. Vertical Escape Tower (Rising Lava + 10s Adrenaline + Floor Checkpoints + Summit Tesseract Boss)
    if (this.gameMode === 'vertical-tower') {
      if (!this.campaignTimerFrozen) {
        if (!this.towerBossSpawned) {
          const riseSpd = computeTowerLavaSpeed(this.runElapsedSec, this.towerLavaY, this.playerY);
          this.towerLavaY = Math.min(TOWER_LAVA_LOCK_Y, this.towerLavaY + riseSpd * worldDt);
        } else {
          this.towerLavaY = Math.min(TOWER_LAVA_LOCK_Y, this.towerLavaY + 0.6 * worldDt);
        }

        if (this.towerAdrenalineEnabled && !this.towerBossSpawned) {
          this.adrenalineTimer = Math.max(0, this.adrenalineTimer - worldDt);
          if (this.adrenalineTimer <= 0) {
            this.triggerGameOver('⏱ 10 秒多巴胺续命耗尽！请持续击杀敌人或抢登下一层检查点！');
            return;
          }
        }
      }

      // Check floor milestones (22m, 44m, 66m, 88m) & Summit (102m)
      for (const fl of TOWER_FLOORS) {
        if (fl.index <= this.towerHighestFloor) continue;
        if (this.playerY >= fl.y - 0.8) {
          this.towerHighestFloor = fl.index;
          this.wave = Math.max(this.wave, fl.index);
          if (this.towerAdrenalineEnabled) {
            this.adrenalineTimer = TOWER_ADRENALINE_MAX_SEC;
          }
          const cpNode = this.objectiveNodes.find((o) => o.id === `vt-cp-${fl.index}`);
          if (cpNode) {
            cpNode.completed = true;
            cpNode.flash = 1.0;
          }
          this.sound.playStyleRankUp();
          if (fl.y >= TOWER_TARGET_HEIGHT_M - 0.5 && !this.towerBossSpawned) {
            this.towerBossSpawned = true;
            this.towerLavaY = Math.min(this.towerLavaY, TOWER_LAVA_LOCK_Y);
            const arena = this.getArena();
            this.spawnEnemy('tesseract', [...arena.bossSpawn]);
            this.showBanner('🧊 登顶 102m！熔岩锁定 · 决战可破坏魔方矩阵 Boss！', '#FF4D8D', 3.0);
          } else {
            // Populate upper-tier enemies ahead of the player
            const nextPads = this.getArena().enemySpawnPads.filter((p) => p[1] >= fl.y + 4 && p[1] <= fl.y + 26);
            for (const p of nextPads.slice(0, 4)) {
              if (this.enemies.length >= 16) break;
              const k: EnemyKind = this.rng() < 0.35 ? 'drone' : this.rng() < 0.7 ? 'trooper' : 'stalker';
              this.spawnEnemy(k, [p[0], k === 'drone' ? p[1] + 2.5 : p[1], p[2]]);
            }
            this.openTowerFloorDraft(fl.label);
            return;
          }
        }
      }
    }

    // 2. Extraction Delve (5-Depth Room Clear -> Green Extract Pod vs Red Delve Gate)
    if (this.gameMode === 'extraction-delve') {
      if (!this.delveRoomCleared && this.enemies.length === 0) {
        this.delveRoomCleared = true;
        const cfg = getDelveDepthConfig(this.delveDepth);
        this.sound.playBeaconComplete();
        // Unlock Green Extract Pod & (if depth < 5) Red Delve Gate
        for (const obj of this.objectiveNodes) {
          if (obj.kind === 'extract-pod') {
            obj.active = true;
            obj.locked = false;
            obj.flash = 1.0;
          } else if (obj.kind === 'delve-gate') {
            const hasMore = this.delveDepth < DELVE_MAX_DEPTH;
            obj.active = hasMore;
            obj.locked = !hasMore;
            obj.flash = hasMore ? 1.0 : 0;
          }
        }
        // Spawn vault loot fountain + guaranteed chip on depth >= 2!
        const minRar: RarityId = cfg.depth >= 4 ? 'legendary' : cfg.depth >= 2 ? 'epic' : 'rare';
        for (let i = 0; i < cfg.lootCount; i++) {
          const ang = (i / Math.max(1, cfg.lootCount)) * Math.PI * 2;
          const drop = this.dropLootAt(Math.cos(ang) * 3.5, Math.sin(ang) * 3.5, this.wave + cfg.depth, minRar);
          this.protectedRewardLootIds.add(drop.id);
        }
        if (cfg.depth >= 2 || cfg.hasVaultChest) {
          this.grantTriggerChip(pickRandomTriggerChip(this.rng, cfg.depth >= 4 ? 'legendary' : 'epic'), false);
        }
        this.showBanner(
          cfg.depth >= DELVE_MAX_DEPTH
            ? '🏆 终层肃清！请前往西侧【🟢 撤离舱】带全部神装回永久保险库！'
            : `✨ 第 ${cfg.depth} 层肃清！西侧【🟢 绿舱撤离入库】vs 东侧【🔴 红门深潜第 ${cfg.depth + 1} 层】`,
          '#35F2A1',
          3.2
        );
        this.emitHud(true);
      }

      if (this.delveExtractActive) {
        this.delveExtractTimer = Math.max(0, this.delveExtractTimer - worldDt);
        this.delveExtractSpawnTimer -= worldDt;
        if (this.delveExtractSpawnTimer <= 0 && this.enemies.length < 10 && this.delveExtractTimer > 1.5) {
          this.delveExtractSpawnTimer = 3.2;
          const pads = this.getArena().enemySpawnPads;
          const p = pads[Math.floor(this.rng() * pads.length) % pads.length] ?? [0, 0, -20];
          this.spawnEnemy(this.rng() < 0.45 ? 'raider' : 'trooper', [p[0], p[1], p[2]]);
        }
        if (this.delveExtractTimer <= 0) {
          this.delveExtractActive = false;
          // Commit backpack weapons + equipped/inventory chips + secure case into persistent 24-slot Vault Stash!
          const toStore: StashItemEntry[] = [];
          if (this.secureCaseItem) {
            toStore.push(this.secureCaseItem);
            this.secureCaseItem = null;
          }
          for (const w of this.backpack) {
            toStore.push(createStashWeaponEntry(w));
          }
          for (const ch of this.chipInventory) {
            toStore.push(createStashChipEntry(ch));
          }
          if (toStore.length === 0 && this.weapons[0] && !this.weapons[0].isAwm) {
            toStore.push(createStashWeaponEntry(this.weapons[0]));
          }
          const pushed = pushToVaultStash(this.stashState, toStore);
          this.stashState = {
            ...pushed.next,
            totalExtractions: pushed.next.totalExtractions + 1,
            deepestDelve: Math.max(pushed.next.deepestDelve, this.delveDepth),
          };
          saveVaultStash(this.stashState);
          this.triggerVictory({
            title: `🔐 秘藏深潜 · 第 ${this.delveDepth} 层成功撤离！`,
            subtitle: `安全入库 ${pushed.storedCount} 件战利品（保险库 ${this.stashState.items.length}/${this.stashState.maxCapacity} 格）· 累计撤离 ${this.stashState.totalExtractions} 次`,
            elapsedSec: this.runElapsedSec,
            shardsBonus: 8 + this.delveDepth * 5,
          });
          return;
        }
      }
    }

    // 3. Horde Bonk 3D (5-Min Survivor Chaos + Magnetic XP Gems + 4 Orbital Sub-Weapons)
    if (this.gameMode === 'horde-bonk') {
      this.hordeTimeLeft = Math.max(0, this.hordeTimeLeft - worldDt);
      const elapsedHorde = HORDE_DURATION_SEC - this.hordeTimeLeft;
      this.wave = Math.max(1, 1 + Math.floor(elapsedHorde / 35));

      // Continuous enemy tide strictly capped at HORDE_MAX_ENEMIES (38)
      this.hordeSpawnTimer -= worldDt;
      if (this.hordeSpawnTimer <= 0 && this.enemies.length < HORDE_MAX_ENEMIES) {
        const rate = Math.max(0.32, 1.05 - elapsedHorde / 420);
        this.hordeSpawnTimer = rate;
        const pads = this.getArena().enemySpawnPads;
        const packSize = elapsedHorde > 180 ? 3 : elapsedHorde > 75 ? 2 : 1;
        for (let k = 0; k < packSize && this.enemies.length < HORDE_MAX_ENEMIES; k++) {
          const p = pads[Math.floor(this.rng() * pads.length) % pads.length] ?? [0, 0, -26];
          const kind = pickHordeEnemyKind(elapsedHorde, this.rng);
          const affix: EliteAffixId | undefined =
            elapsedHorde > 90 && this.rng() < 0.14
              ? ELITE_AFFIX_LIST[Math.floor(this.rng() * ELITE_AFFIX_LIST.length) % ELITE_AFFIX_LIST.length]
              : undefined;
          this.spawnEnemy(kind, [p[0] + (this.rng() - 0.5) * 3.0, kind === 'drone' ? 3.2 : p[1], p[2] + (this.rng() - 0.5) * 3.0], affix);
        }
      }

      // 3-Min Mini-Boss (Archon) & 5-Min Final Boss (Tesseract)
      if (!this.hordeBoss3MinSpawned && elapsedHorde >= 180) {
        this.hordeBoss3MinSpawned = true;
        this.spawnEnemy('archon', [...this.getArena().bossSpawn]);
        this.showBanner('⚠ 3 分钟狂潮节点 · 猩红执政官空降！', '#FF3B30', 2.8);
      }
      if (!this.hordeBossFinalSpawned && this.hordeTimeLeft <= 0) {
        this.hordeBossFinalSpawned = true;
        this.spawnEnemy('tesseract', [...this.getArena().bossSpawn]);
        this.showBanner('🧊 5 分钟倒计时归零！击溃终极魔方矩阵收割全图！', '#D875FF', 3.0);
      }

      // Magnetic XP Gems pickup & auto level-up draft
      for (let i = this.xpGems.length - 1; i >= 0; i--) {
        const g = this.xpGems[i];
        g.age += worldDt;
        const dx = this.playerX - g.x;
        const dy = this.playerY + 0.85 - g.y;
        const dz = this.playerZ - g.z;
        const dist = Math.hypot(dx, dy, dz);
        if (dist < 11.5) {
          const pullSpd = 12 + (11.5 - dist) * 2.2;
          const inv = 1 / Math.max(0.05, dist);
          g.x += dx * inv * pullSpd * worldDt;
          g.y += dy * inv * pullSpd * worldDt;
          g.z += dz * inv * pullSpd * worldDt;
        }
        if (dist <= 1.55) {
          this.xpGems.splice(i, 1);
          this.hordeXp += g.value;
          this.sound.playXpPickup(g.isGold);
          if (this.hordeXp >= this.hordeXpNext) {
            this.hordeXp -= this.hordeXpNext;
            this.hordeLevel += 1;
            this.hordeXpNext = getHordeXpForLevel(this.hordeLevel);
            this.openHordeUpgradeDraft();
            return;
          }
        }
      }

      // Orbital Sub-Weapon #1: Orbiting Phase Blades
      const bladeRank = this.hordeOrbitalRanks['orbit-blades'] ?? 0;
      if (bladeRank > 0 && this.orbitalBlades.length > 0) {
        this.hordeOrbitAngle = (this.hordeOrbitAngle + worldDt * (3.2 + bladeRank * 0.65)) % (Math.PI * 2);
        const orbitRad = 2.65 + bladeRank * 0.28;
        for (const [eid, cd] of this.hordeBladeHitCds.entries()) {
          if (cd - worldDt <= 0) this.hordeBladeHitCds.delete(eid);
          else this.hordeBladeHitCds.set(eid, cd - worldDt);
        }
        const bladeDmg = Math.round((44 + bladeRank * 24 + this.wave * 10) * this.mods.damageMult);
        for (let i = 0; i < this.orbitalBlades.length; i++) {
          const ob = this.orbitalBlades[i];
          ob.angle = this.hordeOrbitAngle + (i / this.orbitalBlades.length) * Math.PI * 2;
          ob.x = this.playerX + Math.cos(ob.angle) * orbitRad;
          ob.y = this.playerY + 1.05;
          ob.z = this.playerZ + Math.sin(ob.angle) * orbitRad;
          for (const e of [...this.enemies]) {
            if (e.dead || !this.enemies.includes(e) || this.hordeBladeHitCds.has(e.id)) continue;
            if (Math.hypot(e.x - ob.x, e.y + e.bodyHeight * 0.5 - ob.y, e.z - ob.z) <= e.bodyRadius + 1.05) {
              this.hordeBladeHitCds.set(e.id, 0.34);
              this.damageEnemy(e, bladeDmg, 'cryo', false, 1.25, false, true, [ob.x, ob.y, ob.z], false, false, {
                killSource: 'skill',
              });
              this.hitMarkerHeadshot = false;
            }
          }
        }
      }

      // Orbital Sub-Weapon #2: Autonomous Hover Turret Drones
      const droneRank = this.hordeOrbitalRanks['auto-drones'] ?? 0;
      if (droneRank > 0 && this.autoDrones.length > 0) {
        const droneDmg = Math.round((34 + droneRank * 18 + this.wave * 8) * this.mods.damageMult);
        const fireInt = Math.max(0.24, 0.72 - droneRank * 0.09);
        for (let i = 0; i < this.autoDrones.length; i++) {
          const ad = this.autoDrones[i];
          ad.angle = -this.elapsed * 1.6 + (i / this.autoDrones.length) * Math.PI * 2;
          ad.x = this.playerX + Math.cos(ad.angle) * 1.45;
          ad.y = this.playerY + 2.25 + Math.sin(this.elapsed * 4 + i) * 0.14;
          ad.z = this.playerZ + Math.sin(ad.angle) * 1.45;
          ad.fireCooldown -= worldDt;
          if (ad.fireCooldown <= 0 && this.enemies.length > 0) {
            let bestE: EnemyEntity | null = null;
            let bestD = 28;
            for (const e of this.enemies) {
              if (e.dead) continue;
              const d = Math.hypot(e.x - ad.x, e.y + e.bodyHeight * 0.5 - ad.y, e.z - ad.z);
              if (d < bestD) {
                bestD = d;
                bestE = e;
              }
            }
            if (bestE) {
              ad.fireCooldown = fireInt;
              this.tracers.push({
                x0: ad.x,
                y0: ad.y,
                z0: ad.z,
                x1: bestE.x,
                y1: bestE.y + bestE.bodyHeight * 0.6,
                z1: bestE.z,
                rgb: [1.0, 0.82, 0.2],
                life: 0.12,
                maxLife: 0.12,
                width: 2,
              });
              this.damageEnemy(bestE, droneDmg, 'shock', droneRank >= 4, 1.4, false, true, undefined, false, false, {
                killSource: 'skill',
              });
              this.hitMarkerHeadshot = false;
            }
          }
        }
      }

      // Orbital Sub-Weapon #4: Periodic Auto Orbital Singularity Strike on densest enemy cluster
      const strikeRank = this.hordeOrbitalRanks['orbital-strike'] ?? 0;
      if (strikeRank > 0 && this.enemies.length > 0) {
        this.hordeOrbitalStrikeTimer -= worldDt;
        if (this.hordeOrbitalStrikeTimer <= 0) {
          this.hordeOrbitalStrikeTimer = Math.max(2.6, 6.2 - strikeRank * 0.7);
          const anchor = this.enemies[Math.floor(this.rng() * this.enemies.length)] ?? this.enemies[0];
          const rad = 4.6 + strikeRank * 0.85;
          const sDmg = Math.round((125 + strikeRank * 48 + this.wave * 20) * this.mods.damageMult);
          this.spawnRing(anchor.x, Math.max(0.25, anchor.y + 0.25), anchor.z, [1.0, 0.3, 0.45], rad);
          this.spawnBurst(anchor.x, anchor.y + 0.9, anchor.z, [1.0, 0.3, 0.45], 24);
          this.sound.playNova();
          for (const e of [...this.enemies]) {
            if (e.dead || !this.enemies.includes(e)) continue;
            if (Math.hypot(e.x - anchor.x, e.z - anchor.z) <= rad + e.bodyRadius) {
              this.damageEnemy(e, sDmg, 'incendiary', true, 1.4, false, true, undefined, false, false, {
                killSource: 'skill',
                isExplosive: true,
              });
            }
          }
          this.hitMarkerHeadshot = false;
        }
      }
    }
  }

  public getRenderState(): RenderFrameState {
    const inHolsterGrace =
      this.isKnifeActive() &&
      this.knifeHolsterGraceTimer > 0 &&
      this.knifeHolsterGraceDuration > 0 &&
      this.knifeHolsterFromGunSlot >= 0 &&
      this.knifeHolsterFromGunSlot < this.weapons.length;
    const activeW = inHolsterGrace
      ? this.weapons[this.knifeHolsterFromGunSlot]
      : this.getActiveWeapon();
    const renderKnifeActive = this.isKnifeActive() && !inHolsterGrace;
    const hunterDef = this.getHunterDef();
    const reloadProgress =
      this.reloading && this.reloadDuration > 0
        ? clamp(1 - this.reloadTimer / this.reloadDuration, 0, 1)
        : 0;
    // Smooth 0->1 tuck progress over 32ms (C1 spring in renderer drives silky zero-teleport motion!)
    const quickSwitchTuck = inHolsterGrace
      ? clamp((this.knifeHolsterGraceDuration - this.knifeHolsterGraceTimer) / 0.032, 0.001, 1)
      : 0;
    const weaponTwitchProgress =
      !this.isKnifeActive() && this.weaponTwitchTimer > 0 && this.weaponTwitchDuration > 0
        ? clamp(1 - this.weaponTwitchTimer / this.weaponTwitchDuration, 0.001, 1)
        : 0;
    const weaponDrawProgress =
      !this.isKnifeActive() && this.weaponDrawTimer > 0 && this.weaponDrawDuration > 0
        ? clamp(1 - this.weaponDrawTimer / this.weaponDrawDuration, 0.001, 1)
        : 0;
    const swapDip =
      !inHolsterGrace &&
      weaponTwitchProgress === 0 &&
      weaponDrawProgress === 0 &&
      this.swapTimer > 0 &&
      this.swapDuration > 0
        ? Math.sin(clamp(this.swapTimer / this.swapDuration, 0, 1) * Math.PI)
        : 0;
    const inspectProgress =
      this.inspectTimer > 0 && this.inspectDuration > 0
        ? clamp(1 - this.inspectTimer / this.inspectDuration, 0, 1)
        : 0;
    const knifeDrawProgress =
      renderKnifeActive && this.knifeDrawTimer > 0 && this.knifeDrawDuration > 0
        ? clamp(1 - this.knifeDrawTimer / this.knifeDrawDuration, 0.001, 1)
        : 0;
    const inspectIsSidearm = !this.isKnifeActive() && activeW?.archetype === 'sidearm';
    const meleeSwingProgress =
      this.meleeSwingTimer > 0 && this.meleeSwingDuration > 0
        ? clamp(1 - this.meleeSwingTimer / this.meleeSwingDuration, 0, 1)
        : 0;
    const elementSwitchDip =
      this.elementSwitchTimer > 0 ? Math.sin((this.elementSwitchTimer / 0.22) * Math.PI) : 0;
    const boltPullProgress =
      !renderKnifeActive &&
      activeW?.isAwm &&
      this.awmBoltDelayTimer <= 0 &&
      this.awmBoltTimer > 0 &&
      this.awmBoltCurDuration > 0
        ? clamp(1 - this.awmBoltTimer / this.awmBoltCurDuration, 0.001, 1)
        : 0;
    const jiahaoEmoteProgress =
      this.jiahaoEmoteKind !== 'none' && this.jiahaoEmoteTimer > 0 && this.jiahaoEmoteDuration > 0
        ? clamp(1 - this.jiahaoEmoteTimer / this.jiahaoEmoteDuration, 0.001, 1)
        : 0;
    const c4ActionProgress =
      this.c4ActionKind !== 'none' && this.c4ActionTimer > 0 && this.c4ActionDuration > 0
        ? clamp(1 - this.c4ActionTimer / this.c4ActionDuration, 0.001, 1)
        : 0;
    const strobeActive =
      this.phase === 'playing' &&
      this.hunterId === 'jiahao' &&
      this.jiahaoStrobeTimer > 0 &&
      !this.isKnifeActive();
    const steadyFlashActive = this.isFlashlightVisuallyActive();
    const strobeEyeCare = this.controlPrefs.strobeEyeCareMode ?? true;
    const strobeSpotIntensity = strobeActive
      ? strobeEyeCare
        ? 0.62 + this.jiahaoStrobePulse * 0.44
        : (0.55 + this.jiahaoStrobePulse * 1.55) * Math.max(1.7, this.controlPrefs.flashlightPower ?? 1.7)
      : 0;
    const steadySpotIntensity = steadyFlashActive ? 0.98 : 0;

    return {
      phase: this.phase,
      elapsed: this.elapsed,
      theme: this.theme,
      linework: this.linework,
      arenaId: this.arenaId,
      lowGravPulseAlpha: this.lowGravPulseAlpha,
      hunterId: this.hunterId,
      actionSkillId: hunterDef.actionSkillId,
      actionSkillActive: this.actionSkillActive,
      actionSkillRemaining: this.actionSkillRemaining,
      actionSkillDuration: this.actionSkillDuration,
      timeWarpAlpha: this.timeWarpAlpha,
      riftStormAlpha: this.riftStormAlpha,
      slashArcFlash: this.slashArcFlash,
      slashArcHeavy: this.slashArcHeavy,
      ampCrosshairActive: this.ampCrosshairActive,
      eyePos: this.getEyePos(),
      yaw: this.yaw,
      pitch: this.pitch,
      roll: this.camRoll,
      fovDeg: this.fovDeg,
      fovKick: this.fovKick,
      camPunchPitch: this.camPunchPitch,
      camPunchRoll: this.camPunchRoll,
      shakeMag: this.shakeMag,
      playerX: this.playerX,
      playerY: this.playerY,
      playerZ: this.playerZ,
      activeWeapon: activeW,
      isKnifeActive: renderKnifeActive,
      knifeSkin: this.knifeSkin,
      viewModel: {
        recoilPos: this.vmRecoilPos,
        recoilPitch: this.vmRecoilPitch,
        recoilRoll: this.vmRecoilRoll,
        muzzleFlash: this.vmMuzzleFlash,
        adsAlpha: this.adsAlpha,
        walkPhase: this.vmWalkPhase,
        walkSpeedNorm: this.vmWalkSpeedNorm,
        swayX: this.vmSwayX,
        swayY: this.vmSwayY,
        reloadProgress,
        swapDip,
        slideTilt: this.slideTilt,
        sprintAlpha: this.sprintAlpha,
        crouchAlpha: this.crouchAlpha,
        inspectProgress,
        inspectKind: this.inspectKind,
        meleeSwingProgress,
        meleeSwingHeavy: this.meleeSwingHeavy,
        meleeComboStep: this.meleeComboStep,
        knifeDrawVariant: this.knifeDrawVariant,
        knifeDrawStyle: this.knifeDrawStyle,
        elementSwitchDip,
        knifeDrawProgress,
        inspectChainCount: this.inspectChainCount,
        inspectIsSidearm,
        quickSwitchTuck,
        weaponTwitchProgress,
        weaponDrawProgress,
        boltPullProgress,
        proneAlpha: this.proneAlpha,
        tacticalStanceAlpha: this.tacticalStanceAlpha,
        jiahaoEmoteKind: this.jiahaoEmoteKind,
        jiahaoEmoteProgress,
        jiahaoEmoteBottleReleased: this.jiahaoEmoteBottleReleased,
        c4ActionKind: this.c4ActionKind,
        c4ActionProgress,
        c4ActionReleased: this.c4ActionReleased,
      },
      enemies: this.enemies,
      crates: this.crates,
      jumpPads: this.jumpPads,
      grappleAnchors: this.grappleAnchors,
      grappleBeam: this.grappleBeam,
      activeGrenades: this.activeGrenades,
      singularities: this.singularities,
      homingMissiles: this.homingMissiles,
      meteorStrikes: this.meteorStrikes,
      vaultPortal: this.vaultPortal,
      slotMachine: { ...this.slotMachine },
      upgradeStation: { ...this.upgradeStation },
      activeBarrier: this.activeBarrier,
      swordWaves: this.swordWaves,
      energyOrbs: this.energyOrbs,
      bossCrystals: this.bossCrystals,
      bossLaser: this.bossLaser,
      mines: this.mines,
      thrownWeapons: this.thrownWeapons,
      thrownIcedTeaBottles: this.thrownIcedTeaBottles,
      loots: this.loots,
      inspectedLootId: this.inspectedLootCache?.id ?? null,
      enemyProjectiles: this.enemyProjectiles,
      tracers: this.tracers,
      rings: this.rings,
      particles: this.particles,
      floatingTexts: this.floatingTexts,
      targetDamageAccums: Array.from(this.targetDamageAccumMap.values()),
      damageIndicators: this.damageIndicators,
      crosshairPrefs: { ...this.crosshairPrefs },
      crosshairSpreadPx: activeW
        ? clamp(
            this.computeEffectiveSpreadRad(activeW) * 260 +
              this.crosshairBloom * 0.25 * this.computeAimWeights().wHip,
            4,
            64
          )
        : clamp(6 + this.crosshairBloom, 4, 64),
      hitMarkerTimer: this.hitMarkerTimer,
      hitMarkerMaxTimer: this.hitMarkerMaxTimer,
      hitMarkerCrit: this.hitMarkerCrit,
      hitMarkerHeadshot: this.hitMarkerHeadshot,
      hitMarkerKill: this.hitMarkerKill,
      hitMarkerBreak: this.hitMarkerBreak,
      hitMarkerLayer: this.hitMarkerLayer,
      killFlashTimer: this.killFlashTimer,
      slideSpeedLines: this.slideSpeedLines,
      hitFlash: this.hitFlash,
      shieldBreakFlash: this.shieldBreakFlash,
      reactionFlashTimer: this.reactionFlashTimer,
      reactionFlashColor: this.reactionFlashColor,
      ffylActive: this.ffylActive,
      reloading: this.reloading,
      reloadPct: Math.round(reloadProgress * 100),
      activeReload: { ...this.activeReload },
      styleRank: this.styleRank,
      styleMeterPct: this.getStyleMeterPct(),
      styleDamageMult: this.getStyleDamageMult(),
      styleCooldownRate: this.getStyleCooldownRate(),
      styleEvents: this.styleEvents,
      styleRankPop: this.styleRankPop,
      ripperHeat: this.ripperHeat,
      orderCharge: this.orderCharge,
      anarchyStacks: this.anarchyStacks,
      vaultCoins: this.vaultCoins,
      parriedProjectiles: this.parriedProjectiles,
      riftPylons: this.riftPylons,
      vaultBeacon: this.vaultBeacon ? { ...this.vaultBeacon } : null,
      vaultShrine: this.vaultShrine ? { ...this.vaultShrine } : null,
      hazardPools: this.hazardPools,
      microMissiles: this.microMissiles,
      parryFlashTimer: this.parryFlashTimer,
      rhythmMode: this.rhythmMode,
      beatPhase: this.getBeatPhase(),
      beatOnWindow: this.rhythmMode && this.isOnBeatWindow(),
      beatStreak: this.beatStreak,
      beatHitFlashTimer: this.beatHitFlashTimer,
      beatFlowActive: this.rhythmMode && this.beatFlowActive,
      gameMode: this.gameMode,
      bulletTimeMode: this.bulletTimeMode,
      worldTimeScale: this.worldTimeScale,
      trainScrollDist: this.trainScrollDist,
      objectiveNodes: this.objectiveNodes,
      trainLasers: this.trainLasers,
      speedrunTimerSec: this.speedrunTimerSec,
      speedrunTargetsLeft: this.gameMode === 'speedrun' ? this.enemies.length : 0,
      speedrunTargetsTotal: this.speedrunTargetsTotal,
      activeDiscardSkill: this.getActiveDiscardSkill(),
      lastDiscardSkill: this.lastDiscardSkill,
      discardFlashTimer: this.discardFlashTimer,
      trainEscapeActive: this.trainEscapeActive,
      trainEscapeTimer: this.trainEscapeTimer,
      trainVaultUnlocked: this.trainVaultUnlocked,
      impactFrameAlpha: this.phase === 'playing' ? clamp(this.impactFrameTimer / IMPACT_FRAME_DURATION, 0, 1) : 0,
      impactVictimId: this.phase === 'playing' && this.impactFrameTimer > 0 ? this.impactVictimId : null,
      impactVictimPose: this.phase === 'playing' && this.impactFrameTimer > 0 ? this.impactVictimPose : null,
      jiahaoFootC4Timer: this.phase === 'playing' ? this.jiahaoFootC4Timer : 0,
      jiahaoFootC4MaxTimer: this.phase === 'playing' ? this.jiahaoFootC4MaxTimer : 0.6,
      jiahaoFootC4Stage: this.phase === 'playing' ? this.jiahaoFootC4Stage : null,
      jiahaoJetBoostAlpha:
        this.phase === 'playing'
          ? clamp(this.jiahaoJetBoostTimer / this.jiahaoJetBoostDuration, 0, 1)
          : 0,
      jiahaoJetStallAlpha:
        this.phase === 'playing'
          ? clamp(this.jiahaoJetStallTimer / this.jiahaoJetStallDuration, 0, 1)
          : 0,
      jiahaoKineticBoostAlpha:
        this.phase === 'playing' && this.hunterId === 'jiahao'
          ? clamp(this.jiahaoKineticBoostTimer / Math.max(0.1, this.getEffectiveJiahaoKineticDuration()), 0, 1)
          : 0,
      laserActive: this.isLaserBeamVisible(),
      laserFocused: this.tacticalStanceAlpha > 0.12,
      laserHitPos: this.laserHitValid ? this.laserHitPosBuf : null,
      laserHitDist: this.laserHitDist,
      laserHitEnemy: this.laserHitEnemy,
      awmScopeZoom: this.awmScopeZoom,
      awmScopeZoomAlpha: this.awmScopeZoomAlpha,
      kickAnimAlpha: this.phase === 'playing' ? clamp(this.kickAnimTimer / 0.28, 0, 1) : 0,
      towerLavaActive: this.gameMode === 'vertical-tower',
      towerLavaY: this.towerLavaY,
      xpGems: this.xpGems,
      orbitalBlades: this.orbitalBlades,
      autoDrones: this.autoDrones,
      ...this.computeJiahaoThirdPersonCameraState(jiahaoEmoteProgress),
      jiahaoStrobeActive: strobeActive,
      jiahaoStrobeAlpha: strobeActive
        ? clamp(this.jiahaoStrobeTimer / this.jiahaoStrobeDuration, 0, 1)
        : 0,
      jiahaoStrobePulse: strobeActive ? this.jiahaoStrobePulse : 0,
      jiahaoStrobeEmitterDist: this.jiahaoStrobeEmitterDist,
      flashlightActive: steadyFlashActive,
      flashlightIntensity: Math.max(
        steadySpotIntensity * (this.controlPrefs.flashlightPower ?? 1.0),
        strobeSpotIntensity
      ),
      flashlightRange: strobeActive
        ? strobeEyeCare
          ? Math.max(34, this.controlPrefs.flashlightRange ?? 30)
          : Math.max(60, this.controlPrefs.flashlightRange ?? 60)
        : (this.controlPrefs.flashlightRange ?? 30),
      flashlightConeScale: strobeActive
        ? strobeEyeCare
          ? (this.controlPrefs.flashlightConeScale ?? 1.0)
          : Math.max(1.5, this.controlPrefs.flashlightConeScale ?? 1.5)
        : (this.controlPrefs.flashlightConeScale ?? 1.0),
      flashlightStrobeColor: strobeActive && this.jiahaoStrobePulse > 0.08,
      flashlightEyeCare: strobeActive && strobeEyeCare,
    };
  }

  /** V13.1 Compute wall-safe & floor-safe 360-deg third-person orbit camera state for Weilong's iced-tea shot */
  private computeJiahaoThirdPersonCameraState(emoteP: number): {
    jiahaoThirdPersonAlpha: number;
    jiahaoEmoteBodyYaw: number;
    jiahaoEmoteCamYaw: number;
    jiahaoEmoteCamPitch: number;
    jiahaoEmoteCamDist: number;
  } {
    if (
      this.phase !== 'playing' ||
      this.hunterId !== 'jiahao' ||
      this.jiahaoEmoteKind !== 'iced-tea-shot' ||
      emoteP <= 0
    ) {
      return {
        jiahaoThirdPersonAlpha: 0,
        jiahaoEmoteBodyYaw: this.yaw,
        jiahaoEmoteCamYaw: this.yaw,
        jiahaoEmoteCamPitch: this.pitch,
        jiahaoEmoteCamDist: 0,
      };
    }

    const sm = (lo: number, hi: number, x: number): number => {
      const u = clamp((x - lo) / Math.max(1e-5, hi - lo), 0, 1);
      return u * u * (3 - 2 * u);
    };
    const alpha = sm(0.0, 0.1, emoteP) * (1 - sm(0.9, 1.0, emoteP));
    const camYaw = this.jiahaoEmoteBodyYaw + this.jiahaoEmoteCamYawOffset;
    const camPitch = this.jiahaoEmoteCamPitch;
    const camFwd = cameraForward(camYaw, camPitch);
    const backDir: Vec3 = [-camFwd[0], -camFwd[1], -camFwd[2]];
    const pivot: Vec3 = [this.playerX, this.playerY + 1.32, this.playerZ];
    let safeDist = this.jiahaoEmoteCamDist;

    // Pull orbit camera cleanly in front of walls/pillars/ceilings
    const camBlock = raycastWorldGeometry(pivot, backDir, safeDist + 0.3);
    if (camBlock.hit) {
      safeDist = clamp(camBlock.dist - 0.3, 0.78, safeDist);
    }
    // Keep camera safely above the ground when orbiting at upward-tilted low angles
    const camX = pivot[0] + backDir[0] * safeDist;
    const camY = pivot[1] + backDir[1] * safeDist;
    const camZ = pivot[2] + backDir[2] * safeDist;
    const floorAtCam = sampleDropFloorHeight(camX, camZ, this.arenaId, pivot[1] + 0.5);
    if (camY < floorAtCam + 0.28 && backDir[1] < -0.02) {
      const maxDistForFloor = (pivot[1] - (floorAtCam + 0.28)) / -backDir[1];
      safeDist = clamp(maxDistForFloor, 0.78, safeDist);
    }

    return {
      jiahaoThirdPersonAlpha: alpha,
      jiahaoEmoteBodyYaw: this.jiahaoEmoteBodyYaw,
      jiahaoEmoteCamYaw: camYaw,
      jiahaoEmoteCamPitch: camPitch,
      jiahaoEmoteCamDist: safeDist,
    };
  }

  public buildHudSnapshot(): HudSnapshot {
    const hunterDef = this.getHunterDef();
    const mayhem = this.getMayhemDef();
    const bossEntity = this.enemies.find(
      (e) =>
        (e.kind === 'boss' ||
          e.kind === 'archon' ||
          e.kind === 'tesseract' ||
          (e.kind === 'reaper' && !e.isPhantomClone)) &&
        !e.dead
    );
    const isOpenVoidMap = this.getArena().hasGroundPlane === false;
    const goblinEntity = this.enemies.find((e) => {
      if (e.kind !== 'goblin' || e.dead) return false;
      if (!isOpenVoidMap) return true;
      const hd = Math.hypot(e.x - this.playerX, e.z - this.playerZ);
      return hd < 34 || e.shield < e.maxShield || e.flesh < e.maxFlesh;
    });
    const skillMaxCd = this.getEffectiveActionSkillCooldown();
    const reloadPct =
      this.reloading && this.reloadDuration > 0
        ? Math.min(100, Math.round((1 - this.reloadTimer / this.reloadDuration) * 100))
        : 0;
    const crystalsAlive = this.bossCrystals.filter((c) => c.active && c.hp > 0).length;
    const nearbyGroundLoots: NearbyLootEntry[] = this.loots
      .map((l) => ({
        id: l.id,
        distance: Number(
          Math.hypot(l.x - this.playerX, l.y - this.playerY, l.z - this.playerZ).toFixed(1)
        ),
        weapon: { ...l.weapon },
      }))
      .filter((entry) => entry.distance <= 14.0)
      .sort((a, b) => a.distance - b.distance);
    const playerStats: PlayerStatsSummary = {
      moveSpeed: Number(this.moveSpeed.toFixed(2)),
      damageMult: Number(compressMultiplier(this.mods.damageMult, 1.45, 2.25).toFixed(2)),
      fireRateMult: Number(compressMultiplier(this.mods.fireRateMult, 1.35, 1.8).toFixed(2)),
      reloadSpeedMult: Number(this.mods.reloadSpeedMult.toFixed(2)),
      critChanceBonus: Number(this.mods.critChanceBonus.toFixed(2)),
      critMultBonus: Number(this.mods.critMultBonus.toFixed(2)),
      elementBonus: Number(this.mods.elementBonus.toFixed(2)),
      pierceBonus: this.mods.pierceBonus,
    };

    return {
      phase: this.phase,
      arenaId: this.arenaId,
      arenaName: this.getArena().name,
      lowGravPulseActive: this.lowGravPulseTimer > 0,
      lowGravPulseLeft: Number(this.lowGravPulseTimer.toFixed(1)),
      hunterId: this.hunterId,
      actionSkillId: hunterDef.actionSkillId,
      actionSkillName: hunterDef.actionSkillName,
      actionSkillActive: this.actionSkillActive,
      actionSkillTimeLeft: Math.max(0, Number(this.actionSkillRemaining.toFixed(1))),
      actionSkillDuration: this.actionSkillDuration,
      grenadeMod: this.grenadeMod,
      grenadeReadyPct:
        this.grenadeCooldown <= 0
          ? 100
          : Math.round((1 - this.grenadeCooldown / Math.max(0.1, this.grenadeMaxCooldown)) * 100),
      grappleReadyPct:
        this.grappleCooldown <= 0
          ? 100
          : Math.round((1 - this.grappleCooldown / Math.max(0.1, this.grappleMaxCooldown)) * 100),
      doubleJumpReady: this.doubleJumpAvailable,
      nearbyTerminal: this.nearbyTerminal ? { ...this.nearbyTerminal } : null,
      vaultPortalActive: Boolean(this.vaultPortal?.active),
      vaultPortalLabel: this.vaultPortal?.active ? (this.vaultPortal.title ?? '秘藏传送门已开启') : null,
      comicCallout: this.comicCallout ? { ...this.comicCallout } : null,
      crosshairPrefs: { ...this.crosshairPrefs },
      knifeSkin: this.knifeSkin,
      isKnifeActive: this.isKnifeActive(),
      pointerLocked: this.pointerLocked,
      sensitivity: this.sensitivity,
      aimPrefs: cloneAimPrefs(this.aimPrefs),
      masterVolume: this.masterVolume,
      wave: this.wave,
      enemiesRemaining: this.enemies.length + this.spawnQueue.length,
      score: this.score,
      bestScore: this.bestScore,
      kills: this.kills,
      headshots: this.headshots,
      combo: this.combo,
      comboTimer: this.comboTimer,
      styleRank: this.styleRank,
      styleScoreMult: STYLE_RANK_META[this.styleRank].scoreMult,
      styleDamageMult: this.getStyleDamageMult(),
      styleCooldownRate: this.getStyleCooldownRate(),
      maxStyleRankRun: this.maxStyleRankRun,
      hp: Math.ceil(this.hp),
      maxHp: this.maxHp,
      shield: Math.ceil(this.shield),
      maxShield: this.maxShield,
      shieldRecharging:
        !this.mods.shieldLockedZero &&
        this.shieldRegenDelay <= 0 &&
        this.shield < this.maxShield &&
        !this.ffylActive,
      dashReadyPct:
        this.dashCooldown <= 0 || this.isActionSkillActiveFor('rift-blade-storm')
          ? 100
          : Math.round((1 - this.dashCooldown / Math.max(0.1, this.dashMaxCooldown)) * 100),
      novaReadyPct: this.actionSkillActive
        ? 0
        : this.novaCooldown <= 0
          ? 100
          : Math.round((1 - this.novaCooldown / Math.max(0.1, skillMaxCd)) * 100),
      stance: this.getMovementStance(),
      controlPrefs: this.getCachedControlPrefsSnap(),
      ffylActive: this.ffylActive,
      ffylTimeLeft: Math.max(0, Number(this.ffylTimeLeft.toFixed(1))),
      ffylMaxTime: this.ffylMaxTime,
      waveFfylCount: this.waveFfylCount,
      secondWindBuffTimer: Number(this.secondWindBuffTimer.toFixed(1)),
      weapons: this.weapons.map((w) => ({ ...w })),
      backpack: this.backpack.map((w) => ({ ...w })),
      backpackCapacity: this.backpackCapacity,
      nearbyGroundLoots,
      playerStats,
      activeSlot: this.activeSlot,
      lastGunSlot: this.lastGunSlot,
      reloading: this.reloading,
      reloadPct,
      perfectReloadBuff: this.activeReload.perfectBuffShots > 0,
      ripperHeat: this.ripperHeat,
      orderCharge: this.orderCharge,
      anarchyStacks: this.anarchyStacks,
      adsActive: this.adsAlpha > 0.45,
      inspectedLoot: this.inspectedLootCache ? { ...this.inspectedLootCache.weapon } : null,
      inspectBanner: this.inspectBanner ? { ...this.inspectBanner } : null,
      leaderboard: this.getCachedLeaderboardSnap(),
      lastRunRank: this.lastRunRank,
      waveContract: this.waveContract ? { ...this.waveContract } : null,
      goblinActive: Boolean(goblinEntity),
      goblinTimeLeft: goblinEntity ? Math.max(0, Math.ceil(goblinEntity.escapeTimer ?? 0)) : 0,
      mayhemLevel: this.mayhemLevel,
      mayhemModifierText: `${mayhem.badge} ${mayhem.modifierTitle}：${mayhem.modifierDesc}`,
      dailySeed: this.dailySeed,
      meta: this.getCachedMetaSnap(),
      runShardsEarned: this.runShardsEarned,
      newCodexDiscoveries: [...this.newCodexDiscoveries],
      boss: bossEntity
        ? {
            name: bossEntity.name,
            kind:
              bossEntity.kind === 'reaper'
                ? 'reaper'
                : bossEntity.kind === 'tesseract'
                  ? 'tesseract'
                  : bossEntity.kind === 'archon'
                    ? 'archon'
                    : 'boss',
            shield: Math.ceil(bossEntity.shield),
            maxShield: bossEntity.maxShield,
            armor: Math.ceil(bossEntity.armor),
            maxArmor: bossEntity.maxArmor,
            flesh: Math.ceil(bossEntity.flesh),
            maxFlesh: bossEntity.maxFlesh,
            shieldInvuln: Boolean(bossEntity.shieldInvuln),
            crystalsAlive,
            stunned: bossEntity.state === 'stunned',
            overdrive: Boolean(bossEntity.phase2Triggered),
            ...(bossEntity.kind === 'tesseract' && bossEntity.modularParts
              ? {
                  partsAlive: bossEntity.modularParts.filter((p) => p.alive).length,
                  partsTotal: bossEntity.modularParts.length,
                  shieldPartsAlive: bossEntity.modularParts.filter((p) => p.alive && p.kind === 'shield').length,
                }
              : {}),
          }
        : null,
      upgradeChoices: this.upgradeChoices,
      appliedUpgrades: [...this.appliedUpgrades],
      legendariesFound: this.legendariesFound,
      bannerText: this.bannerText,
      bannerColor: this.bannerColor,
      coinCharges: this.coinCharges,
      coinMaxCharges: this.coinMaxCharges,
      coinChargePct:
        this.coinCharges >= this.coinMaxCharges
          ? 100
          : Math.min(100, Math.round((this.coinRechargeTimer / 3.2) * 100)),
      enchantScrolls: this.enchantScrolls,
      waveMode: this.waveMode,
      adrenalineTimer: Number(this.adrenalineTimer.toFixed(1)),
      adrenalineMaxTimer:
        this.gameMode === 'vertical-tower' ? TOWER_ADRENALINE_MAX_SEC : this.adrenalineMaxTimer,
      beaconProgress: this.vaultBeacon ? Math.round(this.vaultBeacon.progress) : 0,
      beaconInside: Boolean(this.vaultBeacon?.inside),
      pylonsAlive: this.riftPylons.filter((p) => p.active && p.hp > 0).length,
      pylonsTotal: this.pylonsTotal,
      mountainStacks: this.mountainStacks,
      pendingExtraUpgrades: this.pendingExtraUpgrades,
      routeChoices: this.routeChoices.map((r) => ({ ...r })),
      rhythmMode: this.rhythmMode,
      beatStreak: this.beatStreak,
      gameMode: this.gameMode,
      bulletTimeMode: this.bulletTimeMode,
      worldTimeScale: Number(this.worldTimeScale.toFixed(3)),
      skyCoresBroken: this.objectiveNodes.filter((n) => n.kind === 'sky-core' && n.completed).length,
      skyCoresTotal: this.objectiveNodes.filter((n) => n.kind === 'sky-core').length,
      skyBossSpawned: this.skyBossSpawned,
      skyVoidRespawns: this.skyVoidRespawns,
      trainCarIndex: this.gameMode === 'train-heist' ? this.getTrainCarIndex() : 1,
      trainEngineDestroyed: this.trainEngineDestroyed,
      trainEscapeActive: this.trainEscapeActive,
      trainEscapeTimer: Number(this.trainEscapeTimer.toFixed(1)),
      speedrunCourseId: this.speedrunCourseId,
      speedrunTimerSec: Number(this.speedrunTimerSec.toFixed(2)),
      speedrunTargetsLeft: this.gameMode === 'speedrun' ? this.enemies.length : 0,
      speedrunTargetsTotal: this.speedrunTargetsTotal,
      speedrunBest: this.speedrunBestCache ? { ...this.speedrunBestCache } : null,
      activeDiscardSkill: this.getActiveDiscardSkill(),
      victorySummary: this.victorySummary ? { ...this.victorySummary } : null,
      worldTier: this.worldTier,
      upgradeTitle: this.upgradeTitle,
      trainVaultUnlocked: this.trainVaultUnlocked,
      trainBossSpawned: this.trainBossSpawned,
      speedrunRushEnabled: this.speedrunRushEnabled,
      speedrunRushActive: this.speedrunRushActive,
      speedrunRushStageIndex: this.speedrunRushStageIndex,
      speedrunRushTotalStages: SPEEDRUN_COURSES.length,
      speedrunRushElapsedSec: Number(this.speedrunRushElapsedSec.toFixed(2)),
      speedrunRushBest: this.speedrunRushBestCache ? { ...this.speedrunRushBestCache } : null,
      speedrunDeltaSec:
        this.gameMode === 'speedrun'
          ? this.speedrunRushActive
            ? this.speedrunRushBestCache
              ? Number((this.speedrunRushElapsedSec - this.speedrunRushBestCache.bestTimeSec).toFixed(2))
              : null
            : this.speedrunBestCache
              ? Number((this.speedrunTimerSec - this.speedrunBestCache.bestTimeSec).toFixed(2))
              : null
          : null,
      trainRouteId: this.trainRouteId,
      trainEnginesBroken: this.objectiveNodes.filter((n) => n.kind === 'train-engine' && n.completed).length,
      trainEnginesTotal: this.objectiveNodes.filter((n) => n.kind === 'train-engine').length,
      speedrunRespawns: this.speedrunRespawns,
      speedrunCheckpointIndex: this.speedrunCheckpointIndex,
      speedrunCheckpointsTotal: this.speedrunCheckpointsTotal,
      campaignEnabled: this.campaignEnabled,
      campaignActive: this.campaignActive,
      campaignStartStageIndex: this.campaignStartStageIndex,
      campaignStageIndex: this.campaignStageIndex,
      campaignTotalStages: CAMPAIGN_STAGES.length,
      campaignElapsedSec: Number(this.campaignElapsedSec.toFixed(2)),
      campaignBest: this.campaignBestCache ? { ...this.campaignBestCache } : null,
      campaignRetries: this.campaignRetries,
      campaignCurrentStageName: CAMPAIGN_STAGES[this.campaignStageIndex]?.shortName ?? '圣城广场',
      campaignTimerFrozen: this.campaignActive && this.campaignTimerFrozen,
      musicVolume: this.musicVolume,
      musicSelection: this.musicSelection,
      activeMusicTrackId: this.activeMusicTrackId,
      activeMusicTrackName: getMusicTrackMeta(this.activeMusicTrackId).name,
      activeMusicBpm: this.getActiveMusicBpm(),
      isProne: this.isProne,
      dragonStepStreak: this.dragonStepStreak,
      jiahaoAutoDragonStep: this.jiahaoAutoDragonStep,
      jiahaoMissPenaltyMode: this.jiahaoMissPenaltyMode,
      jiahaoMissStreak: this.jiahaoMissStreak,
      jiahaoFootC4Timer: Number(this.jiahaoFootC4Timer.toFixed(2)),
      jiahaoFootC4MaxTimer: Number(this.jiahaoFootC4MaxTimer.toFixed(2)),
      jiahaoFootC4Stage: this.phase === 'playing' ? this.jiahaoFootC4Stage : null,
      awmBoltPct:
        !this.isKnifeActive() &&
        this.getActiveWeapon()?.isAwm &&
        (this.awmBoltDelayTimer > 0 || this.awmBoltTimer > 0)
          ? Number(
              (this.awmBoltDelayTimer > 0
                ? 0.02
                : clamp(1 - this.awmBoltTimer / Math.max(0.01, this.awmBoltCurDuration), 0.01, 1)
              ).toFixed(3)
            )
          : 0,
      activeC4Count: this.activeGrenades.filter((g) => g.isStickyC4 && !g.isFootSelfC4).length,
      tacticalStanceActive: this.tacticalStanceAlpha > 0.35,
      tacticalStancePreferred: this.tacticalStancePreferred,
      laserEnabled: this.laserEnabled,
      flashlightEnabled: this.flashlightEnabled,
      tacWheelOpen: this.phase === 'playing' && this.tacWheelOpen,
      tacWheelHover: this.tacWheelHover,
      tacWheelCursorX: Number(this.tacWheelCursorX.toFixed(3)),
      tacWheelCursorY: Number(this.tacWheelCursorY.toFixed(3)),
      awmScopeZoom: this.awmScopeZoom,
      jiahaoAwmTier: this.jiahaoAwmTier,
      jiahaoAwmXp: this.jiahaoAwmXp,
      jiahaoAwmXpNext: getJiahaoAwmXpForTier(this.jiahaoAwmTier),
      jiahaoAwmOverclocks: this.jiahaoAwmOverclocks,
      jiahaoPrecisionStacks: this.jiahaoPrecisionStacks,
      jiahaoParryEmpoweredShots: this.jiahaoParryEmpoweredShots,
      jiahaoEmoteKind: this.jiahaoEmoteKind,
      kickReadyPct:
        this.kickCooldown <= 0
          ? 100
          : Math.round((1 - this.kickCooldown / Math.max(0.1, this.kickMaxCooldown)) * 100),
      pogoStreak: this.pogoStreak,
      recoilJumpEnabled: this.recoilJumpEnabled,
      equippedChips: this.equippedChips.map((c) => ({ ...c })),
      chipInventory: this.chipInventory.map((c) => ({ ...c })),
      chipFlashToast: this.chipFlashToast,
      towerLavaY: Number(this.towerLavaY.toFixed(1)),
      towerPlayerHeightM: Math.max(0, Math.round(this.playerY)),
      towerTargetHeightM: TOWER_TARGET_HEIGHT_M,
      towerFloorIndex: this.towerHighestFloor,
      towerTotalFloors: TOWER_FLOORS.length,
      towerAdrenalineEnabled: this.towerAdrenalineEnabled,
      towerBest: this.towerBestCache ? { ...this.towerBestCache } : null,
      delveDepth: this.delveDepth,
      delveMaxDepth: DELVE_MAX_DEPTH,
      delveRoomCleared: this.delveRoomCleared,
      delveExtractActive: this.delveExtractActive,
      delveExtractTimer: Number(this.delveExtractTimer.toFixed(1)),
      secureCaseItem: this.secureCaseItem ? { ...this.secureCaseItem } : null,
      stashState: {
        ...this.stashState,
        items: this.stashState.items.map((it) => ({ ...it })),
      },
      selectedStashLoadoutUids: [...this.selectedStashLoadoutUids],
      hordeTimeLeft: Number(this.hordeTimeLeft.toFixed(1)),
      hordeMaxTime: HORDE_DURATION_SEC,
      hordeLevel: this.hordeLevel,
      hordeXp: this.hordeXp,
      hordeXpNext: this.hordeXpNext,
      hordeOrbitalRanks: { ...this.hordeOrbitalRanks },
      hordeBestKills: this.hordeBestKills,
      canRetryBoss: this.canRetryActiveBoss(),
      introCard:
        this.phase === 'playing' && this.introCard
          ? {
              ...this.introCard,
              timeLeft: Number(this.introCard.timeLeft.toFixed(2)),
            }
          : null,
      jiahaoStrobeActive:
        this.phase === 'playing' && this.hunterId === 'jiahao' && this.jiahaoStrobeTimer > 0,
      jiahaoStrobeCooldown: Number(this.jiahaoStrobeCooldown.toFixed(1)),
      jiahaoStrobeMaxCooldown: this.jiahaoStrobeMaxCooldown,
      jiahaoStrobeReadyPct:
        this.jiahaoStrobeCooldown <= 0
          ? 100
          : Math.round(
              (1 - this.jiahaoStrobeCooldown / Math.max(0.1, this.jiahaoStrobeMaxCooldown)) * 100
            ),
      jiahaoStrobeDurationLeft: Number(this.jiahaoStrobeTimer.toFixed(2)),
    };
  }

  public emitHud(immediate = false): void {
    if (immediate || this.phase !== 'playing') {
      this.hudDirty = false;
      this.hudFlushAccum = 0;
      this.hudEmitAccum = 0;
      this.onHud(this.buildHudSnapshot());
      return;
    }
    this.hudDirty = true;
  }
}
