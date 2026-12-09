import { ELEMENT_TABLE, MANUFACTURER_STYLES, RARITY_TABLE } from '../game/lootGenerator';
import type { WeaponItem } from '../game/types';
import type { Vec3 } from './math3d';
import { MeshBuilder, type BuiltMesh } from './meshBuilder';

export const WEAPON_VM_SCALE_RIFLE = 0.202;
export const WEAPON_VM_SCALE_SIDEARM = 0.212;

export function isScopedOpticWeapon(
  weapon: Pick<WeaponItem, 'isAwm' | 'optic' | 'archetype'> | null | undefined
): boolean {
  if (!weapon) return false;
  return Boolean(weapon.isAwm || weapon.optic === 'thermal' || weapon.archetype === 'rail');
}

export interface WeaponMeshBundle {
  mesh: BuiltMesh;
  muzzleLocalPos: Vec3;
  ejectLocalPos: Vec3;
  /** Local-space emitter aperture for the 3D tactical PEQ laser beam */
  laserEmitterLocalPos: Vec3;
  /** Local-space tip of the short gun-attached laser stub (parallel to +X barrel) */
  laserEndLocalPos: Vec3;
  /** V13.5 Local-space emitter aperture for the rail/under-barrel tactical weapon flashlight (all weapons) */
  flashlightEmitterLocalPos: Vec3;
  /** Optional local-space emitter aperture for Jiahao's tactical strobe flashlight */
  strobeEmitterLocalPos?: Vec3;
  /** Exact local-space Y centerline of the weapon's optic/iron sight picture */
  opticSightY: number;
  /** ADS viewmodel translation [tx, ty, tz] aligning opticSightY directly to screen center (0, 0) */
  adsOffset: Vec3;
}

const DARK_STEEL: Vec3 = [0.14, 0.17, 0.23];
const GUNMETAL: Vec3 = [0.28, 0.33, 0.42];
const LIGHT_ALLOY: Vec3 = [0.68, 0.74, 0.82];
const RUBBER_GRIP: Vec3 = [0.11, 0.13, 0.17];
const COPPER_COIL: Vec3 = [0.88, 0.56, 0.22];
const STRUCTURAL_TRIM_NEUTRAL: Vec3 = [0.46, 0.5, 0.58];

// V12.2 Arctic Warfare Magnum (AWM) tactical palette (90%+ matte olive-drab & charcoal steel, <= 8% emerald lens glint)
const AWM_OLIVE: Vec3 = [0.24, 0.31, 0.22];
const AWM_OLIVE_DARK: Vec3 = [0.17, 0.23, 0.16];
const AWM_CHEEK_PAD: Vec3 = [0.14, 0.16, 0.18];
const AWM_BOLT_STEEL: Vec3 = [0.64, 0.69, 0.75];
const AWM_BRASS: Vec3 = [0.78, 0.62, 0.26];
const AWM_LENS_EMERALD: Vec3 = [0.15, 0.9, 0.65];
const TACTICAL_LASER_GREEN: Vec3 = [0.13, 1.0, 0.54];
const STROBE_LENS_ICE: Vec3 = [0.84, 0.96, 1.0];
const STROBE_LED_CYAN: Vec3 = [0.22, 0.92, 1.0];

/**
 * Modular PEQ-15 / DBAL rail-mounted tactical laser module (closed positive-volume primitives).
 * Mounted on the weapon's -Z (left) rail so it is prominently visible in FPS hip-fire & canted Tactical Stance.
 * Returns the exact local-space laser aperture coordinate along +X.
 */
function addPeqLaserModule(
  mb: MeshBuilder,
  x: number,
  y: number,
  z: number,
  housingCol: Vec3 = DARK_STEEL
): Vec3 {
  // Rail clamp bridge attaching PEQ box cleanly to the left forend rail
  mb.addBox(0.22, 0.064, 0.048, GUNMETAL, { pos: [x - 0.01, y - 0.008, z + 0.036] });
  // Compact chamfered PEQ-15 tactical housing body
  mb.addChamferBeamX(0.34, 0.092, 0.09, 0.018, housingCol, { pos: [x, y, z] });
  // Top mode selector turret & zeroing dial
  mb.addCylinder(0.024, 0.026, 0.032, 8, 'y', GUNMETAL, { pos: [x - 0.04, y + 0.056, z] });
  mb.addBox(0.085, 0.022, 0.052, RUBBER_GRIP, { pos: [x + 0.06, y + 0.052, z] });
  // Side activation pressure-switch rib facing player
  mb.addBox(0.18, 0.03, 0.018, GUNMETAL, { pos: [x - 0.02, y, z - 0.05] });
  // Rear emerald armed indicator LED (-X face visible to FPS shooter)
  mb.addBox(0.016, 0.022, 0.022, TACTICAL_LASER_GREEN, { pos: [x - 0.172, y + 0.018, z], emissive: 1.0 });
  // Front emitter bezel & glowing emerald laser diode lens (+X face)
  mb.addCylinder(0.032, 0.034, 0.048, 10, 'x', GUNMETAL, { pos: [x + 0.172, y, z] });
  mb.addCylinder(0.022, 0.022, 0.018, 8, 'x', TACTICAL_LASER_GREEN, {
    pos: [x + 0.198, y, z],
    emissive: 1.0,
  });
  return [x + 0.21, y, z];
}

/**
 * V13.4 Jiahao-exclusive rail-mounted tactical strobe weapon light on the AWM +Z (right) forend rail,
 * symmetric with the -Z PEQ-15 laser module. All primitives are closed positive-volume meshes.
 * Returns the exact local-space reflector aperture along +X for the 3D strobe beam & glare flare.
 */
function addTacticalStrobeModule(
  mb: MeshBuilder,
  x: number,
  y: number,
  z: number,
  housingCol: Vec3 = DARK_STEEL
): Vec3 {
  // Low-profile offset Picatinny clamp attaching cleanly to the +Z right forend rail
  mb.addBox(0.22, 0.062, 0.052, GUNMETAL, { pos: [x - 0.02, y - 0.01, z - 0.038] });
  // Main anodized cylindrical flashlight battery tube
  mb.addCylinder(0.042, 0.042, 0.34, 10, 'x', housingCol, { pos: [x - 0.01, y, z] });
  // Three machined heat-sink cooling collar fins near the lamp head
  for (let i = 0; i < 3; i++) {
    mb.addCylinder(0.052, 0.052, 0.024, 10, 'x', GUNMETAL, { pos: [x + 0.07 + i * 0.038, y, z] });
  }
  // Rear knurled tail-cap + shooter-facing cool-cyan ready LED (-X face)
  mb.addCylinder(0.044, 0.038, 0.052, 10, 'x', GUNMETAL, { pos: [x - 0.195, y, z] });
  mb.addBox(0.018, 0.022, 0.022, STROBE_LED_CYAN, { pos: [x - 0.222, y + 0.012, z], emissive: 0.96 });
  // Flared tactical strike-bezel reflector cup + crenellated metallic crown (+X face)
  mb.addCylinder(0.058, 0.046, 0.088, 12, 'x', housingCol, { pos: [x + 0.178, y, z] });
  mb.addCylinder(0.062, 0.06, 0.024, 12, 'x', AWM_BOLT_STEEL, { pos: [x + 0.222, y, z] });
  // High-intensity cool-white strobe emitter lens recessed at lamp aperture
  mb.addCylinder(0.046, 0.046, 0.016, 10, 'x', STROBE_LENS_ICE, {
    pos: [x + 0.232, y, z],
    emissive: 1.0,
  });
  return [x + 0.242, y, z];
}

/**
 * V13.5 Compact SureFire-style under-barrel pistol tactical weapon light (closed positive-volume primitives).
 * Mounts cleanly beneath the sidearm dust-cover rail along +X without occluding the laser emitter.
 */
function addPistolWeaponLightModule(
  mb: MeshBuilder,
  x: number,
  y: number,
  z: number,
  housingCol: Vec3 = DARK_STEEL
): Vec3 {
  // Rail clamp saddle + twin rear rocker switches
  mb.addBox(0.24, 0.042, 0.095, GUNMETAL, { pos: [x - 0.02, y + 0.032, z] });
  mb.addBox(0.036, 0.032, 0.128, RUBBER_GRIP, { pos: [x - 0.145, y + 0.008, z] });
  // Compact anodized battery housing + twin side ribs
  mb.addChamferBeamX(0.26, 0.072, 0.086, 0.014, housingCol, { pos: [x, y, z] });
  mb.addBox(0.018, 0.018, 0.02, STROBE_LED_CYAN, { pos: [x - 0.132, y + 0.008, z - 0.026], emissive: 0.92 });
  // Circular flared reflector bezel + glowing cool-white LED lens (+X face)
  mb.addCylinder(0.044, 0.038, 0.078, 10, 'x', GUNMETAL, { pos: [x + 0.155, y, z] });
  mb.addCylinder(0.034, 0.034, 0.014, 10, 'x', STROBE_LENS_ICE, {
    pos: [x + 0.194, y, z],
    emissive: 1.0,
  });
  return [x + 0.205, y, z];
}

// V12.2 Tactical C4 charge palette
const C4_PACK_OLIVE: Vec3 = [0.23, 0.28, 0.21];
const C4_KEYPAD_SLATE: Vec3 = [0.18, 0.21, 0.27];
const C4_LED_RED: Vec3 = [1.0, 0.18, 0.12];
const C4_LED_AMBER: Vec3 = [1.0, 0.44, 0.1];

function mixColor(a: Vec3, b: Vec3, t: number): Vec3 {
  return [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t,
  ];
}

function buildSidearmMesh(
  weapon: WeaponItem,
  bodyCol: Vec3,
  trimCol: Vec3,
  mutedTrim: Vec3,
  elemCol: Vec3,
  rarityCol: Vec3,
  bodyDark: Vec3,
  bodyLight: Vec3
): WeaponMeshBundle {
  const mb = new MeshBuilder();
  const isMaliwan = weapon.manufacturer === 'maliwan';
  const isRevolver =
    weapon.manufacturer === 'jakobs' ||
    weapon.manufacturer === 'ripper' ||
    weapon.manufacturer === 'daedalus';

  // 1. COMPACT HAND-CANNON FRAME (NO rear rifle stock! Stops cleanly at rear grip/hammer tang x = -0.44)
  // Lower dust cover & trigger housing
  mb.addChamferBeamX(0.92, 0.15, 0.20, 0.032, DARK_STEEL, { pos: [0.18, -0.075, 0] });
  // Rear tang & beaver-tail frame cap
  mb.addChamferBeamX(0.32, 0.22, 0.22, 0.04, bodyCol, { pos: [-0.22, 0.055, 0] });
  // Sculpted angled rear hammer / striker spur
  mb.addBox(0.11, 0.13, 0.075, mutedTrim, { pos: [-0.39, 0.145, 0], rot: [0, 0, 0.42] });
  mb.addBox(0.06, 0.045, 0.095, GUNMETAL, { pos: [-0.43, 0.20, 0] });

  // 2. SCULPTED ANGLED PISTOL GRIP & TRIGGER GUARD
  mb.addBox(0.21, 0.50, 0.175, RUBBER_GRIP, { pos: [-0.27, -0.34, 0], rot: [0, 0, -0.32] });
  // Manufacturer colored inlaid grip side scales (clearly visible from -Z camera flank!)
  mb.addBox(0.145, 0.36, 0.198, weapon.manufacturer === 'jakobs' ? [0.46, 0.26, 0.14] : bodyDark, {
    pos: [-0.27, -0.34, 0],
    rot: [0, 0, -0.32],
  });
  mb.addBox(0.055, 0.22, 0.208, mutedTrim, { pos: [-0.25, -0.33, 0], rot: [0, 0, -0.32] });
  // Flared beveled tactical magwell / pommel basepad (Maliwan restrains glowing elemCol strictly to reactor coil <= 10%)
  mb.addBox(0.25, 0.082, 0.21, isMaliwan ? DARK_STEEL : mutedTrim, { pos: [-0.35, -0.57, 0], rot: [0, 0, -0.32] });
  mb.addBox(0.18, 0.035, 0.22, isMaliwan ? trimCol : elemCol, { pos: [-0.36, -0.60, 0], rot: [0, 0, -0.32], emissive: isMaliwan ? 0.65 : 0.92 });

  // Crisp enclosed trigger guard loop + curved metallic trigger
  mb.addBox(0.30, 0.038, 0.095, DARK_STEEL, { pos: [-0.02, -0.295, 0] });
  mb.addBox(0.042, 0.165, 0.095, DARK_STEEL, { pos: [0.13, -0.215, 0] });
  mb.addBox(0.036, 0.115, 0.042, mutedTrim, { pos: [-0.07, -0.205, 0], rot: [0, 0, 0.24] });

  // 3. MID-FRAME ACTION: Fluted 6-Chamber Revolver Cylinder OR Sleek Beveled Sci-Fi Power Slide
  if (isRevolver) {
    // Reinforced revolver top strap & front crane bridge
    mb.addChamferBeamX(0.68, 0.072, 0.21, 0.02, bodyCol, { pos: [0.16, 0.205, 0] });
    mb.addBox(0.12, 0.24, 0.20, bodyDark, { pos: [0.44, 0.06, 0] });
    // Main heavy 6-chamber fluted revolver cylinder
    const cylCol = weapon.manufacturer === 'jakobs' ? COPPER_COIL : GUNMETAL;
    mb.addCylinder(0.152, 0.152, 0.36, 12, 'x', cylCol, { pos: [0.16, 0.055, 0] });
    // 6 radial chamber flutes / glowing elemental chamber strips around cylinder circumference
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
      const cy = 0.055 + Math.cos(a) * 0.138;
      const cz = Math.sin(a) * 0.138;
      mb.addCylinder(0.034, 0.034, 0.33, 6, 'x', i % 2 === 0 ? DARK_STEEL : mutedTrim, {
        pos: [0.16, cy, cz],
      });
    }
    // Glowing elemental cylinder ring collar & crane latch
    mb.addHoop(0.158, 0.017, 12, 'yz', elemCol, { pos: [0.16, 0.055, 0], emissive: 1.0 });
    mb.addBox(0.16, 0.055, 0.04, mutedTrim, { pos: [-0.14, 0.08, -0.125] });
  } else {
    // Sleek beveled sci-fi hand-cannon upper power slide
    mb.addChamferBeamX(0.96, 0.22, 0.23, 0.05, bodyCol, { pos: [0.16, 0.115, 0] });
    mb.addChamferBeamX(0.64, 0.12, 0.255, 0.032, bodyLight, { pos: [0.22, 0.135, 0] });
    // Rear slide serration ribs
    for (let i = 0; i < 4; i++) {
      mb.addBox(0.038, 0.145, 0.258, DARK_STEEL, { pos: [-0.20 + i * 0.07, 0.115, 0] });
    }
    // Right ejection port + glowing left-flank energy charge channel
    mb.addBox(0.20, 0.078, 0.035, RUBBER_GRIP, { pos: [0.18, 0.145, 0.128] });
    if (isMaliwan) {
      // V12.1 Maliwan 2+1 Palette Restraint: deep violet chassis + vivid magenta secondary hoop + compact active element coil (<= 15%)
      mb.addHoop(0.136, 0.015, 12, 'yz', elemCol, { pos: [0.46, 0.095, 0], emissive: 1.0 });
      mb.addHoop(0.122, 0.013, 12, 'yz', trimCol, { pos: [0.24, 0.095, 0], emissive: 0.9 });
    } else if (weapon.manufacturer === 'tediore') {
      mb.addBox(0.28, 0.24, 0.27, mutedTrim, { pos: [0.36, 0.09, 0] });
      mb.addBox(0.18, 0.055, 0.29, elemCol, { pos: [0.36, 0.155, 0], emissive: 1.0 });
    } else {
      // Order sleek prism side bevels
      mb.addBox(0.56, 0.042, 0.275, trimCol, { pos: [0.24, 0.175, 0], emissive: 0.92 });
      mb.addBox(0.46, 0.036, 0.27, elemCol, { pos: [0.28, 0.05, 0], emissive: 0.96 });
    }
  }

  // 4. SHORT HEAVY VENTED BARREL + COMPENSATOR MUZZLE BRAKE + UNDER-BARREL NEON LASER RAIL
  mb.addChamferBeamX(0.76, 0.195, 0.185, 0.045, bodyDark, { pos: [0.84, 0.115, 0] });
  mb.addBox(0.62, 0.045, 0.13, isMaliwan ? GUNMETAL : mutedTrim, { pos: [0.84, 0.215, 0] });
  // 3 heavy barrel cooling vents (Maliwan keeps vents clean gunmetal so 2+1 violet/magenta + <=10% elem core pops)
  for (let i = 0; i < 3; i++) {
    mb.addBox(0.10, 0.058, 0.202, isMaliwan ? GUNMETAL : elemCol, {
      pos: [0.64 + i * 0.18, 0.125, 0],
      emissive: isMaliwan ? 0 : 0.95,
    });
  }
  // Rifled gunmetal barrel bore & crisp ported muzzle brake
  mb.addCylinder(0.056, 0.06, 0.34, 10, 'x', GUNMETAL, { pos: [1.18, 0.115, 0] });
  mb.addChamferBeamX(0.22, 0.165, 0.165, 0.036, DARK_STEEL, { pos: [1.32, 0.115, 0] });
  mb.addBox(0.08, 0.18, 0.175, isMaliwan ? GUNMETAL : mutedTrim, { pos: [1.26, 0.115, 0] });
  mb.addBox(0.045, 0.075, 0.182, isMaliwan ? trimCol : elemCol, { pos: [1.34, 0.115, 0], emissive: 0.85 });

  // Under-barrel tactical laser module + glowing emerald front diode lens & left activation paddle
  mb.addChamferBeamX(0.62, 0.092, 0.135, 0.024, DARK_STEEL, { pos: [0.82, -0.045, 0] });
  mb.addBox(0.52, 0.032, 0.15, isMaliwan ? GUNMETAL : elemCol, {
    pos: [0.82, -0.045, 0],
    emissive: isMaliwan ? 0 : 1.0,
  });
  mb.addBox(0.14, 0.036, 0.022, GUNMETAL, { pos: [0.68, -0.045, -0.08] });
  mb.addBox(0.018, 0.022, 0.022, TACTICAL_LASER_GREEN, { pos: [0.505, -0.045, -0.042], emissive: 1.0 });
  mb.addCylinder(0.034, 0.036, 0.06, 8, 'x', GUNMETAL, { pos: [1.14, -0.045, 0] });
  mb.addCylinder(0.022, 0.022, 0.022, 8, 'x', TACTICAL_LASER_GREEN, { pos: [1.178, -0.045, 0], emissive: 1.0 });

  // 5. TRUE-SIGHTLINE SLIM PISTOL MICRO-OPTIC (ultra-thin bezel, centered cleanly on screen (0,0) during ADS!)
  let opticSightY = 0.285;
  let adsTargetZ = -0.325;
  if (weapon.optic === 'reflex') {
    // Ultra-slim RMR-style micro-reflex frame (shallow depth + razor-thin 0.008 bezel, wide clear aperture)
    mb.addBox(0.15, 0.018, 0.16, DARK_STEEL, { pos: [0.08, 0.241, 0] });
    mb.addBox(0.022, 0.007, 0.022, elemCol, { pos: [0.04, 0.252, 0], emissive: 1.0 });
    mb.addBox(0.036, 0.118, 0.008, bodyLight, { pos: [0.08, 0.309, 0.104] });
    mb.addBox(0.036, 0.118, 0.008, bodyLight, { pos: [0.08, 0.309, -0.104] });
    mb.addBox(0.036, 0.008, 0.216, DARK_STEEL, { pos: [0.08, 0.372, 0] });
    mb.addBox(0.038, 0.008, 0.01, elemCol, { pos: [0.08, 0.372, 0.104], emissive: 1.0 });
    mb.addBox(0.038, 0.008, 0.01, elemCol, { pos: [0.08, 0.372, -0.104], emissive: 1.0 });
    opticSightY = 0.309;
    adsTargetZ = -0.31;
  } else if (weapon.optic === 'vault') {
    // Ultra-slim open-top panoramic Vault micro-holo sight
    mb.addBox(0.17, 0.018, 0.17, DARK_STEEL, { pos: [0.08, 0.242, 0] });
    mb.addBox(0.036, 0.006, 0.088, elemCol, { pos: [0.08, 0.253, 0], emissive: 1.0 });
    mb.addBox(0.038, 0.118, 0.008, DARK_STEEL, { pos: [0.08, 0.31, 0.108] });
    mb.addBox(0.038, 0.118, 0.008, DARK_STEEL, { pos: [0.08, 0.31, -0.108] });
    mb.addBox(0.038, 0.008, 0.048, mutedTrim, { pos: [0.08, 0.369, 0.086], rot: [0.16, 0, 0] });
    mb.addBox(0.038, 0.008, 0.048, mutedTrim, { pos: [0.08, 0.369, -0.086], rot: [-0.16, 0, 0] });
    mb.addBox(0.04, 0.062, 0.006, isMaliwan ? trimCol : rarityCol, { pos: [0.08, 0.31, 0.114], emissive: 1.0 });
    mb.addBox(0.04, 0.062, 0.006, elemCol, { pos: [0.08, 0.31, -0.114], emissive: 1.0 });
    opticSightY = 0.31;
    adsTargetZ = -0.31;
  } else if (weapon.optic === 'thermal') {
    mb.addBox(0.08, 0.06, 0.11, DARK_STEEL, { pos: [0.06, 0.255, 0] });
    mb.addBox(0.08, 0.06, 0.11, DARK_STEEL, { pos: [0.34, 0.255, 0] });
    mb.addCylinder(0.048, 0.048, 0.52, 10, 'x', bodyDark, { pos: [0.22, 0.31, 0] });
    mb.addCylinder(0.056, 0.056, 0.022, 10, 'x', elemCol, { pos: [0.49, 0.31, 0], emissive: 1.0 });
    opticSightY = 0.31;
    adsTargetZ = -0.25;
  } else {
    // Sleek 3-dot fiber-optic pistol combat iron sights (slim rear notch + crisp glowing front blade)
    mb.addBox(0.048, 0.054, 0.014, mutedTrim, { pos: [-0.22, 0.264, 0.054] });
    mb.addBox(0.048, 0.054, 0.014, mutedTrim, { pos: [-0.22, 0.264, -0.054] });
    mb.addBox(0.012, 0.014, 0.014, elemCol, { pos: [-0.246, 0.278, 0.054], emissive: 1.0 });
    mb.addBox(0.012, 0.014, 0.014, elemCol, { pos: [-0.246, 0.278, -0.054], emissive: 1.0 });
    mb.addBox(0.055, 0.056, 0.014, elemCol, { pos: [1.14, 0.258, 0], emissive: 1.0 });
    opticSightY = 0.285;
    adsTargetZ = -0.325;
  }

  // 6. LEFT-FLANK (-Z) ELEMENTAL REACTOR CELL & RARITY CREST (directly visible to FPS player!)
  mb.addBox(0.28, 0.078, 0.052, DARK_STEEL, { pos: [0.36, -0.05, -0.12] });
  mb.addCylinder(0.028, 0.028, isMaliwan ? 0.18 : 0.26, 8, 'x', elemCol, { pos: [0.36, -0.05, -0.145], emissive: 1.0 });
  const sideCrestCol = isMaliwan ? trimCol : rarityCol;
  mb.addBox(isMaliwan ? 0.15 : 0.24, 0.038, 0.042, sideCrestCol, { pos: [-0.14, 0.02, -0.125], emissive: 0.9 });
  mb.addBox(isMaliwan ? 0.15 : 0.24, 0.038, 0.042, sideCrestCol, { pos: [-0.14, 0.02, 0.125], emissive: 0.9 });

  const laserEmitterLocalPos: Vec3 = [1.195, -0.045, 0];
  const flashlightEmitterLocalPos = addPistolWeaponLightModule(mb, 0.92, -0.115, 0, DARK_STEEL);
  return {
    mesh: mb.build(),
    muzzleLocalPos: [1.46, 0.115, 0],
    ejectLocalPos: [0.18, 0.145, 0.15],
    laserEmitterLocalPos,
    laserEndLocalPos: [1.56, -0.045, 0],
    flashlightEmitterLocalPos,
    strobeEmitterLocalPos: flashlightEmitterLocalPos,
    opticSightY,
    adsOffset: [0.0, -opticSightY * WEAPON_VM_SCALE_SIDEARM, adsTargetZ],
  };
}

/**
 * Iconic comic-ink Accuracy International Arctic Warfare Magnum (AWM) sniper rifle
 * oriented along +X (muzzle brake at +X, telescopic scope at +Y, right-side bolt handle at +Z).
 * All parts are closed positive-volume MeshBuilder primitives (computeSignedVolume > 0),
 * with 90%+ matte tactical olive-drab & charcoal steel and <= 8% subtle emerald-cyan lens glint.
 */
function buildAwmMesh(_weapon: WeaponItem): WeaponMeshBundle {
  const mb = new MeshBuilder();

  // 1. ICONIC OLIVE-DRAB THUMBHOLE POLYMER STOCK, CHEEK RISER & RUBBER BUTTPAD (x = -1.56 .. -0.22)
  // Upper stock comb spine
  mb.addChamferBeamX(1.1, 0.15, 0.175, 0.032, AWM_OLIVE, { pos: [-0.91, 0.025, 0] });
  // Lower stock thumbhole belly strut connecting grip base to rear buttblock (creates real open thumbhole gap!)
  mb.addChamferBeamX(1.06, 0.12, 0.16, 0.026, AWM_OLIVE, { pos: [-0.91, -0.475, 0], rot: [0, 0, -0.11] });
  // Rear vertical buttstock block & recessed flank plate
  mb.addChamferBeamX(0.34, 0.52, 0.18, 0.032, AWM_OLIVE, { pos: [-1.31, -0.21, 0] });
  mb.addBox(0.22, 0.34, 0.194, AWM_OLIVE_DARK, { pos: [-1.3, -0.21, 0] });
  // Rear monopod skid lug & buttpad spacer + thick textured rubber buttpad
  mb.addBox(0.14, 0.065, 0.11, DARK_STEEL, { pos: [-1.34, -0.485, 0] });
  mb.addBox(0.05, 0.51, 0.186, DARK_STEEL, { pos: [-1.485, -0.21, 0] });
  mb.addChamferBeamX(0.095, 0.52, 0.195, 0.024, RUBBER_GRIP, { pos: [-1.545, -0.21, 0] });
  // Adjustable matte charcoal cheek riser pad on twin steel posts + left-side lock wheel
  mb.addCylinder(0.022, 0.022, 0.11, 8, 'y', DARK_STEEL, { pos: [-1.07, 0.105, 0] });
  mb.addCylinder(0.022, 0.022, 0.11, 8, 'y', DARK_STEEL, { pos: [-0.79, 0.105, 0] });
  mb.addChamferBeamX(0.48, 0.088, 0.195, 0.028, AWM_CHEEK_PAD, { pos: [-0.93, 0.152, 0] });
  mb.addCylinder(0.042, 0.042, 0.032, 10, 'z', GUNMETAL, { pos: [-0.93, 0.03, -0.098] });
  mb.addBox(0.022, 0.06, 0.024, DARK_STEEL, { pos: [-0.93, 0.03, -0.116] });

  // Angled tactical thumbhole pistol grip (aligned 1:1 with gunRightHandGpu at [-0.34, -0.33, 0])
  mb.addBox(0.215, 0.5, 0.172, AWM_OLIVE, { pos: [-0.33, -0.35, 0], rot: [0, 0, -0.25] });
  mb.addBox(0.185, 0.43, 0.184, RUBBER_GRIP, { pos: [-0.32, -0.375, 0], rot: [0, 0, -0.26] });
  mb.addBox(0.23, 0.068, 0.19, DARK_STEEL, { pos: [-0.39, -0.6, 0], rot: [0, 0, -0.25] });

  // Heavy winter-glove AWM rectangular trigger guard & curved steel trigger
  mb.addBox(0.32, 0.038, 0.098, DARK_STEEL, { pos: [-0.07, -0.345, 0] });
  mb.addBox(0.042, 0.18, 0.098, DARK_STEEL, { pos: [0.08, -0.255, 0] });
  mb.addBox(0.034, 0.115, 0.038, GUNMETAL, { pos: [-0.14, -0.25, 0], rot: [0, 0, 0.22] });

  // 2. OLIVE-DRAB POLYMER CHASSIS BODY, SQUARED FOREND, BOX MAG & FOLDED BIPOD (x = -0.26 .. +1.86)
  // Main chassis bedding block with left-flank relief panel & hex chassis bolts
  mb.addChamferBeamX(0.96, 0.235, 0.236, 0.04, AWM_OLIVE, { pos: [0.22, -0.095, 0] });
  mb.addBox(0.76, 0.125, 0.248, AWM_OLIVE_DARK, { pos: [0.24, -0.095, 0] });
  for (let i = 0; i < 3; i++) {
    mb.addCylinder(0.022, 0.022, 0.022, 6, 'z', DARK_STEEL, { pos: [-0.02 + i * 0.26, -0.095, -0.128] });
  }
  // Long squared tactical AWM polymer forend (cradled cleanly by gunLeftHandGpu at [0.94, -0.105, -0.02])
  mb.addChamferBeamX(0.84, 0.185, 0.215, 0.038, AWM_OLIVE, { pos: [1.0, -0.055, 0] });
  mb.addBox(0.72, 0.068, 0.228, AWM_OLIVE_DARK, { pos: [1.0, -0.048, 0] });
  // Forend side cooling slots / grip flutes
  for (let i = 0; i < 4; i++) {
    mb.addBox(0.095, 0.036, 0.236, DARK_STEEL, { pos: [0.76 + i * 0.155, -0.048, 0] });
  }
  // Front forend steel endcap & accessory rail lug
  mb.addChamferBeamX(0.09, 0.175, 0.205, 0.028, DARK_STEEL, { pos: [1.43, -0.055, 0] });

  // Detachable 5-round .338 Lapua box magazine (compact, authentic AWM profile)
  mb.addChamferBeamX(0.28, 0.34, 0.155, 0.022, DARK_STEEL, { pos: [0.31, -0.34, 0], rot: [0, 0, 0.08] });
  mb.addBox(0.31, 0.052, 0.175, GUNMETAL, { pos: [0.325, -0.505, 0], rot: [0, 0, 0.08] });
  mb.addBox(0.06, 0.095, 0.12, GUNMETAL, { pos: [0.155, -0.255, 0] }); // paddle mag release

  // Compact folded bipod legs tucked cleanly forward under the forend (clear of left hand grip!)
  mb.addBox(0.14, 0.075, 0.15, DARK_STEEL, { pos: [1.34, -0.165, 0] });
  mb.addCylinder(0.032, 0.032, 0.21, 8, 'z', GUNMETAL, { pos: [1.35, -0.18, 0] });
  for (const side of [-1, 1] as const) {
    mb.addCylinder(0.023, 0.025, 0.54, 8, 'x', DARK_STEEL, { pos: [1.62, -0.175, side * 0.092] });
    mb.addCylinder(0.03, 0.03, 0.055, 8, 'x', GUNMETAL, { pos: [1.54, -0.175, side * 0.092] });
    mb.addBox(0.072, 0.068, 0.064, RUBBER_GRIP, { pos: [1.9, -0.175, side * 0.092] });
  }

  // 3. HEAVY MATTE CHARCOAL STEEL RECEIVER, PICATINNY RAIL & RIGHT-SIDE BOLT-ACTION HANDLE
  mb.addChamferBeamX(1.12, 0.215, 0.228, 0.034, DARK_STEEL, { pos: [0.16, 0.105, 0] });
  mb.addBox(0.94, 0.062, 0.238, GUNMETAL, { pos: [0.18, 0.155, 0] });
  // Full-length top Picatinny optic rail with crisp machined slots
  mb.addBox(1.06, 0.042, 0.128, DARK_STEEL, { pos: [0.16, 0.232, 0] });
  for (let i = 0; i < 9; i++) {
    mb.addBox(0.062, 0.022, 0.142, GUNMETAL, { pos: [-0.3 + i * 0.115, 0.258, 0] });
  }

  // Recessed right-side (+Z) ejection port, bright fluted steel bolt body & brass shell cue
  mb.addBox(0.32, 0.092, 0.032, RUBBER_GRIP, { pos: [0.19, 0.118, 0.116] });
  mb.addCylinder(0.044, 0.044, 0.34, 10, 'x', AWM_BOLT_STEEL, { pos: [0.17, 0.116, 0.095] });
  mb.addBox(0.11, 0.032, 0.022, AWM_BRASS, { pos: [0.22, 0.104, 0.118] });
  // Shrouded rear bolt tail & tiny emerald cocking indicator dot
  mb.addCylinder(0.056, 0.056, 0.12, 10, 'x', DARK_STEEL, { pos: [-0.43, 0.112, 0] });
  mb.addBox(0.024, 0.024, 0.024, AWM_LENS_EMERALD, { pos: [-0.492, 0.115, 0], emissive: 0.9 });

  // ICONIC RIGHT-SIDE (+Z) BOLT-ACTION HANDLE & OVERSIZED TACTICAL KNOB (faces camera-right in ViewModel!)
  mb.addCylinder(0.034, 0.034, 0.065, 8, 'z', GUNMETAL, { pos: [-0.22, 0.11, 0.125] });
  mb.addCylinder(0.021, 0.024, 0.23, 8, 'z', AWM_BOLT_STEEL, {
    pos: [-0.255, 0.075, 0.225],
    rot: [0.24, -0.24, 0],
  });
  mb.addCylinder(0.046, 0.038, 0.105, 8, 'z', DARK_STEEL, {
    pos: [-0.3, 0.038, 0.34],
    rot: [0.24, -0.24, 0],
  });
  mb.addCylinder(0.05, 0.05, 0.036, 8, 'z', GUNMETAL, {
    pos: [-0.305, 0.034, 0.352],
    rot: [0.24, -0.24, 0],
  });

  // 4. LONG FLUTED FREE-FLOATING SNIPER BARREL & CHUNKY DUAL-BAFFLE AWM MUZZLE BRAKE (x = +0.70 .. +2.74)
  mb.addCylinder(0.05, 0.064, 1.76, 12, 'x', DARK_STEEL, { pos: [1.56, 0.105, 0] });
  // 4 longitudinal machined fluting ridges along exposed barrel
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    mb.addBox(0.92, 0.018, 0.018, GUNMETAL, {
      pos: [1.88, 0.105 + Math.cos(a) * 0.05, Math.sin(a) * 0.05],
    });
  }
  // Barrel thread collar
  mb.addCylinder(0.064, 0.064, 0.065, 10, 'x', GUNMETAL, { pos: [2.41, 0.105, 0] });
  // Chunky rectangular dual-baffle AWM muzzle brake
  mb.addChamferBeamX(0.32, 0.132, 0.156, 0.022, DARK_STEEL, { pos: [2.58, 0.105, 0] });
  mb.addBox(0.042, 0.146, 0.168, GUNMETAL, { pos: [2.46, 0.105, 0] });
  mb.addBox(0.042, 0.146, 0.168, GUNMETAL, { pos: [2.58, 0.105, 0] });
  mb.addBox(0.042, 0.146, 0.168, GUNMETAL, { pos: [2.7, 0.105, 0] });
  // Twin recessed side baffle vents (high-contrast dark vents)
  mb.addBox(0.072, 0.078, 0.164, RUBBER_GRIP, { pos: [2.52, 0.105, 0] });
  mb.addBox(0.072, 0.078, 0.164, RUBBER_GRIP, { pos: [2.64, 0.105, 0] });

  // 5. TALL PRECISION TELESCOPIC SNIPER SCOPE ON DUAL RINGS (optic centerline y = 0.415, z = 0)
  // Dual heavy cantilever scope rings + side hex clamp bolts
  for (const rx of [-0.14, 0.34] as const) {
    mb.addBox(0.11, 0.135, 0.132, DARK_STEEL, { pos: [rx, 0.31, 0] });
    mb.addCylinder(0.072, 0.072, 0.105, 10, 'x', DARK_STEEL, { pos: [rx, 0.415, 0] });
    mb.addBox(0.095, 0.036, 0.148, GUNMETAL, { pos: [rx, 0.478, 0] });
    mb.addCylinder(0.02, 0.02, 0.025, 6, 'z', GUNMETAL, { pos: [rx, 0.305, -0.075] });
  }
  // 34mm main scope tube
  mb.addCylinder(0.052, 0.052, 0.72, 12, 'x', DARK_STEEL, { pos: [0.1, 0.415, 0] });

  // Rear ocular bell, magnification throw ring, zoom lever & subtle emerald ocular lens glint
  mb.addCylinder(0.068, 0.068, 0.065, 10, 'x', GUNMETAL, { pos: [-0.26, 0.415, 0] });
  mb.addBox(0.035, 0.032, 0.055, DARK_STEEL, { pos: [-0.26, 0.468, 0.055], rot: [0.45, 0, 0] });
  mb.addCylinder(0.064, 0.074, 0.165, 12, 'x', DARK_STEEL, { pos: [-0.365, 0.415, 0] });
  mb.addCylinder(0.056, 0.056, 0.016, 10, 'x', AWM_LENS_EMERALD, { pos: [-0.448, 0.415, 0], emissive: 0.9 });

  // Front enlarged objective bell, extended tactical olive-charcoal sunshade & emerald objective lens glint
  mb.addCylinder(0.088, 0.054, 0.22, 12, 'x', DARK_STEEL, { pos: [0.55, 0.415, 0] });
  mb.addCylinder(0.09, 0.088, 0.26, 12, 'x', AWM_OLIVE_DARK, { pos: [0.79, 0.415, 0] });
  mb.addCylinder(0.094, 0.094, 0.032, 12, 'x', GUNMETAL, { pos: [0.922, 0.415, 0] });
  mb.addCylinder(0.072, 0.072, 0.016, 12, 'x', AWM_LENS_EMERALD, { pos: [0.938, 0.415, 0], emissive: 0.9 });

  // Precision elevation, windage & side-parallax turret saddle
  mb.addBox(0.135, 0.132, 0.132, DARK_STEEL, { pos: [0.1, 0.415, 0] });
  // Top elevation turret + knurled cap
  mb.addCylinder(0.044, 0.048, 0.082, 10, 'y', GUNMETAL, { pos: [0.1, 0.505, 0] });
  mb.addCylinder(0.04, 0.044, 0.022, 10, 'y', DARK_STEEL, { pos: [0.1, 0.552, 0] });
  // Right windage turret (+Z)
  mb.addCylinder(0.036, 0.04, 0.072, 10, 'z', GUNMETAL, { pos: [0.1, 0.415, 0.094] });
  // Left parallax dial (-Z, clearly visible from FPS hip-fire view!) + subtle emerald zero-mark
  mb.addCylinder(0.042, 0.038, 0.076, 10, 'z', GUNMETAL, { pos: [0.1, 0.415, -0.096] });
  mb.addBox(0.022, 0.022, 0.014, AWM_LENS_EMERALD, { pos: [0.1, 0.415, -0.138], emissive: 0.9 });

  // 6. V12.3 DELTA-FORCE STYLE LEFT-RAIL PEQ-15 TACTICAL LASER MODULE + V13.4 RIGHT-RAIL STROBE FLASHLIGHT
  const laserEmitterLocalPos = addPeqLaserModule(mb, 1.24, 0.035, -0.152, AWM_CHEEK_PAD);
  const strobeEmitterLocalPos = addTacticalStrobeModule(mb, 1.22, 0.028, 0.152, AWM_CHEEK_PAD);
  const opticSightY = 0.415;

  return {
    mesh: mb.build(),
    muzzleLocalPos: [2.76, 0.105, 0],
    ejectLocalPos: [0.2, 0.135, 0.16],
    laserEmitterLocalPos,
    laserEndLocalPos: [2.62, laserEmitterLocalPos[1], laserEmitterLocalPos[2]],
    flashlightEmitterLocalPos: strobeEmitterLocalPos,
    strobeEmitterLocalPos,
    opticSightY,
    adsOffset: [0.0, -opticSightY * WEAPON_VM_SCALE_RIFLE, -0.24],
  };
}

/**
 * Low-poly 3D Tactical Sticky C4 Explosive Charge (compact olive-charcoal brick,
 * heavy retaining straps, magnetic clamp plate, strapped detonator keypad & pulsing red/amber LED strip).
 */
export function buildC4Mesh(): BuiltMesh {
  const mb = new MeshBuilder();

  // Compact molded Comp-B explosive brick
  mb.addChamferBeamX(0.38, 0.15, 0.27, 0.024, C4_PACK_OLIVE, { pos: [0, 0, 0] });

  // Twin heavy charcoal-steel retaining straps wrapping the C4 pack
  mb.addBox(0.056, 0.172, 0.292, DARK_STEEL, { pos: [-0.11, 0, 0] });
  mb.addBox(0.056, 0.172, 0.292, DARK_STEEL, { pos: [0.11, 0, 0] });

  // Magnetic clamp baseplate underneath
  mb.addBox(0.34, 0.032, 0.23, GUNMETAL, { pos: [0, -0.082, 0] });

  // Strapped detonator receiver & recessed numeric keypad module on top
  mb.addBox(0.185, 0.058, 0.175, DARK_STEEL, { pos: [0, 0.096, 0] });
  mb.addBox(0.115, 0.02, 0.098, C4_KEYPAD_SLATE, { pos: [-0.02, 0.128, 0.02] });
  // Copper blasting-cap conduit & detonator primer antenna stud
  mb.addBox(0.09, 0.024, 0.024, COPPER_COIL, { pos: [0.115, 0.092, -0.038] });
  mb.addCylinder(0.022, 0.024, 0.055, 8, 'y', GUNMETAL, { pos: [0.068, 0.145, -0.055] });

  // High-visibility pulsing red/amber LED strip + armed beacon crystal (emissive 1.0)
  mb.addBox(0.15, 0.028, 0.038, C4_LED_RED, { pos: [0, 0.132, -0.054], emissive: 1.0 });
  mb.addBox(0.145, 0.034, 0.296, C4_LED_AMBER, { pos: [0, 0.01, 0], emissive: 1.0 });
  mb.addOctahedron(0.044, C4_LED_RED, { pos: [0.068, 0.188, -0.055], emissive: 1.0 });

  return mb.build();
}

/**
 * Builds a modular 3D cel-shaded weapon mesh oriented along +X (muzzle at +X, top rail at +Y,
 * left-flank glowing elemental core at -Z). In FPS ViewModel space, mat4RotateY(+PI/2) maps
 * +X -> -Z (downrange), +Z -> +X (right ejection port), and -Z -> -X (visible elemental core!).
 */
export function buildWeaponMesh(weapon: WeaponItem): WeaponMeshBundle {
  if (weapon.isAwm) {
    return buildAwmMesh(weapon);
  }
  const mfg = MANUFACTURER_STYLES[weapon.manufacturer];
  // V12.0: Anchor large painted manufacturer chassis blocks in brushed gunmetal so glowing ports & pips pop cleanly.
  const bodyCol = mixColor(mfg.bodyColor, GUNMETAL, 0.35);
  const trimCol = mfg.trimColor;
  const mutedTrim = mixColor(mfg.trimColor, STRUCTURAL_TRIM_NEUTRAL, 0.45);
  const elemCol = ELEMENT_TABLE[weapon.element].rgb;
  const rarityCol = RARITY_TABLE[weapon.rarity].rgb;
  const bodyDark = mixColor(bodyCol, DARK_STEEL, 0.45);
  const bodyLight = mixColor(bodyCol, LIGHT_ALLOY, 0.32);

  if (weapon.archetype === 'sidearm' || weapon.barrel === 'sidearm') {
    return buildSidearmMesh(weapon, bodyCol, trimCol, mutedTrim, elemCol, rarityCol, bodyDark, bodyLight);
  }

  const mb = new MeshBuilder();
  const isMaliwan = weapon.manufacturer === 'maliwan';

  // 1. RECEIVER & MANUFACTURER CHASSIS
  mb.addChamferBeamX(1.38, 0.34, 0.28, 0.065, bodyCol, { pos: [0.1, 0.08, 0] });
  mb.addChamferBeamX(1.06, 0.22, 0.24, 0.04, DARK_STEEL, { pos: [0.02, -0.14, 0] });
  mb.addBox(0.92, 0.16, 0.32, bodyDark, { pos: [0.18, 0.06, 0] });
  mb.addBox(0.76, 0.065, 0.34, mutedTrim, { pos: [0.22, 0.14, 0] });
  mb.addBox(1.16, 0.045, 0.13, DARK_STEEL, { pos: [0.14, 0.27, 0] });
  for (let i = 0; i < 8; i++) {
    mb.addBox(0.07, 0.028, 0.145, GUNMETAL, { pos: [-0.34 + i * 0.135, 0.3, 0] });
  }
  mb.addBox(0.24, 0.09, 0.04, RUBBER_GRIP, { pos: [0.28, 0.12, 0.15] });
  mb.addBox(0.14, 0.045, 0.12, mutedTrim, { pos: [-0.14, 0.17, -0.18] });

  if (weapon.manufacturer === 'daedalus') {
    mb.addBox(0.46, 0.22, 0.35, bodyLight, { pos: [0.52, 0.07, 0], rot: [0, 0, -0.12] });
    mb.addBox(0.32, 0.035, 0.37, elemCol, { pos: [0.54, 0.01, 0], emissive: 0.9 });
    mb.addChamferBeamX(0.92, 0.26, 0.18, 0.05, bodyCol, { pos: [-0.92, 0.03, 0] });
    mb.addBox(0.14, 0.4, 0.2, RUBBER_GRIP, { pos: [-1.4, -0.05, 0] });
    mb.addBox(0.42, 0.05, 0.2, mutedTrim, { pos: [-1.02, 0.15, 0] });
  } else if (weapon.manufacturer === 'order') {
    mb.addChamferBeamX(0.88, 0.12, 0.36, 0.03, bodyLight, { pos: [0.45, 0.2, 0], rot: [0, 0, -0.06] });
    mb.addBox(0.52, 0.04, 0.38, trimCol, { pos: [0.46, 0.2, 0], emissive: 0.95 });
    mb.addChamferBeamX(0.88, 0.22, 0.16, 0.05, bodyCol, { pos: [-0.94, 0.08, 0], rot: [0, 0, 0.05] });
    mb.addBox(0.12, 0.36, 0.19, mutedTrim, { pos: [-1.38, -0.02, 0] });
    mb.addBox(0.66, 0.05, 0.14, elemCol, { pos: [-0.96, -0.1, 0], rot: [0, 0, 0.18], emissive: 0.9 });
  } else if (weapon.manufacturer === 'ripper') {
    mb.addBox(0.82, 0.3, 0.36, bodyDark, { pos: [0.22, 0.02, 0] });
    mb.addBox(0.28, 0.34, 0.39, mutedTrim, { pos: [-0.15, 0.05, 0] });
    mb.addCylinder(0.03, 0.03, 0.72, 8, 'x', GUNMETAL, { pos: [0.26, 0.24, 0.19] });
    mb.addCylinder(0.03, 0.03, 0.72, 8, 'x', GUNMETAL, { pos: [0.26, 0.24, -0.19] });
    mb.addBox(0.86, 0.12, 0.14, GUNMETAL, { pos: [-0.92, 0.08, 0] });
    mb.addBox(0.18, 0.42, 0.22, mutedTrim, { pos: [-1.34, -0.04, 0] });
  } else if (weapon.manufacturer === 'tediore') {
    // Tediore: blocky modular digistruct chassis + hazard ordnance stripes + glowing charge core
    mb.addBox(1.02, 0.3, 0.36, bodyCol, { pos: [0.2, 0.05, 0] });
    mb.addBox(0.32, 0.34, 0.38, mutedTrim, { pos: [0.52, 0.05, 0] });
    mb.addBox(0.22, 0.065, 0.4, elemCol, { pos: [0.52, 0.14, 0], emissive: 0.95 });
    mb.addBox(0.86, 0.24, 0.2, bodyDark, { pos: [-0.9, 0.04, 0] });
    mb.addBox(0.18, 0.38, 0.22, mutedTrim, { pos: [-1.36, -0.02, 0] });
    mb.addBox(0.28, 0.05, 0.24, elemCol, { pos: [-0.9, 0.16, 0], emissive: 0.85 });
  } else if (isMaliwan) {
    // V12.1 Maliwan 2+1 Palette Restraint: sleek deep-violet chassis + vivid magenta accent ring/strip + compact active element coil (<= 15%)
    mb.addChamferBeamX(1.06, 0.26, 0.36, 0.08, bodyCol, { pos: [0.22, 0.06, 0] });
    mb.addHoop(0.168, 0.018, 12, 'yz', elemCol, { pos: [0.56, 0.06, 0], emissive: 1.0 });
    mb.addHoop(0.142, 0.015, 12, 'yz', trimCol, { pos: [0.24, 0.06, 0], emissive: 0.9 });
    mb.addBox(0.42, 0.032, 0.37, trimCol, { pos: [-0.08, -0.08, 0], emissive: 0.88 });
    mb.addChamferBeamX(0.96, 0.18, 0.16, 0.05, bodyLight, { pos: [-0.94, 0.04, 0], rot: [0, 0, 0.08] });
    mb.addBox(0.12, 0.36, 0.18, mutedTrim, { pos: [-1.4, -0.04, 0] });
  } else {
    mb.addChamferBeamX(0.72, 0.3, 0.33, 0.05, COPPER_COIL, { pos: [-0.08, 0.04, 0] });
    mb.addBox(0.18, 0.09, 0.1, mutedTrim, { pos: [-0.52, 0.16, 0], rot: [0, 0, -0.32] });
    mb.addChamferBeamX(1.0, 0.25, 0.17, 0.045, [0.42, 0.24, 0.14], {
      pos: [-0.98, -0.05, 0],
      rot: [0, 0, 0.16],
    });
    mb.addBox(0.1, 0.36, 0.19, mutedTrim, { pos: [-1.46, -0.14, 0] });
  }

  // Pistol grip & trigger guard
  mb.addBox(0.2, 0.5, 0.17, RUBBER_GRIP, { pos: [-0.32, -0.38, 0], rot: [0, 0, -0.26] });
  mb.addBox(0.22, 0.07, 0.19, mutedTrim, { pos: [-0.39, -0.62, 0], rot: [0, 0, -0.26] });
  mb.addBox(0.28, 0.04, 0.1, DARK_STEEL, { pos: [-0.08, -0.34, 0] });
  mb.addBox(0.04, 0.14, 0.1, DARK_STEEL, { pos: [0.06, -0.27, 0] });
  mb.addBox(0.035, 0.11, 0.04, mutedTrim, { pos: [-0.14, -0.25, 0], rot: [0, 0, 0.22] });

  // 2. BARREL ASSEMBLY (5 archetypes including dedicated Seeker Vault Arc barrel)
  let muzzleX = 1.9;
  let muzzleY = 0.08;

  if (weapon.barrel === 'carbine') {
    mb.addChamferBeamX(0.95, 0.26, 0.24, 0.065, bodyDark, { pos: [1.12, 0.07, 0] });
    mb.addBox(0.72, 0.04, 0.26, mutedTrim, { pos: [1.12, 0.17, 0] });
    for (let i = 0; i < 4; i++) {
      mb.addBox(0.09, 0.05, 0.27, isMaliwan && i % 2 === 1 ? mutedTrim : elemCol, {
        pos: [0.84 + i * 0.18, 0.07, 0],
        emissive: isMaliwan && i % 2 === 1 ? 0 : 0.85,
      });
    }
    mb.addCylinder(0.062, 0.068, 0.65, 10, 'x', GUNMETAL, { pos: [1.74, 0.09, 0] });
    mb.addChamferBeamX(0.26, 0.16, 0.16, 0.04, DARK_STEEL, { pos: [2.04, 0.09, 0] });
    mb.addBox(0.12, 0.035, 0.14, mutedTrim, { pos: [1.96, 0.165, 0] });
    muzzleX = 2.2;
    muzzleY = 0.09;
  } else if (weapon.barrel === 'twin') {
    mb.addChamferBeamX(0.62, 0.28, 0.3, 0.06, bodyDark, { pos: [0.96, 0.06, 0] });
    mb.addCylinder(0.058, 0.062, 1.24, 10, 'x', GUNMETAL, { pos: [1.56, 0.11, 0.085] });
    mb.addCylinder(0.058, 0.062, 1.24, 10, 'x', GUNMETAL, { pos: [1.56, 0.11, -0.085] });
    mb.addBox(0.11, 0.22, 0.3, mutedTrim, { pos: [1.34, 0.09, 0] });
    mb.addBox(0.11, 0.22, 0.3, mutedTrim, { pos: [1.78, 0.09, 0] });
    mb.addCylinder(0.078, 0.078, 0.18, 8, 'x', DARK_STEEL, { pos: [2.16, 0.11, 0.085] });
    mb.addCylinder(0.078, 0.078, 0.18, 8, 'x', DARK_STEEL, { pos: [2.16, 0.11, -0.085] });
    mb.addCylinder(0.036, 0.036, 0.9, 8, 'x', elemCol, { pos: [1.46, -0.04, 0], emissive: 0.85 });
    muzzleX = 2.28;
    muzzleY = 0.11;
  } else if (weapon.barrel === 'rail') {
    mb.addChamferBeamX(1.68, 0.1, 0.2, 0.025, bodyLight, { pos: [1.56, 0.19, 0] });
    mb.addChamferBeamX(1.62, 0.1, 0.2, 0.025, bodyDark, { pos: [1.53, -0.03, 0] });
    mb.addBox(1.52, 0.065, 0.09, elemCol, { pos: [1.5, 0.08, 0], emissive: 1.0 });
    for (let i = 0; i < 4; i++) {
      const rx = 1.02 + i * 0.34;
      mb.addBox(0.08, 0.34, 0.24, mutedTrim, { pos: [rx, 0.08, 0] });
      mb.addBox(0.12, 0.14, 0.27, DARK_STEEL, { pos: [rx, 0.08, 0] });
    }
    mb.addBox(0.24, 0.07, 0.15, mutedTrim, { pos: [2.44, 0.2, 0] });
    mb.addBox(0.24, 0.07, 0.15, mutedTrim, { pos: [2.44, -0.04, 0] });
    muzzleX = 2.58;
    muzzleY = 0.08;
  } else if (weapon.barrel === 'seeker') {
    // Vault Arc Seeker: sleek low-profile induction rings around glowing central arc rod + side emitters
    mb.addChamferBeamX(0.66, 0.24, 0.28, 0.05, bodyDark, { pos: [1.0, 0.06, 0] });
    mb.addCylinder(0.042, 0.052, 1.38, 10, 'x', elemCol, { pos: [1.58, 0.06, 0], emissive: 1.0 });
    mb.addHoop(0.14, 0.022, 12, 'yz', isMaliwan ? trimCol : rarityCol, { pos: [1.28, 0.06, 0], emissive: 0.95 });
    mb.addHoop(0.12, 0.02, 12, 'yz', mutedTrim, { pos: [1.62, 0.06, 0] });
    mb.addHoop(0.1, 0.018, 10, 'yz', elemCol, { pos: [1.94, 0.06, 0], emissive: 1.0 });
    mb.addBox(0.45, 0.045, 0.06, bodyLight, { pos: [2.05, 0.14, 0.12] });
    mb.addBox(0.45, 0.045, 0.06, bodyLight, { pos: [2.05, 0.14, -0.12] });
    mb.addBox(0.45, 0.045, 0.06, bodyDark, { pos: [2.05, -0.05, 0] });
    muzzleX = 2.32;
    muzzleY = 0.06;
  } else {
    // Scatter shotgun barrel
    mb.addChamferBeamX(0.78, 0.34, 0.32, 0.06, bodyDark, { pos: [1.08, 0.06, 0] });
    mb.addBox(0.56, 0.16, 0.26, RUBBER_GRIP, { pos: [1.12, -0.15, 0] });
    mb.addChamferBeamX(0.42, 0.26, 0.3, 0.045, DARK_STEEL, { pos: [1.62, 0.1, 0] });
    mb.addBox(0.18, 0.3, 0.34, mutedTrim, { pos: [1.56, 0.1, 0] });
    mb.addBox(0.05, 0.14, 0.2, elemCol, { pos: [1.82, 0.1, 0], emissive: 0.95 });
    muzzleX = 1.88;
    muzzleY = 0.1;
  }

  // 3. MAGAZINE ASSEMBLY
  if (weapon.magazine === 'tactical') {
    mb.addChamferBeamX(0.26, 0.54, 0.17, 0.03, DARK_STEEL, {
      pos: [0.38, -0.43, 0],
      rot: [0, 0, 0.22],
    });
    mb.addBox(0.3, 0.08, 0.2, mutedTrim, {
      pos: [0.44, -0.69, 0],
      rot: [0, 0, 0.22],
    });
  } else if (weapon.magazine === 'drum') {
    mb.addBox(0.24, 0.26, 0.2, DARK_STEEL, { pos: [0.36, -0.32, 0] });
    mb.addCylinder(0.25, 0.25, 0.22, 12, 'x', bodyDark, { pos: [0.38, -0.48, 0.22] });
    mb.addCylinder(0.25, 0.25, 0.22, 12, 'x', bodyDark, { pos: [0.38, -0.48, -0.22] });
    mb.addCylinder(0.14, 0.14, 0.26, 10, 'x', mutedTrim, { pos: [0.38, -0.48, 0.22] });
    mb.addCylinder(0.14, 0.14, 0.26, 10, 'x', mutedTrim, { pos: [0.38, -0.48, -0.22] });
  } else if (weapon.magazine === 'plasma') {
    mb.addChamferBeamX(0.38, 0.44, 0.24, 0.045, DARK_STEEL, { pos: [0.38, -0.42, 0] });
    mb.addBox(0.26, 0.3, 0.27, elemCol, { pos: [0.38, -0.43, 0], emissive: 1.0 });
    mb.addBox(0.4, 0.06, 0.26, mutedTrim, { pos: [0.38, -0.63, 0] });
  } else {
    mb.addChamferBeamX(0.24, 0.44, 0.17, 0.03, GUNMETAL, {
      pos: [0.36, -0.39, 0],
      rot: [0, 0, 0.16],
    });
    mb.addChamferBeamX(0.23, 0.42, 0.165, 0.03, DARK_STEEL, {
      pos: [0.48, -0.74, 0],
      rot: [0, 0, 0.38],
    });
    mb.addBox(0.26, 0.07, 0.2, mutedTrim, {
      pos: [0.56, -0.94, 0],
      rot: [0, 0, 0.38],
    });
  }

  // 4. TRUE-SIGHTLINE ULTRA-SLIM OPTIC ASSEMBLY (razor-thin bezel, panoramic window, aligned to (0,0)!)
  let opticSightY = 0.404;
  let adsTargetZ = -0.305;
  if (weapon.optic === 'reflex') {
    // Razor-thin panoramic reflex red-dot frame (shallow 0.042 depth + 0.009 slim bezel walls, zero tunnel bulk!)
    mb.addBox(0.16, 0.02, 0.19, DARK_STEEL, { pos: [-0.02, 0.324, 0] });
    mb.addBox(0.028, 0.008, 0.028, elemCol, { pos: [-0.05, 0.337, 0], emissive: 1.0 });
    mb.addBox(0.042, 0.14, 0.009, bodyLight, { pos: [-0.02, 0.404, 0.132] });
    mb.addBox(0.042, 0.14, 0.009, bodyLight, { pos: [-0.02, 0.404, -0.132] });
    mb.addBox(0.042, 0.009, 0.273, DARK_STEEL, { pos: [-0.02, 0.4785, 0] });
    mb.addBox(0.044, 0.009, 0.011, elemCol, { pos: [-0.02, 0.4785, 0.132], emissive: 1.0 });
    mb.addBox(0.044, 0.009, 0.011, elemCol, { pos: [-0.02, 0.4785, -0.132], emissive: 1.0 });
    opticSightY = 0.404;
    adsTargetZ = -0.305;
  } else if (weapon.optic === 'thermal' || weapon.archetype === 'rail') {
    // Precision telescopic sniper scope (raises straight to eye & snaps cleanly into full optical sniper scope!)
    const isVaultSniper = weapon.optic === 'vault';
    const scopeY = isVaultSniper ? 0.415 : 0.41;
    mb.addBox(0.1, 0.095, 0.14, DARK_STEEL, { pos: [-0.14, 0.34, 0] });
    mb.addBox(0.1, 0.095, 0.14, DARK_STEEL, { pos: [0.28, 0.34, 0] });
    mb.addCylinder(0.06, 0.06, 0.78, 12, 'x', bodyDark, { pos: [0.12, scopeY, 0] });
    mb.addCylinder(0.082, 0.065, 0.24, 12, 'x', GUNMETAL, { pos: [0.58, scopeY, 0] });
    mb.addCylinder(0.07, 0.06, 0.16, 12, 'x', DARK_STEEL, { pos: [-0.32, scopeY, 0] });
    mb.addCylinder(0.072, 0.072, 0.025, 12, 'x', elemCol, { pos: [0.71, scopeY, 0], emissive: 1.0 });
    mb.addCylinder(0.056, 0.056, 0.016, 10, 'x', elemCol, { pos: [-0.405, scopeY, 0], emissive: 0.9 });
    if (isVaultSniper) {
      mb.addHoop(0.078, 0.012, 10, 'yz', isMaliwan ? trimCol : rarityCol, { pos: [0.06, scopeY, 0], emissive: 1.0 });
      mb.addHoop(0.078, 0.012, 10, 'yz', elemCol, { pos: [0.42, scopeY, 0], emissive: 1.0 });
    }
    opticSightY = scopeY;
    adsTargetZ = -0.24;
  } else if (weapon.optic === 'iron') {
    // Tactical 3D Ghost-Ring Peep Sight + Hooded Front Tritium Post (crisp thin ring sight picture on shotguns/rifles!)
    mb.addBox(0.07, 0.022, 0.11, DARK_STEEL, { pos: [-0.14, 0.324, 0] });
    mb.addHoop(0.072, 0.0075, 16, 'yz', DARK_STEEL, { pos: [-0.14, 0.405, 0] });
    mb.addBox(0.012, 0.012, 0.012, elemCol, { pos: [-0.146, 0.405, 0.076], emissive: 1.0 });
    mb.addBox(0.012, 0.012, 0.012, elemCol, { pos: [-0.146, 0.405, -0.076], emissive: 1.0 });
    const frontX = weapon.barrel === 'scatter' ? 1.56 : 1.38;
    mb.addBox(0.065, 0.13, 0.058, DARK_STEEL, { pos: [frontX, 0.285, 0] });
    mb.addBox(0.045, 0.074, 0.009, GUNMETAL, { pos: [frontX, 0.382, 0.036] });
    mb.addBox(0.045, 0.074, 0.009, GUNMETAL, { pos: [frontX, 0.382, -0.036] });
    mb.addBox(0.032, 0.056, 0.011, elemCol, { pos: [frontX, 0.376, 0], emissive: 1.0 });
    opticSightY = 0.405;
    adsTargetZ = -0.3;
  } else {
    // Legendary/Pearl/Seraph Vault Panoramic Open-Top Holographic Sight (razor-thin side shrouds + glowing deck!)
    mb.addChamferBeamX(0.19, 0.022, 0.21, 0.008, DARK_STEEL, { pos: [-0.02, 0.326, 0] });
    mb.addBox(0.045, 0.007, 0.11, elemCol, { pos: [-0.02, 0.339, 0], emissive: 1.0 });
    mb.addBox(0.046, 0.136, 0.0085, DARK_STEEL, { pos: [-0.02, 0.405, 0.136] });
    mb.addBox(0.046, 0.136, 0.0085, DARK_STEEL, { pos: [-0.02, 0.405, -0.136] });
    mb.addBox(0.046, 0.0085, 0.064, mutedTrim, { pos: [-0.02, 0.473, 0.108], rot: [0.16, 0, 0] });
    mb.addBox(0.046, 0.0085, 0.064, mutedTrim, { pos: [-0.02, 0.473, -0.108], rot: [-0.16, 0, 0] });
    mb.addBox(0.048, 0.072, 0.006, isMaliwan ? trimCol : rarityCol, { pos: [-0.02, 0.405, 0.143], emissive: 1.0 });
    mb.addBox(0.048, 0.072, 0.006, elemCol, { pos: [-0.02, 0.405, -0.143], emissive: 1.0 });
    opticSightY = 0.405;
    adsTargetZ = -0.305;
  }

  // 5. ELEMENTAL REACTOR CORE (left-flank -Z faces directly toward FPS camera!) & RARITY CREST
  mb.addBox(0.48, 0.16, 0.1, DARK_STEEL, { pos: [0.34, -0.04, -0.17] });
  mb.addCylinder(0.065, 0.065, 0.38, 10, 'x', elemCol, {
    pos: [0.34, -0.04, -0.215],
    emissive: 1.0,
  });
  const flankCrestCol = isMaliwan ? trimCol : rarityCol;
  mb.addBox(isMaliwan ? 0.24 : 0.38, 0.055, 0.06, flankCrestCol, { pos: [-0.08, 0.02, 0.165], emissive: 0.92 });
  mb.addBox(isMaliwan ? 0.22 : 0.3, 0.055, 0.06, flankCrestCol, { pos: [-0.08, 0.02, -0.165], emissive: 0.92 });
  mb.addBox(0.28, 0.055, 0.06, isMaliwan ? mutedTrim : elemCol, {
    pos: [0.68, -0.05, 0.155],
    emissive: isMaliwan ? 0 : 0.92,
  });

  // 6. V12.3 MODULAR LEFT-RAIL PEQ TACTICAL LASER UNIT (mounted flush on every primary archetype)
  const peqX = weapon.barrel === 'rail' ? 1.18 : weapon.barrel === 'twin' || weapon.barrel === 'seeker' ? 1.06 : 1.12;
  const peqY = weapon.barrel === 'rail' || weapon.barrel === 'scatter' ? 0.14 : weapon.barrel === 'twin' ? 0.13 : 0.12;
  const peqZ =
    weapon.barrel === 'scatter' ? -0.195 : weapon.barrel === 'twin' ? -0.188 : weapon.barrel === 'seeker' ? -0.182 : -0.172;
  const laserEmitterLocalPos = addPeqLaserModule(mb, peqX, peqY, peqZ, DARK_STEEL);
  const laserEndX = Math.min(muzzleX + 0.05, laserEmitterLocalPos[0] + 0.92);
  // V13.5 Symmetric right-rail (+Z) tactical weapon flashlight mounted across all primary archetypes
  const flashlightEmitterLocalPos = addTacticalStrobeModule(mb, peqX - 0.02, peqY - 0.015, -peqZ, DARK_STEEL);

  return {
    mesh: mb.build(),
    muzzleLocalPos: [muzzleX, muzzleY, 0],
    ejectLocalPos: [0.28, 0.14, 0.18],
    laserEmitterLocalPos,
    laserEndLocalPos: [laserEndX, laserEmitterLocalPos[1], laserEmitterLocalPos[2]],
    flashlightEmitterLocalPos,
    strobeEmitterLocalPos: flashlightEmitterLocalPos,
    opticSightY,
    adsOffset: [0.0, -opticSightY * WEAPON_VM_SCALE_RIFLE, adsTargetZ],
  };
}

/**
 * Floating 3D stylized loot weapon case resting at the base of a volumetric rarity beam.
 */
export function buildLootPickupMesh(rarityRgb: Vec3): BuiltMesh {
  const mb = new MeshBuilder();
  mb.addChamferBeamX(0.95, 0.28, 0.46, 0.06, [0.16, 0.2, 0.28], { pos: [0, 0.36, 0] });
  mb.addBox(0.82, 0.08, 0.5, rarityRgb, { pos: [0, 0.42, 0], emissive: 0.95 });
  mb.addBox(0.24, 0.32, 0.52, [0.28, 0.33, 0.42], { pos: [-0.26, 0.36, 0] });
  mb.addBox(0.24, 0.32, 0.52, [0.28, 0.33, 0.42], { pos: [0.26, 0.36, 0] });
  mb.addHoop(0.56, 0.03, 16, 'xz', rarityRgb, { pos: [0, 0.1, 0], emissive: 1.0 });
  return mb.build();
}

/**
 * Spinning 3D Tediore digistruct thrown-weapon ordnance mesh for reload-throw explosions.
 */
export function buildThrownWeaponMesh(elemRgb: Vec3): BuiltMesh {
  const mb = new MeshBuilder();
  mb.addChamferBeamX(0.82, 0.22, 0.2, 0.04, [0.88, 0.44, 0.12], { pos: [0, 0.04, 0] });
  mb.addBox(0.46, 0.14, 0.24, [0.16, 0.2, 0.28], { pos: [0.12, 0.05, 0] });
  mb.addBox(0.56, 0.06, 0.26, elemRgb, { pos: [0.1, 0.08, 0], emissive: 1.0 });
  mb.addBox(0.14, 0.3, 0.12, [0.12, 0.14, 0.19], { pos: [-0.18, -0.18, 0], rot: [0, 0, -0.22] });
  mb.addCylinder(0.05, 0.05, 0.36, 8, 'x', [0.26, 0.3, 0.38], { pos: [0.54, 0.06, 0] });
  mb.addHoop(0.24, 0.025, 10, 'yz', elemRgb, { pos: [0.05, 0.04, 0], emissive: 1.0 });
  return mb.build();
}
