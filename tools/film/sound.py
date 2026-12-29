"""python3 -I tools/film/sound.py <film.mp4.json> <out.wav>: the sound of a film, all of it made here (nobody's music): hum and crackle of the laser, a wooden click for every part that comes to its place, the landing, the propeller, a quiet kalimba"""
import json, sys, wave, numpy as np
m = json.load(open(sys.argv[1])); SR = 48000; D = m["dur"]; n = int(D * SR); L = np.zeros(n + SR); R = np.zeros(n + SR); rng = np.random.default_rng(4); t = np.arange(n + SR) / SR
def put(at, s, pan=0., g=1.):
    i = int(at * SR)
    if i < 0 or i >= len(L): return
    s = s[:len(L) - i]; L[i:i + len(s)] += s * g * np.cos((pan + 1) * np.pi / 4); R[i:i + len(s)] += s * g * np.sin((pan + 1) * np.pi / 4)
def band(x, lo, hi):
    F = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); return np.fft.irfft(F * (1 / (1 + (lo / np.maximum(f, 1)) ** 4)) * (1 / (1 + (f / hi) ** 4)), len(x))
# laser
a, b = m["cut"]; k = int((b - a + .3) * SR); tt = np.arange(k) / SR; env = np.clip(tt / .15, 0, 1) * np.clip((b - a + .3 - tt) / .3, 0, 1); hum = (np.sin(2 * np.pi * 118 * tt) + .5 * np.sin(2 * np.pi * 236 * tt + .4) + .25 * np.sin(2 * np.pi * 471 * tt)) * .035; fizz = band(rng.normal(size=k), 2500, 9000); fizz *= (.35 + .65 * (band(rng.normal(size=k), 1, 14) * 60).clip(0, 1)); put(a, (hum + fizz * .11) * env, 0, 1.5)
# air under a part that lifts off
for x in m["lifts"]:
    k = int(.5 * SR); w = band(rng.normal(size=k), 300, 1600) * np.sin(np.pi * np.arange(k) / k) ** 2; put(x, w, rng.uniform(-.4, .4), .06)
# wood
for h in m["hits"]:
    s = h["s"]; k = int(.22 * SR); q = np.arange(k) / SR; f = np.clip(2600 - s * 17, 700, 2500) * rng.uniform(.96, 1.04); c = sum(g * np.sin(2 * np.pi * f * r * q + p) * np.exp(-q * d) for r, g, d, p in [(1, 1, 55, 0), (1.83, .55, 80, 1), (2.71, .35, 120, 2), (.42, .7, 38, .5)]); c += band(rng.normal(size=k), 900, 7000) * np.exp(-q * 320) * 2.2
    if h["k"] == "land": c = np.sin(2 * np.pi * 96 * q) * np.exp(-q * 22) * 1.6 + c * .6
    if h["k"] == "clack": c = c + np.roll(c, int(.035 * SR)) * .7
    put(h["t"], c, rng.uniform(-.3, .3), {"click": .42, "clack": .5, "land": .2, "tick": .2}[h["k"]])
# propeller
if m["spin"]:
    q = t[: n - int(m["spin"] * SR)]; w = 15 * np.clip(q / 1.6, 0, 1) ** 1.5; ph = np.cumsum(w) / SR; s = band(rng.normal(size=len(q)), 120, 900) * (.35 + .65 * (.5 + .5 * np.cos(2 * ph)) ** 3) * np.clip(q / 1.4, 0, 1); put(m["spin"], s, .15, .16)
# kalimba, 96 beats a minute, D major pentatonic with a soft bass
def note(f, g=1.): k = int(1.9 * SR); q = np.arange(k) / SR; return g * (np.sin(2 * np.pi * f * q) * np.exp(-q * 3.1) + .28 * np.sin(2 * np.pi * f * 2.01 * q) * np.exp(-q * 6) + .16 * np.sin(2 * np.pi * f * 5.4 * q) * np.exp(-q * 26)) * np.clip(q / .003, 0, 1)
B = 60 / 96; hz = lambda s: 293.66 * 2 ** (s / 12); chords = [[0, 7, 12, 16], [-3, 4, 9, 16], [-5, 2, 7, 14], [-7, 0, 9, 12]]; tune = [[16, None, 19, 16, 14, None, 12, None], [12, None, 16, None, 9, 12, None, None], [14, None, 19, 14, 12, None, 7, None], [9, 12, None, 14, None, 16, None, None]]; mus = np.zeros((2, n + 3 * SR))
i = 0; x = .1
while x < D - .8:
    bar = (i // 8) % 4; e = i % 8; arp = chords[bar][[0, 2, 1, 3, 2, 1, 3, 2][e]]; vol = np.clip(x / 2, .35, 1)
    for f, g, p in [(hz(arp), .5, -.35), (hz(tune[bar][e]) if tune[bar][e] is not None and x > 3 else None, .8, .3), (hz(chords[bar][0] - 24) if e in (0, 5) else None, .9, 0)]:
        if f: s = note(f, g * vol); j = int((x + rng.uniform(-.006, .006)) * SR); j = max(j, 0); s = s[: mus.shape[1] - j]; mus[0, j:j + len(s)] += s * np.cos((p + 1) * np.pi / 4); mus[1, j:j + len(s)] += s * np.sin((p + 1) * np.pi / 4)
    i += 1; x += B / 2
mix = np.stack([L[:n], R[:n]]) + mus[:, :n] * .13
# a small room
k = int(.9 * SR); ir = rng.normal(size=(2, k)) * np.exp(-np.arange(k) / SR * 7); N = 1 << int(np.ceil(np.log2(n + k))); wet = np.stack([np.fft.irfft(np.fft.rfft(mix[c], N) * np.fft.rfft(ir[c], N), N)[:n] for c in (0, 1)]); wet *= .16 * np.sqrt((mix ** 2).mean()) / np.sqrt((wet ** 2).mean()) * 2
y = mix + wet; q = np.arange(n) / SR; y *= np.clip(q / .15, 0, 1) * np.clip((D - q) / 1.1, 0, 1); y = np.tanh(y / np.abs(y).max() * 3.2) * .86
w = wave.open(sys.argv[2], "wb"); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((y.T * 32767).astype("<i2").tobytes()); w.close(); print("ok", D)
