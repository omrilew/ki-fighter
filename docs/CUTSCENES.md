# Cutscene log

Every cutscene is listed here. Each row shows the scene's code location, its status and the known problems from the 2026-12 review. When a cutscene is re-staged and merged, its row moves to Done and gets a "Fix record" section below. Known problems stay in the row until they are fixed, never removed silently.

## Log

| ID | Scene | Code | Status | Known problems (from 2026-12 review) | Fixed in |
|---|---|---|---|---|---|
| kidnap | Raditz kidnaps Gohan | story-mode.js `startKidnap` (~672) | Re-staged, awaiting owner review | was: camera never moves; HUD stays on; cast frozen; grab is an 8px slide. Open: no cast grab/carry pose art yet | Batch A (cutscene director) |
| finisher | Raditz finisher | story-mode.js `beginFinisher` (~482) | Needs work | static staging, no camera, weak effects | — |
| afterlife | Arrival in Other World | otherworld.js `startChapter` (~161) | Needs work | "K"/"O" placeholder letters; Yemma cropped | — |
| kingkai-meet | Meet King Kai | otherworld.js (~232) | Needs work | static, poses missing | — |
| kingkai-grad | King Kai graduation | otherworld.js (~253) | Needs work | static, poses missing | — |
| return | Return to Earth | otherworld.js (~132) | Needs work | review pending detail | — |
| saiyan-beats | Saiyan arrival battle beats | saiyan-arrival.js (89, 96, 106, 114, 120, 131) | Needs work | Great Ape only ~1.5x Goku height; weak Spirit Bomb; Nappa dies with no blast. Raditz uses a dedicated airborne pose during the diversion. | — |
| gohan-moon | Gohan moon transformation | gohan-training.js (~215) | Needs work | static staging | — |
| namek-landing | Namek arrival | namek-surface.js (~142) | Needs work | character overlaps | — |
| namek-village | Namek village | namek-village.js (~58) | Needs work | character overlaps | — |
| namek-elder | Grand Elder audience | namek-elder.js (~51) | Needs work | overlaps | — |
| namek-relay | Namek relay | namek-relay.js (~87) | Needs work | overlaps | — |
| ginyu-body-change | Ginyu's Body Change | namek-relay.js (Captain Ginyu chapter, PR #49) | Not reviewed | added after the 2026-12 review; needs a director pass check | — |
| ginyu-restore | Goku intercepts Body Change | namek-relay.js (`swapEnd`) | Staged, awaiting owner review | Uses the Namek cinematic renderer. Long speaker names elide on narrow phones. | PR #51 |
| namek-wishes | Dende summons Porunga, then Goku meets Piccolo | namek-wishes.js (`paint`) | Staged, awaiting owner review | Porunga uses a single authored illustration animated as a cinematic rig. | PR #53 |
| namek-nail | Nail joins with Piccolo and Goku returns to Western Shoal | namek-nail.js (`paint`) | Staged, awaiting owner review | Nail’s injury pose is posed from his existing atlas. Frieza’s approach is shown by a distant light and a reaction shot. | Namek 15 |
| namek-frieza-second | Second-form reveal and Piccolo’s intervention | namek-frieza.js (`paintSecond`) | Staged, awaiting owner review | Piccolo forces Frieza back and covers Vegeta. Form three is the next handoff. | The Emperor Unbound |
| namek-frieza-third | Third-form reveal, Piccolo evades, final-form warning | namek-frieza.js (`paintThird`) | Staged, awaiting owner review | Raditz and Goku cover Piccolo on Western Shoal. | Under Fire |
| namek-frieza | Frieza arrives and begins transforming | namek-frieza.js (`paint`) | Staged, awaiting owner review | Only first-form Frieza appears in this chapter; the second-form reveal follows. | The Emperor Arrives |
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

### raditz-motion — 2026-12-03
- What changed: Raditz uses a directional airborne pose during the Great Ape diversion and a planted-foot walk during grounded movement scenes.
- Test: `tests/saiyan-team-e2e.cjs` captures the diversion. The Frieza second-form test exercises the new companion walk and Double Sunday windup and release.
- Proof: `raditz-motion-proof/`.
- Still open: the broader Saiyan battle staging issues remain listed above.

### namek-frieza-third — 2026-12-03
- PR: [Under Fire](https://github.com/omrilew/ki-fighter/pulls?q=is%3Apr+head%3Afeature%2Ffrieza-third).
- Third-form transformation and Piccolo’s dodge lead into combat. After the duel, the group regroups before Frieza’s final transformation.
- Test: `tests/namek-frieza-third-e2e.cjs` checks the reveal, duel, Raditz’s support, retry, and ending resume.
- Proof: `frieza-third-proof/desktop-and-mobile.jpg` and the mobile gameplay recording.

### namek-frieza-second — 2026-12-03
- PR / commit: [The Emperor Unbound](https://github.com/omrilew/ki-fighter/pulls?q=is%3Apr+head%3Afeature%2Fnamek-frieza-second).
- What changed: Frieza rises, changes into his horned second form and settles into the new pose. After the duel, Piccolo rushes between Vegeta and Frieza and makes Frieza recoil.
- Test: `tests/namek-frieza-second-e2e.cjs` checks second-form reveal, combat, and the return to Piccolo on desktop and mobile.
- Proof: `namek-frieza-second-proof/desktop-and-mobile.jpg`.
- Still open: Frieza’s third form follows in the next chapter.

### namek-frieza — 2026-12-03
- PR / commit: [The Emperor Arrives](https://github.com/omrilew/ki-fighter/pulls?q=is%3Apr+head%3Afeature%2Fnamek-frieza).
- What was wrong: the campaign ended when Raditz spotted Frieza over the water.
- What changed: Frieza descends into the frame opposite Goku, Raditz and Vegeta. The aftermath returns to a wider confrontation as a rising aura marks the start of Frieza’s transformation. Both scenes use the first-form combat atlas.
- Test: `tests/namek-frieza-e2e.cjs` captures the arrival, Death Beam and aftermath on desktop and mobile. It verifies old saves, a real ally volley and the transformation handoff.
- Proof: `namek-frieza-proof/desktop-and-mobile.jpg` and the desktop and mobile playthroughs attached to the chapter delivery.
- Still open: the second-form reveal and battle follow in the next chapter.

### namek-nail — 2026-12-03
- PR / commit: [The Last Guardian](https://github.com/omrilew/ki-fighter/pulls?q=is%3Apr+head%3Afeature%2Fnamek-nail).
- What was wrong: the chapter ended before the player could find the survivor Piccolo sensed.
- What changed: the shoreline shots place wounded Nail beside Piccolo, show Nail fading as their Ki joins, and give Raditz and Vegeta a separate reaction shot when Frieza approaches.
- Test: `tests/namek-nail-e2e.cjs` captures the fight and scenes on desktop and mobile and checks that a saved journey can reach the new ending.
- Proof: `namek-nail-proof/desktop-and-mobile.jpg` and the desktop and mobile playthroughs attached to the chapter delivery.
- Still open: Nail’s injury is posed from his existing atlas. Frieza’s full appearance and fight follow in the next chapter.

### namek-wishes — 2026-12-03
- PR / commit: [PR #53](https://github.com/omrilew/ki-fighter/pull/53)
- What was wrong: the story stopped before Dende could use the collected Dragon Balls.
- What changed: a wide camera frames the original Porunga sprite and the cast under the darkened sky. The timed entrance, glowing Dragon Balls, and fade mark the summoning, wishes, and Guru’s death. A separate shore shot shows the restored Piccolo approaching Goku.
- Test: `tests/namek-wishes-e2e.cjs` captures the ceremony and Piccolo’s arrival on desktop and mobile. It also covers old saves and resuming the walk to Piccolo.
- Proof: `namek-wishes-proof/desktop-and-mobile.jpg` and the desktop and mobile playthroughs attached to the chapter delivery.
- Still open: Porunga has one cinematic base pose with procedural motion.

### ginyu-restore — 2026-12-03
- PR / commit: [PR #51](https://github.com/omrilew/ki-fighter/pull/51)
- What was wrong: the chapter ended when the first Body Change struck Goku, with no playable return to his own body.
- What changed: an aftermath confrontation introduces the swapped characters. Goku crosses into the second beam while Raditz holds his ground. The shot uses the authored gather and release poses and a frame-aligned muzzle. Vegeta enters after the swap and directs the brothers to Dende.
- Test: `tests/namek-body-change-e2e.cjs` captures the duel and interception on desktop and mobile and verifies that Goku's own sprite returns.
- Proof: `namek-body-proof/desktop-and-mobile.jpg` and the desktop and mobile playthroughs attached to the chapter delivery.
- Still open: the Namek scenes use their own camera and timing. Long speaker names elide on narrow phones.

### kidnap — 2026-12-03
- PR / commit: Batch A PR (cutscene director), commit 648986a
- What was wrong: static camera, HUD and labels left on, everyone frozen, the grab was an 8px slide.
- What changed (camera, staging, effects, sound): new `cutscene-director.js` (`KiCutscene`) with letterbox bars, HUD/minimap/labels/touch controls hidden, camera pan and ease-back, impact shake and flash, typewriter dialogue with voice blips, music duck, Skip button and Esc. Raditz now lands on open ground in front of the house; the cast turns to face the speaker with a talk bob; Raditz exits with the camera following, then a fade to black.
- Test: tests/cutscene-director-e2e.cjs (letterbox, HUD hidden, typewriter, skip, camera return, watched and skipped give the same story state; desktop and phone)
- Proof: contact sheet of 10 frames, desktop and iPhone 13 (sent to the owner 2026-12-03)
- Still open: no grab/carry pose art for Raditz and Gohan (cast poses come from the owner's drawings); the zoom is a CSS scale, slightly soft at 1.28x; only the Earth renderer has the camera hook so far.

## Root causes

- **No cutscene engine.** Each scene drives its own timers, camera and HUD state, so the director cannot be shared.
- **No pose art for the cast.** Cast poses come from the owner's drawings; until they arrive, scenes stay static.
- **No blocking or scale rules.** Positions and relative heights are set per scene, so characters overlap and scale drifts.
- **Effects are gameplay primitives.** Scenes reuse the combat effects, which are not framed for cinematic beats.
- **No audio direction.** Scenes have no cue plan for music, stingers or voice.
