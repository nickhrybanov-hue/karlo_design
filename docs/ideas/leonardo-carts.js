(()=>{const {circle,rect}=STM.geo,PI=Math.PI,HP=[-PI/2,0,0],VB=[0,PI/2,0],t=3,PC=polygonClipping,ring=p=>[[...p,p[0]]];
const big=r=>{const s=r.slice().sort((a,b)=>Math.abs(STM.mech.area(b[0]))-Math.abs(STM.mech.area(a[0])))[0];return{outer:s[0].slice(0,-1),holes:s.slice(1).map(h=>h.slice(0,-1))}};
const uni=(...p)=>big(PC.union(...p.map(ring))),dif=(a,...h)=>(a.outer||(a={outer:a}),big(PC.difference([[...a.outer,a.outer[0]],...(a.holes||[]).map(x=>[...x,x[0]])],...h.map(ring))));
const R=(n,f)=>Array.from({length:n},(_,i)=>f(i)),pol=(c,r,a)=>[c[0]+r*Math.cos(a),c[1]+r*Math.sin(a)];
const bar=(a,b,w)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=[-(b[1]-a[1])/l*w/2,(b[0]-a[0])/l*w/2];return[[a[0]+n[0],a[1]+n[1]],[a[0]-n[0],a[1]-n[1]],[b[0]-n[0],b[1]-n[1]],[b[0]+n[0],b[1]+n[1]]]};
/* window between two radii, from angle a to b */
const seg=(c,r1,r2,a,b)=>[...R(9,i=>pol(c,r2,a+(b-a)*i/8)),...R(9,i=>pol(c,r1,b-(b-a)*i/8))];
const wins=(c,r1,r2,n,gap,ph=0)=>R(n,i=>{const m=ph+i*2*PI/n;return[...R(9,k=>pol(c,r2,m+gap/r2/2+(2*PI/n-gap/r2)*k/8)),...R(9,k=>pol(c,r1,m+2*PI/n-gap/r1/2-(2*PI/n-gap/r1)*k/8))]});
const CLASSIC=()=>{const P=[],put=(name,s,pos,rot,q)=>P.push(Object.assign({name,outer:s.outer||s,holes:s.holes||[],pos,rot,t,mat:P.length%2?"wood":"wood2",marks:[]},q));
const flat=(n,s,y,q)=>put(n,s,[0,y,0],HP,q),side=(n,s,z,q)=>put(n,s,[0,0,z],null,q),across=(n,s,x,q)=>put(n,s,[x,0,0],VB,q);
const cr=(x,y,r,k=1)=>({k:"circle",x,y,r,lw:k});
// frame
const Z=77,AX=[22,44],AR=[-112,22];
for(const s of[-1,1])for(const j of[0,1]){const o=uni(rect(-100,30,200,16),circle(-100,38,8,30),circle(100,38,8,30),circle(...AX,17,50),rect(-70,40,12,34),rect(52,40,12,34));
 side("fr"+s+j,{outer:o.outer,holes:[...o.holes,circle(...AX,5,30),...(j?[]:[]),...[-84,-46,-30,-14,46,74,88].map(x=>circle(x,38,3.4,24))]},s>0?Z-j*t:-Z-t+j*t,{round:2,marks:[cr(AX[0],AX[1],14)]});}
for(const x of[-88,-52,78,91])across("bm"+x,dif({outer:rect(-Z-7,31,2*Z+14,14)},...R(9,i=>circle(-56+i*14,38,3.6,24))),x-1.5);
// top bridges carry the shafts
for(const x of[-64,58]){across("br"+x,dif(uni(rect(-Z-6,66,2*Z+12,9),...R(2,i=>circle((i?1:-1)*31,73,9,40))),...[-31,31].map(z=>circle(z,73,3.5,24))),x-1.5);}
for(const z of[-31,31])flat("bl"+z,dif(uni(bar([-64,z],[58,z],9),circle(0,z,14,50)),circle(0,z,5,30),...[-46,-32,30,44].map(x=>circle(x,z,2.6,20))),75,{marks:[cr(0,z,11)]});
// two big gears, cams, springs
const z=20,m=3,rp=30.9;
[-1,1].forEach((s,i)=>{const c=[0,s*rp],g=KGear.gear(m,z,{x:c[0],y:c[1],rot:i?PI/2:PI/2+PI/z-0});
 flat("gear"+i,dif({outer:g},...wins(c,11,21,6,5),rect(c[0]-3,c[1]-3,6,6)),52,{sharp:true,marks:[cr(...c,23.6,.8),...R(6,k=>cr(...pol(c,8.4,k*PI/3),1,.6))]});
 const pet=uni(circle(...c,10,40),...R(3,k=>{const a=k*2*PI/3+s*2.3;return[pol(c,8,a-1.1),pol(c,17,a-.55),pol(c,24,a),pol(c,19,a+.25),pol(c,8,a+.8)]}));
 flat("cam"+i,dif(pet,rect(c[0]-3,c[1]-3,6,6)),58,{});flat("ds"+i,dif({outer:circle(...c,12,50)},rect(c[0]-3,c[1]-3,6,6)),55);flat("ds2"+i,dif({outer:circle(...c,9,40)},rect(c[0]-3,c[1]-3,6,6)),61);
 for(const j of[0,1])put("sh"+i+j,rect(c[0]-3,24,6,60),[0,0,-c[1]-3+j*3],null,{sharp:true});
 flat("cap"+i,dif({outer:circle(...c,8,40)},rect(c[0]-3,c[1]-3,6,6)),79,{marks:[R(1,()=>cr(...c,6))[0]]});
 /* lantern pinion under the gear */
 for(const y of[26,43])flat("ln"+i+y,dif({outer:circle(...c,13,50)},rect(c[0]-3,c[1]-3,6,6),...R(8,k=>circle(...pol(c,9.6,k*PI/4),1.3,12))),y);
 for(let k=0;k<8;k++){const q=pol(c,9.6,k*PI/4);put("pin"+i+k,rect(q[0]-1.5,29,3,14),[0,0,-q[1]-1.5],null,{sharp:true});}
});
// bow springs: three leaves each, both sides
for(const s of[-1,1])for(let j=0;j<3;j++){const L=84-j*17,w=8,arc=k=>{const x=-L+2*L*k;return[x-4,s*(60+Math.pow(Math.abs(x)/84,2)*9)]};
 const pts=R(41,i=>arc(i/40)),n=pts.map((p,i)=>{const a=pts[Math.max(0,i-1)],b=pts[Math.min(40,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1]);const ww=w/2*(1-.45*Math.pow(Math.abs(i-20)/20,3));return[[p[0]-(b[1]-a[1])/l*ww,p[1]+(b[0]-a[0])/l*ww],[p[0]+(b[1]-a[1])/l*ww,p[1]-(b[0]-a[0])/l*ww]]});
 flat("spr"+s+j,[...n.map(v=>v[0]),...n.map(v=>v[1]).reverse()],58+j*3,{round:2});}
// drive wheels
for(const s of[-1,1]){const zz=q=>s>0?82+q:-82-q-t,W=46,wh=(c,r,n,k)=>dif({outer:circle(...c,r,90)},...wins(c,r*.3,r*.78,n,k),rect(c[0]-3,c[1]-3,6,6));
 side("wa"+s,wh(AX,W,8,6),zz(0),{sharp:true,marks:[cr(...AX,W-5),...R(8,k=>cr(...pol(AX,W*.21,k*PI/4),1.2,.6))]});side("wb"+s,dif({outer:circle(...AX,W,90)},circle(...AX,W*.76,80)),zz(3),{sharp:true,marks:[...R(24,k=>cr(...pol(AX,W*.88,k*PI/12),1.7,.7))]});
 side("wh"+s,dif({outer:circle(...AX,14,50)},rect(AX[0]-3,AX[1]-3,6,6)),zz(3),{sharp:true,marks:[cr(...AX,11)]});side("wc"+s,dif({outer:circle(...AX,9,40)},rect(AX[0]-3,AX[1]-3,6,6)),zz(6),{sharp:true});
 /* teeth standing on the inner face */
 for(let k=0;k<20;k++){const a=k*PI/10,q=pol(AX,W*.86,a);put("pg"+s+k,rect(-3,s>0?-6:-1,6,7),[q[0],q[1],s>0?70:-70],[PI/2,a+PI/2,0],{sharp:true,rotOrder:"ZXY"});P.pop();}}
for(const j of[0,1])put("ax"+j,rect(AX[0]-3,-93,6,186),[0,AX[1]-3+j*3,0],HP,{sharp:true});
// steering wheel behind, on a fork with a tiller
for(const s of[0,1]){side("fk"+s,dif(uni(bar([-78,38],[-112,38],12),circle(-112,38,6,30),bar([-112,40],[...AR],11),circle(...AR,8,30)),circle(...AR,3.4,24)),s?5:-8,{round:2});}
side("sw",dif({outer:circle(...AR,22,70)},...wins(AR,7,16,6,4),rect(AR[0]-1.5,AR[1]-2.5,3,5)),-3,{sharp:true});side("sw2",dif({outer:circle(...AR,22,70)},...wins(AR,7,16,6,4),rect(AR[0]-1.5,AR[1]-2.5,3,5)),0,{sharp:true});
put("sax",rect(AR[0]-2.5,-13,5,26),[0,AR[1]-1.5,0],HP,{sharp:true});for(const q of[-12,9])side("sr"+q,dif({outer:circle(...AR,6.5,30)},rect(AR[0]-1.5,AR[1]-2.5,3,5)),q,{sharp:true});
return{parts:P,moves:{},extras:[],size:{w:250,h:90,d:165},cam:{ph:+(window.LEOPH||0)||undefined}}};

const cr=(x,y,r,k=1)=>({k:"circle",x,y,r,lw:k}),sq=(c,a=6)=>rect(c[0]-a/2,c[1]-a/2,a,a),wing=n=>KDParkArt.get(n);
const spl=(P,n=8)=>{const N=P.length,o=[];P.forEach((p,i)=>{const a=P[(i+N-1)%N],b=p,c=P[(i+1)%N],d=P[(i+2)%N];for(let k=0;k<n;k++){const u=k/n;o.push([0,1].map(j=>.5*(2*b[j]+(c[j]-a[j])*u+(2*a[j]-5*b[j]+4*c[j]-d[j])*u*u+(3*b[j]-a[j]-3*c[j]+d[j])*u*u*u)));}});return o};
function kit(){const P=[],put=(name,s,pos,rot,q)=>P.push(Object.assign({name:name+P.length,outer:s.outer||s,holes:s.holes||[],pos,rot,t,mat:P.length%2?"wood":"wood2",marks:[]},q));
const K={P,put,flat:(n,s,y,q)=>put(n,s,[0,y,0],HP,q),side:(n,s,z,q)=>put(n,s,[0,0,z],null,q),across:(n,s,x,q)=>put(n,s,[x,0,0],VB,q),
 radial:(n,s,a,q)=>put(n,s,[0,0,0],[0,a,0],q),
 wheel(c,r,z,n=8,st){const s=z>0?1:-1,A=z,B=z+s*3;K.side("w",dif({outer:circle(...c,r,90)},...wins(c,r*.3,r*.78,n,r*.13),sq(c)),s>0?A:A-3,{sharp:true,marks:[cr(...c,r-3),...R(n*2,k=>cr(...pol(c,r*.86,k*PI/n),1.3,.6))]});
  if(st==="cog")K.side("w",dif({outer:KGear.gear(3,Math.round(r*2/3),{x:c[0],y:c[1]})},circle(...c,r*.74,80)),s>0?B:B-3,{sharp:true});else K.side("w",dif({outer:circle(...c,r,90)},circle(...c,r*.76,80)),s>0?B:B-3,{sharp:true,marks:[...R(n*3,k=>cr(...pol(c,r*.88,k*2*PI/(n*3)),1.5,.7))]});
  K.side("h",dif({outer:circle(...c,r*.3,50)},sq(c)),s>0?B:B-3,{sharp:true,marks:[cr(...c,r*.24)]});K.side("h",dif({outer:circle(...c,r*.2,40)},sq(c)),s>0?z+6:z-9,{sharp:true});},
 axle(c,l){for(const j of[0,1])K.put("ax",rect(c[0]-3,-l/2,6,l),[0,c[1]-3+j*3,0],HP,{sharp:true});},
 bars(xs,Z,y,h){xs.forEach(x=>K.across("b",dif(rect(-Z-7,y,2*Z+14,h),...R(Math.floor(Z/8),i=>circle((i-(Math.floor(Z/8)-1)/2)*14,y+h/2,Math.min(3.6,h/3.4),24))),x-1.5));},
 frame(x0,x1,Z,y,ax){for(const s of[-1,1])for(const j of[0,1]){const o=uni(rect(x0,y-8,x1-x0,16),circle(x0,y,8,30),circle(x1,y,8,30),...ax.map(c=>circle(...c,14,50)));K.side("f",dif(o,...ax.map(c=>circle(...c,4.5,30))),s>0?Z-j*t:-Z-t+j*t,{marks:ax.map(c=>cr(...c,11))});}},
 steer(c,r,x,y){for(const s of[0,1])K.side("fk",dif(uni(bar([x,y],[c[0],y],11),circle(c[0],y,5.5,30),bar([c[0],y],c,10),circle(...c,7,30)),circle(...c,3,20)),s?5:-8,{round:2});for(const z of[-3,0])K.side("sw",dif({outer:circle(...c,r,70)},...wins(c,r*.35,r*.74,6,3),rect(c[0]-1.5,c[1]-2.5,3,5)),z,{sharp:true});K.put("sx",rect(c[0]-2.5,-13,5,26),[0,c[1]-1.5,0],HP,{sharp:true});},
 gear(c,z,y,rot=0){const g=KGear.gear(3,z,{x:c[0],y:c[1],rot}),r=z*1.5;K.flat("g",dif({outer:g},...wins(c,r*.34,r*.72,6,5),sq(c)),y,{sharp:true,marks:[cr(...c,r*.8,.8)]});},
 spr(s,y,L0=80,off=58){for(let j=0;j<3;j++){const L=L0-j*17,pts=R(41,i=>{const x=-L+2*L*i/40;return[x,s*(off+Math.pow(Math.abs(x)/84,2)*9)]});K.flat("s",[...pts.map(p=>[p[0],p[1]+3.4]),...pts.map(p=>[p[0],p[1]-3.4]).reverse()],y+j*3,{round:2});}},
 pole(x,z,y0,y1,w=6){for(const j of[0,1])K.put("p",rect(x-w/2,y0,w,y1-y0),[0,0,z-3+j*3],null,{sharp:true});}};return K}
const V=[CLASSIC,
()=>{const K=kit(),A=[30,42],C=[-14,0];K.frame(-100,100,72,38,[A]);K.bars([-88,-62,52,88],72,31,14);K.wheel(A,44,78);K.wheel(A,44,-78);K.axle(A,178);K.steer([-116,20],20,-84,38);K.spr(1,50,78,56);K.spr(-1,50,78,56);K.gear(C,28,48,.1);K.gear([C[0]+61.5,0],13,48,PI/13+.1);
 for(const x of[-62,52])for(const z of[-60,60])K.pole(x,z,46,66,8);
 K.flat("deck",dif({outer:circle(...C,60,90)},circle(...C,6,30),...wins(C,18,34,8,8)),66,{marks:[cr(...C,57)]});
 K.flat("prog",dif({outer:circle(...C,52,90)},...R(24,k=>circle(...pol(C,45,k*PI/12),2,16)),...R(16,k=>circle(...pol(C,35,k*PI/8),2,16)),...wins(C,12,27,6,6),sq(C)),72,{sharp:true,marks:[cr(...C,49.6),cr(...C,40),cr(...C,30)]});K.flat("rim",dif({outer:circle(...C,16,50)},sq(C)),69);
 [0,1,2,3,7,8,9,14,15,16,17].forEach(k=>{const q=pol(C,45,k*PI/12);for(const j of[0,1])K.put("peg",rect(q[0]-1.6,72,3.2,15-j*0),[0,0,-q[1]-1.6+j*.1],null,{sharp:true,mat:"wood"});});[2,5,6,11,12].forEach(k=>{const q=pol(C,35,k*PI/8);K.put("peg",rect(q[0]-1.6,72,3.2,12),[0,0,-q[1]-1.5],null,{sharp:true});});
 K.pole(C[0],0,40,88);K.flat("cap",dif({outer:circle(...C,9,40)},sq(C)),82);return K},
()=>{const K=kit(),A=[62,40],B=[-84,24];const body=spl([[-120,24],[-70,44],[-20,52],[14,54],[40,74],[66,78],[104,62],[116,40],[92,24],[0,18],[-90,16]]);
 for(const s of[-1,1])for(const j of[0,1])K.side("body",dif({outer:body},circle(...A,4.5,30),circle(...B,4.5,30),...(j?[]:[]),spl([[-60,30],[-20,40],[14,42],[34,46],[34,28],[0,26],[-50,25]])),s>0?26-j*3:-29+j*3,{marks:[cr(...A,12),cr(...B,9)]});
 for(let i=0;i<9;i++){const x=-104+i*25,h=i<4?14:i<6?20:26,y=i<4?26:i<6?26:32;K.across("rib",dif(rect(-32,y,64,h),rect(-13,y+5,26,h-10)),x);}
 K.wheel(A,40,33,10);K.wheel(A,40,-33,10);K.axle(A,90);K.wheel(B,24,33,6);K.wheel(B,24,-33,6);K.axle(B,90);
 K.side("fin",spl([[66,76],[84,104],[112,112],[108,84],[104,62],[80,66]]),-1.5,{round:2});K.side("seat",uni(rect(4,50,10,20),circle(9,72,10,40)),-1.5);K.flat("st",dif({outer:circle(-10,0,11,50)},...wins([-10,0],4,8,3,3)),62);K.pole(-10,0,46,66,5);
 K.flat("spoil",rect(92,-40,24,80),108,{round:5});K.gear([-52,0],16,48);return K},
()=>{const K=kit(),O=[0,0],A=[0,34];for(const y of[34,66])K.flat("d",dif({outer:circle(...O,88,100)},...wins(O,y>50?46:22,74,y>50?10:6,y>50?12:16),...(y>50?[circle(...O,36,70)]:[sq(O)]),rect(-26,71,52,30),rect(-26,-101,52,30)),y,{marks:[cr(...O,81),cr(...O,y>50?41:18)]});
 for(let k=0;k<10;k++){const a=k*PI/5+PI/10,q=pol(O,80,a);if(Math.abs(q[1])<74)K.put("p",uni(rect(-5,31,10,44),rect(-8,37,16,29)),[q[0],0,-q[1]],[0,a+PI/2,0]);}
 K.gear(O,22,44);for(let k=0;k<3;k++){const c=pol(O,49.5,k*2*PI/3);K.gear(c,11,44,k*2*PI/3+PI/11+PI);K.pole(c[0],-c[1],37,72,5);K.flat("c",dif({outer:circle(...c,8,30)},sq(c,5)),69);}
 K.pole(0,0,34,104,6);for(let k=0;k<8;k++)K.radial("dome",dif({outer:spl([[8,69],[36,69],[34,84],[22,97],[8,103]],6)},spl([[13,75],[28,75],[25,85],[13,92]],6)),k*PI/4,{sharp:true});K.flat("top",dif({outer:circle(...O,12,50)},sq(O)),103);
 K.wheel(A,34,78,8);K.wheel(A,34,-78,8);K.axle(A,176);K.steer([-104,16],16,-70,40);return K},
()=>{const K=kit(),A=[44,34],B=[-66,34];const hull=[...R(21,i=>{const u=i/20;return[-112+224*u,44+18*Math.pow(2*u-1,2)]}),...R(21,i=>{const u=1-i/20;return[-100+200*u,26+20*Math.pow(2*u-1,4)]})];for(const s of[-1,1])for(const j of[0,1])K.side("h",dif({outer:hull},circle(...A,4.5,30),circle(...B,4.5,30),...R(7,i=>circle(-36+i*11,40,2.6,20))),s>0?34-j*3:-37+j*3,{marks:[cr(...A,9),cr(...B,9)]});
 K.bars([-92,-30,8,80],34,38,8);K.flat("deck",dif(rect(-88,-31,166,62),circle(0,0,5,30),...[-60,-40,36,56].map(x=>rect(x-5,-20,10,40))),50,{round:3,marks:R(6,i=>({k:"line",pts:[[-84,-25+i*10],[74,-25+i*10]],lw:.5}))});
 K.wheel(A,32,41);K.wheel(A,32,-41);K.axle(A,104);K.wheel(B,32,41);K.wheel(B,32,-41);K.axle(B,104);K.pole(0,0,40,196,7);
 const sail=(w,h)=>{const o=[...R(13,i=>[-w+2*w*i/12,h+Math.sin(PI*i/12)*5]),...R(13,i=>[w*1.12-2.24*w*i/12,-Math.sin(PI*i/12)*-7])];return o};
 [[46,62,60],[36,44,132]].forEach(([w,h,y])=>{const o=sail(w,h).map(p=>[p[0],p[1]+y]);K.across("sail",{outer:o},-10,{turn:1,round:2,marks:[...R(5,i=>({k:"line",pts:[[-w*.8+i*w*.4,y+8],[-w*.8+i*w*.4,y+h]],lw:.7})),...(w>40?[{k:"rings",fill:true,rings:[R(16,i=>pol([0,y+h/2+3],i%2?9:19,i*PI/8))]}]:[])]});K.across("yard",rect(-w-8,y+h+1,2*w+16,6),-6,{turn:1,round:2});K.across("yard",rect(-w-12,y-2,2*w+24,6),-6,{round:2});});
 K.side("flag",spl([[2,196],[2,180],[18,184],[34,178],[30,188],[36,198],[18,196]]),0);for(const q of[-1,1])K.side("prow",dif({outer:spl([[-96,40],[-112,60],[-128,84],[-122,100],[-108,96],[-114,86],[-104,68],[-84,52]])}),q*3-1.5);K.gear([52,0],14,54);return K},
()=>{const K=kit(),A=[24,36],W=wing("wing");K.frame(-84,84,34,38,[A]);K.bars([-72,-30,56,74],34,31,14);K.wheel(A,38,41);K.wheel(A,38,-41);K.axle(A,104);K.steer([-100,18],18,-66,38);K.gear([-14,0],20,48);
 for(const s of[-1,1]){const w=(a,b)=>{const u=a*1.35,v=b*1.35;return[u*.95-4,s*(v+72)]};K.put("wing",{outer:W.o.map(p=>w(...p)),holes:W.h.map(h=>h.map(p=>w(...p)))},[0,82,0],[-PI/2+s*.24,0,0],{marks:W.m.map(m=>({k:"rings",fill:true,rings:m.rings.map(r=>r.map(p=>w(...p)))}))});
  K.across("arm",bar([s*-6,56],[s*-52,92],8),6);K.across("arm",bar([s*-6,56],[s*-52,92],8),-26);}
 for(const z of[-9,6])K.side("tower",dif(uni(bar([-40,44],[-10,94],12),bar([20,44],[-10,94],12),circle(-10,94,12,40),bar([-28,66],[8,66],8)),circle(-10,94,4,24)),z);K.flat("tail",dif({outer:spl([[70,0],[92,-10],[134,-34],[126,0],[134,34],[92,10]])},spl([[98,-6],[120,-18],[116,0],[120,18],[98,6]])),58);K.side("crank",dif({outer:KGear.gear(3,16,{x:-10,y:94})},...wins([-10,94],8,17,5,4),circle(-10,94,3,20)),11,{sharp:true});K.pole(76,0,40,62);return K},
()=>{const K=kit(),O=[0,0];K.flat("base",dif({outer:circle(...O,92,110)},...wins(O,24,70,8,16)),30,{marks:[cr(...O,87)]});[[78,44],[56,66],[34,88],[14,106]].forEach(([r,y],i)=>K.flat("ring",dif({outer:circle(...O,r,90)},circle(...O,Math.max(4,r-12),80)),y,{marks:[cr(...O,r-4)]}));
 for(let k=0;k<16;k++)K.radial("rib",dif({outer:spl([[93,28],[86,46],[60,72],[34,96],[12,118],[7,112],[26,88],[50,64],[74,40],[80,28]],5)}),k*PI/8+PI/16,{sharp:true});
 for(let k=0;k<16;k++){const a=k*PI/8+PI/8;K.put("pan",dif({outer:[[-13,0],[13,0],[9,33],[-9,33]]},circle(0,14,3.6,24)),[Math.cos(a)*82,37,-Math.sin(a)*82],[0,a+PI/2,0],{rotOrder:"YXZ",sharp:true});}
 for(let k=0;k<8;k++){const a=k*PI/4+PI/8;for(const j of[0,1])K.radial("gun",rect(72,48+j*3,34,3.4),a,{sharp:true});}
 K.flat("cap",{outer:circle(...O,16,50)},118);K.flat("cap",{outer:circle(...O,9,40)},121);K.pole(0,0,110,138,4);K.side("flag",spl([[2,138],[2,126],[14,128],[26,124],[24,132],[28,140],[14,137]]),0);
 for(const s of[-1,1])for(const x of[-34,34]){K.wheel([x,22],22,s*48,6);}K.axle([-34,22],114);K.axle([34,22],114);return K},
()=>{const K=kit(),A=[42,30],B=[-56,30],O=[0,0],H=wing("pony");K.frame(-86,86,62,34,[A,B]);K.bars([-76,-20,16,76],62,27,14);for(const c of[A,B]){K.wheel(c,30,69,8);K.wheel(c,30,-69,8);K.axle(c,160);}
 K.flat("fl",dif({outer:circle(...O,68,100)},...R(16,k=>circle(...pol(O,62,k*PI/8),2.2,16)),sq(O)),62,{marks:[cr(...O,56),cr(...O,30)]});K.gear(O,40,50);K.pole(0,0,40,164,7);
 for(let k=0;k<6;k++){const a=k*PI/3,q=pol(O,46,a),y=70+(k%2)*8;K.put("pony",{outer:H.o.map(p=>[p[0]*.95,p[1]*.95])},[q[0],y,-q[1]],[0,a+PI/2,0],{marks:H.m.map(m=>({k:"rings",fill:true,rings:m.rings.map(r=>r.map(p=>[p[0]*.95,p[1]*.95]))}))});K.put("post",rect(-1.5,65,3,73),[q[0]*1.03,0,-q[1]*1.03],[0,a+PI/2,0],{sharp:true});}
 K.flat("roof",dif({outer:R(96,i=>pol(O,66+4*Math.abs(Math.cos(i*PI/16)),i*PI/48))},...wins(O,26,54,12,8),sq(O)),138,{marks:[cr(...O,60)]});for(let k=0;k<12;k++)K.radial("rr",dif({outer:spl([[5,141],[62,141],[58,146],[30,156],[10,172],[5,172]],4)},spl([[12,146],[36,146],[24,152],[12,160]],4)),k*PI/6,{sharp:true});K.flat("cp",{outer:circle(...O,9,40)},172);K.side("star",{outer:R(10,i=>pol([0,186],i%2?5:12,PI/2+i*PI/5))},-1.5,{sharp:true});return K},
()=>{const K=kit(),A=[40,32],B=[-62,32];K.frame(-92,92,46,38,[A,B]);K.bars([-82,-30,14,82],46,31,14);for(const c of[A,B]){K.wheel(c,32,53,8);K.wheel(c,32,-53,8);K.axle(c,128);}
 for(const s of[-1,1])for(const j of[0,1])K.side("tw",dif(uni(bar([-34,44],[8,112],13),bar([46,44],[8,112],13),circle(8,112,14,50),bar([-16,74],[31,74],10)),circle(8,112,4.5,24)),s>0?40-j*3:-43+j*3,{marks:[cr(8,112,10)]});
 K.across("cross",dif(rect(-48,100,96,14),...R(5,i=>circle(-28+i*14,107,3.6,24))),8);K.across("cross",dif(rect(-48,68,96,12)),-10);
 for(const z of[-8,5])K.side("arm",uni(bar([40,50],[-74,108],9),circle(40,50,8,30),circle(-74,108,7,30)),z);const c=[-84,0],ux=Math.cos(-.47);K.put("cup",dif({outer:circle(0,0,20,60)}),[-84,117,0],[-PI/2,.47,0],{rotOrder:"YXZ",marks:[cr(0,0,16)]});for(const r of[1,2])K.put("cup",dif({outer:circle(0,0,20,60)},circle(0,0,12+r*2,50)),[-84-1.4*r,117+2.7*r,0],[-PI/2,.47,0],{});
 K.side("wd",dif({outer:KGear.gear(3,18,{x:64,y:54})},...wins([64,54],8,20,6,4),sq([64,54])),12,{sharp:true});K.side("wd",dif({outer:KGear.gear(3,18,{x:64,y:54})},...wins([64,54],8,20,6,4),sq([64,54])),-15,{sharp:true});K.axle([64,54],70);for(const z of[-34,31])K.side("wb",dif(uni(rect(56,36,16,20),circle(64,54,9,30)),circle(64,54,4.3,24)),z);K.gear([-52,0],13,48);return K},
()=>{const K=kit(),A=[34,34],B=[-40,34],D=wing("dragon"),k=1.75,f=p=>[p[0]*k,p[1]*k+118];K.frame(-86,86,40,36,[A,B]);K.bars([-74,-4,74],40,29,14);for(const c of[A,B]){K.wheel(c,32,47,8,"cog");K.wheel(c,32,-47,8,"cog");K.axle(c,116);}
 K.flat("deck",dif(rect(-80,-37,160,74),...[-62,62].map(x=>circle(x,0,8,40)),...[-62,62].flatMap(x=>[-24,24].map(z=>circle(x,z,4,24)))),44,{round:4,marks:[{k:"rect",x:-76,y:-33,w:152,h:66,r:3,lw:.8}]});K.gear([0,0],20,50);
 for(const z of[-12,9])K.side("dr",{outer:D.o.map(f),holes:D.h.map(h=>h.map(f))},z,{marks:D.m.map(m=>({k:"rings",fill:true,rings:m.rings.map(r=>r.map(f))}))});for(const x of[-30,0,30])K.across("sp",dif(rect(-18,47,36,26),rect(-8,54,16,12)),x);return K}];
STK.leo=o=>{const r=V[+o.type||0](),P=r.parts||r.P;P.forEach(p=>{const S=/^sail/.test(p.name);if(S||/^yard/.test(p.name)){const f=PI/2-.6,d=S?8:5;p.pos=[Math.sin(f)*d,0,Math.cos(f)*d];p.rot=[0,f,0];}});return{parts:P,moves:{},extras:[],size:{w:250,h:120,d:180},cam:{ph:window.LEOPH||undefined}}};
STM.KINDS.leo={type:["0"]};})();
