import { useEffect, useState } from 'react';
import { FORBIDDEN_REBIND_CODES, formatKeyCode, KEYBIND_META } from '../game/keybinds';
import type { ControlPrefs, KeyAction } from '../game/types';

interface KeybindPanelProps {
  controlPrefs: ControlPrefs;
  onRebindKey: (action: KeyAction, code: string) => void;
  onToggleMode: (kind: 'sprint' | 'crouch', enabled: boolean) => void;
  onReset: () => void;
}

export function KeybindPanel({
  controlPrefs,
  onRebindKey,
  onToggleMode,
  onReset,
}: KeybindPanelProps) {
  const [listening, setListening] = useState<KeyAction | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!listening) return;

    const onCapture = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.code === 'Escape') {
        setListening(null);
        setNotice(null);
        return;
      }
      if (FORBIDDEN_REBIND_CODES.has(e.code)) {
        setNotice(`按键 ${formatKeyCode(e.code)} 为系统保留键，请换一个按键`);
        return;
      }
      onRebindKey(listening, e.code);
      setListening(null);
      setNotice(null);
    };

    window.addEventListener('keydown', onCapture, { capture: true });
    return () => {
      window.removeEventListener('keydown', onCapture, { capture: true });
    };
  }, [listening, onRebindKey]);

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
        {renderGroup('移动与身法（疾跑 + 蹲 = 滑铲，滑铲 + 跳 = 滑铲跳）', movementItems)}
        {renderGroup('战斗与槽位', combatItems)}
      </div>

      <div className="keybind-tip">
        提示：点击任意按键即可重绑，冲突键位将自动互换并本地保存；若浏览器拦截 Ctrl+W 快捷键，建议将「蹲伏 / 滑铲」改绑为 C / Alt / V。
      </div>
    </div>
  );
}
