import Phaser from 'phaser';
import { ITEMS } from '../../content/items';
import { MINIGAMES } from '../../content/minigames';
import type { MinigameId } from '../../content/types';
import { GameSession } from '../../core/GameSession';
import type { GameStateV2 } from '../../core/GameState';
import { getRetryCooldownRemainingMs, isAssistAvailable } from '../../core/MinigameResultSystem';
import { AudioService } from '../../services/AudioService';
import { InputService } from '../../services/InputService';
import { addPixelText, createPanelShell, createPixelButton } from '../../ui/PixelTheme';
import { createCoralMatch } from './CoralMatch';
import { createFilterChain } from './FilterChain';
import { createHeatControl } from './HeatControl';
import { createLightMirror } from './LightMirror';
import { createPlantingRhythm } from './PlantingRhythm';
import { createPlasticCatch } from './PlasticCatch';
import { createShadowHunt } from './ShadowHunt';
import { createSmogParry } from './SmogParry';
import { createSortItOut } from './SortItOut';
import type { MinigameContext, MinigameInstance } from './types';
import { createWireVillage } from './WireVillage';

const FACTORIES: Record<MinigameId, (ctx: MinigameContext) => MinigameInstance> = {
  smog_parry: createSmogParry,
  shadow_hunt: createShadowHunt,
  heat_control: createHeatControl,
  light_mirror: createLightMirror,
  wire_village: createWireVillage,
  planting_rhythm: createPlantingRhythm,
  sort_it_out: createSortItOut,
  filter_chain: createFilterChain,
  plastic_catch: createPlasticCatch,
  coral_match: createCoralMatch,
};

export class MinigameHostScene extends Phaser.Scene {
  private minigameId: MinigameId = 'smog_parry';
  private recipeId?: string;
  private session!: GameSession;
  private inputSvc!: InputService;

  private phase: 'intro' | 'playing' | 'result' = 'intro';
  private activeInstance?: MinigameInstance;
  private uiBox?: Phaser.GameObjects.Container;
  private goalText?: Phaser.GameObjects.BitmapText;
  private cooldownTimerText?: Phaser.GameObjects.BitmapText;

  constructor() {
    super('MinigameHost');
  }

  init(data: { minigameId: MinigameId; recipeId?: string; state: GameStateV2 }): void {
    this.minigameId = data.minigameId;
    this.recipeId = data.recipeId;
    this.session = new GameSession(data.state);
  }

  create(): void {
    this.inputSvc = new InputService(this, this.session.state.settings);
    AudioService.attachSettings(this.session.state.settings);
    const bg = this.add.graphics().setDepth(-1);
    bg.fillStyle(0x131924);
    bg.fillRect(0, 0, 480, 270);

    this.showIntro();
  }

  update(time: number, delta: number): void {
    if (this.phase === 'intro' && this.cooldownTimerText) {
      const rem = getRetryCooldownRemainingMs(this.session.state, this.minigameId, Date.now());
      if (rem > 0) {
        this.cooldownTimerText.setText(`Retry ready in ${Math.ceil(rem / 1000)}s...`);
      } else {
        this.cooldownTimerText = undefined;
        this.showIntro();
      }
    }

    if (this.phase === 'playing') {
      if (this.inputSvc.justDown('PAUSE')) {
        this.activeInstance?.destroy();
        this.activeInstance = undefined;
        this.returnToWorld();
        return;
      }
      this.activeInstance?.update(time, delta);
    } else if (this.inputSvc.justDown('PAUSE')) {
      this.returnToWorld();
    }
  }

  private showIntro(): void {
    this.phase = 'intro';
    this.uiBox?.destroy(true);
    const def = MINIGAMES[this.minigameId];
    const remMs = getRetryCooldownRemainingMs(this.session.state, this.minigameId, Date.now());
    const assist = isAssistAvailable(this.session.state, this.minigameId);

    const box = createPanelShell(
      this,
      30,
      18,
      420,
      234,
      def.name.toUpperCase(),
      def.goal,
      0.35,
      () => {
        this.returnToWorld();
      },
    );
    this.uiBox = box;

    box.add(
      addPixelText(this, 240, 108, `HINT: ${def.hint}\n\nCONTROLS: ${def.controls}`, {
        variant: 'light',
        originX: 0.5,
        originY: 0.5,
        maxWidthPx: 372,
        align: 'center',
        lineSpacing: 4,
      }),
    );

    if (remMs > 0) {
      this.cooldownTimerText = addPixelText(
        this,
        240,
        158,
        `Retry ready in ${Math.ceil(remMs / 1000)}s...`,
        { variant: 'warn', originX: 0.5, originY: 0.5 },
      );
      box.add(this.cooldownTimerText);
    } else {
      createPixelButton(this, box, assist ? 124 : 240, 184, 114, 19, 'START NORMAL', () => {
        this.startActivity(false);
      });
    }

    if (assist && remMs <= 0) {
      createPixelButton(this, box, 244, 184, 104, 19, 'EASY MODE', () => {
        this.startActivity(true);
      });
      createPixelButton(this, box, 362, 184, 104, 19, 'SKIP (NO BONUS)', () => {
        this.handleSkip();
      });
    }

    createPixelButton(this, box, 240, 222, 108, 17, 'CLOSE', () => {
      this.returnToWorld();
    });
  }

  private startActivity(easy: boolean): void {
    this.phase = 'playing';
    this.uiBox?.destroy(true);
    const def = MINIGAMES[this.minigameId];
    const exitFn = (): void => {
      this.activeInstance?.destroy();
      this.activeInstance = undefined;
      this.returnToWorld();
    };
    const frame = createPanelShell(
      this,
      28,
      14,
      424,
      242,
      def.name.toUpperCase(),
      '',
      0.35,
      exitFn,
      0,
    );
    this.uiBox = frame;

    this.goalText = addPixelText(this, 240, 50, def.goal, {
      variant: 'gold',
      originX: 0.5,
      originY: 0.5,
      maxWidthPx: 392,
      align: 'center',
    });
    frame.add(this.goalText);

    createPixelButton(this, frame, 240, 236, 98, 16, 'EXIT', () => {
      this.activeInstance?.destroy();
      this.activeInstance = undefined;
      this.returnToWorld();
    });

    const factory = FACTORIES[this.minigameId];
    this.activeInstance = factory({
      scene: this,
      input: this.inputSvc,
      easy,
      colorblind: this.session.state.settings.colorblindCues,
      reducedEffects: this.session.state.settings.reducedEffects,
      setGoalText: (txt) => this.goalText?.setText(txt),
      onWin: (score) => this.handleWin(score),
      onLose: (reason) => this.handleLose(reason),
    });
  }

  private handleWin(score?: number): void {
    this.activeInstance?.destroy();
    this.activeInstance = undefined;
    AudioService.playSfx('success');

    const res = this.session.completeMinigame(
      { id: this.minigameId, outcome: 'win', score },
      Date.now(),
    );
    let extraNote = '';
    if (this.minigameId === 'heat_control' && this.recipeId) {
      const mult = score ? Math.max(1, Math.min(1.5, score / 100)) : 1;
      const crafted = this.session.craft(this.recipeId, 'furnace', mult);
      if (crafted.ok && crafted.recipe) {
        extraNote = `\nSmelted ${crafted.producedQty}x ${crafted.recipe.name}!`;
      } else if (crafted.reason) {
        extraNote = `\nCraft status: ${crafted.reason}`;
      }
    } else if (res.rewardItemId && res.rewardQty > 0) {
      extraNote = `\nReplay reward: +${res.rewardQty} ${ITEMS[res.rewardItemId]?.name ?? res.rewardItemId}`;
    }

    this.showResult(
      'RESTORATION SUCCESS',
      `Activity cleared! Region pollution reduced.${extraNote}`,
      false,
    );
  }

  private handleLose(reason?: string): void {
    this.activeInstance?.destroy();
    this.activeInstance = undefined;
    AudioService.playSfx('fail');

    const res = this.session.completeMinigame({ id: this.minigameId, outcome: 'lose' }, Date.now());
    const lossLine =
      res.lostQty > 0 && res.lostItemId
        ? `\nBounded loss: -${res.lostQty} ${ITEMS[res.lostItemId]?.name ?? res.lostItemId}`
        : '\nNo resource lost.';
    const assistLine = res.easyOrSkipUnlocked
      ? '\nEasy Mode and Skip are now unlocked on retry!'
      : '\nRetry unlocks after a 10-second cooldown.';

    this.showResult(
      'NOT QUITE THERE',
      `${reason ?? 'Attempt fell short.'}${lossLine}${assistLine}`,
      true,
    );
  }

  private handleSkip(): void {
    this.session.completeMinigame({ id: this.minigameId, outcome: 'skipped' }, Date.now());
    if (this.minigameId === 'heat_control' && this.recipeId) {
      this.session.craft(this.recipeId, 'furnace', 1);
    }
    this.showResult(
      'OBJECTIVE SKIPPED',
      'Quest objective advanced without win bonus or extra penalty.',
      false,
    );
  }

  private showResult(title: string, message: string, allowRetry: boolean): void {
    this.phase = 'result';
    this.uiBox?.destroy(true);
    const box = createPanelShell(this, 48, 44, 384, 182, title);
    this.uiBox = box;
    box.add(
      addPixelText(this, 240, 114, message, {
        variant: 'light',
        originX: 0.5,
        originY: 0.5,
        maxWidthPx: 344,
        align: 'center',
        lineSpacing: 4,
      }),
    );
    if (allowRetry) {
      createPixelButton(this, box, 164, 190, 118, 19, 'RETRY SCREEN', () => {
        this.showIntro();
      });
      createPixelButton(this, box, 316, 190, 118, 19, 'RETURN', () => {
        this.returnToWorld();
      });
    } else {
      createPixelButton(this, box, 240, 190, 134, 19, 'CONTINUE', () => {
        this.returnToWorld();
      });
    }
  }

  private returnToWorld(): void {
    this.scene.start('World', { state: this.session.state, fresh: false });
  }
}
