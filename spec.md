# EcoSaga: Dawn of Harmony — Specification (v1.0)

This document describes what the player can do and what the game must do in response. Technical implementation belongs in `plan.md`. The constitution governs this specification.

Tags: **[MUST]** ships in v1.0. **[STRETCH]** is considered only after all MUST features are complete and polished.

---

## 1. Game overview

- **Genre:** 2D side-scrolling pixel-art restoration adventure with crafting and minigames.
- **Platform:** Desktop web browser for v1.0. Touch controls are deferred.
- **Language:** English.
- **Length:** About 45–60 minutes across four chapters.
- **Tone:** Warm, hopeful, grounded, and occasionally playful. Educational content stays factual and avoids lectures.
- **Premise:** CruaZ arrives in a village and a world damaged by pollution. With help from its residents, CruaZ gathers materials, learns how local ecosystems work, and builds ways to restore each area. The village and its surroundings visibly change as restoration progresses.
- **Player goal:** Restore the four regions and decide how much work remains by the final chapter.

The remake keeps the recognizable side-scrolling pixel-art format, red-scarf protagonist, character portraits, dialogue boxes, and leaf-framed interface shown in the supplied screenshots. It improves consistency, readability, and feedback. Code-drawn placeholder art comes first; it must be deliberately designed and replaceable with final art without changing game logic.

## 2. Restoration loop [MUST]

1. Explore an area and talk to residents to learn what needs attention.
2. Gather materials, trade, and craft tools or restoration devices.
3. Complete a location activity where needed, then place or use the crafted item.
4. See the area respond through its art, sound, resident dialogue, and Pollution Meter.
5. Follow the next quest, return to the village, or explore optional requests.

Every chapter introduces a new environmental topic and at least one new way to act on it. No activity requires standing idle to wait for progress; timers advance while the player explores or completes other tasks.

## 3. Player and controls

### 3.1 Player character [MUST]

**CruaZ** is a fictional male protagonist identified by a red scarf and a green-orange jacket. CruaZ can move, talk, gather, craft, plant, take photos, and operate stations. There is no health bar, player death, or combat system.

### 3.2 Default controls [MUST]

| Action | Default |
|--------|---------|
| Move | A / D or Left / Right arrows |
| Interact, talk, advance dialogue | E |
| Gather or use primary action | J or left mouse button |
| Select hotbar slot | 1–0 |
| Inventory and crafting | Tab |
| Quest log | P |
| Codex | C |
| Pause, back, or close panel | Esc |
| Fullscreen | F |
| Journal / Photo mode | K |

All controls can be remapped. Interaction prompts appear when CruaZ is in range. A prompt and a menu action use the same interaction key where practical; there is no separate legacy Q action.

## 4. Player systems

### 4.1 Inventory and resources [MUST]

- Inventory has a 10-slot hotbar and 30-slot backpack. Item stacks cap at 99.
- Items show their quantities. A full inventory explains why a pickup failed.
- Tools and placeable items can be selected from the hotbar.
- The exact resource costs and tool hit counts are balance values to be tuned; they must not create a progress gate that cannot be recovered from.

| Resource | Main source | Use |
|----------|-------------|-----|
| Wood | Trees in the Whispering Forest | Tools, stations, and devices |
| Stone | Cave deposits | Basic tools and construction |
| Copper Ore | Copper deposits in Cairn's Cave | Smelt into Copper Ingots |
| Coal | Coal seams in the mine | Furnace fuel and recipes |
| Quartz | Crystal veins in the Quartz Cavern | Refine into Silicon |
| Plastic Waste | Landfill and shore | Sort at the Recycling Center |
| Recycled Plastic | Recycling Center | Recycled-material recipes |
| Sapling / seeds | Felled trees and Greenhouse | Replanting and local species |
| Copper Ingot | Furnace | Clean-tech components and upgrades |
| Silicon | Quartz and coal at the Furnace | Solar equipment |

### 4.2 Gathering and tools [MUST]

- Resource nodes take a small number of hits to harvest. Tool upgrades reduce hits.
- Each hit gets concise visual and audio feedback. Screen shake is subtle and can be disabled.
- Brann's anvil upgrades the axe and pickaxe through three tiers. Costs are visible before purchase.
- Resource gathering cannot permanently remove a required quest resource. Key resources can be replenished or recovered through a clear in-game route.

### 4.3 Crafting [MUST]

The recipe panel lists known recipes and shows which can be made from current inventory. A recipe is craftable only near its required station.

- **Pip's Workbench:** basic tools, devices, and general items.
- **Cairn's Furnace:** smelting and heat-based recipes.
- **Brann's Anvil:** tool upgrades.
- **Recycling Center:** sorting and recycled-material recipes.

Recipes unlock through quests, side quests, or found blueprints. Progression tiers are Wood → Stone → Copper → Clean Tech. Crafting is quick and gives a visible result.

### 4.4 Trading [MUST]

Fenn offers fixed, visible exchanges. Trade ratios expand as chapters progress. Trading gives players another way to balance supplies; it never becomes the only way to pass a required objective.

### 4.5 Furnace and Ember Hand [MUST]

After learning from Cairn, CruaZ can light a furnace with the Ember Hand. The furnace still consumes coal and needs ore or another recipe input.

**Heat Control** is its own minigame: hold the primary action to raise heat and release it to lower heat, keeping the indicator in a marked safe band. Good control can add up to 50% more output; poor control still yields the base output. The minigame never returns zero for a valid recipe.

### 4.6 Pollution Meter and restoration feedback [MUST]

- Each region has a Pollution Meter from 0 (cleaner) to 100 (more polluted). This is a fictional game-progress measure, not a real-world AQI reading.
- Restoration actions lower the meter. Leaving an area unattended may cause a small, tuned increase, but the meter cannot create a softlock or undo a completed chapter.
- Artwork, plants, sky or water clarity, ambient audio, and resident responses change at clear meter thresholds.
- Meter state is saved. The Air Quality Station presents the game's local restoration reading and explains what its scale means; it does not label that value as real-time AQI.
- The final ending uses the average of the four chapter meters when the Harmony Beacon is activated.

### 4.7 Minigame results [MUST]

- A loss removes 25% of the related resource, rounded to a whole item with a minimum loss of 1 when the player has at least 1. The amount never falls below zero.
- Retry becomes available after about 10 seconds.
- After 3 consecutive failures, the player can choose Easy mode or Skip with no additional penalty. Skip advances the required quest without awarding a win bonus.
- Minigames have a visible goal and a short hint. Optional replays give small, capped rewards.
- The mine's Wraiths represent pollution hazards. These encounters are timing or search puzzles, not fights: the player has no weapon, health, or enemy health bars.

## 5. Saving, Codex, and Journal

### 5.1 Save [MUST]

- The title menu offers **New Game**, **Continue** when a save exists, **Settings**, and **Credits**.
- Progress autosaves after quest objectives, region changes, and major unlocks. Pause includes **Save and Quit**.
- v1.0 has one local save slot. Save data is versioned and has a recovery path for invalid data; starting over requires a clear player choice.

### 5.2 Codex and Eco Facts [MUST]

- The Codex has at least 30 entries, grouped by chapter and unlocked through play.
- Each entry has a short title, 2–3 sourced sentences, and a fitting icon or illustration. Sources are visible in the entry.
- At least 20 short Eco Facts can appear after key first-time actions. They do not pause play and link to the matching Codex entry.
- The physical Library in Willa's Hall reflects Codex progress with shelves or books that fill as entries unlock.

### 5.3 Photo Mode and Journal [MUST]

- Press K to capture the current game view without interface overlays.
- The Journal keeps up to 20 in-game photos and can suggest before/after pairs when a region changes substantially.
- Players can export a selected image as a PNG. Photography is optional and never blocks a required quest.
- Returning wildlife can be photographed for Journal/Codex discoveries; no real people or likenesses are used.

## 6. World and chapters

The village is the hub. Residents, homes, vegetation, lights, and music change as chapters are restored. Each region has its own art and environmental feedback. The exact count of rooms is not a design target; all locations below are required.

### 6.1 Village and shared spaces [MUST]

- **Village Plaza:** Starts quiet and damaged. It changes after each chapter; plants, lights, water features, and residents return in stages.
- **Willa's Hall and Library:** Willa provides guidance; the Library is the physical home of the Codex.
- **Pip's Workshop, Fenn's Stall, and Brann's Forge:** Crafting, trading, and tool upgrades.
- **Clean Energy Hub:** Solar panels and batteries connect to village homes through the Wire the Village puzzle.
- **Air Quality Station:** Pip's display shows the game's restoration measure, not real-world AQI.

### 6.2 Chapter 1 — Clean Air and Energy [MUST]

- **Cairn's Cave / Gray Quarry:** Stone, copper, furnace, Cairn, and Smog Wraith Parry.
- **Coal Mine:** Coal, Cole, and Shadow Hunt.
- **Quartz Cavern:** Quartz, Quinn, and Light Mirror.
- **Clean Energy Hub and Air Quality Station:** Energy puzzle and visible progress feedback.

### 6.3 Chapter 2 — Forests and Reforestation [MUST]

- **Whispering Forest:** Trees, planting spots, Rowan, and Planting Rhythm.
- **Greenhouse and Seed Bank:** Store and grow local saplings. Mangrove, teak, and bamboo are examples; the final set and their suitable environments need owner review before implementation. A species suited to a location grows faster than a mismatch.
- **Wildlife Sanctuary:** Opens when the forest meter is below 40. Wildlife returns and can be photographed; rewards are optional cosmetics or Codex discoveries.
- **Tree cycle:** Felling removes a mature tree and yields a sapling. A tree does not regrow until its sapling is planted. A planted sapling progresses through sapling, young, and mature stages over about 45 seconds. Growth continues while the player does other activities. The player must have a recoverable way to replant; forgetting or losing one sapling must not block the chapter.

### 6.4 Chapter 3 — Waste and Recycling [MUST]

- **Landfill Hills:** Mixed waste to collect.
- **Recycling Center:** Sorting conveyor and Recycler station.
- **Water Purifier:** Filter Chain puzzle restores the river that feeds the ocean chapter. It is a simplified game model, not a claim that the depicted materials alone make real water safe to drink; the Codex explains that real water treatment and testing are more involved.

### 6.5 Chapter 4 — Clean Water and Oceans [MUST]

- **Polluted Shore:** Plastic to collect and Plastic Catch.
- **Coral Nursery and Dive Zone:** Underwater side-scrolling section and Coral Match.
- **Harmony Beacon:** The final objective is activated after the chapter's required restoration. The ending reflects the four-region average; free play remains available afterward.

## 7. Residents [MUST]

All residents are fictional. NPCs use original pixel-art designs and portraits, not photos or likenesses of real people.

| Character | Role | Direction |
|-----------|------|-----------|
| **Willa** | Tutorial, main quests, Library | Patient village elder |
| **Fenn** | Trader | Sociable, enjoys a fair bargain |
| **Pip** | Workbench, Air Quality Station | Inventor who thinks through prototypes |
| **Brann** | Anvil and tool upgrades | Quiet, practical blacksmith |
| **Cairn** | Cave, furnace, Ember Hand | Experienced miner with a dry wit |
| **Cole** | Coal mine | Uneasy in the dark, capable with support |
| **Rowan** | Forest, Greenhouse, replanting | Calm ranger who shares specific observations |
| **Quinn** | Quartz Cavern | Careful crystal collector |
| **The Narrator** | Intro and endings | Voice without a human portrait |

Dialogue uses a portrait, name, readable framed text, and clear speaker turn. E advances a line; holding E can skip the current sequence. Pause remains available during dialogue.

## 8. Minigames [MUST: 10 distinct activities]

Each activity has an accessible hint, a visible objective, keyboard support, and the failure options in section 4.7. No two activities are counted as one just because they are in the same chapter.

| # | Activity | Location | Player action | Learning connection |
|---|----------|----------|---------------|---------------------|
| 1 | **Smog Wraith Parry** | Cairn's Cave | Read a clear telegraph and press J in the timing window to deflect a pollution burst. | Industrial pollution and exposure |
| 2 | **Shadow Hunt** | Coal Mine | Sweep a lantern beam through hiding places and reveal Wraiths before they dim the lamps. | Coal use and particulate pollution |
| 3 | **Heat Control** | Furnace | Hold and release to keep heat in the marked band. | Heat control and avoiding wasted fuel |
| 4 | **Light Mirror** | Quartz Cavern | Rotate mirrors to guide a beam to target crystals. | How solar cells use light |
| 5 | **Wire the Village** | Clean Energy Hub | Connect solar and storage to homes without breaking the route. | Distribution and stored energy |
| 6 | **Planting Rhythm** | Whispering Forest | Follow a short rhythm to water and settle a sapling. | Care and conditions for tree growth |
| 7 | **Sort It Out** | Recycling Center | Route moving items to the correct material bin as the belt changes pace. | Sorting waste by material |
| 8 | **Filter Chain** | Water Purifier | Put the indicated filter stages in order to route water through the model. | A simplified view of treatment stages |
| 9 | **Plastic Catch** | Polluted Shore | Collect floating plastic while leaving wildlife alone. | Plastic waste and ocean life |
| 10 | **Coral Match** | Coral Nursery | Match coral examples to their suitable reef conditions. | Reef habitats and biodiversity |

## 9. Quest draft for owner review

Quest text, order, and rewards below are a draft for CruaZ to review. Main quests teach one new action at a time. Side quests deepen a resident or the setting but never gate chapter completion. Resource amounts and exact reward costs remain balance values until tested.

### 9.1 Prologue [MUST]

| ID | Quest | Giver | Objective | Result |
|----|-------|-------|-----------|--------|
| 0 | **A Light in the Haze** | Narrator → Willa | Move through the opening scene, reach Willa, and talk. | Basic controls and the restoration premise |

### 9.2 Chapter 1 — Clean Air and Energy [MUST]

| ID | Quest | Giver | Objective | Result |
|----|-------|-------|-----------|--------|
| 1.1 | **A Place to Begin** | Willa | Gather 8 Wood and 4 Stone; learn to use the inventory. | Basic axe and pickaxe recipes |
| 1.2 | **A Fair Exchange** | Fenn | Complete one visible Wood-for-Stone trade. | Trading introduction; optional Codex entry |
| 1.3 | **The Cave's Warning** | Cairn | Reach the cave, gather Copper Ore, and complete Smog Wraith Parry. | Furnace access and copper recipe |
| 1.4 | **A Lamp Below** | Cole | Find Coal in the mine and complete Shadow Hunt. | Coal supply and its first sourced air-quality entry |
| 1.5 | **A Steady Flame** | Cairn | Smelt Copper Ingots using Coal and complete Heat Control. | Ember Hand and smelting access |
| 1.6 | **A Beam Through Stone** | Quinn | Complete Light Mirror and collect Quartz. | Silicon recipe |
| 1.7 | **Light Worth Keeping** | Pip | Craft the first Solar Panels and Battery. | Clean Energy Hub access |
| 1.8 | **The Village Lights Again** | Willa | Place the equipment and complete Wire the Village. | Plaza changes and Air Quality Station turns on |

### 9.3 Chapter 2 — Forests and Reforestation [MUST]

| ID | Quest | Giver | Objective | Result |
|----|-------|-------|-----------|--------|
| 2.1 | **A Quieter Canopy** | Rowan | Reach the Whispering Forest and talk with Rowan. | Planting tutorial |
| 2.2 | **Take, Then Give Back** | Rowan | Fell 3 trees, replant their saplings, and continue exploring while they grow. | Reforestation Codex entry |
| 2.3 | **Seeds for This Ground** | Rowan | Use the Greenhouse to grow two species suited to the local plots. | Seed Bank recipes |
| 2.4 | **A Rhythm of Rain** | Rowan | Complete Planting Rhythm and bring the forest meter below 50. | Optional tool-upgrade blueprint |
| 2.5 | **The Forest Has Company** | Rowan | Bring the meter below 40 and photograph two returning animals. | Sanctuary opens; plaza changes |

### 9.4 Chapter 3 — Waste and Recycling [MUST]

| ID | Quest | Giver | Objective | Result |
|----|-------|-------|-----------|--------|
| 3.1 | **What the River Carried** | Pip | Gather 20 mixed waste at Landfill Hills. | Recycler access |
| 3.2 | **Sort Before It Spreads** | Pip | Complete Sort It Out. | Recycled material becomes available |
| 3.3 | **A Second Use** | Pip | Craft three items using recycled material. | Sourced Codex entry about recycling limits |
| 3.4 | **Clear Water, Careful Steps** | Willa | Complete Filter Chain and install the Water Purifier. | River improves; plaza changes; ocean route opens |

### 9.5 Chapter 4 — Clean Water and Oceans [MUST]

| ID | Quest | Giver | Objective | Result |
|----|-------|-------|-----------|--------|
| 4.1 | **What the Tide Left** | Fenn | Reach the shore and complete Plastic Catch. | Dive gear recipe |
| 4.2 | **Below the Surface** | Pip | Craft dive gear and enter the Coral Nursery. | Coral area opens |
| 4.3 | **Room for a Reef** | Willa | Complete Coral Match and restore the marked reef sites. | Reef improves; Codex entry |
| 4.4 | **A Dawn We Share** | Willa | Return to the Plaza and activate the Harmony Beacon. | One of three endings; free play continues |

This draft has **22 main quests** including the prologue: 1 prologue, 8 in Chapter 1, 5 in Chapter 2, 4 in Chapter 3, and 4 in Chapter 4.

### 9.6 Optional side quests [MUST: 8]

One optional quest for each resident with a gameplay role. The Narrator has no side quest. Rewards are a blueprint, cosmetic, Codex discovery, or small convenience upgrade; none is required for an ending.

| Resident | Draft request | Reward direction |
|----------|---------------|------------------|
| Willa | **Pages in the Wind** — find missing notes across restored places. | Codex entries |
| Fenn | **A Better Kind of Deal** — complete several clearly priced trades. | Optional trade offer |
| Pip | **A Field-Tested Idea** — install an improvement at the Air Quality Station. | Station cosmetic or entry |
| Brann | **Made to Last** — upgrade one tool and use it to gather materials. | Forge cosmetic |
| Cairn | **The Old Lantern** — find the lantern he left in the cave. | Optional Heat Control hint |
| Cole | **A Brighter Path** — help Cole set up safer lights in the mine. | Lantern cosmetic or Codex entry |
| Rowan | **Seeds Worth Keeping** — grow the local species set and record their habitats. | Greenhouse decoration |
| Quinn | **The Missing Shard** — find a crystal with a distinct pattern. | Optional Light Mirror puzzle |

## 10. Endings [MUST: 3]

At the Harmony Beacon, calculate the average of the four chapter Pollution Meters:

- **Dawn of Harmony** (average 0–20): the world is substantially restored and residents celebrate what they made together.
- **Fragile Peace** (average above 20 through 50): recovery is visible, with a reminder that it needs continued care.
- **Long Road Ahead** (average above 50): progress is incomplete; the ending remains constructive and invites more restoration.

After any ending, the player can continue exploring, improve meters, and activate the Beacon again.

## 11. Interface, presentation, and audio

### 11.1 Visual presentation [MUST]

- 2D side-scrolling pixel art at 480×270 internal resolution with integer scaling and letterboxing where needed.
- Gameplay character sprites target 28–36 native pixels tall, aligned to the same ground line as resources and buildings. Portraits are a separate UI scale.
- Pixel silhouettes, outlines, palettes, UI frames, and text remain readable at intended game scale. CruaZ's scarf and jacket and each resident's distinguishing features must survive downscaling.
- The original reference's leaf ornament and dark dialogue panels remain recognizable. World detail carries the richness; interface trim stays legible and does not compete with play.
- Weather, sky, plants, and water respond to restoration in staged, noticeable ways.
- Placeholder pixel art is generated in code first and replaced by final assets later.

### 11.2 HUD and menus [MUST]

- Hotbar sits at the bottom. Quest tracker can be collapsed. Current region's Pollution Meter and interaction prompts remain visible without covering important action.
- Menus: Title, Pause, Settings, Credits, Inventory/Crafting, Quest Log, Codex, Trade, Upgrade, Journal, and station panels.
- Settings include music/SFX levels, mute, key remapping, colorblind-safe cues, reduced flashes/shake, and three dialogue-text sizes.

### 11.3 Audio [MUST]

- Each chapter uses a short looping music bed with ambient texture. Restoration can add a small number of musical layers.
- Gathering, crafting, minigames, interactions, and menus have concise feedback sounds.
- Music and SFX have separate volume controls. Initial sounds may be silent stubs; any CC0 audio used later is credited.

## 12. Accessibility [MUST]

- Keyboard-only access to all required features and minigames.
- Remappable controls with clear conflict feedback and a reset option.
- Colorblind-safe meter, resource, and minigame cues that combine color with labels, icons, shapes, or patterns.
- Reduced flashing and screen shake.
- Three dialog text sizes.
- Easy mode and skip after three consecutive failures in each minigame.

## 13. Content targets and backlog

### v1.0 targets

- Four playable chapters and three endings.
- Ten distinct minigame activities.
- Nine named characters including the Narrator; eight residents with gameplay roles.
- 22 main quests including the prologue, plus eight optional side quests.
- At least 30 sourced Codex entries and 20 Eco Facts.
- About 45–60 minutes for a first playthrough.

### Deferred until after v1.0 [STRETCH]

Compost Garden; Offshore Wind Farm; Energy Balance minigame; Daily Pollution Events; mobile touch controls; multiple save slots; additional languages.

## 14. Acceptance criteria

1. A new player can complete Chapter 1 without reading an external document.
2. A failed minigame cannot remove more than the defined loss from the related resource, cannot reduce stock below zero, and cannot block progress.
3. A felled tree does not regrow until a sapling is planted; a planted sapling matures in about 45 seconds while the player is free to do other things.
4. Every Codex entry shows a credible source, and the Air Quality Station clearly identifies its reading as a game measure rather than real AQI.
5. Saving and loading restores inventory, quests, meters, unlocked recipes, tree states, settings, and Journal entries.
6. Required objectives and minigames work with keyboard only; keys can be remapped.
7. All three endings can be reached at the correct average-meter ranges.
8. Skipping after three failures advances the required objective without a win bonus or extra loss.

## 15. Owner review items

1. Review or rewrite the quest names, order, objectives, and rewards in section 9.
2. Confirm the tone and opening line for the Narrator; the draft intentionally avoids final dialogue prose.
3. Review the list of Codex subjects and sources in a later content pass.
4. Confirm tree species and where each is appropriate before writing educational dialogue.
5. Confirm the exact scope of the Air Quality Station's fictional meter display.
6. Choose the final art path before the final asset pass; placeholders remain the v1.0 development art until then.
