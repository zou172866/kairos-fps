import { useEffect, useState } from 'react';
import {
  FORBIDDEN_REBIND_CODES,
  formatKeyCode,
  mouseButtonToCode,
} from '../game/keybinds';
import type { ControlPrefs, TacticalStanceMode } from '../game/types';

export interface JiahaoQuickSetupResult {
  tacticalStanceMode: TacticalStanceMode;
  tacticalStanceToggle: boolean;
  tacticalStanceKey: string;
  jiahaoJetKey: string;
}

interface JiahaoSetupModalProps {
  controlPrefs: ControlPrefs;
  onApply: (result: JiahaoQuickSetupResult) => void;
  onSkip: () => void;
}

const DEDICATED_KEY_PRESETS: readonly { code: string; label: string; hint: string }[] = [
  { code: 'CapsLock', label: 'Caps', hint: '左小指顺手' },
  { code: 'MouseBack', label: '侧键4', hint: '鼠标拇指后键' },
  { code: 'MouseForward', label: '侧键5', hint: '鼠标拇指前键' },
  { code: 'KeyV', label: 'V', hint: '左手大拇指' },
  { code: 'KeyC', label: 'C', hint: '左手大拇指' },
];

const SCOPE_TOGGLE_KEY_PRESETS: readonly { code: string; label: string; hint: string }[] = [
  { code: 'MouseMiddle', label: '中键', hint: '滚轮按下切换' },
  { code: 'CapsLock', label: 'Caps', hint: '侧倾经典键位' },
  { code: 'MouseBack', label: '侧键4', hint: '鼠标拇指后键' },
  { code: 'MouseForward', label: '侧键5', hint: '鼠标拇指前键' },
  { code: 'KeyV', label: 'V', hint: '左手大拇指' },
];

const JET_KEY_PRESETS: readonly { code: string; label: string; hint: string }[] = [
  { code: 'KeyV', label: 'V', hint: '默认推荐 · 释放 E 互动' },
  { code: 'KeyE', label: 'E', hint: '经典互动位' },
  { code: 'KeyQ', label: 'Q', hint: '大招位 · 左手食指顺手' },
  { code: 'MouseBack', label: '侧键4', hint: '右手拇指瞬喷' },
  { code: 'MouseForward', label: '侧键5', hint: '右手拇指瞬喷' },
];

export function JiahaoSetupModal({ controlPrefs, onApply, onSkip }: JiahaoSetupModalProps) {
  const [step, setStep] = useState<1 | 2>(1);
  const [mode, setMode] = useState<TacticalStanceMode>(controlPrefs.tacticalStanceMode);
  const [tacToggle, setTacToggle] = useState<boolean>(controlPrefs.tacticalStanceToggle);
  const [tacKey, setTacKey] = useState<string>(controlPrefs.keybinds.tacticalStance || 'CapsLock');
  const [tacKeyCustomTouched, setTacKeyCustomTouched] = useState(false);
  const [jetKey, setJetKey] = useState<string>(controlPrefs.jiahaoJetKey || 'KeyV');
  const [listening, setListening] = useState<'tac' | 'jet' | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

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
      } else {
        setJetKey(code);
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
      const mCode = mouseButtonToCode(e.button);
      if (!mCode) return;
      e.preventDefault();
      e.stopPropagation();
      commitCode(mCode);
    };

    const onAuxClick = (e: MouseEvent) => {
      if (mouseButtonToCode(e.button)) {
        e.preventDefault();
        e.stopPropagation();
      }
    };

    window.addEventListener('keydown', onKeyDown, { capture: true });
    window.addEventListener('mousedown', onMouseDown, { capture: true });
    window.addEventListener('auxclick', onAuxClick, { capture: true });
    return () => {
      window.removeEventListener('keydown', onKeyDown, { capture: true });
      window.removeEventListener('mousedown', onMouseDown, { capture: true });
      window.removeEventListener('auxclick', onAuxClick, { capture: true });
    };
  }, [listening]);

  const handleSelectMode = (nextMode: TacticalStanceMode) => {
    setMode(nextMode);
    setListening(null);
    setNotice(null);
    // Auto-suggest an ergonomic default key when switching mode unless user manually bound one
    if (!tacKeyCustomTouched) {
      if (nextMode === 'scope-toggle' && tacKey === 'CapsLock') {
        setTacKey('MouseMiddle');
      } else if (nextMode === 'dedicated' && tacKey === 'MouseMiddle') {
        setTacKey('CapsLock');
      }
    }
  };

  const activeTacPresets = mode === 'dedicated' ? DEDICATED_KEY_PRESETS : SCOPE_TOGGLE_KEY_PRESETS;
  const sameKeyConflict = jetKey === tacKey;
  const kLaser = formatKeyCode(controlPrefs.keybinds.toggleLaser);

  const handleConfirm = () => {
    setListening(null);
    onApply({
      tacticalStanceMode: mode,
      tacticalStanceToggle: tacToggle,
      tacticalStanceKey: tacKey,
      jiahaoJetKey: jetKey,
    });
  };

  return (
    <div
      className="overlay-backdrop jiahao-setup-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="嘉豪操作习惯设置向导"
    >
      <div className="bl-card-wrap jiahao-setup-shell">
        <section className="bl-card">
          <div className="bl-card-inner jiahao-setup-inner">
            <header className="jiahao-setup-head">
              <div className="jiahao-setup-title-row">
                <span className="hunter-code-badge is-jiahao">VH-04 // 嘉豪</span>
                <h2 className="jiahao-setup-title">战术据枪与喷气键位向导</h2>
              </div>
              <div className="jiahao-setup-steps bl-tabular" aria-label="配置步骤">
                <span className={`jiahao-step-pill ${step === 1 ? 'is-current' : 'is-done'}`}>
                  1 战术据枪
                </span>
                <span className="jiahao-step-sep">→</span>
                <span className={`jiahao-step-pill ${step === 2 ? 'is-current' : ''}`}>
                  2 动力喷气
                </span>
              </div>
            </header>

            {step === 1 ? (
              <div className="jiahao-setup-body">
                <div className="jiahao-setup-question">
                  你会用什么方式使用【战术据枪】？（侧倾激光瞄准 · 全枪械通用）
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
                      <span className="jiahao-mode-card-title">🎯 单独按键</span>
                      <span className="jiahao-mode-card-tag">独立直出</span>
                    </div>
                    <p className="jiahao-mode-card-desc">
                      右键保持正常高倍开镜；按下单独按键直接侧握据枪、聚焦翠绿镭射，松手/再按退出。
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
                      <span className="jiahao-mode-card-tag">开镜内切</span>
                    </div>
                    <p className="jiahao-mode-card-desc">
                      按住右键开镜后，按切换键在「高倍镜 ↔ 战术据枪」之间瞬间切换，并记住上次瞄准姿态。
                    </p>
                  </button>
                </div>

                {mode === 'dedicated' && (
                  <div className="jiahao-sub-toggle-row">
                    <span className="jiahao-sub-label">单独按键触发方式：</span>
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
                )}

                <div className="jiahao-key-picker">
                  <div className="jiahao-key-picker-head">
                    <span className="jiahao-sub-label">
                      {mode === 'dedicated' ? '设置【战术据枪】独立按键：' : '设置【切换倍率 / 战术据枪】按键：'}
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
                        {listening === 'tac' ? '请按键…' : '自定义按键'}
                      </span>
                      <span className="jiahao-preset-hint">
                        {listening === 'tac' ? '支持键盘/中键/侧键' : '键盘 / 鼠标中键与侧键'}
                      </span>
                    </button>
                  </div>
                </div>

                {notice && <div className="jiahao-setup-warn">⚠ {notice}</div>}
              </div>
            ) : (
              <div className="jiahao-setup-body">
                <div className="jiahao-setup-question">
                  嘉豪的【动力喷气】放在哪个键？（击杀立刻刷新推进冷却）
                </div>
                <div className="jiahao-setup-note">
                  默认键位为 [V]，该键位仅对嘉豪生效，不会改乱其他三位猎人的 V 飞索、E 互动或 Q 大招键位。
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

                <div className="jiahao-setup-summary bl-tabular">
                  <span>
                    战术据枪：<strong>{mode === 'dedicated' ? `单独按键 (${tacToggle ? '点按' : '长按'})` : '切换倍率 (开镜内切)'}</strong> [{formatKeyCode(tacKey)}]
                  </span>
                  <span>
                    动力喷气：<strong>[{formatKeyCode(jetKey)}]</strong>
                  </span>
                  <span>
                    战术镭射：默认常亮（[{kLaser}] 开关）
                  </span>
                </div>
              </div>
            )}

            <footer className="jiahao-setup-footer">
              {step === 1 ? (
                <>
                  <button type="button" className="bl-btn is-compact" onClick={onSkip}>
                    <span>暂用默认</span>
                  </button>
                  <button
                    type="button"
                    className="bl-btn is-primary"
                    onClick={() => {
                      setListening(null);
                      setNotice(null);
                      setStep(2);
                    }}
                  >
                    <span>下一步：设置喷气按键 →</span>
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    className="bl-btn is-compact"
                    onClick={() => {
                      setListening(null);
                      setNotice(null);
                      setStep(1);
                    }}
                  >
                    <span>← 上一步</span>
                  </button>
                  <button
                    type="button"
                    className="bl-btn is-primary"
                    disabled={sameKeyConflict}
                    onClick={handleConfirm}
                  >
                    <span>✓ 确认并应用设置</span>
                  </button>
                </>
              )}
            </footer>
          </div>
        </section>
      </div>
    </div>
  );
}
