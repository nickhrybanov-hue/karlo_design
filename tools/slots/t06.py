import sys;from multiprocessing import Pool;from eng import *
d=.1
def one(a):
    nm,T,q,L,lo,hi,op,m=a;fam.SL=shapes.S;R=d+.012*T
    v=fam.nubs(L,T,R=R,**q);P=Plate(soft(v,.2,.1),L,T,lo,hi,4.,2,op,None,None);P.material(m);return a,[P.state(T+x*d,.3,loads=False) for x in(-1,0,1)]
if __name__=="__main__":
    b="birch"
    J=[("one",T,dict(opp=0,r=r,G=G,spread=0),9.,2.5,3.,False,m) for T,r,G,m in((2.,.25,.13,b),(3.,.25,.13,b),(2.,.3,.13,b),(3.,.3,.13,b),(2.,.3,.13,"linden"),(3.,.25,.16,b),(2.,.25,.16,b))]
    with Pool(4) as p:
        for a,o in p.imap(one,J):print(a[0],a[1],a[2],"L",a[3],"edge",a[4],"| N",*["%.0f"%x["N"] for x in o],"| use",*["%.2f"%x["use"] for x in o],"| wet %.2f"%o[2]["wet"],'dent %.2f'%o[2]['dent'],a[7],flush=True)
