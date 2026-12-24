const S = (i, h, q) => Object.assign({i, h}, q);
/* figures of the stadiums (kd-stadium.js): node tools/art/build.cjs <dir> [sheet.png] ./stadium.cjs kd-stadium-art.js KDStadiumArt — kind round drawings only */
const LIST = {
  run:S("f:person-running", 26), hand:S("f:person-playing-handball", 26), horse:S("f:horse", 24, {b:1.6}), cup:S("f:trophy", 24)
};
module.exports = {LIST};
