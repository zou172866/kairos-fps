import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react';
import { formatKeyCode } from '../game/keybinds';
import { DISCARD_SKILL_META, GRENADE_MOD_MAP, HUNTER_CLASSES, RARITY_TABLE } from '../game/lootGenerator';
import type { HudSnapshot } from '../game/types';

export interface MobileTouchControlsProps {
  hud: HudSnapshot;
  rotatedLandscape?: boolean;
  landscapeActive?: boolean;
  onToggleLandscape?: () => void;
  onMove: (nx: number, ny: number, autoSprint: boolean) => void;
  onLook: (dx: number, dy: number) => void;
  onFire: (held: boolean) => void;
  onToggleAds: () => void;
  onToggleAwmZoom: () => void;
  onToggleTacticalStance: () => void;
  onJump: () => void;
  onSlideOrCrouch: () => void;
  onReload: () => void;
  onInteract: () => void;
  onSecondary: () => void;
  onActionSkill: () => void;
  onTriggerJiahaoStrobe?: () => void;
  onGrenade: () => void;
  onGrapple: () => void;
  onKick?: () => void;
  onInspect?: () => void;
}

const JOY_RING_RADIUS = 56;
const JOY_MAX_TRAVEL = 44;

interface JoyVisualState {
  active: boolean;
  originX: number;
  originY: number;
  knobX: number;
  knobY: number;
  autoSprint: boolean;
}

function detectPortraitPhone(): boolean {
  if (typeof window === 'undefined') return false;
  return window.innerHeight > window.innerWidth && window.innerWidth <= 560;
}

export function MobileTouchControls({
  hud,
  rotatedLandscape = false,
  landscapeActive = false,
  onToggleLandscape,
  onMove,
  onLook,
  onFire,
  onToggleAds,
  onToggleAwmZoom,
  onToggleTacticalStance,
  onJump,
  onSlideOrCrouch,
  onReload,
  onInteract,
  onSecondary,
  onActionSkill,
  onTriggerJiahaoStrobe,
  onGrenade,
  onGrapple,
  onKick,
  onInspect,
}: MobileTouchControlsProps) {
  const [joyVisual, setJoyVisual] = useState<JoyVisualState>({
    active: false,
    originX: 0,
    originY: 0,
    knobX: 0,
    knobY: 0,
    autoSprint: false,
  });
  const [fireActive, setFireActive] = useState(false);
  const [isPortraitPhone, setIsPortraitPhone] = useState<boolean>(detectPortraitPhone);
  const [portraitHintDismissed, setPortraitHintDismissed] = useState(false);

  const joyPointerIdRef = useRef<number | null>(null);
  const joyOriginLocalRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const lookPointerIdRef = useRef<number | null>(null);
  const lookLastRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const firePointerIdRef = useRef<number | null>(null);
  const fireLastRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const onMoveRef = useRef(onMove);
  const onFireRef = useRef(onFire);
  onMoveRef.current = onMove;
  onFireRef.current = onFire;

  // Release any held touch inputs if controls unmount mid-gesture
  useEffect(() => {
    return () => {
      onMoveRef.current(0, 0, false);
      onFireRef.current(false);
    };
  }, []);

  // Reset active touch gestures cleanly if CSS virtual rotation flips mid-touch
  useEffect(() => {
    joyPointerIdRef.current = null;
    lookPointerIdRef.current = null;
    firePointerIdRef.current = null;
    setFireActive(false);
    setJoyVisual((prev) => ({
      ...prev,
      active: false,
      knobX: 0,
      knobY: 0,
      autoSprint: false,
    }));
    onMoveRef.current(0, 0, false);
    onFireRef.current(false);
  }, [rotatedLandscape]);

  const getLocalPoint = (e: ReactPointerEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rotatedLandscape) {
      return {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
        w: rect.width,
        h: rect.height,
      };
    }
    return {
      x: e.clientY - rect.top,
      y: rect.right - e.clientX,
      w: rect.height,
      h: rect.width,
    };
  };

  const getLocalDelta = (dxScreen: number, dyScreen: number) => {
    if (!rotatedLandscape) {
      return { dx: dxScreen, dy: dyScreen };
    }
    return { dx: dyScreen, dy: -dxScreen };
  };

  // Track portrait phone orientation for optional dismissible hint
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleResize = () => {
      setIsPortraitPhone(detectPortraitPhone());
    };
    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleResize);
    };
  }, []);

  // ---------------- Left Floating Virtual Joystick ----------------
  const handleJoyDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (joyPointerIdRef.current !== null) return;
    e.preventDefault();
    e.stopPropagation();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore synthetic pointer events
    }
    const pt = getLocalPoint(e);
    const localX = Math.max(
      JOY_RING_RADIUS + 8,
      Math.min(pt.w - JOY_RING_RADIUS - 8, pt.x)
    );
    const localY = Math.max(
      JOY_RING_RADIUS + 8,
      Math.min(pt.h - JOY_RING_RADIUS - 8, pt.y)
    );
    joyPointerIdRef.current = e.pointerId;
    joyOriginLocalRef.current = { x: localX, y: localY };
    setJoyVisual({
      active: true,
      originX: localX,
      originY: localY,
      knobX: 0,
      knobY: 0,
      autoSprint: false,
    });
    onMove(0, 0, false);
  };

  const handleJoyMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerId !== joyPointerIdRef.current) return;
    e.preventDefault();
    e.stopPropagation();
    const pt = getLocalPoint(e);
    const rawDx = pt.x - joyOriginLocalRef.current.x;
    const rawDy = pt.y - joyOriginLocalRef.current.y;
    const dist = Math.hypot(rawDx, rawDy);
    const scale = dist > JOY_MAX_TRAVEL ? JOY_MAX_TRAVEL / dist : 1;
    const knobX = rawDx * scale;
    const knobY = rawDy * scale;
    const nx = knobX / JOY_MAX_TRAVEL;
    const ny = -knobY / JOY_MAX_TRAVEL;
    const autoSprint = ny > 0.78;
    setJoyVisual((prev) => ({
      ...prev,
      knobX,
      knobY,
      autoSprint,
    }));
    onMove(nx, ny, autoSprint);
  };

  const releaseJoy = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerId !== joyPointerIdRef.current) return;
    joyPointerIdRef.current = null;
    setJoyVisual((prev) => ({
      ...prev,
      active: false,
      knobX: 0,
      knobY: 0,
      autoSprint: false,
    }));
    onMove(0, 0, false);
  };

  // ---------------- Right 360° Touch Look Pad ----------------
  const handleLookDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (lookPointerIdRef.current !== null) return;
    e.preventDefault();
    e.stopPropagation();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore synthetic pointer events
    }
    lookPointerIdRef.current = e.pointerId;
    lookLastRef.current = { x: e.clientX, y: e.clientY };
  };

  const handleLookMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerId !== lookPointerIdRef.current) return;
    e.preventDefault();
    e.stopPropagation();
    const dxScreen = e.clientX - lookLastRef.current.x;
    const dyScreen = e.clientY - lookLastRef.current.y;
    lookLastRef.current = { x: e.clientX, y: e.clientY };
    if (dxScreen !== 0 || dyScreen !== 0) {
      const { dx, dy } = getLocalDelta(dxScreen, dyScreen);
      onLook(dx, dy);
    }
  };

  const releaseLook = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerId !== lookPointerIdRef.current) return;
    lookPointerIdRef.current = null;
  };

  // ---------------- Big Fire-and-Aim Button ----------------
  const handleFireDown = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (firePointerIdRef.current !== null) return;
    e.preventDefault();
    e.stopPropagation();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore synthetic pointer events
    }
    firePointerIdRef.current = e.pointerId;
    fireLastRef.current = { x: e.clientX, y: e.clientY };
    setFireActive(true);
    onFire(true);
  };

  const handleFireMove = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (e.pointerId !== firePointerIdRef.current) return;
    e.preventDefault();
    e.stopPropagation();
    const dxScreen = e.clientX - fireLastRef.current.x;
    const dyScreen = e.clientY - fireLastRef.current.y;
    fireLastRef.current = { x: e.clientX, y: e.clientY };
    if (dxScreen !== 0 || dyScreen !== 0) {
      const { dx, dy } = getLocalDelta(dxScreen, dyScreen);
      onLook(dx, dy);
    }
  };

  const releaseFire = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (e.pointerId !== firePointerIdRef.current) return;
    firePointerIdRef.current = null;
    setFireActive(false);
    onFire(false);
  };

  // Instant zero-latency tap helper for single-action touch buttons
  const bindInstantTap = (action: () => void) => ({
    onPointerDown: (e: ReactPointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      e.stopPropagation();
      action();
    },
  });

  const hunterDef = HUNTER_CLASSES.find((h) => h.id === hud.hunterId) ?? HUNTER_CLASSES[0];
  const isJiahao = hud.hunterId === 'jiahao';
  const hasActiveC4 = hud.activeC4Count > 0;
  const grenadeDef = GRENADE_MOD_MAP[hud.grenadeMod];
  const isSpeedrun = hud.gameMode === 'speedrun';
  const discardMeta =
    isSpeedrun && hud.activeDiscardSkill ? DISCARD_SKILL_META[hud.activeDiscardSkill] : null;
  const isSlidingOrCrouch =
    hud.stance === 'slide' || hud.stance === 'slidejump' || hud.stance === 'crouch' || hud.isProne;

  // Contextual interact/pickup pill (hidden for Jiahao since AWM is locked and E triggers Jet Boost)
  const interactTarget = isJiahao
    ? null
    : hud.inspectedLoot
      ? {
          label: '✋ 捡枪',
          accent: RARITY_TABLE[hud.inspectedLoot.rarity].hex,
          aria: '拾取并替换地面武器',
        }
      : hud.nearbyTerminal
        ? {
            label: '✋ 互动',
            accent: hud.nearbyTerminal.accentHex,
            aria: `互动：${hud.nearbyTerminal.title}`,
          }
        : null;

  // Secondary tactical button adapts to Speedrun Discard Skill / Jiahao Terminal / Salvage / Coin Toss (Coin hidden for Jiahao)
  const secondaryConfig = isJiahao
    ? hud.nearbyTerminal
      ? {
          keyTag: 'X',
          label: '互动',
          ready: true,
          accent: hud.nearbyTerminal.accentHex,
          aria: `互动：${hud.nearbyTerminal.title}`,
        }
      : hud.inspectedLoot
        ? {
            keyTag: 'X',
            label: '拆解',
            ready: true,
            accent: '#FFB900',
            aria: '拆解地面战利品回盾并获得碎片',
          }
        : null
    : isSpeedrun
      ? {
          keyTag: 'X',
          label: discardMeta ? '弃枪' : '身法',
          ready: Boolean(discardMeta),
          accent: discardMeta ? discardMeta.hex : 'var(--bl-text-muted)',
          aria: discardMeta ? `弃枪技能：${discardMeta.name}` : '弃枪技能',
        }
      : hud.inspectedLoot
        ? {
            keyTag: 'X',
            label: '拆解',
            ready: true,
            accent: '#FFB900',
            aria: '拆解地面战利品回盾并获得碎片',
          }
        : {
            keyTag: 'T',
            label: hud.coinCharges > 0 ? `币×${hud.coinCharges}` : '金币',
            ready: hud.coinCharges > 0,
            accent: '#FFB900',
            aria: '抛掷秘藏金币',
          };

  return (
    <>
      {/* Background Touch Zones (z-index: 18 — below HUD buttons at z=20 so top/bottom HUD taps stay crisp) */}
      <div className="touch-zones-layer" aria-hidden="false">
        <div
          className="touch-zone-left"
          onPointerDown={handleJoyDown}
          onPointerMove={handleJoyMove}
          onPointerUp={releaseJoy}
          onPointerCancel={releaseJoy}
          onLostPointerCapture={releaseJoy}
        >
          <div
            className={`touch-joy-base ${joyVisual.active ? 'is-active' : ''} ${joyVisual.autoSprint ? 'is-sprint' : ''}`}
            style={
              joyVisual.active
                ? {
                    left: `${joyVisual.originX}px`,
                    top: `${joyVisual.originY}px`,
                    bottom: 'auto',
                    transform: 'translate(-50%, -50%)',
                  }
                : undefined
            }
          >
            {joyVisual.autoSprint && (
              <span className="touch-joy-sprint-badge" aria-hidden="true">
                ⚡
              </span>
            )}
            <div
              className="touch-joy-knob"
              style={{
                transform: `translate3d(${joyVisual.knobX}px, ${joyVisual.knobY}px, 0)`,
              }}
            />
          </div>
        </div>

        <div
          className="touch-zone-look"
          onPointerDown={handleLookDown}
          onPointerMove={handleLookMove}
          onPointerUp={releaseLook}
          onPointerCancel={releaseLook}
          onLostPointerCapture={releaseLook}
        />
      </div>

      {/* Foreground Tactile Controls (z-index: 22 — clear of center reticle, bottom-center ammo & top-right pause) */}
      <div className="touch-controls-layer">
        {isPortraitPhone && !rotatedLandscape && !portraitHintDismissed && (
          <div className="touch-portrait-pill" role="region" aria-label="横屏快捷切换">
            <button
              type="button"
              className="touch-portrait-action"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={() => onToggleLandscape?.()}
            >
              <span>📱 {landscapeActive ? '退出横屏' : '一键横屏'}</span>
            </button>
            <button
              type="button"
              className="touch-portrait-dismiss"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={() => setPortraitHintDismissed(true)}
              aria-label="关闭横屏提示"
            >
              ✕
            </button>
          </div>
        )}

        {/* Compact Right-Edge Tactical Strip (Q Skill / G Grenade / V Grapple / X or T Secondary; Jiahao: V 喷气 + G C4/引爆) */}
        <div className="touch-tactical-strip">
          {isJiahao ? (
            <>
              <button
                type="button"
                className={`touch-btn is-tac ${
                  hud.actionSkillActive
                    ? 'is-active-glow'
                    : hud.novaReadyPct >= 100
                      ? 'is-ready'
                      : 'is-cooling'
                }`}
                style={{ '--btn-accent': '#22E58A' } as CSSProperties}
                aria-label="动力喷气（击杀立刻刷新）"
                {...bindInstantTap(onInteract)}
              >
                <span className="touch-btn-k">{formatKeyCode(hud.controlPrefs.jiahaoJetKey)}</span>
                <span className="touch-btn-l bl-tabular">
                  {hud.novaReadyPct >= 100 ? '喷气' : `${hud.novaReadyPct}%`}
                </span>
              </button>
              <button
                type="button"
                className={`touch-btn is-tac ${
                  hud.jiahaoStrobeActive
                    ? 'is-active-glow'
                    : hud.jiahaoStrobeReadyPct >= 100
                      ? 'is-ready'
                      : 'is-cooling'
                }`}
                style={{ '--btn-accent': '#7DF4FF' } as CSSProperties}
                aria-label="枪械爆闪（CD 6 秒 · 击杀重置）"
                {...bindInstantTap(() => onTriggerJiahaoStrobe?.())}
              >
                <span className="touch-btn-k">{formatKeyCode(hud.controlPrefs.jiahaoStrobeKey)}</span>
                <span className="touch-btn-l bl-tabular">
                  {hud.jiahaoStrobeActive
                    ? `${hud.jiahaoStrobeDurationLeft.toFixed(1)}s`
                    : hud.jiahaoStrobeReadyPct >= 100
                      ? '爆闪'
                      : `${hud.jiahaoStrobeReadyPct}%`}
                </span>
              </button>
            </>
          ) : (
            <button
              type="button"
              className={`touch-btn is-tac ${
                hud.actionSkillActive
                  ? 'is-active-glow'
                  : hud.novaReadyPct >= 100
                    ? 'is-ready'
                    : 'is-cooling'
              }`}
              style={{ '--btn-accent': hunterDef.accentHex } as CSSProperties}
              aria-label={`专属大招：${hud.actionSkillName}`}
              {...bindInstantTap(onActionSkill)}
            >
              <span className="touch-btn-k">Q</span>
              <span className="touch-btn-l bl-tabular">
                {hud.actionSkillActive
                  ? `${hud.actionSkillTimeLeft.toFixed(0)}s`
                  : hud.novaReadyPct >= 100
                    ? '大招'
                    : `${hud.novaReadyPct}%`}
              </span>
            </button>
          )}

          {isJiahao ? (
            <button
              type="button"
              className={`touch-btn is-tac ${
                hasActiveC4
                  ? 'is-active-glow is-c4-detonate'
                  : hud.grenadeReadyPct >= 100
                    ? 'is-ready'
                    : 'is-cooling'
              }`}
              style={{ '--btn-accent': hasActiveC4 ? '#FF3B1F' : '#FF6A2B' } as CSSProperties}
              aria-label={hasActiveC4 ? '遥控引爆磁吸 C4' : '投掷磁吸 C4'}
              {...bindInstantTap(onGrenade)}
            >
              <span className="touch-btn-k">G</span>
              <span className="touch-btn-l bl-tabular">
                {hasActiveC4 ? '引爆' : hud.grenadeReadyPct >= 100 ? 'C4' : `${hud.grenadeReadyPct}%`}
              </span>
            </button>
          ) : (
            <button
              type="button"
              className={`touch-btn is-tac ${hud.grenadeReadyPct >= 100 ? 'is-ready' : 'is-cooling'}`}
              style={{ '--btn-accent': grenadeDef.accentHex } as CSSProperties}
              aria-label="投掷战术手雷"
              {...bindInstantTap(onGrenade)}
            >
              <span className="touch-btn-k">G</span>
              <span className="touch-btn-l bl-tabular">
                {hud.grenadeReadyPct >= 100 ? '手雷' : `${hud.grenadeReadyPct}%`}
              </span>
            </button>
          )}

          {!isJiahao && (
            <button
              type="button"
              className={`touch-btn is-tac ${hud.grappleReadyPct >= 100 ? 'is-ready' : 'is-cooling'}`}
              style={{ '--btn-accent': 'var(--bl-echo)' } as CSSProperties}
              aria-label="发射高空飞索"
              {...bindInstantTap(onGrapple)}
            >
              <span className="touch-btn-k">V</span>
              <span className="touch-btn-l bl-tabular">
                {hud.grappleReadyPct >= 100 ? '飞索' : `${hud.grappleReadyPct}%`}
              </span>
            </button>
          )}

          {onKick && (
            <button
              type="button"
              className={`touch-btn is-tac ${hud.kickReadyPct >= 100 ? 'is-ready' : 'is-cooling'}`}
              style={{ '--btn-accent': '#FFB900' } as CSSProperties}
              aria-label="秘藏飞踢（踹飞敌人、踹金币或踹反敌弹）"
              {...bindInstantTap(onKick)}
            >
              <span className="touch-btn-k">K</span>
              <span className="touch-btn-l bl-tabular">
                {hud.kickReadyPct >= 100 ? '飞踢' : `${hud.kickReadyPct}%`}
              </span>
            </button>
          )}

          {secondaryConfig && (
            <button
              type="button"
              className={`touch-btn is-tac ${secondaryConfig.ready ? 'is-ready' : 'is-cooling'}`}
              style={{ '--btn-accent': secondaryConfig.accent } as CSSProperties}
              aria-label={secondaryConfig.aria}
              {...bindInstantTap(onSecondary)}
            >
              <span className="touch-btn-k">{secondaryConfig.keyTag}</span>
              <span className="touch-btn-l bl-tabular">{secondaryConfig.label}</span>
            </button>
          )}

          {onInspect && (
            <button
              type="button"
              className={`touch-btn is-inspect ${hud.inspectBanner ? 'is-chaining' : ''}`}
              aria-label="武器与近战刀炫技检视"
              {...bindInstantTap(onInspect)}
            >
              <span className="touch-inspect-label">✨ 检视</span>
            </button>
          )}
        </div>

        {/* Right-Thumb Ergonomic Action Cluster */}
        <div className="touch-action-cluster">
          {interactTarget && (
            <button
              type="button"
              className="touch-interact-pill"
              style={{ '--interact-accent': interactTarget.accent } as CSSProperties}
              aria-label={interactTarget.aria}
              {...bindInstantTap(onInteract)}
            >
              {interactTarget.label}
            </button>
          )}

          <div className="touch-cluster-grid">
            {/* Upper Row: Reload (left; hidden spacer for Jiahao outside speedrun) + Jump (right above Fire) */}
            {isJiahao && !isSpeedrun ? (
              <div className="touch-reload-spacer" aria-hidden="true" />
            ) : (
              <button
                type="button"
                className={`touch-btn is-reload ${!isJiahao && hud.reloading ? 'is-perfect-window' : ''}`}
                aria-label={isJiahao ? '重开本关' : hud.reloading ? '完美主动换弹' : '换弹'}
                {...bindInstantTap(onReload)}
              >
                <span className="touch-btn-main">
                  {isJiahao ? '重开' : hud.reloading ? '⚡完美' : '换弹'}
                </span>
              </button>
            )}

            <button
              type="button"
              className={`touch-btn is-jump ${hud.doubleJumpReady ? 'has-double' : ''}`}
              aria-label="跳跃与二段跳"
              {...bindInstantTap(onJump)}
            >
              <span className="touch-btn-main">跳</span>
              {hud.doubleJumpReady && <span className="touch-btn-sub">↑2</span>}
            </button>

            {/* Lower-Left Column: ADS + Tactical Stance + Slide stacked ergonomically to left of Fire */}
            <div className="touch-left-subcol">
              <button
                type="button"
                className={`touch-btn is-ads ${hud.adsActive ? 'is-on' : ''}`}
                aria-label={hud.isKnifeActive ? '近战重斩' : '切换瞄准镜'}
                aria-pressed={hud.adsActive}
                {...bindInstantTap(onToggleAds)}
              >
                <span className="touch-btn-main">{hud.isKnifeActive ? '重斩' : '瞄准'}</span>
              </button>

              {!hud.isKnifeActive && isJiahao && hud.adsActive && (
                <button
                  type="button"
                  className={`touch-btn is-tactical ${hud.awmScopeZoom === 7 ? 'is-on' : ''}`}
                  aria-label="切换 3/7 倍镜"
                  aria-pressed={hud.awmScopeZoom === 7}
                  {...bindInstantTap(onToggleAwmZoom)}
                >
                  <span className="touch-btn-main">{hud.awmScopeZoom}×</span>
                </button>
              )}

              {!hud.isKnifeActive && (
                <button
                  type="button"
                  className={`touch-btn is-tactical ${hud.tacticalStanceActive ? 'is-on' : ''}`}
                  aria-label="切换战术据枪"
                  aria-pressed={hud.tacticalStanceActive}
                  {...bindInstantTap(onToggleTacticalStance)}
                >
                  <span className="touch-btn-main">据枪</span>
                </button>
              )}

              <button
                type="button"
                className={`touch-btn is-slide ${isSlidingOrCrouch ? 'is-on' : ''}`}
                aria-label="滑铲或蹲伏"
                {...bindInstantTap(onSlideOrCrouch)}
              >
                <span className="touch-btn-main">滑铲</span>
              </button>
            </div>

            {/* Lower-Right Primary: Big Fire-and-Aim Button (74×74px) */}
            <button
              type="button"
              className={`touch-btn is-fire ${fireActive ? 'is-firing' : ''}`}
              aria-label={hud.isKnifeActive ? '近战挥砍' : '开火并拖动瞄准'}
              onPointerDown={handleFireDown}
              onPointerMove={handleFireMove}
              onPointerUp={releaseFire}
              onPointerCancel={releaseFire}
              onLostPointerCapture={releaseFire}
            >
              <span className="touch-fire-label">{hud.isKnifeActive ? '挥斩' : '开火'}</span>
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
