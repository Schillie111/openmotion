// Small sound toolkit. Everything is calculated, so there are no recordings and no licenses to check.
export const SR = 48000;
export const TAU = Math.PI * 2;
export const seconds = (d) => new Float32Array(Math.max(1, Math.round(d * SR)));
export const db = (v) => 10 ** (v / 20);
export const midi = (n) => 440 * 2 ** ((n - 69) / 12);
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export function random(seed = 1) { let s = (seed * 48271) % 2147483647 || 1; return () => (s = (s * 48271) % 2147483647) / 2147483647; }
// Line through points [[time, value], ...]
export function curve(points) { let i = 0; return (t) => { if (t < points[i][0]) i = 0; while (i < points.length - 2 && t > points[i + 1][0]) i++; const [a, x] = points[i], [b, y] = points[Math.min(i + 1, points.length - 1)]; return b <= a ? y : x + (y - x) * clamp((t - a) / (b - a)); }; }
export function make(d, fn) { const o = seconds(d); for (let i = 0; i < o.length; i++) o[i] = fn(i / SR, i); return o; }
export function tone(d, freq, env, shape = Math.sin) { let p = 0; return make(d, (t) => { p += (TAU * (typeof freq === "function" ? freq(t) : freq)) / SR; return shape(p) * env(t); }); }
export const decay = (k, a = 0.003) => (t) => Math.min(1, t / a) * Math.exp(-t * k);
export function noise(d, seed = 1) { const r = random(seed); return make(d, () => r() * 2 - 1); }
// Two-pole filter whose frequency can move
export function filter(x, type, freq, q = 0.7) {
  const o = new Float32Array(x.length); let lo = 0, ba = 0; const at = typeof freq === "function" ? freq : () => freq;
  let g = 0, k = 1 / q; for (let i = 0; i < x.length; i++) { if (i % 16 === 0) g = Math.tan((Math.PI * clamp(at(i / SR), 15, SR * 0.45)) / SR); const h = (x[i] - lo - (g + k) * ba) / (1 + g * (g + k)), b = ba + g * h, l = lo + g * b; ba = b + g * h; lo = l + g * b; o[i] = type === "low" ? l : type === "high" ? h : b * k; }
  return o;
}
export const shape = (x, env) => { for (let i = 0; i < x.length; i++) x[i] *= env(i / SR); return x; };
export const gain = (x, g) => { for (let i = 0; i < x.length; i++) x[i] *= g; return x; };
export function add(...list) { const o = new Float32Array(Math.max(...list.map((x) => x.length))); list.forEach((x) => { for (let i = 0; i < x.length; i++) o[i] += x[i]; }); return o; }
export const later = (x, d) => { const o = new Float32Array(x.length + Math.round(d * SR)); o.set(x, Math.round(d * SR)); return o; };
export const peak = (x) => { let m = 1e-9; for (const v of x) m = Math.max(m, Math.abs(v)); return m; };
export const level = (x, p = 1) => gain(x, p / peak(x));
export const bus = (d) => [seconds(d), seconds(d)];
// Puts a mono sound on a stereo track
export function put(track, x, t, g = 1, pan = 0) { const a = ((clamp(pan, -1, 1) + 1) * Math.PI) / 4, L = Math.cos(a) * 1.414 * g, R = Math.sin(a) * 1.414 * g, s = Math.round(t * SR); for (let i = Math.max(0, -s); i < x.length && s + i < track[0].length; i++) { track[0][s + i] += x[i] * L; track[1][s + i] += x[i] * R; } }
// Room sound from a few echo lines
export function reverb(track, { size = 1, time = 1.8, dark = 3800 } = {}) {
  const n = track[0].length, mono = new Float32Array(n), out = [new Float32Array(n), new Float32Array(n)]; for (let i = 0; i < n; i++) mono[i] = (track[0][i] + track[1][i]) * 0.5;
  const pre = filter(filter(mono, "high", 180), "low", dark), lens = [1557, 1617, 1491, 1422, 1277, 1356, 1188, 1116].map((v) => Math.round(v * 1.45 * size)), c = 1 - Math.exp((-TAU * dark) / SR);
  lens.forEach((L, j) => { const b = new Float32Array(L), fb = 10 ** ((-3 * L) / SR / time), o = out[j % 2]; let p = 0, lp = 0; for (let i = 0; i < n; i++) { const y = b[p]; lp += c * (y - lp); b[p] = pre[i] + lp * fb; o[i] += y * 0.25; if (++p === L) p = 0; } });
  [[225, 341], [556, 441]].forEach((pair) => out.forEach((o, ch) => { const L = Math.round((pair[0] + ch * 23) * 1.45), b = new Float32Array(L); let p = 0; for (let i = 0; i < n; i++) { const y = b[p], v = o[i] + y * 0.5; b[p] = v; o[i] = y - v * 0.5; if (++p === L) p = 0; } }));
  return out;
}
