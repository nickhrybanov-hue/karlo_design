/* Local stand-in for every external service KARLO AI talks to (Anthropic, Resend, WhatsApp, ElevenLabs, Twilio, Turnstile).
   Nothing leaves the machine. Every request is appended to test/mock-log.jsonl so tests can check what was sent. */
import http from "node:http";
import fs from "node:fs";
const LOG = new URL("./mock-log.jsonl", import.meta.url);
fs.writeFileSync(LOG, "");
const log = o => fs.appendFileSync(LOG, JSON.stringify(o) + "\n");
let n = 0;

function lastTurn(messages){
  const last = messages[messages.length - 1];
  if(last.role === "user" && Array.isArray(last.content) && last.content.some(b => b.type === "tool_result")) return {kind:"tool_result", text:last.content.map(b => typeof b.content === "string" ? b.content : JSON.stringify(b.content)).join("\n")};
  if(last.role === "system") {
    const prev = messages[messages.length - 2];
    const s = typeof last.content === "string" ? last.content : last.content.map(b => b.text).join("");
    if(/ОТВЕТ МАСТЕРА/.test(s)) return {kind:"owner", text:s};
    const u = prev && (typeof prev.content === "string" ? prev.content : prev.content.filter(b => b.type === "text").map(b => b.text).join(" "));
    return {kind:"user", text:u || "", images:prev && Array.isArray(prev.content) ? prev.content.filter(b => b.type === "image").length : 0};
  }
  const t = typeof last.content === "string" ? last.content : last.content.filter(b => b.type === "text").map(b => b.text).join(" ");
  return {kind:"user", text:t, images:Array.isArray(last.content) ? last.content.filter(b => b.type === "image").length : 0};
}
function plan(body){
  const t = lastTurn(body.messages), s = t.text.toLowerCase();
  if(t.kind === "tool_result") return {text:"Вот что я нашёл. " + t.text.slice(0, 120).replace(/\s+/g, " ")};
  if(t.kind === "owner") return {text:"Мастер ответил: " + (t.text.split("ОТВЕТ МАСТЕРА")[1] || "").replace(/^[^:]*:\s*/, "").slice(0, 200)};
  if(s.includes("refuse-me")) return {refusal:true};
  if(s.includes("брелок") && s.includes("цен")) return {tool:["search_kb", {query:"брелок цена"}]};
  if(s.includes("покажи")) return {tool:["show_works", {topic:"светильник"}]};
  if(s.includes("оформи")) return {tool:["draft_order", {what:"Брелок с именем «Аня»", for_whom:"подарок", size:"стандарт", material:"орех", engraving:"да", text_or_image:"Аня", budget:"", date:"", name:"Мария", contact:"maria@example.com", notes:"", ready:true}]};
  if(s.includes("сложн")) return {tool:["estimate_complexity", {description:"панно", size:"60x40", custom_design:true, engraving:true, layers:3, lighting:true}]};
  if(s.includes("спроси мастера") || s.includes("срочно")) return {tool:["ask_owner", {question:"Можно сделать панно 60×40 к пятнице?", context:"клиент хочет панно", urgent:s.includes("срочно")}]};
  if(s.includes("сломай")) return {tool:["draft_order", {what:123}]};
  if(t.images) return {text:`Вижу фото (${t.images}). Похоже на эскиз.`};
  return {text:"Здравствуйте! Я Карло, помощник мастерской."};
}
function sse(res, body){
  const p = plan(body), id = "msg_" + (++n);
  res.writeHead(200, {"Content-Type":"text/event-stream"});
  const ev = (type, data) => res.write(`event: ${type}\ndata: ${JSON.stringify({type, ...data})}\n\n`);
  ev("message_start", {message:{id, type:"message", role:"assistant", model:body.model, content:[], stop_reason:null, stop_sequence:null, usage:{input_tokens:1200, output_tokens:1, cache_read_input_tokens:900, cache_creation_input_tokens:0}}});
  let stop = "end_turn", i = 0;
  if(p.refusal){ stop = "refusal"; }
  else {
    if(p.text || p.tool){
      const tx = p.text || "Сейчас посмотрю.";
      ev("content_block_start", {index:i, content_block:{type:"text", text:""}});
      for(const part of tx.match(/.{1,20}/gs)) ev("content_block_delta", {index:i, delta:{type:"text_delta", text:part}});
      ev("content_block_stop", {index:i}); i++;
    }
    if(p.tool){
      stop = "tool_use";
      ev("content_block_start", {index:i, content_block:{type:"tool_use", id:"toolu_" + n, name:p.tool[0], input:{}}});
      const js = JSON.stringify(p.tool[1]);
      for(const part of js.match(/.{1,15}/gs)) ev("content_block_delta", {index:i, delta:{type:"input_json_delta", partial_json:part}});
      ev("content_block_stop", {index:i});
    }
  }
  ev("message_delta", {delta:{stop_reason:stop, stop_sequence:null}, usage:{output_tokens:40}});
  ev("message_stop", {});
  res.end();
}

http.createServer(async (req, res) => {
  const chunks = []; for await (const c of req) chunks.push(c);
  const raw = Buffer.concat(chunks), u = new URL(req.url, "http://x");
  let body = null; try{ body = JSON.parse(raw.toString()); }catch{}
  log({t:Date.now(), method:req.method, path:u.pathname, headers:{auth:!!(req.headers["x-api-key"] || req.headers.authorization || req.headers["xi-api-key"]), beta:req.headers["anthropic-beta"] || null}, body:body || (raw.length ? "[" + raw.length + " bytes]" : null)});
  const J = (o, s = 200) => { res.writeHead(s, {"Content-Type":"application/json"}); res.end(JSON.stringify(o)); };
  if(u.pathname === "/v1/messages" && body?.stream) return sse(res, body);
  if(u.pathname === "/v1/messages") return J({id:"msg_pdf", type:"message", role:"assistant", model:body.model, content:[{type:"text", text:"Текст из PDF: часы работы 10–18."}], stop_reason:"end_turn", usage:{input_tokens:10, output_tokens:10}});
  if(u.pathname.startsWith("/v1/models/")) return J({id:u.pathname.split("/").pop(), type:"model"});
  if(u.pathname === "/emails") return J({id:"em_" + (++n)});
  if(/\/v21\.0\/.+\/messages/.test(u.pathname)) return J({messages:[{id:"wamid." + (++n)}]});
  if(u.pathname.includes("/Calls.json")) return J({sid:"CA" + (++n)}, 201);
  if(u.pathname === "/turnstile/v0/siteverify") return J({success:!raw.toString().includes("bad-token")});
  if(u.pathname.includes("/text-to-speech/")){
    /* a real (tiny) WAV the browser can decode, with ~70 ms per character, so lip-sync can be checked */
    const chars = [...(body?.text || "")], dur = Math.max(0.3, chars.length * 0.07), rate = 16000, ns = Math.round(dur * rate);
    const wav = Buffer.alloc(44 + ns * 2); wav.write("RIFF", 0); wav.writeUInt32LE(36 + ns * 2, 4); wav.write("WAVEfmt ", 8); wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22);
    wav.writeUInt32LE(rate, 24); wav.writeUInt32LE(rate * 2, 28); wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34); wav.write("data", 36); wav.writeUInt32LE(ns * 2, 40);
    for(let i = 0; i < ns; i++) wav.writeInt16LE(Math.round(Math.sin(i / rate * 2 * Math.PI * 220) * 8000), 44 + i * 2);
    return J({audio_base64:wav.toString("base64"), normalized_alignment:{characters:chars, character_start_times_seconds:chars.map((_, i) => i * 0.07), character_end_times_seconds:chars.map((_, i) => (i + 1) * 0.07)}});
  }
  if(u.pathname === "/v1/speech-to-text") return J({text:"сколько стоит брелок"});
  if(u.pathname === "/v1/voices") return J({voices:[{voice_id:"v1", name:"Test", labels:{accent:"ru"}, preview_url:null}]});
  J({error:"mock: unknown " + u.pathname}, 404);
}).listen(8790, () => console.log("mock on 8790"));
