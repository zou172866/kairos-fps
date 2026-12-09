import { useCallback, useEffect, useRef, useState } from 'react';
import { CodexModal } from './components/CodexModal';
import { EndPauseModal } from './components/EndPauseModal';
import { FpsHud } from './components/FpsHud';
import { InventoryModal } from './components/InventoryModal';
import { JiahaoSetupModal } from './components/JiahaoSetupModal';
import { MobileTouchControls } from './components/MobileTouchControls';
import { TitleOverlay } from './components/TitleOverlay';
import { UpgradeModal } from './components/UpgradeModal';
import { FpsWebGLRenderer } from './engine/fpsWebglRenderer';
import { loadAspectRatioMode, saveAspectRatioMode } from './game/aimPrefs';
import { FpsGameEngine } from './game/fpsEngine';
import { renderOverlay2D } from './game/overlay2d';
import { feedRafTimestamp } from './game/refreshRate';
import {
  FPS_LIMIT_OPTIONS,
  GRAPHICS_PRESETS,
  RESOLUTION_SCALE_OPTIONS,
  type AimPrefs,
  type AspectRatioMode,
  type FpsLimitOption,
  type GraphicsPresetId,
  type HudSnapshot,
  type JiahaoEmoteKind,
  type JiahaoMissPenaltyMode,
  type LineworkMode,
  type ResolutionScaleOption,
  type SfxProfileId,
  type ThemeMode,
} from './game/types';

export type TouchModePref = 'auto' | 'on' | 'off';

const TOUCH_MODE_STORAGE_KEY = 'kairos-fps-touch-mode-v1';
const GRAPHICS_PRESET_STORAGE_KEY = 'kairos-fps-gfx-preset-v1';
const RESOLUTION_SCALE_STORAGE_KEY = 'kairos-fps-res-scale-v1';
const MSAA_STORAGE_KEY = 'kairos-fps-msaa-v1';
const IMPACT_FRAME_STORAGE_KEY = 'kairos-fps-impact-frame-v1';
const JIAHAO_VOICE_STORAGE_KEY = 'kairos-fps-jiahao-voice-v1';
const SFX_PROFILE_STORAGE_KEY = 'kairos-fps-sfx-profile-v3';
const JIAHAO_MISS_PENALTY_STORAGE_KEY = 'kairos-fps-jiahao-miss-penalty-v1';
const KILL_BROADCAST_STORAGE_KEY = 'kairos-fps-kill-broadcast-v1';
const FPS_LIMIT_STORAGE_KEY = 'kairos-fps-limit-v3';
const SHOW_FPS_STORAGE_KEY = 'kairos-fps-show-fps-v1';

function loadResolutionScale(): ResolutionScaleOption {
  if (typeof window === 'undefined') return 1.0;
  try {
    const raw = Number(window.localStorage.getItem(RESOLUTION_SCALE_STORAGE_KEY));
    if (RESOLUTION_SCALE_OPTIONS.includes(raw as ResolutionScaleOption)) {
      return raw as ResolutionScaleOption;
    }
  } catch {
    // ignore storage errors
  }
  return 1.0;
}

function saveResolutionScale(scale: ResolutionScaleOption): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(RESOLUTION_SCALE_STORAGE_KEY, String(scale));
  } catch {
    // ignore storage errors
  }
}

function loadMsaaOn(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const raw = window.localStorage.getItem(MSAA_STORAGE_KEY);
    if (raw === '0') return false;
  } catch {
    // ignore storage errors
  }
  return true;
}

function saveMsaaOn(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(MSAA_STORAGE_KEY, enabled ? '1' : '0');
  } catch {
    // ignore storage errors
  }
}

function loadImpactFrameOn(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const raw = window.localStorage.getItem(IMPACT_FRAME_STORAGE_KEY);
    if (raw === '0') return false;
  } catch {
    // ignore storage errors
  }
  return true;
}

function saveImpactFrameOn(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(IMPACT_FRAME_STORAGE_KEY, enabled ? '1' : '0');
  } catch {
    // ignore storage errors
  }
}

function loadJiahaoVoicesOn(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const raw = window.localStorage.getItem(JIAHAO_VOICE_STORAGE_KEY);
    if (raw === '0') return false;
  } catch {
    // ignore storage errors
  }
  return true;
}

function saveJiahaoVoicesOn(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(JIAHAO_VOICE_STORAGE_KEY, enabled ? '1' : '0');
  } catch {
    // ignore storage errors
  }
}

function loadSfxProfile(): SfxProfileId {
  if (typeof window === 'undefined') return 'realistic';
  try {
    const raw = window.localStorage.getItem(SFX_PROFILE_STORAGE_KEY);
    if (raw === 'classic' || raw === 'realistic') return raw;
  } catch {
    // ignore storage errors
  }
  return 'realistic';
}

function saveSfxProfile(profile: SfxProfileId): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SFX_PROFILE_STORAGE_KEY, profile);
  } catch {
    // ignore storage errors
  }
}

function loadJiahaoMissPenaltyMode(): JiahaoMissPenaltyMode {
  if (typeof window === 'undefined') return 'escalating';
  try {
    const raw = window.localStorage.getItem(JIAHAO_MISS_PENALTY_STORAGE_KEY);
    if (raw === 'off' || raw === 'light' || raw === 'escalating' || raw === 'classic') {
      return raw;
    }
  } catch {
    // ignore storage errors
  }
  return 'escalating';
}

function saveJiahaoMissPenaltyMode(mode: JiahaoMissPenaltyMode): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(JIAHAO_MISS_PENALTY_STORAGE_KEY, mode);
  } catch {
    // ignore storage errors
  }
}

function loadKillBroadcastOn(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const raw = window.localStorage.getItem(KILL_BROADCAST_STORAGE_KEY);
    if (raw === '0') return false;
  } catch {
    // ignore storage errors
  }
  return true;
}

function saveKillBroadcastOn(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(KILL_BROADCAST_STORAGE_KEY, enabled ? '1' : '0');
  } catch {
    // ignore storage errors
  }
}

function loadGraphicsPreset(): GraphicsPresetId {
  if (typeof window === 'undefined') return 'balanced';
  try {
    const raw = window.localStorage.getItem(GRAPHICS_PRESET_STORAGE_KEY);
    if (raw === 'ultra' || raw === 'balanced' || raw === 'esports' || raw === 'potato') return raw;
  } catch {
    // ignore storage errors
  }
  return 'balanced';
}

function saveGraphicsPreset(preset: GraphicsPresetId): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(GRAPHICS_PRESET_STORAGE_KEY, preset);
  } catch {
    // ignore storage errors
  }
}

function loadFpsLimit(): FpsLimitOption {
  if (typeof window === 'undefined') return 0;
  try {
    const rawStr = window.localStorage.getItem(FPS_LIMIT_STORAGE_KEY);
    if (rawStr !== null && rawStr.trim() !== '') {
      const raw = Number(rawStr);
      if (FPS_LIMIT_OPTIONS.includes(raw as FpsLimitOption)) {
        return raw as FpsLimitOption;
      }
    }
  } catch {
    // ignore storage errors
  }
  return 0;
}

function saveFpsLimit(limit: FpsLimitOption): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(FPS_LIMIT_STORAGE_KEY, String(limit));
  } catch {
    // ignore storage errors
  }
}

function loadShowFps(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const raw = window.localStorage.getItem(SHOW_FPS_STORAGE_KEY);
    if (raw === '0') return false;
  } catch {
    // ignore storage errors
  }
  return true;
}

function saveShowFps(show: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SHOW_FPS_STORAGE_KEY, show ? '1' : '0');
  } catch {
    // ignore storage errors
  }
}

function loadTouchModePref(): TouchModePref {
  if (typeof window === 'undefined') return 'auto';
  try {
    const raw = window.localStorage.getItem(TOUCH_MODE_STORAGE_KEY);
    if (raw === 'on' || raw === 'off' || raw === 'auto') return raw;
  } catch {
    // ignore storage errors
  }
  return 'auto';
}

function saveTouchModePref(pref: TouchModePref): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(TOUCH_MODE_STORAGE_KEY, pref);
  } catch {
    // ignore storage errors
  }
}

function detectCoarseTouchDevice(): boolean {
  if (typeof window === 'undefined') return false;
  const coarse = typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
  const touchPoints = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0 && window.innerWidth <= 1180;
  return coarse || touchPoints;
}

function detectPortraitViewport(): boolean {
  if (typeof window === 'undefined') return false;
  return window.innerHeight > window.innerWidth;
}

export function App() {
  const glCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const hudCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<FpsGameEngine | null>(null);
  const rendererRef = useRef<FpsWebGLRenderer | null>(null);
  const fpsPillTextRef = useRef<HTMLSpanElement | null>(null);

  const [theme, setTheme] = useState<ThemeMode>('mocha');
  const [linework, setLinework] = useState<LineworkMode>('comic');
  const [scanOn, setScanOn] = useState(false);
  const [soundOn, setSoundOn] = useState(true);
  const [graphicsPreset, setGraphicsPreset] = useState<GraphicsPresetId>(loadGraphicsPreset);
  const [resolutionScale, setResolutionScale] = useState<ResolutionScaleOption>(loadResolutionScale);
  const [aspectRatioMode, setAspectRatioMode] = useState<AspectRatioMode>(loadAspectRatioMode);
  const [msaaOn, setMsaaOn] = useState<boolean>(loadMsaaOn);
  const [impactFrameOn, setImpactFrameOn] = useState<boolean>(loadImpactFrameOn);
  const [jiahaoVoicesOn, setJiahaoVoicesOn] = useState<boolean>(loadJiahaoVoicesOn);
  const [sfxProfile, setSfxProfile] = useState<SfxProfileId>(loadSfxProfile);
  const [jiahaoMissPenaltyMode, setJiahaoMissPenaltyMode] =
    useState<JiahaoMissPenaltyMode>(loadJiahaoMissPenaltyMode);
  const [killBroadcastOn, setKillBroadcastOn] = useState<boolean>(loadKillBroadcastOn);
  const [fpsLimit, setFpsLimit] = useState<FpsLimitOption>(loadFpsLimit);
  const [showFps, setShowFps] = useState<boolean>(loadShowFps);
  const [touchModePref, setTouchModePref] = useState<TouchModePref>(loadTouchModePref);
  const [detectedTouch, setDetectedTouch] = useState<boolean>(detectCoarseTouchDevice);
  const [landscapeLocked, setLandscapeLocked] = useState(false);
  const [isPortraitViewport, setIsPortraitViewport] = useState<boolean>(detectPortraitViewport);
  const [virtualRotateCw, setVirtualRotateCw] = useState(false);
  const [codexOpen, setCodexOpen] = useState(false);
  const [jiahaoSetupOpen, setJiahaoSetupOpen] = useState(false);
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [glError, setGlError] = useState<string | null>(null);

  const touchActive = touchModePref === 'on' ? true : touchModePref === 'off' ? false : detectedTouch;
  const rotatedLandscape = virtualRotateCw && isPortraitViewport;
  const landscapeActive = landscapeLocked || rotatedLandscape;

  const touchActiveRef = useRef(touchActive);
  touchActiveRef.current = touchActive;
  const graphicsPresetRef = useRef(graphicsPreset);
  graphicsPresetRef.current = graphicsPreset;
  const resolutionScaleRef = useRef(resolutionScale);
  resolutionScaleRef.current = resolutionScale;
  const aspectRatioModeRef = useRef(aspectRatioMode);
  aspectRatioModeRef.current = aspectRatioMode;
  const impactFrameOnRef = useRef(impactFrameOn);
  impactFrameOnRef.current = impactFrameOn;
  const jiahaoVoicesOnRef = useRef(jiahaoVoicesOn);
  jiahaoVoicesOnRef.current = jiahaoVoicesOn;
  const sfxProfileRef = useRef(sfxProfile);
  sfxProfileRef.current = sfxProfile;
  const jiahaoMissPenaltyModeRef = useRef(jiahaoMissPenaltyMode);
  jiahaoMissPenaltyModeRef.current = jiahaoMissPenaltyMode;
  const killBroadcastOnRef = useRef(killBroadcastOn);
  killBroadcastOnRef.current = killBroadcastOn;
  const fpsLimitRef = useRef(fpsLimit);
  fpsLimitRef.current = fpsLimit;
  const landscapeActiveRef = useRef(landscapeActive);
  landscapeActiveRef.current = landscapeActive;
  const virtualRotateCwRef = useRef(virtualRotateCw);
  virtualRotateCwRef.current = virtualRotateCw;
  const landscapeReqSeqRef = useRef(0);

  // Lifecycle Effect #1 (mount/unmount ONLY): persistent FpsGameEngine, Web Audio unlock & touch detect.
  // Keeping engine out of the WebGL2 MSAA effect guarantees 100% zero-run-loss MSAA hot-swapping!
  useEffect(() => {
    const engine = new FpsGameEngine((snap) => {
      setHud(snap);
    });
    engine.setTouchMode(touchActiveRef.current);
    engine.setAspectRatioMode(aspectRatioModeRef.current);
    engine.setJiahaoVoicesEnabled(jiahaoVoicesOnRef.current);
    engine.setSfxProfile(sfxProfileRef.current);
    engine.setJiahaoMissPenaltyMode(jiahaoMissPenaltyModeRef.current);
    engine.setKillBroadcastEnabled(killBroadcastOnRef.current);
    engineRef.current = engine;
    if (engine.hunterId === 'jiahao' && !engine.controlPrefs.jiahaoSetupCompleted) {
      setJiahaoSetupOpen(true);
    }

    // Unlock Web Audio cleanly on first activating user gesture (incl. iOS Safari touchstart)
    const detachAudioUnlock = () => {
      window.removeEventListener('pointerdown', unlockAudio, true);
      window.removeEventListener('touchstart', unlockAudio, true);
      window.removeEventListener('keydown', unlockAudio, true);
    };
    const unlockAudio = (ev: Event) => {
      if (engine.sound.isUnlocked()) {
        detachAudioUnlock();
        return;
      }
      if (!engine.sound.enabled) return;
      if (
        typeof KeyboardEvent !== 'undefined' &&
        ev instanceof KeyboardEvent &&
        (ev.key === 'Alt' || ev.key === 'Shift' || ev.key === 'Control' || ev.key === 'Meta' || ev.key === 'Escape')
      ) {
        return;
      }
      engine.sound.unlock();
      if (engine.sound.isUnlocked()) {
        detachAudioUnlock();
      }
    };
    window.addEventListener('pointerdown', unlockAudio, { capture: true, passive: true });
    window.addEventListener('touchstart', unlockAudio, { capture: true, passive: true });
    window.addEventListener('keydown', unlockAudio, { capture: true, passive: true });

    // Auto-detect touch input on first touch pointer event
    const handleTouchDetect = (ev: PointerEvent) => {
      if (ev.pointerType === 'touch') {
        setDetectedTouch(true);
        window.removeEventListener('pointerdown', handleTouchDetect, true);
      }
    };
    window.addEventListener('pointerdown', handleTouchDetect, { capture: true, passive: true });

    return () => {
      detachAudioUnlock();
      window.removeEventListener('pointerdown', handleTouchDetect, true);
      engine.sound.dispose();
      engineRef.current = null;
    };
  }, []);

  // Lifecycle Effect #2 ([msaaOn]): seamlessly hot-swaps WebGL2 context (fresh keyed canvas) & RAF loop
  // while preserving active engine state (wave, score, weapons, player position) 100% intact.
  useEffect(() => {
    const glCanvas = glCanvasRef.current;
    const hudCanvas = hudCanvasRef.current;
    const engine = engineRef.current;
    if (!glCanvas || !hudCanvas || !engine) return;

    let renderer: FpsWebGLRenderer | null = null;
    try {
      setGlError(null);
      renderer = new FpsWebGLRenderer(glCanvas, { antialias: msaaOn });
      renderer.setGraphicsPreset(graphicsPresetRef.current);
      renderer.setResolutionScale(resolutionScaleRef.current);
      renderer.setAspectRatioMode(aspectRatioModeRef.current);
      renderer.setImpactFrameEnabled(impactFrameOnRef.current);
      rendererRef.current = renderer;
    } catch (err) {
      setGlError(err instanceof Error ? err.message : 'WebGL2 初始化失败');
      return () => {
        rendererRef.current = null;
      };
    }

    const detachDom = engine.attachDom(glCanvas);

    // Single synchronized requestAnimationFrame loop with precision FPS cap & zero-React telemetry:
    // engine.step(dt) -> WebGL2 render -> 2D comic overlay projection using exact viewProj!
    let rafId = 0;
    let lastRenderTime = performance.now();
    let frameGateTime = lastRenderTime;
    let fpsSampleStart = lastRenderTime;
    let fpsFrameCount = 0;
    let cpuMsSum = 0;

    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick);
      // V13.3 P0-3: sample every vsync-aligned rAF tick (before the cap gate) for refresh-rate detection
      feedRafTimestamp(now);

      const limit = fpsLimitRef.current;
      if (limit > 0) {
        const minFrameMs = 1000 / limit;
        // Generous tolerance avoids ever halving hardware VSync cadence when RAF arrives slightly early
        const tolMs = Math.min(0.85, minFrameMs * 0.16);
        if (now - frameGateTime < minFrameMs - tolMs) {
          return;
        }
        frameGateTime = now - frameGateTime > minFrameMs * 1.8 ? now : frameGateTime + minFrameMs;
      } else {
        frameGateTime = now;
      }

      const dt = Math.min(0.05, Math.max(0.0001, (now - lastRenderTime) / 1000));
      lastRenderTime = now;

      const tStart = performance.now();
      engine.step(dt);
      const frame = engine.getRenderState();
      const viewProj = renderer!.render(frame);
      renderOverlay2D(hudCanvas, frame, viewProj, graphicsPresetRef.current, resolutionScaleRef.current);
      const tEnd = performance.now();

      fpsFrameCount += 1;
      cpuMsSum += Math.max(0, tEnd - tStart);
      const elapsedSampleMs = now - fpsSampleStart;
      if (elapsedSampleMs > 1500) {
        fpsSampleStart = now;
        fpsFrameCount = 0;
        cpuMsSum = 0;
      } else if (elapsedSampleMs >= 250) {
        const fps = Math.round((fpsFrameCount * 1000) / Math.max(1, elapsedSampleMs));
        const avgCpuMs = cpuMsSum / Math.max(1, fpsFrameCount);
        const pillEl = fpsPillTextRef.current;
        if (pillEl) {
          pillEl.textContent = `${fps} FPS · ${avgCpuMs.toFixed(1)}ms`;
        }
        fpsSampleStart = now;
        fpsFrameCount = 0;
        cpuMsSum = 0;
      }
    };
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      detachDom();
      renderer?.destroy();
      rendererRef.current = null;
    };
  }, [msaaOn]);

  useEffect(() => {
    engineRef.current?.setStyle(theme, linework);
  }, [theme, linework]);

  useEffect(() => {
    if (engineRef.current) {
      engineRef.current.sound.enabled = soundOn;
    }
  }, [soundOn]);

  useEffect(() => {
    engineRef.current?.setTouchMode(touchActive);
  }, [touchActive]);

  useEffect(() => {
    rendererRef.current?.setGraphicsPreset(graphicsPreset);
  }, [graphicsPreset]);

  useEffect(() => {
    rendererRef.current?.setResolutionScale(resolutionScale);
  }, [resolutionScale]);

  useEffect(() => {
    rendererRef.current?.setAspectRatioMode(aspectRatioMode);
    engineRef.current?.setAspectRatioMode(aspectRatioMode);
    if (typeof window === 'undefined') return;
    const rafId = window.requestAnimationFrame(() => {
      window.dispatchEvent(new Event('resize'));
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [aspectRatioMode]);

  useEffect(() => {
    rendererRef.current?.setImpactFrameEnabled(impactFrameOn);
  }, [impactFrameOn]);

  useEffect(() => {
    engineRef.current?.setJiahaoVoicesEnabled(jiahaoVoicesOn);
  }, [jiahaoVoicesOn]);

  useEffect(() => {
    engineRef.current?.setSfxProfile(sfxProfile);
  }, [sfxProfile]);

  useEffect(() => {
    engineRef.current?.setJiahaoMissPenaltyMode(jiahaoMissPenaltyMode);
  }, [jiahaoMissPenaltyMode]);

  useEffect(() => {
    engineRef.current?.setKillBroadcastEnabled(killBroadcastOn);
  }, [killBroadcastOn]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const syncOrientation = () => {
      const portrait = window.innerHeight > window.innerWidth;
      setIsPortraitViewport(portrait);
      if (!portrait) {
        setVirtualRotateCw(false);
      }
    };
    const handleFullscreenChange = () => {
      const doc = document as Document & { webkitFullscreenElement?: Element | null };
      if (!doc.fullscreenElement && !doc.webkitFullscreenElement && !virtualRotateCwRef.current) {
        setLandscapeLocked(false);
      }
    };
    window.addEventListener('resize', syncOrientation);
    window.addEventListener('orientationchange', syncOrientation);
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
    return () => {
      window.removeEventListener('resize', syncOrientation);
      window.removeEventListener('orientationchange', syncOrientation);
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
    };
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const rafId = window.requestAnimationFrame(() => {
      window.dispatchEvent(new Event('resize'));
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [rotatedLandscape]);

  useEffect(() => {
    if (hud && hud.phase !== 'title' && codexOpen) {
      setCodexOpen(false);
    }
  }, [hud, codexOpen]);

  const toggleTheme = () => setTheme((t) => (t === 'mocha' ? 'light' : 'mocha'));
  const toggleLinework = () => setLinework((l) => (l === 'comic' ? 'clean' : 'comic'));
  const toggleScan = () => setScanOn((s) => !s);
  const toggleSound = () => setSoundOn((s) => !s);
  const handleSelectGraphicsPreset = (preset: GraphicsPresetId) => {
    setGraphicsPreset(preset);
    saveGraphicsPreset(preset);
  };
  const handleSelectResolutionScale = (scale: ResolutionScaleOption) => {
    setResolutionScale(scale);
    saveResolutionScale(scale);
  };
  const handleSelectAspectRatioMode = (mode: AspectRatioMode) => {
    setAspectRatioMode(mode);
    saveAspectRatioMode(mode);
  };
  const handleChangeAimPrefs = (patch: Partial<AimPrefs>) => {
    engineRef.current?.setAimPrefs(patch);
  };
  const handleResetAimPrefs = () => {
    engineRef.current?.resetAimPrefs();
  };
  const toggleMsaa = () => {
    setMsaaOn((prev) => {
      const next = !prev;
      saveMsaaOn(next);
      return next;
    });
  };
  const toggleImpactFrame = () => {
    setImpactFrameOn((prev) => {
      const next = !prev;
      saveImpactFrameOn(next);
      return next;
    });
  };
  const toggleJiahaoVoices = () => {
    setJiahaoVoicesOn((prev) => {
      const next = !prev;
      saveJiahaoVoicesOn(next);
      return next;
    });
  };
  const handleSelectSfxProfile = (profile: SfxProfileId) => {
    setSfxProfile(profile);
    saveSfxProfile(profile);
    engineRef.current?.previewSfxProfile(profile);
  };
  const handleSelectJiahaoMissPenaltyMode = (mode: JiahaoMissPenaltyMode) => {
    setJiahaoMissPenaltyMode(mode);
    saveJiahaoMissPenaltyMode(mode);
  };
  const toggleKillBroadcast = () => {
    setKillBroadcastOn((prev) => {
      const next = !prev;
      saveKillBroadcastOn(next);
      return next;
    });
  };
  const cycleGraphicsPreset = () => {
    setGraphicsPreset((prev) => {
      const idx = GRAPHICS_PRESETS.findIndex((p) => p.id === prev);
      const next = GRAPHICS_PRESETS[(idx + 1) % GRAPHICS_PRESETS.length].id;
      saveGraphicsPreset(next);
      return next;
    });
  };
  const handleSelectFpsLimit = (limit: FpsLimitOption) => {
    setFpsLimit(limit);
    saveFpsLimit(limit);
  };
  const toggleShowFps = () => {
    setShowFps((prev) => {
      const next = !prev;
      saveShowFps(next);
      return next;
    });
  };
  const cycleTouchMode = () => {
    setTouchModePref((prev) => {
      const next: TouchModePref = prev === 'auto' ? 'on' : prev === 'on' ? 'off' : 'auto';
      saveTouchModePref(next);
      return next;
    });
  };

  // Stable callbacks for React.memo(FpsHud)
  const handleHudSelectSlot = useCallback((idx: number) => engineRef.current?.switchSlot(idx), []);
  const handleHudInspect = useCallback(() => engineRef.current?.triggerInspect(), []);
  const handleHudOpenInventory = useCallback(() => engineRef.current?.setInventoryOpen(true), []);
  const handleHudTriggerNova = useCallback(() => engineRef.current?.triggerActionSkill(), []);
  const handleHudTriggerGrenade = useCallback(() => engineRef.current?.triggerGrenade(), []);
  const handleHudTriggerGrapple = useCallback(() => engineRef.current?.triggerGrapple(), []);
  const handleHudTossCoin = useCallback(() => engineRef.current?.tossVaultCoin(), []);
  const handleHudTriggerDiscard = useCallback(() => engineRef.current?.triggerDiscardSkill(), []);
  const handleHudRestartSpeedrun = useCallback(() => engineRef.current?.restartSpeedrun(), []);
  const handleHudInteractTerminal = useCallback(() => engineRef.current?.interactNearbyTerminal(), []);
  const handleHudToggleJiahaoAutoDragonStep = useCallback(
    () => engineRef.current?.toggleJiahaoAutoDragonStep(),
    []
  );
  const handleHudTriggerJiahaoEmote = useCallback(
    (kind: Exclude<JiahaoEmoteKind, 'none'>) => engineRef.current?.triggerJiahaoEmote(kind),
    []
  );
  const handleHudTriggerJiahaoStrobe = useCallback(() => engineRef.current?.triggerJiahaoStrobe(), []);
  const handleHudRequestLock = useCallback(() => engineRef.current?.requestPointerLock(), []);
  const handleHudPause = useCallback(() => engineRef.current?.setPaused(true), []);

  const activePresetMeta =
    GRAPHICS_PRESETS.find((p) => p.id === graphicsPreset) ?? GRAPHICS_PRESETS[1];

  const toggleLandscape = async () => {
    const reqId = ++landscapeReqSeqRef.current;
    if (landscapeActiveRef.current) {
      setLandscapeLocked(false);
      setVirtualRotateCw(false);
      try {
        (screen.orientation as unknown as { unlock?: () => void })?.unlock?.();
      } catch {
        // ignore unsupported browsers
      }
      try {
        const doc = document as Document & {
          webkitFullscreenElement?: Element | null;
          webkitExitFullscreen?: () => Promise<void>;
        };
        if (doc.fullscreenElement || doc.webkitFullscreenElement) {
          const exitPromise = doc.exitFullscreen?.() ?? doc.webkitExitFullscreen?.();
          if (exitPromise) await exitPromise.catch(() => {});
        }
      } catch {
        // ignore unsupported browsers
      }
      return;
    }

    setLandscapeLocked(true);
    const doc = document as Document & { webkitFullscreenElement?: Element | null };
    let enteredFullscreen = Boolean(doc.fullscreenElement || doc.webkitFullscreenElement);
    let nativeLocked = false;
    try {
      const el = document.documentElement as HTMLElement & {
        webkitRequestFullscreen?: () => Promise<void>;
      };
      if (el.requestFullscreen) {
        await el.requestFullscreen();
        enteredFullscreen = true;
      } else if (el.webkitRequestFullscreen) {
        await el.webkitRequestFullscreen();
        enteredFullscreen = true;
      }
    } catch {
      // Fullscreen unsupported or blocked (e.g. iOS Safari / WeChat)
    }

    try {
      const orient = screen.orientation as unknown as { lock?: (o: string) => Promise<void> };
      if (orient?.lock) {
        await orient.lock('landscape');
        nativeLocked = true;
      }
    } catch {
      nativeLocked = false;
    }

    if (reqId !== landscapeReqSeqRef.current) return;

    if (!nativeLocked) {
      if (window.innerHeight > window.innerWidth) {
        setVirtualRotateCw(true);
      } else if (!enteredFullscreen) {
        setLandscapeLocked(false);
        setVirtualRotateCw(false);
      }
      return;
    }

    await new Promise<void>((resolve) => window.setTimeout(resolve, 120));
    if (reqId !== landscapeReqSeqRef.current) return;
    if (window.innerHeight > window.innerWidth) {
      setVirtualRotateCw(true);
    } else {
      setVirtualRotateCw(false);
    }
  };

  return (
    <div
      className="bl-scope fps-root"
      data-bl-palette="kairos"
      data-bl-mode={theme}
      data-bl-linework={linework}
      data-bl-scan={scanOn ? 'on' : 'off'}
      data-bl-touch={touchActive ? 'on' : 'off'}
      data-bl-rotate={rotatedLandscape ? 'cw' : 'off'}
      data-bl-aspect={aspectRatioMode}
    >
      <canvas
        key={msaaOn ? 'gl-msaa-on' : 'gl-msaa-off'}
        ref={glCanvasRef}
        className="fps-canvas-3d"
      />
      <canvas ref={hudCanvasRef} className="fps-canvas-2d" aria-hidden="true" />
      <div className="fps-scanlines" aria-hidden="true" />

      {!glError && showFps && (
        <button
          type="button"
          className="fps-telemetry-pill bl-tabular"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={cycleGraphicsPreset}
          title={`当前画质：${activePresetMeta.label}（${activePresetMeta.desc}）· 渲染分辨率：${Math.round(resolutionScale * 100)}% · MSAA：${msaaOn ? '开' : '关'} · 帧率上限：${fpsLimit === 0 ? '不限' : `${fpsLimit} FPS`} · 点击快速切换画质档位`}
          aria-label={`实时帧率与画质档位：${activePresetMeta.label} ${Math.round(resolutionScale * 100)}%，点击切换画质`}
        >
          <span ref={fpsPillTextRef}>-- FPS · 0.0ms</span>
          <span className="fps-preset-tag">
            {activePresetMeta.shortLabel} {Math.round(resolutionScale * 100)}%
          </span>
        </button>
      )}

      {glError && (
        <div className="webgl-fallback" role="alert">
          <div className="bl-card-wrap modal-compact">
            <div className="bl-card">
              <div className="bl-card-inner" style={{ padding: 20, gap: 10 }}>
                <span className="bl-skew-badge">
                  <span>WEBGL2 REQUIRED</span>
                </span>
                <div style={{ fontSize: 16, fontWeight: 900 }}>无法启动 3D WebGL2 渲染管线</div>
                <div style={{ fontSize: 13, color: 'var(--bl-text-sec)' }}>{glError}</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {!glError && hud && hud.phase === 'title' && !codexOpen && (
        <TitleOverlay
          selectedGameMode={hud.gameMode}
          selectedArena={hud.arenaId}
          selectedTrainRoute={hud.trainRouteId}
          selectedSpeedrunCourse={hud.speedrunCourseId}
          speedrunRushEnabled={hud.speedrunRushEnabled}
          speedrunRushBest={hud.speedrunRushBest}
          campaignEnabled={hud.campaignEnabled}
          campaignStartStageIndex={hud.campaignStartStageIndex}
          campaignBest={hud.campaignBest}
          selectedHunter={hud.hunterId}
          selectedGrenadeMod={hud.grenadeMod}
          selectedKnifeSkin={hud.knifeSkin}
          controlPrefs={hud.controlPrefs}
          crosshairPrefs={hud.crosshairPrefs}
          bestScore={hud.bestScore}
          leaderboard={hud.leaderboard}
          sensitivity={hud.sensitivity}
          aimPrefs={hud.aimPrefs}
          masterVolume={hud.masterVolume}
          musicVolume={hud.musicVolume}
          musicSelection={hud.musicSelection}
          activeMusicTrackId={hud.activeMusicTrackId}
          activeMusicTrackName={hud.activeMusicTrackName}
          activeMusicBpm={hud.activeMusicBpm}
          mayhemLevel={hud.mayhemLevel}
          dailySeed={hud.dailySeed}
          rhythmMode={hud.rhythmMode}
          bulletTimeMode={hud.bulletTimeMode}
          recoilJumpEnabled={hud.recoilJumpEnabled}
          towerAdrenalineEnabled={hud.towerAdrenalineEnabled}
          towerBest={hud.towerBest}
          stashState={hud.stashState}
          selectedStashLoadoutUids={hud.selectedStashLoadoutUids}
          hordeBestKills={hud.hordeBestKills}
          meta={hud.meta}
          theme={theme}
          linework={linework}
          scanOn={scanOn}
          soundOn={soundOn}
          touchModePref={touchModePref}
          onSelectGameMode={(mode) => engineRef.current?.setGameMode(mode)}
          onSelectArena={(arenaId) => engineRef.current?.setStartArena(arenaId)}
          onSelectTrainRoute={(routeId) => engineRef.current?.setTrainRoute(routeId)}
          onSelectSpeedrunCourse={(courseId) => engineRef.current?.setSpeedrunCourse(courseId)}
          onToggleSpeedrunRush={(en) => engineRef.current?.setSpeedrunRushEnabled(en)}
          onToggleCampaign={(en) => engineRef.current?.setCampaignEnabled(en)}
          onSelectCampaignStage={(idx) => engineRef.current?.setCampaignStartStage(idx)}
          onStartCampaign={() => {
            setCodexOpen(false);
            setJiahaoSetupOpen(false);
            engineRef.current?.startCampaignRun();
          }}
          onSelectHunter={(id) => {
            engineRef.current?.selectHunter(id);
            if (id === 'jiahao' && !engineRef.current?.controlPrefs.jiahaoSetupCompleted) {
              setJiahaoSetupOpen(true);
            }
          }}
          onSelectGrenadeMod={(mod) => engineRef.current?.setGrenadeMod(mod)}
          onSelectKnifeSkin={(skin) => engineRef.current?.setKnifeSkin(skin)}
          onSetMayhemLevel={(lvl) => engineRef.current?.setMayhemLevel(lvl)}
          onToggleDailySeed={(en) => engineRef.current?.setDailySeedEnabled(en)}
          onToggleRhythmMode={(en) => engineRef.current?.setRhythmMode(en)}
          onToggleBulletTime={(en) => engineRef.current?.setBulletTimeMode(en)}
          onToggleRecoilJump={(en) => engineRef.current?.setRecoilJumpEnabled(en)}
          onToggleTowerAdrenaline={(en) => engineRef.current?.setTowerAdrenalineEnabled(en)}
          onToggleStashLoadoutUid={(uid) => engineRef.current?.toggleStashLoadoutUid(uid)}
          onDeleteStashItem={(uid) => engineRef.current?.deleteStashItem(uid)}
          onOpenCodex={() => setCodexOpen(true)}
          onRebindKey={(act, code, slot) => engineRef.current?.rebindKey(act, code, slot)}
          onRebindJiahaoJetKey={(code, slot) => engineRef.current?.rebindJiahaoJetKey(code, slot)}
          onRebindJiahaoStrobeKey={(code, slot) => engineRef.current?.rebindJiahaoStrobeKey(code, slot)}
          onToggleMovementMode={(kind, enabled) => engineRef.current?.setMovementToggle(kind, enabled)}
          onChangeTacticalStanceMode={(mode) => engineRef.current?.setTacticalStanceMode(mode)}
          onToggleTacticalStanceTrigger={(toggle) => engineRef.current?.setTacticalStanceToggle(toggle)}
          onToggleLaserDefault={(en) => engineRef.current?.setLaserDefaultOn(en)}
          onToggleFlashlightDefault={(en) => engineRef.current?.setFlashlightDefaultOn(en)}
          onChangeFlashlightTuning={(p, c, r) => engineRef.current?.setFlashlightTuning(p, c, r)}
          onToggleStrobeEyeCare={(en) => engineRef.current?.setStrobeEyeCareMode(en)}
          onOpenJiahaoSetup={() => setJiahaoSetupOpen(true)}
          onResetKeybinds={() => engineRef.current?.resetKeybinds()}
          onChangeCrosshairPrefs={(prefs) => engineRef.current?.setCrosshairPrefs(prefs)}
          onResetCrosshairPrefs={() => engineRef.current?.resetCrosshairPrefs()}
          onChangeSensitivity={(v) => engineRef.current?.setSensitivity(v)}
          onChangeAimPrefs={handleChangeAimPrefs}
          onResetAimPrefs={handleResetAimPrefs}
          onChangeMasterVolume={(v) => engineRef.current?.setMasterVolume(v)}
          onChangeMusicVolume={(v) => engineRef.current?.setMusicVolume(v)}
          onChangeMusicSelection={(sel) => engineRef.current?.setMusicSelection(sel)}
          onStart={() => {
            setCodexOpen(false);
            setJiahaoSetupOpen(false);
            engineRef.current?.startNewRun();
          }}
          onLoadSlot={(idx) => engineRef.current?.loadRunFromSlot(idx) ?? false}
          onToggleTheme={toggleTheme}
          onToggleLinework={toggleLinework}
          onToggleScan={toggleScan}
          onToggleSound={toggleSound}
          onCycleTouchMode={cycleTouchMode}
          graphicsPreset={graphicsPreset}
          resolutionScale={resolutionScale}
          aspectRatioMode={aspectRatioMode}
          msaaOn={msaaOn}
          impactFrameOn={impactFrameOn}
          jiahaoVoicesOn={jiahaoVoicesOn}
          sfxProfile={sfxProfile}
          jiahaoMissPenaltyMode={jiahaoMissPenaltyMode}
          killBroadcastOn={killBroadcastOn}
          fpsLimit={fpsLimit}
          showFps={showFps}
          onChangeGraphicsPreset={handleSelectGraphicsPreset}
          onChangeResolutionScale={handleSelectResolutionScale}
          onChangeAspectRatioMode={handleSelectAspectRatioMode}
          onToggleMsaa={toggleMsaa}
          onToggleImpactFrame={toggleImpactFrame}
          onToggleJiahaoVoices={toggleJiahaoVoices}
          onChangeSfxProfile={handleSelectSfxProfile}
          onChangeJiahaoMissPenaltyMode={handleSelectJiahaoMissPenaltyMode}
          onToggleKillBroadcast={toggleKillBroadcast}
          onChangeFpsLimit={handleSelectFpsLimit}
          onToggleShowFps={toggleShowFps}
          touchActive={touchActive}
          landscapeActive={landscapeActive}
          onToggleLandscape={() => void toggleLandscape()}
        />
      )}

      {!glError && hud && hud.phase === 'title' && codexOpen && (
        <CodexModal
          meta={hud.meta}
          theme={theme}
          onUpgradeRank={(field) => engineRef.current?.upgradeMetaRank(field)}
          onResetRanks={() => engineRef.current?.resetMetaRanks()}
          onUpgradeJiahaoRank={(field) => engineRef.current?.upgradeJiahaoMetaRank(field)}
          onResetJiahaoRanks={() => engineRef.current?.resetJiahaoMetaRanks()}
          onClose={() => setCodexOpen(false)}
        />
      )}

      {!glError && hud && hud.phase === 'title' && jiahaoSetupOpen && (
        <JiahaoSetupModal
          controlPrefs={hud.controlPrefs}
          aimPrefs={hud.aimPrefs}
          aspectRatioMode={aspectRatioMode}
          onApply={(res) => {
            handleSelectAspectRatioMode(res.aspectRatioMode);
            engineRef.current?.applyJiahaoQuickSetup(res);
            setJiahaoSetupOpen(false);
          }}
          onSkip={() => {
            engineRef.current?.markJiahaoSetupCompleted();
            setJiahaoSetupOpen(false);
          }}
        />
      )}

      {!glError && hud && hud.phase === 'playing' && touchActive && (
        <MobileTouchControls
          hud={hud}
          rotatedLandscape={rotatedLandscape}
          landscapeActive={landscapeActive}
          onToggleLandscape={() => void toggleLandscape()}
          onMove={(nx, ny, autoSprint) => engineRef.current?.setTouchMove(nx, ny, autoSprint)}
          onLook={(dx, dy) => engineRef.current?.applyTouchLook(dx, dy)}
          onFire={(held) => engineRef.current?.setTouchFire(held)}
          onToggleAds={() => engineRef.current?.toggleTouchAds()}
          onToggleAwmZoom={() => engineRef.current?.toggleAwmScopeZoom()}
          onToggleTacticalStance={() => engineRef.current?.toggleTouchTacticalStance()}
          onJump={() => engineRef.current?.triggerTouchJump()}
          onSlideOrCrouch={() => engineRef.current?.triggerTouchSlideOrCrouch()}
          onReload={() => engineRef.current?.triggerTouchReload()}
          onInteract={() => engineRef.current?.triggerTouchInteract()}
          onSecondary={() => engineRef.current?.triggerTouchSecondary()}
          onActionSkill={() => engineRef.current?.triggerActionSkill()}
          onTriggerJiahaoStrobe={() => engineRef.current?.triggerJiahaoStrobe()}
          onGrenade={() => engineRef.current?.triggerGrenade()}
          onGrapple={() => engineRef.current?.triggerGrapple()}
          onKick={() => engineRef.current?.triggerKick()}
          onInspect={() => engineRef.current?.triggerInspect()}
        />
      )}

      {!glError && hud && hud.phase !== 'title' && (
        <FpsHud
          hud={hud}
          theme={theme}
          touchActive={touchActive}
          onSelectSlot={handleHudSelectSlot}
          onInspect={handleHudInspect}
          onOpenInventory={handleHudOpenInventory}
          onTriggerNova={handleHudTriggerNova}
          onTriggerGrenade={handleHudTriggerGrenade}
          onTriggerGrapple={handleHudTriggerGrapple}
          onTossCoin={handleHudTossCoin}
          onTriggerDiscardSkill={handleHudTriggerDiscard}
          onRestartSpeedrun={handleHudRestartSpeedrun}
          onInteractTerminal={handleHudInteractTerminal}
          onToggleJiahaoAutoDragonStep={handleHudToggleJiahaoAutoDragonStep}
          onTriggerJiahaoEmote={handleHudTriggerJiahaoEmote}
          onTriggerJiahaoStrobe={handleHudTriggerJiahaoStrobe}
          onRequestLock={handleHudRequestLock}
          onPause={handleHudPause}
        />
      )}

      {!glError && hud && hud.phase === 'inventory' && (
        <InventoryModal
          hud={hud}
          theme={theme}
          onSelectSlot={(idx) => engineRef.current?.switchSlot(idx)}
          onSwapSlots={(a, b) => engineRef.current?.swapWeaponSlots(a, b)}
          onToggleSlotElement={(idx) => engineRef.current?.toggleSlotWeaponElement(idx)}
          onEnchantWeaponSlot={(slotIdx, enchantId) =>
            engineRef.current?.enchantWeaponSlot(slotIdx, enchantId)
          }
          onEquipFromBackpack={(bIdx, slot) => engineRef.current?.equipFromBackpack(bIdx, slot)}
          onSalvageFromBackpack={(bIdx) => engineRef.current?.salvageFromBackpack(bIdx)}
          onDropFromBackpack={(bIdx) => engineRef.current?.dropFromBackpack(bIdx)}
          onStowGroundLoot={(lootId) => engineRef.current?.stowGroundLootToBackpack(lootId)}
          onEquipGroundLootDirect={(lootId, slot) => engineRef.current?.equipGroundLootDirect(lootId, slot)}
          onSalvageGroundLoot={(lootId) => engineRef.current?.salvageGroundLootById(lootId)}
          onSelectKnifeSkin={(skin) => engineRef.current?.setKnifeSkin(skin)}
          onSelectGrenadeMod={(mod) => engineRef.current?.setGrenadeMod(mod)}
          onEquipChip={(chipId, slotIdx) => engineRef.current?.equipChipFromInventory(chipId, slotIdx)}
          onUnequipChip={(slotIdx) => engineRef.current?.unequipChipSlot(slotIdx)}
          onSalvageChip={(chipId) => engineRef.current?.salvageChip(chipId)}
          onLockWeaponToSecureCase={(bIdx) => engineRef.current?.lockWeaponToSecureCase(bIdx)}
          onLockChipToSecureCase={(chipId) => engineRef.current?.lockChipToSecureCase(chipId)}
          onUnlockSecureCase={() => engineRef.current?.unlockSecureCase()}
          onClose={() => engineRef.current?.setInventoryOpen(false)}
        />
      )}

      {!glError && hud && hud.phase === 'upgrade' && (
        <UpgradeModal
          waveCleared={hud.wave}
          gameMode={hud.gameMode}
          hunterId={hud.hunterId}
          customTitle={hud.upgradeTitle}
          choices={hud.upgradeChoices}
          theme={theme}
          onPick={(id) => engineRef.current?.applyUpgrade(id)}
        />
      )}

      {!glError && hud && (hud.phase === 'paused' || hud.phase === 'gameover' || hud.phase === 'victory') && (
        <EndPauseModal
          hud={hud}
          theme={theme}
          linework={linework}
          scanOn={scanOn}
          soundOn={soundOn}
          touchModePref={touchModePref}
          onCycleTouchMode={cycleTouchMode}
          graphicsPreset={graphicsPreset}
          resolutionScale={resolutionScale}
          aspectRatioMode={aspectRatioMode}
          msaaOn={msaaOn}
          impactFrameOn={impactFrameOn}
          jiahaoVoicesOn={jiahaoVoicesOn}
          sfxProfile={sfxProfile}
          jiahaoMissPenaltyMode={jiahaoMissPenaltyMode}
          killBroadcastOn={killBroadcastOn}
          fpsLimit={fpsLimit}
          showFps={showFps}
          onChangeGraphicsPreset={handleSelectGraphicsPreset}
          onChangeResolutionScale={handleSelectResolutionScale}
          onChangeAspectRatioMode={handleSelectAspectRatioMode}
          onToggleMsaa={toggleMsaa}
          onToggleImpactFrame={toggleImpactFrame}
          onToggleJiahaoVoices={toggleJiahaoVoices}
          onChangeSfxProfile={handleSelectSfxProfile}
          onChangeJiahaoMissPenaltyMode={handleSelectJiahaoMissPenaltyMode}
          onToggleKillBroadcast={toggleKillBroadcast}
          onChangeFpsLimit={handleSelectFpsLimit}
          onToggleShowFps={toggleShowFps}
          landscapeActive={landscapeActive}
          onToggleLandscape={() => void toggleLandscape()}
          onSelectGrenadeMod={(mod) => engineRef.current?.setGrenadeMod(mod)}
          onSelectKnifeSkin={(skin) => engineRef.current?.setKnifeSkin(skin)}
          onToggleRhythmMode={(en) => engineRef.current?.setRhythmMode(en)}
          onToggleBulletTime={(en) => engineRef.current?.setBulletTimeMode(en)}
          onToggleRecoilJump={(en) => engineRef.current?.setRecoilJumpEnabled(en)}
          onRebindKey={(act, code, slot) => engineRef.current?.rebindKey(act, code, slot)}
          onRebindJiahaoJetKey={(code, slot) => engineRef.current?.rebindJiahaoJetKey(code, slot)}
          onRebindJiahaoStrobeKey={(code, slot) => engineRef.current?.rebindJiahaoStrobeKey(code, slot)}
          onToggleMovementMode={(kind, enabled) => engineRef.current?.setMovementToggle(kind, enabled)}
          onChangeTacticalStanceMode={(mode) => engineRef.current?.setTacticalStanceMode(mode)}
          onToggleTacticalStanceTrigger={(toggle) => engineRef.current?.setTacticalStanceToggle(toggle)}
          onToggleLaserDefault={(en) => engineRef.current?.setLaserDefaultOn(en)}
          onToggleFlashlightDefault={(en) => engineRef.current?.setFlashlightDefaultOn(en)}
          onChangeFlashlightTuning={(p, c, r) => engineRef.current?.setFlashlightTuning(p, c, r)}
          onToggleStrobeEyeCare={(en) => engineRef.current?.setStrobeEyeCareMode(en)}
          onResetKeybinds={() => engineRef.current?.resetKeybinds()}
          onChangeCrosshairPrefs={(prefs) => engineRef.current?.setCrosshairPrefs(prefs)}
          onResetCrosshairPrefs={() => engineRef.current?.resetCrosshairPrefs()}
          onChangeSensitivity={(v) => engineRef.current?.setSensitivity(v)}
          onChangeAimPrefs={handleChangeAimPrefs}
          onResetAimPrefs={handleResetAimPrefs}
          onChangeMasterVolume={(v) => engineRef.current?.setMasterVolume(v)}
          onChangeMusicVolume={(v) => engineRef.current?.setMusicVolume(v)}
          onChangeMusicSelection={(sel) => engineRef.current?.setMusicSelection(sel)}
          onResume={() => engineRef.current?.setPaused(false)}
          onRestart={() => engineRef.current?.startNewRun()}
          onRestartSpeedrun={() => engineRef.current?.restartSpeedrun()}
          onRestartSpeedrunRush={() => engineRef.current?.restartSpeedrunRushFromStart()}
          onNextSpeedrunCourse={() => engineRef.current?.launchNextSpeedrunCourse()}
          onStartSpeedrunRush={() => engineRef.current?.startSpeedrunRush()}
          onContinueNextTier={() => engineRef.current?.continueNextWorldTier()}
          onRetryBoss={() => engineRef.current?.retryActiveBoss()}
          onRetryCampaignStage={() => engineRef.current?.retryCurrentCampaignStage()}
          onRestartCampaignFromStart={() => engineRef.current?.startCampaignRun(undefined, 0)}
          onBackTitle={() => engineRef.current?.returnToTitle()}
          onSaveSlot={(idx) => engineRef.current?.saveRunToSlot(idx) ?? false}
          onLoadSlot={(idx) => engineRef.current?.loadRunFromSlot(idx) ?? false}
          onToggleTheme={toggleTheme}
          onToggleLinework={toggleLinework}
          onToggleScan={toggleScan}
          onToggleSound={toggleSound}
        />
      )}
    </div>
  );
}

export default App;
