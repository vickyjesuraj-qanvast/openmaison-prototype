import sys, os, re
from PIL import Image, ImageChops
d=sys.argv[1]; keys=sorted({re.sub(r'--(base1|base2|land)\.png$','',f) for f in os.listdir(d) if f.endswith('.png')})
def strong(a,b):
    if not (os.path.exists(a) and os.path.exists(b)): return None
    A=Image.open(a).convert('RGB'); B=Image.open(b).convert('RGB')
    if A.size!=B.size: return 'size'
    diff=ImageChops.difference(A,B); bb=diff.getbbox()
    return 0 if not bb else sum(1 for p in diff.getdata() if max(p)>16)
res={}
for k in keys:
    page=re.sub(r'--\d+$','',k)
    l=strong(f'{d}/{k}--base1.png',f'{d}/{k}--land.png'); s=strong(f'{d}/{k}--base1.png',f'{d}/{k}--base2.png')
    res.setdefault(page,[]).append((k[-1],l,s))
for page,v in res.items():
    real=[x for x in v if x[1] not in (0,None) and (x[2]==0)]
    print(('REAL ' if real else 'ok   ')+page, v)
