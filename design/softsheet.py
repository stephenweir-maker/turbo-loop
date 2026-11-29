import sys,glob
from PIL import Image,ImageDraw
pre=sys.argv[1]; out=sys.argv[2]; labels=sys.argv[3].split('|') if len(sys.argv)>3 else []
fs=sorted(glob.glob(pre+'_*.ppm')); ims=[Image.open(f) for f in fs]; w,h=ims[0].size; cols=4; rows=(len(ims)+cols-1)//cols
sheet=Image.new('RGB',(w*cols,(h+16)*rows),'black'); d=ImageDraw.Draw(sheet)
for k,im in enumerate(ims):
  x=(k%cols)*w; y=(k//cols)*(h+16); sheet.paste(im,(x,y+16)); d.text((x+4,y+2),'#%d %s'%(k,labels[k] if k<len(labels) else ''),fill=(255,255,0))
sheet.save(out,quality=88)
