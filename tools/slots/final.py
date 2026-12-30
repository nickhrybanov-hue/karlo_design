import os;os.environ["OPENBLAS_NUM_THREADS"]="1"
import sys,json,time,numpy as np
from multiprocessing import Pool
import fem;from fem import Plate;import fam;from shapes import soft,slot
D=[-.15,-.075,0,.075,.15]
fam.plain=lambda L,T:slot(L,T/2-.02,T/2-.02)
# role: name, shape, L, T, wood low, wood high, open, side N, turn
from std import *
C=[]
for T in(3.,2.):
    C+=[("сейчас 8.6","plain",{},8.6,T,3.4,4.4,0,20,40),("несущий 10","nubs",FULL,10.,T,3.7,8.,0,40,120),("несущий 10, край 2","nubs",FULL,10.,T,2.,8.,0,40,120),("короткий 4.7","nubs",FULL,4.7,T,2.4,4.4,0,20,40),("короткий 4.7 один","nubs",ONE,4.7,T,2.4,4.4,0,20,40),("буквы 8.6 лёгкий","nubs",LIGHT,8.6,T,3.4,4.4,0,10,30),("буквы 8.6 ключ","nubs",FULL,8.6,T,3.4,4.4,0,20,40),("открытая 9","nubs",OPEN,9.,T,6.,6.,1,20,40),("открытая 9 узкая","nubs",OPEN,9.,T,4.,4.,1,20,40),("длинный 16","nubs",LONG,16.,T,3.7,6.,0,40,200)]
    for b,tl in((1.,6.),): C.append((f"съёмный 8.6 b{b} t{tl}","hammock",dict(HAM,b=b,tail=tl),8.6,T,3.4,4.4,0,20,40))
    pass
def one(a):
    (nm,name,kw,L,T,lo,hi,op,sd,mo),sw,cr=a;fem.CR=cr
    try:
        P=Plate(soft(getattr(fam,name)(L,T,**kw),.2,.1),L,T,T,lo=lo,hi=hi,ends=max(kw.get("tail",0)+3,4),swap=sw,open_=bool(op));return [[x[k] for k in("F","eps","load","shake","move","dent")] for x in (P.bench(T+d,slit=.32 if name=="hammock" else 9,side=sd,mom=mo) for d in D)]
    except Exception as e:return repr(e)
if __name__=="__main__":
    t=time.time();T=float(sys.argv[1]);K=[c for c in C if c[4]==T];V=[(sw,8.) for sw in(0,1,2)]+[(0,5.),(0,13.)]
    with Pool(2) as p:R=p.map(one,[(c,*v) for c in K for v in V],chunksize=1)
    O=[]
    for i,c in enumerate(K):
        r=R[5*i:5*i+5];e=[x for x in r if isinstance(x,str)]
        if e:print(c[0],e[0]);continue
        v=np.array(r);O.append((c,v.tolist()));m=v.max(0);f=lambda q:" ".join(f"{x:.2f}" for x in m[:,q]);print(f"{c[0]:26s}T{T} F"," ".join(f"{a:3.0f}-{b:<3.0f}" for a,b in zip(v[:,:,0].min(0),m[:,0])),"|eps",f(1),"|load",f(2),"|shake",f(3),"|move",f(4))
    json.dump(O,open(f"final{int(T)}.json","w"));print(time.time()-t)
