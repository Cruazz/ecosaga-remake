import { TREE_SPECIES } from '../content/zones';
import type { CoreEventBus } from './Events';
import type { GameStateV2, GreenhouseBedState, TreePlotState } from './GameState';
import { addItem, countItem, removeItem } from './Inventory';
import { adjustChapterMeter } from './PollutionSystem';

export const TREE_MATURE_MS = 45_000;
export const TREE_YOUNG_MS = 22_000;

export function fellMatureTree(
  state: GameStateV2,
  plotId: string,
  bus?: CoreEventBus,
): { ok: boolean; woodGained: number; saplingGained: number; reason?: string } {
  const plot = state.treePlots[plotId];
  if (!plot || plot.stage !== 'mature') {
    return { ok: false, woodGained: 0, saplingGained: 0, reason: 'not_mature' };
  }
  const woodRes = addItem(state, 'wood', 3, bus);
  if (!woodRes.ok) {
    return { ok: false, woodGained: 0, saplingGained: 0, reason: 'bag_full' };
  }
  const saplingRes = addItem(state, 'sapling', 1, bus);
  plot.stage = 'felled';
  plot.plantedAtMs = null;
  plot.elapsedGrowMs = 0;
  bus?.emit('tree:updated', { plotId, stage: 'felled' });
  return { ok: true, woodGained: woodRes.added, saplingGained: saplingRes.added };
}

export function plantSaplingOnPlot(
  state: GameStateV2,
  plotId: string,
  nowMs: number,
  bus?: CoreEventBus,
): { ok: boolean; reason?: 'invalid_plot' | 'no_sapling' } {
  const plot = state.treePlots[plotId];
  if (!plot || plot.stage !== 'felled') {
    return { ok: false, reason: 'invalid_plot' };
  }
  if (!removeItem(state, 'sapling', 1, bus)) {
    return { ok: false, reason: 'no_sapling' };
  }
  plot.stage = 'sapling';
  plot.plantedAtMs = nowMs;
  plot.elapsedGrowMs = 0;
  state.questStats.plantsCompleted += 1;
  adjustChapterMeter(state, 'chapter-2', -4, bus);
  bus?.emit('tree:updated', { plotId, stage: 'sapling' });
  return { ok: true };
}

export function tickReforestation(
  state: GameStateV2,
  deltaMs: number,
  bus?: CoreEventBus,
): TreePlotState[] {
  const matured: TreePlotState[] = [];
  if (deltaMs <= 0) return matured;

  for (const plot of Object.values(state.treePlots)) {
    if (plot.stage === 'sapling' || plot.stage === 'young') {
      plot.elapsedGrowMs += deltaMs;
      const prevStage = plot.stage;
      if (plot.elapsedGrowMs >= TREE_MATURE_MS) {
        plot.stage = 'mature';
        adjustChapterMeter(state, 'chapter-2', -5, bus);
        matured.push(plot);
      } else if (plot.elapsedGrowMs >= TREE_YOUNG_MS) {
        plot.stage = 'young';
      }
      if (plot.stage !== prevStage) {
        bus?.emit('tree:updated', { plotId: plot.plotId, stage: plot.stage });
      }
    }
  }

  for (const bed of state.greenhouseBeds) {
    if (bed.speciesId && !bed.completed) {
      bed.progressMs += deltaMs;
      if (bed.progressMs >= bed.targetMs) {
        bed.completed = true;
        addItem(state, 'sapling', 1, bus);
        const species = TREE_SPECIES.find((s) => s.id === bed.speciesId);
        if (species) {
          addItem(state, species.seedItemId, 1, bus);
        }
        adjustChapterMeter(state, 'chapter-2', -4, bus);
      }
    }
  }
  return matured;
}

export function startGreenhouseBed(
  state: GameStateV2,
  bedId: string,
  speciesId: 'mangrove' | 'teak' | 'bamboo',
): { ok: boolean; suited: boolean; bed?: GreenhouseBedState } {
  const bed = state.greenhouseBeds.find((b) => b.bedId === bedId);
  const species = TREE_SPECIES.find((s) => s.id === speciesId);
  if (!bed || !species) return { ok: false, suited: false };

  const suited = species.suitableHabitats.includes(bed.habitat);
  bed.speciesId = speciesId;
  bed.progressMs = 0;
  bed.completed = false;
  bed.targetMs = (suited ? species.growthSecondsSuit : species.growthSecondsMismatch) * 1000;
  state.questStats.greenhouseStarts += 1;
  return { ok: true, suited, bed };
}

/**
 * Ensures the player cannot permanently softlock Chapter 2 if all trees were felled
 * and saplings were lost/used elsewhere.
 */
export function claimRecoverableSapling(state: GameStateV2, bus?: CoreEventBus): boolean {
  const hasSapling = countItem(state, 'sapling') > 0;
  const anyGrowingOrMature = Object.values(state.treePlots).some((p) => p.stage !== 'felled');
  if (hasSapling && anyGrowingOrMature) return false;
  if (hasSapling) return false;
  const res = addItem(state, 'sapling', 1, bus);
  return res.ok;
}
