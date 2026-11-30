"""Scale check: how tall to draw a picture so the people in it match the visitor.

Each person is measured on their own (thin strings are eroded away so balloons above
their heads don't count), and the picture height is chosen so the people's average
height equals the visitor's standing height (81.7 units, about 170 cm).
Usage: python measure-people.py group-3.png balloon-seller.png ...
"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage

VISITOR = 81.7
HERE = Path(__file__).resolve().parent
for name in sys.argv[1:]:
    a = np.array(Image.open(HERE / name))[..., 3] > 150
    H = a.shape[0]
    solid = ndimage.binary_opening(a, iterations=2)          # strings are 1-2 px wide
    lab, n = ndimage.label(solid)
    bottom = np.nonzero(a.any(1))[0][-1]
    people = []
    for i in range(1, n + 1):
        ys, xs = np.nonzero(lab == i)
        if ys.max() < bottom - H * .06 or len(ys) < 150:        # not standing on the ground line
            continue
        people.append(ys.max() - ys.min() + 1)
    # people standing close together can merge into one blob; that only matters for the count
    avg = float(np.mean(people)) if people else float(H)
    print(f'{name}: people {len(people)} heights px {people} -> draw picture {VISITOR * H / avg:.1f} units tall')
