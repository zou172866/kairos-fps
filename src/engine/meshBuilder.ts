import type { Vec3 } from './math3d';

export interface BuiltMesh {
  positions: Float32Array;
  normals: Float32Array;
  smoothNormals: Float32Array;
  colors: Float32Array;
  emissive: Float32Array;
  vertexCount: number;
  creaseLines: Float32Array;
  creaseVertexCount: number;
}

export interface TransformOpts {
  pos?: Vec3;
  rot?: Vec3;
  emissive?: number;
}

export interface LoftedBladeSection {
  p: Vec3;
  /** Lateral half-thickness at primary bevel shoulder (±X) */
  rx: number;
  /** Distance from spine p toward leading cutting edge (-U) */
  rzFront: number;
  /** Distance from spine p toward trailing dorsal spine (+U) */
  rzBack: number;
  /** Optional dorsal ridge half-thickness for 6-point hexagonal Shinogi/Bowie cross-section */
  shoulderRx?: number;
  /** Color for broad bevel & front edge (interpolated smoothly along loft) */
  color: Vec3;
  /** Optional dorsal spine / back bevel color (defaults to color) */
  backColor?: Vec3;
  /** Optional leading edge vertex highlight tint (defaults to color) */
  edgeColor?: Vec3;
}

function rotatePoint(p: Vec3, rot?: Vec3): Vec3 {
  if (!rot) return p;
  let [x, y, z] = p;
  if (rot[0]) {
    const c = Math.cos(rot[0]);
    const s = Math.sin(rot[0]);
    const ny = y * c - z * s;
    const nz = y * s + z * c;
    y = ny;
    z = nz;
  }
  if (rot[1]) {
    const c = Math.cos(rot[1]);
    const s = Math.sin(rot[1]);
    const nx = x * c + z * s;
    const nz = -x * s + z * c;
    x = nx;
    z = nz;
  }
  if (rot[2]) {
    const c = Math.cos(rot[2]);
    const s = Math.sin(rot[2]);
    const nx = x * c - y * s;
    const ny = x * s + y * c;
    x = nx;
    y = ny;
  }
  return [x, y, z];
}

function applyTransform(p: Vec3, opts?: TransformOpts): Vec3 {
  const r = rotatePoint(p, opts?.rot);
  if (!opts?.pos) return r;
  return [r[0] + opts.pos[0], r[1] + opts.pos[1], r[2] + opts.pos[2]];
}

function faceNormal(a: Vec3, b: Vec3, c: Vec3): Vec3 {
  const abx = b[0] - a[0];
  const aby = b[1] - a[1];
  const abz = b[2] - a[2];
  const acx = c[0] - a[0];
  const acy = c[1] - a[1];
  const acz = c[2] - a[2];
  const nx = aby * acz - abz * acy;
  const ny = abz * acx - abx * acz;
  const nz = abx * acy - aby * acx;
  const len = Math.hypot(nx, ny, nz) || 1;
  return [nx / len, ny / len, nz / len];
}

function quantKey(p: Vec3): string {
  return `${Math.round(p[0] * 500)},${Math.round(p[1] * 500)},${Math.round(p[2] * 500)}`;
}

/**
 * Pure WebGL2 comic-ink geometry builder with 100% mathematically verified outward normals,
 * welded smooth normals (for crack-free inverted-hull outlines), and interior hard-crease extraction.
 */
export class MeshBuilder {
  private posArr: number[] = [];
  private normArr: number[] = [];
  private colArr: number[] = [];
  private emArr: number[] = [];
  private triMeta: Array<{ a: Vec3; b: Vec3; c: Vec3; n: Vec3; emissive: number }> = [];

  addTriangle(a: Vec3, b: Vec3, c: Vec3, color: Vec3, emissive = 0): void {
    const n = faceNormal(a, b, c);
    this.posArr.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    this.normArr.push(n[0], n[1], n[2], n[0], n[1], n[2], n[0], n[1], n[2]);
    this.colArr.push(
      color[0], color[1], color[2],
      color[0], color[1], color[2],
      color[0], color[1], color[2]
    );
    this.emArr.push(emissive, emissive, emissive);
    this.triMeta.push({ a, b, c, n, emissive });
  }

  addTriangleVertexColors(
    a: Vec3,
    b: Vec3,
    c: Vec3,
    ca: Vec3,
    cb: Vec3,
    cc: Vec3,
    emissive = 0
  ): void {
    const n = faceNormal(a, b, c);
    this.posArr.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    this.normArr.push(n[0], n[1], n[2], n[0], n[1], n[2], n[0], n[1], n[2]);
    this.colArr.push(
      ca[0], ca[1], ca[2],
      cb[0], cb[1], cb[2],
      cc[0], cc[1], cc[2]
    );
    this.emArr.push(emissive, emissive, emissive);
    this.triMeta.push({ a, b, c, n, emissive });
  }

  addQuad(a: Vec3, b: Vec3, c: Vec3, d: Vec3, color: Vec3, emissive = 0): void {
    this.addTriangle(a, b, c, color, emissive);
    this.addTriangle(a, c, d, color, emissive);
  }

  addQuadVertexColors(
    a: Vec3,
    b: Vec3,
    c: Vec3,
    d: Vec3,
    ca: Vec3,
    cb: Vec3,
    cc: Vec3,
    cd: Vec3,
    emissive = 0
  ): void {
    this.addTriangleVertexColors(a, b, c, ca, cb, cc, emissive);
    this.addTriangleVertexColors(a, c, d, ca, cc, cd, emissive);
  }

  addBox(sx: number, sy: number, sz: number, color: Vec3, opts?: TransformOpts): void {
    const hx = sx * 0.5;
    const hy = sy * 0.5;
    const hz = sz * 0.5;
    const v = (x: number, y: number, z: number): Vec3 => applyTransform([x, y, z], opts);
    const em = opts?.emissive ?? 0;

    // +X right
    this.addQuad(v(hx, -hy, hz), v(hx, -hy, -hz), v(hx, hy, -hz), v(hx, hy, hz), color, em);
    // -X left
    this.addQuad(v(-hx, -hy, -hz), v(-hx, -hy, hz), v(-hx, hy, hz), v(-hx, hy, -hz), color, em);
    // +Y top
    this.addQuad(v(-hx, hy, hz), v(hx, hy, hz), v(hx, hy, -hz), v(-hx, hy, -hz), color, em);
    // -Y bottom
    this.addQuad(v(-hx, -hy, -hz), v(hx, -hy, -hz), v(hx, -hy, hz), v(-hx, -hy, hz), color, em);
    // +Z front
    this.addQuad(v(-hx, -hy, hz), v(hx, -hy, hz), v(hx, hy, hz), v(-hx, hy, hz), color, em);
    // -Z back
    this.addQuad(v(hx, -hy, -hz), v(-hx, -hy, -hz), v(-hx, hy, -hz), v(hx, hy, -hz), color, em);
  }

  addBoxBounds(
    minX: number,
    maxX: number,
    minY: number,
    maxY: number,
    minZ: number,
    maxZ: number,
    color: Vec3,
    emissive = 0
  ): void {
    this.addBox(maxX - minX, maxY - minY, maxZ - minZ, color, {
      pos: [(minX + maxX) * 0.5, (minY + maxY) * 0.5, (minZ + maxZ) * 0.5],
      emissive,
    });
  }

  /**
   * Axis-aligned watertight box with baked ground-contact wall-foot AO gradient along its 4 vertical faces.
   * Splits vertical walls coplanarly at ySplit (dot = 1.0 -> zero extra interior crease lines, strictly positive volume).
   */
  addBoxBoundsWithFootAo(
    minX: number,
    maxX: number,
    minY: number,
    maxY: number,
    minZ: number,
    maxZ: number,
    color: Vec3,
    aoHeight = 0.65,
    aoScale = 0.70
  ): void {
    const h = maxY - minY;
    if (h <= 0.35) {
      this.addBoxBounds(minX, maxX, minY, maxY, minZ, maxZ, color, 0);
      return;
    }
    const ySplit = minY + Math.min(aoHeight, h * 0.55);
    const dark: Vec3 = [color[0] * aoScale, color[1] * aoScale, color[2] * aoScale];

    // +X right (lower AO band + upper full-color band)
    this.addQuadVertexColors(
      [maxX, minY, maxZ],
      [maxX, minY, minZ],
      [maxX, ySplit, minZ],
      [maxX, ySplit, maxZ],
      dark,
      dark,
      color,
      color
    );
    this.addQuad(
      [maxX, ySplit, maxZ],
      [maxX, ySplit, minZ],
      [maxX, maxY, minZ],
      [maxX, maxY, maxZ],
      color
    );

    // -X left
    this.addQuadVertexColors(
      [minX, minY, minZ],
      [minX, minY, maxZ],
      [minX, ySplit, maxZ],
      [minX, ySplit, minZ],
      dark,
      dark,
      color,
      color
    );
    this.addQuad(
      [minX, ySplit, minZ],
      [minX, ySplit, maxZ],
      [minX, maxY, maxZ],
      [minX, maxY, minZ],
      color
    );

    // +Z front
    this.addQuadVertexColors(
      [minX, minY, maxZ],
      [maxX, minY, maxZ],
      [maxX, ySplit, maxZ],
      [minX, ySplit, maxZ],
      dark,
      dark,
      color,
      color
    );
    this.addQuad(
      [minX, ySplit, maxZ],
      [maxX, ySplit, maxZ],
      [maxX, maxY, maxZ],
      [minX, maxY, maxZ],
      color
    );

    // -Z back
    this.addQuadVertexColors(
      [maxX, minY, minZ],
      [minX, minY, minZ],
      [minX, ySplit, minZ],
      [maxX, ySplit, minZ],
      dark,
      dark,
      color,
      color
    );
    this.addQuad(
      [maxX, ySplit, minZ],
      [minX, ySplit, minZ],
      [minX, maxY, minZ],
      [maxX, maxY, minZ],
      color
    );

    // +Y top & -Y bottom caps (unchanged outward winding)
    this.addQuad(
      [minX, maxY, maxZ],
      [maxX, maxY, maxZ],
      [maxX, maxY, minZ],
      [minX, maxY, minZ],
      color
    );
    this.addQuad(
      [minX, minY, minZ],
      [maxX, minY, minZ],
      [maxX, minY, maxZ],
      [minX, minY, maxZ],
      color
    );
  }

  /**
   * Closed, watertight sloped ramp prism with grounded base skirt (yBot = yLow - skirtDepth)
   * so signed volume is strictly positive and no zero-thickness knife-edge seam occurs.
   */
  addRampWedge(
    minX: number,
    maxX: number,
    minZ: number,
    maxZ: number,
    axis: 'x' | 'z',
    yLow: number,
    yHigh: number,
    dir: 1 | -1,
    color: Vec3,
    sideColor?: Vec3,
    skirtDepth = 0.15
  ): void {
    const yBot = yLow - skirtDepth;
    const heightAt = (x: number, z: number): number => {
      const t =
        axis === 'z'
          ? dir === 1
            ? (z - minZ) / Math.max(1e-4, maxZ - minZ)
            : (maxZ - z) / Math.max(1e-4, maxZ - minZ)
          : dir === 1
            ? (x - minX) / Math.max(1e-4, maxX - minX)
            : (maxX - x) / Math.max(1e-4, maxX - minX);
      return yLow + Math.max(0, Math.min(1, t)) * (yHigh - yLow);
    };

    const sCol = sideColor ?? color;
    const b00: Vec3 = [minX, yBot, minZ];
    const b10: Vec3 = [maxX, yBot, minZ];
    const b11: Vec3 = [maxX, yBot, maxZ];
    const b01: Vec3 = [minX, yBot, maxZ];

    const t00: Vec3 = [minX, heightAt(minX, minZ), minZ];
    const t10: Vec3 = [maxX, heightAt(maxX, minZ), minZ];
    const t11: Vec3 = [maxX, heightAt(maxX, maxZ), maxZ];
    const t01: Vec3 = [minX, heightAt(minX, maxZ), maxZ];

    // +Y sloped deck
    this.addQuad(t01, t11, t10, t00, color, 0);
    // -Y bottom skirt cap
    this.addQuad(b00, b10, b11, b01, sCol, 0);
    // +Z front face
    this.addQuad(b01, b11, t11, t01, sCol, 0);
    // -Z back face
    this.addQuad(b10, b00, t00, t10, sCol, 0);
    // +X right face
    this.addQuad(b11, b10, t10, t11, sCol, 0);
    // -X left face
    this.addQuad(b00, b01, t01, t00, sCol, 0);
  }

  /**
   * Closed outward-facing octahedron (great for glowing energy orbs, cores, and enemy projectiles).
   */
  addOctahedron(radius: number, color: Vec3, opts?: TransformOpts): void {
    const em = opts?.emissive ?? 0;
    const top = applyTransform([0, radius, 0], opts);
    const bot = applyTransform([0, -radius, 0], opts);
    const px = applyTransform([radius, 0, 0], opts);
    const nx = applyTransform([-radius, 0, 0], opts);
    const pz = applyTransform([0, 0, radius], opts);
    const nz = applyTransform([0, 0, -radius], opts);

    this.addTriangle(top, pz, px, color, em);
    this.addTriangle(top, px, nz, color, em);
    this.addTriangle(top, nz, nx, color, em);
    this.addTriangle(top, nx, pz, color, em);

    this.addTriangle(bot, px, pz, color, em);
    this.addTriangle(bot, nz, px, color, em);
    this.addTriangle(bot, nx, nz, color, em);
    this.addTriangle(bot, pz, nx, color, em);
  }

  /**
   * Chamfered octagonal-cross-section industrial prism along X axis.
   */
  addChamferBeamX(
    length: number,
    height: number,
    width: number,
    bevel: number,
    color: Vec3,
    opts?: TransformOpts
  ): void {
    const hx = length * 0.5;
    const hy = height * 0.5;
    const hz = width * 0.5;
    const b = Math.min(bevel, hy * 0.45, hz * 0.45);
    const em = opts?.emissive ?? 0;

    const profile: Array<[number, number]> = [
      [hy - b, hz],
      [hy, hz - b],
      [hy, -(hz - b)],
      [hy - b, -hz],
      [-(hy - b), -hz],
      [-hy, -(hz - b)],
      [-hy, hz - b],
      [-(hy - b), hz],
    ];

    const frontRing: Vec3[] = profile.map(([y, z]) => applyTransform([hx, y, z], opts));
    const backRing: Vec3[] = profile.map(([y, z]) => applyTransform([-hx, y, z], opts));

    const n = profile.length;
    for (let i = 0; i < n; i++) {
      const next = (i + 1) % n;
      this.addQuad(backRing[i], frontRing[i], frontRing[next], backRing[next], color, em);
    }

    const frontCenter = applyTransform([hx, 0, 0], opts);
    const backCenter = applyTransform([-hx, 0, 0], opts);
    for (let i = 0; i < n; i++) {
      const next = (i + 1) % n;
      this.addTriangle(frontCenter, frontRing[next], frontRing[i], color, em);
      this.addTriangle(backCenter, backRing[i], backRing[next], color, em);
    }
  }

  /**
   * Cylinder oriented along X, Y, or Z axis with verified right-handed outward winding.
   */
  addCylinder(
    radiusTop: number,
    radiusBot: number,
    length: number,
    segments: number,
    axis: 'x' | 'y' | 'z',
    color: Vec3,
    opts?: TransformOpts
  ): void {
    const hl = length * 0.5;
    const em = opts?.emissive ?? 0;
    const toLocal = (u: number, v: number, along: number): Vec3 => {
      if (axis === 'x') return [along, u, v];
      if (axis === 'y') return [u, along, v];
      return [u, v, along];
    };

    const ringA: Vec3[] = [];
    const ringB: Vec3[] = [];
    for (let i = 0; i < segments; i++) {
      const theta = (i / segments) * Math.PI * 2;
      const c = Math.cos(theta);
      const s = Math.sin(theta);
      ringA.push(applyTransform(toLocal(c * radiusTop, s * radiusTop, hl), opts));
      ringB.push(applyTransform(toLocal(c * radiusBot, s * radiusBot, -hl), opts));
    }

    const centerA = applyTransform(toLocal(0, 0, hl), opts);
    const centerB = applyTransform(toLocal(0, 0, -hl), opts);

    for (let i = 0; i < segments; i++) {
      const next = (i + 1) % segments;
      if (axis === 'y') {
        this.addQuad(ringB[i], ringA[i], ringA[next], ringB[next], color, em);
        this.addTriangle(centerA, ringA[next], ringA[i], color, em);
        this.addTriangle(centerB, ringB[i], ringB[next], color, em);
      } else {
        this.addQuad(ringB[i], ringB[next], ringA[next], ringA[i], color, em);
        this.addTriangle(centerA, ringA[i], ringA[next], color, em);
        this.addTriangle(centerB, ringB[next], ringB[i], color, em);
      }
    }
  }

  /**
   * Closed outward-wound 8-sided chamfered/elliptical tapered limb between arbitrary endpoints p0 -> p1.
   * Uses a strictly right-handed (u, v, axis) frame with optional domed cap bevels so anatomical
   * forearms, palms, and 3-phalanx fingers sculpt cleanly without blocky right-angle brick seams.
   */
  addTaperedLimb(
    p0: Vec3,
    p1: Vec3,
    rx0: number,
    rz0: number,
    rx1: number,
    rz1: number,
    color: Vec3,
    opts?: { upHint?: Vec3; cap0?: number; cap1?: number; emissive?: number; segments?: number }
  ): void {
    const dx = p1[0] - p0[0];
    const dy = p1[1] - p0[1];
    const dz = p1[2] - p0[2];
    const len = Math.hypot(dx, dy, dz);
    if (len < 1e-5) return;

    const ax = dx / len;
    const ay = dy / len;
    const az = dz / len;

    let refX = opts?.upHint ? opts.upHint[0] : 0;
    let refY = opts?.upHint ? opts.upHint[1] : 1;
    let refZ = opts?.upHint ? opts.upHint[2] : 0;
    const refLen = Math.hypot(refX, refY, refZ) || 1;
    refX /= refLen;
    refY /= refLen;
    refZ /= refLen;
    if (Math.abs(ax * refX + ay * refY + az * refZ) > 0.94) {
      if (Math.abs(ax) < 0.9) {
        refX = 1;
        refY = 0;
        refZ = 0;
      } else {
        refX = 0;
        refY = 0;
        refZ = 1;
      }
    }

    // u = normalize(cross(ref, axis)), v = cross(axis, u) => det([u, v, axis]) = +1 (right-handed)
    let ux = refY * az - refZ * ay;
    let uy = refZ * ax - refX * az;
    let uz = refX * ay - refY * ax;
    const uLen = Math.hypot(ux, uy, uz) || 1;
    ux /= uLen;
    uy /= uLen;
    uz /= uLen;

    const vx = ay * uz - az * uy;
    const vy = az * ux - ax * uz;
    const vz = ax * uy - ay * ux;

    const segs = opts?.segments ?? 8;
    const em = opts?.emissive ?? 0;
    const cap0 = opts?.cap0 ?? 0;
    const cap1 = opts?.cap1 ?? 0;

    const ring0: Vec3[] = [];
    const ring1: Vec3[] = [];
    for (let i = 0; i < segs; i++) {
      const theta = ((i + 0.5) / segs) * Math.PI * 2;
      const c = Math.cos(theta);
      const s = Math.sin(theta);
      ring0.push([
        p0[0] + ux * (rx0 * c) + vx * (rz0 * s),
        p0[1] + uy * (rx0 * c) + vy * (rz0 * s),
        p0[2] + uz * (rx0 * c) + vz * (rz0 * s),
      ]);
      ring1.push([
        p1[0] + ux * (rx1 * c) + vx * (rz1 * s),
        p1[1] + uy * (rx1 * c) + vy * (rz1 * s),
        p1[2] + uz * (rx1 * c) + vz * (rz1 * s),
      ]);
    }

    const tip0: Vec3 = [p0[0] - ax * cap0, p0[1] - ay * cap0, p0[2] - az * cap0];
    const tip1: Vec3 = [p1[0] + ax * cap1, p1[1] + ay * cap1, p1[2] + az * cap1];

    for (let i = 0; i < segs; i++) {
      const next = (i + 1) % segs;
      this.addQuad(ring0[i], ring0[next], ring1[next], ring1[i], color, em);
      this.addTriangle(tip1, ring1[i], ring1[next], color, em);
      this.addTriangle(tip0, ring0[next], ring0[i], color, em);
    }
  }

  /**
   * Closed 12-edge chamfered metallic prism oriented along Y (crisp beveled hilts, bolsters & guards).
   * Strictly right-handed outward winding (computeSignedVolume > 0).
   */
  addBeveledBox(
    sx: number,
    sy: number,
    sz: number,
    bevel: number,
    color: Vec3,
    opts?: TransformOpts
  ): void {
    const hx = sx * 0.5;
    const hy = sy * 0.5;
    const hz = sz * 0.5;
    const b = Math.min(bevel, hx * 0.42, hy * 0.42, hz * 0.42);
    if (b <= 1e-5) {
      this.addBox(sx, sy, sz, color, opts);
      return;
    }
    const em = opts?.emissive ?? 0;
    const makeRing = (y: number, inset: number): Vec3[] => {
      const ix = Math.max(1e-4, hx - inset);
      const iz = Math.max(1e-4, hz - inset);
      const ib = Math.min(b, ix * 0.48, iz * 0.48);
      const pts: Array<[number, number]> = [
        [ix - ib, iz],
        [ix, iz - ib],
        [ix, -(iz - ib)],
        [ix - ib, -iz],
        [-(ix - ib), -iz],
        [-ix, -(iz - ib)],
        [-ix, iz - ib],
        [-(ix - ib), iz],
      ];
      return pts.map(([x, z]) => applyTransform([x, y, z], opts));
    };

    const r0 = makeRing(-hy, b);
    const r1 = makeRing(-hy + b, 0);
    const r2 = makeRing(hy - b, 0);
    const r3 = makeRing(hy, b);
    const rings = [r0, r1, r2, r3];

    for (let s = 0; s < 3; s++) {
      const lo = rings[s];
      const hi = rings[s + 1];
      for (let i = 0; i < 8; i++) {
        const next = (i + 1) % 8;
        this.addQuad(lo[i], lo[next], hi[next], hi[i], color, em);
      }
    }

    const cTop = applyTransform([0, hy, 0], opts);
    const cBot = applyTransform([0, -hy, 0], opts);
    for (let i = 0; i < 8; i++) {
      const next = (i + 1) % 8;
      this.addTriangle(cTop, r3[i], r3[next], color, em);
      this.addTriangle(cBot, r0[next], r0[i], color, em);
    }
  }

  /**
   * Continuous watertight multi-station lofted blade along a smooth spine curve.
   * Uses a continuous right-handed orthonormal frame (R, T, U) with det = +1 so YZ-plane curved blades
   * (karambit, katana, scythe, butterfly, kunai, phase) sweep seamlessly with zero polygon kinks,
   * zero cross-blade seam creases, smooth per-vertex metallic gradients, and strictly positive volume.
   */
  addLoftedBlade(
    sections: readonly LoftedBladeSection[],
    opts?: { hexagonal?: boolean; emissive?: number }
  ): void {
    const count = sections.length;
    if (count < 2) return;
    const hex = opts?.hexagonal ?? true;
    const em = opts?.emissive ?? 0;

    const rings: Vec3[][] = [];
    const ringColors: Vec3[][] = [];

    for (let k = 0; k < count; k++) {
      const prev = sections[Math.max(0, k - 1)].p;
      const next = sections[Math.min(count - 1, k + 1)].p;
      let tx = next[0] - prev[0];
      let ty = next[1] - prev[1];
      let tz = next[2] - prev[2];
      const tLen = Math.hypot(tx, ty, tz);
      if (tLen < 1e-6) {
        tx = 0;
        ty = 1;
        tz = 0;
      } else {
        tx /= tLen;
        ty /= tLen;
        tz /= tLen;
      }

      let refX = 1;
      let refY = 0;
      let refZ = 0;
      if (Math.abs(tx) > 0.92) {
        refX = 0;
        refY = 0;
        refZ = 1;
      }
      // U = normalize(ref x T), R = T x U => exact right-handed basis (R x T = U, det = +1)
      let ux = refY * tz - refZ * ty;
      let uy = refZ * tx - refX * tz;
      let uz = refX * ty - refY * tx;
      const uLen = Math.hypot(ux, uy, uz) || 1;
      ux /= uLen;
      uy /= uLen;
      uz /= uLen;

      const rxAxis = ty * uz - tz * uy;
      const ryAxis = tz * ux - tx * uz;
      const rzAxis = tx * uy - ty * ux;

      const sec = sections[k];
      const c = sec.p;
      const rx = Math.max(0.0022, sec.rx);
      const rf = Math.max(0.0028, sec.rzFront);
      const rb = Math.max(0.0028, sec.rzBack);
      const mainCol = sec.color;
      const backCol = sec.backColor ?? mainCol;
      const edgeCol = sec.edgeColor ?? mainCol;

      const pt = (rOff: number, uOff: number): Vec3 => [
        c[0] + rxAxis * rOff + ux * uOff,
        c[1] + ryAxis * rOff + uy * uOff,
        c[2] + rzAxis * rOff + uz * uOff,
      ];

      if (hex) {
        const sRx = Math.max(0.002, sec.shoulderRx ?? rx * 0.86);
        rings.push([
          pt(0, -rf),
          pt(-rx, -rf * 0.24),
          pt(-sRx, rb * 0.56),
          pt(0, rb),
          pt(sRx, rb * 0.56),
          pt(rx, -rf * 0.24),
        ]);
        ringColors.push([edgeCol, mainCol, backCol, backCol, backCol, mainCol]);
      } else {
        rings.push([pt(0, -rf), pt(-rx, 0), pt(0, rb), pt(rx, 0)]);
        ringColors.push([edgeCol, mainCol, backCol, mainCol]);
      }
    }

    const n = rings[0].length;
    for (let k = 0; k < count - 1; k++) {
      const bot = rings[k];
      const top = rings[k + 1];
      const cBot = ringColors[k];
      const cTop = ringColors[k + 1];
      for (let i = 0; i < n; i++) {
        const next = (i + 1) % n;
        this.addQuadVertexColors(
          bot[i],
          bot[next],
          top[next],
          top[i],
          cBot[i],
          cBot[next],
          cTop[next],
          cTop[i],
          em
        );
      }
    }

    // Watertight end caps (outward normals along -T0 and +Tlast)
    const first = rings[0];
    const firstCols = ringColors[0];
    const startCenter = sections[0].p;
    const startCol = sections[0].color;
    for (let i = 0; i < n; i++) {
      const next = (i + 1) % n;
      this.addTriangleVertexColors(
        startCenter,
        first[next],
        first[i],
        startCol,
        firstCols[next],
        firstCols[i],
        em
      );
    }

    const lastIdx = count - 1;
    const last = rings[lastIdx];
    const lastCols = ringColors[lastIdx];
    const endCenter = sections[lastIdx].p;
    const endCol = sections[lastIdx].color;
    for (let i = 0; i < n; i++) {
      const next = (i + 1) % n;
      this.addTriangleVertexColors(
        endCenter,
        last[i],
        last[next],
        endCol,
        lastCols[i],
        lastCols[next],
        em
      );
    }
  }

  /**
   * Segmented polygonal torus hoop in YZ or XZ plane.
   */
  addHoop(
    majorRadius: number,
    tubeRadius: number,
    radialSegs: number,
    plane: 'yz' | 'xz',
    color: Vec3,
    opts?: TransformOpts & { tubeSegs?: number }
  ): void {
    const em = opts?.emissive ?? 0;
    const tubeSegs = Math.max(4, Math.round(opts?.tubeSegs ?? 6));
    const rings: Vec3[][] = [];

    for (let i = 0; i < radialSegs; i++) {
      const phi = (i / radialSegs) * Math.PI * 2;
      const cp = Math.cos(phi);
      const sp = Math.sin(phi);
      const ring: Vec3[] = [];
      for (let j = 0; j < tubeSegs; j++) {
        const theta = (j / tubeSegs) * Math.PI * 2;
        const ct = Math.cos(theta);
        const st = Math.sin(theta);
        const r = majorRadius + tubeRadius * ct;
        const local: Vec3 =
          plane === 'yz'
            ? [tubeRadius * st, r * cp, r * sp]
            : [r * cp, tubeRadius * st, r * sp];
        ring.push(applyTransform(local, opts));
      }
      rings.push(ring);
    }

    for (let i = 0; i < radialSegs; i++) {
      const ni = (i + 1) % radialSegs;
      for (let j = 0; j < tubeSegs; j++) {
        const nj = (j + 1) % tubeSegs;
        if (plane === 'yz') {
          this.addQuad(rings[i][j], rings[ni][j], rings[ni][nj], rings[i][nj], color, em);
        } else {
          this.addQuad(rings[i][j], rings[i][nj], rings[ni][nj], rings[ni][j], color, em);
        }
      }
    }
  }

  build(opts?: { creaseMinDot?: number }): BuiltMesh {
    const creaseMinDot = opts?.creaseMinDot ?? 0.82;
    const vertexCount = this.posArr.length / 3;
    const positions = new Float32Array(this.posArr);
    const normals = new Float32Array(this.normArr);
    const colors = new Float32Array(this.colArr);
    const emissive = new Float32Array(this.emArr);

    // 1. Welded smooth normals per quantized position for crack-free inverted-hull outlines
    const accum = new Map<string, [number, number, number]>();
    for (let i = 0; i < vertexCount; i++) {
      const key = quantKey([positions[i * 3], positions[i * 3 + 1], positions[i * 3 + 2]]);
      const prev = accum.get(key);
      if (prev) {
        prev[0] += normals[i * 3];
        prev[1] += normals[i * 3 + 1];
        prev[2] += normals[i * 3 + 2];
      } else {
        accum.set(key, [normals[i * 3], normals[i * 3 + 1], normals[i * 3 + 2]]);
      }
    }

    const smoothNormals = new Float32Array(vertexCount * 3);
    for (let i = 0; i < vertexCount; i++) {
      const key = quantKey([positions[i * 3], positions[i * 3 + 1], positions[i * 3 + 2]]);
      const sum = accum.get(key);
      if (sum) {
        const len = Math.hypot(sum[0], sum[1], sum[2]);
        if (len > 1e-4) {
          smoothNormals[i * 3] = sum[0] / len;
          smoothNormals[i * 3 + 1] = sum[1] / len;
          smoothNormals[i * 3 + 2] = sum[2] / len;
          continue;
        }
      }
      smoothNormals[i * 3] = normals[i * 3];
      smoothNormals[i * 3 + 1] = normals[i * 3 + 1];
      smoothNormals[i * 3 + 2] = normals[i * 3 + 2];
    }

    // 2. Hard-crease interior ink line extraction
    const edgeMap = new Map<string, { p0: Vec3; p1: Vec3; normals: Vec3[]; emissive: number }>();
    const addEdge = (p0: Vec3, p1: Vec3, n: Vec3, em: number) => {
      const k0 = quantKey(p0);
      const k1 = quantKey(p1);
      if (k0 === k1) return;
      const key = k0 < k1 ? `${k0}|${k1}` : `${k1}|${k0}`;
      const existing = edgeMap.get(key);
      if (existing) {
        existing.normals.push(n);
      } else {
        edgeMap.set(key, { p0, p1, normals: [n], emissive: em });
      }
    };

    for (const tri of this.triMeta) {
      addEdge(tri.a, tri.b, tri.n, tri.emissive);
      addEdge(tri.b, tri.c, tri.n, tri.emissive);
      addEdge(tri.c, tri.a, tri.n, tri.emissive);
    }

    const lineCoords: number[] = [];
    for (const edge of edgeMap.values()) {
      if (edge.emissive > 0.65) continue;
      if (edge.normals.length === 1) {
        lineCoords.push(
          edge.p0[0], edge.p0[1], edge.p0[2],
          edge.p1[0], edge.p1[1], edge.p1[2]
        );
      } else if (edge.normals.length >= 2) {
        const n0 = edge.normals[0];
        const n1 = edge.normals[1];
        const dot = n0[0] * n1[0] + n0[1] * n1[1] + n0[2] * n1[2];
        if (dot < creaseMinDot) {
          lineCoords.push(
            edge.p0[0], edge.p0[1], edge.p0[2],
            edge.p1[0], edge.p1[1], edge.p1[2]
          );
        }
      }
    }

    return {
      positions,
      normals,
      smoothNormals,
      colors,
      emissive,
      vertexCount,
      creaseLines: new Float32Array(lineCoords),
      creaseVertexCount: lineCoords.length / 3,
    };
  }
}

/**
 * Computes signed volume of a closed triangle mesh (sum of dot(a, cross(b, c)) / 6).
 * Strictly > 0 proves outward-facing right-handed winding.
 */
export function computeSignedVolume(mesh: BuiltMesh): number {
  const p = mesh.positions;
  let vol6 = 0;
  for (let i = 0; i < mesh.vertexCount; i += 3) {
    const i0 = i * 3;
    const i1 = (i + 1) * 3;
    const i2 = (i + 2) * 3;
    const ax = p[i0], ay = p[i0 + 1], az = p[i0 + 2];
    const bx = p[i1], by = p[i1 + 1], bz = p[i1 + 2];
    const cx = p[i2], cy = p[i2 + 1], cz = p[i2 + 2];
    const crossX = by * cz - bz * cy;
    const crossY = bz * cx - bx * cz;
    const crossZ = bx * cy - by * cx;
    vol6 += ax * crossX + ay * crossY + az * crossZ;
  }
  return vol6 / 6;
}
