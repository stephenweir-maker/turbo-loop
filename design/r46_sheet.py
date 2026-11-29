# Round 46: lap contact sheet in the round-45 format (frame id, race time, section, Pip's place, rivals 0-60 m ahead, detail score;
# red label = less detail than MK8 Stadium's emptiest frame, 14.2). python3 design/r46_sheet.py <prefix> <out.jpg> "<title>" "<subtitle>" [cols=5]
import glob,json,sys
import numpy as np
from PIL import Image,ImageDraw,ImageFont
pre,out,title,sub=sys.argv[1],sys.argv[2],sys.argv[3],sys.argv[4]; cols=int(sys.argv[5]) if len(sys.argv)>5 else 5
v=json.load(open(pre+'_views.json')); z=json.load(open(pre+'_zones.json'))
NAME={'prom':'promenade','town':'old town','piazza':'piazza','canal':'canal','hill':'hill town','cliff':'clifftop','headland':'headland','cave':'cave','air':'glide','beach':'beach','causeway':'causeway'}
fs=sorted(glob.glob(pre+'_[0-9]*.ppm'))
def detail(f):
  a=np.asarray(Image.open(f).convert('RGB').resize((320,180),Image.BOX)).astype(np.float32); lum=0.299*a[...,0]+0.587*a[...,1]+0.114*a[...,2]
  gr=np.zeros_like(lum); gr[1:,1:]=np.abs(lum[1:,1:]-lum[1:,:-1])+np.abs(lum[1:,1:]-lum[:-1,1:]); return gr[1:,1:].sum()/(320*180)
W,H=384,216; LH=18; rows=(len(fs)+cols-1)//cols
try: font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',13); big=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',19); small=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',13)
except Exception: font=big=small=ImageFont.load_default()
sheet=Image.new('RGB',(W*cols,64+(H+LH)*rows),(18,18,22)); d=ImageDraw.Draw(sheet)
d.text((8,8),title,fill=(255,255,255),font=big); d.text((8,38),sub,fill=(200,200,200),font=small)
for k,f in enumerate(fs):
  im=Image.open(f).convert('RGB').resize((W,H),Image.LANCZOS); x=(k%cols)*W; y=64+(k//cols)*(H+LH); sheet.paste(im,(x,y+LH)); q=v[k]; e=detail(f)
  lab='#%02d  %.1fs %s P%d riv%d detail %.1f'%(k,q['t'],NAME.get(z[k],z[k]),q.get('place',0),q.get('ahead60',0),e)
  d.text((x+4,y+2),lab,fill=(255,90,80) if e<14.2 else (255,220,60),font=font)
sheet.save(out,quality=85); print('saved',out,len(fs),'frames')
