import os;os.environ["OPENBLAS_NUM_THREADS"]="1"
import json,numpy as np
from multiprocessing import Pool
from fem import Plate;from shapes import *
D=[-.15,-.075,0,.075,.15]
def one(a):
    i,sw=a;P=Plate(soft(SH[i][2](8.6,3.),.2,.1),8.6,3.,3.,lo=3.4,hi=5.,ends=6,swap=sw);return [[x[k] for k in("F","eps","load","shake","move","dent")] for x in (P.bench(3+d,slit=.35 if i>=7 else 9) for d in D)]
if __name__=="__main__":
    J=[(i,s) for i in range(len(SH)) for s in(0,1,2)]
    with Pool(4) as p:R=p.map(one,J,chunksize=1)
    O={}
    for i in range(len(SH)):
        v=np.array(R[3*i:3*i+3]);m=v.max(0);n=v.min(0);O[SH[i][0]]=v.tolist();f=lambda q:" ".join(f"{x:.2f}" for x in m[:,q]);print(SH[i][0],SH[i][1],"F"," ".join(f"{a:.0f}-{b:.0f}" for a,b in zip(n[:,0],m[:,0])),"|eps",f(1),"|load",f(2),"|shake",f(3))
    json.dump(O,open("all20.json","w"))
