"""Extract clean cels from the original uploaded Master Pack design boards."""
from pathlib import Path
from hashlib import sha256
import json
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import label, binary_fill_holes

ROOT = Path(__file__).resolve().parents[1]
ART = ROOT / "assets/ki-fighter-art-library/master-art-pack/23_bosses/references"
OUT = ROOT / "assets/saiyan-bosses"
WIDTH = 128
HEIGHT = 192
FEET = 180
SOURCES = {
    "nappa": "a_detailed_game_sprite_sheet_image_a_polished_pix.png",
    "vegeta": "a_large_detailed_sprite_sheet_image_for_vegeta_d.png",
}
# Measuring coordinates are on an 840px-wide reference view. x ranges
# fall between complete figures; y ranges exclude panel lines and titles.
NAPPA = {
    "idle": [(111 + i*49, 479, 160 + i*49, 532) for i in [0, 3, 1, 2]],
    "walk": [(318+i*46.6,23,366+i*46.6,77) for i in [0,1,6,7,2,3,4,5]],
    "melee": [(111+i*58.4,124,169+i*58.4,179) for i in range(6)],
    "blast": [(469+i*61.1,124,530+i*61.1,179) for i in range(6)],
    "hurt": [(411+i*41.1,396,451+i*41.1,454) for i in range(4)],
    "ko": [(581+i*42.4,396,623+i*42.4,453) for i in range(6)],
}
VEGETA = {
    "idle":[(106+i*30.8,y,137+i*30.8,y+43) for y in [23,151,67,110] for i in range(4)],
    "walk":[(266+i*25.5,y,291.5+i*25.5,y+43) for y in [23,151,67,110] for i in range(8)],
    "punch": [(61+i*27.2,226,88+i*27.2,276) for i in range(6)],
    "kick": [(232+i*28.4,227,260+i*28.4,276) for i in range(6)],
    "guard": [(411+i*32.7,227,445+i*32.7,276) for i in range(4)],
    "charge": [(56+i*36.4,390,92+i*36.4,456) for i in range(4)],
    "galick-end": [(285+i*43.8,497,330+i*43.8,547) for i in range(4)],
    "hurt": [(59+i*36.7,309,96+i*36.7,360) for i in range(4)],
    "ko": [(359+i*32.1,309,390+i*32.1,361) for i in range(6)],
}
ROWS = ["down", "up", "left", "right"]
DIRECTIONAL = {"idle", "walk"}
DURATION = {"idle": 210, "walk": 110, "melee": 65, "blast": 65,
            "punch": 65, "kick": 65, "guard": 85, "charge": 90,
            "galick-end": 55, "hurt": 35, "ko": 48}

def figure(image, bounds):
    x0,y0,x1,y1 = bounds
    broad = [max(0,x0-12),max(0,y0-7),min(839,x1+12),min(559,y1+7)]
    coords = [round(n*image.width/840) for n in broad]
    crop = image.crop(coords)
    seed = [round(n*image.width/840)-coords[i%2] for i,n in enumerate(bounds)]
    rgb = np.asarray(crop)
    brightest = rgb.max(2)
    darkest = rgb.min(2)
    foreground = (darkest < 145) | ((brightest-darkest) > 28)
    labels, _ = label(foreground, np.ones((3,3)))
    areas = np.bincount(labels[seed[1]:seed[3],seed[0]:seed[2]].ravel(),minlength=labels.max()+1)
    areas[0] = 0
    component = binary_fill_holes(labels == areas.argmax())
    if not component.any():
        raise ValueError(f"Empty measuring rectangle {bounds}")
    # Pale checkerboard is the matte. White details inside the connected
    # black silhouette are retained with the original RGB pixel values.
    result = crop.convert("RGBA")
    result.putalpha(Image.fromarray(np.uint8(component)*255))
    box = result.getbbox()
    if any([box[0] == 0, box[1] == 0, box[2] == crop.width, box[3] == crop.height]):
        raise ValueError(f"Source figure reaches measuring boundary: {bounds}, {box}, {crop.size}")
    source_rect = [coords[0]+box[0], coords[1]+box[1], box[2]-box[0], box[3]-box[1]]
    return result.crop(box), source_rect, [coords[0],coords[1],crop.width,crop.height]

def main():
    OUT.mkdir(exist_ok=True)
    manifest = {"cell":[WIDTH,HEIGHT],"anchor":[WIDTH//2,FEET],"sourceScale":1,"actors":{}}
    preview_frames = []
    for actor, animations in (("nappa",NAPPA),("vegeta",VEGETA)):
        source = ART/SOURCES[actor]
        image = Image.open(source).convert("RGB")
        spec = {"source":str(source.relative_to(ROOT)),"sha256":sha256(source.read_bytes()).hexdigest(),"clips":{}}
        manifest["actors"][actor] = spec
        for action, boxes in animations.items():
            direction_count = 4 if action in DIRECTIONAL else 1
            per_row = len(boxes)//direction_count
            atlas = Image.new("RGBA",(WIDTH*per_row,HEIGHT*direction_count))
            poses = []
            for i, bounds in enumerate(boxes):
                frame, source_rect, source_window = figure(image,bounds)
                assert 20 < frame.width < WIDTH-10 and 12 < frame.height < FEET, (actor,action,i, frame.size)
                x,y = (i%per_row)*WIDTH,(i//per_row)*HEIGHT
                atlas.alpha_composite(frame,(x+(WIDTH-frame.width)//2,y+FEET-frame.height))
                cell = atlas.crop((x,y,x+WIDTH,y+HEIGHT))
                cell_bounds = cell.getbbox()
                assert cell_bounds[0] > 0 and cell_bounds[1] > 0, (actor,action,i,cell_bounds)
                assert cell_bounds[2] < WIDTH and cell_bounds[3] == FEET, (actor,action,i,cell_bounds)
                poses.append({"rect":[x,y,WIDTH,HEIGHT],"anchor":[WIDTH//2,FEET],
                              "sourceRect":source_rect,"sourceWindow":source_window,
                              "durationMs":DURATION[action],"bounds":frame.size})
            filename = f"{actor}-{action}.png"
            atlas.save(OUT/filename,optimize=True)
            spec["clips"][action] = {
                "file":filename,"frames":per_row,"rows":ROWS if direction_count==4 else ["front/side"],
                "loop":action in DIRECTIONAL,"poses":poses
            }
            preview_frames.append((f"{actor}-{action}", atlas, per_row,direction_count))
    (OUT/"manifest.json").write_text(json.dumps(manifest,indent=2)+"\n")
    pixels=75
    proof=Image.new("RGB",(pixels*8, sum(16+direction*pixels for _,_,_,direction in preview_frames)),"#c7ad91")
    draw=ImageDraw.Draw(proof)
    y=0
    for title,atlas,count,rows in preview_frames:
        draw.text((3,y+1),title,fill="black")
        y+=16
        for row in range(rows):
            for index in range(count):
                x1,y1=index*WIDTH,row*HEIGHT
                cell=atlas.crop((x1,y1,x1+WIDTH,y1+HEIGHT)).resize((round(pixels*WIDTH/HEIGHT),pixels),Image.Resampling.LANCZOS)
                proof.paste(cell, (index*pixels,y+row*pixels),cell)
        y+=rows*pixels
    proof.save("/tmp/ki-saiyan-original-cels.png")

if __name__ == "__main__":
    main()
