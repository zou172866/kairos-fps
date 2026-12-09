import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ARENA_CONFIGS } from '../game/arenaLayout';
import {
  formatDurationClock,
  MAYHEM_LEVELS,
  NAMED_LEGENDARY_MAP,
  RARITY_TABLE,
  SPEEDRUN_COURSE_MAP,
  STYLE_RANK_META,
} from '../game/lootGenerator';
import type {
  AimPrefs,
  ArenaId,
  AspectRatioMode,
  CrosshairPrefs,
  FpsLimitOption,
  GraphicsPresetId,
  GrenadeModId,
  HudSnapshot,
  JiahaoMissPenaltyMode,
  KeyAction,
  KeybindSlot,
  KnifeSkinId,
  LineworkMode,
  MusicSelectionId,
  ResolutionScaleOption,
  TacticalStanceMode,
  SfxProfileId,
  ThemeMode,
} from '../game/types';
import { SettingsTabs } from './SettingsTabs';
import { SaveSlotsPanel } from './SaveSlotsPanel';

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
  aspectRatioMode: AspectRatioMode;
  msaaOn: boolean;
  impactFrameOn: boolean;
  jiahaoVoicesOn: boolean;
  sfxProfile: SfxProfileId;
  jiahaoMissPenaltyMode: JiahaoMissPenaltyMode;
  killBroadcastOn: boolean;
  fpsLimit: FpsLimitOption;
  showFps: boolean;
  onChangeGraphicsPreset: (preset: GraphicsPresetId) => void;
  onChangeResolutionScale: (scale: ResolutionScaleOption) => void;
  onChangeAspectRatioMode: (mode: AspectRatioMode) => void;
  onToggleMsaa: () => void;
  onToggleImpactFrame: () => void;
  onToggleJiahaoVoices: () => void;
  onChangeSfxProfile: (profile: SfxProfileId) => void;
  onChangeJiahaoMissPenaltyMode: (mode: JiahaoMissPenaltyMode) => void;
  onToggleKillBroadcast: () => void;
  onChangeFpsLimit: (limit: FpsLimitOption) => void;
  onToggleShowFps: () => void;
  landscapeActive?: boolean;
  onToggleLandscape?: () => void;
  onSelectGrenadeMod: (mod: GrenadeModId) => void;
  onSelectKnifeSkin: (skin: KnifeSkinId) => void;
  onToggleRhythmMode: (enabled: boolean) => void;
  onToggleBulletTime: (enabled: boolean) => void;
  onToggleRecoilJump?: (enabled: boolean) => void;
  onRebindKey: (action: KeyAction, code: string, slot?: KeybindSlot) => void;
  onRebindJiahaoJetKey: (code: string, slot?: KeybindSlot) => void;
  onRebindJiahaoStrobeKey: (code: string, slot?: KeybindSlot) => void;
  onToggleMovementMode: (kind: 'sprint' | 'crouch', enabled: boolean) => void;
  onChangeTacticalStanceMode: (mode: TacticalStanceMode) => void;
  onToggleTacticalStanceTrigger: (toggle: boolean) => void;
  onToggleLaserDefault: (enabled: boolean) => void;
  onToggleFlashlightDefault?: (enabled: boolean) => void;
  onChangeFlashlightTuning?: (power: number, coneScale: number, range: number) => void;
  onToggleStrobeEyeCare?: (enabled: boolean) => void;
  onResetKeybinds: () => void;
  onChangeCrosshairPrefs: (prefs: CrosshairPrefs) => void;
  onResetCrosshairPrefs: () => void;
  onChangeSensitivity: (val: number) => void;
  onChangeAimPrefs: (patch: Partial<AimPrefs>) => void;
  onResetAimPrefs: () => void;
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
  onRetryBoss: () => void;
  onRetryCampaignStage: () => void;
  onRestartCampaignFromStart: () => void;
  onBackTitle: () => void;
  onSaveSlot: (slotIndex: number) => boolean;
  onLoadSlot: (slotIndex: number) => boolean;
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
    case 'vertical-tower':
      return { label: '逃生塔', cls: 'is-citadel' };
    case 'extraction-delve':
      return { label: '深潜', cls: 'is-train' };
    case 'horde-bonk':
      return { label: '割草3D', cls: 'is-sky' };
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
  aspectRatioMode,
  msaaOn,
  impactFrameOn,
  jiahaoVoicesOn,
  sfxProfile,
  jiahaoMissPenaltyMode,
  killBroadcastOn,
  fpsLimit,
  showFps,
  onChangeGraphicsPreset,
  onChangeResolutionScale,
  onChangeAspectRatioMode,
  onToggleMsaa,
  onToggleImpactFrame,
  onToggleJiahaoVoices,
  onChangeSfxProfile,
  onChangeJiahaoMissPenaltyMode,
  onToggleKillBroadcast,
  onChangeFpsLimit,
  onToggleShowFps,
  landscapeActive = false,
  onToggleLandscape,
  onSelectGrenadeMod,
  onSelectKnifeSkin,
  onToggleRhythmMode,
  onToggleBulletTime,
  onToggleRecoilJump,
  onRebindKey,
  onRebindJiahaoJetKey,
  onRebindJiahaoStrobeKey,
  onToggleMovementMode,
  onChangeTacticalStanceMode,
  onToggleTacticalStanceTrigger,
  onToggleLaserDefault,
  onToggleFlashlightDefault,
  onChangeFlashlightTuning,
  onToggleStrobeEyeCare,
  onResetKeybinds,
  onChangeCrosshairPrefs,
  onResetCrosshairPrefs,
  onChangeSensitivity,
  onChangeAimPrefs,
  onResetAimPrefs,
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
  onRetryBoss,
  onRetryCampaignStage,
  onRestartCampaignFromStart,
  onBackTitle,
  onSaveSlot,
  onLoadSlot,
  onToggleTheme,
  onToggleLinework,
  onToggleScan,
  onToggleSound,
}: EndPauseModalProps) {
  const isVictory = hud.phase === 'victory';
  const isGameOver = hud.phase === 'gameover';
  const canRetryBoss = Boolean(hud.canRetryBoss);
  const bossRetryShortLabel =
    hud.gameMode === 'vertical-tower'
      ? '🧊 重战塔顶 Boss'
      : hud.gameMode === 'sky-islands'
        ? '🔥 重战空岛 Boss'
        : hud.gameMode === 'train-heist'
          ? '🚂 重战 5 车 Boss'
          : hud.gameMode === 'extraction-delve'
            ? '🔐 重战深潜 Boss'
            : hud.gameMode === 'horde-bonk'
              ? '⚡ 重战割草 Boss'
              : `⚔ 重战 W${hud.wave} Boss`;
  const bossRetryFullLabel =
    hud.gameMode === 'vertical-tower'
      ? '🧊 直接再战塔顶 Boss（保留构筑）'
      : hud.gameMode === 'sky-islands'
        ? '🔥 直接再战空岛 Boss（保留构筑）'
        : hud.gameMode === 'train-heist'
          ? '🚂 直接再战列车 5 车 Boss（保留构筑）'
          : hud.gameMode === 'extraction-delve'
            ? '🔐 直接再战深潜 5 层 Boss（保留构筑）'
            : hud.gameMode === 'horde-bonk'
              ? '⚡ 直接再战割草 Boss（保留构筑）'
              : `⚔ 直接再战第 ${hud.wave} 波 Boss（保留构筑）`;
  const bossRestartFromZeroLabel =
    hud.gameMode === 'vertical-tower'
      ? '⏮ 从底层 0m 重爬'
      : hud.gameMode === 'sky-islands'
        ? '⏮ 重开空岛本局'
        : hud.gameMode === 'train-heist'
          ? '⏮ 从 1 车重打列车'
          : hud.gameMode === 'extraction-delve'
            ? '⏮ 从第 1 层重开深潜'
            : '⏮ 从头重开本局';
  const [settingsWide, setSettingsWide] = useState(false);

  const primaryRetryRef = useRef<() => void>(() => {});
  primaryRetryRef.current = () => {
    if (canRetryBoss) {
      onRetryBoss();
    } else if (hud.campaignActive) {
      onRetryCampaignStage();
    } else if (hud.gameMode === 'speedrun') {
      onRestartSpeedrun();
    } else {
      onRestart();
    }
  };

  // V12.2.4 Quick-restart keyboard shortcut (R / Enter) on minimal GameOver modal:
  // openedAt is captured ONCE per gameover entry via ref-backed callback (immune to async pointerlock HUD re-renders),
  // ignores modifier chords (Ctrl/Cmd/Alt) and never hijacks Enter when a secondary button/link is focused.
  useEffect(() => {
    if (!isGameOver) return;
    const openedAt = performance.now();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if (performance.now() - openedAt < 350) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.code === 'Enter' && target?.closest('button, a, [role="button"]')) return;
      if (e.code === 'KeyR' || e.code === 'Enter') {
        e.preventDefault();
        primaryRetryRef.current();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isGameOver]);

  const maxStyleInfo = STYLE_RANK_META[hud.maxStyleRankRun];
  const mayhemDef = MAYHEM_LEVELS[hud.mayhemLevel] ?? MAYHEM_LEVELS[0];
  const arenaCfg = ARENA_CONFIGS[hud.arenaId];
  const arenaBadge = formatArenaBadge(hud.arenaId);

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
            : mode === 'vertical-tower'
              ? 'TOWER ESCAPED!'
              : mode === 'extraction-delve'
                ? 'EXTRACTION SECURED!'
                : mode === 'horde-bonk'
                  ? 'HORDE SURVIVED!'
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
                      <span>🏆 再闯一轮 15 关完整战役</span>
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

  // V12.2.4 Dedicated Zero-Scroll Minimal GameOver Modal (prominent instant-retry CTA, zero pause-settings clutter)
  if (isGameOver) {
    const retryLabel = canRetryBoss
      ? bossRetryFullLabel
      : hud.campaignActive
        ? `↻ 重试当前关（${hud.campaignStageIndex + 1}/${hud.campaignTotalStages} · ${hud.campaignCurrentStageName}）`
        : hud.gameMode === 'speedrun'
          ? '⚡ 再跑一次'
          : '↻ 重新再来一次';
    const handlePrimaryRetry = () => {
      if (canRetryBoss) {
        onRetryBoss();
      } else if (hud.campaignActive) {
        onRetryCampaignStage();
      } else if (hud.gameMode === 'speedrun') {
        onRestartSpeedrun();
      } else {
        onRestart();
      }
    };
    const rawBanner = hud.bannerText?.trim() ?? '';
    const deathReason =
      rawBanner.length > 0 && !rawBanner.includes('殊死一搏')
        ? rawBanner
        : `${arenaCfg.name} · ${hud.gameMode === 'speedrun' ? `${hud.speedrunTimerSec.toFixed(2)}s` : `第 ${hud.wave} 波`}`;
    const hasTopRank = typeof hud.lastRunRank === 'number' && hud.lastRunRank >= 1 && hud.lastRunRank <= 5;
    const newCodexCount = hud.newCodexDiscoveries.length;

    return (
      <div className="overlay-backdrop gameover-minimal-backdrop" role="dialog" aria-modal="true" aria-label="突围失败结算">
        <div className="bl-card-wrap gameover-minimal-shell">
          <section className="bl-card gameover-minimal-card">
            <div className="bl-card-inner bl-stage">
              <div className="bl-hazard-bar" aria-hidden="true" />
              <div
                className="bl-rarity-strip"
                style={{ '--card-strip-color': 'var(--bl-flesh)' } as CSSProperties}
              />
              <div className="gameover-minimal-body">
                <header className="gameover-minimal-head">
                  <div className="gameover-minimal-title-row">
                    <span className="bl-skew-badge gameover-minimal-badge">
                      <span>NEW-U RECONSTRUCTION</span>
                    </span>
                    <span className="bl-tag bl-tabular gameover-minimal-stage">
                      {hud.campaignActive
                        ? `战役 ${hud.campaignStageIndex + 1}/${hud.campaignTotalStages}`
                        : `${arenaBadge.label} ${hud.gameMode === 'speedrun' ? `${hud.speedrunTimerSec.toFixed(2)}s` : `W${hud.wave}`}`}
                    </span>
                  </div>
                  <h2 className="gameover-minimal-title">突围失败</h2>
                  <p className="gameover-minimal-reason">{deathReason}</p>
                </header>

                <div className="gameover-stat-row bl-tabular">
                  <div className="gameover-stat-cell">
                    <span className="gameover-stat-label">本局得分</span>
                    <span className="gameover-stat-val is-score">{hud.score.toLocaleString()}</span>
                    <span className="gameover-stat-sub">最高 {hud.bestScore.toLocaleString()}</span>
                  </div>
                  <div className="gameover-stat-cell">
                    <span className="gameover-stat-label">战绩</span>
                    <span className="gameover-stat-val">
                      {hud.kills} 杀 · ◎{hud.headshots}
                    </span>
                    <span className="gameover-stat-sub" style={{ color: maxStyleInfo.color }}>
                      {hud.maxStyleRankRun} {maxStyleInfo.title}
                    </span>
                  </div>
                  <div className="gameover-stat-cell">
                    <span className="gameover-stat-label">秘藏碎片</span>
                    <span className="gameover-stat-val is-shard">+{hud.runShardsEarned} 💎</span>
                    <span className="gameover-stat-sub">库存 {hud.meta.vaultShards}</span>
                  </div>
                </div>

                {(hasTopRank || newCodexCount > 0) && (
                  <div className="gameover-highlight-row bl-tabular" role="status">
                    {hasTopRank && (
                      <span className="bl-tag is-armor">🏆 刷新榜单第 #{hud.lastRunRank} 名</span>
                    )}
                    {newCodexCount > 0 && (
                      <span className="bl-tag is-shield">★ 新解锁 {newCodexCount} 件红字图鉴</span>
                    )}
                  </div>
                )}

                <div className="gameover-actions">
                  <button
                    type="button"
                    className="bl-btn is-primary gameover-retry-btn"
                    onClick={handlePrimaryRetry}
                  >
                    <span className="gameover-retry-inner">
                      <span>{retryLabel}</span>
                      <kbd className="gameover-keycap">R / Enter</kbd>
                    </span>
                  </button>

                  <div className="gameover-secondary-row">
                    {canRetryBoss && hud.campaignActive && (
                      <button
                        type="button"
                        className="bl-btn gameover-sec-btn"
                        onClick={onRetryCampaignStage}
                      >
                        <span>🚩 从头重试本关</span>
                      </button>
                    )}
                    {canRetryBoss && !hud.campaignActive && (
                      <button
                        type="button"
                        className="bl-btn gameover-sec-btn"
                        onClick={onRestart}
                      >
                        <span>{bossRestartFromZeroLabel}</span>
                      </button>
                    )}
                    {hud.campaignActive && (
                      <button
                        type="button"
                        className="bl-btn gameover-sec-btn"
                        onClick={onRestartCampaignFromStart}
                      >
                        <span>⏮ 从第 1 关重开</span>
                      </button>
                    )}
                    {!hud.campaignActive && hud.gameMode === 'speedrun' && hud.speedrunRushActive && (
                      <button
                        type="button"
                        className="bl-btn gameover-sec-btn"
                        onClick={onRestartSpeedrunRush}
                      >
                        <span>⏮ 重置马拉松</span>
                      </button>
                    )}
                    <button
                      type="button"
                      className="bl-btn gameover-sec-btn"
                      onClick={onBackTitle}
                    >
                      <span>换猎人 / 回大厅</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>
    );
  }

  return (
    <div className="overlay-backdrop" role="dialog" aria-modal="true" aria-label="战术暂停与设置">
      <div className={`bl-card-wrap ${settingsWide ? 'modal-wide' : 'modal-settings'}`}>
        <section className="bl-card">
          <div className="bl-card-inner bl-stage modal-scroll-card">
            <div className="bl-hazard-bar" aria-hidden="true" />
            <header className="bl-card-head">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <span className="bl-skew-badge">
                  <span>ECHO-4 PAUSED</span>
                </span>
                <span style={{ fontSize: 14, fontWeight: 900 }}>战术暂停 · 设置</span>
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
                {hud.mayhemLevel > 0 && (
                  <span className="bl-tag bl-tabular is-flesh" style={{ fontSize: 10.5, padding: '1px 6px' }}>
                    {mayhemDef.badge}
                  </span>
                )}
                {hud.dailySeed && (
                  <span className="bl-tag is-shield bl-tabular" style={{ fontSize: 10.5, padding: '1px 6px' }}>
                    DAILY
                  </span>
                )}
              </div>
            </header>

            <div
              className="bl-rarity-strip"
              style={{ '--card-strip-color': 'var(--bl-echo)' } as CSSProperties}
            />

            {/* Compact Single-Row Live Battle Summary */}
            <div className="pause-summary-strip bl-tabular">
              <div className="pause-summary-item">
                <span className="pause-summary-k">得分</span>
                <span className="pause-summary-v is-accent">{hud.score.toLocaleString()}</span>
              </div>
              <div className="pause-summary-item">
                <span className="pause-summary-k">进度</span>
                <span className="pause-summary-v">
                  {arenaBadge.label} {hud.gameMode === 'speedrun' ? `${hud.speedrunTimerSec.toFixed(1)}s` : `W${hud.wave}`} · {hud.kills}杀 / ◎{hud.headshots}
                </span>
              </div>
              <div className="pause-summary-item">
                <span className="pause-summary-k">评级</span>
                <span className="pause-summary-v" style={{ color: maxStyleInfo.color }}>
                  {hud.maxStyleRankRun}
                </span>
              </div>
              <div className="pause-summary-item">
                <span className="pause-summary-k">碎片</span>
                <span className="pause-summary-v is-accent">+{hud.runShardsEarned} 💎</span>
              </div>
            </div>

            <div className="modal-scroll-body pause-settings-body">
              <SettingsTabs
                mode="pause"
                selectedHunter={hud.hunterId}
                selectedGrenadeMod={hud.grenadeMod}
                selectedKnifeSkin={hud.knifeSkin}
                controlPrefs={hud.controlPrefs}
                crosshairPrefs={hud.crosshairPrefs}
                sensitivity={hud.sensitivity}
                aimPrefs={hud.aimPrefs}
                aspectRatioMode={aspectRatioMode}
                masterVolume={hud.masterVolume}
                musicVolume={hud.musicVolume}
                musicSelection={hud.musicSelection}
                activeMusicTrackId={hud.activeMusicTrackId}
                activeMusicTrackName={hud.activeMusicTrackName}
                activeMusicBpm={hud.activeMusicBpm}
                soundOn={soundOn}
                theme={theme}
                linework={linework}
                scanOn={scanOn}
                touchModePref={touchModePref}
                landscapeActive={landscapeActive}
                graphicsPreset={graphicsPreset}
                resolutionScale={resolutionScale}
                msaaOn={msaaOn}
                impactFrameOn={impactFrameOn}
                jiahaoVoicesOn={jiahaoVoicesOn}
                sfxProfile={sfxProfile}
                jiahaoMissPenaltyMode={jiahaoMissPenaltyMode}
                killBroadcastOn={killBroadcastOn}
                fpsLimit={fpsLimit}
                showFps={showFps}
                rhythmMode={hud.rhythmMode}
                bulletTimeMode={hud.bulletTimeMode}
                recoilJumpEnabled={hud.recoilJumpEnabled}
                leaderboard={hud.leaderboard}
                onChangeSensitivity={onChangeSensitivity}
                onChangeAimPrefs={onChangeAimPrefs}
                onResetAimPrefs={onResetAimPrefs}
                onChangeAspectRatioMode={onChangeAspectRatioMode}
                onChangeMasterVolume={onChangeMasterVolume}
                onChangeMusicVolume={onChangeMusicVolume}
                onChangeMusicSelection={onChangeMusicSelection}
                onToggleSound={onToggleSound}
                onToggleTheme={onToggleTheme}
                onToggleLinework={onToggleLinework}
                onToggleScan={onToggleScan}
                onCycleTouchMode={onCycleTouchMode}
                onToggleLandscape={onToggleLandscape}
                onChangeGraphicsPreset={onChangeGraphicsPreset}
                onChangeResolutionScale={onChangeResolutionScale}
                onToggleMsaa={onToggleMsaa}
                onToggleImpactFrame={onToggleImpactFrame}
                onToggleJiahaoVoices={onToggleJiahaoVoices}
                onChangeSfxProfile={onChangeSfxProfile}
                onChangeJiahaoMissPenaltyMode={onChangeJiahaoMissPenaltyMode}
                onToggleKillBroadcast={onToggleKillBroadcast}
                onChangeFpsLimit={onChangeFpsLimit}
                onToggleShowFps={onToggleShowFps}
                onSelectGrenadeMod={onSelectGrenadeMod}
                onSelectKnifeSkin={onSelectKnifeSkin}
                onToggleRhythmMode={onToggleRhythmMode}
                onToggleBulletTime={onToggleBulletTime}
                onToggleRecoilJump={onToggleRecoilJump}
                onRebindKey={onRebindKey}
                onRebindJiahaoJetKey={onRebindJiahaoJetKey}
                onRebindJiahaoStrobeKey={onRebindJiahaoStrobeKey}
                onToggleMovementMode={onToggleMovementMode}
                onChangeTacticalStanceMode={onChangeTacticalStanceMode}
                onToggleTacticalStanceTrigger={onToggleTacticalStanceTrigger}
                onToggleLaserDefault={onToggleLaserDefault}
                onToggleFlashlightDefault={onToggleFlashlightDefault}
                onChangeFlashlightTuning={onChangeFlashlightTuning}
                onToggleStrobeEyeCare={onToggleStrobeEyeCare}
                onResetKeybinds={onResetKeybinds}
                onChangeCrosshairPrefs={onChangeCrosshairPrefs}
                onResetCrosshairPrefs={onResetCrosshairPrefs}
                onWideChange={setSettingsWide}
              />
              <SaveSlotsPanel mode="pause" onSaveSlot={onSaveSlot} onLoadSlot={onLoadSlot} />
            </div>

            <footer className="settings-sticky-footer">
              <button type="button" className="bl-btn is-primary" onClick={onResume}>
                <span>▶ 继续战斗</span>
              </button>
              <div className="settings-sticky-secondary">
                {canRetryBoss && (
                  <button
                    type="button"
                    className="bl-btn is-compact is-danger"
                    onClick={onRetryBoss}
                  >
                    <span>{bossRetryShortLabel}</span>
                  </button>
                )}
                {hud.campaignActive ? (
                  <>
                    <button
                      type="button"
                      className="bl-btn is-compact is-shield"
                      onClick={onRetryCampaignStage}
                    >
                      <span>🚩 重试本关</span>
                    </button>
                    <button
                      type="button"
                      className="bl-btn is-compact"
                      onClick={onRestartCampaignFromStart}
                    >
                      <span>⏮ 重开战役</span>
                    </button>
                  </>
                ) : (
                  <>
                    {hud.gameMode === 'speedrun' && (
                      <button
                        type="button"
                        className="bl-btn is-compact is-shield"
                        onClick={onRestartSpeedrun}
                      >
                        <span>⚡ 重开本关</span>
                      </button>
                    )}
                    {hud.gameMode === 'speedrun' && hud.speedrunRushActive && (
                      <button
                        type="button"
                        className="bl-btn is-compact"
                        onClick={onRestartSpeedrunRush}
                      >
                        <span>⏮ 重置马拉松</span>
                      </button>
                    )}
                    {hud.gameMode !== 'speedrun' && (
                      <button
                        type="button"
                        className="bl-btn is-compact is-shield"
                        onClick={onRestart}
                      >
                        <span>↻ 再来一局</span>
                      </button>
                    )}
                  </>
                )}
                <button type="button" className="bl-btn is-compact" onClick={onBackTitle}>
                  <span>换猎人 / 回大厅</span>
                </button>
              </div>
            </footer>
          </div>
        </section>
      </div>
    </div>
  );
}
