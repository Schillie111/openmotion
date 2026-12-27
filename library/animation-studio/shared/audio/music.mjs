// Film music from notes. Each mood has its own key, speed, chords and instruments. The seed changes the melody.
import { SR, TAU, add, bus, clamp, curve, decay, filter, gain, make, midi, noise, put, random, shape, tone } from "./dsp.mjs";

const saw = (p) => ((p / TAU) % 1) * 2 - 1, memo = new Map();
const keep = (key, fn) => { if (!memo.has(key)) memo.set(key, fn()); return memo.get(key); };
const PLAY = {
  pad: (n, d) => { const f = midi(n), e = curve([[0, 0], [Math.min(0.7, d * 0.35), 1], [d, 0.85], [d + 0.8, 0]]); return filter(add(...[-0.004, 0.0035, 0.001].map((x) => tone(d + 0.8, f * (1 + x), e, saw))), "low", (t) => 520 + 260 * Math.sin(t * 0.8), 0.7); },
  strings: (n, d) => { const f = midi(n), e = curve([[0, 0], [0.09, 1], [d, 0.7], [d + 0.25, 0]]); return filter(add(...[-0.003, 0.003].map((x) => tone(d + 0.25, (t) => f * (1 + x + 0.004 * Math.sin(TAU * 5.4 * t) * clamp(t * 3)), e, saw))), "low", 2300, 0.8); },
  short: (n) => { const f = midi(n); return filter(add(...[-0.003, 0.003].map((x) => tone(0.34, f * (1 + x), decay(11, 0.008), saw))), "low", (t) => 700 + 2600 * Math.exp(-t * 16), 0.9); },
  box: (n) => { const f = midi(n); return add(tone(1.6, f, decay(3.4, 0.002)), gain(tone(1.6, f * 2.0, decay(5)), 0.35), gain(tone(0.7, f * 4.1, decay(11)), 0.16)); },
  pluck: (n) => { const f = midi(n), L = Math.round(SR / f), b = Float32Array.from(filter(noise(L / SR, n), "low", 4200)); let p = 0; return make(1.6, (t) => { const q = (p + 1) % L, y = b[p]; b[p] = (y + b[q]) * 0.4985; p = q; return y * 2.4 * Math.min(1, t / 0.002) * Math.exp(-t); }); },
  bass: (n, d) => { const f = midi(n), e = curve([[0, 0], [0.012, 1], [d * 0.8, 0.6], [d, 0]]); return add(tone(d, f, e), gain(filter(tone(d, f, e, saw), "low", 420), 0.45)); },
  flute: (n, d) => { const f = midi(n), e = curve([[0, 0], [0.08, 1], [d * 0.8, 0.8], [d + 0.15, 0]]); return add(tone(d + 0.15, (t) => f * (1 + 0.006 * Math.sin(TAU * 5 * t) * clamp(t * 2)), e), gain(tone(d + 0.15, f * 2, e), 0.14), gain(shape(filter(noise(d + 0.15, n), "band", f * 2, 3), e), 0.1)); },
  drum: () => add(tone(0.5, (t) => 58 + 80 * Math.exp(-t * 30), decay(9)), gain(shape(filter(noise(0.1, 2), "low", 900), decay(45)), 0.4)),
  tick: () => shape(filter(noise(0.05, 4), "high", 6000), decay(95)),
  tom: () => tone(0.4, (t) => 96 + 60 * Math.exp(-t * 22), decay(10)),
};
const play = (what, n = 0, d = 1) => keep(`${what}|${n}|${d.toFixed(3)}`, () => PLAY[what](n, d));
const MINOR = [0, 2, 3, 5, 7, 8, 10], MAJOR = [0, 2, 4, 5, 7, 9, 11], HARM = [0, 2, 3, 5, 7, 8, 11];
// chords are steps of the scale. lines: what plays on every eighth note
export const MOODS = {
  mystery: { bpm: 84, key: 57, scale: HARM, chords: [0, 5, 3, 4], pad: 0.14, bass: 0.3, melody: ["box", 0.32, 0.5], tick: 0.05 },
  tense: { bpm: 96, key: 50, scale: HARM, chords: [0, 0, 5, 4], pad: 0.13, bass: 0.34, pulse: ["short", 0.14], drum: 0.3, melody: ["strings", 0.05, 0.2] },
  chase: { bpm: 152, key: 50, scale: HARM, chords: [0, 5, 3, 4], bass: 0.36, pulse: ["short", 0.26], drum: 0.62, tom: 0.3, tick: 0.12, melody: ["strings", 0.1, 0.3] },
  warm: { bpm: 88, key: 60, scale: MAJOR, chords: [0, 4, 5, 3], pad: 0.12, bass: 0.26, melody: ["pluck", 0.36, 0.6] },
  wonder: { bpm: 92, key: 62, scale: MAJOR, chords: [0, 3, 5, 4], pad: 0.14, bass: 0.26, pulse: ["box", 0.12], melody: ["flute", 0.18, 0.4] },
  sad: { bpm: 66, key: 57, scale: MINOR, chords: [0, 5, 2, 6], pad: 0.14, bass: 0.22, melody: ["pluck", 0.32, 0.45] },
  funny: { bpm: 126, key: 60, scale: MAJOR, chords: [0, 0, 3, 4], bass: 0.36, pulse: ["pluck", 0.2], tick: 0.1, melody: ["pluck", 0.32, 0.6] },
  hero: { bpm: 112, key: 55, scale: MAJOR, chords: [0, 4, 5, 3], pad: 0.12, bass: 0.36, pulse: ["short", 0.16], drum: 0.5, tom: 0.2, melody: ["strings", 0.16, 0.5] },
  silence: null,
};
// parts: [{ t, end, mood, gain, seed }]
export function compose(parts, length) {
  const out = bus(length);
  parts.forEach((part, pi) => {
    const m = MOODS[part.mood]; if (!m) return; const d = part.end - part.t, one = bus(d + 2.5), b = 60 / (part.bpm || m.bpm), r = random((part.seed || 1) * 31 + pi * 7 + 5), key = m.key + (part.key || 0);
    const note = (deg, oct = 0) => key + 12 * (oct + Math.floor(deg / 7)) + m.scale[((deg % 7) + 7) % 7]; let last = 4;
    const motif = Array.from({ length: 8 }, () => [r() < (m.melody?.[2] ?? 0), Math.floor(r() * 5) - 2]); motif[0][0] = true;
    for (let bar = 0; bar * 4 * b < d; bar++) {
      const t0 = bar * 4 * b, c = m.chords[bar % m.chords.length], len = Math.min(4 * b, d - t0);
      if (m.pad) [0, 2, 4].forEach((k, i) => put(one, play("pad", note(c + k, i === 0 ? -1 : 0), len), t0, m.pad, (i - 1) * 0.5));
      for (let e = 0; e < 8; e++) {
        const t = t0 + e * b * 0.5; if (t >= d - 0.02) break;
        if (m.bass && (e === 0 || (m.bpm > 90 && e % (m.bpm > 120 ? 2 : 4) === 0))) put(one, play("bass", note(c, -2), Math.min(b * (m.bpm > 120 ? 0.9 : 1.9), 1.6)), t, m.bass);
        if (m.pulse) put(one, play(m.pulse[0], note(c + [0, 2, 4, 2][e % 4], m.pulse[0] === "box" ? 1 : 0)), t, m.pulse[1] * (e % 2 ? 0.7 : 1), e % 2 ? 0.35 : -0.35);
        if (m.drum && e % 4 === 0) put(one, play("drum"), t, m.drum * (e ? 0.75 : 1)); if (m.tom && (e === 3 || e === 6)) put(one, play("tom"), t, m.tom, 0.3); if (m.tick && (e % 2 || m.bpm > 120)) put(one, play("tick"), t, m.tick, 0.45);
        const [on, move] = motif[(e + (bar % 2 ? 3 : 0)) % 8]; if (m.melody && on && bar % 4 !== 3) { last = clamp(last + move, 0, 9); const q = e % 2 === 0 ? c + [0, 2, 4, 7][Math.round(last / 3) % 4] : last; put(one, play(m.melody[0], note(q, m.melody[0] === "pluck" ? 0 : 1), b * 0.9), t, m.melody[1] * (0.75 + 0.25 * r()), 0.15); }
      }
    }
    const fadeIn = part.fadeIn ?? (pi ? 0.05 : 0.4), fadeOut = part.fadeOut ?? 0.35, g = (part.gain ?? 1) * 0.36, s = Math.round(part.t * SR), env = (t) => clamp(t / fadeIn) * clamp((d + (part.last ? 2.2 : fadeOut) - t) / (part.last ? 2.2 : fadeOut));
    for (let ch = 0; ch < 2; ch++) for (let i = 0; i < one[ch].length && s + i < out[ch].length; i++) out[ch][s + i] += one[ch][i] * g * env(i / SR);
  });
  return out;
}
