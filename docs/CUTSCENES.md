# Cutscene log

Every cutscene is listed here. Each row shows the scene's code location, its status and the known problems from the 2026-12 review. When a cutscene is re-staged and merged, its row moves to Done and gets a "Fix record" section below. Known problems stay in the row until they are fixed, never removed silently.

## Log

| ID | Scene | Code | Status | Known problems (from 2026-12 review) | Fixed in |
|---|---|---|---|---|---|
| kidnap | Raditz kidnaps Gohan | story-mode.js `startKidnap` (~672) | In progress (Batch A1: cutscene director) | camera never moves; HUD stays on; cast frozen; grab is an 8px slide | — |
| finisher | Raditz finisher | story-mode.js `beginFinisher` (~482) | Needs work | static staging, no camera, weak effects | — |
| afterlife | Arrival in Other World | otherworld.js `startChapter` (~161) | Needs work | "K"/"O" placeholder letters; Yemma cropped | — |
| kingkai-meet | Meet King Kai | otherworld.js (~232) | Needs work | static, poses missing | — |
| kingkai-grad | King Kai graduation | otherworld.js (~253) | Needs work | static, poses missing | — |
| return | Return to Earth | otherworld.js (~132) | Needs work | review pending detail | — |
| saiyan-beats | Saiyan arrival battle beats | saiyan-arrival.js (89, 96, 106, 114, 120, 131) | Needs work | Great Ape only ~1.5x Goku height; weak Spirit Bomb; Nappa dies with no blast | — |
| gohan-moon | Gohan moon transformation | gohan-training.js (~215) | Needs work | static staging | — |
| namek-landing | Namek arrival | namek-surface.js (~142) | Needs work | character overlaps | — |
| namek-village | Namek village | namek-village.js (~58) | Needs work | character overlaps | — |
| namek-elder | Grand Elder audience | namek-elder.js (~51) | Needs work | overlaps | — |
| namek-relay | Namek relay | namek-relay.js (~87) | Needs work | overlaps | — |
| ship-launch / ship-arrival | Ship flight | namek-flight.js (103, 358) | Good (reference quality) | none; keep as the reference | — |
| road-run | Road run | story-mode.js | Good (reference quality) | none; keep as the reference | — |

## Fix record

Add one entry per re-staged cutscene, newest first, using this template.

### <id> — <date>
- PR / commit:
- What was wrong:
- What changed (camera, staging, effects, sound):
- Test: tests/<file>.cjs
- Proof: screenshot / contact sheet path
- Still open:

## Root causes

- **No cutscene engine.** Each scene drives its own timers, camera and HUD state, so the director cannot be shared.
- **No pose art for the cast.** Cast poses come from the owner's drawings; until they arrive, scenes stay static.
- **No blocking or scale rules.** Positions and relative heights are set per scene, so characters overlap and scale drifts.
- **Effects are gameplay primitives.** Scenes reuse the combat effects, which are not framed for cinematic beats.
- **No audio direction.** Scenes have no cue plan for music, stingers or voice.
