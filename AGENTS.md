# Ki Fighter — Character and NPC Production Rules

These instructions apply whenever creating, replacing, animating, or integrating a playable fighter, enemy, boss, mentor, merchant, or other NPC in Ki Fighter. Read this file before changing character art or character rendering. These are **production acceptance rules**, not optional suggestions.

## 1. Art direction and identity
- Use the existing approved in-game character design as the source for every new pose, animation, or rendering fix. Preserve the face, hair, outfit, colors, silhouette, and proportions. Change the design only when the owner explicitly requests it. If several references exist, use the character art currently rendered in the game for the relevant form.
- Cast: the owner approved the Dragon Ball cast for the story campaign (2026-11-27). Do not import ripped or official sprites, art or audio; all art is drawn for this project. Supporting enemies and incidental NPCs (random monsters, villagers) are original designs.
- Art style (owner decision, 2026-11-28): **chunky cartoon / toon style**, like a polished casual mobile game. This replaces the earlier GBA pixel-art direction; pixel assets stay only until their cartoon replacement lands.
- Top-down 3/4 camera. Rounded, chunky proportions (head about a third of body height), bold dark outlines of consistent weight (about 3 px at a 128 px wide cell), bright saturated colours, soft cel shading: one base tone, one shadow tone, one highlight, plus a soft ambient-occlusion shadow at the feet.
- No photographic textures, noisy gradients, or pixel-art dithering mixed into toon assets. Scenery, buildings, UI and characters must share the same outline weight, light direction (top-left) and palette saturation.
- **Match the approved in-game cast before building a new atlas.** Use rendered Goku, Raditz, and the closest approved character in the same role as the visual benchmark. At the same camera zoom and intended world scale, compare anatomy, silhouette, stance, facial features, costume construction, outline weight, and the placement of light and shadow. Preserve the new character’s own build and distinguishing features.
- **Require character-specific artwork in every direction and pose.** Draw a coherent head, neck, torso, shoulders, hands, knees, and feet, with believable joint placement and foreshortening for the pose. Give clothing and armor readable seams, overlaps, and material shading. Generic rounded primitives, palette swaps, and reused silhouettes are suitable for blocking out a pose and fail production review when they remain visible as the finished character. A reusable rig may supply timing and anchors. Each character still needs its own finished drawings.
- **Use a visual check before integration and before merging.** First review a side-by-side of front, rear, and both profiles, plus one moving or attack pose, against the approved cast at gameplay size. Then inspect desktop and mobile captures of the completed character next to that cast, using a clip for motion. Hold the asset from `main` if its rendering, proportions, or motion still look out of place, even when atlas and gameplay tests pass.
- Keep one canonical character design sheet specifying hair, face, outfit, proportions, accessories, color palette, and transformation differences. Every animation must depict **the same character**.
- A transformation changes explicitly approved features (e.g., hair, aura, colors), not identity, body scale, costume geometry, or alignment.
- Match the game's existing on-screen character footprint. Do **not** increase sprite size to make a pose fit; adjust the source artwork inside the fixed cell.

## 2. Atlas contract
- Standard fighter source cell: **128x192 pixels** for cartoon sheets (legacy pixel sheets: 64x96). All frames in a sheet share that exact cell size and have no padding, gridlines, labels, or gaps.
- Use one uniform grid with explicit columns, rows, and frame order documented beside the asset in a manifest. Overall dimensions must equal columns*cell width by rows*cell height.
- Align feet to the same baseline and character center consistently in all frames; keep weapons, fists, hair, and effects inside the cell unless a separately rendered effect is intentionally used.
- Export PNG RGBA with a genuinely transparent background; no magenta/white fringe. Never rely on runtime color-key removal.
- Cartoon sheets render with smoothing on; legacy pixel sheets use nearest-neighbor. Do not scale atlas cells independently per action.
- 128x192 is the default **fighter** contract. A noncombatant NPC may use another fixed cell size only if its manifest explicitly declares it and its renderer handles it. Do not silently mix dimensions.
- Keep large beams, auras, projectiles, impacts, and screen effects **out of character atlases**. They are separate effect assets with their own origin and timing.

## 3. Directional animation contract

- Every character shown in the game, including enemies, ambient NPCs, companions and cutscene cast, must have animation. Require visible idle motion plus distinct frames for every action the character performs. Verify the actual clips during gameplay or the corresponding cutscene before shipping.
- Every mobile character needs down/front, up/back, left, and right movement. Horizontal mirroring is permitted only when asymmetry is absent and the result remains visually correct.
- Minimum playable fighter clips: idle, four-direction walk, run/dash, punch, kick, Ki shot, Ki charge, beam charge, beam release/sustain, hurt, knockdown/KO, and transformation if applicable.
- NPCs require idle plus movement in every direction they actually travel, and interaction/talk if they interact. Stationary NPCs need an idle loop and at least one interaction reaction.
- Bosses require telegraph, attack, recovery, hit reaction, and defeat clips in addition to movement.
- Use enough distinct frames to make motion readable. A single held pose must not be represented as a complete animation.
- Each clip declares frame indices, playback rate, whether it loops, facing behavior, action duration, and transitions.

## 4. Poses, anchors, and combat effects
- Keep normal Ki shots and Kamehameha/beam skills as **different states and clips**. Never trigger a beam charge/release pose from an ordinary Ki projectile.
- Declare per-frame local anchors for **feet, center, left hand, right hand, muzzle/beam emission**, and optional head/hitbox. Coordinates are relative to the character's draw origin and respect horizontal mirroring.
- During a beam, the charge orb, emission muzzle, continuous beam, collision geometry, and beam trace must use the same frame-aware origin and facing. Do not reuse anchors from a different atlas or character.
- Charge orb grows between hands; release emerges from hands; beam extends progressively with a moving head; impact and fade are separate, timed visual states.
- Do not simulate a cinematic beam by stretching or repeating an obviously tiled motif. Keep a continuous white-hot core, layered plasma, controlled edge motion, traveling tip, and proportionate impact.
- Effects must not obscure the entire fighter or appear bigger than intended at native game scale.

## 5. NPC implementation
- Each NPC must have a stable ID, role, design reference, atlas manifest, world position, facing, collision footprint, interaction radius, dialogue/behavior state, and animation state machine.
- Render order is based on world-space feet position, so characters pass in front of and behind scenery correctly.
- Collision, interaction point, speech indicator, and shadow must remain aligned with the visible feet and body.
- NPC visual style and scale must match the hero and environment. Do not mix a detailed atlas hero with simplistic vector NPC placeholders in the final production scene.
- Reuse the animation pipeline and asset loader rather than adding another competing draw layer or silently falling back to old character artwork.

## 6. Safe integration and cleanup
1. Inspect existing assets, render paths, input states, and character scale before generating anything.
2. Make a clip/atlas manifest and a contact sheet before integration. Review pose consistency and all four directions.
3. Export and validate every PNG: dimensions, transparency, no bleed, frame count, alignment, and identical silhouette.
4. Integrate the new atlas through **one** authoritative render path. Remove or disable superseded draw layers and stale asset references; do not stack ghosted characters.
5. Keep existing movement, controls, collisions, camera, NPC interactions, and performance unchanged unless the task explicitly changes them.
6. Test normal and transformed forms, each direction, every action, transitions, attacks, damage, KO, and effects. Verify on desktop Chromium and mobile viewport, including screenshots/video of the actual gameplay.
7. Run repository smoke checks locally; browser regression runs once per batch in CI (see §10). Do not claim visually verified or production-ready merely because a commit or static assertion succeeded.
8. Commit on the active feature branch. Merge tested and validated changes to `main` in the same turn. Keep changes on the feature branch when a required check fails or the owner asks to review them before merging.

## 7. Acceptance checklist
- [ ] Recognizably the same approved character in every frame and state
- [ ] Correct 3/4 perspective and consistent native display scale
- [ ] Exact cell dimensions, grid manifest, and transparent clean PNG
- [ ] Side-by-side comparison at gameplay scale confirms character-specific anatomy, costume detail, perspective, outlines, and shading match the quality of the approved cast
- [ ] Feet baseline stable; no clipping or jitter
- [ ] All required directions and action clips exist and animate
- [ ] Correct independent Ki, melee, and beam poses
- [ ] Frame-specific hand anchors for charge, projectile, and beam
- [ ] Effects aligned to hands and hit detection, not legacy art offsets
- [ ] One character renderer; no obsolete sprite layers
- [ ] Verified in real gameplay at desktop and mobile sizes
- [ ] Smoke and browser tests pass; screenshots inspected

If an atlas is only a partial pack (e.g., 16 combat frames), label it **partial**. Never call it a complete production character.

## 8. Show the owner proof
- Include evidence in every delivery that claims a Ki Fighter change is fixed. Name the tested build or commit and summarize the checks actually run.
- For visual or gameplay changes, attach a screenshot, frame sequence, or short recording from the running game. Use a sequence or recording when the claim depends on motion. Show each affected mode if the change spans multiple modes.
- For nonvisual changes, include the relevant test result or a reproducible before-and-after check. If part of the change could not be verified, say what remains unverified.

## 9. Keep the story index current on main

- Before merging to `main`, review [docs/STORY_INDEX.md](docs/STORY_INDEX.md) against the changes being merged.
- If a change affects playable story, quest objectives or rewards, worlds or locations, unlocks, or campaign save and resume behavior, update the index in the same merge. Include stable IDs, handoffs, and source links where applicable.
- Check that each affected entry reflects what the game actually supports. Review-only and unrelated changes require no index edit.

## 10. Work with a small token budget

Every session and agent works this way unless the owner asks otherwise.

**Plan**
- Start from [docs/CODEMAP.md](docs/CODEMAP.md) to find the code, then read only the needed ranges (`grep -n`, `sed -n 'a,bp'`). Never read `index.html` whole; it is about 6,500 lines.
- Group work into batches of 2–3 tasks that touch different files. Give each task exact file and function pointers so nobody re-explores the repo.
- Model per task: the smallest that fits. Mechanical edits, tests and docs use a small, fast model. Normal features and bug fixes use the default model. Use the strongest model only for new art, visual design or hard debugging.
- Run at most 3 agents at once, each in its own worktree, because Chromium runs compete for the same CPU.

**Build**
- Make small, local edits. Don't reformat or move code you didn't need to touch. Bump the `?v=` token only for files you changed.
- Agents run only `node tests/smoke.cjs`, the node unit tests and at most their own new or changed browser test, once. They never run the full Chromium suite.
- Screenshots: after-shots only, one desktop and one phone, of the changed screens. Use a before-shot only when the change is visual and the difference is the point. Build one labelled contact sheet rather than sending many files.
- Commit when the task is done. An agent's report is at most 15 lines: branch, commit, what changed, what is unverified, and screenshot paths.

**Merge and test**
- The coordinator merges the batch branches into the feature branch. On a `?v=` conflict in the script line of `index.html`, keep every changed token from both sides. Then rerun the smoke and unit tests.
- Push and open one pull request per batch. CI is the Chromium run for the batch, and the owner pays no tokens for it. On a pull request, `browser-regression.yml` runs the tests the change affects plus the core set, selected by `scripts/select-tests.cjs`. Pushes to `main` and feature branches run the full suite. Add every new browser test to `tests/browser-matrix.json`.
- Merge to `main` only when every check run has completed with `success`. A failure is either fixed or rerun once to show it is flaky; report which. Never skip a test to get green. A test that still fails stays out of the CI matrix and is listed in the pull request.
- Reproduce a CI failure locally only for that one test, using `scripts/run-tests.cjs <filter>`.
- Send the owner the contact sheet plus a short summary covering what changed, what is unverified and what is next.

## 11. Keep the cutscene log current
- Any PR that adds or re-stages a cutscene updates [docs/CUTSCENES.md](docs/CUTSCENES.md) in the same merge: the status row, plus a Fix record entry with the PR, the test and the proof.
- A cutscene is Done only when its frame-capture test passes in CI and the owner has seen the proof.
- Known remaining problems are listed in the log, never hidden.
