import { describe, expect, it } from 'vitest';
import { checkCraft, executeCraft } from '../src/core/Crafting';
import { createNewGameState, TOTAL_SLOTS } from '../src/core/GameState';
import { addItem, applyTransaction, countItem, removeItem, swapSlots } from '../src/core/Inventory';

describe('inventory and crafting', () => {
  it('enforces 40 total slots and 99 stack cap', () => {
    const state = createNewGameState();
    expect(state.slots).toHaveLength(TOTAL_SLOTS);
    expect(state.slots[0]?.itemId).toBe('axe');
    expect(state.slots[1]?.itemId).toBe('pickaxe');

    const res1 = addItem(state, 'wood', 150);
    expect(res1.ok).toBe(true);
    expect(countItem(state, 'wood')).toBe(150);

    // Fill remaining slots with stone
    const huge = addItem(state, 'stone', 40 * 99);
    expect(huge.ok).toBe(false);
    expect(huge.reason).toBe('bag_full');
  });

  it('keeps inventory unchanged when atomic transaction fails', () => {
    const state = createNewGameState();
    addItem(state, 'wood', 5);
    const tx = applyTransaction(state, [{ itemId: 'wood', qty: 6 }], [{ itemId: 'stone', qty: 2 }]);
    expect(tx.ok).toBe(false);
    expect(countItem(state, 'wood')).toBe(5);
    expect(countItem(state, 'stone')).toBe(0);
  });

  it('swaps and merges matching stacks cleanly', () => {
    const state = createNewGameState();
    addItem(state, 'wood', 10);
    state.slots[5] = { itemId: 'wood', qty: 5 };
    expect(swapSlots(state, 2, 5)).toBe(true);
    expect(state.slots[5]?.qty).toBe(15);
    expect(state.slots[2]).toBeNull();
  });

  it('requires correct station, unlocked recipe, and Ember Hand where specified', () => {
    const state = createNewGameState();
    addItem(state, 'wood', 3);
    addItem(state, 'stone', 2);

    const wrongStation = checkCraft(state, 'sturdy_axe', 'furnace');
    expect(wrongStation.ok).toBe(false);
    expect(wrongStation.reason).toBe('wrong_station');

    const crafted = executeCraft(state, 'sturdy_axe', 'workbench');
    expect(crafted.ok).toBe(true);
    expect(countItem(state, 'wood')).toBe(0);
    expect(countItem(state, 'stone')).toBe(0);

    state.unlockedRecipes.push('refine_silicon');
    addItem(state, 'quartz', 2);
    addItem(state, 'coal', 1);
    const noEmber = executeCraft(state, 'refine_silicon', 'furnace');
    expect(noEmber.ok).toBe(false);
    expect(noEmber.reason).toBe('missing_ember_hand');

    state.emberHand = true;
    const withBonus = executeCraft(state, 'refine_silicon', 'furnace', 1.5);
    expect(withBonus.ok).toBe(true);
    expect(withBonus.producedQty).toBe(3);
    expect(removeItem(state, 'silicon', 3)).toBe(true);
  });
});
