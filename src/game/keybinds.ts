import type {
  ControlPrefs,
  KeyAction,
  KeybindMap,
  KeybindSlot,
  SecondaryKeybindMap,
  TacticalStanceMode,
} from './types';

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
  toggleLaser: 'KeyY',
  slot1: 'Digit1',
  slot2: 'Digit2',
  slot3: 'Digit3',
  slot4: 'Digit4',
};

export const DEFAULT_SECONDARY_KEYBINDS: SecondaryKeybindMap = {
  moveForward: 'ArrowUp',
  moveBack: 'ArrowDown',
  moveLeft: 'ArrowLeft',
  moveRight: 'ArrowRight',
};

export const DEFAULT_CONTROL_PREFS: ControlPrefs = {
  keybinds: { ...DEFAULT_KEYBINDS },
  secondaryKeybinds: { ...DEFAULT_SECONDARY_KEYBINDS },
  sprintToggle: false,
  crouchToggle: false,
  tacticalStanceMode: 'dedicated',
  tacticalStanceToggle: true,
  laserDefaultOn: true,
  flashlightDefaultOn: true,
  flashlightPower: 1.0,
  flashlightConeScale: 1.0,
  flashlightRange: 30,
  strobeEyeCareMode: true,
  jiahaoJetKey: 'KeyV',
  jiahaoJetKeyAlt: '',
  jiahaoStrobeKey: 'KeyQ',
  jiahaoStrobeKeyAlt: '',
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
  { action: 'toggleLaser', label: '战术设备开关（短按总控 / 长按单选）', group: 'combat' },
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
  const sec: SecondaryKeybindMap = {};
  if (prefs.secondaryKeybinds) {
    for (const act of ALL_ACTIONS) {
      const code = prefs.secondaryKeybinds[act];
      if (typeof code === 'string' && code.length > 0) {
        sec[act] = code;
      }
    }
  }
  return {
    keybinds: { ...prefs.keybinds },
    secondaryKeybinds: sec,
    sprintToggle: prefs.sprintToggle,
    crouchToggle: prefs.crouchToggle,
    tacticalStanceMode: prefs.tacticalStanceMode,
    tacticalStanceToggle: prefs.tacticalStanceToggle,
    laserDefaultOn: prefs.laserDefaultOn,
    flashlightDefaultOn: prefs.flashlightDefaultOn ?? true,
    flashlightPower: prefs.flashlightPower ?? 1.0,
    flashlightConeScale: prefs.flashlightConeScale ?? 1.0,
    flashlightRange: prefs.flashlightRange ?? 30,
    strobeEyeCareMode: prefs.strobeEyeCareMode ?? true,
    jiahaoJetKey: prefs.jiahaoJetKey,
    jiahaoJetKeyAlt: prefs.jiahaoJetKeyAlt ?? '',
    jiahaoStrobeKey: prefs.jiahaoStrobeKey,
    jiahaoStrobeKeyAlt: prefs.jiahaoStrobeKeyAlt ?? '',
    jiahaoSetupCompleted: prefs.jiahaoSetupCompleted,
  };
}

export function mouseButtonToCode(button: number, includePrimary = false): string | null {
  if (includePrimary && button === 0) return 'MouseLeft';
  if (includePrimary && button === 2) return 'MouseRight';
  if (button === 1) return 'MouseMiddle';
  if (button === 3) return 'MouseBack';
  if (button === 4) return 'MouseForward';
  return null;
}

export function isMouseBindCode(code: string): boolean {
  return (
    code === 'MouseLeft' ||
    code === 'MouseRight' ||
    code === 'MouseMiddle' ||
    code === 'MouseBack' ||
    code === 'MouseForward'
  );
}

export function isWheelBindCode(code: string): boolean {
  return code === 'WheelUp' || code === 'WheelDown' || code === 'WheelAny';
}

export function matchesWheelDelta(bound: string, deltaY: number): boolean {
  if (!bound || deltaY === 0) return false;
  if (bound === 'WheelAny') return true;
  if (bound === 'WheelUp') return deltaY < 0;
  if (bound === 'WheelDown') return deltaY > 0;
  return false;
}

export function loadControlPrefs(): ControlPrefs {
  const base = cloneControlPrefs(DEFAULT_CONTROL_PREFS);
  if (typeof window === 'undefined') return base;
  try {
    const raw = window.localStorage.getItem(KEYBIND_STORAGE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as
      | (Partial<ControlPrefs> & {
          jiahaoJetDefaultV2?: boolean;
          jiahaoSetupV2?: boolean;
          jiahaoSetupV3?: boolean;
          tacDeviceKeyYDefaultV4?: boolean;
          strobeEyeCareDefaultV5?: boolean;
        })
      | null;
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
    if (typeof parsed.flashlightDefaultOn === 'boolean') {
      base.flashlightDefaultOn = parsed.flashlightDefaultOn;
    }
    if (typeof parsed.flashlightPower === 'number' && Number.isFinite(parsed.flashlightPower)) {
      base.flashlightPower = Math.max(0.2, Math.min(3.0, parsed.flashlightPower));
    }
    if (typeof parsed.flashlightConeScale === 'number' && Number.isFinite(parsed.flashlightConeScale)) {
      base.flashlightConeScale = Math.max(0.5, Math.min(2.0, parsed.flashlightConeScale));
    }
    if (typeof parsed.flashlightRange === 'number' && Number.isFinite(parsed.flashlightRange)) {
      base.flashlightRange = Math.max(12, Math.min(60, Math.round(parsed.flashlightRange)));
    }
    if (typeof parsed.strobeEyeCareMode === 'boolean' && parsed.strobeEyeCareDefaultV5 === true) {
      base.strobeEyeCareMode = parsed.strobeEyeCareMode;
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
    if (
      typeof parsed.jiahaoStrobeKey === 'string' &&
      parsed.jiahaoStrobeKey.length > 0 &&
      !FORBIDDEN_REBIND_CODES.has(parsed.jiahaoStrobeKey)
    ) {
      base.jiahaoStrobeKey = parsed.jiahaoStrobeKey;
    }
    // Guard legacy V2 saves (before jiahaoSetupV3) where jiahaoJetKey was KeyQ so default strobe doesn't collide unexpectedly
    if (parsed.jiahaoSetupV3 !== true && base.jiahaoStrobeKey === base.jiahaoJetKey) {
      const strobeFallbacks = ['KeyQ', 'KeyH', 'MouseForward', 'MouseBack', 'KeyT', 'KeyG'];
      const picked = strobeFallbacks.find((c) => c !== base.jiahaoJetKey);
      if (picked) base.jiahaoStrobeKey = picked;
    }
    if (
      typeof parsed.jiahaoJetKeyAlt === 'string' &&
      !FORBIDDEN_REBIND_CODES.has(parsed.jiahaoJetKeyAlt) &&
      parsed.jiahaoJetKeyAlt !== base.jiahaoJetKey
    ) {
      base.jiahaoJetKeyAlt = parsed.jiahaoJetKeyAlt;
    }
    if (
      typeof parsed.jiahaoStrobeKeyAlt === 'string' &&
      !FORBIDDEN_REBIND_CODES.has(parsed.jiahaoStrobeKeyAlt) &&
      parsed.jiahaoStrobeKeyAlt !== base.jiahaoStrobeKey
    ) {
      base.jiahaoStrobeKeyAlt = parsed.jiahaoStrobeKeyAlt;
    }
    if (typeof parsed.jiahaoSetupCompleted === 'boolean') {
      // Upgrade gate jiahaoSetupV3: legacy V2 saves re-open the setup wizard once to bind the tactical strobe key
      base.jiahaoSetupCompleted = parsed.jiahaoSetupCompleted && parsed.jiahaoSetupV3 === true;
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
      // V13.5 One-time migration: move legacy default KeyL tactical device key to KeyY unless KeyY is already taken
      if (
        !parsed.tacDeviceKeyYDefaultV4 &&
        base.keybinds.toggleLaser === 'KeyL' &&
        !ALL_ACTIONS.some((a) => a !== 'toggleLaser' && base.keybinds[a] === 'KeyY') &&
        base.jiahaoJetKey !== 'KeyY' &&
        base.jiahaoStrobeKey !== 'KeyY'
      ) {
        base.keybinds.toggleLaser = 'KeyY';
      }
    }
    // Load secondary keybinds (duplicates across different actions are explicitly supported!)
    if (parsed.secondaryKeybinds && typeof parsed.secondaryKeybinds === 'object') {
      const nextSec: SecondaryKeybindMap = {};
      const rawSec = parsed.secondaryKeybinds as Record<string, unknown>;
      for (const act of ALL_ACTIONS) {
        const val = rawSec[act];
        if (
          typeof val === 'string' &&
          val.length > 0 &&
          !FORBIDDEN_REBIND_CODES.has(val) &&
          val !== base.keybinds[act]
        ) {
          nextSec[act] = val;
        }
      }
      base.secondaryKeybinds = nextSec;
    } else {
      const nextSec: SecondaryKeybindMap = {};
      const primaryUsed = new Set<string>(ALL_ACTIONS.map((a) => base.keybinds[a]));
      for (const act of ALL_ACTIONS) {
        const defAlt = DEFAULT_SECONDARY_KEYBINDS[act];
        if (defAlt && !primaryUsed.has(defAlt)) {
          nextSec[act] = defAlt;
        }
      }
      base.secondaryKeybinds = nextSec;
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
      JSON.stringify({
        ...prefs,
        jiahaoJetDefaultV2: true,
        jiahaoSetupV2: Boolean(prefs.jiahaoSetupCompleted),
        jiahaoSetupV3: Boolean(prefs.jiahaoSetupCompleted),
        tacDeviceKeyYDefaultV4: true,
        strobeEyeCareDefaultV5: true,
      })
    );
  } catch {
    // Ignore storage errors
  }
}

/**
 * Returns human-readable labels for ALL actions/native mouse triggers sharing `code`.
 */
export function getSharedBindLabels(prefs: ControlPrefs, code: string): string[] {
  if (!code) return [];
  const labels: string[] = [];
  if (code === 'MouseLeft') labels.push('开火（原生左键）');
  if (code === 'MouseRight') labels.push('开镜（原生右键）');
  for (const meta of KEYBIND_META) {
    if (prefs.keybinds[meta.action] === code || prefs.secondaryKeybinds?.[meta.action] === code) {
      labels.push(meta.label.split('（')[0]);
    }
  }
  if (prefs.jiahaoJetKey === code || prefs.jiahaoJetKeyAlt === code) {
    labels.push('嘉豪动力喷气');
  }
  if (prefs.jiahaoStrobeKey === code || prefs.jiahaoStrobeKeyAlt === code) {
    labels.push('嘉豪枪械爆闪');
  }
  return labels;
}

/**
 * Rebinds an action cleanly (primary or optional secondary slot).
 * Duplicate bindings across DIFFERENT actions are freely allowed so pressing one key
 * (e.g., Space or MouseLeft) can trigger multiple actions simultaneously!
 */
export function rebindAction(
  prefs: ControlPrefs,
  action: KeyAction,
  newCode: string,
  slot: KeybindSlot = 'primary'
): ControlPrefs {
  const next = cloneControlPrefs(prefs);
  const sec = (next.secondaryKeybinds = { ...(next.secondaryKeybinds ?? {}) });

  if (slot === 'secondary') {
    if (!newCode) {
      delete sec[action];
      return next;
    }
    if (FORBIDDEN_REBIND_CODES.has(newCode)) {
      return prefs;
    }
    if (next.keybinds[action] === newCode) {
      delete sec[action];
      return next;
    }
    sec[action] = newCode;
    return next;
  }

  if (!newCode || FORBIDDEN_REBIND_CODES.has(newCode)) {
    return prefs;
  }
  if (sec[action] === newCode) {
    delete sec[action];
  }
  next.keybinds[action] = newCode;
  return next;
}

/**
 * Rebinds Hunter Jiahao's dedicated Jet Thruster key (primary or optional secondary slot).
 * Freely allows co-binding with any other action (including Jump, Strobe, or MouseLeft/Right).
 */
export function rebindJiahaoJetKey(
  prefs: ControlPrefs,
  newCode: string,
  slot: KeybindSlot = 'primary'
): ControlPrefs {
  const next = cloneControlPrefs(prefs);
  if (slot === 'secondary') {
    if (!newCode) {
      next.jiahaoJetKeyAlt = '';
      return next;
    }
    if (FORBIDDEN_REBIND_CODES.has(newCode)) return prefs;
    if (next.jiahaoJetKey === newCode) {
      next.jiahaoJetKeyAlt = '';
      return next;
    }
    next.jiahaoJetKeyAlt = newCode;
    return next;
  }

  if (!newCode || FORBIDDEN_REBIND_CODES.has(newCode)) {
    return prefs;
  }
  if (next.jiahaoJetKeyAlt === newCode) {
    next.jiahaoJetKeyAlt = '';
  }
  next.jiahaoJetKey = newCode;
  return next;
}

/**
 * Rebinds Hunter Jiahao's dedicated AWM Tactical Strobe key (primary or optional secondary slot).
 * Freely allows co-binding with any other action (e.g., Space for Jump + Strobe!).
 */
export function rebindJiahaoStrobeKey(
  prefs: ControlPrefs,
  newCode: string,
  slot: KeybindSlot = 'primary'
): ControlPrefs {
  const next = cloneControlPrefs(prefs);
  if (slot === 'secondary') {
    if (!newCode) {
      next.jiahaoStrobeKeyAlt = '';
      return next;
    }
    if (FORBIDDEN_REBIND_CODES.has(newCode)) return prefs;
    if (next.jiahaoStrobeKey === newCode) {
      next.jiahaoStrobeKeyAlt = '';
      return next;
    }
    next.jiahaoStrobeKeyAlt = newCode;
    return next;
  }

  if (!newCode || FORBIDDEN_REBIND_CODES.has(newCode)) {
    return prefs;
  }
  if (next.jiahaoStrobeKeyAlt === newCode) {
    next.jiahaoStrobeKeyAlt = '';
  }
  next.jiahaoStrobeKey = newCode;
  return next;
}

function matchesSingleCode(
  code: string,
  bound: string | undefined,
  selfAction: KeyAction | null,
  keybinds: KeybindMap,
  secondaryKeybinds?: SecondaryKeybindMap
): boolean {
  if (!bound) return false;
  if (code === bound) return true;
  if (
    bound === 'ShiftLeft' &&
    code === 'ShiftRight' &&
    !isExplicitlyBoundElsewhere('ShiftRight', selfAction, keybinds, secondaryKeybinds)
  ) {
    return true;
  }
  if (
    bound === 'ControlLeft' &&
    code === 'ControlRight' &&
    !isExplicitlyBoundElsewhere('ControlRight', selfAction, keybinds, secondaryKeybinds)
  ) {
    return true;
  }
  return false;
}

export function matchesCustomBindCode(
  code: string,
  bound: string,
  keybinds: KeybindMap,
  secondaryKeybinds?: SecondaryKeybindMap,
  altBound?: string
): boolean {
  return (
    matchesSingleCode(code, bound, 'sprint', keybinds, secondaryKeybinds) ||
    matchesSingleCode(code, altBound, 'sprint', keybinds, secondaryKeybinds)
  );
}

function isExplicitlyBoundElsewhere(
  code: string,
  selfAction: KeyAction | null,
  keybinds: KeybindMap,
  secondaryKeybinds?: SecondaryKeybindMap
): boolean {
  for (const act of ALL_ACTIONS) {
    if (act === selfAction) continue;
    if (keybinds[act] === code || secondaryKeybinds?.[act] === code) return true;
  }
  return false;
}

export function matchesAction(
  code: string,
  action: KeyAction,
  keybinds: KeybindMap,
  secondaryKeybinds?: SecondaryKeybindMap
): boolean {
  return (
    matchesSingleCode(code, keybinds[action], action, keybinds, secondaryKeybinds) ||
    matchesSingleCode(code, secondaryKeybinds?.[action], action, keybinds, secondaryKeybinds)
  );
}

function isSingleCodeHeld(
  keys: ReadonlySet<string>,
  bound: string | undefined,
  action: KeyAction,
  keybinds: KeybindMap,
  secondaryKeybinds?: SecondaryKeybindMap
): boolean {
  if (!bound) return false;
  if (keys.has(bound)) return true;
  if (
    bound === 'ShiftLeft' &&
    keys.has('ShiftRight') &&
    !isExplicitlyBoundElsewhere('ShiftRight', action, keybinds, secondaryKeybinds)
  ) {
    return true;
  }
  if (
    bound === 'ControlLeft' &&
    keys.has('ControlRight') &&
    !isExplicitlyBoundElsewhere('ControlRight', action, keybinds, secondaryKeybinds)
  ) {
    return true;
  }
  return false;
}

export function isActionHeld(
  keys: ReadonlySet<string>,
  action: KeyAction,
  keybinds: KeybindMap,
  secondaryKeybinds?: SecondaryKeybindMap
): boolean {
  return (
    isSingleCodeHeld(keys, keybinds[action], action, keybinds, secondaryKeybinds) ||
    isSingleCodeHeld(keys, secondaryKeybinds?.[action], action, keybinds, secondaryKeybinds)
  );
}

export function isAnyBoundCode(
  code: string,
  keybinds: KeybindMap,
  secondaryKeybinds?: SecondaryKeybindMap
): boolean {
  for (const act of ALL_ACTIONS) {
    if (matchesAction(code, act, keybinds, secondaryKeybinds)) return true;
  }
  return false;
}

export function isArrowFallbackHeld(
  keys: ReadonlySet<string>,
  arrowCode: 'ArrowUp' | 'ArrowDown' | 'ArrowLeft' | 'ArrowRight',
  keybinds: KeybindMap,
  secondaryKeybinds?: SecondaryKeybindMap
): boolean {
  return keys.has(arrowCode) && !isAnyBoundCode(arrowCode, keybinds, secondaryKeybinds);
}

export function formatKeyCode(code: string): string {
  if (!code) return '?';
  if (code.startsWith('Key') && code.length === 4) return code.slice(3);
  if (code.startsWith('Digit') && code.length === 6) return code.slice(5);
  if (code.startsWith('Numpad')) return `Num${code.slice(6)}`;
  switch (code) {
    case 'MouseLeft':
      return '鼠标左键';
    case 'MouseRight':
      return '鼠标右键';
    case 'MouseMiddle':
      return '中键';
    case 'MouseBack':
      return '侧键4';
    case 'MouseForward':
      return '侧键5';
    case 'WheelUp':
      return '滚轮上';
    case 'WheelDown':
      return '滚轮下';
    case 'WheelAny':
      return '滚轮上/下';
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
