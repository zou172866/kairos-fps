import type { KnifeCombatProfile, KnifeSkinId, KnifeSkinMeta } from '../game/types';
import type { Vec3 } from './math3d';
import { MeshBuilder, type BuiltMesh } from './meshBuilder';

function makeBaselineCombat(element: KnifeCombatProfile['element'], combatTag: string): KnifeCombatProfile {
  return {
    lightDmgMults: [1.0, 1.0, 1.08],
    heavyDmgMult: 1.0,
    headshotMult: 2.25,
    lightCooldowns: [0.38, 0.38, 0.42],
    lightDurations: [0.28, 0.28, 0.32],
    heavyCooldown: 0.72,
    heavyDuration: 0.42,
    lightReaches: [3.3, 3.3, 3.35],
    heavyReach: 3.85,
    element,
    combatTag,
  };
}

export const KNIFE_SKINS: readonly KnifeSkinMeta[] = [
  {
    id: 'butterfly',
    code: 'KN-01 // BALISONG',
    name: '秘藏蝶刃 · 蝴蝶刀',
    enName: 'VAULT BALISONG',
    rarity: 'legendary',
    accentHex: '#FCB100',
    glowRgb: [1.0, 0.72, 0.04],
    inspectStyle: '双轴疾速翻刃 + 掌心定格炫技',
    flavor: '“听见双柄咬合的脆响，说明这波已经收官了。”',
    combat: makeBaselineCombat('kinetic', '均衡物理 · 经典手感'),
  },
  {
    id: 'karambit',
    code: 'KN-02 // KARAMBIT',
    name: '极寒弯月 · 爪子刀',
    enName: 'CRYO KARAMBIT',
    rarity: 'pearl',
    accentHex: '#09C5C1',
    glowRgb: [0.04, 0.82, 0.85],
    inspectStyle: '尾环 720° 连续指转 + 弧光展刃',
    flavor: '“贴脸滑铲绕背一记重刺，比狙镜更干脆。”',
    combat: makeBaselineCombat('cryo', '冰霜减速 · 均衡挥砍'),
  },
  {
    id: 'katana',
    code: 'KN-03 // WAKIZASHI',
    name: '炽焰肋差 · 热能短刃',
    enName: 'SERAPH WAKIZASHI',
    rarity: 'seraph',
    accentHex: '#FF4D6D',
    glowRgb: [1.0, 0.32, 0.36],
    inspectStyle: '反握横刀缓移 + 炽焰刃纹流光审视',
    flavor: '“炽天使熔炉锻造，斩断护甲像切开黄油。”',
    combat: makeBaselineCombat('incendiary', '热能灼烧 · 均衡斩击'),
  },
  {
    id: 'phase',
    code: 'KN-04 // PRISM',
    name: '秩序棱晶 · 相位秘藏刃',
    enName: 'ORDER PHASE BLADE',
    rarity: 'epic',
    accentHex: '#00D2FF',
    glowRgb: [0.0, 0.84, 1.0],
    inspectStyle: '脱手悬浮自转抛接 + 相位脉冲',
    flavor: '“零重力能量核驱动，刀锋永远悬停在秩序之上。”',
    combat: makeBaselineCombat('shock', '电弧破盾 · 均衡挥砍'),
  },
  {
    id: 'kunai',
    code: 'KN-05 // KUNAI',
    name: '幽影苦无 · 霓虹飞刃',
    enName: 'UMBRA KUNAI',
    rarity: 'legendary',
    accentHex: '#C084FC',
    glowRgb: [0.75, 0.52, 0.99],
    inspectStyle: '540° 尾环疾甩 + 悬浮抛转炫技',
    flavor: '“影随指尖旋转，落刃前胜负已分。”',
    combat: makeBaselineCombat('corrosive', '腐蚀穿甲 · 均衡挥砍'),
  },
  {
    id: 'scythe',
    code: 'KN-06 // SCYTHE',
    name: '猩红月镰 · 秘藏战镰',
    enName: 'CRIMSON SCYTHE',
    rarity: 'pearl',
    accentHex: '#FF2A5F',
    glowRgb: [1.0, 0.16, 0.37],
    inspectStyle: '弧月勾旋 + 猩红锋芒回环审视',
    flavor: '“秘藏收割者最锋利的一弯血月。”',
    combat: makeBaselineCombat('incendiary', '猩红收割 · 均衡斩击'),
  },
];

export const KNIFE_SKIN_MAP: Record<KnifeSkinId, KnifeSkinMeta> = {
  butterfly: KNIFE_SKINS[0],
  karambit: KNIFE_SKINS[1],
  katana: KNIFE_SKINS[2],
  phase: KNIFE_SKINS[3],
  kunai: KNIFE_SKINS[4],
  scythe: KNIFE_SKINS[5],
};

/**
 * 枪 → 刀「快拔」时序（纯表现，不改任何战斗数值）。
 * duration：整段拔刀动画秒数；lockSec：刀身到位并「咬合」的时刻（音画同帧强调点）。
 * V13.4 全 6 刀统一低抛 MEC 质心旋转，lockSec 落掌咬合后只剩阻尼回弹，回到 idle 时 C1 连续。
 */
export const KNIFE_SNAP_DRAW: Record<KnifeSkinId, { readonly duration: number; readonly lockSec: number; readonly spins: number }> = {
  // 全程 4 整圈（必须是整数，p=1 角度等价归零）：0.13s 内旋转切出（~0.42 圈），入画后宽刀面正对镜头利落续转 ~3.55 圈（≥3 圈）再咬合
  // 宽刀面正对 + 零残影 + 100% 原生清晰度下，300Hz 每圈仍有 90~129 帧（≤4°/帧），爽快不拖沓；仍支持 0ms 随时出刀打断
  butterfly: { duration: 1.8, lockSec: 1.58, spins: 4 },
  karambit: { duration: 1.76, lockSec: 1.54, spins: 4 },
  katana: { duration: 1.88, lockSec: 1.66, spins: 4 },
  phase: { duration: 1.84, lockSec: 1.62, spins: 4 },
  kunai: { duration: 1.72, lockSec: 1.5, spins: 4 },
  scythe: { duration: 1.96, lockSec: 1.72, spins: 4 },
};

const OBSIDIAN: Vec3 = [0.1, 0.12, 0.17];
const DARK_STEEL: Vec3 = [0.19, 0.23, 0.31];
const GUNMETAL: Vec3 = [0.32, 0.37, 0.46];
const TITANIUM: Vec3 = [0.7, 0.77, 0.86];
const CHROME_SILVER: Vec3 = [0.88, 0.92, 0.98];
const GOLD_TRIM: Vec3 = [1.0, 0.74, 0.08];
const GOLD_BRIGHT: Vec3 = [1.0, 0.86, 0.28];
const CRIMSON_WRAP: Vec3 = [0.64, 0.13, 0.2];
const EMBER_EDGE: Vec3 = [1.0, 0.32, 0.22];
const PEARL_CYAN: Vec3 = [0.05, 0.84, 0.86];
const ICE_WHITE: Vec3 = [0.76, 0.96, 1.0];
const ORDER_WHITE: Vec3 = [0.89, 0.93, 0.97];
const PHASE_CYAN: Vec3 = [0.0, 0.86, 1.0];
const PHASE_VIOLET: Vec3 = [0.68, 0.34, 0.96];
const UMBRA_PURPLE: Vec3 = [0.75, 0.52, 0.99];
const UMBRA_DEEP: Vec3 = [0.24, 0.13, 0.36];
const UMBRA_HOT: Vec3 = [0.92, 0.72, 1.0];
const SCYTHE_CRIMSON: Vec3 = [1.0, 0.16, 0.37];
const SCYTHE_HOT: Vec3 = [1.0, 0.48, 0.58];
const SCYTHE_DARK: Vec3 = [0.16, 0.09, 0.14];

/**
 * Watertight 4-facet diamond cross-section blade frustum oriented along arbitrary spine p0 -> p1.
 * Uses a right-handed orthonormal frame (R, T, U) with det = +1 so EVERY segment — whether
 * ascending, curving horizontally, or hooking downward — has strictly positive signed volume
 * and crisp outward normals that catch stepped comic-ink specular highlights across +/-X flats.
 */
function addBladeFrustum(
  mb: MeshBuilder,
  spec: {
    p0: Vec3;
    p1: Vec3;
    rx0: number;
    rzFront0: number;
    rzBack0: number;
    rx1: number;
    rzFront1: number;
    rzBack1: number;
  },
  color: Vec3,
  emissive = 0
): void {
  const dx = spec.p1[0] - spec.p0[0];
  const dy = spec.p1[1] - spec.p0[1];
  const dz = spec.p1[2] - spec.p0[2];
  const len = Math.hypot(dx, dy, dz);
  if (len < 1e-5) return;
  const tx = dx / len;
  const ty = dy / len;
  const tz = dz / len;

  // Choose reference lateral axis (+X for YZ-plane blades; +Z fallback if nearly parallel to X)
  let refX = 1;
  let refY = 0;
  let refZ = 0;
  if (Math.abs(tx) > 0.92) {
    refX = 0;
    refY = 0;
    refZ = 1;
  }
  // U = normalize(ref x T), R = T x U => exact right-handed basis (R x T = U, det = +1)
  let ux = refY * tz - refZ * ty;
  let uy = refZ * tx - refX * tz;
  let uz = refX * ty - refY * tx;
  const uLen = Math.hypot(ux, uy, uz) || 1;
  ux /= uLen;
  uy /= uLen;
  uz /= uLen;
  const rxAxis = ty * uz - tz * uy;
  const ryAxis = tz * ux - tx * uz;
  const rzAxis = tx * uy - ty * ux;

  const rx0 = Math.max(0.0025, spec.rx0);
  const rx1 = Math.max(0.0025, spec.rx1);
  const rf0 = Math.max(0.003, spec.rzFront0);
  const rb0 = Math.max(0.003, spec.rzBack0);
  const rf1 = Math.max(0.003, spec.rzFront1);
  const rb1 = Math.max(0.003, spec.rzBack1);

  const ring = (c: Vec3, rx: number, rf: number, rb: number): Vec3[] => [
    [c[0] - ux * rf, c[1] - uy * rf, c[2] - uz * rf],
    [c[0] - rxAxis * rx, c[1] - ryAxis * rx, c[2] - rzAxis * rx],
    [c[0] + ux * rb, c[1] + uy * rb, c[2] + uz * rb],
    [c[0] + rxAxis * rx, c[1] + ryAxis * rx, c[2] + rzAxis * rx],
  ];

  const bot = ring(spec.p0, rx0, rf0, rb0);
  const top = ring(spec.p1, rx1, rf1, rb1);

  for (let i = 0; i < 4; i++) {
    const next = (i + 1) % 4;
    mb.addQuad(bot[i], bot[next], top[next], top[i], color, emissive);
  }
  mb.addQuad(top[0], top[1], top[2], top[3], color, emissive);
  mb.addQuad(bot[0], bot[3], bot[2], bot[1], color, emissive);
}

/**
 * Builds one of 6 high-craft cel-shaded comic-ink 3D melee knife skins.
 * Local space: hand grip pivot centered near [0, 0, 0], blade extends along +Y and forward -Z,
 * broad beveled blade flats face +/-X so FPS right-hand view shows an unmistakable silhouette & glint.
 * Every primitive is closed with outward normals (strictly positive signed volume).
 */
export function buildKnifeMesh(skin: KnifeSkinId): BuiltMesh {
  const mb = new MeshBuilder();

  if (skin === 'butterfly') {
    // 1. Dual split balisong channel handles (obsidian + milled titanium spine + brushed gold inlays)
    mb.addBox(0.068, 0.57, 0.066, OBSIDIAN, { pos: [0, -0.34, 0.048], rot: [0.055, 0, 0] });
    mb.addBox(0.068, 0.57, 0.066, OBSIDIAN, { pos: [0, -0.34, -0.048], rot: [-0.055, 0, 0] });
    mb.addBox(0.076, 0.46, 0.022, GOLD_TRIM, { pos: [0, -0.34, 0.084], rot: [0.055, 0, 0] });
    mb.addBox(0.076, 0.46, 0.022, GOLD_TRIM, { pos: [0, -0.34, -0.084], rot: [-0.055, 0, 0] });
    // Skeletonized handle weight-cut accent plates & glowing gold inlays
    for (let i = 0; i < 3; i++) {
      const hy = -0.18 - i * 0.15;
      mb.addBox(0.078, 0.068, 0.024, DARK_STEEL, { pos: [0, hy, 0.046], rot: [0.055, 0, 0] });
      mb.addBox(0.078, 0.068, 0.024, DARK_STEEL, { pos: [0, hy, -0.046], rot: [-0.055, 0, 0] });
    }
    mb.addBox(0.084, 0.11, 0.028, GOLD_TRIM, { pos: [0, -0.22, 0.052], rot: [0.055, 0, 0], emissive: 0.96 });
    mb.addBox(0.084, 0.11, 0.028, GOLD_TRIM, { pos: [0, -0.45, -0.052], rot: [-0.055, 0, 0], emissive: 0.96 });
    // Sculpted T-latch pommel & glowing end cap
    mb.addBox(0.066, 0.075, 0.135, DARK_STEEL, { pos: [0, -0.64, 0] });
    mb.addBox(0.076, 0.036, 0.072, GOLD_TRIM, { pos: [0, -0.68, 0.015], emissive: 0.9 });

    // 2. Dual zen-pin tang bolster + concentric gold pivot washers
    mb.addBox(0.092, 0.115, 0.175, DARK_STEEL, { pos: [0, -0.015, 0] });
    mb.addBox(0.098, 0.032, 0.195, TITANIUM, { pos: [0, 0.032, 0] });
    mb.addCylinder(0.027, 0.027, 0.112, 10, 'x', GOLD_TRIM, { pos: [0, -0.018, 0.048] });
    mb.addCylinder(0.027, 0.027, 0.112, 10, 'x', GOLD_TRIM, { pos: [0, -0.018, -0.048] });
    mb.addCylinder(0.014, 0.014, 0.122, 8, 'x', GOLD_BRIGHT, { pos: [0, -0.018, 0.048], emissive: 0.9 });
    mb.addCylinder(0.014, 0.014, 0.122, 8, 'x', GOLD_BRIGHT, { pos: [0, -0.018, -0.048], emissive: 0.9 });

    // 3. Faceted Bowie/Tanto recurve balisong blade with raised titanium mid-ridge & glowing gold plasma edge
    addBladeFrustum(
      mb,
      { p0: [0, 0.04, -0.012], p1: [0, 0.64, -0.022], rx0: 0.028, rzFront0: 0.095, rzBack0: 0.072, rx1: 0.026, rzFront1: 0.112, rzBack1: 0.066 },
      DARK_STEEL
    );
    // Clipped sweeping Bowie spear-tip
    addBladeFrustum(
      mb,
      { p0: [0, 0.64, -0.022], p1: [0, 0.95, -0.088], rx0: 0.026, rzFront0: 0.112, rzBack0: 0.066, rx1: 0.005, rzFront1: 0.012, rzBack1: 0.008 },
      TITANIUM
    );
    // Brushed chrome mid-spine bevel ridge + spine jimping notches
    mb.addBox(0.046, 0.44, 0.04, CHROME_SILVER, { pos: [0, 0.34, 0.018] });
    for (let i = 0; i < 3; i++) {
      mb.addBox(0.042, 0.036, 0.024, GUNMETAL, { pos: [0, 0.15 + i * 0.085, 0.062] });
    }
    // Glowing recessed fuller core strip + continuous razor beveled gold cutting edge
    mb.addBox(0.056, 0.42, 0.022, GOLD_TRIM, { pos: [0, 0.35, -0.028], emissive: 1.0 });
    addBladeFrustum(
      mb,
      { p0: [0, 0.04, -0.102], p1: [0, 0.64, -0.13], rx0: 0.011, rzFront0: 0.016, rzBack0: 0.014, rx1: 0.011, rzFront1: 0.018, rzBack1: 0.014 },
      GOLD_BRIGHT,
      1.0
    );
    addBladeFrustum(
      mb,
      { p0: [0, 0.64, -0.13], p1: [0, 0.955, -0.095], rx0: 0.011, rzFront0: 0.018, rzBack0: 0.014, rx1: 0.004, rzFront1: 0.008, rzBack1: 0.006 },
      GOLD_BRIGHT,
      1.0
    );
  } else if (skin === 'karambit') {
    // 1. Sculpted Cryo-Cyan retention finger ring at pommel + dorsal thumb spur
    mb.addHoop(0.118, 0.025, 16, 'yz', PEARL_CYAN, { pos: [0, -0.45, 0.022], emissive: 0.95 });
    mb.addHoop(0.098, 0.02, 14, 'yz', OBSIDIAN, { pos: [0, -0.45, 0.022] });
    mb.addBox(0.05, 0.055, 0.075, TITANIUM, { pos: [0, -0.565, 0.075], rot: [0.42, 0, 0] });

    // 2. Scalloped 3-segment curved ergonomic grip + cryo ribs & titanium pivot bolts
    mb.addBox(0.082, 0.19, 0.122, OBSIDIAN, { pos: [0, -0.27, 0.032], rot: [-0.18, 0, 0] });
    mb.addBox(0.088, 0.18, 0.132, DARK_STEEL, { pos: [0, -0.11, 0.012], rot: [0.02, 0, 0] });
    mb.addBox(0.086, 0.15, 0.136, TITANIUM, { pos: [0, 0.02, -0.012], rot: [0.22, 0, 0] });
    // Glowing cryo finger-groove ribs
    mb.addBox(0.094, 0.042, 0.138, PEARL_CYAN, { pos: [0, -0.2, 0.026], rot: [-0.1, 0, 0], emissive: 0.92 });
    mb.addBox(0.096, 0.044, 0.144, PEARL_CYAN, { pos: [0, -0.05, 0.004], rot: [0.1, 0, 0], emissive: 0.96 });
    mb.addCylinder(0.026, 0.026, 0.106, 10, 'x', CHROME_SILVER, { pos: [0, -0.015, 0.005] });
    mb.addCylinder(0.014, 0.014, 0.114, 8, 'x', ICE_WHITE, { pos: [0, -0.015, 0.005], emissive: 0.92 });

    // 3. 4-Segment Razor Faceted Hawk-Bill Talon Blade curving boldly forward (-Z)
    addBladeFrustum(
      mb,
      { p0: [0, 0.06, -0.03], p1: [0, 0.25, -0.105], rx0: 0.028, rzFront0: 0.085, rzBack0: 0.072, rx1: 0.025, rzFront1: 0.082, rzBack1: 0.068 },
      TITANIUM
    );
    addBladeFrustum(
      mb,
      { p0: [0, 0.25, -0.105], p1: [0, 0.41, -0.24], rx0: 0.025, rzFront0: 0.082, rzBack0: 0.068, rx1: 0.022, rzFront1: 0.072, rzBack1: 0.06 },
      DARK_STEEL
    );
    addBladeFrustum(
      mb,
      { p0: [0, 0.41, -0.24], p1: [0, 0.50, -0.41], rx0: 0.022, rzFront0: 0.072, rzBack0: 0.06, rx1: 0.016, rzFront1: 0.054, rzBack1: 0.044 },
      CHROME_SILVER
    );
    addBladeFrustum(
      mb,
      { p0: [0, 0.50, -0.41], p1: [0, 0.46, -0.57], rx0: 0.016, rzFront0: 0.054, rzBack0: 0.044, rx1: 0.004, rzFront1: 0.01, rzBack1: 0.01 },
      ICE_WHITE
    );

    // Continuous glowing cryo-plasma inner concave razor edge + spine frost inlay
    addBladeFrustum(
      mb,
      { p0: [0, 0.04, -0.108], p1: [0, 0.195, -0.178], rx0: 0.011, rzFront0: 0.016, rzBack0: 0.014, rx1: 0.011, rzFront1: 0.016, rzBack1: 0.014 },
      PEARL_CYAN,
      1.0
    );
    addBladeFrustum(
      mb,
      { p0: [0, 0.195, -0.178], p1: [0, 0.342, -0.296], rx0: 0.011, rzFront0: 0.016, rzBack0: 0.014, rx1: 0.01, rzFront1: 0.015, rzBack1: 0.012 },
      PEARL_CYAN,
      1.0
    );
    addBladeFrustum(
      mb,
      { p0: [0, 0.342, -0.296], p1: [0, 0.435, -0.436], rx0: 0.01, rzFront0: 0.015, rzBack0: 0.012, rx1: 0.009, rzFront1: 0.014, rzBack1: 0.01 },
      ICE_WHITE,
      1.0
    );
    addBladeFrustum(
      mb,
      { p0: [0, 0.435, -0.436], p1: [0, 0.455, -0.576], rx0: 0.009, rzFront0: 0.014, rzBack0: 0.01, rx1: 0.004, rzFront1: 0.007, rzBack1: 0.006 },
      PEARL_CYAN,
      1.0
    );
    addBladeFrustum(
      mb,
      { p0: [0, 0.25, -0.055], p1: [0, 0.44, -0.22], rx0: 0.016, rzFront0: 0.012, rzBack0: 0.012, rx1: 0.014, rzFront1: 0.01, rzBack1: 0.01 },
      PEARL_CYAN,
      0.92
    );
  } else if (skin === 'katana') {
    // 1. Diamond-wrapped tsuka handle with menuki studs & ornate kashira pommel
    mb.addBox(0.072, 0.58, 0.104, OBSIDIAN, { pos: [0, -0.33, 0] });
    for (let i = 0; i < 6; i++) {
      const wy = -0.11 - i * 0.086;
      mb.addBox(0.084, 0.056, 0.116, CRIMSON_WRAP, { pos: [0, wy, 0], rot: [0.24, 0, 0] });
      mb.addBox(0.084, 0.056, 0.116, CRIMSON_WRAP, { pos: [0, wy, 0], rot: [-0.24, 0, 0] });
    }
    // Gold menuki ornaments on both sides of tsuka
    mb.addBox(0.094, 0.085, 0.038, GOLD_TRIM, { pos: [0, -0.24, 0.008], emissive: 0.6 });
    mb.addBox(0.094, 0.085, 0.038, GOLD_TRIM, { pos: [0, -0.44, -0.008], emissive: 0.6 });
    // Kashira pommel cap with glowing ember gem
    mb.addBox(0.088, 0.068, 0.128, GOLD_TRIM, { pos: [0, -0.635, 0] });
    mb.addOctahedron(0.036, EMBER_EDGE, { pos: [0, -0.68, 0], emissive: 1.0 });

    // 2. Layered octagonal tsuba handguard + brushed gold habaki collar
    mb.addBox(0.185, 0.054, 0.285, DARK_STEEL, { pos: [0, -0.02, 0] });
    mb.addBox(0.135, 0.066, 0.22, OBSIDIAN, { pos: [0, -0.02, 0] });
    mb.addBox(0.2, 0.024, 0.25, GOLD_TRIM, { pos: [0, -0.02, 0], emissive: 0.8 });
    mb.addBox(0.074, 0.095, 0.132, GOLD_TRIM, { pos: [0, 0.052, 0] });
    mb.addBox(0.08, 0.022, 0.14, EMBER_EDGE, { pos: [0, 0.085, 0], emissive: 0.95 });

    // 3. Curved Shinogi-Zukuri faceted thermal wakizashi blade with gleaming Kissaki point
    addBladeFrustum(
      mb,
      { p0: [0, 0.095, -0.006], p1: [0, 0.50, -0.024], rx0: 0.024, rzFront0: 0.072, rzBack0: 0.054, rx1: 0.023, rzFront1: 0.068, rzBack1: 0.05 },
      DARK_STEEL
    );
    addBladeFrustum(
      mb,
      { p0: [0, 0.50, -0.024], p1: [0, 0.88, -0.058], rx0: 0.023, rzFront0: 0.068, rzBack0: 0.05, rx1: 0.02, rzFront1: 0.062, rzBack1: 0.044 },
      CHROME_SILVER
    );
    // Sharp swept Kissaki blade tip
    addBladeFrustum(
      mb,
      { p0: [0, 0.88, -0.058], p1: [0, 1.15, -0.118], rx0: 0.02, rzFront0: 0.062, rzBack0: 0.044, rx1: 0.004, rzFront1: 0.012, rzBack1: 0.008 },
      TITANIUM
    );

    // Blazing seraph thermal hamon cutting edge seamlessly tracing full curved wakizashi blade
    addBladeFrustum(
      mb,
      { p0: [0, 0.095, -0.076], p1: [0, 0.50, -0.094], rx0: 0.01, rzFront0: 0.016, rzBack0: 0.012, rx1: 0.01, rzFront1: 0.016, rzBack1: 0.012 },
      EMBER_EDGE,
      1.0
    );
    addBladeFrustum(
      mb,
      { p0: [0, 0.50, -0.094], p1: [0, 0.88, -0.122], rx0: 0.01, rzFront0: 0.016, rzBack0: 0.012, rx1: 0.009, rzFront1: 0.015, rzBack1: 0.011 },
      EMBER_EDGE,
      1.0
    );
    addBladeFrustum(
      mb,
      { p0: [0, 0.88, -0.122], p1: [0, 1.155, -0.126], rx0: 0.009, rzFront0: 0.015, rzBack0: 0.011, rx1: 0.004, rzFront1: 0.008, rzBack1: 0.006 },
      GOLD_BRIGHT,
      1.0
    );
    // Glowing spine thermal exhaust vents
    for (let i = 0; i < 5; i++) {
      const vy = 0.20 + i * 0.145;
      const vz = 0.042 - i * 0.012;
      mb.addBox(0.042, 0.048, 0.024, EMBER_EDGE, { pos: [0, vy, vz], rot: [0.07, 0, 0], emissive: 0.95 });
    }
  } else if (skin === 'phase') {
    // 1. Sleek Order ceramic-white & obsidian cyber hilt + suspended violet pommel crystal
    mb.addCylinder(0.048, 0.054, 0.48, 12, 'y', OBSIDIAN, { pos: [0, -0.32, 0] });
    mb.addBox(0.096, 0.30, 0.122, ORDER_WHITE, { pos: [0, -0.26, 0] });
    mb.addBox(0.068, 0.34, 0.134, TITANIUM, { pos: [0, -0.26, 0] });
    mb.addBox(0.106, 0.052, 0.138, PHASE_CYAN, { pos: [0, -0.26, 0], emissive: 1.0 });
    mb.addBox(0.106, 0.032, 0.136, PHASE_VIOLET, { pos: [0, -0.38, 0], emissive: 0.96 });
    mb.addHoop(0.072, 0.014, 12, 'xz', ORDER_WHITE, { pos: [0, -0.55, 0] });
    mb.addOctahedron(0.068, PHASE_VIOLET, { pos: [0, -0.60, 0], emissive: 1.0 });

    // 2. Sculpted open emitter crown + twin containment wings + tilted floating resonance hoops
    mb.addBox(0.145, 0.10, 0.20, ORDER_WHITE, { pos: [0, 0.0, 0] });
    mb.addBox(0.045, 0.15, 0.045, ORDER_WHITE, { pos: [0, 0.08, -0.105], rot: [0.22, 0, 0] });
    mb.addBox(0.045, 0.15, 0.045, ORDER_WHITE, { pos: [0, 0.08, 0.105], rot: [-0.22, 0, 0] });
    mb.addHoop(0.118, 0.017, 14, 'xz', PHASE_CYAN, { pos: [0, 0.13, 0], rot: [0.12, 0, 0.14], emissive: 1.0 });
    mb.addHoop(0.088, 0.015, 12, 'xz', PHASE_VIOLET, { pos: [0, 0.22, 0], rot: [-0.14, 0, -0.12], emissive: 0.98 });

    // 3. Levitating faceted crystalline twin-prong plasma prism blade
    mb.addOctahedron(0.064, PHASE_CYAN, { pos: [0, 0.22, 0], emissive: 1.0 });
    addBladeFrustum(
      mb,
      { p0: [0, 0.28, -0.048], p1: [0, 0.86, -0.036], rx0: 0.022, rzFront0: 0.068, rzBack0: 0.024, rx1: 0.018, rzFront1: 0.056, rzBack1: 0.018 },
      PHASE_CYAN,
      1.0
    );
    addBladeFrustum(
      mb,
      { p0: [0, 0.30, 0.042], p1: [0, 0.78, 0.03], rx0: 0.02, rzFront0: 0.024, rzBack0: 0.058, rx1: 0.014, rzFront1: 0.016, rzBack1: 0.04 },
      PHASE_VIOLET,
      0.98
    );
    // White ceramic central stabilizer core + soaring crystalline spear tip
    addBladeFrustum(
      mb,
      { p0: [0, 0.30, 0], p1: [0, 0.68, 0], rx0: 0.028, rzFront0: 0.032, rzBack0: 0.032, rx1: 0.016, rzFront1: 0.022, rzBack1: 0.022 },
      ORDER_WHITE
    );
    addBladeFrustum(
      mb,
      { p0: [0, 0.82, -0.018], p1: [0, 1.08, -0.032], rx0: 0.02, rzFront0: 0.056, rzBack0: 0.04, rx1: 0.004, rzFront1: 0.01, rzBack1: 0.008 },
      PHASE_CYAN,
      1.0
    );
    mb.addOctahedron(0.048, ICE_WHITE, { pos: [0, 1.06, -0.032], emissive: 1.0 });
  } else if (skin === 'kunai') {
    // KN-05 // UMBRA KUNAI: glowing circular tail finger-ring + wrapped tactical grip + faceted diamond spear-blade
    // 1. Glowing circular tail finger-ring (YZ plane centered on X axis for crisp 540deg finger-whip!)
    mb.addHoop(0.118, 0.024, 16, 'yz', UMBRA_PURPLE, { pos: [0, -0.50, 0], emissive: 1.0 });
    mb.addHoop(0.096, 0.018, 14, 'yz', OBSIDIAN, { pos: [0, -0.50, 0] });
    mb.addCylinder(0.038, 0.044, 0.08, 10, 'y', DARK_STEEL, { pos: [0, -0.37, 0] });

    // 2. Wrapped shinobi tactical cylindrical grip centered cleanly around [0, 0, 0]
    mb.addCylinder(0.042, 0.046, 0.38, 10, 'y', OBSIDIAN, { pos: [0, -0.17, 0] });
    for (let i = 0; i < 5; i++) {
      const wy = -0.31 + i * 0.072;
      mb.addBox(0.088, 0.046, 0.098, UMBRA_DEEP, { pos: [0, wy, 0], rot: [0.22, 0, 0] });
      mb.addBox(0.092, 0.018, 0.104, UMBRA_PURPLE, { pos: [0, wy, 0], rot: [-0.22, 0, 0], emissive: 0.88 });
    }

    // 3. Flared diamond bolster collar + twin guard shoulder wings
    mb.addBox(0.112, 0.072, 0.175, DARK_STEEL, { pos: [0, 0.05, 0] });
    mb.addBox(0.122, 0.028, 0.195, TITANIUM, { pos: [0, 0.082, 0] });
    mb.addBox(0.128, 0.024, 0.125, UMBRA_PURPLE, { pos: [0, 0.05, 0], emissive: 0.96 });

    // 4. Iconic Faceted 4-Plane Diamond Leaf-Spear Kunai Blade (widens to bold shoulders, then tapers razor-sharp!)
    // Lower expanding diamond shoulders (y = 0.09 -> 0.34)
    addBladeFrustum(
      mb,
      { p0: [0, 0.09, 0], p1: [0, 0.34, 0], rx0: 0.032, rzFront0: 0.058, rzBack0: 0.058, rx1: 0.048, rzFront1: 0.168, rzBack1: 0.148 },
      DARK_STEEL
    );
    // Upper long tapering diamond spearhead (y = 0.34 -> 0.96)
    addBladeFrustum(
      mb,
      { p0: [0, 0.34, 0], p1: [0, 0.96, 0], rx0: 0.048, rzFront0: 0.168, rzBack0: 0.148, rx1: 0.005, rzFront1: 0.012, rzBack1: 0.012 },
      TITANIUM
    );
    // Glowing neon-purple plasma core jewel + central longitudinal energy spine on both +/-X faces
    mb.addOctahedron(0.058, UMBRA_HOT, { pos: [0, 0.34, 0], emissive: 1.0 });
    mb.addBox(0.066, 0.44, 0.028, UMBRA_PURPLE, { pos: [0, 0.48, 0], emissive: 1.0 });
    mb.addBox(0.024, 0.28, 0.026, UMBRA_HOT, { pos: [0, 0.72, 0], emissive: 1.0 });
    // Glowing dual razor spear-edges (leading -Z & trailing +Z) tracing the diamond profile seamlessly
    addBladeFrustum(
      mb,
      { p0: [0, 0.09, -0.056], p1: [0, 0.34, -0.172], rx0: 0.01, rzFront0: 0.014, rzBack0: 0.01, rx1: 0.011, rzFront1: 0.016, rzBack1: 0.012 },
      UMBRA_PURPLE,
      1.0
    );
    addBladeFrustum(
      mb,
      { p0: [0, 0.34, -0.172], p1: [0, 0.965, -0.01], rx0: 0.011, rzFront0: 0.016, rzBack0: 0.012, rx1: 0.004, rzFront1: 0.008, rzBack1: 0.006 },
      UMBRA_HOT,
      1.0
    );
    addBladeFrustum(
      mb,
      { p0: [0, 0.09, 0.056], p1: [0, 0.34, 0.152], rx0: 0.01, rzFront0: 0.01, rzBack0: 0.014, rx1: 0.011, rzFront1: 0.012, rzBack1: 0.016 },
      UMBRA_PURPLE,
      1.0
    );
    addBladeFrustum(
      mb,
      { p0: [0, 0.34, 0.152], p1: [0, 0.965, 0.01], rx0: 0.011, rzFront0: 0.012, rzBack0: 0.016, rx1: 0.004, rzFront1: 0.006, rzBack1: 0.008 },
      UMBRA_PURPLE,
      1.0
    );
  } else {
    // KN-06 // CRIMSON SCYTHE: compact tactical crescent war-scythe with curved crimson-glow blade, spine vents & spiked pommel
    // 1. Spiked counterweight pommel (y = -0.68..-0.46)
    mb.addBox(0.086, 0.072, 0.108, DARK_STEEL, { pos: [0, -0.49, 0] });
    mb.addBox(0.094, 0.026, 0.116, SCYTHE_CRIMSON, { pos: [0, -0.47, 0], emissive: 0.96 });
    addBladeFrustum(
      mb,
      { p0: [0, -0.52, 0], p1: [0, -0.68, 0], rx0: 0.032, rzFront0: 0.044, rzBack0: 0.044, rx1: 0.005, rzFront1: 0.01, rzBack1: 0.01 },
      SCYTHE_CRIMSON,
      0.92
    );

    // 2. Wrapped tactical shaft centered at [0, 0, 0] rising cleanly to scythe head bolster
    mb.addBox(0.072, 0.88, 0.096, OBSIDIAN, { pos: [0, -0.03, 0.01] });
    for (let i = 0; i < 5; i++) {
      const wy = -0.26 + i * 0.088;
      mb.addBox(0.084, 0.052, 0.112, CRIMSON_WRAP, { pos: [0, wy, 0.01], rot: [0.22, 0, 0] });
    }
    // Upper shaft armor sheath + glowing crimson power conduit line
    mb.addBox(0.084, 0.28, 0.118, DARK_STEEL, { pos: [0, 0.25, 0.005] });
    mb.addBox(0.092, 0.26, 0.028, SCYTHE_CRIMSON, { pos: [0, 0.25, -0.035], emissive: 1.0 });

    // 3. Angled tactical bolster head + dorsal counter-spike + crimson core crystal
    mb.addBox(0.118, 0.16, 0.22, DARK_STEEL, { pos: [0, 0.45, -0.025], rot: [0.24, 0, 0] });
    mb.addBox(0.126, 0.042, 0.19, TITANIUM, { pos: [0, 0.51, -0.035], rot: [0.24, 0, 0] });
    mb.addCylinder(0.032, 0.032, 0.135, 10, 'x', CHROME_SILVER, { pos: [0, 0.45, -0.02] });
    mb.addOctahedron(0.052, SCYTHE_CRIMSON, { pos: [0, 0.45, -0.02], emissive: 1.0 });
    // Rear dorsal counter-hook spike (+Z)
    addBladeFrustum(
      mb,
      { p0: [0, 0.46, 0.08], p1: [0, 0.62, 0.22], rx0: 0.026, rzFront0: 0.045, rzBack0: 0.055, rx1: 0.006, rzFront1: 0.012, rzBack1: 0.012 },
      TITANIUM
    );

    // 4. Curved Dual-Edge Crescent War-Scythe Blade sweeping boldly forward (-Z) and hooking down!
    // Seg 1: Head neck rising slightly & arcing forward
    addBladeFrustum(
      mb,
      { p0: [0, 0.42, -0.10], p1: [0, 0.56, -0.26], rx0: 0.03, rzFront0: 0.095, rzBack0: 0.085, rx1: 0.026, rzFront1: 0.098, rzBack1: 0.082 },
      SCYTHE_DARK
    );
    // Seg 2: Upper crescent crown arching across (-Z = -0.26 -> -0.49)
    addBladeFrustum(
      mb,
      { p0: [0, 0.56, -0.26], p1: [0, 0.49, -0.49], rx0: 0.026, rzFront0: 0.098, rzBack0: 0.082, rx1: 0.022, rzFront1: 0.088, rzBack1: 0.072 },
      DARK_STEEL
    );
    // Seg 3: Hooked downward crescent sweep (-Z = -0.49 -> -0.67)
    addBladeFrustum(
      mb,
      { p0: [0, 0.49, -0.49], p1: [0, 0.29, -0.67], rx0: 0.022, rzFront0: 0.088, rzBack0: 0.072, rx1: 0.016, rzFront1: 0.064, rzBack1: 0.052 },
      TITANIUM
    );
    // Seg 4: Razor blood-moon hooked fang tip (-Z = -0.67 -> -0.74, y = 0.29 -> 0.05)
    addBladeFrustum(
      mb,
      { p0: [0, 0.29, -0.67], p1: [0, 0.05, -0.74], rx0: 0.016, rzFront0: 0.064, rzBack0: 0.052, rx1: 0.004, rzFront1: 0.012, rzBack1: 0.01 },
      CHROME_SILVER
    );

    // Blazing crimson concave inner cutting edge seamlessly following the full crescent arc
    addBladeFrustum(
      mb,
      { p0: [0, 0.345, -0.135], p1: [0, 0.468, -0.29], rx0: 0.011, rzFront0: 0.018, rzBack0: 0.014, rx1: 0.011, rzFront1: 0.018, rzBack1: 0.014 },
      SCYTHE_CRIMSON,
      1.0
    );
    addBladeFrustum(
      mb,
      { p0: [0, 0.468, -0.29], p1: [0, 0.405, -0.468], rx0: 0.011, rzFront0: 0.018, rzBack0: 0.014, rx1: 0.01, rzFront1: 0.017, rzBack1: 0.013 },
      SCYTHE_CRIMSON,
      1.0
    );
    addBladeFrustum(
      mb,
      { p0: [0, 0.405, -0.468], p1: [0, 0.248, -0.618], rx0: 0.01, rzFront0: 0.017, rzBack0: 0.013, rx1: 0.009, rzFront1: 0.015, rzBack1: 0.011 },
      SCYTHE_HOT,
      1.0
    );
    addBladeFrustum(
      mb,
      { p0: [0, 0.248, -0.618], p1: [0, 0.042, -0.742], rx0: 0.009, rzFront0: 0.015, rzBack0: 0.011, rx1: 0.004, rzFront1: 0.008, rzBack1: 0.006 },
      SCYTHE_CRIMSON,
      1.0
    );
    // Glowing dorsal spine vents along outer crescent back edge
    mb.addBox(0.038, 0.045, 0.065, SCYTHE_CRIMSON, { pos: [0, 0.59, -0.22], rot: [-0.35, 0, 0], emissive: 0.96 });
    mb.addBox(0.036, 0.042, 0.065, SCYTHE_CRIMSON, { pos: [0, 0.585, -0.38], rot: [0.22, 0, 0], emissive: 0.96 });
    mb.addBox(0.032, 0.04, 0.06, SCYTHE_HOT, { pos: [0, 0.48, -0.56], rot: [0.68, 0, 0], emissive: 0.96 });
  }

  return mb.build();
}
