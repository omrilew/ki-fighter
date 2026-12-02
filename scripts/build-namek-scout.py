"""Build directional Namek scout cels from the approved soldier design."""
import json
from pathlib import Path
from runpy import run_path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
BASE = ROOT / "assets/ki-fighter-art-library/master-art-pack/21_npc/soldier-idle.png"
OUTPUT = ROOT / "assets/namek-scout"
CELL = (128, 192)
FEET = 180
DIRECTIONS = ("down", "up", "left", "right")
ARMS = (
    ((92, 111), [(82, 109), (94, 101), (105, 106), (115, 128), (115, 144), (104, 151), (92, 145), (88, 129)], 1),
    ((92, 109), [(85, 106), (96, 99), (108, 109), (118, 131), (117, 146), (107, 153), (94, 146), (89, 129)], 1),
    ((69, 115), [(57, 112), (70, 105), (84, 109), (91, 124), (85, 140), (74, 151), (62, 148), (51, 140), (56, 127)], -1),
    ((61, 115), [(51, 104), (68, 108), (77, 117), (83, 131), (79, 146), (65, 151), (56, 143), (53, 130)], 1),
)
POSES = {
    "telegraph": [(-12, 0), (-27, 0), (-43, -2)],
    "attack": [(34, 0), (79, -1), (65, 0), (16, 0)],
}


def strike(source, row, angle, offset):
    pivot, polygon, direction = ARMS[row]
    mask = Image.new("L", CELL)
    ImageDraw.Draw(mask).polygon(polygon, fill=255)
    glove = Image.new("RGBA", CELL)
    glove.paste(source, mask=mask)
    body = source.copy()
    if row < 2:
        body.paste((0, 0, 0, 0), mask=mask)
    else:
        fill = Image.new("RGBA", CELL)
        draw = ImageDraw.Draw(fill)
        draw.ellipse((pivot[0]-11, pivot[1]-10, pivot[0]+12, pivot[1]+12),
                     fill=(46, 63, 78, 255), outline=(36, 31, 31, 255), width=2)
        body.paste((0, 0, 0, 0), mask=mask)
        body.alpha_composite(fill)
    swing = angle if row >= 2 else angle * -.30
    rotated = glove.rotate(swing * direction, Image.Resampling.BICUBIC, center=pivot)
    if row >= 2 and angle >= 65:
        stretch = 1.65 if angle > 65 else 1.4
        rotated = rotated.transform(CELL, Image.Transform.AFFINE,
                                    (1 / stretch, 0, pivot[0] * (1 - 1 / stretch), 0, 1, 0),
                                    Image.Resampling.BICUBIC)
    body.alpha_composite(rotated, (0, offset))
    return body


def main():
    OUTPUT.mkdir(exist_ok=True)
    walk = run_path(str(ROOT / "scripts/build-npc-walks.py"))["pose_walk"]
    walk.__globals__["HIPS"]["namek-scout"] = (151, 153, 152, 151)
    base = Image.open(BASE).convert("RGBA")
    clips = {}
    for action, count in (("walk", 6), ("telegraph", 3), ("attack", 4)):
        sheet = Image.new("RGBA", (count * CELL[0], len(DIRECTIONS) * CELL[1]))
        for row in range(len(DIRECTIONS)):
            rest = base.crop((0, row * CELL[1], CELL[0], (row + 1) * CELL[1]))
            for i in range(count):
                pose = walk(rest, "namek-scout", row, i) if action == "walk" else strike(rest, row, *POSES[action][i])
                bounds = pose.getbbox()
                assert bounds[0] > 0 and bounds[2] < CELL[0] and bounds[3] == FEET, (action, row, i, bounds)
                sheet.paste(pose, (i * CELL[0], row * CELL[1]))
        sheet.save(OUTPUT / f"{action}.png", optimize=True)
        clips[action] = {
            "file": f"{action}.png", "frames": count, "loop": action == "walk",
            "timing": "distance-driven" if action == "walk" else
                      "0.46 s wind-up" if action == "telegraph" else "0.34 s strike and recovery"
        }
    manifest = {"source": str(BASE.relative_to(ROOT)), "cell": CELL, "feet": [64, FEET],
                "rows": DIRECTIONS, "clips": clips}
    (OUTPUT / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n")


if __name__ == "__main__":
    main()
