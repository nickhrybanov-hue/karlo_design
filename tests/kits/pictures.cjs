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
  const kinds = ["lamp", "car", "moto", "bike", "dino", "plane", "tree", "house", "tank", "ship", "room", "park", "blaster", "track", "stadium"].filter(k => !only || only.includes(k));
  {
    await p.evaluate(() => KD3D.load()); await p.waitForFunction(() => window.KDR && KDR.ok);
    for(const k of kinds) for(const [w, h, s] of [[900, 675, ""], [220, 165, "-s"]]){
      const u = await p.evaluate(async ([k, w, h, s]) => { const url = await KDR.render({go:"kit", kind:k, params:STM.defaults(k), key:"pic|" + k}, k === "park" || k === "blaster" ? {w:1300, h:975} : {w:s ? 440 : w, h:s ? 330 : h}); const i = new Image(); i.src = url; await i.decode(); const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d"); g.imageSmoothingQuality = "high"; k === "park" ? g.drawImage(i, i.width * .10, i.height * .15, i.width * .82, i.height * .82, 0, 0, w, h) : k === "blaster" ? g.drawImage(i, i.width * .16, i.height * .09, i.width * .8, i.height * .8, 0, 0, w, h) : g.drawImage(i, 0, 0, w, h); return c.toDataURL("image/webp", s ? .8 : .72); }, [k, w, h, s]);
      fs.mkdirSync(ROOT + "/assets/img/kits", {recursive:true}); fs.writeFileSync(`${ROOT}/assets/img/kits/${k}${s}.webp`, Buffer.from(u.split(",")[1], "base64")); }
    /* the rides of the park: square photos for the cards of the menu (kd-park-menu.js) */
    if(kinds.includes("park")) for(const ty of await p.evaluate(() => KDPark.TYPES)){
      const u = await p.evaluate(async ty => { const url = await KDR.render({go:"kit", kind:"park", params:Object.assign(STM.defaults("park"), {type:ty}), key:"pic|park" + ty}, {w:900, h:900}); const i = new Image(); i.src = url; await i.decode(); const c = document.createElement("canvas"); c.width = c.height = 240; const g = c.getContext("2d"); g.imageSmoothingQuality = "high"; g.filter = "contrast(1.28) saturate(1.25)"; g.drawImage(i, i.width * .14, i.height * .21, i.width * .73, i.height * .73, 0, 0, 240, 240); return c.toDataURL("image/webp", .8); }, ty);
      fs.mkdirSync(ROOT + "/assets/img/kits/park", {recursive:true}); fs.writeFileSync(`${ROOT}/assets/img/kits/park/${ty}.webp`, Buffer.from(u.split(",")[1], "base64")); }
    /* the shooters: cards drawn from the real parts, seen straight from the side (from an angle such long thin things are too small to read) */
    if(kinds.includes("blaster")) for(const ty of await p.evaluate(() => KDBlaster.TYPES)){
      const u = await p.evaluate(ty => { const m = STM.build("blaster", Object.assign(STM.defaults("blaster"), {type:ty, sight:ty === "sniper" ? "scope" : "iron", bipod:ty === "mgun" ? "on" : "none"})), F = m.parts.filter(q => !q.rot || Math.abs(q.rot[1] - Math.PI / 2) < .01).map(q => { if(!q.rot) return q; /* a ring or a plate across: from the side a narrow strip */ const y = q.outer.map(v => v[1]), z = q.outer.map(v => -v[0]), x = q.pos[0], a = Math.min(...y), b = Math.max(...y); return Object.assign({}, q, {rot:null, outer:[[x, a], [x + (q.t || 3), a], [x + (q.t || 3), b], [x, b]], holes:[], marks:[], pos:[0, 0, Math.max(...z)]}); }).sort((a, b) => a.pos[2] - b.pos[2]), P = F.flatMap(q => q.outer), xs = P.map(q => q[0]), ys = P.map(q => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), S = 360, k = Math.min((S - 24) / (x1 - x0), (S - 60) / (y1 - y0)), c = document.createElement("canvas"); c.width = c.height = S; const g = c.getContext("2d"), bg = g.createRadialGradient(S / 2, S * .4, 20, S / 2, S / 2, S * .75); bg.addColorStop(0, "#fff8ea"); bg.addColorStop(1, "#e9cfa2"); g.fillStyle = bg; g.fillRect(0, 0, S, S); g.setTransform(k, 0, 0, -k, S / 2 - k * (x0 + x1) / 2, S / 2 + k * (y0 + y1) / 2); g.lineJoin = g.lineCap = "round";
        const path = r => { r.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); }; F.forEach(q => { g.beginPath(); path(q.outer); q.holes.forEach(path); g.shadowColor = "rgba(70,35,8,.45)"; g.shadowBlur = 9; g.shadowOffsetY = 5; g.fillStyle = q.mat === "wood2" ? "#c98a45" : "#efc98c"; g.fill("evenodd"); g.shadowColor = "transparent"; g.strokeStyle = "#6a3c16"; g.lineWidth = 1.5; g.stroke(); if(q.pos[2] > 9) (q.marks || []).forEach(z => { g.beginPath(); if(z.k === "circle") g.arc(z.x, z.y, z.r, 0, 7); else if(z.k === "line") z.pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); else return; g.lineWidth = .8; g.stroke(); }); }); return c.toDataURL("image/webp", .82); }, ty);
      fs.mkdirSync(ROOT + "/assets/img/kits/blaster", {recursive:true}); fs.writeFileSync(`${ROOT}/assets/img/kits/blaster/${ty}.webp`, Buffer.from(u.split(",")[1], "base64")); }
    console.log("pictures", kinds.length * 2);
  }
  await b.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
