/* Karlo Core on Google — SHA-256 and PBKDF2-HMAC-SHA256 in plain JavaScript (Apps Script has no PBKDF2).
   Gives exactly the same results as WebCrypto in the other cores, so a password set on any core works on all of them. */
var K256_ = [0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,
  0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,
  0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,
  0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,
  0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
var W_ = typeof Int32Array !== "undefined" ? new Int32Array(64) : new Array(64);
/* one 64-byte block (16 words) into the state h (8 words) */
function shaBlock_(h, w16){
  var w = W_, i, a = h[0], b = h[1], c = h[2], d = h[3], e = h[4], f = h[5], g = h[6], k = h[7], t1, t2, x, y;
  for(i = 0; i < 16; i++) w[i] = w16[i];
  for(i = 16; i < 64; i++){
    x = w[i - 15]; y = w[i - 2];
    w[i] = (((x >>> 7 | x << 25) ^ (x >>> 18 | x << 14) ^ (x >>> 3)) + w[i - 16] + ((y >>> 17 | y << 15) ^ (y >>> 19 | y << 13) ^ (y >>> 10)) + w[i - 7]) | 0;
  }
  for(i = 0; i < 64; i++){
    t1 = (k + ((e >>> 6 | e << 26) ^ (e >>> 11 | e << 21) ^ (e >>> 25 | e << 7)) + ((e & f) ^ (~e & g)) + K256_[i] + w[i]) | 0;
    t2 = (((a >>> 2 | a << 30) ^ (a >>> 13 | a << 19) ^ (a >>> 22 | a << 10)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
    k = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
  }
  h[0] = (h[0] + a) | 0; h[1] = (h[1] + b) | 0; h[2] = (h[2] + c) | 0; h[3] = (h[3] + d) | 0;
  h[4] = (h[4] + e) | 0; h[5] = (h[5] + f) | 0; h[6] = (h[6] + g) | 0; h[7] = (h[7] + k) | 0;
}
function shaInit_(){ return [0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19]; }
function utf8_(s){ var out = [], i, c; s = unescape(encodeURIComponent(s)); for(i = 0; i < s.length; i++){ c = s.charCodeAt(i); out.push(c); } return out; }
/* full SHA-256 of a byte array, starting from state h0 after `done` bytes already hashed → 8 words */
function shaBytes_(bytes, h0, done){
  var h = h0 ? h0.slice() : shaInit_(), n = bytes.length, total = (done || 0) + n, i, j, w = new Array(16);
  var msg = bytes.slice(); msg.push(0x80); while(msg.length % 64 !== 56) msg.push(0);
  var bits = total * 8; for(i = 7; i >= 0; i--) msg.push(i >= 4 ? 0 : (bits >>> ((7 - i) * 8 - 0)) & 0xff);
  /* the last 8 bytes: high 32 bits are 0 for any message under 512 MB, low 32 bits big-endian */
  msg.length -= 4; msg.push((bits >>> 24) & 0xff, (bits >>> 16) & 0xff, (bits >>> 8) & 0xff, bits & 0xff);
  for(i = 0; i < msg.length; i += 64){ for(j = 0; j < 16; j++) w[j] = msg[i + 4 * j] << 24 | msg[i + 4 * j + 1] << 16 | msg[i + 4 * j + 2] << 8 | msg[i + 4 * j + 3]; shaBlock_(h, w); }
  return h;
}
/* PBKDF2-HMAC-SHA256, one 32-byte block (what the cores use), password and salt as text → hex */
function pbkdf2Hex_(password, salt, iterations){
  var key = utf8_(password), i, j;
  if(key.length > 64){ var kh = shaBytes_(key); key = []; for(i = 0; i < 8; i++) key.push(kh[i] >>> 24 & 255, kh[i] >>> 16 & 255, kh[i] >>> 8 & 255, kh[i] & 255); }
  while(key.length < 64) key.push(0);
  var ipad = [], opad = [], w = new Array(16);
  for(i = 0; i < 64; i++){ ipad.push(key[i] ^ 0x36); opad.push(key[i] ^ 0x5c); }
  var hi = shaInit_(), ho = shaInit_();                 /* the states after the pads, computed once */
  for(j = 0; j < 16; j++) w[j] = ipad[4 * j] << 24 | ipad[4 * j + 1] << 16 | ipad[4 * j + 2] << 8 | ipad[4 * j + 3]; shaBlock_(hi, w);
  for(j = 0; j < 16; j++) w[j] = opad[4 * j] << 24 | opad[4 * j + 1] << 16 | opad[4 * j + 2] << 8 | opad[4 * j + 3]; shaBlock_(ho, w);
  /* U1 = HMAC(P, salt || 00000001) */
  var inner = shaBytes_(utf8_(salt).concat([0, 0, 0, 1]), hi, 64), u = new Array(8), t = new Array(8), s;
  var buf = [];
  for(i = 0; i < 8; i++) buf.push(inner[i] >>> 24 & 255, inner[i] >>> 16 & 255, inner[i] >>> 8 & 255, inner[i] & 255);
  s = shaBytes_(buf, ho, 64); for(i = 0; i < 8; i++){ u[i] = s[i]; t[i] = s[i]; }
  /* the rest: each HMAC of a 32-byte value is exactly 2 blocks (inner + outer), padding precomputed */
  var blk = new Array(16); blk[8] = 0x80000000; for(i = 9; i < 15; i++) blk[i] = 0; blk[15] = (64 + 32) * 8;
  var h = new Int32Array(8), h2 = new Int32Array(8), b2 = new Int32Array(16);
  for(i = 0; i < 16; i++) b2[i] = blk[i] | 0;
  for(var n = 1; n < iterations; n++){
    for(i = 0; i < 8; i++){ h[i] = hi[i]; h2[i] = ho[i]; b2[i] = u[i]; }
    shaBlock_(h, b2);
    for(i = 0; i < 8; i++) b2[i] = h[i];
    shaBlock_(h2, b2);
    for(i = 0; i < 8; i++){ u[i] = h2[i]; t[i] ^= h2[i]; }
  }
  var hex = ""; for(i = 0; i < 8; i++) hex += ("0000000" + (t[i] >>> 0).toString(16)).slice(-8);
  return hex;
}
