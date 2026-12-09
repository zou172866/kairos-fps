import type {
  StashItemEntry,
  TriggerChipItem,
  VaultStashState,
  WeaponItem,
} from './types';
import { cloneTriggerChip } from './v13Chips';

export const STASH_STORAGE_KEY = 'kairos-fps-stash-v1';
export const STASH_MAX_CAPACITY = 24;

function nowDateLabel(): string {
  const d = new Date();
  return `${d.getMonth() + 1}/${d.getDate()}`;
}

export function defaultVaultStash(): VaultStashState {
  return {
    items: [],
    maxCapacity: STASH_MAX_CAPACITY,
    totalExtractions: 0,
    deepestDelve: 0,
  };
}

function isValidStashEntry(raw: unknown): raw is StashItemEntry {
  if (!raw || typeof raw !== 'object') return false;
  const obj = raw as Record<string, unknown>;
  if (typeof obj.uid !== 'string' || obj.uid.length === 0) return false;
  if (obj.kind === 'weapon') {
    const w = obj.weapon as Record<string, unknown> | undefined;
    return Boolean(w && typeof w.id === 'string' && typeof w.name === 'string' && typeof w.damage === 'number');
  }
  if (obj.kind === 'chip') {
    const c = obj.chip as Record<string, unknown> | undefined;
    return Boolean(c && typeof c.id === 'string' && typeof c.trigger === 'string' && typeof c.effect === 'string');
  }
  return false;
}

export function loadVaultStash(): VaultStashState {
  const base = defaultVaultStash();
  if (typeof window === 'undefined') return base;
  try {
    const raw = window.localStorage.getItem(STASH_STORAGE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<VaultStashState> | null;
    if (!parsed || typeof parsed !== 'object') return base;
    const items = Array.isArray(parsed.items)
      ? parsed.items.filter(isValidStashEntry).slice(0, STASH_MAX_CAPACITY)
      : [];
    return {
      items,
      maxCapacity: STASH_MAX_CAPACITY,
      totalExtractions:
        typeof parsed.totalExtractions === 'number' && Number.isFinite(parsed.totalExtractions)
          ? Math.max(0, Math.floor(parsed.totalExtractions))
          : 0,
      deepestDelve:
        typeof parsed.deepestDelve === 'number' && Number.isFinite(parsed.deepestDelve)
          ? Math.max(0, Math.floor(parsed.deepestDelve))
          : 0,
    };
  } catch {
    return base;
  }
}

export function saveVaultStash(stash: VaultStashState): void {
  if (typeof window === 'undefined') return;
  try {
    const clean: VaultStashState = {
      items: stash.items.slice(0, STASH_MAX_CAPACITY),
      maxCapacity: STASH_MAX_CAPACITY,
      totalExtractions: Math.max(0, Math.floor(stash.totalExtractions)),
      deepestDelve: Math.max(0, Math.floor(stash.deepestDelve)),
    };
    window.localStorage.setItem(STASH_STORAGE_KEY, JSON.stringify(clean));
  } catch {
    // ignore storage errors
  }
}

let stashUidCounter = 1;

export function createStashWeaponEntry(weapon: WeaponItem): StashItemEntry {
  const copy: WeaponItem = { ...weapon, ammo: weapon.magSize };
  return {
    uid: `stash-w-${Date.now().toString(36)}-${stashUidCounter++}`,
    kind: 'weapon',
    weapon: copy,
    savedAtLabel: nowDateLabel(),
  };
}

export function createStashChipEntry(chip: TriggerChipItem): StashItemEntry {
  return {
    uid: `stash-c-${Date.now().toString(36)}-${stashUidCounter++}`,
    kind: 'chip',
    chip: cloneTriggerChip(chip),
    savedAtLabel: nowDateLabel(),
  };
}

export function pushToVaultStash(
  stash: VaultStashState,
  entries: readonly StashItemEntry[]
): { next: VaultStashState; storedCount: number; droppedCount: number } {
  const items = [...stash.items];
  let storedCount = 0;
  let droppedCount = 0;
  for (const entry of entries) {
    if (items.length >= STASH_MAX_CAPACITY) {
      droppedCount += 1;
      continue;
    }
    items.push(entry);
    storedCount += 1;
  }
  return {
    next: {
      ...stash,
      items,
      maxCapacity: STASH_MAX_CAPACITY,
    },
    storedCount,
    droppedCount,
  };
}

export function removeStashEntry(stash: VaultStashState, uid: string): VaultStashState {
  return {
    ...stash,
    items: stash.items.filter((e) => e.uid !== uid),
  };
}
