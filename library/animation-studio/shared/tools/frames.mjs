// Storyboard and contact sheets: node frames.mjs <project> [--at 1,2.5,3] [--every 0.5] [--from 0 --to 5] [--cols 6] [--width 300] [--out file.jpg]
// Without times it takes two pictures of every shot.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { openPage } from "./browser.mjs";
import { updatePage } from "./page.mjs";
import { loadFilm, options } from "./project.mjs";

const { dir, opt } = options(process.argv.slice(2)); updatePage(dir, loadFilm(dir).film);
const root = readFileSync(join(dir, "index.html"), "utf8").match(/data-width="(\d+)" data-height="(\d+)"/);
const w = Number(opt.width || 300), cols = Number(opt.cols || (Number(root[1]) > Number(root[2]) ? 4 : 7)), out = resolve(opt.out || join(dir, "04-animation/storyboard.jpg"));
const { browser, page, errors } = await openPage(join(dir, "index.html"), { width: Number(root[1]), height: Number(root[2]) });
try {
  await page.waitForFunction("window.filmReady", { timeout: 30000 });
  const data = await page.evaluate((o) => {
    const film = window.FILM, times = o.at ? String(o.at).split(",").map(Number) : o.every ? Array.from({ length: Math.ceil(((o.to || film.length) - (o.from || 0)) / o.every) }, (_, i) => Number(o.from || 0) + i * o.every) : film.shots.flatMap((s) => [s.from + s.dur * 0.3, s.from + s.dur * 0.8]);
    const src = document.getElementById("picture"), h = Math.round((o.w * src.height) / src.width), c = document.createElement("canvas"), rows = Math.ceil(times.length / o.cols); c.width = o.cols * (o.w + 8) + 8; c.height = rows * (h + 34) + 8;
    const g = c.getContext("2d"); g.fillStyle = "#efe6d6"; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingQuality = "high";
    times.forEach((t, i) => { window.Stage.draw(src, film, t); const x = 8 + (i % o.cols) * (o.w + 8), y = 8 + Math.floor(i / o.cols) * (h + 34), s = film.shots.find((q) => t < q.to) || film.shots.at(-1); g.drawImage(src, x, y, o.w, h); g.fillStyle = "#2a1b38"; g.font = window.Stage.FONT(16, 700); g.fillText(`${t.toFixed(2)}s  ${s.id}`, x + 4, y + h + 20); });
    return c.toDataURL("image/jpeg", 0.9);
  }, { ...opt, every: opt.every && Number(opt.every), from: Number(opt.from || 0), to: opt.to && Number(opt.to), cols, w });
  mkdirSync(dirname(out), { recursive: true }); writeFileSync(out, Buffer.from(data.split(",")[1], "base64")); console.log(out);
} finally { await browser.close(); }
if (errors.length) { console.error(errors.join("\n")); process.exit(1); }
