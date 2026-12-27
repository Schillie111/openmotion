/*
 * Stage: places, moods, light, weather, camera, transitions, captions and the film player.
 * World units: 1080 units fit in the short side of the picture at zoom 1. The floor line is y = 0, up is negative.
 */
(function (root) {
  "use strict";
  const { PI, TAU, clamp, mix, ease, hash, noise, seedOf, act, resolve, talking } = root.Acting;
  const { blend, alpha, dark, light, blob, paint, oval, limb, buffer, puppet, handAt } = root.Puppet;

  /* ---------- Moods ----------
   * One small palette for each kind of place. sky = top to horizon, far / mid / near = layers of the scenery,
   * dim = darkness over the whole picture that lights cut open. */
  const MOODS = {
    dusk: { sky: ["#2b1f5c", "#7a3a86", "#e8705f", "#ffc071"], far: "#7d4180", mid: "#4f2c68", near: "#2c1a47", ground: "#5b3560", ground2: "#341f4b", water: "#8a4a86", wood: "#6b4257", wall: "#8c5a74", stone: "#6f4a78", leaf: "#4b2f63", window: "#ffd27a", haze: "#e07a72", star: 0.35, lit: { from: [0.8, -0.35], rim: "#ffb27a", rimK: 0.85, shade: "#2a1650", shadeK: 0.4, tint: "#c8586e", tintK: 0.1 }, dim: ["#1c0f38", 0.1] },
    night: { sky: ["#070d2b", "#122354", "#24457c", "#3d6b9a"], far: "#284a7c", mid: "#183260", near: "#0c1a3c", ground: "#24406c", ground2: "#0f1f45", water: "#1c3f70", wood: "#3a3f62", wall: "#33466f", stone: "#3a5380", leaf: "#1d3d5c", window: "#ffcf6e", haze: "#4a78ad", star: 1, lit: { from: [-0.6, -0.8], rim: "#a9d2ff", rimK: 0.8, shade: "#070d30", shadeK: 0.5, tint: "#1d3c80", tintK: 0.17 }, dim: ["#050a24", 0.3] },
    storm: { sky: ["#0b1220", "#1b2a3d", "#31475a", "#4d6671"], far: "#33495b", mid: "#22333f", near: "#111c26", ground: "#33474f", ground2: "#162229", water: "#2b444f", wood: "#3d4447", wall: "#44555c", stone: "#4b5e66", leaf: "#24393b", window: "#ffc35c", haze: "#7d97a0", star: 0, lit: { from: [0.5, -0.9], rim: "#cfe6ee", rimK: 0.7, shade: "#08121c", shadeK: 0.5, tint: "#2c4756", tintK: 0.2 }, dim: ["#060d16", 0.32] },
    lamplight: { sky: ["#0a1130", "#15234f", "#20396b", "#2d4d80"], far: "#5a3140", mid: "#6e3d42", near: "#2a1524", ground: "#7a4738", ground2: "#45242c", water: "#2c4a70", wood: "#8c5237", wall: "#91503f", stone: "#7a5148", leaf: "#4b4a3a", window: "#27467e", haze: "#f0a04b", star: 0.8, lit: { from: [0.5, -0.7], rim: "#ffd98c", rimK: 0.8, shade: "#2a0f2a", shadeK: 0.48, tint: "#d9713a", tintK: 0.14 }, dim: ["#1b0a1e", 0.42] },
    morning: { sky: ["#8fb8d0", "#bcd3d6", "#f1dfc4", "#ffe9c2"], far: "#a5b9bd", mid: "#7f9ba0", near: "#51727a", ground: "#b4a98c", ground2: "#7d8275", water: "#a3c0c4", wood: "#96785f", wall: "#d2bfa0", stone: "#a5a297", leaf: "#6b8f6e", window: "#e9f3ee", haze: "#fff1d2", star: 0, lit: { from: [-0.8, -0.5], rim: "#fff4d6", rimK: 0.8, shade: "#3f5a78", shadeK: 0.3, tint: "#fff0d0", tintK: 0.05 }, dim: ["#20303c", 0] },
    sunny: { sky: ["#3f9bd6", "#7cc3e4", "#bfe4e6", "#fff0c4"], far: "#8cc3bd", mid: "#5fa88a", near: "#2f7a63", ground: "#8ac06a", ground2: "#4d9159", water: "#4fb3cf", wood: "#b57b4e", wall: "#f0c98f", stone: "#b6b0a2", leaf: "#4aa066", window: "#c9ecf5", haze: "#fff6d8", star: 0, lit: { from: [0.6, -0.8], rim: "#fff6cf", rimK: 0.75, shade: "#2e4a86", shadeK: 0.26, tint: "#ffe6a0", tintK: 0.04 }, dim: ["#203040", 0] },
    // Paper theatre for legends and memories: everything becomes a cut-out silhouette
    paper: { sky: ["#c9a066", "#ddb87c", "#efd29b", "#f8e4b6"], far: "#c08f5a", mid: "#94623d", near: "#4a2a22", ground: "#7d4c33", ground2: "#4a2a22", water: "#a97445", wood: "#5f3828", wall: "#a8744a", stone: "#85573a", leaf: "#6b4229", window: "#ffe9ae", haze: "#fbe6b8", star: 0, flat: "#2f1a1c", lit: {}, dim: ["#3a1d14", 0.06], texture: "paper" },
  };

  /* ---------- Parts of a place ----------
   * Every part is fn(g, v, o, m, t): v = visible area { x0, x1, y0, y1 } of its layer, o = options, m = mood, t = film time.
   * Scenery repeats sideways, so the edge of a picture can never show. */
  const span = (v, step, fn, margin = 1) => { for (let i = Math.floor(v.x0 / step) - margin; i <= Math.ceil(v.x1 / step) + margin; i++) fn(i, i * step); };
  const vgrad = (g, y0, y1, ...c) => { const q = g.createLinearGradient(0, y0, 0, y1); c.forEach((k, i) => q.addColorStop(i / (c.length - 1), k)); return q; };
  const halo = (g, x, y, r, c, k = 1) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, alpha(c, k)); q.addColorStop(0.35, alpha(c, k * 0.42)); q.addColorStop(1, alpha(c, 0)); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); };
  const flat = (g, c) => { g.fillStyle = c; g.fill(); };
  const KIT = {
    sky(g, v, o, m, t) {
      const h = o.horizon ?? -330; g.fillStyle = vgrad(g, h - (o.height || 1300), h, ...(o.colors || m.sky)); g.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0);
      const s = o.stars ?? m.star; if (s) for (let i = 0; i < 130; i++) { const x = mix(v.x0, v.x1, hash(i * 3.1)), y = h - 180 - 1200 * hash(i * 7.7), k = s * (0.45 + 0.55 * Math.abs(noise(t * 0.9, i))) * clamp((h - y) / 500); oval(g, x, y, 1.2 + 2 * hash(i), 1.2 + 2 * hash(i)); flat(g, `rgba(255,250,230,${k})`); }
      const b = o.moon || o.sun; if (b) { const [x, y, r = 70] = b, c = o.sun ? "#fff0b8" : "#f6f0d8"; halo(g, x, y, r * 5, c, 0.4); oval(g, x, y, r, r); flat(g, c); if (o.moon) { g.fillStyle = alpha("#b9b79f", 0.35); [[-0.3, -0.2, 0.22], [0.25, 0.3, 0.16], [0.3, -0.35, 0.1], [-0.1, 0.45, 0.1]].forEach(([a, c2, q]) => { oval(g, x + a * r, y + c2 * r, q * r, q * r); g.fill(); }); } }
    },
    clouds(g, v, o, m, t) {
      const y = o.y ?? -950, c = o.color || blend(m.sky[1], m.sky[2], 0.55);
      span(v, o.step || 620, (i, x) => { const d = t * (o.speed ?? 9), q = hash(i + (o.seed || 0)), w = 230 + 190 * q, X = x + 160 * q + (d % (o.step || 620)), Y = y + 260 * (hash(i * 5 + 2) - 0.5); g.beginPath(); for (let k = 0; k < 6; k++) { const u = k / 5, r = w * (0.13 + 0.17 * Math.sin(u * PI) * (0.7 + 0.5 * hash(i * 9 + k))); g.moveTo(X + (u - 0.5) * w * 1.7 + r, Y); g.arc(X + (u - 0.5) * w * 1.7, Y - r * 0.4, r, 0, TAU); } g.rect(X - w * 0.85, Y - w * 0.1, w * 1.7, w * 0.16); flat(g, alpha(c, o.k ?? 0.75)); }, 2);
    },
    hills(g, v, o, m) {
      const y = o.y ?? -330, a = o.amp || 130, w = o.wave || 420, s = o.seed || 1; g.beginPath(); g.moveTo(v.x0, v.y1);
      for (let x = v.x0; x <= v.x1 + 20; x += 20) { const n = noise(x / w, s) * 0.7 + noise(x / (w * 0.37), s + 4) * 0.3; g.lineTo(x, y - a * (o.sharp ? Math.abs(n) * 1.6 : n * 0.5 + 0.5)); }
      g.lineTo(v.x1, v.y1); g.closePath(); const c = o.color || m[o.tone || "far"]; g.fillStyle = vgrad(g, y - a, y + 320, light(c, 0.1), dark(c, 0.12)); g.fill();
    },
    // kind: round, pine, bare, tall
    trees(g, v, o, m, t) {
      const y = o.y ?? 0, step = o.step || 210, c = o.color || m[o.tone || "mid"], size = o.size || 420, skip = o.gap; // gap [from, to] stays open
      span(v, step, (i, x0) => { const q = hash(i * 1.7 + (o.seed || 0)), x = x0 + (q - 0.5) * step * 0.7; if (skip && x > skip[0] && x < skip[1]) return; const h = size * (0.75 + 0.5 * hash(i * 3.3 + 1)), k = o.kind || "round", sway = 5 * noise(t * 0.6, i), w = h * 0.055, col = blend(c, m.haze, 0.08 * q);
        if (k === "pine") { g.beginPath(); g.moveTo(x - w * 0.5, y); g.lineTo(x + w * 0.5, y); g.lineTo(x, y - h * 0.4); g.closePath(); flat(g, dark(col, 0.25)); for (let j = 0; j < 4; j++) { const b = y - h * (0.14 + j * 0.2), r = h * (0.25 - j * 0.047); g.beginPath(); g.moveTo(x - r, b); g.quadraticCurveTo(x - r * 0.4, b - h * 0.1, x + sway * (j / 3), b - h * 0.33); g.quadraticCurveTo(x + r * 0.4, b - h * 0.1, x + r, b); g.quadraticCurveTo(x, b + h * 0.05, x - r, b); g.closePath(); flat(g, blend(col, m.lit.rim || m.haze, j * 0.035)); } return; }
        const trunk = k === "tall" ? h * 2.4 : h * 0.62; g.beginPath(); g.moveTo(x - w * 1.5, y + 6); g.quadraticCurveTo(x - w * 0.6, y - trunk * 0.3, x - w * 0.4 + sway * 0.4, y - trunk); g.lineTo(x + w * 0.4 + sway * 0.4, y - trunk); g.quadraticCurveTo(x + w * 0.7, y - trunk * 0.3, x + w * 1.6, y + 6); g.closePath(); flat(g, k === "round" ? dark(col, 0.28) : col);
        if (k !== "round") { g.strokeStyle = col; g.lineCap = "round"; for (let j = 0; j < 7; j++) { const s = j % 2 ? 1 : -1, b = trunk * (0.42 + 0.085 * j), l = h * (0.2 + 0.17 * hash(i * 11 + j)); g.lineWidth = w * (0.65 - j * 0.06); g.beginPath(); g.moveTo(x, y - b); g.quadraticCurveTo(x + s * l * 0.5, y - b - l * 0.2, x + s * l + sway, y - b - l * 0.75); g.moveTo(x + s * l * 0.55, y - b - l * 0.28); g.lineTo(x + s * l * 0.95 + sway, y - b - l * 0.18); g.stroke(); } return; }
        [[0, -0.72, 0.27], [-0.2, -0.6, 0.2], [0.21, -0.6, 0.2], [-0.1, -0.86, 0.19], [0.13, -0.86, 0.18]].forEach(([a, b, r], j) => { oval(g, x + a * h + sway, y + b * h, r * h, r * h * 0.92); flat(g, j > 2 ? blend(col, m.lit.rim || m.haze, 0.1) : col); });
      }, 2);
    },
    houses(g, v, o, m, t) {
      const y = o.y ?? 0, step = o.step || 330, c = o.color || m[o.tone || "mid"], lit = o.lit ?? 0.6;
      span(v, step, (i, x) => { const q = hash(i * 2.3 + (o.seed || 5)), w = step * (0.62 + 0.36 * q), h = (o.size || 330) * (0.7 + 0.7 * hash(i * 4.1)), lean = 14 * (hash(i * 9) - 0.5), col = blend(c, q > 0.5 ? m.haze : m.near, 0.12); if (o.gap && x + w > o.gap[0] && x < o.gap[1]) return;
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + lean, y - h); g.lineTo(x + w + lean, y - h); g.lineTo(x + w, y); g.closePath(); flat(g, col); const r = h * (0.34 + 0.3 * hash(i * 6)); g.beginPath(); g.moveTo(x - w * 0.09 + lean, y - h + 4); g.quadraticCurveTo(x + w * 0.34 + lean, y - h - r * 0.45, x + w * 0.5 + lean * 2, y - h - r); g.quadraticCurveTo(x + w * 0.68 + lean, y - h - r * 0.45, x + w * 1.09 + lean, y - h + 4); g.closePath(); flat(g, dark(col, 0.32));
        g.fillStyle = dark(col, 0.32); g.fillRect(x + w * 0.7 + lean, y - h - r * 0.8, w * 0.12, r * 0.6);
        for (let a = 0; a < 2; a++) for (let b = 0; b < Math.floor(h / 130); b++) { const on = hash(i * 13 + a * 5 + b * 3) < lit && noise(t * 0.25, i * 7 + a + b) > -0.86, wx = x + w * (0.2 + a * 0.4) + lean * 0.6, wy = y - h + 46 + b * 118; g.beginPath(); g.roundRect(wx, wy, w * 0.2, 56, [w * 0.1, w * 0.1, 3, 3]); flat(g, on ? m.window : dark(col, 0.45)); if (on) halo(g, wx + w * 0.1, wy + 28, 90, m.window, 0.24); g.fillStyle = dark(col, 0.4); g.fillRect(wx + w * 0.09, wy, 4, 56); g.fillRect(wx, wy + 27, w * 0.2, 4); }
      });
    },
    water(g, v, o, m, t) {
      const y = o.y ?? -330, c = o.color || m.water; g.fillStyle = vgrad(g, y, y + 900, blend(c, m.sky[3], 0.45), c, dark(c, 0.35)); g.fillRect(v.x0, y, v.x1 - v.x0, v.y1 - y);
      const lx = o.glint; if (lx !== undefined) for (let i = 0; i < 26; i++) { const d = i / 26, w = (24 + 190 * d) * (0.5 + 0.5 * Math.abs(noise(t * 1.2, i))); g.fillStyle = alpha(o.glintColor || "#fff0c0", 0.5 * (1 - d * 0.6)); g.beginPath(); g.roundRect(lx - w / 2 + 26 * d * noise(t * 0.8, i + 40), y + 6 + d * d * 640, w, 3 + 7 * d, 4); g.fill(); }
      for (let j = 0; j < 15; j++) { const d = j / 15, yy = y + 14 + d * d * 700; span(v, 150 + 330 * d, (i, x) => { const q = hash(i * 7 + j * 31), w = (40 + 130 * d) * (0.4 + q), X = x + 90 * q + (t * (10 + 26 * d) * (j % 2 ? 1 : -1)) % (150 + 330 * d); g.beginPath(); g.moveTo(X, yy); g.quadraticCurveTo(X + w / 2, yy - 5 - 7 * d, X + w, yy); g.strokeStyle = alpha(light(c, 0.55), 0.16 + 0.16 * q); g.lineWidth = 2 + 3 * d; g.lineCap = "round"; g.stroke(); }, 2); }
    },
    // kind: earth, stone, planks, snow, sand
    ground(g, v, o, m) {
      const y = o.y ?? -40, k = o.kind || "earth", c = o.color || m.ground, b = dark(o.color ? c : m.ground2, 0); g.beginPath(); g.moveTo(v.x0, v.y1); for (let x = v.x0; x <= v.x1 + 30; x += 30) g.lineTo(x, y + (k === "earth" || k === "sand" || k === "snow" ? 16 * noise(x / 190, o.seed || 3) : 0)); g.lineTo(v.x1, v.y1); g.closePath(); g.fillStyle = vgrad(g, y, y + 640, c, b); g.fill();
      if (k === "planks") { for (let j = 0; j < 9; j++) { const yy = y + 26 * j + 9 * j * j; g.strokeStyle = alpha(dark(b, 0.4), 0.7); g.lineWidth = 3 + j * 0.7; g.beginPath(); g.moveTo(v.x0, yy); g.lineTo(v.x1, yy); g.stroke(); span(v, 380 + j * 60, (i, x) => { const X = x + 220 * hash(j * 7), y2 = yy + 26 + 9 * (2 * j + 1); g.beginPath(); g.moveTo(X, yy); g.lineTo(X, y2); g.stroke(); }); } }
      else if (k === "stone") { for (let j = 0; j < 8; j++) { const yy = y + 12 + 24 * j + 11 * j * j, h = 20 + 20 * j; span(v, 92 + 30 * j, (i, x) => { const q = hash(i * 3 + j * 17); g.beginPath(); g.roundRect(x + (j % 2) * 46 + 4, yy, 82 + 30 * j - 8 * q, h, 12 + 2 * j); flat(g, alpha(q > 0.5 ? light(c, 0.12) : dark(c, 0.22), 0.5)); }); } }
      else span(v, 74, (i, x) => { const q = hash(i * 5 + 2), yy = y + 34 + 430 * hash(i * 9 + 1); g.beginPath(); g.ellipse(x + 60 * q, yy, 14 + 34 * q, 3 + 5 * q, 0, 0, TAU); flat(g, alpha(q > 0.45 ? light(c, 0.2) : dark(c, 0.3), 0.36)); });
    },
    path(g, v, o, m) { const y = o.y ?? -40, x = o.x || 0, c = o.color || light(m.ground, 0.2), w = o.w || 60; g.beginPath(); g.moveTo(x - w * 0.5, y); g.bezierCurveTo(x + w * 0.4, y + 60, x - w * 5, y + 220, x - w * 5.4, y + 760); g.lineTo(x + w * 5, y + 760); g.bezierCurveTo(x + w * 3.4, y + 220, x + w * 1.6, y + 60, x + w * 0.5, y); g.closePath(); flat(g, alpha(c, 0.55)); },
    grass(g, v, o, m, t) { const y = o.y ?? 0, h = o.size || 60, c = o.color || m[o.tone || "near"]; span(v, o.step || 26, (i, x) => { const q = hash(i * 3 + (o.seed || 0)), hh = h * (0.5 + q), s = hh * (0.32 * (hash(i * 7) - 0.5) + 0.16 * noise(t * 1.1 + i * 0.13, 5)); g.beginPath(); g.moveTo(x - h * 0.13, y + 10); g.quadraticCurveTo(x, y - hh * 0.5, x + s * 1.6, y - hh); g.quadraticCurveTo(x + h * 0.12, y - hh * 0.4, x + h * 0.15, y + 10); g.closePath(); flat(g, q > 0.6 ? light(c, 0.07) : c); }); if (o.fill) { g.fillStyle = c; g.fillRect(v.x0, y + 4, v.x1 - v.x0, v.y1 - y); } },
    fence(g, v, o, m) { const y = o.y ?? 0, h = o.size || 130, c = o.color || m.wood; g.fillStyle = dark(c, 0.12); g.fillRect(v.x0, y - h * 0.72, v.x1 - v.x0, h * 0.11); g.fillRect(v.x0, y - h * 0.36, v.x1 - v.x0, h * 0.11); span(v, o.step || 86, (i, x) => { const l = 7 * (hash(i) - 0.5); g.beginPath(); g.moveTo(x, y + 8); g.lineTo(x + l, y - h); g.lineTo(x + 13 + l, y - h * 1.12); g.lineTo(x + 26 + l, y - h); g.lineTo(x + 26, y + 8); g.closePath(); paint(g, c, 2.4); }); },
    pier(g, v, o, m) { const y = o.y ?? 0, c = o.color || m.wood; g.fillStyle = dark(c, 0.55); span(v, 340, (i, x) => { g.beginPath(); g.roundRect(x, y + 20, 34, 620, 6); flat(g, dark(c, 0.5)); }); g.fillStyle = dark(c, 0.36); g.fillRect(v.x0, y + 128, v.x1 - v.x0, 34); g.fillStyle = vgrad(g, y - 40, y + 130, light(c, 0.06), c); g.fillRect(v.x0, y - 40, v.x1 - v.x0, 170); span(v, 96, (i, x) => { g.beginPath(); g.moveTo(x + 18, y - 40); g.lineTo(x, y + 130); g.strokeStyle = dark(c, 0.42); g.lineWidth = 4; g.stroke(); oval(g, x + 34, y + 106, 3.4, 3.4); flat(g, dark(c, 0.5)); }); },
    lamp(g, v, o, m, t) { const x = o.x || 0, y = o.y || 0, h = o.size || 520, c = dark(m.near, 0.1), on = !o.off; g.beginPath(); g.roundRect(x - 8, y - h, 16, h, 4); flat(g, c); g.beginPath(); g.roundRect(x - 22, y - 26, 44, 30, 6); flat(g, c); g.beginPath(); g.moveTo(x - 30, y - h - 66); g.lineTo(x - 20, y - h); g.lineTo(x + 20, y - h); g.lineTo(x + 30, y - h - 66); g.closePath(); paint(g, on ? "#ffe08a" : "#58627c", 5, c); g.beginPath(); g.moveTo(x - 40, y - h - 64); g.lineTo(x, y - h - 104); g.lineTo(x + 40, y - h - 64); g.closePath(); flat(g, c); if (on) halo(g, x, y - h - 34, 300, "#ffd070", 0.5 + 0.05 * noise(t * 7, x)); },
    rock(g, v, o, m) { const x = o.x || 0, y = o.y || 0, s = o.size || 160, c = o.color || m.stone; g.beginPath(); blob(g, [[x - s, y + 12], [x - s * 0.8, y - s * 0.5], [x - s * 0.2, y - s * 0.86], [x + s * 0.5, y - s * 0.7], [x + s * 0.95, y - s * 0.2], [x + s, y + 14]]); paint(g, c, 3); g.beginPath(); g.moveTo(x - s * 0.3, y - s * 0.8); g.quadraticCurveTo(x + s * 0.1, y - s * 0.4, x, y - s * 0.05); g.strokeStyle = dark(c, 0.3); g.lineWidth = 4; g.stroke(); },
    room(g, v, o, m) {
      const f = o.y ?? -120, c = o.color || m.wall, x0 = v.x0, w = v.x1 - v.x0; g.fillStyle = vgrad(g, f - 1300, f, dark(c, 0.38), c); g.fillRect(x0, v.y0, w, f - v.y0);
      if (o.pattern !== "none") span(v, 150, (i, x) => { if (o.pattern === "planks") { g.fillStyle = alpha(dark(c, 0.4), 0.5); g.fillRect(x, v.y0, 4, f - v.y0); return; } for (let y = f - 170; y > v.y0; y -= 170) { const X = x + (Math.round((f - y) / 170) % 2) * 75; g.beginPath(); g.moveTo(X, y - 22); g.quadraticCurveTo(X + 14, y, X, y + 22); g.quadraticCurveTo(X - 14, y, X, y - 22); flat(g, alpha(light(c, 0.22), 0.3)); } });
      g.fillStyle = dark(c, 0.3); g.fillRect(x0, f - 150, w, 150); g.fillStyle = light(dark(c, 0.3), 0.08); g.fillRect(x0, f - 158, w, 14); g.fillStyle = dark(c, 0.45); g.fillRect(x0, f - 16, w, 16);
      KIT.ground(g, v, { y: f, kind: "planks", color: o.floor || m.ground }, m);
    },
    window(g, v, o, m, t) { const x = o.x || 0, y = o.y ?? -520, w = o.w || 260, h = o.h || 340, c = o.color || m.wood; g.save(); g.beginPath(); g.roundRect(x - w / 2, y - h / 2, w, h, [w / 2, w / 2, 8, 8]); g.clip(); g.fillStyle = vgrad(g, y - h / 2, y + h / 2, ...m.sky); g.fillRect(x - w, y - h, w * 2, h * 2); if (m.star) for (let i = 0; i < 22; i++) { oval(g, x + (hash(i) - 0.5) * w, y + (hash(i + 30) - 0.6) * h * 0.8, 2, 2); flat(g, `rgba(255,250,225,${0.4 + 0.5 * Math.abs(noise(t, i))})`); } if (o.moon) { oval(g, x + w * 0.16, y - h * 0.16, 34, 34); flat(g, "#f6f0d8"); } KIT.trees(g, { x0: x - w, x1: x + w }, { y: y + h * 0.55, step: 90, size: 150, kind: o.trees || "pine", tone: "near", seed: 3 }, MOODS.night, t); g.restore(); g.beginPath(); g.roundRect(x - w / 2, y - h / 2, w, h, [w / 2, w / 2, 8, 8]); g.moveTo(x, y - h / 2); g.lineTo(x, y + h / 2); g.moveTo(x - w / 2, y); g.lineTo(x + w / 2, y); g.strokeStyle = dark(c, 0.3); g.lineWidth = 22; g.stroke(); g.strokeStyle = light(c, 0.06); g.lineWidth = 13; g.stroke(); g.beginPath(); g.roundRect(x - w / 2 - 30, y + h / 2, w + 60, 26, 6); paint(g, c); },
    door(g, v, o, m) { const x = o.x || 0, y = o.y ?? 0, w = o.w || 270, h = o.h || 560, c = o.color || m.wood, k = o.open || 0; g.beginPath(); g.roundRect(x - w / 2 - 26, y - h - 26, w + 52, h + 26, [w / 2, w / 2, 0, 0]); paint(g, dark(c, 0.35), 3); g.beginPath(); g.roundRect(x - w / 2, y - h, w, h, [w / 2, w / 2, 0, 0]); flat(g, o.behind || "#0b0718"); if (o.glow) { g.save(); g.clip(); halo(g, x, y - h * 0.45, h * 0.8, o.glow, 0.9); g.restore(); }
      const s = 1 - 0.86 * k, x1 = x - w / 2; g.save(); g.translate(x1, 0); g.transform(s, -0.16 * k, 0, 1, 0, 0); g.beginPath(); g.roundRect(0, y - h, w, h, [w / 2, w / 2, 0, 0]); paint(g, c, 3); g.strokeStyle = dark(c, 0.35); g.lineWidth = 4; for (let i = 1; i < 5; i++) { g.beginPath(); g.moveTo((w * i) / 5, y - h + 40); g.lineTo((w * i) / 5, y); g.stroke(); } g.fillStyle = "#33283a"; g.fillRect(0, y - h * 0.74, w * 0.7, 20); g.fillRect(0, y - h * 0.24, w * 0.7, 20); oval(g, w * 0.84, y - h * 0.46, 15, 15); paint(g, "#d9a441"); g.restore(); },
    bed(g, v, o, m) { const x = o.x || 0, y = o.y ?? 0, s = o.size || 1, c = o.color || "#b5533f"; g.save(); g.translate(x, y); g.scale(s, s); g.beginPath(); g.roundRect(-300, -270, 44, 270, 14); paint(g, m.wood); g.beginPath(); g.roundRect(270, -190, 40, 190, 14); paint(g, m.wood); g.beginPath(); g.roundRect(-262, -120, 536, 70, 10); paint(g, dark(m.wood, 0.2)); g.beginPath(); blob(g, [[-250, -120], [-240, -185], [-140, -190], [-110, -130]]); paint(g, "#efe3cd"); g.beginPath(); blob(g, [[-140, -70], [-120, -170], [60, -196], [262, -168], [276, -60], [80, -46]]); paint(g, c); g.restore(); },
    table(g, v, o, m) { const x = o.x || 0, y = o.y ?? 0, w = o.w || 420, h = o.h || 200, c = o.color || m.wood; for (const s of [-1, 1]) { g.beginPath(); g.roundRect(x + s * w * 0.4 - 14, y - h, 28, h, 5); paint(g, dark(c, 0.25)); } g.beginPath(); g.roundRect(x - w / 2, y - h - 14, w, 34, 8); paint(g, c); },
    shelf(g, v, o, m) { const x = o.x || 0, y = o.y ?? -560, w = o.w || 380, c = m.wood; const cs = [m.haze, m.leaf, m.stone, "#b5533f", "#d8a94e", m.far]; let q = x - w / 2 + 18, i = 0; while (q < x + w / 2 - 50) { const a = 18 + 20 * hash(i + x), h = 78 + 52 * hash(i * 3 + 1); g.beginPath(); g.roundRect(q, y - h, a, h, 3); paint(g, cs[i % 6], 2); q += a + 3 + (hash(i * 7) > 0.8 ? 30 : 0); i++; } g.beginPath(); g.roundRect(x - w / 2, y, w, 22, 5); paint(g, c); },
    crate(g, v, o, m) { const x = o.x || 0, y = o.y ?? 0, s = o.size || 150, c = o.color || m.wood; g.beginPath(); g.roundRect(x - s / 2, y - s, s, s, 6); paint(g, c, 3.4); g.strokeStyle = dark(c, 0.35); g.lineWidth = s * 0.05; g.strokeRect(x - s * 0.4, y - s * 0.9, s * 0.8, s * 0.8); g.beginPath(); g.moveTo(x - s * 0.38, y - s * 0.12); g.lineTo(x + s * 0.38, y - s * 0.88); g.stroke(); },
    boat(g, v, o, m, t) { const x = o.x || 0, y = (o.y ?? 0) + 8 * Math.sin(t * 1.3), s = o.size || 1, c = o.color || m.wood; g.save(); g.translate(x, y); g.rotate(0.02 * Math.sin(t * 1.1)); g.scale(s, s); g.beginPath(); g.moveTo(-330, -96); g.quadraticCurveTo(0, -46, 340, -112); g.quadraticCurveTo(270, 46, 170, 50); g.lineTo(-190, 50); g.quadraticCurveTo(-290, 40, -330, -96); g.closePath(); paint(g, c, 3.4); g.strokeStyle = light(c, 0.24); g.lineWidth = 12; g.beginPath(); g.moveTo(-322, -84); g.quadraticCurveTo(0, -34, 330, -100); g.stroke(); g.restore(); },
    sign(g, v, o, m) { const x = o.x || 0, y = o.y ?? 0, c = m.wood; g.beginPath(); g.roundRect(x - 10, y - 280, 20, 280, 4); paint(g, dark(c, 0.2)); g.beginPath(); g.roundRect(x - 130, y - 320, 260, 110, 10); paint(g, c, 3.4); g.fillStyle = "#f6e8cb"; g.font = '800 44px "Studio Sans", sans-serif'; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(o.text || "", x, y - 263, 236); },
    // Light falling through a gap or a window
    shaft(g, v, o, m, t) { const x = o.x || 0, y = o.y ?? -900, w = o.w || 130, l = o.length || 1000, a = o.slant ?? 0.45, c = o.color || m.haze; for (let i = 0; i < 3; i++) { const k = (o.k ?? 0.3) * (0.75 + 0.25 * noise(t * 0.5, i + 2)) * (i ? 0.5 : 1), q = g.createLinearGradient(x, y, x + a * l, y + l); q.addColorStop(0, alpha(c, k)); q.addColorStop(1, alpha(c, 0)); g.beginPath(); g.moveTo(x - w / 2 + i * w * 0.8, y); g.lineTo(x + w / 2 + i * w * 0.7, y); g.lineTo(x + a * l + w * 1.5 + i * w, y + l); g.lineTo(x + a * l - w + i * w, y + l); g.closePath(); g.fillStyle = q; g.fill(); } },
    fog(g, v, o, m, t) { const y = o.y ?? -60, c = o.color || m.haze; span(v, 330, (i, x) => { const X = x + ((t * (o.speed ?? 22)) % 330) + 90 * noise(t * 0.12, i), Y = y + 60 * noise(t * 0.1, i + 9), r = (o.size || 330) * (0.7 + 0.5 * hash(i)), q = g.createRadialGradient(0, 0, 0, 0, 0, r); q.addColorStop(0, alpha(c, (o.k ?? 0.3) * (0.7 + 0.3 * hash(i * 3)))); q.addColorStop(1, alpha(c, 0)); g.save(); g.translate(X, Y); g.scale(1, 0.36); g.fillStyle = q; g.fillRect(-r, -r, 2 * r, 2 * r); g.restore(); }, 2); },
    // Dark leaves or branches close to the lens
    frame(g, v, o, m, t) { const c = dark(m.near, 0.35), W = Math.min(v.x1 - v.x0, (v.y1 - v.y0) * 0.75); for (const s of o.side === "left" ? [-1] : o.side === "right" ? [1] : [-1, 1]) for (let i = 0; i < 9; i++) { const q = hash(i * 3 + s * 5 + (o.seed || 0)), x = (s < 0 ? v.x0 : v.x1) - s * W * (0.06 * q - 0.015) * (o.k ?? 1), y = mix(v.y0, v.y1, i / 8), r = W * (0.1 + 0.08 * hash(i * 9)) * (o.k ?? 1), a = s * (0.5 + 0.8 * (q - 0.5)) + 0.05 * noise(t * 0.7, i); g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(s * r * 0.9, r * 0.5); g.quadraticCurveTo(-s * r * 0.2, r * 0.62, -s * r * 1.5, -r * 0.1); g.quadraticCurveTo(-s * r * 0.2, -r * 0.72, s * r * 0.9, r * 0.5); flat(g, c); g.restore(); } },
  };

  /* ---------- Weather and small moving things ---------- */
  const WEATHER = {
    rain(g, W, H, t, o, S) { const n = o.amount || 170, a = o.slant ?? 0.16; g.lineCap = "round"; for (let i = 0; i < n; i++) { const d = 0.4 + 0.6 * hash(i), sp = 1500 * d + 900, y = ((hash(i * 3) * 2400 + t * sp) % 2400) / 2400 * (H + 200 * S) - 100 * S, x = (hash(i * 7) * 1.3 - 0.15) * W - (y / H) * a * W * 0.5, l = 70 * d * S; g.strokeStyle = `rgba(205,228,245,${0.12 + 0.26 * d})`; g.lineWidth = (1 + 1.8 * d) * S; g.beginPath(); g.moveTo(x, y); g.lineTo(x - a * l, y + l); g.stroke(); } },
    snow(g, W, H, t, o, S) { for (let i = 0; i < (o.amount || 130); i++) { const d = 0.3 + 0.7 * hash(i), y = ((hash(i * 3) + (t * (0.04 + 0.07 * d))) % 1) * (H + 40) - 20, x = hash(i * 7) * W + 40 * S * noise(t * 0.4, i); oval(g, x, y, 5.5 * d * S, 5.5 * d * S); flat(g, `rgba(255,255,255,${0.35 + 0.5 * d})`); } },
    fireflies(g, W, H, t, o, S) { for (let i = 0; i < (o.amount || 26); i++) { const x = W * hash(i * 3) + 90 * S * noise(t * 0.3, i), y = H * (0.25 + 0.6 * hash(i * 5)) + 80 * S * noise(t * 0.27, i + 50), k = clamp(0.5 + 0.8 * noise(t * 0.9, i + 90)); g.globalCompositeOperation = "lighter"; halo(g, x, y, 34 * S, o.color || "#ffd76a", 0.55 * k); oval(g, x, y, 3 * S, 3 * S); flat(g, `rgba(255,246,200,${k})`); g.globalCompositeOperation = "source-over"; } },
    dust(g, W, H, t, o, S) { for (let i = 0; i < (o.amount || 46); i++) { const x = ((hash(i * 3) + t * 0.008 * (hash(i) - 0.3)) % 1) * W + 30 * S * noise(t * 0.2, i), y = H * hash(i * 5) + 50 * S * noise(t * 0.16, i + 50); oval(g, x, y, (1.4 + 2.2 * hash(i)) * S, (1.4 + 2.2 * hash(i)) * S); flat(g, alpha(o.color || "#ffe6b0", 0.16 + 0.34 * Math.abs(noise(t * 0.5, i)))); } },
    leaves(g, W, H, t, o, S) { for (let i = 0; i < (o.amount || 18); i++) { const u = (hash(i * 3) + t * (0.07 + 0.06 * hash(i))) % 1, x = (1.15 - 1.3 * u) * W, y = H * (hash(i * 5) * 0.8 + 0.25 * u) + 50 * S * Math.sin(t * 2 + i); g.save(); g.translate(x, y); g.rotate(t * 2.4 * (hash(i) - 0.3) + i); g.scale(1, 0.4 + 0.5 * Math.abs(Math.sin(t * 3 + i))); oval(g, 0, 0, 13 * S, 6 * S); flat(g, o.color || (i % 2 ? "#d9813f" : "#b5533f")); g.restore(); } },
    embers(g, W, H, t, o, S) { g.globalCompositeOperation = "lighter"; for (let i = 0; i < (o.amount || 40); i++) { const u = (hash(i * 3) + t * (0.1 + 0.12 * hash(i))) % 1, x = W * hash(i * 7) + 60 * S * noise(t * 0.8, i), y = H * (1.05 - 1.1 * u); oval(g, x, y, 3.4 * S * (1 - u * 0.6), 3.4 * S * (1 - u * 0.6)); flat(g, alpha(o.color || "#ff9a3d", 0.9 * (1 - u))); } g.globalCompositeOperation = "source-over"; },
  };

  /* ---------- Camera ----------
   * { on: actor id or [ids], size, dx, dy, from, to, ease, shake, hand } or fixed { x, y, zoom } */
  const SIZES = ["wide", "full", "medium", "close", "eyes"];
  function framing(film, shot, c, t, states) {
    if (!c.on) return [c.x || 0, c.y ?? -420, c.zoom || 1];
    const ids = [].concat(c.on), W = film.format.w, H = film.format.h, tall = H / Math.min(W, H), wide = W / Math.min(W, H); let x = 0, y = 0, z = 9, x0 = 1e9, x1 = -1e9;
    ids.forEach((id) => { const s = states[id]; if (!s) return; const d = film.characters[s.who], k = s.st.scale, head = d.head.h * k, full = (d.leg.len + d.torso.h + (d.neck || 0)) * k + head; const hipDrop = (s.st.pose.y - s.st.pose.lift) * d.leg.len * k; const top = s.st.y - full + hipDrop, size = c.size || "medium";
      const f = { wide: [0.46 / full, top + full * 0.52], full: [0.8 / full, top + full * 0.5], medium: tall > 1.2 ? [Math.min(1.15 / (full * 0.72), 0.5 / (d.head.w * k)), top + full * 0.44] : [0.86 / (full * 0.72), top + full * 0.34], close: [(tall > 1.2 ? 0.66 : 0.56) / (d.head.w * k), top + head * 0.66], eyes: [(tall > 1.2 ? 1.1 : 0.95) / (d.head.w * k), top + head * 0.52] }[size] || [1 / full, top + full / 2];
      const lift = ids.length > 1 && tall > 1.2 ? 1.12 : 1; z = Math.min(z, f[0] * 1080 * lift); y += f[1] / ids.length; x0 = Math.min(x0, s.fx - d.head.w * k * 0.75); x1 = Math.max(x1, s.fx + d.head.w * k * 0.75); });
    if (ids.length > 1) z = Math.min(z, (1080 * wide * 0.94) / (x1 - x0)); x = (x0 + x1) / 2;
    return [x + (c.dx || 0) / z, y + ((c.dy || 0) + (tall > 1.2 ? 60 : 0)) / z, z * (c.zoom || 1)];
  }
  function camera(film, shot, lt, states) {
    const c = shot.camera || {}, u = (c.ease ? ease[c.ease] : ease.inOut)((lt - (c.at || 0)) / (c.for || shot.dur - (c.at || 0) || 1));
    let v = framing(film, shot, c, lt, states); const add = (o, w) => { if (o) v = [v[0] + (o.x || 0) * w, v[1] + (o.y || 0) * w, v[2] * mix(1, o.zoom || 1, w)]; };
    if (c.to && c.to.on) { const q = framing(film, shot, c.to, lt, states); v = [mix(v[0], q[0], u), mix(v[1], q[1], u), v[2] * Math.pow(q[2] / v[2], u)]; } else { add(c.from, 1 - u); add(c.to, u); }
    const h = c.hand ?? 0.35; let r = (c.roll || 0) + 0.0024 * h * noise(lt * 0.5, 9); v = [v[0] + (7 * h * noise(lt * 0.55, shot.n)) / v[2], v[1] + (7 * h * noise(lt * 0.5, shot.n + 30)) / v[2], v[2]];
    (Array.isArray(c.shake) ? c.shake : c.shake ? [{ at: 0, k: c.shake, for: shot.dur }] : []).forEach((s) => { const d = lt - s.at, L = s.for || 0.5; if (d >= 0 && d < L) { const k = (s.k || 1) * (1 - d / L) * 22; v[0] += (k * noise(lt * 23, 71)) / v[2]; v[1] += (k * noise(lt * 26, 72)) / v[2]; r += k * 0.0007 * noise(lt * 21, 73); } });
    return { x: v[0], y: v[1], zoom: v[2], roll: r };
  }

  /* ---------- One shot ---------- */
  const tiles = {};
  function grainTile(kind) { if (tiles[kind]) return tiles[kind]; const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d"), d = g.createImageData(256, 256); let s = kind === "paper" ? 99 : 7; for (let i = 0; i < d.data.length; i += 4) { s = (s * 16807) % 2147483647; const v = s % 256; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = kind === "paper" ? 22 : 11; } g.putImageData(d, 0, 0); return (tiles[kind] = c); }
  const moodOf = (shot, set) => { const base = MOODS[shot.mood || set.mood || "night"] || MOODS.night, own = Object.assign({}, set.colors, shot.colors); return Object.assign({}, base, own, { lit: Object.assign({}, base.lit, own.lit) }); };
  function drawShot(g, film, shot, T) {
    const W = g.canvas.width, H = g.canvas.height, S = Math.min(W, H) / 1080, lt = T - shot.from, set = film.sets[shot.set] || { layers: [] }, m = moodOf(shot, set), states = {};
    (shot.actors || []).forEach((a) => { const d = film.characters[a.who], id = a.id || a.who, st = act(Object.assign(a, { y: a.y ?? 60 }), d, lt, talking(film, a.voice || a.who, T)); st.prop = a.holds && (typeof a.holds === "string" ? { is: a.holds } : a.holds); st.back = a.back; if (a.alpha !== undefined) st.alpha = typeof a.alpha === "function" ? a.alpha(lt) : a.alpha; states[id] = { who: a.who, st, a, fx: st.x }; });
    const slow = (id) => { const s = states[id]; if (s) { let x = 0; for (let k = -2; k <= 2; k++) x += act(s.a, film.characters[s.who], Math.max(0, lt + k * 0.12), null).x; s.fx = x / 5; } }; [].concat(shot.camera?.on || [], shot.camera?.to?.on || []).forEach(slow);
    const cam = camera(film, shot, lt, states), yb = -420, wide = W / Math.min(W, H) > 1.2;
    const view = (p) => { const z = Math.pow(cam.zoom, p <= 1 ? p : 1 + (p - 1) * 0.6), q = S * z, x = cam.x * p, y = yb + (cam.y - yb) * p; g.setTransform(1, 0, 0, 1, W / 2, H / 2); if (cam.roll) g.rotate(cam.roll); g.scale(q, q); g.translate(-x, -y); const a = (W / 2 / q) * 1.04 + 6, b = (H / 2 / q) * 1.04 + 6; return { x0: x - a, x1: x + a, y0: y - b, y1: y + b, zoom: z }; };
    const env = { film, shot, lt, T, m, cam, states, W, H, S, wide, KIT, at: (mark) => root.Acting.moment(film, mark) - shot.from };
    const part = (l) => { const [what, o = {}] = Array.isArray(l) ? l : [l]; if (o.from !== undefined && lt < o.from) return; const v = view(o.p ?? 1), opt = Object.assign({}, o); for (const k in opt) if (typeof opt[k] === "function") opt[k] = opt[k](lt, env); g.save(); g.globalAlpha = opt.alpha ?? 1; if (typeof what === "function") what(g, v, opt, m, T, env); else if (KIT[what]) KIT[what](g, v, opt, m, T); g.restore(); };
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = m.sky[1]; g.fillRect(0, 0, W, H);
    const layers = [...(set.layers || []), ...(shot.layers || [])], isFront = (l) => Array.isArray(l) && l[1] && (l[1].front || (l[1].p ?? 1) > 1);
    const back = layers.filter((l) => !isFront(l)).map((l, i) => [l, i]).sort((a, b) => ((a[0][1]?.p ?? 1) - (b[0][1]?.p ?? 1)) || a[1] - b[1]);
    back.forEach(([l]) => part(l));
    // Haze behind the actors in close shots keeps faces easy to read
    const hz = clamp((cam.zoom - 1.25) / 1.6) * 0.4 * (set.haze ?? 1); if (hz && !m.flat) { g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = alpha(blend(m.haze, m.mid, 0.55), hz); g.fillRect(0, 0, W, H); }
    const lights = [...(set.lights || []), ...(shot.lights || [])]; Object.values(states).forEach((s) => { if (s.st.prop?.is === "lantern" && !s.st.prop.off) { const [x, y] = handAt(film.characters[s.who], s.st); lights.push({ x, y, r: s.st.prop.light || 520, color: s.st.prop.glow || "#ffc75a", k: 0.85, flicker: 0.08 }); } });
    const lit = lights.map((l) => { const s = l.on && states[l.on]; const k = (typeof l.k === "function" ? l.k(lt, env) : l.k ?? 0.8) * (1 + (l.flicker || 0) * noise(T * 9, l.x || 1)); return Object.assign({}, l, { steady: k / (1 + (l.flicker || 0) * noise(T * 9, l.x || 1)), x: (s ? s.st.x : 0) + (l.x || 0), y: (s ? s.st.y : 0) + (l.y || 0), k, r: l.r || 420, color: l.color || "#ffc75a" }); }).filter((l) => l.k > 0.01);
    const v1 = view(1), toScreen = g.getTransform();
    Object.values(states).sort((a, b) => (a.a.z ?? a.st.y) - (b.a.z ?? b.st.y)).forEach(({ who, st, a }) => {
      const d = film.characters[who]; if (a.from !== undefined && lt < a.from) return; view(1);
      if (!a.noShadow && !m.flat) { const w = d.torso.w * st.scale, up = clamp(1 - st.pose.lift * 1.6); oval(g, st.x, st.y + 4, w * 1.05 * (0.7 + 0.3 * up), w * 0.17); flat(g, `rgba(10,5,30,${0.34 * up})`); if (set.reflect) { g.save(); g.globalAlpha = 0.16 * set.reflect; g.translate(0, 2 * st.y); g.scale(1, -1); puppet(g, d, st, { flat: dark(m.near, 0.1) }); g.restore(); } }
      // All lights together decide the bright side, so the light never jumps from one lamp to another
      const mine = Object.assign({}, m.lit, a.light), chest = st.y - d.leg.len * st.scale * 1.8, glow = lit.map((l) => ({ l, w: l.steady * Math.pow(clamp(1.25 - Math.hypot(l.x - st.x, l.y - chest) / (l.r * 1.5)), 2) })).filter((q) => q.w > 0.02);
      if (glow.length && !m.flat && !a.light) {
        const sum = glow.reduce((p, q) => p + q.w, 0), base = mine.from || [0, -1], n = Math.hypot(...base) || 1, dir = [(base[0] / n) * 0.35, (base[1] / n) * 0.35]; let rim = mine.rim || "#ffffff";
        glow.forEach(({ l, w }) => { const x = l.x - st.x, y = l.y - chest, q = Math.hypot(x, y) + 60; dir[0] += (w * x) / q; dir[1] += (w * y) / q; }); glow.sort((p, q) => p.w - q.w).forEach(({ l, w }) => { rim = blend(rim, light(l.color, 0.4), clamp(w / (sum + 0.12))); });
        mine.from = dir; mine.rim = rim; mine.shadeK = (mine.shadeK || 0.4) + 0.06; mine.glows = glow.map(({ l }) => { const p = toScreen.transformPoint(new DOMPoint(l.x, l.y)); return { at: [p.x, p.y], r: l.r * cam.zoom * S * 1.1, color: l.color, k: 0.16 * l.k }; });
      }
      if (m.flat || a.silhouette) mine.flat = a.silhouette === true || !a.silhouette ? m.flat || dark(m.near, 0.35) : a.silhouette; puppet(g, d, st, mine);
      if (a.after) { view(1); a.after(g, st, d, env); }
    });
    layers.filter(isFront).sort((a, b) => (a[1].p ?? 1) - (b[1].p ?? 1)).forEach(part);
    // Darkness with holes where the lights are, then the glow itself
    const dk = shot.dark ?? m.dim[1]; if (dk > 0) { const b = buffer("dim", W, H); b.fillStyle = alpha(m.dim[0], dk); b.fillRect(0, 0, W, H); b.globalCompositeOperation = "destination-out"; lit.forEach((l) => { const p = toScreen.transformPoint(new DOMPoint(l.x, l.y)); halo(b, p.x, p.y, l.r * 1.35 * cam.zoom * S, "#000000", Math.min(1, l.k * 1.25)); }); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(b.canvas, 0, 0); }
    g.globalCompositeOperation = "lighter"; view(1); lit.forEach((l) => halo(g, l.x, l.y, l.r, l.color, 0.17 * l.k)); g.globalCompositeOperation = "source-over";
    g.setTransform(1, 0, 0, 1, 0, 0); [].concat(shot.weather || set.weather || []).forEach((w) => { const o = typeof w === "string" ? { is: w } : w; WEATHER[o.is]?.(g, W, H, T, o, S); });
    (shot.flash || []).forEach((f) => { const d = lt - f.at; if (d >= 0 && d < 0.6) { g.fillStyle = alpha(f.color || "#dff0ff", (f.k ?? 0.7) * Math.pow(1 - d / 0.6, 2) * (d > 0.08 && d < 0.13 ? 0.3 : 1)); g.fillRect(0, 0, W, H); } });
    if (shot.over) { g.save(); shot.over(g, env); g.restore(); g.setTransform(1, 0, 0, 1, 0, 0); }
    if (shot.look === "keyhole") { const b = buffer("mask", W, H); b.fillStyle = "#07040f"; b.fillRect(0, 0, W, H); b.globalCompositeOperation = "destination-out"; const r = 330 * S, x = W / 2, y = H * 0.4; b.filter = `blur(${10 * S}px)`; b.beginPath(); b.arc(x, y, r, 0, TAU); b.moveTo(x - r * 0.5, y + r * 0.6); b.lineTo(x + r * 0.5, y + r * 0.6); b.lineTo(x + r * 0.95, y + r * 2.4); b.lineTo(x - r * 0.95, y + r * 2.4); b.closePath(); b.fill(); b.filter = "none"; g.drawImage(b.canvas, 0, 0); }
    if (shot.card) card(g, shot, lt, W, H, S);
    const q = g.createRadialGradient(W / 2, H * 0.46, Math.min(W, H) * 0.42, W / 2, H * 0.46, Math.hypot(W, H) * 0.56); q.addColorStop(0, "rgba(8,3,24,0)"); q.addColorStop(1, `rgba(8,3,24,${shot.vignette ?? (m.flat ? 0.34 : m.star || m.dim[1] > 0.2 ? 0.52 : 0.24)})`); g.fillStyle = q; g.fillRect(0, 0, W, H);
    const tile = grainTile(m.texture || "grain"), f = m.texture ? Math.floor(T * 8) : Math.floor(T * 12 + 0.001); g.fillStyle = g.createPattern(tile, "repeat"); g.save(); g.scale(m.texture ? 3 : 1.5, m.texture ? 3 : 1.5); g.translate(-256 * hash(f), -256 * hash(f + 0.5)); g.fillRect(0, 0, W + 300, H + 300); g.restore();
    g.restore();
  }

  /* ---------- Text ---------- */
  const FONT = (px, w = 800) => `${w} ${px}px "Studio Sans", "Trebuchet MS", sans-serif`;
  function card(g, shot, lt, W, H, S) { // name card of a creature, place or chapter
    const c = shot.card, X = W * (c.x ?? 0.5), u = ease.back((lt - (c.at || 0)) / 0.32), o = clamp((lt - (c.at || 0)) / 0.12) * (1 - clamp((lt - (c.until ?? 99)) / 0.2)); if (o <= 0) return; const y = H * (c.y ?? 0.2), px = Math.min((c.size || 104) * S, (Math.min(X, W - X) * 1.72) / Math.max(4, c.title.length) / 0.6);
    g.save(); g.globalAlpha = o; g.translate(X, y); g.scale(0.7 + 0.3 * u, 0.7 + 0.3 * u); g.rotate(c.tilt ?? -0.025); g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.font = FONT(px, 900); g.strokeStyle = "#160a24"; g.lineWidth = px * 0.24; g.strokeText(c.title, 0, 0); g.fillStyle = c.color || "#ffe9bd"; g.fillText(c.title, 0, 0);
    if (c.sub) { const s = 40 * S; g.font = FONT(s, 800); const w = g.measureText(c.sub).width + s * 1.5; g.beginPath(); g.roundRect(-w / 2, px * 0.66, w, s * 1.6, s * 0.3); g.fillStyle = c.mark || "#d3453f"; g.fill(); g.fillStyle = "#fff8ea"; g.fillText(c.sub, 0, px * 0.66 + s * 0.84); } g.restore();
  }
  // Groups of 2 to 4 short words that belong together
  function groups(line, max = 3) { if (line.groups) return line.groups; const out = []; let q = []; line.words.forEach((w, i) => { q.push(w); const n = line.words[i + 1], long = q.reduce((s, k) => s + k[0].length + 1, 0); if (!n || /[.!?…,;:–—]$/.test(w[0]) || q.length >= max || long + n[0].length > 17 || n[1] - w[2] > 0.3) { out.push(q); q = []; } }); return (line.groups = out); }
  function captions(g, film, T) {
    const c = film.captions || {}; if (c.off) return; const W = g.canvas.width, H = g.canvas.height, S = Math.min(W, H) / 1080, tall = H > W;
    const now = (film.lines || []).filter((l) => !l.hidden && T >= l.start - 0.04 && T <= l.end + 0.3).sort((a, b) => b.start - a.start).slice(0, 1);
    for (const l of now) { const gs = groups(l, c.words || 3), i = gs.findIndex((q, k) => T < (gs[k + 1] ? gs[k + 1][0][1] - 0.04 : l.end + 0.25)), q = gs[i]; if (!q || T < q[0][1] - 0.04) continue;
      const px = (c.size || (tall ? 80 : 62)) * S, y = H * (c.y ?? (tall ? 0.775 : 0.87)); g.save(); g.font = FONT(px); g.textBaseline = "middle"; g.textAlign = "left"; g.lineJoin = "round"; const sp = px * 0.26, ws = q.map((w) => g.measureText(w[0]).width), full = ws.reduce((a, b) => a + b, 0) + sp * (q.length - 1), fit = Math.min(1, (W * 0.86) / full), pop = 0.9 + 0.1 * ease.back((T - q[0][1] + 0.04) / 0.13);
      g.translate(W / 2, y); g.scale(fit * pop, fit * pop); let x = -full / 2; const color = (film.characters[l.who] || {}).caption || c.color || "#ff8a7a"; const last = q.reduce((a, w, k) => (T >= w[1] ? k : a), 0);
      for (const pass of [0, 1]) { x = -full / 2; q.forEach((w, k) => { if (!pass) { g.strokeStyle = "rgba(20,8,34,.95)"; g.lineWidth = px * 0.2; g.strokeText(w[0], x, px * 0.03); } else { g.fillStyle = k === last ? color : "#fffaf0"; g.fillText(w[0], x, 0); } x += ws[k] + sp; }); } g.restore(); }
  }

  /* ---------- Film player ---------- */
  function draw(canvas, film, T, opts = {}) {
    const g = canvas.getContext("2d"), W = canvas.width, H = canvas.height; T = clamp(T, 0, film.length - 1e-4); const n = Math.max(0, film.shots.findIndex((s) => T < s.to)), s = film.shots[n]; film.shots.forEach((q, i) => (q.n = i));
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; drawShot(g, film, s, T);
    // How this shot starts: cut (default), fade, flash, dissolve, iris, slide
    const a = s.in, d = T - s.from, L = a?.for ?? 0.45; g.setTransform(1, 0, 0, 1, 0, 0);
    if (a && d < L) { const u = d / L, prev = film.shots[n - 1]; if (a.is === "flash") { g.fillStyle = `rgba(255,252,240,${Math.pow(1 - u, 2)})`; g.fillRect(0, 0, W, H); } if (a.is === "fade") { g.fillStyle = `rgba(8,4,20,${1 - ease.inOut(u)})`; g.fillRect(0, 0, W, H); }
      if (a.is === "iris") { const r = ease.inOut(u) * Math.hypot(W, H) * 0.56; g.beginPath(); g.rect(0, 0, W, H); g.arc(W / 2, H * 0.42, r, 0, TAU, true); g.fillStyle = "#080414"; g.fill("evenodd"); }
      if (prev && (a.is === "dissolve" || a.is === "slide")) { const c = buffer("prev", W, H); drawShot(c, film, prev, Math.min(T, prev.to + L)); if (a.is === "dissolve") { g.globalAlpha = 1 - ease.inOut(u); g.drawImage(c.canvas, 0, 0); g.globalAlpha = 1; } else { const k = buffer("now", W, H); k.drawImage(canvas, 0, 0); const x = ease.glide(u) * W * (a.dir || 1); g.drawImage(c.canvas, -x, 0); g.drawImage(k.canvas, W * (a.dir || 1) - x, 0); } } }
    const o = s.out, e = s.to - T; if (o && e < (o.for ?? 0.4)) { g.fillStyle = `rgba(8,4,20,${1 - ease.inOut(e / (o.for ?? 0.4))})`; g.fillRect(0, 0, W, H); }
    if (!opts.clean) captions(g, film, T);
  }
  // Lines of the check tool and the page use this
  function prepare(film, voice) { film.format = film.format || { w: 1080, h: 1920 }; film.sets = film.sets || {}; if (film.format.w >= film.format.h && !film.ready) film.shots.forEach((s) => Object.assign(s, s.wide)); return resolve(film, voice); }

  root.Stage = { MOODS, KIT, WEATHER, SIZES, draw, prepare, groups, drawShot, FONT, halo };
})(typeof window !== "undefined" ? window : globalThis);
