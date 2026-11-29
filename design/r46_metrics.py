import glob,json,sys
import numpy as np
from PIL import Image
pre=sys.argv[1]
v=json.load(open(pre+'_views.json'))
fs=sorted(glob.glob(pre+'_[0-9]*.ppm'))
rows=[]
for k,f in enumerate(fs):
    im=Image.open(f).convert('RGB').resize((320,180),Image.BOX)
    a=np.asarray(im).astype(np.float32)
    r,g,b=a[...,0],a[...,1],a[...,2]
    lum=0.299*r+0.587*g+0.114*b
    mx=a.max(-1); mn=a.min(-1); sat=np.where(mx>0,(mx-mn)/np.maximum(mx,1e-6),0).mean()
    gr=np.zeros_like(lum); gr[1:,1:]=np.abs(lum[1:,1:]-lum[1:,:-1])+np.abs(lum[1:,1:]-lum[:-1,1:])
    edge=gr[1:,1:].sum()/(320*180)
    H,W=lum.shape; ys=np.arange(H)[:,None]; xs=np.arange(W)[None,:]
    m=((xs<W*0.25)|(xs>W*0.75))&(ys>H*0.3)
    m[0,:]=False; m[:,0]=False
    es=gr[m].mean()
    rows.append((v[k]['t'],v[k]['s'],round(float(edge),2),round(float(es),2),round(float(sat),3)))
for r in rows: print(*r)
e=[r[2] for r in rows]; es=[r[3] for r in rows]; s=[r[4] for r in rows]
print('mean edge %.1f side %.1f sat %.3f'%(np.mean(e),np.mean(es),np.mean(s)))
