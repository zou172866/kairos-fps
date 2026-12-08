import { useState, type CSSProperties } from 'react';
import { KNIFE_SKINS } from '../engine/knifeGeometry';
import { ARENA_CONFIGS } from '../game/arenaLayout';
import { formatKeyCode } from '../game/keybinds';
import {
  formatDurationClock,
  GRENADE_MODS,
  MAYHEM_LEVELS,
  NAMED_LEGENDARY_MAP,
  RARITY_TABLE,
  SPEEDRUN_COURSE_MAP,
  STYLE_RANK_META,
} from '../game/lootGenerator';
import { MUSIC_TRACK_LIST, MUSIC_TRACK_MAP } from '../game/musicTracks';
import {
  FPS_LIMIT_OPTIONS,
  GRAPHICS_PRESETS,
  RESOLUTION_SCALE_OPTIONS,
  type ArenaId,
  type CrosshairPrefs,
  type FpsLimitOption,
  type GraphicsPresetId,
  type GrenadeModId,
  type HudSnapshot,
  type KeyAction,
  type KnifeSkinId,
  type LineworkMode,
  type MusicSelectionId,
  type ResolutionScaleOption,
  type ThemeMode,
} from '../game/types';
import { CrosshairPanel } from './CrosshairPanel';
import { KeybindPanel } from './KeybindPanel';

interface EndPauseModalProps {
  hud: HudSnapshot;
  theme: ThemeMode;
  linework: LineworkMode;
  scanOn: boolean;
  soundOn: boolean;
  touchModePref: 'auto' | 'on' | 'off';
  onCycleTouchMode: () => void;
  graphicsPreset: GraphicsPresetId;
  resolutionScale: ResolutionScaleOption;
  msaaOn: boolean;
  impactFrameOn: boolean;
  fpsLimit: FpsLimitOption;
  showFps: boolean;
  onChangeGraphicsPreset: (preset: GraphicsPresetId) => void;
  onChangeResolutionScale: (scale: ResolutionScaleOption) => void;
  onToggleMsaa: () => void;
  onToggleImpactFrame: () => void;
  onChangeFpsLimit: (limit: FpsLimitOption) => void;
  onToggleShowFps: () => void;
  landscapeActive?: boolean;
  onToggleLandscape?: () => void;
  onSelectGrenadeMod: (mod: GrenadeModId) => void;
  onSelectKnifeSkin: (skin: KnifeSkinId) => void;
  onToggleRhythmMode: (enabled: boolean) => void;
  onToggleBulletTime: (enabled: boolean) => void;
  onRebindKey: (action: KeyAction, code: string) => void;
  onToggleMovementMode: (kind: 'sprint' | 'crouch', enabled: boolean) => void;
  onResetKeybinds: () => void;
  onChangeCrosshairPrefs: (prefs: CrosshairPrefs) => void;
  onResetCrosshairPrefs: () => void;
  onChangeSensitivity: (val: number) => void;
  onChangeMasterVolume: (val: number) => void;
  onChangeMusicVolume: (val: number) => void;
  onChangeMusicSelection: (sel: MusicSelectionId) => void;
  onResume: () => void;
  onRestart: () => void;
  onRestartSpeedrun: () => void;
  onRestartSpeedrunRush: () => void;
  onNextSpeedrunCourse: () => void;
  onStartSpeedrunRush: () => void;
  onContinueNextTier: () => void;
  onRetryCampaignStage: () => void;
  onRestartCampaignFromStart: () => void;
  onBackTitle: () => void;
  onToggleTheme: () => void;
  onToggleLinework: () => void;
  onToggleScan: () => void;
  onToggleSound: () => void;
}

function formatArenaBadge(id: ArenaId): { label: string; cls: string } {
  switch (id) {
    case 'citadel':
      return { label: '堡垒', cls: 'is-citadel' };
    case 'sky-islands':
      return { label: '空岛', cls: 'is-sky' };
    case 'train-heist':
      return { label: '沙漠列', cls: 'is-train' };
    case 'train-orbital':
      return { label: '磁浮列', cls: 'is-sky' };
    case 'train-foundry':
      return { label: '熔炉列', cls: 'is-citadel' };
    case 'speedrun-1':
      return { label: '速通1', cls: 'is-speedrun' };
    case 'speedrun-2':
      return { label: '速通2', cls: 'is-speedrun' };
    case 'speedrun-3':
      return { label: '速通3', cls: 'is-speedrun' };
    case 'speedrun-4':
      return { label: '速通4', cls: 'is-speedrun' };
    case 'speedrun-5':
      return { label: '速通5', cls: 'is-speedrun' };
    default:
      return { label: '广场', cls: '' };
  }
}

export function EndPauseModal({
  hud,
  theme,
  linework,
  scanOn,
  soundOn,
  touchModePref,
  onCycleTouchMode,
  graphicsPreset,
  resolutionScale,
  msaaOn,
  impactFrameOn,
  fpsLimit,
  showFps,
  onChangeGraphicsPreset,
  onChangeResolutionScale,
  onToggleMsaa,
  onToggleImpactFrame,
  onChangeFpsLimit,
  onToggleShowFps,
  landscapeActive = false,
  onToggleLandscape,
  onSelectGrenadeMod,
  onSelectKnifeSkin,
  onToggleRhythmMode,
  onToggleBulletTime,
  onRebindKey,
  onToggleMovementMode,
  onResetKeybinds,
  onChangeCrosshairPrefs,
  onResetCrosshairPrefs,
  onChangeSensitivity,
  onChangeMasterVolume,
  onChangeMusicVolume,
  onChangeMusicSelection,
  onResume,
  onRestart,
  onRestartSpeedrun,
  onRestartSpeedrunRush,
  onNextSpeedrunCourse,
  onStartSpeedrunRush,
  onContinueNextTier,
  onRetryCampaignStage,
  onRestartCampaignFromStart,
  onBackTitle,
  onToggleTheme,
  onToggleLinework,
  onToggleScan,
  onToggleSound,
}: EndPauseModalProps) {
  const isVictory = hud.phase === 'victory';
  const isGameOver = hud.phase === 'gameover';
  const [showKeybinds, setShowKeybinds] = useState(false);
  const [showCrosshair, setShowCrosshair] = useState(false);

  const maxStyleInfo = STYLE_RANK_META[hud.maxStyleRankRun];
  const activePresetMeta =
    GRAPHICS_PRESETS.find((p) => p.id === graphicsPreset) ?? GRAPHICS_PRESETS[1];
  const mayhemDef = MAYHEM_LEVELS[hud.mayhemLevel] ?? MAYHEM_LEVELS[0];
  const arenaCfg = ARENA_CONFIGS[hud.arenaId];
  const arenaBadge = formatArenaBadge(hud.arenaId);
  const kGrenade = formatKeyCode(hud.controlPrefs.keybinds.grenade);
  const kGrapple = formatKeyCode(hud.controlPrefs.keybinds.grapple);
  const kCoin = formatKeyCode(hud.controlPrefs.keybinds.tossCoin);
  const kInv = formatKeyCode(hud.controlPrefs.keybinds.inventory);
  const isMusicMuted = !soundOn || hud.musicSelection === 'off' || hud.musicVolume <= 0.001;
  const activeTrackMeta = MUSIC_TRACK_MAP[hud.activeMusicTrackId];
  const handleCycleMusicTrack = (dir: -1 | 1) => {
    if (MUSIC_TRACK_LIST.length === 0) return;
    const currentTrackId =
      hud.musicSelection === 'auto' || hud.musicSelection === 'off'
        ? hud.activeMusicTrackId
        : hud.musicSelection;
    const idx = MUSIC_TRACK_LIST.findIndex((t) => t.id === currentTrackId);
    const safeIdx = idx >= 0 ? idx : 0;
    const nextIdx = (safeIdx + dir + MUSIC_TRACK_LIST.length) % MUSIC_TRACK_LIST.length;
    onChangeMusicSelection(MUSIC_TRACK_LIST[nextIdx].id);
  };

  // V10 Dedicated Victory / Heist Complete / Speedrun Clear Modal
  if (isVictory) {
    const vs = hud.victorySummary;
    const mode = vs?.mode ?? hud.gameMode;
    const isCampaignVictory = Boolean(vs?.isCampaign);
    const isSpeedrunVictory = !isCampaignVictory && mode === 'speedrun';
    const nextCourseMeta =
      vs?.nextSpeedrunCourse ? SPEEDRUN_COURSE_MAP[vs.nextSpeedrunCourse] : null;
    const headerStamp = isCampaignVictory
      ? 'GRAND CAMPAIGN COMPLETE!'
      : mode === 'speedrun'
        ? 'SPEEDRUN CLEAR!'
        : mode === 'train-heist'
          ? 'HEIST COMPLETE!'
          : mode === 'sky-islands'
            ? 'ARCHIPELAGO CLEARED!'
            : 'VAULT VICTORY!';

    return (
      <div className="overlay-backdrop" role="dialog" aria-modal="true" aria-label="通关胜利结算">
        <div className="bl-card-wrap victory-shell">
          <section className="bl-card">
            <div className="bl-card-inner bl-stage modal-scroll-card">
              <div className="bl-hazard-bar" aria-hidden="true" />
              <header className="bl-card-head">
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <span className="bl-skew-badge">
                    <span>{headerStamp}</span>
                  </span>
                  <span style={{ fontSize: 15, fontWeight: 900 }}>
                    {vs?.title ?? '任务凯旋'}
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                  <span className="bl-tag is-shield" style={{ fontSize: 10.5, padding: '1px 6px' }}>
                    {arenaCfg.name}
                  </span>
                  {(vs?.bulletTimeUsed || hud.bulletTimeMode) && (
                    <span className="bl-tag is-flesh" style={{ fontSize: 10.5, padding: '1px 6px' }}>
                      ⏱ BULLET TIME
                    </span>
                  )}
                </div>
              </header>

              <div
                className="bl-rarity-strip"
                style={{ '--card-strip-color': 'var(--bl-accent)' } as CSSProperties}
              />

              <div className="modal-scroll-body" style={{ padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: 14, position: 'relative', zIndex: 1 }}>
                <div className="victory-hero-banner bl-tabular">
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 5, minWidth: 0 }}>
                    <div style={{ fontSize: 22, fontWeight: 900, color: 'var(--bl-accent)' }}>
                      {vs?.title ?? '★ 凯罗斯凯旋！'}
                    </div>
                    <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--bl-text-sec)' }}>
                      {vs?.subtitle ?? arenaCfg.subtitle}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginTop: 4 }}>
                      <span className="victory-time-big">
                        ⏱{' '}
                        {isCampaignVictory
                          ? formatDurationClock(vs?.elapsedSec ?? hud.campaignElapsedSec, true)
                          : `${(vs?.elapsedSec ?? hud.speedrunTimerSec).toFixed(2)}s`}
                      </span>
                      {vs?.isNewBest && (
                        <span className="victory-new-best-pill">
                          ★ NEW RECORD!
                          {vs.prevBestSec !== null && vs.prevBestSec !== undefined
                            ? ` (-${Math.max(0.01, vs.prevBestSec - vs.elapsedSec).toFixed(2)}s)`
                            : ''}
                        </span>
                      )}
                      {isCampaignVictory && (
                        <span
                          className={`bl-tag ${(vs?.campaignRetries ?? 0) === 0 && (vs?.speedrunRespawns ?? 0) === 0 ? 'is-ok' : 'is-shield'}`}
                          style={{ fontSize: 11, padding: '2px 7px' }}
                        >
                          {(vs?.campaignRetries ?? 0) === 0 && (vs?.speedrunRespawns ?? 0) === 0
                            ? '✨ 零失误一命全通!'
                            : `🚩 关卡重试 ×${vs?.campaignRetries ?? 0}${(vs?.speedrunRespawns ?? 0) > 0 ? ` · 跑酷复活 ×${vs?.speedrunRespawns}` : ''}`}
                        </span>
                      )}
                      {isSpeedrunVictory && vs?.speedrunRespawns !== undefined && (
                        <span className={`bl-tag ${vs.speedrunRespawns === 0 ? 'is-ok' : 'is-shield'}`} style={{ fontSize: 11, padding: '2px 7px' }}>
                          {vs.speedrunRespawns === 0 ? '✨ 零失误无伤!' : `🚩 重生点复活 ×${vs.speedrunRespawns}`}
                        </span>
                      )}
                    </div>
                  </div>

                  {vs?.medal ? (
                    <div className={`victory-medal-badge is-${vs.medal.toLowerCase()}`}>
                      <span className="victory-medal-rank">{vs.medal}</span>
                      <span className="victory-medal-sub">
                        {vs.medal === 'DEV'
                          ? 'DEV 开发者红牌!'
                          : vs.medal === 'ACE'
                            ? 'ACE 传说速通'
                            : vs.medal === 'S'
                              ? 'S 级精锐'
                              : vs.medal === 'A'
                                ? 'A 级达标'
                                : 'B 级完赛'}
                      </span>
                    </div>
                  ) : (
                    <div className="victory-medal-badge is-ace">
                      <span className="victory-medal-rank">
                        {vs?.worldTier ? `T${vs.worldTier}` : 'WIN'}
                      </span>
                      <span className="victory-medal-sub">
                        {vs?.worldTier ? `TIER ${vs.worldTier} 凯旋` : '任务完美达成'}
                      </span>
                    </div>
                  )}
                </div>

                {isCampaignVictory && vs?.campaignSplits && vs.campaignSplits.length > 0 && (
                  <div className="campaign-splits-grid bl-tabular" role="status">
                    <span className="bl-tag is-armor" style={{ fontSize: 10.5, padding: '1px 6px' }}>
                      🏆 {vs.campaignSplits.length} 关分段耗时
                    </span>
                    {vs.campaignSplits.map((sp) => (
                      <span key={sp.stageIndex} className="bl-tag" style={{ fontSize: 11, padding: '1px 7px' }}>
                        {String(sp.stageIndex).padStart(2, '0')} {sp.shortName} · {sp.elapsedSec.toFixed(1)}s
                      </span>
                    ))}
                  </div>
                )}

                {vs?.isSpeedrunRush && vs.rushStageSplits && vs.rushStageSplits.length > 0 && (
                  <div className="rush-splits-strip bl-tabular" role="status">
                    <span className="bl-tag is-flesh" style={{ fontSize: 10.5, padding: '1px 6px' }}>
                      🔥 5 关分段耗时
                    </span>
                    {vs.rushStageSplits.map((sec, idx) => (
                      <span key={idx} className="bl-tag" style={{ fontSize: 11, padding: '1px 7px' }}>
                        0{idx + 1} · {sec.toFixed(2)}s
                      </span>
                    ))}
                  </div>
                )}

                <div className="stat-summary-grid bl-tabular">
                  <div className="stat-summary-cell">
                    <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--bl-text-muted)' }}>最终得分</span>
                    <span className="bl-hero-ink" style={{ fontSize: 22 }}>
                      {(vs?.score ?? hud.score).toLocaleString()}
                    </span>
                  </div>
                  <div className="stat-summary-cell">
                    <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--bl-text-muted)' }}>本局获得秘藏碎片</span>
                    <span style={{ fontSize: 20, fontWeight: 900, color: 'var(--bl-accent)' }}>
                      +{vs?.shardsEarned ?? hud.runShardsEarned} 💎
                      <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--bl-text-sec)', marginLeft: 6 }}>
                        (库存 {hud.meta.vaultShards})
                      </span>
                    </span>
                  </div>
                  <div className="stat-summary-cell">
                    <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--bl-text-muted)' }}>击杀 / 精准爆头</span>
                    <span style={{ fontSize: 15.5, fontWeight: 900 }}>
                      {vs?.kills ?? hud.kills} 杀 · ◎{vs?.headshots ?? hud.headshots} 爆头
                    </span>
                  </div>
                  <div className="stat-summary-cell">
                    <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--bl-text-muted)' }}>最高风格评级</span>
                    <span style={{ fontSize: 15.5, fontWeight: 900, color: maxStyleInfo.color }}>
                      {hud.maxStyleRankRun}{' '}
                      <span style={{ fontSize: 11.5, fontWeight: 700 }}>{maxStyleInfo.title}</span>
                    </span>
                  </div>
                </div>

                {hud.newCodexDiscoveries.length > 0 && (
                  <div className="codex-discovery-strip" role="status">
                    <div style={{ fontSize: 12, fontWeight: 900, color: 'var(--bl-accent)' }}>
                      ★ 新解锁红字图鉴（+{hud.newCodexDiscoveries.length}）
                    </div>
                    <div className="codex-discovery-pills">
                      {hud.newCodexDiscoveries.map((id) => {
                        const def = NAMED_LEGENDARY_MAP[id];
                        if (!def) return null;
                        const rar = RARITY_TABLE[def.rarity];
                        const col = theme === 'light' ? rar.lightHex : rar.hex;
                        return (
                          <span
                            key={id}
                            className="bl-tag"
                            style={{ borderColor: col, color: col, fontWeight: 900 }}
                          >
                            ★ {def.name} · {def.perkTag}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'flex-end' }}>
                  {isCampaignVictory ? (
                    <button
                      type="button"
                      className="bl-btn is-primary"
                      onClick={onRestartCampaignFromStart}
                    >
                      <span>🏆 再闯一轮 11 关完整战役</span>
                    </button>
                  ) : isSpeedrunVictory ? (
                    <>
                      <button
                        type="button"
                        className={`bl-btn ${nextCourseMeta && !vs?.isSpeedrunRush ? 'is-shield' : 'is-primary'}`}
                        onClick={onRestartSpeedrun}
                      >
                        <span>{vs?.isSpeedrunRush ? '🔥 再冲一轮 5 关连闯' : '⚡ 0.1s 再刷一局'}</span>
                      </button>
                      {!vs?.isSpeedrunRush && nextCourseMeta && (
                        <button
                          type="button"
                          className="bl-btn is-primary"
                          onClick={onNextSpeedrunCourse}
                        >
                          <span>▶ 下一速通关卡（{nextCourseMeta.name}）</span>
                        </button>
                      )}
                      {!vs?.isSpeedrunRush && (
                        <button
                          type="button"
                          className="bl-btn is-shield"
                          onClick={onStartSpeedrunRush}
                        >
                          <span>🔥 开启 5 关连闯马拉松</span>
                        </button>
                      )}
                    </>
                  ) : (
                    <>
                      {vs?.canContinueTier && (
                        <button type="button" className="bl-btn is-primary" onClick={onContinueNextTier}>
                          <span>{vs.nextTierLabel ?? `▶ 继续升层 TIER ${(vs.worldTier ?? 1) + 1}`}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        className={`bl-btn ${vs?.canContinueTier ? 'is-shield' : 'is-primary'}`}
                        onClick={onRestart}
                      >
                        <span>{vs?.canContinueTier ? '↻ 从 T1 重开' : '↻ 再战一局'}</span>
                      </button>
                    </>
                  )}
                  <button type="button" className="bl-btn" onClick={onBackTitle}>
                    <span>返回大厅</span>
                  </button>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>
    );
  }

  return (
    <div className="overlay-backdrop" role="dialog" aria-label={isGameOver ? '战局结算' : '战术暂停'}>
      <div className={`bl-card-wrap ${showKeybinds || showCrosshair ? 'modal-wide' : 'modal-compact'}`}>
        <section className="bl-card">
          <div className="bl-card-inner bl-stage modal-scroll-card">
            <div className="bl-hazard-bar" aria-hidden="true" />
            <header className="bl-card-head">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <span className="bl-skew-badge">
                  <span>{isGameOver ? 'NEW-U RECONSTRUCTION' : 'ECHO-4 PAUSED'}</span>
                </span>
                <span style={{ fontSize: 14, fontWeight: 900 }}>
                  {isGameOver ? '秘藏突围结束' : '视角已解锁 · 战术暂停'}
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
                {hud.campaignActive && (
                  <span className="bl-tag is-armor bl-tabular" style={{ fontSize: 10.5, padding: '1px 6px' }}>
                    🏆 战役 {hud.campaignStageIndex + 1}/{hud.campaignTotalStages} · {formatDurationClock(hud.campaignElapsedSec)}
                  </span>
                )}
                <span
                  className={`bl-tag ${hud.arenaId === 'citadel' ? 'is-flesh' : 'is-shield'}`}
                  style={{ fontSize: 10.5, padding: '1px 6px' }}
                >
                  {arenaCfg.name}
                </span>
                {hud.bulletTimeMode && (
                  <span className="bl-tag is-flesh" style={{ fontSize: 10.5, padding: '1px 6px' }}>
                    ⏱ 子弹时间
                  </span>
                )}
                <span
                  className={`bl-tag bl-tabular ${hud.mayhemLevel > 0 ? 'is-flesh' : ''}`}
                  style={{ fontSize: 10.5, padding: '1px 6px' }}
                >
                  {mayhemDef.badge} · {mayhemDef.modifierTitle}
                </span>
                {hud.dailySeed && (
                  <span className="bl-tag is-shield bl-tabular" style={{ fontSize: 10.5, padding: '1px 6px' }}>
                    DAILY · {hud.dailySeed}
                  </span>
                )}
              </div>
            </header>

            <div
              className="bl-rarity-strip"
              style={
                {
                  '--card-strip-color': isGameOver ? 'var(--bl-flesh)' : 'var(--bl-echo)',
                } as CSSProperties
              }
            />

            <div className="modal-scroll-body" style={{ padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 12, position: 'relative', zIndex: 1 }}>
              <div className="stat-summary-grid bl-tabular">
                <div className="stat-summary-cell">
                  <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--bl-text-muted)' }}>最终得分</span>
                  <span className="bl-hero-ink" style={{ fontSize: 22 }}>{hud.score.toLocaleString()}</span>
                </div>
                <div className="stat-summary-cell">
                  <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--bl-text-muted)' }}>历史最高</span>
                  <span style={{ fontSize: 20, fontWeight: 900, color: 'var(--bl-accent)' }}>
                    {hud.bestScore.toLocaleString()}
                  </span>
                </div>
                <div className="stat-summary-cell">
                  <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--bl-text-muted)' }}>战区 / 波次 / 击杀 / 爆头</span>
                  <span style={{ fontSize: 14, fontWeight: 900 }}>
                    {arenaBadge.label} {hud.gameMode === 'speedrun' ? `${hud.speedrunTimerSec.toFixed(2)}s` : `W${hud.wave}`} · {hud.kills} 杀 · ◎{hud.headshots}
                  </span>
                </div>
                <div className="stat-summary-cell">
                  <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--bl-text-muted)' }}>传奇光柱 / 强化模组</span>
                  <span style={{ fontSize: 14.5, fontWeight: 900, color: 'var(--bl-echo)' }}>
                    ★{hud.legendariesFound} 枪 · {hud.appliedUpgrades.length} 模组
                  </span>
                </div>
                <div className="stat-summary-cell">
                  <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--bl-text-muted)' }}>最高风格评级</span>
                  <span style={{ fontSize: 15.5, fontWeight: 900, color: maxStyleInfo.color }}>
                    {hud.maxStyleRankRun}{' '}
                    <span style={{ fontSize: 11.5, fontWeight: 700 }}>{maxStyleInfo.title}</span>
                  </span>
                </div>
                <div className="stat-summary-cell">
                  <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--bl-text-muted)' }}>本局获得秘藏碎片</span>
                  <span style={{ fontSize: 15.5, fontWeight: 900, color: 'var(--bl-accent)' }}>
                    +{hud.runShardsEarned} 💎
                    <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--bl-text-sec)', marginLeft: 6 }}>
                      (库存 {hud.meta.vaultShards})
                    </span>
                  </span>
                </div>
              </div>

              {isGameOver && hud.newCodexDiscoveries.length > 0 && (
                <div className="codex-discovery-strip" role="status">
                  <div style={{ fontSize: 12, fontWeight: 900, color: 'var(--bl-accent)' }}>
                    ★ 新解锁红字图鉴（+{hud.newCodexDiscoveries.length}）
                  </div>
                  <div className="codex-discovery-pills">
                    {hud.newCodexDiscoveries.map((id) => {
                      const def = NAMED_LEGENDARY_MAP[id];
                      if (!def) return null;
                      const rar = RARITY_TABLE[def.rarity];
                      const col = theme === 'light' ? rar.lightHex : rar.hex;
                      return (
                        <span
                          key={id}
                          className="bl-tag"
                          style={{ borderColor: col, color: col, fontWeight: 900 }}
                        >
                          ★ {def.name} · {def.perkTag}
                        </span>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="sliders-grid">
                <label className="sens-row is-full bl-tabular">
                  <span>鼠标灵敏度</span>
                  <input
                    type="range"
                    min={0.0008}
                    max={0.005}
                    step={0.0001}
                    value={hud.sensitivity}
                    onChange={(e) => onChangeSensitivity(Number(e.target.value))}
                  />
                  <span style={{ minWidth: 38, textAlign: 'right', color: 'var(--bl-accent)' }}>
                    {(hud.sensitivity * 1000).toFixed(1)}
                  </span>
                </label>

                <label className="sens-row bl-tabular">
                  <span>主音量</span>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={hud.masterVolume}
                    onChange={(e) => onChangeMasterVolume(Number(e.target.value))}
                  />
                  <span style={{ minWidth: 38, textAlign: 'right', color: 'var(--bl-echo)' }}>
                    {Math.round(hud.masterVolume * 100)}%
                  </span>
                </label>

                <label className="sens-row bl-tabular">
                  <span>音乐音量</span>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={hud.musicVolume}
                    onChange={(e) => onChangeMusicVolume(Number(e.target.value))}
                  />
                  <span style={{ minWidth: 38, textAlign: 'right', color: 'var(--bl-accent)' }}>
                    {Math.round(hud.musicVolume * 100)}%
                  </span>
                </label>
              </div>

              {/* V11.3.1 Multi-Track Dynamic Soundtrack Jukebox */}
              <div className="music-jukebox-bar">
                <div className="music-jukebox-head">
                  <span className="music-jukebox-label">🎵 背景配乐 / 切歌器</span>
                  <span
                    className={`music-now-playing-pill bl-tabular ${isMusicMuted ? 'is-muted' : ''}`}
                    style={
                      !isMusicMuted && activeTrackMeta
                        ? ({ '--track-color': activeTrackMeta.accentHex } as CSSProperties)
                        : undefined
                    }
                  >
                    <span>
                      {isMusicMuted
                        ? '♪ 已静音'
                        : `♪ ${hud.activeMusicTrackName} · ${hud.activeMusicBpm} BPM`}
                    </span>
                    {!isMusicMuted && hud.musicSelection === 'auto' && (
                      <span className="music-auto-chip">AUTO</span>
                    )}
                  </span>
                </div>
                <div className="music-jukebox-controls">
                  <button
                    type="button"
                    className="bl-btn is-compact music-cycle-btn"
                    onClick={() => handleCycleMusicTrack(-1)}
                    aria-label="上一首背景音乐"
                    title="切换到上一首曲目"
                  >
                    <span>◀</span>
                  </button>
                  <select
                    className="music-track-select bl-tabular"
                    aria-label="选择背景音乐曲目"
                    value={hud.musicSelection}
                    onChange={(e) => onChangeMusicSelection(e.target.value as MusicSelectionId)}
                  >
                    <option value="auto">自动随关切曲（按场景/Boss自动切换）</option>
                    {MUSIC_TRACK_LIST.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} · {t.bpm} BPM — {t.subtitle}
                      </option>
                    ))}
                    <option value="off">关闭背景音乐（静音）</option>
                  </select>
                  <button
                    type="button"
                    className="bl-btn is-compact music-cycle-btn"
                    onClick={() => handleCycleMusicTrack(1)}
                    aria-label="下一首背景音乐"
                    title="切换到下一首曲目"
                  >
                    <span>▶</span>
                  </button>
                </div>
              </div>

              {/* V11.7 Live Graphics Preset, Independent Resolution Scale, FPS Limit & Zero-Run-Loss MSAA */}
              <div className="perf-settings-card">
                <div className="perf-card-head">
                  <span className="perf-card-title">⚡ 画质、分辨率与帧率设置</span>
                  <span className="perf-card-summary bl-tabular">
                    {activePresetMeta.shortLabel} · {Math.round(resolutionScale * 100)}% ·{' '}
                    {msaaOn ? 'MSAA开' : '无锯齿开销'}
                  </span>
                </div>

                <div className="perf-row">
                  <span className="perf-row-label">画质档位</span>
                  <div className="perf-pill-row" role="group" aria-label="选择画质档位">
                    {GRAPHICS_PRESETS.map((p) => {
                      const active = p.id === graphicsPreset;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          className={`perf-pill ${active ? 'is-selected' : ''}`}
                          aria-pressed={active}
                          title={p.desc}
                          onClick={() => onChangeGraphicsPreset(p.id)}
                        >
                          {p.label}
                        </button>
                      );
                    })}
                  </div>
                  <div className="perf-desc">{activePresetMeta.desc}</div>
                </div>

                <div className="perf-row">
                  <span className="perf-row-label">分辨率缩放</span>
                  <div className="perf-pill-row is-scale bl-tabular" role="group" aria-label="选择渲染分辨率缩放">
                    {RESOLUTION_SCALE_OPTIONS.map((scale) => {
                      const active = scale === resolutionScale;
                      const pct = Math.round(scale * 100);
                      return (
                        <button
                          key={scale}
                          type="button"
                          className={`perf-pill ${active ? 'is-selected' : ''}`}
                          aria-pressed={active}
                          onClick={() => onChangeResolutionScale(scale)}
                        >
                          {scale === 1 ? '100% 原生' : `${pct}%`}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="perf-row">
                  <span className="perf-row-label">帧率上限</span>
                  <div className="perf-pill-row is-fps bl-tabular" role="group" aria-label="选择帧率上限">
                    {FPS_LIMIT_OPTIONS.map((opt) => {
                      const active = opt === fpsLimit;
                      return (
                        <button
                          key={opt}
                          type="button"
                          className={`perf-pill ${active ? 'is-selected' : ''}`}
                          aria-pressed={active}
                          onClick={() => onChangeFpsLimit(opt)}
                        >
                          {opt === 0 ? '不限' : String(opt)}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="perf-toggle-row">
                  <button
                    type="button"
                    className={`bl-btn is-compact perf-toggle-btn ${msaaOn ? 'is-shield' : ''}`}
                    aria-pressed={msaaOn}
                    title="无缝热切换 WebGL2 硬件 MSAA 抗锯齿，完整保留当前波次、得分与装备进度"
                    onClick={onToggleMsaa}
                  >
                    <span>抗锯齿 (MSAA)：{msaaOn ? '开 · 平滑边缘' : '关 · 推荐高帧'}</span>
                  </button>
                  <button
                    type="button"
                    className={`bl-btn is-compact perf-toggle-btn ${showFps ? 'is-shield' : ''}`}
                    aria-pressed={showFps}
                    onClick={onToggleShowFps}
                  >
                    <span>实时帧率：{showFps ? '开' : '关'}</span>
                  </button>
                </div>

                <div className="perf-impact-row">
                  <span className="perf-row-label">击杀冲击帧（防光敏可关）</span>
                  <div className="perf-pill-row is-impact bl-tabular" role="group" aria-label="击杀冲击帧开关">
                    <button
                      type="button"
                      className={`perf-pill ${impactFrameOn ? 'is-selected' : ''}`}
                      aria-pressed={impactFrameOn}
                      title="爆头击杀、背刺处决或刀弹反时触发 16ms 漫画黑白冲击帧"
                      onClick={() => {
                        if (!impactFrameOn) onToggleImpactFrame();
                      }}
                    >
                      开启 · 16ms
                    </button>
                    <button
                      type="button"
                      className={`perf-pill ${!impactFrameOn ? 'is-selected' : ''}`}
                      aria-pressed={!impactFrameOn}
                      title="关闭击杀黑白闪帧（防光敏安全模式）"
                      onClick={() => {
                        if (impactFrameOn) onToggleImpactFrame();
                      }}
                    >
                      已关闭
                    </button>
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
                <button type="button" className="bl-btn is-compact" onClick={onToggleTheme}>
                  <span>配色：{theme === 'mocha' ? '暗色 Mocha' : '亮色漫画纸'}</span>
                </button>
                <button type="button" className="bl-btn is-compact" onClick={onToggleLinework}>
                  <span>墨线：{linework === 'comic' ? '手绘排线' : '干净矢量'}</span>
                </button>
                <button type="button" className="bl-btn is-compact" onClick={onToggleScan}>
                  <span>扫描线：{scanOn ? '开' : '关'}</span>
                </button>
                <button
                  type="button"
                  className={`bl-btn is-compact ${soundOn ? 'is-shield' : ''}`}
                  onClick={onToggleSound}
                >
                  <span>音效：{soundOn ? '开' : '关'}</span>
                </button>
                <button
                  type="button"
                  className={`bl-btn is-compact ${touchModePref === 'on' ? 'is-shield' : ''}`}
                  onClick={onCycleTouchMode}
                >
                  <span>
                    触控：{touchModePref === 'auto' ? '自动' : touchModePref === 'on' ? '开' : '关'}
                  </span>
                </button>
                {onToggleLandscape && (
                  <button
                    type="button"
                    className={`bl-btn is-compact ${landscapeActive ? 'is-shield' : ''}`}
                    aria-pressed={landscapeActive}
                    onClick={onToggleLandscape}
                  >
                    <span>{landscapeActive ? '退出横屏' : '一键横屏'}</span>
                  </button>
                )}
                <button
                  type="button"
                  className={`bl-btn is-compact ${showCrosshair ? 'is-primary' : ''}`}
                  onClick={() => setShowCrosshair((v) => !v)}
                >
                  <span>⌖ {showCrosshair ? '收起准星' : '准星工坊'}</span>
                </button>
                <button
                  type="button"
                  className={`bl-btn is-compact ${showKeybinds ? 'is-primary' : ''}`}
                  onClick={() => setShowKeybinds((v) => !v)}
                >
                  <span>⌨ {showKeybinds ? '收起改键' : '自定义键位'}</span>
                </button>
              </div>

              {showCrosshair && (
                <CrosshairPanel
                  prefs={hud.crosshairPrefs}
                  onChange={onChangeCrosshairPrefs}
                  onReset={onResetCrosshairPrefs}
                />
              )}

              {showKeybinds && (
                <KeybindPanel
                  controlPrefs={hud.controlPrefs}
                  onRebindKey={onRebindKey}
                  onToggleMode={onToggleMovementMode}
                  onReset={onResetKeybinds}
                />
              )}

              {/* V10 Live Mid-Run Mutator Toggles: Global SUPERHOT Bullet Time + 120 BPM Rhythm */}
              <div className={`bullettime-toggle-card ${hud.bulletTimeMode ? 'is-on' : ''}`}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 }}>
                  <span style={{ fontSize: 12, fontWeight: 900, color: hud.bulletTimeMode ? 'var(--bl-flesh)' : 'var(--bl-echo)' }}>
                    ⏱ 全局 SUPERHOT 子弹时间（你动时间才动）
                  </span>
                  <span style={{ fontSize: 11, color: 'var(--bl-text-sec)', lineHeight: 1.35 }}>
                    静止凝滞至 6% 慢放，移动/开火/飞索瞬间全速，局内随时开关
                  </span>
                </div>
                <button
                  type="button"
                  className={`bl-btn is-compact ${hud.bulletTimeMode ? 'is-danger' : 'is-shield'}`}
                  onClick={() => onToggleBulletTime(!hud.bulletTimeMode)}
                >
                  <span>{hud.bulletTimeMode ? '✓ 子弹时间：开' : '子弹时间：关'}</span>
                </button>
              </div>

              <div className={`rhythm-toggle-card ${hud.rhythmMode ? 'is-on' : ''}`}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 }}>
                  <span style={{ fontSize: 12, fontWeight: 900, color: hud.rhythmMode ? 'var(--bl-accent)' : 'var(--bl-echo)' }}>
                    🎵 {hud.activeMusicBpm} BPM 动态电音节拍（踩拍起手·扫射锁流）
                  </span>
                  <span style={{ fontSize: 11, color: 'var(--bl-text-sec)', lineHeight: 1.35 }}>
                    内置动态电音，踩拍起手即可连发扫射，逢正拍自动打出 +35% 重拍金弹
                  </span>
                </div>
                <button
                  type="button"
                  className={`bl-btn is-compact ${hud.rhythmMode ? 'is-primary' : 'is-shield'}`}
                  onClick={() => onToggleRhythmMode(!hud.rhythmMode)}
                >
                  <span>{hud.rhythmMode ? '✓ 节拍：开' : '节拍：关'}</span>
                </button>
              </div>

              {/* In-Run Grenade Mod Switcher */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                <div style={{ fontSize: 11.5, fontWeight: 900, color: 'var(--bl-text-sec)' }}>
                  实时切换战术手雷模组（局内按 [{kGrenade}] 投掷）
                </div>
                <div className="grenade-pill-row">
                  {GRENADE_MODS.map((g) => {
                    const active = g.id === hud.grenadeMod;
                    return (
                      <button
                        key={g.id}
                        type="button"
                        className={`grenade-pill ${active ? 'is-selected' : ''}`}
                        style={{ '--grenade-color': g.accentHex } as CSSProperties}
                        onClick={() => onSelectGrenadeMod(g.id)}
                        title={g.desc}
                      >
                        <span style={{ color: g.accentHex, fontWeight: 900 }}>💣 {g.name}</span>
                        <span style={{ fontSize: 10, color: 'var(--bl-text-muted)' }}>{g.tag}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* In-Run Knife Skin Switcher */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                <div style={{ fontSize: 11.5, fontWeight: 900, color: 'var(--bl-text-sec)' }}>
                  近战刀皮即时切换（[{formatKeyCode(hud.controlPrefs.keybinds.slot3)}] 切刀 · [{formatKeyCode(hud.controlPrefs.keybinds.inspect)}] 炫技检视 · 1/2主 3刀 4副）
                </div>
                <div className="knife-pill-row">
                  {KNIFE_SKINS.map((k) => {
                    const active = k.id === hud.knifeSkin;
                    const col = theme === 'light' ? RARITY_TABLE[k.rarity].lightHex : k.accentHex;
                    return (
                      <button
                        key={k.id}
                        type="button"
                        className={`knife-pill ${active ? 'is-selected' : ''}`}
                        style={{ '--knife-color': col } as CSSProperties}
                        onClick={() => onSelectKnifeSkin(k.id)}
                      >
                        <span style={{ color: col, fontWeight: 900 }}>{k.name.split(' · ')[0]}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {hud.leaderboard.length > 0 && (
                <div className="leaderboard-box bl-tabular">
                  <div className="leaderboard-head">
                    <span>★ 本地排行榜 TOP {Math.min(5, hud.leaderboard.length)}</span>
                    {isGameOver && hud.lastRunRank && (
                      <span className="bl-tag is-ok" style={{ fontSize: 10.5, padding: '1px 6px' }}>
                        本局位列第 #{hud.lastRunRank} 名!
                      </span>
                    )}
                  </div>
                  {hud.leaderboard.slice(0, 5).map((r, i) => {
                    const styleInfo = r.maxStyleRank ? STYLE_RANK_META[r.maxStyleRank] : null;
                    return (
                      <div
                        key={r.id}
                        className={`leaderboard-row ${isGameOver && hud.lastRunRank === i + 1 ? 'is-highlight' : ''}`}
                      >
                        <span className="lb-rank">#{i + 1}</span>
                        <span className="lb-score-wrap">
                          <span style={{ fontWeight: 900, color: 'var(--bl-accent)' }}>{r.score.toLocaleString()}</span>
                          <span className="lb-pills">
                            {r.isCampaign && <span className="lb-pill is-stage is-train">🏆 战役</span>}
                            {!r.isCampaign && r.arenaId && (() => {
                              const ab = formatArenaBadge(r.arenaId);
                              return (
                                <span className={`lb-pill is-stage ${ab.cls}`}>
                                  {ab.label}
                                </span>
                              );
                            })()}
                            {r.mayhemLevel !== undefined && r.mayhemLevel > 0 && (
                              <span className="lb-pill is-mayhem">M{r.mayhemLevel}</span>
                            )}
                            {r.dailySeed && <span className="lb-pill is-daily">DAILY</span>}
                            {r.maxStyleRank && styleInfo && (
                              <span
                                className="lb-pill"
                                style={{ borderColor: styleInfo.color, color: styleInfo.color }}
                              >
                                {r.maxStyleRank}
                              </span>
                            )}
                          </span>
                        </span>
                        <span>W{r.wave}</span>
                        <span>{r.kills}杀/◎{r.headshots}</span>
                        <span style={{ textTransform: 'uppercase', color: 'var(--bl-echo)' }}>{r.hunterId}</span>
                        <span style={{ color: 'var(--bl-text-muted)' }}>{r.dateLabel}</span>
                      </div>
                    );
                  })}
                </div>
              )}

              {isGameOver && (
                <div className="bl-red-text">
                  “海伯利安新生命站提示：按 {kCoin} 抛金币锁头折射，3 号刀劈弹反击回满盾，按 {kInv} 打开独立背包给主力枪铭刻 5 种机制附魔，按 {kGrapple} 飞索与 {kGrenade} 手雷掌控全场！”
                </div>
              )}

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'flex-end' }}>
                {!isGameOver && (
                  <button type="button" className="bl-btn is-primary" onClick={onResume}>
                    <span>▶ 继续战斗（锁定视角）</span>
                  </button>
                )}
                {hud.campaignActive ? (
                  <>
                    <button
                      type="button"
                      className={`bl-btn ${isGameOver ? 'is-primary' : 'is-shield'}`}
                      onClick={onRetryCampaignStage}
                    >
                      <span>
                        🚩 重试当前关（{hud.campaignStageIndex + 1}/{hud.campaignTotalStages} · {hud.campaignCurrentStageName}）
                      </span>
                    </button>
                    <button type="button" className="bl-btn" onClick={onRestartCampaignFromStart}>
                      <span>⏮ 从第 1 关重开全战役</span>
                    </button>
                  </>
                ) : (
                  <>
                    {hud.gameMode === 'speedrun' && (
                      <button type="button" className="bl-btn is-shield" onClick={onRestartSpeedrun}>
                        <span>⚡ 0.1s 重开本关</span>
                      </button>
                    )}
                    {hud.gameMode === 'speedrun' && hud.speedrunRushActive && (
                      <button type="button" className="bl-btn" onClick={onRestartSpeedrunRush}>
                        <span>⏮ 从第 1 关重置马拉松</span>
                      </button>
                    )}
                    {hud.gameMode !== 'speedrun' && (
                      <button
                        type="button"
                        className={`bl-btn ${isGameOver ? 'is-primary' : 'is-shield'}`}
                        onClick={onRestart}
                      >
                        <span>↻ 再来一局</span>
                      </button>
                    )}
                  </>
                )}
                <button type="button" className="bl-btn" onClick={onBackTitle}>
                  <span>换猎人 / 回大厅</span>
                </button>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
