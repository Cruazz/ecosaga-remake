import Phaser from 'phaser';
import { registerPlaceholderTextures } from '../services/AssetManifest';
import { registerPixelFonts } from '../services/PixelFont';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  create(): void {
    registerPixelFonts(this);
    registerPlaceholderTextures(this);
    this.scene.start('Title');
  }
}
