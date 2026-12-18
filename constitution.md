# EcoSaga: Dawn of Harmony — Constitution

Non-negotiable principles for the remake. If a specification, design, plan, or task conflicts with this document, this document wins. Changing it requires an explicit decision from the project owner (CruaZ), recorded in the changelog at the bottom.

## 1. Purpose

1. The game teaches players about environmental problems through play, not lectures.
2. It is also a portfolio piece: polished, playable by a stranger in under a minute, and readable as a codebase.
3. When two goals conflict, player experience and educational accuracy beat feature count.

## 2. Educational integrity

1. Every real-world fact shown in the game (Eco Facts, Codex entries, or NPC dialogue) must be true and traceable to a credible source, such as NASA, IPCC, UNEP, IEA, FAO, or a national environment agency.
2. Each Codex entry stores its source. Facts without a verifiable source are not shipped.
3. Facts are short (2–3 sentences), neutral in tone, and never fear-mongering or preachy.
4. Game mechanics may simplify reality, but must not teach something false. Explain meaningful simplifications in the Codex.
5. The owner reviews all educational content before release.

## 3. Player experience and visual identity

1. **Doing over reading.** Learning happens through player actions that visibly change the world.
2. **No combat, no game over.** Failure costs resources or time, never progress. A minigame loss uses the bounded penalty defined in the approved specification and can be retried after a short cooldown.
3. **Visible impact.** Restoration actions produce a clear change in the environment and the zone's Pollution Meter.
4. **Respect the player's time.** A full playthrough targets 45–60 minutes. No grind walls, padding, or unskippable text.
5. **Constructive tone.** Even the weakest ending remains hopeful and invites another attempt.
6. **Faithful to EcoSaga.** Keep its side-scrolling pixel-art world, environmental restoration premise, red-scarf protagonist, character dialogue, and leaf-framed interface. Improve consistency and readability while preserving those recognizable elements.
7. **Craft over decoration.** Pixel art uses a coherent palette, scale, silhouettes, and animation language. UI ornament belongs to the world and stays readable. Avoid generic template layouts, unrelated gradients or glows, decorative emoji, filler copy, and placeholder shapes that make characters or locations hard to distinguish.
8. Gameplay character sprites stay proportionate to the 480×270 scene: target 28–36 native pixels tall, with portraits treated as a separate UI scale. Character size must not overwhelm nearby scenery or obscure the action.
9. Placeholder art is temporary but intentional: it must communicate gameplay clearly, use stable asset keys, and be replaceable without changing game logic. Do not present a placeholder as finished art.

## 4. Quality bar

1. Runs at a stable 60 FPS on an ordinary laptop with integrated graphics in current Chrome, Firefox, Edge, and Safari.
2. First playable frame appears in under 5 seconds on a typical broadband connection. Total build size is tracked.
3. Zero known blocker bugs at release: no softlocks, lost saves, or unwinnable states.
4. Saves are versioned and migrations are tested; recovery never silently discards a broken save.
5. Pixel art stays crisp at an internal resolution of 480×270, using integer scaling only.

## 5. Accessibility

1. Keys can be remapped.
2. Color is never the only way to communicate meaning; minigames and the Pollution Meter also use icons, labels, or patterns.
3. Players can reduce flashing and screen shake.
4. Dialog text size is adjustable.
5. Every minigame offers an easy mode or a skip after 3 failed attempts, without an extra penalty.
6. Input is abstracted from the start so touch controls can be added later without rewriting gameplay.

## 6. Content, licensing, and privacy

1. All art is original or properly licensed. No ripped, traced, or unlicensed assets.
2. Characters are fictional. No real person's name, face, or likeness appears without that person's explicit consent.
3. Third-party assets (including CC0 audio) are listed in `CREDITS.md` with author, license, and source link.
4. Code is MIT-licensed. Original art is CC BY-NC 4.0. Licenses are stated in the repository.
5. The game collects no personal data, uses no accounts or identifying analytics, and makes no runtime network calls beyond loading its own files.

## 7. Engineering principles

1. **Simplest thing that works.** Prefer the browser and standard library over extra dependencies. Add abstractions when a real second use case exists.
2. **Data-driven content.** Quests, recipes, dialogue, Codex entries, and zone settings live in typed data files, not hard-coded in scenes.
3. **Strict TypeScript.** `strict` mode stays on; any use of `any` needs a comment explaining why.
4. **Small, testable units.** Game logic (inventory, crafting, quest state, pollution, save/load) is separated from rendering and covered by unit tests.
5. **One source of truth** for game state, with a single save/load path.
6. **Easy setup.** A new contributor can run the project with `npm install` and `npm run dev` without extra setup.
7. **Swappable assets.** Art and audio can be replaced by changing asset files, not game logic.
8. **Reliable main branch.** Lint and format checks run on commit; the main branch builds and deploys.

## 8. Scope discipline

1. Every feature in `spec.md` is tagged **must-have** or **stretch**. Must-haves are finished and polished before stretch work begins.
2. When time runs short, stretch features are cut. Quality of must-haves is never traded away.
3. Deferred ideas for v1.1+: Compost Garden, Offshore Wind Farm, Energy Balance minigame, Daily Pollution Events, and mobile touch controls.
4. New ideas during implementation go into a backlog, not into the current milestone.

## 9. Process and review gates

1. Documents are written and reviewed in this order: `constitution.md` → `spec.md` → `design.md` → `plan.md` → `tasks.md`.
2. `design.md` records the player flow for each approved feature and the visual/interface direction. A feature without a clear entry point, player action, feedback, and exit/result is not ready for implementation.
3. The owner reviews and approves each document before the next one is drafted. Downstream documents must match approved upstream documents.
4. No game code is written until `tasks.md` is approved.
5. Work proceeds in small tasks with a clear definition of done. Each task leaves the game runnable.
6. The owner can request changes to any document at any time; downstream documents are updated to match.
7. At least 5 people playtest before v1.0 is declared complete.

## 10. Definition of done for v1.0

- Four chapters are playable end to end, with three endings.
- All minigames listed as must-have in the approved specification work and respect the accessibility and failure rules.
- The Codex has at least 30 sourced entries.
- Performance reaches 60 FPS, first playable frame loads in under 5 seconds, and there are zero blocker bugs.
- Accessibility options in section 5 are implemented.
- README includes a gameplay GIF, play link, architecture overview, and educational source list; `CREDITS.md` is complete.
- The game is deployed on Vercel from a public GitHub repository.

## Changelog

- 2026-12-15 — Initial draft updated to add EcoSaga-specific visual principles and a reviewed design/user-flow document gate.
- 2026-12-15 — Added an explicit gameplay sprite scale after owner review found the current characters oversized and difficult to read.
