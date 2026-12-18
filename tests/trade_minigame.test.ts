import { describe, expect, it } from 'vitest';
import { createNewGameState } from '../src/core/GameState';
import { addItem, countItem } from '../src/core/Inventory';
import {
  applyMinigameResult,
  computeBoundedPenalty,
  getRetryCooldownRemainingMs,
  isAssistAvailable,
  RETRY_COOLDOWN_MS,
} from '../src/core/MinigameResultSystem';
import { executeTrade } from '../src/core/TradeSystem';
import { applyToolUpgrade, getToolHitsReduction } from '../src/core/UpgradeSystem';

describe('trades, upgrades, and minigame penalties', () => {
  it('executes Fenn trades atomically and respects chapter gating', () => {
    const state = createNewGameState();
    addItem(state, 'wood', 5);
    const ok = executeTrade(state, 'trade_wood_to_stone');
    expect(ok.ok).toBe(true);
    expect(countItem(state, 'wood')).toBe(0);
    expect(countItem(state, 'stone')).toBe(2);

    const locked = executeTrade(state, 'trade_wood_to_sapling');
    expect(locked.ok).toBe(false);
    expect(locked.reason).toBe('locked');
  });

  it('upgrades tools via Brann and reduces hits needed', () => {
    const state = createNewGameState();
    addItem(state, 'copper_ingot', 3);
    addItem(state, 'wood', 4);
    expect(getToolHitsReduction(state, 'axe')).toBe(0);

    const up = applyToolUpgrade(state, 'axe');
    expect(up.ok).toBe(true);
    expect(state.toolTiers.axe).toBe(2);
    expect(getToolHitsReduction(state, 'axe')).toBe(1);
  });

  it('computes bounded 25% penalty with min 1 and never goes negative', () => {
    expect(computeBoundedPenalty(0)).toBe(0);
    expect(computeBoundedPenalty(1)).toBe(1);
    expect(computeBoundedPenalty(3)).toBe(1);
    expect(computeBoundedPenalty(8)).toBe(2);
    expect(computeBoundedPenalty(11)).toBe(2);
    expect(computeBoundedPenalty(12)).toBe(3);
  });

  it('tracks cooldown and unlocks Easy/Skip after 3 consecutive failures', () => {
    const state = createNewGameState();
    addItem(state, 'copper_ore', 5);

    const f1 = applyMinigameResult(state, { id: 'smog_parry', outcome: 'lose' }, 1000);
    expect(f1.lostQty).toBe(1); // floor(5 * 0.25) = 1
    expect(f1.easyOrSkipUnlocked).toBe(false);
    expect(getRetryCooldownRemainingMs(state, 'smog_parry', 5000)).toBe(6000);
    expect(RETRY_COOLDOWN_MS).toBe(10000);

    applyMinigameResult(state, { id: 'smog_parry', outcome: 'lose' }, 12000);
    const f3 = applyMinigameResult(state, { id: 'smog_parry', outcome: 'lose' }, 25000);
    expect(f3.easyOrSkipUnlocked).toBe(true);
    expect(isAssistAvailable(state, 'smog_parry')).toBe(true);

    // Replay rewards are capped after first win
    applyMinigameResult(state, { id: 'smog_parry', outcome: 'win' }, 40000);
    const r1 = applyMinigameResult(state, { id: 'smog_parry', outcome: 'win' }, 50000);
    const r2 = applyMinigameResult(state, { id: 'smog_parry', outcome: 'win' }, 60000);
    const r3 = applyMinigameResult(state, { id: 'smog_parry', outcome: 'win' }, 70000);
    expect(r1.rewardQty).toBe(1);
    expect(r2.rewardQty).toBe(1);
    expect(r3.rewardQty).toBe(0);
  });
});
