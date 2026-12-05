# Code map

A quick index, so you don't have to re-read the repo. The line numbers are approximate, so confirm them with `grep -n`. Update this file when you move or add a major system.

## Engine: `index.html`
- **Script line:** every module, with its `?v=` cache token, is loaded on one line at about 416.
- **Fighters:** `fighterCast` (about 812) is the playable list: goku, piccolo, gohan.
- **Save:** `saveJourney` / `loadJourney` (about 1050) use the localStorage key `ki-fighter-cedar-journey-v1`, version 6, and store `location` and `trackedSideQuest`.
- **Objectives:** `journeyObjective()` and `journeyObjectiveShort()` (about 1147) set the priority: Namek, expedition, Saiyan arrival, Gohan training, Other World, KiStory, Cedar seal.
- **Module bridge:** `window.KiGame` (about 1429, extended near the end). It exposes `player`, `heroSprite` and `minimapMarkers()` / `minimapState()`.
- **Journal:** `renderJournal`, `questCard` and `trackQuestButton`, about 2740–2830.
- **World map:** `redrawWorldMap` and `mapView`, about 2614.
- **Super Saiyan:** `superSaiyanUnlocked()` uses the Namek relay’s `brothersAwakened()` milestone to unlock Goku’s transformation.
- **Characters:**
  - `character()` dispatches each fighter or NPC to its art.
  - `drawActiveFighter(o)` is the only draw path for the controlled fighter, in every world renderer.
- **Interiors:** `INTERIORS` (about 446) is the one registry of walkable rooms: the Cedar dojo hall plus `KiInteriors.rooms` from interiors.js (Kame House, Capsule Corp, Guru’s house and the Namek village huts; art in `assets/interiors`, built by `scripts/build-interiors.py`). Rooms live in unused map space; `enterRoom`/`leaveRoom`/`updateDoors`, `doorMark(r)`, `room` (current) and `indoor`. A room's `world` (`'namek'`, else Earth) picks which doors are live (`doorWorld`/`doorsHere`); `canEnter()` gates Namek doors. On Namek, `solid`, `renderOtherWorld` and the minimap use the room while `indoor`, the surface update pauses, and `namekRoomLocation`/`restoreNamekRoom` save and resume it. Save `location.area` is the room's `area`. Test API: `KiGame.interior()`, `KiGame.interiors()`.
- **Renderers:** `render()` draws Earth. `renderOtherWorld(world)` covers Other World, the gravity ship and Namek (through KiNamekFlight).
- **Minimap:** about 5680–5990. There is one draw path. `minimapObjectives()` and `sideQuestMarkers()` give the markers, and `drawMapMarker` draws a diamond for a target in view and an edge arrow with distance for one outside it. Each module's `map()` supplies only the terrain.
- **HUD:** `renderHUD` (about 6000) fills `#kfobjective` and the bars.

## Story modules
Each module is a global `Ki*` with roughly `objective()`, `objectiveTarget()`, `nearby`, `interact`, `update`, `save`, `load`, `map` and `journal`.

| File | Global | Covers |
|---|---|---|
| story-mode.js | KiStory | Chapter One stages, `targets()`, `sideTargets()` |
| cutscene-director.js | KiCutscene | shared cutscene engine: `play(beats)` timeline (camera, shake, fade, flash, say, sfx, music, call), letterbox, HUD hide, typewriter dialogue with voice blips, Skip button/Esc, `active()`, `skip()`. Engine hook: `camera(px,py)` in `render()`. Used by `startKidnap` in story-mode.js |
| campaign/dialogue.js | KFDialogue | dialogue lines and Chapter One side quests |
| gohan-training.js | KiGohanTraining | Gohan's wilderness training |
| otherworld.js | KiOtherWorld | Snake Way and King Kai |
| saiyan-arrival.js | KiSaiyanArrival | Saibamen (drawn via KiEncounterSprites, manifest.saibaman), Nappa and Vegeta |
| expedition-prep.js | KiExpeditionPrep | preparing for Namek |
| namek-flight.js | KiNamekFlight | gravity ship and landing; delegates to the surface once landed |
| namek-geo.js | KiNamekGeo | the one Namek scale (1.5× about the landing site): modules author places in chart units and wrap them with `at`/`pt`/`place`/`prop`; `migrate` lifts old saves |
| namek-surface.js | KiNamekSurface | the Namek surface; its `inland()` routes to the next three |
| namek-wishes.js | KiNamekWishes | The Dragon Ball ceremony and Piccolo’s arrival shots |
| namek-frieza.js | KiFriezaChapter | Frieza’s Western Shoal arrival and first transformation cutscenes |
| namek-homecoming.js | KiNamekHomecoming | the postwar route, Porunga’s restoration, village visuals and the Yardrat departure |
| namek-nail.js | KiNailChapter | Nail’s cove, fusion and the return to Raditz |
| namek-village.js / namek-elder.js / namek-relay.js | | Moori / Grand Elder / the relay raid through The Emperor Arrives (`stage`) |
| chapter-test.js | KiChapterTest | in-memory chapter sessions: `list`, `seed(id)` |

Cutscene status and known problems for every scene: [docs/CUTSCENES.md](docs/CUTSCENES.md).

## World and art
- **World:**
  - overworld.js (KiWorld: chunks and terrain; `BRIDGES` where roads cross rivers, drawn in depth-sorted slices, `bridgeLift` used by `render()`);
  - explore.js (sites, bosses, cities, Dragon Balls);
  - villages.js;
  - atmosphere.js (particles, clouds).
- **Art:** cast-toon.js (KiCast, the cutscene cast), campaign-cast.js, library-sprites.js, encounter-sprites.js, toon-buildings.js, animation.js and pixel-aura.js (uses `vendor/jszip.min.js`).
- **Audio:** ki-audio.js plus `assets/audio/audio.json`.
- **Interiors:** interiors.js (KiInteriors: room layout, collision boxes, door lookup through `KiExplore.sites()` / `KiVillages.building()` / `KiNamekElder.house` / `KiNamekVillage.houses`; `namekDoorsOpen` gate).
- **Not loaded by the game:** area-loader.js and world-content-kit.js. They are only unit-tested.

## Tests
- **Run:** `node scripts/run-tests.cjs [--unit|--e2e] [filter]`.
- **Fast checks:** `node tests/smoke.cjs` and `node --test tests/*.test.c* tests/*.test.js`.
- **Browser tests:** `tests/*.cjs`. Set `TEST_URL` (default `http://127.0.0.1:8765/`). Jump to a chapter from the title with `#kfchapter-open`, select `#kfchapter-select`, then press "Start Test".
- **CI:** `browser-regression.yml` runs the e2e matrix, `gameplay-e2e.yml` runs gameplay, and `game-smoke.yml` runs the smoke and unit tests.
