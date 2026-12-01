# Ki Fighter integration
Repository: omrilew/ki-fighter. Inspect actual live branch and renderer before changes.
1. Extract ZIP outside repo. Read asset_manifest.json, preferred_candidates.json, validation.json and original art-prompts.md. Resolve every logical path via the manifest file field; duplicate paths are aliases, not physical files. Preferred candidates are newest integration candidates, not approved art.
2. Copy only reviewed assets into the existing runtime asset directory. Keep old assets until smoke tests pass. Never load reference atlases or unclassified assets automatically.
3. Use cell dimensions, grid, directions and anchors from each record; reject records with issues. Character rows normally down/up/left/right; do not infer directions for single-row boss strips. Use explicit frame rectangles where supplied. Missing timing or hand anchors must be authored and tested, not guessed as verified.
4. Render exactly one character sprite per frame. Clear previous form on transition; normal charging has no aura. SSJ and Kaioken use separate effects; Kaioken retains normal hair. Beam head/body should align at hand or mouth socket; rotate and tile body without seams.
5. Test all directions, attacks, transitions, mobile joystick release, camera scale, collision and asset loading on live branch. Add automated checks for missing files, bounds and duplicate layers.
6. Replace procedural and hybrid drafts with articulated artwork; review all extractions for clipping, transparency, consistency. Check terrain seams, door states, damaged scenery, Great Ape tail cut and transformation. No production approval implied.
7. Commit in small reversible changes, run tests and report actual results. Do not overwrite working assets with unreviewed candidates.
