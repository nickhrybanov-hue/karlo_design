/* Karlo Core on Google — a LIVE core on the master's own Google account (Apps Script, free, no new registration).
   Does what the other cores do: students sign up and sign in, photos, class reports, stars from the master — and it
   keeps in step with the other cores, and the others with it. Same journal, same fingerprints, same passwords and tokens.
   Storage: the journal in a Google Sheet «Karlo Core — журнал» (text cells), photos in the Drive folder «Karlo Core — фото».
   Every request rebuilds the state from the journal (fast enough for a workshop: a few thousand records).

   Apps Script cannot read request headers or answer with a status code or with binary data, so:
   the token (t) and the core key (k) travel in the address or in the body; errors come as {"error":…};
   photos come as {"b64":…}. The site (kd-core.js) and the other cores (app.mjs) know this.

   Setup: see core/README.md → «Ядро на Google». Script properties: CORE_KEY, TOKEN_KEY, PEERS, ADMINS, NODE_NAME. */

var PW_ITER = 100000, DAY = 864e5, PULL = 300;

/* ---------- small tools ---------- */
function P_(){ return PropertiesService.getScriptProperties(); }
function prop_(k){ return P_().getProperty(k) || ""; }
function hexOf_(bytes){ var s = "", i, b; for(i = 0; i < bytes.length; i++){ b = (bytes[i] + 256) % 256; s += (b < 16 ? "0" : "") + b.toString(16); } return s; }
function sha_(v){ return hexOf_(typeof v === "string" ? Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, v, Utilities.Charset.UTF_8)
                                                     : Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, v)); }
function rnd_(n){ var s = ""; while(s.length < n * 2) s += Utilities.getUuid().replace(/-/g, ""); return s.slice(0, n * 2); }
function b64u_(bytes){ return Utilities.base64EncodeWebSafe(bytes).replace(/=+$/, ""); }
function hmac_(msg){ return b64u_(Utilities.computeHmacSha256Signature(msg, prop_("TOKEN_KEY"))); }
function same_(a, b){ if(typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false; var d = 0; for(var i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; }
function str_(v, n){ return String(v == null ? "" : v).trim().slice(0, n); }
function eventId_(e){ return sha_(JSON.stringify([e.at, e.node, e.type, e.data, e.nonce])); }
function out_(o){ return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function loginOf_(contact){
  var c = String(contact || "").trim();
  if(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c)) return {login:c.toLowerCase(), kind:"email", contact:c.toLowerCase()};
  var d = c.replace(/[\s()\-.]/g, "");
  if(!/^(\+|00)?\d{6,16}$/.test(d)) return null;
  d = d.replace(/^\+/, "").replace(/^00/, ""); if(/^0/.test(d)) d = "358" + d.slice(1);
  if(d.length < 8 || d.length > 15) return null;
  return {login:"tel:" + d, kind:"phone", contact:"+" + d};
}
function admins_(){ var s = {}; prop_("ADMINS").split(/[\s,]+/).forEach(function(c){ var l = loginOf_(c); if(l) s[l.login] = 1; }); return s; }

/* ---------- storage ---------- */
function sheet_(){
  var id = prop_("SHEET_ID"), ss = null;
  if(id){ try{ ss = SpreadsheetApp.openById(id); }catch(e){ ss = null; } }
  if(!ss){
    ss = SpreadsheetApp.create("Karlo Core — журнал");
    var sh = ss.getSheets()[0];
    sh.getRange(1, 1, 1000, 9).setNumberFormat("@");                 /* everything as text: ids must not turn into numbers */
    sh.getRange(1, 1, 1, 9).setValues([["seq", "id", "at", "node", "type", "data", "nonce", "prev", "hash"]]);
    P_().setProperty("SHEET_ID", ss.getId());
  }
  return ss.getSheets()[0];
}
function photos_(){
  var id = prop_("PHOTOS_ID"), f = null;
  if(id){ try{ f = DriveApp.getFolderById(id); }catch(e){ f = null; } }
  if(!f){ f = DriveApp.createFolder("Karlo Core — фото"); P_().setProperty("PHOTOS_ID", f.getId()); }
  return f;
}
function rows_(sh){
  var n = sh.getLastRow() - 1; if(n < 1) return [];
  return sh.getRange(2, 1, n, 9).getValues().map(function(r){
    return {seq:+r[0], id:String(r[1]), at:+r[2], node:String(r[3]), type:String(r[4]), data:String(r[5]), nonce:String(r[6]), prev:String(r[7]), hash:String(r[8])};
  });
}
/* the state, rebuilt from the journal with the same rules as app.mjs */
function build_(rows){
  var S = {acc:{}, posts:{}, stars:{}, works:{}, orders:{}, site:{}, ids:{}};
  rows.forEach(function(e){ S.ids[e.id] = 1; apply_(S, e.type, JSON.parse(e.data), e.at); });
  return S;
}
function apply_(S, type, d, at){
  var a, f;
  switch(type){
    case "acc.new":
      a = S.acc[d.uid] || (S.acc[d.uid] = {uid:d.uid, ts:{}, pw_at:0, first:"", last:"", photo:"", motto:"", lang:""});
      if(a.login) break;
      a.login = d.login; a.contact = d.contact; a.kind = d.kind; a.created = at;
      ["first", "last", "lang"].forEach(function(k){ if(a.ts[k] === undefined) a[k] = d[k] || ""; });
      if(a.pw_at <= at){ a.salt = d.salt; a.pw = d.pw; a.pw_at = at; }
      break;
    case "acc.set":
      a = S.acc[d.uid] || (S.acc[d.uid] = {uid:d.uid, ts:{}, pw_at:0, first:"", last:"", photo:"", motto:"", lang:""});
      ["first", "last", "photo", "motto", "lang"].forEach(function(k){ if(k in d && at >= (a.ts[k] || 0)){ a.ts[k] = at; a[k] = String(d[k]); } });
      break;
    case "acc.pw":
      a = S.acc[d.uid]; if(a && a.pw_at <= at){ a.salt = d.salt; a.pw = d.pw; a.pw_at = at; } break;
    case "post.new":
      f = S.posts[d.id] || (S.posts[d.id] = {id:d.id, gone:0});
      f.uid = d.uid; f.img = d.img; f.title = d.title; f.text = d.text; f.day = d.day; f.at = at; break;
    case "post.del": (S.posts[d.id] || (S.posts[d.id] = {id:d.id})).gone = 1; break;
    case "star.new":                         /* two copies of one star keep the earliest time */
      f = S.stars[d.id] || (S.stars[d.id] = {id:d.id, gone:0}); f.uid = d.uid; f.note = d.note; if(f.at == null || at < f.at) f.at = at; break;
    case "star.del": (S.stars[d.id] || (S.stars[d.id] = {id:d.id})).gone = 1; break;
    case "work.set":                         /* a cabinet work: last writer wins, field by field (ties: the bigger value) */
      if(!d.uid || !d.id || !d.f || typeof d.f !== "object") break;
      f = work_(S, d.uid, d.id);
      WORK_FIELDS.forEach(function(k){
        if(!(k in d.f)) return;
        var t = f.ts[k];
        if(t === undefined || at > t || (at === t && cmp_(d.f[k]) > cmp_(f.f[k]))){ f.f[k] = d.f[k]; f.ts[k] = at; f.at = Math.max(f.at, at); }
      });
      break;
    case "ord.set":                          /* a workshop order of the master (the same rules as app.mjs) */
      if(!d.k || !d.f || typeof d.f !== "object") break;
      f = S.orders[d.k] || (S.orders[d.k] = {f:{}, ts:{}, at:0});
      ORDER_FIELDS.forEach(function(k){
        if(!(k in d.f)) return;
        var t = f.ts[k];
        if(t === undefined || at > t || (at === t && cmp_(d.f[k]) > cmp_(f.f[k]))){ f.f[k] = d.f[k]; f.ts[k] = at; f.at = Math.max(f.at, at); }
      });
      break;
    case "site.set":                         /* a setting of the site (the same rules as app.mjs) */
      if(typeof d.k !== "string" || !/^[a-z0-9][a-z0-9_.:\-]{0,95}$/i.test(d.k)) break;
      a = JSON.stringify(d.v === undefined ? null : d.v); f = S.site[d.k];
      if(!f || at > f.at || (at === f.at && a > f.v)) S.site[d.k] = {v:a, at:at};
      break;
    case "work.del":
      work_(S, d.uid, d.id).gone = 1;
      a = workStarId_(d.uid, d.id); (S.stars[a] || (S.stars[a] = {id:a})).gone = 1; break;
  }
}
/* ---------- from which level a piece may be taken (the same rules as app.mjs) ---------- */
var LEVEL_STARS_ = [7, 9, 11, 13, 15], NEED_ = {tank:5, park:3};
function levelOf_(n){ var l = 1; for(var i = 0; i < LEVEL_STARS_.length - 1; i++){ if(n < LEVEL_STARS_[i]) break; n -= LEVEL_STARS_[i]; l++; } return l; }
function kindsOf_(w){ var d = w.design || {}, o = []; [w.kind, d.go === "box" ? "box" : d.kind].forEach(function(k){ if(!k) return; k = k === "chest" ? "box" : String(k); if(o.indexOf(k) < 0) o.push(k); }); return o; }
function held_(S, uid, old, f){
  var was = kindsOf_(old), nw = {kind:"kind" in f ? f.kind : old.kind, design:"design" in f ? f.design : old.design}, top = 1, n = 0;
  kindsOf_(nw).forEach(function(k){ if(was.indexOf(k) >= 0) return; var s = S.site["level:" + k], v = s ? JSON.parse(s.v) : null;
    if(v == null) v = Object.prototype.hasOwnProperty.call(NEED_, k) ? NEED_[k] : 1; top = Math.max(top, Math.min(LEVEL_STARS_.length, Math.round(+v) || 1)); });
  for(var i in S.stars){ if(S.stars[i].uid === uid && !S.stars[i].gone) n++; }
  return levelOf_(n) < top;
}
/* one piece at a time, one a week (the same rule as app.mjs tooSoon) */
function tooSoon_(S, uid, id){
  var now = Date.now(), week = "", L = worksOf_(S, uid);
  for(var i = 0; i < L.length; i++){ if(L[i].id === id) continue; if((L[i].f.status || "parent") !== "done") return "unfinished"; if(now - (+L[i].f.created || 0) < 6 * 864e5) week = "week"; }
  return week;
}
/* ---------- cabinet works (the same rules as app.mjs) ---------- */
var WORK_FIELDS = ["name", "kind", "design", "specs", "sheets", "status", "created", "notified", "paid", "cost", "done", "thumb", "photo", "payRef", "payDemo", "hidden"];
var WORK_DEF = {name:"", kind:"", design:{}, specs:[], sheets:0, status:"parent", created:0, notified:0, paid:0, cost:null, done:0, thumb:"", photo:"", payRef:"", payDemo:false, hidden:false};
function cmp_(v){ return JSON.stringify(v === undefined ? null : v); }
/* ---------- the master's workshop orders (the same rules as app.mjs cleanOrder) ---------- */
var ORDER_FIELDS = ["ply", "kerf", "peg", "sheet", "note", "names", "steps", "state"], ORDER_STATE = ["new", "ready", "sent"];
function orderKey_(k){ k = String(k || ""); return k === "_all" || /^[\w-]{1,40}\/[\w-]{1,80}$/.test(k) ? k : ""; }
function orderOut_(o){ var r = {}, k; if(!o) return r; for(k in o.f) r[k] = o.f[k]; r.at = o.at; return r; }
function cleanOrder_(b){
  var f = {}, k, v;
  if(!b || typeof b !== "object" || (b instanceof Array) || JSON.stringify(b).length > 40960) return {error:"order-size"};
  if("ply" in b){ v = b.ply; if(v == null || v === "") f.ply = null; else { var n = Math.round(+v * 100) / 100; if(!(n >= 1 && n <= 8)) return {error:"order-ply"}; f.ply = n; } }
  if("kerf" in b){ v = b.kerf; if(v == null || v === "") f.kerf = null; else { var kn = Math.round(+v * 100) / 100; if(!(kn >= 0.05 && kn <= 0.4)) return {error:"order-kerf"}; f.kerf = kn; } }
  if("peg" in b){ v = b.peg; if(v == null || v === "") f.peg = null; else { var pd = Math.round(+v.d * 100) / 100, pz = Math.round(+(v.z || 2.2) * 100) / 100; if((v.f !== "star" && v.f !== "round") || !(pd >= 1 && pd <= 2.2) || !(pz >= 1.8 && pz <= 2.3)) return {error:"order-peg"}; f.peg = {f:v.f, d:pd, z:pz}; } }
  if("sheet" in b){ var z = b.sheet; if(z == null || z === "") f.sheet = null; else { if(!Array.isArray(z) || z.length !== 2 || !(+z[0] >= 100 && +z[0] <= 3000 && +z[1] >= 100 && +z[1] <= 3000)) return {error:"order-sheet"}; f.sheet = [Math.round(+z[0]), Math.round(+z[1])]; } }
  if("note" in b) f.note = str_(b.note, 2000);
  if("names" in b){
    v = b.names || {}; if(typeof v !== "object" || (v instanceof Array) || Object.keys(v).length > 400) return {error:"order-names"};
    f.names = {}; for(k in v) if(/^\d{1,3}$/.test(k) && str_(v[k], 60)) f.names[k] = str_(v[k], 60);
  }
  if("steps" in b){
    v = b.steps; if((v != null && !(v instanceof Array)) || (v || []).length > 120) return {error:"order-steps"};
    if(v == null) f.steps = null;
    else { f.steps = []; for(var j = 0; j < v.length; j++){ var s = v[j] || {}, i = Math.round(+s.i); if(!(i >= 0 && i < 1000)) return {error:"order-steps"};
      var o = {i:i}; if(s.tx != null) o.tx = str_(s.tx, 800); if(s.title != null) o.title = str_(s.title, 120); f.steps.push(o); } }
  }
  if("state" in b){ if(ORDER_STATE.indexOf(b.state) < 0) return {error:"order-state"}; f.state = b.state; }
  return {f:f};
}
function work_(S, uid, id){ var k = uid + "/" + id; return S.works[k] || (S.works[k] = {uid:uid, id:id, f:{}, ts:{}, at:0, gone:0}); }
function workStarId_(uid, id){ return sha_("work:" + uid + ":" + id).slice(0, 20); }
function workOut_(w){ var o = {id:w.id}, k; for(k in WORK_DEF) o[k] = WORK_DEF[k]; for(k in w.f) o[k] = w.f[k]; o.updated = w.at; return o; }
function workSum_(w){ var o = workOut_(w); return {id:o.id, name:o.name, kind:o.kind, status:o.status, sheets:o.sheets, created:o.created, done:o.done, thumb:o.thumb, photo:o.photo}; }
function worksOf_(S, uid){
  var l = []; for(var k in S.works){ var w = S.works[k]; if(w.uid === uid && !w.gone && w.f && Object.keys(w.f).length) l.push(w); }
  return l.sort(function(x, y){ return ((y.f.created || 0) - (x.f.created || 0)) || (y.at - x.at) || (x.id < y.id ? -1 : 1); });
}
function text4_(v, n){
  if(typeof v === "string" || typeof v === "number") return str_(v, n);
  if(v && typeof v === "object" && !(v instanceof Array)){ var o = {}; ["en", "fi", "ru", "uk"].forEach(function(l){ if(l in v) o[l] = str_(v[l], n); }); return o; }
  return undefined;
}
function when_(v){ return v === true ? Date.now() : Math.max(0, Math.min(Date.now() + DAY, Math.round(+v) || 0)); }
/* returns {f} or {error} */
function cleanWork_(b){
  var f = {}, i, k;
  if("name" in b){ f.name = text4_(b.name, 80); if(f.name === undefined) return {error:"work-name"}; }
  if("kind" in b) f.kind = str_(b.kind, 40).replace(/[^\w.-]/g, "");
  if("design" in b){ var d = b.design == null ? {} : b.design; if(typeof d !== "object" || d instanceof Array || JSON.stringify(d).length > 20480) return {error:"work-design"}; f.design = d; }
  if("specs" in b){
    if(!(b.specs instanceof Array) || b.specs.length > 40) return {error:"work-specs"};
    f.specs = [];
    for(i = 0; i < b.specs.length; i++){ var r = b.specs[i]; if(!(r instanceof Array)) return {error:"work-specs"};
      var l = text4_(r[0], 120), v = text4_(r[1], 120); if(l === undefined || v === undefined) return {error:"work-specs"}; f.specs.push([l, v]); }
  }
  if("sheets" in b) f.sheets = Math.max(0, Math.min(50, Math.round(+b.sheets) || 0));
  if("status" in b){ if(["parent", "task", "done"].indexOf(b.status) < 0) return {error:"work-status"}; f.status = b.status; }
  ["created", "notified", "paid", "done"].forEach(function(k2){ if(k2 in b) f[k2] = when_(b[k2]); });
  if("cost" in b){ var c = b.cost;
    if(c == null || c === "") f.cost = null;
    else if(typeof c === "number") f.cost = Math.max(0, Math.min(1e6, Math.round(c * 100) / 100));
    else if(typeof c === "object" && !(c instanceof Array) && JSON.stringify(c).length <= 2048) f.cost = c;
    else return {error:"work-cost"}; }
  if("payRef" in b) f.payRef = str_(b.payRef, 80);
  if("payDemo" in b) f.payDemo = !!b.payDemo;
  if("hidden" in b) f.hidden = !!b.hidden;
  return {f:f};
}
function owns_(S, me, h){
  if(me.photo === h) return true;
  for(var pid in S.posts){ var p = S.posts[pid]; if(p.img === h && p.uid === me.uid) return true; }
  for(var k in S.works){ var w = S.works[k]; if(w.uid === me.uid && (w.f.thumb === h || w.f.photo === h)) return true; }
  return false;
}
function hasPhoto_(h){ return photos_().getFilesByName(h).hasNext(); }
/* a finished work (done + photo) gives one star; the id is the same on every core */
function workStar_(ctx, uid, id){
  var w = ctx.S.works[uid + "/" + id]; if(!w || w.gone || w.f.status !== "done" || !w.f.photo) return;
  var sid = workStarId_(uid, id); if(ctx.S.stars[sid]) return;
  emit_(ctx, "star.new", {id:sid, uid:uid, note:"work:" + id});
}
function workStars_(ctx){ for(var k in ctx.S.works){ var w = ctx.S.works[k]; workStar_(ctx, w.uid, w.id); } }

/* append events (already checked) to the journal and the state; the caller holds the lock */
function append_(sh, S, last, events){
  var prev = last ? last.hash : "genesis", seq = last ? last.seq : 0, add = [];
  events.forEach(function(e){
    if(S.ids[e.id]) return;
    S.ids[e.id] = 1;
    var hash = sha_(prev + e.id); seq++;
    add.push([String(seq), e.id, String(e.at), e.node, e.type, e.data, e.nonce, prev, hash]);
    last = {seq:seq, hash:hash}; prev = hash;
    apply_(S, e.type, JSON.parse(e.data), e.at);
  });
  if(add.length){
    var r = sh.getLastRow() + 1;
    if(sh.getMaxRows() < r + add.length) sh.insertRowsAfter(sh.getMaxRows(), add.length + 1000);
    sh.getRange(r, 1, add.length, 9).setNumberFormat("@").setValues(add);
  }
  return last;
}
function emit_(ctx, type, data){
  var e = {at:Date.now(), node:prop_("NODE_NAME") || "google", type:type, data:JSON.stringify(data), nonce:rnd_(8)};
  e.id = eventId_(e);
  ctx.last = append_(ctx.sh, ctx.S, ctx.last, [e]);
  return e;
}
function open_(){
  var sh = sheet_(), rows = rows_(sh);
  return {sh:sh, S:build_(rows), last:rows.length ? rows[rows.length - 1] : null, rows:rows};
}
function byLogin_(S, login){
  var best = null;
  for(var u in S.acc){ var a = S.acc[u]; if(a.login === login && (!best || a.created < best.created || (a.created === best.created && a.uid < best.uid))) best = a; }
  return best;
}
function photoSave_(dataUrl, max){
  var m = /^data:image\/(jpeg|webp);base64,([A-Za-z0-9+/=]+)$/.exec(String(dataUrl || ""));
  if(!m) return null;
  var bytes = Utilities.base64Decode(m[2]); if(bytes.length > max) return null;
  var u = function(i){ return (bytes[i] + 256) % 256; };
  var jpeg = u(0) === 0xff && u(1) === 0xd8 && u(2) === 0xff;
  var webp = u(0) === 0x52 && u(1) === 0x49 && u(2) === 0x46 && u(3) === 0x46 && u(8) === 0x57 && u(9) === 0x45 && u(10) === 0x42 && u(11) === 0x50;
  if(m[1] === "jpeg" ? !jpeg : !webp) return null;
  var h = sha_(bytes), f = photos_();
  if(!f.getFilesByName(h).hasNext()) f.createFile(Utilities.newBlob(bytes, "image/" + m[1], h));
  return h;
}
function photoOut_(h){
  var it = photos_().getFilesByName(h); if(!it.hasNext()) return out_({error:"no-blob"});
  var b = it.next().getBlob(); return out_({b64:Utilities.base64Encode(b.getBytes()), type:b.getContentType()});
}

/* ---------- tokens (the same as app.mjs, so one sign-in works on every core) ---------- */
function token_(uid){ var p = b64u_(Utilities.newBlob(JSON.stringify({uid:uid, exp:Date.now() + 30 * DAY})).getBytes()); return p + "." + hmac_(p); }
function who_(S, t){
  var parts = String(t || "").split("."); if(parts.length !== 2 || !prop_("TOKEN_KEY")) return null;
  if(!same_(parts[1], hmac_(parts[0]))) return null;
  var o; try{ o = JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(parts[0] + "===".slice((parts[0].length + 3) % 4))).getDataAsString()); }catch(e){ return null; }
  if(!o || o.exp < Date.now()) return null;
  var a = S.acc[o.uid];
  if(!a || !a.login) return {notYet:true};
  a.admin = !!admins_()[a.login];
  return a;
}
function card_(a){ return {uid:a.uid, first:a.first, last:a.last, contact:a.contact, kind:a.kind, photo:a.photo, motto:a.motto, lang:a.lang, createdAt:a.created, admin:!!a.admin}; }
/* a brake for password guessing: 20 tries per login in 10 minutes */
function slow_(login){
  var c = CacheService.getScriptCache(), k = "try:" + sha_(login).slice(0, 32), n = +(c.get(k) || 0) + 1;
  c.put(k, String(n), 600); return n > 20;
}

/* ---------- web app ---------- */
function doGet(e){ return route_("GET", e, {}); }
function doPost(e){
  var b = {}; try{ b = JSON.parse((e && e.postData && e.postData.contents) || "{}"); }catch(x){ return out_({error:"bad-json"}); }
  if(e && e.postData && e.postData.contents && e.postData.contents.length > 1500000) return out_({error:"too-big"});
  return route_("POST", e, b);
}
function route_(m, e, b){
  var path = "/" + String((e && e.pathInfo) || "").replace(/^\/+|\/+$/g, ""), q = (e && e.parameter) || {};
  try{
    /* ---- for the other cores (key in the address) ---- */
    if(path.indexOf("/core/") === 0){
      if(path === "/core/health"){
        var sh0 = sheet_(), n0 = sh0.getLastRow() - 1, lastRow = n0 > 0 ? sh0.getRange(n0 + 1, 1, 1, 9).getValues()[0] : null;
        return out_({karlo:"core", version:"1.1.0-google", node:prop_("NODE_NAME") || "google", seq:lastRow ? +lastRow[0] : 0, head:lastRow ? String(lastRow[8]) : "genesis",
          accounts:(function(A){ var n = 0; for(var u in A) if(A[u].login) n++; return n; })(build_(rows_(sh0)).acc), time:Date.now(), lastSync:prop_("LAST_SYNC")});
      }
      var key = prop_("CORE_KEY"); if(!key || !same_(String(q.k || b.k || ""), key)) return out_({error:"core-key"});
      if(path === "/core/pull"){
        var after = Math.max(0, +q.after || 0), lim = Math.min(500, Math.max(1, +q.limit || PULL));
        var ev = rows_(sheet_()).filter(function(r){ return r.seq > after; }).slice(0, lim)
          .map(function(r){ return {seq:r.seq, id:r.id, at:r.at, node:r.node, type:r.type, data:r.data, nonce:r.nonce}; });
        return out_({node:prop_("NODE_NAME") || "google", events:ev});
      }
      var bm = /^\/core\/blob\/([0-9a-f]{64})$/.exec(path); if(bm) return photoOut_(bm[1]);
      if(path === "/core/sync" && m === "POST") return out_({sync:sync()});
      if(path === "/core/import" && m === "POST") return out_(import_(b));
      if(path === "/core/verify"){
        var prev = "genesis", rows = rows_(sheet_());
        for(var i = 0; i < rows.length; i++){ var r = rows[i];
          if(r.prev !== prev || r.hash !== sha_(prev + r.id) || r.id !== eventId_(r)) return out_({ok:false, at:r.seq}); prev = r.hash; }
        return out_({ok:true, events:rows.length, head:prev});
      }
      return out_({error:"not-found"});
    }

    /* ---- for the site ---- */
    var lock = LockService.getScriptLock(), writing = m === "POST";
    if(writing && !lock.tryLock(25000)) return out_({error:"busy"});
    try{
      var ctx = open_(), S = ctx.S;
      if(path === "/api/site" && !writing){   /* the site's settings (photos stay on the main cores) */
        var site = {}, last = 0;
        for(var sk in S.site){ var sv = JSON.parse(S.site[sk].v); if(sv !== null) site[sk] = sv; last = Math.max(last, S.site[sk].at); }
        return out_({site:site, at:last});
      }
      if(path === "/api/join" && writing){
        var l = loginOf_(b.contact); if(!l) return out_({error:"contact"});
        if(slow_(l.login)) return out_({error:"too-many"});
        var first = str_(b.first, 40), pw = String(b.password || "");
        if(!first) return out_({error:"first"});
        if(pw.length < 6 || pw.length > 200) return out_({error:"weak-password"});
        if(b.consent !== true) return out_({error:"consent"});
        if(byLogin_(S, l.login)) return out_({error:"exists"});
        var uid = rnd_(12), salt = rnd_(16);
        emit_(ctx, "acc.new", {uid:uid, login:l.login, first:first, last:str_(b.last, 40), contact:l.contact, kind:l.kind, lang:str_(b.lang, 5), salt:salt, pw:pbkdf2Hex_(pw, salt, PW_ITER)});
        var na = S.acc[uid]; na.admin = !!admins_()[na.login];
        return out_({token:token_(uid), me:card_(na)});
      }
      if(path === "/api/login" && writing){
        var l2 = loginOf_(b.contact); if(!l2) return out_({error:"bad-login"});
        if(slow_(l2.login)) return out_({error:"too-many"});
        var a = byLogin_(S, l2.login);
        if(!a || !a.pw || !same_(a.pw, pbkdf2Hex_(String(b.password || ""), a.salt, PW_ITER))) return out_({error:"bad-login"});
        a.admin = !!admins_()[a.login];
        return out_({token:token_(a.uid), me:card_(a)});
      }
      var me = who_(S, q.t || b.t);
      if(me && me.notYet) return out_({error:"not-yet"});
      var im = /^\/api\/img\/([0-9a-f]{64})$/.exec(path);
      if(im){
        if(!me) return out_({error:"auth"});
        if(!me.admin && !owns_(S, me, im[1])) return out_({error:"forbidden"});
        return photoOut_(im[1]);
      }
      if(!me) return out_({error:"auth"});
      if(path === "/api/me" && !writing){
        var posts = [], stars = [];
        for(var k1 in S.posts){ var p = S.posts[k1]; if(!p.gone && p.uid === me.uid) posts.push({id:p.id, img:p.img, title:p.title, text:p.text, day:p.day, at:p.at}); }
        for(var k2 in S.stars){ var s = S.stars[k2]; if(!s.gone && s.uid === me.uid) stars.push({id:s.id, note:s.note, at:s.at}); }
        posts.sort(function(x, y){ return y.at - x.at; }); stars.sort(function(x, y){ return x.at - y.at; });
        return out_({me:card_(me), posts:posts, stars:stars, works:worksOf_(S, me.uid).map(workOut_)});
      }
      if(path === "/api/me" && writing){
        var d = {uid:me.uid};
        if("first" in b){ d.first = str_(b.first, 40); if(!d.first) return out_({error:"first"}); }
        if("last" in b) d.last = str_(b.last, 40);
        if("motto" in b) d.motto = str_(b.motto, 120);
        if("photo" in b){ var h = photoSave_(b.photo, 200000); if(!h) return out_({error:"photo"}); d.photo = h; }
        emit_(ctx, "acc.set", d); return out_({ok:true, photo:d.photo});
      }
      if(path === "/api/posts" && writing){
        var hi = photoSave_(b.img, 700000); if(!hi) return out_({error:"photo"});
        var cnt = 0; for(var k3 in S.posts) if(!S.posts[k3].gone && S.posts[k3].uid === me.uid) cnt++;
        if(cnt >= 500) return out_({error:"too-many-posts"});
        var id = rnd_(10);
        emit_(ctx, "post.new", {id:id, uid:me.uid, img:hi, title:str_(b.title, 80), text:str_(b.text, 600), day:/^\d{4}-\d{2}-\d{2}$/.test(b.day || "") ? b.day : ""});
        return out_({id:id});
      }
      var pd = /^\/api\/posts\/([0-9a-f]{20})\/delete$/.exec(path);
      if(pd && writing){
        var po = S.posts[pd[1]]; if(!po || po.gone || (po.uid !== me.uid && !me.admin)) return out_({error:"not-found"});
        emit_(ctx, "post.del", {id:pd[1]}); return out_({ok:true});
      }
      var wm = /^\/api\/works\/([a-z0-9]{4,32})(\/delete)?$/.exec(path);
      if(wm && writing && !wm[2]){
        var cw = cleanWork_(b); if(cw.error) return out_({error:cw.error});
        var wf = cw.f, wk = me.uid + "/" + wm[1], cur = S.works[wk], old = cur ? cur.f : {};
        if(cur && cur.gone) return out_({error:"gone"});
        if(!cur || !Object.keys(cur.f).length){ if(worksOf_(S, me.uid).length >= 500) return out_({error:"too-many-works"}); }
        if(!me.admin && held_(S, me.uid, old, wf)) return out_({error:"level"});
        if(!me.admin && prop_("WORK_RULE") !== "off" && (wf.status || old.status || "parent") !== "done" && (!old.status || old.status === "done")){ var soon = tooSoon_(S, me.uid, wm[1]); if(soon) return out_({error:soon}); }
        var pics = [["thumb", 60000], ["photo", 700000]];
        for(var pi = 0; pi < pics.length; pi++){ var pk = pics[pi][0]; if(!(pk in b)) continue;
          var pv = b[pk];
          if(pv == null || pv === "") wf[pk] = "";
          else if(/^[0-9a-f]{64}$/.test(pv)){ if(pv !== old[pk] && !(owns_(S, me, pv) && hasPhoto_(pv))) return out_({error:"work-" + pk}); wf[pk] = pv; }
          else { var ph = photoSave_(pv, pics[pi][1]); if(!ph) return out_({error:"work-" + pk}); wf[pk] = ph; }
        }
        if(!cur && !("created" in wf)) wf.created = Date.now();
        if(wf.status === "done" && !wf.done && !old.done) wf.done = Date.now();
        Object.keys(wf).forEach(function(k6){ if(cmp_(wf[k6]) === cmp_(old[k6])) delete wf[k6]; });
        if(Object.keys(wf).length) emit_(ctx, "work.set", {uid:me.uid, id:wm[1], f:wf});
        workStar_(ctx, me.uid, wm[1]);
        return out_({work:workOut_(S.works[wk])});
      }
      if(wm && writing && wm[2]){
        var dw = S.works[me.uid + "/" + wm[1]]; if(!dw || dw.gone) return out_({error:"not-found"});
        emit_(ctx, "work.del", {uid:me.uid, id:wm[1]}); return out_({ok:true});
      }
      if(path.indexOf("/api/admin/") === 0){
        if(!me.admin) return out_({error:"forbidden"});
        if(path === "/api/admin/students" && !writing){
          var list = [];
          for(var u in S.acc){ var x = S.acc[u]; if(!x.login) continue;
            var c = card_(x), st = [], np = 0;
            for(var k4 in S.stars){ var y = S.stars[k4]; if(!y.gone && y.uid === u) st.push({id:y.id, uid:u, note:y.note, at:y.at}); }
            for(var k5 in S.posts) if(!S.posts[k5].gone && S.posts[k5].uid === u) np++;
            st.sort(function(p1, p2){ return p1.at - p2.at; }); c.stars = st.map(function(z){ return {id:z.id, note:z.note, at:z.at}; }); c.posts = np;
            c.works = worksOf_(S, u).map(workSum_); list.push(c); }
          list.sort(function(p1, p2){ return p2.createdAt - p1.createdAt; });
          return out_({students:list});
        }
        if(path === "/api/admin/star" && writing){
          if(!S.acc[str_(b.uid, 40)]) return out_({error:"not-found"});
          var sid = rnd_(10); emit_(ctx, "star.new", {id:sid, uid:str_(b.uid, 40), note:str_(b.note, 120)}); return out_({id:sid});
        }
        if(path === "/api/admin/stars" && writing){
          var su = str_(b.uid, 40), want = Math.round(+b.count);
          if(!isFinite(want) || want < 0 || want > 1000) return out_({error:"count"});
          if(!S.acc[su] || !S.acc[su].login) return out_({error:"not-found"});
          var have = [];
          for(var k7 in S.stars){ var z = S.stars[k7]; if(!z.gone && z.uid === su) have.push(z); }
          have.sort(function(p1, p2){ return (p2.at - p1.at) || (p2.id < p1.id ? -1 : 1); });
          if(want > have.length) for(var n1 = have.length; n1 < want; n1++) emit_(ctx, "star.new", {id:rnd_(10), uid:su, note:"мастер"});
          else if(want < have.length){
            var isW = function(z2){ return /^work:/.test(z2.note || ""); };
            have.filter(function(z2){ return !isW(z2); }).concat(have.filter(isW)).slice(0, have.length - want)
              .forEach(function(z2){ emit_(ctx, "star.del", {id:z2.id}); });
          }
          var left = []; for(var k8 in S.stars){ var z3 = S.stars[k8]; if(!z3.gone && z3.uid === su) left.push({id:z3.id, note:z3.note, at:z3.at}); }
          left.sort(function(p1, p2){ return p1.at - p2.at; });
          return out_({stars:left});
        }
        var sd = /^\/api\/admin\/star\/([0-9a-f]{20})\/delete$/.exec(path);
        if(sd && writing){ emit_(ctx, "star.del", {id:sd[1]}); return out_({ok:true}); }
        if(path === "/api/admin/orders" && !writing){
          var ow = [];
          for(var k9 in S.works){ var w9 = S.works[k9], a9 = S.acc[w9.uid]; if(w9.gone || !a9 || !a9.login || !w9.f || !Object.keys(w9.f).length) continue;
            var o9 = workOut_(w9); o9.uid = w9.uid; o9.who = [a9.first, a9.last].filter(Boolean).join(" "); o9.order = orderOut_(S.orders[w9.uid + "/" + w9.id]); ow.push(o9); }
          ow.sort(function(x, y){ return ((y.created || 0) - (x.created || 0)) || (y.updated - x.updated); });
          return out_({all:orderOut_(S.orders._all), works:ow});
        }
        if(path === "/api/admin/order" && writing){
          var ok2 = orderKey_(b.k); if(!ok2) return out_({error:"order-key"});
          var co = cleanOrder_(b.f); if(co.error) return out_({error:co.error});
          if(Object.keys(co.f).length)emit_(ctx, "ord.set", {k:ok2, f:co.f});
          return out_({k:ok2, order:orderOut_(S.orders[ok2])});
        }
        if(path === "/api/admin/site" && writing){
          var sl = (b.set instanceof Array) ? b.set : [{k:b.k, v:b.v}];
          if(!sl.length || sl.length > 60) return out_({error:"site-count"});
          for(var si = 0; si < sl.length; si++){
            if(!sl[si] || typeof sl[si].k !== "string" || !/^[a-z0-9][a-z0-9_.:\-]{0,95}$/i.test(sl[si].k)) return out_({error:"site-key"});
            if(JSON.stringify(sl[si].v === undefined ? null : sl[si].v).length > 60000) return out_({error:"site-size"});
          }
          sl.forEach(function(it){ emit_(ctx, "site.set", {k:it.k, v:it.v === undefined ? null : it.v}); });
          return out_({ok:true});
        }
        if(path === "/api/admin/password" && writing){
          var npw = String(b.password || ""); if(npw.length < 6) return out_({error:"weak-password"});
          if(!S.acc[str_(b.uid, 40)]) return out_({error:"not-found"});
          var s2 = rnd_(16); emit_(ctx, "acc.pw", {uid:str_(b.uid, 40), salt:s2, pw:pbkdf2Hex_(npw, s2, PW_ITER)}); return out_({ok:true});
        }
      }
      return out_({error:"not-found"});
    }finally{ if(writing) lock.releaseLock(); }
  }catch(err){
    console.error(err && err.stack || err);
    return out_({error:"server"});
  }
}

/* ---------- keeping in step with the other cores (a trigger every 5 minutes) ---------- */
function sync(){
  var key = prop_("CORE_KEY"), peers = prop_("PEERS").split(/[\s,]+/).filter(function(u){ return /^https?:\/\//.test(u); });
  var cur = JSON.parse(prop_("CURSORS") || "{}"), report = [], t0 = Date.now();
  var lock = LockService.getScriptLock(); if(!lock.tryLock(25000)) return [{err:"busy"}];
  try{
    var ctx = open_();
    peers.forEach(function(url){
      url = url.replace(/\/+$/, "");
      var via = /\/macros\/s\/[^\/]+\/exec$/.test(url), got = 0;
      var addr = function(p){ return url + p + (via ? (p.indexOf("?") >= 0 ? "&" : "?") + "k=" + encodeURIComponent(key) : ""); };
      try{
        while(Date.now() - t0 < 240000){
          var r = UrlFetchApp.fetch(addr("/core/pull?after=" + (cur[url] || 0) + "&limit=" + PULL), {headers:{"x-core-key":key}, muteHttpExceptions:true});
          if(r.getResponseCode() !== 200) throw new Error("pull " + r.getResponseCode());
          var j = JSON.parse(r.getContentText()); if(!j.events) throw new Error("pull " + (j.error || "bad answer"));
          var fresh = [];
          for(var i = 0; i < j.events.length; i++){
            var e = j.events[i]; if(e.id !== eventId_(e)) throw new Error("bad event " + e.id);
            cur[url] = e.seq; if(!ctx.S.ids[e.id]){ fresh.push(e); got++; }
          }
          ctx.last = append_(ctx.sh, ctx.S, ctx.last, fresh);
          P_().setProperty("CURSORS", JSON.stringify(cur));
          if(j.events.length < PULL) break;
        }
        /* photos this core does not have yet */
        var need = {}, f = photos_();
        for(var pid in ctx.S.posts){ var p = ctx.S.posts[pid]; if(!p.gone && p.img) need[p.img] = 1; }
        for(var u in ctx.S.acc) if(ctx.S.acc[u].photo) need[ctx.S.acc[u].photo] = 1;
        for(var wk in ctx.S.works){ var ww = ctx.S.works[wk]; if(!ww.gone){ if(ww.f.thumb) need[ww.f.thumb] = 1; if(ww.f.photo) need[ww.f.photo] = 1; } }
        Object.keys(need).forEach(function(h){
          if(!/^[0-9a-f]{64}$/.test(h) || f.getFilesByName(h).hasNext() || Date.now() - t0 > 270000) return;
          var rb = UrlFetchApp.fetch(addr("/core/blob/" + h), {headers:{"x-core-key":key}, muteHttpExceptions:true});
          if(rb.getResponseCode() !== 200) return;
          var bytes, type = rb.getHeaders()["Content-Type"] || "";
          if(/json/.test(type)){ var jb = JSON.parse(rb.getContentText()); if(!jb.b64) return; bytes = Utilities.base64Decode(jb.b64); type = jb.type || "image/jpeg"; }
          else bytes = rb.getContent();
          if(sha_(bytes) === h) f.createFile(Utilities.newBlob(bytes, type, h));
        });
        if(got) workStars_(ctx);
        report.push({peer:url, got:got});
      }catch(err){ report.push({peer:url, err:String(err.message || err)}); }
    });
  }finally{ lock.releaseLock(); }
  P_().setProperty("LAST_SYNC", new Date().toISOString() + " " + JSON.stringify(report));
  return report;
}

/* the sleeping lizard (core/sleeper.mjs) wakes this core when it is new or emptied: checked records + photos */
function import_(b){
  var lock = LockService.getScriptLock(); if(!lock.tryLock(25000)) return {error:"busy"};
  try{
    var ctx = open_(), fresh = [], pics = 0, list = b.events instanceof Array ? b.events : [];
    for(var i = 0; i < list.length; i++){
      var x = list[i], e = {at:+x.at, node:String(x.node), type:String(x.type), data:String(x.data), nonce:String(x.nonce)};
      e.id = eventId_(e); if(e.id !== x.id) return {error:"bad-event"};
      if(!ctx.S.ids[e.id]) fresh.push(e);
    }
    ctx.last = append_(ctx.sh, ctx.S, ctx.last, fresh);
    var f = photos_(), bl = b.blobs || {};
    Object.keys(bl).forEach(function(h){
      if(!/^[0-9a-f]{64}$/.test(h) || f.getFilesByName(h).hasNext()) return;
      var bytes = Utilities.base64Decode(String(bl[h]));
      if(sha_(bytes) !== h) return;
      var jpeg = (bytes[0] & 255) === 0xff && (bytes[1] & 255) === 0xd8;
      f.createFile(Utilities.newBlob(bytes, jpeg ? "image/jpeg" : "image/webp", h)); pics++;
    });
    return {ok:true, got:fresh.length, pics:pics};
  }finally{ lock.releaseLock(); }
}

/* run once by hand after pasting the code: creates the journal and the photo folder, starts the 5-minute sync */
function setup(){
  if(!prop_("CORE_KEY") || !prop_("TOKEN_KEY")) throw new Error("Set CORE_KEY and TOKEN_KEY in Project settings → Script properties");
  sheet_(); photos_();
  ScriptApp.getProjectTriggers().forEach(function(t){ if(t.getHandlerFunction() === "sync") ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger("sync").timeBased().everyMinutes(5).create();
  return sync();
}
