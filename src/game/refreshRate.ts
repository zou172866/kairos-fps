/**
 * V13.3 P0-3 frame-pacing helper: detects the display refresh rate from rAF timestamps (median of a 1 s window)
 * and flags frame caps that do not evenly divide it (e.g. 120 cap on a 144 Hz panel → 1:2 frame-interval judder).
 *
 * Policy (KNIFE_HIGH_SPEED_CLARITY_SPEC v2.1 §6 Q3): hint only — never rewrite the player's fpsLimit.
 */
import { FPS_LIMIT_OPTIONS, type FpsLimitOption } from './types';

const WINDOW_MS = 1000;
const MIN_SAMPLES = 30;
/** Above this the rAF cadence is not vsync-locked (e.g. --disable-gpu-vsync benchmark launcher) → unknown */
const MAX_PLAUSIBLE_HZ = 400;
const MIN_PLAUSIBLE_HZ = 30;

const samples = new Float64Array(1024);
let count = 0;
let windowStart = -1;
let lastTs = -1;
let detectedHz = 0;
const listeners = new Set<() => void>();

/** Feed every rAF callback timestamp (before any frame-cap gate). Zero allocation on the hot path. */
export function feedRafTimestamp(now: number): void {
  if (lastTs >= 0) {
    const dt = now - lastTs;
    // Drop hidden-tab / pause gaps and duplicate timestamps
    if (dt > 0.5 && dt < 50 && count < samples.length) {
      samples[count] = dt;
      count += 1;
    }
  }
  lastTs = now;
  if (windowStart < 0) windowStart = now;
  if (now - windowStart < WINDOW_MS) return;

  if (count >= MIN_SAMPLES) {
    const win = samples.subarray(0, count);
    win.sort();
    const median = count % 2 === 1 ? win[(count - 1) >> 1] : 0.5 * (win[count / 2 - 1] + win[count / 2]);
    const hzRaw = 1000 / median;
    const hz = hzRaw >= MIN_PLAUSIBLE_HZ && hzRaw <= MAX_PLAUSIBLE_HZ ? Math.round(hzRaw) : 0;
    if (hz !== detectedHz && (hz === 0 || detectedHz === 0 || Math.abs(hz - detectedHz) >= 2)) {
      detectedHz = hz;
      listeners.forEach((cb) => cb());
    }
  }
  count = 0;
  windowStart = now;
}

/** Detected refresh rate in Hz, or 0 while unknown (< 1 s of samples, or not vsync-locked). */
export function getDetectedRefreshHz(): number {
  return detectedHz;
}

export function subscribeRefreshHz(cb: () => void): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

/**
 * True when `cap` throttles below the refresh rate and refreshHz / cap is not (within 0.05) an integer.
 * Caps at or above the refresh rate are vsync-bound and never judder.
 */
export function isFpsCapUneven(refreshHz: number, cap: number): boolean {
  if (refreshHz <= 0 || cap <= 0 || cap >= refreshHz - 0.5) return false;
  const r = refreshHz / cap;
  return Math.abs(r - Math.round(r)) > 0.05;
}

/** Recommended caps for this panel: 不限 (0) plus every option that divides the refresh rate evenly. */
export function recommendedFpsCaps(refreshHz: number): FpsLimitOption[] {
  return FPS_LIMIT_OPTIONS.filter(
    (opt) => opt === 0 || (opt <= refreshHz + 0.5 && !isFpsCapUneven(refreshHz, opt) && Math.abs(refreshHz / opt - Math.round(refreshHz / opt)) <= 0.05)
  );
}

/** Settings-page hint text, or null when the current cap paces evenly (or the refresh rate is still unknown). */
export function fpsCapJudderHint(refreshHz: number, cap: number): string | null {
  if (!isFpsCapUneven(refreshHz, cap)) return null;
  const rec = recommendedFpsCaps(refreshHz)
    .map((opt) => (opt === 0 ? '不限' : String(opt)))
    .join(' / ');
  return `当前 ${refreshHz}Hz 屏选此上限会产生 1:2 抖动，推荐改用不限帧或整除档（${rec}）。`;
}
