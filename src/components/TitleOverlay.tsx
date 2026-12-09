import { useState, type CSSProperties } from 'react';
import { formatKeyCode } from '../game/keybinds';
import {
  CAMPAIGN_STAGES,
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
import { listRunSaves } from '../game/saveSystem';
import type {
  AimPrefs,
  ArenaId,
  AspectRatioMode,
  ControlPrefs,
  CrosshairPrefs,
  FpsLimitOption,
  GameModeId,
  GraphicsPresetId,
  GrenadeModId,
  HunterId,
  JiahaoMissPenaltyMode,
  KeyAction,
  KeybindSlot,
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
import { SaveSlotsPanel } from './SaveSlotsPanel';
import { SettingsTabs, type SettingsTabId } from './SettingsTabs';

interface TitleOverlayProps {
  selectedGameMode: GameModeId;
  selectedArena: ArenaId;
  selectedTrainRoute: TrainRouteId;
  selectedSpeedrunCourse: SpeedrunCourseId;
  speedrunRushEnabled: boolean;
  speedrunRushBest: SpeedrunBestRecord | null;
  campaignEnabled: boolean;
  campaignStartStageIndex: number;
  campaignBest: SpeedrunBestRecord | null;
  selectedHunter: HunterId;
  selectedGrenadeMod: GrenadeModId;
  selectedKnifeSkin: KnifeSkinId;
  controlPrefs: ControlPrefs;
  crosshairPrefs: CrosshairPrefs;
  bestScore: number;
  leaderboard: LeaderboardEntry[];
  sensitivity: number;
  aimPrefs: AimPrefs;
  aspectRatioMode: AspectRatioMode;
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
  onSelectCampaignStage: (stageIndex: number) => void;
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
  onOpenJiahaoSetup: () => void;
  onResetKeybinds: () => void;
  onChangeCrosshairPrefs: (prefs: CrosshairPrefs) => void;
  onResetCrosshairPrefs: () => void;
  onChangeSensitivity: (val: number) => void;
  onChangeAimPrefs: (patch: Partial<AimPrefs>) => void;
  onResetAimPrefs: () => void;
  onChangeAspectRatioMode: (mode: AspectRatioMode) => void;
  onChangeMasterVolume: (val: number) => void;
  onChangeMusicVolume: (val: number) => void;
  onChangeMusicSelection: (sel: MusicSelectionId) => void;
  onStart: () => void;
  onLoadSlot: (slotIndex: number) => boolean;
  onToggleTheme: () => void;
  onToggleLinework: () => void;
  onToggleScan: () => void;
  onToggleSound: () => void;
}

type TitleView = 'lobby' | 'settings' | 'saves';

const GAME_MODE_TABS: readonly { id: 'campaign' | GameModeId; label: string }[] = [
  { id: 'campaign', label: '完整战役' },
  { id: 'arena', label: '竞技场' },
  { id: 'sky-islands', label: '浮空群岛' },
  { id: 'train-heist', label: '武装列车' },
  { id: 'speedrun', label: '极限跑酷' },
  { id: 'vertical-tower', label: '逃生塔' },
  { id: 'extraction-delve', label: '秘藏深潜' },
  { id: 'horde-bonk', label: '3D 割草' },
];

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

const HUNTER_CARD_META: Record<HunterId, { title: string; subtitle: string; badge?: string }> = {
  vex: { title: 'VEX', subtitle: '幽影神枪手' },
  titan: { title: 'TITAN', subtitle: '凯罗斯重盾卫' },
  rift: { title: 'RIFT', subtitle: '疾风撕裂者' },
  jiahao: { title: '嘉豪', subtitle: '游龙狙神 · AWM', badge: '★ 专属' },
};

const HUNTER_SKILL_SHORT: Record<HunterId, string> = {
  vex: '子弹时间弱点锁头 · 爆头续时',
  titan: '聚怪砸地 · 单向增伤护盾墙',
  rift: '拔刀超频 · 零冷滑铲月牙剑气',
  jiahao: '击杀刷新 · 无限拉栓 AWM · 默认龙游步',
};

export function TitleOverlay({
  selectedGameMode,
  selectedArena,
  selectedTrainRoute,
  selectedSpeedrunCourse,
  speedrunRushEnabled,
  speedrunRushBest,
  campaignEnabled,
  campaignStartStageIndex,
  campaignBest,
  selectedHunter,
  selectedGrenadeMod,
  selectedKnifeSkin,
  controlPrefs,
  crosshairPrefs,
  bestScore,
  leaderboard,
  sensitivity,
  aimPrefs,
  aspectRatioMode,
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
  onSelectCampaignStage,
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
  onRebindJiahaoStrobeKey,
  onToggleMovementMode,
  onChangeTacticalStanceMode,
  onToggleTacticalStanceTrigger,
  onToggleLaserDefault,
  onToggleFlashlightDefault,
  onChangeFlashlightTuning,
  onToggleStrobeEyeCare,
  onOpenJiahaoSetup,
  onResetKeybinds,
  onChangeCrosshairPrefs,
  onResetCrosshairPrefs,
  onChangeSensitivity,
  onChangeAimPrefs,
  onResetAimPrefs,
  onChangeAspectRatioMode,
  onChangeMasterVolume,
  onChangeMusicVolume,
  onChangeMusicSelection,
  onStart,
  onLoadSlot,
  onToggleTheme,
  onToggleLinework,
  onToggleScan,
  onToggleSound,
}: TitleOverlayProps) {
  const [activeView, setActiveView] = useState<TitleView>('lobby');
  const [settingsReqTab, setSettingsReqTab] = useState<SettingsTabId>('controls');
  const [settingsReqNonce, setSettingsReqNonce] = useState(0);
  const [campaignStagesOpen, setCampaignStagesOpen] = useState(false);
  const [delveStashOpen, setDelveStashOpen] = useState(false);
  const [saveCount, setSaveCount] = useState(() => listRunSaves().filter(Boolean).length);

  const refreshSaveCount = () => {
    setSaveCount(listRunSaves().filter(Boolean).length);
  };

  const openSettingsAt = (tab: SettingsTabId) => {
    if (activeView === 'settings' && settingsReqTab === tab) {
      setActiveView('lobby');
      return;
    }
    setSettingsReqTab(tab);
    setSettingsReqNonce((n) => n + 1);
    setActiveView('settings');
  };

  const toggleSavesView = () => {
    refreshSaveCount();
    setActiveView((prev) => (prev === 'saves' ? 'lobby' : 'saves'));
  };

  const handleSelectModeTab = (id: 'campaign' | GameModeId) => {
    if (id !== 'campaign') setCampaignStagesOpen(false);
    if (id !== 'extraction-delve') setDelveStashOpen(false);
    if (id === 'campaign') {
      onToggleCampaign(true);
    } else {
      onSelectGameMode(id);
    }
  };

  const kb = controlPrefs.keybinds;
  const kNova = formatKeyCode(kb.nova);
  const kJiahaoJet = formatKeyCode(controlPrefs.jiahaoJetKey);
  const kJiahaoStrobe = formatKeyCode(controlPrefs.jiahaoStrobeKey);

  const activeHunter = HUNTER_CLASSES.find((h) => h.id === selectedHunter) ?? HUNTER_CLASSES[0];
  const isDailyOn = Boolean(dailySeed);
  const speedrunRecords = loadSpeedrunRecords();
  const activeSpeedrunCourse = SPEEDRUN_COURSE_MAP[selectedSpeedrunCourse] ?? SPEEDRUN_COURSES[0];
  const activeTrainRoute = TRAIN_ROUTE_MAP[selectedTrainRoute] ?? TRAIN_ROUTES[0];

  const activeJiahaoPenalty =
    JIAHAO_MISS_PENALTY_TIERS.find((t) => t.id === jiahaoMissPenaltyMode) ??
    JIAHAO_MISS_PENALTY_TIERS[2];

  const activeModifiers: string[] = [];
  if (mayhemLevel > 0) activeModifiers.push(`M${mayhemLevel}`);
  if (bulletTimeMode) activeModifiers.push('子弹时间');
  if (rhythmMode) activeModifiers.push('节拍模式');
  if (isDailyOn) activeModifiers.push('每日种子');
  if (selectedHunter === 'jiahao' && jiahaoMissPenaltyMode !== 'escalating') {
    activeModifiers.push(`空枪:${activeJiahaoPenalty.label}`);
  }

  const activeCampaignStage =
    CAMPAIGN_STAGES[Math.max(0, Math.min(CAMPAIGN_STAGES.length - 1, campaignStartStageIndex))] ??
    CAMPAIGN_STAGES[0];
  const activeStageNum = String(activeCampaignStage.index).padStart(2, '0');

  const launchCtaLabel = (() => {
    if (campaignEnabled) {
      return campaignStartStageIndex === 0
        ? `▶ 开始 ${CAMPAIGN_STAGES.length} 关完整战役`
        : `▶ 第 ${activeCampaignStage.index} 关开打 · ${activeCampaignStage.shortName}`;
    }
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
    if (selectedGameMode === 'horde-bonk') return '▶ 开启 3D 割草';
    return speedrunRushEnabled ? '▶ 开始 5 关连闯' : `▶ 开始 · ${activeSpeedrunCourse.name}`;
  })();

  const handleLaunch = () => {
    if (campaignEnabled) {
      onStartCampaign();
    } else {
      onStart();
    }
  };

  const activeHunterKey = selectedHunter === 'jiahao' ? kJiahaoJet : kNova;
  const activeHunterHook =
    selectedHunter === 'jiahao'
      ? `${HUNTER_SKILL_SHORT.jiahao} · [${kJiahaoStrobe}] 爆闪`
      : HUNTER_SKILL_SHORT[activeHunter.id];

  return (
    <div
      className="overlay-backdrop title-backdrop"
      role="dialog"
      aria-label="凯罗斯秘藏猎手 3D 开始界面"
    >
      <div className="bl-card-wrap title-shell">
        <section className="bl-card">
          <div className="bl-card-inner modal-scroll-card title-card-inner">
            {/* Clean 1-Row Header */}
            <header className="title-header">
              <div className="title-brand">
                <h1 className="title-main bl-hero-ink">凯罗斯秘藏猎手 3D</h1>
                {bestScore > 0 && (
                  <span className="title-best-score bl-tabular">
                    最高 {bestScore.toLocaleString()}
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
                    <span className="title-shard-hint bl-tabular">◆{meta.vaultShards}</span>
                  )}
                </button>
                <button
                  type="button"
                  className={`bl-btn is-compact title-util-btn ${activeView === 'saves' ? 'is-primary' : ''}`}
                  aria-expanded={activeView === 'saves'}
                  onClick={toggleSavesView}
                >
                  <span>存档</span>
                  {saveCount > 0 && (
                    <span className="title-save-badge bl-tabular">{saveCount}</span>
                  )}
                </button>
                <button
                  type="button"
                  className={`bl-btn is-compact title-util-btn ${activeView === 'settings' && settingsReqTab === 'knife' ? 'is-primary' : ''}`}
                  aria-expanded={activeView === 'settings' && settingsReqTab === 'knife'}
                  onClick={() => openSettingsAt('knife')}
                >
                  <span>刀皮</span>
                </button>
                <button
                  type="button"
                  className={`bl-btn is-compact title-util-btn ${activeView === 'settings' && settingsReqTab === 'audio' ? 'is-primary' : ''}`}
                  aria-expanded={activeView === 'settings' && settingsReqTab === 'audio'}
                  onClick={() => openSettingsAt('audio')}
                  title="打开原创配乐专辑与点唱机（13 首配乐）"
                >
                  <span>♪ 音乐</span>
                </button>
                <button
                  type="button"
                  className={`bl-btn is-compact title-util-btn ${activeView === 'settings' && settingsReqTab !== 'knife' && settingsReqTab !== 'audio' ? 'is-primary' : ''}`}
                  aria-expanded={activeView === 'settings' && settingsReqTab !== 'knife' && settingsReqTab !== 'audio'}
                  onClick={() => openSettingsAt('controls')}
                >
                  <span>设置</span>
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
                  className={`bl-btn is-compact title-util-btn title-sound-btn ${soundOn ? '' : 'is-muted'}`}
                  aria-label={soundOn ? '关闭音效' : '开启音效'}
                  aria-pressed={soundOn}
                  onClick={onToggleSound}
                >
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.4"
                    strokeLinecap="square"
                    strokeLinejoin="miter"
                    aria-hidden="true"
                  >
                    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor" />
                    {soundOn ? (
                      <>
                        <path d="M15.5 8.5a5 5 0 0 1 0 7" />
                        <path d="M19 5a10 10 0 0 1 0 14" />
                      </>
                    ) : (
                      <>
                        <line x1="22" y1="9" x2="16" y2="15" />
                        <line x1="16" y1="9" x2="22" y2="15" />
                      </>
                    )}
                  </svg>
                </button>
              </div>
            </header>

            {activeView === 'settings' ? (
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
                    aimPrefs={aimPrefs}
                    aspectRatioMode={aspectRatioMode}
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
                    onSetMayhemLevel={onSetMayhemLevel}
                    onToggleDailySeed={onToggleDailySeed}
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
                    onOpenJiahaoSetup={onOpenJiahaoSetup}
                    onResetKeybinds={onResetKeybinds}
                    onChangeCrosshairPrefs={onChangeCrosshairPrefs}
                    onResetCrosshairPrefs={onResetCrosshairPrefs}
                    requestedTab={settingsReqTab}
                    requestedTabNonce={settingsReqNonce}
                  />
                </div>
                <footer className="settings-sticky-footer">
                  <button
                    type="button"
                    className="bl-btn is-compact"
                    onClick={() => setActiveView('lobby')}
                  >
                    <span>← 返回大厅</span>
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
            ) : activeView === 'saves' ? (
              <>
                <div className="title-body modal-scroll-body">
                  <SaveSlotsPanel
                    mode="title"
                    onLoadSlot={onLoadSlot}
                    onSlotsChanged={refreshSaveCount}
                  />
                </div>
                <footer className="settings-sticky-footer">
                  <button
                    type="button"
                    className="bl-btn is-compact"
                    onClick={() => setActiveView('lobby')}
                  >
                    <span>← 返回大厅</span>
                  </button>
                  <button
                    type="button"
                    className="bl-btn is-primary"
                    onClick={handleLaunch}
                  >
                    <span>{launchCtaLabel}</span>
                  </button>
                </footer>
              </>
            ) : (
              <div className="title-body modal-scroll-body">
                {/* 1. Mode Selector + 1-Line Contextual Bar */}
                <div className="title-mode-block">
                  <div className="title-mode-tabs" role="group" aria-label="选择游戏模式">
                    {GAME_MODE_TABS.map((tab) => {
                      const active =
                        tab.id === 'campaign'
                          ? campaignEnabled
                          : !campaignEnabled && selectedGameMode === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          className={`title-mode-tab ${active ? 'is-active' : ''}`}
                          aria-pressed={active}
                          onClick={() => handleSelectModeTab(tab.id)}
                        >
                          {tab.label}
                        </button>
                      );
                    })}
                  </div>

                  <div className="title-sub-bar">
                    {campaignEnabled && (
                      <div className="title-campaign-wrap">
                        <div className="title-campaign-row">
                          <div className="title-campaign-current">
                            <span
                              className="title-stage-num bl-tabular"
                              style={{ color: activeCampaignStage.accentHex }}
                            >
                              {activeStageNum}/{CAMPAIGN_STAGES.length}
                            </span>
                            <span className="title-sub-note">
                              <strong>{activeCampaignStage.name}</strong>
                            </span>
                            {campaignBest && (
                              <span
                                className={`title-medal-mini is-${campaignBest.medal.toLowerCase()} bl-tabular`}
                              >
                                {campaignBest.medal} ·{' '}
                                {formatDurationClock(campaignBest.bestTimeSec, true)}
                              </span>
                            )}
                          </div>
                          <div className="title-sub-pills">
                            {campaignStartStageIndex > 0 && (
                              <button
                                type="button"
                                className="title-sub-pill"
                                onClick={() => {
                                  onSelectCampaignStage(0);
                                  setCampaignStagesOpen(false);
                                }}
                              >
                                从第 1 关
                              </button>
                            )}
                            <button
                              type="button"
                              className={`title-sub-pill title-expand-btn ${campaignStagesOpen ? 'is-selected' : ''}`}
                              aria-expanded={campaignStagesOpen}
                              onClick={() => setCampaignStagesOpen((v) => !v)}
                            >
                              {campaignStagesOpen ? '收起选关 ▴' : '展开选关 ▾'}
                            </button>
                          </div>
                        </div>

                        {campaignStagesOpen && (
                          <div
                            className="title-campaign-grid"
                            role="group"
                            aria-label="选择完整战役起始关卡"
                          >
                            {CAMPAIGN_STAGES.map((st, idx) => {
                              const active = idx === campaignStartStageIndex;
                              const numStr = String(st.index).padStart(2, '0');
                              return (
                                <button
                                  key={st.index}
                                  type="button"
                                  className={`title-sub-pill title-stage-pill bl-tabular ${active ? 'is-selected' : ''}`}
                                  aria-pressed={active}
                                  title={`第 ${st.index} 关 · ${st.name}`}
                                  style={
                                    active
                                      ? {
                                          borderColor: st.accentHex,
                                          boxShadow: `inset 0 -2.5px 0 ${st.accentHex}`,
                                        }
                                      : undefined
                                  }
                                  onClick={() => {
                                    onSelectCampaignStage(idx);
                                    setCampaignStagesOpen(false);
                                  }}
                                >
                                  <span style={{ color: st.accentHex, fontWeight: 900 }}>
                                    {numStr}
                                  </span>
                                  <span>{st.shortName}</span>
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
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
                          const active =
                            !speedrunRushEnabled && course.id === selectedSpeedrunCourse;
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
                          102m 五层竖井 · 熔岩追击 · 塔顶魔方 Boss
                        </span>
                        <div className="title-sub-pills">
                          <button
                            type="button"
                            className={`title-sub-pill ${towerAdrenalineEnabled ? 'is-selected' : ''}`}
                            aria-pressed={towerAdrenalineEnabled}
                            onClick={() => onToggleTowerAdrenaline(!towerAdrenalineEnabled)}
                          >
                            10s 续命：{towerAdrenalineEnabled ? '开' : '关'}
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
                          <span className="title-sub-note bl-tabular">
                            5 层搜打撤 · 保险库 {stashState.items.length}/{stashState.maxCapacity} ·
                            撤离 {stashState.totalExtractions} 次
                            {stashState.deepestDelve > 0
                              ? ` · 最深 D${stashState.deepestDelve}`
                              : ''}
                          </span>
                          {stashState.items.length > 0 && (
                            <button
                              type="button"
                              className={`title-sub-pill title-expand-btn bl-tabular ${delveStashOpen ? 'is-selected' : ''}`}
                              aria-expanded={delveStashOpen}
                              onClick={() => setDelveStashOpen((v) => !v)}
                            >
                              带入配装 {selectedStashLoadoutUids.length}/3{' '}
                              {delveStashOpen ? '▴' : '▾'}
                            </button>
                          )}
                        </div>
                        {delveStashOpen && stashState.items.length > 0 && (
                          <div
                            className="v13-stash-picker"
                            role="group"
                            aria-label="局外保险库带入装备（最多 3 件）"
                          >
                            {stashState.items.map((entry) => {
                              const selected = selectedStashLoadoutUids.includes(entry.uid);
                              const rar =
                                entry.kind === 'weapon'
                                  ? RARITY_TABLE[entry.weapon.rarity]
                                  : RARITY_TABLE[entry.chip.rarity];
                              const col = theme === 'light' ? rar.lightHex : rar.hex;
                              const label =
                                entry.kind === 'weapon'
                                  ? entry.weapon.name
                                  : entry.chip.shortTag;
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
                                        ? `${entry.weapon.name} (战力 ${entry.weapon.itemScore}) — 点击带入深潜`
                                        : entry.chip.desc
                                    }
                                  >
                                    <span>
                                      {selected ? '✓ ' : ''}
                                      {label}
                                    </span>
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
                          5 分钟 3D 割草潮汐 · 4 副武器 · 双 Boss
                        </span>
                        {hordeBestKills > 0 && (
                          <span
                            className="bl-tag is-shield bl-tabular"
                            style={{ fontSize: 10.5, padding: '1px 7px' }}
                          >
                            最高击杀 {hordeBestKills}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* 2. Unified Compact 4-Hunter Row + Single-Line Active Hunter Summary */}
                <div className="title-hunter-block">
                  <div
                    className="hunter-grid is-minimal is-roster-4"
                    role="group"
                    aria-label="选择秘藏猎人"
                  >
                    {HUNTER_CLASSES.map((h) => {
                      const active = h.id === selectedHunter;
                      const cardMeta = HUNTER_CARD_META[h.id];
                      const isJiahao = h.id === 'jiahao';
                      return (
                        <button
                          key={h.id}
                          type="button"
                          className={`hunter-card is-minimal is-roster-card ${isJiahao ? 'is-jiahao' : ''} ${active ? 'is-selected' : ''}`}
                          style={{ '--hunter-color': h.accentHex } as CSSProperties}
                          aria-pressed={active}
                          onClick={() => onSelectHunter(h.id)}
                        >
                          <div className="hunter-roster-head">
                            <span className="hunter-roster-name">{cardMeta.title}</span>
                            {cardMeta.badge && (
                              <span className="hunter-jiahao-badge">{cardMeta.badge}</span>
                            )}
                          </div>
                          <span className="hunter-roster-sub">{cardMeta.subtitle}</span>
                        </button>
                      );
                    })}
                  </div>

                  <div
                    className={`hunter-detail-bar ${selectedHunter === 'jiahao' ? 'is-jiahao' : ''}`}
                    style={{ '--hunter-color': activeHunter.accentHex } as CSSProperties}
                  >
                    <div className="hunter-detail-main">
                      <span className="hunter-detail-skill bl-tabular">
                        [{activeHunterKey}] {activeHunter.actionSkillName}
                      </span>
                      <span className="hunter-detail-desc">{activeHunterHook}</span>
                    </div>
                    <div className="hunter-detail-side">
                      <span className="hunter-detail-stats bl-tabular">
                        盾 {activeHunter.maxShield} · 血 {activeHunter.maxHp} · 速{' '}
                        {activeHunter.moveSpeed}
                      </span>
                      {selectedHunter === 'jiahao' && (
                        <button
                          type="button"
                          className="bl-btn is-compact title-jiahao-wizard-btn"
                          onClick={onOpenJiahaoSetup}
                        >
                          <span>⚙ 嘉豪向导</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* 3. Clean Action Footer */}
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
