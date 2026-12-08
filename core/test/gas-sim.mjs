/* A small imitation of Google Apps Script (Drive, properties, fetch, digest, web app) — enough to run
   core/guardian/guardian.gs on this computer in tests. Not used in production. */
import vm from "node:vm";
import fs from "node:fs";
import crypto from "node:crypto";
import {execFileSync} from "node:child_process";

const signed = buf => Array.from(buf, b => (b > 127 ? b - 256 : b));
const unsigned = arr => Buffer.from(arr.map(b => (b + 256) % 256));
export function loadGuardian(file, props){
  let nextId = 1;
  const files = new Map();                                       /* id → {name, bytes, type, parent} */
  const folders = new Map();                                     /* id → {name, parent} */
  const iter = list => { let i = 0; return {hasNext:() => i < list.length, next:() => list[i++]}; };
  const blobOf = f => ({getDataAsString:() => f.bytes.toString("utf8"), getBytes:() => signed(f.bytes), getContentType:() => f.type});
  const fileObj = id => { const f = files.get(id); return {getId:() => id, getBlob:() => blobOf(f), setContent:s => { f.bytes = Buffer.from(s, "utf8"); }}; };
  const folderObj = id => ({
    getId:() => id,
    getFoldersByName:n => iter([...folders].filter(([, f]) => f.parent === id && f.name === n).map(([k]) => folderObj(k))),
    createFolder:n => { const k = "d" + nextId++; folders.set(k, {name:n, parent:id}); return folderObj(k); },
    getFilesByName:n => iter([...files].filter(([, f]) => f.parent === id && f.name === n).map(([k]) => fileObj(k))),
    createFile:(a, content, type) => {
      const k = "f" + nextId++;
      if(typeof a === "string") files.set(k, {name:a, bytes:Buffer.from(content, "utf8"), type:type || "text/plain", parent:id});
      else files.set(k, {name:a._name, bytes:a._bytes, type:a._type, parent:id});
      return fileObj(k);
    }
  });
  const root = "root";
  const P = new Map(Object.entries(props));
  const ctx = {
    JSON, Math, Date, String, Error, RegExp, Array, Object, console,
    PropertiesService:{getScriptProperties:() => ({getProperty:k => (P.has(k) ? P.get(k) : null), setProperty:(k, v) => P.set(k, String(v))})},
    LockService:{getScriptLock:() => ({tryLock:() => true, releaseLock:() => {}})},
    ScriptApp:{getProjectTriggers:() => [], deleteTrigger:() => {}, newTrigger:() => ({timeBased:() => ({everyMinutes:() => ({create:() => {}})})})},
    DriveApp:{
      getFoldersByName:n => folderObj(root).getFoldersByName(n), createFolder:n => folderObj(root).createFolder(n),
      getFileById:id => fileObj(id)
    },
    Utilities:{
      DigestAlgorithm:{SHA_256:"sha256"}, Charset:{UTF_8:"utf8"},
      computeDigest:(alg, v) => signed(crypto.createHash("sha256").update(typeof v === "string" ? Buffer.from(v, "utf8") : unsigned(v)).digest()),
      base64Encode:b => unsigned(b).toString("base64"),
      newBlob:(bytes, type, name) => ({_bytes:unsigned(bytes), _type:type, _name:name})
    },
    UrlFetchApp:{fetch:(url, opt) => {                             /* synchronous like Apps Script: a child process does the request */
      const out = execFileSync(process.execPath, ["-e", `fetch(${JSON.stringify(url)},{headers:${JSON.stringify(opt.headers || {})}}).then(async r=>{const b=Buffer.from(await r.arrayBuffer());process.stdout.write(JSON.stringify({s:r.status,t:r.headers.get("content-type")||"",b:b.toString("base64")}))})`]);
      const r = JSON.parse(out.toString()), body = Buffer.from(r.b, "base64");
      return {getResponseCode:() => r.s, getContentText:() => body.toString("utf8"), getContent:() => signed(body), getHeaders:() => ({"Content-Type":r.t})};
    }},
    ContentService:{MimeType:{JSON:"application/json"}, createTextOutput:s => ({setMimeType:() => ({text:s})})}
  };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(file, "utf8"), ctx);
  return {ctx, props:P, files, photoCount:() => [...files.values()].filter(f => /^[0-9a-f]{64}$/.test(f.name)).length};
}
