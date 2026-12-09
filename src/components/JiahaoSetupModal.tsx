import { useEffect, useState } from 'react';
import {
  AIM_PRESET_LIST,
  ASPECT_RATIO_OPTIONS,
  calcAimTelemetry,
  convertPresetSensitivity,
  getPresetMeta,
} from '../game/aimPrefs';
import {
  FORBIDDEN_REBIND_CODES,
  formatKeyCode,
  isWheelBindCode,
  mouseButtonToCode,
} from '../game/keybinds';
import type {
  AimPrefs,
  AimPresetId,
  AspectRatioMode,
  ControlPrefs,
  TacticalStanceMode,
} from '../game/types';

export interface JiahaoQuickSetupResult {
  aspectRatioMode: AspectRatioMode;
  aimPatch: Partial<AimPrefs>;
  tacticalStanceMode: TacticalStanceMode;
  tacticalStanceToggle: boolean;
  tacticalStanceKey: string;
  jiahaoJetKey: string;
  jiahaoStrobeKey: string;
}

interface JiahaoSetupModalProps {
  controlPrefs: ControlPrefs;
  aimPrefs: AimPrefs;
  aspectRatioMode: AspectRatioMode;
  onApply: (result: JiahaoQuickSetupResult) => void;
  onSkip: () => void;
}

type WizardStep = 1 | 2 | 3 | 4 | 5 | 6;

const STEP_LABELS: readonly { step: WizardStep; label: string }[] = [
  { step: 1, label: '1 画面比例' },
  { step: 2, label: '2 灵敏度/FOV' },
  { step: 3, label: '3 据枪方式' },
  { step: 4, label: '4 据枪/倍率键' },
  { step: 5, label: '5 动力喷气' },
  { step: 6, label: '6 枪械爆闪' },
];

const DEDICATED_KEY_PRESETS: readonly { code: string; label: string; hint: string }[] = [
  { code: 'CapsLock', label: 'Caps', hint: '左小指顺手' },
  { code: 'MouseBack', label: '侧键4', hint: '鼠标拇指后键' },
  { code: 'MouseForward', label: '侧键5', hint: '鼠标拇指前键' },
  { code: 'KeyV', label: 'V', hint: '左手大拇指' },
  { code: 'KeyC', label: 'C', hint: '左手大拇指' },
];

const SCOPE_TOGGLE_KEY_PRESETS: readonly { code: string; label: string; hint: string }[] = [
  { code: 'WheelAny', label: '滚轮上/下', hint: '推荐 · 开镜滚轮双向切' },
  { code: 'WheelUp', label: '滚轮上', hint: '开镜向上滚切换' },
  { code: 'WheelDown', label: '滚轮下', hint: '开镜向下滚切换' },
  { code: 'MouseMiddle', label: '中键', hint: '滚轮按下切换' },
  { code: 'CapsLock', label: 'Caps', hint: '经典侧倾键位' },
  { code: 'MouseBack', label: '侧键4', hint: '鼠标拇指后键' },
  { code: 'MouseForward', label: '侧键5', hint: '鼠标拇指前键' },
];

const JET_KEY_PRESETS: readonly { code: string; label: string; hint: string }[] = [
  { code: 'KeyV', label: 'V', hint: '默认推荐 · 释放 E 互动' },
  { code: 'KeyE', label: 'E', hint: '经典互动位' },
  { code: 'KeyQ', label: 'Q', hint: '大招位 · 左手食指顺手' },
  { code: 'MouseBack', label: '侧键4', hint: '右手拇指瞬喷' },
  { code: 'MouseForward', label: '侧键5', hint: '右手拇指瞬喷' },
];

const STROBE_KEY_PRESETS: readonly { code: string; label: string; hint: string }[] = [
  { code: 'KeyQ', label: 'Q', hint: '默认推荐 · 嘉豪专属空位' },
  { code: 'MouseBack', label: '侧键4', hint: '鼠标拇指瞬开爆闪' },
  { code: 'MouseForward', label: '侧键5', hint: '鼠标拇指瞬开爆闪' },
  { code: 'KeyH', label: 'H', hint: '右手近距快捷键' },
  { code: 'KeyT', label: 'T', hint: '左手食指顺手位' },
];

function formatNum(value: number, decimals: number, integer = false): string {
  if (!Number.isFinite(value)) return '0';
  if (integer) return String(Math.round(value));
  return Number(value.toFixed(decimals)).toString();
}

export function JiahaoSetupModal({
  controlPrefs,
  aimPrefs,
  aspectRatioMode,
  onApply,
  onSkip,
}: JiahaoSetupModalProps) {
  const [step, setStep] = useState<WizardStep>(1);

  // Step 1: 4:3 Stretched / Aspect Ratio
  const [aspectMode, setAspectMode] = useState<AspectRatioMode>(aspectRatioMode);
  const [stretchHorizComp, setStretchHorizComp] = useState<boolean>(aimPrefs.stretchHorizComp);

  // Step 2: Sensitivity & Horizontal FOV
  const [preset, setPreset] = useState<AimPresetId>(aimPrefs.preset);
  const [sensitivity, setSensitivity] = useState<number>(aimPrefs.sensitivity);
  const [sensFocused, setSensFocused] = useState(false);
  const [sensDraft, setSensDraft] = useState(() =>
    formatNum(aimPrefs.sensitivity, aimPrefs.preset === 'valorant' ? 3 : 2)
  );
  const [mouseDpi, setMouseDpi] = useState<number>(aimPrefs.mouseDpi);
  const [dpiFocused, setDpiFocused] = useState(false);
  const [dpiDraft, setDpiDraft] = useState(() => String(Math.round(aimPrefs.mouseDpi)));
  const [mdvCoeff, setMdvCoeff] = useState<number>(aimPrefs.mdvCoeff);
  const [hipFovH16x9, setHipFovH16x9] = useState<number>(aimPrefs.hipFovH16x9);
  const [fovFocused, setFovFocused] = useState(false);
  const [fovDraft, setFovDraft] = useState(() => formatNum(aimPrefs.hipFovH16x9, 1));

  // Step 3 & 4: Tactical Stance Mode & Key (supports Mouse Wheel in scope-toggle mode)
  const [mode, setMode] = useState<TacticalStanceMode>(controlPrefs.tacticalStanceMode);
  const [tacToggle, setTacToggle] = useState<boolean>(controlPrefs.tacticalStanceToggle);
  const [tacKey, setTacKey] = useState<string>(controlPrefs.keybinds.tacticalStance || 'CapsLock');
  const [tacKeyCustomTouched, setTacKeyCustomTouched] = useState(false);

  // Step 5 & 6: Jet Key & AWM Tactical Strobe Key
  const [jetKey, setJetKey] = useState<string>(controlPrefs.jiahaoJetKey || 'KeyV');
  const [strobeKey, setStrobeKey] = useState<string>(controlPrefs.jiahaoStrobeKey || 'KeyQ');
  const [listening, setListening] = useState<'tac' | 'jet' | 'strobe' | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const presetMeta = getPresetMeta(preset);
  const sensDecimals = preset === 'valorant' ? 3 : 2;

  useEffect(() => {
    if (!sensFocused) {
      setSensDraft(formatNum(sensitivity, sensDecimals));
    }
  }, [sensitivity, sensDecimals, sensFocused]);

  useEffect(() => {
    if (!dpiFocused) {
      setDpiDraft(String(Math.round(mouseDpi)));
    }
  }, [mouseDpi, dpiFocused]);

  useEffect(() => {
    if (!fovFocused) {
      setFovDraft(formatNum(hipFovH16x9, 1));
    }
  }, [hipFovH16x9, fovFocused]);

  useEffect(() => {
    if (!listening) return;

    const commitCode = (code: string) => {
      if (FORBIDDEN_REBIND_CODES.has(code)) {
        setNotice(`按键 ${formatKeyCode(code)} 为系统保留键，请换一个按键`);
        return;
      }
      if (listening === 'tac') {
        setTacKey(code);
        setTacKeyCustomTouched(true);
      } else if (listening === 'jet') {
        setJetKey(code);
      } else {
        setStrobeKey(code);
      }
      setListening(null);
      setNotice(null);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.code === 'Escape') {
        setListening(null);
        setNotice(null);
        return;
      }
      commitCode(e.code);
    };

    const onMouseDown = (e: MouseEvent) => {
      if (e.button === 0) return;
      const mCode = mouseButtonToCode(e.button, true);
      if (!mCode) return;
      e.preventDefault();
      e.stopPropagation();
      commitCode(mCode);
    };

    const onAuxClick = (e: MouseEvent) => {
      if (mouseButtonToCode(e.button, true)) {
        e.preventDefault();
        e.stopPropagation();
      }
    };

    const onContextMenu = (e: MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
    };

    const onWheel = (e: WheelEvent) => {
      if (listening !== 'tac' || mode !== 'scope-toggle') return;
      if (e.deltaY === 0) return;
      e.preventDefault();
      e.stopPropagation();
      commitCode(e.deltaY < 0 ? 'WheelUp' : 'WheelDown');
    };

    window.addEventListener('keydown', onKeyDown, { capture: true });
    window.addEventListener('mousedown', onMouseDown, { capture: true });
    window.addEventListener('auxclick', onAuxClick, { capture: true });
    window.addEventListener('contextmenu', onContextMenu, { capture: true });
    if (listening === 'tac' && mode === 'scope-toggle') {
      window.addEventListener('wheel', onWheel, { capture: true, passive: false });
    }
    return () => {
      window.removeEventListener('keydown', onKeyDown, { capture: true });
      window.removeEventListener('mousedown', onMouseDown, { capture: true });
      window.removeEventListener('auxclick', onAuxClick, { capture: true });
      window.removeEventListener('contextmenu', onContextMenu, { capture: true });
      window.removeEventListener('wheel', onWheel, { capture: true });
    };
  }, [listening, mode]);

  const handleSelectPreset = (nextPreset: AimPresetId) => {
    if (nextPreset === preset) return;
    const converted = convertPresetSensitivity(
      sensitivity,
      preset,
      nextPreset,
      aimPrefs.customYawDeg
    );
    setPreset(nextPreset);
    setSensitivity(converted);
  };

  const commitSensDraft = (raw: string) => {
    const parsed = Number(raw.trim());
    if (!Number.isFinite(parsed) || raw.trim() === '') {
      setSensDraft(formatNum(sensitivity, sensDecimals));
      return;
    }
    const clamped = Math.max(presetMeta.minSens, Math.min(presetMeta.maxSens, parsed));
    const rounded = Number(clamped.toFixed(sensDecimals));
    setSensitivity(rounded);
    setSensDraft(formatNum(rounded, sensDecimals));
  };

  const commitDpiDraft = (raw: string) => {
    const parsed = Number(raw.trim());
    if (!Number.isFinite(parsed) || raw.trim() === '') {
      setDpiDraft(String(Math.round(mouseDpi)));
      return;
    }
    const clamped = Math.max(100, Math.min(16000, Math.round(parsed)));
    setMouseDpi(clamped);
    setDpiDraft(String(clamped));
  };

  const commitFovDraft = (raw: string) => {
    const parsed = Number(raw.trim());
    if (!Number.isFinite(parsed) || raw.trim() === '') {
      setFovDraft(formatNum(hipFovH16x9, 1));
      return;
    }
    const clamped = Math.max(80, Math.min(135, parsed));
    const rounded = Number(clamped.toFixed(1));
    setHipFovH16x9(rounded);
    setFovDraft(formatNum(rounded, 1));
  };

  const handleSelectMode = (nextMode: TacticalStanceMode) => {
    setMode(nextMode);
    setListening(null);
    setNotice(null);
    if (!tacKeyCustomTouched) {
      if (nextMode === 'scope-toggle' && tacKey === 'CapsLock') {
        setTacKey('WheelAny');
      } else if (nextMode === 'dedicated' && (isWheelBindCode(tacKey) || tacKey === 'MouseMiddle')) {
        setTacKey('CapsLock');
      }
    } else if (nextMode === 'dedicated' && isWheelBindCode(tacKey)) {
      // Dedicated tactical stance cannot use wheel hold/toggle; fall back cleanly to CapsLock
      setTacKey('CapsLock');
    }
  };

  const previewAimPrefs: AimPrefs = {
    ...aimPrefs,
    preset,
    sensitivity,
    mouseDpi,
    mdvCoeff,
    hipFovH16x9,
    stretchHorizComp,
  };
  const telemetry = calcAimTelemetry(previewAimPrefs, aspectMode);
  const activeAspectMeta =
    ASPECT_RATIO_OPTIONS.find((a) => a.id === aspectMode) ?? ASPECT_RATIO_OPTIONS[0];
  const activeTacPresets = mode === 'dedicated' ? DEDICATED_KEY_PRESETS : SCOPE_TOGGLE_KEY_PRESETS;
  const sameKeyConflict = jetKey === tacKey;
  const strobeConflictJet = strobeKey === jetKey;
  const strobeConflictTac = strobeKey === tacKey;
  const kLaser = formatKeyCode(controlPrefs.keybinds.toggleLaser);

  const goStep = (next: WizardStep) => {
    setListening(null);
    setNotice(null);
    setStep(next);
  };

  const handleConfirm = () => {
    setListening(null);
    onApply({
      aspectRatioMode: aspectMode,
      aimPatch: {
        preset,
        sensitivity,
        mouseDpi,
        mdvCoeff,
        hipFovH16x9,
        stretchHorizComp,
      },
      tacticalStanceMode: mode,
      tacticalStanceToggle: tacToggle,
      tacticalStanceKey: tacKey,
      jiahaoJetKey: jetKey,
      jiahaoStrobeKey: strobeKey,
    });
  };

  const nextLabel =
    step === 1
      ? '下一步：灵敏度与 FOV →'
      : step === 2
        ? '下一步：战术据枪方式 →'
        : step === 3
          ? mode === 'dedicated'
            ? '下一步：选独立按键 →'
            : '下一步：选切换倍率键 →'
          : step === 4
            ? '下一步：选动力喷气键 →'
            : '下一步：选枪械爆闪键 →';

  return (
    <div
      className="overlay-backdrop jiahao-setup-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="嘉豪开局配置向导"
    >
      <div className="bl-card-wrap jiahao-setup-shell">
        <section className="bl-card">
          <div className="bl-card-inner jiahao-setup-inner">
            <header className="jiahao-setup-head">
              <div className="jiahao-setup-title-row">
                <span className="hunter-code-badge is-jiahao">VH-04 // 嘉豪模式</span>
                <h2 className="jiahao-setup-title">开局手感与键位向导</h2>
              </div>
              <div className="jiahao-setup-steps bl-tabular" aria-label="配置步骤">
                {STEP_LABELS.map((item, idx) => (
                  <span key={item.step} className="jiahao-step-wrap">
                    <button
                      type="button"
                      className={`jiahao-step-pill ${
                        step === item.step ? 'is-current' : step > item.step ? 'is-done' : ''
                      }`}
                      onClick={() => goStep(item.step)}
                    >
                      {item.label}
                    </button>
                    {idx < STEP_LABELS.length - 1 && <span className="jiahao-step-sep">→</span>}
                  </span>
                ))}
              </div>
            </header>

            {/* STEP 1: 4:3 Stretched */}
            {step === 1 && (
              <div className="jiahao-setup-body">
                <div className="jiahao-setup-question">
                  第一步：要不要开启【4:3 拉伸】？
                </div>
                <div className="jiahao-setup-note">
                  随时可在「设置 → 画面」中热切换，血条、准星与伤害数字会自动精准对齐，文字不发糊。
                </div>

                <div className="jiahao-mode-cards" role="radiogroup" aria-label="是否开启4:3拉伸">
                  <button
                    type="button"
                    role="radio"
                    aria-checked={aspectMode === '4:3-stretched'}
                    className={`jiahao-mode-card ${aspectMode === '4:3-stretched' ? 'is-selected' : ''}`}
                    onClick={() => setAspectMode('4:3-stretched')}
                  >
                    <div className="jiahao-mode-card-head">
                      <span className="jiahao-mode-card-title">📺 开启 4:3 拉伸</span>
                      <span className="jiahao-mode-card-tag">FPS 热门</span>
                    </div>
                    <p className="jiahao-mode-card-desc">
                      4:3 透视铺满全屏，敌人与头部视觉横向加宽 1.33×，中近距离拉枪更醒目。
                    </p>
                  </button>

                  <button
                    type="button"
                    role="radio"
                    aria-checked={aspectMode === 'native'}
                    className={`jiahao-mode-card ${aspectMode === 'native' ? 'is-selected' : ''}`}
                    onClick={() => setAspectMode('native')}
                  >
                    <div className="jiahao-mode-card-head">
                      <span className="jiahao-mode-card-title">🖥 保持原生满屏</span>
                      <span className="jiahao-mode-card-tag">16:9 标准</span>
                    </div>
                    <p className="jiahao-mode-card-desc">
                      跟随显示器原生宽高比，左右视野更宽广、物体比例自然无拉伸。
                    </p>
                  </button>
                </div>

                <div className="jiahao-sub-toggle-row">
                  <span className="jiahao-sub-label">其他比例 / 拉伸手感：</span>
                  <div className="jiahao-sub-pills">
                    <button
                      type="button"
                      className={`jiahao-preset-btn ${aspectMode === '4:3-bars' ? 'is-selected' : ''}`}
                      aria-pressed={aspectMode === '4:3-bars'}
                      onClick={() => setAspectMode('4:3-bars')}
                    >
                      4:3 黑边（居中无拉伸）
                    </button>
                    {aspectMode === '4:3-stretched' && (
                      <button
                        type="button"
                        className={`jiahao-preset-btn ${stretchHorizComp ? 'is-selected' : ''}`}
                        aria-pressed={stretchHorizComp}
                        onClick={() => setStretchHorizComp((v) => !v)}
                      >
                        {stretchHorizComp
                          ? '拉伸补偿：0.75× 视觉等速（已开）'
                          : '拉伸补偿：原速 1:1（物理 cm/360°）'}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* STEP 2: Sensitivity & Horizontal FOV */}
            {step === 2 && (
              <div className="jiahao-setup-body">
                <div className="jiahao-setup-question">
                  第二步：填写你的【灵敏度】与【水平 FOV】
                </div>

                <div className="aim-telemetry-strip bl-tabular" aria-label="向导灵敏度预览">
                  <div className="aim-tele-cell is-primary">
                    <span className="aim-tele-k">腰射 cm/360°</span>
                    <span className="aim-tele-v">{telemetry.hipCm360.toFixed(1)} cm</span>
                  </div>
                  <div className="aim-tele-cell">
                    <span className="aim-tele-k">eDPI</span>
                    <span className="aim-tele-v">{telemetry.edpi}</span>
                  </div>
                  <div className="aim-tele-cell">
                    <span className="aim-tele-k">16:9 水平 FOV</span>
                    <span className="aim-tele-v">{hipFovH16x9.toFixed(1)}°</span>
                  </div>
                  <div className="aim-tele-cell">
                    <span className="aim-tele-k">
                      {aspectMode === 'native' ? '垂直 FOV' : '4:3 水平 FOV'}
                    </span>
                    <span className="aim-tele-v">
                      {aspectMode === 'native'
                        ? `${telemetry.hipVfovDeg.toFixed(1)}°`
                        : `${telemetry.hipHfov4x3Deg.toFixed(1)}°`}
                    </span>
                  </div>
                </div>

                <div className="aim-mdv-box bl-tabular">
                  <div className="aim-dpi-row">
                    <span className="perf-row-label">水平 FOV（16:9 基准 · 80°~135°，可直接输入数字）</span>
                    <div className="aim-dpi-controls">
                      {[80, 90, 103, 108.5, 120, 135].map((fov) => (
                        <button
                          key={fov}
                          type="button"
                          className={`perf-pill aim-mini-pill ${Math.abs(hipFovH16x9 - fov) < 0.2 ? 'is-selected' : ''}`}
                          aria-pressed={Math.abs(hipFovH16x9 - fov) < 0.2}
                          onClick={() => setHipFovH16x9(fov)}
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
                      aria-label="向导水平 FOV 滑条"
                      min={80}
                      max={135}
                      step={0.5}
                      value={hipFovH16x9}
                      onChange={(e) => setHipFovH16x9(Number(e.target.value))}
                    />
                    <input
                      type="text"
                      inputMode="decimal"
                      autoComplete="off"
                      spellCheck={false}
                      className="aim-num-input"
                      aria-label="向导水平 FOV 手动输入"
                      value={fovFocused ? fovDraft : formatNum(hipFovH16x9, 1)}
                      onFocus={(e) => {
                        setFovFocused(true);
                        setFovDraft(formatNum(hipFovH16x9, 1));
                        e.currentTarget.select();
                      }}
                      onChange={(e) => {
                        const next = e.target.value;
                        if (!/^\d*\.?\d*$/.test(next)) return;
                        setFovDraft(next);
                        if (next !== '' && !next.endsWith('.')) {
                          const v = Number(next);
                          if (Number.isFinite(v) && v >= 80 && v <= 135) {
                            setHipFovH16x9(Number(v.toFixed(1)));
                          }
                        }
                      }}
                      onBlur={() => {
                        setFovFocused(false);
                        commitFovDraft(fovDraft);
                      }}
                      onKeyDown={(e) => {
                        e.stopPropagation();
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          commitFovDraft(fovDraft);
                          e.currentTarget.blur();
                        }
                      }}
                    />
                  </div>
                </div>

                <div className="perf-row">
                  <span className="perf-row-label">灵敏度刻度预设（支持三角洲 / CS2 / 瓦罗兰特）</span>
                  <div className="perf-pill-row" role="group" aria-label="选择灵敏度预设">
                    {AIM_PRESET_LIST.map((p) => {
                      const active = p.id === preset;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          className={`perf-pill ${active ? 'is-selected' : ''}`}
                          aria-pressed={active}
                          onClick={() => handleSelectPreset(p.id)}
                        >
                          {p.shortLabel}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="sens-row is-full bl-tabular">
                  <span>基础鼠标灵敏度</span>
                  <input
                    type="range"
                    aria-label="向导基础灵敏度滑条"
                    min={presetMeta.minSens}
                    max={presetMeta.maxSens}
                    step={presetMeta.step}
                    value={sensitivity}
                    onChange={(e) => setSensitivity(Number(e.target.value))}
                  />
                  <input
                    type="text"
                    inputMode="decimal"
                    autoComplete="off"
                    spellCheck={false}
                    className="aim-num-input"
                    aria-label="向导基础灵敏度数值"
                    value={sensFocused ? sensDraft : formatNum(sensitivity, sensDecimals)}
                    onFocus={(e) => {
                      setSensFocused(true);
                      setSensDraft(formatNum(sensitivity, sensDecimals));
                      e.currentTarget.select();
                    }}
                    onChange={(e) => {
                      const next = e.target.value;
                      if (!/^\d*\.?\d*$/.test(next)) return;
                      setSensDraft(next);
                      if (next !== '' && !next.endsWith('.')) {
                        const v = Number(next);
                        if (Number.isFinite(v) && v >= presetMeta.minSens && v <= presetMeta.maxSens) {
                          setSensitivity(v);
                        }
                      }
                    }}
                    onBlur={() => {
                      setSensFocused(false);
                      commitSensDraft(sensDraft);
                    }}
                    onKeyDown={(e) => {
                      e.stopPropagation();
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        commitSensDraft(sensDraft);
                        e.currentTarget.blur();
                      }
                    }}
                  />
                </div>

                <div className="aim-dpi-row bl-tabular">
                  <span className="perf-row-label">鼠标 DPI（仅换算 cm/360°） & MDV 系数</span>
                  <div className="aim-dpi-controls">
                    {[400, 800, 1600, 3200].map((dpi) => (
                      <button
                        key={dpi}
                        type="button"
                        className={`perf-pill aim-mini-pill ${mouseDpi === dpi ? 'is-selected' : ''}`}
                        aria-pressed={mouseDpi === dpi}
                        onClick={() => setMouseDpi(dpi)}
                      >
                        {dpi}
                      </button>
                    ))}
                    <input
                      type="text"
                      inputMode="numeric"
                      autoComplete="off"
                      spellCheck={false}
                      className="aim-num-input is-dpi"
                      aria-label="向导鼠标 DPI 数值"
                      value={dpiFocused ? dpiDraft : String(Math.round(mouseDpi))}
                      onFocus={(e) => {
                        setDpiFocused(true);
                        setDpiDraft(String(Math.round(mouseDpi)));
                        e.currentTarget.select();
                      }}
                      onChange={(e) => {
                        const next = e.target.value;
                        if (!/^\d*$/.test(next)) return;
                        setDpiDraft(next);
                        if (next !== '') {
                          const v = Number(next);
                          if (Number.isFinite(v) && v >= 100 && v <= 16000) {
                            setMouseDpi(Math.round(v));
                          }
                        }
                      }}
                      onBlur={() => {
                        setDpiFocused(false);
                        commitDpiDraft(dpiDraft);
                      }}
                      onKeyDown={(e) => {
                        e.stopPropagation();
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          commitDpiDraft(dpiDraft);
                          e.currentTarget.blur();
                        }
                      }}
                    />
                    {[0, 1.33, 1.78].map((c) => (
                      <button
                        key={c}
                        type="button"
                        className={`perf-pill aim-mini-pill ${Math.abs(mdvCoeff - c) < 0.01 ? 'is-selected' : ''}`}
                        aria-pressed={Math.abs(mdvCoeff - c) < 0.01}
                        onClick={() => setMdvCoeff(c)}
                      >
                        MDV {c}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* STEP 3: Tactical Stance Mode */}
            {step === 3 && (
              <div className="jiahao-setup-body">
                <div className="jiahao-setup-question">
                  第三步：怎么使用【战术据枪】？（侧倾激光瞄准 · 全枪械通用）
                </div>
                <div className="jiahao-setup-note">
                  选好操作方式后，下一步将为你匹配专属按键（选择「切换倍率」时支持鼠标上下滚轮）。
                </div>

                <div className="jiahao-mode-cards" role="radiogroup" aria-label="选择战术据枪使用方式">
                  <button
                    type="button"
                    role="radio"
                    aria-checked={mode === 'dedicated'}
                    className={`jiahao-mode-card ${mode === 'dedicated' ? 'is-selected' : ''}`}
                    onClick={() => handleSelectMode('dedicated')}
                  >
                    <div className="jiahao-mode-card-head">
                      <span className="jiahao-mode-card-title">🎯 独立按键</span>
                      <span className="jiahao-mode-card-tag">独立直出</span>
                    </div>
                    <p className="jiahao-mode-card-desc">
                      右键保持正常高倍开镜；按下独立按键直接侧握据枪、聚焦翠绿镭射，松手或再按退出。
                    </p>
                  </button>

                  <button
                    type="button"
                    role="radio"
                    aria-checked={mode === 'scope-toggle'}
                    className={`jiahao-mode-card ${mode === 'scope-toggle' ? 'is-selected' : ''}`}
                    onClick={() => handleSelectMode('scope-toggle')}
                  >
                    <div className="jiahao-mode-card-head">
                      <span className="jiahao-mode-card-title">🔁 切换倍率</span>
                      <span className="jiahao-mode-card-tag">支持滚轮</span>
                    </div>
                    <p className="jiahao-mode-card-desc">
                      按住右键开镜后，用切换倍率键（支持鼠标上下滚轮 / 中键 / 侧键）在「高倍镜 ↔ 战术据枪」间瞬间切换。
                    </p>
                  </button>
                </div>
              </div>
            )}

            {/* STEP 4: Branching Key Selection for Tactical Stance / Scope Toggle */}
            {step === 4 && (
              <div className="jiahao-setup-body">
                <div className="jiahao-setup-question">
                  {mode === 'dedicated'
                    ? '第四步：为【战术据枪（独立按键）】选择哪个键？'
                    : '第四步：用哪个键【切换倍率（高倍镜 ↔ 战术据枪）】？'}
                </div>

                {mode === 'dedicated' ? (
                  <div className="jiahao-sub-toggle-row">
                    <span className="jiahao-sub-label">独立按键触发方式：</span>
                    <div className="jiahao-sub-pills">
                      <button
                        type="button"
                        className={`jiahao-preset-btn ${tacToggle ? 'is-selected' : ''}`}
                        aria-pressed={tacToggle}
                        onClick={() => setTacToggle(true)}
                      >
                        点按切换（推荐）
                      </button>
                      <button
                        type="button"
                        className={`jiahao-preset-btn ${!tacToggle ? 'is-selected' : ''}`}
                        aria-pressed={!tacToggle}
                        onClick={() => setTacToggle(false)}
                      >
                        长按据枪
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="jiahao-setup-note">
                    已支持鼠标<strong>滚轮上 / 滚轮下 / 滚轮双向</strong>：开镜时滚动即切换「高倍镜 ↔ 战术据枪」，腰射时滚轮仍正常切枪；AWM 3x/7x 可用 Shift 切换。
                  </div>
                )}

                <div className="jiahao-key-picker">
                  <div className="jiahao-key-picker-head">
                    <span className="jiahao-sub-label">
                      {mode === 'dedicated'
                        ? '选择独立据枪按键（键盘 / 鼠标侧键）：'
                        : '选择切换倍率按键（支持鼠标上下滚轮）：'}
                    </span>
                    <span className="jiahao-key-current bl-tabular">
                      当前：[{formatKeyCode(tacKey)}]
                    </span>
                  </div>
                  <div className="jiahao-preset-grid">
                    {activeTacPresets.map((p) => {
                      const active = tacKey === p.code;
                      return (
                        <button
                          key={p.code}
                          type="button"
                          className={`jiahao-preset-btn is-key ${active ? 'is-selected' : ''}`}
                          aria-pressed={active}
                          onClick={() => {
                            setTacKey(p.code);
                            setTacKeyCustomTouched(true);
                            setListening(null);
                            setNotice(null);
                          }}
                        >
                          <span className="jiahao-preset-cap bl-tabular">{p.label}</span>
                          <span className="jiahao-preset-hint">{p.hint}</span>
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      className={`jiahao-preset-btn is-capture ${listening === 'tac' ? 'is-listening' : ''}`}
                      onClick={() => {
                        setNotice(null);
                        setListening(listening === 'tac' ? null : 'tac');
                      }}
                    >
                      <span className="jiahao-preset-cap">
                        {listening === 'tac'
                          ? mode === 'scope-toggle'
                            ? '请按键或滚轮…'
                            : '请按键…'
                          : '自定义按键'}
                      </span>
                      <span className="jiahao-preset-hint">
                        {mode === 'scope-toggle'
                          ? '支持键盘 / 侧键 / 上下滚轮'
                          : '支持键盘 / 鼠标中键与侧键'}
                      </span>
                    </button>
                  </div>
                </div>

                {notice && <div className="jiahao-setup-warn">⚠ {notice}</div>}
              </div>
            )}

            {/* STEP 5: Jet Key & Summary */}
            {step === 5 && (
              <div className="jiahao-setup-body">
                <div className="jiahao-setup-question">
                  第五步：嘉豪的【动力喷气】放在哪个键？（击杀立刻刷新推进冷却）
                </div>
                <div className="jiahao-setup-note">
                  该键位仅对嘉豪生效，不会改乱其他三位猎人的 V 飞索、E 互动或 Q 大招键位。
                </div>

                <div className="jiahao-key-picker">
                  <div className="jiahao-key-picker-head">
                    <span className="jiahao-sub-label">选择喷气按键（支持键盘与鼠标侧键）：</span>
                    <span className="jiahao-key-current bl-tabular">
                      当前：[{formatKeyCode(jetKey)}]
                    </span>
                  </div>
                  <div className="jiahao-preset-grid">
                    {JET_KEY_PRESETS.map((p) => {
                      const active = jetKey === p.code;
                      return (
                        <button
                          key={p.code}
                          type="button"
                          className={`jiahao-preset-btn is-key ${active ? 'is-selected' : ''}`}
                          aria-pressed={active}
                          onClick={() => {
                            setJetKey(p.code);
                            setListening(null);
                            setNotice(null);
                          }}
                        >
                          <span className="jiahao-preset-cap bl-tabular">{p.label}</span>
                          <span className="jiahao-preset-hint">{p.hint}</span>
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      className={`jiahao-preset-btn is-capture ${listening === 'jet' ? 'is-listening' : ''}`}
                      onClick={() => {
                        setNotice(null);
                        setListening(listening === 'jet' ? null : 'jet');
                      }}
                    >
                      <span className="jiahao-preset-cap">
                        {listening === 'jet' ? '请按键…' : '自定义按键'}
                      </span>
                      <span className="jiahao-preset-hint">
                        {listening === 'jet' ? '支持键盘/中键/侧键' : '键盘 / 鼠标中键与侧键'}
                      </span>
                    </button>
                  </div>
                </div>

                {sameKeyConflict && (
                  <div className="jiahao-setup-warn">
                    ⚠ 动力喷气键 [{formatKeyCode(jetKey)}] 与战术据枪键相同，请换一个不冲突的按键。
                  </div>
                )}
                {notice && <div className="jiahao-setup-warn">⚠ {notice}</div>}
              </div>
            )}

            {/* STEP 6: AWM Tactical Strobe Key & Summary */}
            {step === 6 && (
              <div className="jiahao-setup-body">
                <div className="jiahao-setup-question">
                  第六步：为嘉豪 AWM 的【枪挂战术爆闪】绑定哪个键？（CD 6 秒 · 击杀立刻重置）
                </div>
                <div className="jiahao-setup-note">
                  持枪触发 1.2s 高频频闪，致盲前方锥形敌人并附加 +20% 易伤（普通怪 2.2s / 精英与 BOSS 1.0s）；仅对嘉豪生效，不干扰其他猎人键位。
                </div>

                <div className="jiahao-key-picker">
                  <div className="jiahao-key-picker-head">
                    <span className="jiahao-sub-label">选择爆闪按键（支持键盘与鼠标中键/侧键）：</span>
                    <span className="jiahao-key-current bl-tabular">
                      当前：[{formatKeyCode(strobeKey)}]
                    </span>
                  </div>
                  <div className="jiahao-preset-grid">
                    {STROBE_KEY_PRESETS.map((p) => {
                      const active = strobeKey === p.code;
                      return (
                        <button
                          key={p.code}
                          type="button"
                          className={`jiahao-preset-btn is-key ${active ? 'is-selected' : ''}`}
                          aria-pressed={active}
                          onClick={() => {
                            setStrobeKey(p.code);
                            setListening(null);
                            setNotice(null);
                          }}
                        >
                          <span className="jiahao-preset-cap bl-tabular">{p.label}</span>
                          <span className="jiahao-preset-hint">{p.hint}</span>
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      className={`jiahao-preset-btn is-capture ${listening === 'strobe' ? 'is-listening' : ''}`}
                      onClick={() => {
                        setNotice(null);
                        setListening(listening === 'strobe' ? null : 'strobe');
                      }}
                    >
                      <span className="jiahao-preset-cap">
                        {listening === 'strobe' ? '请按键…' : '自定义按键'}
                      </span>
                      <span className="jiahao-preset-hint">
                        {listening === 'strobe' ? '支持键盘/中键/侧键' : '键盘 / 鼠标中键与侧键'}
                      </span>
                    </button>
                  </div>
                </div>

                {(strobeConflictJet || strobeConflictTac || sameKeyConflict) && (
                  <div className="jiahao-setup-warn">
                    ℹ{' '}
                    {strobeConflictJet
                      ? `共用提示：枪械爆闪与动力喷气共用 [${formatKeyCode(strobeKey)}]，按下时将同时触发。`
                      : strobeConflictTac
                        ? `共用提示：枪械爆闪与战术据枪共用 [${formatKeyCode(strobeKey)}]，按下时将同时触发。`
                        : `共用提示：动力喷气与战术据枪共用 [${formatKeyCode(jetKey)}]，按下时将同时触发。`}
                  </div>
                )}
                {notice && <div className="jiahao-setup-warn">⚠ {notice}</div>}

                <div className="jiahao-setup-summary bl-tabular">
                  <span>
                    画面比例：<strong>{activeAspectMeta.label}</strong>
                    {aspectMode === '4:3-stretched' && stretchHorizComp ? ' (0.75×补偿)' : ''} · 水平 FOV{' '}
                    <strong>{hipFovH16x9.toFixed(1)}°</strong>
                  </span>
                  <span>
                    灵敏度：<strong>{presetMeta.shortLabel} {formatNum(sensitivity, sensDecimals)}</strong> ·{' '}
                    {Math.round(mouseDpi)} DPI · <strong>{telemetry.hipCm360.toFixed(1)} cm/360°</strong> · MDV{' '}
                    {mdvCoeff.toFixed(2)}
                  </span>
                  <span>
                    战术据枪：
                    <strong>
                      {mode === 'dedicated'
                        ? `独立按键 (${tacToggle ? '点按' : '长按'})`
                        : '切换倍率 (开镜内切)'}
                    </strong>{' '}
                    [{formatKeyCode(tacKey)}] · 喷气：<strong>[{formatKeyCode(jetKey)}]</strong> · 爆闪：
                    <strong>[{formatKeyCode(strobeKey)}]</strong> · 手电/镭射 [{kLaser}]（长按单选）
                  </span>
                </div>
              </div>
            )}

            <footer className="jiahao-setup-footer">
              {step === 1 ? (
                <button type="button" className="bl-btn is-compact" onClick={onSkip}>
                  <span>暂用默认</span>
                </button>
              ) : (
                <button
                  type="button"
                  className="bl-btn is-compact"
                  onClick={() => goStep((step - 1) as WizardStep)}
                >
                  <span>← 上一步</span>
                </button>
              )}

              {step < 6 ? (
                <button
                  type="button"
                  className="bl-btn is-primary"
                  onClick={() => goStep((step + 1) as WizardStep)}
                >
                  <span>{nextLabel}</span>
                </button>
              ) : (
                <button
                  type="button"
                  className="bl-btn is-primary"
                  onClick={handleConfirm}
                >
                  <span>✓ 确认并进入嘉豪模式</span>
                </button>
              )}
            </footer>
          </div>
        </section>
      </div>
    </div>
  );
}
