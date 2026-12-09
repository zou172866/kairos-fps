import {
  ELEMENT_TABLE,
  ELITE_AFFIX_META,
  GRENADE_MOD_MAP,
  isTrainArenaId,
  RARITY_TABLE,
  SHRINE_META,
} from '../game/lootGenerator';
import { sampleSupportHeight } from '../game/physics3d';
import type {
  ArenaId,
  AspectRatioMode,
  ElementId,
  EnemyKind,
  GraphicsPresetId,
  GrenadeModId,
  KnifeSkinId,
  ModeObjectiveNode3D,
  RarityId,
  RenderFrameState,
  ResolutionScaleOption,
  TesseractPartKind,
  ThemeMode,
} from '../game/types';
import { buildArenaMeshes } from './arenaGeometry';
import {
  buildBarrierFrameMesh,
  buildBossCrystalMesh,
  buildDashMineMesh,
  buildDesertSpireMesh,
  buildEnemyMesh,
  buildEnergyOrbMesh,
  buildGrappleAnchorMesh,
  buildGrenadeMesh,
  buildJumpPadMesh,
  buildMissileMesh,
  buildObjectiveNodeMesh,
  buildProjectileMesh,
  buildReaperMesh,
  buildRiftPylonMesh,
  buildShrineMesh,
  buildSlotMachineMesh,
  buildSupplyCrateMesh,
  buildSwordWaveMesh,
  buildUpgradeStationMesh,
  buildVaultCoinMesh,
  buildVaultPortalMesh,
} from './enemyGeometry';
import {
  buildGunLeftHandMesh,
  buildGunLeftOpenHandMesh,
  buildGunRightHandMesh,
  buildIcedTeaBottleMesh,
  buildJiahaoC4DetonatorLeftHandMesh,
  buildJiahaoC4ThrowLeftHandMesh,
  buildJiahaoThumbsDownHandMesh,
  buildKnifeRightHandMesh,
} from './handGeometry';
import {
  buildJiahaoForearmGloveMesh,
  buildJiahaoHeadMesh,
  buildJiahaoLegLowerMesh,
  buildJiahaoLegUpperMesh,
  buildJiahaoTorsoMesh,
  buildJiahaoUpperArmMesh,
} from './jiahaoCharacterGeometry';
import { buildKnifeMesh, KNIFE_SKIN_MAP } from './knifeGeometry';
import {
  catchImpact,
  clamp01,
  createKnifeDrawDelta,
  evalKnifeDrawDelta,
  smoothstep,
  spinPivotOffset,
  tossParabola,
  type KnifeDrawDelta,
  type KnifeDrawEvalOpts,
} from './knifeDrawPose';
import {
  cameraForward,
  cameraRight,
  cameraUp,
  lerp,
  mat4Copy,
  mat4Identity,
  mat4LookAtInto,
  mat4MulInto,
  mat4PerspectiveInto,
  mat4RotateY,
  mat4SetScaleInto,
  mat4SetTranslateInto,
  mat4SetTRSUniformInto,
  transformPoint,
  type Mat4,
  type Vec3,
} from './math3d';
import type { BuiltMesh } from './meshBuilder';
import {
  BEAM_FRAG,
  BEAM_VERT,
  CEL_FRAG,
  CEL_VERT,
  CREASE_FRAG,
  CREASE_VERT,
  LAVA_FRAG,
  LAVA_VERT,
  OUTLINE_FRAG,
  OUTLINE_VERT,
  PARTICLE_FRAG,
  UPSCALE_FRAG,
  UPSCALE_VERT,
  PARTICLE_VERT,
  SHADOW_FRAG,
  SHADOW_VERT,
  SHIELD_WALL_FRAG,
  SHIELD_WALL_VERT,
  SKY_FRAG,
  SKY_VERT,
  SMEAR_FRAG,
  SMEAR_VERT,
} from './shaders';
import {
  buildAutoDroneMesh,
  buildOrbitalBladeMesh,
  buildTesseractPartMesh,
  buildXpGemMesh,
} from './v13Geometry';
import {
  buildC4Mesh,
  buildLootPickupMesh,
  buildThrownWeaponMesh,
  buildWeaponMesh,
  isScopedOpticWeapon,
  WEAPON_VM_SCALE_RIFLE,
  WEAPON_VM_SCALE_SIDEARM,
} from './weaponGeometry';

interface GpuMesh {
  vao: WebGLVertexArrayObject;
  creaseVao: WebGLVertexArrayObject;
  buffers: WebGLBuffer[];
  vertexCount: number;
  creaseVertexCount: number;
}

interface OutlineUniforms {
  uModel: WebGLUniformLocation | null;
  uViewProj: WebGLUniformLocation | null;
  uOutlineWidth: WebGLUniformLocation | null;
  uOutlineDistFactor: WebGLUniformLocation | null;
  uOutlineMinClamp: WebGLUniformLocation | null;
  uOutlineMaxClamp: WebGLUniformLocation | null;
  uInkColor: WebGLUniformLocation | null;
  uFogColor: WebGLUniformLocation | null;
  uFogParams: WebGLUniformLocation | null;
  uFogScale: WebGLUniformLocation | null;
  uImpactFrame: WebGLUniformLocation | null;
}

interface CelUniforms {
  uModel: WebGLUniformLocation | null;
  uViewProj: WebGLUniformLocation | null;
  uLightDir: WebGLUniformLocation | null;
  uCameraPos: WebGLUniformLocation | null;
  uRimColor: WebGLUniformLocation | null;
  uInkColor: WebGLUniformLocation | null;
  uLineworkStrength: WebGLUniformLocation | null;
  uFlashAmount: WebGLUniformLocation | null;
  uPulseTime: WebGLUniformLocation | null;
  uLightMode: WebGLUniformLocation | null;
  uFogColor: WebGLUniformLocation | null;
  uFogParams: WebGLUniformLocation | null;
  uFogScale: WebGLUniformLocation | null;
  uEmissiveCtrl: WebGLUniformLocation | null;
  uViewmodel: WebGLUniformLocation | null;
  uCamUp: WebGLUniformLocation | null;
  uIsFloor: WebGLUniformLocation | null;
  uHatchOffset: WebGLUniformLocation | null;
  uGradeTint: WebGLUniformLocation | null;
  uImpactFrame: WebGLUniformLocation | null;
  uImpactBlack: WebGLUniformLocation | null;
  uVmSpin: WebGLUniformLocation | null;
  uSpotOrigin: WebGLUniformLocation | null;
  uSpotDir: WebGLUniformLocation | null;
  uSpotParams: WebGLUniformLocation | null;
  uSpotColor: WebGLUniformLocation | null;
}

interface CreaseUniforms {
  uModel: WebGLUniformLocation | null;
  uViewProj: WebGLUniformLocation | null;
  uDepthBias: WebGLUniformLocation | null;
  uInkColor: WebGLUniformLocation | null;
  uAlpha: WebGLUniformLocation | null;
  uFogColor: WebGLUniformLocation | null;
  uFogParams: WebGLUniformLocation | null;
  uFogScale: WebGLUniformLocation | null;
}

interface ShadowUniforms {
  uModel: WebGLUniformLocation | null;
  uViewProj: WebGLUniformLocation | null;
  uColor: WebGLUniformLocation | null;
  uAlpha: WebGLUniformLocation | null;
}

interface SmearUniforms {
  uViewProj: WebGLUniformLocation | null;
  uColor: WebGLUniformLocation | null;
  uIntensity: WebGLUniformLocation | null;
}

interface LavaUniforms {
  uModel: WebGLUniformLocation | null;
  uViewProj: WebGLUniformLocation | null;
  uTime: WebGLUniformLocation | null;
  uLightMode: WebGLUniformLocation | null;
}

interface SkyUniforms {
  uCamForward: WebGLUniformLocation | null;
  uCamRight: WebGLUniformLocation | null;
  uCamUp: WebGLUniformLocation | null;
  uTanHalfFov: WebGLUniformLocation | null;
  uAspect: WebGLUniformLocation | null;
  uLightMode: WebGLUniformLocation | null;
  uLineworkStrength: WebGLUniformLocation | null;
  uTime: WebGLUniformLocation | null;
  uTimeWarp: WebGLUniformLocation | null;
  uArenaMode: WebGLUniformLocation | null;
  uImpactFrame: WebGLUniformLocation | null;
  uSkyTint: WebGLUniformLocation | null;
}

interface BeamUniforms {
  uModel: WebGLUniformLocation | null;
  uViewProj: WebGLUniformLocation | null;
  uColor: WebGLUniformLocation | null;
  uIntensity: WebGLUniformLocation | null;
  uTime: WebGLUniformLocation | null;
}

interface ShieldWallUniforms {
  uModel: WebGLUniformLocation | null;
  uViewProj: WebGLUniformLocation | null;
  uColor: WebGLUniformLocation | null;
  uAlpha: WebGLUniformLocation | null;
  uTime: WebGLUniformLocation | null;
  uFlash: WebGLUniformLocation | null;
}

interface ParticleUniforms {
  uViewProj: WebGLUniformLocation | null;
  uDpr: WebGLUniformLocation | null;
}

function compileShader(gl: WebGL2RenderingContext, type: number, src: string): WebGLShader {
  const shader = gl.createShader(type);
  if (!shader) throw new Error('WebGL2 shader allocation failed');
  gl.shaderSource(shader, src);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const info = gl.getShaderInfoLog(shader) ?? 'Unknown shader compile error';
    gl.deleteShader(shader);
    throw new Error(`Shader compile error: ${info}`);
  }
  return shader;
}

function createProgram(gl: WebGL2RenderingContext, vsSrc: string, fsSrc: string): WebGLProgram {
  const vs = compileShader(gl, gl.VERTEX_SHADER, vsSrc);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSrc);
  const prog = gl.createProgram();
  if (!prog) throw new Error('WebGL2 program allocation failed');
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    const info = gl.getProgramInfoLog(prog) ?? 'Unknown program link error';
    gl.deleteProgram(prog);
    throw new Error(`Program link error: ${info}`);
  }
  return prog;
}

const MAX_PARTICLES = 960;
const RING_SEGS = 28;
const MAX_LINE_VERTS = 128;
const STREAM_LINE_MAX_VERTS = 4096;
const SMEAR_MAX_SAMPLES = 14;

const ZERO_VEC3: Vec3 = [0, 0, 0];
const TRAIN_ENEMY_RIM: Vec3 = [0.12, 0.92, 1.0];
const AWM_RIM: Vec3 = [0.15, 0.9, 0.65];
const THUMBS_EMOTE_RIM: Vec3 = [1.0, 0.34, 0.45];
const ICED_TEA_RIM: Vec3 = [1.0, 0.84, 0.14];

/** Exact local-space blade root & tip endpoints for all 6 knives (drives P1-3 hard-cut comic smear ribbon) */
const KNIFE_BLADE_ENDPOINTS: Record<KnifeSkinId, { root: Vec3; tip: Vec3 }> = {
  butterfly: { root: [0, 0.04, -0.02], tip: [0, 0.955, -0.095] },
  karambit: { root: [0, 0.06, -0.03], tip: [0, 0.455, -0.576] },
  katana: { root: [0, 0.095, -0.01], tip: [0, 1.155, -0.126] },
  phase: { root: [0, 0.24, -0.02], tip: [0, 1.08, -0.032] },
  kunai: { root: [0, 0.09, 0], tip: [0, 0.965, 0] },
  scythe: { root: [0, 0.42, -0.1], tip: [0, 0.042, -0.742] },
};

function transformPointInto(m: Mat4, p: Vec3, out: Float32Array, offset: number): void {
  const x = p[0];
  const y = p[1];
  const z = p[2];
  out[offset] = m[0] * x + m[4] * y + m[8] * z + m[12];
  out[offset + 1] = m[1] * x + m[5] * y + m[9] * z + m[13];
  out[offset + 2] = m[2] * x + m[6] * y + m[10] * z + m[14];
}

function easeOutQuart(t: number): number {
  const inv = 1 - clamp01(t);
  const inv2 = inv * inv;
  return 1 - inv2 * inv2;
}

function easeOutBack(t: number, overshoot = 1.35): number {
  const u = clamp01(t) - 1;
  return 1 + (overshoot + 1) * u * u * u + overshoot * u * u;
}

function easeInOutSine(t: number): number {
  return 0.5 - 0.5 * Math.cos(Math.PI * clamp01(t));
}

/** Gentle S-curve over [lo, hi] (peak slope 1.57 vs quintic 1.875) — zero 60Hz spin strobing! */
function easeInOutRange(lo: number, hi: number, p: number): number {
  return easeInOutSine((p - lo) / Math.max(1e-5, hi - lo));
}

function inspectEnvelope(p: number, fadeIn: number, fadeOutStart: number): number {
  return smoothstep(0.0, fadeIn, p) * (1.0 - smoothstep(fadeOutStart, 1.0, p));
}

export class FpsWebGLRenderer {
  private gl: WebGL2RenderingContext;
  private canvas: HTMLCanvasElement;

  private skyProg: WebGLProgram;
  private outlineProg: WebGLProgram;
  private celProg: WebGLProgram;
  private creaseProg: WebGLProgram;
  private beamProg: WebGLProgram;
  private shieldWallProg: WebGLProgram;
  private particleProg: WebGLProgram;
  private shadowProg: WebGLProgram;
  private smearProg: WebGLProgram;
  private lavaProg: WebGLProgram;

  private skyU: SkyUniforms;
  private outlineU: OutlineUniforms;
  private celU: CelUniforms;
  private creaseU: CreaseUniforms;
  private beamU: BeamUniforms;
  private shieldWallU: ShieldWallUniforms;
  private particleU: ParticleUniforms;
  private shadowU: ShadowUniforms;
  private smearU: SmearUniforms;
  private lavaU: LavaUniforms;

  // Static & shared GPU caches
  private skyVao: WebGLVertexArrayObject;
  private arenaTheme: ThemeMode = 'mocha';
  private arenaId: ArenaId = 'plaza';
  private arenaArchGpu: GpuMesh | null = null;
  private arenaPropsGpu: GpuMesh | null = null;

  private enemyGpus: Record<EnemyKind, GpuMesh>;
  private trooperShieldGpu: GpuMesh;
  private bossShieldGpu: GpuMesh;
  private archonShieldGpu: GpuMesh;
  private reaperShieldGpu: GpuMesh;
  private reaperPhantomGpu: GpuMesh;
  private crateGpu: GpuMesh;
  private jumpPadGpu: GpuMesh;
  private crystalGpu: GpuMesh;
  private swordWaveGpu: GpuMesh;
  private barrierFrameGpu: GpuMesh;
  private energyOrbGpus: Record<ElementId, GpuMesh>;
  private missileGpu: GpuMesh;
  private grenadeGpus: Record<GrenadeModId, GpuMesh>;
  private c4Gpu: GpuMesh;
  private singularityCoreGpu: GpuMesh;
  private grappleAnchorGpu: GpuMesh;
  private vaultPortalGpu: GpuMesh;
  private slotMachineGpu: GpuMesh;
  private upgradeStationGpu: GpuMesh;
  private coinGpu: GpuMesh;
  private pylonGpu: GpuMesh;
  private shrineMountainGpu: GpuMesh;
  private shrineBloodGpu: GpuMesh;
  private objectiveNodeGpus: Record<ModeObjectiveNode3D['kind'], GpuMesh>;
  private desertSpireGpu: GpuMesh;
  private mineGpu: GpuMesh;
  private projRedGpu: GpuMesh;
  private projCyanGpu: GpuMesh;
  private projGoldGpu: GpuMesh;
  private muzzleStarGpu: GpuMesh;
  private lootPickupGpus: Record<RarityId, GpuMesh>;
  private knifeGpus: Record<KnifeSkinId, GpuMesh>;
  private thrownWeaponGpus: Record<ElementId, GpuMesh>;
  private gunRightHandGpu: GpuMesh;
  private gunLeftHandGpu: GpuMesh;
  private gunLeftOpenHandGpu: GpuMesh;
  private knifeHandClosedGpu: GpuMesh;
  private knifeHandOpenGpu: GpuMesh;
  // V13.1 Hunter Jiahao pure-cosmetic emote & third-person character GPU meshes
  private jiahaoThumbsDownHandGpu: GpuMesh;
  private jiahaoC4ThrowHandGpu: GpuMesh;
  private jiahaoC4DetonatorHandGpu: GpuMesh;
  private icedTeaBottleGpu: GpuMesh;
  private jiahaoTorsoGpu: GpuMesh;
  private jiahaoHeadGpu: GpuMesh;
  private jiahaoLegUpperGpu: GpuMesh;
  private jiahaoLegLowerGpu: GpuMesh;
  private jiahaoUpperArmGpu: GpuMesh;
  private jiahaoForearmGloveGpu: GpuMesh;
  // V13 GPU meshes
  private tesseractPartGpus: Record<TesseractPartKind, GpuMesh>;
  private xpGemGreenGpu: GpuMesh;
  private xpGemGoldGpu: GpuMesh;
  private orbitalBladeGpu: GpuMesh;
  private autoDroneGpu: GpuMesh;

  // Dynamic ViewModel cache
  private weaponGpu: GpuMesh | null = null;
  private weaponCacheId = '';
  private muzzleLocalPos: Vec3 = [2.1, 0.1, 0];
  private laserEmitterLocalPos: Vec3 = [1.3, 0.08, -0.16];
  private flashlightEmitterLocalPos: Vec3 = [1.3, 0.08, 0.16];
  private strobeEmitterLocalPos: Vec3 | null = null;
  private weaponAdsOffset: Vec3 | null = null;
  // V13.5 Per-frame GPU tactical spotlight uniforms (0 GC)
  private frameSpotOrigin: Vec3 = [0, 0, 0];
  private frameSpotDir: Vec3 = [0, 0, -1];
  private frameSpotParams: [number, number, number, number] = [0, 28, 0.85, 0.96];
  private frameSpotColor: Vec3 = [0.95, 0.98, 1.0];

  // V11.5.3 C1-Continuous 6-DOF ViewModel Spring-Damper (liquid-silky hyper 3-1 gun-twitch & smooth draw!)
  private gunPoseCur = [0, 0, 0, 0, 0, 0]; // [tx, ty, tz, yaw, pitch, roll]
  private gunPoseVel = [0, 0, 0, 0, 0, 0];
  private lastGunPoseElapsed = -1;
  private lastGunPoseMode: 'knife' | 'idle' | 'tuck' | 'twitch' | 'draw' = 'idle';
  private lastGunPoseWeaponId = '';
  private lastGunTuckProgress = 0;
  private lastGunTwitchProgress = 0;
  private lastGunDrawProgress = 0;
  private gunSpringStyle: 'twitch' | 'draw' = 'draw';
  private leftPushupPose = 0;

  // V12.1 P1-3 Zero-GC 8-Sample Blade Smear Ring Buffer (replaces translucent whole-knife ghost taps)
  private smearRoots = new Float32Array(SMEAR_MAX_SAMPLES * 3);
  private smearTips = new Float32Array(SMEAR_MAX_SAMPLES * 3);
  private smearHead = 0;
  private smearCount = 0;
  private smearSkin: KnifeSkinId | null = null;
  private smearLastElapsed = -1;
  private smearStripVerts = new Float32Array(SMEAR_MAX_SAMPLES * 2 * 5);
  private smearCurRoot = new Float32Array(3);
  private smearCurTip = new Float32Array(3);
  private knifePoseOut = {
    tx: 0,
    ty: 0,
    tz: -0.455,
    rotX: 0,
    rotY: 0,
    rotZ: 0,
    baseTx: 0.245,
    baseTy: -0.205,
    baseTz: -0.455,
    baseRotX: -0.14,
    baseRotY: 0.28,
    baseRotZ: 0.14,
    handRotX: -0.14,
    handRotY: 0.28,
    handRotZ: 0.14,
    flashAmt: 0,
    sheenRimBoost: 0,
    tossAlpha: 0,
    catchAlpha: 0,
    heroHold: 0,
    anchorTx: 0,
    anchorTy: 0,
    anchorTz: -0.455,
    spinFaceOn: 0,
    spinOmega: 0,
  };
  private knifeDrawDelta: KnifeDrawDelta = createKnifeDrawDelta();
  private knifeDrawOpts: KnifeDrawEvalOpts = { aspect: 16 / 9 };
  private knifePivotOff = new Float64Array(3);
  /** V13.3 P0-2: CPU-fed VM spin uniforms (x = faceOn, y = band softness); 0 outside the spinning knife draw */
  private vmSpinX = 0;
  private vmSpinY = 0;
  private lastVmElapsed = -1;

  // Dynamic FX buffers
  private beamVao: WebGLVertexArrayObject;
  private beamBuf: WebGLBuffer;
  private shieldQuadVao: WebGLVertexArrayObject;
  private shieldQuadBuf: WebGLBuffer;
  private particleVao: WebGLVertexArrayObject;
  private particleBuf: WebGLBuffer;
  private lineVao: WebGLVertexArrayObject;
  private lineBuf: WebGLBuffer;
  private shadowVao: WebGLVertexArrayObject;
  private shadowBuf: WebGLBuffer;
  private smearVao: WebGLVertexArrayObject;
  private smearBuf: WebGLBuffer;
  private lineCursor = 0;
  private particleStaging = new Float32Array(MAX_PARTICLES * 8);
  private ringVerts = new Float32Array((RING_SEGS + 1) * 3);
  private lineScratch = new Float32Array(MAX_LINE_VERTS * 3);

  // Cached canvas layout dimensions (ResizeObserver eliminates forced synchronous reflow on every RAF!)
  private cachedCssW = 1280;
  private cachedCssH = 720;
  private lastDpr = 1;
  private effectiveDpr = 1;
  private graphicsPreset: GraphicsPresetId = 'balanced';
  private resolutionScale: ResolutionScaleOption = 1.0;
  private aspectRatioMode: AspectRatioMode = 'native';
  private lastResScale: ResolutionScaleOption = 1.0;
  private sizeDirty = true;
  private resizeObserver: ResizeObserver | null = null;
  private onWindowResize: (() => void) | null = null;

  // V13.3 P1 resolution decoupling: world → low-res (MSAA) FBO, ViewModel → native default framebuffer
  private msaaOn = false;
  private upscaleProg: WebGLProgram | null = null;
  private upscaleTexLoc: WebGLUniformLocation | null = null;
  private upscaleVao: WebGLVertexArrayObject | null = null;
  private worldFbo: WebGLFramebuffer | null = null;
  private worldColorRb: WebGLRenderbuffer | null = null;
  private worldDepthRb: WebGLRenderbuffer | null = null;
  private worldResolveFbo: WebGLFramebuffer | null = null;
  private worldTex: WebGLTexture | null = null;
  private worldW = 0;
  private worldH = 0;
  private worldFboActive = false;
  private worldFboFailed = false;

  // V11.7 Zero-GC Matrix Scratch Pool (eliminates per-frame Float32Array allocations across all 3D passes!)
  private identityMat: Mat4 = mat4Identity();
  private rotYHalfPiMat: Mat4 = mat4RotateY(Math.PI / 2);
  private mProj: Mat4 = new Float32Array(16);
  private mView: Mat4 = new Float32Array(16);
  private mViewProj: Mat4 = new Float32Array(16);
  private mWork: Mat4 = new Float32Array(16);
  private mTmp: Mat4 = new Float32Array(16);
  private mVmProj: Mat4 = new Float32Array(16);
  private mVmModel: Mat4 = new Float32Array(16);
  private mHandLocal: Mat4 = new Float32Array(16);
  private mCharRoot: Mat4 = new Float32Array(16);
  private mCharJoint: Mat4 = new Float32Array(16);
  private mCharLimb: Mat4 = new Float32Array(16);
  private batchMatPool: Mat4[] = [];
  private batchItemsPool: Array<{ model: Mat4; flashAmt: number; rimRgb?: Vec3 }> = [];

  // V12.0/V12.1 Per-frame reusable atmosphere, grading & impact frame state (zero per-frame heap allocations)
  private frameFogColor: Vec3 = [0.16, 0.19, 0.24];
  private frameFogParams: Vec3 = [18, 95, 0.55];
  private frameCamUp: Vec3 = [0, 1, 0];
  private frameHatchOffsetX = 0;
  private frameHatchOffsetY = 0;
  private frameGradeTint: Vec3 = [1, 1, 1];
  private frameImpactAlpha = 0;
  private impactFrameEnabled = true;
  private c4RimScratch: Vec3 = [1.0, 0.2, 0.1];
  private vmRimScratch: Vec3 = [1.0, 1.0, 1.0];

  public lastViewProj: Mat4 = mat4Identity();

  constructor(canvas: HTMLCanvasElement, opts?: { antialias?: boolean }) {
    this.canvas = canvas;
    const gl = canvas.getContext('webgl2', {
      antialias: opts?.antialias ?? false,
      alpha: false,
      depth: true,
      stencil: false,
      preserveDrawingBuffer: false,
      powerPreference: 'high-performance',
    });
    if (!gl) {
      throw new Error('WebGL2 is unavailable in this browser context');
    }
    this.gl = gl;
    this.msaaOn = Boolean(opts?.antialias);

    this.skyProg = createProgram(gl, SKY_VERT, SKY_FRAG);
    this.outlineProg = createProgram(gl, OUTLINE_VERT, OUTLINE_FRAG);
    this.celProg = createProgram(gl, CEL_VERT, CEL_FRAG);
    this.creaseProg = createProgram(gl, CREASE_VERT, CREASE_FRAG);
    this.beamProg = createProgram(gl, BEAM_VERT, BEAM_FRAG);
    this.shieldWallProg = createProgram(gl, SHIELD_WALL_VERT, SHIELD_WALL_FRAG);
    this.particleProg = createProgram(gl, PARTICLE_VERT, PARTICLE_FRAG);
    this.shadowProg = createProgram(gl, SHADOW_VERT, SHADOW_FRAG);
    this.smearProg = createProgram(gl, SMEAR_VERT, SMEAR_FRAG);
    this.lavaProg = createProgram(gl, LAVA_VERT, LAVA_FRAG);

    this.skyU = {
      uCamForward: gl.getUniformLocation(this.skyProg, 'uCamForward'),
      uCamRight: gl.getUniformLocation(this.skyProg, 'uCamRight'),
      uCamUp: gl.getUniformLocation(this.skyProg, 'uCamUp'),
      uTanHalfFov: gl.getUniformLocation(this.skyProg, 'uTanHalfFov'),
      uAspect: gl.getUniformLocation(this.skyProg, 'uAspect'),
      uLightMode: gl.getUniformLocation(this.skyProg, 'uLightMode'),
      uLineworkStrength: gl.getUniformLocation(this.skyProg, 'uLineworkStrength'),
      uTime: gl.getUniformLocation(this.skyProg, 'uTime'),
      uTimeWarp: gl.getUniformLocation(this.skyProg, 'uTimeWarp'),
      uArenaMode: gl.getUniformLocation(this.skyProg, 'uArenaMode'),
      uImpactFrame: gl.getUniformLocation(this.skyProg, 'uImpactFrame'),
      uSkyTint: gl.getUniformLocation(this.skyProg, 'uSkyTint'),
    };
    this.outlineU = {
      uModel: gl.getUniformLocation(this.outlineProg, 'uModel'),
      uViewProj: gl.getUniformLocation(this.outlineProg, 'uViewProj'),
      uOutlineWidth: gl.getUniformLocation(this.outlineProg, 'uOutlineWidth'),
      uOutlineDistFactor: gl.getUniformLocation(this.outlineProg, 'uOutlineDistFactor'),
      uOutlineMinClamp: gl.getUniformLocation(this.outlineProg, 'uOutlineMinClamp'),
      uOutlineMaxClamp: gl.getUniformLocation(this.outlineProg, 'uOutlineMaxClamp'),
      uInkColor: gl.getUniformLocation(this.outlineProg, 'uInkColor'),
      uFogColor: gl.getUniformLocation(this.outlineProg, 'uFogColor'),
      uFogParams: gl.getUniformLocation(this.outlineProg, 'uFogParams'),
      uFogScale: gl.getUniformLocation(this.outlineProg, 'uFogScale'),
      uImpactFrame: gl.getUniformLocation(this.outlineProg, 'uImpactFrame'),
    };
    this.celU = {
      uModel: gl.getUniformLocation(this.celProg, 'uModel'),
      uViewProj: gl.getUniformLocation(this.celProg, 'uViewProj'),
      uLightDir: gl.getUniformLocation(this.celProg, 'uLightDir'),
      uCameraPos: gl.getUniformLocation(this.celProg, 'uCameraPos'),
      uRimColor: gl.getUniformLocation(this.celProg, 'uRimColor'),
      uInkColor: gl.getUniformLocation(this.celProg, 'uInkColor'),
      uLineworkStrength: gl.getUniformLocation(this.celProg, 'uLineworkStrength'),
      uFlashAmount: gl.getUniformLocation(this.celProg, 'uFlashAmount'),
      uPulseTime: gl.getUniformLocation(this.celProg, 'uPulseTime'),
      uLightMode: gl.getUniformLocation(this.celProg, 'uLightMode'),
      uFogColor: gl.getUniformLocation(this.celProg, 'uFogColor'),
      uFogParams: gl.getUniformLocation(this.celProg, 'uFogParams'),
      uFogScale: gl.getUniformLocation(this.celProg, 'uFogScale'),
      uEmissiveCtrl: gl.getUniformLocation(this.celProg, 'uEmissiveCtrl'),
      uViewmodel: gl.getUniformLocation(this.celProg, 'uViewmodel'),
      uCamUp: gl.getUniformLocation(this.celProg, 'uCamUp'),
      uIsFloor: gl.getUniformLocation(this.celProg, 'uIsFloor'),
      uHatchOffset: gl.getUniformLocation(this.celProg, 'uHatchOffset'),
      uGradeTint: gl.getUniformLocation(this.celProg, 'uGradeTint'),
      uImpactFrame: gl.getUniformLocation(this.celProg, 'uImpactFrame'),
      uImpactBlack: gl.getUniformLocation(this.celProg, 'uImpactBlack'),
      uVmSpin: gl.getUniformLocation(this.celProg, 'uVmSpin'),
      uSpotOrigin: gl.getUniformLocation(this.celProg, 'uSpotOrigin'),
      uSpotDir: gl.getUniformLocation(this.celProg, 'uSpotDir'),
      uSpotParams: gl.getUniformLocation(this.celProg, 'uSpotParams'),
      uSpotColor: gl.getUniformLocation(this.celProg, 'uSpotColor'),
    };
    this.creaseU = {
      uModel: gl.getUniformLocation(this.creaseProg, 'uModel'),
      uViewProj: gl.getUniformLocation(this.creaseProg, 'uViewProj'),
      uDepthBias: gl.getUniformLocation(this.creaseProg, 'uDepthBias'),
      uInkColor: gl.getUniformLocation(this.creaseProg, 'uInkColor'),
      uAlpha: gl.getUniformLocation(this.creaseProg, 'uAlpha'),
      uFogColor: gl.getUniformLocation(this.creaseProg, 'uFogColor'),
      uFogParams: gl.getUniformLocation(this.creaseProg, 'uFogParams'),
      uFogScale: gl.getUniformLocation(this.creaseProg, 'uFogScale'),
    };
    this.beamU = {
      uModel: gl.getUniformLocation(this.beamProg, 'uModel'),
      uViewProj: gl.getUniformLocation(this.beamProg, 'uViewProj'),
      uColor: gl.getUniformLocation(this.beamProg, 'uColor'),
      uIntensity: gl.getUniformLocation(this.beamProg, 'uIntensity'),
      uTime: gl.getUniformLocation(this.beamProg, 'uTime'),
    };
    this.shieldWallU = {
      uModel: gl.getUniformLocation(this.shieldWallProg, 'uModel'),
      uViewProj: gl.getUniformLocation(this.shieldWallProg, 'uViewProj'),
      uColor: gl.getUniformLocation(this.shieldWallProg, 'uColor'),
      uAlpha: gl.getUniformLocation(this.shieldWallProg, 'uAlpha'),
      uTime: gl.getUniformLocation(this.shieldWallProg, 'uTime'),
      uFlash: gl.getUniformLocation(this.shieldWallProg, 'uFlash'),
    };
    this.particleU = {
      uViewProj: gl.getUniformLocation(this.particleProg, 'uViewProj'),
      uDpr: gl.getUniformLocation(this.particleProg, 'uDpr'),
    };
    this.shadowU = {
      uModel: gl.getUniformLocation(this.shadowProg, 'uModel'),
      uViewProj: gl.getUniformLocation(this.shadowProg, 'uViewProj'),
      uColor: gl.getUniformLocation(this.shadowProg, 'uColor'),
      uAlpha: gl.getUniformLocation(this.shadowProg, 'uAlpha'),
    };
    this.smearU = {
      uViewProj: gl.getUniformLocation(this.smearProg, 'uViewProj'),
      uColor: gl.getUniformLocation(this.smearProg, 'uColor'),
      uIntensity: gl.getUniformLocation(this.smearProg, 'uIntensity'),
    };
    this.lavaU = {
      uModel: gl.getUniformLocation(this.lavaProg, 'uModel'),
      uViewProj: gl.getUniformLocation(this.lavaProg, 'uViewProj'),
      uTime: gl.getUniformLocation(this.lavaProg, 'uTime'),
      uLightMode: gl.getUniformLocation(this.lavaProg, 'uLightMode'),
    };

    const sVao = gl.createVertexArray();
    if (!sVao) throw new Error('Sky VAO creation failed');
    this.skyVao = sVao;

    // 3-Plane Star Volumetric Loot Beam (0..1 in Y so Y-scale sets exact meter height)
    const beamVerts = this.createStarBeamVertices();
    const bVao = gl.createVertexArray();
    const bBuf = gl.createBuffer();
    if (!bVao || !bBuf) throw new Error('Beam buffer creation failed');
    this.beamVao = bVao;
    this.beamBuf = bBuf;
    gl.bindVertexArray(this.beamVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.beamBuf);
    gl.bufferData(gl.ARRAY_BUFFER, beamVerts, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 20, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 20, 12);

    // Translucent Hexagonal Energy Barrier Quad VAO ([-2.4..+2.4, 0..2.8] in local XY)
    const shieldVerts = new Float32Array([
      -2.4, 0.0, 0.0, 0.0, 0.0,
       2.4, 0.0, 0.0, 1.0, 0.0,
       2.4, 2.8, 0.0, 1.0, 1.0,
      -2.4, 0.0, 0.0, 0.0, 0.0,
       2.4, 2.8, 0.0, 1.0, 1.0,
      -2.4, 2.8, 0.0, 0.0, 1.0,
    ]);
    const sqVao = gl.createVertexArray();
    const sqBuf = gl.createBuffer();
    if (!sqVao || !sqBuf) throw new Error('Shield quad buffer creation failed');
    this.shieldQuadVao = sqVao;
    this.shieldQuadBuf = sqBuf;
    gl.bindVertexArray(this.shieldQuadVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.shieldQuadBuf);
    gl.bufferData(gl.ARRAY_BUFFER, shieldVerts, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 20, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 20, 12);

    // Dynamic Particle VAO (pos3 + col3 + size1 + alpha1 = 32 bytes)
    const pVao = gl.createVertexArray();
    const pBuf = gl.createBuffer();
    if (!pVao || !pBuf) throw new Error('Particle buffer creation failed');
    this.particleVao = pVao;
    this.particleBuf = pBuf;
    gl.bindVertexArray(this.particleVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.particleBuf);
    gl.bufferData(gl.ARRAY_BUFFER, MAX_PARTICLES * 8 * 4, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 32, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 32, 12);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 32, 24);
    gl.enableVertexAttribArray(3);
    gl.vertexAttribPointer(3, 1, gl.FLOAT, false, 32, 28);

    // Dynamic Streaming Line/Ring VAO (appends per-frame without offset-0 overwrites, eliminating D3D11/ANGLE sync stalls!)
    const lVao = gl.createVertexArray();
    const lBuf = gl.createBuffer();
    if (!lVao || !lBuf) throw new Error('Line buffer creation failed');
    this.lineVao = lVao;
    this.lineBuf = lBuf;
    gl.bindVertexArray(this.lineVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.lineBuf);
    gl.bufferData(gl.ARRAY_BUFFER, STREAM_LINE_MAX_VERTS * 3 * 4, gl.STREAM_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 12, 0);

    // V12.0 Static Unit Ground Contact Shadow Quad VAO ([-1, 1]^2 in local XZ)
    const shVao = gl.createVertexArray();
    const shBuf = gl.createBuffer();
    if (!shVao || !shBuf) throw new Error('Shadow quad buffer creation failed');
    this.shadowVao = shVao;
    this.shadowBuf = shBuf;
    const shadowVerts = new Float32Array([
      -1, -1,  1, -1,  1,  1,
      -1, -1,  1,  1, -1,  1,
    ]);
    gl.bindVertexArray(this.shadowVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.shadowBuf);
    gl.bufferData(gl.ARRAY_BUFFER, shadowVerts, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 8, 0);

    // V12.1 P1-3 Dynamic Blade Smear Ribbon VAO (pos3 + uv2 = 20 bytes, 16 vertices TRIANGLE_STRIP)
    const smVao = gl.createVertexArray();
    const smBuf = gl.createBuffer();
    if (!smVao || !smBuf) throw new Error('Smear ribbon buffer creation failed');
    this.smearVao = smVao;
    this.smearBuf = smBuf;
    gl.bindVertexArray(this.smearVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.smearBuf);
    gl.bufferData(gl.ARRAY_BUFFER, SMEAR_MAX_SAMPLES * 2 * 5 * 4, gl.STREAM_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 20, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 20, 12);

    gl.bindVertexArray(null);

    // Upload cached enemy & world prop meshes once
    this.enemyGpus = {
      raider: this.uploadMesh(buildEnemyMesh('raider', false)),
      trooper: this.uploadMesh(buildEnemyMesh('trooper', false)),
      loader: this.uploadMesh(buildEnemyMesh('loader', false)),
      drone: this.uploadMesh(buildEnemyMesh('drone', false)),
      goblin: this.uploadMesh(buildEnemyMesh('goblin', false)),
      stalker: this.uploadMesh(buildEnemyMesh('stalker', false)),
      weaver: this.uploadMesh(buildEnemyMesh('weaver', false)),
      boss: this.uploadMesh(buildEnemyMesh('boss', false)),
      archon: this.uploadMesh(buildEnemyMesh('archon', false)),
      tesseract: this.uploadMesh(buildEnemyMesh('tesseract', false)),
      reaper: this.uploadMesh(buildEnemyMesh('reaper', false)),
    };
    this.trooperShieldGpu = this.uploadMesh(buildEnemyMesh('trooper', true));
    this.bossShieldGpu = this.uploadMesh(buildEnemyMesh('boss', true));
    this.archonShieldGpu = this.uploadMesh(buildEnemyMesh('archon', true));
    this.reaperShieldGpu = this.uploadMesh(buildReaperMesh(true, false));
    this.reaperPhantomGpu = this.uploadMesh(buildReaperMesh(false, true));
    this.crateGpu = this.uploadMesh(buildSupplyCrateMesh());
    this.jumpPadGpu = this.uploadMesh(buildJumpPadMesh());
    this.crystalGpu = this.uploadMesh(buildBossCrystalMesh());
    this.swordWaveGpu = this.uploadMesh(buildSwordWaveMesh());
    this.barrierFrameGpu = this.uploadMesh(buildBarrierFrameMesh());
    this.energyOrbGpus = {
      kinetic: this.uploadMesh(buildEnergyOrbMesh(ELEMENT_TABLE.kinetic.rgb)),
      shock: this.uploadMesh(buildEnergyOrbMesh(ELEMENT_TABLE.shock.rgb)),
      corrosive: this.uploadMesh(buildEnergyOrbMesh(ELEMENT_TABLE.corrosive.rgb)),
      incendiary: this.uploadMesh(buildEnergyOrbMesh(ELEMENT_TABLE.incendiary.rgb)),
      cryo: this.uploadMesh(buildEnergyOrbMesh(ELEMENT_TABLE.cryo.rgb)),
    };
    this.missileGpu = this.uploadMesh(buildMissileMesh());
    this.grenadeGpus = {
      singularity: this.uploadMesh(buildGrenadeMesh(GRENADE_MOD_MAP.singularity.rgb)),
      'cluster-bounce': this.uploadMesh(buildGrenadeMesh(GRENADE_MOD_MAP['cluster-bounce'].rgb)),
      'arc-seeker': this.uploadMesh(buildGrenadeMesh(GRENADE_MOD_MAP['arc-seeker'].rgb)),
    };
    this.c4Gpu = this.uploadMesh(buildC4Mesh());
    this.singularityCoreGpu = this.uploadMesh(buildProjectileMesh([0.2, 0.04, 0.34]));
    this.grappleAnchorGpu = this.uploadMesh(buildGrappleAnchorMesh());
    this.vaultPortalGpu = this.uploadMesh(buildVaultPortalMesh());
    this.slotMachineGpu = this.uploadMesh(buildSlotMachineMesh());
    this.upgradeStationGpu = this.uploadMesh(buildUpgradeStationMesh());
    this.coinGpu = this.uploadMesh(buildVaultCoinMesh());
    this.pylonGpu = this.uploadMesh(buildRiftPylonMesh());
    this.shrineMountainGpu = this.uploadMesh(buildShrineMesh('mountain'));
    this.shrineBloodGpu = this.uploadMesh(buildShrineMesh('blood'));
    this.objectiveNodeGpus = {
      'sky-core': this.uploadMesh(buildObjectiveNodeMesh('sky-core')),
      'train-engine': this.uploadMesh(buildObjectiveNodeMesh('train-engine')),
      'extract-pod': this.uploadMesh(buildObjectiveNodeMesh('extract-pod')),
      'finish-gate': this.uploadMesh(buildObjectiveNodeMesh('finish-gate')),
      checkpoint: this.uploadMesh(buildObjectiveNodeMesh('checkpoint')),
      'delve-gate': this.uploadMesh(buildObjectiveNodeMesh('delve-gate')),
    };
    this.tesseractPartGpus = {
      shield: this.uploadMesh(buildTesseractPartMesh('shield')),
      laser: this.uploadMesh(buildTesseractPartMesh('laser')),
      missile: this.uploadMesh(buildTesseractPartMesh('missile')),
      gravity: this.uploadMesh(buildTesseractPartMesh('gravity')),
    };
    this.xpGemGreenGpu = this.uploadMesh(buildXpGemMesh(false));
    this.xpGemGoldGpu = this.uploadMesh(buildXpGemMesh(true));
    this.orbitalBladeGpu = this.uploadMesh(buildOrbitalBladeMesh());
    this.autoDroneGpu = this.uploadMesh(buildAutoDroneMesh());
    this.desertSpireGpu = this.uploadMesh(buildDesertSpireMesh());
    this.mineGpu = this.uploadMesh(buildDashMineMesh());
    this.projRedGpu = this.uploadMesh(buildProjectileMesh([1.0, 0.38, 0.22]));
    this.projCyanGpu = this.uploadMesh(buildProjectileMesh([0.0, 0.85, 1.0]));
    this.projGoldGpu = this.uploadMesh(buildProjectileMesh([1.0, 0.78, 0.08]));
    this.muzzleStarGpu = this.uploadMesh(buildProjectileMesh([1.0, 0.94, 0.65]));

    this.lootPickupGpus = {
      common: this.uploadMesh(buildLootPickupMesh(RARITY_TABLE.common.rgb)),
      uncommon: this.uploadMesh(buildLootPickupMesh(RARITY_TABLE.uncommon.rgb)),
      rare: this.uploadMesh(buildLootPickupMesh(RARITY_TABLE.rare.rgb)),
      epic: this.uploadMesh(buildLootPickupMesh(RARITY_TABLE.epic.rgb)),
      legendary: this.uploadMesh(buildLootPickupMesh(RARITY_TABLE.legendary.rgb)),
      pearl: this.uploadMesh(buildLootPickupMesh(RARITY_TABLE.pearl.rgb)),
      seraph: this.uploadMesh(buildLootPickupMesh(RARITY_TABLE.seraph.rgb)),
    };

    this.knifeGpus = {
      butterfly: this.uploadMesh(buildKnifeMesh('butterfly')),
      karambit: this.uploadMesh(buildKnifeMesh('karambit')),
      katana: this.uploadMesh(buildKnifeMesh('katana')),
      phase: this.uploadMesh(buildKnifeMesh('phase')),
      kunai: this.uploadMesh(buildKnifeMesh('kunai')),
      scythe: this.uploadMesh(buildKnifeMesh('scythe')),
    };

    this.thrownWeaponGpus = {
      kinetic: this.uploadMesh(buildThrownWeaponMesh(ELEMENT_TABLE.kinetic.rgb)),
      shock: this.uploadMesh(buildThrownWeaponMesh(ELEMENT_TABLE.shock.rgb)),
      corrosive: this.uploadMesh(buildThrownWeaponMesh(ELEMENT_TABLE.corrosive.rgb)),
      incendiary: this.uploadMesh(buildThrownWeaponMesh(ELEMENT_TABLE.incendiary.rgb)),
      cryo: this.uploadMesh(buildThrownWeaponMesh(ELEMENT_TABLE.cryo.rgb)),
    };

    // V12.1 P1-2 + V12.2.2 First-Person Comic Mechanical Tactical Gloves (5 GPU meshes)
    this.gunRightHandGpu = this.uploadMesh(buildGunRightHandMesh());
    this.gunLeftHandGpu = this.uploadMesh(buildGunLeftHandMesh());
    this.gunLeftOpenHandGpu = this.uploadMesh(buildGunLeftOpenHandMesh());
    this.knifeHandClosedGpu = this.uploadMesh(buildKnifeRightHandMesh('closed'));
    this.knifeHandOpenGpu = this.uploadMesh(buildKnifeRightHandMesh('open'));
    this.jiahaoThumbsDownHandGpu = this.uploadMesh(buildJiahaoThumbsDownHandMesh());
    this.jiahaoC4ThrowHandGpu = this.uploadMesh(buildJiahaoC4ThrowLeftHandMesh());
    this.jiahaoC4DetonatorHandGpu = this.uploadMesh(buildJiahaoC4DetonatorLeftHandMesh());
    this.icedTeaBottleGpu = this.uploadMesh(buildIcedTeaBottleMesh());
    this.jiahaoTorsoGpu = this.uploadMesh(buildJiahaoTorsoMesh());
    this.jiahaoHeadGpu = this.uploadMesh(buildJiahaoHeadMesh());
    this.jiahaoLegUpperGpu = this.uploadMesh(buildJiahaoLegUpperMesh());
    this.jiahaoLegLowerGpu = this.uploadMesh(buildJiahaoLegLowerMesh());
    this.jiahaoUpperArmGpu = this.uploadMesh(buildJiahaoUpperArmMesh());
    this.jiahaoForearmGloveGpu = this.uploadMesh(buildJiahaoForearmGloveMesh());

    this.rebuildArena('mocha', 'plaza');
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LESS);

    // Measure CSS size once & track changes asynchronously via ResizeObserver (zero per-frame layout reflow)
    this.cachedCssW = Math.max(1, canvas.clientWidth || window.innerWidth || 1280);
    this.cachedCssH = Math.max(1, canvas.clientHeight || window.innerHeight || 720);
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver((entries) => {
        for (const entry of entries) {
          const cr = entry.contentRect;
          if (cr.width > 0 && cr.height > 0) {
            const nw = Math.max(1, Math.round(cr.width));
            const nh = Math.max(1, Math.round(cr.height));
            if (nw !== this.cachedCssW || nh !== this.cachedCssH) {
              this.cachedCssW = nw;
              this.cachedCssH = nh;
              this.sizeDirty = true;
            }
          }
        }
      });
      this.resizeObserver.observe(canvas);
    }
    this.onWindowResize = () => {
      if (!this.resizeObserver) {
        this.cachedCssW = Math.max(1, this.canvas.clientWidth || window.innerWidth || 1280);
        this.cachedCssH = Math.max(1, this.canvas.clientHeight || window.innerHeight || 720);
      }
      this.sizeDirty = true;
    };
    window.addEventListener('resize', this.onWindowResize);
    this.resize();
  }

  private createStarBeamVertices(): Float32Array {
    const out: number[] = [];
    const halfW = 0.42;
    const angles = [0, Math.PI / 3, (2 * Math.PI) / 3];
    for (const a of angles) {
      const dx = Math.cos(a) * halfW;
      const dz = Math.sin(a) * halfW;
      out.push(
        -dx, 0, -dz, 0, 0,
         dx, 0,  dz, 1, 0,
         dx, 1,  dz, 1, 1,
        -dx, 0, -dz, 0, 0,
         dx, 1,  dz, 1, 1,
        -dx, 1, -dz, 0, 1
      );
    }
    return new Float32Array(out);
  }

  private uploadMesh(mesh: BuiltMesh): GpuMesh {
    const gl = this.gl;
    const vao = gl.createVertexArray();
    const creaseVao = gl.createVertexArray();
    if (!vao || !creaseVao) throw new Error('VAO creation failed');
    const buffers: WebGLBuffer[] = [];

    const bindAttr = (loc: number, data: Float32Array, size: number) => {
      const buf = gl.createBuffer();
      if (!buf) throw new Error('Buffer creation failed');
      buffers.push(buf);
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
    };

    gl.bindVertexArray(vao);
    bindAttr(0, mesh.positions, 3);
    bindAttr(1, mesh.normals, 3);
    bindAttr(2, mesh.smoothNormals, 3);
    bindAttr(3, mesh.colors, 3);
    bindAttr(4, mesh.emissive, 1);

    gl.bindVertexArray(creaseVao);
    bindAttr(0, mesh.creaseLines, 3);

    gl.bindVertexArray(null);
    return {
      vao,
      creaseVao,
      buffers,
      vertexCount: mesh.vertexCount,
      creaseVertexCount: mesh.creaseVertexCount,
    };
  }

  private disposeMesh(mesh: GpuMesh | null): void {
    if (!mesh) return;
    const gl = this.gl;
    gl.deleteVertexArray(mesh.vao);
    gl.deleteVertexArray(mesh.creaseVao);
    for (const buf of mesh.buffers) {
      gl.deleteBuffer(buf);
    }
  }

  private rebuildArena(theme: ThemeMode, arenaId: ArenaId): void {
    this.arenaTheme = theme;
    this.arenaId = arenaId;
    this.disposeMesh(this.arenaArchGpu);
    this.disposeMesh(this.arenaPropsGpu);
    const built = buildArenaMeshes(theme, arenaId);
    this.arenaArchGpu = this.uploadMesh(built.archMesh);
    this.arenaPropsGpu = this.uploadMesh(built.propsMesh);
  }

  public setGraphicsPreset(preset: GraphicsPresetId): void {
    if (this.graphicsPreset === preset) return;
    this.graphicsPreset = preset;
    // potato falls back to the legacy scaled-canvas path (no world FBO)
    this.sizeDirty = true;
  }

  public setResolutionScale(scale: ResolutionScaleOption): void {
    if (this.resolutionScale === scale) return;
    this.resolutionScale = scale;
    this.sizeDirty = true;
  }

  public setAspectRatioMode(mode: AspectRatioMode): void {
    if (this.aspectRatioMode === mode) return;
    this.aspectRatioMode = mode;
    this.sizeDirty = true;
  }

  public getEffectiveAspect(): number {
    if (this.aspectRatioMode === '4:3-stretched') {
      return 4 / 3;
    }
    return this.canvas.width / Math.max(this.canvas.height, 1);
  }

  public setImpactFrameEnabled(enabled: boolean): void {
    this.impactFrameEnabled = Boolean(enabled);
  }

  private resetSmearBuffer(): void {
    this.smearHead = 0;
    this.smearCount = 0;
    this.smearSkin = null;
  }

  public resize(): void {
    const rawDpr = window.devicePixelRatio || 1;
    const baseDpr = Math.min(rawDpr, 2.0);
    const effScale = this.resolutionScale;
    if (!this.sizeDirty && baseDpr === this.lastDpr && effScale === this.lastResScale) {
      return;
    }
    this.lastDpr = baseDpr;
    this.lastResScale = effScale;
    this.sizeDirty = false;
    const nativeW = Math.max(1, Math.round(this.cachedCssW * baseDpr));
    const nativeH = Math.max(1, Math.round(this.cachedCssH * baseDpr));
    const scaledW = Math.max(1, Math.round(this.cachedCssW * baseDpr * effScale));
    const scaledH = Math.max(1, Math.round(this.cachedCssH * baseDpr * effScale));
    // V13.3 P1: below 100% only the WORLD drops resolution; the canvas (and the ViewModel) stays native.
    const wantWorldFbo = effScale < 1 && this.graphicsPreset !== 'potato' && !this.worldFboFailed;
    let useWorldFbo = false;
    if (wantWorldFbo) {
      useWorldFbo = this.ensureWorldFbo(scaledW, scaledH);
    } else {
      this.freeWorldFbo();
    }
    this.worldFboActive = useWorldFbo;
    const w = useWorldFbo ? nativeW : scaledW;
    const h = useWorldFbo ? nativeH : scaledH;
    // Particle point sizes are world-space pixels → track the world render-target density
    this.effectiveDpr = scaledW / Math.max(1, this.cachedCssW);
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
    this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
  }

  /** (Re)allocates the low-res world render target; returns false (and latches the legacy path) on failure. */
  private ensureWorldFbo(w: number, h: number): boolean {
    if (this.worldFbo && this.worldW === w && this.worldH === h) return true;
    this.freeWorldFbo();
    const gl = this.gl;
    try {
      if (!this.upscaleProg) {
        this.upscaleProg = createProgram(gl, UPSCALE_VERT, UPSCALE_FRAG);
        this.upscaleTexLoc = gl.getUniformLocation(this.upscaleProg, 'uWorldTex');
        this.upscaleVao = gl.createVertexArray();
      }
      const maxSamples = Number(gl.getParameter(gl.MAX_SAMPLES)) || 0;
      const samples = this.msaaOn ? Math.min(4, maxSamples) : 0;

      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, w, h);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.bindTexture(gl.TEXTURE_2D, null);
      this.worldTex = tex;

      const depth = gl.createRenderbuffer();
      gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
      if (samples > 0) gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, gl.DEPTH_COMPONENT24, w, h);
      else gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
      this.worldDepthRb = depth;

      const fbo = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      if (samples > 0) {
        const color = gl.createRenderbuffer();
        gl.bindRenderbuffer(gl.RENDERBUFFER, color);
        gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, gl.RGBA8, w, h);
        gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, color);
        this.worldColorRb = color;
      } else {
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      }
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
      gl.bindRenderbuffer(gl.RENDERBUFFER, null);
      this.worldFbo = fbo;
      let ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;

      if (ok && samples > 0) {
        // Multisample blits must be same-size: resolve into the single-sample texture first, upscale afterwards
        const resolve = gl.createFramebuffer();
        gl.bindFramebuffer(gl.FRAMEBUFFER, resolve);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
        this.worldResolveFbo = resolve;
        ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      if (!ok) throw new Error('world FBO incomplete');
      this.worldW = w;
      this.worldH = h;
      return true;
    } catch {
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      this.freeWorldFbo();
      this.worldFboFailed = true;
      return false;
    }
  }

  private freeWorldFbo(): void {
    const gl = this.gl;
    if (this.worldFbo) gl.deleteFramebuffer(this.worldFbo);
    if (this.worldResolveFbo) gl.deleteFramebuffer(this.worldResolveFbo);
    if (this.worldColorRb) gl.deleteRenderbuffer(this.worldColorRb);
    if (this.worldDepthRb) gl.deleteRenderbuffer(this.worldDepthRb);
    if (this.worldTex) gl.deleteTexture(this.worldTex);
    this.worldFbo = null;
    this.worldResolveFbo = null;
    this.worldColorRb = null;
    this.worldDepthRb = null;
    this.worldTex = null;
    this.worldW = 0;
    this.worldH = 0;
    this.worldFboActive = false;
  }

  /** Resolve (if MSAA) + bilinear upscale of the world onto the native default framebuffer, then clear depth. */
  private compositeWorldFbo(): void {
    const gl = this.gl;
    const w = this.worldW;
    const h = this.worldH;
    if (this.worldResolveFbo) {
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.worldFbo);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.worldResolveFbo);
      gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    gl.disable(gl.CULL_FACE);
    gl.depthMask(true);
    gl.useProgram(this.upscaleProg);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.worldTex);
    gl.uniform1i(this.upscaleTexLoc, 0);
    gl.bindVertexArray(this.upscaleVao);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindVertexArray(null);
    gl.bindTexture(gl.TEXTURE_2D, null);
    gl.enable(gl.DEPTH_TEST);
    gl.clear(gl.DEPTH_BUFFER_BIT);
  }

  private acquireBatchMat(idx: number): Mat4 {
    while (this.batchMatPool.length <= idx) {
      this.batchMatPool.push(new Float32Array(16));
    }
    return this.batchMatPool[idx];
  }

  private acquireBatchItem(
    idx: number,
    flashAmt: number,
    rimRgb?: Vec3
  ): { model: Mat4; flashAmt: number; rimRgb?: Vec3 } {
    while (this.batchItemsPool.length <= idx) {
      this.batchItemsPool.push({ model: this.acquireBatchMat(this.batchItemsPool.length), flashAmt: 0 });
    }
    const it = this.batchItemsPool[idx];
    it.model = this.acquireBatchMat(idx);
    it.flashAmt = flashAmt;
    it.rimRgb = rimRgb;
    return it;
  }

  private resetLineStream(): void {
    const gl = this.gl;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.lineBuf);
    if (this.lineCursor > 0) {
      gl.bufferData(gl.ARRAY_BUFFER, STREAM_LINE_MAX_VERTS * 3 * 4, gl.STREAM_DRAW);
      this.lineCursor = 0;
    }
  }

  private drawStreamLineVerts(mode: number, verts: Float32Array, vertCount: number): void {
    if (vertCount <= 0) return;
    const gl = this.gl;
    if (this.lineCursor + vertCount > STREAM_LINE_MAX_VERTS) {
      gl.bufferData(gl.ARRAY_BUFFER, STREAM_LINE_MAX_VERTS * 3 * 4, gl.STREAM_DRAW);
      this.lineCursor = 0;
    }
    gl.bufferSubData(gl.ARRAY_BUFFER, this.lineCursor * 12, verts.subarray(0, vertCount * 3));
    gl.drawArrays(mode, this.lineCursor, vertCount);
    this.lineCursor += vertCount;
  }

  /** Multi-instance same-mesh cel batching (1 program switch + 1 VAO bind per Pass across all instances). */
  private drawCelBatch(
    gpu: GpuMesh,
    items: readonly { model: Mat4; flashAmt: number; rimRgb?: Vec3 }[],
    shared: {
      viewProj: Mat4;
      cameraPos: Vec3;
      inkRgb: Vec3;
      outline: boolean;
      outlineWidth: number;
      outlineDistFactor: number;
      outlineMinClamp: number;
      outlineMaxClamp: number;
      depthBias: number;
      rimRgb: Vec3;
      lineStrength: number;
      creaseAlpha: number;
      lightMode: number;
      elapsed: number;
      fogScale: number;
      envEmissive?: boolean;
    },
    count = items.length
  ): void {
    if (count === 0) return;
    const gl = this.gl;
    const fc = this.frameFogColor;
    const fp = this.frameFogParams;
    const gt = this.frameGradeTint;
    const imp = this.frameImpactAlpha;
    const emScale = shared.envEmissive ? 0.68 : 1.0;
    const emPulse = shared.envEmissive ? 0.03 : 0.12;

    if (shared.outline) {
      gl.useProgram(this.outlineProg);
      gl.enable(gl.CULL_FACE);
      gl.cullFace(gl.FRONT);
      gl.uniformMatrix4fv(this.outlineU.uViewProj, false, shared.viewProj);
      gl.uniform1f(this.outlineU.uOutlineWidth, shared.outlineWidth);
      gl.uniform1f(this.outlineU.uOutlineDistFactor, shared.outlineDistFactor);
      gl.uniform1f(this.outlineU.uOutlineMinClamp, shared.outlineMinClamp);
      gl.uniform1f(this.outlineU.uOutlineMaxClamp, shared.outlineMaxClamp);
      gl.uniform3fv(this.outlineU.uInkColor, shared.inkRgb);
      gl.uniform3f(this.outlineU.uFogColor, fc[0], fc[1], fc[2]);
      gl.uniform3f(this.outlineU.uFogParams, fp[0], fp[1], fp[2]);
      gl.uniform1f(this.outlineU.uFogScale, shared.fogScale);
      gl.uniform1f(this.outlineU.uImpactFrame, imp);
      gl.bindVertexArray(gpu.vao);
      for (let i = 0; i < count; i++) {
        gl.uniformMatrix4fv(this.outlineU.uModel, false, items[i].model);
        gl.drawArrays(gl.TRIANGLES, 0, gpu.vertexCount);
      }
    }

    gl.useProgram(this.celProg);
    gl.enable(gl.CULL_FACE);
    gl.cullFace(gl.BACK);
    gl.uniformMatrix4fv(this.celU.uViewProj, false, shared.viewProj);
    gl.uniform3f(this.celU.uLightDir, 0.48, 0.82, 0.42);
    gl.uniform3fv(this.celU.uCameraPos, shared.cameraPos);
    gl.uniform3fv(this.celU.uRimColor, shared.rimRgb);
    gl.uniform3fv(this.celU.uInkColor, shared.inkRgb);
    gl.uniform1f(this.celU.uLineworkStrength, shared.lineStrength);
    gl.uniform1f(this.celU.uPulseTime, shared.elapsed);
    gl.uniform1f(this.celU.uLightMode, shared.lightMode);
    gl.uniform3f(this.celU.uFogColor, fc[0], fc[1], fc[2]);
    gl.uniform3f(this.celU.uFogParams, fp[0], fp[1], fp[2]);
    gl.uniform1f(this.celU.uFogScale, shared.fogScale);
    gl.uniform2f(this.celU.uEmissiveCtrl, emScale, emPulse);
    gl.uniform1f(this.celU.uViewmodel, 0.0);
    gl.uniform2f(this.celU.uVmSpin, 0.0, 0.0);
    gl.uniform3f(this.celU.uCamUp, this.frameCamUp[0], this.frameCamUp[1], this.frameCamUp[2]);
    gl.uniform1f(this.celU.uIsFloor, 0.0);
    gl.uniform2f(this.celU.uHatchOffset, this.frameHatchOffsetX, this.frameHatchOffsetY);
    gl.uniform3f(this.celU.uGradeTint, gt[0], gt[1], gt[2]);
    gl.uniform1f(this.celU.uImpactFrame, imp);
    gl.uniform1f(this.celU.uImpactBlack, 0.0);
    gl.uniform3f(this.celU.uSpotOrigin, this.frameSpotOrigin[0], this.frameSpotOrigin[1], this.frameSpotOrigin[2]);
    gl.uniform3f(this.celU.uSpotDir, this.frameSpotDir[0], this.frameSpotDir[1], this.frameSpotDir[2]);
    gl.uniform4f(
      this.celU.uSpotParams,
      this.frameSpotParams[0],
      this.frameSpotParams[1],
      this.frameSpotParams[2],
      this.frameSpotParams[3]
    );
    gl.uniform3f(this.celU.uSpotColor, this.frameSpotColor[0], this.frameSpotColor[1], this.frameSpotColor[2]);
    gl.bindVertexArray(gpu.vao);
    for (let i = 0; i < count; i++) {
      const it = items[i];
      gl.uniformMatrix4fv(this.celU.uModel, false, it.model);
      gl.uniform1f(this.celU.uFlashAmount, it.flashAmt);
      if (it.rimRgb) {
        gl.uniform3fv(this.celU.uRimColor, it.rimRgb);
      }
      gl.drawArrays(gl.TRIANGLES, 0, gpu.vertexCount);
    }

    if (gpu.creaseVertexCount > 0 && shared.creaseAlpha > 0.001) {
      gl.disable(gl.CULL_FACE);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(this.creaseProg);
      gl.uniformMatrix4fv(this.creaseU.uViewProj, false, shared.viewProj);
      gl.uniform1f(this.creaseU.uDepthBias, shared.depthBias);
      gl.uniform3fv(this.creaseU.uInkColor, shared.inkRgb);
      gl.uniform1f(this.creaseU.uAlpha, shared.creaseAlpha);
      gl.uniform3f(this.creaseU.uFogColor, fc[0], fc[1], fc[2]);
      gl.uniform3f(this.creaseU.uFogParams, fp[0], fp[1], fp[2]);
      gl.uniform1f(this.creaseU.uFogScale, shared.fogScale);
      gl.bindVertexArray(gpu.creaseVao);
      for (let i = 0; i < count; i++) {
        gl.uniformMatrix4fv(this.creaseU.uModel, false, items[i].model);
        gl.drawArrays(gl.LINES, 0, gpu.creaseVertexCount);
      }
      gl.disable(gl.BLEND);
    }

    gl.bindVertexArray(null);
    gl.disable(gl.CULL_FACE);
  }

  private drawCelObject(opts: {
    gpu: GpuMesh;
    model: Mat4;
    viewProj: Mat4;
    cameraPos: Vec3;
    inkRgb: Vec3;
    outline: boolean;
    outlineWidth: number;
    outlineDistFactor: number;
    outlineMinClamp: number;
    outlineMaxClamp: number;
    depthBias: number;
    flashAmt: number;
    rimRgb: Vec3;
    lineStrength: number;
    creaseAlpha: number;
    lightMode: number;
    elapsed: number;
    fogScale: number;
    envEmissive?: boolean;
    isViewmodel?: boolean;
    isFloor?: boolean;
    impactBlack?: boolean;
  }): void {
    const gl = this.gl;
    const fc = this.frameFogColor;
    const fp = this.frameFogParams;
    const gt = this.frameGradeTint;
    const isVm = Boolean(opts.isViewmodel);
    const fogScale = isVm ? 0.0 : opts.fogScale;
    const imp = isVm ? 0.0 : this.frameImpactAlpha;
    const emScale = opts.envEmissive ? 0.68 : 1.0;
    const emPulse = opts.envEmissive ? 0.03 : 0.12;

    // Pass 1: Smooth-Normal Inverted-Hull Silhouette Ink Outline
    if (opts.outline) {
      gl.useProgram(this.outlineProg);
      gl.enable(gl.CULL_FACE);
      gl.cullFace(gl.FRONT);
      gl.uniformMatrix4fv(this.outlineU.uModel, false, opts.model);
      gl.uniformMatrix4fv(this.outlineU.uViewProj, false, opts.viewProj);
      gl.uniform1f(this.outlineU.uOutlineWidth, opts.outlineWidth);
      gl.uniform1f(this.outlineU.uOutlineDistFactor, opts.outlineDistFactor);
      gl.uniform1f(this.outlineU.uOutlineMinClamp, opts.outlineMinClamp);
      gl.uniform1f(this.outlineU.uOutlineMaxClamp, opts.outlineMaxClamp);
      gl.uniform3fv(this.outlineU.uInkColor, opts.inkRgb);
      gl.uniform3f(this.outlineU.uFogColor, fc[0], fc[1], fc[2]);
      gl.uniform3f(this.outlineU.uFogParams, fp[0], fp[1], fp[2]);
      gl.uniform1f(this.outlineU.uFogScale, fogScale);
      gl.uniform1f(this.outlineU.uImpactFrame, imp);
      gl.bindVertexArray(opts.gpu.vao);
      gl.drawArrays(gl.TRIANGLES, 0, opts.gpu.vertexCount);
    }

    // Pass 2: 3-Band Cel Shading + Procedural Floor Grid + Camera-Stabilized Hatching + Fresnel Rim + Fog + Grade/Impact
    gl.useProgram(this.celProg);
    gl.enable(gl.CULL_FACE);
    gl.cullFace(gl.BACK);
    gl.uniformMatrix4fv(this.celU.uModel, false, opts.model);
    gl.uniformMatrix4fv(this.celU.uViewProj, false, opts.viewProj);
    gl.uniform3f(this.celU.uLightDir, 0.48, 0.82, 0.42);
    gl.uniform3fv(this.celU.uCameraPos, opts.cameraPos);
    gl.uniform3fv(this.celU.uRimColor, opts.rimRgb);
    gl.uniform3fv(this.celU.uInkColor, opts.inkRgb);
    gl.uniform1f(this.celU.uLineworkStrength, opts.lineStrength);
    gl.uniform1f(this.celU.uFlashAmount, opts.flashAmt);
    gl.uniform1f(this.celU.uPulseTime, opts.elapsed);
    gl.uniform1f(this.celU.uLightMode, opts.lightMode);
    gl.uniform3f(this.celU.uFogColor, fc[0], fc[1], fc[2]);
    gl.uniform3f(this.celU.uFogParams, fp[0], fp[1], fp[2]);
    gl.uniform1f(this.celU.uFogScale, fogScale);
    gl.uniform2f(this.celU.uEmissiveCtrl, emScale, emPulse);
    gl.uniform1f(this.celU.uViewmodel, isVm ? 1.0 : 0.0);
    gl.uniform2f(this.celU.uVmSpin, isVm ? this.vmSpinX : 0.0, isVm ? this.vmSpinY : 0.0);
    if (isVm) {
      gl.uniform3f(this.celU.uCamUp, 0.0, 1.0, 0.0);
      gl.uniform2f(this.celU.uHatchOffset, 0.0, 0.0);
      gl.uniform3f(this.celU.uGradeTint, 1.0, 1.0, 1.0);
    } else {
      gl.uniform3f(this.celU.uCamUp, this.frameCamUp[0], this.frameCamUp[1], this.frameCamUp[2]);
      gl.uniform2f(this.celU.uHatchOffset, this.frameHatchOffsetX, this.frameHatchOffsetY);
      gl.uniform3f(this.celU.uGradeTint, gt[0], gt[1], gt[2]);
    }
    gl.uniform1f(this.celU.uImpactFrame, imp);
    gl.uniform1f(this.celU.uImpactBlack, !isVm && opts.impactBlack ? 1.0 : 0.0);
    gl.uniform1f(this.celU.uIsFloor, opts.isFloor ? 1.0 : 0.0);
    if (isVm) {
      gl.uniform4f(this.celU.uSpotParams, 0.0, 1.0, 0.9, 0.98);
    } else {
      gl.uniform3f(this.celU.uSpotOrigin, this.frameSpotOrigin[0], this.frameSpotOrigin[1], this.frameSpotOrigin[2]);
      gl.uniform3f(this.celU.uSpotDir, this.frameSpotDir[0], this.frameSpotDir[1], this.frameSpotDir[2]);
      gl.uniform4f(
        this.celU.uSpotParams,
        this.frameSpotParams[0],
        this.frameSpotParams[1],
        this.frameSpotParams[2],
        this.frameSpotParams[3]
      );
      gl.uniform3f(this.celU.uSpotColor, this.frameSpotColor[0], this.frameSpotColor[1], this.frameSpotColor[2]);
    }
    gl.bindVertexArray(opts.gpu.vao);
    gl.drawArrays(gl.TRIANGLES, 0, opts.gpu.vertexCount);

    // Pass 3: Hard-Crease Interior Ink Panel Lines
    if (opts.gpu.creaseVertexCount > 0 && opts.creaseAlpha > 0.001) {
      gl.disable(gl.CULL_FACE);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(this.creaseProg);
      gl.uniformMatrix4fv(this.creaseU.uModel, false, opts.model);
      gl.uniformMatrix4fv(this.creaseU.uViewProj, false, opts.viewProj);
      gl.uniform1f(this.creaseU.uDepthBias, opts.depthBias);
      gl.uniform3fv(this.creaseU.uInkColor, opts.inkRgb);
      gl.uniform1f(this.creaseU.uAlpha, opts.creaseAlpha);
      gl.uniform3f(this.creaseU.uFogColor, fc[0], fc[1], fc[2]);
      gl.uniform3f(this.creaseU.uFogParams, fp[0], fp[1], fp[2]);
      gl.uniform1f(this.creaseU.uFogScale, fogScale);
      gl.bindVertexArray(opts.gpu.creaseVao);
      gl.drawArrays(gl.LINES, 0, opts.gpu.creaseVertexCount);
      gl.disable(gl.BLEND);
    }

    gl.bindVertexArray(null);
    gl.disable(gl.CULL_FACE);
  }

  /** V12.0 Zero-GC Ground Contact Blob Shadow Pass (enemies + intact crates) */
  private renderContactShadows(state: RenderFrameState, viewProj: Mat4, inkRgb: Vec3): void {
    const gl = this.gl;
    let shadowBound = false;

    for (let i = 0; i < state.enemies.length; i++) {
      const e = state.enemies[i];
      if (e.dead) continue;
      const groundY = sampleSupportHeight(e.x, e.z, e.y + 0.15, 0.25, state.arenaId);
      if (groundY <= -12) continue;
      const hAbove = Math.max(0, e.y - groundY);
      if (hAbove > 5.5) continue;
      const hFrac = hAbove / 5.5;
      const alpha = 0.42 * (1 - hFrac) * (1 - hFrac * 0.35);
      if (alpha <= 0.01) continue;
      const r = e.bodyRadius * (e.eliteAffix ? 1.24 : 1.12) * (1 - hFrac * 0.32);
      if (!shadowBound) {
        gl.enable(gl.DEPTH_TEST);
        gl.depthFunc(gl.LEQUAL);
        gl.depthMask(false);
        gl.disable(gl.CULL_FACE);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        gl.useProgram(this.shadowProg);
        gl.uniformMatrix4fv(this.shadowU.uViewProj, false, viewProj);
        gl.uniform3f(this.shadowU.uColor, inkRgb[0], inkRgb[1], inkRgb[2]);
        gl.bindVertexArray(this.shadowVao);
        shadowBound = true;
      }
      mat4SetTRSUniformInto(this.mWork, e.x, groundY + 0.028, e.z, 0, 0, 0, r);
      gl.uniformMatrix4fv(this.shadowU.uModel, false, this.mWork);
      gl.uniform1f(this.shadowU.uAlpha, alpha);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    }

    for (let i = 0; i < state.crates.length; i++) {
      const c = state.crates[i];
      if (c.hp <= 0) continue;
      const groundY = sampleSupportHeight(c.x, c.z, c.y + 0.15, 0.25, state.arenaId);
      if (groundY <= -12) continue;
      const hAbove = Math.max(0, c.y - groundY);
      if (hAbove > 5.5) continue;
      const hFrac = hAbove / 5.5;
      const alpha = 0.42 * (1 - hFrac);
      if (alpha <= 0.01) continue;
      const r = c.halfSize * 1.48 * (1 - hFrac * 0.3);
      if (!shadowBound) {
        gl.enable(gl.DEPTH_TEST);
        gl.depthFunc(gl.LEQUAL);
        gl.depthMask(false);
        gl.disable(gl.CULL_FACE);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        gl.useProgram(this.shadowProg);
        gl.uniformMatrix4fv(this.shadowU.uViewProj, false, viewProj);
        gl.uniform3f(this.shadowU.uColor, inkRgb[0], inkRgb[1], inkRgb[2]);
        gl.bindVertexArray(this.shadowVao);
        shadowBound = true;
      }
      mat4SetTRSUniformInto(this.mWork, c.x, groundY + 0.028, c.z, 0, 0, 0, r);
      gl.uniformMatrix4fv(this.shadowU.uModel, false, this.mWork);
      gl.uniform1f(this.shadowU.uAlpha, alpha);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    }

    if (shadowBound) {
      gl.bindVertexArray(null);
      gl.depthFunc(gl.LESS);
      gl.depthMask(true);
      gl.disable(gl.BLEND);
    }
  }

  public render(state: RenderFrameState): Mat4 {
    const gl = this.gl;
    this.resize();
    if (this.worldFboActive) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.worldFbo);
      gl.viewport(0, 0, this.worldW, this.worldH);
    }

    if (state.theme !== this.arenaTheme || state.arenaId !== this.arenaId) {
      this.rebuildArena(state.theme, state.arenaId);
    }

    // Rebuild ViewModel weapon mesh whenever active weapon or its active Maliwan element changes
    if (state.activeWeapon) {
      const nextWeaponKey = `${state.activeWeapon.id}:${state.activeWeapon.element}:${state.activeWeapon.altElement ?? ''}:${state.activeWeapon.isAwm ? 'awm' : 'std'}`;
      if (nextWeaponKey !== this.weaponCacheId) {
        this.disposeMesh(this.weaponGpu);
        const built = buildWeaponMesh(state.activeWeapon);
        this.weaponGpu = this.uploadMesh(built.mesh);
        this.muzzleLocalPos = built.muzzleLocalPos;
        this.laserEmitterLocalPos = built.laserEmitterLocalPos;
        this.flashlightEmitterLocalPos = built.flashlightEmitterLocalPos;
        this.strobeEmitterLocalPos = built.strobeEmitterLocalPos ?? built.flashlightEmitterLocalPos;
        this.weaponAdsOffset = built.adsOffset;
        this.weaponCacheId = nextWeaponKey;
      }
    }

    const lightMode = state.theme === 'light' ? 1.0 : 0.0;
    const lineStrength = state.linework === 'comic' ? 1.0 : 0.26;
    const creaseAlpha = state.linework === 'comic' ? 0.9 : 0.45;
    const inkRgb: Vec3 =
      state.theme === 'light' ? [0.071, 0.086, 0.118] : [0.024, 0.031, 0.047];
    const worldOutlineW = state.linework === 'comic' ? 0.024 : 0.013;

    if (state.theme === 'light') {
      gl.clearColor(0.914, 0.929, 0.953, 1.0);
    } else {
      gl.clearColor(0.055, 0.067, 0.09, 1.0);
    }
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    const aspect = this.getEffectiveAspect();
    const jetBoostAlpha = clamp01(state.jiahaoJetBoostAlpha ?? 0);
    const jetStallAlpha = clamp01(state.jiahaoJetStallAlpha ?? 0);
    const jetFovKick =
      jetBoostAlpha > 0.001
        ? easeOutQuart(jetBoostAlpha) *
          lerp(9.5, 3.8, clamp01(state.viewModel.adsAlpha + (state.viewModel.tacticalStanceAlpha ?? 0) * 0.7))
        : 0;
    const effFovDeg = Math.max(11, Math.min(116, state.fovDeg + state.fovKick + jetFovKick));
    const fovRad = (effFovDeg * Math.PI) / 180;
    mat4PerspectiveInto(this.mProj, fovRad, aspect, 0.14, 240);

    // Apply micro screen shake & spring-damped camera punch strictly during active 'playing' phase (V11 Zero-Shake Guard!)
    const isPlaying = state.phase === 'playing';
    const shakeX = isPlaying && state.shakeMag > 0.001 ? Math.sin(state.elapsed * 73) * state.shakeMag * 0.04 : 0;
    const shakeY = isPlaying && state.shakeMag > 0.001 ? Math.cos(state.elapsed * 89) * state.shakeMag * 0.04 : 0;
    const camYaw = state.yaw + shakeX * 0.18;
    const punchPitch = isPlaying ? state.camPunchPitch : 0;
    const punchRoll = isPlaying ? state.camPunchRoll : 0;
    const effPitch = Math.max(-1.42, Math.min(1.42, state.pitch + punchPitch + shakeY * 0.18));
    const effRoll = state.roll + punchRoll;
    const tpAlpha = isPlaying ? clamp01(state.jiahaoThirdPersonAlpha ?? 0) : 0;
    const tpEmoteP = clamp01(state.viewModel.jiahaoEmoteProgress ?? 0);
    const tpJumpPhase = tpAlpha > 0.001 ? clamp01((tpEmoteP - 0.55) / 0.25) : 0;
    const tpJumpY =
      tpJumpPhase > 0 && tpJumpPhase < 1 ? Math.sin(tpJumpPhase * Math.PI) * 0.52 : 0;

    let eye: Vec3 = [state.eyePos[0], state.eyePos[1] + shakeY * 0.35, state.eyePos[2]];
    let fwd = cameraForward(camYaw, effPitch);
    let right = cameraRight(camYaw);
    let up = cameraUp(camYaw, effPitch);
    let hatchYaw = camYaw;
    let hatchPitch = effPitch;

    if (tpAlpha > 0.001) {
      // V13.1 Smooth 360-deg orbitable third-person camera centered on Weilong's jump-shot showcase
      const tpYaw = state.jiahaoEmoteCamYaw;
      const tpPitch = state.jiahaoEmoteCamPitch;
      const tpFwd = cameraForward(tpYaw, tpPitch);
      const tpRight = cameraRight(tpYaw);
      const tpUp = cameraUp(tpYaw, tpPitch);
      const pivX = state.playerX;
      const pivY = state.playerY + 1.32 + tpJumpY * 0.42;
      const pivZ = state.playerZ;
      const tpDist = Math.max(0.75, state.jiahaoEmoteCamDist) * tpAlpha;
      const tpEyeX = pivX - tpFwd[0] * tpDist;
      const tpEyeY = pivY - tpFwd[1] * tpDist;
      const tpEyeZ = pivZ - tpFwd[2] * tpDist;

      eye = [
        lerp(eye[0], tpEyeX, tpAlpha),
        lerp(eye[1], tpEyeY, tpAlpha),
        lerp(eye[2], tpEyeZ, tpAlpha),
      ];
      fwd = tpFwd;
      right = tpRight;
      up = tpUp;
      hatchYaw = tpYaw;
      hatchPitch = tpPitch;
    } else if (Math.abs(effRoll) > 0.0005) {
      const cr = Math.cos(effRoll);
      const sr = Math.sin(effRoll);
      const r0 = right;
      const u0 = up;
      // Rotate BOTH orthonormal basis vectors around fwd to match mat4LookAt cleanly (zero sky dome shear)
      right = [
        r0[0] * cr - u0[0] * sr,
        r0[1] * cr - u0[1] * sr,
        r0[2] * cr - u0[2] * sr,
      ];
      up = [
        u0[0] * cr + r0[0] * sr,
        u0[1] * cr + r0[1] * sr,
        u0[2] * cr + r0[2] * sr,
      ];
    }

    // V13.5 Per-frame GPU tactical flashlight & strobe spotlight setup (world illumination; stays live in pause for real-time tuning!)
    const canSpot = state.phase === 'playing' || state.phase === 'paused';
    const spotIntensity = canSpot && tpAlpha < 0.05 ? Math.max(0, state.flashlightIntensity ?? 0) : 0;
    if (spotIntensity > 0.001) {
      this.frameSpotOrigin[0] = eye[0] + right[0] * 0.14 - up[0] * 0.08;
      this.frameSpotOrigin[1] = eye[1] + right[1] * 0.14 - up[1] * 0.08;
      this.frameSpotOrigin[2] = eye[2] + right[2] * 0.14 - up[2] * 0.08;
      this.frameSpotDir[0] = fwd[0];
      this.frameSpotDir[1] = fwd[1];
      this.frameSpotDir[2] = fwd[2];
      const isStrobeLight = Boolean(state.flashlightStrobeColor);
      const coneScale = Math.max(0.45, Math.min(2.2, state.flashlightConeScale ?? 1.0));
      this.frameSpotParams[0] = spotIntensity;
      this.frameSpotParams[1] = Math.max(8, state.flashlightRange || 30);
      // Wide clean outer spill + bright central tactical hotspot (scaled by coneScale for both flashlight & 少爷爆闪)
      this.frameSpotParams[2] = isStrobeLight
        ? Math.cos(Math.min(1.24, 0.61 * coneScale))
        : Math.cos(Math.min(1.18, 0.544 * coneScale));
      this.frameSpotParams[3] = isStrobeLight
        ? Math.cos(Math.min(1.02, 0.34 * coneScale))
        : Math.cos(Math.min(0.95, 0.261 * coneScale));
      if (isStrobeLight && state.flashlightEyeCare) {
        // Low-blue warm soft white for eye-care strobe mode
        this.frameSpotColor[0] = 1.0;
        this.frameSpotColor[1] = 0.93;
        this.frameSpotColor[2] = 0.80;
      } else if (isStrobeLight) {
        this.frameSpotColor[0] = 0.84;
        this.frameSpotColor[1] = 0.97;
        this.frameSpotColor[2] = 1.0;
      } else {
        this.frameSpotColor[0] = 0.96;
        this.frameSpotColor[1] = 0.985;
        this.frameSpotColor[2] = 1.0;
      }
    } else {
      this.frameSpotParams[0] = 0;
    }

    const lookTarget: Vec3 =
      tpAlpha > 0.001
        ? [
            lerp(eye[0] + fwd[0], state.playerX, tpAlpha),
            lerp(eye[1] + fwd[1], state.playerY + 1.32 + tpJumpY * 0.42, tpAlpha),
            lerp(eye[2] + fwd[2], state.playerZ, tpAlpha),
          ]
        : [eye[0] + fwd[0], eye[1] + fwd[1], eye[2] + fwd[2]];
    mat4LookAtInto(this.mView, eye, lookTarget, up);
    mat4MulInto(this.mViewProj, this.mProj, this.mView);
    mat4Copy(this.lastViewProj, this.mViewProj);
    const viewProj = this.mViewProj;

    // V12.0 Per-arena & per-theme atmospheric fog + camera-stabilized hatching state (zero-GC in-place writes)
    this.frameCamUp[0] = up[0];
    this.frameCamUp[1] = up[1];
    this.frameCamUp[2] = up[2];
    this.frameHatchOffsetX = hatchYaw * 240.0;
    this.frameHatchOffsetY = hatchPitch * 240.0;

    if (state.arenaId === 'citadel') {
      this.frameFogParams[0] = 18;
      this.frameFogParams[1] = 92;
      this.frameFogParams[2] = 0.56;
    } else if (state.arenaId === 'sky-islands') {
      this.frameFogParams[0] = 22;
      this.frameFogParams[1] = 120;
      this.frameFogParams[2] = 0.52;
    } else if (state.arenaId === 'train-heist') {
      this.frameFogParams[0] = 20;
      this.frameFogParams[1] = 105;
      this.frameFogParams[2] = 0.58;
    } else if (state.arenaId === 'train-foundry') {
      this.frameFogParams[0] = 20;
      this.frameFogParams[1] = 100;
      this.frameFogParams[2] = 0.58;
    } else if (state.arenaId === 'train-orbital') {
      this.frameFogParams[0] = 20;
      this.frameFogParams[1] = 105;
      this.frameFogParams[2] = 0.54;
    } else {
      this.frameFogParams[0] = 18;
      this.frameFogParams[1] = 95;
      this.frameFogParams[2] = 0.55;
    }

    if (state.theme === 'light') {
      this.frameFogColor[0] = 0.84;
      this.frameFogColor[1] = 0.88;
      this.frameFogColor[2] = 0.93;
    } else if (state.arenaId === 'citadel') {
      this.frameFogColor[0] = 0.32;
      this.frameFogColor[1] = 0.11;
      this.frameFogColor[2] = 0.11;
    } else if (state.arenaId === 'sky-islands') {
      this.frameFogColor[0] = 0.15;
      this.frameFogColor[1] = 0.16;
      this.frameFogColor[2] = 0.29;
    } else if (state.arenaId === 'train-heist') {
      this.frameFogColor[0] = 0.34;
      this.frameFogColor[1] = 0.20;
      this.frameFogColor[2] = 0.18;
    } else if (state.arenaId === 'train-foundry') {
      this.frameFogColor[0] = 0.28;
      this.frameFogColor[1] = 0.14;
      this.frameFogColor[2] = 0.12;
    } else if (state.arenaId === 'train-orbital') {
      this.frameFogColor[0] = 0.12;
      this.frameFogColor[1] = 0.20;
      this.frameFogColor[2] = 0.28;
    } else {
      this.frameFogColor[0] = 0.16;
      this.frameFogColor[1] = 0.19;
      this.frameFogColor[2] = 0.24;
    }

    // V12.1 P2-3 Per-Mode Comic Color Grading Tint (applied to world geometry only; ViewModels stay [1,1,1])
    if (state.arenaId === 'plaza') {
      this.frameGradeTint[0] = 0.95;
      this.frameGradeTint[1] = 0.99;
      this.frameGradeTint[2] = 1.05;
    } else if (state.arenaId === 'sky-islands') {
      this.frameGradeTint[0] = 0.96;
      this.frameGradeTint[1] = 0.95;
      this.frameGradeTint[2] = 1.07;
    } else if (state.arenaId === 'train-heist' || state.arenaId === 'train-orbital') {
      this.frameGradeTint[0] = 1.06;
      this.frameGradeTint[1] = 0.98;
      this.frameGradeTint[2] = 0.90;
    } else if (state.arenaId === 'citadel' || state.arenaId === 'train-foundry') {
      this.frameGradeTint[0] = 1.06;
      this.frameGradeTint[1] = 0.93;
      this.frameGradeTint[2] = 0.92;
    } else {
      // speedrun-* crisp clean neutral
      this.frameGradeTint[0] = 1.0;
      this.frameGradeTint[1] = 1.01;
      this.frameGradeTint[2] = 1.02;
    }

    // V12.1 P2-1 Kill Impact Frame (<= 16ms): strictly gated by user photosensitivity toggle & active playing phase
    const rawImpact = state.impactFrameAlpha ?? 0;
    this.frameImpactAlpha =
      this.impactFrameEnabled && state.phase === 'playing' && rawImpact > 0.001 ? clamp01(rawImpact) : 0.0;

    // Ensure clean depth state before opaque world geometry (Early-Z Sky Dome runs after opaque pass!)
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LESS);
    gl.depthMask(true);

    // V11.6 Per-preset cel/outline/crease budget (Enemies & ViewModel always retain full crisp silhouettes!)
    const preset = this.graphicsPreset;
    const arenaPropsOutline = preset === 'ultra';
    const worldCreaseAlpha = preset === 'esports' || preset === 'potato' ? 0 : creaseAlpha;
    const propOutline = preset !== 'potato';
    const propCreaseAlpha = preset === 'potato' ? 0 : creaseAlpha;
    const allowKnifeSmear = preset !== 'potato';

    const identity = this.identityMat;
    const arenaRim: Vec3 =
      state.arenaId === 'citadel'
        ? state.theme === 'light'
          ? [0.82, 0.2, 0.22]
          : [1.0, 0.3, 0.22]
        : state.arenaId === 'train-foundry'
          ? [1.0, 0.36, 0.14]
          : state.arenaId === 'train-orbital'
            ? [0.0, 0.88, 1.0]
            : state.arenaId === 'train-heist'
              ? state.theme === 'light'
                ? [0.86, 0.54, 0.1]
                : [1.0, 0.66, 0.16]
          : state.arenaId === 'speedrun-2'
            ? [0.74, 0.38, 1.0]
            : state.arenaId === 'speedrun-3'
              ? [1.0, 0.44, 0.16]
              : state.arenaId === 'speedrun-5'
                ? [1.0, 0.28, 0.38]
                : state.theme === 'light'
                  ? [0.0, 0.49, 0.66]
                  : [0.0, 0.72, 0.92];

    // =========================================================================
    // PASS 1+2+3: Static Arena (Arch without Pass 1 hull + Props with preset budget)
    // =========================================================================
    if (this.arenaArchGpu) {
      this.drawCelObject({
        gpu: this.arenaArchGpu,
        model: identity,
        viewProj,
        cameraPos: eye,
        inkRgb,
        outline: false,
        outlineWidth: 0,
        outlineDistFactor: 0.08,
        outlineMinClamp: 0.4,
        outlineMaxClamp: 2.5,
        depthBias: 0.0018,
        flashAmt: 0,
        rimRgb: arenaRim,
        lineStrength,
        creaseAlpha: worldCreaseAlpha * 0.85,
        lightMode,
        elapsed: state.elapsed,
        fogScale: 1.0,
        envEmissive: true,
        isFloor: true,
      });
    }

    if (this.arenaPropsGpu) {
      this.drawCelObject({
        gpu: this.arenaPropsGpu,
        model: identity,
        viewProj,
        cameraPos: eye,
        inkRgb,
        outline: arenaPropsOutline,
        outlineWidth: worldOutlineW * 0.8,
        outlineDistFactor: 0.075,
        outlineMinClamp: 0.45,
        outlineMaxClamp: 2.6,
        depthBias: 0.002,
        flashAmt: 0,
        rimRgb: arenaRim,
        lineStrength,
        creaseAlpha: worldCreaseAlpha,
        lightMode,
        elapsed: state.elapsed,
        fogScale: 1.0,
        envEmissive: true,
      });
    }

    // Supply Crates (batched across 3 passes, zero-GC pool)
    if (state.crates.length > 0) {
      let crateCount = 0;
      for (const c of state.crates) {
        if (c.hp <= 0) continue;
        const it = this.acquireBatchItem(crateCount++, c.flash);
        mat4SetTranslateInto(it.model, c.x, c.y, c.z);
      }
      this.drawCelBatch(
        this.crateGpu,
        this.batchItemsPool,
        {
          viewProj,
          cameraPos: eye,
          inkRgb,
          outline: propOutline,
          outlineWidth: worldOutlineW,
          outlineDistFactor: 0.08,
          outlineMinClamp: 0.45,
          outlineMaxClamp: 2.4,
          depthBias: 0.002,
          rimRgb: [0.0, 0.82, 1.0],
          lineStrength,
          creaseAlpha: propCreaseAlpha,
          lightMode,
          elapsed: state.elapsed,
          fogScale: 0.35,
        },
        crateCount
      );
    }

    // Grav-Lift Jump Pads (batched across 3 passes, zero-GC pool)
    if (state.jumpPads.length > 0) {
      const jpCount = state.jumpPads.length;
      for (let i = 0; i < jpCount; i++) {
        const jp = state.jumpPads[i];
        const launchFlash = Math.max(0, Math.min(1, jp.cooldown / 0.75));
        const it = this.acquireBatchItem(i, Math.min(0.85, launchFlash * 0.85));
        mat4SetTranslateInto(it.model, jp.x, jp.y, jp.z);
      }
      this.drawCelBatch(
        this.jumpPadGpu,
        this.batchItemsPool,
        {
          viewProj,
          cameraPos: eye,
          inkRgb,
          outline: propOutline,
          outlineWidth: worldOutlineW,
          outlineDistFactor: 0.08,
          outlineMinClamp: 0.45,
          outlineMaxClamp: 2.3,
          depthBias: 0.002,
          rimRgb: [0.0, 0.88, 1.0],
          lineStrength,
          creaseAlpha: propCreaseAlpha,
          lightMode,
          elapsed: state.elapsed,
          fogScale: 0.35,
        },
        jpCount
      );
    }

    // BL4 Grapple Anchor Target Beacons (batched across 3 passes, zero-GC pool)
    if (state.grappleAnchors.length > 0) {
      const anchorCount = state.grappleAnchors.length;
      for (let aIdx = 0; aIdx < anchorCount; aIdx++) {
        const anc = state.grappleAnchors[aIdx];
        const hover = Math.sin(state.elapsed * 2.6 + aIdx * 1.1) * 0.14;
        const it = this.acquireBatchItem(aIdx, 0.12 + 0.12 * Math.sin(state.elapsed * 5.0 + aIdx));
        mat4SetTRSUniformInto(it.model, anc.x, anc.y + hover, anc.z, state.elapsed * 1.15 + aIdx * 0.7, 0, 0, 1);
      }
      this.drawCelBatch(
        this.grappleAnchorGpu,
        this.batchItemsPool,
        {
          viewProj,
          cameraPos: eye,
          inkRgb,
          outline: propOutline,
          outlineWidth: worldOutlineW,
          outlineDistFactor: 0.08,
          outlineMinClamp: 0.45,
          outlineMaxClamp: 2.6,
          depthBias: 0.002,
          rimRgb: [0.0, 0.92, 1.0],
          lineStrength,
          creaseAlpha: propCreaseAlpha,
          lightMode,
          elapsed: state.elapsed,
          fogScale: 0.35,
        },
        anchorCount
      );
    }

    // Vault Portal Gate (Stage 1 -> Stage 2 & Campaign Next-Stage warp gate when active)
    if (state.vaultPortal && state.vaultPortal.active) {
      const vp = state.vaultPortal;
      const vpRimRgb = vp.accentRgb ?? [0.0, 0.92, 1.0];
      this.drawCelObject({
        gpu: this.vaultPortalGpu,
        model: mat4SetTranslateInto(this.mWork, vp.x, vp.y, vp.z),
        viewProj,
        cameraPos: eye,
        inkRgb,
        outline: propOutline,
        outlineWidth: worldOutlineW,
        outlineDistFactor: 0.085,
        outlineMinClamp: 0.5,
        outlineMaxClamp: 3.0,
        depthBias: 0.0022,
        flashAmt: Math.min(0.7, 0.15 + vp.pulse * 0.45 + 0.1 * Math.sin(state.elapsed * 6)),
        rimRgb: vpRimRgb,
        lineStrength,
        creaseAlpha: propCreaseAlpha,
        lightMode,
        elapsed: state.elapsed,
        fogScale: 0.35,
      });
    }

    // Moxxi Slot Machine Arcade Cabinet (faces arena center; hidden when parked below void)
    if (state.slotMachine.y > -50) {
      const sm = state.slotMachine;
      const slotYaw = Math.atan2(-sm.x, -sm.z);
      const isSpin = sm.spinningTimer > 0;
      const jx = isSpin ? Math.sin(state.elapsed * 64) * 0.045 : 0;
      const jz = isSpin ? Math.cos(state.elapsed * 72) * 0.045 : 0;
      const jy = isSpin ? Math.abs(Math.sin(state.elapsed * 36)) * 0.04 : 0;
      const model = mat4SetTRSUniformInto(this.mWork, sm.x + jx, sm.y + jy, sm.z + jz, slotYaw, 0, 0, 1);
      const flashAmt = isSpin
        ? 0.25 + 0.35 * Math.abs(Math.sin(state.elapsed * 26))
        : sm.lastOutcomeTimer > 0
          ? Math.min(0.65, sm.lastOutcomeTimer * 0.4)
          : 0.05;
      this.drawCelObject({
        gpu: this.slotMachineGpu,
        model,
        viewProj,
        cameraPos: eye,
        inkRgb,
        outline: propOutline,
        outlineWidth: worldOutlineW,
        outlineDistFactor: 0.08,
        outlineMinClamp: 0.45,
        outlineMaxClamp: 2.5,
        depthBias: 0.002,
        flashAmt,
        rimRgb: sm.lastOutcome === 'bomb' && sm.lastOutcomeTimer > 0 ? [1.0, 0.25, 0.2] : [1.0, 0.72, 0.12],
        lineStrength,
        creaseAlpha: propCreaseAlpha,
        lightMode,
        elapsed: state.elapsed,
        fogScale: 0.35,
      });
    }

    // Marcus Weapon Forge Upgrade Station (faces arena center; hidden when parked below void)
    if (state.upgradeStation.y > -50) {
      const us = state.upgradeStation;
      const forgeYaw = Math.atan2(-us.x, -us.z);
      const model = mat4SetTRSUniformInto(this.mWork, us.x, us.y, us.z, forgeYaw, 0, 0, 1);
      this.drawCelObject({
        gpu: this.upgradeStationGpu,
        model,
        viewProj,
        cameraPos: eye,
        inkRgb,
        outline: propOutline,
        outlineWidth: worldOutlineW,
        outlineDistFactor: 0.08,
        outlineMinClamp: 0.45,
        outlineMaxClamp: 2.5,
        depthBias: 0.002,
        flashAmt: Math.min(0.85, us.flash * 1.1),
        rimRgb: [0.0, 0.85, 1.0],
        lineStrength,
        creaseAlpha: propCreaseAlpha,
        lightMode,
        elapsed: state.elapsed,
        fogScale: 0.35,
      });
    }

    // V10/V11.2 Mode Objective Nodes (sky-core, train-engine, extract-pod, finish-gate, checkpoint — strictly uniform scale)
    for (const node of state.objectiveNodes) {
      if (!node.active && node.kind !== 'checkpoint') continue;
      if (node.completed && node.kind !== 'checkpoint') continue;
      if (node.kind !== 'checkpoint' && node.maxHp > 0 && node.hp <= 0) continue;

      const hoverY =
        node.kind === 'sky-core'
          ? Math.sin(state.elapsed * 2.8 + node.x * 0.18 + node.z * 0.12) * 0.18
          : 0;
      const jitterX =
        node.kind === 'train-engine' && node.flash > 0.02
          ? Math.sin(state.elapsed * 68) * 0.07 * node.flash
          : 0;
      const popScale = 1.0 + Math.min(0.12, node.flash * 0.08);

      const nodeYaw =
        node.kind === 'sky-core'
          ? state.elapsed * 0.85 + node.x * 0.1
          : node.kind === 'extract-pod'
            ? state.elapsed * 0.32
            : 0;
      const model = mat4SetTRSUniformInto(
        this.mWork,
        node.x + jitterX,
        node.y + hoverY,
        node.z,
        nodeYaw,
        0,
        0,
        popScale
      );

      const finishUnlocked = node.kind === 'finish-gate' && state.speedrunTargetsLeft === 0;
      const nodeRim: Vec3 =
        node.kind === 'checkpoint'
          ? node.completed
            ? [0.14, 1.0, 0.58]
            : [0.0, 0.88, 1.0]
          : node.kind === 'sky-core'
            ? [0.0, 0.92, 1.0]
            : node.kind === 'train-engine'
              ? node.locked
                ? [0.0, 0.86, 1.0]
                : [1.0, 0.38, 0.14]
              : node.kind === 'extract-pod'
                ? [0.12, 1.0, 0.58]
                : finishUnlocked
                  ? [1.0, 0.84, 0.14]
                  : [0.56, 0.44, 0.98];
      const baseFlash =
        node.kind === 'checkpoint'
          ? node.completed
            ? 0.24 + 0.12 * Math.sin(state.elapsed * 6.0)
            : 0.1 + 0.08 * Math.sin(state.elapsed * 4.5)
          : node.kind === 'extract-pod' || finishUnlocked
            ? 0.22 + 0.16 * Math.sin(state.elapsed * 8.5)
            : 0.08 + 0.06 * Math.sin(state.elapsed * 5.0);

      this.drawCelObject({
        gpu: this.objectiveNodeGpus[node.kind],
        model,
        viewProj,
        cameraPos: eye,
        inkRgb,
        outline: true,
        outlineWidth: worldOutlineW,
        outlineDistFactor: 0.085,
        outlineMinClamp: 0.5,
        outlineMaxClamp: 3.1,
        depthBias: 0.0022,
        flashAmt: Math.min(0.88, Math.max(node.flash * 5.5, baseFlash)),
        rimRgb: nodeRim,
        lineStrength,
        creaseAlpha,
        lightMode,
        elapsed: state.elapsed,
        fogScale: 0.35,
      });
    }

    // V10 Train & Foundry Laser Gate Wall Emitter Nodes (strictly uniform scale)
    for (const lg of state.trainLasers) {
      if (!lg.active) continue;
      const midY = (lg.yLow + lg.yHigh) * 0.5;
      const eScale = lg.beamOn ? 0.82 : 0.48;
      const eFlash = lg.beamOn ? 0.58 + 0.26 * Math.sin(state.elapsed * 32) : 0.12 + 0.1 * Math.sin(state.elapsed * 8);
      for (const ex of [lg.minX, lg.maxX]) {
        const model = mat4SetTRSUniformInto(
          this.mWork,
          ex,
          midY,
          lg.z,
          state.elapsed * (lg.beamOn ? 5.5 : 1.5),
          0,
          0,
          eScale
        );
        this.drawCelObject({
          gpu: this.projRedGpu,
          model,
          viewProj,
          cameraPos: eye,
          inkRgb,
          outline: true,
          outlineWidth: worldOutlineW,
          outlineDistFactor: 0.08,
          outlineMinClamp: 0.45,
          outlineMaxClamp: 2.3,
          depthBias: 0.002,
          flashAmt: eFlash,
          rimRgb: lg.beamOn ? [1.0, 0.2, 0.16] : [0.55, 0.16, 0.18],
          lineStrength,
          creaseAlpha: 0.5,
          lightMode,
          elapsed: state.elapsed,
          fogScale: 0.35,
        });
      }
    }

    // V10/V11.2 Train Routes 24 Rushing Parallax Spires / Orbital Monoliths / Molten Crags (strictly uniform scale!)
    if (isTrainArenaId(state.arenaId)) {
      const zMin = -160;
      const zSpan = 220; // wraps cleanly across [-160, +60]
      const isOrbital = state.arenaId === 'train-orbital';
      const isFoundry = state.arenaId === 'train-foundry';
      const spireCount = 24;
      for (let i = 0; i < spireCount; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        const hashA = ((i * 37 + 13) % 100) / 100;
        const hashB = ((i * 53 + 7) % 100) / 100;
        const xPos = side * ((isOrbital ? 22 : 18) + hashA * 30);
        const baseZ = (i / spireCount) * zSpan;
        const zWrapped = zMin + ((((baseZ + state.trainScrollDist) % zSpan) + zSpan) % zSpan);
        const s = 0.85 + hashB * 0.92;
        const yawR = side < 0 ? 0.18 + hashA * 0.5 : Math.PI - 0.18 - hashA * 0.5;
        const it = this.acquireBatchItem(i, 0);
        mat4SetTRSUniformInto(it.model, xPos, isOrbital ? -16.5 : -14.5, zWrapped, yawR, 0, 0, s);
      }
      this.drawCelBatch(
        this.desertSpireGpu,
        this.batchItemsPool,
        {
          viewProj,
          cameraPos: eye,
          inkRgb,
          outline: propOutline,
          outlineWidth: worldOutlineW * 0.8,
          outlineDistFactor: 0.085,
          outlineMinClamp: 0.5,
          outlineMaxClamp: 3.0,
          depthBias: 0.0022,
          rimRgb: isOrbital ? [0.0, 0.88, 1.0] : isFoundry ? [1.0, 0.28, 0.14] : [1.0, 0.58, 0.22],
          lineStrength,
          creaseAlpha: worldCreaseAlpha * 0.85,
          lightMode,
          elapsed: state.elapsed,
          fogScale: 1.0,
          envEmissive: true,
        },
        spireCount
      );
    }

    // V9 Rift Pylons (towering violet-obsidian obelisks with hit flash)
    for (const py of state.riftPylons) {
      if (!py.active || py.hp <= 0) continue;
      const model = mat4SetTRSUniformInto(this.mWork, py.x, py.y, py.z, state.elapsed * 0.35 + py.id * 1.1, 0, 0, 1);
      this.drawCelObject({
        gpu: this.pylonGpu,
        model,
        viewProj,
        cameraPos: eye,
        inkRgb,
        outline: true,
        outlineWidth: worldOutlineW,
        outlineDistFactor: 0.085,
        outlineMinClamp: 0.5,
        outlineMaxClamp: 3.0,
        depthBias: 0.0022,
        flashAmt: Math.min(0.88, Math.max(py.flash * 5.5, 0.08 + 0.08 * Math.sin(state.elapsed * 6.5 + py.id))),
        rimRgb: [0.78, 0.38, 1.0],
        lineStrength,
        creaseAlpha,
        lightMode,
        elapsed: state.elapsed,
        fogScale: 0.35,
      });
    }

    // V9 Challenge Vault Shrine (Mountain cyan crystal OR Blood crimson chalice — dimmed when used)
    if (state.vaultShrine) {
      const sh = state.vaultShrine;
      const shYaw = Math.atan2(-sh.x, -sh.z);
      const model = mat4SetTRSUniformInto(this.mWork, sh.x, sh.y, sh.z, shYaw, 0, 0, 1);
      const shGpu = sh.kind === 'mountain' ? this.shrineMountainGpu : this.shrineBloodGpu;
      const shMeta = SHRINE_META[sh.kind];
      const shRim: Vec3 = sh.used ? [0.24, 0.28, 0.36] : shMeta.rgb;
      const shFlash = sh.used
        ? 0.0
        : Math.min(0.68, 0.12 + sh.pulse * 0.42 + 0.1 * Math.sin(state.elapsed * 5.2 + sh.id));
      this.drawCelObject({
        gpu: shGpu,
        model,
        viewProj,
        cameraPos: eye,
        inkRgb,
        outline: propOutline,
        outlineWidth: worldOutlineW,
        outlineDistFactor: 0.08,
        outlineMinClamp: 0.45,
        outlineMaxClamp: 2.7,
        depthBias: 0.002,
        flashAmt: shFlash,
        rimRgb: shRim,
        lineStrength,
        creaseAlpha: propCreaseAlpha,
        lightMode,
        elapsed: state.elapsed,
        fogScale: 0.35,
      });
    }

    // V9 Airborne Vault Coins (spinning golden faceted coins — strictly uniform scale)
    for (const vc of state.vaultCoins) {
      const model = mat4SetTRSUniformInto(
        this.mWork,
        vc.x,
        vc.y,
        vc.z,
        vc.spin,
        Math.sin(vc.spin * 0.6) * 0.32,
        0,
        1.06
      );
      this.drawCelObject({
        gpu: this.coinGpu,
        model,
        viewProj,
        cameraPos: eye,
        inkRgb,
        outline: true,
        outlineWidth: worldOutlineW * 1.15,
        outlineDistFactor: 0.08,
        outlineMinClamp: 0.5,
        outlineMaxClamp: 2.6,
        depthBias: 0.002,
        flashAmt: 0.28 + 0.24 * Math.sin(state.elapsed * 26 + vc.id),
        rimRgb: [1.0, 0.86, 0.14],
        lineStrength,
        creaseAlpha,
        lightMode,
        elapsed: state.elapsed,
        fogScale: 0.35,
      });
    }

    // V9 Parried Counter-Blast Projectiles (blazing spinning golden-red rockets — uniform scale)
    for (const pp of state.parriedProjectiles) {
      const model = mat4SetTRSUniformInto(
        this.mWork,
        pp.x,
        pp.y,
        pp.z,
        state.elapsed * 16 + pp.id,
        state.elapsed * 12,
        0,
        1.65
      );
      this.drawCelObject({
        gpu: this.projGoldGpu,
        model,
        viewProj,
        cameraPos: eye,
        inkRgb,
        outline: true,
        outlineWidth: worldOutlineW * 1.2,
        outlineDistFactor: 0.08,
        outlineMinClamp: 0.5,
        outlineMaxClamp: 2.8,
        depthBias: 0.002,
        flashAmt: 0.58 + 0.28 * Math.sin(state.elapsed * 36 + pp.id),
        rimRgb: pp.rgb,
        lineStrength,
        creaseAlpha: 0.6,
        lightMode,
        elapsed: state.elapsed,
        fogScale: 0.35,
      });
    }

    // V9 Micro-Missile Enchant Homing Rockets (uniformly scaled missile mesh oriented along velocity)
    for (const mm of state.microMissiles) {
      const horiz = Math.hypot(mm.vx, mm.vz);
      const mYaw = horiz > 0.05 ? Math.atan2(mm.vx, mm.vz) : 0;
      const mPitch = horiz > 0.05 ? -Math.atan2(mm.vy, horiz) : 0;
      const model = mat4SetTRSUniformInto(
        this.mWork,
        mm.x,
        mm.y,
        mm.z,
        mYaw,
        mPitch,
        state.elapsed * 16 + mm.id,
        0.62
      );
      this.drawCelObject({
        gpu: this.missileGpu,
        model,
        viewProj,
        cameraPos: eye,
        inkRgb,
        outline: true,
        outlineWidth: worldOutlineW * 0.95,
        outlineDistFactor: 0.08,
        outlineMinClamp: 0.45,
        outlineMaxClamp: 2.3,
        depthBias: 0.002,
        flashAmt: 0.34 + 0.2 * Math.sin(state.elapsed * 28 + mm.id),
        rimRgb: mm.rgb,
        lineStrength,
        creaseAlpha,
        lightMode,
        elapsed: state.elapsed,
        fogScale: 0.35,
      });
    }

    // V13.1 Third-Person Articulated Weilong (嘉豪) Iced Black Tea Chug + Basketball Jump-Shot Showcase (0 GC!)
    if (tpAlpha > 0.03 && state.viewModel.jiahaoEmoteKind === 'iced-tea-shot') {
      const p = tpEmoteP;
      const bodyRotY = -state.jiahaoEmoteBodyYaw;
      const bottleReleased = Boolean(state.viewModel.jiahaoEmoteBottleReleased) || p >= 0.68;

      // Phases: Act 1 Chug (0..0.42), Act 2a Squat Gather (0.42..0.56), Act 2b Jump-Shot Leap (0.55..0.80, release @ 0.68), Act 3 Follow-Through & Relax (0.68..1.00)
      const chugIn = smoothstep(0.0, 0.13, p);
      const chugOut = 1 - smoothstep(0.37, 0.45, p);
      const chug = chugIn * chugOut;
      const gulpWave =
        p >= 0.15 && p <= 0.39
          ? Math.pow(Math.max(0, Math.sin(((p - 0.15) / 0.24) * Math.PI * 3)), 2)
          : 0;
      const squat =
        p >= 0.42 && p <= 0.58 ? Math.sin(smoothstep(0.42, 0.58, p) * Math.PI) : 0;
      const airAmt = tpJumpPhase > 0 && tpJumpPhase < 1 ? Math.sin(tpJumpPhase * Math.PI) : 0;
      const landBend =
        p >= 0.78 && p <= 0.9 ? Math.sin(smoothstep(0.78, 0.9, p) * Math.PI) : 0;
      const gatherT = smoothstep(0.41, 0.55, p);
      const extendT = smoothstep(0.55, 0.68, p);
      const flickT = smoothstep(0.68, 0.73, p);
      const relaxT = smoothstep(0.87, 1.0, p);

      const pelvisY = 0.88 - squat * 0.14 - landBend * 0.08 + tpJumpY;
      const torsoPitch = -squat * 0.16 + airAmt * 0.06 - landBend * 0.08 + chug * 0.07;
      const torsoRoll = chug * -0.05;

      // 1. Torso + Emerald Jet Thruster Pack + Slung AWM Sniper
      mat4SetTRSUniformInto(
        this.mCharRoot,
        state.playerX,
        state.playerY + pelvisY,
        state.playerZ,
        bodyRotY,
        torsoPitch,
        torsoRoll,
        1.0
      );
      this.drawCelObject({
        gpu: this.jiahaoTorsoGpu,
        model: this.mCharRoot,
        viewProj,
        cameraPos: eye,
        inkRgb,
        outline: true,
        outlineWidth: worldOutlineW * 1.15,
        outlineDistFactor: 0.08,
        outlineMinClamp: 0.5,
        outlineMaxClamp: 2.2,
        depthBias: 0.002,
        flashAmt: 0.02,
        rimRgb: AWM_RIM,
        lineStrength,
        creaseAlpha,
        lightMode,
        elapsed: state.elapsed,
        fogScale: 0.2,
      });

      // 2. Articulated Head & Glowing Visor (tilts back during chug, looks up tracking the jump-shot!)
      const headPitch =
        chug * 0.44 + gulpWave * 0.14 + (gatherT * 0.24 - relaxT * 0.24) * (1 - chug);
      mat4SetTRSUniformInto(this.mCharJoint, 0, 0.58, 0, 0, headPitch, 0, 1.0);
      mat4MulInto(this.mWork, this.mCharRoot, this.mCharJoint);
      this.drawCelObject({
        gpu: this.jiahaoHeadGpu,
        model: this.mWork,
        viewProj,
        cameraPos: eye,
        inkRgb,
        outline: true,
        outlineWidth: worldOutlineW * 1.15,
        outlineDistFactor: 0.08,
        outlineMinClamp: 0.5,
        outlineMaxClamp: 2.2,
        depthBias: 0.002,
        flashAmt: 0.02,
        rimRgb: AWM_RIM,
        lineStrength,
        creaseAlpha,
        lightMode,
        elapsed: state.elapsed,
        fogScale: 0.2,
      });

      // 3. Left & Right Articulated Legs (squat bend -> mid-air jump-shot hang -> soft landing cushion)
      const leftThighX = -torsoPitch + squat * 0.58 + landBend * 0.34 + airAmt * 0.22;
      const leftShinX = -squat * 1.16 - landBend * 0.68 - airAmt * 0.42;
      const rightThighX = -torsoPitch + squat * 0.58 + landBend * 0.34 - airAmt * 0.12;
      const rightShinX = -squat * 1.16 - landBend * 0.68 - airAmt * 0.32;

      // Left Thigh + Shin/Boot
      mat4SetTRSUniformInto(this.mCharJoint, -0.125, -0.02, 0, 0, leftThighX, -0.04, 1.0);
      mat4MulInto(this.mCharLimb, this.mCharRoot, this.mCharJoint);
      this.drawCelObject({
        gpu: this.jiahaoLegUpperGpu,
        model: this.mCharLimb,
        viewProj,
        cameraPos: eye,
        inkRgb,
        outline: true,
        outlineWidth: worldOutlineW * 1.1,
        outlineDistFactor: 0.08,
        outlineMinClamp: 0.5,
        outlineMaxClamp: 2.2,
        depthBias: 0.002,
        flashAmt: 0.01,
        rimRgb: AWM_RIM,
        lineStrength,
        creaseAlpha,
        lightMode,
        elapsed: state.elapsed,
        fogScale: 0.2,
      });
      mat4SetTRSUniformInto(this.mCharJoint, 0, -0.44, 0, 0, leftShinX, 0, 1.0);
      mat4MulInto(this.mWork, this.mCharLimb, this.mCharJoint);
      this.drawCelObject({
        gpu: this.jiahaoLegLowerGpu,
        model: this.mWork,
        viewProj,
        cameraPos: eye,
        inkRgb,
        outline: true,
        outlineWidth: worldOutlineW * 1.1,
        outlineDistFactor: 0.08,
        outlineMinClamp: 0.5,
        outlineMaxClamp: 2.2,
        depthBias: 0.002,
        flashAmt: 0.01,
        rimRgb: AWM_RIM,
        lineStrength,
        creaseAlpha,
        lightMode,
        elapsed: state.elapsed,
        fogScale: 0.2,
      });

      // Right Thigh + Shin/Boot
      mat4SetTRSUniformInto(this.mCharJoint, 0.125, -0.02, 0, 0, rightThighX, 0.04, 1.0);
      mat4MulInto(this.mCharLimb, this.mCharRoot, this.mCharJoint);
      this.drawCelObject({
        gpu: this.jiahaoLegUpperGpu,
        model: this.mCharLimb,
        viewProj,
        cameraPos: eye,
        inkRgb,
        outline: true,
        outlineWidth: worldOutlineW * 1.1,
        outlineDistFactor: 0.08,
        outlineMinClamp: 0.5,
        outlineMaxClamp: 2.2,
        depthBias: 0.002,
        flashAmt: 0.01,
        rimRgb: AWM_RIM,
        lineStrength,
        creaseAlpha,
        lightMode,
        elapsed: state.elapsed,
        fogScale: 0.2,
      });
      mat4SetTRSUniformInto(this.mCharJoint, 0, -0.44, 0, 0, rightShinX, 0, 1.0);
      mat4MulInto(this.mWork, this.mCharLimb, this.mCharJoint);
      this.drawCelObject({
        gpu: this.jiahaoLegLowerGpu,
        model: this.mWork,
        viewProj,
        cameraPos: eye,
        inkRgb,
        outline: true,
        outlineWidth: worldOutlineW * 1.1,
        outlineDistFactor: 0.08,
        outlineMinClamp: 0.5,
        outlineMaxClamp: 2.2,
        depthBias: 0.002,
        flashAmt: 0.01,
        rimRgb: AWM_RIM,
        lineStrength,
        creaseAlpha,
        lightMode,
        elapsed: state.elapsed,
        fogScale: 0.2,
      });

      // 4. Right Shooting Arm + Welded 3D Iced Black Tea Bottle (Chug -> High Jump-Shot Extension -> Gooseneck Follow-Through)
      let rUpperX = lerp(0.18, 1.18, chug);
      let rUpperZ = lerp(0.08, -0.32, chug);
      let rForeX = lerp(0.25, 1.54, chug) + gulpWave * 0.16;
      let rForeZ = 0.42 * chug;

      rUpperX = lerp(rUpperX, 1.72, gatherT);
      rUpperZ = lerp(rUpperZ, 0.08, gatherT);
      rForeX = lerp(rForeX, 1.18, gatherT);
      rForeZ = lerp(rForeZ, -0.1, gatherT);

      rUpperX = lerp(rUpperX, 2.72, extendT);
      rUpperZ = lerp(rUpperZ, -0.06, extendT);
      rForeX = lerp(rForeX, 0.18 + flickT * 0.34, extendT);
      rForeZ = lerp(rForeZ, -0.04, extendT);

      rUpperX = lerp(rUpperX, 0.18, relaxT);
      rUpperZ = lerp(rUpperZ, 0.08, relaxT);
      rForeX = lerp(rForeX, 0.25, relaxT);
      rForeZ = lerp(rForeZ, 0, relaxT);

      mat4SetTRSUniformInto(this.mCharJoint, 0.275, 0.49, 0, 0, rUpperX, rUpperZ, 1.0);
      mat4MulInto(this.mCharLimb, this.mCharRoot, this.mCharJoint);
      this.drawCelObject({
        gpu: this.jiahaoUpperArmGpu,
        model: this.mCharLimb,
        viewProj,
        cameraPos: eye,
        inkRgb,
        outline: true,
        outlineWidth: worldOutlineW * 1.1,
        outlineDistFactor: 0.08,
        outlineMinClamp: 0.5,
        outlineMaxClamp: 2.2,
        depthBias: 0.002,
        flashAmt: 0.02,
        rimRgb: AWM_RIM,
        lineStrength,
        creaseAlpha,
        lightMode,
        elapsed: state.elapsed,
        fogScale: 0.2,
      });
      mat4SetTRSUniformInto(this.mCharJoint, 0, -0.32, 0, 0, rForeX, rForeZ, 1.0);
      mat4MulInto(this.mHandLocal, this.mCharLimb, this.mCharJoint);
      this.drawCelObject({
        gpu: this.jiahaoForearmGloveGpu,
        model: this.mHandLocal,
        viewProj,
        cameraPos: eye,
        inkRgb,
        outline: true,
        outlineWidth: worldOutlineW * 1.1,
        outlineDistFactor: 0.08,
        outlineMinClamp: 0.5,
        outlineMaxClamp: 2.2,
        depthBias: 0.002,
        flashAmt: 0.02,
        rimRgb: ICED_TEA_RIM,
        lineStrength,
        creaseAlpha,
        lightMode,
        elapsed: state.elapsed,
        fogScale: 0.2,
      });

      // Welded 3D Iced Black Tea Bottle in Weilong's Right Hand until exact release frame (p = 0.68)!
      if (!bottleReleased) {
        const bottleLocalRotX = lerp(Math.PI - 0.18, 0.08, chug);
        mat4SetTRSUniformInto(this.mCharJoint, 0, -0.36, -0.02, 0, bottleLocalRotX, 0, 0.42);
        mat4MulInto(this.mWork, this.mHandLocal, this.mCharJoint);
        this.drawCelObject({
          gpu: this.icedTeaBottleGpu,
          model: this.mWork,
          viewProj,
          cameraPos: eye,
          inkRgb,
          outline: true,
          outlineWidth: worldOutlineW * 0.95,
          outlineDistFactor: 0.06,
          outlineMinClamp: 0.5,
          outlineMaxClamp: 2.0,
          depthBias: 0.002,
          flashAmt: 0.06,
          rimRgb: ICED_TEA_RIM,
          lineStrength,
          creaseAlpha,
          lightMode,
          elapsed: state.elapsed,
          fogScale: 0.2,
        });
      }

      // 5. Left Guide Arm (cool hip pose during chug -> textbook NBA left guide hand beside bottle -> poised hold)
      let lUpperX = lerp(0.18, 2.22, gatherT);
      let lUpperZ = lerp(-0.24, 0.34, gatherT);
      let lForeX = lerp(0.68, 0.72, gatherT);
      let lForeZ = lerp(0.4, 0.28, gatherT);

      lUpperX = lerp(lUpperX, 2.48, extendT);
      lUpperZ = lerp(lUpperZ, 0.22, extendT);
      lForeX = lerp(lForeX, 0.42, extendT);
      lForeZ = lerp(lForeZ, 0.16, extendT);

      lUpperX = lerp(lUpperX, 0.18, relaxT);
      lUpperZ = lerp(lUpperZ, -0.1, relaxT);
      lForeX = lerp(lForeX, 0.25, relaxT);
      lForeZ = lerp(lForeZ, 0, relaxT);

      mat4SetTRSUniformInto(this.mCharJoint, -0.275, 0.49, 0, 0, lUpperX, lUpperZ, 1.0);
      mat4MulInto(this.mCharLimb, this.mCharRoot, this.mCharJoint);
      this.drawCelObject({
        gpu: this.jiahaoUpperArmGpu,
        model: this.mCharLimb,
        viewProj,
        cameraPos: eye,
        inkRgb,
        outline: true,
        outlineWidth: worldOutlineW * 1.1,
        outlineDistFactor: 0.08,
        outlineMinClamp: 0.5,
        outlineMaxClamp: 2.2,
        depthBias: 0.002,
        flashAmt: 0.02,
        rimRgb: AWM_RIM,
        lineStrength,
        creaseAlpha,
        lightMode,
        elapsed: state.elapsed,
        fogScale: 0.2,
      });
      mat4SetTRSUniformInto(this.mCharJoint, 0, -0.32, 0, 0, lForeX, lForeZ, 1.0);
      mat4MulInto(this.mWork, this.mCharLimb, this.mCharJoint);
      this.drawCelObject({
        gpu: this.jiahaoForearmGloveGpu,
        model: this.mWork,
        viewProj,
        cameraPos: eye,
        inkRgb,
        outline: true,
        outlineWidth: worldOutlineW * 1.1,
        outlineDistFactor: 0.08,
        outlineMinClamp: 0.5,
        outlineMaxClamp: 2.2,
        depthBias: 0.002,
        flashAmt: 0.02,
        rimRgb: AWM_RIM,
        lineStrength,
        creaseAlpha,
        lightMode,
        elapsed: state.elapsed,
        fogScale: 0.2,
      });
    }

    // V13.1 Hunter Jiahao Thrown Iced Black Tea PET Bottles (pure-cosmetic world physics, strictly uniform scale, 0 GC)
    for (const bt of state.thrownIcedTeaBottles) {
      const fadeOut = bt.life < 0.6 ? clamp01(bt.life / 0.6) : 1;
      const bScale = 0.42 * fadeOut;
      if (bScale <= 0.005) continue;
      const model = mat4SetTRSUniformInto(
        this.mWork,
        bt.x,
        bt.y,
        bt.z,
        bt.yaw,
        bt.pitch,
        bt.roll,
        bScale
      );
      this.drawCelObject({
        gpu: this.icedTeaBottleGpu,
        model,
        viewProj,
        cameraPos: eye,
        inkRgb,
        outline: true,
        outlineWidth: worldOutlineW * 0.9,
        outlineDistFactor: 0.06,
        outlineMinClamp: 0.55,
        outlineMaxClamp: 2.0,
        depthBias: 0.002,
        flashAmt: 0.04,
        rimRgb: ICED_TEA_RIM,
        lineStrength,
        creaseAlpha,
        lightMode,
        elapsed: state.elapsed,
        fogScale: 0.35,
      });
    }

    // Active Tactical Grenades & V12.2 Jiahao Sticky C4 / Foot-C4 Blocks (strictly uniform scale, 0 GC)
    let hasFootSelfC4 = false;
    for (const g of state.activeGrenades) {
      if (g.isFootSelfC4 && g.life > 0) {
        hasFootSelfC4 = true;
      }
      if (g.isStickyC4 || g.isFootSelfC4) {
        const isGroundMiss = Boolean(g.isFootSelfC4 && g.footC4Glued === false);
        const fuse = g.isFootSelfC4 ? Math.max(0.1, g.footC4Fuse ?? 0.6) : Math.max(0.2, g.maxFuse ?? 1.8);
        const remLife = Math.max(0, g.life);
        const urgency = clamp01(1 - remLife / fuse);
        const flashPhase = g.isFootSelfC4
          ? (fuse - remLife) * (isGroundMiss ? 20 + urgency * 32 : 26 + urgency * 48)
          : state.elapsed * 14 + urgency * urgency * 34 + g.id * 1.7;
        const flashWave = 0.5 + 0.5 * Math.sin(flashPhase);
        const c4Scale = g.isFootSelfC4
          ? (isGroundMiss ? 1.04 + 0.08 * flashWave : 1.06 + 0.1 * flashWave)
          : g.stuck
            ? 1.0 + 0.055 * flashWave
            : 1.0;
        let model: Mat4;
        if (g.stuck && !g.isFootSelfC4 && g.stuckNormalY !== undefined) {
          // V13.5 Align local +Y (keypad/LED face) strictly along surface normal so magnetic base sits FLUSH!
          const nx = g.stuckNormalX ?? 0;
          const ny = g.stuckNormalY;
          const nz = g.stuckNormalZ ?? 0;
          const nLen = Math.hypot(nx, ny, nz) || 1;
          const uyx = nx / nLen;
          const uyy = ny / nLen;
          const uyz = nz / nLen;
          const refX = Math.abs(uyy) > 0.92 ? 1 : 0;
          const refY = Math.abs(uyy) > 0.92 ? 0 : 1;
          const refZ = 0;
          let t0x = refY * uyz - refZ * uyy;
          let t0y = refZ * uyx - refX * uyz;
          let t0z = refX * uyy - refY * uyx;
          const t0Len = Math.hypot(t0x, t0y, t0z) || 1;
          t0x /= t0Len;
          t0y /= t0Len;
          t0z /= t0Len;
          const b0x = uyy * t0z - uyz * t0y;
          const b0y = uyz * t0x - uyx * t0z;
          const b0z = uyx * t0y - uyy * t0x;
          const twist = g.stuckYaw ?? g.id * 1.17;
          const ct = Math.cos(twist);
          const st = Math.sin(twist);
          const ax = (t0x * ct + b0x * st) * c4Scale;
          const ay = (t0y * ct + b0y * st) * c4Scale;
          const az = (t0z * ct + b0z * st) * c4Scale;
          const zx = (-t0x * st + b0x * ct) * c4Scale;
          const zy = (-t0y * st + b0y * ct) * c4Scale;
          const zz = (-t0z * st + b0z * ct) * c4Scale;
          const m = this.mWork;
          m[0] = ax; m[1] = ay; m[2] = az; m[3] = 0;
          m[4] = uyx * c4Scale; m[5] = uyy * c4Scale; m[6] = uyz * c4Scale; m[7] = 0;
          m[8] = zx; m[9] = zy; m[10] = zz; m[11] = 0;
          m[12] = g.x; m[13] = g.y; m[14] = g.z; m[15] = 1;
          model = m;
        } else {
          const c4RotY =
            g.isFootSelfC4 && !isGroundMiss
              ? state.yaw
              : g.stuck
                ? g.stuckYaw ?? g.id * 1.17
                : state.elapsed * 9.6 + g.id;
          const c4RotX = g.isFootSelfC4 || g.stuck ? 0 : 0.28 + Math.sin(state.elapsed * 5.2 + g.id) * 0.36;
          const c4RotZ = g.isFootSelfC4 || g.stuck ? 0 : Math.cos(state.elapsed * 4.5 + g.id) * 0.24;
          model = mat4SetTRSUniformInto(this.mWork, g.x, g.y, g.z, c4RotY, c4RotX, c4RotZ, c4Scale);
        }
        const flashAmt = g.isFootSelfC4
          ? 0.36 + 0.49 * flashWave * flashWave
          : 0.22 + (0.18 + 0.45 * urgency) * flashWave;
        this.c4RimScratch[0] = 1.0;
        this.c4RimScratch[1] = isGroundMiss
          ? lerp(0.76, 0.42, flashWave)
          : g.footC4Stage === 'heavy'
            ? lerp(0.48, 0.18, flashWave)
            : lerp(0.34, 0.06, flashWave);
        this.c4RimScratch[2] = isGroundMiss ? 0.14 : 0.1;
        this.drawCelObject({
          gpu: this.c4Gpu,
          model,
          viewProj,
          cameraPos: eye,
          inkRgb,
          outline: true,
          outlineWidth: worldOutlineW * (g.isFootSelfC4 ? 1.25 : 1.1),
          outlineDistFactor: 0.08,
          outlineMinClamp: 0.45,
          outlineMaxClamp: 2.5,
          depthBias: 0.002,
          flashAmt: Math.min(0.85, flashAmt),
          rimRgb: this.c4RimScratch,
          lineStrength,
          creaseAlpha,
          lightMode,
          elapsed: state.elapsed,
          fogScale: 0.35,
        });
        continue;
      }
      const gs = g.isClusterChild ? 0.72 : 1.0;
      const model = mat4SetTRSUniformInto(
        this.mWork,
        g.x,
        g.y,
        g.z,
        state.elapsed * 7.5 + g.id,
        state.elapsed * 9.5,
        0,
        gs
      );
      const trapPulse = g.isSlotTrap ? 0.45 + 0.4 * Math.sin(state.elapsed * 32) : g.life < 0.6 ? 0.45 : 0.18;
      this.drawCelObject({
        gpu: this.grenadeGpus[g.mod],
        model,
        viewProj,
        cameraPos: eye,
        inkRgb,
        outline: true,
        outlineWidth: worldOutlineW,
        outlineDistFactor: 0.08,
        outlineMinClamp: 0.45,
        outlineMaxClamp: 2.3,
        depthBias: 0.002,
        flashAmt: trapPulse,
        rimRgb: g.isSlotTrap ? [1.0, 0.2, 0.2] : g.rgb,
        lineStrength,
        creaseAlpha,
        lightMode,
        elapsed: state.elapsed,
        fogScale: 0.35,
      });
    }

    // Singularity Gravity Vortex Black-Hole Core Orbs (uniform scale)
    for (const sg of state.singularities) {
      const pulseS = 1.55 + 0.32 * Math.sin(state.elapsed * 16 + sg.id);
      const model = mat4SetTRSUniformInto(
        this.mWork,
        sg.x,
        sg.y,
        sg.z,
        state.elapsed * 6.5 + sg.id,
        state.elapsed * 4.5,
        0,
        pulseS
      );
      this.drawCelObject({
        gpu: this.singularityCoreGpu,
        model,
        viewProj,
        cameraPos: eye,
        inkRgb,
        outline: true,
        outlineWidth: worldOutlineW * 1.25,
        outlineDistFactor: 0.08,
        outlineMinClamp: 0.5,
        outlineMaxClamp: 2.8,
        depthBias: 0.002,
        flashAmt: 0.12 + 0.12 * Math.sin(state.elapsed * 20),
        rimRgb: sg.hostile ? [1.0, 0.14, 0.48] : [0.76, 0.36, 1.0],
        lineStrength,
        creaseAlpha: 0.5,
        lightMode,
        elapsed: state.elapsed,
        fogScale: 0.35,
      });
    }

    // Interceptable Archon Homing Missiles (oriented along velocity vector — uniform scale)
    for (const ms of state.homingMissiles) {
      const horiz = Math.hypot(ms.vx, ms.vz);
      const mYaw = horiz > 0.05 ? Math.atan2(ms.vx, ms.vz) : 0;
      const mPitch = horiz > 0.05 ? -Math.atan2(ms.vy, horiz) : 0;
      const model = mat4SetTRSUniformInto(
        this.mWork,
        ms.x,
        ms.y,
        ms.z,
        mYaw,
        mPitch,
        state.elapsed * 10 + ms.id,
        1.18
      );
      this.drawCelObject({
        gpu: this.missileGpu,
        model,
        viewProj,
        cameraPos: eye,
        inkRgb,
        outline: true,
        outlineWidth: worldOutlineW * 1.1,
        outlineDistFactor: 0.08,
        outlineMinClamp: 0.45,
        outlineMaxClamp: 2.5,
        depthBias: 0.002,
        flashAmt: 0.22 + 0.18 * Math.sin(state.elapsed * 26 + ms.id),
        rimRgb: [1.0, 0.52, 0.12],
        lineStrength,
        creaseAlpha,
        lightMode,
        elapsed: state.elapsed,
        fogScale: 0.35,
      });
    }

    // Boss Phase-2 Floating Shield Crystals
    for (const cr of state.bossCrystals) {
      if (!cr.active || cr.hp <= 0) continue;
      const bobY = Math.sin(state.elapsed * 3.0 + cr.id * 1.7) * 0.28;
      const model = mat4SetTRSUniformInto(
        this.mWork,
        cr.x,
        cr.y + bobY,
        cr.z,
        state.elapsed * 1.65 + cr.id * 0.9,
        0,
        0,
        1
      );
      this.drawCelObject({
        gpu: this.crystalGpu,
        model,
        viewProj,
        cameraPos: eye,
        inkRgb,
        outline: true,
        outlineWidth: worldOutlineW * 1.15,
        outlineDistFactor: 0.085,
        outlineMinClamp: 0.5,
        outlineMaxClamp: 2.9,
        depthBias: 0.0022,
        flashAmt: Math.min(0.85, cr.flash * 5.5),
        rimRgb: [0.0, 0.9, 1.0],
        lineStrength,
        creaseAlpha,
        lightMode,
        elapsed: state.elapsed,
        fogScale: 0.35,
      });
    }

    // TITAN Kairos Aegis Barrier Cel-Shaded Emitter Frame (width = 4.8m, height = 2.8m)
    if (state.activeBarrier && state.activeBarrier.life > 0) {
      const bar = state.activeBarrier;
      const model = mat4SetTRSUniformInto(this.mWork, bar.x, bar.y, bar.z, -bar.yaw, 0, 0, 1);
      this.drawCelObject({
        gpu: this.barrierFrameGpu,
        model,
        viewProj,
        cameraPos: eye,
        inkRgb,
        outline: propOutline,
        outlineWidth: worldOutlineW,
        outlineDistFactor: 0.08,
        outlineMinClamp: 0.45,
        outlineMaxClamp: 2.6,
        depthBias: 0.002,
        flashAmt: Math.min(0.8, bar.flash * 0.85),
        rimRgb: [1.0, 0.78, 0.14],
        lineStrength,
        creaseAlpha: propCreaseAlpha,
        lightMode,
        elapsed: state.elapsed,
        fogScale: 0.35,
      });
    }

    // RIFT Blade Storm 3D Crescent Sword Waves (uniform scale for distortion-free normals)
    for (const sw of state.swordWaves) {
      const horiz = Math.hypot(sw.vx, sw.vz);
      const waveYaw = horiz > 0.05 ? Math.atan2(sw.vx, sw.vz) : Math.PI - sw.yaw;
      const wavePitch = horiz > 0.05 ? -Math.atan2(sw.vy, horiz) : 0;
      const lifeFrac = Math.max(0.15, Math.min(1, sw.life / Math.max(0.01, sw.maxLife)));
      const s = Math.max(0.6, Math.min(1.45, (sw.radius / 1.15) * (0.86 + 0.22 * lifeFrac)));
      const model = mat4SetTRSUniformInto(this.mWork, sw.x, sw.y, sw.z, waveYaw, wavePitch, sw.roll, s);
      this.drawCelObject({
        gpu: this.swordWaveGpu,
        model,
        viewProj,
        cameraPos: eye,
        inkRgb,
        outline: true,
        outlineWidth: worldOutlineW * 1.1,
        outlineDistFactor: 0.08,
        outlineMinClamp: 0.45,
        outlineMaxClamp: 2.5,
        depthBias: 0.002,
        flashAmt: 0.24 + 0.26 * lifeFrac,
        rimRgb: sw.rgb,
        lineStrength,
        creaseAlpha,
        lightMode,
        elapsed: state.elapsed,
        fogScale: 0.35,
      });
    }

    // Norfleet Elemental Plasma Orbs (uniform scale)
    for (const orb of state.energyOrbs) {
      const s = Math.max(0.45, Math.min(1.6, orb.radius * 1.45));
      const model = mat4SetTRSUniformInto(
        this.mWork,
        orb.x,
        orb.y,
        orb.z,
        state.elapsed * 5.2 + orb.id,
        state.elapsed * 3.8 + orb.id * 0.7,
        0,
        s
      );
      this.drawCelObject({
        gpu: this.energyOrbGpus[orb.element],
        model,
        viewProj,
        cameraPos: eye,
        inkRgb,
        outline: true,
        outlineWidth: worldOutlineW * 1.05,
        outlineDistFactor: 0.08,
        outlineMinClamp: 0.45,
        outlineMaxClamp: 2.6,
        depthBias: 0.002,
        flashAmt: 0.24 + 0.16 * Math.sin(state.elapsed * 18 + orb.id),
        rimRgb: orb.rgb,
        lineStrength,
        creaseAlpha,
        lightMode,
        elapsed: state.elapsed,
        fogScale: 0.35,
      });
    }

    // Dash Mines
    for (const m of state.mines) {
      const mCol = ELEMENT_TABLE[m.element].rgb;
      const model = mat4SetTRSUniformInto(this.mWork, m.x, m.y, m.z, state.elapsed * 3.5, 0, 0, 1);
      this.drawCelObject({
        gpu: this.mineGpu,
        model,
        viewProj,
        cameraPos: eye,
        inkRgb,
        outline: true,
        outlineWidth: worldOutlineW * 0.9,
        outlineDistFactor: 0.08,
        outlineMinClamp: 0.4,
        outlineMaxClamp: 2.2,
        depthBias: 0.002,
        flashAmt: 0.2 + 0.2 * Math.sin(state.elapsed * 14),
        rimRgb: mCol,
        lineStrength,
        creaseAlpha,
        lightMode,
        elapsed: state.elapsed,
        fogScale: 0.35,
      });
    }

    // Tediore Spinning Thrown Weapons (uniform scale = 0.62 for distortion-free normals)
    for (const tw of state.thrownWeapons) {
      const model = mat4SetTRSUniformInto(
        this.mWork,
        tw.x,
        tw.y,
        tw.z,
        Math.atan2(tw.vx, tw.vz),
        tw.spinAngle,
        tw.spinAngle * 0.45,
        0.62
      );
      this.drawCelObject({
        gpu: this.thrownWeaponGpus[tw.element],
        model,
        viewProj,
        cameraPos: eye,
        inkRgb,
        outline: true,
        outlineWidth: worldOutlineW * 1.05,
        outlineDistFactor: 0.08,
        outlineMinClamp: 0.45,
        outlineMaxClamp: 2.4,
        depthBias: 0.002,
        flashAmt: 0.25 + 0.25 * Math.sin(state.elapsed * 26),
        rimRgb: tw.rgb,
        lineStrength,
        creaseAlpha,
        lightMode,
        elapsed: state.elapsed,
        fogScale: 0.35,
      });
    }

    // Ground Loot Cases (rotating floating 3D pickups)
    for (const l of state.loots) {
      const rar = RARITY_TABLE[l.weapon.rarity];
      const hover = Math.sin(state.elapsed * 3.2 + l.pulsePhase) * 0.09;
      const model = mat4SetTRSUniformInto(this.mWork, l.x, l.y + hover, l.z, state.elapsed * 1.4 + l.pulsePhase, 0, 0, 1);
      const isInspected = l.id === state.inspectedLootId;
      this.drawCelObject({
        gpu: this.lootPickupGpus[l.weapon.rarity],
        model,
        viewProj,
        cameraPos: eye,
        inkRgb,
        outline: propOutline,
        outlineWidth: worldOutlineW * (isInspected ? 1.18 : 1.0),
        outlineDistFactor: 0.08,
        outlineMinClamp: 0.45,
        outlineMaxClamp: 2.2,
        depthBias: 0.002,
        flashAmt: isInspected ? 0.25 : 0,
        rimRgb: rar.rgb,
        lineStrength,
        creaseAlpha: propCreaseAlpha,
        lightMode,
        elapsed: state.elapsed,
        fogScale: 0.35,
      });
    }

    // 3D Cel-Shaded Enemies (strict uniform scale = 1 so normals & head spheres match 1:1)
    let drewImpactVictim = false;
    for (const e of state.enemies) {
      if (e.dead) continue;
      let gpu = this.enemyGpus[e.kind];
      if (e.kind === 'trooper' && e.shield > 0) gpu = this.trooperShieldGpu;
      if (e.kind === 'boss' && (e.shield > 0 || e.shieldInvuln)) gpu = this.bossShieldGpu;
      if (e.kind === 'archon' && e.shield > 0) gpu = this.archonShieldGpu;
      if (e.kind === 'reaper') {
        gpu = e.isPhantomClone ? this.reaperPhantomGpu : e.shield > 0 ? this.reaperShieldGpu : this.enemyGpus.reaper;
      }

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
      const flinchAlpha = Math.min(1, (e.flinchTimer ?? 0) / 0.16);
      const flinchPitch = (e.flinchPitch ?? 0) * flinchAlpha;
      const flinchRoll = (e.flinchRoll ?? 0) * flinchAlpha;
      const popScale = 1 + (e.hitScalePop ?? 0) * 0.075;
      const totalScale = (e.eliteAffix ? 1.12 : 1.0) * popScale;

      // P1-3 Zero-extra-draw procedural locomotion gait for moving ground enemies (bob + pursuit lean + stride roll)
      let gaitBob = 0;
      let gaitPitch = 0;
      let gaitRoll = 0;
      if (e.kind !== 'drone' && e.kind !== 'weaver' && e.kind !== 'archon' && e.kind !== 'goblin') {
        const hSpeed = Math.hypot(e.vx, e.vz);
        if (hSpeed > 0.35) {
          const spdNorm = Math.min(1, hSpeed / 7.2);
          const gaitPhase = state.elapsed * Math.max(4.6, hSpeed * 1.85) + e.id * 1.73;
          gaitBob = Math.abs(Math.sin(gaitPhase)) * 0.045 * spdNorm;
          gaitPitch = 0.095 * spdNorm;
          gaitRoll = Math.sin(gaitPhase) * 0.045 * spdNorm;
        }
      }
      const finalPitch = (Math.abs(flinchPitch) > 0.0005 ? -flinchPitch : 0) + gaitPitch;
      const finalRoll = (Math.abs(flinchRoll) > 0.0005 ? flinchRoll : 0) + gaitRoll;

      const model = mat4SetTRSUniformInto(
        this.mWork,
        e.x,
        e.y + bob + gaitBob,
        e.z,
        e.yaw,
        finalPitch,
        finalRoll,
        totalScale
      );

      const eliteMeta = e.eliteAffix ? ELITE_AFFIX_META[e.eliteAffix] : null;
      let rimRgb: Vec3 = eliteMeta
        ? eliteMeta.rgb
        : e.kind === 'goblin'
          ? [1.0, 0.84, 0.12]
          : e.kind === 'stalker'
            ? [1.0, 0.18, 0.39]
            : e.kind === 'weaver'
              ? [0.78, 0.38, 1.0]
              : e.kind === 'archon'
                ? [1.0, 0.28, 0.2]
                : e.kind === 'reaper'
                  ? e.isPhantomClone
                    ? [0.88, 0.24, 1.0]
                    : [1.0, 0.14, 0.48]
                  : e.shield > 0
                  ? [0.0, 0.82, 1.0]
                  : e.armor > 0
                    ? [0.96, 0.82, 0.25]
                    : [1.0, 0.34, 0.34];
      if ((e.kind === 'boss' || e.kind === 'archon') && e.shieldInvuln) {
        rimRgb = [0.08, 0.96, 1.0];
      } else if ((e.blindTimer ?? 0) > 0) {
        rimRgb = [0.76, 0.97, 1.0];
      } else if (e.cryoTimer > 0) {
        rimRgb = [0.04, 0.88, 0.92];
      }
      if (state.arenaId === 'train-heist' || state.arenaId === 'train-orbital') {
        rimRgb = (e.blindTimer ?? 0) > 0 ? [0.76, 0.97, 1.0] : TRAIN_ENEMY_RIM;
      }

      const stunFlash = e.state === 'stunned' ? 0.16 + 0.14 * Math.sin(state.elapsed * 20) : 0;
      const blindFlash =
        (e.blindTimer ?? 0) > 0
          ? 0.2 + 0.28 * Math.abs(Math.sin(state.elapsed * 26 + e.id * 1.7))
          : 0;
      const archonOverdriveFlash =
        (e.kind === 'archon' || e.kind === 'reaper') && e.phase2Triggered
          ? 0.12 + 0.12 * Math.sin(state.elapsed * 12)
          : e.isPhantomClone
            ? 0.16 + 0.10 * Math.sin(state.elapsed * 15 + e.id)
            : 0;
      const elitePulseFlash = eliteMeta ? 0.08 + 0.08 * Math.sin(state.elapsed * 8.5 + e.id) : 0;
      const enemyOutlineScale =
        e.kind === 'boss' || e.kind === 'archon' || e.kind === 'reaper' ? 2.0 : eliteMeta ? 1.75 : 1.6;
      const isImpactVictim =
        this.frameImpactAlpha > 0.01 && state.impactVictimId !== null && e.id === state.impactVictimId;
      if (isImpactVictim) {
        drewImpactVictim = true;
      }
      this.drawCelObject({
        gpu,
        model,
        viewProj,
        cameraPos: eye,
        inkRgb,
        outline: true,
        outlineWidth: worldOutlineW * enemyOutlineScale,
        outlineDistFactor: 0.085,
        outlineMinClamp: 0.5,
        outlineMaxClamp: 3.1,
        depthBias: 0.0022,
        flashAmt: Math.min(
          0.85,
          Math.max(e.hitFlash * 6.5, stunFlash, blindFlash, archonOverdriveFlash, elitePulseFlash)
        ),
        rimRgb,
        lineStrength,
        creaseAlpha,
        lightMode,
        elapsed: state.elapsed,
        fogScale: 0.35,
        impactBlack: isImpactVictim,
      });

      // V13 Destructible Modular Armor Cubes orbiting Matrix Tesseract Boss
      if (e.kind === 'tesseract' && e.modularParts) {
        for (const part of e.modularParts) {
          if (!part.alive) continue;
          const pModel = mat4SetTRSUniformInto(
            this.mWork,
            part.worldPos[0],
            part.worldPos[1],
            part.worldPos[2],
            state.elapsed * 1.4 + part.index * 0.8,
            state.elapsed * 0.9 + part.index * 0.5,
            0,
            1.0
          );
          this.drawCelObject({
            gpu: this.tesseractPartGpus[part.kind],
            model: pModel,
            viewProj,
            cameraPos: eye,
            inkRgb,
            outline: true,
            outlineWidth: worldOutlineW * 1.35,
            outlineDistFactor: 0.085,
            outlineMinClamp: 0.5,
            outlineMaxClamp: 2.8,
            depthBias: 0.0022,
            flashAmt: Math.min(0.9, Math.max(part.flash * 6.0, 0.1 + 0.08 * Math.sin(state.elapsed * 7 + part.index))),
            rimRgb: part.rgb,
            lineStrength,
            creaseAlpha,
            lightMode,
            elapsed: state.elapsed,
            fogScale: 0.35,
          });
        }
      }
    }

    // V13 Horde Bonk XP Gems (green regular vs gold mega-gem, strict uniform scale)
    for (const gem of state.xpGems) {
      const hover = Math.sin(state.elapsed * 5.2 + gem.id * 0.9) * 0.12;
      const gModel = mat4SetTRSUniformInto(this.mWork, gem.x, gem.y + hover, gem.z, state.elapsed * 2.8 + gem.id, 0, 0, 1.0);
      this.drawCelObject({
        gpu: gem.isGold ? this.xpGemGoldGpu : this.xpGemGreenGpu,
        model: gModel,
        viewProj,
        cameraPos: eye,
        inkRgb,
        outline: propOutline,
        outlineWidth: worldOutlineW * 0.85,
        outlineDistFactor: 0.08,
        outlineMinClamp: 0.4,
        outlineMaxClamp: 2.0,
        depthBias: 0.002,
        flashAmt: 0.22 + 0.18 * Math.sin(state.elapsed * 9 + gem.id),
        rimRgb: gem.isGold ? [1.0, 0.84, 0.16] : [0.2, 0.98, 0.58],
        lineStrength,
        creaseAlpha: propCreaseAlpha,
        lightMode,
        elapsed: state.elapsed,
        fogScale: 0.35,
      });
    }

    // V13 Horde Bonk Orbiting Phase Blades & Hover Auto-Drones
    for (const ob of state.orbitalBlades) {
      const bModel = mat4SetTRSUniformInto(this.mWork, ob.x, ob.y, ob.z, ob.angle + Math.PI * 0.5, 0, 0, 1.0);
      this.drawCelObject({
        gpu: this.orbitalBladeGpu,
        model: bModel,
        viewProj,
        cameraPos: eye,
        inkRgb,
        outline: true,
        outlineWidth: worldOutlineW,
        outlineDistFactor: 0.08,
        outlineMinClamp: 0.45,
        outlineMaxClamp: 2.4,
        depthBias: 0.002,
        flashAmt: 0.35,
        rimRgb: [0.0, 0.9, 1.0],
        lineStrength,
        creaseAlpha,
        lightMode,
        elapsed: state.elapsed,
        fogScale: 0.25,
      });
    }
    for (const ad of state.autoDrones) {
      const dModel = mat4SetTRSUniformInto(this.mWork, ad.x, ad.y, ad.z, ad.angle, 0, 0, 1.0);
      this.drawCelObject({
        gpu: this.autoDroneGpu,
        model: dModel,
        viewProj,
        cameraPos: eye,
        inkRgb,
        outline: true,
        outlineWidth: worldOutlineW,
        outlineDistFactor: 0.08,
        outlineMinClamp: 0.45,
        outlineMaxClamp: 2.4,
        depthBias: 0.002,
        flashAmt: 0.25,
        rimRgb: [1.0, 0.78, 0.16],
        lineStrength,
        creaseAlpha,
        lightMode,
        elapsed: state.elapsed,
        fogScale: 0.25,
      });
    }

    // V13 Vertical Escape Tower Rising Molten Lava Sea Plane
    if (state.towerLavaActive) {
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.disable(gl.CULL_FACE);
      gl.useProgram(this.lavaProg);
      const lavaModel = mat4SetTRSUniformInto(this.mWork, 0, state.towerLavaY, 0, 0, 0, 0, 32.0);
      gl.uniformMatrix4fv(this.lavaU.uModel, false, lavaModel);
      gl.uniformMatrix4fv(this.lavaU.uViewProj, false, viewProj);
      gl.uniform1f(this.lavaU.uTime, state.elapsed);
      gl.uniform1f(this.lavaU.uLightMode, lightMode);
      gl.bindVertexArray(this.shadowVao);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      gl.bindVertexArray(null);
      gl.enable(gl.CULL_FACE);
      gl.disable(gl.BLEND);
    }

    // V12.1 P2-1 Slain Kill Impact Victim Silhouette (enemies are spliced immediately on kill, so render frozen black silhouette from impactVictimPose!)
    if (this.frameImpactAlpha > 0.01 && !drewImpactVictim && state.impactVictimPose) {
      const p = state.impactVictimPose;
      const victimGpu = this.enemyGpus[p.kind];
      if (victimGpu) {
        const victimModel = mat4SetTRSUniformInto(this.mWork, p.x, p.y, p.z, p.yaw, 0, 0, p.scale);
        const victimOutlineScale = p.isBossOrArchon ? 2.0 : p.isElite ? 1.75 : 1.6;
        this.drawCelObject({
          gpu: victimGpu,
          model: victimModel,
          viewProj,
          cameraPos: eye,
          inkRgb,
          outline: true,
          outlineWidth: worldOutlineW * victimOutlineScale,
          outlineDistFactor: 0.085,
          outlineMinClamp: 0.5,
          outlineMaxClamp: 3.1,
          depthBias: 0.0022,
          flashAmt: 0,
          rimRgb: ZERO_VEC3,
          lineStrength,
          creaseAlpha,
          lightMode,
          elapsed: state.elapsed,
          fogScale: 0.35,
          impactBlack: true,
        });
      }
    }

    // Enemy 3D Energy Projectiles (including Zero Reaper sweeping Crescent Scythe Waves!)
    for (const pr of state.enemyProjectiles) {
      const gpu = pr.isCrescent
        ? this.swordWaveGpu
        : pr.rgb[2] > 0.7
          ? this.projCyanGpu
          : pr.rgb[1] > 0.65
            ? this.projGoldGpu
            : this.projRedGpu;
      const model = pr.isCrescent
        ? mat4SetTRSUniformInto(
            this.mWork,
            pr.x,
            pr.y,
            pr.z,
            Math.atan2(pr.vx, pr.vz),
            0,
            Math.sin(state.elapsed * 10 + pr.id) * 0.22,
            1.15
          )
        : mat4SetTRSUniformInto(this.mWork, pr.x, pr.y, pr.z, state.elapsed * 9, state.elapsed * 7, 0, 1);
      this.drawCelObject({
        gpu,
        model,
        viewProj,
        cameraPos: eye,
        inkRgb,
        outline: true,
        outlineWidth: worldOutlineW * 0.9,
        outlineDistFactor: 0.08,
        outlineMinClamp: 0.45,
        outlineMaxClamp: 2.2,
        depthBias: 0.002,
        flashAmt: 0.35,
        rimRgb: pr.rgb,
        lineStrength,
        creaseAlpha: 0.5,
        lightMode,
        elapsed: state.elapsed,
        fogScale: 0.35,
      });
    }

    // =========================================================================
    // PASS 3.5: Early-Z Procedural Kairos Comic Sky Dome (after opaque geometry,
    // before translucent VFX — hardware Early-Z skips ~70% of sky fragment shading!)
    // =========================================================================
    gl.disable(gl.CULL_FACE);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.depthMask(false);
    gl.useProgram(this.skyProg);
    gl.uniform3fv(this.skyU.uCamForward, fwd);
    gl.uniform3fv(this.skyU.uCamRight, right);
    gl.uniform3fv(this.skyU.uCamUp, up);
    gl.uniform1f(this.skyU.uTanHalfFov, Math.tan(fovRad * 0.5));
    gl.uniform1f(this.skyU.uAspect, aspect);
    gl.uniform1f(this.skyU.uLightMode, lightMode);
    gl.uniform1f(this.skyU.uLineworkStrength, lineStrength);
    const btWarp = state.bulletTimeMode
      ? Math.max(0, Math.min(0.68, (1 - state.worldTimeScale) * 0.72))
      : 0;
    const effTimeWarp = Math.max(state.timeWarpAlpha, btWarp);
    const arenaSkyMode =
      state.arenaId === 'citadel' || state.arenaId === 'vault-throne'
        ? 1.0
        : state.arenaId === 'train-foundry'
          ? 0.88
          : state.arenaId === 'speedrun-5' || state.arenaId === 'neon-viaduct'
            ? 0.85
            : state.arenaId === 'speedrun-3'
              ? 0.65
              : state.arenaId === 'sky-islands' || state.arenaId === 'orbital-reactor'
                ? 0.45
                : 0.0;
    gl.uniform1f(this.skyU.uTime, state.elapsed);
    gl.uniform1f(this.skyU.uTimeWarp, effTimeWarp);
    gl.uniform1f(this.skyU.uArenaMode, arenaSkyMode);
    gl.uniform1f(this.skyU.uImpactFrame, this.frameImpactAlpha);
    gl.uniform3f(this.skyU.uSkyTint, this.frameGradeTint[0], this.frameGradeTint[1], this.frameGradeTint[2]);
    gl.bindVertexArray(this.skyVao);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindVertexArray(null);
    gl.depthFunc(gl.LESS);
    gl.depthMask(true);

    // =========================================================================
    // PASS 3.6: V12.0 Ground Contact Blob Shadows (enemies + intact supply crates, zero-GC)
    // =========================================================================
    if (state.enemies.length > 0 || state.crates.length > 0) {
      this.renderContactShadows(state, viewProj, inkRgb);
    }

    // =========================================================================
    // PASS 4: Additive World FX (Volumetric Loot Beams, Tracers, Rings, Particles)
    // =========================================================================
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
    gl.depthMask(false);
    gl.disable(gl.CULL_FACE);

    // 4a. Towering 3D Volumetric Rarity Loot Beams
    if (state.loots.length > 0) {
      gl.useProgram(this.beamProg);
      gl.uniformMatrix4fv(this.beamU.uViewProj, false, viewProj);
      gl.uniform1f(this.beamU.uTime, state.elapsed);
      gl.bindVertexArray(this.beamVao);
      for (const l of state.loots) {
        const rar = RARITY_TABLE[l.weapon.rarity];
        const isInspected = l.id === state.inspectedLootId;
        const wScale = isInspected ? 1.32 : 1.0;
        mat4SetTRSUniformInto(this.mWork, l.x, l.y, l.z, state.elapsed * 0.8 + l.pulsePhase, 0, 0, 1);
        mat4SetScaleInto(this.mTmp, wScale, rar.beamHeight, wScale);
        mat4MulInto(this.mWork, this.mWork, this.mTmp);
        gl.uniformMatrix4fv(this.beamU.uModel, false, this.mWork);
        gl.uniform3fv(this.beamU.uColor, rar.rgb);
        gl.uniform1f(this.beamU.uIntensity, isInspected ? 1.15 : 0.88);
        gl.drawArrays(gl.TRIANGLES, 0, 18);
      }
    }

    // 4a2. TITAN Kairos Aegis Translucent Additive Hexagonal Energy Barrier Quad
    if (state.activeBarrier && state.activeBarrier.life > 0) {
      const bar = state.activeBarrier;
      mat4SetTRSUniformInto(this.mWork, bar.x, bar.y, bar.z, -bar.yaw, 0, 0, 1);
      if (Math.abs(bar.halfWidth - 2.4) > 0.02 || Math.abs(bar.height - 2.8) > 0.02) {
        mat4SetScaleInto(this.mTmp, bar.halfWidth / 2.4, bar.height / 2.8, 1);
        mat4MulInto(this.mWork, this.mWork, this.mTmp);
      }
      const fade = Math.min(1, bar.life / 0.65);
      gl.useProgram(this.shieldWallProg);
      gl.uniformMatrix4fv(this.shieldWallU.uModel, false, this.mWork);
      gl.uniformMatrix4fv(this.shieldWallU.uViewProj, false, viewProj);
      gl.uniform3f(this.shieldWallU.uColor, 1.0, 0.76, 0.14);
      gl.uniform1f(this.shieldWallU.uAlpha, (state.theme === 'light' ? 0.82 : 0.94) * fade);
      gl.uniform1f(this.shieldWallU.uTime, state.elapsed);
      gl.uniform1f(this.shieldWallU.uFlash, Math.min(1, bar.flash));
      gl.bindVertexArray(this.shieldQuadVao);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    }

    // 4a3. Boss Active Sweep Laser Volumetric Core Beam (blazing multi-plane additive beam)
    if (state.bossLaser && state.bossLaser.active && !state.bossLaser.telegraph) {
      const bl = state.bossLaser;
      const beamW = 0.56 + 0.14 * Math.sin(state.elapsed * 38);
      mat4SetTRSUniformInto(this.mWork, bl.originX, bl.originY, bl.originZ, bl.yaw, Math.PI * 0.5, 0, 1);
      mat4SetScaleInto(this.mTmp, beamW, bl.length, beamW);
      mat4MulInto(this.mWork, this.mWork, this.mTmp);
      gl.useProgram(this.beamProg);
      gl.uniformMatrix4fv(this.beamU.uViewProj, false, viewProj);
      gl.uniform1f(this.beamU.uTime, state.elapsed * 2.6);
      gl.uniformMatrix4fv(this.beamU.uModel, false, this.mWork);
      gl.uniform3f(this.beamU.uColor, 1.0, 0.22, 0.18);
      gl.uniform1f(this.beamU.uIntensity, 1.45);
      gl.bindVertexArray(this.beamVao);
      gl.drawArrays(gl.TRIANGLES, 0, 18);
    }

    // 4a4. Vault Portal Additive Spinning Vortex Column & Crimson Archon Meteor Pillars
    if (state.vaultPortal && state.vaultPortal.active) {
      const vp = state.vaultPortal;
      const vpRgb = vp.accentRgb ?? [0.0, 0.88, 1.0];
      gl.useProgram(this.beamProg);
      gl.uniformMatrix4fv(this.beamU.uViewProj, false, viewProj);
      gl.uniform1f(this.beamU.uTime, state.elapsed * 2.2);
      gl.bindVertexArray(this.beamVao);
      mat4SetTRSUniformInto(this.mWork, vp.x, vp.y + 0.2, vp.z, state.elapsed * 2.4, 0, 0, 1);
      mat4SetScaleInto(this.mTmp, 3.6, 9.5, 3.6);
      mat4MulInto(this.mWork, this.mWork, this.mTmp);
      gl.uniformMatrix4fv(this.beamU.uModel, false, this.mWork);
      gl.uniform3f(this.beamU.uColor, vpRgb[0], vpRgb[1], vpRgb[2]);
      gl.uniform1f(this.beamU.uIntensity, 1.15);
      gl.drawArrays(gl.TRIANGLES, 0, 18);
    }

    if (state.meteorStrikes.length > 0) {
      let boundBeam = false;
      for (const ms of state.meteorStrikes) {
        if (!ms.detonated || ms.beamLife <= 0) continue;
        if (!boundBeam) {
          gl.useProgram(this.beamProg);
          gl.uniformMatrix4fv(this.beamU.uViewProj, false, viewProj);
          gl.uniform1f(this.beamU.uTime, state.elapsed * 3.5);
          gl.bindVertexArray(this.beamVao);
          boundBeam = true;
        }
        const lifeT = Math.max(0, Math.min(1, ms.beamLife / 0.55));
        const pillarW = Math.max(0.6, ms.radius * 1.15 * (0.35 + 0.85 * lifeT));
        mat4SetTRSUniformInto(this.mWork, ms.x, ms.y, ms.z, state.elapsed * 5.0 + ms.id, 0, 0, 1);
        mat4SetScaleInto(this.mTmp, pillarW, 30.0, pillarW);
        mat4MulInto(this.mWork, this.mWork, this.mTmp);
        gl.uniformMatrix4fv(this.beamU.uModel, false, this.mWork);
        gl.uniform3f(this.beamU.uColor, 1.0, 0.24, 0.14);
        gl.uniform1f(this.beamU.uIntensity, 1.65 * lifeT);
        gl.drawArrays(gl.TRIANGLES, 0, 18);
      }
    }

    // 4a5. V9 Vault Beacon Towering Column & Rift Pylon Vertical Energy Beams
    if (state.vaultBeacon && state.vaultBeacon.active) {
      const vb = state.vaultBeacon;
      gl.useProgram(this.beamProg);
      gl.uniformMatrix4fv(this.beamU.uViewProj, false, viewProj);
      gl.uniform1f(this.beamU.uTime, state.elapsed * (vb.inside ? 3.2 : 1.6));
      gl.bindVertexArray(this.beamVao);

      const progFrac = Math.max(0, Math.min(1, vb.progress / 100));
      const outerW = (vb.inside ? 1.48 : 1.05) + 0.16 * Math.sin(state.elapsed * (vb.inside ? 12 : 5));
      const colH = vb.completed ? 34.0 : 18.0 + progFrac * 12.0;
      mat4SetTRSUniformInto(this.mWork, vb.x, vb.y, vb.z, state.elapsed * (vb.inside ? 2.6 : 1.1), 0, 0, 1);
      mat4SetScaleInto(this.mTmp, outerW, colH, outerW);
      mat4MulInto(this.mWork, this.mWork, this.mTmp);
      gl.uniformMatrix4fv(this.beamU.uModel, false, this.mWork);
      if (vb.inside) {
        gl.uniform3f(this.beamU.uColor, 0.12, 0.94, 1.0);
        gl.uniform1f(this.beamU.uIntensity, 1.38);
      } else {
        gl.uniform3f(this.beamU.uColor, 1.0, 0.78, 0.12);
        gl.uniform1f(this.beamU.uIntensity, 1.05);
      }
      gl.drawArrays(gl.TRIANGLES, 0, 18);

      // Inner blazing golden core shaft when charging inside the beacon
      if (vb.inside || progFrac > 0.05) {
        const innerW = 0.58 + progFrac * 0.42;
        mat4SetTRSUniformInto(this.mWork, vb.x, vb.y, vb.z, -state.elapsed * 3.1, 0, 0, 1);
        mat4SetScaleInto(this.mTmp, innerW, colH * 1.05, innerW);
        mat4MulInto(this.mWork, this.mWork, this.mTmp);
        gl.uniformMatrix4fv(this.beamU.uModel, false, this.mWork);
        gl.uniform3f(this.beamU.uColor, 1.0, 0.86, 0.24);
        gl.uniform1f(this.beamU.uIntensity, vb.inside ? 1.45 : 0.72);
        gl.drawArrays(gl.TRIANGLES, 0, 18);
      }
    }

    if (state.riftPylons.length > 0) {
      let boundBeam = false;
      for (const py of state.riftPylons) {
        if (!py.active || py.hp <= 0) continue;
        if (!boundBeam) {
          gl.useProgram(this.beamProg);
          gl.uniformMatrix4fv(this.beamU.uViewProj, false, viewProj);
          gl.uniform1f(this.beamU.uTime, state.elapsed * 2.4);
          gl.bindVertexArray(this.beamVao);
          boundBeam = true;
        }
        const bw = 0.74 + 0.14 * Math.sin(state.elapsed * 9 + py.id);
        mat4SetTRSUniformInto(this.mWork, py.x, py.y + 2.2, py.z, state.elapsed * 2.2 + py.id, 0, 0, 1);
        mat4SetScaleInto(this.mTmp, bw, 22.0, bw);
        mat4MulInto(this.mWork, this.mWork, this.mTmp);
        gl.uniformMatrix4fv(this.beamU.uModel, false, this.mWork);
        gl.uniform3f(this.beamU.uColor, 0.76, 0.34, 1.0);
        gl.uniform1f(this.beamU.uIntensity, 0.96 + py.flash * 1.4);
        gl.drawArrays(gl.TRIANGLES, 0, 18);
      }
    }

    // 4a6. V10 Objective Node Volumetric Sky/Engine/Extract/Finish Beacon Columns
    if (state.objectiveNodes.length > 0) {
      let boundBeam = false;
      for (const node of state.objectiveNodes) {
        if (!node.active || node.completed || node.kind === 'checkpoint') continue;
        if (node.maxHp > 0 && node.hp <= 0) continue;
        const finishUnlocked = node.kind === 'finish-gate' && state.speedrunTargetsLeft === 0;
        if (node.kind === 'finish-gate' && !finishUnlocked) continue;
        if (!boundBeam) {
          gl.useProgram(this.beamProg);
          gl.uniformMatrix4fv(this.beamU.uViewProj, false, viewProj);
          gl.uniform1f(this.beamU.uTime, state.elapsed * 2.5);
          gl.bindVertexArray(this.beamVao);
          boundBeam = true;
        }
        const bw =
          node.kind === 'extract-pod' || finishUnlocked
            ? 1.75 + 0.22 * Math.sin(state.elapsed * 8)
            : 1.1 + 0.15 * Math.sin(state.elapsed * 7);
        const bh = node.kind === 'train-engine' ? 18.0 : 30.0;
        mat4SetTRSUniformInto(this.mWork, node.x, node.y + 0.4, node.z, state.elapsed * 2.0, 0, 0, 1);
        mat4SetScaleInto(this.mTmp, bw, bh, bw);
        mat4MulInto(this.mWork, this.mWork, this.mTmp);
        gl.uniformMatrix4fv(this.beamU.uModel, false, this.mWork);
        if (node.kind === 'sky-core') {
          gl.uniform3f(this.beamU.uColor, 0.0, 0.92, 1.0);
          gl.uniform1f(this.beamU.uIntensity, 1.05 + node.flash * 1.2);
        } else if (node.kind === 'train-engine') {
          if (node.locked) {
            gl.uniform3f(this.beamU.uColor, 0.0, 0.85, 1.0);
            gl.uniform1f(this.beamU.uIntensity, 0.95);
          } else {
            gl.uniform3f(this.beamU.uColor, 1.0, 0.34, 0.12);
            gl.uniform1f(this.beamU.uIntensity, 1.15 + node.flash * 1.3);
          }
        } else if (node.kind === 'extract-pod') {
          gl.uniform3f(this.beamU.uColor, 0.14, 1.0, 0.58);
          gl.uniform1f(this.beamU.uIntensity, 1.38);
        } else {
          gl.uniform3f(this.beamU.uColor, 1.0, 0.84, 0.14);
          gl.uniform1f(this.beamU.uIntensity, 1.42);
        }
        gl.drawArrays(gl.TRIANGLES, 0, 18);
      }
    }

    // 4a7. V12.2 Jiahao Miss-Penalty C4 Ground Danger Pool Discs & V13.1 Third-Person Weilong Ground Contact Shadow (0 GC!)
    if (hasFootSelfC4 || tpAlpha > 0.03) {
      gl.useProgram(this.shadowProg);
      gl.uniformMatrix4fv(this.shadowU.uViewProj, false, viewProj);
      gl.bindVertexArray(this.shadowVao);
      if (tpAlpha > 0.03) {
        const shScale = Math.max(0.45, 0.72 - tpJumpY * 0.42);
        const shAlpha = Math.max(0.14, 0.42 - tpJumpY * 0.36) * tpAlpha;
        mat4SetTRSUniformInto(this.mWork, state.playerX, state.playerY + 0.03, state.playerZ, 0, 0, 0, shScale);
        gl.uniformMatrix4fv(this.shadowU.uModel, false, this.mWork);
        gl.uniform3f(this.shadowU.uColor, 0.02, 0.03, 0.05);
        gl.uniform1f(this.shadowU.uAlpha, shAlpha);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
      }
      if (hasFootSelfC4) {
        for (const g of state.activeGrenades) {
          if (!g.isFootSelfC4 || g.life <= 0) continue;
          const isGround = g.footC4Glued === false;
          const fuse = Math.max(0.1, g.footC4Fuse ?? 0.6);
          const tLeft = Math.max(0, g.life);
          const progress = clamp01(1 - tLeft / fuse);
          const urgentPulse = 0.5 + 0.5 * Math.sin((fuse - tLeft) * (isGround ? 24 + progress * 36 : 36 + progress * 55));
          const cx = isGround ? g.x : state.playerX;
          const cy = isGround ? g.y - 0.02 : state.playerY + 0.06;
          const cz = isGround ? g.z : state.playerZ;
          const discR = isGround
            ? (g.footC4BlastRadius ?? 3.4) * (0.94 + 0.06 * urgentPulse)
            : lerp(1.95, 1.35, progress) + 0.22 * urgentPulse;
          mat4SetTRSUniformInto(this.mWork, cx, cy, cz, 0, 0, 0, discR);
          gl.uniformMatrix4fv(this.shadowU.uModel, false, this.mWork);
          if (isGround) {
            gl.uniform3f(this.shadowU.uColor, 1.0, 0.62, 0.12);
            gl.uniform1f(this.shadowU.uAlpha, 0.22 + 0.2 * urgentPulse);
          } else if (g.footC4Stage === 'heavy') {
            gl.uniform3f(this.shadowU.uColor, 1.0, 0.34, 0.12);
            gl.uniform1f(this.shadowU.uAlpha, 0.3 + 0.24 * urgentPulse);
          } else {
            gl.uniform3f(this.shadowU.uColor, 1.0, 0.12, 0.1);
            gl.uniform1f(this.shadowU.uAlpha, 0.34 + 0.28 * urgentPulse);
          }
          gl.drawArrays(gl.TRIANGLES, 0, 6);
        }
      }
    }

    // Shared Pass 4 line-strip & segment VFX (single-frame streaming VBO — zero offset-0 sync stalls!)
    gl.useProgram(this.creaseProg);
    gl.uniformMatrix4fv(this.creaseU.uModel, false, identity);
    gl.uniformMatrix4fv(this.creaseU.uViewProj, false, viewProj);
    gl.uniform1f(this.creaseU.uDepthBias, 0.0);
    gl.uniform3f(this.creaseU.uFogColor, this.frameFogColor[0], this.frameFogColor[1], this.frameFogColor[2]);
    gl.uniform3f(this.creaseU.uFogParams, this.frameFogParams[0], this.frameFogParams[1], this.frameFogParams[2]);
    gl.uniform1f(this.creaseU.uFogScale, 0.0);
    gl.bindVertexArray(this.lineVao);
    this.resetLineStream();

    // 4b1. Jump Pad Animated Hovering Pulse Rings
    for (let jIdx = 0; jIdx < state.jumpPads.length; jIdx++) {
      const jp = state.jumpPads[jIdx];
      for (let k = 0; k < 2; k++) {
        const phase = (state.elapsed * 1.15 + jIdx * 0.21 + k * 0.5) % 1.0;
        const r = lerp(1.16, 0.52, phase);
        const ry = jp.y + 0.36 + phase * 1.38;
        const alpha = (1 - phase) * 0.78;
        for (let i = 0; i <= RING_SEGS; i++) {
          const a = (i / RING_SEGS) * Math.PI * 2 + state.elapsed * 1.2;
          this.ringVerts[i * 3] = jp.x + Math.cos(a) * r;
          this.ringVerts[i * 3 + 1] = ry;
          this.ringVerts[i * 3 + 2] = jp.z + Math.sin(a) * r;
        }
        gl.uniform3f(this.creaseU.uInkColor, k === 0 ? 0.0 : 0.45, 0.9, 1.0);
        gl.uniform1f(this.creaseU.uAlpha, alpha);
        this.drawStreamLineVerts(gl.LINE_STRIP, this.ringVerts, RING_SEGS + 1);
      }
      const launchFlash = Math.max(0, Math.min(1, jp.cooldown / 0.75));
      if (launchFlash > 0.02) {
        const pr = lerp(2.1, 0.8, launchFlash);
        const py = jp.y + 0.45 + (1 - launchFlash) * 1.6;
        for (let i = 0; i <= RING_SEGS; i++) {
          const a = (i / RING_SEGS) * Math.PI * 2;
          this.ringVerts[i * 3] = jp.x + Math.cos(a) * pr;
          this.ringVerts[i * 3 + 1] = py;
          this.ringVerts[i * 3 + 2] = jp.z + Math.sin(a) * pr;
        }
        gl.uniform3f(this.creaseU.uInkColor, 1.0, 0.82, 0.14);
        gl.uniform1f(this.creaseU.uAlpha, Math.min(1, launchFlash * 1.2));
        this.drawStreamLineVerts(gl.LINE_STRIP, this.ringVerts, RING_SEGS + 1);
      }
      // Directional rising launch chevrons along (boostX, boostZ) so players instantly read jump-pad flight direction!
      const bLen = Math.hypot(jp.boostX, jp.boostZ);
      if (bLen > 0.5) {
        const fx = jp.boostX / bLen;
        const fz = jp.boostZ / bLen;
        const rx = -fz;
        const rz = fx;
        for (let c = 0; c < 3; c++) {
          const cf = (state.elapsed * 1.45 + jIdx * 0.17 + c * 0.333) % 1.0;
          const fwd = 0.25 + cf * 1.65;
          const cy = jp.y + 0.65 + cf * 1.55;
          const w = lerp(0.55, 0.36, cf);
          const tipX = jp.x + fx * (fwd + 0.48);
          const tipZ = jp.z + fz * (fwd + 0.48);
          const baseX = jp.x + fx * fwd;
          const baseZ = jp.z + fz * fwd;
          this.ringVerts[0] = baseX - rx * w;
          this.ringVerts[1] = cy - 0.12;
          this.ringVerts[2] = baseZ - rz * w;
          this.ringVerts[3] = tipX;
          this.ringVerts[4] = cy + 0.14;
          this.ringVerts[5] = tipZ;
          this.ringVerts[6] = baseX + rx * w;
          this.ringVerts[7] = cy - 0.12;
          this.ringVerts[8] = baseZ + rz * w;
          gl.uniform3f(this.creaseU.uInkColor, 0.18, 0.96, 1.0);
          gl.uniform1f(this.creaseU.uAlpha, (1 - cf) * 0.85);
          this.drawStreamLineVerts(gl.LINE_STRIP, this.ringVerts, 3);
        }
      }
    }

    // 4b2. Boss / Sky Archon Shield Crystal -> Live Boss 3D Energy Tether Beams
    if (state.bossCrystals.length > 0) {
      const liveBoss = state.enemies.find((e) => !e.dead && (e.kind === 'boss' || e.kind === 'archon'));
      if (liveBoss) {
        const bx = liveBoss.x;
        const by = liveBoss.y + 2.45;
        const bz = liveBoss.z;
        const segs = 14;
        for (const cr of state.bossCrystals) {
          if (!cr.active || cr.hp <= 0) continue;
          const cy = cr.y + Math.sin(state.elapsed * 3.0 + cr.id * 1.7) * 0.28;
          const dx = bx - cr.x;
          const dy = by - cy;
          const dz = bz - cr.z;
          const horizLen = Math.max(0.01, Math.hypot(dx, dz));
          const perpX = -dz / horizLen;
          const perpZ = dx / horizLen;

          // Bright golden core tether line
          this.lineScratch[0] = cr.x;
          this.lineScratch[1] = cy;
          this.lineScratch[2] = cr.z;
          this.lineScratch[3] = bx;
          this.lineScratch[4] = by;
          this.lineScratch[5] = bz;
          gl.uniform3f(this.creaseU.uInkColor, 1.0, 0.84, 0.18);
          gl.uniform1f(this.creaseU.uAlpha, 0.95);
          this.drawStreamLineVerts(gl.LINES, this.lineScratch, 2);

          // Twin undulating helical cyan energy strands
          for (let strand = 0; strand < 2; strand++) {
            const phaseOff = strand * Math.PI + cr.id * 1.3;
            for (let i = 0; i <= segs; i++) {
              const t = i / segs;
              const env = Math.sin(t * Math.PI);
              const wave = t * 14.0 - state.elapsed * 9.5 + phaseOff;
              const amp = 0.24 * env;
              this.lineScratch[i * 3] = cr.x + dx * t + perpX * Math.cos(wave) * amp;
              this.lineScratch[i * 3 + 1] = cy + dy * t + Math.sin(wave) * amp;
              this.lineScratch[i * 3 + 2] = cr.z + dz * t + perpZ * Math.cos(wave) * amp;
            }
            gl.uniform3f(this.creaseU.uInkColor, 0.0, 0.92, 1.0);
            gl.uniform1f(this.creaseU.uAlpha, 0.84);
            this.drawStreamLineVerts(gl.LINE_STRIP, this.lineScratch, segs + 1);
          }
        }
      }
    }

    // 4b3. Boss Sweep Laser (Red Telegraph Sightline OR Multi-Strand Active Sweep Beam + Impact Ring)
    if (state.bossLaser && state.bossLaser.active) {
      const bl = state.bossLaser;
      const dirX = Math.sin(bl.yaw);
      const dirZ = Math.cos(bl.yaw);
      const perpX = Math.cos(bl.yaw);
      const perpZ = -Math.sin(bl.yaw);
      const x0 = bl.originX;
      const y0 = bl.originY;
      const z0 = bl.originZ;
      const x1 = x0 + dirX * bl.length;
      const z1 = z0 + dirZ * bl.length;

      if (bl.telegraph) {
        const pulse = 0.52 + 0.48 * Math.sin(state.elapsed * 28);
        // Thin blazing red telegraph center line + flanking warning rails
        const offsets = [0, -0.16, 0.16];
        for (let k = 0; k < offsets.length; k++) {
          const off = offsets[k];
          this.lineScratch[0] = x0 + perpX * off;
          this.lineScratch[1] = y0;
          this.lineScratch[2] = z0 + perpZ * off;
          this.lineScratch[3] = x1 + perpX * off;
          this.lineScratch[4] = y0;
          this.lineScratch[5] = z1 + perpZ * off;
          gl.uniform3f(this.creaseU.uInkColor, 1.0, k === 0 ? 0.16 : 0.35, 0.14);
          gl.uniform1f(this.creaseU.uAlpha, k === 0 ? 0.95 * pulse : 0.45 * pulse);
          this.drawStreamLineVerts(gl.LINES, this.lineScratch, 2);
        }
      } else {
        // Multi-strand blazing active laser beam core + crackling outer strands + tip impact ring
        const strandSpecs: Array<{ offH: number; offY: number; rgb: Vec3; alpha: number }> = [
          { offH: 0, offY: 0, rgb: [1.0, 0.97, 0.85], alpha: 1.0 },
          { offH: 0.14, offY: 0.08, rgb: [1.0, 0.62, 0.12], alpha: 0.92 },
          { offH: -0.14, offY: -0.08, rgb: [1.0, 0.62, 0.12], alpha: 0.92 },
          { offH: 0.22, offY: -0.12, rgb: [1.0, 0.2, 0.16], alpha: 0.85 },
          { offH: -0.22, offY: 0.12, rgb: [1.0, 0.2, 0.16], alpha: 0.85 },
        ];
        for (let sIdx = 0; sIdx < strandSpecs.length; sIdx++) {
          const sp = strandSpecs[sIdx];
          const jitter = sIdx === 0 ? 0 : Math.sin(state.elapsed * 45 + sIdx * 2.1) * 0.06;
          const oh = sp.offH + jitter;
          const oy = sp.offY - jitter * 0.7;
          this.lineScratch[0] = x0 + perpX * oh;
          this.lineScratch[1] = y0 + oy;
          this.lineScratch[2] = z0 + perpZ * oh;
          this.lineScratch[3] = x1 + perpX * oh;
          this.lineScratch[4] = y0 + oy;
          this.lineScratch[5] = z1 + perpZ * oh;
          gl.uniform3fv(this.creaseU.uInkColor, sp.rgb);
          gl.uniform1f(this.creaseU.uAlpha, sp.alpha);
          this.drawStreamLineVerts(gl.LINES, this.lineScratch, 2);
        }

        // Blazing impact spark halo at the laser tip
        const tipR = 0.65 + 0.28 * Math.sin(state.elapsed * 34);
        for (let i = 0; i <= RING_SEGS; i++) {
          const a = (i / RING_SEGS) * Math.PI * 2;
          this.ringVerts[i * 3] = x1 + Math.cos(a) * tipR;
          this.ringVerts[i * 3 + 1] = y0 + Math.sin(a) * tipR * 0.55;
          this.ringVerts[i * 3 + 2] = z1 + Math.sin(a) * tipR;
        }
        gl.uniform3f(this.creaseU.uInkColor, 1.0, 0.75, 0.18);
        gl.uniform1f(this.creaseU.uAlpha, 0.9);
        this.drawStreamLineVerts(gl.LINE_STRIP, this.ringVerts, RING_SEGS + 1);
      }
    }

    // 4b4. VEX Phase Hunt Spinning Cyan-Gold 3D Target-Lock Halo Rings around Every Live Enemy Head
    if (state.timeWarpAlpha > 0.02) {
      const twA = Math.min(1, state.timeWarpAlpha);
      for (const e of state.enemies) {
        if (e.dead) continue;
        const bob =
          e.kind === 'drone'
            ? Math.sin(state.elapsed * 6.5 + e.bobPhase) * 0.12
            : e.kind === 'goblin'
              ? Math.abs(Math.sin(state.elapsed * 11.5 + e.bobPhase)) * 0.08
              : e.kind === 'weaver'
                ? Math.sin(state.elapsed * 3.8 + e.bobPhase) * 0.14
                : e.kind === 'archon'
                  ? Math.sin(state.elapsed * 2.6 + e.bobPhase) * 0.22
                  : 0;
        const hx = e.x;
        const hy = e.y + e.headOffsetY + bob;
        const hz = e.z;

        // Billboard cyan sniper target ring facing camera
        const rInner = e.headRadius * 1.48;
        const spinA = state.elapsed * 2.8 + e.id * 0.6;
        for (let i = 0; i <= RING_SEGS; i++) {
          const a = (i / RING_SEGS) * Math.PI * 2 + spinA;
          const ca = Math.cos(a) * rInner;
          const sa = Math.sin(a) * rInner;
          this.ringVerts[i * 3] = hx + right[0] * ca + up[0] * sa;
          this.ringVerts[i * 3 + 1] = hy + right[1] * ca + up[1] * sa;
          this.ringVerts[i * 3 + 2] = hz + right[2] * ca + up[2] * sa;
        }
        gl.uniform3f(this.creaseU.uInkColor, 0.0, 0.92, 1.0);
        gl.uniform1f(this.creaseU.uAlpha, 0.92 * twA);
        this.drawStreamLineVerts(gl.LINE_STRIP, this.ringVerts, RING_SEGS + 1);

        // Counter-spinning golden 3D equatorial lock halo
        const rOuter = e.headRadius * 1.85;
        const spinB = -state.elapsed * 3.4 + e.id;
        for (let i = 0; i <= RING_SEGS; i++) {
          const a = (i / RING_SEGS) * Math.PI * 2 + spinB;
          const ca = Math.cos(a) * rOuter;
          const sa = Math.sin(a) * rOuter;
          this.ringVerts[i * 3] = hx + ca;
          this.ringVerts[i * 3 + 1] = hy + Math.sin(a * 2 + spinA) * e.headRadius * 0.22;
          this.ringVerts[i * 3 + 2] = hz + sa;
        }
        gl.uniform3f(this.creaseU.uInkColor, 1.0, 0.82, 0.14);
        gl.uniform1f(this.creaseU.uAlpha, 0.78 * twA);
        this.drawStreamLineVerts(gl.LINE_STRIP, this.ringVerts, RING_SEGS + 1);
      }
    }

    // 4b4b. V7 Elite Affix Pulsing 3D Ground Aura Rings beneath Elite Enemies
    for (const e of state.enemies) {
      if (e.dead || !e.eliteAffix) continue;
      const affixRgb = ELITE_AFFIX_META[e.eliteAffix].rgb;
      const pulse = 0.94 + 0.1 * Math.sin(state.elapsed * 6.8 + e.id * 1.3);
      const outerR = (e.bodyRadius + 0.38) * pulse;
      const innerR = outerR * 0.74;
      const baseY = e.y + 0.12;
      const spin = state.elapsed * 2.2 + e.id;

      // Outer pulsing elite affix boundary halo
      for (let i = 0; i <= RING_SEGS; i++) {
        const a = (i / RING_SEGS) * Math.PI * 2 + spin;
        this.ringVerts[i * 3] = e.x + Math.cos(a) * outerR;
        this.ringVerts[i * 3 + 1] = baseY;
        this.ringVerts[i * 3 + 2] = e.z + Math.sin(a) * outerR;
      }
      gl.uniform3fv(this.creaseU.uInkColor, affixRgb);
      gl.uniform1f(this.creaseU.uAlpha, 0.92);
      this.drawStreamLineVerts(gl.LINE_STRIP, this.ringVerts, RING_SEGS + 1);

      // Counter-rotating elevated wave aura ring
      for (let i = 0; i <= RING_SEGS; i++) {
        const a = (i / RING_SEGS) * Math.PI * 2 - spin * 1.4;
        this.ringVerts[i * 3] = e.x + Math.cos(a) * innerR;
        this.ringVerts[i * 3 + 1] = baseY + 0.12 + Math.sin(a * 4 + state.elapsed * 8) * 0.05;
        this.ringVerts[i * 3 + 2] = e.z + Math.sin(a) * innerR;
      }
      gl.uniform3fv(this.creaseU.uInkColor, affixRgb);
      gl.uniform1f(this.creaseU.uAlpha, 0.68);
      this.drawStreamLineVerts(gl.LINE_STRIP, this.ringVerts, RING_SEGS + 1);
    }

    // 4b5. Stalker 3D Crimson Sniper Laser Sight & Weaver 3D Violet Shield Tether Beams
    for (const e of state.enemies) {
      if (e.dead) continue;
      if (e.kind === 'stalker' && e.state === 'telegraph' && e.sniperAimPos) {
        const pulse = 0.58 + 0.42 * Math.sin(state.elapsed * 34);
        const sx = e.x + Math.sin(e.yaw) * 0.42;
        const sy = e.y + 1.54;
        const sz = e.z + Math.cos(e.yaw) * 0.42;
        const [tx, ty, tz] = e.sniperAimPos;
        this.lineScratch[0] = sx;
        this.lineScratch[1] = sy;
        this.lineScratch[2] = sz;
        this.lineScratch[3] = tx;
        this.lineScratch[4] = ty;
        this.lineScratch[5] = tz;
        gl.uniform3f(this.creaseU.uInkColor, 1.0, 0.12, 0.32);
        gl.uniform1f(this.creaseU.uAlpha, 0.96 * pulse);
        this.drawStreamLineVerts(gl.LINES, this.lineScratch, 2);

        // Inner bright white-pink sniper glint core
        this.lineScratch[1] = sy + 0.025;
        this.lineScratch[4] = ty + 0.025;
        gl.uniform3f(this.creaseU.uInkColor, 1.0, 0.72, 0.82);
        gl.uniform1f(this.creaseU.uAlpha, 0.7 * pulse);
        this.drawStreamLineVerts(gl.LINES, this.lineScratch, 2);
      } else if (e.kind === 'weaver' && e.buffLinkTargetIds && e.buffLinkTargetIds.length > 0) {
        const wx = e.x;
        const wy = e.y + 1.38 + Math.sin(state.elapsed * 3.8 + e.bobPhase) * 0.14;
        const wz = e.z;
        const segs = 12;
        for (const tid of e.buffLinkTargetIds) {
          const ally = state.enemies.find((a) => a.id === tid && !a.dead);
          if (!ally) continue;
          const ax = ally.x;
          const ay = ally.y + ally.bodyHeight * 0.6;
          const az = ally.z;
          const dx = ax - wx;
          const dy = ay - wy;
          const dz = az - wz;
          const horizLen = Math.max(0.01, Math.hypot(dx, dz));
          const perpX = -dz / horizLen;
          const perpZ = dx / horizLen;

          // Center magenta link line
          this.lineScratch[0] = wx;
          this.lineScratch[1] = wy;
          this.lineScratch[2] = wz;
          this.lineScratch[3] = ax;
          this.lineScratch[4] = ay;
          this.lineScratch[5] = az;
          gl.uniform3f(this.creaseU.uInkColor, 0.88, 0.42, 1.0);
          gl.uniform1f(this.creaseU.uAlpha, 0.9);
          this.drawStreamLineVerts(gl.LINES, this.lineScratch, 2);

          // Swirling violet energy tether ribbon
          for (let i = 0; i <= segs; i++) {
            const t = i / segs;
            const env = Math.sin(t * Math.PI);
            const wave = t * 12.0 - state.elapsed * 8.5 + tid;
            const amp = 0.22 * env;
            this.lineScratch[i * 3] = wx + dx * t + perpX * Math.cos(wave) * amp;
            this.lineScratch[i * 3 + 1] = wy + dy * t + Math.sin(wave) * amp;
            this.lineScratch[i * 3 + 2] = wz + dz * t + perpZ * Math.cos(wave) * amp;
          }
          gl.uniform3f(this.creaseU.uInkColor, 0.62, 0.26, 1.0);
          gl.uniform1f(this.creaseU.uAlpha, 0.78);
          this.drawStreamLineVerts(gl.LINE_STRIP, this.lineScratch, segs + 1);
        }
      }
    }

    // 4b6. Crimson Archon Meteor Strike Telegraph Danger Rings (outer + shrinking countdown ring + descent rail)
    for (const ms of state.meteorStrikes) {
      if (ms.detonated || ms.telegraphTimer <= 0) continue;
      const frac = 1 - Math.max(0, Math.min(1, ms.telegraphTimer / Math.max(0.05, ms.maxTelegraph)));
      const yRing = ms.y + 0.14;

      // Outer danger boundary ring
      for (let i = 0; i <= RING_SEGS; i++) {
        const a = (i / RING_SEGS) * Math.PI * 2;
        this.ringVerts[i * 3] = ms.x + Math.cos(a) * ms.radius;
        this.ringVerts[i * 3 + 1] = yRing;
        this.ringVerts[i * 3 + 2] = ms.z + Math.sin(a) * ms.radius;
      }
      gl.uniform3f(this.creaseU.uInkColor, 1.0, 0.16, 0.16);
      gl.uniform1f(this.creaseU.uAlpha, 0.94);
      this.drawStreamLineVerts(gl.LINE_STRIP, this.ringVerts, RING_SEGS + 1);

      // Shrinking golden-crimson countdown inner ring
      const innerR = Math.max(0.24, lerp(ms.radius, 0.24, frac));
      for (let i = 0; i <= RING_SEGS; i++) {
        const a = (i / RING_SEGS) * Math.PI * 2 + state.elapsed * 3.0;
        this.ringVerts[i * 3] = ms.x + Math.cos(a) * innerR;
        this.ringVerts[i * 3 + 1] = yRing + 0.05;
        this.ringVerts[i * 3 + 2] = ms.z + Math.sin(a) * innerR;
      }
      gl.uniform3f(this.creaseU.uInkColor, 1.0, 0.72, 0.14);
      gl.uniform1f(this.creaseU.uAlpha, 0.96);
      this.drawStreamLineVerts(gl.LINE_STRIP, this.ringVerts, RING_SEGS + 1);

      // Vertical orbital targeting drop beam
      this.lineScratch[0] = ms.x;
      this.lineScratch[1] = yRing;
      this.lineScratch[2] = ms.z;
      this.lineScratch[3] = ms.x;
      this.lineScratch[4] = yRing + 26;
      this.lineScratch[5] = ms.z;
      gl.uniform3f(this.creaseU.uInkColor, 1.0, 0.22, 0.18);
      gl.uniform1f(this.creaseU.uAlpha, 0.4 + 0.45 * frac);
      this.drawStreamLineVerts(gl.LINES, this.lineScratch, 2);
    }

    // 4b7. Singularity 3D Orthogonal Spinning Purple/Cyan Accretion Rings
    for (const sg of state.singularities) {
      const lifeT = Math.max(0, Math.min(1, sg.life / Math.max(0.05, sg.maxLife)));
      const spin = state.elapsed * 4.8 + sg.id * 1.4;
      const ringSpecs: Array<{ r: number; axis: 0 | 1 | 2; rgb: Vec3 }> = sg.hostile
        ? [
            { r: 1.65, axis: 0, rgb: [1.0, 0.14, 0.46] },
            { r: 1.95, axis: 1, rgb: [0.78, 0.18, 1.0] },
            { r: 1.35, axis: 2, rgb: [1.0, 0.34, 0.64] },
          ]
        : [
            { r: 1.45, axis: 0, rgb: [0.76, 0.34, 1.0] },
            { r: 1.75, axis: 1, rgb: [0.0, 0.88, 1.0] },
            { r: 1.25, axis: 2, rgb: [0.92, 0.56, 1.0] },
          ];
      for (const rs of ringSpecs) {
        const tilt = spin * (rs.axis === 1 ? -1.1 : 1.0);
        const ct = Math.cos(tilt);
        const st = Math.sin(tilt);
        for (let i = 0; i <= RING_SEGS; i++) {
          const a = (i / RING_SEGS) * Math.PI * 2;
          const ca = Math.cos(a) * rs.r;
          const sa = Math.sin(a) * rs.r;
          let lx = 0;
          let ly = 0;
          let lz = 0;
          if (rs.axis === 0) {
            lx = ca;
            ly = sa * st;
            lz = sa * ct;
          } else if (rs.axis === 1) {
            lx = ca * ct;
            ly = sa;
            lz = ca * st;
          } else {
            lx = sa * st;
            ly = ca;
            lz = sa * ct;
          }
          this.ringVerts[i * 3] = sg.x + lx;
          this.ringVerts[i * 3 + 1] = sg.y + ly;
          this.ringVerts[i * 3 + 2] = sg.z + lz;
        }
        gl.uniform3fv(this.creaseU.uInkColor, rs.rgb);
        gl.uniform1f(this.creaseU.uAlpha, 0.88 * Math.min(1, lifeT * 2.5));
        this.drawStreamLineVerts(gl.LINE_STRIP, this.ringVerts, RING_SEGS + 1);
      }

      // Contracting gravity pull halo
      const pullPhase = (state.elapsed * 2.2 + sg.id * 0.37) % 1.0;
      const pullR = lerp(sg.radius * 0.72, 0.55, pullPhase);
      for (let i = 0; i <= RING_SEGS; i++) {
        const a = (i / RING_SEGS) * Math.PI * 2;
        this.ringVerts[i * 3] = sg.x + Math.cos(a) * pullR;
        this.ringVerts[i * 3 + 1] = sg.y;
        this.ringVerts[i * 3 + 2] = sg.z + Math.sin(a) * pullR;
      }
      gl.uniform3f(this.creaseU.uInkColor, 0.72, 0.32, 1.0);
      gl.uniform1f(this.creaseU.uAlpha, (1 - pullPhase) * 0.65);
      this.drawStreamLineVerts(gl.LINE_STRIP, this.ringVerts, RING_SEGS + 1);
    }

    // 4b8. Vault Portal Spinning Additive Portal Vortex Rings (inside XY gate aperture)
    if (state.vaultPortal && state.vaultPortal.active) {
      const vp = state.vaultPortal;
      for (let k = 0; k < 3; k++) {
        const phase = (state.elapsed * 0.9 + k / 3) % 1.0;
        const r = lerp(1.65, 0.22, phase);
        const alpha = (1 - phase) * 0.92;
        for (let i = 0; i <= RING_SEGS; i++) {
          const a = (i / RING_SEGS) * Math.PI * 2 + state.elapsed * (k % 2 === 0 ? 2.4 : -2.8);
          this.ringVerts[i * 3] = vp.x + Math.cos(a) * r;
          this.ringVerts[i * 3 + 1] = vp.y + 2.65 + Math.sin(a) * r;
          this.ringVerts[i * 3 + 2] = vp.z + Math.sin(a * 3 + state.elapsed * 5) * 0.08;
        }
        gl.uniform3f(this.creaseU.uInkColor, k === 1 ? 1.0 : 0.0, k === 1 ? 0.8 : 0.92, k === 1 ? 0.14 : 1.0);
        gl.uniform1f(this.creaseU.uAlpha, alpha);
        this.drawStreamLineVerts(gl.LINE_STRIP, this.ringVerts, RING_SEGS + 1);
      }
    }

    // 4b9. BL4 Grapple Hook Active Energy Tether Beam (multi-strand cyan-gold line)
    if (state.grappleBeam && state.grappleBeam.active) {
      const gb = state.grappleBeam;
      const gAlpha = Math.max(0.2, Math.min(1, gb.life / Math.max(0.05, gb.maxLife)));
      const sx = eye[0] + right[0] * 0.34 - up[0] * 0.22 + fwd[0] * 0.52;
      const sy = eye[1] + right[1] * 0.34 - up[1] * 0.22 + fwd[1] * 0.52;
      const sz = eye[2] + right[2] * 0.34 - up[2] * 0.22 + fwd[2] * 0.52;
      const dx = gb.targetX - sx;
      const dy = gb.targetY - sy;
      const dz = gb.targetZ - sz;

      // Golden core energy cable
      this.lineScratch[0] = sx;
      this.lineScratch[1] = sy;
      this.lineScratch[2] = sz;
      this.lineScratch[3] = gb.targetX;
      this.lineScratch[4] = gb.targetY;
      this.lineScratch[5] = gb.targetZ;
      gl.uniform3f(this.creaseU.uInkColor, 1.0, 0.86, 0.22);
      gl.uniform1f(this.creaseU.uAlpha, gAlpha);
      this.drawStreamLineVerts(gl.LINES, this.lineScratch, 2);

      // Twin helical cyan tether energy coils
      const segs = 14;
      for (let strand = 0; strand < 2; strand++) {
        const pOff = strand * Math.PI;
        for (let i = 0; i <= segs; i++) {
          const t = i / segs;
          const env = Math.sin(t * Math.PI);
          const w = t * 18.0 - state.elapsed * 20.0 + pOff;
          const amp = 0.12 * env;
          this.lineScratch[i * 3] = sx + dx * t + right[0] * Math.cos(w) * amp + up[0] * Math.sin(w) * amp;
          this.lineScratch[i * 3 + 1] = sy + dy * t + right[1] * Math.cos(w) * amp + up[1] * Math.sin(w) * amp;
          this.lineScratch[i * 3 + 2] = sz + dz * t + right[2] * Math.cos(w) * amp + up[2] * Math.sin(w) * amp;
        }
        gl.uniform3f(this.creaseU.uInkColor, 0.0, 0.92, 1.0);
        gl.uniform1f(this.creaseU.uAlpha, gAlpha * 0.9);
        this.drawStreamLineVerts(gl.LINE_STRIP, this.lineScratch, segs + 1);
      }
    }

    // 4b10. V9 Vault Coins Glowing Mid-Air Target Halo Rings (camera-facing for instant readability!)
    for (const vc of state.vaultCoins) {
      const pulse = 0.56 + 0.08 * Math.sin(state.elapsed * 24 + vc.id);
      for (let i = 0; i <= RING_SEGS; i++) {
        const a = (i / RING_SEGS) * Math.PI * 2 + state.elapsed * 5.2;
        const ca = Math.cos(a) * pulse;
        const sa = Math.sin(a) * pulse;
        this.ringVerts[i * 3] = vc.x + right[0] * ca + up[0] * sa;
        this.ringVerts[i * 3 + 1] = vc.y + right[1] * ca + up[1] * sa;
        this.ringVerts[i * 3 + 2] = vc.z + right[2] * ca + up[2] * sa;
      }
      gl.uniform3f(this.creaseU.uInkColor, 1.0, 0.84, 0.12);
      gl.uniform1f(this.creaseU.uAlpha, 0.95);
      this.drawStreamLineVerts(gl.LINE_STRIP, this.ringVerts, RING_SEGS + 1);

      const innerR = 0.39;
      for (let i = 0; i <= RING_SEGS; i++) {
        const a = (i / RING_SEGS) * Math.PI * 2 - state.elapsed * 7.5;
        const ca = Math.cos(a) * innerR;
        const sa = Math.sin(a) * innerR;
        this.ringVerts[i * 3] = vc.x + right[0] * ca + up[0] * sa;
        this.ringVerts[i * 3 + 1] = vc.y + right[1] * ca + up[1] * sa;
        this.ringVerts[i * 3 + 2] = vc.z + right[2] * ca + up[2] * sa;
      }
      gl.uniform3f(this.creaseU.uInkColor, 1.0, 0.97, 0.72);
      gl.uniform1f(this.creaseU.uAlpha, 0.85);
      this.drawStreamLineVerts(gl.LINE_STRIP, this.ringVerts, RING_SEGS + 1);
    }

    // 4b11. V9 Parried Projectiles & Micro-Missiles Glowing Trail Rings & Wake Streaks
    for (const pp of state.parriedProjectiles) {
      const spd = Math.max(0.01, Math.hypot(pp.vx, pp.vy, pp.vz));
      const nx = pp.vx / spd;
      const ny = pp.vy / spd;
      const nz = pp.vz / spd;
      // Glowing camera-facing golden-crimson shock halo
      const rHalo = 0.56 + 0.1 * Math.sin(state.elapsed * 38 + pp.id);
      for (let i = 0; i <= RING_SEGS; i++) {
        const a = (i / RING_SEGS) * Math.PI * 2 + state.elapsed * 9;
        const ca = Math.cos(a) * rHalo;
        const sa = Math.sin(a) * rHalo;
        this.ringVerts[i * 3] = pp.x + right[0] * ca + up[0] * sa;
        this.ringVerts[i * 3 + 1] = pp.y + right[1] * ca + up[1] * sa;
        this.ringVerts[i * 3 + 2] = pp.z + right[2] * ca + up[2] * sa;
      }
      gl.uniform3fv(this.creaseU.uInkColor, pp.rgb);
      gl.uniform1f(this.creaseU.uAlpha, 0.95);
      this.drawStreamLineVerts(gl.LINE_STRIP, this.ringVerts, RING_SEGS + 1);

      // Trailing velocity shock ring & blazing wake streak behind rocket
      const tx = pp.x - nx * 0.75;
      const ty = pp.y - ny * 0.75;
      const tz = pp.z - nz * 0.75;
      for (let i = 0; i <= RING_SEGS; i++) {
        const a = (i / RING_SEGS) * Math.PI * 2 - state.elapsed * 11;
        const ca = Math.cos(a) * 0.34;
        const sa = Math.sin(a) * 0.34;
        this.ringVerts[i * 3] = tx + right[0] * ca + up[0] * sa;
        this.ringVerts[i * 3 + 1] = ty + right[1] * ca + up[1] * sa;
        this.ringVerts[i * 3 + 2] = tz + right[2] * ca + up[2] * sa;
      }
      gl.uniform3f(this.creaseU.uInkColor, 1.0, 0.92, 0.42);
      gl.uniform1f(this.creaseU.uAlpha, 0.82);
      this.drawStreamLineVerts(gl.LINE_STRIP, this.ringVerts, RING_SEGS + 1);

      this.lineScratch[0] = pp.x;
      this.lineScratch[1] = pp.y;
      this.lineScratch[2] = pp.z;
      this.lineScratch[3] = pp.x - nx * 2.4;
      this.lineScratch[4] = pp.y - ny * 2.4;
      this.lineScratch[5] = pp.z - nz * 2.4;
      gl.uniform3f(this.creaseU.uInkColor, 1.0, 0.88, 0.3);
      gl.uniform1f(this.creaseU.uAlpha, 0.92);
      this.drawStreamLineVerts(gl.LINES, this.lineScratch, 2);
    }

    for (const mm of state.microMissiles) {
      const spd = Math.max(0.01, Math.hypot(mm.vx, mm.vy, mm.vz));
      const nx = mm.vx / spd;
      const ny = mm.vy / spd;
      const nz = mm.vz / spd;
      const rHalo = 0.29 + 0.05 * Math.sin(state.elapsed * 30 + mm.id);
      for (let i = 0; i <= RING_SEGS; i++) {
        const a = (i / RING_SEGS) * Math.PI * 2 + state.elapsed * 8;
        const ca = Math.cos(a) * rHalo;
        const sa = Math.sin(a) * rHalo;
        this.ringVerts[i * 3] = mm.x - nx * 0.3 + right[0] * ca + up[0] * sa;
        this.ringVerts[i * 3 + 1] = mm.y - ny * 0.3 + right[1] * ca + up[1] * sa;
        this.ringVerts[i * 3 + 2] = mm.z - nz * 0.3 + right[2] * ca + up[2] * sa;
      }
      gl.uniform3fv(this.creaseU.uInkColor, mm.rgb);
      gl.uniform1f(this.creaseU.uAlpha, 0.88);
      this.drawStreamLineVerts(gl.LINE_STRIP, this.ringVerts, RING_SEGS + 1);

      this.lineScratch[0] = mm.x;
      this.lineScratch[1] = mm.y;
      this.lineScratch[2] = mm.z;
      this.lineScratch[3] = mm.x - nx * 1.35;
      this.lineScratch[4] = mm.y - ny * 1.35;
      this.lineScratch[5] = mm.z - nz * 1.35;
      gl.uniform3fv(this.creaseU.uInkColor, mm.rgb);
      gl.uniform1f(this.creaseU.uAlpha, 0.82);
      this.drawStreamLineVerts(gl.LINES, this.lineScratch, 2);
    }

    // 4b12. V9 Rift Pylons Ground Aura Rings & Rising Rift Energy Pulse Rings
    for (const py of state.riftPylons) {
      if (!py.active || py.hp <= 0) continue;
      const baseR = Math.max(1.25, py.radius + 0.72) + 0.14 * Math.sin(state.elapsed * 5.2 + py.id);
      for (let i = 0; i <= RING_SEGS; i++) {
        const a = (i / RING_SEGS) * Math.PI * 2 + state.elapsed * 1.6;
        this.ringVerts[i * 3] = py.x + Math.cos(a) * baseR;
        this.ringVerts[i * 3 + 1] = py.y + 0.12;
        this.ringVerts[i * 3 + 2] = py.z + Math.sin(a) * baseR;
      }
      gl.uniform3f(this.creaseU.uInkColor, 0.78, 0.38, 1.0);
      gl.uniform1f(this.creaseU.uAlpha, 0.92);
      this.drawStreamLineVerts(gl.LINE_STRIP, this.ringVerts, RING_SEGS + 1);

      const climbPhase = (state.elapsed * 0.85 + py.id * 0.33) % 1.0;
      const climbR = lerp(baseR * 0.92, 0.42, climbPhase);
      const climbY = py.y + 0.35 + climbPhase * Math.max(3.6, py.height);
      for (let i = 0; i <= RING_SEGS; i++) {
        const a = (i / RING_SEGS) * Math.PI * 2 - state.elapsed * 3.0;
        this.ringVerts[i * 3] = py.x + Math.cos(a) * climbR;
        this.ringVerts[i * 3 + 1] = climbY;
        this.ringVerts[i * 3 + 2] = py.z + Math.sin(a) * climbR;
      }
      gl.uniform3f(this.creaseU.uInkColor, 0.0, 0.9, 1.0);
      gl.uniform1f(this.creaseU.uAlpha, (1 - climbPhase) * 0.85);
      this.drawStreamLineVerts(gl.LINE_STRIP, this.ringVerts, RING_SEGS + 1);
    }

    // 4b13. V9 Vault Beacon Pulsing 5.5m Capture Zone Ring & Inner Progress Fill Ring
    if (state.vaultBeacon && state.vaultBeacon.active) {
      const vb = state.vaultBeacon;
      const progFrac = Math.max(0, Math.min(1, vb.progress / 100));
      const zoneY = vb.y + 0.14;
      const zoneRgb: Vec3 = vb.inside ? [0.06, 0.94, 1.0] : [1.0, 0.78, 0.12];
      const pulseR = vb.radius + 0.12 * Math.sin(state.elapsed * (vb.inside ? 9.0 : 4.2));

      // Outer 5.5m ground capture zone ring
      for (let i = 0; i <= RING_SEGS; i++) {
        const a = (i / RING_SEGS) * Math.PI * 2 + state.elapsed * 0.65;
        this.ringVerts[i * 3] = vb.x + Math.cos(a) * pulseR;
        this.ringVerts[i * 3 + 1] = zoneY;
        this.ringVerts[i * 3 + 2] = vb.z + Math.sin(a) * pulseR;
      }
      gl.uniform3fv(this.creaseU.uInkColor, zoneRgb);
      gl.uniform1f(this.creaseU.uAlpha, 0.96);
      this.drawStreamLineVerts(gl.LINE_STRIP, this.ringVerts, RING_SEGS + 1);

      // Elevated wave boundary halo
      for (let i = 0; i <= RING_SEGS; i++) {
        const a = (i / RING_SEGS) * Math.PI * 2 - state.elapsed * 1.1;
        this.ringVerts[i * 3] = vb.x + Math.cos(a) * vb.radius;
        this.ringVerts[i * 3 + 1] = zoneY + 0.26 + Math.sin(a * 6 + state.elapsed * 5) * 0.07;
        this.ringVerts[i * 3 + 2] = vb.z + Math.sin(a) * vb.radius;
      }
      gl.uniform3f(this.creaseU.uInkColor, 1.0, 0.86, 0.24);
      gl.uniform1f(this.creaseU.uAlpha, vb.inside ? 0.88 : 0.62);
      this.drawStreamLineVerts(gl.LINE_STRIP, this.ringVerts, RING_SEGS + 1);

      // Inner expanding progress fill ring (radius scales linearly with progress / 100)
      const fillR = lerp(0.45, vb.radius * 0.96, progFrac);
      for (let i = 0; i <= RING_SEGS; i++) {
        const a = (i / RING_SEGS) * Math.PI * 2 + state.elapsed * 2.2;
        this.ringVerts[i * 3] = vb.x + Math.cos(a) * fillR;
        this.ringVerts[i * 3 + 1] = zoneY + 0.06;
        this.ringVerts[i * 3 + 2] = vb.z + Math.sin(a) * fillR;
      }
      gl.uniform3fv(this.creaseU.uInkColor, vb.inside ? [1.0, 0.92, 0.36] : [0.06, 0.92, 1.0]);
      gl.uniform1f(this.creaseU.uAlpha, 0.92);
      this.drawStreamLineVerts(gl.LINE_STRIP, this.ringVerts, RING_SEGS + 1);

      // Active charge sweep pulse ring when player stands inside
      if (vb.inside) {
        const sweepT = (state.elapsed * 1.55) % 1.0;
        const sweepR = lerp(0.6, vb.radius, sweepT);
        for (let i = 0; i <= RING_SEGS; i++) {
          const a = (i / RING_SEGS) * Math.PI * 2;
          this.ringVerts[i * 3] = vb.x + Math.cos(a) * sweepR;
          this.ringVerts[i * 3 + 1] = zoneY + 0.12 + sweepT * 0.65;
          this.ringVerts[i * 3 + 2] = vb.z + Math.sin(a) * sweepR;
        }
        gl.uniform3f(this.creaseU.uInkColor, 0.14, 0.96, 1.0);
        gl.uniform1f(this.creaseU.uAlpha, (1 - sweepT) * 0.85);
        this.drawStreamLineVerts(gl.LINE_STRIP, this.ringVerts, RING_SEGS + 1);
      }
    }

    // 4b14. V9 Vault Shrine Rotating Vertical Rune Rings & Ground Aura (dimmed when used)
    if (state.vaultShrine) {
      const sh = state.vaultShrine;
      const shMeta = SHRINE_META[sh.kind];
      const dim = sh.used ? 0.22 : 1.0;
      const spinSpeed = sh.used ? 0.35 : 1.65;
      const cyShrine = sh.y + 1.95;

      // Ground altar rune circle
      const gR = 1.48 + (sh.used ? 0 : 0.1 * Math.sin(state.elapsed * 4.5));
      for (let i = 0; i <= RING_SEGS; i++) {
        const a = (i / RING_SEGS) * Math.PI * 2 + state.elapsed * spinSpeed * 0.5;
        this.ringVerts[i * 3] = sh.x + Math.cos(a) * gR;
        this.ringVerts[i * 3 + 1] = sh.y + 0.12;
        this.ringVerts[i * 3 + 2] = sh.z + Math.sin(a) * gR;
      }
      gl.uniform3fv(this.creaseU.uInkColor, shMeta.rgb);
      gl.uniform1f(this.creaseU.uAlpha, 0.88 * dim);
      this.drawStreamLineVerts(gl.LINE_STRIP, this.ringVerts, RING_SEGS + 1);

      // Twin counter-rotating vertical rune rings framing the shrine monolith
      for (let k = 0; k < 2; k++) {
        const yawR = state.elapsed * spinSpeed * (k === 0 ? 1.0 : -1.35) + k * Math.PI * 0.5;
        const cyaw = Math.cos(yawR);
        const syaw = Math.sin(yawR);
        const rVert = k === 0 ? 1.18 : 0.96;
        for (let i = 0; i <= RING_SEGS; i++) {
          const a = (i / RING_SEGS) * Math.PI * 2;
          const ca = Math.cos(a) * rVert;
          const sa = Math.sin(a) * rVert;
          this.ringVerts[i * 3] = sh.x + ca * cyaw;
          this.ringVerts[i * 3 + 1] = cyShrine + sa;
          this.ringVerts[i * 3 + 2] = sh.z + ca * syaw;
        }
        gl.uniform3fv(this.creaseU.uInkColor, k === 0 ? shMeta.rgb : [1.0, 0.84, 0.22]);
        gl.uniform1f(this.creaseU.uAlpha, (k === 0 ? 0.9 : 0.68) * dim);
        this.drawStreamLineVerts(gl.LINE_STRIP, this.ringVerts, RING_SEGS + 1);
      }
    }

    // 4b15. V9 Elemental Hazard Pools (concentric pulsing ground circles at pool.y + 0.08)
    for (const pool of state.hazardPools) {
      if (pool.life <= 0) continue;
      const fade = Math.min(1, pool.life / 0.65);
      const yPool = pool.y + 0.08;
      const outerPulse = pool.radius * (0.96 + 0.05 * Math.sin(state.elapsed * 7.5 + pool.id));

      // Outer perimeter circle
      for (let i = 0; i <= RING_SEGS; i++) {
        const a = (i / RING_SEGS) * Math.PI * 2 + state.elapsed * 1.1;
        this.ringVerts[i * 3] = pool.x + Math.cos(a) * outerPulse;
        this.ringVerts[i * 3 + 1] = yPool;
        this.ringVerts[i * 3 + 2] = pool.z + Math.sin(a) * outerPulse;
      }
      gl.uniform3fv(this.creaseU.uInkColor, pool.rgb);
      gl.uniform1f(this.creaseU.uAlpha, 0.92 * fade);
      this.drawStreamLineVerts(gl.LINE_STRIP, this.ringVerts, RING_SEGS + 1);

      // Mid concentric hazard ring
      const midR = pool.radius * 0.66;
      for (let i = 0; i <= RING_SEGS; i++) {
        const a = (i / RING_SEGS) * Math.PI * 2 - state.elapsed * 1.8;
        this.ringVerts[i * 3] = pool.x + Math.cos(a) * midR;
        this.ringVerts[i * 3 + 1] = yPool + 0.03;
        this.ringVerts[i * 3 + 2] = pool.z + Math.sin(a) * midR;
      }
      gl.uniform3fv(this.creaseU.uInkColor, pool.rgb);
      gl.uniform1f(this.creaseU.uAlpha, 0.68 * fade);
      this.drawStreamLineVerts(gl.LINE_STRIP, this.ringVerts, RING_SEGS + 1);

      // Expanding bubbling inner elemental ripple
      const ripT = (state.elapsed * 1.45 + pool.id * 0.37) % 1.0;
      const ripR = lerp(0.25, pool.radius * 0.94, ripT);
      for (let i = 0; i <= RING_SEGS; i++) {
        const a = (i / RING_SEGS) * Math.PI * 2;
        this.ringVerts[i * 3] = pool.x + Math.cos(a) * ripR;
        this.ringVerts[i * 3 + 1] = yPool + 0.05 + ripT * 0.14;
        this.ringVerts[i * 3 + 2] = pool.z + Math.sin(a) * ripR;
      }
      gl.uniform3f(
        this.creaseU.uInkColor,
        lerp(pool.rgb[0], 1.0, 0.45),
        lerp(pool.rgb[1], 1.0, 0.45),
        lerp(pool.rgb[2], 1.0, 0.45)
      );
      gl.uniform1f(this.creaseU.uAlpha, (1 - ripT) * 0.78 * fade);
      this.drawStreamLineVerts(gl.LINE_STRIP, this.ringVerts, RING_SEGS + 1);
    }

    // 4b16. V10/V11.2 Objective Node Golden/Cyan/Emerald Aura Rings (extract-pod, finish-gate, sky-core, train-engine, checkpoint)
    for (const node of state.objectiveNodes) {
      if (!node.active && node.kind !== 'checkpoint') continue;
      if (node.completed && node.kind !== 'checkpoint') continue;
      if (node.kind !== 'checkpoint' && node.maxHp > 0 && node.hp <= 0) continue;

      const finishUnlocked = node.kind === 'finish-gate' && state.speedrunTargetsLeft === 0;
      const baseR =
        node.kind === 'checkpoint'
          ? 2.15 + 0.14 * Math.sin(state.elapsed * 5.8)
          : node.kind === 'extract-pod' || node.kind === 'finish-gate'
            ? 2.85 + 0.18 * Math.sin(state.elapsed * 6.5)
            : Math.max(1.5, node.radius + 0.6) + 0.14 * Math.sin(state.elapsed * 5.2);
      const ringRgb: Vec3 =
        node.kind === 'checkpoint'
          ? node.completed
            ? [0.14, 1.0, 0.58]
            : [0.0, 0.9, 1.0]
          : node.kind === 'extract-pod'
            ? [1.0, 0.84, 0.16]
            : node.kind === 'finish-gate'
              ? finishUnlocked
                ? [1.0, 0.84, 0.14]
                : [0.62, 0.44, 1.0]
              : node.kind === 'sky-core'
                ? [0.0, 0.92, 1.0]
                : [1.0, 0.38, 0.14];

      // Primary ground aura ring
      for (let i = 0; i <= RING_SEGS; i++) {
        const a = (i / RING_SEGS) * Math.PI * 2 + state.elapsed * 1.8;
        this.ringVerts[i * 3] = node.x + Math.cos(a) * baseR;
        this.ringVerts[i * 3 + 1] = node.y + 0.14;
        this.ringVerts[i * 3 + 2] = node.z + Math.sin(a) * baseR;
      }
      gl.uniform3fv(this.creaseU.uInkColor, ringRgb);
      gl.uniform1f(this.creaseU.uAlpha, 0.94);
      this.drawStreamLineVerts(gl.LINE_STRIP, this.ringVerts, RING_SEGS + 1);

      // Rising golden/accent energy halo rings for extract-pod, finish-gate & activated checkpoints
      if (node.kind === 'extract-pod' || node.kind === 'finish-gate' || (node.kind === 'checkpoint' && node.completed)) {
        for (let k = 0; k < 2; k++) {
          const riseT = (state.elapsed * 0.95 + k * 0.5) % 1.0;
          const rr = lerp(baseR * 0.95, 1.25, riseT);
          const ry = node.y + 0.25 + riseT * (node.kind === 'checkpoint' ? 2.2 : 3.8);
          for (let i = 0; i <= RING_SEGS; i++) {
            const a = (i / RING_SEGS) * Math.PI * 2 - state.elapsed * 2.4;
            this.ringVerts[i * 3] = node.x + Math.cos(a) * rr;
            this.ringVerts[i * 3 + 1] = ry;
            this.ringVerts[i * 3 + 2] = node.z + Math.sin(a) * rr;
          }
          gl.uniform3fv(
            this.creaseU.uInkColor,
            node.kind === 'checkpoint'
              ? [0.14, 1.0, 0.58]
              : k === 0
                ? [1.0, 0.86, 0.18]
                : node.kind === 'extract-pod'
                  ? [0.14, 1.0, 0.58]
                  : finishUnlocked
                    ? [0.0, 0.94, 1.0]
                    : [0.68, 0.48, 1.0]
          );
          gl.uniform1f(
            this.creaseU.uAlpha,
            (1 - riseT) * (node.kind === 'checkpoint' ? 0.72 : finishUnlocked || node.kind === 'extract-pod' ? 0.95 : 0.55)
          );
          this.drawStreamLineVerts(gl.LINE_STRIP, this.ringVerts, RING_SEGS + 1);
        }
      } else {
        const climbT = (state.elapsed * 1.1 + node.x * 0.1) % 1.0;
        const cr = lerp(baseR * 0.92, 0.55, climbT);
        for (let i = 0; i <= RING_SEGS; i++) {
          const a = (i / RING_SEGS) * Math.PI * 2 - state.elapsed * 3.2;
          this.ringVerts[i * 3] = node.x + Math.cos(a) * cr;
          this.ringVerts[i * 3 + 1] = node.y + 0.4 + climbT * Math.max(3.2, node.height);
          this.ringVerts[i * 3 + 2] = node.z + Math.sin(a) * cr;
        }
        gl.uniform3f(this.creaseU.uInkColor, 1.0, 0.84, 0.18);
        gl.uniform1f(this.creaseU.uAlpha, (1 - climbT) * 0.84);
        this.drawStreamLineVerts(gl.LINE_STRIP, this.ringVerts, RING_SEGS + 1);
      }
    }

    // 4b17. V10 Train & Foundry Horizontal Laser Gate Beams (slide underneath y < yLow!)
    for (const lg of state.trainLasers) {
      if (!lg.active) continue;
      if (lg.beamOn) {
        const beamCount = 4;
        const pulse = 0.82 + 0.18 * Math.sin(state.elapsed * 42);
        for (let b = 0; b < beamCount; b++) {
          const frac = beamCount > 1 ? b / (beamCount - 1) : 0.5;
          const by = lerp(lg.yLow, lg.yHigh, frac);
          // Outer blazing crimson horizontal laser beam
          this.lineScratch[0] = lg.minX;
          this.lineScratch[1] = by;
          this.lineScratch[2] = lg.z;
          this.lineScratch[3] = lg.maxX;
          this.lineScratch[4] = by;
          this.lineScratch[5] = lg.z;
          gl.uniform3f(this.creaseU.uInkColor, 1.0, 0.14, 0.16);
          gl.uniform1f(this.creaseU.uAlpha, 0.98 * pulse);
          this.drawStreamLineVerts(gl.LINES, this.lineScratch, 2);

          // Offset hot white-pink inner plasma core strand
          this.lineScratch[1] = by + 0.035;
          this.lineScratch[4] = by + 0.035;
          gl.uniform3f(this.creaseU.uInkColor, 1.0, 0.78, 0.72);
          gl.uniform1f(this.creaseU.uAlpha, 0.85 * pulse);
          this.drawStreamLineVerts(gl.LINES, this.lineScratch, 2);

          // Lower duplicate glow strand for crisp volumetric readability
          this.lineScratch[1] = by - 0.035;
          this.lineScratch[4] = by - 0.035;
          gl.uniform3f(this.creaseU.uInkColor, 1.0, 0.28, 0.14);
          gl.uniform1f(this.creaseU.uAlpha, 0.74 * pulse);
          this.drawStreamLineVerts(gl.LINES, this.lineScratch, 2);
        }
        // Emitter spark rings at both wall mounts
        const midY = (lg.yLow + lg.yHigh) * 0.5;
        for (const ex of [lg.minX, lg.maxX]) {
          for (let i = 0; i <= RING_SEGS; i++) {
            const a = (i / RING_SEGS) * Math.PI * 2;
            this.ringVerts[i * 3] = ex;
            this.ringVerts[i * 3 + 1] = midY + Math.cos(a) * 0.42;
            this.ringVerts[i * 3 + 2] = lg.z + Math.sin(a) * 0.42;
          }
          gl.uniform3f(this.creaseU.uInkColor, 1.0, 0.42, 0.22);
          gl.uniform1f(this.creaseU.uAlpha, 0.88);
          this.drawStreamLineVerts(gl.LINE_STRIP, this.ringVerts, RING_SEGS + 1);
        }
      } else {
        // Off-cycle: dim pulsing emitter rings + subtle preview threshold warning line
        const dimPulse = 0.28 + 0.22 * Math.sin(state.elapsed * 12);
        const midY = (lg.yLow + lg.yHigh) * 0.5;
        for (const ex of [lg.minX, lg.maxX]) {
          for (let i = 0; i <= RING_SEGS; i++) {
            const a = (i / RING_SEGS) * Math.PI * 2;
            this.ringVerts[i * 3] = ex;
            this.ringVerts[i * 3 + 1] = midY + Math.cos(a) * 0.26;
            this.ringVerts[i * 3 + 2] = lg.z + Math.sin(a) * 0.26;
          }
          gl.uniform3f(this.creaseU.uInkColor, 1.0, 0.24, 0.22);
          gl.uniform1f(this.creaseU.uAlpha, dimPulse);
          this.drawStreamLineVerts(gl.LINE_STRIP, this.ringVerts, RING_SEGS + 1);
        }
        this.lineScratch[0] = lg.minX;
        this.lineScratch[1] = lg.yLow;
        this.lineScratch[2] = lg.z;
        this.lineScratch[3] = lg.maxX;
        this.lineScratch[4] = lg.yLow;
        this.lineScratch[5] = lg.z;
        gl.uniform3f(this.creaseU.uInkColor, 1.0, 0.36, 0.26);
        gl.uniform1f(this.creaseU.uAlpha, dimPulse * 0.6);
        this.drawStreamLineVerts(gl.LINES, this.lineScratch, 2);
      }
    }

    // 4b18. V10/V11.2 Train Routes Endless Twin Steel/Maglev Rails & 32 Rushing Crossties (batched into 3 stream draws!)
    if (isTrainArenaId(state.arenaId)) {
      const isOrbital = state.arenaId === 'train-orbital';
      const isFoundry = state.arenaId === 'train-foundry';
      const railY = isOrbital ? -2.2 : -2.44;
      // Primary twin gleaming steel / maglev rail tracks (1 batched draw)
      const ls = this.lineScratch;
      ls[0] = -3.8; ls[1] = railY; ls[2] = -165;
      ls[3] = -3.8; ls[4] = railY; ls[5] = 65;
      ls[6] = 3.8; ls[7] = railY; ls[8] = -165;
      ls[9] = 3.8; ls[10] = railY; ls[11] = 65;
      if (isOrbital) {
        gl.uniform3f(this.creaseU.uInkColor, 0.0, 0.92, 1.0);
      } else if (isFoundry) {
        gl.uniform3f(this.creaseU.uInkColor, 1.0, 0.42, 0.16);
      } else {
        gl.uniform3f(this.creaseU.uInkColor, 0.92, 0.86, 0.72);
      }
      gl.uniform1f(this.creaseU.uAlpha, 0.92);
      this.drawStreamLineVerts(gl.LINES, ls, 4);

      // Twin hot friction spark / maglev flux rail edge strands (1 batched draw)
      ls[0] = -3.66; ls[1] = railY + 0.04; ls[2] = -165;
      ls[3] = -3.66; ls[4] = railY + 0.04; ls[5] = 65;
      ls[6] = 3.66; ls[7] = railY + 0.04; ls[8] = -165;
      ls[9] = 3.66; ls[10] = railY + 0.04; ls[11] = 65;
      if (isOrbital) {
        gl.uniform3f(this.creaseU.uInkColor, 1.0, 0.28, 0.72);
      } else if (isFoundry) {
        gl.uniform3f(this.creaseU.uInkColor, 1.0, 0.72, 0.16);
      } else {
        gl.uniform3f(this.creaseU.uInkColor, 1.0, 0.62, 0.18);
      }
      gl.uniform1f(this.creaseU.uAlpha, 0.68);
      this.drawStreamLineVerts(gl.LINES, ls, 4);

      // All 32 rushing crossties / maglev energy pulse bars packed into 1 single batched gl.LINES draw call!
      const tieSpan = 200;
      const tieMin = -150;
      const tieCount = 32;
      let tiePtr = 0;
      for (let t = 0; t < tieCount; t++) {
        const tz = tieMin + ((((t * (tieSpan / tieCount) + state.trainScrollDist) % tieSpan) + tieSpan) % tieSpan);
        ls[tiePtr++] = -4.65;
        ls[tiePtr++] = railY - 0.08;
        ls[tiePtr++] = tz;
        ls[tiePtr++] = 4.65;
        ls[tiePtr++] = railY - 0.08;
        ls[tiePtr++] = tz;
      }
      if (isOrbital) {
        gl.uniform3f(this.creaseU.uInkColor, 0.0, 0.76, 1.0);
      } else if (isFoundry) {
        gl.uniform3f(this.creaseU.uInkColor, 0.88, 0.26, 0.14);
      } else {
        gl.uniform3f(this.creaseU.uInkColor, 0.76, 0.56, 0.34);
      }
      gl.uniform1f(this.creaseU.uAlpha, 0.55);
      this.drawStreamLineVerts(gl.LINES, ls, tieCount * 2);
    }

    // 4b. Volumetric Camera-Facing Billboard Bullet Beams & Chain Lightning Ribbons (zero-GC)
    if (state.tracers.length > 0) {
      const drawTracerQuad = (
        x0: number,
        y0: number,
        z0: number,
        x1: number,
        y1: number,
        z1: number,
        sx: number,
        sy: number,
        sz: number,
        halfW: number,
        r: number,
        g: number,
        b: number,
        alpha: number
      ) => {
        const w0 = halfW * 0.45;
        const w1 = halfW;
        const ls = this.lineScratch;
        // Tri 1: p0L, p0R, p1R
        ls[0] = x0 - sx * w0;
        ls[1] = y0 - sy * w0;
        ls[2] = z0 - sz * w0;
        ls[3] = x0 + sx * w0;
        ls[4] = y0 + sy * w0;
        ls[5] = z0 + sz * w0;
        ls[6] = x1 + sx * w1;
        ls[7] = y1 + sy * w1;
        ls[8] = z1 + sz * w1;
        // Tri 2: p0L, p1R, p1L
        ls[9] = x0 - sx * w0;
        ls[10] = y0 - sy * w0;
        ls[11] = z0 - sz * w0;
        ls[12] = x1 + sx * w1;
        ls[13] = y1 + sy * w1;
        ls[14] = z1 + sz * w1;
        ls[15] = x1 - sx * w1;
        ls[16] = y1 - sy * w1;
        ls[17] = z1 - sz * w1;

        gl.uniform3f(this.creaseU.uInkColor, r, g, b);
        gl.uniform1f(this.creaseU.uAlpha, alpha);
        this.drawStreamLineVerts(gl.TRIANGLES, ls, 6);
      };

      for (const tr of state.tracers) {
        const lifeT = Math.max(0, Math.min(1, tr.life / Math.max(0.01, tr.maxLife)));
        const fullDx = tr.x1 - tr.x0;
        const fullDy = tr.y1 - tr.y0;
        const fullDz = tr.z1 - tr.z0;
        if (fullDx * fullDx + fullDy * fullDy + fullDz * fullDz < 0.0004) continue;

        // Short-lived gunfire tracers render as sleek traveling bolts instead of frozen full-length lines
        const isTravelingBolt = tr.maxLife <= 0.075;
        const prog = 1 - lifeT;
        const t0 = isTravelingBolt ? Math.min(0.86, prog * 1.08) : 0;
        const t1 = isTravelingBolt ? Math.min(1.0, 0.34 + prog * 1.65) : 1;
        const x0 = tr.x0 + fullDx * t0;
        const y0 = tr.y0 + fullDy * t0;
        const z0 = tr.z0 + fullDz * t0;
        const x1 = tr.x0 + fullDx * t1;
        const y1 = tr.y0 + fullDy * t1;
        const z1 = tr.z0 + fullDz * t1;

        const dx = x1 - x0;
        const dy = y1 - y0;
        const dz = z1 - z0;
        if (dx * dx + dy * dy + dz * dz < 0.0004) continue;

        const mx = (x0 + x1) * 0.5;
        const my = (y0 + y1) * 0.5;
        const mz = (z0 + z1) * 0.5;
        const vx = eye[0] - mx;
        const vy = eye[1] - my;
        const vz = eye[2] - mz;

        let sx = dy * vz - dz * vy;
        let sy = dz * vx - dx * vz;
        let sz = dx * vy - dy * vx;
        const sLen = Math.hypot(sx, sy, sz);
        if (sLen > 1e-4) {
          sx /= sLen;
          sy /= sLen;
          sz /= sLen;
        } else {
          sx = right[0];
          sy = right[1];
          sz = right[2];
        }

        // Smooth near-eye attenuation so strafing past a fresh tracer never flashes a fat bar across the camera
        const tailEyeDist = Math.hypot(x0 - eye[0], y0 - eye[1], z0 - eye[2]);
        const nearFade = Math.max(0.18, Math.min(1.0, (tailEyeDist - 0.65) / 1.9));
        const baseW = (tr.width ?? 0.03) * (0.55 + 0.45 * lifeT) * (0.65 + 0.35 * nearFade);
        const alphaScale = lifeT * nearFade;

        // Layer 1: Crisp outer elemental glow ribbon
        drawTracerQuad(
          x0,
          y0,
          z0,
          x1,
          y1,
          z1,
          sx,
          sy,
          sz,
          baseW * 1.45,
          tr.rgb[0],
          tr.rgb[1],
          tr.rgb[2],
          alphaScale * 0.46
        );
        // Layer 2: Bright white-hot plasma core streak
        drawTracerQuad(
          x0,
          y0,
          z0,
          x1,
          y1,
          z1,
          sx,
          sy,
          sz,
          baseW * 0.62,
          lerp(tr.rgb[0], 1.0, 0.78),
          lerp(tr.rgb[1], 1.0, 0.78),
          lerp(tr.rgb[2], 1.0, 0.78),
          alphaScale * 0.9
        );
      }
    }

    // 4b2. Ultra-fine micro target pinpoint for the long tactical laser (fades off completely during ADS)
    const laserDotAdsFade = clamp01(1 - state.viewModel.adsAlpha * 3.8);
    if (state.laserActive && state.laserHitPos && state.phase === 'playing' && laserDotAdsFade > 0.01) {
      const hp = state.laserHitPos;
      const px = hp[0] - fwd[0] * 0.04;
      const py = hp[1] - fwd[1] * 0.04;
      const pz = hp[2] - fwd[2] * 0.04;
      const dist = Math.max(0.6, state.laserHitDist || 12);
      const focused = state.laserFocused ? 1 : 0;
      const pulse = 0.94 + 0.06 * Math.sin(state.elapsed * 26);
      const outerR = Math.max(0.011, Math.min(0.052, 0.008 + dist * 0.0012)) * lerp(0.9, 1.15, focused) * pulse;
      const coreR = outerR * 0.45;
      const segs = 8;
      const ls = this.lineScratch;

      const drawLaserDotFan = (rad: number, r: number, g: number, b: number, alpha: number) => {
        let ptr = 0;
        for (let i = 0; i < segs; i++) {
          const a0 = (i / segs) * Math.PI * 2;
          const a1 = ((i + 1) / segs) * Math.PI * 2;
          const c0 = Math.cos(a0) * rad;
          const s0 = Math.sin(a0) * rad;
          const c1 = Math.cos(a1) * rad;
          const s1 = Math.sin(a1) * rad;
          ls[ptr++] = px;
          ls[ptr++] = py;
          ls[ptr++] = pz;
          ls[ptr++] = px + right[0] * c0 + up[0] * s0;
          ls[ptr++] = py + right[1] * c0 + up[1] * s0;
          ls[ptr++] = pz + right[2] * c0 + up[2] * s0;
          ls[ptr++] = px + right[0] * c1 + up[0] * s1;
          ls[ptr++] = py + right[1] * c1 + up[1] * s1;
          ls[ptr++] = pz + right[2] * c1 + up[2] * s1;
        }
        gl.uniform3f(this.creaseU.uInkColor, r, g, b);
        gl.uniform1f(this.creaseU.uAlpha, alpha);
        this.drawStreamLineVerts(gl.TRIANGLES, ls, segs * 3);
      };

      const enemyBoost = state.laserHitEnemy ? 1.18 : 1.0;
      drawLaserDotFan(
        outerR,
        0.13,
        1.0,
        0.54,
        Math.min(0.55, lerp(0.22, 0.4, focused) * enemyBoost * laserDotAdsFade)
      );
      drawLaserDotFan(
        coreR,
        0.84,
        1.0,
        0.92,
        Math.min(0.88, lerp(0.56, 0.82, focused) * enemyBoost * laserDotAdsFade)
      );
    }

    // 4c. 3D Shockwave Nova Rings
    if (state.rings.length > 0) {
      for (const rg of state.rings) {
        const t = 1 - Math.max(0, rg.life / Math.max(0.01, rg.maxLife));
        const r = lerp(0.5, rg.maxRadius, t);
        const alpha = 1 - t;
        for (let i = 0; i <= RING_SEGS; i++) {
          const a = (i / RING_SEGS) * Math.PI * 2;
          this.ringVerts[i * 3] = rg.x + Math.cos(a) * r;
          this.ringVerts[i * 3 + 1] = rg.y + 0.15;
          this.ringVerts[i * 3 + 2] = rg.z + Math.sin(a) * r;
        }
        gl.uniform3fv(this.creaseU.uInkColor, rg.rgb);
        gl.uniform1f(this.creaseU.uAlpha, alpha);
        this.drawStreamLineVerts(gl.LINE_STRIP, this.ringVerts, RING_SEGS + 1);
      }
    }

    // 4c2. V12.2 Jiahao Sticky C4 Planted Beacon Halo & Inescapable Foot-C4 Crimson Danger Rings (0 GC)
    for (const g of state.activeGrenades) {
      if (!g.isStickyC4 || !g.stuck || g.isFootSelfC4) continue;
      const urgency = clamp01(1 - g.life / 1.8);
      const pulse = 0.5 + 0.5 * Math.sin(state.elapsed * 14 + urgency * urgency * 30 + g.id * 1.7);
      const beaconR = 0.48 + 0.14 * pulse;
      for (let i = 0; i <= RING_SEGS; i++) {
        const a = (i / RING_SEGS) * Math.PI * 2 + state.elapsed * 3.2;
        this.ringVerts[i * 3] = g.x + Math.cos(a) * beaconR;
        this.ringVerts[i * 3 + 1] = g.y + 0.04;
        this.ringVerts[i * 3 + 2] = g.z + Math.sin(a) * beaconR;
      }
      gl.uniform3f(this.creaseU.uInkColor, 1.0, lerp(0.38, 0.1, pulse), 0.12);
      gl.uniform1f(this.creaseU.uAlpha, 0.72 + 0.25 * pulse);
      this.drawStreamLineVerts(gl.LINE_STRIP, this.ringVerts, RING_SEGS + 1);
    }

    if (hasFootSelfC4) {
      for (const g of state.activeGrenades) {
        if (!g.isFootSelfC4 || g.life <= 0) continue;
        const isGround = g.footC4Glued === false;
        const isHeavy = g.footC4Stage === 'heavy';
        const fuse = Math.max(0.1, g.footC4Fuse ?? 0.6);
        const tLeft = Math.max(0, g.life);
        const progress = clamp01(1 - tLeft / fuse);
        const urgentPulse = 0.5 + 0.5 * Math.sin((fuse - tLeft) * (isGround ? 24 + progress * 36 : 36 + progress * 55));
        const cx = isGround ? g.x : state.playerX;
        const fy = isGround ? g.y - 0.02 : state.playerY + 0.06;
        const cz = isGround ? g.z : state.playerZ;

        if (isGround) {
          // Exact dodge boundary ring at ground drop coordinates (3.4m safe-exit edge!)
          const dodgeR = g.footC4BlastRadius ?? 3.4;
          for (let i = 0; i <= RING_SEGS; i++) {
            const a = (i / RING_SEGS) * Math.PI * 2 + state.elapsed * 2.4;
            this.ringVerts[i * 3] = cx + Math.cos(a) * dodgeR;
            this.ringVerts[i * 3 + 1] = fy;
            this.ringVerts[i * 3 + 2] = cz + Math.sin(a) * dodgeR;
          }
          gl.uniform3f(this.creaseU.uInkColor, 1.0, 0.68, 0.14);
          gl.uniform1f(this.creaseU.uAlpha, 0.85 + 0.15 * urgentPulse);
          this.drawStreamLineVerts(gl.LINE_STRIP, this.ringVerts, RING_SEGS + 1);

          // Contracting countdown ring toward the ground C4 block
          const innerR = Math.max(0.35, lerp(dodgeR, 0.35, progress));
          for (let i = 0; i <= RING_SEGS; i++) {
            const a = (i / RING_SEGS) * Math.PI * 2 - state.elapsed * 4.2;
            this.ringVerts[i * 3] = cx + Math.cos(a) * innerR;
            this.ringVerts[i * 3 + 1] = fy + 0.04;
            this.ringVerts[i * 3 + 2] = cz + Math.sin(a) * innerR;
          }
          gl.uniform3f(this.creaseU.uInkColor, 1.0, 0.36, 0.12);
          gl.uniform1f(this.creaseU.uAlpha, 0.92);
          this.drawStreamLineVerts(gl.LINE_STRIP, this.ringVerts, RING_SEGS + 1);
          continue;
        }

        // Outer glued danger ring right at player's ground feet
        const outerR = lerp(2.15, 1.32, progress) + 0.14 * urgentPulse;
        for (let i = 0; i <= RING_SEGS; i++) {
          const a = (i / RING_SEGS) * Math.PI * 2 + state.elapsed * 4.5;
          this.ringVerts[i * 3] = cx + Math.cos(a) * outerR;
          this.ringVerts[i * 3 + 1] = fy;
          this.ringVerts[i * 3 + 2] = cz + Math.sin(a) * outerR;
        }
        gl.uniform3f(this.creaseU.uInkColor, 1.0, isHeavy ? 0.36 : 0.12, 0.1);
        gl.uniform1f(this.creaseU.uAlpha, 0.92 + 0.08 * urgentPulse);
        this.drawStreamLineVerts(gl.LINE_STRIP, this.ringVerts, RING_SEGS + 1);

        // Rapidly contracting countdown ring
        const innerR = Math.max(0.34, lerp(1.55, 0.34, progress));
        for (let i = 0; i <= RING_SEGS; i++) {
          const a = (i / RING_SEGS) * Math.PI * 2 - state.elapsed * 6.2;
          this.ringVerts[i * 3] = cx + Math.cos(a) * innerR;
          this.ringVerts[i * 3 + 1] = fy + 0.03;
          this.ringVerts[i * 3 + 2] = cz + Math.sin(a) * innerR;
        }
        gl.uniform3f(this.creaseU.uInkColor, 1.0, isHeavy ? 0.62 : 0.44, 0.12);
        gl.uniform1f(this.creaseU.uAlpha, 0.96);
        this.drawStreamLineVerts(gl.LINE_STRIP, this.ringVerts, RING_SEGS + 1);

        // Elevated peripheral-visible alarm ring so danger reads even when aiming horizontally
        const hiR = 1.28 + 0.14 * urgentPulse;
        for (let i = 0; i <= RING_SEGS; i++) {
          const a = (i / RING_SEGS) * Math.PI * 2 + state.elapsed * 7.5;
          this.ringVerts[i * 3] = cx + Math.cos(a) * hiR;
          this.ringVerts[i * 3 + 1] = fy + 0.18;
          this.ringVerts[i * 3 + 2] = cz + Math.sin(a) * hiR;
        }
        gl.uniform3f(this.creaseU.uInkColor, 1.0, isHeavy ? 0.42 : 0.18, 0.16);
        gl.uniform1f(this.creaseU.uAlpha, 0.65 + 0.32 * urgentPulse);
        this.drawStreamLineVerts(gl.LINE_STRIP, this.ringVerts, RING_SEGS + 1);
      }
    }

    // 4d. 3D Diamond-Star Spark Particles
    const pCount = Math.min(state.particles.length, MAX_PARTICLES);
    if (pCount > 0) {
      for (let i = 0; i < pCount; i++) {
        const p = state.particles[i];
        const o = i * 8;
        this.particleStaging[o] = p.x;
        this.particleStaging[o + 1] = p.y;
        this.particleStaging[o + 2] = p.z;
        this.particleStaging[o + 3] = p.rgb[0];
        this.particleStaging[o + 4] = p.rgb[1];
        this.particleStaging[o + 5] = p.rgb[2];
        this.particleStaging[o + 6] = p.size;
        this.particleStaging[o + 7] = Math.max(0, p.life / Math.max(0.01, p.maxLife));
      }
      gl.useProgram(this.particleProg);
      gl.uniformMatrix4fv(this.particleU.uViewProj, false, viewProj);
      gl.uniform1f(this.particleU.uDpr, this.effectiveDpr);
      gl.bindVertexArray(this.particleVao);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.particleBuf);
      gl.bufferData(gl.ARRAY_BUFFER, MAX_PARTICLES * 8 * 4, gl.STREAM_DRAW);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.particleStaging.subarray(0, pCount * 8));
      gl.drawArrays(gl.POINTS, 0, pCount);
    }

    gl.bindVertexArray(null);
    gl.depthMask(true);
    gl.disable(gl.BLEND);

    // V13.3 P1: world done → upscale low-res world onto the native canvas; ViewModel below renders at native resolution
    if (this.worldFboActive) {
      this.compositeWorldFbo();
    }

    // =========================================================================
    // PASS 5: Depth-Cleared 3D First-Person Held ViewModel (4th-Slot Knife OR Gun)
    // =========================================================================
    const hideScopedTube =
      !state.isKnifeActive &&
      isScopedOpticWeapon(state.activeWeapon) &&
      state.viewModel.adsAlpha > 0.52;

    const jiahaoEmoteKind = state.viewModel.jiahaoEmoteKind ?? 'none';
    const jiahaoEmoteP = clamp01(state.viewModel.jiahaoEmoteProgress ?? 0);
    const jiahaoEmoteActive =
      state.phase !== 'title' && jiahaoEmoteKind !== 'none' && jiahaoEmoteP > 0;
    const jiahaoEmoteTuck = jiahaoEmoteActive
      ? inspectEnvelope(jiahaoEmoteP, 0.09, 0.89)
      : 0;
    const hideHeldForEmote = jiahaoEmoteTuck > 0.92 || tpAlpha > 0.02;
    const c4ActionKind = state.viewModel.c4ActionKind ?? 'none';
    const c4ActionP = clamp01(state.viewModel.c4ActionProgress ?? 0);
    const c4ActionActive =
      state.phase !== 'title' &&
      c4ActionKind !== 'none' &&
      c4ActionP > 0 &&
      !jiahaoEmoteActive &&
      tpAlpha < 0.02;
    const c4WeaponTuck = c4ActionActive
      ? c4ActionKind === 'throw'
        ? inspectEnvelope(c4ActionP, 0.12, 0.72)
        : inspectEnvelope(c4ActionP, 0.14, 0.62) * 0.35
      : 0;
    let vmDepthCleared = false;

    if (state.phase === 'title') {
      this.gunPoseCur.fill(0);
      this.gunPoseVel.fill(0);
      this.leftPushupPose = 0;
      this.lastGunPoseMode = 'idle';
      this.lastGunPoseElapsed = state.elapsed;
      this.resetSmearBuffer();
    }

    if (state.phase !== 'title' && state.isKnifeActive && !hideHeldForEmote) {
      this.gunPoseCur.fill(0);
      this.gunPoseVel.fill(0);
      this.leftPushupPose = 0;
      this.lastGunPoseMode = 'knife';
      this.lastGunPoseElapsed = state.elapsed;
      gl.clear(gl.DEPTH_BUFFER_BIT);
      vmDepthCleared = true;
      const vm = state.viewModel;
      const knifeJetCurve = jetBoostAlpha > 0.001 ? Math.sin(jetBoostAlpha * Math.PI * 0.5) : 0;
      const knifeStallCurve = jetStallAlpha > 0.001 ? Math.sin(jetStallAlpha * Math.PI) : 0;
      const knifeBrakeSnap = knifeStallCurve * 0.45;
      const knifeProne = clamp01(vm.proneAlpha ?? 0);
      const vmFov = ((54 + knifeJetCurve * 5.8) * Math.PI) / 180;
      const vmProj = mat4PerspectiveInto(this.mVmProj, vmFov, aspect, 0.03, 12);
      const knifeScale = 0.245;

      const breathX = Math.sin(state.elapsed * 2.1) * 0.005;
      const breathY = Math.cos(state.elapsed * 4.2) * 0.004;
      const bobX = Math.cos(vm.walkPhase) * 0.017 * vm.walkSpeedNorm;
      const bobY = Math.abs(Math.sin(vm.walkPhase)) * 0.018 * vm.walkSpeedNorm;

      // Pure analytical zero-GC knife pose evaluator (V12.1 Hero Frame hold + grounded hand coupling)
      const evalKnifePose = (drawP: number, inspectP: number, meleeP: number) => {
        const drawActive = drawP > 0;
        const effectiveSwapDip = drawActive ? 0 : vm.swapDip;

        const dynTx =
          breathX +
          bobX +
          vm.swayX * 1.15 -
          vm.sprintAlpha * 0.026 -
          knifeProne * 0.022 -
          knifeJetCurve * 0.026;
        const dynTy =
          breathY -
          bobY +
          vm.swayY * 1.15 -
          effectiveSwapDip * 0.32 -
          vm.slideTilt * 0.05 -
          vm.crouchAlpha * 0.018 -
          knifeProne * 0.048 -
          knifeJetCurve * 0.064 +
          knifeStallCurve * 0.012 -
          knifeBrakeSnap * 0.016;
        const dynTz =
          vm.sprintAlpha * 0.02 +
          knifeProne * 0.03 +
          knifeJetCurve * 0.072 -
          knifeBrakeSnap * 0.022;
        const dynRx =
          -knifeBrakeSnap * 0.075 -
          effectiveSwapDip * 0.95 -
          vm.sprintAlpha * 0.16 -
          knifeProne * 0.15 -
          knifeJetCurve * 0.24;
        const dynRy =
          effectiveSwapDip * 1.6 +
          vm.sprintAlpha * 0.12 +
          knifeProne * 0.08 +
          knifeJetCurve * 0.12;
        const dynRz =
          vm.slideTilt * 0.26 +
          vm.sprintAlpha * 0.14 -
          vm.crouchAlpha * 0.06 -
          knifeProne * 0.13 +
          knifeJetCurve * 0.14;

        const baseTx = 0.245 + dynTx;
        const baseTy = -0.205 + dynTy;
        const baseTz = -0.455 + dynTz;
        const baseRotX = -0.14 + dynRx;
        const baseRotY = 0.28 + dynRy;
        const baseRotZ = 0.14 + dynRz;

        let tx = baseTx;
        let ty = baseTy;
        let tz = baseTz;
        let rotX = baseRotX;
        let rotY = baseRotY;
        let rotZ = baseRotZ;
        let spinRotX = 0;
        let spinRotY = 0;
        let spinRotZ = 0;
        let flashAmt = effectiveSwapDip * 0.22;
        let sheenRimBoost = 0;
        let tossAlpha = 0;
        let catchAlpha = 0;
        let heroHold = 0;
        let spinFaceOn = 0;
        let spinOmega = 0;
        let pivotW = 0;

        // V13.3 All-6-Knives Spin-Out Draw — shared pure model (knifeDrawPose.ts) so headless #60~#63 audit the exact production math
        if (drawActive && meleeP <= 0) {
          const d = evalKnifeDrawDelta(
            state.knifeSkin,
            vm.knifeDrawStyle,
            vm.knifeDrawVariant,
            drawP,
            this.knifeDrawDelta,
            this.knifeDrawOpts
          );
          tx += d.tx;
          ty += d.ty;
          tz += d.tz;
          rotX += d.rotX;
          rotY += d.rotY;
          rotZ += d.rotZ;
          spinRotX += d.spinRotX;
          flashAmt = Math.max(flashAmt, d.flashAmt);
          sheenRimBoost = Math.max(sheenRimBoost, d.sheenRimBoost);
          tossAlpha = Math.max(tossAlpha, d.tossAlpha);
          catchAlpha = Math.max(catchAlpha, d.catchAlpha);
          spinFaceOn = d.faceOn;
          spinOmega = d.spinOmega;
          pivotW = d.pivotW;
        }

        // Melee 3-Hit Light Combo & Heavy Stab Animation
        if (meleeP > 0) {
          const p = clamp01(meleeP);
          const comboStep = vm.meleeComboStep ?? 0;
          if (vm.meleeSwingHeavy) {
            if (p < 0.26) {
              const w = p / 0.26;
              tx += 0.06 * w;
              ty += -0.04 * w;
              tz += 0.1 * w;
              rotX += 0.35 * w;
            } else {
              const thrust = Math.sin(((p - 0.26) / 0.74) * Math.PI);
              tx -= 0.22 * thrust;
              ty += 0.04 * thrust;
              tz -= 0.3 * thrust;
              rotX -= 1.25 * thrust;
              rotY -= 0.32 * thrust;
              flashAmt = Math.max(flashAmt, thrust * 0.45);
              sheenRimBoost = Math.max(sheenRimBoost, thrust * 0.42);
            }
          } else {
            // Fluid 3-hit alternating combo (Slash -> Backhand Rise -> Cross Finisher)
            const arc = Math.sin(p * Math.PI);
            const sweep = Math.sin((p - 0.18) * Math.PI);
            if (comboStep === 1) {
              tx += -0.32 * (1 - p) + 0.18 * arc;
              ty += -0.06 * (1 - p) + 0.1 * arc;
              tz -= 0.15 * arc;
              rotX -= 0.48 * arc;
              rotY -= 1.02 * sweep;
              rotZ -= 1.24 * arc;
            } else if (comboStep === 2) {
              tx += 0.08 * (1 - p) - 0.36 * arc;
              ty += 0.14 * (1 - p) - 0.16 * arc;
              tz -= 0.24 * arc;
              rotX -= 0.96 * arc;
              rotY += 0.68 * sweep;
              rotZ += 0.92 * arc;
            } else {
              tx += 0.14 * (1 - p) - 0.52 * arc;
              ty += 0.09 * Math.sin(p * Math.PI * 2) - 0.05 * arc;
              tz -= 0.16 * arc;
              rotX -= 0.55 * arc;
              rotY += 1.05 * sweep;
              rotZ += 1.38 * arc;
            }
            flashAmt = Math.max(flashAmt, arc * (comboStep === 2 ? 0.38 : 0.3));
          }
        }

        // V12.1 P1-4 Hero Frame + Chainable F-Key / [3] Knife Inspect Routines (All 6 Skins!)
        if (inspectP > 0 && vm.inspectKind !== 'none' && vm.inspectKind !== 'weapon') {
          const p = clamp01(inspectP);
          const chain = vm.inspectChainCount ?? 0;
          const chainTier = chain === 0 ? 0 : chain % 2 === 1 ? 1 : 2;
          const env = inspectEnvelope(p, chain > 0 ? 0.09 : 0.14, 0.85);
          const wristBreatheX = Math.sin(p * Math.PI * 4) * 0.006 * env;
          const wristBreatheY = Math.cos(p * Math.PI * 3) * 0.005 * env;

          if (chainTier === 0) {
            // Smooth ~300ms Hero Frame hold plateau across p in [0.34, 0.58]
            heroHold = smoothstep(0.24, 0.34, p) * (1 - smoothstep(0.58, 0.72, p));
            const glintWave = Math.sin(clamp01((p - 0.34) / 0.24) * Math.PI) * heroHold;
            const introSpin = easeInOutRange(0.0, 0.32, p);

            let heroTx = 0.095;
            let heroTy = -0.04;
            let heroTz = -0.56;
            let heroRotX = -0.5;
            let heroRotY = 1.36;
            let heroRotZ = 0.06;

            if (state.knifeSkin === 'butterfly') {
              // Quick crisp butterfly snap-flip -> Hero Frame broadside -> smooth lock return
              const sZ = introSpin * Math.PI * 2;
              rotZ += sZ;
              spinRotZ += sZ;
              rotX += Math.sin(introSpin * Math.PI * 2) * 0.36 * (1 - heroHold) * env;
              tx += -0.11 * env + wristBreatheX;
              ty += (0.075 + Math.sin(introSpin * Math.PI) * 0.025) * env + wristBreatheY;
              heroTx = 0.102;
              heroTy = -0.028;
              heroTz = -0.57;
              heroRotX = -0.54;
              heroRotY = 1.36 + glintWave * 0.045;
              heroRotZ = 0.06;
              sheenRimBoost = Math.max(sheenRimBoost, (0.28 + 0.22 * glintWave) * env);
              flashAmt = Math.max(flashAmt, (0.08 + 0.14 * glintWave) * env);
            } else if (state.knifeSkin === 'karambit') {
              // Silky ring-spin flourish -> Hero Frame crescent hook showcase
              const sX = introSpin * Math.PI * 2;
              rotX += sX;
              spinRotX += sX;
              tx += -0.115 * env + wristBreatheX;
              ty += (0.082 + Math.sin(introSpin * Math.PI) * 0.018) * env + wristBreatheY;
              heroTx = 0.118;
              heroTy = 0.004;
              heroTz = -0.50;
              heroRotX = -0.14;
              heroRotY = 1.38 + glintWave * 0.04;
              heroRotZ = 0.16;
              sheenRimBoost = Math.max(sheenRimBoost, (0.3 + 0.22 * glintWave) * env);
              flashAmt = Math.max(flashAmt, (0.08 + 0.16 * glintWave) * env);
            } else if (state.knifeSkin === 'katana') {
              // Graceful diagonal iaido draw-pan -> broadside steel Hero Frame
              const pan = smoothstep(0.08, 0.88, p);
              tx += (-0.13 + Math.sin((pan - 0.5) * Math.PI) * 0.06) * env + wristBreatheX;
              ty += (0.058 + Math.sin(pan * Math.PI) * 0.018) * env + wristBreatheY;
              rotY += (-0.4 + pan * 0.9) * (1 - heroHold) * env;
              rotX += -0.52 * (1 - heroHold) * env;
              heroTx = 0.132;
              heroTy = -0.032;
              heroTz = -0.58;
              heroRotX = -0.84;
              heroRotY = 1.35 + glintWave * 0.05;
              heroRotZ = -0.06;
              sheenRimBoost = Math.max(sheenRimBoost, (0.32 + 0.24 * glintWave) * env);
              flashAmt = Math.max(flashAmt, (0.08 + 0.18 * glintWave) * env);
            } else if (state.knifeSkin === 'phase') {
              // Weightless prism axial hover-spin -> crisp Hero Frame crystal showcase
              const sY = introSpin * Math.PI * 2;
              rotY += sY;
              spinRotY += sY;
              tx += -0.12 * env + wristBreatheX;
              ty += (0.085 + Math.sin(p * Math.PI * 3) * 0.014) * env + wristBreatheY;
              heroTx = 0.112;
              heroTy = -0.052;
              heroTz = -0.58;
              heroRotX = -0.48;
              heroRotY = 1.36 + glintWave * 0.05;
              heroRotZ = 0.05;
              sheenRimBoost = Math.max(sheenRimBoost, (0.36 + 0.26 * glintWave) * env);
              flashAmt = Math.max(flashAmt, (0.12 + 0.18 * glintWave) * env);
            } else if (state.knifeSkin === 'kunai') {
              // Rapid shinobi ring-whip intro -> Hero Frame diamond blade hold (zero top-right tip clip!) -> neat exit flick
              const sX = introSpin * Math.PI * 2;
              const exitArc = tossParabola(p, 0.66, 0.94);
              const exitCatch = catchImpact(p, 0.91);
              tossAlpha = Math.max(tossAlpha, exitArc * 0.85);
              catchAlpha = Math.max(catchAlpha, exitCatch * 0.8);
              rotX += sX;
              spinRotX += sX;
              tx += -0.12 * env + wristBreatheX;
              ty += (0.06 + exitArc * 0.075) * env + wristBreatheY;
              tz += -0.028 * exitArc * env;
              heroTx = 0.098;
              heroTy = -0.042;
              heroTz = -0.56;
              heroRotX = -0.34;
              heroRotY = 1.37 + glintWave * 0.045;
              heroRotZ = -0.08;
              sheenRimBoost = Math.max(sheenRimBoost, (0.32 + 0.24 * glintWave) * env);
              flashAmt = Math.max(flashAmt, (0.1 + 0.18 * glintWave + 0.16 * exitArc) * env);
            } else {
              // Scythe: hooked crescent sweep -> deeper diagonal Hero Frame (zero crescent off-screen clip!)
              const sX = introSpin * Math.PI * 2;
              rotX += sX;
              spinRotX += sX;
              tx += -0.11 * env + wristBreatheX;
              ty += (0.068 + Math.sin(introSpin * Math.PI) * 0.025) * env + wristBreatheY;
              tz += -0.05 * env;
              heroTx = 0.132;
              heroTy = -0.044;
              heroTz = -0.59;
              heroRotX = -0.26;
              heroRotY = 1.37 + glintWave * 0.045;
              heroRotZ = -0.08;
              sheenRimBoost = Math.max(sheenRimBoost, (0.34 + 0.24 * glintWave) * env);
              flashAmt = Math.max(flashAmt, (0.1 + 0.18 * glintWave) * env);
            }

            if (heroHold > 1e-4) {
              // Keep completed 2*PI intro spin cleanly represented in rot while blending smoothly into Hero Frame
              const spinCarryX = Math.round(spinRotX / (Math.PI * 2)) * Math.PI * 2;
              const spinCarryY = Math.round(spinRotY / (Math.PI * 2)) * Math.PI * 2;
              const spinCarryZ = Math.round(spinRotZ / (Math.PI * 2)) * Math.PI * 2;
              tx = lerp(tx, heroTx + breathX * 0.45, heroHold);
              ty = lerp(ty, heroTy + breathY * 0.45, heroHold);
              tz = lerp(tz, heroTz, heroHold);
              rotX = lerp(rotX, heroRotX + spinCarryX, heroHold);
              rotY = lerp(rotY, heroRotY + spinCarryY, heroHold);
              rotZ = lerp(rotZ, heroRotZ + spinCarryZ, heroHold);
            }
          } else if (state.knifeSkin === 'butterfly') {
            if (chainTier === 1) {
              const hop = tossParabola(p, 0.08, 0.8);
              const spin = easeInOutSine(p);
              tossAlpha = Math.max(tossAlpha, hop);
              catchAlpha = Math.max(catchAlpha, catchImpact(p, 0.8));
              tx += (-0.15 + Math.sin(p * Math.PI * 2) * 0.032) * env;
              ty += (0.075 + hop * 0.125) * env;
              tz += (0.02 - 0.035 * hop) * env;
              const sZ = spin * Math.PI * 4;
              rotZ += sZ;
              spinRotZ += sZ;
              rotX += Math.sin(p * Math.PI * 3) * 0.62 * env;
              rotY += (0.52 + Math.sin(p * Math.PI * 2) * 0.44) * env;
              flashAmt = Math.max(flashAmt, (0.12 + 0.2 * hop) * env);
              sheenRimBoost = Math.max(sheenRimBoost, 0.46 * env);
            } else {
              const spin = easeInOutSine(p);
              tx += (-0.145 + Math.sin(p * Math.PI * 3) * 0.048) * env;
              ty += (0.095 + Math.sin(p * Math.PI * 2) * 0.045) * env;
              tz += 0.032 * env;
              const sZ = spin * Math.PI * 4;
              rotZ += sZ;
              spinRotZ += sZ;
              rotX += Math.sin(p * Math.PI * 4) * 0.64 * env;
              rotY += (0.42 + Math.cos(p * Math.PI * 3) * 0.52) * env;
              flashAmt = Math.max(flashAmt, (0.14 + 0.2 * Math.abs(Math.sin(p * Math.PI * 4))) * env);
              sheenRimBoost = Math.max(sheenRimBoost, 0.56 * env);
            }
          } else if (state.knifeSkin === 'karambit') {
            if (chainTier === 1) {
              const spin = easeInOutSine(p);
              tx += -0.135 * env + Math.sin(p * Math.PI * 3) * 0.014 * env;
              ty += (0.088 + Math.sin(p * Math.PI * 4) * 0.016) * env;
              tz += 0.036 * env;
              const sX = spin * Math.PI * 4;
              rotX += sX;
              spinRotX += sX;
              rotY += (0.42 + Math.sin(p * Math.PI * 2) * 0.34) * env;
              rotZ += Math.sin(p * Math.PI * 3) * 0.26 * env;
              flashAmt = Math.max(flashAmt, (0.14 + 0.16 * Math.abs(Math.sin(p * Math.PI * 4))) * env);
              sheenRimBoost = Math.max(sheenRimBoost, 0.48 * env);
            } else {
              const backSpin = easeInOutRange(0.0, 0.44, p);
              const fwdSpin = easeInOutRange(0.46, 0.98, p);
              tx += (-0.14 + Math.sin(p * Math.PI * 2) * 0.025) * env;
              ty += (0.092 + Math.sin(p * Math.PI * 3) * 0.024) * env;
              tz += 0.036 * env;
              const sX = -backSpin * Math.PI * 2 + fwdSpin * Math.PI * 2;
              rotX += sX;
              spinRotX += sX;
              rotY += (0.48 + Math.sin(p * Math.PI * 3) * 0.42) * env;
              rotZ += Math.sin(p * Math.PI * 2) * 0.36 * env;
              flashAmt = Math.max(flashAmt, (0.16 + 0.2 * Math.sin(smoothstep(0.36, 0.62, p) * Math.PI)) * env);
              sheenRimBoost = Math.max(sheenRimBoost, 0.58 * env);
            }
          } else if (state.knifeSkin === 'katana') {
            if (chainTier === 1) {
              const twirl = easeInOutRange(0.0, 0.58, p);
              const hold = smoothstep(0.54, 0.88, p);
              tx += (-0.15 + Math.sin(hold * Math.PI) * 0.05) * env;
              ty += (0.078 + Math.sin(twirl * Math.PI) * 0.042) * env;
              tz += -0.02 * env;
              const sZ = twirl * Math.PI * 2;
              rotZ += sZ + 1.02 * Math.sin(hold * Math.PI) * env;
              spinRotZ += sZ;
              rotY += (-0.42 + Math.sin(p * Math.PI * 2) * 0.72) * env;
              rotX += Math.sin(twirl * Math.PI * 2) * 0.42 * env;
              flashAmt = Math.max(flashAmt, (0.14 + 0.2 * Math.sin(twirl * Math.PI)) * env);
              sheenRimBoost = Math.max(sheenRimBoost, 0.48 * env);
            } else {
              const spin = easeInOutSine(p);
              tx += (-0.155 + Math.sin(p * Math.PI * 2) * 0.06) * env;
              ty += (0.085 + Math.cos(p * Math.PI * 4) * 0.024) * env;
              tz += -0.02 * env;
              const sZ = spin * Math.PI * 4;
              rotZ += sZ + 0.55 * env;
              spinRotZ += sZ;
              rotY += Math.sin(p * Math.PI * 3) * 0.62 * env;
              rotX += Math.sin(p * Math.PI * 3) * 0.48 * env;
              flashAmt = Math.max(flashAmt, (0.16 + 0.22 * Math.abs(Math.sin(p * Math.PI * 4))) * env);
              sheenRimBoost = Math.max(sheenRimBoost, 0.6 * env);
            }
          } else if (state.knifeSkin === 'phase') {
            if (chainTier === 1) {
              const doubleHop = Math.abs(Math.sin(p * Math.PI * 2));
              const spin = easeInOutSine(p);
              tossAlpha = Math.max(tossAlpha, doubleHop);
              tx += (-0.15 + Math.sin(p * Math.PI * 2) * 0.035) * env;
              ty += (0.088 + doubleHop * 0.095) * env;
              tz += (0.02 - 0.025 * doubleHop) * env;
              const sY = spin * Math.PI * 4;
              rotY += sY;
              spinRotY += sY;
              rotZ += Math.sin(p * Math.PI * 4) * 0.32 * env;
              rotX += Math.sin(p * Math.PI * 4) * 0.36 * env;
              flashAmt = Math.max(flashAmt, (0.18 + 0.24 * doubleHop) * env);
              sheenRimBoost = Math.max(sheenRimBoost, 0.52 * env);
            } else {
              const spin = easeInOutSine(p);
              tossAlpha = Math.max(tossAlpha, env * 0.72);
              tx += (-0.145 + Math.cos(p * Math.PI * 3) * 0.042) * env;
              ty += (0.115 + Math.sin(p * Math.PI * 3) * 0.042) * env;
              tz += 0.028 * env;
              const sY = spin * Math.PI * 4;
              const sX = spin * Math.PI * 2;
              rotY += sY;
              rotX += sX;
              spinRotY += sY;
              spinRotX += sX;
              rotZ += Math.sin(p * Math.PI * 3) * 0.48 * env;
              flashAmt = Math.max(flashAmt, (0.2 + 0.24 * Math.abs(Math.sin(p * Math.PI * 4))) * env);
              sheenRimBoost = Math.max(sheenRimBoost, 0.64 * env);
            }
          } else if (state.knifeSkin === 'kunai') {
            if (chainTier === 1) {
              const spin = easeInOutSine(p);
              tx += -0.14 * env + Math.sin(p * Math.PI * 3) * 0.016 * env;
              ty += (0.072 + Math.sin(p * Math.PI * 4) * 0.016) * env;
              tz += -0.02 * env;
              const sX = spin * Math.PI * 4;
              rotX += sX;
              spinRotX += sX;
              rotY += (0.38 + Math.sin(p * Math.PI * 2) * 0.36) * env;
              rotZ += Math.sin(p * Math.PI * 3) * 0.26 * env;
              flashAmt = Math.max(flashAmt, (0.16 + 0.18 * Math.abs(Math.sin(p * Math.PI * 4))) * env);
              sheenRimBoost = Math.max(sheenRimBoost, 0.54 * env);
            } else {
              const hop = tossParabola(p, 0.08, 0.86);
              const spin = easeInOutSine(p);
              tossAlpha = Math.max(tossAlpha, hop);
              catchAlpha = Math.max(catchAlpha, catchImpact(p, 0.86));
              tx += (-0.145 + Math.sin(p * Math.PI * 3) * 0.036) * env;
              ty += (0.056 + hop * 0.115) * env;
              tz += (-0.015 - 0.04 * hop) * env;
              const sX = spin * Math.PI * 4;
              rotX += sX;
              spinRotX += sX;
              rotY += Math.sin(p * Math.PI * 2) * 0.72 * env;
              rotZ += Math.sin(p * Math.PI * 3) * 0.42 * env;
              flashAmt = Math.max(flashAmt, (0.18 + 0.24 * hop) * env);
              sheenRimBoost = Math.max(sheenRimBoost, 0.64 * env);
            }
          } else {
            if (chainTier === 1) {
              const spin = easeInOutSine(p);
              tx += (-0.145 + Math.sin(p * Math.PI * 2) * 0.068) * env;
              ty += (0.068 + Math.sin(p * Math.PI * 4) * 0.028) * env;
              tz += -0.045 * env;
              const sX = spin * Math.PI * 4;
              rotX += sX;
              spinRotX += sX;
              rotZ += Math.sin(p * Math.PI * 2) * 0.62 * env;
              rotY += (0.32 + Math.cos(p * Math.PI * 2) * 0.48) * env;
              flashAmt = Math.max(flashAmt, (0.14 + 0.2 * Math.abs(Math.sin(p * Math.PI * 4))) * env);
              sheenRimBoost = Math.max(sheenRimBoost, 0.52 * env);
            } else {
              const rev = easeInOutRange(0.0, 0.42, p);
              const fwd = easeInOutRange(0.44, 0.98, p);
              tx += (-0.15 + Math.sin(p * Math.PI * 3) * 0.056) * env;
              ty += (0.072 + Math.sin(p * Math.PI * 2) * 0.036) * env;
              tz += -0.048 * env;
              const sX = -rev * Math.PI * 2 + fwd * Math.PI * 2;
              rotX += sX;
              spinRotX += sX;
              rotZ += Math.sin(p * Math.PI * 3) * 0.68 * env;
              rotY += (-0.25 + Math.sin(p * Math.PI * 2) * 0.65) * env;
              flashAmt = Math.max(flashAmt, (0.18 + 0.24 * Math.abs(Math.sin(p * Math.PI * 4))) * env);
              sheenRimBoost = Math.max(sheenRimBoost, 0.64 * env);
            }
          }
        }

        // Guard near-plane clearance so dramatic spins never clip z = -0.03
        tz = Math.min(tz, -0.34);

        // C-infinity continuous grounded wrist angles (strip full 2*PI/4*PI finger-spins so forearm never helicopters!)
        const out = this.knifePoseOut;
        // Hand anchor = uncompensated grip translation, so the hand never orbits with the MEC pivot shift
        out.anchorTx = tx;
        out.anchorTy = ty;
        out.anchorTz = tz;
        if (pivotW > 0) {
          // V13.3 conditional MEC spin pivot: t' = t + s·(R_ref − R)·(w·q), exactly 0 when w = 0 or spinRotX ≡ 0 (mod 2π)
          const po = spinPivotOffset(state.knifeSkin, pivotW, rotY, rotX, rotZ, spinRotX, knifeScale, this.knifePivotOff);
          tx += po[0];
          ty += po[1];
          tz += po[2];
        }
        out.tx = tx;
        out.ty = ty;
        out.tz = tz;
        out.rotX = rotX;
        out.rotY = rotY;
        out.rotZ = rotZ;
        out.baseTx = baseTx;
        out.baseTy = baseTy;
        out.baseTz = baseTz;
        out.baseRotX = baseRotX;
        out.baseRotY = baseRotY;
        out.baseRotZ = baseRotZ;
        out.handRotX = rotX - spinRotX + Math.sin(spinRotX) * 0.22;
        out.handRotY = rotY - spinRotY + Math.sin(spinRotY) * 0.24;
        out.handRotZ = rotZ - spinRotZ + Math.sin(spinRotZ) * 0.22;
        out.flashAmt = flashAmt;
        out.sheenRimBoost = sheenRimBoost;
        out.tossAlpha = tossAlpha;
        out.catchAlpha = catchAlpha;
        out.heroHold = heroHold;
        out.spinFaceOn = spinFaceOn;
        out.spinOmega = spinOmega;
        return out;
      };

      this.knifeDrawOpts.aspect = aspect;
      const curPose = evalKnifePose(vm.knifeDrawProgress, vm.inspectProgress, vm.meleeSwingProgress);
      if (jiahaoEmoteTuck > 0) {
        curPose.ty -= jiahaoEmoteTuck * 0.36;
        curPose.anchorTy -= jiahaoEmoteTuck * 0.36;
        curPose.baseTy -= jiahaoEmoteTuck * 0.36;
      } else if (c4WeaponTuck > 0) {
        curPose.tx += c4WeaponTuck * 0.04;
        curPose.ty -= c4WeaponTuck * 0.05;
        curPose.anchorTy -= c4WeaponTuck * 0.05;
        curPose.baseTy -= c4WeaponTuck * 0.05;
      }
      // V13.3 P0-2 anti-strobe: band softness = half the per-frame spin step (rad ≈ Δndl near a threshold)
      const rawVmDt = state.elapsed - this.lastVmElapsed;
      // Sentinel: first frame / resume from pause / clock rewind fall back to 1/60 (same policy as smearLastElapsed)
      const vmFrameDt =
        rawVmDt <= 0 || rawVmDt > 0.1 ? 1 / 60 : Math.min(1 / 30, Math.max(1 / 480, rawVmDt));
      this.lastVmElapsed = state.elapsed;
      const vmSpinFace = clamp01(curPose.spinFaceOn);
      const vmSpinSoft = Math.min(0.22, 0.5 * curPose.spinOmega * vmFrameDt) * vmSpinFace;
      const km = mat4SetTRSUniformInto(
        this.mVmModel,
        curPose.tx,
        curPose.ty,
        curPose.tz,
        curPose.rotY,
        curPose.rotX,
        curPose.rotZ,
        knifeScale
      );
      const skinMeta = KNIFE_SKIN_MAP[state.knifeSkin];
      const riftA = Math.max(0, Math.min(1, state.riftStormAlpha));
      const knifeFlash = Math.min(
        0.85,
        Math.max(
          curPose.flashAmt,
          riftA > 0.02
            ? riftA * (0.28 + 0.18 * Math.sin(state.elapsed * 22)) + state.slashArcFlash * 0.42
            : 0
        )
      );
      const baseKnifeRim: Vec3 =
        curPose.sheenRimBoost > 0.01
          ? [
              lerp(skinMeta.glowRgb[0], 1.0, Math.min(0.65, curPose.sheenRimBoost * 0.6)),
              lerp(skinMeta.glowRgb[1], 1.0, Math.min(0.65, curPose.sheenRimBoost * 0.6)),
              lerp(skinMeta.glowRgb[2], 1.0, Math.min(0.65, curPose.sheenRimBoost * 0.6)),
            ]
          : skinMeta.glowRgb;
      const knifeRim: Vec3 =
        riftA > 0.02
          ? [
              lerp(baseKnifeRim[0], 1.0, riftA * 0.65),
              lerp(baseKnifeRim[1], 0.26, riftA * 0.35),
              lerp(baseKnifeRim[2], 0.96, riftA * 0.72),
            ]
          : baseKnifeRim;
      const vmOutlineW = state.linework === 'comic' ? 0.0044 : 0.0022;
      const bladeWorldMat = km;
      const knifeGpu = this.knifeGpus[state.knifeSkin];
      this.vmSpinX = vmSpinFace;
      this.vmSpinY = vmSpinSoft;
      this.drawCelObject({
        gpu: knifeGpu,
        model: km,
        viewProj: vmProj,
        cameraPos: ZERO_VEC3,
        inkRgb,
        outline: true,
        outlineWidth: vmOutlineW,
        outlineDistFactor: 1.0,
        outlineMinClamp: 0.72,
        outlineMaxClamp: 1.2,
        depthBias: 0.0007,
        flashAmt: knifeFlash,
        rimRgb: knifeRim,
        lineStrength,
        // Interior crease LINES alias hardest while spinning: fade 85% with the face-on spin envelope
        creaseAlpha: creaseAlpha * (1 - 0.85 * vmSpinFace),
        lightMode,
        elapsed: state.elapsed,
        fogScale: 0.0,
        isViewmodel: true,
      });
      this.vmSpinX = 0;
      this.vmSpinY = 0;

      // V12.1 P1-2 Grounded First-Person Mechanical Tactical Glove for Melee Knife
      {
        const isRightHandOpen = curPose.tossAlpha > 0.08;
        const knifeHandGpu = isRightHandOpen ? this.knifeHandOpenGpu : this.knifeHandClosedGpu;
        let handTx: number;
        let handTy: number;
        let handTz: number;
        let handRx: number;
        let handRy: number;
        let handRz: number;
        if (isRightHandOpen) {
          const waitBlend = curPose.tossAlpha;
          if (vm.knifeDrawProgress > 0 && vm.meleeSwingProgress <= 0) {
            // V13.4 Draw-only tucked cupped waiting hand: fingertips/upper palm peek at bottom-right (maxY ~ -0.84),
            // wrist & forearm stay 100% below bottom edge, Z strictly in front of all 6 spinning knives (no 3D clip).
            const openEase = smoothstep(0.08, 0.16, curPose.tossAlpha);
            const targetTx = curPose.baseTx + 0.01;
            const targetTy = curPose.baseTy + 0.044;
            const targetTz = Math.min(-0.35, curPose.baseTz + 0.105);
            handTx = lerp(curPose.anchorTx, targetTx, openEase);
            handTy = Math.min(targetTy, lerp(curPose.anchorTy, targetTy, openEase));
            handTz = lerp(curPose.anchorTz, targetTz, openEase);
            handRy = lerp(curPose.handRotY, curPose.baseRotY - 0.12 * waitBlend, openEase);
            handRx = lerp(curPose.handRotX, curPose.baseRotX - 0.08 * waitBlend, openEase);
            handRz = lerp(curPose.handRotZ, curPose.baseRotZ + 0.12 * waitBlend, openEase);
          } else {
            handTx = lerp(curPose.anchorTx, curPose.baseTx - 0.032, 0.62);
            handTy = curPose.baseTy - 0.042 - waitBlend * 0.038;
            handTz = Math.min(-0.42, curPose.baseTz + 0.015);
            handRy = curPose.baseRotY - 0.16 * waitBlend;
            handRx = curPose.baseRotX - 0.1 * waitBlend;
            handRz = curPose.baseRotZ + 0.14 * curPose.tossAlpha;
          }
        } else {
          const catchDip = curPose.catchAlpha;
          handTx = curPose.anchorTx;
          handTy = curPose.anchorTy - catchDip * 0.024;
          handTz = curPose.anchorTz;
          handRx = curPose.handRotX - catchDip * 0.14;
          handRy = curPose.handRotY;
          handRz = curPose.handRotZ;
        }
        mat4SetTRSUniformInto(
          this.mHandLocal,
          handTx,
          handTy,
          handTz,
          handRy,
          handRx,
          handRz,
          knifeScale
        );
        this.drawCelObject({
          gpu: knifeHandGpu,
          model: this.mHandLocal,
          viewProj: vmProj,
          cameraPos: ZERO_VEC3,
          inkRgb,
          outline: true,
          outlineWidth: vmOutlineW,
          outlineDistFactor: 1.0,
          outlineMinClamp: 0.72,
          outlineMaxClamp: 1.2,
          depthBias: 0.0007,
          flashAmt: curPose.catchAlpha * 0.16,
          rimRgb: knifeRim,
          lineStrength,
          creaseAlpha,
          lightMode,
          elapsed: state.elapsed,
          fogScale: 0.0,
          isViewmodel: true,
        });
      }

      // V12.1 P1-3 Hard-Cut 2-Band Comic Smear Blade Ribbon (zero-GC ring buffer + outer tip ink contour)
      // Strictly disabled during knife draw spins so 60Hz~300Hz spinning blades stay 100% solid & crystal-sharp with zero ghosting!
      const isMeleeSlash = vm.meleeSwingProgress > 0;
      const knifeAnimActive =
        isMeleeSlash ||
        (vm.inspectProgress > 0 && vm.inspectKind !== 'none' && vm.inspectKind !== 'weapon');
      const smearDt = this.smearLastElapsed >= 0 ? state.elapsed - this.smearLastElapsed : 0.016;
      this.smearLastElapsed = state.elapsed;

      if (!allowKnifeSmear || state.phase !== 'playing' || !knifeAnimActive) {
        this.resetSmearBuffer();
      } else {
        const ep = KNIFE_BLADE_ENDPOINTS[state.knifeSkin];
        transformPointInto(bladeWorldMat, ep.root, this.smearCurRoot, 0);
        transformPointInto(bladeWorldMat, ep.tip, this.smearCurTip, 0);

        const needReset =
          this.smearSkin !== state.knifeSkin ||
          this.smearCount === 0 ||
          smearDt <= 0 ||
          smearDt > 0.12;

        if (needReset) {
          this.smearSkin = state.knifeSkin;
          this.smearHead = 0;
          this.smearCount = 1;
          this.smearRoots[0] = this.smearCurRoot[0];
          this.smearRoots[1] = this.smearCurRoot[1];
          this.smearRoots[2] = this.smearCurRoot[2];
          this.smearTips[0] = this.smearCurTip[0];
          this.smearTips[1] = this.smearCurTip[1];
          this.smearTips[2] = this.smearCurTip[2];
        } else {
          const prevOff = this.smearHead * 3;
          const dx = this.smearCurTip[0] - this.smearTips[prevOff];
          const dy = this.smearCurTip[1] - this.smearTips[prevOff + 1];
          const dz = this.smearCurTip[2] - this.smearTips[prevOff + 2];
          const stepDist = Math.hypot(dx, dy, dz);
          const tipVel = stepDist / Math.max(0.004, smearDt);

          if (stepDist > 0.52) {
            // Teleport / abrupt chain restart guard: flush stale tail to prevent cross-screen streaks
            this.smearHead = 0;
            this.smearCount = 1;
            this.smearRoots[0] = this.smearCurRoot[0];
            this.smearRoots[1] = this.smearCurRoot[1];
            this.smearRoots[2] = this.smearCurRoot[2];
            this.smearTips[0] = this.smearCurTip[0];
            this.smearTips[1] = this.smearCurTip[1];
            this.smearTips[2] = this.smearCurTip[2];
          } else if (tipVel < 0.72 || curPose.heroHold > 0.78) {
            // Blade slowed into Hero Frame hold or settle: rapidly dissolve tail and reset when idle
            if (tipVel < 0.32 || this.smearCount <= 2) {
              this.smearCount = 0;
            } else {
              this.smearCount -= 2;
            }
          } else {
            // Clean linear midpoint subdivision on wide melee swing steps only (avoid cutting chords during spin draws)
            if (isMeleeSlash && stepDist > 0.11) {
              const prevRx = this.smearRoots[prevOff];
              const prevRy = this.smearRoots[prevOff + 1];
              const prevRz = this.smearRoots[prevOff + 2];
              const prevTx = this.smearTips[prevOff];
              const prevTy = this.smearTips[prevOff + 1];
              const prevTz = this.smearTips[prevOff + 2];
              this.smearHead = (this.smearHead + 1) % SMEAR_MAX_SAMPLES;
              const mo = this.smearHead * 3;
              this.smearRoots[mo] = (prevRx + this.smearCurRoot[0]) * 0.5;
              this.smearRoots[mo + 1] = (prevRy + this.smearCurRoot[1]) * 0.5;
              this.smearRoots[mo + 2] = (prevRz + this.smearCurRoot[2]) * 0.5;
              this.smearTips[mo] = (prevTx + this.smearCurTip[0]) * 0.5;
              this.smearTips[mo + 1] = (prevTy + this.smearCurTip[1]) * 0.5;
              this.smearTips[mo + 2] = (prevTz + this.smearCurTip[2]) * 0.5;
              if (this.smearCount < SMEAR_MAX_SAMPLES) {
                this.smearCount++;
              }
            }
            this.smearHead = (this.smearHead + 1) % SMEAR_MAX_SAMPLES;
            const o = this.smearHead * 3;
            this.smearRoots[o] = this.smearCurRoot[0];
            this.smearRoots[o + 1] = this.smearCurRoot[1];
            this.smearRoots[o + 2] = this.smearCurRoot[2];
            this.smearTips[o] = this.smearCurTip[0];
            this.smearTips[o + 1] = this.smearCurTip[1];
            this.smearTips[o + 2] = this.smearCurTip[2];
            if (this.smearCount < SMEAR_MAX_SAMPLES) {
              this.smearCount++;
            }
          }
        }

        if (this.smearCount >= 2) {
          // Melee slashes keep full 14-sample comic ribbon; draw/inspect spins cap to 4 samples (~30-35° outer-tip glint)
          // so the solid 3D rotating blade stays razor-sharp instead of turning into a full-circle shadow disc.
          const cnt = isMeleeSlash ? this.smearCount : Math.min(this.smearCount, 4);
          const denom = Math.max(1, cnt - 1);
          const sv = this.smearStripVerts;
          let arcLen = 0;
          let prevTx = 0;
          let prevTy = 0;
          let prevTz = 0;
          let sPtr = 0;

          for (let i = 0; i < cnt; i++) {
            const idx = (this.smearHead - i + SMEAR_MAX_SAMPLES) % SMEAR_MAX_SAMPLES;
            const o = idx * 3;
            const age = i / denom;
            let rx = this.smearRoots[o];
            let ry = this.smearRoots[o + 1];
            let rz = this.smearRoots[o + 2];
            const txp = this.smearTips[o];
            const typ = this.smearTips[o + 1];
            const tzp = this.smearTips[o + 2];
            if (!isMeleeSlash) {
              rx += (txp - rx) * 0.72;
              ry += (typ - ry) * 0.72;
              rz += (tzp - rz) * 0.72;
            }
            if (i > 0) {
              arcLen += Math.hypot(txp - prevTx, typ - prevTy, tzp - prevTz);
            }
            prevTx = txp;
            prevTy = typ;
            prevTz = tzp;

            // Root vertex (vUv.x = 0)
            sv[sPtr++] = rx;
            sv[sPtr++] = ry;
            sv[sPtr++] = rz;
            sv[sPtr++] = 0.0;
            sv[sPtr++] = age;
            // Tip vertex (vUv.x = 1)
            sv[sPtr++] = txp;
            sv[sPtr++] = typ;
            sv[sPtr++] = tzp;
            sv[sPtr++] = 1.0;
            sv[sPtr++] = age;
          }

          const smearIntensity =
            smoothstep(0.045, 0.22, arcLen) * (isMeleeSlash ? 1.0 : 0.28);
          if (smearIntensity > 0.04) {
            gl.enable(gl.DEPTH_TEST);
            gl.depthMask(false);
            gl.disable(gl.CULL_FACE);
            gl.enable(gl.BLEND);
            gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

            // V12.3 Single-pass hard-cut 2-band comic smear ribbon + baked 3-4px #090B12 ink outer border
            gl.useProgram(this.smearProg);
            gl.uniformMatrix4fv(this.smearU.uViewProj, false, vmProj);
            gl.uniform3f(this.smearU.uColor, knifeRim[0], knifeRim[1], knifeRim[2]);
            gl.uniform1f(this.smearU.uIntensity, smearIntensity);
            gl.bindVertexArray(this.smearVao);
            gl.bindBuffer(gl.ARRAY_BUFFER, this.smearBuf);
            gl.bufferSubData(gl.ARRAY_BUFFER, 0, sv.subarray(0, cnt * 10));
            gl.drawArrays(gl.TRIANGLE_STRIP, 0, cnt * 2);

            gl.bindVertexArray(null);
            gl.disable(gl.BLEND);
            gl.depthMask(true);
          }
        }
      }
    } else if (this.weaponGpu && state.activeWeapon && state.phase !== 'title' && !hideScopedTube && !hideHeldForEmote) {
      this.resetSmearBuffer();
      const activeGun = state.activeWeapon;
      gl.clear(gl.DEPTH_BUFFER_BIT);
      vmDepthCleared = true;
      const vm = state.viewModel;
      const ads = vm.adsAlpha;
      const tac = clamp01(vm.tacticalStanceAlpha ?? 0);
      const aimSum = ads + tac;
      const aimNorm = aimSum > 1 ? 1 / aimSum : 1;
      const wAds = ads * aimNorm;
      const wTac = tac * aimNorm;
      const wHip = Math.max(0, 1 - wAds - wTac);
      const aimBlend = clamp01(aimSum);
      const isSidearm = activeGun.archetype === 'sidearm';
      const isAwm = Boolean(activeGun.isAwm);
      const jetCurve = jetBoostAlpha > 0.001 ? Math.sin(jetBoostAlpha * Math.PI * 0.5) : 0;
      const jetStallCurve = jetStallAlpha > 0.001 ? Math.sin(jetStallAlpha * Math.PI) : 0;
      const jetHip = jetCurve * (1 - aimBlend);
      const stallHip = jetStallCurve * (1 - aimBlend);
      const brakeSnap = jetStallCurve * 0.45 * (1 - aimBlend);
      const prone = clamp01(vm.proneAlpha ?? 0);
      const proneHip = prone * (1 - aimBlend);
      const adsVmFov = isSidearm ? 43 : isAwm ? 38 : 42;
      const tacVmFov = isSidearm ? 51 : isAwm ? 48 : 49;
      const vmFov =
        (wHip * 56 + wAds * adsVmFov + wTac * tacVmFov + jetCurve * lerp(6.2, 1.6, aimBlend)) * (Math.PI / 180);
      const vmProj = mat4PerspectiveInto(this.mVmProj, vmFov, aspect, 0.03, 12);
      const vmScale = isSidearm ? WEAPON_VM_SCALE_SIDEARM : WEAPON_VM_SCALE_RIFLE;

      // Align every weapon's physical optic/iron sightline dead-center on screen (0, 0) during ADS
      const adsTargetX = this.weaponAdsOffset ? this.weaponAdsOffset[0] : 0.0;
      const opticAdsY = this.weaponAdsOffset
        ? this.weaponAdsOffset[1]
        : -(isSidearm ? 0.305 * WEAPON_VM_SCALE_SIDEARM : 0.415 * WEAPON_VM_SCALE_RIFLE);
      const adsTargetZ = this.weaponAdsOffset ? this.weaponAdsOffset[2] : isSidearm ? -0.29 : -0.265;

      // V12.3 Canted Tactical Stance target coordinates (pulled inward, slightly raised, ~35° left-cant)
      const tacTargetX = isSidearm ? 0.088 : isAwm ? 0.118 : 0.105;
      const tacTargetY = isSidearm ? -0.132 : isAwm ? -0.146 : -0.138;
      const tacTargetZ = isSidearm ? -0.405 : isAwm ? -0.43 : -0.42;

      const swayScale = wHip * 1.0 + wAds * 0.055 + wTac * 0.24;
      const bobDamp = lerp(1.0, 0.55, vm.crouchAlpha);
      const breathX = Math.sin(state.elapsed * 1.9) * 0.004 * swayScale;
      const breathY = Math.cos(state.elapsed * 3.8) * 0.003 * swayScale;
      const bobX = Math.cos(vm.walkPhase) * 0.014 * vm.walkSpeedNorm * swayScale * bobDamp;
      const bobY = Math.abs(Math.sin(vm.walkPhase)) * 0.015 * vm.walkSpeedNorm * swayScale * bobDamp;

      const reloadCurve = vm.reloadProgress > 0 ? Math.sin(vm.reloadProgress * Math.PI) : 0;
      const swapY = -vm.swapDip * (isSidearm ? 0.26 : 0.34) - jiahaoEmoteTuck * 0.38;
      const slideY = -vm.slideTilt * 0.055 * (1 - wAds * 0.8);
      const scopeDrop = 0;

      // V11.5.3 True C1-Continuous 6-DOF Spring-Damper for Liquid-Silky Hyper 3-1 Gun-Twitch & 1-Way Gun Pullout
      // Never teleports pose on rapid keypresses — continuous position & velocity at 60/120/144/240 Hz!
      let drawTx = 0;
      let drawTy = 0;
      let drawTz = 0;
      let drawYaw = 0;
      let drawPitch = 0;
      let drawRoll = 0;
      let drawFlash = 0;

      let vmFrameDt = 0;
      const wasColdPoseFrame = this.lastGunPoseElapsed < 0;

      if (state.phase !== 'playing') {
        this.gunPoseCur.fill(0);
        this.gunPoseVel.fill(0);
        this.leftPushupPose = 0;
        this.lastGunPoseMode = 'idle';
        this.lastGunPoseElapsed = state.elapsed;
      } else {
        const rawDt = this.lastGunPoseElapsed >= 0 ? state.elapsed - this.lastGunPoseElapsed : 0.016;
        this.lastGunPoseElapsed = state.elapsed;
        const simDt = rawDt > 0 ? Math.min(0.05, rawDt) : 0;
        vmFrameDt = simDt;

        const poseMode: 'idle' | 'tuck' | 'twitch' | 'draw' =
          vm.quickSwitchTuck > 0
            ? 'tuck'
            : vm.weaponTwitchProgress > 0
              ? 'twitch'
              : vm.weaponDrawProgress > 0
                ? 'draw'
                : 'idle';

        const freshTuck =
          poseMode === 'tuck' &&
          (this.lastGunPoseMode !== 'tuck' || vm.quickSwitchTuck < this.lastGunTuckProgress - 0.05);
        const freshTwitch =
          poseMode === 'twitch' &&
          (this.lastGunPoseMode !== 'twitch' || vm.weaponTwitchProgress < this.lastGunTwitchProgress - 0.05);
        const freshDraw =
          poseMode === 'draw' &&
          (this.lastGunPoseMode !== 'draw' ||
            this.lastGunPoseWeaponId !== activeGun.id ||
            vm.weaponDrawProgress < this.lastGunDrawProgress - 0.05);

        if (freshTuck) {
          this.gunSpringStyle = 'twitch';
          // Inject liquid downward-inward tuck whip velocity WITHOUT teleporting current pose!
          this.gunPoseVel[0] -= 1.1;
          this.gunPoseVel[1] -= isSidearm ? 2.6 : 3.1;
          this.gunPoseVel[2] += 1.0;
          this.gunPoseVel[3] += 6.2;
          this.gunPoseVel[4] -= isSidearm ? 10.5 : 12.0;
          this.gunPoseVel[5] += isSidearm ? 15.5 : 14.5;
        } else if (freshTwitch) {
          this.gunSpringStyle = 'twitch';
          // Inject explosive CS/Valorant upward bolt-slam whip velocity WITHOUT teleporting pose!
          this.gunPoseVel[0] += 1.4;
          this.gunPoseVel[1] += isSidearm ? 3.6 : 4.0;
          this.gunPoseVel[2] -= 1.5;
          this.gunPoseVel[3] -= 7.0;
          this.gunPoseVel[4] += isSidearm ? 14.0 : 15.5;
          this.gunPoseVel[5] -= isSidearm ? 21.0 : 19.5;
        } else if (freshDraw) {
          this.gunSpringStyle = 'draw';
          // Seed smooth lower-right holster pose for normal 1-way gun pullout (1<->2, 1<->4, knife->gun)
          this.gunPoseCur[0] = isSidearm ? 0.048 : 0.064;
          this.gunPoseCur[1] = isSidearm ? -0.17 : -0.21;
          this.gunPoseCur[2] = 0.028;
          this.gunPoseCur[3] = isSidearm ? -0.16 : -0.2;
          this.gunPoseCur[4] = isSidearm ? -0.34 : -0.3;
          this.gunPoseCur[5] = isSidearm ? 0.34 : 0.26;
          this.gunPoseVel[0] = -0.18;
          this.gunPoseVel[1] = 0.95;
          this.gunPoseVel[2] = -0.18;
          this.gunPoseVel[3] = 0.55;
          this.gunPoseVel[4] = 1.45;
          this.gunPoseVel[5] = -1.65;
        }

        const targetTx = poseMode === 'tuck' ? -0.048 : 0;
        const targetTy = poseMode === 'tuck' ? (isSidearm ? -0.105 : -0.13) : 0;
        const targetTz = poseMode === 'tuck' ? 0.036 : 0;
        const targetYaw = poseMode === 'tuck' ? 0.25 : 0;
        const targetPitch = poseMode === 'tuck' ? (isSidearm ? -0.38 : -0.44) : 0;
        const targetRoll = poseMode === 'tuck' ? (isSidearm ? 0.52 : 0.48) : 0;
        const targets = [targetTx, targetTy, targetTz, targetYaw, targetPitch, targetRoll];
        const limits = [0.14, 0.26, 0.08, 0.85, 0.88, 0.95];

        const stiffness = poseMode === 'tuck' ? 2400 : this.gunSpringStyle === 'twitch' ? 2600 : 820;
        const damping = poseMode === 'tuck' ? 68 : this.gunSpringStyle === 'twitch' ? 50 : 45;

        if (simDt > 0) {
          const steps = Math.max(1, Math.ceil(simDt / 0.004));
          const h = simDt / steps;
          for (let s = 0; s < steps; s++) {
            for (let i = 0; i < 6; i++) {
              const acc = -stiffness * (this.gunPoseCur[i] - targets[i]) - damping * this.gunPoseVel[i];
              this.gunPoseVel[i] += acc * h;
              this.gunPoseCur[i] += this.gunPoseVel[i] * h;
              if (this.gunPoseCur[i] > limits[i]) {
                this.gunPoseCur[i] = limits[i];
                if (this.gunPoseVel[i] > 0) this.gunPoseVel[i] = 0;
              } else if (this.gunPoseCur[i] < -limits[i]) {
                this.gunPoseCur[i] = -limits[i];
                if (this.gunPoseVel[i] < 0) this.gunPoseVel[i] = 0;
              }
            }
          }
        }

        if (poseMode === 'idle') {
          let settled = true;
          for (let i = 0; i < 6; i++) {
            if (Math.abs(this.gunPoseCur[i]) > 1e-4 || Math.abs(this.gunPoseVel[i]) > 1e-3) {
              settled = false;
              break;
            }
          }
          if (settled) {
            this.gunPoseCur.fill(0);
            this.gunPoseVel.fill(0);
          }
        }

        const poseWeight =
          (1 - ads * 0.85) * (vm.reloadProgress > 0 ? 0.22 : 1) * (vm.inspectProgress > 0 ? 0.18 : 1);
        drawTx = this.gunPoseCur[0] * poseWeight;
        drawTy = this.gunPoseCur[1] * poseWeight;
        drawTz = this.gunPoseCur[2] * poseWeight;
        drawYaw = this.gunPoseCur[3] * poseWeight;
        drawPitch = this.gunPoseCur[4] * poseWeight;
        drawRoll = this.gunPoseCur[5] * poseWeight;
        drawFlash =
          this.gunSpringStyle === 'twitch' && poseWeight > 0.4
            ? Math.min(0.16, Math.abs(this.gunPoseVel[5]) * 0.008)
            : 0;

        this.lastGunPoseMode = poseMode;
        this.lastGunPoseWeaponId = activeGun.id;
        this.lastGunTuckProgress = vm.quickSwitchTuck;
        this.lastGunTwitchProgress = vm.weaponTwitchProgress;
        this.lastGunDrawProgress = vm.weaponDrawProgress;
      }

      // V11.5 Upgraded Weapon Inspect: Western Revolver Spin for Sidearms + Graceful Dual-Side Rifle Showcase
      let inspTx = 0;
      let inspTy = 0;
      let inspTz = 0;
      let inspYaw = 0;
      let inspPitch = 0;
      let inspRoll = 0;
      let inspFlash = 0;
      let sidearmSpinPitch = 0;
      let sidearmSpinBell = 0;
      if (vm.inspectProgress > 0 && vm.inspectKind === 'weapon') {
        const p = clamp01(vm.inspectProgress);
        const chain = vm.inspectChainCount ?? 0;
        const env = inspectEnvelope(p, chain > 0 ? 0.10 : 0.15, 0.84);

        if (vm.inspectIsSidearm || isSidearm) {
          // Dedicated Western Revolver Trigger-Guard Spin (360deg base, 720deg turbo when chained!) + Side-Profile Admire
          const isChained = chain >= 1;
          const spinEnd = isChained ? 0.54 : 0.44;
          const spinRevs = isChained ? 2 : 1;
          const spinFrac = clamp01(p / spinEnd);
          const spinEased = easeOutBack(spinFrac, 0.65);
          const spinActiveBell = Math.sin(spinFrac * Math.PI);
          const profileT = smoothstep(spinEnd - 0.06, 0.88, p);
          const profileBell = Math.sin(profileT * Math.PI);

          inspTx = (-0.115 - 0.02 * profileBell) * env;
          inspTy = (0.072 + 0.028 * spinActiveBell + 0.012 * Math.sin(profileT * Math.PI * 2)) * env;
          inspTz = (0.036 - 0.014 * spinActiveBell) * env;
          // Trigger-guard backward barrel spin (+2*PI * spinRevs lands exact 0 mod 2*PI!)
          sidearmSpinPitch = spinEased * Math.PI * 2 * spinRevs;
          sidearmSpinBell = spinActiveBell * env;
          inspPitch = sidearmSpinPitch + 0.16 * profileBell * env;
          // Crisp side-profile tilt admiring fluted cylinder, left elemental core & neon under-barrel laser rail
          inspYaw = (0.82 * Math.sin(profileT * Math.PI) - 0.32 * smoothstep(0.66, 0.92, p) * profileBell) * env;
          inspRoll =
            (chain >= 2 ? 0.34 * spinActiveBell : 0.16 * spinActiveBell) * env +
            (-0.46 + 0.84 * profileT) * profileBell * env;
          inspFlash = (0.12 * spinActiveBell + 0.14 * profileBell) * env;
        } else {
          // Upgraded Primary Rifle Inspect: spacious dual-side showcase with natural wrist glide & glint catch
          const leftPhase = smoothstep(0.06, 0.52, p);
          const rightPhase = smoothstep(0.46, 0.88, p);
          const leftBell = Math.sin(leftPhase * Math.PI);
          const rightBell = Math.sin(rightPhase * Math.PI);
          const chainKick = chain > 0 ? Math.sin(smoothstep(0.0, 0.32, p) * Math.PI) * 0.24 : 0;

          inspTx = (-0.13 + (rightBell - leftBell) * 0.026) * env;
          inspTy = (0.062 + Math.sin(p * Math.PI * 2) * 0.012) * env;
          inspTz = 0.032 * env;
          inspYaw = (0.72 * leftBell - 0.44 * rightBell) * env;
          inspPitch = (0.18 * leftBell - 0.1 * rightBell + chainKick * 0.45) * env;
          inspRoll = (0.5 * leftBell - 0.38 * rightBell + chainKick) * env;
          inspFlash = (0.08 * leftBell + 0.1 * rightBell) * env;
        }
      }
      const elemDipY = -vm.elementSwitchDip * 0.055;
      const elemDipRoll = vm.elementSwitchDip * 0.5;

      // V12.2 Iconic 3-Beat AWM Bolt-Action Rifle Cycle (0 allocations, ADS-damped, right glove detaches cleanly!)
      const bp = clamp01(vm.boltPullProgress ?? 0);
      let boltTx = 0;
      let boltTy = 0;
      let boltTz = 0;
      let boltYaw = 0;
      let boltPitch = 0;
      let boltRoll = 0;
      let boltHandOffX = 0;
      let boltHandOffY = 0;
      let boltHandOffZ = 0;
      let boltHandRotY = 0;
      let boltHandRotX = 0;
      let boltHandRotZ = 0;
      if (bp > 0.001) {
        const boltAdsDamp = lerp(1.0, 0.36, clamp01(ads + tac * 0.55));
        // Beat 1 (0.00..0.22): roll rifle left (~+0.24 rad) & lift muzzle (+0.09 rad) exposing right-side bolt handle
        const boltHoldEnv = smoothstep(0.0, 0.22, bp) * (1.0 - smoothstep(0.76, 1.0, bp));
        // Beat 2 (0.22..0.62): snappy rearward bolt-throw pull impulse & torque
        const pullPeak = smoothstep(0.22, 0.46, bp) * (1.0 - smoothstep(0.54, 0.72, bp));
        // Beat 3 (0.62..1.00): crisp forward bolt-lock slam & damped mechanical settle
        const slamSettle =
          bp > 0.62 ? Math.sin(smoothstep(0.62, 0.94, bp) * Math.PI) * (1.0 - smoothstep(0.82, 1.0, bp)) : 0;

        boltTx = (-0.018 * boltHoldEnv - 0.014 * pullPeak + 0.008 * slamSettle) * boltAdsDamp;
        boltTy = (0.014 * boltHoldEnv + 0.012 * pullPeak - 0.016 * slamSettle) * boltAdsDamp;
        boltTz = (0.012 * boltHoldEnv + 0.044 * pullPeak - 0.022 * slamSettle) * lerp(1.0, 0.46, ads);
        boltYaw = (0.045 * boltHoldEnv - 0.062 * pullPeak + 0.032 * slamSettle) * boltAdsDamp;
        boltPitch = (0.09 * boltHoldEnv + 0.045 * pullPeak - 0.044 * slamSettle) * boltAdsDamp;
        boltRoll = (0.24 * boltHoldEnv + 0.075 * pullPeak - 0.068 * slamSettle) * boltAdsDamp;

        // Right comic glove detaches cleanly from pistol grip upward-back along bolt throw arc & snaps back on lock
        const handDetach = smoothstep(0.06, 0.24, bp) * (1.0 - smoothstep(0.76, 0.96, bp));
        const handPullBack = smoothstep(0.22, 0.48, bp) * (1.0 - smoothstep(0.54, 0.74, bp));
        const handLockSnap = bp > 0.68 ? Math.sin(smoothstep(0.68, 0.96, bp) * Math.PI) : 0;
        const handUpDamp = lerp(1.0, 0.6, ads);

        boltHandOffX = 0.06 * handDetach - 0.34 * handPullBack + 0.035 * handLockSnap;
        boltHandOffY = (0.39 * handDetach + 0.05 * handPullBack - 0.05 * handLockSnap) * handUpDamp;
        boltHandOffZ = 0.25 * handDetach + 0.05 * handPullBack;
        boltHandRotY = -0.32 * handDetach - 0.14 * handPullBack;
        boltHandRotX = 0.28 * handDetach + 0.18 * handPullBack;
        boltHandRotZ = 0.36 * handDetach - 0.18 * handPullBack - 0.12 * handLockSnap;
      }

      const sprintCant = vm.sprintAlpha * (1 - aimBlend);
      // V12.2.2 Dragon-Step Sway + V12.3 Canted Tactical Stance
      const hipX = isSidearm ? 0.228 : isAwm ? 0.268 : 0.26;
      const hipY = isSidearm ? -0.178 : isAwm ? -0.205 : -0.2;
      const hipZ = isSidearm ? -0.445 : isAwm ? -0.485 : -0.47;
      const tx =
        hipX * wHip +
        adsTargetX * wAds +
        tacTargetX * wTac +
        breathX +
        bobX +
        vm.swayX * swayScale +
        drawTx * (1 - aimBlend * 0.65) +
        inspTx +
        boltTx -
        sprintCant * 0.032 -
        proneHip * 0.012 -
        jetHip * 0.042 +
        c4WeaponTuck * 0.048 * (1 - wAds * 0.85);
      const ty =
        hipY * wHip +
        opticAdsY * wAds +
        tacTargetY * wTac +
        breathY -
        bobY +
        vm.swayY * swayScale -
        reloadCurve * 0.16 +
        swapY +
        drawTy * (1 - aimBlend * 0.65) +
        slideY +
        scopeDrop +
        inspTy +
        boltTy +
        elemDipY -
        sprintCant * 0.024 -
        vm.crouchAlpha * 0.014 * (1 - aimBlend) -
        proneHip * 0.016 -
        prone * wTac * 0.002 -
        jetHip * 0.095 -
        jetCurve * wTac * 0.004 +
        stallHip * 0.014 -
        brakeSnap * 0.018 -
        c4WeaponTuck * 0.068 * (1 - wAds * 0.85);
      const minAdsTz = lerp(-0.34, -0.22, wAds);
      const tz = Math.min(
        minAdsTz,
        hipZ * wHip +
          adsTargetZ * wAds +
          tacTargetZ * wTac +
          vm.recoilPos * (wHip * 0.1 + wAds * 0.036 + wTac * 0.062) +
          drawTz +
          inspTz +
          boltTz +
          proneHip * 0.014 +
          jetCurve * lerp(0.085, 0.012, aimBlend) -
          brakeSnap * 0.026
      );

      const hipYawCant =
        wHip * -0.045 +
        wTac * -0.026 +
        drawYaw * (1 - aimBlend * 0.65) +
        inspYaw +
        boltYaw +
        sprintCant * 0.16 +
        proneHip * 0.028 +
        jetHip * 0.16;
      const pitchKick =
        vm.recoilPitch * (wHip * (isSidearm ? 0.22 : 0.18) + wAds * 0.042 + wTac * 0.082) +
        wTac * 0.024 -
        reloadCurve * 0.38 -
        vm.swapDip * 0.45 +
        drawPitch * (1 - aimBlend * 0.65) +
        inspPitch +
        boltPitch -
        sprintCant * 0.06 -
        proneHip * 0.022 -
        jetHip * 0.25 -
        jetCurve * aimBlend * 0.012 +
        stallHip * 0.018 -
        brakeSnap * 0.065;
      const rollTilt =
        wTac * (isSidearm ? 0.46 : isAwm ? 0.6 : 0.58) +
        vm.recoilRoll * 0.1 -
        reloadCurve * 0.58 +
        vm.slideTilt * 0.24 * (1 - wTac * 0.45) +
        drawRoll * (1 - aimBlend * 0.65) +
        inspRoll +
        boltRoll +
        elemDipRoll +
        sprintCant * 0.14 -
        vm.crouchAlpha * 0.05 * (1 - aimBlend) -
        prone * lerp(0.045, 0.0, aimBlend) +
        jetHip * 0.24 -
        c4WeaponTuck * 0.16 * (1 - wAds * 0.85);

      // Map weapon +X barrel -> -Z downrange, +Z ejection -> +X right, -Z elemental core -> -X toward player!
      mat4SetTRSUniformInto(this.mVmModel, tx, ty, tz, hipYawCant, pitchKick, rollTilt, vmScale);
      mat4MulInto(this.mVmModel, this.mVmModel, this.rotYHalfPiMat);
      const vmModel = this.mVmModel;

      const elemCol = ELEMENT_TABLE[activeGun.element].rgb;
      const rarCol = RARITY_TABLE[activeGun.rarity].rgb;
      let vmRim: Vec3 = isAwm ? AWM_RIM : activeGun.element === 'kinetic' ? rarCol : elemCol;
      if (jetCurve > 0.02 || jetStallCurve > 0.02) {
        const jetGlow = Math.max(jetCurve * 0.7, jetStallCurve * 0.35);
        this.vmRimScratch[0] = lerp(vmRim[0], 0.13, jetGlow);
        this.vmRimScratch[1] = lerp(vmRim[1], 0.92, jetGlow);
        this.vmRimScratch[2] = lerp(vmRim[2], 0.56, jetGlow);
        vmRim = this.vmRimScratch;
      } else if (state.ampCrosshairActive) {
        vmRim = [1.0, 0.82, 0.16];
      } else if (state.orderCharge > 0.2) {
        const oc = Math.min(1, state.orderCharge);
        this.vmRimScratch[0] = lerp(vmRim[0], 0.0, oc * 0.6);
        this.vmRimScratch[1] = lerp(vmRim[1], 0.92, oc * 0.6);
        this.vmRimScratch[2] = lerp(vmRim[2], 1.0, oc * 0.6);
        vmRim = this.vmRimScratch;
      } else if (state.ripperHeat > 0.25) {
        const rh = Math.min(1, state.ripperHeat);
        this.vmRimScratch[0] = lerp(vmRim[0], 1.0, rh * 0.7);
        this.vmRimScratch[1] = lerp(vmRim[1], 0.42, rh * 0.7);
        this.vmRimScratch[2] = lerp(vmRim[2], 0.08, rh * 0.7);
        vmRim = this.vmRimScratch;
      } else if (tac > 0.05) {
        this.vmRimScratch[0] = lerp(vmRim[0], 0.13, tac * 0.38);
        this.vmRimScratch[1] = lerp(vmRim[1], 0.96, tac * 0.38);
        this.vmRimScratch[2] = lerp(vmRim[2], 0.56, tac * 0.38);
        vmRim = this.vmRimScratch;
      }

      const strobeGunPulse =
        state.jiahaoStrobeActive && state.jiahaoStrobePulse > 0.02 ? state.jiahaoStrobePulse : 0;
      if (strobeGunPulse > 0) {
        if (state.flashlightEyeCare) {
          this.vmRimScratch[0] = lerp(vmRim[0], 1.0, strobeGunPulse * 0.18);
          this.vmRimScratch[1] = lerp(vmRim[1], 0.93, strobeGunPulse * 0.18);
          this.vmRimScratch[2] = lerp(vmRim[2], 0.80, strobeGunPulse * 0.18);
        } else {
          this.vmRimScratch[0] = lerp(vmRim[0], 0.86, strobeGunPulse * 0.55);
          this.vmRimScratch[1] = lerp(vmRim[1], 0.97, strobeGunPulse * 0.55);
          this.vmRimScratch[2] = lerp(vmRim[2], 1.0, strobeGunPulse * 0.55);
        }
        vmRim = this.vmRimScratch;
      }

      const gunOutlineW =
        state.linework === 'comic' ? lerp(0.0048, 0.0011, ads) : lerp(0.0024, 0.0007, ads);
      this.drawCelObject({
        gpu: this.weaponGpu,
        model: vmModel,
        viewProj: vmProj,
        cameraPos: ZERO_VEC3,
        inkRgb,
        outline: true,
        outlineWidth: gunOutlineW,
        outlineDistFactor: 1.0,
        outlineMinClamp: 0.72,
        outlineMaxClamp: 1.2,
        depthBias: 0.0007,
        flashAmt: Math.min(
          0.8,
          vm.muzzleFlash * 0.28 +
            vm.elementSwitchDip * 0.45 +
            drawFlash +
            inspFlash +
            strobeGunPulse * 0.14 +
            (state.ripperHeat > 0.75 ? (state.ripperHeat - 0.75) * 0.65 : 0) +
            (state.orderCharge > 0.85 ? 0.14 : 0)
        ),
        rimRgb: vmRim,
        lineStrength,
        creaseAlpha,
        lightMode,
        elapsed: state.elapsed,
        fogScale: 0.0,
        isViewmodel: true,
      });

      // V12.1 P1-2 First-Person Comic Mechanical Tactical Gloves for Guns (moves naturally with 6-DOF spring/recoil/reload!)
      // During sidearm revolver 360deg/720deg spin inspect, keep wrist grounded so forearm doesn't helicopter!
      let handBaseModel = vmModel;
      if (sidearmSpinBell > 0.005) {
        const handPitch = pitchKick - sidearmSpinPitch + Math.sin(sidearmSpinPitch) * 0.16;
        mat4SetTRSUniformInto(this.mTmp, tx, ty, tz, hipYawCant, handPitch, rollTilt, vmScale);
        mat4MulInto(this.mTmp, this.mTmp, this.rotYHalfPiMat);
        handBaseModel = this.mTmp;
      }

      // Right hand anchored directly onto pistol grip & trigger (detaches along bolt throw arc during AWM bolt cycle!)
      mat4SetTRSUniformInto(
        this.mHandLocal,
        (isSidearm ? -0.28 : -0.34) + boltHandOffX,
        (isSidearm ? -0.29 : -0.33) + boltHandOffY,
        boltHandOffZ,
        boltHandRotY,
        boltHandRotX,
        boltHandRotZ,
        isSidearm ? 0.96 : 1.0
      );
      mat4MulInto(this.mWork, handBaseModel, this.mHandLocal);
      this.drawCelObject({
        gpu: this.gunRightHandGpu,
        model: this.mWork,
        viewProj: vmProj,
        cameraPos: ZERO_VEC3,
        inkRgb,
        outline: true,
        outlineWidth: gunOutlineW,
        outlineDistFactor: 1.0,
        outlineMinClamp: 0.72,
        outlineMaxClamp: 1.2,
        depthBias: 0.0007,
        flashAmt: vm.muzzleFlash * 0.14,
        rimRgb: vmRim,
        lineStrength,
        creaseAlpha,
        lightMode,
        elapsed: state.elapsed,
        fogScale: 0.0,
        isViewmodel: true,
      });

      // V12.2.4 Smooth zero-GC curved lower-left floor-plant animation for Jiahao's Dragon-Step:
      // Left hand detaches smoothly down-left off the forend, rotates wrist palm-down at t=0.36, and braces forward-low
      // from the lower-left shoulder (zero vertical-stick pop, zero ADS sight obstruction).
      const pushupTarget = !isSidearm && reloadCurve < 0.05 && state.phase === 'playing' ? clamp01(proneHip) : 0;
      const pushupBlend = wasColdPoseFrame ? 1 : vmFrameDt > 0 ? 1 - Math.exp(-15 * vmFrameDt) : 0;
      this.leftPushupPose = lerp(this.leftPushupPose, pushupTarget, pushupBlend);
      if (this.leftPushupPose < 0.002 && pushupTarget === 0) {
        this.leftPushupPose = 0;
      }
      const pushupReach = clamp01(this.leftPushupPose);
      const pushupArc = Math.sin(pushupReach * Math.PI);
      const useOpenPushupHand = pushupReach > 0.36;
      if (isSidearm) {
        mat4SetTRSUniformInto(
          this.mHandLocal,
          -0.26 - reloadCurve * 0.14,
          -0.44 - ads * 0.04 - reloadCurve * 0.36 - sidearmSpinBell * 0.28,
          -0.09,
          0.14,
          0,
          -0.12,
          0.88
        );
      } else {
        const forendX = isAwm
          ? 0.94
          : activeGun.barrel === 'scatter'
            ? 0.99
            : activeGun.barrel === 'twin'
              ? 0.91
              : 0.95;
        const forendY = isAwm
          ? -0.095
          : activeGun.barrel === 'scatter'
            ? -0.135
            : activeGun.barrel === 'twin'
              ? -0.078
              : -0.07;
        mat4SetTRSUniformInto(
          this.mHandLocal,
          lerp(forendX, 0.68, pushupReach) - pushupArc * 0.18 - reloadCurve * 0.62,
          lerp(forendY, -0.26, pushupReach) - pushupArc * 0.16 - reloadCurve * 0.34,
          lerp(-0.02, -2.25, pushupReach) - pushupArc * 0.18 - reloadCurve * 0.06,
          pushupReach * -0.36 - pushupArc * 0.1,
          pushupReach * -0.16 - pushupArc * 0.12,
          reloadCurve * 0.24 - pushupReach * 0.22 - pushupArc * 0.14,
          1.0
        );
      }
      mat4MulInto(this.mWork, handBaseModel, this.mHandLocal);
      if (!c4ActionActive) {
        this.drawCelObject({
          gpu: useOpenPushupHand ? this.gunLeftOpenHandGpu : this.gunLeftHandGpu,
          model: this.mWork,
          viewProj: vmProj,
          cameraPos: ZERO_VEC3,
          inkRgb,
          outline: true,
          outlineWidth: gunOutlineW,
          outlineDistFactor: 1.0,
          outlineMinClamp: 0.72,
          outlineMaxClamp: 1.2,
          depthBias: 0.0007,
          flashAmt: vm.muzzleFlash * 0.12,
          rimRgb: vmRim,
          lineStrength,
          creaseAlpha,
          lightMode,
          elapsed: state.elapsed,
          fogScale: 0.0,
          isViewmodel: true,
        });
      }

      // Ultra-thin long 3D Emerald Tactical Laser filament (PEQ aperture -> downrange aim point, off during ADS)
      const laserAdsFade = clamp01(1 - ads * 3.8);
      if (
        state.laserActive &&
        state.phase === 'playing' &&
        laserAdsFade > 0.01 &&
        vm.swapDip < 0.12 &&
        vm.reloadProgress <= 0.01 &&
        jiahaoEmoteTuck < 0.05
      ) {
        const emitVm = transformPoint(vmModel, this.laserEmitterLocalPos);
        const x0 = emitVm[0];
        const y0 = emitVm[1];
        const z0 = emitVm[2];
        // Extend cleanly downrange along aim sightline with razor-thin width so it never blocks vision
        const targetZ = -Math.max(1.2, Math.min(9.5, (state.laserHitDist || 24) * 0.24));
        const x1 = 0;
        const y1 = vm.recoilPitch * 0.018 * (1 - tac * 0.45);
        const z1 = targetZ;

        const dx = x1 - x0;
        const dy = y1 - y0;
        const dz = z1 - z0;
        const mx = (x0 + x1) * 0.5;
        const my = (y0 + y1) * 0.5;
        const mz = (z0 + z1) * 0.5;
        // Camera sits at (0,0,0) in ViewModel space -> view vector is (-mx, -my, -mz)
        let sx = dy * -mz - dz * -my;
        let sy = dz * -mx - dx * -mz;
        let sz = dx * -my - dy * -mx;
        const sLen = Math.hypot(sx, sy, sz);
        if (sLen > 1e-4) {
          sx /= sLen;
          sy /= sLen;
          sz /= sLen;
        } else {
          sx = 0;
          sy = 1;
          sz = 0;
        }

        const focus = tac;
        const enemyBoost = state.laserHitEnemy ? 1.14 : 1.0;

        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
        gl.depthMask(false);
        gl.disable(gl.CULL_FACE);

        gl.useProgram(this.creaseProg);
        gl.uniformMatrix4fv(this.creaseU.uModel, false, identity);
        gl.uniformMatrix4fv(this.creaseU.uViewProj, false, vmProj);
        gl.uniform1f(this.creaseU.uDepthBias, 0.0);
        gl.uniform3f(this.creaseU.uFogColor, this.frameFogColor[0], this.frameFogColor[1], this.frameFogColor[2]);
        gl.uniform3f(this.creaseU.uFogParams, this.frameFogParams[0], this.frameFogParams[1], this.frameFogParams[2]);
        gl.uniform1f(this.creaseU.uFogScale, 0.0);
        gl.bindVertexArray(this.lineVao);
        gl.bindBuffer(gl.ARRAY_BUFFER, this.lineBuf);

        const ls = this.lineScratch;
        const drawVmBeamQuad = (
          w0: number,
          w1: number,
          r: number,
          g: number,
          b: number,
          alpha: number
        ) => {
          ls[0] = x0 - sx * w0; ls[1] = y0 - sy * w0; ls[2] = z0 - sz * w0;
          ls[3] = x0 + sx * w0; ls[4] = y0 + sy * w0; ls[5] = z0 + sz * w0;
          ls[6] = x1 + sx * w1; ls[7] = y1 + sy * w1; ls[8] = z1 + sz * w1;
          ls[9] = x0 - sx * w0; ls[10] = y0 - sy * w0; ls[11] = z0 - sz * w0;
          ls[12] = x1 + sx * w1; ls[13] = y1 + sy * w1; ls[14] = z1 + sz * w1;
          ls[15] = x1 - sx * w1; ls[16] = y1 - sy * w1; ls[17] = z1 - sz * w1;
          gl.uniform3f(this.creaseU.uInkColor, r, g, b);
          gl.uniform1f(this.creaseU.uAlpha, alpha);
          this.drawStreamLineVerts(gl.TRIANGLES, ls, 6);
        };

        // Layer 1: Subtle slim emerald outer sheen (~3.5x slimmer than original, visible without blocking view)
        drawVmBeamQuad(
          lerp(0.0017, 0.0022, focus),
          lerp(0.0038, 0.0052, focus),
          0.13,
          1.0,
          0.54,
          Math.min(0.32, lerp(0.13, 0.25, focus) * laserAdsFade * enemyBoost)
        );
        // Layer 2: Crisp ~1px razor-thin emerald-white laser thread (never drops sub-pixel)
        drawVmBeamQuad(
          lerp(0.00072, 0.00095, focus),
          lerp(0.0019, 0.0026, focus),
          0.78,
          1.0,
          0.9,
          Math.min(0.76, lerp(0.42, 0.72, focus) * laserAdsFade * enemyBoost)
        );

        // Subtle compact emitter diode glint right at PEQ aperture
        const glareR = lerp(0.0038, 0.0056, focus);
        ls[0] = x0 - glareR; ls[1] = y0; ls[2] = z0;
        ls[3] = x0; ls[4] = y0 + glareR; ls[5] = z0;
        ls[6] = x0 + glareR; ls[7] = y0; ls[8] = z0;
        ls[9] = x0 - glareR; ls[10] = y0; ls[11] = z0;
        ls[12] = x0 + glareR; ls[13] = y0; ls[14] = z0;
        ls[15] = x0; ls[16] = y0 - glareR; ls[17] = z0;
        gl.uniform3f(this.creaseU.uInkColor, 0.45, 1.0, 0.74);
        gl.uniform1f(this.creaseU.uAlpha, Math.min(0.75, lerp(0.32, 0.58, focus) * laserAdsFade));
        this.drawStreamLineVerts(gl.TRIANGLES, ls, 6);

        gl.bindVertexArray(null);
        gl.depthMask(true);
        gl.disable(gl.BLEND);
        gl.enable(gl.CULL_FACE);
      }

      // V13.5 Jiahao AWM Right-Rail Tactical Strobe Lamp Bezel Glare (real 14Hz world spotlight illuminates surfaces; no triangle beam cone)
      if (
        state.jiahaoStrobeActive &&
        !state.flashlightEyeCare &&
        state.jiahaoStrobePulse > 0.02 &&
        (this.strobeEmitterLocalPos || this.flashlightEmitterLocalPos) &&
        state.phase === 'playing' &&
        vm.swapDip < 0.12 &&
        vm.reloadProgress <= 0.01 &&
        jiahaoEmoteTuck < 0.05
      ) {
        const emitVm = transformPoint(vmModel, this.strobeEmitterLocalPos ?? this.flashlightEmitterLocalPos);
        const x0 = emitVm[0];
        const y0 = emitVm[1];
        const z0 = emitVm[2];
        const strobeAdsFade = lerp(1.0, 0.34, ads);
        const pulse = state.jiahaoStrobePulse * strobeAdsFade;

        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
        gl.depthMask(false);
        gl.disable(gl.CULL_FACE);

        gl.useProgram(this.creaseProg);
        gl.uniformMatrix4fv(this.creaseU.uModel, false, identity);
        gl.uniformMatrix4fv(this.creaseU.uViewProj, false, vmProj);
        gl.uniform1f(this.creaseU.uDepthBias, 0.0);
        gl.uniform3f(this.creaseU.uFogColor, this.frameFogColor[0], this.frameFogColor[1], this.frameFogColor[2]);
        gl.uniform3f(this.creaseU.uFogParams, this.frameFogParams[0], this.frameFogParams[1], this.frameFogParams[2]);
        gl.uniform1f(this.creaseU.uFogScale, 0.0);
        gl.bindVertexArray(this.lineVao);
        gl.bindBuffer(gl.ARRAY_BUFFER, this.lineBuf);

        const ls = this.lineScratch;

        // Lamp bezel 4-point cross-star tactical glare burst right at flashlight reflector cup
        const flareW = 0.052 * (0.55 + 0.65 * pulse);
        const flareT = 0.0085 * (0.6 + 0.5 * pulse);
        const drawStarRay = (rx: number, ry: number, tx: number, ty: number, r: number, g: number, b: number, a: number) => {
          ls[0] = x0 - rx; ls[1] = y0 - ry; ls[2] = z0;
          ls[3] = x0 - tx; ls[4] = y0 - ty; ls[5] = z0;
          ls[6] = x0 + rx; ls[7] = y0 + ry; ls[8] = z0;
          ls[9] = x0 - rx; ls[10] = y0 - ry; ls[11] = z0;
          ls[12] = x0 + rx; ls[13] = y0 + ry; ls[14] = z0;
          ls[15] = x0 + tx; ls[16] = y0 + ty; ls[17] = z0;
          gl.uniform3f(this.creaseU.uInkColor, r, g, b);
          gl.uniform1f(this.creaseU.uAlpha, a);
          this.drawStreamLineVerts(gl.TRIANGLES, ls, 6);
        };
        drawStarRay(flareW, 0, 0, flareT, 0.84, 0.98, 1.0, Math.min(0.86, 0.72 * pulse));
        drawStarRay(0, flareW * 0.82, flareT, 0, 0.84, 0.98, 1.0, Math.min(0.78, 0.64 * pulse));
        drawStarRay(flareW * 0.52, flareW * 0.52, -flareT * 0.6, flareT * 0.6, 0.55, 0.95, 1.0, Math.min(0.58, 0.46 * pulse));
        drawStarRay(flareW * 0.52, -flareW * 0.52, flareT * 0.6, flareT * 0.6, 0.55, 0.95, 1.0, Math.min(0.58, 0.46 * pulse));

        gl.bindVertexArray(null);
        gl.depthMask(true);
        gl.disable(gl.BLEND);
        gl.enable(gl.CULL_FACE);
      }

      // Multi-Petal 3D Star Muzzle Flash at ViewModel barrel tip (compact in ADS, punchy in hip-fire!)
      if (vm.muzzleFlash > 0.02) {
        const muzzleVmPos = transformPoint(vmModel, this.muzzleLocalPos);
        const flashA = Math.min(1, vm.muzzleFlash);
        const starScale = lerp(0.118, 0.048, ads) * (0.36 + flashA * 0.78);
        const mx = muzzleVmPos[0];
        const my = muzzleVmPos[1] - 0.008;
        const mz = muzzleVmPos[2] - 0.024;
        const spin = state.elapsed * 54 + Math.floor(state.elapsed * 24) * 1.37;

        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
        gl.depthMask(false);
        gl.disable(gl.CULL_FACE);

        gl.useProgram(this.creaseProg);
        gl.uniformMatrix4fv(this.creaseU.uModel, false, identity);
        gl.uniformMatrix4fv(this.creaseU.uViewProj, false, vmProj);
        gl.uniform1f(this.creaseU.uDepthBias, 0.0);
        gl.uniform3f(this.creaseU.uFogColor, this.frameFogColor[0], this.frameFogColor[1], this.frameFogColor[2]);
        gl.uniform3f(this.creaseU.uFogParams, this.frameFogParams[0], this.frameFogParams[1], this.frameFogParams[2]);
        gl.uniform1f(this.creaseU.uFogScale, 0.0);
        gl.bindVertexArray(this.lineVao);
        gl.bindBuffer(gl.ARRAY_BUFFER, this.lineBuf);

        // Layer 1: 6-petal element-tinted outer comic star blades (36 verts <= MAX_LINE_VERTS)
        const ls = this.lineScratch;
        const outerPetals = 6;
        let ptr = 0;
        for (let i = 0; i < outerPetals; i++) {
          const a = spin + (i / outerPetals) * Math.PI * 2;
          const tipR = starScale * (i % 2 === 0 ? 1.08 : 0.74);
          const sideR = starScale * 0.21;
          const lx = mx + Math.cos(a - 0.34) * sideR;
          const ly = my + Math.sin(a - 0.34) * sideR;
          const rx = mx + Math.cos(a + 0.34) * sideR;
          const ry = my + Math.sin(a + 0.34) * sideR;
          const tx = mx + Math.cos(a) * tipR;
          const ty = my + Math.sin(a) * tipR;
          const midZ = mz - starScale * 0.08;
          const tipZ = mz - starScale * 0.24;

          ls[ptr++] = mx; ls[ptr++] = my; ls[ptr++] = mz;
          ls[ptr++] = lx; ls[ptr++] = ly; ls[ptr++] = midZ;
          ls[ptr++] = tx; ls[ptr++] = ty; ls[ptr++] = tipZ;

          ls[ptr++] = mx; ls[ptr++] = my; ls[ptr++] = mz;
          ls[ptr++] = tx; ls[ptr++] = ty; ls[ptr++] = tipZ;
          ls[ptr++] = rx; ls[ptr++] = ry; ls[ptr++] = midZ;
        }
        const outerR = state.activeWeapon.element === 'kinetic' ? 1.0 : elemCol[0];
        const outerG = state.activeWeapon.element === 'kinetic' ? 0.78 : elemCol[1];
        const outerB = state.activeWeapon.element === 'kinetic' ? 0.24 : elemCol[2];
        gl.uniform3f(this.creaseU.uInkColor, outerR, outerG, outerB);
        gl.uniform1f(this.creaseU.uAlpha, flashA * 0.8);
        this.drawStreamLineVerts(gl.TRIANGLES, ls, outerPetals * 6);

        // Layer 2: 4-petal blazing white-gold inner core cross star (24 verts)
        const innerPetals = 4;
        ptr = 0;
        const innerSpin = -spin * 0.65 + Math.PI * 0.25;
        for (let i = 0; i < innerPetals; i++) {
          const a = innerSpin + (i / innerPetals) * Math.PI * 2;
          const tipR = starScale * 0.68;
          const sideR = starScale * 0.14;
          const lx = mx + Math.cos(a - 0.36) * sideR;
          const ly = my + Math.sin(a - 0.36) * sideR;
          const rx = mx + Math.cos(a + 0.36) * sideR;
          const ry = my + Math.sin(a + 0.36) * sideR;
          const tx = mx + Math.cos(a) * tipR;
          const ty = my + Math.sin(a) * tipR;
          const midZ = mz - starScale * 0.06;
          const tipZ = mz - starScale * 0.18;

          ls[ptr++] = mx; ls[ptr++] = my; ls[ptr++] = mz;
          ls[ptr++] = lx; ls[ptr++] = ly; ls[ptr++] = midZ;
          ls[ptr++] = tx; ls[ptr++] = ty; ls[ptr++] = tipZ;

          ls[ptr++] = mx; ls[ptr++] = my; ls[ptr++] = mz;
          ls[ptr++] = tx; ls[ptr++] = ty; ls[ptr++] = tipZ;
          ls[ptr++] = rx; ls[ptr++] = ry; ls[ptr++] = midZ;
        }
        gl.uniform3f(this.creaseU.uInkColor, 1.0, 0.97, 0.84);
        gl.uniform1f(this.creaseU.uAlpha, Math.min(1, flashA * 1.12));
        this.drawStreamLineVerts(gl.TRIANGLES, ls, innerPetals * 6);
        gl.bindVertexArray(null);

        // Layer 3: Compact 3D volumetric muzzle flash core spark (strict uniform scale)
        if (flashA > 0.25) {
          const coreScale = lerp(0.068, 0.032, ads) * (0.45 + flashA * 0.55);
          const flashM = mat4SetTRSUniformInto(this.mWork, mx, my, mz - 0.015, 0, 0, spin, coreScale);
          this.drawCelObject({
            gpu: this.muzzleStarGpu,
            model: flashM,
            viewProj: vmProj,
            cameraPos: [0, 0, 0],
            inkRgb,
            outline: false,
            outlineWidth: 0,
            outlineDistFactor: 1,
            outlineMinClamp: 1,
            outlineMaxClamp: 1,
            depthBias: 0,
            flashAmt: 0.9,
            rimRgb: elemCol,
            lineStrength: 0,
            creaseAlpha: 0,
            lightMode,
            elapsed: state.elapsed,
            fogScale: 0.0,
            isViewmodel: true,
          });
        }
        gl.depthMask(true);
        gl.disable(gl.BLEND);
      }
    }

    // V13.5 Hunter Jiahao Left-Hand Quick C4 Sidearm Toss & Mini Clacker Remote Detonator Overlay
    if (c4ActionActive && !(c4ActionKind === 'detonate' && hideScopedTube)) {
      if (!vmDepthCleared) {
        gl.clear(gl.DEPTH_BUFFER_BIT);
        vmDepthCleared = true;
      }
      const vm = state.viewModel;
      const p = c4ActionP;
      const c4Fov = (56 * Math.PI) / 180;
      const c4Proj = mat4PerspectiveInto(this.mVmProj, c4Fov, aspect, 0.03, 12);
      const c4OutlineW = state.linework === 'comic' ? 0.0042 : 0.0021;
      const swayX = vm.swayX * 0.34 + Math.cos(vm.walkPhase) * 0.007 * vm.walkSpeedNorm;
      const swayY = vm.swayY * 0.34 + Math.abs(Math.sin(vm.walkPhase)) * 0.008 * vm.walkSpeedNorm;

      if (c4ActionKind === 'throw') {
        // Phase 1 (0..0.2125 = 0..85ms): Scoop C4 up from bottom-left -> Phase 2 (0.2125..0.54): Athletic sidearm frisbee whip release -> Phase 3 (0.54..1.0): Crisp retract
        const relP = 0.2125;
        let tx: number;
        let ty: number;
        let tz: number;
        let rotY: number;
        let rotX: number;
        let rotZ: number;
        if (p < relP) {
          const t = easeOutQuart(clamp01(p / relP));
          tx = lerp(-0.36, -0.165, t) + swayX;
          ty = lerp(-0.37, -0.105, t) + swayY;
          tz = lerp(-0.35, -0.49, t);
          rotY = lerp(-0.62, -0.34, t);
          rotX = lerp(0.24, 0.12, t);
          rotZ = lerp(-0.34, -0.18, t);
        } else if (p < 0.54) {
          const t = easeOutQuart(clamp01((p - relP) / (0.54 - relP)));
          const whip = Math.sin(t * Math.PI);
          tx = lerp(-0.165, 0.055, t) + swayX;
          ty = lerp(-0.105, -0.055, t) + whip * 0.028 + swayY;
          tz = lerp(-0.49, -0.64, t) - whip * 0.035;
          rotY = lerp(-0.34, 0.62, t);
          rotX = lerp(0.12, -0.26, t);
          rotZ = lerp(-0.18, 0.38, t);
        } else {
          const t = smoothstep(0.54, 1.0, p);
          const t2 = t * t;
          tx = lerp(0.055, -0.38, t2) + swayX;
          ty = lerp(-0.055, -0.44, t2) + swayY;
          tz = lerp(-0.64, -0.34, t2);
          rotY = lerp(0.62, -0.24, t2);
          rotX = lerp(-0.26, 0.16, t2);
          rotZ = lerp(0.38, -0.2, t2);
        }

        mat4SetTRSUniformInto(this.mTmp, tx, ty, tz, rotY, rotX, rotZ, 0.34);
        this.drawCelObject({
          gpu: this.jiahaoC4ThrowHandGpu,
          model: this.mTmp,
          viewProj: c4Proj,
          cameraPos: ZERO_VEC3,
          inkRgb,
          outline: true,
          outlineWidth: c4OutlineW,
          outlineDistFactor: 1.0,
          outlineMinClamp: 0.72,
          outlineMaxClamp: 1.2,
          depthBias: 0.0007,
          flashAmt: 0.0,
          rimRgb: THUMBS_EMOTE_RIM,
          lineStrength,
          creaseAlpha,
          lightMode,
          elapsed: state.elapsed,
          fogScale: 0.0,
          isViewmodel: true,
        });

        // Render armed C4 brick cradled in Jiahao's left palm right up until the 85ms release frame!
        if (!vm.c4ActionReleased && p < relP + 0.04) {
          const blink = 0.5 + 0.5 * Math.sin(state.elapsed * 28);
          mat4SetTRSUniformInto(this.mHandLocal, 0.025, 0.092, -0.105, 0.42, 0.12, -0.06, 0.68);
          mat4MulInto(this.mWork, this.mTmp, this.mHandLocal);
          this.c4RimScratch[0] = 1.0;
          this.c4RimScratch[1] = lerp(0.34, 0.1, blink);
          this.c4RimScratch[2] = 0.1;
          this.drawCelObject({
            gpu: this.c4Gpu,
            model: this.mWork,
            viewProj: c4Proj,
            cameraPos: ZERO_VEC3,
            inkRgb,
            outline: true,
            outlineWidth: c4OutlineW * 0.92,
            outlineDistFactor: 1.0,
            outlineMinClamp: 0.72,
            outlineMaxClamp: 1.2,
            depthBias: 0.0007,
            flashAmt: 0.24 + 0.38 * blink,
            rimRgb: this.c4RimScratch,
            lineStrength,
            creaseAlpha,
            lightMode,
            elapsed: state.elapsed,
            fogScale: 0.0,
            isViewmodel: true,
          });
        }
      } else if (c4ActionKind === 'detonate') {
        // Snappy 0.28s left-hand mini M57 clacker raise + crisp thumb press around p=0.16..0.46 + retract
        const enterT = easeOutBack(clamp01(p / 0.18), 0.75);
        const exitT = smoothstep(0.56, 1.0, p);
        const exitE = exitT * exitT;
        const pressPulse =
          p >= 0.16 && p <= 0.46 ? Math.sin(((p - 0.16) / 0.3) * Math.PI) : 0;

        const tx = lerp(-0.34, -0.165, enterT) - exitE * 0.22 + swayX;
        const ty = lerp(-0.38, -0.115, enterT) - pressPulse * 0.028 - exitE * 0.34 + swayY;
        const tz = lerp(-0.36, -0.5, enterT) - pressPulse * 0.018 + exitE * 0.14;
        const rotY = lerp(-0.32, -0.18, enterT) - exitE * 0.14;
        const rotX = lerp(0.22, -0.04, enterT) - pressPulse * 0.18 + exitE * 0.2;
        const rotZ = lerp(-0.22, -0.06, enterT) + pressPulse * 0.08 - exitE * 0.16;

        mat4SetTRSUniformInto(this.mWork, tx, ty, tz, rotY, rotX, rotZ, 0.34);
        this.c4RimScratch[0] = 1.0;
        this.c4RimScratch[1] = 0.36;
        this.c4RimScratch[2] = 0.14;
        this.drawCelObject({
          gpu: this.jiahaoC4DetonatorHandGpu,
          model: this.mWork,
          viewProj: c4Proj,
          cameraPos: ZERO_VEC3,
          inkRgb,
          outline: true,
          outlineWidth: c4OutlineW,
          outlineDistFactor: 1.0,
          outlineMinClamp: 0.72,
          outlineMaxClamp: 1.2,
          depthBias: 0.0007,
          flashAmt: pressPulse * 0.38,
          rimRgb: this.c4RimScratch,
          lineStrength,
          creaseAlpha,
          lightMode,
          elapsed: state.elapsed,
          fogScale: 0.0,
          isViewmodel: true,
        });
      }
    }

    // V13.1 Hunter Jiahao (威龙) Direct 1st-Person Downward Thumbs-Down Overlay ([2] — starts straight DOWN, zero upward flip!)
    if (jiahaoEmoteActive && jiahaoEmoteKind === 'thumbs-down') {
      if (!vmDepthCleared) {
        gl.clear(gl.DEPTH_BUFFER_BIT);
      }
      const vm = state.viewModel;
      const p = jiahaoEmoteP;
      const emoteFov = (55 * Math.PI) / 180;
      const emoteProj = mat4PerspectiveInto(this.mVmProj, emoteFov, aspect, 0.03, 12);
      const emoteOutlineW = state.linework === 'comic' ? 0.0044 : 0.0022;
      const swayX = vm.swayX * 0.36 + Math.cos(vm.walkPhase) * 0.008 * vm.walkSpeedNorm;
      const swayY = vm.swayY * 0.36 + Math.abs(Math.sin(vm.walkPhase)) * 0.009 * vm.walkSpeedNorm;

      // Beat 1 (0..0.18): punch straight out already pointing DOWN -> Beat 2 (0.18..0.78): hold + two cheeky downward jabs -> Beat 3 (0.78..1.0): retract
      const enterT = clamp01(p / 0.18);
      const enterEase = easeOutBack(enterT, 1.05);
      const exit = smoothstep(0.78, 1.0, p);
      const exitEase = exit * exit;

      const jab1 =
        p >= 0.34 && p <= 0.48 ? Math.sin(((p - 0.34) / 0.14) * Math.PI) : 0;
      const jab2 =
        p >= 0.54 && p <= 0.68 ? Math.sin(((p - 0.54) / 0.14) * Math.PI) : 0;
      const jabPulse = Math.max(jab1, jab2);

      const tx = lerp(0.32, 0.115, enterEase) + exitEase * 0.22 + swayX;
      const ty = lerp(-0.34, -0.01, enterEase) - jabPulse * 0.048 - exitEase * 0.42 + swayY;
      const tz = lerp(-0.4, -0.56, enterEase) - jabPulse * 0.025 + exitEase * 0.12;

      const rotY = lerp(0.24, 0.34, enterT) + exitEase * 0.14;
      const rotX = lerp(0.08, -0.1, enterT) - jabPulse * 0.15 - exitEase * 0.18;
      // Thumb points straight DOWN from frame 1 (tiny -0.08 -> 0 lock settle, NEVER starts upward!)
      const rotZ = lerp(-0.08, 0.0, enterT) + exitEase * 0.16;
      const snapFlash = p >= 0.15 && p <= 0.27 ? Math.sin(((p - 0.15) / 0.12) * Math.PI) * 0.18 : 0;

      mat4SetTRSUniformInto(this.mWork, tx, ty, tz, rotY, rotX, rotZ, 0.35);
      this.drawCelObject({
        gpu: this.jiahaoThumbsDownHandGpu,
        model: this.mWork,
        viewProj: emoteProj,
        cameraPos: ZERO_VEC3,
        inkRgb,
        outline: true,
        outlineWidth: emoteOutlineW,
        outlineDistFactor: 1.0,
        outlineMinClamp: 0.72,
        outlineMaxClamp: 1.2,
        depthBias: 0.0007,
        flashAmt: snapFlash,
        rimRgb: THUMBS_EMOTE_RIM,
        lineStrength,
        creaseAlpha,
        lightMode,
        elapsed: state.elapsed,
        fogScale: 0.0,
        isViewmodel: true,
      });
    }

    return this.lastViewProj;
  }

  public destroy(): void {
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
    if (this.onWindowResize) {
      window.removeEventListener('resize', this.onWindowResize);
      this.onWindowResize = null;
    }
    const gl = this.gl;
    this.disposeMesh(this.arenaArchGpu);
    this.disposeMesh(this.arenaPropsGpu);
    this.disposeMesh(this.weaponGpu);
    Object.values(this.enemyGpus).forEach((m) => this.disposeMesh(m));
    this.disposeMesh(this.trooperShieldGpu);
    this.disposeMesh(this.bossShieldGpu);
    this.disposeMesh(this.archonShieldGpu);
    this.disposeMesh(this.reaperShieldGpu);
    this.disposeMesh(this.reaperPhantomGpu);
    this.disposeMesh(this.crateGpu);
    this.disposeMesh(this.jumpPadGpu);
    this.disposeMesh(this.crystalGpu);
    this.disposeMesh(this.swordWaveGpu);
    this.disposeMesh(this.barrierFrameGpu);
    Object.values(this.energyOrbGpus).forEach((m) => this.disposeMesh(m));
    this.disposeMesh(this.missileGpu);
    Object.values(this.grenadeGpus).forEach((m) => this.disposeMesh(m));
    this.disposeMesh(this.c4Gpu);
    this.disposeMesh(this.singularityCoreGpu);
    this.disposeMesh(this.grappleAnchorGpu);
    this.disposeMesh(this.vaultPortalGpu);
    this.disposeMesh(this.slotMachineGpu);
    this.disposeMesh(this.upgradeStationGpu);
    this.disposeMesh(this.coinGpu);
    this.disposeMesh(this.pylonGpu);
    this.disposeMesh(this.shrineMountainGpu);
    this.disposeMesh(this.shrineBloodGpu);
    Object.values(this.objectiveNodeGpus).forEach((m) => this.disposeMesh(m));
    this.disposeMesh(this.desertSpireGpu);
    this.disposeMesh(this.mineGpu);
    this.disposeMesh(this.projRedGpu);
    this.disposeMesh(this.projCyanGpu);
    this.disposeMesh(this.projGoldGpu);
    this.disposeMesh(this.muzzleStarGpu);
    Object.values(this.lootPickupGpus).forEach((m) => this.disposeMesh(m));
    Object.values(this.knifeGpus).forEach((m) => this.disposeMesh(m));
    Object.values(this.thrownWeaponGpus).forEach((m) => this.disposeMesh(m));
    this.disposeMesh(this.gunRightHandGpu);
    this.disposeMesh(this.gunLeftHandGpu);
    this.disposeMesh(this.gunLeftOpenHandGpu);
    this.disposeMesh(this.knifeHandClosedGpu);
    this.disposeMesh(this.knifeHandOpenGpu);
    this.disposeMesh(this.jiahaoThumbsDownHandGpu);
    this.disposeMesh(this.jiahaoC4ThrowHandGpu);
    this.disposeMesh(this.jiahaoC4DetonatorHandGpu);
    this.disposeMesh(this.icedTeaBottleGpu);
    this.disposeMesh(this.jiahaoTorsoGpu);
    this.disposeMesh(this.jiahaoHeadGpu);
    this.disposeMesh(this.jiahaoLegUpperGpu);
    this.disposeMesh(this.jiahaoLegLowerGpu);
    this.disposeMesh(this.jiahaoUpperArmGpu);
    this.disposeMesh(this.jiahaoForearmGloveGpu);
    Object.values(this.tesseractPartGpus).forEach((m) => this.disposeMesh(m));
    this.disposeMesh(this.xpGemGreenGpu);
    this.disposeMesh(this.xpGemGoldGpu);
    this.disposeMesh(this.orbitalBladeGpu);
    this.disposeMesh(this.autoDroneGpu);

    gl.deleteVertexArray(this.skyVao);
    gl.deleteVertexArray(this.beamVao);
    gl.deleteBuffer(this.beamBuf);
    gl.deleteVertexArray(this.shieldQuadVao);
    gl.deleteBuffer(this.shieldQuadBuf);
    gl.deleteVertexArray(this.particleVao);
    gl.deleteBuffer(this.particleBuf);
    gl.deleteVertexArray(this.lineVao);
    gl.deleteBuffer(this.lineBuf);
    gl.deleteVertexArray(this.shadowVao);
    gl.deleteBuffer(this.shadowBuf);
    gl.deleteVertexArray(this.smearVao);
    gl.deleteBuffer(this.smearBuf);

    gl.deleteProgram(this.skyProg);
    gl.deleteProgram(this.outlineProg);
    gl.deleteProgram(this.celProg);
    gl.deleteProgram(this.creaseProg);
    this.freeWorldFbo();
    if (this.upscaleProg) gl.deleteProgram(this.upscaleProg);
    if (this.upscaleVao) gl.deleteVertexArray(this.upscaleVao);
    gl.deleteProgram(this.beamProg);
    gl.deleteProgram(this.shieldWallProg);
    gl.deleteProgram(this.particleProg);
    gl.deleteProgram(this.shadowProg);
    gl.deleteProgram(this.smearProg);
    gl.deleteProgram(this.lavaProg);
  }
}
