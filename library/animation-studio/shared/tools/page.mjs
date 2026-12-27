// Writes the length, size and sound tracks of the film into index.html
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

export function updatePage(dir, film) {
  const file = join(dir, "index.html"), { w, h } = film.format, d = film.length.toFixed(3), tracks = ["voice", "music", "effects"].filter((k) => existsSync(join(dir, "05-audio/mix", `${k}.wav`)));
  let s = readFileSync(file, "utf8").replace(/content="width=\d+, height=\d+"/, `content="width=${w}, height=${h}"`).replace(/data-duration="[\d.]+" data-width="\d+" data-height="\d+" data-fps="\d+"/, `data-duration="${d}" data-width="${w}" data-height="${h}" data-fps="${film.fps || 30}"`).replace(/<canvas id="picture" width="\d+" height="\d+">/, `<canvas id="picture" width="${w}" height="${h}">`).replace(/<title>.*?<\/title>/, `<title>${film.title.replace(/[<>&]/g, "")}</title>`);
  s = s.replace(/\n\s*<audio [^>]*><\/audio>/g, "").replace(/(<canvas id="picture"[^>]*><\/canvas>)/, (m) => m + tracks.map((k, i) => `\n    <audio id="${k}" class="clip" src="05-audio/mix/${k}.wav" data-start="0" data-duration="${d}" data-track-index="${10 + i}" data-volume="1" preload="auto"></audio>`).join(""));
  writeFileSync(file, s);
}
