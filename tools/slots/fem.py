"""2D plane-stress model of a slot in plywood. The slotted plate is elastic (orthotropic), the tab is a layer that gives a little and then crushes.
All numbers of the wood are ASSUMED (literature range for birch plywood), not measured on the owner's sheet."""
import numpy as np, scipy.sparse as sp, scipy.sparse.linalg as sl
from shapely.geometry import Polygon, box
from shapely.ops import unary_union
import shapely
E1,E2,G,NU=10000.,5400.,700.,.06   # MPa in the plane of a birch plate: along / across the outer grain
ET=600.; CR=8.; MU=.4              # tab through its thickness: stiffness, crushing; friction wood on wood
H=.1
def ke(ex,ey,g,nu):
    nyx=nu*ey/ex; D=np.array([[ex,nu*ey,0],[nu*ey,ey,0],[0,0,g*(1-nu*nyx)]])/(1-nu*nyx); K=np.zeros((8,8)); a=1/np.sqrt(3)
    for r in(-a,a):
        for s in(-a,a):
            dx=np.array([-(1-s),(1-s),(1+s),-(1+s)])/4*2/H; dy=np.array([-(1-r),-(1+r),(1+r),(1-r)])/4*2/H; B=np.zeros((3,8)); B[0,::2]=dx;B[1,1::2]=dy;B[2,::2]=dy;B[2,1::2]=dx; K+=B.T@D@B*(H/2)**2
    return K
class Plate:
    """void = REAL opening (after the beam); lo/hi = wood below and above the slot; ends = wood beside it"""
    def __init__(s,void,L,T,tB,lo=2.4,hi=4.4,ends=6.,swap=False,open_=False):
        void=void.union(box(-L/2-ends-1,void.bounds[1],-L/2+.5,void.bounds[3])) if open_ else void; s.void=void;s.T=T;s.tB=tB;s.L=L; X0=-L/2-ends; Y0=-T/2-lo; nx=int(round((L+2*ends)/H)); ny=int(round((T+lo+hi)/H)); wood=box(X0,Y0,X0+nx*H,Y0+ny*H).difference(void)
        if wood.geom_type!="Polygon": wood=max(wood.geoms,key=lambda g:g.area)
        q=(np.arange(4)+.5)/4; xs=X0+(np.arange(nx)[:,None]+q).ravel()*H; ys=Y0+(np.arange(ny)[:,None]+q).ravel()*H; XX,YY=np.meshgrid(xs,ys); f=shapely.contains_xy(wood,XX,YY).reshape(ny,4,nx,4).mean((1,3)); s.f=f
        J,I=np.nonzero(f>.06); n=lambda i,j:j*(nx+1)+i; con=np.stack([n(I,J),n(I+1,J),n(I+1,J+1),n(I,J+1)],1); dof=np.stack([2*con,2*con+1],2).reshape(len(I),8)
        ex,ey,g,nu=[(E1,E2,G,NU),(E2,E1,G,NU*E2/E1),(2350.,2350.,3300.,.68)][int(swap)]; K0=ke(ex,ey,g,nu)*tB; dens=f[J,I]; V=(K0[None]*dens[:,None,None]).ravel(); N=2*(nx+1)*(ny+1); K=sp.coo_matrix((V,(np.repeat(dof,8,1).ravel(),np.tile(dof,(1,8)).ravel())),(N,N)).tocsc()
        used=np.zeros(N,bool);used[dof.ravel()]=1; fix=np.zeros(N,bool)
        for i in((nx,) if open_ else (0,nx)): 
            k=n(i,np.arange(ny+1)); fix[2*k]=fix[2*k+1]=1
        free=np.nonzero(used&~fix)[0]; s.inv=-np.ones(N,int); s.inv[free]=np.arange(len(free)); s.lu=sl.splu(K[free][:,free]+sp.eye(len(free))*1e-6); s.con=dof;s.IJ=(I,J);s.free=free;s.N=N;s.dens=dens;s.nx=nx;s.ny=ny
        # contacts: walls (y) and ends (x): dof, sign, distance from the middle, coordinate along
        s.w=[]
        def look(line,ax,at,rng,sg,c):
            for dj in(0,sg,2*sg,-sg):
                k=2*(n(at,rng+dj) if ax else n(rng+dj,at))+ax
                if 0<=k<N and s.inv[k]>=0: s.w.append((ax,sg,c[0]*sg,c[1],s.inv[k])); return
        for i in range(nx+1):
            x=X0+i*H
            if abs(x)>L/2-.12: continue
            g=shapely.intersection(void,shapely.LineString([(x,-T),(x,T)])); g=[k for k in getattr(g,"geoms",[g]) if k.length>0 and k.bounds[1]<0<k.bounds[3]]
            if g:
                for sg,y in((1,g[0].bounds[3]),(-1,g[0].bounds[1])): look(0,1,i,int(round((y-Y0)/H)),sg,(y,x))
        for j in range(0 if not open_ else 0,ny+1):
            y=Y0+j*H
            if abs(y)>T/2-.25: continue
            g=shapely.intersection(void,shapely.LineString([(-L,y),(L,y)])); g=[k for k in getattr(g,"geoms",[g]) if k.length>0 and k.bounds[0]<0<k.bounds[2]]
            if g:
                for sg,x in((1,g[0].bounds[2]),(-1,g[0].bounds[0])): look(0,0,j,int(round((x-X0)/H)),sg,(x,y))
        W=s.w; F=np.zeros((len(free),len(W)))
        for c,w in enumerate(W): F[w[4],c]=w[1]
        s.U=s.lu.solve(F); s.C=np.array([s.U[w[4]]*w[1] for w in W]); s.ax=np.array([w[0] for w in W]); s.sg=np.array([w[1] for w in W]); s.y=np.array([w[2] for w in W]); s.x=np.array([w[3] for w in W])
        s.M=np.stack([s.sg*(s.ax==1),s.sg*(s.ax==0),np.where(s.ax==1,s.sg*s.x,-s.sg*s.x)],1).astype(float)
    def solve(s,t,cap,mom=0.,start=None,side=0.):
        A=H*s.tB; n=len(s.y); kw=np.where(s.ax==1,ET/(t/2),E1/(s.L/2))*A; o=np.where(s.ax==1,t/2,s.L/2)-s.y; C=s.C+np.diag(1/kw); st=(o>0).astype(int) if start is None else start.copy(); M=s.M; reg=np.diag([1e-4,1e-4,1e-3]); best=None
        for it in range(80):
            a=np.nonzero(st==1)[0]; q=np.nonzero(st==2)[0]; pc=cap[q]; k=len(a)
            K=np.block([[C[np.ix_(a,a)],-M[a]],[M[a].T,reg]]); r=np.r_[o[a]-C[np.ix_(a,q)]@pc,np.array([side,0,mom])-M[q].T@pc]; z=np.linalg.solve(K,r); p=np.zeros(n);p[a]=z[:k];p[q]=pc; m=z[k:]; res=o+M@m-C@p
            bad=np.where((st==1)&(p<-1e-6),0,np.where((st==1)&(p>cap+1e-6),2,np.where((st==0)&(res>1e-7),1,np.where((st==2)&(res<-1e-7),1,-1)))); ix=np.nonzero(bad>=0)[0]
            if not len(ix): break
            if it>30: ix=ix[[np.argmax(np.where(st[ix]==1,np.maximum(-p[ix],p[ix]-cap[ix])*1e-3,abs(res[ix])))]]
            st[ix]=bad[ix]
        return p,m,np.maximum(res,0),st,it
    def press(s,t,shake=6.):
        """a tab of real thickness t. shake = turning moment (N mm) of a finger on the part: how far its end moves"""
        A=H*s.tB; n=len(s.y); cap=np.where(s.ax==1,CR*2.5,35.)*A
        for r in range(2):
            p,m,dent,st,it=s.solve(t,cap)
            for sg in(1,-1):
                ix=np.nonzero((s.sg==sg)&(s.ax==1))[0]; on=p[ix]>1e-3; k=0
                while k<len(ix):
                    if not on[k]:k+=1;continue
                    e=k
                    while e+1<len(ix) and on[e+1]:e+=1
                    cap[ix[k:e+1]]=CR*A*min(2.5,np.sqrt(1+3/((e-k+1)*H))); k=e+1
        p,m,dent,st,it=s.solve(t,cap); d=m[0]; dent=dent.max()
        w=[s.solve(t,cap,q,st)[1][2] for q in(shake,-shake)]; shk=min(abs(w[0]-w[1])/2*s.L/2,.5); turn=abs(m[2])*s.L/2
        u=np.zeros(s.N);u[s.free]=s.U@p; ue=u[s.con]; ex=((ue[:,2]+ue[:,4]-ue[:,0]-ue[:,6])/2/H); ey=((ue[:,5]+ue[:,7]-ue[:,1]-ue[:,3])/2/H)
        full=np.where(s.dens>.6,1.,0.); I,J=s.IJ; m=np.zeros((2,s.ny,s.nx)); wgt=np.zeros((s.ny,s.nx)); wgt[J,I]=full
        for c,v in enumerate((ex,ey)): m[c,J,I]=v*full
        from scipy.ndimage import uniform_filter as uf
        W=np.maximum(uf(wgt,3),1e-9); m=[uf(v,3)/W for v in m]; eps=np.where(wgt>0,np.maximum(np.abs(m[0]),np.abs(m[1])),0); s.eps=eps
        return dict(F=MU*p.sum(),eps=eps.max()*100,dent=dent,d=d,turn=turn,shake=shk,p=p,it=it)

    def strain(s,p):
        from scipy.ndimage import uniform_filter as uf
        u=np.zeros(s.N);u[s.free]=s.U@p; ue=u[s.con]; ex=((ue[:,2]+ue[:,4]-ue[:,0]-ue[:,6])/2/H); ey=((ue[:,5]+ue[:,7]-ue[:,1]-ue[:,3])/2/H)
        full=np.where(s.dens>.6,1.,0.); I,J=s.IJ; m=np.zeros((2,s.ny,s.nx)); w=np.zeros((s.ny,s.nx)); w[J,I]=full
        for c,v in enumerate((ex,ey)): m[c,J,I]=v*full
        W=np.maximum(uf(w,3),1e-9); m=[uf(v,3)/W for v in m]; s.eps=np.where(w>0,np.maximum(np.abs(m[0]),np.abs(m[1])),0); return s.eps.max()*100
    def bench(s,t,slit=.45,side=20.,mom=40.):
        """the whole bench for one thickness: hold, wobble, a push of `side` N each way and a turn of `mom` N mm. slit: the spring rests on the wood behind the slit, strain cannot grow further"""
        A=H*s.tB; r=s.press(t); n=len(s.y); cap=np.where(s.ax==1,CR*2.0,35.)*A; out=dict(F=r["F"],eps=r["eps"],dent=r["dent"],shake=r["shake"],load=0.,move=0.); st0=None
        def lim(p,e): d=np.abs((s.C@p)[s.ax==1]).max(); return e*min(1,slit/max(d,1e-6))
        out["eps"]=lim(r["p"],r["eps"]); p0,m0,_,st,_=s.solve(t,cap)
        for a,b in((side,0),(-side,0),(0,mom),(0,-mom)):
            p,m,dn,_,it=s.solve(t,cap,b,st,a); out["load"]=max(out["load"],lim(p,s.strain(p))); out["move"]=max(out["move"],min(abs(m[0]-m0[0])+abs(m[2]-m0[2])*s.L/2,9))
        return out
