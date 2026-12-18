import Phaser from 'phaser';
import type { LogicalAction, SettingsState } from '../core/GameState';
import { cycleTextSize, remapKeyBinding, resetKeyBindings } from '../core/SettingsSystem';
import { AudioService } from '../services/AudioService';
import { normalizeBrowserKeyName } from '../services/InputService';
import { addPixelText, createPanelShell, createPixelButton } from './PixelTheme';

const REMAP_ACTIONS: Array<{ action: LogicalAction; label: string }> = [
  { action: 'MOVE_LEFT', label: 'Move Left' },
  { action: 'MOVE_RIGHT', label: 'Move Right' },
  { action: 'INTERACT', label: 'Interact/Talk' },
  { action: 'PRIMARY', label: 'Gather/Action' },
  { action: 'INVENTORY', label: 'Bag & Craft' },
  { action: 'QUESTS', label: 'Quest Log' },
  { action: 'CODEX', label: 'Codex' },
  { action: 'PHOTO', label: 'Photo Mode' },
];

export function showSettingsOverlay(
  scene: Phaser.Scene,
  settings: SettingsState,
  onSave: () => void,
  onClose: () => void,
): Phaser.GameObjects.Container {
  const container = scene.add.container(0, 0).setDepth(140).setScrollFactor(0);
  let activeListen: LogicalAction | null = null;
  let tab: 'general' | 'controls' = 'general';

  const render = (): void => {
    container.removeAll(true);
    const box = createPanelShell(
      scene,
      36,
      18,
      408,
      234,
      'SETTINGS',
      'AUDIO, ACCESSIBILITY & CONTROLS',
      0.35,
      () => cleanup(),
    );
    container.add(box);

    createPixelButton(
      scene,
      box,
      165,
      46,
      96,
      16,
      tab === 'general' ? '[GENERAL]' : 'GENERAL',
      () => {
        tab = 'general';
        activeListen = null;
        render();
      },
    );
    createPixelButton(
      scene,
      box,
      315,
      46,
      96,
      16,
      tab === 'controls' ? '[CONTROLS]' : 'CONTROLS',
      () => {
        tab = 'controls';
        render();
      },
    );

    if (tab === 'general') {
      const rows = [
        {
          y: 74,
          label: `Music Volume: ${Math.round(settings.musicVolume * 100)}%`,
          onMinus: () => {
            settings.musicVolume = Math.max(0, Math.round((settings.musicVolume - 0.1) * 10) / 10);
            onSave();
            render();
          },
          onPlus: () => {
            settings.musicVolume = Math.min(1, Math.round((settings.musicVolume + 0.1) * 10) / 10);
            onSave();
            render();
          },
        },
        {
          y: 98,
          label: `SFX Volume: ${Math.round(settings.sfxVolume * 100)}%`,
          onMinus: () => {
            settings.sfxVolume = Math.max(0, Math.round((settings.sfxVolume - 0.1) * 10) / 10);
            AudioService.playSfx('ui');
            onSave();
            render();
          },
          onPlus: () => {
            settings.sfxVolume = Math.min(1, Math.round((settings.sfxVolume + 0.1) * 10) / 10);
            AudioService.playSfx('ui');
            onSave();
            render();
          },
        },
      ];

      for (const r of rows) {
        box.add(addPixelText(scene, 62, r.y - 4, r.label, { variant: 'light' }));
        createPixelButton(scene, box, 272, r.y, 26, 16, '-', r.onMinus);
        createPixelButton(scene, box, 304, r.y, 26, 16, '+', r.onPlus);
      }

      createPixelButton(scene, box, 376, 86, 74, 18, 'TEST SFX', () =>
        AudioService.playSfx('success'),
      );

      const toggles: Array<{ y: number; label: string; value: string; toggle: () => void }> = [
        {
          y: 124,
          label: 'Audio Mute',
          value: settings.muted ? 'MUTED' : 'ACTIVE',
          toggle: () => {
            settings.muted = !settings.muted;
          },
        },
        {
          y: 148,
          label: 'Colorblind Labels',
          value: settings.colorblindCues ? 'ON' : 'OFF',
          toggle: () => {
            settings.colorblindCues = !settings.colorblindCues;
          },
        },
        {
          y: 172,
          label: 'Reduce Flash/Shake',
          value: settings.reducedEffects ? 'ON' : 'OFF',
          toggle: () => {
            settings.reducedEffects = !settings.reducedEffects;
          },
        },
        {
          y: 196,
          label: 'Dialogue Text Size',
          value: settings.textSize.toUpperCase(),
          toggle: () => {
            settings.textSize = cycleTextSize(settings.textSize);
          },
        },
      ];

      for (const t of toggles) {
        box.add(addPixelText(scene, 62, t.y - 4, t.label, { variant: 'light' }));
        createPixelButton(scene, box, 344, t.y, 88, 17, t.value, () => {
          t.toggle();
          onSave();
          render();
        });
      }
    } else {
      box.add(
        addPixelText(
          scene,
          240,
          64,
          activeListen
            ? `PRESS NEW KEY FOR ${activeListen} (AUTO-SWAPS)`
            : 'CLICK A KEY TO REMAP (CONFLICTS AUTO-SWAP)',
          {
            variant: activeListen ? 'gold' : 'muted',
            originX: 0.5,
            originY: 0.5,
          },
        ),
      );

      REMAP_ACTIONS.forEach((item, idx) => {
        const col = idx < 4 ? 0 : 1;
        const row = idx % 4;
        const rx = col === 0 ? 52 : 246;
        const ry = 88 + row * 29;
        box.add(addPixelText(scene, rx, ry - 4, item.label, { variant: 'light' }));
        const current = settings.keyBindings[item.action];
        createPixelButton(
          scene,
          box,
          rx + 150,
          ry,
          52,
          17,
          activeListen === item.action ? '...' : current,
          () => {
            activeListen = item.action;
            render();
          },
        );
      });

      createPixelButton(scene, box, 168, 228, 118, 17, 'RESET DEFAULTS', () => {
        resetKeyBindings(settings);
        activeListen = null;
        onSave();
        render();
      });
    }

    createPixelButton(scene, box, 320, 228, 100, 17, 'CLOSE', () => {
      cleanup();
    });
  };

  const onKeyDown = (event: KeyboardEvent): void => {
    if (activeListen) {
      event.preventDefault();
      const normalized = normalizeBrowserKeyName(event.key);
      if (normalized && normalized !== 'ESC') {
        remapKeyBinding(settings, activeListen, normalized, true);
        onSave();
      }
      activeListen = null;
      render();
      return;
    }
    if (event.key === 'Escape') {
      cleanup();
    }
  };

  const cleanup = (): void => {
    scene.input.keyboard?.off('keydown', onKeyDown);
    container.destroy(true);
    onClose();
  };

  scene.input.keyboard?.on('keydown', onKeyDown);
  render();
  return container;
}

export function showCreditsOverlay(
  scene: Phaser.Scene,
  onClose: () => void,
): Phaser.GameObjects.Container {
  const box = createPanelShell(
    scene,
    44,
    24,
    392,
    222,
    'CREDITS & LICENSES',
    'ECOSAGA: DAWN OF HARMONY',
  );
  const lines = [
    'Design & Code: CruaZ (MIT License)',
    'Original Pixel Placeholders: CC BY-NC 4.0',
    'Built with Phaser 3, TypeScript, Vite & Vitest',
    'Audio: Procedural Web Audio Synth (CC0-clean)',
    '',
    'Educational Sources in Codex:',
    'NASA, IPCC, UNEP, IEA, FAO, NOAA, WHO, CDC, EPA',
    '',
    'Zero personal data, accounts, or tracking.',
  ];
  box.add(
    addPixelText(scene, 240, 126, lines.join('\n'), {
      variant: 'light',
      originX: 0.5,
      originY: 0.5,
      align: 'center',
      lineSpacing: 4,
    }),
  );

  const close = (): void => {
    scene.input.keyboard?.off('keydown-ESC', close);
    box.destroy(true);
    onClose();
  };
  createPixelButton(scene, box, 420, 37, 16, 13, 'X', close);
  createPixelButton(scene, box, 240, 220, 108, 18, 'CLOSE', close);
  scene.input.keyboard?.once('keydown-ESC', close);
  return box;
}

export function showConfirmOverlay(
  scene: Phaser.Scene,
  title: string,
  message: string,
  confirmLabel: string,
  onConfirm: () => void,
  onCancel: () => void,
): Phaser.GameObjects.Container {
  const box = createPanelShell(scene, 72, 64, 336, 142, title);
  box.add(
    addPixelText(scene, 240, 118, message, {
      variant: 'light',
      originX: 0.5,
      originY: 0.5,
      maxWidthPx: 296,
      align: 'center',
      lineSpacing: 4,
    }),
  );
  const close = (): void => {
    box.destroy(true);
    onCancel();
  };
  createPixelButton(scene, box, 170, 178, 112, 19, confirmLabel, () => {
    box.destroy(true);
    onConfirm();
  });
  createPixelButton(scene, box, 310, 178, 96, 19, 'CANCEL', close);
  return box;
}
