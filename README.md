# EcoSaga: Dawn of Harmony

A 2D side-scrolling pixel-art environmental restoration adventure built with TypeScript, Phaser 3, and Vite.

## Quick start

```bash
npm install
npm run dev
```

Open the local URL printed by Vite.

## Scripts

- `npm run dev` — start the local development server
- `npm run typecheck` — run strict TypeScript checking
- `npm run lint` — run ESLint
- `npm run format:check` — verify Prettier formatting
- `npm test` — run pure-core and content validation tests in Vitest
- `npm run build` — typecheck and build static production bundle into `dist/`

## Default controls

| Action                    | Default                                                                         |
| ------------------------- | ------------------------------------------------------------------------------- |
| Move                      | `A` / `D` or Left / Right arrows (plus `W` / `S` or Up / Down in the Dive Zone) |
| Interact / Talk / Advance | `E` (hold `E` to skip dialogue sequence)                                        |
| Gather / Primary action   | `J` or left mouse button                                                        |
| Hotbar slots              | `1`–`0`                                                                         |
| Inventory & Crafting      | `Tab`                                                                           |
| Quest Log                 | `P`                                                                             |
| Codex                     | `C`                                                                             |
| Journal / Photo Mode      | `K`                                                                             |
| Pause / Back / Close      | `Esc`                                                                           |
| Fullscreen                | `F`                                                                             |

All controls can be remapped in **Settings**.

## Architecture

- `src/core/` — pure TypeScript game rules and state (`GameState`, `Inventory`, `Crafting`, `QuestEngine`, `TradeSystem`, `UpgradeSystem`, `PollutionSystem`, `ReforestationSystem`, `MinigameResultSystem`, `CodexSystem`, `SettingsSystem`, `SaveSystem`, `JournalSystem`).
- `src/content/` — typed data modules for items, recipes, quests, dialogue, sourced Codex entries, Eco Facts, zones, residents, minigames, trades, upgrades, and a build-time validator.
- `src/services/` — logical `InputService`, Web Audio `AudioService`, code-drawn pixel `AssetManifest`, and IndexedDB `JournalDb`.
- `src/scenes/` & `src/ui/` — Phaser 3 presentation (`BootScene`, `TitleScene`, `WorldScene`, `UIScene`, `EndingScene`, and 10 minigame modules).
- `tests/` — Vitest unit and content validation suite.

## Project documents

- [Constitution](constitution.md)
- [Specification](spec.md)
- [Design & Player Flows](design.md)
- [Technical Plan](plan.md)
- [Tasks](tasks.md)
- [Credits](CREDITS.md)
- [Asset License](ASSET_LICENSE.md)

## Educational sources

All Codex entries cite verifiable sources including NASA, IPCC, UNEP, IEA, FAO, NOAA, WHO, and national environment agencies. Every source title and URL is viewable inside the in-game Codex.

## Licensing

- **Code:** MIT ([LICENSE](LICENSE))
- **Original art & code-drawn pixel placeholders:** CC BY-NC 4.0 ([ASSET_LICENSE.md](ASSET_LICENSE.md))
