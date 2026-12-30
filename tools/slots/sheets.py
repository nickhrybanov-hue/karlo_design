import json,numpy as np,base64,io,trial,fam
from fem import Plate
import matplotlib;matplotlib.use("Agg");from matplotlib import cm;from PIL import Image
from shapes import SH,soft,slot
from shapely.geometry import box
WOOD="#ecd2a4";EDGE="#8a5a2b";TAB="#3f7fbf"
def ring(r): return "M"+"L".join(f"{x:.3f} {-y:.3f}" for x,y in r.coords)+"Z"
def svg(v,L,T,lo,hi,e,w,open_=False,t=None,img=None,tab=True,dy=0):
    x0=-L/2-(e if not open_ else .5);x1=L/2+e;y0=-T/2-lo;y1=T/2+hi;W=box(x0,y0,x1,y1).difference(v.union(box(-L,-T/2-.075,-L/2+1,T/2+.075)) if open_ else v);d="".join(ring(g.exterior)+"".join(ring(i) for i in g.interiors) for g in getattr(W,"geoms",[W]))
    t=t or T;s=f'<svg viewBox="{x0:.2f} {-y1:.2f} {x1-x0:.2f} {y1-y0:.2f}" width="{w}">';
    if img:s+=img
    s+=f'<path d="{d}" fill="{"none" if img else WOOD}" stroke="{EDGE}" stroke-width=".07" fill-rule="evenodd"/>'
    if tab:s+=f'<rect x="{-L/2:.2f}" y="{-t/2-dy:.3f}" width="{L}" height="{t}" rx=".12" fill="{TAB}" fill-opacity=".34" stroke="{TAB}" stroke-width=".05"/>'
    return s+"</svg>"
def stress(v,L,T,t,lo,hi,e,w):
    P=Plate(v,L,T,T,lo=lo,hi=hi,ends=e);r=P.press(t);a=np.where(P.f>.5,P.eps*100,np.nan);c=matplotlib.colormaps["YlOrRd"](np.clip(np.nan_to_num(a)/1.2,0,1)*.95);c[...,3]=np.where(np.isnan(a),0,1);c=(c[::-1]*255).astype(np.uint8);b=io.BytesIO();Image.fromarray(c).resize((c.shape[1]*4,c.shape[0]*4),0).save(b,"PNG");H=.1
    X=-L/2-e;Y=-T/2-lo;im=f'<image href="data:image/png;base64,{base64.b64encode(b.getvalue()).decode()}" x="{X}" y="{-(Y+P.ny*H):.3f}" width="{P.nx*H:.3f}" height="{P.ny*H:.3f}" preserveAspectRatio="none"/>'
    return svg(v,L,T,lo,hi,e,w,t=t,img=im,dy=r["d"]),r
CSS="""<meta charset=utf8><style>*{box-sizing:border-box}body{margin:0;padding:44px;width:1500px;background:#faf7f1;font:22px/1.4 Inter,'DejaVu Sans',sans-serif;color:#2b241c}h1{font-size:44px;margin:0 0 6px;letter-spacing:-.5px}h2{font-size:28px;margin:0 0 4px}p{margin:4px 0}.s{color:#6b6055}.g{display:grid;gap:18px;margin-top:22px}.c{background:#fff;border:1px solid #e6dccb;border-radius:16px;padding:18px}.n{display:inline-block;background:#2b241c;color:#fff;border-radius:9px;padding:1px 11px;margin-right:8px}svg{display:block;margin:8px auto;max-width:100%}.ok{color:#0b7a4b;font-weight:700}.no{color:#b3361e;font-weight:700}.mid{color:#8a6100;font-weight:700}table{border-collapse:collapse;width:100%}td,th{padding:9px 10px;border-bottom:1px solid #e6dccb;text-align:left;vertical-align:top}</style>"""
V={"0":("no","Тонкая болтается, толстую распирает"),"1":("ok","Лучшая: из неё сделаны стандарты 1–5"),"2":("mid","Держит, но толстая идёт очень туго"),"3":("mid","Очень туго"),"4":("no","Очень туго, стенка перегружена"),"5":("mid","Держит, но выгибает деталь"),"6":("no","Не держит, шип просто встаёт косо"),"7":("mid","Короткий треснет. Длинный стал гамаком, 6"),"8":("no","Качается, мостики перегружены"),"9":("no","Треснет"),"10":("no","Треснет"),"11":("no","Треснет"),"12":("mid","Держит, но туго и поры слабят стенку"),"13":("no","Усы короткие, треснут"),"14":("no","Усы короткие, треснут"),"15":("no","Цел, но держит слабо, качается"),"16":("no","Не держит"),"17":("no","Держит слабо"),"18":("no","Пружинки треснут"),"19":("no","Не держит"),"20":("no","Держит слабо, качается")}
A=json.load(open("all20.json"));h=CSS+'<h1>20 форм прорези и нынешняя</h1><p class=s>Шип 8,6 мм, фанера 3 мм. Каждая форма посчитана на пяти толщинах от 2,85 до 3,15 мм и на трёх направлениях волокон. Синее: шип. Держит: сила, с которой шип выдёргивается (10 Н это примерно 1 кг). Нагрузка на дерево: 100 % это граница, выше риск трещины.</p><div class=g style="grid-template-columns:repeat(4,1fr)">'
for n,t,f in SH:
    a=np.array(A[n]);F=a[:,:,0];e=max(a[:,:,1].max(),a[:,:,2].max())/.8*100;c,v=V[n];h+=f'<div class=c style="padding:12px 14px"><b style="font-size:20px"><span class=n style="font-size:18px">{n}</span>{t}</b>{svg(soft(f(8.6,3.),.2,.1),8.6,3.,2.4,4.6,3.2,300)}<div style="font-size:17px">Держит на 2,85: <b>{F[:,0].min():.0f} Н</b>, на 3,15: <b>{F[:,-1].max():.0f} Н</b><br>Нагрузка на дерево: <b>{e:.0f} %</b><br><span class={c}>{v}</span></div></div>'
open("p1.html","w").write(h+'</div>')
E1=lambda x:x
R={T:{r[0][0]:np.array(r[1]) for r in json.load(open(f"final{T}.json"))} for T in(3,2)}
K=[(1,"Три бугорка","несущий 10","Несёт вес и держит угол","Стенки, дно, рамы, опоры, ручка","Две точки с одной стороны, одна напротив: шип стоит на трёх точках и не качается. Бугорок вминается в шип на доли миллиметра."),
(2,"Лёгкие бугорки","буквы 8.6 лёгкий","Много шипов входят сразу","Буквы криптекса, спицы, зубцы по кругу","То же, но бугорки ниже: деталь с десятью шипами можно надеть руками. Крайние и ключевой шип делаем по стандарту 1, они и держат всё кольцо."),
(3,"Бугорки с одной стороны","короткий 4.7 один","Узкое место или короткий шип","Мостики втулки, прорези у самого края","Бугорки стоят только там, где дерева много. Нужна, если до края меньше 3 мм. Тонкая стенка остаётся гладкой, её ничто не ломает."),
(4,"Открытая прорезь","открытая 9","Детали крест-накрест","Решётки, рёбра корпуса, гребёнка","Бугорки сдвинуты вглубь: губы у входа не расходятся и не откалываются. Губа не уже 6 мм, у фанеры 2 мм не уже 8."),
(5,"Пять бугорков","длинный 16","Длинный шип от 14 мм","Борта, палубы, длинные стенки","Точки идут вразбежку, примерно через 5 мм. Стенку не ведёт, даже если толщина по длине гуляет."),
(6,"Гамак","съёмный 8.6 b1.0 t6.0","Снимают и ставят много раз","Крышки, таблички, сменные детали","Стенка висит на двух длинных концах и пружинит, а не мнётся. Держит мягко и веса не несёт. Нужно место: 22 мм в длину и 4 мм вглубь.")]
h=CSS+'<h1>Стандарт посадки karlo_design</h1><p class=s>Форму выбирает не изделие, а работа узла. Все углы круглые. Данные расчёта для фанеры 3 мм, толщина от 2,85 до 3,15.</p><div class=g style="grid-template-columns:1fr 1fr">'
for i,t,k,r,ex,why in K:
    a=R[3][k];F=a[:,:,0];e=max(a[:,:,1].max(),a[:,:,2].max())/.8*100;L=trial.STD[i][1];v=trial.real(i,3.)
    h+=f'<div class=c><h2><span class=n>{i}</span>{t}</h2><p><b>{r}.</b> <span class=s>{ex}</span></p>{svg(v,L,3.,2.4 if i==3 else 5. if i==4 else 3.4,4.6,8 if i==6 else 3.5,600,open_=i==4)}<p>{why}</p><p style="font-size:19px">Держит: на тонкой <b>{F[:,0].min():.0f} Н</b>, на обычной <b>{F[:,2].min():.0f}–{F[:,2].max():.0f} Н</b>, на толстой <b>{F[:,-1].min():.0f}–{F[:,-1].max():.0f} Н</b>. Нагрузка на дерево: <b>{e:.0f} %</b></p></div>'
h+='''</div><div class=c style="margin-top:18px"><h2>Где бугорки не ставим</h2><p><b>7. Подвижное.</b> Ползун, задвижка, колесо: гладкие стенки и зазор 0,2 мм.</p><p><b>8. Оси и зубочистки.</b> Отверстие-звёздочка, как уже сделано.</p></div>'''
open("p2.html","w").write(h)
# page 3: before / after
old=soft(slot(10.,2.96/2,2.96/2),.2,.1).buffer(0);new=trial.real(1,3.)
h=CSS+'<h1>Что меняется: пример на одном шипе</h1><p class=s>Шип 10 мм в стенке. Слева прорезь как сейчас, справа стандарт 1. Чем краснее дерево, тем сильнее оно нагружено.</p><div class=g style="grid-template-columns:190px 1fr 1fr;align-items:center"><div></div><h2 style="text-align:center">Сейчас</h2><h2 style="text-align:center">Три бугорка</h2>'
D=[-.15,-.075,0,.075,.15];cur=[];nw=[]
for d,l in((-.15,"Шпон тоньше<br>2,85 мм"),(0,"Ровно<br>3,00 мм"),(.15,"Шпон толще<br>3,15 мм")):
    h+=f"<h2>{l}</h2>"
    for v in(old,new):
        s,r=stress(v,10.,3.,3+d,3.4,4.4,3.5,560);F=r["F"];g=max(0,(2.96-3-d)) if v is old else 0;tx=f'<span class=no>Болтается: щель {g:.2f} мм'.replace(".",",") if F<.5 else f'<span class={"no" if r["eps"]>.8 else "ok" if v is new else "mid"}>Держит {F:.0f} Н, нагрузка на дерево {r["eps"]/.8*100:.0f} %';h+=f'<div class=c style="padding:10px;text-align:center">{s}{tx}</span></div>'
def rng(k,n): a=R[3][k][:,:,0];return a.min(0),a.max(0)
W,HH=1000,330;X=lambda d:110+(d+.15)/.3*820;Y=lambda f:HH-50-min(f,230)/230*250
def band(k,c):
    a,b=rng(k,0);return f'<polygon points="{" ".join(f"{X(d):.0f},{Y(q):.0f}" for d,q in zip(D,b))} {" ".join(f"{X(d):.0f},{Y(q):.0f}" for d,q in list(zip(D,a))[::-1])}" fill="{c}" fill-opacity=".28" stroke="{c}" stroke-width="3" stroke-linejoin="round"/>'
h+='</div><div class=c style="margin-top:20px"><h2>Сколько держит при разной толщине, шип 8,6 мм</h2>'+f'<svg viewBox="0 0 {W} {HH}" width="1300" style="font-size:17px">'+"".join(f'<line x1=110 x2=930 y1={Y(f)} y2={Y(f)} stroke="#e6dccb"/><text x=98 y={Y(f)+6} text-anchor=end fill="#6b6055">{f} Н</text>' for f in(0,50,100,150,200))+band("сейчас 8.6","#eb6834")+band("буквы 8.6 ключ","#2a78d6")+"".join(f'<text x={X(d)} y={HH-22} text-anchor=middle fill="#6b6055">{str(round(3+d,3)).replace(".",",")}</text>' for d in D)+f'<text x={X(.05)} y={Y(185)} text-anchor=end>как сейчас: от нуля сразу к распору</text><text x={X(-.14)} y={Y(48)}>три бугорка: держит всегда</text></svg><p class=s>Ширина полосы: разброс из-за направления волокон и твёрдости дерева. Это расчёт, свойства берёзы взяты из справочных данных. Точную цифру даст пробник.</p></div>'
h+='<div class=c style="margin-top:18px"><h2>Пример: криптекс</h2><table><tr><th>Узел<th>Работа<th>Стандарт</tr><tr><td>Буквы в кольцах<td>10 шипов сразу<td>2, а ключевая буква 1</tr><tr><td>Дно, стенки ящичка<td>держат форму<td>1</tr><tr><td>Мостики втулки<td>короткий шип, 2,4 мм дерева у края<td>3</tr><tr><td>Ручка и шейка<td>несёт нагрузку, с одной стороны тонко<td>3</tr><tr><td>Задвижка, вращение колец<td>движется<td>7, гладко</tr></table></div>'
open("p3.html","w").write(h)
