// Checks a film project before the export: node check.mjs <project> [--final] [--names]
// Errors stop the export. Warnings are points for the director to look at. --final also requires every voice line.
// --names prints every action, face, mood, part and sound that can be used.
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { names } from "../audio/effects.mjs";
import { MOODS as MUSIC } from "../audio/music.mjs";
import { loadFilm, options } from "./project.mjs";

export function check(dir, final = false) {
  const errors = [], warnings = [], bad = (m) => errors.push(m), look = (m) => warnings.push(m); let loaded; try { loaded = loadFilm(dir); } catch (e) { return { errors: [e.message], warnings, info: "" }; }
  const { film, Acting, Stage, Puppet } = loaded, ids = new Set(), num = (v) => v.toFixed(2), actions = { ...Acting.BODY, ...Acting.GAITS, ...Acting.GESTURES, turn: 1 };
  if (![[1080, 1920], [1920, 1080], [1080, 1080]].some(([w, h]) => film.format.w === w && film.format.h === h)) bad(`Format ${film.format.w}x${film.format.h}: use 1080x1920, 1920x1080 or 1080x1080`);
  for (const s of film.shots) {
    const at = `Shot ${s.id}`; if (!s.id || ids.has(s.id)) bad(`${at}: every shot needs its own id`); ids.add(s.id); const set = film.sets[s.set]; if (!set) bad(`${at}: unknown place "${s.set}"`);
    if (!Stage.MOODS[s.mood || set?.mood]) bad(`${at}: unknown mood "${s.mood || set?.mood}"`);
    for (const l of [...(set?.layers || []), ...(s.layers || [])]) { const k = Array.isArray(l) ? l[0] : l; if (typeof k !== "function" && !Stage.KIT[k]) bad(`${at}: unknown scenery "${k}"`); }
    for (const w of [].concat(s.weather || set?.weather || [])) if (!Stage.WEATHER[w.is || w]) bad(`${at}: unknown weather "${w.is || w}"`);
    if (s.dur > 6) look(`${at} lasts ${num(s.dur)} s. Cut to another picture, or be sure that the silence is worth it`); if (s.dur < 0.7) look(`${at} lasts only ${num(s.dur)} s`);
    if (s.in && !["fade", "flash", "dissolve", "iris", "slide"].includes(s.in.is)) bad(`${at}: unknown transition "${s.in.is}"`);
    const here = new Set((s.actors || []).map((a) => a.id || a.who)); if (here.size !== (s.actors || []).length) bad(`${at}: two actors have the same id`);
    for (const id of [].concat(s.camera?.on || [], s.camera?.to?.on || [])) if (!here.has(id)) bad(`${at}: the camera follows "${id}", who is not in the shot`);
    for (const z of [s.camera?.size, s.camera?.to?.size]) if (z && !Stage.SIZES.includes(z)) bad(`${at}: unknown camera size "${z}"`);
    for (const a of s.actors || []) {
      if (!film.characters[a.who]) { bad(`${at}: unknown character "${a.who}"`); continue; }
      for (const d of a.do || []) { if (!actions[d.is]) bad(`${at}: ${a.who} has an unknown action "${d.is}"`); if (Acting.GAITS[d.is] && typeof d.to !== "number") bad(`${at}: ${a.who} needs a place to ${d.is} to`); if (d.at > s.dur) look(`${at}: "${d.is}" of ${a.who} starts after the end of the shot`);
        if (Acting.GAITS[d.is]) { const p = Acting.plan(a, film.characters[a.who]).body.find((q) => q.is === d.is && q.at === d.at), v = Math.abs(p.x1 - p.x0) / p.T / p.leg, n = Acting.GAITS[d.is].speed; if (v > n * 2 || v < n * 0.45) look(`${at}: ${a.who} moves ${v > n ? "too fast" : "too slowly"} for "${d.is}". Leave out "for", or choose another action`); } }
      for (const f of a.face || []) if (!Acting.FACES[f.is]) bad(`${at}: ${a.who} has an unknown face "${f.is}"`); if (a.start && !Acting.BODY[a.start]) bad(`${at}: unknown start pose "${a.start}"`);
      const prop = typeof a.holds === "string" ? a.holds : a.holds?.is; if (prop && !Puppet.PROPS[prop]) bad(`${at}: unknown object "${prop}"`); if (!a.face && !a.back && !a.silhouette && (s.mood || set?.mood) !== "paper") look(`${at}: ${a.who} has no facial expression`);
    }
  }
  for (const [id, d] of Object.entries(film.characters)) { for (const k of ["head", "torso", "arm", "leg", "colors"]) if (!d[k]) bad(`Character ${id}: "${k}" is missing`); if (d.hair && !Puppet.HAIR[d.hair]) bad(`Character ${id}: unknown hair "${d.hair}"`); if (d.hat && !Puppet.HATS[d.hat]) bad(`Character ${id}: unknown hat "${d.hat}"`); if (d.head?.shape && !Puppet.HEADS[d.head.shape]) bad(`Character ${id}: unknown head "${d.head.shape}"`); for (const e of d.extras || []) if (!Puppet.EXTRAS[e] && !["scarf", "cape"].includes(e)) bad(`Character ${id}: unknown extra "${e}"`); }
  const lines = [...film.lines].sort((a, b) => a.start - b.start); lines.forEach((l, i) => {
    if (!film.shots.some((s) => s.id === l.shot)) bad(`Line ${l.id}: unknown shot "${l.shot}"`); if (l.end > film.length + 0.01) bad(`Line ${l.id} ends after the film`); const n = lines[i + 1]; if (n && l.end > n.start + 0.02 && !n.over) bad(`Lines ${l.id} and ${n.id} overlap by ${num(l.end - n.start)} s`);
    const pace = (l.words.length / (l.end - l.start)) * 60; if (l.words.length > 4 && pace > 215) look(`Line ${l.id} is fast: ${Math.round(pace)} words per minute`); if (final && !l.real && film.voices !== false) bad(`Line ${l.id} has no voice recording`);
    if (l.who !== "narrator" && !film.characters[l.who]) bad(`Line ${l.id}: unknown character "${l.who}"`); const shot = film.shots.find((s) => s.id === l.shot); if (l.who !== "narrator" && shot && !(shot.actors || []).some((a) => (a.voice || a.who) === l.who)) look(`Line ${l.id}: ${l.who} speaks but is not in the picture`);
  });
  for (const s of film.sounds || []) if (!s.file && !names.hits.includes(s.is) && !names.beds.includes(s.is)) bad(`Unknown sound "${s.is}"`); else if (s.file && !existsSync(join(dir, s.file))) bad(`Missing sound file ${s.file}`);
  for (const m of film.music || []) if (!m.file && !(m.mood in MUSIC)) bad(`Unknown music mood "${m.mood}"`);
  // Rhythm and story
  const L = film.length, avg = L / film.shots.length, quiet = L - lines.reduce((s, l) => s + l.end - l.start, 0), sizes = film.shots.map((s) => s.camera?.to?.on ? "move" : s.camera?.size || "free");
  if (lines.length && lines[0].start > 1.5) look(`The first words come at ${num(lines[0].start)} s. The hook must start in the first 1.5 s`); if (film.shots[0]?.in) look("The film starts with a transition, so the first picture is black. Start with a clear picture"); if (film.shots[0]?.dur > 4) look("The first picture lasts longer than 4 s");
  if (avg > 3.6) look(`A new picture every ${num(avg)} s. This style has about one every 2.6 s`); if (avg < 1.4) look(`A new picture every ${num(avg)} s is very fast`);
  for (let i = 2; i < sizes.length; i++) if (sizes[i] === sizes[i - 1] && sizes[i] === sizes[i - 2] && sizes[i] !== "free") look(`Shots ${film.shots.slice(i - 2, i + 1).map((s) => s.id).join(", ")} have the same camera size "${sizes[i]}"`);
  if (L > 12 && quiet / L < 0.12) look(`Only ${Math.round((100 * quiet) / L)}% of the film is without speech. Leave room for looks and silence`); if (!(film.sounds || []).length) look("There are no sound effects"); if (!(film.music || []).length) look("There is no music");
  for (const f of ["index.html", "style.css", "fonts", "engine/gsap.min.js"]) if (!existsSync(join(dir, f))) bad(`Missing: ${f}`); const real = lines.filter((l) => l.real).length;
  if (!final && real < lines.length && film.voices !== false) look(`${lines.length - real} of ${lines.length} lines have no voice yet. Their timing is an estimate`); if (existsSync(join(dir, "05-audio/voice")) && readdirSync(join(dir, "05-audio/voice")).some((f) => /\.(wav|mp3|m4a|ogg)$/.test(f)) && !real) look("There are voice files, but voice.mjs has not read them yet");
  return { errors, warnings, info: `${num(L)} s, ${film.shots.length} shots, a new picture every ${num(avg)} s, ${Math.round((100 * quiet) / L)}% without speech` };
}
export function report(dir, final) { const r = check(dir, final); if (r.info) console.log(r.info); r.warnings.forEach((w) => console.log(`  look at: ${w}`)); r.errors.forEach((e) => console.error(`  ERROR: ${e}`)); console.log(r.errors.length ? `${r.errors.length} error(s)` : "Check passed"); return !r.errors.length; }
if (process.argv[1]?.endsWith("check.mjs")) { const { dir, opt } = options(process.argv.slice(2));
  if (opt.names) { const { Acting, Puppet, Stage } = loadFilm(dir), k = (o) => Object.keys(o).join(", "); console.log(Object.entries({ "body actions": k(Acting.BODY), "moving actions (need to)": k(Acting.GAITS), "arm actions": k(Acting.GESTURES), faces: k(Acting.FACES), heads: k(Puppet.HEADS), hair: k(Puppet.HAIR), hats: k(Puppet.HATS), extras: `${k(Puppet.EXTRAS)}, scarf, cape`, objects: k(Puppet.PROPS), moods: k(Stage.MOODS), scenery: k(Stage.KIT), weather: k(Stage.WEATHER), "camera sizes": Stage.SIZES.join(", "), "single sounds": names.hits.join(", "), "lasting sounds": names.beds.join(", "), "floors for footsteps": names.steps.join(", "), "music moods": k(MUSIC) }).map(([n, v]) => `${n}: ${v}`).join("\n")); process.exit(0); }
  process.exit(report(dir, Boolean(opt.final)) ? 0 : 1); }
