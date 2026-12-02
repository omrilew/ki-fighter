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


def uniform(source, row):
    """Keep the library trooper's linework and recast the armor materials."""
    art = source.copy()
    pixels = art.load()
    for y in range(30, FEET):
        for x in range(CELL[0]):
            r, g, b, a = pixels[x, y]
            if a < 30:
                continue
            brightness = max(r, g, b)
            if 94 <= y <= 119 and ((row < 2 and (x < 48 or x > 79)) or
                                    (row == 2 and 62 < x < 89) or (row == 3 and 38 < x < 66)):
                if brightness > 32 and r < 135:
                    rib = 11 if y % 5 == 0 else 0
                    pixels[x, y] = (min(234, brightness+91-rib), min(174, brightness+48-rib), min(104, brightness//2+24), a)
            elif 105 <= y <= 134 and 36 < x < 96 and r < 120 and b >= r * 1.12:
                pixels[x, y] = (min(229, brightness+83), min(222, brightness+76), min(206, brightness+60), a)
            elif y > 137 and b > r * 1.18 and g >= r:
                pixels[x, y] = (int(b * .56), int(g * .47), int(b * .67), a)
    return art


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


SPECIES = {
    "violet": ("#c69bdd", "#8347ac", "#542d73", "#e5baf0"),
    "crest": ("#75c3b5", "#368c88", "#24566b", "#b0e7c5"),
    "amber": ("#e3b679", "#ac774a", "#6b4141", "#ffdaa1"),
}


def alien_head(row, species):
    light, base, shade, shine = SPECIES[species]
    ink = "#302136"
    scale = 3
    art = Image.new("RGBA", (CELL[0] * scale, CELL[1] * scale))
    draw = ImageDraw.Draw(art)

    def box(bounds):
        return tuple(int(p * scale) for p in bounds)

    def oval(bounds, color, edge=None, width=2):
        draw.ellipse(box(bounds), fill=color, outline=edge, width=width * scale)

    def poly(points, color, edge=None):
        points = [box(p) for p in points]
        draw.polygon(points, fill=color)
        if edge:
            draw.line(points + points[:1], fill=edge, width=2 * scale, joint="curve")

    def line(points, color, width=2):
        draw.line([box(p) for p in points], fill=color, width=width * scale, joint="curve")

    side = row >= 2
    rear = row == 1
    if species == "crest":
        poly([(45, 64), (41, 33), (51, 38), (63, 20), (73, 40), (83, 31), (91, 59), (77, 68)], shade, ink)
        poly([(47, 54), (47, 39), (52, 46), (63, 25), (68, 45), (81, 38), (83, 50)], light)
    if species == "amber":
        if side:
            poly([(77, 64), (83, 43), (99, 40), (96, 53), (102, 60), (95, 74), (81, 84)], shade, ink)
            line([(90, 48), (87, 66), (82, 73)], light)
        else:
            poly([(42, 80), (26, 76), (17, 59), (19, 45), (28, 53), (39, 54), (48, 68)], shade, ink)
            poly([(86, 80), (102, 76), (111, 59), (109, 45), (100, 53), (89, 54), (80, 68)], shade, ink)
            line([(24, 53), (29, 65), (41, 69)], light)
            line([(103, 53), (98, 65), (86, 69)], light)
    if side:
        poly([(51, 91), (72, 91), (72, 106), (63, 110), (51, 106)], shade, ink)
        oval((37, 35, 98, 99), base, ink)
        oval((43, 40, 85, 65), light)
        oval((48, 42, 66, 50), shine)
        poly([(45, 59), (37, 70), (29, 75), (32, 83), (39, 86), (39, 94),
              (48, 104), (60, 106), (72, 100), (80, 88), (66, 65)], base, ink)
        poly([(34, 77), (42, 76), (49, 87), (64, 92), (65, 100), (53, 104), (43, 96)], light)
        oval((66, 63, 91, 92), shade, ink)
        oval((72, 68, 86, 85), base)
        line([(42, 94), (49, 95), (55, 92)], ink)
        if row == 2:
            oval((36, 70, 56, 83), "#aeffaf", ink)
            line([(43, 73), (51, 74), (53, 77)], "#e3ffb8")
            poly([(54, 73), (72, 70), (73, 76), (55, 79)], "#dce3dc", ink)
        else:
            oval((37, 69, 51, 78), "#f9e6b2", ink)
            oval((40, 70, 45, 77), ink)
    else:
        oval((25, 59, 47, 89), shade, ink)
        oval((81, 59, 103, 89), shade, ink)
        oval((32, 34, 96, 105), base, ink)
        oval((38, 38, 88, 75), light)
        oval((44, 42, 64, 50), shine)
        if rear:
            oval((47, 72, 81, 105), shade)
            line([(56, 80), (62, 90), (62, 98)], light)
            line([(70, 80), (66, 90), (66, 98)], light)
        else:
            poly([(39, 80), (49, 83), (63, 78), (75, 83), (88, 80), (83, 94), (72, 101), (56, 101), (44, 94)], base)
            oval((40, 68, 58, 81), "#fff1bc", ink)
            oval((48, 70, 54, 80), ink)
            oval((67, 67, 88, 82), "#a7f99e", ink)
            line([(72, 70), (82, 70), (85, 73)], "#e3ffb8")
            poly([(86, 70), (97, 66), (97, 72), (88, 76)], "#dce3dc", ink)
            line([(55, 92), (63, 90), (72, 92)], ink)
    if species == "amber":
        for x, y in ((53, 51), (62, 54), (71, 53)):
            line([(x-3, y+2), (x, y), (x+3, y+2)], shade)
    if species == "violet":
        for x, y, r in ((53, 53, 2), (62, 47, 2), (73, 52, 3), (78, 57, 2)):
            if not side or x > 47:
                oval((x-r, y-r, x+r, y+r), shade)
    art = art.resize(CELL, Image.Resampling.LANCZOS)
    return art.transpose(Image.Transpose.FLIP_LEFT_RIGHT) if row == 3 else art


def alien_body(rest, row):
    body = uniform(rest, row)
    mask = Image.new("L", CELL)
    cut = ImageDraw.Draw(mask)
    cut.rectangle((0, 0, 127, 91), fill=255)
    neck = (39, 90, 89, 105) if row < 2 else (29, 90, 92, 102)
    cut.ellipse(neck, fill=255)
    if row == 2:
        cut.rectangle((0, 91, 50, 104), fill=255)
    elif row == 3:
        cut.rectangle((78, 91, 127, 104), fill=255)
    body.paste((0, 0, 0, 0), mask=mask)
    return body


def grounded_pose(pose, angle):
    rotated = pose.rotate(angle, Image.Resampling.BICUBIC, expand=True)
    cel = rotated.crop(rotated.getbbox())
    if cel.width > 126:
        cel.thumbnail((126, 192), Image.Resampling.LANCZOS)
    result = Image.new("RGBA", CELL)
    result.alpha_composite(cel, ((CELL[0] - cel.width) // 2, FEET - cel.height))
    return result


def main():
    walk = run_path(str(ROOT / "scripts/build-npc-walks.py"))["pose_walk"]
    walk.__globals__["HIPS"]["namek-scout"] = (151, 153, 152, 151)
    base = Image.open(BASE).convert("RGBA")
    timings = {
        "idle": (4, "idle loop"), "walk": (6, "distance-driven"),
        "telegraph": (3, "0.46 s wind-up"), "attack": (4, "0.34 s strike and recovery"),
        "hurt": (2, "0.1 s stagger"), "ko": (4, "0.29 s knockdown"),
    }
    for species in SPECIES:
        output = OUTPUT / species
        output.mkdir(parents=True, exist_ok=True)
        clips = {}
        for action, (count, timing) in timings.items():
            sheet = Image.new("RGBA", (count * CELL[0], len(DIRECTIONS) * CELL[1]))
            for row in range(len(DIRECTIONS)):
                y = row * CELL[1]
                body = alien_body(base.crop((0, y, CELL[0], y + CELL[1])), row)
                head = alien_head(row, species)
                for i in range(count):
                    if action == "walk":
                        pose = walk(body, "namek-scout", row, i)
                        pose.alpha_composite(head, (0, (0, -1, -3, 0, -1, -3)[i]))
                    elif action in POSES:
                        pose = strike(body, row, *POSES[action][i])
                        pose.alpha_composite(head)
                    else:
                        pose = body.copy()
                        pose.alpha_composite(head, (0, (0, -1, -2, -1)[i] if action == "idle" else 0))
                        if action == "hurt":
                            pose = grounded_pose(pose, (7, 12)[i])
                        elif action == "ko":
                            pose = grounded_pose(pose, (18, 39, 61, 82)[i])
                    bounds = pose.getbbox()
                    assert bounds and 0 <= bounds[0] < bounds[2] <= CELL[0] and bounds[3] == FEET, (species, action, row, i, bounds)
                    sheet.paste(pose, (i * CELL[0], y))
            sheet.save(output / f"{action}.png", optimize=True)
            clips[action] = {"file": f"{action}.png", "frames": count,
                             "loop": action in ("idle", "walk"), "timing": timing}
        manifest = {"species": species, "source": str(BASE.relative_to(ROOT)),
                    "cell": CELL, "feet": [64, FEET], "rows": DIRECTIONS, "clips": clips}
        (output / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n")


if __name__ == "__main__":
    main()
