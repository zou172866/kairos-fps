/**
 * Pure, zero-GC knife draw-spin pose model (V13.3 high-speed clarity, see KNIFE_HIGH_SPEED_CLARITY_SPEC.md v2.1).
 *
 * Shared by the WebGL renderer and the headless verifier so framing / pivot / curve checks (#60~#63)
 * exercise the exact production math instead of a re-implementation.
 */
import type { KnifeSkinId } from '../game/types';
import { buildKnifeMesh, KNIFE_SNAP_DRAW } from './knifeGeometry';

export type KnifeDrawStyle = 'snap' | 'toss';

export function clamp01(v: number): number {
  return v <= 0 ? 0 : v >= 1 ? 1 : v;
}

/** C2-continuous quintic smoothstep (strictly lo < hi) for silky zero-jerk viewmodel curves */
export function smoothstep(lo: number, hi: number, x: number): number {
  const u = clamp01((x - lo) / Math.max(1e-5, hi - lo));
  return u * u * u * (u * (u * 6 - 15) + 10);
}

/** Smooth critically-damped wrist-catch micro-settle over [start, 1] — strictly 0 at both ends */
export function dampedCatch(p: number, start: number): number {
  const u = smoothstep(start, 1.0, p);
  return Math.sin(u * Math.PI) * (1 - u * 0.45);
}

/** Ballistic airborne toss arc over [launch, land]: 0 at launch/land, buoyant hang-time apex 1.0 at mid-flight */
export function tossParabola(p: number, launch: number, land: number): number {
  if (p <= launch || p >= land) return 0;
  const u = clamp01((p - launch) / Math.max(1e-5, land - launch));
  const s = Math.sin(u * Math.PI);
  return s * (0.72 + 0.28 * s);
}

/** Weighted palm-catch impact recoil over [land, 1]: sharp catch dip right after land, cushioned settle to exact 0 at p=1 */
export function catchImpact(p: number, land: number): number {
  if (p <= land || p >= 1.0) return 0;
  const u = clamp01((p - land) / Math.max(1e-5, 1.0 - land));
  const inv = 1 - u;
  return Math.sin(u * Math.PI) * inv * inv * 2.6;
}

/**
 * 快拔咬合曲线 f(t)=1-(1-t)²(1-2.2t²)：t∈[0,1] → 0..1。
 * 起步带初速（f'(0)=2，「甩」出来），末段约 1.7% 微过冲后 f(1)=1、f'(1)=0 零斜率锁定。
 */
export function snapCurve(t: number): number {
  const u = clamp01(t);
  const inv = 1 - u;
  return 1 - inv * inv * (1 - 2.2 * u * u);
}

/** 旧版甩转曲线峰值斜率 1.25（f(t)=1.25(t − t⁵/5)），仅供基线对比与 #63 快照。 */
export const LEGACY_SPIN_PEAK = 1.25;

export function legacySpinCurve(t: number): number {
  const u = clamp01(t);
  const u2 = u * u;
  return 1.25 * (u - u2 * u2 * u * 0.2);
}

/**
 * V13.3 近匀速甩转曲线 f(t)=(13/12)(t − t¹³/13)，f'(t)=(13/12)(1 − t¹²)。
 * f(0)=0、f(1)=1（4 整圈、总时长、平均转速不变）、f'(1)=0（C1 咬合）；
 * 峰值角速度由均速 1.25× 降到 1.083×（−13.3%），直接压低 60Hz 显示保持模糊。
 */
export function spinCurve(t: number): number {
  const u = clamp01(t);
  const u4 = u * u * u * u;
  const u12 = u4 * u4 * u4;
  return (13 / 12) * (u - (u12 * u) / 13);
}

export function spinCurveDeriv(t: number): number {
  const u = clamp01(t);
  const u4 = u * u * u * u;
  return (13 / 12) * (1 - u4 * u4 * u4);
}

/** 本地 YZ 最小外接圆（MEC）圆心 (y, z) 与半径，以及绕握柄原点的半径（§2.2 实测）。 */
export const KNIFE_SPIN_PIVOT: Record<KnifeSkinId, { readonly y: number; readonly z: number; readonly rMec: number; readonly rGrip: number }> = {
  butterfly: { y: 0.129, z: -0.026, rMec: 0.831, rGrip: 0.961 },
  karambit: { y: -0.06, z: -0.224, rMec: 0.634, rGrip: 0.74 },
  katana: { y: 0.219, z: -0.067, rMec: 0.938, rGrip: 1.163 },
  phase: { y: 0.22, z: -0.016, rMec: 0.888, rGrip: 1.108 },
  kunai: { y: 0.163, z: -0.005, rMec: 0.805, rGrip: 0.967 },
  scythe: { y: 0.006, z: -0.098, rMec: 0.694, rGrip: 0.782 },
};

/**
 * 旋转期构图偏移 [dTx, dTy, dTz]（× faceOn 混入），按宽高比分两档并线性插值：
 * - `wide`（16:9 及更宽）：完整入画 + 零遮挡准星（margin 0.04）
 * - `narrow`（4:3）：完整入画 + 遮挡 ≤ 基线（§6 Q2 = a）
 * 数值由 §7 求解脚本在 #62 约束下解出（优先保留刀体尺寸，其次最小平移）。
 */
export interface KnifeSpinFrame {
  readonly wide: readonly [number, number, number];
  readonly narrow: readonly [number, number, number];
}

export const KNIFE_SPIN_FRAME: Record<KnifeSkinId, Record<KnifeDrawStyle, KnifeSpinFrame>> = {
  butterfly: {
    snap: { wide: [0.076, -0.06, -0.075], narrow: [0, -0.087, -0.13] },
    toss: { wide: [0.072, -0.051, -0.05], narrow: [0.001, -0.073, -0.097] },
  },
  karambit: {
    snap: { wide: [0.073, 0.006, -0.043], narrow: [0.003, -0.038, -0.13] },
    toss: { wide: [0.078, -0.023, -0.07], narrow: [0.029, -0.068, -0.163] },
  },
  katana: {
    snap: { wide: [0.094, -0.117, -0.132], narrow: [0.031, -0.175, -0.25] },
    toss: { wide: [0.105, -0.086, -0.063], narrow: [0.024, -0.12, -0.132] },
  },
  phase: {
    snap: { wide: [0.087, -0.101, -0.105], narrow: [0.025, -0.153, -0.208] },
    toss: { wide: [0.093, -0.09, -0.068], narrow: [0.003, -0.105, -0.097] },
  },
  kunai: {
    snap: { wide: [0.06, -0.054, -0.04], narrow: [0.027, -0.106, -0.145] },
    toss: { wide: [0.065, -0.06, -0.038], narrow: [-0.026, -0.062, -0.043] },
  },
  scythe: {
    snap: { wide: [0.05, -0.003, -0.05], narrow: [-0.001, -0.043, -0.13] },
    toss: { wide: [0.059, -0.027, -0.04], narrow: [0.014, -0.07, -0.127] },
  },
};

export const KNIFE_FRAME_ASPECT_NARROW = 4 / 3;
export const KNIFE_FRAME_ASPECT_WIDE = 16 / 9;

export interface KnifeDrawEvalOpts {
  /** viewport 宽高比（默认 16:9） */
  aspect?: number;
  /** 复现 V13.2 基线：旧曲线、无构图偏移、无 MEC 支点（仅 headless 对比） */
  legacy?: boolean;
  /** 覆盖构图偏移（仅求解脚本使用） */
  frame?: readonly [number, number, number];
}

const NO_OPTS: KnifeDrawEvalOpts = {};

export interface KnifeDrawDelta {
  tx: number;
  ty: number;
  tz: number;
  rotX: number;
  rotY: number;
  rotZ: number;
  spinRotX: number;
  flashAmt: number;
  sheenRimBoost: number;
  tossAlpha: number;
  catchAlpha: number;
  /** 宽刀面正对镜头的旋转包络 0..1 */
  faceOn: number;
  /** 当前自转角速度 rad/s（≥0） */
  spinOmega: number;
  /** MEC 支点权重 w = faceOn · smoothstep(0.08, 0.30, tossAlpha) */
  pivotW: number;
}

export function createKnifeDrawDelta(): KnifeDrawDelta {
  return {
    tx: 0,
    ty: 0,
    tz: 0,
    rotX: 0,
    rotY: 0,
    rotZ: 0,
    spinRotX: 0,
    flashAmt: 0,
    sheenRimBoost: 0,
    tossAlpha: 0,
    catchAlpha: 0,
    faceOn: 0,
    spinOmega: 0,
    pivotW: 0,
  };
}

/**
 * 切刀旋转姿态增量（相对 idle 基准姿态）。`opts.legacy` 复现 V13.2 基线，只供 headless 基线对比使用。
 * 渲染器每帧复用同一个 opts 对象，零 GC。
 */
export function evalKnifeDrawDelta(
  skin: KnifeSkinId,
  style: KnifeDrawStyle,
  variant: number,
  drawP: number,
  out: KnifeDrawDelta,
  opts: KnifeDrawEvalOpts = NO_OPTS
): KnifeDrawDelta {
  const legacy = Boolean(opts.legacy);
  out.tx = 0;
  out.ty = 0;
  out.tz = 0;
  out.rotX = 0;
  out.rotY = 0;
  out.rotZ = 0;
  out.spinRotX = 0;
  out.flashAmt = 0;
  out.sheenRimBoost = 0;
  out.tossAlpha = 0;
  out.catchAlpha = 0;
  out.faceOn = 0;
  out.spinOmega = 0;
  out.pivotW = 0;
  if (drawP <= 0) return out;

  const p = clamp01(drawP);
  const cfg = KNIFE_SNAP_DRAW[skin];
  const dur = Math.max(1e-3, cfg.duration);
  const pl = Math.min(0.9, cfg.lockSec / dur);
  const t = clamp01(p / pl);
  const sp = legacy ? legacySpinCurve(t) : spinCurve(t);
  const spinAng = (1 - sp) * Math.PI * 2 * cfg.spins;
  const faceOn = p < pl ? smoothstep(0.0, 0.08, t) * (1 - smoothstep(0.84, 1.0, t)) : 0;
  const deriv = legacy ? LEGACY_SPIN_PEAK * (1 - t * t * t * t) : spinCurveDeriv(t);
  out.faceOn = faceOn;
  out.spinOmega = p < pl ? (Math.PI * 2 * cfg.spins * deriv) / (pl * dur) : 0;

  let tx = 0;
  let ty = 0;
  let tz = 0;
  let rotX = 0;
  let rotY = 0;
  let rotZ = 0;
  let spinRotX = 0;
  let flashAmt = 0;
  let sheenRimBoost = 0;
  let tossAlpha = 0;
  let catchAlpha = 0;

  if (style === 'snap') {
    // V13.4 枪→刀「低位收臂高清旋转快拔」：全 6 刀统一低抛脱手 + MEC 质心 4 整圈正对旋转 → lockSec 咬合
    // 零泛白对比度拉满，o / spinAng / faceOn / hop 在 p=pl 前归零，imp / settle 在 p=1 精确归零（C1 回 idle）
    const pe = Math.min(pl, 0.13 / dur);
    const o = 1 - snapCurve(p / pe);
    const arc = 4 * o * (1 - o);
    const imp = catchImpact(p, pl);
    const settle = dampedCatch(p, pl);
    const s = variant === 1 ? -1 : 1;
    const hop = legacy ? 0 : tossParabola(p, 0, pl);
    catchAlpha = Math.max(catchAlpha, imp * 0.85);
    if (skin === 'butterfly') {
      // 右下甩入 → 宽刀面正对镜头低抛 Rx 整圈风车翻刃 → 掌心咬合
      const skinHop = legacy ? tossParabola(p, pe * 0.4, pl) : hop;
      tossAlpha = Math.max(tossAlpha, skinHop);
      tx += 0.06 * o * s + 0.012 * arc - 0.09 * faceOn + 0.012 * settle;
      ty += -0.15 * o + 0.025 * arc + 0.165 * faceOn + 0.015 * skinHop - 0.03 * imp;
      tz += 0.02 * o - 0.02 * faceOn;
      const sX = -spinAng * s;
      rotX += sX - 0.18 * o - 0.14 * imp;
      spinRotX += sX;
      rotY += -0.22 * o * s + 1.0 * faceOn + 0.1 * settle;
      rotZ += -0.14 * faceOn + 0.1 * settle * s;
      flashAmt = Math.max(flashAmt, 0.16 * imp);
      sheenRimBoost = Math.max(sheenRimBoost, 0.24 * faceOn + 0.36 * imp);
    } else if (skin === 'karambit') {
      // 左下勾入 → 宽刀面低抛 MEC 质心平面风车转（收臂不露长袖）→ 锁入握持
      tossAlpha = Math.max(tossAlpha, hop);
      tx += -0.08 * o - 0.012 * arc - 0.095 * faceOn;
      ty += -0.14 * o + 0.024 * arc + 0.145 * faceOn + 0.01 * hop - 0.028 * imp;
      tz += -0.01 * arc + 0.038 * faceOn;
      const sX = spinAng * s;
      rotX += sX - 0.14 * imp;
      spinRotX += sX;
      rotY += -0.2 * o + 1.02 * faceOn - 0.08 * settle;
      rotZ += 0.22 * o * s - 0.14 * faceOn + 0.09 * settle * s;
      flashAmt = Math.max(flashAmt, 0.15 * imp);
      sheenRimBoost = Math.max(sheenRimBoost, 0.24 * faceOn + 0.32 * imp);
    } else if (skin === 'katana') {
      // 居合横拔：自左侧「鞘」位滑出 → 宽弧刃正对镜头低抛 Rx 整圈刃花 → 柄部沉接
      const skinHop = legacy ? tossParabola(p, pe * 0.5, pl) : hop;
      tossAlpha = Math.max(tossAlpha, skinHop);
      tx += -0.2 * o - 0.08 * faceOn + 0.012 * settle;
      ty += -0.06 * o + 0.02 * arc + 0.17 * faceOn + 0.012 * skinHop - 0.034 * imp;
      tz += 0.02 * o - 0.08 * faceOn;
      const sX = -spinAng * s;
      rotX += sX + 0.16 * o - 0.18 * imp;
      spinRotX += sX;
      rotY += -0.55 * o + 0.99 * faceOn + 0.08 * settle;
      rotZ += 0.65 * o - 0.14 * faceOn;
      flashAmt = Math.max(flashAmt, 0.16 * imp);
      sheenRimBoost = Math.max(sheenRimBoost, 0.28 * faceOn + 0.36 * imp);
    } else if (skin === 'phase') {
      // 相位闪现：短距上浮悬停 → 双棱晶体宽面正对镜头纯平面自转 → 磁吸咬合
      const skinHop = legacy ? tossParabola(p, pe * 0.4, pl) : hop;
      tossAlpha = Math.max(tossAlpha, skinHop);
      tx += -0.04 * o + 0.014 * arc * s - 0.09 * faceOn;
      ty += -0.14 * o + 0.028 * arc + 0.17 * faceOn + 0.015 * skinHop - 0.03 * imp;
      tz += -0.015 * arc - 0.045 * faceOn;
      const sX = -spinAng * s;
      rotX += sX + 0.16 * o - 0.16 * imp;
      spinRotX += sX;
      rotY += 1.0 * faceOn + Math.sin(sp * Math.PI * 2) * 0.06 * faceOn;
      rotZ += -0.14 * faceOn + 0.1 * settle * s;
      flashAmt = Math.max(flashAmt, 0.2 * imp);
      sheenRimBoost = Math.max(sheenRimBoost, 0.3 * faceOn + 0.42 * imp);
    } else if (skin === 'kunai') {
      // 苦无抽刃：下方直抽 → 宽菱刃与尾环正对镜头掌上飞旋 → 落掌
      const skinHop = legacy ? tossParabola(p, pe * 0.4, pl) : hop;
      tossAlpha = Math.max(tossAlpha, skinHop);
      tx += -0.07 * o - 0.095 * faceOn;
      ty += -0.15 * o + 0.025 * arc + 0.165 * faceOn + 0.014 * skinHop - 0.036 * imp;
      tz += -0.012 * arc - 0.01 * faceOn + 0.01 * imp;
      const sX = spinAng * s;
      rotX += sX - 0.2 * imp;
      spinRotX += sX;
      rotY += 0.24 * o + 1.01 * faceOn + 0.06 * settle;
      rotZ += -0.14 * faceOn + 0.09 * settle * s;
      flashAmt = Math.max(flashAmt, 0.16 * imp);
      sheenRimBoost = Math.max(sheenRimBoost, 0.26 * faceOn + 0.38 * imp);
    } else {
      // 战镰：低位大弧回勾 → 血月弯镰低抛 MEC 质心月轮旋（收臂不露长袖）→ 沉重咬合
      tossAlpha = Math.max(tossAlpha, hop);
      tx += 0.12 * o - 0.016 * arc - 0.09 * faceOn;
      ty += -0.16 * o + 0.03 * arc + 0.15 * faceOn + 0.01 * hop - 0.05 * imp;
      tz += -0.02 * o + 0.02 * faceOn;
      const sX = -spinAng * s;
      rotX += sX - 0.32 * o - 0.24 * imp;
      spinRotX += sX;
      rotY += 0.24 * o + 1.02 * faceOn - 0.08 * settle;
      rotZ += -0.14 * faceOn - 0.1 * settle * s;
      flashAmt = Math.max(flashAmt, 0.18 * imp);
      sheenRimBoost = Math.max(sheenRimBoost, 0.28 * faceOn + 0.38 * imp);
    }
  } else {
    // V13.4 换皮展示/技能切刀（toss）：同样从 p=0 起低抛脱手旋入，宽刀面正对镜头空中续转 ≥3.7 整圈（共 4 整圈）→ pl 处落掌咬合
    const pe = Math.min(pl, 0.15 / dur);
    const tossEntryInv = 1 - snapCurve(p / pe);
    const tossArc = tossParabola(p, legacy ? pe * 0.35 : 0, pl);
    const palmCatch = catchImpact(p, pl);
    const latchSnap = dampedCatch(p, pl);

    if (skin === 'butterfly') {
      // Aerial Balisong Broadside Flip-Toss & Mid-Air Catch-Lock (4 full in-plane Rx spins)
      tossAlpha = Math.max(tossAlpha, tossArc);
      catchAlpha = Math.max(catchAlpha, palmCatch);
      tx += 0.055 * tossEntryInv - 0.095 * faceOn + 0.016 * latchSnap;
      ty += -0.135 * tossEntryInv + 0.165 * faceOn + 0.02 * tossArc - 0.042 * palmCatch;
      tz += -0.02 * faceOn + 0.012 * palmCatch;
      const sX = -spinAng;
      rotX += sX - 0.2 * palmCatch;
      spinRotX += sX;
      rotY += -0.25 * tossEntryInv + 1.02 * faceOn + 0.18 * latchSnap;
      rotZ += -0.14 * faceOn + 0.16 * latchSnap;
      flashAmt = Math.max(flashAmt, 0.18 * palmCatch);
      sheenRimBoost = Math.max(sheenRimBoost, 0.26 * faceOn + 0.36 * palmCatch);
    } else if (skin === 'karambit') {
      // Broadside Ring-Flick Mini-Toss -> Continuous Face-On MEC Spin until pl catch
      const ringArc = legacy ? tossParabola(p, pe * 0.35, pl * 0.65) : tossArc;
      tossAlpha = Math.max(tossAlpha, ringArc);
      catchAlpha = Math.max(catchAlpha, palmCatch);
      tx += -0.09 * tossEntryInv - 0.1 * faceOn;
      ty += -0.13 * tossEntryInv + 0.155 * faceOn + 0.018 * ringArc - 0.036 * palmCatch;
      tz += 0.038 * faceOn;
      const sX = spinAng;
      rotX += sX - 0.16 * palmCatch;
      spinRotX += sX;
      rotY += -0.22 * tossEntryInv + 1.04 * faceOn;
      rotZ += 0.24 * tossEntryInv - 0.14 * faceOn;
      flashAmt = Math.max(flashAmt, 0.16 * palmCatch);
      sheenRimBoost = Math.max(sheenRimBoost, 0.26 * faceOn + 0.32 * palmCatch);
    } else if (skin === 'katana') {
      // Iaido Scabbard Unsheathe -> Broadside Continuous Spinning Aerial Blade Flip -> Weighted Hilt Catch
      tossAlpha = Math.max(tossAlpha, tossArc);
      catchAlpha = Math.max(catchAlpha, palmCatch);
      tx += -0.19 * tossEntryInv - 0.085 * faceOn;
      ty += -0.11 * tossEntryInv + 0.17 * faceOn + 0.016 * tossArc - 0.042 * palmCatch;
      tz += 0.02 * tossEntryInv - 0.08 * faceOn;
      const sX = -spinAng;
      rotX += sX + 0.18 * tossEntryInv - 0.22 * palmCatch;
      spinRotX += sX;
      rotY += -0.58 * tossEntryInv + 1.0 * faceOn;
      rotZ += 0.68 * tossEntryInv - 0.14 * faceOn;
      flashAmt = Math.max(flashAmt, 0.18 * palmCatch);
      sheenRimBoost = Math.max(sheenRimBoost, 0.28 * faceOn + 0.36 * palmCatch);
    } else if (skin === 'phase') {
      // Zero-G Telekinetic High Toss -> Broadside Face-On Multi-Turn Hover-Spin -> Magnetic Snap Catch
      tossAlpha = Math.max(tossAlpha, tossArc);
      catchAlpha = Math.max(catchAlpha, palmCatch);
      tx += -0.045 * tossEntryInv - 0.095 * faceOn;
      ty += -0.13 * tossEntryInv + 0.175 * faceOn + 0.02 * tossArc - 0.04 * palmCatch;
      tz += -0.045 * faceOn;
      const sX = -spinAng;
      rotX += sX - 0.18 * palmCatch;
      spinRotX += sX;
      rotY += 1.02 * faceOn + Math.sin(sp * Math.PI * 2) * 0.06 * faceOn;
      rotZ += -0.14 * faceOn;
      flashAmt = Math.max(flashAmt, 0.22 * palmCatch);
      sheenRimBoost = Math.max(sheenRimBoost, 0.32 * faceOn + 0.42 * palmCatch);
    } else if (skin === 'kunai') {
      // High Shinobi Airborne Broadside Multi-Turn Toss-Flip & Palm Catch
      tossAlpha = Math.max(tossAlpha, tossArc);
      catchAlpha = Math.max(catchAlpha, palmCatch);
      tx += -0.075 * tossEntryInv - 0.1 * faceOn;
      ty += -0.14 * tossEntryInv + 0.17 * faceOn + 0.02 * tossArc - 0.046 * palmCatch;
      tz += -0.01 * faceOn + 0.014 * palmCatch;
      const sX = -spinAng;
      rotX += sX - 0.24 * palmCatch;
      spinRotX += sX;
      rotY += -0.15 * tossEntryInv + 1.03 * faceOn;
      rotZ += -0.14 * faceOn;
      flashAmt = Math.max(flashAmt, 0.18 * palmCatch);
      sheenRimBoost = Math.max(sheenRimBoost, 0.28 * faceOn + 0.38 * palmCatch);
    } else {
      // Scythe: Broadside Multi-Turn Crimson Crescent Wheel Toss & Heavy Spiked-Haft Catch
      tossAlpha = Math.max(tossAlpha, tossArc);
      catchAlpha = Math.max(catchAlpha, palmCatch);
      tx += 0.11 * tossEntryInv - 0.095 * faceOn;
      ty += -0.14 * tossEntryInv + 0.165 * faceOn + 0.018 * tossArc - 0.046 * palmCatch;
      tz += 0.02 * faceOn;
      const sX = -spinAng;
      rotX += sX - 0.22 * palmCatch;
      spinRotX += sX;
      rotY += 0.3 * tossEntryInv + 1.04 * faceOn;
      rotZ += -0.45 * tossEntryInv - 0.14 * faceOn - 0.16 * palmCatch;
      flashAmt = Math.max(flashAmt, 0.18 * palmCatch);
      sheenRimBoost = Math.max(sheenRimBoost, 0.3 * faceOn + 0.4 * palmCatch);
    }
  }

  if (!legacy) {
    let fx: number;
    let fy: number;
    let fz: number;
    if (opts.frame) {
      fx = opts.frame[0];
      fy = opts.frame[1];
      fz = opts.frame[2];
    } else {
      const fr = KNIFE_SPIN_FRAME[skin][style];
      const a = clamp01(
        ((opts.aspect ?? KNIFE_FRAME_ASPECT_WIDE) - KNIFE_FRAME_ASPECT_NARROW) /
          (KNIFE_FRAME_ASPECT_WIDE - KNIFE_FRAME_ASPECT_NARROW)
      );
      fx = fr.narrow[0] + (fr.wide[0] - fr.narrow[0]) * a;
      fy = fr.narrow[1] + (fr.wide[1] - fr.narrow[1]) * a;
      fz = fr.narrow[2] + (fr.wide[2] - fr.narrow[2]) * a;
    }
    tx += fx * faceOn;
    ty += fy * faceOn;
    tz += fz * faceOn;
    out.pivotW = faceOn * smoothstep(0.08, 0.3, tossAlpha);
  }

  out.tx = tx;
  out.ty = ty;
  out.tz = tz;
  out.rotX = rotX;
  out.rotY = rotY;
  out.rotZ = rotZ;
  out.spinRotX = spinRotX;
  out.flashAmt = flashAmt;
  out.sheenRimBoost = sheenRimBoost;
  out.tossAlpha = tossAlpha;
  out.catchAlpha = catchAlpha;
  return out;
}

/** R = Ry·Rx·Rz 作用于 (0, qy, qz)，结果写入 out[0..2]。 */
function rotYXZ0(ry: number, rx: number, rz: number, qy: number, qz: number, out: Float64Array): void {
  // Rz on (0, qy, qz)
  const cz = Math.cos(rz);
  const sz = Math.sin(rz);
  const x1 = -sz * qy;
  const y1 = cz * qy;
  // Rx
  const cx = Math.cos(rx);
  const sx = Math.sin(rx);
  const y2 = cx * y1 - sx * qz;
  const z2 = sx * y1 + cx * qz;
  // Ry
  const cy = Math.cos(ry);
  const sy = Math.sin(ry);
  out[0] = cy * x1 + sy * z2;
  out[1] = y2;
  out[2] = -sy * x1 + cy * z2;
}

const pivotScratchA = new Float64Array(3);
const pivotScratchB = new Float64Array(3);

/**
 * 条件 MEC 支点补偿 t' = t + s·(R_ref − R)·(w·q)，R_ref 去掉自转分量 spinRotX。
 * w = 0 或 spinRotX ≡ 0 (mod 2π) 时补偿精确为 0。结果写入 out[0..2]（仅平移增量）。
 */
export function spinPivotOffset(
  skin: KnifeSkinId,
  w: number,
  rotY: number,
  rotX: number,
  rotZ: number,
  spinRotX: number,
  scale: number,
  out: Float64Array
): Float64Array {
  if (w <= 0) {
    out[0] = 0;
    out[1] = 0;
    out[2] = 0;
    return out;
  }
  const pv = KNIFE_SPIN_PIVOT[skin];
  const qy = pv.y * w;
  const qz = pv.z * w;
  rotYXZ0(rotY, rotX - spinRotX, rotZ, qy, qz, pivotScratchA);
  rotYXZ0(rotY, rotX, rotZ, qy, qz, pivotScratchB);
  out[0] = scale * (pivotScratchA[0] - pivotScratchB[0]);
  out[1] = scale * (pivotScratchA[1] - pivotScratchB[1]);
  out[2] = scale * (pivotScratchA[2] - pivotScratchB[2]);
  return out;
}

// ---------------------------------------------------------------------------------------------
// Headless framing audit (#62). Tree-shaken from the production bundle (renderer never calls it).
// ---------------------------------------------------------------------------------------------

export const KNIFE_VM_FOV_DEG = 54;
export const KNIFE_VM_SCALE = 0.245;
export const KNIFE_IDLE_POSE = { tx: 0.245, ty: -0.205, tz: -0.455, rotX: -0.14, rotY: 0.28, rotZ: 0.14 } as const;
/** 旋转展示窗上限：faceOn = smoothstep(0,0.08,t)·(1−smoothstep(0.84,1,t)) 的平台段终点 */
export const KNIFE_SPIN_SHOWCASE_T_MAX = 0.84;

export interface KnifeFramingReport {
  /** NDC 包络 */
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  /** 遮挡准星（含 margin）的采样帧占比 0..1 */
  coverFrac: number;
  samples: number;
}

interface PackedKnife {
  verts: Float64Array;
  tris: Uint32Array;
}

const packedKnifeCache = new Map<KnifeSkinId, PackedKnife>();

function packKnife(skin: KnifeSkinId): PackedKnife {
  const hit = packedKnifeCache.get(skin);
  if (hit) return hit;
  const pos = buildKnifeMesh(skin).positions;
  const map = new Map<string, number>();
  const verts: number[] = [];
  const tris: number[] = [];
  for (let i = 0; i < pos.length; i += 3) {
    const key = `${pos[i].toFixed(5)},${pos[i + 1].toFixed(5)},${pos[i + 2].toFixed(5)}`;
    let idx = map.get(key);
    if (idx === undefined) {
      idx = verts.length / 3;
      map.set(key, idx);
      verts.push(pos[i], pos[i + 1], pos[i + 2]);
    }
    tris.push(idx);
  }
  const packed = { verts: Float64Array.from(verts), tris: Uint32Array.from(tris) };
  packedKnifeCache.set(skin, packed);
  return packed;
}

function segDist2(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  const ex = bx - ax;
  const ey = by - ay;
  const len2 = ex * ex + ey * ey;
  let u = len2 > 1e-12 ? ((px - ax) * ex + (py - ay) * ey) / len2 : 0;
  u = u < 0 ? 0 : u > 1 ? 1 : u;
  const dx = ax + ex * u - px;
  const dy = ay + ey * u - py;
  return dx * dx + dy * dy;
}

/**
 * 以静止站立（无呼吸/摇摆）的 idle 基准姿态，沿旋转展示窗 t = p/pl ∈ [pe/pl, 0.84]（faceOn 平台段，
 * 0.84 之后 faceOn 淡出、刀回到 idle 握持位，按设计本就从画面右下角伸出）采样，
 * 用真实顶点投影统计 NDC 包络与准星遮挡（准星距离在 y 单位下度量，x 乘以 aspect）。
 */
export function measureKnifeSpinFraming(
  skin: KnifeSkinId,
  style: KnifeDrawStyle,
  variant: number,
  aspect: number,
  opts: { samples?: number; margin?: number; legacy?: boolean; tMax?: number; frame?: readonly [number, number, number] } = {}
): KnifeFramingReport {
  const samples = opts.samples ?? 480;
  const margin = opts.margin ?? 0;
  const legacy = Boolean(opts.legacy);
  const evalOpts: KnifeDrawEvalOpts = { aspect, legacy, frame: opts.frame };
  const tMax = opts.tMax ?? KNIFE_SPIN_SHOWCASE_T_MAX;
  const cfg = KNIFE_SNAP_DRAW[skin];
  const dur = Math.max(1e-3, cfg.duration);
  const pl = Math.min(0.9, cfg.lockSec / dur);
  const pe = Math.min(pl, (style === 'snap' ? 0.13 : 0.15) / dur);
  const pEnd = Math.max(pe, pl * tMax);
  const th = Math.tan((KNIFE_VM_FOV_DEG * Math.PI) / 360);
  const knife = packKnife(skin);
  const nv = knife.verts.length / 3;
  const ndc = new Float64Array(nv * 2);
  const d = createKnifeDrawDelta();
  const off = new Float64Array(3);
  const s = KNIFE_VM_SCALE;
  const m2 = margin * margin;
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  let covered = 0;

  for (let k = 0; k <= samples; k++) {
    const p = pe + ((pEnd - pe) * k) / samples;
    evalKnifeDrawDelta(skin, style, variant, p, d, evalOpts);
    const ry = KNIFE_IDLE_POSE.rotY + d.rotY;
    const rx = KNIFE_IDLE_POSE.rotX + d.rotX;
    const rz = KNIFE_IDLE_POSE.rotZ + d.rotZ;
    let tx = KNIFE_IDLE_POSE.tx + d.tx;
    let ty = KNIFE_IDLE_POSE.ty + d.ty;
    let tz = Math.min(KNIFE_IDLE_POSE.tz + d.tz, -0.34);
    spinPivotOffset(skin, d.pivotW, ry, rx, rz, d.spinRotX, s, off);
    tx += off[0];
    ty += off[1];
    tz += off[2];
    const cy = Math.cos(ry);
    const sy = Math.sin(ry);
    const cx = Math.cos(rx);
    const sx = Math.sin(rx);
    const cz = Math.cos(rz);
    const sz = Math.sin(rz);
    for (let i = 0; i < nv; i++) {
      const vx = knife.verts[i * 3];
      const vy = knife.verts[i * 3 + 1];
      const vz = knife.verts[i * 3 + 2];
      const x1 = cz * vx - sz * vy;
      const y1 = sz * vx + cz * vy;
      const y2 = cx * y1 - sx * vz;
      const z2 = sx * y1 + cx * vz;
      const wx = tx + s * (cy * x1 + sy * z2);
      const wy = ty + s * y2;
      const wz = tz + s * (-sy * x1 + cy * z2);
      const iz = 1 / Math.max(1e-4, -wz);
      const nx = (wx * iz) / (th * aspect);
      const ny = (wy * iz) / th;
      ndc[i * 2] = nx;
      ndc[i * 2 + 1] = ny;
      if (nx < minX) minX = nx;
      if (nx > maxX) maxX = nx;
      if (ny < minY) minY = ny;
      if (ny > maxY) maxY = ny;
    }
    // Crosshair coverage in y-units (x scaled by aspect)
    let hit = false;
    const tris = knife.tris;
    for (let j = 0; j < tris.length && !hit; j += 3) {
      const a = tris[j] * 2;
      const b = tris[j + 1] * 2;
      const c = tris[j + 2] * 2;
      const ax = ndc[a] * aspect;
      const ay = ndc[a + 1];
      const bx = ndc[b] * aspect;
      const by = ndc[b + 1];
      const qx = ndc[c] * aspect;
      const qy = ndc[c + 1];
      if (Math.min(ax, bx, qx) > margin || Math.max(ax, bx, qx) < -margin) continue;
      if (Math.min(ay, by, qy) > margin || Math.max(ay, by, qy) < -margin) continue;
      const d1 = -bx * (ay - by) + (ax - bx) * by;
      const d2 = -qx * (by - qy) + (bx - qx) * qy;
      const d3 = -ax * (qy - ay) + (qx - ax) * ay;
      const neg = d1 < 0 || d2 < 0 || d3 < 0;
      const pos = d1 > 0 || d2 > 0 || d3 > 0;
      if (!(neg && pos)) {
        hit = true;
        break;
      }
      if (margin > 0) {
        if (
          segDist2(0, 0, ax, ay, bx, by) <= m2 ||
          segDist2(0, 0, bx, by, qx, qy) <= m2 ||
          segDist2(0, 0, qx, qy, ax, ay) <= m2
        ) {
          hit = true;
        }
      }
    }
    if (hit) covered++;
  }
  return { minX, maxX, minY, maxY, coverFrac: covered / (samples + 1), samples: samples + 1 };
}
