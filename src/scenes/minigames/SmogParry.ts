import { AudioService } from '../../services/AudioService';
import { addPixelText } from '../../ui/PixelTheme';
import type { MinigameContext, MinigameInstance } from './types';

export function createSmogParry(ctx: MinigameContext): MinigameInstance {
  const { scene, input, easy, onWin, onLose, setGoalText } = ctx;
  const targetHits = easy ? 3 : 4;
  let hits = 0;
  let misses = 0;
  const maxMisses = easy ? 4 : 3;

  let waveX = 395;
  const targetX = 140;
  const windowHalf = easy ? 26 : 18;
  const speed = easy ? 125 : 170;

  const g = scene.add.graphics();
  const label = addPixelText(
    scene,
    240,
    100,
    'Press J when the orange burst [!] enters the green box!',
    { variant: 'light', originX: 0.5, originY: 0.5 },
  );
  const status = addPixelText(scene, 240, 200, '', {
    variant: 'gold',
    originX: 0.5,
    originY: 0.5,
  });

  const resetWave = (): void => {
    waveX = 395;
  };

  const refreshGoal = (): void => {
    setGoalText(`Deflected: ${hits}/${targetHits}   Misses: ${misses}/${maxMisses}`);
  };
  refreshGoal();

  return {
    update: (_time, delta) => {
      waveX -= (speed * delta) / 1000;
      g.clear();
      g.fillStyle(0x282c36);
      g.fillRect(80, 148, 320, 14);
      g.fillStyle(0x4a7b54);
      g.fillRect(targetX - windowHalf, 142, windowHalf * 2, 26);
      g.lineStyle(1, 0xf2cf79);
      g.strokeRect(targetX - windowHalf, 142, windowHalf * 2, 26);
      g.fillStyle(0xe07845);
      g.fillCircle(waveX, 155, 9);
      g.lineStyle(2, 0xfff0d0);
      g.strokeCircle(waveX, 155, 9);

      if (input.justDown('PRIMARY') || input.justDown('INTERACT')) {
        if (Math.abs(waveX - targetX) <= windowHalf) {
          hits += 1;
          AudioService.playSfx('success');
          status.setText('DEFLECTED!');
          refreshGoal();
          if (hits >= targetHits) {
            onWin(hits);
            return;
          }
          resetWave();
        } else {
          misses += 1;
          AudioService.playSfx('fail');
          status.setText('TOO EARLY OR LATE!');
          refreshGoal();
          if (misses >= maxMisses) {
            onLose('Smog gusts overwhelmed the vent.');
            return;
          }
          resetWave();
        }
      }

      if (waveX < targetX - windowHalf - 14) {
        misses += 1;
        AudioService.playSfx('fail');
        status.setText('MISSED BURST!');
        refreshGoal();
        if (misses >= maxMisses) {
          onLose('Smog gusts overwhelmed the vent.');
          return;
        }
        resetWave();
      }
    },
    destroy: () => {
      g.destroy();
      label.destroy();
      status.destroy();
    },
  };
}
