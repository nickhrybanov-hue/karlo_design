"""random joints: wood, grain, thickness, friction; the slots that are in the files now (ply ± .1) against the straight slot"""
import json,sys,time;from multiprocessing import Pool;from eng import *
def one(a):
    nm,T,m,sd,n=a;fam.SL=shapes.S;R=.1+.012*T;L=3*T;r=np.random.default_rng(sd);O=[];B=MAT[m]
    v=shapes.slot(L,T/2-.025,T/2-.025) if nm=="old" else fam.nubs(L,T,r=.35+.025*T,R=R,G=.22) if nm=="three" else fam.nubs(L,T,r=.25,R=R,G=.14,opp=0,spread=.42)
    g=sd%3;P=Plate(soft(v,.2,.1),L,T,1.8 if nm=="two" else 3.,4.8,4.,g,False,None,None);P.material(m);C0=P.C.copy();CT=P.tab().copy()
    for i in range(n):
        s=np.exp(r.normal(0,.13));P.C=C0/s;P.Ct=CT/s;P.CR=B["CR"]*np.exp(r.normal(0,.28));mu=r.uniform(.2,.5);st=np.clip(r.normal(1,.16),.5,1.6)/.75;x=r.uniform(-.1,.1);o=P.state(T+x,mu,loads=False);O.append((x,mu,o["F"],o["dry"],o["use"]/st,o["wet"]/st))
    return nm,T,m,O
if __name__=="__main__":
    t=time.time();n=int(sys.argv[1]);J=[(nm,3.,m,sd,n) for nm in("three","old","two") for m in("birch","linden") for sd in range(6)];out=open("mc2.jsonl","w")
    with Pool(4) as p:
        for r in p.imap_unordered(one,J):print(json.dumps(r,default=float),file=out,flush=True)
    print("done",time.time()-t)
