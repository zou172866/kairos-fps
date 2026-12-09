import type { Vec3 } from './math3d';
import { MeshBuilder, type BuiltMesh } from './meshBuilder';

// V13.1 Hunter VH-04 // Weilong (嘉豪) Stylized Comic-Ink Operator Palette
const JACKET_CHARCOAL: Vec3 = [0.125, 0.148, 0.198]; // #202632 dark tactical jacket
const ARMOR_SLATE: Vec3 = [0.225, 0.27, 0.345]; // #394558 beveled chest rig & shoulder plates
const PANTS_DARK: Vec3 = [0.16, 0.18, 0.228]; // #292E3A tactical cargo trousers
const BOOT_OBS: Vec3 = [0.095, 0.11, 0.145]; // #181C25 heavy armored boots
const LEATHER_WARM: Vec3 = [0.45, 0.365, 0.295]; // #735D4B warm leather gloves & holsters (matches 1P hands)
const LEATHER_SUEDE: Vec3 = [0.56, 0.46, 0.375]; // #8F7560 knuckle & strap accents
const LEATHER_DARK: Vec3 = [0.26, 0.205, 0.17]; // #42342B inner palm & wrist straps
const JET_EMERALD: Vec3 = [0.13, 0.9, 0.54]; // #22E58A signature Weilong propulsion jet accents
const VISOR_CYAN: Vec3 = [0.24, 0.91, 1.0]; // #3DE8FF tactical helmet visor & cuff LED
const AWM_OLIVE: Vec3 = [0.18, 0.31, 0.22]; // #2E4F38 signature olive AWM stock slung on back
const AWM_STEEL: Vec3 = [0.135, 0.155, 0.195]; // #222732 fluted sniper barrel & optic

/**
 * V13.1 Articulated Weilong (嘉豪) Torso + Dual-Nozzle Emerald Jet Thruster Pack + Slung AWM Sniper.
 * Pivot at pelvis/hip center [0, 0, 0] (world y ~ 0.88m above ground); faces local -Z (+X right, +Y up).
 * Strictly outward-wound closed volumes (computeSignedVolume > 0).
 */
export function buildJiahaoTorsoMesh(): BuiltMesh {
  const mb = new MeshBuilder();

  // 1. Tactical pelvis & utility belt with emerald VH-04 buckle
  mb.addBox(0.38, 0.16, 0.24, PANTS_DARK, { pos: [0, 0.03, 0] });
  mb.addBox(0.41, 0.075, 0.265, LEATHER_DARK, { pos: [0, 0.1, 0] });
  mb.addBox(0.1, 0.065, 0.04, JET_EMERALD, { pos: [0, 0.1, -0.14], emissive: 0.92 });
  // Side tactical waist pouches
  mb.addBox(0.08, 0.11, 0.11, ARMOR_SLATE, { pos: [-0.22, 0.08, 0.01] });
  mb.addBox(0.08, 0.11, 0.11, ARMOR_SLATE, { pos: [0.22, 0.08, 0.01] });

  // 2. Sculpted athletic V-taper tactical jacket torso (y = +0.10 .. +0.58)
  mb.addTaperedLimb([0, 0.1, 0], [0, 0.56, -0.01], 0.18, 0.125, 0.245, 0.145, JACKET_CHARCOAL, {
    upHint: [0, 0, 1],
    cap0: 0.02,
    cap1: 0.03,
    segments: 8,
  });
  // Layered ballistic chest plate (front -Z) + diagonal sling strap + emerald VH-04 chest bar
  mb.addBox(0.36, 0.3, 0.09, ARMOR_SLATE, { pos: [0, 0.37, -0.12] });
  mb.addBox(0.24, 0.14, 0.06, JACKET_CHARCOAL, { pos: [0, 0.43, -0.155] });
  mb.addBox(0.18, 0.036, 0.04, JET_EMERALD, { pos: [0, 0.44, -0.175], emissive: 0.96 });
  mb.addBox(0.07, 0.48, 0.31, LEATHER_SUEDE, { pos: [0.02, 0.34, 0], rot: [0, 0, -0.52] });
  // High tactical collar & sculpted sloped shoulder pauldrons
  mb.addCylinder(0.115, 0.125, 0.09, 10, 'y', ARMOR_SLATE, { pos: [0, 0.565, -0.005] });
  mb.addBox(0.14, 0.11, 0.22, ARMOR_SLATE, { pos: [-0.255, 0.51, 0], rot: [0, 0, 0.22] });
  mb.addBox(0.14, 0.11, 0.22, ARMOR_SLATE, { pos: [0.255, 0.51, 0], rot: [0, 0, -0.22] });
  mb.addBox(0.15, 0.028, 0.16, JET_EMERALD, { pos: [-0.265, 0.56, 0], rot: [0, 0, 0.22], emissive: 0.9 });
  mb.addBox(0.15, 0.028, 0.16, JET_EMERALD, { pos: [0.265, 0.56, 0], rot: [0, 0, -0.22], emissive: 0.9 });

  // 3. Signature Weilong Dual-Nozzle Emerald Jet Thruster Backpack (back +Z)
  mb.addBox(0.32, 0.36, 0.16, ARMOR_SLATE, { pos: [0, 0.36, 0.2] });
  mb.addBox(0.22, 0.26, 0.12, JACKET_CHARCOAL, { pos: [0, 0.37, 0.26] });
  mb.addBox(0.12, 0.22, 0.04, JET_EMERALD, { pos: [0, 0.37, 0.32], emissive: 0.95 });
  // Twin angled thruster nozzles + glowing booster rings
  mb.addCylinder(0.052, 0.072, 0.16, 10, 'y', BOOT_OBS, { pos: [-0.11, 0.17, 0.24], rot: [0.26, 0, 0.12] });
  mb.addCylinder(0.052, 0.072, 0.16, 10, 'y', BOOT_OBS, { pos: [0.11, 0.17, 0.24], rot: [0.26, 0, -0.12] });
  mb.addHoop(0.07, 0.016, 12, 'xz', JET_EMERALD, {
    pos: [-0.12, 0.1, 0.26],
    rot: [0.26, 0, 0.12],
    emissive: 1.0,
  });
  mb.addHoop(0.07, 0.016, 12, 'xz', JET_EMERALD, {
    pos: [0.12, 0.1, 0.26],
    rot: [0.26, 0, -0.12],
    emissive: 1.0,
  });

  // 4. Iconic Slung AWM Sniper Rifle strapped diagonally across backpack (+Z, instantly recognizable from behind!)
  const awmRot: Vec3 = [0, 0, 0.62];
  mb.addBox(0.07, 0.62, 0.09, AWM_OLIVE, { pos: [-0.02, 0.36, 0.34], rot: awmRot });
  mb.addCylinder(0.024, 0.028, 0.68, 8, 'y', AWM_STEEL, { pos: [-0.25, 0.65, 0.34], rot: awmRot });
  mb.addBox(0.055, 0.24, 0.06, AWM_STEEL, { pos: [-0.07, 0.45, 0.41], rot: awmRot }); // high-power optic
  mb.addBox(0.03, 0.26, 0.03, JET_EMERALD, { pos: [-0.05, 0.4, 0.37], rot: awmRot, emissive: 0.85 });

  return mb.build({ creaseMinDot: 0.54 });
}

/**
 * V13.1 Articulated Weilong (嘉豪) Tactical Helmet & Glowing Visor Head.
 * Pivot at neck base [0, 0, 0] (attached to torso [0, 0.58, 0]); faces local -Z.
 */
export function buildJiahaoHeadMesh(): BuiltMesh {
  const mb = new MeshBuilder();

  // Neck column
  mb.addCylinder(0.068, 0.078, 0.11, 8, 'y', JACKET_CHARCOAL, { pos: [0, 0.05, 0] });
  // Lower jaw & tactical respirator mask
  mb.addBox(0.21, 0.12, 0.23, BOOT_OBS, { pos: [0, 0.145, -0.015] });
  mb.addBox(0.11, 0.065, 0.05, ARMOR_SLATE, { pos: [0, 0.135, -0.13] });
  // Sculpted tactical helmet dome & crown crest
  mb.addTaperedLimb([0, 0.14, 0.005], [0, 0.34, 0.005], 0.128, 0.138, 0.105, 0.115, ARMOR_SLATE, {
    upHint: [0, 0, 1],
    cap0: 0.02,
    cap1: 0.032,
    segments: 10,
  });
  mb.addBox(0.07, 0.05, 0.24, JACKET_CHARCOAL, { pos: [0, 0.355, 0.005] });
  mb.addBox(0.032, 0.022, 0.16, JET_EMERALD, { pos: [0, 0.375, -0.01], emissive: 0.95 });
  // Glowing wrap-around cyan-emerald tactical visor on front (-Z)
  mb.addBox(0.225, 0.078, 0.065, VISOR_CYAN, { pos: [0, 0.225, -0.12], emissive: 1.0 });
  mb.addBox(0.24, 0.026, 0.08, JACKET_CHARCOAL, { pos: [0, 0.272, -0.112] }); // brow brim
  // Side tactical comms headsets
  mb.addCylinder(0.052, 0.052, 0.045, 8, 'x', BOOT_OBS, { pos: [-0.14, 0.21, 0.01] });
  mb.addCylinder(0.052, 0.052, 0.045, 8, 'x', BOOT_OBS, { pos: [0.14, 0.21, 0.01] });
  mb.addBox(0.018, 0.03, 0.03, JET_EMERALD, { pos: [-0.165, 0.21, 0.01], emissive: 0.95 });
  mb.addBox(0.018, 0.03, 0.03, JET_EMERALD, { pos: [0.165, 0.21, 0.01], emissive: 0.95 });

  return mb.build({ creaseMinDot: 0.54 });
}

/**
 * V13.1 Articulated Weilong Upper Leg (Thigh) extending from hip pivot [0,0,0] to knee [0,-0.44,0].
 */
export function buildJiahaoLegUpperMesh(): BuiltMesh {
  const mb = new MeshBuilder();

  mb.addTaperedLimb([0, 0.02, 0], [0, -0.44, 0], 0.102, 0.108, 0.082, 0.086, PANTS_DARK, {
    upHint: [0, 0, 1],
    cap0: 0.03,
    cap1: 0.03,
    segments: 8,
  });
  // Sculpted thigh armor band & knee guard on front (-Z)
  mb.addBox(0.15, 0.11, 0.15, ARMOR_SLATE, { pos: [0, -0.2, -0.015] });
  mb.addBox(0.135, 0.11, 0.06, ARMOR_SLATE, { pos: [0, -0.42, -0.075] });

  return mb.build({ creaseMinDot: 0.54 });
}

/**
 * V13.1 Articulated Weilong Lower Leg (Shin + Jump-Boost Boot) from knee pivot [0,0,0] to sole y = -0.44.
 */
export function buildJiahaoLegLowerMesh(): BuiltMesh {
  const mb = new MeshBuilder();

  mb.addTaperedLimb([0, 0.01, 0], [0, -0.36, 0.01], 0.08, 0.084, 0.066, 0.07, PANTS_DARK, {
    upHint: [0, 0, 1],
    cap0: 0.025,
    cap1: 0.02,
    segments: 8,
  });
  // Armored shin greave & rugged forward-pointing (-Z) jump boot with emerald heel thruster accent
  mb.addBox(0.11, 0.22, 0.055, ARMOR_SLATE, { pos: [0, -0.18, -0.062] });
  mb.addBox(0.145, 0.11, 0.25, BOOT_OBS, { pos: [0, -0.385, -0.048] });
  mb.addBox(0.155, 0.034, 0.27, ARMOR_SLATE, { pos: [0, -0.425, -0.05] });
  mb.addBox(0.08, 0.032, 0.032, JET_EMERALD, { pos: [0, -0.37, 0.085], emissive: 0.95 });

  return mb.build({ creaseMinDot: 0.54 });
}

/**
 * V13.1 Articulated Weilong Upper Arm extending from shoulder pivot [0,0,0] to elbow [0,-0.32,0].
 */
export function buildJiahaoUpperArmMesh(): BuiltMesh {
  const mb = new MeshBuilder();

  mb.addTaperedLimb([0, 0.02, 0], [0, -0.32, 0], 0.082, 0.084, 0.068, 0.07, JACKET_CHARCOAL, {
    upHint: [0, 0, 1],
    cap0: 0.032,
    cap1: 0.028,
    segments: 8,
  });
  mb.addBox(0.125, 0.085, 0.125, ARMOR_SLATE, { pos: [0, -0.14, 0] });

  return mb.build({ creaseMinDot: 0.54 });
}

/**
 * V13.1 Articulated Weilong Forearm + Tactical Cuff + Warm Leather Glove extending from elbow [0,0,0]
 * to gloved hand palm center [0,-0.33,0].
 */
export function buildJiahaoForearmGloveMesh(): BuiltMesh {
  const mb = new MeshBuilder();

  // Tapered charcoal sleeve -> beveled slate vambrace with hairline cyan LED
  mb.addTaperedLimb([0, 0.015, 0], [0, -0.225, 0], 0.068, 0.07, 0.056, 0.054, ARMOR_SLATE, {
    upHint: [0, 0, 1],
    cap0: 0.024,
    cap1: 0.018,
    segments: 8,
  });
  mb.addBox(0.022, 0.09, 0.022, VISOR_CYAN, { pos: [0, -0.16, 0.058], emissive: 0.95 });
  // Leather wrist strap
  mb.addCylinder(0.058, 0.058, 0.042, 8, 'y', LEATHER_DARK, { pos: [0, -0.235, 0] });
  // Sculpted warm-leather tactical glove palm & articulated clenched/cradling hand silhouette
  mb.addTaperedLimb([0, -0.245, 0], [0, -0.365, -0.015], 0.054, 0.044, 0.062, 0.036, LEATHER_WARM, {
    upHint: [0, 0, 1],
    cap0: 0.018,
    cap1: 0.022,
    segments: 8,
  });
  mb.addBox(0.095, 0.045, 0.05, LEATHER_SUEDE, { pos: [0, -0.34, -0.032] });

  return mb.build({ creaseMinDot: 0.54 });
}
