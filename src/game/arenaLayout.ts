import type { Vec3 } from '../engine/math3d';
import type { ArenaBounds, ArenaConfig, ArenaId, BoxCollider, RampDef } from './types';

export const ARENA_HALF = 32;
export const WALL_HEIGHT = 6.5;
export const PLATFORM_Y = 2.6;
export const DAIS_Y = 0.65;
export const CITADEL_DECK_Y = 3.2;
export const CITADEL_CORE_Y = 1.2;
export const STEP_HEIGHT = 0.48;
export const PLAYER_RADIUS = 0.55;
export const PLAYER_HEIGHT = 1.82;
export const PLAYER_HEIGHT_CROUCH = 1.24;
export const PLAYER_HEIGHT_SLIDE = 1.08;
export const PLAYER_HEIGHT_PRONE = 0.72;
export const PLAYER_EYE_STAND = 1.66;
export const PLAYER_EYE_CROUCH = 1.16;
export const PLAYER_EYE_SLIDE = 0.96;
export const PLAYER_EYE_PRONE = 0.52;
export const PLAYER_EYE_FFYL = 0.86;

export const PLAYER_SPAWN: Vec3 = [0, 0, 17.5];

/**
 * STAGE 1: KAIROS VAULT PLAZA (64m x 64m classic multi-level fortress arena).
 */
export const ARENA_BOXES: readonly BoxCollider[] = [
  // Perimeter Fortress Walls (outer 1.2m shell around [-32, 32])
  { id: 'wall-n', minX: -33.2, maxX: 33.2, minY: 0, maxY: WALL_HEIGHT, minZ: -33.2, maxZ: -32, walkableTop: false, kind: 'wall' },
  { id: 'wall-s', minX: -33.2, maxX: 33.2, minY: 0, maxY: WALL_HEIGHT, minZ: 32, maxZ: 33.2, walkableTop: false, kind: 'wall' },
  { id: 'wall-w', minX: -33.2, maxX: -32, minY: 0, maxY: WALL_HEIGHT, minZ: -32, maxZ: 32, walkableTop: false, kind: 'wall' },
  { id: 'wall-e', minX: 32, maxX: 33.2, minY: 0, maxY: WALL_HEIGHT, minZ: -32, maxZ: 32, walkableTop: false, kind: 'wall' },

  // Central Raised Vault Dais (walkable via 4 approach ramps)
  { id: 'central-dais', minX: -5.2, maxX: 5.2, minY: 0, maxY: DAIS_Y, minZ: -5.2, maxZ: 5.2, walkableTop: true, kind: 'dais' },

  // Elevated West & East Flank Platforms (y = 2.6m)
  { id: 'plat-w', minX: -26.5, maxX: -16.5, minY: 0, maxY: PLATFORM_Y, minZ: -10, maxZ: 10, walkableTop: true, kind: 'platform' },
  { id: 'plat-e', minX: 16.5, maxX: 26.5, minY: 0, maxY: PLATFORM_Y, minZ: -10, maxZ: 10, walkableTop: true, kind: 'platform' },

  // Chest-high tactical parapets along inner edges of West & East platforms (with center gap to jump down)
  { id: 'para-w-n', minX: -17.3, maxX: -16.5, minY: PLATFORM_Y, maxY: PLATFORM_Y + 1.05, minZ: -9.5, maxZ: -2.4, walkableTop: false, kind: 'parapet' },
  { id: 'para-w-s', minX: -17.3, maxX: -16.5, minY: PLATFORM_Y, maxY: PLATFORM_Y + 1.05, minZ: 2.4, maxZ: 9.5, walkableTop: false, kind: 'parapet' },
  { id: 'para-e-n', minX: 16.5, maxX: 17.3, minY: PLATFORM_Y, maxY: PLATFORM_Y + 1.05, minZ: -9.5, maxZ: -2.4, walkableTop: false, kind: 'parapet' },
  { id: 'para-e-s', minX: 16.5, maxX: 17.3, minY: PLATFORM_Y, maxY: PLATFORM_Y + 1.05, minZ: 2.4, maxZ: 9.5, walkableTop: false, kind: 'parapet' },

  // 4 Medium Tactical Cover Pillars framing the central Vault plaza
  { id: 'pillar-nw', minX: -12.1, maxX: -8.9, minY: 0, maxY: 4.1, minZ: -12.1, maxZ: -8.9, walkableTop: false, kind: 'pillar' },
  { id: 'pillar-ne', minX: 8.9, maxX: 12.1, minY: 0, maxY: 4.1, minZ: -12.1, maxZ: -8.9, walkableTop: false, kind: 'pillar' },
  { id: 'pillar-sw', minX: -12.1, maxX: -8.9, minY: 0, maxY: 4.1, minZ: 8.9, maxZ: 12.1, walkableTop: false, kind: 'pillar' },
  { id: 'pillar-se', minX: 8.9, maxX: 12.1, minY: 0, maxY: 4.1, minZ: 8.9, maxZ: 12.1, walkableTop: false, kind: 'pillar' },

  // 4 Chest-High Tactical Cover Bunkers
  { id: 'bunker-n', minX: -2.4, maxX: 2.4, minY: 0, maxY: 1.28, minZ: -17.4, maxZ: -15.8, walkableTop: true, kind: 'bunker' },
  { id: 'bunker-s', minX: 5.2, maxX: 9.2, minY: 0, maxY: 1.28, minZ: 13.8, maxZ: 15.4, walkableTop: true, kind: 'bunker' },
  { id: 'bunker-nw', minX: -11.5, maxX: -7.5, minY: 0, maxY: 1.28, minZ: -22.2, maxZ: -20.6, walkableTop: true, kind: 'bunker' },
  { id: 'bunker-ne', minX: 7.5, maxX: 11.5, minY: 0, maxY: 1.28, minZ: -22.2, maxZ: -20.6, walkableTop: true, kind: 'bunker' },

  // 4 Corner Kairos Vault Obelisk Beacons
  { id: 'obelisk-nw', minX: -30.4, maxX: -27.8, minY: 0, maxY: 8.2, minZ: -30.4, maxZ: -27.8, walkableTop: false, kind: 'obelisk' },
  { id: 'obelisk-ne', minX: 27.8, maxX: 30.4, minY: 0, maxY: 8.2, minZ: -30.4, maxZ: -27.8, walkableTop: false, kind: 'obelisk' },
  { id: 'obelisk-sw', minX: -30.4, maxX: -27.8, minY: 0, maxY: 8.2, minZ: 27.8, maxZ: 30.4, walkableTop: false, kind: 'obelisk' },
  { id: 'obelisk-se', minX: 27.8, maxX: 30.4, minY: 0, maxY: 8.2, minZ: 27.8, maxZ: 30.4, walkableTop: false, kind: 'obelisk' },
];

export const ARENA_RAMPS: readonly RampDef[] = [
  { id: 'ramp-w-n', minX: -23.8, maxX: -19.2, minZ: -16.8, maxZ: -10.0, axis: 'z', yLow: 0, yHigh: PLATFORM_Y, dir: 1 },
  { id: 'ramp-w-s', minX: -23.8, maxX: -19.2, minZ: 10.0, maxZ: 16.8, axis: 'z', yLow: 0, yHigh: PLATFORM_Y, dir: -1 },
  { id: 'ramp-e-n', minX: 19.2, maxX: 23.8, minZ: -16.8, maxZ: -10.0, axis: 'z', yLow: 0, yHigh: PLATFORM_Y, dir: 1 },
  { id: 'ramp-e-s', minX: 19.2, maxX: 23.8, minZ: 10.0, maxZ: 16.8, axis: 'z', yLow: 0, yHigh: PLATFORM_Y, dir: -1 },
  { id: 'dais-n', minX: -2.2, maxX: 2.2, minZ: -7.4, maxZ: -5.2, axis: 'z', yLow: 0, yHigh: DAIS_Y, dir: 1 },
  { id: 'dais-s', minX: -2.2, maxX: 2.2, minZ: 5.2, maxZ: 7.4, axis: 'z', yLow: 0, yHigh: DAIS_Y, dir: -1 },
  { id: 'dais-w', minX: -7.4, maxX: -5.2, minZ: -2.2, maxZ: 2.2, axis: 'x', yLow: 0, yHigh: DAIS_Y, dir: 1 },
  { id: 'dais-e', minX: 5.2, maxX: 7.4, minZ: -2.2, maxZ: 2.2, axis: 'x', yLow: 0, yHigh: DAIS_Y, dir: -1 },
];

export const PLATFORM_RAMP_ENTRIES: readonly { side: 'w' | 'e' | 'n' | 's'; x: number; z: number }[] = [
  { side: 'w', x: -21.5, z: -17.6 },
  { side: 'w', x: -21.5, z: 17.6 },
  { side: 'e', x: 21.5, z: -17.6 },
  { side: 'e', x: 21.5, z: 17.6 },
];

export const SUPPLY_CRATE_SPOTS: readonly Vec3[] = [
  [-21.5, PLATFORM_Y, 0],
  [21.5, PLATFORM_Y, 0],
  [-15.5, 0, 22.5],
  [15.5, 0, -22.5],
];

export const JUMP_PAD_SPOTS: readonly { id: string; pos: Vec3; boostX: number; boostZ: number }[] = [
  { id: 'pad-nw', pos: [-14.2, 0, -14.2], boostX: 3.6, boostZ: 3.6 },
  { id: 'pad-ne', pos: [14.2, 0, -14.2], boostX: -3.6, boostZ: 3.6 },
  { id: 'pad-sw', pos: [-14.2, 0, 14.2], boostX: 3.6, boostZ: -3.6 },
  { id: 'pad-se', pos: [14.2, 0, 14.2], boostX: -3.6, boostZ: -3.6 },
];

export const BOSS_CRYSTAL_SPOTS: readonly Vec3[] = [
  [-10.5, 6.2, -10.5],
  [10.5, 6.2, -10.5],
];

export const ENEMY_SPAWN_PADS: readonly Vec3[] = [
  [0, 0, -26.5],
  [-16, 0, -26],
  [16, 0, -26],
  [-28, 0, 0],
  [28, 0, 0],
  [-20, 0, 25],
  [20, 0, 25],
  [0, 0, 27],
];

export const BOSS_SPAWN_PAD: Vec3 = [0, 0, -23.5];

/**
 * STAGE 2: KAIROS ORBITAL CITADEL (360-degree two-tier elevated command ring + crimson reactor pit).
 */
export const CITADEL_BOXES: readonly BoxCollider[] = [
  // Perimeter Crimson Citadel Fortress Walls
  { id: 'wall-n', minX: -33.2, maxX: 33.2, minY: 0, maxY: WALL_HEIGHT + 0.7, minZ: -33.2, maxZ: -32, walkableTop: false, kind: 'wall' },
  { id: 'wall-s', minX: -33.2, maxX: 33.2, minY: 0, maxY: WALL_HEIGHT + 0.7, minZ: 32, maxZ: 33.2, walkableTop: false, kind: 'wall' },
  { id: 'wall-w', minX: -33.2, maxX: -32, minY: 0, maxY: WALL_HEIGHT + 0.7, minZ: -32, maxZ: 32, walkableTop: false, kind: 'wall' },
  { id: 'wall-e', minX: 32, maxX: 33.2, minY: 0, maxY: WALL_HEIGHT + 0.7, minZ: -32, maxZ: 32, walkableTop: false, kind: 'wall' },

  // Central Reactor Core Dais (y = 1.2m)
  { id: 'cit-core', minX: -4.4, maxX: 4.4, minY: 0, maxY: CITADEL_CORE_Y, minZ: -4.4, maxZ: 4.4, walkableTop: true, kind: 'dais' },

  // 360-degree Elevated Command Ring (North/South Command Decks + West/East Skywalks at y = 3.2m)
  { id: 'cit-deck-n', minX: -19.5, maxX: 19.5, minY: 0, maxY: CITADEL_DECK_Y, minZ: -25.5, maxZ: -18.0, walkableTop: true, kind: 'platform' },
  { id: 'cit-deck-s', minX: -19.5, maxX: 19.5, minY: 0, maxY: CITADEL_DECK_Y, minZ: 18.0, maxZ: 25.5, walkableTop: true, kind: 'platform' },
  { id: 'cit-walk-w', minX: -25.5, maxX: -19.5, minY: 0, maxY: CITADEL_DECK_Y, minZ: -25.5, maxZ: 25.5, walkableTop: true, kind: 'platform' },
  { id: 'cit-walk-e', minX: 19.5, maxX: 25.5, minY: 0, maxY: CITADEL_DECK_Y, minZ: -25.5, maxZ: 25.5, walkableTop: true, kind: 'platform' },

  // Upper Ring Tactical Parapets (with open jump-down & ramp entry gaps)
  { id: 'cit-para-nw', minX: -16.5, maxX: -6.2, minY: CITADEL_DECK_Y, maxY: CITADEL_DECK_Y + 1.05, minZ: -18.8, maxZ: -18.0, walkableTop: false, kind: 'parapet' },
  { id: 'cit-para-ne', minX: 6.2, maxX: 16.5, minY: CITADEL_DECK_Y, maxY: CITADEL_DECK_Y + 1.05, minZ: -18.8, maxZ: -18.0, walkableTop: false, kind: 'parapet' },
  { id: 'cit-para-sw', minX: -16.5, maxX: -6.2, minY: CITADEL_DECK_Y, maxY: CITADEL_DECK_Y + 1.05, minZ: 18.0, maxZ: 18.8, walkableTop: false, kind: 'parapet' },
  { id: 'cit-para-se', minX: 6.2, maxX: 16.5, minY: CITADEL_DECK_Y, maxY: CITADEL_DECK_Y + 1.05, minZ: 18.0, maxZ: 18.8, walkableTop: false, kind: 'parapet' },
  { id: 'cit-para-w-n', minX: -20.3, maxX: -19.5, minY: CITADEL_DECK_Y, maxY: CITADEL_DECK_Y + 1.05, minZ: -14.5, maxZ: -5.8, walkableTop: false, kind: 'parapet' },
  { id: 'cit-para-e-s', minX: 19.5, maxX: 20.3, minY: CITADEL_DECK_Y, maxY: CITADEL_DECK_Y + 1.05, minZ: 5.8, maxZ: 14.5, walkableTop: false, kind: 'parapet' },

  // 4 Lower Pit Structural Reactor Pylons
  { id: 'cit-pillar-nw', minX: -11.8, maxX: -9.2, minY: 0, maxY: 4.5, minZ: -11.8, maxZ: -9.2, walkableTop: false, kind: 'pillar' },
  { id: 'cit-pillar-ne', minX: 9.2, maxX: 11.8, minY: 0, maxY: 4.5, minZ: -11.8, maxZ: -9.2, walkableTop: false, kind: 'pillar' },
  { id: 'cit-pillar-sw', minX: -11.8, maxX: -9.2, minY: 0, maxY: 4.5, minZ: 9.2, maxZ: 11.8, walkableTop: false, kind: 'pillar' },
  { id: 'cit-pillar-se', minX: 9.2, maxX: 11.8, minY: 0, maxY: 4.5, minZ: 9.2, maxZ: 11.8, walkableTop: false, kind: 'pillar' },

  // 4 Tactical Cover Bunkers (2 lower pit, 2 upper skywalks)
  { id: 'cit-bunker-w', minX: -10.8, maxX: -9.2, minY: 0, maxY: 1.28, minZ: -2.0, maxZ: 2.0, walkableTop: true, kind: 'bunker' },
  { id: 'cit-bunker-e', minX: 9.2, maxX: 10.8, minY: 0, maxY: 1.28, minZ: -2.0, maxZ: 2.0, walkableTop: true, kind: 'bunker' },
  { id: 'cit-bunker-n', minX: -2.2, maxX: 2.2, minY: CITADEL_DECK_Y, maxY: CITADEL_DECK_Y + 1.22, minZ: -23.8, maxZ: -22.2, walkableTop: true, kind: 'bunker' },
  { id: 'cit-bunker-s', minX: -2.2, maxX: 2.2, minY: CITADEL_DECK_Y, maxY: CITADEL_DECK_Y + 1.22, minZ: 22.8, maxZ: 24.4, walkableTop: true, kind: 'bunker' },

  // 4 Corner Crimson Orbital Conduit Obelisks
  { id: 'cit-ob-nw', minX: -30.5, maxX: -27.8, minY: 0, maxY: 8.8, minZ: -30.5, maxZ: -27.8, walkableTop: false, kind: 'obelisk' },
  { id: 'cit-ob-ne', minX: 27.8, maxX: 30.5, minY: 0, maxY: 8.8, minZ: -30.5, maxZ: -27.8, walkableTop: false, kind: 'obelisk' },
  { id: 'cit-ob-sw', minX: -30.5, maxX: -27.8, minY: 0, maxY: 8.8, minZ: 27.8, maxZ: 30.5, walkableTop: false, kind: 'obelisk' },
  { id: 'cit-ob-se', minX: 27.8, maxX: 30.5, minY: 0, maxY: 8.8, minZ: 27.8, maxZ: 30.5, walkableTop: false, kind: 'obelisk' },
];

export const CITADEL_RAMPS: readonly RampDef[] = [
  // 4 Sweeping Inner Ramps (floor 0 -> 3.2m elevated ring)
  { id: 'cit-ramp-n', minX: -2.8, maxX: 2.8, minZ: -18.0, maxZ: -10.5, axis: 'z', yLow: 0, yHigh: CITADEL_DECK_Y, dir: -1 },
  { id: 'cit-ramp-s', minX: -2.8, maxX: 2.8, minZ: 10.5, maxZ: 18.0, axis: 'z', yLow: 0, yHigh: CITADEL_DECK_Y, dir: 1 },
  { id: 'cit-ramp-w', minX: -19.5, maxX: -12.0, minZ: -2.8, maxZ: 2.8, axis: 'x', yLow: 0, yHigh: CITADEL_DECK_Y, dir: -1 },
  { id: 'cit-ramp-e', minX: 12.0, maxX: 19.5, minZ: -2.8, maxZ: 2.8, axis: 'x', yLow: 0, yHigh: CITADEL_DECK_Y, dir: 1 },
  // 4 Central Reactor Pedestal Approach Ramps (0 -> 1.2m)
  { id: 'cit-core-n', minX: -2.0, maxX: 2.0, minZ: -6.8, maxZ: -4.4, axis: 'z', yLow: 0, yHigh: CITADEL_CORE_Y, dir: 1 },
  { id: 'cit-core-s', minX: -2.0, maxX: 2.0, minZ: 4.4, maxZ: 6.8, axis: 'z', yLow: 0, yHigh: CITADEL_CORE_Y, dir: -1 },
  { id: 'cit-core-w', minX: -6.8, maxX: -4.4, minZ: -2.0, maxZ: 2.0, axis: 'x', yLow: 0, yHigh: CITADEL_CORE_Y, dir: 1 },
  { id: 'cit-core-e', minX: 4.4, maxX: 6.8, minZ: -2.0, maxZ: 2.0, axis: 'x', yLow: 0, yHigh: CITADEL_CORE_Y, dir: -1 },
];

export const ARENA_CONFIGS: Record<ArenaId, ArenaConfig> = {
  plaza: {
    id: 'plaza',
    name: '第一幕 · 凯罗斯秘藏广场',
    enName: 'KAIROS VAULT PLAZA',
    subtitle: '对称四方广场 · 东西高台掩体 · 击败时间守护者开启传送门',
    startWave: 1,
    bossKind: 'boss',
    deckY: PLATFORM_Y,
    daisY: DAIS_Y,
    playerSpawn: PLAYER_SPAWN,
    bossSpawn: BOSS_SPAWN_PAD,
    boxes: ARENA_BOXES,
    ramps: ARENA_RAMPS,
    rampEntries: PLATFORM_RAMP_ENTRIES,
    crateSpots: SUPPLY_CRATE_SPOTS,
    jumpPadSpots: JUMP_PAD_SPOTS,
    crystalSpots: BOSS_CRYSTAL_SPOTS,
    enemySpawnPads: ENEMY_SPAWN_PADS,
    grappleAnchors: [
      [-18.0, 6.2, -7.2],
      [18.0, 6.2, -7.2],
      [-18.0, 6.2, 7.2],
      [18.0, 6.2, 7.2],
      [0, 6.8, -14.0],
      [0, 6.8, 12.0],
    ],
    slotMachineSpot: [-7.5, 0, 21.5],
    upgradeStationSpot: [7.5, 0, 21.5],
    portalSpot: [0, DAIS_Y, 0],
  },
  citadel: {
    id: 'citadel',
    name: '第二幕 · 轨道裂隙堡垒',
    enName: 'ORBITAL RIFT CITADEL',
    subtitle: '猩红日蚀双层环形天桥 · 周期低重力脉冲 · 决战飞行 Boss 猩红执政官',
    startWave: 6,
    bossKind: 'archon',
    deckY: CITADEL_DECK_Y,
    daisY: CITADEL_CORE_Y,
    playerSpawn: [0, CITADEL_DECK_Y, 20.6],
    bossSpawn: [0, CITADEL_DECK_Y + 1.2, -19.5],
    boxes: CITADEL_BOXES,
    ramps: CITADEL_RAMPS,
    rampEntries: [
      { side: 'n', x: 0, z: -9.8 },
      { side: 's', x: 0, z: 9.8 },
      { side: 'w', x: -11.2, z: 0 },
      { side: 'e', x: 11.2, z: 0 },
    ],
    crateSpots: [
      [-22.5, CITADEL_DECK_Y, 0],
      [22.5, CITADEL_DECK_Y, 0],
      [-14.5, 0, 7.5],
      [14.5, 0, -7.5],
    ],
    jumpPadSpots: [
      { id: 'cit-pad-nw', pos: [-14.5, 0, -13.5], boostX: -2.4, boostZ: -2.4 },
      { id: 'cit-pad-ne', pos: [14.5, 0, -13.5], boostX: 2.4, boostZ: -2.4 },
      { id: 'cit-pad-sw', pos: [-14.5, 0, 13.5], boostX: -2.4, boostZ: 2.4 },
      { id: 'cit-pad-se', pos: [14.5, 0, 13.5], boostX: 2.4, boostZ: 2.4 },
    ],
    crystalSpots: [
      [-10.5, 6.6, -10.5],
      [10.5, 6.6, -10.5],
    ],
    enemySpawnPads: [
      [0, CITADEL_DECK_Y, -21.2],
      [-14, CITADEL_DECK_Y, -21.2],
      [14, CITADEL_DECK_Y, -21.2],
      [-22.5, CITADEL_DECK_Y, -12],
      [22.5, CITADEL_DECK_Y, -12],
      [-15.5, 0, -10],
      [15.5, 0, -10],
      [-15.5, 0, 9],
      [15.5, 0, 9],
    ],
    grappleAnchors: [
      [-21.2, 7.2, -10.5],
      [21.2, 7.2, -10.5],
      [-21.2, 7.2, 10.5],
      [21.2, 7.2, 10.5],
      [0, 7.6, -14.5],
      [0, 7.6, 14.5],
    ],
    slotMachineSpot: [-8.5, CITADEL_DECK_Y, 21.5],
    upgradeStationSpot: [8.5, CITADEL_DECK_Y, 21.5],
    portalSpot: [0, CITADEL_CORE_Y, 0],
  },

  /**
   * V10/V11 WORLD 1: SKY ARCHIPELAGO (9 floating islands, 5 elite cores, shrine/goblin/pylon events, 0.72x low-G)
   */
  'sky-islands': {
    id: 'sky-islands',
    mode: 'sky-islands',
    name: '浮空群岛 · 天穹游猎',
    enName: 'KAIROS SKY ARCHIPELAGO',
    subtitle: '9 座立体悬空浮岛 · 5 枚精英据点核心 · 祭坛/宝藏怪/裂隙尖塔 · 护盾巨像与无限天穹升层',
    startWave: 1,
    bossKind: 'archon',
    deckY: 13.5,
    daisY: 4.5,
    bounds: { minX: -76, maxX: 76, minZ: -74, maxZ: 66 },
    hasGroundPlane: false,
    voidFloorY: -14,
    gravityMult: 0.72,
    hasTerminals: true,
    playerSpawn: [0, 2.0, 44.0],
    bossSpawn: [0, 9.0, -18.0],
    boxes: [
      // 1. South Launch Island (y = 2.0)
      { id: 'sky-start', minX: -10, maxX: 10, minY: -0.6, maxY: 2.0, minZ: 34, maxZ: 50, walkableTop: true, kind: 'platform' },
      { id: 'sky-start-b1', minX: -7.5, maxX: -4.0, minY: 2.0, maxY: 3.25, minZ: 36.5, maxZ: 38.0, walkableTop: true, kind: 'bunker' },
      { id: 'sky-start-b2', minX: 4.0, maxX: 7.5, minY: 2.0, maxY: 3.25, minZ: 36.5, maxZ: 38.0, walkableTop: true, kind: 'bunker' },

      // 2. Central Vault Summit Island (y = 3.5) + Boss Summon Dais (y = 4.5)
      { id: 'sky-center', minX: -15, maxX: 15, minY: 0.5, maxY: 3.5, minZ: -15, maxZ: 15, walkableTop: true, kind: 'platform' },
      { id: 'sky-center-dais', minX: -5.2, maxX: 5.2, minY: 3.5, maxY: 4.5, minZ: -5.2, maxZ: 5.2, walkableTop: true, kind: 'dais' },
      { id: 'sky-c-pil-nw', minX: -11.5, maxX: -9.0, minY: 3.5, maxY: 7.4, minZ: -11.5, maxZ: -9.0, walkableTop: false, kind: 'pillar' },
      { id: 'sky-c-pil-ne', minX: 9.0, maxX: 11.5, minY: 3.5, maxY: 7.4, minZ: -11.5, maxZ: -9.0, walkableTop: false, kind: 'pillar' },
      { id: 'sky-c-pil-sw', minX: -11.5, maxX: -9.0, minY: 3.5, maxY: 7.4, minZ: 9.0, maxZ: 11.5, walkableTop: false, kind: 'pillar' },
      { id: 'sky-c-pil-se', minX: 9.0, maxX: 11.5, minY: 3.5, maxY: 7.4, minZ: 9.0, maxZ: 11.5, walkableTop: false, kind: 'pillar' },

      // 3. West Sniper Spire Island (y = 7.5) — Sky Core #1
      { id: 'sky-west', minX: -48, maxX: -28, minY: 4.5, maxY: 7.5, minZ: -4, maxZ: 18, walkableTop: true, kind: 'platform' },
      { id: 'sky-west-tower', minX: -46.5, maxX: -41.5, minY: 7.5, maxY: 11.0, minZ: 4, maxZ: 10, walkableTop: true, kind: 'pillar' },
      { id: 'sky-west-b1', minX: -33.5, maxX: -31.8, minY: 7.5, maxY: 8.8, minZ: 2.0, maxZ: 12.0, walkableTop: true, kind: 'bunker' },

      // 4. East Rift Quarry Island (y = 6.2) — Sky Core #2
      { id: 'sky-east', minX: 28, maxX: 48, minY: 3.2, maxY: 6.2, minZ: -6, maxZ: 16, walkableTop: true, kind: 'platform' },
      { id: 'sky-east-p1', minX: 33, maxX: 35.4, minY: 6.2, maxY: 9.8, minZ: -2, maxZ: 0.4, walkableTop: false, kind: 'pillar' },
      { id: 'sky-east-p2', minX: 33, maxX: 35.4, minY: 6.2, maxY: 9.8, minZ: 9.6, maxZ: 12, walkableTop: false, kind: 'pillar' },
      { id: 'sky-east-b1', minX: 40, maxX: 44.5, minY: 6.2, maxY: 7.5, minZ: 1.5, maxZ: 3.0, walkableTop: true, kind: 'bunker' },

      // 5. North High Reactor Island (y = 9.5) — Sky Core #3
      { id: 'sky-north', minX: -14, maxX: 14, minY: 6.5, maxY: 9.5, minZ: -50, maxZ: -30, walkableTop: true, kind: 'platform' },
      { id: 'sky-north-ob1', minX: -11.5, maxX: -9.0, minY: 9.5, maxY: 15.2, minZ: -47.5, maxZ: -45.0, walkableTop: false, kind: 'obelisk' },
      { id: 'sky-north-ob2', minX: 9.0, maxX: 11.5, minY: 9.5, maxY: 15.2, minZ: -47.5, maxZ: -45.0, walkableTop: false, kind: 'obelisk' },
      { id: 'sky-north-b1', minX: -4.2, maxX: 4.2, minY: 9.5, maxY: 10.8, minZ: -34.2, maxZ: -32.6, walkableTop: true, kind: 'bunker' },

      // 6 & 7. NW (Vault Shrine) & NE (Treasure Ambush) Floating Mid-Islands (y = 6.6)
      { id: 'sky-nw', minX: -34, maxX: -20, minY: 4.0, maxY: 6.6, minZ: -32, maxZ: -18, walkableTop: true, kind: 'platform' },
      { id: 'sky-ne', minX: 20, maxX: 34, minY: 4.0, maxY: 6.6, minZ: -32, maxZ: -18, walkableTop: true, kind: 'platform' },

      // 8. V11 West High Star-Spire Island (y = 13.2) — Sky Core #4
      { id: 'sky-high-w', minX: -64, maxX: -48, minY: 10.2, maxY: 13.2, minZ: -34, maxZ: -16, walkableTop: true, kind: 'platform' },
      { id: 'sky-hw-ob', minX: -62.0, maxX: -59.6, minY: 13.2, maxY: 18.2, minZ: -31.0, maxZ: -28.6, walkableTop: false, kind: 'obelisk' },
      { id: 'sky-hw-b1', minX: -53.5, maxX: -51.8, minY: 13.2, maxY: 14.5, minZ: -27.5, maxZ: -21.5, walkableTop: true, kind: 'bunker' },

      // 9. V11 East High Rift Obelisk Island (y = 12.6) — Sky Core #5 + Rift Pylon
      { id: 'sky-high-e', minX: 48, maxX: 64, minY: 9.6, maxY: 12.6, minZ: -34, maxZ: -16, walkableTop: true, kind: 'platform' },
      { id: 'sky-he-ob', minX: 59.6, maxX: 62.0, minY: 12.6, maxY: 17.6, minZ: -31.0, maxZ: -28.6, walkableTop: false, kind: 'obelisk' },
      { id: 'sky-he-b1', minX: 51.8, maxX: 53.5, minY: 12.6, maxY: 13.9, minZ: -27.5, maxZ: -21.5, walkableTop: true, kind: 'bunker' },
    ],
    ramps: [
      { id: 'sky-dais-s', minX: -2.2, maxX: 2.2, minZ: 5.2, maxZ: 7.8, axis: 'z', yLow: 3.5, yHigh: 4.5, dir: -1 },
      { id: 'sky-dais-n', minX: -2.2, maxX: 2.2, minZ: -7.8, maxZ: -5.2, axis: 'z', yLow: 3.5, yHigh: 4.5, dir: 1 },
      { id: 'sky-dais-w', minX: -7.8, maxX: -5.2, minZ: -2.2, maxZ: 2.2, axis: 'x', yLow: 3.5, yHigh: 4.5, dir: 1 },
      { id: 'sky-dais-e', minX: 5.2, maxX: 7.8, minZ: -2.2, maxZ: 2.2, axis: 'x', yLow: 3.5, yHigh: 4.5, dir: -1 },
    ],
    rampEntries: [],
    crateSpots: [
      [-23, 6.6, -21],
      [25, 6.6, -22],
      [29, 6.6, -28],
      [-35, 7.5, 14],
      [36, 6.2, 12],
      [0, 9.5, -45],
      [-51, 13.2, -19],
      [51, 12.6, -19],
    ],
    jumpPadSpots: [
      { id: 'sky-pad-start', pos: [0, 2.0, 36.2], boostX: 0, boostZ: -11.5 },
      { id: 'sky-pad-c-w', pos: [-12.5, 3.5, 2.5], boostX: -10.5, boostZ: 1.5 },
      { id: 'sky-pad-c-e', pos: [12.5, 3.5, 2.5], boostX: 10.5, boostZ: 1.0 },
      { id: 'sky-pad-c-n', pos: [0, 3.5, -12.5], boostX: 0, boostZ: -10.5 },
      { id: 'sky-pad-w-back', pos: [-30.2, 7.5, 4.0], boostX: 9.5, boostZ: -2.5 },
      { id: 'sky-pad-w-nw', pos: [-36.0, 7.5, -1.8], boostX: 3.5, boostZ: -9.5 },
      { id: 'sky-pad-w-hw', pos: [-45.5, 7.5, -1.5], boostX: -5.5, boostZ: -9.5 },
      { id: 'sky-pad-e-back', pos: [30.2, 6.2, 4.0], boostX: -9.5, boostZ: -2.5 },
      { id: 'sky-pad-e-ne', pos: [36.0, 6.2, -3.5], boostX: -3.5, boostZ: -9.5 },
      { id: 'sky-pad-e-he', pos: [45.5, 6.2, -3.0], boostX: 5.5, boostZ: -9.5 },
      { id: 'sky-pad-nw-n', pos: [-23.0, 6.6, -27.5], boostX: 8.5, boostZ: -6.5 },
      { id: 'sky-pad-nw-hw', pos: [-31.8, 6.6, -25.0], boostX: -10.5, boostZ: 0 },
      { id: 'sky-pad-ne-n', pos: [23.0, 6.6, -27.5], boostX: -8.5, boostZ: -6.5 },
      { id: 'sky-pad-ne-he', pos: [31.8, 6.6, -25.0], boostX: 10.5, boostZ: 0 },
      { id: 'sky-pad-hw-n', pos: [-50.5, 13.2, -31.5], boostX: 11.5, boostZ: -3.5 },
      { id: 'sky-pad-he-n', pos: [50.5, 12.6, -31.5], boostX: -11.5, boostZ: -3.5 },
    ],
    crystalSpots: [
      [-10.2, 10.6, -10.2],
      [10.2, 10.6, -10.2],
      [0.0, 11.4, 10.4],
    ],
    enemySpawnPads: [
      [-38, 7.5, 2],
      [-40, 7.5, 13],
      [38, 6.2, 0],
      [40, 6.2, 11],
      [-7, 9.5, -39],
      [7, 9.5, -39],
      [-27, 6.6, -23],
      [27, 6.6, -23],
      [-55, 13.2, -22],
      [55, 12.6, -22],
      [0, 3.5, -11],
      [0, 3.5, 11],
    ],
    grappleAnchors: [
      [0, 10.2, 24.5],
      [-21.5, 12.2, 6.0],
      [21.5, 11.4, 5.0],
      [-38.0, 14.5, 7.0],
      [38.0, 13.5, 5.0],
      [-28.0, 13.5, -12.0],
      [28.0, 13.5, -12.0],
      [-44.0, 17.6, -17.0],
      [44.0, 17.2, -17.0],
      [-56.0, 19.8, -25.0],
      [56.0, 19.2, -25.0],
      [-36.0, 18.6, -34.0],
      [36.0, 18.6, -34.0],
      [-15.0, 15.2, -31.0],
      [15.0, 15.2, -31.0],
      [0, 16.5, -24.0],
      [0, 16.8, -40.0],
      [-10.0, 11.2, 0.0],
      [10.0, 11.2, 0.0],
      [0, 11.8, 0.0],
    ],
    slotMachineSpot: [-8.5, 3.5, 11.5],
    upgradeStationSpot: [8.5, 3.5, 11.5],
    portalSpot: [0, 4.5, 0],
    objectiveSpots: [
      { id: 'sky-core-w', label: '西翼空岛核', pos: [-38.0, 7.5, 7.0], kind: 'sky-core' },
      { id: 'sky-core-e', label: '东翼空岛核', pos: [38.0, 6.2, 5.0], kind: 'sky-core' },
      { id: 'sky-core-n', label: '北翼反应核', pos: [0.0, 9.5, -40.0], kind: 'sky-core' },
      { id: 'sky-core-hw', label: '西穹星骸核', pos: [-56.0, 13.2, -25.0], kind: 'sky-core' },
      { id: 'sky-core-he', label: '东穹裂隙核', pos: [56.0, 12.6, -25.0], kind: 'sky-core' },
    ],
  },

  /**
   * V10 WORLD 2: ARMORED VAULT EXPRESS TRAIN HEIST (128m 5-car speeding train, roof parkour, vault lasers & 25s escape)
   */
  'train-heist': {
    id: 'train-heist',
    mode: 'train-heist',
    name: '疾驰武装列车 · 铁轨劫案',
    enName: 'KAIROS VAULT EXPRESS',
    subtitle: '4 阶段铁轨大片劫案 · Car 3 金库破译守卫战 → 车头 Boss 晶体决战 → 35s 自毁逃生 + 连续升阶',
    startWave: 1,
    bossKind: 'boss',
    deckY: 4.0,
    daisY: 1.0,
    bounds: { minX: -14, maxX: 14, minZ: -114, maxZ: 22 },
    hasGroundPlane: false,
    voidFloorY: -8,
    gravityMult: 1.0,
    hasTerminals: false,
    playerSpawn: [0, 1.0, 14.5],
    bossSpawn: [0, 1.0, -90.0],
    boxes: [
      // CAR 1: Rear Caboose & Cargo Car (z = -6 .. +18, deck y = 1.0)
      { id: 'tr-c1-deck', minX: -5.0, maxX: 5.0, minY: -1.2, maxY: 1.0, minZ: -6, maxZ: 18, walkableTop: true, kind: 'platform' },
      { id: 'tr-c1-wall-l', minX: -5.0, maxX: -4.4, minY: 1.0, maxY: 3.6, minZ: -6, maxZ: 4, walkableTop: false, kind: 'wall' },
      { id: 'tr-c1-wall-r', minX: 4.4, maxX: 5.0, minY: 1.0, maxY: 3.6, minZ: -6, maxZ: 4, walkableTop: false, kind: 'wall' },
      { id: 'tr-c1-roof', minX: -4.9, maxX: 4.9, minY: 3.6, maxY: 4.0, minZ: -6, maxZ: 4, walkableTop: true, kind: 'platform' },
      { id: 'tr-c1-b1', minX: -3.4, maxX: -0.8, minY: 1.0, maxY: 2.25, minZ: 7.5, maxZ: 9.0, walkableTop: true, kind: 'bunker' },
      { id: 'tr-c1-b2', minX: 1.2, maxX: 3.6, minY: 1.0, maxY: 2.25, minZ: -2.0, maxZ: -0.5, walkableTop: true, kind: 'bunker' },
      { id: 'tr-c1-cargo', minX: -4.1, maxX: -1.9, minY: 1.0, maxY: 2.55, minZ: -1.8, maxZ: 1.8, walkableTop: true, kind: 'pillar' },
      // Coupling 1 -> 2
      { id: 'tr-cpl-12', minX: -2.5, maxX: 2.5, minY: 0.2, maxY: 1.0, minZ: -8, maxZ: -6, walkableTop: true, kind: 'dais' },

      // CAR 2: Open Desert Sniper Flatcar + Twin Flank Hover-Wings (z = -30 .. -8, knock enemies off into the desert!)
      { id: 'tr-c2-deck', minX: -5.0, maxX: 5.0, minY: -1.2, maxY: 1.0, minZ: -30, maxZ: -8, walkableTop: true, kind: 'platform' },
      { id: 'tr-c2-wing-l', minX: -8.2, maxX: -5.4, minY: 1.35, maxY: 2.0, minZ: -25.0, maxZ: -13.0, walkableTop: true, kind: 'platform' },
      { id: 'tr-c2-wing-r', minX: 5.4, maxX: 8.2, minY: 1.35, maxY: 2.0, minZ: -25.0, maxZ: -13.0, walkableTop: true, kind: 'platform' },
      { id: 'tr-c2-b1', minX: -3.6, maxX: -1.2, minY: 1.0, maxY: 2.28, minZ: -15.5, maxZ: -13.8, walkableTop: true, kind: 'bunker' },
      { id: 'tr-c2-b2', minX: 1.2, maxX: 3.6, minY: 1.0, maxY: 2.28, minZ: -24.5, maxZ: -22.8, walkableTop: true, kind: 'bunker' },
      { id: 'tr-c2-crate-p', minX: -3.6, maxX: -1.6, minY: 1.0, maxY: 3.0, minZ: -27.5, maxZ: -25.0, walkableTop: true, kind: 'pillar' },
      // Coupling 2 -> 3
      { id: 'tr-cpl-23', minX: -2.5, maxX: 2.5, minY: 0.2, maxY: 1.0, minZ: -32, maxZ: -30, walkableTop: true, kind: 'dais' },

      // CAR 3: Armored Laser Vault Car (z = -54 .. -32, enclosed vault + climbable roof + 2 pulsing laser gates!)
      { id: 'tr-c3-deck', minX: -5.0, maxX: 5.0, minY: -1.2, maxY: 1.0, minZ: -54, maxZ: -32, walkableTop: true, kind: 'platform' },
      { id: 'tr-c3-wall-l', minX: -5.0, maxX: -4.4, minY: 1.0, maxY: 3.7, minZ: -54, maxZ: -32, walkableTop: false, kind: 'wall' },
      { id: 'tr-c3-wall-r', minX: 4.4, maxX: 5.0, minY: 1.0, maxY: 3.7, minZ: -54, maxZ: -32, walkableTop: false, kind: 'wall' },
      { id: 'tr-c3-roof', minX: -4.9, maxX: 4.9, minY: 3.7, maxY: 4.1, minZ: -54, maxZ: -32, walkableTop: true, kind: 'platform' },
      { id: 'tr-c3-b1', minX: -2.2, maxX: 2.2, minY: 1.0, maxY: 2.25, minZ: -44.2, maxZ: -42.6, walkableTop: true, kind: 'bunker' },
      // Coupling 3 -> 4
      { id: 'tr-cpl-34', minX: -2.5, maxX: 2.5, minY: 0.2, maxY: 1.0, minZ: -56, maxZ: -54, walkableTop: true, kind: 'dais' },

      // CAR 4: Heavy Escort Turret Car (z = -78 .. -56, raised double deck)
      { id: 'tr-c4-deck', minX: -5.0, maxX: 5.0, minY: -1.2, maxY: 1.0, minZ: -78, maxZ: -56, walkableTop: true, kind: 'platform' },
      { id: 'tr-c4-hi', minX: -4.8, maxX: 4.8, minY: 3.1, maxY: 3.5, minZ: -76, maxZ: -66, walkableTop: true, kind: 'platform' },
      { id: 'tr-c4-pil-l', minX: -4.2, maxX: -2.6, minY: 1.0, maxY: 3.1, minZ: -75.5, maxZ: -73.8, walkableTop: false, kind: 'pillar' },
      { id: 'tr-c4-pil-r', minX: 2.6, maxX: 4.2, minY: 1.0, maxY: 3.1, minZ: -75.5, maxZ: -73.8, walkableTop: false, kind: 'pillar' },
      { id: 'tr-c4-b1', minX: -3.8, maxX: -1.2, minY: 1.0, maxY: 2.25, minZ: -61.5, maxZ: -60.0, walkableTop: true, kind: 'bunker' },
      { id: 'tr-c4-b2', minX: 1.2, maxX: 3.8, minY: 3.5, maxY: 4.65, minZ: -67.5, maxZ: -66.2, walkableTop: true, kind: 'bunker' },
      // Coupling 4 -> 5
      { id: 'tr-cpl-45', minX: -2.5, maxX: 2.5, minY: 0.2, maxY: 1.0, minZ: -80, maxZ: -78, walkableTop: true, kind: 'dais' },

      // CAR 5: Wide Armored Locomotive Engine Room + Flank Catwalks (z = -108 .. -80)
      { id: 'tr-c5-deck', minX: -6.2, maxX: 6.2, minY: -1.2, maxY: 1.0, minZ: -108, maxZ: -80, walkableTop: true, kind: 'platform' },
      { id: 'tr-c5-nose', minX: -6.2, maxX: 6.2, minY: 1.0, maxY: 4.8, minZ: -108, maxZ: -103.5, walkableTop: false, kind: 'wall' },
      { id: 'tr-c5-cat-l', minX: -6.1, maxX: -4.4, minY: 2.6, maxY: 3.05, minZ: -97, maxZ: -83, walkableTop: true, kind: 'platform' },
      { id: 'tr-c5-cat-r', minX: 4.4, maxX: 6.1, minY: 2.6, maxY: 3.05, minZ: -97, maxZ: -83, walkableTop: true, kind: 'platform' },
      { id: 'tr-c5-pil-l', minX: -4.4, maxX: -2.8, minY: 1.0, maxY: 4.6, minZ: -95, maxZ: -92.5, walkableTop: false, kind: 'pillar' },
      { id: 'tr-c5-pil-r', minX: 2.8, maxX: 4.4, minY: 1.0, maxY: 4.6, minZ: -95, maxZ: -92.5, walkableTop: false, kind: 'pillar' },
      { id: 'tr-c5-b1', minX: -2.6, maxX: 2.6, minY: 1.0, maxY: 2.25, minZ: -87.5, maxZ: -86.0, walkableTop: true, kind: 'bunker' },
    ],
    ramps: [
      { id: 'tr-r1-roof', minX: 2.0, maxX: 4.2, minZ: 4.0, maxZ: 10.5, axis: 'z', yLow: 1.0, yHigh: 4.0, dir: -1 },
      { id: 'tr-r4-hi', minX: -4.2, maxX: -1.8, minZ: -66.0, maxZ: -59.5, axis: 'z', yLow: 1.0, yHigh: 3.5, dir: -1 },
    ],
    rampEntries: [],
    crateSpots: [
      [-3.2, 1.0, 3.0],
      [3.2, 1.0, -20.0],
      [0, 1.0, -49.0],
      [0, 3.5, -72.0],
      [3.2, 1.0, -83.5],
    ],
    jumpPadSpots: [
      { id: 'tr-pad-1', pos: [-3.4, 1.0, -3.5], boostX: 0, boostZ: -5.5 },
      { id: 'tr-pad-2', pos: [3.4, 1.0, -28.0], boostX: 0, boostZ: -5.0 },
      { id: 'tr-pad-3', pos: [0, 4.1, -34.0], boostX: 0, boostZ: 8.5 },
      { id: 'tr-pad-4', pos: [3.5, 1.0, -58.0], boostX: 0, boostZ: -5.0 },
      { id: 'tr-pad-5', pos: [0, 3.5, -67.5], boostX: 0, boostZ: 8.5 },
      { id: 'tr-pad-6', pos: [-3.2, 1.0, -83.0], boostX: 0, boostZ: 9.5 },
    ],
    crystalSpots: [
      [-3.5, 5.2, -93.5],
      [3.5, 5.2, -93.5],
    ],
    enemySpawnPads: [
      [0, 1.0, 1.5],
      [-2.8, 1.0, -14.0],
      [2.8, 1.0, -24.0],
      [0, 1.0, -40.0],
      [0, 1.0, -50.0],
      [-2.5, 1.0, -64.0],
      [2.2, 3.5, -72.0],
      [-2.8, 1.0, -88.0],
      [2.8, 1.0, -92.0],
    ],
    grappleAnchors: [
      [0, 7.6, 2.0],
      [0, 7.4, -14.0],
      [0, 7.4, -26.0],
      [0, 8.2, -38.0],
      [0, 8.2, -50.0],
      [0, 8.0, -64.0],
      [0, 8.0, -76.0],
      [0, 8.2, -92.0],
    ],
    slotMachineSpot: [0, -100, 0],
    upgradeStationSpot: [0, -100, 0],
    portalSpot: [0, 1.0, 14.5],
    objectiveSpots: [
      { id: 'train-engine-core', label: '车头引擎核', pos: [0, 1.0, -99.5], kind: 'train-engine' },
      { id: 'train-extract-pod', label: '撤离空投舱', pos: [0, 1.0, 13.5], kind: 'extract-pod' },
    ],
    trainLaserSpots: [
      { id: 'tr-laser-1', z: -38.5, minX: -4.4, maxX: 4.4, yLow: 2.32, yHigh: 3.65, period: 3.2, phase: 0.0 },
      { id: 'tr-laser-2', z: -48.5, minX: -4.4, maxX: 4.4, yLow: 2.32, yHigh: 3.65, period: 3.2, phase: 1.6 },
    ],
  },

  /**
   * V11.2 TRAIN ROUTE 2: ORBITAL MAGLEV SKY-TRAIN (Low-G 0.80x, open rail-gaps w/ jump pads & grapple, Goblin Vault & Flying Archon Boss!)
   */
  'train-orbital': {
    id: 'train-orbital',
    mode: 'train-heist',
    name: '轨道磁浮专列 · 空天劫案',
    enName: 'ORBITAL MAGLEV EXPRESS',
    subtitle: '低重霓虹天轨专列 · 断轨飞索跃迁 → Car 3 宝藏金库 → 空中飞行 Boss 猩红执政官',
    startWave: 1,
    bossKind: 'archon',
    deckY: 5.6,
    daisY: 1.0,
    bounds: { minX: -18, maxX: 18, minZ: -116, maxZ: 22 },
    hasGroundPlane: false,
    voidFloorY: -12,
    gravityMult: 0.8,
    hasTerminals: false,
    playerSpawn: [0, 1.0, 14.5],
    bossSpawn: [0, 8.2, -98.0],
    boxes: [
      // CAR 1: Rear Maglev Hangar Deck (y = 1.0, z = -4 .. +18)
      { id: 'to-c1-deck', minX: -5.4, maxX: 5.4, minY: -1.2, maxY: 1.0, minZ: -4, maxZ: 18, walkableTop: true, kind: 'platform' },
      { id: 'to-c1-b1', minX: -3.8, maxX: -1.2, minY: 1.0, maxY: 2.25, minZ: 5.5, maxZ: 7.0, walkableTop: true, kind: 'bunker' },
      { id: 'to-c1-b2', minX: 1.2, maxX: 3.8, minY: 1.0, maxY: 2.25, minZ: -0.5, maxZ: 1.0, walkableTop: true, kind: 'bunker' },
      // Energy bridge 1 -> 2
      { id: 'to-cpl-12', minX: -2.4, maxX: 2.4, minY: 0.4, maxY: 1.3, minZ: -8, maxZ: -4, walkableTop: true, kind: 'dais' },

      // CAR 2: Elevated Maglev Flatcar + Twin Escort Hover-Pods (y = 1.6, z = -30 .. -8; OPEN 6m SKY GAP ahead!)
      { id: 'to-c2-deck', minX: -5.2, maxX: 5.2, minY: -0.6, maxY: 1.6, minZ: -30, maxZ: -8, walkableTop: true, kind: 'platform' },
      { id: 'to-c2-wing-l', minX: -10.8, maxX: -6.4, minY: 2.6, maxY: 3.3, minZ: -26, maxZ: -12, walkableTop: true, kind: 'platform' },
      { id: 'to-c2-wing-r', minX: 6.4, maxX: 10.8, minY: 2.6, maxY: 3.3, minZ: -26, maxZ: -12, walkableTop: true, kind: 'platform' },
      { id: 'to-c2-b1', minX: -2.4, maxX: 2.4, minY: 1.6, maxY: 2.85, minZ: -19.5, maxZ: -18.0, walkableTop: true, kind: 'bunker' },

      // CAR 3: Open-Skylight Cryo-Vault Car (y = 2.2, z = -58 .. -36; jump/grapple in from Car 2!)
      { id: 'to-c3-deck', minX: -6.0, maxX: 6.0, minY: 0.0, maxY: 2.2, minZ: -58, maxZ: -36, walkableTop: true, kind: 'platform' },
      { id: 'to-c3-wall-l', minX: -6.0, maxX: -5.3, minY: 2.2, maxY: 5.2, minZ: -56, maxZ: -38, walkableTop: false, kind: 'wall' },
      { id: 'to-c3-wall-r', minX: 5.3, maxX: 6.0, minY: 2.2, maxY: 5.2, minZ: -56, maxZ: -38, walkableTop: false, kind: 'wall' },
      { id: 'to-c3-b1', minX: -3.2, maxX: 3.2, minY: 2.2, maxY: 3.45, minZ: -44.2, maxZ: -42.6, walkableTop: true, kind: 'bunker' },
      { id: 'to-c3-b2', minX: -3.2, maxX: 3.2, minY: 2.2, maxY: 3.45, minZ: -52.5, maxZ: -51.0, walkableTop: true, kind: 'bunker' },

      // CAR 4: High-Rail Dual Sniper Deck (y = 3.2, z = -84 .. -62; OPEN 6m SKY GAP ahead to Car 5!)
      { id: 'to-c4-deck', minX: -5.6, maxX: 5.6, minY: 1.0, maxY: 3.2, minZ: -84, maxZ: -62, walkableTop: true, kind: 'platform' },
      { id: 'to-c4-rail-l', minX: -10.4, maxX: -6.2, minY: 4.8, maxY: 5.6, minZ: -81, maxZ: -65, walkableTop: true, kind: 'platform' },
      { id: 'to-c4-rail-r', minX: 6.2, maxX: 10.4, minY: 4.8, maxY: 5.6, minZ: -81, maxZ: -65, walkableTop: true, kind: 'platform' },
      { id: 'to-c4-b1', minX: -2.6, maxX: 2.6, minY: 3.2, maxY: 4.45, minZ: -74.0, maxZ: -72.4, walkableTop: true, kind: 'bunker' },

      // CAR 5: Wide Open-Sky Maglev Prow Arena (y = 3.0, z = -112 .. -90, room for Flying Archon & 3 Shield Crystals!)
      { id: 'to-c5-deck', minX: -8.2, maxX: 8.2, minY: 0.6, maxY: 3.0, minZ: -112, maxZ: -90, walkableTop: true, kind: 'platform' },
      { id: 'to-c5-nose', minX: -6.4, maxX: 6.4, minY: 3.0, maxY: 6.4, minZ: -112, maxZ: -108.5, walkableTop: false, kind: 'wall' },
      { id: 'to-c5-pil-l', minX: -6.6, maxX: -4.8, minY: 3.0, maxY: 6.8, minZ: -102, maxZ: -99.5, walkableTop: false, kind: 'pillar' },
      { id: 'to-c5-pil-r', minX: 4.8, maxX: 6.6, minY: 3.0, maxY: 6.8, minZ: -102, maxZ: -99.5, walkableTop: false, kind: 'pillar' },
      { id: 'to-c5-b1', minX: -3.2, maxX: 3.2, minY: 3.0, maxY: 4.25, minZ: -94.5, maxZ: -93.0, walkableTop: true, kind: 'bunker' },
    ],
    ramps: [
      { id: 'to-r34', minX: -2.8, maxX: 2.8, minZ: -62.0, maxZ: -58.0, axis: 'z', yLow: 2.2, yHigh: 3.2, dir: -1 },
    ],
    rampEntries: [],
    crateSpots: [
      [-3.5, 1.0, 2.5],
      [8.5, 3.3, -19.0],
      [0, 2.2, -55.0],
      [-8.2, 5.6, -73.0],
      [4.2, 3.0, -92.0],
    ],
    jumpPadSpots: [
      { id: 'to-pad-1', pos: [-3.6, 1.0, -2.5], boostX: 0, boostZ: -8.5 },
      { id: 'to-pad-2', pos: [0, 1.6, -28.2], boostX: 0, boostZ: -11.5 },
      { id: 'to-pad-3', pos: [-3.2, 2.2, -38.5], boostX: 0, boostZ: 11.5 },
      { id: 'to-pad-4', pos: [0, 3.2, -82.2], boostX: 0, boostZ: -11.5 },
      { id: 'to-pad-5', pos: [-4.0, 3.0, -92.0], boostX: 0, boostZ: 12.0 },
      { id: 'to-pad-6', pos: [-3.8, 3.2, -65.0], boostX: 0, boostZ: 9.5 },
    ],
    crystalSpots: [
      [-5.6, 8.2, -98.5],
      [5.6, 8.2, -98.5],
      [0.0, 9.6, -104.5],
    ],
    enemySpawnPads: [
      [0, 1.0, 1.5],
      [-8.5, 3.3, -19.0],
      [8.5, 3.3, -19.0],
      [0, 2.2, -48.0],
      [-8.2, 5.6, -73.0],
      [8.2, 5.6, -73.0],
      [0, 3.0, -99.0],
    ],
    grappleAnchors: [
      [0, 8.2, -6.0],
      [-8.5, 9.4, -19.0],
      [8.5, 9.4, -19.0],
      [0, 9.2, -33.0],
      [0, 9.8, -48.0],
      [0, 10.6, -72.0],
      [0, 11.0, -87.0],
      [0, 11.4, -100.0],
    ],
    slotMachineSpot: [0, -100, 0],
    upgradeStationSpot: [0, -100, 0],
    portalSpot: [0, 1.0, 14.5],
    objectiveSpots: [
      { id: 'train-engine-core', label: '磁浮主反应核', pos: [0, 3.0, -105.5], kind: 'train-engine' },
      { id: 'train-extract-pod', label: '空天撤离舱', pos: [0, 1.0, 13.5], kind: 'extract-pod' },
    ],
    trainLaserSpots: [
      { id: 'to-laser-1', z: -40.5, minX: -5.3, maxX: 5.3, yLow: 3.52, yHigh: 4.95, period: 3.0, phase: 0.0 },
      { id: 'to-laser-2', z: -53.5, minX: -5.3, maxX: 5.3, yLow: 3.52, yHigh: 4.95, period: 3.0, phase: 1.5 },
    ],
  },

  /**
   * V11.2 TRAIN ROUTE 3: HELLFIRE FOUNDRY IRONCLAD (Car 2 Laser Tunnel + Shrine, Car 4 Dual-Ramp Mech Deck, Car 5 TWIN Engine Cores!)
   */
  'train-foundry': {
    id: 'train-foundry',
    mode: 'train-heist',
    name: '熔炉装甲重列 · 双核劫案',
    enName: 'HELLFIRE IRONCLAD EXPRESS',
    subtitle: '炽焰黑钢军火重列 · Car 2 激光祭坛隧道 → Car 4 双机甲钢桥 → Car 5 左右双引擎核',
    startWave: 1,
    bossKind: 'boss',
    deckY: 4.0,
    daisY: 1.0,
    bounds: { minX: -16, maxX: 16, minZ: -116, maxZ: 22 },
    hasGroundPlane: false,
    voidFloorY: -8,
    gravityMult: 1.0,
    hasTerminals: false,
    playerSpawn: [0, 1.0, 14.5],
    bossSpawn: [0, 1.0, -92.0],
    boxes: [
      // CAR 1: Rear Ironclad Caboose (y = 1.0, z = -6 .. +18)
      { id: 'tf-c1-deck', minX: -5.2, maxX: 5.2, minY: -1.2, maxY: 1.0, minZ: -6, maxZ: 18, walkableTop: true, kind: 'platform' },
      { id: 'tf-c1-pil-l', minX: -4.4, maxX: -2.8, minY: 1.0, maxY: 3.8, minZ: 4.5, maxZ: 6.5, walkableTop: false, kind: 'pillar' },
      { id: 'tf-c1-pil-r', minX: 2.8, maxX: 4.4, minY: 1.0, maxY: 3.8, minZ: 4.5, maxZ: 6.5, walkableTop: false, kind: 'pillar' },
      { id: 'tf-c1-b1', minX: -2.2, maxX: 2.2, minY: 1.0, maxY: 2.25, minZ: -1.5, maxZ: 0.0, walkableTop: true, kind: 'bunker' },
      { id: 'tf-cpl-12', minX: -2.8, maxX: 2.8, minY: 0.2, maxY: 1.0, minZ: -8, maxZ: -6, walkableTop: true, kind: 'dais' },

      // CAR 2: Furnace Laser Slide Tunnel + Open Skylight Central Risk Shrine (y = 1.0, z = -30 .. -8)
      { id: 'tf-c2-deck', minX: -5.4, maxX: 5.4, minY: -1.2, maxY: 1.0, minZ: -30, maxZ: -8, walkableTop: true, kind: 'platform' },
      { id: 'tf-c2-wall-l', minX: -5.4, maxX: -4.7, minY: 1.0, maxY: 3.8, minZ: -29, maxZ: -9, walkableTop: false, kind: 'wall' },
      { id: 'tf-c2-wall-r', minX: 4.7, maxX: 5.4, minY: 1.0, maxY: 3.8, minZ: -29, maxZ: -9, walkableTop: false, kind: 'wall' },
      { id: 'tf-c2-roof-a', minX: -5.2, maxX: 5.2, minY: 3.8, maxY: 4.2, minZ: -16, maxZ: -9, walkableTop: true, kind: 'platform' },
      { id: 'tf-c2-roof-b', minX: -5.2, maxX: 5.2, minY: 3.8, maxY: 4.2, minZ: -29, maxZ: -22, walkableTop: true, kind: 'platform' },
      { id: 'tf-cpl-23', minX: -2.8, maxX: 2.8, minY: 0.2, maxY: 1.0, minZ: -32, maxZ: -30, walkableTop: true, kind: 'dais' },

      // CAR 3: Heavy Smelter Vault Car (y = 1.0, z = -54 .. -32)
      { id: 'tf-c3-deck', minX: -5.6, maxX: 5.6, minY: -1.2, maxY: 1.0, minZ: -54, maxZ: -32, walkableTop: true, kind: 'platform' },
      { id: 'tf-c3-wall-l', minX: -5.6, maxX: -4.9, minY: 1.0, maxY: 3.8, minZ: -54, maxZ: -32, walkableTop: false, kind: 'wall' },
      { id: 'tf-c3-wall-r', minX: 4.9, maxX: 5.6, minY: 1.0, maxY: 3.8, minZ: -54, maxZ: -32, walkableTop: false, kind: 'wall' },
      { id: 'tf-c3-roof', minX: -5.4, maxX: 5.4, minY: 3.8, maxY: 4.2, minZ: -54, maxZ: -32, walkableTop: true, kind: 'platform' },
      { id: 'tf-c3-b1', minX: -3.2, maxX: -1.0, minY: 1.0, maxY: 2.25, minZ: -44.2, maxZ: -42.6, walkableTop: true, kind: 'bunker' },
      { id: 'tf-c3-b2', minX: 1.0, maxX: 3.2, minY: 1.0, maxY: 2.25, minZ: -44.2, maxZ: -42.6, walkableTop: true, kind: 'bunker' },
      { id: 'tf-cpl-34', minX: -2.8, maxX: 2.8, minY: 0.2, maxY: 1.0, minZ: -56, maxZ: -54, walkableTop: true, kind: 'dais' },

      // CAR 4: Double-Deck Foundry Mech Car with Central Furnace Overpass (y = 1.0 & 3.5, z = -78 .. -56)
      { id: 'tf-c4-deck', minX: -5.8, maxX: 5.8, minY: -1.2, maxY: 1.0, minZ: -78, maxZ: -56, walkableTop: true, kind: 'platform' },
      { id: 'tf-c4-hi', minX: -3.0, maxX: 3.0, minY: 3.1, maxY: 3.5, minZ: -72, maxZ: -62, walkableTop: true, kind: 'platform' },
      { id: 'tf-c4-pil-l', minX: -5.0, maxX: -3.6, minY: 1.0, maxY: 3.8, minZ: -68, maxZ: -66, walkableTop: false, kind: 'pillar' },
      { id: 'tf-c4-pil-r', minX: 3.6, maxX: 5.0, minY: 1.0, maxY: 3.8, minZ: -68, maxZ: -66, walkableTop: false, kind: 'pillar' },
      { id: 'tf-cpl-45', minX: -2.8, maxX: 2.8, minY: 0.2, maxY: 1.0, minZ: -80, maxZ: -78, walkableTop: true, kind: 'dais' },

      // CAR 5: Extra-Wide Hellfire Twin-Core Engine Room (y = 1.0, z = -110 .. -80)
      { id: 'tf-c5-deck', minX: -7.2, maxX: 7.2, minY: -1.2, maxY: 1.0, minZ: -110, maxZ: -80, walkableTop: true, kind: 'platform' },
      { id: 'tf-c5-nose', minX: -7.2, maxX: 7.2, minY: 1.0, maxY: 5.0, minZ: -110, maxZ: -105.5, walkableTop: false, kind: 'wall' },
      { id: 'tf-c5-pil-l', minX: -5.4, maxX: -3.6, minY: 1.0, maxY: 4.8, minZ: -94, maxZ: -91.5, walkableTop: false, kind: 'pillar' },
      { id: 'tf-c5-pil-r', minX: 3.6, maxX: 5.4, minY: 1.0, maxY: 4.8, minZ: -94, maxZ: -91.5, walkableTop: false, kind: 'pillar' },
      { id: 'tf-c5-b1', minX: -2.4, maxX: 2.4, minY: 1.0, maxY: 2.25, minZ: -99.5, maxZ: -98.0, walkableTop: true, kind: 'bunker' },
      { id: 'tf-c5-b2', minX: -2.4, maxX: 2.4, minY: 1.0, maxY: 2.25, minZ: -86.0, maxZ: -84.5, walkableTop: true, kind: 'bunker' },
    ],
    ramps: [
      { id: 'tf-r1-roof', minX: 2.2, maxX: 4.4, minZ: -9.0, maxZ: -2.0, axis: 'z', yLow: 1.0, yHigh: 4.2, dir: -1 },
      { id: 'tf-r4-south', minX: -2.2, maxX: 2.2, minZ: -62.0, maxZ: -56.5, axis: 'z', yLow: 1.0, yHigh: 3.5, dir: -1 },
      { id: 'tf-r4-north', minX: -2.2, maxX: 2.2, minZ: -77.5, maxZ: -72.0, axis: 'z', yLow: 1.0, yHigh: 3.5, dir: 1 },
    ],
    rampEntries: [],
    crateSpots: [
      [-3.4, 1.0, 1.5],
      [3.4, 1.0, -18.5],
      [0, 1.0, -50.0],
      [-2.0, 3.5, -67.0],
      [4.2, 1.0, -83.0],
    ],
    jumpPadSpots: [
      { id: 'tf-pad-1', pos: [-3.5, 1.0, -4.5], boostX: 0, boostZ: -5.5 },
      { id: 'tf-pad-2', pos: [0, 4.2, -10.5], boostX: 0, boostZ: 8.5 },
      { id: 'tf-pad-3', pos: [0, 4.2, -34.0], boostX: 0, boostZ: 8.5 },
      { id: 'tf-pad-4', pos: [4.0, 1.0, -58.5], boostX: 0, boostZ: -5.0 },
      { id: 'tf-pad-5', pos: [2.0, 3.5, -67.0], boostX: 0, boostZ: 9.5 },
      { id: 'tf-pad-6', pos: [-4.4, 1.0, -83.0], boostX: 0, boostZ: 9.5 },
    ],
    crystalSpots: [
      [-4.5, 5.4, -93.0],
      [4.5, 5.4, -93.0],
    ],
    enemySpawnPads: [
      [0, 1.0, 2.0],
      [-2.6, 1.0, -16.0],
      [2.6, 1.0, -24.0],
      [0, 1.0, -40.0],
      [0, 1.0, -50.0],
      [-4.0, 1.0, -64.0],
      [4.0, 1.0, -70.0],
      [-3.6, 1.0, -89.0],
      [3.6, 1.0, -89.0],
    ],
    grappleAnchors: [
      [0, 7.6, 2.0],
      [0, 8.2, -18.0],
      [0, 8.2, -38.0],
      [0, 8.2, -50.0],
      [0, 8.4, -67.0],
      [0, 8.4, -84.0],
      [0, 8.8, -96.0],
    ],
    slotMachineSpot: [0, -100, 0],
    upgradeStationSpot: [0, -100, 0],
    portalSpot: [0, 1.0, 14.5],
    objectiveSpots: [
      { id: 'train-engine-l', label: '左舷熔炉核', pos: [-4.4, 1.0, -101.5], kind: 'train-engine' },
      { id: 'train-engine-r', label: '右舷熔炉核', pos: [4.4, 1.0, -101.5], kind: 'train-engine' },
      { id: 'train-extract-pod', label: '装甲撤离舱', pos: [0, 1.0, 13.5], kind: 'extract-pod' },
    ],
    trainLaserSpots: [
      { id: 'tf-laser-c2a', z: -14.0, minX: -4.7, maxX: 4.7, yLow: 2.32, yHigh: 3.7, period: 2.9, phase: 0.0 },
      { id: 'tf-laser-c2b', z: -24.5, minX: -4.7, maxX: 4.7, yLow: 2.32, yHigh: 3.7, period: 2.9, phase: 1.45 },
      { id: 'tf-laser-c3a', z: -38.0, minX: -4.9, maxX: 4.9, yLow: 2.32, yHigh: 3.7, period: 2.7, phase: 0.4 },
      { id: 'tf-laser-c3b', z: -49.0, minX: -4.9, maxX: 4.9, yLow: 2.32, yHigh: 3.7, period: 2.7, phase: 1.75 },
      { id: 'tf-laser-c4', z: -67.0, minX: -5.4, maxX: 5.4, yLow: 2.25, yHigh: 3.05, period: 3.0, phase: 0.9 },
    ],
  },

  /**
   * V10 WORLD 3A: SPEEDRUN COURSE 1 — NEON ROOFTOP BLITZ (14s ACE, 8 targets, Neon White discard boosts)
   */
  'speedrun-1': {
    id: 'speedrun-1',
    mode: 'speedrun',
    name: '速通 01 · 霓虹天台突袭',
    enName: 'SPEEDRUN 01 // NEON ROOFTOPS',
    subtitle: '8 名目标 · 三段高楼天台跃迁 · 按 [X] 弃枪换身法冲刺 14s ACE 牌',
    startWave: 1,
    bossKind: 'boss',
    deckY: 6.2,
    daisY: 2.0,
    bounds: { minX: -24, maxX: 24, minZ: -96, maxZ: 20 },
    hasGroundPlane: false,
    voidFloorY: -10,
    gravityMult: 0.92,
    hasTerminals: false,
    playerSpawn: [0, 2.0, 12.0],
    bossSpawn: [0, 4.5, -74.0],
    boxes: [
      { id: 'sr1-p1', minX: -6.5, maxX: 6.5, minY: -0.5, maxY: 2.0, minZ: 2, maxZ: 16, walkableTop: true, kind: 'platform' },
      { id: 'sr1-p2', minX: -8.0, maxX: 8.0, minY: 0.5, maxY: 3.2, minZ: -24, maxZ: -4, walkableTop: true, kind: 'platform' },
      { id: 'sr1-b1', minX: -3.5, maxX: 3.5, minY: 3.2, maxY: 4.45, minZ: -15, maxZ: -13.6, walkableTop: true, kind: 'bunker' },
      { id: 'sr1-p3', minX: -7.0, maxX: 7.0, minY: 3.5, maxY: 6.2, minZ: -54, maxZ: -30, walkableTop: true, kind: 'platform' },
      { id: 'sr1-side-w', minX: -16.0, maxX: -10.0, minY: 4.2, maxY: 6.8, minZ: -46, maxZ: -34, walkableTop: true, kind: 'platform' },
      { id: 'sr1-side-e', minX: 10.0, maxX: 16.0, minY: 4.2, maxY: 6.8, minZ: -46, maxZ: -34, walkableTop: true, kind: 'platform' },
      { id: 'sr1-p4', minX: -9.0, maxX: 9.0, minY: 2.0, maxY: 4.5, minZ: -90, maxZ: -60, walkableTop: true, kind: 'platform' },
      { id: 'sr1-pil1', minX: -5.6, maxX: -3.8, minY: 4.5, maxY: 8.0, minZ: -74, maxZ: -72, walkableTop: false, kind: 'pillar' },
      { id: 'sr1-pil2', minX: 3.8, maxX: 5.6, minY: 4.5, maxY: 8.0, minZ: -74, maxZ: -72, walkableTop: false, kind: 'pillar' },
    ],
    ramps: [
      { id: 'sr1-r1', minX: -2.6, maxX: 2.6, minZ: -30, maxZ: -24, axis: 'z', yLow: 3.2, yHigh: 6.2, dir: -1 },
    ],
    rampEntries: [],
    crateSpots: [],
    jumpPadSpots: [
      { id: 'sr1-jp1', pos: [0, 2.0, 3.6], boostX: 0, boostZ: -8.5 },
      { id: 'sr1-jp2', pos: [0, 3.2, -21.5], boostX: 0, boostZ: -8.5 },
      { id: 'sr1-jp3', pos: [0, 6.2, -52.0], boostX: 0, boostZ: -9.5 },
    ],
    crystalSpots: [],
    enemySpawnPads: [],
    grappleAnchors: [
      [0, 8.0, -8.0],
      [0, 10.8, -36.0],
      [-11.0, 10.8, -40.0],
      [11.0, 10.8, -40.0],
      [0, 10.2, -64.0],
    ],
    slotMachineSpot: [0, -100, 0],
    upgradeStationSpot: [0, -100, 0],
    portalSpot: [0, 4.5, -84.0],
    objectiveSpots: [
      { id: 'sr1-cp1', label: '重生点 1', pos: [0, 3.2, -8.5], kind: 'checkpoint' },
      { id: 'sr1-cp2', label: '重生点 2', pos: [0, 6.2, -33.5], kind: 'checkpoint' },
      { id: 'sr1-cp3', label: '重生点 3', pos: [0, 4.5, -63.0], kind: 'checkpoint' },
      { id: 'sr1-finish', label: '终点金门', pos: [0, 4.5, -84.0], kind: 'finish-gate' },
    ],
    speedrunTargets: [
      { kind: 'raider', pos: [-3.2, 3.2, -10.5] },
      { kind: 'raider', pos: [3.2, 3.2, -10.5] },
      { kind: 'trooper', pos: [0, 3.2, -19.5] },
      { kind: 'stalker', pos: [-13.0, 6.8, -40.0] },
      { kind: 'stalker', pos: [13.0, 6.8, -40.0] },
      { kind: 'drone', pos: [0, 9.2, -46.0] },
      { kind: 'trooper', pos: [-4.5, 4.5, -69.0] },
      { kind: 'raider', pos: [4.5, 4.5, -75.0] },
    ],
    speedrunPar: { devSec: 10.8, aceSec: 14.0, sSec: 19.0, aSec: 26.0 },
  },

  /**
   * V10 WORLD 3B: SPEEDRUN COURSE 2 — RIFT VERTICAL TOWER (16s ACE, 9 targets, ascending spiral climb)
   */
  'speedrun-2': {
    id: 'speedrun-2',
    mode: 'speedrun',
    name: '速通 02 · 裂隙垂直跃塔',
    enName: 'SPEEDRUN 02 // RIFT SPIRE',
    subtitle: '9 名目标 · 螺旋攀升立体浮塔 · 散弹弃枪升空跳直切捷径',
    startWave: 1,
    bossKind: 'archon',
    deckY: 16.5,
    daisY: 0,
    bounds: { minX: -28, maxX: 28, minZ: -30, maxZ: 30 },
    hasGroundPlane: false,
    voidFloorY: -10,
    gravityMult: 0.84,
    hasTerminals: false,
    playerSpawn: [0, 0.5, 20.0],
    bossSpawn: [0, 16.5, 0],
    boxes: [
      // Tier 0: South Entry Pad (y = 0.5)
      { id: 'sr2-t0', minX: -8, maxX: 8, minY: -1.5, maxY: 0.5, minZ: 12, maxZ: 24, walkableTop: true, kind: 'platform' },
      // Tier 1: East Ledge (y = 4.2)
      { id: 'sr2-t1', minX: 10, maxX: 22, minY: 2.0, maxY: 4.2, minZ: -4, maxZ: 12, walkableTop: true, kind: 'platform' },
      // Tier 2: North Ledge (y = 8.4)
      { id: 'sr2-t2', minX: -10, maxX: 12, minY: 6.2, maxY: 8.4, minZ: -22, maxZ: -10, walkableTop: true, kind: 'platform' },
      // Tier 3: West Ledge (y = 12.4)
      { id: 'sr2-t3', minX: -22, maxX: -10, minY: 10.2, maxY: 12.4, minZ: -10, maxZ: 10, walkableTop: true, kind: 'platform' },
      // Tier 4: Central Summit Crown (y = 16.5)
      { id: 'sr2-t4', minX: -9, maxX: 9, minY: 14.0, maxY: 16.5, minZ: -9, maxZ: 9, walkableTop: true, kind: 'platform' },
      { id: 'sr2-b1', minX: 13.5, maxX: 16.5, minY: 4.2, maxY: 5.45, minZ: 2.5, maxZ: 4.0, walkableTop: true, kind: 'bunker' },
      { id: 'sr2-b2', minX: -16.5, maxX: -13.5, minY: 12.4, maxY: 13.65, minZ: -1.5, maxZ: 0.0, walkableTop: true, kind: 'bunker' },
    ],
    ramps: [],
    rampEntries: [],
    crateSpots: [],
    jumpPadSpots: [
      { id: 'sr2-jp0', pos: [5.5, 0.5, 14.5], boostX: 7.5, boostZ: -5.5 },
      { id: 'sr2-jp1', pos: [15.5, 4.2, -2.0], boostX: -6.5, boostZ: -7.5 },
      { id: 'sr2-jp2', pos: [-7.5, 8.4, -15.5], boostX: -6.5, boostZ: 6.5 },
      { id: 'sr2-jp3', pos: [-12.0, 12.4, 2.0], boostX: 7.5, boostZ: -1.5 },
    ],
    crystalSpots: [],
    enemySpawnPads: [],
    grappleAnchors: [
      [15.0, 8.6, 6.0],
      [6.0, 13.0, -14.0],
      [-15.0, 16.8, -4.0],
      [0.0, 21.5, 0.0],
      [0.0, 12.0, 4.0],
    ],
    slotMachineSpot: [0, -100, 0],
    upgradeStationSpot: [0, -100, 0],
    portalSpot: [0, 16.5, -2.5],
    objectiveSpots: [
      { id: 'sr2-cp1', label: '重生点 1', pos: [15.5, 4.2, 8.0], kind: 'checkpoint' },
      { id: 'sr2-cp2', label: '重生点 2', pos: [0.0, 8.4, -15.5], kind: 'checkpoint' },
      { id: 'sr2-cp3', label: '重生点 3', pos: [-16.0, 12.4, 5.5], kind: 'checkpoint' },
      { id: 'sr2-finish', label: '塔顶金门', pos: [0, 16.5, -2.5], kind: 'finish-gate' },
    ],
    speedrunTargets: [
      { kind: 'raider', pos: [15.5, 4.2, 7.5] },
      { kind: 'trooper', pos: [17.5, 4.2, 0.5] },
      { kind: 'drone', pos: [8.0, 9.5, -5.0] },
      { kind: 'raider', pos: [3.5, 8.4, -16.5] },
      { kind: 'stalker', pos: [-4.5, 8.4, -17.5] },
      { kind: 'trooper', pos: [-16.0, 12.4, -4.5] },
      { kind: 'raider', pos: [-15.5, 12.4, 5.0] },
      { kind: 'drone', pos: [-4.0, 19.2, 3.5] },
      { kind: 'weaver', pos: [4.0, 16.5, 3.5] },
    ],
    speedrunPar: { devSec: 12.2, aceSec: 16.0, sSec: 22.0, aSec: 30.0 },
  },

  /**
   * V10 WORLD 3C: SPEEDRUN COURSE 3 — FOUNDRY GAUNTLET (18s ACE, 10 targets, laser slide-canyon + sky zip)
   */
  'speedrun-3': {
    id: 'speedrun-3',
    mode: 'speedrun',
    name: '速通 03 · 熔炉极速走廊',
    enName: 'SPEEDRUN 03 // FOUNDRY GAUNTLET',
    subtitle: '10 名目标 · 激光滑铲峡谷 + 跨渊飞索连跳 · 极限冲刺 18s ACE',
    startWave: 1,
    bossKind: 'boss',
    deckY: 5.5,
    daisY: 2.0,
    bounds: { minX: -22, maxX: 22, minZ: -108, maxZ: 18 },
    hasGroundPlane: false,
    voidFloorY: -10,
    gravityMult: 0.9,
    hasTerminals: false,
    playerSpawn: [0, 2.0, 12.0],
    bossSpawn: [0, 5.5, -90.0],
    boxes: [
      { id: 'sr3-p1', minX: -5.5, maxX: 5.5, minY: -0.5, maxY: 2.0, minZ: -20, maxZ: 15, walkableTop: true, kind: 'platform' },
      { id: 'sr3-w1l', minX: -6.1, maxX: -5.5, minY: 2.0, maxY: 5.5, minZ: -20, maxZ: 4, walkableTop: false, kind: 'wall' },
      { id: 'sr3-w1r', minX: 5.5, maxX: 6.1, minY: 2.0, maxY: 5.5, minZ: -20, maxZ: 4, walkableTop: false, kind: 'wall' },
      // Mid chasm twin islands
      { id: 'sr3-mid-l', minX: -14.0, maxX: -4.5, minY: 1.0, maxY: 3.6, minZ: -52, maxZ: -28, walkableTop: true, kind: 'platform' },
      { id: 'sr3-mid-r', minX: 4.5, maxX: 14.0, minY: 1.0, maxY: 3.6, minZ: -52, maxZ: -28, walkableTop: true, kind: 'platform' },
      // Elevated Foundry Deck
      { id: 'sr3-p3', minX: -8.5, maxX: 8.5, minY: 2.8, maxY: 5.5, minZ: -104, maxZ: -60, walkableTop: true, kind: 'platform' },
      { id: 'sr3-b1', minX: -4.2, maxX: -1.4, minY: 5.5, maxY: 6.75, minZ: -74, maxZ: -72.5, walkableTop: true, kind: 'bunker' },
      { id: 'sr3-b2', minX: 1.4, maxX: 4.2, minY: 5.5, maxY: 6.75, minZ: -86, maxZ: -84.5, walkableTop: true, kind: 'bunker' },
    ],
    ramps: [],
    rampEntries: [],
    crateSpots: [],
    jumpPadSpots: [
      { id: 'sr3-jp1', pos: [0, 2.0, -18.2], boostX: 0, boostZ: -9.5 },
      { id: 'sr3-jp2l', pos: [-9.0, 3.6, -49.5], boostX: 4.5, boostZ: -9.0 },
      { id: 'sr3-jp2r', pos: [9.0, 3.6, -49.5], boostX: -4.5, boostZ: -9.0 },
    ],
    crystalSpots: [],
    enemySpawnPads: [],
    grappleAnchors: [
      [-8.5, 9.2, -36.0],
      [8.5, 9.2, -36.0],
      [0, 10.5, -56.0],
      [0, 10.8, -80.0],
    ],
    slotMachineSpot: [0, -100, 0],
    upgradeStationSpot: [0, -100, 0],
    portalSpot: [0, 5.5, -98.0],
    objectiveSpots: [
      { id: 'sr3-cp1l', label: '重生点 1A', pos: [-9.0, 3.6, -32.0], kind: 'checkpoint' },
      { id: 'sr3-cp1r', label: '重生点 1B', pos: [9.0, 3.6, -32.0], kind: 'checkpoint' },
      { id: 'sr3-cp2', label: '重生点 2', pos: [0.0, 5.5, -63.5], kind: 'checkpoint' },
      { id: 'sr3-finish', label: '熔炉终点门', pos: [0, 5.5, -98.0], kind: 'finish-gate' },
    ],
    trainLaserSpots: [
      { id: 'sr3-laser-1', z: -6.0, minX: -5.5, maxX: 5.5, yLow: 3.32, yHigh: 4.8, period: 2.8, phase: 0 },
      { id: 'sr3-laser-2', z: -14.5, minX: -5.5, maxX: 5.5, yLow: 3.32, yHigh: 4.8, period: 2.8, phase: 1.4 },
    ],
    speedrunTargets: [
      { kind: 'raider', pos: [-2.4, 2.0, -2.0] },
      { kind: 'raider', pos: [2.4, 2.0, -10.5] },
      { kind: 'trooper', pos: [-9.5, 3.6, -36.0] },
      { kind: 'trooper', pos: [9.5, 3.6, -36.0] },
      { kind: 'stalker', pos: [-9.2, 3.6, -46.0] },
      { kind: 'stalker', pos: [9.2, 3.6, -46.0] },
      { kind: 'drone', pos: [0, 8.8, -64.0] },
      { kind: 'trooper', pos: [-4.0, 5.5, -78.0] },
      { kind: 'weaver', pos: [4.0, 5.5, -82.0] },
      { kind: 'loader', pos: [0, 5.5, -91.0] },
    ],
    speedrunPar: { devSec: 14.0, aceSec: 18.0, sSec: 25.0, aSec: 34.0 },
  },

  /**
   * V11 WORLD 3D: SPEEDRUN COURSE 4 — SKY SLINGSHOT (12 targets, low-G multi-tier aerial island chain)
   */
  'speedrun-4': {
    id: 'speedrun-4',
    mode: 'speedrun',
    name: '速通 04 · 天穹弹射栈道',
    enName: 'SPEEDRUN 04 // SKY SLINGSHOT',
    subtitle: '12 名目标 · 低重浮空叠台 + 飞索弹射捷径 · 冲刺 20s ACE / 15.5s DEV 红牌',
    startWave: 1,
    bossKind: 'archon',
    deckY: 10.5,
    daisY: 2.0,
    bounds: { minX: -30, maxX: 30, minZ: -120, maxZ: 22 },
    hasGroundPlane: false,
    voidFloorY: -12,
    gravityMult: 0.78,
    hasTerminals: false,
    playerSpawn: [0, 2.0, 14.0],
    bossSpawn: [0, 10.5, -104.0],
    boxes: [
      { id: 'sr4-start', minX: -7, maxX: 7, minY: -0.5, maxY: 2.0, minZ: 4, maxZ: 18, walkableTop: true, kind: 'platform' },
      { id: 'sr4-w1', minX: -18, maxX: -6, minY: 2.2, maxY: 4.8, minZ: -26, maxZ: -6, walkableTop: true, kind: 'platform' },
      { id: 'sr4-e1', minX: 6, maxX: 18, minY: 2.2, maxY: 4.8, minZ: -26, maxZ: -6, walkableTop: true, kind: 'platform' },
      { id: 'sr4-mid', minX: -9, maxX: 9, minY: 5.0, maxY: 7.8, minZ: -58, maxZ: -34, walkableTop: true, kind: 'platform' },
      { id: 'sr4-mid-b1', minX: -4.2, maxX: 4.2, minY: 7.8, maxY: 9.0, minZ: -48, maxZ: -46.5, walkableTop: true, kind: 'bunker' },
      { id: 'sr4-hi-w', minX: -22, maxX: -10, minY: 7.4, maxY: 10.2, minZ: -86, maxZ: -66, walkableTop: true, kind: 'platform' },
      { id: 'sr4-hi-e', minX: 10, maxX: 22, minY: 7.4, maxY: 10.2, minZ: -86, maxZ: -66, walkableTop: true, kind: 'platform' },
      { id: 'sr4-end', minX: -10, maxX: 10, minY: 7.8, maxY: 10.5, minZ: -116, maxZ: -92, walkableTop: true, kind: 'platform' },
      { id: 'sr4-pil1', minX: -7.5, maxX: -5.5, minY: 10.5, maxY: 14.5, minZ: -104, maxZ: -102, walkableTop: false, kind: 'pillar' },
      { id: 'sr4-pil2', minX: 5.5, maxX: 7.5, minY: 10.5, maxY: 14.5, minZ: -104, maxZ: -102, walkableTop: false, kind: 'pillar' },
    ],
    ramps: [],
    rampEntries: [],
    crateSpots: [],
    jumpPadSpots: [
      { id: 'sr4-jp0', pos: [0, 2.0, 5.8], boostX: 0, boostZ: -11.0 },
      { id: 'sr4-jp1w', pos: [-11.5, 4.8, -23.5], boostX: 5.5, boostZ: -9.5 },
      { id: 'sr4-jp1e', pos: [11.5, 4.8, -23.5], boostX: -5.5, boostZ: -9.5 },
      { id: 'sr4-jp2', pos: [0, 7.8, -55.8], boostX: 0, boostZ: -11.0 },
      { id: 'sr4-jp3w', pos: [-13.5, 10.2, -83.5], boostX: 6.5, boostZ: -9.5 },
      { id: 'sr4-jp3e', pos: [13.5, 10.2, -83.5], boostX: -6.5, boostZ: -9.5 },
    ],
    crystalSpots: [],
    enemySpawnPads: [],
    grappleAnchors: [
      [-12.0, 10.5, -14.0],
      [12.0, 10.5, -14.0],
      [0.0, 13.5, -42.0],
      [-15.0, 15.8, -74.0],
      [15.0, 15.8, -74.0],
      [0.0, 16.5, -96.0],
    ],
    slotMachineSpot: [0, -100, 0],
    upgradeStationSpot: [0, -100, 0],
    portalSpot: [0, 10.5, -110.0],
    objectiveSpots: [
      { id: 'sr4-cp1', label: '重生点 1', pos: [0.0, 7.8, -37.5], kind: 'checkpoint' },
      { id: 'sr4-cp2', label: '重生点 2', pos: [0.0, 10.5, -95.0], kind: 'checkpoint' },
      { id: 'sr4-finish', label: '天穹金门', pos: [0, 10.5, -110.0], kind: 'finish-gate' },
    ],
    speedrunTargets: [
      { kind: 'raider', pos: [-12.0, 4.8, -12.0] },
      { kind: 'trooper', pos: [-12.5, 4.8, -21.0] },
      { kind: 'raider', pos: [12.0, 4.8, -12.0] },
      { kind: 'trooper', pos: [12.5, 4.8, -21.0] },
      { kind: 'drone', pos: [0.0, 9.8, -32.0] },
      { kind: 'stalker', pos: [-4.5, 7.8, -42.0] },
      { kind: 'stalker', pos: [4.5, 7.8, -42.0] },
      { kind: 'weaver', pos: [0.0, 7.8, -51.5] },
      { kind: 'stalker', pos: [-16.0, 10.2, -76.0] },
      { kind: 'stalker', pos: [16.0, 10.2, -76.0] },
      { kind: 'drone', pos: [0.0, 13.8, -94.0] },
      { kind: 'trooper', pos: [0.0, 10.5, -102.0] },
    ],
    speedrunPar: { devSec: 15.5, aceSec: 20.0, sSec: 27.0, aSec: 36.0 },
  },

  /**
   * V11 WORLD 3E: SPEEDRUN COURSE 5 — VAULT SANCTUM FINALE (14 targets, lasers + split tiers + elite gatekeeper)
   */
  'speedrun-5': {
    id: 'speedrun-5',
    mode: 'speedrun',
    name: '速通 05 · 秘藏终极圣殿',
    enName: 'SPEEDRUN 05 // VAULT FINALE',
    subtitle: '14 名目标 · 激光滑铲回廊 + 圣殿双层立体突袭 + 精英守门机甲 · 24s ACE / 18.5s DEV',
    startWave: 1,
    bossKind: 'boss',
    deckY: 9.0,
    daisY: 2.0,
    bounds: { minX: -28, maxX: 28, minZ: -124, maxZ: 22 },
    hasGroundPlane: false,
    voidFloorY: -12,
    gravityMult: 0.86,
    hasTerminals: false,
    playerSpawn: [0, 2.0, 15.0],
    bossSpawn: [0, 9.0, -104.0],
    boxes: [
      // Laser Gauntlet Entry
      { id: 'sr5-p1', minX: -5.5, maxX: 5.5, minY: -0.5, maxY: 2.0, minZ: -24, maxZ: 18, walkableTop: true, kind: 'platform' },
      { id: 'sr5-w1l', minX: -6.1, maxX: -5.5, minY: 2.0, maxY: 5.5, minZ: -24, maxZ: 6, walkableTop: false, kind: 'wall' },
      { id: 'sr5-w1r', minX: 5.5, maxX: 6.1, minY: 2.0, maxY: 5.5, minZ: -24, maxZ: 6, walkableTop: false, kind: 'wall' },
      // Mid Courtyard + Twin Elevated Sniper Balconies
      { id: 'sr5-mid', minX: -12, maxX: 12, minY: 1.8, maxY: 4.5, minZ: -64, maxZ: -32, walkableTop: true, kind: 'platform' },
      { id: 'sr5-bal-l', minX: -22, maxX: -13, minY: 4.8, maxY: 7.5, minZ: -58, maxZ: -38, walkableTop: true, kind: 'platform' },
      { id: 'sr5-bal-r', minX: 13, maxX: 22, minY: 4.8, maxY: 7.5, minZ: -58, maxZ: -38, walkableTop: true, kind: 'platform' },
      { id: 'sr5-mid-b1', minX: -4.5, maxX: 4.5, minY: 4.5, maxY: 5.8, minZ: -50, maxZ: -48.5, walkableTop: true, kind: 'bunker' },
      // Sanctum Crown Summit
      { id: 'sr5-end', minX: -12, maxX: 12, minY: 6.2, maxY: 9.0, minZ: -118, maxZ: -74, walkableTop: true, kind: 'platform' },
      { id: 'sr5-ob1', minX: -9.5, maxX: -7.2, minY: 9.0, maxY: 14.2, minZ: -108, maxZ: -105.5, walkableTop: false, kind: 'obelisk' },
      { id: 'sr5-ob2', minX: 7.2, maxX: 9.5, minY: 9.0, maxY: 14.2, minZ: -108, maxZ: -105.5, walkableTop: false, kind: 'obelisk' },
      { id: 'sr5-end-b1', minX: -5.5, maxX: -2.0, minY: 9.0, maxY: 10.3, minZ: -86, maxZ: -84.5, walkableTop: true, kind: 'bunker' },
      { id: 'sr5-end-b2', minX: 2.0, maxX: 5.5, minY: 9.0, maxY: 10.3, minZ: -86, maxZ: -84.5, walkableTop: true, kind: 'bunker' },
    ],
    ramps: [
      { id: 'sr5-r1', minX: -3.0, maxX: 3.0, minZ: -74, maxZ: -64, axis: 'z', yLow: 4.5, yHigh: 9.0, dir: -1 },
    ],
    rampEntries: [],
    crateSpots: [],
    jumpPadSpots: [
      { id: 'sr5-jp1', pos: [0, 2.0, -21.8], boostX: 0, boostZ: -10.5 },
      { id: 'sr5-jp2l', pos: [-9.5, 4.5, -40.0], boostX: -6.5, boostZ: -3.5 },
      { id: 'sr5-jp2r', pos: [9.5, 4.5, -40.0], boostX: 6.5, boostZ: -3.5 },
      { id: 'sr5-jp3', pos: [0, 4.5, -61.5], boostX: 0, boostZ: -11.0 },
    ],
    crystalSpots: [],
    enemySpawnPads: [],
    grappleAnchors: [
      [0, 8.6, -26.0],
      [-16.0, 12.2, -48.0],
      [16.0, 12.2, -48.0],
      [0, 14.5, -68.0],
      [0, 15.0, -96.0],
    ],
    slotMachineSpot: [0, -100, 0],
    upgradeStationSpot: [0, -100, 0],
    portalSpot: [0, 9.0, -112.0],
    objectiveSpots: [
      { id: 'sr5-cp1', label: '重生点 1', pos: [0.0, 4.5, -35.5], kind: 'checkpoint' },
      { id: 'sr5-cp2', label: '重生点 2', pos: [0.0, 9.0, -77.5], kind: 'checkpoint' },
      { id: 'sr5-finish', label: '圣殿终极门', pos: [0, 9.0, -112.0], kind: 'finish-gate' },
    ],
    trainLaserSpots: [
      { id: 'sr5-laser-1', z: -4.0, minX: -5.5, maxX: 5.5, yLow: 3.32, yHigh: 4.8, period: 2.6, phase: 0 },
      { id: 'sr5-laser-2', z: -13.0, minX: -5.5, maxX: 5.5, yLow: 3.32, yHigh: 4.8, period: 2.6, phase: 1.3 },
    ],
    speedrunTargets: [
      { kind: 'raider', pos: [-2.6, 2.0, -0.5] },
      { kind: 'raider', pos: [2.6, 2.0, -8.5] },
      { kind: 'trooper', pos: [0.0, 2.0, -17.5] },
      { kind: 'trooper', pos: [-6.5, 4.5, -42.0] },
      { kind: 'trooper', pos: [6.5, 4.5, -42.0] },
      { kind: 'stalker', pos: [-17.5, 7.5, -48.0] },
      { kind: 'stalker', pos: [17.5, 7.5, -48.0] },
      { kind: 'weaver', pos: [0.0, 4.5, -56.0] },
      { kind: 'drone', pos: [-4.0, 11.2, -74.0] },
      { kind: 'drone', pos: [4.0, 11.2, -74.0] },
      { kind: 'trooper', pos: [-6.5, 9.0, -90.0] },
      { kind: 'trooper', pos: [6.5, 9.0, -90.0] },
      { kind: 'stalker', pos: [0.0, 9.0, -98.0] },
      { kind: 'loader', pos: [0.0, 9.0, -104.5], eliteAffix: 'berserk' },
    ],
    speedrunPar: { devSec: 18.5, aceSec: 24.0, sSec: 32.0, aSec: 42.0 },
  },

  /**
   * V13 WORLD 5: VERTICAL ESCAPE TOWER — ABYSS ASCENT (102m rising lava shaft + 5 spiral tiers + summit Tesseract Boss)
   */
  'vertical-tower': {
    id: 'vertical-tower',
    mode: 'vertical-tower',
    name: '垂直逃生塔 · 深渊熔炉竖井',
    enName: 'ABYSS ASCENT // VERTICAL TOWER',
    subtitle: '102m 立体攀升竖井 · 不断上升虚空熔岩海 + 10s 多巴胺续命 · 登顶决战魔方矩阵 Boss',
    startWave: 1,
    bossKind: 'tesseract',
    deckY: 102.0,
    daisY: 0.0,
    bounds: { minX: -28, maxX: 28, minZ: -28, maxZ: 28 },
    hasGroundPlane: false,
    voidFloorY: -14,
    gravityMult: 0.78,
    hasTerminals: false,
    playerSpawn: [0, 0.2, 5.5],
    bossSpawn: [0, 102.4, -4.0],
    boxes: [
      // Tier 1 Base Hub (y = 0, centered inside open shaft, player spawns at +Z facing -Z directly toward vt-jp1 & vt-s1a)
      { id: 'vt-f1-base', minX: -11, maxX: 11, minY: -2.5, maxY: 0.0, minZ: -11, maxZ: 11, walkableTop: true, kind: 'platform' },
      // Tier 1 -> 2 Clockwise Outer Spiral (N -> E -> S -> W, 0 -> 22m, strict 5.5m steps, 0 XZ overlap!)
      { id: 'vt-s1a', minX: -14, maxX: 14, minY: 3.5, maxY: 5.5, minZ: -26, maxZ: -15, walkableTop: true, kind: 'platform' },
      { id: 'vt-s1b', minX: 15, maxX: 26, minY: 9.0, maxY: 11.0, minZ: -14, maxZ: 14, walkableTop: true, kind: 'platform' },
      { id: 'vt-s1c', minX: -14, maxX: 14, minY: 14.5, maxY: 16.5, minZ: 15, maxZ: 26, walkableTop: true, kind: 'platform' },
      // Tier 2 Hub (y = 22m, West)
      { id: 'vt-f2-hub', minX: -26, maxX: -15, minY: 19.5, maxY: 22.0, minZ: -14, maxZ: 14, walkableTop: true, kind: 'platform' },
      { id: 'vt-f2-b1', minX: -17.0, maxX: -15.6, minY: 22.0, maxY: 23.2, minZ: -2.0, maxZ: 2.0, walkableTop: true, kind: 'bunker' },
      // Tier 2 -> 3 Clockwise Outer Spiral (22m -> 44m)
      { id: 'vt-s2a', minX: -14, maxX: 14, minY: 25.5, maxY: 27.5, minZ: -26, maxZ: -15, walkableTop: true, kind: 'platform' },
      { id: 'vt-s2b', minX: 15, maxX: 26, minY: 31.0, maxY: 33.0, minZ: -14, maxZ: 14, walkableTop: true, kind: 'platform' },
      { id: 'vt-s2c', minX: -14, maxX: 14, minY: 36.5, maxY: 38.5, minZ: 15, maxZ: 26, walkableTop: true, kind: 'platform' },
      // Tier 3 Hub (y = 44m, West)
      { id: 'vt-f3-hub', minX: -26, maxX: -15, minY: 41.5, maxY: 44.0, minZ: -14, maxZ: 14, walkableTop: true, kind: 'platform' },
      { id: 'vt-f3-b1', minX: -17.0, maxX: -15.6, minY: 44.0, maxY: 45.2, minZ: -2.0, maxZ: 2.0, walkableTop: true, kind: 'bunker' },
      // Tier 3 -> 4 Clockwise Outer Spiral (44m -> 66m)
      { id: 'vt-s3a', minX: -14, maxX: 14, minY: 47.5, maxY: 49.5, minZ: -26, maxZ: -15, walkableTop: true, kind: 'platform' },
      { id: 'vt-s3b', minX: 15, maxX: 26, minY: 53.0, maxY: 55.0, minZ: -14, maxZ: 14, walkableTop: true, kind: 'platform' },
      { id: 'vt-s3c', minX: -14, maxX: 14, minY: 58.5, maxY: 60.5, minZ: 15, maxZ: 26, walkableTop: true, kind: 'platform' },
      // Tier 4 Hub (y = 66m, West)
      { id: 'vt-f4-hub', minX: -26, maxX: -15, minY: 63.5, maxY: 66.0, minZ: -14, maxZ: 14, walkableTop: true, kind: 'platform' },
      { id: 'vt-f4-b1', minX: -17.0, maxX: -15.6, minY: 66.0, maxY: 67.2, minZ: -2.0, maxZ: 2.0, walkableTop: true, kind: 'bunker' },
      // Tier 4 -> 5 Clockwise Outer Spiral (66m -> 88m)
      { id: 'vt-s4a', minX: -14, maxX: 14, minY: 69.5, maxY: 71.5, minZ: -26, maxZ: -15, walkableTop: true, kind: 'platform' },
      { id: 'vt-s4b', minX: 15, maxX: 26, minY: 75.0, maxY: 77.0, minZ: -14, maxZ: 14, walkableTop: true, kind: 'platform' },
      { id: 'vt-s4c', minX: -14, maxX: 14, minY: 80.5, maxY: 82.5, minZ: 15, maxZ: 26, walkableTop: true, kind: 'platform' },
      // Tier 5 Hub (y = 88m, West) -> Final Outer Ascent (93.0m N -> 97.5m E -> 102.0m Central Summit)
      { id: 'vt-f5-hub', minX: -26, maxX: -15, minY: 85.5, maxY: 88.0, minZ: -14, maxZ: 14, walkableTop: true, kind: 'platform' },
      { id: 'vt-s5a', minX: -14, maxX: 14, minY: 91.0, maxY: 93.0, minZ: -26, maxZ: -15, walkableTop: true, kind: 'platform' },
      { id: 'vt-s5b', minX: 15, maxX: 26, minY: 95.5, maxY: 97.5, minZ: -14, maxZ: 14, walkableTop: true, kind: 'platform' },
      // Summit Tesseract Boss Arena (y = 102m, cleanly inside [-14, 14] with 0 overlap against outer ring ±15..±26!)
      { id: 'vt-summit', minX: -14, maxX: 14, minY: 99.0, maxY: 102.0, minZ: -14, maxZ: 14, walkableTop: true, kind: 'platform' },
      { id: 'vt-sum-p1', minX: -10.5, maxX: -8.5, minY: 102.0, maxY: 106.2, minZ: -10.5, maxZ: -8.5, walkableTop: false, kind: 'pillar' },
      { id: 'vt-sum-p2', minX: 8.5, maxX: 10.5, minY: 102.0, maxY: 106.2, minZ: -10.5, maxZ: -8.5, walkableTop: false, kind: 'pillar' },
      { id: 'vt-sum-p3', minX: -10.5, maxX: -8.5, minY: 102.0, maxY: 106.2, minZ: 8.5, maxZ: 10.5, walkableTop: false, kind: 'pillar' },
      { id: 'vt-sum-p4', minX: 8.5, maxX: 10.5, minY: 102.0, maxY: 106.2, minZ: 8.5, maxZ: 10.5, walkableTop: false, kind: 'pillar' },
    ],
    ramps: [],
    rampEntries: [],
    crateSpots: [
      [-23.0, 22.0, -3.5],
      [-23.0, 44.0, -3.5],
      [-23.0, 66.0, -3.5],
      [-23.0, 88.0, -3.5],
      [-11.0, 102.0, 0.0],
      [11.0, 102.0, 0.0],
    ],
    jumpPadSpots: [
      { id: 'vt-jp1', pos: [0.0, 0.0, -7.5], boostX: 0.0, boostZ: -9.0 },
      { id: 'vt-jp2', pos: [10.5, 5.5, -19.5], boostX: 6.9, boostZ: 8.3 },
      { id: 'vt-jp3', pos: [19.5, 11.0, 10.5], boostX: -8.3, boostZ: 6.9 },
      { id: 'vt-jp4', pos: [-10.5, 16.5, 19.5], boostX: -6.9, boostZ: -8.3 },
      { id: 'vt-jp5', pos: [-19.5, 22.0, -10.5], boostX: 8.3, boostZ: -6.9 },
      { id: 'vt-jp6', pos: [10.5, 27.5, -19.5], boostX: 6.9, boostZ: 8.3 },
      { id: 'vt-jp7', pos: [19.5, 33.0, 10.5], boostX: -8.3, boostZ: 6.9 },
      { id: 'vt-jp8', pos: [-10.5, 38.5, 19.5], boostX: -6.9, boostZ: -8.3 },
      { id: 'vt-jp9', pos: [-19.5, 44.0, -10.5], boostX: 8.3, boostZ: -6.9 },
      { id: 'vt-jp10', pos: [10.5, 49.5, -19.5], boostX: 6.9, boostZ: 8.3 },
      { id: 'vt-jp11', pos: [19.5, 55.0, 10.5], boostX: -8.3, boostZ: 6.9 },
      { id: 'vt-jp12', pos: [-10.5, 60.5, 19.5], boostX: -6.9, boostZ: -8.3 },
      { id: 'vt-jp13', pos: [-19.5, 66.0, -10.5], boostX: 8.3, boostZ: -6.9 },
      { id: 'vt-jp14', pos: [10.5, 71.5, -19.5], boostX: 6.9, boostZ: 8.3 },
      { id: 'vt-jp15', pos: [19.5, 77.0, 10.5], boostX: -8.3, boostZ: 6.9 },
      { id: 'vt-jp16', pos: [-10.5, 82.5, 19.5], boostX: -6.9, boostZ: -8.3 },
      { id: 'vt-jp17', pos: [-19.5, 88.0, -10.5], boostX: 8.0, boostZ: -6.7 },
      { id: 'vt-jp18', pos: [10.5, 93.0, -19.5], boostX: 6.5, boostZ: 7.8 },
      { id: 'vt-jp19', pos: [19.5, 97.5, 0.0], boostX: -9.1, boostZ: 0.0 },
    ],
    crystalSpots: [],
    enemySpawnPads: [
      [3.5, 5.5, -20.5],
      [20.5, 11.0, 1.5],
      [-2.5, 16.5, 20.5],
      [-20.5, 22.0, -2.0],
      [2.5, 27.5, -20.5],
      [20.5, 33.0, 1.5],
      [-2.5, 38.5, 20.5],
      [-20.5, 44.0, -2.0],
      [2.5, 49.5, -20.5],
      [20.5, 55.0, 1.5],
      [-2.5, 60.5, 20.5],
      [-20.5, 66.0, -2.0],
      [2.5, 71.5, -20.5],
      [20.5, 77.0, 1.5],
      [-2.5, 82.5, 20.5],
      [-20.5, 88.0, -2.0],
      [2.5, 93.0, -20.5],
      [20.5, 97.5, -5.0],
      [0, 102.0, -10.0],
      [-9.5, 102.0, 0.0],
      [9.5, 102.0, 0.0],
    ],
    grappleAnchors: [
      [15.0, 10.5, -15.0],
      [15.0, 16.0, 15.0],
      [-15.0, 21.5, 15.0],
      [-15.0, 27.0, -15.0],
      [15.0, 32.5, -15.0],
      [15.0, 38.0, 15.0],
      [-15.0, 43.5, 15.0],
      [-15.0, 49.0, -15.0],
      [15.0, 54.5, -15.0],
      [15.0, 60.0, 15.0],
      [-15.0, 65.5, 15.0],
      [-15.0, 71.0, -15.0],
      [15.0, 76.5, -15.0],
      [15.0, 82.0, 15.0],
      [-15.0, 87.5, 15.0],
      [-15.0, 93.0, -15.0],
      [15.0, 98.5, -15.0],
      [-10.0, 107.5, -10.0],
      [10.0, 107.5, -10.0],
      [-10.0, 107.5, 10.0],
      [10.0, 107.5, 10.0],
      [0.0, 110.0, 0.0],
    ],
    slotMachineSpot: [0, -100, 0],
    upgradeStationSpot: [0, -100, 0],
    portalSpot: [0, 102.0, 0],
    objectiveSpots: [
      { id: 'vt-cp-2', label: '熔炉栈道 22m', pos: [-20.5, 22.0, 2.5], kind: 'checkpoint' },
      { id: 'vt-cp-3', label: '高压风道 44m', pos: [-20.5, 44.0, 2.5], kind: 'checkpoint' },
      { id: 'vt-cp-4', label: '磁轨断廊 66m', pos: [-20.5, 66.0, 2.5], kind: 'checkpoint' },
      { id: 'vt-cp-5', label: '云巅跳台 88m', pos: [-20.5, 88.0, 2.5], kind: 'checkpoint' },
    ],
  },

  /**
   * V13 WORLD 6A: EXTRACTION DELVE — VAULT DEEP DIVE (5-Depth Risk/Reward Extraction + Stash + Secure Case)
   */
  'extraction-delve': {
    id: 'extraction-delve',
    mode: 'extraction-delve',
    name: '秘藏深潜 · 搜打撤金库',
    enName: 'VAULT EXTRACTION // DEEP DELVE',
    subtitle: '5 层风险博弈 · 清房抉择绿舱 15s 撤离入永久保险库 vs 红门深潜搏珍珠神枪与魔方 Boss',
    startWave: 1,
    bossKind: 'tesseract',
    deckY: 3.0,
    daisY: 0.75,
    bounds: { minX: -32, maxX: 32, minZ: -32, maxZ: 32 },
    hasGroundPlane: true,
    hasTerminals: true,
    playerSpawn: [0, 0, 21.5],
    bossSpawn: [0, 0.8, -16.0],
    boxes: [
      { id: 'ed-wall-n', minX: -33.2, maxX: 33.2, minY: 0, maxY: 7.2, minZ: -33.2, maxZ: -32, walkableTop: false, kind: 'wall' },
      { id: 'ed-wall-s', minX: -33.2, maxX: 33.2, minY: 0, maxY: 7.2, minZ: 32, maxZ: 33.2, walkableTop: false, kind: 'wall' },
      { id: 'ed-wall-w', minX: -33.2, maxX: -32, minY: 0, maxY: 7.2, minZ: -32, maxZ: 32, walkableTop: false, kind: 'wall' },
      { id: 'ed-wall-e', minX: 32, maxX: 33.2, minY: 0, maxY: 7.2, minZ: -32, maxZ: 32, walkableTop: false, kind: 'wall' },
      // Central Vault Treasure Dais
      { id: 'ed-dais', minX: -5.5, maxX: 5.5, minY: 0, maxY: 0.75, minZ: -5.5, maxZ: 5.5, walkableTop: true, kind: 'dais' },
      // North Vault Balcony & Side Mezzanines
      { id: 'ed-bal-n', minX: -14, maxX: 14, minY: 0, maxY: 3.0, minZ: -26, maxZ: -19, walkableTop: true, kind: 'platform' },
      { id: 'ed-plat-w', minX: -27, maxX: -18, minY: 0, maxY: 3.0, minZ: -12, maxZ: 12, walkableTop: true, kind: 'platform' },
      { id: 'ed-plat-e', minX: 18, maxX: 27, minY: 0, maxY: 3.0, minZ: -12, maxZ: 12, walkableTop: true, kind: 'platform' },
      // Vault Cover Pillars & Bunkers
      { id: 'ed-pil-nw', minX: -11.5, maxX: -8.8, minY: 0, maxY: 4.5, minZ: -11.5, maxZ: -8.8, walkableTop: false, kind: 'pillar' },
      { id: 'ed-pil-ne', minX: 8.8, maxX: 11.5, minY: 0, maxY: 4.5, minZ: -11.5, maxZ: -8.8, walkableTop: false, kind: 'pillar' },
      { id: 'ed-pil-sw', minX: -11.5, maxX: -8.8, minY: 0, maxY: 4.5, minZ: 8.8, maxZ: 11.5, walkableTop: false, kind: 'pillar' },
      { id: 'ed-pil-se', minX: 8.8, maxX: 11.5, minY: 0, maxY: 4.5, minZ: 8.8, maxZ: 11.5, walkableTop: false, kind: 'pillar' },
      { id: 'ed-bunk-s', minX: -3.2, maxX: 3.2, minY: 0, maxY: 1.28, minZ: 13.5, maxZ: 15.0, walkableTop: true, kind: 'bunker' },
      { id: 'ed-bunk-n', minX: -3.2, maxX: 3.2, minY: 0, maxY: 1.28, minZ: -15.0, maxZ: -13.5, walkableTop: true, kind: 'bunker' },
    ],
    ramps: [
      { id: 'ed-r-w', minX: -24, maxX: -20, minZ: 12, maxZ: 18.5, axis: 'z', yLow: 0, yHigh: 3.0, dir: -1 },
      { id: 'ed-r-e', minX: 20, maxX: 24, minZ: 12, maxZ: 18.5, axis: 'z', yLow: 0, yHigh: 3.0, dir: -1 },
      { id: 'ed-r-n', minX: -2.6, maxX: 2.6, minZ: -19, maxZ: -13, axis: 'z', yLow: 0, yHigh: 3.0, dir: -1 },
    ],
    rampEntries: [
      { side: 'w', x: -22, z: 19.2 },
      { side: 'e', x: 22, z: 19.2 },
      { side: 'n', x: 0, z: -12.2 },
    ],
    crateSpots: [
      [-22, 3.0, 0],
      [22, 3.0, 0],
      [0, 3.0, -22.5],
      [0, 0.75, 0],
    ],
    jumpPadSpots: [
      { id: 'ed-jp-nw', pos: [-14.5, 0, -14.5], boostX: 3.2, boostZ: 3.2 },
      { id: 'ed-jp-ne', pos: [14.5, 0, -14.5], boostX: -3.2, boostZ: 3.2 },
      { id: 'ed-jp-sw', pos: [-14.5, 0, 14.5], boostX: 3.2, boostZ: -3.2 },
      { id: 'ed-jp-se', pos: [14.5, 0, 14.5], boostX: -3.2, boostZ: -3.2 },
    ],
    crystalSpots: [],
    enemySpawnPads: [
      [0, 3.0, -22],
      [-12, 0, -22],
      [12, 0, -22],
      [-22, 3.0, -6],
      [22, 3.0, -6],
      [-16, 0, 4],
      [16, 0, 4],
      [0, 0.75, -2],
    ],
    grappleAnchors: [
      [-18, 6.8, -8],
      [18, 6.8, -8],
      [-18, 6.8, 8],
      [18, 6.8, 8],
      [0, 7.5, -16],
      [0, 7.5, 10],
    ],
    slotMachineSpot: [-8.0, 0, 24.5],
    upgradeStationSpot: [8.0, 0, 24.5],
    portalSpot: [0, 0.75, 0],
    objectiveSpots: [
      { id: 'delve-extract', label: '🟢 撤离空投舱（安全入库）', pos: [-14.0, 0.0, 0.0], kind: 'extract-pod' },
      { id: 'delve-deeper', label: '🔴 深潜裂隙门（下层双倍爆率）', pos: [14.0, 0.0, 0.0], kind: 'delve-gate' },
    ],
  },

  /**
   * V13 WORLD 6B: HORDE BONK 3D — 5-MINUTE SURVIVOR CHAOS (Open Skate-Slide Bowl + XP Gems + 4 Orbital Sub-Weapons)
   */
  'horde-bonk': {
    id: 'horde-bonk',
    mode: 'horde-bonk',
    name: '3D 割草潮汐 · 5 分钟核弹狂潮',
    enName: 'HORDE BONK 3D // OVERDRIVE SWARM',
    subtitle: '5 分钟无休潮水敌群 · 磁吸经验晶块秒升 3 选 1 + 4 大自动轨道副武器 · 第 5 分钟魔方收割',
    startWave: 1,
    bossKind: 'tesseract',
    deckY: 2.2,
    daisY: 0.55,
    bounds: { minX: -32, maxX: 32, minZ: -32, maxZ: 32 },
    hasGroundPlane: true,
    hasTerminals: false,
    playerSpawn: [0, 0.6, 0],
    bossSpawn: [0, 1.2, -18.0],
    boxes: [
      { id: 'hb-wall-n', minX: -33.2, maxX: 33.2, minY: 0, maxY: 6.2, minZ: -33.2, maxZ: -32, walkableTop: false, kind: 'wall' },
      { id: 'hb-wall-s', minX: -33.2, maxX: 33.2, minY: 0, maxY: 6.2, minZ: 32, maxZ: 33.2, walkableTop: false, kind: 'wall' },
      { id: 'hb-wall-w', minX: -33.2, maxX: -32, minY: 0, maxY: 6.2, minZ: -32, maxZ: 32, walkableTop: false, kind: 'wall' },
      { id: 'hb-wall-e', minX: 32, maxX: 33.2, minY: 0, maxY: 6.2, minZ: -32, maxZ: 32, walkableTop: false, kind: 'wall' },
      // Central low skate dais & 4 corner jump decks (wide open sightlines for high-speed horde kiting)
      { id: 'hb-dais', minX: -5.0, maxX: 5.0, minY: 0, maxY: 0.55, minZ: -5.0, maxZ: 5.0, walkableTop: true, kind: 'dais' },
      { id: 'hb-deck-nw', minX: -24, maxX: -16, minY: 0, maxY: 2.2, minZ: -24, maxZ: -16, walkableTop: true, kind: 'platform' },
      { id: 'hb-deck-ne', minX: 16, maxX: 24, minY: 0, maxY: 2.2, minZ: -24, maxZ: -16, walkableTop: true, kind: 'platform' },
      { id: 'hb-deck-sw', minX: -24, maxX: -16, minY: 0, maxY: 2.2, minZ: 16, maxZ: 24, walkableTop: true, kind: 'platform' },
      { id: 'hb-deck-se', minX: 16, maxX: 24, minY: 0, maxY: 2.2, minZ: 16, maxZ: 24, walkableTop: true, kind: 'platform' },
    ],
    ramps: [
      { id: 'hb-r-nw', minX: -16, maxX: -11, minZ: -22, maxZ: -18, axis: 'x', yLow: 0, yHigh: 2.2, dir: -1 },
      { id: 'hb-r-ne', minX: 11, maxX: 16, minZ: -22, maxZ: -18, axis: 'x', yLow: 0, yHigh: 2.2, dir: 1 },
      { id: 'hb-r-sw', minX: -16, maxX: -11, minZ: 18, maxZ: 22, axis: 'x', yLow: 0, yHigh: 2.2, dir: -1 },
      { id: 'hb-r-se', minX: 11, maxX: 16, minZ: 18, maxZ: 22, axis: 'x', yLow: 0, yHigh: 2.2, dir: 1 },
    ],
    rampEntries: [],
    crateSpots: [
      [-20, 2.2, -20],
      [20, 2.2, -20],
      [-20, 2.2, 20],
      [20, 2.2, 20],
    ],
    jumpPadSpots: [
      { id: 'hb-jp-n', pos: [0, 0, -22], boostX: 0, boostZ: 7.5 },
      { id: 'hb-jp-s', pos: [0, 0, 22], boostX: 0, boostZ: -7.5 },
      { id: 'hb-jp-w', pos: [-22, 0, 0], boostX: 7.5, boostZ: 0 },
      { id: 'hb-jp-e', pos: [22, 0, 0], boostX: -7.5, boostZ: 0 },
    ],
    crystalSpots: [],
    enemySpawnPads: [
      [0, 0, -28],
      [0, 0, 28],
      [-28, 0, 0],
      [28, 0, 0],
      [-26, 0, -12],
      [26, 0, -12],
      [-26, 0, 12],
      [26, 0, 12],
      [-12, 0, -26],
      [12, 0, -26],
      [-12, 0, 26],
      [12, 0, 26],
    ],
    grappleAnchors: [
      [-18, 7.2, -18],
      [18, 7.2, -18],
      [-18, 7.2, 18],
      [18, 7.2, 18],
      [0, 8.2, -14],
      [0, 8.2, 14],
      [-14, 8.2, 0],
      [14, 8.2, 0],
    ],
    slotMachineSpot: [0, -100, 0],
    upgradeStationSpot: [0, -100, 0],
    portalSpot: [0, 0.55, 0],
  },

  /**
   * V14 ORIGINAL FINALE STAGE 13: NEON VIADUCT — RIFT BREAKTHROUGH
   * 3-tier broken cyber-viaduct, pulsing bridge laser gates, 4 Rift Pylons & north apex Next-Stage Gate!
   */
  'neon-viaduct': {
    id: 'neon-viaduct',
    mode: 'campaign-finale',
    name: '终章 I · 霓虹断桥·裂隙突围',
    enName: 'NEON VIADUCT // RIFT BREAKTHROUGH',
    subtitle: '三层悬浮赛博断桥 · 脉冲激光闸 + 4 座裂隙晶塔护阵 · 破塔清场开启北端跃迁大门',
    startWave: 12,
    bossKind: 'boss',
    deckY: 6.0,
    daisY: 3.0,
    bounds: { minX: -28, maxX: 28, minZ: -64, maxZ: 44 },
    hasGroundPlane: false,
    voidFloorY: -12,
    gravityMult: 0.92,
    hasTerminals: false,
    playerSpawn: [0, 0.2, 34.0],
    bossSpawn: [0, 6.2, -44.0],
    boxes: [
      // Tier 1 South Staging Bridge (y = 0, z = 22..38)
      { id: 'nv-south-deck', minX: -12, maxX: 12, minY: -2.0, maxY: 0.0, minZ: 22, maxZ: 38, walkableTop: true, kind: 'platform' },
      { id: 'nv-s-bunk-l', minX: -6.5, maxX: -2.2, minY: 0.0, maxY: 1.25, minZ: 26.5, maxZ: 28.0, walkableTop: true, kind: 'bunker' },
      { id: 'nv-s-bunk-r', minX: 2.2, maxX: 6.5, minY: 0.0, maxY: 1.25, minZ: 26.5, maxZ: 28.0, walkableTop: true, kind: 'bunker' },
      // Tier 2 Central Viaduct Nexus (y = 3.0, z = -18..12) + Twin Flanking Catwalks
      { id: 'nv-mid-deck', minX: -12, maxX: 12, minY: 0.8, maxY: 3.0, minZ: -18, maxZ: 12, walkableTop: true, kind: 'platform' },
      { id: 'nv-catwalk-w', minX: -22, maxX: -14, minY: 1.2, maxY: 3.0, minZ: -14, maxZ: 8, walkableTop: true, kind: 'platform' },
      { id: 'nv-catwalk-e', minX: 14, maxX: 22, minY: 1.2, maxY: 3.0, minZ: -14, maxZ: 8, walkableTop: true, kind: 'platform' },
      { id: 'nv-bridge-w', minX: -14, maxX: -12, minY: 1.8, maxY: 3.0, minZ: -6, maxZ: 0, walkableTop: true, kind: 'dais' },
      { id: 'nv-bridge-e', minX: 12, maxX: 14, minY: 1.8, maxY: 3.0, minZ: -6, maxZ: 0, walkableTop: true, kind: 'dais' },
      { id: 'nv-mid-pil-l', minX: -7.5, maxX: -5.5, minY: 3.0, maxY: 6.8, minZ: -5.5, maxZ: -3.5, walkableTop: false, kind: 'pillar' },
      { id: 'nv-mid-pil-r', minX: 5.5, maxX: 7.5, minY: 3.0, maxY: 6.8, minZ: -5.5, maxZ: -3.5, walkableTop: false, kind: 'pillar' },
      { id: 'nv-mid-bunk', minX: -3.2, maxX: 3.2, minY: 3.0, maxY: 4.25, minZ: -1.5, maxZ: 0.2, walkableTop: true, kind: 'bunker' },
      // Tier 3 North Apex Citadel Span (y = 6.0, z = -58..-26)
      { id: 'nv-north-deck', minX: -15, maxX: 15, minY: 3.6, maxY: 6.0, minZ: -58, maxZ: -26, walkableTop: true, kind: 'platform' },
      { id: 'nv-n-pil-nw', minX: -10.5, maxX: -8.5, minY: 6.0, maxY: 10.2, minZ: -47, maxZ: -45, walkableTop: false, kind: 'pillar' },
      { id: 'nv-n-pil-ne', minX: 8.5, maxX: 10.5, minY: 6.0, maxY: 10.2, minZ: -47, maxZ: -45, walkableTop: false, kind: 'pillar' },
      { id: 'nv-n-bunk-l', minX: -7.5, maxX: -3.0, minY: 6.0, maxY: 7.3, minZ: -36.5, maxZ: -35.0, walkableTop: true, kind: 'bunker' },
      { id: 'nv-n-bunk-r', minX: 3.0, maxX: 7.5, minY: 6.0, maxY: 7.3, minZ: -36.5, maxZ: -35.0, walkableTop: true, kind: 'bunker' },
    ],
    ramps: [
      { id: 'nv-r-s2m', minX: -4.2, maxX: 4.2, minZ: 12, maxZ: 22, axis: 'z', yLow: 0.0, yHigh: 3.0, dir: -1 },
      { id: 'nv-r-m2n', minX: -4.2, maxX: 4.2, minZ: -26, maxZ: -18, axis: 'z', yLow: 3.0, yHigh: 6.0, dir: -1 },
    ],
    rampEntries: [
      { side: 's', x: 0, z: 22.8 },
      { side: 'n', x: 0, z: -17.2 },
    ],
    crateSpots: [
      [-9.0, 0.0, 31.0],
      [9.0, 0.0, 31.0],
      [-18.0, 3.0, 4.0],
      [18.0, 3.0, 4.0],
      [-11.5, 6.0, -32.0],
      [11.5, 6.0, -32.0],
    ],
    jumpPadSpots: [
      { id: 'nv-jp-sl', pos: [-9.0, 0.0, 23.5], boostX: -3.2, boostZ: -8.5 },
      { id: 'nv-jp-sr', pos: [9.0, 0.0, 23.5], boostX: 3.2, boostZ: -8.5 },
      { id: 'nv-jp-ml', pos: [-9.5, 3.0, -15.5], boostX: -1.5, boostZ: -9.0 },
      { id: 'nv-jp-mr', pos: [9.5, 3.0, -15.5], boostX: 1.5, boostZ: -9.0 },
      { id: 'nv-jp-cw', pos: [-18.0, 3.0, -11.5], boostX: 4.2, boostZ: -9.5 },
      { id: 'nv-jp-ce', pos: [18.0, 3.0, -11.5], boostX: -4.2, boostZ: -9.5 },
    ],
    crystalSpots: [
      [-10.0, 10.5, -42.0],
      [10.0, 10.5, -42.0],
    ],
    enemySpawnPads: [
      [-6.0, 3.0, 6.0],
      [6.0, 3.0, 6.0],
      [-18.0, 3.0, -2.0],
      [18.0, 3.0, -2.0],
      [0.0, 3.0, -10.0],
      [-8.0, 6.0, -34.0],
      [8.0, 6.0, -34.0],
      [-6.0, 6.0, -48.0],
      [6.0, 6.0, -48.0],
    ],
    grappleAnchors: [
      [-11.0, 7.8, 16.0],
      [11.0, 7.8, 16.0],
      [-18.0, 8.6, 0.0],
      [18.0, 8.6, 0.0],
      [-11.0, 10.6, -22.0],
      [11.0, 10.6, -22.0],
      [-10.0, 12.2, -42.0],
      [10.0, 12.2, -42.0],
    ],
    slotMachineSpot: [0, -100, 0],
    upgradeStationSpot: [0, -100, 0],
    portalSpot: [0, 6.0, -52.0],
    trainLaserSpots: [
      { id: 'nv-laser-1', z: 5.5, minX: -11.6, maxX: 11.6, yLow: 4.32, yHigh: 5.7, period: 3.1, phase: 0.0 },
      { id: 'nv-laser-2', z: -11.5, minX: -11.6, maxX: 11.6, yLow: 4.32, yHigh: 5.7, period: 2.9, phase: 1.45 },
      { id: 'nv-laser-3', z: -30.5, minX: -14.4, maxX: 14.4, yLow: 7.32, yHigh: 8.7, period: 2.7, phase: 0.7 },
    ],
  },

  /**
   * V14 ORIGINAL FINALE STAGE 14: ORBITAL REACTOR — STAR-CORE ASSAULT
   * 0.68x low-gravity orbital ring chamber, 4 outer reactor cores, mid-stage upgrade draft & Reactor Archon Boss!
   */
  'orbital-reactor': {
    id: 'orbital-reactor',
    mode: 'campaign-finale',
    name: '终章 II · 轨道星核·反应堆强攻',
    enName: 'ORBITAL REACTOR // STAR-CORE ASSAULT',
    subtitle: '0.68x 低重环轨反应堆室 · 击破 4 座外环星核触发超载 → 击坠星核执政官开启中央大门',
    startWave: 14,
    bossKind: 'archon',
    deckY: 8.0,
    daisY: 4.0,
    bounds: { minX: -52, maxX: 52, minZ: -52, maxZ: 52 },
    hasGroundPlane: false,
    voidFloorY: -14,
    gravityMult: 0.68,
    hasTerminals: false,
    playerSpawn: [0, 4.2, 8.5],
    bossSpawn: [0, 9.5, -18.0],
    boxes: [
      // Central Star-Core Hub (y = 4.0, ±12)
      { id: 'or-core-hub', minX: -12, maxX: 12, minY: 1.5, maxY: 4.0, minZ: -12, maxZ: 12, walkableTop: true, kind: 'platform' },
      { id: 'or-hub-b1', minX: -8.5, maxX: -5.5, minY: 4.0, maxY: 5.3, minZ: -7.5, maxZ: -6.0, walkableTop: true, kind: 'bunker' },
      { id: 'or-hub-b2', minX: 5.5, maxX: 8.5, minY: 4.0, maxY: 5.3, minZ: -7.5, maxZ: -6.0, walkableTop: true, kind: 'bunker' },
      { id: 'or-hub-b3', minX: -8.5, maxX: -5.5, minY: 4.0, maxY: 5.3, minZ: 6.0, maxZ: 7.5, walkableTop: true, kind: 'bunker' },
      { id: 'or-hub-b4', minX: 5.5, maxX: 8.5, minY: 4.0, maxY: 5.3, minZ: 6.0, maxZ: 7.5, walkableTop: true, kind: 'bunker' },
      // 4 Suspended Outer Orbital Reactor Decks (N, S, W, E)
      { id: 'or-deck-n', minX: -11, maxX: 11, minY: 4.8, maxY: 7.0, minZ: -42, maxZ: -24, walkableTop: true, kind: 'platform' },
      { id: 'or-deck-s', minX: -11, maxX: 11, minY: 4.3, maxY: 6.5, minZ: 24, maxZ: 42, walkableTop: true, kind: 'platform' },
      { id: 'or-deck-w', minX: -42, maxX: -24, minY: 5.8, maxY: 8.0, minZ: -11, maxZ: 11, walkableTop: true, kind: 'platform' },
      { id: 'or-deck-e', minX: 24, maxX: 42, minY: 5.8, maxY: 8.0, minZ: -11, maxZ: 11, walkableTop: true, kind: 'platform' },
      // 4 Diagonal Orbital Stepping Nodes (seamlessly chain air mobility around the ring)
      { id: 'or-step-nw', minX: -23, maxX: -15, minY: 4.0, maxY: 5.6, minZ: -23, maxZ: -15, walkableTop: true, kind: 'platform' },
      { id: 'or-step-ne', minX: 15, maxX: 23, minY: 4.0, maxY: 5.6, minZ: -23, maxZ: -15, walkableTop: true, kind: 'platform' },
      { id: 'or-step-sw', minX: -23, maxX: -15, minY: 4.0, maxY: 5.6, minZ: 15, maxZ: 23, walkableTop: true, kind: 'platform' },
      { id: 'or-step-se', minX: 15, maxX: 23, minY: 4.0, maxY: 5.6, minZ: 15, maxZ: 23, walkableTop: true, kind: 'platform' },
      // Outer deck cover pillars
      { id: 'or-pil-n', minX: -7.5, maxX: -5.5, minY: 7.0, maxY: 10.6, minZ: -29, maxZ: -27, walkableTop: false, kind: 'pillar' },
      { id: 'or-pil-s', minX: 5.5, maxX: 7.5, minY: 6.5, maxY: 10.1, minZ: 27, maxZ: 29, walkableTop: false, kind: 'pillar' },
      { id: 'or-pil-w', minX: -29, maxX: -27, minY: 8.0, maxY: 11.6, minZ: -7.5, maxZ: -5.5, walkableTop: false, kind: 'pillar' },
      { id: 'or-pil-e', minX: 27, maxX: 29, minY: 8.0, maxY: 11.6, minZ: 5.5, maxZ: 7.5, walkableTop: false, kind: 'pillar' },
    ],
    ramps: [],
    rampEntries: [],
    crateSpots: [
      [0, 7.0, -26.5],
      [0, 6.5, 26.5],
      [-26.5, 8.0, 0],
      [26.5, 8.0, 0],
    ],
    jumpPadSpots: [
      { id: 'or-jp-hn', pos: [0, 4.0, -10.0], boostX: 0, boostZ: -11.0 },
      { id: 'or-jp-hs', pos: [0, 4.0, 10.0], boostX: 0, boostZ: 11.0 },
      { id: 'or-jp-hw', pos: [-10.0, 4.0, 0], boostX: -11.5, boostZ: 0 },
      { id: 'or-jp-he', pos: [10.0, 4.0, 0], boostX: 11.5, boostZ: 0 },
      { id: 'or-jp-rn', pos: [0, 7.0, -25.5], boostX: 0, boostZ: 10.5 },
      { id: 'or-jp-rs', pos: [0, 6.5, 25.5], boostX: 0, boostZ: -10.5 },
      { id: 'or-jp-rw', pos: [-25.5, 8.0, 0], boostX: 10.5, boostZ: 0 },
      { id: 'or-jp-re', pos: [25.5, 8.0, 0], boostX: -10.5, boostZ: 0 },
    ],
    crystalSpots: [
      [-19.0, 11.2, -19.0],
      [19.0, 11.2, -19.0],
    ],
    enemySpawnPads: [
      [0, 7.0, -31.0],
      [0, 6.5, 31.0],
      [-31.0, 8.0, 0],
      [31.0, 8.0, 0],
      [-19.0, 5.6, -19.0],
      [19.0, 5.6, -19.0],
      [-19.0, 5.6, 19.0],
      [19.0, 5.6, 19.0],
    ],
    grappleAnchors: [
      [0, 12.8, -19.0],
      [0, 12.8, 19.0],
      [-19.0, 13.5, 0],
      [19.0, 13.5, 0],
      [-26.0, 14.2, -26.0],
      [26.0, 14.2, -26.0],
      [-26.0, 14.2, 26.0],
      [26.0, 14.2, 26.0],
      [0, 15.5, 0],
    ],
    slotMachineSpot: [0, -100, 0],
    upgradeStationSpot: [0, -100, 0],
    portalSpot: [0, 4.0, 0],
    objectiveSpots: [
      { id: 'orb-core-n', label: '北环星核堆', pos: [0.0, 7.0, -35.0], kind: 'sky-core' },
      { id: 'orb-core-s', label: '南环星核堆', pos: [0.0, 6.5, 35.0], kind: 'sky-core' },
      { id: 'orb-core-w', label: '西环星核堆', pos: [-35.0, 8.0, 0.0], kind: 'sky-core' },
      { id: 'orb-core-e', label: '东环星核堆', pos: [35.0, 8.0, 0.0], kind: 'sky-core' },
    ],
  },

  /**
   * V14 ORIGINAL FINALE STAGE 15: VAULT THRONE — ZERO REAPER SHOWDOWN
   * Grand obsidian-gold sanctuary with Moxxi Slot & Marcus Forge courtyard, brand-new Zero Reaper Boss & Final Golden Victory Gate!
   */
  'vault-throne': {
    id: 'vault-throne',
    mode: 'campaign-finale',
    name: '终章 III · 秘藏终极王座',
    enName: 'VAULT THRONE // ZERO REAPER',
    subtitle: '黑曜石黄金圣殿 · 决战全新原创 Boss「裂隙死神·零号收割者」· 斩杀后跨入终极凯旋金门',
    startWave: 15,
    bossKind: 'reaper',
    deckY: 4.0,
    daisY: 1.6,
    bounds: { minX: -32, maxX: 32, minZ: -32, maxZ: 32 },
    hasGroundPlane: true,
    hasTerminals: true,
    gravityMult: 0.96,
    playerSpawn: [0, 0.2, 24.5],
    bossSpawn: [0, 1.8, -14.0],
    boxes: [
      // Perimeter obsidian walls
      { id: 'vt15-wall-n', minX: -33.2, maxX: 33.2, minY: 0, maxY: 8.0, minZ: -33.2, maxZ: -32, walkableTop: false, kind: 'wall' },
      { id: 'vt15-wall-s', minX: -33.2, maxX: 33.2, minY: 0, maxY: 8.0, minZ: 32, maxZ: 33.2, walkableTop: false, kind: 'wall' },
      { id: 'vt15-wall-w', minX: -33.2, maxX: -32, minY: 0, maxY: 8.0, minZ: -32, maxZ: 32, walkableTop: false, kind: 'wall' },
      { id: 'vt15-wall-e', minX: 32, maxX: 33.2, minY: 0, maxY: 8.0, minZ: -32, maxZ: 32, walkableTop: false, kind: 'wall' },
      // Grand Central Throne Dais (y = 1.6, ±7.5)
      { id: 'vt15-throne-dais', minX: -7.5, maxX: 7.5, minY: 0, maxY: 1.6, minZ: -7.5, maxZ: 7.5, walkableTop: true, kind: 'dais' },
      // 4 Monumental Royal Pillars (cover from crescent waves & singularity pull)
      { id: 'vt15-pil-nw', minX: -15.5, maxX: -12.5, minY: 0, maxY: 7.5, minZ: -15.5, maxZ: -12.5, walkableTop: false, kind: 'pillar' },
      { id: 'vt15-pil-ne', minX: 12.5, maxX: 15.5, minY: 0, maxY: 7.5, minZ: -15.5, maxZ: -12.5, walkableTop: false, kind: 'pillar' },
      { id: 'vt15-pil-sw', minX: -15.5, maxX: -12.5, minY: 0, maxY: 7.5, minZ: 12.5, maxZ: 15.5, walkableTop: false, kind: 'pillar' },
      { id: 'vt15-pil-se', minX: 12.5, maxX: 15.5, minY: 0, maxY: 7.5, minZ: 12.5, maxZ: 15.5, walkableTop: false, kind: 'pillar' },
      // Upper Royal Galleries (W, E, N at y = 4.0)
      { id: 'vt15-gal-w', minX: -29, maxX: -21, minY: 0, maxY: 4.0, minZ: -16, maxZ: 16, walkableTop: true, kind: 'platform' },
      { id: 'vt15-gal-e', minX: 21, maxX: 29, minY: 0, maxY: 4.0, minZ: -16, maxZ: 16, walkableTop: true, kind: 'platform' },
      { id: 'vt15-gal-n', minX: -16, maxX: 16, minY: 0, maxY: 4.0, minZ: -29, maxZ: -21, walkableTop: true, kind: 'platform' },
      // Tactical Bunkers
      { id: 'vt15-bunk-s', minX: -3.5, maxX: 3.5, minY: 0, maxY: 1.3, minZ: 15.5, maxZ: 17.0, walkableTop: true, kind: 'bunker' },
      { id: 'vt15-bunk-n', minX: -3.5, maxX: 3.5, minY: 0, maxY: 1.3, minZ: -17.0, maxZ: -15.5, walkableTop: true, kind: 'bunker' },
    ],
    ramps: [
      // 4 broad Throne Dais ramps
      { id: 'vt15-r-dn', minX: -3.0, maxX: 3.0, minZ: -11.5, maxZ: -7.5, axis: 'z', yLow: 0, yHigh: 1.6, dir: 1 },
      { id: 'vt15-r-ds', minX: -3.0, maxX: 3.0, minZ: 7.5, maxZ: 11.5, axis: 'z', yLow: 0, yHigh: 1.6, dir: -1 },
      { id: 'vt15-r-dw', minX: -11.5, maxX: -7.5, minZ: -3.0, maxZ: 3.0, axis: 'x', yLow: 0, yHigh: 1.6, dir: 1 },
      { id: 'vt15-r-de', minX: 7.5, maxX: 11.5, minZ: -3.0, maxZ: 3.0, axis: 'x', yLow: 0, yHigh: 1.6, dir: -1 },
      // Gallery ascent ramps
      { id: 'vt15-r-gw', minX: -27, maxX: -23, minZ: 16, maxZ: 24, axis: 'z', yLow: 0, yHigh: 4.0, dir: -1 },
      { id: 'vt15-r-ge', minX: 23, maxX: 27, minZ: 16, maxZ: 24, axis: 'z', yLow: 0, yHigh: 4.0, dir: -1 },
    ],
    rampEntries: [
      { side: 'w', x: -25, z: 24.8 },
      { side: 'e', x: 25, z: 24.8 },
    ],
    crateSpots: [
      [-25, 4.0, 0],
      [25, 4.0, 0],
      [0, 4.0, -25],
      [-18, 0, 22],
      [18, 0, 22],
    ],
    jumpPadSpots: [
      { id: 'vt15-jp-nw', pos: [-17.5, 0, -17.5], boostX: 3.2, boostZ: 3.2 },
      { id: 'vt15-jp-ne', pos: [17.5, 0, -17.5], boostX: -3.2, boostZ: 3.2 },
      { id: 'vt15-jp-sw', pos: [-17.5, 0, 17.5], boostX: 3.2, boostZ: -3.2 },
      { id: 'vt15-jp-se', pos: [17.5, 0, 17.5], boostX: -3.2, boostZ: -3.2 },
    ],
    crystalSpots: [],
    enemySpawnPads: [
      [-12, 0, -18],
      [12, 0, -18],
      [-24, 4.0, -6],
      [24, 4.0, -6],
      [-18, 0, 4],
      [18, 0, 4],
      [0, 4.0, -24],
    ],
    grappleAnchors: [
      [-19, 8.2, -10],
      [19, 8.2, -10],
      [-19, 8.2, 10],
      [19, 8.2, 10],
      [-12, 9.2, -20],
      [12, 9.2, -20],
      [0, 10.5, 0],
    ],
    slotMachineSpot: [-9.5, 0, 25.5],
    upgradeStationSpot: [9.5, 0, 25.5],
    portalSpot: [0, 1.6, 0],
  },
};

export function getArenaBounds(arena?: ArenaConfig): ArenaBounds {
  const cfg = arena ?? getActiveArena();
  return cfg.bounds ?? { minX: -ARENA_HALF, maxX: ARENA_HALF, minZ: -ARENA_HALF, maxZ: ARENA_HALF };
}

let activeArenaId: ArenaId = 'plaza';

export function getArenaConfig(id: ArenaId): ArenaConfig {
  return ARENA_CONFIGS[id];
}

export function setActiveArena(id: ArenaId): ArenaConfig {
  activeArenaId = id;
  return ARENA_CONFIGS[activeArenaId];
}

export function getActiveArena(): ArenaConfig {
  return ARENA_CONFIGS[activeArenaId];
}
