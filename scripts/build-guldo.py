"""Draw the Ki Fighter Guldo atlas. Run from the repository root."""
from math import cos, pi, sin
from pathlib import Path
import json

from PIL import Image, ImageDraw

CELL = (128, 192)
FEET = (64, 180)
DIRECTIONS = ("front", "rear", "left", "right")
CLIPS = dict(idle=4, walk=6, telegraph=3, attack=4, hurt=2, ko=4,
             charge=3, recovery=3, talk=3)
OUT = "#34221e"
GREEN, SHADE, LIGHT = "#86b746", "#598039", "#c9df75"
SUIT, INK = "#302a3b", "#1c1729"
CREAM, GOLD, RIB = "#fff1d7", "#e3af61", "#a46440"


def frame(row, clip, index, frames):
    image = Image.new("RGBA", (256, 384))
    d = ImageDraw.Draw(image)

    def coords(values):
        return tuple(round(v * 2) for v in values)

    def oval(box, color, edge=OUT):
        d.ellipse(coords(box), fill=color, outline=edge, width=5)

    def poly(points, color, edge=OUT):
        vertices = [coords(p) for p in points]
        d.polygon(vertices, color)
        if edge:
            d.line(vertices + [vertices[0]], fill=edge, width=5, joint="curve")

    def line(points, color=OUT, width=2):
        d.line([coords(p) for p in points], fill=color, width=width * 2, joint="curve")

    t = index / (frames - 1)
    cycle = index * 2 * pi / frames
    side = -1 if row == 2 else 1 if row == 3 else 0
    step = sin(cycle) if clip == "walk" else 0
    bob = ([0,-2,-3,-1] if clip == "idle" else [0,-3,-1])[index] if clip in ("idle", "talk") else round(-4 * abs(step))
    recoil = (1 - t) if clip == "hurt" else 0
    wind = t if clip in ("charge", "telegraph") else 1 if clip == "attack" else 1 - t if clip == "recovery" else 0
    shove = [0.55, 1, .92, .72][index] if clip == "attack" else 0
    x = 64 + side * (2 + 4 * shove - 6 * recoil)
    y = 127 + bob + 6 * recoil - 5 * wind
    for sign in (-1, 1):
        leg = x + sign * (10 + 3 * abs(step))
        foot = leg + (side or .45) * sign * step * 12
        lift = max(0, sign * cos(cycle)) * 7 if clip == "walk" else 0
        poly([(leg-7,y+12),(leg+7,y+12),(foot+6,170-lift),(foot-5,174-lift)], SUIT)
        oval((foot-8,165-lift,foot+9+2*side,178-lift), CREAM)
        line([(foot-5,173-lift),(foot+7,173-lift)], "#bbaca9", 2)

    hands = []
    # Shoulder plates, articulated gloves and torso.
    for sign in (-1, 1):
        shoulder = x + sign * (18 if side else 23)
        palm = shoulder + sign * (3 + 5 * wind) + (side or sign) * 16 * shove
        hand = y + 15 - 21 * wind - 5 * sign * step
        if clip == "talk" and sign == 1:
            hand -= 9 * (index == 1)
        line([(shoulder,y),(shoulder + sign*4,y+8),(palm,hand)], OUT, 14)
        line([(shoulder,y),(shoulder + sign*4,y+8),(palm,hand)], SUIT, 10)
        oval((palm-6,hand-6,palm+6,hand+6), CREAM)
        hands.append([round(palm,2),round(hand,2)])
        oval((shoulder-11,y-13,shoulder+11,y+3), GOLD)
        for rib in (-4, 2, 7):
            line([(shoulder+rib-2,y-10),(shoulder+rib,y-1)], RIB)

    oval((x-22,y-16,x+22,y+24), INK)
    poly([(x-19,y-14),(x+16,y-15),(x+21,y+4),(x+12,y+19),
          (x-14,y+18),(x-21,y+3)], CREAM)
    poly([(x-14,y+1),(x+16,y+1),(x+12,y+18),(x-12,y+16)], GOLD)
    line([(x-11,y+8),(x+13,y+8)], RIB)
    if row == 1:
        poly([(x-11,y-13),(x+12,y-13),(x+14,y+1),(x-13,y+1)], "#a78260")
    else:
        oval((x-3+6*side,y-10,x+3+6*side,y-5), "#865480")

    # Guldo's broad head and four eyes; profiles keep the far temple eye visible.
    face = x + 6 * side
    top = y - 61
    oval((x-32,top,x+32,y-11), GREEN)
    d.arc(coords((x-30,top+2,x+30,y-13)), 11, 125, fill=SHADE, width=8)
    d.arc(coords((x-24,top+6,x+19,y-20)), 207, 287, fill=LIGHT, width=7)
    if row != 1:
        for sign in (-1, 1):
            eye = x + sign*(26 if not side else 24) + 2*side
            oval((eye-6,top+13,eye+6,top+24), "#fff5ce")
            oval((eye-2+side,top+15,eye+2+side,top+22), "#552c47", None)
        for offset in ((-12, 11) if not side else (-7, 9)):
            eye = face + offset
            top_eye = top+24+(1 if offset*side<0 else 0)+2*wind
            if (clip == "idle" and index == 2) or clip == "hurt":
                line([(eye-7,top_eye+7),(eye+7,top_eye+5)])
            else:
                oval((eye-8,top_eye,eye+8,top_eye+12),"#fff9dc")
                oval((eye-3+side,top_eye+3,eye+3+side,top_eye+10),"#552c47",None)
        oval((face-6,y-24,face+6,y-17-(2 if clip=="talk" and index!=1 else 0)),
             "#71404c" if clip in ("talk","hurt","attack") else SHADE)
    else:
        line([(x-11,y-20),(x,y-17),(x+11,y-20)], SHADE)

    image = image.resize(CELL, Image.Resampling.LANCZOS)
    if clip == "ko":
        angle = (-78 if row == 2 else 78)*(.2+.8*t)
        fallen = image.rotate(angle, resample=Image.Resampling.BICUBIC, expand=True)
        box = fallen.getbbox()
        fallen = fallen.crop(box)
        fallen.thumbnail((116, 122), Image.Resampling.LANCZOS)
        image = Image.new("RGBA", CELL)
        image.alpha_composite(fallen, ((128-fallen.width)//2,180-fallen.height))
    anchors = dict(feet=FEET, center=[round(x,2),round(y,2)],
                   leftHand=hands[0],rightHand=hands[1],muzzle=None)
    return image, anchors if clip != "ko" else dict(feet=FEET)



def build():
    out = Path("assets/encounter-motion")
    atlas = Image.new("RGBA", (sum(CLIPS.values())*128, 4*192))
    start = 0
    manifest = {"cell": CELL, "directions": DIRECTIONS, "feet": FEET,
                "design": "Four-eyed green face, gold shoulder armor and ivory gloves",
                "clips": {}, "anchors": {}}
    playback = {"idle": 1.33, "walk": .48, "telegraph": .58, "attack": .22,
                "hurt": .1, "ko": .29, "charge": .85, "recovery": .33, "talk": .72}
    for clip, count in CLIPS.items():
        loop = clip in ("idle", "walk", "talk")
        manifest["clips"][clip] = dict(start=start, count=count, duration=playback[clip],
                                       loop=loop, next=clip if loop else
                                       {"telegraph":"attack","charge":"attack","attack":"recovery",
                                        "ko":None}.get(clip,"idle"))
        manifest["anchors"][clip] = []
        for row in range(4):
            cells = set()
            anchors = []
            for index in range(count):
                cel, points = frame(row, clip, index, count)
                anchors.append(points)
                assert cel.getpixel((0,0))[3] == 0
                bounds = cel.getbbox()
                assert bounds and bounds[0] > 0 and bounds[2] < 128 and bounds[3] <= 183, (clip, row, bounds)
                cells.add(cel.tobytes())
                atlas.alpha_composite(cel, ((start+index)*128, row*192))
            assert len(cells) == count, (clip, row)
            manifest["anchors"][clip].append(anchors)
        start += count
    atlas.save(out/"ginyu-guldo.webp",lossless=True)
    (out/"ginyu-guldo.js").write_text("window.KiGuldoMotion="+json.dumps(manifest,separators=(",",":"))+";\n")
    atlas.thumbnail((1536, 768),Image.Resampling.LANCZOS)
    board = Image.new("RGBA",atlas.size,"#586673")
    board.alpha_composite(atlas)
    board.save("/tmp/ki-guldo-contact.png")

if __name__ == "__main__":
    build()
