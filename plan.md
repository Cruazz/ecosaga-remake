# EcoSaga: Dawn of Harmony — Technical Plan (v1.0)

This plan explains how to implement the approved `spec.md` and `design.md` under the rules in `constitution.md`. The game remains a static browser application with no accounts, backend, or runtime network service.

## 1. Technical choices

| Concern | Choice | Purpose |
|---------|--------|---------|
| Language | TypeScript, strict mode | Typed game state and readable portfolio code |
| Game framework | Phaser 3 | 2D scenes, input, animation, audio, and pixel-art rendering |
| Development/build | Vite | Local dev server and static production bundle |
| Logic checks | Vitest for pure game logic | Test systems without starting Phaser |
| Lint/format | ESLint and Prettier | Consistent changes and review |
| Hosting | Vercel static deployment | Production site and branch previews |
| Source control | Public GitHub repository | Reviewable project history and portfolio link |
| Content | Typed TypeScript data modules | Keep quests, recipes, NPCs, and facts separate from rendering |
| Art placeholders | Phaser-drawn textures behind stable asset keys | No generator dependency; later image assets can replace placeholders |
| Game save | Versioned local save in browser storage | No account or server needed |
| Journal photos | Browser database for image blobs; metadata in the game save | Keep PNGs out of the small game-state record |

At plan time, `D:\Website\ecosaga_remake` contains the Markdown documents but no `package.json` or `src/`. M0 initializes the app in that project root and keeps the reviewed Markdown files at the root. The plan does not move them into a second `docs/` directory.

Exact dependency versions are pinned when the app is initialized and recorded in the lockfile. The production build is static; it makes no game-service requests at runtime.

## 2. Architecture

**Rule:** pure TypeScript owns the rules and persistent state. Phaser scenes render that state and send player actions to the core. Content data connects the two.

```text
┌─────────────────────────────────────────────────────┐
│ Phaser presentation                                 │
│ Boot, Title, World, HUD/UI, 10 minigame activities, │
│ ending and modal panels                              │
└─────────────────────┬───────────────────────────────┘
                      │ typed actions and view state
┌─────────────────────▼───────────────────────────────┐
│ Game core (plain TypeScript)                         │
│ GameState, Inventory, Crafting, Quest, Trade,        │
│ Pollution, Reforestation, Minigame results, Save     │
└─────────────────────┬───────────────────────────────┘
                      │ typed data and stable identifiers
┌─────────────────────▼───────────────────────────────┐
│ Content                                               │
│ items, recipes, quests, dialogue, Codex, zones,      │
│ residents, minigames, settings defaults              │
└─────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────┐
│ Browser services                                     │
│ local save, Journal image database, audio, input     │
└─────────────────────────────────────────────────────┘
```

### 2.1 Core modules

- **GameState:** the single source of truth for inventory, active quests, flags, chapter unlocks, regional meters, tree states, unlocked recipes, Codex, settings, and Journal metadata.
- **Inventory:** stacking, hotbar/backpack slots, capacity checks, item add/remove, and atomic trade/craft updates.
- **Crafting:** known recipes, station proximity, ingredient check, and output transaction.
- **QuestEngine:** typed objectives (`collect`, `craft`, `place`, `talk`, `minigame`, `meterBelow`, `photo`), prerequisites, rewards, and one-time completion.
- **TradeSystem:** visible fixed offers, inventory checks, and atomic exchanges.
- **UpgradeSystem:** Brann's tool tiers, costs, and effects.
- **PollutionSystem:** per-area game meter, bounded restoration/idle values, threshold events, chapter average, and ending result.
- **ReforestationSystem:** mature tree, felled plot, planted sapling, and growth-stage transitions. A plot and the player's seed supply remain recoverable.
- **MinigameResultSystem:** single place for win/loss/skip handling, retry state, resource penalty, quest progress, and capped replay rewards.
- **CodexSystem:** entry unlocks and non-blocking notice queue.
- **SaveSystem:** versioned serialization, load validation, migrations, recovery, and autosave triggers.
- **JournalSystem:** photo metadata, ordering, deletion, and export requests; image blobs are stored separately from the game-state record.
- **SettingsSystem:** logical key bindings, audio levels, reduced effects, colorblind cues, and dialogue text size.

Core systems use explicit return values for failures (missing ingredient, full inventory, locked station, invalid photo), not hidden side effects. A trade or craft either applies fully or changes nothing.

### 2.2 Event and state updates

Use a small typed event layer only for communication that crosses core/presentation boundaries, such as `item:changed`, `quest:updated`, `zone:meter-threshold`, `codex:unlocked`, or `minigame:result`. Core logic remains callable directly for save/load and tests. Scenes do not become a second source of truth.

### 2.3 Phaser scenes and activities

- **BootScene:** load essential fonts and interface assets; generate code-drawn fallback textures; show load progress.
- **TitleScene:** New Game, Continue, Settings, Credits.
- **WorldScene:** render the current zone from a `ZoneDefinition`; load residents, nodes, doors, stations, and decor from data.
- **UIScene:** HUD and reusable overlays for dialogue, quest log, inventory/crafting, trade, upgrades, Codex, Journal, pause, and settings.
- **MinigameHost:** launches an activity and returns a typed result to core. Each of the 10 activities has a separate module/component and independently tuned rules. Sharing the host does not merge their identity or completion state.
- **EndingScene:** show the meter-based ending and continue/replay options.

The game is horizontal exploration on the ground plane unless a specific area (the Dive Zone) requires underwater movement. Do not add jumping or combat systems without approval; the old screenshots do not establish either mechanic.

### 2.4 Input service

`InputService` maps keyboard/mouse input to logical actions (`MOVE_LEFT`, `MOVE_RIGHT`, `INTERACT`, `PRIMARY`, `OPEN_QUESTS`, `OPEN_CODEX`, `HOTBAR_1`…`HOTBAR_10`). Game code reads logical actions, never raw key codes. Remapping and a future touch adapter then feed the same actions. Input is disabled or routed to the active panel while menus/minigames are open so one press cannot trigger gameplay behind a panel.

### 2.5 Visual rendering and placeholder assets

- Internal canvas: 480×270; integer scaling, `pixelArt`, nearest-neighbor sampling, and letterboxing.
- Set world and UI scale separately so 8×8/16×16 pixel assets and dialogue remain readable.
- Use Phaser Graphics to draw temporary sprites, icons, tiles, and UI pieces under stable keys such as `player.cruaz`, `npc.willa`, `item.wood`, and `ui.dialog.frame`.
- Keep a small asset manifest mapping each stable key to placeholder or final source. Replacing a generated texture with a PNG does not change quest or game rules.
- Keep gameplay characters at 28–36 native pixels tall, on a shared ground line, with portraits scaled separately. Build original pixel characters with distinct silhouettes and readable idle/talk/action states. Do not use oversized block construction or generic same-body recolors as the only NPC distinction.
- Apply the approved charcoal/gold/leaf interface and chapter-specific world palettes from `design.md`. Use effects that communicate restoration; omit unrelated gradients, glow, and decorative motion.

### 2.6 Minigame contract

```ts
interface MinigameRequest<TContext> {
  id: MinigameId;
  difficulty: 'normal' | 'easy';
  context: TContext;
}

type MinigameResult =
  | { id: MinigameId; outcome: 'win'; score?: number }
  | { id: MinigameId; outcome: 'lose' }
  | { id: MinigameId; outcome: 'skipped' };
```

Each activity owns its instructions, input, visuals, and result. It never mutates inventory directly. The result system applies the specification's penalty once: if related stock is positive, loss is `min(stock, max(1, floor(stock × 0.25)))`; zero stock stays zero. Skip advances a required objective without a win bonus. Easy mode is a retry choice after the third consecutive failure.

## 3. Content and persistence

### 3.1 Content modules

```text
src/content/
  items.ts          // id, name, icon key, stack cap, category
  recipes.ts        // id, station, inputs, outputs, unlock condition
  quests.ts         // main/side, objective, giver, reward, dialogue keys
  dialogue.ts       // speaker, lines, conditions, portrait key
  codex.ts          // chapter, short fact, source, unlock condition
  ecoFacts.ts       // one-line action-linked facts and Codex references
  zones.ts          // layout, palette, nodes, residents, doors, meter effects
  residents.ts      // role, portrait key, voice notes, home location
  minigames.ts      // activity id, objective, reward/penalty resource
  strings.en.ts     // English UI and control prompts
```

A build-time content validator checks unique IDs and references: every quest reward/resource/recipe exists, every Codex fact has a source, every Eco Fact points to an entry, each station type is valid, each side quest has one eligible resident, and all 10 minigame IDs have result handling.

Codex sources are stored as a title and direct URL with each entry. Educational text is reviewed for accuracy before it enters the game.

### 3.2 Save structure

The primary save is a versioned JSON record in localStorage:

```json
{
  "version": 1,
  "savedAt": "ISO-8601",
  "state": {
    "chapter": "chapter-1",
    "inventory": {},
    "quests": {},
    "zones": {},
    "trees": {},
    "unlocks": {},
    "codex": [],
    "journalPhotoIds": [],
    "settings": {}
  }
}
```

- Migrations are explicit functions from `vN` to `vN+1`.
- On invalid data, show a recovery screen with retry, export diagnostic save text where practical, or start a new game after confirmation. Keep the previous value under a backup key; never silently delete it.
- Journal PNG blobs live in IndexedDB under stable photo IDs; captions, timestamps, area IDs, and the 20-photo ordering live in the primary save. A missing photo blob shows a recoverable placeholder in the Journal rather than breaking the game save.
- Autosave after quest objective completion, chapter/area transitions, major unlocks, and explicit Save and Quit. Use a short debounced save for frequent state changes; do not depend on the browser's close event as the only save trigger.
- Photo export creates a PNG from the game-world camera without HUD/dialogue layers. Export does not require network access.

## 4. Project structure

Keep the existing Markdown files at the repository root. The app is initialized alongside them:

```text
ecosaga_remake/
├─ constitution.md
├─ spec.md
├─ design.md
├─ plan.md
├─ tasks.md
├─ CREDITS.md
├─ README.md
├─ LICENSE
├─ package.json
├─ package-lock.json
├─ index.html
├─ vite.config.ts
├─ tsconfig.json
├─ public/
│  └─ assets/              // final images/audio as they are approved
├─ src/
│  ├─ main.ts
│  ├─ config.ts
│  ├─ core/                 // pure TS rules and state
│  ├─ content/              // typed game content
│  ├─ scenes/               // Phaser scenes and minigames
│  ├─ entities/             // player, residents, nodes, stations
│  ├─ ui/                   // reusable pixel panels and HUD
│  ├─ services/             // input, audio, save, Journal storage
│  └─ utils/
├─ tests/                   // pure-core and content validation tests
└─ .github/workflows/ci.yml
```

No `docs/` move is needed; keep documents linked from README. Add files to this structure only when a milestone needs them.

## 5. Audio and deployment

- Audio is loaded through an `AudioService` with separate Music/SFX channels, mute, and a first-input start to respect browser autoplay.
- Use silent stubs until approved/credited audio is added. Each asset is recorded in `CREDITS.md` with author, license, and source.
- Build a static site with Vite and deploy to Vercel from the public GitHub repository. No server functions are required.
- CI on pull requests runs lint, typecheck, content validation, unit tests, and production build. A preview deployment supports review; production follows the approved main branch.

## 6. Milestones

| Milestone | Outcome | Review gate |
|-----------|---------|-------------|
| **M0 — Foundation** | Initialize app/tooling, CI, Vercel project, 480×270 scaling, title and scene skeleton. | A blank playable canvas runs locally and on a preview URL. |
| **M1 — Core rules** | Inventory, crafting, quests, trade, upgrades, pollution, trees, minigame result handling, settings, save, content validation. | Unit and content checks cover required rules. |
| **M2 — Playable slice** | Village Plaza, movement, interaction, dialogue, gather, HUD, inventory/crafting, Fenn, first two quests. | A new player can complete the slice without external instructions. |
| **M3 — Chapter 1** | Cave, mine, quartz, furnace, four associated activities plus Wire the Village, energy hub, Air Quality Station, chapter quests. | Chapter 1 completes with visible restoration. |
| **M4 — Chapter 2** | Forest lifecycle, Greenhouse/Seed Bank, Planting Rhythm, Sanctuary, photos, quests, Plaza update. | Replanting and growth persist; no waiting wall. |
| **M5 — Chapter 3** | Landfill, Recycler, Sort It Out, Water Purifier, Filter Chain, river/Plaza update. | Sorting and filter flows complete and explain their simplified model. |
| **M6 — Chapter 4** | Shore, Plastic Catch, Dive Zone, Coral Match, Harmony Beacon, all endings. | Full playthrough and post-ending play work. |
| **M7 — Knowledge and Journal** | Codex (30+), Eco Facts (20+), Library, PNG Journal, eight side quests. | Each sourced entry and saved photo behaves as specified. |
| **M8 — Accessibility and polish** | Remapping, colorblind cues, reduced effects, text sizes, audio, balancing, performance, final asset pass if available. | Acceptance flows pass on supported browsers. |
| **M9 — Release** | Playtest, blocker fixes, README, licenses/credits, v1.0 deploy. | Constitution's done criteria are met. |

Final art production can overlap only after its path and licenses are approved. If final art is not ready, use the cohesive original placeholders; never disguise unfinished assets as final.

## 7. Verification strategy

Verification work begins only after `tasks.md` is approved and each task reaches its review gate.

- **Pure logic:** inventory capacity/stacking, atomic crafting/trading, quest transitions, meter bounds and thresholds, tree growth, penalty math, save migrations, and ending boundaries.
- **Content validation:** broken references, missing sources, incorrect IDs, and absent result handlers fail the build.
- **Flow checks:** start/continue, required Chapter 1 path, one full quest chain per later chapter, minigame win/loss/easy/skip, photo save/export/delete, and all three endings.
- **Manual play:** full-inventory recovery, pause/resume, save/load at safe checkpoints, remapped keys, mute, reduce effects, text scaling, and keyboard-only operation.
- **Browser check:** Chrome, Firefox, Edge, Safari.
- **Performance:** target 60 FPS on an ordinary integrated-graphics laptop; first playable frame under five seconds on typical broadband; track compressed build size.
- **Playtest:** at least five people before release; record where players hesitate, misread a prompt, or fail to notice a restoration result.

## 8. Performance and reliability budgets

- Load only the current zone's nonessential visual/audio assets; preload the next destination where practical.
- Keep texture atlases small and avoid runtime generation of large per-frame textures.
- Pool particles and frequently reused effects. Avoid per-frame object allocation in movement and minigame loops.
- Track compressed build size in CI. Prefer replacing placeholder assets over adding broad visual-effect libraries.
- Autosave at meaningful state boundaries and debounce small updates. Handle browser storage quota failures with a visible save warning and recovery path.
- Keep Journal PNGs separate from localStorage to avoid exhausting the small key/value storage quota.

## 9. Risks and mitigations

| Risk | Effect | Mitigation |
|------|--------|------------|
| v1.0 scope is large for one developer | Late or uneven polish | MUST features first; milestone review; no new feature additions mid-build |
| Placeholder art reads as generic | Weak identity and portfolio quality | Use the approved pixel scale/palette/leaf-frame language; review each character silhouette and scene, then replace deliberately |
| Ten activities feel repetitive | Minigames become chores | Give each activity a different action and learning connection; keep hints short; playtest pacing |
| Punishment blocks a quest | Player loses progress | Bounded penalty, retry, Easy/Skip after three failures, resource recovery path |
| Timed tree growth becomes a wait wall | Slow chapter pacing | Growth proceeds while exploring; quests do not require standing idle |
| Educational simplification is mistaken for a real procedure | Misinformation | Source every fact; label the station meter as game-only; explain filter-chain limits in Codex |
| Browser storage quota or corruption | Lost Journal/save | Versioned save, backup key, recovery UI, photo blobs in IndexedDB, visible errors |
| Audio autoplay restrictions | No sound on first load | Start audio after first deliberate input; keep mute and gameplay feedback cues |
| Safari or keyboard differences | Input/render regressions | Test logical input and scaling early, then cross-browser before release |
| Art license unclear | Release/portfolio risk | Track source and license in `CREDITS.md` before adding any third-party asset |

## 10. Developer workflow

1. Work in small milestone/task branches after tasks are approved.
2. Keep changes reviewable: one feature or tightly related group per change.
3. Use `feat:`, `fix:`, `docs:`, or `chore:` commit prefixes.
4. A task is complete when its documented outcome is visible, its relevant verification passes, and the app remains runnable.
5. Preview deploys are for review; production deploy follows the approved main branch.
6. README setup steps remain `npm install` and `npm run dev`, with a short Node.js and VS Code setup guide for the owner.

## 11. Remaining owner choices

These do not block the plan. Resolve each before its milestone:

1. Final art production path and creator/license terms before the final asset pass.
2. Exact resource costs, trade ratios, and restoration rates during balance work.
3. Public GitHub repository name and Vercel project URL before deployment.
4. Specific Codex subjects and sources before writing educational entries.
