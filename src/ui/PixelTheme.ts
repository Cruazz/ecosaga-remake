import Phaser from 'phaser';
import { PIXEL_FONT_KEYS, sanitizePixelText, type PixelFontVariant } from '../services/PixelFont';

export const UI_PALETTE = {
  backdrop: 0x0e141f,
  panelBg: 0x1d2026,
  panelInner: 0x262930,
  gold: 0xd6a654,
  goldDim: 0x8a693b,
  leafDark: 0x526e3c,
  leafLight: 0x7e9d4f,
  buttonBg: 0x4a3e2e,
  buttonHover: 0x67533b,
  buttonDisabled: 0x2e2f35,
  textLight: '#f5ecd8',
  textGold: '#f0ca75',
  textMuted: '#b8ae99',
  textGood: '#9cd98c',
  textWarn: '#f29b68',
};

export interface PixelTextOptions {
  variant?: PixelFontVariant;
  scale?: 1 | 2;
  originX?: number;
  originY?: number;
  maxWidthPx?: number;
  align?: 'left' | 'center' | 'right';
  lineSpacing?: number;
}

export function wrapPixelText(raw: string, maxChars: number): string {
  const clean = sanitizePixelText(raw);
  if (maxChars <= 4) return clean;
  const paragraphs = clean.split('\n');
  const out: string[] = [];

  for (const para of paragraphs) {
    const words = para.split(' ');
    let line = '';
    for (const word of words) {
      if (!line) {
        if (word.length > maxChars) {
          for (let i = 0; i < word.length; i += maxChars) {
            out.push(word.slice(i, i + maxChars));
          }
          line = '';
        } else {
          line = word;
        }
      } else if (line.length + 1 + word.length <= maxChars) {
        line += ` ${word}`;
      } else {
        out.push(line);
        if (word.length > maxChars) {
          for (let i = 0; i < word.length; i += maxChars) {
            out.push(word.slice(i, i + maxChars));
          }
          line = '';
        } else {
          line = word;
        }
      }
    }
    if (line || para === '') out.push(line);
  }
  return out.join('\n');
}

export function addPixelText(
  scene: Phaser.Scene,
  x: number,
  y: number,
  rawText: string,
  opts: PixelTextOptions = {},
): Phaser.GameObjects.BitmapText {
  const variant = opts.variant ?? 'light';
  const scale = opts.scale ?? 1;
  const charW = 6 * scale;
  const text = opts.maxWidthPx
    ? wrapPixelText(rawText, Math.floor(opts.maxWidthPx / charW))
    : sanitizePixelText(rawText);

  const align =
    opts.align === 'center'
      ? Phaser.GameObjects.BitmapText.ALIGN_CENTER
      : opts.align === 'right'
        ? Phaser.GameObjects.BitmapText.ALIGN_RIGHT
        : Phaser.GameObjects.BitmapText.ALIGN_LEFT;

  const bmp = scene.add.bitmapText(
    Math.round(x),
    Math.round(y),
    PIXEL_FONT_KEYS[variant],
    text,
    6 * scale,
    align,
  );
  bmp.setOrigin(opts.originX ?? 0, opts.originY ?? 0);
  if (opts.lineSpacing !== undefined) {
    bmp.setLineSpacing(opts.lineSpacing);
  }
  return bmp;
}

export function drawLeafVines(
  g: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  w: number,
  h: number,
  restoredRatio = 0.35,
): void {
  const leafCount = restoredRatio > 0.6 ? 5 : 4;
  const vine = (sx: number, sy: number, dx: number, dy: number): void => {
    g.lineStyle(1, 0x9f7842, 0.95);
    g.lineBetween(sx, sy, sx + dx, sy + dy);
    for (let i = 1; i <= leafCount; i++) {
      const px = sx + (dx * i) / (leafCount + 1);
      const py = sy + (dy * i) / (leafCount + 1);
      const side = i % 2 ? -1 : 1;
      g.fillStyle(i % 2 ? UI_PALETTE.leafDark : UI_PALETTE.leafLight);
      g.fillPoints(
        [
          new Phaser.Geom.Point(px, py),
          new Phaser.Geom.Point(px + side * 4, py - 2),
          new Phaser.Geom.Point(px + side * 6, py),
          new Phaser.Geom.Point(px + side * 2, py + 2),
        ],
        true,
      );
      g.fillStyle(restoredRatio > 0.6 ? 0xebcb79 : 0xc29e5a);
      g.fillRect(px - 1, py - 1, 2, 2);
    }
  };
  vine(x + 5, y + 24, 13, -18);
  vine(x + 5, y + h - 24, 13, 18);
  vine(x + w - 5, y + 24, -13, -18);
  vine(x + w - 5, y + h - 24, -13, 18);
}

export function createPanelShell(
  scene: Phaser.Scene,
  x: number,
  y: number,
  w: number,
  h: number,
  title: string,
  subtitle = '',
  restoredRatio = 0.35,
  onClose?: () => void,
  depth = 120,
): Phaser.GameObjects.Container {
  const box = scene.add.container(0, 0).setDepth(depth).setScrollFactor(0);
  const g = scene.add.graphics();
  g.fillStyle(UI_PALETTE.backdrop, 0.82);
  g.fillRect(0, 0, 480, 270);
  g.fillStyle(UI_PALETTE.panelBg, 0.98);
  g.fillRect(x, y, w, h);
  g.lineStyle(2, UI_PALETTE.gold);
  g.strokeRect(x, y, w, h);
  g.lineStyle(1, UI_PALETTE.goldDim);
  g.strokeRect(x + 4, y + 4, w - 8, h - 8);
  drawLeafVines(g, x, y, w, h, restoredRatio);
  box.add(g);

  const blocker = scene.add.zone(240, 135, 480, 270).setScrollFactor(0).setInteractive();
  box.addAt(blocker, 0);

  box.add(
    addPixelText(scene, x + w / 2, y + 12, title, {
      variant: 'gold',
      originX: 0.5,
      originY: 0.5,
      maxWidthPx: w - 56,
      align: 'center',
    }),
  );
  if (subtitle) {
    box.add(
      addPixelText(scene, x + w / 2, y + 25, subtitle, {
        variant: 'light',
        originX: 0.5,
        originY: 0.5,
        maxWidthPx: w - 48,
        align: 'center',
      }),
    );
  }
  if (onClose) {
    createPixelButton(scene, box, x + w - 16, y + 13, 16, 13, 'X', onClose);
  }
  return box;
}

export function createPixelButton(
  scene: Phaser.Scene,
  parent: Phaser.GameObjects.Container,
  x: number,
  y: number,
  w: number,
  h: number,
  label: string,
  onClick: () => void,
  disabled = false,
): Phaser.GameObjects.BitmapText {
  const g = scene.add.graphics();
  const draw = (hover: boolean): void => {
    g.clear();
    g.fillStyle(
      disabled ? UI_PALETTE.buttonDisabled : hover ? UI_PALETTE.buttonHover : UI_PALETTE.buttonBg,
    );
    g.fillRect(x - w / 2, y - h / 2, w, h);
    g.lineStyle(1, disabled ? 0x5c5548 : hover ? 0xf2cf79 : UI_PALETTE.gold);
    g.strokeRect(x - w / 2, y - h / 2, w, h);
  };
  draw(false);
  parent.add(g);

  const text = addPixelText(scene, x, y, label, {
    variant: disabled ? 'muted' : 'light',
    originX: 0.5,
    originY: 0.5,
  });
  parent.add(text);

  if (!disabled) {
    const zone = scene.add
      .zone(x, y, w, h)
      .setScrollFactor(parent.scrollFactorX, parent.scrollFactorY)
      .setInteractive({ useHandCursor: true });
    zone.on('pointerover', () => {
      draw(true);
      text.setY(Math.round(y) - 1);
    });
    zone.on('pointerout', () => {
      draw(false);
      text.setY(Math.round(y));
    });
    zone.on('pointerdown', onClick);
    parent.add(zone);
  }
  return text;
}
