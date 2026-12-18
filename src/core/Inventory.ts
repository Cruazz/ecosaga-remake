import { ITEMS } from '../content/items';
import { HOTBAR_SLOTS, TOTAL_SLOTS, type GameStateV2, type InventorySlot } from './GameState';
import type { CoreEventBus } from './Events';

export interface InventoryResult {
  ok: boolean;
  added: number;
  remainder: number;
  reason?: 'unknown_item' | 'bag_full' | 'insufficient_items';
}

export function countItem(state: GameStateV2, itemId: string): number {
  let total = 0;
  for (const slot of state.slots) {
    if (slot && slot.itemId === itemId) total += slot.qty;
  }
  return total;
}

export function canFitItem(state: GameStateV2, itemId: string, qty: number): boolean {
  if (qty <= 0) return true;
  const def = ITEMS[itemId];
  if (!def) return false;
  let remaining = qty;

  for (const slot of state.slots) {
    if (slot && slot.itemId === itemId && slot.qty < def.stackCap) {
      remaining -= def.stackCap - slot.qty;
      if (remaining <= 0) return true;
    }
  }
  for (const slot of state.slots) {
    if (!slot) {
      remaining -= def.stackCap;
      if (remaining <= 0) return true;
    }
  }
  return false;
}

export function addItem(
  state: GameStateV2,
  itemId: string,
  qty: number,
  bus?: CoreEventBus,
): InventoryResult {
  const def = ITEMS[itemId];
  if (!def) return { ok: false, added: 0, remainder: qty, reason: 'unknown_item' };
  if (qty <= 0) return { ok: true, added: 0, remainder: 0 };

  let remaining = qty;
  for (let i = 0; i < state.slots.length; i++) {
    const slot = state.slots[i];
    if (slot && slot.itemId === itemId && slot.qty < def.stackCap) {
      const space = def.stackCap - slot.qty;
      const take = Math.min(space, remaining);
      slot.qty += take;
      remaining -= take;
      if (remaining === 0) break;
    }
  }
  if (remaining > 0) {
    for (let i = 0; i < state.slots.length; i++) {
      if (!state.slots[i]) {
        const take = Math.min(def.stackCap, remaining);
        state.slots[i] = { itemId, qty: take };
        remaining -= take;
        if (remaining === 0) break;
      }
    }
  }

  const added = qty - remaining;
  if (added > 0) {
    bus?.emit('item:changed', { itemId, total: countItem(state, itemId) });
  }
  return {
    ok: remaining === 0,
    added,
    remainder: remaining,
    reason: remaining > 0 ? 'bag_full' : undefined,
  };
}

export function removeItem(
  state: GameStateV2,
  itemId: string,
  qty: number,
  bus?: CoreEventBus,
): boolean {
  if (qty <= 0) return true;
  if (countItem(state, itemId) < qty) return false;

  let remaining = qty;
  for (let i = state.slots.length - 1; i >= 0; i--) {
    const slot = state.slots[i];
    if (!slot || slot.itemId !== itemId) continue;
    const take = Math.min(slot.qty, remaining);
    slot.qty -= take;
    remaining -= take;
    if (slot.qty <= 0) state.slots[i] = null;
    if (remaining === 0) break;
  }

  bus?.emit('item:changed', { itemId, total: countItem(state, itemId) });
  return true;
}

export function hasItems(
  state: GameStateV2,
  requirements: Array<{ itemId: string; qty: number }>,
): boolean {
  return requirements.every((req) => countItem(state, req.itemId) >= req.qty);
}

export function applyTransaction(
  state: GameStateV2,
  consume: Array<{ itemId: string; qty: number }>,
  produce: Array<{ itemId: string; qty: number }>,
  bus?: CoreEventBus,
): { ok: boolean; reason?: 'insufficient_items' | 'bag_full' } {
  if (!hasItems(state, consume)) {
    return { ok: false, reason: 'insufficient_items' };
  }

  const snapshot = state.slots.map((s): InventorySlot | null => (s ? { ...s } : null));
  for (const c of consume) {
    removeItem(state, c.itemId, c.qty);
  }
  for (const p of produce) {
    const res = addItem(state, p.itemId, p.qty);
    if (!res.ok) {
      state.slots = snapshot;
      return { ok: false, reason: 'bag_full' };
    }
  }

  if (bus) {
    const touched = new Set([...consume.map((c) => c.itemId), ...produce.map((p) => p.itemId)]);
    for (const itemId of touched) {
      bus.emit('item:changed', { itemId, total: countItem(state, itemId) });
    }
  }
  return { ok: true };
}

export function swapSlots(state: GameStateV2, fromIndex: number, toIndex: number): boolean {
  if (
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= TOTAL_SLOTS ||
    toIndex >= TOTAL_SLOTS ||
    fromIndex === toIndex
  ) {
    return false;
  }
  const a = state.slots[fromIndex];
  const b = state.slots[toIndex];
  if (a && b && a.itemId === b.itemId) {
    const cap = ITEMS[a.itemId]?.stackCap ?? 99;
    const space = cap - b.qty;
    if (space > 0) {
      const moved = Math.min(space, a.qty);
      b.qty += moved;
      a.qty -= moved;
      if (a.qty <= 0) state.slots[fromIndex] = null;
      return true;
    }
  }
  state.slots[fromIndex] = b;
  state.slots[toIndex] = a;
  return true;
}

export function getSelectedHotbarItem(state: GameStateV2): InventorySlot | null {
  const idx = Math.max(0, Math.min(HOTBAR_SLOTS - 1, state.selectedHotbar));
  return state.slots[idx] ?? null;
}
