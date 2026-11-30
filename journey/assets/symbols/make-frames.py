"""Puts each cut-out option symbol (reason-N.png) on the canvas of the
crayon picture frame (source/frame.png) -> reason-frame-N.png."""
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage

HERE = Path(__file__).resolve().parent
SCALE = 3   # work bigger so the pasted symbol keeps its detail

def cut_frame():
    im = Image.open(HERE / 'source' / 'frame.png').convert('RGBA')
    im = im.resize((im.width * SCALE, im.height * SCALE), Image.LANCZOS)
    a = np.array(im).astype(float); rgb = a[..., :3]
    if a[..., 3].min() < 250:
        # Canva delivered it with a transparent background already
        a[..., 3] = np.where(a[..., 3] > 160, 255, 0)
    else:
        border = np.concatenate([rgb[0], rgb[-1], rgb[:, 0], rgb[:, -1]])
        bg_col = np.median(border, 0)
        near = np.abs(rgb - bg_col).max(-1) < 22
        lab, _ = ndimage.label(near)
        edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
        a[..., 3] = np.where(np.isin(lab, list(edge)), 0, 255)
    # the frame is a plain rectangle: keep only what lies inside its dark outline
    lum = rgb @ [.299, .587, .114]
    dys, dxs = np.nonzero((lum < 95) & (a[..., 3] > 0))
    l, r = np.percentile(dxs, [.3, 99.7]); t, b = np.percentile(dys, [.3, 99.7])
    yy, xx = np.mgrid[:rgb.shape[0], :rgb.shape[1]]
    a[..., 3] *= ((xx >= l) & (xx <= r) & (yy >= t) & (yy <= b))
    # the canvas: the region around the centre with the centre's colour
    h, w = rgb.shape[:2]
    c = rgb[h // 2, w // 2]
    canvas_lab, _ = ndimage.label(np.abs(rgb - c).max(-1) < 30)
    canvas = canvas_lab == canvas_lab[h // 2, w // 2]
    ys, xs = np.nonzero(canvas)
    frame = Image.fromarray(a.astype(np.uint8), 'RGBA')
    frame.putalpha(frame.getchannel('A').filter(ImageFilter.GaussianBlur(.8)))
    return frame, (xs.min(), ys.min(), xs.max(), ys.max())

frame, (x0, y0, x1, y1) = cut_frame()
empty = frame.crop(frame.getbbox())
empty.resize((empty.width // 2, empty.height // 2), Image.LANCZOS).save(HERE / 'frame-empty.png', optimize=True)
fb = frame.getbbox()
print('canvas inside frame (fractions):', round((x0 - fb[0]) / (fb[2] - fb[0]), 3), round((y0 - fb[1]) / (fb[3] - fb[1]), 3), round((x1 - fb[0]) / (fb[2] - fb[0]), 3), round((y1 - fb[1]) / (fb[3] - fb[1]), 3))
cw, ch = x1 - x0, y1 - y0
for n in range(6):
    sym = Image.open(HERE / f'reason-{n}.png').convert('RGBA')
    fit = min(cw * .74 / sym.width, ch * .74 / sym.height)
    sym = sym.resize((round(sym.width * fit), round(sym.height * fit)), Image.LANCZOS)
    out = frame.copy()
    out.alpha_composite(sym, (round(x0 + (cw - sym.width) / 2), round(y0 + (ch - sym.height) / 2)))
    out = out.crop(out.getbbox())
    out = out.resize((out.width // 2, out.height // 2), Image.LANCZOS)   # keep files small
    out.save(HERE / f'reason-frame-{n}.png', optimize=True)
    print(f'reason-frame-{n}.png', out.size)
