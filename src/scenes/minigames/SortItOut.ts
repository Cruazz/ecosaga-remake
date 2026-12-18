import { AudioService } from '../../services/AudioService';
import { addPixelText } from '../../ui/PixelTheme';
import type { MinigameContext, MinigameInstance } from './types';

interface BinItem {
  label: string;
  bin: number;
  tag: string;
  color: number;
}

const STREAM: BinItem[] = [
  { label: 'BOTTLE', bin: 0, tag: '[P] PLASTIC', color: 0x64b5d1 },
  { label: 'CARDBOARD', bin: 1, tag: '[A] PAPER', color: 0xd9b879 },
  { label: 'TIN CAN', bin: 2, tag: '[M] METAL', color: 0xa2acb5 },
  { label: 'JAR', bin: 3, tag: '[G] GLASS', color: 0x7bc28d },
];

export function createSortItOut(ctx: MinigameContext): MinigameInstance {
  const { scene, input, easy, onWin, onLose, setGoalText } = ctx;
  const targetSorted = easy ? 7 : 10;
  let sorted = 0;
  let mistakes = 0;
  const maxMistakes = easy ? 4 : 3;
  let selectedBin = 0;
  let itemIdx = 0;
  let beltX = 95;
  const g = scene.add.graphics();

  const header = addPixelText(
    scene,
    240,
    96,
    'Press 1-4 (or A/D + J) to sort into the matching bin!',
    { variant: 'light', originX: 0.5, originY: 0.5 },
  );

  const itemText = addPixelText(scene, beltX, 130, '', {
    variant: 'gold',
    originX: 0.5,
    originY: 0.5,
    align: 'center',
  });

  const binLabels = ['1:PLASTIC [P]', '2:PAPER [A]', '3:METAL [M]', '4:GLASS [G]'].map((lbl, i) =>
    addPixelText(scene, 105 + i * 90, 196, lbl, {
      variant: 'light',
      originX: 0.5,
      originY: 0.5,
    }),
  );

  const refresh = (): void => {
    setGoalText(`Sorted: ${sorted}/${targetSorted}   Errors: ${mistakes}/${maxMistakes}`);
    const cur = STREAM[itemIdx % STREAM.length];
    itemText.setText(`${cur.label}\n${cur.tag}`);
  };
  refresh();

  const submitBin = (bin: number): void => {
    const cur = STREAM[itemIdx % STREAM.length];
    if (cur.bin === bin) {
      sorted += 1;
      AudioService.playSfx('harvest');
      if (sorted >= targetSorted) {
        onWin(sorted);
        return;
      }
    } else {
      mistakes += 1;
      AudioService.playSfx('fail');
      if (mistakes >= maxMistakes) {
        onLose('Too many misrouted items contaminated the batch.');
        return;
      }
    }
    itemIdx += 1;
    beltX = 95;
    refresh();
  };

  return {
    update: (_time, delta) => {
      const speed = (easy ? 45 : 64) + sorted * 3;
      beltX += (speed * delta) / 1000;
      itemText.setX(Math.round(beltX));

      if (input.justDown('MOVE_LEFT')) selectedBin = (selectedBin + 3) % 4;
      if (input.justDown('MOVE_RIGHT')) selectedBin = (selectedBin + 1) % 4;
      if (input.justDown('HOTBAR_1')) submitBin(0);
      else if (input.justDown('HOTBAR_2')) submitBin(1);
      else if (input.justDown('HOTBAR_3')) submitBin(2);
      else if (input.justDown('HOTBAR_4')) submitBin(3);
      else if (input.justDown('PRIMARY') || input.justDown('INTERACT')) submitBin(selectedBin);

      if (beltX > 385) {
        mistakes += 1;
        AudioService.playSfx('fail');
        if (mistakes >= maxMistakes) {
          onLose('Items fell off the end of the conveyor.');
          return;
        }
        itemIdx += 1;
        beltX = 95;
        refresh();
      }

      g.clear();
      g.fillStyle(0x2a2f38);
      g.fillRect(72, 150, 336, 10);
      g.fillStyle(0x1f222a);
      g.fillRect(beltX - 40, 118, 80, 24);
      g.lineStyle(1, 0x8a693b);
      g.strokeRect(beltX - 40, 118, 80, 24);
      for (let i = 0; i < 4; i++) {
        const bx = 105 + i * 90;
        g.fillStyle(STREAM[i].color, 0.35);
        g.fillRect(bx - 40, 178, 80, 34);
        g.lineStyle(i === selectedBin ? 2 : 1, i === selectedBin ? 0xf2cf79 : 0x7b8391);
        g.strokeRect(bx - 40, 178, 80, 34);
      }
    },
    destroy: () => {
      g.destroy();
      header.destroy();
      itemText.destroy();
      binLabels.forEach((l) => l.destroy());
    },
  };
}
