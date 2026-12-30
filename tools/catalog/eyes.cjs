/* The photo agent's memory of our own catalogue: every picture → 320 numbers and a finger print (assets/js/kd-eye.js) → core/publisher-base.mjs.
   Run after pictures were added to assets/data/catalog.json by hand:  NODE_PATH=/opt/node22/lib/node_modules node tools/catalog/eyes.cjs */
const {chromium} = require("playwright"), fs = require("fs"), path = require("path"), R = path.join(__dirname, "../..");
(async () => {
  const C = JSON.parse(fs.readFileSync(R + "/assets/data/catalog.json")), W = R + "/core/publisher-base.mjs"; if(!fs.existsSync(W)) fs.writeFileSync(W, "export const BASE = [];\n");
  const {read} = await import(R + "/core/publisher.mjs"), b = await chromium.launch(), p = await b.newPage(); await p.addScriptTag({path:R + "/assets/js/kd-eye.js"}); const L = [];
  for(const it of C.items) if(it.kind === "product" && !it.soon) for(const id of [it.id].concat(it.pics || [])){
    const type = read(it.name.ru).type || read(it.name.en).type || {home:"decor", desk:"stand", boxes:"box", kitchen:"stand", gifts:"pendant", holiday:"village", kids:"kit", biz:"sign", pets:"petsign"}[it.group];
    const e = await p.evaluate(async u => { const i = new Image(); i.src = u; await i.decode(); const c = document.createElement("canvas"); c.width = c.height = KDEye.N; const x = c.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(i, 0, 0, KDEye.N, KDEye.N); return KDEye(x.getImageData(0, 0, KDEye.N, KDEye.N).data); }, "data:image/webp;base64," + fs.readFileSync(`${R}/assets/img/catalog/${id}-s.webp`).toString("base64"));
    L.push([it.no, type, it.group, e.v, e.h]);
  }
  await b.close(); fs.writeFileSync(W, "/* made by tools/catalog/eyes.cjs: number, kind, section, the look, the finger print */\nexport const BASE = [\n" + L.map(x => JSON.stringify(x)).join(",\n") + "\n];\n"); console.log(L.length, "pictures");
})();
