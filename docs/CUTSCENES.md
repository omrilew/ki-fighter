# Cutscene log

Every cutscene is listed here. Each row shows the scene's code location, its status and the known problems from the 2026-12 review. When a cutscene is re-staged and merged, its row moves to Done and gets a "Fix record" section below. Known problems stay in the row until they are fixed, never removed silently.

## Log

| ID | Scene | Code | Status | Known problems (from 2026-12 review) | Fixed in |
|---|---|---|---|---|---|
| kidnap | Raditz kidnaps Gohan | story-mode.js `startKidnap` (~672) | Re-staged, awaiting owner review | was: static camera, HUD on, frozen cast, 8px grab. Open: no grab/carry pose art | Batch A (PR #50) |
| finisher | Raditz finisher | story-mode.js `beginFinisher` (~482) | Re-staged, awaiting owner review | was: no camera, flat flash, weak beam. Open: Gohan partly hidden by a bush mid-scene; Piccolo charge, Goku grip and Raditz pinned poses need owner art | Batch B |
| afterlife | Arrival in Other World | otherworld.js `startChapter` (~161) | Re-staged, awaiting owner review | was: "K"/"O" letter discs, Yemma cropped. Open: Kami is voice-only until owner art; the original Ogre Guide is procedural (partial) and needs owner review | Batch B |
| kingkai-meet | Meet King Kai | otherworld.js (~232) | Re-staged, awaiting owner review | was: static. Open: Raditz overlaps Goku (blocking pass in Batch C) | Batch B |
| kingkai-grad | King Kai graduation | otherworld.js (~253) | Re-staged, awaiting owner review | was: static. Open: graduation steps of otherworld-e2e unverified locally | Batch B |
| return | Return to Earth | otherworld.js (~132) | Re-staged, awaiting owner review | was: static. Open: none known | Batch B |
| saiyan-beats | Saiyan arrival battle beats | saiyan-arrival.js (89, 96, 106, 114, 120, 131) | Re-staged, awaiting owner review | was: Great Ape ~1.5x, weak Spirit Bomb, Nappa dies with no blast. Open: the dialogue box covers heroes in some desktop shots; many poses need owner art (see fix record). Raditz uses a dedicated airborne pose during the diversion. | Batch B |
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
| namek-super-saiyan-brothers | Final-form reveal, Vegeta falls, brothers awaken, Krillin regroups | namek-frieza.js (`paintFinal`) | Staged, awaiting owner review | Krillin stays alive through the first fight. | Namek 19 |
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

### namek-super-saiyan-brothers — 2026-12-03
- PR: [Super Saiyan Brothers](https://github.com/omrilew/ki-fighter/pulls?q=is%3Apr+head%3Afeature%2Fnamek-brothers).
- Final-form Frieza strikes Vegeta down. Krillin moves to Vegeta, and Goku and Raditz transform together before the fight.
- Test: `tests/namek-super-saiyan-brothers-e2e.cjs` covers the scenes, unlock, fight, retry, resume and allies on desktop and mobile.
- Proof: `namek-brothers-proof/`.

### raditz-motion — 2026-12-03
- What changed: Raditz uses a directional airborne pose during the Great Ape diversion and a planted-foot walk during grounded movement scenes.
- Test: `tests/saiyan-team-e2e.cjs` captures the diversion. The Frieza second-form test exercises the new companion walk and Double Sunday windup and release.
- Proof: `raditz-motion-proof/`.
- Still open: the broader Saiyan battle staging issues remain listed above.

### Third-form artwork redraw — 2026-12-03
- The reveal and fight share a dedicated third-form atlas and profile portrait.
- Test: `tests/namek-frieza-third-e2e.cjs` checks distinct grounded poses, palm anchors, and the chapter playthrough.
- Proof: `frieza-third-redraw-proof/animation-poses.png` and the desktop and mobile gameplay captures.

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

### saiyan-beats — 2026-12-03 (Batch B)

#### Wrong
- All six Saiyan scenes (Saibamen, Piccolo shield / brothers return, Nappa's fate, the Great Ape, Yajirobe and the Spirit Bomb, the aftermath) were `g.dialog` card sequences over a flat painted backdrop (`paint()` in mode 'talk'). There were no letterbox bars, the director camera never applied, and the scenes cut straight back to gameplay.
- The Great Ape drew at 74 px (backdrop: min(105, h*.48)). That is about 1.5–2.5x Goku's 41 px.
- The Spirit Bomb was a single 14–32 px radial gradient.
- Nappa's death had no blast. A 10x4 pink ellipse flashed, and Nappa just switched to his KO pose.

#### Changed
- `interact()` now builds KiCutscene beat lists, the same way `startKidnap` does: camera framing on every line, shake, flash, sfx, a music duck, then fade, state call and fade out. The director handles the letterbox, the hidden HUD and the ease back. Lines, outcomes (`startBattle` / stage / XP / notice / save) and save state are unchanged. All state changes run in `call` beats, so skipping reaches the same state.
- The scenes are staged in the world at the ridge (stage centre C = 2518,346), through `objects()` storyDraw. `clearScenery` keeps trees off that stage. `staging()` hides the player-hero layer during scenes (one guard in index.html render). `cutscene()` returns the current staged moment. `paint`/`paintRidge`/`paintVegetaFinale`/`sequence` are removed, along with the backdrop branch in index.html `render()`. Earth `render()` already has the KiCutscene camera hook, so no new hook was needed.
- Great Ape: `APE_H=118`, about 126 px of drawn body, about 3.1x Goku. This applies in both the cutscene and the gameplay fight. The rise scales the existing roar clip from Vegeta's height. The camera sits low (centre about 58 px above the feet), with shake beats on the rise and on each step. Walk frames 0 and 3 shake the screen in gameplay.
- New canvas effect art (§4): `kiBlast` has a charge orb at the hand, a muzzle flash, a beam with a white core in 3 plasma layers, a wandering edge made of 2 unrelated waves (no tiled motif), a travelling tip, a retracting tail, an impact burst with ring and sparks, and smoke. `spiritBomb` has a halo, a body lit from the top left, rotating plasma bands, a white-hot core and 60 streaks gathering inward. `shockwave`, `powerBall`, `scorch` and a tail-cut slash arc are also new.
- Nappa's fate: Vegeta charges then strikes; the pink blast travels to Nappa, followed by the impact burst, a flash beat and smoke. Nappa is then removed and a scorch mark is left.
- Nappa's shield blast hits Piccolo with the same effect, in an orange palette. Raditz's diversion volley also uses it.
- Spirit Bomb: it grows above Krillin while energy streams in. Krillin throws it slowly toward Vegeta; he dodges by translation only, and it carries on to Gohan. Gohan (existing punch pose) sends it up over Vegeta, and it descends slowly. A white flash beat follows, then 2 shockwave rings, a burst and smoke, and Vegeta goes from hurt to KO.

#### Tests
- New: tests/cutscene-saiyan-e2e.cjs, run on desktop and iPhone 13. It checks the letterbox, the hidden HUD and controls, and staging during a beat. It checks the Great Ape draw ratio is 2.8–4.2x Goku (measured 3.07) and that Vegeta's blast removes Nappa. For the report and ape-finish scenes, watched and skipped runs must reach the same save, fighter and position. The camera hook must return null with no canvas transform. Passed, and added to the browser-regression.yml matrix.
- Edited: tests/saiyan-team-e2e.cjs now drives the director (Enter per line, then wait for the scene to end) instead of `#kfstory-choices`. Its Raditz and earth-loss cast assertions read the staged objects; the earth-loss cast is compared sorted. All its assertions are kept. Passed on desktop and mobile.
- Edited: tests/gohan-training-e2e.cjs got the same mechanical driver change. It FAILS at line 159, but the failure predates this change. The test expects 6 lines in the first ridge scene, before the Saibamen fight that the stage flow requires. It is not in the CI matrix.
- `node tests/smoke.cjs` passed. Node unit tests: 21/21 passed.

#### Still open
- The Ape-rise and Spirit Bomb shots sit the heroes low, so the dialogue box partly covers them while a line is shown on desktop.
- The world trees around the stage still differ by chunk; only the stage rectangle is cleared.
- docs/CUTSCENES.md was not updated, as instructed; the coordinator should log this.

#### Owner poses needed (existing sprites used as stand-ins)
- Krillin holding and throwing the Spirit Bomb overhead (stand-in: idle/talk).
- Goku raising his arms to gather energy (stand-in: fallen pose).
- Vegeta leaping to dodge, and Vegeta hit by the Spirit Bomb (stand-in: idle translated in the air, then hurt/KO).
- Vegeta's finger-blast pose (stand-in: punch 'strike' row); Vegeta tossing the power ball upward (stand-in: 'charge').
- Great Ape transformation in-between frames (stand-in: roar clip scaled up from Vegeta's height); Great Ape falling after the tail cut.
- Piccolo spreading his arms to shield Gohan (stand-in: walk plus hit flash).
- Nappa and Vegeta landing in pods or descending (stand-in: idle with lift); Goku and Raditz landing (stand-in: fly/idle with lift).
- Yajirobe's sword-slash pose (stand-in: the static sprite, rotated).

### afterlife / kingkai-meet / kingkai-grad / return — 2026-12-03 (Batch B)

Root cause of the "K" and "O" discs: the story dialog shows a letter badge for any speaker without portrait art. "K" was **Kami** (Dragon Ball character, no art), "O" was **Ogre Guide** (generic attendant).
All four scenes now run through KiCutscene (letterbox, typewriter box, Skip/Esc). The story dialog is no longer used for them, so no badge can appear.

#### Afterlife arrival (startChapter)
- Wrong: letter discs K and O; Yemma's art cropped off the top; static painted backdrops.
- Changed: directed beats, same 9 lines, same outcome (`audience=true`, `enter()` runs under the black fade). Yemma sized and placed by `yemmaBox()` so the whole art is in frame, and the camera stays at zoom 1.06-1.1 on him. Kami is a voice only: no disc, no portrait, a pale light shaft from above, camera on Yemma (the listener). Ogre Guide is an original canvas-drawn ogre (teal skin, cream horns, tusks, lantern pole; idle bob, talk motion, own face portrait for the dialogue box). Raditz walks in before his first line. Drifting clouds and halo motes, soft white flash and chime on arrival, black fades between scenes, speaker camera pushes.
- Test: tests/cutscene-otherworld-e2e.cjs (desktop and iPhone 13): story dialog and badge stay closed, Kami has no portrait, ogre staged, Yemma inside the visible rect (zoom crop and letterbox) on both of his lines, camera moves, skip equals watched save, camera and HUD restored.
- Still open: the ogre is procedural canvas art, not a 128x192 atlas with a manifest, so it is partial and needs an owner review against the cast. Hero Goku in the court is drawn at a fixed spot with no walk-in.
- Owner art needed: Kami (portrait and sprite). Currently voice only.

#### King Kai meeting (stage meet)
- Wrong: static dialog over the live world.
- Changed: letterbox, camera glides to King Kai then to a Kai/Bubbles framing, Goku and Raditz turn toward him, Kai hops while talking, drifting clouds and halos overlay. Same two lines, same transition to `gravity`. Hook added in `renderOtherWorld` (one-line `KiCutscene.camera`).
- Test: new e2e (meet watched vs skipped give the same stage and save).
- Still open: Bubbles has no talk reaction.

#### Graduation (stage graduation)
- Changed: fade in to the rescue scene, camera push on the edge, fade to the reunion scene, atmosphere. Same three lines, same reward (+180 XP once), same `complete` state, same `trainingCut`.
- Test: new e2e (XP, level and save equal for skip and watched).
- Still open: the rescue animation is the old painter; no new poses were invented.

#### Return to Earth (returnScene)
- Changed: five lines through the director with fades between wish, road and ridge, camera push per speaker, halo motes. `done()` (leave, rally, switch to Gohan) runs under the black fade as before.
- Test: new e2e (done callback fires once either way).

#### Test notes
- tests/otherworld-e2e.cjs now advances director lines with Enter (`say()`); the Escape-dismiss block was removed because Esc now skips the scene. It fails at "Sparring renders one Raditz through the KO transition" (draws 0, expected 1). The same failure happens on the untouched base commit (run from a git archive), so it is not caused by this change. The graduation and later assertions after that point have not run.

### finisher — 2026-12-03 (Batch B)
Wrong: finisher used g.cinematic + notices only: no letterbox, fixed camera, 1px-style effects, flat flash, no hum/shake build-up.
Changed (story-mode.js, index.html ?v=cutscene-2): beginFinisher now plays KiCutscene beats (letterbox/HUD hidden, wide camera on Goku/Raditz/Piccolo, strike push+shake, charge build-up with hum sfx + small shakes, white flash + strong shake + camera push on release, impact push, white fade, state call, camera eases back, then beginAfterlife). Dialogue lines (Gohan/Goku/Piccolo) now shown as director say beats, auto-advance 1.4s. Choreography clock scene.t holds while a line is up; beats wait via sceneAt(). Final call (scene=null, finishRaditz: rewards, save) runs even when skipped. Effects: radial-glow charge orb with converging sparks, layered beam (plasma glow, wavy edge, white core, travelling tip), impact burst/ring, debris and dust. No sprites/poses changed.
Test: tests/cutscene-finisher-e2e.cjs (desktop+iPhone 13; watched vs skipped same KiStory.save, letterbox/HUD hidden, zoom push, camera null after, farewell handoff); added to browser-regression.yml. raditz-finisher-e2e, story-e2e, cutscene-director-e2e, smoke, node unit tests pass unchanged.
Still open: beam debris is simple particles; sfx are the existing names (charge/beam/hit), no rising-pitch hum asset; Raditz fall uses existing recoil/fall.
Owner poses needed: Piccolo two-finger charge pose (currently talk/lean flags), Goku restraining-grip pose, Raditz pinned pose with shadow-lit hit frame.

### kidnap — 2026-12-03
- PR / commit: PR #50 (merged), commit 648986a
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
