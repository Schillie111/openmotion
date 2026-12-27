// Sound effects. Each one returns a mono sound with a peak of about 1.
import { SR, TAU, add, clamp, curve, decay, filter, gain, later, level, make, noise, random, seconds, shape, tone } from "./dsp.mjs";

const thud = (f, k, seed = 1) => add(tone(0.4, (t) => f * (0.6 + 0.8 * Math.exp(-t * 40)), decay(k)), gain(shape(filter(noise(0.08, seed), "low", 900), decay(60)), 0.6));
const bell = (f, d = 1.8, k = 3) => add(...[[1, 1], [2.76, 0.4], [5.4, 0.2], [2.01, 0.3]].map(([r, a], i) => gain(tone(d, f * r, decay(k * (1 + i * 0.6), 0.002)), a)));
const crackle = (d, n, seed, lo = 1500) => { const r = random(seed), o = seconds(d); for (let i = 0; i < n; i++) { const s = Math.floor(r() * (o.length - 400)), a = r() ** 2; for (let j = 0; j < 300; j++) o[s + j] += (r() * 2 - 1) * a * Math.exp(-j / 40); } return filter(filter(o, "high", lo), "low", 5200); };
const air = (d, points, q = 1.4, seed = 3) => filter(noise(d, seed), "band", curve(points), q);

const STEPS = {
  wood: (s) => add(thud(120, 26, s), gain(tone(0.12, 330 + 30 * (s % 3), decay(48)), 0.35)),
  stone: (s) => add(gain(thud(95, 40, s), 0.6), gain(shape(filter(noise(0.1, s + 5), "band", 2300 + 200 * (s % 4), 1.2), decay(48)), 1)),
  earth: (s) => add(gain(thud(80, 34, s), 0.8), shape(filter(noise(0.16, s + 9), "low", 1100), decay(28))),
  grass: (s) => add(gain(thud(70, 36, s), 0.4), shape(filter(noise(0.2, s + 9), "band", 3000, 0.8), curve([[0, 0], [0.03, 1], [0.09, 0.4], [0.2, 0]]))),
  snow: (s) => shape(add(filter(noise(0.24, s), "band", 1500, 0.9), gain(crackle(0.24, 60, s + 2, 2500), 1.2)), curve([[0, 0], [0.04, 1], [0.12, 0.6], [0.24, 0]])),
  water: (s) => shape(add(air(0.36, [[0, 900], [0.1, 2200], [0.36, 700]], 1, s), gain(tone(0.3, (t) => 420 + 900 * t, decay(12)), 0.2)), curve([[0, 0], [0.03, 1], [0.36, 0]])),
};
export const step = (surface = "wood", n = 1) => level((STEPS[surface] || STEPS.wood)(1 + (n % 5)));

export const HITS = {
  whoosh: () => shape(air(0.7, [[0, 300], [0.32, 2600], [0.7, 400]], 1.1), curve([[0, 0], [0.3, 1], [0.7, 0]])),
  swish: () => shape(air(0.3, [[0, 1500], [0.12, 5200], [0.3, 2000]], 1.4), curve([[0, 0], [0.11, 1], [0.3, 0]])),
  rise: () => add(shape(air(2.2, [[0, 300], [2.2, 5200]], 2), curve([[0, 0], [2.1, 1], [2.2, 0]])), gain(tone(2.2, (t) => 110 * 2 ** (t * 0.8), curve([[0, 0], [2.1, 1], [2.2, 0]])), 0.3)),
  sting: () => add(...[73.4, 103.8, 155.6, 220, 311.1].map((f, i) => gain(filter(tone(2.6, (t) => f * (1 + 0.004 * Math.sin(TAU * 6 * t + i)), decay(1.7, 0.012), (p) => ((p / TAU) % 1) * 2 - 1), "low", (t) => 400 + 3600 * Math.exp(-t * 3)), 0.3)), gain(thud(52, 7, 2), 1.1)),
  boom: () => add(tone(2, (t) => 38 + 52 * Math.exp(-t * 9), decay(2.6, 0.004)), gain(shape(filter(noise(1.4, 4), "low", 260), decay(4)), 0.9)),
  stamp: () => add(gain(thud(64, 12, 3), 1), gain(shape(filter(noise(0.12, 8), "band", 1800, 0.8), decay(42)), 0.7)),
  thunder: () => { const r = filter(noise(4, 6), "low", curve([[0, 1800], [0.3, 700], [4, 120]])); return shape(add(r, gain(crackle(4, 26, 5, 300), 0.7)), curve([[0, 0], [0.03, 1], [0.35, 0.45], [0.7, 0.8], [1.3, 0.35], [1.9, 0.5], [4, 0]])); },
  creak: () => { let p = 0; const r = random(4); let j = 0; return filter(make(1.1, (t, i) => { if (i % 900 === 0) j = r(); p += (52 + 60 * Math.sin(t * 3.4) + 26 * j) / SR; return (p % 1 < 0.06 ? 1 : 0) * curve([[0, 0], [0.12, 1], [0.7, 0.7], [1.1, 0]])(t); }), "band", (t) => 620 + 480 * Math.sin(t * 2.8), 5); },
  door: () => add(thud(78, 14, 6), later(gain(shape(filter(noise(0.1, 3), "band", 2600, 2), decay(50)), 0.5), 0.05), later(gain(thud(130, 30, 7), 0.5), 0.09)),
  knock: () => add(...[0, 0.2, 0.42].map((d) => later(add(thud(170, 32, 3), gain(tone(0.1, 520, decay(60)), 0.4)), d))),
  chime: () => add(...[0, 0.09, 0.18, 0.3].map((d, i) => later(gain(bell([880, 1108.7, 1318.5, 1760][i], 1.8, 3.4), 0.6), d))),
  bell: () => bell(392, 3.4, 1.3),
  flicker: () => shape(add(crackle(0.7, 34, 8), gain(tone(0.7, 118, () => 0.2, (p) => Math.sign(Math.sin(p))), 0.5)), (t) => (Math.sin(t * 61) + Math.sin(t * 37) > 0.2 ? 1 : 0.05) * (1 - t / 0.7)),
  heartbeat: () => add(thud(54, 15, 1), later(gain(thud(46, 13, 2), 0.7), 0.24)),
  pop: () => tone(0.12, (t) => 380 + 2600 * t, decay(34)),
  click: () => shape(filter(noise(0.05, 2), "band", 3200, 2), decay(110)),
  boing: () => tone(0.6, (t) => 190 + 90 * Math.sin(t * 46) * Math.exp(-t * 5) + 160 * t, decay(6)),
  paper: () => shape(filter(noise(0.4, 7), "band", (t) => 3000 + 1800 * Math.sin(t * 40), 0.9), (t) => clamp(Math.sin(t * 24) * 0.5 + 0.5) * (1 - t / 0.4)),
  splash: () => shape(air(1, [[0, 700], [0.08, 3200], [1, 600]], 0.8), curve([[0, 0], [0.02, 1], [0.2, 0.45], [1, 0]])),
  sparkle: () => { const r = random(9); return add(...Array.from({ length: 12 }, (_, i) => later(gain(bell(1800 + 2400 * r(), 0.7, 7), 0.3), i * 0.06 + r() * 0.05))); },
  gust: () => shape(air(2.4, [[0, 250], [1.1, 900], [2.4, 250]], 2.4, 5), curve([[0, 0], [1, 1], [2.4, 0]])),
  land: () => add(thud(66, 18, 5), gain(shape(filter(noise(0.2, 6), "low", 1400), decay(26)), 0.5)),
};
// Sounds that last: d = length in seconds
export const BEDS = {
  rain: (d) => add(gain(filter(filter(noise(d, 21), "high", 700), "low", 7500), 0.42), gain(crackle(d, d * 90, 22, 1800), 0.8)),
  wind: (d) => filter(noise(d, 23), "band", (t) => 330 + 170 * Math.sin(t * 0.7) + 90 * Math.sin(t * 1.9), 2.2),
  sea: (d) => shape(filter(noise(d, 24), "low", (t) => 700 + 500 * Math.sin(t * 0.9)), (t) => 0.45 + 0.4 * Math.sin(t * 0.9 - 0.6)),
  fire: (d) => add(gain(filter(noise(d, 25), "low", 240), 0.7), crackle(d, d * 16, 26, 900)),
  night: (d) => add(gain(filter(noise(d, 27), "low", 420), 0.25), make(d, (t) => { const c = t % 1.7; return c < 0.5 ? 0.16 * Math.sin(TAU * 4150 * t) * Math.max(0, Math.sin(TAU * 26 * c)) * Math.sin((Math.PI * c) / 0.5) : 0; })),
  forest: (d) => add(gain(filter(noise(d, 28), "band", (t) => 900 + 300 * Math.sin(t * 0.6), 0.8), 0.3), (() => { const o = seconds(d), r = random(29); for (let t = 0.6; t < d - 0.6; t += 1.1 + 2 * r()) { const f = 2300 + 1500 * r(), x = tone(0.16, (u) => f * (1 + 0.25 * Math.sin(u * 50)), curve([[0, 0], [0.03, 0.2], [0.16, 0]])); for (const g of [0, 0.2]) { const s = Math.round((t + g) * SR); for (let i = 0; i < x.length && s + i < o.length; i++) o[s + i] += x[i]; } } return o; })()),
  room: (d) => add(gain(filter(noise(d, 30), "low", 160), 0.6), make(d, (t) => { const c = t % 1; return c < 0.03 ? 0.25 * Math.sin(TAU * (t % 2 < 1 ? 1900 : 1500) * c) * Math.exp(-c * 160) : 0; })),
  city: (d) => add(filter(noise(d, 31), "low", 300), gain(filter(noise(d, 32), "band", 900, 0.7), 0.12)),
};
export const effect = (is) => (HITS[is] ? level(HITS[is]()) : null);
export const names = { hits: Object.keys(HITS), beds: Object.keys(BEDS), steps: Object.keys(STEPS) };
