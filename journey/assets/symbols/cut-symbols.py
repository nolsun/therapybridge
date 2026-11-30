"""Cuts the option symbols in symbols/source/ out of their light backgrounds
and writes transparent, tightly cropped PNGs next to this script."""
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage

HERE = Path(__file__).resolve().parent
# pass file names (e.g. bookcase.png) to cut only those; desk-*.png and frame.png have their own scripts
names = sys.argv[1:] or [p.name for p in (HERE / 'source').glob('reason-*.png')]
for src in sorted(HERE / 'source' / n for n in names):
    a = np.array(Image.open(src).convert('RGBA')).astype(float)
    if a[..., 3].min() < 250:
        alpha = a[..., 3] / 255
    else:
        rgb = a[..., :3]
        border = np.concatenate([rgb[0], rgb[-1], rgb[:, 0], rgb[:, -1]])
        bg_col = np.median(border, 0)
        near = np.abs(rgb - bg_col).max(-1) < 22
        lab, _ = ndimage.label(near)
        edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
        bg = np.isin(lab, list(edge))
        bg = ndimage.binary_dilation(bg, iterations=1) & (np.abs(rgb - bg_col).max(-1) < 45)
        alpha = (~bg).astype(float)
    # gaps the drawing encloses (between branches, arms, legs) still show the paper-white
    # background: clear them too. Only flat, neutral white counts, so white clothes with
    # crayon texture stay.
    rgb = a[..., :3]
    flat_white = (rgb.min(-1) >= 248) & (rgb.max(-1) - rgb.min(-1) <= 5) & (alpha > .5)
    glab, gn = ndimage.label(flat_white)
    if gn:
        gsize = ndimage.sum(flat_white, glab, range(1, gn + 1))
        hole = np.isin(glab, 1 + np.flatnonzero(gsize >= 4))
        hole = ndimage.binary_dilation(hole, iterations=1) & (rgb.min(-1) >= 225)
        alpha = alpha * ~hole
    solid = alpha > .5
    lab, n = ndimage.label(solid)
    if n:
        sizes = ndimage.sum(solid, lab, range(1, n + 1))
        alpha *= np.isin(lab, 1 + np.flatnonzero(sizes >= 15))   # keep raindrops and leaves
    a[..., 3] = alpha * 255
    im = Image.fromarray(a.astype(np.uint8), 'RGBA')
    im.putalpha(im.getchannel('A').filter(ImageFilter.GaussianBlur(.5)))
    im = im.crop(im.getbbox())
    im.save(HERE / src.name, optimize=True)
    print(src.name, im.size)
