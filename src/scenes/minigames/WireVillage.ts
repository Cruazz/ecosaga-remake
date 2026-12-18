import Phaser from 'phaser';
import { AudioService } from '../../services/AudioService';
import { addPixelText } from '../../ui/PixelTheme';
import type { MinigameContext, MinigameInstance } from './types';

type Tile = { mask: number; fixed?: boolean; label?: string };

function rotateMask(mask: number): number {
  let next = 0;
  if (mask & 1) next |= 2;
  if (mask & 2) next |= 4;
  if (mask & 4) next |= 8;
  if (mask & 8) next |= 1;
  return next;
}

export function createWireVillage(ctx: MinigameContext): MinigameInstance {
  const { scene, input, easy, onWin, setGoalText } = ctx;
  const grid: Tile[][] = [
    [
      { mask: 2, fixed: true, label: 'SOLAR' },
      { mask: 8 | 2 | 4, fixed: true, label: 'BATT' },
      { mask: 8 | 2, label: '' },
      { mask: 8, fixed: true, label: 'H1' },
    ],
    [
      { mask: 0, fixed: true, label: '' },
      { mask: 1 | 2 | 4, label: '' },
      { mask: 8 | 2, label: '' },
      { mask: 8, fixed: true, label: 'H2' },
    ],
    [
      { mask: 0, fixed: true, label: '' },
      { mask: 1 | 2, label: '' },
      { mask: 8 | 2, label: '' },
      { mask: 8, fixed: true, label: 'H3' },
    ],
  ];

  grid[0][2].mask = rotateMask(grid[0][2].mask);
  grid[1][1].mask = rotateMask(grid[1][1].mask);
  if (!easy) {
    grid[1][2].mask = rotateMask(grid[1][2].mask);
    grid[2][1].mask = rotateMask(grid[2][1].mask);
    grid[2][2].mask = rotateMask(grid[2][2].mask);
  }

  let curR = 0;
  let curC = 2;
  const g = scene.add.graphics();
  const labels: Phaser.GameObjects.BitmapText[] = [];
  const info = addPixelText(
    scene,
    240,
    96,
    'WASD/Arrows: Pick tile - J/E: Rotate cable to light H1-H3',
    { variant: 'light', originX: 0.5, originY: 0.5 },
  );

  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 4; c++) {
      const t = grid[r][c];
      if (t.label) {
        labels.push(
          addPixelText(scene, 132 + c * 72, 124 + r * 34, t.label, {
            variant: 'gold',
            originX: 0.5,
            originY: 0.5,
          }),
        );
      }
    }
  }

  const getPoweredSet = (): Set<string> => {
    const visited = new Set<string>();
    const queue: Array<[number, number]> = [[0, 0]];
    visited.add('0,0');
    const dirs: Array<[number, number, number, number]> = [
      [-1, 0, 1, 4],
      [0, 1, 2, 8],
      [1, 0, 4, 1],
      [0, -1, 8, 2],
    ];
    while (queue.length > 0) {
      const [r, c] = queue.shift()!;
      const m = grid[r][c].mask;
      for (const [dr, dc, bit, opp] of dirs) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr < 0 || nr >= 3 || nc < 0 || nc >= 4) continue;
        const key = `${nr},${nc}`;
        if (visited.has(key)) continue;
        if (m & bit && grid[nr][nc].mask & opp) {
          visited.add(key);
          queue.push([nr, nc]);
        }
      }
    }
    return visited;
  };

  const draw = (): void => {
    g.clear();
    const powered = getPoweredSet();
    let homesLit = 0;
    if (powered.has('0,3')) homesLit += 1;
    if (powered.has('1,3')) homesLit += 1;
    if (powered.has('2,3')) homesLit += 1;
    setGoalText(`Homes energized: ${homesLit}/3`);

    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 4; c++) {
        const x = 132 + c * 72;
        const y = 124 + r * 34;
        const tile = grid[r][c];
        const isLit = powered.has(`${r},${c}`);
        g.fillStyle(isLit ? 0x355946 : 0x242834);
        g.fillRect(x - 28, y - 14, 56, 28);
        g.lineStyle(
          r === curR && c === curC ? 2 : 1,
          r === curR && c === curC ? 0xf2cf79 : 0x5c667a,
        );
        g.strokeRect(x - 28, y - 14, 56, 28);

        g.lineStyle(3, isLit ? 0xffe478 : 0x8090a8);
        if (tile.mask & 1) g.lineBetween(x, y, x, y - 13);
        if (tile.mask & 2) g.lineBetween(x, y, x + 27, y);
        if (tile.mask & 4) g.lineBetween(x, y, x, y + 13);
        if (tile.mask & 8) g.lineBetween(x, y, x - 27, y);
      }
    }

    if (homesLit === 3) {
      onWin(100);
    }
  };
  draw();

  return {
    update: () => {
      let moved = false;
      if (input.justDown('MOVE_LEFT')) {
        curC = (curC + 3) % 4;
        moved = true;
      } else if (input.justDown('MOVE_RIGHT')) {
        curC = (curC + 1) % 4;
        moved = true;
      } else if (input.justDown('MOVE_UP')) {
        curR = (curR + 2) % 3;
        moved = true;
      } else if (input.justDown('MOVE_DOWN')) {
        curR = (curR + 1) % 3;
        moved = true;
      } else if (input.justDown('PRIMARY') || input.justDown('INTERACT')) {
        const tile = grid[curR][curC];
        if (!tile.fixed) {
          tile.mask = rotateMask(tile.mask);
          AudioService.playSfx('gather');
          draw();
        }
      }
      if (moved) {
        AudioService.playSfx('ui');
        draw();
      }
    },
    destroy: () => {
      g.destroy();
      info.destroy();
      labels.forEach((l) => l.destroy());
    },
  };
}
