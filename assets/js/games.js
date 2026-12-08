/* Karlo_design — the games of «Game — win a discount». The joystick menu (joymenu.js) shows each entry as a card.
   Add a game: one entry {href, icon, title:{en,fi,ru,uk}, desc:{en,fi,ru,uk}}. Loaded before joymenu.js on every page. */
window.KD_GAMES = (function(){
"use strict";
return [
  {href:"game.html#play", icon:"snake",
   title:{en:"Snake for three", fi:"Matopeli kolmelle", ru:"Змейка на троих", uk:"Змійка на трьох"},
   desc:{en:"Gather two friends, play a live round of snake on your phones and win a discount on your order.",
         fi:"Kokoa kaksi kaveria, pelatkaa matopeliä puhelimilla ja voita alennus tilaukseen.",
         ru:"Собери двух друзей, сыграйте вживую в змейку на телефонах и выиграй скидку на заказ.",
         uk:"Збери двох друзів, зіграйте наживо в змійку на телефонах і виграй знижку на замовлення."}},
];
})();
