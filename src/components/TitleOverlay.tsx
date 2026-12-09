import { useState, type CSSProperties } from 'react';
import { formatKeyCode } from '../game/keybinds';
import {
  formatDurationClock,
  HUNTER_CLASSES,
  JIAHAO_MISS_PENALTY_TIERS,
  loadSpeedrunRecords,
  RARITY_TABLE,
  SPEEDRUN_COURSE_MAP,
  SPEEDRUN_COURSES,
  TRAIN_ROUTE_MAP,
  TRAIN_ROUTES,
} from '../game/lootGenerator';
import type {
  ArenaId,
  ControlPrefs,
  CrosshairPrefs,
  FpsLimitOption,
  GameModeId,
  GraphicsPresetId,
  GrenadeModId,
  HunterId,
  JiahaoMissPenaltyMode,
  KeyAction,
  KnifeSkinId,
  LeaderboardEntry,
  LineworkMode,
  MayhemLevel,
  MetaProgression,
  MusicSelectionId,
  MusicTrackId,
  ResolutionScaleOption,
  SfxProfileId,
  SpeedrunBestRecord,
  SpeedrunCourseId,
  TacticalStanceMode,
  ThemeMode,
  TrainRouteId,
  VaultStashState,
} from '../game/types';
import { SettingsTabs } from './SettingsTabs';

interface TitleOverlayProps {
  selectedGameMode: GameModeId;
  selectedArena: ArenaId;
  selectedTrainRoute: TrainRouteId;
  selectedSpeedrunCourse: SpeedrunCourseId;
  speedrunRushEnabled: boolean;
  speedrunRushBest: SpeedrunBestRecord | null;
  campaignEnabled: boolean;
  campaignBest: SpeedrunBestRecord | null;
  selectedHunter: HunterId;
  selectedGrenadeMod: GrenadeModId;
  selectedKnifeSkin: KnifeSkinId;
  controlPrefs: ControlPrefs;
  crosshairPrefs: CrosshairPrefs;
  bestScore: number;
  leaderboard: LeaderboardEntry[];
  sensitivity: number;
  masterVolume: number;
  musicVolume: number;
  musicSelection: MusicSelectionId;
  activeMusicTrackId: MusicTrackId;
  activeMusicTrackName: string;
  activeMusicBpm: number;
  mayhemLevel: MayhemLevel;
  dailySeed: string | null;
  rhythmMode: boolean;
  bulletTimeMode: boolean;
  recoilJumpEnabled: boolean;
  towerAdrenalineEnabled: boolean;
  towerBest: SpeedrunBestRecord | null;
  stashState: VaultStashState;
  selectedStashLoadoutUids: string[];
  hordeBestKills: number;
  meta: MetaProgression;
  theme: ThemeMode;
  linework: LineworkMode;
  scanOn: boolean;
  soundOn: boolean;
  touchModePref: 'auto' | 'on' | 'off';
  graphicsPreset: GraphicsPresetId;
  resolutionScale: ResolutionScaleOption;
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
  onToggleMsaa: () => void;
  onToggleImpactFrame: () => void;
  onToggleJiahaoVoices: () => void;
  onChangeSfxProfile: (profile: SfxProfileId) => void;
  onChangeJiahaoMissPenaltyMode: (mode: JiahaoMissPenaltyMode) => void;
  onToggleKillBroadcast: () => void;
  onChangeFpsLimit: (limit: FpsLimitOption) => void;
  onToggleShowFps: () => void;
  onCycleTouchMode: () => void;
  touchActive?: boolean;
  landscapeActive?: boolean;
  onToggleLandscape?: () => void;
  onSelectGameMode: (mode: GameModeId) => void;
  onSelectArena: (arenaId: ArenaId) => void;
  onSelectTrainRoute: (routeId: TrainRouteId) => void;
  onSelectSpeedrunCourse: (courseId: SpeedrunCourseId) => void;
  onToggleSpeedrunRush: (enabled: boolean) => void;
  onToggleCampaign: (enabled: boolean) => void;
  onStartCampaign: () => void;
  onSelectHunter: (id: HunterId) => void;
  onSelectGrenadeMod: (mod: GrenadeModId) => void;
  onSelectKnifeSkin: (skin: KnifeSkinId) => void;
  onSetMayhemLevel: (level: MayhemLevel) => void;
  onToggleDailySeed: (enabled: boolean) => void;
  onToggleRhythmMode: (enabled: boolean) => void;
  onToggleBulletTime: (enabled: boolean) => void;
  onToggleRecoilJump: (enabled: boolean) => void;
  onToggleTowerAdrenaline: (enabled: boolean) => void;
  onToggleStashLoadoutUid: (uid: string) => void;
  onDeleteStashItem: (uid: string) => void;
  onOpenCodex: () => void;
  onRebindKey: (action: KeyAction, code: string) => void;
  onRebindJiahaoJetKey: (code: string) => void;
  onToggleMovementMode: (kind: 'sprint' | 'crouch', enabled: boolean) => void;
  onChangeTacticalStanceMode: (mode: TacticalStanceMode) => void;
  onToggleTacticalStanceTrigger: (toggle: boolean) => void;
  onToggleLaserDefault: (enabled: boolean) => void;
  onOpenJiahaoSetup: () => void;
  onResetKeybinds: () => void;
  onChangeCrosshairPrefs: (prefs: CrosshairPrefs) => void;
  onResetCrosshairPrefs: () => void;
  onChangeSensitivity: (val: number) => void;
  onChangeMasterVolume: (val: number) => void;
  onChangeMusicVolume: (val: number) => void;
  onChangeMusicSelection: (sel: MusicSelectionId) => void;
  onStart: () => void;
  onToggleTheme: () => void;
  onToggleLinework: () => void;
  onToggleScan: () => void;
  onToggleSound: () => void;
}

const ARENA_PILLS: readonly { id: ArenaId; label: string }[] = [
  { id: 'plaza', label: '霓虹广场 · W1' },
  { id: 'citadel', label: '高塔堡垒 · W6' },
];

const TRAIN_PILL_LABELS: Record<TrainRouteId, string> = {
  'train-heist': '沙漠劫案',
  'train-orbital': '轨道磁浮',
  'train-foundry': '熔炉双核',
};

const SPEEDRUN_PILL_LABELS: Record<SpeedrunCourseId, string> = {
  'speedrun-1': '01 霓虹冲刺',
  'speedrun-2': '02 螺旋天塔',
  'speedrun-3': '03 飞索深渊',
  'speedrun-4': '04 激光廊道',
  'speedrun-5': '05 终极天穹',
};

const HUNTER_SKILL_SHORT: Record<HunterId, string> = {
  vex: '子弹时间弱点锁头 · 爆头续时',
  titan: '聚怪砸地 · 单向增伤护盾墙',
  rift: '拔刀超频 · 零冷滑铲月牙剑气',
  jiahao: '无限弹拉栓 AWM · 战术镭射与据枪 · 喷气刷新 · G 磁吸 C4 · 默认龙游步',
};

export function TitleOverlay({
  selectedGameMode,
  selectedArena,
  selectedTrainRoute,
  selectedSpeedrunCourse,
  speedrunRushEnabled,
  speedrunRushBest,
  campaignEnabled,
  campaignBest,
  selectedHunter,
  selectedGrenadeMod,
  selectedKnifeSkin,
  controlPrefs,
  crosshairPrefs,
  bestScore,
  leaderboard,
  sensitivity,
  masterVolume,
  musicVolume,
  musicSelection,
  activeMusicTrackId,
  activeMusicTrackName,
  activeMusicBpm,
  mayhemLevel,
  dailySeed,
  rhythmMode,
  bulletTimeMode,
  recoilJumpEnabled,
  towerAdrenalineEnabled,
  towerBest,
  stashState,
  selectedStashLoadoutUids,
  hordeBestKills,
  meta,
  theme,
  linework,
  scanOn,
  soundOn,
  touchModePref,
  graphicsPreset,
  resolutionScale,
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
  onToggleMsaa,
  onToggleImpactFrame,
  onToggleJiahaoVoices,
  onChangeSfxProfile,
  onChangeJiahaoMissPenaltyMode,
  onToggleKillBroadcast,
  onChangeFpsLimit,
  onToggleShowFps,
  onCycleTouchMode,
  touchActive = false,
  landscapeActive = false,
  onToggleLandscape,
  onSelectGameMode,
  onSelectArena,
  onSelectTrainRoute,
  onSelectSpeedrunCourse,
  onToggleSpeedrunRush,
  onToggleCampaign,
  onStartCampaign,
  onSelectHunter,
  onSelectGrenadeMod,
  onSelectKnifeSkin,
  onSetMayhemLevel,
  onToggleDailySeed,
  onToggleRhythmMode,
  onToggleBulletTime,
  onToggleRecoilJump,
  onToggleTowerAdrenaline,
  onToggleStashLoadoutUid,
  onDeleteStashItem,
  onOpenCodex,
  onRebindKey,
  onRebindJiahaoJetKey,
  onToggleMovementMode,
  onChangeTacticalStanceMode,
  onToggleTacticalStanceTrigger,
  onToggleLaserDefault,
  onOpenJiahaoSetup,
  onResetKeybinds,
  onChangeCrosshairPrefs,
  onResetCrosshairPrefs,
  onChangeSensitivity,
  onChangeMasterVolume,
  onChangeMusicVolume,
  onChangeMusicSelection,
  onStart,
  onToggleTheme,
  onToggleLinework,
  onToggleScan,
  onToggleSound,
}: TitleOverlayProps) {
  const [showSettings, setShowSettings] = useState(false);

  const kb = controlPrefs.keybinds;
  const kNova = formatKeyCode(kb.nova);
  const kGrenade = formatKeyCode(kb.grenade);
  const kJiahaoJet = formatKeyCode(controlPrefs.jiahaoJetKey);
  const kTac = formatKeyCode(kb.tacticalStance);
  const kLaser = formatKeyCode(kb.toggleLaser);
  const standardHunters = HUNTER_CLASSES.filter((h) => h.id !== 'jiahao');
  const jiahaoHunter = HUNTER_CLASSES.find((h) => h.id === 'jiahao') ?? null;

  const isDailyOn = Boolean(dailySeed);
  const speedrunRecords = loadSpeedrunRecords();
  const activeSpeedrunCourse = SPEEDRUN_COURSE_MAP[selectedSpeedrunCourse] ?? SPEEDRUN_COURSES[0];
  const activeTrainRoute = TRAIN_ROUTE_MAP[selectedTrainRoute] ?? TRAIN_ROUTES[0];

  const activeJiahaoPenalty =
    JIAHAO_MISS_PENALTY_TIERS.find((t) => t.id === jiahaoMissPenaltyMode) ?? JIAHAO_MISS_PENALTY_TIERS[2];

  const activeModifiers: string[] = [];
  if (mayhemLevel > 0) activeModifiers.push(`M${mayhemLevel}`);
  if (bulletTimeMode) activeModifiers.push('子弹时间');
  if (rhythmMode) activeModifiers.push('节拍模式');
  if (isDailyOn) activeModifiers.push('每日种子');
  if (selectedHunter === 'jiahao' && jiahaoMissPenaltyMode !== 'escalating') {
    activeModifiers.push(`空枪:${activeJiahaoPenalty.label}`);
  }

  const launchCtaLabel = (() => {
    if (campaignEnabled) return '▶ 开始完整战役';
    if (selectedGameMode === 'arena') {
      return `▶ 开始 · ${selectedArena === 'citadel' ? '高塔堡垒' : '霓虹广场'}`;
    }
    if (selectedGameMode === 'sky-islands') return '▶ 开始浮空群岛';
    if (selectedGameMode === 'train-heist') return `▶ 登车 · ${activeTrainRoute.shortName}`;
    if (selectedGameMode === 'vertical-tower') return '▶ 登塔 · 熔岩逃生';
    if (selectedGameMode === 'extraction-delve') {
      return selectedStashLoadoutUids.length > 0
        ? `▶ 带入 ${selectedStashLoadoutUids.length} 件深潜`
        : '▶ 开始秘藏深潜';
    }
    if (selectedGameMode === 'horde-bonk') return '▶ 开启 3D 割草潮汐';
    return speedrunRushEnabled ? '▶ 开始 5 关连闯' : `▶ 开始 · ${activeSpeedrunCourse.name}`;
  })();

  const handleLaunch = () => {
    if (campaignEnabled) {
      onStartCampaign();
    } else {
      onStart();
    }
  };

  return (
    <div className="overlay-backdrop title-backdrop" role="dialog" aria-label="凯罗斯秘藏猎手 3D 开始界面">
      <div className="bl-card-wrap title-shell">
        <section className="bl-card">
          <div className="bl-card-inner modal-scroll-card title-card-inner">
            {/* Compact 1-Row Header */}
            <header className="title-header">
              <div className="title-brand">
                <h1 className="title-main bl-hero-ink">凯罗斯秘藏猎手 3D</h1>
                {bestScore > 0 && (
                  <span className="title-best-score bl-tabular">
                    最高分 {bestScore.toLocaleString()}
                  </span>
                )}
              </div>

              <div className="title-util-actions">
                <button
                  type="button"
                  className="bl-btn is-compact title-util-btn"
                  onClick={onOpenCodex}
                >
                  <span>图鉴</span>
                  {meta.vaultShards > 0 && (
                    <span className="title-shard-hint bl-tabular">💎{meta.vaultShards}</span>
                  )}
                </button>
                <button
                  type="button"
                  className={`bl-btn is-compact title-util-btn ${showSettings ? 'is-primary' : ''}`}
                  aria-expanded={showSettings}
                  onClick={() => setShowSettings((v) => !v)}
                >
                  <span>{showSettings ? '← 返回大厅' : '⚙ 设置'}</span>
                </button>
                {touchActive && onToggleLandscape && (
                  <button
                    type="button"
                    className={`bl-btn is-compact title-util-btn ${landscapeActive ? 'is-shield' : ''}`}
                    aria-pressed={landscapeActive}
                    onClick={onToggleLandscape}
                  >
                    <span>{landscapeActive ? '退出横屏' : '横屏'}</span>
                  </button>
                )}
                <button
                  type="button"
                  className="bl-btn is-compact title-util-btn"
                  aria-label={soundOn ? '关闭音效' : '开启音效'}
                  aria-pressed={soundOn}
                  onClick={onToggleSound}
                >
                  <span>{soundOn ? '🔊' : '🔇'}</span>
                </button>
              </div>
            </header>

            {showSettings ? (
              <>
                <div className="title-body modal-scroll-body">
                  <SettingsTabs
                    mode="title"
                    selectedHunter={selectedHunter}
                    selectedGrenadeMod={selectedGrenadeMod}
                    selectedKnifeSkin={selectedKnifeSkin}
                    controlPrefs={controlPrefs}
                    crosshairPrefs={crosshairPrefs}
                    sensitivity={sensitivity}
                    masterVolume={masterVolume}
                    musicVolume={musicVolume}
                    musicSelection={musicSelection}
                    activeMusicTrackId={activeMusicTrackId}
                    activeMusicTrackName={activeMusicTrackName}
                    activeMusicBpm={activeMusicBpm}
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
                    rhythmMode={rhythmMode}
                    bulletTimeMode={bulletTimeMode}
                    recoilJumpEnabled={recoilJumpEnabled}
                    mayhemLevel={mayhemLevel}
                    dailySeed={dailySeed}
                    leaderboard={leaderboard}
                    onChangeSensitivity={onChangeSensitivity}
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
                    onSetMayhemLevel={onSetMayhemLevel}
                    onToggleDailySeed={onToggleDailySeed}
                    onRebindKey={onRebindKey}
                    onRebindJiahaoJetKey={onRebindJiahaoJetKey}
                    onToggleMovementMode={onToggleMovementMode}
                    onChangeTacticalStanceMode={onChangeTacticalStanceMode}
                    onToggleTacticalStanceTrigger={onToggleTacticalStanceTrigger}
                    onToggleLaserDefault={onToggleLaserDefault}
                    onOpenJiahaoSetup={onOpenJiahaoSetup}
                    onResetKeybinds={onResetKeybinds}
                    onChangeCrosshairPrefs={onChangeCrosshairPrefs}
                    onResetCrosshairPrefs={onResetCrosshairPrefs}
                  />
                </div>
                <footer className="settings-sticky-footer">
                  <button
                    type="button"
                    className="bl-btn is-compact"
                    onClick={() => setShowSettings(false)}
                  >
                    <span>← 返回选关</span>
                  </button>
                  <div className="settings-sticky-secondary">
                    {activeModifiers.length > 0 && (
                      <span className="title-active-mods bl-tabular">
                        {activeModifiers.join(' · ')}
                      </span>
                    )}
                    <button
                      type="button"
                      className="bl-btn is-primary"
                      onClick={handleLaunch}
                    >
                      <span>{launchCtaLabel}</span>
                    </button>
                  </div>
                </footer>
              </>
            ) : (
            <div className="title-body modal-scroll-body">
              {/* Unified 5-Mode Single-Row Tab Bar + Contextual Sub-Bar */}
              <div className="title-mode-block">
                <div className="title-mode-tabs" role="group" aria-label="选择游戏模式">
                  <button
                    type="button"
                    className={`title-mode-tab ${campaignEnabled ? 'is-active' : ''}`}
                    aria-pressed={campaignEnabled}
                    onClick={() => onToggleCampaign(true)}
                  >
                    完整战役
                  </button>
                  <button
                    type="button"
                    className={`title-mode-tab ${!campaignEnabled && selectedGameMode === 'arena' ? 'is-active' : ''}`}
                    aria-pressed={!campaignEnabled && selectedGameMode === 'arena'}
                    onClick={() => onSelectGameMode('arena')}
                  >
                    竞技场
                  </button>
                  <button
                    type="button"
                    className={`title-mode-tab ${!campaignEnabled && selectedGameMode === 'sky-islands' ? 'is-active' : ''}`}
                    aria-pressed={!campaignEnabled && selectedGameMode === 'sky-islands'}
                    onClick={() => onSelectGameMode('sky-islands')}
                  >
                    浮空群岛
                  </button>
                  <button
                    type="button"
                    className={`title-mode-tab ${!campaignEnabled && selectedGameMode === 'train-heist' ? 'is-active' : ''}`}
                    aria-pressed={!campaignEnabled && selectedGameMode === 'train-heist'}
                    onClick={() => onSelectGameMode('train-heist')}
                  >
                    武装列车
                  </button>
                  <button
                    type="button"
                    className={`title-mode-tab ${!campaignEnabled && selectedGameMode === 'speedrun' ? 'is-active' : ''}`}
                    aria-pressed={!campaignEnabled && selectedGameMode === 'speedrun'}
                    onClick={() => onSelectGameMode('speedrun')}
                  >
                    极限跑酷
                  </button>
                  <button
                    type="button"
                    className={`title-mode-tab ${!campaignEnabled && selectedGameMode === 'vertical-tower' ? 'is-active' : ''}`}
                    aria-pressed={!campaignEnabled && selectedGameMode === 'vertical-tower'}
                    onClick={() => onSelectGameMode('vertical-tower')}
                  >
                    🌋 逃生塔
                  </button>
                  <button
                    type="button"
                    className={`title-mode-tab ${!campaignEnabled && selectedGameMode === 'extraction-delve' ? 'is-active' : ''}`}
                    aria-pressed={!campaignEnabled && selectedGameMode === 'extraction-delve'}
                    onClick={() => onSelectGameMode('extraction-delve')}
                  >
                    🔐 秘藏深潜
                  </button>
                  <button
                    type="button"
                    className={`title-mode-tab ${!campaignEnabled && selectedGameMode === 'horde-bonk' ? 'is-active' : ''}`}
                    aria-pressed={!campaignEnabled && selectedGameMode === 'horde-bonk'}
                    onClick={() => onSelectGameMode('horde-bonk')}
                  >
                    ⚔ 3D 割草
                  </button>
                </div>

                {/* Contextual Sub-Bar */}
                <div className="title-sub-bar">
                  {campaignEnabled && (
                    <>
                      <span className="title-sub-note">
                        11 关连闯：竞技场 → 空岛 → 3 列专列 → 跑酷
                      </span>
                      {campaignBest && (
                        <span
                          className={`title-medal-mini is-${campaignBest.medal.toLowerCase()} bl-tabular`}
                        >
                          {campaignBest.medal} · {formatDurationClock(campaignBest.bestTimeSec, true)}
                        </span>
                      )}
                    </>
                  )}

                  {!campaignEnabled && selectedGameMode === 'arena' && (
                    <div className="title-sub-pills" role="group" aria-label="选择竞技场战区">
                      {ARENA_PILLS.map((stage) => {
                        const active = selectedArena === stage.id;
                        return (
                          <button
                            key={stage.id}
                            type="button"
                            className={`title-sub-pill bl-tabular ${active ? 'is-selected' : ''}`}
                            aria-pressed={active}
                            onClick={() => onSelectArena(stage.id)}
                          >
                            {stage.label}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {!campaignEnabled && selectedGameMode === 'sky-islands' && (
                    <span className="title-sub-note">
                      9 座浮空岛 · 摧毁 5 核挑战飞行执政官
                    </span>
                  )}

                  {!campaignEnabled && selectedGameMode === 'train-heist' && (
                    <div className="title-sub-pills" role="group" aria-label="选择武装专列">
                      {TRAIN_ROUTES.map((route) => {
                        const active = route.id === selectedTrainRoute;
                        return (
                          <button
                            key={route.id}
                            type="button"
                            className={`title-sub-pill ${active ? 'is-selected' : ''}`}
                            aria-pressed={active}
                            onClick={() => onSelectTrainRoute(route.id)}
                          >
                            {TRAIN_PILL_LABELS[route.id]}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {!campaignEnabled && selectedGameMode === 'speedrun' && (
                    <div className="title-sub-pills" role="group" aria-label="选择跑酷赛道">
                      <button
                        type="button"
                        className={`title-sub-pill ${speedrunRushEnabled ? 'is-selected' : ''}`}
                        aria-pressed={speedrunRushEnabled}
                        onClick={() => onToggleSpeedrunRush(true)}
                      >
                        <span>5 关连闯</span>
                        {speedrunRushBest && (
                          <span
                            className={`title-medal-mini is-${speedrunRushBest.medal.toLowerCase()} bl-tabular`}
                          >
                            {speedrunRushBest.medal}
                          </span>
                        )}
                      </button>
                      {SPEEDRUN_COURSES.map((course) => {
                        const active = !speedrunRushEnabled && course.id === selectedSpeedrunCourse;
                        const rec = speedrunRecords[course.id];
                        return (
                          <button
                            key={course.id}
                            type="button"
                            className={`title-sub-pill bl-tabular ${active ? 'is-selected' : ''}`}
                            aria-pressed={active}
                            onClick={() => onSelectSpeedrunCourse(course.id)}
                          >
                            <span>{SPEEDRUN_PILL_LABELS[course.id]}</span>
                            {rec && (
                              <span
                                className={`title-medal-mini is-${rec.medal.toLowerCase()} bl-tabular`}
                              >
                                {rec.medal}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {!campaignEnabled && selectedGameMode === 'vertical-tower' && (
                    <div className="v13-subbar-row">
                      <span className="title-sub-note">
                        102m 五层竖井 · 熔岩上升追击 · 塔顶魔方矩阵 Boss
                      </span>
                      <div className="title-sub-pills">
                        <button
                          type="button"
                          className={`title-sub-pill ${towerAdrenalineEnabled ? 'is-selected' : ''}`}
                          aria-pressed={towerAdrenalineEnabled}
                          onClick={() => onToggleTowerAdrenaline(!towerAdrenalineEnabled)}
                        >
                          ⏱ 10s 击杀续命：{towerAdrenalineEnabled ? '开' : '关'}
                        </button>
                        {towerBest && (
                          <span
                            className={`title-medal-mini is-${towerBest.medal.toLowerCase()} bl-tabular`}
                          >
                            {towerBest.medal} · {formatDurationClock(towerBest.bestTimeSec, true)}
                          </span>
                        )}
                      </div>
                    </div>
                  )}

                  {!campaignEnabled && selectedGameMode === 'extraction-delve' && (
                    <div className="v13-delve-subbar">
                      <div className="v13-subbar-row">
                        <span className="title-sub-note">
                          5 层高危搜打撤 · 绿门 15s 撤离存仓 / 红门深潜翻倍 · 1 格安全箱防爆
                        </span>
                        <span className="bl-tag is-armor bl-tabular" style={{ fontSize: 10.5, padding: '1px 6px' }}>
                          保险库 {stashState.items.length}/{stashState.maxCapacity} · 撤离 {stashState.totalExtractions} 次 · 最深 D{stashState.deepestDelve}
                        </span>
                      </div>
                      {stashState.items.length > 0 && (
                        <div className="v13-stash-picker" role="group" aria-label="局外保险库带入装备（最多 3 件）">
                          <span className="v13-stash-picker-label bl-tabular">
                            带入配装 ({selectedStashLoadoutUids.length}/3)：
                          </span>
                          {stashState.items.map((entry) => {
                            const selected = selectedStashLoadoutUids.includes(entry.uid);
                            const rar =
                              entry.kind === 'weapon'
                                ? RARITY_TABLE[entry.weapon.rarity]
                                : RARITY_TABLE[entry.chip.rarity];
                            const col = theme === 'light' ? rar.lightHex : rar.hex;
                            const label =
                              entry.kind === 'weapon'
                                ? `🔫 ${entry.weapon.name}`
                                : `🧩 ${entry.chip.shortTag}`;
                            return (
                              <div
                                key={entry.uid}
                                className={`v13-stash-pill ${selected ? 'is-selected' : ''}`}
                                style={{ '--stash-color': col } as CSSProperties}
                              >
                                <button
                                  type="button"
                                  className="v13-stash-pill-main"
                                  aria-pressed={selected}
                                  onClick={() => onToggleStashLoadoutUid(entry.uid)}
                                  title={
                                    entry.kind === 'weapon'
                                      ? `${entry.weapon.name} (战力 ${entry.weapon.itemScore}) — 点击选中带入深潜`
                                      : entry.chip.desc
                                  }
                                >
                                  <span>{selected ? '✓ ' : ''}{label}</span>
                                </button>
                                <button
                                  type="button"
                                  className="v13-stash-pill-del"
                                  aria-label={`从保险库移除 ${label}`}
                                  onClick={() => onDeleteStashItem(entry.uid)}
                                >
                                  ✕
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}

                  {!campaignEnabled && selectedGameMode === 'horde-bonk' && (
                    <div className="v13-subbar-row">
                      <span className="title-sub-note">
                        5 分钟 3D 割草潮汐 · 磁吸经验晶石 · 4 大自动副武器 · 3 分执政官 + 5 分魔方
                      </span>
                      {hordeBestKills > 0 && (
                        <span className="bl-tag is-shield bl-tabular" style={{ fontSize: 10.5, padding: '1px 7px' }}>
                          🏆 最高击杀 {hordeBestKills}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* 3 Standard Hunters (compact 3-col row) + Prominent Full-Width Jiahao Mode Showcase Card */}
              <div className="hunter-picker-stack" role="group" aria-label="选择秘藏猎人">
                <div className="hunter-grid is-minimal is-trio">
                  {standardHunters.map((h) => {
                    const active = h.id === selectedHunter;
                    return (
                      <button
                        key={h.id}
                        type="button"
                        className={`hunter-card is-minimal ${active ? 'is-selected' : ''}`}
                        style={{ '--hunter-color': h.accentHex } as CSSProperties}
                        aria-pressed={active}
                        onClick={() => onSelectHunter(h.id)}
                      >
                        <div className="hunter-min-head">
                          <span className="hunter-min-name">{h.name}</span>
                          <span className="hunter-min-role">{h.role}</span>
                        </div>
                        <div className="hunter-min-skill">
                          <span className="hunter-min-skill-name">
                            [{kNova}] {h.actionSkillName}
                          </span>
                          <span className="hunter-min-skill-desc">
                            {HUNTER_SKILL_SHORT[h.id]}
                          </span>
                        </div>
                        <div className="hunter-min-stats bl-tabular">
                          盾 {h.maxShield} · 血 {h.maxHp} · 速 {h.moveSpeed}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {jiahaoHunter && (() => {
                  const active = selectedHunter === 'jiahao';
                  return (
                    <button
                      type="button"
                      className={`hunter-card is-minimal is-jiahao is-featured ${active ? 'is-selected' : ''}`}
                      style={{ '--hunter-color': jiahaoHunter.accentHex } as CSSProperties}
                      aria-pressed={active}
                      onClick={() => onSelectHunter('jiahao')}
                    >
                      <div className="jiahao-featured-top">
                        <div className="jiahao-featured-title-group">
                          <span className="jiahao-mode-pill">★ 嘉豪模式</span>
                          <span className="jiahao-featured-name">{jiahaoHunter.name}</span>
                          <span className="hunter-code-badge is-jiahao">{jiahaoHunter.code}</span>
                        </div>
                        <span className={`jiahao-featured-cta ${active ? 'is-selected' : ''}`}>
                          {active ? '✓ 已选中嘉豪模式' : '点击切换嘉豪模式 →'}
                        </span>
                      </div>

                      <div className="jiahao-featured-skill-row">
                        <span className="jiahao-featured-skill-key bl-tabular">
                          [{kJiahaoJet}] {jiahaoHunter.actionSkillName}（击杀立刻刷新）
                        </span>
                        <span className="jiahao-featured-stats bl-tabular">
                          盾 {jiahaoHunter.maxShield} · 血 {jiahaoHunter.maxHp} · 速 {jiahaoHunter.moveSpeed}
                        </span>
                      </div>

                      <div className="jiahao-featured-tags">
                        <span className="jiahao-feat-tag">🎯 无限拉栓 AWM 吞噬升阶</span>
                        <span className="jiahao-feat-tag">⚡ [{kJiahaoJet}] 动力喷气</span>
                        <span className="jiahao-feat-tag">💣 [{kGrenade}] 磁吸 C4 · 空枪阶梯罚</span>
                        <span className="jiahao-feat-tag">🐉 默认龙游步 · 战术镭射</span>
                      </div>
                    </button>
                  );
                })()}
              </div>

              {/* Contextual Jiahao Setup Summary & AWM Miss-Penalty 4-Tier Selector */}
              {selectedHunter === 'jiahao' && (
                <div className="jiahao-lobby-stack">
                  <div className="jiahao-tactical-bar" role="region" aria-label="嘉豪战术据枪与喷气键位配置">
                    <div className="jiahao-tactical-bar-info bl-tabular">
                      <span className="jiahao-tactical-bar-title">🎯 嘉豪操作配置</span>
                      <span className="jiahao-tactical-chip">
                        战术据枪：
                        <strong>
                          {controlPrefs.tacticalStanceMode === 'dedicated'
                            ? `单独按键 (${controlPrefs.tacticalStanceToggle ? '点按' : '长按'})`
                            : '切换倍率'}
                        </strong>{' '}
                        [{kTac}]
                      </span>
                      <span className="jiahao-tactical-chip is-jet">
                        动力喷气：<strong>[{kJiahaoJet}]</strong>
                      </span>
                      <span className="jiahao-tactical-chip">
                        镭射：<strong>[{kLaser}]</strong>
                      </span>
                    </div>
                    <button
                      type="button"
                      className="bl-btn is-compact is-shield jiahao-tactical-edit-btn"
                      onClick={onOpenJiahaoSetup}
                    >
                      <span>⚙ 修改据枪 / 喷气键位</span>
                    </button>
                  </div>

                  <div className="jiahao-penalty-bar" role="group" aria-label="嘉豪空枪惩罚档位">
                    <div className="jiahao-penalty-bar-head">
                      <span className="jiahao-penalty-bar-title">💣 嘉豪空枪惩罚</span>
                      <div className="jiahao-penalty-pills">
                        {JIAHAO_MISS_PENALTY_TIERS.map((tier) => {
                          const isSel = tier.id === jiahaoMissPenaltyMode;
                          return (
                            <button
                              key={tier.id}
                              type="button"
                              className={`jiahao-penalty-pill ${isSel ? 'is-selected' : ''} is-tier-${tier.id}`}
                              style={{ '--tier-color': tier.accentHex } as CSSProperties}
                              aria-pressed={isSel}
                              title={tier.summary}
                              onClick={() => onChangeJiahaoMissPenaltyMode(tier.id)}
                            >
                              {tier.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    <div className="jiahao-penalty-bar-desc">{activeJiahaoPenalty.summary}</div>
                  </div>
                </div>
              )}

              {/* Clean Action Footer with Single Bold Launch CTA */}
              <div className="title-footer">
                <div className="title-active-mods bl-tabular">
                  {activeModifiers.length > 0 ? activeModifiers.join(' · ') : ''}
                </div>
                <button
                  type="button"
                  className="bl-btn is-primary is-large title-launch-btn"
                  onClick={handleLaunch}
                >
                  <span>{launchCtaLabel}</span>
                </button>
              </div>
            </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
