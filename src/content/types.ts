export type ChapterId = 'chapter-1' | 'chapter-2' | 'chapter-3' | 'chapter-4';

export type ZoneId =
  | 'village'
  | 'library'
  | 'energy_hub'
  | 'cave'
  | 'coal_mine'
  | 'quartz_cavern'
  | 'forest'
  | 'greenhouse'
  | 'sanctuary'
  | 'landfill'
  | 'recycling_center'
  | 'water_purifier'
  | 'shore'
  | 'coral_nursery';

export type ResidentId =
  'narrator' | 'willa' | 'fenn' | 'pip' | 'brann' | 'cairn' | 'cole' | 'rowan' | 'quinn';

export type GameplayResidentId = Exclude<ResidentId, 'narrator'>;

export type StationId = 'workbench' | 'furnace' | 'anvil' | 'recycler' | 'greenhouse' | 'purifier';

export type MinigameId =
  | 'smog_parry'
  | 'shadow_hunt'
  | 'heat_control'
  | 'light_mirror'
  | 'wire_village'
  | 'planting_rhythm'
  | 'sort_it_out'
  | 'filter_chain'
  | 'plastic_catch'
  | 'coral_match';

export type ItemCategory = 'tool' | 'resource' | 'crafted' | 'seed' | 'gear' | 'quest';

export type ColorblindSymbol =
  'W' | 'S' | 'C' | 'K' | 'Q' | 'P' | 'R' | 'G' | 'T' | 'B' | 'E' | 'D';

export interface ItemDef {
  id: string;
  name: string;
  category: ItemCategory;
  stackCap: number;
  iconKey: string;
  symbol: ColorblindSymbol;
  description: string;
  placeable?: boolean;
}

export interface RecipeIngredient {
  itemId: string;
  qty: number;
}

export interface RecipeDef {
  id: string;
  name: string;
  station: StationId;
  inputs: RecipeIngredient[];
  output: RecipeIngredient;
  unlockedByDefault: boolean;
  requiresEmberHand?: boolean;
  usesHeatControl?: boolean;
  tier: 'wood' | 'stone' | 'copper' | 'clean-tech';
  description: string;
}

export interface ResidentDef {
  id: ResidentId;
  name: string;
  role: string;
  direction: string;
  homeZone: ZoneId | null;
  spriteKey: string | null;
  portraitKey: string | null;
  accentColor: number;
}

export interface TradeOfferDef {
  id: string;
  giveItemId: string;
  giveQty: number;
  receiveItemId: string;
  receiveQty: number;
  unlockChapter: ChapterId;
  label: string;
}

export type ToolKind = 'axe' | 'pickaxe';

export interface UpgradeDef {
  id: string;
  tool: ToolKind;
  tier: 1 | 2 | 3;
  name: string;
  hitsReduction: number;
  costs: RecipeIngredient[];
  requiresChapter?: ChapterId;
  description: string;
}

export interface MinigameDef {
  id: MinigameId;
  name: string;
  zoneId: ZoneId;
  goal: string;
  hint: string;
  controls: string;
  penaltyItemId: string | null;
  replayReward: RecipeIngredient | null;
  replayCapPerChapter: number;
  meterReduction: number;
  chapter: ChapterId;
}

export interface CodexEntryDef {
  id: string;
  chapter: ChapterId;
  title: string;
  body: string;
  sourceTitle: string;
  sourceUrl: string;
  iconKey: string;
}

export interface EcoFactDef {
  id: string;
  triggerKey: string;
  text: string;
  codexId: string;
}

export type QuestObjective =
  | { type: 'talk'; residentId: ResidentId; label: string }
  | { type: 'visit'; zoneId: ZoneId; label: string }
  | { type: 'collect'; itemId: string; qty: number; label: string }
  | { type: 'craft'; recipeId: string; qty: number; label: string; anyRecycled?: boolean }
  | { type: 'trade'; count: number; label: string }
  | { type: 'upgrade'; count: number; label: string }
  | { type: 'minigame'; minigameId: MinigameId; label: string }
  | { type: 'plant'; count: number; label: string }
  | { type: 'greenhouse'; count: number; label: string }
  | { type: 'meterBelow'; chapter: ChapterId; threshold: number; label: string }
  | { type: 'photo'; targetTag: string; count: number; label: string }
  | { type: 'place'; targetId: string; label: string };

export interface QuestReward {
  unlockRecipes?: string[];
  unlockZones?: ZoneId[];
  unlockCodex?: string[];
  items?: RecipeIngredient[];
  emberHand?: boolean;
  meterDelta?: { chapter: ChapterId; delta: number };
  summary: string;
}

export interface QuestDef {
  id: string;
  code: string;
  title: string;
  kind: 'main' | 'side';
  chapter: ChapterId;
  giver: ResidentId;
  prerequisites: string[];
  objectives: QuestObjective[];
  reward: QuestReward;
  description: string;
}

export interface TreeSpeciesDef {
  id: 'mangrove' | 'teak' | 'bamboo';
  name: string;
  seedItemId: string;
  suitableHabitats: Array<'coastal' | 'upland' | 'riverbank'>;
  growthSecondsSuit: number;
  growthSecondsMismatch: number;
  notes: string;
}

export interface ZoneDoorDef {
  id: string;
  x: number;
  label: string;
  toZone: ZoneId;
  spawnX: number;
  requiresQuest?: string;
  requiresItem?: string;
  requiresMeterBelow?: { chapter: ChapterId; threshold: number };
}

export interface ZoneNodeDef {
  id: string;
  x: number;
  itemId: string;
  hits: number;
  amount: number;
  kind: 'wood' | 'stone' | 'copper' | 'coal' | 'quartz' | 'waste' | 'plastic';
  toolRequired?: ToolKind;
  respawnSeconds?: number;
}

export interface ZoneStationDef {
  id: string;
  x: number;
  station: StationId | 'air_station' | 'beacon' | 'library_shelf' | 'minigame_point' | 'reef_site';
  label: string;
  minigameId?: MinigameId;
  targetId?: string;
}

export interface ZoneNpcPlacement {
  residentId: GameplayResidentId;
  x: number;
}

export interface ZoneTreePlotDef {
  id: string;
  x: number;
  startsMature: boolean;
  speciesId: TreeSpeciesDef['id'];
}

export interface ZonePhotoSpotDef {
  id: string;
  x: number;
  y?: number;
  tag: string;
  label: string;
  requiresChapter?: ChapterId;
  requiresMeterBelow?: { chapter: ChapterId; threshold: number };
}

export interface ZoneDef {
  id: ZoneId;
  name: string;
  chapter: ChapterId;
  width: number;
  height: number;
  underwater?: boolean;
  indoor?: boolean;
  underground?: boolean;
  floorY: number;
  skyTop: number;
  skyBottom: number;
  pollutedTint: number;
  groundColor: number;
  groundTrim: number;
  doors: ZoneDoorDef[];
  npcs: ZoneNpcPlacement[];
  nodes: ZoneNodeDef[];
  stations: ZoneStationDef[];
  treePlots: ZoneTreePlotDef[];
  photoSpots: ZonePhotoSpotDef[];
}

export type TextSizeSetting = 'small' | 'medium' | 'large';
export type EndingId = 'dawn_of_harmony' | 'fragile_peace' | 'long_road_ahead';
