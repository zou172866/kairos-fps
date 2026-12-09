import { useEffect, useState } from 'react';
import {
  FORBIDDEN_REBIND_CODES,
  formatKeyCode,
  getSharedBindLabels,
  KEYBIND_META,
  mouseButtonToCode,
} from '../game/keybinds';
import type { ControlPrefs, KeyAction, KeybindSlot, TacticalStanceMode } from '../game/types';

type ListeningTarget = {
  target: KeyAction | 'jiahaoJet' | 'jiahaoStrobe';
  slot: KeybindSlot;
  label: string;
};

interface KeybindPanelProps {
  controlPrefs: ControlPrefs;
  onRebindKey: (action: KeyAction, code: string, slot?: KeybindSlot) => void;
  onRebindJiahaoJetKey: (code: string, slot?: KeybindSlot) => void;
  onRebindJiahaoStrobeKey: (code: string, slot?: KeybindSlot) => void;
  onToggleMode: (kind: 'sprint' | 'crouch', enabled: boolean) => void;
  onChangeTacticalStanceMode: (mode: TacticalStanceMode) => void;
  onToggleTacticalStanceTrigger: (toggle: boolean) => void;
  onToggleLaserDefault: (enabled: boolean) => void;
  onToggleFlashlightDefault?: (enabled: boolean) => void;
  onReset: () => void;
}

export function KeybindPanel({
  controlPrefs,
  onRebindKey,
  onRebindJiahaoJetKey,
  onRebindJiahaoStrobeKey,
  onToggleMode,
  onChangeTacticalStanceMode,
  onToggleTacticalStanceTrigger,
  onToggleLaserDefault,
  onToggleFlashlightDefault,
  onReset,
}: KeybindPanelProps) {
  const [listening, setListening] = useState<ListeningTarget | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const isListeningFor = (
    target: ListeningTarget['target'],
    slot: KeybindSlot
  ): boolean => listening?.target === target && listening.slot === slot;

  const commitFor = (target: ListeningTarget['target'], slot: KeybindSlot, code: string) => {
    if (code && FORBIDDEN_REBIND_CODES.has(code)) {
      setNotice(`按键 ${formatKeyCode(code)} 为系统保留键，请换一个按键`);
      return;
    }
    if (target === 'jiahaoJet') {
      onRebindJiahaoJetKey(code, slot);
    } else if (target === 'jiahaoStrobe') {
      onRebindJiahaoStrobeKey(code, slot);
    } else {
      onRebindKey(target, code, slot);
    }
    setListening(null);
    setNotice(null);
  };

  const handleSlotClick = (
    target: ListeningTarget['target'],
    slot: KeybindSlot,
    label: string
  ) => {
    setNotice(null);
    // Clicking the already-listening yellow button again directly binds MouseLeft!
    if (listening?.target === target && listening.slot === slot) {
      commitFor(target, slot, 'MouseLeft');
      return;
    }
    setListening({ target, slot, label });
  };

  useEffect(() => {
    if (!listening) return;

    const commitCode = (code: string) => {
      commitFor(listening.target, listening.slot, code);
    };

    const onCaptureKey = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.code === 'Escape') {
        setListening(null);
        setNotice(null);
        return;
      }
      if (listening.slot === 'secondary' && (e.code === 'Backspace' || e.code === 'Delete')) {
        commitCode('');
        return;
      }
      commitCode(e.code);
    };

    const onCaptureMouse = (e: MouseEvent) => {
      // Allow binding MouseRight (2), MouseMiddle (1), MouseBack (3), MouseForward (4) immediately anywhere
      if (e.button === 0) return; // Left-click handled cleanly by clicking active slot or quick-bind pill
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

    const onCaptureWheel = (e: WheelEvent) => {
      if (listening.target !== 'tacticalStance' || controlPrefs.tacticalStanceMode !== 'scope-toggle') {
        return;
      }
      if (e.deltaY === 0) return;
      e.preventDefault();
      e.stopPropagation();
      commitCode(e.deltaY < 0 ? 'WheelUp' : 'WheelDown');
    };

    window.addEventListener('keydown', onCaptureKey, { capture: true });
    window.addEventListener('mousedown', onCaptureMouse, { capture: true });
    window.addEventListener('auxclick', onAuxClick, { capture: true });
    window.addEventListener('contextmenu', onContextMenu, { capture: true });
    if (listening.target === 'tacticalStance' && controlPrefs.tacticalStanceMode === 'scope-toggle') {
      window.addEventListener('wheel', onCaptureWheel, { capture: true, passive: false });
    }
    return () => {
      window.removeEventListener('keydown', onCaptureKey, { capture: true });
      window.removeEventListener('mousedown', onCaptureMouse, { capture: true });
      window.removeEventListener('auxclick', onAuxClick, { capture: true });
      window.removeEventListener('contextmenu', onContextMenu, { capture: true });
      window.removeEventListener('wheel', onCaptureWheel, { capture: true });
    };
  }, [listening, controlPrefs.tacticalStanceMode, onRebindKey, onRebindJiahaoJetKey, onRebindJiahaoStrobeKey]);

  const movementItems = KEYBIND_META.filter((m) => m.group === 'movement');
  const combatItems = KEYBIND_META.filter((m) => m.group === 'combat');

  const renderSlotPair = (
    target: ListeningTarget['target'],
    label: string,
    primaryCode: string,
    secondaryCode: string,
    onClearSecondary: () => void,
    supportsWheel = false
  ) => {
    const isPrimCap = isListeningFor(target, 'primary');
    const isSecCap = isListeningFor(target, 'secondary');
    const primShared = getSharedBindLabels(controlPrefs, primaryCode);
    const secShared = getSharedBindLabels(controlPrefs, secondaryCode);
    const primIsShared = primShared.length > 1;
    const secIsShared = secShared.length > 1;
    const shortLabel = label.split('（')[0];

    return (
      <div className="keybind-slots">
        <button
          type="button"
          className={`keybind-cap bl-tabular ${isPrimCap ? 'is-listening' : ''} ${primIsShared && !isPrimCap ? 'is-shared' : ''}`}
          title={
            isPrimCap
              ? '按键盘/右键/侧键绑定，或再次左键点击绑定鼠标左键（Esc取消）'
              : primIsShared
                ? `主按键（共用触发：${primShared.join(' + ')}）· 点击重绑`
                : '主按键：点击重绑（支持与其他动作重复绑定）'
          }
          onClick={() => handleSlotClick(target, 'primary', shortLabel)}
        >
          {isPrimCap ? (supportsWheel ? '按键/点我绑左键' : '按键/点我绑左键') : formatKeyCode(primaryCode)}
        </button>
        <div className="keybind-sec-wrap">
          <button
            type="button"
            className={`keybind-cap is-secondary bl-tabular ${!secondaryCode && !isSecCap ? 'is-empty' : ''} ${isSecCap ? 'is-listening' : ''} ${secIsShared && !isSecCap ? 'is-shared' : ''}`}
            title={
              isSecCap
                ? '按键盘/右键/侧键绑定，再点一下绑鼠标左键，Backspace/Delete清空'
                : secIsShared
                  ? `副按键（共用触发：${secShared.join(' + ')}）· 点击重绑`
                  : '副按键：点击添加第二按键（支持重复绑定与鼠标左/右键）'
            }
            onClick={() => handleSlotClick(target, 'secondary', shortLabel)}
          >
            {isSecCap
              ? '按键/点我绑左键'
              : secondaryCode
                ? formatKeyCode(secondaryCode)
                : '+ 副键'}
          </button>
          {secondaryCode && !isSecCap && (
            <button
              type="button"
              className="keybind-clear-btn"
              aria-label={`清空${shortLabel}副按键`}
              title="清空副按键"
              onClick={() => {
                setListening(null);
                setNotice(null);
                onClearSecondary();
              }}
            >
              ×
            </button>
          )}
        </div>
      </div>
    );
  };

  const renderColHead = () => (
    <div className="keybind-col-head">
      <span>操作</span>
      <span className="keybind-col-head-slots">
        <span>主按键</span>
        <span>副按键</span>
      </span>
    </div>
  );

  const renderGroup = (title: string, items: typeof KEYBIND_META) => (
    <div className="keybind-col">
      <div className="keybind-group-title">{title}</div>
      {renderColHead()}
      {items.map((item) => {
        const prim = controlPrefs.keybinds[item.action];
        const sec = controlPrefs.secondaryKeybinds?.[item.action] ?? '';
        const supportsWheel =
          item.action === 'tacticalStance' && controlPrefs.tacticalStanceMode === 'scope-toggle';
        return (
          <div key={item.action} className="keybind-row">
            <span className="keybind-label">{item.label}</span>
            {renderSlotPair(
              item.action,
              item.label,
              prim,
              sec,
              () => onRebindKey(item.action, '', 'secondary'),
              supportsWheel
            )}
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
          {controlPrefs.tacticalStanceMode === 'scope-toggle' && (
            <button
              type="button"
              className={`bl-btn is-compact ${controlPrefs.keybinds.tacticalStance === 'WheelAny' ? 'is-shield' : ''}`}
              onClick={() => onRebindKey('tacticalStance', 'WheelAny', 'primary')}
            >
              <span>倍率切键：滚轮上/下</span>
            </button>
          )}
          <button
            type="button"
            className={`bl-btn is-compact ${controlPrefs.laserDefaultOn ? 'is-shield' : ''}`}
            onClick={() => onToggleLaserDefault(!controlPrefs.laserDefaultOn)}
          >
            <span>默认镭射：{controlPrefs.laserDefaultOn ? '常亮' : '关闭'}</span>
          </button>
          {onToggleFlashlightDefault && (
            <button
              type="button"
              className={`bl-btn is-compact ${(controlPrefs.flashlightDefaultOn ?? true) ? 'is-shield' : ''}`}
              onClick={() => onToggleFlashlightDefault(!(controlPrefs.flashlightDefaultOn ?? true))}
            >
              <span>默认手电：{(controlPrefs.flashlightDefaultOn ?? true) ? '常亮' : '关闭'}</span>
            </button>
          )}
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

      {listening && (
        <div className="keybind-listen-bar bl-tabular" role="status">
          <span>
            正在绑定「{listening.label} · {listening.slot === 'primary' ? '主按键' : '副按键'}」：直接按任意键 / 右键 / 侧键，或：
          </span>
          <div className="keybind-listen-actions">
            <button
              type="button"
              className="bl-btn is-compact is-primary"
              onClick={() => commitFor(listening.target, listening.slot, 'MouseLeft')}
            >
              <span>🖱 绑鼠标左键</span>
            </button>
            <button
              type="button"
              className="bl-btn is-compact is-shield"
              onClick={() => commitFor(listening.target, listening.slot, 'MouseRight')}
            >
              <span>🖱 绑鼠标右键</span>
            </button>
            {listening.slot === 'secondary' && (
              <button
                type="button"
                className="bl-btn is-compact"
                onClick={() => commitFor(listening.target, 'secondary', '')}
              >
                <span>清空副键</span>
              </button>
            )}
            <button
              type="button"
              className="bl-btn is-compact"
              onClick={() => {
                setListening(null);
                setNotice(null);
              }}
            >
              <span>取消</span>
            </button>
          </div>
        </div>
      )}

      {notice && (
        <div style={{ fontSize: 11, fontWeight: 900, color: 'var(--bl-danger-text)' }}>
          ⚠ {notice}
        </div>
      )}

      <div className="keybind-grid">
        <div className="keybind-col">
          <div className="keybind-group-title">移动与身法（疾跑 + 蹲 = 滑铲，滑铲 + 跳 = 滑铲跳）</div>
          {renderColHead()}
          {movementItems.map((item) => {
            const prim = controlPrefs.keybinds[item.action];
            const sec = controlPrefs.secondaryKeybinds?.[item.action] ?? '';
            return (
              <div key={item.action} className="keybind-row">
                <span className="keybind-label">{item.label}</span>
                {renderSlotPair(
                  item.action,
                  item.label,
                  prim,
                  sec,
                  () => onRebindKey(item.action, '', 'secondary')
                )}
              </div>
            );
          })}
          <div className="keybind-row is-jiahao-special">
            <span className="keybind-label">嘉豪专属：动力喷气（不干扰其他猎人）</span>
            {renderSlotPair(
              'jiahaoJet',
              '动力喷气',
              controlPrefs.jiahaoJetKey,
              controlPrefs.jiahaoJetKeyAlt ?? '',
              () => onRebindJiahaoJetKey('', 'secondary')
            )}
          </div>
          <div className="keybind-row is-jiahao-special">
            <span className="keybind-label">嘉豪专属：枪械爆闪（CD 6s · 击杀重置）</span>
            {renderSlotPair(
              'jiahaoStrobe',
              '枪械爆闪',
              controlPrefs.jiahaoStrobeKey,
              controlPrefs.jiahaoStrobeKeyAlt ?? '',
              () => onRebindJiahaoStrobeKey('', 'secondary')
            )}
          </div>
        </div>
        {renderGroup('战斗与槽位', combatItems)}
      </div>

      <div className="keybind-tip">
        提示：允许自由重复绑定（例如同时把 Space 绑给「跳跃 + 枪械爆闪」，或把「鼠标左键」绑给「战术据枪」与左键开火同步触发）；带青色边框的按键表示与其他动作共用。点「×」或监听副键时按 Backspace / Delete 可清空副键。
      </div>
    </div>
  );
}
