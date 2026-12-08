/* Karlo Core — the GUARDIAN on Google Drive (Google Apps Script, free, runs on the master's own Google account).
   Every 15 minutes it pulls the journal and the photos from the living cores and keeps a full copy on Drive
   (folder «Karlo Core — хранитель»): every event checked by its sha256, chained in its own journal.
   It also answers like a core (read-only), so a new core can be born from it even if every other core is gone:
   put its web-app address into the new core's PEERS.

   Setup (once): script.google.com → New project → paste this file → Project settings → Script properties:
     CORE_KEY = the same key as the cores,  PEERS = core addresses separated by spaces,  NODE_NAME = google-guardian
   Run `setup` once (allow access to Drive), then Deploy → New deployment → Web app → Execute as: Me, Who has access: Anyone.
   The web app shows nothing without the CORE_KEY. */

var FOLDER = "Karlo Core — хранитель", BATCH = 300, BUDGET_MS = 270000;

function props_(){ return PropertiesService.getScriptProperties(); }
function hex_(bytes){ var s = ""; for(var i = 0; i < bytes.length; i++){ var b = (bytes[i] + 256) % 256; s += (b < 16 ? "0" : "") + b.toString(16); } return s; }
function sha_(v){ return typeof v === "string" ? hex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, v, Utilities.Charset.UTF_8))
                                               : hex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, v)); }
function eventId_(e){ return sha_(JSON.stringify([e.at, e.node, e.type, e.data, e.nonce])); }
function same_(a, b){ if(typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false; var d = 0; for(var i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; }

function sub_(parent, name){ var it = parent.getFoldersByName(name); return it.hasNext() ? it.next() : parent.createFolder(name); }
function root_(){ var it = DriveApp.getFoldersByName(FOLDER); return it.hasNext() ? it.next() : DriveApp.createFolder(FOLDER); }
function readJson_(folder, name, dflt){ var it = folder.getFilesByName(name); return it.hasNext() ? JSON.parse(it.next().getBlob().getDataAsString()) : dflt; }
function writeJson_(folder, name, obj){
  var it = folder.getFilesByName(name), s = JSON.stringify(obj);
  if(it.hasNext()) it.next().setContent(s); else folder.createFile(name, s, "application/json");
}
/* state.json: {seq, head, files:[{a,b,id}], cursors:{url:seq}, missing:[hash]};  ids.json: [event ids] */
function load_(){
  var r = root_();
  return {root:r, events:sub_(r, "events"), photos:sub_(r, "photos"),
    st:readJson_(r, "state.json", {seq:0, head:"genesis", files:[], cursors:{}, missing:[]}), ids:readJson_(r, "ids.json", [])};
}
function save_(S){ writeJson_(S.root, "state.json", S.st); writeJson_(S.root, "ids.json", S.ids); }

function setup(){
  load_();
  ScriptApp.getProjectTriggers().forEach(function(t){ if(t.getHandlerFunction() === "pull") ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger("pull").timeBased().everyMinutes(15).create();
  pull();
}

/* ---------- pulling from the cores ---------- */
function pull(){
  var P = props_(), key = P.getProperty("CORE_KEY") || "", peers = String(P.getProperty("PEERS") || "").split(/[\s,]+/).filter(function(u){ return /^https?:\/\//.test(u); });
  if(!key || !peers.length) throw new Error("Set CORE_KEY and PEERS in Script properties");
  var lock = LockService.getScriptLock(); if(!lock.tryLock(10000)) return;
  try{
    var S = load_(), known = {}, t0 = Date.now(), report = [];
    S.ids.forEach(function(id){ known[id] = 1; });
    peers.forEach(function(url){
      url = url.replace(/\/+$/, "");
      var cur = S.st.cursors[url] || 0, got = 0, batch = [];
      try{
        while(Date.now() - t0 < BUDGET_MS){
          var r = UrlFetchApp.fetch(url + "/core/pull?after=" + cur + "&limit=" + BATCH, {headers:{"x-core-key":key}, muteHttpExceptions:true});
          if(r.getResponseCode() !== 200) throw new Error("pull " + r.getResponseCode());
          var j = JSON.parse(r.getContentText());
          for(var i = 0; i < j.events.length; i++){
            var e = j.events[i];
            if(e.id !== eventId_(e)) throw new Error("bad event " + e.id);            /* changed on the way */
            cur = e.seq;
            if(known[e.id]) continue;
            known[e.id] = 1; S.ids.push(e.id);
            var hash = sha_(S.st.head + e.id);
            batch.push({seq:++S.st.seq, id:e.id, at:e.at, node:e.node, type:e.type, data:e.data, nonce:e.nonce, prev:S.st.head, hash:hash});
            S.st.head = hash; got++;
            var d = JSON.parse(e.data), h = e.type === "post.new" ? d.img : e.type === "acc.set" ? d.photo : "";
            if(h && /^[0-9a-f]{64}$/.test(h)) S.st.missing.push(h);
          }
          if(batch.length >= BATCH || j.events.length < BATCH){ flush_(S, batch); batch = []; }
          S.st.cursors[url] = cur; save_(S);
          if(j.events.length < BATCH) break;
        }
        flush_(S, batch); S.st.cursors[url] = cur; save_(S);
        photos_(S, url, key, t0);
        report.push(url + ": +" + got);
      }catch(err){ flush_(S, batch); save_(S); report.push(url + ": " + err); }
    });
    save_(S);
    P.setProperty("LAST_RUN", new Date().toISOString() + " " + report.join("; "));
  }finally{ lock.releaseLock(); }
}
function flush_(S, batch){
  if(!batch.length) return;
  var a = batch[0].seq, b = batch[batch.length - 1].seq;
  var f = S.events.createFile("events-" + ("000000000" + a).slice(-9) + "-" + ("000000000" + b).slice(-9) + ".json", JSON.stringify(batch), "application/json");
  S.st.files.push({a:a, b:b, id:f.getId()});
  batch.length = 0;
}
function photos_(S, url, key, t0){
  var still = [], seen = {};
  S.st.missing.forEach(function(h){
    if(seen[h]) return; seen[h] = 1;
    if(S.photos.getFilesByName(h).hasNext()) return;
    if(Date.now() - t0 > BUDGET_MS){ still.push(h); return; }
    var r = UrlFetchApp.fetch(url + "/core/blob/" + h, {headers:{"x-core-key":key}, muteHttpExceptions:true});
    if(r.getResponseCode() !== 200){ still.push(h); return; }
    var bytes = r.getContent();
    if(sha_(bytes) !== h){ still.push(h); return; }
    S.photos.createFile(Utilities.newBlob(bytes, r.getHeaders()["Content-Type"] || "application/octet-stream", h));
  });
  S.st.missing = still;
}

/* ---------- answering like a core (read-only): /exec/core/health | /exec/core/pull | /exec/core/blob/<hash> ---------- */
function out_(o){ return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function doGet(e){
  var path = "/" + String((e && e.pathInfo) || "").replace(/^\/+/, ""), q = (e && e.parameter) || {};
  var key = props_().getProperty("CORE_KEY") || "";
  if(!key || !same_(String(q.k || ""), key)) return out_({error:"core-key"});
  var S = load_();
  if(path === "/core/health") return out_({karlo:"core", node:props_().getProperty("NODE_NAME") || "google-guardian", seq:S.st.seq, head:S.st.head,
    guardian:true, lastRun:props_().getProperty("LAST_RUN") || ""});
  if(path === "/core/pull"){
    var after = Math.max(0, +q.after || 0), lim = Math.min(500, Math.max(1, +q.limit || 300)), res = [];
    for(var i = 0; i < S.st.files.length && res.length < lim; i++){
      var f = S.st.files[i]; if(f.b <= after) continue;
      var evs = JSON.parse(DriveApp.getFileById(f.id).getBlob().getDataAsString());
      for(var k = 0; k < evs.length && res.length < lim; k++) if(evs[k].seq > after){
        var x = evs[k]; res.push({seq:x.seq, id:x.id, at:x.at, node:x.node, type:x.type, data:x.data, nonce:x.nonce});
      }
    }
    return out_({node:"google-guardian", events:res});
  }
  var m = /^\/core\/blob\/([0-9a-f]{64})$/.exec(path);
  if(m){
    var it = S.photos.getFilesByName(m[1]); if(!it.hasNext()) return out_({error:"no-blob"});
    var b = it.next().getBlob();
    return out_({b64:Utilities.base64Encode(b.getBytes()), type:b.getContentType()});   /* Apps Script can only answer with text */
  }
  return out_({error:"not-found"});
}
