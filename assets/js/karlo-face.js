/* Karlo_design — KARLO, the little wooden master (an original character, vector, no images).
   A bust in a circle: a head of light lime wood with soft growth rings, a fringe of curly shavings, a short
   knot nose, big warm eyes, a pencil behind the ear, a shirt and a leather apron with wooden buttons.
   window.KarloFace.mount(el) → {set(state), mouth(viseme), look(x, y), destroy()}
   states: idle · greet · listen · think · speak · happy · sorry
   visemes: rest · M · A · E · O · smile (used by the lip-sync) */
(() => {
"use strict";
if(window.KarloFace) return;
const NS = "http://www.w3.org/2000/svg";
/* one mouth = left corner, upper lip, right corner, lower lip: the same commands for every shape, so it can morph */
const MOUTH = {
  rest:[87,123, 100,129, 113,123, 100,131], M:[88,125, 100,126.5, 112,125, 100,127.5], A:[89,121, 100,118, 111,121, 100,141],
  E:[85,122, 100,120, 115,122, 100,134], O:[93,122, 100,114, 107,122, 100,138], smile:[83,119, 100,127, 117,119, 100,139],
  small:[93,126, 100,127.5, 107,126, 100,129.5], sorry:[91,128, 100,123.5, 109,128, 100,127]
};
const md = m => `M${m[0]} ${m[1]}Q${m[2]} ${m[3]} ${m[4]} ${m[5]}Q${m[6]} ${m[7]} ${m[0]} ${m[1]}Z`;
let uid = 0;

function svg(id){
  const g = s => s.replace(/ID-/g, id + "-");
  return g(`<svg class="kf" viewBox="0 0 200 200" role="img" aria-hidden="true" focusable="false" xmlns="${NS}">
<defs>
  <radialGradient id="ID-wood" cx="42%" cy="34%" r="72%"><stop offset="0" stop-color="#f3d7a6"/><stop offset=".55" stop-color="#dcae74"/><stop offset="1" stop-color="#b37a45"/></radialGradient>
  <radialGradient id="ID-ear" cx="40%" cy="40%" r="70%"><stop offset="0" stop-color="#e2b57c"/><stop offset="1" stop-color="#a86f3c"/></radialGradient>
  <linearGradient id="ID-shav" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f7e2b9"/><stop offset="1" stop-color="#d9a66a"/></linearGradient>
  <linearGradient id="ID-apron" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7a4a2a"/><stop offset="1" stop-color="#4d2d18"/></linearGradient>
  <linearGradient id="ID-shirt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#efe4cf"/><stop offset="1" stop-color="#cdbd9f"/></linearGradient>
  <radialGradient id="ID-iris" cx="45%" cy="40%" r="60%"><stop offset="0" stop-color="#8a5a2e"/><stop offset=".7" stop-color="#4a2a14"/><stop offset="1" stop-color="#2a170a"/></radialGradient>
  <linearGradient id="ID-mouth" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a160a"/><stop offset="1" stop-color="#7a3420"/></linearGradient>
  <clipPath id="ID-head"><ellipse cx="100" cy="94" rx="49" ry="53"/></clipPath>
  <clipPath id="ID-eyeL"><ellipse cx="80" cy="93" rx="12.5" ry="14.5"/></clipPath>
  <clipPath id="ID-eyeR"><ellipse cx="120" cy="93" rx="12.5" ry="14.5"/></clipPath>
</defs>
<g class="kf-body">
  <path d="M38 200C40 170 58 152 100 150C142 152 160 170 162 200Z" fill="url(#ID-shirt)"/>
  <path d="M86 150L100 168L114 150" fill="none" stroke="#b9a684" stroke-width="2" stroke-linejoin="round"/>
  <path d="M64 200L70 168Q100 176 130 168L136 200Z" fill="url(#ID-apron)"/>
  <path d="M70 168L80 152M130 168L120 152" stroke="#5b3720" stroke-width="5" stroke-linecap="round"/>
  <circle cx="72.5" cy="170" r="3.6" fill="#d9a66a" stroke="#8a5a2e" stroke-width="1"/><circle cx="127.5" cy="170" r="3.6" fill="#d9a66a" stroke="#8a5a2e" stroke-width="1"/>
  <path d="M88 184h24v12a3 3 0 0 1-3 3H91a3 3 0 0 1-3-3Z" fill="#5f3a21" stroke="#8a5a2e" stroke-width=".8"/>
  <path d="M93 184v-6M98 184v-9" stroke="#D9A441" stroke-width="2.2" stroke-linecap="round"/>
  <path d="M66 186q34 6 68 0" fill="none" stroke="#D9A441" stroke-opacity=".5" stroke-width=".8" stroke-dasharray="2 2.5"/>
</g>
<g class="kf-head">
  <rect x="92" y="138" width="16" height="16" rx="5" fill="#c48a52"/>
  <circle cx="51.5" cy="100" r="9.5" fill="url(#ID-ear)"/><circle cx="148.5" cy="100" r="9.5" fill="url(#ID-ear)"/>
  <circle cx="52.5" cy="100" r="4" fill="none" stroke="#8a5a2e" stroke-opacity=".45" stroke-width="1.2"/><circle cx="147.5" cy="100" r="4" fill="none" stroke="#8a5a2e" stroke-opacity=".45" stroke-width="1.2"/>
  <g class="kf-pencil"><g transform="rotate(-38 150 70)"><rect x="139" y="66" width="34" height="7" rx="1.5" fill="#D9A441"/><rect x="139" y="66" width="34" height="2.4" fill="#f0c56a"/>
    <path d="M173 66l8 3.5-8 3.5z" fill="#e8c9a0"/><path d="M178.5 68.4l2.5 1.1-2.5 1.1z" fill="#2a1a10"/><rect x="135" y="66" width="5" height="7" rx="1.2" fill="#c96b5b"/></g></g>
  <ellipse cx="100" cy="94" rx="49" ry="53" fill="url(#ID-wood)"/>
  <g clip-path="url(#ID-head)" fill="none" stroke="#9c6534" stroke-linecap="round">
    <path d="M60 150C66 110 70 80 92 40" stroke-opacity=".16" stroke-width="1.2"/><path d="M140 150C134 112 132 84 112 42" stroke-opacity=".14" stroke-width="1.1"/>
    <path d="M70 152C76 120 78 96 96 52" stroke-opacity=".1" stroke-width=".9"/><path d="M131 152C126 122 124 98 108 54" stroke-opacity=".1" stroke-width=".9"/>
    <ellipse cx="128" cy="134" rx="5" ry="3.2" stroke-opacity=".22" stroke-width="1"/><ellipse cx="128" cy="134" rx="2" ry="1.2" stroke-opacity=".3" stroke-width="1"/>
    <ellipse cx="100" cy="96" rx="49" ry="53" stroke="#fff3dc" stroke-opacity=".18" stroke-width="3" transform="translate(-3 -3)"/>
  </g>
  <g class="kf-hair" fill="url(#ID-shav)" stroke="#b98349" stroke-width="1.1" stroke-linejoin="round">
    <path d="M58 70C54 52 66 38 80 40C76 48 78 56 86 58C76 60 66 64 58 70Z"/>
    <path d="M74 54C72 36 90 28 102 34C96 40 98 48 106 50C94 50 82 50 74 54Z"/>
    <path d="M98 48C100 32 120 28 130 38C122 40 120 48 126 54C116 50 106 48 98 48Z"/>
    <path d="M120 54C126 40 144 42 146 56C140 54 134 58 136 66C130 60 126 56 120 54Z"/>
    <path d="M84 58c-2-8 6-12 10-8M108 50c2-7 10-8 12-3M66 64c0-7 6-10 10-7" fill="none" stroke="#a8743f" stroke-width="1.2"/>
  </g>
  <g class="kf-brows" fill="none" stroke="#6b3f1f" stroke-width="3.6" stroke-linecap="round">
    <path class="kf-bl" d="M68 72Q79 66 90 70"/><path class="kf-br" d="M110 70Q121 66 132 72"/>
  </g>
  <g class="kf-eyes">
    <g clip-path="url(#ID-eyeL)"><ellipse cx="80" cy="93" rx="12.5" ry="14.5" fill="#fbf5ea"/>
      <g class="kf-iris"><circle cx="80" cy="95" r="8.2" fill="url(#ID-iris)"/><circle cx="80" cy="95" r="4.2" fill="#140a04"/><circle cx="83" cy="91.5" r="2.6" fill="#fff"/><circle cx="77.5" cy="98" r="1.1" fill="#fff" opacity=".7"/></g>
      <ellipse class="kf-lid" cx="80" cy="93" rx="13" ry="15" fill="#d6a56b"/></g>
    <g clip-path="url(#ID-eyeR)"><ellipse cx="120" cy="93" rx="12.5" ry="14.5" fill="#fbf5ea"/>
      <g class="kf-iris"><circle cx="120" cy="95" r="8.2" fill="url(#ID-iris)"/><circle cx="120" cy="95" r="4.2" fill="#140a04"/><circle cx="123" cy="91.5" r="2.6" fill="#fff"/><circle cx="117.5" cy="98" r="1.1" fill="#fff" opacity=".7"/></g>
      <ellipse class="kf-lid" cx="120" cy="93" rx="13" ry="15" fill="#d6a56b"/></g>
    <ellipse cx="80" cy="93" rx="12.5" ry="14.5" fill="none" stroke="#8a5a2e" stroke-opacity=".35" stroke-width="1"/>
    <ellipse cx="120" cy="93" rx="12.5" ry="14.5" fill="none" stroke="#8a5a2e" stroke-opacity=".35" stroke-width="1"/>
  </g>
  <g class="kf-joy" fill="none" stroke="#4a2a14" stroke-width="3.4" stroke-linecap="round"><path d="M69 96Q80 84 91 96"/><path d="M109 96Q120 84 131 96"/></g>
  <ellipse cx="68" cy="114" rx="8.5" ry="5.5" fill="#e0785a" opacity=".22"/><ellipse cx="132" cy="114" rx="8.5" ry="5.5" fill="#e0785a" opacity=".22"/>
  <g class="kf-nose"><ellipse cx="100" cy="109" rx="7.2" ry="6.2" fill="#c98d55"/><ellipse cx="100" cy="109" rx="3.6" ry="2.8" fill="none" stroke="#8a5a2e" stroke-opacity=".5" stroke-width="1"/><circle cx="97.6" cy="106.6" r="1.8" fill="#fff3dc" opacity=".7"/></g>
  <path class="kf-mouth" d="${md(MOUTH.rest)}" fill="url(#ID-mouth)" stroke="#5a2a14" stroke-width="1.2" stroke-linejoin="round"/>
</g>
</svg>`);
}

function mount(el){
  const id = "kf" + (++uid);
  el.insertAdjacentHTML("beforeend", svg(id));
  const root = el.lastElementChild, mouthEl = root.querySelector(".kf-mouth"), irises = root.querySelectorAll(".kf-iris");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let state = "idle", talking = false, blinkT = 0, alive = true;
  const shape = k => mouthEl.setAttribute("d", md(MOUTH[k] || MOUTH.rest));
  const restMouth = () => ({greet:"smile", happy:"smile", sorry:"sorry", listen:"small", think:"M"})[state] || "rest";

  function blink(){
    if(!alive) return;
    if(!reduce && state !== "happy"){ root.classList.add("blink"); setTimeout(() => root.classList.remove("blink"), 140);
      if(Math.random() < .18) setTimeout(() => { root.classList.add("blink"); setTimeout(() => root.classList.remove("blink"), 130); }, 260); }
    blinkT = setTimeout(blink, 2800 + Math.random() * 4200);
  }
  blinkT = setTimeout(blink, 1500);

  const api = {
    get state(){ return state; },
    set(s){ state = s; root.dataset.s = s; talking = s === "speak"; if(!talking) shape(restMouth()); },
    mouth(v){ if(talking) shape(v); },
    look(x, y){                                  /* x, y in −1…1 */
      if(reduce) return;
      x = Math.max(-1, Math.min(1, x)); y = Math.max(-1, Math.min(1, y));
      irises.forEach(i => i.style.transform = `translate(${x * 3.6}px, ${y * 3}px)`);
      root.style.setProperty("--tilt", (x * 3.5).toFixed(2) + "deg");
    },
    destroy(){ alive = false; clearTimeout(blinkT); root.remove(); }
  };
  api.set("idle");
  return api;
}
window.KarloFace = {mount, visemes:Object.keys(MOUTH)};
})();
