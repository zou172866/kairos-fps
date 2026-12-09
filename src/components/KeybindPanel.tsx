import { useEffect, useState } from 'react';
import {
  FORBIDDEN_REBIND_CODES,
  formatKeyCode,
  KEYBIND_META,
  mouseButtonToCode,
} from '../game/keybinds';
import type { ControlPrefs, KeyAction, TacticalStanceMode } from '../game/types';

interface KeybindPanelProps {
  controlPrefs: ControlPrefs;
  onRebindKey: (action: KeyAction, code: string) => void;
  onRebindJiahaoJetKey: (code: string) => void;
  onToggleMode: (kind: 'sprint' | 'crouch', enabled: boolean) => void;
  onChangeTacticalStanceMode: (mode: TacticalStanceMode) => void;
  onToggleTacticalStanceTrigger: (toggle: boolean) => void;
  onToggleLaserDefault: (enabled: boolean) => void;
  onReset: () => void;
}

export function KeybindPanel({
  controlPrefs,
  onRebindKey,
  onRebindJiahaoJetKey,
  onToggleMode,
  onChangeTacticalStanceMode,
  onToggleTacticalStanceTrigger,
  onToggleLaserDefault,
  onReset,
}: KeybindPanelProps) {
  const [listening, setListening] = useState<KeyAction | 'jiahaoJet' | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!listening) return;

    const commitCode = (code: string) => {
      if (FORBIDDEN_REBIND_CODES.has(code)) {
        setNotice(`按键 ${formatKeyCode(code)} 为系统保留键，请换一个按键`);
        return;
      }
      if (listening === 'jiahaoJet') {
        onRebindJiahaoJetKey(code);
      } else {
        onRebindKey(listening, code);
      }
      setListening(null);
      setNotice(null);
    };

    const onCaptureKey = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.code === 'Escape') {
        setListening(null);
        setNotice(null);
        return;
      }
      commitCode(e.code);
    };

    const onCaptureMouse = (e: MouseEvent) => {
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

    window.addEventListener('keydown', onCaptureKey, { capture: true });
    window.addEventListener('mousedown', onCaptureMouse, { capture: true });
    window.addEventListener('auxclick', onAuxClick, { capture: true });
    return () => {
      window.removeEventListener('keydown', onCaptureKey, { capture: true });
      window.removeEventListener('mousedown', onCaptureMouse, { capture: true });
      window.removeEventListener('auxclick', onAuxClick, { capture: true });
    };
  }, [listening, onRebindKey, onRebindJiahaoJetKey]);

  const movementItems = KEYBIND_META.filter((m) => m.group === 'movement');
  const combatItems = KEYBIND_META.filter((m) => m.group === 'combat');

  const renderGroup = (title: string, items: typeof KEYBIND_META) => (
    <div className="keybind-col">
      <div className="keybind-group-title">{title}</div>
      {items.map((item) => {
        const isCap = listening === item.action;
        const code = controlPrefs.keybinds[item.action];
        return (
          <div key={item.action} className="keybind-row">
            <span className="keybind-label">{item.label}</span>
            <button
              type="button"
              className={`keybind-cap bl-tabular ${isCap ? 'is-listening' : ''}`}
              onClick={() => {
                setNotice(null);
                setListening(isCap ? null : item.action);
              }}
            >
              {isCap ? '请按键…(Esc取消)' : formatKeyCode(code)}
            </button>
          </div>
        );
      })}
    </div>
  );

  return (
    <div className="keybind-panel" role="region" aria-label="自定义键位设置">
      <div className="keybind-modes">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
          <button
            type="button"
            className={`bl-btn is-compact ${controlPrefs.sprintToggle ? 'is-shield' : ''}`}
            onClick={() => onToggleMode('sprint', !controlPrefs.sprintToggle)}
          >
            <span>疾跑：{controlPrefs.sprintToggle ? '点按切换' : '长按'}</span>
          </button>
          <button
            type="button"
            className={`bl-btn is-compact ${controlPrefs.crouchToggle ? 'is-shield' : ''}`}
            onClick={() => onToggleMode('crouch', !controlPrefs.crouchToggle)}
          >
            <span>蹲伏：{controlPrefs.crouchToggle ? '点按切换' : '长按'}</span>
          </button>
          <button
            type="button"
            className={`bl-btn is-compact ${controlPrefs.tacticalStanceMode === 'scope-toggle' ? 'is-shield' : ''}`}
            onClick={() =>
              onChangeTacticalStanceMode(
                controlPrefs.tacticalStanceMode === 'dedicated' ? 'scope-toggle' : 'dedicated'
              )
            }
          >
            <span>
              战术据枪：{controlPrefs.tacticalStanceMode === 'dedicated' ? '单独按键' : '切换倍率'}
            </span>
          </button>
          {controlPrefs.tacticalStanceMode === 'dedicated' && (
            <button
              type="button"
              className={`bl-btn is-compact ${controlPrefs.tacticalStanceToggle ? 'is-shield' : ''}`}
              onClick={() => onToggleTacticalStanceTrigger(!controlPrefs.tacticalStanceToggle)}
            >
              <span>据枪触发：{controlPrefs.tacticalStanceToggle ? '点按切换' : '长按'}</span>
            </button>
          )}
          <button
            type="button"
            className={`bl-btn is-compact ${controlPrefs.laserDefaultOn ? 'is-shield' : ''}`}
            onClick={() => onToggleLaserDefault(!controlPrefs.laserDefaultOn)}
          >
            <span>默认镭射：{controlPrefs.laserDefaultOn ? '常亮' : '关闭'}</span>
          </button>
        </div>
        <button
          type="button"
          className="bl-btn is-compact"
          onClick={() => {
            setListening(null);
            setNotice(null);
            onReset();
          }}
        >
          <span>↺ 恢复默认键位</span>
        </button>
      </div>

      {notice && (
        <div style={{ fontSize: 11, fontWeight: 900, color: 'var(--bl-danger-text)' }}>
          ⚠ {notice}
        </div>
      )}

      <div className="keybind-grid">
        <div className="keybind-col">
          <div className="keybind-group-title">移动与身法（疾跑 + 蹲 = 滑铲，滑铲 + 跳 = 滑铲跳）</div>
          {movementItems.map((item) => {
            const isCap = listening === item.action;
            const code = controlPrefs.keybinds[item.action];
            return (
              <div key={item.action} className="keybind-row">
                <span className="keybind-label">{item.label}</span>
                <button
                  type="button"
                  className={`keybind-cap bl-tabular ${isCap ? 'is-listening' : ''}`}
                  onClick={() => {
                    setNotice(null);
                    setListening(isCap ? null : item.action);
                  }}
                >
                  {isCap ? '请按键…(Esc取消)' : formatKeyCode(code)}
                </button>
              </div>
            );
          })}
          <div className="keybind-row is-jiahao-special">
            <span className="keybind-label">嘉豪专属：动力喷气（不干扰其他猎人）</span>
            <button
              type="button"
              className={`keybind-cap bl-tabular ${listening === 'jiahaoJet' ? 'is-listening' : ''}`}
              onClick={() => {
                setNotice(null);
                setListening(listening === 'jiahaoJet' ? null : 'jiahaoJet');
              }}
            >
              {listening === 'jiahaoJet'
                ? '请按键…(Esc取消)'
                : formatKeyCode(controlPrefs.jiahaoJetKey)}
            </button>
          </div>
        </div>
        {renderGroup('战斗与槽位', combatItems)}
      </div>

      <div className="keybind-tip">
        提示：点击任意按键即可重绑，支持键盘及鼠标中键/侧键 4/侧键 5；冲突键位将自动互换并本地保存。嘉豪专属「动力喷气」键（默认 V）独立生效，不会改变其他猎人的 V 飞索、E 互动或 Q 大招。
      </div>
    </div>
  );
}
