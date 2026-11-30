"""Builds journey/assets/landing-companions.png from new-people/kisi-00..15.png.

Each figure is cut out of its white background, scaled to a shared height,
centred on its feet and placed in an 8x2 grid of 144x256 cells (the layout
app.js reads from).
"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage

HERE = Path(__file__).resolve().parent
OUT = HERE.parent / 'landing-companions.png'
K = 1                      # source figures are preview-size, so 1x is enough (app.js draws 1152x512)
CELL_W, CELL_H = 144 * K, 256 * K
BASE_H = 232 * K           # figure height (head to sole) for a full-height adult
BASELINE = CELL_H - 8 * K  # soles sit on this line
# A little height variety so a group does not look cloned.
HEIGHT = {3: .93, 5: .95, 6: .96, 7: .95, 10: .96, 12: .92, 13: .94, 15: .94, 1: .97}

def cut_out(path):
    im = Image.open(path).convert('RGBA')
    a = np.array(im).astype(float)
    if a[..., 3].min() < 250:            # Canva already removed the background
        alpha = a[..., 3] / 255
    else:                                 # white background: flood-fill it from the border
        light = a[..., :3].min(-1) > 232
        lab, _ = ndimage.label(light)
        border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
        bg = np.isin(lab, list(border))
        bg = ndimage.binary_dilation(bg, iterations=1) & (a[..., :3].min(-1) > 200)
        alpha = (~bg).astype(float)
    # drop stray specks, keep the figure (largest piece plus anything big, e.g. a cane)
    solid = alpha > .5
    lab, n = ndimage.label(solid)
    if n > 1:
        sizes = ndimage.sum(solid, lab, range(1, n + 1))
        keep = np.isin(lab, 1 + np.flatnonzero(sizes >= max(40, sizes.max() * .02)))
        alpha = alpha * keep
    a[..., 3] = alpha * 255
    out = Image.fromarray(a.astype(np.uint8), 'RGBA')
    # soften the cut edge by half a pixel
    al = out.getchannel('A').filter(ImageFilter.GaussianBlur(.5))
    out.putalpha(al)
    return out.crop(out.getbbox())

def feet_center(im):
    al = np.array(im.getchannel('A')).astype(float)
    rows = al[int(al.shape[0] * .85):]
    xs = np.arange(al.shape[1])
    w = rows.sum(0)
    return float((xs * w).sum() / w.sum()) if w.sum() else al.shape[1] / 2

atlas = Image.new('RGBA', (CELL_W * 8, CELL_H * 2), (0, 0, 0, 0))
for i in range(16):
    fig = cut_out(HERE / f'kisi-{i:02d}.png')
    h = round(BASE_H * HEIGHT.get(i, 1))
    scale = h / fig.height
    fig = fig.resize((max(1, round(fig.width * scale)), h), Image.LANCZOS)
    fx = feet_center(fig)
    cx, cy = (i % 8) * CELL_W, (i // 8) * CELL_H
    x = round(cx + CELL_W / 2 - fx)
    x = min(max(x, cx), cx + CELL_W - fig.width)   # never bleed into the next cell
    atlas.alpha_composite(fig, (x, cy + BASELINE - h))
atlas.save(OUT, optimize=True)
print('saved', OUT, atlas.size, OUT.stat().st_size // 1024, 'KB')
