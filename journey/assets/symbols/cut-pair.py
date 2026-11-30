"""Cuts two or more source pictures (python cut-pair.py a b [c ...]) out of their
backgrounds and crops both to one shared box, so the two frames line up
exactly when the page cross-fades between them."""
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage

HERE = Path(__file__).resolve().parent

def alpha_of(im):
    a = np.array(im.convert('RGBA')).astype(float)
    if a[..., 3].min() < 250:
        return a, a[..., 3] / 255
    rgb = a[..., :3]
    border = np.concatenate([rgb[0], rgb[-1], rgb[:, 0], rgb[:, -1]])
    bg_col = np.median(border, 0)
    near = np.abs(rgb - bg_col).max(-1) < 22
    lab, _ = ndimage.label(near)
    edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    bg = np.isin(lab, list(edge))
    # gaps enclosed by the drawing (between chair slats and legs) are paper-white too
    gaps = rgb.min(-1) > 238
    glab, gn = ndimage.label(gaps)
    if gn:
        gsize = ndimage.sum(gaps, glab, range(1, gn + 1))
        bg |= np.isin(glab, 1 + np.flatnonzero(gsize >= 6))
    bg = ndimage.binary_dilation(bg, iterations=1) & (np.abs(rgb - bg_col).max(-1) < 45)
    return a, (~bg).astype(float)

out = {}
import sys
for name in sys.argv[1:]:
    a, alpha = alpha_of(Image.open(HERE / 'source' / f'{name}.png'))
    solid = alpha > .5
    lab, n = ndimage.label(solid)
    if n:
        sizes = ndimage.sum(solid, lab, range(1, n + 1))
        alpha *= np.isin(lab, 1 + np.flatnonzero(sizes >= 15))
    a[..., 3] = alpha * 255
    im = Image.fromarray(a.astype(np.uint8), 'RGBA')
    im.putalpha(im.getchannel('A').filter(ImageFilter.GaussianBlur(.5)))
    out[name] = im
boxes = [im.getbbox() for im in out.values()]
box = (min(b[0] for b in boxes), min(b[1] for b in boxes), max(b[2] for b in boxes), max(b[3] for b in boxes))
for name, im in out.items():
    im.crop(box).save(HERE / f'{name}.png', optimize=True)
    print(name, im.crop(box).size, 'box', box)
