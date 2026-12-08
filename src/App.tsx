import { useEffect, useRef, useState } from 'react';
import { CodexModal } from './components/CodexModal';
import { EndPauseModal } from './components/EndPauseModal';
import { FpsHud } from './components/FpsHud';
import { InventoryModal } from './components/InventoryModal';
import { MobileTouchControls } from './components/MobileTouchControls';
import { TitleOverlay } from './components/TitleOverlay';
import { UpgradeModal } from './components/UpgradeModal';
import { FpsWebGLRenderer } from './engine/fpsWebglRenderer';
import { FpsGameEngine } from './game/fpsEngine';
import { renderOverlay2D } from './game/overlay2d';
import type { HudSnapshot, LineworkMode, ThemeMode } from './game/types';

export type TouchModePref = 'auto' | 'on' | 'off';

const TOUCH_MODE_STORAGE_KEY = 'kairos-fps-touch-mode-v1';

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

  const [theme, setTheme] = useState<ThemeMode>('mocha');
  const [linework, setLinework] = useState<LineworkMode>('comic');
  const [scanOn, setScanOn] = useState(false);
  const [soundOn, setSoundOn] = useState(true);
  const [touchModePref, setTouchModePref] = useState<TouchModePref>(loadTouchModePref);
  const [detectedTouch, setDetectedTouch] = useState<boolean>(detectCoarseTouchDevice);
  const [landscapeLocked, setLandscapeLocked] = useState(false);
  const [isPortraitViewport, setIsPortraitViewport] = useState<boolean>(detectPortraitViewport);
  const [virtualRotateCw, setVirtualRotateCw] = useState(false);
  const [codexOpen, setCodexOpen] = useState(false);
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [glError, setGlError] = useState<string | null>(null);

  const touchActive = touchModePref === 'on' ? true : touchModePref === 'off' ? false : detectedTouch;
  const rotatedLandscape = virtualRotateCw && isPortraitViewport;
  const landscapeActive = landscapeLocked || rotatedLandscape;

  const touchActiveRef = useRef(touchActive);
  touchActiveRef.current = touchActive;
  const landscapeActiveRef = useRef(landscapeActive);
  landscapeActiveRef.current = landscapeActive;
  const virtualRotateCwRef = useRef(virtualRotateCw);
  virtualRotateCwRef.current = virtualRotateCw;
  const landscapeReqSeqRef = useRef(0);

  useEffect(() => {
    const glCanvas = glCanvasRef.current;
    const hudCanvas = hudCanvasRef.current;
    if (!glCanvas || !hudCanvas) return;

    const engine = new FpsGameEngine((snap) => {
      setHud(snap);
    });
    engine.setTouchMode(touchActiveRef.current);
    engineRef.current = engine;

    let renderer: FpsWebGLRenderer | null = null;
    try {
      renderer = new FpsWebGLRenderer(glCanvas);
    } catch (err) {
      setGlError(err instanceof Error ? err.message : 'WebGL2 初始化失败');
      return () => {
        engine.sound.dispose();
        engineRef.current = null;
      };
    }

    const detachDom = engine.attachDom(glCanvas);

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

    // Single synchronized requestAnimationFrame loop:
    // engine.step(dt) -> WebGL2 render -> 2D comic overlay projection using exact viewProj!
    let rafId = 0;
    let lastTime = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      engine.step(dt);
      const frame = engine.getRenderState();
      const viewProj = renderer!.render(frame);
      renderOverlay2D(hudCanvas, frame, viewProj);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      detachAudioUnlock();
      window.removeEventListener('pointerdown', handleTouchDetect, true);
      detachDom();
      engine.sound.dispose();
      renderer?.destroy();
      engineRef.current = null;
    };
  }, []);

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
  const cycleTouchMode = () => {
    setTouchModePref((prev) => {
      const next: TouchModePref = prev === 'auto' ? 'on' : prev === 'on' ? 'off' : 'auto';
      saveTouchModePref(next);
      return next;
    });
  };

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
    >
      <canvas ref={glCanvasRef} className="fps-canvas-3d" />
      <canvas ref={hudCanvasRef} className="fps-canvas-2d" aria-hidden="true" />
      <div className="fps-scanlines" aria-hidden="true" />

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
          campaignBest={hud.campaignBest}
          selectedHunter={hud.hunterId}
          selectedGrenadeMod={hud.grenadeMod}
          selectedKnifeSkin={hud.knifeSkin}
          controlPrefs={hud.controlPrefs}
          crosshairPrefs={hud.crosshairPrefs}
          bestScore={hud.bestScore}
          leaderboard={hud.leaderboard}
          sensitivity={hud.sensitivity}
          masterVolume={hud.masterVolume}
          mayhemLevel={hud.mayhemLevel}
          dailySeed={hud.dailySeed}
          rhythmMode={hud.rhythmMode}
          bulletTimeMode={hud.bulletTimeMode}
          meta={hud.meta}
          theme={theme}
          linework={linework}
          soundOn={soundOn}
          onSelectGameMode={(mode) => engineRef.current?.setGameMode(mode)}
          onSelectArena={(arenaId) => engineRef.current?.setStartArena(arenaId)}
          onSelectTrainRoute={(routeId) => engineRef.current?.setTrainRoute(routeId)}
          onSelectSpeedrunCourse={(courseId) => engineRef.current?.setSpeedrunCourse(courseId)}
          onToggleSpeedrunRush={(en) => engineRef.current?.setSpeedrunRushEnabled(en)}
          onToggleCampaign={(en) => engineRef.current?.setCampaignEnabled(en)}
          onStartCampaign={() => {
            setCodexOpen(false);
            engineRef.current?.startCampaignRun();
          }}
          onSelectHunter={(id) => engineRef.current?.selectHunter(id)}
          onSelectGrenadeMod={(mod) => engineRef.current?.setGrenadeMod(mod)}
          onSelectKnifeSkin={(skin) => engineRef.current?.setKnifeSkin(skin)}
          onSetMayhemLevel={(lvl) => engineRef.current?.setMayhemLevel(lvl)}
          onToggleDailySeed={(en) => engineRef.current?.setDailySeedEnabled(en)}
          onToggleRhythmMode={(en) => engineRef.current?.setRhythmMode(en)}
          onToggleBulletTime={(en) => engineRef.current?.setBulletTimeMode(en)}
          onOpenCodex={() => setCodexOpen(true)}
          onRebindKey={(act, code) => engineRef.current?.rebindKey(act, code)}
          onToggleMovementMode={(kind, enabled) => engineRef.current?.setMovementToggle(kind, enabled)}
          onResetKeybinds={() => engineRef.current?.resetKeybinds()}
          onChangeCrosshairPrefs={(prefs) => engineRef.current?.setCrosshairPrefs(prefs)}
          onResetCrosshairPrefs={() => engineRef.current?.resetCrosshairPrefs()}
          onChangeSensitivity={(v) => engineRef.current?.setSensitivity(v)}
          onChangeMasterVolume={(v) => engineRef.current?.setMasterVolume(v)}
          onStart={() => {
            setCodexOpen(false);
            engineRef.current?.startNewRun();
          }}
          onToggleTheme={toggleTheme}
          onToggleLinework={toggleLinework}
          onToggleSound={toggleSound}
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
          onClose={() => setCodexOpen(false)}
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
          onJump={() => engineRef.current?.triggerTouchJump()}
          onSlideOrCrouch={() => engineRef.current?.triggerTouchSlideOrCrouch()}
          onReload={() => engineRef.current?.triggerTouchReload()}
          onInteract={() => engineRef.current?.triggerTouchInteract()}
          onSecondary={() => engineRef.current?.triggerTouchSecondary()}
          onActionSkill={() => engineRef.current?.triggerActionSkill()}
          onGrenade={() => engineRef.current?.triggerGrenade()}
          onGrapple={() => engineRef.current?.triggerGrapple()}
          onInspect={() => engineRef.current?.triggerInspect()}
        />
      )}

      {!glError && hud && hud.phase !== 'title' && (
        <FpsHud
          hud={hud}
          theme={theme}
          touchActive={touchActive}
          onSelectSlot={(idx) => engineRef.current?.switchSlot(idx)}
          onInspect={() => engineRef.current?.triggerInspect()}
          onOpenInventory={() => engineRef.current?.setInventoryOpen(true)}
          onTriggerNova={() => engineRef.current?.triggerActionSkill()}
          onTriggerGrenade={() => engineRef.current?.triggerGrenade()}
          onTriggerGrapple={() => engineRef.current?.triggerGrapple()}
          onTossCoin={() => engineRef.current?.tossVaultCoin()}
          onTriggerDiscardSkill={() => engineRef.current?.triggerDiscardSkill()}
          onRestartSpeedrun={() => engineRef.current?.restartSpeedrun()}
          onInteractTerminal={() => engineRef.current?.interactNearbyTerminal()}
          onRequestLock={() => engineRef.current?.requestPointerLock()}
          onPause={() => engineRef.current?.setPaused(true)}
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
          onClose={() => engineRef.current?.setInventoryOpen(false)}
        />
      )}

      {!glError && hud && hud.phase === 'upgrade' && (
        <UpgradeModal
          waveCleared={hud.wave}
          gameMode={hud.gameMode}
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
          landscapeActive={landscapeActive}
          onToggleLandscape={() => void toggleLandscape()}
          onSelectGrenadeMod={(mod) => engineRef.current?.setGrenadeMod(mod)}
          onSelectKnifeSkin={(skin) => engineRef.current?.setKnifeSkin(skin)}
          onToggleRhythmMode={(en) => engineRef.current?.setRhythmMode(en)}
          onToggleBulletTime={(en) => engineRef.current?.setBulletTimeMode(en)}
          onRebindKey={(act, code) => engineRef.current?.rebindKey(act, code)}
          onToggleMovementMode={(kind, enabled) => engineRef.current?.setMovementToggle(kind, enabled)}
          onResetKeybinds={() => engineRef.current?.resetKeybinds()}
          onChangeCrosshairPrefs={(prefs) => engineRef.current?.setCrosshairPrefs(prefs)}
          onResetCrosshairPrefs={() => engineRef.current?.resetCrosshairPrefs()}
          onChangeSensitivity={(v) => engineRef.current?.setSensitivity(v)}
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
          onRetryCampaignStage={() => engineRef.current?.retryCurrentCampaignStage()}
          onRestartCampaignFromStart={() => engineRef.current?.startCampaignRun()}
          onBackTitle={() => engineRef.current?.returnToTitle()}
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
