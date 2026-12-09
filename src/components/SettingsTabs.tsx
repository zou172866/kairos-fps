import { useEffect, useState, useSyncExternalStore, type CSSProperties } from 'react';
import { KNIFE_SKINS } from '../engine/knifeGeometry';
import {
  AIM_PRESET_LIST,
  ASPECT_RATIO_OPTIONS,
  calcAimTelemetry,
  convertPresetSensitivity,
  getPresetMeta,
  ZOOM_BUCKET_META,
} from '../game/aimPrefs';
import { formatKeyCode } from '../game/keybinds';
import { fpsCapJudderHint, getDetectedRefreshHz, subscribeRefreshHz } from '../game/refreshRate';
import {
  getDailySeedString,
  GRENADE_MODS,
  JIAHAO_MISS_PENALTY_TIERS,
  MAYHEM_LEVELS,
  RARITY_TABLE,
  STYLE_RANK_META,
} from '../game/lootGenerator';
import { MUSIC_TRACK_LIST, MUSIC_TRACK_MAP } from '../game/musicTracks';
import { formatTrackDuration } from '../game/musicAlbumTracks';
import {
  FPS_LIMIT_OPTIONS,
  GRAPHICS_PRESETS,
  RESOLUTION_SCALE_OPTIONS,
  type AdsSensitivityMode,
  type AimPrefs,
  type AimPresetId,
  type ArenaId,
  type AspectRatioMode,
  type ControlPrefs,
  type CrosshairPrefs,
  type FpsLimitOption,
  type GraphicsPresetId,
  type GrenadeModId,
  type HunterId,
  type JiahaoMissPenaltyMode,
  type KeyAction,
  type KeybindSlot,
  type KnifeSkinId,
  type LeaderboardEntry,
  type LineworkMode,
  type MayhemLevel,
  type MusicSelectionId,
  type MusicTrackId,
  type ResolutionScaleOption,
  type SfxProfileId,
  type TacticalStanceMode,
  type ThemeMode,
} from '../game/types';
import { CrosshairPanel } from './CrosshairPanel';
import { KeybindPanel } from './KeybindPanel';

export type SettingsTabId = 'controls' | 'graphics' | 'audio' | 'gameplay' | 'knife' | 'leaderboard';
type ControlsSubTabId = 'basic' | 'crosshair' | 'keybinds';

export interface SettingsTabsProps {
  mode: 'title' | 'pause';
  selectedHunter: HunterId;
  selectedGrenadeMod: GrenadeModId;
  selectedKnifeSkin: KnifeSkinId;
  controlPrefs: ControlPrefs;
  crosshairPrefs: CrosshairPrefs;
  sensitivity: number;
  aimPrefs: AimPrefs;
  aspectRatioMode: AspectRatioMode;
  masterVolume: number;
  musicVolume: number;
  musicSelection: MusicSelectionId;
  activeMusicTrackId: MusicTrackId;
  activeMusicTrackName: string;
  activeMusicBpm: number;
  soundOn: boolean;
  theme: ThemeMode;
  linework: LineworkMode;
  scanOn: boolean;
  touchModePref: 'auto' | 'on' | 'off';
  landscapeActive?: boolean;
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
  rhythmMode: boolean;
  bulletTimeMode: boolean;
  recoilJumpEnabled?: boolean;
  mayhemLevel?: MayhemLevel;
  dailySeed?: string | null;
  leaderboard: LeaderboardEntry[];
  onChangeSensitivity: (val: number) => void;
  onChangeAimPrefs: (patch: Partial<AimPrefs>) => void;
  onResetAimPrefs: () => void;
  onChangeAspectRatioMode: (mode: AspectRatioMode) => void;
  onChangeMasterVolume: (val: number) => void;
  onChangeMusicVolume: (val: number) => void;
  onChangeMusicSelection: (sel: MusicSelectionId) => void;
  onToggleSound: () => void;
  onToggleTheme: () => void;
  onToggleLinework: () => void;
  onToggleScan: () => void;
  onCycleTouchMode: () => void;
  onToggleLandscape?: () => void;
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
  onSelectGrenadeMod: (mod: GrenadeModId) => void;
  onSelectKnifeSkin: (skin: KnifeSkinId) => void;
  onToggleRhythmMode: (enabled: boolean) => void;
  onToggleBulletTime: (enabled: boolean) => void;
  onToggleRecoilJump?: (enabled: boolean) => void;
  onSetMayhemLevel?: (level: MayhemLevel) => void;
  onToggleDailySeed?: (enabled: boolean) => void;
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
  onOpenJiahaoSetup?: () => void;
  onResetKeybinds: () => void;
  onChangeCrosshairPrefs: (prefs: CrosshairPrefs) => void;
  onResetCrosshairPrefs: () => void;
  onWideChange?: (wide: boolean) => void;
  requestedTab?: SettingsTabId;
  requestedTabNonce?: number;
}

interface NumericDraftInputProps {
  value: number;
  min: number;
  max: number;
  decimals?: number;
  integer?: boolean;
  className?: string;
  ariaLabel: string;
  onCommit: (val: number) => void;
}

function formatNumericValue(value: number, decimals: number, integer: boolean): string {
  if (!Number.isFinite(value)) return '0';
  if (integer) return String(Math.round(value));
  return Number(value.toFixed(decimals)).toString();
}

function NumericDraftInput({
  value,
  min,
  max,
  decimals = 2,
  integer = false,
  className,
  ariaLabel,
  onCommit,
}: NumericDraftInputProps) {
  const [focused, setFocused] = useState(false);
  const [draft, setDraft] = useState(() => formatNumericValue(value, decimals, integer));

  useEffect(() => {
    if (!focused) {
      setDraft(formatNumericValue(value, decimals, integer));
    }
  }, [value, decimals, integer, focused]);

  const commitDraft = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) {
      setDraft(formatNumericValue(value, decimals, integer));
      return;
    }
    const parsed = Number(trimmed);
    if (!Number.isFinite(parsed)) {
      setDraft(formatNumericValue(value, decimals, integer));
      return;
    }
    const clamped = Math.max(min, Math.min(max, integer ? Math.round(parsed) : parsed));
    onCommit(clamped);
    setDraft(formatNumericValue(clamped, decimals, integer));
  };

  return (
    <input
      type="text"
      inputMode={integer ? 'numeric' : 'decimal'}
      autoComplete="off"
      spellCheck={false}
      className={className}
      aria-label={ariaLabel}
      value={focused ? draft : formatNumericValue(value, decimals, integer)}
      onFocus={(e) => {
        setFocused(true);
        setDraft(formatNumericValue(value, decimals, integer));
        e.currentTarget.select();
      }}
      onChange={(e) => {
        const next = e.target.value;
        const pattern = integer ? /^\d*$/ : /^\d*\.?\d*$/;
        if (!pattern.test(next)) return;
        setDraft(next);
        if (next !== '' && !next.endsWith('.')) {
          const parsed = Number(next);
          if (Number.isFinite(parsed) && parsed >= min && parsed <= max) {
            onCommit(integer ? Math.round(parsed) : parsed);
          }
        }
      }}
      onBlur={() => {
        setFocused(false);
        commitDraft(draft);
      }}
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === 'Enter') {
          e.preventDefault();
          commitDraft(draft);
          e.currentTarget.blur();
        } else if (e.key === 'Escape') {
          e.preventDefault();
          setDraft(formatNumericValue(value, decimals, integer));
          setFocused(false);
          e.currentTarget.blur();
        }
      }}
    />
  );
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

export function SettingsTabs({
  mode,
  selectedHunter,
  selectedGrenadeMod,
  selectedKnifeSkin,
  controlPrefs,
  crosshairPrefs,
  sensitivity: _legacySensitivity,
  aimPrefs,
  aspectRatioMode,
  masterVolume,
  musicVolume,
  musicSelection,
  activeMusicTrackId,
  activeMusicTrackName,
  activeMusicBpm,
  soundOn,
  theme,
  linework,
  scanOn,
  touchModePref,
  landscapeActive = false,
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
  rhythmMode,
  bulletTimeMode,
  recoilJumpEnabled = true,
  mayhemLevel = 0,
  dailySeed = null,
  leaderboard,
  onChangeSensitivity: _onLegacyChangeSensitivity,
  onChangeAimPrefs,
  onResetAimPrefs,
  onChangeAspectRatioMode,
  onChangeMasterVolume,
  onChangeMusicVolume,
  onChangeMusicSelection,
  onToggleSound,
  onToggleTheme,
  onToggleLinework,
  onToggleScan,
  onCycleTouchMode,
  onToggleLandscape,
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
  onSelectGrenadeMod,
  onSelectKnifeSkin,
  onToggleRhythmMode,
  onToggleBulletTime,
  onToggleRecoilJump,
  onSetMayhemLevel,
  onToggleDailySeed,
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
  onWideChange,
  requestedTab,
  requestedTabNonce,
}: SettingsTabsProps) {
  const [activeTab, setActiveTab] = useState<SettingsTabId>(requestedTab ?? 'controls');
  useEffect(() => {
    if (requestedTab) {
      setActiveTab(requestedTab);
    }
  }, [requestedTab, requestedTabNonce]);
  const [controlsSubTab, setControlsSubTab] = useState<ControlsSubTabId>('basic');
  // V13.3 P0-3: hint-only judder warning for frame caps that do not divide the detected refresh rate
  const refreshHz = useSyncExternalStore(subscribeRefreshHz, getDetectedRefreshHz, getDetectedRefreshHz);
  const fpsCapHint = fpsCapJudderHint(refreshHz, fpsLimit);

  const hasLeaderboard = leaderboard.length > 0;
  const resolvedTab: SettingsTabId =
    activeTab === 'leaderboard' && !hasLeaderboard ? 'controls' : activeTab;

  const isWide = resolvedTab === 'controls' && controlsSubTab !== 'basic';
  useEffect(() => {
    onWideChange?.(isWide);
  }, [isWide, onWideChange]);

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
  const kTac = formatKeyCode(kb.tacticalStance);
  const kLaser = formatKeyCode(kb.toggleLaser);
  const kJiahaoJet = formatKeyCode(controlPrefs.jiahaoJetKey);
  const kMove = `${formatKeyCode(kb.moveForward)}${formatKeyCode(kb.moveLeft)}${formatKeyCode(kb.moveBack)}${formatKeyCode(kb.moveRight)}`;

  const activePresetMeta =
    GRAPHICS_PRESETS.find((p) => p.id === graphicsPreset) ?? GRAPHICS_PRESETS[1];
  const activeAimPresetMeta = getPresetMeta(aimPrefs.preset);
  const activeAspectMeta =
    ASPECT_RATIO_OPTIONS.find((a) => a.id === aspectRatioMode) ?? ASPECT_RATIO_OPTIONS[0];
  const aimTelemetry = calcAimTelemetry(aimPrefs, aspectRatioMode);
  const handleSelectAimPreset = (nextPreset: AimPresetId) => {
    if (nextPreset === aimPrefs.preset) return;
    const convertedSens = convertPresetSensitivity(
      aimPrefs.sensitivity,
      aimPrefs.preset,
      nextPreset,
      aimPrefs.customYawDeg
    );
    onChangeAimPrefs({ preset: nextPreset, sensitivity: convertedSens });
  };
  const activeMayhem = MAYHEM_LEVELS[mayhemLevel] ?? MAYHEM_LEVELS[0];
  const todaySeed = dailySeed ?? getDailySeedString();
  const isDailyOn = Boolean(dailySeed);
  const isMusicMuted = !soundOn || musicSelection === 'off' || musicVolume <= 0.001;
  const activeTrackMeta = MUSIC_TRACK_MAP[activeMusicTrackId];

  const handleCycleMusicTrack = (dir: -1 | 1) => {
    if (MUSIC_TRACK_LIST.length === 0) return;
    const currentTrackId =
      musicSelection === 'auto' || musicSelection === 'off' ? activeMusicTrackId : musicSelection;
    const idx = MUSIC_TRACK_LIST.findIndex((t) => t.id === currentTrackId);
    const safeIdx = idx >= 0 ? idx : 0;
    const nextIdx = (safeIdx + dir + MUSIC_TRACK_LIST.length) % MUSIC_TRACK_LIST.length;
    onChangeMusicSelection(MUSIC_TRACK_LIST[nextIdx].id);
  };

  const tabs: { id: SettingsTabId; label: string }[] = [
    { id: 'controls', label: '操作' },
    { id: 'graphics', label: '画面' },
    { id: 'audio', label: '音频' },
    { id: 'gameplay', label: '玩法与配装' },
    { id: 'knife', label: '刀皮' },
  ];
  if (hasLeaderboard) {
    tabs.push({ id: 'leaderboard', label: '排行' });
  }

  const flashlightPower = controlPrefs.flashlightPower ?? 1.0;
  const flashlightConeScale = controlPrefs.flashlightConeScale ?? 1.0;
  const flashlightRange = controlPrefs.flashlightRange ?? 30;
  const flashlightDefaultOn = controlPrefs.flashlightDefaultOn ?? true;
  const strobeEyeCareMode = controlPrefs.strobeEyeCareMode ?? true;

  return (
    <div className="settings-tabs-shell">
      <div
        className={`settings-tab-bar ${hasLeaderboard ? 'has-six' : ''}`}
        role="tablist"
        aria-label="设置分类"
      >
        {tabs.map((tab) => {
          const selected = resolvedTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={selected}
              className={`settings-tab-btn ${selected ? 'is-active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: 操作 */}
      {resolvedTab === 'controls' && (
        <div className="settings-panel-body" role="tabpanel" aria-label="操作设置">
          <div className="settings-subtab-bar" role="tablist" aria-label="操作子分类">
            <button
              type="button"
              role="tab"
              aria-selected={controlsSubTab === 'basic'}
              className={`settings-subtab-btn ${controlsSubTab === 'basic' ? 'is-active' : ''}`}
              onClick={() => setControlsSubTab('basic')}
            >
              基础手感
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={controlsSubTab === 'crosshair'}
              className={`settings-subtab-btn ${controlsSubTab === 'crosshair' ? 'is-active' : ''}`}
              onClick={() => setControlsSubTab('crosshair')}
            >
              ⌖ 准星工坊
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={controlsSubTab === 'keybinds'}
              className={`settings-subtab-btn ${controlsSubTab === 'keybinds' ? 'is-active' : ''}`}
              onClick={() => setControlsSubTab('keybinds')}
            >
              ⌨ 自定义键位
            </button>
          </div>

          {controlsSubTab === 'basic' && (
            <>
              <section className="settings-group is-echo">
                <div className="settings-group-head">
                  <span className="settings-group-title is-echo">视角与灵敏度（三角洲体系）</span>
                  <button
                    type="button"
                    className="settings-inline-link"
                    onClick={onResetAimPrefs}
                  >
                    ↺ 恢复默认
                  </button>
                </div>

                {/* 游戏刻度预设 */}
                <div className="perf-row">
                  <span className="perf-row-label">灵敏度刻度预设（切换自动保 cm/360°）</span>
                  <div className="perf-pill-row" role="group" aria-label="选择灵敏度预设">
                    {AIM_PRESET_LIST.map((p) => {
                      const active = p.id === aimPrefs.preset;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          className={`perf-pill ${active ? 'is-selected' : ''}`}
                          aria-pressed={active}
                          title={p.desc}
                          onClick={() => handleSelectAimPreset(p.id)}
                        >
                          {p.shortLabel}
                        </button>
                      );
                    })}
                  </div>
                  <div className="perf-desc">{activeAimPresetMeta.desc}</div>
                </div>

                {/* 基础鼠标灵敏度 + 精确数字输入 */}
                <div className="sens-row is-full bl-tabular">
                  <span>基础鼠标灵敏度</span>
                  <input
                    type="range"
                    aria-label="基础鼠标灵敏度滑条"
                    min={activeAimPresetMeta.minSens}
                    max={activeAimPresetMeta.maxSens}
                    step={activeAimPresetMeta.step}
                    value={aimPrefs.sensitivity}
                    onChange={(e) => onChangeAimPrefs({ sensitivity: Number(e.target.value) })}
                  />
                  <NumericDraftInput
                    className="aim-num-input"
                    ariaLabel="基础鼠标灵敏度数值"
                    min={activeAimPresetMeta.minSens}
                    max={activeAimPresetMeta.maxSens}
                    decimals={aimPrefs.preset === 'valorant' ? 3 : 2}
                    value={aimPrefs.sensitivity}
                    onCommit={(v) => onChangeAimPrefs({ sensitivity: v })}
                  />
                </div>

                {/* 鼠标 DPI 参考输入（仅计算 cm/360°） */}
                <div className="aim-dpi-row bl-tabular">
                  <span className="perf-row-label">鼠标 DPI（仅用于换算 cm/360°）</span>
                  <div className="aim-dpi-controls">
                    {[400, 800, 1600, 3200].map((dpi) => (
                      <button
                        key={dpi}
                        type="button"
                        className={`perf-pill aim-mini-pill ${aimPrefs.mouseDpi === dpi ? 'is-selected' : ''}`}
                        aria-pressed={aimPrefs.mouseDpi === dpi}
                        onClick={() => onChangeAimPrefs({ mouseDpi: dpi })}
                      >
                        {dpi}
                      </button>
                    ))}
                    <NumericDraftInput
                      className="aim-num-input is-dpi"
                      ariaLabel="自定义鼠标 DPI"
                      min={100}
                      max={16000}
                      integer
                      value={aimPrefs.mouseDpi}
                      onCommit={(v) => onChangeAimPrefs({ mouseDpi: v })}
                    />
                  </div>
                </div>

                {/* 水平 / 垂直系数 */}
                <div className="aim-dual-grid bl-tabular">
                  <label className="sens-row">
                    <span>水平系数</span>
                    <input
                      type="range"
                      min={0.3}
                      max={2.5}
                      step={0.05}
                      value={aimPrefs.horizMult}
                      onChange={(e) => onChangeAimPrefs({ horizMult: Number(e.target.value) })}
                    />
                    <span className="aim-val-badge">{aimPrefs.horizMult.toFixed(2)}×</span>
                  </label>
                  <label className="sens-row">
                    <span>垂直系数</span>
                    <input
                      type="range"
                      min={0.3}
                      max={2.5}
                      step={0.05}
                      value={aimPrefs.vertMult}
                      onChange={(e) => onChangeAimPrefs({ vertMult: Number(e.target.value) })}
                    />
                    <span className="aim-val-badge">{aimPrefs.vertMult.toFixed(2)}×</span>
                  </label>
                </div>

                {/* 开镜模式 + MDV 屏幕距离系数 */}
                <div className="perf-row">
                  <span className="perf-row-label">开镜（ADS）缩放模式</span>
                  <div className="perf-pill-row is-three" role="group" aria-label="选择开镜缩放模式">
                    {(
                      [
                        { id: 'mdv', label: '仅 MDV（自动）' },
                        { id: 'mdv-per-zoom', label: 'MDV + 分倍镜' },
                        { id: 'per-zoom', label: '仅分倍镜倍率' },
                      ] as const
                    ).map((m: { id: AdsSensitivityMode; label: string }) => {
                      const active = aimPrefs.adsMode === m.id;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          className={`perf-pill ${active ? 'is-selected' : ''}`}
                          aria-pressed={active}
                          onClick={() => onChangeAimPrefs({ adsMode: m.id })}
                        >
                          {m.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <label className="sens-row is-full bl-tabular">
                  <span>开镜总倍率</span>
                  <input
                    type="range"
                    min={0.2}
                    max={2.0}
                    step={0.05}
                    value={aimPrefs.adsGlobalMult}
                    onChange={(e) => onChangeAimPrefs({ adsGlobalMult: Number(e.target.value) })}
                  />
                  <span className="aim-val-badge">{aimPrefs.adsGlobalMult.toFixed(2)}×</span>
                </label>

                {aimPrefs.adsMode !== 'per-zoom' && (
                  <div className="aim-mdv-box bl-tabular">
                    <div className="aim-dpi-row">
                      <span className="perf-row-label">MDV 屏幕距离系数</span>
                      <div className="aim-dpi-controls">
                        {[
                          { label: '0 中心', val: 0 },
                          { label: '1.33 默认', val: 1.33 },
                          { label: '1.78 边缘', val: 1.78 },
                        ].map((preset) => (
                          <button
                            key={preset.val}
                            type="button"
                            className={`perf-pill aim-mini-pill ${Math.abs(aimPrefs.mdvCoeff - preset.val) < 0.01 ? 'is-selected' : ''}`}
                            aria-pressed={Math.abs(aimPrefs.mdvCoeff - preset.val) < 0.01}
                            onClick={() => onChangeAimPrefs({ mdvCoeff: preset.val })}
                          >
                            {preset.label}
                          </button>
                        ))}
                      </div>
                    </div>
                    <label className="sens-row is-full">
                      <span>系数精调</span>
                      <input
                        type="range"
                        min={0}
                        max={2.0}
                        step={0.01}
                        value={aimPrefs.mdvCoeff}
                        onChange={(e) => onChangeAimPrefs({ mdvCoeff: Number(e.target.value) })}
                      />
                      <span className="aim-val-badge">{aimPrefs.mdvCoeff.toFixed(2)}</span>
                    </label>
                  </div>
                )}

                {/* 分倍镜独立倍率（MDV+分倍镜 / 仅分倍镜时展开） */}
                {aimPrefs.adsMode !== 'mdv' && (
                  <div className="aim-zoom-grid bl-tabular">
                    {ZOOM_BUCKET_META.map((z) => {
                      const val = aimPrefs.zoomMults[z.key];
                      const cm = aimTelemetry.zoomCm360[z.key];
                      return (
                        <label key={z.key} className="sens-row aim-zoom-row" title={z.hint}>
                          <span className="aim-zoom-label">
                            {z.label}
                            <small>{z.hint}</small>
                          </span>
                          <input
                            type="range"
                            min={0.2}
                            max={2.0}
                            step={0.05}
                            value={val}
                            onChange={(e) =>
                              onChangeAimPrefs({
                                zoomMults: { ...aimPrefs.zoomMults, [z.key]: Number(e.target.value) },
                              })
                            }
                          />
                          <span className="aim-val-badge">
                            {val.toFixed(2)}× · {cm.toFixed(0)}cm
                          </span>
                        </label>
                      );
                    })}
                  </div>
                )}

                {/* 实时 cm/360° 与 eDPI 遥测条（已移至下方） */}
                <div className="aim-telemetry-strip bl-tabular" aria-label="灵敏度实时换算数据">
                  <div className="aim-tele-cell is-primary">
                    <span className="aim-tele-k">腰射 cm/360°</span>
                    <span className="aim-tele-v">{aimTelemetry.hipCm360.toFixed(1)} cm</span>
                  </div>
                  <div className="aim-tele-cell">
                    <span className="aim-tele-k">eDPI</span>
                    <span className="aim-tele-v">{aimTelemetry.edpi}</span>
                  </div>
                  <div className="aim-tele-cell">
                    <span className="aim-tele-k">1x 开镜</span>
                    <span className="aim-tele-v">{aimTelemetry.zoomCm360.z1x.toFixed(1)} cm</span>
                  </div>
                  <div className="aim-tele-cell">
                    <span className="aim-tele-k">3x / 7x</span>
                    <span className="aim-tele-v">
                      {aimTelemetry.zoomCm360.z3x.toFixed(0)} / {aimTelemetry.zoomCm360.z7x.toFixed(0)}
                    </span>
                  </div>
                </div>

                {/* 三角洲自定义 Yaw 标定（仅三角洲预设展示，已移至下方） */}
                {aimPrefs.preset === 'deltaForce' && (
                  <div className="aim-dpi-row bl-tabular">
                    <span className="perf-row-label">
                      三角洲 Yaw 标定（°/count，可按靶场实测 cm/360° 微调）
                    </span>
                    <div className="aim-dpi-controls">
                      {[
                        { label: '0.022 (CS2对齐)', val: 0.022 },
                        { label: '0.030 (KovaaK)', val: 0.03 },
                      ].map((opt) => (
                        <button
                          key={opt.val}
                          type="button"
                          className={`perf-pill aim-mini-pill ${Math.abs(aimPrefs.customYawDeg - opt.val) < 0.0005 ? 'is-selected' : ''}`}
                          aria-pressed={Math.abs(aimPrefs.customYawDeg - opt.val) < 0.0005}
                          onClick={() => onChangeAimPrefs({ customYawDeg: opt.val })}
                        >
                          {opt.label}
                        </button>
                      ))}
                      <NumericDraftInput
                        className="aim-num-input is-yaw"
                        ariaLabel="三角洲自定义 Yaw 系数"
                        min={0.005}
                        max={0.1}
                        decimals={4}
                        value={aimPrefs.customYawDeg}
                        onCommit={(v) => onChangeAimPrefs({ customYawDeg: v })}
                      />
                    </div>
                  </div>
                )}

                <div className="settings-switch-grid">
                  <div className="settings-kv-row">
                    <span className="settings-kv-label">触控操作</span>
                    <button
                      type="button"
                      className={`bl-btn is-compact ${touchModePref === 'on' ? 'is-shield' : ''}`}
                      onClick={onCycleTouchMode}
                    >
                      <span>
                        {touchModePref === 'auto' ? '自动' : touchModePref === 'on' ? '开' : '关'}
                      </span>
                    </button>
                  </div>

                  {onToggleLandscape && (
                    <div className="settings-kv-row">
                      <span className="settings-kv-label">屏幕方向</span>
                      <button
                        type="button"
                        className={`bl-btn is-compact ${landscapeActive ? 'is-shield' : ''}`}
                        aria-pressed={landscapeActive}
                        onClick={onToggleLandscape}
                      >
                        <span>{landscapeActive ? '退出横屏' : '一键横屏'}</span>
                      </button>
                    </div>
                  )}
                </div>
              </section>

              <section className="settings-group">
                <div className="settings-group-head">
                  <span className="settings-group-title">键位速查</span>
                  <button
                    type="button"
                    className="settings-inline-link"
                    onClick={() => setControlsSubTab('keybinds')}
                  >
                    去改键 →
                  </button>
                </div>
                <div className="controls-bar">
                  <span><span className="kbd-tag">{kMove}/{kJump}×2</span> 走/二段跳</span>
                  <span><span className="kbd-tag">{kSprint}+{kCrouch}</span> 滑铲/{kJump}滑铲跳</span>
                  <span><span className="kbd-tag">Alt</span> 嘉豪龙游步开关（默认开 / Z↔{kSprint}）</span>
                  <span><span className="kbd-tag">左/右</span> 射/瞄(刀:轻/重斩)</span>
                  <span>
                    <span className="kbd-tag">{kTac}</span>{' '}
                    {controlPrefs.tacticalStanceMode === 'dedicated' ? '战术据枪' : '开镜切据枪'}
                  </span>
                  <span><span className="kbd-tag">{kLaser}</span> 镭射开关</span>
                  <span><span className="kbd-tag">{kJiahaoJet}</span> 嘉豪喷气</span>
                  <span>
                    <span className="kbd-tag">{formatKeyCode(kb.slot2)}/{formatKeyCode(kb.slot4)}</span>{' '}
                    威龙动作(倒赞/冰红茶投篮)
                  </span>
                  <span><span className="kbd-tag">{formatKeyCode(kb.reload)}</span> 换弹</span>
                  <span>
                    <span className="kbd-tag">
                      {formatKeyCode(kb.slot1)}/{formatKeyCode(kb.slot2)}/{formatKeyCode(kb.slot3)}/{formatKeyCode(kb.slot4)}
                    </span>{' '}
                    主/主/刀/副
                  </span>
                  <span><span className="kbd-tag">{kGrenade}</span> 手雷</span>
                  <span><span className="kbd-tag">{kGrapple}</span> 飞索</span>
                  <span><span className="kbd-tag">{kCoin}</span> 抛金币</span>
                  <span><span className="kbd-tag">{kInv}</span> 背包</span>
                  <span><span className="kbd-tag">{kInteract}</span> 互动</span>
                  <span><span className="kbd-tag">{kSalvage}</span> 拆解/弃枪</span>
                  <span><span className="kbd-tag">{kNova}</span> 大招</span>
                  <span><span className="kbd-tag">{formatKeyCode(kb.inspect)}</span> 检视</span>
                  <span><span className="kbd-tag">{formatKeyCode(kb.switchElement)}</span> 切元素</span>
                </div>
              </section>
            </>
          )}

          {controlsSubTab === 'crosshair' && (
            <CrosshairPanel
              prefs={crosshairPrefs}
              onChange={onChangeCrosshairPrefs}
              onReset={onResetCrosshairPrefs}
            />
          )}

          {controlsSubTab === 'keybinds' && (
            <KeybindPanel
              controlPrefs={controlPrefs}
              onRebindKey={onRebindKey}
              onRebindJiahaoJetKey={onRebindJiahaoJetKey}
              onRebindJiahaoStrobeKey={onRebindJiahaoStrobeKey}
              onToggleMode={onToggleMovementMode}
              onChangeTacticalStanceMode={onChangeTacticalStanceMode}
              onToggleTacticalStanceTrigger={onToggleTacticalStanceTrigger}
              onToggleLaserDefault={onToggleLaserDefault}
              onToggleFlashlightDefault={onToggleFlashlightDefault}
              onReset={onResetKeybinds}
            />
          )}
        </div>
      )}

      {/* TAB 2: 画面 */}
      {resolvedTab === 'graphics' && (
        <div className="settings-panel-body" role="tabpanel" aria-label="画面设置">
          <section className="settings-group is-echo">
            <div className="settings-group-head">
              <span className="settings-group-title is-echo">帧率与画质</span>
              <span className="perf-card-summary bl-tabular">
                {fpsLimit === 0 ? '不限帧' : `${fpsLimit} FPS`} · {activePresetMeta.shortLabel} ·{' '}
                {Math.round(resolutionScale * 100)}% · {msaaOn ? 'MSAA开' : 'MSAA关'}
              </span>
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
            {fpsCapHint && (
              <div className="perf-desc is-fps-judder" role="note">
                {fpsCapHint}
              </div>
            )}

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

            <div className="settings-switch-grid">
              <div className="settings-kv-row">
                <span className="settings-kv-label">抗锯齿 (MSAA)</span>
                <button
                  type="button"
                  className={`bl-btn is-compact ${msaaOn ? 'is-shield' : ''}`}
                  aria-pressed={msaaOn}
                  title="无缝热切换 WebGL2 硬件 MSAA 抗锯齿，保留当前波次与装备进度"
                  onClick={onToggleMsaa}
                >
                  <span>{msaaOn ? '开 · 平滑' : '关 · 高帧'}</span>
                </button>
              </div>
              <div className="settings-kv-row">
                <span className="settings-kv-label">实时帧率显示</span>
                <button
                  type="button"
                  className={`bl-btn is-compact ${showFps ? 'is-shield' : ''}`}
                  aria-pressed={showFps}
                  onClick={onToggleShowFps}
                >
                  <span>{showFps ? '开' : '关'}</span>
                </button>
              </div>
            </div>
          </section>

          <section className="settings-group is-echo">
            <div className="settings-group-head">
              <span className="settings-group-title is-echo">视野（FOV）与画面比例</span>
              <span className="perf-card-summary bl-tabular">
                16:9 {aimPrefs.hipFovH16x9.toFixed(1)}° · {activeAspectMeta.shortLabel}
                {aspectRatioMode !== 'native' ? ` (4:3 ${aimTelemetry.hipHfov4x3Deg.toFixed(0)}°)` : ''}
              </span>
            </div>

            <div className="aim-mdv-box bl-tabular">
              <div className="aim-dpi-row">
                <span className="perf-row-label">
                  水平 FOV（16:9 基准 · 80°~135° · 垂直 {aimTelemetry.hipVfovDeg.toFixed(1)}°）
                </span>
                <div className="aim-dpi-controls">
                  {[80, 90, 103, 108.5, 120, 135].map((fov) => (
                    <button
                      key={fov}
                      type="button"
                      className={`perf-pill aim-mini-pill ${Math.abs(aimPrefs.hipFovH16x9 - fov) < 0.2 ? 'is-selected' : ''}`}
                      aria-pressed={Math.abs(aimPrefs.hipFovH16x9 - fov) < 0.2}
                      onClick={() => onChangeAimPrefs({ hipFovH16x9: fov })}
                    >
                      {fov}°
                    </button>
                  ))}
                </div>
              </div>
              <div className="sens-row is-full bl-tabular">
                <span>水平视野 (°)</span>
                <input
                  type="range"
                  aria-label="16:9 水平 FOV 滑条"
                  min={80}
                  max={135}
                  step={0.5}
                  value={aimPrefs.hipFovH16x9}
                  onChange={(e) => onChangeAimPrefs({ hipFovH16x9: Number(e.target.value) })}
                />
                <NumericDraftInput
                  value={aimPrefs.hipFovH16x9}
                  min={80}
                  max={135}
                  decimals={1}
                  className="aim-num-input"
                  ariaLabel="16:9 水平 FOV 数值"
                  onCommit={(val) => onChangeAimPrefs({ hipFovH16x9: val })}
                />
              </div>
            </div>

            <div className="perf-row">
              <span className="perf-row-label">画面比例（支持 4:3 拉伸与 4:3 黑边）</span>
              <div className="perf-pill-row is-three" role="group" aria-label="选择画面比例">
                {ASPECT_RATIO_OPTIONS.map((opt) => {
                  const active = opt.id === aspectRatioMode;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      className={`perf-pill ${active ? 'is-selected' : ''}`}
                      aria-pressed={active}
                      title={opt.desc}
                      onClick={() => onChangeAspectRatioMode(opt.id)}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
              <div className="perf-desc">{activeAspectMeta.desc}</div>
            </div>

            {aspectRatioMode === '4:3-stretched' && (
              <div className="settings-kv-row">
                <span className="settings-kv-label">
                  4:3 拉伸水平手感（{aimPrefs.stretchHorizComp ? '0.75× 视觉等速' : '1:1 物理 cm/360°'}）
                </span>
                <button
                  type="button"
                  className={`bl-btn is-compact ${aimPrefs.stretchHorizComp ? 'is-shield' : ''}`}
                  aria-pressed={aimPrefs.stretchHorizComp}
                  onClick={() =>
                    onChangeAimPrefs({ stretchHorizComp: !aimPrefs.stretchHorizComp })
                  }
                >
                  <span>{aimPrefs.stretchHorizComp ? '0.75× 补偿开' : '原速 1:1'}</span>
                </button>
              </div>
            )}
          </section>

          <section className="settings-group">
            <div className="settings-group-head">
              <span className="settings-group-title">视觉风格与舒适度</span>
            </div>

            <div className="settings-switch-grid">
              <div className="settings-kv-row">
                <span className="settings-kv-label">主题配色</span>
                <button type="button" className="bl-btn is-compact" onClick={onToggleTheme}>
                  <span>{theme === 'mocha' ? '暗色 Mocha' : '亮色漫画纸'}</span>
                </button>
              </div>
              <div className="settings-kv-row">
                <span className="settings-kv-label">漫画墨线</span>
                <button type="button" className="bl-btn is-compact" onClick={onToggleLinework}>
                  <span>{linework === 'comic' ? '手绘排线' : '干净矢量'}</span>
                </button>
              </div>
              <div className="settings-kv-row">
                <span className="settings-kv-label">屏幕扫描线</span>
                <button
                  type="button"
                  className={`bl-btn is-compact ${scanOn ? 'is-shield' : ''}`}
                  aria-pressed={scanOn}
                  onClick={onToggleScan}
                >
                  <span>{scanOn ? '开' : '关'}</span>
                </button>
              </div>
              <div className="settings-kv-row">
                <span
                  className="settings-kv-label"
                  title="爆头击杀、背刺处决或刀弹反时触发 16ms 漫画黑白冲击帧（防光敏可关）"
                >
                  击杀冲击帧（防光敏）
                </span>
                <button
                  type="button"
                  className={`bl-btn is-compact ${impactFrameOn ? 'is-shield' : ''}`}
                  aria-pressed={impactFrameOn}
                  onClick={onToggleImpactFrame}
                >
                  <span>{impactFrameOn ? '开 · 16ms' : '已关闭'}</span>
                </button>
              </div>
              <div className="settings-kv-row" style={{ gridColumn: '1 / -1' }}>
                <span
                  className="settings-kv-label"
                  title="开关顶部双杀/三连杀等连杀横幅，以及左上角无线电台词气泡（保留 ⚠ 危急警报）"
                >
                  连杀横幅与台词播报
                </span>
                <button
                  type="button"
                  className={`bl-btn is-compact ${killBroadcastOn ? 'is-shield' : ''}`}
                  aria-pressed={killBroadcastOn}
                  onClick={onToggleKillBroadcast}
                >
                  <span>{killBroadcastOn ? '开' : '已关闭'}</span>
                </button>
              </div>
            </div>
          </section>

          {onChangeFlashlightTuning && (
            <section className="settings-group is-echo">
              <div className="settings-group-head">
                <span className="settings-group-title is-echo">
                  🔦 战术手电灯光调节（[{kLaser}] 短按开关 / 长按轮盘单选）
                </span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span className="perf-card-summary bl-tabular">
                    {flashlightPower.toFixed(2)}×亮度 · {flashlightConeScale.toFixed(2)}×光圈 · {Math.round(flashlightRange)}m
                  </span>
                  <button
                    type="button"
                    className="bl-btn is-compact"
                    onClick={() => {
                      if (onToggleStrobeEyeCare) {
                        onToggleStrobeEyeCare(true);
                      } else {
                        onChangeFlashlightTuning(1.0, 1.0, 30);
                      }
                    }}
                  >
                    <span>重置默认</span>
                  </button>
                </div>
              </div>

              {(onToggleFlashlightDefault || onToggleStrobeEyeCare) && (
                <div className="settings-switch-grid">
                  {onToggleFlashlightDefault && (
                    <div className="settings-kv-row">
                      <span
                        className="settings-kv-label"
                        title="开局默认开启战术手电（暂停界面调节时可实时预览效果）"
                      >
                        默认开启战术手电
                      </span>
                      <button
                        type="button"
                        className={`bl-btn is-compact ${flashlightDefaultOn ? 'is-shield' : ''}`}
                        aria-pressed={flashlightDefaultOn}
                        onClick={() => onToggleFlashlightDefault(!flashlightDefaultOn)}
                      >
                        <span>{flashlightDefaultOn ? '开 · 照明' : '已关闭'}</span>
                      </button>
                    </div>
                  )}
                  {onToggleStrobeEyeCare && (
                    <div className="settings-kv-row">
                      <span
                        className="settings-kv-label"
                        title="默认开启柔和护眼模式；切换为「⚠ 少爷爆闪模式」将启用 14Hz 高频强光 + 1.7×亮度 / 1.5×光圈 / 60m 超远爆闪"
                      >
                        爆闪光照模式
                      </span>
                      <button
                        type="button"
                        className={`bl-btn is-compact ${strobeEyeCareMode ? 'is-shield' : 'is-danger'}`}
                        aria-pressed={!strobeEyeCareMode}
                        onClick={() => onToggleStrobeEyeCare(!strobeEyeCareMode)}
                      >
                        <span>{strobeEyeCareMode ? '🛡 柔和护眼（默认）' : '⚠ 少爷爆闪模式'}</span>
                      </button>
                    </div>
                  )}
                </div>
              )}

              {!strobeEyeCareMode && (
                <div className="strobe-master-warning bl-tabular" role="alert">
                  ⚠ 强光警示：已启用「少爷爆闪模式」（14Hz 高频强闪 · 1.7× 亮度 · 1.5× 光圈 · 60m 远射），光敏或暗室玩家请切回柔和护眼模式！
                </div>
              )}

              <div className="sens-row is-full bl-tabular">
                <span>亮度倍率</span>
                <input
                  type="range"
                  aria-label="战术手电亮度倍率"
                  min={0.2}
                  max={3.0}
                  step={0.05}
                  value={flashlightPower}
                  onChange={(e) =>
                    onChangeFlashlightTuning(Number(e.target.value), flashlightConeScale, flashlightRange)
                  }
                />
                <NumericDraftInput
                  value={flashlightPower}
                  min={0.2}
                  max={3.0}
                  decimals={2}
                  className="aim-num-input"
                  ariaLabel="战术手电亮度数值"
                  onCommit={(val) => onChangeFlashlightTuning(val, flashlightConeScale, flashlightRange)}
                />
              </div>

              <div className="sens-row is-full bl-tabular">
                <span>光圈大小</span>
                <input
                  type="range"
                  aria-label="战术手电光圈大小"
                  min={0.5}
                  max={2.0}
                  step={0.05}
                  value={flashlightConeScale}
                  onChange={(e) =>
                    onChangeFlashlightTuning(flashlightPower, Number(e.target.value), flashlightRange)
                  }
                />
                <NumericDraftInput
                  value={flashlightConeScale}
                  min={0.5}
                  max={2.0}
                  decimals={2}
                  className="aim-num-input"
                  ariaLabel="战术手电光圈大小数值"
                  onCommit={(val) => onChangeFlashlightTuning(flashlightPower, val, flashlightRange)}
                />
              </div>

              <div className="sens-row is-full bl-tabular">
                <span>照射距离 (m)</span>
                <input
                  type="range"
                  aria-label="战术手电照射距离"
                  min={12}
                  max={60}
                  step={1}
                  value={flashlightRange}
                  onChange={(e) =>
                    onChangeFlashlightTuning(flashlightPower, flashlightConeScale, Number(e.target.value))
                  }
                />
                <NumericDraftInput
                  value={flashlightRange}
                  min={12}
                  max={60}
                  integer
                  className="aim-num-input"
                  ariaLabel="战术手电照射距离数值"
                  onCommit={(val) => onChangeFlashlightTuning(flashlightPower, flashlightConeScale, val)}
                />
              </div>
            </section>
          )}
        </div>
      )}

      {/* TAB 3: 音频 */}
      {resolvedTab === 'audio' && (
        <div className="settings-panel-body" role="tabpanel" aria-label="音频设置">
          <section className="settings-group">
            <div className="settings-group-head">
              <span className="settings-group-title">音量与开关</span>
              <button
                type="button"
                className={`bl-btn is-compact ${soundOn ? 'is-shield' : ''}`}
                aria-pressed={soundOn}
                onClick={onToggleSound}
              >
                <span>{soundOn ? '🔊 总音效：开' : '🔇 总音效：关'}</span>
              </button>
            </div>

            <div className="sliders-grid">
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
                <span style={{ minWidth: 38, textAlign: 'right', color: 'var(--bl-echo)' }}>
                  {Math.round(masterVolume * 100)}%
                </span>
              </label>

              <label className="sens-row bl-tabular">
                <span>音乐音量</span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={musicVolume}
                  onChange={(e) => onChangeMusicVolume(Number(e.target.value))}
                />
                <span style={{ minWidth: 38, textAlign: 'right', color: 'var(--bl-accent)' }}>
                  {Math.round(musicVolume * 100)}%
                </span>
              </label>
            </div>

            <div className="settings-kv-row">
              <span
                className="settings-kv-label"
                title="实录重铸（默认）：4 麦精修 CC0 真实枪声（AK-47 / PPSh / M12 泵动霰弹 / 重型左轮 / 莫辛 / 炽天使圣裁）、机械换弹与短室感混响；经典合成：原版 V8/V12 纯程序街机合成手感（嘉豪始终保持实录）"
              >
                {selectedHunter === 'jiahao'
                  ? '战斗音效方案（常规猎人 · 嘉豪始终保持实录）'
                  : '战斗音效方案（点击试听）'}
              </span>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className={`bl-btn is-compact ${sfxProfile === 'realistic' ? 'is-shield' : ''}`}
                  aria-pressed={sfxProfile === 'realistic'}
                  onClick={() => onChangeSfxProfile('realistic')}
                >
                  <span>实录重铸</span>
                </button>
                <button
                  type="button"
                  className={`bl-btn is-compact ${sfxProfile === 'classic' ? 'is-shield' : ''}`}
                  aria-pressed={sfxProfile === 'classic'}
                  onClick={() => onChangeSfxProfile('classic')}
                >
                  <span>经典合成</span>
                </button>
              </div>
            </div>

            <div className="settings-kv-row">
              <span
                className="settings-kv-label"
                title="开关威龙（嘉豪）的 3 条粤语语音：我来同你玩 / 你不行，下一个 / 我从来都唔会输"
              >
                威龙语音播报（喷气 / 击杀 / 清场）
              </span>
              <button
                type="button"
                className={`bl-btn is-compact ${jiahaoVoicesOn ? 'is-shield' : ''}`}
                aria-pressed={jiahaoVoicesOn}
                onClick={onToggleJiahaoVoices}
              >
                <span>{jiahaoVoicesOn ? '开' : '已关闭'}</span>
              </button>
            </div>
          </section>

          <div className="music-jukebox-bar">
            <div className="music-jukebox-head">
              <span className="music-jukebox-label">🎵 背景配乐 / 切歌器（13 首）</span>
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
                    : `♪ ${activeMusicTrackName} · ${activeMusicBpm} BPM${
                        activeTrackMeta?.durationSec
                          ? ` · ${formatTrackDuration(activeTrackMeta.durationSec)}`
                          : ''
                      }`}
                </span>
                {!isMusicMuted && musicSelection === 'auto' && (
                  <span className="music-auto-chip">AUTO</span>
                )}
              </span>
            </div>

            <div className="music-album-section">
              <div className="music-album-head">
                <span className="music-album-title">★ 原创长曲精选专辑（2:10–2:23 完整起承转合）</span>
                {musicSelection !== 'auto' && (
                  <button
                    type="button"
                    className="bl-btn is-compact music-auto-reset-btn"
                    onClick={() => onChangeMusicSelection('auto')}
                    title="恢复按地图与模式自动切换配乐"
                  >
                    <span>恢复随关自动</span>
                  </button>
                )}
              </div>
              <div className="music-album-grid" role="list" aria-label="原创长曲精选专辑">
                {MUSIC_TRACK_LIST.filter((t) => t.isFullAlbum).map((t) => {
                  const isActive = !isMusicMuted && activeMusicTrackId === t.id;
                  const isLocked = musicSelection === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      className={`music-album-card ${isActive ? 'is-active' : ''}`}
                      style={{ '--track-color': t.accentHex } as CSSProperties}
                      aria-pressed={isLocked}
                      onClick={() => onChangeMusicSelection(t.id)}
                      title={`${t.name}（${t.subtitle}）· ${t.bpm} BPM · ${t.keyLabel}`}
                    >
                      <span className="music-album-card-top">
                        <span className="music-album-card-name">
                          {isActive ? '▶ ' : '♪ '}
                          {t.name}
                        </span>
                        <span className="music-album-card-dur bl-tabular">
                          {formatTrackDuration(t.durationSec)}
                        </span>
                      </span>
                      <span className="music-album-card-meta bl-tabular">
                        <span>{t.styleTag ?? t.subtitle}</span>
                        <span>{t.bpm} BPM</span>
                      </span>
                    </button>
                  );
                })}
              </div>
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
                value={musicSelection}
                onChange={(e) => onChangeMusicSelection(e.target.value as MusicSelectionId)}
              >
                <option value="auto">自动随关切曲（按场景/模式/Boss自动切换）</option>
                <optgroup label="★ 原创长曲精选专辑（完整起承转合）">
                  {MUSIC_TRACK_LIST.filter((t) => t.isFullAlbum).map((t) => (
                    <option key={t.id} value={t.id}>
                      ★ {t.name} · {t.bpm} BPM ({formatTrackDuration(t.durationSec)}) — {t.subtitle}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="经典动态战斗电音（8 首）">
                  {MUSIC_TRACK_LIST.filter((t) => !t.isFullAlbum).map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} · {t.bpm} BPM — {t.subtitle}
                    </option>
                  ))}
                </optgroup>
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
        </div>
      )}

      {/* TAB 4: 玩法与配装 */}
      {resolvedTab === 'gameplay' && (
        <div className="settings-panel-body" role="tabpanel" aria-label="玩法与配装设置">
          <section className="settings-group">
            <div className="settings-group-head">
              <span className="settings-group-title">特殊玩法开关</span>
            </div>
            <div className="settings-mutator-list">
              <div className={`settings-mutator-row ${bulletTimeMode ? 'is-bt-on' : ''}`}>
                <div className="settings-mutator-info">
                  <span className="settings-mutator-title">⏱ 全局子弹时间</span>
                  <span className="settings-mutator-sub">静止 6% 慢放，移动或开火立刻全速</span>
                </div>
                <button
                  type="button"
                  className={`bl-btn is-compact ${bulletTimeMode ? 'is-danger' : 'is-shield'}`}
                  aria-pressed={bulletTimeMode}
                  onClick={() => onToggleBulletTime(!bulletTimeMode)}
                >
                  <span>{bulletTimeMode ? '✓ 已开启' : '未开启'}</span>
                </button>
              </div>

              <div className={`settings-mutator-row ${rhythmMode ? 'is-rhythm-on' : ''}`}>
                <div className="settings-mutator-info">
                  <span className="settings-mutator-title">🎵 {activeMusicBpm} BPM 动态节拍射击</span>
                  <span className="settings-mutator-sub">踩拍起手扫射，逢正拍打出 +35% 重拍金弹</span>
                </div>
                <button
                  type="button"
                  className={`bl-btn is-compact ${rhythmMode ? 'is-primary' : 'is-shield'}`}
                  aria-pressed={rhythmMode}
                  onClick={() => onToggleRhythmMode(!rhythmMode)}
                >
                  <span>{rhythmMode ? '✓ 已开启' : '未开启'}</span>
                </button>
              </div>

              {onToggleRecoilJump && (
                <div className={`settings-mutator-row ${recoilJumpEnabled ? 'is-rhythm-on' : ''}`}>
                  <div className="settings-mutator-info">
                    <span className="settings-mutator-title">🚀 后坐力起飞（物理整活）</span>
                    <span className="settings-mutator-sub">滞空俯射霰弹 / 轨炮 / AWM 或后滑铲射击获得反向推进，站立射击零干扰</span>
                  </div>
                  <button
                    type="button"
                    className={`bl-btn is-compact ${recoilJumpEnabled ? 'is-primary' : 'is-shield'}`}
                    aria-pressed={recoilJumpEnabled}
                    onClick={() => onToggleRecoilJump(!recoilJumpEnabled)}
                  >
                    <span>{recoilJumpEnabled ? '✓ 已开启' : '已关闭'}</span>
                  </button>
                </div>
              )}
            </div>
          </section>

          <section className="settings-group">
            <div className="settings-group-head">
              <span className="settings-group-title">
                💣 嘉豪（VH-04）AWM 空枪惩罚档位（支持局内随时切换 · 全档得分 ×1.0）
              </span>
              {onOpenJiahaoSetup && (
                <button
                  type="button"
                  className="bl-btn is-compact is-shield"
                  onClick={onOpenJiahaoSetup}
                >
                  <span>⚙ 嘉豪键位向导</span>
                </button>
              )}
            </div>
            <div className="jiahao-penalty-bar is-in-settings" role="group" aria-label="嘉豪空枪惩罚档位">
              <div className="jiahao-penalty-pills is-wide">
                {JIAHAO_MISS_PENALTY_TIERS.map((tier) => {
                  const isSel = tier.id === jiahaoMissPenaltyMode;
                  return (
                    <button
                      key={tier.id}
                      type="button"
                      className={`jiahao-penalty-pill ${isSel ? 'is-selected' : ''} is-tier-${tier.id}`}
                      style={{ '--tier-color': tier.accentHex } as CSSProperties}
                      aria-pressed={isSel}
                      onClick={() => onChangeJiahaoMissPenaltyMode(tier.id)}
                    >
                      <span>{tier.label}</span>
                      <span className="jiahao-penalty-pill-sub">{tier.shortBadge}</span>
                    </button>
                  );
                })}
              </div>
              <div className="jiahao-penalty-bar-desc">
                {(JIAHAO_MISS_PENALTY_TIERS.find((t) => t.id === jiahaoMissPenaltyMode) ??
                  JIAHAO_MISS_PENALTY_TIERS[2]
                ).summary}
              </div>
            </div>
          </section>

          {mode === 'title' && onSetMayhemLevel && onToggleDailySeed && (
            <section className="settings-group">
              <div className="settings-group-head">
                <span className="settings-group-title">挑战难度与每日种子</span>
              </div>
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
                    波次、掉落与强化完全同步，适合冲分。
                  </div>
                </div>
              </div>
            </section>
          )}

          <section className="settings-group">
            <div className="settings-group-head">
              <span className="settings-group-title">
                战术手雷模组（[{kGrenade}] 投掷{selectedHunter === 'jiahao' ? ' · 嘉豪专属为磁吸 C4' : ''}）
              </span>
            </div>
            <div className="grenade-pill-row">
              {GRENADE_MODS.map((g) => {
                const active = g.id === selectedGrenadeMod;
                return (
                  <button
                    key={g.id}
                    type="button"
                    className={`grenade-pill ${active ? 'is-selected' : ''}`}
                    style={{ '--grenade-color': g.accentHex } as CSSProperties}
                    aria-pressed={active}
                    onClick={() => onSelectGrenadeMod(g.id)}
                    title={g.desc}
                  >
                    <span style={{ color: g.accentHex, fontWeight: 900 }}>💣 {g.name}</span>
                    <span className="bl-tabular" style={{ fontSize: 10, color: 'var(--bl-text-muted)' }}>
                      {g.tag} · {g.cooldown}s
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* TAB 5: 刀皮（独立纯刀皮选择界面） */}
      {resolvedTab === 'knife' && (
        <div className="settings-panel-body" role="tabpanel" aria-label="近战刀皮选择">
          <section className="settings-group is-echo">
            <div className="settings-group-head">
              <span className="settings-group-title is-echo">
                🔪 近战刀皮库（共 {KNIFE_SKINS.length} 款）
              </span>
              <span className="perf-card-summary bl-tabular">
                [{formatKeyCode(kb.slot3)}] 切刀 · [{formatKeyCode(kb.inspect)}] 检视 · [{formatKeyCode(kb.cycleKnife)}] 快捷换皮
              </span>
            </div>
            <div className="settings-knife-showcase-grid">
              {KNIFE_SKINS.map((k) => {
                const active = k.id === selectedKnifeSkin;
                const rar = RARITY_TABLE[k.rarity];
                const col = theme === 'light' ? rar.lightHex : k.accentHex;
                const [shortName, subName] = k.name.split(' · ');
                return (
                  <button
                    key={k.id}
                    type="button"
                    className={`settings-knife-card ${active ? 'is-selected' : ''}`}
                    style={{ '--knife-color': col } as CSSProperties}
                    aria-pressed={active}
                    onClick={() => onSelectKnifeSkin(k.id)}
                  >
                    <div className="settings-knife-card-top">
                      <span className="settings-knife-name" style={{ color: col }}>
                        {shortName}
                      </span>
                      <span className={`settings-knife-badge ${active ? 'is-equipped' : ''}`}>
                        {active ? '✓ 已装备' : rar.name}
                      </span>
                    </div>
                    {subName && <span className="settings-knife-sub">{subName}</span>}
                    <span className="settings-knife-tag">{k.combat.combatTag}</span>
                    <span className="settings-knife-inspect">{k.inspectStyle}</span>
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* TAB 5: 排行 */}
      {resolvedTab === 'leaderboard' && hasLeaderboard && (
        <div className="settings-panel-body" role="tabpanel" aria-label="本地排行榜">
          <div className="leaderboard-box bl-tabular">
            <div className="leaderboard-head">
              <span>★ 本地猎人榜 TOP {Math.min(5, leaderboard.length)}</span>
              <span style={{ color: 'var(--bl-text-muted)', fontSize: 10.5 }}>本地记录</span>
            </div>
            {leaderboard.slice(0, 5).map((r, i) => {
              const styleInfo = r.maxStyleRank ? STYLE_RANK_META[r.maxStyleRank] : null;
              return (
                <div key={r.id} className="leaderboard-row">
                  <span className="lb-rank">#{i + 1}</span>
                  <span className="lb-score-wrap">
                    <span style={{ fontWeight: 900, color: 'var(--bl-accent)' }}>
                      {r.score.toLocaleString()}
                    </span>
                    <span className="lb-pills">
                      {r.isCampaign && <span className="lb-pill is-stage is-train">🏆 战役</span>}
                      {!r.isCampaign &&
                        r.arenaId &&
                        (() => {
                          const ab = formatArenaBadge(r.arenaId);
                          return <span className={`lb-pill is-stage ${ab.cls}`}>{ab.label}</span>;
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
                  <span>
                    {r.kills}杀/◎{r.headshots}
                  </span>
                  <span
                    style={{
                      textTransform: 'uppercase',
                      color: r.hunterId === 'jiahao' ? '#22E58A' : 'var(--bl-echo)',
                    }}
                  >
                    {r.hunterId === 'jiahao' ? '嘉豪' : r.hunterId}
                  </span>
                  <span style={{ color: 'var(--bl-text-muted)' }}>{r.dateLabel}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
