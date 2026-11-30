# Goku: missing animations prompt

Goku's idle, walk, run, fly, punch, transformation, SSJ idle and SSJ walk are in the game. Every sheet below is still missing, and the game is borrowing poses from other moves to fill them.

**Attach to every request:**
- `docs/goku-style-reference.png`: the proportions to match.
- `goku-punch.png` and `goku-ssj-idle.png` from the master library, as example sheets.

---

## Paste this with every request

> Draw new animation sheets for **the same Goku** as the attached reference sheets (`goku-punch.png`, `goku-ssj-idle.png`, `goku-style-reference.png`). It must look like the same artist drew it on the same day.
>
> **Match exactly:**
> - Proportions: big chibi head (about 40% of height), short sturdy body, oversized fists and boots.
> - Height: about 150 px from the top of the hair to the soles.
> - Outline: dark-brown (#34221E), same thickness.
> - Shading: cel shading lit from the top-left.
> - Colours:
>   - orange gi;
>   - navy undershirt, wristbands, sash and boots;
>   - black hair, or golden hair and teal eyes for Super Saiyan.
>
> Do **not** make him slimmer, taller or more detailed than the reference. Every new frame must sit next to the reference frames without Goku changing size.
>
> **Grid:**
> - Every frame is a **128×192 px cell**, with no gaps, padding, labels or grid lines.
> - One PNG per action, with **4 rows in this order: down (facing camera), up (back), left, right**. Frames go left to right.
> - Image size = frames × 128 wide, 4 × 192 tall.
> - **Feet on the same line in every frame: 12 px above the cell bottom (y = 180), centred at x = 64.** Airborne poses keep the body centred over that point.
> - Hair, fists and feet stay inside the cell.
>
> **Transparency:** a real transparent background (RGBA PNG). No shadow on the ground, no glow, no checkerboard, no white or green fringe.
>
> **No effects in the character art:**
> - no auras, ki balls, beams, sparks, speed lines or dust.
> - The game draws those on its own layer at the hands. Leave the hands empty and **clearly visible**, never covered by the body.
>
> **Animation:**
> - real key poses with anticipation, action and recovery;
> - every frame clearly different from the one before;
> - the hair and gi follow one frame behind the body.
>
> **Camera:** top-down 3/4, the same as the reference.
>
> **Left and right:** draw both rows (don't just mirror). Goku's sash knot and hair must stay consistent.

---

## The sheets

Send each as `<name>.png`. Do base form first. SSJ is then the same poses with golden hair and teal eyes, identical in every other way.

### 1. Base form (most needed)

| File | Frames | Poses |
|---|---|---|
| `goku-charge.png` | 4, loop | **Powering up.** Wide stance, knees bent, fists clenched at the hips, elbows out, chest pushed forward, head tilted back, shouting.<br>1: settle into the stance. 2: tense up (shoulders rise). 3: shout (mouth wide, body slightly taller). 4: back to the tense pose. Frames 2–4 loop. |
| `goku-kishot.png` | 4 | **One-hand ki blast.**<br>1: pull the right hand back to the hip. 2: push the palm forward, arm fully straight, fingers open. 3: hold, with a small recoil. 4: recover toward the guard. The open palm must be clearly at the front of the pose (that is where the ki ball appears). |
| `goku-beamcharge.png` | 4, loop | **Kamehameha charge.** Side-on stance, both hands cupped together at the hip on the back side, wrists touching, palms facing each other with a gap between them (the glowing ball sits there). Knees bent, eyes focused. Frames: a small breathing and tension cycle; the hands stay in place. |
| `goku-beamfire.png` | 4, loop | **Kamehameha fire.** Both arms thrust straight forward, wrists together, palms open toward the target, front foot forward, back leg braced. Frame 1: the thrust. Frames 2–4: hold against the recoil (the body pushed back slightly, the hair and gi blown back). The joined palms are where the beam starts: keep them at the same spot in frames 2–4. |
| `goku-hurt.png` | 2 | Hit reaction, **all 4 rows** (today only the side view exists). 1: head snapped back, body bent. 2: staggering. |
| `goku-ko.png` | 4 | Knocked down, **all 4 rows**. Falls and ends lying on the ground. Frame 4 is held. |

**Facing for the beam sheets:**
- down row: he faces the camera, and the hands are toward the camera.
- up row: back view, with the hands pointing away (just visible past the body).
- left and right rows: true side views.

### 2. Super Saiyan

The same poses as above, plus the moves SSJ is still missing:

| File | Frames | Poses |
|---|---|---|
| `goku-ssj-charge.png` | 4, loop | Same as `goku-charge` |
| `goku-ssj-kishot.png` | 4 | Same as `goku-kishot` |
| `goku-ssj-beamcharge.png` | 4, loop | Same as `goku-beamcharge` |
| `goku-ssj-beamfire.png` | 4, loop | Same as `goku-beamfire` |
| `goku-ssj-punch.png` | 4 | Same poses as `goku-punch.png` |
| `goku-ssj-kick.png` | 4 | 1: knee up, wind-up. 2: kick extending. 3: leg fully straight at chest height. 4: recover. |
| `goku-ssj-run.png` | 6, loop | Strong forward lean, big strides, one frame with both feet off the ground |
| `goku-ssj-fly.png` | 4, loop | Same as `goku-fly.png`: body tilted forward, legs trailing |
| `goku-ssj-hurt.png` | 2 | All 4 rows |
| `goku-ssj-ko.png` | 4 | All 4 rows |

### 3. Also needed (lower priority)

| File | Frames | Poses |
|---|---|---|
| `goku-kick.png` | 4 | All 4 rows (today only the side view exists) |
| `goku-transform.png` | 12, 1 row (facing down) | **Redraw in the reference proportions** (the current one is a slimmer Goku). 1–3: crouch and clench. 4–6: scream with the head back. 7–9: the hair flickers gold and black. 10–12: golden hair, then settle into the SSJ idle pose. |

---

## Quality checklist (check before sending)
- [ ] Put a new frame next to `goku-punch.png` frame 1: same head size, body size and outline.
- [ ] Feet on y = 180 in every frame, centred.
- [ ] 4 rows: down, up, left, right. Every cell 128×192.
- [ ] No auras, ki, beams or glow anywhere in the PNG.
- [ ] The hands are visible and stay in place while the beam is fired.
- [ ] Transparent background, clean edges.

## Order to send
1. `goku-charge`, `goku-beamcharge`, `goku-beamfire`, `goku-kishot`
2. The same four for SSJ
3. `goku-ssj-punch`, `goku-ssj-kick`, `goku-ssj-run`, `goku-ssj-fly`
4. Hurt and KO in 4 directions, then `goku-kick`, then the redrawn transformation
