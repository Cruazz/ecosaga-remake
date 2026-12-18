import Phaser from 'phaser';
import type { EndingId } from '../content/types';
import type { GameStateV2 } from '../core/GameState';
import { AudioService } from '../services/AudioService';
import { addPixelText, createPanelShell, createPixelButton } from '../ui/PixelTheme';

const ENDING_COPY: Record<EndingId, { title: string; subtitle: string; body: string }> = {
  dawn_of_harmony: {
    title: 'ENDING I: DAWN OF HARMONY',
    subtitle: 'Four-Region Average Pollution: 0-20',
    body: 'Clean solar grids, young forest canopies, recycled materials, and living coral reefs now carry the village forward together. Residents gather in the bright plaza because stewardship has become a shared habit.',
  },
  fragile_peace: {
    title: 'ENDING II: FRAGILE PEACE',
    subtitle: 'Four-Region Average Pollution: 21-50',
    body: 'Clearer skies and returning wildlife show how far the village has come. Several areas still need steady care - planted groves, cleaner sorting, or reef protection - and recovery stays alive through daily attention.',
  },
  long_road_ahead: {
    title: 'ENDING III: LONG ROAD AHEAD',
    subtitle: 'Four-Region Average Pollution: Above 50',
    body: 'The Harmony Beacon lights with a gentle pulse, marking the first steps you have already achieved. Pollution still lingers across the valley, yet every tool, tree plot, and station stays ready if you continue restoring.',
  },
};

export class EndingScene extends Phaser.Scene {
  private ending: EndingId = 'fragile_peace';
  private average = 35;
  private savedState?: GameStateV2;

  constructor() {
    super('Ending');
  }

  init(data: { ending: EndingId; average: number; state: GameStateV2 }): void {
    this.ending = data.ending;
    this.average = data.average;
    this.savedState = data.state;
  }

  create(): void {
    AudioService.playSfx('success');
    const g = this.add.graphics();
    g.fillGradientStyle(
      this.ending === 'dawn_of_harmony' ? 0x2f8ac2 : 0x2e4a6d,
      this.ending === 'dawn_of_harmony' ? 0x2f8ac2 : 0x2e4a6d,
      0x99d0dd,
      0x99d0dd,
      1,
    );
    g.fillRect(0, 0, 480, 270);

    const copy = ENDING_COPY[this.ending];
    const box = createPanelShell(
      this,
      28,
      20,
      424,
      230,
      copy.title,
      `${copy.subtitle} - Average: ${this.average}`,
      this.ending === 'dawn_of_harmony' ? 0.95 : 0.5,
    );

    box.add(
      addPixelText(sceneSafe(this), 240, 114, copy.body, {
        variant: 'light',
        originX: 0.5,
        originY: 0.5,
        maxWidthPx: 372,
        align: 'center',
        lineSpacing: 4,
      }),
    );

    if (this.savedState) {
      const m = this.savedState.meters;
      box.add(
        addPixelText(
          this,
          240,
          178,
          `Ch1 Air ${m['chapter-1']}  -  Ch2 Forest ${m['chapter-2']}  -  Ch3 Waste ${m['chapter-3']}  -  Ch4 Ocean ${m['chapter-4']}`,
          { variant: 'gold', originX: 0.5, originY: 0.5 },
        ),
      );
    }

    createPixelButton(this, box, 150, 218, 144, 19, 'CONTINUE EXPLORING', () => {
      this.scene.start('World', { state: this.savedState, fresh: false });
    });
    createPixelButton(this, box, 330, 218, 134, 19, 'RETURN TO TITLE', () => {
      this.scene.start('Title');
    });
  }
}

function sceneSafe(s: Phaser.Scene): Phaser.Scene {
  return s;
}
