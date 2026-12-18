import Phaser from 'phaser';
import { BootScene } from './scenes/BootScene';
import { EndingScene } from './scenes/EndingScene';
import { MinigameHostScene } from './scenes/minigames/MinigameHostScene';
import { TitleScene } from './scenes/TitleScene';
import { WorldScene } from './scenes/WorldScene';
import './style.css';

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game-root',
  width: 480,
  height: 270,
  backgroundColor: '#172d50',
  pixelArt: true,
  antialias: false,
  roundPixels: true,
  render: { pixelArt: true, antialias: false, roundPixels: true },
  scale: { mode: Phaser.Scale.NONE, width: 480, height: 270 },
  scene: [BootScene, TitleScene, WorldScene, MinigameHostScene, EndingScene],
});

function fitIntegerScale(): void {
  const ratio = Math.min(window.innerWidth / 480, window.innerHeight / 270);
  const zoom = Math.max(1, Math.floor(ratio));
  game.scale.setZoom(zoom);
  game.scale.refresh();
  const canvas = game.canvas;
  canvas.style.width = `${480 * zoom}px`;
  canvas.style.height = `${270 * zoom}px`;
}

window.addEventListener('resize', fitIntegerScale);
fitIntegerScale();
