import type {
  ArenaId,
  GameModeId,
  HunterId,
  MayhemLevel,
  PlayerMods,
  TriggerChipItem,
  WeaponItem,
} from './types';

export const SAVE_SLOT_COUNT = 3;
export const SAVE_STORAGE_KEY = 'kairos_fps_run_saves_v1';

export interface RunSaveData {
  version: 1;
  slotIndex: number;
  savedAt: number;
  label: string;
  gameMode: GameModeId;
  arenaId: ArenaId;
  startArenaId: ArenaId;
  hunterId: HunterId;
  mayhemLevel: MayhemLevel;
  campaignEnabled: boolean;
  campaignStageIndex: number;
  delveDepth: number;
  wave: number;
  score: number;
  kills: number;
  hp: number;
  maxHp: number;
  shield: number;
  maxShield: number;
  weapons: WeaponItem[];
  activeWeaponIdx: number;
  backpack: WeaponItem[];
  triggerChips: (TriggerChipItem | null)[];
  mods: PlayerMods;
  pickedUpgrades: string[];
  jiahaoAwmTier: number;
  jiahaoAwmXp: number;
  jiahaoAwmOverclocks: number;
}

export interface RunSaveSummary {
  slotIndex: number;
  savedAt: number;
  label: string;
  gameMode: GameModeId;
  arenaId: ArenaId;
  hunterId: HunterId;
  wave: number;
  score: number;
  kills: number;
  mayhemLevel: MayhemLevel;
}

function readAllSlotsRaw(): Record<string, RunSaveData> {
  if (typeof window === 'undefined' || !window.localStorage) return {};
  try {
    const raw = window.localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    return parsed as Record<string, RunSaveData>;
  } catch {
    return {};
  }
}

function writeAllSlotsRaw(map: Record<string, RunSaveData>): boolean {
  if (typeof window === 'undefined' || !window.localStorage) return false;
  try {
    window.localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(map));
    return true;
  } catch {
    return false;
  }
}

export function listRunSaves(): (RunSaveSummary | null)[] {
  const all = readAllSlotsRaw();
  const out: (RunSaveSummary | null)[] = [];
  for (let i = 0; i < SAVE_SLOT_COUNT; i++) {
    const entry = all[String(i)];
    if (
      entry &&
      typeof entry === 'object' &&
      entry.version === 1 &&
      typeof entry.savedAt === 'number' &&
      typeof entry.wave === 'number' &&
      Array.isArray(entry.weapons)
    ) {
      out.push({
        slotIndex: i,
        savedAt: entry.savedAt,
        label: entry.label || `槽位 ${i + 1}`,
        gameMode: entry.gameMode,
        arenaId: entry.arenaId,
        hunterId: entry.hunterId,
        wave: entry.wave,
        score: entry.score ?? 0,
        kills: entry.kills ?? 0,
        mayhemLevel: entry.mayhemLevel ?? 0,
      });
    } else {
      out.push(null);
    }
  }
  return out;
}

export function loadRunSave(slotIndex: number): RunSaveData | null {
  if (slotIndex < 0 || slotIndex >= SAVE_SLOT_COUNT) return null;
  const all = readAllSlotsRaw();
  const entry = all[String(slotIndex)];
  if (!entry || typeof entry !== 'object' || entry.version !== 1 || !Array.isArray(entry.weapons)) {
    return null;
  }
  return entry;
}

export function writeRunSave(slotIndex: number, data: RunSaveData): boolean {
  if (slotIndex < 0 || slotIndex >= SAVE_SLOT_COUNT) return false;
  const all = readAllSlotsRaw();
  all[String(slotIndex)] = { ...data, slotIndex, version: 1 };
  return writeAllSlotsRaw(all);
}

export function deleteRunSave(slotIndex: number): void {
  if (slotIndex < 0 || slotIndex >= SAVE_SLOT_COUNT) return;
  const all = readAllSlotsRaw();
  delete all[String(slotIndex)];
  writeAllSlotsRaw(all);
}

export function formatSaveTime(ts: number): string {
  try {
    const d = new Date(ts);
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  } catch {
    return '';
  }
}
