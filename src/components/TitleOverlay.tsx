import { useState, type CSSProperties } from 'react';
import { KNIFE_SKINS } from '../engine/knifeGeometry';
import { formatKeyCode } from '../game/keybinds';
import {
  formatDurationClock,
  getDailySeedString,
  GRENADE_MODS,
  HUNTER_CLASSES,
  loadSpeedrunRecords,
  MAYHEM_LEVELS,
  RARITY_TABLE,
  SPEEDRUN_COURSE_MAP,
  SPEEDRUN_COURSES,
  STYLE_RANK_META,
  TRAIN_ROUTE_MAP,
  TRAIN_ROUTES,
} from '../game/lootGenerator';
import {
  FPS_LIMIT_OPTIONS,
  GRAPHICS_PRESETS,
  RESOLUTION_SCALE_OPTIONS,
  type ArenaId,
  type ControlPrefs,
  type CrosshairPrefs,
  type FpsLimitOption,
  type GameModeId,
  type GraphicsPresetId,
  type GrenadeModId,
  type HunterId,
  type KeyAction,
  type KnifeSkinId,
  type LeaderboardEntry,
  type LineworkMode,
  type MayhemLevel,
  type MetaProgression,
  type ResolutionScaleOption,
  type SpeedrunBestRecord,
  type SpeedrunCourseId,
  type ThemeMode,
  type TrainRouteId,
} from '../game/types';
import { CrosshairPanel } from './CrosshairPanel';
import { KeybindPanel } from './KeybindPanel';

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
  mayhemLevel: MayhemLevel;
  dailySeed: string | null;
  rhythmMode: boolean;
  bulletTimeMode: boolean;
  meta: MetaProgression;
  theme: ThemeMode;
  linework: LineworkMode;
  soundOn: boolean;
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
  onOpenCodex: () => void;
  onRebindKey: (action: KeyAction, code: string) => void;
  onToggleMovementMode: (kind: 'sprint' | 'crouch', enabled: boolean) => void;
  onResetKeybinds: () => void;
  onChangeCrosshairPrefs: (prefs: CrosshairPrefs) => void;
  onResetCrosshairPrefs: () => void;
  onChangeSensitivity: (val: number) => void;
  onChangeMasterVolume: (val: number) => void;
  onStart: () => void;
  onToggleTheme: () => void;
  onToggleLinework: () => void;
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
  jiahao: '无限弹拉栓 AWM · E 喷气刷新 · G 磁吸 C4 · 空枪 0.6s 自裁 · Z↔Shift 龙游步',
};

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
  mayhemLevel,
  dailySeed,
  rhythmMode,
  bulletTimeMode,
  meta,
  theme,
  linework,
  soundOn,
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
  onOpenCodex,
  onRebindKey,
  onToggleMovementMode,
  onResetKeybinds,
  onChangeCrosshairPrefs,
  onResetCrosshairPrefs,
  onChangeSensitivity,
  onChangeMasterVolume,
  onStart,
  onToggleTheme,
  onToggleLinework,
  onToggleSound,
}: TitleOverlayProps) {
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [showKeybinds, setShowKeybinds] = useState(false);
  const [showCrosshair, setShowCrosshair] = useState(false);

  const kb = controlPrefs.keybinds;
  const kSprint = formatKeyCode(kb.sprint);
  const kCrouch = formatKeyCode(kb.crouch);
  const kJump = formatKeyCode(kb.jump);
  const kInteract = formatKeyCode(kb.interact);
  const kNova = formatKeyCode(kb.nova);
  const kGrenade = formatKeyCode(kb.grenade);
  const kGrapple = formatKeyCode(kb.grapple);
  const kCoin = formatKeyCode(kb.tossCoin);
  const kInv = formatKeyCode(kb.inventory);
  const kSalvage = formatKeyCode(kb.salvage);
  const kMove = `${formatKeyCode(kb.moveForward)}${formatKeyCode(kb.moveLeft)}${formatKeyCode(kb.moveBack)}${formatKeyCode(kb.moveRight)}`;

  const activeMayhem = MAYHEM_LEVELS[mayhemLevel] ?? MAYHEM_LEVELS[0];
  const activePresetMeta =
    GRAPHICS_PRESETS.find((p) => p.id === graphicsPreset) ?? GRAPHICS_PRESETS[1];
  const todaySeed = dailySeed ?? getDailySeedString();
  const isDailyOn = Boolean(dailySeed);
  const speedrunRecords = loadSpeedrunRecords();
  const activeSpeedrunCourse = SPEEDRUN_COURSE_MAP[selectedSpeedrunCourse] ?? SPEEDRUN_COURSES[0];
  const activeTrainRoute = TRAIN_ROUTE_MAP[selectedTrainRoute] ?? TRAIN_ROUTES[0];

  const activeModifiers: string[] = [];
  if (mayhemLevel > 0) activeModifiers.push(`M${mayhemLevel}`);
  if (bulletTimeMode) activeModifiers.push('子弹时间');
  if (rhythmMode) activeModifiers.push('节拍模式');
  if (isDailyOn) activeModifiers.push('每日种子');

  const launchCtaLabel = (() => {
    if (campaignEnabled) return '▶ 开始完整战役';
    if (selectedGameMode === 'arena') {
      return `▶ 开始 · ${selectedArena === 'citadel' ? '高塔堡垒' : '霓虹广场'}`;
    }
    if (selectedGameMode === 'sky-islands') return '▶ 开始浮空群岛';
    if (selectedGameMode === 'train-heist') return `▶ 登车 · ${activeTrainRoute.shortName}`;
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
                  className={`bl-btn is-compact title-util-btn ${showAdvanced ? 'is-shield' : ''}`}
                  aria-expanded={showAdvanced}
                  onClick={() => setShowAdvanced((v) => !v)}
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
                  className="bl-btn is-compact title-util-btn"
                  aria-label={soundOn ? '关闭音效' : '开启音效'}
                  aria-pressed={soundOn}
                  onClick={onToggleSound}
                >
                  <span>{soundOn ? '🔊' : '🔇'}</span>
                </button>
              </div>
            </header>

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
                </div>
              </div>

              {/* Balanced 4-Hunter Selector (2x2 on desktop/landscape, 1-col on narrow mobile) */}
              <div className="hunter-grid is-minimal is-quad" role="group" aria-label="选择秘藏猎人">
                {HUNTER_CLASSES.map((h) => {
                  const active = h.id === selectedHunter;
                  const isJiahao = h.id === 'jiahao';
                  const skillKey = isJiahao ? kInteract : kNova;
                  return (
                    <button
                      key={h.id}
                      type="button"
                      className={`hunter-card is-minimal ${isJiahao ? 'is-jiahao' : ''} ${active ? 'is-selected' : ''}`}
                      style={{ '--hunter-color': h.accentHex } as CSSProperties}
                      aria-pressed={active}
                      onClick={() => onSelectHunter(h.id)}
                    >
                      <div className="hunter-min-head">
                        <span className="hunter-min-name">{h.name}</span>
                        {isJiahao ? (
                          <span className="hunter-code-badge is-jiahao">{h.code}</span>
                        ) : (
                          <span className="hunter-min-role">{h.role}</span>
                        )}
                      </div>
                      <div className="hunter-min-skill">
                        <span className="hunter-min-skill-name">
                          [{skillKey}] {h.actionSkillName}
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

              {/* Collapsible Settings & Loadout Drawer */}
              {showAdvanced && (
                <div className="title-settings-drawer">
                  {/* Appearance & Input Tools */}
                  <div className="title-adv-section">
                    <div className="title-adv-label">画面与操作</div>
                    <div className="title-adv-tools">
                      <button type="button" className="bl-btn is-compact" onClick={onToggleTheme}>
                        <span>{theme === 'mocha' ? '暗色 Mocha' : '亮色漫画纸'}</span>
                      </button>
                      <button type="button" className="bl-btn is-compact" onClick={onToggleLinework}>
                        <span>{linework === 'comic' ? '手绘墨线' : '干净矢量'}</span>
                      </button>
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
                        <span>⌨ {showKeybinds ? '收起改键' : '改键位'}</span>
                      </button>
                    </div>

                    {showCrosshair && (
                      <CrosshairPanel
                        prefs={crosshairPrefs}
                        onChange={onChangeCrosshairPrefs}
                        onReset={onResetCrosshairPrefs}
                      />
                    )}

                    {showKeybinds && (
                      <KeybindPanel
                        controlPrefs={controlPrefs}
                        onRebindKey={onRebindKey}
                        onToggleMode={onToggleMovementMode}
                        onReset={onResetKeybinds}
                      />
                    )}

                    <div className="sliders-grid">
                      <label className="sens-row bl-tabular">
                        <span>鼠标视角灵敏度</span>
                        <input
                          type="range"
                          min={0.0008}
                          max={0.005}
                          step={0.0001}
                          value={sensitivity}
                          onChange={(e) => onChangeSensitivity(Number(e.target.value))}
                        />
                        <span style={{ minWidth: 40, textAlign: 'right', color: 'var(--bl-accent)' }}>
                          {(sensitivity * 1000).toFixed(1)}
                        </span>
                      </label>

                      <label className="sens-row bl-tabular">
                        <span>主音量</span>
                        <input
                          type="range"
                          min={0}
                          max={1}
                          step={0.05}
                          value={masterVolume}
                          onChange={(e) => onChangeMasterVolume(Number(e.target.value))}
                        />
                        <span style={{ minWidth: 40, textAlign: 'right', color: 'var(--bl-echo)' }}>
                          {Math.round(masterVolume * 100)}%
                        </span>
                      </label>
                    </div>
                  </div>

                  {/* V11.7 Graphics Preset, Independent Resolution Scale, FPS Limit & MSAA Controls */}
                  <div className="title-adv-section">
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
                          title="开关 WebGL2 硬件 MSAA 抗锯齿（默认关闭以换取极限帧率，可随时无缝切换）"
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
                  </div>

                  {/* Tactical Grenade Mod */}
                  <div className="title-adv-section">
                    <div className="title-adv-label">
                      战术手雷模组（局内按 [{kGrenade}] 投掷{selectedHunter === 'jiahao' ? ' · 嘉豪专属为磁吸 C4' : ''}）
                    </div>
                    <div className="grenade-grid">
                      {GRENADE_MODS.map((g) => {
                        const active = g.id === selectedGrenadeMod;
                        return (
                          <button
                            key={g.id}
                            type="button"
                            className={`grenade-card ${active ? 'is-selected' : ''}`}
                            style={{ '--grenade-color': g.accentHex } as CSSProperties}
                            onClick={() => onSelectGrenadeMod(g.id)}
                          >
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                              <span style={{ fontSize: 13, fontWeight: 900, color: g.accentHex }}>
                                💣 {g.name}
                              </span>
                              <span className="bl-tag bl-tabular" style={{ fontSize: 10, padding: '1px 5px', borderColor: g.accentHex, color: g.accentHex }}>
                                {g.tag} · {g.cooldown}s
                              </span>
                            </div>
                            <div style={{ fontSize: 11.2, color: 'var(--bl-text-sec)', lineHeight: 1.38 }}>
                              {g.desc}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Mayhem & Daily Seed */}
                  <div className="title-adv-section">
                    <div className="title-adv-label">挑战难度与每日种子</div>
                    <div className="mode-bar">
                      <div className="mode-mayhem-panel">
                        <div className="mode-panel-head">
                          <span style={{ fontSize: 12, fontWeight: 900, color: 'var(--bl-accent)' }}>
                            ⚡ 混乱等级
                          </span>
                          <div className="mayhem-pills" role="group" aria-label="选择混乱等级">
                            {MAYHEM_LEVELS.map((m) => {
                              const isSel = m.level === mayhemLevel;
                              return (
                                <button
                                  key={m.level}
                                  type="button"
                                  className={`mayhem-pill bl-tabular ${isSel ? 'is-selected' : ''} ${m.level >= 4 ? 'is-extreme' : ''}`}
                                  onClick={() => onSetMayhemLevel(m.level)}
                                  title={`${m.name} — ${m.modifierDesc}`}
                                >
                                  {m.badge}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                        <div className="mayhem-detail">
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                            <span className="bl-tag is-armor" style={{ fontSize: 10.5, padding: '1px 6px' }}>
                              {activeMayhem.name}
                            </span>
                            <span style={{ fontSize: 11.5, fontWeight: 900, color: 'var(--bl-text)' }}>
                              {activeMayhem.modifierTitle}
                            </span>
                            {mayhemLevel > 0 && (
                              <span className="bl-tabular" style={{ fontSize: 10.5, fontWeight: 900, color: 'var(--bl-echo)' }}>
                                得分×{activeMayhem.scoreMult} · 碎片×{activeMayhem.shardMult}
                              </span>
                            )}
                          </div>
                          <div style={{ fontSize: 11, color: 'var(--bl-text-sec)', lineHeight: 1.35 }}>
                            {activeMayhem.modifierDesc}
                          </div>
                        </div>
                      </div>

                      <div className={`mode-daily-panel ${isDailyOn ? 'is-active' : ''}`}>
                        <div className="mode-panel-head">
                          <span style={{ fontSize: 12, fontWeight: 900, color: 'var(--bl-echo)' }}>
                            🎲 每日种子
                          </span>
                          <button
                            type="button"
                            className={`bl-btn is-compact ${isDailyOn ? 'is-shield' : ''}`}
                            onClick={() => onToggleDailySeed(!isDailyOn)}
                          >
                            <span>{isDailyOn ? '✓ 已开启' : '未开启'}</span>
                          </button>
                        </div>
                        <div className="daily-seed-code bl-tabular">{todaySeed}</div>
                        <div style={{ fontSize: 11, color: 'var(--bl-text-sec)', lineHeight: 1.35 }}>
                          波次、掉落与强化三选一完全同步，适合公平冲分。
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Global Mutators: SUPERHOT Bullet Time + Dynamic-BPM Rhythm */}
                  <div className="title-adv-section">
                    <div className="title-adv-label">特殊玩法开关</div>
                    <div className="global-mutators-grid">
                      <div className={`bullettime-toggle-card ${bulletTimeMode ? 'is-on' : ''}`}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 3, minWidth: 0 }}>
                          <span style={{ fontSize: 12.5, fontWeight: 900, color: bulletTimeMode ? 'var(--bl-flesh)' : 'var(--bl-echo)' }}>
                            ⏱ 全局子弹时间
                          </span>
                          <div style={{ fontSize: 11.2, color: 'var(--bl-text-sec)', lineHeight: 1.38 }}>
                            静止时敌弹缓至 6% 慢放，移动或开火立刻恢复全速。
                          </div>
                        </div>
                        <button
                          type="button"
                          className={`bl-btn is-compact ${bulletTimeMode ? 'is-danger' : 'is-shield'}`}
                          onClick={() => onToggleBulletTime(!bulletTimeMode)}
                        >
                          <span>{bulletTimeMode ? '✓ 已开启' : '开启'}</span>
                        </button>
                      </div>

                      <div className={`rhythm-toggle-card ${rhythmMode ? 'is-on' : ''}`}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 3, minWidth: 0 }}>
                          <span style={{ fontSize: 12.5, fontWeight: 900, color: rhythmMode ? 'var(--bl-accent)' : 'var(--bl-echo)' }}>
                            🎵 动态节拍射击
                          </span>
                          <div style={{ fontSize: 11.2, color: 'var(--bl-text-sec)', lineHeight: 1.38 }}>
                            随关卡 BPM 踩拍起手扫射，逢正拍打出重拍金弹（+35% 伤 / +20% 暴击）。
                          </div>
                        </div>
                        <button
                          type="button"
                          className={`bl-btn is-compact ${rhythmMode ? 'is-primary' : 'is-shield'}`}
                          onClick={() => onToggleRhythmMode(!rhythmMode)}
                        >
                          <span>{rhythmMode ? '✓ 已开启' : '开启'}</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* 6-Skin 3D Melee Knife Selector */}
                  <div className="title-adv-section">
                    <div className="title-adv-label">
                      近战刀皮（[{formatKeyCode(kb.slot3)}] 切刀 · [{formatKeyCode(kb.inspect)}] 检视 · [{formatKeyCode(kb.cycleKnife)}] 换皮 · 1/2主 3刀 4副）
                    </div>
                    <div className="knife-grid">
                      {KNIFE_SKINS.map((k) => {
                        const active = k.id === selectedKnifeSkin;
                        const rar = RARITY_TABLE[k.rarity];
                        const col = theme === 'light' ? rar.lightHex : k.accentHex;
                        return (
                          <button
                            key={k.id}
                            type="button"
                            className={`knife-card ${active ? 'is-selected' : ''}`}
                            style={{ '--knife-color': col } as CSSProperties}
                            onClick={() => onSelectKnifeSkin(k.id)}
                          >
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 4 }}>
                              <span style={{ fontSize: 10, fontWeight: 900, color: col }}>{k.code}</span>
                              {active && <span className="bl-tag is-ok" style={{ fontSize: 10, padding: '1px 5px' }}>已装备</span>}
                            </div>
                            <div style={{ fontSize: 13, fontWeight: 900, color: col }}>{k.name}</div>
                            <div style={{ fontSize: 11, color: 'var(--bl-text-sec)', lineHeight: 1.35 }}>
                              {k.inspectStyle}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Local Leaderboard */}
                  {leaderboard.length > 0 && (
                    <div className="leaderboard-box bl-tabular">
                      <div className="leaderboard-head">
                        <span>本地猎人榜 TOP {Math.min(5, leaderboard.length)}</span>
                        <span style={{ color: 'var(--bl-text-muted)', fontSize: 10.5 }}>本地记录</span>
                      </div>
                      {leaderboard.slice(0, 5).map((r, i) => {
                        const styleInfo = r.maxStyleRank ? STYLE_RANK_META[r.maxStyleRank] : null;
                        return (
                          <div key={r.id} className="leaderboard-row">
                            <span className="lb-rank">#{i + 1}</span>
                            <span className="lb-score-wrap">
                              <span style={{ fontWeight: 900, color: 'var(--bl-accent)' }}>{r.score.toLocaleString()}</span>
                              <span className="lb-pills">
                                {r.isCampaign && <span className="lb-pill is-stage is-train">战役</span>}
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
                            <span>{r.kills}杀 / ◎{r.headshots}</span>
                            <span style={{ textTransform: 'uppercase', color: r.hunterId === 'jiahao' ? '#22E58A' : 'var(--bl-echo)' }}>
                              {r.hunterId === 'jiahao' ? '嘉豪' : r.hunterId}
                            </span>
                            <span style={{ color: 'var(--bl-text-muted)' }}>{r.dateLabel}</span>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Compact Controls Reference */}
                  <div className="controls-bar">
                    <span><span className="kbd-tag">{kMove}/{kJump}×2</span> 走/二段跳</span>
                    <span><span className="kbd-tag">{kSprint}+{kCrouch}</span> 滑铲/{kJump}滑铲跳</span>
                    <span><span className="kbd-tag">Z↔{kSprint}</span> 嘉豪龙游步</span>
                    <span><span className="kbd-tag">左/右</span> 射/瞄(刀:轻/重斩)</span>
                    <span><span className="kbd-tag">{formatKeyCode(kb.reload)}</span> 换弹</span>
                    <span><span className="kbd-tag">{formatKeyCode(kb.slot1)}/{formatKeyCode(kb.slot2)}/{formatKeyCode(kb.slot3)}/{formatKeyCode(kb.slot4)}</span> 主/主/刀/副</span>
                    <span><span className="kbd-tag">{kGrenade}</span> 手雷</span>
                    <span><span className="kbd-tag">{kGrapple}</span> 飞索</span>
                    <span><span className="kbd-tag">{kCoin}</span> 抛金币</span>
                    <span><span className="kbd-tag">{kInv}</span> 背包</span>
                    <span><span className="kbd-tag">{formatKeyCode(kb.interact)}</span> 互动</span>
                    <span><span className="kbd-tag">{kSalvage}</span> 拆解/弃枪</span>
                    <span><span className="kbd-tag">{kNova}</span> 大招</span>
                    <span><span className="kbd-tag">{formatKeyCode(kb.inspect)}</span> 检视</span>
                    <span><span className="kbd-tag">{formatKeyCode(kb.switchElement)}</span> 切元素</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
