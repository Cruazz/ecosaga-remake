import { CODEX_ENTRIES, CODEX_MAP } from '../content/codex';
import { ECO_FACTS } from '../content/ecoFacts';
import type { ChapterId, CodexEntryDef, EcoFactDef } from '../content/types';
import type { CoreEventBus } from './Events';
import type { GameStateV2 } from './GameState';

export function unlockCodexEntry(state: GameStateV2, codexId: string, bus?: CoreEventBus): boolean {
  if (!CODEX_MAP[codexId] || state.codexUnlocked.includes(codexId)) {
    return false;
  }
  state.codexUnlocked.push(codexId);
  bus?.emit('codex:unlocked', { codexId });
  return true;
}

export function triggerEcoFactByKey(
  state: GameStateV2,
  triggerKey: string,
  bus?: CoreEventBus,
): EcoFactDef | null {
  const fact = ECO_FACTS.find((f) => f.triggerKey === triggerKey);
  if (!fact || state.ecoFactsSeen.includes(fact.id)) {
    return null;
  }
  state.ecoFactsSeen.push(fact.id);
  unlockCodexEntry(state, fact.codexId, bus);
  bus?.emit('eco-fact:triggered', {
    factId: fact.id,
    text: fact.text,
    codexId: fact.codexId,
  });
  return fact;
}

export function getCodexByChapter(
  state: GameStateV2,
  chapter: ChapterId,
): Array<{ entry: CodexEntryDef; unlocked: boolean }> {
  return CODEX_ENTRIES.filter((e) => e.chapter === chapter).map((entry) => ({
    entry,
    unlocked: state.codexUnlocked.includes(entry.id),
  }));
}

export function getCodexProgress(state: GameStateV2): { unlocked: number; total: number } {
  return {
    unlocked: state.codexUnlocked.length,
    total: CODEX_ENTRIES.length,
  };
}
