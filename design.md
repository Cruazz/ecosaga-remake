# EcoSaga: Dawn of Harmony — Design and Player Flows (v1.0)

This document translates the approved specification into player-facing flows and a visual/interface direction. It is a design reference, not implementation instructions. Any change to feature scope returns to `spec.md` for review first.

## 1. Design direction

- **Product:** A side-scrolling restoration adventure where players learn by changing the places they explore.
- **Character:** Handmade, curious, resourceful, hopeful.
- **World:** A pixel-art village opening into a quarry, mine, forest, landfill, river, and reef; each place shows the effects of its environmental problem.
- **Moments:** The village visibly recovers as clean technology and nature return; character portraits and leaf-framed dialogue carry the story.
- **Signature:** The gold leaf ornament in the old interface grows from a decorative frame into living leaves as the world recovers.

## 2. Visual and interface direction

### 2.1 Reference and identity

Use the supplied screenshots as references for recognizable elements: side-scrolling pixel play, a red-scarf protagonist, portrait-led conversations, a bottom hotbar, dark quest panels, and gold leaf ornament. The title scene can echo the original solar-roof house, mountain, trees, blue sky, and central Play action. Rebuild all art as original assets; do not reuse old portraits of real people.

The remake should read as one game. Use a consistent pixel grid, outline weight, sprite scale, animation timing, and limited palette. Placeholders drawn in code must have intentional silhouettes and readable states. Avoid generic geometric people, repeated copy, random decorative detail, unrelated gradients, glow, emoji, and visual effects that obscure play.

### 2.2 Palette and atmosphere

- **Interface base:** Charcoal panels, warm gold/brass lines, and leaf motifs, continuing the old dialogue and quest frames.
- **World before restoration:** Deep blue-violet skies, dusty stone, muted greens, and low-contrast distant scenery. Keep characters and interactables readable even when the scene is polluted.
- **Restored world:** Clear sky blues, distinct plant greens, natural water colors, and warm window light. Add color where restoration changes the world; do not tint every interface surface.
- **Primary action:** Keep the title screen's bright Play treatment as a limited accent. In-game actions use the established gold frame and a clear light/dark state.
- **Meaning:** Color is supported with shape, label, icon, or pattern. It is never the only signal for pollution, minigame state, or item category.

### 2.3 Layout and readable scale

- Design at 480×270 and scale by integer multiples. Keep the action area open around CruaZ and important objects.
- Keep gameplay characters proportionate to the reference screenshots: target 28–36 native pixels from feet to top of head (about 10–13% of the 270px canvas). The player and residents should read as small side-scroller sprites beside houses and trees; portraits may be larger inside dialogue panels.
- Give each sprite a compact head, torso, legs, and one or two identifying details. CruaZ's red scarf and green/orange jacket must remain visible at native scale. Separate NPCs with silhouette, hair, clothing, and props; do not enlarge block shapes to create detail.
- Anchor the hotbar at the bottom edge. Keep quest tracking near the upper left and the current region meter near the upper right; allow the quest tracker to collapse.
- Dialogue uses a left portrait panel and a wide, calm text panel. Keep text to short, naturally spoken lines and provide advance/skip instructions without covering the speaker name.
- Quest, recipe, trade, upgrade, Codex, and settings panels use the same charcoal surface, gold outline, leaf detail, and button states. Dense panels paginate or scroll rather than shrinking text below comfortable readability.
- Interaction prompts appear next to the relevant person or object, not in a distant corner.
- The same state has the same shape and placement across chapters. A menu opening never hides the active quest outcome or a minigame warning.

### 2.4 Motion and sound

- Use brief, readable transitions: a door/edge fade between areas; a short panel open/close; small particles for gathering; a staged environment change at restoration thresholds.
- Use screen shake sparingly, keep it optional, and never use flashing as the only indication of danger or success.
- Audio feedback confirms actions: a distinct tap for gathering, a soft craft cue, a different cue for new Codex information, and a subtle regional music layer as places recover. Volume is independently adjustable for music and effects.
- Every action remains understandable when muted.

### 2.5 Writing and character voice

- Keep player-facing text in English and specific to the action or place.
- Each NPC speaks from their role and knowledge. Avoid giving every character the same polished, explanatory voice.
- Put environmental facts in optional Codex/Eco Fact surfaces after the player sees the related action. Dialogue can point out an observation, but should not repeat a lecture.
- Quest titles can be evocative; objective text stays literal and actionable. Rewards and costs are shown before the player commits.

## 3. Global player journey

```mermaid
flowchart TD
    A[Title screen] --> B{Choose}
    B -->|New Game| C[Opening scene]
    B -->|Continue| D[Restore saved state]
    C --> E[Meet Willa in the Village Plaza]
    D --> F[Return to saved area and objective]
    E --> G[Learn movement, interaction, and first quest]
    G --> H[Explore and gather]
    H --> I[Talk, trade, craft, or use a station]
    I --> J[Restore a local site]
    J --> K[See world and meter feedback; autosave]
    K --> L{Next step}
    L -->|Required objective| H
    L -->|Chapter restored| M[Village Plaza changes; next chapter opens]
    L -->|Optional activity| N[Side quest, Codex, Journal, or replay]
    N --> H
    M --> O{Chapter 4 complete?}
    O -->|No| H
    O -->|Yes| P[Activate Harmony Beacon]
    P --> Q[Ending based on region meter average]
    Q --> R[Free play, improve regions, or replay ending]
```

## 4. Shared interaction flows

### 4.1 Start, continue, and pause

| Start | Player flow | Feedback / result |
|-------|-------------|-------------------|
| Title screen | Choose New Game, Continue, Settings, or Credits. | Continue appears only when a usable save exists. A new game asks for clear confirmation before replacing a save. |
| New Game | Start opening scene → meet Willa → move and interact → receive first quest. | The game teaches controls in context; no external tutorial is needed. |
| Continue | Load saved state → return to last safe area → show current quest. | Inventory, chapter, world changes, settings, and Journal are restored. |
| Pause | Press Esc → choose Resume, Settings, Save and Quit. | Returning to play restores the previous panel/dialog/minigame state where safe. Save and Quit confirms the save before returning to title. |

### 4.2 Movement and interacting

1. Player presses a movement key or uses a remapped equivalent.
2. CruaZ walks within the active area's bounds; the camera follows without hiding the next point of interest.
3. When an NPC, resource, station, door, or sign is in range, a small prompt names the interaction and key.
4. E opens the relevant conversation, action, or area transition.
5. Esc backs out or pauses. The player can always tell how to return to play.

### 4.3 NPC conversation and quest start

1. Approach a resident and press E.
2. Show portrait, name, and short dialogue in the leaf-framed panel.
3. E advances one line; holding E skips the current conversation sequence.
4. If a quest is offered, show its objective and reward before accepting. Main quests are accepted by default only when the narrative requires it; optional side quests require a clear choice.
5. On close, update the tracker and mark the resident as having new dialogue only when relevant.
6. Repeating a conversation opens concise context-sensitive lines, not the same full tutorial again.

### 4.4 Quest tracking and completion

1. P opens the Quest Log with current main quest, optional side quests, objective progress, giver, and known reward.
2. The tracker shows one short actionable objective at a time; multi-step quests list the next step after completion.
3. Progress updates from play (collect, craft, place, talk, minigame, meter threshold, or photograph).
4. On completion, show a short result card, grant the reward once, update any unlocked recipe/Codex/area, and autosave.
5. The next required quest becomes available from a visible resident or location.
6. Side quests stay optional and never block chapter progression or endings.

### 4.5 Gathering and resource recovery

1. Approach a node and see its name and required tool/action.
2. Use J or left click. Each valid hit updates the node and gives small feedback.
3. When harvested, add the item to inventory and show the quantity change. If full, explain the issue and leave the remaining resource recoverable.
4. A minigame resource penalty is shown before retry; it cannot make stock negative or permanently remove the only route to a required item.
5. A felled tree produces a sapling. Its former spot stays empty until a sapling is planted there or a replacement planting restores the plot.

### 4.6 Inventory and hotbar

1. Tab opens the inventory and recipe access.
2. The player sees the 10 hotbar slots and 30 backpack slots with counts and item identity.
3. Selecting an item highlights its slot and updates the in-world use hint.
4. Items can be moved between backpack and hotbar. Stack caps and full capacity are visible.
5. Closing with Tab or Esc returns to the previous play context. A panel never consumes gameplay input behind it.

### 4.7 Crafting at a station

1. Learn or discover a recipe through a quest, side quest, blueprint, or Codex milestone.
2. Approach the correct station and press E; if too far away, the panel explains which station is needed.
3. The recipe list shows known items, ingredients, quantities owned, and station requirement.
4. Select a recipe. If ingredients are missing, show exactly what is missing; if available, enable Craft.
5. Confirm Craft → remove ingredients → add output → play a brief craft animation → update quest progress and autosave when relevant.
6. Furnace recipes enter Heat Control where required. Other crafting stays quick and does not add a minigame by default.

### 4.8 Trading with Fenn

1. Talk to Fenn and choose Trade.
2. Browse visible offers with input/output icons and exact quantities.
3. Unavailable offers remain visible but disabled with the missing item count.
4. Confirm exchange → deduct and grant atomically → show the result.
5. If inventory cannot fit the result, explain before the trade and leave the offer unchanged.
6. New offers appear after clear chapter milestones; trading never becomes a mandatory grind.

### 4.9 Tool upgrades with Brann

1. Talk to Brann or interact with the anvil.
2. Choose Axe or Pickaxe and view current tier, next benefit, cost, and required materials.
3. Confirm upgrade → consume materials → update tool tier and gathering feedback.
4. If locked or unaffordable, show the requirement and where it can be found.
5. Upgrades persist in the save and are not lost after minigame failure.

## 5. Restoration and area flows

### 5.1 Pollution Meter and Air Quality Station

1. The HUD shows the current area's Pollution Meter with the words **More polluted** / **Cleaner** or an equivalent accessible label alongside a numeric game value.
2. The player gathers, plants, sorts, or installs clean technology as directed by quests.
3. Crossing a tuned threshold changes one or more visible cues: haze, sky, vegetation, water, wildlife, ambience, or resident lines.
4. The station in the Village Plaza displays the game's restoration measure and trend. It does not call the value AQI or imply a real sensor reading.
5. Meter movement is bounded and cannot undo a completed objective or make the ending unreachable.

### 5.2 Evolving Village Plaza

1. At the start, the plaza is quiet, with damaged details and sparse vegetation.
2. Completing Chapter 1 brings power and lights; Chapter 2 brings plants and wildlife signs; Chapter 3 improves river/plaza water features; Chapter 4 adds the final communal restoration moment.
3. Residents can move or change their surroundings after the corresponding chapter.
4. Visual changes are persistent and reflected after loading a save.
5. Revisit the plaza between chapters to check the Air Quality Station, Library, residents, and next route.

### 5.3 Greenhouse, Seed Bank, and reforestation

1. Talk to Rowan and learn why the forest needs planting.
2. Fell a mature tree → collect the sapling → see the empty plot marked as needing replanting.
3. Choose a seed/sapling in the hotbar and plant at a valid plot. If the player lacks one, Rowan/Greenhouse shows a recoverable way to obtain another.
4. In the Greenhouse, inspect local species and their suitable habitats. Select one for a growing plot; mismatched species take longer but are not destroyed.
5. The planted tree grows through clear stages over about 45 seconds while the player explores, gathers, or completes another objective.
6. A mature tree contributes to forest restoration and may be harvested again, yielding another sapling.
7. Planting Rhythm is a separate optional/quest activity that teaches care timing; it does not replace the persistent tree lifecycle.

### 5.4 Wildlife Sanctuary and photography

1. When the forest reaches the required restoration threshold, the Sanctuary opens with a short visual/audio cue.
2. Visit and observe returning animals; the player can approach without harming or startling them.
3. Use K to capture a scene, or use the interaction prompt when an animal is a specific quest target.
4. A valid discovery adds a Journal/Codex record and shows the result. Cosmetic rewards are optional.

### 5.5 Recycling Center

1. Gather mixed waste at Landfill Hills or the shore.
2. Bring it to the Recycler and learn the material categories from labels and example objects.
3. In Sort It Out, read each item's shape/label and route it to a matching bin as the conveyor moves.
4. Correct sort actions add a clear score/chain cue; mistakes slow the chain rather than making the level unreadable.
5. Completion turns sorted input into named recycled materials; recipe uses and quantities are visible before crafting.

### 5.6 Water Purifier and Filter Chain

1. Willa/Pip explains that the river is polluted and that the game puzzle is a simplified model.
2. At the station, inspect the filter order and what each stage represents.
3. Arrange or rotate the stages → start flow → see the result at the outlet.
4. A correct chain improves the river area's visuals and opens the next route; a failed attempt gives a useful hint and permits retry.
5. A sourced Codex entry explains that real treatment is more complex and that these materials alone do not guarantee safe drinking water.

### 5.7 Coral Nursery and Dive Zone

1. Complete the shore objective and craft dive gear.
2. Enter the underwater side-scroll area; controls and boundaries are taught at the first safe platform.
3. Explore without a breath timer that can cause a game over. Use interaction prompts to reach coral sites.
4. Coral Match presents a habitat condition and several coral examples; choose the appropriate match using both icons and text.
5. On success, plant/restore a reef section and see it change. On failure, give a specific hint and allow retry/easy/skip according to the common minigame rules.
6. Photograph reef changes for Journal/Codex discoveries.

## 6. Minigame flow

### 6.1 Shared entry, outcome, and retry

```mermaid
flowchart TD
    A[Approach activity] --> B[Show one-sentence hint, goal, and controls]
    B --> C[Start minigame]
    C --> D{Result}
    D -->|Win| E[Show result and grant reward]
    D -->|Loss| F[Apply bounded resource loss and show amount]
    F --> G{Three consecutive failures?}
    G -->|No| H[Wait short cooldown, retry]
    H --> C
    G -->|Yes| I[Offer Easy mode or Skip]
    I -->|Easy| C
    I -->|Skip| J[Advance required quest without win bonus]
    E --> K[Return to area and update quest]
    J --> K
```

The activity screen uses a short instruction before play, a visible goal during play, and a clear result afterward. Esc pauses or exits safely; leaving early does not count as a win or trigger a penalty unless a failure has actually occurred.

### 6.2 Activity-specific player flows

| Activity | Flow and feedback |
|----------|-------------------|
| **Smog Wraith Parry** | Cairn introduces the mine's pollution hazard → watch for a distinct telegraph → press J during the timing window → success fills a progress mark → after the required marks, the cave route opens. It is a hazard timing exercise, not combat. |
| **Shadow Hunt** | Cole lends a lantern → aim/sweep the beam through marked shadow pockets → reveal a Wraith before it dims a lamp → restore lamp indicators → finish when all marked pockets are cleared. No enemy chases or attacks CruaZ. |
| **Heat Control** | Place ore and coal at the furnace → read the target band → hold/release to control heat → keep the needle stable for the short recipe window → show base output plus any bonus. |
| **Light Mirror** | Inspect source, mirrors, and target → rotate mirrors one at a time → follow the beam → complete when it reaches the crystal target. A reset and hint remain available. |
| **Wire the Village** | View solar, battery, and house terminals → drag/select a route between compatible points → check for disconnected or conflicting routes → energize the houses → show each lit home and hub progress. |
| **Planting Rhythm** | See a short button rhythm and the growth action it represents → repeat at a forgiving tempo → show timing feedback with shape and label → finish the care sequence and return to the planted sapling. |
| **Sort It Out** | See bins with word + icon → identify each moving waste item → route to the matching bin → belt pace increases gently → show sorted totals and material output. |
| **Filter Chain** | Read the requested treatment-stage sequence → place/rotate stages → run the water flow → show a blocked point or successful outlet → retry with a hint or return with the river restored. |
| **Plastic Catch** | See a brief safe/avoid instruction → collect plastic pieces → leave wildlife untouched → finish on the target or timer → show collected plastic for recycling. |
| **Coral Match** | Read the habitat condition → compare coral cards by icon and short label → place the matching coral at a site → confirm the section's restored visual state. |

## 7. Knowledge and Journal flows

### 7.1 Codex and Library

1. A first-time action or quest unlocks a short Eco Fact or Codex entry.
2. A small, non-blocking notice names the new entry and offers an optional open action.
3. C opens the full Codex, grouped by chapter with locked entries clearly marked as undiscovered.
4. Each entry shows the short fact, an illustration/icon, and its source. Reading is optional for continuing.
5. Visiting Willa's Library shows the same unlocked progress through shelves/books; E opens the Codex.

### 7.2 Eco Facts

1. Trigger only on a relevant first action or meaningful milestone.
2. Show one concise fact for a few seconds, with a Codex link.
3. Continue player input during the notice. Dismiss early with E/Esc.
4. Do not repeat the same fact every time the player gathers or crafts.

### 7.3 Photo Mode and Journal

1. Press K in a safe gameplay moment to capture the scene without HUD/dialogue.
2. Show a brief shutter cue and ask for a caption only if the player chooses to add one.
3. Open Journal from the pause/menu flow to browse up to 20 saved photos and their area/date/context.
4. Offer a before/after pair suggestion when a major area restoration occurs; the player may accept or ignore it.
5. Export a chosen photo to PNG. If the Journal is full, explain the limit and let the player export or delete a selected photo before replacing anything.

## 8. Settings and accessibility flows

### 8.1 Settings

1. Open Settings from Title or Pause.
2. Choose Audio, Controls, Accessibility, or Text Size.
3. Preview changes immediately where safe; show a visible Apply/Reset state for key bindings.
4. Save preferences locally and return to the previous menu.

### 8.2 Key remapping

1. Select an action → choose Remap → press a new key.
2. If occupied, explain the conflict and offer swap, cancel, or reset.
3. Test the mapping in a small preview prompt → confirm → save.
4. Every action has a keyboard fallback. No required feature depends only on a mouse gesture.

### 8.3 Color, motion, and text settings

- Colorblind mode adds labels, symbols, patterns, or shape differences to meter states, bins, and minigame cues.
- Reduce effects lowers/removes flashing and screen shake without hiding success/failure information.
- Text size cycles through three previewable settings. Panels reflow or scroll rather than clipping text.

### 8.4 Audio

1. Adjust Music and SFX separately or mute either channel.
2. Preview a sample cue on request.
3. Start browser audio only after the player's first deliberate input; show a simple mute state in the UI.

## 9. Chapter-to-chapter route

| Chapter | Player route | Main turning point | Return-to-hub result |
|---------|--------------|--------------------|-----------------------|
| **1: Clean Air and Energy** | Plaza → Cave → Coal Mine → Quartz Cavern → Clean Energy Hub | Craft and connect solar/storage; turn on Ember Hand furnace workflow. | Homes light up; Air Quality Station starts showing the fictional restoration measure. |
| **2: Forests and Reforestation** | Plaza → Whispering Forest → Greenhouse → Sanctuary | Replant trees, choose local species, and make room for wildlife. | Greenery and wildlife return; Sanctuary becomes a place to revisit. |
| **3: Waste and Recycling** | Plaza → Landfill Hills → Recycling Center → Water Purifier | Sort waste into usable material and restore the river route. | Plaza and river gain clearer water cues; shore route opens. |
| **4: Clean Water and Oceans** | Plaza → Polluted Shore → Dive Zone / Coral Nursery → Plaza | Remove plastic, restore reef sites, and activate the Beacon. | Ending reflects restoration progress; the world stays playable. |

## 10. Ending and post-ending flow

1. Complete required Chapter 4 objectives and return to the Village Plaza.
2. The Beacon interaction shows that it will calculate the four-region average; it does not require a hidden collectible.
3. Activate it → show the matching ending: Dawn of Harmony, Fragile Peace, or Long Road Ahead.
4. Keep the result constructive and recognize what has already changed.
5. Offer Continue Exploring and Return to Title. Continue Exploring preserves the ending and allows the player to improve regions and trigger a new ending later.

## 11. Deferred flow

Touch controls, Compost Garden, Offshore Wind Farm, Energy Balance, Daily Pollution Events, additional save slots, and additional languages are outside the v1.0 player flow. The input mapping can support touch later, but v1.0 menus do not show inactive mobile controls.

## 12. Design review checklist

- Can a first-time player identify their next action from the game screen?
- Does every feature explain its entry point, action, feedback, and way back?
- Does failure preserve a route forward and communicate the exact consequence?
- Does a restoration action produce a readable world change?
- Can a player complete required play with keyboard only and muted audio?
- Are educational claims sourced and are game-only meters clearly labeled?
- Are placeholder shapes recognizable as the correct resource, resident, or station?
- Do dialogue, quest names, icons, and repeated prompts sound and look like EcoSaga rather than generic template content?
