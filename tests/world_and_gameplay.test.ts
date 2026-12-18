import { describe, expect, it } from 'vitest';
import { ZONES } from '../src/content/zones';
import { QUESTS } from '../src/content/quests';
import { GameSession } from '../src/core/GameSession';
import { createNewGameState } from '../src/core/GameState';
import { determineEnding, getFourRegionAverage } from '../src/core/PollutionSystem';
import { acceptSideQuest, getAvailableSideQuestsFor } from '../src/core/QuestEngine';
import { clearSaveForNewGame, loadFromStorage, saveToStorage } from '../src/core/SaveSystem';
import { applyToolUpgrade } from '../src/core/UpgradeSystem';
import { addItem } from '../src/core/Inventory';
import { triggerEcoFactByKey } from '../src/core/CodexSystem';

describe('World transitions, gathering differentiation, and full-game rules', () => {
  it('spawns on the right when exiting through left-edge outdoor doors and grounds playerY', () => {
    const leftOutdoorPairs: Array<[keyof typeof ZONES, string]> = [
      ['village', 'v_to_forest'],
      ['forest', 'forest_to_sanctuary'],
      ['cave', 'cave_to_v'],
      ['coal_mine', 'coal_to_cave'],
      ['quartz_cavern', 'quartz_to_coal'],
      ['recycling_center', 'rec_to_lf'],
      ['water_purifier', 'pur_to_rec'],
      ['coral_nursery', 'coral_to_shore'],
    ];

    for (const [zoneId, doorId] of leftOutdoorPairs) {
      const zone = ZONES[zoneId];
      const door = zone.doors.find((d) => d.id === doorId);
      expect(door).toBeDefined();
      expect(door!.x).toBeLessThan(100);
      const target = ZONES[door!.toZone];
      expect(door!.spawnX).toBeGreaterThan(target.width * 0.6);

      const session = new GameSession(createNewGameState());
      const res = session.visitZone(door!.toZone, door!.spawnX);
      expect(res.ok).toBe(true);
      expect(session.state.playerX).toBe(door!.spawnX);
      expect(session.state.playerY).toBe(target.underwater ? 140 : target.floorY + 2);
    }
  });

  it('differentiates stone, coal, copper, and quartz hit counts and respects pickaxe upgrades', () => {
    const session = new GameSession(createNewGameState());
    session.visitZone('cave', 300);

    // Stone = 2 hits
    const s1 = session.hitNode('cave_stone_1', 1000);
    expect(s1.completed).toBe(false);
    expect(s1.requiredHits).toBe(2);
    const s2 = session.hitNode('cave_stone_1', 1100);
    expect(s2.completed).toBe(true);

    // Copper = 4 hits (more than stone)
    for (let i = 1; i <= 3; i++) {
      const c = session.hitNode('cave_copper_1', 2000 + i * 100);
      expect(c.completed).toBe(false);
      expect(c.requiredHits).toBe(4);
    }
    const c4 = session.hitNode('cave_copper_1', 2500);
    expect(c4.completed).toBe(true);

    // Upgraded pickaxe (tier 2: 3 copper_ingot + 4 stone) reduces hits by 1
    addItem(session.state, 'copper_ingot', 3);
    addItem(session.state, 'stone', 4);
    expect(applyToolUpgrade(session.state, 'pickaxe').ok).toBe(true);
    const cUp = session.hitNode('cave_copper_2', 3000);
    expect(cUp.requiredHits).toBe(3);
  });

  it('supports all 8 optional side quests without gating main progression', () => {
    const session = new GameSession(createNewGameState());
    const sideQuests = QUESTS.filter((q) => q.kind === 'side');
    expect(sideQuests.length).toBe(8);

    // Complete prerequisites and accept side quests explicitly
    for (const q of QUESTS) {
      if (q.kind === 'main') {
        session.state.quests[q.id] = {
          status: 'completed',
          progress: 1,
        };
      }
    }
    for (const sq of sideQuests) {
      const avail = getAvailableSideQuestsFor(session.state, sq.giver);
      expect(avail.some((a) => a.id === sq.id)).toBe(true);
      expect(acceptSideQuest(session.state, sq.id, session.bus)).toBe(true);
      expect(session.state.quests[sq.id]?.status).toBe('active');
    }
  });

  it('evaluates all three ending tiers and unlocks Eco Facts / Codex entries once', () => {
    const state = createNewGameState();
    state.meters = { 'chapter-1': 15, 'chapter-2': 15, 'chapter-3': 18, 'chapter-4': 12 };
    expect(determineEnding(getFourRegionAverage(state))).toBe('dawn_of_harmony');

    state.meters = { 'chapter-1': 35, 'chapter-2': 38, 'chapter-3': 30, 'chapter-4': 35 };
    expect(determineEnding(getFourRegionAverage(state))).toBe('fragile_peace');

    state.meters = { 'chapter-1': 65, 'chapter-2': 55, 'chapter-3': 60, 'chapter-4': 70 };
    expect(determineEnding(getFourRegionAverage(state))).toBe('long_road_ahead');

    const unlocked1 = triggerEcoFactByKey(state, 'gather:stone');
    expect(unlocked1).toBeTruthy();
    const countAfterFirst = state.codexUnlocked.length;
    const unlocked2 = triggerEcoFactByKey(state, 'gather:stone');
    expect(unlocked2).toBeNull();
    expect(state.codexUnlocked.length).toBe(countAfterFirst);
  });

  it('clears active save on New Game confirmation without crashing when storage is empty', () => {
    const store = new Map<string, string>();
    const storage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
      removeItem: (k: string) => void store.delete(k),
    };
    const state = createNewGameState();
    saveToStorage(state, storage);
    expect(loadFromStorage(storage).status).toBe('ok');

    clearSaveForNewGame(storage);
    expect(loadFromStorage(storage).status).toBe('empty');
  });
});
