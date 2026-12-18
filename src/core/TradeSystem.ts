import { TRADE_OFFERS } from '../content/trades';
import type { ChapterId, TradeOfferDef } from '../content/types';
import type { CoreEventBus } from './Events';
import type { GameStateV2 } from './GameState';
import { applyTransaction, countItem } from './Inventory';

const CHAPTER_ORDER: Record<ChapterId, number> = {
  'chapter-1': 1,
  'chapter-2': 2,
  'chapter-3': 3,
  'chapter-4': 4,
};

export function getVisibleTrades(state: GameStateV2): TradeOfferDef[] {
  const currentRank = CHAPTER_ORDER[state.chapter];
  return TRADE_OFFERS.filter((offer) => CHAPTER_ORDER[offer.unlockChapter] <= currentRank);
}

export function executeTrade(
  state: GameStateV2,
  offerId: string,
  bus?: CoreEventBus,
): { ok: boolean; reason?: 'unknown_offer' | 'locked' | 'insufficient_items' | 'bag_full' } {
  const offer = TRADE_OFFERS.find((t) => t.id === offerId);
  if (!offer) return { ok: false, reason: 'unknown_offer' };
  if (CHAPTER_ORDER[offer.unlockChapter] > CHAPTER_ORDER[state.chapter]) {
    return { ok: false, reason: 'locked' };
  }
  if (countItem(state, offer.giveItemId) < offer.giveQty) {
    return { ok: false, reason: 'insufficient_items' };
  }

  const tx = applyTransaction(
    state,
    [{ itemId: offer.giveItemId, qty: offer.giveQty }],
    [{ itemId: offer.receiveItemId, qty: offer.receiveQty }],
    bus,
  );
  if (!tx.ok) return { ok: false, reason: tx.reason };

  state.questStats.tradesCompleted += 1;
  return { ok: true };
}
