"""Pose six planted-foot walk cels from each approved NPC sprite."""
import json
from pathlib import Path

from PIL import Image, ImageEnhance

ROOT = Path(__file__).resolve().parents[1]
CAST = ROOT / "assets/cast-toon"
LIBRARY = ROOT / "assets/ki-fighter-art-library/master-art-pack/21_npc"
OUTPUT = ROOT / "assets/npc-walks"
CELL = (128, 192)
FEET = 180
DIRECTIONS = ("down", "up", "left", "right")
# Hip seam per view. Keeping the seams below hands and held props preserves
# the approved silhouettes and gives each costume its own stride length.
HIPS = {
    "villager-1": (149, 149, 153, 153),
    "villager-2": (150, 150, 154, 154),
    "villager-3": (163, 163, 162, 162),
    "villager-4": (157, 158, 158, 158),
    "kid": (157, 159, 155, 155),
    "masked": (150, 148, 151, 151),
    "girl": (163, 163, 163, 163),
    "piccolo": (147, 147, 147, 147),
}


def layer(sprite, rect):
    result = Image.new("RGBA", CELL)
    result.paste(sprite.crop(rect), rect[:2])
    return result


def pose_walk(source, name, row, frame):
    seam = HIPS[name][row]
    profile = row >= 2 or (name == "masked" and row == 1) or (name == "piccolo" and row == 1)
    # The back-facing farmworker's pitchfork extends down beside the boots.
    edge = 74 if name == "villager-1" and row == 1 else 128
    upper = layer(source, (0, 0, CELL[0], seam + 3))
    if edge < CELL[0]:
        upper.alpha_composite(layer(source, (edge, seam + 3, CELL[0], FEET)))
    if profile:
        near = layer(source, (0, seam, edge, FEET))
        far = ImageEnhance.Brightness(near).enhance(.76)
        hinges = ((60, seam), (67, seam))
    else:
        far = layer(source, (0, seam, 64, FEET))
        near = layer(source, (64, seam, edge, FEET))
        hinges = ((55, seam), (74, seam))
    stride = (-16, -6, 10, 16, 6, -10)[frame]
    lift = (0, 4, 7, 0, 0, 0)
    legs = Image.new("RGBA", CELL)
    for index, part in enumerate((far, near)):
        swing = stride * (1 if index == 0 else -1)
        # Front and rear limbs need foreshortening, rather than a side swing.
        part = part.rotate(swing if profile else swing * .32,
                           Image.Resampling.BICUBIC, center=hinges[index])
        offset = 0 if profile else (0, 1, 0, 0, -1, 0)[frame]
        legs.alpha_composite(part, (offset, -lift[(frame + 3 * index) % 6]))
    bottom = legs.getchannel("A").getbbox()[3]
    result = Image.new("RGBA", CELL)
    result.alpha_composite(legs, (0, FEET - bottom))
    result.alpha_composite(upper)
    return result


def main():
    OUTPUT.mkdir(exist_ok=True)
    char_data = (CAST / "manifest.js").read_text().split("window.KiCastToon=")[1]
    views = json.loads(char_data.strip().rstrip(";"))["chars"]
    cast = Image.open(CAST / "cast.webp").convert("RGBA")
    for name in HIPS:
        sheet = Image.new("RGBA", (6 * CELL[0], 4 * CELL[1]))
        library = Image.open(LIBRARY / f"{name}-idle.png").convert("RGBA") if name.startswith("villager-") else None
        for row, direction in enumerate(DIRECTIONS):
            if library:
                pose = library.crop((0, row * CELL[1], CELL[0], (row + 1) * CELL[1]))
            else:
                x, y, width, height = views[name]["views"]["right" if direction == "left" else direction]
                art = cast.crop((x, y, x + width, y + height))
                if direction == "left":
                    art = art.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
                pose = Image.new("RGBA", CELL)
                pose.paste(art, ((CELL[0] - width) // 2, FEET - height))
            for frame in range(6):
                sheet.paste(pose_walk(pose, name, row, frame), (frame * CELL[0], row * CELL[1]))
        sheet.save(OUTPUT / f"{name}.png", optimize=True)
    manifest = {
        "source": "Approved in-game toon cast and Master Art Pack villagers",
        "action": "walk", "loop": True, "fps": 9, "frames": 6,
        "cell": list(CELL), "feet": [64, FEET], "rows": list(DIRECTIONS),
        "assets": {name: f"{name}.png" for name in HIPS}
    }
    (OUTPUT / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n")


if __name__ == "__main__":
    main()
