import sys,json,time;from multiprocessing import Pool;from eng import *
TS=[1.8,2.,2.5,3.,4.,5.,6.,8.,9.,10.,12.,15.,16.];XS=(-1,-.5,0,.5,1)
def one(a):
    k,T,g=a
    try:
        P,q=plate(k,T,g);R={}
        for m in("birch","linden"):P.material(m);R[m]=[{n:float(v) for n,v in P.state(T+x*DL(T)).items()} for x in XS]
        return dict(k=k,T=T,g=g,L=P.L,q={n:float(v) for n,v in q.items()},R=R)
    except Exception as e:return dict(k=k,T=T,g=g,err=repr(e))
if __name__=="__main__":
    t=time.time();J=[(k,T,g) for T in TS for k in range(7) for g in(0,1,2)];J.sort(key=lambda a:a[1]);out=open("main.jsonl","w")
    with Pool(4) as p:
        for r in p.imap_unordered(one,J,chunksize=1):print(json.dumps(r),file=out,flush=True)
    print("done",time.time()-t)
