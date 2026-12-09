import type { ControlPrefs, KeyAction, KeybindMap, TacticalStanceMode } from './types';

export const KEYBIND_STORAGE_KEY = 'kairos-fps-keybinds-v1';

export const DEFAULT_KEYBINDS: KeybindMap = {
  moveForward: 'KeyW',
  moveBack: 'KeyS',
  moveLeft: 'KeyA',
  moveRight: 'KeyD',
  jump: 'Space',
  sprint: 'ShiftLeft',
  crouch: 'ControlLeft',
  reload: 'KeyR',
  interact: 'KeyE',
  salvage: 'KeyX',
  nova: 'KeyQ',
  grenade: 'KeyG',
  grapple: 'KeyV',
  tossCoin: 'KeyT',
  kick: 'KeyK',
  inventory: 'Tab',
  inspect: 'KeyF',
  switchElement: 'KeyC',
  cycleKnife: 'KeyB',
  tacticalStance: 'CapsLock',
  toggleLaser: 'KeyL',
  slot1: 'Digit1',
  slot2: 'Digit2',
  slot3: 'Digit3',
  slot4: 'Digit4',
};

export const DEFAULT_CONTROL_PREFS: ControlPrefs = {
  keybinds: { ...DEFAULT_KEYBINDS },
  sprintToggle: false,
  crouchToggle: false,
  tacticalStanceMode: 'dedicated',
  tacticalStanceToggle: true,
  laserDefaultOn: true,
  jiahaoJetKey: 'KeyV',
  jiahaoSetupCompleted: false,
};

export interface KeybindMetaItem {
  action: KeyAction;
  label: string;
  group: 'movement' | 'combat';
}

export const KEYBIND_META: readonly KeybindMetaItem[] = [
  { action: 'moveForward', label: '前进', group: 'movement' },
  { action: 'moveBack', label: '后退', group: 'movement' },
  { action: 'moveLeft', label: '向左移动', group: 'movement' },
  { action: 'moveRight', label: '向右移动', group: 'movement' },
  { action: 'sprint', label: '疾跑（+蹲触发滑铲）', group: 'movement' },
  { action: 'crouch', label: '蹲伏 / 滑铲', group: 'movement' },
  { action: 'jump', label: '跳跃（空中二段跳 / 滑铲跳）', group: 'movement' },
  { action: 'grapple', label: 'BL4 高空飞索抓钩', group: 'movement' },
  { action: 'inventory', label: '打开 / 关闭独立背包界面', group: 'combat' },
  { action: 'reload', label: '换弹 / TED抛枪', group: 'combat' },
  { action: 'interact', label: '互动 / 换光柱枪 / 终端', group: 'combat' },
  { action: 'salvage', label: '就地拆解光柱枪（回盾+碎片）', group: 'combat' },
  { action: 'nova', label: '猎人专属主动大招', group: 'combat' },
  { action: 'grenade', label: '战术手雷（奇点/弹跳/电弧）', group: 'combat' },
  { action: 'tossCoin', label: '抛秘藏金币（打中锁头折射）', group: 'combat' },
  { action: 'kick', label: '秘藏飞踢（踹飞/踢弹反，中键未绑亦可用）', group: 'combat' },
  { action: 'inspect', label: '枪械 / 刀皮检视', group: 'combat' },
  { action: 'tacticalStance', label: '战术据枪 / 切换倍率', group: 'combat' },
  { action: 'toggleLaser', label: '战术镭射激光开关', group: 'combat' },
  { action: 'switchElement', label: 'MAL 双元素切换', group: 'combat' },
  { action: 'cycleKnife', label: '快捷轮换刀皮', group: 'combat' },
  { action: 'slot1', label: '主武器 1', group: 'combat' },
  { action: 'slot2', label: '主武器 2', group: 'combat' },
  { action: 'slot3', label: '近战刀 3', group: 'combat' },
  { action: 'slot4', label: '副武器 4', group: 'combat' },
];

const ALL_ACTIONS = Object.keys(DEFAULT_KEYBINDS) as KeyAction[];

export const FORBIDDEN_REBIND_CODES = new Set<string>([
  'Escape',
  'F5',
  'F11',
  'F12',
  'MetaLeft',
  'MetaRight',
  'ContextMenu',
]);

export function cloneControlPrefs(prefs: ControlPrefs): ControlPrefs {
  return {
    keybinds: { ...prefs.keybinds },
    sprintToggle: prefs.sprintToggle,
    crouchToggle: prefs.crouchToggle,
    tacticalStanceMode: prefs.tacticalStanceMode,
    tacticalStanceToggle: prefs.tacticalStanceToggle,
    laserDefaultOn: prefs.laserDefaultOn,
    jiahaoJetKey: prefs.jiahaoJetKey,
    jiahaoSetupCompleted: prefs.jiahaoSetupCompleted,
  };
}

export function mouseButtonToCode(button: number): string | null {
  if (button === 1) return 'MouseMiddle';
  if (button === 3) return 'MouseBack';
  if (button === 4) return 'MouseForward';
  return null;
}

export function isMouseBindCode(code: string): boolean {
  return code === 'MouseMiddle' || code === 'MouseBack' || code === 'MouseForward';
}

export function loadControlPrefs(): ControlPrefs {
  const base = cloneControlPrefs(DEFAULT_CONTROL_PREFS);
  if (typeof window === 'undefined') return base;
  try {
    const raw = window.localStorage.getItem(KEYBIND_STORAGE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as (Partial<ControlPrefs> & { jiahaoJetDefaultV2?: boolean }) | null;
    if (!parsed || typeof parsed !== 'object') return base;
    if (typeof parsed.sprintToggle === 'boolean') base.sprintToggle = parsed.sprintToggle;
    if (typeof parsed.crouchToggle === 'boolean') base.crouchToggle = parsed.crouchToggle;
    if (parsed.tacticalStanceMode === 'dedicated' || parsed.tacticalStanceMode === 'scope-toggle') {
      base.tacticalStanceMode = parsed.tacticalStanceMode as TacticalStanceMode;
    }
    if (typeof parsed.tacticalStanceToggle === 'boolean') {
      base.tacticalStanceToggle = parsed.tacticalStanceToggle;
    }
    if (typeof parsed.laserDefaultOn === 'boolean') {
      base.laserDefaultOn = parsed.laserDefaultOn;
    }
    if (
      typeof parsed.jiahaoJetKey === 'string' &&
      parsed.jiahaoJetKey.length > 0 &&
      !FORBIDDEN_REBIND_CODES.has(parsed.jiahaoJetKey)
    ) {
      // One-time upgrade from legacy default KeyE -> KeyV while preserving user custom bindings
      if (parsed.jiahaoJetKey === 'KeyE' && parsed.jiahaoJetDefaultV2 !== true) {
        base.jiahaoJetKey = 'KeyV';
      } else {
        base.jiahaoJetKey = parsed.jiahaoJetKey;
      }
    }
    if (typeof parsed.jiahaoSetupCompleted === 'boolean') {
      base.jiahaoSetupCompleted = parsed.jiahaoSetupCompleted;
    }
    if (parsed.keybinds && typeof parsed.keybinds === 'object') {
      const kb = parsed.keybinds as Record<string, unknown>;
      for (const act of ALL_ACTIONS) {
        const val = kb[act];
        if (typeof val === 'string' && val.length > 0 && !FORBIDDEN_REBIND_CODES.has(val)) {
          base.keybinds[act] = val;
        }
      }
      // Guard legacy saves so newly introduced actions never collide with user bindings
      const newlyAdded: KeyAction[] = [
        'salvage',
        'grenade',
        'grapple',
        'tossCoin',
        'kick',
        'inventory',
        'tacticalStance',
        'toggleLaser',
      ];
      const fallbackPool = [
        'KeyX',
        'KeyG',
        'KeyV',
        'KeyT',
        'KeyK',
        'Tab',
        'CapsLock',
        'KeyL',
        'MouseMiddle',
        'MouseBack',
        'MouseForward',
        'KeyI',
        'KeyZ',
        'KeyH',
        'KeyY',
        'KeyN',
        'KeyU',
      ];
      for (const newAct of newlyAdded) {
        if (kb[newAct] === undefined) {
          const collision = ALL_ACTIONS.find((a) => a !== newAct && base.keybinds[a] === base.keybinds[newAct]);
          if (collision) {
            const unused = fallbackPool.find(
              (c) => !ALL_ACTIONS.some((a) => a !== newAct && base.keybinds[a] === c)
            );
            if (unused) base.keybinds[newAct] = unused;
          }
        }
      }
    }
  } catch {
    // Ignore storage errors
  }
  return base;
}

export function saveControlPrefs(prefs: ControlPrefs): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      KEYBIND_STORAGE_KEY,
      JSON.stringify({ ...prefs, jiahaoJetDefaultV2: true })
    );
  } catch {
    // Ignore storage errors
  }
}

/**
 * Rebinds an action cleanly; if newCode is already bound to another action, swaps the two
 * bindings automatically so no action is ever orphaned or conflicted.
 */
export function rebindAction(
  prefs: ControlPrefs,
  action: KeyAction,
  newCode: string
): ControlPrefs {
  if (!newCode || FORBIDDEN_REBIND_CODES.has(newCode)) {
    return prefs;
  }
  const next = cloneControlPrefs(prefs);
  const prevCode = next.keybinds[action];
  if (prevCode === newCode) return next;

  for (const other of ALL_ACTIONS) {
    if (other !== action && next.keybinds[other] === newCode) {
      next.keybinds[other] = prevCode;
      break;
    }
  }
  next.keybinds[action] = newCode;
  return next;
}

/**
 * Rebinds Hunter Jiahao's dedicated Jet Thruster key without disturbing other hunters'
 * grapple (V), interact (E) or action skill (Q) bindings.
 */
export function rebindJiahaoJetKey(prefs: ControlPrefs, newCode: string): ControlPrefs {
  if (!newCode || FORBIDDEN_REBIND_CODES.has(newCode)) {
    return prefs;
  }
  const next = cloneControlPrefs(prefs);
  next.jiahaoJetKey = newCode;
  return next;
}

export function matchesCustomBindCode(code: string, bound: string, keybinds: KeybindMap): boolean {
  if (!bound) return false;
  if (code === bound) return true;
  if (
    bound === 'ShiftLeft' &&
    code === 'ShiftRight' &&
    !isExplicitlyBoundElsewhere('ShiftRight', 'sprint', keybinds)
  ) {
    return true;
  }
  if (
    bound === 'ControlLeft' &&
    code === 'ControlRight' &&
    !isExplicitlyBoundElsewhere('ControlRight', 'crouch', keybinds)
  ) {
    return true;
  }
  return false;
}

function isExplicitlyBoundElsewhere(
  code: string,
  selfAction: KeyAction,
  keybinds: KeybindMap
): boolean {
  for (const act of ALL_ACTIONS) {
    if (act !== selfAction && keybinds[act] === code) return true;
  }
  return false;
}

export function matchesAction(code: string, action: KeyAction, keybinds: KeybindMap): boolean {
  const bound = keybinds[action];
  if (code === bound) return true;
  if (
    bound === 'ShiftLeft' &&
    code === 'ShiftRight' &&
    !isExplicitlyBoundElsewhere('ShiftRight', action, keybinds)
  ) {
    return true;
  }
  if (
    bound === 'ControlLeft' &&
    code === 'ControlRight' &&
    !isExplicitlyBoundElsewhere('ControlRight', action, keybinds)
  ) {
    return true;
  }
  return false;
}

export function isActionHeld(
  keys: ReadonlySet<string>,
  action: KeyAction,
  keybinds: KeybindMap
): boolean {
  const bound = keybinds[action];
  if (keys.has(bound)) return true;
  if (
    bound === 'ShiftLeft' &&
    keys.has('ShiftRight') &&
    !isExplicitlyBoundElsewhere('ShiftRight', action, keybinds)
  ) {
    return true;
  }
  if (
    bound === 'ControlLeft' &&
    keys.has('ControlRight') &&
    !isExplicitlyBoundElsewhere('ControlRight', action, keybinds)
  ) {
    return true;
  }
  return false;
}

export function isAnyBoundCode(code: string, keybinds: KeybindMap): boolean {
  for (const act of ALL_ACTIONS) {
    if (matchesAction(code, act, keybinds)) return true;
  }
  return false;
}

export function isArrowFallbackHeld(
  keys: ReadonlySet<string>,
  arrowCode: 'ArrowUp' | 'ArrowDown' | 'ArrowLeft' | 'ArrowRight',
  keybinds: KeybindMap
): boolean {
  return keys.has(arrowCode) && !isAnyBoundCode(arrowCode, keybinds);
}

export function formatKeyCode(code: string): string {
  if (!code) return '?';
  if (code.startsWith('Key') && code.length === 4) return code.slice(3);
  if (code.startsWith('Digit') && code.length === 6) return code.slice(5);
  if (code.startsWith('Numpad')) return `Num${code.slice(6)}`;
  switch (code) {
    case 'MouseMiddle':
      return '中键';
    case 'MouseBack':
      return '侧键4';
    case 'MouseForward':
      return '侧键5';
    case 'ShiftLeft':
      return 'Shift';
    case 'ShiftRight':
      return 'RShift';
    case 'ControlLeft':
      return 'Ctrl';
    case 'ControlRight':
      return 'RCtrl';
    case 'AltLeft':
      return 'Alt';
    case 'AltRight':
      return 'RAlt';
    case 'Space':
      return 'Space';
    case 'CapsLock':
      return 'Caps';
    case 'Tab':
      return 'Tab';
    case 'Backquote':
      return '`';
    case 'Minus':
      return '-';
    case 'Equal':
      return '=';
    case 'BracketLeft':
      return '[';
    case 'BracketRight':
      return ']';
    case 'Backslash':
      return '\\';
    case 'Semicolon':
      return ';';
    case 'Quote':
      return "'";
    case 'Comma':
      return ',';
    case 'Period':
      return '.';
    case 'Slash':
      return '/';
    case 'ArrowUp':
      return '↑';
    case 'ArrowDown':
      return '↓';
    case 'ArrowLeft':
      return '←';
    case 'ArrowRight':
      return '→';
    default:
      return code;
  }
}
