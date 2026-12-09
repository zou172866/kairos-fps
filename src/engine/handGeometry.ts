import type { Vec3 } from './math3d';
import { MeshBuilder, type BuiltMesh } from './meshBuilder';

// V12.3 Warm Matte Tactical Leather vs Cool Armored Cuff Palette (hue-separated from cool gunmetal rifles)
const LEATHER_WARM: Vec3 = [0.44, 0.355, 0.29]; // #705A4A warm tactical leather fingers & dorsal glove
const LEATHER_SUEDE: Vec3 = [0.54, 0.445, 0.37]; // #8A715E sculpted knuckle guards & dorsal accents
const LEATHER_DARK: Vec3 = [0.265, 0.21, 0.175]; // #43352D dark grippy palm & inner finger padding
const SLEEVE_DARK: Vec3 = [0.115, 0.135, 0.18]; // #1D222E tapered charcoal tactical jacket sleeve
const CUFF_SLATE: Vec3 = [0.20, 0.238, 0.305]; // #333D4E sculpted beveled wrist cuff & forearm vambrace
const KNUCKLE_LED: Vec3 = [0.29, 0.894, 1.0]; // #4AE4FF hairline cyber cuff/knuckle indicator (<= 3% area)

/** Smoothly builds an articulated 3-phalanx tapered finger (MCP -> PIP -> DIP -> tapered fingertip). */
function addFingerChain(
  mb: MeshBuilder,
  pts: readonly [Vec3, Vec3, Vec3, Vec3],
  radii: readonly [number, number, number, number],
  upHint: Vec3,
  mainCol: Vec3 = LEATHER_WARM,
  tipCol: Vec3 = LEATHER_SUEDE
): void {
  const [p0, p1, p2, p3] = pts;
  const [r0, r1, r2, r3] = radii;
  // Proximal phalanx (slightly wider across knuckle)
  mb.addTaperedLimb(p0, p1, r0 * 1.08, r0 * 0.92, r1 * 1.04, r1 * 0.9, mainCol, {
    upHint,
    cap0: r0 * 0.55,
    cap1: r1 * 0.48,
    segments: 8,
  });
  // Middle phalanx
  mb.addTaperedLimb(p1, p2, r1 * 1.02, r1 * 0.9, r2 * 0.98, r2 * 0.86, tipCol, {
    upHint,
    cap0: r1 * 0.45,
    cap1: r2 * 0.44,
    segments: 8,
  });
  // Distal phalanx + gently domed tapered fingertip
  mb.addTaperedLimb(p2, p3, r2 * 0.96, r2 * 0.85, r3 * 0.86, r3 * 0.72, mainCol, {
    upHint,
    cap0: r2 * 0.4,
    cap1: r3 * 0.95,
    segments: 8,
  });
}

/** Smoothly builds a 2-phalanx articulated anatomical thumb emerging from a sculpted thenar pad. */
function addThumbChain(
  mb: MeshBuilder,
  pts: readonly [Vec3, Vec3, Vec3],
  radii: readonly [number, number, number],
  upHint: Vec3
): void {
  const [p0, p1, p2] = pts;
  const [r0, r1, r2] = radii;
  mb.addTaperedLimb(p0, p1, r0 * 1.12, r0 * 0.92, r1 * 1.05, r1 * 0.88, LEATHER_WARM, {
    upHint,
    cap0: r0 * 0.55,
    cap1: r1 * 0.48,
    segments: 8,
  });
  mb.addTaperedLimb(p1, p2, r1 * 1.0, r1 * 0.86, r2 * 0.88, r2 * 0.74, LEATHER_SUEDE, {
    upHint,
    cap0: r1 * 0.45,
    cap1: r2 * 0.95,
    segments: 8,
  });
}

/**
 * Right-hand stylized comic tactical glove anchored at weapon pistol-grip local space
 * (+X muzzle, +Y top rail, +Z right flank, -Z left flank facing camera).
 * All primitives are closed outward-wound tapered limbs (strictly positive signed volume).
 */
export function buildGunRightHandMesh(): BuiltMesh {
  const mb = new MeshBuilder();

  // 1. Anatomically tapered forearm sleeve -> narrowed wrist cuff (exits steeply down-right)
  mb.addTaperedLimb([-0.19, -0.14, 0.11], [-0.36, -0.31, 0.21], 0.08, 0.072, 0.098, 0.088, CUFF_SLATE, {
    upHint: [0, 1, 0],
    cap0: 0.02,
    cap1: 0.02,
  });
  mb.addTaperedLimb([-0.34, -0.29, 0.2], [-0.72, -0.68, 0.38], 0.096, 0.088, 0.128, 0.118, SLEEVE_DARK, {
    upHint: [0, 1, 0],
    cap0: 0.02,
    cap1: 0.03,
  });
  // Sculpted wrist strap & hairline cyan cuff seam
  mb.addTaperedLimb([-0.17, -0.12, 0.1], [-0.23, -0.175, 0.135], 0.088, 0.078, 0.092, 0.082, LEATHER_DARK, {
    upHint: [0, 1, 0],
    cap0: 0.012,
    cap1: 0.012,
  });
  mb.addTaperedLimb([-0.195, -0.13, 0.172], [-0.225, -0.165, 0.188], 0.012, 0.012, 0.012, 0.012, KNUCKLE_LED, {
    upHint: [0, 1, 0],
    emissive: 0.95,
  });

  // 2. Sculpted trapezoidal dorsal palm & inner grip pad wrapping right (+Z) side of pistol grip
  mb.addTaperedLimb([-0.16, -0.09, 0.085], [0.07, -0.045, 0.105], 0.078, 0.052, 0.105, 0.048, LEATHER_WARM, {
    upHint: [0, 0, 1],
    cap0: 0.025,
    cap1: 0.024,
  });
  mb.addTaperedLimb([-0.12, -0.06, 0.02], [0.04, -0.055, 0.04], 0.072, 0.058, 0.084, 0.052, LEATHER_DARK, {
    upHint: [0, 0, 1],
    cap0: 0.02,
    cap1: 0.02,
  });
  // Raised suede knuckle armor bridge across right dorsal hand
  mb.addTaperedLimb([0.078, 0.068, 0.118], [0.035, -0.155, 0.115], 0.028, 0.022, 0.024, 0.02, LEATHER_SUEDE, {
    upHint: [1, 0, 0],
    cap0: 0.014,
    cap1: 0.014,
  });

  // 3. Articulated 3-phalanx index trigger finger reaching forward along +X toward trigger
  addFingerChain(
    mb,
    [
      [0.075, 0.065, 0.102],
      [0.165, 0.075, 0.086],
      [0.235, 0.066, 0.042],
      [0.268, 0.048, -0.008],
    ],
    [0.029, 0.025, 0.021, 0.016],
    [0, 1, 0]
  );

  // 4. Middle, ring & pinky 3-phalanx tapered fingers wrapped organically around front & left (-Z) of grip
  const gripSpecs = [
    { y: -0.006, xOff: 0.012, scale: 1.04 }, // Middle (longest)
    { y: -0.074, xOff: -0.008, scale: 0.95 }, // Ring
    { y: -0.138, xOff: -0.028, scale: 0.82 }, // Pinky (slimmer & shorter)
  ];
  for (const f of gripSpecs) {
    const r = 0.028 * f.scale;
    addFingerChain(
      mb,
      [
        [0.068 + f.xOff, f.y, 0.105],
        [0.125 + f.xOff, f.y - 0.006, 0.035],
        [0.105 + f.xOff, f.y - 0.004, -0.072],
        [0.032 + f.xOff, f.y + 0.004, -0.108],
      ],
      [r, r * 0.9, r * 0.8, r * 0.64],
      [0, 1, 0]
    );
  }

  // 5. Sculpted thenar pad + anatomical thumb locked over left (-Z) grip tang (clearly legible to FPS camera)
  mb.addTaperedLimb([-0.14, 0.02, 0.02], [-0.045, 0.095, -0.075], 0.052, 0.046, 0.042, 0.038, LEATHER_DARK, {
    upHint: [0, 1, 0],
    cap0: 0.02,
    cap1: 0.02,
  });
  addThumbChain(
    mb,
    [
      [-0.045, 0.098, -0.088],
      [0.045, 0.128, -0.108],
      [0.128, 0.132, -0.096],
    ],
    [0.036, 0.03, 0.022],
    [0, 1, 0]
  );

  return mb.build({ creaseMinDot: 0.56 });
}

/**
 * Left-hand stylized warm-leather tactical glove cradling a rifle forend or compact sidearm support grip
 * in weapon-local space (+X muzzle, +Y up, -Z left flank facing camera).
 * Warm matte leather hue-separates cleanly from cool dark rifles while staying low-profile (y <= 0.082)
 * so ADS optics remain 100% unobstructed.
 */
export function buildGunLeftHandMesh(): BuiltMesh {
  const mb = new MeshBuilder();

  // 1. Sleek tapered forearm exiting steeply downward-left off the bottom edge (zero boxy slab!)
  mb.addTaperedLimb([-0.14, -0.125, -0.13], [-0.30, -0.32, -0.235], 0.074, 0.066, 0.094, 0.084, CUFF_SLATE, {
    upHint: [0, 1, 0],
    cap0: 0.018,
    cap1: 0.02,
  });
  mb.addTaperedLimb([-0.285, -0.305, -0.225], [-0.58, -0.68, -0.40], 0.092, 0.084, 0.122, 0.112, SLEEVE_DARK, {
    upHint: [0, 1, 0],
    cap0: 0.02,
    cap1: 0.03,
  });
  // Sculpted wrist strap + angled vambrace accent & slim cyan cyber seam
  mb.addTaperedLimb([-0.12, -0.105, -0.12], [-0.185, -0.175, -0.16], 0.082, 0.074, 0.086, 0.076, LEATHER_DARK, {
    upHint: [0, 1, 0],
    cap0: 0.012,
    cap1: 0.012,
  });
  mb.addTaperedLimb([-0.14, -0.11, -0.196], [-0.21, -0.185, -0.232], 0.011, 0.011, 0.011, 0.011, KNUCKLE_LED, {
    upHint: [0, 1, 0],
    emissive: 0.95,
  });

  // 2. Sculpted warm-leather dorsal hand & palm cradle clearly visible along the -Z (camera-facing) side of forend
  mb.addTaperedLimb([-0.125, -0.09, -0.12], [0.065, -0.048, -0.128], 0.074, 0.048, 0.102, 0.046, LEATHER_WARM, {
    upHint: [0, 0, -1],
    cap0: 0.024,
    cap1: 0.022,
  });
  mb.addTaperedLimb([-0.08, -0.088, -0.055], [0.085, -0.078, 0.025], 0.078, 0.044, 0.092, 0.04, LEATHER_DARK, {
    upHint: [0, 1, 0],
    cap0: 0.02,
    cap1: 0.02,
  });
  // Raised warm-suede knuckle bridge wrapping along lower-left edge of handguard (catches top light!)
  mb.addTaperedLimb([-0.045, -0.04, -0.158], [0.13, -0.032, -0.146], 0.026, 0.022, 0.024, 0.02, LEATHER_SUEDE, {
    upHint: [0, 1, 0],
    cap0: 0.014,
    cap1: 0.014,
  });

  // 3. Four articulated 3-phalanx support fingers wrapping naturally under and up the +Z right flank of forend
  const leftFingerSpecs = [
    { x: -0.068, scale: 0.84 }, // Pinky (closest to receiver)
    { x: -0.008, scale: 0.95 }, // Ring
    { x: 0.054, scale: 1.04 }, // Middle
    { x: 0.116, scale: 0.97 }, // Index (closest to muzzle)
  ];
  for (const f of leftFingerSpecs) {
    const r = 0.027 * f.scale;
    addFingerChain(
      mb,
      [
        [f.x, -0.072, -0.09],
        [f.x + 0.008, -0.098, 0.042],
        [f.x + 0.014, -0.038, 0.122],
        [f.x + 0.016, 0.038 * f.scale, 0.118],
      ],
      [r, r * 0.9, r * 0.8, r * 0.64],
      [1, 0, 0]
    );
  }

  // 4. Sculpted thenar pad + visible warm-leather C-clamp thumb bracing cleanly along upper-left forend rail
  // Strictly low profile (max Y <= 0.072) so ADS optics remain 100% clear while clearly showing a real hand in hip-fire!
  mb.addTaperedLimb([-0.105, -0.045, -0.135], [-0.01, 0.012, -0.142], 0.046, 0.04, 0.04, 0.034, LEATHER_WARM, {
    upHint: [0, 1, 0],
    cap0: 0.018,
    cap1: 0.018,
  });
  addThumbChain(
    mb,
    [
      [-0.01, 0.015, -0.142],
      [0.095, 0.048, -0.138],
      [0.195, 0.056, -0.118],
    ],
    [0.035, 0.029, 0.022],
    [0, 1, 0]
  );

  return mb.build({ creaseMinDot: 0.56 });
}

/**
 * V12.2.2 -> V12.3 Sculpted open-palm left tactical glove for Jiahao's Dragon-Step floor-plant
 * (weapon-local axes: +X forward downrange, +Y up, -Z left flank, +Z right flank).
 * Upgraded to anatomical tapered forearm + splayed 3-phalanx fingers with warm leather separation.
 */
export function buildGunLeftOpenHandMesh(): BuiltMesh {
  const mb = new MeshBuilder();

  // 1. Continuous tapered forearm sleeve -> sculpted wrist cuff -> palm angled cleanly from lower-left shoulder (zero vertical-stick pop!)
  mb.addTaperedLimb([-0.12, -0.04, -0.035], [-0.36, -0.2, -0.22], 0.082, 0.072, 0.098, 0.088, CUFF_SLATE, {
    upHint: [0, 1, 0],
    cap0: 0.02,
    cap1: 0.02,
  });
  mb.addTaperedLimb([-0.34, -0.185, -0.205], [-0.96, -0.58, -0.58], 0.096, 0.088, 0.132, 0.122, SLEEVE_DARK, {
    upHint: [0, 1, 0],
    cap0: 0.02,
    cap1: 0.03,
  });
  mb.addTaperedLimb([-0.1, -0.03, -0.018], [-0.17, -0.068, -0.064], 0.09, 0.078, 0.094, 0.082, LEATHER_DARK, {
    upHint: [0, 1, 0],
    cap0: 0.014,
    cap1: 0.014,
  });

  // 2. Sculpted trapezoidal open palm tilted gently forward-down for floor plant
  mb.addTaperedLimb([-0.105, -0.025, -0.008], [0.165, -0.044, 0.012], 0.084, 0.044, 0.118, 0.04, LEATHER_WARM, {
    upHint: [0, 1, 0],
    cap0: 0.025,
    cap1: 0.024,
  });
  mb.addTaperedLimb([-0.06, -0.056, -0.004], [0.145, -0.072, 0.012], 0.078, 0.026, 0.105, 0.024, LEATHER_DARK, {
    upHint: [0, 1, 0],
    cap0: 0.016,
    cap1: 0.016,
  });
  // Knuckle guard bridge & crisp cyan cyber seam across back of hand
  mb.addTaperedLimb([0.165, -0.026, -0.098], [0.172, -0.022, 0.112], 0.024, 0.02, 0.026, 0.022, LEATHER_SUEDE, {
    upHint: [0, 1, 0],
    cap0: 0.012,
    cap1: 0.012,
  });
  mb.addTaperedLimb([0.155, 0.002, -0.068], [0.158, 0.004, 0.082], 0.01, 0.01, 0.01, 0.01, KNUCKLE_LED, {
    upHint: [0, 1, 0],
    emissive: 0.95,
  });

  // 3. Four gracefully splayed 3-phalanx tapered fingers with realistic length cascade
  const splaySpecs = [
    { z0: -0.092, dz: -0.036, len: 0.80, r: 0.022 }, // Pinky (-Z outer left)
    { z0: -0.030, dz: -0.012, len: 0.95, r: 0.025 }, // Ring
    { z0: 0.032, dz: 0.012, len: 1.04, r: 0.027 }, // Middle
    { z0: 0.094, dz: 0.034, len: 0.96, r: 0.026 }, // Index (+Z inner)
  ];
  for (const f of splaySpecs) {
    const archY = Math.abs(f.z0) * 0.14;
    addFingerChain(
      mb,
      [
        [0.162, -0.044 + archY, f.z0],
        [0.162 + 0.105 * f.len, -0.062 + archY, f.z0 + f.dz * 0.45],
        [0.162 + 0.188 * f.len, -0.072 + archY, f.z0 + f.dz * 0.85],
        [0.162 + 0.252 * f.len, -0.074 + archY, f.z0 + f.dz * 1.15],
      ],
      [f.r, f.r * 0.88, f.r * 0.78, f.r * 0.62],
      [0, 1, 0]
    );
  }

  // 4. Sculpted thenar pad & splayed open left thumb on the +Z (inner) flank
  mb.addTaperedLimb([0.01, -0.042, 0.082], [0.095, -0.052, 0.148], 0.046, 0.036, 0.038, 0.032, LEATHER_WARM, {
    upHint: [0, 1, 0],
    cap0: 0.018,
    cap1: 0.018,
  });
  addThumbChain(
    mb,
    [
      [0.095, -0.052, 0.148],
      [0.175, -0.066, 0.215],
      [0.245, -0.072, 0.268],
    ],
    [0.034, 0.028, 0.021],
    [0, 1, 0]
  );

  return mb.build({ creaseMinDot: 0.56 });
}

/**
 * Right-hand stylized comic tactical glove for all 6 melee knife skins in knife-local space
 * (grip pivot centered near [0, 0, 0], handle along -Y, blade along +Y/-Z).
 * - 'closed': sculpted fingers & thumb wrapped organically around the knife handle (idle, draw, swing, catch).
 * - 'open': palm-up cupped catch posture with gracefully splayed 3-phalanx fingers beneath airborne tossed blades.
 */
export function buildKnifeRightHandMesh(pose: 'closed' | 'open'): BuiltMesh {
  const mb = new MeshBuilder();

  // 1. P1-2 De-planked anatomical forearm: narrow wrist (0.78x) -> angled vambrace -> wider off-screen sleeve
  // Exits steeper downward-bottom-right to cut forearm screen clutter by ~35% while staying grounded!
  mb.addTaperedLimb([0.072, -0.32, 0.065], [0.125, -0.60, 0.155], 0.076, 0.066, 0.096, 0.086, CUFF_SLATE, {
    upHint: [1, 0, 0],
    cap0: 0.02,
    cap1: 0.02,
  });
  mb.addTaperedLimb([0.118, -0.58, 0.148], [0.265, -1.68, 0.38], 0.095, 0.086, 0.142, 0.128, SLEEVE_DARK, {
    upHint: [1, 0, 0],
    cap0: 0.02,
    cap1: 0.03,
  });
  // Sculpted leather wrist strap + beveled forearm armor ridge + crisp hairline #4AE4FF seam
  mb.addTaperedLimb([0.065, -0.295, 0.055], [0.088, -0.385, 0.088], 0.084, 0.074, 0.088, 0.078, LEATHER_DARK, {
    upHint: [1, 0, 0],
    cap0: 0.012,
    cap1: 0.012,
  });
  mb.addTaperedLimb([0.128, -0.37, 0.025], [0.175, -0.57, 0.095], 0.032, 0.044, 0.038, 0.052, CUFF_SLATE, {
    upHint: [1, 0, 0],
    cap0: 0.014,
    cap1: 0.016,
  });
  mb.addTaperedLimb([0.146, -0.33, 0.042], [0.155, -0.385, 0.062], 0.01, 0.012, 0.01, 0.012, KNUCKLE_LED, {
    upHint: [1, 0, 0],
    emissive: 0.95,
  });

  if (pose === 'closed') {
    // 2. Sculpted trapezoidal warm-leather back-of-hand & inner palm heel hugging the knife grip
    mb.addTaperedLimb([0.072, -0.305, 0.055], [0.078, -0.058, -0.018], 0.072, 0.048, 0.104, 0.046, LEATHER_WARM, {
      upHint: [1, 0, 0],
      cap0: 0.024,
      cap1: 0.022,
    });
    mb.addTaperedLimb([0.032, -0.28, 0.068], [0.02, -0.085, 0.045], 0.064, 0.054, 0.076, 0.05, LEATHER_DARK, {
      upHint: [1, 0, 0],
      cap0: 0.02,
      cap1: 0.02,
    });
    // Sculpted suede knuckle armor ridge across the 4 MCP joints
    mb.addTaperedLimb([0.095, -0.048, -0.068], [0.088, -0.258, -0.048], 0.026, 0.022, 0.022, 0.018, LEATHER_SUEDE, {
      upHint: [1, 0, 0],
      cap0: 0.014,
      cap1: 0.014,
    });

    // 3. Four anatomically cascading 3-phalanx tapered fingers wrapped organically around -Z front & -X flank
    // (Natural length/width hierarchy: Index > Middle longest > Ring > Pinky slimmer & tucked!)
    const knifeFingerSpecs = [
      { y: -0.052, zBoost: -0.008, scale: 0.96 }, // Index (highest near hilt guard)
      { y: -0.118, zBoost: -0.014, scale: 1.04 }, // Middle (proudest arch)
      { y: -0.184, zBoost: -0.008, scale: 0.94 }, // Ring
      { y: -0.246, zBoost: 0.002, scale: 0.80 }, // Pinky (slimmer & tucked)
    ];
    for (const f of knifeFingerSpecs) {
      const r = 0.028 * f.scale;
      addFingerChain(
        mb,
        [
          [0.082, f.y, -0.052],
          [0.012, f.y - 0.004, -0.096 + f.zBoost],
          [-0.074, f.y - 0.002, -0.066 + f.zBoost * 0.5],
          [-0.078, f.y + 0.006, 0.018],
        ],
        [r, r * 0.9, r * 0.8, r * 0.65],
        [0, 1, 0]
      );
    }

    // 4. Sculpted thenar thumb muscle mound + articulated thumb locking across upper-left handle bolster
    mb.addTaperedLimb([-0.018, -0.235, 0.082], [-0.065, -0.118, 0.062], 0.05, 0.042, 0.04, 0.035, LEATHER_DARK, {
      upHint: [0, 1, 0],
      cap0: 0.02,
      cap1: 0.018,
    });
    addThumbChain(
      mb,
      [
        [-0.065, -0.112, 0.058],
        [-0.092, -0.032, 0.012],
        [-0.062, 0.014, -0.052],
      ],
      [0.035, 0.029, 0.022],
      [1, 0, 0]
    );
  } else {
    // 'open' palm-up ready-to-catch posture with gracefully cupped, splayed 3-phalanx fingers
    mb.addTaperedLimb([0.062, -0.295, 0.048], [0.042, -0.215, -0.125], 0.082, 0.044, 0.114, 0.04, LEATHER_WARM, {
      upHint: [0, 1, 0],
      cap0: 0.024,
      cap1: 0.022,
    });
    mb.addTaperedLimb([0.068, -0.268, 0.038], [0.046, -0.192, -0.105], 0.074, 0.026, 0.10, 0.024, LEATHER_DARK, {
      upHint: [0, 1, 0],
      cap0: 0.016,
      cap1: 0.016,
    });
    // Knuckle bar across cupped palm edge
    mb.addTaperedLimb([-0.052, -0.20, -0.128], [0.132, -0.228, -0.118], 0.024, 0.02, 0.022, 0.018, LEATHER_SUEDE, {
      upHint: [0, 1, 0],
      cap0: 0.012,
      cap1: 0.012,
    });

    // 4 cupped catch fingers with authentic length cascade
    const openSpecs = [
      { x0: -0.052, dx: -0.028, len: 0.96, r: 0.025 }, // Index (-X inner)
      { x0: 0.008, dx: -0.006, len: 1.04, r: 0.026 }, // Middle
      { x0: 0.068, dx: 0.016, len: 0.94, r: 0.024 }, // Ring
      { x0: 0.124, dx: 0.036, len: 0.78, r: 0.021 }, // Pinky (+X outer)
    ];
    for (const f of openSpecs) {
      addFingerChain(
        mb,
        [
          [f.x0, -0.212, -0.125],
          [f.x0 + f.dx * 0.5, -0.182, -0.125 - 0.088 * f.len],
          [f.x0 + f.dx * 0.9, -0.132, -0.125 - 0.152 * f.len],
          [f.x0 + f.dx * 1.15, -0.072, -0.125 - 0.192 * f.len],
        ],
        [f.r, f.r * 0.88, f.r * 0.78, f.r * 0.62],
        [0, 1, 0]
      );
    }

    // Splayed open thumb poised on the -X inner edge ready to clamp onto falling handle
    mb.addTaperedLimb([-0.022, -0.25, 0.005], [-0.105, -0.20, -0.015], 0.046, 0.036, 0.038, 0.032, LEATHER_WARM, {
      upHint: [0, 1, 0],
      cap0: 0.018,
      cap1: 0.018,
    });
    addThumbChain(
      mb,
      [
        [-0.105, -0.20, -0.015],
        [-0.175, -0.145, -0.052],
        [-0.215, -0.082, -0.092],
      ],
      [0.034, 0.028, 0.021],
      [0, 1, 0]
    );
  }

  return mb.build({ creaseMinDot: 0.56 });
}

/**
 * Left-hand stylized comic tactical glove in knife-local space for two-hand knife inspects.
 * Built directly with outward-wound tapered limbs (never negative-scaled) for strictly positive signed volume.
 */
export function buildKnifeLeftHandMesh(): BuiltMesh {
  const mb = new MeshBuilder();

  // 1. Mirrored anatomical left forearm sleeve exiting steeply down-left (-X, -Y, +Z)
  mb.addTaperedLimb([-0.072, -0.32, 0.065], [-0.125, -0.6, 0.155], 0.076, 0.066, 0.096, 0.086, CUFF_SLATE, {
    upHint: [1, 0, 0],
    cap0: 0.02,
    cap1: 0.02,
  });
  mb.addTaperedLimb([-0.118, -0.58, 0.148], [-0.265, -1.68, 0.38], 0.095, 0.086, 0.142, 0.128, SLEEVE_DARK, {
    upHint: [1, 0, 0],
    cap0: 0.02,
    cap1: 0.03,
  });
  // Wrist strap + forearm armor plate + hairline cyan cuff seam
  mb.addTaperedLimb([-0.065, -0.295, 0.055], [-0.088, -0.385, 0.088], 0.084, 0.074, 0.088, 0.078, LEATHER_DARK, {
    upHint: [1, 0, 0],
    cap0: 0.012,
    cap1: 0.012,
  });
  mb.addTaperedLimb([-0.128, -0.37, 0.025], [-0.175, -0.57, 0.095], 0.032, 0.044, 0.038, 0.052, CUFF_SLATE, {
    upHint: [1, 0, 0],
    cap0: 0.014,
    cap1: 0.016,
  });
  mb.addTaperedLimb([-0.146, -0.33, 0.042], [-0.155, -0.385, 0.062], 0.01, 0.012, 0.01, 0.012, KNUCKLE_LED, {
    upHint: [1, 0, 0],
    emissive: 0.95,
  });

  // 2. Open cupped left palm poised to receive / support knife during two-hand inspect
  mb.addTaperedLimb([-0.062, -0.295, 0.048], [-0.042, -0.215, -0.125], 0.082, 0.044, 0.114, 0.04, LEATHER_WARM, {
    upHint: [0, 1, 0],
    cap0: 0.024,
    cap1: 0.022,
  });
  mb.addTaperedLimb([-0.068, -0.268, 0.038], [-0.046, -0.192, -0.105], 0.074, 0.026, 0.1, 0.024, LEATHER_DARK, {
    upHint: [0, 1, 0],
    cap0: 0.016,
    cap1: 0.016,
  });
  mb.addTaperedLimb([0.052, -0.2, -0.128], [-0.132, -0.228, -0.118], 0.024, 0.02, 0.022, 0.018, LEATHER_SUEDE, {
    upHint: [0, 1, 0],
    cap0: 0.012,
    cap1: 0.012,
  });

  // 3. Four mirrored 3-phalanx fingers (Index inner +X -> Pinky outer -X)
  const leftOpenSpecs = [
    { x0: 0.052, dx: 0.028, len: 0.96, r: 0.025 }, // Index (+X inner)
    { x0: -0.008, dx: 0.006, len: 1.04, r: 0.026 }, // Middle
    { x0: -0.068, dx: -0.016, len: 0.94, r: 0.024 }, // Ring
    { x0: -0.124, dx: -0.036, len: 0.78, r: 0.021 }, // Pinky (-X outer)
  ];
  for (const f of leftOpenSpecs) {
    addFingerChain(
      mb,
      [
        [f.x0, -0.212, -0.125],
        [f.x0 + f.dx * 0.5, -0.182, -0.125 - 0.088 * f.len],
        [f.x0 + f.dx * 0.9, -0.132, -0.125 - 0.152 * f.len],
        [f.x0 + f.dx * 1.15, -0.072, -0.125 - 0.192 * f.len],
      ],
      [f.r, f.r * 0.88, f.r * 0.78, f.r * 0.62],
      [0, 1, 0]
    );
  }

  // 4. Inner +X thumb ready to admire/stroke the blade bolster
  mb.addTaperedLimb([0.022, -0.25, 0.005], [0.105, -0.2, -0.015], 0.046, 0.036, 0.038, 0.032, LEATHER_WARM, {
    upHint: [0, 1, 0],
    cap0: 0.018,
    cap1: 0.018,
  });
  addThumbChain(
    mb,
    [
      [0.105, -0.2, -0.015],
      [0.175, -0.145, -0.052],
      [0.215, -0.082, -0.092],
    ],
    [0.034, 0.028, 0.021],
    [0, 1, 0]
  );

  return mb.build({ creaseMinDot: 0.56 });
}

// V13.1 Iconic Iced Black Tea PET Bottle Palette (lemon-yellow + crimson label + amber tea + icy frost)
const TEA_AMBER: Vec3 = [0.56, 0.165, 0.04]; // #8F2A0A rich caramel iced black tea liquid
const TEA_HIGHLIGHT: Vec3 = [0.82, 0.35, 0.085]; // #D15916 warm translucent amber rim/shoulder ribs
const LABEL_YELLOW: Vec3 = [1.0, 0.84, 0.08]; // #FFD614 unmistakable lemon-yellow label sleeve
const LABEL_RED: Vec3 = [0.92, 0.12, 0.11]; // #EB1F1C bold red iconic iced tea band & emblem
const ICE_FROST: Vec3 = [0.76, 0.96, 1.0]; // #C2F5FF chilled frost diamond crystal highlight
const CAP_YELLOW: Vec3 = [1.0, 0.79, 0.05]; // #FFC90D iconic bright yellow PET neck ring
const BOTTLE_CLEAR: Vec3 = [0.86, 0.92, 0.95]; // #DBEBF2 frosted translucent PET neck/lip
const TEA_THROAT: Vec3 = [0.22, 0.06, 0.02]; // #380F05 dark hollow open mouth throat

/**
 * V13.1 Hunter Jiahao (威龙) First-Person Right-Hand Thumbs-Down Gesture Mesh
 * in viewmodel-aligned local space (+X right, +Y up, -Z forward, +Z toward player).
 * Neutral pose (rotZ = 0) holds the fist in a crisp 3/4 side silhouette with the sculpted thumb
 * pointing straight DOWN (-Y) for instant comic-ink readability; forearm stays nearly coaxial
 * along +Z so pronation roll flips naturally without clipping upward.
 */
export function buildJiahaoThumbsDownHandMesh(): BuiltMesh {
  const mb = new MeshBuilder();

  // 1. Nearly coaxial tapered right forearm extending cleanly back & slightly down-right (+Z)
  mb.addTaperedLimb([0.045, 0.015, 0.19], [0.105, -0.04, 0.54], 0.074, 0.068, 0.094, 0.086, CUFF_SLATE, {
    upHint: [0, 1, 0],
    cap0: 0.02,
    cap1: 0.02,
  });
  mb.addTaperedLimb([0.098, -0.036, 0.51], [0.22, -0.17, 1.48], 0.092, 0.084, 0.138, 0.126, SLEEVE_DARK, {
    upHint: [0, 1, 0],
    cap0: 0.02,
    cap1: 0.03,
  });
  // Sculpted leather wrist strap + beveled cuff armor + hairline #4AE4FF cyber seam
  mb.addTaperedLimb([0.038, 0.018, 0.165], [0.062, 0.002, 0.255], 0.082, 0.074, 0.086, 0.078, LEATHER_DARK, {
    upHint: [0, 1, 0],
    cap0: 0.012,
    cap1: 0.012,
  });
  mb.addTaperedLimb([0.095, 0.055, 0.24], [0.145, 0.032, 0.44], 0.028, 0.04, 0.034, 0.048, CUFF_SLATE, {
    upHint: [0, 1, 0],
    cap0: 0.014,
    cap1: 0.016,
  });
  mb.addTaperedLimb([0.118, 0.068, 0.22], [0.128, 0.062, 0.285], 0.01, 0.011, 0.01, 0.011, KNUCKLE_LED, {
    upHint: [0, 1, 0],
    emissive: 0.95,
  });

  // 2. Compact clenched right fist body (dorsal warm leather on -X/top-front, inner grip pad on +X)
  mb.addTaperedLimb([0.032, 0.024, 0.165], [-0.012, 0.036, -0.088], 0.076, 0.058, 0.102, 0.062, LEATHER_WARM, {
    upHint: [1, 0, 0],
    cap0: 0.024,
    cap1: 0.024,
  });
  mb.addTaperedLimb([0.048, 0.022, 0.12], [0.036, 0.028, -0.062], 0.056, 0.048, 0.064, 0.048, LEATHER_DARK, {
    upHint: [0, 1, 0],
    cap0: 0.02,
    cap1: 0.02,
  });
  // Raised warm-suede knuckle armor bar across the 4 stacked clenched fingers (catches top light!)
  mb.addTaperedLimb([-0.055, -0.058, -0.102], [-0.052, 0.128, -0.092], 0.028, 0.024, 0.024, 0.02, LEATHER_SUEDE, {
    upHint: [0, 0, 1],
    cap0: 0.014,
    cap1: 0.014,
  });

  // 3. Four tightly clenched 3-phalanx fingers stacked bottom (Index) -> top (Pinky) in pronated thumbs-down fist
  const fistFingerSpecs = [
    { y: -0.042, zBoost: -0.014, scale: 0.98 }, // Index (closest to downward thumb)
    { y: 0.016, zBoost: -0.022, scale: 1.05 }, // Middle (proudest clenched profile)
    { y: 0.072, zBoost: -0.014, scale: 0.94 }, // Ring
    { y: 0.122, zBoost: -0.002, scale: 0.80 }, // Pinky (top edge of inverted fist)
  ];
  for (const f of fistFingerSpecs) {
    const r = 0.029 * f.scale;
    addFingerChain(
      mb,
      [
        [-0.042, f.y, -0.078],
        [-0.068, f.y, -0.148 + f.zBoost],
        [0.012, f.y - 0.004, -0.164 + f.zBoost * 0.7],
        [0.068, f.y - 0.006, -0.096],
      ],
      [r, r * 0.94, r * 0.84, r * 0.68],
      [0, 1, 0]
    );
  }

  // 4. HERO DOWNWARD THUMB — sculpted thenar root + bold vertical 2-phalanx thumb pointing straight DOWN (-Y)
  mb.addTaperedLimb([0.018, -0.02, 0.055], [-0.018, -0.072, -0.036], 0.058, 0.048, 0.048, 0.042, LEATHER_WARM, {
    upHint: [1, 0, 0],
    cap0: 0.022,
    cap1: 0.02,
  });
  addThumbChain(
    mb,
    [
      [-0.022, -0.078, -0.042],
      [-0.032, -0.192, -0.066],
      [-0.026, -0.305, -0.052],
    ],
    [0.044, 0.037, 0.029],
    [1, 0, 0]
  );

  return mb.build({ creaseMinDot: 0.54 });
}

/**
 * V13.1 Iconic 500ml Iced Black Tea PET Bottle Mesh (classic lemon-yellow & crimson label,
 * rich amber tea liquid, frosted crystal highlight & bright yellow safety neck collar).
 * Centered at [0, 0, 0], vertical axis along +Y (base y=-0.34, open drinking lip y=+0.34).
 * Strictly outward-wound closed primitives (computeSignedVolume > 0).
 */
export function buildIcedTeaBottleMesh(): BuiltMesh {
  const mb = new MeshBuilder();

  // 1. Molded PET petal base + rich amber lower tea belly
  mb.addCylinder(0.106, 0.09, 0.08, 12, 'y', TEA_AMBER, { pos: [0, -0.3, 0] });
  // Subtle petal-foot ridges around bottom edge for crisp comic silhouette
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    mb.addCylinder(0.032, 0.026, 0.052, 8, 'y', TEA_HIGHLIGHT, {
      pos: [Math.cos(a) * 0.076, -0.312, Math.sin(a) * 0.076],
    });
  }
  mb.addCylinder(0.112, 0.106, 0.13, 12, 'y', TEA_AMBER, { pos: [0, -0.195, 0] });
  // Amber grip waist rib right below label
  mb.addCylinder(0.115, 0.115, 0.022, 12, 'y', TEA_HIGHLIGHT, { pos: [0, -0.145, 0] });

  // 2. Iconic Lemon-Yellow & Bold Red Iced Black Tea Label Sleeve (y = -0.13 .. +0.11)
  mb.addCylinder(0.114, 0.114, 0.24, 12, 'y', LABEL_YELLOW, { pos: [0, -0.01, 0] });
  // Upper, center & lower crimson label bands (flush sleek cylindrical silhouette, zero boxy protrusions!)
  mb.addCylinder(0.117, 0.117, 0.028, 12, 'y', LABEL_RED, { pos: [0, 0.098, 0] });
  mb.addCylinder(0.1165, 0.1165, 0.074, 12, 'y', LABEL_RED, { pos: [0, -0.008, 0], rot: [0.09, 0, -0.11] });
  mb.addCylinder(0.117, 0.117, 0.028, 12, 'y', LABEL_RED, { pos: [0, -0.116, 0] });
  // Four chilled ice-frost diamonds embedded flush around the crimson sash
  mb.addOctahedron(0.036, ICE_FROST, { pos: [0, 0.002, 0.104], emissive: 0.42 });
  mb.addOctahedron(0.036, ICE_FROST, { pos: [0, 0.002, -0.104], emissive: 0.42 });
  mb.addOctahedron(0.036, ICE_FROST, { pos: [-0.104, 0.002, 0], emissive: 0.42 });
  mb.addOctahedron(0.036, ICE_FROST, { pos: [0.104, 0.002, 0], emissive: 0.42 });

  // 3. Tapered translucent amber upper shoulder with crisp molded grip ribs
  mb.addCylinder(0.098, 0.112, 0.065, 12, 'y', TEA_AMBER, { pos: [0, 0.142, 0] });
  mb.addCylinder(0.106, 0.106, 0.018, 12, 'y', TEA_HIGHLIGHT, { pos: [0, 0.152, 0] });
  mb.addCylinder(0.056, 0.098, 0.085, 12, 'y', TEA_AMBER, { pos: [0, 0.214, 0] });
  mb.addCylinder(0.078, 0.078, 0.016, 12, 'y', TEA_HIGHLIGHT, { pos: [0, 0.215, 0] });

  // 4. Frosted PET neck + iconic bright yellow safety collar + open drinking lip
  mb.addCylinder(0.046, 0.055, 0.042, 10, 'y', BOTTLE_CLEAR, { pos: [0, 0.274, 0] });
  mb.addCylinder(0.054, 0.054, 0.024, 10, 'y', CAP_YELLOW, { pos: [0, 0.292, 0] });
  mb.addCylinder(0.045, 0.045, 0.04, 10, 'y', BOTTLE_CLEAR, { pos: [0, 0.32, 0] });
  // Dark tea rim accent at open bottle mouth
  mb.addCylinder(0.032, 0.032, 0.012, 10, 'y', TEA_THROAT, { pos: [0, 0.34, 0] });

  return mb.build({ creaseMinDot: 0.5 });
}

/**
 * V13.1 Hunter Jiahao Right-Hand Bottle-Grip Tactical Glove in bottle-local space
 * (centered around the 500ml bottle cylinder at [0,0,0], radius ~0.115, axis +Y).
 * Keeps the iconic yellow-red label exposed toward the camera while firmly cradling the bottle
 * for both chugging and pre-release basketball jumpshot cocking.
 */
export function buildJiahaoBottleGripHandMesh(): BuiltMesh {
  const mb = new MeshBuilder();

  // 1. Extended outward-right forearm sleeve & wrist cuff (stays off-screen even during steep downhill chug tilt!)
  mb.addTaperedLimb([0.165, -0.145, 0.098], [0.56, -0.32, 0.28], 0.074, 0.066, 0.096, 0.086, CUFF_SLATE, {
    upHint: [0, 1, 0],
    cap0: 0.02,
    cap1: 0.02,
  });
  mb.addTaperedLimb([0.52, -0.305, 0.265], [1.95, -0.68, 0.68], 0.094, 0.086, 0.142, 0.128, SLEEVE_DARK, {
    upHint: [0, 1, 0],
    cap0: 0.02,
    cap1: 0.03,
  });
  mb.addTaperedLimb([0.145, -0.132, 0.088], [0.245, -0.185, 0.142], 0.082, 0.072, 0.086, 0.076, LEATHER_DARK, {
    upHint: [0, 1, 0],
    cap0: 0.012,
    cap1: 0.012,
  });
  mb.addTaperedLimb([0.23, -0.15, 0.138], [0.305, -0.195, 0.18], 0.01, 0.011, 0.01, 0.011, KNUCKLE_LED, {
    upHint: [0, 1, 0],
    emissive: 0.95,
  });

  // 2. Sculpted warm-leather dorsal palm & dark inner palm cradling the +X/+Z flank of the bottle
  mb.addTaperedLimb([0.145, -0.128, 0.085], [0.138, 0.038, -0.028], 0.074, 0.048, 0.104, 0.046, LEATHER_WARM, {
    upHint: [1, 0, 0],
    cap0: 0.024,
    cap1: 0.022,
  });
  mb.addTaperedLimb([0.112, -0.105, 0.068], [0.108, 0.025, 0.012], 0.062, 0.046, 0.076, 0.044, LEATHER_DARK, {
    upHint: [1, 0, 0],
    cap0: 0.018,
    cap1: 0.018,
  });
  mb.addTaperedLimb([0.155, 0.055, -0.058], [0.142, -0.148, -0.042], 0.025, 0.021, 0.022, 0.018, LEATHER_SUEDE, {
    upHint: [1, 0, 0],
    cap0: 0.013,
    cap1: 0.013,
  });

  // 3. Four 3-phalanx fingers curving organically around the -Z front & -X flank of the bottle (r ≈ 0.128)
  const bottleFingerSpecs = [
    { y: 0.045, scale: 0.96 }, // Index
    { y: -0.015, scale: 1.04 }, // Middle
    { y: -0.075, scale: 0.95 }, // Ring
    { y: -0.132, scale: 0.82 }, // Pinky
  ];
  for (const f of bottleFingerSpecs) {
    const r = 0.026 * f.scale;
    addFingerChain(
      mb,
      [
        [0.138, f.y, -0.048],
        [0.078, f.y - 0.002, -0.136],
        [-0.048, f.y - 0.004, -0.138],
        [-0.126, f.y + 0.002, -0.062],
      ],
      [r, r * 0.9, r * 0.8, r * 0.66],
      [0, 1, 0]
    );
  }

  // 4. Sculpted thenar pad + thumb clamping across the camera-facing +Z side of the bottle
  mb.addTaperedLimb([0.098, -0.088, 0.098], [0.022, -0.012, 0.138], 0.048, 0.04, 0.04, 0.034, LEATHER_DARK, {
    upHint: [0, 1, 0],
    cap0: 0.018,
    cap1: 0.018,
  });
  addThumbChain(
    mb,
    [
      [0.018, -0.008, 0.138],
      [-0.068, 0.032, 0.132],
      [-0.124, 0.056, 0.082],
    ],
    [0.034, 0.028, 0.022],
    [0, 1, 0]
  );

  return mb.build({ creaseMinDot: 0.56 });
}

/**
 * V13.1 Hunter Jiahao Right-Hand Basketball "Gooseneck" Follow-Through Mesh
 * in viewmodel-aligned local space (+X right, +Y up, -Z forward).
 * Forearm extends cleanly up-forward from lower-right; wrist snaps sharply down-forward (~75deg)
 * with splayed shooting fingertips hanging in classic jump-shot follow-through form!
 */
export function buildJiahaoFollowThroughHandMesh(): BuiltMesh {
  const mb = new MeshBuilder();

  // 1. Extended shooting forearm reaching proudly upward-forward from lower-right (aligned with grip hand corridor!)
  mb.addTaperedLimb([0.02, -0.02, 0.05], [0.34, -0.28, 0.34], 0.072, 0.064, 0.094, 0.084, CUFF_SLATE, {
    upHint: [1, 0, 0],
    cap0: 0.02,
    cap1: 0.02,
  });
  mb.addTaperedLimb([0.32, -0.265, 0.32], [1.45, -0.96, 1.02], 0.092, 0.082, 0.142, 0.128, SLEEVE_DARK, {
    upHint: [1, 0, 0],
    cap0: 0.02,
    cap1: 0.03,
  });
  mb.addTaperedLimb([0.014, -0.012, 0.032], [0.092, -0.078, 0.11], 0.08, 0.072, 0.084, 0.076, LEATHER_DARK, {
    upHint: [1, 0, 0],
    cap0: 0.012,
    cap1: 0.012,
  });
  mb.addTaperedLimb([0.095, -0.048, 0.098], [0.155, -0.098, 0.152], 0.01, 0.011, 0.01, 0.011, KNUCKLE_LED, {
    upHint: [1, 0, 0],
    emissive: 0.95,
  });

  // 2. Gooseneck broken wrist & downward-angled dorsal palm (back of hand facing up-camera!)
  mb.addTaperedLimb([0.0, 0.008, 0.02], [-0.018, -0.048, -0.175], 0.078, 0.044, 0.112, 0.04, LEATHER_WARM, {
    upHint: [0, 1, 0],
    cap0: 0.024,
    cap1: 0.022,
  });
  mb.addTaperedLimb([0.0, -0.018, 0.005], [-0.016, -0.075, -0.155], 0.072, 0.026, 0.098, 0.024, LEATHER_DARK, {
    upHint: [0, 1, 0],
    cap0: 0.016,
    cap1: 0.016,
  });
  // Suede knuckle crest right at the bend of the gooseneck wrist
  mb.addTaperedLimb([-0.108, -0.035, -0.178], [0.082, -0.056, -0.168], 0.025, 0.021, 0.022, 0.019, LEATHER_SUEDE, {
    upHint: [0, 1, 0],
    cap0: 0.013,
    cap1: 0.013,
  });

  // 3. Four splayed 3-phalanx follow-through fingers snapping downward-forward (Index & Middle slightly lower!)
  const followFingerSpecs = [
    { x0: -0.094, dx: -0.024, len: 0.98, dip: 0.195, r: 0.025 }, // Index (inner shooter guide)
    { x0: -0.034, dx: -0.006, len: 1.06, dip: 0.215, r: 0.026 }, // Middle (deepest flick point)
    { x0: 0.026, dx: 0.014, len: 0.94, dip: 0.175, r: 0.024 }, // Ring
    { x0: 0.082, dx: 0.034, len: 0.80, dip: 0.145, r: 0.021 }, // Pinky (outer splay)
  ];
  for (const f of followFingerSpecs) {
    addFingerChain(
      mb,
      [
        [f.x0, -0.052, -0.172],
        [f.x0 + f.dx * 0.45, -0.052 - f.dip * 0.42, -0.172 - 0.082 * f.len],
        [f.x0 + f.dx * 0.85, -0.052 - f.dip * 0.82, -0.172 - 0.132 * f.len],
        [f.x0 + f.dx * 1.15, -0.052 - f.dip * 1.12, -0.172 - 0.155 * f.len],
      ],
      [f.r, f.r * 0.88, f.r * 0.78, f.r * 0.62],
      [0, 1, 0]
    );
  }

  // 4. Relaxed shooting thumb pointing down-left (-X, -Y, -Z)
  mb.addTaperedLimb([-0.068, -0.042, -0.052], [-0.145, -0.098, -0.105], 0.044, 0.036, 0.036, 0.03, LEATHER_WARM, {
    upHint: [0, 1, 0],
    cap0: 0.018,
    cap1: 0.016,
  });
  addThumbChain(
    mb,
    [
      [-0.145, -0.098, -0.105],
      [-0.195, -0.168, -0.148],
      [-0.222, -0.228, -0.168],
    ],
    [0.033, 0.027, 0.021],
    [0, 1, 0]
  );

  return mb.build({ creaseMinDot: 0.56 });
}

/**
 * V13.1 Hunter Jiahao Anatomically Right-Side-Up Basketball Left Guide Hand Mesh
 * in viewmodel-aligned local space (+X right toward bottle, +Y up, -Z forward).
 * Inner palm faces RIGHT (+X) to cradle the left flank of the iced tea bottle;
 * 4 slightly splayed fingers reach upward-forward (+Y/-Z) with Index forward, Pinky back,
 * and the anatomical left thumb positioned cleanly on the UPPER-BACK (+Y/+Z) edge.
 * Forearm reaches far down-left off-screen so it never floats even on 21:9 ultrawide.
 */
export function buildJiahaoGuideLeftHandMesh(): BuiltMesh {
  const mb = new MeshBuilder();

  // 1. Steeper downward-left forearm exiting cleanly out bottom-left without slicing across crosshair
  mb.addTaperedLimb([-0.065, -0.145, 0.06], [-0.34, -0.52, 0.24], 0.072, 0.064, 0.094, 0.084, CUFF_SLATE, {
    upHint: [0, 1, 0],
    cap0: 0.02,
    cap1: 0.02,
  });
  mb.addTaperedLimb([-0.32, -0.49, 0.225], [-1.22, -1.68, 0.72], 0.092, 0.084, 0.144, 0.13, SLEEVE_DARK, {
    upHint: [0, 1, 0],
    cap0: 0.02,
    cap1: 0.03,
  });
  mb.addTaperedLimb([-0.055, -0.135, 0.052], [-0.145, -0.205, 0.098], 0.08, 0.072, 0.084, 0.076, LEATHER_DARK, {
    upHint: [0, 1, 0],
    cap0: 0.012,
    cap1: 0.012,
  });
  mb.addTaperedLimb([-0.14, -0.16, 0.092], [-0.21, -0.21, 0.128], 0.01, 0.011, 0.01, 0.011, KNUCKLE_LED, {
    upHint: [0, 1, 0],
    emissive: 0.95,
  });

  // 2. Sculpted vertical left palm (warm dorsal leather on -X left side, dark inner palm facing +X toward bottle!)
  mb.addTaperedLimb([-0.052, -0.125, 0.045], [-0.042, 0.095, -0.028], 0.046, 0.082, 0.042, 0.112, LEATHER_WARM, {
    upHint: [1, 0, 0],
    cap0: 0.022,
    cap1: 0.022,
  });
  mb.addTaperedLimb([-0.024, -0.105, 0.038], [-0.014, 0.085, -0.022], 0.026, 0.074, 0.024, 0.098, LEATHER_DARK, {
    upHint: [1, 0, 0],
    cap0: 0.016,
    cap1: 0.016,
  });
  // Suede dorsal knuckle ridge facing left-up
  mb.addTaperedLimb([-0.068, 0.095, -0.118], [-0.064, 0.078, 0.068], 0.023, 0.02, 0.021, 0.018, LEATHER_SUEDE, {
    upHint: [1, 0, 0],
    cap0: 0.012,
    cap1: 0.012,
  });

  // 3. Four upright splayed guide fingers (Index front -Z -> Pinky rear +Z), curving slightly right (+X) around bottle
  const guideSpecs = [
    { z0: -0.098, dz: -0.032, len: 0.96, r: 0.024 }, // Index (front)
    { z0: -0.042, dz: -0.014, len: 1.04, r: 0.025 }, // Middle (tallest)
    { z0: 0.016, dz: 0.008, len: 0.94, r: 0.023 }, // Ring
    { z0: 0.068, dz: 0.026, len: 0.78, r: 0.02 }, // Pinky (rear)
  ];
  for (const f of guideSpecs) {
    addFingerChain(
      mb,
      [
        [-0.038, 0.092, f.z0],
        [-0.024, 0.092 + 0.092 * f.len, f.z0 + f.dz * 0.45],
        [0.004, 0.092 + 0.168 * f.len, f.z0 + f.dz * 0.85],
        [0.034, 0.092 + 0.222 * f.len, f.z0 + f.dz * 1.15],
      ],
      [f.r, f.r * 0.88, f.r * 0.78, f.r * 0.62],
      [1, 0, 0]
    );
  }

  // 4. Anatomical upper-inner left thumb on the +Z/+Y (rear-top) edge pointing up-inward (100% right-side-up!)
  mb.addTaperedLimb([-0.028, -0.055, 0.072], [0.004, 0.028, 0.132], 0.044, 0.036, 0.036, 0.03, LEATHER_WARM, {
    upHint: [1, 0, 0],
    cap0: 0.018,
    cap1: 0.016,
  });
  addThumbChain(
    mb,
    [
      [0.004, 0.028, 0.132],
      [0.032, 0.108, 0.158],
      [0.058, 0.172, 0.152],
    ],
    [0.033, 0.027, 0.021],
    [1, 0, 0]
  );

  return mb.build({ creaseMinDot: 0.56 });
}

/**
 * V13.5 Hunter Jiahao Left-Hand Tactical C4 Sidearm Toss Hand Mesh
 * in viewmodel-aligned local space (+X right, +Y up, -Z forward).
 * Slightly cupped palm faces up-right (+Y/+X) to cradle the sticky C4 charge during the 85ms wind-up
 * and flick cleanly across into an athletic open-palm sidearm release follow-through.
 * Extended sleeve reaches far down-left-back so it never clips or floats on 21:9 ultrawide.
 */
export function buildJiahaoC4ThrowLeftHandMesh(): BuiltMesh {
  const mb = new MeshBuilder();

  // 1. Extended left tactical forearm & sleeve exiting cleanly out bottom-left (+Z / -X / -Y)
  mb.addTaperedLimb([-0.055, -0.055, 0.17], [-0.26, -0.24, 0.56], 0.074, 0.064, 0.094, 0.084, CUFF_SLATE, {
    upHint: [0, 1, 0],
    cap0: 0.02,
    cap1: 0.02,
  });
  mb.addTaperedLimb([-0.245, -0.225, 0.53], [-0.96, -0.88, 1.64], 0.092, 0.084, 0.144, 0.132, SLEEVE_DARK, {
    upHint: [0, 1, 0],
    cap0: 0.02,
    cap1: 0.03,
  });
  // Sculpted leather wrist strap + beveled outer guard + cyber-cyan hairline seam
  mb.addTaperedLimb([-0.048, -0.048, 0.145], [-0.115, -0.105, 0.255], 0.082, 0.072, 0.086, 0.076, LEATHER_DARK, {
    upHint: [0, 1, 0],
    cap0: 0.012,
    cap1: 0.012,
  });
  mb.addTaperedLimb([-0.12, -0.045, 0.22], [-0.185, -0.095, 0.41], 0.026, 0.036, 0.032, 0.044, CUFF_SLATE, {
    upHint: [0, 1, 0],
    cap0: 0.012,
    cap1: 0.014,
  });
  mb.addTaperedLimb([-0.138, -0.032, 0.215], [-0.155, -0.048, 0.295], 0.01, 0.011, 0.01, 0.011, KNUCKLE_LED, {
    upHint: [0, 1, 0],
    emissive: 0.95,
  });

  // 2. Cupped left palm (warm dorsal leather underneath/left, dark grip pad facing up-right toward C4)
  mb.addTaperedLimb([-0.042, -0.045, 0.135], [0.018, -0.022, -0.095], 0.088, 0.046, 0.112, 0.042, LEATHER_WARM, {
    upHint: [0, 1, 0],
    cap0: 0.022,
    cap1: 0.02,
  });
  mb.addTaperedLimb([-0.026, -0.024, 0.108], [0.022, -0.002, -0.078], 0.076, 0.026, 0.098, 0.024, LEATHER_DARK, {
    upHint: [0, 1, 0],
    cap0: 0.016,
    cap1: 0.016,
  });
  // Suede dorsal knuckle bar across outer-bottom edge
  mb.addTaperedLimb([-0.082, -0.044, -0.088], [0.088, -0.028, -0.098], 0.022, 0.02, 0.021, 0.019, LEATHER_SUEDE, {
    upHint: [0, 1, 0],
    cap0: 0.012,
    cap1: 0.012,
  });

  // 3. Four slightly cupped splayed fingers reaching forward (-Z) and curling slightly up (+Y) to support/flick C4
  const tossSpecs = [
    { x0: 0.074, dx: 0.036, yLift: 0.034, len: 0.98, r: 0.024 }, // Index (rightmost/inner)
    { x0: 0.024, dx: 0.012, yLift: 0.042, len: 1.06, r: 0.025 }, // Middle
    { x0: -0.028, dx: -0.012, yLift: 0.038, len: 0.96, r: 0.023 }, // Ring
    { x0: -0.076, dx: -0.034, yLift: 0.028, len: 0.8, r: 0.02 }, // Pinky (outer)
  ];
  for (const f of tossSpecs) {
    addFingerChain(
      mb,
      [
        [f.x0, -0.024, -0.086],
        [f.x0 + f.dx * 0.45, -0.018 + f.yLift * 0.45, -0.086 - 0.095 * f.len],
        [f.x0 + f.dx * 0.85, -0.002 + f.yLift * 0.95, -0.086 - 0.172 * f.len],
        [f.x0 + f.dx * 1.15, 0.026 + f.yLift * 1.35, -0.086 - 0.228 * f.len],
      ],
      [f.r, f.r * 0.9, f.r * 0.8, f.r * 0.64],
      [0, 1, 0]
    );
  }

  // 4. Anatomical inner-right left thumb (+X/+Y) curving gently forward to clamp top-edge of C4 brick
  mb.addTaperedLimb([0.048, -0.02, 0.068], [0.118, 0.028, -0.008], 0.046, 0.038, 0.038, 0.032, LEATHER_WARM, {
    upHint: [0, 1, 0],
    cap0: 0.018,
    cap1: 0.016,
  });
  addThumbChain(
    mb,
    [
      [0.118, 0.028, -0.008],
      [0.146, 0.062, -0.088],
      [0.132, 0.078, -0.156],
    ],
    [0.034, 0.028, 0.022],
    [0, 1, 0]
  );

  return mb.build({ creaseMinDot: 0.55 });
}

/**
 * V13.5 Hunter Jiahao Left-Hand Mini M57 Tactical Remote Detonator (Clacker) Mesh
 * in viewmodel-aligned local space (+X right, +Y up, -Z forward).
 * Left gloved hand grips a compact olive/gunmetal clacker body with short RF antenna,
 * glowing red/amber armed LED, and thumb positioned squarely over the top firing plunger.
 */
export function buildJiahaoC4DetonatorLeftHandMesh(): BuiltMesh {
  const mb = new MeshBuilder();
  const DET_OLIVE: Vec3 = [0.22, 0.27, 0.2];
  const DET_METAL: Vec3 = [0.17, 0.2, 0.25];
  const DET_GUNMETAL: Vec3 = [0.28, 0.32, 0.38];
  const DET_LED_RED: Vec3 = [1.0, 0.2, 0.14];
  const DET_LED_AMBER: Vec3 = [1.0, 0.56, 0.12];

  // 1. Left tactical forearm extending down-left-back cleanly off-screen
  mb.addTaperedLimb([-0.055, -0.095, 0.14], [-0.28, -0.34, 0.54], 0.074, 0.066, 0.095, 0.085, CUFF_SLATE, {
    upHint: [0, 1, 0],
    cap0: 0.02,
    cap1: 0.02,
  });
  mb.addTaperedLimb([-0.265, -0.32, 0.51], [-0.98, -1.04, 1.58], 0.092, 0.084, 0.142, 0.13, SLEEVE_DARK, {
    upHint: [0, 1, 0],
    cap0: 0.02,
    cap1: 0.03,
  });
  mb.addTaperedLimb([-0.048, -0.088, 0.12], [-0.12, -0.155, 0.235], 0.082, 0.072, 0.086, 0.076, LEATHER_DARK, {
    upHint: [0, 1, 0],
    cap0: 0.012,
    cap1: 0.012,
  });
  mb.addTaperedLimb([-0.132, -0.095, 0.21], [-0.152, -0.115, 0.29], 0.01, 0.011, 0.01, 0.011, KNUCKLE_LED, {
    upHint: [0, 1, 0],
    emissive: 0.95,
  });

  // 2. Compact M57-style tactical remote detonator housing gripped squarely in palm
  mb.addChamferBeamX(0.115, 0.24, 0.15, 0.018, DET_OLIVE, { pos: [0.025, 0.02, -0.045] });
  // Dark armored guard shroud & top firing switch collar
  mb.addBox(0.124, 0.072, 0.162, DET_METAL, { pos: [0.025, 0.115, -0.045] });
  mb.addBox(0.126, 0.032, 0.158, DET_GUNMETAL, { pos: [0.025, -0.092, -0.045] });
  // Raised crimson/gunmetal top firing plunger cap (pressed by thumb)
  mb.addCylinder(0.032, 0.036, 0.048, 10, 'y', DET_LED_RED, { pos: [0.025, 0.168, -0.022], emissive: 0.45 });
  // Short stubby RF detonator whip antenna on forward-left top corner
  mb.addCylinder(0.012, 0.015, 0.04, 8, 'y', DET_GUNMETAL, { pos: [-0.012, 0.168, -0.092] });
  mb.addCylinder(0.007, 0.01, 0.145, 8, 'y', DET_METAL, { pos: [-0.012, 0.248, -0.092] });
  // Shooter-facing (+Z) glowing armed status LED bar & amber signal pip
  mb.addBox(0.062, 0.018, 0.014, DET_LED_RED, { pos: [0.025, 0.112, 0.034], emissive: 1.0 });
  mb.addBox(0.022, 0.014, 0.014, DET_LED_AMBER, { pos: [0.058, 0.082, 0.034], emissive: 0.96 });

  // 3. Left palm & wrapped fingers gripping the clacker firmly from -X/front
  mb.addTaperedLimb([-0.048, -0.075, 0.11], [-0.045, 0.045, -0.055], 0.05, 0.076, 0.046, 0.094, LEATHER_WARM, {
    upHint: [1, 0, 0],
    cap0: 0.022,
    cap1: 0.022,
  });
  mb.addTaperedLimb([-0.068, 0.05, -0.105], [-0.068, -0.068, -0.095], 0.022, 0.02, 0.02, 0.018, LEATHER_SUEDE, {
    upHint: [1, 0, 0],
    cap0: 0.012,
    cap1: 0.012,
  });

  const gripSpecs = [
    { y: 0.068, r: 0.025 }, // Index
    { y: 0.018, r: 0.026 }, // Middle
    { y: -0.032, r: 0.024 }, // Ring
    { y: -0.078, r: 0.021 }, // Pinky
  ];
  for (const f of gripSpecs) {
    addFingerChain(
      mb,
      [
        [-0.042, f.y, -0.095],
        [-0.022, f.y, -0.145],
        [0.052, f.y - 0.004, -0.142],
        [0.092, f.y - 0.008, -0.072],
      ],
      [f.r, f.r * 0.92, f.r * 0.82, f.r * 0.66],
      [0, 1, 0]
    );
  }

  // 4. Sculpted left thumb arched cleanly over the top firing plunger (+Y/+Z)
  mb.addTaperedLimb([-0.022, 0.02, 0.055], [0.028, 0.118, 0.065], 0.046, 0.038, 0.038, 0.032, LEATHER_WARM, {
    upHint: [1, 0, 0],
    cap0: 0.018,
    cap1: 0.016,
  });
  addThumbChain(
    mb,
    [
      [0.028, 0.118, 0.065],
      [0.034, 0.192, 0.028],
      [0.026, 0.194, -0.028],
    ],
    [0.035, 0.029, 0.023],
    [1, 0, 0]
  );

  return mb.build({ creaseMinDot: 0.55 });
}
