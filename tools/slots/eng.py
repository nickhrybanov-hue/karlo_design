"""v2 engine. 2D plane stress orthotropic FEM + unilateral contact + crushing tab (Winkler layer), any thickness, two materials.
Strengths are characteristic (5 %) values, design = kmod*f/1.2 (EC5). Local stress averaged over 1 mm (average stress criterion)."""
import numpy as np, scipy.sparse as sp, scipy.sparse.linalg as sl, shapely
from shapely.geometry import box
from scipy.ndimage import uniform_filter as uf
import fam, shapes
from shapes import soft
MAT={"birch":dict(kE=1.,ET=674.,CR=6.8,ft0=39.,ft90=29.,fc0=27.,fc90=20.,fv=9.5,fm=40.),"linden":dict(kE=.75,ET=330.,CR=3.0,ft0=21.,ft90=16.,fc0=15.,fc90=11.,fv=5.2,fm=22.)}
E1,E2,G12,NU=10000.,7000.,620.,.05; GM=1.2; KM=dict(P=.6,L=.7,M=.8,S=.9,I=1.1)
GT=300.
DL=lambda T:.1+.016*T              # half range of the thickness the tab may have (sheet, beam, moisture)
def grain(g):
    if g!=2: a,b,n=(E1,E2,NU) if g==0 else (E2,E1,NU*E2/E1); return a,b,G12,n
    a=1/(.25*(1/E1+1/E2-2*NU/E1+1/G12)); n=-a*.25*(1/E1+1/E2-2*NU/E1-1/G12); g=1/(1/E1+1/E2+2*NU/E1); return a,a,g,n
def ke(ex,ey,g,nu,H,full=False,Hy=None):
    Hy=Hy or H
    nyx=nu*ey/ex; D=np.array([[ex,nu*ey,0],[nu*ey,ey,0],[0,0,g*(1-nu*nyx)]])/(1-nu*nyx)
    if full:return D
    K=np.zeros((8,8)); a=1/np.sqrt(3)
    for r in(-a,a):
        for s in(-a,a):
            dx=np.array([-(1-s),(1-s),(1+s),-(1+s)])/2/H; dy=np.array([-(1-r),-(1+r),(1+r),(1-r)])/2/Hy; B=np.zeros((3,8)); B[0,::2]=dx;B[1,1::2]=dy;B[2,::2]=dy;B[2,1::2]=dx; K+=B.T@D@B*H*Hy/4
    return K
class Plate:
    def __init__(s,void,L,T,lo,hi,ends,g=0,open_=False,H=None,slit=None):
        H=s.H=H or max(.1,round(T/60,3)); s.T=T;s.L=L;s.g=g;s.slit=slit
        if open_: void=void.union(box(-L/2-ends-1,void.bounds[1],-L/2+.5,void.bounds[3]))
        s.void=void; X0=s.X0=-L/2-ends;Y0=s.Y0=-T/2-lo;nx=s.nx=int(round((L+2*ends)/H));ny=s.ny=int(round((T+lo+hi)/H)); wood=box(X0,Y0,X0+nx*H,Y0+ny*H).difference(void)
        if wood.geom_type!="Polygon":wood=max(wood.geoms,key=lambda q:q.area)
        q=(np.arange(4)+.5)/4;xs=X0+(np.arange(nx)[:,None]+q).ravel()*H;ys=Y0+(np.arange(ny)[:,None]+q).ravel()*H;XX,YY=np.meshgrid(xs,ys);f=s.f=shapely.contains_xy(wood,XX,YY).reshape(ny,4,nx,4).mean((1,3))
        J,I=np.nonzero(f>.06);n=lambda i,j:j*(nx+1)+i;con=np.stack([n(I,J),n(I+1,J),n(I+1,J+1),n(I,J+1)],1);dof=np.stack([2*con,2*con+1],2).reshape(len(I),8);c=grain(g);s.D=ke(*c,H,True);K0=ke(*c,H)*T;V=(K0[None]*f[J,I][:,None,None]).ravel();N=s.N=2*(nx+1)*(ny+1);K=sp.coo_matrix((V,(np.repeat(dof,8,1).ravel(),np.tile(dof,(1,8)).ravel())),(N,N)).tocsc()
        used=np.zeros(N,bool);used[dof.ravel()]=1;fix=np.zeros(N,bool)
        for i in((nx,) if open_ else(0,nx)):k=n(i,np.arange(ny+1));fix[2*k]=fix[2*k+1]=1
        free=s.free=np.nonzero(used&~fix)[0];s.inv=-np.ones(N,int);s.inv[free]=np.arange(len(free));s.lu=sl.splu(K[free][:,free]+sp.eye(len(free))*1e-6);s.con=dof;s.IJ=(I,J);W=[]
        def look(ax,at,r,sg,c):
            for dj in(0,sg,2*sg,-sg):
                k=2*(n(at,r+dj) if ax else n(r+dj,at))+ax
                if 0<=k<N and s.inv[k]>=0:W.append((ax,sg,c[0]*sg,c[1],s.inv[k]));return
        for i in range(nx+1):
            x=X0+i*H
            if abs(x)>L/2-.12:continue
            g_=shapely.intersection(void,shapely.LineString([(x,-2*T),(x,2*T)]));g_=[k for k in getattr(g_,"geoms",[g_]) if k.length>0 and k.bounds[1]<0<k.bounds[3]]
            if g_:
                for sg,y in((1,g_[0].bounds[3]),(-1,g_[0].bounds[1])):look(1,i,int(round((y-Y0)/H)),sg,(y,x))
        for j in range(ny+1):
            y=Y0+j*H
            if abs(y)>T/2-(.2+2.4*DL(T)):continue
            g_=shapely.intersection(void,shapely.LineString([(-2*L,y),(2*L,y)]));g_=[k for k in getattr(g_,"geoms",[g_]) if k.length>0 and k.bounds[0]<0<k.bounds[2]]
            if g_:
                for sg,x in((1,g_[0].bounds[2]),(-1,g_[0].bounds[0])):look(0,j,int(round((x-X0)/H)),sg,(x,y))
        m=len(W);kk=np.array([w[4] for w in W]);sg=np.array([w[1] for w in W]);C=np.zeros((m,m))
        for a in range(0,m,48):
            F=np.zeros((len(free),min(48,m-a)));F[kk[a:a+48],np.arange(F.shape[1])]=sg[a:a+48];C[:,a:a+48]=s.lu.solve(F)[kk]*sg[:,None]
        s.C0=C;s.kk=kk;s.ax=np.array([w[0] for w in W]);s.sg=sg;s.y=np.array([w[2] for w in W]);s.x=np.array([w[3] for w in W]);s.M=np.stack([sg*(s.ax==1),sg*(s.ax==0),np.where(s.ax==1,sg*s.x,-sg*s.x)],1).astype(float)
    def material(s,name=None,kE=None,ET=None,CR=None):
        m=MAT[name or "birch"];s.kE=kE or m["kE"];s.ET=ET or m["ET"];s.CR=CR or m["CR"];s.m=m;s.C=s.C0/s.kE;return s
    def tab(s):
        """flexibility of the tab as a real orthotropic body (held in a statically determinate way: no false reactions)"""
        key=(s.kE,s.ET)
        if getattr(s,"tk",None)==key:return s.Ct
        H=s.H;i0=int(round((-s.L/2-s.X0)/H));i1=int(round((s.L/2-s.X0)/H));nx=i1-i0;ny=max(8,int(round(s.T/H)));ny+=ny%2;Hy=s.T/ny;n=lambda i,j:j*(nx+1)+i;I,J=np.meshgrid(np.arange(nx),np.arange(ny));I,J=I.ravel(),J.ravel();con=np.stack([n(I,J),n(I+1,J),n(I+1,J+1),n(I,J+1)],1);dof=np.stack([2*con,2*con+1],2).reshape(len(I),8);K0=ke(E1*s.kE,s.ET,GT*s.kE,.05,H,Hy=Hy)*s.T;N=2*(nx+1)*(ny+1);K=sp.coo_matrix((np.tile(K0.ravel(),len(I)),(np.repeat(dof,8,1).ravel(),np.tile(dof,(1,8)).ravel())),(N,N)).tocsc()
        c=n(nx//2,ny//2);fx=[2*c,2*c+1,2*n(nx//2+nx//4,ny//2)+1];free=np.setdiff1d(np.arange(N),fx);inv=-np.ones(N,int);inv[free]=np.arange(len(free));lu=sl.splu(K[free][:,free]);kk=[]
        for a,g,x in zip(s.ax,s.sg,s.x):
            if a==1:kk.append(2*n(min(max(int(round((x-s.X0)/H))-i0,0),nx),ny if g>0 else 0)+1)
            else:kk.append(2*n(nx if g>0 else 0,min(max(int(round((x+s.T/2)/Hy)),0),ny)))
        kk=inv[np.array(kk)];m=len(kk);C=np.zeros((m,m))
        for a in range(0,m,48):
            F=np.zeros((len(free),min(48,m-a)));F[kk[a:a+48],np.arange(F.shape[1])]=s.sg[a:a+48];C[:,a:a+48]=lu.solve(F)[kk]*s.sg[:,None]
        s.tk=key;s.Ct=(C+C.T)/2;return s.Ct
    def solve(s,t,cap,side=0.,mom=0.,start=None,gap=0.):
        A=s.H*s.T;n=len(s.y);o=np.where(s.ax==1,t/2,s.L/2)-s.y-gap;C=s.C+s.tab();st=(o>0).astype(int) if start is None else start.copy();M=s.M;reg=np.diag([1e-4,1e-4,1e-3])
        for it in range(60):
            a=np.nonzero(st==1)[0];q=np.nonzero(st==2)[0];pc=cap[q];k=len(a);z=np.linalg.solve(np.block([[C[np.ix_(a,a)],-M[a]],[M[a].T,reg]]),np.r_[o[a]-C[np.ix_(a,q)]@pc,np.array([side,0,mom])-M[q].T@pc]);p=np.zeros(n);p[a]=z[:k];p[q]=pc;m=z[k:];res=o+M@m-C@p
            bad=np.where((st==1)&(p<-1e-6),0,np.where((st==1)&(p>cap+1e-6),2,np.where((st==0)&(res>1e-7),1,np.where((st==2)&(res<-1e-7),1,-1))));ix=np.nonzero(bad>=0)[0]
            if not len(ix):break
            if it==59:return s.exact(C,o,M,reg,cap,np.array([side,0,mom]))
            if it>30:ix=ix[[np.argmax(np.where(st[ix]==1,np.maximum(-p[ix],p[ix]-cap[ix])*1e-3,abs(res[ix])))]]
            st[ix]=bad[ix]
        s.it=it;return p,m,np.maximum(res,0)*(st==2),st
    def exact(s,C,o,M,reg,cap,ld):
        """fallback: the same problem as a convex box QP, solved exactly (BVLS)"""
        from scipy.optimize import lsq_linear
        ri=np.diag(1/np.diag(reg));A=C+M@ri@M.T;A=(A+A.T)/2+np.eye(len(o))*1e-12;b=o+M@ri@ld;Lc=np.linalg.cholesky(A);p=lsq_linear(Lc.T,np.linalg.solve(Lc,b),(0*cap,cap),method="bvls",tol=1e-12).x;m=ri@(ld-M.T@p);res=o+M@m-C@p;st=np.where(p>=cap*(1-1e-9),2,np.where(p>0,1,0));s.it=-1;return p,m,np.maximum(res,0)*(st==2),st
    def caps(s,t,**k):
        A=s.H*s.T;cap=np.where(s.ax==1,s.CR*2.5,s.m["fc0"]*1.3)*A
        for r in range(2):
            p=s.solve(t,cap,**k)[0]
            for sg in(1,-1):
                ix=np.nonzero((s.sg==sg)&(s.ax==1))[0];on=p[ix]>1e-3*s.T;j=0
                while j<len(ix):
                    if not on[j]:j+=1;continue
                    e=j
                    while e+1<len(ix) and on[e+1]:e+=1
                    cap[ix[j:e+1]]=s.CR*A*min(2.5,np.sqrt(1+s.T/((e-j+1)*s.H)));j=e+1
        return cap
    def util(s,p,keep=False,k=1.):
        """largest Tsai-Hill use (tension and shear) against the CHARACTERISTIC strength; crushing under a nub is not a rupture and is reported apart"""
        F=np.zeros(len(s.free));np.add.at(F,s.kk,p*s.sg);u=np.zeros(s.N);u[s.free]=s.lu.solve(F);ue=u[s.con];H=s.H;e=np.stack([(ue[:,2]+ue[:,4]-ue[:,0]-ue[:,6])/2/H,(ue[:,5]+ue[:,7]-ue[:,1]-ue[:,3])/2/H,((ue[:,4]+ue[:,6]-ue[:,0]-ue[:,2])+(ue[:,3]+ue[:,5]-ue[:,1]-ue[:,7]))/2/H]);S=s.D@e
        I,J=s.IJ;w=np.zeros((s.ny,s.nx));w[J,I]=s.f[J,I]>.6;n=max(3,int(round(1/H)));W=uf(w,n);R=[]
        for q in S:a=np.zeros_like(w);a[J,I]=q;R.append(uf(a*w,n)/np.maximum(W,1e-9))
        x,y,t=R
        if s.g==2:x,y,t=(x+y)/2+t,(x+y)/2-t,(y-x)/2
        elif s.g==1:x,y=y,x
        m=s.m;a,b=np.maximum(x,0)/m["ft0"],np.maximum(y,0)/m["ft90"];U=np.sqrt(a*a+b*b+(t/m["fv"])**2)*(w>0)*(W>.35);U[:, :3]=0;U[:, -3:]=0
        if keep:s.Umap=U
        d=np.abs((s.C@p)[s.ax==1]).max();r=U.max()
        return r*min(1,s.slit/max(d,1e-9)) if s.slit else r
    def state(s,t,mu=.3,loads=True):
        cap=s.caps(t);p,m,dn,st=s.solve(t,cap);o=dict(N=p.sum(),F=mu*p.sum(),use=s.util(p),dent=dn.max(),it=s.it);T=s.T;w=.012*T   # +-4 % moisture
        cap2=s.caps(t+w);p2,m2,dn2,_=s.solve(t+w,cap2);p3=s.solve(t-w,s.caps(t-w,gap=dn2),gap=dn2)[0];o["dry"]=mu*p3.sum();o["wet"]=s.util(p2);o["fresh_dry"]=0
        if loads:   # the side push (N) at which the wood reaches its design strength for a short load, both ways and with an off-centre 1/4 L
            best=1e9
            for sg in(1,-1):
                a,b=0.,30*s.L*T**.5*2
                for _ in range(8):
                    P=(a+b)/2;q=s.solve(t,s.caps(t),side=sg*P,mom=sg*P*s.L/4,start=st)[0]
                    if s.util(q)>KM["S"]/GM or q.max()>1e5:b=P
                    else:a=P
                best=min(best,a)
            o["P"]=best
        return o
# geometry of the standard for any thickness
def form(k,T):
    d=DL(T);r=.35+.025*T;L3=min(max(3*T,6),40.);R=d+.012*T;fam.SL=shapes.S
    big=dict(r=r,R=R,G=1.8*d if T<=4 else 1.4*d);lite=dict(r=r*.75,R=R,G=1.15*d);lo=max(3.,T);hi=max(4.,1.6*T);e=max(4.,1.3*T)
    if k==0:return shapes.slot(L3,T/2-.02,T/2-.02),L3,lo,hi,e,0,None,{}
    if k==1:return fam.nubs(L3,T,**big),L3,lo,hi,e,0,None,big
    if k==2:return fam.nubs(L3,T,**lite),L3,lo,hi,e,0,None,lite
    if k==3:q=dict(big,opp=0,r=r*.7,G=1.1*d);L=max(1.6*T,4.5);return fam.nubs(L,T,**q),L,max(2.,.75*T),hi,e,0,None,q
    if k==4:q=dict(big,spread=.2,r=r*.8,G=1.35*d);b=max(7.,2.6*T);return fam.nubs(L3,T,**q),L3,b,b,e,1,None,q
    if k==5:q=dict(big,n=3,opp=2,G=1.25*d);L=min(max(5*T,14),70.);return fam.nubs(L,T,**q),L,max(5.,1.5*T),hi,e,0,None,q
    if k==6:
        dl=2.15*d;b=.8+.06*T;span=32*np.sqrt(b*dl/.32);tl=max(2.,(span-L3)/2);fam.SL=round(dl,2);q=dict(b=round(b,2),tail=round(tl,1),hills=2,R=R,G=1.15*d,n=1.3+.1*T);v=fam.hammock(L3,T,**q);q["slit"]=round(dl,2);return v,L3,lo,b+dl+max(3,T),tl+max(3.,T*.8),0,dl,q
def plate(k,T,g=0,H=None):
    v,L,lo,hi,e,op,sl_,q=form(k,T);return Plate(soft(v,.2,.1),L,T,lo,hi,e,g,bool(op),H,sl_),q
