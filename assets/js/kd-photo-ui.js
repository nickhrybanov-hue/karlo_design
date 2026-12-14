/* KPhotoUI — «Photo of the piece» block (lab kit panel): scenes, views, a photo that ripens sample by sample, PNG download.
   The photo is computed from the same 3D parts that go to the laser (kd-photo.js, loaded only on the first press).
   KPhotoUI.mount(box, model, name, colors?) */
(function(){
  const SRC = document.currentScript && document.currentScript.src;
  const T = {
    ru:{h:"Фото изделия", d:"Фото считается из настоящей 3D-модели — тех же деталей, что идут на лазер. Сначала быстрый кадр, потом он «дозревает».", go:"Сделать фото",
        s_studio:"Студия", s_window:"Деревянный стол", s_shelf:"Полка в интерьере", s_dark:"Тёмная премиум-сцена", s_assembly:"Сборка",
        v_q34:"3/4", v_side:"Сбоку", v_top:"Сверху", v_close:"Крупно", wait:"Готовлю сцену…", ripe:"Дозревает: {n} из {of} проходов · {s} с", done:"Готово за {s} с · {n} проходов", rast:"Готово за {s} с (быстрый режим без трассировки — устройство не поддерживает)",
        png:"Скачать PNG {w}", fail:"Не получилось сделать фото на этом устройстве.", scene:"Сцена", view:"Ракурс"},
    uk:{h:"Фото виробу", d:"Фото рахується з справжньої 3D-моделі — тих самих деталей, що йдуть на лазер. Спершу швидкий кадр, потім він «дозріває».", go:"Зробити фото",
        s_studio:"Студія", s_window:"Дерев'яний стіл", s_shelf:"Полиця в інтер'єрі", s_dark:"Темна преміум-сцена", s_assembly:"Збирання",
        v_q34:"3/4", v_side:"Збоку", v_top:"Згори", v_close:"Великим планом", wait:"Готую сцену…", ripe:"Дозріває: {n} з {of} проходів · {s} с", done:"Готово за {s} с · {n} проходів", rast:"Готово за {s} с (швидкий режим без трасування — пристрій не підтримує)",
        png:"Завантажити PNG {w}", fail:"Не вдалося зробити фото на цьому пристрої.", scene:"Сцена", view:"Ракурс"},
    fi:{h:"Tuotekuva", d:"Kuva lasketaan oikeasta 3D-mallista — samoista osista, jotka menevät laseriin. Ensin nopea kuva, sitten se tarkentuu.", go:"Ota kuva",
        s_studio:"Studio", s_window:"Puupöytä", s_shelf:"Hylly sisustuksessa", s_dark:"Tumma premium", s_assembly:"Kokoaminen",
        v_q34:"3/4", v_side:"Sivulta", v_top:"Ylhäältä", v_close:"Lähikuva", wait:"Valmistelen näkymää…", ripe:"Tarkentuu: {n}/{of} kierrosta · {s} s", done:"Valmis {s} s · {n} kierrosta", rast:"Valmis {s} s (nopea tila ilman säteenseurantaa — laite ei tue)",
        png:"Lataa PNG {w}", fail:"Kuvaa ei saatu tehtyä tällä laitteella.", scene:"Näkymä", view:"Kulma"},
    en:{h:"Photo of the piece", d:"The photo is computed from the real 3D model — the same parts that go to the laser. A quick frame first, then it ripens.", go:"Take a photo",
        s_studio:"Studio", s_window:"Wooden table", s_shelf:"Shelf in a room", s_dark:"Dark premium scene", s_assembly:"Assembly",
        v_q34:"3/4", v_side:"Side", v_top:"Top", v_close:"Close-up", wait:"Setting up the scene…", ripe:"Ripening: {n} of {of} passes · {s} s", done:"Done in {s} s · {n} passes", rast:"Done in {s} s (quick mode without ray tracing — this device does not support it)",
        png:"Download PNG {w}", fail:"Could not make the photo on this device.", scene:"Scene", view:"View"},
  };
  const tx = k => { const l = (window.KD && KD.lang) || "en"; return (T[l] || T.en)[k] || T.en[k]; };
  const fill = (s, o) => s.replace(/\{(\w+)\}/g, (m, k) => o[k] != null ? o[k] : m);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;"})[c]);
  let lib = null;
  const load = () => lib || (lib = import(new URL("kd-photo.js?v=ph1", SRC || location.href).href).then(() => window.KPhoto));
  const SC = ["studio", "window", "shelf", "dark", "assembly"], VW = ["q34", "side", "top", "close"];
  function mount(box, model, name, colors){
    const st = {scene:"studio", view:"q34", busy:0, url:null};
    const el = document.createElement("div"); el.className = "kp"; box.appendChild(el);
    const draw = () => {
      el.innerHTML = `<h4>📷 ${esc(tx("h"))}</h4><p class="kp-d">${esc(tx("d"))}</p>
        <div class="kp-row" role="group" aria-label="${esc(tx("scene"))}">${SC.map(s => `<button type="button" class="kp-ch${s === st.scene ? " on" : ""}" aria-pressed="${s === st.scene}" data-s="${s}">${esc(tx("s_" + s))}</button>`).join("")}</div>
        <div class="kp-row" role="group" aria-label="${esc(tx("view"))}">${VW.map(s => `<button type="button" class="kp-ch${s === st.view ? " on" : ""}" aria-pressed="${s === st.view}" data-v="${s}">${esc(tx("v_" + s))}</button>`).join("")}</div>
        <button type="button" class="btn pri kp-go">${esc(tx("go"))}</button>
        <figure class="kp-fig" hidden><img alt="${esc(tx("h") + " — " + (name || ""))}"><figcaption class="kp-st" aria-live="polite"></figcaption></figure>
        <div class="kp-dl" hidden></div>`;
    };
    draw();
    el.addEventListener("click", e => {
      const b = e.target.closest("button"); if(!b || st.busy) return;
      if(b.dataset.s){ st.scene = b.dataset.s; draw(); shoot(); }
      else if(b.dataset.v){ st.view = b.dataset.v; draw(); shoot(); }
      else if(b.classList.contains("kp-go")) shoot();
    });
    async function shoot(){
      st.busy = 1; el.querySelectorAll("button").forEach(b => b.disabled = true);
      const fig = el.querySelector(".kp-fig"), img = fig.querySelector("img"), cap = fig.querySelector(".kp-st"); fig.hidden = false; cap.textContent = tx("wait");
      try{
        const K = await load(), small = innerWidth < 700, w = small ? 900 : 1280;
        const r = await K.render(model, {scene:st.scene, view:st.view, w, h:Math.round(w * .75), paint:colors ? {colors} : null,
          onStep:p => { img.src = p.url(); cap.textContent = fill(tx("ripe"), {n:Math.floor(p.samples), of:p.of, s:(p.ms / 1000).toFixed(1)}); }});
        img.src = r.url; cap.textContent = fill(tx(r.mode === "raster" ? "rast" : "done"), {s:(r.ms / 1000).toFixed(1), n:r.samples});
        const dl = el.querySelector(".kp-dl"); dl.hidden = false;
        dl.innerHTML = [2048, 4096].map(W => `<button type="button" class="btn kp-png" data-w="${W}">${esc(fill(tx("png"), {w:W}))}</button>`).join("");
        dl.querySelectorAll(".kp-png").forEach(b => b.onclick = async () => {
          const W = +b.dataset.w; b.disabled = true; const old = b.textContent; b.textContent = tx("wait");
          try{ const big = await K.render(model, {scene:st.scene, view:st.view, w:W, h:Math.round(W * .75), png:true, paint:colors ? {colors} : null, maxMs:W > 3000 ? 40000 : 25000});
            const a = document.createElement("a"); a.href = big.url; a.download = `karlo-${(name || "photo").replace(/[^\p{L}\p{N}]+/gu, "-")}-${st.scene}-${st.view}-${W}.png`; a.click(); }
          catch(e){ console.warn(e); }
          b.textContent = old; b.disabled = false;
        });
      }catch(e){ console.warn("KPhotoUI", e); cap.textContent = tx("fail"); }
      st.busy = 0; el.querySelectorAll(".kp-ch,.kp-go").forEach(b => b.disabled = false);
    }
  }
  window.KPhotoUI = {mount};
})();
