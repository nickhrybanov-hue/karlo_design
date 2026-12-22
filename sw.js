/* Karlo app — the service worker: the app opens without the internet and stays fresh with it.
   Pages: always from the network, the kept copy only when there is no network. Files with ?v= never change: from the cache.
   Everything else of the site: network first. Never touched: other addresses (Karlo Core, Google), the master's pages, no-store requests, video. */
const C = "karlo-app-1", BASE = ["offline.html", "assets/app/icon-192.png", "favicon.svg"], OFF = /\/(master|admin|lab|engineering|cabinet-demo|karlo-ai-demo)(\.html)?$/;
self.addEventListener("install", e => e.waitUntil(caches.open(C).then(c => c.addAll(BASE)).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C && x.startsWith("karlo-app-")).map(x => caches.delete(x)))).then(() => self.clients.claim())));
const keep = (key, r) => { if(r.ok && r.status === 200 && r.type === "basic"){ const copy = r.clone(); caches.open(C).then(c => c.put(key, copy)).then(trim).catch(() => {}); } return r; };
let n = 0; async function trim(){ if(++n % 40) return; const c = await caches.open(C), k = await c.keys(); for(const x of k.slice(0, Math.max(0, k.length - 450))) if(!BASE.some(b => x.url.endsWith(b))) await c.delete(x); }
self.addEventListener("fetch", e => {
  const q = e.request, u = new URL(q.url);
  if(q.method !== "GET" || u.origin !== location.origin || q.cache === "no-store" || q.headers.has("range") || OFF.test(u.pathname) || /\.(mp4|webm|apk)$/.test(u.pathname)) return;
  if(q.mode === "navigate"){ const key = u.origin + (u.pathname === "/" ? "/index.html" : u.pathname);
    e.respondWith(fetch(q).then(r => keep(key, r)).catch(async () => await caches.match(key) || await caches.match("offline.html"))); return; }
  if(u.searchParams.has("v")){ e.respondWith(caches.match(q).then(r => r || fetch(q).then(x => keep(q, x)))); return; }
  e.respondWith(fetch(q).then(r => keep(q, r)).catch(async () => await caches.match(q) || Response.error()));
});
