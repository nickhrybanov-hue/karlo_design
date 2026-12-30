"""trial plate: 7 slots x 3 rows (made for plywood -0.1 / nominal / +0.1) and one tab piece for every column. All curves are REAL shapes; the beam (0.15) is taken off at the end."""
import sys,ezdxf,numpy as np,fam
from shapes import soft,slot
from shapely.geometry import box,Polygon
from shapely import affinity as A
from shapely.ops import unary_union as U
from matplotlib.textpath import TextPath
from matplotlib.font_manager import FontProperties as FP
K=.15
from std import *
STD={0:("как сейчас",8.6,lambda T:slot(8.6,T/2-.02,T/2-.02)),1:("три бугорка",10.,lambda T:fam.nubs(10.,T,**FULL)),2:("лёгкие бугорки",8.6,lambda T:fam.nubs(8.6,T,**LIGHT)),3:("бугорки с одной стороны",4.7,lambda T:fam.nubs(4.7,T,**ONE)),4:("открытая прорезь",9.,lambda T:U([fam.nubs(9.,T,**OPEN),box(-7,-T/2-.075,-4,T/2+.075)])),5:("пять бугорков",16.,lambda T:fam.nubs(16.,T,**LONG)),6:("гамак",8.6,lambda T:fam.hammock(8.6,T,**HAM))}
def real(i,T): return soft(STD[i][2](T),.2,.1)
def text(s,x,y,h): 
    p=TextPath((0,0),s,size=h*1.38,prop=FP(family="DejaVu Sans"));o=[q for q in p.to_polygons() if len(q)>3];b=np.vstack(o);c=(b.min(0)+b.max(0))/2;return [[(a-c[0]+x,d-c[1]+y) for a,d in q] for q in o]
def make(T):
    X={4:4.35,3:15.5,0:27,2:41,1:56,5:74.5,6:97.5};W=112;rows=[("A",-.1,43),("B",0,27),("C",.1,11)];Hh=52
    P=box(0,0,W,Hh).buffer(-2).buffer(2);cuts=[];eng=[]
    for n,d,y in rows:
        for i,x in X.items():
            v=A.translate(real(i,T+d),x,y-(0 if i<6 else 0))
            if i==4: P=P.difference(v)
            else: cuts+=list(getattr(v,"geoms",[v]))
            if i==3: cuts.append(A.translate(box(-2.6,-1.4,2.6,1.4).buffer(.6),x,y-T/2-.075-2.4-2.0))
            eng+=text(f"{n}{i}",x+(1.5 if i==4 else 0),y+T/2+(3.4 if i==6 else 2.6),2.2)
    P=P.buffer(-.5).buffer(1.).buffer(-.5)
    out=[P];x=0
    for i in range(7):
        L=STD[i][1];w=max(L+5,13);h=15
        if i==4: g=box(0,0,13,h+T).buffer(-1).buffer(1)
        else:
            tab=box(w/2-L/2,-2,w/2+L/2,h+T+.3);tab=tab.buffer(-1.).buffer(1.);g=U([box(0,0,w,h).buffer(-1).buffer(1),tab.intersection(box(0,0,99,99))]);g=g.buffer(.25).buffer(-.5).buffer(.25)
        out.append(A.translate(g,x,Hh+4));eng+=text(str(i),x+w/2,Hh+4+7,4);x+=w+3
    return P,out,cuts,eng
def dxf(T,fn):
    P,out,cuts,eng=make(T);d=ezdxf.new("R2010");d.units=4;m=d.modelspace()
    for n,c in(("CUT_OUTER",1),("CUT_INNER",7),("ENGRAVE",3)): d.layers.add(n,color=c)
    add=lambda q,l:m.add_lwpolyline([(round(a,3),round(b,3)) for a,b in list(q)[:-1]],close=True,dxfattribs={"layer":l,"color":{"CUT_OUTER":1,"CUT_INNER":7,"ENGRAVE":3}[l]})
    for q in eng: add(list(q)+[q[0]] if q[0]!=q[-1] else q,"ENGRAVE")
    n=0
    for c in cuts: 
        for g in [c.buffer(-K/2).simplify(.004)]:
            assert g.geom_type=="Polygon" and not g.interiors,g.geom_type; add(g.exterior.coords,"CUT_INNER");n+=1
    for o in out: g=o.buffer(K/2).simplify(.004);assert g.geom_type=="Polygon" and not g.interiors;add(g.exterior.coords,"CUT_OUTER")
    d.saveas(fn);b=U(out).bounds;mn=min(cuts[a].distance(cuts[b]) for a in range(len(cuts)) for b in range(a));e=min(c.distance(P.exterior) for c in cuts);print(fn,"size",[round(q,1) for q in(b[2]-b[0],b[3]-b[1])],"inner",n,"min wood between cuts",round(mn,2),"to edge",round(e,2))
if __name__=="__main__":
    for T in(3.,2.): dxf(T,f"karlo-proba-pazov-{int(T)}mm.dxf")
    import matplotlib;matplotlib.use("Agg");import matplotlib.pyplot as plt
    f,a=plt.subplots(figsize=(16,11))
    for e in ezdxf.readfile("karlo-proba-pazov-3mm.dxf").modelspace():
        q=np.array([(p[0],p[1]) for p in e]);q=np.vstack([q,q[:1]]);a.plot(*q.T,color={1:"r",7:"k",3:"g"}[e.dxf.color],lw=1)
    a.set_aspect("equal");plt.tight_layout();plt.savefig("trial.png",dpi=70)
