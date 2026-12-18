import type { ChapterId, EndingId, MinigameId, TextSizeSetting, ZoneId } from '../content/types';
import { RECIPES } from '../content/recipes';
import { ZONES } from '../content/zones';

export const TOTAL_SLOTS = 40;
export const HOTBAR_SLOTS = 10;

export interface InventorySlot {
  itemId: string;
  qty: number;
}

export type LogicalAction =
  | 'MOVE_LEFT'
  | 'MOVE_RIGHT'
  | 'MOVE_UP'
  | 'MOVE_DOWN'
  | 'INTERACT'
  | 'PRIMARY'
  | 'INVENTORY'
  | 'QUESTS'
  | 'CODEX'
  | 'PHOTO'
  | 'PAUSE'
  | 'FULLSCREEN'
  | 'HOTBAR_1'
  | 'HOTBAR_2'
  | 'HOTBAR_3'
  | 'HOTBAR_4'
  | 'HOTBAR_5'
  | 'HOTBAR_6'
  | 'HOTBAR_7'
  | 'HOTBAR_8'
  | 'HOTBAR_9'
  | 'HOTBAR_10';

export interface SettingsState {
  musicVolume: number;
  sfxVolume: number;
  muted: boolean;
  colorblindCues: boolean;
  reducedEffects: boolean;
  textSize: TextSizeSetting;
  keyBindings: Record<LogicalAction, string>;
}

export interface TreePlotState {
  plotId: string;
  zoneId: ZoneId;
  speciesId: 'mangrove' | 'teak' | 'bamboo';
  stage: 'felled' | 'sapling' | 'young' | 'mature';
  plantedAtMs: number | null;
  elapsedGrowMs: number;
}

export interface GreenhouseBedState {
  bedId: string;
  habitat: 'coastal' | 'upland' | 'riverbank';
  speciesId: 'mangrove' | 'teak' | 'bamboo' | null;
  progressMs: number;
  targetMs: number;
  completed: boolean;
}

export interface MinigameProgressState {
  consecutiveFailures: number;
  cooldownUntilMs: number;
  wins: number;
  skipped: boolean;
  replayRewardsClaimed: number;
}

export interface JournalPhotoMeta {
  id: string;
  zoneId: ZoneId;
  chapter: ChapterId;
  meterAtCapture: number;
  capturedAt: string;
  caption: string;
  tags: string[];
}

export interface QuestProgressRecord {
  status: 'active' | 'completed';
  counts: Record<number, number>;
}

export interface GameStateV2 {
  version: 2;
  savedAt: string;
  chapter: ChapterId;
  zone: ZoneId;
  playerX: number;
  playerY: number;
  selectedHotbar: number;
  slots: Array<InventorySlot | null>;
  emberHand: boolean;
  toolTiers: { axe: 1 | 2 | 3; pickaxe: 1 | 2 | 3 };
  unlockedRecipes: string[];
  unlockedZones: ZoneId[];
  quests: Record<string, QuestProgressRecord>;
  questStats: {
    tradesCompleted: number;
    upgradesCompleted: number;
    plantsCompleted: number;
    greenhouseStarts: number;
    recycledCraftCount: number;
    placedTargets: string[];
    visitedZones: ZoneId[];
    talkedResidents: string[];
    photoTags: Record<string, number>;
  };
  meters: Record<ChapterId, number>;
  nodeHits: Record<string, number>;
  nodeRespawnAt: Record<string, number>;
  treePlots: Record<string, TreePlotState>;
  greenhouseBeds: GreenhouseBedState[];
  minigames: Partial<Record<MinigameId, MinigameProgressState>>;
  codexUnlocked: string[];
  ecoFactsSeen: string[];
  journalPhotos: JournalPhotoMeta[];
  pairedBeforeAfterIds: string[];
  endingsReached: EndingId[];
  introSeen: boolean;
  settings: SettingsState;
}

export function createDefaultKeyBindings(): Record<LogicalAction, string> {
  return {
    MOVE_LEFT: 'A',
    MOVE_RIGHT: 'D',
    MOVE_UP: 'W',
    MOVE_DOWN: 'S',
    INTERACT: 'E',
    PRIMARY: 'J',
    INVENTORY: 'TAB',
    QUESTS: 'P',
    CODEX: 'C',
    PHOTO: 'K',
    PAUSE: 'ESC',
    FULLSCREEN: 'F',
    HOTBAR_1: 'ONE',
    HOTBAR_2: 'TWO',
    HOTBAR_3: 'THREE',
    HOTBAR_4: 'FOUR',
    HOTBAR_5: 'FIVE',
    HOTBAR_6: 'SIX',
    HOTBAR_7: 'SEVEN',
    HOTBAR_8: 'EIGHT',
    HOTBAR_9: 'NINE',
    HOTBAR_10: 'ZERO',
  };
}

export function createDefaultSettings(): SettingsState {
  return {
    musicVolume: 0.65,
    sfxVolume: 0.8,
    muted: false,
    colorblindCues: false,
    reducedEffects: false,
    textSize: 'medium',
    keyBindings: createDefaultKeyBindings(),
  };
}

export function createInitialTreePlots(): Record<string, TreePlotState> {
  const result: Record<string, TreePlotState> = {};
  for (const zone of Object.values(ZONES)) {
    for (const plot of zone.treePlots) {
      result[plot.id] = {
        plotId: plot.id,
        zoneId: zone.id,
        speciesId: plot.speciesId,
        stage: plot.startsMature ? 'mature' : 'felled',
        plantedAtMs: null,
        elapsedGrowMs: 0,
      };
    }
  }
  return result;
}

export function createInitialGreenhouseBeds(): GreenhouseBedState[] {
  return [
    {
      bedId: 'bed_coastal',
      habitat: 'coastal',
      speciesId: null,
      progressMs: 0,
      targetMs: 30000,
      completed: false,
    },
    {
      bedId: 'bed_upland',
      habitat: 'upland',
      speciesId: null,
      progressMs: 0,
      targetMs: 35000,
      completed: false,
    },
    {
      bedId: 'bed_riverbank',
      habitat: 'riverbank',
      speciesId: null,
      progressMs: 0,
      targetMs: 25000,
      completed: false,
    },
  ];
}

export function createNewGameState(nowIso = new Date().toISOString()): GameStateV2 {
  const slots: Array<InventorySlot | null> = Array.from({ length: TOTAL_SLOTS }, () => null);
  slots[0] = { itemId: 'axe', qty: 1 };
  slots[1] = { itemId: 'pickaxe', qty: 1 };

  return {
    version: 2,
    savedAt: nowIso,
    chapter: 'chapter-1',
    zone: 'village',
    playerX: 380,
    playerY: 215,
    selectedHotbar: 0,
    slots,
    emberHand: false,
    toolTiers: { axe: 1, pickaxe: 1 },
    unlockedRecipes: RECIPES.filter((r) => r.unlockedByDefault).map((r) => r.id),
    unlockedZones: ['village', 'library', 'forest', 'cave'],
    quests: {
      q0_light_in_haze: { status: 'active', counts: {} },
    },
    questStats: {
      tradesCompleted: 0,
      upgradesCompleted: 0,
      plantsCompleted: 0,
      greenhouseStarts: 0,
      recycledCraftCount: 0,
      placedTargets: [],
      visitedZones: ['village'],
      talkedResidents: [],
      photoTags: {},
    },
    meters: {
      'chapter-1': 82,
      'chapter-2': 78,
      'chapter-3': 84,
      'chapter-4': 80,
    },
    nodeHits: {},
    nodeRespawnAt: {},
    treePlots: createInitialTreePlots(),
    greenhouseBeds: createInitialGreenhouseBeds(),
    minigames: {},
    codexUnlocked: [],
    ecoFactsSeen: [],
    journalPhotos: [],
    pairedBeforeAfterIds: [],
    endingsReached: [],
    introSeen: false,
    settings: createDefaultSettings(),
  };
}
