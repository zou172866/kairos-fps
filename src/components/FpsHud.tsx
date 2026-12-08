import { memo, type CSSProperties } from 'react';
import { KNIFE_SKIN_MAP } from '../engine/knifeGeometry';
import { formatKeyCode } from '../game/keybinds';
import {
  DISCARD_SKILL_META,
  ELEMENT_TABLE,
  formatDurationClock,
  GRENADE_MOD_MAP,
  HUNTER_CLASSES,
  MAYHEM_LEVELS,
  RARITY_TABLE,
  SPEEDRUN_COURSE_MAP,
  TRAIN_ROUTE_MAP,
} from '../game/lootGenerator';
import type { HudSnapshot, ThemeMode } from '../game/types';

interface FpsHudProps {
  hud: HudSnapshot;
  theme: ThemeMode;
  touchActive?: boolean;
  onSelectSlot: (idx: number) => void;
  onInspect?: () => void;
  onOpenInventory: () => void;
  onTriggerNova: () => void;
  onTriggerGrenade: () => void;
  onTriggerGrapple: () => void;
  onTossCoin: () => void;
  onTriggerDiscardSkill: () => void;
  onRestartSpeedrun: () => void;
  onInteractTerminal: () => void;
  onRequestLock: () => void;
  onPause: () => void;
}

export const FpsHud = memo(function FpsHud({
  hud,
  theme,
  touchActive = false,
  onSelectSlot,
  onInspect,
  onOpenInventory,
  onTriggerNova,
  onTriggerGrenade,
  onTriggerGrapple,
  onTossCoin,
  onTriggerDiscardSkill,
  onRestartSpeedrun,
  onInteractTerminal,
  onRequestLock,
  onPause,
}: FpsHudProps) {
  if (hud.phase === 'inventory' || hud.phase === 'victory') {
    return null;
  }

  const shieldPct = Math.max(0, Math.min(100, Math.round((hud.shield / Math.max(1, hud.maxShield)) * 100)));
  const hpPct = Math.max(0, Math.min(100, Math.round((hud.hp / Math.max(1, hud.maxHp)) * 100)));
  const heldGun = !hud.isKnifeActive ? (hud.weapons[hud.activeSlot] ?? null) : null;
  const isJiahao = hud.hunterId === 'jiahao';
  const isAwmHeld = Boolean(heldGun?.isAwm);
  const jetReady = hud.novaReadyPct >= 100;
  const c4Ready = hud.grenadeReadyPct >= 100;
  const hasActiveC4 = hud.activeC4Count > 0;
  const hunterDef = HUNTER_CLASSES.find((h) => h.id === hud.hunterId) ?? HUNTER_CLASSES[0];
  const grenadeDef = GRENADE_MOD_MAP[hud.grenadeMod];
  const knifeMeta = KNIFE_SKIN_MAP[hud.knifeSkin];
  const knifeRarity = RARITY_TABLE[knifeMeta.rarity];
  const knifeCol = theme === 'light' ? knifeRarity.lightHex : knifeMeta.accentHex;
  const kb = hud.controlPrefs.keybinds;
  const kSprint = formatKeyCode(kb.sprint);
  const kReload = formatKeyCode(kb.reload);
  const kInteract = formatKeyCode(kb.interact);
  const kSalvage = formatKeyCode(kb.salvage);
  const kNova = formatKeyCode(kb.nova);
  const kGrenade = formatKeyCode(kb.grenade);
  const kGrapple = formatKeyCode(kb.grapple);
  const kCoin = formatKeyCode(kb.tossCoin);
  const kInv = formatKeyCode(kb.inventory);
  const kInspect = formatKeyCode(kb.inspect);
  const slotLabels = [
    formatKeyCode(kb.slot1),
    formatKeyCode(kb.slot2),
    formatKeyCode(kb.slot3),
    formatKeyCode(kb.slot4),
  ];

  const skillBarPct = hud.actionSkillActive
    ? Math.max(0, Math.min(100, (hud.actionSkillTimeLeft / Math.max(0.1, hud.actionSkillDuration)) * 100))
    : hud.novaReadyPct;

  const showRipperHeat = heldGun?.manufacturer === 'ripper' && hud.ripperHeat > 0.05;
  const showOrderCharge = heldGun?.manufacturer === 'order' && hud.orderCharge > 0.05;
  const showAnarchy = hud.anarchyStacks > 0;
  const showPerfectReload = hud.perfectReloadBuff;
  const hasWeaponTelemetry = showRipperHeat || showOrderCharge || showAnarchy || showPerfectReload;
  const pointerUnlocked = hud.phase === 'playing' && !hud.pointerLocked && !touchActive;
  const showBanner = Boolean(hud.bannerText && !hud.ffylActive);
  const hasWaveObjective = hud.gameMode === 'arena' && hud.waveMode !== 'exterminate';
  const hasUrgentTopAlerts =
    hasWaveObjective ||
    hud.goblinActive ||
    hud.lowGravPulseActive ||
    hud.vaultPortalActive;
  const showContractPill = !showBanner && Boolean(hud.waveContract && !hud.waveContract.completed);
  const hasTopSubRow = !pointerUnlocked && (hasUrgentTopAlerts || showBanner || showContractPill);
  const mayhemBadge = hud.mayhemLevel > 0 ? (MAYHEM_LEVELS[hud.mayhemLevel]?.badge ?? `M${hud.mayhemLevel}`) : null;
  const isCitadel = hud.arenaId === 'citadel';
  const speedrunCourse = SPEEDRUN_COURSE_MAP[hud.speedrunCourseId];
  const trainRouteMeta = TRAIN_ROUTE_MAP[hud.trainRouteId];
  const discardSkillMeta =
    hud.gameMode === 'speedrun' && hud.activeDiscardSkill
      ? DISCARD_SKILL_META[hud.activeDiscardSkill]
      : null;

  // Active slot minimalist visual color (element color bar + rarity dot only, ZERO weapon specs)
  const activeBarColor = hud.isKnifeActive
    ? knifeCol
    : isAwmHeld
      ? '#22E58A'
      : heldGun
        ? (heldGun.element === 'kinetic' ? 'var(--bl-text-sec)' : ELEMENT_TABLE[heldGun.element].hex)
        : 'var(--bl-echo)';
  const isInfinityGun = heldGun?.legendaryId === 'infinity';

  const renderMinimalLootPill = () => {
    const loot = hud.inspectedLoot;
    if (!loot) return null;
    const rar = RARITY_TABLE[loot.rarity];
    const col = theme === 'light' ? rar.lightHex : rar.hex;
    return (
      <div
        className="loot-mini-pill bl-tabular"
        style={{ '--loot-color': col } as CSSProperties}
        role="status"
      >
        <span className="loot-mini-dot" />
        <span style={{ color: col, fontWeight: 900 }}>{rar.name}战利品</span>
        <span className="loot-mini-sep">·</span>
        {isJiahao ? (
          touchActive ? (
            <span>AWM 锁死 · 点击右侧 拆解</span>
          ) : (
            <>
              <span style={{ color: '#22E58A', fontWeight: 900 }}>AWM 锁死</span>
              <span><strong className="kbd-tag">[{kSalvage}]</strong> 拆解</span>
              <span><strong className="kbd-tag">[{kInv}]</strong> 背包详查</span>
            </>
          )
        ) : touchActive ? (
          <span>点击右侧 捡枪 / 拆解</span>
        ) : (
          <>
            <span><strong className="kbd-tag">[{kInteract}]</strong> 替换</span>
            <span><strong className="kbd-tag">[{kSalvage}]</strong> 拆解</span>
            <span><strong className="kbd-tag">[{kInv}]</strong> 背包详查</span>
          </>
        )}
      </div>
    );
  };

  const renderTerminalPrompt = () => {
    const term = hud.nearbyTerminal;
    if (!term || hud.inspectedLoot) return null;
    const icon =
      term.kind === 'portal'
        ? '🌀'
        : term.kind === 'slot'
          ? '🎰'
          : term.kind === 'forge'
            ? '⚒'
            : '⛩';
    return (
      <button
        type="button"
        className="bl-card-wrap terminal-prompt-float"
        onClick={onInteractTerminal}
      >
        <div className="bl-card">
          <div className="bl-card-inner">
            <div className="bl-rarity-strip" style={{ '--card-strip-color': term.accentHex } as CSSProperties} />
            <div className="terminal-prompt-inner">
              <div className="terminal-prompt-head">
                <div style={{ display: 'flex', alignItems: 'center', gap: 7, minWidth: 0 }}>
                  <span style={{ fontSize: 15 }} aria-hidden="true">{icon}</span>
                  <span style={{ fontSize: 13.5, fontWeight: 900, color: term.accentHex }}>
                    {term.title}
                  </span>
                </div>
                <div className="loot-action-pills">
                  {term.costLabel && (
                    <span className={`bl-tag bl-tabular ${term.canAfford ? 'is-armor' : 'is-flesh'}`}>
                      {term.costLabel}
                    </span>
                  )}
                  <span className={`bl-tag ${term.canAfford ? 'is-ok' : ''}`}>
                    按 [{isJiahao ? kSalvage : kInteract}] 立即互动
                  </span>
                </div>
              </div>
              <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--bl-text-sec)', textAlign: 'left' }}>
                {term.subtitle}
              </div>
            </div>
          </div>
        </div>
      </button>
    );
  };

  const renderInspectBanner = () => {
    const info = hud.inspectBanner;
    if (!info || hud.ffylActive || pointerUnlocked) return null;
    const chain = info.chainCount ?? 0;
    const line2Text = info.redText || info.subtitle;
    const isRedLine = Boolean(info.redText);
    return (
      <div
        key={info.title}
        className="inspect-banner bl-tabular"
        style={{ '--inspect-color': info.color } as CSSProperties}
        role="status"
      >
        <div className="inspect-banner-head">
          <span className="inspect-banner-title" style={{ color: info.color }}>
            ✨ {info.title}
          </span>
          {chain > 0 && (
            <span className="inspect-chain-pill">连招 ×{chain + 1}</span>
          )}
          {!touchActive && (
            <span className="inspect-key-tag">[{kInspect}]</span>
          )}
        </div>
        <div
          className={`inspect-banner-line2 ${isRedLine ? 'is-red' : ''}`}
          title={line2Text}
        >
          {line2Text}
        </div>
      </div>
    );
  };

  return (
    <>
      {hud.ffylActive && (
        <>
          <div className="ffyl-vignette" aria-hidden="true" />
          <div className="ffyl-banner" role="alert">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span style={{ fontSize: 18, fontWeight: 900, color: 'var(--bl-flesh)' }}>
                ⚠ 殊死一搏 · FIGHT FOR YOUR LIFE!
              </span>
              <span className="ffyl-decay-pill bl-tabular">
                本波第 {Math.max(1, hud.waveFfylCount)} 次倒地 · 时限 {hud.ffylMaxTime.toFixed(1)}s
              </span>
            </div>
            <div className="bl-tabular" style={{ fontSize: 12.5, fontWeight: 700 }}>
              本波第 {Math.max(1, hud.waveFfylCount)} 次倒地 · 倒地时间逐次递减，击杀任意敌人反杀复活！（剩余 {hud.ffylTimeLeft.toFixed(1)}s）
            </div>
            <div className="bl-track">
              <div
                className="bl-fill is-flesh"
                style={{ width: `${Math.max(0, (hud.ffylTimeLeft / Math.max(0.1, hud.ffylMaxTime)) * 100)}%` }}
              />
            </div>
          </div>
        </>
      )}

      {hud.jiahaoFootC4Timer > 0 && (
        <div className="jiahao-foot-c4-alert bl-tabular" role="alert" aria-live="assertive">
          <div className="jiahao-foot-c4-text">
            ⚠ 空枪脚底 C4 · {hud.jiahaoFootC4Timer.toFixed(2)}s · 不可逃生
          </div>
          <div className="jiahao-foot-c4-track" aria-hidden="true">
            <div
              className="jiahao-foot-c4-fill"
              style={{ width: `${Math.max(0, Math.min(100, (hud.jiahaoFootC4Timer / 0.6) * 100))}%` }}
            />
          </div>
        </div>
      )}

      {pointerUnlocked && (
        <div
          className={`lock-prompt-scrim ${hud.ffylActive ? 'is-below-ffyl' : ''}`}
          role="dialog"
          aria-label="点击画面锁定视角"
          onClick={onRequestLock}
        >
          <button
            type="button"
            className="lock-prompt-modal"
            onClick={(e) => {
              e.stopPropagation();
              onRequestLock();
            }}
          >
            <span className="bl-skew-badge">
              <span>POINTER LOCK</span>
            </span>
            <span className="lock-prompt-title">点击画面锁定 360° 视角</span>
            <span className="lock-prompt-sub bl-tabular">
              {hud.gameMode !== 'speedrun' ? `[${kInv}] 背包 · ` : ''}
              [Esc] 暂停 · 点击任意位置恢复瞄准
            </span>
          </button>
        </div>
      )}

      <div className="hud-layer">
        {/* TOP HUD ROW (V11.1 Decluttered Minimalist Tactical HUD) */}
        <div className="hud-top">
          {/* Top-Left: Compact Shield/HP Bars + Ability Strip + Tactical Radio Voice Callout */}
          <div className="hud-left-stack">
            <div className="hud-panel">
            <div className="hud-bar-row">
              <div className="hud-bar-head">
                <span style={{ color: 'var(--bl-shield)' }}>◆ 护盾</span>
                <span className="bl-tabular">
                  {hud.shield}/{hud.maxShield}
                </span>
              </div>
              <div className="bl-track">
                <div className="bl-fill" style={{ width: `${shieldPct}%` }} />
              </div>
            </div>

            <div className="hud-bar-row">
              <div className="hud-bar-head">
                <span style={{ color: 'var(--bl-danger-text)' }}>♥ 生命</span>
                <span className="bl-tabular">
                  {hud.hp}/{hud.maxHp}
                </span>
              </div>
              <div className="bl-track">
                <div className="bl-fill is-flesh" style={{ width: `${hpPct}%` }} />
              </div>
            </div>

            {isJiahao ? (
              <>
                <div className="hud-abilities is-jiahao">
                  <div
                    className={`ability-pill jiahao-jet-btn ${jetReady ? 'is-jet-ready' : ''}`}
                    style={{ '--skill-color': '#22E58A' } as CSSProperties}
                    title={`[${kInteract}] 动力喷气（击杀立刻刷新）`}
                  >
                    <div className="ability-head">
                      <span className="jiahao-ability-title">[{kInteract}] 动力喷气</span>
                      <span className={jetReady ? 'jiahao-ready-tag' : 'jiahao-refresh-hint'}>
                        {jetReady ? '就绪' : '击杀刷新'}
                      </span>
                    </div>
                    <div className="bl-track">
                      <div
                        className="bl-fill is-jiahao-jet"
                        style={{ width: `${hud.novaReadyPct}%` }}
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    className={`ability-pill ability-skill-btn jiahao-c4-btn ${
                      hasActiveC4 ? 'is-c4-detonate' : c4Ready ? 'is-c4-ready' : ''
                    }`}
                    style={{ '--skill-color': hasActiveC4 ? '#FF3B1F' : '#FF6A2B' } as CSSProperties}
                    onClick={onTriggerGrenade}
                    title={hasActiveC4 ? `[${kGrenade}] 立即遥控引爆磁吸 C4` : `[${kGrenade}] 投掷磁吸 C4`}
                  >
                    <div className="ability-head">
                      <span className={`jiahao-ability-title ${hasActiveC4 ? 'is-c4-hot' : ''}`}>
                        {hasActiveC4 ? `[${kGrenade}] 引爆 C4!` : `[${kGrenade}] 磁吸 C4`}
                      </span>
                      {!hasActiveC4 && (
                        <span className={c4Ready ? 'jiahao-c4-ready-tag' : 'jiahao-refresh-hint'}>
                          {c4Ready ? '就绪' : `${hud.grenadeReadyPct}%`}
                        </span>
                      )}
                    </div>
                    <div className="bl-track">
                      <div
                        className={`bl-fill ${hasActiveC4 ? 'is-c4-live' : 'is-c4-charge'}`}
                        style={{ width: `${hasActiveC4 ? 100 : hud.grenadeReadyPct}%` }}
                      />
                    </div>
                  </button>
                </div>

                <div className="jiahao-stance-row bl-tabular">
                  <div
                    className={`jiahao-dragon-badge ${
                      hud.dragonStepStreak > 0 ? 'is-dragon-active' : hud.isProne ? 'is-prone' : ''
                    }`}
                    title="手动交替按 Z（趴下）↔ Shift（冲刺）触发龙游步加速与闪避"
                  >
                    <span className="jiahao-dragon-label">[Z↔{kSprint}] 龙游步</span>
                    {hud.dragonStepStreak > 0 ? (
                      <span className="jiahao-dragon-state is-streak">
                        {hud.isProne ? `趴下 ×${hud.dragonStepStreak}` : `×${hud.dragonStepStreak}`}
                      </span>
                    ) : hud.isProne ? (
                      <span className="jiahao-dragon-state is-prone">趴下</span>
                    ) : null}
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    {hud.mountainStacks > 0 && <span className="mountain-stack-pill">⛰×{hud.mountainStacks}</span>}
                    {hud.bulletTimeMode && (
                      <span className={`bullettime-hud-pill ${hud.worldTimeScale < 0.45 ? 'is-slow' : ''}`}>⏱</span>
                    )}
                    {hud.rhythmMode && (
                      <span className="beat-streak-pill">🎵{hud.beatStreak > 0 ? `×${hud.beatStreak}` : ''}</span>
                    )}
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="hud-abilities is-compact-4">
                  <div className="ability-pill" title="滑铲与二段跳状态">
                    <div className="ability-head">
                      <span>滑铲{hud.doubleJumpReady && <span className="doublejump-pip">↑2</span>}</span>
                    </div>
                    <div className="bl-track">
                      <div className="bl-fill is-ok" style={{ width: `${hud.dashReadyPct}%` }} />
                    </div>
                  </div>

                  <button
                    type="button"
                    className={`ability-pill ability-skill-btn ${hud.actionSkillActive ? 'is-skill-active' : hud.novaReadyPct >= 100 ? 'is-skill-ready' : ''}`}
                    style={{ '--skill-color': hunterDef.accentHex } as CSSProperties}
                    onClick={onTriggerNova}
                    title={`[${kNova}] ${hud.actionSkillName}`}
                  >
                    <div className="ability-head">
                      <span style={{ color: hud.actionSkillActive || hud.novaReadyPct >= 100 ? hunterDef.accentHex : 'var(--bl-text-sec)' }}>
                        {kNova} {hud.actionSkillActive ? `${hud.actionSkillTimeLeft.toFixed(0)}s` : '大招'}
                      </span>
                    </div>
                    <div className="bl-track">
                      <div
                        className={`bl-fill ${hud.actionSkillActive ? '' : 'is-accent'}`}
                        style={{
                          width: `${skillBarPct}%`,
                          ...(hud.actionSkillActive ? { backgroundColor: hunterDef.accentHex } : {}),
                        }}
                      />
                    </div>
                  </button>

                  <button
                    type="button"
                    className={`ability-pill ability-skill-btn ${hud.grenadeReadyPct >= 100 ? 'is-grenade-ready' : ''}`}
                    style={{ '--skill-color': grenadeDef.accentHex } as CSSProperties}
                    onClick={onTriggerGrenade}
                    title={`[${kGrenade}] ${grenadeDef.name}`}
                  >
                    <div className="ability-head">
                      <span style={{ color: hud.grenadeReadyPct >= 100 ? grenadeDef.accentHex : 'var(--bl-text-sec)' }}>
                        {kGrenade} 雷
                      </span>
                    </div>
                    <div className="bl-track">
                      <div
                        className="bl-fill"
                        style={{
                          width: `${hud.grenadeReadyPct}%`,
                          backgroundColor: grenadeDef.accentHex,
                        }}
                      />
                    </div>
                  </button>

                  <button
                    type="button"
                    className={`ability-pill ability-skill-btn ${hud.grappleReadyPct >= 100 ? 'is-grapple-ready' : ''}`}
                    style={{ '--skill-color': 'var(--bl-echo)' } as CSSProperties}
                    onClick={onTriggerGrapple}
                    title={`[${kGrapple}] 高空飞索`}
                  >
                    <div className="ability-head">
                      <span style={{ color: hud.grappleReadyPct >= 100 ? 'var(--bl-echo)' : 'var(--bl-text-sec)' }}>
                        {kGrapple} 索
                      </span>
                    </div>
                    <div className="bl-track">
                      <div
                        className="bl-fill"
                        style={{
                          width: `${hud.grappleReadyPct}%`,
                          backgroundColor: 'var(--bl-echo)',
                        }}
                      />
                    </div>
                  </button>
                </div>

                <div className="coin-pip-row bl-tabular">
                  <button
                    type="button"
                    className={`coin-pip-btn ${hud.coinCharges > 0 ? 'has-coin' : ''}`}
                    onClick={onTossCoin}
                    title={`按 [${kCoin}] 抛金币（击中锁头瞬填）`}
                  >
                    <span>🪙 {kCoin}</span>
                    <span className="coin-pips" aria-label={`金币充能 ${hud.coinCharges} / ${hud.coinMaxCharges}`}>
                      {Array.from({ length: hud.coinMaxCharges }, (_, idx) => (
                        <span
                          key={idx}
                          className={`coin-pip ${idx < hud.coinCharges ? 'is-filled' : ''}`}
                        />
                      ))}
                    </span>
                  </button>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    {hud.mountainStacks > 0 && <span className="mountain-stack-pill">⛰×{hud.mountainStacks}</span>}
                    {hud.bulletTimeMode && (
                      <span className={`bullettime-hud-pill ${hud.worldTimeScale < 0.45 ? 'is-slow' : ''}`}>⏱</span>
                    )}
                    {hud.rhythmMode && (
                      <span className="beat-streak-pill">🎵{hud.beatStreak > 0 ? `×${hud.beatStreak}` : ''}</span>
                    )}
                  </div>
                </div>
              </>
            )}
            </div>

            {!pointerUnlocked && hud.comicCallout && (
              <div
                key={`${hud.comicCallout.speaker}-${hud.comicCallout.text}`}
                className="radio-callout-pill"
                style={{ '--callout-color': hud.comicCallout.accentHex } as CSSProperties}
                role="status"
                aria-live="polite"
              >
                <div className="radio-callout-head">
                  <span className="radio-callout-badge">📡 {hud.comicCallout.speaker}</span>
                  <span className="radio-callout-live" aria-hidden="true">COMMS</span>
                </div>
                <div className="radio-callout-text">
                  {/^[“「⚠]/.test(hud.comicCallout.text)
                    ? hud.comicCallout.text
                    : `「${hud.comicCallout.text}」`}
                </div>
              </div>
            )}
          </div>

          {/* Top-Center: Unified Single-Row Objective Capsule + Transient Alerts + Boss Bar */}
          <div className="hud-center">
            <div className="wave-strip bl-tabular">
              {hud.campaignActive && (
                <span
                  className="bl-tag is-armor"
                  style={{ fontSize: 10.5, padding: '1px 6px' }}
                  title={`完整战役第 ${hud.campaignStageIndex + 1}/${hud.campaignTotalStages} 关 · ${hud.campaignCurrentStageName}`}
                >
                  🏆 {hud.campaignStageIndex + 1}/{hud.campaignTotalStages} · {formatDurationClock(hud.campaignElapsedSec)}
                </span>
              )}
              <span
                className={`bl-tag ${
                  hud.gameMode === 'train-heist'
                    ? hud.trainEscapeActive
                      ? 'is-flesh'
                      : 'is-armor'
                    : hud.gameMode === 'speedrun' || isCitadel
                      ? 'is-flesh'
                      : 'is-shield'
                }`}
                style={{ fontSize: 10.5, padding: '1px 6px' }}
              >
                {hud.gameMode === 'sky-islands'
                  ? `🏝 天穹 T${hud.worldTier}`
                  : hud.gameMode === 'train-heist'
                    ? `🚂 ${trainRouteMeta.shortName} T${hud.worldTier} · C${hud.trainCarIndex}`
                    : hud.gameMode === 'speedrun'
                      ? hud.speedrunRushActive
                        ? `🔥 RUSH ${hud.speedrunRushStageIndex + 1}/${hud.speedrunRushTotalStages}`
                        : `⚡ 速通 0${speedrunCourse.index}`
                      : isCitadel
                        ? `第二幕 W${String(hud.wave).padStart(2, '0')}`
                        : `W${String(hud.wave).padStart(2, '0')}`}
              </span>

              <span className="bl-skew-badge" style={{ padding: '1px 9px', fontSize: 11.5 }}>
                <span>
                  {hud.gameMode === 'speedrun'
                    ? hud.speedrunRushActive
                      ? `${hud.speedrunRushElapsedSec.toFixed(2)}s`
                      : `${hud.speedrunTimerSec.toFixed(2)}s`
                    : hud.gameMode === 'sky-islands'
                      ? hud.skyBossSpawned
                        ? '⚠ 天空巨像'
                        : `💎 核心 ${hud.skyCoresBroken}/${hud.skyCoresTotal}`
                      : hud.gameMode === 'train-heist'
                        ? hud.trainEscapeActive
                          ? `🚨 逃生 ${Math.max(0, hud.trainEscapeTimer).toFixed(1)}s`
                          : hud.trainEngineDestroyed
                            ? '🚁 冲向撤离舱'
                            : !hud.trainVaultUnlocked
                              ? `🔐 Car3 金库 ${Math.round(hud.beaconProgress)}%`
                              : hud.trainEnginesTotal > 1
                                ? `🔥 炉心 ${hud.trainEnginesBroken}/${hud.trainEnginesTotal}`
                                : '🔥 炸毁车头核'
                        : `余 ${hud.enemiesRemaining} 敌`}
                </span>
              </span>

              {hud.gameMode === 'speedrun' && !hud.campaignActive && hud.speedrunDeltaSec !== null && (
                <span
                  className={`speedrun-delta-pill ${hud.speedrunDeltaSec <= 0 ? 'is-ahead' : 'is-behind'}`}
                >
                  {hud.speedrunDeltaSec <= 0
                    ? `${hud.speedrunDeltaSec.toFixed(2)}s`
                    : `+${hud.speedrunDeltaSec.toFixed(2)}s`}
                </span>
              )}

              {hud.gameMode !== 'arena' && (
                <span style={{ color: 'var(--bl-text-sec)', fontSize: 11.5 }}>
                  {hud.gameMode === 'speedrun'
                    ? hud.speedrunTargetsLeft === 0
                      ? '🏁 冲金门!'
                      : `🎯 ${hud.speedrunTargetsTotal - hud.speedrunTargetsLeft}/${hud.speedrunTargetsTotal}`
                    : `余 ${hud.enemiesRemaining}`}
                </span>
              )}

              {hud.gameMode === 'speedrun' && hud.speedrunCheckpointsTotal > 0 && (
                <span
                  className={`bl-tag ${hud.speedrunCheckpointIndex > 0 ? 'is-ok' : ''}`}
                  style={{ fontSize: 10, padding: '1px 5px' }}
                  title="当前关已激活重生点（失误将就近复活，不会退回第 1 关）"
                >
                  🚩 {hud.speedrunCheckpointIndex}/{hud.speedrunCheckpointsTotal}
                </span>
              )}

              {mayhemBadge && (
                <span className="bl-tag is-flesh" style={{ fontSize: 10, padding: '1px 5px' }}>
                  {mayhemBadge}
                </span>
              )}
              {hud.combo >= 3 && <span className="bl-tag is-armor">×{hud.combo}</span>}
              {hud.secondWindBuffTimer > 0 && (
                <span className="bl-tag is-ok">狂暴 {hud.secondWindBuffTimer}s</span>
              )}
            </div>

            {hasTopSubRow && (
              <div className="hud-telemetry-pills bl-tabular">
                {hud.gameMode === 'arena' && hud.waveMode === 'adrenaline' && (
                  <div
                    className={`wave-objective-pill is-adrenaline ${hud.adrenalineTimer < 4.5 ? 'is-urgent' : ''}`}
                    role="status"
                  >
                    <span>⏱ 狂飙 {Math.max(0, hud.adrenalineTimer).toFixed(1)}s</span>
                  </div>
                )}

                {hud.gameMode === 'arena' && hud.waveMode === 'beacon' && (
                  <div
                    className={`wave-objective-pill is-beacon ${hud.beaconInside ? 'is-beacon-active' : ''}`}
                    role="status"
                  >
                    <span>📡 信标 {Math.round(hud.beaconProgress)}%</span>
                  </div>
                )}

                {hud.gameMode === 'arena' && hud.waveMode === 'pylons' && (
                  <div className="wave-objective-pill is-pylons" role="status">
                    <span>
                      🔮 母巢 {Math.max(0, hud.pylonsTotal - hud.pylonsAlive)}/{hud.pylonsTotal}
                    </span>
                  </div>
                )}

                {hud.lowGravPulseActive && (
                  <div className="lowgrav-alert-pill" role="status">
                    <span>⚡ 低重 {Math.max(0, Math.ceil(hud.lowGravPulseLeft))}s</span>
                  </div>
                )}

                {hud.vaultPortalActive && (
                  <div className="portal-alert-pill" role="status">
                    <span>✦ 秘藏传送门已开启</span>
                  </div>
                )}

                {hud.goblinActive && (
                  <div className="goblin-alert-pill" role="status">
                    <span>💎 黄金哥布林 {Math.max(0, Math.ceil(hud.goblinTimeLeft))}s</span>
                  </div>
                )}

                {showBanner ? (
                  <div
                    className="hud-toast-strip"
                    style={{ borderLeftColor: hud.bannerColor }}
                    role="status"
                  >
                    {hud.bannerText}
                  </div>
                ) : (
                  showContractPill &&
                  hud.waveContract && (
                    <div className="contract-pill">
                      <span>◈ {hud.waveContract.title}</span>
                      <span className="contract-progress">
                        {hud.waveContract.progress}/{hud.waveContract.target}
                      </span>
                    </div>
                  )
                )}
              </div>
            )}

            {hud.boss && (
              <div
                className={`boss-bar-box ${
                  hud.boss.shieldInvuln
                    ? 'is-shield-invuln'
                    : hud.boss.stunned
                      ? 'is-boss-stunned'
                      : hud.boss.overdrive
                        ? 'is-boss-overdrive'
                        : ''
                }`}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap', fontSize: 12.5, fontWeight: 900 }}>
                  <span style={{ color: hud.boss.kind === 'archon' ? 'var(--bl-flesh)' : 'var(--bl-accent)' }}>
                    ☠ {hud.boss.name}
                  </span>
                  {hud.boss.kind === 'archon' ? (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                      {hud.boss.overdrive && (
                        <span className="boss-overdrive-badge">🔥 猩红超载二阶段!</span>
                      )}
                      <span className="bl-tabular" style={{ color: 'var(--bl-text-sec)', fontSize: 11 }}>
                        击爆飞弹 · 躲避陨石圈
                      </span>
                    </div>
                  ) : (
                    !hud.boss.shieldInvuln &&
                    !hud.boss.stunned && (
                      <span className="bl-tabular" style={{ color: 'var(--bl-text-sec)', fontSize: 11 }}>
                        王冠爆头 · 电破盾 / 酸融甲 / 火收割
                      </span>
                    )
                  )}
                </div>

                {hud.boss.shieldInvuln && (
                  <div className="boss-status-banner is-invuln bl-tabular">
                    ⚡ 无敌水晶护盾 — 击碎 {hud.boss.crystalsAlive} 颗高空悬浮水晶破防！
                  </div>
                )}

                {!hud.boss.shieldInvuln && hud.boss.stunned && (
                  <div className="boss-status-banner is-stunned">
                    💥 护盾瓦解 · Boss 易伤瘫痪中！
                  </div>
                )}

                {hud.boss.kind === 'archon' && hud.boss.overdrive && !hud.boss.shieldInvuln && !hud.boss.stunned && (
                  <div className="boss-status-banner is-overdrive">
                    🔥 猩红超载二阶段！密集陨石与追踪飞弹来袭！
                  </div>
                )}

                <div className="boss-layers">
                  <div>
                    <div className="hud-bar-head" style={{ fontSize: 10 }}>
                      <span style={{ color: 'var(--bl-shield)' }}>护盾</span>
                      <span className="bl-tabular">{hud.boss.shield}</span>
                    </div>
                    <div className="bl-track" style={{ height: 8 }}>
                      <div
                        className="bl-fill"
                        style={{ width: `${(hud.boss.shield / Math.max(1, hud.boss.maxShield)) * 100}%` }}
                      />
                    </div>
                  </div>
                  <div>
                    <div className="hud-bar-head" style={{ fontSize: 10 }}>
                      <span style={{ color: 'var(--bl-warn-text)' }}>护甲</span>
                      <span className="bl-tabular">{hud.boss.armor}</span>
                    </div>
                    <div className="bl-track" style={{ height: 8 }}>
                      <div
                        className="bl-fill is-armor"
                        style={{ width: `${(hud.boss.armor / Math.max(1, hud.boss.maxArmor)) * 100}%` }}
                      />
                    </div>
                  </div>
                  <div>
                    <div className="hud-bar-head" style={{ fontSize: 10 }}>
                      <span style={{ color: 'var(--bl-danger-text)' }}>血肉</span>
                      <span className="bl-tabular">{hud.boss.flesh}</span>
                    </div>
                    <div className="bl-track" style={{ height: 8 }}>
                      <div
                        className="bl-fill is-flesh"
                        style={{ width: `${(hud.boss.flesh / Math.max(1, hud.boss.maxFlesh)) * 100}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Top-Right: Ultra-Compact Score Strip + Pause (no duplicate Backpack button!) */}
          <div className="hud-right">
            <div className="hud-score-card bl-tabular">
              <div>
                <div className="bl-hero-ink" style={{ fontSize: 17, lineHeight: 1.05 }}>
                  {hud.score.toLocaleString()}
                </div>
              </div>
              <div style={{ textAlign: 'right', fontSize: 11.5, fontWeight: 900, color: 'var(--bl-text-sec)' }}>
                {hud.kills}杀<span style={{ color: 'var(--bl-warn-text)' }}> · ◎{hud.headshots}</span>
              </div>
            </div>

            <div className="hud-quick-btns">
              {hud.gameMode === 'speedrun' && (
                <button
                  type="button"
                  className="bl-btn is-compact is-shield"
                  onClick={onRestartSpeedrun}
                  title="满弹按 R 重开本关（马拉松保留已通关进度）"
                >
                  <span>{touchActive ? '⚡ 重开' : `⚡ 重开本关 (${kReload})`}</span>
                </button>
              )}
              <button type="button" className="bl-btn is-compact" onClick={onPause}>
                <span>{touchActive ? '暂停' : '暂停 Esc'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* BOTTOM MINIMALIST ROW: Centered Transient Prompt + Bottom-Right Slot, Inspect & Ammo Dock */}
        <div className="hud-bottom-minimal">
          <div className="hud-bottom-prompts">
            {renderMinimalLootPill()}
            {renderTerminalPrompt()}
          </div>

          <div className="ammo-dock">
            {renderInspectBanner()}
            {discardSkillMeta && !touchActive && (
              <button
                type="button"
                className="discard-skill-pill"
                style={{ '--discard-color': discardSkillMeta.hex } as CSSProperties}
                onClick={onTriggerDiscardSkill}
                title={discardSkillMeta.desc}
              >
                <span className="discard-skill-kbd">[{kSalvage}]</span>
                <span style={{ color: discardSkillMeta.hex, fontWeight: 900 }}>
                  {discardSkillMeta.name}
                </span>
              </button>
            )}

            {hasWeaponTelemetry && (
              <div className="weapon-telemetry-strip is-right bl-tabular">
                {showRipperHeat && (
                  <div className={`mfg-gauge-pill is-ripper ${hud.ripperHeat >= 0.75 ? 'is-hot' : ''}`}>
                    <div className="mfg-gauge-head">
                      <span>🔥 热机</span>
                      <span>{Math.round(hud.ripperHeat * 100)}%</span>
                    </div>
                    <div className="bl-track">
                      <div
                        className={`bl-fill ${hud.ripperHeat >= 0.75 ? 'is-flesh' : 'is-armor'}`}
                        style={{ width: `${Math.min(100, Math.round(hud.ripperHeat * 100))}%` }}
                      />
                    </div>
                  </div>
                )}

                {showOrderCharge && (
                  <div className={`mfg-gauge-pill is-order ${hud.orderCharge >= 0.85 ? 'is-charged' : ''}`}>
                    <div className="mfg-gauge-head">
                      <span>⚡ 蓄力</span>
                      <span>{Math.round(hud.orderCharge * 100)}%</span>
                    </div>
                    <div className="bl-track">
                      <div
                        className={`bl-fill ${hud.orderCharge >= 0.85 ? 'is-accent' : ''}`}
                        style={{ width: `${Math.min(100, Math.round(hud.orderCharge * 100))}%` }}
                      />
                    </div>
                  </div>
                )}

                {showAnarchy && (
                  <span className="anarchy-pill">🔥 无政府 ×{hud.anarchyStacks}</span>
                )}

                {showPerfectReload && (
                  <span className="perfect-reload-pill">🪙 瞬填强化</span>
                )}
              </div>
            )}

            <div className="ammo-capsule bl-tabular">
              <div className="slot-dots-row">
                <div className="slot-dots-group" role="group" aria-label="快捷切换槽位">
                  {isJiahao ? (
                    <>
                      {hud.weapons[0] && (
                        <button
                          key={hud.weapons[0].id}
                          type="button"
                          className={`slot-dot-btn is-awm-slot ${!hud.isKnifeActive && hud.activeSlot === 0 ? 'is-active' : ''}`}
                          style={{ '--dot-color': '#22E58A' } as CSSProperties}
                          onClick={() => onSelectSlot(0)}
                          aria-label="专属主武器 1 AWM"
                        >
                          <span className="slot-dot-pip" />
                          {!touchActive && <span>{slotLabels[0]}</span>}
                          <span className="slot-role-tag is-awm">AWM</span>
                        </button>
                      )}
                      <button
                        type="button"
                        className={`slot-dot-btn is-knife-slot ${hud.isKnifeActive ? 'is-active' : ''}`}
                        style={{ '--dot-color': knifeCol } as CSSProperties}
                        onClick={() => {
                          if (hud.isKnifeActive) {
                            onInspect?.();
                          } else {
                            onSelectSlot(3);
                          }
                        }}
                        title={hud.isKnifeActive ? '再次点击触发连招检视（仅弹反子弹，不伤敌）' : '切换 3 号近战刀（仅弹反子弹）'}
                        aria-label="近战刀槽 3（仅弹反）"
                      >
                        <span className="slot-dot-pip" />
                        {!touchActive && <span>{slotLabels[2]}</span>}
                        <span className="slot-role-tag is-knife">{touchActive ? '刀·弹反' : '刀 · 仅弹反'}</span>
                      </button>
                    </>
                  ) : (
                    <>
                      {[0, 1].map((idx) => {
                        const w = hud.weapons[idx];
                        if (!w) return null;
                        const active = !hud.isKnifeActive && idx === hud.activeSlot;
                        const rar = RARITY_TABLE[w.rarity];
                        const col = theme === 'light' ? rar.lightHex : rar.hex;
                        return (
                          <button
                            key={w.id}
                            type="button"
                            className={`slot-dot-btn ${active ? 'is-active' : ''}`}
                            style={{ '--dot-color': col } as CSSProperties}
                            onClick={() => onSelectSlot(idx)}
                            aria-label={`主武器 ${idx + 1}`}
                          >
                            <span className="slot-dot-pip" />
                            <span>{slotLabels[idx]}</span>
                            <span className="slot-role-tag">主</span>
                          </button>
                        );
                      })}
                      <button
                        type="button"
                        className={`slot-dot-btn is-knife-slot ${hud.isKnifeActive ? 'is-active' : ''}`}
                        style={{ '--dot-color': knifeCol } as CSSProperties}
                        onClick={() => {
                          if (hud.isKnifeActive) {
                            onInspect?.();
                          } else {
                            onSelectSlot(3);
                          }
                        }}
                        title={hud.isKnifeActive ? '再次点击触发连招检视' : '切换 3 号近战刀'}
                        aria-label="近战刀槽 3"
                      >
                        <span className="slot-dot-pip" />
                        {!touchActive && <span>{slotLabels[2]}</span>}
                        <span className="slot-role-tag is-knife">刀</span>
                      </button>
                      {(() => {
                        const sidearm = hud.weapons[2];
                        if (!sidearm) return null;
                        const active = !hud.isKnifeActive && hud.activeSlot === 2;
                        const rar = RARITY_TABLE[sidearm.rarity];
                        const col = theme === 'light' ? rar.lightHex : rar.hex;
                        return (
                          <button
                            key={sidearm.id}
                            type="button"
                            className={`slot-dot-btn is-sidearm-slot ${active ? 'is-active' : ''}`}
                            style={{ '--dot-color': col } as CSSProperties}
                            onClick={() => onSelectSlot(2)}
                            aria-label="副武器槽 4"
                          >
                            <span className="slot-dot-pip" />
                            <span>{slotLabels[3]}</span>
                            <span className="slot-role-tag is-sidearm">副</span>
                          </button>
                        );
                      })()}
                    </>
                  )}
                </div>

                {hud.gameMode !== 'speedrun' && (
                  <button
                    type="button"
                    className="ammo-bag-btn"
                    onClick={onOpenInventory}
                  >
                    {touchActive ? '🎒 背包' : `[${kInv}] 背包`}
                    {hud.backpack.length > 0 ? ` ${hud.backpack.length}/${hud.backpackCapacity}` : ''}
                  </button>
                )}
              </div>

              <div className="ammo-readout-row">
                <span
                  className="ammo-elem-bar"
                  style={{ backgroundColor: activeBarColor }}
                  aria-hidden="true"
                />
                {hud.isKnifeActive ? (
                  <div className="ammo-awm-readout">
                    <span
                      className="ammo-big-num"
                      style={{ color: touchActive ? knifeCol : knifeMeta.accentHex }}
                    >
                      近战
                    </span>
                    {isJiahao && <span className="ammo-awm-tag is-parry">仅弹反</span>}
                  </div>
                ) : isAwmHeld ? (
                  <div className="ammo-awm-readout">
                    <span className="ammo-big-num is-awm">∞</span>
                    <span className="ammo-awm-tag">拉栓 AWM</span>
                  </div>
                ) : hud.reloading ? (
                  <span className="ammo-big-num is-reload">
                    换弹 {hud.reloadPct}%
                  </span>
                ) : isInfinityGun ? (
                  <span className="ammo-big-num is-buff">
                    ∞
                  </span>
                ) : (
                  <div className="ammo-nums">
                    <span
                      className={`ammo-big-num ${
                        hud.perfectReloadBuff
                          ? 'is-buff'
                          : heldGun && heldGun.ammo <= Math.max(2, Math.floor(heldGun.magSize * 0.2))
                            ? 'is-low'
                            : ''
                      }`}
                    >
                      {heldGun ? heldGun.ammo : 0}
                    </span>
                    <span className="ammo-mag-sep">/</span>
                    <span className="ammo-mag-max">{heldGun ? heldGun.magSize : 0}</span>
                  </div>
                )}
              </div>

              {!hud.isKnifeActive && isAwmHeld && hud.awmBoltPct > 0 && (
                <div className="awm-bolt-bar" role="status" aria-label="拉栓中">
                  <span className="awm-bolt-label">拉栓中…</span>
                  <div className="awm-bolt-track">
                    <div
                      className="awm-bolt-fill"
                      style={{ width: `${Math.max(0, Math.min(100, Math.round(hud.awmBoltPct * 100)))}%` }}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
});
