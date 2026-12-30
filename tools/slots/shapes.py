"""20 slots. Every function gives the REAL opening for a tab L long and T thick (nominal). hard = half width where nothing springs."""
import numpy as np
from shapely.geometry import Polygon, LineString, Point, box
from shapely.ops import unary_union as U
from shapely import affinity as A
S=.35                                  # width of a slit in wood
def smooth(g,r=.3): return g.buffer(r).buffer(-2*r).buffer(r) if g else g      # every corner of the wood and of the opening gets a radius
def soft(v,out=.25,inn=.12):           # corners: wood that stands out r=out, inner corners r=inn
    v=v.buffer(-inn).buffer(inn); return v.buffer(out).buffer(-out)
def slot(L,lo,hi,end=.15,bow=.35): x=L/2+end; return U([box(-x,-lo,x,hi),A.scale(Point(-x,(hi-lo)/2).buffer(1,32),bow,(hi+lo)/2),A.scale(Point(x,(hi-lo)/2).buffer(1,32),bow,(hi+lo)/2)])
def bump(x,y,h,a,up):                  # a round low hill of wood: height h over the wall y, half length a (circle)
    r=(a*a+h*h)/2/h; c=y+(r-h if up else -(r-h)); return Point(x,c).buffer(r,128)
def path(pts,w=S): return LineString(pts).buffer(w/2,16)
def arc(cx,cy,r,a0,a1,n=16): t=np.radians(np.linspace(a0,a1,n)); return [(cx+r*np.cos(k),cy+r*np.sin(k)) for k in t]
R=.18                                  # reserve for thick plywood on the stiff parts of the slot
G=.20                                  # how far the springs stand in for thin plywood
def ref(L,T): h=T/2-.02; return slot(L,h,h)
def ribs(L,T,h=None): h=h or R+G; w=T/2+R/2; v=slot(L,w,w); q=L*.32; return v.difference(U([bump(-q,w,h/1,.55,True),bump(q,w,h,.55,True),bump(0,-w,h/4,.9,False)]).intersection(box(-L,-T*2,L,T*2)))
def wave(L,T,ph): 
    a=(R+G)/2/2; m=T/2+(R-G)/4; x=np.linspace(-L/2-.15,L/2+.15,120); k=2*np.pi*1.5/L; u=m+a*np.cos(k*x); d=-m+a*np.cos(k*x) if ph else -m-a*np.cos(k*x); return U([Polygon(list(zip(x,u))+list(zip(x[::-1],d[::-1]))),slot(L,m-a,m-a)])
def barrel(L,T): w=T/2+R/2; v=slot(L,w,w); return v.difference(U([bump(0,w,(R+G)/2,L*.42,True),bump(0,-w,(R+G)/2,L*.42,False)]))
def banana(L,T): x=np.linspace(-L/2-.15,L/2+.15,60); s=(R+G)*(1-(2*x/L)**2); w=T/2+R/2; return Polygon(list(zip(x,w-s+(R+G)/2))+list(zip(x[::-1],(-w-s+(R+G)/2)[::-1])))
def skew(L,T): return A.rotate(slot(L,T/2+R/2,T/2+R/2),np.degrees((R+G)/L),origin=(0,0))
def bridge(L,T,b=.9,both=False,hill=.9):
    w=T/2+R/2; g=R+G; v=slot(L,w,w); e=L/2+.4; o=[path([(-e,w+b+S/2),(e,w+b+S/2)])]; k=[bump(0,w,g if not both else g/2,hill,True)]
    if both: o.append(path([(-e,-w-b-S/2),(e,-w-b-S/2)])); k.append(bump(0,-w,g/2,hill,False))
    return U([v.difference(U(k)),*o])
def archb(L,T,b=.8):
    w=T/2+R/2; g=R+G; x=np.linspace(-L/2-.2,L/2+.2,60); y=w-g*np.cos(np.pi*x/L/1.05)**2; v=slot(L,w,w).difference(Polygon(list(zip(x,y))+[(L,T*2),(-L,T*2)]).buffer(0)); return U([v,path(list(zip(x,y+b+S/2)))])
def tongue(L,T,b=.9,l=None,tail=0,drop=.4,side=1,flip=False,hill=.8,g=None,taper=0,wide=0):
    """one long springy tongue: free at the left end of the slot, its root at the right (tail = the root goes on behind the end of the slot)"""
    g=g or R+G; w=T/2+R/2; x0=-L/2-.15; x1=L/2-.3+tail; n=20; xs=np.linspace(x0+.3,x1,n); mid=[(x,w+b*(1+taper*(x-x1)/(x1-x0))+S/2) for x in xs]
    v=slot(L,w,w); c=x0+hill+.35; v=v.difference(bump(c,w,g,hill,True)); s=[path([(x0-.05,w-.2),(x0-.05,w+b*(1-taper)*.6)]+mid),Point(mid[-1]).buffer(drop,24)]
    if tail>.3: s.append(path([(L/2-.1,w-S/2),(x1-.2,w-S/2)]))
    v=U([v,*s]); 
    if flip: v=A.scale(v,-1,1,origin=(0,0))
    if side<0: v=A.scale(v,1,-1,origin=(0,0))
    return v
def two(L,T,meet,b=.7):
    w=T/2+R/2; g=R+G; v=slot(L,w,w); o=[]; k=[]
    for s in(-1,1):
        tip=s*.35 if meet else s*(L/2+.1); root=s*(L/2+.3) if meet else s*.6; d=np.sign(root-tip); k.append(bump(tip+d*.95,w,g,.75,True)); o+= [path([(tip-d*.15,w-.25),(tip-d*.15,w+b*.6),(tip+d*.35,w+b+S/2),(root,w+b+S/2)]),Point(root,w+b+S/2).buffer(.35)]
    if meet: o=[*o,box(-.45,w-.3,.45,w+b)]
    return U([v.difference(U(k)),*o])
def cross(L,T,b=.9): 
    w=T/2+R/2; g=(R+G)/2; v=slot(L,w,w); a=tongue(L,T,b,g=g); c=A.rotate(a,180,origin=(0,0)); return v.difference(v.difference(a).union(v.difference(c))).union(a.difference(v)).union(c.difference(v))
def fold(L,T,b=.75):
    """a spring folded in two: the tongue turns back over itself"""
    w=T/2+R/2; g=R+G; v=slot(L,w,w).difference(bump(-L/2+.9,w,g,.8,True)); y1=w+b+S/2; y2=y1+b+S; e=L/2-.2; return U([v,path([(-L/2-.2,w-.2),(-L/2-.2,w+b*.6),(-L/2+.3,y1),(e-b,y1)]),Point(e-b,y1).buffer(.25),path([(e+.15,w-.2),(e+.35,y1),(e+.1,y2-.15),(e-.6,y2),(-L/2+.6,y2)]),Point(-L/2+.6,y2).buffer(.3)])
def pores(L,T,r=.62):
    w=T/2+R/2; g=R+G; v=slot(L,w,w); n=max(2,int(L/2.4)); xs=np.linspace(-L/2+.8,L/2-.8,n); mids=(xs[1:]+xs[:-1])/2; return U([v.difference(U([bump(x,w,g,.6,True) for x in xs])),*[Point(x,w+.65+r).buffer(r,32) for x in xs]])
def eye(L,T,b=.75,n=1):
    w=T/2+R/2; g=R+G; v=slot(L,w,w); W=L/n; xs=[0] if n==1 else [-L/4,L/4]; return U([v.difference(U([bump(x,w,g,W*.3,True) for x in xs])),*[A.scale(Point(0,0).buffer(1,48),W*.5,.75).buffer(0) if False else A.translate(A.scale(Point(0,0).buffer(1,48),W*.5,.75),x,w+b+.75) for x in xs]])
def tri(L,T,b=.9): 
    v=tongue(L,T,b,l=None,hill=.8,g=R+G); w=T/2+R/2; return v.difference(U([bump(-L*.4,-w,.06,.7,False),bump(L*.4,-w,.06,.7,False)]))
def mid(L,T,b=.9,tail=2.):
    """tongue with its hill in the middle of the slot: root far behind the end, tip past the middle"""
    w=T/2+R/2; g=R+G; v=slot(L,w,w).difference(bump(-.3,w,g,1.0,True)); x0=-L/2-.15; x1=L/2-.3+tail; return U([v,path([(x0-.05,w-.2),(x0-.05,w+b*.6),(x0+.4,w+b+S/2),(x1,w+b+S/2)]),Point(x1,w+b+S/2).buffer(.4,24),path([(L/2-.1,w-S/2),(x1-.2,w-S/2)])])
def curl(L,T,b=.85):
    """the tongue goes round the end of the slot like a snail: long spring on a short slot"""
    w=T/2+R/2; g=R+G; v=slot(L,w,w).difference(bump(-L/2+1.0,w,g,.8,True)); x0=-L/2-.15; e=L/2+.15; ro=w+b+S/2; ri=w; cx=e-.2
    outer=[(x0-.05,w-.2),(x0-.05,w+b*.6),(x0+.4,ro)]+[(cx,ro)]+arc(cx,0,ro,88,-5,20); inner=[(e-.3,w-S/2)]+arc(cx,0,ri-S/2,85,-5,20); core=[p for p in inner]
    return U([v,path(outer),Point(outer[-1]).buffer(.4,24)])
def ends(L,T,b=.8,g=.12):
    """holds the tab by its LENGTH (cut by the laser, so it does not depend on the plywood): a springy tongue at each end, the walls only guide"""
    w=T/2+R/2; x=L/2+.12; v=soft(box(-x,-w,x,w)); o=[]
    for k in(1,-1): v=v.difference(Point(k*(x-.12-g+1.4),k*(w-1.0)).buffer(1.4,64)); o.append(path([(k*(x-.2),k*(w+.02)),(k*(x+b*.6),k*(w+.02)),(k*(x+b+S/2),k*(w-.5)),(k*(x+b+S/2),-k*(w-.1))])); o.append(Point(k*(x+b+S/2),-k*(w-.1)).buffer(.33))
    return U([v,*o])
SH=[("0","Прямая, как сейчас",ref),
("1","Три рёбрышка",lambda L,T:ribs(L,T)),("2","Волна змейкой",lambda L,T:wave(L,T,True)),("3","Волна навстречу",lambda L,T:wave(L,T,False)),("4","Бочка",barrel),("5","Банан",banana),("6","Перекос",skew),
("7","Мостик",lambda L,T:bridge(L,T)),("8","Два мостика",lambda L,T:bridge(L,T,both=True)),("9","Мостик-дуга",archb),("10","Глазок",lambda L,T:eye(L,T)),("11","Два глазка",lambda L,T:eye(L,T,n=2)),("12","Поры",pores),
("13","Усы внутрь",lambda L,T:two(L,T,True)),("14","Усы наружу",lambda L,T:two(L,T,False)),("15","Язычок",lambda L,T:tongue(L,T)),("16","Язычки крест-накрест",cross),("17","Язычок с хвостиком",lambda L,T:tongue(L,T,tail=2.5)),("18","Торцевые пружинки",ends),("19","Язычок-складка",fold),("20","Средний язычок",mid)]
