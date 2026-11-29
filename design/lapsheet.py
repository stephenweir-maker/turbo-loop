import glob,json,sys
from PIL import Image,ImageDraw
pre=sys.argv[1]; out=sys.argv[2]; sel=[int(x) for x in sys.argv[3].split(',')] if len(sys.argv)>3 and sys.argv[3] else None; cols=int(sys.argv[4]) if len(sys.argv)>4 else 4
v=json.load(open(pre+'_views.json')) if glob.glob(pre+'_views.json') else None
fs=sorted(glob.glob(pre+'_[0-9]*.ppm')); idx=sel if sel else list(range(len(fs)))
ims=[Image.open(fs[i]) for i in idx]; w,h=ims[0].size; rows=(len(ims)+cols-1)//cols
sheet=Image.new('RGB',(w*cols,(h+14)*rows),'black'); d=ImageDraw.Draw(sheet)
for k,im in enumerate(ims):
  x=(k%cols)*w; y=(k//cols)*(h+14); sheet.paste(im,(x,y+14)); i=idx[k]
  d.text((x+3,y+1),('#%d t%.0fs s%d lat%.1f'%(i,v[i]['t'],v[i]['s'],v[i]['lat'])) if v else '#%d'%i,fill=(255,255,0))
sheet.save(out,quality=82)
