/* The main pages get their texts by script, so their HTML was empty for whoever reads without it (many search robots, previews, a browser with scripts off).
   This writes the ENGLISH texts (the default language) into the empty places of the HTML; site.js replaces them with the visitor's language as before.
   Run after a change of the English texts: node tools/seo/bake.cjs   (then python3 tools/seo/heads.py) */
const {chromium} = require("playwright"), {spawn} = require("child_process"), fs = require("fs"), path = require("path"), R = path.join(__dirname, "../.."), PORT = 8897;
const PAGES = ["index", "production", "workshop", "medialab", "about", "creator"];
const NOT = /^rv\d|^f_|^o_/;   // reviews with people's names and form labels stay with the script
const esc = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
(async () => {
  const sv = spawn("python3", ["-m", "http.server", String(PORT), "-d", R], {stdio:"ignore"}); await new Promise(r => setTimeout(r, 800)); const b = await chromium.launch();
  for(const n of PAGES){ const f = `${R}/${n}.html`; let s = fs.readFileSync(f, "utf8"), k = 0; const p = await b.newPage(); await p.route(u => u.hostname !== "localhost", r => r.abort()); await p.goto(`http://localhost:${PORT}/${n}.html?lang=en`);
    const keys = [...new Set([...s.matchAll(/data-(?:i18n|i18n-html|list)="([^"]+)"/g)].map(m => m[1]).concat([...s.matchAll(/data-i18n-attr="([^"]+)"/g)].flatMap(m => m[1].split(";").map(x => x.split(":")[1]))))];
    const T = await p.evaluate(ks => Object.fromEntries(ks.map(x => [x, KD.t(x)])), keys); await p.close();
    const good = (key, v) => v && !NOT.test(key) && !/€/.test(JSON.stringify(v)), a = s.indexOf("<main"), z = s.indexOf("</main>"); let m = s.slice(a, z);
    m = m.replace(/(<(\w+)\b[^>]*?\sdata-i18n="([^"]+)"[^>]*>)(<\/\2>)/g, (x, o, t, key, c) => typeof T[key] === "string" && good(key, T[key]) && !/\shidden/.test(o) ? (k++, o + esc(T[key]) + c) : x);
    m = m.replace(/(<(\w+)\b[^>]*?\sdata-i18n-html="([^"]+)"[^>]*>)(<\/\2>)/g, (x, o, t, key, c) => typeof T[key] === "string" && good(key, T[key]) ? (k++, o + T[key] + c) : x);
    m = m.replace(/(<(\w+)\b[^>]*?\sdata-list="([^"]+)"[^>]*>)(<\/\2>)/g, (x, o, t, key, c) => Array.isArray(T[key]) && good(key, T[key]) ? (k++, o + T[key].map(v => Array.isArray(v) ? `<li><span>${esc(v[0])}<small>${esc(v[1])}</small></span></li>` : `<li>${esc(v)}</li>`).join("") + c) : x);
    m = m.replace(/<img\b[^>]*>/g, x => { const q = x.match(/data-i18n-attr="(?:[^"]*;)?alt:([^";]+)/); return q && /\salt=""/.test(x) && T[q[1]] ? (k++, x.replace(/\salt=""/, () => ` alt="${esc(T[q[1]]).replace(/"/g, "&quot;")}"`)) : x; });
    fs.writeFileSync(f, s.slice(0, a) + m + s.slice(z)); console.log(n, k, "places"); }
  await b.close(); sv.kill();
})();
