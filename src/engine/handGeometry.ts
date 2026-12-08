import type { Vec3 } from './math3d';
import { MeshBuilder, type BuiltMesh } from './meshBuilder';

// Low-poly Borderlands comic mechanical tactical glove palette
const CHARCOAL_STEEL: Vec3 = [0.165, 0.184, 0.227]; // #2A2F3A armored back/palm/thumb/fingers
const DARK_CUFF: Vec3 = [0.102, 0.118, 0.157]; // #1A1E28 dark wrist cuff & sleeve
const KNUCKLE_GUNMETAL: Vec3 = [0.212, 0.239, 0.294]; // #363D4B mechanical knuckle joints
const KNUCKLE_LED: Vec3 = [0.29, 0.894, 1.0]; // #4AE4FF subtle emissive cyan LED bar (<=10% area)

/**
 * Right-hand comic mechanical tactical glove anchored at weapon pistol-grip local space
 * (+X muzzle, +Y top rail, +Z right flank, -Z left flank facing camera).
 * All primitives are closed outward-wound boxes (strictly positive signed volume).
 */
export function buildGunRightHandMesh(): BuiltMesh {
  const mb = new MeshBuilder();

  // 1. Dark wrist cuff & forearm sleeve extending back-right-down off lower-right frame
  mb.addBox(0.56, 0.23, 0.24, DARK_CUFF, {
    pos: [-0.42, -0.26, 0.24],
    rot: [0.18, -0.34, 0.36],
  });
  mb.addBox(0.16, 0.255, 0.265, KNUCKLE_GUNMETAL, {
    pos: [-0.2, -0.14, 0.14],
    rot: [0.14, -0.24, 0.28],
  });

  // 2. Armored palm heel & back-of-hand dorsal plate wrapping right side of pistol grip
  mb.addBox(0.24, 0.28, 0.085, CHARCOAL_STEEL, {
    pos: [-0.03, -0.04, 0.13],
    rot: [0, 0, -0.24],
  });
  mb.addBox(0.16, 0.26, 0.18, DARK_CUFF, {
    pos: [-0.12, -0.02, 0.03],
    rot: [0, 0, -0.24],
  });

  // 3. Mechanical knuckle armor bridge + 1 subtle emissive cyan knuckle LED strip
  mb.addBox(0.085, 0.25, 0.11, KNUCKLE_GUNMETAL, {
    pos: [0.08, -0.055, 0.125],
    rot: [0, 0, -0.24],
  });
  mb.addBox(0.032, 0.155, 0.024, KNUCKLE_LED, {
    pos: [0.095, -0.045, 0.182],
    rot: [0, 0, -0.24],
    emissive: 0.95,
  });

  // 4. Index trigger finger reaching forward along +X toward trigger
  mb.addBox(0.15, 0.058, 0.062, CHARCOAL_STEEL, {
    pos: [0.15, 0.075, 0.085],
    rot: [0, 0.26, -0.08],
  });
  mb.addBox(0.11, 0.052, 0.055, KNUCKLE_GUNMETAL, {
    pos: [0.23, 0.068, 0.032],
    rot: [0, 0.62, -0.16],
  });

  // 5. Middle, ring & pinky armored fingers wrapped tightly around front/left of pistol grip
  for (let i = 0; i < 3; i++) {
    const fy = -0.015 - i * 0.076;
    const fx = 0.095 - i * 0.022;
    mb.addBox(0.088, 0.058, 0.235, CHARCOAL_STEEL, {
      pos: [fx + 0.03, fy, -0.005],
      rot: [0, 0, -0.24],
    });
    mb.addBox(0.064, 0.052, 0.062, KNUCKLE_GUNMETAL, {
      pos: [fx - 0.015, fy + 0.005, -0.112],
      rot: [0, 0, -0.24],
    });
  }

  // 6. Thumb locked over left (-Z) grip tang (clearly legible from first-person camera)
  mb.addBox(0.16, 0.074, 0.075, CHARCOAL_STEEL, {
    pos: [-0.03, 0.115, -0.105],
    rot: [0.14, -0.18, 0.18],
  });
  mb.addBox(0.11, 0.064, 0.064, KNUCKLE_GUNMETAL, {
    pos: [0.085, 0.132, -0.112],
    rot: [0.1, -0.24, 0.04],
  });

  return mb.build();
}

/**
 * Left-hand comic mechanical tactical glove cradling a rifle forend or compact sidearm support grip
 * in weapon-local space (+X muzzle, +Y up, -Z left flank facing camera).
 * Kept low-profile (y <= 0.085) so optics and ADS sightlines remain 100% unobstructed.
 */
export function buildGunLeftHandMesh(): BuiltMesh {
  const mb = new MeshBuilder();

  // 1. Sleeker tapered left forearm sleeve angling cleanly downward off the bottom edge
  mb.addBox(0.56, 0.162, 0.168, DARK_CUFF, {
    pos: [-0.36, -0.33, -0.22],
    rot: [-0.26, 0.36, 0.56],
  });
  mb.addBox(0.145, 0.192, 0.204, KNUCKLE_GUNMETAL, {
    pos: [-0.18, -0.145, -0.148],
    rot: [-0.18, 0.3, 0.34],
  });

  // 2. Palm cradle under forend + armored left dorsal plate clearly legible to FPS camera (-Z)
  mb.addBox(0.27, 0.082, 0.215, DARK_CUFF, {
    pos: [0.02, -0.078, -0.015],
  });
  mb.addBox(0.26, 0.155, 0.076, CHARCOAL_STEEL, {
    pos: [-0.015, -0.028, -0.138],
    rot: [-0.14, 0.08, 0.06],
  });

  // 3. Mechanical knuckle armor ridge + crisp emissive cyan LED bar on left flank
  mb.addBox(0.22, 0.062, 0.088, KNUCKLE_GUNMETAL, {
    pos: [0.035, -0.032, -0.152],
    rot: [-0.12, 0.06, 0.04],
  });
  mb.addBox(0.145, 0.026, 0.024, KNUCKLE_LED, {
    pos: [0.04, -0.026, -0.198],
    rot: [-0.12, 0.06, 0.04],
    emissive: 0.95,
  });

  // 4. Four curled support fingers wrapping under and up the forend
  for (let i = 0; i < 4; i++) {
    const fx = -0.075 + i * 0.068;
    mb.addBox(0.052, 0.122, 0.064, CHARCOAL_STEEL, {
      pos: [fx, -0.035, 0.112],
      rot: [0.22, 0, 0],
    });
    mb.addBox(0.048, 0.062, 0.054, KNUCKLE_GUNMETAL, {
      pos: [fx, 0.028, 0.126],
      rot: [-0.26, 0, 0],
    });
  }

  // 5. Left thumb braced cleanly along lower-left forend rail (strictly low profile, never blocks ADS)
  mb.addBox(0.16, 0.062, 0.068, CHARCOAL_STEEL, {
    pos: [0.03, 0.038, -0.142],
    rot: [0.08, 0.12, 0.08],
  });
  mb.addBox(0.098, 0.054, 0.058, KNUCKLE_GUNMETAL, {
    pos: [0.15, 0.048, -0.128],
    rot: [0.05, 0.2, 0.04],
  });

  return mb.build();
}

/**
 * V12.2.2 Left-hand open-palm "push-up" tactical glove for Jiahao's Dragon-Step (BV1mKbk6gENe 00:35 / 00:58):
 * Detaches from the rifle forend on [Z] prone press and thrusts forward-left with spread fingers
 * as if planting the palm toward the floor, then snaps right back onto the forend on [Shift] cancel.
 * Weapon-local axes: +X forward downrange, +Y up, -Z left flank, +Z right flank.
 */
export function buildGunLeftOpenHandMesh(): BuiltMesh {
  const mb = new MeshBuilder();

  // 1. Continuous, solidly overlapping left forearm sleeve -> wrist cuff -> palm (zero floating gaps!)
  mb.addBox(1.12, 0.21, 0.22, DARK_CUFF, {
    pos: [-0.64, -0.13, -0.11],
    rot: [0.08, 0.18, 0.14],
  });
  mb.addBox(0.28, 0.225, 0.245, KNUCKLE_GUNMETAL, {
    pos: [-0.13, -0.032, -0.015],
    rot: [0.12, 0.12, -0.08],
  });

  // 2. Open palm & dorsal tactical armor plate welded cleanly onto the wrist cuff (tilted forward-down)
  mb.addBox(0.32, 0.082, 0.265, CHARCOAL_STEEL, {
    pos: [0.06, -0.018, 0.01],
    rot: [0.14, 0.08, -0.22],
  });
  mb.addBox(0.3, 0.068, 0.245, DARK_CUFF, {
    pos: [0.05, -0.062, 0.012],
    rot: [0.14, 0.08, -0.22],
  });

  // 3. Mechanical knuckle armor bridge + crisp cyan knuckle LED bar across the back of the hand
  mb.addBox(0.11, 0.082, 0.258, KNUCKLE_GUNMETAL, {
    pos: [0.18, -0.042, 0.01],
    rot: [0.14, 0.08, -0.22],
  });
  mb.addBox(0.032, 0.026, 0.175, KNUCKLE_LED, {
    pos: [0.188, 0.006, 0.01],
    rot: [0.14, 0.08, -0.22],
    emissive: 0.95,
  });

  // 4. Four clearly splayed armored fingers welded straight out of the knuckle bridge
  for (let i = 0; i < 4; i++) {
    const zSpread = (i - 1.5) * 0.076;
    const len1 = i === 1 || i === 2 ? 0.18 : 0.155;
    const len2 = i === 1 || i === 2 ? 0.12 : 0.1;
    mb.addBox(len1, 0.056, 0.056, CHARCOAL_STEEL, {
      pos: [0.275, -0.068 + Math.abs(zSpread) * 0.06, 0.01 + zSpread * 1.02],
      rot: [0.12, -zSpread * 0.82, -0.18],
    });
    mb.addBox(len2, 0.05, 0.05, KNUCKLE_GUNMETAL, {
      pos: [0.275 + len1 * 0.68, -0.088 + Math.abs(zSpread) * 0.06, 0.01 + zSpread * 1.24],
      rot: [0.12, -zSpread * 0.92, -0.06],
    });
  }

  // 5. Splayed left thumb welded cleanly to the right (+Z) palm flank toward the rifle
  mb.addBox(0.175, 0.062, 0.068, CHARCOAL_STEEL, {
    pos: [0.105, -0.048, 0.165],
    rot: [0.06, -0.52, -0.16],
  });
  mb.addBox(0.115, 0.054, 0.058, KNUCKLE_GUNMETAL, {
    pos: [0.195, -0.068, 0.242],
    rot: [0.06, -0.68, -0.08],
  });

  return mb.build();
}

/**
 * Right-hand comic mechanical tactical glove for all 6 melee knife skins in knife-local space
 * (grip pivot centered near [0, 0, 0], handle along -Y, blade along +Y/-Z).
 * - 'closed': fingers tightly wrapped around the knife handle for idle, draw, swing, and catch lock.
 * - 'open': palm-up splayed catch pose poised beneath airborne tossed blades during tossParabola.
 */
export function buildKnifeRightHandMesh(pose: 'closed' | 'open'): BuiltMesh {
  const mb = new MeshBuilder();

  // 1. Grounded dark wrist cuff & extended forearm sleeve exiting cleanly past bottom-right frame
  mb.addBox(0.225, 1.18, 0.225, DARK_CUFF, {
    pos: [0.22, -0.88, 0.3],
    rot: [-0.34, 0.14, 0.24],
  });
  mb.addBox(0.255, 0.16, 0.25, KNUCKLE_GUNMETAL, {
    pos: [0.085, -0.37, 0.11],
    rot: [-0.26, 0.1, 0.18],
  });

  if (pose === 'closed') {
    // 2. Palm base & armored right-side dorsal backplate flush against handle
    mb.addBox(0.105, 0.3, 0.22, CHARCOAL_STEEL, {
      pos: [0.095, -0.17, 0.035],
      rot: [-0.08, 0, 0.06],
    });
    mb.addBox(0.135, 0.28, 0.135, DARK_CUFF, {
      pos: [0.025, -0.18, 0.055],
    });

    // 3. Knuckle bridge armor + 1 subtle emissive cyan knuckle LED bar
    mb.addBox(0.11, 0.27, 0.082, KNUCKLE_GUNMETAL, {
      pos: [0.085, -0.16, -0.072],
      rot: [-0.06, 0, 0.05],
    });
    mb.addBox(0.024, 0.165, 0.028, KNUCKLE_LED, {
      pos: [0.145, -0.155, -0.078],
      rot: [-0.06, 0, 0.05],
      emissive: 0.95,
    });

    // 4. Four armored fingers curled around -Z front & -X flank of the knife handle
    for (let i = 0; i < 4; i++) {
      const fy = -0.055 - i * 0.076;
      mb.addBox(0.21, 0.058, 0.076, CHARCOAL_STEEL, {
        pos: [-0.005, fy, -0.082],
      });
      mb.addBox(0.068, 0.052, 0.092, KNUCKLE_GUNMETAL, {
        pos: [-0.092, fy, -0.03],
        rot: [0, 0.16, 0],
      });
    }

    // 5. Armored thumb locked across upper-left handle bolster
    mb.addBox(0.078, 0.145, 0.075, CHARCOAL_STEEL, {
      pos: [-0.068, -0.09, 0.062],
      rot: [0.22, 0, -0.34],
    });
    mb.addBox(0.068, 0.105, 0.065, KNUCKLE_GUNMETAL, {
      pos: [-0.085, 0.005, 0.015],
      rot: [0.46, 0, -0.22],
    });
  } else {
    // 'open' palm-up ready-to-catch posture positioned beneath spinning airborne knife
    mb.addBox(0.23, 0.105, 0.28, CHARCOAL_STEEL, {
      pos: [0.05, -0.23, -0.01],
      rot: [0.22, 0.12, -0.28],
    });
    mb.addBox(0.24, 0.085, 0.24, DARK_CUFF, {
      pos: [0.07, -0.265, 0.01],
      rot: [0.22, 0.12, -0.28],
    });

    // Knuckle bar + 1 subtle emissive cyan LED strip along outer hand rim
    mb.addBox(0.088, 0.095, 0.25, KNUCKLE_GUNMETAL, {
      pos: [0.16, -0.21, -0.04],
      rot: [0.2, 0.12, -0.28],
    });
    mb.addBox(0.024, 0.032, 0.16, KNUCKLE_LED, {
      pos: [0.205, -0.205, -0.045],
      rot: [0.2, 0.12, -0.28],
      emissive: 0.95,
    });

    // 4 splayed, slightly cupped upward catch fingers anticipating blade drop
    for (let i = 0; i < 4; i++) {
      const spread = (i - 1.5) * 0.074;
      const reach = i === 1 || i === 2 ? 0.155 : 0.132;
      mb.addBox(0.056, 0.058, reach, CHARCOAL_STEEL, {
        pos: [0.03 + spread, -0.175 + Math.abs(spread) * 0.14, -0.185],
        rot: [-0.36, -spread * 0.9, -0.2],
      });
      mb.addBox(0.05, 0.052, 0.095, KNUCKLE_GUNMETAL, {
        pos: [0.025 + spread * 1.18, -0.12 + Math.abs(spread) * 0.12, -0.275],
        rot: [-0.72, -spread * 1.0, -0.16],
      });
    }

    // Splayed open thumb ready to clamp onto falling handle
    mb.addBox(0.145, 0.068, 0.072, CHARCOAL_STEEL, {
      pos: [-0.115, -0.185, -0.02],
      rot: [0.15, 0.28, -0.52],
    });
    mb.addBox(0.1, 0.058, 0.062, KNUCKLE_GUNMETAL, {
      pos: [-0.195, -0.125, -0.055],
      rot: [0.24, 0.36, -0.68],
    });
  }

  return mb.build();
}
