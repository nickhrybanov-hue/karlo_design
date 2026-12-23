/* An order from the catalog names the piece: node tests/order-item.cjs [port] [shots dir]. The form's server is replaced: nothing is sent out. */
const {chromium} = require("playwright"), {spawn} = require("child_process"), path = require("path"), port = +process.argv[2] || 8899, out = process.argv[3];
const sv = spawn("python3", ["-m", "http.server", String(port), "-d", path.join(__dirname, "..")], {stdio:"ignore"}); let bad = 0; const ok = (c, t) => { if(!c){ bad++; console.log("  ✗", t); } };
(async () => {
  await new Promise(r => setTimeout(r, 900)); const b = await chromium.launch();
  await Promise.all([["ru", 390], ["fi", 1280], ["uk", 390], ["en", 1280]].map(async ([l, w]) => {
    const c = await b.newContext({viewport:{width:w, height:w < 500 ? 844 : 860}}), p = await c.newPage(), sent = [];
    p.on("pageerror", e => ok(0, l + " error " + e.message));
    await c.route(/script\.google\.com/, r => { sent.push(JSON.parse(r.request().postData())); r.fulfill({json:{ok:true, request:"Z-TEST"}}); });
    await p.goto(`http://localhost:${port}/production.html?lang=${l}`, {waitUntil:"domcontentloaded"}); await p.waitForSelector(".cg-card[data-p]", {state:"attached", timeout:30000});
    await p.evaluate(l => KD.setLang && KD.setLang(l), l); await p.evaluate(() => document.querySelectorAll(".cg-card:not(.cg-s)")[3].click()); await p.waitForSelector(".cg-dlg[open]");
    const no = await p.textContent(".cg-dlg .cg-no"), wa = await p.getAttribute('.cg-dlg a[href*="wa.me"]', "href"); ok(/^№ \d{3}$/.test(no), l + " number"); const n3 = no.slice(2);
    ok(decodeURIComponent(wa).includes(no) && wa.includes("karloworld.com%2Fp%2F" + n3), l + " whatsapp " + decodeURIComponent(wa)); await p.waitForTimeout(500); if(out) await p.screenshot({path:`${out}/oi-${l}-1.png`});
    await p.click(".cg-dlg [data-order]"); await p.waitForSelector(".rq-item:not([hidden])"); await p.waitForTimeout(600); ok((await p.textContent(".rq-item")).includes(no), l + " card in the form"); if(out) await p.screenshot({path:`${out}/oi-${l}-2.png`});
    const send = async () => { await p.fill(".rq [name=name]", "Test"); await p.fill(".rq [name=phone]", "0400000000"); await p.evaluate(() => { const x = document.querySelector(".rq [name=consent]"); if(!x.checked) x.click(); }); await p.click(".rq button[type=submit]"); await p.waitForSelector(".rq-done:not([hidden])", {timeout:15000}); };
    await send(); const d = sent[0]; ok(d.mode === "detail" && d.desc.includes(no) && d.desc.includes("/p/" + n3 + ".html") && d.desc.includes("Быстрая связь") && /^data:image\/jpeg/.test(d.file || "") && d.file_name === `izdelie-${n3}.jpg`, l + " payload " + JSON.stringify(d).slice(0, 500)); if(l === "ru") console.log(d.desc, "|", d.source, "|", d.file_name, d.file.length);
    /* later, the general button: the last seen piece can be taken off, then a plain request goes */
    await p.click(".rq-done [data-rq-close]"); await p.waitForTimeout(400); await p.evaluate(() => document.querySelector("a[data-order=production]").click()); await p.waitForSelector(".rq-item:not([hidden])"); await p.click(".rq-ix"); ok(await p.isHidden(".rq-item"), l + " taken off");
    await send(); ok(sent[1].mode === "quick" && !sent[1].desc, l + " plain " + JSON.stringify(sent[1]));
    await p.click(".rq-done [data-rq-close]"); const h = await p.evaluate(() => { const a = document.querySelector('#contact a[href*="wa.me"]'); a.addEventListener("click", e => e.preventDefault()); a.click(); return a.href; }); ok(h.includes("%2Fp%2F" + n3), l + " contact link " + h);
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), l + " overflow");
    await p.goto(`http://localhost:${port}/p/${n3}.html`); await p.waitForSelector(".cg-dlg[open] .cg-no", {timeout:20000}); ok(await p.textContent(".cg-dlg .cg-no") === no, l + " share link");
    await c.close(); console.log(l, "done");
  })); await b.close();
})().catch(e => { bad++; console.log("FAIL", e.message.slice(0, 600)); }).finally(() => { sv.kill(); console.log(bad ? "BAD " + bad : "OK"); process.exit(bad ? 1 : 0); });
