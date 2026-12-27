// Tests the studio itself without a browser: node selftest.mjs
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { effect, names } from "../audio/effects.mjs";
import { MOODS, compose } from "../audio/music.mjs";
import { audioPlan, master, mix } from "./audio.mjs";
import { check } from "./check.mjs";
import { loadFilm } from "./project.mjs";

const here = dirname(fileURLToPath(import.meta.url)), tmp = mkdtempSync(join(tmpdir(), "animation-studio-")), ok = (m) => console.log(`ok  ${m}`), tool = (t, ...a) => execFileSync(process.execPath, [join(here, t), ...a], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
try {
  for (const f of ["9:16", "16:9", "1:1"]) { const n = `film-${f.replace(":", "-")}`; tool("new-film.mjs", n, "--format", f, "--in", tmp); const r = check(join(tmp, n)); assert.deepEqual(r.errors, []); } ok("a new film in every format passes the check");
  assert.throws(() => tool("new-film.mjs", "film-9-16", "--in", tmp)); ok("an existing film is never overwritten");
  const dir = join(tmp, "film-9-16"), { film, Acting } = loadFilm(dir), again = loadFilm(dir), flat = (o, p = "") => Object.entries(o).flatMap(([k, v]) => (typeof v === "object" && v ? flat(v, `${p}${k}.`) : [[p + k, v]]));
  const every = [...Object.keys(Acting.BODY), ...Object.keys(Acting.GAITS), ...Object.keys(Acting.GESTURES)]; let n = 0;
  for (const [who, d] of Object.entries(film.characters)) for (const is of every) for (let t = 0; t < 2.4; t += 0.1) for (const [k, v] of flat(Acting.act({ who, x: 0, y: 0, do: [{ at: 0.3, is, to: 500 }], face: Object.keys(Acting.FACES).map((f, i) => ({ at: i * 0.1, is: f })) }, d, t, null))) { if (typeof v === "number") { assert.ok(Number.isFinite(v), `${who} ${is} ${k} at ${t}`); n++; } } ok(`${every.length} actions give valid poses for ${Object.keys(film.characters).length} characters (${n} values)`);
  for (const s of film.shots) s.actors.forEach((a, i) => { for (const t of [0.4, 1.1, s.dur]) assert.equal(JSON.stringify(Acting.act({ ...a, y: 0 }, film.characters[a.who], t, null)), JSON.stringify(again.Acting.act({ ...again.film.shots[s.n ?? film.shots.indexOf(s)].actors[i], y: 0 }, again.film.characters[a.who], t, null))); }); ok("the same time always gives the same pose");
  // A planted foot may not slide
  const d = film.characters.wren, a = { who: "wren", x: 0, y: 0, do: [{ at: 0, is: "walk", to: 900 }] }; let slide = 0; for (let t = 0.6, p = null; t < 2; t += 1 / 30) { const s = Acting.act(a, d, t, null), foot = s.x + s.pose.ax * d.leg.len; if (s.pose.ay === 0 && p !== null) slide = Math.max(slide, Math.abs(foot - p)); p = s.pose.ay === 0 ? foot : null; } assert.ok(slide < 2.5, `foot slides ${slide}`); ok(`feet stay on the floor (${slide.toFixed(2)} units per frame at most)`);
  const w = film.lines.find((l) => l.id === "w1"); assert.equal(Acting.moment(film, "w1:eight"), w.words[2][1]); assert.equal(Acting.moment(film, "w1:end+0.5"), w.end + 0.5); assert.throws(() => Acting.moment(film, "w1:nine")); ok("actions follow spoken words");
  const broken = join(tmp, "film-1-1"); writeFileSync(join(broken, "04-animation/film.js"), 'window.FILM={title:"x",format:{w:1080,h:1080},characters:window.CHARACTERS,sets:window.SETS,shots:[{id:"a",dur:2,set:"nowhere",camera:{on:"odo"},actors:[{who:"wren",do:[{at:0,is:"moonwalk"}]}]}],lines:[],sounds:[{is:"quack",shot:"a"}]};'); assert.ok(check(broken).errors.length >= 4); ok("the check finds unknown places, people, actions and sounds");
  for (const k of names.hits) { const x = effect(k); assert.ok(x.every(Number.isFinite), k); assert.ok(Math.abs(x.at(-1)) < 0.06, `${k} ends with a click`); } for (const mood of Object.keys(MOODS)) if (MOODS[mood]) assert.ok(compose([{ t: 0, end: 3, mood }], 3)[0].every(Number.isFinite), mood); ok(`${names.hits.length} effects and ${Object.keys(MOODS).length - 1} kinds of music are valid`);
  const level = master(mix(dir, audioPlan(film, Acting))); assert.ok(Math.abs(level.lufs + 14) < 1.5 && level.peak <= -1.4, JSON.stringify(level)); ok(`the mix has ${level.lufs} LUFS with peaks at ${level.peak} dBTP`);
  console.log("Studio works");
} finally { rmSync(tmp, { recursive: true, force: true }); }
