# Cartoon character sheets: prompt for the animation creator

Send the shared prompt below, then one character block at a time.

## Shared prompt (send with every character)

> Make a 2D game sprite sheet in a **chunky cartoon mobile-game style**: rounded, chubby proportions (the head is about a third of the body height), bold dark-brown outlines of even weight, bright saturated colours, and soft cel shading (one base tone, one shadow tone, one highlight). Light comes from the top-left. The camera is **top-down 3/4**, like a casual mobile strategy game.
>
> **Format:**
> - PNG with a fully transparent background: no white, magenta or checkerboard fringe.
> - Every frame sits in a **128×192 px cell**. No gaps, gridlines, labels or padding.
> - The feet sit on the same baseline in every frame, **12 px above the bottom of the cell**, horizontally centred.
> - The character fills about 150 px of the 192 px height. Keep fists, hair and feet inside the cell.
> - Do **not** draw auras, beams, ki balls or impact effects. The game draws those separately.
>
> **Layout:** one row per action and direction, frames left to right. Directions in this order: **down (facing camera), up (back), left, right**.
>
> | Action | Frames per direction | Loops? |
> |---|---|---|
> | idle (breathing) | 4 | yes |
> | walk | 6 | yes |
> | run / dash | 6 | yes |
> | fly (body tilted forward, legs trailing) | 4 | yes |
> | punch | 4 | no |
> | kick | 4 | no |
> | ki shot (one hand thrust forward) | 4 | no |
> | ki charge (fists clenched, crouched, powering up) | 4 | yes |
> | beam charge (hands cupped at the hip) | 4 | yes |
> | beam release (both palms forward) | 4 | yes |
> | hurt | 2 | no |
> | knockdown / KO | 4 | no |
>
> That makes 12 actions × 4 directions = 48 rows. Make the sheet 6 frames wide (768 px); leave unused cells transparent.
>
> Also send a small JSON file listing, per frame: the feet position, and for punch, ki shot and beam frames, the position of the hand the energy comes from.

## Character blocks

**Goku (hero):** spiky black hair, orange gi with a blue undershirt, blue wristbands, blue sash, blue boots. Friendly, confident face. Also make a **Super Saiyan** sheet: identical in every frame except golden upswept hair and teal-green eyes. Plus a 12-frame transformation sequence (power-up crouch → scream → golden hair), facing down.

**Gohan (child, about 60% of Goku's height):** spiky black hair, a round red cap with an orange four-star ball on top, an orange-red tunic, navy trousers. Needs: idle, walk, run, fly, talk (2 frames), cry (2 frames), carried (held under an arm, 2 frames).

**Krillin:** short, bald with six small dots on his forehead, orange gi with a blue undershirt and sash. Needs: idle, walk, run, fly, talk, plus a ki shot and a punch.

**Master Roshi:** short old man, bald, long white beard and moustache, round sunglasses, orange Hawaiian-style shirt, tan shorts, green turtle shell on his back, a wooden walking stick. Needs: idle, walk, talk, laugh (2 frames).

**Bulma:** teal hair, pink dress over purple leggings, brown boots. Needs: idle, walk, talk, surprised (2 frames).

**Piccolo:** tall, green skin, white turban and big white cape with shoulder pads, purple gi, blue sash, brown shoes. Needs the full fighter list, plus a Special Beam Cannon charge (two fingers on the forehead, 4 frames) and fire (2 frames).

**Raditz (boss):** very tall and muscular, huge spiky black mane down to his knees, black-and-brown Saiyan armour with shoulder pads, red wristbands, a green scouter over his left eye, a brown tail around his waist. Needs the full fighter list, plus a telegraph (wind-up, 3 frames), a carrying-Gohan idle and fly (4 frames each), a restrained pose (arms pinned, 2 frames) and a defeat pose.

**Enemies (original designs, same style):** bandit, thug, ninja, soldier, brute. Each needs: idle, walk, attack telegraph, attack, recovery, hurt, knockdown, in all 4 directions.

## Delivery

Put each sheet in a zip with its JSON file and send it here. Name files like `goku-base.png`, `goku-ssj.png`, `gohan.png`, `raditz.png`.
