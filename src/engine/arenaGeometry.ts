import { ARENA_HALF, getArenaConfig } from '../game/arenaLayout';
import { isTrainArenaId } from '../game/lootGenerator';
import type { ArenaId, ThemeMode } from '../game/types';
import type { Vec3 } from './math3d';
import { MeshBuilder, type BuiltMesh } from './meshBuilder';

export interface ArenaMeshPair {
  /** Large floor, walls, platforms, dais & ramps (rendered Pass 2 cel + Pass 3 creases, no inverted hull) */
  archMesh: BuiltMesh;
  /** Freestanding cover pillars, bunkers, parapets & corner obelisks (rendered full 3-pass cel + outline) */
  propsMesh: BuiltMesh;
}

const ENV_BRASS: Vec3 = [0.61, 0.48, 0.24];
const ENV_BRASS_LIGHT: Vec3 = [0.66, 0.52, 0.28];
const HAZARD_DARK: Vec3 = [0.09, 0.11, 0.15];
const ENV_MISTY_CYAN: Vec3 = [0.18, 0.50, 0.57];
const ENV_MISTY_CYAN_LIGHT: Vec3 = [0.16, 0.44, 0.54];
const ENV_CRIMSON: Vec3 = [0.74, 0.20, 0.25];
const ENV_CRIMSON_LIGHT: Vec3 = [0.68, 0.16, 0.22];
const TRAIN_FURNACE: Vec3 = [0.78, 0.40, 0.18];
const TRAIN_HEADLIGHT: Vec3 = [0.96, 0.91, 0.74];
const TRAIN_IRON: Vec3 = [0.16, 0.15, 0.17];
const NEON_MAGENTA: Vec3 = [0.76, 0.26, 0.50];
const NEON_VIOLET: Vec3 = [0.58, 0.34, 0.78];
const NEON_ORANGE: Vec3 = [0.80, 0.42, 0.20];

export function buildArenaMeshes(theme: ThemeMode, arenaId: ArenaId = 'plaza'): ArenaMeshPair {
  const light = theme === 'light';
  const isCitadel = arenaId === 'citadel';
  const isSky = arenaId === 'sky-islands';
  const isTrain = isTrainArenaId(arenaId);
  const isOrbitalTrain = arenaId === 'train-orbital';
  const isFoundryTrain = arenaId === 'train-foundry';
  const isSpeedrun = arenaId.startsWith('speedrun-');
  const isTower = arenaId === 'vertical-tower';
  const isDelve = arenaId === 'extraction-delve';
  const isHorde = arenaId === 'horde-bonk';
  const isViaduct = arenaId === 'neon-viaduct';
  const isReactor = arenaId === 'orbital-reactor';
  const isThrone = arenaId === 'vault-throne';
  const cfg = getArenaConfig(arenaId);
  const arch = new MeshBuilder();
  const props = new MeshBuilder();

  const floorBase: Vec3 = isCitadel || isThrone
    ? light
      ? [0.9, 0.85, 0.84]
      : [0.10, 0.08, 0.13]
    : light
      ? [0.84, 0.87, 0.92]
      : [0.14, 0.17, 0.24];
  const laneCol: Vec3 = isCitadel || isThrone
    ? light
      ? [0.83, 0.75, 0.75]
      : [0.18, 0.10, 0.16]
    : light
      ? [0.78, 0.82, 0.88]
      : [0.18, 0.22, 0.31];
  const wallCol: Vec3 = isCitadel
    ? light
      ? [0.82, 0.75, 0.76]
      : [0.16, 0.12, 0.17]
    : isOrbitalTrain
      ? light
        ? [0.76, 0.86, 0.96]
        : [0.15, 0.23, 0.34]
      : isFoundryTrain
        ? light
          ? [0.68, 0.62, 0.6]
          : [0.16, 0.13, 0.14]
        : isTrain
          ? light
            ? [0.82, 0.66, 0.46]
            : [0.32, 0.22, 0.15]
          : isSpeedrun
            ? light
              ? [0.82, 0.85, 0.92]
              : [0.15, 0.18, 0.26]
            : light
              ? [0.77, 0.81, 0.87]
              : [0.18, 0.22, 0.3];
  const wallCap: Vec3 = isCitadel
    ? light
      ? [0.58, 0.45, 0.48]
      : [0.3, 0.21, 0.23]
    : isOrbitalTrain
      ? light
        ? [0.46, 0.62, 0.8]
        : [0.24, 0.36, 0.52]
      : isFoundryTrain
        ? light
          ? [0.54, 0.32, 0.24]
          : [0.38, 0.18, 0.14]
        : isTrain
          ? light
            ? [0.56, 0.38, 0.22]
            : [0.46, 0.3, 0.16]
          : light
            ? [0.56, 0.62, 0.72]
            : [0.27, 0.33, 0.44];
  const platTop: Vec3 = isCitadel
    ? light
      ? [0.92, 0.87, 0.86]
      : [0.22, 0.16, 0.21]
    : isSky
      ? light
        ? [0.91, 0.95, 0.98]
        : [0.22, 0.3, 0.4]
      : isOrbitalTrain
        ? light
          ? [0.88, 0.94, 0.99]
          : [0.2, 0.28, 0.38]
        : isFoundryTrain
          ? light
            ? [0.76, 0.72, 0.7]
            : [0.18, 0.16, 0.18]
          : isTrain
            ? light
              ? [0.86, 0.78, 0.66]
              : [0.26, 0.22, 0.19]
            : isSpeedrun
              ? light
                ? [0.92, 0.94, 0.98]
                : [0.18, 0.22, 0.31]
              : light
                ? [0.88, 0.91, 0.95]
                : [0.22, 0.27, 0.36];
  const platSide: Vec3 = isCitadel
    ? light
      ? [0.72, 0.63, 0.65]
      : [0.13, 0.09, 0.14]
    : isSky
      ? light
        ? [0.66, 0.74, 0.84]
        : [0.14, 0.2, 0.29]
      : isOrbitalTrain
        ? light
          ? [0.58, 0.72, 0.88]
          : [0.12, 0.19, 0.3]
        : isFoundryTrain
          ? light
            ? [0.58, 0.42, 0.36]
            : [0.22, 0.12, 0.11]
          : isTrain
            ? light
              ? [0.72, 0.52, 0.32]
              : [0.34, 0.22, 0.14]
            : isSpeedrun
              ? light
                ? [0.7, 0.74, 0.84]
                : [0.11, 0.13, 0.2]
              : light
                ? [0.68, 0.73, 0.81]
                : [0.15, 0.19, 0.26];
  const skyRockCol: Vec3 = light ? [0.58, 0.52, 0.46] : [0.23, 0.2, 0.24];
  const skyRockDark: Vec3 = light ? [0.46, 0.41, 0.38] : [0.15, 0.14, 0.19];
  const rampDeck: Vec3 = isCitadel
    ? light
      ? [0.87, 0.81, 0.81]
      : [0.21, 0.15, 0.2]
    : isTrain
      ? light
        ? [0.82, 0.72, 0.58]
        : [0.3, 0.24, 0.19]
      : light
        ? [0.83, 0.87, 0.92]
        : [0.21, 0.26, 0.36];
  const pillarCol: Vec3 = isCitadel
    ? light
      ? [0.75, 0.66, 0.68]
      : [0.22, 0.15, 0.19]
    : isTrain
      ? light
        ? [0.68, 0.52, 0.36]
        : [0.29, 0.21, 0.16]
      : light
        ? [0.72, 0.77, 0.85]
        : [0.23, 0.28, 0.38];
  const pillarTrim: Vec3 = isCitadel
    ? light
      ? [0.58, 0.42, 0.44]
      : [0.36, 0.24, 0.22]
    : isTrain
      ? light
        ? [0.56, 0.38, 0.22]
        : [0.44, 0.28, 0.16]
      : light
        ? [0.52, 0.59, 0.7]
        : [0.32, 0.39, 0.52];
  const bunkerCol: Vec3 = isCitadel
    ? light
      ? [0.81, 0.73, 0.74]
      : [0.24, 0.17, 0.21]
    : isTrain
      ? light
        ? [0.76, 0.62, 0.44]
        : [0.34, 0.25, 0.18]
      : light
        ? [0.78, 0.82, 0.88]
        : [0.25, 0.31, 0.41];
  const envBrass: Vec3 = light ? ENV_BRASS_LIGHT : ENV_BRASS;
  const envMistyCyan: Vec3 = light ? ENV_MISTY_CYAN_LIGHT : ENV_MISTY_CYAN;
  const envCrimson: Vec3 = light ? ENV_CRIMSON_LIGHT : ENV_CRIMSON;
  const echoGlow: Vec3 = isThrone
    ? NEON_MAGENTA
    : isViaduct
      ? NEON_VIOLET
      : isReactor
        ? envMistyCyan
        : isCitadel
    ? envCrimson
    : isTower
      ? NEON_ORANGE
      : isDelve
        ? envBrass
        : isHorde
          ? NEON_VIOLET
          : isSky
            ? envMistyCyan
            : isOrbitalTrain
              ? envMistyCyan
              : isFoundryTrain
                ? envCrimson
                : isTrain
                  ? TRAIN_FURNACE
                  : arenaId === 'speedrun-2'
                    ? NEON_VIOLET
                    : arenaId === 'speedrun-3'
                      ? NEON_ORANGE
                      : arenaId === 'speedrun-4'
                        ? envMistyCyan
                        : arenaId === 'speedrun-5'
                          ? envCrimson
                          : envMistyCyan;
  const trimGold: Vec3 = isThrone
    ? envBrass
    : isViaduct
      ? NEON_MAGENTA
      : isReactor
        ? envBrass
        : isCitadel
    ? envBrass
    : isOrbitalTrain
      ? NEON_MAGENTA
      : isFoundryTrain
        ? TRAIN_FURNACE
        : isTrain
          ? envBrass
          : arenaId === 'speedrun-1'
            ? NEON_MAGENTA
            : arenaId === 'speedrun-2'
              ? envMistyCyan
              : envBrass;

  // 1. CLEAN UNIFIED KAIROS ARENA FLOOR (ONLY when cfg.hasGroundPlane !== false; Plaza & Citadel unchanged!)
  if (cfg.hasGroundPlane !== false) {
    arch.addQuad(
      [-ARENA_HALF, 0, ARENA_HALF],
      [ARENA_HALF, 0, ARENA_HALF],
      [ARENA_HALF, 0, -ARENA_HALF],
      [-ARENA_HALF, 0, -ARENA_HALF],
      floorBase,
      0
    );

    // Subtle inlaid N-S & E-W tactical approach avenues (flat +Y strips, no heavy black bars)
    arch.addQuad([-3.2, 0.008, 31.6], [3.2, 0.008, 31.6], [3.2, 0.008, -31.6], [-3.2, 0.008, -31.6], laneCol, 0);
    arch.addQuad([-31.6, 0.006, 3.2], [31.6, 0.006, 3.2], [31.6, 0.006, -3.2], [-31.6, 0.006, -3.2], laneCol, 0);

    // Central Dais / Reactor Core glowing concentric holographic rings
    if (isCitadel) {
      // Crimson Reactor Core deck rings + suspended orbital energy spire halos overhead
      arch.addHoop(3.75, 0.08, 24, 'xz', echoGlow, { pos: [0, cfg.daisY + 0.05, 0], emissive: 1.0 });
      arch.addHoop(2.35, 0.065, 20, 'xz', trimGold, { pos: [0, cfg.daisY + 0.05, 0], emissive: 1.0 });
      arch.addHoop(1.15, 0.05, 16, 'xz', echoGlow, { pos: [0, cfg.daisY + 0.05, 0], emissive: 1.0 });

      // 4 Corner reactor emitter nodes on cit-core rim (keeping central walk area & portal open)
      for (const sx of [-1, 1] as const) {
        for (const sz of [-1, 1] as const) {
          props.addBox(0.56, 0.72, 0.56, pillarCol, { pos: [sx * 3.85, cfg.daisY + 0.36, sz * 3.85] });
          props.addBox(0.64, 0.14, 0.64, trimGold, { pos: [sx * 3.85, cfg.daisY + 0.74, sz * 3.85], emissive: 0.9 });
          props.addOctahedron(0.24, echoGlow, { pos: [sx * 3.85, cfg.daisY + 1.08, sz * 3.85], emissive: 1.0 });
        }
      }

      // High suspended Crimson Orbital Reactor Spire Rings (dramatic skyline centerpiece)
      props.addHoop(5.2, 0.11, 28, 'xz', echoGlow, { pos: [0, 7.6, 0], emissive: 1.0 });
      props.addHoop(3.6, 0.09, 24, 'xz', trimGold, { pos: [0, 9.2, 0], rot: [0.16, 0, -0.14], emissive: 1.0 });
      props.addHoop(2.1, 0.08, 20, 'xz', echoGlow, { pos: [0, 10.6, 0], rot: [-0.14, 0, 0.18], emissive: 1.0 });
    } else if (isThrone) {
      // V14 Vault Throne: Imperial Obsidian-Gold Sovereign Dais Rings + Overhead Crown Halo + 4 Pillar Beacons
      arch.addHoop(6.2, 0.10, 28, 'xz', trimGold, { pos: [0, cfg.daisY + 0.06, 0], emissive: 1.0 });
      arch.addHoop(3.9, 0.08, 24, 'xz', echoGlow, { pos: [0, cfg.daisY + 0.06, 0], emissive: 1.0 });
      arch.addHoop(2.0, 0.065, 20, 'xz', trimGold, { pos: [0, cfg.daisY + 0.06, 0], emissive: 1.0 });
      props.addHoop(7.8, 0.14, 32, 'xz', trimGold, { pos: [0, 11.2, 0], emissive: 1.0 });
      props.addHoop(5.4, 0.11, 28, 'xz', echoGlow, { pos: [0, 12.6, 0], rot: [0.14, 0, -0.16], emissive: 1.0 });
      props.addHoop(3.2, 0.09, 22, 'xz', trimGold, { pos: [0, 13.9, 0], rot: [-0.15, 0, 0.15], emissive: 1.0 });
      for (const sx of [-1, 1] as const) {
        for (const sz of [-1, 1] as const) {
          props.addOctahedron(0.75, echoGlow, { pos: [sx * 14.0, 8.65, sz * 14.0], emissive: 1.0 });
          props.addHoop(1.25, 0.06, 16, 'xz', trimGold, { pos: [sx * 14.0, 8.65, sz * 14.0], emissive: 0.95 });
        }
      }
    } else {
      arch.addHoop(3.8, 0.07, 24, 'xz', echoGlow, { pos: [0, cfg.daisY + 0.04, 0], emissive: 1.0 });
      arch.addHoop(2.1, 0.055, 20, 'xz', trimGold, { pos: [0, cfg.daisY + 0.04, 0], emissive: 0.95 });
    }
  } else if (isViaduct) {
    // V14 Neon Viaduct: Overhead cyber-bridge light arches + North Apex Portal Halo
    for (const [az, ay, hw] of [
      [11.5, 3.0, 12.2],
      [-17.5, 3.0, 12.2],
      [-37.0, 6.0, 14.8],
    ] as const) {
      props.addBox(0.55, 6.2, 0.55, HAZARD_DARK, { pos: [-hw, ay + 3.1, az] });
      props.addBox(0.55, 6.2, 0.55, HAZARD_DARK, { pos: [hw, ay + 3.1, az] });
      props.addBox(hw * 2 + 0.6, 0.45, 0.55, echoGlow, { pos: [0, ay + 6.2, az], emissive: 1.0 });
      props.addBox(hw * 2 - 1.2, 0.16, 0.72, trimGold, { pos: [0, ay + 5.8, az], emissive: 0.95 });
    }
    arch.addHoop(4.2, 0.085, 24, 'xz', echoGlow, { pos: [0, 6.06, -52.0], emissive: 1.0 });
    arch.addHoop(2.4, 0.065, 20, 'xz', trimGold, { pos: [0, 6.06, -52.0], emissive: 1.0 });
  } else if (isReactor) {
    // V14 Orbital Reactor: Central Star-Core Dais Rings + Towering Suspended Gyroscopic Star-Core Rings
    arch.addHoop(4.8, 0.09, 26, 'xz', echoGlow, { pos: [0, cfg.daisY + 0.06, 0], emissive: 1.0 });
    arch.addHoop(2.6, 0.07, 20, 'xz', trimGold, { pos: [0, cfg.daisY + 0.06, 0], emissive: 1.0 });
    props.addHoop(8.4, 0.13, 32, 'xz', echoGlow, { pos: [0, 12.5, 0], rot: [0.22, 0, 0.12], emissive: 1.0 });
    props.addHoop(6.2, 0.11, 28, 'xz', trimGold, { pos: [0, 14.2, 0], rot: [-0.24, 0, -0.18], emissive: 1.0 });
    props.addOctahedron(1.45, echoGlow, { pos: [0, 14.0, 0], emissive: 1.0 });
  } else if (isSky) {
    // Sky Archipelago central boss summon summit dais rings at [0, 4.5, 0]
    arch.addHoop(3.85, 0.075, 24, 'xz', echoGlow, { pos: [0, cfg.daisY + 0.05, 0], emissive: 1.0 });
    arch.addHoop(2.2, 0.06, 20, 'xz', trimGold, { pos: [0, cfg.daisY + 0.05, 0], emissive: 1.0 });
  } else if (isTower) {
    // Vertical Escape Tower summit Tesseract Arena rings at y = 102.0m + 4 outer corner shaft guide columns (strictly outside [-26, 26]!)
    arch.addHoop(6.2, 0.11, 28, 'xz', echoGlow, { pos: [0, cfg.deckY + 0.08, 0], emissive: 1.0 });
    arch.addHoop(3.4, 0.08, 22, 'xz', trimGold, { pos: [0, cfg.deckY + 0.08, 0], emissive: 1.0 });
    for (const sxDir of [-1, 1] as const) {
      for (const szDir of [-1, 1] as const) {
        const px = sxDir * 27.3;
        const pz = szDir * 27.3;
        arch.addBox(0.75, 118.0, 0.75, HAZARD_DARK, { pos: [px, 47.0, pz] });
        arch.addBox(0.24, 116.0, 0.82, echoGlow, { pos: [px, 47.0, pz], emissive: 0.92 });
        arch.addBox(0.82, 116.0, 0.24, echoGlow, { pos: [px, 47.0, pz], emissive: 0.92 });
        for (const tierY of [22.0, 44.0, 66.0, 88.0, 102.0]) {
          arch.addBox(1.15, 0.36, 1.15, trimGold, { pos: [px, tierY, pz], emissive: 0.95 });
        }
      }
    }
  }

  // 2. STATIC BOXES SPLIT INTO ARCH (walls/platforms/dais) vs PROPS (pillars/bunkers/parapets/obelisks)
  for (const b of cfg.boxes) {
    const sx = b.maxX - b.minX;
    const sy = b.maxY - b.minY;
    const sz = b.maxZ - b.minZ;
    const cx = (b.minX + b.maxX) * 0.5;
    const cy = (b.minY + b.maxY) * 0.5;
    const cz = (b.minZ + b.maxZ) * 0.5;

    // V11.2 Per-Car Color & Glow Differentiation inside every Train Route (Car 1..5 never look identical!)
    const carMatch = isTrain ? /-c([1-5])-/.exec(b.id) : null;
    const carNo = carMatch ? Number(carMatch[1]) : 0;
    const carAccent: Vec3 =
      carNo === 1
        ? envBrass
        : carNo === 2
          ? envMistyCyan
          : carNo === 3
            ? isFoundryTrain
              ? NEON_ORANGE
              : envMistyCyan
            : carNo === 4
              ? isOrbitalTrain
                ? NEON_VIOLET
                : envCrimson
              : carNo === 5
                ? isOrbitalTrain
                  ? NEON_MAGENTA
                  : envBrass
                : echoGlow;
    const boxWallCol: Vec3 =
      isTrain && carNo === 3
        ? light
          ? [0.68, 0.78, 0.9]
          : [0.14, 0.21, 0.34]
        : isTrain && carNo === 4
          ? light
            ? [0.84, 0.62, 0.56]
            : [0.3, 0.14, 0.14]
          : wallCol;
    const boxPlatSide: Vec3 =
      isTrain && carNo === 3
        ? light
          ? [0.58, 0.7, 0.86]
          : [0.11, 0.18, 0.3]
        : isTrain && carNo === 4
          ? light
            ? [0.76, 0.48, 0.4]
            : [0.28, 0.13, 0.12]
          : isTrain && carNo === 2
            ? light
              ? [0.72, 0.78, 0.84]
              : [0.18, 0.24, 0.28]
            : platSide;
    const boxPlatTop: Vec3 =
      isTrain && carNo === 3
        ? light
          ? [0.84, 0.9, 0.96]
          : [0.17, 0.24, 0.34]
        : isTrain && carNo === 5
          ? light
            ? [0.88, 0.79, 0.68]
            : [0.24, 0.19, 0.18]
          : platTop;

    if (b.kind === 'wall') {
      arch.addBoxBoundsWithFootAo(b.minX, b.maxX, b.minY, b.maxY, b.minZ, b.maxZ, boxWallCol, 0.65, 0.70);
      // Top steel coping rail
      arch.addBox(sx + 0.1, 0.3, sz + 0.1, wallCap, { pos: [cx, b.maxY + 0.15, cz] });

      if (isTrain && b.id.endsWith('-c5-nose')) {
        // Heavy armored locomotive prow: sloped cowcatcher wedge, twin headlights & twin exhaust stacks / maglev thrusters!
        arch.addRampWedge(
          b.minX + 0.25,
          b.maxX - 0.25,
          b.minZ - 4.2,
          b.minZ,
          'z',
          b.minY - 3.05,
          b.minY + 0.2,
          1,
          TRAIN_IRON,
          wallCap,
          0.18
        );
        // Prow hazard / plasma bars along nose plow
        for (let k = -2; k <= 2; k++) {
          arch.addBox(0.28, 0.24, 3.6, trimGold, {
            pos: [k * 1.6, b.minY - 1.82, b.minZ - 2.05],
            rot: [0.54, 0, 0],
            emissive: 0.78,
          });
        }
        // Upper armored cab glowing visor + prow band
        arch.addBox(sx + 0.16, 0.28, sz + 0.16, trimGold, { pos: [cx, b.minY + 1.0, cz], emissive: 0.75 });
        arch.addBox(Math.min(7.6, sx * 0.65), 0.62, 0.18, echoGlow, {
          pos: [cx, b.maxY - 0.72, b.minZ - 0.08],
          emissive: 1.0,
        });
        // Twin blazing locomotive headlights on front prow (-Z)
        for (const side of [-1, 1] as const) {
          props.addCylinder(0.52, 0.56, 0.42, 10, 'z', TRAIN_IRON, {
            pos: [side * 2.8, b.minY + 2.15, b.minZ - 0.18],
          });
          props.addCylinder(0.38, 0.38, 0.14, 10, 'z', isOrbitalTrain ? envMistyCyan : TRAIN_HEADLIGHT, {
            pos: [side * 2.8, b.minY + 2.15, b.minZ - 0.38],
            emissive: 1.0,
          });
          // Twin armored smokestacks or orbital plasma spires on locomotive roof
          props.addCylinder(0.46, 0.56, 1.45, 8, 'y', TRAIN_IRON, {
            pos: [side * 2.55, b.maxY + 0.85, cz],
          });
          props.addHoop(0.52, 0.07, 10, 'xz', echoGlow, {
            pos: [side * 2.55, b.maxY + 1.56, cz],
            emissive: 1.0,
          });
        }
      } else if (isTrain) {
        // Per-car armored sidewall horizontal ribs & glowing porthole conduit stripe
        const innerX = cx < 0 ? b.maxX + 0.06 : b.minX - 0.06;
        const outerX = cx < 0 ? b.minX - 0.06 : b.maxX + 0.06;
        arch.addBox(0.14, 0.24, sz - 0.6, trimGold, { pos: [innerX, b.minY + 0.45, cz] });
        arch.addBox(0.14, 0.24, sz - 0.6, trimGold, { pos: [outerX, b.minY + 0.45, cz] });
        arch.addBox(0.14, 0.22, sz - 1.2, carAccent, { pos: [innerX, cy + 0.2, cz], emissive: 0.98 });
        arch.addBox(0.14, 0.22, sz - 1.2, carAccent, { pos: [outerX, cy + 0.2, cz], emissive: 0.98 });
        // Vertical vault reinforcement ribs on Car 3 & Foundry Car 2
        if (carNo === 3 || (isFoundryTrain && carNo === 2)) {
          const ribCount = Math.max(2, Math.floor(sz / 5.5));
          for (let r = 0; r < ribCount; r++) {
            const rz = b.minZ + ((r + 0.5) / ribCount) * sz;
            arch.addBox(0.24, sy - 0.2, 0.32, wallCap, { pos: [innerX, cy, rz] });
          }
        }
      } else if (isSpeedrun) {
        // Sleek cyber-foundry corridor side walls with high-speed glowing horizontal strips
        const innerX = cx < 0 ? b.maxX + 0.06 : b.minX - 0.06;
        arch.addBox(0.14, 0.2, sz - 0.8, echoGlow, { pos: [innerX, b.minY + sy * 0.42, cz], emissive: 1.0 });
        arch.addBox(0.14, 0.14, sz - 0.8, trimGold, { pos: [innerX, b.minY + sy * 0.72, cz], emissive: 0.95 });
      } else {
        // Plaza & Citadel perimeter fortress walls (100% unchanged!)
        const alongX = sx > sz;
        const span = alongX ? sx : sz;
        const segW = 3.2;
        const count = Math.floor(span / segW);
        const innerOffset = b.id === 'wall-n' ? 0.65 : b.id === 'wall-s' ? -0.65 : b.id === 'wall-w' ? 0.65 : -0.65;
        for (let i = 0; i < count; i++) {
          const stripeCol = i % 2 === 0 ? trimGold : HAZARD_DARK;
          const offset = -span * 0.5 + (i + 0.5) * segW;
          if (alongX) {
            arch.addBox(segW - 0.08, 0.68, 0.14, stripeCol, { pos: [cx + offset, 0.42, cz + innerOffset] });
          } else {
            arch.addBox(0.14, 0.68, segW - 0.08, stripeCol, { pos: [cx + innerOffset, 0.42, cz + offset] });
          }
        }
        // Glowing horizon conduit line along upper wall
        const stripY = isCitadel ? 5.2 : 4.6;
        if (alongX) {
          arch.addBox(sx - 2.4, 0.18, 0.14, echoGlow, { pos: [cx, stripY, cz + innerOffset], emissive: 0.95 });
          if (isCitadel) {
            arch.addBox(sx - 4.0, 0.1, 0.14, trimGold, { pos: [cx, stripY - 0.55, cz + innerOffset], emissive: 0.85 });
          }
        } else {
          arch.addBox(0.14, 0.18, sz - 2.4, echoGlow, { pos: [cx + innerOffset, stripY, cz], emissive: 0.95 });
          if (isCitadel) {
            arch.addBox(0.14, 0.1, sz - 4.0, trimGold, { pos: [cx + innerOffset, stripY - 0.55, cz], emissive: 0.85 });
          }
        }
      }
    } else if (b.kind === 'platform' || b.kind === 'dais') {
      arch.addBoxBoundsWithFootAo(b.minX, b.maxX, b.minY, b.maxY - 0.16, b.minZ, b.maxZ, boxPlatSide, 0.65, 0.70);
      arch.addBoxBounds(b.minX, b.maxX, b.maxY - 0.16, b.maxY, b.minZ, b.maxZ, boxPlatTop);
      // Glowing edge trim
      const edgeY = b.maxY - 0.08;
      arch.addBox(sx + 0.06, 0.12, 0.12, isTrain ? carAccent : trimGold, { pos: [cx, edgeY, b.minZ], emissive: 0.88 });
      arch.addBox(sx + 0.06, 0.12, 0.12, isTrain ? carAccent : trimGold, { pos: [cx, edgeY, b.maxZ], emissive: 0.88 });

      if (isSky && b.kind === 'platform') {
        // Perimeter sky-cyan glowing edges on all 4 sides of each floating island
        arch.addBox(0.14, 0.14, sz + 0.08, echoGlow, { pos: [b.minX, edgeY, cz], emissive: 0.98 });
        arch.addBox(0.14, 0.14, sz + 0.08, echoGlow, { pos: [b.maxX, edgeY, cz], emissive: 0.98 });

        // Dramatic tapered floating underside rock cones + glowing cyan anti-grav thruster rings (positive volume!)
        const minSpan = Math.min(sx, sz);
        const topR = minSpan * 0.46;
        const coneH = Math.max(4.6, Math.min(11.5, minSpan * 0.45));
        arch.addCylinder(topR, topR * 0.14, coneH, 7, 'y', skyRockCol, {
          pos: [cx, b.minY - coneH * 0.5, cz],
        });
        // Satellite craggy floating rock spurs beneath island corners
        for (let k = 0; k < 3; k++) {
          const ang = k * ((Math.PI * 2) / 3) + (cx * 0.11 + cz * 0.07);
          const offR = minSpan * 0.28;
          const spurH = coneH * 0.56;
          arch.addCylinder(topR * 0.42, topR * 0.08, spurH, 6, 'y', skyRockDark, {
            pos: [cx + Math.cos(ang) * offR, b.minY - spurH * 0.5, cz + Math.sin(ang) * offR],
          });
        }
        // Glowing cyan anti-grav thruster rings & bottom crystalline thruster core
        arch.addHoop(topR * 0.78, 0.16, 16, 'xz', echoGlow, {
          pos: [cx, b.minY - 0.85, cz],
          emissive: 1.0,
        });
        arch.addHoop(topR * 0.44, 0.12, 12, 'xz', trimGold, {
          pos: [cx, b.minY - coneH * 0.52, cz],
          emissive: 1.0,
        });
        arch.addOctahedron(Math.max(0.55, topR * 0.16), echoGlow, {
          pos: [cx, b.minY - coneH - 0.35, cz],
          emissive: 1.0,
        });
      } else if (isTrain) {
        // Per-car glowing side trims on all train decks/wings/roofs
        arch.addBox(0.14, 0.14, sz + 0.06, carAccent, { pos: [b.minX, edgeY, cz], emissive: 0.95 });
        arch.addBox(0.14, 0.14, sz + 0.06, carAccent, { pos: [b.maxX, edgeY, cz], emissive: 0.95 });

        if (b.id.includes('-wing-') || b.id.includes('-rail-')) {
          // Hovering escort flank wings & maglev side rails: glowing cyan underside anti-grav thrusters!
          arch.addHoop(Math.min(sx, sz) * 0.36, 0.09, 12, 'xz', carAccent, {
            pos: [cx, b.minY - 0.22, cz],
            emissive: 1.0,
          });
          arch.addCylinder(0.42, 0.2, 0.55, 8, 'y', TRAIN_IRON, { pos: [cx, b.minY - 0.28, cz] });
        } else if (b.id.endsWith('-deck')) {
          // Low steel side guide rails along both outer flanks of every train car deck
          for (const sideX of [b.minX + 0.14, b.maxX - 0.14]) {
            arch.addBox(0.18, 0.22, sz - 0.4, TRAIN_IRON, { pos: [sideX, b.maxY + 0.11, cz] });
            arch.addBox(0.22, 0.08, sz - 0.6, carAccent, { pos: [sideX, b.maxY + 0.24, cz], emissive: 0.82 });
          }

          if (isOrbitalTrain) {
            // Orbital Maglev levitation thruster pods & glowing cyan hover hoops beneath every car!
            const podZList = sz > 24 ? [b.minZ + 5.5, cz, b.maxZ - 5.5] : [b.minZ + 5.0, b.maxZ - 5.0];
            for (const pz of podZList) {
              arch.addBox(sx - 1.8, 0.56, 3.8, TRAIN_IRON, { pos: [cx, b.minY - 0.3, pz] });
              arch.addHoop(2.1, 0.11, 14, 'xz', envMistyCyan, { pos: [cx, b.minY - 0.72, pz], emissive: 1.0 });
              arch.addHoop(1.2, 0.08, 12, 'xz', NEON_MAGENTA, { pos: [cx, b.minY - 1.05, pz], emissive: 1.0 });
            }
          } else {
            // Heavy steel train bogie wheels & undercarriage beneath every car deck (wheels rest on y = -2.44 rails)
            const bogieZList = sz > 24 ? [b.minZ + 5.2, cz, b.maxZ - 5.2] : [b.minZ + 4.8, b.maxZ - 4.8];
            for (const bz of bogieZList) {
              arch.addBox(sx - 1.5, 0.62, 4.6, TRAIN_IRON, { pos: [cx, b.minY - 0.31, bz] });
              arch.addBox(sx - 1.2, 0.16, 4.8, wallCap, { pos: [cx, b.minY - 0.16, bz] });
              for (const axleOff of [-1.45, 1.45]) {
                const az = bz + axleOff;
                arch.addCylinder(0.17, 0.17, sx - 1.5, 8, 'x', wallCap, { pos: [cx, b.minY - 0.62, az] });
                for (const wx of [-3.8, 3.8]) {
                  // Flanged heavy steel wheel (radius 0.62m -> bottom at y = -1.2 - 0.62 - 0.62 = -2.44)
                  arch.addCylinder(0.62, 0.62, 0.34, 12, 'x', TRAIN_IRON, { pos: [wx, b.minY - 0.62, az] });
                  arch.addCylinder(0.26, 0.26, 0.42, 8, 'x', trimGold, {
                    pos: [wx, b.minY - 0.62, az],
                    emissive: 0.55,
                  });
                }
              }
            }
          }
          // Armored underbelly fuel/capacitor pod between bogies
          const bellyLen = Math.max(3.5, sz - 14.5);
          arch.addBox(5.2, 0.78, bellyLen, TRAIN_IRON, { pos: [cx, b.minY - 0.42, cz] });
          arch.addBox(5.36, 0.14, bellyLen - 0.8, carAccent, { pos: [cx, b.minY - 0.42, cz], emissive: 0.92 });
        } else if (b.id.includes('-cpl-')) {
          // Heavy cylindrical pneumatic train car coupling buffers on both sides of gangway
          for (const side of [-1, 1] as const) {
            arch.addCylinder(0.32, 0.32, sz + 0.6, 8, 'z', TRAIN_IRON, {
              pos: [side * 2.1, b.minY + 0.35, cz],
            });
            arch.addCylinder(0.42, 0.42, 0.22, 8, 'z', isOrbitalTrain ? envMistyCyan : trimGold, {
              pos: [side * 2.1, b.minY + 0.35, cz],
              emissive: 0.75,
            });
          }
        }
      } else if (isSpeedrun && b.kind === 'platform') {
        // High-contrast neon cyber-parkour glowing edge trims on ALL 4 sides + underside neon fin pillars
        arch.addBox(0.16, 0.16, sz + 0.1, echoGlow, { pos: [b.minX, edgeY, cz], emissive: 1.0 });
        arch.addBox(0.16, 0.16, sz + 0.1, echoGlow, { pos: [b.maxX, edgeY, cz], emissive: 1.0 });
        arch.addBox(sx + 0.1, 0.16, 0.16, echoGlow, { pos: [cx, b.minY + 0.12, b.minZ], emissive: 0.9 });
        arch.addBox(sx + 0.1, 0.16, 0.16, echoGlow, { pos: [cx, b.minY + 0.12, b.maxZ], emissive: 0.9 });

        // Vertical underside neon fin pillars (sleek cyber keel + glowing corner fins, positive volume!)
        const finH = Math.max(5.2, Math.min(10.5, Math.min(sx, sz) * 0.56));
        arch.addBox(Math.min(2.8, sx * 0.28), finH, Math.min(3.4, sz * 0.24), platSide, {
          pos: [cx, b.minY - finH * 0.5, cz],
        });
        arch.addBox(0.22, finH * 0.92, Math.min(3.6, sz * 0.26), echoGlow, {
          pos: [cx, b.minY - finH * 0.5, cz],
          emissive: 1.0,
        });
        const fxOff = Math.max(1.2, sx * 0.36);
        const fzOff = Math.max(1.2, sz * 0.32);
        for (const sxDir of [-1, 1] as const) {
          for (const szDir of [-1, 1] as const) {
            const subH = finH * 0.72;
            arch.addBox(0.46, subH, 0.46, HAZARD_DARK, {
              pos: [cx + sxDir * fxOff, b.minY - subH * 0.5, cz + szDir * fzOff],
            });
            arch.addBox(0.54, subH * 0.85, 0.12, trimGold, {
              pos: [cx + sxDir * fxOff, b.minY - subH * 0.5, cz + szDir * fzOff],
              emissive: 1.0,
            });
          }
        }
      } else if (isTower && b.kind === 'platform') {
        // V13.2 Tower platform perimeter edge trims strictly anchored to each deck's true b.maxY (zero floating 102m ghost bars!)
        const isHubDeck = b.id.includes('-hub') || b.id === 'vt-summit' || b.id === 'vt-f1-base';
        const sideTrimCol = isHubDeck ? envMistyCyan : echoGlow;
        arch.addBox(0.16, 0.16, sz + 0.08, sideTrimCol, { pos: [b.minX, edgeY, cz], emissive: 0.98 });
        arch.addBox(0.16, 0.16, sz + 0.08, sideTrimCol, { pos: [b.maxX, edgeY, cz], emissive: 0.98 });
        arch.addBox(sx + 0.08, 0.14, 0.14, HAZARD_DARK, { pos: [cx, b.minY + 0.14, b.minZ] });
        arch.addBox(sx + 0.08, 0.14, 0.14, HAZARD_DARK, { pos: [cx, b.minY + 0.14, b.maxZ] });
      } else if (b.kind === 'platform') {
        if (isCitadel) {
          // Glow conduit trim on inner facing edges of Citadel 360-degree elevated ring
          if (b.id === 'cit-deck-n') {
            arch.addBox(sx, 0.14, 0.14, echoGlow, { pos: [cx, cfg.deckY - 0.08, b.maxZ], emissive: 0.98 });
          } else if (b.id === 'cit-deck-s') {
            arch.addBox(sx, 0.14, 0.14, echoGlow, { pos: [cx, cfg.deckY - 0.08, b.minZ], emissive: 0.98 });
          } else if (b.id === 'cit-walk-w') {
            arch.addBox(0.14, 0.14, sz, echoGlow, { pos: [b.maxX, cfg.deckY - 0.08, cz], emissive: 0.98 });
          } else if (b.id === 'cit-walk-e') {
            arch.addBox(0.14, 0.14, sz, echoGlow, { pos: [b.minX, cfg.deckY - 0.08, cz], emissive: 0.98 });
          }
        } else {
          const innerX = cx < 0 ? b.maxX : b.minX;
          arch.addBox(0.12, 0.14, sz, echoGlow, { pos: [innerX, cfg.deckY - 0.08, cz], emissive: 0.95 });
        }
      }
    } else if (b.kind === 'pillar') {
      props.addBoxBoundsWithFootAo(b.minX, b.maxX, b.minY, b.maxY, b.minZ, b.maxZ, pillarCol, 0.65, 0.70);
      // Hazard / gilded base collar & chamfer top cap (anchored cleanly to b.minY!)
      props.addBox(sx + 0.24, 0.48, sz + 0.24, trimGold, { pos: [cx, b.minY + 0.24, cz] });
      props.addBox(sx + 0.26, 0.22, sz + 0.26, HAZARD_DARK, { pos: [cx, b.minY + 0.56, cz] });
      props.addBox(sx + 0.22, 0.34, sz + 0.22, pillarTrim, { pos: [cx, b.maxY - 0.14, cz] });
      // Vertical Kairos telemetry / Crimson Conduit strip on all 4 pillar sides
      const stripH = Math.max(0.45, sy - 1.3);
      props.addBox(0.28, stripH, sz + 0.08, echoGlow, { pos: [cx, cy + 0.25, cz], emissive: 0.95 });
      props.addBox(sx + 0.08, stripH, 0.28, echoGlow, { pos: [cx, cy + 0.25, cz], emissive: 0.95 });
    } else if (b.kind === 'bunker') {
      props.addBoxBoundsWithFootAo(b.minX, b.maxX, b.minY, b.maxY, b.minZ, b.maxZ, bunkerCol, 0.65, 0.70);
      props.addBox(sx + 0.12, 0.22, sz + 0.12, trimGold, { pos: [cx, b.maxY - 0.11, cz] });
      if (sx >= sz) {
        props.addBox(Math.max(0.4, sx - 0.4), 0.12, sz + 0.08, echoGlow, { pos: [cx, cy, cz], emissive: 0.9 });
      } else {
        props.addBox(sx + 0.08, 0.12, Math.max(0.4, sz - 0.4), echoGlow, { pos: [cx, cy, cz], emissive: 0.9 });
      }
    } else if (b.kind === 'parapet') {
      props.addBoxBounds(b.minX, b.maxX, b.minY, b.maxY, b.minZ, b.maxZ, pillarTrim);
      props.addBox(sx + 0.08, 0.16, sz + 0.08, trimGold, { pos: [cx, b.maxY - 0.06, cz] });
    } else if (b.kind === 'obelisk') {
      props.addBoxBoundsWithFootAo(b.minX, b.maxX, b.minY, b.maxY, b.minZ, b.maxZ, pillarCol, 0.65, 0.70);
      props.addBox(sx + 0.34, 0.65, sz + 0.34, trimGold, { pos: [cx, b.minY + 0.32, cz] });
      props.addBox(sx * 0.62, 1.4, sz * 0.62, echoGlow, { pos: [cx, b.maxY + 0.65, cz], emissive: 1.0 });
      props.addHoop(1.9, 0.09, 16, 'xz', trimGold, { pos: [cx, b.maxY + 0.75, cz], emissive: 1.0 });
      if (isCitadel || isSky) {
        // Extra orbital conduit ring + energy diamond finial on Citadel & Sky Islands obelisks
        props.addHoop(1.35, 0.075, 16, 'xz', echoGlow, { pos: [cx, b.maxY + 1.55, cz], emissive: 1.0 });
        props.addOctahedron(0.65, trimGold, { pos: [cx, b.maxY + 2.15, cz], emissive: 1.0 });
      }
    }
  }

  // 3. WALKABLE RAMPS WITH GROUNDED BASE SKIRT (inside archMesh -> zero inverted-hull toe seams!)
  for (const r of cfg.ramps) {
    arch.addRampWedge(
      r.minX,
      r.maxX,
      r.minZ,
      r.maxZ,
      r.axis,
      r.yLow,
      r.yHigh,
      r.dir,
      rampDeck,
      platSide,
      0.15
    );
    // Glowing directional chevrons along all main elevated deck ramps (supports BOTH axis='z' AND axis='x'!)
    if (r.yHigh >= cfg.deckY - 0.1 || isTrain || isSpeedrun) {
      const steps = 4;
      for (let i = 0; i < steps; i++) {
        const f = (i + 0.5) / steps;
        const y = r.yLow + f * (r.yHigh - r.yLow) + 0.04;
        const chevronCol = (isCitadel || isSpeedrun) && i % 2 === 1 ? echoGlow : trimGold;
        if (r.axis === 'z') {
          const z = r.dir === 1 ? r.minZ + f * (r.maxZ - r.minZ) : r.maxZ - f * (r.maxZ - r.minZ);
          const cx = (r.minX + r.maxX) * 0.5;
          arch.addBox(Math.max(0.6, r.maxX - r.minX - 0.8), 0.04, 0.22, chevronCol, {
            pos: [cx, y, z],
            emissive: 0.9,
          });
        } else {
          const x = r.dir === 1 ? r.minX + f * (r.maxX - r.minX) : r.maxX - f * (r.maxX - r.minX);
          const cz = (r.minZ + r.maxZ) * 0.5;
          arch.addBox(0.22, 0.04, Math.max(0.6, r.maxZ - r.minZ - 0.8), chevronCol, {
            pos: [x, y, cz],
            emissive: 0.9,
          });
        }
      }
    }
  }

  return {
    archMesh: arch.build(),
    propsMesh: props.build(),
  };
}
