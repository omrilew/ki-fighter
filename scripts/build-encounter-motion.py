"""Bake animation cels from the approved directional encounter sprites."""
import json
import math
from pathlib import Path
from PIL import Image, ImageEnhance

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "assets/ki-fighter-art-library/enemy-sprite-candidates"
OUTPUT = ROOT / "assets/encounter-motion"
CELL = (128, 192)
FOOT = 180
DIRECTIONS = ("front", "rear", "left", "right")
ROSTER = {
    "blue-armored-trooper": (("front", "rear", "left", "right"), False),
    "hooded-raider": (("front", "rear", "front-three-quarter", None), False),
    "mohawk-brawler": (("front", "rear", "left", "right"), False),
    "blue-wolf": (("front", "rear-a", "left", None), True),
    "wild-boar": (("front-three-quarter", "rear", "left", None), True),
    "ember-raptor": (("front-three-quarter", "rear", "left", "right"), True),
}
CLIPS = {"idle": 4, "walk": 6, "telegraph": 3, "attack": 4, "hurt": 2, "ko": 4}
# KO fall for the Earth enemies: its own sheet per enemy (<id>-ko.webp), 6 frames x 4 rows.
# hurt, stagger back, topple about the feet, falling, ground contact with a small bounce,
# lying still. Each row falls AWAY from an attacker the character faces: front falls back
# back and to the side onto its back, left/right fall backward, rear topples onto its side.
FALL = {"frames": 6, "duration": .52, "hold": .42, "fade": .3}
EARTH = ("bandit", "thug", "ninja", "soldier", "brute")
# Humanoid keys per frame: legs angle, torso angle, (legs, torso, head) vertical scale, lift.
# Angles are degrees about the feet, positive = head moves backward.
SIDE_FALL = ((0, 9, 1, 1, 1, 0), (6, 21, 1, 1, 1, 0), (24, 45, 1, 1, 1, 0),
             (56, 74, 1, 1, 1, 0), (72, 88, 1, .97, 1, 4), (86, 92, 1, .96, 1, 0))
FRONT_FALL = ((0, 4, 1, .98, 1, 0), (3, 10, .98, .93, .98, 0), (14, 24, .94, .86, .95, 0),
              (34, 46, .88, .8, .92, 0), (54, 62, .84, .76, .9, 4), (60, 66, .84, .76, .9, 0))
REAR_FALL = ((0, 5, 1, 1, 1, 0), (4, 14, 1, 1, 1, 0), (20, 34, .97, .97, 1, 0),
             (50, 62, .94, .94, 1, 0), (72, 82, .92, .92, 1, 4), (84, 88, .92, .92, 1, 0))
# Quadrupeds roll onto their side. Head-on rows tip about the feet; profile rows rear back,
# roll through edge-on and land belly-out (vertical flip) with a bounce.
BEAST_TIP = ((-6, 1, 0), (-12, .98, 0), (30, .96, 0), (62, .94, 0), (80, .92, 4), (90, .92, 0))
BEAST_ROLL = ((-7, 1, 0), (-13, .9, 0), (-6, .52, 0), (4, -.48, 0), (2, -.58, 4), (0, -.6, 0))


def fit(image):
    image = image.crop(image.getbbox())
    image.thumbnail((112, 150), Image.Resampling.LANCZOS)
    return image


def place(image):
    result = Image.new("RGBA", CELL)
    result.alpha_composite(image, ((CELL[0]-image.width)//2, FOOT-image.height))
    return result


def walk(image, i, beast, row):
    width, height = image.size
    seam = round(height * (.68 if beast else .78))
    torso = image.crop((0, 0, width, seam+2))
    legs = image.crop((0, seam, width, height))
    middle = width // 2
    amplitude = (3, 9, 16, -3, -9, -16)[i]
    result = Image.new("RGBA", (width+12, height+8))
    result.alpha_composite(torso, (6, 2+round(abs(amplitude)/9)))
    for n, (start, end) in enumerate(((0, middle), (middle, width))):
        limb = legs.crop((start, 0, end, legs.height))
        swing = amplitude * (1 if n == 0 else -1)
        limb = limb.rotate(swing * (1 if row >= 2 else .54), Image.Resampling.BICUBIC,
                           center=(limb.width/2, 0))
        rise = max(0, swing)//4
        shift = round(swing/6) if row >= 2 else 0
        result.alpha_composite(limb, (6+start+shift, seam+3-rise))
    return place(result.crop(result.getbbox()))


def pose(image, action, i, beast, row):
    if action == "walk":
        return walk(image, i, beast, row)
    width, height = image.size
    side = -1 if row == 2 else 1
    if action == "idle":
        image = image.resize((width, height - (0, 2, 4, 1)[i]), Image.Resampling.LANCZOS)
    elif action == "telegraph":
        ratio = (.97, .91, .86)[i]
        image = image.resize((width, round(height*ratio)), Image.Resampling.LANCZOS)
        image = image.rotate(-side*(2, 5, 9)[i], Image.Resampling.BICUBIC, expand=True)
    elif action == "attack":
        reach = (1, 1.12, 1.06, 1)[i]
        image = image.resize((min(123, round(width*reach)), round(height*(.92, 1.02, .98, .94)[i])),
                             Image.Resampling.LANCZOS)
        image = image.rotate(side*(4, 13, 8, 3)[i], Image.Resampling.BICUBIC, expand=True)
    elif action == "hurt":
        image = ImageEnhance.Brightness(image).enhance((1.16, .83)[i])
        image = image.rotate(-side*(9, 14)[i], Image.Resampling.BICUBIC, expand=True)
    elif action == "ko":
        image = image.rotate(-side*(22, 45, 65, 87)[i], Image.Resampling.BICUBIC, expand=True)
    image = image.crop(image.getbbox())
    image.thumbnail((126, 174), Image.Resampling.LANCZOS)
    return place(image)


def affine(canvas, image, src_pivot, dst_pivot, angle, sx=1, sy=1):
    """Draw image so src_pivot lands on dst_pivot, scaled then rotated (degrees, clockwise)."""
    a = math.radians(angle)
    c, s = math.cos(a), math.sin(a)
    m = (c*sx, -s*sy, s*sx, c*sy)          # dst = M * (src - pivot)
    det = m[0]*m[3] - m[1]*m[2]
    inv = (m[3]/det, -m[1]/det, -m[2]/det, m[0]/det)
    dx, dy = dst_pivot
    coeffs = (inv[0], inv[1], src_pivot[0] - inv[0]*dx - inv[1]*dy,
              inv[2], inv[3], src_pivot[1] - inv[2]*dx - inv[3]*dy)
    layer = image.transform(canvas.size, Image.Transform.AFFINE, coeffs, Image.Resampling.BICUBIC)
    canvas.alpha_composite(layer)
    return lambda x, y: (dx + m[0]*(x-src_pivot[0]) + m[1]*(y-src_pivot[1]),
                         dy + m[2]*(x-src_pivot[0]) + m[3]*(y-src_pivot[1]))


def settle(canvas, feet, lift):
    """Crop a composed pose into the cell: lowest point on the ground, feet anchor tracked."""
    box = canvas.getbbox()
    body = canvas.crop(box)
    fx = feet[0] - box[0]
    if body.width > 124 or body.height > 174:
        k = min(124/body.width, 174/body.height)
        sx = 124/body.width if body.width > 124 else 1
        sy = k if body.height > 174 else 1
        body = body.resize((round(body.width*sx), round(body.height*sy)), Image.Resampling.LANCZOS)
        fx *= sx
    x0 = max(2, min(126 - body.width, round(64 - fx)))
    cell = Image.new("RGBA", CELL)
    cell.alpha_composite(body, (x0, FOOT - lift - body.height))
    return cell, [round(x0 + fx), FOOT], [x0 + body.width//2, FOOT - lift - body.height//2]


def fall_frame(base, row, i, beast):
    w, h = base.size
    canvas = Image.new("RGBA", (w*4, h*3))
    feet = (w*2, h*2)
    back = 1 if row == 2 else -1          # left-facing falls to the right, right-facing to the left
    if beast:
        if row < 2:
            angle, sy, lift = BEAST_TIP[i]
            affine(canvas, base, (w/2, h), feet, angle, 1, sy)
        else:
            angle, sy, lift = BEAST_ROLL[i]
            src = base if sy > 0 else base.transpose(Image.Transpose.FLIP_TOP_BOTTOM)
            affine(canvas, src, (w/2, h), feet, back*angle, 1, abs(sy))
    else:
        table, side = ((FRONT_FALL, 1), (REAR_FALL, 1), (SIDE_FALL, back), (SIDE_FALL, back))[row]
        legs_a, torso_a, legs_s, torso_s, head_s, lift = table[i]
        hip, neck, lap = round(h*.6), round(h*.42), 6
        # Each later piece overlaps the one under it, so no seam shows through.
        legs = base.crop((0, hip-lap, w, h))
        torso = base.crop((0, neck-lap, w, hip+2))
        head = base.crop((0, 0, w, neck+2))
        to_screen = affine(canvas, legs, (w/2, h-hip+lap), feet, side*legs_a, 1, legs_s)
        hip_pt = to_screen(w/2, lap)
        to_screen = affine(canvas, torso, (w/2, hip-neck+lap), hip_pt, side*torso_a, 1, torso_s)
        neck_pt = to_screen(w/2, lap)
        affine(canvas, head, (w/2, neck), neck_pt, side*torso_a, 1, head_s)
        if i == 0:
            canvas = ImageEnhance.Brightness(canvas).enhance(1.14)
    return settle(canvas, feet, lift)


def fall_sheet(key, bases, beast):
    sheet = Image.new("RGBA", (FALL["frames"]*CELL[0], len(DIRECTIONS)*CELL[1]))
    anchors = []
    for row, base in enumerate(bases):
        frames = []
        for i in range(FALL["frames"]):
            cel, feet, centre = fall_frame(base, row, i, beast)
            assert cel.getbbox()[3] <= FOOT and cel.getbbox()[0] >= 1 and cel.getbbox()[2] <= 127, (key, row, i)
            sheet.paste(cel, (i*CELL[0], row*CELL[1]))
            frames.append({"feet": feet, "centre": centre})
        anchors.append(frames)
    sheet.save(OUTPUT/f"{key}-ko.webp", lossless=True, method=3)
    return anchors


def main():
    OUTPUT.mkdir(exist_ok=True)
    width, height = CELL
    manifest = {"cell": CELL, "feet": [64, FOOT], "directions": DIRECTIONS, "clips": dict(CLIPS), "roster": {}}
    fall = {**FALL, "sheet": "<id>-ko.webp", "loop": False,
            "frameOrder": ["hurt", "stagger", "topple", "falling", "impact-bounce", "lying"],
            "rows": {"front": "falls back onto its back, diagonally", "rear": "topples onto its side",
                     "left": "falls backward to the right", "right": "falls backward to the left"},
            "anchors": {}}
    for key, (views, beast) in ROSTER.items():
        sheet = Image.new("RGBA", (sum(CLIPS.values())*width, len(DIRECTIONS)*height))
        ratios, bases = [], []
        for row, view in enumerate(views):
            src = SOURCE / key / f"{key}-{view or views[2]}.png"
            base = fit(Image.open(src).convert("RGBA"))
            if view is None:
                base = base.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
            ratios.append(base.height)
            bases.append(base)
            col = 0
            for action, count in CLIPS.items():
                distinct = set()
                for frame in range(count):
                    cel = pose(base, action, frame, beast, row)
                    assert cel.getbbox()[3] == FOOT
                    distinct.add(cel.tobytes())
                    sheet.paste(cel, (col*width, row*height))
                    col += 1
                assert len(distinct) == count, (key, row, action)
        sheet.save(OUTPUT/f"{key}.webp", lossless=True, method=3)
        manifest["roster"][key] = {"sourceViews": views, "baseHeights": ratios}
        fall["anchors"][key] = fall_sheet(key, bases, beast)
    boss_dir = ROOT / "assets/saiyan-bosses"
    authored = {"idle": (0,), "walk": (1, 1, 0, 2, 2, 0), "telegraph": (4,),
                "attack": (4, 5, 5, 0), "hurt": (3,), "ko": (3, 7, 7, 7), "charge": (6,)}
    for fighter in ("nappa", "vegeta"):
        source = Image.open(boss_dir/f"{fighter}-toon.webp").convert("RGBA")
        boss_clips = {**CLIPS, "charge": 3}
        sheet = Image.new("RGBA", (sum(boss_clips.values())*width, len(DIRECTIONS)*height))
        ratios = []
        for row in range(len(DIRECTIONS)):
            def original(pose_row):
                art = source.crop((row*width, pose_row*height, (row+1)*width, (pose_row+1)*height))
                return art.crop(art.getbbox())
            ratios.append(original(0).height)
            col = 0
            for action, count in boss_clips.items():
                for frame in range(count):
                    base = original(authored[action][frame % len(authored[action])])
                    if action == "ko" and frame:
                        cel = pose(base, "idle", frame, False, row)
                    else:
                        cel = pose(base, "telegraph" if action == "charge" else action, frame, False, row)
                    sheet.paste(cel, (col*width, row*height))
                    col += 1
        key = f"saiyan-{fighter}"
        sheet.save(OUTPUT/f"{key}.webp", lossless=True, method=3)
        manifest["roster"][key] = {"baseHeights": ratios, "source": str((boss_dir/f"{fighter}-toon.webp").relative_to(ROOT))}
    manifest["clips"]["charge"] = 3
    cast_dir = ROOT / "assets/cast-toon"
    cast_meta = json.loads((cast_dir/"manifest.js").read_text().split("window.KiCastToon=")[1].strip().rstrip(";"))
    cast = Image.open(cast_dir/"cast.webp").convert("RGBA")
    for fighter in ("raditz", "piccolo"):
        actor = cast_meta["chars"][fighter]
        sheet = Image.new("RGBA", (sum(CLIPS.values())*width, len(DIRECTIONS)*height))
        ratios, draw_heights = [], []
        for row, direction in enumerate(("down", "up", "left", "right")):
            view = actor["views"].get(direction, actor["views"]["right"])
            x, y, w, h = view
            original = cast.crop((x, y, x+w, y+h))
            if direction == "left" and "left" not in actor["views"]:
                original = original.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
            base = fit(original)
            ratios.append(base.height)
            draw_heights.append(41 * actor["scale"] * h / cast_meta["sourceHeight"])
            col = 0
            for action, count in CLIPS.items():
                for frame in range(count):
                    cel = pose(base, action, frame, False, row)
                    sheet.paste(cel, (col*width, row*height))
                    col += 1
        key = f"story-{fighter}"
        sheet.save(OUTPUT/f"{key}.webp", lossless=True, method=3)
        manifest["roster"][key] = {"baseHeights": ratios, "drawHeights": draw_heights, "source": str((cast_dir/"cast.webp").relative_to(ROOT))}
    library = ROOT / "assets/ki-fighter-art-library/master-art-pack/21_npc"
    for kind in ("bandit", "thug", "ninja", "soldier", "brute"):
        source = Image.open(library / f"{kind}-idle.png").convert("RGBA")
        tells = Image.new("RGBA", (128 * CLIPS["telegraph"], 192 * len(DIRECTIONS)))
        for row in range(len(DIRECTIONS)):
            original = source.crop((0, row*192, 128, (row+1)*192))
            base = original.crop(original.getbbox())
            for frame in range(CLIPS["telegraph"]):
                cel = pose(base, "telegraph", frame, False, row)
                tells.paste(cel, (frame*128, row*192))
        tells.save(OUTPUT/f"{kind}-telegraph.webp", lossless=True, method=3)
        bases = []
        for row in range(len(DIRECTIONS)):
            original = source.crop((0, row*192, 128, (row+1)*192))
            bases.append(original.crop(original.getbbox()))
        fall["anchors"][kind] = fall_sheet(kind, bases, False)
    manifest["fall"] = fall
    (OUTPUT/"manifest.js").write_text("window.KiEncounterMotion=" + json.dumps(manifest, separators=(",", ":")) + ";\n")


if __name__ == "__main__":
    main()
