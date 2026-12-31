import sys;from multiprocessing import Pool;from eng import *
d=.1
def one(a):
    nm,T,q,L,lo,hi,op,m=a;fam.SL=shapes.S;R=d+.012*T
    v=fam.nubs(L,T,R=R,**q);P=Plate(soft(v,.2,.1),L,T,lo,hi,4.,2,op,None,None);P.material(m);return a,[P.state(T+x*d,.3,loads=False) for x in(-1,0,1)]
if __name__=="__main__":
    b="birch";r=.425
    J=[("five",3.,dict(n=3,opp=2,r=r,G=.2),16.,5.,6.,False,b),("five",3.,dict(n=3,opp=2,r=r,G=.2),30.,5.,6.,False,b),("five",3.,dict(n=3,opp=2,r=r,G=.2,spread=.4),30.,5.,6.,False,b),
    ("two-thin",3.,dict(opp=0,r=.25,G=.12,spread=.42),9.,1.6,1.8,False,b),("two-thin",3.,dict(opp=0,r=.25,G=.12,spread=.42),9.,2.2,2.4,False,b),
    ("open",3.,dict(r=.34,G=.18,spread=.2),9.,7.,7.,True,b),("open",3.,dict(r=.34,G=.18,spread=.2),15.,7.,7.,True,b),("open",3.,dict(r=.34,G=.18,spread=.2),15.,12.,12.,True,b),
    ("three4",4.,dict(r=.45,G=.18),12.,4.,6.,False,b),("light",3.,dict(r=.32,G=.14),9.,3.,5.,False,b),("light",2.,dict(r=.3,G=.14),6.,2.,4.,False,b),("edge20",3.,dict(opp=0,r=.25,G=.14,spread=.42),24.,3.,5.,False,b)]
    with Pool(4) as p:
        for a,o in p.imap(one,J):print(a[0],a[1],a[2]["G"],"L",a[3],"edge",a[4],"| N",*["%.0f"%x["N"] for x in o],"| use",*["%.2f"%x["use"] for x in o],"| wet %.2f"%o[2]["wet"],flush=True)
