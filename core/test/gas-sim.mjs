/* A small imitation of Google Apps Script (Sheets, Drive, properties, cache, lock, fetch, digests, web app) —
   enough to run core/google/*.gs on this computer in tests. Not used in production.
   `node core/test/gas-sim.mjs <port> <props.json>` serves one imitated Google core as a web app at
   http://127.0.0.1:<port>/macros/s/sim/exec — one process per Google account, like the real thing. */
import vm from "node:vm";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import crypto from "node:crypto";
import {execFileSync} from "node:child_process";

const signed = buf => Array.from(buf, b => (b > 127 ? b - 256 : b));
const unsigned = arr => Buffer.from(Array.from(arr, b => (b + 256) % 256));
const bytesOf = v => (typeof v === "string" ? Buffer.from(v, "utf8") : unsigned(v));

export function loadGoogleCore(files, props){
  let nextId = 1;
  const drive = new Map(), folders = new Map(), sheets = new Map(), P = new Map(Object.entries(props)), cache = new Map();
  const iter = list => { let i = 0; return {hasNext:() => i < list.length, next:() => list[i++]}; };
  const blob = (bytes, type, name) => ({_bytes:bytes, _type:type, _name:name, getBytes:() => signed(bytes), getDataAsString:() => bytes.toString("utf8"), getContentType:() => type});
  const fileObj = id => { const f = drive.get(id); return {getId:() => id, getBlob:() => blob(f.bytes, f.type, f.name), setContent:s => { f.bytes = Buffer.from(s, "utf8"); }, getName:() => f.name, setTrashed:() => { drive.delete(id); }}; };
  const folderObj = id => ({
    getId:() => id,
    getFiles:() => iter([...drive].filter(([, f]) => f.parent === id).map(([k]) => fileObj(k))),
    createFolder:n => { const k = "d" + nextId++; folders.set(k, n); return folderObj(k); },
    getFilesByName:n => iter([...drive].filter(([, f]) => f.parent === id && f.name === n).map(([k]) => fileObj(k))),
    createFile:(a, content, type) => {
      const k = "f" + nextId++;
      drive.set(k, typeof a === "string" ? {name:a, bytes:Buffer.from(content, "utf8"), type:type || "text/plain", parent:id} : {name:a._name, bytes:a._bytes, type:a._type, parent:id});
      return fileObj(k);
    }
  });
  const sheetObj = rows => {
    const range = (r, c, nr, nc) => {
      const o = {
        setNumberFormat:() => o,
        setValues:vals => { for(let i = 0; i < nr; i++){ rows[r - 1 + i] = rows[r - 1 + i] || []; for(let j = 0; j < nc; j++) rows[r - 1 + i][c - 1 + j] = String(vals[i][j]); } return o; },
        getValues:() => Array.from({length:nr}, (_, i) => Array.from({length:nc}, (_, j) => ((rows[r - 1 + i] || [])[c - 1 + j] ?? "")))
      };
      return o;
    };
    return {getRange:range, getLastRow:() => rows.length, getMaxRows:() => Math.max(1000, rows.length), insertRowsAfter:() => {}};
  };
  const ctx = {
    JSON, Math, Date, String, Number, Error, RegExp, Array, Object, Int32Array, console, unescape, encodeURIComponent,
    PropertiesService:{getScriptProperties:() => ({getProperty:k => (P.has(k) ? P.get(k) : null), setProperty:(k, v) => P.set(k, String(v))})},
    CacheService:{getScriptCache:() => ({get:k => (cache.has(k) ? cache.get(k) : null), put:(k, v) => cache.set(k, v)})},
    LockService:{getScriptLock:() => ({tryLock:() => true, releaseLock:() => {}})},
    ScriptApp:{getProjectTriggers:() => [], deleteTrigger:() => {}, newTrigger:() => ({timeBased:() => ({everyMinutes:() => ({create:() => {}}), atHour:() => ({everyDays:() => ({create:() => {}})})})})},
    SpreadsheetApp:{
      create:() => { const id = "s" + nextId++, rows = []; sheets.set(id, rows); return {getId:() => id, getSheets:() => [sheetObj(rows)]}; },
      openById:id => { if(!sheets.has(id)) throw new Error("no sheet"); return {getId:() => id, getSheets:() => [sheetObj(sheets.get(id))]}; }
    },
    DriveApp:{
      createFolder:n => { const k = "d" + nextId++; folders.set(k, n); return folderObj(k); },
      getFolderById:id => { if(!folders.has(id)) throw new Error("no folder"); return folderObj(id); }
    },
    Utilities:{
      DigestAlgorithm:{SHA_256:"sha256"}, Charset:{UTF_8:"utf8"},
      computeDigest:(alg, v) => signed(crypto.createHash("sha256").update(bytesOf(v)).digest()),
      computeHmacSha256Signature:(msg, key) => signed(crypto.createHmac("sha256", Buffer.from(key, "utf8")).update(Buffer.from(msg, "utf8")).digest()),
      getUuid:() => crypto.randomUUID(),
      base64Encode:b => unsigned(b).toString("base64"),
      base64EncodeWebSafe:b => unsigned(b).toString("base64").replace(/\+/g, "-").replace(/\//g, "_"),
      base64Decode:s => signed(Buffer.from(s, "base64")),
      base64DecodeWebSafe:s => signed(Buffer.from(s.replace(/-/g, "+").replace(/_/g, "/").replace(/=+$/, ""), "base64")),
      newBlob:(data, type, name) => blob(bytesOf(data), type || "application/octet-stream", name || "")
    },
    UrlFetchApp:{fetch:(url, opt) => {                             /* synchronous like Apps Script: a child process does the request */
      const out = execFileSync(process.execPath, ["-e", `fetch(${JSON.stringify(url)},${JSON.stringify(opt && opt.payload ? {method:"POST", body:opt.payload, headers:Object.assign({"content-type":opt.contentType || "text/plain"}, opt.headers)} : {headers:(opt && opt.headers) || {}})}).then(async r=>{const b=Buffer.from(await r.arrayBuffer());process.stdout.write(JSON.stringify({s:r.status,t:r.headers.get("content-type")||"",b:b.toString("base64")}))}).catch(e=>process.stdout.write(JSON.stringify({s:599,t:"",b:""})))`]);
      const r = JSON.parse(out.toString()), body = Buffer.from(r.b, "base64");
      return {getResponseCode:() => r.s, getContentText:() => body.toString("utf8"), getContent:() => signed(body), getHeaders:() => ({"Content-Type":r.t})};
    }},
    ContentService:{MimeType:{JSON:"application/json"}, createTextOutput:s => ({setMimeType:() => ({text:s})})}
  };
  vm.createContext(ctx);
  for(const f of files) vm.runInContext(fs.readFileSync(f, "utf8"), ctx, {filename:f});
  return {ctx, props:P, sheets, drive};
}

/* serve one imitated Google core over HTTP (POST /__sync runs the 5-minute trigger by hand) */
if(process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname)){
  const [port, propsFile] = process.argv.slice(2), dir = path.join(path.dirname(new URL(import.meta.url).pathname), "..", "google");
  const G = loadGoogleCore([path.join(dir, "crypto.gs"), path.join(dir, "core.gs")], JSON.parse(fs.readFileSync(propsFile, "utf8")));
  G.ctx.setup();
  http.createServer((req, res) => {
    const chunks = [];
    req.on("data", c => chunks.push(c)).on("end", () => {
      const u = new URL(req.url, "http://x"), base = "/macros/s/sim/exec";
      let o;
      if(u.pathname === "/__sync") o = {text:JSON.stringify(G.ctx.sync())};
      else if(u.pathname === "/__sheet"){                     /* for the tamper test: change one stored record */
        const rows = [...G.sheets.values()][0]; const body = JSON.parse(Buffer.concat(chunks).toString() || "{}");
        rows[body.row][body.col] = body.value; o = {text:"{}"};
      }
      else{
        const e = {pathInfo:u.pathname.slice(base.length).replace(/^\/+/, ""), parameter:Object.fromEntries(u.searchParams),
          postData:req.method === "POST" ? {contents:Buffer.concat(chunks).toString("utf8")} : undefined};
        o = req.method === "POST" ? G.ctx.doPost(e) : G.ctx.doGet(e);
      }
      /* the real Google answers 200 and allows any site to read it */
      res.writeHead(200, {"content-type":"application/json", "access-control-allow-origin":"*"}); res.end(o.text);
    });
  }).listen(+port, () => process.stdout.write("ready\n"));
}
