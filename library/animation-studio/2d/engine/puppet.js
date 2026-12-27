/*
 * Puppet: draws a character from its design data and a pose from acting.js.
 * Every body part is a separate shape. Nothing here uses pictures or random numbers.
 */
(function (root) {
  "use strict";
  const { PI, TAU, clamp, mix, ease, hash } = root.Acting;

  /* ---------- Color ---------- */
  const rgb = (c) => { if (c[0] !== "#") return (c.match(/[\d.]+/g) || [0, 0, 0]).slice(0, 3).map(Number); const h = c.length === 4 ? c.replace(/[^#]/g, "$&$&") : c; return [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); };
  const blend = (a, b, w) => { const p = rgb(a), q = rgb(b); return `rgb(${p.map((v, i) => Math.round(mix(v, q[i], w))).join(",")})`; };
  const alpha = (c, a) => `rgba(${rgb(c).join(",")},${a})`;
  const dark = (c, w = 0.3) => blend(c, "#150c2a", w), light = (c, w = 0.25) => blend(c, "#fff6e0", w);

  /* ---------- Shapes ---------- */
  const add = (p, q) => [p[0] + q[0], p[1] + q[1]];
  const between = (p, q, w) => [mix(p[0], q[0], w), mix(p[1], q[1], w)];
  const spin = (a, r) => [Math.sin(a) * r, Math.cos(a) * r]; // 0 is down, + is forward
  function blob(g, pts, close = true) { // smooth line through points
    const n = pts.length, at = (i) => (close ? pts[(i + n) % n] : pts[clamp(i, 0, n - 1)]);
    g.moveTo(...at(0)); for (let i = 0; i < (close ? n : n - 1); i++) { const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2); g.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]); }
    if (close) g.closePath();
  }
  function paint(g, color, line = 2.6, edge) { g.fillStyle = color; g.fill(); if (line) { g.strokeStyle = edge || dark(typeof color === "string" ? color : "#333333", 0.38); g.lineWidth = line; g.lineJoin = g.lineCap = "round"; g.stroke(); } }
  const oval = (g, x, y, rx, ry, a = 0) => { g.beginPath(); g.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), a, 0, TAU); };
  // A bent limb with a soft joint and changing thickness
  function limb(g, p0, p1, p2, w0, w1, w2, color, line) {
    const pts = []; const a = between(p0, p1, 0.55), b = between(p1, p2, 0.45);
    for (let i = 0; i <= 4; i++) pts.push(between(p0, a, i / 4)); for (let i = 1; i < 8; i++) { const u = i / 8; pts.push(between(between(a, p1, u), between(p1, b, u), u)); } for (let i = 0; i <= 4; i++) pts.push(between(b, p2, i / 4));
    const n = pts.length - 1, L = [], R = [];
    pts.forEach((p, i) => { const q = pts[Math.min(n, i + 1)], o = pts[Math.max(0, i - 1)], dx = q[0] - o[0], dy = q[1] - o[1], m = Math.hypot(dx, dy) || 1, u = i / n, w = (u < 0.5 ? mix(w0, w1, u * 2) : mix(w1, w2, u * 2 - 1)) / 2; L.push([p[0] - (dy / m) * w, p[1] + (dx / m) * w]); R.push([p[0] + (dy / m) * w, p[1] - (dx / m) * w]); });
    const a0 = Math.atan2(L[0][1] - p0[1], L[0][0] - p0[0]), a1 = Math.atan2(R[n][1] - p2[1], R[n][0] - p2[0]);
    g.beginPath(); g.moveTo(...L[0]); L.forEach((p) => g.lineTo(...p)); g.arc(p2[0], p2[1], w2 / 2, a1 + PI, a1, true); R.reverse().forEach((p) => g.lineTo(...p)); g.arc(p0[0], p0[1], w0 / 2, a0 + PI, a0, true); g.closePath();
    paint(g, color, line);
  }
  function knee(hip, foot, l1, l2, bend) {
    const dx = foot[0] - hip[0], dy = foot[1] - hip[1], d = clamp(Math.hypot(dx, dy), 1, (l1 + l2) * 0.999), a = Math.atan2(dy, dx), c = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1));
    return [hip[0] + Math.cos(a - c * bend) * l1, hip[1] + Math.sin(a - c * bend) * l1];
  }

  /* ---------- Heads ---------- */
  const HEADS = { // half widths from top to chin
    round: [0.62, 0.95, 1, 0.9, 0.56], egg: [0.52, 0.86, 1, 0.88, 0.5], pear: [0.5, 0.76, 0.94, 1.04, 0.72], long: [0.6, 0.86, 0.88, 0.8, 0.52], square: [0.8, 0.98, 1, 0.98, 0.8], drop: [0.3, 0.74, 1, 0.98, 0.6],
  };
  function headPath(g, d, T) { const w = d.head.w / 2, h = d.head.h, k = HEADS[d.head.shape || "round"], y = [-0.93, -0.72, -0.44, -0.2, -0.03], jaw = T * w * 0.09; const R = k.map((v, i) => [v * w + (i > 2 ? jaw : 0), y[i] * h]), L = k.map((v, i) => [-v * w + (i > 2 ? jaw : 0), y[i] * h]).reverse(); g.beginPath(); blob(g, [[0, -h], ...R, [jaw, h * 0.015], ...L]); }

  // Hair and hats: back is behind the head, front is over it. e = helper values of the head
  const HAIR = {
    curls: { back(g, e) { for (let i = 0; i < 11; i++) { const a = PI * (0.86 + i * 0.128), r = e.w * (0.62 + 0.05 * hash(i)); oval(g, Math.cos(a) * r * 1.02 - e.T * e.w * 0.12 + e.sway * 5 * hash(i), -e.h * 0.52 + Math.sin(a) * e.h * 0.56, e.w * 0.21, e.w * 0.21); paint(g, dark(e.hair, 0.14)); } }, front(g, e) { for (let i = 0; i < 6; i++) { const u = i / 5; oval(g, mix(-0.44, 0.4, u) * e.w - e.T * e.w * 0.04, -e.h * (0.86 + 0.11 * Math.sin(u * PI)), e.w * 0.155, e.w * 0.14); paint(g, e.hair); } } },
    bob: { back(g, e) { g.beginPath(); blob(g, [[-e.w * 0.3, -e.h * 1.06], [e.w * 0.36, -e.h * 1.04], [e.w * 0.6, -e.h * 0.6], [e.w * (0.56 - e.T * 0.14) + e.sway * 9, -e.h * 0.04], [0, -e.h * 0.1], [-e.w * 0.66 + e.sway * 12, 0], [-e.w * 0.62, -e.h * 0.6]]); paint(g, dark(e.hair, 0.14)); }, front(g, e) { const x = e.T * e.w * 0.1; g.beginPath(); blob(g, [[-e.w * 0.53, -e.h * 0.44], [-e.w * 0.5, -e.h * 0.86], [0, -e.h * 1.08], [e.w * 0.5, -e.h * 0.84], [e.w * 0.49, -e.h * 0.62], [x + e.w * 0.16, -e.h * 0.73], [x - e.w * 0.12, -e.h * 0.7], [-e.w * 0.36, -e.h * 0.6]]); paint(g, e.hair); } },
    long: { back(g, e) { g.beginPath(); blob(g, [[0, -e.h * 1.08], [e.w * 0.58, -e.h * 0.8], [e.w * (0.54 - e.T * 0.3), -e.h * 0.1], [e.w * 0.3 + e.sway * 14, e.h * 0.5], [-e.w * 0.2 + e.sway * 22, e.h * 0.66], [-e.w * 0.62 + e.sway * 18, e.h * 0.46], [-e.w * 0.64, -e.h * 0.5]]); paint(g, dark(e.hair, 0.14)); }, front(g, e) { HAIR.bob.front(g, e); } },
    tuft: { back() {}, front(g, e) { for (let i = 0; i < 4; i++) { const x = e.w * (-0.16 + i * 0.12), k = 1 - Math.abs(i - 1.5) * 0.2; g.beginPath(); g.moveTo(x - e.w * 0.09, -e.h * 0.95); g.quadraticCurveTo(x - e.w * 0.05 + e.sway * 5, -e.h * (1.1 + 0.06 * k), x + e.w * 0.1 + e.sway * 12, -e.h * (1.14 + 0.1 * k)); g.quadraticCurveTo(x + e.w * 0.1, -e.h * 1.04, x + e.w * 0.09, -e.h * 0.95); g.closePath(); paint(g, e.hair); } } },
    swoop: { back() {}, front(g, e) { g.beginPath(); blob(g, [[-e.w * 0.52, -e.h * 0.5], [-e.w * 0.52, -e.h * 0.9], [-e.w * 0.1, -e.h * 1.12], [e.w * 0.44, -e.h * 1.1], [e.w * 0.62, -e.h * 0.9 + e.sway * 5], [e.w * 0.3, -e.h * 0.82], [-e.w * 0.14, -e.h * 0.78], [-e.w * 0.4, -e.h * 0.62]]); paint(g, e.hair); } },
    bun: { back(g, e) { oval(g, -e.T * e.w * 0.34 + e.sway * 5, -e.h * 1.08, e.w * 0.24, e.w * 0.22); paint(g, dark(e.hair, 0.1)); }, front(g, e) { g.beginPath(); blob(g, [[-e.w * 0.53, -e.h * 0.46], [-e.w * 0.48, -e.h * 0.86], [0, -e.h * 1.05], [e.w * 0.48, -e.h * 0.84], [e.w * 0.5, -e.h * 0.68], [e.w * 0.12, -e.h * 0.84], [-e.w * 0.32, -e.h * 0.72]]); paint(g, e.hair); } },
    wisps: { back(g, e) { for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { oval(g, s * e.w * (0.52 - (s > 0 ? e.T * 0.1 : 0)), -e.h * (0.36 + i * 0.13), e.w * 0.13, e.h * 0.09); paint(g, e.hair); } }, front() {} },
    bald: { back() {}, front() {} },
  };
  const HATS = {
    rainhat: { back(g, e) { g.beginPath(); blob(g, [[-e.w * 0.6, -e.h * 0.7], [-e.w * 0.95 + e.sway * 5, -e.h * 0.4], [-e.w * 0.5, -e.h * 0.46]]); paint(g, dark(e.hat, 0.24)); }, front(g, e) { g.beginPath(); blob(g, [[-e.w * 0.5, -e.h * 0.74], [-e.w * 0.46, -e.h * 1.06], [0, -e.h * 1.24], [e.w * 0.46, -e.h * 1.04], [e.w * 0.52, -e.h * 0.76], [0, -e.h * 0.68]]); paint(g, e.hat); g.beginPath(); blob(g, [[-e.w * 0.92, -e.h * 0.56], [-e.w * 0.5, -e.h * 0.82], [0, -e.h * 0.87], [e.w * 0.55, -e.h * 0.84], [e.w * (0.78 + 0.1 * e.T), -e.h * 0.72], [e.w * 0.3, -e.h * 0.72], [-e.w * 0.4, -e.h * 0.66]]); paint(g, light(e.hat, 0.12)); } },
    flatcap: { back() {}, front(g, e) { g.beginPath(); blob(g, [[-e.w * 0.58, -e.h * 0.78], [-e.w * 0.5, -e.h * 1.06], [e.w * 0.1, -e.h * 1.17], [e.w * 0.6, -e.h * 0.96], [e.w * 0.56, -e.h * 0.82], [0, -e.h * 0.79]]); paint(g, e.hat); g.beginPath(); blob(g, [[e.w * 0.12, -e.h * 0.84], [e.w * (0.55 + 0.24 * e.T), -e.h * 0.8], [e.w * (0.6 + 0.24 * e.T), -e.h * 0.73], [e.w * 0.14, -e.h * 0.77]]); paint(g, dark(e.hat, 0.2)); } },
    tophat: { back() {}, front(g, e) { g.beginPath(); g.moveTo(-e.w * 0.4, -e.h * 0.86); g.quadraticCurveTo(-e.w * 0.34, -e.h * 1.3, -e.w * 0.48, -e.h * 1.68); g.quadraticCurveTo(0, -e.h * 1.76, e.w * 0.48, -e.h * 1.66); g.quadraticCurveTo(e.w * 0.34, -e.h * 1.3, e.w * 0.4, -e.h * 0.86); g.closePath(); paint(g, e.hat); g.beginPath(); g.moveTo(-e.w * 0.39, -e.h * 0.92); g.lineTo(-e.w * 0.37, -e.h * 1.06); g.quadraticCurveTo(0, -e.h, e.w * 0.37, -e.h * 1.05); g.lineTo(e.w * 0.39, -e.h * 0.91); g.closePath(); paint(g, e.accent, 0); oval(g, 0, -e.h * 0.85, e.w * 0.68, e.h * 0.075, -0.03); paint(g, dark(e.hat, 0.12)); } },
    hood: { back(g, e) { g.beginPath(); blob(g, [[-e.w * 0.1, -e.h * 1.18], [-e.w * 0.62, -e.h * 0.98], [-e.w * 0.95 + e.sway * 8, -e.h * 0.92], [-e.w * 0.72, -e.h * 0.4], [-e.w * 0.5, e.h * 0.06], [e.w * 0.5, e.h * 0.06], [e.w * 0.66, -e.h * 0.5], [e.w * 0.5, -e.h * 1.02]]); paint(g, dark(e.hat, 0.2)); }, front(g, e) { const x = e.T * e.w * 0.05; g.beginPath(); blob(g, [[x, -e.h * 1.17], [e.w * 0.52 + x, -e.h * 0.98], [e.w * 0.64 + x, -e.h * 0.5], [e.w * 0.5, 0], [0, e.h * 0.1], [-e.w * 0.6, 0], [-e.w * 0.7, -e.h * 0.5], [-e.w * 0.56, -e.h * 1]]); g.closePath(); const n = [[x, -e.h * 0.9], [e.w * 0.4 + x, -e.h * 0.74], [e.w * 0.49 + x, -e.h * 0.42], [e.w * 0.36, -e.h * 0.05], [x * 0.6, e.h * 0.0], [-e.w * 0.36, -e.h * 0.05], [-e.w * 0.46 + x, -e.h * 0.42], [-e.w * 0.36 + x, -e.h * 0.76]].reverse(); blob(g, n); paint(g, e.hat); } },
    widebrim: { back() {}, front(g, e) { g.beginPath(); blob(g, [[-e.w * 0.42, -e.h * 0.84], [-e.w * 0.32, -e.h * 1.2], [0, -e.h * 1.28], [e.w * 0.34, -e.h * 1.18], [e.w * 0.42, -e.h * 0.84]]); paint(g, e.hat); g.beginPath(); blob(g, [[-e.w * 1.02, -e.h * 0.8 + e.sway * 3], [-e.w * 0.4, -e.h * 0.92], [e.w * 0.4, -e.h * 0.92], [e.w * 1.04, -e.h * 0.82 - e.sway * 3], [e.w * 0.36, -e.h * 0.78], [-e.w * 0.36, -e.h * 0.77]]); paint(g, light(e.hat, 0.08)); } },
  };

  /* ---------- Face ---------- */
  function eye(g, d, x, y, s, f, look, skin, sx) {
    const st = d.face || {}, r = d.head.w * (st.eye || 0.13) * s * f.es, rx = r * sx, ry = r * 1.16 * Math.max(1, f.eo), open = clamp(f.eo), ink = "#1d1430";
    if (open < 0.07) { g.beginPath(); g.moveTo(x - rx, y + ry * 0.12); g.quadraticCurveTo(x, y + ry * (f.mc > 0.5 ? -0.55 : 0.55), x + rx, y + ry * 0.12); g.strokeStyle = ink; g.lineWidth = r * 0.24; g.lineCap = "round"; g.stroke(); return; }
    g.save(); oval(g, x, y, rx, ry); g.clip(); g.fillStyle = st.white || "#fffaf0"; g.fillRect(x - rx * 2, y - ry * 2, rx * 4, ry * 4);
    const seen = g.getTransform().transformPoint(new DOMPoint(x, y)); (d.seen = d.seen || []).push([seen.x, seen.y, r * Math.hypot(g.getTransform().a, g.getTransform().b), sx]);
    const px = x + look[0] * rx * 0.42, py = y + look[1] * ry * 0.42, ir = r * (st.iris ? 0.66 : 0.5);
    if (st.iris) { oval(g, px, py, ir * mix(1, sx, 0.6), ir); g.fillStyle = st.iris; g.fill(); g.strokeStyle = dark(st.iris, 0.5); g.lineWidth = r * 0.09; g.stroke(); }
    oval(g, px, py, ir * (st.iris ? 0.6 : 1) * f.ps * mix(1, sx, 0.6), ir * (st.iris ? 0.6 : 1) * f.ps); g.fillStyle = ink; g.fill();
    oval(g, px - r * 0.17, py - r * 0.24, r * 0.15, r * 0.17); g.fillStyle = "#ffffff"; g.fill(); oval(g, px + r * 0.18, py + r * 0.2, r * 0.07, r * 0.07); g.fill();
    const lid = y - ry + (1 - open) * ry * 1.9, slope = f.ba * r * 0.3; // eyelids follow the brows
    g.beginPath(); g.moveTo(x - rx * 1.3, lid + slope * (x < 0 ? 1 : 1)); g.quadraticCurveTo(x, lid - ry * 0.34 * open, x + rx * 1.3, lid - slope); g.lineTo(x + rx * 1.5, y - ry * 2.4); g.lineTo(x - rx * 1.5, y - ry * 2.4); g.closePath(); g.fillStyle = dark(skin, 0.13); g.fill(); g.strokeStyle = ink; g.lineWidth = r * 0.2; g.stroke();
    if (f.lo > 0) { oval(g, x, y + ry * (2.05 - f.lo * 0.75), rx * 1.5, ry * 1.05); g.fillStyle = blend(skin, "#e58a7a", 0.16); g.fill(); }
    g.restore(); oval(g, x, y, rx, ry); g.strokeStyle = dark(skin, 0.55); g.lineWidth = r * 0.09; g.stroke();
    if (st.lashes) { g.strokeStyle = ink; g.lineWidth = r * 0.16; for (const k of [0, 1]) { g.beginPath(); const a = -0.5 - k * 0.42, s2 = -1; g.moveTo(x + s2 * Math.cos(a) * rx, y + Math.sin(a) * ry); g.lineTo(x + s2 * Math.cos(a) * rx * 1.36, y + Math.sin(a) * ry * 1.3); g.stroke(); } }
  }
  function mouth(g, d, x, y, f) {
    const w = d.head.w * 0.25 * f.mw, h = d.head.h * 0.25 * f.mo, c = d.head.h * 0.085 * f.mc, ink = "#2a1233", tilt = f.ma * d.head.h * 0.035;
    const l = [x - w / 2, y - c * 0.6 + tilt * 0.3], r = [x + w / 2, y - c * 0.6 - tilt];
    g.lineCap = g.lineJoin = "round"; g.strokeStyle = ink; g.lineWidth = d.head.w * 0.024;
    if (f.mo < 0.05) { g.beginPath(); g.moveTo(...l); g.quadraticCurveTo(x, y + c * 1.5, ...r); g.stroke(); return; }
    const p = () => { g.beginPath(); g.moveTo(...l); g.bezierCurveTo(x - w * 0.3, y + c * 0.35 - h * 0.3, x + w * 0.3, y + c * 0.35 - h * 0.3, ...r); g.bezierCurveTo(r[0] + w * 0.04, y + h * 0.95 + c, l[0] - w * 0.04, y + h * 0.95 + c, ...l); g.closePath(); };
    p(); g.fillStyle = "#4a1531"; g.fill(); g.save(); g.clip(); oval(g, x + w * 0.04, y + h * 0.78 + c, w * 0.36, h * 0.36); g.fillStyle = "#e4667a"; g.fill(); if (f.mw > 0.78) { g.fillStyle = "#fffaf0"; g.fillRect(x - w, y - h * 0.6 - Math.abs(c), w * 2, h * 0.48 + Math.abs(c) + c * 0.25); } g.restore(); p(); g.stroke();
  }
  function head(g, d, st, e) {
    const T = e.T, w = d.head.w, h = d.head.h, f = st.face, skin = d.colors.skin, fc = d.face || {}, fx = T * w * 0.17, ey = -h * (fc.eyeY || 0.47) + st.look[1] * h * 0.02, gap = w * (fc.gap || 0.205), back = st.back;
    const hair = HAIR[d.hair || "bald"] || HAIR.bald, hat = HATS[d.hat];
    if (hat) hat.back(g, e); if (!(hat && d.hat === "hood")) hair.back(g, e); d.draw?.headBack?.(g, e, d);
    const ear = (x, k) => { oval(g, x, -h * 0.42, w * 0.085 * k, h * 0.12); paint(g, dark(skin, 0.05)); }; if (fc.ears !== false && T < 0.7) ear(w * 0.5, 1 - T * 0.8);
    headPath(g, d, T); paint(g, skin);
    if (back) { if (d.hair !== "bald") { headPath(g, d, T); g.fillStyle = d.colors.hair; g.fill(); } if (hat) hat.front(g, e); d.draw?.headTop?.(g, e, d); return; }
    g.save(); headPath(g, d, T); g.clip();
    if (f.ck || fc.blush) { const k = 0.35 * Math.max(f.ck, fc.blush || 0); g.fillStyle = alpha("#e85f5f", k); oval(g, fx - gap * 1.35, -h * 0.29, w * 0.1, h * 0.055); g.fill(); oval(g, fx + gap * 1.25, -h * 0.29, w * 0.08, h * 0.05); g.fill(); }
    if (fc.freckles) { g.fillStyle = dark(skin, 0.3); for (let i = 0; i < 8; i++) { oval(g, fx + (i < 4 ? -1 : 1) * gap * (0.8 + 0.7 * hash(i)), -h * (0.27 + 0.07 * hash(i + 9)), w * 0.012, w * 0.012); g.fill(); } }
    g.restore();
    if (fc.ears !== false && T > 0.12) { const x = -w * 0.5 * (1 - T * 0.5); if (d.hat !== "hood") { ear(x, 1); oval(g, x, -h * 0.41, w * 0.045, h * 0.07); g.fillStyle = dark(skin, 0.22); g.fill(); } }
    const xa = fx - gap * (1 - T * 0.12), xb = fx + gap * (1 - T * 0.3);
    eye(g, d, xa, ey, 1, f, st.look, skin, 1); eye(g, d, xb, ey, 1 - T * 0.06, Object.assign({}, f, { ba: -f.ba }), st.look, skin, 1 - T * 0.24);
    // Nose
    const nx = fx + T * w * 0.13, ny = -h * 0.33, nose = fc.nose || "button", ns = dark(skin, 0.1), nw = w * (fc.noseSize || 1);
    if (nose === "button") { oval(g, nx, ny, nw * 0.055, nw * 0.045); paint(g, blend(skin, "#e07a62", 0.3), 0); }
    if (nose === "round") { oval(g, nx + T * nw * 0.03, ny, nw * 0.12, nw * 0.105); paint(g, blend(skin, "#d86a55", 0.24), 2.2); }
    if (nose === "long") { g.beginPath(); g.moveTo(nx - nw * 0.05, ny - h * 0.12); g.quadraticCurveTo(nx + nw * (0.1 + T * 0.2), ny - h * 0.02, nx + nw * (0.05 + 0.27 * T), ny + h * 0.045); g.quadraticCurveTo(nx + nw * 0.06, ny + h * 0.085, nx - nw * 0.05, ny + h * 0.04); g.closePath(); g.fillStyle = skin; g.fill(); g.beginPath(); g.moveTo(nx + nw * (0.05 + T * 0.13), ny - h * 0.045); g.quadraticCurveTo(nx + nw * (0.08 + T * 0.25), ny, nx + nw * (0.05 + 0.27 * T), ny + h * 0.045); g.quadraticCurveTo(nx + nw * 0.06, ny + h * 0.085, nx - nw * 0.05, ny + h * 0.04); g.strokeStyle = dark(skin, 0.42); g.lineWidth = 2.4; g.stroke(); }
    const mx = fx * 1.2 + T * w * 0.03, my = -h * (fc.mouthY || 0.185);
    if (fc.beard) { g.beginPath(); const s = f.mo * h * 0.1; blob(g, [[-w * 0.46 + fx * 0.3, -h * 0.3], [-w * 0.2 + fx, -h * 0.235], [mx, -h * 0.25], [w * 0.36 + fx * 0.4, -h * 0.25], [w * 0.47 + fx * 0.2, -h * 0.28], [w * 0.4 + fx * 0.6, h * 0.08 + s], [mx + e.sway * 8, h * 0.27 + s], [-w * 0.34 + fx * 0.6, h * 0.1 + s]]); paint(g, fc.beard); }
    mouth(g, d, mx, my, f);
    if (fc.moustache) { const k = 1 + f.mo * 0.06; for (const s of [-1, 1]) { const q = s > 0 ? 1 - T * 0.32 : 1; g.beginPath(); g.moveTo(mx, my - h * 0.1 * k); g.bezierCurveTo(mx + s * w * 0.1 * q, my - h * 0.16 * k, mx + s * w * 0.26 * q, my - h * 0.07, mx + s * w * 0.3 * q, my - h * 0.02 - f.mc * h * 0.03); g.bezierCurveTo(mx + s * w * 0.2 * q, my - h * 0.01, mx + s * w * 0.08 * q, my - h * 0.01, mx, my - h * 0.045); g.closePath(); paint(g, fc.moustache, 2); } }
    if (hat && d.hat !== "hood") { if (d.hat !== "tophat" || d.hair !== "bald") hair.front(g, e); } else if (!hat) hair.front(g, e);
    if (fc.glasses) { g.strokeStyle = fc.glasses; g.lineWidth = w * 0.026; const r = w * 0.155; oval(g, xa, ey, r, r); g.fillStyle = "rgba(220,240,255,.12)"; g.fill(); g.stroke(); oval(g, xb, ey, r * (1 - T * 0.2), r); g.fill(); g.stroke(); g.beginPath(); g.moveTo(xa + r, ey); g.quadraticCurveTo((xa + xb) / 2, ey - r * 0.4, xb - r * (1 - T * 0.2), ey); g.moveTo(xa - r, ey); g.lineTo(-w * 0.46, ey - h * 0.02); g.stroke(); }
    if (hat) hat.front(g, e);
    // Brows on top, so they stay readable
    const bc = fc.brow || dark(d.colors.hair || "#4a3326", 0.25), bl = w * 0.17, by = ey - h * 0.165 * (fc.browY || 1) - f.bh * h * 0.055;
    [[xa, 1, 1], [xb, -1, 1 - T * 0.24]].forEach(([x, s, k], i) => { const inner = [x + s * bl * 0.5 * k, by - f.ba * h * 0.048 - (i ? f.bd * h * 0.05 : 0)], outer = [x - s * bl * 0.55 * k, by + f.ba * h * 0.036 + h * 0.012 - (i ? f.bd * h * 0.05 : 0)]; g.beginPath(); g.moveTo(...outer); g.quadraticCurveTo(x, by - h * 0.026 - (i ? f.bd * h * 0.055 : 0), ...inner); g.strokeStyle = bc; g.lineWidth = w * (fc.browW || 0.044); g.lineCap = "round"; g.stroke(); });
    d.draw?.headFront?.(g, e, d); d.draw?.headTop?.(g, e, d);
  }

  /* ---------- Hands and things to hold ---------- */
  function hand(g, p, a, r, kind, skin, flip) {
    g.save(); g.translate(...p); g.rotate(-a); if (flip) g.scale(-1, 1); // fingers point down (+y) at angle 0
    const finger = (x, y, l, w, k = 0) => { g.beginPath(); g.moveTo(x, y); g.lineTo(x + k * l, y + l); g.lineCap = "round"; g.strokeStyle = dark(skin, 0.38); g.lineWidth = w + 4; g.stroke(); g.strokeStyle = skin; g.lineWidth = w; g.stroke(); };
    if (kind === "point") finger(-r * 0.12, r * 0.5, r * 1.75, r * 0.5);
    if (kind === "open") { finger(-r * 0.5, r * 0.5, r * 0.85, r * 0.42, -0.16); finger(0, r * 0.6, r * 1.0, r * 0.42); finger(r * 0.5, r * 0.5, r * 0.8, r * 0.42, 0.18); }
    finger(r * 0.62, r * 0.1, r * 0.62, r * 0.46, 0.72); oval(g, 0, r * 0.35, r * 0.88, r * 0.94); paint(g, skin, 0); g.beginPath(); g.arc(0, r * 0.35, r * 0.9, PI * 0.86, PI * 1.92); g.strokeStyle = dark(skin, 0.38); g.lineWidth = 2; g.stroke();
    if (kind !== "open") { g.beginPath(); g.moveTo(-r * 0.35, r * 0.95); g.lineTo(-r * 0.3, r * 0.55); g.moveTo(r * 0.12, r * 1.0); g.lineTo(r * 0.12, r * 0.6); g.strokeStyle = dark(skin, 0.28); g.lineWidth = 2; g.stroke(); }
    g.restore();
  }
  const PROPS = {
    lantern(g, s, o) { const c = o.color || "#5b4a57", glow = o.glow || "#ffc75a"; g.beginPath(); g.arc(0, s * 0.12, s * 0.2, PI, 0); g.strokeStyle = c; g.lineWidth = s * 0.05; g.stroke(); g.beginPath(); g.moveTo(-s * 0.24, s * 0.24); g.lineTo(0, s * 0.08); g.lineTo(s * 0.24, s * 0.24); g.closePath(); paint(g, c); g.beginPath(); g.roundRect(-s * 0.2, s * 0.25, s * 0.4, s * 0.46, s * 0.06); paint(g, o.off ? "#6f7890" : glow); if (!o.off) { g.beginPath(); g.moveTo(0, s * 0.33); g.quadraticCurveTo(s * 0.12, s * 0.5, 0, s * 0.62); g.quadraticCurveTo(-s * 0.12, s * 0.5, 0, s * 0.33); g.fillStyle = "#fffbe0"; g.fill(); } g.fillStyle = c; g.fillRect(-s * 0.02, s * 0.25, s * 0.04, s * 0.46); g.beginPath(); g.roundRect(-s * 0.25, s * 0.7, s * 0.5, s * 0.09, s * 0.03); paint(g, c); },
    key(g, s, o) { const c = o.color || "#e3b04b"; g.beginPath(); g.arc(0, s * 0.1, s * 0.11, 0, TAU); g.strokeStyle = dark(c, 0.38); g.lineWidth = s * 0.1; g.stroke(); g.strokeStyle = c; g.lineWidth = s * 0.065; g.stroke(); g.beginPath(); g.roundRect(-s * 0.035, s * 0.2, s * 0.07, s * 0.38, 3); paint(g, c); g.beginPath(); g.rect(s * 0.03, s * 0.44, s * 0.1, s * 0.05); g.rect(s * 0.03, s * 0.52, s * 0.07, s * 0.05); paint(g, c); },
    letter(g, s, o) { g.rotate(-0.2); g.beginPath(); g.roundRect(-s * 0.3, -s * 0.02, s * 0.6, s * 0.4, 5); paint(g, o.color || "#f6e8cb"); g.beginPath(); g.moveTo(-s * 0.3, 0); g.lineTo(0, s * 0.22); g.lineTo(s * 0.3, 0); g.strokeStyle = "#b99d72"; g.lineWidth = 3; g.stroke(); oval(g, 0, s * 0.22, s * 0.055, s * 0.055); paint(g, "#c0413a"); },
    book(g, s, o) { g.beginPath(); g.roundRect(-s * 0.26, -s * 0.04, s * 0.52, s * 0.62, 6); paint(g, o.color || "#7a3b52"); g.fillStyle = "#f3e2bd"; g.fillRect(s * 0.2, 0, s * 0.05, s * 0.54); g.strokeStyle = "#e3b04b"; g.lineWidth = 3; g.strokeRect(-s * 0.18, s * 0.06, s * 0.3, s * 0.42); },
    staff(g, s, o) { g.beginPath(); blob(g, [[-s * 0.05, -s * 1.0], [s * 0.06, -s * 1.02], [s * 0.05, 0], [s * 0.03, s * 1.15], [-s * 0.03, s * 1.15], [-s * 0.05, 0]]); paint(g, o.color || "#8a5f3f"); },
  };

  /* ---------- Clothes ---------- */
  function torsoPath(g, d, k) { // k: width, height, sway, hem spread
    const { w, h, T } = k, s = d.torso.shape || "shirt", side = 1 - 0.2 * T, a = w * side * 0.5; g.beginPath();
    if (s === "round") blob(g, [[0, -h], [a * 0.72, -h * 0.93], [a * 1.1, -h * 0.45], [a * 0.92, -h * 0.02], [0, h * 0.09], [-a * 0.92, -h * 0.02], [-a * 1.1, -h * 0.45], [-a * 0.72, -h * 0.93]]);
    else if (s === "coat" || s === "dress") { const L = d.leg.len * (d.torso.hem ?? 0.5), f = s === "dress" ? 1.5 : 1.22; g.moveTo(-a * 0.55, -h); g.quadraticCurveTo(-a * 1.05, -h * 0.98, -a * 1.0, -h * 0.66); g.bezierCurveTo(-a * 0.94, -h * 0.3, -a * f + k.lo * 0.4, L * 0.3, -a * f + k.lo - k.sway * 16, L); g.quadraticCurveTo((k.lo + k.hi) / 2 - k.sway * 8, L + h * 0.08, a * f + k.hi - k.sway * 9, L * 0.98); g.bezierCurveTo(a * f + k.hi * 0.4, L * 0.3, a * 0.96, -h * 0.3, a * 1.0, -h * 0.66); g.quadraticCurveTo(a * 1.02, -h * 0.98, a * 0.55, -h); g.quadraticCurveTo(0, -h * 1.05, -a * 0.55, -h); g.closePath(); }
    else { g.moveTo(-a * 0.5, -h); g.quadraticCurveTo(-a * 1.08, -h * 0.98, -a, -h * 0.6); g.quadraticCurveTo(-a * 0.9, -h * 0.25, -a * 0.95, h * 0.05); g.quadraticCurveTo(0, h * 0.13, a * 0.95, h * 0.05); g.quadraticCurveTo(a * 0.92, -h * 0.25, a, -h * 0.6); g.quadraticCurveTo(a * 1.06, -h * 0.98, a * 0.5, -h); g.quadraticCurveTo(0, -h * 1.05, -a * 0.5, -h); g.closePath(); }
  }
  const EXTRAS = {
    buttons(g, d, k) { const x = k.T * k.w * 0.2; g.fillStyle = d.colors.accent; for (let i = 0; i < 3; i++) { oval(g, x, -k.h * (0.74 - i * 0.27), k.w * 0.042, k.w * 0.042); paint(g, d.colors.accent, 2); } },
    seam(g, d, k) { const x = k.T * k.w * 0.24; g.beginPath(); g.moveTo(x, -k.h * 0.96); g.quadraticCurveTo(x + 4, -k.h * 0.3, x - k.sway * 6, d.leg.len * (d.torso.hem ?? 0.04)); g.strokeStyle = dark(d.colors.top, 0.34); g.lineWidth = 3; g.stroke(); },
    belt(g, d, k) { g.save(); torsoPath(g, d, k); g.clip(); g.fillStyle = dark(d.colors.accent, 0.1); g.fillRect(-k.w, -k.h * 0.13, k.w * 2, k.h * 0.14); g.restore(); g.beginPath(); g.roundRect(k.T * k.w * 0.2 - k.w * 0.09, -k.h * 0.155, k.w * 0.18, k.h * 0.19, 4); paint(g, "#e3b04b"); },
    pocket(g, d, k) { g.beginPath(); g.roundRect(-k.w * 0.3 + k.T * k.w * 0.1, k.h * 0.02, k.w * 0.28, k.h * 0.2, 6); paint(g, light(d.colors.top, 0.08), 2.4); },
    stripes(g, d, k) { g.save(); torsoPath(g, d, k); g.clip(); g.fillStyle = d.colors.accent; for (let i = 0; i < 4; i++) g.fillRect(-k.w, -k.h * (0.84 - i * 0.24), k.w * 2, k.h * 0.1); g.restore(); },
    lapels(g, d, k) { const a = k.w * 0.5, x = k.T * a * 0.42; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(x + s * a * 0.42, -k.h * 0.99); g.lineTo(x + s * a * 0.62, -k.h * 0.78); g.lineTo(x + s * a * 0.4, -k.h * 0.72); g.lineTo(x, -k.h * 0.42); g.lineTo(x + s * a * 0.1, -k.h * 0.99); g.closePath(); paint(g, light(d.colors.top, 0.12), 2.2); } g.beginPath(); g.moveTo(x, -k.h * 0.97); g.lineTo(x + a * 0.13, -k.h * 0.86); g.lineTo(x, -k.h * 0.5); g.lineTo(x - a * 0.13, -k.h * 0.86); g.closePath(); paint(g, d.colors.accent, 2); },
    vest(g, d, k) { const a = k.w * 0.5; g.save(); torsoPath(g, d, k); g.clip(); for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * a * 1.3, -k.h * 1.1); g.lineTo(s * a * 0.42 + k.T * a * 0.4, -k.h * 1.02); g.lineTo(s * a * 0.12 + k.T * a * 0.42, -k.h * 0.45); g.lineTo(s * a * 0.2 + k.T * a * 0.4, k.h * 0.3); g.lineTo(s * a * 1.4, k.h * 0.3); g.closePath(); paint(g, d.colors.accent); } g.restore(); },
  };
  function scarf(g, d, k, sway, front) {
    const c = d.colors.scarf || d.colors.accent, w = k.w * 0.42;
    if (!front) { const t = [[-w * 0.5, -k.h * 0.98], [-w * 1.1 - sway[0] * 26, -k.h * 0.72 - Math.abs(sway[0]) * 20], [-w * 1.35 - sway[1] * 62, -k.h * 0.3 - Math.abs(sway[1]) * 58]]; limb(g, ...t, w * 0.44, w * 0.42, w * 0.5, dark(c, 0.16)); return; }
    g.beginPath(); g.roundRect(-w * 1.02, -k.h * 1.12, w * 2.04, k.h * 0.21, k.h * 0.1); paint(g, c); g.beginPath(); g.moveTo(-w * 0.7, -k.h * 1.0); g.quadraticCurveTo(0, -k.h * 0.93, w * 0.75, -k.h * 1.03); g.strokeStyle = dark(c, 0.3); g.lineWidth = 2.4; g.stroke();
  }

  /* ---------- The whole character ---------- */
  function body(g, d, st) {
    const p = st.pose, dir = st.turn < 0 ? -1 : 1, T = clamp(Math.abs(st.turn)), L = d.leg.len, S = ease.inOut(T * 1.7), C = d.colors, fh = (d.foot?.h || d.leg.w * 0.75), fl = d.foot?.l || d.leg.w * 1.9;
    g.save(); g.translate(st.x, st.y); g.scale(st.scale * dir, st.scale); if (p.rot) g.rotate(p.rot);
    const lift = p.lift * L, hipY = -L * (1 - p.y) - fh * 0.4 - lift, tw = d.torso.w * (1 - p.sq * 0.9), th = d.torso.h * (1 + p.sq), hx = d.torso.w * 0.21 * (1 - T * 0.62);
    const leg = (near) => {
      const s = near ? -1 : 1, hip = [s * hx, hipY + 4], fx = (near ? p.ax : p.bx) * L, fy = (near ? p.ay : p.by) * L, fa = near ? p.af : p.bf;
      const ankle = [s * hx + mix(s * L * 0.06, fx, S), -fy - lift - fh * 0.75], kn = knee(hip, ankle, L * 0.5, L * 0.5, mix(s * 0.5, 1, S)), c = near ? C.bottom : dark(C.bottom, 0.2), sc = near ? C.shoe : dark(C.shoe, 0.2);
      const lean = Math.atan2(ankle[0] - kn[0], ankle[1] - kn[1]);
      limb(g, hip, kn, ankle, d.leg.w * 1.12, d.leg.w * 0.98, d.leg.w * 0.82, c);
      g.save(); g.translate(...ankle); g.rotate(-fa * -1 * S); const k = mix(0.62, 1, T); g.beginPath(); blob(g, [[-fl * 0.3 * k, -fh * 0.35], [fl * 0.16 * k, -fh * 0.42], [fl * 0.52 * k, fh * 0.05], [fl * 0.72 * k, fh * 0.42], [fl * 0.6 * k, fh * 0.75], [-fl * 0.28 * k, fh * 0.75], [-fl * 0.4 * k, fh * 0.2]]); paint(g, sc); g.beginPath(); g.moveTo(-fl * 0.3 * k, fh * 0.62); g.lineTo(fl * 0.62 * k, fh * 0.62); g.strokeStyle = dark(sc, 0.45); g.lineWidth = fh * 0.22; g.stroke(); g.restore();
      if (d.boots) { const top = between(ankle, kn, d.boots); limb(g, top, between(top, ankle, 0.5), ankle, d.leg.w * 1.24, d.leg.w * 1.08, d.leg.w * 0.98, sc); }
      return kn[0] + lean * 0;
    };
    const lean = p.lean * dir * dir, k = { w: tw, h: th, T, sway: st.drag[0] * dir, lo: 0, hi: 0 };
    const R = (pt) => { const c = Math.cos(lean), s = Math.sin(lean); return [pt[0] * c - pt[1] * s, hipY + pt[0] * s + pt[1] * c]; };
    const shoulder = (near) => R([near ? -tw * 0.44 * (1 - T * 0.82) : tw * 0.44 * (1 - T * 0.62), -th * 0.86]);
    const armLen = d.arm.len / 2, handR = d.hand || d.arm.w * 0.62;
    const reach = (near) => { const s0 = shoulder(near), flip = near ? mix(-1, 1, ease.inOut(T * 1.9)) : 1, u = (near ? p.aU : p.bU) * flip - lean * 0.55, l = u + (near ? p.aL : p.bL) * flip, e = add(s0, spin(u, armLen)), h = add(e, spin(l, armLen)); return { s0, e, h, a: l + (near ? p.aH : p.bH) * flip, flip }; };
    const arm = (near) => {
      const q = reach(near), c = near ? C.sleeve || C.top : dark(C.sleeve || C.top, 0.2), skin = near ? C.skin : dark(C.skin, 0.12), bare = d.arm.bare;
      if (near && st.prop) { g.save(); const at = add(q.h, spin(q.a, handR * 0.7)); g.translate(...at); g.rotate((st.drag[1] * dir) * 0.32 + 0.05 * Math.sin(st.t * 2.6)); (PROPS[st.prop.is] || PROPS.lantern)(g, d.arm.len * (st.prop.size || 1), st.prop); g.restore(); }
      hand(g, q.h, q.a, handR, near ? st.hand : "open", C.glove ? (near ? C.glove : dark(C.glove, 0.2)) : skin, q.flip < 0);
      limb(g, q.s0, q.e, q.h, d.arm.w * 1.14, d.arm.w, d.arm.w * (bare ? 0.76 : 1.02), bare ? skin : c); if (bare) limb(g, q.s0, between(q.s0, q.e, 0.4), between(q.s0, q.e, 0.8), d.arm.w * 1.24, d.arm.w * 1.24, d.arm.w * 1.2, c);
      return q;
    };
    const inTorso = (fn) => { g.save(); g.translate(0, hipY); g.rotate(lean); fn(); g.restore(); };
    if (d.extras?.includes("cape")) inTorso(() => { const c = C.cape || C.accent, s0 = st.drag[0] * dir, s1 = st.drag[1] * dir; g.beginPath(); g.moveTo(-tw * 0.4, -th * 0.98); g.lineTo(tw * 0.34, -th * 0.98); g.bezierCurveTo(tw * 0.4 - s0 * 20, -th * 0.2, tw * 0.5 - s1 * 80, L * 0.3, tw * 0.42 - s1 * 110, L * 0.62); g.quadraticCurveTo(-tw * 0.2 - s1 * 120, L * 0.74, -tw * 0.82 - s1 * 130, L * 0.56 - Math.abs(s1) * 30); g.bezierCurveTo(-tw * 0.75 - s0 * 40, 0, -tw * 0.5, -th * 0.6, -tw * 0.4, -th * 0.98); g.closePath(); paint(g, dark(c, 0.12)); });
    arm(false); leg(false); leg(true);
    if (d.extras?.includes("scarf")) inTorso(() => scarf(g, d, k, st.drag.map((v) => v * dir), false));
    const spread = (v) => clamp(v, -0.8, 0.8) * L * 0.34 * S; k.lo = Math.min(0, spread(Math.min(p.ax, p.bx)) + 6); k.hi = Math.max(0, spread(Math.max(p.ax, p.bx)) - 6);
    const neck = R([T * tw * 0.05, -th * 0.94]), nod = lean * 0.45 + p.head, hc = add(neck, [Math.sin(nod) * d.neck + T * d.head.w * 0.05, -Math.cos(nod) * (d.neck || 0)]);
    limb(g, R([0, -th * 0.86]), between(neck, hc, 0.4), add(hc, [0, -d.head.h * 0.1]), d.head.w * 0.27, d.head.w * 0.25, d.head.w * 0.25, dark(C.skin, 0.14));
    inTorso(() => { torsoPath(g, d, k); paint(g, C.top); (d.extras || []).forEach((x) => EXTRAS[x]?.(g, d, k)); d.draw?.body?.(g, k, d); if (d.extras?.includes("scarf")) scarf(g, d, k, st.drag, true); });
    const drawHead = () => { g.save(); g.translate(...hc); g.rotate(nod); head(g, d, st, { w: d.head.w, h: d.head.h, T, hair: C.hair, hat: C.hat, accent: C.accent, sway: -st.drag[1] * dir, t: st.t }); g.restore(); };
    const q = reach(true); // An arm raised to the face goes in front of the head
    if (q.h[1] < hc[1] + 10 || q.h[0] > d.torso.w * 0.4) { drawHead(); arm(true); } else { arm(true); drawHead(); }
    g.restore();
  }

  /* ---------- Light on the character ----------
   * light: { from: [x, y], rim, rimK, shade, shadeK, tint, tintK, flat }  flat = silhouette color */
  const buffers = {};
  function buffer(name, W, H) { let c = buffers[name]; if (!c) c = buffers[name] = document.createElement("canvas"); if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } const g = c.getContext("2d"); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = "source-over"; g.globalAlpha = 1; g.clearRect(0, 0, W, H); return g; }
  function puppet(g, d, st, lit = {}) {
    const W = g.canvas.width, H = g.canvas.height, m = g.getTransform(), z = Math.hypot(m.a, m.b) * st.scale, tall = (d.leg.len + d.torso.h + d.head.h * 1.7 + (d.neck || 0)) * z;
    const cx = m.a * st.x + m.c * st.y + m.e, cy = m.b * st.x + m.d * st.y + m.f, box = [cx - tall * 0.85, cy - tall * 1.35, tall * 1.7, tall * 1.55];
    if (box[0] > W || box[0] + box[2] < 0 || box[1] > H || box[1] + box[3] < 0) return;
    const b = buffer("puppet", W, H); b.setTransform(m); d.seen = []; body(b, d, st); b.setTransform(1, 0, 0, 1, 0, 0);
    if (lit.flat) { b.globalCompositeOperation = "source-in"; b.fillStyle = lit.flat; b.fillRect(0, 0, W, H); if (lit.eyes) { b.globalCompositeOperation = "source-over"; d.seen.forEach(([x, y, r, k]) => { oval(b, x, y, r * 0.9 * k, r * 0.62); b.fillStyle = lit.eyes; b.fill(); oval(b, x, y, r * 0.26 * k, r * 0.5); b.fillStyle = lit.flat; b.fill(); }); } }
    else {
      const from = lit.from || [-0.6, -0.8], n = Math.hypot(...from) || 1, fx = from[0] / n, fy = from[1] / n; b.globalCompositeOperation = "source-atop";
      if (lit.tint) { b.fillStyle = alpha(lit.tint, lit.tintK ?? 0.35); b.fillRect(...box); }
      const r = tall * 0.42, my = cy - tall * 0.5, s = b.createLinearGradient(cx + fx * r, my + fy * r, cx - fx * r, my - fy * r), sc = lit.shade || "#1b1440"; s.addColorStop(0.3, alpha(sc, 0)); s.addColorStop(1, alpha(sc, lit.shadeK ?? 0.42)); b.fillStyle = s; b.fillRect(...box);
      (lit.glows || []).forEach((l) => { const q = b.createRadialGradient(...l.at, 0, ...l.at, l.r); q.addColorStop(0, alpha(l.color, l.k)); q.addColorStop(1, alpha(l.color, 0)); b.fillStyle = q; b.fillRect(...box); });
      if (lit.rim) { const e = buffer("rim", W, H), o = clamp(tall * 0.0075, 1.5, 9); e.drawImage(b.canvas, 0, 0); e.globalCompositeOperation = "destination-out"; e.drawImage(b.canvas, -fx * o, -fy * o); e.globalCompositeOperation = "source-in"; e.fillStyle = lit.rim; e.fillRect(0, 0, W, H); b.globalAlpha = lit.rimK ?? 0.75; b.drawImage(e.canvas, 0, 0); }
    }
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha *= st.alpha ?? 1; g.drawImage(b.canvas, 0, 0); g.restore();
  }
  // Where the held object is, for its light
  function handAt(d, st) { const p = st.pose, dir = st.turn < 0 ? -1 : 1, hip = -d.leg.len * (1 - p.y + p.lift); const u = p.aU - p.lean * 0.55, l = u + p.aL, a = add([0, hip - d.torso.h * 0.86], add(spin(u, d.arm.len / 2), spin(l, d.arm.len / 2))); return [st.x + dir * a[0] * st.scale, st.y + (a[1] + d.arm.len * 0.45) * st.scale]; }

  root.Puppet = { rgb, blend, alpha, dark, light, blob, paint, oval, limb, between, buffer, puppet, handAt, HEADS, HAIR, HATS, PROPS, EXTRAS };
})(typeof window !== "undefined" ? window : globalThis);
