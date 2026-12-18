import Phaser from 'phaser';
import { INTRO_NARRATION, QUEST_DIALOGUE, RESIDENT_GREETINGS } from '../content/dialogue';
import { ITEMS } from '../content/items';
import { QUEST_MAP } from '../content/quests';
import { RECIPES } from '../content/recipes';
import { RESIDENTS } from '../content/residents';
import { STRINGS_EN } from '../content/strings.en';
import type {
  MinigameId,
  ResidentId,
  StationId,
  ZoneDoorDef,
  ZoneNodeDef,
  ZoneStationDef,
} from '../content/types';
import { ZONES } from '../content/zones';
import { GameSession } from '../core/GameSession';
import type { GameStateV2, LogicalAction } from '../core/GameState';
import { HOTBAR_SLOTS } from '../core/GameState';
import { canSavePhoto } from '../core/JournalSystem';
import { checkCraft } from '../core/Crafting';
import { getMeterCategoryLabel } from '../core/PollutionSystem';
import {
  acceptSideQuest,
  getActiveMainQuest,
  getActiveQuestSummary,
  getAvailableSideQuestsFor,
} from '../core/QuestEngine';
import { clearSaveForNewGame, loadFromStorage } from '../core/SaveSystem';
import { getToolHitsReduction } from '../core/UpgradeSystem';
import { AudioService } from '../services/AudioService';
import { InputService } from '../services/InputService';
import { savePhotoBlob } from '../services/JournalDb';
import { showConfirmOverlay, showSettingsOverlay } from '../ui/ModalPanels';
import {
  addPixelText,
  createPanelShell,
  createPixelButton,
  drawLeafVines,
  UI_PALETTE,
  wrapPixelText,
} from '../ui/PixelTheme';
import {
  showAirStationPanel,
  showBagAndCraftPanel,
  showCodexPanel,
  showGreenhousePanel,
  showJournalPanel,
  showQuestLogPanel,
  showTradePanel,
  showUpgradePanel,
} from '../ui/WorldPanels';

const HOTBAR_ACTIONS: LogicalAction[] = [
  'HOTBAR_1',
  'HOTBAR_2',
  'HOTBAR_3',
  'HOTBAR_4',
  'HOTBAR_5',
  'HOTBAR_6',
  'HOTBAR_7',
  'HOTBAR_8',
  'HOTBAR_9',
  'HOTBAR_10',
];

interface NodeView {
  def: ZoneNodeDef;
  gfx: Phaser.GameObjects.Graphics;
  progGfx: Phaser.GameObjects.Graphics;
}

interface TreePlotView {
  plotId: string;
  x: number;
  gfx: Phaser.GameObjects.Graphics;
}

export class WorldScene extends Phaser.Scene {
  private session!: GameSession;
  private inputSvc!: InputService;
  private player!: Phaser.GameObjects.Sprite;
  private walkClock = 0;

  private nodeViews: NodeView[] = [];
  private treeViews: TreePlotView[] = [];
  private hudContainer!: Phaser.GameObjects.Container;
  private titleText!: Phaser.GameObjects.BitmapText;
  private questText!: Phaser.GameObjects.BitmapText;
  private questCollapsed = false;
  private meterText!: Phaser.GameObjects.BitmapText;
  private meterBar!: Phaser.GameObjects.Graphics;
  private hotbarGfx!: Phaser.GameObjects.Container;
  private promptBox!: Phaser.GameObjects.Container;
  private promptBg!: Phaser.GameObjects.Graphics;
  private promptLabel!: Phaser.GameObjects.BitmapText;
  private toastBg!: Phaser.GameObjects.Graphics;
  private toastText!: Phaser.GameObjects.BitmapText;
  private toastUntil = 0;
  private ecoBanner!: Phaser.GameObjects.Container;
  private ecoBannerText!: Phaser.GameObjects.BitmapText;
  private ecoBannerUntil = 0;

  private modal?: Phaser.GameObjects.Container;
  private modalKind: 'dialogue' | 'panel' | 'pause' | null = null;
  private modalTag: 'bag' | 'quests' | 'codex' | 'journal' | 'settings' | 'other' | null = null;
  private dialogueLines: string[] = [];
  private dialogueIdx = 0;
  private dialogueSpeaker: ResidentId = 'willa';
  private dialogueDone?: () => void;
  private dialogueHoldMs = 0;
  private gatherHoldMs = 0;
  private gatherTargetKey: string | null = null;
  private treeChopHits: Record<string, number> = {};

  private freshStart = false;
  private unsubscribers: Array<() => void> = [];

  constructor() {
    super('World');
  }

  init(data: { state?: GameStateV2; fresh?: boolean }): void {
    this.freshStart = data.fresh ?? false;
    if (data.state) {
      this.session = new GameSession(data.state);
    } else {
      const loaded = loadFromStorage();
      this.session = new GameSession(loaded.status === 'ok' ? loaded.state : undefined);
    }
  }

  create(): void {
    this.modal = undefined;
    this.modalKind = null;
    this.nodeViews = [];
    this.treeViews = [];
    this.treeChopHits = {};
    this.unsubscribers = [];

    const zone = ZONES[this.session.state.zone];
    AudioService.attachSettings(this.session.state.settings);
    AudioService.setChapterAmbience(zone.chapter, this.session.state.meters[zone.chapter]);
    this.inputSvc = new InputService(this, this.session.state.settings);

    this.input.once('pointerdown', () => AudioService.unlock());
    this.input.keyboard?.once('keydown', () => AudioService.unlock());

    this.drawZoneBackdrop();
    this.drawZoneStructures();
    this.drawZoneNodes();
    this.drawTreePlots();
    this.drawResidentsAndDoors();
    this.drawPlayer();

    this.cameras.main.setBounds(0, 0, zone.width, 270);
    this.cameras.main.centerOn(this.player.x, 135);
    this.cameras.main.startFollow(this.player, false, 0.16, 0);

    this.createHud();
    this.refreshHud();

    this.unsubscribers.push(
      this.session.bus.on('eco-fact:triggered', (ev) => {
        AudioService.playSfx('codex');
        this.showEcoBanner(`ECO FACT: ${ev.text} (C: Codex)`);
      }),
      this.session.bus.on('quest:updated', (ev) => {
        if (ev.status === 'completed') {
          const q = QUEST_MAP[ev.questId];
          this.showToast(`Quest ${q?.code ?? ''} Complete!`);
        }
        this.refreshHud();
      }),
      this.session.bus.on('tree:updated', () => {
        this.redrawTreePlots();
      }),
    );

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (this.modalKind) return;
      if (pointer.y > 230 || pointer.y < 24) return;
      const target = this.nearestNodeOrMatureTree(pointer.worldX);
      if (target && !this.requiresHoldToGather(target)) {
        this.performPrimaryAction(pointer.worldX);
      }
    });

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.unsubscribers.forEach((u) => u());
      this.unsubscribers = [];
    });

    if (this.freshStart && !this.session.state.introSeen) {
      this.session.state.introSeen = true;
      this.openDialogue('narrator', INTRO_NARRATION, () => this.refreshHud());
    }
  }

  update(time: number, delta: number): void {
    this.session.tickWorld(delta, Date.now());
    this.refreshNodesVisibility();

    if (this.toastText.visible && time > this.toastUntil) {
      this.toastText.setVisible(false);
      this.toastBg.setVisible(false);
    }
    if (this.ecoBanner.visible && time > this.ecoBannerUntil) {
      this.ecoBanner.setVisible(false);
    }

    if (this.modalKind === 'dialogue') {
      if (this.inputSvc.justDown('PAUSE')) {
        this.closeModal();
        this.openPauseMenu();
        return;
      }
      if (this.inputSvc.isDown('INTERACT')) {
        this.dialogueHoldMs += delta;
        if (this.dialogueHoldMs > 620) {
          this.dialogueHoldMs = 0;
          this.finishDialogue();
          return;
        }
      } else {
        this.dialogueHoldMs = 0;
      }
      if (this.inputSvc.justDown('INTERACT')) {
        this.advanceDialogue();
      }
      return;
    }

    if (this.modalKind) {
      if (this.modalTag !== 'settings' && this.inputSvc.justDown('PAUSE')) {
        this.closeModal();
        return;
      }
      if (this.modalTag === 'bag' && this.inputSvc.justDown('INVENTORY')) {
        this.closeModal();
        return;
      }
      if (this.modalTag === 'quests' && this.inputSvc.justDown('QUESTS')) {
        this.closeModal();
        return;
      }
      if (this.modalTag === 'codex' && this.inputSvc.justDown('CODEX')) {
        this.closeModal();
        return;
      }
      return;
    }

    if (this.inputSvc.justDown('FULLSCREEN')) {
      if (!document.fullscreenElement) void this.game.canvas.requestFullscreen();
      else void document.exitFullscreen();
      return;
    }

    if (this.inputSvc.justDown('PAUSE')) {
      this.openPauseMenu();
      return;
    }
    if (this.inputSvc.justDown('INVENTORY')) {
      this.openBagModal();
      return;
    }
    if (this.inputSvc.justDown('QUESTS')) {
      this.openQuestModal();
      return;
    }
    if (this.inputSvc.justDown('CODEX')) {
      this.openCodexModal();
      return;
    }
    if (this.inputSvc.justDown('PHOTO')) {
      void this.takePhoto();
      return;
    }

    for (let i = 0; i < HOTBAR_SLOTS; i++) {
      const action = HOTBAR_ACTIONS[i];
      if (this.inputSvc.justDown(action)) {
        this.session.state.selectedHotbar = i;
        this.refreshHotbar();
        const item = this.session.state.slots[i];
        this.showToast(item ? (ITEMS[item.itemId]?.name ?? item.itemId) : `Slot ${(i + 1) % 10}`);
      }
    }

    const ptr = this.input.activePointer;
    const pointerHeld = ptr.isDown && ptr.y >= 24 && ptr.y <= 230 && !this.modalKind;
    const primaryHeld = this.inputSvc.isDown('PRIMARY') || pointerHeld;
    const holdWorldX = pointerHeld && !this.inputSvc.isDown('PRIMARY') ? ptr.worldX : undefined;

    if (this.inputSvc.justDown('INTERACT')) {
      this.performInteract();
    } else if (this.inputSvc.justDown('PRIMARY')) {
      const target = this.nearestNodeOrMatureTree();
      if (target && !this.requiresHoldToGather(target)) {
        this.performPrimaryAction();
      }
    }

    if (primaryHeld) {
      const target = this.nearestNodeOrMatureTree(holdWorldX);
      if (target && this.requiresHoldToGather(target)) {
        const key = target.kind === 'node' ? target.node.id : `tree:${target.plotId}`;
        if (this.gatherTargetKey !== key) {
          this.gatherTargetKey = key;
          this.gatherHoldMs = 0;
        }
        this.gatherHoldMs += delta;
        if (this.gatherHoldMs >= 320) {
          this.gatherHoldMs = 0;
          this.performPrimaryAction(target.kind === 'node' ? target.node.x : target.x);
        }
      } else {
        this.gatherHoldMs = 0;
        this.gatherTargetKey = null;
      }
    } else {
      this.gatherHoldMs = 0;
      this.gatherTargetKey = null;
    }

    const zone = ZONES[this.session.state.zone];
    const left = this.inputSvc.isDown('MOVE_LEFT');
    const right = this.inputSvc.isDown('MOVE_RIGHT');
    const dx = (right ? 1 : 0) - (left ? 1 : 0);

    if (dx !== 0) {
      this.player.x = Phaser.Math.Clamp(
        this.player.x + (dx * 116 * delta) / 1000,
        18,
        zone.width - 18,
      );
      this.player.setFlipX(dx < 0);
      this.walkClock += delta;
      this.player.setTexture(
        Math.floor(this.walkClock / 160) % 2 === 0 ? 'player.cruaz.0' : 'player.cruaz.1',
      );
      this.session.state.playerX = Math.round(this.player.x);
    } else {
      this.player.setTexture('player.cruaz.0');
    }

    if (zone.underwater) {
      const up = this.inputSvc.isDown('MOVE_UP');
      const down = this.inputSvc.isDown('MOVE_DOWN');
      const dy = (down ? 1 : 0) - (up ? 1 : 0);
      if (dy !== 0) {
        this.player.y = Phaser.Math.Clamp(
          this.player.y + (dy * 88 * delta) / 1000,
          72,
          zone.floorY - 4,
        );
        this.session.state.playerY = Math.round(this.player.y);
      }
    }

    this.updateProximityPrompt();

    if (Math.floor(time / 5000) !== Math.floor((time - delta) / 5000)) {
      this.session.save();
    }
  }

  private drawZoneBackdrop(): void {
    const zone = ZONES[this.session.state.zone];
    const meter = this.session.state.meters[zone.chapter];
    const restoredRatio = 1 - meter / 100;
    const g = this.add.graphics().setDepth(0);

    const skyTop = Phaser.Display.Color.Interpolate.ColorWithColor(
      Phaser.Display.Color.IntegerToColor(zone.pollutedTint),
      Phaser.Display.Color.IntegerToColor(zone.skyTop),
      100,
      Math.round(restoredRatio * 100),
    );
    const skyBot = Phaser.Display.Color.Interpolate.ColorWithColor(
      Phaser.Display.Color.IntegerToColor(zone.pollutedTint),
      Phaser.Display.Color.IntegerToColor(zone.skyBottom),
      100,
      Math.round(restoredRatio * 100),
    );
    const topHex = Phaser.Display.Color.GetColor(skyTop.r, skyTop.g, skyTop.b);
    const botHex = Phaser.Display.Color.GetColor(skyBot.r, skyBot.g, skyBot.b);

    g.fillGradientStyle(topHex, topHex, botHex, botHex, 1);
    g.fillRect(0, 0, zone.width, zone.floorY);

    if (zone.underground) {
      g.fillStyle(0x161928, 0.92);
      for (let x = 0; x < zone.width; x += 64) {
        g.fillTriangle(x, 0, x + 32, 34 + (x % 3) * 14, x + 64, 0);
      }
      // Subtle cave strata & stalactites
      g.fillStyle(0x2a2d45, 0.65);
      for (let x = 24; x < zone.width; x += 96) {
        g.fillTriangle(x, 0, x + 8, 22 + (x % 5) * 3, x + 16, 0);
      }
    } else if (zone.underwater) {
      g.fillStyle(0x9ee6f5, 0.14);
      for (let x = 40; x < zone.width; x += 130) {
        g.fillTriangle(x, 0, x + 48, 0, x + 18, zone.floorY);
      }
      g.fillStyle(0xb5f2ff, 0.28);
      for (let x = 60; x < zone.width; x += 85) {
        g.fillRect(x, 90 + (x % 4) * 24, 3, 3);
      }
    } else if (!zone.indoor) {
      // Sun with warm halo
      const sunX = Math.min(zone.width - 90, 790);
      g.fillStyle(0xffe09a, 0.38 + restoredRatio * 0.35);
      g.fillCircle(sunX, 50, 24);
      g.fillStyle(0xfff0bd, 0.85);
      g.fillCircle(sunX, 50, 15);

      // Stepped pixel clouds with shadow undersides
      for (let x = 55; x < zone.width; x += 210) {
        const cy = 36 + (x % 2) * 22;
        const cw = 54 + (x % 3) * 10;
        g.fillStyle(0x7cb5d1, 0.42);
        g.fillRect(x + 8, cy + 12, cw - 12, 6);
        g.fillStyle(0xf4fbf4, 0.9);
        g.fillRect(x + 10, cy, cw - 20, 6);
        g.fillRect(x + 4, cy + 5, cw - 8, 7);
        g.fillRect(x, cy + 10, cw, 6);
      }

      // Far mountain layer + mid green ridge
      g.fillStyle(restoredRatio > 0.4 ? 0x9bc7c7 : 0x6f7b85);
      for (let x = -20; x < zone.width; x += 175) {
        const peak = 114 + ((x + 20) % 3) * 12;
        g.fillTriangle(x, zone.floorY, x + 64, peak, x + 144, zone.floorY);
      }
      g.fillStyle(restoredRatio > 0.4 ? 0x5c9c5e : 0x5d6b61);
      for (let x = -45; x < zone.width; x += 125) {
        const peak = 148 + ((x + 45) % 3) * 11;
        g.fillTriangle(x, zone.floorY, x + 48, peak, x + 106, zone.floorY);
      }
      // Distant backdrop pines
      for (let x = 12; x < zone.width; x += 78) {
        const py = 172 + (x % 3) * 5;
        g.fillStyle(0x6e513a);
        g.fillRect(x + 5, py + 22, 3, 18);
        g.fillStyle(0x367054);
        g.fillTriangle(x, py + 26, x + 7, py, x + 14, py + 26);
      }
    }

    // Ground plane + soil texture + grass tufts
    g.fillStyle(zone.groundColor);
    g.fillRect(0, zone.floorY - 5, zone.width, 55);
    g.fillStyle(zone.groundTrim);
    g.fillRect(0, zone.floorY - 5, zone.width, 4);
    g.fillStyle(0x47382e, 0.35);
    g.fillRect(0, zone.floorY + 11, zone.width, 40);
    for (let x = 0; x < zone.width; x += 43) {
      g.fillStyle(zone.underground ? 0x3b3330 : 0x543c2c, 0.7);
      g.fillRect(x + (x % 7), zone.floorY + 18 + (x % 2) * 7, 16, 3);
    }
    if (!zone.underground && !zone.indoor && !zone.underwater) {
      g.fillStyle(0xa6dc70, 0.75);
      for (let x = 16; x < zone.width; x += 68) {
        g.fillRect(x, zone.floorY - 9, 2, 4);
        g.fillRect(x + 3, zone.floorY - 11, 2, 6);
      }
    }
  }

  private drawZoneStructures(): void {
    const zone = ZONES[this.session.state.zone];
    const g = this.add.graphics().setDepth(2);
    const ch1Done = this.session.state.quests.q1_8_village_lights_again?.status === 'completed';
    const ch2Done = this.session.state.quests.q2_5_forest_has_company?.status === 'completed';
    const ch3Done =
      this.session.state.quests.q3_4_clear_water_careful_steps?.status === 'completed';

    if (zone.id === 'village') {
      this.drawHouse(g, 130, 152, 0x98513e, "WILLA'S HALL", ch1Done);
      this.drawHouse(g, 368, 156, 0x876342, "PIP'S WORKSHOP", ch1Done);
      this.drawHouse(g, 535, 156, 0x695449, "BRANN'S FORGE", ch1Done);
      this.drawHouse(g, 822, 152, 0x577554, "FENN'S STALL", ch1Done);

      // Distant decorative background pines (behind grass line, muted silhouette)
      this.drawScenicPine(g, 64, zone.floorY - 11, 1.25);
      this.drawScenicPine(g, 1005, zone.floorY - 11, 1.2);

      if (ch2Done) {
        for (let x = 90; x < 920; x += 105) {
          g.fillStyle(0x4e9649);
          g.fillRect(x, 211, 2, 6);
          g.fillStyle(0xf0d878);
          g.fillRect(x - 1, 209, 4, 3);
        }
      }
      if (ch3Done) {
        g.fillStyle(0x7c868e);
        g.fillRect(282, 203, 28, 12);
        g.fillStyle(0x5bc2e0);
        g.fillRect(286, 197, 20, 7);
        g.fillStyle(0xc2f2ff);
        g.fillRect(295, 191, 2, 7);
      }
    } else if (zone.id === 'forest') {
      for (let x = 62; x < zone.width; x += 140) {
        if (Math.abs(x - 485) < 60) continue;
        this.drawScenicPine(g, x, zone.floorY - 11, 1.35);
      }
      this.drawGreenhouseExterior(g, 485, zone.floorY - 5);
    } else if (zone.id === 'greenhouse') {
      this.drawGreenhouseInterior(g, zone.width, zone.floorY - 5);
    } else if (zone.id === 'library') {
      const unlocked = this.session.state.codexUnlocked.length;
      for (let shelf = 0; shelf < 4; shelf++) {
        const sx = 120 + shelf * 84;
        g.fillStyle(0x5d412c);
        g.fillRect(sx, 126, 60, 89);
        g.fillStyle(0x3f2b1c);
        g.fillRect(sx + 4, 132, 52, 77);
        for (let r = 0; r < 3; r++) {
          g.fillStyle(0x735238);
          g.fillRect(sx + 4, 154 + r * 24, 52, 3);
        }
        const booksOnShelf = Math.max(0, Math.min(8, unlocked - shelf * 8));
        for (let b = 0; b < booksOnShelf; b++) {
          g.fillStyle(b % 3 === 0 ? 0xd2a454 : b % 3 === 1 ? 0x6ba67c : 0x7296b8);
          g.fillRect(sx + 6 + b * 6, 139 + (b % 3) * 24, 4, 14);
        }
      }
    } else if (zone.id === 'sanctuary') {
      for (const spot of zone.photoSpots) {
        const key =
          spot.id === 'spot_fox'
            ? 'wildlife.fox'
            : spot.id === 'spot_owl'
              ? 'wildlife.owl'
              : 'wildlife.deer';
        if (this.textures.exists(key)) {
          this.add
            .image(spot.x, zone.floorY - 5, key)
            .setOrigin(0.5, 1)
            .setDepth(7);
        }
      }
    } else if (zone.id === 'coral_nursery') {
      for (const spot of zone.photoSpots) {
        g.fillStyle(0xd9727f);
        g.fillRect(spot.x - 10, zone.floorY - 22, 4, 17);
        g.fillRect(spot.x + 6, zone.floorY - 26, 4, 21);
        g.fillStyle(0x63c7a7);
        g.fillRect(spot.x - 2, zone.floorY - 17, 5, 12);
      }
    }

    for (const st of zone.stations) {
      this.drawStation(g, st);
    }
  }

  private drawScenicPine(
    g: Phaser.GameObjects.Graphics,
    x: number,
    groundY: number,
    s: number,
  ): void {
    // Soft misty distant silhouette so it never looks like a choppable foreground tree
    const y = Math.round(groundY - 46 * s);
    g.fillStyle(0x3a5256, 0.72);
    g.fillRect(x + 9 * s, y + 24 * s, 5 * s, 22 * s);
    g.fillStyle(0x355858, 0.65);
    g.fillTriangle(x - 2 * s, y + 32 * s, x + 11 * s, y + 2 * s, x + 24 * s, y + 32 * s);
    g.fillStyle(0x416b68, 0.65);
    g.fillTriangle(x + 2 * s, y + 24 * s, x + 11 * s, y + 6 * s, x + 20 * s, y + 24 * s);
  }

  private drawHouse(
    g: Phaser.GameObjects.Graphics,
    x: number,
    y: number,
    roof: number,
    label: string,
    lit: boolean,
  ): void {
    g.fillStyle(0x5a453c);
    g.fillRect(x + 2, y + 22, 100, 44);
    g.fillStyle(0xead9b6);
    g.fillRect(x + 7, y + 26, 90, 38);
    g.fillStyle(0xf5e9cd);
    g.fillRect(x + 12, y + 30, 80, 32);
    g.fillStyle(roof);
    g.fillPoints(
      [
        new Phaser.Geom.Point(x - 4, y + 28),
        new Phaser.Geom.Point(x + 19, y),
        new Phaser.Geom.Point(x + 83, y),
        new Phaser.Geom.Point(x + 108, y + 28),
      ],
      true,
    );
    g.fillStyle(0xc66e50);
    g.fillRect(x + 12, y + 24, 81, 4);

    // Paned windows
    for (const wx of [x + 15, x + 75]) {
      g.fillStyle(0x7b493a);
      g.fillRect(wx, y + 36, 17, 19);
      g.fillStyle(lit ? 0xffe484 : 0x73c7db);
      g.fillRect(wx + 2, y + 38, 13, 15);
      g.fillStyle(0xf5e8d0);
      g.fillRect(wx + 8, y + 38, 1, 15);
      g.fillRect(wx + 2, y + 45, 13, 1);
    }

    // Door & step
    g.fillStyle(0x6b4737);
    g.fillRect(x + 47, y + 36, 15, 27);
    g.fillStyle(0x4e382f);
    g.fillRect(x + 50, y + 41, 9, 22);
    g.fillStyle(0xd9b878);
    g.fillRect(x + 56, y + 52, 2, 2);
    g.fillStyle(0xcaa46d);
    g.fillRect(x + 3, y + 63, 98, 4);

    if (lit) {
      g.fillStyle(0x31507a);
      g.fillRect(x + 38, y + 7, 28, 11);
      g.lineStyle(1, 0x9ad0e6);
      g.strokeRect(x + 38, y + 7, 28, 11);
    }

    // Wooden signboard with crisp pixel label
    g.fillStyle(0x523828);
    g.fillRect(x + 4, y - 16, 96, 13);
    g.lineStyle(1, UI_PALETTE.goldDim);
    g.strokeRect(x + 4, y - 16, 96, 13);
    this.add
      .existing(
        addPixelText(this, x + 52, y - 10, label, {
          variant: 'gold',
          originX: 0.5,
          originY: 0.5,
        }),
      )
      .setDepth(5);
  }

  private drawStation(g: Phaser.GameObjects.Graphics, st: ZoneStationDef): void {
    const y = ZONES[this.session.state.zone].floorY - 5;

    if (st.station === 'workbench') {
      g.fillStyle(0x69452e);
      g.fillRect(st.x - 16, y - 14, 32, 4);
      g.fillRect(st.x - 13, y - 10, 4, 10);
      g.fillRect(st.x + 9, y - 10, 4, 10);
      g.fillStyle(0xe8d9b5);
      g.fillRect(st.x - 10, y - 18, 10, 4);
      g.fillStyle(0x9ea7b0);
      g.fillRect(st.x + 3, y - 18, 8, 4);
    } else if (st.station === 'anvil') {
      g.fillStyle(0x4b4a4e);
      g.fillRect(st.x - 14, y - 8, 28, 8);
      g.fillStyle(0x282b30);
      g.fillRect(st.x - 10, y - 16, 20, 6);
      g.fillRect(st.x - 6, y - 10, 12, 3);
      g.fillStyle(0xe87b3b);
      g.fillRect(st.x - 18, y - 4, 4, 4);
    } else if (st.station === 'furnace') {
      g.fillStyle(0x7c4a3a);
      g.fillRect(st.x - 14, y - 26, 28, 26);
      g.fillStyle(0x523128);
      g.fillRect(st.x - 6, y - 34, 12, 8);
      g.fillStyle(0xf28b38);
      g.fillRect(st.x - 6, y - 12, 12, 10);
      g.fillStyle(0xffe178);
      g.fillRect(st.x - 3, y - 9, 6, 5);
    } else if (st.station === 'air_station') {
      g.fillStyle(0x7e8a94);
      g.fillRect(st.x - 2, y - 34, 4, 34);
      g.fillStyle(0x2e4c70);
      g.fillRect(st.x - 10, y - 38, 20, 6);
      g.fillStyle(0x262b33);
      g.fillRect(st.x - 8, y - 22, 16, 12);
      g.fillStyle(0x63d6b4);
      g.fillRect(st.x - 6, y - 20, 12, 8);
    } else if (st.station === 'beacon') {
      const ch4Done = this.session.state.quests.q4_3_room_for_reef?.status === 'completed';
      g.fillStyle(0x686e75);
      g.fillRect(st.x - 14, y - 10, 28, 10);
      g.fillStyle(0x9da5ab);
      g.fillRect(st.x - 8, y - 26, 16, 16);
      g.fillStyle(ch4Done ? 0xffe885 : 0x5c7c8c);
      g.fillTriangle(st.x - 7, y - 26, st.x, y - 40, st.x + 7, y - 26);
    } else if (st.station === 'recycler') {
      g.fillStyle(0x3f6e58);
      g.fillRect(st.x - 16, y - 24, 32, 24);
      g.fillStyle(0x9cd98c);
      g.fillRect(st.x - 8, y - 18, 16, 10);
    } else if (st.station === 'purifier') {
      g.fillStyle(0x526b7a);
      g.fillRect(st.x - 20, y - 24, 40, 24);
      g.fillStyle(0x6ec7e6);
      g.fillRect(st.x - 16, y - 20, 32, 12);
    } else if (st.station === 'greenhouse') {
      // Three visible habitat planter beds matching Coastal, Upland, Riverbank
      const beds = this.session.state.greenhouseBeds;
      for (let i = 0; i < 3; i++) {
        const bx = st.x - 84 + i * 64;
        g.fillStyle(0x5d422d);
        g.fillRect(bx, y - 14, 42, 14);
        g.fillStyle(0x3f2c1e);
        g.fillRect(bx + 3, y - 12, 36, 4);
        const bed = beds[i];
        if (bed?.speciesId) {
          g.fillStyle(bed.completed ? 0x6fd168 : 0x8cc96b);
          const h = bed.completed ? 16 : 8;
          g.fillRect(bx + 12, y - 12 - h, 4, h);
          g.fillRect(bx + 24, y - 12 - h + 2, 4, h - 2);
        }
      }
    } else {
      g.fillStyle(0x5c4433);
      g.fillRect(st.x - 14, y - 18, 28, 18);
      g.fillStyle(0xc89a4e);
      g.fillRect(st.x - 10, y - 24, 20, 7);
    }

    const shortLabel = st.label
      .split(' (')[0]
      .replace("Pip's ", '')
      .replace("Brann's ", '')
      .replace("Cairn's ", '');
    this.add
      .existing(
        addPixelText(this, st.x, y - 48, shortLabel, {
          variant: 'light',
          originX: 0.5,
          originY: 0.5,
        }),
      )
      .setDepth(5);
  }

  private drawGreenhouseExterior(g: Phaser.GameObjects.Graphics, cx: number, y: number): void {
    // Glass conservatory structure behind forest_to_greenhouse door
    g.fillStyle(0x4b6e58);
    g.fillRect(cx - 56, y - 10, 112, 10);
    g.fillStyle(0x7fd4db, 0.55);
    g.fillRect(cx - 52, y - 46, 104, 36);
    g.fillTriangle(cx - 58, y - 46, cx, y - 72, cx + 58, y - 46);
    g.lineStyle(2, 0xe8f5ed);
    g.strokeRect(cx - 52, y - 46, 104, 36);
    g.lineBetween(cx - 26, y - 46, cx - 26, y - 10);
    g.lineBetween(cx + 26, y - 46, cx + 26, y - 10);
    g.lineBetween(cx - 58, y - 46, cx, y - 72);
    g.lineBetween(cx, y - 72, cx + 58, y - 46);
    // Plants visible inside
    g.fillStyle(0x4ea34a);
    g.fillRect(cx - 42, y - 26, 12, 16);
    g.fillRect(cx + 28, y - 28, 14, 18);
    // Glass door frame
    g.fillStyle(0x375946);
    g.fillRect(cx - 10, y - 30, 20, 30);
    g.fillStyle(0xaef0e6, 0.75);
    g.fillRect(cx - 7, y - 27, 14, 24);
  }

  private drawGreenhouseInterior(g: Phaser.GameObjects.Graphics, width: number, y: number): void {
    // Arched glass roof & sunlit frames
    for (let x = 40; x < width - 40; x += 92) {
      g.fillStyle(0xb8f0ec, 0.16);
      g.fillRect(x, 40, 78, y - 40);
      g.lineStyle(2, 0xd8ebe2, 0.7);
      g.strokeRect(x, 40, 78, y - 40);
      g.fillStyle(0x527d58);
      g.fillRect(x + 12, y - 34, 54, 5);
      g.fillStyle(0x74b85e);
      g.fillRect(x + 18, y - 44, 10, 10);
      g.fillRect(x + 44, y - 46, 12, 12);
    }
    g.lineStyle(2, 0xe8f5ed, 0.85);
    g.lineBetween(24, 40, width - 24, 40);
  }

  private drawZoneNodes(): void {
    const zone = ZONES[this.session.state.zone];
    const y = zone.floorY;
    for (const node of zone.nodes) {
      const g = this.add.graphics().setPosition(node.x, y).setDepth(6);
      if (node.itemId === 'cave_lantern') {
        g.fillStyle(0xc89a44);
        g.fillRect(-5, -14, 10, 12);
        g.fillStyle(0xfff099);
        g.fillRect(-3, -11, 6, 7);
      } else if (node.itemId === 'crystal_shard') {
        g.fillStyle(0x9a75d6);
        g.fillTriangle(-6, 0, 0, -18, 6, 0);
        g.fillStyle(0xe5d4ff);
        g.fillRect(-1, -12, 2, 6);
      } else if (node.itemId === 'lost_page') {
        g.fillStyle(0xf2e4c2);
        g.fillRect(-6, -10, 12, 9);
        g.fillStyle(0x8c7355);
        g.fillRect(-4, -8, 8, 1);
        g.fillRect(-4, -5, 6, 1);
      } else if (node.kind === 'wood') {
        g.fillStyle(0x6d4a33);
        g.fillRect(-12, -8, 24, 8);
        g.fillStyle(0xd9c282);
        g.fillRect(-12, -8, 4, 8);
        g.fillStyle(0x523624);
        g.fillRect(-4, -5, 12, 2);
      } else if (node.kind === 'copper') {
        // Warm brown rock boulder with glowing orange copper veins
        g.fillStyle(0x69594f);
        g.fillRect(-13, -14, 26, 14);
        g.fillStyle(0x826f63);
        g.fillRect(-10, -19, 18, 6);
        g.fillStyle(0xd67c44);
        g.fillRect(-9, -12, 6, 5);
        g.fillRect(2, -16, 6, 4);
        g.fillStyle(0xf5b06e);
        g.fillRect(-7, -11, 3, 2);
        g.fillRect(4, -15, 2, 2);
      } else if (node.kind === 'coal') {
        // Layered dark anthracite coal seam with glossy blue-slate facets
        g.fillStyle(0x1f2229);
        g.fillRect(-14, -12, 28, 12);
        g.fillRect(-10, -18, 20, 7);
        g.fillStyle(0x4c5870);
        g.fillRect(-8, -15, 5, 3);
        g.fillRect(3, -9, 6, 3);
        g.fillStyle(0x14161b);
        g.fillRect(-16, -3, 32, 3);
      } else if (node.kind === 'quartz') {
        // Tall cyan-violet hexagonal crystal cluster
        g.fillStyle(0x5d7c99);
        g.fillRect(-11, -5, 22, 5);
        g.fillStyle(0x9be2f5);
        g.fillTriangle(-9, -4, -4, -24, 1, -4);
        g.fillStyle(0xc8ecff);
        g.fillTriangle(-2, -4, 4, -20, 10, -4);
        g.fillStyle(0xffffff);
        g.fillRect(-4, -18, 2, 8);
        g.fillRect(3, -15, 2, 6);
      } else if (node.kind === 'waste') {
        g.fillStyle(0x706558);
        g.fillRect(-12, -10, 24, 10);
        g.fillStyle(0x4f7858);
        g.fillRect(-8, -15, 9, 6);
        g.fillStyle(0xb59a6b);
        g.fillRect(2, -13, 8, 5);
      } else if (node.kind === 'plastic') {
        g.fillStyle(0x56a7c7);
        g.fillRect(-10, -7, 14, 7);
        g.fillStyle(0xd9f2fa);
        g.fillRect(-12, -5, 3, 3);
        g.fillStyle(0x76c2a8);
        g.fillRect(2, -10, 8, 10);
      } else {
        // Layered angular gray granite block
        g.fillStyle(0x666967);
        g.fillRect(-14, -14, 28, 14);
        g.fillStyle(0x8d918c);
        g.fillRect(-10, -20, 16, 7);
        g.fillStyle(0x4d504e);
        g.fillRect(-4, -12, 8, 2);
      }
      const progGfx = this.add
        .graphics()
        .setPosition(node.x, y - 27)
        .setDepth(7);
      this.nodeViews.push({ def: node, gfx: g, progGfx });
    }
    this.refreshNodesVisibility();
  }

  private refreshNodesVisibility(): void {
    const now = Date.now();
    for (const nv of this.nodeViews) {
      const until = this.session.state.nodeRespawnAt[nv.def.id] ?? 0;
      const depleted = until === -1 || until > now;
      nv.gfx.setAlpha(depleted ? 0.14 : 1);
      nv.progGfx.clear();
      if (!depleted) {
        const hits = this.session.state.nodeHits[nv.def.id] ?? 0;
        if (hits > 0) {
          const ratio = Math.min(1, hits / Math.max(1, nv.def.hits));
          nv.progGfx.fillStyle(0x1b1d22, 0.9);
          nv.progGfx.fillRect(-11, 0, 22, 4);
          nv.progGfx.fillStyle(0xf2cf79);
          nv.progGfx.fillRect(-10, 1, Math.round(20 * ratio), 2);
        }
      }
    }
  }

  private drawTreePlots(): void {
    const zone = ZONES[this.session.state.zone];
    for (const tp of zone.treePlots) {
      const gfx = this.add
        .graphics()
        .setPosition(tp.x, zone.floorY - 5)
        .setDepth(5);
      this.treeViews.push({ plotId: tp.id, x: tp.x, gfx });
    }
    this.redrawTreePlots();
  }

  private redrawTreePlots(): void {
    for (const tv of this.treeViews) {
      const state = this.session.state.treePlots[tv.plotId];
      const g = tv.gfx;
      g.clear();
      if (!state || state.stage === 'felled') {
        g.fillStyle(0x634832);
        g.fillRect(-7, -4, 14, 4);
        g.lineStyle(1, 0xd2a454);
        g.strokeRect(-9, -6, 18, 6);
      } else if (state.stage === 'sapling') {
        g.fillStyle(0x6d4a33);
        g.fillRect(-1, -10, 2, 10);
        g.fillStyle(0x62ab4e);
        g.fillTriangle(-6, -8, 0, -18, 6, -8);
      } else if (state.stage === 'young') {
        g.fillStyle(0x6d4a33);
        g.fillRect(-2, -18, 4, 18);
        g.fillStyle(0x478c49);
        g.fillTriangle(-10, -14, 0, -34, 10, -14);
      } else {
        // Golden-rimmed choppable tree plot base
        g.fillStyle(0x4a3322);
        g.fillRect(-11, -4, 22, 4);
        g.lineStyle(1, 0xf0ca75);
        g.strokeRect(-12, -5, 24, 5);
        // Warm foreground trunk with bark highlight & axe notch
        g.fillStyle(0x8a5838);
        g.fillRect(-4, -26, 8, 22);
        g.fillStyle(0xa86f49);
        g.fillRect(-2, -25, 2, 20);
        g.fillStyle(0xf2cf79);
        g.fillRect(1, -13, 3, 2);
        // Vibrant layered foreground canopy (distinct from distant misty pines)
        g.fillStyle(0x2d7a47);
        g.fillTriangle(-17, -18, 0, -40, 17, -18);
        g.fillStyle(0x46a357);
        g.fillTriangle(-14, -28, 0, -50, 14, -28);
        g.fillStyle(0x75cc6c);
        g.fillTriangle(-10, -37, 0, -56, 10, -37);
        const chopHits = this.treeChopHits[tv.plotId] ?? 0;
        if (chopHits > 0) {
          const req = Math.max(1, 3 - getToolHitsReduction(this.session.state, 'axe'));
          const ratio = Math.min(1, chopHits / req);
          g.fillStyle(0x1b1d22, 0.9);
          g.fillRect(-11, -58, 22, 4);
          g.fillStyle(0xf2cf79);
          g.fillRect(-10, -57, Math.round(20 * ratio), 2);
        }
      }
    }
  }

  private shortDoorLabel(door: ZoneDoorDef): string {
    const map: Record<string, string> = {
      forest: 'FOREST',
      village: 'VILLAGE',
      library: 'LIBRARY',
      energy_hub: 'ENERGY',
      cave: 'QUARRY',
      coal_mine: 'COAL MINE',
      quartz_cavern: 'QUARTZ',
      sanctuary: 'SANCTUARY',
      greenhouse: 'GREENHOUSE',
      landfill: 'LANDFILL',
      recycling_center: 'RECYCLER',
      water_purifier: 'PURIFIER',
      shore: 'SHORE',
      coral_nursery: 'REEF DIVE',
    };
    return map[door.toZone] ?? door.label.split(' ')[0].toUpperCase();
  }

  private drawResidentsAndDoors(): void {
    const zone = ZONES[this.session.state.zone];
    const y = zone.floorY;
    const charY = zone.floorY + 2;

    for (const door of zone.doors) {
      const g = this.add.graphics().setPosition(door.x, y).setDepth(6);
      let labelY = y - 27;
      if (
        door.toZone === 'cave' ||
        door.toZone === 'coal_mine' ||
        door.toZone === 'quartz_cavern'
      ) {
        g.fillStyle(0x424554);
        g.fillRect(-16, -30, 32, 30);
        g.fillStyle(0x161824);
        g.fillRect(-11, -24, 22, 24);
        labelY = y - 36;
      } else {
        // Planted wooden post with stone/soil footing so signpost never looks floating
        g.fillStyle(0x4e545c);
        g.fillRect(-6, -3, 12, 3);
        g.fillStyle(0x76513a);
        g.fillRect(-3, -24, 6, 22);
        g.fillStyle(0x573a28);
        g.fillRect(1, -24, 2, 22);
        g.fillStyle(0x8e6940);
        g.fillRect(-33, -34, 66, 14);
        g.lineStyle(1, UI_PALETTE.gold);
        g.strokeRect(-33, -34, 66, 14);
      }
      this.add
        .existing(
          addPixelText(this, door.x, labelY, this.shortDoorLabel(door), {
            variant: 'light',
            originX: 0.5,
            originY: 0.5,
          }),
        )
        .setDepth(7);
    }

    for (const npc of zone.npcs) {
      const def = RESIDENTS[npc.residentId];
      if (def.spriteKey && this.textures.exists(def.spriteKey)) {
        this.add.sprite(npc.x, charY, def.spriteKey).setOrigin(0.5, 1).setDepth(9);
      }
      this.add
        .existing(
          addPixelText(this, npc.x, charY - 37, def.name, {
            variant: 'gold',
            originX: 0.5,
            originY: 0.5,
          }),
        )
        .setDepth(10);
    }
  }

  private drawPlayer(): void {
    const zone = ZONES[this.session.state.zone];
    const startX = Phaser.Math.Clamp(this.session.state.playerX, 20, zone.width - 20);
    const startY = zone.underwater
      ? Phaser.Math.Clamp(this.session.state.playerY || 145, 72, zone.floorY - 2)
      : zone.floorY + 2;

    this.player = this.add.sprite(startX, startY, 'player.cruaz.0').setOrigin(0.5, 1).setDepth(12);
    this.player.setFlipX(startX > zone.width / 2);
  }

  private createHud(): void {
    this.hudContainer = this.add.container(0, 0).setDepth(60).setScrollFactor(0);
    const top = this.add.graphics();
    top.fillStyle(0x161a20, 0.92);
    top.fillRect(0, 0, 480, 22);
    top.lineStyle(1, 0x9b7744);
    top.lineBetween(0, 22, 480, 22);
    this.hudContainer.add(top);

    this.titleText = addPixelText(this, 8, 11, '', {
      variant: 'gold',
      originX: 0,
      originY: 0.5,
      maxWidthPx: 210,
    });
    this.hudContainer.add(this.titleText);

    this.hudContainer.add(
      addPixelText(this, 472, 11, 'TAB:BAG P:QUEST C:CODEX K:PHOTO ESC:MENU', {
        variant: 'muted',
        originX: 1,
        originY: 0.5,
      }),
    );

    // Collapsible quest tracker (upper left)
    const qPanel = this.add.graphics();
    qPanel.fillStyle(0x1e2024, 0.93);
    qPanel.fillRect(6, 26, 214, 42);
    qPanel.lineStyle(1, 0xb1844d);
    qPanel.strokeRect(6, 26, 214, 42);
    this.hudContainer.add(qPanel);

    this.questText = addPixelText(this, 12, 30, '', {
      variant: 'light',
      maxWidthPx: 186,
      lineSpacing: 2,
    });
    this.hudContainer.add(this.questText);

    const toggleZone = this.add
      .zone(209, 33, 16, 14)
      .setScrollFactor(0)
      .setInteractive({ useHandCursor: true });
    const toggleLbl = addPixelText(this, 209, 33, '-', {
      variant: 'gold',
      originX: 0.5,
      originY: 0.5,
    });
    toggleZone.on('pointerdown', () => {
      this.questCollapsed = !this.questCollapsed;
      toggleLbl.setText(this.questCollapsed ? '+' : '-');
      qPanel.setVisible(!this.questCollapsed);
      this.questText.setVisible(!this.questCollapsed);
    });
    this.hudContainer.add([toggleZone, toggleLbl]);

    // Pollution Meter (upper right)
    const mPanel = this.add.graphics();
    mPanel.fillStyle(0x1e2024, 0.93);
    mPanel.fillRect(284, 26, 190, 28);
    mPanel.lineStyle(1, 0xb1844d);
    mPanel.strokeRect(284, 26, 190, 28);
    this.hudContainer.add(mPanel);

    this.meterText = addPixelText(this, 290, 30, '', { variant: 'light' });
    this.hudContainer.add(this.meterText);
    this.meterBar = this.add.graphics();
    this.hudContainer.add(this.meterBar);

    // Hotbar (bottom)
    const barBg = this.add.graphics();
    barBg.fillStyle(0x232428, 0.96);
    barBg.fillRect(68, 234, 344, 34);
    barBg.lineStyle(1, UI_PALETTE.gold);
    barBg.strokeRect(70, 236, 340, 30);
    this.hudContainer.add(barBg);

    this.hotbarGfx = this.add.container(0, 0);
    this.hudContainer.add(this.hotbarGfx);

    // Proximity prompt (clamped cleanly inside viewport)
    this.promptBox = this.add.container(0, 0).setDepth(70).setVisible(false);
    this.promptBg = this.add.graphics();
    this.promptLabel = addPixelText(this, 0, -2, '', {
      variant: 'light',
      originX: 0.5,
      originY: 0.5,
    });
    this.promptBox.add([this.promptBg, this.promptLabel]);

    this.toastBg = this.add.graphics().setDepth(79).setScrollFactor(0).setVisible(false);
    this.toastText = addPixelText(this, 240, 82, '', {
      variant: 'gold',
      originX: 0.5,
      originY: 0.5,
    })
      .setDepth(80)
      .setScrollFactor(0)
      .setVisible(false);

    // Non-blocking Eco Fact banner
    this.ecoBanner = this.add.container(0, 0).setDepth(75).setScrollFactor(0).setVisible(false);
    const eb = this.add.graphics();
    eb.fillStyle(0x1b2621, 0.96);
    eb.fillRect(64, 74, 352, 34);
    eb.lineStyle(1, 0x7ab86c);
    eb.strokeRect(64, 74, 352, 34);
    this.ecoBannerText = addPixelText(this, 240, 91, '', {
      variant: 'green',
      originX: 0.5,
      originY: 0.5,
      maxWidthPx: 332,
      align: 'center',
      lineSpacing: 2,
    });
    this.ecoBanner.add([eb, this.ecoBannerText]);
  }

  private refreshHud(): void {
    const zone = ZONES[this.session.state.zone];
    const shortTitle = zone.name.length > 26 ? `${zone.name.slice(0, 24)}..` : zone.name;
    this.titleText.setText(shortTitle.toUpperCase());
    const summary = getActiveQuestSummary(this.session.state);
    const objLine =
      summary.objectiveText.length > 56
        ? `${summary.objectiveText.slice(0, 54)}..`
        : summary.objectiveText;
    this.questText.setText(wrapPixelText(`${summary.title}\n${objLine}`, 30));

    const meter = this.session.state.meters[zone.chapter];
    const cat = getMeterCategoryLabel(meter);
    this.meterText.setText(`POLLUTION ${meter}/100 - ${cat.toUpperCase()}`);
    this.meterBar.clear();
    this.meterBar.fillStyle(0x2e343c);
    this.meterBar.fillRect(290, 42, 176, 7);
    this.meterBar.fillStyle(meter <= 25 ? 0x62b56e : meter <= 55 ? 0xd2a454 : 0xc46050);
    this.meterBar.fillRect(290, 42, Math.round((176 * meter) / 100), 7);
    if (this.session.state.settings.colorblindCues) {
      this.meterBar.lineStyle(1, 0xfff0d0);
      this.meterBar.lineBetween(342, 42, 342, 49);
      this.meterBar.lineBetween(392, 42, 392, 49);
    }

    this.refreshHotbar();
  }

  private refreshHotbar(): void {
    this.hotbarGfx.removeAll(true);
    for (let i = 0; i < HOTBAR_SLOTS; i++) {
      const sx = 76 + i * 33;
      const sy = 239;
      const g = this.add.graphics();
      const selected = i === this.session.state.selectedHotbar;
      g.fillStyle(selected ? 0x4b402f : 0x1e2024);
      g.fillRect(sx, sy, 27, 24);
      g.lineStyle(1, selected ? 0xf2cf79 : 0x8e6b3d);
      g.strokeRect(sx, sy, 27, 24);
      this.hotbarGfx.add(g);

      const slot = this.session.state.slots[i];
      if (slot) {
        const def = ITEMS[slot.itemId];
        if (def && this.textures.exists(def.iconKey)) {
          this.hotbarGfx.add(this.add.image(sx + 13, sy + 11, def.iconKey));
        }
        if (slot.qty > 1) {
          this.hotbarGfx.add(
            addPixelText(this, sx + 26, sy + 24, String(slot.qty), {
              variant: 'light',
              originX: 1,
              originY: 1,
            }),
          );
        }
        if (this.session.state.settings.colorblindCues && def) {
          this.hotbarGfx.add(addPixelText(this, sx + 18, sy + 1, def.symbol, { variant: 'green' }));
        }
      }
      this.hotbarGfx.add(
        addPixelText(this, sx + 2, sy + 1, String((i + 1) % 10), { variant: 'muted' }),
      );
    }
  }

  private nearestInteractable():
    | { kind: 'door'; door: ZoneDoorDef; dist: number }
    | { kind: 'npc'; residentId: ResidentId; x: number; dist: number }
    | { kind: 'station'; station: ZoneStationDef; dist: number }
    | { kind: 'tree'; plotId: string; x: number; dist: number }
    | null {
    const zone = ZONES[this.session.state.zone];
    const px = this.player.x;
    const candidates: Array<
      | { kind: 'door'; door: ZoneDoorDef; dist: number }
      | { kind: 'npc'; residentId: ResidentId; x: number; dist: number }
      | { kind: 'station'; station: ZoneStationDef; dist: number }
      | { kind: 'tree'; plotId: string; x: number; dist: number }
    > = [];

    for (const d of zone.doors) {
      const dist = Math.abs(d.x - px);
      if (dist < 30) candidates.push({ kind: 'door', door: d, dist });
    }
    for (const n of zone.npcs) {
      const dist = Math.abs(n.x - px);
      if (dist < 30) candidates.push({ kind: 'npc', residentId: n.residentId, x: n.x, dist });
    }
    for (const st of zone.stations) {
      const dist = Math.abs(st.x - px);
      if (dist < 30) candidates.push({ kind: 'station', station: st, dist });
    }
    for (const tp of zone.treePlots) {
      const state = this.session.state.treePlots[tp.id];
      if (state && state.stage === 'felled') {
        const dist = Math.abs(tp.x - px);
        if (dist < 28) candidates.push({ kind: 'tree', plotId: tp.id, x: tp.x, dist });
      }
    }

    candidates.sort((a, b) => a.dist - b.dist);
    return candidates[0] ?? null;
  }

  private nearestNodeOrMatureTree(
    targetX?: number,
  ):
    | { kind: 'node'; node: ZoneNodeDef }
    | { kind: 'mature_tree'; plotId: string; x: number }
    | null {
    const zone = ZONES[this.session.state.zone];
    const now = Date.now();
    const px = this.player.x;
    const refX = targetX ?? px;

    const nodes = zone.nodes
      .filter((n) => {
        const until = this.session.state.nodeRespawnAt[n.id] ?? 0;
        return until !== -1 && until <= now && Math.abs(n.x - px) < 38 && Math.abs(n.x - refX) < 44;
      })
      .sort((a, b) => Math.abs(a.x - refX) - Math.abs(b.x - refX));
    if (nodes[0]) return { kind: 'node', node: nodes[0] };

    const trees = zone.treePlots
      .filter((tp) => {
        const s = this.session.state.treePlots[tp.id];
        return s?.stage === 'mature' && Math.abs(tp.x - px) < 38 && Math.abs(tp.x - refX) < 44;
      })
      .sort((a, b) => Math.abs(a.x - refX) - Math.abs(b.x - refX));
    if (trees[0]) return { kind: 'mature_tree', plotId: trees[0].id, x: trees[0].x };

    return null;
  }

  private updateProximityPrompt(): void {
    const zone = ZONES[this.session.state.zone];
    const near = this.nearestInteractable();
    let label = '';
    let tx = this.player.x;
    let ty = zone.floorY - 56;

    if (near) {
      if (near.kind === 'door') {
        label = `E: Enter ${near.door.label}`;
        tx = near.door.x;
      } else if (near.kind === 'npc') {
        label = `E: Talk to ${RESIDENTS[near.residentId].name}`;
        tx = near.x;
      } else if (near.kind === 'station') {
        label = `E: ${near.station.label.split(' (')[0]}`;
        tx = near.station.x;
      } else {
        label = 'E: Plant Sapling';
        tx = near.x;
      }
    } else {
      const gather = this.nearestNodeOrMatureTree();
      if (gather) {
        tx = gather.kind === 'node' ? gather.node.x : gather.x;
        ty = zone.floorY - 48;
        if (gather.kind === 'mature_tree') {
          label = 'HOLD J: Chop Tree';
        } else {
          const itemName = ITEMS[gather.node.itemId]?.name ?? gather.node.itemId;
          if (gather.node.kind === 'coal') label = `HOLD J: Dig ${itemName}`;
          else if (gather.node.kind === 'quartz') label = `HOLD J: Extract ${itemName}`;
          else if (gather.node.kind === 'copper') label = `HOLD J: Mine ${itemName}`;
          else if (gather.node.kind === 'stone') label = `HOLD J: Break ${itemName}`;
          else if (gather.node.kind === 'wood') label = `HOLD J: Chop ${itemName}`;
          else label = `E/J: Collect ${itemName}`;
        }
      }
    }

    if (!label) {
      this.promptBox.setVisible(false);
      return;
    }

    this.promptLabel.setText(label);
    const halfW = Math.max(46, Math.round(label.length * 3 + 10));
    this.promptBg.clear();
    this.promptBg.fillStyle(0x1b1d22, 0.96);
    this.promptBg.fillRect(-halfW, -10, halfW * 2, 16);
    this.promptBg.lineStyle(1, UI_PALETTE.gold);
    this.promptBg.strokeRect(-halfW, -10, halfW * 2, 16);

    const clampedX = Phaser.Math.Clamp(tx, halfW + 8, zone.width - halfW - 8);
    this.promptBox.setPosition(clampedX, ty).setVisible(true);
  }

  private performInteract(): void {
    const near = this.nearestInteractable();
    if (!near) {
      const gather = this.nearestNodeOrMatureTree();
      if (gather && this.requiresHoldToGather(gather)) {
        this.showToast('Hold J (or hold click) to chop or mine!');
        return;
      }
      this.performPrimaryAction();
      return;
    }

    if (near.kind === 'door') {
      const check = this.session.canPassDoor(near.door.id);
      if (!check.allowed) {
        AudioService.playSfx('fail');
        this.showToast(check.reason ?? 'Route locked.');
        return;
      }
      AudioService.playSfx('ui');
      this.session.visitZone(near.door.toZone, near.door.spawnX);
      this.scene.restart({ state: this.session.state, fresh: false });
      return;
    }

    if (near.kind === 'npc') {
      this.handleTalkNpc(near.residentId);
      return;
    }

    if (near.kind === 'tree') {
      const res = this.session.plantPlot(near.plotId, Date.now());
      if (res.ok) {
        AudioService.playSfx('harvest');
        this.showToast('Sapling planted - grows in ~45s');
        this.redrawTreePlots();
        this.refreshHud();
      } else if (this.session.recoverSapling()) {
        AudioService.playSfx('ui');
        this.showToast('Rowan provided a spare Sapling! Press E again.');
        this.refreshHud();
      } else {
        this.showToast('Need a Sapling to plant here.');
      }
      return;
    }

    this.handleStation(near.station);
  }

  private requiresHoldToGather(target: ReturnType<WorldScene['nearestNodeOrMatureTree']>): boolean {
    if (!target) return false;
    if (target.kind === 'mature_tree') return true;
    return (
      target.node.kind === 'stone' ||
      target.node.kind === 'copper' ||
      target.node.kind === 'coal' ||
      target.node.kind === 'quartz' ||
      target.node.kind === 'wood'
    );
  }

  private performPrimaryAction(worldX?: number): void {
    const target = this.nearestNodeOrMatureTree(worldX);
    if (!target) return;

    if (target.kind === 'mature_tree') {
      const req = Math.max(1, 3 - getToolHitsReduction(this.session.state, 'axe'));
      const hits = (this.treeChopHits[target.plotId] ?? 0) + 1;
      if (hits < req) {
        this.treeChopHits[target.plotId] = hits;
        AudioService.playSfx('gather');
        if (!this.session.state.settings.reducedEffects) {
          this.cameras.main.shake(50, 0.002);
        }
        this.redrawTreePlots();
        this.showToast(`Chopping ${hits}/${req}`);
        return;
      }
      this.treeChopHits[target.plotId] = 0;
      const res = this.session.fellTreePlot(target.plotId);
      if (res.ok) {
        AudioService.playSfx('harvest');
        this.showToast(`+${res.woodGained} Wood - +${res.saplingGained} Sapling`);
        this.redrawTreePlots();
        this.refreshHud();
      } else {
        this.showToast(STRINGS_EN.inventoryFull);
      }
      return;
    }

    const res = this.session.hitNode(target.node.id, Date.now());
    if (!res.hit) return;
    if (res.reason === 'bag_full') {
      AudioService.playSfx('fail');
      this.showToast(STRINGS_EN.inventoryFull);
      return;
    }
    if (res.completed) {
      AudioService.playSfx('harvest');
      this.showToast(`+${res.gained} ${ITEMS[res.itemId ?? '']?.name ?? ''}`);
      this.refreshNodesVisibility();
      this.refreshHud();
    } else {
      AudioService.playSfx('gather');
      if (!this.session.state.settings.reducedEffects) {
        this.cameras.main.shake(60, 0.0025);
      }
      this.showToast(`Hit ${res.hits}/${res.requiredHits}`);
    }
  }

  private handleTalkNpc(residentId: ResidentId): void {
    const prevActive = getActiveMainQuest(this.session.state);
    const completedIds = this.session.talkResident(residentId, false);
    const completedMain = completedIds.find((id) => QUEST_MAP[id]?.kind === 'main');
    const nextActive = getActiveMainQuest(this.session.state);
    const sideOffers = getAvailableSideQuestsFor(this.session.state, residentId);

    let lines = RESIDENT_GREETINGS[residentId];
    if (completedMain && QUEST_DIALOGUE[completedMain]?.complete) {
      lines = QUEST_DIALOGUE[completedMain].complete ?? lines;
    } else if (nextActive && nextActive.giver === residentId) {
      const copy = QUEST_DIALOGUE[nextActive.id];
      if (copy) {
        lines = prevActive?.id === nextActive.id ? copy.reminder : copy.offer;
      }
    }

    this.openDialogue(residentId, lines, () => {
      if (residentId === 'fenn') {
        this.modalKind = 'panel';
        this.modalTag = 'other';
        this.modal = showTradePanel(
          this,
          this.session,
          () => this.refreshHud(),
          () => this.closeModal(),
        );
      } else if (residentId === 'brann') {
        this.modalKind = 'panel';
        this.modalTag = 'other';
        this.modal = showUpgradePanel(
          this,
          this.session,
          () => this.refreshHud(),
          () => this.closeModal(),
        );
      } else {
        if (residentId === 'rowan' && this.session.recoverSapling()) {
          this.showToast('Rowan gave you a spare Sapling.');
        }
        if (sideOffers.length > 0) {
          const offer = sideOffers[0];
          this.modalKind = 'panel';
          this.modalTag = 'other';
          this.modal = showConfirmOverlay(
            this,
            `OPTIONAL: ${offer.title.toUpperCase()}`,
            `${offer.description} Reward: ${offer.reward.summary}.`,
            'ACCEPT QUEST',
            () => {
              acceptSideQuest(this.session.state, offer.id, this.session.bus);
              this.session.save();
              this.closeModal();
              this.refreshHud();
              this.showToast(`Accepted: ${offer.title}`);
            },
            () => this.closeModal(),
          );
        }
      }
      this.refreshHud();
    });
  }

  private handleStation(station: ZoneStationDef): void {
    if (station.station === 'air_station') {
      this.session.interactTarget('air_station');
      this.modalKind = 'panel';
      this.modal = showAirStationPanel(this, this.session, () => this.closeModal());
      return;
    }
    if (station.station === 'library_shelf') {
      this.openCodexModal();
      return;
    }
    if (station.station === 'greenhouse') {
      this.modalKind = 'panel';
      this.modal = showGreenhousePanel(
        this,
        this.session,
        () => this.refreshHud(),
        () => this.closeModal(),
      );
      return;
    }
    if (station.station === 'anvil') {
      this.modalKind = 'panel';
      this.modal = showUpgradePanel(
        this,
        this.session,
        () => this.refreshHud(),
        () => this.closeModal(),
      );
      return;
    }
    if (station.station === 'beacon') {
      const q43Done = this.session.state.quests.q4_3_room_for_reef?.status === 'completed';
      if (!q43Done) {
        this.showToast('Complete Chapters 1-4 before activating the Harmony Beacon.');
        return;
      }
      const res = this.session.activateBeacon();
      this.scene.start('Ending', {
        ending: res.ending,
        average: res.average,
        state: this.session.state,
      });
      return;
    }
    if (station.station === 'furnace') {
      this.openFurnaceMenu();
      return;
    }
    if (station.station === 'workbench' || station.station === 'recycler') {
      this.openBagModal(station.station);
      return;
    }
    if (station.minigameId) {
      this.launchMinigame(station.minigameId);
    }
  }

  private openFurnaceMenu(): void {
    this.closeModal();
    this.modalKind = 'panel';
    const box = createPanelShell(
      this,
      54,
      46,
      372,
      178,
      "CAIRN'S FURNACE",
      'SELECT A SMELTING RECIPE (USES HEAT CONTROL)',
      0.35,
      () => this.closeModal(),
    );
    this.modal = box;
    const furnaceRecipes = RECIPES.filter(
      (r) => r.station === 'furnace' && this.session.state.unlockedRecipes.includes(r.id),
    );
    if (furnaceRecipes.length === 0) {
      box.add(
        addPixelText(
          this,
          240,
          120,
          'Complete Smog Wraith Parry in Gray Quarry to unlock Copper Smelting.',
          {
            variant: 'muted',
            originX: 0.5,
            originY: 0.5,
            maxWidthPx: 320,
            align: 'center',
          },
        ),
      );
    } else {
      furnaceRecipes.forEach((rec, idx) => {
        const ry = 92 + idx * 42;
        const craftCheck = checkCraft(this.session.state, rec.id, 'furnace');
        const label =
          craftCheck.reason === 'missing_ember_hand'
            ? `${rec.name} (Needs Ember Hand)`
            : craftCheck.reason === 'missing_ingredients'
              ? `${rec.name} (Missing Materials)`
              : rec.name;
        const ingredientsText = rec.inputs
          .map((inp) => `${inp.qty} ${ITEMS[inp.itemId]?.name ?? inp.itemId}`)
          .join(' + ');
        createPixelButton(
          this,
          box,
          240,
          ry,
          250,
          20,
          label,
          () => {
            this.closeModal();
            this.launchMinigame('heat_control', rec.id);
          },
          !craftCheck.ok,
        );
        box.add(
          addPixelText(this, 240, ry + 15, `Needs: ${ingredientsText}`, {
            variant: craftCheck.ok ? 'muted' : 'warn',
            originX: 0.5,
            originY: 0.5,
          }),
        );
      });
    }
    createPixelButton(this, box, 240, 198, 102, 17, 'CLOSE', () => this.closeModal());
  }

  private launchMinigame(minigameId: MinigameId, recipeId?: string): void {
    this.session.save();
    this.scene.start('MinigameHost', {
      minigameId,
      recipeId,
      state: this.session.state,
    });
  }

  private openDialogue(speaker: ResidentId, lines: string[], done?: () => void): void {
    this.closeModal();
    this.modalKind = 'dialogue';
    this.dialogueSpeaker = speaker;
    this.dialogueLines = lines;
    this.dialogueIdx = 0;
    this.dialogueDone = done;
    this.dialogueHoldMs = 0;
    this.renderDialogue();
  }

  private renderDialogue(): void {
    this.modal?.destroy(true);
    const box = this.add.container(0, 0).setDepth(130).setScrollFactor(0);
    this.modal = box;

    const isLarge = this.session.state.settings.textSize === 'large';
    const boxY = isLarge ? 132 : 150;
    const boxH = isLarge ? 124 : 106;

    const g = this.add.graphics();
    g.fillStyle(0x17181d, 0.96);
    g.fillRect(14, boxY, 452, boxH);
    g.lineStyle(2, 0xa97c3f);
    g.strokeRect(14, boxY, 452, boxH);
    g.lineStyle(1, 0x69583c);
    g.strokeRect(20, boxY + 6, 440, boxH - 12);
    drawLeafVines(g, 14, boxY, 452, boxH);
    box.add(g);

    const resident = RESIDENTS[this.dialogueSpeaker];
    const hasPortrait = resident.portraitKey && this.textures.exists(resident.portraitKey);
    const textX = hasPortrait ? 94 : 30;
    const wrapW = hasPortrait ? 350 : 416;

    if (hasPortrait && resident.portraitKey) {
      g.fillStyle(0x222328);
      g.fillRect(22, boxY + 14, 56, 66);
      g.lineStyle(1, 0xa97c3f);
      g.strokeRect(22, boxY + 14, 56, 66);
      box.add(this.add.image(50, boxY + 47, resident.portraitKey));
    }

    box.add(addPixelText(this, textX, boxY + 10, resident.name.toUpperCase(), { variant: 'gold' }));

    const scale = isLarge ? 2 : 1;
    const lineSpacing = this.session.state.settings.textSize === 'small' ? 1 : 3;
    box.add(
      addPixelText(this, textX, boxY + 26, this.dialogueLines[this.dialogueIdx] ?? '', {
        variant: 'light',
        scale,
        maxWidthPx: wrapW,
        lineSpacing,
      }),
    );

    const isLast = this.dialogueIdx + 1 >= this.dialogueLines.length;
    createPixelButton(this, box, 452, boxY + 13, 16, 13, 'X', () => this.closeModal());
    createPixelButton(this, box, 422, boxY + boxH - 15, 56, 15, isLast ? 'DONE' : 'NEXT', () =>
      this.advanceDialogue(),
    );
    box.add(
      addPixelText(
        this,
        386,
        boxY + boxH - 15,
        `${this.dialogueIdx + 1}/${this.dialogueLines.length} - ${STRINGS_EN.holdESkip}`,
        { variant: 'muted', originX: 1, originY: 0.5 },
      ),
    );
    AudioService.playSfx('dialogue');
  }

  private advanceDialogue(): void {
    if (this.dialogueIdx + 1 < this.dialogueLines.length) {
      this.dialogueIdx += 1;
      this.renderDialogue();
      return;
    }
    this.finishDialogue();
  }

  private finishDialogue(): void {
    const done = this.dialogueDone;
    this.closeModal();
    done?.();
  }

  private openBagModal(station: StationId | null = null): void {
    this.closeModal();
    this.modalKind = 'panel';
    this.modalTag = 'bag';
    this.modal = showBagAndCraftPanel(
      this,
      this.session,
      station,
      () => this.refreshHud(),
      () => this.closeModal(),
    );
  }

  private openQuestModal(): void {
    this.closeModal();
    this.modalKind = 'panel';
    this.modalTag = 'quests';
    this.modal = showQuestLogPanel(this, this.session, () => this.closeModal());
  }

  private openCodexModal(): void {
    this.closeModal();
    this.modalKind = 'panel';
    this.modalTag = 'codex';
    this.modal = showCodexPanel(this, this.session, () => this.closeModal());
  }

  private openJournalModal(): void {
    this.closeModal();
    this.modalKind = 'panel';
    this.modalTag = 'journal';
    this.modal = showJournalPanel(this, this.session, () => this.closeModal());
  }

  private openPauseMenu(): void {
    this.closeModal();
    this.modalKind = 'pause';
    const box = createPanelShell(
      this,
      96,
      36,
      288,
      198,
      'PAUSED',
      'PROGRESS AUTOSAVES AT MILESTONES',
      0.35,
      () => this.closeModal(),
    );
    this.modal = box;

    createPixelButton(this, box, 240, 84, 158, 19, 'RESUME', () => this.closeModal());
    createPixelButton(this, box, 240, 109, 158, 19, 'FIELD JOURNAL', () => this.openJournalModal());
    createPixelButton(this, box, 240, 134, 158, 19, 'SETTINGS', () => {
      this.closeModal();
      this.modalKind = 'panel';
      this.modalTag = 'settings';
      this.modal = showSettingsOverlay(
        this,
        this.session.state.settings,
        () => {
          this.inputSvc.rebindAll();
          this.session.save();
          this.refreshHud();
        },
        () => this.closeModal(),
      );
    });
    createPixelButton(this, box, 240, 159, 158, 19, 'SAVE & QUIT', () => {
      this.session.save();
      this.scene.start('Title');
    });
    createPixelButton(this, box, 240, 189, 158, 19, 'NEW GAME', () => {
      this.closeModal();
      this.modalKind = 'panel';
      this.modal = showConfirmOverlay(
        this,
        'RESET JOURNEY?',
        'This starts a fresh Chapter 1 save and moves your current save to backup.',
        'START NEW',
        () => {
          clearSaveForNewGame();
          this.closeModal();
          this.scene.start('Title');
        },
        () => this.closeModal(),
      );
    });
  }

  private async takePhoto(): Promise<void> {
    if (!canSavePhoto(this.session.state)) {
      this.showToast(STRINGS_EN.journalFull);
      this.openJournalModal();
      return;
    }

    const zone = ZONES[this.session.state.zone];
    const tags: string[] = [];
    for (const spot of zone.photoSpots) {
      if (Math.abs(spot.x - this.player.x) < 95) {
        tags.push(spot.tag);
      }
    }

    this.hudContainer.setVisible(false);
    this.promptBox.setVisible(false);
    this.toastText.setVisible(false);
    this.toastBg.setVisible(false);
    this.ecoBanner.setVisible(false);
    this.game.renderer.snapshot((image) => {
      this.hudContainer.setVisible(true);
      AudioService.playSfx('shutter');
      if (!this.session.state.settings.reducedEffects) {
        this.cameras.main.flash(140, 255, 255, 255);
      }
      const photoId = `photo_${Date.now()}`;
      const caption = tags.includes('wildlife')
        ? 'Wildlife Sanctuary Sighting'
        : tags.includes('reef')
          ? 'Coral Reef Terrace'
          : zone.name;
      const res = this.session.capturePhoto(photoId, caption, tags);
      if (res.ok && image instanceof HTMLImageElement) {
        const c = document.createElement('canvas');
        c.width = 480;
        c.height = 270;
        const ctx = c.getContext('2d');
        ctx?.drawImage(image, 0, 0, 480, 270);
        c.toBlob((blob) => {
          if (blob) void savePhotoBlob(photoId, blob);
        }, 'image/png');
        this.showToast(
          `Photo saved (${this.session.state.journalPhotos.length}/20) - Pause > Journal`,
        );
      }
    });
  }

  private closeModal(): void {
    this.modal?.destroy(true);
    this.modal = undefined;
    this.modalKind = null;
    this.modalTag = null;
  }

  private showToast(msg: string): void {
    const wrapped = wrapPixelText(msg, 68);
    const lines = wrapped.split('\n');
    const maxLen = Math.max(...lines.map((l) => l.length));
    this.toastText.setText(wrapped).setVisible(true);
    const halfW = Math.min(228, Math.max(60, Math.round(maxLen * 3 + 10)));
    const h = lines.length > 1 ? 18 + (lines.length - 1) * 11 : 18;
    const topY = 82 - Math.round(h / 2);
    this.toastBg.clear();
    this.toastBg.fillStyle(0x1b1d22, 0.94);
    this.toastBg.fillRect(240 - halfW, topY, halfW * 2, h);
    this.toastBg.lineStyle(1, UI_PALETTE.gold);
    this.toastBg.strokeRect(240 - halfW, topY, halfW * 2, h);
    this.toastBg.setVisible(true);
    this.toastUntil = this.time.now + 2100;
  }

  private showEcoBanner(msg: string): void {
    this.ecoBannerText.setText(wrapPixelText(msg, 55));
    this.ecoBanner.setVisible(true);
    this.ecoBannerUntil = this.time.now + 5200;
  }
}
