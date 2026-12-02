"""Bake articulated strides and strikes from the approved directional cels."""

import json
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates

ASSETS = Path(__file__).resolve().parents[1] / "assets/frieza-force"
W, H = 128, 192
FEET = 180
Y, X = np.indices((H, W), dtype=float)


def smooth(n):
    n = np.clip(n, 0, 1)
    return n * n * (3 - 2 * n)


def remap(sprite, sx, sy):
    pixels = np.asarray(sprite, dtype=float) / 255
    pixels[:, :, :3] *= pixels[:, :, 3:4]
    sample = np.stack([map_coordinates(pixels[:, :, index], [sy, sx], order=1, mode="constant") for index in range(4)], axis=2)
    np.divide(sample[:, :, :3], sample[:, :, 3:4],
              out=sample[:, :, :3], where=sample[:, :, 3:4] > 0)
    return Image.fromarray(np.rint(sample * 255).clip(0, 255).astype("uint8"))


def stride(sprite, row, frame):
    left, top, right, _ = sprite.getbbox()
    height = FEET - top
    feet = np.asarray(sprite)[FEET-16:FEET, :, 3].sum(axis=0)
    center = np.average(np.arange(W), weights=feet)
    side = smooth((X-center+4)/8)
    legs = smooth((Y-(FEET-height*.33)) / (height*.29))
    swing = (1, .45, -.60, -1, -.45, .60)[frame]
    front_back = (1 if row == 0 else -1) if row < 2 else 0
    forward = (-1 if row == 2 else 1) if row >= 2 else 0
    dx = (1-2*side)*swing*(forward*13 + (right-left)*.045)*legs
    dy = ((1-2*side)*swing*front_back*10 -
          (np.maximum(0, swing)*side+np.maximum(0, -swing)*(1-side))*11)*legs
    posed = remap(sprite, X-dx, Y-dy)
    # Preserve the frame origin and move the leading planted foot to the baseline.
    bottom = posed.getbbox()[3]
    image = Image.new("RGBA", (W,H))
    image.alpha_composite(posed, (0, FEET-bottom))
    return image


def glove(sprite, row):
    left, top, right, _ = sprite.getbbox()
    height = FEET-top
    center = (left+right)/2
    sign = -1 if row == 2 else 1
    rgb = np.asarray(sprite)
    values = rgb[:,:,:3].astype(float)
    bright = values.min(axis=2) > 137
    neutral = values.max(axis=2)-values.min(axis=2) < 56
    side = (X-center)*sign
    valid = (rgb[:,:,3]>190)&bright&neutral&(Y>top+height*.46)&(Y<top+height*.76)&(side>(right-left)*.16)
    if not np.any(valid):
        valid = (rgb[:,:,3]>190)&(Y>top+height*.51)&(Y<top+height*.72)&(side>(right-left)*.22)
    if not np.any(valid):
        return center+sign*(right-left)*.31, top+height*.62
    scores = np.where(valid, side-abs(Y-(top+height*.63))*.16, -np.inf)
    y,x = np.unravel_index(np.argmax(scores),scores.shape)
    return float(x),float(y)


def punch(sprite, row, frame, winding_up):
    x,y = glove(sprite,row)
    extent = (-.20,-.42,-.61)[frame] if winding_up else (.28,1,.58,-.12)[frame]
    if row >= 2:
        sign = -1 if row == 2 else 1
        reach = min(23, (W-3-x if sign>0 else x-2)*.85)
        dx,dy = sign*reach*extent,-9*extent
    else:
        dx,dy = 11*extent, (20 if row==0 else -20)*extent
    # Follow the forearm along the punch and sample it once to retain linework.
    sx, sy = X.copy(), Y.copy()
    for i in range(4, 0, -1):
        cx, cy = x+dx*i/4, y+dy*i/4
        weight = smooth(1-np.sqrt(((sx-cx)/38)**2+((sy-cy)/31)**2))
        sx -= dx*weight/4
        sy -= dy*weight/4
    return remap(sprite, sx, sy)


def main():
    manifest_path=ASSETS/"manifest.json"
    manifest=json.loads(manifest_path.read_text())
    for name, fighter in manifest["fighters"].items():
        idle=Image.open(ASSETS/fighter["frames"]["idle"]["file"]).convert("RGBA")
        for clip, deform in (
            ("walk",stride),
            ("telegraph",lambda sprite,row,i:punch(sprite,row,i,True)),
            ("attack",lambda sprite,row,i:punch(sprite,row,i,False)),
        ):
            meta=fighter["frames"][clip]
            frames=meta["columns"]
            sheet=Image.new("RGBA",(W*frames,H*4))
            for row in range(4):
                sprite=idle.crop((0,row*H,W,(row+1)*H))
                for i in range(frames):
                    cel=deform(sprite,row,i)
                    # Ignore resampling dust where the alpha is almost zero.
                    cel.putalpha(cel.getchannel("A").point(lambda a: 0 if a<8 else a))
                    bottom=cel.getbbox()[3]
                    if bottom!=FEET:
                        planted=Image.new("RGBA",(W,H))
                        planted.alpha_composite(cel,(0,FEET-bottom))
                        cel=planted
                    x0,y0,x1,y1=cel.getbbox()
                    assert 0<=x0<x1<=W and 0<y0<y1==FEET,(name,clip,row,i)
                    sheet.paste(cel,(i*W,row*H))
            sheet.save(ASSETS/meta["file"],optimize=True)
    manifest["timings"]["attack"]={"durationSeconds":.56,"impactSeconds":.22}
    manifest_path.write_text(json.dumps(manifest,indent=2)+"\n")


if __name__=="__main__":
    main()
