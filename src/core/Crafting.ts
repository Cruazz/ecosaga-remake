import { RECIPE_MAP } from '../content/recipes';
import type { RecipeDef, StationId } from '../content/types';
import type { CoreEventBus } from './Events';
import type { GameStateV2 } from './GameState';
import { applyTransaction, countItem, hasItems } from './Inventory';

export interface CraftCheckResult {
  ok: boolean;
  reason?:
    | 'unknown_recipe'
    | 'locked_recipe'
    | 'wrong_station'
    | 'missing_ember_hand'
    | 'missing_ingredients'
    | 'bag_full';
  missingIngredients: Array<{ itemId: string; needed: number; owned: number }>;
}

export function checkCraft(
  state: GameStateV2,
  recipeId: string,
  nearbyStation: StationId | null,
): CraftCheckResult {
  const recipe = RECIPE_MAP[recipeId];
  if (!recipe) {
    return { ok: false, reason: 'unknown_recipe', missingIngredients: [] };
  }
  if (!state.unlockedRecipes.includes(recipeId)) {
    return { ok: false, reason: 'locked_recipe', missingIngredients: [] };
  }
  if (nearbyStation !== recipe.station) {
    return { ok: false, reason: 'wrong_station', missingIngredients: [] };
  }
  if (recipe.requiresEmberHand && !state.emberHand) {
    return { ok: false, reason: 'missing_ember_hand', missingIngredients: [] };
  }
  const missing = recipe.inputs
    .map((inp) => ({
      itemId: inp.itemId,
      needed: inp.qty,
      owned: countItem(state, inp.itemId),
    }))
    .filter((m) => m.owned < m.needed);

  if (missing.length > 0 || !hasItems(state, recipe.inputs)) {
    return { ok: false, reason: 'missing_ingredients', missingIngredients: missing };
  }
  return { ok: true, missingIngredients: [] };
}

export function executeCraft(
  state: GameStateV2,
  recipeId: string,
  nearbyStation: StationId | null,
  bonusMultiplier = 1,
  bus?: CoreEventBus,
): { ok: boolean; recipe?: RecipeDef; producedQty: number; reason?: CraftCheckResult['reason'] } {
  const check = checkCraft(state, recipeId, nearbyStation);
  if (!check.ok) {
    return { ok: false, producedQty: 0, reason: check.reason };
  }
  const recipe = RECIPE_MAP[recipeId];
  const mult = Math.max(1, Math.min(1.5, bonusMultiplier));
  const producedQty = Math.max(recipe.output.qty, Math.round(recipe.output.qty * mult));

  const tx = applyTransaction(
    state,
    recipe.inputs,
    [{ itemId: recipe.output.itemId, qty: producedQty }],
    bus,
  );
  if (!tx.ok) {
    return { ok: false, producedQty: 0, reason: 'bag_full' };
  }
  return { ok: true, recipe, producedQty };
}
