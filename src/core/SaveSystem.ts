import {
  createDefaultSettings,
  createInitialGreenhouseBeds,
  createInitialTreePlots,
  createNewGameState,
  type GameStateV2,
} from './GameState';
import { addItem } from './Inventory';
import { syncQuests } from './QuestEngine';

export const SAVE_KEY_V2 = 'ecosaga.save.v2';
export const SAVE_KEY_V1 = 'ecosaga.save.v1';
export const SAVE_BACKUP_KEY = 'ecosaga.save.backup';

export type SaveLoadResult =
  | { status: 'empty' }
  | { status: 'ok'; state: GameStateV2; migratedFrom?: number }
  | { status: 'corrupt'; rawBackup: string; error: string };

interface LegacyStateV1 {
  version: 1;
  area: 'village' | 'forest' | 'cave';
  playerX: number;
  wood: number;
  stone: number;
  saplings: number;
  quest: 'meet-willa' | 'gather-materials' | 'return-to-willa' | 'trade-with-fenn' | 'done';
  nodeHits: Record<string, number>;
  depletedNodes: string[];
  crafted: string[];
  introSeen: boolean;
}

function isLegacyStateV1(value: unknown): value is LegacyStateV1 {
  if (!value || typeof value !== 'object') return false;
  const v = value as Partial<LegacyStateV1>;
  return (
    v.version === 1 &&
    (v.area === 'village' || v.area === 'forest' || v.area === 'cave') &&
    typeof v.wood === 'number' &&
    typeof v.stone === 'number' &&
    typeof v.saplings === 'number' &&
    typeof v.quest === 'string'
  );
}

function isGameStateV2(value: unknown): value is GameStateV2 {
  if (!value || typeof value !== 'object') return false;
  const v = value as Partial<GameStateV2>;
  return (
    v.version === 2 &&
    typeof v.zone === 'string' &&
    typeof v.playerX === 'number' &&
    Array.isArray(v.slots) &&
    typeof v.meters === 'object' &&
    v.meters !== null &&
    typeof v.quests === 'object' &&
    v.quests !== null &&
    typeof v.settings === 'object' &&
    v.settings !== null
  );
}

export function migrateV1ToV2(v1: LegacyStateV1): GameStateV2 {
  const next = createNewGameState();
  next.zone = v1.area;
  next.playerX = v1.playerX;
  next.introSeen = v1.introSeen;

  if (v1.wood > 0) addItem(next, 'wood', v1.wood);
  if (v1.stone > 0) addItem(next, 'stone', v1.stone);
  if (v1.saplings > 0) addItem(next, 'sapling', v1.saplings);

  if (v1.quest !== 'meet-willa') {
    next.quests.q0_light_in_haze = { status: 'completed', counts: { 0: 1 } };
    next.quests.q1_1_place_to_begin = { status: 'active', counts: {} };
  }
  if (v1.quest === 'trade-with-fenn' || v1.quest === 'done') {
    next.quests.q1_1_place_to_begin = { status: 'completed', counts: { 0: 8, 1: 4, 2: 1 } };
    next.quests.q1_2_fair_exchange = { status: 'active', counts: {} };
    next.unlockedRecipes.push('sturdy_axe', 'sturdy_pickaxe');
  }
  if (v1.quest === 'done') {
    next.quests.q1_2_fair_exchange = { status: 'completed', counts: { 0: 1 } };
    next.quests.q1_3_caves_warning = { status: 'active', counts: {} };
  }

  syncQuests(next);
  return next;
}

export function normalizeStateV2(raw: GameStateV2): GameStateV2 {
  const defaults = createDefaultSettings();
  const baseTrees = createInitialTreePlots();
  const baseBeds = createInitialGreenhouseBeds();
  return {
    ...raw,
    settings: {
      ...defaults,
      ...raw.settings,
      keyBindings: {
        ...defaults.keyBindings,
        ...(raw.settings?.keyBindings ?? {}),
      },
    },
    treePlots: { ...baseTrees, ...(raw.treePlots ?? {}) },
    greenhouseBeds:
      Array.isArray(raw.greenhouseBeds) && raw.greenhouseBeds.length > 0
        ? raw.greenhouseBeds
        : baseBeds,
  };
}

export function parseAndMigrateSave(rawJson: string): SaveLoadResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch (err) {
    return {
      status: 'corrupt',
      rawBackup: rawJson,
      error: err instanceof Error ? err.message : 'Invalid JSON in saved game.',
    };
  }

  if (isGameStateV2(parsed)) {
    return { status: 'ok', state: normalizeStateV2(parsed) };
  }
  if (isLegacyStateV1(parsed)) {
    return { status: 'ok', state: migrateV1ToV2(parsed), migratedFrom: 1 };
  }

  return {
    status: 'corrupt',
    rawBackup: rawJson,
    error: 'Unrecognized or incomplete save structure.',
  };
}

function getDefaultStorage(): Storage | undefined {
  return typeof localStorage !== 'undefined' ? localStorage : undefined;
}

export function loadFromStorage(
  storage: Storage | undefined = getDefaultStorage(),
): SaveLoadResult {
  if (!storage) return { status: 'empty' };
  try {
    const rawV2 = storage.getItem(SAVE_KEY_V2);
    if (rawV2) {
      const res = parseAndMigrateSave(rawV2);
      if (res.status === 'corrupt') {
        storage.setItem(SAVE_BACKUP_KEY, rawV2);
      }
      return res;
    }

    const rawV1 = storage.getItem(SAVE_KEY_V1);
    if (rawV1) {
      const res = parseAndMigrateSave(rawV1);
      if (res.status === 'ok') {
        storage.setItem(SAVE_KEY_V2, JSON.stringify(res.state));
      } else {
        storage.setItem(SAVE_BACKUP_KEY, rawV1);
      }
      return res;
    }

    return { status: 'empty' };
  } catch (err) {
    return {
      status: 'corrupt',
      rawBackup: '',
      error: err instanceof Error ? err.message : 'Storage access error.',
    };
  }
}

export function saveToStorage(
  state: GameStateV2,
  storage: Storage | undefined = getDefaultStorage(),
): { ok: boolean; error?: string } {
  if (!storage) return { ok: true };
  try {
    state.savedAt = new Date().toISOString();
    const serialized = JSON.stringify(state);
    const prev = storage.getItem(SAVE_KEY_V2);
    if (prev) {
      storage.setItem(SAVE_BACKUP_KEY, prev);
    }
    storage.setItem(SAVE_KEY_V2, serialized);
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Browser storage quota exceeded.',
    };
  }
}

export function hasAnySave(storage: Storage | undefined = getDefaultStorage()): boolean {
  return loadFromStorage(storage).status === 'ok';
}

export function clearSaveForNewGame(storage: Storage | undefined = getDefaultStorage()): void {
  if (!storage) return;
  try {
    const prev = storage.getItem(SAVE_KEY_V2) ?? storage.getItem(SAVE_KEY_V1);
    if (prev) {
      storage.setItem(SAVE_BACKUP_KEY, prev);
    }
    storage.removeItem(SAVE_KEY_V2);
    storage.removeItem(SAVE_KEY_V1);
  } catch {
    // Storage may be unavailable in restricted contexts.
  }
}

export function loadBackupSave(storage: Storage | undefined = getDefaultStorage()): SaveLoadResult {
  if (!storage) return { status: 'empty' };
  try {
    const backup = storage.getItem(SAVE_BACKUP_KEY);
    if (!backup) return { status: 'empty' };
    return parseAndMigrateSave(backup);
  } catch (err) {
    return {
      status: 'corrupt',
      rawBackup: '',
      error: err instanceof Error ? err.message : 'Unable to read backup.',
    };
  }
}
