import sys,time,json,subprocess,numpy as np;from eng import *
from shapes import slot
R={}
if sys.argv[1]=="a":
    # 1. exact formula: clamped strip (Timoshenko), middle load
    for b,L in((2.,40.),(3.,30.)):
        T=3.;v=slot(L,1.5,1.5,end=0,bow=.001).union(box(-L/2,1.5+b,L/2,2.5+b));P=Plate(v,L,T,4.,b+6,8.,0,H=.125).material("birch");i=np.argmin(np.abs(P.x)+9*(P.ax==0)+9*(P.sg<0));Ib=T*b**3/12;th=L**3/(192*E1*Ib)+1.2*L/(4*G12*T*b);print("beam",b,L,"FEM",P.C0[i,i],"formula",th,"diff %",round((P.C0[i,i]/th-1)*100,1))
    # 2. mesh
    for T,Hs in((3.,(.2,.15,.1,.07)),(12.,(.4,.3,.2,.15))):
        for H in Hs:
            P,q=plate(1,T,0,H);P.material("birch");o=P.state(T,loads=False);o2=P.state(T+DL(T),loads=False);print("mesh T",T,"H",H,"N",round(o["N"],1),round(o2["N"],1),"use",round(o["use"],3),round(o2["use"],3),flush=True)
else:
    # 3. CalculiX: same plate, tab as a solid orthotropic body, node-to-surface penalty contact, no crushing in both
    import gmsh,os;d_="cc"+sys.argv[2];os.makedirs(d_,exist_ok=True)
    os.chdir(d_)
    def ccx(k,T,dt,h=.15,plast=False):
        v,L,lo,hi,e,op,_,q=form(k,T);v=soft(v,.2,.1);vs=list(getattr(v,"geoms",[v]));v=max(vs,key=lambda q:q.area);t1=T+dt;gp=[min(abs(y) for y in(v.intersection(shapely.LineString([(x,-T),(x,T)])).bounds[1],v.intersection(shapely.LineString([(x,-T),(x,T)])).bounds[3])) for x in np.arange(-L/2+.3,L/2-.3,.02)];t=min(t1,2*min(gp)-.01);gmsh.initialize();gmsh.option.setNumber("General.Terminal",0);oc=gmsh.model.occ
        def poly(c,hh):
            c=c.simplify(.004);p=list(c.exterior.coords)[:-1];n=[oc.addPoint(x,y,0,hh) for x,y in p];return oc.addCurveLoop([oc.addLine(n[i],n[(i+1)%len(n)]) for i in range(len(n))])
        x0,x1,y0,y1=-L/2-e,L/2+e,-T/2-lo,T/2+hi;big=.8 if T<8 else 1.5;o=oc.addCurveLoop([oc.addLine(*z) for z in (lambda c:[(c[i],c[(i+1)%4]) for i in range(4)])([oc.addPoint(x,y,0,big) for x,y in((x0,y0),(x1,y0),(x1,y1),(x0,y1))])]);s1=oc.addPlaneSurface([o]+[poly(q_,h) for q_ in vs]);s2=oc.addPlaneSurface([poly(box(-L/2+.1,-t/2,L/2-.1,t/2),h)]);oc.synchronize();gmsh.option.setNumber("Mesh.ElementOrder",1);gmsh.option.setNumber("Mesh.Algorithm",6);gmsh.model.mesh.generate(2)
        ids,xyz,_=gmsh.model.mesh.getNodes();X=dict(zip(ids,xyz.reshape(-1,3)));E={}
        for s in(s1,s2):
            ty,_,en=gmsh.model.mesh.getElements(2,s);E[s]=np.array(en[0]).reshape(-1,3)
        gmsh.finalize();n1=set(E[s1].ravel());n2=set(E[s2].ravel())
        def edges(E):
            d={}
            for i,el in enumerate(E):
                for f in range(3):d.setdefault(frozenset((el[f],el[(f+1)%3])),[]).append((i,f+1))
            return [a[0] for a in d.values() if len(a)==1]
        f=open("c.inp","w");w=lambda *a:print(*a,file=f)
        w("*NODE,NSET=NALL");[w(f"{i},{X[i][0]:.6f},{X[i][1]:.6f},0") for i in sorted(n1|n2)]
        for nm,s,off in(("PL",s1,0),("TB",s2,10**6)):w(f"*ELEMENT,TYPE=CPS3,ELSET={nm}");[w(f"{off+i+1},{a},{b},{c}") for i,(a,b,c) in enumerate(E[s])]
        for nm,ex,ey,g in(("MP",E1,E2,G12),("MT",E1,674.,300.)):n=.05;w(f"*MATERIAL,NAME={nm}\n*ELASTIC,TYPE=ENGINEERING CONSTANTS\n{ex},{ey},{ey},{n},{n},{n},{g},{g}\n{g}\n*EXPANSION,TYPE=ORTHO\n0.,{(t1/t-1) if nm=="MT" else 0.:.8f},0.")
        w(f"*ORIENTATION,NAME=O\n1,0,0,0,1,0\n*SOLID SECTION,ELSET=PL,MATERIAL=MP,ORIENTATION=O\n{T}\n*SOLID SECTION,ELSET=TB,MATERIAL=MT,ORIENTATION=O\n{T}")
        w("*SURFACE,NAME=SP");[w(f"{i+1},S{fc}") for i,fc in edges(E[s1]) if all(abs(X[E[s1][i][j%3]][0])<L/2-.2 and abs(X[E[s1][i][j%3]][1])<T/2+1 for j in(fc-1,fc))]
        w("*SURFACE,NAME=ST");[w(f"{10**6+i+1},S{fc}") for i,fc in edges(E[s2])]
        w("*SURFACE INTERACTION,NAME=I\n*SURFACE BEHAVIOR,PRESSURE-OVERCLOSURE=LINEAR\n1e5\n*CONTACT PAIR,INTERACTION=I,TYPE=SURFACE TO SURFACE,ADJUST=0.\nST,SP" if False else "*SURFACE INTERACTION,NAME=I\n*SURFACE BEHAVIOR,PRESSURE-OVERCLOSURE=LINEAR\n1e5\n*CONTACT PAIR,INTERACTION=I,TYPE=SURFACE TO SURFACE\nST,SP")
        w("*NSET,NSET=FX");[w(i) for i in n1 if abs(X[i][0]-x0)<1e-6 or abs(X[i][0]-x1)<1e-6]
        mid=[i for i in n2 if abs(X[i][1])<.35*t];m0=min(n2,key=lambda i:X[i][0]**2+X[i][1]**2)
        w("*NSET,NSET=NT");[w(i) for i in n2];w(f"*NSET,NSET=NM\n{m0}")
        w("*INITIAL CONDITIONS,TYPE=TEMPERATURE\nNALL,0.");w("*BOUNDARY\nFX,1,2\nNM,1,1");w("*STEP,NLGEOM,INC=60\n*STATIC\n.2,1.,1e-4,.25\n*TEMPERATURE\nNALL,1.\n*NODE PRINT,NSET=NT,FREQUENCY=100\nU\n*EL PRINT,ELSET=TB,FREQUENCY=100\nS\n*END STEP");f.close()
        r=subprocess.run(["ccx","c"],capture_output=True,text=True,timeout=105);d=open("c.dat").read().split("stresses");els={10**6+i+1:el for i,el in enumerate(E[s2])}
        # force through the middle line of the tab: integral of syy
        S=0;ln=[l.split() for l in d[-1].splitlines() if len(l.split())in(8,9) and l.split()[0].isdigit()]
        for l in ln:
            el=els.get(int(l[0]))
            if el is None:continue
            c=np.array([X[i][:2] for i in el]);a=abs(np.cross(*(np.c_[c[1]-c[0],c[2]-c[0]].T)) if False else (c[1]-c[0])[0]*(c[2]-c[0])[1]-(c[1]-c[0])[1]*(c[2]-c[0])[0])/2
            if abs(c[:,1].mean())<.2*t:S+=float(l[3])*a
        nip=len(ln)/len(E[s2]);return -S/nip*T/(.4*t)*2,len(n1|n2),"JOB" in r.stdout.upper()
    for k,T,dt in [((1,3.,0.),(1,3.,.15),(0,3.,.15),(5,3.,0),(1,12.,.1),(3,6.,.1),(3,6.,-.1),(3,3.,0.),(6,3.,.1),(2,3.,.1),(6,6.,.1),(2,8.,0.))[int(sys.argv[2])]]:
        t=time.time();P,q=plate(k,T);P.material("birch",CR=1e4);p=P.solve(T+dt,np.full(len(P.y),1e9))[0]
        try:F,n,ok=ccx(k,T,dt,h=float(sys.argv[3]) if len(sys.argv)>3 else .15 if T<8 else .3)
        except Exception as e:F,n,ok=np.nan,0,repr(e)[:200]
        print("ccx form",k,"T",T,"dt",dt,"mine N",round(p.sum(),1),"CalculiX N",round(F,1),"diff %",round((p.sum()/F-1)*100,1),"nodes",n,ok,round(time.time()-t,1),flush=True)
