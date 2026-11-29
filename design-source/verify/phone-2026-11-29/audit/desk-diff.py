import sys, os
from PIL import Image, ImageChops
d=sys.argv[1]; rows=[]
for f in sorted(os.listdir(d)):
    if not f.endswith('--base.png'): continue
    g=f.replace('--base.png','--land.png'); a=os.path.join(d,f); b=os.path.join(d,g)
    if not os.path.exists(b): rows.append((f,'MISSING')); continue
    A=Image.open(a).convert('RGB'); B=Image.open(b).convert('RGB')
    if A.size!=B.size: rows.append((f[:-10], f'SIZE {A.size}->{B.size}')); continue
    diff=ImageChops.difference(A,B); bbox=diff.getbbox()
    if not bbox: continue
    px=sum(1 for p in diff.getdata() if max(p)>16)
    rows.append((f[:-10], f'bbox {bbox} strong-px {px}'))
for r in rows: print(*r)
print('differing', len(rows))
