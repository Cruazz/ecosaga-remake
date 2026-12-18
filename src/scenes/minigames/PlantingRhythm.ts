import { AudioService } from '../../services/AudioService';
import { addPixelText } from '../../ui/PixelTheme';
import type { MinigameContext, MinigameInstance } from './types';

const STEPS = ['WATER', 'SETTLE', 'MULCH', 'WATER', 'SHADE', 'PAT'];

export function createPlantingRhythm(ctx: MinigameContext): MinigameInstance {
  const { scene, input, easy, onWin, onLose, setGoalText } = ctx;
  const targetBeats = easy ? 4 : 6;
  let completed = 0;
  let misses = 0;
  const maxMisses = easy ? 4 : 3;
  let markerX = 390;
  const ringX = 140;
  const speed = easy ? 110 : 145;
  const windowHalf = easy ? 26 : 18;

  const g = scene.add.graphics();
  const cueText = addPixelText(
    scene,
    240,
    102,
    'Tap J when the care beat enters the target ring!',
    { variant: 'light', originX: 0.5, originY: 0.5 },
  );
  const stepLabel = addPixelText(scene, 240, 194, `CARE ACTION: ${STEPS[0]}`, {
    variant: 'green',
    originX: 0.5,
    originY: 0.5,
  });

  const refresh = (): void => {
    setGoalText(`Sapling care: ${completed}/${targetBeats}   Misses: ${misses}/${maxMisses}`);
    stepLabel.setText(`CARE ACTION: ${STEPS[completed % STEPS.length]}`);
  };
  refresh();

  return {
    update: (_time, delta) => {
      markerX -= (speed * delta) / 1000;
      g.clear();
      g.fillStyle(0x27322a);
      g.fillRect(90, 146, 300, 14);
      g.fillStyle(0x4c8a56);
      g.fillCircle(ringX, 153, windowHalf);
      g.lineStyle(2, 0xf2cf79);
      g.strokeCircle(ringX, 153, windowHalf);

      g.fillStyle(0x9ce094);
      g.fillCircle(markerX, 153, 8);
      g.lineStyle(1, 0xfff0d0);
      g.strokeCircle(markerX, 153, 8);

      if (input.justDown('PRIMARY') || input.justDown('INTERACT')) {
        if (Math.abs(markerX - ringX) <= windowHalf) {
          completed += 1;
          AudioService.playSfx('harvest');
          refresh();
          if (completed >= targetBeats) {
            onWin(completed);
            return;
          }
          markerX = 390;
        } else {
          misses += 1;
          AudioService.playSfx('fail');
          refresh();
          if (misses >= maxMisses) {
            onLose('Sapling watering rhythm slipped.');
            return;
          }
          markerX = 390;
        }
      }

      if (markerX < ringX - windowHalf - 12) {
        misses += 1;
        AudioService.playSfx('fail');
        refresh();
        if (misses >= maxMisses) {
          onLose('Sapling watering rhythm slipped.');
          return;
        }
        markerX = 390;
      }
    },
    destroy: () => {
      g.destroy();
      cueText.destroy();
      stepLabel.destroy();
    },
  };
}
