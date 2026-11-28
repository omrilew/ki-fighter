# Character art prompt, version 2

The first pack's characters came out like **paper puppets**: round joint caps at the shoulders and knees, limbs built from capsule shapes, a circle drawn on the face in side view, and walk frames that barely change. This prompt is written to stop that.

**Process:** do it in 3 steps, and send me each step before moving on.
1. **Design sheet:** one turnaround per character.
2. **One test action:** Goku walk only.
3. **Everything else**, once the walk is approved.

---

## Paste this with every request

> **Art quality (most important):** hand-illustrated 2D character art, like a polished commercial mobile game (Brawl Stars, Clash Royale, Rush Royale), with a chibi Dragon Ball feel. Draw each frame as a **real illustration**.
>
> Do **NOT**:
> - build characters from geometric primitives, capsules, circles or code-generated shapes;
> - show joint caps or "paper doll" / cut-out puppet construction;
> - draw a circle or outline on the face for ears or cheeks.
>
> Limbs are smooth, organic and tapered; elbows and knees bend naturally, inside the sleeve or pant leg.
>
> **Proportions:** chibi. The head is about 40% of total height. Big expressive eyes, short sturdy body, oversized hands and feet. **Hair is the character's signature:** big, chunky, clearly shaped spikes with highlights.
>
> **Rendering:**
> - bold dark-brown outline (#34221E), thicker on the outer silhouette, thinner on inner lines;
> - flat saturated colours with cel shading: base, shadow (lower-right) and highlight (upper-left);
> - small rim-light strokes;
> - light from the top-left.
>
> **Faces:**
> - **Front:** two big eyes, small nose dot, expressive mouth.
> - **Side:** a true **profile**, with the nose and chin pointing in the facing direction and one visible eye. The ear is a small shape at the back of the head, never a circle on the face.
> - **Back view:** shows only the back of the hair and head.
>
> **Animation:** real key poses with exaggeration.
> - **Walk:** contact → down → passing → up, then repeat on the other leg. Arms swing opposite to the legs. The body bobs up and down. The hair and gi bounce one frame behind.
> - **Run:** a strong forward lean, big strides, and one frame where both feet are off the ground.
> - **Attacks:** clear anticipation (wind-up), a stretched strike frame and a recovery. Use squash & stretch.
>
> Every frame must be clearly different from its neighbours.
>
> **Camera:** top-down 3/4 view, the same as a mobile strategy game. We see the top of the head a little.
>
> **Format:**
> - PNG with a fully transparent background: no glow, no shadow, no ground under the character.
> - One PNG per action, **4 rows: down (facing camera), up (back), left, right**, frames left to right.
> - Every frame sits in a **128×192 px cell** with no gaps.
> - Feet on the same line, **12 px above the cell bottom**, centred.
> - An adult is about 150 px tall, inside the cell.
> - No effects (auras, ki, beams, dust) in the character art.

---

## Step 1: design sheets

Send one image per character, 1024×512, transparent, with 4 full-body poses side by side: **front, back, left profile, right profile**. Use neutral standing poses.

Characters and their key look:
- **Goku:** spiky black hair (5 big front spikes, swept up), orange gi, blue undershirt, blue wristbands, blue sash knotted at the side, blue boots with yellow laces. Big friendly grin.
- **Goku Super Saiyan:** the same body and gi. Golden hair, spiky and pointing upward; teal eyes; a serious look.
- **Gohan (child, ~95 px):** spiky black hair, round red cap with an orange four-star Dragon Ball on top, orange-red tunic with a long collar, navy trousers. Big curious eyes.
- **Krillin (~125 px):** bald, six small dots on the forehead, no visible nose, orange gi, blue undershirt.
- **Master Roshi (~120 px):** bald, a long white beard down to his belly, white moustache, round black sunglasses, orange Hawaiian shirt with palm-leaf print, tan shorts, a green turtle shell on his back, a wooden cane.
- **Bulma:** teal hair in a ponytail, pink dress with a "BULMA" belt, purple leggings, brown boots.
- **Piccolo (~170 px):** green skin, white turban with a purple band, a large white cape with big square shoulder pads, purple gi, blue sash, brown shoes, antennae under the turban.
- **Raditz (~180 px):** very muscular, a huge black mane flowing down past his knees, a scowl, black-and-brown Saiyan armour with shoulder flaps, red wristbands and boots, a green glass scouter over his left eye, and a brown tail wrapped around his waist.

## Step 2: test action

**Goku walk:** 6 frames per direction, using the walk cycle described above. I check it in the game and send you a video before step 3.

## Step 3: all actions

| Character | Actions |
|---|---|
| Goku, Goku SSJ | idle 4, walk 6, run 6, fly 4, punch 4, kick 4, kishot 4, charge 4, beamcharge 4, beamfire 4, hurt 2, ko 4; SSJ also gets `goku-transform` (12 frames, facing down, 1 row) |
| Gohan | idle 4, walk 6, run 6, fly 4, talk 2, cry 2, carried 2 |
| Krillin | idle 4, walk 6, run 6, fly 4, talk 2, punch 4, kishot 4, hurt 2, ko 4 |
| Roshi | idle 4, walk 6, talk 2, laugh 2 |
| Bulma | idle 4, walk 6, talk 2, surprised 2 |
| Piccolo | all of Goku's actions, plus specialcharge 4 and specialfire 2 |
| Raditz | all of Goku's actions, plus telegraph 3, carry-idle 4, carry-fly 4, restrained 2 |
| Enemies (bandit, thug, ninja, soldier, brute, original designs) | idle 4, walk 6, telegraph 2, attack 3, hurt 2, ko 4 |
| Villagers 1–4 (original) | idle 4, walk 6, talk 2 |

File names: `<character>-<action>.png`, e.g. `goku-walk.png`, `goku-ssj-punch.png`, `master-roshi-laugh.png`.

## Quality checklist (the creator should check before sending)
- [ ] No joint caps, no capsule limbs, no face circles
- [ ] Side views are true profiles
- [ ] Every frame differs clearly from the frame before
- [ ] The walk has a bob, opposite arm swing and hair follow-through
- [ ] Same character, colours and size in every frame
- [ ] Transparent background, feet on the line, nothing cut off at the cell edges

## Also redo
- **The palm tree** (`prop-palm-1..3`): its leaves are stiff angular sheets. Ask for soft, drooping, feather-like fronds with leaflets, in the same style as the other trees.
