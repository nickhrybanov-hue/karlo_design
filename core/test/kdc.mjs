/* The site's side (assets/js/kd-core.js, window.KDC) against a real core: works, pictures, the master's stars.
   Run: node core/test/kdc.mjs   (Node 22+, port 8831; the browser is imitated with a few globals) */
import {spawn} from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import vm from "node:vm";

const here = path.dirname(new URL(import.meta.url).pathname), tmp = fs.mkdtempSync(path.join(os.tmpdir(), "karlo-kdc-"));
const URL0 = "http://127.0.0.1:8831";
let fails = 0;
const ok = (c, msg) => { console.log((c ? "  ✓ " : "  ✗ ") + msg); if(!c) fails++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const proc = spawn(process.execPath, ["--no-warnings", path.join(here, "..", "node.mjs")], {stdio:["ignore", "ignore", "inherit"],
  env:{...process.env, CORE_KEY:"k" + Math.random(), TOKEN_KEY:"t" + Math.random(), NODE_NAME:"kdc", PORT:"8831", DATA_DIR:path.join(tmp, "c"), ADMINS:"master@karlo.fi", SYNC_SECONDS:"3600", LAUNCH:"2000-01-01T00:00:00Z"}});
/* one «browser tab» = one KDC with its own storage */
function tab(){
  const mem = new Map(), store = {getItem:k => (mem.has(k) ? mem.get(k) : null), setItem:(k, v) => mem.set(k, String(v)), removeItem:k => mem.delete(k)};
  const ctx = {window:{KD_CORES:[URL0]}, document:{dispatchEvent(){}}, CustomEvent:class{}, localStorage:store, sessionStorage:store,
    fetch, AbortSignal, URL, setTimeout, console, Promise, Object, Array, JSON, Error, Map, String, Math};
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(here, "..", "..", "assets", "js", "kd-core.js"), "utf8"), ctx);
  return ctx.window.KDC;
}
const WEBP = "data:image/webp;base64,UklGRiQAAABXRUJQVlA4IBgAAAAwAQCdASoBAAEAAwA0JaQAA3AA/vuUAAA=";
const JPEG = "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=";

try{
  for(let i = 0; i < 50; i++){ try{ if((await fetch(URL0 + "/core/health")).ok) break; }catch(e){} await sleep(100); }
  const S = tab(), M = tab();
  await S.ready; await S.pw.join("misha@karlo.fi", "secret1", "Миша", "");
  await M.ready; await M.pw.join("master@karlo.fi", "master1", "Карло", "");
  ok(S.user && M.admin, "a student and the master are signed in");
  const w = await S.works.put({id:"mkabc123", name:{en:"Box", ru:"Шкатулка"}, kind:"box", status:"parent", sheets:1, created:Date.now(), thumb:WEBP});
  ok(w.thumb === WEBP && /^[0-9a-f]{64}$/.test(w.thumbHash) && w.photo === "" && w.photoHash === "", "put → the saved work; the new thumbnail is shown at once, its fingerprint in thumbHash");
  const l = await S.works.list();
  ok(l.length === 1 && l[0].id === "mkabc123" && l[0].thumb === WEBP, "list → the works with displayable pictures");
  const d = await S.works.put(Object.assign({}, l[0], {status:"done", photo:JPEG}));
  ok(d.status === "done" && d.thumbHash === w.thumbHash && /^[0-9a-f]{64}$/.test(d.photoHash), "the same object sent back keeps the thumbnail (sent as its fingerprint)");
  ok((await S.student.stars()).length === 1, "a finished work with a photo gives one star (the cache is cleared after writing)");
  const all = await M.student.all(), me = all.find(s => s.first === "Миша");
  ok(me.works.length === 1 && me.works[0].photo === d.photoHash && me.stars.length === 1, "the master sees works (fingerprints) and stars");
  const pic = await M.picture(me.works[0].photo);
  ok(/^blob:/.test(pic), "KDC.picture(hash) gives the master a picture URL");
  ok((await M.student.setStars(me.uid, 4)).length === 4, "setStars up to 4");
  S.refresh();
  ok((await S.student.stars()).length === 4, "the student sees 4 stars");
  ok((await M.student.setStars(me.uid, 1)).every(s => s.note === "work:mkabc123"), "setStars down to 1 keeps the work star");
  await S.works.remove("mkabc123");
  ok((await S.works.list()).length === 0 && (await S.student.stars()).length === 0, "remove → the work and its star are gone");
  let bad = null; try{ await S.works.put({id:"X"}); }catch(e){ bad = e.code; }
  ok(bad === "kd/work-id", "a bad id is refused before asking the core");
}catch(e){ console.error(e); fails++; }
proc.kill("SIGKILL");
fs.rmSync(tmp, {recursive:true, force:true});
console.log(fails ? `\n${fails} FAILED` : "\nALL PASSED");
process.exit(fails ? 1 : 0);
