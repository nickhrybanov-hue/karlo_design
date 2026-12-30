"""second round: long springs. All openings are REAL (after the beam); walls stand R/2 off for thick wood, hills reach G/2.. in for thin wood"""
import shapes as s, numpy as np
from shapes import *
import shapes
SL=.38
def path(pts,w=None): return LineString(pts).buffer((w or SL)/2,16)
S=SL
def hill(x,w,g,a,up=True): 
    # smooth hill (cosine), no sharp foot
    t=np.linspace(-1,1,41); y=g*(1+np.cos(np.pi*t))/2; k=1 if up else -1; return Polygon([(x+a*q,k*(w-h)) for q,h in zip(t,y)]+[(x+a,k*(w+.3)),(x-a,k*(w+.3))]).buffer(0)
def hammock(L,T,b=.9,tail=2.,hills=2,drop=.38,n=1.3,low=.35,both=False,R=.15,G=.15):
    """the wall hangs on two long ends: thin tails go on behind both ends of the slot, one slit behind. hills = 1 middle, 2 = no rocking"""
    w=T/2+R/2; g=(R+G)/(2 if both else 1); v=slot(L,w,w); H=[(0,min(L*.3,2.2))] if hills==1 else [(-L*.24,min(L*.2,n)),(L*.24,min(L*.2,n))]; o=[]; e=L/2+tail
    for k in((1,-1) if both else(1,)):
        v=v.difference(U([hill(x,w,g,a,k>0) for x,a in H])); y=k*(w+b+S/2); o+= [path([(-e,y),(e,y)]),Point(-e,y+k*(drop-S/2)*.0).buffer(drop),Point(e,y).buffer(drop)]
        if tail>.35: o+= [path([(-e+.25,k*(w-S/2)),(-L/2+.1,k*(w-S/2))]),path([(L/2-.1,k*(w-S/2)),(e-.25,k*(w-S/2))])]
    return U([v,*o])
def wing(L,T,b=1.1,tail=3.,at=0.,R=.15,G=.15,drop=.42,a=1.6):
    """one long tongue, hill where the tab is held best (at = place along the slot), root far behind the end"""
    w=T/2+R/2; g=R+G; a=min(a,L*.35); v=slot(L,w,w).difference(hill(at,w,g,a)); x0=-L/2-.15; x1=L/2-.2+tail; y=w+b+S/2
    o=[path([(x0-.05,w-.25),(x0-.05,w+b*.35)]+arc(x0+.6,w+b*.5+.05,.65,180,90,8)[1:]+[(x0+.9,y),(x1,y)]),Point(x1,y).buffer(drop)]
    if tail>.35:o.append(path([(L/2-.1,w-S/2),(x1-.3,w-S/2)]))
    return U([v,*o])
def ribs(L,T,h=.3,a=.45,n=3,R=.15,G=.12):
    """hills that dent the tab a little: no slits at all, for the narrowest places. two on one side, one opposite"""
    w=T/2+R/2; v=slot(L,w,w); q=L*.3; g=R+G; return v.difference(U([hill(-q,w,g*.62,a*1.4),hill(q,w,g*.62,a*1.4),hill(0,w,g*.38,a*2,False)]))
def pinch(L,T,b=.9,tail=1.5,R=.15,G=.15):  # hammock with one hill and ribs opposite
    v=hammock(L,T,b,tail,1,R=R,G=G); w=T/2+R/2; return v
def cshape(L,T,b=.8,R=.15,G=.15,h=1.7):
    """arch: the slit behind the wall is an arc, thick ends and thin middle change places: even bending"""
    w=T/2+R/2; e=L/2+.5; x=np.linspace(-e,e,60); y=w+b*(.62+.38*np.abs(np.cos(np.pi*x/e/2*2)))+S/2; return U([slot(L,w,w).difference(hill(0,w,R+G,min(2.2,L*.3))),path(list(zip(x,y))),Point(-e,y[0]).buffer(.35),Point(e,y[-1]).buffer(.35)])

def nubs(L,T,r=.35,h=.32,n=2,opp=1,R=.16,G=.14,spread=.32):
    """small round nubs that dent the tab: force is limited by their narrow tips. opp = nubs on the other wall"""
    w=T/2+R/2; g=R+G; v=slot(L,w,w); q=L*spread; a=[-q,q] if n==2 else [-q,0,q]; c=[0] if opp==1 else [-q*.5,q*.5] if opp==2 else []
    def nub(x,up,g): 
        k=1 if up else -1; b=Point(x,k*(w-g+r)).buffer(r,32); foot=box(x-r,min(k*(w-g+r),k*(w+.3)),x+r,max(k*(w-g+r),k*(w+.3))); return U([b,foot])
    s=.5 if c else 1.; k=U([nub(x,True,g*s) for x in a]+[nub(x,False,g*s) for x in c]); return v.difference(k).buffer(.0)
