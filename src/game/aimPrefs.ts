import type {
  AdsSensitivityMode,
  AimPrefs,
  AimPresetId,
  AimZoomBucket,
  AimZoomMults,
  AspectRatioMode,
} from './types';

export const AIM_PREFS_STORAGE_KEY = 'kairos_fps_aim_prefs_v1';
export const ASPECT_RATIO_STORAGE_KEY = 'kairos_fps_aspect_mode_v1';

export const REFERENCE_VFOV_DEG = 76;
export const DEFAULT_HIP_HFOV_16X9 = 108.5;
export const DELTA_FORCE_DEFAULT_YAW_DEG = 0.022;
export const CS2_YAW_DEG = 0.022;
export const VALORANT_YAW_DEG = 0.07;
export const STRETCH_4X3_HORIZ_COMP = 0.75; // 4:3 / 16:9 = 0.75 (CS m_yaw 0.0165 / 0.022)

const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;
const ASPECT_16X9 = 16 / 9;

export interface AimPresetMeta {
  id: AimPresetId;
  label: string;
  shortLabel: string;
  desc: string;
  minSens: number;
  maxSens: number;
  step: number;
}

export const AIM_PRESET_LIST: readonly AimPresetMeta[] = [
  {
    id: 'deltaForce',
    label: '三角洲行动',
    shortLabel: '三角洲',
    desc: '按三角洲端游灵敏度刻度与 MDV 屏幕距离系数换算，支持自定义 Yaw 标定',
    minSens: 0.1,
    maxSens: 20,
    step: 0.01,
  },
  {
    id: 'cs2',
    label: 'CS2 / Apex',
    shortLabel: 'CS2',
    desc: '经典 Source 引擎 0.022°/count 刻度，1:1 对应 CS2 与 Apex',
    minSens: 0.1,
    maxSens: 20,
    step: 0.01,
  },
  {
    id: 'valorant',
    label: '无畏契约',
    shortLabel: '瓦罗兰特',
    desc: '0.070°/count 刻度，直接填瓦罗兰特游戏内灵敏度',
    minSens: 0.05,
    maxSens: 6,
    step: 0.005,
  },
  {
    id: 'native',
    label: '原版自由',
    shortLabel: '原版',
    desc: '沿用 Kairos 原版弧度刻度（数值 ×0.001 rad/count）',
    minSens: 0.5,
    maxSens: 8,
    step: 0.1,
  },
];

export const ZOOM_BUCKET_META: readonly {
  key: AimZoomBucket;
  label: string;
  hint: string;
  sampleZoom: number;
}[] = [
  { key: 'z1x', label: '1x', hint: '机瞄 / 红点 / 全息', sampleZoom: 1.35 },
  { key: 'z2x', label: '2x', hint: '中距步枪 / 精射镜', sampleZoom: 2.0 },
  { key: 'z3x', label: '3x', hint: 'AWM 3x / 热成像', sampleZoom: 3.0 },
  { key: 'z4x', label: '4x~6x', hint: '中远程高倍镜', sampleZoom: 5.0 },
  { key: 'z7x', label: '7x+', hint: 'AWM 7x 狙击镜', sampleZoom: 7.0 },
];

export const ASPECT_RATIO_OPTIONS: readonly {
  id: AspectRatioMode;
  label: string;
  shortLabel: string;
  desc: string;
}[] = [
  {
    id: 'native',
    label: '原生满屏',
    shortLabel: '原生',
    desc: '跟随窗口自然比例（16:9 / 21:9），标准视野无拉伸',
  },
  {
    id: '4:3-stretched',
    label: '4:3 拉伸',
    shortLabel: '4:3拉伸',
    desc: '4:3 透视拉满全屏，人物横向加宽 1.33×，血条与准星保持锐利精准对齐',
  },
  {
    id: '4:3-bars',
    label: '4:3 黑边',
    shortLabel: '4:3黑边',
    desc: '居中 4:3 视口 + 两侧黑边，像素 1:1 无拉伸，专注屏幕中心区域',
  },
];

export const DEFAULT_ZOOM_MULTS: AimZoomMults = {
  z1x: 1.0,
  z2x: 1.0,
  z3x: 1.0,
  z4x: 1.0,
  z7x: 1.0,
};

export const DEFAULT_AIM_PREFS: AimPrefs = {
  preset: 'deltaForce',
  sensitivity: 2.0,
  customYawDeg: DELTA_FORCE_DEFAULT_YAW_DEG,
  mouseDpi: 800,
  horizMult: 1.0,
  vertMult: 1.0,
  adsGlobalMult: 1.0,
  adsMode: 'mdv',
  mdvCoeff: 1.33,
  zoomMults: { ...DEFAULT_ZOOM_MULTS },
  hipFovH16x9: DEFAULT_HIP_HFOV_16X9,
  stretchHorizComp: false,
};

function clampNum(v: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(v)) return fallback;
  return Math.max(min, Math.min(max, v));
}

function roundTo(v: number, digits: number): number {
  const f = 10 ** digits;
  return Math.round(v * f) / f;
}

export function cloneAimPrefs(prefs: AimPrefs): AimPrefs {
  return {
    ...prefs,
    zoomMults: { ...prefs.zoomMults },
  };
}

export function getPresetMeta(preset: AimPresetId): AimPresetMeta {
  return AIM_PRESET_LIST.find((p) => p.id === preset) ?? AIM_PRESET_LIST[0];
}

export function getPresetYawDeg(preset: AimPresetId, customYawDeg = DELTA_FORCE_DEFAULT_YAW_DEG): number {
  switch (preset) {
    case 'deltaForce':
      return clampNum(customYawDeg, 0.005, 0.1, DELTA_FORCE_DEFAULT_YAW_DEG);
    case 'cs2':
      return CS2_YAW_DEG;
    case 'valorant':
      return VALORANT_YAW_DEG;
    case 'native':
      // Native sensitivity value S corresponds to (S * 0.001) rad/count => S * (0.001 * 180 / PI) deg/count
      return 0.001 * RAD_TO_DEG;
  }
}

export function sanitizeAimPrefs(input?: Partial<AimPrefs> | null): AimPrefs {
  const raw = input ?? {};
  const preset: AimPresetId =
    raw.preset === 'deltaForce' ||
    raw.preset === 'cs2' ||
    raw.preset === 'valorant' ||
    raw.preset === 'native'
      ? raw.preset
      : DEFAULT_AIM_PREFS.preset;
  const meta = getPresetMeta(preset);

  const adsMode: AdsSensitivityMode =
    raw.adsMode === 'mdv' || raw.adsMode === 'mdv-per-zoom' || raw.adsMode === 'per-zoom'
      ? raw.adsMode
      : DEFAULT_AIM_PREFS.adsMode;

  const zm = raw.zoomMults ?? DEFAULT_ZOOM_MULTS;
  const zoomMults: AimZoomMults = {
    z1x: roundTo(clampNum(Number(zm.z1x), 0.2, 2.0, 1.0), 2),
    z2x: roundTo(clampNum(Number(zm.z2x), 0.2, 2.0, 1.0), 2),
    z3x: roundTo(clampNum(Number(zm.z3x), 0.2, 2.0, 1.0), 2),
    z4x: roundTo(clampNum(Number(zm.z4x), 0.2, 2.0, 1.0), 2),
    z7x: roundTo(clampNum(Number(zm.z7x), 0.2, 2.0, 1.0), 2),
  };

  return {
    preset,
    sensitivity: roundTo(
      clampNum(Number(raw.sensitivity), meta.minSens, meta.maxSens, DEFAULT_AIM_PREFS.sensitivity),
      preset === 'valorant' ? 3 : 2
    ),
    customYawDeg: roundTo(
      clampNum(Number(raw.customYawDeg), 0.005, 0.1, DELTA_FORCE_DEFAULT_YAW_DEG),
      4
    ),
    mouseDpi: Math.round(clampNum(Number(raw.mouseDpi), 100, 16000, DEFAULT_AIM_PREFS.mouseDpi)),
    horizMult: roundTo(clampNum(Number(raw.horizMult), 0.3, 2.5, 1.0), 2),
    vertMult: roundTo(clampNum(Number(raw.vertMult), 0.3, 2.5, 1.0), 2),
    adsGlobalMult: roundTo(clampNum(Number(raw.adsGlobalMult), 0.2, 2.0, 1.0), 2),
    adsMode,
    mdvCoeff: roundTo(clampNum(Number(raw.mdvCoeff), 0.0, 2.0, 1.33), 2),
    zoomMults,
    hipFovH16x9: roundTo(clampNum(Number(raw.hipFovH16x9), 80, 135, DEFAULT_HIP_HFOV_16X9), 1),
    stretchHorizComp: Boolean(raw.stretchHorizComp),
  };
}

/**
 * Convert in-game sensitivity when switching presets so the player's physical cm/360° stays identical.
 */
export function convertPresetSensitivity(
  currentSens: number,
  fromPreset: AimPresetId,
  toPreset: AimPresetId,
  customYawDeg = DELTA_FORCE_DEFAULT_YAW_DEG
): number {
  if (fromPreset === toPreset) return currentSens;
  const fromYaw = getPresetYawDeg(fromPreset, customYawDeg);
  const toYaw = getPresetYawDeg(toPreset, customYawDeg);
  const converted = (currentSens * fromYaw) / Math.max(1e-6, toYaw);
  const meta = getPresetMeta(toPreset);
  return roundTo(clampNum(converted, meta.minSens, meta.maxSens, converted), toPreset === 'valorant' ? 3 : 2);
}

/**
 * Base radians rotated per raw mouse count (before horiz/vert multipliers & ADS scaling).
 */
export function calcBaseRadPerCount(prefs: AimPrefs): number {
  const yawDeg = getPresetYawDeg(prefs.preset, prefs.customYawDeg);
  return prefs.sensitivity * yawDeg * DEG_TO_RAD;
}

/**
 * Convert legacy rad/count sensitivity (e.g. setSensitivity(0.0022)) back into active preset scale.
 */
export function radPerCountToPresetSens(radPerCount: number, prefs: AimPrefs): number {
  const yawRad = getPresetYawDeg(prefs.preset, prefs.customYawDeg) * DEG_TO_RAD;
  const raw = radPerCount / Math.max(1e-7, yawRad);
  const meta = getPresetMeta(prefs.preset);
  return roundTo(clampNum(raw, meta.minSens, meta.maxSens, prefs.sensitivity), prefs.preset === 'valorant' ? 3 : 2);
}

/**
 * Convert 16:9 horizontal FOV (degrees) to vertical FOV (degrees) under Hor+ projection.
 */
export function hfov16x9ToVfovDeg(hfov16x9Deg: number): number {
  const clamped = clampNum(hfov16x9Deg, 80, 135, DEFAULT_HIP_HFOV_16X9);
  const tanHalfH = Math.tan((clamped * 0.5) * DEG_TO_RAD);
  return 2 * Math.atan(tanHalfH / ASPECT_16X9) * RAD_TO_DEG;
}

/**
 * Convert vertical FOV (degrees) to horizontal FOV (degrees) at a given aspect ratio.
 */
export function vfovToHfovDeg(vfovDeg: number, aspect = ASPECT_16X9): number {
  const tanHalfV = Math.tan((vfovDeg * 0.5) * DEG_TO_RAD);
  return 2 * Math.atan(tanHalfV * Math.max(0.5, aspect)) * RAD_TO_DEG;
}

/**
 * Scale a weapon's baseline ADS vertical FOV (authored at REFERENCE_VFOV_DEG = 76°)
 * so magnification ratio tan(hip/2)/tan(ads/2) stays consistent when the user changes base FOV.
 */
export function scaleWeaponAdsVfovDeg(rawAdsVfovDeg: number, baseHipVfovDeg: number): number {
  if (Math.abs(baseHipVfovDeg - REFERENCE_VFOV_DEG) < 0.05) {
    return rawAdsVfovDeg;
  }
  const tanRef = Math.tan((REFERENCE_VFOV_DEG * 0.5) * DEG_TO_RAD);
  const tanBase = Math.tan((baseHipVfovDeg * 0.5) * DEG_TO_RAD);
  const tanRawAds = Math.tan((rawAdsVfovDeg * 0.5) * DEG_TO_RAD);
  const scaled = 2 * Math.atan((tanRawAds * tanBase) / Math.max(1e-5, tanRef)) * RAD_TO_DEG;
  return clampNum(scaled, 10, Math.max(12, baseHipVfovDeg - 4), rawAdsVfovDeg);
}

/**
 * Standard Monitor Distance Vertical (MDV / Uniform Soldier Aiming) multiplier.
 * Uses vertical FOV angles directly (both in degrees).
 */
export function calcMdvMultiplier(hipVfovDeg: number, adsVfovDeg: number, coeff: number): number {
  const tHip = Math.tan((clampNum(hipVfovDeg, 20, 140, REFERENCE_VFOV_DEG) * 0.5) * DEG_TO_RAD);
  const tAds = Math.tan((clampNum(adsVfovDeg, 6, 140, REFERENCE_VFOV_DEG) * 0.5) * DEG_TO_RAD);
  if (tHip <= 1e-6) return 1.0;
  if (coeff <= 1e-4) {
    return tAds / tHip;
  }
  const denom = Math.atan(coeff * tHip);
  if (denom <= 1e-6) return tAds / tHip;
  return Math.atan(coeff * tAds) / denom;
}

/**
 * True optical magnification Z = tan(hipVFOV/2) / tan(adsVFOV/2).
 */
export function calcOpticalMagnification(hipVfovDeg: number, adsVfovDeg: number): number {
  const tHip = Math.tan((clampNum(hipVfovDeg, 20, 140, REFERENCE_VFOV_DEG) * 0.5) * DEG_TO_RAD);
  const tAds = Math.tan((clampNum(adsVfovDeg, 6, 140, REFERENCE_VFOV_DEG) * 0.5) * DEG_TO_RAD);
  return tHip / Math.max(1e-5, tAds);
}

/**
 * Map optical magnification ratio Z into one of the 5 Delta Force per-zoom buckets.
 */
export function resolveZoomBucket(magnification: number): AimZoomBucket {
  if (magnification < 1.6) return 'z1x';
  if (magnification < 2.6) return 'z2x';
  if (magnification < 4.5) return 'z3x';
  if (magnification < 6.5) return 'z4x';
  return 'z7x';
}

/**
 * Compute full ADS multiplier given current hip VFOV, current ADS VFOV, and user AimPrefs.
 */
export function calcAdsSensitivityMultiplier(
  prefs: AimPrefs,
  hipVfovDeg: number,
  adsVfovDeg: number
): number {
  const mdv = calcMdvMultiplier(hipVfovDeg, adsVfovDeg, prefs.mdvCoeff);
  const mag = calcOpticalMagnification(hipVfovDeg, adsVfovDeg);
  const bucket = resolveZoomBucket(mag);
  const zoomMult = prefs.zoomMults[bucket] ?? 1.0;

  let combined: number;
  if (prefs.adsMode === 'mdv') {
    combined = prefs.adsGlobalMult * mdv;
  } else if (prefs.adsMode === 'mdv-per-zoom') {
    combined = prefs.adsGlobalMult * mdv * zoomMult;
  } else {
    // 'per-zoom': raw per-scope override scaled by optical magnification only via user slider + global ADS
    combined = prefs.adsGlobalMult * zoomMult;
  }
  return clampNum(combined, 0.04, 4.0, 1.0);
}

/**
 * Compute effective horizontal & vertical radians per count for the current camera state.
 */
export function calcEffectiveRadPerCount(
  prefs: AimPrefs,
  aspectMode: AspectRatioMode,
  hipVfovDeg: number,
  currentVfovDeg: number,
  adsAlpha: number
): { yawRadPerCount: number; pitchRadPerCount: number; adsMult: number } {
  const baseRad = calcBaseRadPerCount(prefs);
  const clampedAds = clampNum(adsAlpha, 0, 1, 0);
  const targetAdsMult =
    clampedAds > 0.001 ? calcAdsSensitivityMultiplier(prefs, hipVfovDeg, currentVfovDeg) : 1.0;
  const adsMult = 1 + (targetAdsMult - 1) * clampedAds;
  const stretchComp =
    aspectMode === '4:3-stretched' && prefs.stretchHorizComp ? STRETCH_4X3_HORIZ_COMP : 1.0;

  return {
    yawRadPerCount: baseRad * prefs.horizMult * stretchComp * adsMult,
    pitchRadPerCount: baseRad * prefs.vertMult * adsMult,
    adsMult,
  };
}

/**
 * Calculate physical cm required for a 360° horizontal turn at the given horizontal rad/count.
 */
export function calcCmPer360(yawRadPerCount: number, mouseDpi: number): number {
  const dpi = Math.max(100, mouseDpi);
  const countsPer360 = (2 * Math.PI) / Math.max(1e-7, yawRadPerCount);
  return (countsPer360 / dpi) * 2.54;
}

/**
 * Calculate hipfire cm/360° and sample zoomed cm/360° values for UI display.
 */
export function calcAimTelemetry(
  prefs: AimPrefs,
  aspectMode: AspectRatioMode
): {
  hipCm360: number;
  edpi: number;
  hipVfovDeg: number;
  hipHfov4x3Deg: number;
  zoomCm360: Record<AimZoomBucket, number>;
} {
  const hipVfovDeg = hfov16x9ToVfovDeg(prefs.hipFovH16x9);
  const hipHfov4x3Deg = vfovToHfovDeg(hipVfovDeg, 4 / 3);
  const base = calcEffectiveRadPerCount(prefs, aspectMode, hipVfovDeg, hipVfovDeg, 0);
  const hipCm360 = calcCmPer360(base.yawRadPerCount, prefs.mouseDpi);
  const edpi = Math.round(prefs.sensitivity * prefs.mouseDpi);

  const tanHip = Math.tan((hipVfovDeg * 0.5) * DEG_TO_RAD);
  const zoomCm360 = {} as Record<AimZoomBucket, number>;
  for (const b of ZOOM_BUCKET_META) {
    const sampleAdsVfov = 2 * Math.atan(tanHip / b.sampleZoom) * RAD_TO_DEG;
    const eff = calcEffectiveRadPerCount(prefs, aspectMode, hipVfovDeg, sampleAdsVfov, 1);
    zoomCm360[b.key] = calcCmPer360(eff.yawRadPerCount, prefs.mouseDpi);
  }

  return {
    hipCm360,
    edpi,
    hipVfovDeg,
    hipHfov4x3Deg,
    zoomCm360,
  };
}

export function loadAimPrefs(): AimPrefs {
  if (typeof window === 'undefined') return cloneAimPrefs(DEFAULT_AIM_PREFS);
  try {
    const raw = window.localStorage.getItem(AIM_PREFS_STORAGE_KEY);
    if (!raw) return cloneAimPrefs(DEFAULT_AIM_PREFS);
    const parsed = JSON.parse(raw) as Partial<AimPrefs>;
    return sanitizeAimPrefs(parsed);
  } catch {
    return cloneAimPrefs(DEFAULT_AIM_PREFS);
  }
}

export function saveAimPrefs(prefs: AimPrefs): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(AIM_PREFS_STORAGE_KEY, JSON.stringify(sanitizeAimPrefs(prefs)));
  } catch {
    // Ignore storage errors
  }
}

export function loadAspectRatioMode(): AspectRatioMode {
  if (typeof window === 'undefined') return 'native';
  try {
    const raw = window.localStorage.getItem(ASPECT_RATIO_STORAGE_KEY);
    if (raw === 'native' || raw === '4:3-stretched' || raw === '4:3-bars') {
      return raw;
    }
    return 'native';
  } catch {
    return 'native';
  }
}

export function saveAspectRatioMode(mode: AspectRatioMode): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(ASPECT_RATIO_STORAGE_KEY, mode);
  } catch {
    // Ignore storage errors
  }
}
