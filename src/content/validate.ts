import { CODEX_ENTRIES, CODEX_MAP } from './codex';
import { ECO_FACTS } from './ecoFacts';
import { ITEMS } from './items';
import { MINIGAMES } from './minigames';
import { QUESTS, QUEST_MAP } from './quests';
import { RECIPES, RECIPE_MAP } from './recipes';
import { RESIDENTS } from './residents';
import { TRADE_OFFERS } from './trades';
import { TOOL_UPGRADES } from './upgrades';
import { ZONES } from './zones';

export interface ValidationIssue {
  level: 'error' | 'warning';
  message: string;
}

export function validateContent(): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  // 1. Codex entries >= 30 and every entry has credible source + https URL
  if (CODEX_ENTRIES.length < 30) {
    issues.push({
      level: 'error',
      message: `Expected at least 30 Codex entries, found ${CODEX_ENTRIES.length}.`,
    });
  }

  const codexIds = new Set<string>();
  for (const entry of CODEX_ENTRIES) {
    if (codexIds.has(entry.id)) {
      issues.push({ level: 'error', message: `Duplicate Codex id: ${entry.id}` });
    }
    codexIds.add(entry.id);
    if (!entry.sourceTitle.trim() || !entry.sourceUrl.startsWith('https://')) {
      issues.push({
        level: 'error',
        message: `Codex entry ${entry.id} is missing a verifiable sourceTitle or https sourceUrl.`,
      });
    }
  }

  // 2. Eco Facts >= 20 and point to valid Codex entries
  if (ECO_FACTS.length < 20) {
    issues.push({
      level: 'error',
      message: `Expected at least 20 Eco Facts, found ${ECO_FACTS.length}.`,
    });
  }
  const factIds = new Set<string>();
  for (const fact of ECO_FACTS) {
    if (factIds.has(fact.id)) {
      issues.push({ level: 'error', message: `Duplicate EcoFact id: ${fact.id}` });
    }
    factIds.add(fact.id);
    if (!CODEX_MAP[fact.codexId]) {
      issues.push({
        level: 'error',
        message: `EcoFact ${fact.id} references unknown codexId ${fact.codexId}.`,
      });
    }
  }

  // 3. Recipes reference valid items & stations
  const recipeIds = new Set<string>();
  for (const r of RECIPES) {
    if (recipeIds.has(r.id)) {
      issues.push({ level: 'error', message: `Duplicate recipe id: ${r.id}` });
    }
    recipeIds.add(r.id);
    if (!ITEMS[r.output.itemId]) {
      issues.push({
        level: 'error',
        message: `Recipe ${r.id} outputs unknown item ${r.output.itemId}.`,
      });
    }
    for (const inp of r.inputs) {
      if (!ITEMS[inp.itemId]) {
        issues.push({
          level: 'error',
          message: `Recipe ${r.id} requires unknown item ${inp.itemId}.`,
        });
      }
    }
  }

  // 4. Trades & upgrades reference valid items
  for (const offer of TRADE_OFFERS) {
    if (!ITEMS[offer.giveItemId] || !ITEMS[offer.receiveItemId]) {
      issues.push({ level: 'error', message: `Trade ${offer.id} references unknown item.` });
    }
  }
  for (const up of TOOL_UPGRADES) {
    for (const c of up.costs) {
      if (!ITEMS[c.itemId]) {
        issues.push({
          level: 'error',
          message: `Upgrade ${up.id} references unknown item ${c.itemId}.`,
        });
      }
    }
  }

  // 5. All 10 minigames configured and reference valid zones/items
  const minigameList = Object.values(MINIGAMES);
  if (minigameList.length !== 10) {
    issues.push({ level: 'error', message: `Expected 10 minigames, got ${minigameList.length}.` });
  }
  for (const mg of minigameList) {
    if (!ZONES[mg.zoneId]) {
      issues.push({
        level: 'error',
        message: `Minigame ${mg.id} references unknown zone ${mg.zoneId}.`,
      });
    }
    if (mg.penaltyItemId && !ITEMS[mg.penaltyItemId]) {
      issues.push({
        level: 'error',
        message: `Minigame ${mg.id} penaltyItemId ${mg.penaltyItemId} unknown.`,
      });
    }
    if (mg.replayReward && !ITEMS[mg.replayReward.itemId]) {
      issues.push({ level: 'error', message: `Minigame ${mg.id} replayReward item unknown.` });
    }
  }

  // 6. Quests: 22 main + 8 distinct-resident side quests
  const mainQuests = QUESTS.filter((q) => q.kind === 'main');
  const sideQuests = QUESTS.filter((q) => q.kind === 'side');
  if (mainQuests.length !== 22) {
    issues.push({
      level: 'error',
      message: `Expected 22 main quests, found ${mainQuests.length}.`,
    });
  }
  if (sideQuests.length !== 8) {
    issues.push({ level: 'error', message: `Expected 8 side quests, found ${sideQuests.length}.` });
  }

  const sideGivers = new Set<string>();
  const questIds = new Set<string>();
  for (const q of QUESTS) {
    if (questIds.has(q.id)) {
      issues.push({ level: 'error', message: `Duplicate quest id: ${q.id}` });
    }
    questIds.add(q.id);
    if (!RESIDENTS[q.giver]) {
      issues.push({ level: 'error', message: `Quest ${q.id} unknown giver ${q.giver}.` });
    }
    if (q.kind === 'side') {
      if (q.giver === 'narrator') {
        issues.push({ level: 'error', message: `Side quest ${q.id} cannot belong to narrator.` });
      }
      if (sideGivers.has(q.giver)) {
        issues.push({ level: 'error', message: `Duplicate side quest for resident ${q.giver}.` });
      }
      sideGivers.add(q.giver);
    }
    for (const pre of q.prerequisites) {
      if (!QUEST_MAP[pre]) {
        issues.push({ level: 'error', message: `Quest ${q.id} has unknown prerequisite ${pre}.` });
      }
    }
    for (const obj of q.objectives) {
      if (obj.type === 'collect' && !ITEMS[obj.itemId]) {
        issues.push({
          level: 'error',
          message: `Quest ${q.id} objective item ${obj.itemId} unknown.`,
        });
      }
      if (obj.type === 'craft' && !RECIPE_MAP[obj.recipeId]) {
        issues.push({
          level: 'error',
          message: `Quest ${q.id} objective recipe ${obj.recipeId} unknown.`,
        });
      }
      if (obj.type === 'minigame' && !MINIGAMES[obj.minigameId]) {
        issues.push({
          level: 'error',
          message: `Quest ${q.id} objective minigame ${obj.minigameId} unknown.`,
        });
      }
      if (obj.type === 'visit' && !ZONES[obj.zoneId]) {
        issues.push({
          level: 'error',
          message: `Quest ${q.id} objective zone ${obj.zoneId} unknown.`,
        });
      }
    }
    for (const rId of q.reward.unlockRecipes ?? []) {
      if (!RECIPE_MAP[rId]) {
        issues.push({ level: 'error', message: `Quest ${q.id} reward recipe ${rId} unknown.` });
      }
    }
    for (const cId of q.reward.unlockCodex ?? []) {
      if (!CODEX_MAP[cId]) {
        issues.push({ level: 'error', message: `Quest ${q.id} reward codex ${cId} unknown.` });
      }
    }
    for (const item of q.reward.items ?? []) {
      if (!ITEMS[item.itemId]) {
        issues.push({
          level: 'error',
          message: `Quest ${q.id} reward item ${item.itemId} unknown.`,
        });
      }
    }
  }

  // 7. Zone doors and nodes reference valid zones and items
  for (const zone of Object.values(ZONES)) {
    for (const door of zone.doors) {
      if (!ZONES[door.toZone]) {
        issues.push({
          level: 'error',
          message: `Zone ${zone.id} door ${door.id} -> unknown zone ${door.toZone}.`,
        });
      }
      if (door.requiresQuest && !QUEST_MAP[door.requiresQuest]) {
        issues.push({
          level: 'error',
          message: `Door ${door.id} requires unknown quest ${door.requiresQuest}.`,
        });
      }
      if (door.requiresItem && !ITEMS[door.requiresItem]) {
        issues.push({
          level: 'error',
          message: `Door ${door.id} requires unknown item ${door.requiresItem}.`,
        });
      }
    }
    for (const node of zone.nodes) {
      if (!ITEMS[node.itemId]) {
        issues.push({
          level: 'error',
          message: `Zone ${zone.id} node ${node.id} has unknown item ${node.itemId}.`,
        });
      }
    }
  }

  return issues;
}
