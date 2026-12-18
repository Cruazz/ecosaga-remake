import { ITEMS } from '../content/items';
import { QUEST_MAP } from '../content/quests';
import type {
  ChapterId,
  EndingId,
  MinigameId,
  ResidentId,
  StationId,
  ZoneId,
} from '../content/types';
import { ZONES } from '../content/zones';
import { triggerEcoFactByKey } from './CodexSystem';
import { executeCraft } from './Crafting';
import { CoreEventBus } from './Events';
import { createNewGameState, type GameStateV2 } from './GameState';
import { addItem, countItem } from './Inventory';
import { addPhotoMeta, deletePhotoMeta } from './JournalSystem';
import {
  applyMinigameResult,
  type AppliedMinigameResult,
  type MinigameOutcome,
} from './MinigameResultSystem';
import { determineEnding, getFourRegionAverage } from './PollutionSystem';
import { acceptSideQuest, getAvailableSideQuestsFor, recordQuestEvent } from './QuestEngine';
import {
  claimRecoverableSapling,
  fellMatureTree,
  plantSaplingOnPlot,
  startGreenhouseBed,
  tickReforestation,
} from './ReforestationSystem';
import { saveToStorage } from './SaveSystem';
import { executeTrade } from './TradeSystem';
import { applyToolUpgrade, getToolHitsReduction } from './UpgradeSystem';

export class GameSession {
  public readonly state: GameStateV2;
  public readonly bus = new CoreEventBus();

  constructor(initialState?: GameStateV2) {
    this.state = initialState ?? createNewGameState();
  }

  save(): { ok: boolean; error?: string } {
    const res = saveToStorage(this.state);
    this.bus.emit('state:saved', {
      savedAt: this.state.savedAt,
      ok: res.ok,
      error: res.error,
    });
    return res;
  }

  visitZone(zoneId: ZoneId, spawnX: number): { ok: boolean; reason?: string } {
    if (!ZONES[zoneId]) return { ok: false, reason: 'unknown_zone' };
    this.state.zone = zoneId;
    this.state.playerX = spawnX;
    this.state.playerY = ZONES[zoneId].underwater ? 140 : ZONES[zoneId].floorY + 2;
    recordQuestEvent(this.state, { type: 'visit', zoneId }, this.bus);
    if (zoneId === 'coral_nursery') {
      triggerEcoFactByKey(this.state, 'visit:coral_nursery', this.bus);
    }
    this.save();
    return { ok: true };
  }

  canPassDoor(doorId: string): { allowed: boolean; reason?: string } {
    const zone = ZONES[this.state.zone];
    const door = zone?.doors.find((d) => d.id === doorId);
    if (!door) return { allowed: false, reason: 'Door not found.' };
    if (door.requiresQuest && this.state.quests[door.requiresQuest]?.status !== 'completed') {
      const q = QUEST_MAP[door.requiresQuest];
      return {
        allowed: false,
        reason: `Complete Quest ${q?.code ?? ''} (${q?.title ?? ''}) first.`,
      };
    }
    if (door.requiresItem && countItem(this.state, door.requiresItem) < 1) {
      const itemName = ITEMS[door.requiresItem]?.name ?? door.requiresItem;
      return { allowed: false, reason: `Requires ${itemName}.` };
    }
    if (door.requiresMeterBelow) {
      const current = this.state.meters[door.requiresMeterBelow.chapter];
      if (current >= door.requiresMeterBelow.threshold) {
        return {
          allowed: false,
          reason: `Lower ${door.requiresMeterBelow.chapter} meter below ${door.requiresMeterBelow.threshold} (now ${current}).`,
        };
      }
    }
    return { allowed: true };
  }

  hitNode(
    nodeId: string,
    nowMs: number,
  ): {
    hit: boolean;
    completed: boolean;
    hits: number;
    requiredHits: number;
    itemId?: string;
    gained: number;
    reason?: 'depleted' | 'bag_full' | 'not_found';
  } {
    const zone = ZONES[this.state.zone];
    const node = zone.nodes.find((n) => n.id === nodeId);
    if (!node)
      return {
        hit: false,
        completed: false,
        hits: 0,
        requiredHits: 1,
        gained: 0,
        reason: 'not_found',
      };

    const respawnAt = this.state.nodeRespawnAt[nodeId] ?? 0;
    if (respawnAt > nowMs || respawnAt === -1) {
      return {
        hit: false,
        completed: false,
        hits: 0,
        requiredHits: node.hits,
        gained: 0,
        reason: 'depleted',
      };
    }

    const tool =
      node.kind === 'wood'
        ? 'axe'
        : node.kind === 'stone' ||
            node.kind === 'copper' ||
            node.kind === 'coal' ||
            node.kind === 'quartz'
          ? 'pickaxe'
          : null;
    const reduction = tool ? getToolHitsReduction(this.state, tool) : 0;
    const requiredHits = Math.max(1, node.hits - reduction);

    const hits = (this.state.nodeHits[nodeId] ?? 0) + 1;
    this.state.nodeHits[nodeId] = hits;
    if (hits < requiredHits) {
      return { hit: true, completed: false, hits, requiredHits, gained: 0 };
    }

    const added = addItem(this.state, node.itemId, node.amount, this.bus);
    if (!added.ok && added.added === 0) {
      this.state.nodeHits[nodeId] = requiredHits - 1;
      return {
        hit: true,
        completed: false,
        hits: requiredHits - 1,
        requiredHits,
        gained: 0,
        reason: 'bag_full',
      };
    }

    this.state.nodeHits[nodeId] = 0;
    this.state.nodeRespawnAt[nodeId] =
      node.respawnSeconds === 0 ? -1 : nowMs + (node.respawnSeconds ?? 18) * 1000;

    recordQuestEvent(
      this.state,
      { type: 'collect', itemId: node.itemId, qty: added.added },
      this.bus,
    );
    triggerEcoFactByKey(this.state, `gather:${node.itemId}`, this.bus);
    this.save();

    return {
      hit: true,
      completed: true,
      hits: requiredHits,
      requiredHits,
      itemId: node.itemId,
      gained: added.added,
    };
  }

  fellTreePlot(plotId: string): {
    ok: boolean;
    woodGained: number;
    saplingGained: number;
    reason?: string;
  } {
    const res = fellMatureTree(this.state, plotId, this.bus);
    if (res.ok) {
      recordQuestEvent(
        this.state,
        { type: 'collect', itemId: 'wood', qty: res.woodGained },
        this.bus,
      );
      triggerEcoFactByKey(this.state, 'gather:wood', this.bus);
      this.save();
    }
    return res;
  }

  plantPlot(plotId: string, nowMs: number): { ok: boolean; reason?: string } {
    const res = plantSaplingOnPlot(this.state, plotId, nowMs, this.bus);
    if (res.ok) {
      recordQuestEvent(this.state, { type: 'plant' }, this.bus);
      triggerEcoFactByKey(this.state, 'plant:first', this.bus);
      this.save();
    }
    return res;
  }

  recoverSapling(): boolean {
    const recovered = claimRecoverableSapling(this.state, this.bus);
    if (recovered) this.save();
    return recovered;
  }

  startGreenhouse(
    bedId: string,
    speciesId: 'mangrove' | 'teak' | 'bamboo',
  ): { ok: boolean; suited: boolean } {
    const res = startGreenhouseBed(this.state, bedId, speciesId);
    if (res.ok) {
      recordQuestEvent(this.state, { type: 'greenhouse' }, this.bus);
      triggerEcoFactByKey(this.state, 'greenhouse:first', this.bus);
      this.save();
    }
    return { ok: res.ok, suited: res.suited };
  }

  tickWorld(deltaMs: number, nowMs: number): void {
    const matured = tickReforestation(this.state, deltaMs, this.bus);
    for (const [id, until] of Object.entries(this.state.nodeRespawnAt)) {
      if (until > 0 && until <= nowMs) {
        delete this.state.nodeRespawnAt[id];
      }
    }
    if (matured.length > 0) {
      this.save();
    }
  }

  talkResident(residentId: ResidentId, autoAcceptSideQuests = true): string[] {
    const completed = recordQuestEvent(this.state, { type: 'talk', residentId }, this.bus);
    if (autoAcceptSideQuests) {
      for (const offer of getAvailableSideQuestsFor(this.state, residentId)) {
        acceptSideQuest(this.state, offer.id, this.bus);
      }
    }
    this.save();
    return completed;
  }

  craft(
    recipeId: string,
    station: StationId | null,
    bonusMultiplier = 1,
  ): ReturnType<typeof executeCraft> {
    const res = executeCraft(this.state, recipeId, station, bonusMultiplier, this.bus);
    if (res.ok && res.recipe) {
      const isRecycled = res.recipe.inputs.some((i) => i.itemId === 'recycled_plastic');
      recordQuestEvent(this.state, { type: 'craft', recipeId, isRecycled }, this.bus);
      if (isRecycled) {
        triggerEcoFactByKey(this.state, 'craft:recycled', this.bus);
      }
      this.save();
    }
    return res;
  }

  trade(offerId: string): ReturnType<typeof executeTrade> {
    const res = executeTrade(this.state, offerId, this.bus);
    if (res.ok) {
      recordQuestEvent(this.state, { type: 'trade' }, this.bus);
      triggerEcoFactByKey(this.state, 'trade:first', this.bus);
      this.save();
    }
    return res;
  }

  upgradeTool(tool: 'axe' | 'pickaxe'): ReturnType<typeof applyToolUpgrade> {
    const res = applyToolUpgrade(this.state, tool, this.bus);
    if (res.ok) {
      recordQuestEvent(this.state, { type: 'upgrade' }, this.bus);
      this.save();
    }
    return res;
  }

  completeMinigame(outcome: MinigameOutcome, nowMs: number): AppliedMinigameResult {
    const res = applyMinigameResult(this.state, outcome, nowMs, this.bus);
    if (outcome.outcome === 'win' || outcome.outcome === 'skipped') {
      recordQuestEvent(this.state, { type: 'minigame', minigameId: outcome.id }, this.bus);
      triggerEcoFactByKey(this.state, `minigame:${outcome.id}`, this.bus);
    }
    this.save();
    return res;
  }

  interactTarget(targetId: string): void {
    recordQuestEvent(this.state, { type: 'place', targetId }, this.bus);
    if (targetId === 'air_station') {
      triggerEcoFactByKey(this.state, 'station:air_station', this.bus);
    }
    this.save();
  }

  capturePhoto(id: string, caption: string, tags: string[]): ReturnType<typeof addPhotoMeta> {
    const zone = ZONES[this.state.zone];
    const res = addPhotoMeta(this.state, {
      id,
      zoneId: zone.id,
      chapter: zone.chapter,
      meterAtCapture: this.state.meters[zone.chapter],
      caption,
      tags,
    });
    if (res.ok) {
      for (const tag of tags) {
        recordQuestEvent(this.state, { type: 'photo', tag }, this.bus);
        if (tag === 'wildlife') {
          triggerEcoFactByKey(this.state, 'photo:wildlife', this.bus);
        }
      }
      this.save();
    }
    return res;
  }

  removePhoto(photoId: string): boolean {
    const ok = deletePhotoMeta(this.state, photoId);
    if (ok) this.save();
    return ok;
  }

  activateBeacon(): { average: number; ending: EndingId } {
    this.interactTarget('harmony_beacon');
    const average = getFourRegionAverage(this.state);
    const ending = determineEnding(average);
    if (!this.state.endingsReached.includes(ending)) {
      this.state.endingsReached.push(ending);
    }
    this.save();
    return { average, ending };
  }

  getCurrentZoneMeter(): { chapter: ChapterId; meter: number } {
    const chapter = ZONES[this.state.zone].chapter;
    return { chapter, meter: this.state.meters[chapter] };
  }

  isMinigameCleared(id: MinigameId): boolean {
    const rec = this.state.minigames[id];
    return Boolean(rec && (rec.wins > 0 || rec.skipped));
  }
}
