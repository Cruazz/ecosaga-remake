import { describe, expect, it } from 'vitest';
import { CODEX_ENTRIES, ECO_FACTS, MINIGAME_LIST, QUESTS, validateContent } from '../src/content';

describe('content validation', () => {
  it('passes all cross-reference and schema checks without errors', () => {
    const issues = validateContent();
    expect(issues).toEqual([]);
  });

  it('meets v1.0 content counts', () => {
    expect(CODEX_ENTRIES.length).toBeGreaterThanOrEqual(30);
    expect(ECO_FACTS.length).toBeGreaterThanOrEqual(20);
    expect(MINIGAME_LIST).toHaveLength(10);
    expect(QUESTS.filter((q) => q.kind === 'main')).toHaveLength(22);
    expect(QUESTS.filter((q) => q.kind === 'side')).toHaveLength(8);
  });
});
