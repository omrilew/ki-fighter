# Ki Fighter Pixel Core trial

Serve the branch root with a static file server. Open `/pixelcore-lab/` for the original combat sandbox or `/?pixelcore=1` to compare the biped's idle and four-facing walk in the actual campaign. Open `/` for the reference renderer.

The rig is built from proportions, parts and color ramps. The campaign passes its real facing, cumulative walking distance and foot position into that rig each frame. Pixel Core computes the biped pose and the game draws the parts through a Canvas2D adapter. This trial exercises Pixel Core's **figure and motion** code. The full WebGL2 renderer, material lighting and palette pass are a separate integration.

Combat, flight, charge, Kaio-ken, Super Saiyan and cutscenes use the approved renderer. The alternate silhouette and the switch back to approved action sprites are visible in the trial. Assess motion and footprint here before deciding whether to draw a matching procedural model or use Pixel Core for separate scenery tests.

[Pixel Core source and workflow](https://github.com/xikhar/pixelcore)

## Goku art pass
The shared procedural rig now uses revised proportions, individual lateral hair tufts for base and SSJ, a navy undershirt, sash and near wrist cuff. This is an untested art iteration; the campaign remains opt-in and the full WebGL2 renderer is not integrated.

## Hand-sculpted hero
The player now uses the upstream createFigure sculpt grid directly, following characters.md sections 3 and 4: independently shaped torso, jaw, layered hair, limbs, boots, cuffs and gait. Enemy retains the basic biped. Canvas2D adapter remains in use. No browser or visual checks performed in this iteration.
