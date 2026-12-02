"""Bake animation cels from the approved directional encounter sprites."""
import json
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


def main():
    OUTPUT.mkdir(exist_ok=True)
    width, height = CELL
    manifest = {"cell": CELL, "feet": [64, FOOT], "directions": DIRECTIONS, "clips": dict(CLIPS), "roster": {}}
    for key, (views, beast) in ROSTER.items():
        sheet = Image.new("RGBA", (sum(CLIPS.values())*width, len(DIRECTIONS)*height))
        ratios = []
        for row, view in enumerate(views):
            src = SOURCE / key / f"{key}-{view or views[2]}.png"
            base = fit(Image.open(src).convert("RGBA"))
            if view is None:
                base = base.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
            ratios.append(base.height)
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
    (OUTPUT/"manifest.js").write_text("window.KiEncounterMotion=" + json.dumps(manifest, separators=(",", ":")) + ";\n")


if __name__ == "__main__":
    main()
