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

  // 1. Continuous tapered forearm sleeve -> sculpted wrist cuff -> palm (zero gaps!)
  mb.addTaperedLimb([-0.12, -0.03, -0.015], [-0.36, -0.078, -0.068], 0.082, 0.072, 0.098, 0.088, CUFF_SLATE, {
    upHint: [0, 1, 0],
    cap0: 0.02,
    cap1: 0.02,
  });
  mb.addTaperedLimb([-0.34, -0.074, -0.064], [-1.14, -0.22, -0.22], 0.096, 0.088, 0.132, 0.122, SLEEVE_DARK, {
    upHint: [0, 1, 0],
    cap0: 0.02,
    cap1: 0.03,
  });
  mb.addTaperedLimb([-0.10, -0.026, -0.01], [-0.17, -0.042, -0.024], 0.09, 0.078, 0.094, 0.082, LEATHER_DARK, {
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
