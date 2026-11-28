# Ki Fighter art prompts (cartoon style)

Send the **style block** with every request, then one asset block. Each asset block says exactly what file to send back.

---

## 0. Style block (paste with every request)

> **Style:** chunky cartoon mobile-game art, like a polished casual strategy game. Rounded, soft, chubby shapes. Bold dark-brown outlines (#34221E) of even weight on every object. Bright, saturated colours. Soft cel shading: one base tone, one shadow tone on the lower right, one highlight on the upper left. Light always comes from the **top-left**. No photo textures, no noise, no pixel art, no blur.
>
> **Camera:** top-down 3/4 view (we see the top and the front of things), the same angle for every asset.
>
> **Background:** fully transparent PNG. No glow, no drop shadow, no ground under the object, no checkerboard. If the tool can't do transparency: one flat pure green #00FF00 behind everything, with nothing touching or glowing into it.

---

## 1. Characters

**Format for every character:**
- **One PNG per action.** Each PNG has 4 rows: **down (facing camera), up (back), left, right.**
- Frames go left to right in **128×192 px cells**, with no gaps or padding.
- Feet sit on the same line in every frame, **12 px above the cell bottom**, centred.
- The character is about 150 px tall (children and small characters are shorter, as noted).
- Name each file `<character>-<action>.png`, e.g. `goku-walk.png`.

| Action | Frames | Notes |
|---|---|---|
| idle | 4 | breathing loop |
| walk | 6 | loop |
| run | 6 | loop, leaning forward |
| fly | 4 | body tilted forward, legs trailing, loop |
| punch | 4 | wind-up, hit, hit, recover |
| kick | 4 | |
| kishot | 4 | one palm thrust forward |
| charge | 4 | fists clenched, crouched, powering up; loop |
| beamcharge | 4 | hands cupped at the hip (Kamehameha); loop |
| beamfire | 4 | both palms forward; loop |
| hurt | 2 | |
| ko | 4 | falls and lies down |
| talk | 2 | NPCs only: small gesture |

No auras, beams, ki balls, sparks or dust in character art. The game draws those separately.

**Goku:** spiky black hair, orange gi, blue undershirt, blue wristbands, blue sash, blue boots, cheerful face. All fighter actions.
**Goku Super Saiyan:** identical to Goku in every frame except golden upswept hair and teal eyes. All fighter actions. Plus `goku-transform.png`: 1 row, 12 frames facing down (crouch, scream, hair turns gold).
**Gohan:** a small child, about 95 px tall. Spiky black hair, round red cap with an orange four-star ball on top, orange-red tunic, navy trousers. Actions: idle, walk, run, fly, talk, plus cry (2 frames) and carried (2 frames, held under someone's arm).
**Krillin:** short, about 125 px tall. Bald with six small dots on his forehead, orange gi, blue undershirt and sash. Actions: idle, walk, run, fly, talk, punch, kishot, hurt, ko.
**Master Roshi:** short old man, about 120 px tall. Bald, long white beard, round sunglasses, orange Hawaiian shirt, tan shorts, green turtle shell on his back, wooden cane. Actions: idle, walk, talk, plus laugh (2 frames).
**Bulma:** teal hair, pink dress, purple leggings, brown boots. Actions: idle, walk, talk, plus surprised (2 frames).
**Piccolo:** tall, about 170 px. Green skin, white turban, big white cape with shoulder pads, purple gi, blue sash. All fighter actions, plus specialcharge (4 frames: two fingers on the forehead) and specialfire (2 frames).
**Raditz (boss):** very tall, about 180 px. A huge black mane down to the knees, black and brown Saiyan armour, red wristbands, green scouter over the left eye, brown tail around the waist. All fighter actions, plus telegraph (3 frames, wind-up), carry-idle and carry-fly (4 frames each, holding Gohan under one arm), restrained (2 frames, arms pinned from behind).
**Enemies (original designs, not Dragon Ball characters):** bandit, thug, ninja, soldier, brute. Actions: idle, walk, telegraph (2), attack (3), hurt, ko.
**Villagers (original designs):** 4 different villagers. Actions: idle, walk, talk.

---

## 2. Ground tiles

- **Format:** one PNG per ground type, **512×512 px, seamless** (it must tile with no visible edges), viewed straight from above, with no objects that stick up.
- **Colour:** keep each tile mostly one colour family with gentle detail. The game tints and shades it.
- **Files:** `ground-<name>.png`

| Name | Description |
|---|---|
| grass | bright green lawn, a few little grass tufts and tiny white/yellow flowers |
| forest | darker green grass with fallen leaves and twigs |
| pinewood | blue-green moss with pine needles |
| meadow | light green grass with lots of small flowers |
| blossom | grass sprinkled with pink petals |
| road | rounded cobblestones in light grey-beige with brown earth between them |
| dirt | packed brown path, small pebbles |
| beach | light golden sand, soft ripples, a few shells |
| desert | warm orange sand with wind ripples |
| waste | red-brown cracked dry earth |
| rock | grey stone slabs with soft cracks |
| snow | soft white snow with blue shading and sparkles |
| shallow | turquoise shallow water, light ripples |
| sea | blue sea, cartoon wave strokes |
| deep | dark blue deep water, few strokes |

Also send `shore-foam.png`: a 512×64 seamless horizontal strip of white foam and wave edge, for where water meets land.

---

## 3. Scenery props

- **Format:** one PNG per object, cropped tight, transparent, object standing upright.
- **Scale:** **4 px per game pixel.** A normal tree is about 120×240 px; a boulder about 100×90 px.
- The object's base (trunk bottom, rock bottom) touches the bottom edge of the image, centred.
- **Files:** `prop-<name>.png`

Trees, 3 variants each (`-1`, `-2`, `-3`):
- round (green puffy canopy)
- autumn (orange)
- purple
- cherry (pink)
- birch (white trunk)
- pine (tiered)
- snowpine (snow on the tiers)
- palm (curved trunk, drooping fronds)
- dead (bare branches)
- willow (teal, drooping)

Rocks, 2 variants each:
- boulder (grey)
- mossboulder
- sandstone (orange)
- icerock (pale blue)
- menhir (standing stone)
- hoodoo (stacked desert rock pillar)
- crystal (cyan)

Plants and small props, 2 variants each:
- bush
- flowers
- sunflowers
- reeds
- fern
- mushrooms
- stump
- log
- cactus
- grass tuft
- fence segment (wood)
- signpost
- lantern
- barrel
- crate

---

## 4. Buildings

- **Format:** one PNG per building, the same top-down 3/4 view, transparent, base at the bottom edge.
- **Scale:** 4 px per game pixel. A small house is about 400×400 px.
- Also send `<name>-door.png`: a small crop of the door, open.
- **Files:** `bldg-<name>.png`

| Name | Description |
|---|---|
| kamehouse | pink two-storey beach house with a red roof, "KAME HOUSE" on the front, a palm, a beach chair |
| gokuhouse | small round dome cottage in the mountains, chimney, firewood pile |
| capsulecorp | big white dome building with the Capsule Corp logo, round windows |
| capsulehome | small white capsule dome home |
| dojo | wooden Japanese dojo hall with a sliding door, lanterns |
| village-house | 3 variants: cosy village houses |
| shop | village shop with an awning |
| korintower | the base of a very tall thin white tower, 600 px tall; the top fades into clouds |
| watchtower | stone tower ruin, snowy top |
| shrine | small stone shrine |
| pod | round Saiyan space pod in a small crater, hatch open |
| pod-closed | the same pod, hatch shut |
| ruins | 2 broken stone pillars, red rock |
| well | village well |
| hut | fisherman's hut |

---

## 5. Effects

- **Format:** one PNG per effect, a horizontal strip of frames, transparent.
- **Files:** `fx-<name>.png`

| Name | Frames × cell | Description |
|---|---|---|
| kiball | 4 × 64×64 | blue-white ki ball, spinning |
| kiball-ssj | 4 × 64×64 | gold-white ki ball |
| beam-head | 4 × 128×128 | the Kamehameha front tip, round, blue-white |
| beam-body | 4 × 256×96 | a seamless horizontal stretch of beam, white core, blue edge |
| beam-charge | 6 × 96×96 | a growing blue orb between cupped hands |
| aura | 6 × 192×256 | white-blue flame aura around a standing body, back part only |
| aura-ssj | 6 × 192×256 | gold flame aura |
| hit | 4 × 96×96 | cartoon impact star burst, yellow-white |
| explosion | 8 × 192×192 | cartoon explosion puff, orange to grey smoke |
| dust | 5 × 64×64 | dust puff |
| levelup | 8 × 128×256 | golden light pillar |
| heal | 6 × 96×96 | green sparkle rise |

---

## 6. Items and UI

**Item icons:** 128×128 each, the same style, on transparent. Files `item-<name>.png`:
- senzu (bean)
- turtleshell (training shell)
- weights
- gloves
- wristbands
- boots
- gi (Dragon Gi)
- scouter
- crown
- compass
- beads
- band (headband)
- core (frost crystal)
- token (wooden token)
- dragonball-1 through dragonball-7 (orange ball with 1–7 red stars)

**UI pieces:** chunky rounded buttons, like the reference "Merge" button.
- `ui-button.png`: 384×128, blue, plus 3 more colour versions: `-green`, `-orange`, `-red`.
- `ui-round.png`: 160×160, a round action button.
- `ui-panel.png`: 512×512, a cream/wood rounded panel. Its corners must stay the same when the middle stretches.
- `ui-bar-frame.png`: 512×64, a health-bar frame; `ui-bar-fill-hp.png` (red-green) and `ui-bar-fill-ki.png` (blue) are fills that fit inside it.
- `ui-icons.png`: 8 icons in a row, 128×128 each: punch, kick, ki, beam, fly, transform, senzu, map.

---

## How to send

Zip each group (for example all of `goku-*.png`) and send it here. I check every file: transparency, sizes, alignment and the foot line. Then I wire it into the game and send screenshots before merging.

**Priority order if you're doing it in batches:**
1. Ground tiles
2. Props
3. Goku
4. Gohan, Raditz, Piccolo
5. Buildings
6. Effects
7. The rest
