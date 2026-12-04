# Art needed: whole-game audit and prompt pack

What art the game still needs, why, and a copy-pasteable request for each piece. Sources: `AGENTS.md` §§1-3, `docs/CUTSCENES.md` (every "Open" note, Batch E record), `docs/CHARACTER_AUDIT.md` (2026-12-03), `docs/CODEMAP.md`, `assets/ANIMATION-PIPELINE.md`, the atlas manifests under `assets/`, and a file inventory of `assets/`. We do not draw these in the repo; finished files go through "How to deliver" at the end.

Rules: reference only this repo's own in-game art. Do not use, trace or import official Dragon Ball art, sprites or audio. All drawings are original to this project.

Audit limits (read before trusting a row): the character rows come from `CHARACTER_AUDIT.md`, which is dated 2026-12-03 and tested chapters up to Guldo and Dodoria; later Namek bosses (Frieza forms, Recoome, Burter, Jeice, Ginyu, Zarbon) were not audited clip by clip, so BS1 is marked "verify manifests first". World, UI and effects rows come from a file and code inventory, not a visual review; the "Cartoon restyle: world art" task is in progress, so WD rows must be re-checked against what that task lands before anyone is paid to draw them. Frame counts are total frames (frames per direction times directions), and tiles/elements for World and UI.

## Summary table

| ID | Area | Character / item | What is missing | Status | Affects | Frames |
|---|---|---|---|---|---|---|
| HR1 | Hero & common | Piccolo (playable) | punch, kick, Ki shot, charge, beam charge/release, hurt, KO, dash; real sheet | partial (static views, procedural motion) | 3 areas | 132 |
| HR2 | Hero & common | Gohan (playable) | multi-frame punch/kick/Ki/Masenko/hurt/KO/dash + per-frame anchors | partial (single held poses) | 5 areas | 116 |
| HR3 | Hero & common | Earth enemies: bandit, thug, ninja, soldier, brute | drawn idle/walk/attack/hurt/KO cycles (5 sheets) | partial (static pose + procedural) | 3 areas | 440 |
| HR4 | Hero & common | Saibaman | idle, walk, hurt, KO | partial (1f idle, 2f walk, no hurt/KO) | 1 chapter | 64 |
| HR5 | Hero & common | Raditz, Nappa, Vegeta, Piccolo-spar bosses | recovery clip | partial | 4 fights | 48 |
| CS-A1 | Cutscene cast | Raditz | carry, arm around Gohan | placeholder (recomposited) | 1 scene | 24 |
| CS-A2 | Cutscene cast | Raditz | pinned/hit poses | missing | 1 scene | 9 |
| CS-B1 | Cutscene cast | Goku | restraining grip | missing | 1 scene | 6 |
| CS-B2 | Cutscene cast | Goku | arms-raised gather | placeholder (fallen pose) | 1 scene | 20 |
| CS-C1 | Cutscene cast | Vegeta | leaping dodge | placeholder | 1 scene | 15 |
| CS-C2 | Cutscene cast | Vegeta | Spirit Bomb hit | placeholder | 1 scene | 8 |
| CS-C3 | Cutscene cast | Vegeta | finger blast | placeholder | 1 scene | 9 |
| CS-C4 | Cutscene cast | Vegeta | energy-ball throw | placeholder | 1 scene | 16 |
| CS-D1 | Cutscene cast | Krillin | Spirit Bomb hold/throw + real idle | placeholder (static view) | 1 scene | 28 |
| CS-E1 | Cutscene cast | Piccolo | shielding Gohan/Vegeta | placeholder (walk + flash) | 2 scenes | 20 |
| CS-E2 | Cutscene cast | Piccolo | two-finger charge | placeholder | 1 scene | 12 |
| CS-F1 | Cutscene cast | Great Ape | fall after tail cut | missing (draft rejected) | 1 scene | 18 |
| CS-F2 | Cutscene cast | Great Ape | transformation in-betweens | placeholder (scaled roar) | 1 scene | 18 |
| CS-G1 | Cutscene cast | Yajirobe | sword slash | placeholder (rotated static) | 1 scene | 10 |
| CS-G2 | Cutscene cast | Nappa, Vegeta, Goku, Raditz | pod/flight landings | placeholder (idle + lift) | 1 scene | 48 |
| CS-G3 | Cutscene cast | Kami | portrait + sprite | missing (voice only) | 1 scene | 21 |
| CS-G4 | Cutscene cast | Bubbles | talk reaction | missing | 1 scene | 15 |
| CS-G5 | Cutscene cast | Ogre Guide | real atlas + portrait | placeholder (procedural canvas) | 1 scene | 35 |
| CS-G6 | Cutscene cast | Goku, Raditz, Gohan, Piccolo, Krillin, Vegeta, Nappa | real mouth/gesture talk frames | placeholder (talk = idle + bob) | about 20 scenes | 84 |
| CS-H1 | Cutscene cast | Nail | injury poses | placeholder | 1 scene | 12 |
| CS-H2 | Cutscene cast | Porunga | animated pose set | partial (one illustration, procedural) | 2 scenes | 15 |
| BS1 | Bosses | Frieza (1st form), Recoome, Burter, Jeice, Ginyu, Zarbon, Zarbon beast | recovery clip, true left profile (verify manifests first) | unverified; Frieza 1st is partial | 6 chapters | 84 |
| BS2 | Bosses | Great Ape (gameplay) | stomp, tail swat, hurt | partial (manifest says partial) | 1 fight | 36 |
| BS3 | Bosses | Gohan Great Ape / moon | transformation in-betweens, roar, idle | partial (one 512x512 image) | 1 scene | 10 |
| NP1 | NPCs | Bulma, Roshi, ChiChi | drawn idle + talk, true left | partial (static view + bob) | 4 areas | 96 |
| NP2 | NPCs | Villagers x7 (farmer, grandpa, granny, chef, girl, kid, masked) | drawn idle + talk | partial | Cedar Village + cities | 196 |
| NP3 | NPCs | Dende | talk, fuller walk | partial (2f idle, 3f walk) | 3 scenes | 32 |
| NP4 | NPCs | Nail | toon-proportion redraw, 4 directions | partial (front only, realistic) | 1 scene | 56 |
| NP5 | NPCs | King Kai | grid sheet: idle, talk, hop | partial (single image) | 2 scenes | 36 |
| NP6 | NPCs | King Yemma | grid sheet: idle, talk, stamp | partial (single image) | 1 scene | 10 |
| NP7 | NPCs | Master Ren | toon redesign (idle, talk, greet, walk) | legacy-pixel | 1 area | 68 |
| NP8 | NPCs | Master Sora | toon redraw of full clip set | legacy-pixel | 1 area | 108 |
| NP9 | NPCs | Training dummy | toon prop with hit/KO | placeholder (canvas vector) | 2 areas | 5 |
| WD1 | World | Ground tiles per biome | toon tile sets (Earth x4, city, Namek, Other World) | legacy/in progress (world restyle task) | all areas | 48 |
| WD2 | World | Terrain pieces | bridges, cliffs, stairs, waterfall in toon | legacy-pixel (verify) | 6+ areas | 12 |
| WD3 | World | Props and forest detail | trees, rocks, signs, fences, crates, flowers | partial (world-props.webp, forest-detail.webp) | all areas | 30 |
| WD4 | World | Interiors | Kame House, Capsule Corp, gravity ship, Namek hall, huts | placeholder/partial | 5 areas | 5 |
| WD5 | World | Dojo hall + courtyard | painted toon backdrops | placeholder (SVG) | 2 areas | 2 |
| WD6 | World | Other World | King Kai planet, Snake Way, cloud and halo tiles | partial | 3 areas | 20 |
| WD7 | World | Namek | ground, water, ship interior zones beyond the current scenery set | partial | 6 areas | 12 |
| UI1 | UI | HUD kit | health, Ki, XP bars, form badges, party frames | unaudited by pixel; verify vs toon | every screen | 20 |
| UI2 | UI | Dialogue portraits (16 characters x 3 expressions) | neutral, talking, hurt | partial (letter badge fallback) | about 20 scenes | 48 |
| UI3 | UI | Item and inventory icons | training weights, charms, dragon balls, scouter | partial (7 dragon balls + scouter in art pack) | inventory | 14 |
| UI4 | UI | Touch controls and menu buttons | D-pad, action buttons, menu frames | verify vs toon | mobile | 14 |
| UI5 | UI | Map markers and quest icons | diamond, arrow, quest-state icons | vector placeholder | minimap | 10 |
| UI6 | UI | Title, chapter cards, menus | title logo, chapter card frames, save slots | missing/verify | menus | 5 |
| FX1 | Effects | Auras | normal, Super Saiyan, blue, Kaioken, 8 frames each | legacy-pixel (pixel-aura.js) / procedural | all fights | 32 |
| FX2 | Effects | Impacts and explosions | small, medium, large, 8 frames each | procedural | all fights | 24 |
| FX3 | Effects | Spirit Bomb orb | grow, hold, throw | procedural | 1 scene | 12 |
| FX4 | Effects | Smoke, dust, scorch, debris | puffs, scorch mark, rubble | procedural | many scenes | 16 |
| FX5 | Effects | Great Ape roar and stomp | shockwave ring, stomp dust | procedural | 1 fight + scene | 14 |
| FX6 | Effects | Beam variants | blue, gold, pink (Nappa), death beam: body, tip, impact | partial (cinematic SVG + webp) | all beam scenes | 32 |
| FX7 | Effects | Namek wish light | pillar, sky darkening, glow | procedural | 3 scenes | 10 |

| Category | Assets | Frames/tiles |
|---|---|---|
| Hero & common | 5 | 800 |
| Cutscene cast | 21 | 443 |
| Bosses | 3 | 130 |
| NPCs | 9 | 607 |
| World | 7 | 129 |
| UI | 6 | 111 |
| Effects | 7 | 140 |
| **Total** | **58** | **2360** |

Status words: **missing** (nothing in game), **partial** (real art but incomplete clips or procedural motion), **legacy-pixel** (old pixel style), **placeholder** (stand-in or vector).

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
| Piccolo, Krillin, Bulma, Roshi, ChiChi | `assets/cast-toon/cast.webp` (static views; map in `assets/cast-toon/manifest.js`), `assets/npc-walks/piccolo.png`; use `goku-idle.png` for line weight |
| Vegeta, Nappa | `assets/saiyan-bosses/vegeta-toon.webp`, `nappa-toon.webp`, `toon-manifest.json`, `vegeta-idle.png`, `vegeta-hurt.png`, `vegeta-ko.png`, `vegeta-guard.png`, `assets/encounter-motion/saiyan-vegeta.webp` |
| Saibaman, Great Ape, Yajirobe | `assets/saiyan-bosses/saibaman.webp` + `saibaman.json`, `great-ape.webp` + `great-ape.json` (cell 256x320, feet 128,310), `yajirobe.webp` + `yajirobe.json` |
| Earth enemies | `assets/encounter-motion/hooded-raider.webp`, `mohawk-brawler.webp`, `blue-wolf.webp`, `bandit-telegraph.webp`, `brute-telegraph.webp`, `assets/encounter-motion/manifest.js` |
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

### HR1. Piccolo, playable combat set  (status: partial)
```
[paste Shared style header]
ASSET: Piccolo's full playable clip set as real animated sheets (today: static views,
procedural lean/flash/tip-over). Walk exists (npc-walks/piccolo.png); keep it.
CLIPS (frames per direction): idle 4, run/dash 4, punch 4, kick 4, Ki shot 3, Ki charge 4,
Special Beam Cannon two-finger charge 4, beam release 4, hurt 2, KO 4. 33 frames x 4.
Piccolo keeps his turban, cape, antennae and armour seams in EVERY direction, including the
side views (the old draft side views lost the turban and were rejected).
GRID: 128x192, one sheet per clip, rows down/up/left/right. Left drawn separately (cape
and turban are asymmetric in 3/4).
ANCHORS per frame: feet, centre, left hand, right hand, fingertips (beam muzzle).
FPS: idle 5 loop, run 12 loop, punch/kick 14, Ki 12, charge 8 loop, beam 10, hurt 10, KO 8.
REFERENCES: cast.webp (piccolo), npc-walks/piccolo.png, goku-toon sheets for grid/timing.
ACCEPT: next to Goku at gameplay size: same outline weight, head-third proportions; no
legacy pixel; feet baseline stable.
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
```

### HR3. Earth enemy pack: bandit, thug, ninja, soldier, brute  (status: partial)
```
[paste Shared style header]
ASSET: five enemy sheets with drawn cycles (today: a static pose plus procedural motion
and runtime hue-shifted variants).
CLIPS (frames per direction, per enemy): idle 4, walk 6, telegraph 3, attack 4, hurt 2,
KO 4 = 22 (telegraph 2 minimum). 5 enemies x 22 x 4 directions = 440.
Each enemy needs its OWN silhouette and costume (bandit: bandana and knife; thug: heavy
build, club; ninja: slim, mask, short blade; soldier: helmet, rifle-less stance; brute:
wide, bare arms). Do not recolour one body. Provide a second palette swatch per enemy
for the region variants instead of a runtime hue filter.
GRID 128x192. ANCHORS: feet, centre, weapon hand.
REFERENCES: encounter-motion/hooded-raider.webp, mohawk-brawler.webp, blue-wolf.webp
(the approved toon enemy benchmark), bandit-telegraph.webp, brute-telegraph.webp.
ACCEPT: five distinct silhouettes at gameplay size; each cycle reads without the
procedural wobble.
```

### HR4. Saibaman  (status: partial)
```
[paste Shared style header]
ASSET: Saibaman full set. Today idle is a held pose, walk 2 frames, hurt a tilt, KO a
procedural fade. CLIPS per direction: idle 4, walk 6 (hunched scuttle),
hurt 2, KO 4 (shrivels, falls) = 16 minimum x 4 directions = 64 (telegraph 2 and attack 3 are
extras if the current attack art is weak).
CELL 128x192. ANCHORS: feet, centre, head (the Saibaman is explosive, mark chest).
REFERENCES: saiyan-bosses/saibaman.webp + saibaman.json.
ACCEPT: keeps the green-skin, small, wide-eyed design; no dither.
```

### HR5. Boss recovery clips: Raditz, Nappa, Vegeta, Piccolo (sparring)  (status: partial)
```
[paste Shared style header]
ASSET: a "recovery" clip (3 frames per direction, 6 fps, no loop) for each: the beat after
an attack where the boss is open (arm still extended, weight forward, shaking off).
DIRECTIONS: down, up, left, right. CELL 128x192. ANCHORS: feet, centre, hands.
REFERENCES: encounter-motion/saiyan-nappa.webp, saiyan-vegeta.webp, raditz and Piccolo
rows in encounter-motion/manifest.js, vegeta-toon.webp.
ACCEPT: frame 0 continues the last attack frame; frame 2 blends into idle frame 0.
```

---

# Part 2. Main cast in cutscenes

Source: `docs/CUTSCENES.md` row ids shown in each block.

### CS-G6. Real talk frames for the main cast  (status: placeholder)  (about 20 scenes: kidnap, finisher, saiyan-beats, afterlife, kingkai-meet and every Namek dialogue scene)
```
[paste Shared style header]
ASSET: real talk clips. The current talk sheets (assets/cast-toon/talk.webp) equal idle and
only bob. Draw mouth and gesture frames for Goku, Raditz, Gohan, Piccolo, Krillin, Vegeta,
Nappa.
PER CHARACTER: talk A (mouth open, small gesture), talk B (mouth mid, hand gesture), talk C
(mouth closed, head tilt), emphasis (mouth wide, arm out). 4 frames, 6 fps, loop A-B-C,
emphasis on cue. DIRECTIONS: down, left, right. CELL 128x192 (Vegeta/Nappa follow
toon-manifest.json). ANCHORS: feet, centre, head.
REFERENCES: talk.webp, kidnap-cast.json, each character's idle sheet from the table.
ACCEPT: body, outfit and baseline identical to idle; only mouth, eyes, head and arms change.
```

### CS-E1. Piccolo shielding with arms spread  (status: placeholder)  (saiyan-beats, namek-frieza-second)
```
[paste Shared style header]
ASSET: Piccolo planted with both arms spread wide, cape flared, facing a threat.
POSE: step in (1), arms spread (2 hold), brace under hit (1, cape whipped), recover (1).
DIRECTIONS: down, up, left, right. 5 frames; hold loops 5 fps, others 10 fps. CELL 128x192.
ANCHORS: feet, centre, left hand, right hand, head. REFERENCES: cast.webp (piccolo).
ACCEPT: arms span the cell; cape and turban match cast.webp; feet stable.
```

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
```

### CS-B2. Goku raising his arms to gather energy  (status: placeholder)  (saiyan-beats)
```
[paste Shared style header]
ASSET: Goku arms raised, palms up. POSE: kneel 1, rise 2, arms-up hold A/B 2, face tilted up,
eyes shut, effort in the face.
DIRECTIONS: down, up, left, right. 5 frames, 6 fps, hold loops. CELL 128x192.
ANCHORS: feet, centre, both hands. REFERENCES: goku-idle.png, goku-charge.png,
goku-hurt.png, goku-beamcharge.png. ACCEPT: hands clearly above head; no energy drawn.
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
```

### CS-C2. Vegeta hit by the Spirit Bomb  (status: placeholder)  (saiyan-beats)
```
[paste Shared style header]
POSE: brace, arms crossed 1; pushed back, arched, yelling 2; knocked down, torn scorched
armour, dizzy 1. No energy or smoke drawn.
DIRECTIONS: left, right. 4 frames; hold 0.4/0.2/0.2/1.0 s; no loop. CELL 128x192.
ANCHORS: feet, centre, chest (impact), head. REFERENCES: vegeta-toon.webp, vegeta-hurt.png,
vegeta-ko.png. ACCEPT: ends on the existing KO pose so the cut is invisible.
```

### CS-C3. Vegeta finger blast  (status: placeholder)  (saiyan-beats)
```
[paste Shared style header]
POSE: arm extended, index finger out, other arm back, torso twisted, cold stare. Aim 1, fire
recoil 1, hold 1. DIRECTIONS: left, right, down. 3 frames, 8 fps. CELL 128x192.
ANCHORS: feet, centre, FINGERTIP as muzzle, other hand.
REFERENCES: vegeta-toon.webp, toon-manifest.json. ACCEPT: muzzle anchor on every frame.
```

### CS-C4. Vegeta energy-ball throw  (status: placeholder)  (saiyan-beats)
```
[paste Shared style header]
POSE: palm up 1, lifts and throws overhead 2, follow-through grin 1. No ball drawn.
DIRECTIONS: down, up, left, right. 4 frames, 10 fps. CELL 128x192.
ANCHORS: feet, centre, throwing hand (ball spawn), other hand.
REFERENCES: vegeta-toon.webp, toon-manifest.json.
```

### CS-E2. Piccolo two-finger charge  (status: placeholder)  (finisher)
```
[paste Shared style header]
POSE: raise 1, fingers to forehead hold A/B 2 (slight sway), thrust forward 1.
DIRECTIONS: left, right, down. 4 frames; hold loops 4 fps, thrust 12 fps. CELL 128x192.
ANCHORS: feet, centre, fingertips (muzzle), other hand. No beam baked in.
REFERENCES: cast.webp (piccolo), goku-beamcharge.png.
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
```

### CS-A2. Raditz pinned and hit  (status: missing)  (finisher)
```
[paste Shared style header]
POSE: held from behind, arms pulled back, strained 1; taking the beam hit, arched, hair
whipped back 1 (side-lit, cooler shadow tone); collapsing onto one knee 1.
DIRECTIONS: left, right, down. 3 frames; hold 1.0/0.25/0.6 s; no loop. CELL 128x192.
ANCHORS: feet, centre, both hands, chest (impact). REFERENCES: raditz-motion.webp, cast.webp.
```

### CS-F1. Great Ape fall after the tail cut  (status: missing)  (saiyan-beats)
```
[paste Shared style header; cell override 256x320, feet (128,310)]
ASSET: the Great Ape toppling after its tail is cut. The earlier draft tumbled mid-air and
cropped the head; do not repeat that.
POSE: stagger 1, knees buckle 1, slow forward topple with flailing arms (head fully in the
cell) 2, crash onto back or side 1, lie still 1. The baseline follows the ground.
DIRECTIONS: left, right, down. 6 frames, 6 fps, no loop, hold last.
ANCHORS: feet every frame, centre, head, tail stump.
REFERENCES: great-ape.webp + great-ape.json, vegeta-toon.webp.
ACCEPT: head never cropped; same grid as great-ape.json.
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
```

### CS-G1. Yajirobe sword slash  (status: placeholder)  (saiyan-beats)
```
[paste Shared style header]
POSE: draw back 1, diagonal slash 2, follow-through 1, recover 1; sword inside the cell.
DIRECTIONS: left, right (drawn separately). 5 frames, 12 fps, no loop. CELL 128x192.
ANCHORS: feet, centre, hands, sword tip. REFERENCES: yajirobe.webp + yajirobe.json.
```

### CS-G2. Pod and flight landings: Nappa, Vegeta, Goku, Raditz  (status: placeholder)  (saiyan-beats)
```
[paste Shared style header]
NAPPA / VEGETA: out of a crash-landed pod: crouch drop 1, stand tall arms folded 1, look
around 1 (+1 spare). GOKU / RADITZ: flight landing: descend feet-first 2, knee-bend land 1,
rise to idle 1.
DIRECTIONS: down, left, right. 4 frames each, 8 fps, no loop. CELL 128x192. ANCHORS: feet,
centre. OPTIONAL PROP (own PNG, 192x192): crashed open Saiyan pod, 3/4 view.
REFERENCES: vegeta-toon.webp, nappa-toon.webp, goku-fly.png, raditz-motion.webp.
```

### CS-G3. Kami  (status: missing)  (afterlife)
```
[paste Shared style header]
ASSET: Kami, currently voice-only. Original design: tall elderly green guardian, white robe,
long staff, calm face, antennae. Do NOT copy official art.
DELIVER: (a) dialogue portrait, 3 expressions (neutral, speaking, stern), 160x160; (b) sprite
idle 4 frames (4 fps loop) and talk 2 frames (5 fps loop), down/left/right, 128x192, floats
slightly. ANCHORS: feet, centre, head.
REFERENCES: king-yemma.webp, king-kai.webp, cast.webp (Piccolo, shared species).
ACCEPT: sits beside King Yemma at the same scale.
```

### CS-G4. Bubbles talk reaction  (status: missing)  (kingkai-meet)
```
[paste Shared style header]
POSE: talk A/B 2 (mouth, head tilt), startled hop-back 1, laugh 2.
DIRECTIONS: left, right, down. 5 frames, 6 fps talk loop. CELL: bubbles-run.json's declared
cell. ANCHORS: feet, centre, head. REFERENCES: bubbles.webp, bubbles-run.png,
bubbles-run.json, king-kai.webp.
```

### CS-G5. Ogre Guide  (status: placeholder)  (afterlife)
```
[paste Shared style header]
ASSET: the Ogre Guide as a real atlas (today procedural canvas art). KEEP the current design:
teal skin, cream horns, tusks, lantern pole (see the ogre draw in otherworld.js).
CLIPS: idle 4 (5 fps), walk 6 x 4 directions (8 fps), talk 2 (6 fps), bow 3. Portrait
160x160, neutral and talking. CELL 128x192. ANCHORS: feet, centre, lantern, head.
REFERENCES: king-yemma.webp, king-kai.webp, bubbles.webp, a screenshot of the current ogre.
ACCEPT: lantern pole inside the cell; outline and shading match king-yemma.webp.
```

### CS-H1. Nail injury pose  (status: placeholder)  (namek-nail)
```
[paste Shared style header]
POSE: kneeling, hand to the wound, breathing hard 2 (3 fps loop); slumped, fading 2 (no loop).
DIRECTIONS: left, right, down. CELL: nail.png's cell. ANCHORS: feet, centre, head, wound.
REFERENCES: namek-elder/nail.png, guru.png, cast.webp.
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
```

---

# Part 3. Bosses

### BS1. Boss gap filler: Frieza (1st), Recoome, Burter, Jeice, Captain Ginyu, Zarbon, Zarbon beast  (status: unverified)
```
[paste Shared style header]
BEFORE DRAWING: open each boss's manifest (encounter-motion/<id>.js) and list which of the
AGENTS §3 boss clips are missing (telegraph, attack, recovery, hit, defeat). frieza-first.js
says "Partial: profile cel artwork is mirrored for the symmetric costume".
DRAW ONLY WHAT IS MISSING. Default expectation: recovery clip, 3 frames x 4 directions, 6 fps,
no loop, per boss; and a hand-drawn left profile where it is mirrored.
CELL 128x192 (Zarbon beast and large forms at their declared cell). ANCHORS: feet, centre,
hands, muzzle.
REFERENCES: encounter-motion/frieza-first.webp, ginyu-recoome.webp, ginyu-captain.webp,
frieza-zarbon.webp, ginyu-guldo.webp (Complete benchmark, with anchors).
ACCEPT: matches the boss's current face and colours exactly.
```

### BS2. Great Ape gameplay clips: stomp, tail swat, hurt  (status: partial)
```
[paste Shared style header; cell 256x320, feet (128,310)]
CLIPS: stomp 5, tail swat 5, hurt 2 = 12 frames. DIRECTIONS: down, left, right.
FPS: stomp 8, swat 10, hurt 10. ANCHORS: feet, centre, head, both fists, tail tip.
REFERENCES: great-ape.webp + great-ape.json. ACCEPT: same body and 3.1x Goku scale; the head
is never cropped.
```

### BS3. Gohan moon transformation and Great Ape  (status: partial)  (gohan-moon)
```
[paste Shared style header]
ASSET: gohan-moon is one static 512x512 image (assets/gohan-great-ape/moon-poses.webp).
Draw: Gohan looks up at the moon 1, tense 1, swelling/fur 2, half-ape 1, full-ape roar 1,
ape idle 4 (loop) = 10 frames, one front-ish view. CELL: declare yours (suggest 256x320 like
great-ape.json). ANCHORS: feet, centre, head.
REFERENCES: gohan-great-ape/moon-poses.webp, gohan-idle.png, great-ape.webp.
```

---

# Part 4. NPCs

### NP1. Bulma, Roshi, ChiChi  (status: partial)
```
[paste Shared style header]
ASSET: real sheets (today one static view with procedural breathing and a mirrored left).
CLIPS per character: idle 4 (4 fps loop), talk 4 (6 fps loop) = 8 frames x 4 directions.
Each keeps outfit, hair and build from cast.webp. Left drawn separately (asymmetric hair,
staff).
CELL 128x192. ANCHORS: feet, centre, head, hands.
REFERENCES: cast.webp (bulma, roshi, chichi views), cast-toon/manifest.js.
```

### NP2. Villagers x7  (status: partial)
```
[paste Shared style header]
ASSET: idle 4 + talk 3 per villager (farmer, grandpa, granny, chef, girl, kid, masked) x 4
directions. Walk sheets already exist (npc-walks/*.png); keep them and match their style and
cell. CELL 128x192. ANCHORS: feet, centre, head.
REFERENCES: npc-walks/*.png + manifest.json, cast.webp.
```

### NP3. Dende talk and fuller walk  (status: partial)
```
[paste Shared style header]
CLIPS: talk 2 (6 fps loop), walk 6 (replaces 3) x 4 directions. CELL 128x192.
ANCHORS: feet, centre, head. REFERENCES: namek-village/dende-idle.png, dende-talk.png,
dende.json.
```

### NP4. Nail toon redraw  (status: partial)
```
[paste Shared style header]
Today Nail is tall and realistic and front-only. Redraw in chunky toon proportions (head about
a third), keeping his face, armour and Namekian colours. CLIPS: idle 4, walk 6, guard 2,
talk 2 = 14 x 4 directions. CELL 128x192. ANCHORS: feet, centre, head.
REFERENCES: namek-elder/nail.png, guru.png, cast.webp (Piccolo).
```

### NP5. King Kai  (status: partial)
```
[paste Shared style header]
Single image today. CLIPS: idle 4, talk 4, hop 4 = 12 x 3 directions (down, left, right).
CELL 128x192 (his own scale, declare if different). ANCHORS: feet, centre, head, antennae.
REFERENCES: otherworld/king-kai.webp.
```

### NP6. King Yemma  (status: partial)
```
[paste Shared style header]
Seated giant, single front view. CLIPS: idle 4, talk 4, stamp 2 = 10 frames. CELL: declare
yours (current art is 386x360). ANCHORS: feet/base, mouth, hands.
REFERENCES: otherworld/king-yemma.webp.
```

### NP7. Master Ren, toon redesign  (status: legacy-pixel)
```
[paste Shared style header]
ASSET: Cedar Village mentor, currently legacy pixel (assets/mentor.webp, 192x192 front-only).
Keep his role and identity (read the mentor draw in the game for details); draw him in toon.
CLIPS: idle 4, talk 4, greet 3, walk 6 x 4 directions. CELL 128x192. ANCHORS: feet, centre.
REFERENCES: mentor.webp, npc-walks/villager-1.png (nearest villager; he must NOT look like one).
```

### NP8. Master Sora, toon redraw  (status: legacy-pixel)
```
[paste Shared style header]
ASSET: East Dojo master, currently 64x96 palette-reduced pixel. Keep his identity.
CLIPS (27 per direction set): walk 6 x 4 directions, idle 4, talk 4, bow 3, demonstration
strike 4, hurt 2, knockdown 4. CELL 128x192. ANCHORS: feet, centre, hands.
REFERENCES: campaign-cast/master-sora/master-sora.png + manifest.js.
```

### NP9. Training dummy  (status: placeholder)
```
[paste Shared style header]
Prop: toon wooden/sandbag dummy, idle 1, hit wobble 3, broken 1. CELL 128x192, front view,
feet baseline. REFERENCES: the training dummy in the Earth dojo (screenshot).
```

---

# Part 5. World art

The "Cartoon restyle: world art" task is in progress. Re-check each WD row against what it lands; do not commission a piece that task already delivered. Benchmark for toon scenery: `assets/buildings-toon/*.webp`.

### WD1. Ground tiles per biome  (status: legacy-pixel / in progress)
```
[paste Shared style header; ignore character lines]
ASSET: seamless ground tile sets, top-down 3/4, soft toon grass/earth, 3 px outline only at
edges, no noise. 6 tiles per biome (base, 2 variants, edge to path, edge to water, corner):
Earth grass, Earth desert, Earth snow, city paving, Namek (blue-green grass, green-tinted
soil), Other World clouds. 48 tiles, 64x64 each, tile-safe.
REFERENCES: ground-textures.png, ground-textures.js, buildings-toon/*.webp for palette.
```

### WD2. Terrain pieces  (status: legacy-pixel, verify)
```
[paste Shared style header; ignore character lines]
Bridges (wood, stone), cliff lip, cliff wall, stairs, waterfall: 2 variants each, with
matching 3 px outlines and top-left light. 12 pieces, size matches assets/terrain/*.png.
REFERENCES: assets/terrain/*.png.
```

### WD3. Props and forest detail  (status: partial)
```
[paste Shared style header; ignore character lines]
30 props: trees (4), bushes (3), rocks (4), flowers, fence, signs, crates, barrels, lamps,
banners, tents, campfire, boulders. Each with a soft foot shadow, transparent PNG, native
size at gameplay scale (no scaling). One atlas + manifest.
REFERENCES: world-props.webp, forest-detail.webp, scenery-atlas.webp.
```

### WD4. Interiors  (status: placeholder/partial)
```
[paste Shared style header; ignore character lines]
Five top-down 3/4 room backdrops with separate prop PNGs: Kame House, Capsule Corp lab,
gravity ship, Namek elder hall, Namek hut. Walkable floor area marked in the manifest.
Backdrop 960x540, props transparent. REFERENCES: buildings-toon/*.webp, namek-scenery/*.webp.
```

### WD5. Dojo hall and courtyard  (status: placeholder, SVG)
```
[paste Shared style header; ignore character lines]
Repaint dojo-hall.svg and dojo-courtyard.svg as toon raster backdrops, same layout and
walkable areas, 960x540. REFERENCES: assets/dojo-hall.svg, dojo-courtyard.svg,
buildings-toon/dojo.webp.
```

### WD6. Other World  (status: partial)
```
[paste Shared style header; ignore character lines]
King Kai's small planet (ground ring, tree, house), Snake Way segment tiles, cloud and halo
tiles, Yemma's court floor. About 20 tiles/pieces. REFERENCES: otherworld/*, king-kai.webp.
```

### WD7. Namek zones  (status: partial)
```
[paste Shared style header; ignore character lines]
Extra Namek tiles beyond namek-scenery: water edge, shoal, rocky ridge, crater, ship-wreck
ground; 12 tiles. REFERENCES: namek-scenery/*.webp, namek-flight/namek-shore.webp.
```

---

# Part 6. UI, HUD, icons, items

Audit note: the UI was not visually reviewed here; start with a screenshot comparison before commissioning.

### UI1. HUD kit  (verify)
```
[paste Shared style header; ignore character lines]
Health, Ki and XP bars (frame + fill), form badges (base, SSJ), party portrait frames, level
chip: 20 elements, rounded chunky, 3 px outline, top-left light. REFERENCES: a screenshot of
the current HUD.
```

### UI2. Dialogue portraits  (partial)
```
[paste Shared style header; ignore character lines]
16 portraits x 3 expressions (neutral, talking, hurt), 160x160: Goku, Gohan, Raditz, Piccolo,
Krillin, Bulma, Roshi, ChiChi, Vegeta, Nappa, Kami, King Kai, Yemma, Dende, Nail, Guru.
REFERENCES: raditz-ssj-portrait.webp, encounter-motion/frieza-first-portrait.webp,
namek-wishes/porunga-portrait.png.
```

### UI3. Item and inventory icons  (partial)
```
[paste Shared style header; ignore character lines]
14 icons 64x64: training weights, charms (see docs/items-and-dojo-quest.md), 7 dragon balls,
scouter, empty slot frame. REFERENCES: master-art-pack/20_items_ui/*.
```

### UI4. Touch controls and menu buttons  (verify)
```
[paste Shared style header; ignore character lines]
D-pad, 5 action buttons, menu button, 8 menu frame pieces; normal and pressed: 14 elements.
```

### UI5. Map markers and quest icons  (placeholder)
```
[paste Shared style header; ignore character lines]
Minimap diamond, edge arrow, quest start/active/done, shop, save, dojo, enemy camp, boss:
10 icons 32x32.
```

### UI6. Title and chapter cards  (missing/verify)
```
[paste Shared style header; ignore character lines]
Title logo, chapter card frame, 3 save slot frames: 5 elements. Original logo, no official
marks.
```

---

# Part 7. Effects (currently procedural or legacy-pixel)

Effects stay out of character atlases. Each has its own origin and timing.

### FX1. Auras  (legacy-pixel, pixel-aura.js)
```
[paste Shared style header; ignore character lines]
Four auras (normal white, Super Saiyan gold, blue, Kaioken red) x 8-frame loop, soft toon
flame layers, 128x192 cell, centred on the feet anchor, drawn BEHIND the body.
REFERENCES: hero-animation/charge-aura.png, charge-ssj-matched-24.png.
```

### FX2. Impacts and explosions
```
[paste Shared style header; ignore character lines]
Small (64x64), medium (128x128), large (256x256) bursts x 8 frames, no smoke baked in.
```

### FX3. Spirit Bomb orb
```
[paste Shared style header; ignore character lines]
Grow 6 frames, hold 4 loop, throw loop 2; blue-white, 256x256 cell, centre origin.
```

### FX4. Smoke, dust, scorch, debris
```
[paste Shared style header; ignore character lines]
Puff x 6, dust ring x 4, scorch mark (1), rubble x 5: 16 pieces.
```

### FX5. Great Ape roar shockwave and stomp dust
```
[paste Shared style header; ignore character lines]
Roar ring 6 frames, stomp dust 8 frames, 256x128 cell, ground-plane ellipse.
```

### FX6. Beam variants
```
[paste Shared style header; ignore character lines]
Body, tip and impact for blue, gold, pink (Nappa blast) and death-beam: 8 frames per
variant. REFERENCES: beam-body.webp, beam-plasma.webp, cinematic-kamehameha-continuous.svg.
Continuous white-hot core, layered plasma, no tiled motif.
```

### FX7. Namek wish light
```
[paste Shared style header; ignore character lines]
Light pillar 4 frames, sky glow 3, sparkle 3: 10 frames, wide cell.
```


---

## Priority order (whole game)

Ranked by how much of the game players see, then by how many scenes an asset fixes. Order of tiers: hero and common enemies, main cast in cutscenes, bosses, NPCs, world and UI, effects.

| Rank | Assets | Why | Scenes / areas unblocked |
|---|---|---|---|
| 1 | HR3 Earth enemy pack | most-seen enemies; motion is procedural | 3 areas, every Earth fight |
| 2 | HR1 Piccolo playable | playable fighter with no combat art | 3 areas |
| 3 | HR2 Gohan playable | playable fighter with single-pose actions | 5 areas |
| 4 | HR4 Saibaman, HR5 boss recovery clips | common fights, §3 boss minimum | 1 chapter + 4 fights |
| 5 | CS-G6 talk frames, UI2 portraits | every dialogue shows them | about 20 scenes |
| 6 | CS-E1 Piccolo shield | one asset, two scenes | 2 scenes |
| 7 | CS-A1 Raditz carry | the most visible open item in the opening story | 1 scene (kidnap) |
| 8 | Spirit Bomb group: CS-D1, CS-B2, CS-C2, CS-C1, CS-C3, CS-C4, FX3 | largest single gap | 1 scene (saiyan-beats) |
| 9 | Finisher group: CS-E2, CS-B1, CS-A2 | fixes all open poses of one scene | 1 scene (finisher) |
| 10 | CS-F1, CS-F2, BS2, FX5 (Great Ape) | boss spectacle | 1 fight, 1 scene |
| 11 | CS-H2 Porunga, CS-H1 + NP4 Nail, NP3 Dende | Namek set pieces | 4 scenes |
| 12 | BS1 other bosses, CS-G3 Kami, CS-G5 Ogre, CS-G4 Bubbles | story bosses and other-world scenes | 4 scenes |
| 13 | NP1, NP2, NP5, NP6 stationary NPCs | idle/talk polish | many areas |
| 14 | NP7, NP8 masters (legacy pixel) | style mismatch in two towns | 2 areas |
| 15 | WD1-WD7 world art | after the world restyle task lands | all areas |
| 16 | UI1, UI3-UI6 | after a screenshot comparison | every screen |
| 17 | FX1, FX2, FX4, FX6, FX7, CS-G1, CS-G2, BS3, NP9 | polish | various |

## Totals

See the summary table: 58 assets (one request each), 2,360 frames/tiles/elements in total (the three tables above are generated from the same list). Cutscene-only items: 21 assets, 443 frames. Frames for HR3 and HR4 use the minimum counts in the prompts; the stretch frames mentioned there are extra.

## How to deliver

- Drop files in `assets/incoming-art/<id>/` (new folder, one per request id, e.g. `assets/incoming-art/CS-A1/`). Do not edit existing assets.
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
