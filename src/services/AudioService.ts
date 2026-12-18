import type { ChapterId } from '../content/types';
import type { SettingsState } from '../core/GameState';

export type SfxId =
  | 'gather'
  | 'harvest'
  | 'craft'
  | 'trade'
  | 'codex'
  | 'dialogue'
  | 'success'
  | 'fail'
  | 'shutter'
  | 'ui';

const CHAPTER_SCALES: Record<ChapterId, number[]> = {
  'chapter-1': [261.63, 293.66, 329.63, 392.0, 440.0],
  'chapter-2': [293.66, 329.63, 392.0, 440.0, 523.25],
  'chapter-3': [246.94, 293.66, 329.63, 392.0, 493.88],
  'chapter-4': [261.63, 329.63, 392.0, 493.88, 587.33],
};

class AudioServiceImpl {
  private ctx: AudioContext | null = null;
  private settings: SettingsState | null = null;
  private musicTimer: number | null = null;
  private step = 0;
  private currentChapter: ChapterId = 'chapter-1';
  private currentMeter = 80;

  attachSettings(settings: SettingsState): void {
    this.settings = settings;
  }

  unlock(): void {
    if (!this.ctx && typeof window !== 'undefined') {
      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (Ctor) {
        this.ctx = new Ctor();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  setChapterAmbience(chapter: ChapterId, meter: number): void {
    this.currentChapter = chapter;
    this.currentMeter = meter;
    if (this.musicTimer === null && typeof window !== 'undefined') {
      this.musicTimer = window.setInterval(() => this.playMusicPulse(), 900);
    }
  }

  stopAmbience(): void {
    if (this.musicTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private effectiveVolume(channel: 'music' | 'sfx'): number {
    if (!this.settings || this.settings.muted) return 0;
    return channel === 'music' ? this.settings.musicVolume : this.settings.sfxVolume;
  }

  private playMusicPulse(): void {
    const vol = this.effectiveVolume('music');
    if (!this.ctx || this.ctx.state !== 'running' || vol <= 0.01) return;
    const scale = CHAPTER_SCALES[this.currentChapter];
    const note = scale[this.step % scale.length];
    this.step += 1;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = this.currentMeter <= 45 ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(note, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(vol * 0.045, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.72);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.75);

    // Restored regions add a gentle upper harmonic layer.
    if (this.currentMeter <= 40 && this.step % 2 === 0) {
      const harm = this.ctx.createOscillator();
      const hGain = this.ctx.createGain();
      harm.type = 'sine';
      harm.frequency.setValueAtTime(note * 1.5, now);
      hGain.gain.setValueAtTime(0.0001, now);
      hGain.gain.exponentialRampToValueAtTime(vol * 0.02, now + 0.1);
      hGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.6);
      harm.connect(hGain);
      hGain.connect(this.ctx.destination);
      harm.start(now);
      harm.stop(now + 0.65);
    }
  }

  playSfx(id: SfxId): void {
    this.unlock();
    const vol = this.effectiveVolume('sfx');
    if (!this.ctx || this.ctx.state !== 'running' || vol <= 0.01) return;

    const patterns: Record<SfxId, Array<{ freq: number; dur: number; type: OscillatorType }>> = {
      gather: [{ freq: 210, dur: 0.06, type: 'square' }],
      harvest: [
        { freq: 330, dur: 0.06, type: 'triangle' },
        { freq: 440, dur: 0.09, type: 'triangle' },
      ],
      craft: [
        { freq: 392, dur: 0.07, type: 'triangle' },
        { freq: 523.25, dur: 0.1, type: 'triangle' },
      ],
      trade: [
        { freq: 440, dur: 0.06, type: 'sine' },
        { freq: 587.33, dur: 0.09, type: 'sine' },
      ],
      codex: [
        { freq: 523.25, dur: 0.08, type: 'sine' },
        { freq: 659.25, dur: 0.12, type: 'sine' },
      ],
      dialogue: [{ freq: 480, dur: 0.03, type: 'sine' }],
      success: [
        { freq: 392, dur: 0.08, type: 'triangle' },
        { freq: 493.88, dur: 0.08, type: 'triangle' },
        { freq: 587.33, dur: 0.14, type: 'triangle' },
      ],
      fail: [
        { freq: 240, dur: 0.1, type: 'sawtooth' },
        { freq: 185, dur: 0.16, type: 'sawtooth' },
      ],
      shutter: [
        { freq: 880, dur: 0.03, type: 'square' },
        { freq: 620, dur: 0.04, type: 'square' },
      ],
      ui: [{ freq: 540, dur: 0.04, type: 'sine' }],
    };

    const seq = patterns[id];
    let offset = 0;
    const base = this.ctx.currentTime;
    for (const step of seq) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = step.type;
      osc.frequency.setValueAtTime(step.freq, base + offset);
      gain.gain.setValueAtTime(vol * 0.12, base + offset);
      gain.gain.exponentialRampToValueAtTime(0.0001, base + offset + step.dur);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(base + offset);
      osc.stop(base + offset + step.dur + 0.01);
      offset += step.dur * 0.85;
    }
  }
}

export const AudioService = new AudioServiceImpl();
