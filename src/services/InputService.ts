import Phaser from 'phaser';
import type { LogicalAction, SettingsState } from '../core/GameState';

const CODE_LOOKUP: Record<string, number> = {
  A: Phaser.Input.Keyboard.KeyCodes.A,
  B: Phaser.Input.Keyboard.KeyCodes.B,
  C: Phaser.Input.Keyboard.KeyCodes.C,
  D: Phaser.Input.Keyboard.KeyCodes.D,
  E: Phaser.Input.Keyboard.KeyCodes.E,
  F: Phaser.Input.Keyboard.KeyCodes.F,
  G: Phaser.Input.Keyboard.KeyCodes.G,
  H: Phaser.Input.Keyboard.KeyCodes.H,
  I: Phaser.Input.Keyboard.KeyCodes.I,
  J: Phaser.Input.Keyboard.KeyCodes.J,
  K: Phaser.Input.Keyboard.KeyCodes.K,
  L: Phaser.Input.Keyboard.KeyCodes.L,
  M: Phaser.Input.Keyboard.KeyCodes.M,
  N: Phaser.Input.Keyboard.KeyCodes.N,
  O: Phaser.Input.Keyboard.KeyCodes.O,
  P: Phaser.Input.Keyboard.KeyCodes.P,
  Q: Phaser.Input.Keyboard.KeyCodes.Q,
  R: Phaser.Input.Keyboard.KeyCodes.R,
  S: Phaser.Input.Keyboard.KeyCodes.S,
  T: Phaser.Input.Keyboard.KeyCodes.T,
  U: Phaser.Input.Keyboard.KeyCodes.U,
  V: Phaser.Input.Keyboard.KeyCodes.V,
  W: Phaser.Input.Keyboard.KeyCodes.W,
  X: Phaser.Input.Keyboard.KeyCodes.X,
  Y: Phaser.Input.Keyboard.KeyCodes.Y,
  Z: Phaser.Input.Keyboard.KeyCodes.Z,
  TAB: Phaser.Input.Keyboard.KeyCodes.TAB,
  ESC: Phaser.Input.Keyboard.KeyCodes.ESC,
  SPACE: Phaser.Input.Keyboard.KeyCodes.SPACE,
  ENTER: Phaser.Input.Keyboard.KeyCodes.ENTER,
  LEFT: Phaser.Input.Keyboard.KeyCodes.LEFT,
  RIGHT: Phaser.Input.Keyboard.KeyCodes.RIGHT,
  UP: Phaser.Input.Keyboard.KeyCodes.UP,
  DOWN: Phaser.Input.Keyboard.KeyCodes.DOWN,
  ONE: Phaser.Input.Keyboard.KeyCodes.ONE,
  TWO: Phaser.Input.Keyboard.KeyCodes.TWO,
  THREE: Phaser.Input.Keyboard.KeyCodes.THREE,
  FOUR: Phaser.Input.Keyboard.KeyCodes.FOUR,
  FIVE: Phaser.Input.Keyboard.KeyCodes.FIVE,
  SIX: Phaser.Input.Keyboard.KeyCodes.SIX,
  SEVEN: Phaser.Input.Keyboard.KeyCodes.SEVEN,
  EIGHT: Phaser.Input.Keyboard.KeyCodes.EIGHT,
  NINE: Phaser.Input.Keyboard.KeyCodes.NINE,
  ZERO: Phaser.Input.Keyboard.KeyCodes.ZERO,
};

export function normalizeBrowserKeyName(key: string): string | null {
  const upper = key.toUpperCase();
  if (upper === ' ') return 'SPACE';
  if (upper === 'ESCAPE') return 'ESC';
  if (upper === 'ARROWLEFT') return 'LEFT';
  if (upper === 'ARROWRIGHT') return 'RIGHT';
  if (upper === 'ARROWUP') return 'UP';
  if (upper === 'ARROWDOWN') return 'DOWN';
  const digits: Record<string, string> = {
    '1': 'ONE',
    '2': 'TWO',
    '3': 'THREE',
    '4': 'FOUR',
    '5': 'FIVE',
    '6': 'SIX',
    '7': 'SEVEN',
    '8': 'EIGHT',
    '9': 'NINE',
    '0': 'ZERO',
  };
  if (digits[upper]) return digits[upper];
  return CODE_LOOKUP[upper] ? upper : null;
}

export class InputService {
  private scene: Phaser.Scene;
  private settings: SettingsState;
  private keys = new Map<number, Phaser.Input.Keyboard.Key>();
  private arrowLeft?: Phaser.Input.Keyboard.Key;
  private arrowRight?: Phaser.Input.Keyboard.Key;
  private arrowUp?: Phaser.Input.Keyboard.Key;
  private arrowDown?: Phaser.Input.Keyboard.Key;
  private spaceKey?: Phaser.Input.Keyboard.Key;

  constructor(scene: Phaser.Scene, settings: SettingsState) {
    this.scene = scene;
    this.settings = settings;
    this.rebindAll();
  }

  rebindAll(): void {
    const kb = this.scene.input.keyboard;
    if (!kb) return;
    this.keys.clear();
    kb.addCapture(Phaser.Input.Keyboard.KeyCodes.TAB);
    for (const keyName of Object.values(this.settings.keyBindings)) {
      const code = CODE_LOOKUP[keyName.toUpperCase()];
      if (code !== undefined && !this.keys.has(code)) {
        this.keys.set(code, kb.addKey(code));
      }
    }
    this.arrowLeft = kb.addKey(Phaser.Input.Keyboard.KeyCodes.LEFT);
    this.arrowRight = kb.addKey(Phaser.Input.Keyboard.KeyCodes.RIGHT);
    this.arrowUp = kb.addKey(Phaser.Input.Keyboard.KeyCodes.UP);
    this.arrowDown = kb.addKey(Phaser.Input.Keyboard.KeyCodes.DOWN);
    this.spaceKey = kb.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
  }

  private keyFor(action: LogicalAction): Phaser.Input.Keyboard.Key | undefined {
    const name = this.settings.keyBindings[action]?.toUpperCase();
    const code = CODE_LOOKUP[name];
    return code !== undefined ? this.keys.get(code) : undefined;
  }

  isDown(action: LogicalAction): boolean {
    const primary = this.keyFor(action);
    if (primary?.isDown) return true;
    if (action === 'MOVE_LEFT' && this.arrowLeft?.isDown) return true;
    if (action === 'MOVE_RIGHT' && this.arrowRight?.isDown) return true;
    if (action === 'MOVE_UP' && this.arrowUp?.isDown) return true;
    if (action === 'MOVE_DOWN' && this.arrowDown?.isDown) return true;
    return false;
  }

  justDown(action: LogicalAction): boolean {
    const primary = this.keyFor(action);
    if (primary && Phaser.Input.Keyboard.JustDown(primary)) return true;
    if (action === 'MOVE_LEFT' && this.arrowLeft && Phaser.Input.Keyboard.JustDown(this.arrowLeft))
      return true;
    if (
      action === 'MOVE_RIGHT' &&
      this.arrowRight &&
      Phaser.Input.Keyboard.JustDown(this.arrowRight)
    )
      return true;
    if (action === 'MOVE_UP' && this.arrowUp && Phaser.Input.Keyboard.JustDown(this.arrowUp))
      return true;
    if (action === 'MOVE_DOWN' && this.arrowDown && Phaser.Input.Keyboard.JustDown(this.arrowDown))
      return true;
    if (action === 'PRIMARY' && this.spaceKey && Phaser.Input.Keyboard.JustDown(this.spaceKey))
      return true;
    return false;
  }

  getDownDuration(action: LogicalAction): number {
    const primary = this.keyFor(action);
    if (!primary || !primary.isDown) return 0;
    return primary.getDuration();
  }
}
