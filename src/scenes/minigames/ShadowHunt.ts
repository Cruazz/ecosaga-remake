import { AudioService } from '../../services/AudioService';
import { addPixelText } from '../../ui/PixelTheme';
import type { MinigameContext, MinigameInstance } from './types';

export function createShadowHunt(ctx: MinigameContext): MinigameInstance {
  const { scene, input, easy, onWin, onLose, setGoalText } = ctx;
  const targets = [
    { x: 115, y: 145, progress: 0, cleared: false },
    { x: 200, y: 170, progress: 0, cleared: false },
    { x: 290, y: 138, progress: 0, cleared: false },
    { x: 365, y: 165, progress: 0, cleared: false },
  ];
  let beamX = 240;
  let timerMs = easy ? 32000 : 22000;
  const g = scene.add.graphics();
  const hint = addPixelText(
    scene,
    240,
    98,
    'Move lantern with A/D (or Arrows). Hold beam over [?] shadows!',
    { variant: 'light', originX: 0.5, originY: 0.5 },
  );

  const labels = targets.map((t) =>
    addPixelText(scene, t.x, t.y, '[?]', { variant: 'gold', originX: 0.5, originY: 0.5 }),
  );

  return {
    update: (_time, delta) => {
      timerMs -= delta;
      if (timerMs <= 0) {
        onLose('The mine lamps dimmed before all shadows cleared.');
        return;
      }

      const dx = (input.isDown('MOVE_RIGHT') ? 1 : 0) - (input.isDown('MOVE_LEFT') ? 1 : 0);
      beamX = Math.max(85, Math.min(395, beamX + (dx * 160 * delta) / 1000));
      const beamRadius = easy ? 34 : 26;

      let clearedCount = 0;
      targets.forEach((t, idx) => {
        if (t.cleared) {
          clearedCount += 1;
          labels[idx].setText('[OK]');
          return;
        }
        if (Math.abs(beamX - t.x) <= beamRadius) {
          t.progress += delta * (input.isDown('PRIMARY') ? 1.5 : 1);
          if (t.progress >= (easy ? 700 : 950)) {
            t.cleared = true;
            clearedCount += 1;
            AudioService.playSfx('harvest');
          }
        }
      });

      setGoalText(
        `Shadows cleared: ${clearedCount}/${targets.length}   Lamp fuel: ${Math.ceil(timerMs / 1000)}s`,
      );

      g.clear();
      g.fillStyle(0x161924);
      g.fillRect(72, 114, 336, 94);
      g.fillStyle(0xffe694, 0.28);
      g.fillRect(beamX - beamRadius, 116, beamRadius * 2, 90);
      g.lineStyle(1, 0xf2cf79);
      g.strokeRect(beamX - beamRadius, 116, beamRadius * 2, 90);

      for (const t of targets) {
        g.fillStyle(t.cleared ? 0x5ea368 : 0x3b354f);
        g.fillCircle(t.x, t.y, 13);
        if (!t.cleared) {
          g.lineStyle(1, 0xd9b36c);
          g.strokeCircle(t.x, t.y, 13);
        }
      }

      if (clearedCount >= targets.length) {
        onWin(Math.ceil(timerMs / 1000));
      }
    },
    destroy: () => {
      g.destroy();
      hint.destroy();
      labels.forEach((l) => l.destroy());
    },
  };
}
