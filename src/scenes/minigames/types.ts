import Phaser from 'phaser';
import type { InputService } from '../../services/InputService';

export interface MinigameContext {
  scene: Phaser.Scene;
  input: InputService;
  easy: boolean;
  colorblind: boolean;
  reducedEffects: boolean;
  onWin: (bonusScore?: number) => void;
  onLose: (reason?: string) => void;
  setGoalText: (text: string) => void;
}

export interface MinigameInstance {
  update: (time: number, delta: number) => void;
  destroy: () => void;
}
