import { AudioService } from '../../services/AudioService';
import { addPixelText } from '../../ui/PixelTheme';
import type { MinigameContext, MinigameInstance } from './types';

const TARGET_ORDER = ['SCREEN', 'SETTLE', 'SAND', 'CARBON'];

export function createFilterChain(ctx: MinigameContext): MinigameInstance {
  const { scene, input, easy, onWin, onLose, setGoalText } = ctx;
  const stages = easy
    ? ['SCREEN', 'SAND', 'SETTLE', 'CARBON']
    : ['CARBON', 'SCREEN', 'SAND', 'SETTLE'];
  let cursor = 0;
  let attempts = 0;
  const maxAttempts = easy ? 4 : 3;

  const g = scene.add.graphics();
  const header = addPixelText(scene, 240, 96, 'Order: 1.SCREEN -> 2.SETTLE -> 3.SAND -> 4.CARBON', {
    variant: 'light',
    originX: 0.5,
    originY: 0.5,
  });
  const hint = addPixelText(
    scene,
    240,
    198,
    'A/D: Pick slot   W/S or J: Swap   E: Run Water Flow',
    { variant: 'gold', originX: 0.5, originY: 0.5 },
  );

  const labels = stages.map((_, i) =>
    addPixelText(scene, 105 + i * 90, 150, '', {
      variant: 'light',
      originX: 0.5,
      originY: 0.5,
    }),
  );

  const draw = (): void => {
    g.clear();
    setGoalText(`Flow tests remaining: ${maxAttempts - attempts}`);
    stages.forEach((st, i) => {
      const sx = 105 + i * 90;
      g.fillStyle(i === cursor ? 0x3b4d5e : 0x262a34);
      g.fillRect(sx - 38, 130, 76, 40);
      g.lineStyle(i === cursor ? 2 : 1, i === cursor ? 0xf2cf79 : 0x6f7f94);
      g.strokeRect(sx - 38, 130, 76, 40);
      labels[i].setText(`${i + 1}.${st}`);
    });
  };
  draw();

  return {
    update: () => {
      if (input.justDown('MOVE_LEFT')) {
        cursor = (cursor + 3) % 4;
        AudioService.playSfx('ui');
        draw();
      } else if (input.justDown('MOVE_RIGHT')) {
        cursor = (cursor + 1) % 4;
        AudioService.playSfx('ui');
        draw();
      } else if (input.justDown('PRIMARY') || input.justDown('MOVE_DOWN')) {
        const nextIdx = (cursor + 1) % 4;
        const tmp = stages[cursor];
        stages[cursor] = stages[nextIdx];
        stages[nextIdx] = tmp;
        cursor = nextIdx;
        AudioService.playSfx('gather');
        draw();
      } else if (input.justDown('MOVE_UP')) {
        const prevIdx = (cursor + 3) % 4;
        const tmp = stages[cursor];
        stages[cursor] = stages[prevIdx];
        stages[prevIdx] = tmp;
        cursor = prevIdx;
        AudioService.playSfx('gather');
        draw();
      } else if (input.justDown('INTERACT')) {
        const ok = stages.every((s, idx) => s === TARGET_ORDER[idx]);
        if (ok) {
          onWin(100);
          return;
        }
        attempts += 1;
        AudioService.playSfx('fail');
        hint.setText('Flow blocked! Order: SCREEN -> SETTLE -> SAND -> CARBON');
        draw();
        if (attempts >= maxAttempts) {
          onLose('Filter chambers backed up; retry after a short pause.');
        }
      }
    },
    destroy: () => {
      g.destroy();
      header.destroy();
      hint.destroy();
      labels.forEach((l) => l.destroy());
    },
  };
}
