import { describe, expect, it } from 'vitest';
import { checkCraft } from '../src/core/Crafting';
import { GameSession } from '../src/core/GameSession';
import { createNewGameState } from '../src/core/GameState';
import { addItem, countItem } from '../src/core/Inventory';
import { acceptSideQuest, getAvailableSideQuestsFor } from '../src/core/QuestEngine';
import {
  addPhotoMeta,
  findBeforeAfterSuggestions,
  MAX_JOURNAL_PHOTOS,
} from '../src/core/JournalSystem';
import { determineEnding, getFourRegionAverage } from '../src/core/PollutionSystem';
import {
  claimRecoverableSapling,
  fellMatureTree,
  plantSaplingOnPlot,
  tickReforestation,
  TREE_MATURE_MS,
} from '../src/core/ReforestationSystem';
import { parseAndMigrateSave } from '../src/core/SaveSystem';
import { remapKeyBinding } from '../src/core/SettingsSystem';

describe('progression, reforestation, endings, journal, and saves', () => {
  it('determines exact ending tiers at boundary values', () => {
    expect(determineEnding(20)).toBe('dawn_of_harmony');
    expect(determineEnding(20.1)).toBe('fragile_peace');
    expect(determineEnding(50)).toBe('fragile_peace');
    expect(determineEnding(50.1)).toBe('long_road_ahead');

    const state = createNewGameState();
    state.meters = { 'chapter-1': 10, 'chapter-2': 20, 'chapter-3': 30, 'chapter-4': 20 };
    expect(getFourRegionAverage(state)).toBe(20);
    expect(determineEnding(getFourRegionAverage(state))).toBe('dawn_of_harmony');
  });

  it('grows planted saplings over 45s while exploring and prevents sapling softlocks', () => {
    const state = createNewGameState();
    const felled = fellMatureTree(state, 'tplot_0');
    expect(felled.ok).toBe(true);
    expect(countItem(state, 'sapling')).toBe(1);

    const planted = plantSaplingOnPlot(state, 'tplot_0', 1000);
    expect(planted.ok).toBe(true);
    expect(state.treePlots.tplot_0.stage).toBe('sapling');

    tickReforestation(state, 25000);
    expect(state.treePlots.tplot_0.stage).toBe('young');

    tickReforestation(state, TREE_MATURE_MS - 25000);
    expect(state.treePlots.tplot_0.stage).toBe('mature');

    // Recovery when sapling stock is zero
    expect(claimRecoverableSapling(state)).toBe(true);
    expect(countItem(state, 'sapling')).toBe(1);
  });

  it('migrates v1 saves and preserves corrupt save raw backup', () => {
    const legacy = JSON.stringify({
      version: 1,
      area: 'forest',
      playerX: 210,
      wood: 9,
      stone: 4,
      saplings: 2,
      quest: 'trade-with-fenn',
      nodeHits: {},
      depletedNodes: [],
      crafted: [],
      introSeen: true,
    });

    const migrated = parseAndMigrateSave(legacy);
    expect(migrated.status).toBe('ok');
    if (migrated.status === 'ok') {
      expect(migrated.migratedFrom).toBe(1);
      expect(migrated.state.zone).toBe('forest');
      expect(countItem(migrated.state, 'wood')).toBe(9);
      expect(migrated.state.quests.q1_1_place_to_begin?.status).toBe('completed');
    }

    const corrupt = parseAndMigrateSave('{broken');
    expect(corrupt.status).toBe('corrupt');
  });

  it('caps Journal photos at 20 and suggests before/after pairs', () => {
    const state = createNewGameState();
    for (let i = 0; i < MAX_JOURNAL_PHOTOS; i++) {
      const res = addPhotoMeta(state, {
        id: `p_${i}`,
        zoneId: 'forest',
        chapter: 'chapter-2',
        meterAtCapture: i === 0 ? 80 : 30,
      });
      expect(res.ok).toBe(true);
    }
    const overflow = addPhotoMeta(state, {
      id: 'p_extra',
      zoneId: 'forest',
      chapter: 'chapter-2',
      meterAtCapture: 25,
    });
    expect(overflow.ok).toBe(false);
    expect(overflow.reason).toBe('journal_full');
    expect(findBeforeAfterSuggestions(state)).toHaveLength(1);
  });

  it('swaps conflicting key bindings and runs quest chain via GameSession', () => {
    const session = new GameSession();
    const swapped = remapKeyBinding(session.state.settings, 'INTERACT', 'J', true);
    expect(swapped.ok).toBe(true);
    expect(swapped.swappedWith).toBe('PRIMARY');
    expect(session.state.settings.keyBindings.INTERACT).toBe('J');
    expect(session.state.settings.keyBindings.PRIMARY).toBe('E');

    // Prologue talk to Willa starts 1.1
    session.talkResident('willa');
    expect(session.state.quests.q0_light_in_haze?.status).toBe('completed');
    expect(session.state.quests.q1_1_place_to_begin?.status).toBe('active');

    addItem(session.state, 'wood', 8, session.bus);
    addItem(session.state, 'stone', 4, session.bus);
    session.talkResident('willa');
    expect(session.state.quests.q1_1_place_to_begin?.status).toBe('completed');
    expect(session.state.quests.q1_2_fair_exchange?.status).toBe('active');
  });

  it('requires explicit side quest acceptance when autoAcceptSideQuests is false and validates furnace crafting', () => {
    const session = new GameSession();
    // Complete q1_2 so Willa has an available side quest (sq_willa_pages)
    session.state.quests.q0_light_in_haze = { status: 'completed', counts: { 0: 1 } };
    session.state.quests.q1_1_place_to_begin = {
      status: 'completed',
      counts: { 0: 8, 1: 4, 2: 1 },
    };
    session.state.quests.q1_2_fair_exchange = { status: 'completed', counts: { 0: 1 } };
    session.state.quests.q1_8_village_lights_again = { status: 'completed', counts: { 0: 1 } };

    session.talkResident('willa', false);
    expect(session.state.quests.sq_willa_pages).toBeUndefined();
    const offers = getAvailableSideQuestsFor(session.state, 'willa');
    expect(offers.some((q) => q.id === 'sq_willa_pages')).toBe(true);
    expect(acceptSideQuest(session.state, 'sq_willa_pages', session.bus)).toBe(true);
    expect(session.state.quests.sq_willa_pages?.status).toBe('active');

    // Furnace checkCraft validates ingredients and Ember Hand before launching minigame
    session.state.unlockedRecipes.push('smelt_copper', 'refine_silicon');
    expect(checkCraft(session.state, 'smelt_copper', 'furnace')).toMatchObject({
      ok: false,
      reason: 'missing_ingredients',
    });
    expect(checkCraft(session.state, 'refine_silicon', 'furnace')).toMatchObject({
      ok: false,
      reason: 'missing_ember_hand',
    });
  });
});
