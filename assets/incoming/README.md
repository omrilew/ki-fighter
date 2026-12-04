# Incoming art

New drawings land here before they are validated and moved into the game. Full prompts, sizes and the list of what is needed: [docs/ART_NEEDED.md](../../docs/ART_NEEDED.md).

## Where
- One folder per request id: `assets/incoming/<asset-id>/` (for example `assets/incoming/CS-E1/piccolo-shield.png` plus `manifest.json`). The exact file names are on the `UPLOAD HERE:` line of each prompt block.
- Do not edit or overwrite existing assets and do not commit to `main`.

## How
- Simplest: send the PNGs to Claude in chat with the asset id.
- GitHub (a phone browser works): open `omrilew/ki-fighter`, go to `assets/incoming/<asset-id>/`, Add file, Upload files, choose "Create a new branch for this commit", then Propose changes and Create pull request.

## Rules
- PNG RGBA with a truly transparent background; no gridlines, labels or padding.
- Exact cell size from the prompt (128x192 fighters and NPCs, 256x320 Great Ape, 160x160 portraits, 64x64 tiles). One sheet per clip set (rows down, up, left, right) or frames named `<clip>-<dir>-<n>.png`.
- A `manifest.json` stub (see "How to deliver" in docs/ART_NEEDED.md), or say "Claude writes it".
- Original drawings only; no official or ripped Dragon Ball art.
- Claude validates, integrates and tests everything (desktop and phone proof) before anything ships.
