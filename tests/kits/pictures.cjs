/* Karlo_design — ready pictures of the builders (tiles and the stage before its 3D) . The size ranges: limits.cjs.
   Run after a kit's look has changed: node tests/kits/pictures.cjs
   → assets/img/kits/<kind>.webp (900×675), <kind>-s.webp (220×165) */
const {chromium} = require("playwright"), fs = require("fs"), path = require("path"), http = require("http");
const ROOT = path.resolve(__dirname, "../.."), PORT = 8791;
const TY = {".html":"text/html", ".js":"application/javascript", ".css":"text/css", ".json":"application/json", ".webp":"image/webp", ".svg":"image/svg+xml"};
const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split("?")[0])); if(!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ r.writeHead(404); return r.end(); } r.writeHead(200, {"content-type":TY[path.extname(f)] || "application/octet-stream"}); fs.createReadStream(f).pipe(r); });
(async () => {
  await new Promise(r => srv.listen(PORT, r)); const B = `http://localhost:${srv.address().port}/`;
  const b = await chromium.launch({args:["--use-gl=swiftshader"]}), p = await b.newPage(); await p.route(/api\.karloworld\.com|pollinations|googleapis|script\.google/, r => r.abort());
  await p.goto(B + "studio.html?lang=ru", {waitUntil:"load"}); await p.waitForFunction(() => window.STUDIO && window.KDWork);
  const only = process.argv[2] ? process.argv[2].split(",") : null;   /* e.g. «park» */
  const kinds = ["lamp", "car", "moto", "bike", "dino", "plane", "tree", "house", "tank", "ship", "room", "park"].filter(k => !only || only.includes(k));
  {
    await p.evaluate(() => KD3D.load()); await p.waitForFunction(() => window.KDR && KDR.ok);
    for(const k of kinds) for(const [w, h, s] of [[900, 675, ""], [220, 165, "-s"]]){
      const u = await p.evaluate(async ([k, w, h, s]) => { const url = await KDR.render({go:"kit", kind:k, params:STM.defaults(k), key:"pic|" + k}, k === "park" ? {w:1300, h:975} : {w:s ? 440 : w, h:s ? 330 : h}); const i = new Image(); i.src = url; await i.decode(); const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d"); g.imageSmoothingQuality = "high"; k === "park" ? g.drawImage(i, i.width * .10, i.height * .15, i.width * .82, i.height * .82, 0, 0, w, h) : g.drawImage(i, 0, 0, w, h); return c.toDataURL("image/webp", s ? .8 : .72); }, [k, w, h, s]);
      fs.mkdirSync(ROOT + "/assets/img/kits", {recursive:true}); fs.writeFileSync(`${ROOT}/assets/img/kits/${k}${s}.webp`, Buffer.from(u.split(",")[1], "base64")); }
    /* the rides of the park: square photos for the cards of the menu (kd-park-menu.js) */
    if(kinds.includes("park")) for(const ty of await p.evaluate(() => KDPark.TYPES)){
      const u = await p.evaluate(async ty => { const url = await KDR.render({go:"kit", kind:"park", params:Object.assign(STM.defaults("park"), {type:ty}), key:"pic|park" + ty}, {w:900, h:900}); const i = new Image(); i.src = url; await i.decode(); const c = document.createElement("canvas"); c.width = c.height = 240; const g = c.getContext("2d"); g.imageSmoothingQuality = "high"; g.filter = "contrast(1.28) saturate(1.25)"; g.drawImage(i, i.width * .14, i.height * .21, i.width * .73, i.height * .73, 0, 0, 240, 240); return c.toDataURL("image/webp", .8); }, ty);
      fs.mkdirSync(ROOT + "/assets/img/kits/park", {recursive:true}); fs.writeFileSync(`${ROOT}/assets/img/kits/park/${ty}.webp`, Buffer.from(u.split(",")[1], "base64")); }
    console.log("pictures", kinds.length * 2);
  }
  await b.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
