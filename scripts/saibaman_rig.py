"""HR4: drawn idle/walk/telegraph/attack/hurt/KO cycles for the Saibaman.

Built by build-encounter-motion.py from the approved in-game Saibaman
(assets/saiyan-bosses/saibaman.webp: columns idle, step A, step B, claw strike; rows
down, up, left, right). Same method as the Earth enemies (earth_rig.py): the idle cel
of every row is cut into legs, torso, head and the swinging arm(s), the pieces are rotated
about their joints, the gaps are filled from the surrounding paint and the outline is
redrawn. The claw strike keeps the drawn strike column. KO topples the hurt pose about
the feet and shrivels it (thinner, duller). Feet stay on the y=180 baseline; scale is the
source art's.
"""
import numpy as np
from PIL import Image, ImageEnhance
from earth_rig import CELL, FOOT, DIRECTIONS, Parts, affine, box, compose, keys, outline

SOURCE = "assets/saiyan-bosses/saibaman.webp"
CLIPS = {  # frames, nominal fps, loop
    "idle": (4, 5, True), "walk": (6, 12, True), "telegraph": (3, 8, False),
    "attack": (4, 12, False), "hurt": (2, 12, False), "ko": (5, 8, False),
}
KO = {"duration": .6, "hold": .35, "fade": .3, "impactFrame": 3}
STRIKE = 3        # source column with the drawn claw strike

# Per row: neck, hip, leg split (fractions of the body box), arms (polygon, shoulder, hand).
RIG = (
    (.6, .74, .5, [([(0, .46), (.27, .46), (.27, .9), (0, .9)], (.14, .52), (.08, .78)),
                   ([(.73, .46), (1, .46), (1, .9), (.73, .9)], (.86, .52), (.92, .78))]),
    (.46, .74, .5, [(box(0, .46, .25, .86), (.15, .52), (.06, .76)),
                    (box(.75, .46, 1, .86), (.85, .52), (.94, .76))]),
    # Profile rows keep both arms on the torso (each crosses the legs, so a cut leaves holes
    # the fill cannot paint); the hip sits low, so the stubby legs scuttle under the shell.
    (.56, .8, .5, []),
    (.56, .8, .5, []),
)
# Chest (the Saibaman is explosive) and head centre, body-box fractions per row.
MARKS = (
    {"chest": ("torso", .5, .68), "head": ("head", .5, .28)},
    {"chest": ("torso", .5, .6), "head": ("head", .5, .25)},
    {"chest": ("torso", .62, .62), "head": ("head", .4, .3), "hand": ("torso", .06, .7)},
    {"chest": ("torso", .38, .62), "head": ("head", .6, .3), "hand": ("torso", .94, .7)},
)


def sb_keys(row, clip, i):
    """Saibaman timing on top of the Earth rig keys: a low, hunched scuttle, a crouch-and-
    swell telegraph with claws spread, and smaller head turns (the head is a third of it)."""
    side = row >= 2
    fwd = -1 if row == 2 else 1
    if clip == "walk":
        k = keys(row, "walk", i)
        p = (i + .5) / 6 * 2 * np.pi
        k["drop"] += round(abs(np.sin(p)) * 2)          # bobs low between steps
        if side:
            k["legs"] = [(a*.8, l, s) for a, l, s in k["legs"]]
            k["lean"] = fwd * (5 + 2.5*np.cos(p))         # the shell rocks into each step
            k["head"] = -fwd * 1.5 * np.cos(p)
            k["arms"] = [(-22 * np.sin(p + .7), 1, 0, 0)]
        else:
            k["arms"] = [(a*1.5, s, dx, dy) for a, s, dx, dy in k["arms"]]
        return k
    if clip == "telegraph":
        k = keys(row, "idle", 0)
        t = (.4, .75, 1)[i]
        k["drop"], k["nod"] = round(5*t), round(1*t)
        k["flash"] = (1, 1.04, 1.1)[i]                  # the body swells with light
        if side:
            k["lean"] = -fwd * 6 * t
            k["legs"] = [(-fwd*7*t, 0, 1 - .05*t), (fwd*7*t, 0, 1 - .05*t)]
            k["arms"] = [(fwd * 50 * t, 1, -fwd*2*t, -3*t)]
        else:
            k["legs"] = [(0, 0, 1 - .05*t), (0, 0, 1 - .05*t)]
            k["arms"] = [(26*t, 1, 3*t, -5*t), (-26*t, 1, -3*t, -5*t)]
        return k
    if clip == "hurt":
        k = keys(row, "hurt", i)
        k["head"] *= .5
        return k
    if clip == "ko":                                     # the KO starts from the hurt pose
        return sb_keys(row, "hurt", 0)
    return keys(row, clip, i)


def strike(source, row, i):
    """The drawn claw strike (frames 1 and 2 of the attack): lunge, then settle."""
    art = source.crop((STRIKE*CELL[0], row*CELL[1], (STRIKE+1)*CELL[0], (row+1)*CELL[1]))
    b = art.getbbox()
    body = art.crop(b)
    fwd = -1 if row == 2 else 1
    dx = (fwd*3 if row >= 2 else 0) if i == 1 else 0
    if i == 2:   # follow-through: settles 2 px lower on the same feet
        body = body.resize((body.width, body.height - 2), Image.Resampling.LANCZOS)
    cell = Image.new("RGBA", CELL)
    x0 = max(1, min(CELL[0] - 1 - body.width, b[0] + dx))
    cell.alpha_composite(body, (x0, FOOT - body.height))
    a = np.asarray(cell)[..., 3] > 128
    ys, xs = np.nonzero(a)
    # the striking claw: the far point in the strike direction above the feet
    upper = ys < FOOT - 30
    if row == 2:
        n = np.argmin(np.where(upper, xs, 999))
    else:
        n = np.argmax(np.where(upper, xs, -1))
    hand = [int(xs[n]), int(ys[n])]
    bb = cell.getbbox()
    sole = np.nonzero(a[FOOT-8:FOOT])[1]
    anchors = {"feet": [round(sole.mean()), FOOT], "centre": [round((bb[0]+bb[2])/2), round((bb[1]+bb[3])/2)],
               "leftHand": hand, "rightHand": hand, "muzzle": hand,
               "chest": [round((bb[0]+bb[2])/2), round(bb[1] + (bb[3]-bb[1])*.62)],
               "head": [round((bb[0]+bb[2])/2), round(bb[1] + (bb[3]-bb[1])*.25)]}
    return cell, anchors


# KO per frame: angle (degrees, head goes backward), x scale (shrivel), y scale, lift,
# colour, brightness. Side rows fall backward; head-on rows fold down and tip over.
SIDE_KO = ((8, .98, 1, 0, 1, 1.1), (30, .94, .98, 0, .9, 1), (62, .88, .95, 0, .8, .95),
           (86, .82, .92, 4, .7, .9), (90, .78, .9, 0, .6, .85))
HEAD_ON_KO = ((3, .98, .97, 0, 1, 1.1), (8, .95, .86, 0, .9, 1), (16, .9, .72, 0, .8, .95),
              (22, .86, .6, 3, .7, .9), (24, .82, .56, 0, .6, .85))


def ko(hurt_cel, hurt_anchors, row, i):
    angle, sx, sy, lift, colour, bright = (SIDE_KO if row >= 2 else HEAD_ON_KO)[i]
    sign = (1 if row == 2 else -1) if row >= 2 else (1 if row == 0 else -1)
    pad = 96
    canvas = Image.new("RGBA", (CELL[0] + 2*pad, CELL[1] + 2*pad))
    fx = hurt_anchors["feet"][0]
    to = affine(canvas, hurt_cel, (fx, FOOT), (fx + pad, FOOT + pad), sign*angle, sx, sy)
    canvas = ImageEnhance.Color(canvas).enhance(colour)
    canvas = ImageEnhance.Brightness(canvas).enhance(bright)
    canvas = outline(canvas)
    b = canvas.getbbox()
    body = canvas.crop(b)
    feet = to(fx, FOOT)
    assert body.width <= CELL[0] - 2, (row, i, body.size)
    x0 = max(1, min(CELL[0] - 1 - body.width, round(b[0] - pad)))
    y0 = FOOT - lift - body.height
    cell = Image.new("RGBA", CELL)
    cell.alpha_composite(body, (x0, y0))
    move = lambda p: [round(p[0] - b[0] + x0), round(p[1] - b[1] + y0)]
    chest = to(*hurt_anchors["chest"])
    bb = cell.getbbox()
    return cell, {"feet": move(feet), "centre": [round((bb[0]+bb[2])/2), round((bb[1]+bb[3])/2)],
                  "chest": move(chest)}


def saibaman_cycles(root, output, sheet_name="saiyan-saibaman.webp"):
    source = Image.open(root / SOURCE).convert("RGBA")
    columns = sum(n for n, _, _ in CLIPS.values())
    clips, start = {}, 0
    for name, (count, fps, loop) in CLIPS.items():
        clips[name] = {"start": start, "count": count, "fps": fps, "loop": loop}
        start += count
    clips["ko"].update(KO)
    sheet = Image.new("RGBA", (columns*CELL[0], len(DIRECTIONS)*CELL[1]))
    anchors = {name: [] for name in CLIPS}
    heights = []
    for row in range(len(DIRECTIONS)):
        original = source.crop((0, row*CELL[1], CELL[0], (row+1)*CELL[1]))
        bbox = original.getbbox()
        heights.append(bbox[3] - bbox[1])
        body = original.crop(bbox)
        w, h = body.size
        parts = Parts(body, RIG[row])
        marks = {n: (piece, x*w, y*h) for n, (piece, x, y) in MARKS[row].items()}
        hurt0 = None
        for name, (count, _, _) in CLIPS.items():
            frames, distinct = [], set()
            for i in range(count):
                if name == "attack" and i in (1, 2):
                    cel, a = strike(source, row, i)
                elif name == "ko":
                    if hurt0 is None:
                        hurt0 = compose(parts, row, "ko", 0, bbox[:2], sb_keys, marks)
                    cel, a = ko(*hurt0, row, i)
                else:
                    cel, a = compose(parts, row, name, i, bbox[:2], sb_keys, marks)
                box_ = cel.getbbox()
                assert box_[3] <= FOOT and box_[0] >= 1 and box_[2] <= CELL[0] - 1, (row, name, i, box_)
                distinct.add(cel.tobytes())
                sheet.paste(cel, ((clips[name]["start"] + i)*CELL[0], row*CELL[1]))
                frames.append(a)
            assert len(distinct) == count, (row, name)
            anchors[name].append(frames)
    sheet.save(output / sheet_name, lossless=True, method=3)
    return {"sheet": sheet_name, "cell": list(CELL), "feet": [64, FOOT], "rows": list(DIRECTIONS),
            "mirrored": False, "clips": clips, "source": SOURCE, "bodyHeights": heights,
            "scaleRef": 146, "anchors": anchors}


if __name__ == "__main__":   # preview: python3 scripts/saibaman_rig.py <out-dir>
    import sys
    from pathlib import Path
    out = Path(sys.argv[1])
    out.mkdir(parents=True, exist_ok=True)
    saibaman_cycles(Path(__file__).resolve().parents[1], out)
