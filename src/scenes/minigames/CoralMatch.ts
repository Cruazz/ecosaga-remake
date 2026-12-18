import { AudioService } from '../../services/AudioService';
import { addPixelText } from '../../ui/PixelTheme';
import type { MinigameContext, MinigameInstance } from './types';

interface CoralCard {
  id: string;
  label: string;
  habitat: string;
  shape: string;
}

const CARDS: CoralCard[] = [
  { id: 'elkhorn', label: 'Elkhorn', habitat: 'SHALLOW SURGE', shape: '[Y]' },
  { id: 'brain', label: 'Brain', habitat: 'MID SLOPE', shape: '[O]' },
  { id: 'staghorn', label: 'Staghorn', habitat: 'CLEAR LAGOON', shape: '[T]' },
  { id: 'sea_fan', label: 'Sea Fan', habitat: 'GENTLE FLOW', shape: '[F]' },
];

export function createCoralMatch(ctx: MinigameContext): MinigameInstance {
  const { scene, input, easy, onWin, onLose, setGoalText } = ctx;
  let siteIdx = 0;
  let choiceIdx = 0;
  let mistakes = 0;
  const maxMistakes = easy ? 4 : 3;

  const g = scene.add.graphics();
  const siteText = addPixelText(scene, 240, 108, '', {
    variant: 'blue',
    originX: 0.5,
    originY: 0.5,
  });
  const subText = addPixelText(
    scene,
    240,
    126,
    'A/D: Pick Coral Card - J/E: Outplant to Reef Site',
    { variant: 'light', originX: 0.5, originY: 0.5 },
  );

  const cardTexts = CARDS.map((c, i) =>
    addPixelText(scene, 105 + i * 90, 174, `${c.shape}\n${c.label}\n${c.habitat.split(' ')[0]}`, {
      variant: 'light',
      originX: 0.5,
      originY: 0.5,
      align: 'center',
      lineSpacing: 2,
    }),
  );

  const draw = (): void => {
    const target = CARDS[siteIdx];
    siteText.setText(`REEF SITE ${siteIdx + 1}/4: ${target.habitat} - Needs ${target.shape}`);
    setGoalText(`Sites restored: ${siteIdx}/4   Mismatches: ${mistakes}/${maxMistakes}`);

    g.clear();
    CARDS.forEach((_c, i) => {
      const cx = 105 + i * 90;
      g.fillStyle(i === choiceIdx ? 0x2f5f75 : 0x223240);
      g.fillRect(cx - 40, 148, 80, 52);
      g.lineStyle(i === choiceIdx ? 2 : 1, i === choiceIdx ? 0xf2cf79 : 0x67889e);
      g.strokeRect(cx - 40, 148, 80, 52);
    });
  };
  draw();

  return {
    update: () => {
      if (input.justDown('MOVE_LEFT')) {
        choiceIdx = (choiceIdx + CARDS.length - 1) % CARDS.length;
        AudioService.playSfx('ui');
        draw();
      } else if (input.justDown('MOVE_RIGHT')) {
        choiceIdx = (choiceIdx + 1) % CARDS.length;
        AudioService.playSfx('ui');
        draw();
      } else if (input.justDown('PRIMARY') || input.justDown('INTERACT')) {
        if (choiceIdx === siteIdx) {
          siteIdx += 1;
          AudioService.playSfx('harvest');
          if (siteIdx >= CARDS.length) {
            onWin(100);
            return;
          }
        } else {
          mistakes += 1;
          AudioService.playSfx('fail');
          if (mistakes >= maxMistakes) {
            onLose('Corals did not attach to mismatched reef conditions.');
            return;
          }
        }
        draw();
      }
    },
    destroy: () => {
      g.destroy();
      siteText.destroy();
      subText.destroy();
      cardTexts.forEach((t) => t.destroy());
    },
  };
}
