import type { ChapterId, EndingId } from '../content/types';
import type { CoreEventBus } from './Events';
import type { GameStateV2 } from './GameState';

const THRESHOLDS = [75, 50, 40, 20];

export function adjustChapterMeter(
  state: GameStateV2,
  chapter: ChapterId,
  delta: number,
  bus?: CoreEventBus,
): number {
  const prev = state.meters[chapter];
  const next = Math.max(0, Math.min(100, Math.round(prev + delta)));
  state.meters[chapter] = next;

  if (bus && next < prev) {
    for (const threshold of THRESHOLDS) {
      if (prev >= threshold && next < threshold) {
        bus.emit('zone:meter-threshold', { chapter, meter: next, threshold });
      }
    }
  }
  return next;
}

/**
 * Applies a small bounded idle pollution increase only to uncompleted regions
 * while never pushing a region above 85 or locking a chapter.
 */
export function applyBoundedIdleDrift(
  state: GameStateV2,
  activeChapter: ChapterId,
  minutesElapsed: number,
): void {
  if (minutesElapsed <= 0) return;
  const chapters: ChapterId[] = ['chapter-1', 'chapter-2', 'chapter-3', 'chapter-4'];
  for (const ch of chapters) {
    if (ch === activeChapter) continue;
    const current = state.meters[ch];
    if (current <= 20) continue; // Substantially restored regions stay stable.
    const increase = Math.min(2, Math.floor(minutesElapsed * 0.25));
    if (increase > 0) {
      state.meters[ch] = Math.min(85, current + increase);
    }
  }
}

export function getFourRegionAverage(state: GameStateV2): number {
  const sum =
    state.meters['chapter-1'] +
    state.meters['chapter-2'] +
    state.meters['chapter-3'] +
    state.meters['chapter-4'];
  return Math.round((sum / 4) * 10) / 10;
}

export function determineEnding(averageMeter: number): EndingId {
  if (averageMeter <= 20) return 'dawn_of_harmony';
  if (averageMeter <= 50) return 'fragile_peace';
  return 'long_road_ahead';
}

export function getMeterCategoryLabel(meter: number): 'Cleaner' | 'Recovering' | 'Polluted' {
  if (meter <= 25) return 'Cleaner';
  if (meter <= 55) return 'Recovering';
  return 'Polluted';
}
