import Phaser from 'phaser';
import { createDefaultSettings, createNewGameState } from '../core/GameState';
import {
  clearSaveForNewGame,
  loadBackupSave,
  loadFromStorage,
  saveToStorage,
} from '../core/SaveSystem';
import { AudioService } from '../services/AudioService';
import { showConfirmOverlay, showCreditsOverlay, showSettingsOverlay } from '../ui/ModalPanels';
import { addPixelText, createPanelShell, createPixelButton } from '../ui/PixelTheme';

const C = {
  sky: 0x4f9bca,
  skyLight: 0x91c8dc,
  cloud: 0xe6f0e7,
  mountain: 0x6b9a55,
  mountainDark: 0x456f45,
  grass: 0x74b84e,
  grassLight: 0xa5d45d,
  soil: 0x68513e,
  roof: 0x9b493e,
  wall: 0xf0dbac,
  gold: 0xd3a253,
  dark: 0x202127,
  pink: 0xe52f82,
};

export class TitleScene extends Phaser.Scene {
  private modal?: Phaser.GameObjects.Container;
  private tempSettings = createDefaultSettings();

  constructor() {
    super('Title');
  }

  create(): void {
    this.drawBackdrop();
    this.drawLogo();

    const saveCheck = loadFromStorage();
    if (saveCheck.status === 'ok') {
      this.tempSettings = saveCheck.state.settings;
    }
    AudioService.attachSettings(this.tempSettings);
    this.input.once('pointerdown', () => AudioService.unlock());
    this.input.keyboard?.once('keydown', () => AudioService.unlock());

    if (saveCheck.status === 'corrupt') {
      this.showCorruptRecovery(saveCheck.error, saveCheck.rawBackup);
    }

    const hasValidSave = saveCheck.status === 'ok';
    this.makeHexButton(
      240,
      128,
      hasValidSave ? 'CONTINUE' : 'PLAY',
      () => {
        if (this.modal) return;
        AudioService.playSfx('ui');
        if (hasValidSave) {
          this.scene.start('World', { state: saveCheck.state, fresh: false });
        } else {
          const freshState = createNewGameState();
          freshState.settings = this.tempSettings;
          saveToStorage(freshState);
          this.scene.start('World', { state: freshState, fresh: true });
        }
      },
      true,
    );

    if (hasValidSave) {
      this.makeHexButton(
        240,
        162,
        'NEW GAME',
        () => {
          if (this.modal) return;
          AudioService.playSfx('ui');
          this.modal = showConfirmOverlay(
            this,
            'START NEW GAME?',
            'Starting a new journey moves your previous save to backup and begins Chapter 1 anew.',
            'START NEW',
            () => {
              this.modal = undefined;
              clearSaveForNewGame();
              const freshState = createNewGameState();
              freshState.settings = this.tempSettings;
              saveToStorage(freshState);
              this.scene.start('World', { state: freshState, fresh: true });
            },
            () => {
              this.modal = undefined;
            },
          );
        },
        false,
      );
    }

    this.makeHexButton(
      240,
      hasValidSave ? 190 : 164,
      'SETTINGS',
      () => {
        if (this.modal) return;
        AudioService.playSfx('ui');
        const settingsRef =
          saveCheck.status === 'ok' ? saveCheck.state.settings : this.tempSettings;
        this.modal = showSettingsOverlay(
          this,
          settingsRef,
          () => {
            if (saveCheck.status === 'ok') saveToStorage(saveCheck.state);
          },
          () => {
            this.modal = undefined;
          },
        );
      },
      false,
    );

    this.makeHexButton(
      240,
      hasValidSave ? 218 : 194,
      'CREDITS',
      () => {
        if (this.modal) return;
        AudioService.playSfx('ui');
        this.modal = showCreditsOverlay(this, () => {
          this.modal = undefined;
        });
      },
      false,
    );

    const footerBg = this.add.graphics();
    footerBg.fillStyle(0x141923, 0.72);
    footerBg.fillRect(28, 244, 424, 22);
    footerBg.lineStyle(1, 0x8a693b, 0.65);
    footerBg.strokeRect(28, 244, 424, 22);

    this.add.existing(
      addPixelText(
        this,
        240,
        255,
        'A/D MOVE   E TALK   J GATHER   TAB BAG   C CODEX   F FULLSCREEN',
        { variant: 'light', originX: 0.5, originY: 0.5 },
      ),
    );
  }

  private showCorruptRecovery(errorMsg: string, rawBackup: string): void {
    const box = createPanelShell(
      this,
      54,
      36,
      372,
      194,
      'SAVE RECOVERY',
      'Saved data could not be read cleanly. Backup preserved.',
    );
    this.modal = box;
    box.add(
      addPixelText(
        this,
        240,
        104,
        `Error: ${errorMsg}\nChoose Restore Backup, Download JSON, or Start Fresh.`,
        {
          variant: 'light',
          originX: 0.5,
          originY: 0.5,
          maxWidthPx: 332,
          align: 'center',
          lineSpacing: 4,
        },
      ),
    );
    createPixelButton(this, box, 146, 152, 138, 18, 'RESTORE BACKUP', () => {
      const backup = loadBackupSave();
      if (backup.status === 'ok') {
        saveToStorage(backup.state);
        box.destroy(true);
        this.modal = undefined;
        this.scene.restart();
      }
    });
    createPixelButton(this, box, 334, 152, 138, 18, 'DOWNLOAD JSON', () => {
      const blob = new Blob([rawBackup || '{}'], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'ecosaga-save-diagnostic.json';
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    });
    createPixelButton(this, box, 240, 192, 152, 18, 'START FRESH SAVE', () => {
      clearSaveForNewGame();
      const freshState = createNewGameState();
      saveToStorage(freshState);
      box.destroy(true);
      this.modal = undefined;
      this.scene.restart();
    });
  }

  private drawBackdrop(): void {
    const g = this.add.graphics();
    g.fillGradientStyle(C.sky, C.sky, C.skyLight, C.skyLight, 1);
    g.fillRect(0, 0, 480, 270);

    const cloud = (x: number, y: number, w: number): void => {
      g.fillStyle(C.cloud, 0.92);
      g.fillRect(x + 8, y, w - 16, 5);
      g.fillRect(x + 3, y + 5, w - 6, 7);
      g.fillRect(x, y + 12, w, 5);
      g.fillStyle(0xbad6d9, 0.78);
      g.fillRect(x + 8, y + 17, w - 16, 3);
    };
    cloud(16, 32, 92);
    cloud(174, 20, 66);
    cloud(356, 38, 100);
    cloud(100, 82, 76);
    cloud(284, 75, 82);

    g.fillStyle(C.mountainDark);
    g.fillPoints(
      [
        new Phaser.Geom.Point(0, 190),
        new Phaser.Geom.Point(0, 124),
        new Phaser.Geom.Point(32, 150),
        new Phaser.Geom.Point(72, 94),
        new Phaser.Geom.Point(115, 143),
        new Phaser.Geom.Point(162, 108),
        new Phaser.Geom.Point(220, 161),
        new Phaser.Geom.Point(274, 113),
        new Phaser.Geom.Point(322, 154),
        new Phaser.Geom.Point(375, 98),
        new Phaser.Geom.Point(429, 150),
        new Phaser.Geom.Point(480, 112),
        new Phaser.Geom.Point(480, 218),
      ],
      true,
    );
    g.fillStyle(C.mountain);
    g.fillPoints(
      [
        new Phaser.Geom.Point(0, 192),
        new Phaser.Geom.Point(0, 145),
        new Phaser.Geom.Point(28, 161),
        new Phaser.Geom.Point(74, 108),
        new Phaser.Geom.Point(116, 153),
        new Phaser.Geom.Point(164, 125),
        new Phaser.Geom.Point(218, 170),
        new Phaser.Geom.Point(276, 128),
        new Phaser.Geom.Point(323, 165),
        new Phaser.Geom.Point(375, 113),
        new Phaser.Geom.Point(431, 160),
        new Phaser.Geom.Point(480, 127),
        new Phaser.Geom.Point(480, 222),
      ],
      true,
    );

    g.fillStyle(C.grass);
    g.fillRect(0, 190, 480, 80);
    g.fillStyle(C.grassLight);
    g.fillRect(0, 190, 480, 4);
    g.fillStyle(C.soil);
    g.fillRect(0, 240, 480, 30);
    g.fillStyle(0x4b3d32);
    for (let x = 0; x < 480; x += 32) {
      g.fillRect(x + (x % 3) * 3, 246 + (x % 2) * 6, 22, 4);
    }

    this.drawHouse(g, 332, 145);
    this.drawPine(g, 444, 148, 1.25);
    this.drawPine(g, 462, 163, 0.92);
    this.drawFlower(g, 46, 208);
    this.drawFlower(g, 73, 222);
    this.drawFlower(g, 295, 216);
    this.drawSolarPanel(g, 354, 149);
  }

  private drawHouse(g: Phaser.GameObjects.Graphics, x: number, y: number): void {
    g.fillStyle(0x513b35);
    g.fillRect(x + 3, y + 24, 90, 38);
    g.fillStyle(C.wall);
    g.fillRect(x + 9, y + 27, 78, 34);
    g.fillStyle(C.roof);
    g.fillPoints(
      [
        new Phaser.Geom.Point(x, y + 28),
        new Phaser.Geom.Point(x + 18, y),
        new Phaser.Geom.Point(x + 80, y),
        new Phaser.Geom.Point(x + 96, y + 28),
        new Phaser.Geom.Point(x + 86, y + 28),
        new Phaser.Geom.Point(x + 78, y + 12),
        new Phaser.Geom.Point(x + 20, y + 12),
        new Phaser.Geom.Point(x + 12, y + 28),
      ],
      true,
    );
    g.fillStyle(0x6bb8cf);
    g.fillRect(x + 48, y + 37, 15, 13);
    g.lineStyle(2, 0x9b493e);
    g.strokeRect(x + 47, y + 36, 17, 15);
    g.lineBetween(x + 55, y + 37, x + 55, y + 50);
    g.lineBetween(x + 48, y + 43, x + 63, y + 43);
    g.fillStyle(C.roof);
    g.fillRect(x + 18, y + 41, 12, 20);
    g.fillStyle(0x503e38);
    g.fillRect(x + 23, y + 50, 2, 2);
    g.fillStyle(0xa98b5a);
    g.fillRect(x + 6, y + 62, 86, 4);
  }

  private drawSolarPanel(g: Phaser.GameObjects.Graphics, x: number, y: number): void {
    g.fillStyle(0x31507a);
    g.fillPoints(
      [
        new Phaser.Geom.Point(x, y),
        new Phaser.Geom.Point(x + 38, y + 2),
        new Phaser.Geom.Point(x + 43, y + 22),
        new Phaser.Geom.Point(x + 5, y + 20),
      ],
      true,
    );
    g.lineStyle(1, 0x8cb9d0, 0.9);
    g.strokePoints(
      [
        new Phaser.Geom.Point(x, y),
        new Phaser.Geom.Point(x + 38, y + 2),
        new Phaser.Geom.Point(x + 43, y + 22),
        new Phaser.Geom.Point(x + 5, y + 20),
      ],
      true,
    );
    g.lineBetween(x + 13, y + 1, x + 17, y + 21);
    g.lineBetween(x + 27, y + 1, x + 30, y + 22);
    g.lineBetween(x + 2, y + 10, x + 41, y + 12);
  }

  private drawPine(g: Phaser.GameObjects.Graphics, x: number, y: number, s: number): void {
    g.fillStyle(0x704b36);
    g.fillRect(x + 5 * s, y + 30 * s, 5 * s, 12 * s);
    g.fillStyle(0x315e48);
    g.fillPoints(
      [
        new Phaser.Geom.Point(x, y + 30 * s),
        new Phaser.Geom.Point(x + 8 * s, y),
        new Phaser.Geom.Point(x + 16 * s, y + 30 * s),
      ],
      true,
    );
    g.fillStyle(0x477b4e);
    g.fillPoints(
      [
        new Phaser.Geom.Point(x + 3 * s, y + 25 * s),
        new Phaser.Geom.Point(x + 8 * s, y + 8 * s),
        new Phaser.Geom.Point(x + 13 * s, y + 25 * s),
      ],
      true,
    );
  }

  private drawFlower(g: Phaser.GameObjects.Graphics, x: number, y: number): void {
    g.fillStyle(0x477a3d);
    g.fillRect(x + 3, y + 4, 2, 9);
    g.fillStyle(0xf0dfae);
    g.fillRect(x, y, 3, 3);
    g.fillRect(x + 5, y, 3, 3);
    g.fillRect(x + 2, y - 3, 3, 3);
    g.fillRect(x + 2, y + 3, 3, 3);
    g.fillStyle(0xd3a253);
    g.fillRect(x + 3, y + 1, 2, 2);
  }

  private drawLogo(): void {
    const banner = this.add.graphics();
    banner.fillStyle(0x162235, 0.72);
    banner.fillRect(114, 24, 252, 60);
    banner.lineStyle(2, C.gold);
    banner.strokeRect(114, 24, 252, 60);

    // 2x crisp pixel title
    this.add.existing(
      addPixelText(this, 240, 44, 'ECO SAGA', {
        variant: 'gold',
        scale: 2,
        originX: 0.5,
        originY: 0.5,
      }),
    );
    this.add.existing(
      addPixelText(this, 240, 68, 'DAWN OF HARMONY', {
        variant: 'light',
        originX: 0.5,
        originY: 0.5,
      }),
    );
  }

  private makeHexButton(
    x: number,
    y: number,
    label: string,
    action: () => void,
    primary: boolean,
  ): void {
    const g = this.add.graphics();
    const w = primary ? 118 : 100;
    const h = primary ? 27 : 22;
    const fill = primary ? C.pink : C.dark;
    g.fillStyle(0x6c2745);
    g.fillPoints(
      [
        new Phaser.Geom.Point(x - w / 2 + 5, y - h / 2 + 3),
        new Phaser.Geom.Point(x + w / 2 - 5, y - h / 2 + 3),
        new Phaser.Geom.Point(x + w / 2, y),
        new Phaser.Geom.Point(x + w / 2 - 5, y + h / 2 + 2),
        new Phaser.Geom.Point(x - w / 2 + 5, y + h / 2 + 2),
        new Phaser.Geom.Point(x - w / 2, y),
      ],
      true,
    );
    g.fillStyle(fill);
    g.fillPoints(
      [
        new Phaser.Geom.Point(x - w / 2 + 5, y - h / 2),
        new Phaser.Geom.Point(x + w / 2 - 5, y - h / 2),
        new Phaser.Geom.Point(x + w / 2, y),
        new Phaser.Geom.Point(x + w / 2 - 5, y + h / 2),
        new Phaser.Geom.Point(x - w / 2 + 5, y + h / 2),
        new Phaser.Geom.Point(x - w / 2, y),
      ],
      true,
    );
    g.lineStyle(2, primary ? 0xffb8d2 : C.gold, 1);
    g.strokePoints(
      [
        new Phaser.Geom.Point(x - w / 2 + 5, y - h / 2),
        new Phaser.Geom.Point(x + w / 2 - 5, y - h / 2),
        new Phaser.Geom.Point(x + w / 2, y),
        new Phaser.Geom.Point(x + w / 2 - 5, y + h / 2),
        new Phaser.Geom.Point(x - w / 2 + 5, y + h / 2),
        new Phaser.Geom.Point(x - w / 2, y),
      ],
      true,
    );
    const text = addPixelText(this, x, y, label, {
      variant: 'light',
      originX: 0.5,
      originY: 0.5,
    });
    this.add.existing(text);
    const zone = this.add.zone(x, y, w, h).setInteractive({ useHandCursor: true });
    zone.on('pointerover', () => {
      g.setAlpha(0.84);
      text.setY(Math.round(y) - 1);
    });
    zone.on('pointerout', () => {
      g.setAlpha(1);
      text.setY(Math.round(y));
    });
    zone.on('pointerdown', action);
  }
}
