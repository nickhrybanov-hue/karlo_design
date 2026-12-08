/* Karlo_design — the games of «Game — win a discount». The joystick menu (joymenu.js) shows each entry as a card.
   Add a game: one entry {href, icon, title:{en,fi,ru,uk}, desc:{en,fi,ru,uk}}; optional svg: an inline SVG icon, shown instead of the icon key. Loaded before joymenu.js on every page. */
window.KD_GAMES = (function(){
"use strict";
return [
  {href:"game.html#play", icon:"snake",
   title:{en:"Snake for three", fi:"Matopeli kolmelle", ru:"Змейка на троих", uk:"Змійка на трьох"},
   desc:{en:"Gather two friends, play a live round of snake on your phones and win a discount on your order.",
         fi:"Kokoa kaksi kaveria, pelatkaa matopeliä puhelimilla ja voita alennus tilaukseen.",
         ru:"Собери двух друзей, сыграйте вживую в змейку на телефонах и выиграй скидку на заказ.",
         uk:"Збери двох друзів, зіграйте наживо в змійку на телефонах і виграй знижку на замовлення."}},
  {href:"game-laser.html", icon:"laser",
   svg:'<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="24" y="2" width="16" height="9" rx="2" fill="currentColor"/><path d="M32 11v11" stroke="#ff6a3d" stroke-width="3" stroke-linecap="round"/><path d="M14 46l10-14 8 6 10-12 8 20z" fill="none" stroke="currentColor" stroke-width="3" stroke-dasharray="4 4" stroke-linejoin="round"/><circle cx="32" cy="24" r="4" fill="#ffd9a0"/><path d="M8 56h48" stroke="#D9A441" stroke-width="4" stroke-linecap="round"/></svg>',
   title:{en:"Laser cut", fi:"Laserleikkaus", ru:"Лазерная резка", uk:"Лазерне різання"},
   desc:{en:"Be the laser: trace the outline and cut the piece out of plywood. One minute, just for fun.",
         fi:"Ole laser: seuraa ääriviivaa ja leikkaa kappale vanerista. Minuutti, vain huvin vuoksi.",
         ru:"Стань лазером: веди по контуру и вырежи деталь из фанеры. Одна минута, просто для удовольствия.",
         uk:"Стань лазером: веди по контуру й виріж деталь із фанери. Одна хвилина, просто для задоволення."}},
  {href:"game-pack.html", icon:"pack",
   svg:'<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="8" y="8" width="48" height="48" rx="3" fill="none" stroke="currentColor" stroke-width="3"/><path d="M8 24h48M8 40h48M24 8v48M40 8v48" stroke="currentColor" stroke-width="1.2" opacity=".45"/><path d="M8 40h32v16H8z" fill="#D9A441"/><path d="M40 8h16v16H40z" fill="#b98549"/></svg>',
   title:{en:"Plywood packing", fi:"Vanerin pakkaus", ru:"Раскрой фанеры", uk:"Розкрій фанери"},
   desc:{en:"Plywood parts fall onto a 300 mm sheet — stack them tight, the laser cuts off full rows. Joystick control, just for fun.",
         fi:"Vaneriosat putoavat 300 mm levylle — pinoa tiiviisti, laser leikkaa täydet rivit. Ohjataan ohjaimella, vain huvin vuoksi.",
         ru:"Фанерные детали падают на лист 300 мм — укладывай плотно, лазер срезает полные ряды. Управление джойстиком, просто для удовольствия.",
         uk:"Фанерні деталі падають на аркуш 300 мм — укладай щільно, лазер зрізає повні ряди. Керування джойстиком, просто для задоволення."}},
  {href:"game-catch.html", icon:"catch",
   svg:'<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M30 6l3 6 6 1-4.5 4 1 6-5.5-3-5.5 3 1-6L21 13l6-1z" fill="#D9A441"/><circle cx="46" cy="26" r="4" fill="#ff6a3d"/><path d="M16 30c0-5 7-5 7 0 0-5 7-5 7 0 0 5-7 9-7 9s-7-4-7-9z" fill="currentColor"/><path d="M10 44h44l-4 14H14z" fill="#b98549" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"/></svg>',
   title:{en:"Catch the parts", fi:"Nappaa osat", ru:"Поймай детали", uk:"Злови деталі"},
   desc:{en:"Parts fly off the laser table — catch them in a wooden box and dodge the embers. One minute, just for fun.",
         fi:"Osat lentävät laserpöydältä — nappaa ne puulaatikkoon ja väistä kipinät. Minuutti, vain huvin vuoksi.",
         ru:"Детали слетают с лазерного стола — лови их в деревянную коробку и уворачивайся от угольков. Одна минута, просто для удовольствия.",
         uk:"Деталі злітають з лазерного столу — лови їх у дерев'яну коробку й ухиляйся від вуглинок. Одна хвилина, просто для задоволення."}},
];
})();
