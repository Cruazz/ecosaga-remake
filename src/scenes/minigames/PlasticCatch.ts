import { AudioService } from '../../services/AudioService';
import { addPixelText } from '../../ui/PixelTheme';
import type { MinigameContext, MinigameInstance } from './types';

interface FloatingItem {
  x: number;
  y: number;
  vx: number;
  kind: 'plastic' | 'wildlife';
}

export function createPlasticCatch(ctx: MinigameContext): MinigameInstance {
  const { scene, input, easy, onWin, onLose, setGoalText } = ctx;
  const target = easy ? 6 : 8;
  let caught = 0;
  let wildlifeHits = 0;
  const maxHits = easy ? 4 : 3;
  let netX = 240;
  let netY = 160;
  let timerMs = easy ? 36000 : 28000;

  const items: FloatingItem[] = [
    { x: 110, y: 126, vx: 42, kind: 'plastic' },
    { x: 260, y: 146, vx: -46, kind: 'wildlife' },
    { x: 350, y: 170, vx: -40, kind: 'plastic' },
    { x: 175, y: 192, vx: 44, kind: 'plastic' },
    { x: 320, y: 132, vx: -36, kind: 'wildlife' },
  ];

  const g = scene.add.graphics();
  const header = addPixelText(
    scene,
    240,
    96,
    'WASD/Arrows: Catch [P] Plastic - Avoid [W] Fish & Turtles!',
    { variant: 'light', originX: 0.5, originY: 0.5 },
  );
  const itemLabels = items.map(() =>
    addPixelText(scene, 0, 0, '', { variant: 'light', originX: 0.5, originY: 0.5 }),
  );

  return {
    update: (_time, delta) => {
      timerMs -= delta;
      if (timerMs <= 0) {
        onLose('Tide carried the remaining plastic offshore.');
        return;
      }

      const dx = (input.isDown('MOVE_RIGHT') ? 1 : 0) - (input.isDown('MOVE_LEFT') ? 1 : 0);
      const dy = (input.isDown('MOVE_DOWN') ? 1 : 0) - (input.isDown('MOVE_UP') ? 1 : 0);
      netX = Math.max(84, Math.min(396, netX + (dx * 155 * delta) / 1000));
      netY = Math.max(118, Math.min(204, netY + (dy * 125 * delta) / 1000));

      g.clear();
      g.fillStyle(0x1f5578);
      g.fillRect(72, 112, 336, 100);

      items.forEach((it, idx) => {
        it.x += (it.vx * (easy ? 0.8 : 1) * delta) / 1000;
        if (it.x < 86) {
          it.x = 86;
          it.vx = Math.abs(it.vx);
        }
        if (it.x > 394) {
          it.x = 394;
          it.vx = -Math.abs(it.vx);
        }

        if (Math.hypot(it.x - netX, it.y - netY) < 16) {
          if (it.kind === 'plastic') {
            caught += 1;
            AudioService.playSfx('harvest');
          } else {
            wildlifeHits += 1;
            AudioService.playSfx('fail');
          }
          const spawnRight = netX < 240;
          it.x = spawnRight ? 390 : 90;
          it.vx = spawnRight ? -Math.abs(it.vx) : Math.abs(it.vx);
        }

        g.fillStyle(it.kind === 'plastic' ? 0x4b94ad : 0xc4723d);
        g.fillRect(it.x - 9, it.y - 7, 18, 14);
        itemLabels[idx]
          .setPosition(Math.round(it.x), Math.round(it.y))
          .setText(it.kind === 'plastic' ? 'P' : 'W');
      });

      g.lineStyle(2, 0xf2cf79);
      g.strokeCircle(netX, netY, 12);

      setGoalText(
        `Plastic: ${caught}/${target}   Wildlife bumps: ${wildlifeHits}/${maxHits}   ${Math.ceil(timerMs / 1000)}s`,
      );
      if (caught >= target) {
        onWin(caught);
      } else if (wildlifeHits >= maxHits) {
        onLose('Too many wildlife bumps - slow down near sea turtles and fish.');
      }
    },
    destroy: () => {
      g.destroy();
      header.destroy();
      itemLabels.forEach((l) => l.destroy());
    },
  };
}
