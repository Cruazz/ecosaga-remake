import type { UpgradeDef } from './types';

export const TOOL_UPGRADES: UpgradeDef[] = [
  {
    id: 'axe_tier_1',
    tool: 'axe',
    tier: 1,
    name: 'Stone-Edged Axe',
    hitsReduction: 0,
    costs: [
      { itemId: 'wood', qty: 3 },
      { itemId: 'stone', qty: 2 },
    ],
    description: 'Reliable starter axe. Standard chopping speed.',
  },
  {
    id: 'axe_tier_2',
    tool: 'axe',
    tier: 2,
    name: 'Copper-Bound Axe',
    hitsReduction: 1,
    costs: [
      { itemId: 'copper_ingot', qty: 3 },
      { itemId: 'wood', qty: 4 },
    ],
    requiresChapter: 'chapter-1',
    description: 'Cuts mature timber in 1 fewer swing.',
  },
  {
    id: 'axe_tier_3',
    tool: 'axe',
    tier: 3,
    name: 'Clean-Alloy Axe',
    hitsReduction: 2,
    costs: [
      { itemId: 'copper_ingot', qty: 4 },
      { itemId: 'recycled_plastic', qty: 3 },
    ],
    requiresChapter: 'chapter-3',
    description: 'Lightweight ergonomic handle; fells trees swiftly.',
  },
  {
    id: 'pickaxe_tier_1',
    tool: 'pickaxe',
    tier: 1,
    name: 'Stone-Point Pick',
    hitsReduction: 0,
    costs: [
      { itemId: 'wood', qty: 2 },
      { itemId: 'stone', qty: 3 },
    ],
    description: 'Basic quarry pickaxe for stone and coal.',
  },
  {
    id: 'pickaxe_tier_2',
    tool: 'pickaxe',
    tier: 2,
    name: 'Copper-Tempered Pick',
    hitsReduction: 1,
    costs: [
      { itemId: 'copper_ingot', qty: 3 },
      { itemId: 'stone', qty: 4 },
    ],
    requiresChapter: 'chapter-1',
    description: 'Breaks ore and crystal veins in 1 fewer strike.',
  },
  {
    id: 'pickaxe_tier_3',
    tool: 'pickaxe',
    tier: 3,
    name: 'Clean-Alloy Pick',
    hitsReduction: 2,
    costs: [
      { itemId: 'copper_ingot', qty: 4 },
      { itemId: 'silicon', qty: 2 },
    ],
    requiresChapter: 'chapter-2',
    description: 'Balanced high-durability pick for deep seams.',
  },
];
