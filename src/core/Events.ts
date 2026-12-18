import type { ChapterId, MinigameId } from '../content/types';

export interface CoreEventMap {
  'item:changed': { itemId: string; total: number };
  'quest:updated': { questId: string; status: 'started' | 'progressed' | 'completed' };
  'zone:meter-threshold': { chapter: ChapterId; meter: number; threshold: number };
  'codex:unlocked': { codexId: string };
  'eco-fact:triggered': { factId: string; text: string; codexId: string };
  'minigame:result': { minigameId: MinigameId; outcome: 'win' | 'lose' | 'skipped' };
  'tree:updated': { plotId: string; stage: 'felled' | 'sapling' | 'young' | 'mature' };
  'state:saved': { savedAt: string; ok: boolean; error?: string };
}

type Listener<K extends keyof CoreEventMap> = (payload: CoreEventMap[K]) => void;

export class CoreEventBus {
  private listeners = new Map<keyof CoreEventMap, Set<Listener<keyof CoreEventMap>>>();

  on<K extends keyof CoreEventMap>(event: K, fn: Listener<K>): () => void {
    let set = this.listeners.get(event);
    if (!set) {
      set = new Set();
      this.listeners.set(event, set);
    }
    const wrapped = fn as Listener<keyof CoreEventMap>;
    set.add(wrapped);
    return () => {
      set?.delete(wrapped);
    };
  }

  emit<K extends keyof CoreEventMap>(event: K, payload: CoreEventMap[K]): void {
    const set = this.listeners.get(event);
    if (!set) return;
    for (const fn of set) {
      fn(payload);
    }
  }
}
