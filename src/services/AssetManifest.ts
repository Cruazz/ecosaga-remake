import Phaser from 'phaser';
import type { GameplayResidentId } from '../content/types';

export const ASSET_MANIFEST = {
  player: ['player.cruaz.0', 'player.cruaz.1'],
  residents: [
    'npc.willa',
    'npc.fenn',
    'npc.pip',
    'npc.brann',
    'npc.cairn',
    'npc.cole',
    'npc.rowan',
    'npc.quinn',
  ],
  portraits: [
    'portrait.willa',
    'portrait.fenn',
    'portrait.pip',
    'portrait.brann',
    'portrait.cairn',
    'portrait.cole',
    'portrait.rowan',
    'portrait.quinn',
  ],
} as const;

interface SpriteSpec {
  coat: number;
  shade: number;
  hair: number;
  skin: number;
  pants: number;
  prop?: 'glasses' | 'hat' | 'goggles' | 'apron' | 'helmet' | 'cap' | 'hood' | 'satchel';
}

const NPC_SPECS: Record<GameplayResidentId, SpriteSpec> = {
  willa: {
    coat: 0x62778f,
    shade: 0x43546b,
    hair: 0xc9c6bf,
    skin: 0xd9ad84,
    pants: 0x453b3a,
    prop: 'glasses',
  },
  fenn: {
    coat: 0x7e5237,
    shade: 0x563829,
    hair: 0x4b352a,
    skin: 0xd7aa81,
    pants: 0x473831,
    prop: 'hat',
  },
  pip: {
    coat: 0x4a7b8c,
    shade: 0x315463,
    hair: 0x69422c,
    skin: 0xe0b58d,
    pants: 0x3b444f,
    prop: 'goggles',
  },
  brann: {
    coat: 0x8f4c3b,
    shade: 0x613227,
    hair: 0x3d2f2b,
    skin: 0xd2a178,
    pants: 0x342f31,
    prop: 'apron',
  },
  cairn: {
    coat: 0x8f7749,
    shade: 0x5f4e2f,
    hair: 0x706965,
    skin: 0xd6a67e,
    pants: 0x423a35,
    prop: 'helmet',
  },
  cole: {
    coat: 0x546478,
    shade: 0x384354,
    hair: 0x352c2d,
    skin: 0xdcb18b,
    pants: 0x333742,
    prop: 'cap',
  },
  rowan: {
    coat: 0x3f754a,
    shade: 0x2b5234,
    hair: 0x5d402f,
    skin: 0xd8a982,
    pants: 0x47392e,
    prop: 'hood',
  },
  quinn: {
    coat: 0x6e5f96,
    shade: 0x4c406e,
    hair: 0x2c2838,
    skin: 0xe1b792,
    pants: 0x393447,
    prop: 'satchel',
  },
};

/**
 * Generates compact 24x32 pixel-art textures for CruaZ and every resident
 * (32 native pixels tall, aligned with feet at y=32 on the 480x270 canvas).
 */
export function registerPlaceholderTextures(scene: Phaser.Scene): void {
  if (!scene.textures.exists('player.cruaz.0')) {
    buildCruazFrame(scene, 'player.cruaz.0', false);
    buildCruazFrame(scene, 'player.cruaz.1', true);
  }

  for (const id of Object.keys(NPC_SPECS) as GameplayResidentId[]) {
    const spriteKey = `npc.${id}`;
    if (!scene.textures.exists(spriteKey)) {
      buildResidentSprite(scene, spriteKey, NPC_SPECS[id]);
    }
    const portraitKey = `portrait.${id}`;
    if (!scene.textures.exists(portraitKey)) {
      buildPortrait(scene, portraitKey, NPC_SPECS[id]);
    }
  }

  buildItemTextures(scene);
  buildWildlifeTextures(scene);
}

function buildCruazFrame(scene: Phaser.Scene, key: string, stepFrame: boolean): void {
  const g = scene.add.graphics();
  // Feet shadow (24x32 canvas, feet at y=31)
  g.fillStyle(0x162b22, 0.35);
  g.fillRect(6, 30, 12, 2);

  // Legs & boots (y=23..30)
  g.fillStyle(0x3a322d);
  if (stepFrame) {
    g.fillRect(7, 23, 3, 6);
    g.fillRect(14, 23, 3, 7);
    g.fillStyle(0x1e2228);
    g.fillRect(6, 28, 4, 3);
    g.fillRect(14, 29, 5, 2);
  } else {
    g.fillRect(8, 23, 3, 7);
    g.fillRect(13, 23, 3, 7);
    g.fillStyle(0x1e2228);
    g.fillRect(7, 29, 4, 2);
    g.fillRect(13, 29, 4, 2);
  }

  // Green & orange jacket torso (y=14..23)
  g.fillStyle(0x3d6e47);
  g.fillRect(7, 14, 10, 9);
  g.fillStyle(0x2b5035);
  g.fillRect(7, 21, 10, 2);
  g.fillStyle(0xd98042); // Orange front panel
  g.fillRect(8, 15, 4, 6);
  g.fillStyle(0xf0aa5d);
  g.fillRect(9, 16, 2, 4);
  // Arms
  g.fillStyle(0x4f7f58);
  g.fillRect(5, 15, 2, 6);
  g.fillRect(17, 15, 2, 6);
  g.fillStyle(0xd9aa81);
  g.fillRect(5, 20, 2, 2);
  g.fillRect(17, 20, 2, 2);

  // Iconic red scarf (neck wrap + trailing tail to left)
  g.fillStyle(0xc6323e);
  g.fillRect(7, 12, 10, 3);
  g.fillRect(3, 13, 5, 2);
  g.fillStyle(0xe85850);
  g.fillRect(8, 12, 7, 1);
  g.fillRect(2, 14, 3, 2);

  // Compact head & hair (y=2..12)
  g.fillStyle(0xdcb086);
  g.fillRect(8, 5, 8, 7);
  g.fillStyle(0x52362a); // Brown hair
  g.fillRect(7, 2, 10, 4);
  g.fillRect(6, 4, 2, 4);
  g.fillRect(16, 4, 1, 3);
  // Eyes
  g.fillStyle(0x1f222b);
  g.fillRect(10, 7, 1, 2);
  g.fillRect(14, 7, 1, 2);

  g.generateTexture(key, 24, 32);
  g.destroy();
}

function buildResidentSprite(scene: Phaser.Scene, key: string, spec: SpriteSpec): void {
  const g = scene.add.graphics();
  g.fillStyle(0x162b22, 0.35);
  g.fillRect(6, 30, 12, 2);

  // Legs
  g.fillStyle(spec.pants);
  g.fillRect(8, 23, 3, 7);
  g.fillRect(13, 23, 3, 7);
  g.fillStyle(0x252124);
  g.fillRect(7, 29, 4, 2);
  g.fillRect(13, 29, 4, 2);

  // Coat / tunic
  g.fillStyle(spec.coat);
  g.fillRect(7, 13, 10, 10);
  g.fillStyle(spec.shade);
  g.fillRect(7, 20, 10, 3);
  g.fillRect(5, 14, 2, 6);
  g.fillRect(17, 14, 2, 6);

  // Prop details on torso
  if (spec.prop === 'apron') {
    g.fillStyle(0xc8a97b);
    g.fillRect(8, 15, 8, 8);
  } else if (spec.prop === 'satchel') {
    g.fillStyle(0xd9c27e);
    g.lineStyle(1, 0xd9c27e);
    g.lineBetween(7, 14, 16, 21);
  }

  // Head
  g.fillStyle(spec.skin);
  g.fillRect(8, 5, 8, 8);
  g.fillStyle(spec.hair);
  g.fillRect(7, 2, 10, 4);
  g.fillRect(7, 5, 1, 3);
  g.fillRect(16, 5, 1, 3);

  // Eyes
  g.fillStyle(0x202229);
  g.fillRect(9, 8, 1, 2);
  g.fillRect(14, 8, 1, 2);

  // Headgear / distinguishing silhouettes
  if (spec.prop === 'glasses') {
    g.fillStyle(0xebe2c9);
    g.fillRect(8, 7, 3, 2);
    g.fillRect(13, 7, 3, 2);
    g.fillRect(11, 8, 2, 1);
  } else if (spec.prop === 'hat') {
    g.fillStyle(0x5a3e2b);
    g.fillRect(5, 4, 14, 2);
    g.fillRect(8, 1, 8, 3);
    g.fillStyle(0xd9b56a);
    g.fillRect(8, 3, 8, 1);
  } else if (spec.prop === 'goggles') {
    g.fillStyle(0x7ac8dc);
    g.fillRect(8, 4, 3, 2);
    g.fillRect(13, 4, 3, 2);
  } else if (spec.prop === 'helmet') {
    g.fillStyle(0xc99c4a);
    g.fillRect(7, 1, 10, 4);
    g.fillStyle(0xfff0a8);
    g.fillRect(11, 2, 2, 2);
  } else if (spec.prop === 'cap') {
    g.fillStyle(0x3a4659);
    g.fillRect(7, 2, 11, 3);
  } else if (spec.prop === 'hood') {
    g.fillStyle(0x33633d);
    g.fillRect(6, 1, 12, 4);
    g.fillRect(6, 4, 2, 7);
    g.fillRect(16, 4, 2, 7);
  }

  g.generateTexture(key, 24, 32);
  g.destroy();
}

function buildPortrait(scene: Phaser.Scene, key: string, spec: SpriteSpec): void {
  const g = scene.add.graphics();
  g.fillStyle(0x2e313a);
  g.fillRect(0, 0, 48, 56);
  g.fillStyle(spec.shade);
  for (let i = 0; i < 6; i++) {
    g.fillRect(3 + i * 7, 3 + (i % 2) * 5, 4, 8);
  }
  g.fillStyle(spec.coat);
  g.fillRect(8, 36, 32, 20);
  g.fillStyle(spec.skin);
  g.fillRect(15, 14, 18, 22);
  g.fillStyle(spec.hair);
  g.fillRect(13, 8, 22, 9);
  g.fillRect(13, 14, 3, 10);
  g.fillRect(32, 14, 3, 10);
  g.fillStyle(0x22232b);
  g.fillRect(19, 23, 2, 2);
  g.fillRect(27, 23, 2, 2);
  g.fillStyle(0x8e5648);
  g.fillRect(21, 30, 6, 2);

  if (spec.prop === 'glasses') {
    g.lineStyle(1, 0xe8e0c8);
    g.strokeRect(17, 21, 6, 5);
    g.strokeRect(25, 21, 6, 5);
    g.lineBetween(23, 23, 25, 23);
  } else if (spec.prop === 'hat') {
    g.fillStyle(0x5c3e2b);
    g.fillRect(8, 10, 32, 4);
    g.fillRect(14, 3, 20, 7);
  } else if (spec.prop === 'goggles') {
    g.fillStyle(0x6ec3d8);
    g.fillRect(16, 11, 6, 4);
    g.fillRect(26, 11, 6, 4);
  } else if (spec.prop === 'helmet') {
    g.fillStyle(0xc99c4a);
    g.fillRect(12, 5, 24, 9);
    g.fillStyle(0xfff2ad);
    g.fillRect(21, 7, 6, 4);
  }

  g.generateTexture(key, 48, 56);
  g.destroy();
}

function buildItemTextures(scene: Phaser.Scene): void {
  const icons: Array<{ key: string; draw: (g: Phaser.GameObjects.Graphics) => void }> = [
    {
      key: 'item.axe',
      draw: (g) => {
        g.fillStyle(0x7c573a);
        g.fillRect(7, 2, 2, 12);
        g.fillStyle(0xb5bec4);
        g.fillRect(3, 2, 6, 4);
      },
    },
    {
      key: 'item.pickaxe',
      draw: (g) => {
        g.fillStyle(0x7c573a);
        g.fillRect(7, 3, 2, 11);
        g.fillStyle(0x98a2ab);
        g.fillRect(2, 2, 12, 3);
      },
    },
    {
      key: 'item.wood',
      draw: (g) => {
        g.fillStyle(0x774e34);
        g.fillRect(2, 5, 12, 6);
        g.fillStyle(0xd9b879);
        g.fillRect(5, 6, 5, 3);
      },
    },
    {
      key: 'item.stone',
      draw: (g) => {
        g.fillStyle(0x717678);
        g.fillRect(3, 5, 10, 7);
        g.fillStyle(0xa7aca6);
        g.fillRect(5, 4, 6, 4);
      },
    },
    {
      key: 'item.sapling',
      draw: (g) => {
        g.fillStyle(0x6c4c34);
        g.fillRect(7, 8, 2, 6);
        g.fillStyle(0x5fa14d);
        g.fillRect(4, 3, 8, 6);
      },
    },
    {
      key: 'item.copper_ore',
      draw: (g) => {
        g.fillStyle(0x635b57);
        g.fillRect(3, 5, 10, 7);
        g.fillStyle(0xd47d45);
        g.fillRect(5, 6, 3, 3);
        g.fillRect(9, 8, 3, 2);
      },
    },
    {
      key: 'item.coal',
      draw: (g) => {
        g.fillStyle(0x282b33);
        g.fillRect(3, 4, 10, 8);
        g.fillStyle(0x4b5161);
        g.fillRect(5, 5, 4, 3);
      },
    },
    {
      key: 'item.quartz',
      draw: (g) => {
        g.fillStyle(0xc9e4f5);
        g.fillRect(5, 2, 6, 11);
        g.fillStyle(0xf2fbff);
        g.fillRect(7, 3, 2, 8);
      },
    },
    {
      key: 'item.copper_ingot',
      draw: (g) => {
        g.fillStyle(0xc86e3b);
        g.fillRect(2, 5, 12, 6);
        g.fillStyle(0xeba167);
        g.fillRect(4, 6, 8, 2);
      },
    },
    {
      key: 'item.silicon',
      draw: (g) => {
        g.fillStyle(0x496d8c);
        g.fillRect(3, 3, 10, 10);
        g.fillStyle(0x95cbe3);
        g.fillRect(5, 5, 6, 6);
      },
    },
    {
      key: 'item.solar_panel',
      draw: (g) => {
        g.fillStyle(0x2d4e78);
        g.fillRect(2, 3, 12, 9);
        g.lineStyle(1, 0x9ad0e6);
        g.strokeRect(2, 3, 12, 9);
        g.lineBetween(8, 3, 8, 12);
      },
    },
    {
      key: 'item.battery',
      draw: (g) => {
        g.fillStyle(0x4e7b59);
        g.fillRect(4, 3, 8, 11);
        g.fillStyle(0xe5c15d);
        g.fillRect(6, 1, 4, 2);
        g.fillRect(6, 6, 4, 4);
      },
    },
    {
      key: 'item.mixed_waste',
      draw: (g) => {
        g.fillStyle(0x6e655a);
        g.fillRect(3, 5, 10, 8);
        g.fillStyle(0x998e77);
        g.fillRect(5, 3, 5, 4);
      },
    },
    {
      key: 'item.plastic_waste',
      draw: (g) => {
        g.fillStyle(0x6db3cf);
        g.fillRect(5, 4, 6, 9);
        g.fillStyle(0xd9f2fa);
        g.fillRect(6, 2, 4, 2);
      },
    },
    {
      key: 'item.recycled_plastic',
      draw: (g) => {
        g.fillStyle(0x4f9c7e);
        g.fillRect(3, 4, 10, 8);
        g.fillStyle(0xa7e0be);
        g.fillRect(5, 6, 6, 4);
      },
    },
    {
      key: 'item.dive_gear',
      draw: (g) => {
        g.fillStyle(0x316c91);
        g.fillRect(3, 4, 10, 8);
        g.fillStyle(0x9be2f5);
        g.fillRect(4, 5, 8, 4);
      },
    },
    {
      key: 'item.coral_kit',
      draw: (g) => {
        g.fillStyle(0xd6747e);
        g.fillRect(4, 5, 2, 7);
        g.fillRect(10, 4, 2, 8);
        g.fillStyle(0x9a8c76);
        g.fillRect(2, 11, 12, 3);
      },
    },
  ];

  for (const icon of icons) {
    if (scene.textures.exists(icon.key)) continue;
    const g = scene.add.graphics();
    icon.draw(g);
    g.generateTexture(icon.key, 16, 16);
    g.destroy();
  }
}

function buildWildlifeTextures(scene: Phaser.Scene): void {
  if (!scene.textures.exists('wildlife.fox')) {
    const g = scene.add.graphics();
    g.fillStyle(0xd16a38);
    g.fillRect(4, 8, 12, 7);
    g.fillRect(14, 5, 6, 6);
    g.fillStyle(0xf3e4c9);
    g.fillRect(1, 9, 4, 3);
    g.fillStyle(0x282321);
    g.fillRect(18, 6, 1, 1);
    g.fillRect(6, 15, 2, 3);
    g.fillRect(12, 15, 2, 3);
    g.generateTexture('wildlife.fox', 22, 18);
    g.destroy();
  }
  if (!scene.textures.exists('wildlife.owl')) {
    const g = scene.add.graphics();
    g.fillStyle(0xc5b190);
    g.fillRect(6, 3, 10, 12);
    g.fillStyle(0x7c634b);
    g.fillRect(5, 6, 2, 7);
    g.fillRect(15, 6, 2, 7);
    g.fillStyle(0x222026);
    g.fillRect(8, 6, 2, 2);
    g.fillRect(12, 6, 2, 2);
    g.generateTexture('wildlife.owl', 22, 18);
    g.destroy();
  }
  if (!scene.textures.exists('wildlife.deer')) {
    const g = scene.add.graphics();
    g.fillStyle(0xa6774d);
    g.fillRect(4, 7, 13, 7);
    g.fillRect(14, 2, 5, 7);
    g.fillStyle(0xf0dfc2);
    g.fillRect(7, 9, 2, 2);
    g.fillRect(11, 8, 2, 2);
    g.fillStyle(0x523929);
    g.fillRect(5, 14, 2, 4);
    g.fillRect(14, 14, 2, 4);
    g.generateTexture('wildlife.deer', 22, 18);
    g.destroy();
  }
}
