# EcoSaga: Dawn of Harmony — Tasks (v1.0)

Approved implementation backlog derived from `spec.md`, `design.md`, and `plan.md`. The owner approved coding; open tasks below remain tracked until their acceptance conditions are reviewed.

## Working assumptions

- Project root: `D:\Website\ecosaga_remake`.
- The project began with Markdown documents only; M0 initialized the application alongside them.
- Keep `constitution.md`, `spec.md`, `design.md`, `plan.md`, `tasks.md`, and `CREDITS.md` at the repository root.
- Node.js and VS Code are already installed; README gives only the project setup and run commands.
- Public GitHub repo and Vercel deployment are approved; repo name/account are chosen before connecting deployment.
- Use original code-drawn pixel placeholders until the owner approves a final art path. Do not block a playable build on final art.

**Task size:** S = small; M = medium; L = large. Each task must leave the project launchable. Before a task is called done, its visible acceptance condition and relevant checks are reviewed.

## M0 — Foundation

- [x] **T0.1 — Initialize the app [M] [MUST]** Set up Vite, TypeScript strict mode, Phaser 3, and pinned dependencies in the project root. → *Done when:* `npm install` and `npm run dev` launch a blank game canvas.
- [x] **T0.2 — Project tooling [M] [MUST]** Configure linting, formatting, typecheck, and the project scripts. → *Done when:* documented checks run from the root and the app still launches.
- [x] **T0.3 — Canvas, scaling, and title [M] [MUST]** Configure 480×270 internal resolution, pixel rendering, integer scaling, letterbox, fullscreen F, and the TitleScene. → *Done when:* resize and fullscreen keep pixels crisp and title choices are legible.
- [x] **T0.4 — Placeholder art foundation [M] [MUST]** Add stable asset keys and Phaser-drawn placeholder textures for CruaZ, initial terrain, Willa, resources, and the leaf-framed UI. → *Done when:* all M2 scene assets exist, are recognizable at game scale, and gameplay characters stay within the 28–36px native-height target.
- [x] **T0.5 — Repository docs and license [M] [MUST]** Keep the reviewed docs at root; add README setup/run instructions, MIT code license, asset license note, CREDITS entries, and `.gitignore`. → *Done when:* a new contributor can find the decisions and start the app without moving the docs.
- [x] **T0.6 — Continuous integration [M] [MUST]** Add a GitHub workflow for lint, typecheck, content validation, verification checks, and build. → *Done when:* a push/PR receives a clear pass/fail result.
- [ ] **T0.7 — Vercel preview [M] [MUST]** Connect the approved public GitHub repository to a static Vercel preview. → *Done when:* the preview loads the title scene from a clean deployment.

## M1 — Core game rules

- [x] **T1.1 — Content types and validation [M] [MUST]** Define IDs and typed data for items, residents, areas, stations, recipes, quests, dialogue, Codex, Eco Facts, and minigames. → *Done when:* invalid references and missing Codex sources are caught before build.
- [x] **T1.2 — Game state and event boundary [M] [MUST]** Create one serializable state and a small typed event interface for core/presentation updates. → *Done when:* rendering never becomes a second source of truth.
- [x] **T1.3 — Inventory and item transactions [M] [MUST]** Implement 10 hotbar slots, 30 bag slots, 99 stack cap, add/remove, capacity result, and atomic transfer. → *Done when:* full/partial stacks behave predictably and required items remain recoverable.
- [x] **T1.4 — Gathering rules [M] [MUST]** Define node durability, tool requirements, drops, and tuned hit counts as data. → *Done when:* a required resource cannot be permanently depleted.
- [x] **T1.5 — Recipes and crafting rules [M] [MUST]** Check known recipe, correct nearby station, input quantity, and output capacity before applying a craft. → *Done when:* failed crafts change nothing and successes consume/grant exactly once.
- [x] **T1.6 — Trade and upgrade rules [M] [MUST]** Define visible Fenn offers and Brann tool tiers/costs. → *Done when:* insufficient funds or capacity leave the player's inventory unchanged.
- [x] **T1.7 — Quest engine [L] [MUST]** Support collect, craft, place, talk, minigame, meter threshold, and photo objectives, main/side prerequisites, and one-time rewards. → *Done when:* objective progress can be restored from saved state.
- [x] **T1.8 — Pollution and ending rules [M] [MUST]** Implement bounded per-region meters, restoration thresholds, idle adjustment, and the three ending ranges. → *Done when:* completed objectives remain complete and all ending boundaries are deterministic.
- [x] **T1.9 — Reforestation lifecycle [M] [MUST]** Model felled plots, sapling planting, growth stages, recoverable saplings, and mature-tree contribution. → *Done when:* growth proceeds while playing elsewhere and no forgotten/lost sapling blocks progress.
- [x] **T1.10 — Minigame result handler [M] [MUST]** Apply one bounded resource penalty, retry cooldown, consecutive failure count, Easy/Skip offers, quest update, and capped replay reward. → *Done when:* win/loss/skip changes state once and cannot create negative inventory.
- [x] **T1.11 — Save and recovery [L] [MUST]** Add versioned local save, autosave triggers, backup key, migrations, Continue, and explicit new-game replacement confirmation. → *Done when:* a valid save reloads and an invalid save is recoverable without silent deletion.
- [x] **T1.12 — Settings and logical input [L] [MUST]** Store remappable controls, conflict rules, audio levels, reduced effects, colorblind cues, and three text sizes. → *Done when:* gameplay reads logical actions and settings persist after reload.
- [x] **T1.13 — Journal photo storage [L] [MUST]** Store photo metadata with save state and image blobs separately; implement 20-photo cap, delete, before/after suggestion, and PNG export. → *Done when:* a missing image does not corrupt the game save and a selected image exports without HUD.
- [x] **T1.14 — Codex and Eco Fact unlocks [M] [MUST]** Implement chapter grouping, unlock-once state, source display, notification queue, and fact-to-entry links. → *Done when:* unlock notices do not block play or repeat every action.

## M2 — First playable slice

- [x] **T2.1 — Input and player movement [M] [MUST]** Add horizontal movement, bounds, animation states, and camera follow through InputService. → *Done when:* player movement is smooth at target frame rate and no jump/combat input is implied.
- [x] **T2.2 — Data-driven village [M] [MUST]** Load Village Plaza layout, doors, homes, resident positions, and interaction objects from zone data. → *Done when:* changing a spawn/location requires data edits rather than scene rewrites.
- [x] **T2.3 — Interaction prompts and area doors [M] [MUST]** Add proximity prompts for residents, stations, resources, signs, and exits. → *Done when:* prompt appears at the right object, clears when out of range, and transitions are safe.
- [x] **T2.4 — Dialogue presentation [M] [MUST]** Add portrait, name, leaf frame, readable text, E advance, hold-E skip, and pause behavior. → *Done when:* Willa's opening dialogue can be advanced or skipped without blocking pause.
- [x] **T2.5 — Gathering and inventory feedback [M] [MUST]** Add Wood/Stone nodes, hit feedback, drops, full inventory message, and hotbar selection. → *Done when:* quest resource collection works end to end.
- [x] **T2.6 — HUD and quest tracker [M] [MUST]** Show hotbar, current objective, interaction prompt, and clearly labeled local meter. → *Done when:* counts/objectives update immediately and UI does not hide the player.
- [x] **T2.7 — Inventory and crafting panels [L] [MUST]** Add slot grid, item selection, recipe list, missing ingredients, station requirement, and craft result. → *Done when:* one tool recipe can be crafted only at its station.
- [x] **T2.8 — Quest Log and first quest chain [M] [MUST]** Add P panel, objective feedback, Willa's quest acceptance and reward. → *Done when:* the prologue and Quest 1.1 can be completed and survive reload.
- [x] **T2.9 — Fenn trade and Brann upgrade panels [M] [MUST]** Build reusable offer/upgrade rows with visible cost and result. → *Done when:* the interface matches the core transaction rules.
- [x] **T2.10 — Title, pause, and save navigation [M] [MUST]** Connect New Game, Continue, Settings, Credits, Resume, and Save and Quit. → *Done when:* title-to-world and save-to-continue loops work.
- [x] **T2.11 — Slice content and feedback pass [M] [MUST]** Add opening quest dialogue and first Eco Fact using short, character-specific copy. → *Done when:* a new player can finish the first slice without an external guide.
- [ ] **T2.12 — First slice review [M] [MUST]** Review the slice with two players and record where controls, prompts, or outcomes are unclear. → *Done when:* blocker/confusion items are fixed or recorded for the next milestone.
- [x] **T2.13 — Correct character scale and silhouette readability [M] [MUST]** Resize CruaZ and residents to 28–36 native pixels tall at the 480×270 canvas; align their feet to the shared ground line; redraw compact silhouettes and distinguishing details so characters remain clear without dominating the scene. Compare Village Plaza, forest, and cave against the supplied screenshots. → *Done when:* the player and NPCs read clearly at intended scale, their identifying details remain visible, and scenery stays the main composition around them.

## Open visual TODOs

- [x] Current owner feedback: gameplay characters are too large and unclear. Resolve with T2.13 before treating the placeholder art pass as complete.
- [x] Review the scene at the normal browser viewport and at native 480×270 scale; fixed RetroFont `CELL_H = 8` & `6 * scale` rendering, distinct ore/tree visuals, grounded characters/trees, and `scrollFactor(0)` modal buttons.

## M3 — Chapter 1: Clean Air and Energy

- [x] **T3.1 — Cave and copper nodes [M] [MUST]** Add Cairn's Cave, copper/stone gathering, safe exit, and resident. → *Done when:* area loads from data and materials return after depletion.
- [x] **T3.2 — Smog Wraith Parry [L] [MUST]** Implement readable telegraph, timing window, progress, loss, Easy, Skip, and return. → *Done when:* the challenge plays as a hazard timing puzzle, not combat.
- [x] **T3.3 — Coal Mine and Shadow Hunt [L] [MUST]** Add Cole, lantern cone, hiding targets, lamp indicators, and retry result. → *Done when:* puzzle can be completed with shape/label cues in colorblind mode.
- [x] **T3.4 — Furnace and Heat Control [L] [MUST]** Add Cairn's furnace, Ember Hand unlock, coal consumption, heat window, output bonus. → *Done when:* valid smelting always grants base output.
- [x] **T3.5 — Quartz Cavern and Light Mirror [L] [MUST]** Add Quinn, mirror rotation, beam feedback, reset, and hints. → *Done when:* at least one complete puzzle unlocks the Silicon recipe.
- [x] **T3.6 — Clean-tech recipes [M] [MUST]** Add Copper Ingot, Silicon, Solar Panel, Battery, and relevant Workbench unlocks. → *Done when:* all quest materials have a recoverable route.
- [x] **T3.7 — Energy Hub and Wire the Village [L] [MUST]** Add compatible terminals, route interaction, error feedback, house-light result, and Plaza milestone. → *Done when:* all required houses can be powered with keyboard controls.
- [x] **T3.8 — Air Quality Station [M] [MUST]** Add Pip's display with the game-only restoration measure, labels, and trend feedback. → *Done when:* it never presents the value as real-time AQI.
- [x] **T3.9 — Chapter 1 residents and quest content [L] [MUST]** Add Cairn, Cole, Quinn, Pip, Fenn, Willa dialogue and quests 1.1–1.8. → *Done when:* chapter chain has no missing recipe, route, or reward.
- [x] **T3.10 — Chapter 1 restoration and Plaza state [M] [MUST]** Connect meters, skies, haze, lamps, music layers, and Plaza milestone. → *Done when:* restoration visibly persists after reload.
- [ ] **T3.11 — Chapter 1 pacing review [M] [MUST]** Review resource counts, cooldowns, and route order. → *Done when:* no grind wall or idle wait is required.

## M4 — Chapter 2: Forests and Reforestation

- [x] **T4.1 — Whispering Forest [M] [MUST]** Add Rowan, mature trees, empty plots, and forest meter response.
- [x] **T4.2 — Felling, planting, and growth stages [L] [MUST]** Connect sapling inventory to plots and 45-second growth; add recovery route if sapling is missing.
- [x] **T4.3 — Greenhouse and Seed Bank [L] [MUST]** Add species data, suitable habitat labels, and growth timing differences.
- [x] **T4.4 — Planting Rhythm [L] [MUST]** Add rhythm sequence, forgiving timing feedback, easy/skip, and tree-care result.
- [x] **T4.5 — Wildlife Sanctuary and photo targets [M] [MUST]** Unlock at forest meter below 40; add wildlife observation and Journal/Codex outcomes.
- [x] **T4.6 — Chapter 2 quests and Rowan dialogue [M] [MUST]** Add quests 2.1–2.5 and sourced, non-preachy educational notes.
- [x] **T4.7 — Forest and Plaza recovery states [M] [MUST]** Add vegetation/wildlife audio and visual stages.
- [ ] **T4.8 — Chapter 2 pacing review [M] [MUST]** → *Done when:* sapling timers never require waiting in place and all objectives recover after reload.

## M5 — Chapter 3: Waste and Recycling

- [x] **T5.1 — Landfill Hills [M] [MUST]** Add mixed waste objects, collection, and route to Recycling Center.
- [x] **T5.2 — Recycler station [M] [MUST]** Add material categories, output data, recipes, and station-only crafting.
- [x] **T5.3 — Sort It Out [L] [MUST]** Add labeled bins, moving items, gentle pace increase, score, retry, easy, and skip.
- [x] **T5.4 — Water Purifier station [M] [MUST]** Add stages and connection to the river/Chapter 4 route.
- [x] **T5.5 — Filter Chain [L] [MUST]** Add arrangement puzzle, water-flow feedback, hint, retry, and completion state.
- [x] **T5.6 — Chapter 3 quests and sourced content [M] [MUST]** Add quests 3.1–3.4 and explain recycling/treatment limits accurately.
- [x] **T5.7 — River and Plaza state [M] [MUST]** Show improved water after purifier objective and persist it.
- [ ] **T5.8 — Chapter 3 pacing review [M] [MUST]** → *Done when:* no item must be repeatedly farmed to proceed.

## M6 — Chapter 4: Clean Water and Oceans

- [x] **T6.1 — Polluted Shore [M] [MUST]** Add plastic nodes, wildlife-safe interaction prompts, and Fenn's route.
- [x] **T6.2 — Plastic Catch [L] [MUST]** Add target, avoid-wildlife feedback, result, and recycled-material return.
- [x] **T6.3 — Dive gear and Dive Zone [L] [MUST]** Add underwater movement/visuals with safe boundaries and no breath-timer game over.
- [x] **T6.4 — Coral Nursery [M] [MUST]** Add habitat sites, condition prompts, and staged reef restoration.
- [x] **T6.5 — Coral Match [L] [MUST]** Add distinct coral/habitat matching with text and icon cues.
- [x] **T6.6 — Chapter 4 quests and Beacon [M] [MUST]** Add quests 4.1–4.4, average-meter ending selection, and post-ending free play.
- [ ] **T6.7 — Full chapter route review [L] [MUST]** → *Done when:* the player can reach each ending and continue exploring afterward.

## M7 — Knowledge, Journal, and side quests

- [x] **T7.1 — Codex and Library [M] [MUST]** Add chapter browsing, locked/unlocked entries, source links, notices, and book-shelf state.
- [x] **T7.2 — Codex content [L] [MUST]** Research/write at least 30 short sourced entries (validated in `tests/content.test.ts`; final editorial accuracy sign-off by owner before public release).
- [x] **T7.3 — Eco Facts [M] [MUST]** Add at least 20 first-time action facts linked to Codex entries.
- [x] **T7.4 — Journal and Photo Mode [L] [MUST]** Add HUD-free capture, 20-photo cap, before/after prompt, delete, persist, and PNG export.
- [x] **T7.5 — Side quest data and rewards [L] [MUST]** Add one optional task for each of eight gameplay residents. → *Done when:* side quest rewards never gate main progress.
- [x] **T7.6 — Journal/Codex persistence review [M] [MUST]** Verified via `tests/progression_save.test.ts` and `tests/world_and_gameplay.test.ts` (20-photo cap, missing-blob fallback, and atomic Codex unlock).

## M8 — Accessibility, audio, and polish

- [x] **T8.1 — Key remapping [M] [MUST]** Add remap, conflict handling, swap/cancel, reset, and persistence.
- [x] **T8.2 — Colorblind cues [M] [MUST]** Add labels/shapes/patterns to meters, bins, items, and all minigames.
- [x] **T8.3 — Reduced effects [S] [MUST]** Add reduced flashing and shake with equivalent non-motion feedback.
- [x] **T8.4 — Dialogue text sizes [M] [MUST]** Add three sizes and panel reflow/scroll.
- [x] **T8.5 — Audio integration [L] [MUST]** Add credited CC0 loops/SFX or keep silent stubs if none are approved; separate volume channels.
- [x] **T8.6 — Visual consistency pass [L] [MUST]** Fixed pixel font 1:1 scaling (`6 * scale`, even `CELL_H = 8`), HUD/panel non-overlap, modal `scrollFactor(0)` clickability, distinct ore/tree silhouettes, and grounded NPCs/trees.
- [ ] **T8.7 — Balance and performance pass [M] [MUST]** Differentiated stone (2 hits), coal (3 hits), copper (4 hits), quartz (5 hits), hold-to-gather pacing; remaining: owner playtest tuning and optional Vite chunk splitting (current bundle ~1.39 MB).
- [ ] **T8.8 — Cross-browser and keyboard review [M] [MUST]** Verified in Chrome + keyboard/mouse accessibility; remaining: manual check on Firefox, Edge, and Safari.

## M9 — Release readiness

- [ ] **T9.1 — Playtest [L] [MUST]** Observe at least five players; record where they hesitate or misread feedback.
- [ ] **T9.2 — Blocker and high-severity fixes [L] [MUST]** Resolve issues that prevent progress, corrupt saves, or hide essential information.
- [ ] **T9.3 — README and portfolio media [M] [MUST]** Add setup, architecture overview, sources, gameplay GIF, and approved play URL.
- [ ] **T9.4 — License and credit review [S] [MUST]** Check MIT code license, CC BY-NC art statement, and each third-party asset entry.
- [ ] **T9.5 — Acceptance walkthrough [M] [MUST]** Review every constitution criterion and spec acceptance flow from New Game through post-ending free play.
- [ ] **T9.6 — Public release [M] [MUST]** Publish the approved main branch on Vercel and link the live game from the public GitHub repository.

## Deferred backlog (after v1.0 only)

- **TS.1 — Compost Garden [M] [STRETCH]**
- **TS.2 — Offshore Wind Farm [L] [STRETCH]**
- **TS.3 — Energy Balance minigame [L] [STRETCH]**
- **TS.4 — Daily Pollution Events [L] [STRETCH]**
- **TS.5 — Touch controls [L] [STRETCH]** Virtual joystick and action buttons using the existing logical input layer.
- **TS.6 — Multiple save slots [M] [STRETCH]**
- **TS.7 — Additional language [M] [STRETCH]**

## Dependency order

M0 → M1 → M2 → M3 → M4 → M5 → M6 → M7 → M8 → M9.

Codex source research can begin after its topics are agreed. Visual placeholder work begins in M0 and continues with each area. Final art replaces placeholders only after the owner chooses an art path and confirms licenses.

## Owner review checklist

1. Does the task order match the approved design and technical plan?
2. Is each task's completion result clear enough to review?
3. Is the feature scope acceptable for one v1.0 release, with deferred work left in the backlog?
4. Confirm the public GitHub repository name/account before T0.7.
5. Revisit open tasks after each milestone and update their status only after acceptance review.

## Remaining Open Items (Needs Manual / External Action)

- **Deployment & Repo (`T0.7`, `T9.6`)**: Connect the approved public GitHub repository to Vercel and publish the live URL.
- **Manual Pacing & Playtest (`T2.12`, `T3.11`, `T4.8`, `T5.8`, `T6.7`, `T9.1`, `T9.5`)**: Automated unit tests cover all core rules, transitions, endings, and save recovery, but end-to-end human playtesting (2–5 players) and full chapter pacing feel still need manual verification in the browser.
- **Cross-Browser & Portfolio Polish (`T8.7`, `T8.8`, `T9.3`, `T9.4`)**: Check Firefox/Edge/Safari rendering, record a gameplay GIF and live URL for `README.md`, and do a final license/credit sign-off before public release.
