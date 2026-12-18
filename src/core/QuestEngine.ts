import { QUESTS, QUEST_MAP } from '../content/quests';
import type { ChapterId, QuestDef, QuestObjective, ResidentId, ZoneId } from '../content/types';
import { unlockCodexEntry } from './CodexSystem';
import type { CoreEventBus } from './Events';
import type { GameStateV2, QuestProgressRecord } from './GameState';
import { addItem, countItem } from './Inventory';
import { adjustChapterMeter } from './PollutionSystem';

const CHAPTER_PROGRESSION: Record<string, ChapterId> = {
  q1_8_village_lights_again: 'chapter-2',
  q2_5_forest_has_company: 'chapter-3',
  q3_4_clear_water_careful_steps: 'chapter-4',
};

const CHAPTER_ORDER: Record<ChapterId, number> = {
  'chapter-1': 1,
  'chapter-2': 2,
  'chapter-3': 3,
  'chapter-4': 4,
};

export function isQuestPrerequisitesMet(state: GameStateV2, quest: QuestDef): boolean {
  return quest.prerequisites.every((id) => state.quests[id]?.status === 'completed');
}

export function getActiveMainQuest(state: GameStateV2): QuestDef | null {
  for (const q of QUESTS) {
    if (q.kind === 'main' && state.quests[q.id]?.status === 'active') {
      return q;
    }
  }
  return null;
}

export function getAvailableSideQuestsFor(state: GameStateV2, residentId: ResidentId): QuestDef[] {
  return QUESTS.filter(
    (q) =>
      q.kind === 'side' &&
      q.giver === residentId &&
      !state.quests[q.id] &&
      isQuestPrerequisitesMet(state, q),
  );
}

export function acceptSideQuest(state: GameStateV2, questId: string, bus?: CoreEventBus): boolean {
  const quest = QUEST_MAP[questId];
  if (!quest || quest.kind !== 'side' || state.quests[questId]) return false;
  if (!isQuestPrerequisitesMet(state, quest)) return false;
  state.quests[questId] = { status: 'active', counts: {} };
  bus?.emit('quest:updated', { questId, status: 'started' });
  syncQuests(state, bus);
  return true;
}

export function getObjectiveProgress(
  state: GameStateV2,
  quest: QuestDef,
  idx: number,
  obj: QuestObjective,
): { current: number; target: number; done: boolean } {
  const rec = state.quests[quest.id];
  const savedCount = rec?.counts[idx] ?? 0;

  switch (obj.type) {
    case 'talk': {
      const val = savedCount >= 1 ? 1 : 0;
      return { current: val, target: 1, done: val >= 1 };
    }
    case 'visit': {
      const visited = state.questStats.visitedZones.includes(obj.zoneId) || savedCount >= 1 ? 1 : 0;
      return { current: visited, target: 1, done: visited >= 1 };
    }
    case 'collect': {
      const owned = Math.max(savedCount, countItem(state, obj.itemId));
      return { current: Math.min(owned, obj.qty), target: obj.qty, done: owned >= obj.qty };
    }
    case 'craft': {
      return {
        current: Math.min(savedCount, obj.qty),
        target: obj.qty,
        done: savedCount >= obj.qty,
      };
    }
    case 'trade': {
      return {
        current: Math.min(savedCount, obj.count),
        target: obj.count,
        done: savedCount >= obj.count,
      };
    }
    case 'upgrade': {
      return {
        current: Math.min(savedCount, obj.count),
        target: obj.count,
        done: savedCount >= obj.count,
      };
    }
    case 'minigame': {
      const mg = state.minigames[obj.minigameId];
      const cleared = savedCount >= 1 || (mg ? mg.wins > 0 || mg.skipped : false) ? 1 : 0;
      return { current: cleared, target: 1, done: cleared >= 1 };
    }
    case 'plant': {
      return {
        current: Math.min(savedCount, obj.count),
        target: obj.count,
        done: savedCount >= obj.count,
      };
    }
    case 'greenhouse': {
      return {
        current: Math.min(savedCount, obj.count),
        target: obj.count,
        done: savedCount >= obj.count,
      };
    }
    case 'meterBelow': {
      const meter = state.meters[obj.chapter];
      const done = meter < obj.threshold;
      return { current: meter, target: obj.threshold, done };
    }
    case 'photo': {
      const count = Math.max(savedCount, state.questStats.photoTags[obj.targetTag] ?? 0);
      return { current: Math.min(count, obj.count), target: obj.count, done: count >= obj.count };
    }
    case 'place': {
      const placed =
        state.questStats.placedTargets.includes(obj.targetId) || savedCount >= 1 ? 1 : 0;
      return { current: placed, target: 1, done: placed >= 1 };
    }
  }
}

function completeQuest(state: GameStateV2, quest: QuestDef, bus?: CoreEventBus): void {
  const rec = state.quests[quest.id];
  if (!rec || rec.status === 'completed') return;
  rec.status = 'completed';

  for (const rId of quest.reward.unlockRecipes ?? []) {
    if (!state.unlockedRecipes.includes(rId)) state.unlockedRecipes.push(rId);
  }
  for (const zId of quest.reward.unlockZones ?? []) {
    if (!state.unlockedZones.includes(zId)) state.unlockedZones.push(zId);
  }
  for (const cId of quest.reward.unlockCodex ?? []) {
    unlockCodexEntry(state, cId, bus);
  }
  for (const item of quest.reward.items ?? []) {
    addItem(state, item.itemId, item.qty, bus);
  }
  if (quest.reward.emberHand) {
    state.emberHand = true;
  }
  if (quest.reward.meterDelta) {
    adjustChapterMeter(state, quest.reward.meterDelta.chapter, quest.reward.meterDelta.delta, bus);
  }

  const nextChapter = CHAPTER_PROGRESSION[quest.id];
  if (nextChapter && CHAPTER_ORDER[nextChapter] > CHAPTER_ORDER[state.chapter]) {
    state.chapter = nextChapter;
  }

  bus?.emit('quest:updated', { questId: quest.id, status: 'completed' });

  // Auto-activate next main quest(s) whose prerequisites are satisfied.
  for (const next of QUESTS) {
    if (next.kind === 'main' && !state.quests[next.id] && isQuestPrerequisitesMet(state, next)) {
      state.quests[next.id] = { status: 'active', counts: {} };
      bus?.emit('quest:updated', { questId: next.id, status: 'started' });
    }
  }
}

export function syncQuests(state: GameStateV2, bus?: CoreEventBus): string[] {
  const newlyCompleted: string[] = [];
  let changed = true;
  while (changed) {
    changed = false;
    for (const q of QUESTS) {
      const rec: QuestProgressRecord | undefined = state.quests[q.id];
      if (!rec || rec.status !== 'active') continue;
      const allDone = q.objectives.every(
        (obj, idx) => getObjectiveProgress(state, q, idx, obj).done,
      );
      if (allDone) {
        completeQuest(state, q, bus);
        newlyCompleted.push(q.id);
        changed = true;
      }
    }
  }
  return newlyCompleted;
}

export function recordQuestEvent(
  state: GameStateV2,
  event:
    | { type: 'talk'; residentId: ResidentId }
    | { type: 'visit'; zoneId: ZoneId }
    | { type: 'collect'; itemId: string; qty: number }
    | { type: 'craft'; recipeId: string; isRecycled?: boolean }
    | { type: 'trade' }
    | { type: 'upgrade' }
    | { type: 'minigame'; minigameId: string }
    | { type: 'plant' }
    | { type: 'greenhouse' }
    | { type: 'photo'; tag: string }
    | { type: 'place'; targetId: string },
  bus?: CoreEventBus,
): string[] {
  if (event.type === 'visit' && !state.questStats.visitedZones.includes(event.zoneId)) {
    state.questStats.visitedZones.push(event.zoneId);
  }
  if (event.type === 'talk' && !state.questStats.talkedResidents.includes(event.residentId)) {
    state.questStats.talkedResidents.push(event.residentId);
  }
  if (event.type === 'place' && !state.questStats.placedTargets.includes(event.targetId)) {
    state.questStats.placedTargets.push(event.targetId);
  }

  for (const q of QUESTS) {
    const rec = state.quests[q.id];
    if (!rec || rec.status !== 'active') continue;

    // For sequential multi-step quests (like collect then talk to Willa),
    // only mark a final 'talk' objective once earlier non-talk objectives are done.
    q.objectives.forEach((obj, idx) => {
      if (obj.type === 'talk' && event.type === 'talk' && obj.residentId === event.residentId) {
        const earlierDone = q.objectives
          .slice(0, idx)
          .every((prev, pIdx) => getObjectiveProgress(state, q, pIdx, prev).done);
        if (earlierDone) rec.counts[idx] = 1;
      } else if (obj.type === 'visit' && event.type === 'visit' && obj.zoneId === event.zoneId) {
        rec.counts[idx] = 1;
      } else if (
        obj.type === 'collect' &&
        event.type === 'collect' &&
        obj.itemId === event.itemId
      ) {
        rec.counts[idx] = Math.max(rec.counts[idx] ?? 0, countItem(state, obj.itemId));
      } else if (obj.type === 'craft' && event.type === 'craft') {
        if (obj.recipeId === event.recipeId || (obj.anyRecycled && event.isRecycled)) {
          rec.counts[idx] = (rec.counts[idx] ?? 0) + 1;
        }
      } else if (obj.type === 'trade' && event.type === 'trade') {
        rec.counts[idx] = (rec.counts[idx] ?? 0) + 1;
      } else if (obj.type === 'upgrade' && event.type === 'upgrade') {
        rec.counts[idx] = (rec.counts[idx] ?? 0) + 1;
      } else if (
        obj.type === 'minigame' &&
        event.type === 'minigame' &&
        obj.minigameId === event.minigameId
      ) {
        rec.counts[idx] = 1;
      } else if (obj.type === 'plant' && event.type === 'plant') {
        rec.counts[idx] = (rec.counts[idx] ?? 0) + 1;
      } else if (obj.type === 'greenhouse' && event.type === 'greenhouse') {
        rec.counts[idx] = (rec.counts[idx] ?? 0) + 1;
      } else if (obj.type === 'photo' && event.type === 'photo' && obj.targetTag === event.tag) {
        rec.counts[idx] = (rec.counts[idx] ?? 0) + 1;
      } else if (
        obj.type === 'place' &&
        event.type === 'place' &&
        obj.targetId === event.targetId
      ) {
        rec.counts[idx] = 1;
      }
    });
  }

  return syncQuests(state, bus);
}

export function getActiveQuestSummary(state: GameStateV2): {
  title: string;
  objectiveText: string;
} {
  const active = getActiveMainQuest(state);
  if (!active) {
    return { title: 'Free Play', objectiveText: 'Explore and restore any remaining areas.' };
  }
  for (let i = 0; i < active.objectives.length; i++) {
    const obj = active.objectives[i];
    const prog = getObjectiveProgress(state, active, i, obj);
    if (!prog.done) {
      const suffix =
        prog.target > 1 && obj.type !== 'meterBelow'
          ? ` (${prog.current}/${prog.target})`
          : obj.type === 'meterBelow'
            ? ` (Now ${prog.current}, goal <${prog.target})`
            : '';
      return {
        title: `Quest ${active.code}: ${active.title}`,
        objectiveText: `${obj.label}${suffix}`,
      };
    }
  }
  return {
    title: `Quest ${active.code}: ${active.title}`,
    objectiveText: active.description,
  };
}
