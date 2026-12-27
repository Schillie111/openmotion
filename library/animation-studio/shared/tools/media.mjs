// FFmpeg helpers
import { execFileSync, spawnSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { SR } from "../audio/dsp.mjs";

export const FFMPEG = process.env.HYPERFRAMES_FFMPEG_PATH || "ffmpeg", FFPROBE = process.env.HYPERFRAMES_FFPROBE_PATH || "ffprobe";
export function decode(file) { const b = execFileSync(FFMPEG, ["-v", "error", "-i", file, "-ac", "2", "-ar", String(SR), "-f", "f32le", "-"], { maxBuffer: 2 ** 30 }), a = new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), n = a.length / 2, out = [new Float32Array(n), new Float32Array(n)]; for (let i = 0; i < n; i++) { out[0][i] = a[2 * i]; out[1][i] = a[2 * i + 1]; } return out; }
const interleave = ([l, r]) => { const o = new Float32Array(l.length * 2); for (let i = 0; i < l.length; i++) { o[2 * i] = l[i]; o[2 * i + 1] = r[i]; } return Buffer.from(o.buffer); };
function parse(text) { const s = text.slice(text.lastIndexOf("Summary:")), v = (r) => { const m = r.exec(s); return m ? (m[1] === "-inf" ? -99 : Number(m[1])) : -99; }; return { lufs: v(/I:\s+(-?[\d.]+|-inf) LUFS/), range: v(/LRA:\s+(-?[\d.]+) LU/), peak: v(/Peak:\s+(-?[\d.]+|-inf) dBFS/) }; }
export function loudness(stereo) { return parse(spawnSync(FFMPEG, ["-hide_banner", "-nostats", "-f", "f32le", "-ar", String(SR), "-ac", "2", "-i", "-", "-af", "ebur128=peak=true:framelog=quiet", "-f", "null", "-"], { input: interleave(stereo), encoding: "utf8", maxBuffer: 2 ** 28 }).stderr); }
export function fileLoudness(file) { return parse(spawnSync(FFMPEG, ["-hide_banner", "-nostats", "-i", file, "-af", "ebur128=peak=true:framelog=quiet", "-f", "null", "-"], { encoding: "utf8", maxBuffer: 2 ** 28 }).stderr); }
export function saveWav(file, [l, r]) { const b = Buffer.alloc(44 + l.length * 4); b.write("RIFF", 0); b.writeUInt32LE(36 + l.length * 4, 4); b.write("WAVEfmt ", 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22); b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write("data", 36); b.writeUInt32LE(l.length * 4, 40); const q = (v) => Math.round(Math.min(1, Math.max(-1, v)) * 32767); for (let i = 0; i < l.length; i++) { b.writeInt16LE(q(l[i]), 44 + i * 4); b.writeInt16LE(q(r[i]), 46 + i * 4); } writeFileSync(file, b); }
export function probe(file) { return JSON.parse(execFileSync(FFPROBE, ["-v", "error", "-count_frames", "-show_streams", "-show_format", "-of", "json", file], { encoding: "utf8", maxBuffer: 2 ** 26 })); }
