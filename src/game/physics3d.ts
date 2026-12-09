import { cameraForward, cameraRight, clamp, vec3Dot, type Vec3 } from '../engine/math3d';
import {
  getActiveArena,
  getArenaBounds,
  getArenaConfig,
  STEP_HEIGHT,
} from './arenaLayout';
import type {
  ActiveBarrier3D,
  ArenaConfig,
  ArenaId,
  BossCrystal3D,
  EnemyEntity,
  HomingMissile3D,
  ModeObjectiveNode3D,
  RampDef,
  RiftPylon3D,
  SupplyCrate3D,
  TesseractPart3D,
  VaultCoin3D,
} from './types';

function resolveArena(arenaId?: ArenaId): ArenaConfig {
  return arenaId ? getArenaConfig(arenaId) : getActiveArena();
}

export function evaluateRampY(ramp: RampDef, x: number, z: number): number {
  const t =
    ramp.axis === 'z'
      ? ramp.dir === 1
        ? (z - ramp.minZ) / Math.max(1e-4, ramp.maxZ - ramp.minZ)
        : (ramp.maxZ - z) / Math.max(1e-4, ramp.maxZ - ramp.minZ)
      : ramp.dir === 1
        ? (x - ramp.minX) / Math.max(1e-4, ramp.maxX - ramp.minX)
        : (ramp.maxX - x) / Math.max(1e-4, ramp.maxX - ramp.minX);
  return ramp.yLow + clamp(t, 0, 1) * (ramp.yHigh - ramp.yLow);
}

function pointSupportAt(x: number, z: number, maxReachY: number, arena: ArenaConfig): number {
  let best = arena.hasGroundPlane === false ? (arena.voidFloorY ?? -20) : 0;

  for (const r of arena.ramps) {
    if (x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ) {
      const ry = evaluateRampY(r, x, z);
      if (ry <= maxReachY && ry > best) {
        best = ry;
      }
    }
  }

  for (const b of arena.boxes) {
    if (!b.walkableTop) continue;
    if (x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ) {
      if (b.maxY <= maxReachY && b.maxY > best) {
        best = b.maxY;
      }
    }
  }

  return best;
}

/**
 * Computes the highest reachable walkable surface height beneath a cylinder at (x, feetY, z).
 * Strictly filters surfaces > feetY + STEP_HEIGHT so actors never snap onto tall ledges or ramp flanks.
 */
export function sampleSupportHeight(
  x: number,
  z: number,
  feetY: number,
  radius = 0.45,
  arenaId?: ArenaId
): number {
  const arena = resolveArena(arenaId);
  const maxReachY = feetY + STEP_HEIGHT;
  const r = radius * 0.72;
  let best = pointSupportAt(x, z, maxReachY, arena);
  best = Math.max(best, pointSupportAt(x + r, z, maxReachY, arena));
  best = Math.max(best, pointSupportAt(x - r, z, maxReachY, arena));
  best = Math.max(best, pointSupportAt(x, z + r, maxReachY, arena));
  best = Math.max(best, pointSupportAt(x, z - r, maxReachY, arena));
  return best;
}

/**
 * Unfiltered top surface height for settling dropped loot items cleanly onto platforms/ramps/ground.
 */
export function sampleDropFloorHeight(x: number, z: number, arenaId?: ArenaId, maxY?: number): number {
  const arena = resolveArena(arenaId);
  const floorBase = arena.hasGroundPlane === false ? (arena.voidFloorY ?? -14) : 0;
  const ceilingSearch = maxY ?? Math.max(30, arena.deckY + 20);
  return Math.max(floorBase, pointSupportAt(x, z, ceilingSearch, arena));
}

/**
 * Computes the lowest overhead solid box underside (`minY`) directly above a cylinder at (x, feetY, z).
 * Uses a slightly inset footprint (`radius * 0.82`) so grazing wall/parapet flanks never snag, while
 * jumping underneath train roofs or multi-tier decks bonks cleanly instead of horizontal AABB ejection.
 */
export function sampleCeilingHeight(
  x: number,
  z: number,
  feetY: number,
  radius = 0.45,
  arenaId?: ArenaId
): number {
  const arena = resolveArena(arenaId);
  const minClearY = feetY + 0.18;
  const r = radius * 0.82;
  const rSq = r * r;
  let lowest = Infinity;

  for (const b of arena.boxes) {
    if (b.minY < minClearY) continue;
    const cx = clamp(x, b.minX, b.maxX);
    const cz = clamp(z, b.minZ, b.maxZ);
    const dx = x - cx;
    const dz = z - cz;
    if (dx * dx + dz * dz < rSq && b.minY < lowest) {
      lowest = b.minY;
    }
  }

  return lowest;
}

function pushCircleOutAABB(
  x: number,
  z: number,
  radius: number,
  minX: number,
  maxX: number,
  minZ: number,
  maxZ: number
): { x: number; z: number } {
  const closestX = clamp(x, minX, maxX);
  const closestZ = clamp(z, minZ, maxZ);
  const dx = x - closestX;
  const dz = z - closestZ;
  const distSq = dx * dx + dz * dz;

  if (distSq >= radius * radius) {
    return { x, z };
  }

  if (distSq > 1e-8) {
    const dist = Math.sqrt(distSq);
    const push = radius - dist;
    return {
      x: x + (dx / dist) * push,
      z: z + (dz / dist) * push,
    };
  }

  // Center lies inside rectangle: push out via minimum penetration axis
  const left = Math.abs(x - minX);
  const right = Math.abs(maxX - x);
  const top = Math.abs(z - minZ);
  const bot = Math.abs(maxZ - z);
  const minPen = Math.min(left, right, top, bot);
  if (minPen === left) return { x: minX - radius, z };
  if (minPen === right) return { x: maxX + radius, z };
  if (minPen === top) return { x, z: minZ - radius };
  return { x, z: maxZ + radius };
}

/**
 * Horizontal cylinder collision resolution against the active arena's boxes/ramps
 * and live supply crates.
 */
export function resolveHorizontalCollision(
  x: number,
  feetY: number,
  z: number,
  radius: number,
  bodyHeight: number,
  activeCrates: readonly SupplyCrate3D[] = [],
  arenaId?: ArenaId
): { x: number; z: number } {
  const arena = resolveArena(arenaId);
  const bounds = getArenaBounds(arena);
  let rx = clamp(x, bounds.minX + radius, bounds.maxX - radius);
  let rz = clamp(z, bounds.minZ + radius, bounds.maxZ - radius);
  const headY = feetY + bodyHeight;

  // Run 2 relaxation passes so corner contacts resolve cleanly
  for (let pass = 0; pass < 2; pass++) {
    for (const b of arena.boxes) {
      if (headY <= b.minY + 0.02) continue;
      if (b.walkableTop && b.maxY <= feetY + STEP_HEIGHT) continue;
      if (feetY >= b.maxY - 0.02) continue;
      const res = pushCircleOutAABB(rx, rz, radius, b.minX, b.maxX, b.minZ, b.maxZ);
      rx = res.x;
      rz = res.z;
    }

    // Ramp side/back wall push-out when approaching unreachable high section of a ramp
    for (const r of arena.ramps) {
      if (feetY >= r.yHigh - 0.02) continue;
      if (headY <= r.yLow + 0.02) continue;
      const cx = clamp(rx, r.minX, r.maxX);
      const cz = clamp(rz, r.minZ, r.maxZ);
      const dx = rx - cx;
      const dz = rz - cz;
      if (dx * dx + dz * dz < radius * radius) {
        const surfY = evaluateRampY(r, cx, cz);
        if (surfY > feetY + STEP_HEIGHT) {
          const res = pushCircleOutAABB(rx, rz, radius, r.minX, r.maxX, r.minZ, r.maxZ);
          rx = res.x;
          rz = res.z;
        }
      }
    }

    // Live destructible supply crates
    for (const c of activeCrates) {
      if (c.hp <= 0) continue;
      if (feetY >= c.y + c.height - 0.02 || headY <= c.y + 0.02) continue;
      const res = pushCircleOutAABB(
        rx,
        rz,
        radius,
        c.x - c.halfSize,
        c.x + c.halfSize,
        c.z - c.halfSize,
        c.z + c.halfSize
      );
      rx = res.x;
      rz = res.z;
    }

    rx = clamp(rx, bounds.minX + radius, bounds.maxX - radius);
    rz = clamp(rz, bounds.minZ + radius, bounds.maxZ - radius);
  }

  return { x: rx, z: rz };
}

export function rayIntersectsAABB(
  origin: Vec3,
  dir: Vec3,
  minX: number,
  maxX: number,
  minY: number,
  maxY: number,
  minZ: number,
  maxZ: number,
  maxDist: number
): number | null {
  let tMin = 0;
  let tMax = maxDist;

  const checkAxis = (o: number, d: number, bMin: number, bMax: number): boolean => {
    if (Math.abs(d) < 1e-7) {
      return o >= bMin && o <= bMax;
    }
    const inv = 1 / d;
    let t1 = (bMin - o) * inv;
    let t2 = (bMax - o) * inv;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
    }
    tMin = Math.max(tMin, t1);
    tMax = Math.min(tMax, t2);
    return tMin <= tMax;
  };

  if (!checkAxis(origin[0], dir[0], minX, maxX)) return null;
  if (!checkAxis(origin[1], dir[1], minY, maxY)) return null;
  if (!checkAxis(origin[2], dir[2], minZ, maxZ)) return null;

  return tMin >= 0 && tMin <= maxDist ? tMin : null;
}

/**
 * Exact ray vs sloped ramp wedge intersection (half-space clip of AABB with top sloped plane).
 */
export function rayIntersectsRamp(
  origin: Vec3,
  dir: Vec3,
  ramp: RampDef,
  maxDist: number
): number | null {
  let tMin = 0;
  let tMax = maxDist;

  const clipAxis = (o: number, d: number, lo: number, hi: number): boolean => {
    if (Math.abs(d) < 1e-7) return o >= lo && o <= hi;
    const inv = 1 / d;
    let t1 = (lo - o) * inv;
    let t2 = (hi - o) * inv;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
    }
    tMin = Math.max(tMin, t1);
    tMax = Math.min(tMax, t2);
    return tMin <= tMax;
  };

  if (!clipAxis(origin[0], dir[0], ramp.minX, ramp.maxX)) return null;
  if (!clipAxis(origin[1], dir[1], ramp.yLow, ramp.yHigh)) return null;
  if (!clipAxis(origin[2], dir[2], ramp.minZ, ramp.maxZ)) return null;

  const rise = ramp.yHigh - ramp.yLow;
  let a = 0;
  const b = 1;
  let c = 0;
  let d = 0;
  if (ramp.axis === 'z') {
    const run = Math.max(1e-4, ramp.maxZ - ramp.minZ);
    const slope = rise / run;
    if (ramp.dir === 1) {
      c = -slope;
      d = slope * ramp.minZ - ramp.yLow;
    } else {
      c = slope;
      d = -slope * ramp.maxZ - ramp.yLow;
    }
  } else {
    const run = Math.max(1e-4, ramp.maxX - ramp.minX);
    const slope = rise / run;
    if (ramp.dir === 1) {
      a = -slope;
      d = slope * ramp.minX - ramp.yLow;
    } else {
      a = slope;
      d = -slope * ramp.maxX - ramp.yLow;
    }
  }

  const num = a * origin[0] + b * origin[1] + c * origin[2] + d;
  const den = a * dir[0] + b * dir[1] + c * dir[2];
  if (Math.abs(den) < 1e-7) {
    if (num > 0) return null;
  } else {
    const tPlane = -num / den;
    if (den > 0) {
      tMax = Math.min(tMax, tPlane);
    } else {
      tMin = Math.max(tMin, tPlane);
    }
  }

  if (tMin > tMax || tMin < 0 || tMin > maxDist) return null;
  return tMin;
}

function rayIntersectsAABBWithNormal(
  origin: Vec3,
  dir: Vec3,
  minX: number,
  maxX: number,
  minY: number,
  maxY: number,
  minZ: number,
  maxZ: number,
  maxDist: number
): { t: number; normal: Vec3 } | null {
  let tMin = 0;
  let tMax = maxDist;
  let hitAxis = -1;
  let hitSign = 1;

  const checkAxis = (axis: number, o: number, d: number, bMin: number, bMax: number): boolean => {
    if (Math.abs(d) < 1e-7) {
      return o >= bMin && o <= bMax;
    }
    const inv = 1 / d;
    let t1 = (bMin - o) * inv;
    let t2 = (bMax - o) * inv;
    let enterSign = -1;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
      enterSign = 1;
    }
    if (t1 > tMin) {
      tMin = t1;
      hitAxis = axis;
      hitSign = enterSign;
    }
    tMax = Math.min(tMax, t2);
    return tMin <= tMax;
  };

  if (!checkAxis(0, origin[0], dir[0], minX, maxX)) return null;
  if (!checkAxis(1, origin[1], dir[1], minY, maxY)) return null;
  if (!checkAxis(2, origin[2], dir[2], minZ, maxZ)) return null;

  if (tMin < 0 || tMin > maxDist) return null;
  if (hitAxis === 0) return { t: tMin, normal: [hitSign, 0, 0] };
  if (hitAxis === 1) return { t: tMin, normal: [0, hitSign, 0] };
  if (hitAxis === 2) return { t: tMin, normal: [0, 0, hitSign] };
  const len = Math.hypot(dir[0], dir[1], dir[2]) || 1;
  return { t: tMin, normal: [-dir[0] / len, -dir[1] / len, -dir[2] / len] };
}

function rayIntersectsRampWithNormal(
  origin: Vec3,
  dir: Vec3,
  ramp: RampDef,
  maxDist: number
): { t: number; normal: Vec3 } | null {
  let tMin = 0;
  let tMax = maxDist;
  let hitAxis = -1;
  let hitSign = 1;
  let hitSlope = false;

  const clipAxis = (axis: number, o: number, d: number, lo: number, hi: number): boolean => {
    if (Math.abs(d) < 1e-7) return o >= lo && o <= hi;
    const inv = 1 / d;
    let t1 = (lo - o) * inv;
    let t2 = (hi - o) * inv;
    let enterSign = -1;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
      enterSign = 1;
    }
    if (t1 > tMin) {
      tMin = t1;
      hitAxis = axis;
      hitSign = enterSign;
    }
    tMax = Math.min(tMax, t2);
    return tMin <= tMax;
  };

  if (!clipAxis(0, origin[0], dir[0], ramp.minX, ramp.maxX)) return null;
  if (!clipAxis(1, origin[1], dir[1], ramp.yLow, ramp.yHigh)) return null;
  if (!clipAxis(2, origin[2], dir[2], ramp.minZ, ramp.maxZ)) return null;

  const rise = ramp.yHigh - ramp.yLow;
  let a = 0;
  const b = 1;
  let c = 0;
  let d = 0;
  if (ramp.axis === 'z') {
    const run = Math.max(1e-4, ramp.maxZ - ramp.minZ);
    const slope = rise / run;
    if (ramp.dir === 1) {
      c = -slope;
      d = slope * ramp.minZ - ramp.yLow;
    } else {
      c = slope;
      d = -slope * ramp.maxZ - ramp.yLow;
    }
  } else {
    const run = Math.max(1e-4, ramp.maxX - ramp.minX);
    const slope = rise / run;
    if (ramp.dir === 1) {
      a = -slope;
      d = slope * ramp.minX - ramp.yLow;
    } else {
      a = slope;
      d = -slope * ramp.maxX - ramp.yLow;
    }
  }

  const num = a * origin[0] + b * origin[1] + c * origin[2] + d;
  const den = a * dir[0] + b * dir[1] + c * dir[2];
  if (Math.abs(den) < 1e-7) {
    if (num > 0) return null;
  } else {
    const tPlane = -num / den;
    if (den > 0) {
      tMax = Math.min(tMax, tPlane);
    } else if (tPlane > tMin) {
      tMin = tPlane;
      hitSlope = true;
    }
  }

  if (tMin > tMax || tMin < 0 || tMin > maxDist) return null;
  if (hitSlope) {
    const nLen = Math.hypot(a, b, c) || 1;
    return { t: tMin, normal: [a / nLen, b / nLen, c / nLen] };
  }
  if (hitAxis === 0) return { t: tMin, normal: [hitSign, 0, 0] };
  if (hitAxis === 1) return { t: tMin, normal: [0, hitSign, 0] };
  if (hitAxis === 2) return { t: tMin, normal: [0, 0, hitSign] };
  return { t: tMin, normal: [0, 1, 0] };
}

/**
 * Raycast against ALL solid static world geometry of the active arena:
 * y=0 floor plane, boxes, and sloped ramps (with exact outward surface normal).
 */
export function raycastWorldGeometry(
  origin: Vec3,
  dir: Vec3,
  maxDist: number,
  arenaId?: ArenaId
): { hit: boolean; dist: number; point: Vec3; normal: Vec3 } {
  const arena = resolveArena(arenaId);
  let best = maxDist;
  let hit = false;
  let bestNormal: Vec3 = [0, 1, 0];

  // Ground plane y = 0 (only when arena has a solid ground plane)
  if (arena.hasGroundPlane !== false && dir[1] < -1e-6 && origin[1] > 0) {
    const tGround = -origin[1] / dir[1];
    if (tGround >= 0 && tGround < best) {
      best = tGround;
      hit = true;
      bestNormal = [0, 1, 0];
    }
  }

  for (const b of arena.boxes) {
    const res = rayIntersectsAABBWithNormal(origin, dir, b.minX, b.maxX, b.minY, b.maxY, b.minZ, b.maxZ, best);
    if (res !== null && res.t < best) {
      best = res.t;
      hit = true;
      bestNormal = res.normal;
    }
  }

  for (const r of arena.ramps) {
    const res = rayIntersectsRampWithNormal(origin, dir, r, best);
    if (res !== null && res.t < best) {
      best = res.t;
      hit = true;
      bestNormal = res.normal;
    }
  }

  return {
    hit,
    dist: best,
    point: [origin[0] + dir[0] * best, origin[1] + dir[1] * best, origin[2] + dir[2] * best],
    normal: bestNormal,
  };
}

export function rayIntersectsSphere(
  origin: Vec3,
  dir: Vec3,
  center: Vec3,
  radius: number,
  maxDist: number
): number | null {
  const ox = origin[0] - center[0];
  const oy = origin[1] - center[1];
  const oz = origin[2] - center[2];
  const b = ox * dir[0] + oy * dir[1] + oz * dir[2];
  const c = ox * ox + oy * oy + oz * oz - radius * radius;
  const disc = b * b - c;
  if (disc < 0) return null;
  const sq = Math.sqrt(disc);
  let t = -b - sq;
  if (t < 0) t = -b + sq;
  if (t < 0 || t > maxDist) return null;
  return t;
}

export function rayIntersectsVerticalCylinder(
  origin: Vec3,
  dir: Vec3,
  cx: number,
  baseY: number,
  cz: number,
  radius: number,
  height: number,
  maxDist: number
): number | null {
  const ox = origin[0] - cx;
  const oz = origin[2] - cz;
  const a = dir[0] * dir[0] + dir[2] * dir[2];
  let best: number | null = null;

  if (a > 1e-7) {
    const b = 2 * (ox * dir[0] + oz * dir[2]);
    const c = ox * ox + oz * oz - radius * radius;
    const disc = b * b - 4 * a * c;
    if (disc >= 0) {
      const sq = Math.sqrt(disc);
      for (const cand of [(-b - sq) / (2 * a), (-b + sq) / (2 * a)]) {
        if (cand >= 0 && cand <= maxDist) {
          const hy = origin[1] + dir[1] * cand;
          if (hy >= baseY && hy <= baseY + height) {
            if (best === null || cand < best) best = cand;
          }
        }
      }
    }
  }

  // Top & bottom caps
  if (Math.abs(dir[1]) > 1e-6) {
    for (const capY of [baseY, baseY + height]) {
      const t = (capY - origin[1]) / dir[1];
      if (t >= 0 && t <= maxDist) {
        const hx = origin[0] + dir[0] * t - cx;
        const hz = origin[2] + dir[2] * t - cz;
        if (hx * hx + hz * hz <= radius * radius) {
          if (best === null || t < best) best = t;
        }
      }
    }
  }

  return best;
}

/** Ray vs active BossCrystal3D sphere intersection. */
export function rayIntersectsCrystal(
  origin: Vec3,
  dir: Vec3,
  crystal: BossCrystal3D,
  maxDist: number
): number | null {
  if (!crystal.active || crystal.hp <= 0) return null;
  return rayIntersectsSphere(
    origin,
    dir,
    [crystal.x, crystal.y, crystal.z],
    crystal.radius + 0.06,
    maxDist
  );
}

/** Ray vs live interceptable HomingMissile3D sphere intersection. */
export function rayIntersectsMissile(
  origin: Vec3,
  dir: Vec3,
  missile: HomingMissile3D,
  maxDist: number
): number | null {
  if (missile.hp <= 0 || missile.life <= 0) return null;
  return rayIntersectsSphere(
    origin,
    dir,
    [missile.x, missile.y, missile.z],
    missile.radius + 0.14,
    maxDist
  );
}

/** Ray vs airborne VaultCoin3D generous 0.62m magnetic hit sphere. */
export function rayIntersectsCoin(
  origin: Vec3,
  dir: Vec3,
  coin: VaultCoin3D,
  maxDist: number
): number | null {
  if (coin.life <= 0) return null;
  return rayIntersectsSphere(origin, dir, [coin.x, coin.y, coin.z], 0.62, maxDist);
}

/** Ray vs live RiftPylon3D vertical cylinder + floating crystal core. */
export function rayIntersectsPylon(
  origin: Vec3,
  dir: Vec3,
  pylon: RiftPylon3D,
  maxDist: number
): number | null {
  if (!pylon.active || pylon.hp <= 0) return null;
  const tCyl = rayIntersectsVerticalCylinder(
    origin,
    dir,
    pylon.x,
    pylon.y,
    pylon.z,
    pylon.radius + 0.08,
    pylon.height,
    maxDist
  );
  const tCore = rayIntersectsSphere(
    origin,
    dir,
    [pylon.x, pylon.y + pylon.height * 0.72, pylon.z],
    pylon.radius + 0.14,
    tCyl ?? maxDist
  );
  if (tCyl === null) return tCore;
  if (tCore === null) return tCyl;
  return Math.min(tCyl, tCore);
}

/** Ray vs destructible V10 ModeObjectiveNode3D (sky-core / train-engine) cylinder + core sphere. */
export function rayIntersectsObjectiveNode(
  origin: Vec3,
  dir: Vec3,
  nodes: readonly ModeObjectiveNode3D[],
  maxDist: number
): { node: ModeObjectiveNode3D; dist: number; point: Vec3 } | null {
  let bestHit: { node: ModeObjectiveNode3D; dist: number; point: Vec3 } | null = null;
  let limit = maxDist;
  for (const node of nodes) {
    if (!node.active || node.completed || node.hp <= 0) continue;
    if (node.kind !== 'sky-core' && node.kind !== 'train-engine') continue;
    const tCyl = rayIntersectsVerticalCylinder(
      origin,
      dir,
      node.x,
      node.y,
      node.z,
      node.radius + 0.12,
      node.height,
      limit
    );
    const tCore = rayIntersectsSphere(
      origin,
      dir,
      [node.x, node.y + node.height * 0.62, node.z],
      node.radius + 0.22,
      tCyl ?? limit
    );
    let t: number | null = null;
    if (tCyl !== null && tCore !== null) t = Math.min(tCyl, tCore);
    else t = tCyl ?? tCore;
    if (t !== null && t < limit) {
      limit = t;
      bestHit = {
        node,
        dist: t,
        point: [origin[0] + dir[0] * t, origin[1] + dir[1] * t, origin[2] + dir[2] * t],
      };
    }
  }
  return bestHit;
}

/**
 * Ray vs oriented vertical rectangle for TITAN's ActiveBarrier3D.
 * Used for both player Amp-Shot pass-through detection and enemy projectile blocking.
 */
export function rayIntersectsBarrier(
  origin: Vec3,
  dir: Vec3,
  barrier: ActiveBarrier3D,
  maxDist: number,
  pad = 0
): { dist: number; point: Vec3 } | null {
  if (barrier.life <= 0) return null;
  const normal = cameraForward(barrier.yaw, 0);
  const right = cameraRight(barrier.yaw);
  const denom = dir[0] * normal[0] + dir[2] * normal[2];
  if (Math.abs(denom) < 1e-6) return null;

  const t = ((barrier.x - origin[0]) * normal[0] + (barrier.z - origin[2]) * normal[2]) / denom;
  if (t < 0 || t > maxDist) return null;

  const hx = origin[0] + dir[0] * t;
  const hy = origin[1] + dir[1] * t;
  const hz = origin[2] + dir[2] * t;

  if (hy < barrier.y - pad || hy > barrier.y + barrier.height + pad) {
    return null;
  }

  const localX = (hx - barrier.x) * right[0] + (hz - barrier.z) * right[2];
  if (Math.abs(localX) > barrier.halfWidth + pad) {
    return null;
  }

  return { dist: t, point: [hx, hy, hz] };
}

export interface CombatShotEnemyHit {
  enemy: EnemyEntity;
  dist: number;
  point: Vec3;
  isHeadshot: boolean;
}

export interface CombatShotResult {
  wallDist: number;
  wallPoint: Vec3;
  enemyHits: CombatShotEnemyHit[];
  crateHit: { crate: SupplyCrate3D; dist: number; point: Vec3 } | null;
  crystalHit: { crystal: BossCrystal3D; dist: number; point: Vec3 } | null;
  barrierHit: { dist: number; point: Vec3 } | null;
  missileHit: { missile: HomingMissile3D; dist: number; point: Vec3 } | null;
  coinHit: { coin: VaultCoin3D; dist: number; point: Vec3 } | null;
  pylonHit: { pylon: RiftPylon3D; dist: number; point: Vec3 } | null;
  objectiveHit: { node: ModeObjectiveNode3D; dist: number; point: Vec3 } | null;
  tesseractPartHit: { enemy: EnemyEntity; part: TesseractPart3D; dist: number; point: Vec3 } | null;
}

/** Ray vs living destructible modular armor cubes orbiting a Matrix Tesseract Boss. */
export function rayIntersectsTesseractParts(
  origin: Vec3,
  dir: Vec3,
  enemies: readonly EnemyEntity[],
  maxDist: number
): { enemy: EnemyEntity; part: TesseractPart3D; dist: number; point: Vec3 } | null {
  let best: { enemy: EnemyEntity; part: TesseractPart3D; dist: number; point: Vec3 } | null = null;
  let limit = maxDist;
  for (const e of enemies) {
    if (e.dead || e.kind !== 'tesseract' || !e.modularParts) continue;
    for (const part of e.modularParts) {
      if (!part.alive || part.hp <= 0) continue;
      const t = rayIntersectsSphere(origin, dir, part.worldPos, part.radius + 0.14, limit);
      if (t !== null && t < limit) {
        limit = t;
        best = {
          enemy: e,
          part,
          dist: t,
          point: [origin[0] + dir[0] * t, origin[1] + dir[1] * t, origin[2] + dir[2] * t],
        };
      }
    }
  }
  return best;
}

const HEADSHOT_GRACE_RADIUS = 0.06;

/**
 * Full FPS weapon raycast with strict world-geometry occlusion and HEADSHOT-FIRST priority.
 * Backward-compatible with 5-arg calls; optional trailing params add boss crystals,
 * TITAN barrier amp-shot intersection, VEX headshot radius scaling, Archon interceptable missiles,
 * ULTRAKILL Vault Coins (0.62m magnetic sphere), Rift Pylons, and V10 destructible Mode Objective Nodes.
 */
export function raycastCombatShot(
  origin: Vec3,
  dir: Vec3,
  maxDist: number,
  enemies: readonly EnemyEntity[],
  crates: readonly SupplyCrate3D[],
  crystals: readonly BossCrystal3D[] = [],
  barrier: ActiveBarrier3D | null = null,
  headRadiusMult = 1.0,
  missiles: readonly HomingMissile3D[] = [],
  coins: readonly VaultCoin3D[] = [],
  pylons: readonly RiftPylon3D[] = [],
  objectiveNodes: readonly ModeObjectiveNode3D[] = []
): CombatShotResult {
  const world = raycastWorldGeometry(origin, dir, maxDist);
  const limit = world.dist;

  let crateHit: { crate: SupplyCrate3D; dist: number; point: Vec3 } | null = null;
  for (const c of crates) {
    if (c.hp <= 0) continue;
    const t = rayIntersectsAABB(
      origin,
      dir,
      c.x - c.halfSize,
      c.x + c.halfSize,
      c.y,
      c.y + c.height,
      c.z - c.halfSize,
      c.z + c.halfSize,
      crateHit ? crateHit.dist : limit
    );
    if (t !== null && t < limit) {
      crateHit = {
        crate: c,
        dist: t,
        point: [origin[0] + dir[0] * t, origin[1] + dir[1] * t, origin[2] + dir[2] * t],
      };
    }
  }

  let crystalHit: { crystal: BossCrystal3D; dist: number; point: Vec3 } | null = null;
  for (const cr of crystals) {
    if (!cr.active || cr.hp <= 0) continue;
    const t = rayIntersectsCrystal(origin, dir, cr, crystalHit ? crystalHit.dist : limit);
    if (t !== null && t < limit) {
      crystalHit = {
        crystal: cr,
        dist: t,
        point: [origin[0] + dir[0] * t, origin[1] + dir[1] * t, origin[2] + dir[2] * t],
      };
    }
  }

  let missileHit: { missile: HomingMissile3D; dist: number; point: Vec3 } | null = null;
  for (const ms of missiles) {
    if (ms.hp <= 0 || ms.life <= 0) continue;
    const t = rayIntersectsMissile(origin, dir, ms, missileHit ? missileHit.dist : limit);
    if (t !== null && t < limit) {
      missileHit = {
        missile: ms,
        dist: t,
        point: [origin[0] + dir[0] * t, origin[1] + dir[1] * t, origin[2] + dir[2] * t],
      };
    }
  }

  let coinHit: { coin: VaultCoin3D; dist: number; point: Vec3 } | null = null;
  for (const coin of coins) {
    if (coin.life <= 0) continue;
    const t = rayIntersectsCoin(origin, dir, coin, coinHit ? coinHit.dist : limit);
    if (t !== null && t < limit) {
      coinHit = {
        coin,
        dist: t,
        point: [origin[0] + dir[0] * t, origin[1] + dir[1] * t, origin[2] + dir[2] * t],
      };
    }
  }

  let pylonHit: { pylon: RiftPylon3D; dist: number; point: Vec3 } | null = null;
  for (const pylon of pylons) {
    if (!pylon.active || pylon.hp <= 0) continue;
    const t = rayIntersectsPylon(origin, dir, pylon, pylonHit ? pylonHit.dist : limit);
    if (t !== null && t < limit) {
      pylonHit = {
        pylon,
        dist: t,
        point: [origin[0] + dir[0] * t, origin[1] + dir[1] * t, origin[2] + dir[2] * t],
      };
    }
  }

  const objectiveHit =
    objectiveNodes.length > 0 ? rayIntersectsObjectiveNode(origin, dir, objectiveNodes, limit) : null;

  const tesseractPartHit = rayIntersectsTesseractParts(origin, dir, enemies, limit);

  const barrierHit = barrier ? rayIntersectsBarrier(origin, dir, barrier, limit) : null;

  const enemyHits: CombatShotEnemyHit[] = [];
  for (const e of enemies) {
    if (e.dead) continue;
    const headCenter: Vec3 = [e.x, e.y + e.headOffsetY, e.z];
    const tHead = rayIntersectsSphere(
      origin,
      dir,
      headCenter,
      e.headRadius * headRadiusMult + HEADSHOT_GRACE_RADIUS,
      limit
    );
    if (tHead !== null) {
      enemyHits.push({
        enemy: e,
        dist: tHead,
        point: [origin[0] + dir[0] * tHead, origin[1] + dir[1] * tHead, origin[2] + dir[2] * tHead],
        isHeadshot: true,
      });
      continue;
    }

    const tBody = rayIntersectsVerticalCylinder(
      origin,
      dir,
      e.x,
      e.y,
      e.z,
      e.bodyRadius,
      e.bodyHeight,
      limit
    );
    if (tBody !== null) {
      enemyHits.push({
        enemy: e,
        dist: tBody,
        point: [origin[0] + dir[0] * tBody, origin[1] + dir[1] * tBody, origin[2] + dir[2] * tBody],
        isHeadshot: false,
      });
    }
  }

  enemyHits.sort((a, b) => a.dist - b.dist);

  return {
    wallDist: limit,
    wallPoint: world.point,
    enemyHits,
    crateHit,
    crystalHit,
    barrierHit,
    missileHit,
    coinHit,
    pylonHit,
    objectiveHit,
    tesseractPartHit,
  };
}

/** Simple line-of-sight visibility check between two 3D points (returns true if unobstructed). */
export function hasLineOfSight(from: Vec3, to: Vec3, arenaId?: ArenaId): boolean {
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const dz = to[2] - from[2];
  const dist = Math.hypot(dx, dy, dz);
  if (dist < 0.05) return true;
  const dir: Vec3 = [dx / dist, dy / dist, dz / dist];
  const res = raycastWorldGeometry(from, dir, dist - 0.12, arenaId);
  return !res.hit;
}

export function isAimingAtPoint(eye: Vec3, aimDir: Vec3, target: Vec3, maxDist: number, minDot: number): boolean {
  const dx = target[0] - eye[0];
  const dy = target[1] - eye[1];
  const dz = target[2] - eye[2];
  const dist = Math.hypot(dx, dy, dz);
  if (dist > maxDist || dist < 0.05) return false;
  const d = vec3Dot(aimDir, [dx / dist, dy / dist, dz / dist]);
  return d >= minDot;
}
