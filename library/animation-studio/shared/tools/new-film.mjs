// Starts a new film: node new-film.mjs <name> [--format 9:16|16:9|1:1] [--in folder]
// Never writes into a folder that exists.
import { copyFileSync, cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { updatePage } from "./page.mjs";
import { loadFilm, options } from "./project.mjs";

const here = dirname(fileURLToPath(import.meta.url)), studio = join(here, "../.."), root = join(studio, "../.."), args = process.argv.slice(2), { opt } = options(args), name = args[0], sizes = { "9:16": [1080, 1920], "16:9": [1920, 1080], "1:1": [1080, 1080] }, size = sizes[opt.format || "9:16"];
if (!name || name.startsWith("--") || !/^[a-z0-9][a-z0-9-]*$/.test(name) || !size) { console.error("Use: node new-film.mjs my-film-name [--format 9:16|16:9|1:1]\nThe name has small letters, numbers and hyphens."); process.exit(1); }
const dir = resolve(opt.in || join(root, ".artifacts/films"), name), gsap = join(root, "node_modules/gsap/dist/gsap.min.js");
if (existsSync(dir)) { console.error(`${dir} exists already. Choose another name.`); process.exit(1); } if (!existsSync(gsap)) { console.error("OpenMotion's packages are missing. Run npm ci in the repository first."); process.exit(1); }
mkdirSync(dirname(dir), { recursive: true }); cpSync(join(studio, "2d/starter"), dir, { recursive: true }); cpSync(join(studio, "2d/engine"), join(dir, "engine"), { recursive: true }); copyFileSync(gsap, join(dir, "engine/gsap.min.js")); ["05-audio/voice", "06-export"].forEach((d) => mkdirSync(join(dir, d), { recursive: true }));
const film = join(dir, "04-animation/film.js"); writeFileSync(film, readFileSync(film, "utf8").replace(/format: \{ w: \d+, h: \d+ \}/, `format: { w: ${size[0]}, h: ${size[1]} }`)); updatePage(dir, loadFilm(dir).film);
console.log(`New film: ${dir}\n1. 01-story/story.md\n2. 02-characters/characters.js\n3. 03-scenes/scenes.js\n4. 04-animation/film.js\n5. 05-audio/voice\n6. 06-export`);
