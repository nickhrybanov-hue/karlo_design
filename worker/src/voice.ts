/* KARLO AI — voice: text-to-speech with character timings (for lip-sync) and speech-to-text, both via ElevenLabs.
   Only when the owner switched voice on and the key is set. Limits per visitor and per day keep the bill predictable. */
import {Env, SID_RE, clip, day, ipHash, json, langOf, limit, settings} from "./lib";

const TTS_DAY_CHARS = 150000, TTS_IP_CHARS = 12000;
const ISO3: Record<string, string> = {ru:"rus", en:"eng", fi:"fin", uk:"ukr"};

export async function tts(req: Request, env: Env): Promise<Response>{
  const s = await settings(env);
  if(!env.ELEVENLABS_API_KEY || !s.voice_enabled || !s.voice_id || s.mode !== "on") return json({error:"voice off"}, 503);
  const b = await req.json<any>().catch(() => null);
  if(!b || !SID_RE.test(b.sid || "")) return json({error:"bad request"}, 400);
  const text = clip(String(b.text || "").replace(/\*\*/g, "").replace(/[#*_`>]/g, ""), 700);
  if(!text) return json({error:"empty"}, 400);
  const ip = await ipHash(env, req);
  if(!await limit(env, "tts:ip:" + ip, TTS_IP_CHARS, 86400, text.length)) return json({error:"rate"}, 429);
  const u = await env.DB.prepare("INSERT INTO usage(day, tts_chars) VALUES (?1, ?2) ON CONFLICT(day) DO UPDATE SET tts_chars = tts_chars + ?2 RETURNING tts_chars").bind(day(), text.length).first<{tts_chars:number}>();
  if((u?.tts_chars || 0) > TTS_DAY_CHARS) return json({error:"budget"}, 429);
  const r = await fetch(`${env.ELEVEN_BASE || "https://api.elevenlabs.io"}/v1/text-to-speech/${encodeURIComponent(s.voice_id)}/with-timestamps?output_format=mp3_44100_64`, {
    method:"POST", headers:{"xi-api-key":env.ELEVENLABS_API_KEY, "Content-Type":"application/json"},
    body:JSON.stringify({text, model_id:"eleven_multilingual_v2", voice_settings:{stability:0.55, similarity_boost:0.75, style:0.15, use_speaker_boost:true, speed:0.95}})
  });
  if(!r.ok) return json({error:"tts " + r.status}, 502);
  const j = await r.json<any>();
  return json({audio:j.audio_base64, alignment:j.normalized_alignment || j.alignment || null, lang:langOf(b.lang)});
}

export async function stt(req: Request, env: Env): Promise<Response>{
  const s = await settings(env);
  if(!env.ELEVENLABS_API_KEY || !s.voice_enabled || s.mode !== "on") return json({error:"voice off"}, 503);
  if(+(req.headers.get("Content-Length") || 0) > 6 * 1024 * 1024) return json({error:"size"}, 413);
  const fd = await req.formData().catch(() => null);
  const sid = String(fd?.get("sid") || ""), f = fd?.get("audio") as unknown as File | null, lang = langOf(fd?.get("lang"));
  if(!SID_RE.test(sid) || !f || typeof f === "string" || f.size > 6 * 1024 * 1024) return json({error:"bad request"}, 400);
  const ip = await ipHash(env, req);
  if(!await limit(env, "stt:ip:" + ip, 60, 86400)) return json({error:"rate"}, 429);
  const out = new FormData(); out.append("model_id", "scribe_v1"); out.append("language_code", ISO3[lang] || "rus"); out.append("file", f, "speech.webm");
  const r = await fetch(`${env.ELEVEN_BASE || "https://api.elevenlabs.io"}/v1/speech-to-text`, {method:"POST", headers:{"xi-api-key":env.ELEVENLABS_API_KEY}, body:out});
  if(!r.ok) return json({error:"stt " + r.status}, 502);
  const j = await r.json<any>();
  return json({text:clip(j.text, 2000)});
}

export async function voices(env: Env){
  if(!env.ELEVENLABS_API_KEY) return {ok:false, voices:[] as any[]};
  const r = await fetch(`${env.ELEVEN_BASE || "https://api.elevenlabs.io"}/v1/voices`, {headers:{"xi-api-key":env.ELEVENLABS_API_KEY}});
  if(!r.ok) return {ok:false, voices:[]};
  const j = await r.json<any>();
  return {ok:true, voices:(j.voices || []).map((v: any) => ({id:v.voice_id, name:v.name, labels:v.labels || {}, preview:v.preview_url || null}))};
}
