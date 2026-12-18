import { addPixelText } from '../../ui/PixelTheme';
import type { MinigameContext, MinigameInstance } from './types';

export function createHeatControl(ctx: MinigameContext): MinigameInstance {
  const { scene, input, easy, onWin, setGoalText } = ctx;
  let heat = 45;
  let elapsed = 0;
  const durationMs = easy ? 6000 : 7500;
  let inZoneMs = 0;
  const bandMin = easy ? 36 : 42;
  const bandMax = easy ? 74 : 68;

  const g = scene.add.graphics();
  const text = addPixelText(
    scene,
    240,
    102,
    'Hold J to stoke heat - Release to cool - Stay in [SAFE]',
    { variant: 'light', originX: 0.5, originY: 0.5 },
  );
  const badge = addPixelText(scene, 240, 198, '', {
    variant: 'green',
    originX: 0.5,
    originY: 0.5,
  });

  return {
    update: (_time, delta) => {
      elapsed += delta;
      const stoking = input.isDown('PRIMARY') || input.isDown('INTERACT');
      heat += ((stoking ? 42 : -32) * delta) / 1000;
      heat = Math.max(0, Math.min(100, heat));

      const safe = heat >= bandMin && heat <= bandMax;
      if (safe) inZoneMs += delta;

      const pct = Math.min(100, Math.round((elapsed / durationMs) * 100));
      const bonusPct = Math.round((inZoneMs / durationMs) * 50);
      setGoalText(`Smelting ${pct}%   Projected Bonus: +${bonusPct}%`);
      badge.setText(
        safe
          ? '[SAFE BAND] OPTIMAL HEAT'
          : heat < bandMin
            ? 'TOO COOL - HOLD J'
            : 'TOO HOT - RELEASE',
      );

      g.clear();
      g.fillStyle(0x282b33);
      g.fillRect(90, 142, 300, 22);
      const bx = 90 + (300 * bandMin) / 100;
      const bw = (300 * (bandMax - bandMin)) / 100;
      g.fillStyle(0x457d50);
      g.fillRect(bx, 138, bw, 30);
      g.lineStyle(1, 0xa8e0a0);
      g.strokeRect(bx, 138, bw, 30);
      const nx = 90 + (300 * heat) / 100;
      g.fillStyle(0xfff1d0);
      g.fillRect(nx - 2, 134, 4, 38);

      if (elapsed >= durationMs) {
        const multiplier = 1 + Math.min(0.5, (inZoneMs / durationMs) * 0.55);
        onWin(Math.round(multiplier * 100));
      }
    },
    destroy: () => {
      g.destroy();
      text.destroy();
      badge.destroy();
    },
  };
}
