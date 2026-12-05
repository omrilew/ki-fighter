# Character and NPC Audit

Audit date: 2026-12-03 (branch `char-audit`). It measures every character that can be drawn in a chapter against `AGENTS.md` §1–§5.
Method: each chapter test (cedar, raditz, gohan, snake, kai, saiyans, expedition, gravity, namek, patrol, moori, elder, relay, guldo, dodoria) was started in Chromium while every `drawImage` on the game canvas was logged. Enemy lists came from `KiGame.enemies()`. Sheet sizes and manifests were read directly from `assets/`.

Legend. **Style**: toon = chunky cartoon (current direction); pixel = legacy GBA-style pixel art; single = one illustrated image with no cell grid. **Dirs**: D/U/L/R rows in the sheet (`L=mirror` means left is drawn as mirrored right). **Clips**: what exists compared with the §3 minimum for the role.

## 1. Playable fighters

| ID | Where | Render path / atlas | Style | Cell | Dirs | Clips present | Missing vs §3 | Status |
|---|---|---|---|---|---|---|---|---|
| goku | Everywhere (default fighter) | `drawActiveFighter` → `drawPackedHero`, `assets/goku-toon/*` via `KiHeroToonManifest` | toon | 128x192 | D/U/L/R | idle, walk, run/dash, fly, punch, kick, ki shot, charge, beam gather, beam release, hurt, KO, get-up, SSJ set, transformation | — | Complete |
| gohan | Gohan training (Earth), Saiyan arrival, Moori, Grand Elder | `drawActiveFighter` → `character()` → `KiCast.draw('gohan')`; `cast-toon/gohan-{idle,walk,fly}.png` + `gohan-actions.webp` | toon | 128x192 | D/U/L/R | idle 4f, walk 6f, fly 4f; charge, masenkoGather, masenkoRelease, punch, kick, kiShot, hurt, KO, dash as **one held key pose each** | Multi-frame action clips (punch/kick/ki/Masenko/hurt/KO/dash are single frames); no per-frame hand anchors in the manifest | **Partial**: fixed to render on Namek (see §4) |
| piccolo | Earth, while playable before the Saiyan battle (Q to switch) | `drawActiveFighter` → `character()` → `KiCast.draw('piccolo')`; `cast-toon/cast.webp` static views + `npc-walks/piccolo.png` | toon | static views ~65–79x122; walk 128x192 | D/U/R (L=mirror); walk D/U/L/R | idle (procedural breathing), walk 6f; attacks, hurt and KO are procedural lean, flash and tip-over of the static view | punch, kick, ki shot, charge, beam (Special Beam Cannon), hurt, KO, dash | **Partial**: before this branch he was drawn as legacy pixel Goku |

## 2. Story NPCs and allies

| ID | Where | Render path / atlas | Style | Cell | Dirs | Clips | Moves? | Gaps |
|---|---|---|---|---|---|---|---|---|
| goku (cutscene actor) | Namek shore and hideout scenes, Saiyan arrival, Other World, relay scenes | `KiCast.draw('goku')` → `goku-toon/goku-{idle,walk,fly}.png` (since this branch) | toon | 128x192 | D/U/L/R | idle 4f, walk 6f, fly 4f, talk (idle + bob), lean, fall | yes | none for scene use. It was previously a chibi static view with different proportions from gameplay Goku |
| gohan (follower / kid) | Earth story follower, kidnapping, Gohan training cut-ins | `KiCast.draw('gohan')` | toon | 128x192 | D/U/L/R | idle, walk, fly, talk, actions; `cry` uses static view | yes | cry is a static view |
| raditz (ally / partner) | Snake Way, King Kai, Gravity Ship, Namek (companion, relay ally) | `KiStory.drawRaditzCompanion` (`otherworld/raditz-partner-walk.webp`, `campaign-cast/raditz/raditz-atlas.png`), `KiCast.draw('raditz')` static views | toon | 128x192 / static | D/U/L/R walk; static D/U/R | walk 6f, rushTell, rush, kiShot, talk, idle | yes | idle and talk on Namek use the static cast view (procedural breathing) |
| raditz (boss) | Raditz Standoff | `KiEncounterSprites` `story-raditz` (derived from cast views), `KiStory.drawRaditz` | toon | 128x192 | D/U/L/R | idle, walk, telegraph, attack, hurt, KO, charge | yes | no separate recovery clip; frames are pose edits of a static view |
| piccolo (sparring boss) | Raditz/Saiyan training (`piccolo-training`) | `KiEncounterSprites` `story-piccolo` | toon | 128x192 | D/U/L/R | idle, walk, telegraph, attack, hurt, KO, charge | yes | no recovery clip |
| krillin | Expedition prep, Moori shelter, cutscenes | `KiCast.draw('krillin')` static | toon | static ~62x109 | D/U/R (L=mirror) | idle (procedural), talk (bob) | no | Stationary: idle loop and talk reaction are procedural on one view. **Partial** |
| bulma | Kame House, Namek hideout | `KiCast.draw('bulma')` static | toon | static | D/U/R (L=mirror) | idle, talk (procedural) | no | as Krillin |
| roshi | Kame House | `KiCast.draw('roshi')` static | toon | static | D/U/R | idle, talk (procedural) | no | as Krillin |
| chichi | Earth story scenes | `KiCast.draw('chichi')` static | toon | static | D/U/R | idle, talk (procedural) | no | as Krillin |
| dende | Moori's Village rescue and escort, Grand Elder briefing | `KiNamekVillage.body` → `namek-village/dende-{idle,walk}.png` | toon | 128x192 | D/U/L/R | idle 2f, walk 3f | yes | 3-frame walk is minimal; no talk clip |
| nail | Grand Elder gate | `KiNamekElder.draw` → `namek-elder/nail.png` | toon (realistic proportions) | 128x192 | front only | idle, guard (1 frame each) | no | Proportions are tall and realistic rather than chunky; front only. Stationary, so the clip set is acceptable |
| guru | Grand Elder sanctuary | `namek-elder/guru.png` | toon | 128x192 | front only | rest, awakening | no | acceptable (seated, stationary) |
| king-kai | King Kai's planet | `otherworld/king-kai.webp` | toon single | 256x269 image | one view | none (procedural) | no | No manifest grid; no talk/reaction clip |
| bubbles | King Kai chase | `otherworld/bubbles.webp` + `bubbles-run.png` | toon | 192x192 (declared in manifest) | run D/U/L/R | idle (single image), run 6f | yes | idle is a single image; the 192x192 cell is declared, as §2 allows |
| king-yemma | Other World check-in (cutscene) | `otherworld/king-yemma.webp` | toon single | 386x360 | one | none | no | cutscene art only |
| yajirobe | Great Ape finish (cutscene) | `saiyan-bosses/yajirobe.webp` | toon single | 300x256 | left | sword slash | no | cutscene art only; partial |
| master-ren | Cedar Village mentor | `drawWorldObject(mentor)` → `assets/mentor.webp` | **pixel** | 192x192 | front only | idle 2f, greet 2f | no | **Legacy pixel art next to toon world**. Needs a toon redesign |
| master-sora | East Dojo | `drawMasterSora` → `campaign-cast/master-sora/master-sora.png` (`KiMasterSora`) | **pixel** (palette-reduced) | 64x96 | D/U/L/R walk | idle, talk, walk x4, bow, demonstration strike, hurt, knockdown | no | **Legacy pixel art**; the clip set is complete but the style does not match |
| villagers: farmer, grandpa, granny, chef, girl, kid, masked | Cedar Village and city residents (`explore.js` routes) | `KiCast.draw` static views + `KiLibrarySprites.drawNpcWalk` (`npc-walks/*.png`) | toon | static / 128x192 | D/U/R + walk D/U/L/R | idle (procedural), talk, walk 6f | yes | idle and talk are procedural on a static view |

## 3. Enemies and bosses

| ID | Where | Render path / atlas | Style | Cell | Dirs | Clips | Gaps |
|---|---|---|---|---|---|---|---|
| bandit, thug, ninja, soldier, brute (+ region hue variants) | Earth camps, ravines, ridge | `KiLibrarySprites.drawEnemy` → `KiEncounterSprites.draw` → `encounter-motion/<kind>.webp` (+ `<kind>-ko.webp`) | toon | 128x192 | D/U/L/R | idle 4, walk 6, telegraph 3, attack 4, hurt 2, KO fall 6 | HR3 (partial): cycles are cut-out re-poses of the approved art, not redrawn; region variants are runtime CSS hue filters |
| hooded-raider, mohawk-brawler, blue-armored-trooper, blue-wolf, wild-boar, ember-raptor | Earth regions, Gohan training | `KiEncounterSprites` → `encounter-motion/<id>.webp` | toon | 128x192 | D/U/L/R (some right views mirrored, per manifest `sourceViews`) | idle 4, walk 6, telegraph 3, attack 4, hurt 2, KO 4, charge 3 | none for the enemy role |
| frieza-force species (11) | Namek patrols | `KiLibrarySprites` → `frieza-force/<species>/*.png` | toon | 128x192 | D/U/L/R (blue-fin has dedicated left sheets) | idle 4, walk 6, telegraph 3, attack 4, hurt 2, KO 4 | none |
| namek scouts (amber, crest, violet) | Namek village and elder defence | `namek-scout/<id>/*.png` | toon | 128x192 | D/U/L/R | idle, walk, telegraph, attack, hurt, KO | none |
| saibaman | Saiyan arrival | `KiSaiyanArrival.drawEnemy` → `saiyan-bosses/saibaman.webp` | toon | 128x192 | D/U/L/R | idle 1f, walk 2f, attack 3f | **No hurt or KO art**: hurt is a 0.15 rad tilt and KO a procedural tip-over and fade of the idle cel; idle is a held pose. Partial |
| nappa (boss) | Saiyan arrival | `encounter-motion/saiyan-nappa.webp`, `saiyan-bosses/nappa-toon.webp` | toon | 128x192 | D/U/L/R | idle, walk, telegraph, attack, hurt, KO, charge | no separate recovery clip (the attack returns to idle) |
| vegeta (boss) | Saiyan arrival | `encounter-motion/saiyan-vegeta.webp`, `saiyan-bosses/vegeta-*.png` | toon | 128x192 | D/U/L/R | idle, walk, telegraph, attack, hurt, KO, charge, guard, galick | no separate recovery clip |
| great ape (boss) | Saiyan arrival finale | `saiyan-bosses/great-ape.webp` | toon | 256x320 (declared) | D/U/L/R | idle, walk + attack rows (manifest says "partial") | Partial per its manifest |
| gohan great ape (cutscene) | Gohan's moon scene | `gohan-great-ape/moon-poses.webp` | toon | 512x512 | one | transformation poses | cutscene only |
| guldo (boss) | The Ginyu Force Arrives | `KiEncounterSprites` → `ginyu-guldo.webp` + `KiGuldoMotion` | toon | 128x192 | D/U/L/R | idle, walk, telegraph, attack, recovery, hurt, KO, charge, talk; per-frame anchors | Complete |
| dodoria (boss) | Dodoria's Pursuit | `frieza-dodoria.webp` + `KiDodoriaMotion` | toon | 128x192 | D/U/L/R | idle, walk, telegraph, attack, recovery, hurt, KO, charge, talk; anchors | Complete |
| training dummy | Earth dojo / Gohan training | `drawTrainingDummy` (canvas vector) | vector | n/a | n/a | hit wobble | A prop, not a character; vector shapes next to toon art (low priority) |

## 4. Fixed on this branch

1. **Gohan drawn as Goku on Namek (major).** Root cause: once the Namek surface is active, `render()` delegates to `renderOtherWorld(KiNamekFlight)` (the Other World / Gravity Ship / Namek renderer). That renderer hard-coded the player draw as `drawKaiokenHero(p)` → `drawPackedHero`, which is Goku's packed toon atlas. Fighter selection only happened in the Earth renderer's object loop (`fighterIndex===0 ? drawKaiokenHero : character()`). Both renderers now call one `drawActiveFighter()`, which picks art from the active party member and records it in the read-only `KiGame.heroSprite`. Regression test: `tests/active-fighter-sprite-e2e.cjs`.
2. **Playable Piccolo drawn as legacy pixel Goku.** `character()` had no Piccolo branch, so it fell through to the legacy `approvedHero` pixel atlas. Piccolo now uses his own cast art (static views + walk sheet) and never falls back to Goku art. His clip set is still partial (see gaps).
3. **Cutscene Goku vs gameplay Goku mismatch.** `KiCast.draw('goku')` used the chibi static cast view, which has different proportions from the gameplay `goku-toon` sheets. It now uses the gameplay toon idle, walk and fly sheets in every state (talk, lean, fall and flash included). Gohan's talk, lean and fall states also use his toon sheets now, so a scene no longer swaps to the static view mid-dialogue.
4. **Spawn overlaps on Namek.** Bulma stood 12 px from the hideout arrival point, and Raditz stood 12–16 px from the hideout, rally and debrief points, so both overlapped the player at chapter start and after returns. They now keep about one body width (24–26 px) of clearance.

## 5. Remaining gaps (priority order)

| # | Priority | Character | Gap | Why not fixed here |
|---|---|---|---|---|
| 1 | High | master-ren | Legacy pixel art (192x192 front-only) in the toon Cedar Village | Needs an original toon design sheet with idle, talk and greet in 4 directions. A recolor of a villager would read as a duplicate villager |
| 2 | High | master-sora | Legacy pixel 64x96 sheet (palette-reduced) at the East Dojo | Needs a toon redraw of the full clip set (walk x4, bow, demonstration strike, hurt, knockdown) |
| 3 | High | piccolo (playable) | No punch, kick, ki, charge, beam, hurt or KO clips; static views with procedural motion | The master-art-pack draft Piccolo combat sheets (held poses, side views missing the turban) did not meet §1 and were removed from the repository in the asset cleanup; new Piccolo combat art must be drawn |
| 4 | High | gohan (playable) | Actions are single held key poses; no per-frame hand or muzzle anchors for Masenko | Needs multi-frame action art plus an anchor manifest |
| 5 | Medium | saibaman | No hurt or KO clips; 1-frame idle, 2-frame walk | New frames needed |
| 6 | Medium | nappa, vegeta, raditz, piccolo-spar | No dedicated recovery clip (bosses need telegraph, attack, recovery, hit, defeat) | Needs new recovery frames, or an explicitly documented reuse of idle frames 0–2 as recovery |
| 7 | Medium | krillin, bulma, roshi, chichi, raditz (idle), villagers (idle) | Stationary NPCs are a single static view with procedural breathing and talk bob; left is a mirror | Needs illustrated idle and talk frames |
| 8 | Medium | nail | Tall realistic proportions next to chunky toon cast; front view only | Needs a toon redraw |
| 9 | Low | king-kai, bubbles idle, king-yemma, yajirobe | Single illustrations outside the cell contract | Cutscene and stationary use only; give them a manifest or redraw |
| 10 | Low | dende | 3-frame walk, no talk clip | Minimal but readable |
| 11 | Low | earth enemy pack (bandit/thug/ninja/soldier/brute) | The pack manifest says "static pose with procedural motion" | Works in play; illustrated cycles would be better |
| 12 | Low | `character()` legacy Goku layers | Legacy pixel hero code (`approvedHero`, `polishedHero`, `normalMovementAtlas`, SSJ pixel atlases) is still in `character()`. The hero no longer reaches it, but it remains a dormant second render path | Remove it in a dedicated cleanup with the hero-render tests |
| 13 | Low | training dummy | Canvas vector prop | Prop, not a character |
| 14 | Info | `campaign-cast/npc-atlas.png`, `opening-atlas.png` | Legacy pixel NPC atlases are still loaded by `story-mode.js`. They are only used for actors without cast art, and no current actor needs them | Remove once confirmed unused |
