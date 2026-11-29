import json,sys,math
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
def run(segs,free,lens):
    x=z=h=0.0; pts=[(0,0,0)]; marks=[]
    for i,s in enumerate(segs):
        marks.append(len(pts)-1)
        if s[0]=='S':
            L=lens[free.index(i)] if i in free else s[1]; n=max(1,math.ceil(abs(L)/4))
            for j in range(1,n+1): pts.append((x+math.cos(h)*L*j/n,z+math.sin(h)*L*j/n,i))
            x+=math.cos(h)*L; z+=math.sin(h)*L
        else:
            R=s[1]; a=math.radians(s[2]); sg=1 if a>0 else -1
            cx=x+math.cos(h+sg*math.pi/2)*R; cz=z+math.sin(h+sg*math.pi/2)*R; n=math.ceil(abs(a)*R/3); a0=h-sg*math.pi/2
            for j in range(1,n+1):
                t=a0+a*j/n; pts.append((cx+math.cos(t)*R,cz+math.sin(t)*R,i))
            h+=a; x,z=pts[-1][0],pts[-1][1]
    return pts,x,z,h,marks
def solve(segs,free):
    r0=run(segs,free,[0,0]); r1=run(segs,free,[1,0]); r2=run(segs,free,[0,1])
    ax_,az=r1[1]-r0[1],r1[2]-r0[2]; bx,bz=r2[1]-r0[1],r2[2]-r0[2]; det=ax_*bz-az*bx
    l1=(-r0[1]*bz+r0[2]*bx)/det; l2=(-ax_*r0[2]+az*r0[1])/det
    return run(segs,free,[l1,l2]),(l1,l2)
if __name__=='__main__':
    spec=json.load(open(sys.argv[1])); segs=spec['segs']; free=spec['free']
    (pts,x,z,h,marks),fl=solve(segs,free)
    L=0; cum=[0]
    for a,b in zip(pts,pts[1:]): L+=math.hypot(b[0]-a[0],b[1]-a[1]); cum.append(L)
    print('free',[round(v,1) for v in fl],'end heading deg',round(math.degrees(h),1),'length',round(L))
    # min separation between parts more than 120 m apart along the path
    P=pts; worst=(1e9,0,0)
    for i in range(0,len(P),2):
        for j in range(i+2,len(P),2):
            ds=min(cum[j]-cum[i], L-(cum[j]-cum[i]))
            if ds<150: continue
            d=math.hypot(P[i][0]-P[j][0],P[i][1]-P[j][1])
            if d<worst[0]: worst=(d,i,j)
    print('min separation',round(worst[0],1),'at s',round(cum[worst[1]]),round(cum[worst[2]]))
    fig,axp=plt.subplots(figsize=(8,8))
    xs=[p[0] for p in P]; zs=[p[1] for p in P]
    axp.plot(xs+[xs[0]],zs+[zs[0]],'-',color='#bbb',lw=6)
    cmap=plt.get_cmap('tab20')
    for i in range(len(segs)):
        q=[p for p in P if p[2]==i]
        if q: axp.plot([p[0] for p in q],[p[1] for p in q],'-',color=cmap(i%20),lw=2); m=q[len(q)//2]; axp.text(m[0],m[1],str(i)+(':'+spec.get('names',{}).get(str(i),'')),fontsize=7)
    axp.plot(xs[0],zs[0],'ro')
    for k in range(0,int(L),200):
        j=min(range(len(cum)),key=lambda t:abs(cum[t]-k)); axp.text(P[j][0],P[j][1]+12,f'{k}',fontsize=6,color='r')
    axp.set_aspect('equal'); axp.invert_yaxis(); axp.grid(alpha=.3)
    plt.savefig(sys.argv[2],dpi=80,bbox_inches='tight')
    json.dump({'free':fl,'L':L,'marks':[cum[m] for m in marks]},open(sys.argv[1]+'.out','w'))
