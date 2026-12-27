// Reads a 2D film project without a browser. The 3D workflow can write the same audio plan later.
import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import vm from "node:vm";

export function options(args) {
  const opt = {}; let dir = null;
  for (let i = 0; i < args.length; i++) { if (args[i].startsWith("--")) { const k = args[i].slice(2), next = args[i + 1]; if (next === undefined || next.startsWith("--")) opt[k] = true; else { opt[k] = next; i++; } } else dir = dir || args[i]; }
  return { dir: resolve(dir || "."), opt };
}
export function loadFilm(dir) {
  const context = vm.createContext({ console }); context.window = context;
  const run = (file, needed = true) => { const p = join(dir, file); if (!existsSync(p)) { if (needed) throw new Error(`Missing file: ${p}`); return; } vm.runInContext(readFileSync(p, "utf8"), context, { filename: p }); };
  ["engine/acting.js", "engine/puppet.js", "engine/stage.js", "02-characters/characters.js", "03-scenes/scenes.js", "04-animation/film.js"].forEach((f) => run(f)); run("05-audio/voice-times.js", false);
  return { film: context.Stage.prepare(context.FILM, context.VOICE), Acting: context.Acting, Puppet: context.Puppet, Stage: context.Stage };
}
