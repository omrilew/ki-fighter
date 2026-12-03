# Ki Fighter

A chunky cartoon-style, mobile-friendly Dragon Ball fan action RPG. It is a static browser game (HTML canvas, no build step) that plays through a story campaign: Cedar Village, the Raditz fight, Gohan's and Goku's training (Earth and Other World), the Saiyans' arrival, then the road to Namek, Frieza's scouts, the Grand Elder, the Frieza Force relay, Guldo and Dodoria.

It is an unofficial fan project. All art and audio are drawn or generated for this project; no ripped or official assets are used. Art rules for characters and NPCs are in [AGENTS.md](AGENTS.md).

The playable chapters, quests, areas and save fields are listed in the [story index](docs/STORY_INDEX.md). Future arcs are outlined in the [campaign outline](docs/DRAGON_BALL_Z_CAMPAIGN.md).

## Run locally

Any static file server works. From the repository root:

```sh
python3 -m http.server 8765 --bind 127.0.0.1
# open http://127.0.0.1:8765/
```

GitHub Pages deploys from `main`, `/ (root)` (Settings, Pages).

All third-party code is vendored (`vendor/jszip.min.js`, MIT/GPLv3, license in `vendor/JSZIP-LICENSE.markdown`), so the game needs no network access at runtime.

## Controls

Desktop (from the in-game Options and help):

| Input | Action |
| --- | --- |
| WASD / arrows | Move |
| Left click / J | Strike |
| Right click / K | Tap for a Ki blast, hold for a beam (Kamehameha) |
| Shift / Space | Dash |
| R | Charge Ki |
| F | Fly |
| G / X | Kaio-ken on / off (after it is learned) |
| H | Eat a Senzu Bean |
| Q | Switch fighter (when the story allows) |
| E | Interact / talk |
| M | World map |
| C / I | Stats / Gear |
| Esc | Menu |

Mobile: a virtual joystick on the left moves the fighter; the right-hand buttons are Dash, Charge, Ki (tap to blast, hold for a beam) and Strike, plus Fly and the on-screen Interact and pause buttons.

Super Saiyan (L) is story-locked and not available yet.

## Chapter test sessions

The title screen has a **Chapter Test** button. Choose a checkpoint and play from it in a temporary session; your campaign save is not touched, and returning to the title discards the session. The checkpoints are defined in `chapter-test.js`.

## Tests

Prerequisites: Node 22, Python 3 and, for the browser tests, Playwright with Chromium (`npm install --no-save playwright@1.58.2 && npx playwright install chromium`).

```sh
node scripts/run-tests.cjs            # unit + all browser e2e tests (starts its own server on a free port)
node scripts/run-tests.cjs --unit     # unit and static checks only, no browser
node scripts/run-tests.cjs --e2e      # browser tests only
node scripts/run-tests.cjs --jobs 2   # parallelism for e2e tests (default 3)
node scripts/run-tests.cjs kaioken    # only tests whose file name contains the text
```

The runner prints PASS/FAIL per test and a summary, and exits non-zero on any failure. To run one browser test by hand, serve the repo on port 8765 (the default for every test) or set `TEST_URL`, for example `TEST_URL=http://127.0.0.1:8793/ node tests/kaioken-e2e.cjs`.

CI (`.github/workflows/`): `game-smoke.yml` runs the unit and data-contract tests, `browser-regression.yml` runs every browser e2e test as a parallel matrix, and `gameplay-e2e.yml` runs the full desktop and iPhone gameplay test.

## Project layout

| Path | Contents |
| --- | --- |
| `index.html` | The game: engine, HUD, menus, combat, fighters, saves |
| `story-mode.js`, `gohan-training.js`, `otherworld.js`, `saiyan-arrival.js`, `expedition-prep.js`, `namek-*.js` | Story chapters (one controller per chapter, see the story index) |
| `chapter-test.js` | Title-screen chapter checkpoints |
| `campaign/`, `campaign-cast.js`, `cast-toon.js` | Dialogue, cast data and cartoon NPC drawing |
| `overworld.js`, `explore.js`, `villages.js`, `toon-buildings.js`, `atmosphere.js` | World, terrain, settlements, scenery, lighting |
| `animation.js`, `pixel-aura.js`, `ki-audio.js` | Animation helpers, aura art, audio |
| `encounter-sprites.js`, `library-sprites.js` | Enemy and prop sprite drawing |
| `area-loader.js`, `world-content-kit.js` | Data-driven area and content tooling. Unit-tested but **not yet integrated** into the running game |
| `assets/` | Sprite atlases, manifests, audio (see `assets/ANIMATION-PIPELINE.md`) |
| `scripts/` | Asset build scripts (Python) and `run-tests.cjs` |
| `vendor/` | Vendored third-party libraries (JSZip) |
| `tests/` | Unit tests (`*.test.*`, `smoke.cjs`) and Playwright e2e tests |
| `docs/` | Design and production documents |

## Docs

- [Story index](docs/STORY_INDEX.md): chapters, areas, save fields
- [Campaign outline](docs/DRAGON_BALL_Z_CAMPAIGN.md)
- [Character and NPC production rules](AGENTS.md), [definition of done](docs/CHARACTER_SYSTEM_DEFINITION_OF_DONE.md), [animation contract](docs/animation-production-contract.md), [NPC production](docs/character-npc-production.md)
- [Cast notes](docs/campaign-cast.md), [items and dojo quest](docs/items-and-dojo-quest.md), [gameplay UX](docs/GAMEPLAY_UX_WORLD_SLICE.md)
- [Workstreams](docs/workstreams/story.md), [PR #1 integration status (historical)](docs/PR_INTEGRATION_STATUS.md)
