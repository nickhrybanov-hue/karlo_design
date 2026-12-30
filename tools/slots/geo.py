import json;from eng import *
TS=[1.8,2.,2.5,3.,4.,5.,6.,8.,9.,10.,12.,15.,16.];O={}
for T in TS:
    for k in range(7):
        v,L,lo,hi,e,op,sl_,q=form(k,T);v=soft(v,.2,.1)
        if op:v=v.union(box(-L/2-e-1,v.bounds[1],-L/2+.5,v.bounds[3]))
        v=v.simplify(.006);O[f"{k}_{T:g}"]=dict(L=round(L,2),lo=round(lo,2),hi=round(hi,2),e=round(e,2),op=int(op),sl=round(sl_,3) if sl_ else 0,p=[[round(c,2) for xy in list(g.exterior.coords)[:-1] for c in xy] for g in getattr(v,"geoms",[v])])
json.dump(O,open("geo.json","w"),separators=(",",":"));print(len(open("geo.json").read()))
