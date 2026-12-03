"""Draw the Ki Fighter Dodoria atlas. Run from the repository root."""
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
PINK, SHADE, LIGHT = "#df74a0", "#a64774", "#ffb5c5"
SUIT, INK = "#253e63", "#20283f"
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
    x = 64 + side * (2 + 3 * shove - 6 * recoil)
    y = 117 + bob + 8 * recoil - 5 * wind
    for sign in (-1, 1):
        leg = x + sign * (15 + 3 * abs(step))
        foot = leg + (side or .45) * sign * step * 12
        lift = max(0, sign * cos(cycle)) * 7 if clip == "walk" else 0
        poly([(leg-10,y+12),(leg+10,y+12),(foot+6,170-lift),(foot-5,174-lift)], SUIT)
        oval((foot-8,165-lift,foot+9+2*side,178-lift), CREAM)
        line([(foot-5,173-lift),(foot+7,173-lift)], "#bbaca9", 2)

    hands = []
    # Shoulder plates, articulated gloves and torso.
    for sign in (-1, 1):
        shoulder = x + sign * (20 if side else 27)
        palm = shoulder + sign * (5 + 4 * wind) + (side or sign) * 11 * shove
        hand = y + 15 - 21 * wind - 5 * sign * step
        if clip == "talk" and sign == 1:
            hand -= 9 * (index == 1)
        line([(shoulder,y),(shoulder + sign*5,y+8),(palm,hand)], OUT, 20)
        line([(shoulder,y),(shoulder + sign*5,y+8),(palm,hand)], SHADE, 16)
        line([(shoulder-2,y),(shoulder + sign*5-2,y+7),(palm-2,hand-2)], PINK, 10)
        oval((palm-7,hand-7,palm+7,hand+7), PINK)
        line([(palm-3,hand-4),(palm+3,hand-4)],LIGHT)
        hands.append([round(palm,2),round(hand,2)])
        oval((shoulder-13,y-19,shoulder+13,y+3), GOLD)
        line([(shoulder-9,y-13),(shoulder-4,y-16),(shoulder+3,y-16)],"#ffe3a0")
        for rib in (-4, 2, 7):
            line([(shoulder+rib-2,y-10),(shoulder+rib,y-1)], RIB)

    oval((x-28,y-20,x+28,y+31), INK)
    poly([(x-24,y-17),(x+22,y-17),(x+27,y+5),(x+18,y+25),
          (x-20,y+25),(x-27,y+5)], CREAM)
    poly([(x-19,y+3),(x+19,y+3),(x+15,y+24),(x-15,y+22)], GOLD)
    for panel in (10, 17):
        line([(x-15,y+panel),(x+15,y+panel)], RIB)
    if row == 1:
        poly([(x-11,y-13),(x+12,y-13),(x+14,y+1),(x-13,y+1)], "#a78260")
    else:
        oval((x-3+6*side,y-10,x+3+6*side,y-5), "#865480")

    # Spiked head, strong brow and one scouter over the left eye.
    face = x + 12 * side
    top = y - 64
    poly([(x-29,top+20),(x-38,top+11),(x-26,top+6),(x-27,top-5),
          (x-16,top-1),(x-10,top-13),(x,top-5),(x+8,top-15),
          (x+14,top-4),(x+26,top-10),(x+26,top+4),(x+37,top+7),
          (x+29,top+19),(x+38,top+27),(x+27,top+30),(x-26,top+31)], SHADE)
    oval((x-31,top,x+31,y-9), PINK)
    d.arc(coords((x-28,top+2,x+29,y-11)), 15, 143, fill=SHADE, width=10)
    d.arc(coords((x-24,top+5,x+15,y-22)), 203, 293, fill=LIGHT, width=11)
    if row != 1:
        for offset in ((-12,11) if not side else (-9,7)):
            eye=face+offset
            level=top+24+3*wind
            if clip == "hurt" or (clip == "idle" and index == 2):
                line([(eye-7,level+5),(eye+6,level+7)])
            else:
                poly([(eye-9,level-1),(eye+8,level+3),(eye+5,level+11),(eye-6,level+9)], "#fff4df")
                oval((eye-2+side,level+3,eye+3+side,level+8),"#682f50",None)
        if row != 2:
            eye=face+(11 if row==0 else 7)
            poly([(eye-9,top+21),(eye+12,top+19),(eye+11,top+37),(eye-7,top+38)], "#86c787")
            line([(eye-5,top+24),(eye+6,top+23)],"#daffd1")
            oval((x+25,top+23,x+33,top+34),CREAM)
        mouth=y-18
        jaw=4+round(5*wind+3*shove)+(3 if clip=="talk" and index==1 else 0)
        oval((face-10,mouth-jaw,face+10,mouth+jaw),"#6e304f")
        line([(face-6,mouth-jaw+3),(face+6,mouth-jaw+3)],"#fff4df")
    else:
        for ridge in (-14,0,14):
            line([(x+ridge,top+26),(x+ridge*.65,y-17)], SHADE)
    muzzle=[round(face,2),round(y-18,2)] if row!=1 else [round(x,2),round(top+25,2)]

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
                   leftHand=hands[0],rightHand=hands[1],muzzle=muzzle)
    return image, anchors if clip != "ko" else dict(feet=FEET)



def build():
    out = Path("assets/encounter-motion")
    atlas = Image.new("RGBA", (sum(CLIPS.values())*128, 4*192))
    start = 0
    manifest = {"cell": CELL, "directions": DIRECTIONS, "feet": FEET,
                "design": "Spiked pink head, blue bodysuit, gold-plated ivory armor, left-eye scouter",
                "baseHeights": [140,140,140,140], "clips": {}, "anchors": {}}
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
    atlas.save(out/"frieza-dodoria.webp",lossless=True)
    (out/"frieza-dodoria.js").write_text("window.KiDodoriaMotion="+json.dumps(manifest,separators=(",",":"))+";\n")
    atlas.thumbnail((1536, 768),Image.Resampling.LANCZOS)
    board = Image.new("RGBA",atlas.size,"#586673")
    board.alpha_composite(atlas)
    board.save("/tmp/ki-dodoria-contact.png")

if __name__ == "__main__":
    build()
