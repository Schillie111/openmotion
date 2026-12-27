/* Character sheets: views, faces, poses and walk frames, plus one line-up. Made from the same data as the film. */
(async function () {
  "use strict";
  await Promise.all([700, 900].map((w) => document.fonts.load(`${w} 40px "Studio Sans"`)));
  const { act, FACES, BODY, GESTURES, GAITS } = window.Acting, { puppet, HEADS } = window.Puppet, F = window.Stage.FONT, box = document.getElementById("sheets");
  const LIT = { from: [-0.6, -0.8], rim: "#ffffff", rimK: 0.55, shade: "#3b2a5c", shadeK: 0.22 };
  const tall = (d) => d.leg.len + d.torso.h + (d.neck || 0) + d.head.h * (d.hat === "tophat" ? 1.7 : d.draw?.headTop || d.draw?.headFront || d.draw?.headBack ? 1.62 : d.hat ? 1.25 : 1.12);
  const make = (id, w, h, title) => { const c = document.createElement("canvas"); c.width = w; c.height = h; c.id = id; box.append(c); const g = c.getContext("2d"); g.fillStyle = "#f6eede"; g.fillRect(0, 0, w, h); g.fillStyle = "#2a1b38"; g.font = F(40, 900); g.fillText(title, 36, 60); return g; };
  const label = (g, s, x, y) => { g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = "#6b5a72"; g.font = F(22, 700); g.textAlign = "center"; g.fillText(s, x, y); g.textAlign = "left"; };
  const state = (who, d, extra, t) => act(Object.assign({ who, id: who, x: 0, y: 0, blink: false }, extra), d, t ?? 0.9, null);
  function figure(g, d, st, x, y, k) { g.setTransform(k, 0, 0, k, x, y); puppet(g, d, st, LIT); }
  function sheet(id, d) {
    const H = tall(d), k = 380 / H;
    let g = make(id + "-views", 1920, 640, `${d.name}: views`);
    [["front", { turn: 0 }], ["three-quarter", { turn: 0.55 }], ["side", { turn: 1 }], ["other way", { turn: 0.55, dir: -1 }], ["back", { turn: 0, back: true }]].forEach(([n, o], i) => { const st = state(id, d, o); st.back = o.back; figure(g, d, st, 210 + i * 375, 560, (k * 450) / 380); label(g, n, 210 + i * 375, 615); });
    const names = Object.keys(FACES), hk = Math.min(190 / d.head.h, 220 / d.head.w); g = make(id + "-faces", 1920, 1010, `${d.name}: faces`);
    names.forEach((n, i) => { const x = 200 + (i % 5) * 380, y = 80 + Math.floor(i / 5) * 310; g.setTransform(1, 0, 0, 1, 0, 0); g.save(); g.beginPath(); g.rect(x - 180, y - 10, 360, 285); g.clip(); const top = (tall(d) - d.head.h * 0.08) * hk; figure(g, d, state(id, d, { face: [{ at: 0, is: n }], turn: 0.5, look: [{ at: 0, to: [0.1, 0] }] }), x, y + 32 + top, hk); g.restore(); label(g, n, x, y + 296); });
    const poses = [...Object.keys(BODY).map((n) => [n, { do: [{ at: 0, is: n }], start: n }]), ...Object.keys(GESTURES).map((n) => [n, { do: [{ at: 0, is: n, for: 9 }] }])], cols = 7, pk = 250 / H; g = make(id + "-poses", 1920, 90 + Math.ceil(poses.length / cols) * 370, `${d.name}: poses`);
    poses.forEach(([n, o], i) => { const x = 150 + (i % cols) * 270, y = 390 + Math.floor(i / cols) * 370; figure(g, d, state(id, d, Object.assign({ turn: 0.7 }, o), { startle: 0.2, jump: 0.42, fall: 0.3, wave: 0.62 }[n] ?? 1.3), x, y, pk); label(g, n, x, y + 36); });
    g = make(id + "-walk", 1920, 80 + 3 * 380, `${d.name}: walk, run, sneak`);
    Object.keys(GAITS).forEach((n, r) => { const T = (GAITS[n].cycle * d.leg.len) / (GAITS[n].speed * d.leg.len); for (let i = 0; i < 8; i++) { const st = act({ who: id, x: 0, y: 0, blink: false, turn: 0.8, do: [{ at: 0, is: n, to: 9000 }] }, d, 1 + (T * i) / 8, null); st.x = 0; figure(g, d, st, 130 + i * 235, 410 + r * 380, 270 / H); } label(g, n, 70, 440 + r * 380); });
  }
  const cast = Object.entries(window.CHARACTERS), max = Math.max(...cast.map(([, d]) => tall(d))), g = make("line-up", Math.max(1200, cast.length * 440 + 100), 1000, "Line-up: the outlines must differ"), k = 780 / max;
  cast.forEach(([id, d], i) => { figure(g, d, state(id, d, {}), 270 + i * 440, 920, k); label(g, d.name, 270 + i * 440, 968); });
  cast.forEach(([id, d]) => sheet(id, d)); window.sheetsReady = true;
})();
