import type { TextSizeSetting } from '../content/types';
import { createDefaultKeyBindings, type LogicalAction, type SettingsState } from './GameState';

export function findConflictingAction(
  bindings: Record<LogicalAction, string>,
  action: LogicalAction,
  newKey: string,
): LogicalAction | null {
  const upper = newKey.toUpperCase();
  for (const [k, v] of Object.entries(bindings) as Array<[LogicalAction, string]>) {
    if (k !== action && v.toUpperCase() === upper) {
      return k;
    }
  }
  return null;
}

export function remapKeyBinding(
  settings: SettingsState,
  action: LogicalAction,
  newKey: string,
  swapOnConflict = true,
): { ok: boolean; swappedWith?: LogicalAction } {
  const upper = newKey.toUpperCase();
  const conflict = findConflictingAction(settings.keyBindings, action, upper);
  if (conflict) {
    if (!swapOnConflict) {
      return { ok: false, swappedWith: conflict };
    }
    const previous = settings.keyBindings[action];
    settings.keyBindings[conflict] = previous;
  }
  settings.keyBindings[action] = upper;
  return { ok: true, swappedWith: conflict ?? undefined };
}

export function resetKeyBindings(settings: SettingsState): void {
  settings.keyBindings = createDefaultKeyBindings();
}

export function cycleTextSize(current: TextSizeSetting): TextSizeSetting {
  if (current === 'small') return 'medium';
  if (current === 'medium') return 'large';
  return 'small';
}

export function getDialogueFontPx(size: TextSizeSetting): number {
  if (size === 'small') return 7;
  if (size === 'large') return 10;
  return 8;
}
