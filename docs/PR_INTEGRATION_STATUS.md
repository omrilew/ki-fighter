# PR #1 integration status (historical)

> **Historical.** This note describes the first Cedar Village merge (PR #1) and is kept for context only. Its "still required" list is obsolete: fighters now have their own cartoon art, signature attacks, portraits and story chapters. For what is playable today read the [story index](STORY_INDEX.md); for art rules read [AGENTS.md](../AGENTS.md); for tests see the README.

## What PR #1 integrated
- Cedar Village, Forest Guardian, Shrine, HUD and the title/pause/character/quest/map/settings/techniques menus.
- Goku, Piccolo and Gohan selection (Q, touch switch button, character profile) with per-fighter level/XP/stats and a shared Cedar quest state.
- Backward-compatible Cedar save loading and the first syntax/structural smoke workflow.

## Superseded since
- Pixel-art direction replaced by the chunky cartoon style (owner decision 2026-11-28).
- Story campaign: Raditz, Gohan training, Other World, Saiyan arrival, Namek (Ginyu/Guldo, Dodoria).
- CI now runs the unit tests and the full browser e2e suite (`.github/workflows/`).
