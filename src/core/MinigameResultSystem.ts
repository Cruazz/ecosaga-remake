import { MINIGAMES } from '../content/minigames';
import type { MinigameId } from '../content/types';
import type { CoreEventBus } from './Events';
import type { GameStateV2, MinigameProgressState } from './GameState';
import { addItem, countItem, removeItem } from './Inventory';
import { adjustChapterMeter } from './PollutionSystem';

export const RETRY_COOLDOWN_MS = 10_000;
export const FAILURES_FOR_ASSIST = 3;

export type MinigameOutcome =
  | { id: MinigameId; outcome: 'win'; score?: number }
  | { id: MinigameId; outcome: 'lose' }
  | { id: MinigameId; outcome: 'skipped' };

export interface AppliedMinigameResult {
  outcome: MinigameOutcome['outcome'];
  lostItemId: string | null;
  lostQty: number;
  rewardItemId: string | null;
  rewardQty: number;
  easyOrSkipUnlocked: boolean;
  cooldownMs: number;
}

export function getMinigameProgress(state: GameStateV2, id: MinigameId): MinigameProgressState {
  let rec = state.minigames[id];
  if (!rec) {
    rec = {
      consecutiveFailures: 0,
      cooldownUntilMs: 0,
      wins: 0,
      skipped: false,
      replayRewardsClaimed: 0,
    };
    state.minigames[id] = rec;
  }
  return rec;
}

export function computeBoundedPenalty(stock: number): number {
  if (stock <= 0) return 0;
  return Math.min(stock, Math.max(1, Math.floor(stock * 0.25)));
}

export function getRetryCooldownRemainingMs(
  state: GameStateV2,
  id: MinigameId,
  nowMs: number,
): number {
  const rec = getMinigameProgress(state, id);
  return Math.max(0, rec.cooldownUntilMs - nowMs);
}

export function isAssistAvailable(state: GameStateV2, id: MinigameId): boolean {
  return getMinigameProgress(state, id).consecutiveFailures >= FAILURES_FOR_ASSIST;
}

export function applyMinigameResult(
  state: GameStateV2,
  result: MinigameOutcome,
  nowMs: number,
  bus?: CoreEventBus,
): AppliedMinigameResult {
  const def = MINIGAMES[result.id];
  const rec = getMinigameProgress(state, result.id);

  if (result.outcome === 'lose') {
    rec.consecutiveFailures += 1;
    rec.cooldownUntilMs = nowMs + RETRY_COOLDOWN_MS;
    let lostQty = 0;
    if (def.penaltyItemId) {
      const stock = countItem(state, def.penaltyItemId);
      lostQty = computeBoundedPenalty(stock);
      if (lostQty > 0) {
        removeItem(state, def.penaltyItemId, lostQty, bus);
      }
    }
    bus?.emit('minigame:result', { minigameId: result.id, outcome: 'lose' });
    return {
      outcome: 'lose',
      lostItemId: lostQty > 0 ? def.penaltyItemId : null,
      lostQty,
      rewardItemId: null,
      rewardQty: 0,
      easyOrSkipUnlocked: rec.consecutiveFailures >= FAILURES_FOR_ASSIST,
      cooldownMs: RETRY_COOLDOWN_MS,
    };
  }

  rec.consecutiveFailures = 0;
  rec.cooldownUntilMs = 0;

  if (result.outcome === 'skipped') {
    rec.skipped = true;
    adjustChapterMeter(state, def.chapter, -Math.round(def.meterReduction * 0.6), bus);
    bus?.emit('minigame:result', { minigameId: result.id, outcome: 'skipped' });
    return {
      outcome: 'skipped',
      lostItemId: null,
      lostQty: 0,
      rewardItemId: null,
      rewardQty: 0,
      easyOrSkipUnlocked: false,
      cooldownMs: 0,
    };
  }

  const isFirstWin = rec.wins === 0;
  rec.wins += 1;
  adjustChapterMeter(
    state,
    def.chapter,
    isFirstWin ? -def.meterReduction : -Math.min(3, Math.round(def.meterReduction * 0.2)),
    bus,
  );

  let rewardItemId: string | null = null;
  let rewardQty = 0;
  if (!isFirstWin && def.replayReward && rec.replayRewardsClaimed < def.replayCapPerChapter) {
    const added = addItem(state, def.replayReward.itemId, def.replayReward.qty, bus);
    if (added.added > 0) {
      rec.replayRewardsClaimed += 1;
      rewardItemId = def.replayReward.itemId;
      rewardQty = added.added;
    }
  }

  bus?.emit('minigame:result', { minigameId: result.id, outcome: 'win' });
  return {
    outcome: 'win',
    lostItemId: null,
    lostQty: 0,
    rewardItemId,
    rewardQty,
    easyOrSkipUnlocked: false,
    cooldownMs: 0,
  };
}
