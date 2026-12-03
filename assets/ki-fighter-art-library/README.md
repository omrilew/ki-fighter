# Ki Fighter Art Library

Source art kept so that runtime atlases can be re-exported. Everything not referenced by the game or by a build script under `scripts/` was removed (superseded drafts, candidates, previews, unused sheets).

- `master-art-pack/` keeps only the sheets that the runtime loads or that a build script reads:
  - `21_npc/`, `22_npc_combat/`: loaded by `library-sprites.js` (villagers, bandit, thug, ninja, soldier, brute) plus the `*-talk` and Raditz carry sheets reserved for NPC work.
  - `17_integration/characters/` and `../goku-integration-pack/` sheets: inputs of `scripts/build-goku-toon.py`.
  - `18_parallel/` candidates and `references/environment.png`: inputs of `build-world-art.py`, `build-cast-toon.py`, `build-terrain-art.py`.
  - `20_items_ui/` (dragon balls, scouter), `23_bosses/references/`, `26_great_ape/great-ape-ko.png`, `27_world/` (buildings, vegetation, scenery used by build scripts and a few runtime loaders).
  - `master/`, `progress.json`, `art-prompts.md`: original source-of-truth manifests and prompts.
- `goku-integration-pack/`: the Goku combat frame sheets and `animation_manifest.json` read by `build-goku-toon.py`.
- `enemy-sprite-candidates/`: only the views listed in the `ROSTER` of `scripts/build-encounter-motion.py`.

The game loads its runtime assets through the manifests in `assets/`, not from this folder, except the paths listed above.
