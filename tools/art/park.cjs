/* figures of the mechanical park (kd-park.js): node tools/art/build.cjs <dir> [sheet.png] ./park.cjs kd-park-art.js KDParkArt */
const S = (i, h, q) => Object.assign({i, h}, q), W = (i, h, q) => Object.assign({i, h, wall:1}, q);
/* kind and childlike (owner, Dec 23 2026: «добрее, по-детски»): only the round friendly drawings of Fluent, no skulls, no spikes, no fangs */
const LIST = {
  wing:W("f:wing", 84, {b:1.8, c:2, line:.8, lw:2.4}), dragon:W("f:dragon", 92, {b:1.8, c:2.4, line:1.7}), racer:W("f:carousel-horse", 104, {b:1.8, c:2.4, line:2, lw:1.8}), face:W("f:robot", 46, {b:1.6}),
  whale:W("f:spouting-whale", 30), star:W("f:glowing-star", 30), pony:S("f:carousel-horse", 38, {b:1.6, line:.5, lw:1}), owl:W("f:owl", 40, {b:1.6}),
  cat:S("f:cat", 17), bear:S("f:teddy-bear", 18), rabbit:S("f:rabbit", 17), duck:S("f:duck", 17), chick:S("f:front-facing-baby-chick", 17), elephant:S("f:elephant", 17), dog:S("f:dog", 17), panda:S("f:penguin", 18)
};
module.exports = {LIST};
