// Makes music, effects and the mix: node audio.mjs <project>
// Voice lines come from 05-audio/voice (see voice.mjs). Writes 05-audio/mix/{voice,music,effects}.wav, captions.srt and updates index.html.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { SR, bus, clamp, db, filter, put, reverb } from "../audio/dsp.mjs";
import { BEDS, effect, step } from "../audio/effects.mjs";
import { compose } from "../audio/music.mjs";
import { decode, loudness, saveWav } from "./media.mjs";
import { updatePage } from "./page.mjs";
import { loadFilm, options } from "./project.mjs";

// The plan is plain data. Another workflow, such as Blender, can deliver the same plan.
export function audioPlan(film, Acting) {
  const end = film.length, at = (s) => s.until === undefined ? null : s.until === "end" ? end : (film.shots.find((q) => q.id === s.until)?.from ?? Acting.moment(film, s.until));
  const music = (film.music || []).map((m) => ({ ...m, t: m.t })).sort((a, b) => a.t - b.t); music.forEach((m, i) => { m.end = music[i + 1] ? music[i + 1].t : end; m.last = !music[i + 1]; });
  const sounds = (film.sounds || []).map((s) => ({ ...s, end: at(s) ?? (s.for ? s.t + s.for : film.shots.find((q) => q.id === s.shot)?.to ?? end) }));
  return { length: end, music, sounds, steps: film.footsteps === false ? [] : Acting.footsteps(film), lines: (film.lines || []).filter((l) => l.real).map((l) => ({ id: l.id, who: l.who, t: l.start, end: l.end, gain: l.gain, pan: l.pan, sound: l.sound || film.characters[l.who]?.sound })) };
}
const HIT_LEVEL = { thunder: 0.5, sting: 0.42, boom: 0.55, whoosh: 0.3, swish: 0.24, creak: 0.2, stamp: 0.42, chime: 0.2, bell: 0.26, door: 0.36, knock: 0.36, flicker: 0.12, heartbeat: 0.5, rise: 0.24, splash: 0.3, gust: 0.24, sparkle: 0.16 }, BED_LEVEL = { rain: 0.075, wind: 0.13, sea: 0.13, fire: 0.09, night: 0.11, forest: 0.1, room: 0.07, city: 0.09 };

export function mix(dir, plan) {
  const n = plan.length, voice = bus(n), fx = bus(n), send = bus(n), music = compose(plan.music.filter((m) => !m.file), n);
  for (const m of plan.music.filter((q) => q.file)) { const [l, r] = decode(join(dir, m.file)), d = Math.min(l.length, Math.round((m.end - m.t) * SR)); for (let i = 0; i < d; i++) { const k = (m.gain ?? 1) * 0.35 * clamp(i / 2000) * clamp((d - i) / (SR * 0.6)), j = Math.round(m.t * SR) + i; if (j < music[0].length) { music[0][j] += l[i] * k; music[1][j] += r[i] * k; } } }
  for (const s of plan.sounds) {
    const g = s.gain ?? 1; if (s.file) { const [l] = decode(join(dir, s.file)); put(fx, l, s.t, g * 0.5, s.pan || 0); continue; }
    if (BEDS[s.is]) { const d = Math.max(0.2, s.end - s.t), x = BEDS[s.is](d); let q = 0; for (const v of x) q += v * v; const r = 3.5 * Math.sqrt(q / x.length), k = BED_LEVEL[s.is] * g * 2.6; for (let i = 0; i < x.length; i++) x[i] = Math.tanh(x[i] / r) * clamp(i / (SR * 0.25)) * clamp((x.length - i) / (SR * 0.25)); put(fx, x, s.t, k); continue; }
    const x = effect(s.is); if (!x) throw new Error(`Unknown sound "${s.is}"`); const k = (HIT_LEVEL[s.is] ?? 0.3) * g * 1.5; put(fx, x, s.t, k, s.pan || 0); put(send, x, s.t, k * (s.room ?? 0.35), s.pan || 0);
  }
  plan.steps.forEach((s, i) => { const x = step(s.surface, i), k = { walk: 0.11, run: 0.17, sneak: 0.06 }[s.gait] || 0.1; put(fx, x, s.t, k, i % 2 ? 0.12 : -0.12); put(send, x, s.t, k * 0.25); });
  for (const l of plan.lines) {
    const file = ["wav", "mp3", "m4a", "ogg"].map((e) => join(dir, "05-audio/voice", `${l.id}.${e}`)).find(existsSync), times = JSON.parse(readFileSync(join(dir, "05-audio/voice/cut.json"), "utf8"))[l.id], [a, b] = decode(file); let x = new Float32Array(a.length); for (let i = 0; i < x.length; i++) x[i] = (a[i] + b[i]) / 2; x = filter(x.slice(Math.round(times[0] * SR), Math.round(times[1] * SR)), "high", 75);
    let sum = 0, c = 0; for (const v of x) if (Math.abs(v) > 0.01) { sum += v * v; c++; } const k = (0.13 / Math.sqrt(sum / Math.max(1, c) || 1)) * db(l.gain || 0); put(voice, x, l.t, k, l.pan || 0); put(send, x, l.t, k * ({ cave: 0.7, hall: 0.45, memory: 0.35, dry: 0 }[l.sound] ?? 0.05));
  }
  const wet = reverb(send, { time: 1.7 }), mwet = reverb(music, { time: 2.2, size: 1.2 }); for (let ch = 0; ch < 2; ch++) for (let i = 0; i < fx[0].length; i++) { fx[ch][i] += wet[ch][i] * 0.5; music[ch][i] += mwet[ch][i] * 0.28; }
  // Music and effects make room for the voice
  const N = voice[0].length, spoken = plan.lines.length > 0; let g = 1; if (spoken) for (let i = 0; i < N; i++) { const t = i / SR, on = i % 480 === 0 ? (mix.on = plan.lines.some((l) => t > l.t - 0.12 && t < l.end + 0.1)) : mix.on; g += ((on ? 0.36 : 1) - g) * (on ? 0.0004 : 0.00007); const e = 0.5 + 0.5 * g; for (let ch = 0; ch < 2; ch++) { music[ch][i] *= g; fx[ch][i] *= e; } }
  for (let i = 0; i < N; i++) { const f = clamp(i / 480) * clamp((N - i) / (SR * 0.25)); for (const s of [voice, music, fx]) { s[0][i] *= f; s[1][i] *= f; } }
  return { voice, music, effects: fx };
}
// One gain and one limiter for the sum, used on every part, so the parts together are exactly the final mix
export function master(stems, target = -14, ceiling = -1.5) {
  const list = Object.values(stems), N = list[0][0].length, total = bus(N / SR), top = db(ceiling - 0.4); const sum = () => { for (let ch = 0; ch < 2; ch++) for (let i = 0; i < N; i++) total[ch][i] = list.reduce((a, s) => a + s[ch][i], 0); return total; };
  for (let round = 0; round < 3; round++) {
    const k = db(clamp(target - loudness(sum()).lufs, -30, 24)), hold = Math.round(0.004 * SR), need = new Float32Array(N); for (let i = 0; i < N; i++) need[i] = Math.min(1, top / Math.max(1e-6, Math.abs(total[0][i]) * k, Math.abs(total[1][i]) * k));
    let g = 1; const gains = new Float32Array(N), ahead = new Float32Array(N), q = []; for (let i = N - 1; i >= 0; i--) { while (q.length && need[q[q.length - 1]] >= need[i]) q.pop(); q.push(i); while (q[0] > i + hold) q.shift(); ahead[i] = need[q[0]]; }
    for (let i = 0; i < N; i++) { g = ahead[i] < g ? g + (ahead[i] - g) * 0.03 : g + (ahead[i] - g) * 0.00012; gains[i] = Math.min(g, need[i]) * k; } list.forEach((s) => { for (let ch = 0; ch < 2; ch++) for (let i = 0; i < N; i++) s[ch][i] *= gains[i]; });
  }
  let end = loudness(sum()); if (end.peak > ceiling) { const k = db(ceiling - end.peak); list.forEach((s) => s.forEach((c) => { for (let i = 0; i < N; i++) c[i] *= k; })); end = loudness(sum()); }
  return end;
}
const stamp = (t) => { const ms = Math.round(t * 1000), p = (v, l = 2) => String(v).padStart(l, "0"); return `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)},${p(ms % 1000, 3)}`; };
export function srt(film) { return (film.lines || []).map((l, i) => `${i + 1}\n${stamp(l.start)} --> ${stamp(l.end + 0.2)}\n${l.text}\n`).join("\n"); }

if (process.argv[1]?.endsWith("audio.mjs")) {
  const { dir } = options(process.argv.slice(2)), { film, Acting } = loadFilm(dir), plan = audioPlan(film, Acting), out = join(dir, "05-audio/mix"); mkdirSync(out, { recursive: true });
  const stems = mix(dir, plan), level = master(stems); for (const k in stems) saveWav(join(out, `${k}.wav`), stems[k]);
  writeFileSync(join(out, "plan.json"), JSON.stringify(plan, null, 1)); writeFileSync(join(dir, "05-audio/captions.srt"), srt(film)); updatePage(dir, film);
  console.log(`Sound ready: ${film.length.toFixed(2)} s, ${level.lufs.toFixed(1)} LUFS, peak ${level.peak.toFixed(1)} dBTP, ${plan.lines.length} of ${(film.lines || []).length} voice lines, ${plan.steps.length} footsteps`);
}
