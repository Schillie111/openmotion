// Exports the film and checks the MP4: node render.mjs <project> [--draft] [--final] [--workers 4]
// Order: voice, sound, check, export, control of the MP4. --draft is quick and small. --final requires every voice line.
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { findBrowser } from "./browser.mjs";
import { report } from "./check.mjs";
import { FFMPEG, fileLoudness, probe } from "./media.mjs";
import { loadFilm, options } from "./project.mjs";

const here = dirname(fileURLToPath(import.meta.url)), root = join(here, "../../../.."), { dir, opt } = options(process.argv.slice(2)), run = (tool, ...a) => execFileSync(process.execPath, [join(here, tool), dir, ...a], { stdio: "inherit" });
run("voice.mjs"); if (!report(dir, Boolean(opt.final))) process.exit(1); run("audio.mjs");
// The film grain makes the first export very large. This step keeps the picture and limits the size to what YouTube and social media ask for.
const PICTURE = ["-c:v", "libx264", "-preset", opt.draft ? "veryfast" : "medium", "-crf", opt.draft ? "24" : "19", "-maxrate", "12M", "-bufsize", "24M", "-pix_fmt", "yuv420p", "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709"];
const { film } = loadFilm(dir), out = join(dir, "06-export"), slug = film.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""), file = join(out, `${slug}${opt.draft ? "-draft" : ""}.mp4`), raw = join(out, "render.mp4"); mkdirSync(out, { recursive: true });
const cli = join(root, "node_modules/hyperframes/bin/hyperframes.mjs"); if (!existsSync(cli)) { console.error("OpenMotion's packages are missing. Run npm ci in the repository first."); process.exit(1); }
const env = { ...process.env, HYPERFRAMES_BROWSER_PATH: findBrowser(), DO_NOT_TRACK: "1", HYPERFRAMES_NO_TELEMETRY: "1" };
const args = ["render", dir, "-o", raw, "--fps", String(film.fps || 30), "--quality", opt.draft ? "draft" : "delivery", "--sdr", "--strict", "--no-best-effort", "--workers", String(opt.workers || 4)]; const r = spawnSync(process.execPath, [cli, ...args], { stdio: "inherit", env }); if (r.status) process.exit(r.status || 1);
execFileSync(FFMPEG, ["-v", "error", "-y", "-i", raw, "-map", "0:v:0", "-map", "0:a:0?", ...PICTURE, "-c:a", "aac", "-b:a", "256k", "-ar", "48000", "-ac", "2", "-t", String(film.length), "-movflags", "+faststart", file]);
rmSync(raw, { force: true });
// Control
const p = probe(file), v = p.streams.find((s) => s.codec_type === "video"), a = p.streams.find((s) => s.codec_type === "audio"), frames = Number(v?.nb_read_frames), want = Math.round(film.length * (film.fps || 30)), loud = fileLoudness(file), faults = [];
const decodeErrors = spawnSync(FFMPEG, ["-v", "error", "-i", file, "-f", "null", "-"], { encoding: "utf8" }).stderr.trim(), black = spawnSync(FFMPEG, ["-hide_banner", "-nostats", "-i", file, "-vf", "blackdetect=d=0.6:pix_th=0.05", "-an", "-f", "null", "-"], { encoding: "utf8" }).stderr.match(/black_start:[\d.]+ black_end:[\d.]+/g) || [];
if (!v || v.codec_name !== "h264") faults.push("no H.264 picture"); if (v.width !== film.format.w || v.height !== film.format.h) faults.push(`size is ${v.width}x${v.height}`); if (Math.abs(frames - want) > 1) faults.push(`${frames} frames, expected ${want}`); if (!a) faults.push("no sound"); if (decodeErrors) faults.push(`read errors: ${decodeErrors.slice(0, 200)}`); if (loud.peak > -0.8) faults.push(`peak ${loud.peak} dBTP`); if (Math.abs(loud.lufs + 14) > 2) faults.push(`loudness ${loud.lufs} LUFS`);
console.log(`${file}\n${v.codec_name} ${v.width}x${v.height}, ${frames} frames, ${Number(p.format.duration).toFixed(2)} s, ${(p.format.size / 1e6).toFixed(1)} MB, ${a?.codec_name} ${a?.sample_rate} Hz, ${loud.lufs} LUFS, peak ${loud.peak} dBTP`); black.forEach((b) => console.log(`  look at: black picture ${b}`)); if (faults.length) { faults.forEach((f) => console.error(`  ERROR: ${f}`)); process.exit(1); } console.log("Export passed");
