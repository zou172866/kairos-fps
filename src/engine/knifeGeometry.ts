import type { KnifeSkinId, KnifeSkinMeta } from '../game/types';
import type { Vec3 } from './math3d';
import { MeshBuilder, type BuiltMesh } from './meshBuilder';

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
  },
];

export const KNIFE_SKIN_MAP: Record<KnifeSkinId, KnifeSkinMeta> = {
  butterfly: KNIFE_SKINS[0],
  karambit: KNIFE_SKINS[1],
  katana: KNIFE_SKINS[2],
  phase: KNIFE_SKINS[3],
};

const OBSIDIAN: Vec3 = [0.11, 0.13, 0.18];
const DARK_STEEL: Vec3 = [0.18, 0.22, 0.29];
const TITANIUM: Vec3 = [0.68, 0.75, 0.84];
const CHROME_SILVER: Vec3 = [0.85, 0.9, 0.96];
const GOLD_TRIM: Vec3 = [1.0, 0.74, 0.08];
const CRIMSON_WRAP: Vec3 = [0.64, 0.14, 0.2];
const EMBER_EDGE: Vec3 = [1.0, 0.34, 0.22];
const PEARL_CYAN: Vec3 = [0.05, 0.8, 0.82];
const ORDER_WHITE: Vec3 = [0.88, 0.92, 0.96];
const PHASE_CYAN: Vec3 = [0.0, 0.84, 1.0];
const PHASE_VIOLET: Vec3 = [0.68, 0.34, 0.95];

/**
 * Builds one of 4 cel-shaded comic-ink 3D melee knife skins.
 * Local space: hand grip pivot centered near [0, 0, 0], blade extends along +Y and forward -Z,
 * broad blade flats face +/-X so FPS right-hand view shows an unmistakable silhouette & edge glint.
 * Every primitive is closed with outward normals (strictly positive signed volume).
 */
export function buildKnifeMesh(skin: KnifeSkinId): BuiltMesh {
  const mb = new MeshBuilder();

  if (skin === 'butterfly') {
    // Dual split balisong handles (gold-trimmed obsidian) meeting at dual pivot pins
    mb.addBox(0.068, 0.56, 0.072, OBSIDIAN, { pos: [0, -0.34, 0.045], rot: [0.05, 0, 0] });
    mb.addBox(0.068, 0.56, 0.072, OBSIDIAN, { pos: [0, -0.34, -0.045], rot: [-0.05, 0, 0] });
    mb.addBox(0.078, 0.44, 0.022, GOLD_TRIM, { pos: [0, -0.34, 0.082], rot: [0.05, 0, 0] });
    mb.addBox(0.078, 0.44, 0.022, GOLD_TRIM, { pos: [0, -0.34, -0.082], rot: [-0.05, 0, 0] });
    // Handle spine glow inlays
    mb.addBox(0.082, 0.12, 0.032, GOLD_TRIM, { pos: [0, -0.22, 0.046], emissive: 0.92 });
    mb.addBox(0.082, 0.12, 0.032, GOLD_TRIM, { pos: [0, -0.44, -0.046], emissive: 0.92 });
    // Latch pommel
    mb.addBox(0.06, 0.08, 0.12, DARK_STEEL, { pos: [0, -0.64, 0] });
    // Dual tang pivot pins & bolster
    mb.addBox(0.09, 0.11, 0.16, DARK_STEEL, { pos: [0, -0.02, 0] });
    mb.addCylinder(0.024, 0.024, 0.11, 8, 'x', GOLD_TRIM, { pos: [0, -0.02, 0.045] });
    mb.addCylinder(0.024, 0.024, 0.11, 8, 'x', GOLD_TRIM, { pos: [0, -0.02, -0.045] });

    // Swept bowie/tanto butterfly blade with cutout fuller & glowing gold edge
    mb.addBox(0.042, 0.62, 0.15, DARK_STEEL, { pos: [0, 0.34, -0.015] });
    mb.addBox(0.048, 0.44, 0.052, TITANIUM, { pos: [0, 0.32, 0.035] });
    // Glowing cut-out core strip
    mb.addBox(0.054, 0.4, 0.028, GOLD_TRIM, { pos: [0, 0.34, -0.01], emissive: 1.0 });
    // Sharp beveled front edge + clipped tip
    mb.addBox(0.026, 0.68, 0.042, GOLD_TRIM, { pos: [0, 0.38, -0.095], emissive: 0.95 });
    mb.addBox(0.036, 0.24, 0.11, DARK_STEEL, { pos: [0, 0.72, -0.035], rot: [0.36, 0, 0] });
    mb.addBox(0.024, 0.22, 0.05, GOLD_TRIM, { pos: [0, 0.84, -0.07], rot: [0.46, 0, 0], emissive: 1.0 });
  } else if (skin === 'karambit') {
    // Signature finger retention ring at pommel (YZ plane ring centered on X axis)
    mb.addHoop(0.115, 0.026, 14, 'yz', PEARL_CYAN, { pos: [0, -0.44, 0.02], emissive: 0.92 });
    mb.addHoop(0.098, 0.02, 12, 'yz', OBSIDIAN, { pos: [0, -0.44, 0.02] });

    // Ergonomic curved karambit grip with finger grooves
    mb.addBox(0.082, 0.22, 0.12, OBSIDIAN, { pos: [0, -0.24, 0.03], rot: [-0.14, 0, 0] });
    mb.addBox(0.086, 0.22, 0.13, DARK_STEEL, { pos: [0, -0.05, 0.0], rot: [0.16, 0, 0] });
    mb.addBox(0.092, 0.08, 0.14, PEARL_CYAN, { pos: [0, -0.14, 0.02], emissive: 0.88 });
    mb.addCylinder(0.025, 0.025, 0.1, 8, 'x', CHROME_SILVER, { pos: [0, -0.03, 0.01] });

    // Curved talon hawk-bill blade (segmented arc sweeping forward toward -Z)
    mb.addBox(0.046, 0.24, 0.15, TITANIUM, { pos: [0, 0.16, -0.045], rot: [0.28, 0, 0] });
    mb.addBox(0.04, 0.24, 0.135, DARK_STEEL, { pos: [0, 0.34, -0.145], rot: [0.68, 0, 0] });
    mb.addBox(0.034, 0.24, 0.105, TITANIUM, { pos: [0, 0.46, -0.31], rot: [1.1, 0, 0] });
    mb.addBox(0.026, 0.19, 0.068, CHROME_SILVER, { pos: [0, 0.49, -0.47], rot: [1.48, 0, 0] });

    // Glowing cryo inner edge following talon curve
    mb.addBox(0.028, 0.22, 0.036, PEARL_CYAN, { pos: [0, 0.13, -0.115], rot: [0.28, 0, 0], emissive: 1.0 });
    mb.addBox(0.026, 0.22, 0.034, PEARL_CYAN, { pos: [0, 0.28, -0.205], rot: [0.68, 0, 0], emissive: 1.0 });
    mb.addBox(0.024, 0.21, 0.032, PEARL_CYAN, { pos: [0, 0.39, -0.345], rot: [1.1, 0, 0], emissive: 1.0 });
    mb.addBox(0.02, 0.16, 0.028, PEARL_CYAN, { pos: [0, 0.44, -0.48], rot: [1.48, 0, 0], emissive: 1.0 });
  } else if (skin === 'katana') {
    // Traditional diamond-wrapped tsuka handle with pommel cap
    mb.addBox(0.074, 0.56, 0.105, OBSIDIAN, { pos: [0, -0.33, 0] });
    for (let i = 0; i < 5; i++) {
      mb.addBox(0.084, 0.065, 0.116, CRIMSON_WRAP, {
        pos: [0, -0.14 - i * 0.095, 0],
        rot: [0.22, 0, 0],
      });
    }
    mb.addBox(0.086, 0.065, 0.125, GOLD_TRIM, { pos: [0, -0.62, 0] });

    // Iconic angular tsuba handguard + habaki collar
    mb.addBox(0.18, 0.052, 0.28, DARK_STEEL, { pos: [0, -0.02, 0] });
    mb.addBox(0.195, 0.026, 0.24, GOLD_TRIM, { pos: [0, -0.02, 0], emissive: 0.72 });
    mb.addBox(0.072, 0.09, 0.125, GOLD_TRIM, { pos: [0, 0.05, 0] });

    // Long slightly curved wakizashi thermal blade
    mb.addBox(0.038, 0.44, 0.115, DARK_STEEL, { pos: [0, 0.31, -0.01], rot: [0.04, 0, 0] });
    mb.addBox(0.034, 0.44, 0.105, DARK_STEEL, { pos: [0, 0.72, -0.035], rot: [0.09, 0, 0] });
    mb.addBox(0.028, 0.24, 0.082, TITANIUM, { pos: [0, 1.02, -0.075], rot: [0.2, 0, 0] });
    // Glowing seraph thermal cutting edge along full length
    mb.addBox(0.022, 0.45, 0.032, EMBER_EDGE, { pos: [0, 0.31, -0.075], rot: [0.04, 0, 0], emissive: 1.0 });
    mb.addBox(0.022, 0.45, 0.03, EMBER_EDGE, { pos: [0, 0.72, -0.098], rot: [0.09, 0, 0], emissive: 1.0 });
    mb.addBox(0.02, 0.24, 0.028, GOLD_TRIM, { pos: [0, 1.03, -0.118], rot: [0.22, 0, 0], emissive: 1.0 });
    // Spine heat vents
    for (let i = 0; i < 4; i++) {
      mb.addBox(0.046, 0.055, 0.026, EMBER_EDGE, { pos: [0, 0.22 + i * 0.17, 0.036], emissive: 0.92 });
    }
  } else {
    // ORDER PHASE BLADE: sleek white-titanium cyber hilt + floating phase emitter ring + twin prism energy blade
    mb.addCylinder(0.048, 0.054, 0.48, 10, 'y', OBSIDIAN, { pos: [0, -0.32, 0] });
    mb.addBox(0.095, 0.28, 0.12, ORDER_WHITE, { pos: [0, -0.26, 0] });
    mb.addBox(0.105, 0.06, 0.13, PHASE_CYAN, { pos: [0, -0.26, 0], emissive: 1.0 });
    mb.addOctahedron(0.075, PHASE_VIOLET, { pos: [0, -0.58, 0], emissive: 0.95 });

    // Open emitter collar & twin floating resonance hoops
    mb.addBox(0.14, 0.1, 0.19, ORDER_WHITE, { pos: [0, 0.0, 0] });
    mb.addHoop(0.11, 0.018, 12, 'xz', PHASE_CYAN, { pos: [0, 0.12, 0], emissive: 1.0 });
    mb.addHoop(0.085, 0.015, 10, 'xz', PHASE_VIOLET, { pos: [0, 0.22, 0], emissive: 0.95 });

    // Floating crystalline twin-prong plasma prism blade (zero physical connection, hovering above emitter!)
    mb.addOctahedron(0.068, PHASE_CYAN, { pos: [0, 0.2, 0], emissive: 1.0 });
    mb.addBox(0.034, 0.56, 0.065, PHASE_CYAN, { pos: [0, 0.55, -0.055], rot: [0.06, 0, 0], emissive: 1.0 });
    mb.addBox(0.034, 0.48, 0.055, PHASE_VIOLET, { pos: [0, 0.52, 0.045], rot: [-0.06, 0, 0], emissive: 0.96 });
    mb.addBox(0.042, 0.36, 0.048, ORDER_WHITE, { pos: [0, 0.45, 0] });
    mb.addBox(0.026, 0.26, 0.075, PHASE_CYAN, { pos: [0, 0.89, -0.02], rot: [0.16, 0, 0], emissive: 1.0 });
    mb.addOctahedron(0.055, CHROME_SILVER, { pos: [0, 1.02, -0.03], emissive: 1.0 });
  }

  return mb.build();
}
