import sys;from multiprocessing import Pool;from eng import *
d=.1
def one(a):
    n,T,G,r,L,lo,m=a;fam.SL=shapes.S;R=d+.012*T
    if n=="old":v=shapes.slot(L,T/2-.025,T/2-.025)
    else:v=fam.nubs(L,T,r=r,R=R,G=G,opp=1 if n=="3" else 0)
    P=Plate(soft(v,.2,.1),L,T,lo,max(4,1.6*T),4.,2,False,None,None);P.material(m);o=[P.state(T+x*d,.3,loads=False) for x in(-1,0,1)]
    return a,o
if __name__=="__main__":
    J=[("3",T,G,.35+.025*T,3*T,3.,"birch") for T in(2.,3.,4.) for G in(.16,.22,.28)]+[("old",3.,0,0,9.,3.,"birch"),("old",3.,0,0,9.,1.6,"birch"),("3",3.,.22,.425,9.,1.6,"birch"),("1",3.,.22,.425,9.,1.6,"birch"),("3",3.,.22,.425,6.,3.,"birch"),("3",3.,.22,.425,9.,3.,"linden")]
    with Pool(4) as p:
        for a,o in p.imap(one,J):print(*a[:2],"G",a[2],"L",a[4],"edge",a[5],a[6][0],"| N",*["%.0f"%x["N"] for x in o],"| use",*["%.2f"%x["use"] for x in o],"| wet %.2f"%o[2]["wet"],"dent %.2f"%o[2]["dent"],flush=True)
