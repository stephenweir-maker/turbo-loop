# Round 46: middle third before (round-45 lap frames) vs after (round-46 lap frames, coin lines drawn as yellow spheres).
# python3 design/r46_beforeafter.py <before-prefix> <after-prefix> <out.jpg>
import json,sys
import numpy as np
from PIL import Image,ImageDraw,ImageFont
bp,ap,out=sys.argv[1:4]
B=[(9,'leaving town: the hill road','hill'),(11,'hairpin 1','hill'),(12,'between the hairpins, under the aqueduct','hill'),(15,'clifftop straight','clifftop'),(17,'lighthouse turn','clifftop'),(19,'headland','headland'),(16,'clifftop, end of the straight','clifftop')]
bv=json.load(open(bp+'_views.json')); av=json.load(open(ap+'_views.json'))
AF=['hill town: cobbles, terraced houses, laundry','hairpin 1: coins on the inside kerb','between the hairpins: houses both sides','clifftop: rail, cliff edge, sea stacks, boats','lighthouse turn (150 to 42 m): coins inside','headland sweeper: houses, meadow, windmill','sweeper: coin arc to the turn-in']
def detail(im):
  a=np.asarray(im.convert('RGB').resize((320,180),Image.BOX)).astype(np.float32); lum=0.299*a[...,0]+0.587*a[...,1]+0.114*a[...,2]
  gr=np.zeros_like(lum); gr[1:,1:]=np.abs(lum[1:,1:]-lum[1:,:-1])+np.abs(lum[1:,1:]-lum[:-1,1:]); return gr[1:,1:].sum()/(320*180)
W,H,LH=640,360,20
try: f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',14); big=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',20); sm=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',14)
except Exception: f=big=sm=ImageFont.load_default()
sheet=Image.new('RGB',(W*2+12,74+len(B)*(H+LH+6)),(18,18,22)); d=ImageDraw.Draw(sheet)
d.text((8,8),'Gull Cove middle third: before (round 45) vs after (round 46)',fill=(255,255,255),font=big)
d.text((8,40),'left: round 45 race frames; right: round 46 at the same section, coins as yellow spheres (detail measured without coins)',fill=(200,200,200),font=sm)
nc=json.load(open(sys.argv[4])) if len(sys.argv)>4 else {}
for k,(bi,bname,bz) in enumerate(B):
  y=74+k*(H+LH+6); bim=Image.open('%s_%02d.ppm'%(bp,bi)); aim=Image.open('%s_%02d.ppm'%(ap,k)); be=detail(bim); ae=nc.get(str(k),detail(aim))
  sheet.paste(bim.convert('RGB').resize((W,H),Image.LANCZOS),(0,y+LH)); sheet.paste(aim.convert('RGB').resize((W,H),Image.LANCZOS),(W+12,y+LH))
  d.text((4,y+2),'BEFORE %.1f s  %s  detail %.1f'%(bv[bi]['t'],bname,be),fill=(255,90,80) if be<14.2 else (255,220,60),font=f)
  d.text((W+16,y+2),'AFTER %.1f s  %s  detail %.1f'%(av[k]['t'],AF[k],ae),fill=(120,255,140),font=f)
sheet.save(out,quality=85); print('saved',out)
