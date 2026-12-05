# Art needed: whole-game audit and prompt pack

What art the game still needs, why, and a copy-pasteable request for each piece. Sources: `AGENTS.md` §§1-3, `docs/CUTSCENES.md` (every "Open" note, Batch E record), `docs/CHARACTER_AUDIT.md` (2026-12-03), `docs/CODEMAP.md`, `assets/ANIMATION-PIPELINE.md`, the atlas manifests under `assets/`, and a file inventory of `assets/`. We do not draw these in the repo; finished files go through "How to deliver" at the end.

Rules: reference only this repo's own in-game art. Do not use, trace or import official Dragon Ball art, sprites or audio. All drawings are original to this project.

Validation (2026-12-04): every row below was checked in the running game (origin/main, desktop 1280x720 plus a phone sample, one Chromium). The "Checked in game" column shows the result: ✅ confirmed, ✏️ corrected (the row text was rewritten to match what the game really does). Rows the check found NOT to be an issue were removed (NP3 Dende; WD3 props; WD7 Namek zones; UI1 HUD; UI3 item icons; UI4 touch controls), as was ChiChi (she never appears: dropped from NP1 and UI2). New art findings were added as HR6, HR7, BS4, NP10, WD8, UI7. Things that are bugs or missing features, not drawings, are in "Not art: code fixes". Not fully verified: Namek boss clips were read from the renderer and atlas, not fought live; Dende's walk, the dummy hit wobble, a waterfall, Yemma's court, the gold/pink/death beams and the SSJ HUD badge were not captured. Frame counts are total frames (frames per direction times directions); tiles/elements for World and UI. Rows marked "optional" are counted at their optional size.

## How to upload art

Every prompt block ends with an `UPLOAD HERE:` line giving the exact folder and file names. Files always arrive first in `assets/incoming/<asset-id>/` (for example `assets/incoming/CS-E1/piccolo-shield.png` plus `manifest.json`); the line also names the folder the game uses for that character, where the file is moved after it is validated.

**Route A, simplest: send it to Claude.** Drop the PNGs in a chat message to Claude with the asset id (for example "CS-E1"). Claude puts them in the right folder, writes the manifest and handles the rest.

**Route B, through GitHub** (works in a phone browser):
1. Open github.com and sign in. Open the repository `omrilew/ki-fighter`.
2. Tap or click the `assets` folder, then `incoming`, then the asset-id folder (for example `CS-E1`). If the folder does not exist, use Add file, Create new file, type `assets/incoming/CS-E1/README.txt` as the name, add any text, and commit it first.
3. Choose Add file, then Upload files. On a phone: tap the "Add file" button (it may sit behind the three-dot menu), then "Upload files", then tap "choose your files" and pick the PNGs from Photos or Files.
4. Wait for the uploads to finish. In "Commit changes", write a short message and select "Create a new branch for this commit and start a pull request". Do not commit to `main`.
5. Tap Propose changes, then Create pull request. Tell Claude the id and the branch name.

**Rules for every file**
- PNG, RGBA, a genuinely transparent background (no white or magenta fringe), no gridlines, labels or padding.
- Exact cell size as stated in the block: 128x192 for fighters and NPCs, 256x320 for the Great Ape and moon ape (feet anchor (64,184) or (128,310)), 160x160 for portraits, 64x64 for tiles. Sheets are exactly columns x cell width by rows x cell height.
- One sheet per clip set (rows = directions in the order down, up, left, right; columns = frames), or individual frames named `<clip>-<dir>-<n>.png` (dir = down|up|left|right, n from 0), for example `punch-left-2.png`.
- File names follow the `UPLOAD HERE:` line. Do not rename, and do not overwrite files that already exist in the game.
- Manifest: copy the stub under "How to deliver" and fill it in, or just say "Claude writes it" and Claude will make `manifest.json` from your sheet layout.
- Only original drawings for this project. No official or ripped Dragon Ball art, sprites or audio.

Claude validates (dimensions, transparency, baselines), integrates, tests and sends desktop and phone screenshots before anything ships; nothing goes to `main` until you have seen the proof.

## Summary table

| ID | Area | Character / item | What is missing | Status | Affects | Frames | Checked in game (2026-12-04) |
|---|---|---|---|---|---|---|---|
| HR1 | Hero & common | Piccolo (playable) | punch, kick, Ki shot, charge, beam charge/release, hurt, dash; every action but walk is one held cast.webp cell | partial (static view, procedural motion) | 3 areas | 132 | ✏️ |
| HR2 | Hero & common | Gohan (playable) | multi-frame punch/kick/Ki/Masenko/hurt/KO/dash + per-frame anchors | partial (one cell per action; Masenko 2) | 5 areas | 116 | ✅ |
| HR3 | Hero & common | Earth enemies: bandit, thug, ninja, soldier, brute (original) | hand-drawn cycles and region palette swatches. Since hr3-cycles: idle 4, walk 6, telegraph 3, attack 4, hurt 2 per direction, cut-out from the approved art (`<kind>.webp`, manifest.earth) | partial (cut-out rig: head-on punches subtle, profile walk splits the boots, thug/soldier profile arms smudge) | 3 areas | 360 | ✏️ |
| HR4 | Hero & common | Saibaman | idle 4, walk 6, telegraph 2, hurt 2, KO 4. Since hr4-saibaman: idle 4, walk 6, telegraph 3, attack 4 (drawn claw strike), hurt 2, KO 5 per direction, cut-out from the approved art (`encounter-motion/saiyan-saibaman.webp`, manifest.saibaman, chest/head anchors) | partial (cut-out rig: profile arms ride the torso, head-on telegraph/attack leave faint claw smudges, KO is a rotate + shrivel, not redrawn) | 1 chapter | 72 | ✏️ |
| HR5 | Hero & common | Raditz, Nappa, Vegeta, Piccolo-spar bosses | recovery clip (they snap straight back to idle) | partial | 4 fights | 48 | ✅ |
| HR6 | Hero & common | Earth enemies + playable Piccolo | KO fall (enemies fade standing; Piccolo stays upright at HP 0) | partial: Earth enemies fall (PR #92); playable Piccolo still stays upright | 3 areas + 3 areas | 96 | ✅ |
| HR7 | Hero & common | Piccolo: turban in side and rear views | turban missing on every side/rear view (walk sheet, cast view, sparring boss); boss "up" row is a side view. HIGH PRIORITY identity fix | missing detail | playable, cast, boss | 44 | ✅ |
| CS-A1 | Cutscene cast | Raditz | carry, arm around Gohan | placeholder (recomposited) | 1 scene | 24 | ✅ |
| CS-A2 | Cutscene cast | Raditz | pinned/hit poses | missing | 1 scene | 9 | ✅ |
| CS-B1 | Cutscene cast | Goku | restraining grip | missing | 1 scene | 6 | ✅ |
| CS-B2 | Cutscene cast | Goku | arms-raised gather | placeholder (fallen pose) | 1 scene | 20 | ✅ |
| CS-C1 | Cutscene cast | Vegeta | leaping dodge | placeholder | 1 scene | 15 | ✅ |
| CS-C2 | Cutscene cast | Vegeta | Spirit Bomb hit | placeholder | 1 scene | 8 | ✅ |
| CS-C3 | Cutscene cast | Vegeta | finger-specific blast pose (atlas Ki pose reads fine today) | optional | 1 scene | 9 | ✏️ |
| CS-C4 | Cutscene cast | Vegeta | energy-ball throw | placeholder | 1 scene | 16 | ✅ |
| CS-D1 | Cutscene cast | Krillin | Spirit Bomb hold/throw + real idle | placeholder (static view) | 1 scene | 28 | ✅ |
| CS-E1 | Cutscene cast | Piccolo | shielding Gohan/Vegeta (side view, no turban) | placeholder | 1 scene | 20 | ✏️ |
| CS-E2 | Cutscene cast | Piccolo | two-finger charge (static side view, no turban) | placeholder | 1 scene | 12 | ✅ |
| CS-F1 | Cutscene cast | Great Ape | ape to Vegeta shrink in-betweens (replaces the fall) | partial (tail-cut clip exists) | 1 scene | 18 | ✏️ |
| CS-F2 | Cutscene cast | Great Ape | transformation in-betweens | placeholder (scaled roar) | 1 scene | 18 | ✅ |
| CS-G1 | Cutscene cast | Yajirobe | sword slash (one still; idle/walk are NP10) | placeholder | 1 scene | 10 | ✅ |
| CS-G2 | Cutscene cast | Nappa, Vegeta, Raditz (Goku optional) | pod/flight landings | placeholder (idle + lift) | 1 scene | 36 | ✏️ |
| CS-G3 | Cutscene cast | Kami | sprite (portrait is UI2) | missing | 1 scene | 18 | ✅ |
| CS-G4 | Cutscene cast | Bubbles | talk reaction (portrait is UI2) | missing | 1 scene | 15 | ✅ |
| CS-G5 | Cutscene cast | Ogre Guide | real atlas (portrait is UI2) | placeholder (flat vector) | 1 scene | 33 | ✅ |
| CS-G6 | Cutscene cast | Goku, Raditz, Gohan, Piccolo, Krillin, Vegeta, Nappa | real mouth/gesture talk frames (talk clip only used in kidnap) | placeholder | about 20 scenes | 84 | ✏️ |
| CS-H1 | Cutscene cast | Nail | injury poses (idle cel rotated 90 degrees) | placeholder | 1 scene | 12 | ✅ |
| CS-H2 | Cutscene cast | Porunga | animated pose set | partial (one illustration) | 2 scenes | 15 | ✅ |
| BS1 | Bosses | Frieza (1st form) | hand-drawn left profile for 5 mirrored cells (other bosses already complete) | optional | 1 chapter | 5 | ✏️ |
| BS2 | Bosses | Great Ape (gameplay) | distinct hurt and defeat | partial (hurt reads as idle, KO = fade) | 1 fight | 20 | ✏️ |
| BS3 | Bosses | Gohan Great Ape / moon | transformation in-betweens | partial (hard cut) | 1 scene | 5 | ✏️ |
| BS4 | Bosses | Gohan moon ape | toon redesign matching the Great Ape (today a realistic gorilla) | off-style | 1 scene | 5 | ✅ |
| NP1 | NPCs | Bulma, Roshi | drawn idle + talk, true left (ChiChi dropped: never appears) | partial (static view + bob) | 4 areas | 64 | ✏️ |
| NP2 | NPCs | Villagers x7 (original) | drawn idle + talk with a mouth | partial (packs repeat one pose) | Cedar Village + cities | 196 | ✅ |
| NP4 | NPCs | Nail | toon-proportion redraw (4 directions already exist) | partial | 1 scene | 16 | ✏️ |
| NP5 | NPCs | King Kai | grid sheet: idle, talk, hop | partial (single image) | 2 scenes | 36 | ✅ |
| NP6 | NPCs | King Yemma | grid sheet: idle, talk, stamp | partial (single image) | 1 scene | 10 | ✅ |
| NP7 | NPCs | Master Ren (original) | toon redesign (idle, talk, greet, walk) | legacy-pixel | 1 area | 68 | ✅ |
| NP8 | NPCs | Master Sora (original) | toon redraw of full clip set | legacy-pixel | 1 area | 108 | ✅ |
| NP9 | NPCs | Training dummy (original) | toon prop with hit/KO | placeholder (flat vector post) | 2 areas | 5 | ✅ |
| NP10 | NPCs | Yajirobe | idle, walk, beat poses | partial (one image for every beat) | 1 scene | 24 | ✅ |
| WD1 | World | Waste and rock ground (original) | outlined toon tiles (the other biomes are already toon) | weakest toon | some areas | 6 | ✏️ |
| WD2 | World | Bridges (original) | wood and stone bridges, only if bridges are wanted | optional (art never loaded) | 0 today | 2 | ✏️ |
| WD4 | World | Interior backdrops (original) | only if interiors are added (missing feature) | optional | 3 areas | 3 | ✏️ |
| WD5 | World | Dojo hall + courtyard (original) | optional toon repaint (renders fine) | optional | 2 areas | 2 | ✏️ |
| WD6 | World | Other World leftovers (original) | Kai tree outline, Yemma court floor, Snake Way edges | optional | 3 areas | 4 | ✏️ |
| WD8 | World | City paving: West City, Northgate, Sunport (original) | toon paving tiles (today pixel-edged grey blobs) | legacy-pixel | 3 cities | 6 | ✅ |
| UI2 | UI | Dialogue portraits (original except Kami/Saibaman/Ogre) | Ren, Sora, Kami, Bubbles, Ogre Guide, Saibaman, villagers x 3 expressions | missing (letter badge) | about 20 scenes | 21 | ✏️ |
| UI5 | UI | Map markers and quest icons (original) | small polish only | optional | minimap | 3 | ✏️ |
| UI6 | UI | Chapter card and save slots (original) | chapter-card frame, save slot frame | missing | menus | 2 | ✏️ |
| UI7 | UI | Goku preview render | toon render for title screen and Character menu | pixel-edged upscale | title + menu | 2 | ✅ |
| FX1 | Effects | Auras (original) | normal, SSJ gold, Kaioken x 8 | legacy-pixel, no outline | all fights | 24 | ✏️ |
| FX2 | Effects | Impacts and explosions (original) | small, medium, large x 8 | procedural | all fights | 24 | ✅ |
| FX3 | Effects | Spirit Bomb orb (original) | grow, hold, throw (today tiny) | procedural | 1 scene | 12 | ✅ |
| FX4 | Effects | Smoke, dust, scorch, debris (original) | puffs, scorch, rubble (dust is a few flecks) | procedural | many scenes | 16 | ✅ |
| FX5 | Effects | Great Ape roar and stomp (original) | shockwave ring, stomp dust | procedural | 1 fight + scene | 14 | ✅ |
| FX6 | Effects | Beam variants (original) | gold, pink, (death) body/tip/impact | partial | all beam scenes | 16 | ✏️ |
| FX7 | Effects | Namek wish light (original) | pillar, sky glow, sparkle | procedural | 3 scenes | 10 | ✅ |

| Category | Assets | Frames/tiles |
|---|---|---|
| Hero & common | 7 | 868 |
| Cutscene cast | 21 | 426 |
| Bosses | 4 | 35 |
| NPCs | 9 | 527 |
| World | 6 | 23 |
| UI | 4 | 28 |
| Effects | 7 | 116 |
| **Total** | **58** | **2023** |

Status words: **missing** (nothing in game), **partial** (real art but incomplete clips or procedural motion), **legacy-pixel** (old pixel style), **placeholder** (stand-in or vector), **optional** (works today; draw only if wanted).

## Shared style header (paste before every request)

```
STYLE: chunky cartoon / toon, like a polished casual mobile game. Top-down 3/4 camera.
Rounded chunky proportions (head about 1/3 of body height). Bold dark outlines of
consistent weight (about 3 px at a 128 px wide cell). Bright saturated colours. Soft cel
shading: ONE base tone, ONE shadow tone, ONE highlight, light from the TOP-LEFT, plus a
soft ambient-occlusion shadow under the feet. No photographic texture, no noisy gradients,
no pixel-art dithering.
IDENTITY: match the attached in-game character art EXACTLY (face, hair, outfit, colours,
silhouette, proportions, build). Do not redesign. Every frame must read as the same
character at gameplay size, next to the attached references.
FILE: PNG RGBA, genuinely transparent background (no magenta/white fringe, no gridlines,
labels or padding). One uniform grid; each frame in a 128x192 cell unless the entry says
otherwise (bosses / Great Ape: 256x320). Feet on the same baseline and the same character
centre in every frame (feet anchor 64,184 in a 128x192 cell). Keep hands, hair and weapons
inside the cell. Do NOT scale the character to make a pose fit.
NO EFFECTS BAKED IN: no beams, auras, orbs, impact bursts, speed lines or smoke. Those are
separate assets. A held object that is part of the pose (a sword, a carried body) is fine.
ANIMATION: distinct hand-drawn frames, not one pose repeated. Real joints, foreshortening,
overlapping cloth and armour seams.
```

For world, UI and effect entries use the same STYLE paragraph and the same transparent PNG rule, but ignore the character cell and identity lines (each entry gives its own size).

Reference files, by character (attach the ones each entry names):

| Character | Attach |
|---|---|
| Goku (base / Super Saiyan) | `assets/goku-toon/goku-idle.png`, `goku-walk.png`, `goku-punch.png`, `goku-hurt.png`, `goku-charge.png`, `goku-beamcharge.png`, `goku-ssj-idle.png`, `assets/cast-toon/cast.webp`; grid in `assets/goku-toon/manifest.js` |
| Raditz | `assets/cast-toon/raditz-motion.webp`, `raditz-ssj-motion.webp`, `raditz-carry.webp`, `cast.webp`, `assets/campaign-cast/raditz/raditz-atlas.png` |
| Gohan | `assets/cast-toon/gohan-idle.png`, `gohan-walk.png`, `gohan-fly.png`, `gohan-actions.webp` + `gohan-actions.json`, `assets/gohan-great-ape/moon-poses.webp` |
| Piccolo, Krillin, Bulma, Roshi | `assets/cast-toon/cast.webp` (static views; map in `assets/cast-toon/manifest.js`), `assets/npc-walks/piccolo.png`; use `goku-idle.png` for line weight |
| Vegeta, Nappa | `assets/saiyan-bosses/vegeta-toon.webp`, `nappa-toon.webp`, `toon-manifest.json`, `vegeta-idle.png`, `vegeta-hurt.png`, `vegeta-ko.png`, `vegeta-guard.png`, `assets/encounter-motion/saiyan-vegeta.webp` |
| Saibaman, Great Ape, Yajirobe | `assets/saiyan-bosses/saibaman.webp` + `saibaman.json`, `great-ape.webp` + `great-ape.json` (cell 256x320, feet 128,310), `yajirobe.webp` + `yajirobe.json` |
| Earth enemies | `assets/encounter-motion/hooded-raider.webp`, `mohawk-brawler.webp`, `blue-wolf.webp`, `bandit.webp`, `brute.webp` (HR3 cut-out cycles), `assets/encounter-motion/manifest.js` |
| Bosses / Ginyu / Frieza | `assets/encounter-motion/frieza-first.webp`, `frieza-second.webp`, `ginyu-guldo.webp`, `ginyu-recoome.webp`, `ginyu-captain.webp`, `frieza-zarbon.webp`, and the matching `.js` manifests |
| Frieza Force | `assets/frieza-force/manifest.json` and any species folder (e.g. `assets/frieza-force/appule/`) |
| Namek cast | `assets/namek-elder/nail.png`, `guru.png`, `assets/namek-village/dende-idle.png`, `dende-talk.png`, `dende.json`, `assets/namek-wishes/porunga.png`, `porunga-portrait.png`, `assets/namek-scout/*` |
| Other World | `assets/otherworld/bubbles.webp`, `bubbles-run.png`, `bubbles-run.json`, `king-kai.webp`, `king-yemma.webp` |
| Villagers, mentors | `assets/npc-walks/*.png` + `manifest.json`, `assets/mentor.webp` (legacy), `assets/campaign-cast/master-sora/master-sora.png` (legacy) |
| World | `assets/buildings-toon/*.webp` + `manifest.js` (the approved toon scenery benchmark), `assets/namek-scenery/*.webp`, `assets/terrain/*.png`, `assets/world-props.webp`, `assets/forest-detail.webp`, `assets/ground-textures.png`, `assets/scenery-atlas.webp` |
| UI and items | `assets/ki-fighter-art-library/master-art-pack/20_items_ui/*` (dragon balls, scouter), a screenshot of the current HUD, `docs/items-and-dojo-quest.md` (item list) |
| Effects | `assets/hero-animation/` (charge aura layer), `assets/beam-body.webp`, `beam-plasma.webp`, `assets/hero-approved-effects.webp`, `assets/ki-actions.webp`, `assets/charge-ssj-matched-24.png` |

Per-entry fields: scene or area, pose, directions, frames and timing, cell, anchors, references, acceptance. Direction order is always **down, up, left, right** (one row per direction), unless an entry says otherwise.

---

# Part 1. Hero and common enemies

### HR1. Piccolo, playable combat set  (status: partial: one held cast.webp cell with transforms)
```
[paste Shared style header]
ASSET: Piccolo's full playable clip set as real animated sheets. In game today every action
except walk draws ONE static cast.webp cell with procedural lean/flash/tip-over. (KO is HR6;
the turban fix on the existing walk and cast views is HR7.) Walk exists
(npc-walks/piccolo.png, 6f x 4); keep its pose and timing.
CLIPS (frames per direction): idle 4, run/dash 4, punch 4, kick 4, Ki shot 3, Ki charge 4,
Special Beam Cannon two-finger charge 4, beam release 4, hurt 2 = 33 x 4 directions = 132.
Piccolo keeps his turban, cape, antennae and armour seams in EVERY direction, including the
side and rear views (the in-game side/rear views lost the turban: identity bug, see HR7).
GRID: 128x192, one sheet per clip, rows down/up/left/right. Left drawn separately (cape
and turban are asymmetric in 3/4).
ANCHORS per frame: feet, centre, left hand, right hand, fingertips (beam muzzle).
FPS: idle 5 loop, run 12 loop, punch/kick 14, Ki 12, charge 8 loop, beam 10, hurt 10.
REFERENCES: cast.webp (piccolo front view for the turban), npc-walks/piccolo.png, goku-toon
sheets for grid/timing.
ACCEPT: next to Goku at gameplay size: same outline weight, head-third proportions; no
legacy pixel; feet baseline stable; turban visible in all four directions.
UPLOAD HERE: assets/incoming/HR1/piccolo-<clip>.png (one per clip: idle, run, punch, kick, ki, charge, beamcharge, beamrelease, hurt) + manifest.json (final home after integration: assets/cast-toon/)
```

### HR2. Gohan, playable multi-frame actions  (status: partial)
```
[paste Shared style header]
ASSET: replace Gohan's one-pose-each actions (gohan-actions.webp) with real clips.
CLIPS (frames per direction): punch 4, kick 4, Ki shot 3, Masenko gather 4, Masenko release
4, hurt 2, KO 4, dash 4. 29 frames x 4. Idle/walk/fly already exist; keep.
GRID: 128x192, rows down/up/left/right, one sheet per clip.
ANCHORS per frame: feet, centre, both hands, and for Masenko the muzzle (between the
hands on release, per frame).
FPS: attacks 14, gather 8, release 10, hurt 10, KO 8, dash 12.
REFERENCES: gohan-idle.png, gohan-walk.png, gohan-actions.webp + gohan-actions.json.
ACCEPT: Gohan stays the smaller chunky kid next to Goku; muzzle anchor on the hands for
every release frame.
UPLOAD HERE: assets/incoming/HR2/gohan-<clip>.png (punch, kick, ki, masenko-gather, masenko-release, hurt, ko, dash) + manifest.json (final home after integration: assets/cast-toon/)
```

### HR3. Earth enemy pack: bandit, thug, ninja, soldier, brute  (status: partial: cut-out cycles in game, hand-drawn frames still wanted)

In game since branch `hr3-cycles`: `scripts/earth_rig.py` (called by build-encounter-motion.py) cuts each
enemy's approved 21_npc idle art into legs, torso, head and arms and poses them: idle 4, walk 6,
telegraph 3, attack 4, hurt 2 in all four directions (no mirroring), 128x192 cells, feet on y=180.
Sheets: `assets/encounter-motion/<kind>.webp`; clips, fps, loop and per-frame feet, centre,
leftHand, rightHand and muzzle anchors in `manifest.earth`. Drawn by `KiEncounterSprites.draw`
(routed from `KiLibrarySprites.drawEnemy`); the old 21_npc/22_npc_combat enemy sheets and
`<kind>-telegraph.webp` are no longer drawn. Test: tests/enemy-cycles-e2e.cjs.
Still weak, so still partial: the frames are re-posed cut-outs, not redrawn. Head-on punches read
only as a small fist push; profile walks split one boot drawing in two; thug and soldier profile
arms leave smudged paint where the arm moved; rear views change little. Region variants still use
the runtime hue filter. The brief below stays open for hand-drawn frames and palette swatches.
```
[paste Shared style header]
ASSET: five enemy sheets with drawn cycles. Today idle, walk, telegraph, attack and hurt are
the SAME front pose with slight squash, plus runtime hue-shifted variants. (The KO fall is HR6.)
KEEP THE IN-GAME DESIGNS (validated in game 2026-12-04): bandit = red bandana; thug = white
helmet + orange suit; ninja = hood + scarf; soldier = white helmet + armour; brute = mohawk.
Ignore any older description of them. These are original (non-Dragon Ball) designs.
CLIPS (frames per direction, per enemy): idle 4, walk 6, telegraph 3 (2 minimum), attack 4,
hurt 2 = 19 (18 with the 2-frame telegraph minimum). 5 enemies x 18 x 4 directions = 360
minimum (380 with 3-frame telegraphs).
Each enemy keeps its OWN silhouette and costume. Do not recolour one body. Provide a second
palette swatch per enemy for the region variants instead of a runtime hue filter.
GRID 128x192. ANCHORS: feet, centre, weapon hand.
REFERENCES: encounter-motion/hooded-raider.webp, mohawk-brawler.webp, blue-wolf.webp
(the approved toon enemy benchmark), encounter-motion/bandit.webp, brute.webp (current cut-out cycles).
ACCEPT: five distinct silhouettes at gameplay size; each cycle reads without the
procedural wobble.
UPLOAD HERE: assets/incoming/HR3/<enemy>-<clip>.png, enemy = bandit|thug|ninja|soldier|brute + manifest.json (final home after integration: assets/encounter-motion/)
```

### HR4. Saibaman  (status: partial: cut-out cycles in game (scripts/saibaman_rig.py), hand-drawn frames still wanted)
```
[paste Shared style header]
ASSET: Saibaman full set. Today idle is one frame, walk 2 frames, the telegraph reuses idle,
hurt is a 0.15 rad tilt and KO is rotate + fade.
CLIPS per direction: idle 4, walk 6 (hunched scuttle), telegraph 2 (crouch and swell, so the
player can read the attack), hurt 2, KO 4 (shrivels, falls) = 18 x 4 directions = 72.
CELL 128x192. ANCHORS: feet, centre, head (mark the chest: the Saibaman is explosive).
REFERENCES: saiyan-bosses/saibaman.webp + saibaman.json.
ACCEPT: keeps the green-skin, small, wide-eyed design; no dither.
UPLOAD HERE: assets/incoming/HR4/saibaman-<clip>.png (idle, walk, telegraph, hurt, ko) + manifest.json (final home after integration: assets/saiyan-bosses/)
```

### HR5. Boss recovery clips: Raditz, Nappa, Vegeta, Piccolo (sparring)  (status: partial)
```
[paste Shared style header]
ASSET: a "recovery" clip (today all four bosses snap straight back to idle after the attack) (3 frames per direction, 6 fps, no loop) for each: the beat after
an attack where the boss is open (arm still extended, weight forward, shaking off).
DIRECTIONS: down, up, left, right. CELL 128x192. ANCHORS: feet, centre, hands.
REFERENCES: encounter-motion/saiyan-nappa.webp, saiyan-vegeta.webp, raditz and Piccolo
rows in encounter-motion/manifest.js, vegeta-toon.webp.
The Piccolo sparring boss's missing rear row and missing turban are HR7.
ACCEPT: frame 0 continues the last attack frame; frame 2 blends into idle frame 0.
UPLOAD HERE: assets/incoming/HR5/<boss>-recovery.png, boss = raditz|nappa|vegeta|piccolo + manifest.json (final home after integration: assets/encounter-motion/)
```

### HR6. KO fall: Earth enemies and playable Piccolo  (status: missing: enemies fade out standing, playable Piccolo stays upright at HP 0)
```
[paste Shared style header]
ASSET: a real knockdown/KO fall. Today bandit, thug, ninja, soldier and brute "KO" by
fading while standing, and playable Piccolo does not fall at all at HP 0.
CLIP per character: KO 4 (stagger, buckle, fall, lie still; last frame HELD, no fade).
5 enemies + Piccolo = 6 characters x 4 frames x 4 directions = 96.
GRID 128x192, rows down/up/left/right, 8 fps, no loop. Body stays inside the cell; do not
enlarge. ANCHORS: feet, centre, head.
REFERENCES: goku-toon/goku-hurt.png and the Goku KO frames for the fall shape, the HR3 enemy
designs, cast.webp (piccolo; keep the turban while lying down).
ACCEPT: last frame is a readable lying pose; no standing fade; same outline and costume as
the idle sheet.
UPLOAD HERE: assets/incoming/HR6/<character>-ko.png, character = bandit|thug|ninja|soldier|brute|piccolo + manifest.json (final home after integration: assets/encounter-motion/ (enemies), assets/cast-toon/ (Piccolo))
```

### HR7. Piccolo turban fix: side and rear views (identity bug)  (status: missing detail: turban absent in every side/rear view. HIGH PRIORITY)  (playable, cast, sparring boss)
```
[paste Shared style header]
ASSET: restore Piccolo's turban (and cape and antennae detail) on EVERY side and rear view.
AGENTS.md section 1: one identity in every frame; today it is broken.
WHERE IT IS MISSING (validated in game 2026-12-04):
 1. playable walk sheet npc-walks/piccolo.png: up, left, right rows (3 rows x 6 = 18)
 2. cast.webp piccolo static views: the right view (used by playable idle/attacks, finisher,
    shield, gohan-moon) plus up and left = 3 frames
 3. sparring boss atlas (story-piccolo): left and right rows redrawn with the turban, and the
    "up" row is currently a SIDE profile, so draw a true back view. 23 frames in all.
Frames: 18 + 3 + 23 = 44. Keep each existing pose, timing and feet baseline; only head,
turban, cape and back detail change. Deliver replacement sheets, not new clips.
GRID/CELL: same as each existing sheet (128x192). ANCHORS unchanged.
REFERENCES: cast.webp (piccolo front view, the approved face and turban), npc-walks/piccolo.png
(its down row is correct), goku-toon sheets for outline weight.
ACCEPT: turban visible and the same shape in down, up, left and right at gameplay size; the
rear view shows the back of the turban and cape, not a side profile.
UPLOAD HERE: assets/incoming/HR7/piccolo-walk.png (replacement), piccolo-cast-views.png, story-piccolo-fixed.png + manifest.json (final home after integration: assets/npc-walks/, assets/cast-toon/, assets/encounter-motion/)
```

---

# Part 2. Main cast in cutscenes

Source: `docs/CUTSCENES.md` row ids shown in each block.

### CS-A1. Raditz carry with an arm around Gohan  (status: placeholder)  (kidnap)
```
[paste Shared style header]
ASSET: Raditz carrying Gohan, hand-drawn (replaces a recomposited stand-in).
POSE: Raditz stands wide, one forearm clamped AROUND Gohan's torso, Gohan tucked sideways
at his hip, legs dangling, arms limp or flailing, frightened face when visible. Both drawn
as one finished piece with correct overlaps; Gohan is NOT hidden in the back view.
CLIPS: "hold" (4 frames, 5 fps loop) and "fly" (2 frames, 4 fps loop).
DIRECTIONS: down, up, left, right. GRID 6 columns x 4 rows, 128x192.
ANCHORS per frame: feet (64,180), centre, Raditz both hands, Gohan head.
REFERENCES: raditz-motion.webp, raditz-carry.webp (stand-in; shows grid), gohan-idle.png,
gohan-fly.png, kidnap-cast.json.
ACCEPT: arm clearly around Gohan in all 4 directions; same grid as kidnap-cast.json.
UPLOAD HERE: assets/incoming/CS-A1/raditz-carry.png + manifest.json (final home after integration: assets/cast-toon/)
```

### CS-A2. Raditz pinned and hit  (status: missing)  (finisher)
```
[paste Shared style header]
POSE: held from behind, arms pulled back, strained 1; taking the beam hit, arched, hair
whipped back 1 (side-lit, cooler shadow tone); collapsing onto one knee 1.
DIRECTIONS: left, right, down. 3 frames; hold 1.0/0.25/0.6 s; no loop. CELL 128x192.
ANCHORS: feet, centre, both hands, chest (impact). REFERENCES: raditz-motion.webp, cast.webp.
UPLOAD HERE: assets/incoming/CS-A2/raditz-pinned.png + manifest.json (final home after integration: assets/cast-toon/)
```

### CS-B1. Goku restraining grip  (status: missing)  (finisher)
```
[paste Shared style header]
POSE: Goku low and braced, both arms wrapped forward around a gap at chest height (the Raditz
sprite is separate), strained face, feet wide. grab 1, strain A/B 2.
DIRECTIONS: left, right. 3 frames, 6 fps, strain loops. CELL 128x192.
ANCHORS: feet, centre, both hands (they meet Raditz's chest).
REFERENCES: goku-idle.png, goku-punch.png, goku-hurt.png. ACCEPT: hands land on the chest
anchor shared with CS-A2.
UPLOAD HERE: assets/incoming/CS-B1/goku-grip.png + manifest.json (final home after integration: assets/goku-toon/)
```

### CS-B2. Goku raising his arms to gather energy  (status: placeholder)  (saiyan-beats)
```
[paste Shared style header]
ASSET: Goku arms raised, palms up. POSE: kneel 1, rise 2, arms-up hold A/B 2, face tilted up,
eyes shut, effort in the face.
DIRECTIONS: down, up, left, right. 5 frames, 6 fps, hold loops. CELL 128x192.
ANCHORS: feet, centre, both hands. REFERENCES: goku-idle.png, goku-charge.png,
goku-hurt.png, goku-beamcharge.png. ACCEPT: hands clearly above head; no energy drawn.
UPLOAD HERE: assets/incoming/CS-B2/goku-gather.png + manifest.json (final home after integration: assets/goku-toon/)
```

### CS-C1. Vegeta leaping dodge  (status: placeholder)  (saiyan-beats)
```
[paste Shared style header]
POSE: crouch 1, take-off stretched 1, airborne tuck A/B 2, landing 1. Alert smirk.
DIRECTIONS: left, right, down. 5 frames, 10 fps, no loop. CELL 128x192.
ANCHORS: feet (grounded frames), centre every frame, both hands; airborne frames carry a
separate jump-height offset.
REFERENCES: vegeta-toon.webp, toon-manifest.json, vegeta-guard.png.
ACCEPT: same grid and baseline as vegeta-toon.webp.
UPLOAD HERE: assets/incoming/CS-C1/vegeta-dodge.png + manifest.json (final home after integration: assets/saiyan-bosses/)
```

### CS-C2. Vegeta hit by the Spirit Bomb  (status: placeholder)  (saiyan-beats)
```
[paste Shared style header]
POSE: brace, arms crossed 1; pushed back, arched, yelling 2; knocked down, torn scorched
armour, dizzy 1. No energy or smoke drawn.
DIRECTIONS: left, right. 4 frames; hold 0.4/0.2/0.2/1.0 s; no loop. CELL 128x192.
ANCHORS: feet, centre, chest (impact), head. REFERENCES: vegeta-toon.webp, vegeta-hurt.png,
vegeta-ko.png. ACCEPT: ends on the existing KO pose so the cut is invisible.
UPLOAD HERE: assets/incoming/CS-C2/vegeta-spiritbomb-hit.png + manifest.json (final home after integration: assets/saiyan-bosses/)
```

### CS-C3. Vegeta finger blast  (status: placeholder)  (saiyan-beats)
```
[paste Shared style header]
OPTIONAL: in game Vegeta already uses the atlas Ki/attack pose (arm out, palm) and it reads
as the blast; only the finger-specific pose is missing.
POSE: arm extended, index finger out, other arm back, torso twisted, cold stare. Aim 1, fire
recoil 1, hold 1. DIRECTIONS: left, right, down. 3 frames, 8 fps. CELL 128x192.
ANCHORS: feet, centre, FINGERTIP as muzzle, other hand.
REFERENCES: vegeta-toon.webp, toon-manifest.json. ACCEPT: muzzle anchor on every frame.
UPLOAD HERE: assets/incoming/CS-C3/vegeta-finger.png + manifest.json (final home after integration: assets/saiyan-bosses/)
```

### CS-C4. Vegeta energy-ball throw  (status: placeholder)  (saiyan-beats)
```
[paste Shared style header]
POSE: palm up 1, lifts and throws overhead 2, follow-through grin 1. No ball drawn.
DIRECTIONS: down, up, left, right. 4 frames, 10 fps. CELL 128x192.
ANCHORS: feet, centre, throwing hand (ball spawn), other hand.
REFERENCES: vegeta-toon.webp, toon-manifest.json.
UPLOAD HERE: assets/incoming/CS-C4/vegeta-throw.png + manifest.json (final home after integration: assets/saiyan-bosses/)
```

### CS-D1. Krillin holding and throwing the Spirit Bomb  (status: placeholder)  (saiyan-beats)
```
[paste Shared style header]
ASSET: Krillin, both arms raised holding a heavy invisible orb, then throwing it. Also a real
idle (he has only static views).
POSE: idle 2, arms-up hold A/B 2 (strained, sweat), wind-up 1, throw 2.
DIRECTIONS: down, up, left, right. 7 frames; 5 fps idle/hold (loop), 12 fps throw. CELL
128x192; Krillin stays shorter: do not enlarge.
ANCHORS: feet, centre, both hands (orb overhead), release point.
REFERENCES: cast.webp (krillin), goku-idle.png. ACCEPT: shorter than Goku and Gohan next to
cast.webp.
UPLOAD HERE: assets/incoming/CS-D1/krillin-spiritbomb.png + manifest.json (final home after integration: assets/cast-toon/)
```

### CS-E1. Piccolo shielding with arms spread  (status: placeholder (side view, no turban, steps in, takes the blast, tips over))  (saiyan-beats)
```
[paste Shared style header]
ASSET: Piccolo planted with both arms spread wide, cape flared, facing a threat. Validated in
game: this is ONE scene (the saiyan-beats shield beat); Piccolo is not in namek-frieza-second.
POSE: step in (1), arms spread (2 hold), brace under hit (1, cape whipped), recover (1).
DIRECTIONS: down, up, left, right. 5 frames x 4 = 20; hold loops 5 fps, others 10 fps.
CELL 128x192. ANCHORS: feet, centre, left hand, right hand, head. REFERENCES: cast.webp
(piccolo). Turban visible in every direction (HR7).
ACCEPT: arms span the cell; cape and turban match cast.webp; feet stable.
UPLOAD HERE: assets/incoming/CS-E1/piccolo-shield.png + manifest.json (final home after integration: assets/cast-toon/)
```

### CS-E2. Piccolo two-finger charge  (status: placeholder)  (finisher)
```
[paste Shared style header]
POSE: raise 1, fingers to forehead hold A/B 2 (slight sway), thrust forward 1.
DIRECTIONS: left, right, down. 4 frames; hold loops 4 fps, thrust 12 fps. CELL 128x192.
ANCHORS: feet, centre, fingertips (muzzle), other hand. No beam baked in.
REFERENCES: cast.webp (piccolo), goku-beamcharge.png.
The current static side view has no turban: keep it on every frame (HR7).
UPLOAD HERE: assets/incoming/CS-E2/piccolo-twofinger.png + manifest.json (final home after integration: assets/cast-toon/)
```

### CS-F1. Great Ape shrinks back to Vegeta (replaces the fall)  (status: partial: tail-cut clip exists, no shrink in-betweens)  (saiyan-beats)
```
[paste Shared style header; cell override 256x320, feet (128,310)]
ASSET: in-betweens for the ape shrinking back into Vegeta after the tail is cut. great-ape.json
already has a 6f x4 "tail-cut" clip that plays while the ape reverts to Vegeta; NO fall is
wanted (this row replaces "fall after tail cut"; a distinct ape hurt/defeat is BS2).
POSE: tail-cut hit 1 (reuse), shrinking steps 3 (full ape, two thirds, Vegeta-sized in torn
ape-skin), Vegeta crouched in torn armour 1, Vegeta rises 1. Each step at its own true size
inside the cell; do not scale one sprite. The head must be inside the cell on every frame.
DIRECTIONS: left, right, down. 6 frames x 3 = 18, 6 fps, no loop. CELL 256x320, feet
(128,310). ANCHORS: feet, centre, head.
REFERENCES: great-ape.webp + great-ape.json, vegeta-toon.webp, toon-manifest.json.
ACCEPT: first step matches the ape tail-cut last frame; last step matches Vegeta idle.
UPLOAD HERE: assets/incoming/CS-F1/great-ape-shrink.png + manifest.json (final home after integration: assets/saiyan-bosses/)
```

### CS-F2. Great Ape transformation in-betweens  (status: placeholder)  (saiyan-beats)
```
[paste Shared style header; cell 256x320, feet (128,310)]
ASSET: Vegeta growing into the Great Ape, 6 steps: 0 Vegeta at his own size, 1 swelling, 2
clothes tearing, 3 half-ape crouch, 4 almost full, 5 full-ape roar start. Each at its own
true size inside the cell; do not scale one sprite.
DIRECTIONS: down, left, right. 6 frames, 5 fps, no loop. ANCHORS: feet, centre, head.
REFERENCES: vegeta-toon.webp, great-ape.webp + great-ape.json.
ACCEPT: step 0 matches vegeta idle; step 5 matches the ape roar frame 0.
UPLOAD HERE: assets/incoming/CS-F2/great-ape-transform.png + manifest.json (final home after integration: assets/saiyan-bosses/)
```

### CS-G1. Yajirobe sword slash  (status: placeholder)  (saiyan-beats)
```
[paste Shared style header]
NOTE: the one slash still is also used while he stands and walks with Raditz; idle and
walk are NP10.
POSE: draw back 1, diagonal slash 2, follow-through 1, recover 1; sword inside the cell.
DIRECTIONS: left, right (drawn separately). 5 frames, 12 fps, no loop. CELL 128x192.
ANCHORS: feet, centre, hands, sword tip. REFERENCES: yajirobe.webp + yajirobe.json.
UPLOAD HERE: assets/incoming/CS-G1/yajirobe-slash.png + manifest.json (final home after integration: assets/saiyan-bosses/)
```

### CS-G2. Pod and flight landings: Nappa, Vegeta, Raditz (Goku optional)  (status: placeholder (idle + lift, no pods))  (saiyan-beats)
```
[paste Shared style header]
NAPPA / VEGETA: out of a crash-landed pod: crouch drop 1, stand tall arms folded 1, look
around 1 (+1 spare). RADITZ: flight landing: descend feet-first 2, knee-bend land 1, rise to
idle 1. GOKU (optional; he already uses the real 4f fly sheet): same landing as Raditz.
DIRECTIONS: down, left, right. 4 frames x 3 characters x 3 directions = 36 (Goku optional +12),
8 fps, no loop. CELL 128x192. ANCHORS: feet, centre. OPTIONAL PROP (own PNG, 192x192): crashed
open Saiyan pod, 3/4 view.
REFERENCES: vegeta-toon.webp, nappa-toon.webp, goku-fly.png, raditz-motion.webp.
UPLOAD HERE: assets/incoming/CS-G2/<character>-landing.png, character = nappa|vegeta|raditz + manifest.json (final home after integration: assets/saiyan-bosses/)
```

### CS-G3. Kami (sprite; portrait is UI2)  (status: missing: line plays with no sprite or portrait)  (afterlife)
```
[paste Shared style header]
ASSET: Kami, currently voice-only. Original design: tall elderly green guardian, white robe,
long staff, calm face, antennae. Do NOT copy official art.
DELIVER: sprite idle 4 frames (4 fps loop) and talk 2 frames (5 fps loop), down/left/right,
128x192, floats slightly = 18 frames. The dialogue portrait is in UI2. ANCHORS: feet, centre, head.
REFERENCES: king-yemma.webp, king-kai.webp, cast.webp (Piccolo, shared species).
ACCEPT: sits beside King Yemma at the same scale.
UPLOAD HERE: assets/incoming/CS-G3/kami.png + manifest.json (final home after integration: assets/otherworld/)
```

### CS-G4. Bubbles talk reaction  (status: missing)  (kingkai-meet)
```
[paste Shared style header]
POSE: talk A/B 2 (mouth, head tilt), startled hop-back 1, laugh 2.
DIRECTIONS: left, right, down. 5 frames, 6 fps talk loop. The portrait is in UI2. CELL: bubbles-run.json's declared
cell. ANCHORS: feet, centre, head. REFERENCES: bubbles.webp, bubbles-run.png,
bubbles-run.json, king-kai.webp.
UPLOAD HERE: assets/incoming/CS-G4/bubbles-talk.png + manifest.json (final home after integration: assets/otherworld/)
```

### CS-G5. Ogre Guide (sprite; portrait is UI2)  (status: placeholder: flat vector canvas art, thin line, off-style)  (afterlife)
```
[paste Shared style header]
ASSET: the Ogre Guide as a real atlas (today flat procedural canvas art). KEEP the current
design: teal skin, cream horns, tusks, lantern pole (see the ogre draw in otherworld.js).
CLIPS: idle 4 (5 fps), walk 6 x 4 directions (8 fps), talk 2 (6 fps), bow 3. The portrait is
in UI2. CELL 128x192. ANCHORS: feet, centre, lantern, head.
REFERENCES: king-yemma.webp, king-kai.webp, bubbles.webp, a screenshot of the current ogre.
ACCEPT: lantern pole inside the cell; outline and shading match king-yemma.webp.
UPLOAD HERE: assets/incoming/CS-G5/ogre-guide.png + manifest.json (final home after integration: assets/otherworld/)
```

### CS-G6. Real talk frames for the main cast  (status: placeholder)  (about 20 scenes: kidnap, finisher, saiyan-beats, afterlife, kingkai-meet and every Namek dialogue scene)
```
[paste Shared style header]
ASSET: real talk clips. In game the talk clip (idle + bob) plays ONLY in the kidnap scene;
every other scene keeps the speaker in plain idle (wiring is a code fix, see "Not art"). The current talk sheets (assets/cast-toon/talk.webp) equal idle and
only bob. Draw mouth and gesture frames for Goku, Raditz, Gohan, Piccolo, Krillin, Vegeta,
Nappa.
PER CHARACTER: talk A (mouth open, small gesture), talk B (mouth mid, hand gesture), talk C
(mouth closed, head tilt), emphasis (mouth wide, arm out). 4 frames, 6 fps, loop A-B-C,
emphasis on cue. DIRECTIONS: down, left, right. CELL 128x192 (Vegeta/Nappa follow
toon-manifest.json). ANCHORS: feet, centre, head.
REFERENCES: talk.webp, kidnap-cast.json, each character's idle sheet from the table.
ACCEPT: body, outfit and baseline identical to idle; only mouth, eyes, head and arms change.
UPLOAD HERE: assets/incoming/CS-G6/<character>-talk.png, one per character + manifest.json (final home after integration: assets/cast-toon/)
```

### CS-H1. Nail injury pose  (status: placeholder)  (namek-nail)
```
[paste Shared style header]
POSE: kneeling, hand to the wound, breathing hard 2 (3 fps loop); slumped, fading 2 (no loop).
DIRECTIONS: left, right, down. CELL: nail.png's cell. ANCHORS: feet, centre, head, wound.
REFERENCES: namek-elder/nail.png, guru.png, cast.webp.
UPLOAD HERE: assets/incoming/CS-H1/nail-injured.png + manifest.json (final home after integration: assets/namek-elder/)
```

### CS-H2. Porunga animation set  (status: partial)  (namek-wishes, namek-homecoming)
```
[paste Shared style header]
ASSET: Porunga as a multi-pose set (today one illustration with procedural motion).
POSE: rise 3, idle sway 3 (loop), jaw open speaking 2 (loop), eyes flash (glow-free) 1,
sink and fade 3. Portrait: 3 expressions in the style of porunga-portrait.png.
DIRECTIONS: front. CELL: match porunga.png size, declare it in the manifest. One shared base
baseline for rise and sink. No sky or energy baked in.
REFERENCES: namek-wishes/porunga.png, porunga-portrait.png, manifest.json.
UPLOAD HERE: assets/incoming/CS-H2/porunga-set.png + manifest.json (final home after integration: assets/namek-wishes/)
```

---

# Part 3. Bosses

### BS1. Frieza (1st form) hand-drawn left profile  (status: optional: 5 of 23 left-row cells are mirrored)
```
[paste Shared style header]
Validated in game 2026-12-04: Frieza 1st, Recoome, Burter, Jeice, Ginyu, Zarbon and the Zarbon
beast ALREADY have recovery clips and real rear views. Only Frieza's 1st form left row is
partly mirrored (5 of 23 cells, to keep the tail on one side). Draw those 5 cells by hand ONLY
if the owner does not accept the tail swap (AGENTS section 3 allows mirroring when the result
is correct).
CELL 128x192. ANCHORS: feet, centre, hands.
REFERENCES: encounter-motion/frieza-first.webp + frieza-first.js.
ACCEPT: tail on the correct side; same face and colours.
UPLOAD HERE: assets/incoming/BS1/frieza-first-left.png + manifest.json (final home after integration: assets/encounter-motion/)
```

### BS2. Great Ape distinct hurt and defeat  (status: partial: hurt cells read as idle, KO is a fade of hurt)
```
[paste Shared style header; cell override 256x320, feet (128,310)]
great-ape.json already has idle 4, walk 6, roar 4, swipe 6, tail-cut 6 and hurt 2 in 4
directions, but the hurt cells look like idle and the defeat is a fade of hurt. (Stomp and
tail swat are new MOVES, not missing art: draw them only if the owner adds them to the fight.)
CLIPS: hurt 2 (head snaps back, arms flail), defeat 3 (stagger, kneel, slump; last frame held)
= 5 x 4 directions = 20. FPS: hurt 10, defeat 6 no loop. ANCHORS: feet, centre, head, both
fists, tail tip.
REFERENCES: great-ape.webp + great-ape.json. ACCEPT: hurt is clearly different from idle at
gameplay size; same body and 3.1x Goku scale; head never cropped.
UPLOAD HERE: assets/incoming/BS2/great-ape-hurt-defeat.png + manifest.json (final home after integration: assets/saiyan-bosses/)
```

### BS3. Gohan moon transformation in-betweens  (status: partial: hard cut from Gohan to the ape)  (gohan-moon)
```
[paste Shared style header; cell override 256x320, feet (128,310)]
Today gohan-moon cuts hard from Gohan to a single 512x512 ape image
(assets/gohan-great-ape/moon-poses.webp). Draw the transformation steps ONLY: looks up at the
moon 1, tense 1, swelling/fur 2, half-ape 1 = 5 frames, one front-ish view. The ape itself is
BS4. CELL 256x320. ANCHORS: feet, centre, head.
REFERENCES: gohan-great-ape/moon-poses.webp, gohan-idle.png, great-ape.webp.
ACCEPT: last step matches the first BS4 frame.
UPLOAD HERE: assets/incoming/BS3/gohan-ape-transform.png + manifest.json (final home after integration: assets/gohan-great-ape/)
```

### BS4. Gohan moon ape: toon redesign to match the Great Ape  (status: off-style: realistic brown gorilla)  (gohan-moon)
```
[paste Shared style header; cell override 256x320, feet (128,310)]
Gohan's moon ape is a realistic brown gorilla, not the toon Great Ape used for Vegeta
(validated in game 2026-12-04). Redesign it in chunky toon style, the same family as
great-ape.webp: same outline weight, cel shading, head and fist proportions. Keep Gohan's
identity cues (his smaller build, his tail, torn clothes).
CLIPS: roar 1, idle 4 (loop) = 5 frames, front-ish view. CELL 256x320, feet (128,310).
ANCHORS: feet, centre, head. REFERENCES: great-ape.webp + great-ape.json,
gohan-great-ape/moon-poses.webp, gohan-idle.png.
ACCEPT: beside the Vegeta ape they read as the same toon family; head never cropped.
UPLOAD HERE: assets/incoming/BS4/gohan-moon-ape.png + manifest.json (final home after integration: assets/gohan-great-ape/)
```

---

# Part 4. NPCs

### NP1. Bulma and Roshi  (status: partial: static cast views with breathing/talk bob, left mirrored)
```
[paste Shared style header]
ASSET: real sheets (today one static view with procedural breathing and talk bob, left
mirrored). ChiChi is NOT included: she never appears in the game.
CLIPS per character: idle 4 (4 fps loop), talk 4 (6 fps loop) = 8 frames x 4 directions x 2
characters = 64. Each keeps outfit, hair and build from cast.webp. Left drawn separately
(asymmetric hair, staff). Krillin's real idle is in CS-D1 and his talk in CS-G6.
CELL 128x192. ANCHORS: feet, centre, head, hands.
REFERENCES: cast.webp (bulma, roshi views), cast-toon/manifest.js.
UPLOAD HERE: assets/incoming/NP1/<character>-idle-talk.png, character = bulma|roshi + manifest.json (final home after integration: assets/cast-toon/)
```

### NP2. Villagers x7  (status: partial)
```
[paste Shared style header]
ASSET (validated: farmer/grandpa/granny/chef use 4f idle + 2f talk pack sheets that repeat
one pose with no mouth; girl/kid/masked are static cast views; these are original designs): idle 4 + talk 3 per villager (farmer, grandpa, granny, chef, girl, kid, masked) x 4
directions. Walk sheets already exist (npc-walks/*.png); keep them and match their style and
cell. CELL 128x192. ANCHORS: feet, centre, head.
REFERENCES: npc-walks/*.png + manifest.json, cast.webp.
UPLOAD HERE: assets/incoming/NP2/<villager>-idle-talk.png + manifest.json (final home after integration: assets/npc-walks/)
```

### NP4. Nail toon proportion redraw  (status: partial: 4 directions, idle 2f, talk 4f exist; proportions off)
```
[paste Shared style header]
Nail already has 4 directions, idle 2f and gesture/talk 4f; he is stationary, so no walk. The
only gap is proportion: taller and smaller-headed than the toon cast. Redraw in chunky toon
proportions (head about a third), keeping his face, armour and Namekian colours.
CLIPS: idle 2, talk 2 = 4 x 4 directions = 16. CELL 128x192. ANCHORS: feet, centre, head.
REFERENCES: namek-elder/nail.png, guru.png, cast.webp (Piccolo).
UPLOAD HERE: assets/incoming/NP4/nail-toon.png + manifest.json (final home after integration: assets/namek-elder/)
```

### NP5. King Kai  (status: partial)
```
[paste Shared style header]
Single image today. CLIPS: idle 4, talk 4, hop 4 = 12 x 3 directions (down, left, right).
CELL 128x192 (his own scale, declare if different). ANCHORS: feet, centre, head, antennae.
REFERENCES: otherworld/king-kai.webp.
UPLOAD HERE: assets/incoming/NP5/king-kai-sheet.png + manifest.json (final home after integration: assets/otherworld/)
```

### NP6. King Yemma  (status: partial)
```
[paste Shared style header]
Seated giant, single front view. CLIPS: idle 4, talk 4, stamp 2 = 10 frames. CELL: declare
yours (current art is 386x360). ANCHORS: feet/base, mouth, hands.
REFERENCES: otherworld/king-yemma.webp.
UPLOAD HERE: assets/incoming/NP6/king-yemma-sheet.png + manifest.json (final home after integration: assets/otherworld/)
```

### NP7. Master Ren, toon redesign  (status: legacy-pixel)
```
[paste Shared style header]
ASSET: Cedar Village mentor, currently legacy pixel (assets/mentor.webp, 192x192 front-only).
Keep his role and identity (read the mentor draw in the game for details); draw him in toon.
CLIPS: idle 4, talk 4, greet 3, walk 6 x 4 directions. CELL 128x192. ANCHORS: feet, centre.
REFERENCES: mentor.webp, npc-walks/villager-1.png (nearest villager; he must NOT look like one).
UPLOAD HERE: assets/incoming/NP7/master-ren.png + manifest.json (final home after integration: assets/campaign-cast/master-ren/ (new))
```

### NP8. Master Sora, toon redraw  (status: legacy-pixel)
```
[paste Shared style header]
ASSET: East Dojo master, currently 64x96 palette-reduced pixel. Keep his identity.
CLIPS (27 per direction set): walk 6 x 4 directions, idle 4, talk 4, bow 3, demonstration
strike 4, hurt 2, knockdown 4. CELL 128x192. ANCHORS: feet, centre, hands.
REFERENCES: campaign-cast/master-sora/master-sora.png + manifest.js.
UPLOAD HERE: assets/incoming/NP8/master-sora.png + manifest.json (final home after integration: assets/campaign-cast/master-sora/)
```

### NP9. Training dummy  (status: placeholder)
```
[paste Shared style header]
Prop: toon wooden/sandbag dummy, idle 1, hit wobble 3, broken 1. CELL 128x192, front view,
feet baseline. REFERENCES: the training dummy in the Earth dojo (screenshot).
UPLOAD HERE: assets/incoming/NP9/training-dummy.png + manifest.json (final home after integration: assets/campaign-cast/ (new folder training-dummy/))
```

### NP10. Yajirobe: idle, walk and beat poses  (status: partial: one image for every beat)
```
[paste Shared style header]
ASSET: Yajirobe has a single image for all beats (and the slash still, CS-G1). Draw idle 2,
walk 4 and two beat poses (2: eating/shrug and pointing/shouting) = 8 x 3 directions (down,
left, right) = 24. CELL 128x192. ANCHORS: feet, centre, head, hands.
REFERENCES: saiyan-bosses/yajirobe.webp + yajirobe.json.
ACCEPT: same build, hat and sword as the current art; stays shorter than Goku.
UPLOAD HERE: assets/incoming/NP10/yajirobe-sheet.png + manifest.json (final home after integration: assets/saiyan-bosses/)
```

---

# Part 5. World art

Validated in game 2026-12-04: most ground, props and Namek scenery are already toon. The real clash is city paving (WD8). Rows below are only what the check found missing; several are optional. Benchmark for toon scenery: `assets/buildings-toon/*.webp`.

### WD1. Waste and rock ground tiles  (status: toon but weakest: cracked clay and grey crackle have no outlines)
```
[paste Shared style header]
Validated in game: grass, forest, meadow, blossom, pine, snow, desert, beach and Namek /
Other World ground are already toon and fine. Only WASTE (cracked clay) and ROCK (grey
crackle) lack outlines. 3 tiles each (base, 2 variants) = 6, 64x64, tile-safe, 3 px outline at
edges only. REFERENCES: ground-textures.png, buildings-toon/*.webp for palette. City paving
is WD8.
UPLOAD HERE: assets/incoming/WD1/ground-waste.png, ground-rock.png + manifest.json (final home after integration: assets/terrain/)
```

### WD8. City paving tiles: West City, Northgate, Sunport  (status: legacy-pixel: grey brick blobs, stair-stepped edges, no outline)
```
[paste Shared style header]
The real ground clash in game: city paving is big grey brick blobs with pixel-stepped edges
and no outline, beside toon NPCs. Redraw as toon paving. 2 tiles per city (base + variant)
x 3 cities = 6, 64x64, tile-safe, 3 px outline at edges, soft top-left shading, a different
paving colour/pattern for each city (West City grey slab, Northgate cold stone, Sunport warm
sandy planks). Original design.
REFERENCES: ground-textures.png, buildings-toon/*.webp (palette and outline).
ACCEPT: next to Cedar Village NPCs at gameplay size it reads as the same toon world.
UPLOAD HERE: assets/incoming/WD8/paving-<city>.png, city = westcity|northgate|sunport + manifest.json (final home after integration: assets/terrain/)
```

### WD2. Bridges (never shown in game)  (status: optional: art built by a script, never loaded)
```
[paste Shared style header]
bridge-wood.png and bridge-stone.png are built by scripts/build-terrain-art.py but no game code
references them (code fix listed under "Not art"). Cliffs, lips, stairs are used and fine;
the waterfall could not be found on screen (unverified). Redraw bridges ONLY if bridges are
wanted: wood and stone, 3 px outline, top-left light; size matches assets/terrain/*.png.
2 pieces. REFERENCES: assets/terrain/*.png.
UPLOAD HERE: assets/incoming/WD2/bridge-wood.png, bridge-stone.png + manifest.json (final home after integration: assets/terrain/)
```

### WD4. Interior backdrops (feature not built yet)  (status: optional: only if interiors are added)
```
[paste Shared style header]
Only two interiors exist (Cedar dojo hall and the gravity ship, both toon and fine). Kame
House, Capsule Corp and the Namek hall/hut are exteriors only. This is a missing FEATURE (see
"Not art"). If it is added: three top-down 3/4 room backdrops, Kame House, Capsule Corp lab,
Namek hall/hut, 960x540 plus separate prop PNGs, walkable floor in the manifest.
3 backdrops. REFERENCES: buildings-toon/*.webp, namek-scenery/*.webp.
UPLOAD HERE: assets/incoming/WD4/interior-<name>.png + props + manifest.json (final home after integration: assets/buildings-toon/)
```

### WD5. Dojo hall and courtyard (low priority)  (status: optional: SVG renders as warm wood, no outline)
```
[paste Shared style header]
dojo-hall.svg and dojo-courtyard.svg are loaded and sit well with the toon cast. Optional:
repaint as toon raster backdrops, same layout and walkable areas, 960x540, with an outline.
2 pieces. REFERENCES: assets/dojo-hall.svg, dojo-courtyard.svg, buildings-toon/dojo.webp.
UPLOAD HERE: assets/incoming/WD5/dojo-hall.png, dojo-courtyard.png + manifest.json (final home after integration: assets/)
```

### WD6. Other World leftovers  (status: optional: Snake Way and King Kai planet are consistent toon)
```
[paste Shared style header]
Snake Way (flat road) and King Kai's planet (flat green, toon house, tree, monkey) are already
consistent. Optional polish: pixel-edged outline on the Kai-planet tree, Yemma's court floor
(not seen on screen, unverified), 2 Snake Way edge pieces. About 4 pieces.
REFERENCES: otherworld/*, king-kai.webp.
UPLOAD HERE: assets/incoming/WD6/otherworld-tiles.png + manifest.json (final home after integration: assets/otherworld/)
```

---

# Part 6. UI, HUD, icons, items

Validated in game 2026-12-04: the HUD, item icons, touch controls and title are already toon. Only the rows below remain.

### UI2. Dialogue portraits for the 7 speakers with a letter badge  (status: partial: sprite-cell portraits exist for 14 of 24 speakers)
```
[paste Shared style header]
Portraits are cropped sprite cells in a toon frame. Speakers with NO art show a letter badge:
Master Ren, Master Sora, Kami, Bubbles, Ogre Guide, Saibaman and the villagers (Mira and
the other villager types). ChiChi is not in the game: do not draw her.
7 portraits x 3 expressions (neutral, talking, hurt) = 21, 160x160. The villager set is one
shared style with a face per villager type (farmer, grandpa, granny, chef, girl, kid,
masked); deliver Mira first. Match each speaker's in-game sprite design.
REFERENCES: raditz-ssj-portrait.webp, encounter-motion/frieza-first-portrait.webp,
namek-wishes/porunga-portrait.png.
UPLOAD HERE: assets/incoming/UI2/portrait-<speaker>-<expression>.png, speaker = ren|sora|kami|bubbles|ogre|saibaman|villager-<type> + manifest.json (final home after integration: assets/portraits/ (new))
```

### UI5. Map markers and quest icons  (status: optional: small vector diamonds, consistent but tiny)
```
[paste Shared style header]
Optional polish, not a style clash: quest start/active/done, shop, save, dojo, enemy camp
and boss icons, 32x32. About 3 new ones beyond the diamond/arrow set.
UPLOAD HERE: assets/incoming/UI5/marker-<name>.png + manifest.json (final home after integration: assets/ (ui))
```

### UI6. Chapter card frame and save slots  (status: partial: logo and cream buttons are toon; no chapter-card frame or save slots seen)
```
[paste Shared style header]
Title logo and cream panel buttons already exist. Missing: a chapter card frame and 1
save slot frame set (2 elements). Original design, no official marks.
UPLOAD HERE: assets/incoming/UI6/chapter-card.png, save-slot.png + manifest.json (final home after integration: assets/ (ui))
```

### UI7. Goku preview render (title screen and Character menu)  (status: pixel-edged upscaled sprite)  (title, menu)
```
[paste Shared style header]
Goku's preview on the title screen and in the Character menu is an upscaled sprite with
pixel edges beside smooth toon UI. Draw a proper toon preview render (smooth edges, same
outline weight as the HUD). 2 renders: front 3/4 pose, 256x384 (large preview), plus the
smaller menu size. The form-change versions (Super Saiyan) are optional.
REFERENCES: goku-toon/goku-idle.png (identity), ui-toon.css (frame), assets/cast-toon/cast.webp.
UPLOAD HERE: assets/incoming/UI7/goku-preview.png + manifest.json (final home after integration: assets/goku-toon/)
```

---

# Part 7. Effects (currently procedural or legacy-pixel)

Effects stay out of character atlases. Each has its own origin and timing.

### FX1. Auras  (status: partial, Goku uses layered vector flames)
```
[paste Shared style header]
Three auras (normal white-blue, Super Saiyan GOLD, Kaioken red) x 8-frame loop = 24, soft toon
flame layers, 128x192 cell, centred on the feet anchor, drawn BEHIND the body. Goku’s
current charge uses vector flames in blue and gold. Kaio-ken uses red-tinted atlas art.
The requested hand-drawn loops remain open.
REFERENCES: hero-animation/charge-aura.png, charge-ssj-matched-24.png.
UPLOAD HERE: assets/incoming/FX1/aura-<normal|ssj|kaioken>.png + manifest.json (final home after integration: assets/hero-animation/)
```

### FX2. Impacts and explosions
```
[paste Shared style header; ignore character lines]
Small (64x64), medium (128x128), large (256x256) bursts x 8 frames, no smoke baked in.
UPLOAD HERE: assets/incoming/FX2/impact-<small|medium|large>.png + manifest.json (final home after integration: assets/)
```

### FX3. Spirit Bomb orb
```
[paste Shared style header; ignore character lines]
Grow 6 frames, hold 4 loop, throw loop 2; blue-white, 256x256 cell, centre origin.
UPLOAD HERE: assets/incoming/FX3/spirit-bomb.png + manifest.json (final home after integration: assets/)
```

### FX4. Smoke, dust, scorch, debris
```
[paste Shared style header; ignore character lines]
Puff x 6, dust ring x 4, scorch mark (1), rubble x 5: 16 pieces.
UPLOAD HERE: assets/incoming/FX4/fx-<smoke|dust|scorch|rubble>.png + manifest.json (final home after integration: assets/)
```

### FX5. Great Ape roar shockwave and stomp dust
```
[paste Shared style header; ignore character lines]
Roar ring 6 frames, stomp dust 8 frames, 256x128 cell, ground-plane ellipse.
UPLOAD HERE: assets/incoming/FX5/ape-roar-ring.png, ape-stomp-dust.png + manifest.json (final home after integration: assets/)
```

### FX6. Beam variants  (status: partial: blue beam is close to toon)
```
[paste Shared style header]
The blue Kamehameha is already a layered white-core beam, close to toon (edges slightly
stepped, no outline). Draw body, tip and impact for gold, pink (Nappa blast) and the death
beam: 8 frames per variant, 2 variants minimum (gold, pink) = 16; gold, pink and death beams
were not captured in the check. REFERENCES: beam-body.webp, beam-plasma.webp,
cinematic-kamehameha-continuous.svg. Continuous white-hot core, layered plasma, no tiled motif.
UPLOAD HERE: assets/incoming/FX6/beam-<gold|pink|death>-<body|tip|impact>.png + manifest.json (final home after integration: assets/)
```

### FX7. Namek wish light
```
[paste Shared style header; ignore character lines]
Light pillar 4 frames, sky glow 3, sparkle 3: 10 frames, wide cell.
UPLOAD HERE: assets/incoming/FX7/wish-light.png + manifest.json (final home after integration: assets/namek-wishes/)
```

---

## Not art: code fixes found during validation

These showed up while checking the game and cannot be fixed by drawing. They go to code, not to the art pipeline.

1. **Reopened (validation 2026-12-04, main 71a3d49): Great Ape tail-cut framing (PR #75).** The ape's whole head is now visible, but the re-framing broke the rest of the shot. Desktop 1280×720: Krillin, Goku and Gohan sit on the bottom letterbox, only heads/hair visible (tail-cut 0.16–1.34 s). Yajirobe, who makes the cut, is hidden behind a pine from about 0.95 s on desktop and behind trees for the whole beat on phone (only his sword tip shows). Phone 390×844: Goku and Krillin are off screen and stray "Lv 4" world enemies show at the top. Fix: frame the ape head, Yajirobe and the three heroes together (camera target/zoom in `saiyan-arrival.js` tail-cut beat and `cutscene-director.js`), keep Yajirobe clear of trees, hide world enemies during the cutscene. Unchanged: the Raditz ape-diversion line still crops the ape head on desktop. Proof: validation contact sheet A.
2. **Done (Batch 1, PR #74): King Kai clouds render behind Goku and Raditz.** Verified with desktop and phone captures of `kingkai-meet`.
3. **Done (Batch 1, PR #74): Journey footer buttons fit on phones.** Shortened the test save label and allowed wrapping. Save and Resume passed at 320×690, 390×844 and 1280×720.
4. **Done (Batch 7): Bulma keeps her current design when speaking.** The shared dialogue renderer keeps her bob and outfit, corrects her mirrored profile, and gives standing speakers a visible nod with planted feet. The kidnap keeps its explicit story poses. New drawn talk clips and separate Krillin and Roshi pose reviews remain open under CS-G6 and NP1.
5. **Done (PR #87): bridge art is loaded.** `overworld.js` (`BRIDGES`, `bridgeAt`, `bridgeObjects`) places three bridges where a road crosses a river east–west: stone on the east road in the Northern Peaks (15850,4794), wood on the lake road over the Crystal Lake outflow (10568,7621) and over the Peaks river mouth (11618,7844). The deck is walkable road, the river beside it still blocks, the rails depth-sort around whoever is on the deck, and `bridgeLift` raises figures over the hump. The ends: full wood end posts with a short plank landing, stone wing walls sloping into the walkway, the road kept on land up to the deck, and below the ground line the face shows only over the river (it sinks into the bank, with an ink line and contact shadow). `scripts/build-terrain-art.py` cuts both PNGs cleanly out of the master sheet (banks and water cleared, ends outlined, stone ends tapered). Still open: the north-shore road crosses the Long River north–south at (9668,3446); the side-on art cannot span that, so it stays a paved ford until a north–south bridge drawing exists. Beams or Ki shots fired on the hump start up to 13 px below the lifted hands (unverified).
6. **Done (namek-interiors branch): walkable interiors for Kame House, Capsule Corp and the Namek domes.** All doors go through the shared interior registry (same door fade, camera, minimap and save/resume as the Cedar dojo hall). Original toon art from `scripts/build-interiors.py` (`assets/interiors/`): Kame House living room, the round Capsule Corp lab, and one Namek dome style: Guru’s house (raised elder’s seat on round steps, four round windows with green sky light, vines, fern planters, ajisa trees, runner, benches) and one shared village hut room for the three Moori domes (water jug, sleeping mat, wall shelves, low table, round windows). Namek doors open on foot only outside cutscenes, story fights, escorts and nearby enemies; Guru’s door after his audience; small huts stay shut while rubble. Test: `tests/interiors-e2e.cjs`. Still open: the rooms have no NPCs (Roshi, Krillin, Bulma, Guru and Dende stay where the story places them), no idle animation on props, the Kame House stairs lead nowhere, and Bulma’s hideout dome has no interior.
7. **Done (Batch 4): Super Saiyan charge aura reads gold.** Strengthened the amber edge and gold middle of the active cartoon aura, keeping the normal-form charge blue. The hand-drawn loops remain tracked under FX1.
8. **Done (Batch 5): Namek finale and homecoming cast framing.** Tightened the Western Shoal finale, Bulma’s report and the boarding shot. The wish ceremony returns to a close shot after Porunga leaves. Wide shots keep Porunga and the departing ship in frame.

9. **Done (Batch 6): Journey tabs fit narrow phones.** The Techniques tab gets enough room for its label at 320×690. The menu test covers compact portrait, standard portrait, landscape and desktop.
10. **Done (PR #87): Super Saiyan charging refills ki.** Holding Charge as a Super Saiyan used to drain ki (498 → 472) because the charge branch skipped the SSJ form. It now adds the charge rate minus the SSJ upkeep (about +26/s), and SSJ still ends at 0 ki when not charging. Test: `tests/ssj-charge-ki.cjs` (desktop and phone).
11. **Done: dialogue skip regression.** The test skips during an active reveal and always checks the choice gate. It waits for the audio buses to restore after closing the dialogue.

## Review of the latest chapters (2026-12-04, main f32336a)

Played in the running game on desktop 1280×720 and phone 390×844: "Namek 19: Super Saiyan Brothers" (PR #62, #65), "Western Shoal: Frieza at full power" (PR #66, framing #78) and "The Planet That Lived" (PR #68). Every cutscene line, all fights, the hand-offs, the ending and save/resume. Tests passed: `namek-super-saiyan-brothers-e2e`, `namek-frieza-third-e2e`, `cutscene-namek-finale-e2e` (14/14), `namek-homecoming-e2e`. No page errors, no softlock; objectives, journal and resume after the ending work, and the PR #78 case (Goku's feet under the box in friezaFinalFall line 4) is fixed. These are code fixes for the next batch; numbering continues the list above.

### Fights (Western Shoal: base, Super Saiyan and 100% rounds)
12. **Done (Batch 8): Western Shoal allies use separate flanks.** Vegeta approaches from a grounded melee position. Raditz keeps his distance and repositions before firing when Goku or Vegeta is in his line of fire. The finale browser test checks clear Double Sunday lanes and confirms both allies still land attacks.
13. **Done (Batch 9): Western Shoal aftermath.** The final defeat clears Frieza’s combat KO sprite before the report draws his grounded pose. Goku keeps his position if clear and steps to an open spot if it overlaps the report cast, including when resuming an older report save.
14. **Done (Batch 10): Western Shoal combat callouts.** Double Sunday and Senzu pickups share a compact area below the boss meter. The finale browser test checks both messages are readable when they appear together and stay above the fight on desktop and phone.
15. **Done (Batch 11): boss attack warning label.** Named boss attacks show their windup in the encounter HUD below the boss meter. The directional warning remains on the ground. The finale test checks Death Beam and Full-Power Death Beam on desktop and phone.
16. **Done (Batch 12): Frieza stays in the fight longer.** Increased health across the three Western Shoal rounds, with each hit doing slightly less damage. A level-22 checkpoint with a campaign-legal point allocation took about 7 seconds for Final Form and 10 seconds for 100%, up from 4 and 6 in the same test. Campaign saves with other builds can play differently.

### Cutscenes
17. **Medium: the last strike plays in about 0.6 s** (friezaFinalReport line 1, "He's aiming at Krillin", both viewports). It finishes while the line is still typing; Frieza's beam points at Vegeta, not Krillin; Frieza drops prone (~510 ms) before the counter-beams arrive; Goku and Raditz stay in idle and the beams start at their heads, not their hands (AGENTS.md §4). Stretch the beat to the line, aim at Krillin, use the beam pose and hand anchors. `namek-frieza.js` `paintFinal`, report branch.
18. **Medium: no get-up after the knock-down** (awakening / friezaFinalFall line 0→1, both viewports). Goku and Raditz snap from the fall lean to standing at 0 ms of the next line. Vegeta is never knocked back although the line says "All three of you". `namek-relay.js` `showAwakening`, `namek-frieza.js` `paintFinal` hold/cue.
19. **Low: phone cutscene framing.** The Western Shoal cast sits in the upper half with about 140 px of empty ground above the story box.
20. **Done (Batch 13):** Bulma’s report uses the same desktop close scale as the wish ceremony, with a similarly sized shot on phones.
21. **Done (Batch 13):** Guru stays on screen from the first wish through the end of the ceremony.
22. **Medium: the revived Namekians never appear** (namek-restore lines 2–8). The wishes revive the dead and bring survivors home, Guru says "you brought our people back", but the village holds only Guru and Dende (`villagePeople`). Add returning villagers.
23. **Medium: no boarding beat** (namek-departure line 3→4). Goku and Raditz stop on the hull (already open), then all three Saiyans vanish on the cut. Walk them in, or close the hatch on screen, before liftoff.
24. **Medium: the ending contradicts play.** The "To be continued" screen says Goku left for Yardrat, then the player keeps controlling Goku on Namek ("Explore Namek — more coming soon"). Reword the screen, or set the free roam after the ending somewhere that fits. `index.html` `closeTbc`, yardratBound free roam.
25. **Low: restore close shot** (line 8, desktop). Piccolo speaks with his back to the camera; "Lights in the houses again" but the huts are cut off at the top and the window glow is not visible in daylight.
26. **Done (Batch 13):** Porunga’s rise, the wishes and the ship taking off trigger timed sound cues. Browser tests check cue dispatch.

### Identity (code or recolour, not new drawings)
27. **Medium: Super Saiyan Raditz's hair is dull khaki** (about #CFB74D in `assets/cast-toon/raditz-ssj-motion.webp`, loaded at `cast-toon.js:34`, and in his portrait) next to Goku's bright gold; PR #65's brighter hair does not show. His sprite eyes are black, his portrait eyes green. Vegeta's scene sprite has a tail; his portrait has none. Match each pair.
28. **Done (Batch 12): Frieza at 100% keeps his proportions.** Removed horizontal stretching from his sprite and palm anchor, and retained the 100% aura. A distinct full-power atlas would require new production art.

### Follow-ups from validating PR #82–#84 (2026-12-04, main e24e396)
#82 (Bulma speaking) passed: same bob and outfit in talk and idle, faces the group, visible nod (5–22 px vs 0–4 px idle breathing), feet planted, no ghost. Side effect not in the PR text: in the kidnap Bulma now faces the group instead of away (a correction). #84 (aftermath) passed: one prone Frieza from the KO frame on, Goku clear of Vegeta, also on an old save. #83 (spacing) passed its claims (clear Double Sunday lanes, both allies still damage Frieza, HP bar readable) with these gaps:
29. **Medium: Vegeta walks through Frieza when he repositions** (base fight, both viewports). When Goku steps into Vegeta's spot, Vegeta crosses Frieza's body (once 1 px from his feet), so three fighters stack for a moment. Route him around the boss. `namek-relay.js` Vegeta support positioning.
30. **Medium: Raditz's hair still covers Goku's legs** when Goku stands just north of an idle Raditz. The vertical clearance (`bodyClear`, 39 px) is smaller than Raditz's hair. `namek-relay.js` ally flank logic.
31. **Medium: Raditz flanks off screen** in the SSJ and 100% fights: on desktop he sits at the top edge under the boss HP bar, on phone he is cut off at the left edge. Keep flank spots inside the camera view and below the boss bar.
32. **Low: report framing after the KO step.** After #84 steps Goku clear, the camera follows him and SSJ Raditz in the report group is cut off at the bottom on desktop; Raditz also overlaps the downed Vegeta's legs (that staging is older).
33. **Low: resume shows base Goku.** Resuming the report save shows Goku in base form although he ends the fight as a Super Saiyan.

## Follow-ups from validating PR #85–#90 (2026-12-05, main d0c52c9)

#85, #86, #88 and #90 pass; #89 is partial (sprite fixed, fight length not timed). Proof: desktop 1280×720 and phone 390×844 captures from the Super Saiyan Brothers and homecoming e2e runs.

34. **Done (callout-phone): the callout row now stays on one compact row at <=480px (ui-toon.css); the Namek brothers test also runs at 390x844.** Was: the callout assertion failed on a short phone viewport. At Playwright's iPhone 13 default (390x664) in this environment, "Double Sunday" and the Senzu toast wrap onto two rows (notice y 184-210, toast y 216-249). The toast bottom is then below innerHeight/3 = 221, so `docked` is false. At 390x844 it passes, and desktop passes. Possibly environment-specific (fonts); it could be flaky in CI on a short phone. The test and `ui-toon.css` callout row.
35. **Low: boss windup label and callouts crowd Raditz at the top on phone** (death-beam and full-power-death-beam frames). Both labels sit below the boss meter and overlap the upper edge of SSJ Raditz, who is already at the top edge (item 31, still open). Layout is readable, nothing is clipped. `index.html` #kfboss-attack, `ui-toon.css`.
36. **Low: Bulma's report scale (#90, item 20) is not covered by the homecoming proof.** The test captures the wish ceremony and departure, not friezaFinalBeyond. Unverified by me. cutscene-namek-finale-e2e.cjs covers it in CI.
37. **Low (unverified): Frieza durability (#89, item 16)** was not timed here. The "100%" cutscene sprite looks undistorted on both viewports.

Bulma’s departure dialogue now uses her current cast design throughout (Batch 7, item 4).

Not verified: real audio output, the next chapter past its first objective, retry after a lost fight, recordings of the motion problems (frame pairs only).

Proof (local contact sheets): `review-ch/A/contact.png` (Super Saiyan Brothers), `review-ch/B/contact.png` (Western Shoal), `review-ch/C/contact.png` (The Planet That Lived) in the session scratchpad.

## Priority order (whole game)

Ranked by how much of the game players see, then by how many scenes an asset fixes. Tiers: hero and common enemies, main cast in cutscenes, bosses, NPCs, world and UI, effects. Exceptions to the tier order: HR7 (identity bug, cheap) goes first, and UI7 (seen on every launch) goes with the playable fighters.

"Original" = an original (non-Dragon Ball) design, so the coordinator can produce it without owner art: Earth enemies, villagers, Master Ren and Sora, the dummy, world, UI and effects. Everything else is a Dragon Ball cast design that follows the approved in-game art and needs the owner's art or approval.

| Rank | Assets | Why | Scenes / areas unblocked | Original (no owner art needed) |
|---|---|---|---|---|
| 1 | HR7 Piccolo turban fix | identity bug in every side/rear view; also fixes CS-E1, CS-E2 | playable, cast, sparring boss | no (Dragon Ball cast) |
| 2 | HR3 Earth enemy pack, HR6 KO fall (enemies) | most-seen enemies; motion and KO are procedural | 3 areas, every Earth fight | yes |
| 3 | HR1 Piccolo playable, HR6 (Piccolo KO) | playable fighter with no combat art | 3 areas | no |
| 4 | HR2 Gohan playable | single-pose actions | 5 areas | no |
| 5 | UI7 Goku preview | on screen at every launch and in every menu | title, menu | no (from existing Goku art) |
| 6 | HR4 Saibaman, HR5 boss recovery clips | common fights, section 3 boss minimum | 1 chapter + 4 fights | no |
| 7 | CS-G6 talk frames, UI2 portraits | every dialogue shows them (7 speakers still show a letter badge) | about 20 scenes | UI2 yes for Ren, Sora, Bubbles' frame, villagers; Kami, Saibaman, Ogre follow in-game art |
| 8 | CS-E1 Piccolo shield | one asset, one scene | 1 scene | no |
| 9 | CS-A1 Raditz carry | most visible open item in the opening story | 1 scene (kidnap) | no |
| 10 | Spirit Bomb group: CS-D1, CS-B2, CS-C2, CS-C1, CS-C4, FX3 | largest single gap | 1 scene (saiyan-beats) | FX3 only |
| 11 | Finisher group: CS-E2, CS-B1, CS-A2 | fixes all open poses of one scene | 1 scene (finisher) | no |
| 12 | Great Ape: BS2 hurt/defeat, CS-F1 shrink, CS-F2, BS4 + BS3 (moon ape), FX5 | boss spectacle; moon ape must match the Great Ape | 1 fight, 2 scenes | FX5 only |
| 13 | Namek set pieces: CS-H2 Porunga, CS-H1 + NP4 Nail | Namek story scenes | 3 scenes | no |
| 14 | CS-G3 Kami, CS-G5 Ogre, CS-G4 Bubbles, NP10 Yajirobe + CS-G1, CS-G2 | other-world and arrival scenes | about 5 scenes | no |
| 15 | NP1, NP2, NP5, NP6 stationary NPCs | idle/talk polish | many areas | NP2 yes |
| 16 | NP7 Ren, NP8 Sora (legacy pixel), NP9 dummy | style mismatch in two towns | 2 areas | yes |
| 17 | WD8 city paving, WD1 waste and rock | the real ground clash is city paving | 3 cities | yes |
| 18 | FX1 auras, FX2, FX4, FX6, FX7 | polish | various | yes |
| 19 | Optional: BS1, CS-C3, WD2, WD4, WD5, WD6, UI5, UI6 | only if the owner wants them | various | WD, UI yes |

## Totals

See the summary table: 58 assets (one request each), 2,023 frames/tiles/elements in total. Cutscene-only items: 21 assets, 426 frames. Frames for HR3 use the minimum counts in the prompt (2-frame telegraph); the stretch frames are extra.

## How to deliver

- Drop files in `assets/incoming/<id>/` (new folder, one per request id, e.g. `assets/incoming/CS-A1/`). Do not edit existing assets.
- Name files `<character>-<clip>.png`, e.g. `raditz-carry.png`, `piccolo-punch.png`, `great-ape-fall.png`. One PNG per clip: rows = directions in the order down, up, left, right; columns = frames.
- Next to each file add a manifest stub `<name>.json`:

```json
{
  "image": "raditz-carry.png",
  "quality": "final",
  "cell": [128, 192],
  "feet": [64, 184],
  "columns": 6,
  "rows": ["down", "up", "left", "right"],
  "smoothing": true,
  "clips": {
    "hold": {"frames": [0,1,2,3], "fps": 5, "loop": true},
    "fly":  {"frames": [4,5], "fps": 4, "loop": true}
  },
  "anchors": {"frame0": {"feet": [64,184], "centre": [64,110], "leftHand": [40,100], "rightHand": [88,100], "muzzle": null}}
}
```

- Also send one contact sheet per request, next to the matching in-game reference.
- Once files arrive, we integrate, validate (dimensions, transparency, baselines), wire them into the game, run the tests and send proof (desktop and phone captures) before anything merges to `main`.
