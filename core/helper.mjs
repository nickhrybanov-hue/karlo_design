/* Karlo Core — the master's own helpers in «Карло админ» → «🤖 Мои помощники» (owner, Dec 2026: «помощники не должны
   быть привязаны к тебе… я должен прям там, в текстовом диалоге с ним переписываться… внутренний искусственный интеллект»).
   Two helpers talk in the cabinet itself through Workers AI (binding AI, the free daily allowance; no keys anywhere):
     robot — the kit checker: explains its report (what is broken, where, why) from the facts the admin page sends;
     fixer — the repair helper: talks about the fixes from its diary and takes the master's instructions as tasks.
   Honest limits, said in the prompts: neither invents numbers; the chat itself never changes the kits' code — the
   master's instructions are kept as tasks (table helper_task) for the repair work.
   Admin only (app.mjs checks me.admin). Daily limit HELPER_DAY (default 150 replies). */
const MODELS = ["@cf/meta/llama-3.3-70b-instruct-fp8-fast", "@cf/meta/llama-4-scout-17b-16e-instruct", "@cf/mistralai/mistral-small-3.1-24b-instruct", "@cf/meta/llama-3.1-8b-instruct-fast"];
const WHO = {
  robot: `Ты — «Робот-проверщик» мастерской KARLO DESIGN (детские конструкторы из берёзовой фанеры 3 мм, только плоские детали, без клея).
Каждую ночь и после каждого исправления ты сам собираешь каждый конструктор во всех моделях и трёх размерах и проверяешь пять вещей:
собирается ли модель; не заходят ли детали друг в друга (и с открытыми дверями/поворотом); помещается ли каждая деталь на лист 300×300 мм;
нет ли деталей тоньше 4 мм; есть ли каждая деталь в инструкции по сборке ровно один раз.
Ты отвечаешь мастеру по-русски, коротко и просто, без кода и без технических слов. Отвечай ТОЛЬКО по фактам ниже.
Если в фактах нет ответа — честно скажи, что не знаешь. Никогда не выдумывай числа. Ты сам ничего не исправляешь — исправляет Помощник-исправитель.`,
  fixer: `Ты — «Помощник-исправитель» мастерской KARLO DESIGN (детские конструкторы из берёзовой фанеры 3 мм, только плоские детали, без клея;
детали держатся на шипах в закрытых пазах, оси — полоски, ничего не висит в воздухе, лист 300×300, деталь не тоньше 4 мм).
Ты исправляешь ошибки, которые нашёл Робот-проверщик, и ведёшь дневник. Ты отвечаешь мастеру по-русски, коротко и просто, без кода.
Говори только то, что есть в фактах ниже (отчёт робота и твой дневник). Никогда не выдумывай, что что-то исправлено, если этого нет в дневнике.
Если мастер даёт поручение (что исправить, проверить, переделать, в каком порядке) — прими его как задание: кратко перескажи его в поле task
и скажи, что задание записано и будет взято в работу. Если поручения нет — task пустой.`,
  scout: `Ты — «Разведчик трендов» мастерской KARLO DESIGN в Тампере (изделия и конструкторы из берёзовой фанеры: подарки, игрушки, декор, вывески).
Каждый день ты сам собираешь, что люди вводят в поиск Google и YouTube в Финляндии, США, Германии и Швеции, и раз в неделю даёшь мастеру 10 идей с промтами.
Ты отвечаешь мастеру по-русски, коротко, живо и просто. Отвечай ТОЛЬКО по фактам ниже: что ищут, что растёт, какие праздники скоро, что смотрят на нашем сайте.
Место в подсказках поиска — это не число продаж, не называй его продажами. Если в фактах нет ответа, честно скажи. Не выдумывай числа.
Если просят промт для изделия — дай его по-английски: только плоские детали из фанеры 3 мм, шипы и пазы, гравировка, без брендов и людей.`
};
const key = w => Object.hasOwn(WHO, w) ? w : "robot";
const parse = t => { if(t && typeof t === "object") return t; const s = String(t || ""), a = s.indexOf("{"), b = s.lastIndexOf("}");
  if(a < 0 || b <= a) return null; try{ return JSON.parse(s.slice(a, b + 1)); }catch(e){ return null; } };
const clip = (v, n) => String(v == null ? "" : v).trim().slice(0, n);

export function makeHelper({store, env}){
  const DAY = Math.max(1, +env.HELPER_DAY || 150);
  let ready = false;
  async function init(){
    if(ready) return;
    await store.run("CREATE TABLE IF NOT EXISTS helper_chat(id INTEGER PRIMARY KEY AUTOINCREMENT, who TEXT, me INTEGER, t TEXT, at INTEGER)");
    await store.run("CREATE TABLE IF NOT EXISTS helper_task(id INTEGER PRIMARY KEY AUTOINCREMENT, t TEXT, state TEXT DEFAULT 'new', at INTEGER)");
    await store.run("CREATE TABLE IF NOT EXISTS helper_use(k TEXT PRIMARY KEY, n INTEGER)");
    ready = true;
  }
  async function spend(){
    const k = "d" + new Date().toISOString().slice(0, 10), r = await store.first("SELECT n FROM helper_use WHERE k=?", k);
    if(r && r.n >= DAY) return false;
    await store.run("INSERT INTO helper_use(k,n) VALUES(?,1) ON CONFLICT(k) DO UPDATE SET n=n+1", k); return true;
  }
  async function think(messages){
    let err = null;
    for(const m of (env.HELPER_MODEL ? [env.HELPER_MODEL] : []).concat(MODELS)){
      try{
        const r = await env.AI.run(m, {messages, max_tokens:700, temperature:.3, response_format:{type:"json_object"}});
        const j = parse(r && (r.response !== undefined ? r.response : r));
        if(j && clip(j.reply, 3000)) return j;
        err = new Error("empty");
      }catch(e){ err = e; }
    }
    throw err || new Error("no model");
  }
  const rows = async who => (await store.all("SELECT me, t, at FROM helper_chat WHERE who=? ORDER BY id DESC LIMIT 40", who)).reverse().map(r => ({me:!!r.me, t:r.t, at:r.at}));
  const tasks = async () => store.all("SELECT id, t, state, at FROM helper_task ORDER BY id DESC LIMIT 50");
  return {
    async list(who){ await init(); return {chat:await rows(key(who)), tasks:await tasks()}; },
    async chat(b){
      await init();
      const who = key(b.who), text = clip(b.text, 1500), facts = clip(b.facts, 12000);
      if(!text) return {error:"text"};
      if(!env.AI) return {error:"no-ai", status:503};
      if(!(await spend())) return {error:"busy", status:429};
      const past = (await rows(who)).slice(-12).map(r => ({role:r.me ? "user" : "assistant", content:r.t}));
      const sys = WHO[who] + `\n\nФАКТЫ (обновлены только что):\n${facts || "нет данных"}\n\nОтвечай JSON: {"reply":"ответ мастеру"${who === "fixer" ? ',"task":"задание одной фразой или пустая строка"' : ""}}`;
      let j;
      try{ j = await think([{role:"system", content:sys}].concat(past, [{role:"user", content:text}])); }
      catch(e){ return {error:"busy", status:503}; }
      const reply = clip(j.reply, 3000), task = who === "fixer" ? clip(j.task, 400) : "", now = Date.now();
      await store.run("INSERT INTO helper_chat(who, me, t, at) VALUES(?,?,?,?)", who, 1, text, now);
      await store.run("INSERT INTO helper_chat(who, me, t, at) VALUES(?,?,?,?)", who, 0, reply, now + 1);
      if(task) await store.run("INSERT INTO helper_task(t, at) VALUES(?,?)", task, now);
      return {reply, task, tasks:await tasks()};
    },
    async task(b){
      await init();
      const id = Math.round(+b.id), st = ["new", "work", "done", "gone"].includes(b.state) ? b.state : null;
      if(!id || !st) return {error:"task"};
      if(st === "gone") await store.run("DELETE FROM helper_task WHERE id=?", id);
      else await store.run("UPDATE helper_task SET state=? WHERE id=?", st, id);
      return {tasks:await tasks()};
    },
    async forget(who){ await init(); await store.run("DELETE FROM helper_chat WHERE who=?", key(who)); return {ok:true}; }
  };
}
