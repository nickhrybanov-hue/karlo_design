/* the site in an office or a school: other hosts blocked, a filter page instead of our answer, memory switched off, an old browser.
   And: nothing is asked from other companies while a page opens. Run: node tests/office.cjs */
const {chromium} = require("playwright"), {spawn} = require("child_process"), P = 8876, B = "http://localhost:" + P + "/";
let bad = 0; const ok = (n, c, x = "") => { if(!c) bad++; console.log(c ? "ok  " : "FAIL", n, c ? "" : x); };
(async () => {
  const s = spawn("python3", ["-m", "http.server", String(P), "-d", require("path").join(__dirname, "..")], {stdio:"ignore"}); await new Promise(r => setTimeout(r, 800));
  const b = await chromium.launch();
  const page = async (opt, f) => { const c = await b.newContext(opt), p = await c.newPage(); p.errs = []; p.on("pageerror", e => p.errs.push(e.message.slice(0, 140))); try{ await f(p); }catch(e){ ok("run", false, e.message.slice(0, 200)); } await c.close(); };
  const out = [];
  const cases = ["blocked", "filter", "nostore", "old"].flatMap((k, i) => [["ru", "fi", "uk", "en"][i], ["ru", "fi", "uk", "en"][(i + 1) % 4]].map((l, n) => () => page({viewport:n ? {width:390, height:844} : {width:1280, height:900}}, async p => {
    const T = k + " " + l + (n ? " 390" : " 1280"); let joined = 0;
    if(k === "nostore") await p.addInitScript(() => { for(const x of ["localStorage", "sessionStorage"]) Object.defineProperty(window, x, {configurable:true, get(){ throw new DOMException("denied", "SecurityError"); }}); });
    if(k === "old") await p.addInitScript(() => { delete AbortSignal.timeout; });
    await p.route(u => u.hostname !== "localhost", r => { const u = r.request().url(), H = {"access-control-allow-origin":"*", "access-control-allow-headers":"*"};
      if(k === "blocked") return r.abort();
      if(k === "filter") return r.fulfill({status:200, contentType:"text/html", headers:H, body:"<h1>Blocked by policy</h1>"});
      if(r.request().method() === "OPTIONS") return r.fulfill({status:204, headers:H});
      if(/api\/join/.test(u)){ joined++; return r.fulfill({status:409, contentType:"application/json", headers:H, body:'{"error":"exists"}'}); }
      return r.fulfill({status:200, contentType:"application/json", headers:H, body:/health/.test(u) ? '{"karlo":"core","version":"1.1.0","seq":1}' : "{}"}); });
    await p.goto(B + "studio.html?lang=" + l); await p.locator('[data-scc-tab="join"]').click({timeout:20000});
    await p.locator('#sccForm [name="who"][value="adult"]').check();
    for(const [x, v] of [["first", "T"], ["contact", "a@b.fi"], ["pw", "secret1"], ["pw2", "secret1"]]) await p.fill('#sccForm [name="' + x + '"]', v);
    await p.check('#sccForm [name="consent"]'); await p.click(".scc-go"); await p.waitForFunction(() => { const m = document.querySelector(".scc-msg"); return m && m.textContent; }, null, {timeout:20000}); await p.waitForTimeout(500);
    const way = await p.locator(".scc-way").isVisible();
    if(k === "blocked" || k === "filter") ok(T + ": says what to do instead", way); else ok(T + ": the server's answer arrives, no network hint", joined === 1 && !way, joined + " " + way);
    ok(T + ": no errors, no sideways scroll", !p.errs.length && await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), p.errs.join(" | "));
    if(process.env.SHOT) { await p.locator(".scc-go").scrollIntoViewIfNeeded(); await p.screenshot({path:process.env.SHOT + "/office-" + k + "-" + l + ".png"}); }
  })));
  const PG = ["index", "production", "workshop", "medialab", "about", "studio", "box", "account", "app", "constructor", "game", "privacy", "creator", "podarki", "avaimenpera-nimella", "puurasia-omilla-mitoilla", "haalahja-puusta", "valmistujaislahja", "elokuvakurssi-lapsille-tampere", "masterskaya-dlya-detey-tampere", "master"];
  const opens = PG.map((f, i) => () => page({viewport:i % 2 ? {width:390, height:844} : {width:1280, height:900}}, async p => { const H = new Set();
    await p.route(u => u.hostname !== "localhost", r => { H.add(new URL(r.request().url()).hostname); r.abort(); });
    await p.goto(B + f + ".html?lang=" + ["ru", "fi", "uk", "en"][i % 4]); await p.waitForTimeout(1500); await p.mouse.wheel(0, 3000); await p.waitForTimeout(700);
    const alien = [...H].filter(h => !/(^|\.)karloworld\.com$/.test(h)); ok(f + ": asks only our own addresses", !alien.length, alien.join(" ")); ok(f + ": own fonts", await p.evaluate(() => document.fonts.ready.then(() => [...document.fonts].some(x => x.status === "loaded" && /Manrope/.test(x.family)))));
    ok(f + ": no errors", !p.errs.length, p.errs.join(" | "));
    if(process.env.SHOT && /index|medialab|production/.test(f)){ await p.evaluate(f => { const e = f === "medialab" && document.querySelector(".ig-tap"); if(e) e.scrollIntoView({block:"center"}); else scrollTo(0, 0); }, f); await p.waitForTimeout(900); await p.screenshot({path:process.env.SHOT + "/office-" + f + ".png"}); } }));
  const Q = cases.concat(opens); await Promise.all([0, 1, 2].map(async () => { while(Q.length) await Q.shift()(); }));
  await b.close(); s.kill(); console.log(bad ? bad + " FAILED" : "all good"); process.exit(bad ? 1 : 0);
})();
