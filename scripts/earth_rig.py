"""HR3: drawn idle/walk/telegraph/attack/hurt cycles for the five original Earth enemies.

Built by build-encounter-motion.py from each enemy's approved in-game art
(master-art-pack/21_npc/<kind>-idle.png, frame 0 of each direction row). Every row is
cut into legs, torso, head and arms; the pieces are rotated about their joints and the
gaps they leave are filled from the surrounding paint, then the silhouette outline is
redrawn. Art, palette, outline weight and scale are the source art's: nothing is resized
except a mild arm foreshortening on head-on punches. Feet stay on the y=180 baseline.
"""
import math
import numpy as np
from PIL import Image, ImageDraw, ImageEnhance
from scipy import ndimage

CELL = (128, 192)
FOOT = 180
DIRECTIONS = ("front", "rear", "left", "right")
CLIPS = {  # frames, nominal fps, loop
    "idle": (4, 5, True), "walk": (6, 10, True), "telegraph": (3, 8, False),
    "attack": (4, 12, False), "hurt": (2, 12, False),
}
KINDS = ("bandit", "thug", "ninja", "soldier", "brute")
INK = (36, 26, 24)


def box(x0, y0, x1, y1):
    return [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]


# Per kind and row: neck, hip (fractions of the body box), leg split x, then arms as
# (polygon, shoulder pivot, hand). Front/rear: [image-left arm, image-right arm].
# Profile rows: the single near arm. Coordinates are fractions of the cropped body.
RIG = {
    "bandit": (
        (.47, .72, .5, [(box(0, .40, .31, .77), (.2, .45), (.2, .70)),
                        (box(.69, .40, 1, .77), (.8, .45), (.8, .70))]),
        (.46, .72, .5, [(box(0, .40, .28, .75), (.18, .45), (.15, .68)),
                        (box(.72, .40, 1, .75), (.82, .45), (.85, .68))]),
        (.46, .75, .5, [([(.12, .47), (.57, .44), (.6, .76), (.12, .76)], (.45, .5), (.2, .65))]),
        (.45, .72, .5, [([(.3, .42), (.74, .42), (.76, .70), (.3, .70)], (.45, .48), (.66, .62))]),
    ),
    "thug": (
        (.5, .76, .5, [(box(0, .52, .23, .79), (.13, .55), (.1, .74)),
                       (box(.77, .52, 1, .79), (.87, .55), (.9, .74))]),
        (.5, .78, .5, [(box(0, .55, .21, .81), (.13, .58), (.1, .76)),
                       (box(.79, .55, 1, .81), (.87, .58), (.9, .76))]),
        (.5, .8, .5, [([(.5, .5), (.82, .5), (.82, .63), (.74, .79), (.5, .79), (.47, .62)], (.65, .55), (.62, .73))]),
        (.5, .8, .5, [([(.2, .5), (.56, .5), (.6, .79), (.2, .79)], (.37, .56), (.35, .74))]),
    ),
    "ninja": (
        (.45, .72, .5, [(box(0, .48, .29, .76), (.15, .52), (.2, .70)),
                        (box(.71, .48, 1, .76), (.85, .52), (.82, .70))]),
        (.43, .74, .5, [(box(0, .47, .19, .73), (.1, .5), (.08, .66)),
                        (box(.75, .47, 1, .77), (.88, .5), (.9, .70))]),
        (.45, .76, .5, [(box(.55, .45, .92, .76), (.72, .5), (.75, .7))]),
        (.45, .76, .5, [(box(.5, .49, .97, .73), (.6, .52), (.85, .65))]),
    ),
    "soldier": (
        (.47, .75, .5, [(box(0, .45, .25, .79), (.12, .5), (.1, .72)),
                        (box(.75, .45, 1, .79), (.88, .5), (.9, .72))]),
        (.46, .78, .5, [(box(0, .47, .23, .81), (.15, .52), (.1, .74)),
                        (box(.77, .47, 1, .81), (.85, .52), (.9, .74))]),
        (.48, .8, .5, [(box(.4, .5, .76, .81), (.55, .53), (.55, .73))]),
        (.47, .8, .5, [(box(.35, .55, .76, .83), (.5, .57), (.6, .76))]),
    ),
    "brute": (
        (.5, .74, .5, [(box(0, .47, .26, .79), (.12, .52), (.15, .73)),
                       (box(.74, .47, 1, .79), (.88, .52), (.85, .73))]),
        (.48, .76, .5, [(box(0, .48, .23, .77), (.12, .52), (.12, .70)),
                        (box(.77, .48, 1, .77), (.88, .52), (.88, .70))]),
        (.5, .82, .5, [(box(.45, .52, .86, .86), (.62, .56), (.62, .80))]),
        (.5, .8, .5, [(box(.35, .52, .71, .81), (.5, .56), (.55, .75))]),
    ),
}


def fill_holes(img, hole):
    """Diffuse colour and coverage from the paint around a hole into it."""
    a = np.asarray(img, dtype=np.float64).copy()
    known = ~hole
    a[hole] = 0
    kernel = np.ones((3, 3))
    for _ in range(64):
        todo = hole & ~known
        if not todo.any():
            break
        k = known.astype(float)
        alpha = a[..., 3] * k
        weight = ndimage.convolve(k, kernel, mode="constant")
        cover = ndimage.convolve(alpha, kernel, mode="constant")
        frontier = todo & (weight > 0)
        for ch in range(3):
            paint = ndimage.convolve(a[..., ch] * alpha, kernel, mode="constant")
            a[..., ch][frontier] = (paint / np.maximum(cover, 1e-6))[frontier]
        a[..., 3][frontier] = (cover / np.maximum(weight, 1e-6))[frontier]
        known = known | frontier
    filled = hole & (a[..., 3] > 0)
    a[..., 3][filled] = np.where(a[..., 3][filled] > 150, 255, 0)
    return Image.fromarray(a.clip(0, 255).astype(np.uint8), "RGBA")


def outline(img):
    """Redraw the dark silhouette outline (seams exposed by moved limbs get one too)."""
    a = np.asarray(img).copy()
    solid = a[..., 3] > 110
    a[..., 3][~ndimage.binary_dilation(solid)] = 0      # no stray fill haze
    labels, count = ndimage.label(a[..., 3] > 0)
    if count > 1:                                       # no loose specks left by a cut
        sizes = ndimage.sum(np.ones_like(labels), labels, range(1, count + 1))
        for n, size in enumerate(sizes, 1):
            if size < 40:
                a[..., 3][labels == n] = 0
    solid = a[..., 3] > 110
    edge = solid & ~ndimage.binary_erosion(solid, iterations=2)
    luma = a[..., :3].astype(int).sum(-1)
    lighten = edge & (luma > 3*70)
    a[..., :3][lighten] = INK
    return Image.fromarray(a, "RGBA")


# Suit paint that belongs to the body, never to a moving arm (the thug's orange overalls:
# its sleeves are the blue undershirt and the bare forearm).
SUIT = {"thug": lambda r, g, b: (r > 170) & (g > 80) & (g < 200) & (b < 100) & (r - b > 110)}


def arm_mask(base, region, seeds, suit=None):
    """The arm inside its rough region: the painted area joined to the shoulder and hand,
    bounded by the arm's own ink line (so vest, belt and torso paint stay behind)."""
    a = np.asarray(base).astype(int)
    paint = (a[..., :3].mean(-1) > 70) & (a[..., 3] > 128) & region
    if suit:
        paint &= ~suit(a[..., 0], a[..., 1], a[..., 2])
    labels, _ = ndimage.label(paint)
    keep = np.zeros_like(paint)
    ys, xs = np.nonzero(paint)
    for sx, sy in seeds:
        near = np.argmin((xs - sx)**2 + (ys - sy)**2)
        keep |= labels == labels[ys[near], xs[near]]
    keep = ndimage.binary_fill_holes(ndimage.binary_dilation(keep, iterations=3))
    ink = (a[..., :3].mean(-1) <= 70) & region
    keep |= ndimage.binary_dilation(keep, iterations=6) & ink     # wrist wraps, cuffs, ink line
    return keep & region & (a[..., 3] > 0)


class Parts:
    def __init__(self, base, rig, suit=None):
        self.base = base
        w, h = base.size
        neck, hip, split, arms = rig
        self.neck, self.hip = round(neck*h), round(hip*h)
        self.split = round(split*w)
        self.arms = []
        hole = Image.new("L", base.size)
        for poly, pivot, hand in arms:
            region = Image.new("L", base.size)
            ImageDraw.Draw(region).polygon([(x*w, y*h) for x, y in poly], fill=255)
            seeds = [(pivot[0]*w, pivot[1]*h), (hand[0]*w, hand[1]*h),
                     ((pivot[0]+hand[0])*w/2, (pivot[1]+hand[1])*h/2)]
            cut = arm_mask(base, np.asarray(region) > 0, seeds, suit)
            mask = Image.fromarray((cut*255).astype(np.uint8))
            hole.paste(255, (0, 0), mask)
            arm = Image.new("RGBA", base.size)
            arm.paste(base, (0, 0), mask)
            self.arms.append((arm, (pivot[0]*w, pivot[1]*h), (hand[0]*w, hand[1]*h)))
        body = self.body = fill_holes(base, np.asarray(hole) > 0)
        lap = 4
        self.head = body.crop((0, 0, w, self.neck + lap))
        self.torso = body.crop((0, self.neck - lap, w, self.hip + lap))
        legs = body.crop((0, self.hip - lap, w, h))
        self.legs = (legs.crop((0, 0, self.split + 2, legs.height)),
                     legs.crop((self.split - 2, 0, w, legs.height)))
        self.lap = lap


def affine(canvas, image, src_pivot, dst_pivot, angle, sx=1, sy=1):
    """Draw image so src_pivot lands on dst_pivot, scaled then rotated (degrees, clockwise)."""
    a = math.radians(angle)
    c, s = math.cos(a), math.sin(a)
    m = (c*sx, -s*sy, s*sx, c*sy)
    det = m[0]*m[3] - m[1]*m[2]
    inv = (m[3]/det, -m[1]/det, -m[2]/det, m[0]/det)
    dx, dy = dst_pivot
    coeffs = (inv[0], inv[1], src_pivot[0] - inv[0]*dx - inv[1]*dy,
              inv[2], inv[3], src_pivot[1] - inv[2]*dx - inv[3]*dy)
    canvas.alpha_composite(image.transform(canvas.size, Image.Transform.AFFINE, coeffs,
                                           Image.Resampling.BICUBIC))
    return lambda x, y: (dx + m[0]*(x-src_pivot[0]) + m[1]*(y-src_pivot[1]),
                         dy + m[2]*(x-src_pivot[0]) + m[3]*(y-src_pivot[1]))


def keys(row, clip, i):
    """Joint keys for one frame.

    Returns dict: legs [(angle, lift, squash)] x2, drop (torso px down), lean (torso deg),
    head (extra head deg), nod (head px down), arms [(angle, scale, dx, dy)] per arm, flash.
    Angles are clockwise degrees; a positive arm angle swings a hanging arm to image-left.
    """
    side = row >= 2
    fwd = -1 if row == 2 else 1           # +1: facing image-right
    k = {"legs": [(0, 0, 1), (0, 0, 1)], "drop": 0, "lean": 0, "head": 0, "nod": 0,
         "arms": [(0, 1, 0, 0), (0, 1, 0, 0)], "flash": 1, "dx": 0}
    if clip == "idle":
        b = (0, 1, 2, 1)[i]
        k["drop"], k["nod"] = b, (0, 0, 1, 1)[i]
        sway = (0, 2, 4, 2)[i]
        k["arms"] = [(sway, 1, 0, 0), (-sway, 1, 0, 0)] if not side else [(-fwd*sway*.7, 1, 0, 0)]
    elif clip == "walk":
        p = (i + .5) / 6 * 2 * math.pi
        sw = math.sin(p)
        k["drop"] = -round(abs(math.cos(p)) * 2) + 1
        if side:
            a = 20 * sw
            k["legs"] = [(a, 0, 1), (-a, 0, 1)]
            k["arms"] = [(-16 * math.sin(p + .7), 1, 0, 0)]   # arms lag the legs
            k["lean"] = fwd * 2
        else:
            lift = (max(0, sw) * 7, max(0, -sw) * 7)
            k["legs"] = [(0, lift[0], 1 - lift[0]/70), (0, lift[1], 1 - lift[1]/70)]
            k["arms"] = [(-8*sw, 1, 0, round(-2*sw)), (-8*sw, 1, 0, round(2*sw))]
            k["dx"] = round(sw * 1.5)
            k["lean"] = 2.5 * math.cos(p) * (1 if row == 0 else -1)   # weight shift
    elif clip == "telegraph":
        t = (.35, .75, 1)[i]
        k["drop"], k["nod"] = round(4*t), round(t)
        k["legs"] = [(-fwd*6*t if side else 0, 0, 1 - .05*t), (fwd*6*t if side else 0, 0, 1 - .05*t)]
        if side:
            k["lean"] = -fwd * 9 * t
            k["head"] = fwd * 4 * t
            k["arms"] = [(fwd * 55 * t, 1, -fwd*3*t, -2*t)]
        else:   # head-on: fists come up to guard, lead fist drawn back
            lead = 0 if row == 0 else 1
            k["lean"] = (-3 if row == 0 else 3) * t
            arms = [(-22*t, 1, 2*t, -5*t), (22*t, 1, -2*t, -5*t)]
            angle, sc, dx, dy = arms[lead]
            arms[lead] = (angle * 1.4, 1, dx, dy - 2*t)
            k["arms"] = arms
    elif clip == "attack":
        t = (.55, 1, .85, .35)[i]
        k["drop"] = round(2*t) - (1 if i == 0 else 0)
        k["dx"] = round(fwd*4*t) if side else 0
        if side:
            k["legs"] = [(fwd*14*t, 0, 1), (-fwd*12*t, 0, 1)]
            k["lean"] = fwd * 10 * t
            k["head"] = -fwd * 3 * t
            reach = -fwd * (25 + 40*t) if i else fwd*20
            k["arms"] = [(reach, 1 + .08*t, fwd*7*t, -2*t)]
        elif row == 0:   # punch toward the viewer: lead fist grows and drops forward
            k["lean"] = 4 * t
            k["arms"] = [(-18*t, 1 + .2*t, 7*t, 6*t), (22*t, 1, -2*t, -5*t)]
            k["legs"] = [(0, 0, 1), (0, 4*t if i == 0 else 0, 1)]
        else:            # punch away: lead fist shrinks and rises up the screen
            k["lean"] = -4 * t
            k["arms"] = [(-22*t, 1, 2*t, -5*t), (20*t, 1 - .12*t, -6*t, -9*t)]
            k["legs"] = [(0, 4*t if i == 0 else 0, 1), (0, 0, 1)]
    elif clip == "hurt":
        t = (1, .7)[i]
        k["flash"] = (1.18, 1)[i]
        k["drop"] = round(2*t)
        if side:
            k["lean"] = -fwd * 15 * t
            k["head"] = -fwd * 10 * t
            k["arms"] = [(fwd * 35 * t, 1, 0, -2*t)]
            k["dx"] = -fwd * round(3*t)
            k["legs"] = [(-fwd*6*t, 0, 1), (fwd*4*t, 0, 1)]
        else:
            tilt = (8, 11)[i] * (1 if row == 0 else -1)
            k["lean"], k["head"] = tilt, tilt * .8
            k["arms"] = [(-30*t, 1, 0, -2*t), (30*t, 1, 0, -2*t)]
            k["nod"] = -round(2*t) if row == 0 else round(2*t)
    return k


def compose(parts, row, clip, i, origin, keyfn=None, marks=None):
    """One cel. origin = where the body box's top-left sits in the 128x192 cell.
    keyfn replaces keys() (another character's timing); marks = {name: (piece, x, y)} are
    extra body-box points ("torso" or "head") returned as anchors."""
    k = (keyfn or keys)(row, clip, i)
    w, h = parts.base.size
    ox, oy = origin
    pad = 48
    canvas = Image.new("RGBA", (CELL[0] + 2*pad, CELL[1] + 2*pad))
    O = (ox + pad + k["dx"], oy + pad)
    lap = parts.lap
    side = row >= 2
    # Legs: pivot at the hip, top of each leg piece.
    order = (0, 1)
    if side:   # far leg first: the one on the facing side is nearer the viewer in 3/4
        order = (1, 0) if row == 2 else (0, 1)
    feet_x = []
    if side and max(abs(a) for a, _, _ in k["legs"]) <= 15:
        # small stances: the unmoved legs under the pieces close the gap at the split
        whole = parts.body.crop((0, parts.hip - lap, w, h))
        affine(canvas, whole, (w/2, lap), (O[0] + w/2, O[1] + parts.hip), 0)
    for n in order:
        leg = parts.legs[n]
        angle, lift, sq = k["legs"][n]
        x0 = 0 if n == 0 else parts.split - 2
        # side rows scissor both legs about one hip joint; head-on rows lift each leg
        px = w/2 - x0 if side else leg.width/2
        pivot = (px, lap)
        dst = (O[0] + x0 + px, O[1] + parts.hip - lift + (leg.height - lap)*(1 - sq))
        affine(canvas, leg, pivot, dst, angle, 1, sq)
        feet_x.append(dst[0])
    hip = (O[0] + w/2, O[1] + parts.hip + k["drop"])
    to_torso = affine(Image.new("RGBA", (1, 1)), parts.torso, (w/2, parts.hip - parts.neck + lap), hip, k["lean"])
    torso_layer = Image.new("RGBA", canvas.size)
    to_torso = affine(torso_layer, parts.torso, (w/2, parts.hip - parts.neck + lap), hip, k["lean"])
    neck = to_torso(w/2, lap)
    neck = (neck[0], neck[1] + k["nod"])
    head_layer = Image.new("RGBA", canvas.size)
    to_head = affine(head_layer, parts.head, (w/2, parts.neck), neck, k["lean"] + k["head"])
    arm_layers, hands = [], []
    for arm, kk in zip(parts.arms, k["arms"]):
        img, (px, py), (hx, hy) = arm
        angle, scale, dx, dy = kk
        # shoulder follows the torso; arm pivots about it
        sh = to_torso(px, py - parts.neck + lap)
        layer = Image.new("RGBA", canvas.size)
        to_arm = affine(layer, img, (px, py), (sh[0] + dx, sh[1] + dy), k["lean"] + angle, scale, scale)
        arm_layers.append(layer)
        hands.append(to_arm(hx, hy))
    canvas.alpha_composite(torso_layer)
    canvas.alpha_composite(head_layer)
    for layer in arm_layers:
        canvas.alpha_composite(layer)
    if k["flash"] != 1:
        canvas = ImageEnhance.Brightness(canvas).enhance(k["flash"])
    canvas = outline(canvas)
    # Ground: the lowest foot on the baseline; a long reach slides the body to stay in the cell.
    box_ = canvas.getbbox()
    shift = (FOOT + pad) - box_[3]
    slide = max(0, pad + 1 - box_[0]) or min(0, pad + CELL[0] - 1 - box_[2])
    cell = Image.new("RGBA", canvas.size)
    cell.alpha_composite(canvas, (slide, shift))
    box_ = cell.getbbox()
    assert box_[0] >= pad and box_[2] <= pad + CELL[0] and box_[1] >= pad, (row, clip, i, box_)
    cell = cell.crop((pad, pad, pad + CELL[0], pad + CELL[1]))
    at = lambda p: [round(p[0] - pad + slide), round(p[1] - pad + shift)]
    if not hands:   # no arm cut: the hands ride the torso at marks["hand"]
        hands = [to_torso(marks["hand"][1], marks["hand"][2] - parts.neck + lap)]
    if not side:
        left, right = hands
        lead = left if row == 0 else right
    else:
        left = right = lead = hands[0]
    sole = np.nonzero(np.asarray(cell)[FOOT-8:FOOT, :, 3] > 128)[1]
    fx = sole.mean()
    b = cell.getbbox()
    anchors = {"feet": [round(fx), FOOT], "centre": [round((b[0]+b[2])/2), round((b[1]+b[3])/2)],
               "leftHand": at(left), "rightHand": at(right), "muzzle": at(lead)}
    for name, (piece, x, y) in (marks or {}).items():
        anchors[name] = at(to_torso(x, y - parts.neck + lap) if piece == "torso" else to_head(x, y))
    return cell, anchors


def earth_cycles(library, output=None):
    from pathlib import Path
    output = output or Path(__file__).resolve().parents[1] / "assets/encounter-motion"
    columns = sum(n for n, _, _ in CLIPS.values())
    clips, start = {}, 0
    for name, (count, fps, loop) in CLIPS.items():
        clips[name] = {"start": start, "count": count, "fps": fps, "loop": loop}
        start += count
    meta = {"sheet": "<kind>.webp", "cell": list(CELL), "feet": [64, FOOT], "rows": list(DIRECTIONS),
            "mirrored": False, "clips": clips, "source": "master-art-pack/21_npc/<kind>-idle.png",
            "anchors": {}}
    for kind in KINDS:
        source = Image.open(library / f"{kind}-idle.png").convert("RGBA")
        sheet = Image.new("RGBA", (columns*CELL[0], len(DIRECTIONS)*CELL[1]))
        meta["anchors"][kind] = {name: [] for name in CLIPS}
        for row in range(len(DIRECTIONS)):
            original = source.crop((0, row*CELL[1], CELL[0], (row+1)*CELL[1]))
            bbox = original.getbbox()
            parts = Parts(original.crop(bbox), RIG[kind][row], SUIT.get(kind))
            for name, (count, _, _) in CLIPS.items():
                frames, distinct = [], set()
                for i in range(count):
                    cel, anchors = compose(parts, row, name, i, bbox[:2])
                    assert cel.getbbox()[3] == FOOT, (kind, row, name, i)
                    distinct.add(cel.tobytes())
                    sheet.paste(cel, ((clips[name]["start"] + i)*CELL[0], row*CELL[1]))
                    frames.append(anchors)
                assert len(distinct) == count, (kind, row, name)
                meta["anchors"][kind][name].append(frames)
        sheet.save(output / f"{kind}.webp", lossless=True, method=3)
    return meta
