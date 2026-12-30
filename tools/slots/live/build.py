import json,collections
D=collections.defaultdict(dict);n=0
for l in open("main.jsonl"):
    r=json.loads(l)
    if "err" not in r:D[r["k"],r["T"]][r["g"]]=r;n+=1
B={}
for (k,T),v in D.items():
    if len(v)<3:continue
    for m in("birch","linden"):
        g=lambda i,q,f:f(v[a]["R"][m][i][q] for a in v);B.setdefault(f"{k}{m}",{})[f"{T:g}"]=[round(.2*max(0,g(i,"N",min)),1) for i in(0,2,4)]+[round(.2/.3*max(0,min(g(i,"dry",min) for i in range(5))),1),round(100*max(max(g(i,"use",max) for i in range(5))/(.7/1.2),max(g(i,"wet",max) for i in range(5))/(.8/1.2))),round(g(4,"P",min))]
h=open("live/page.html").read().replace("/*CORE*/",open("live/core.js").read()).replace("/*GEO*/0",open("geo.json").read()).replace("/*BIG*/0",json.dumps(dict(n=n,all=273,rows=B),separators=(",",":")));open("live/index.html","w").write(h);print(n,len(h))
