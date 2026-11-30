"""Five crayon-style takes on the bridge logo (../logo-bridge.png), drawn locally.
python3 make-variants.py  ->  logo-1.png ... logo-5.png next to this script."""
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter, ImageDraw, ImageChops

HERE = Path(__file__).resolve().parent
rng = np.random.default_rng(7)
src = Image.open(HERE.parent / 'logo-bridge.png').getchannel('A')
PAD = 40
W, H = src.width + 2 * PAD, src.height + 2 * PAD + 60          # room below for water/sun touches
base = Image.new('L', (W, H), 0); base.paste(src, (PAD, PAD))
INK, BLUE, ROSE, CREAM = (37, 53, 68), (52, 70, 91), (185, 121, 125), (246, 232, 210)

def arr(im): return np.asarray(im, dtype=float) / 255
def img(a): return Image.fromarray((np.clip(a, 0, 1) * 255).astype('uint8'))

def noise(scale_x, scale_y, angle=0):
    """smooth random field; stretched cells give crayon-like streaks"""
    small = rng.random((max(2, H // scale_y), max(2, W // scale_x)))
    im = img(small).resize((W, H), Image.BICUBIC)
    if angle: im = im.rotate(angle, resample=Image.BICUBIC, expand=False, fillcolor=128)
    return arr(im)

def rough(mask, amount=.35, blur=3):
    """wobbly crayon edge: blur the shape, then cut it again at a noisy threshold"""
    b = arr(img(mask).filter(ImageFilter.GaussianBlur(blur)))
    return (b + (noise(18, 18) - .5) * amount > .5).astype(float)

def crayon(mask, strength=.32):
    """paper showing through in streaks, like a pastel crayon fill"""
    streak = noise(3, 26, angle=-18) * .6 + noise(2, 2) * .4
    return mask * (1 - strength + strength * np.clip((streak - .2) * 1.6, 0, 1))

def outline(mask, width=5):
    m = img(mask)
    return arr(ImageChops.subtract(m.filter(ImageFilter.MaxFilter(width)), m.filter(ImageFilter.MinFilter(width))))

def compose(layers):
    out = np.zeros((H, W, 4))
    for colour, alpha in layers:                      # simple "over" compositing
        a = np.clip(alpha, 0, 1)[..., None]
        out[..., :3] = out[..., :3] * (1 - a) + np.array(colour) / 255 * a
        out[..., 3:] = out[..., 3:] * (1 - a) + a
    rgb = np.where(out[..., 3:] > 0, out[..., :3], 0)
    im = Image.fromarray((np.dstack([rgb, out[..., 3:]]) * 255).astype('uint8'), 'RGBA')
    return im.crop(im.getbbox())

M = (arr(base) > .5).astype(float)
# window holes: transparent areas the bridge encloses (not reachable from the image border)
outside = img(1 - M).copy(); ImageDraw.floodfill(outside, (0, 0), 128)
holes = (np.asarray(outside) == 255).astype(float)
holes = arr(img(holes).filter(ImageFilter.MaxFilter(3)))    # tuck under the bridge edge
body = rough(M)
edge = rough(outline(M, 7), .5, 1.5) * .9

def wave(y, x0, x1, amp=7, waves=2.5, width=7):
    d = Image.new('L', (W, H), 0); dr = ImageDraw.Draw(d)
    pts = [(x, y + amp * np.sin((x - x0) / (x1 - x0) * waves * 2 * np.pi)) for x in np.linspace(x0, x1, 60)]
    dr.line(pts, fill=255, width=width, joint='curve')
    return rough(arr(d), .45, 1.2)

arch_cx = PAD + src.width * .5
bottom = PAD + src.height
variants = {
    # 1: pastel crayon fill with a darker hand-drawn outline, like the characters
    1: [(BLUE, crayon(body)), (INK, edge)],
    # 2: same, with dusty-rose light in the windows
    2: [(ROSE, crayon(rough(holes, .3, 1.5), .4) * .85), (BLUE, crayon(body)), (INK, edge)],
    # 3: line drawing: a light blue wash inside a bold crayon contour
    3: [(BLUE, crayon(body, .5) * .28), (BLUE, rough(outline(M, 13), .55, 1.5))],
    # 4: two crayon ripples of water under the arch
    4: [(BLUE, crayon(body)), (INK, edge),
        (BLUE, crayon(wave(bottom + 28, arch_cx - 150, arch_cx + 150), .3) * .75),
        (ROSE, crayon(wave(bottom + 56, arch_cx - 95, arch_cx + 95, 6, 2), .3) * .8)],
    # 5: a rose sun rising inside the arch opening
    5: [],
}
sun = Image.new('L', (W, H), 0); ImageDraw.Draw(sun).ellipse((arch_cx - 70, bottom - 95, arch_cx + 70, bottom + 45), fill=255)
sun = arr(sun) * (1 - arr(base.filter(ImageFilter.MaxFilter(9))))
sun[int(bottom) + 2:, :] = 0                                    # only the part above the ground line
variants[5] = [(ROSE, crayon(rough(sun, .35, 1.5), .35) * .9), (BLUE, crayon(body)), (INK, edge),
               (INK, rough(arr(img(np.pad(np.ones((6, int(src.width * .9))), ((int(bottom) + 2, H - int(bottom) - 8), (int(PAD + src.width * .05), W - int(PAD + src.width * .05) - int(src.width * .9)))))), .4, 1) * .8)]
for n, layers in variants.items():
    compose(layers).save(HERE / f'logo-{n}.png')
    print('logo', n)
