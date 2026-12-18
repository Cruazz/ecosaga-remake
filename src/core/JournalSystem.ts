import type { ChapterId, ZoneId } from '../content/types';
import type { GameStateV2, JournalPhotoMeta } from './GameState';

export const MAX_JOURNAL_PHOTOS = 20;

export function canSavePhoto(state: GameStateV2): boolean {
  return state.journalPhotos.length < MAX_JOURNAL_PHOTOS;
}

export function addPhotoMeta(
  state: GameStateV2,
  params: {
    id: string;
    zoneId: ZoneId;
    chapter: ChapterId;
    meterAtCapture: number;
    caption?: string;
    tags?: string[];
    capturedAt?: string;
  },
): { ok: boolean; photo?: JournalPhotoMeta; reason?: 'journal_full' } {
  if (!canSavePhoto(state)) {
    return { ok: false, reason: 'journal_full' };
  }
  const photo: JournalPhotoMeta = {
    id: params.id,
    zoneId: params.zoneId,
    chapter: params.chapter,
    meterAtCapture: params.meterAtCapture,
    caption: params.caption?.trim() || `${params.zoneId.replace(/_/g, ' ')} snapshot`,
    tags: params.tags ?? [],
    capturedAt: params.capturedAt ?? new Date().toISOString(),
  };
  state.journalPhotos.unshift(photo);
  for (const tag of photo.tags) {
    state.questStats.photoTags[tag] = (state.questStats.photoTags[tag] ?? 0) + 1;
  }
  return { ok: true, photo };
}

export function deletePhotoMeta(state: GameStateV2, photoId: string): boolean {
  const idx = state.journalPhotos.findIndex((p) => p.id === photoId);
  if (idx === -1) return false;
  state.journalPhotos.splice(idx, 1);
  return true;
}

export function findBeforeAfterSuggestions(
  state: GameStateV2,
): Array<{ zoneId: ZoneId; before: JournalPhotoMeta; after: JournalPhotoMeta }> {
  const byZone = new Map<ZoneId, JournalPhotoMeta[]>();
  for (const photo of state.journalPhotos) {
    const list = byZone.get(photo.zoneId) ?? [];
    list.push(photo);
    byZone.set(photo.zoneId, list);
  }
  const suggestions: Array<{ zoneId: ZoneId; before: JournalPhotoMeta; after: JournalPhotoMeta }> =
    [];
  for (const [zoneId, list] of byZone.entries()) {
    if (list.length < 2) continue;
    const sorted = [...list].sort((a, b) => b.meterAtCapture - a.meterAtCapture);
    const before = sorted[0];
    const after = sorted[sorted.length - 1];
    if (before.meterAtCapture - after.meterAtCapture >= 20) {
      suggestions.push({ zoneId, before, after });
    }
  }
  return suggestions;
}
