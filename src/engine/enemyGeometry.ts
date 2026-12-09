import { ENEMY_SPECS, type EnemyKind, type ShrineKind } from '../game/types';
import type { Vec3 } from './math3d';
import { MeshBuilder, type BuiltMesh } from './meshBuilder';
import { buildDelveGateMesh, buildTesseractCoreMesh } from './v13Geometry';

const DARK_STEEL: Vec3 = [0.14, 0.17, 0.23];
const GUNMETAL: Vec3 = [0.27, 0.32, 0.42];
const FLESH_RED: Vec3 = [0.88, 0.24, 0.24];
const PSYCHO_TAN: Vec3 = [0.78, 0.56, 0.42];
const ORDER_WHITE: Vec3 = [0.84, 0.89, 0.95];
const ORDER_SLATE: Vec3 = [0.22, 0.29, 0.4];
const SHIELD_CYAN: Vec3 = [0.0, 0.82, 1.0];
const ARMOR_YELLOW: Vec3 = [0.96, 0.78, 0.18];
const ARMOR_AMBER: Vec3 = [0.95, 0.58, 0.08];
const DRONE_PURPLE: Vec3 = [0.68, 0.31, 0.81];
const CRIT_GOLD: Vec3 = [1.0, 0.76, 0.05];
const CRIT_HOT: Vec3 = [1.0, 0.34, 0.22];
const STALKER_CLOAK: Vec3 = [0.22, 0.14, 0.32];
const STALKER_CRIMSON: Vec3 = [1.0, 0.18, 0.39];
const WEAVER_SLATE: Vec3 = [0.2, 0.18, 0.34];
const WEAVER_MAGENTA: Vec3 = [0.78, 0.38, 1.0];
const ARCHON_OBSIDIAN: Vec3 = [0.16, 0.11, 0.18];
const ARCHON_CRIMSON: Vec3 = [0.96, 0.2, 0.22];
const THREAT_CORAL: Vec3 = [1.0, 0.23, 0.36];
const MOXXI_MAGENTA: Vec3 = [0.84, 0.18, 0.46];

/**
 * Builds cel-shaded 3D enemy meshes facing +Z whose head/crit weakpoint geometry
 * is centered at the EXACT ENEMY_SPECS[kind].headOffsetY & headRadius coordinates!
 */
export function buildEnemyMesh(kind: EnemyKind, hasShieldRing = false): BuiltMesh {
  const mb = new MeshBuilder();
  const spec = ENEMY_SPECS[kind];

  if (kind === 'raider') {
    // Legs & boots
    mb.addBox(0.24, 0.68, 0.26, [0.26, 0.22, 0.2], { pos: [-0.2, 0.34, 0] });
    mb.addBox(0.24, 0.68, 0.26, [0.26, 0.22, 0.2], { pos: [0.2, 0.34, 0] });
    mb.addBox(0.28, 0.2, 0.32, DARK_STEEL, { pos: [-0.2, 0.1, 0.04] });
    mb.addBox(0.28, 0.2, 0.32, DARK_STEEL, { pos: [0.2, 0.1, 0.04] });

    // Waist & rugged psycho torso + bold #FF3B5C threat chest chevron
    mb.addBox(0.68, 0.72, 0.38, PSYCHO_TAN, { pos: [0, 1.04, 0] });
    mb.addBox(0.72, 0.16, 0.42, THREAT_CORAL, { pos: [0, 0.74, 0], emissive: 0.88 });
    mb.addBox(0.18, 0.68, 0.42, DARK_STEEL, { pos: [-0.14, 1.06, 0], rot: [0, 0, -0.35] });
    mb.addBox(0.46, 0.24, 0.43, THREAT_CORAL, { pos: [0, 1.12, 0.01], emissive: 0.95 });

    // Asymmetric spiked shoulder pauldron + threat beacon + arms + cleaver/rifle
    mb.addBox(0.32, 0.32, 0.38, FLESH_RED, { pos: [-0.52, 1.3, 0], rot: [0, 0, 0.24] });
    mb.addBox(0.36, 0.14, 0.42, THREAT_CORAL, { pos: [-0.52, 1.44, 0], rot: [0, 0, 0.24], emissive: 0.95 });
    mb.addBox(0.24, 0.56, 0.24, PSYCHO_TAN, { pos: [-0.52, 0.96, 0.12], rot: [-0.35, 0, 0] });
    mb.addBox(0.24, 0.56, 0.24, PSYCHO_TAN, { pos: [0.52, 0.98, 0.2], rot: [-0.7, 0, 0] });
    // Raider scrap SMG pointing +Z
    mb.addBox(0.16, 0.18, 0.72, DARK_STEEL, { pos: [0.46, 1.05, 0.54] });
    mb.addBox(0.12, 0.06, 0.24, THREAT_CORAL, { pos: [0.46, 1.12, 0.74], emissive: 0.95 });

    // HEAD CRIT WEAKPOINT centered at spec.headOffsetY (1.66)
    mb.addCylinder(0.12, 0.14, 0.18, 8, 'y', DARK_STEEL, { pos: [0, 1.44, 0] });
    mb.addBox(0.42, 0.42, 0.4, [0.92, 0.88, 0.82], { pos: [0, spec.headOffsetY, 0] });
    // Glowing Psycho goggles + threat coral mask accent on +Z face
    mb.addBox(0.34, 0.14, 0.08, CRIT_GOLD, { pos: [0, spec.headOffsetY + 0.03, 0.2], emissive: 1.0 });
    mb.addBox(0.24, 0.12, 0.09, THREAT_CORAL, { pos: [0, spec.headOffsetY - 0.1, 0.2], emissive: 0.95 });
    return mb.build();
  }

  if (kind === 'trooper') {
    // Sleek armored legs
    mb.addBox(0.26, 0.74, 0.28, ORDER_SLATE, { pos: [-0.21, 0.37, 0] });
    mb.addBox(0.26, 0.74, 0.28, ORDER_SLATE, { pos: [0.21, 0.37, 0] });
    mb.addBox(0.28, 0.34, 0.32, ORDER_WHITE, { pos: [-0.21, 0.22, 0.03] });
    mb.addBox(0.28, 0.34, 0.32, ORDER_WHITE, { pos: [0.21, 0.22, 0.03] });

    // Order white/slate armored torso + glowing chest core + flanking #FF3B5C threat strips
    mb.addBox(0.76, 0.78, 0.44, ORDER_WHITE, { pos: [0, 1.12, 0] });
    mb.addBox(0.56, 0.44, 0.48, ORDER_SLATE, { pos: [0, 1.14, 0.02] });
    mb.addBox(0.24, 0.18, 0.5, SHIELD_CYAN, { pos: [0, 1.2, 0.03], emissive: 0.95 });
    mb.addBox(0.14, 0.36, 0.5, THREAT_CORAL, { pos: [-0.26, 1.12, 0.02], emissive: 0.95 });
    mb.addBox(0.14, 0.36, 0.5, THREAT_CORAL, { pos: [0.26, 1.12, 0.02], emissive: 0.95 });

    // Angular floating Order shoulder pauldrons with #FF3B5C threat beacons & rifle
    mb.addBox(0.32, 0.34, 0.42, ORDER_WHITE, { pos: [-0.56, 1.38, 0], rot: [0, 0, 0.2] });
    mb.addBox(0.32, 0.34, 0.42, ORDER_WHITE, { pos: [0.56, 1.38, 0], rot: [0, 0, -0.2] });
    mb.addBox(0.36, 0.12, 0.46, THREAT_CORAL, { pos: [-0.58, 1.52, 0], rot: [0, 0, 0.2], emissive: 0.95 });
    mb.addBox(0.36, 0.12, 0.46, THREAT_CORAL, { pos: [0.58, 1.52, 0], rot: [0, 0, -0.2], emissive: 0.95 });
    mb.addBox(0.22, 0.56, 0.22, ORDER_SLATE, { pos: [-0.54, 1.0, 0.16], rot: [-0.45, 0, 0] });
    mb.addBox(0.22, 0.56, 0.22, ORDER_SLATE, { pos: [0.54, 1.02, 0.24], rot: [-0.75, 0, 0] });
    mb.addBox(0.14, 0.18, 0.88, ORDER_WHITE, { pos: [0.44, 1.12, 0.62] });
    mb.addBox(0.08, 0.08, 0.62, SHIELD_CYAN, { pos: [0.44, 1.16, 0.76], emissive: 1.0 });

    // HEAD CRIT WEAKPOINT centered at spec.headOffsetY (1.76)
    mb.addCylinder(0.12, 0.14, 0.18, 8, 'y', DARK_STEEL, { pos: [0, 1.54, 0] });
    mb.addBox(0.42, 0.44, 0.44, ORDER_WHITE, { pos: [0, spec.headOffsetY, 0] });
    mb.addBox(0.36, 0.15, 0.08, SHIELD_CYAN, { pos: [0, spec.headOffsetY + 0.02, 0.22], emissive: 1.0 });
    mb.addBox(0.44, 0.08, 0.46, THREAT_CORAL, { pos: [0, spec.headOffsetY + 0.18, 0], emissive: 0.95 });
    mb.addBox(0.1, 0.2, 0.36, ORDER_SLATE, { pos: [0, spec.headOffsetY + 0.22, -0.02] });

    if (hasShieldRing) {
      mb.addHoop(0.84, 0.032, 20, 'xz', SHIELD_CYAN, { pos: [0, 1.12, 0], emissive: 1.0 });
    }
    return mb.build();
  }

  if (kind === 'loader') {
    // Heavy industrial yellow-steel mech legs
    mb.addBox(0.42, 0.96, 0.46, DARK_STEEL, { pos: [-0.4, 0.48, 0] });
    mb.addBox(0.42, 0.96, 0.46, DARK_STEEL, { pos: [0.4, 0.48, 0] });
    mb.addBox(0.48, 0.48, 0.54, ARMOR_YELLOW, { pos: [-0.4, 0.34, 0.06] });
    mb.addBox(0.48, 0.48, 0.54, ARMOR_YELLOW, { pos: [0.4, 0.34, 0.06] });

    // Chunky armored yellow chassis + bold #FF3B5C threat core panel
    mb.addBox(1.22, 1.1, 0.86, ARMOR_YELLOW, { pos: [0, 1.48, 0] });
    mb.addBox(1.28, 0.24, 0.9, DARK_STEEL, { pos: [0, 1.02, 0] });
    mb.addBox(0.96, 0.4, 0.92, GUNMETAL, { pos: [0, 1.55, 0] });
    mb.addBox(0.68, 0.24, 0.96, THREAT_CORAL, { pos: [0, 1.55, 0], emissive: 0.96 });

    // Oversized yellow industrial shoulder blocks + #FF3B5C shoulder threat beacons + twin arm cannons
    mb.addBox(0.46, 0.58, 0.66, ARMOR_YELLOW, { pos: [-0.84, 1.82, 0] });
    mb.addBox(0.46, 0.58, 0.66, ARMOR_YELLOW, { pos: [0.84, 1.82, 0] });
    mb.addBox(0.5, 0.16, 0.7, THREAT_CORAL, { pos: [-0.84, 2.06, 0], emissive: 0.95 });
    mb.addBox(0.5, 0.16, 0.7, THREAT_CORAL, { pos: [0.84, 2.06, 0], emissive: 0.95 });
    mb.addBox(0.32, 0.32, 0.95, DARK_STEEL, { pos: [-0.88, 1.38, 0.46] });
    mb.addBox(0.32, 0.32, 0.95, DARK_STEEL, { pos: [0.88, 1.38, 0.46] });
    mb.addCylinder(0.11, 0.11, 0.46, 8, 'z', ARMOR_AMBER, { pos: [-0.88, 1.38, 1.0], emissive: 0.9 });
    mb.addCylinder(0.11, 0.11, 0.46, 8, 'z', ARMOR_AMBER, { pos: [0.88, 1.38, 1.0], emissive: 0.9 });

    // CRIT EYE-POD HEAD centered at spec.headOffsetY (2.12)
    mb.addBox(0.58, 0.54, 0.58, DARK_STEEL, { pos: [0, spec.headOffsetY, 0.08] });
    mb.addBox(0.62, 0.14, 0.62, ARMOR_YELLOW, { pos: [0, spec.headOffsetY + 0.24, 0.08] });
    mb.addOctahedron(0.24, THREAT_CORAL, { pos: [0, spec.headOffsetY, 0.36], emissive: 1.0 });
    return mb.build();
  }

  if (kind === 'drone') {
    // Flying Kamikaze Drone centered at spec.headOffsetY (0.48) — bold distant #FF3B5C threat core & twin beacons
    const cy = spec.headOffsetY;
    // Glowing volatile crit core + bright front/rear #FF3B5C threat beacons visible across Plaza
    mb.addOctahedron(0.38, THREAT_CORAL, { pos: [0, cy, 0], emissive: 1.0 });
    mb.addOctahedron(0.22, CRIT_GOLD, { pos: [0, cy, 0.28], emissive: 1.0 });
    // Armored equatorial chassis ring + bold #FF3B5C threat halo + side threat wingtips
    mb.addHoop(0.52, 0.055, 12, 'xz', DARK_STEEL, { pos: [0, cy, 0] });
    mb.addHoop(0.57, 0.054, 12, 'xz', THREAT_CORAL, { pos: [0, cy + 0.06, 0], emissive: 1.0 });
    mb.addBox(1.2, 0.14, 0.22, GUNMETAL, { pos: [0, cy, 0] });
    mb.addBox(0.34, 0.24, 0.28, THREAT_CORAL, { pos: [0, cy + 0.15, -0.26], emissive: 1.0 });
    mb.addBox(0.18, 0.16, 0.24, THREAT_CORAL, { pos: [-0.62, cy + 0.02, 0], emissive: 1.0 });
    mb.addBox(0.18, 0.16, 0.24, THREAT_CORAL, { pos: [0.62, cy + 0.02, 0], emissive: 1.0 });
    mb.addHoop(0.28, 0.032, 10, 'xz', THREAT_CORAL, { pos: [-0.62, cy + 0.13, 0], emissive: 0.95 });
    mb.addHoop(0.28, 0.032, 10, 'xz', THREAT_CORAL, { pos: [0.62, cy + 0.13, 0], emissive: 0.95 });
    // Forward #FF3B5C spike prongs (+Z)
    mb.addBox(0.11, 0.11, 0.5, THREAT_CORAL, { pos: [-0.22, cy - 0.1, 0.36], emissive: 1.0 });
    mb.addBox(0.11, 0.11, 0.5, THREAT_CORAL, { pos: [0.22, cy - 0.1, 0.36], emissive: 1.0 });
    return mb.build();
  }

  if (kind === 'goblin') {
    // Agile crouched treasure psycho legs & amber boots
    mb.addBox(0.22, 0.56, 0.24, DARK_STEEL, { pos: [-0.2, 0.28, 0.04], rot: [0.18, 0, 0] });
    mb.addBox(0.22, 0.56, 0.24, DARK_STEEL, { pos: [0.2, 0.28, 0.04], rot: [0.18, 0, 0] });
    mb.addBox(0.26, 0.18, 0.32, ARMOR_AMBER, { pos: [-0.2, 0.09, 0.1] });
    mb.addBox(0.26, 0.18, 0.32, ARMOR_AMBER, { pos: [0.2, 0.09, 0.1] });

    // Hunched golden/amber torso + gleaming treasure belt + arms
    mb.addBox(0.64, 0.66, 0.38, ARMOR_AMBER, { pos: [0, 0.9, 0.08], rot: [0.2, 0, 0] });
    mb.addBox(0.68, 0.14, 0.42, CRIT_GOLD, { pos: [0, 0.62, 0.06], emissive: 0.85 });
    mb.addBox(0.16, 0.64, 0.42, DARK_STEEL, { pos: [0.12, 0.92, 0.08], rot: [0.2, 0, 0.32] });
    mb.addBox(0.28, 0.24, 0.32, CRIT_GOLD, { pos: [-0.46, 1.16, 0.06], rot: [0, 0, 0.24] });
    mb.addBox(0.28, 0.24, 0.32, CRIT_GOLD, { pos: [0.46, 1.16, 0.06], rot: [0, 0, -0.24] });
    mb.addBox(0.2, 0.5, 0.2, ARMOR_YELLOW, { pos: [-0.46, 0.88, 0.22], rot: [-0.55, 0, 0.18] });
    mb.addBox(0.2, 0.5, 0.2, ARMOR_YELLOW, { pos: [0.46, 0.88, 0.22], rot: [-0.55, 0, -0.18] });

    // Giant glowing golden/cyan loot backpack strapped onto back (-Z)
    mb.addBox(0.86, 0.92, 0.58, ARMOR_YELLOW, { pos: [0, 1.18, -0.38], rot: [0.14, 0, 0] });
    mb.addBox(0.92, 0.16, 0.64, DARK_STEEL, { pos: [0, 1.56, -0.34], rot: [0.14, 0, 0] });
    mb.addBox(0.92, 0.14, 0.64, DARK_STEEL, { pos: [0, 0.78, -0.42], rot: [0.14, 0, 0] });
    mb.addBox(0.56, 0.28, 0.62, SHIELD_CYAN, { pos: [0, 1.18, -0.4], rot: [0.14, 0, 0], emissive: 0.95 });
    // Overflowing Vault treasure crystals & golden halo lock on backpack
    mb.addOctahedron(0.24, CRIT_GOLD, { pos: [-0.22, 1.72, -0.34], emissive: 1.0 });
    mb.addOctahedron(0.26, SHIELD_CYAN, { pos: [0.18, 1.78, -0.38], emissive: 1.0 });
    mb.addOctahedron(0.19, ARMOR_AMBER, { pos: [0, 1.66, -0.58], emissive: 1.0 });
    mb.addHoop(0.46, 0.036, 14, 'yz', CRIT_GOLD, { pos: [0, 1.24, -0.7], rot: [0, Math.PI / 2, 0], emissive: 1.0 });

    // HEAD CRIT WEAKPOINT centered EXACTLY at spec.headOffsetY (1.48)
    mb.addCylinder(0.11, 0.13, 0.16, 8, 'y', DARK_STEEL, { pos: [0, 1.28, 0.06] });
    mb.addBox(0.42, 0.42, 0.42, CRIT_GOLD, { pos: [0, spec.headOffsetY, 0] });
    mb.addBox(0.36, 0.14, 0.08, SHIELD_CYAN, { pos: [0, spec.headOffsetY + 0.04, 0.21], emissive: 1.0 });
    mb.addBox(0.2, 0.1, 0.08, DARK_STEEL, { pos: [0, spec.headOffsetY - 0.1, 0.21] });
    mb.addOctahedron(0.12, SHIELD_CYAN, { pos: [0, spec.headOffsetY + 0.3, 0], emissive: 1.0 });

    if (hasShieldRing) {
      mb.addHoop(0.76, 0.03, 18, 'xz', CRIT_GOLD, { pos: [0, 0.96, 0], emissive: 1.0 });
    }
    return mb.build();
  }

  if (kind === 'stalker') {
    // Sleek dark-violet/crimson hooded cyber-sniper holding a long glowing crimson rail rifle (+Z)
    mb.addBox(0.22, 0.76, 0.24, DARK_STEEL, { pos: [-0.19, 0.38, 0] });
    mb.addBox(0.22, 0.76, 0.24, DARK_STEEL, { pos: [0.19, 0.38, 0] });
    mb.addBox(0.24, 0.3, 0.28, STALKER_CLOAK, { pos: [-0.19, 0.24, 0.03] });
    mb.addBox(0.24, 0.3, 0.28, STALKER_CLOAK, { pos: [0.19, 0.24, 0.03] });

    // Slim armored sniper torso + trailing cyber cloak cape + bold #FF3B5C threat panels
    mb.addBox(0.64, 0.74, 0.36, STALKER_CLOAK, { pos: [0, 1.12, 0] });
    mb.addBox(0.46, 0.44, 0.4, DARK_STEEL, { pos: [0, 1.16, 0.02] });
    mb.addBox(0.24, 0.46, 0.44, THREAT_CORAL, { pos: [0, 1.16, 0.03], emissive: 1.0 });
    // Swept tactical cloak behind (-Z) with #FF3B5C hem stripe
    mb.addBox(0.6, 0.92, 0.14, STALKER_CLOAK, { pos: [0, 0.9, -0.26], rot: [0.18, 0, 0] });
    mb.addBox(0.64, 0.16, 0.16, THREAT_CORAL, { pos: [0, 0.56, -0.32], rot: [0.18, 0, 0], emissive: 0.95 });
    mb.addBox(0.28, 0.28, 0.34, DARK_STEEL, { pos: [-0.46, 1.38, 0], rot: [0, 0, 0.22] });
    mb.addBox(0.28, 0.28, 0.34, DARK_STEEL, { pos: [0.46, 1.38, 0], rot: [0, 0, -0.22] });
    mb.addBox(0.32, 0.12, 0.38, THREAT_CORAL, { pos: [-0.47, 1.5, 0], rot: [0, 0, 0.22], emissive: 0.95 });
    mb.addBox(0.32, 0.12, 0.38, THREAT_CORAL, { pos: [0.47, 1.5, 0], rot: [0, 0, -0.22], emissive: 0.95 });
    mb.addBox(0.18, 0.54, 0.18, STALKER_CLOAK, { pos: [-0.42, 1.06, 0.22], rot: [-0.72, 0, 0] });
    mb.addBox(0.18, 0.54, 0.18, STALKER_CLOAK, { pos: [0.42, 1.06, 0.22], rot: [-0.78, 0, 0] });

    // Long glowing crimson cyber rail-sniper rifle pointing +Z
    mb.addBox(0.14, 0.18, 1.48, DARK_STEEL, { pos: [0.3, 1.24, 0.78] });
    mb.addBox(0.08, 0.08, 1.24, THREAT_CORAL, { pos: [0.3, 1.26, 0.92], emissive: 1.0 });
    mb.addCylinder(0.06, 0.06, 0.42, 8, 'z', GUNMETAL, { pos: [0.3, 1.4, 0.56] });
    mb.addOctahedron(0.07, STALKER_CRIMSON, { pos: [0.3, 1.4, 0.79], emissive: 1.0 });

    // Hooded cyber-sniper HEAD CRIT WEAKPOINT centered EXACTLY at spec.headOffsetY (1.74)
    mb.addCylinder(0.11, 0.13, 0.16, 8, 'y', DARK_STEEL, { pos: [0, 1.54, 0] });
    mb.addBox(0.42, 0.44, 0.44, STALKER_CLOAK, { pos: [0, spec.headOffsetY, 0] });
    mb.addBox(0.46, 0.14, 0.48, DARK_STEEL, { pos: [0, spec.headOffsetY + 0.18, -0.02], rot: [-0.1, 0, 0] });
    // Glowing #FF3B5C sniper visor optic on +Z face
    mb.addBox(0.38, 0.15, 0.1, THREAT_CORAL, { pos: [0, spec.headOffsetY + 0.02, 0.22], emissive: 1.0 });

    if (hasShieldRing) {
      mb.addHoop(0.76, 0.032, 18, 'xz', STALKER_CRIMSON, { pos: [0, 1.15, 0], emissive: 1.0 });
    }
    return mb.build();
  }

  if (kind === 'weaver') {
    // Floating magenta-slate occult Order caster with orbiting vertical/horizontal glowing violet hoops
    // Levitating tapered occult lower robes (hovering off ground)
    mb.addCylinder(0.36, 0.14, 0.74, 8, 'y', WEAVER_SLATE, { pos: [0, 0.58, 0] });
    mb.addOctahedron(0.18, WEAVER_MAGENTA, { pos: [0, 0.18, 0], emissive: 1.0 });

    // Occult Order caster torso + glowing rune core + #FF3B5C threat chest chevron
    mb.addBox(0.68, 0.78, 0.42, WEAVER_SLATE, { pos: [0, 1.24, 0] });
    mb.addBox(0.48, 0.52, 0.46, DRONE_PURPLE, { pos: [0, 1.26, 0.02] });
    mb.addBox(0.56, 0.16, 0.48, THREAT_CORAL, { pos: [0, 1.26, 0.03], emissive: 0.95 });
    mb.addOctahedron(0.2, THREAT_CORAL, { pos: [0, 1.28, 0.25], emissive: 1.0 });

    // High angular occult shoulder mantles + #FF3B5C threat crests + channeling arms + arcane foci
    mb.addBox(0.34, 0.42, 0.36, WEAVER_SLATE, { pos: [-0.52, 1.54, 0], rot: [0, 0, 0.28] });
    mb.addBox(0.34, 0.42, 0.36, WEAVER_SLATE, { pos: [0.52, 1.54, 0], rot: [0, 0, -0.28] });
    mb.addBox(0.38, 0.13, 0.4, THREAT_CORAL, { pos: [-0.54, 1.72, 0], rot: [0, 0, 0.28], emissive: 0.95 });
    mb.addBox(0.38, 0.13, 0.4, THREAT_CORAL, { pos: [0.54, 1.72, 0], rot: [0, 0, -0.28], emissive: 0.95 });
    mb.addBox(0.18, 0.52, 0.18, WEAVER_SLATE, { pos: [-0.52, 1.18, 0.24], rot: [-0.75, 0, 0] });
    mb.addBox(0.18, 0.52, 0.18, WEAVER_SLATE, { pos: [0.52, 1.18, 0.24], rot: [-0.75, 0, 0] });
    mb.addOctahedron(0.14, WEAVER_MAGENTA, { pos: [-0.52, 1.26, 0.54], emissive: 1.0 });
    mb.addOctahedron(0.14, WEAVER_MAGENTA, { pos: [0.52, 1.26, 0.54], emissive: 1.0 });

    // Orbiting horizontal & vertical glowing violet energy hoops
    mb.addHoop(0.86, 0.04, 18, 'xz', WEAVER_MAGENTA, { pos: [0, 1.1, 0], rot: [0.22, 0, 0.18], emissive: 1.0 });
    mb.addHoop(0.92, 0.042, 18, 'yz', DRONE_PURPLE, { pos: [0, 1.56, -0.36], rot: [0, Math.PI / 2, 0], emissive: 1.0 });

    // Hooded occult helm HEAD CRIT WEAKPOINT centered EXACTLY at spec.headOffsetY (1.82)
    mb.addCylinder(0.12, 0.14, 0.16, 8, 'y', DARK_STEEL, { pos: [0, 1.62, 0] });
    mb.addBox(0.44, 0.46, 0.44, WEAVER_SLATE, { pos: [0, spec.headOffsetY, 0] });
    mb.addBox(0.34, 0.14, 0.11, THREAT_CORAL, { pos: [0, spec.headOffsetY + 0.04, 0.22], emissive: 1.0 });
    mb.addBox(0.24, 0.22, 0.1, WEAVER_MAGENTA, { pos: [0, spec.headOffsetY - 0.06, 0.21], emissive: 1.0 });
    mb.addCylinder(0.04, 0.24, 0.32, 6, 'y', DRONE_PURPLE, { pos: [0, spec.headOffsetY + 0.34, -0.02] });

    if (hasShieldRing) {
      mb.addHoop(0.88, 0.036, 20, 'xz', SHIELD_CYAN, { pos: [0, 1.32, 0], emissive: 1.0 });
    }
    return mb.build();
  }

  if (kind === 'archon') {
    // STAGE 2 FLYING BOSS: CRIMSON ARCHON // 猩红执政官 (Winged Hovering Colossus)
    // Hovering armored lower thruster chassis (y = 0.55..1.55)
    mb.addCylinder(0.72, 0.26, 1.05, 8, 'y', ARCHON_OBSIDIAN, { pos: [0, 1.05, 0] });
    mb.addHoop(0.68, 0.065, 16, 'xz', THREAT_CORAL, { pos: [0, 0.62, 0], emissive: 1.0 });
    mb.addOctahedron(0.32, CRIT_GOLD, { pos: [0, 0.42, 0], emissive: 1.0 });

    // Massive regal obsidian-crimson torso + blazing solar chest core + #FF3B5C threat chevron bar
    mb.addBox(1.72, 1.52, 1.12, ARCHON_OBSIDIAN, { pos: [0, 2.24, 0] });
    mb.addBox(1.42, 1.18, 1.2, ARCHON_CRIMSON, { pos: [0, 2.28, 0.04] });
    mb.addBox(1.52, 0.24, 1.25, THREAT_CORAL, { pos: [0, 2.74, 0.05], emissive: 1.0 });
    mb.addBox(0.86, 0.86, 1.24, ARCHON_OBSIDIAN, { pos: [0, 2.3, 0.06] });
    mb.addOctahedron(0.42, CRIT_GOLD, { pos: [0, 2.32, 0.56], emissive: 1.0 });
    mb.addHoop(0.56, 0.045, 14, 'yz', THREAT_CORAL, { pos: [0, 2.32, 0.64], rot: [0, Math.PI / 2, 0], emissive: 1.0 });

    // Heavy armored shoulders + #FF3B5C beacons + twin forward crimson-gold lance cannons
    for (const side of [-1, 1] as const) {
      mb.addBox(0.68, 0.78, 0.88, CRIT_GOLD, { pos: [side * 1.18, 2.86, 0], rot: [0, 0, -side * 0.2] });
      mb.addBox(0.74, 0.18, 0.92, THREAT_CORAL, { pos: [side * 1.22, 3.22, 0], rot: [0, 0, -side * 0.2], emissive: 0.98 });
      mb.addBox(0.42, 1.08, 0.44, ARCHON_OBSIDIAN, { pos: [side * 1.28, 2.02, 0.24], rot: [-0.48, 0, 0] });
      mb.addCylinder(0.16, 0.18, 1.38, 8, 'z', THREAT_CORAL, {
        pos: [side * 1.32, 1.84, 1.06],
        emissive: 1.0,
      });

      // Swept angular mechanical gold-crimson wings spanning +/-2.65m!
      mb.addBox(1.65, 0.34, 0.24, ARCHON_OBSIDIAN, {
        pos: [side * 1.82, 2.86, -0.34],
        rot: [0.12, -side * 0.26, side * 0.34],
      });
      mb.addBox(1.55, 0.18, 0.16, CRIT_GOLD, {
        pos: [side * 1.94, 3.12, -0.38],
        rot: [0.12, -side * 0.26, side * 0.38],
        emissive: 0.92,
      });
      mb.addBox(1.75, 0.24, 0.16, THREAT_CORAL, {
        pos: [side * 2.02, 2.46, -0.44],
        rot: [0.1, -side * 0.28, side * 0.18],
        emissive: 1.0,
      });
      mb.addBox(1.38, 0.2, 0.14, ARCHON_CRIMSON, {
        pos: [side * 1.76, 1.96, -0.48],
        rot: [0.08, -side * 0.24, -side * 0.08],
        emissive: 0.95,
      });

      // Twin hovering wing-tip thruster pods at +/-2.55m
      mb.addCylinder(0.24, 0.18, 0.86, 8, 'y', ARCHON_OBSIDIAN, { pos: [side * 2.55, 2.66, -0.52] });
      mb.addHoop(0.32, 0.045, 12, 'xz', CRIT_GOLD, { pos: [side * 2.55, 2.24, -0.52], emissive: 1.0 });
      mb.addOctahedron(0.18, THREAT_CORAL, { pos: [side * 2.55, 2.12, -0.52], emissive: 1.0 });
    }

    // Radiant crimson solar eclipse halo behind Archon crown
    mb.addHoop(1.68, 0.075, 22, 'yz', THREAT_CORAL, { pos: [0, 3.35, -0.78], rot: [0, Math.PI / 2, 0], emissive: 1.0 });
    mb.addHoop(1.22, 0.055, 18, 'yz', CRIT_GOLD, { pos: [0, 3.35, -0.72], rot: [0, Math.PI / 2, 0], emissive: 1.0 });

    // HORNED CRIMSON-GOLD CROWN HEAD CRIT WEAKPOINT centered EXACTLY at spec.headOffsetY (3.45)
    mb.addCylinder(0.24, 0.28, 0.28, 10, 'y', DARK_STEEL, { pos: [0, 3.04, 0] });
    mb.addBox(0.84, 0.86, 0.84, ARCHON_OBSIDIAN, { pos: [0, spec.headOffsetY, 0] });
    mb.addBox(0.72, 0.28, 0.14, CRIT_GOLD, { pos: [0, spec.headOffsetY + 0.04, 0.42], emissive: 1.0 });
    mb.addBox(0.24, 0.42, 0.12, THREAT_CORAL, { pos: [0, spec.headOffsetY - 0.12, 0.42], emissive: 1.0 });
    // Swept twin archon crown horns
    mb.addBox(0.18, 0.72, 0.2, CRIT_GOLD, {
      pos: [-0.44, spec.headOffsetY + 0.62, 0],
      rot: [0, 0, 0.34],
      emissive: 0.95,
    });
    mb.addBox(0.18, 0.72, 0.2, CRIT_GOLD, {
      pos: [0.44, spec.headOffsetY + 0.62, 0],
      rot: [0, 0, -0.34],
      emissive: 0.95,
    });
    mb.addOctahedron(0.2, THREAT_CORAL, { pos: [0, spec.headOffsetY + 0.64, 0.08], emissive: 1.0 });

    if (hasShieldRing) {
      mb.addHoop(2.05, 0.065, 24, 'xz', SHIELD_CYAN, { pos: [0, 2.25, 0], emissive: 1.0 });
    }
    return mb.build();
  }

  if (kind === 'tesseract') {
    return buildTesseractCoreMesh();
  }

  if (kind === 'reaper') {
    return buildReaperMesh(hasShieldRing, false);
  }

  // BOSS: TIMEKEEPER // 时间守护者 (4.2m Kairos Colossus)
  // Massive legs
  mb.addBox(0.62, 1.48, 0.68, ORDER_SLATE, { pos: [-0.62, 0.74, 0] });
  mb.addBox(0.62, 1.48, 0.68, ORDER_SLATE, { pos: [0.62, 0.74, 0] });
  mb.addBox(0.7, 0.64, 0.76, ORDER_WHITE, { pos: [-0.62, 0.46, 0.08] });
  mb.addBox(0.7, 0.64, 0.76, ORDER_WHITE, { pos: [0.62, 0.46, 0.08] });

  // Regal Kairos armored torso + glowing temporal chest emblem + flanking #FF3B5C threat chevrons
  mb.addBox(1.78, 1.65, 1.08, ORDER_SLATE, { pos: [0, 2.26, 0] });
  mb.addBox(1.52, 1.24, 1.18, ORDER_WHITE, { pos: [0, 2.34, 0.04] });
  mb.addBox(0.56, 0.62, 1.24, CRIT_GOLD, { pos: [0, 2.38, 0.06], emissive: 1.0 });
  mb.addBox(0.28, 0.74, 1.23, THREAT_CORAL, { pos: [-0.54, 2.36, 0.05], emissive: 0.96 });
  mb.addBox(0.28, 0.74, 1.23, THREAT_CORAL, { pos: [0.54, 2.36, 0.05], emissive: 0.96 });

  // Towering shoulder monoliths + #FF3B5C threat crown strips + golden arms + plasma lances
  mb.addBox(0.68, 0.92, 0.94, CRIT_GOLD, { pos: [-1.26, 2.94, 0], rot: [0, 0, 0.18] });
  mb.addBox(0.68, 0.92, 0.94, CRIT_GOLD, { pos: [1.26, 2.94, 0], rot: [0, 0, -0.18] });
  mb.addBox(0.74, 0.2, 0.98, THREAT_CORAL, { pos: [-1.32, 3.36, 0], rot: [0, 0, 0.18], emissive: 0.98 });
  mb.addBox(0.74, 0.2, 0.98, THREAT_CORAL, { pos: [1.32, 3.36, 0], rot: [0, 0, -0.18], emissive: 0.98 });
  mb.addBox(0.46, 1.24, 0.5, DARK_STEEL, { pos: [-1.3, 2.02, 0.25], rot: [-0.45, 0, 0] });
  mb.addBox(0.46, 1.24, 0.5, DARK_STEEL, { pos: [1.3, 2.02, 0.25], rot: [-0.45, 0, 0] });
  mb.addCylinder(0.18, 0.18, 1.35, 10, 'z', SHIELD_CYAN, { pos: [-1.3, 1.82, 1.08], emissive: 1.0 });
  mb.addCylinder(0.18, 0.18, 1.35, 10, 'z', CRIT_GOLD, { pos: [1.3, 1.82, 1.08], emissive: 1.0 });

  // Iconic floating golden Vault Halo Rings behind back
  mb.addHoop(1.65, 0.07, 20, 'yz', CRIT_GOLD, { pos: [0, 2.95, -0.78], rot: [0, Math.PI / 2, 0], emissive: 1.0 });
  mb.addHoop(1.12, 0.05, 16, 'yz', SHIELD_CYAN, { pos: [0, 2.95, -0.72], rot: [0, Math.PI / 2, 0], emissive: 1.0 });

  // CROWNED TEMPORAL HEAD CRIT WEAKPOINT centered at spec.headOffsetY (3.68)
  mb.addCylinder(0.24, 0.28, 0.3, 10, 'y', DARK_STEEL, { pos: [0, 3.24, 0] });
  mb.addBox(0.86, 0.88, 0.84, ORDER_WHITE, { pos: [0, spec.headOffsetY, 0] });
  mb.addBox(0.72, 0.28, 0.14, CRIT_GOLD, { pos: [0, spec.headOffsetY + 0.04, 0.42], emissive: 1.0 });
  mb.addBox(0.78, 0.14, 0.16, THREAT_CORAL, { pos: [0, spec.headOffsetY + 0.28, 0.42], emissive: 1.0 });
  // Crown horns
  mb.addBox(0.16, 0.52, 0.18, CRIT_GOLD, { pos: [-0.36, spec.headOffsetY + 0.56, 0], rot: [0, 0, 0.22], emissive: 0.9 });
  mb.addBox(0.16, 0.52, 0.18, CRIT_GOLD, { pos: [0.36, spec.headOffsetY + 0.56, 0], rot: [0, 0, -0.22], emissive: 0.9 });

  if (hasShieldRing) {
    mb.addHoop(1.85, 0.06, 24, 'xz', SHIELD_CYAN, { pos: [0, 2.2, 0], emissive: 1.0 });
  }

  return mb.build();
}

/**
 * V14 ORIGINAL FINAL BOSS: ZERO REAPER // 裂隙死神 · 零号收割者
 * Sleek dark-violet & neon-crimson cyber-assassin mech with twin swept shadow-jet wings
 * and a colossal glowing twin-edge plasma scythe (head crit weakpoint aligned at y = 2.54).
 */
export function buildReaperMesh(hasShieldRing = false, isPhantom = false): BuiltMesh {
  const mb = new MeshBuilder();
  const spec = ENEMY_SPECS.reaper;
  const obsidian: Vec3 = isPhantom ? [0.24, 0.10, 0.36] : [0.10, 0.08, 0.15];
  const violetPlate: Vec3 = isPhantom ? [0.68, 0.22, 0.96] : [0.40, 0.15, 0.66];
  const neonCrimson: Vec3 = isPhantom ? [1.0, 0.28, 0.68] : [1.0, 0.14, 0.42];
  const bladeSilver: Vec3 = isPhantom ? [0.88, 0.56, 1.0] : [0.78, 0.80, 0.88];
  const phantomEm = isPhantom ? 0.55 : 0;

  // 1. Sleek articulated assassin legs & crimson heel thrusters (y = 0..1.18)
  for (const side of [-1, 1] as const) {
    mb.addBox(0.28, 1.14, 0.34, obsidian, { pos: [side * 0.30, 0.57, 0], emissive: phantomEm * 0.5 });
    mb.addBox(0.32, 0.42, 0.38, violetPlate, { pos: [side * 0.30, 0.38, 0.04], emissive: phantomEm });
    mb.addBox(0.18, 0.14, 0.40, neonCrimson, { pos: [side * 0.30, 0.72, 0.05], emissive: 1.0 });
    mb.addBox(0.22, 0.16, 0.28, neonCrimson, { pos: [side * 0.30, 0.12, -0.18], emissive: 0.95 });
  }

  // 2. Tapered dark-violet exoskeleton torso + glowing neon-crimson ribcage core (y = 1.18..2.22)
  mb.addBox(0.68, 0.38, 0.48, obsidian, { pos: [0, 1.24, 0], emissive: phantomEm * 0.5 });
  mb.addBox(1.06, 0.92, 0.64, obsidian, { pos: [0, 1.82, 0], emissive: phantomEm * 0.5 });
  mb.addBox(0.88, 0.68, 0.70, violetPlate, { pos: [0, 1.86, 0.03], emissive: phantomEm });
  // Glowing crimson hourglass rift core on chest
  mb.addOctahedron(0.28, neonCrimson, { pos: [0, 1.86, 0.36], emissive: 1.0 });
  mb.addBox(0.68, 0.11, 0.74, neonCrimson, { pos: [0, 2.08, 0.04], emissive: 1.0 });
  mb.addBox(0.52, 0.09, 0.73, neonCrimson, { pos: [0, 1.62, 0.04], emissive: 0.95 });

  // Flowing rear cyber-shroud cloak plates
  mb.addBox(0.76, 1.05, 0.12, obsidian, { pos: [0, 1.02, -0.34], rot: [0.22, 0, 0], emissive: phantomEm * 0.6 });
  mb.addBox(0.54, 0.86, 0.09, neonCrimson, { pos: [0, 0.96, -0.40], rot: [0.24, 0, 0], emissive: 0.92 });

  // 3. Sharp pauldrons + arms + swept twin shadow-jet energy wings (spanning +/-1.85m)
  for (const side of [-1, 1] as const) {
    mb.addBox(0.46, 0.44, 0.58, violetPlate, {
      pos: [side * 0.74, 2.18, 0],
      rot: [0, 0, -side * 0.28],
      emissive: phantomEm,
    });
    mb.addBox(0.52, 0.12, 0.62, neonCrimson, {
      pos: [side * 0.78, 2.38, 0],
      rot: [0, 0, -side * 0.28],
      emissive: 1.0,
    });
    // Sleek cyber arms
    mb.addBox(0.26, 0.88, 0.28, obsidian, {
      pos: [side * 0.78, 1.62, 0.16],
      rot: [-0.42, 0, side * 0.10],
      emissive: phantomEm * 0.5,
    });
    // Upper & lower swept floating shadow-jet wing blades
    mb.addBox(1.38, 0.22, 0.14, obsidian, {
      pos: [side * 1.24, 2.36, -0.36],
      rot: [0.14, -side * 0.34, side * 0.48],
      emissive: phantomEm * 0.6,
    });
    mb.addBox(1.42, 0.10, 0.11, neonCrimson, {
      pos: [side * 1.32, 2.48, -0.40],
      rot: [0.14, -side * 0.34, side * 0.50],
      emissive: 1.0,
    });
    mb.addBox(1.22, 0.16, 0.12, violetPlate, {
      pos: [side * 1.18, 1.88, -0.42],
      rot: [0.10, -side * 0.30, side * 0.18],
      emissive: 0.92,
    });
    mb.addBox(0.92, 0.10, 0.10, neonCrimson, {
      pos: [side * 1.02, 1.48, -0.44],
      rot: [0.08, -side * 0.26, -side * 0.12],
      emissive: 0.96,
    });
  }

  // 4. Colossal Right-Hand Twin-Edge Plasma Scythe (held angled forward-right)
  const sx = 0.96;
  mb.addCylinder(0.065, 0.065, 3.05, 8, 'y', obsidian, {
    pos: [sx, 1.85, 0.48],
    rot: [0.36, 0, -0.14],
    emissive: phantomEm * 0.5,
  });
  mb.addCylinder(0.09, 0.09, 0.34, 8, 'y', bladeSilver, {
    pos: [sx - 0.14, 2.98, 0.92],
    rot: [0.36, 0, -0.14],
  });
  // Primary sweeping crimson-violet crescent plasma scythe blade
  mb.addBox(0.14, 0.42, 1.38, bladeSilver, {
    pos: [sx - 0.18, 3.12, 1.56],
    rot: [0.16, 0.06, -0.14],
  });
  mb.addBox(0.10, 0.28, 1.62, neonCrimson, {
    pos: [sx - 0.19, 2.96, 1.72],
    rot: [0.22, 0.06, -0.14],
    emissive: 1.0,
  });
  mb.addBox(0.09, 0.22, 0.96, violetPlate, {
    pos: [sx - 0.22, 2.66, 2.34],
    rot: [0.68, 0.06, -0.14],
    emissive: 1.0,
  });
  // Rear counter-spike on scythe pommel
  mb.addBox(0.10, 0.18, 0.56, neonCrimson, {
    pos: [sx - 0.12, 3.16, 0.62],
    rot: [-0.25, 0, -0.14],
    emissive: 0.95,
  });

  // Twin vertical rift halo behind head/shoulders
  mb.addHoop(1.18, 0.055, 22, 'yz', neonCrimson, { pos: [0, 2.42, -0.58], rot: [0, Math.PI / 2, 0], emissive: 1.0 });
  mb.addHoop(0.84, 0.042, 18, 'yz', violetPlate, { pos: [0, 2.42, -0.52], rot: [0, Math.PI / 2, 0], emissive: 1.0 });

  // 5. HOODED CYBER-REAPER HELM CRIT WEAKPOINT centered EXACTLY at spec.headOffsetY (2.54)
  mb.addCylinder(0.16, 0.19, 0.20, 8, 'y', obsidian, { pos: [0, 2.28, 0] });
  mb.addBox(0.56, 0.58, 0.60, obsidian, { pos: [0, spec.headOffsetY, 0], emissive: phantomEm * 0.6 });
  mb.addBox(0.60, 0.18, 0.64, violetPlate, { pos: [0, spec.headOffsetY + 0.24, -0.02], emissive: 0.85 });
  // Glowing neon-crimson X-visor assassin mask
  mb.addBox(0.46, 0.14, 0.10, neonCrimson, { pos: [0, spec.headOffsetY + 0.04, 0.30], emissive: 1.0 });
  mb.addBox(0.16, 0.28, 0.10, neonCrimson, { pos: [0, spec.headOffsetY - 0.04, 0.30], emissive: 1.0 });
  // Twin swept cyber-reaper horns
  mb.addBox(0.11, 0.48, 0.14, neonCrimson, {
    pos: [-0.30, spec.headOffsetY + 0.44, -0.04],
    rot: [-0.22, 0, 0.34],
    emissive: 1.0,
  });
  mb.addBox(0.11, 0.48, 0.14, neonCrimson, {
    pos: [0.30, spec.headOffsetY + 0.44, -0.04],
    rot: [-0.22, 0, -0.34],
    emissive: 1.0,
  });

  if (hasShieldRing) {
    mb.addHoop(1.42, 0.055, 24, 'xz', SHIELD_CYAN, { pos: [0, 1.72, 0], emissive: 1.0 });
  }

  return mb.build();
}

export function buildSupplyCrateMesh(): BuiltMesh {
  const mb = new MeshBuilder();
  mb.addBox(1.28, 1.06, 1.28, [0.2, 0.25, 0.34], { pos: [0, 0.53, 0] });
  mb.addBox(1.34, 0.18, 1.34, ARMOR_YELLOW, { pos: [0, 0.96, 0] });
  mb.addBox(1.34, 0.16, 1.34, DARK_STEEL, { pos: [0, 0.12, 0] });
  // Glowing cyan supply emblem on all 4 sides
  mb.addBox(0.56, 0.32, 1.32, SHIELD_CYAN, { pos: [0, 0.54, 0], emissive: 0.95 });
  mb.addBox(1.32, 0.32, 0.56, SHIELD_CYAN, { pos: [0, 0.54, 0], emissive: 0.95 });
  return mb.build();
}

export function buildDashMineMesh(): BuiltMesh {
  const mb = new MeshBuilder();
  mb.addCylinder(0.42, 0.5, 0.22, 10, 'y', DARK_STEEL, { pos: [0, 0.11, 0] });
  mb.addOctahedron(0.2, CRIT_HOT, { pos: [0, 0.28, 0], emissive: 1.0 });
  mb.addHoop(0.54, 0.03, 14, 'xz', CRIT_GOLD, { pos: [0, 0.16, 0], emissive: 1.0 });
  return mb.build();
}

export function buildProjectileMesh(color: Vec3 = [1.0, 0.45, 0.22]): BuiltMesh {
  const mb = new MeshBuilder();
  mb.addOctahedron(0.24, color, { emissive: 1.0 });
  return mb.build();
}

/**
 * Octagonal dark-steel Kairos grav-lift jump pad with glowing cyan upward chevron rings.
 */
export function buildJumpPadMesh(): BuiltMesh {
  const mb = new MeshBuilder();

  // Heavy octagonal armored base + inner emitter deck
  mb.addCylinder(1.38, 1.54, 0.24, 8, 'y', DARK_STEEL, { pos: [0, 0.12, 0] });
  mb.addCylinder(1.06, 1.18, 0.12, 8, 'y', GUNMETAL, { pos: [0, 0.28, 0] });

  // 4 corner amber industrial anchor clamps
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    mb.addBox(0.42, 0.28, 0.24, ARMOR_AMBER, {
      pos: [Math.cos(a) * 1.28, 0.18, Math.sin(a) * 1.28],
      rot: [0, -a, 0],
    });
  }

  // Glowing cyan grav-lift core disc + tiered upward chevron hoops
  mb.addCylinder(0.62, 0.72, 0.08, 8, 'y', SHIELD_CYAN, { pos: [0, 0.34, 0], emissive: 1.0 });
  mb.addHoop(1.14, 0.055, 8, 'xz', SHIELD_CYAN, { pos: [0, 0.36, 0], emissive: 1.0 });
  mb.addHoop(0.84, 0.045, 8, 'xz', [0.42, 0.96, 1.0], { pos: [0, 0.56, 0], emissive: 1.0 });
  mb.addHoop(0.52, 0.036, 8, 'xz', CRIT_GOLD, { pos: [0, 0.76, 0], emissive: 1.0 });
  return mb.build();
}

/**
 * Faceted floating cyan-gold octahedral temporal shield pylon with outer orbital hoops.
 */
export function buildBossCrystalMesh(): BuiltMesh {
  const mb = new MeshBuilder();
  const brightCyan: Vec3 = [0.35, 0.94, 1.0];

  // Central faceted octahedron + upper/lower crystalline spires
  mb.addOctahedron(0.66, SHIELD_CYAN, { pos: [0, 0, 0], emissive: 1.0 });
  mb.addCylinder(0.06, 0.38, 0.72, 6, 'y', brightCyan, { pos: [0, 0.64, 0], emissive: 1.0 });
  mb.addCylinder(0.38, 0.06, 0.72, 6, 'y', brightCyan, { pos: [0, -0.64, 0], emissive: 1.0 });

  // Equatorial dark-steel containment collar & golden cross clamps
  mb.addCylinder(0.54, 0.54, 0.18, 6, 'y', DARK_STEEL, { pos: [0, 0, 0] });
  mb.addBox(1.16, 0.14, 0.14, CRIT_GOLD, { pos: [0, 0, 0] });
  mb.addBox(0.14, 0.14, 1.16, CRIT_GOLD, { pos: [0, 0, 0] });

  // Outer golden & cyan orbital energy hoops
  mb.addHoop(0.98, 0.05, 16, 'xz', CRIT_GOLD, { pos: [0, 0, 0], rot: [0.42, 0, 0.24], emissive: 1.0 });
  mb.addHoop(0.84, 0.04, 14, 'yz', SHIELD_CYAN, { pos: [0, 0, 0], rot: [0, 0.35, 0.38], emissive: 1.0 });
  return mb.build();
}

/**
 * Sleek 3D curved crescent energy blade wave oriented forward along +Z (blade arc in XZ plane).
 */
export function buildSwordWaveMesh(): BuiltMesh {
  const mb = new MeshBuilder();
  const razorWhiteCyan: Vec3 = [0.76, 0.98, 1.0];
  const riftMagenta: Vec3 = [1.0, 0.22, 0.56];
  const trailViolet: Vec3 = [0.78, 0.26, 1.0];

  const segCount = 7;
  const maxAngle = 1.06;
  const outerR = 1.18;
  const midR = 1.02;
  const innerR = 0.86;

  for (let i = 0; i < segCount; i++) {
    const t = (i / (segCount - 1)) * 2 - 1; // -1..+1
    const a = t * maxAngle;
    const taper = Math.max(0.32, Math.cos(a * 1.08));

    // Leading hot cyan-white razor edge
    mb.addChamferBeamX(0.44, 0.11 * taper, 0.22 * taper, 0.032, razorWhiteCyan, {
      pos: [Math.sin(a) * outerR, 0, Math.cos(a) * outerR - outerR * 0.62],
      rot: [0, a, 0],
      emissive: 1.0,
    });

    // Mid comic-ink crimson-magenta spine (captures silhouette outline & crisp creases)
    mb.addChamferBeamX(0.4, 0.15 * taper, 0.2 * taper, 0.04, riftMagenta, {
      pos: [Math.sin(a) * midR, 0, Math.cos(a) * midR - outerR * 0.62],
      rot: [0, a, 0],
      emissive: 0.42,
    });

    // Trailing glowing violet plasma wake
    if (Math.abs(t) < 0.85) {
      mb.addBox(0.34, 0.075 * taper, 0.16 * taper, trailViolet, {
        pos: [Math.sin(a) * innerR, 0, Math.cos(a) * innerR - outerR * 0.62],
        rot: [0, a, 0],
        emissive: 1.0,
      });
    }
  }

  // Sharp swept horn tips on both wings
  for (const side of [-1, 1] as const) {
    const tipA = side * (maxAngle + 0.1);
    mb.addOctahedron(0.11, razorWhiteCyan, {
      pos: [Math.sin(tipA) * outerR, 0, Math.cos(tipA) * outerR - outerR * 0.62],
      emissive: 1.0,
    });
  }

  return mb.build();
}

/**
 * Heavy Kairos comic-ink base emitter + twin side pylon posts (width = 4.8m, height = 2.8m)
 * framing TITAN's translucent hexagonal Aegis shield wall in local XY plane (x in [-2.4, 2.4], y in [0, 2.8]).
 */
export function buildBarrierFrameMesh(): BuiltMesh {
  const mb = new MeshBuilder();

  // Heavy base emitter beam spanning width = 4.8m
  mb.addBox(5.04, 0.24, 0.44, DARK_STEEL, { pos: [0, 0.12, 0] });
  mb.addBox(4.7, 0.1, 0.48, CRIT_GOLD, { pos: [0, 0.18, 0], emissive: 0.95 });
  // Central emitter core housing
  mb.addBox(0.92, 0.34, 0.56, ORDER_SLATE, { pos: [0, 0.17, 0] });
  mb.addBox(0.56, 0.18, 0.6, SHIELD_CYAN, { pos: [0, 0.2, 0], emissive: 1.0 });

  // Twin armored side pylon posts at x = +/-2.46m rising to height = 2.8m+
  for (const side of [-1, 1] as const) {
    const px = side * 2.46;
    mb.addBox(0.42, 0.38, 0.54, GUNMETAL, { pos: [px, 0.19, 0] });
    mb.addBox(0.24, 2.76, 0.28, ORDER_SLATE, { pos: [px, 1.44, 0] });
    mb.addBox(0.32, 0.36, 0.36, CRIT_GOLD, { pos: [px, 1.44, 0] });
    mb.addBox(0.34, 0.28, 0.38, ARMOR_AMBER, { pos: [px, 2.74, 0] });
    // Glowing inner cyan emitter strip facing the shield field
    mb.addBox(0.08, 2.52, 0.12, SHIELD_CYAN, { pos: [side * 2.34, 1.44, 0], emissive: 1.0 });
    // Top emitter crystal horn
    mb.addOctahedron(0.16, CRIT_GOLD, { pos: [px, 2.98, 0], emissive: 1.0 });
  }

  // Sleek top projector crossbar at y = 2.82m (keeps full sightline open across y = 0.24..2.74m)
  mb.addBox(4.84, 0.14, 0.2, DARK_STEEL, { pos: [0, 2.82, 0] });
  mb.addBox(4.4, 0.06, 0.24, CRIT_GOLD, { pos: [0, 2.79, 0], emissive: 1.0 });
  return mb.build();
}

/**
 * Multi-layered glowing core octahedron + twin orbital plasma rings for Norfleet energy orbs.
 */
export function buildEnergyOrbMesh(color: Vec3): BuiltMesh {
  const mb = new MeshBuilder();
  const hotCore: Vec3 = [
    Math.min(1, color[0] * 0.5 + 0.52),
    Math.min(1, color[1] * 0.5 + 0.52),
    Math.min(1, color[2] * 0.5 + 0.52),
  ];

  // Hot white-tinted plasma inner core + rotated outer elemental crystal shell
  mb.addOctahedron(0.34, hotCore, { pos: [0, 0, 0], emissive: 1.0 });
  mb.addOctahedron(0.46, color, { pos: [0, 0, 0], rot: [Math.PI / 4, Math.PI / 4, 0], emissive: 0.95 });
  // Compact comic-ink equatorial plasma containment collar (adds crisp crease lines & rim depth)
  mb.addHoop(0.5, 0.032, 10, 'xz', DARK_STEEL, { pos: [0, 0, 0], emissive: 0.25 });

  // Twin tilted orbital energy rings
  mb.addHoop(0.62, 0.045, 14, 'xz', color, { pos: [0, 0, 0], rot: [0.35, 0, 0.25], emissive: 1.0 });
  mb.addHoop(0.56, 0.038, 14, 'yz', hotCore, { pos: [0, 0, 0], rot: [-0.3, 0.4, 0], emissive: 1.0 });
  return mb.build();
}

/**
 * Interceptable Archon homing missile oriented nose-forward along +Z.
 */
export function buildMissileMesh(): BuiltMesh {
  const mb = new MeshBuilder();
  const flameOrange: Vec3 = [1.0, 0.52, 0.12];

  // Sleek dark-steel rocket fuselage + crimson warhead collar
  mb.addCylinder(0.14, 0.14, 0.96, 8, 'z', DARK_STEEL, { pos: [0, 0, 0] });
  mb.addCylinder(0.16, 0.16, 0.18, 8, 'z', ARCHON_CRIMSON, { pos: [0, 0, 0.24] });

  // Glowing tapered orange nosecone (+Z)
  mb.addCylinder(0.03, 0.15, 0.36, 8, 'z', flameOrange, { pos: [0, 0, 0.64], emissive: 1.0 });

  // 4 Cruciform tail stabilizer fins (-Z)
  mb.addBox(0.56, 0.05, 0.26, CRIT_GOLD, { pos: [0, 0, -0.36] });
  mb.addBox(0.05, 0.56, 0.26, CRIT_GOLD, { pos: [0, 0, -0.36] });

  // Blazing thruster exhaust core
  mb.addOctahedron(0.14, flameOrange, { pos: [0, 0, -0.58], emissive: 1.0 });
  return mb.build();
}

/**
 * Faceted tactical grenade canister with equatorial glowing core band and comic armor ribs.
 */
export function buildGrenadeMesh(color: Vec3): BuiltMesh {
  const mb = new MeshBuilder();

  // Faceted octagonal canister core + armored top/bottom end caps
  mb.addCylinder(0.2, 0.2, 0.36, 8, 'y', DARK_STEEL, { pos: [0, 0, 0] });
  mb.addCylinder(0.16, 0.21, 0.1, 8, 'y', GUNMETAL, { pos: [0, 0.22, 0] });
  mb.addCylinder(0.21, 0.16, 0.1, 8, 'y', GUNMETAL, { pos: [0, -0.22, 0] });

  // Glowing equatorial mod ring
  mb.addCylinder(0.225, 0.225, 0.12, 8, 'y', color, { pos: [0, 0, 0], emissive: 1.0 });

  // 4 Vertical comic-ink reinforcement ribs
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    mb.addBox(0.05, 0.38, 0.05, DARK_STEEL, { pos: [Math.cos(a) * 0.21, 0, Math.sin(a) * 0.21] });
  }

  // Glowing detonator beacon on top
  mb.addOctahedron(0.09, color, { pos: [0, 0.32, 0], emissive: 1.0 });
  return mb.build();
}

/**
 * Floating octagonal cyan-gold BL4 Grapple Anchor target beacon ring + glowing core.
 */
export function buildGrappleAnchorMesh(): BuiltMesh {
  const mb = new MeshBuilder();

  // Outer armored dark-steel octagonal anchor ring + 4 golden grapple clamps
  mb.addHoop(0.74, 0.085, 8, 'xz', DARK_STEEL, { pos: [0, 0, 0] });
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    mb.addBox(0.24, 0.22, 0.24, CRIT_GOLD, {
      pos: [Math.cos(a) * 0.74, 0, Math.sin(a) * 0.74],
      rot: [0, -a, 0],
    });
  }

  // Inner glowing cyan target beacon hoop + orbital vertical ring + golden core crystal
  mb.addHoop(0.56, 0.052, 8, 'xz', SHIELD_CYAN, { pos: [0, 0, 0], emissive: 1.0 });
  mb.addHoop(0.46, 0.038, 12, 'yz', SHIELD_CYAN, { pos: [0, 0, 0], rot: [0, Math.PI / 4, 0], emissive: 1.0 });
  mb.addOctahedron(0.26, CRIT_GOLD, { pos: [0, 0, 0], emissive: 1.0 });
  return mb.build();
}

/**
 * Towering double-ring Kairos Vault Gate portal frame with glowing cyan/gold pillars (grounded at y = 0).
 */
export function buildVaultPortalMesh(): BuiltMesh {
  const mb = new MeshBuilder();

  // Stepped octagonal Vault Gate base pedestal
  mb.addCylinder(2.35, 2.6, 0.26, 8, 'y', DARK_STEEL, { pos: [0, 0.13, 0] });
  mb.addCylinder(1.95, 2.1, 0.12, 8, 'y', CRIT_GOLD, { pos: [0, 0.3, 0], emissive: 0.85 });

  // Twin heavy Vault Gate flanking pillars at x = +/-2.18m
  for (const side of [-1, 1] as const) {
    const px = side * 2.18;
    mb.addBox(0.68, 0.56, 0.76, GUNMETAL, { pos: [px, 0.42, 0] });
    mb.addBox(0.46, 3.85, 0.52, ORDER_SLATE, { pos: [px, 2.38, 0] });
    mb.addBox(0.56, 0.42, 0.62, CRIT_GOLD, { pos: [px, 1.5, 0] });
    mb.addBox(0.56, 0.42, 0.62, CRIT_GOLD, { pos: [px, 3.4, 0] });
    mb.addBox(0.14, 3.55, 0.58, SHIELD_CYAN, { pos: [side * 1.94, 2.4, 0], emissive: 1.0 });
    mb.addOctahedron(0.28, CRIT_GOLD, { pos: [px, 4.58, 0], emissive: 1.0 });
  }

  // Towering concentric double-ring Kairos Portal Arch in XY plane (facing +/-Z)
  mb.addHoop(2.32, 0.16, 20, 'yz', ORDER_SLATE, { pos: [0, 2.65, 0], rot: [0, Math.PI / 2, 0] });
  mb.addHoop(2.02, 0.095, 20, 'yz', CRIT_GOLD, { pos: [0, 2.65, 0], rot: [0, Math.PI / 2, 0], emissive: 1.0 });
  mb.addHoop(1.72, 0.075, 20, 'yz', SHIELD_CYAN, { pos: [0, 2.65, 0], rot: [0, Math.PI / 2, 0], emissive: 1.0 });

  // Apex Kairos Vault Arch emblem crystal
  mb.addBox(0.84, 0.44, 0.48, DARK_STEEL, { pos: [0, 5.05, 0] });
  mb.addOctahedron(0.36, SHIELD_CYAN, { pos: [0, 5.45, 0], emissive: 1.0 });
  return mb.build();
}

/**
 * Chunky BL4 Moxxi arcade Slot Machine cabinet with 3 glowing reel blocks and side pull lever.
 */
export function buildSlotMachineMesh(): BuiltMesh {
  const mb = new MeshBuilder();

  // Heavy lower arcade base + front coin tray lip
  mb.addBox(1.52, 0.92, 1.02, DARK_STEEL, { pos: [0, 0.46, 0] });
  mb.addBox(1.36, 0.22, 0.34, ARMOR_AMBER, { pos: [0, 0.88, 0.58] });

  // Main Moxxi magenta-gold upper cabinet body
  mb.addBox(1.44, 1.32, 0.86, MOXXI_MAGENTA, { pos: [0, 1.56, -0.04] });
  mb.addBox(1.52, 0.16, 0.94, CRIT_GOLD, { pos: [0, 2.24, -0.04] });
  mb.addBox(1.52, 0.14, 0.94, CRIT_GOLD, { pos: [0, 0.94, -0.02] });

  // Recessed dark display frame + 3 glowing gold/cyan/red reel blocks (+Z front face)
  mb.addBox(1.24, 0.62, 0.14, DARK_STEEL, { pos: [0, 1.58, 0.38] });
  mb.addBox(0.3, 0.44, 0.12, CRIT_GOLD, { pos: [-0.36, 1.58, 0.44], emissive: 1.0 });
  mb.addBox(0.3, 0.44, 0.12, SHIELD_CYAN, { pos: [0, 1.58, 0.44], emissive: 1.0 });
  mb.addBox(0.3, 0.44, 0.12, FLESH_RED, { pos: [0.36, 1.58, 0.44], emissive: 1.0 });

  // Neon Moxxi top marquee crown & glowing diamond crest
  mb.addBox(1.18, 0.38, 0.46, DARK_STEEL, { pos: [0, 2.48, -0.04] });
  mb.addBox(0.96, 0.22, 0.5, CRIT_GOLD, { pos: [0, 2.48, -0.02], emissive: 1.0 });
  mb.addOctahedron(0.24, MOXXI_MAGENTA, { pos: [0, 2.86, -0.02], emissive: 1.0 });

  // Chunky right-side pull lever (+X side)
  mb.addCylinder(0.14, 0.14, 0.18, 8, 'x', GUNMETAL, { pos: [0.8, 1.44, 0.04] });
  mb.addCylinder(0.05, 0.05, 0.78, 8, 'y', ORDER_WHITE, { pos: [0.9, 1.76, 0.12], rot: [0.22, 0, -0.14] });
  mb.addOctahedron(0.16, FLESH_RED, { pos: [0.95, 2.16, 0.2], emissive: 1.0 });
  return mb.build();
}

/**
 * Industrial Marcus Weapon Forge upgrade kiosk with glowing plasma anvil and holographic blueprint display.
 */
export function buildUpgradeStationMesh(): BuiltMesh {
  const mb = new MeshBuilder();

  // Heavy industrial workbench chassis + hazard amber front bumper
  mb.addBox(1.78, 1.06, 1.12, DARK_STEEL, { pos: [0, 0.53, 0] });
  mb.addBox(1.86, 0.2, 1.18, ARMOR_YELLOW, { pos: [0, 0.14, 0] });
  mb.addBox(1.84, 0.14, 1.18, GUNMETAL, { pos: [0, 1.06, 0] });

  // Glowing front plasma forge anvil seated on counter
  mb.addBox(0.92, 0.26, 0.52, GUNMETAL, { pos: [0, 1.24, 0.18] });
  mb.addBox(1.12, 0.18, 0.46, ORDER_SLATE, { pos: [0, 1.44, 0.18] });
  mb.addBox(0.96, 0.08, 0.52, ARMOR_AMBER, { pos: [0, 1.38, 0.18], emissive: 1.0 });

  // Rear armored tech backboard + flanking side gantry struts
  mb.addBox(1.74, 1.48, 0.28, ORDER_SLATE, { pos: [0, 1.84, -0.42] });
  mb.addBox(0.24, 1.62, 0.44, GUNMETAL, { pos: [-0.82, 1.88, -0.34] });
  mb.addBox(0.24, 1.62, 0.44, GUNMETAL, { pos: [0.82, 1.88, -0.34] });
  mb.addBox(1.86, 0.18, 0.54, ARMOR_YELLOW, { pos: [0, 2.66, -0.24] });

  // Glowing holographic weapon blueprint display bars on backboard
  mb.addBox(1.32, 0.78, 0.12, DARK_STEEL, { pos: [0, 1.96, -0.24] });
  mb.addBox(1.06, 0.16, 0.1, SHIELD_CYAN, { pos: [0, 2.1, -0.16], emissive: 1.0 });
  mb.addBox(0.76, 0.12, 0.1, CRIT_GOLD, { pos: [-0.14, 1.88, -0.16], emissive: 1.0 });
  mb.addBox(0.42, 0.12, 0.1, SHIELD_CYAN, { pos: [0.28, 1.72, -0.16], emissive: 1.0 });

  // Overhead plasma forge scanner light
  mb.addBox(1.18, 0.08, 0.14, SHIELD_CYAN, { pos: [0, 2.54, 0.02], emissive: 1.0 });
  return mb.build();
}

/**
 * Gleaming golden faceted octagonal Vault coin with raised center diamond emblem (centered at origin).
 */
export function buildVaultCoinMesh(): BuiltMesh {
  const mb = new MeshBuilder();
  const coinHighlight: Vec3 = [1.0, 0.94, 0.54];
  const coinCore: Vec3 = [1.0, 0.98, 0.78];

  // Beveled octagonal golden outer rim & recessed face body (emissive <= 0.65 preserves comic creases)
  mb.addCylinder(0.32, 0.32, 0.074, 8, 'z', ARMOR_AMBER, { pos: [0, 0, 0], emissive: 0.34 });
  mb.addCylinder(0.255, 0.255, 0.098, 8, 'z', CRIT_GOLD, { pos: [0, 0, 0], emissive: 0.56 });

  // 4 cardinal rim milled notches for high-contrast mid-air spinning strobe readability
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    mb.addBox(0.068, 0.068, 0.088, DARK_STEEL, {
      pos: [Math.cos(a) * 0.295, Math.sin(a) * 0.295, 0],
      rot: [0, 0, a],
      emissive: 0.12,
    });
  }

  // Raised Vault diamond emblem on both front (+Z) & back (-Z) coin faces
  mb.addBox(0.185, 0.185, 0.124, coinHighlight, {
    pos: [0, 0, 0],
    rot: [0, 0, Math.PI / 4],
    emissive: 0.95,
  });
  // Glowing central Vault arch jewel & outer gleam hoop
  mb.addOctahedron(0.115, coinCore, { pos: [0, 0, 0], emissive: 1.0 });
  mb.addHoop(0.22, 0.02, 8, 'yz', coinHighlight, {
    pos: [0, 0, 0.054],
    rot: [0, Math.PI / 2, 0],
    emissive: 1.0,
  });
  mb.addHoop(0.22, 0.02, 8, 'yz', coinHighlight, {
    pos: [0, 0, -0.054],
    rot: [0, Math.PI / 2, 0],
    emissive: 1.0,
  });
  return mb.build();
}

/**
 * Towering violet-obsidian 3D Rift Obelisk with floating crystalline core & stepped base plinth (grounded at y = 0).
 */
export function buildRiftPylonMesh(): BuiltMesh {
  const mb = new MeshBuilder();

  // Stepped hexagonal obsidian plinth base
  mb.addCylinder(0.96, 1.14, 0.34, 6, 'y', ARCHON_OBSIDIAN, { pos: [0, 0.17, 0] });
  mb.addCylinder(0.76, 0.88, 0.24, 6, 'y', WEAVER_SLATE, { pos: [0, 0.46, 0] });
  mb.addHoop(0.92, 0.05, 6, 'xz', WEAVER_MAGENTA, { pos: [0, 0.35, 0], emissive: 1.0 });

  // Lower tapered obelisk pedestal
  mb.addCylinder(0.42, 0.62, 0.92, 6, 'y', ARCHON_OBSIDIAN, { pos: [0, 1.02, 0] });
  mb.addCylinder(0.48, 0.48, 0.14, 6, 'y', DRONE_PURPLE, { pos: [0, 1.48, 0], emissive: 0.9 });

  // 4 armored obsidian containment ribs framing the central floating crystal chamber
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    mb.addBox(0.24, 2.28, 0.34, ARCHON_OBSIDIAN, {
      pos: [ca * 0.56, 2.34, sa * 0.56],
      rot: [0, -a, 0],
    });
    mb.addBox(0.28, 0.24, 0.38, WEAVER_SLATE, {
      pos: [ca * 0.6, 2.34, sa * 0.6],
      rot: [0, -a, 0],
    });
    // Glowing inner violet conduit facing the floating rift core
    mb.addBox(0.1, 1.92, 0.12, WEAVER_MAGENTA, {
      pos: [ca * 0.41, 2.34, sa * 0.41],
      rot: [0, -a, 0],
      emissive: 1.0,
    });
  }

  // Floating Rift Crystalline Core & orbiting arcane hoops inside open chamber (y = 2.34)
  mb.addOctahedron(0.46, WEAVER_MAGENTA, { pos: [0, 2.34, 0], emissive: 1.0 });
  mb.addOctahedron(0.28, SHIELD_CYAN, {
    pos: [0, 2.34, 0],
    rot: [Math.PI / 4, Math.PI / 4, 0],
    emissive: 1.0,
  });
  mb.addHoop(0.76, 0.044, 12, 'xz', DRONE_PURPLE, {
    pos: [0, 2.34, 0],
    rot: [0.34, 0, 0.26],
    emissive: 1.0,
  });
  mb.addHoop(0.68, 0.036, 12, 'yz', SHIELD_CYAN, {
    pos: [0, 2.34, 0],
    rot: [0, 0.42, -0.32],
    emissive: 1.0,
  });

  // Upper tapered obelisk cap & apex rift spire (y = 3.38..4.58)
  mb.addCylinder(0.56, 0.64, 0.22, 6, 'y', WEAVER_SLATE, { pos: [0, 3.48, 0] });
  mb.addCylinder(0.1, 0.54, 0.88, 6, 'y', ARCHON_OBSIDIAN, { pos: [0, 4.02, 0] });
  mb.addOctahedron(0.24, WEAVER_MAGENTA, { pos: [0, 4.58, 0], emissive: 1.0 });
  return mb.build();
}

/**
 * Distinct 3D Challenge Altar meshes (grounded at y = 0):
 * - 'mountain': Cyan crystal monolith rising from stepped alpine-slate plinth.
 * - 'blood': Crimson obsidian sacrificial chalice monolith with floating blood-heart core.
 */
export function buildShrineMesh(kind: ShrineKind): BuiltMesh {
  const mb = new MeshBuilder();

  if (kind === 'mountain') {
    const iceCyan: Vec3 = [0.38, 0.95, 1.0];

    // Stepped hexagonal alpine-slate altar base + golden Vault trim
    mb.addCylinder(0.86, 1.02, 0.3, 6, 'y', ORDER_SLATE, { pos: [0, 0.15, 0] });
    mb.addCylinder(0.68, 0.78, 0.28, 6, 'y', DARK_STEEL, { pos: [0, 0.44, 0] });
    mb.addHoop(0.78, 0.044, 6, 'xz', CRIT_GOLD, { pos: [0, 0.32, 0], emissive: 0.9 });

    // Central tapered mountain monolith + flanking sculpted white-slate spurs
    mb.addCylinder(0.22, 0.48, 1.54, 6, 'y', ORDER_SLATE, { pos: [0, 1.32, 0] });
    mb.addBox(0.34, 1.46, 0.32, ORDER_WHITE, { pos: [-0.46, 1.24, 0], rot: [0, 0, 0.18] });
    mb.addBox(0.34, 1.46, 0.32, ORDER_WHITE, { pos: [0.46, 1.24, 0], rot: [0, 0, -0.18] });
    mb.addBox(0.24, 0.92, 0.36, GUNMETAL, { pos: [0, 1.05, 0.24], rot: [0.16, 0, 0] });

    // Glowing cyan crystal summit & angled secondary ice spikes
    mb.addCylinder(0.05, 0.3, 1.24, 6, 'y', SHIELD_CYAN, { pos: [0, 2.48, 0], emissive: 1.0 });
    mb.addCylinder(0.04, 0.16, 0.78, 6, 'y', iceCyan, {
      pos: [-0.46, 2.08, 0.06],
      rot: [0, 0, 0.26],
      emissive: 1.0,
    });
    mb.addCylinder(0.04, 0.16, 0.78, 6, 'y', iceCyan, {
      pos: [0.46, 2.08, -0.06],
      rot: [0, 0, -0.26],
      emissive: 1.0,
    });

    // Golden peak diamond crest & vertical cyan halo ring
    mb.addOctahedron(0.24, CRIT_GOLD, { pos: [0, 3.24, 0], emissive: 1.0 });
    mb.addHoop(0.58, 0.036, 12, 'yz', SHIELD_CYAN, {
      pos: [0, 2.44, 0],
      rot: [0, Math.PI / 2, 0],
      emissive: 1.0,
    });
    return mb.build();
  }

  // 'blood': Crimson obsidian sacrificial chalice monolith
  mb.addCylinder(0.88, 1.04, 0.3, 8, 'y', ARCHON_OBSIDIAN, { pos: [0, 0.15, 0] });
  mb.addCylinder(0.68, 0.8, 0.28, 8, 'y', DARK_STEEL, { pos: [0, 0.44, 0] });
  mb.addHoop(0.8, 0.048, 8, 'xz', ARCHON_CRIMSON, { pos: [0, 0.32, 0], emissive: 1.0 });

  // Sculpted chalice stem + crimson collar + flared obsidian bowl
  mb.addCylinder(0.24, 0.38, 0.96, 8, 'y', ARCHON_OBSIDIAN, { pos: [0, 1.06, 0] });
  mb.addCylinder(0.33, 0.33, 0.16, 8, 'y', ARCHON_CRIMSON, { pos: [0, 1.12, 0], emissive: 0.9 });
  mb.addCylinder(0.68, 0.28, 0.56, 8, 'y', ARCHON_OBSIDIAN, { pos: [0, 1.78, 0] });

  // 4 angular obsidian sacrifice horns curving up from chalice rim
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    mb.addBox(0.16, 0.84, 0.18, ARCHON_OBSIDIAN, {
      pos: [Math.cos(a) * 0.64, 2.24, Math.sin(a) * 0.64],
      rot: [0, -a, -0.22],
    });
  }

  // Glowing crimson altar basin + levitating blood-crystal core & gold accent
  mb.addCylinder(0.56, 0.42, 0.12, 8, 'y', ARCHON_CRIMSON, { pos: [0, 2.04, 0], emissive: 1.0 });
  mb.addOctahedron(0.34, ARCHON_CRIMSON, { pos: [0, 2.66, 0], emissive: 1.0 });
  mb.addOctahedron(0.18, CRIT_GOLD, {
    pos: [0, 2.66, 0],
    rot: [Math.PI / 4, Math.PI / 4, 0],
    emissive: 1.0,
  });
  mb.addHoop(0.62, 0.04, 14, 'xz', ARCHON_CRIMSON, {
    pos: [0, 2.66, 0],
    rot: [0.35, 0, -0.25],
    emissive: 1.0,
  });
  return mb.build();
}

/**
 * V10 Mode Objective Node 3D procedural cel-shaded meshes (grounded at y = 0, positive signed volume):
 * - 'sky-core': Floating cyan-gold Sky Archipelago anti-grav energy core crystal pylon.
 * - 'train-engine': Industrial crimson-amber armored locomotive fusion reactor engine core.
 * - 'extract-pod': Sleek Kairos white/gold orbital escape drop-pod capsule with emerald-cyan beacon.
 * - 'finish-gate': Towering open Neon-Kairos golden-cyan speedrun Finish Gate Arch.
 */
export function buildObjectiveNodeMesh(
  kind: 'sky-core' | 'train-engine' | 'extract-pod' | 'finish-gate' | 'checkpoint' | 'delve-gate'
): BuiltMesh {
  if (kind === 'delve-gate') {
    return buildDelveGateMesh();
  }
  const mb = new MeshBuilder();

  if (kind === 'checkpoint') {
    const cpCyan: Vec3 = [0.0, 0.92, 1.0];
    const cpEmerald: Vec3 = [0.14, 1.0, 0.58];
    // Low-profile octagonal checkpoint pad (zero sightline obstruction!)
    mb.addCylinder(1.08, 1.24, 0.14, 8, 'y', DARK_STEEL, { pos: [0, 0.07, 0] });
    mb.addHoop(1.12, 0.045, 8, 'xz', cpCyan, { pos: [0, 0.15, 0], emissive: 1.0 });
    mb.addHoop(0.58, 0.036, 8, 'xz', cpEmerald, { pos: [0, 0.15, 0], emissive: 1.0 });
    // Sleek flanking holographic gate posts at x = +/- 1.45m (wide open 2.9m lane!)
    for (const side of [-1, 1] as const) {
      mb.addBox(0.24, 1.25, 0.24, ORDER_SLATE, { pos: [side * 1.45, 0.62, 0] });
      mb.addBox(0.12, 0.88, 0.28, cpCyan, { pos: [side * 1.45, 0.72, 0], emissive: 1.0 });
      mb.addOctahedron(0.18, cpEmerald, { pos: [side * 1.45, 1.45, 0], emissive: 1.0 });
    }
    return mb.build();
  }

  if (kind === 'sky-core') {
    const brightCyan: Vec3 = [0.32, 0.96, 1.0];

    // Stepped hexagonal floating sky-stone & Order pedestal base
    mb.addCylinder(0.96, 1.14, 0.34, 6, 'y', ORDER_SLATE, { pos: [0, 0.17, 0] });
    mb.addCylinder(0.74, 0.86, 0.28, 6, 'y', ORDER_WHITE, { pos: [0, 0.48, 0] });
    mb.addHoop(0.92, 0.052, 6, 'xz', SHIELD_CYAN, { pos: [0, 0.36, 0], emissive: 1.0 });

    // 4 sculpted golden-white containment cradle arms rising around the crystal chamber
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + Math.PI / 4;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      mb.addBox(0.22, 2.15, 0.28, ORDER_WHITE, {
        pos: [ca * 0.68, 1.85, sa * 0.68],
        rot: [0, -a, 0],
      });
      mb.addBox(0.28, 0.34, 0.34, CRIT_GOLD, {
        pos: [ca * 0.72, 2.86, sa * 0.72],
        rot: [0, -a, 0],
      });
      mb.addBox(0.1, 1.75, 0.12, SHIELD_CYAN, {
        pos: [ca * 0.54, 1.85, sa * 0.54],
        rot: [0, -a, 0],
        emissive: 1.0,
      });
    }

    // Large glowing sky-cyan crystalline core & twin tilted orbital energy rings
    mb.addOctahedron(0.62, SHIELD_CYAN, { pos: [0, 2.02, 0], emissive: 1.0 });
    mb.addOctahedron(0.36, brightCyan, {
      pos: [0, 2.02, 0],
      rot: [Math.PI / 4, Math.PI / 4, 0],
      emissive: 1.0,
    });
    mb.addHoop(1.04, 0.055, 16, 'xz', CRIT_GOLD, {
      pos: [0, 2.02, 0],
      rot: [0.36, 0, 0.24],
      emissive: 1.0,
    });
    mb.addHoop(0.88, 0.045, 14, 'yz', brightCyan, {
      pos: [0, 2.02, 0],
      rot: [0, 0.38, -0.34],
      emissive: 1.0,
    });

    // Floating apex crystal spire
    mb.addCylinder(0.06, 0.34, 0.88, 6, 'y', SHIELD_CYAN, { pos: [0, 3.52, 0], emissive: 1.0 });
    mb.addOctahedron(0.2, CRIT_GOLD, { pos: [0, 4.12, 0], emissive: 1.0 });
    return mb.build();
  }

  if (kind === 'train-engine') {
    const furnaceOrange: Vec3 = [1.0, 0.42, 0.12];
    const furnaceHot: Vec3 = [1.0, 0.82, 0.24];

    // Heavy armored locomotive engine foundation plinth
    mb.addBox(2.45, 0.62, 2.45, DARK_STEEL, { pos: [0, 0.31, 0] });
    mb.addBox(2.6, 0.18, 2.6, ARMOR_AMBER, { pos: [0, 0.68, 0] });

    // Central pressurized crimson-amber fusion reactor drum
    mb.addCylinder(0.84, 0.88, 2.15, 10, 'y', DARK_STEEL, { pos: [0, 1.82, 0] });
    mb.addCylinder(0.92, 0.92, 0.42, 10, 'y', furnaceOrange, { pos: [0, 1.48, 0], emissive: 1.0 });
    mb.addCylinder(0.92, 0.92, 0.42, 10, 'y', ARCHON_CRIMSON, { pos: [0, 2.16, 0], emissive: 1.0 });

    // 4 heavy angled iron turbine piston struts & copper exhaust manifolds
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + Math.PI / 4;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      mb.addBox(0.36, 2.1, 0.42, GUNMETAL, {
        pos: [ca * 1.08, 1.72, sa * 1.08],
        rot: [0, -a, 0],
      });
      mb.addCylinder(0.14, 0.14, 0.95, 8, 'y', ARMOR_AMBER, {
        pos: [ca * 1.24, 2.75, sa * 1.24],
      });
      mb.addOctahedron(0.16, furnaceHot, {
        pos: [ca * 1.24, 3.3, sa * 1.24],
        emissive: 1.0,
      });
    }

    // Reactor dome cap & glowing danger core beacon crown
    mb.addCylinder(0.56, 0.86, 0.48, 10, 'y', DARK_STEEL, { pos: [0, 3.12, 0] });
    mb.addHoop(1.16, 0.06, 16, 'xz', furnaceOrange, { pos: [0, 1.82, 0], emissive: 1.0 });
    mb.addOctahedron(0.42, furnaceHot, { pos: [0, 3.68, 0], emissive: 1.0 });
    return mb.build();
  }

  if (kind === 'extract-pod') {
    const emeraldGlow: Vec3 = [0.12, 0.98, 0.56];

    // Octagonal armored drop-pod landing pad & 4 splayed shock-absorber landing struts
    mb.addCylinder(1.38, 1.56, 0.24, 8, 'y', DARK_STEEL, { pos: [0, 0.12, 0] });
    mb.addHoop(1.42, 0.055, 8, 'xz', emeraldGlow, { pos: [0, 0.26, 0], emissive: 1.0 });
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + Math.PI / 4;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      mb.addBox(0.28, 1.15, 0.34, GUNMETAL, {
        pos: [ca * 1.05, 0.72, sa * 1.05],
        rot: [0, -a, -0.34],
      });
    }

    // Aerodynamic white-gold Kairos orbital escape capsule hull
    mb.addCylinder(0.92, 1.04, 1.65, 8, 'y', ORDER_WHITE, { pos: [0, 1.48, 0] });
    mb.addCylinder(0.42, 0.92, 0.76, 8, 'y', ORDER_SLATE, { pos: [0, 2.68, 0] });
    mb.addCylinder(0.98, 0.98, 0.2, 8, 'y', CRIT_GOLD, { pos: [0, 1.05, 0] });
    mb.addCylinder(0.96, 0.96, 0.16, 8, 'y', CRIT_GOLD, { pos: [0, 2.26, 0] });

    // Glowing emerald-cyan extraction hatch viewport & twin side retro-thrusters
    mb.addBox(0.76, 0.92, 0.26, emeraldGlow, { pos: [0, 1.64, 0.92], emissive: 1.0 });
    mb.addBox(0.76, 0.92, 0.26, emeraldGlow, { pos: [0, 1.64, -0.92], emissive: 1.0 });
    for (const side of [-1, 1] as const) {
      mb.addCylinder(0.24, 0.3, 0.88, 8, 'y', GUNMETAL, { pos: [side * 1.12, 1.56, 0] });
      mb.addOctahedron(0.18, SHIELD_CYAN, { pos: [side * 1.12, 1.06, 0], emissive: 1.0 });
    }

    // Tall orbital extraction transmitter mast & glowing emerald-gold beacon rings
    mb.addCylinder(0.08, 0.12, 0.95, 8, 'y', DARK_STEEL, { pos: [0, 3.48, 0] });
    mb.addHoop(0.68, 0.045, 14, 'xz', emeraldGlow, { pos: [0, 3.55, 0], emissive: 1.0 });
    mb.addOctahedron(0.28, CRIT_GOLD, { pos: [0, 4.08, 0], emissive: 1.0 });
    return mb.build();
  }

  // 'finish-gate': Towering open golden-cyan Neon Speedrun Finish Gate Arch (open pass-through at x = [-1.6..1.6])
  mb.addBox(4.8, 0.2, 1.18, DARK_STEEL, { pos: [0, 0.1, 0] });
  mb.addBox(4.3, 0.08, 1.24, CRIT_GOLD, { pos: [0, 0.22, 0], emissive: 0.95 });

  // Twin sleek angled golden-white arch pylons framing open pass-through
  for (const side of [-1, 1] as const) {
    const px = side * 2.02;
    mb.addBox(0.66, 0.56, 0.96, ORDER_SLATE, { pos: [px, 0.42, 0] });
    mb.addBox(0.44, 3.85, 0.62, ORDER_WHITE, { pos: [px, 2.34, 0] });
    mb.addBox(0.56, 0.36, 0.72, CRIT_GOLD, { pos: [px, 1.45, 0] });
    mb.addBox(0.56, 0.36, 0.72, CRIT_GOLD, { pos: [px, 3.25, 0] });
    // Glowing inner pass-through guide strips
    mb.addBox(0.14, 3.7, 0.68, SHIELD_CYAN, { pos: [side * 1.76, 2.32, 0], emissive: 1.0 });
    // Crown pylon energy spires
    mb.addOctahedron(0.28, CRIT_GOLD, { pos: [px, 4.6, 0], emissive: 1.0 });
  }

  // Sweeping overhead golden-cyan Finish Gate arch lintel (clears y = 4.05m for flying/jumping pass-through!)
  mb.addBox(4.95, 0.48, 0.74, ORDER_SLATE, { pos: [0, 4.38, 0] });
  mb.addBox(4.4, 0.2, 0.82, CRIT_GOLD, { pos: [0, 4.38, 0], emissive: 1.0 });
  mb.addBox(2.4, 0.16, 0.84, SHIELD_CYAN, { pos: [0, 4.66, 0], emissive: 1.0 });
  // Iconic apex V-finial crystal
  mb.addOctahedron(0.4, CRIT_GOLD, { pos: [0, 5.18, 0], emissive: 1.0 });
  return mb.build();
}

/**
 * Cel-shaded desert canyon terracotta mesa/rock spire + industrial rail pylon for rushing Train Heist parallax.
 * Grounded at y = 0, rises ~22m tall so flanking desert mesas loom dramatically past the 220 km/h express!
 */
export function buildDesertSpireMesh(): BuiltMesh {
  const mb = new MeshBuilder();
  const mesaBase: Vec3 = [0.62, 0.31, 0.17];
  const mesaMid: Vec3 = [0.78, 0.44, 0.22];
  const mesaCap: Vec3 = [0.88, 0.56, 0.28];
  const mesaShadow: Vec3 = [0.46, 0.23, 0.14];
  const pylonIron: Vec3 = [0.18, 0.17, 0.2];

  // Layered stepped terracotta desert sandstone mesa spire (3 stacked frustums + flat cap + flanking rock buttress)
  mb.addCylinder(4.1, 5.8, 7.6, 7, 'y', mesaBase, { pos: [0, 3.8, 0] });
  mb.addCylinder(2.9, 4.2, 6.8, 7, 'y', mesaMid, { pos: [0.35, 10.6, -0.25] });
  mb.addCylinder(2.1, 3.0, 5.4, 7, 'y', mesaCap, { pos: [0.15, 16.4, -0.15] });
  mb.addCylinder(2.45, 2.25, 1.35, 7, 'y', mesaMid, { pos: [0.15, 19.65, -0.15] });

  // Secondary craggy desert rock shoulder buttress for asymmetric Borderlands canyon silhouette
  mb.addCylinder(1.6, 3.4, 11.2, 6, 'y', mesaShadow, { pos: [-3.4, 5.6, 1.8] });
  mb.addCylinder(1.2, 2.2, 7.4, 6, 'y', mesaBase, { pos: [3.2, 3.7, -1.6] });

  // Trackside industrial steel rail telegraph/catenary pylon perched beside the spire
  mb.addBox(0.95, 18.6, 0.95, pylonIron, { pos: [-5.6, 9.3, -1.2] });
  mb.addBox(1.28, 1.1, 1.28, ARMOR_AMBER, { pos: [-5.6, 14.5, -1.2] });
  mb.addBox(4.2, 0.44, 0.48, pylonIron, { pos: [-4.4, 17.6, -1.2] });
  mb.addOctahedron(0.45, CRIT_GOLD, { pos: [-2.4, 17.95, -1.2], emissive: 1.0 });
  return mb.build({ creaseMinDot: 0.35 });
}
