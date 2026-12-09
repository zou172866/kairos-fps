import { KNIFE_SKIN_MAP } from '../engine/knifeGeometry';
import { clamp, lerp, projectToScreen, type Mat4 } from '../engine/math3d';
import { isScopedOpticWeapon } from '../engine/weaponGeometry';
import { getArenaBounds, getArenaConfig } from './arenaLayout';
import {
  DISCARD_SKILL_META,
  ELEMENT_TABLE,
  ELITE_AFFIX_META,
  isTrainArenaId,
  SHRINE_META,
  STYLE_RANK_META,
} from './lootGenerator';
import { hasLineOfSight } from './physics3d';
import type { EnemyKind, GraphicsPresetId, RenderFrameState, ResolutionScaleOption } from './types';

const FONT_FAMILY = "'Source Han Sans CN', sans-serif";

function enemyMarkerColor(kind: EnemyKind): string {
  if (kind === 'goblin') return '#FFD700';
  if (kind === 'reaper') return '#FF2D6F';
  if (kind === 'tesseract') return '#9B6BFF';
  if (kind === 'archon') return '#FF3B30';
  if (kind === 'boss') return '#FFB900';
  if (kind === 'stalker') return '#FF2E63';
  if (kind === 'weaver') return '#C86BFF';
  if (kind === 'drone') return '#C46BE6';
  if (kind === 'loader') return '#F4D03F';
  return '#FF4D4D';
}

function hexToRgba(hex: string, alpha: number): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return `rgba(0, 210, 255, ${alpha})`;
  const n = parseInt(m[1], 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function drawComicSlashArc(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  span: number,
  angle: number,
  progress: number,
  alpha: number,
  ink: string
): void {
  const p = clamp(progress, 0, 1);
  const halfW = span * lerp(0.55, 1.06, Math.sin(p * Math.PI * 0.5));
  const curveDepth = span * 0.22;
  const thickness = lerp(24, 6, p) * alpha;

  ctx.save();
  ctx.globalAlpha = clamp(alpha, 0, 1);
  ctx.translate(cx, cy);
  ctx.rotate(angle);

  // Sweeping tapered crescent blade arc path
  ctx.beginPath();
  ctx.moveTo(-halfW, curveDepth * 0.35);
  ctx.quadraticCurveTo(0, -curveDepth - thickness * 0.65, halfW, curveDepth * 0.28);
  ctx.quadraticCurveTo(0, -curveDepth + thickness * 0.72, -halfW, curveDepth * 0.35);
  ctx.closePath();

  const grad = ctx.createLinearGradient(-halfW, 0, halfW, 0);
  grad.addColorStop(0, 'rgba(255, 46, 136, 0.25)');
  grad.addColorStop(0.28, '#FF2E88');
  grad.addColorStop(0.58, '#00E5FF');
  grad.addColorStop(0.84, '#FFFFFF');
  grad.addColorStop(1, 'rgba(0, 229, 255, 0.25)');

  ctx.strokeStyle = ink;
  ctx.lineWidth = 4.2;
  ctx.lineJoin = 'round';
  ctx.stroke();

  ctx.fillStyle = grad;
  ctx.fill();

  // Razor white-cyan inner speed highlight
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(-halfW * 0.82, curveDepth * 0.22);
  ctx.quadraticCurveTo(0, -curveDepth - thickness * 0.15, halfW * 0.86, curveDepth * 0.18);
  ctx.stroke();

  ctx.restore();
}

function wrapAngle(a: number): number {
  let r = a;
  while (r > Math.PI) r -= Math.PI * 2;
  while (r < -Math.PI) r += Math.PI * 2;
  return r;
}

/**
 * V12.0 Reticle Proximity Auto-Fade: fades projected world markers smoothly down to
 * `minAlpha` (default 0.16) as they pass through the center aiming reticle (NDC 0.035..0.125).
 */
export function reticleFade(sx: number, sy: number, cx: number, cy: number, minAlpha = 0.16): number {
  const ndcDist = Math.hypot((sx - cx) / Math.max(1, cx), (sy - cy) / Math.max(1, cy));
  const t = clamp((ndcDist - 0.035) / (0.125 - 0.035), 0, 1);
  const s = t * t * (3 - 2 * t);
  return lerp(minAlpha, 1, s);
}

interface LosCacheEntry {
  visible: boolean;
  t: number;
}

interface CachedOverlaySurface {
  ctx: CanvasRenderingContext2D | null;
  cssW: number;
  cssH: number;
  isClear: boolean;
  losCache: Map<number, LosCacheEntry>;
  losArenaId: string;
}

const overlaySurfaceCache = new WeakMap<HTMLCanvasElement, CachedOverlaySurface>();

function getCachedOverlaySurface(canvas: HTMLCanvasElement): CachedOverlaySurface {
  const existing = overlaySurfaceCache.get(canvas);
  if (existing) return existing;

  const entry: CachedOverlaySurface = {
    ctx: canvas.getContext('2d'),
    cssW: Math.max(1, canvas.clientWidth || window.innerWidth || 1280),
    cssH: Math.max(1, canvas.clientHeight || window.innerHeight || 720),
    isClear: false,
    losCache: new Map<number, LosCacheEntry>(),
    losArenaId: '',
  };
  if (typeof ResizeObserver !== 'undefined') {
    const obs = new ResizeObserver((entries) => {
      for (const item of entries) {
        const cr = item.contentRect;
        if (cr.width > 0 && cr.height > 0) {
          entry.cssW = Math.max(1, Math.round(cr.width));
          entry.cssH = Math.max(1, Math.round(cr.height));
        }
      }
    });
    obs.observe(canvas);
  }
  overlaySurfaceCache.set(canvas, entry);
  return entry;
}

/**
 * Synchronized 2D Comic-Ink HUD Overlay rendered inside the SAME requestAnimationFrame
 * immediately after WebGL2 using the exact viewProj matrix (zero 1-frame lag & zero forced reflow).
 */
export function renderOverlay2D(
  canvas: HTMLCanvasElement,
  state: RenderFrameState,
  viewProj: Mat4,
  graphicsPreset: GraphicsPresetId = 'balanced',
  resolutionScale: ResolutionScaleOption = 0.75
): void {
  const surface = getCachedOverlaySurface(canvas);
  const ctx = surface.ctx;
  if (!ctx) return;

  const maxDpr = resolutionScale >= 1.0 ? 1.5 : resolutionScale >= 0.85 ? 1.25 : 1.0;
  const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
  const cssW = surface.cssW;
  const cssH = surface.cssH;
  const targetW = Math.max(1, Math.round(cssW * dpr));
  const targetH = Math.max(1, Math.round(cssH * dpr));
  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW;
    canvas.height = targetH;
    surface.isClear = true;
  }

  if (state.phase === 'title' || state.phase === 'inventory' || state.phase === 'victory') {
    if (state.phase === 'title' || state.enemies.length === 0) {
      surface.losCache.clear();
    }
    if (!surface.isClear) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cssW, cssH);
      surface.isClear = true;
    }
    return;
  }

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (!surface.isClear) {
    ctx.clearRect(0, 0, cssW, cssH);
  }
  surface.isClear = false;

  if (surface.losArenaId !== state.arenaId || state.enemies.length === 0) {
    surface.losCache.clear();
    surface.losArenaId = state.arenaId;
  }

  const allowAmbientFx = graphicsPreset === 'ultra' || graphicsPreset === 'balanced';
  let currentFont = '';
  const setFont = (f: string): void => {
    if (currentFont !== f) {
      ctx.font = f;
      currentFont = f;
    }
  };
  const resetFontCache = (): void => {
    currentFont = '';
  };

  const getEnemyLos = (enemyId: number, targetPos: [number, number, number]): boolean => {
    const cached = surface.losCache.get(enemyId);
    if (cached && state.elapsed >= cached.t && state.elapsed - cached.t < 0.035) {
      return cached.visible;
    }
    const visible = hasLineOfSight(state.eyePos, targetPos);
    if (cached) {
      cached.visible = visible;
      cached.t = state.elapsed;
    } else {
      surface.losCache.set(enemyId, { visible, t: state.elapsed });
    }
    return visible;
  };

  const isLight = state.theme === 'light';
  const ink = isLight ? '#12161E' : '#050608';
  const cx = cssW * 0.5;
  const cy = cssH * 0.5;

  // 1. Tactical Slide / Jet Dash Radial Comic Speed Lines (V11.3.1 calm outer-edge flow; skipped on esports/potato)
  if (allowAmbientFx && state.slideSpeedLines > 0.02) {
    const alpha = clamp(state.slideSpeedLines, 0, 1) * 0.2;
    ctx.save();
    ctx.strokeStyle = isLight ? `rgba(18, 22, 30, ${alpha})` : `rgba(0, 210, 255, ${alpha})`;
    const rayCount = 18;
    const maxR = Math.hypot(cx, cy);
    for (let i = 0; i < rayCount; i++) {
      const a = (i / rayCount) * Math.PI * 2 + Math.sin(state.elapsed * 2.5 + i * 0.7) * 0.012;
      const innerR = maxR * (0.84 + ((i * 37) % 7) * 0.01);
      ctx.lineWidth = i % 3 === 0 ? 2.0 : 1.1;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * innerR, cy + Math.sin(a) * innerR);
      ctx.lineTo(cx + Math.cos(a) * maxR * 1.06, cy + Math.sin(a) * maxR * 1.06);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 1a. V12.2.3 Jiahao Weilong Jet Pressurized Air-Blast Vapor (burst) & Subtle Hover Rim (stall)
  if (allowAmbientFx && state.jiahaoJetBoostAlpha > 0.02) {
    const jb = clamp(state.jiahaoJetBoostAlpha, 0, 1);
    const minDim = Math.min(cssW, cssH);
    const maxR = Math.hypot(cx, cy);
    ctx.save();
    // Perimeter pressurized steam/air-shock mist (center 44% strictly clear for crosshair readability!)
    const vaporGrad = ctx.createRadialGradient(cx, cy, minDim * 0.44, cx, cy, maxR * 0.98);
    if (isLight) {
      vaporGrad.addColorStop(0, 'rgba(190, 206, 214, 0)');
      vaporGrad.addColorStop(0.55, `rgba(176, 196, 206, ${0.12 * jb})`);
      vaporGrad.addColorStop(0.86, `rgba(148, 178, 186, ${0.24 * jb})`);
      vaporGrad.addColorStop(1, `rgba(42, 168, 126, ${0.26 * jb})`);
    } else {
      vaporGrad.addColorStop(0, 'rgba(226, 236, 242, 0)');
      vaporGrad.addColorStop(0.52, `rgba(218, 232, 238, ${0.12 * jb})`);
      vaporGrad.addColorStop(0.85, `rgba(228, 240, 244, ${0.25 * jb})`);
      vaporGrad.addColorStop(1, `rgba(182, 244, 222, ${0.3 * jb})`);
    }
    ctx.fillStyle = vaporGrad;
    ctx.fillRect(0, 0, cssW, cssH);

    // Outer pressurized blast streaks (vanish instantaneously upon entering air-stall!)
    const blastRays = 14;
    ctx.strokeStyle = isLight
      ? `rgba(26, 46, 54, ${0.2 * jb})`
      : `rgba(232, 248, 244, ${0.32 * jb})`;
    for (let i = 0; i < blastRays; i++) {
      const a = (i / blastRays) * Math.PI * 2 + 0.19 + Math.sin(state.elapsed * 4.0 + i) * 0.015;
      const innerR = maxR * (0.74 + ((i * 29) % 5) * 0.02);
      ctx.lineWidth = i % 2 === 0 ? 2.4 : 1.3;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * innerR, cy + Math.sin(a) * innerR);
      ctx.lineTo(cx + Math.cos(a) * maxR * 1.05, cy + Math.sin(a) * maxR * 1.05);
      ctx.stroke();
    }
    ctx.restore();
  } else if (allowAmbientFx && state.jiahaoJetStallAlpha > 0.02) {
    const js = clamp(state.jiahaoJetStallAlpha, 0, 1);
    const minDim = Math.min(cssW, cssH);
    const maxR = Math.hypot(cx, cy);
    // V12.2.5 Fluid air-brake peripheral cushion fade (no jarring shock ring; center >=84% crystal clear)
    const stallEdge = Math.sin(js * Math.PI) * 0.075;
    if (stallEdge > 0.004) {
      ctx.save();
      const hoverGrad = ctx.createRadialGradient(cx, cy, minDim * 0.64, cx, cy, maxR);
      hoverGrad.addColorStop(0, 'rgba(34, 229, 138, 0)');
      hoverGrad.addColorStop(1, `rgba(34, 229, 138, ${stallEdge})`);
      ctx.fillStyle = hoverGrad;
      ctx.fillRect(0, 0, cssW, cssH);
      ctx.restore();
    }
  } else if (allowAmbientFx && (state.jiahaoKineticBoostAlpha ?? 0) > 0.02) {
    const kb = clamp(state.jiahaoKineticBoostAlpha, 0, 1);
    const minDim = Math.min(cssW, cssH);
    const maxR = Math.hypot(cx, cy);
    const rimAlpha = Math.min(1, kb * 2.5) * (isLight ? 0.065 : 0.085);
    if (rimAlpha > 0.004) {
      ctx.save();
      const kinGrad = ctx.createRadialGradient(cx, cy, minDim * 0.68, cx, cy, maxR);
      kinGrad.addColorStop(0, 'rgba(34, 229, 138, 0)');
      kinGrad.addColorStop(1, `rgba(34, 229, 138, ${rimAlpha})`);
      ctx.fillStyle = kinGrad;
      ctx.fillRect(0, 0, cssW, cssH);
      ctx.restore();
    }
  }

  // 1b. RIFT Blade Storm High-Speed Magenta-Cyan Radial Rift Lines (skipped on esports/potato)
  if (allowAmbientFx && state.riftStormAlpha > 0.02) {
    const rA = clamp(state.riftStormAlpha, 0, 1);
    ctx.save();
    const riftVig = ctx.createRadialGradient(
      cx,
      cy,
      Math.min(cssW, cssH) * 0.46,
      cx,
      cy,
      Math.max(cssW, cssH) * 0.78
    );
    riftVig.addColorStop(0, 'rgba(255, 46, 136, 0)');
    riftVig.addColorStop(0.78, `rgba(255, 46, 136, ${0.08 * rA})`);
    riftVig.addColorStop(1, `rgba(0, 229, 255, ${0.16 * rA})`);
    ctx.fillStyle = riftVig;
    ctx.fillRect(0, 0, cssW, cssH);

    const rayCount = 24;
    const maxR = Math.hypot(cx, cy);
    for (let i = 0; i < rayCount; i++) {
      const a = (i / rayCount) * Math.PI * 2 + Math.sin(state.elapsed * 2.5 + i * 1.1) * 0.014;
      const innerR = maxR * (0.82 + ((i * 29) % 9) * 0.01);
      const isCyan = i % 2 === 0;
      ctx.strokeStyle = isCyan
        ? `rgba(0, 229, 255, ${0.22 * rA})`
        : `rgba(255, 46, 136, ${0.24 * rA})`;
      ctx.lineWidth = i % 4 === 0 ? 2.2 : 1.2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * innerR, cy + Math.sin(a) * innerR);
      ctx.lineTo(cx + Math.cos(a) * maxR * 1.06, cy + Math.sin(a) * maxR * 1.06);
      ctx.stroke();
    }
    ctx.restore();
  }

  if (state.slashArcFlash > 0.02) {
    const sf = clamp(state.slashArcFlash, 0, 1);
    const sweepProg = 1 - sf;
    const span = Math.min(cssW, cssH) * 0.56;
    if (state.slashArcHeavy) {
      drawComicSlashArc(ctx, cx, cy, span * 1.12, -0.44, sweepProg, sf * 0.96, ink);
      drawComicSlashArc(ctx, cx, cy, span * 1.08, 0.44, clamp(sweepProg * 1.08, 0, 1), sf * 0.94, ink);
    } else {
      drawComicSlashArc(ctx, cx, cy, span, -0.34, sweepProg, sf * 0.92, ink);
    }
  }

  // 1c. VEX Phase Hunt Electric Cyan-Violet Temporal Distortion Vignette (border-only on esports/potato)
  if (state.timeWarpAlpha > 0.02) {
    const tw = clamp(state.timeWarpAlpha, 0, 1);
    ctx.save();
    if (allowAmbientFx) {
      const twGrad = ctx.createRadialGradient(
        cx,
        cy,
        Math.min(cssW, cssH) * 0.30,
        cx,
        cy,
        Math.max(cssW, cssH) * 0.68
      );
      twGrad.addColorStop(0, 'rgba(0, 210, 255, 0)');
      twGrad.addColorStop(0.68, `rgba(0, 210, 255, ${0.14 * tw})`);
      twGrad.addColorStop(1, `rgba(116, 48, 232, ${0.38 * tw})`);
      ctx.fillStyle = twGrad;
      ctx.fillRect(0, 0, cssW, cssH);
    }

    // Subtle pulsing temporal border frame
    ctx.strokeStyle = `rgba(0, 229, 255, ${(0.38 + 0.14 * Math.sin(state.elapsed * 9)) * tw})`;
    ctx.lineWidth = 3;
    ctx.strokeRect(6, 6, cssW - 12, cssH - 12);
    ctx.restore();
  }

  // 1d. Orbital Citadel Low-Gravity Pulse Violet-Cyan Edge Shimmer (skipped on esports/potato)
  if (allowAmbientFx && state.lowGravPulseAlpha > 0.02) {
    const lg = clamp(state.lowGravPulseAlpha, 0, 1);
    const pulse = 0.72 + 0.28 * Math.sin(state.elapsed * 7.5);
    ctx.save();
    const lgGrad = ctx.createRadialGradient(
      cx,
      cy,
      Math.min(cssW, cssH) * 0.4,
      cx,
      cy,
      Math.max(cssW, cssH) * 0.72
    );
    lgGrad.addColorStop(0, 'rgba(138, 72, 255, 0)');
    lgGrad.addColorStop(0.76, `rgba(138, 72, 255, ${0.1 * lg * pulse})`);
    lgGrad.addColorStop(1, `rgba(0, 224, 255, ${0.24 * lg * pulse})`);
    ctx.fillStyle = lgGrad;
    ctx.fillRect(0, 0, cssW, cssH);

    // Subtle rising zero-G shimmer drift streaks along left & right edges
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 8; i++) {
      const sideX = i % 2 === 0 ? 14 + (i * 7) % 24 : cssW - 14 - ((i * 7) % 24);
      const frac = (state.elapsed * 0.45 + i * 0.13) % 1.0;
      const sy = cssH * (1 - frac);
      const len = 18 + (i % 3) * 8;
      ctx.strokeStyle =
        i % 2 === 0
          ? `rgba(0, 224, 255, ${0.42 * lg * Math.sin(frac * Math.PI)})`
          : `rgba(196, 128, 255, ${0.42 * lg * Math.sin(frac * Math.PI)})`;
      ctx.beginPath();
      ctx.moveTo(sideX, sy);
      ctx.lineTo(sideX, sy - len);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 2. Hit Flash / Shield Break / Elemental Reaction Screen Edge Vignettes (crisp edge-only on esports/potato)
  if (state.hitFlash > 0.01) {
    const hfA = clamp(state.hitFlash * 1.1, 0, 0.48);
    if (allowAmbientFx) {
      const grad = ctx.createRadialGradient(
        cx,
        cy,
        Math.min(cssW, cssH) * 0.34,
        cx,
        cy,
        Math.max(cssW, cssH) * 0.66
      );
      grad.addColorStop(0, 'rgba(255, 77, 77, 0)');
      grad.addColorStop(1, `rgba(255, 77, 77, ${hfA})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, cssW, cssH);
    } else {
      ctx.save();
      ctx.strokeStyle = `rgba(255, 77, 77, ${clamp(hfA * 1.65, 0, 0.78)})`;
      ctx.lineWidth = 8;
      ctx.strokeRect(4, 4, cssW - 8, cssH - 8);
      ctx.restore();
    }
  }
  if (state.shieldBreakFlash > 0.01) {
    ctx.save();
    ctx.strokeStyle = `rgba(0, 210, 255, ${clamp(state.shieldBreakFlash * 1.4, 0, 0.72)})`;
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, cssW - 8, cssH - 8);
    ctx.restore();
  }
  if (state.reactionFlashTimer > 0.005) {
    const rfAlpha = clamp(state.reactionFlashTimer * 2.2, 0, 0.42);
    const rfHex = state.reactionFlashColor || '#00D2FF';
    ctx.save();
    if (allowAmbientFx) {
      const rGrad = ctx.createRadialGradient(
        cx,
        cy,
        Math.min(cssW, cssH) * 0.38,
        cx,
        cy,
        Math.max(cssW, cssH) * 0.70
      );
      rGrad.addColorStop(0, hexToRgba(rfHex, 0));
      rGrad.addColorStop(1, hexToRgba(rfHex, rfAlpha));
      ctx.fillStyle = rGrad;
      ctx.fillRect(0, 0, cssW, cssH);
    }
    ctx.strokeStyle = hexToRgba(rfHex, clamp(rfAlpha * 1.75, 0, 0.72));
    ctx.lineWidth = 4;
    ctx.strokeRect(3, 3, cssW - 6, cssH - 6);
    ctx.restore();
  }
  // V8 Clean Outer Screen-Edge Kill Confirmation Pulse (central 75%+ remains completely clear)
  if (state.killFlashTimer > 0.005) {
    const kfT = clamp(state.killFlashTimer / 0.22, 0, 1);
    ctx.save();
    if (allowAmbientFx) {
      const kGrad = ctx.createRadialGradient(
        cx,
        cy,
        Math.min(cssW, cssH) * 0.45,
        cx,
        cy,
        Math.max(cssW, cssH) * 0.72
      );
      kGrad.addColorStop(0, 'rgba(255, 46, 59, 0)');
      kGrad.addColorStop(0.75, `rgba(255, 185, 0, ${0.09 * kfT})`);
      kGrad.addColorStop(1, `rgba(255, 46, 59, ${0.3 * kfT})`);
      ctx.fillStyle = kGrad;
      ctx.fillRect(0, 0, cssW, cssH);
    }
    ctx.strokeStyle = `rgba(255, 77, 77, ${0.42 * kfT})`;
    ctx.lineWidth = 3;
    ctx.strokeRect(2, 2, cssW - 4, cssH - 4);
    ctx.restore();
  }
  // V9 Clean Golden Comic Edge Flash on 3rd-Slot Knife PARRY!!
  if (state.parryFlashTimer > 0.005) {
    const pfT = clamp(state.parryFlashTimer / 0.28, 0, 1);
    ctx.save();
    if (allowAmbientFx) {
      const pGrad = ctx.createRadialGradient(
        cx,
        cy,
        Math.min(cssW, cssH) * 0.4,
        cx,
        cy,
        Math.max(cssW, cssH) * 0.72
      );
      pGrad.addColorStop(0, 'rgba(255, 215, 0, 0)');
      pGrad.addColorStop(0.72, `rgba(255, 200, 32, ${0.14 * pfT})`);
      pGrad.addColorStop(1, `rgba(255, 240, 148, ${0.42 * pfT})`);
      ctx.fillStyle = pGrad;
      ctx.fillRect(0, 0, cssW, cssH);
    }

    // Bold golden comic border + razor white inner glint
    ctx.strokeStyle = `rgba(255, 205, 28, ${0.88 * pfT})`;
    ctx.lineWidth = 6 * pfT + 1.5;
    ctx.strokeRect(4, 4, cssW - 8, cssH - 8);
    ctx.strokeStyle = `rgba(255, 252, 230, ${0.75 * pfT})`;
    ctx.lineWidth = 1.6;
    ctx.strokeRect(8, 8, cssW - 16, cssH - 16);
    ctx.restore();
  }
  // V13.4 Jiahao Tactical Weapon Strobe crisp edge-only cool-white halo (zero center reticle clutter!)
  if (state.jiahaoStrobeActive && state.jiahaoStrobePulse > 0.02) {
    const sp = clamp(state.jiahaoStrobePulse, 0, 1);
    ctx.save();
    if (allowAmbientFx) {
      const stGrad = ctx.createRadialGradient(
        cx,
        cy,
        Math.min(cssW, cssH) * 0.44,
        cx,
        cy,
        Math.max(cssW, cssH) * 0.74
      );
      stGrad.addColorStop(0, 'rgba(180, 248, 255, 0)');
      stGrad.addColorStop(0.76, `rgba(125, 240, 255, ${0.08 * sp})`);
      stGrad.addColorStop(1, `rgba(232, 252, 255, ${0.22 * sp})`);
      ctx.fillStyle = stGrad;
      ctx.fillRect(0, 0, cssW, cssH);
    }
    ctx.strokeStyle = `rgba(180, 248, 255, ${0.46 * sp})`;
    ctx.lineWidth = 3 * sp + 1;
    ctx.strokeRect(3, 3, cssW - 6, cssH - 6);
    ctx.restore();
  }
  // V10 Global SUPERHOT Bullet Time Crystalline Crimson-Cyan Edge Frame (zero crosshair clutter!)
  if (state.bulletTimeMode && state.worldTimeScale < 0.45) {
    const btA = clamp((0.45 - state.worldTimeScale) / 0.39, 0, 1);
    const shimmer = 0.85 + 0.15 * Math.sin(state.elapsed * 5.2);
    ctx.save();
    if (allowAmbientFx) {
      const btGrad = ctx.createRadialGradient(
        cx,
        cy,
        Math.min(cssW, cssH) * 0.42,
        cx,
        cy,
        Math.max(cssW, cssH) * 0.72
      );
      btGrad.addColorStop(0, 'rgba(255, 36, 68, 0)');
      btGrad.addColorStop(0.72, `rgba(0, 218, 255, ${0.1 * btA * shimmer})`);
      btGrad.addColorStop(1, `rgba(255, 34, 72, ${0.32 * btA * shimmer})`);
      ctx.fillStyle = btGrad;
      ctx.fillRect(0, 0, cssW, cssH);
    }

    // Crisp crystalline crimson + electric cyan outer framing edge & angular corner facets
    const inset = 6;
    const corner = Math.min(48, Math.min(cssW, cssH) * 0.08);
    ctx.strokeStyle = `rgba(255, 42, 76, ${0.72 * btA})`;
    ctx.lineWidth = 2.6;
    ctx.strokeRect(inset, inset, cssW - inset * 2, cssH - inset * 2);

    ctx.strokeStyle = `rgba(0, 229, 255, ${0.78 * btA})`;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    // Top-left crystal facet
    ctx.moveTo(inset, inset + corner);
    ctx.lineTo(inset + corner, inset);
    // Top-right crystal facet
    ctx.moveTo(cssW - inset - corner, inset);
    ctx.lineTo(cssW - inset, inset + corner);
    // Bottom-right crystal facet
    ctx.moveTo(cssW - inset, cssH - inset - corner);
    ctx.lineTo(cssW - inset - corner, cssH - inset);
    // Bottom-left crystal facet
    ctx.moveTo(inset + corner, cssH - inset);
    ctx.lineTo(inset, cssH - inset - corner);
    ctx.stroke();
    ctx.restore();
  }

  // 3. 3D -> 2D Projected Enemy Health Bars + Minimalist Priority Scanner + Capped Off-Screen Arrows (max 2!)
  const liveEnemies = state.enemies.filter((e) => !e.dead);
  if (surface.losCache.size > liveEnemies.length + 16) {
    surface.losCache.clear();
  }
  const lateWaveScan = liveEnemies.length <= 3;
  const isOpenVoidMap = getArenaConfig(state.arenaId).hasGroundPlane === false;
  const offscreenEnemyCands: Array<{
    e: (typeof liveEnemies)[number];
    dist: number;
    priority: number;
  }> = [];

  for (const e of liveEnemies) {
    const dist = Math.hypot(e.x - state.eyePos[0], e.y - state.eyePos[1], e.z - state.eyePos[2]);
    const headTop: [number, number, number] = [e.x, e.y + e.headOffsetY + e.headRadius + 0.34, e.z];
    const proj = projectToScreen(viewProj, headTop, cssW, cssH);
    const inFront = proj.depth > 0.35;
    const onScreen =
      inFront && proj.x >= 44 && proj.x <= cssW - 44 && proj.y >= 64 && proj.y <= cssH - 96;

    if (onScreen) {
      const los = getEnemyLos(e.id, [e.x, e.y + e.headOffsetY, e.z]);
      const recentlyDamaged = e.hitFlash > 0.01 || e.shield < e.maxShield || e.armor < e.maxArmor || e.flesh < e.maxFlesh;
      if (los && e.kind !== 'boss' && e.kind !== 'archon' && !(e.kind === 'reaper' && !e.isPhantomClone) && (dist <= 36 || (dist <= 52 && recentlyDamaged))) {
        const barW = clamp(54 - dist * 0.65, 28, 54);
        const x0 = proj.x - barW * 0.5;
        let yCur = proj.y;

        const drawMiniBar = (val: number, maxVal: number, fill: string) => {
          if (maxVal <= 0) return;
          const pct = clamp(val / maxVal, 0, 1);
          ctx.fillStyle = ink;
          ctx.fillRect(x0 - 1.2, yCur - 1.2, barW + 2.4, 5.4);
          ctx.fillStyle = '#181E29';
          ctx.fillRect(x0, yCur, barW, 3);
          ctx.fillStyle = fill;
          ctx.fillRect(x0, yCur, barW * pct, 3);
          yCur += 4.6;
        };

        drawMiniBar(e.shield, e.maxShield, '#00D2FF');
        drawMiniBar(e.armor, e.maxArmor, '#F4D03F');
        drawMiniBar(e.flesh, e.maxFlesh, '#FF4D4D');

        let tagBottomY = proj.y - 3;
        if (e.eliteAffix && dist <= 34) {
          const em = ELITE_AFFIX_META[e.eliteAffix];
          setFont(`900 9.5px ${FONT_FAMILY}`);
          ctx.save();
          ctx.textAlign = 'center';
          ctx.textBaseline = 'bottom';
          ctx.lineWidth = 2.8;
          ctx.strokeStyle = ink;
          ctx.strokeText(em.shortTag, proj.x, tagBottomY);
          ctx.fillStyle = em.hex;
          ctx.fillText(em.shortTag, proj.x, tagBottomY);
          ctx.restore();
          tagBottomY -= 12;
        }

        if (e.kind === 'goblin') {
          const goblinEngaged = !isOpenVoidMap || dist <= 34 || e.shield < e.maxShield || e.flesh < e.maxFlesh;
          const escSec = e.escapeTimer !== undefined && goblinEngaged ? ` ${Math.ceil(e.escapeTimer)}s` : '';
          setFont(`900 10.5px ${FONT_FAMILY}`);
          ctx.save();
          ctx.textAlign = 'center';
          ctx.textBaseline = 'bottom';
          ctx.lineWidth = 2.8;
          ctx.strokeStyle = ink;
          const tag = `★ 宝藏${escSec}`;
          ctx.strokeText(tag, proj.x, tagBottomY);
          ctx.fillStyle = '#FFD700';
          ctx.fillText(tag, proj.x, tagBottomY);
          ctx.restore();
        }
      } else if (
        !los &&
        (lateWaveScan ||
          e.kind === 'boss' ||
          e.kind === 'archon' ||
          e.kind === 'reaper' ||
          (e.kind === 'goblin' && (!isOpenVoidMap || dist <= 34 || recentlyDamaged || e.shield < e.maxShield || e.flesh < e.maxFlesh)) ||
          (dist <= 26 && (Boolean(e.eliteAffix) || e.kind === 'stalker' || e.kind === 'weaver' || e.kind === 'drone')))
      ) {
        // Minimalist occluded diamond marker (no long distance/label spam at 70m!)
        const eliteMeta = e.eliteAffix ? ELITE_AFFIX_META[e.eliteAffix] : null;
        const col = eliteMeta ? eliteMeta.hex : enemyMarkerColor(e.kind);
        const r =
          e.kind === 'boss' || e.kind === 'archon' || e.kind === 'tesseract' || e.kind === 'reaper' || e.kind === 'goblin'
            ? 6.5
            : 4.8;
        const baseAlpha =
          e.kind === 'boss' || e.kind === 'archon' || e.kind === 'tesseract' || e.kind === 'reaper' || e.kind === 'goblin'
            ? 0.88
            : 0.62;
        ctx.save();
        ctx.globalAlpha = baseAlpha * reticleFade(proj.x, proj.y, cx, cy);
        ctx.translate(proj.x, proj.y);
        ctx.strokeStyle = ink;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(0, -r);
        ctx.lineTo(r, 0);
        ctx.lineTo(0, r);
        ctx.lineTo(-r, 0);
        ctx.closePath();
        ctx.stroke();
        ctx.strokeStyle = col;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.restore();
      }
    } else if (state.phase === 'playing') {
      const isBoss = e.kind === 'boss' || e.kind === 'archon' || (e.kind === 'reaper' && !e.isPhantomClone);
      if (isBoss || dist <= 18 || lateWaveScan) {
        offscreenEnemyCands.push({
          e,
          dist,
          priority: isBoss ? 0 : dist <= 12 ? 1 : 2,
        });
      }
    }
  }

  // Render at most 2 compact off-screen enemy threat chevrons (clean triangles, zero text clutter!)
  if (offscreenEnemyCands.length > 0 && state.phase === 'playing') {
    offscreenEnemyCands.sort((a, b) => a.priority - b.priority || a.dist - b.dist);
    const maxEnemyArrows = Math.min(2, offscreenEnemyCands.length);
    const rx = Math.min(cssW * 0.43, cssW * 0.5 - 46);
    const ry = Math.min(cssH * 0.38, cssH * 0.5 - 82);
    for (let i = 0; i < maxEnemyArrows; i++) {
      const { e } = offscreenEnemyCands[i];
      const dx = e.x - state.playerX;
      const dz = e.z - state.playerZ;
      const worldAngle = Math.atan2(dx, -dz);
      const relYaw = wrapAngle(worldAngle - state.yaw);
      const screenAngle = relYaw - Math.PI * 0.5;
      const ax = cx + Math.cos(screenAngle) * rx;
      const ay = cy + Math.sin(screenAngle) * ry;
      const eliteMeta = e.eliteAffix ? ELITE_AFFIX_META[e.eliteAffix] : null;
      const col = eliteMeta ? eliteMeta.hex : enemyMarkerColor(e.kind);
      const sz = e.kind === 'boss' || e.kind === 'archon' || e.kind === 'reaper' ? 9.5 : 7.2;

      ctx.save();
      ctx.globalAlpha = 0.82;
      ctx.translate(ax, ay);
      ctx.rotate(screenAngle);
      ctx.fillStyle = col;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(sz, 0);
      ctx.lineTo(-sz * 0.65, -sz * 0.65);
      ctx.lineTo(-sz * 0.3, 0);
      ctx.lineTo(-sz * 0.65, sz * 0.65);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  // 3a-bis. V13.4 Jiahao Strobe Blinded Enemy Overhead `☀ 致盲` Starburst Badge & Countdown Arc
  if (state.phase === 'playing') {
    for (const e of liveEnemies) {
      const blindRem = e.blindTimer ?? 0;
      if (blindRem <= 0.02) continue;
      const anchorPos: [number, number, number] = [e.x, e.y + e.headOffsetY + e.headRadius + 0.34, e.z];
      const proj = projectToScreen(viewProj, anchorPos, cssW, cssH);
      if (!proj.visible || proj.depth <= 0.4) continue;
      if (!getEnemyLos(e.id, [e.x, e.y + e.headOffsetY, e.z])) continue;

      const isHeavyOrBoss = Boolean(
        e.eliteAffix ||
          e.kind === 'boss' ||
          e.kind === 'archon' ||
          e.kind === 'tesseract' ||
          e.kind === 'reaper'
      );
      const pct = clamp(blindRem / (isHeavyOrBoss ? 1.0 : 2.2), 0, 1);
      const pulse = 0.76 + 0.24 * Math.sin(state.elapsed * 22 + e.id);
      const hasEliteTag = Boolean(e.eliteAffix);
      const hasGoblinTag = e.kind === 'goblin';
      const yLift = hasEliteTag && hasGoblinTag ? 38 : hasEliteTag || hasGoblinTag ? 28 : 18;
      const bx = proj.x;
      const by = proj.y - yLift;

      ctx.save();
      ctx.globalAlpha = 0.94 * reticleFade(bx, by, cx, cy);

      // Compact circular countdown arc behind the starburst icon
      const arcR = 9;
      ctx.beginPath();
      ctx.arc(bx - 22, by, arcR, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(10, 16, 26, 0.86)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(140, 246, 255, 0.25)';
      ctx.lineWidth = 2.2;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(bx - 22, by, arcR, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * pct);
      ctx.strokeStyle = `rgba(146, 248, 255, ${0.95 * pulse})`;
      ctx.lineWidth = 2.4;
      ctx.stroke();

      // Comic bold `☀ 致盲` label strictly locked to Source Han Sans CN
      setFont(`900 11px ${FONT_FAMILY}`);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 3.2;
      ctx.strokeStyle = ink;
      const tagText = `☀ 致盲 ${blindRem.toFixed(1)}s`;
      ctx.strokeText(tagText, bx - 9, by);
      ctx.fillStyle = '#B8FAFF';
      ctx.fillText(tagText, bx - 9, by);
      ctx.restore();
    }
  }

  // 3b. VEX Phase Hunt 2D Projected Comic `◎ LOCK` Diamond/Bracket Boxes on Visible Enemy Heads
  if (state.timeWarpAlpha > 0.02) {
    const tw = clamp(state.timeWarpAlpha, 0, 1);
    for (const e of liveEnemies) {
      const bob =
        e.kind === 'drone'
          ? Math.sin(state.elapsed * 6.5 + e.bobPhase) * 0.12
          : e.kind === 'goblin'
            ? Math.abs(Math.sin(state.elapsed * 11.5 + e.bobPhase)) * 0.08
            : e.kind === 'weaver'
              ? Math.sin(state.elapsed * 3.8 + e.bobPhase) * 0.14
              : e.kind === 'archon'
                ? Math.sin(state.elapsed * 2.6 + e.bobPhase) * 0.22
                : e.kind === 'reaper'
                  ? Math.sin(state.elapsed * 4.2 + e.bobPhase) * 0.10
                  : 0;
      const headPos: [number, number, number] = [e.x, e.y + e.headOffsetY + bob, e.z];
      const proj = projectToScreen(viewProj, headPos, cssW, cssH);
      if (!proj.visible || proj.depth <= 0.35) continue;
      if (!getEnemyLos(e.id, headPos)) continue;

      const sz = clamp(240 / proj.depth, 12, 26);
      const arm = Math.max(5, sz * 0.42);
      const dR = sz * 0.54;

      setFont(`900 10px ${FONT_FAMILY}`);
      ctx.save();
      ctx.globalAlpha = tw * 0.94;
      ctx.translate(proj.x, proj.y);

      // Corner bracket reticle box (comic ink backing + electric cyan stroke)
      const strokeBrackets = (color: string, lw: number) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = lw;
        ctx.beginPath();
        // Top-left
        ctx.moveTo(-sz, -sz + arm);
        ctx.lineTo(-sz, -sz);
        ctx.lineTo(-sz + arm, -sz);
        // Top-right
        ctx.moveTo(sz - arm, -sz);
        ctx.lineTo(sz, -sz);
        ctx.lineTo(sz, -sz + arm);
        // Bottom-right
        ctx.moveTo(sz, sz - arm);
        ctx.lineTo(sz, sz);
        ctx.lineTo(sz - arm, sz);
        // Bottom-left
        ctx.moveTo(-sz + arm, sz);
        ctx.lineTo(-sz, sz);
        ctx.lineTo(-sz, sz - arm);
        ctx.stroke();
      };
      strokeBrackets(ink, 4.2);
      strokeBrackets('#00E5FF', 2.0);

      // Inner pulsing golden lock diamond
      ctx.save();
      ctx.rotate(Math.sin(state.elapsed * 4.5 + e.id) * 0.12);
      ctx.strokeStyle = ink;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, -dR);
      ctx.lineTo(dR, 0);
      ctx.lineTo(0, dR);
      ctx.lineTo(-dR, 0);
      ctx.closePath();
      ctx.stroke();
      ctx.strokeStyle = '#FFD700';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();

      // Crisp `◎ LOCK` callout tag directly above head bracket
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.lineWidth = 2.8;
      ctx.strokeStyle = ink;
      ctx.strokeText('◎ LOCK', 0, -sz - 4);
      ctx.fillStyle = '#00E5FF';
      ctx.fillText('◎ LOCK', 0, -sz - 4);
      ctx.restore();
    }
  }

  // 3c. V9 Projected 2D Indicators: Airborne Vault Coins, Rift Pylons & Vault Beacon
  // Airborne Vault Coins: subtle crisp golden target diamond for hyper-readable mid-air sniping
  for (const vc of state.vaultCoins) {
    const proj = projectToScreen(viewProj, [vc.x, vc.y, vc.z], cssW, cssH);
    if (!proj.visible || proj.depth <= 0.25) continue;
    const r = clamp(185 / proj.depth, 11, 22);
    const tick = Math.max(3.5, r * 0.28);

    ctx.save();
    ctx.translate(proj.x, proj.y);
    ctx.globalAlpha = 0.94;

    // Outer crisp golden target diamond with comic ink backing
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.lineTo(r, 0);
    ctx.lineTo(0, r);
    ctx.lineTo(-r, 0);
    ctx.closePath();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3.8;
    ctx.stroke();
    ctx.strokeStyle = '#FFD700';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // 4 tiny cardinal aim ticks pointing inward toward the magnetic coin core
    ctx.strokeStyle = '#FFF6C4';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, -r - 3.5);
    ctx.lineTo(0, -r + tick * 0.45);
    ctx.moveTo(0, r + 3.5);
    ctx.lineTo(0, r - tick * 0.45);
    ctx.moveTo(-r - 3.5, 0);
    ctx.lineTo(-r + tick * 0.45, 0);
    ctx.moveTo(r + 3.5, 0);
    ctx.lineTo(r - tick * 0.45, 0);
    ctx.stroke();

    ctx.fillStyle = '#FFF8D4';
    ctx.beginPath();
    ctx.arc(0, 0, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // V11.1 Unified Primary Objective Guidance: collect off-screen candidates & render ONLY the single nearest/highest-priority pointer!
  let primaryOffscreenObj: {
    x: number;
    z: number;
    dist: number;
    priority: number;
    accent: string;
    ptrTxt: string;
  } | null = null;
  const considerOffscreenObj = (cand: NonNullable<typeof primaryOffscreenObj>) => {
    if (
      !primaryOffscreenObj ||
      cand.priority < primaryOffscreenObj.priority ||
      (cand.priority === primaryOffscreenObj.priority && cand.dist < primaryOffscreenObj.dist)
    ) {
      primaryOffscreenObj = cand;
    }
  };

  // Rift Pylons: clean distant dot (>38m & off-center), compact HP bar up close
  for (const py of state.riftPylons) {
    if (!py.active || py.hp <= 0) continue;
    const dist = Math.hypot(py.x - state.eyePos[0], py.y - state.eyePos[1], py.z - state.eyePos[2]);
    const topPos: [number, number, number] = [py.x, py.y + py.height + 0.55, py.z];
    const proj = projectToScreen(viewProj, topPos, cssW, cssH);
    const inFront = proj.depth > 0.35;
    const onScreen =
      inFront && proj.x >= 44 && proj.x <= cssW - 44 && proj.y >= 64 && proj.y <= cssH - 96;

    if (onScreen) {
      const aimDist = Math.hypot(proj.x - cx, proj.y - cy);
      const rFade = reticleFade(proj.x, proj.y, cx, cy);
      if (dist > 38 && aimDist > 120) {
        ctx.save();
        ctx.globalAlpha = 0.72 * rFade;
        ctx.translate(proj.x, proj.y);
        ctx.fillStyle = '#B66CFF';
        ctx.strokeStyle = ink;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(0, -5);
        ctx.lineTo(5, 0);
        ctx.lineTo(0, 5);
        ctx.lineTo(-5, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      } else {
        const barW = clamp(68 - dist * 0.55, 38, 68);
        const pct = clamp(py.hp / Math.max(1, py.maxHp), 0, 1);
        const x0 = proj.x - barW * 0.5;
        const y0 = proj.y;
        setFont(`900 10px ${FONT_FAMILY}`);
        ctx.save();
        ctx.globalAlpha = rFade;
        ctx.fillStyle = ink;
        ctx.fillRect(x0 - 1.2, y0 - 1.2, barW + 2.4, 6.4);
        ctx.fillStyle = '#181E29';
        ctx.fillRect(x0, y0, barW, 4);
        ctx.fillStyle = '#B66CFF';
        ctx.fillRect(x0, y0, barW * pct, 4);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.lineWidth = 2.8;
        ctx.strokeStyle = ink;
        ctx.strokeText('🔮 母巢', proj.x, y0 - 3);
        ctx.fillStyle = isLight ? '#8B3DFF' : '#E0B8FF';
        ctx.fillText('🔮 母巢', proj.x, y0 - 3);
        ctx.restore();
      }
    } else if (state.phase === 'playing') {
      considerOffscreenObj({
        x: py.x,
        z: py.z,
        dist,
        priority: 3,
        accent: '#B66CFF',
        ptrTxt: `🔮 ${Math.round(dist)}m`,
      });
    }
  }

  // Vault Beacon: crisp 20px icon diamond + minimal text + slim 32px progress hairline (reticle auto-fade), priority #1 off-screen
  if (state.vaultBeacon && state.vaultBeacon.active) {
    const vb = state.vaultBeacon;
    const dist = Math.hypot(vb.x - state.eyePos[0], vb.y - state.eyePos[1], vb.z - state.eyePos[2]);
    const pct = clamp(Math.round(vb.progress), 0, 100);
    const accent = vb.inside ? '#00E5FF' : '#FFB900';
    const proj = projectToScreen(viewProj, [vb.x, vb.y + 3.15, vb.z], cssW, cssH);
    const inFront = proj.depth > 0.35;
    const onScreen =
      inFront && proj.x >= 44 && proj.x <= cssW - 44 && proj.y >= 64 && proj.y <= cssH - 96;

    if (onScreen) {
      const r = 10;
      const barW = 32;
      const rFade = reticleFade(proj.x, proj.y, cx, cy);
      setFont(`900 9.5px ${FONT_FAMILY}`);
      ctx.save();
      ctx.globalAlpha = 0.94 * rFade;

      // Crisp 20px comic-ink diamond icon
      ctx.beginPath();
      ctx.moveTo(proj.x, proj.y - r);
      ctx.lineTo(proj.x + r, proj.y);
      ctx.lineTo(proj.x, proj.y + r);
      ctx.lineTo(proj.x - r, proj.y);
      ctx.closePath();
      ctx.fillStyle = isLight ? 'rgba(18, 22, 30, 0.84)' : 'rgba(10, 14, 22, 0.84)';
      ctx.fill();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 3.0;
      ctx.stroke();
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1.6;
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = accent;
      ctx.fillText('📡', proj.x, proj.y + 0.5);

      // Compact stroked progress label above diamond (no bulky opaque box)
      ctx.textBaseline = 'bottom';
      ctx.lineWidth = 2.6;
      ctx.strokeStyle = ink;
      const label = `信标 ${pct}%`;
      ctx.strokeText(label, proj.x, proj.y - r - 3);
      ctx.fillStyle = accent;
      ctx.fillText(label, proj.x, proj.y - r - 3);

      // Slim 32px progress hairline beneath diamond
      const bx = proj.x - barW * 0.5;
      const by = proj.y + r + 3.5;
      ctx.fillStyle = ink;
      ctx.fillRect(bx - 1, by - 1, barW + 2, 4.6);
      ctx.fillStyle = '#181E29';
      ctx.fillRect(bx, by, barW, 2.6);
      ctx.fillStyle = accent;
      ctx.fillRect(bx, by, barW * (pct / 100), 2.6);
      ctx.restore();
    } else if (state.phase === 'playing') {
      considerOffscreenObj({
        x: vb.x,
        z: vb.z,
        dist,
        priority: 1,
        accent,
        ptrTxt: `📡 ${pct}% ${Math.round(dist)}m`,
      });
    }
  }

  // 3d. V12.0 Decluttered 3D Objective Node Markers (20px icon diamonds + reticle auto-fade + slim 32px damaged HP hairline; max 1 off-screen arrow)
  for (const node of state.objectiveNodes) {
    if (node.kind === 'checkpoint') {
      const dist = Math.hypot(node.x - state.eyePos[0], node.y - state.eyePos[1], node.z - state.eyePos[2]);
      const maxShowDist = node.completed ? 20 : 38;
      if (dist > maxShowDist) continue;
      const proj = projectToScreen(viewProj, [node.x, node.y + 1.95, node.z], cssW, cssH);
      if (proj.depth <= 0.35 || proj.x < 44 || proj.x > cssW - 44 || proj.y < 64 || proj.y > cssH - 96) continue;
      setFont(`900 10px ${FONT_FAMILY}`);
      ctx.save();
      ctx.globalAlpha = (node.completed ? 0.72 : 0.88) * reticleFade(proj.x, proj.y, cx, cy);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 2.8;
      ctx.strokeStyle = ink;
      const cpTxt = node.completed ? '✓ 存档' : '🚩 重生点';
      ctx.strokeText(cpTxt, proj.x, proj.y);
      ctx.fillStyle = node.completed ? '#22FF94' : '#00E5FF';
      ctx.fillText(cpTxt, proj.x, proj.y);
      ctx.restore();
      continue;
    }
    if (!node.active || node.completed) continue;
    if (node.maxHp > 0 && node.hp <= 0) continue;

    const dist = Math.hypot(node.x - state.eyePos[0], node.y - state.eyePos[1], node.z - state.eyePos[2]);
    const finishUnlocked = node.kind === 'finish-gate' && state.speedrunTargetsLeft === 0;
    const accent =
      node.kind === 'sky-core'
        ? '#00E5FF'
        : node.kind === 'train-engine'
          ? node.locked
            ? '#00E5FF'
            : '#FF5A26'
          : node.kind === 'extract-pod'
            ? '#22FF88'
            : finishUnlocked
              ? '#FFD700'
              : '#C4B5FD';
    const compactLabel =
      node.kind === 'sky-core'
        ? `${node.label.replace(/^[^A-Za-z0-9\u4e00-\u9fff]+/, '').trim() || '晶核'} ${Math.round(dist)}m`
        : node.kind === 'train-engine'
          ? `${node.locked ? '锁定' : '引擎'} ${Math.round(dist)}m`
          : node.kind === 'extract-pod'
            ? `撤离 ${Math.round(dist)}m`
            : finishUnlocked
              ? `金门 ${Math.round(dist)}m`
              : `余${state.speedrunTargetsLeft}`;
    const shortIcon =
      node.kind === 'sky-core'
        ? '💎'
        : node.kind === 'train-engine'
          ? node.locked
            ? '🔒'
            : '🔥'
          : node.kind === 'extract-pod'
            ? '🚁'
            : '🏁';

    const topY = node.y + Math.max(2.6, node.height) + 0.65;
    const proj = projectToScreen(viewProj, [node.x, topY, node.z], cssW, cssH);
    const inFront = proj.depth > 0.35;
    const onScreen =
      inFront && proj.x >= 44 && proj.x <= cssW - 44 && proj.y >= 64 && proj.y <= cssH - 96;

    if (onScreen) {
      const aimDist = Math.hypot(proj.x - cx, proj.y - cy);
      const rFade = reticleFade(proj.x, proj.y, cx, cy);
      const shrinkToDot =
        (node.kind === 'sky-core' && dist > 42 && aimDist > 125) ||
        (node.kind === 'train-engine' && Boolean(node.locked) && dist > 36) ||
        (node.kind === 'finish-gate' && !finishUnlocked && dist > 36);
      if (shrinkToDot) {
        ctx.save();
        ctx.globalAlpha = 0.78 * rFade;
        ctx.translate(proj.x, proj.y);
        ctx.fillStyle = accent;
        ctx.strokeStyle = ink;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(0, -5.5);
        ctx.lineTo(5.5, 0);
        ctx.lineTo(0, 5.5);
        ctx.lineTo(-5.5, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      } else {
        const r = 10;
        const hasHpBar = node.maxHp > 0 && !node.locked && node.kind !== 'extract-pod' && node.kind !== 'finish-gate';
        const showDamagedHp = hasHpBar && node.hp < node.maxHp;
        setFont(`900 9.5px ${FONT_FAMILY}`);
        ctx.save();
        ctx.globalAlpha = 0.94 * rFade;

        // Crisp 20px comic-ink diamond icon
        ctx.beginPath();
        ctx.moveTo(proj.x, proj.y - r);
        ctx.lineTo(proj.x + r, proj.y);
        ctx.lineTo(proj.x, proj.y + r);
        ctx.lineTo(proj.x - r, proj.y);
        ctx.closePath();
        ctx.fillStyle = isLight ? 'rgba(18, 22, 30, 0.84)' : 'rgba(10, 14, 22, 0.84)';
        ctx.fill();
        ctx.strokeStyle = ink;
        ctx.lineWidth = 3.0;
        ctx.stroke();
        ctx.strokeStyle = accent;
        ctx.lineWidth = 1.6;
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = accent;
        ctx.fillText(shortIcon, proj.x, proj.y + 0.5);

        // Minimal stroked label above diamond (zero bulky 76px opaque rectangle)
        ctx.textBaseline = 'bottom';
        ctx.lineWidth = 2.6;
        ctx.strokeStyle = ink;
        ctx.strokeText(compactLabel, proj.x, proj.y - r - 3);
        ctx.fillStyle = accent;
        ctx.fillText(compactLabel, proj.x, proj.y - r - 3);

        // Slim 32px HP hairline directly beneath diamond when damaged
        if (showDamagedHp) {
          const barW = 32;
          const hpPct = clamp(node.hp / Math.max(1, node.maxHp), 0, 1);
          const bx = proj.x - barW * 0.5;
          const by = proj.y + r + 3.5;
          ctx.fillStyle = ink;
          ctx.fillRect(bx - 1, by - 1, barW + 2, 4.6);
          ctx.fillStyle = '#181E29';
          ctx.fillRect(bx, by, barW, 2.6);
          ctx.fillStyle = accent;
          ctx.fillRect(bx, by, barW * hpPct, 2.6);
        }
        ctx.restore();
      }
    } else if (state.phase === 'playing') {
      // Skip off-screen arrow for locked Train Engine (Vault Beacon handles Stage 1 guidance!) or locked Finish Gate
      if (node.kind === 'train-engine' && node.locked) continue;
      if (node.kind === 'finish-gate' && !finishUnlocked) continue;
      const prio =
        node.kind === 'extract-pod' || finishUnlocked
          ? 0
          : node.kind === 'train-engine'
            ? 1
            : 2;
      considerOffscreenObj({
        x: node.x,
        z: node.z,
        dist,
        priority: prio,
        accent,
        ptrTxt: `${shortIcon} ${Math.round(dist)}m`,
      });
    }
  }

  // 3d-portal. Active Vault / Campaign Next-Stage Portal 3D Waypoint + Off-Screen Priority Pointer
  if (state.vaultPortal && state.vaultPortal.active) {
    const vp = state.vaultPortal;
    const dist = Math.hypot(vp.x - state.eyePos[0], vp.y - state.eyePos[1], vp.z - state.eyePos[2]);
    const accent = vp.accentHex ?? '#00E5FF';
    const shortTag = vp.shortLabel ?? '传送大门';
    const topY = vp.y + 5.2;
    const proj = projectToScreen(viewProj, [vp.x, topY, vp.z], cssW, cssH);
    const inFront = proj.depth > 0.35;
    const onScreen =
      inFront && proj.x >= 44 && proj.x <= cssW - 44 && proj.y >= 64 && proj.y <= cssH - 96;

    if (onScreen) {
      const rFade = reticleFade(proj.x, proj.y, cx, cy);
      const r = 11;
      setFont(`900 10px ${FONT_FAMILY}`);
      ctx.save();
      ctx.globalAlpha = 0.96 * rFade;

      ctx.beginPath();
      ctx.moveTo(proj.x, proj.y - r);
      ctx.lineTo(proj.x + r, proj.y);
      ctx.lineTo(proj.x, proj.y + r);
      ctx.lineTo(proj.x - r, proj.y);
      ctx.closePath();
      ctx.fillStyle = isLight ? 'rgba(18, 22, 30, 0.88)' : 'rgba(10, 14, 22, 0.88)';
      ctx.fill();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 3.2;
      ctx.stroke();
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1.8;
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = accent;
      ctx.fillText('🌀', proj.x, proj.y + 0.5);

      ctx.textBaseline = 'bottom';
      ctx.lineWidth = 2.8;
      ctx.strokeStyle = ink;
      const portalTxt = `${shortTag} ${Math.round(dist)}m`;
      ctx.strokeText(portalTxt, proj.x, proj.y - r - 3.5);
      ctx.fillStyle = accent;
      ctx.fillText(portalTxt, proj.x, proj.y - r - 3.5);
      ctx.restore();
    } else if (state.phase === 'playing') {
      considerOffscreenObj({
        x: vp.x,
        z: vp.z,
        dist,
        priority: 0,
        accent,
        ptrTxt: `🌀 ${shortTag} ${Math.round(dist)}m`,
      });
    }
  }

  // Draw ONLY the single highest-priority off-screen primary objective pointer!
  if (primaryOffscreenObj && state.phase === 'playing') {
    const obj = primaryOffscreenObj as {
      x: number;
      z: number;
      dist: number;
      priority: number;
      accent: string;
      ptrTxt: string;
    };
    const dx = obj.x - state.playerX;
    const dz = obj.z - state.playerZ;
    const worldAngle = Math.atan2(dx, -dz);
    const relYaw = wrapAngle(worldAngle - state.yaw);
    const screenAngle = relYaw - Math.PI * 0.5;
    const rx = Math.min(cssW * 0.43, cssW * 0.5 - 48);
    const ry = Math.min(cssH * 0.38, cssH * 0.5 - 84);
    const ax = cx + Math.cos(screenAngle) * rx;
    const ay = cy + Math.sin(screenAngle) * ry;

    setFont(`900 10px ${FONT_FAMILY}`);
    ctx.save();
    ctx.globalAlpha = 0.92;
    ctx.translate(ax, ay);
    ctx.rotate(screenAngle);
    ctx.fillStyle = obj.accent;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(10, 0);
    ctx.lineTo(-6.5, -6.5);
    ctx.lineTo(-3, 0);
    ctx.lineTo(-6.5, 6.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.rotate(-screenAngle);
    const lx = -Math.cos(screenAngle) * 22;
    const ly = -Math.sin(screenAngle) * 18;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = ink;
    ctx.strokeText(obj.ptrTxt, lx, ly);
    ctx.fillStyle = obj.accent;
    ctx.fillText(obj.ptrTxt, lx, ly);
    ctx.restore();
  }

  // 4. V11.1 Clean Projected Damage Numbers + V12.1 3D Comic Onomatopoeia ('sfx')
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const placedDmg: Array<{ x: number; y: number }> = [];
  const baseRecent =
    state.floatingTexts.length > 14 ? state.floatingTexts.slice(state.floatingTexts.length - 14) : state.floatingTexts;
  const recentTexts = baseRecent.slice();
  if (state.floatingTexts.length > 14) {
    for (let i = 0; i < state.floatingTexts.length - 14; i++) {
      const older = state.floatingTexts[i];
      if (older.kind === 'sfx') recentTexts.push(older);
    }
  }
  for (const ft of recentTexts) {
    const proj = projectToScreen(viewProj, [ft.x, ft.y, ft.z], cssW, cssH);
    if (!proj.visible || proj.depth <= 0.25) continue;

    let drawX = proj.x;
    let drawY = proj.y;
    const isDamage = ft.kind === 'damage';
    const isSfx = ft.kind === 'sfx';

    if (isSfx) {
      // Reticle-clearance push-out: keep comic onomatopoeia clear of the center aiming crosshair
      const rdx = drawX - cx;
      const rdy = drawY - cy;
      const rDist = Math.hypot(rdx, rdy);
      const minReticleClear = 56;
      if (rDist < minReticleClear) {
        if (rDist < 1) {
          drawX = cx + 46;
          drawY = cy - 34;
        } else {
          drawX = cx + (rdx / rDist) * minReticleClear;
          drawY = cy + (rdy / rDist) * minReticleClear;
        }
      }
      for (let tries = 0; tries < 4; tries++) {
        let collided = false;
        for (const p of placedDmg) {
          if (Math.abs(drawX - p.x) < 42 && Math.abs(drawY - p.y) < 28) {
            drawY -= 26;
            drawX += (placedDmg.length % 2 === 0 ? 1 : -1) * 18;
            collided = true;
            break;
          }
        }
        if (!collided) break;
      }
      placedDmg.push({ x: drawX, y: drawY });

      const lifeRatio = clamp(ft.life / Math.max(0.01, ft.maxLife), 0, 1);
      const elapsedFrac = 1 - lifeRatio;
      const sfxScale =
        elapsedFrac < 0.34
          ? lerp(1.0, 1.28, Math.sin((elapsedFrac / 0.34) * Math.PI * 0.5))
          : lerp(1.28, 1.08, (elapsedFrac - 0.34) / 0.66);
      const fontSize = Math.max(20, Math.round(ft.size * sfxScale));
      const fadeAlpha = lifeRatio < 0.28 ? clamp(lifeRatio / 0.28, 0, 1) : 1;

      setFont(`900 ${fontSize}px ${FONT_FAMILY}`);
      ctx.save();
      ctx.globalAlpha = fadeAlpha * 0.98;
      ctx.translate(drawX, drawY);
      ctx.rotate((-8 * Math.PI) / 180);
      ctx.lineJoin = 'round';
      ctx.lineWidth = 4.5;
      ctx.strokeStyle = '#0B0E18';
      ctx.strokeText(ft.text, 0, 0);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, 0, 0);
      ctx.restore();
      continue;
    }

    if (isDamage) {
      for (let tries = 0; tries < 4; tries++) {
        let collided = false;
        for (const p of placedDmg) {
          if (Math.abs(drawX - p.x) < 32 && Math.abs(drawY - p.y) < 19) {
            drawY -= 19;
            drawX += (placedDmg.length % 2 === 0 ? 1 : -1) * 12;
            collided = true;
            break;
          }
        }
        if (!collided) break;
      }
      placedDmg.push({ x: drawX, y: drawY });
    }

    const lifeRatio = clamp(ft.life / Math.max(0.01, ft.maxLife), 0, 1);
    const elapsedFrac = 1 - lifeRatio;
    const popScale =
      elapsedFrac < 0.14
        ? lerp(0.74, 1.2, elapsedFrac / 0.14)
        : elapsedFrac < 0.28
          ? lerp(1.2, 1.0, (elapsedFrac - 0.14) / 0.14)
          : 1.0;
    const fontSize = Math.max(11, Math.round(ft.size * 0.84 * popScale));
    const fadeAlpha = lifeRatio < 0.32 ? clamp(lifeRatio / 0.32, 0, 1) : 1;

    setFont(`900 ${fontSize}px ${FONT_FAMILY}`);
    ctx.save();
    ctx.globalAlpha = fadeAlpha * (ft.effTag === 'resist' ? 0.78 : 0.94);
    ctx.translate(drawX, drawY);
    if (ft.isHeadshot) ctx.rotate(-0.04);

    const badgePrefix = isDamage
      ? ft.isHeadshot
        ? '◎ '
        : ft.isBackstab
          ? '⚡ '
          : ''
      : '';
    const mainLabel = `${badgePrefix}${ft.text}`;

    ctx.lineJoin = 'round';
    ctx.lineWidth = ft.isHeadshot ? 4.2 : ft.isCrit ? 3.5 : 2.8;
    ctx.strokeStyle = ink;
    ctx.strokeText(mainLabel, 0, 0);
    ctx.fillStyle = isDamage && ft.isHeadshot ? '#FFE066' : ft.color;
    ctx.fillText(mainLabel, 0, 0);
    ctx.restore();
  }
  ctx.restore();
  resetFontCache();

  // 5. Directional Damage Indicator Arcs around Center Reticle
  for (const ind of state.damageIndicators) {
    const dx = ind.sourceX - state.playerX;
    const dz = ind.sourceZ - state.playerZ;
    const worldAngle = Math.atan2(dx, -dz);
    const rel = worldAngle - state.yaw;
    const screenAngle = rel - Math.PI * 0.5;
    const alpha = clamp(ind.life / Math.max(0.01, ind.maxLife), 0, 1);
    ctx.save();
    ctx.strokeStyle = `rgba(255, 77, 77, ${alpha * 0.88})`;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.arc(cx, cy, 74, screenAngle - 0.32, screenAngle + 0.32);
    ctx.stroke();
    ctx.restore();
  }

  // 6. True Optical Sniper Scope Overlay (AWM 3x/7x variable scope + Thermal / Rail snipers once scope reaches eye at ads > 0.52)
  const ads = state.viewModel.adsAlpha;
  const scopedWeapon = !state.isKnifeActive && isScopedOpticWeapon(state.activeWeapon);
  const scopedAlpha = scopedWeapon ? clamp((ads - 0.52) / 0.2, 0, 1) : 0;
  if (scopedAlpha > 0.01 && state.activeWeapon) {
    const activeW = state.activeWeapon;
    const isAwm = Boolean(activeW.isAwm);
    const awmZoom = isAwm ? state.awmScopeZoom : 8;
    const zoomT = isAwm ? clamp(state.awmScopeZoomAlpha, 0, 1) : 0.65;
    const elemCol = ELEMENT_TABLE[activeW.element].hex;
    const scopeAccent = isAwm ? '#22FF9A' : activeW.element === 'kinetic' ? '#FFB900' : elemCol;
    const fovScale = 1 - clamp(state.fovKick, -3.2, 4.2) * 0.01;
    const targetScopeFrac = isAwm ? lerp(0.445, 0.422, zoomT) : 0.435;
    const scopeR = Math.min(cssW, cssH) * lerp(0.462, targetScopeFrac, scopedAlpha) * fovScale;
    const vm = state.viewModel;
    const boltKick = vm.boltPullProgress > 0.001 ? Math.sin(vm.boltPullProgress * Math.PI) : 0;
    // Outer optical housing shifts subtly with sway/bolt-cycle while the aiming reticle stays pixel-locked on (cx, cy)
    const housingX = cx + clamp(vm.swayX * 85, -10, 10) + boltKick * 6;
    const housingY = cy - clamp(vm.swayY * 85 + vm.recoilPitch * 16, -12, 12) + boltKick * 4;

    ctx.save();
    ctx.globalAlpha = scopedAlpha;

    // 6a. Opaque outer scope housing mask (evenodd cutout leaves crystal-clear circular lens)
    ctx.beginPath();
    ctx.rect(0, 0, cssW, cssH);
    ctx.arc(housingX, housingY, scopeR, 0, Math.PI * 2, true);
    ctx.fillStyle = 'rgba(5, 7, 11, 0.97)';
    ctx.fill('evenodd');

    // 6b. Clipped interior lens optics + precision 3x/7x mil-dot reticle
    ctx.save();
    ctx.beginPath();
    ctx.arc(housingX, housingY, Math.max(12, scopeR - 1.5), 0, Math.PI * 2);
    ctx.clip();

    // Curved ocular edge depth ring (center 84% remains 100% transparent for unobstructed targeting)
    const edgeGrad = ctx.createRadialGradient(
      housingX,
      housingY,
      scopeR * 0.82,
      housingX,
      housingY,
      scopeR
    );
    edgeGrad.addColorStop(0, 'rgba(4, 7, 11, 0)');
    edgeGrad.addColorStop(0.75, 'rgba(4, 7, 11, 0.28)');
    edgeGrad.addColorStop(1, 'rgba(2, 4, 8, 0.84)');
    ctx.fillStyle = edgeGrad;
    ctx.fillRect(housingX - scopeR - 4, housingY - scopeR - 4, scopeR * 2 + 8, scopeR * 2 + 8);

    // Subtle upper-left optical glass coating glint
    ctx.strokeStyle = hexToRgba(scopeAccent, 0.2);
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(housingX, housingY, scopeR * 0.965, -2.35, -1.68);
    ctx.stroke();

    // Precision inner hairlines (3x = wider open rapid-acquisition window; 7x = tighter graduated sniper stadia)
    const duplexInner = scopeR * lerp(0.5, 0.38, zoomT);
    const topPostInner = scopeR * lerp(0.66, 0.56, zoomT);
    const centerGap = lerp(6.0, 4.8, zoomT);
    const strokeScopeHair = (x1: number, y1: number, x2: number, y2: number) => {
      ctx.strokeStyle = isLight ? 'rgba(245, 248, 255, 0.42)' : 'rgba(220, 240, 255, 0.22)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(8, 11, 16, 0.94)';
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    };
    strokeScopeHair(cx - duplexInner, cy, cx - centerGap, cy);
    strokeScopeHair(cx + centerGap, cy, cx + duplexInner, cy);
    strokeScopeHair(cx, cy - topPostInner, cx, cy - centerGap);
    strokeScopeHair(cx, cy + centerGap, cx, cy + duplexInner);

    // Classic heavy outer duplex stadia posts
    ctx.strokeStyle = 'rgba(6, 9, 14, 0.96)';
    ctx.lineWidth = lerp(3.0, 3.6, zoomT);
    ctx.beginPath();
    ctx.moveTo(cx - scopeR - 14, cy);
    ctx.lineTo(cx - duplexInner, cy);
    ctx.moveTo(cx + duplexInner, cy);
    ctx.lineTo(cx + scopeR + 14, cy);
    ctx.moveTo(cx, cy + duplexInner);
    ctx.lineTo(cx, cy + scopeR + 14);
    ctx.moveTo(cx, cy - scopeR - 14);
    ctx.lineTo(cx, cy - topPostInner);
    ctx.stroke();

    // Mil-dot windage & BDC drop graduation ticks (3x = clean 3-step; 7x = precision 5-step ballistic ladder!)
    const milStep = scopeR * lerp(0.105, 0.068, zoomT);
    const milCount = isAwm ? (awmZoom === 7 ? 5 : 3) : 4;
    ctx.strokeStyle = 'rgba(8, 11, 16, 0.92)';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    for (let i = 1; i <= milCount; i++) {
      const off = milStep * i;
      const tickH = i % 2 === 0 ? 5.5 : 3.5;
      ctx.moveTo(cx - off, cy - tickH);
      ctx.lineTo(cx - off, cy + tickH);
      ctx.moveTo(cx + off, cy - tickH);
      ctx.lineTo(cx + off, cy + tickH);
      const bdcHalfW = 3.5 + i * lerp(1.8, 2.4, zoomT);
      ctx.moveTo(cx - bdcHalfW, cy + off);
      ctx.lineTo(cx + bdcHalfW, cy + off);
    }
    ctx.stroke();

    // Extra fine 7x mil-dot pearls along horizontal/vertical axes when zoomed to 7x
    if (isAwm && zoomT > 0.35) {
      ctx.fillStyle = `rgba(8, 11, 16, ${0.86 * clamp((zoomT - 0.35) / 0.65, 0, 1)})`;
      for (let i = 1; i <= 4; i++) {
        const off = milStep * i;
        ctx.beginPath();
        ctx.arc(cx - off, cy, 1.55, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(cx + off, cy, 1.55, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(cx, cy + off, 1.55, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Crisp illuminated center aiming pinpoint (dead-center on cx, cy)
    ctx.fillStyle = hexToRgba(scopeAccent, 0.34);
    ctx.beginPath();
    ctx.arc(cx, cy, 4.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(5, 8, 12, 0.9)';
    ctx.beginPath();
    ctx.arc(cx, cy, 2.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = scopeAccent;
    ctx.beginPath();
    ctx.arc(cx, cy, 1.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(cx, cy, 0.85, 0, Math.PI * 2);
    ctx.fill();

    // Compact lower-right inner-rim optic telemetry (100% clear of center stadia AND Order charge bar!)
    const opticLabel = isAwm
      ? `AWM · ${awmZoom}×`
      : activeW.optic === 'thermal'
        ? '热成像 · 8×'
        : '狙击镜 · 8×';
    const rangeTxt =
      state.laserHitDist > 0.5 && state.laserHitDist < 64.5
        ? `  ${Math.round(state.laserHitDist)}m`
        : '';
    const telX = housingX + scopeR * 0.42;
    const telY = housingY + scopeR * 0.66;
    ctx.font = `700 12px ${FONT_FAMILY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(5, 8, 12, 0.78)';
    ctx.fillText(`${opticLabel}${rangeTxt}`, telX + 1, telY + 1);
    ctx.fillStyle = hexToRgba(scopeAccent, 0.92);
    ctx.fillText(`${opticLabel}${rangeTxt}`, telX, telY);
    if (isAwm) {
      const hintTxt = `滚轮 / Shift 切 ${awmZoom === 3 ? '7×' : '3×'}`;
      ctx.font = `600 10px ${FONT_FAMILY}`;
      ctx.fillStyle = 'rgba(5, 8, 12, 0.72)';
      ctx.fillText(hintTxt, telX + 1, telY + 15);
      ctx.fillStyle = 'rgba(218, 245, 232, 0.74)';
      ctx.fillText(hintTxt, telX, telY + 14);
    }

    ctx.restore();

    // 6c. Crisp metallic + comic-ink scope housing bezel ring
    ctx.strokeStyle = '#222A38';
    ctx.lineWidth = 4.6;
    ctx.beginPath();
    ctx.arc(housingX, housingY, scopeR + 1.5, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#05070B';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.arc(housingX, housingY, scopeR - 0.5, 0, Math.PI * 2);
    ctx.stroke();

    // Subtle cardinal bezel index ticks
    ctx.strokeStyle = hexToRgba(scopeAccent, 0.62);
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2;
      ctx.moveTo(housingX + Math.cos(a) * (scopeR + 3), housingY + Math.sin(a) * (scopeR + 3));
      ctx.lineTo(housingX + Math.cos(a) * (scopeR + 11), housingY + Math.sin(a) * (scopeR + 11));
    }
    ctx.stroke();

    // AWM bolt-cycle progress arc along lower scope rim while chambering next round
    if (isAwm && vm.boltPullProgress > 0.01) {
      const startA = Math.PI * 0.36;
      const endA = Math.PI * 0.64;
      const curA = lerp(startA, endA, clamp(vm.boltPullProgress, 0, 1));
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(housingX, housingY, scopeR + 9, startA, endA);
      ctx.stroke();
      ctx.strokeStyle = scopeAccent;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(housingX, housingY, scopeR + 9, startA, curA);
      ctx.stroke();
    }

    ctx.restore();
  }

  // 7. Sleek ECHO-4 Custom 4-Shape Crosshair Workshop (hidden during 3P Jiahao orbit showcase!) + Reload Bar + Hitmarker
  const tpOrbitAlpha = state.phase === 'playing' ? clamp(state.jiahaoThirdPersonAlpha ?? 0, 0, 1) : 0;
  if (tpOrbitAlpha > 0.08) {
    const hint = '第三人称 360° 环绕观赏 · 移动/拖动鼠标旋转 · 滚轮缩放 · 开火随时打断';
    ctx.save();
    ctx.globalAlpha = Math.min(1, tpOrbitAlpha * 1.15);
    ctx.font = `700 12px ${FONT_FAMILY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const tw = ctx.measureText(hint).width;
    const pw = tw + 24;
    const ph = 24;
    const px = cx - pw * 0.5;
    const py = cssH - 126;
    ctx.fillStyle = isLight ? 'rgba(248, 246, 240, 0.9)' : 'rgba(10, 13, 20, 0.78)';
    ctx.strokeStyle = isLight ? '#121620' : '#FFD614';
    ctx.lineWidth = 1.6;
    ctx.fillRect(px, py, pw, ph);
    ctx.strokeRect(px, py, pw, ph);
    ctx.fillStyle = isLight ? '#121620' : '#FFF4C2';
    ctx.fillText(hint, cx, py + ph * 0.5 + 0.5);
    ctx.restore();
  }
  if (state.phase === 'playing' && tpOrbitAlpha <= 0.08) {
    const outlineBacking = isLight ? 'rgba(18,22,32,0.95)' : 'rgba(5,6,8,0.78)';
    const outlineBoost = isLight ? 2.1 : 1.6;
    const drawCrispHairline = (x1: number, y1: number, x2: number, y2: number, color: string, w: number) => {
      ctx.strokeStyle = outlineBacking;
      ctx.lineWidth = w + outlineBoost;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.strokeStyle = color;
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    };

    if (state.isKnifeActive) {
      const kCol = KNIFE_SKIN_MAP[state.knifeSkin].accentHex;
      const r = 7.5 + (state.viewModel.meleeSwingProgress > 0 ? Math.sin(state.viewModel.meleeSwingProgress * Math.PI) * 6 : 0);
      drawCrispHairline(cx - r, cy - 3, cx - r - 4, cy, kCol, 1.6);
      drawCrispHairline(cx - r, cy + 3, cx - r - 4, cy, kCol, 1.6);
      drawCrispHairline(cx + r, cy - 3, cx + r + 4, cy, kCol, 1.6);
      drawCrispHairline(cx + r, cy + 3, cx + r + 4, cy, kCol, 1.6);
      ctx.fillStyle = kCol;
      ctx.beginPath();
      ctx.arc(cx, cy, 1.7, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const prefs = state.crosshairPrefs;
      const chColor = prefs.color || '#00D2FF';
      const chThick = clamp(prefs.thickness || 2, 1.5, 4);
      const tac = clamp(state.viewModel.tacticalStanceAlpha ?? 0, 0, 1);
      const spread = prefs.dynamicSpread
        ? Math.max(lerp(7, 4.5, ads), state.crosshairSpreadPx * 0.85)
        : lerp(7, 4.8, ads);
      const prongLen = lerp(9, 5.8, ads);

      // Smoothly fade hip-fire crosshair out once aiming through the 3D optic window, sniper scope, or canted tactical stance
      const opticAdsAlpha = !scopedWeapon ? clamp((ads - 0.3) / 0.45, 0, 1) : 0;
      const baseAlpha =
        lerp(1.0, 0.0, opticAdsAlpha) *
        (1 - clamp((ads - 0.45) / 0.14, 0, 1) * (scopedWeapon ? 1 : 0)) *
        (1 - tac * 0.92);
      if (baseAlpha > 0.04) {
        ctx.save();
        ctx.globalAlpha = baseAlpha;

        if (prefs.shape === 'cross') {
          drawCrispHairline(cx - spread - prongLen, cy, cx - spread, cy, chColor, chThick);
          drawCrispHairline(cx + spread, cy, cx + spread + prongLen, cy, chColor, chThick);
          drawCrispHairline(cx, cy - spread - prongLen, cx, cy - spread, chColor, chThick);
          drawCrispHairline(cx, cy + spread, cx, cy + spread + prongLen, chColor, chThick);
        } else if (prefs.shape === 'dot') {
          const dotR = Math.max(2.1, chThick * 1.15);
          ctx.fillStyle = outlineBacking;
          ctx.beginPath();
          ctx.arc(cx, cy, dotR + 1.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = chColor;
          ctx.beginPath();
          ctx.arc(cx, cy, dotR, 0, Math.PI * 2);
          ctx.fill();
          if (prefs.dynamicSpread && spread > 8.5) {
            ctx.strokeStyle = hexToRgba(chColor, 0.45);
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.arc(cx, cy, spread, 0, Math.PI * 2);
            ctx.stroke();
          }
        } else if (prefs.shape === 'diamond') {
          const dr = spread + 4.5;
          ctx.beginPath();
          ctx.moveTo(cx, cy - dr);
          ctx.lineTo(cx + dr, cy);
          ctx.lineTo(cx, cy + dr);
          ctx.lineTo(cx - dr, cy);
          ctx.closePath();
          ctx.strokeStyle = outlineBacking;
          ctx.lineWidth = chThick + 1.6;
          ctx.stroke();
          ctx.strokeStyle = chColor;
          ctx.lineWidth = chThick;
          ctx.stroke();
        } else {
          // 'bracket': sleek sci-fi tactical [  ] reticle brackets
          const bx = spread + 4.5;
          const bh = lerp(8.5, 6.2, ads);
          const lip = 4.6;
          const strokeBrackets = (col: string, lw: number) => {
            ctx.strokeStyle = col;
            ctx.lineWidth = lw;
            ctx.beginPath();
            ctx.moveTo(cx - bx + lip, cy - bh);
            ctx.lineTo(cx - bx, cy - bh);
            ctx.lineTo(cx - bx, cy + bh);
            ctx.lineTo(cx - bx + lip, cy + bh);
            ctx.moveTo(cx + bx - lip, cy - bh);
            ctx.lineTo(cx + bx, cy - bh);
            ctx.lineTo(cx + bx, cy + bh);
            ctx.lineTo(cx + bx - lip, cy + bh);
            ctx.stroke();
          };
          strokeBrackets(outlineBacking, chThick + 1.6);
          strokeBrackets(chColor, chThick);
        }

        // Optional crisp center dot (never doubles up when shape === 'dot')
        if (prefs.centerDot && prefs.shape !== 'dot') {
          const cDotR = Math.max(1.4, chThick * 0.62);
          ctx.fillStyle = outlineBacking;
          ctx.beginPath();
          ctx.arc(cx, cy, cDotR + 0.9, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = ads > 0.5 ? '#FFB900' : chColor;
          ctx.beginPath();
          ctx.arc(cx, cy, cDotR, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 7b. Projected 3D Optic ADS Sight Reticle (inside physical Reflex / Vault holo window or atop Iron front blade!)
      if (opticAdsAlpha > 0.04 && state.activeWeapon && tac < 0.35) {
        const activeW = state.activeWeapon;
        const opticA = opticAdsAlpha * (1 - tac / 0.35);
        ctx.save();
        ctx.globalAlpha = opticA;
        if (activeW.optic === 'reflex') {
          // Crisp illuminated Red-Dot reflex reticle centered inside the 3D reflex window
          const dotCol = '#FF3352';
          ctx.strokeStyle = 'rgba(255, 68, 96, 0.58)';
          ctx.lineWidth = 1.4;
          const ringR = 11.5;
          const tick = 3.2;
          ctx.beginPath();
          ctx.moveTo(cx - ringR - tick, cy);
          ctx.lineTo(cx - ringR, cy);
          ctx.moveTo(cx + ringR, cy);
          ctx.lineTo(cx + ringR + tick, cy);
          ctx.moveTo(cx, cy - ringR - tick);
          ctx.lineTo(cx, cy - ringR);
          ctx.moveTo(cx, cy + ringR);
          ctx.lineTo(cx, cy + ringR + tick);
          ctx.stroke();

          ctx.fillStyle = 'rgba(255, 51, 82, 0.32)';
          ctx.beginPath();
          ctx.arc(cx, cy, 5.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = dotCol;
          ctx.beginPath();
          ctx.arc(cx, cy, 2.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FFF2F4';
          ctx.beginPath();
          ctx.arc(cx, cy, 0.95, 0, Math.PI * 2);
          ctx.fill();
        } else if (activeW.optic === 'vault') {
          // Sleek Vault Resonance holographic diamond reticle projected between the twin 3D emitter hoops
          const holoCol = activeW.element === 'kinetic' ? '#FFB900' : ELEMENT_TABLE[activeW.element].hex;
          const r = 10.5;
          const gap = 5.2;
          ctx.strokeStyle = hexToRgba(holoCol, 0.72);
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(cx - r, cy - 3.5);
          ctx.lineTo(cx - gap, cy);
          ctx.lineTo(cx - r, cy + 3.5);
          ctx.moveTo(cx + r, cy - 3.5);
          ctx.lineTo(cx + gap, cy);
          ctx.lineTo(cx + r, cy + 3.5);
          ctx.stroke();

          ctx.fillStyle = hexToRgba(holoCol, 0.3);
          ctx.beginPath();
          ctx.arc(cx, cy, 4.6, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = holoCol;
          ctx.beginPath();
          ctx.arc(cx, cy, 2.0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(cx, cy, 0.85, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Combat Iron Sights: razor-clean micro aiming pinpoint resting right atop the 3D tritium front post
          const ironCol = activeW.element === 'kinetic' ? '#22FF8A' : ELEMENT_TABLE[activeW.element].hex;
          ctx.fillStyle = outlineBacking;
          ctx.beginPath();
          ctx.arc(cx, cy, 2.4, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = ironCol;
          ctx.beginPath();
          ctx.arc(cx, cy, 1.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // V12.3 45° Canted Tactical Stance Reticle + Glowing Emerald Laser Pinpoint
      if (tac > 0.04) {
        ctx.save();
        ctx.globalAlpha = clamp(tac * 1.15, 0, 1);
        const tacGap = clamp(
          prefs.dynamicSpread ? Math.max(5.2, state.crosshairSpreadPx * 0.62) : 5.6,
          4.8,
          18
        );
        const tacLen = lerp(8.2, 6.6, tac);
        const diag = Math.SQRT1_2;
        const tacCol = state.laserHitEnemy ? '#8BFFCA' : '#22E58A';
        const tacW = clamp(chThick * 0.92, 1.6, 3.0);
        // 4 crisp 45-degree canted tactical ticks echoing the tilted rifle & laser convergence
        drawCrispHairline(
          cx - (tacGap + tacLen) * diag,
          cy - (tacGap + tacLen) * diag,
          cx - tacGap * diag,
          cy - tacGap * diag,
          tacCol,
          tacW
        );
        drawCrispHairline(
          cx + tacGap * diag,
          cy - tacGap * diag,
          cx + (tacGap + tacLen) * diag,
          cy - (tacGap + tacLen) * diag,
          tacCol,
          tacW
        );
        drawCrispHairline(
          cx - (tacGap + tacLen) * diag,
          cy + (tacGap + tacLen) * diag,
          cx - tacGap * diag,
          cy + tacGap * diag,
          tacCol,
          tacW
        );
        drawCrispHairline(
          cx + tacGap * diag,
          cy + tacGap * diag,
          cx + (tacGap + tacLen) * diag,
          cy + (tacGap + tacLen) * diag,
          tacCol,
          tacW
        );

        // Glowing emerald laser center dot (brightens when laser touches an enemy!)
        const laserDotR = state.laserHitEnemy ? 2.5 : 2.0;
        ctx.fillStyle = state.laserHitEnemy ? 'rgba(34, 229, 138, 0.42)' : 'rgba(34, 229, 138, 0.28)';
        ctx.beginPath();
        ctx.arc(cx, cy, laserDotR + 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = outlineBacking;
        ctx.beginPath();
        ctx.arc(cx, cy, laserDotR + 0.9, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = state.laserHitEnemy ? '#D8FFF0' : '#22FF8A';
        ctx.beginPath();
        ctx.arc(cx, cy, laserDotR, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Reload progress ring + Zero-Penalty Perfect Active Reload sweet-spot zone around center reticle
      const ar = state.activeReload;
      if (state.reloading) {
        const pct = clamp(ar.progress > 0 ? ar.progress : state.reloadPct / 100, 0, 1);
        const rRing = 20;
        const showSweet = ar.active && !ar.attempted;
        const inSweet = showSweet && pct >= ar.sweetMin && pct <= ar.sweetMax;
        ctx.save();

        // Subtle dark backing track ring
        ctx.strokeStyle = 'rgba(5, 6, 8, 0.45)';
        ctx.lineWidth = 4.2;
        ctx.beginPath();
        ctx.arc(cx, cy, rRing, 0, Math.PI * 2);
        ctx.stroke();

        // Golden Perfect Active Reload sweet-spot arc + crisp start/end tick markers
        if (showSweet) {
          const aMin = -Math.PI * 0.5 + Math.PI * 2 * ar.sweetMin;
          const aMax = -Math.PI * 0.5 + Math.PI * 2 * ar.sweetMax;
          const pulse = inSweet ? 0.5 + 0.5 * Math.sin(state.elapsed * 26) : 0;

          ctx.strokeStyle = ink;
          ctx.lineWidth = inSweet ? 7.6 : 6.2;
          ctx.beginPath();
          ctx.arc(cx, cy, rRing, aMin, aMax);
          ctx.stroke();

          ctx.strokeStyle = inSweet ? (pulse > 0.5 ? '#FFF5B8' : '#00FFAA') : '#FFE066';
          ctx.lineWidth = inSweet ? 4.4 : 3.2;
          ctx.beginPath();
          ctx.arc(cx, cy, rRing, aMin, aMax);
          ctx.stroke();

          // Crisp radial tick marks at sweet-spot boundaries
          ctx.strokeStyle = ink;
          ctx.lineWidth = 2.6;
          for (const aTick of [aMin, aMax]) {
            ctx.beginPath();
            ctx.moveTo(cx + Math.cos(aTick) * (rRing - 3.6), cy + Math.sin(aTick) * (rRing - 3.6));
            ctx.lineTo(cx + Math.cos(aTick) * (rRing + 3.6), cy + Math.sin(aTick) * (rRing + 3.6));
            ctx.stroke();
          }
          ctx.strokeStyle = inSweet ? '#00FFAA' : '#FFF5B8';
          ctx.lineWidth = 1.3;
          for (const aTick of [aMin, aMax]) {
            ctx.beginPath();
            ctx.moveTo(cx + Math.cos(aTick) * (rRing - 3.0), cy + Math.sin(aTick) * (rRing - 3.0));
            ctx.lineTo(cx + Math.cos(aTick) * (rRing + 3.0), cy + Math.sin(aTick) * (rRing + 3.0));
            ctx.stroke();
          }
        }

        // Reload sweep progress arc
        const aCur = -Math.PI * 0.5 + Math.PI * 2 * pct;
        ctx.strokeStyle = 'rgba(5, 6, 8, 0.72)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(cx, cy, rRing, -Math.PI * 0.5, aCur);
        ctx.stroke();
        ctx.strokeStyle = inSweet ? '#00FFAA' : '#FFB900';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(cx, cy, rRing, -Math.PI * 0.5, aCur);
        ctx.stroke();

        // Compact [R] cue below reticle when approaching or inside the sweet spot
        if (showSweet && pct >= 0.12) {
          setFont(`900 10px ${FONT_FAMILY}`);
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.lineWidth = 2.8;
          ctx.strokeStyle = ink;
          ctx.strokeText('[R]', cx, cy + 30);
          ctx.fillStyle = inSweet ? '#00FFAA' : '#FFE066';
          ctx.fillText('[R]', cx, cy + 30);
        }
        ctx.restore();
        resetFontCache();
      }

      // Crisp Perfect Reload / Coin Instant-Reload pop callout
      if (!state.reloading && ar.perfectFlashTimer > 0) {
        const pf = clamp(ar.perfectFlashTimer / 0.9, 0, 1);
        const pop = lerp(1.0, 1.24, clamp(pf * 1.4, 0, 1));
        setFont(`900 12.5px ${FONT_FAMILY}`);
        ctx.save();
        ctx.globalAlpha = clamp(pf * 1.8, 0, 1);
        ctx.translate(cx, cy + 38);
        ctx.scale(pop, pop);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 3.2;
        ctx.strokeStyle = ink;
        ctx.strokeText('⚡ 完美换弹 · 满弹增伤!', 0, 0);
        ctx.fillStyle = '#FFD700';
        ctx.fillText('⚡ 完美换弹 · 满弹增伤!', 0, 0);
        ctx.restore();
      }
    }

    // 7b. VEX Phase Hunt Rotating Outer Sniper Reticle Ring around Center Crosshair
    if (state.timeWarpAlpha > 0.02) {
      const tw = clamp(state.timeWarpAlpha, 0, 1);
      ctx.save();
      ctx.globalAlpha = tw * 0.88;
      ctx.translate(cx, cy);
      ctx.save();
      ctx.rotate(state.elapsed * 1.35);
      ctx.setLineDash([12, 8]);
      ctx.strokeStyle = ink;
      ctx.lineWidth = 3.6;
      ctx.beginPath();
      ctx.arc(0, 0, 44, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#00E5FF';
      ctx.lineWidth = 1.7;
      ctx.stroke();
      ctx.restore();

      // Counter-rotating violet-gold inner timing arcs
      ctx.save();
      ctx.rotate(-state.elapsed * 2.1);
      ctx.strokeStyle = '#C084FC';
      ctx.lineWidth = 1.8;
      for (let k = 0; k < 4; k++) {
        const a0 = k * (Math.PI * 0.5) + 0.2;
        ctx.beginPath();
        ctx.arc(0, 0, 34, a0, a0 + 0.48);
        ctx.stroke();
      }
      ctx.restore();
      ctx.restore();
    }

    // 7c. TITAN Kairos Aegis Golden Outer Hex Ring + `AMP +45%` Micro-Tag
    if (state.ampCrosshairActive) {
      const hexR = 25 + Math.sin(state.elapsed * 14) * 1.4;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 - Math.PI / 6;
        const hx = Math.cos(a) * hexR;
        const hy = Math.sin(a) * hexR;
        if (i === 0) ctx.moveTo(hx, hy);
        else ctx.lineTo(hx, hy);
      }
      ctx.closePath();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 4.2;
      ctx.stroke();
      ctx.strokeStyle = '#FFB900';
      ctx.lineWidth = 2.2;
      ctx.stroke();

      // Crisp `AMP +45%` comic micro-tag above hex ring
      setFont(`900 10.5px ${FONT_FAMILY}`);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.lineWidth = 3.0;
      ctx.strokeStyle = ink;
      ctx.strokeText('AMP +45%', 0, -hexR - 5);
      ctx.fillStyle = '#FFE066';
      ctx.fillText('AMP +45%', 0, -hexR - 5);
      ctx.restore();
      resetFontCache();
    }

    // 7d. V9.1 ROBOBEAT Optional 120 BPM Symmetric Converging Rhythm Pulse Bars + Flow Lock + ON-BEAT Micro-Flash
    if (state.rhythmMode) {
      const beatP = clamp(state.beatPhase, 0, 1);
      const onWin = state.beatOnWindow;
      const inFlow = state.beatFlowActive;
      const distX = lerp(110, 28, beatP);
      const enterA = clamp(beatP / 0.14, 0, 1);
      const gateHalfH = onWin ? 12 : inFlow ? 10.5 : 8.5;
      const barHalfH = onWin ? 10.5 : inFlow ? 8.8 : 7.5;

      ctx.save();
      // Subtle symmetric horizontal guide rails flanking crosshair (±28px .. ±112px)
      ctx.strokeStyle = inFlow
        ? onWin
          ? 'rgba(255, 224, 80, 0.72)'
          : 'rgba(255, 196, 0, 0.48)'
        : onWin
          ? 'rgba(255, 215, 0, 0.34)'
          : isLight
            ? 'rgba(18, 22, 30, 0.24)'
            : 'rgba(0, 210, 255, 0.24)';
      ctx.lineWidth = inFlow ? 2.1 : 1.4;
      ctx.beginPath();
      ctx.moveTo(cx - 112, cy);
      ctx.lineTo(cx - 28, cy);
      ctx.moveTo(cx + 28, cy);
      ctx.lineTo(cx + 112, cy);
      ctx.stroke();

      // Target beat anchor gate ticks at ±28px (flare gold inside beatOnWindow or while Flow Locked!)
      const gateCol = onWin ? '#FFD700' : inFlow ? '#FFB900' : isLight ? '#007DA8' : '#00D2FF';
      const gateLw = onWin ? 3.0 : inFlow ? 2.4 : 1.7;
      for (const side of [-1, 1] as const) {
        const gx = cx + side * 28;
        ctx.strokeStyle = ink;
        ctx.lineWidth = gateLw + 2.0;
        ctx.beginPath();
        ctx.moveTo(gx, cy - gateHalfH);
        ctx.lineTo(gx, cy + gateHalfH);
        ctx.stroke();
        ctx.strokeStyle = gateCol;
        ctx.lineWidth = gateLw;
        ctx.beginPath();
        ctx.moveTo(gx, cy - gateHalfH);
        ctx.lineTo(gx, cy + gateHalfH);
        ctx.stroke();
      }

      // Post-beat golden gate resonance glow during beatPhase <= 0.23 grace window
      if (beatP <= 0.23) {
        const resT = 1 - beatP / 0.23;
        ctx.save();
        ctx.globalAlpha = resT * 0.82;
        ctx.strokeStyle = '#FFF3A8';
        ctx.lineWidth = 2.4;
        for (const side of [-1, 1] as const) {
          const rx = cx + side * (28 - resT * 3.5);
          ctx.beginPath();
          ctx.moveTo(rx, cy - 13 * resT - 5);
          ctx.lineTo(rx, cy + 13 * resT + 5);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Symmetric converging vertical beat pulse bars traveling from ±110px -> ±28px
      const barCol = onWin ? '#FFD700' : inFlow ? '#FFCA28' : '#00E5FF';
      const barW = onWin ? 4.4 : inFlow ? 3.6 : 3.2;
      ctx.save();
      ctx.globalAlpha = clamp(enterA * (onWin || inFlow ? 1.0 : 0.88), 0, 1);
      for (const side of [-1, 1] as const) {
        const bx = cx + side * distX;
        ctx.fillStyle = ink;
        ctx.fillRect(bx - barW * 0.5 - 1.2, cy - barHalfH - 1.2, barW + 2.4, barHalfH * 2 + 2.4);
        ctx.fillStyle = barCol;
        ctx.fillRect(bx - barW * 0.5, cy - barHalfH, barW, barHalfH * 2);
        if (onWin || inFlow) {
          ctx.fillStyle = '#FFFCE0';
          ctx.fillRect(bx - 0.8, cy - barHalfH + 1, 1.6, barHalfH * 2 - 2);
        }
      }
      ctx.restore();

      // Compact `⚡ 锁流 ×N` / `🎵 ON-BEAT ×N` micro-flash below crosshair
      const beatY = state.activeReload.perfectFlashTimer > 0 ? cy + 56 : cy + 36;
      if (state.beatHitFlashTimer > 0.005 || inFlow) {
        const bfT = state.beatHitFlashTimer > 0.005 ? clamp(state.beatHitFlashTimer / 0.28, 0, 1) : 0;
        const pop = 1 + Math.pow(bfT, 1.8) * 0.26;
        const streakCount = Math.max(1, state.beatStreak);
        const beatLabel =
          bfT > 0.01
            ? inFlow
              ? `⚡ 重拍金弹 ×${streakCount}`
              : `🎵 ON-BEAT ×${streakCount}`
            : `⚡ 扫射锁流 ×${streakCount}`;

        setFont(`900 12.5px ${FONT_FAMILY}`);
        ctx.save();
        ctx.globalAlpha = bfT > 0.01 ? clamp(bfT * 1.9, 0, 1) : 0.88;
        ctx.translate(cx, beatY);
        ctx.scale(pop, pop);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineJoin = 'round';
        ctx.lineWidth = 3.4;
        ctx.strokeStyle = ink;
        ctx.strokeText(beatLabel, 0, 0);
        ctx.fillStyle = streakCount >= 4 ? '#00F0FF' : '#FFD700';
        ctx.fillText(beatLabel, 0, 0);
        ctx.restore();
      }
      ctx.restore();
      resetFontCache();
    }

    // 5-Tier Elastic Comic Hitmarker: Material Normal -> Gold Crit + Dots -> Double Gold-Red Headshot -> Shatter < > -> Bold Crimson Double-Slash Kill!
    if (state.hitMarkerTimer > 0) {
      const t = clamp(state.hitMarkerTimer / Math.max(0.01, state.hitMarkerMaxTimer || 0.14), 0, 1);
      const popScale = 1 + Math.pow(t, 2.2) * 0.55;
      const hmAlpha = t < 0.25 ? clamp(t / 0.25, 0, 1) : 1;

      ctx.save();
      ctx.globalAlpha = hmAlpha;

      if (state.hitMarkerKill) {
        // Tier 5: Bold crimson double-slash X with snappy elastic pop + shock ring
        const inner = 5.0 * popScale;
        const outer = 16.5 * popScale;
        drawCrispHairline(cx - outer, cy - outer, cx - inner, cy - inner, '#FF2E3B', 3.1);
        drawCrispHairline(cx + outer, cy - outer, cx + inner, cy - inner, '#FF2E3B', 3.1);
        drawCrispHairline(cx - outer, cy + outer, cx - inner, cy + inner, '#FF2E3B', 3.1);
        drawCrispHairline(cx + outer, cy + outer, cx + inner, cy + inner, '#FF2E3B', 3.1);

        // Parallel comic double-slash secondary cuts
        const sIn = (inner + 2.5);
        const sOut = (outer - 1.5);
        const off = 3.2;
        drawCrispHairline(cx - sOut, cy - sOut + off, cx - sIn, cy - sIn + off, '#FF6B6B', 1.3);
        drawCrispHairline(cx + sOut, cy - sOut + off, cx + sIn, cy - sIn + off, '#FF6B6B', 1.3);
        drawCrispHairline(cx - sOut, cy + sOut - off, cx - sIn, cy + sIn - off, '#FF6B6B', 1.3);
        drawCrispHairline(cx + sOut, cy + sOut - off, cx + sIn, cy + sIn - off, '#FF6B6B', 1.3);

        // Hot core highlight inside kill X (gold on headshot kill, warm white otherwise)
        const coreCol = state.hitMarkerHeadshot ? '#FFE066' : '#FFF4E0';
        drawCrispHairline(cx - outer * 0.85, cy - outer * 0.85, cx - inner, cy - inner, coreCol, 1.1);
        drawCrispHairline(cx + outer * 0.85, cy - outer * 0.85, cx + inner, cy - inner, coreCol, 1.1);
        drawCrispHairline(cx - outer * 0.85, cy + outer * 0.85, cx - inner, cy + inner, coreCol, 1.1);
        drawCrispHairline(cx + outer * 0.85, cy + outer * 0.85, cx + inner, cy + inner, coreCol, 1.1);

        ctx.strokeStyle = `rgba(255, 46, 59, ${t * 0.88})`;
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.arc(cx, cy, lerp(24, 10.5, t), 0, Math.PI * 2);
        ctx.stroke();
        if (state.hitMarkerHeadshot) {
          ctx.strokeStyle = `rgba(255, 224, 102, ${t * 0.92})`;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(cx, cy, lerp(16, 7.5, t), 0, Math.PI * 2);
          ctx.stroke();
        }
      } else if (state.hitMarkerHeadshot) {
        // Tier 3: Double-layered gold-red flaring X + expanding bright golden center impact ring
        const inner = 4.6 * popScale;
        const outerRed = 15.6 * popScale;
        const outerGold = 13.8 * popScale;
        drawCrispHairline(cx - outerRed, cy - outerRed, cx - inner, cy - inner, '#FF4D3B', 3.0);
        drawCrispHairline(cx + outerRed, cy - outerRed, cx + inner, cy - inner, '#FF4D3B', 3.0);
        drawCrispHairline(cx - outerRed, cy + outerRed, cx - inner, cy + inner, '#FF4D3B', 3.0);
        drawCrispHairline(cx + outerRed, cy + outerRed, cx + inner, cy + inner, '#FF4D3B', 3.0);

        drawCrispHairline(cx - outerGold, cy - outerGold, cx - inner, cy - inner, '#FFE066', 1.7);
        drawCrispHairline(cx + outerGold, cy - outerGold, cx + inner, cy - inner, '#FFE066', 1.7);
        drawCrispHairline(cx - outerGold, cy + outerGold, cx - inner, cy + inner, '#FFE066', 1.7);
        drawCrispHairline(cx + outerGold, cy + outerGold, cx + inner, cy + inner, '#FFE066', 1.7);

        ctx.strokeStyle = `rgba(255, 224, 102, ${0.88 * t})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(cx, cy, lerp(14.5, 7.0, t), 0, Math.PI * 2);
        ctx.stroke();
      } else if (state.hitMarkerCrit) {
        // Tier 2: Thicker bright gold X + 4 outer accent micro-dots
        const inner = 4.6 * popScale;
        const outer = 12.2 * popScale;
        drawCrispHairline(cx - outer, cy - outer, cx - inner, cy - inner, '#FFB900', 2.3);
        drawCrispHairline(cx + outer, cy - outer, cx + inner, cy - inner, '#FFB900', 2.3);
        drawCrispHairline(cx - outer, cy + outer, cx - inner, cy + inner, '#FFB900', 2.3);
        drawCrispHairline(cx + outer, cy + outer, cx + inner, cy + inner, '#FFB900', 2.3);

        const dotD = outer + 4.0;
        const dotCoords: Array<[number, number]> = [
          [cx - dotD, cy - dotD],
          [cx + dotD, cy - dotD],
          [cx - dotD, cy + dotD],
          [cx + dotD, cy + dotD],
        ];
        for (const [dx, dy] of dotCoords) {
          ctx.fillStyle = ink;
          ctx.beginPath();
          ctx.arc(dx, dy, 2.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FFE87A';
          ctx.beginPath();
          ctx.arc(dx, dy, 1.6, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        // Tier 1: Crisp material-tinted short X (shield cyan / armor gold / flesh warm-white)
        const layerCol =
          state.hitMarkerLayer === 'shield'
            ? '#00E5FF'
            : state.hitMarkerLayer === 'armor'
              ? '#F4D03F'
              : '#FFF8F0';
        const inner = 4.5 * popScale;
        const outer = 10.2 * popScale;
        drawCrispHairline(cx - outer, cy - outer, cx - inner, cy - inner, layerCol, 1.8);
        drawCrispHairline(cx + outer, cy - outer, cx + inner, cy - inner, layerCol, 1.8);
        drawCrispHairline(cx - outer, cy + outer, cx - inner, cy + inner, layerCol, 1.8);
        drawCrispHairline(cx + outer, cy + outer, cx + inner, cy + inner, layerCol, 1.8);
      }

      // Tier 4: Shield / Armor Break outward-exploding chevron shatter brackets (< >)
      if (state.hitMarkerBreak) {
        const bCol = state.hitMarkerBreak === 'shield' ? '#00E5FF' : '#FFB900';
        const br = lerp(16.5, 28.5, 1 - t);
        const wingX = 5.2;
        const wingY = 6.8;
        // Left outward shatter chevron <
        drawCrispHairline(cx - br + wingX, cy - wingY, cx - br, cy, bCol, 2.1);
        drawCrispHairline(cx - br, cy, cx - br + wingX, cy + wingY, bCol, 2.1);
        // Right outward shatter chevron >
        drawCrispHairline(cx + br - wingX, cy - wingY, cx + br, cy, bCol, 2.1);
        drawCrispHairline(cx + br, cy, cx + br - wingX, cy + wingY, bCol, 2.1);
      }
      ctx.restore();
    }

    // 8. V11.1 Compact Mid-Right Style Rank Badge (hidden when idle D/0, zero scrolling feed spam!)
    renderStyleRankMeter(ctx, state, cssW, cssH, isLight, ink, setFont);
    resetFontCache();

    // 8b. Subtle SUPERHOT Slow-Mo Indicator (removed redundant top compass & duplicate speedrun timer box!)
    if (state.bulletTimeMode && state.worldTimeScale < 0.45) {
      const timePct = Math.max(1, Math.round(state.worldTimeScale * 100));
      const btTxt = `⏱ ${timePct}%`;
      const rhythmFlashBusy = state.rhythmMode && (state.beatHitFlashTimer > 0.005 || state.beatFlowActive);
      const btY = rhythmFlashBusy ? cy + 74 : cy + 56;
      setFont(`900 10.5px ${FONT_FAMILY}`);
      ctx.save();
      ctx.globalAlpha = 0.85;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 2.8;
      ctx.strokeStyle = ink;
      ctx.strokeText(btTxt, cx, btY);
      ctx.fillStyle = '#FF5C77';
      ctx.fillText(btTxt, cx, btY);
      ctx.restore();
    }

    // V10 Speedrun Neon-White Discard Skill Action Flash (`🚀 爆裂升空!` / `⚡ 幻影突刺!` / `☄ 流星砸地!`)
    if (state.gameMode === 'speedrun' && state.discardFlashTimer > 0.005 && state.lastDiscardSkill) {
      const dfT = clamp(state.discardFlashTimer / 0.45, 0, 1);
      const pop = 1 + Math.pow(dfT, 1.6) * 0.34;
      const firedSkill = state.lastDiscardSkill;
      const skMeta = DISCARD_SKILL_META[firedSkill];
      const flashLabel =
        firedSkill === 'blast-jump'
          ? '🚀 爆裂升空!'
          : firedSkill === 'phantom-dash'
            ? '⚡ 幻影突刺!'
            : '☄ 流星砸地!';

      setFont(`900 18px ${FONT_FAMILY}`);
      ctx.save();
      ctx.globalAlpha = clamp(dfT * 1.9, 0, 1);
      // Matching colored outer kinetic burst ring
      ctx.strokeStyle = hexToRgba(skMeta.hex, 0.56 * dfT);
      ctx.lineWidth = 4.5 * dfT + 1;
      ctx.strokeRect(4, 4, cssW - 8, cssH - 8);

      // Punchy skewed comic action pop right above crosshair
      ctx.translate(cx, cy - 68);
      ctx.scale(pop, pop);
      ctx.transform(1, 0, -0.14, 1, 0, 0);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 4.5;
      ctx.strokeStyle = ink;
      ctx.strokeText(flashLabel, 0, 0);
      ctx.fillStyle = skMeta.hex;
      ctx.fillText(flashLabel, 0, 0);
      ctx.restore();
    }
    // V13 Kinetic Vault Kick shock-arc flash & Vertical Tower rising lava heat glow
    if (state.kickAnimAlpha > 0.02) {
      const ka = clamp(state.kickAnimAlpha, 0, 1);
      ctx.save();
      ctx.globalAlpha = ka * 0.65;
      ctx.strokeStyle = '#FFB900';
      ctx.lineWidth = 3.5 + ka * 4;
      ctx.beginPath();
      ctx.arc(cx, cy + cssH * 0.12, Math.min(cssW, cssH) * (0.24 + (1 - ka) * 0.14), Math.PI * 1.18, Math.PI * 1.82);
      ctx.stroke();
      ctx.restore();
    }

    if (state.towerLavaActive) {
      const gap = state.playerY - state.towerLavaY;
      if (gap < 9) {
        const heat = clamp((9 - gap) / 9, 0, 1);
        const grad = ctx.createLinearGradient(0, cssH * 0.65, 0, cssH);
        grad.addColorStop(0, 'rgba(255, 72, 18, 0)');
        grad.addColorStop(1, `rgba(255, 62, 16, ${(0.18 + heat * 0.42).toFixed(3)})`);
        ctx.save();
        ctx.fillStyle = grad;
        ctx.fillRect(0, cssH * 0.65, cssW, cssH * 0.35);
        ctx.restore();
      }
    }
  }

  // 9. Enlarged Rotating ECHO-4 Tactical Minimap Radar (top-left corner; Shield/HP docks bottom-left on desktop or beside radar on touch)
  renderRadar(ctx, state, cssW, isLight, ink);
}

function renderStyleRankMeter(
  ctx: CanvasRenderingContext2D,
  state: RenderFrameState,
  cssW: number,
  cssH: number,
  isLight: boolean,
  ink: string,
  setFont: (f: string) => void
): void {
  const rank = state.styleRank;
  const fillFrac = clamp(state.styleMeterPct, 0, 1);
  // V11.1 Auto-hide completely when idle at Rank D with empty meter so screen stays spotless!
  if (rank === 'D' && fillFrac < 0.02) return;

  const isNarrow = cssW <= 900;
  const meta = STYLE_RANK_META[rank];
  const meterW = isNarrow ? 68 : 88;
  const rightX = cssW - (isNarrow ? 12 : 18);
  const topY = isNarrow
    ? clamp(cssH * 0.3, 168, Math.max(168, cssH - 220))
    : clamp(cssH * 0.25, 118, Math.max(118, cssH - 240));
  const popScale = 1 + clamp(state.styleRankPop, 0, 1) * 0.3;

  ctx.save();
  ctx.globalAlpha = 0.92;

  const baseFontSize = isNarrow ? (rank.length >= 3 ? 22 : 26) : rank.length >= 3 ? 28 : 34;
  setFont(`900 ${baseFontSize}px ${FONT_FAMILY}`);
  ctx.save();
  ctx.translate(rightX - 6, topY + 18);
  ctx.scale(popScale, popScale);
  ctx.transform(1, 0, -0.16, 1, 0, 0);
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = isNarrow ? 4 : 5;
  ctx.strokeStyle = ink;
  ctx.strokeText(rank, 0, 0);
  ctx.fillStyle = meta.color;
  ctx.fillText(rank, 0, 0);
  ctx.restore();

  // Slim glowing meter bar
  const barH = 6;
  const barX = rightX - meterW;
  const barY = topY + 38;
  ctx.save();
  ctx.translate(barX, barY);
  ctx.transform(1, 0, -0.18, 1, 0, 0);
  ctx.fillStyle = isLight ? 'rgba(20, 26, 36, 0.78)' : 'rgba(12, 16, 24, 0.82)';
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1.6;
  ctx.fillRect(0, 0, meterW, barH);
  ctx.fillStyle = meta.color;
  ctx.fillRect(1, 1, Math.max(0, (meterW - 2) * fillFrac), barH - 2);
  ctx.strokeRect(0, 0, meterW, barH);
  ctx.restore();

  if (state.styleDamageMult > 1) {
    const dmgPct = Math.round((state.styleDamageMult - 1) * 100);
    setFont(`900 10px ${FONT_FAMILY}`);
    ctx.save();
    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = ink;
    const buffText = `⚔+${dmgPct}%`;
    ctx.strokeText(buffText, rightX, barY + 10);
    ctx.fillStyle = isLight && rank === 'A' ? '#B86200' : meta.color;
    ctx.fillText(buffText, rightX, barY + 10);
    ctx.restore();
  }

  ctx.restore();
}

function renderRadar(
  ctx: CanvasRenderingContext2D,
  state: RenderFrameState,
  cssW: number,
  isLight: boolean,
  ink: string
): void {
  const isCompact = cssW <= 560;
  const isNarrow = cssW <= 900;
  const size = isCompact ? 92 : isNarrow ? 116 : 162;
  const uiScale = size / 110;
  const rx = isNarrow ? 10 : 14;
  const ry = isNarrow ? 8 : 12;
  const rcx = rx + size * 0.5;
  const rcy = ry + size * 0.5;
  const radius = size * 0.46;
  const arenaCfg = getArenaConfig(state.arenaId);
  const arenaBounds = getArenaBounds(arenaCfg);
  const maxSpan = Math.max(arenaBounds.maxX - arenaBounds.minX, arenaBounds.maxZ - arenaBounds.minZ);
  const radarRange =
    state.arenaId === 'sky-islands'
      ? 68
      : state.arenaId === 'horde-bonk'
        ? 46
        : maxSpan <= 66
          ? 36
          : 54;

  ctx.save();
  ctx.fillStyle = isLight ? 'rgba(216, 224, 235, 0.90)' : 'rgba(13, 17, 26, 0.78)';
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(rcx, rcy, radius + 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Outer tactical rim highlight
  ctx.strokeStyle = isLight ? 'rgba(18, 22, 32, 0.22)' : 'rgba(0, 210, 255, 0.28)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(rcx, rcy, radius + 0.5, 0, Math.PI * 2);
  ctx.stroke();

  ctx.save();
  ctx.beginPath();
  ctx.arc(rcx, rcy, radius, 0, Math.PI * 2);
  ctx.clip();

  // Concentric range rings & subtle axis hairlines for clearer spatial reading
  ctx.strokeStyle = isLight ? 'rgba(18, 22, 32, 0.20)' : 'rgba(0, 210, 255, 0.14)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(rcx, rcy, radius * 0.5, 0, Math.PI * 2);
  ctx.moveTo(rcx - radius, rcy);
  ctx.lineTo(rcx + radius, rcy);
  ctx.moveTo(rcx, rcy - radius);
  ctx.lineTo(rcx, rcy + radius);
  ctx.stroke();

  // Subtle forward sight cone
  ctx.fillStyle = isLight ? 'rgba(0, 125, 168, 0.08)' : 'rgba(0, 210, 255, 0.08)';
  ctx.beginPath();
  ctx.moveTo(rcx, rcy);
  ctx.arc(rcx, rcy, radius, -Math.PI * 0.5 - 0.52, -Math.PI * 0.5 + 0.52);
  ctx.closePath();
  ctx.fill();

  const cosY = Math.cos(state.yaw);
  const sinY = Math.sin(state.yaw);
  const toRadar = (wx: number, wz: number): [number, number] => {
    const dx = wx - state.playerX;
    const dz = wz - state.playerZ;
    const rxLocal = dx * cosY + dz * sinY;
    const fwdLocal = dx * sinY - dz * cosY;
    const scale = radius / radarRange;
    return [rcx + rxLocal * scale, rcy - fwdLocal * scale];
  };

  // Clean rotated arena platform silhouettes (single batched path + fill call!)
  const arenaBoxes = arenaCfg.boxes;
  ctx.fillStyle =
    state.arenaId === 'citadel'
      ? isLight
        ? 'rgba(138, 72, 84, 0.52)'
        : 'rgba(104, 48, 64, 0.45)'
      : state.arenaId === 'vertical-tower'
        ? isLight
          ? 'rgba(156, 86, 42, 0.52)'
          : 'rgba(128, 64, 34, 0.48)'
        : state.arenaId === 'extraction-delve'
          ? isLight
            ? 'rgba(38, 108, 108, 0.52)'
            : 'rgba(32, 92, 96, 0.48)'
          : isTrainArenaId(state.arenaId)
            ? isLight
              ? 'rgba(148, 98, 44, 0.52)'
              : 'rgba(116, 78, 38, 0.48)'
            : isLight
              ? 'rgba(68, 84, 108, 0.52)'
              : 'rgba(59, 76, 105, 0.44)';
  ctx.beginPath();
  for (const b of arenaBoxes) {
    if (b.kind !== 'platform' && b.kind !== 'dais') continue;
    if (state.arenaId === 'vertical-tower' && (b.maxY < state.playerY - 6.0 || b.maxY > state.playerY + 12.5)) {
      continue;
    }
    const c0 = toRadar(b.minX, b.minZ);
    const c1 = toRadar(b.maxX, b.minZ);
    const c2 = toRadar(b.maxX, b.maxZ);
    const c3 = toRadar(b.minX, b.maxZ);
    ctx.moveTo(c0[0], c0[1]);
    ctx.lineTo(c1[0], c1[1]);
    ctx.lineTo(c2[0], c2[1]);
    ctx.lineTo(c3[0], c3[1]);
    ctx.closePath();
  }
  ctx.fill();

  // Local-tier jump pad indicators in Vertical Escape Tower so the next launch pad is always crystal clear on radar
  if (state.arenaId === 'vertical-tower' && state.jumpPads.length > 0) {
    const jpSz = 3.6 * uiScale;
    ctx.fillStyle = '#00F0FF';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.1;
    for (const jp of state.jumpPads) {
      if (jp.y < state.playerY - 4.0 || jp.y > state.playerY + 8.0) continue;
      const [jx, jy] = toRadar(jp.x, jp.z);
      ctx.beginPath();
      ctx.moveTo(jx, jy - jpSz);
      ctx.lineTo(jx + jpSz * 0.88, jy + jpSz * 0.72);
      ctx.lineTo(jx - jpSz * 0.88, jy + jpSz * 0.72);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  // Primary Mode Objective Nodes on radar (sky-core / train-engine / extract-pod / delve-gate / finish-gate / checkpoint)
  const objSz = 4.6 * uiScale;
  for (const node of state.objectiveNodes) {
    if (node.kind === 'checkpoint') {
      const [nx, ny] = toRadar(node.x, node.z);
      ctx.fillStyle = node.completed ? '#22FF88' : '#00E5FF';
      ctx.beginPath();
      ctx.arc(nx, ny, 2.7 * uiScale, 0, Math.PI * 2);
      ctx.fill();
      continue;
    }
    if (!node.active || node.completed) continue;
    if (node.maxHp > 0 && node.hp <= 0) continue;
    const [nx, ny] = toRadar(node.x, node.z);
    const finishUnlocked = node.kind === 'finish-gate' && state.speedrunTargetsLeft === 0;
    const nCol =
      node.kind === 'sky-core'
        ? '#00E5FF'
        : node.kind === 'train-engine'
          ? node.locked
            ? '#00E5FF'
            : '#FF5A26'
          : node.kind === 'extract-pod'
            ? '#22FF88'
            : node.kind === 'delve-gate'
              ? '#FF3B30'
              : finishUnlocked
                ? '#FFD700'
                : '#C4B5FD';
    ctx.fillStyle = nCol;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(nx, ny - objSz);
    ctx.lineTo(nx + objSz, ny);
    ctx.lineTo(nx, ny + objSz);
    ctx.lineTo(nx - objSz, ny);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Active Vault Portal / Vault Beacon / Vault Shrine / Rift Pylons (clean compact markers)
  if (state.vaultPortal && state.vaultPortal.active) {
    const vp = state.vaultPortal;
    const [vx, vy] = toRadar(vp.x, vp.z);
    const vpCol = vp.accentHex ?? '#00E5FF';
    const pulseR = (4.8 + Math.sin(vp.pulse) * 1.1) * uiScale;
    ctx.strokeStyle = vpCol;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.arc(vx, vy, pulseR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = vpCol;
    ctx.beginPath();
    ctx.arc(vx, vy, 2.4 * uiScale, 0, Math.PI * 2);
    ctx.fill();
  }

  if (state.vaultBeacon && state.vaultBeacon.active) {
    const vb = state.vaultBeacon;
    const [bx, by] = toRadar(vb.x, vb.z);
    const col = vb.inside ? '#00E5FF' : '#FFB900';
    ctx.strokeStyle = col;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(bx, by, 5.4 * uiScale, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(bx, by, 2.3 * uiScale, 0, Math.PI * 2);
    ctx.fill();
  }

  if (state.vaultShrine && !state.vaultShrine.used) {
    const sh = state.vaultShrine;
    const [sx, sy] = toRadar(sh.x, sh.z);
    const sr = 3.8 * uiScale;
    ctx.fillStyle = SHRINE_META[sh.kind].accentHex;
    ctx.beginPath();
    ctx.moveTo(sx, sy - sr);
    ctx.lineTo(sx + sr * 0.94, sy + sr * 0.72);
    ctx.lineTo(sx - sr * 0.94, sy + sr * 0.72);
    ctx.closePath();
    ctx.fill();
  }

  for (const py of state.riftPylons) {
    if (!py.active || py.hp <= 0) continue;
    const [px, pyR] = toRadar(py.x, py.z);
    ctx.fillStyle = '#B66CFF';
    ctx.beginPath();
    ctx.arc(px, pyR, 3.6 * uiScale, 0, Math.PI * 2);
    ctx.fill();
  }

  for (const ms of state.meteorStrikes) {
    if (ms.detonated || ms.telegraphTimer <= 0) continue;
    const [mx, my] = toRadar(ms.x, ms.z);
    const mr = Math.max(3.5, (ms.radius / radarRange) * radius);
    ctx.fillStyle = 'rgba(255, 59, 48, 0.34)';
    ctx.beginPath();
    ctx.arc(mx, my, mr, 0, Math.PI * 2);
    ctx.fill();
  }

  for (const e of state.enemies) {
    if (e.dead) continue;
    const [ex, ey] = toRadar(e.x, e.z);
    const eliteMeta = e.eliteAffix ? ELITE_AFFIX_META[e.eliteAffix] : null;
    const isBoss = e.kind === 'boss' || e.kind === 'archon' || e.kind === 'tesseract' || (e.kind === 'reaper' && !e.isPhantomClone);
    ctx.fillStyle = eliteMeta ? eliteMeta.hex : enemyMarkerColor(e.kind);
    const dotR = (isBoss ? 4.9 : eliteMeta || e.kind === 'goblin' ? 3.7 : 2.8) * Math.min(1.3, uiScale);
    ctx.beginPath();
    ctx.arc(ex, ey, dotR, 0, Math.PI * 2);
    ctx.fill();
    if (isBoss) {
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
  }

  const arrowS = Math.min(1.28, uiScale);
  ctx.fillStyle = isLight ? '#007DA8' : '#00D2FF';
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(rcx, rcy - 5.4 * arrowS);
  ctx.lineTo(rcx + 4.1 * arrowS, rcy + 4.2 * arrowS);
  ctx.lineTo(rcx, rcy + 2.1 * arrowS);
  ctx.lineTo(rcx - 4.1 * arrowS, rcy + 4.2 * arrowS);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.restore();
  ctx.restore();
}
