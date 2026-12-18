import type { ResidentId } from './types';

export const INTRO_NARRATION: string[] = [
  'The valley has grown quiet beneath a sky dulled by smoke and drifting waste.',
  'Yet small, steady actions still change what happens next.',
  'Walk through the Village Plaza and speak with Willa to see where to begin.',
];

export const RESIDENT_GREETINGS: Record<ResidentId, string[]> = {
  narrator: INTRO_NARRATION,
  willa: [
    'Welcome back, CruaZ. Every lamp lit and sapling rooted leaves its mark on the plaza.',
    'Check your Quest Log with P or visit my Library whenever you want to read what we have uncovered.',
  ],
  fenn: [
    'Good timing! Fair swaps keep everyone moving without stripping one place bare.',
    'Every offer shows exact quantities before you agree.',
  ],
  pip: [
    'My workbench stays open whenever you need clean-tech gear or prototypes.',
    'If the Air Quality Station is humming, it tracks our local restoration index.',
  ],
  brann: [
    'Good steel and solid timber should outlast a single season.',
    'Bring copper or alloys to the anvil when you want fewer swings per harvest.',
  ],
  cairn: [
    'Mind the quarry dust. Steady heat in the furnace saves fuel and yields cleaner metal.',
    'If you learn the Ember Hand rhythm, even quartz yields pure silicon.',
  ],
  cole: [
    'The mine feels calmer when the lanterns stay bright.',
    'Sweep the shadow pockets cleanly and the air down here clears right up.',
  ],
  rowan: [
    'Never take a mature tree without leaving a sapling behind.',
    'Trees keep growing while you explore elsewhere—no need to stand around watching.',
  ],
  quinn: [
    'Quartz grows slowly in the dark, yet it turns daylight straight into clean power.',
    'Align the mirrors carefully and the prism lights right up.',
  ],
};

export const QUEST_DIALOGUE: Record<
  string,
  { offer: string[]; reminder: string[]; complete?: string[] }
> = {
  q0_light_in_haze: {
    offer: [
      'I am glad you made it here, CruaZ. This plaza used to echo with workshops and birdsong.',
      'Let us start with simple materials close at hand: 8 Timber Wood from the forest west, and 4 Stone from the quarry east.',
    ],
    reminder: ['Head west to Whispering Forest for wood and east to Gray Quarry for stone.'],
  },
  q1_1_place_to_begin: {
    offer: [
      'Gather 8 Wood and 4 Stone, then bring word back to me.',
      'Pip left sturdy tool recipes on the workbench for when you are ready.',
    ],
    reminder: ['You still need 8 Timber Wood and 4 Quarry Stone before returning to Willa.'],
    complete: [
      'Well done. You have enough to get our workshops moving again.',
      'Visit Fenn at the eastern stall for a fair swap, then head into Gray Quarry to meet Cairn.',
    ],
  },
  q1_2_fair_exchange: {
    offer: [
      'A fair swap keeps supplies balanced. Trade 5 Wood for 2 Stone whenever you are ready.',
    ],
    reminder: ['Open my stall counter and complete one visible trade.'],
  },
  q1_3_caves_warning: {
    offer: [
      'Copper ore waits deeper in the quarry, though thick smog pockets drift from the vent.',
      'Read the warning ring and deflect the smog burst—keep steady timing, not force.',
    ],
    reminder: ['Gather 4 Copper Ore and clear Smog Wraith Parry near the quarry vent.'],
  },
  q1_4_lamp_below: {
    offer: [
      'Glad you came down. Dust and shadows keep dimming the mine lamps.',
      'Borrow my lantern, sweep those dark pockets clean, and take the coal seams you need.',
    ],
    reminder: ['Gather 4 Coal and clear all shadow pockets in Shadow Hunt.'],
  },
  q1_5_steady_flame: {
    offer: [
      'Now you have ore and coal. Let me show you the Ember Hand at the furnace.',
      'Hold steady inside the green band during Heat Control to get bonus ingots without wasting fuel.',
    ],
    reminder: ['Smelt 2 batches of Copper Ingots at Cairn’s Furnace.'],
  },
  q1_6_beam_through_stone: {
    offer: [
      'Daylight filters through a fissure above, if only our mirrors aimed true.',
      'Rotate the mirrors onto the crystal prism, then gather 4 Quartz Crystals for solar wafers.',
    ],
    reminder: ['Solve Light Mirror and gather 4 Quartz Crystals.'],
  },
  q1_7_light_worth_keeping: {
    offer: [
      'Quartz plus coal in Cairn’s furnace refines pure Silicon!',
      'Bring me Silicon and Copper Ingots to build our first Solar Panel and Storage Battery.',
    ],
    reminder: [
      'Refine Silicon at the furnace, then craft 1 Solar Panel and 1 Battery at my workbench.',
    ],
  },
  q1_8_village_lights_again: {
    offer: [
      'The Clean Energy Hub is open. Route the solar panels and battery cleanly to the homes.',
    ],
    reminder: ['Enter the Clean Energy Hub in the plaza and complete Wire the Village.'],
  },
  q2_1_quieter_canopy: {
    offer: [
      'Welcome to Whispering Forest. The wind sounds thin where old trees were cleared without replanting.',
      'Take these two saplings. Every tree felled gives a sapling—plant them on open plots so the canopy heals.',
    ],
    reminder: ['Speak with Rowan in the Whispering Forest.'],
  },
  q2_2_take_then_give_back: {
    offer: [
      'Plant 3 saplings on open plots. They mature in about 45 seconds while you explore elsewhere.',
    ],
    reminder: [
      'Select a sapling in your hotbar or stand near an open forest plot and press E to plant.',
    ],
  },
  q2_3_seeds_for_ground: {
    offer: [
      'Our Greenhouse holds Mangrove, Teak, and Bamboo. Match each species to its proper bed so it thrives.',
    ],
    reminder: ['Visit the Greenhouse & Seed Bank and start 2 suited species.'],
  },
  q2_4_rhythm_of_rain: {
    offer: [
      'Help settle and water the young grove with Planting Rhythm until forest pollution drops below 50.',
    ],
    reminder: ['Complete Planting Rhythm at the nursery plot and bring the forest meter below 50.'],
  },
  q2_5_forest_has_company: {
    offer: [
      'Once the forest meter drops below 40, the Wildlife Sanctuary west opens up.',
      'Step softly and press K to photograph two returning animals for your Journal.',
    ],
    reminder: [
      'Bring forest pollution below 40, enter the Sanctuary, and take 2 wildlife photos with K.',
    ],
  },
  q3_1_what_river_carried: {
    offer: [
      'The plaza is greener, yet Landfill Hills still leaks runoff toward the river.',
      'Gather 12 Mixed Waste so we can feed the Recycling Center sorting line.',
    ],
    reminder: ['Collect 12 Mixed Waste in Landfill Hills east of the plaza.'],
  },
  q3_2_sort_before_spreads: {
    offer: [
      'Mixed piles only become useful when sorted cleanly. Step up to the conveyor and run Sort It Out.',
    ],
    reminder: ['Complete Sort It Out inside the Recycling Center.'],
  },
  q3_3_second_use: {
    offer: [
      'Use recycled polymer to craft 3 useful items at the Recycler.',
      'Notice how recycling helps, even though plastics weaken each time they are remade.',
    ],
    reminder: ['Craft 3 items at the Recycler using recycled materials.'],
  },
  q3_4_clear_water_careful_steps: {
    offer: [
      'Order the treatment stages at the Water Purifier: screen, settle, sand, then carbon.',
      'Remember our Codex note—real drinking water treatment takes further testing and disinfection.',
    ],
    reminder: ['Complete Filter Chain at the River & Water Purifier.'],
  },
  q4_1_what_tide_left: {
    offer: [
      'The river runs clearer now, yet plastic still washes along the shore.',
      'Scoop floating plastics in Plastic Catch and leave the fish and turtles in peace.',
    ],
    reminder: ['Complete Plastic Catch at the Polluted Shore.'],
  },
  q4_2_below_surface: {
    offer: [
      'Craft Dive Gear at my workbench using recycled polymer and quartz, then swim into the Coral Nursery.',
    ],
    reminder: ['Craft Dive Gear at Pip’s Workbench and enter the Coral Nursery east of the shore.'],
  },
  q4_3_room_for_reef: {
    offer: ['Match each young coral colony to its depth and current in the Coral Nursery.'],
    reminder: ['Complete Coral Match at the Damaged Reef Shelf underwater.'],
  },
  q4_4_dawn_we_share: {
    offer: [
      'Return to the Village Plaza and activate the Harmony Beacon whenever you are ready.',
      'Even afterward, the world stays open if you want to restore every region further.',
    ],
    reminder: ['Interact with the Harmony Beacon in the east side of Village Plaza.'],
  },
};
