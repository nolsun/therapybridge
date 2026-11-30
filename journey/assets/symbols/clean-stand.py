"""Cut balloon-stand-tall out of its black background with clean edges."""
import sys, numpy as np, collections
from PIL import Image, ImageDraw, ImageFilter
src=np.array(Image.open(sys.argv[1]).convert('RGB')).astype(int)
H,W,_=src.shape; mx=src.max(-1)
near=Image.fromarray(((mx<34)*255).astype('uint8')).copy()
for x in range(W):
    for y in (0,H-1):
        if near.getpixel((x,y))==255: ImageDraw.floodfill(near,(x,y),128)
for y in range(H):
    for x in (0,W-1):
        if near.getpixel((x,y))==255: ImageDraw.floodfill(near,(x,y),128)
n=np.array(near); bg=(n==128)
seen=np.zeros_like(n,bool); gaps=0
for y0,x0 in zip(*np.nonzero(n==255)):          # enclosed black gaps (behind the seller)
    if seen[y0,x0]: continue
    q=collections.deque([(y0,x0)]); seen[y0,x0]=True; comp=[]
    while q:
        y,x=q.popleft(); comp.append((y,x))
        for dy,dx in ((1,0),(-1,0),(0,1),(0,-1)):
            yy,xx=y+dy,x+dx
            if 0<=yy<H and 0<=xx<W and not seen[yy,xx] and n[yy,xx]==255: seen[yy,xx]=True; q.append((yy,xx))
    if len(comp)>200:
        gaps+=1
        for y,x in comp: bg[y,x]=True
al=~bg
def edge(m):
    p=np.pad(m,1); return m&(~p[:-2,1:-1]|~p[2:,1:-1]|~p[1:-1,:-2]|~p[1:-1,2:])
rem=0
for _ in range(2):                               # dark half-blended pixels along the cut
    e=edge(al)&(mx<52); rem+=e.sum(); al&=~e
A=Image.fromarray((al*255).astype('uint8'))
S=4; big=A.resize((W*S,H*S),Image.NEAREST).filter(ImageFilter.GaussianBlur(S*0.6))
big=big.point(lambda v:0 if v<100 else 255 if v>156 else int((v-100)/56*255))
soft=np.minimum(np.array(big.resize((W,H),Image.LANCZOS)).astype(int),al*255)
out=Image.fromarray(np.dstack([src,soft]).astype('uint8'),'RGBA')
out=out.crop(out.getbbox()); out.save(sys.argv[2]); print('gaps',gaps,'fringe',rem,out.size)
