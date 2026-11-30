# Round 49: the round-45/46 detail score (mean luma edge strength per pixel on a 320x180 frame, as design/r46_sheet.py) for every
# frame of a lap-cam run, with the frames inside the cave (s 2035-2206) summarised. python3 design/r49_detail.py <prefix> [s0 s1]
import glob,json,sys
import numpy as np
from PIL import Image
pre=sys.argv[1]; s0=float(sys.argv[2]) if len(sys.argv)>2 else 2035; s1=float(sys.argv[3]) if len(sys.argv)>3 else 2206
v=json.load(open(pre+'_views.json')); fs=sorted(glob.glob(pre+'_[0-9]*.ppm'))
def detail(f):
  a=np.asarray(Image.open(f).convert('RGB').resize((320,180),Image.BOX)).astype(np.float32); lum=0.299*a[...,0]+0.587*a[...,1]+0.114*a[...,2]
  gr=np.zeros_like(lum); gr[1:,1:]=np.abs(lum[1:,1:]-lum[1:,:-1])+np.abs(lum[1:,1:]-lum[:-1,1:]); return gr[1:,1:].sum()/(320*180)
ins=[]
for k,f in enumerate(fs):
  e=detail(f); q=v[k]; inside=s0<q['s']<s1
  if inside: ins.append(e)
  print('%5.2fs s %5d lat %5.1f detail %5.1f%s'%(q['t'],q['s'],q['lat'],e,'  (cave)' if inside else ''))
if ins: print('CAVE frames %d: mean %.1f, lowest %.1f, highest %.1f'%(len(ins),np.mean(ins),min(ins),max(ins)))
