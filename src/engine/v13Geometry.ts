import { ENEMY_SPECS, type TesseractPartKind } from '../game/types';
import type { Vec3 } from './math3d';
import { MeshBuilder, type BuiltMesh } from './meshBuilder';

const DARK_OBSIDIAN: Vec3 = [0.12, 0.13, 0.18];
const CHROME_SLATE: Vec3 = [0.24, 0.28, 0.36];
const CORE_GOLD: Vec3 = [1.0, 0.78, 0.14];
const CORE_HOT: Vec3 = [1.0, 0.24, 0.38];
const SHIELD_CYAN: Vec3 = [0.0, 0.88, 1.0];
const LASER_CRIMSON: Vec3 = [1.0, 0.22, 0.32];
const MISSILE_AMBER: Vec3 = [1.0, 0.56, 0.12];
const GRAVITY_VIOLET: Vec3 = [0.74, 0.36, 1.0];
const EMERALD_GEM: Vec3 = [0.18, 0.96, 0.58];
const GOLD_GEM: Vec3 = [1.0, 0.82, 0.16];

/**
 * Modular Boss Central Core: MATRIX TESSERACT // 魔方矩阵
 * Outward-normal solid mesh (computeSignedVolume > 0), head/core centered at ENEMY_SPECS.tesseract.headOffsetY.
 */
export function buildTesseractCoreMesh(): BuiltMesh {
  const mb = new MeshBuilder();
  const cy = ENEMY_SPECS.tesseract.headOffsetY;

  // Inner blazing octahedral core weakpoint
  mb.addOctahedron(0.86, CORE_HOT, { pos: [0, cy, 0], emissive: 1.0 });
  mb.addOctahedron(0.56, CORE_GOLD, { pos: [0, cy, 0.36], emissive: 1.0 });

  // Outer gyroscopic obsidian containment cage & twin energy hoops
  mb.addBox(1.42, 0.22, 1.42, DARK_OBSIDIAN, { pos: [0, cy + 0.78, 0] });
  mb.addBox(1.42, 0.22, 1.42, DARK_OBSIDIAN, { pos: [0, cy - 0.78, 0] });
  mb.addBox(0.24, 1.56, 0.24, CHROME_SLATE, { pos: [-0.62, cy, -0.62] });
  mb.addBox(0.24, 1.56, 0.24, CHROME_SLATE, { pos: [0.62, cy, -0.62] });
  mb.addBox(0.24, 1.56, 0.24, CHROME_SLATE, { pos: [-0.62, cy, 0.62] });
  mb.addBox(0.24, 1.56, 0.24, CHROME_SLATE, { pos: [0.62, cy, 0.62] });
  mb.addHoop(1.24, 0.068, 20, 'xz', CORE_GOLD, { pos: [0, cy, 0], emissive: 1.0 });
  mb.addHoop(1.36, 0.06, 20, 'yz', CORE_HOT, { pos: [0, cy, 0], rot: [0, Math.PI / 4, 0], emissive: 0.96 });

  // Lower stabilizer spire
  mb.addCylinder(0.48, 0.14, 0.95, 8, 'y', DARK_OBSIDIAN, { pos: [0, cy - 1.38, 0] });
  mb.addHoop(0.56, 0.05, 14, 'xz', SHIELD_CYAN, { pos: [0, cy - 1.15, 0], emissive: 0.95 });

  return mb.build();
}

/**
 * Destructible armor cube module orbiting Matrix Tesseract (uniform scale, signed volume > 0).
 */
export function buildTesseractPartMesh(kind: TesseractPartKind): BuiltMesh {
  const mb = new MeshBuilder();
  const accent: Vec3 =
    kind === 'shield'
      ? SHIELD_CYAN
      : kind === 'laser'
        ? LASER_CRIMSON
        : kind === 'missile'
          ? MISSILE_AMBER
          : GRAVITY_VIOLET;

  // Armored outer cube shell
  mb.addBox(0.92, 0.92, 0.92, DARK_OBSIDIAN, { pos: [0, 0, 0] });
  mb.addBox(0.76, 0.76, 0.98, CHROME_SLATE, { pos: [0, 0, 0] });
  mb.addBox(0.98, 0.76, 0.76, CHROME_SLATE, { pos: [0, 0, 0] });
  mb.addBox(0.76, 0.98, 0.76, CHROME_SLATE, { pos: [0, 0, 0] });

  // Glowing role-specific emblem strips & protruding emitter core
  mb.addBox(0.46, 0.46, 1.04, accent, { pos: [0, 0, 0], emissive: 1.0 });
  mb.addBox(1.04, 0.46, 0.46, accent, { pos: [0, 0, 0], emissive: 1.0 });
  mb.addBox(0.46, 1.04, 0.46, accent, { pos: [0, 0, 0], emissive: 1.0 });

  if (kind === 'shield') {
    mb.addHoop(0.68, 0.055, 14, 'xz', SHIELD_CYAN, { pos: [0, 0, 0], emissive: 1.0 });
  } else if (kind === 'laser') {
    mb.addCylinder(0.18, 0.14, 0.52, 8, 'z', LASER_CRIMSON, { pos: [0, 0, 0.56], emissive: 1.0 });
  } else if (kind === 'missile') {
    mb.addBox(0.24, 0.24, 0.34, MISSILE_AMBER, { pos: [-0.26, 0.26, 0.48], emissive: 0.95 });
    mb.addBox(0.24, 0.24, 0.34, MISSILE_AMBER, { pos: [0.26, 0.26, 0.48], emissive: 0.95 });
  } else {
    mb.addOctahedron(0.32, GRAVITY_VIOLET, { pos: [0, 0.62, 0], emissive: 1.0 });
  }

  return mb.build();
}

/**
 * Red Delve Deeper Gate for Extraction Delve mode (positive signed volume).
 */
export function buildDelveGateMesh(): BuiltMesh {
  const mb = new MeshBuilder();
  // Heavy crimson portal pillars & arch
  mb.addBox(3.4, 0.36, 1.5, DARK_OBSIDIAN, { pos: [0, 0.18, 0] });
  mb.addBox(0.56, 3.6, 0.72, DARK_OBSIDIAN, { pos: [-1.45, 2.0, 0] });
  mb.addBox(0.56, 3.6, 0.72, DARK_OBSIDIAN, { pos: [1.45, 2.0, 0] });
  mb.addBox(3.55, 0.58, 0.84, DARK_OBSIDIAN, { pos: [0, 3.85, 0] });
  // Emissive crimson chevron strips + floating central delve diamond
  mb.addBox(0.18, 3.2, 0.8, LASER_CRIMSON, { pos: [-1.45, 2.0, 0], emissive: 1.0 });
  mb.addBox(0.18, 3.2, 0.8, LASER_CRIMSON, { pos: [1.45, 2.0, 0], emissive: 1.0 });
  mb.addBox(3.1, 0.2, 0.9, CORE_GOLD, { pos: [0, 3.85, 0], emissive: 0.96 });
  mb.addHoop(1.18, 0.08, 18, 'yz', LASER_CRIMSON, { pos: [0, 2.0, 0], rot: [0, Math.PI / 2, 0], emissive: 1.0 });
  mb.addOctahedron(0.46, CORE_HOT, { pos: [0, 2.0, 0], emissive: 1.0 });
  return mb.build();
}

/**
 * Faceted magnetic XP gem for Horde Bonk 3D (green regular vs gold merged mega-gem).
 */
export function buildXpGemMesh(isGold: boolean): BuiltMesh {
  const mb = new MeshBuilder();
  const col = isGold ? GOLD_GEM : EMERALD_GEM;
  const r = isGold ? 0.38 : 0.24;
  mb.addOctahedron(r, col, { pos: [0, r + 0.12, 0], emissive: 1.0 });
  if (isGold) {
    mb.addHoop(0.46, 0.045, 12, 'xz', CORE_GOLD, { pos: [0, r + 0.12, 0], emissive: 1.0 });
  }
  return mb.build();
}

/**
 * Orbiting phase blade sub-weapon for Horde Bonk 3D.
 */
export function buildOrbitalBladeMesh(): BuiltMesh {
  const mb = new MeshBuilder();
  mb.addBox(0.12, 0.08, 0.95, DARK_OBSIDIAN, { pos: [0, 0, -0.1] });
  mb.addBox(0.22, 0.06, 0.72, SHIELD_CYAN, { pos: [0, 0, 0.28], emissive: 1.0 });
  mb.addOctahedron(0.16, CORE_GOLD, { pos: [0, 0, 0.66], emissive: 1.0 });
  return mb.build();
}

/**
 * Autonomous hover turret drone sub-weapon for Horde Bonk 3D.
 */
export function buildAutoDroneMesh(): BuiltMesh {
  const mb = new MeshBuilder();
  mb.addOctahedron(0.26, CORE_GOLD, { pos: [0, 0, 0], emissive: 1.0 });
  mb.addHoop(0.38, 0.045, 12, 'xz', DARK_OBSIDIAN, { pos: [0, 0, 0] });
  mb.addCylinder(0.08, 0.08, 0.42, 8, 'z', SHIELD_CYAN, { pos: [0, -0.06, 0.32], emissive: 1.0 });
  return mb.build();
}
