import Phaser from 'phaser';
import { CODEX_ENTRIES } from '../content/codex';
import { ITEMS } from '../content/items';
import { QUESTS } from '../content/quests';
import { RECIPES } from '../content/recipes';
import { RESIDENTS } from '../content/residents';
import { STRINGS_EN } from '../content/strings.en';
import type { ChapterId, StationId } from '../content/types';
import { TREE_SPECIES } from '../content/zones';
import { checkCraft } from '../core/Crafting';
import { GameSession } from '../core/GameSession';
import { countItem, swapSlots } from '../core/Inventory';
import { findBeforeAfterSuggestions } from '../core/JournalSystem';
import { getMeterCategoryLabel } from '../core/PollutionSystem';
import { getObjectiveProgress } from '../core/QuestEngine';
import { getVisibleTrades } from '../core/TradeSystem';
import { getNextToolUpgrade } from '../core/UpgradeSystem';
import { AudioService } from '../services/AudioService';
import { deletePhotoBlob, loadPhotoBlob, triggerPngDownload } from '../services/JournalDb';
import { addPixelText, createPanelShell, createPixelButton } from './PixelTheme';

export function showBagAndCraftPanel(
  scene: Phaser.Scene,
  session: GameSession,
  nearbyStation: StationId | null,
  onChanged: () => void,
  onClose: () => void,
): Phaser.GameObjects.Container {
  const container = scene.add.container(0, 0).setDepth(130).setScrollFactor(0);
  let tab: 'bag' | 'craft' = nearbyStation ? 'craft' : 'bag';
  let selectedSlot: number | null = null;
  let recipeOffset = 0;
  let statusMsg = nearbyStation
    ? `Station: ${nearbyStation.toUpperCase()}`
    : 'Walk near Workbench, Furnace, or Recycler to craft.';

  const closePanel = (): void => {
    container.destroy(true);
    onClose();
  };

  const render = (): void => {
    container.removeAll(true);
    const box = createPanelShell(
      scene,
      24,
      14,
      432,
      242,
      'INVENTORY & CRAFTING',
      statusMsg,
      0.35,
      closePanel,
    );
    container.add(box);

    createPixelButton(scene, box, 155, 52, 92, 16, tab === 'bag' ? '[BAG 40]' : 'BAG 40', () => {
      tab = 'bag';
      render();
    });
    createPixelButton(
      scene,
      box,
      275,
      52,
      102,
      16,
      tab === 'craft' ? '[RECIPES]' : 'RECIPES',
      () => {
        tab = 'craft';
        render();
      },
    );

    if (tab === 'bag') {
      for (let i = 0; i < 40; i++) {
        const col = i % 10;
        const row = Math.floor(i / 10);
        const sx = 44 + col * 39;
        const sy = 72 + row * 34 + (row === 0 ? 0 : 8);
        const g = scene.add.graphics();
        const isSel = selectedSlot === i;
        g.fillStyle(row === 0 ? 0x2c2a26 : 0x22242a);
        g.fillRect(sx, sy, 34, 29);
        g.lineStyle(1, isSel ? 0xf3d17b : row === 0 ? 0xb38a4c : 0x625c52);
        g.strokeRect(sx, sy, 34, 29);
        box.add(g);

        const slot = session.state.slots[i];
        if (slot) {
          const def = ITEMS[slot.itemId];
          if (def && scene.textures.exists(def.iconKey)) {
            box.add(scene.add.image(sx + 17, sy + 11, def.iconKey));
          } else {
            box.add(
              addPixelText(scene, sx + 17, sy + 11, def?.symbol ?? '?', {
                variant: 'gold',
                originX: 0.5,
                originY: 0.5,
              }),
            );
          }
          box.add(
            addPixelText(scene, sx + 32, sy + 27, String(slot.qty), {
              variant: 'light',
              originX: 1,
              originY: 1,
            }),
          );
          if (session.state.settings.colorblindCues && def) {
            box.add(addPixelText(scene, sx + 2, sy + 1, def.symbol, { variant: 'green' }));
          }
        }
        const zone = scene.add
          .zone(sx + 17, sy + 14, 34, 29)
          .setScrollFactor(0)
          .setInteractive({ useHandCursor: true });
        zone.on('pointerdown', () => {
          if (selectedSlot === null) {
            selectedSlot = i;
            const s = session.state.slots[i];
            statusMsg = s
              ? `${ITEMS[s.itemId]?.name ?? s.itemId} (${s.qty}) - click slot to move`
              : 'Empty slot selected';
          } else {
            swapSlots(session.state, selectedSlot, i);
            session.save();
            selectedSlot = null;
            statusMsg = 'Slot updated';
            onChanged();
          }
          render();
        });
        box.add(zone);
      }
      box.add(
        addPixelText(scene, 44, 104, 'HOTBAR (1-0) ABOVE - CLICK TWO SLOTS TO SWAP OR STACK', {
          variant: 'muted',
        }),
      );
    } else {
      const unlocked = RECIPES.filter((r) => session.state.unlockedRecipes.includes(r.id));
      const visible = unlocked.slice(recipeOffset, recipeOffset + 4);
      visible.forEach((recipe, idx) => {
        const ry = 76 + idx * 35;
        const check = checkCraft(session.state, recipe.id, nearbyStation);
        const ingText = recipe.inputs
          .map(
            (i) =>
              `${ITEMS[i.itemId]?.name ?? i.itemId} ${countItem(session.state, i.itemId)}/${i.qty}`,
          )
          .join(' + ');
        box.add(
          addPixelText(scene, 44, ry - 6, `${recipe.name} [${recipe.station.toUpperCase()}]`, {
            variant: check.ok ? 'green' : 'gold',
          }),
        );
        box.add(
          addPixelText(scene, 44, ry + 5, ingText, {
            variant: 'light',
            maxWidthPx: 295,
          }),
        );
        createPixelButton(
          scene,
          box,
          392,
          ry + 3,
          84,
          18,
          check.ok
            ? 'CRAFT'
            : check.reason === 'wrong_station'
              ? `AT ${recipe.station.toUpperCase()}`
              : 'MISSING',
          () => {
            const res = session.craft(recipe.id, nearbyStation);
            if (res.ok) {
              AudioService.playSfx('craft');
              statusMsg = `Crafted ${res.producedQty}x ${recipe.name}!`;
              onChanged();
            } else {
              AudioService.playSfx('fail');
              statusMsg = `Cannot craft: ${res.reason ?? 'check requirements'}`;
            }
            render();
          },
          !check.ok,
        );
      });

      if (recipeOffset > 0) {
        createPixelButton(scene, box, 98, 232, 72, 16, 'PREV', () => {
          recipeOffset = Math.max(0, recipeOffset - 4);
          render();
        });
      }
      if (recipeOffset + 4 < unlocked.length) {
        createPixelButton(scene, box, 178, 232, 72, 16, 'NEXT', () => {
          recipeOffset += 4;
          render();
        });
      }
    }

    createPixelButton(scene, box, 376, 232, 100, 17, 'CLOSE', closePanel);
  };

  render();
  return container;
}

export function showQuestLogPanel(
  scene: Phaser.Scene,
  session: GameSession,
  onClose: () => void,
): Phaser.GameObjects.Container {
  const container = scene.add.container(0, 0).setDepth(130).setScrollFactor(0);
  let tab: 'main' | 'side' = 'main';
  let page = 0;

  const closePanel = (): void => {
    container.destroy(true);
    onClose();
  };

  const render = (): void => {
    container.removeAll(true);
    const box = createPanelShell(
      scene,
      30,
      16,
      420,
      238,
      'QUEST LOG',
      'SIDE QUESTS ARE OPTIONAL',
      0.35,
      closePanel,
    );
    container.add(box);

    createPixelButton(scene, box, 160, 52, 92, 16, tab === 'main' ? '[MAIN]' : 'MAIN', () => {
      tab = 'main';
      page = 0;
      render();
    });
    createPixelButton(
      scene,
      box,
      276,
      52,
      96,
      16,
      tab === 'side' ? '[SIDE (8)]' : 'SIDE (8)',
      () => {
        tab = 'side';
        page = 0;
        render();
      },
    );

    const list = QUESTS.filter((q) => q.kind === tab).filter((q) => session.state.quests[q.id]);
    const items = list.slice(page * 2, page * 2 + 2);
    if (items.length === 0) {
      box.add(
        addPixelText(scene, 240, 128, 'Talk to residents as chapters open to unlock side quests.', {
          variant: 'muted',
          originX: 0.5,
          originY: 0.5,
          maxWidthPx: 340,
          align: 'center',
        }),
      );
    } else {
      items.forEach((q, idx) => {
        const rec = session.state.quests[q.id];
        const done = rec?.status === 'completed';
        const ry = 72 + idx * 70;
        box.add(
          addPixelText(
            scene,
            48,
            ry,
            `[${done ? 'DONE' : 'ACTIVE'}] ${q.code} ${q.title} (${RESIDENTS[q.giver].name})`,
            { variant: done ? 'green' : 'gold', maxWidthPx: 382 },
          ),
        );
        const objText = q.objectives
          .map((o, oIdx) => {
            const prog = getObjectiveProgress(session.state, q, oIdx, o);
            return `${prog.done ? '[OK]' : '-'} ${o.label}`;
          })
          .join('\n');
        box.add(
          addPixelText(scene, 54, ry + 15, objText, {
            variant: 'light',
            maxWidthPx: 374,
            lineSpacing: 2,
          }),
        );
      });
    }

    if (page > 0) {
      createPixelButton(scene, box, 102, 232, 72, 16, 'PREV', () => {
        page -= 1;
        render();
      });
    }
    if ((page + 1) * 2 < list.length) {
      createPixelButton(scene, box, 182, 232, 72, 16, 'NEXT', () => {
        page += 1;
        render();
      });
    }
    createPixelButton(scene, box, 372, 232, 100, 17, 'CLOSE', closePanel);
  };

  render();
  return container;
}

export function showCodexPanel(
  scene: Phaser.Scene,
  session: GameSession,
  onClose: () => void,
): Phaser.GameObjects.Container {
  const container = scene.add.container(0, 0).setDepth(130).setScrollFactor(0);
  let chapter: ChapterId = session.state.chapter;
  let index = 0;

  const closePanel = (): void => {
    container.destroy(true);
    onClose();
  };

  const render = (): void => {
    container.removeAll(true);
    const total = CODEX_ENTRIES.length;
    const unlockedCount = session.state.codexUnlocked.length;
    const box = createPanelShell(
      scene,
      24,
      14,
      432,
      242,
      `ECOSAGA CODEX (${unlockedCount}/${total})`,
      'VERIFIED ENVIRONMENTAL KNOWLEDGE & SOURCES',
      0.35,
      closePanel,
    );
    container.add(box);

    const chapters: ChapterId[] = ['chapter-1', 'chapter-2', 'chapter-3', 'chapter-4'];
    chapters.forEach((ch, idx) => {
      createPixelButton(
        scene,
        box,
        90 + idx * 100,
        52,
        88,
        16,
        chapter === ch ? `[CH ${idx + 1}]` : `CH ${idx + 1}`,
        () => {
          chapter = ch;
          index = 0;
          render();
        },
      );
    });

    const entries = CODEX_ENTRIES.filter((e) => e.chapter === chapter);
    const current = entries[index];
    if (current) {
      const unlocked = session.state.codexUnlocked.includes(current.id);
      box.add(
        addPixelText(
          scene,
          44,
          72,
          `${index + 1}/${entries.length} - ${unlocked ? current.title : 'UNDISCOVERED ENTRY'}`,
          { variant: unlocked ? 'gold' : 'muted', maxWidthPx: 392 },
        ),
      );
      box.add(
        addPixelText(
          scene,
          44,
          94,
          unlocked
            ? current.body
            : 'Explore this chapter, gather materials, or complete restoration tasks to unlock this Codex entry.',
          {
            variant: 'light',
            maxWidthPx: 384,
            lineSpacing: 3,
          },
        ),
      );
      if (unlocked) {
        box.add(
          addPixelText(scene, 44, 180, `Source: ${current.sourceTitle}\n${current.sourceUrl}`, {
            variant: 'blue',
            maxWidthPx: 384,
            lineSpacing: 2,
          }),
        );
      }
    }

    createPixelButton(
      scene,
      box,
      88,
      232,
      72,
      16,
      'PREV',
      () => {
        index = (index - 1 + entries.length) % entries.length;
        render();
      },
      entries.length <= 1,
    );
    createPixelButton(
      scene,
      box,
      168,
      232,
      72,
      16,
      'NEXT',
      () => {
        index = (index + 1) % entries.length;
        render();
      },
      entries.length <= 1,
    );
    createPixelButton(scene, box, 376, 232, 100, 17, 'CLOSE', closePanel);
  };

  render();
  return container;
}

export function showJournalPanel(
  scene: Phaser.Scene,
  session: GameSession,
  onClose: () => void,
): Phaser.GameObjects.Container {
  const container = scene.add.container(0, 0).setDepth(130).setScrollFactor(0);
  let selectedIdx = 0;
  let previewObj: Phaser.GameObjects.Image | Phaser.GameObjects.BitmapText | null = null;
  let status = 'Press K during gameplay to capture a clean photo (max 20).';

  const closePanel = (): void => {
    container.destroy(true);
    onClose();
  };

  const render = (): void => {
    container.removeAll(true);
    previewObj = null;
    const photos = session.state.journalPhotos;
    const suggestions = findBeforeAfterSuggestions(session.state);
    const box = createPanelShell(
      scene,
      30,
      16,
      420,
      238,
      `FIELD JOURNAL (${photos.length}/20)`,
      suggestions.length > 0 ? `Before/After available for ${suggestions[0].zoneId}!` : status,
      0.35,
      closePanel,
    );
    container.add(box);

    if (photos.length === 0) {
      box.add(
        addPixelText(
          scene,
          240,
          128,
          'No photos yet.\nPress K in any area to capture a snapshot.',
          {
            variant: 'muted',
            originX: 0.5,
            originY: 0.5,
            align: 'center',
            lineSpacing: 4,
          },
        ),
      );
    } else {
      selectedIdx = Math.max(0, Math.min(photos.length - 1, selectedIdx));
      const photo = photos[selectedIdx];
      box.add(
        addPixelText(
          scene,
          52,
          62,
          `Photo ${selectedIdx + 1}/${photos.length} - ${photo.caption}`,
          {
            variant: 'gold',
          },
        ),
      );
      box.add(
        addPixelText(
          scene,
          52,
          76,
          `Meter at capture: ${photo.meterAtCapture} (${getMeterCategoryLabel(photo.meterAtCapture)})`,
          { variant: 'light' },
        ),
      );

      const frame = scene.add.graphics();
      frame.fillStyle(0x161920);
      frame.fillRect(120, 92, 240, 96);
      frame.lineStyle(1, 0x8a693b);
      frame.strokeRect(120, 92, 240, 96);
      box.add(frame);

      previewObj = addPixelText(scene, 240, 140, 'Loading image...', {
        variant: 'muted',
        originX: 0.5,
        originY: 0.5,
      });
      box.add(previewObj);

      void loadPhotoBlob(photo.id).then((blob) => {
        if (!box.scene || !previewObj) return;
        if (!blob) {
          if (previewObj instanceof Phaser.GameObjects.BitmapText) {
            previewObj.setText('Snapshot image missing\n(Metadata preserved safely)');
          }
          return;
        }
        const url = URL.createObjectURL(blob);
        const img = new Image();
        img.onload = () => {
          const texKey = `journal.preview.${photo.id}`;
          if (scene.textures.exists(texKey)) scene.textures.remove(texKey);
          scene.textures.addImage(texKey, img);
          if (box.scene) {
            previewObj?.destroy();
            const imageGo = scene.add.image(240, 140, texKey).setDisplaySize(236, 92);
            box.add(imageGo);
            previewObj = imageGo;
          }
          URL.revokeObjectURL(url);
        };
        img.src = url;
      });

      createPixelButton(scene, box, 82, 214, 58, 16, 'PREV', () => {
        selectedIdx = (selectedIdx - 1 + photos.length) % photos.length;
        render();
      });
      createPixelButton(scene, box, 146, 214, 58, 16, 'NEXT', () => {
        selectedIdx = (selectedIdx + 1) % photos.length;
        render();
      });
      createPixelButton(scene, box, 228, 214, 88, 16, 'EXPORT PNG', () => {
        void loadPhotoBlob(photo.id).then((blob) => {
          if (!blob) {
            status = 'Blob unavailable for export.';
            render();
            return;
          }
          triggerPngDownload(blob, `ecosaga-${photo.zoneId}-${selectedIdx + 1}.png`);
          if (box.scene) {
            status = 'Exported PNG!';
            render();
          }
        });
      });
      createPixelButton(scene, box, 314, 214, 68, 16, 'DELETE', () => {
        session.removePhoto(photo.id);
        void deletePhotoBlob(photo.id);
        render();
      });
    }

    createPixelButton(scene, box, 396, 236, 84, 17, 'CLOSE', closePanel);
  };

  render();
  return container;
}

export function showTradePanel(
  scene: Phaser.Scene,
  session: GameSession,
  onChanged: () => void,
  onClose: () => void,
): Phaser.GameObjects.Container {
  const container = scene.add.container(0, 0).setDepth(130).setScrollFactor(0);
  let status = "Fenn's Stall - visible fixed swaps";

  const closePanel = (): void => {
    container.destroy(true);
    onClose();
  };

  const render = (): void => {
    container.removeAll(true);
    const box = createPanelShell(scene, 36, 20, 408, 230, "FENN'S STALL", status, 0.35, closePanel);
    container.add(box);
    const offers = getVisibleTrades(session.state).slice(0, 5);

    offers.forEach((offer, idx) => {
      const ry = 70 + idx * 28;
      const owned = countItem(session.state, offer.giveItemId);
      const can = owned >= offer.giveQty;
      box.add(
        addPixelText(scene, 54, ry - 4, `${offer.label} (Have ${owned})`, {
          variant: can ? 'light' : 'muted',
          maxWidthPx: 262,
        }),
      );
      createPixelButton(
        scene,
        box,
        372,
        ry,
        82,
        17,
        can ? 'TRADE' : `NEED ${offer.giveQty - owned}`,
        () => {
          const res = session.trade(offer.id);
          if (res.ok) {
            AudioService.playSfx('trade');
            status = `Traded: ${offer.label}`;
            onChanged();
          } else {
            AudioService.playSfx('fail');
            status = `Trade failed: ${res.reason}`;
          }
          render();
        },
        !can,
      );
    });

    createPixelButton(scene, box, 240, 224, 102, 17, 'CLOSE', closePanel);
  };

  render();
  return container;
}

export function showUpgradePanel(
  scene: Phaser.Scene,
  session: GameSession,
  onChanged: () => void,
  onClose: () => void,
): Phaser.GameObjects.Container {
  const container = scene.add.container(0, 0).setDepth(130).setScrollFactor(0);
  let status = "Brann's Forge - upgrade tools for faster gathering";

  const closePanel = (): void => {
    container.destroy(true);
    onClose();
  };

  const render = (): void => {
    container.removeAll(true);
    const box = createPanelShell(
      scene,
      36,
      26,
      408,
      218,
      "BRANN'S ANVIL",
      status,
      0.35,
      closePanel,
    );
    container.add(box);

    (['axe', 'pickaxe'] as const).forEach((tool, idx) => {
      const next = getNextToolUpgrade(session.state, tool);
      const ry = 82 + idx * 58;
      box.add(
        addPixelText(
          scene,
          56,
          ry - 10,
          `${tool.toUpperCase()} - Tier ${session.state.toolTiers[tool]}`,
          {
            variant: 'gold',
          },
        ),
      );
      if (!next) {
        box.add(addPixelText(scene, 56, ry + 5, 'Maximum tier forged!', { variant: 'green' }));
      } else {
        const costStr = next.costs
          .map(
            (c) =>
              `${ITEMS[c.itemId]?.name ?? c.itemId} ${countItem(session.state, c.itemId)}/${c.qty}`,
          )
          .join(', ');
        box.add(
          addPixelText(scene, 56, ry + 4, `Next: ${next.name}\nCost: ${costStr}`, {
            variant: 'light',
            maxWidthPx: 255,
            lineSpacing: 2,
          }),
        );
        createPixelButton(scene, box, 372, ry + 6, 82, 18, 'UPGRADE', () => {
          const res = session.upgradeTool(tool);
          if (res.ok) {
            AudioService.playSfx('craft');
            status = `Forged ${next.name}!`;
            onChanged();
          } else {
            AudioService.playSfx('fail');
            status = `Cannot upgrade: ${res.reason}`;
          }
          render();
        });
      }
    });

    createPixelButton(scene, box, 240, 218, 102, 17, 'CLOSE', closePanel);
  };

  render();
  return container;
}

export function showAirStationPanel(
  scene: Phaser.Scene,
  session: GameSession,
  onClose: () => void,
): Phaser.GameObjects.Container {
  const closePanel = (): void => {
    box.destroy(true);
    onClose();
  };
  const box = createPanelShell(
    scene,
    38,
    24,
    404,
    222,
    'AIR & RESTORATION STATION',
    STRINGS_EN.stationMeterNote,
    0.35,
    closePanel,
  );
  const chapters: Array<{ id: ChapterId; label: string }> = [
    { id: 'chapter-1', label: 'Ch.1 Air & Energy' },
    { id: 'chapter-2', label: 'Ch.2 Forest' },
    { id: 'chapter-3', label: 'Ch.3 Waste & River' },
    { id: 'chapter-4', label: 'Ch.4 Shore & Reef' },
  ];

  chapters.forEach((ch, idx) => {
    const val = session.state.meters[ch.id];
    const ry = 78 + idx * 28;
    box.add(
      addPixelText(scene, 58, ry - 4, `${ch.label}: ${val}/100 (${getMeterCategoryLabel(val)})`, {
        variant: 'light',
      }),
    );
    const g = scene.add.graphics();
    g.fillStyle(0x2f343d);
    g.fillRect(298, ry - 2, 114, 8);
    g.fillStyle(val <= 25 ? 0x62b56e : val <= 55 ? 0xd2a454 : 0xc46050);
    g.fillRect(298, ry - 2, Math.round((114 * (100 - val)) / 100), 8);
    box.add(g);
  });

  box.add(
    addPixelText(
      scene,
      240,
      194,
      '0 = Cleaner   100 = More polluted. Game index only; not real AQI.',
      { variant: 'muted', originX: 0.5, originY: 0.5, maxWidthPx: 368, align: 'center' },
    ),
  );

  createPixelButton(scene, box, 240, 222, 102, 17, 'CLOSE', closePanel);
  return box;
}

export function showGreenhousePanel(
  scene: Phaser.Scene,
  session: GameSession,
  onChanged: () => void,
  onClose: () => void,
): Phaser.GameObjects.Container {
  const container = scene.add.container(0, 0).setDepth(130).setScrollFactor(0);
  let status = 'Match Mangrove (Coastal), Teak (Upland), Bamboo (Riverbank).';

  const closePanel = (): void => {
    container.destroy(true);
    onClose();
  };

  const render = (): void => {
    container.removeAll(true);
    const box = createPanelShell(
      scene,
      28,
      18,
      424,
      234,
      'GREENHOUSE & SEED BANK',
      status,
      0.35,
      closePanel,
    );
    container.add(box);

    session.state.greenhouseBeds.forEach((bed, idx) => {
      const ry = 72 + idx * 48;
      const pct = bed.speciesId
        ? Math.min(100, Math.round((bed.progressMs / bed.targetMs) * 100))
        : 0;
      box.add(
        addPixelText(
          scene,
          48,
          ry - 8,
          `${bed.habitat.toUpperCase()} BED - ${bed.speciesId ? `${bed.speciesId.toUpperCase()} (${bed.completed ? 'READY' : `${pct}%`})` : 'EMPTY'}`,
          { variant: bed.completed ? 'green' : 'gold' },
        ),
      );
      TREE_SPECIES.forEach((sp, sIdx) => {
        createPixelButton(
          scene,
          box,
          106 + sIdx * 100,
          ry + 13,
          90,
          16,
          sp.name.split(' ')[1] ?? sp.name,
          () => {
            const res = session.startGreenhouse(bed.bedId, sp.id);
            AudioService.playSfx(res.suited ? 'success' : 'ui');
            status = res.suited
              ? `${sp.name} matches ${bed.habitat} soil! Fast growth started.`
              : `${sp.name} planted in ${bed.habitat} (slower mismatch growth).`;
            onChanged();
            render();
          },
        );
      });
    });

    createPixelButton(scene, box, 240, 228, 102, 17, 'CLOSE', closePanel);
  };

  render();
  return container;
}
