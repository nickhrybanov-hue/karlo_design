from eng import *
for b,L in((2.,40.),(3.,30.)):
    T=3.;v=box(-L,-1.5,L,1.5).union(box(-L,1.5+b,L,30));P=Plate(v,L,T,.0,b+3,0.,0,H=.125).material("birch");i=np.argmin(np.abs(P.x)+9*(P.ax==0)+9*(P.sg<0));th=L**3/(192*E1*T*b**3/12)+1.2*L/(4*G12*T*b);print("clamped strip",b,L,"FEM",P.C0[i,i],"formula",th,"diff %",round((P.C0[i,i]/th-1)*100,1))
