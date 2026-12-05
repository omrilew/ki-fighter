# Cutscene log

Every cutscene is listed here. Each row shows the scene's code location, its status and the known problems from the 2026-12 review. When a cutscene is re-staged and merged, its row moves to Done and gets a "Fix record" section below. Known problems stay in the row until they are fixed, never removed silently.

## Log

| ID | Scene | Code | Status | Known problems (from 2026-12 review) | Fixed in |
|---|---|---|---|---|---|
| kidnap | Raditz kidnaps Gohan | story-mode.js `startKidnap` (~672) | Re-staged, awaiting owner review | was: static camera, HUD on, frozen cast, 8px grab. Fixed (Batch D): Raditz's lower body behind the dialogue box; cast now one row in front of Kame House, all on screen with 8 px margin. Fixed (Batch E): Raditz carries Gohan at his hip (carry sprite built from existing Raditz and Gohan drawings, no separate Gohan after the grab); he rises straight up out of frame, clear of the tree and Bulma; speaker uses the talk clip; Gohan no longer walks in place. Open: carry is recomposited, not hand-drawn (no arm around Gohan, Gohan mostly hidden in the back view); talk clip has no mouth/gesture frames (pack talk sheets equal idle), only the talk bob | Batch A (PR #50), Batch D, Batch E |
| finisher | Raditz finisher | story-mode.js `beginFinisher` (~482) | Re-staged, awaiting owner review | was: no camera, flat flash, weak beam. Fixed: Gohan hidden by a bush. Open: Piccolo charge, Goku grip and Raditz pinned poses need owner art; Raditz's position was checked only at the test's spawn point | Batch C |
| afterlife | Arrival in Other World | otherworld.js `startChapter` (~161) | Re-staged, awaiting owner review | was: "K"/"O" letter discs, Yemma cropped. Open: Kami is voice-only until owner art; the original Ogre Guide is procedural (partial) and needs owner review | Batch B |
| kingkai-meet | Meet King Kai | otherworld.js (~232) | Re-staged, awaiting owner review | was: static. Fixed: Raditz overlapping Goku. Open: Bubbles has no talk reaction | Batch C |
| kingkai-grad | King Kai graduation | otherworld.js (~253) | Re-staged, awaiting owner review | was: static. Open: graduation steps of otherworld-e2e unverified locally | Batch B |
| return | Return to Earth | otherworld.js (~132) | Re-staged, awaiting owner review | was: static. Open: none known | Batch B |
| saiyan-beats | Saiyan arrival battle beats | saiyan-arrival.js (89, 96, 106, 114, 120, 131) | Re-staged, awaiting owner review | was: Great Ape ~1.5x, weak Spirit Bomb, Nappa dies with no blast. Fixed: dialogue box covering heroes. Fixed (Batch D): Goku and Raditz spacing in the Great Ape shots; Vegeta on screen for his whole retreat line, lifts off after; all four cast on screen on phone during that line; aftermath overlap. Open: phone view zoomed to 0.9 for Vegeta's line (cast smaller); a dark oval at screen centre in that phone shot, not investigated; many poses need owner art (see Batch B record). Tail-cut framing reopened 2026-12-04 (see code fix 1 in ART_NEEDED.md). | Batch C, Batch D |
| gohan-moon | Gohan moon transformation | gohan-training.js (~215) | Needs work | static staging | — |
| namek-landing | Namek arrival | namek-surface.js (~142) | Re-staged, awaiting owner review | was: character overlaps. Fixed: shore and shelter overlaps, stacked scouts. Fixed (Batch D): Goku clears the ship hull on phone. Open: hull box height (50) is estimated, not measured from the ship image | Batch C, Batch D |
| namek-village | Namek village | namek-village.js (~58) | Re-staged, awaiting owner review | was: character overlaps. Fixed: Goku/Gohan overlap, bunched lineup, Dende visible during the approach. Open: no separate village test (checked by namek-surface-e2e) | Batch C |
| namek-elder | Grand Elder audience | namek-elder.js (~51) | Re-staged, awaiting owner review | was: overlaps. Fixed: Gohan and Dende overlap, Dende on Guru's robe, Guru's head at the top edge. Open: audience glow washes Gohan out slightly | Batch C |
| namek-relay | Namek relay | namek-relay.js (~87) | Re-staged, awaiting owner review | was: overlaps. Fixed: Bulma behind Raditz, feet in the dialogue box, Raditz 21 px from Goku in the alliance, intercept and duo shots. Open: western, Recoome, duo, Zarbon and Dodoria shots use the new lineups but are checked only by a capture script, not their own e2e tests | Batch C |
| ginyu-body-change | Ginyu's Body Change | namek-relay.js (Captain Ginyu chapter, PR #49) | Reviewed and re-staged, awaiting owner review | was: added after the 2026-12 review. Fixed: Goku and Raditz overlap, Ginyu's head cut at the top, Raditz's feet in the dialogue box, Vegeta walking through Goku. Fixed (Batch D): Raditz's hair at the phone's left edge. Open: Ginyu's "Change!" beam aim not verified frame by frame | Batch C, Batch D |
| ginyu-restore | Goku intercepts Body Change | namek-relay.js (`swapEnd`) | Staged, awaiting owner review | Uses the Namek cinematic renderer. Long speaker names elide on narrow phones. | PR #51 |
| namek-wishes | Dende summons Porunga, then Goku meets Piccolo | namek-wishes.js (`paint`) | Staged, awaiting owner review | Porunga uses a single authored illustration animated as a cinematic rig. | PR #53 |
| namek-nail | Nail joins with Piccolo and Goku returns to Western Shoal | namek-nail.js (`paint`) | Staged, awaiting owner review | Nail’s injury pose is posed from his existing atlas. Frieza’s approach is shown by a distant light and a reaction shot. | Namek 15 |
| namek-frieza-second | Second-form reveal and Piccolo’s intervention | namek-frieza.js (`paintSecond`) | Staged, awaiting owner review | Piccolo forces Frieza back and covers Vegeta. Form three is the next handoff. | The Emperor Unbound |
| namek-frieza-third | Third-form reveal, Piccolo evades, final-form warning | namek-frieza.js (`paintThird`) | Staged, awaiting owner review | Raditz and Goku cover Piccolo on Western Shoal. | Under Fire |
| namek-frieza | Frieza arrives and begins transforming | namek-frieza.js (`paint`) | Staged, awaiting owner review | Only first-form Frieza appears in this chapter; the second-form reveal follows. | The Emperor Arrives |
| namek-super-saiyan-brothers | Final-form reveal before the last stand (relay `friezaFinalNext`) | namek-relay.js `interact` (~358); namek-frieza.js `paintFinal` (~142) | Re-staged, awaiting owner review | Fixed (Batch F): on desktop Frieza's and Vegeta's heads were cut off by the top edge; the desktop camera now fits the cast between an 8 px top margin and the story box. Open: none known | Namek 19, Batch F |
| namek-awakening | Vegeta falls, Krillin reaches him, brothers turn Super Saiyan (`friezaFinalFall`) | namek-relay.js `showAwakening` (~382); namek-frieza.js `paintFinal` | Re-staged, awaiting owner review | New in PR #66, reviewed in Batch F. Fixed: same desktop head crop as above; phone camera zoomed in (k .94 to 1.04) and centred on the group. Open: the ascent aura streaks graze Krillin's legs on the ignition line; Goku and Raditz knock-back uses the `fall` lean, not a hit pose | Batch F |
| namek-full-power | Frieza at 100% (`friezaFullPower`) | namek-relay.js `showFullPower` (~393); namek-frieza.js `paintFinal` | Re-staged, awaiting owner review | New in PR #66, reviewed in Batch F. Fixed: desktop head crop. Open: none known | Batch F |
| namek-last-strike | Frieza's last shot at Krillin, the brothers finish him (`friezaFinalReport`) | namek-relay.js `showFinalVictory` (~400); namek-frieza.js `paintFinal` | Re-staged, awaiting owner review | New in PR #66/#68, reviewed in Batch F. Fixed: desktop head crop; lying Frieza touched the phone's right edge (phone camera moved 4 units right). Batch 9 clears Frieza’s old KO sprite and separates Goku from the wounded Vegeta before the report. Open: the Death Beam and counter-beams play only during the 2.15 s hold, so the review frame (after the hold) shows the aftermath | Batch F |
| namek-homecoming-report | Bulma's report after the battle (`friezaFinalBeyond`) | namek-relay.js `interact` (~364); namek-homecoming.js `paint` (~107) | Re-staged, awaiting owner review | Art audit Batch 5 brings Bulma, Krillin and Goku closer on desktop and phone. Open: Bulma hands over two Dragon Balls in the dialogue but none is drawn | Batch F |
| namek-restore | Porunga's three wishes, Guru returns (`namekRestore`) | namek-homecoming.js `paint` (wish branch) | Re-staged, awaiting owner review | New in PR #68. Fixed (Batch F): desktop cast was about 80 px tall in the wide shot; the wide shot now fills the space down to the story box (cast about 90 px) and line 0 (before Porunga rises) is a closer shot; Piccolo moved clear of Guru's cushion when Guru returns. Art audit Batch 5 returns to the close cast shot once Porunga leaves; the active wishes retain the wide composition | Batch F |
| namek-departure | The three Saiyans board the ship for Yardrat (`namekDeparture`) | namek-homecoming.js `paint` (launch branch) | Re-staged, awaiting owner review | New in PR #68. Fixed (Batch F): desktop cropped the top of the ship; on the liftoff line the ship left the frame and Bulma, the speaker, ended behind the story box. The desktop camera now pulls back while the ship climbs (lift 80, was 140) so the ship and Bulma stay in frame; Bulma stands beside the ship instead of under its hull. Art audit Batch 5 tightens the boarding shot and retains the liftoff pullback. Open: Goku and Raditz walk into the ship's footprint on line 3 (boarding; the ship has no door/ramp layer, so they are drawn in front of the hull) | Batch F |
| ship-launch / ship-arrival | Ship flight | namek-flight.js (103, 358) | Good (reference quality) | none; keep as the reference | — |
| road-run | Road run | story-mode.js | Good (reference quality) | none; keep as the reference | — |

## Frame-capture tests

The frame-capture tests are `tests/cutscene-frames-{earth,otherworld,namek}-e2e.cjs`, built on the shared runner `tests/lib/cutscene-frames-runner.cjs`. They capture the start, middle and end frames of each scene on desktop (1280x720) and phone (390x844) into the CI artifact `test-artifacts/cutscenes/`.

- Covered: kidnap, finisher, saiyan-beats, afterlife, kingkai-meet, kingkai-grad, return, gohan-moon, namek-elder, namek-landing, namek-village, namek-relay, ginyu-body-change, ginyu-restore, namek-wishes, namek-nail, namek-frieza, namek-frieza-second, ship-launch, ship-arrival, namek-super-saiyan-brothers, namek-awakening, namek-full-power, namek-last-strike, namek-homecoming-report, namek-restore, namek-departure (Batch F).
- `tests/cutscene-namek-finale-e2e.cjs` (Batch F) checks every line of the seven finale and homecoming beats on desktop and phone: 8 px screen margin, feet above the story box, no overlapping bodies, touch controls hidden. The painted scenes record their cast with `KiNamekVisuals.note`.
- Not covered: road-run (no dedicated scene code exists; it is the continuous overworld run). `tests/cutscene-kidnap-framing-e2e.cjs` checks that the dialogue box covers none of the kidnap cast; it also checks an 8 px on-screen margin for every cast member, and runs in CI since Batch D fixed the staging. The new frame checks only test that frames are not blank; the 8 newly covered scenes are not visually reviewed yet.
- Per AGENTS §11, a scene becomes Done only after its frame test passes in CI and the owner has seen the proof.

## Fix record

Add one entry per re-staged cutscene, newest first, using this template.

### director-framing — 2026-12-03 (Batch C, c1)
- Scope: every directed scene (`cutscene-director.js`).
- What was wrong: framed subjects sat at screen centre, so the dialogue box (bottom ~25% of the screen) covered feet and legs. Fixes were per-scene +14 offsets.
- What changed: while a line shows, the camera lowers so the framed point sits between the top bar and the box. `camera.keep` lists on-screen bodies that must stay above the box. During a directed scene, props in front of a conversation actor fade to 0.1 (`drawForestProp` and `KiWorld` sceneryOpacity). `KiGame.view` added.
- Test: `tests/cutscene-finisher-e2e.cjs`, `tests/cutscene-otherworld-e2e.cjs`, `tests/cutscene-saiyan-e2e.cjs` check that the box covers no keep-listed body on each line.
- Proof: `/tmp/claude-0/-home-user-ki-fighter/90a10208-ee5d-5ba0-8085-da284ae1c12c/scratchpad/cutscene-c1/contact.png` (combined: `/tmp/claude-0/-home-user-ki-fighter/90a10208-ee5d-5ba0-8085-da284ae1c12c/scratchpad/batch-c-contact.png`).
- Still open: other directed scenes (kidnap, afterlife, Namek chapters) get the lift but have no keep lists or box checks, and their tests were not re-run here (CI). Raditz reads slightly pale under the drifting clouds on the other-world planet (pre-existing).

### finisher — 2026-12-03 (Batch C, c1)
- What was wrong: Gohan could be hidden by a bush mid-scene. All finisher actors shared one draw object sorted at Raditz, and Gohan's recoil dropped him into the scenery and under the dialogue box.
- What changed: each actor (Piccolo, Gohan, Raditz) sorts by its own feet and is flagged as a conversation actor, so props in front fade. Gohan waits on a mark behind Piccolo, flies in and recoils to the same mark. Beam and impact shots zoom to 1.42 on the cast centre.
- Test: `tests/cutscene-finisher-e2e.cjs` (desktop 1280x720). On every line the box covers no cast rect, Gohan is on screen, and he is at least 18 px from Piccolo.
- Proof: `/tmp/claude-0/-home-user-ki-fighter/90a10208-ee5d-5ba0-8085-da284ae1c12c/scratchpad/cutscene-c1/contact.png`.
- Still open: Piccolo charge, Goku grip and Raditz pinned poses need owner art. Raditz's position was checked only at the test's spawn point, not wherever he is beaten.

### kingkai-meet — 2026-12-03 (Batch C, c1)
- What was wrong: Goku stood 5 px from King Kai, and Raditz followed 19 px behind Goku, overlapping. The "King Kai" label drew during the cutscene.
- What changed: meeting marks put Goku (1545,267) in front of King Kai and Raditz (1510,271) a clear step left. Both lines reframed with `keep`. The label is hidden during the cutscene.
- Test: `tests/cutscene-otherworld-e2e.cjs` meet case: Goku and Raditz feet at least 30 px apart, no body overlap, box covers none of the three.
- Proof: `/tmp/claude-0/-home-user-ki-fighter/90a10208-ee5d-5ba0-8085-da284ae1c12c/scratchpad/cutscene-c1/contact.png`.
- Still open: Bubbles has no talk reaction (Batch B).

### kingkai-meet — 2026-12-04 (art audit code batch 1)
- Moved drifting clouds into the Other World background so they pass behind the cast. Halo motes still render above the scene.
- Test: `CUTSCENE_ONLY=kingkai-meet node tests/cutscene-frames-otherworld-e2e.cjs` passed at 1280×720 and 390×844. The batch PR records the test and proof.
- Still open: Bubbles talk artwork (CS-G4).

### saiyan-beats tail cut — 2026-12-04 (art audit batch 2)
- Reframed the tail-cut shot and let its camera settle before starting the animation. Cleared the previous dialogue offset and reduced the letterbox for this shot.
- Proof: desktop 1280×720 and phone 390×844 captures check the painted bounds of the first tail-cut frame against the letterbox and viewport.
- Coverage: `tests/cutscene-saiyan-e2e.cjs` and `tests/cutscene-frames-earth-e2e.cjs`.
- Reopened by validation (2026-12-04, main 71a3d49): head fixed, but desktop pushes Krillin, Goku and Gohan onto the bottom bar, Yajirobe is hidden behind trees (whole beat on phone), and on phone Goku and Krillin are off screen with "Lv 4" enemies visible. See ART_NEEDED.md code fix 1.

### saiyan-beats — 2026-12-03 (Batch C, c1)
- What was wrong: the dialogue box covered heroes in the Great Ape and Spirit Bomb shots, Raditz in the Nappa fate shot, and the aftermath. The Nappa shot cut his head at the top bar.
- What changed: `line()` passes `keep` for every staged body except the Great Ape. Stage objects carry id, height and lift. The Nappa fate shot zoom goes from 1.3 to 1.15.
- Test: `tests/cutscene-saiyan-e2e.cjs` (desktop 1280x720): every watched line in the report and ape-finish scenes, box covers no on-screen body.
- Proof: `/tmp/claude-0/-home-user-ki-fighter/90a10208-ee5d-5ba0-8085-da284ae1c12c/scratchpad/cutscene-c1/contact.png`.
- Still open: Goku and Raditz stand 18 px apart in the Great Ape shots (POS.ape), touching at gameplay scale. Vegeta lifts off during his own retreat line and is off screen while he speaks; `saiyan-team-e2e` waits on that moment name. Great Ape lines on desktop crop the ape's head (intended low angle, not owner-reviewed).

### namek-landing — 2026-12-03 (Batch C, c2)
- What was wrong: the shore shot put Goku and Raditz in front of the ship hull. The shelter shot had Raditz in front of Goku with feet in the dialogue box. Two scout shots stacked 8 px apart.
- What changed: `KiNamekVisuals.stage` draws cast and scenery in world feet order. The shore camera moves right of the ship; the shelter lineup is Raditz / Goku / Bulma on a shallow band; scouts sit in a wedge with 30 px lanes; the scouter light follows the lead scout.
- Test: `tests/namek-surface-e2e.cjs` checks every beat of signal, hideout and report. Each Namek e2e runs a staging check (no overlap, in frame, feet above the box).
- Proof: `/tmp/claude-0/-home-user-ki-fighter/90a10208-ee5d-5ba0-8085-da284ae1c12c/scratchpad/cutscene-c2/contact.png`.
- Still open: Goku's first shore walk frames still touch the ship hull edge.

### namek-village — 2026-12-03 (Batch C, c2)
- What was wrong: Goku and Gohan overlapped at the hideout. Gohan, Dende and Krillin bunched, with Dende over Gohan. Dende stood in view during "someone behind that dome". No depth sort.
- What changed: lineups with their own lanes and explicit facings, depth-sorted. Dende is hidden during the approach.
- Test: `tests/namek-surface-e2e.cjs` plays all four village talks (available, approach, rescue, escort).
- Proof: `/tmp/claude-0/-home-user-ki-fighter/90a10208-ee5d-5ba0-8085-da284ae1c12c/scratchpad/cutscene-c2/contact.png`.
- Still open: no separate village e2e file.

### namek-elder — 2026-12-03 (Batch C, c2)
- What was wrong: Gohan and Dende overlapped, Dende touched Guru's robe, and Guru's head sat at the top edge.
- What changed: Gohan and Dende hold the left, the host (Bulma, Nail, Guru) the right. The audience camera is lifted 8 px. Gohan's glow follows him. The sanctuary is sorted with the cast.
- Test: `tests/namek-elder-e2e.cjs` checks every beat of briefing, gate and audience.
- Proof: `/tmp/claude-0/-home-user-ki-fighter/90a10208-ee5d-5ba0-8085-da284ae1c12c/scratchpad/cutscene-c2/contact.png`.
- Still open: the audience glow washes Gohan out slightly (unchanged effect).

### namek-relay — 2026-12-03 (Batch C, c2)
- What was wrong: the hideout put Bulma behind Raditz. The default lineup's feet sat at the dialogue edge. Alliance, intercept and duo lineups put Raditz 21 px from Goku.
- What changed: one lineup table per shot family. Every figure (Vegeta, Guldo, Dodoria, Zarbon, tracker, Recoome, Burter/Jeice) is a cast entry sorted by feet.
- Test: `tests/namek-relay-e2e.cjs` checks briefing, approach and recover.
- Proof: `/tmp/claude-0/-home-user-ki-fighter/90a10208-ee5d-5ba0-8085-da284ae1c12c/scratchpad/cutscene-c2/contact.png`.
- Still open: western, Recoome, duo, Zarbon and Dodoria shots use the new lineups but were checked only by a capture script (0 overlaps), not their own e2e tests.

### ginyu-body-change — 2026-12-03 (Batch C, c2)
- Review: captain gate and report (3 beats), body swap (3 beats) and restore (3 beats), desktop and phone.
- What was wrong: Goku and Raditz overlapped. Ginyu's head was cut by the frame top. Raditz's feet sat in the dialogue box. Goku-in-Ginyu's crossing ended on Raditz. The fallen Ginyu lay across Raditz. Vegeta walked through Goku with his head out of frame.
- What changed: camera lifted 4 px for Ginyu scenes. Swap lanes: Raditz -42, Ginyu body +10 to -10 (into the beam), Goku body +40. The fallen box follows the pose. On Vegeta's line the camera pulls back and pans right while he walks in on Goku's right.
- Test: `tests/namek-body-change-e2e.cjs` checks every swap and restore beat.
- Proof: `/tmp/claude-0/-home-user-ki-fighter/90a10208-ee5d-5ba0-8085-da284ae1c12c/scratchpad/cutscene-c2/contact.png`.
- Still open: on phone, Raditz's hair sits at the left edge in the swap shots. Ginyu's "Change!" beam now aims at Goku's new chest height, not verified frame by frame.

### Latest chapters review — 2026-12-04 (main f32336a)
- Review only, no staging change: namek-super-saiyan-brothers, namek-awakening, namek-full-power, namek-last-strike, namek-homecoming-report, namek-restore, namek-departure, desktop 1280×720 and phone 390×844.
- Tests: namek-super-saiyan-brothers-e2e, namek-frieza-third-e2e, cutscene-namek-finale-e2e (14/14) and namek-homecoming-e2e passed.
- Still open: last strike plays in 0.6 s with no beam pose and the wrong target; no get-up after the knock-down; homecoming scale jumps (report ~270 px vs Porunga ~80 px); Guru pops out on restore lines 4–6; revived villagers never appear; no boarding beat at departure; ending text says Goku left while the player stays on Namek; Bulma ponytail/bob switch. Details and fixes: docs/ART_NEEDED.md "Review of the latest chapters", items 17–26.

### <id> — <date>
- PR / commit:
- What was wrong:
- What changed (camera, staging, effects, sound):
- Test: tests/<file>.cjs
- Proof: screenshot / contact sheet path
- Still open:

### Namek homecoming — 2026-12-04
- PR: [Namek homecoming](https://github.com/omrilew/ki-fighter/pulls?q=is%3Apr+head%3Afeature%2Fnamek-homecoming).
- Frieza makes a last attempt on Krillin. The brothers intercept it and finish him. Porunga’s ceremony transitions from damaged village to restored homes and Guru’s return. The ship launches after the three Saiyans agree to go to Yardrat.
- Test: `tests/namek-homecoming-e2e.cjs` covers the chapter on desktop and mobile. The showdown test covers Frieza’s last attack.
- Proof: `namek-homecoming-proof/`.

### Western Shoal showdown — 2026-12-04
- PR: [Western Shoal showdown](https://github.com/omrilew/ki-fighter/pulls?q=is%3Apr+head%3Afeature%2Fnamek-final-showdown).
- The first round has all three Saiyans in base form. Frieza knocks them back and Vegeta gives the brothers his last words before passing out. The brothers charge together, then the camera lifts for the simultaneous ignition and the shockwaves. Frieza’s full-power reveal leads to a second transformed round and his defeat.
- Test: `tests/namek-super-saiyan-brothers-e2e.cjs` captures all scenes, checks both companions in base form and plays through both transformed rounds on desktop and mobile.
- Proof: `namek-showdown-proof/`.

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
- Great Ape transformation in-between frames (stand-in: roar clip scaled up from Vegeta's height); Great Ape falling after the tail cut (Batch E checked the pack's great-ape-ko draft: it tumbles mid-air and crops the head; rejected and deleted).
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

### Batch D — 2026-12-03
- PR: #63
- saiyan-beats (saiyan-arrival.js `?v=cutscene-d5`): Great Ape shots space Goku and Raditz 32 px (were 18); Vegeta faces the brothers on screen for his whole `vegeta-retreat` line and lifts off in a new `vegeta-liftoff` beat; that line's camera frames Gohan, Goku, Raditz and Vegeta on phone (zoom 0.9); aftermath positions separated. Test: tests/cutscene-saiyan-e2e.cjs section 3 (ape spacing ≥12 screen px, everyone on screen and above the box during Vegeta's line, no aftermath overlaps); saiyan-team-e2e unchanged.
- namek-landing (namek-surface.js, namek-visuals.js `?v=staging-d2`): Goku's shore walk moved right so his box stays ≥12 px off the hull; a `hull` staging box was added. Test: tests/namek-surface-e2e.cjs checkStaging (hull clearance, 12 px screen-edge margin).
- ginyu-body-change (namek-relay.js `?v=staging-d2`): phone camera offset for the swap shots moved so Raditz keeps a margin. Test: tests/namek-body-change-e2e.cjs checkStaging (12 px screen-edge margin).
- kidnap (story-mode.js `?v=kidnap-d4`): every line beat uses one group camera with a `keep` list; cast stands in one row in front of Kame House. Test: tests/cutscene-kidnap-framing-e2e.cjs (no one behind the box, 8 px margin), now in the CI matrix.
- afterlife: box check added to tests/cutscene-otherworld-e2e.cjs (the box covers neither Yemma nor the Ogre Guide on any line).
- Frame capture extended to namek-landing, namek-village, namek-relay, namek-nail, ginyu-restore, gohan-moon, ship-launch, ship-arrival.
- namek-wishes-e2e: taps wait for the element to be visible, enabled, uncovered and stable for two frames (CI flake not reproduced locally, so the fix is unproven).
- Proof: Batch D contact sheet sent to the owner 2026-12-03.
- Still open: listed in the rows above.

### Batch E — 2026-12-04
- kidnap (story-mode.js, cast-toon.js `?v=kidnap-e1`): new atlases assets/cast-toon/raditz-carry.webp and talk.webp (build: scripts/build-kidnap-cast.py, manifest assets/cast-toon/kidnap-cast.json, labelled partial). Grab and fly beats use the carry sprite; the fly beat rises straight up. Test: tests/cutscene-kidnap-framing-e2e.cjs now box-checks the grab and fly beats, asserts the speaker's talk clip, at most 10% of the carry sprite covered by later draws, and no cast overlap.
- Great Ape fall: the pack's KO draft was wired and reviewed, then held out (mid-air tumble, head cropped, baseline drift). saiyan-beats unchanged.
- Asset cleanup: removed 506 unreferenced files (old Goku drafts, rejected candidates, legacy pixel atlases, previews) plus the rejected carry and Great Ape KO drafts; build-script sources kept.
- Proof: Batch E contact sheet sent to the owner 2026-12-04.

### Batch F — 2026-12-04
- Scope: the content merged since 3a30861 (PRs #62, #65, #66, #68): the final-form reveal, awakening, 100% and last-strike beats on Western Shoal (namek-frieza.js `paintFinal`) and the homecoming report, wishes and departure (namek-homecoming.js `paint`). Super Saiyan Raditz (#65) is a gameplay ally and appears in the cutscenes through `KiCast` `surge`; no separate scene.
- What was wrong: on desktop every Western Shoal beat cut off the tops of Frieza and the standing Vegeta at the top edge of the screen; lying Frieza touched the phone's right edge; the wish scene's desktop cast was about 80 px tall with 100 px unused above the story box; Piccolo's head overlapped Guru's cushion when Guru returned; the departure's desktop camera cut off the ship's dome, and at liftoff the ship left the frame while Bulma (the speaker) ended behind the story box; Bulma stood under the ship's hull.
- What changed: namek-frieza.js `paintFinal` (`?v=batch-f1`) fits the cast height on desktop (k = min(1.12, h·0.6/99), head margin 3% of the height) and uses k 1.04 with a 4-unit right shift on phone; namek-homecoming.js `paint` (`?v=batch-f1`): height-bound desktop wide shot for the wishes, a closer shot on the first wish line, Piccolo at (-56, 33), Bulma at (-84, 12), and a desktop liftoff that pulls back (k 0.8 to 0.55, lift 80, camera follow 0.36); namek-visuals.js (`?v=staging-f1`) adds `note(c, cast)` so painted scenes record their cast for tests, plus body sizes for Piccolo, Frieza, lying Frieza and Vegeta.
- Tests: new tests/cutscene-namek-finale-e2e.cjs (in the CI matrix); six finale rows added to tests/lib/cutscene-frames-runner.cjs; namek-homecoming, namek-super-saiyan-brothers, namek-frieza-third and namek-body-change e2e rerun.
- Proof: Batch F contact sheet (batch-f-contact.png).
- Still open: listed in the rows above. Missing art is listed below.

#### Owner poses needed (Batch F, existing sprites used as stand-ins)
- Goku and Raditz knocked back by Frieza's burst (stand-in: idle with the `fall` lean).
- Vegeta collapsing and lying wounded (stand-in: the grounded encounter sprite), and Krillin kneeling beside him (stand-in: idle).
- Goku and Raditz powering up together for the first Super Saiyan ignition (stand-in: the `charge` clip, Raditz's `windup`).
- Goku and Raditz firing the finishing blasts at Frieza (stand-in: idle with painted beam lines and a flash).
- Bulma handing over two Dragon Balls (no prop or pose drawn).
- Goku, Raditz and Vegeta boarding the ship (stand-in: walk clip toward the hull; no ramp or door layer).

## Root causes

- **No cutscene engine.** Each scene drives its own timers, camera and HUD state, so the director cannot be shared.
- **No pose art for the cast.** Cast poses come from the owner's drawings; until they arrive, scenes stay static.
- **No blocking or scale rules.** Positions and relative heights are set per scene, so characters overlap and scale drifts.
- **Effects are gameplay primitives.** Scenes reuse the combat effects, which are not framed for cinematic beats.
- **No audio direction.** Scenes have no cue plan for music, stingers or voice.


### Shared cast dialogue — 2026-12-04 (art audit batch 3)
- Directed lines identify the current speaker, and legacy staged lines use the staging module's speaker cue.
- Reused Bulma, Krillin and Roshi's compatible poses. Other speakers use motion on their current sprite, with combat and movement taking priority.
- Legacy dialogue reveal follows elapsed time so delayed browser callbacks do not keep choices locked past the reveal.
- Proof and regression: desktop and mobile Namek departure captures in `tests/namek-homecoming-e2e.cjs` verify Bulma and Raditz swap speaking states on consecutive lines. New drawn talk sequences remain tracked as CS-G6 and NP1.

### Namek closer cast framing — art audit Batch 5
- Western Shoal fills more of the vertical space with the brothers and Frieza on desktop and phone. The ignition keeps its horizontal shake and holds the camera vertically so Goku stays above the story box. Bulma’s report and the boarding shot use tighter group framing, with a pullback during liftoff.
- Porunga’s full-height wish shots keep the wide framing. The final line cuts back to Piccolo, Dende, Guru and Goku after Porunga leaves.
- Test and proof: `tests/cutscene-namek-finale-e2e.cjs` checks minimum cast height alongside margins, overlap and dialogue clearance. The Batch 5 contact sheet shows desktop and phone frames from the running game.

### Cast dialogue identity — art audit Batch 7
- Bulma retains her current bob and outfit during ordinary dialogue. Her static side pose faces the requested direction, and the kidnap retains its explicit story art.
- Standing cast using the shared talking motion nod over planted feet, including Raditz during leaning dialogue.
- Regression and proof: `tests/namek-homecoming-e2e.cjs` checks Bulma and Raditz switching speaking states on desktop and phone.

### Western Shoal fight-to-report transition — art audit Batch 9
- The last defeat clears the temporary combat KO sprite as the report takes over. An overlapping player is moved to clear ground beside the report cast.
- Test and proof: `tests/namek-super-saiyan-brothers-e2e.cjs` checks the first rendered aftermath and Goku’s position on desktop and phone.


### Frieza at 100% — art audit Batch 12
- The transformation keeps Frieza’s proportions and indicates full power with the existing aura.
- The finale browser test compares sprite width and Death Beam origin at both powers on desktop and phone.


### Namek wish continuity — art audit Batch 13
- Bulma’s report uses the wish ceremony’s close-up scale. Guru stays visible after the first wish.
- The sequence cues audio for Porunga rising, the three wishes and liftoff. The homecoming regression checks cue dispatch, and the finale frame test checks Guru’s presence and cast scale.


### Western Shoal knockback and counterattack — art audit Batch 14
- The awakening carries the knockback across the dialogue transition and shows the brothers recovering. The phone shot places the group closer to the dialogue box.
- Frieza aims from his palm at Krillin. Both brothers use their release poses before the impact and Frieza’s fall.
- The finale frame test checks the recovery and captures both release poses on desktop and phone.
