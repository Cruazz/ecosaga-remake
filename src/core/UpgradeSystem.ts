import { TOOL_UPGRADES } from '../content/upgrades';
import type { ChapterId, ToolKind, UpgradeDef } from '../content/types';
import type { CoreEventBus } from './Events';
import type { GameStateV2 } from './GameState';
import { applyTransaction, hasItems } from './Inventory';

const CHAPTER_ORDER: Record<ChapterId, number> = {
  'chapter-1': 1,
  'chapter-2': 2,
  'chapter-3': 3,
  'chapter-4': 4,
};

export function getNextToolUpgrade(state: GameStateV2, tool: ToolKind): UpgradeDef | null {
  const currentTier = state.toolTiers[tool];
  return TOOL_UPGRADES.find((u) => u.tool === tool && u.tier === currentTier + 1) ?? null;
}

export function getToolHitsReduction(state: GameStateV2, tool: ToolKind): number {
  const currentTier = state.toolTiers[tool];
  const def = TOOL_UPGRADES.find((u) => u.tool === tool && u.tier === currentTier);
  return def?.hitsReduction ?? 0;
}

export function canUpgradeTool(
  state: GameStateV2,
  tool: ToolKind,
): {
  ok: boolean;
  upgrade?: UpgradeDef;
  reason?: 'max_tier' | 'chapter_locked' | 'insufficient_items';
} {
  const next = getNextToolUpgrade(state, tool);
  if (!next) return { ok: false, reason: 'max_tier' };
  if (next.requiresChapter && CHAPTER_ORDER[next.requiresChapter] > CHAPTER_ORDER[state.chapter]) {
    return { ok: false, upgrade: next, reason: 'chapter_locked' };
  }
  if (!hasItems(state, next.costs)) {
    return { ok: false, upgrade: next, reason: 'insufficient_items' };
  }
  return { ok: true, upgrade: next };
}

export function applyToolUpgrade(
  state: GameStateV2,
  tool: ToolKind,
  bus?: CoreEventBus,
): { ok: boolean; upgrade?: UpgradeDef; reason?: string } {
  const check = canUpgradeTool(state, tool);
  if (!check.ok || !check.upgrade) {
    return { ok: false, upgrade: check.upgrade, reason: check.reason };
  }
  const tx = applyTransaction(state, check.upgrade.costs, [], bus);
  if (!tx.ok) return { ok: false, upgrade: check.upgrade, reason: tx.reason };

  state.toolTiers[tool] = check.upgrade.tier;
  state.questStats.upgradesCompleted += 1;
  return { ok: true, upgrade: check.upgrade };
}
