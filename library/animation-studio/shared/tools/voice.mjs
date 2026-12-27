// Voices: node voice.mjs <project> --list   prints every line that must be recorded or generated
//         node voice.mjs <project>          reads 05-audio/voice/<line id>.wav (or mp3, m4a, ogg) and finds the time of every word
// Exact word times are used when <line id>.json holds [["word", start, end], ...] or [{ word|text, start, end }, ...], in seconds.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { SR } from "../audio/dsp.mjs";
import { decode } from "./media.mjs";
import { loadFilm, options } from "./project.mjs";

const { dir, opt } = options(process.argv.slice(2)), folder = join(dir, "05-audio/voice");
if (opt.list) { const { film } = loadFilm(dir); for (const l of film.lines) console.log(`${l.id.padEnd(8)} ${(film.characters[l.who]?.name || l.who).padEnd(18)} ${l.text}`); process.exit(0); }
writeFileSync(join(dir, "05-audio/voice-times.js"), "window.VOICE = {};\n");
const { film, Acting } = loadFilm(dir), voice = {}, cut = {}; let exact = 0;
for (const line of film.lines) {
  const file = ["wav", "mp3", "m4a", "ogg"].map((e) => join(folder, `${line.id}.${e}`)).find(existsSync); if (!file) continue;
  const [l, r] = decode(file), hop = SR / 100, n = Math.floor(l.length / hop), rms = Array.from({ length: n }, (_, i) => { let s = 0; for (let j = i * hop; j < (i + 1) * hop; j++) s += ((l[j] + r[j]) / 2) ** 2; return Math.sqrt(s / hop); });
  const top = [...rms].sort((a, b) => a - b)[Math.floor(n * 0.95)] || 0; if (top < 1e-4) throw new Error(`${file} is silent`);
  const loud = rms.map((v) => v > top * 0.06), first = loud.indexOf(true), last = loud.lastIndexOf(true), from = Math.max(0, first / 100 - 0.03), to = Math.min(l.length / SR, (last + 1) / 100 + 0.12); cut[line.id] = [+from.toFixed(3), +to.toFixed(3)];
  const words = Acting.wordsOf(line.text), known = join(folder, `${line.id}.json`); let times;
  if (existsSync(known)) {
    const raw = JSON.parse(readFileSync(known, "utf8")), list = (Array.isArray(raw) ? raw : raw.words).map((w) => (Array.isArray(w) ? w : [w.word ?? w.text, w.start, w.end])).filter((w) => /[\p{L}\p{N}]/u.test(w[0]));
    if (list.length !== words.length) throw new Error(`${line.id}.json has ${list.length} words, the script has ${words.length}. The recording must follow the script word for word.`);
    times = words.map((w, i) => [w, list[i][1] - from, list[i][2] - from]); exact++;
  } else {
    // Spread the words over the parts where someone speaks. Commas and full stops are matched with the real pauses.
    const gaps = []; for (let i = first; i <= last; ) { if (loud[i]) { i++; continue; } let j = i; while (j <= last && !loud[j]) j++; if (j - i >= 14) gaps.push([i / 100, j / 100]); i = j; }
    const breaks = words.map((w, i) => (/[.!?…,;:–—]$/.test(w) && i < words.length - 1 ? i : -1)).filter((i) => i >= 0), use = gaps.sort((a, b) => b[1] - b[0] - (a[1] - a[0])).slice(0, breaks.length).sort((a, b) => a[0] - b[0]), ends = use.length === breaks.length ? breaks : [];
    const parts = []; let w0 = 0, t0 = first / 100; ends.forEach((b, i) => { parts.push([w0, b + 1, t0, use[i][0]]); w0 = b + 1; t0 = use[i][1]; }); parts.push([w0, words.length, t0, (last + 1) / 100]); times = [];
    for (const [a, b, s, e] of parts) { const g = Acting.guessWords(words.slice(a, b).join(" ").replace(/[.!?…,;:–—]/g, "")), k = (e - s) / g[g.length - 1][2]; g.forEach((q, i) => times.push([words[a + i], s + q[1] * k - from, s + q[2] * k - from])); }
  }
  const off = Math.round(from * 100), env = []; for (let i = 0; i < (to - from) * 30; i++) { const k = off + Math.round((i * 100) / 30); env.push(+Math.min(1, ((rms[k] || 0) + (rms[k + 1] || 0) + (rms[k + 2] || 0)) / 3 / top).toFixed(2)); }
  voice[line.id] = { words: times.map(([w, a, b]) => [w, +Math.max(0, a).toFixed(3), +b.toFixed(3)]), env };
}
writeFileSync(join(dir, "05-audio/voice-times.js"), `window.VOICE = ${JSON.stringify(voice)};\n`); writeFileSync(join(folder, "cut.json"), JSON.stringify(cut));
const n = Object.keys(voice).length, missing = film.lines.filter((l) => !voice[l.id]).map((l) => l.id);
console.log(`${n} of ${film.lines.length} voice lines read, ${exact} with exact word times, ${n - exact} with estimated word times${missing.length ? `. Missing: ${missing.join(", ")}` : ""}`);
