import Phaser from 'phaser';
import { AudioService } from '../../services/AudioService';
import { addPixelText } from '../../ui/PixelTheme';
import type { MinigameContext, MinigameInstance } from './types';

export function createLightMirror(ctx: MinigameContext): MinigameInstance {
  const { scene, input, easy, onWin, setGoalText } = ctx;
  const initialSlashes = easy ? [false, true, true, false] : [false, true, false, true];
  const mirrors = [
    { x: 180, y: 140, slash: initialSlashes[0], targetSlash: true },
    { x: 180, y: 190, slash: initialSlashes[1], targetSlash: false },
    { x: 310, y: 190, slash: initialSlashes[2], targetSlash: true },
    { x: 310, y: 130, slash: initialSlashes[3], targetSlash: false },
  ];

  const resetKey = scene.input.keyboard?.addKey(Phaser.Input.Keyboard.KeyCodes.R);
  let selected = 0;
  const g = scene.add.graphics();
  const info = addPixelText(scene, 240, 98, 'A/D: Select - J/E: Flip (/ or \\) - R: Reset', {
    variant: 'light',
    originX: 0.5,
    originY: 0.5,
  });

  const computeSolved = (): boolean => mirrors.every((m) => m.slash === m.targetSlash);

  const draw = (): void => {
    g.clear();
    g.fillStyle(0x1b1c2d);
    g.fillRect(72, 114, 336, 98);

    g.fillStyle(0xffe680);
    g.fillCircle(94, 140, 7);
    g.fillStyle(0x9be6ff);
    g.fillTriangle(372, 138, 384, 118, 396, 138);

    g.lineStyle(2, 0xfff099);
    g.lineBetween(100, 140, mirrors[0].x, mirrors[0].y);
    if (mirrors[0].slash) {
      g.lineBetween(mirrors[0].x, mirrors[0].y, mirrors[1].x, mirrors[1].y);
      if (!mirrors[1].slash) {
        g.lineBetween(mirrors[1].x, mirrors[1].y, mirrors[2].x, mirrors[2].y);
        if (mirrors[2].slash) {
          g.lineBetween(mirrors[2].x, mirrors[2].y, mirrors[3].x, mirrors[3].y);
          if (!mirrors[3].slash) {
            g.lineBetween(mirrors[3].x, mirrors[3].y, 378, 130);
          }
        }
      }
    } else {
      g.lineBetween(mirrors[0].x, mirrors[0].y, 180, 116);
    }

    mirrors.forEach((m, idx) => {
      g.lineStyle(2, idx === selected ? 0xf2cf79 : 0x768ca8);
      g.strokeRect(m.x - 11, m.y - 11, 22, 22);
      g.lineStyle(2, 0xd4f1ff);
      if (m.slash) g.lineBetween(m.x - 8, m.y + 8, m.x + 8, m.y - 8);
      else g.lineBetween(m.x - 8, m.y - 8, m.x + 8, m.y + 8);
    });

    const aligned = mirrors.filter((m) => m.slash === m.targetSlash).length;
    setGoalText(`Mirrors aligned: ${aligned}/${mirrors.length}`);
  };
  draw();

  return {
    update: () => {
      if (input.justDown('MOVE_LEFT')) {
        selected = (selected - 1 + mirrors.length) % mirrors.length;
        AudioService.playSfx('ui');
        draw();
      } else if (input.justDown('MOVE_RIGHT')) {
        selected = (selected + 1) % mirrors.length;
        AudioService.playSfx('ui');
        draw();
      } else if (resetKey && Phaser.Input.Keyboard.JustDown(resetKey)) {
        mirrors.forEach((m, i) => {
          m.slash = initialSlashes[i];
        });
        selected = 0;
        AudioService.playSfx('ui');
        draw();
      } else if (input.justDown('PRIMARY') || input.justDown('INTERACT')) {
        mirrors[selected].slash = !mirrors[selected].slash;
        AudioService.playSfx('gather');
        draw();
        if (computeSolved()) {
          onWin(100);
        }
      }
    },
    destroy: () => {
      g.destroy();
      info.destroy();
    },
  };
}
