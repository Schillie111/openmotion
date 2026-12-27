/*
 * Acting: poses, walk cycles, faces, dialogue timing and film timing.
 * Everything is a pure function of time, so the same time always gives the same picture.
 * There is no drawing here. The tools in shared/tools load this file in Node as well.
 */
(function (root) {
  "use strict";
  const PI = Math.PI, TAU = PI * 2;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const mix = (a, b, w) => a + (b - a) * w;
  const ease = {
    linear: (u) => clamp(u),
    inOut: (u) => { u = clamp(u); return u * u * (3 - 2 * u); },
    in: (u) => { u = clamp(u); return u * u * u; },
    out: (u) => 1 - Math.pow(1 - clamp(u), 3),
    // Goes a little too far and settles: gives a pose weight
    back: (u) => { u = clamp(u); const c = 1.35; return 1 + (c + 1) * Math.pow(u - 1, 3) + c * Math.pow(u - 1, 2); },
    glide: (u) => { u = clamp(u); return u < 0.5 ? 8 * u ** 4 : 1 - Math.pow(-2 * u + 2, 4) / 2; },
  };
  // Repeatable "random" numbers
  const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const seedOf = (text) => { let h = 7; for (const c of String(text)) h = (h * 31 + c.charCodeAt(0)) % 100003; return h; };
  const noise = (t, seed = 0) => { const i = Math.floor(t), f = t - i, w = f * f * (3 - 2 * f); return mix(hash(i + seed * 57), hash(i + 1 + seed * 57), w) * 2 - 1; };

  /* ---------- Poses ----------
   * a = near arm and leg, b = far arm and leg. Angles in radians, 0 is straight down, + is forward.
   * Foot places and hip drop are parts of the leg length. */
  const REST = { y: 0.008, lean: 0, head: 0, sq: 0, rot: 0, lift: 0, turn: 0, aU: 0.08, aL: 0.16, aH: 0, bU: 0.08, bL: 0.16, bH: 0, ax: -0.1, ay: 0, af: 0, bx: 0.14, by: 0, bf: 0 };
  const P = (o) => Object.assign({}, REST, o);
  const mixPose = (p, q, w) => { const r = {}; for (const k in REST) r[k] = mix(p[k], q[k], w); return r; };

  // One foot of a gait. u = place in the cycle, stance = part of the cycle on the ground
  function gaitFoot(u, cycle, stance, lift) {
    u -= Math.floor(u);
    const reach = (cycle * stance) / 2;
    if (u < stance) { const k = u / stance; return [mix(reach, -reach, k), 0, k < 0.18 ? mix(-0.32, 0, k / 0.18) : k > 0.62 ? mix(0, 0.62, (k - 0.62) / 0.38) : 0]; }
    const k = (u - stance) / (1 - stance);
    return [mix(-reach, reach, ease.inOut(k)), Math.sin(PI * Math.pow(k, 0.85)) * lift, mix(0.75, -0.32, ease.inOut(k))];
  }
  // cycle = distance of two steps, in leg lengths
  const GAITS = {
    walk: { cycle: 1.5, stance: 0.6, speed: 1.55, build(u, energy) {
      const a = gaitFoot(u, 1.5, 0.6, 0.2), b = gaitFoot(u + 0.5, 1.5, 0.6, 0.2), s = Math.cos(TAU * u), bob = Math.cos(2 * TAU * u - 0.5);
      return P({ y: 0.115 + 0.032 * bob, lean: 0.05 + 0.03 * energy, head: 0.02 * bob, sq: -0.012 * bob, aU: -0.5 * s * energy, aL: 0.28 + 0.2 * (1 - s) * energy, bU: 0.5 * s * energy, bL: 0.28 + 0.2 * (1 + s) * energy, ax: a[0], ay: a[1], af: a[2], bx: b[0], by: b[1], bf: b[2] });
    } },
    run: { cycle: 2.7, stance: 0.34, speed: 3.9, build(u) {
      const a = gaitFoot(u, 2.7, 0.34, 0.46), b = gaitFoot(u + 0.5, 2.7, 0.34, 0.46), s = Math.cos(TAU * u), bob = Math.cos(2 * TAU * (u - 0.17));
      return P({ y: 0.15 + 0.05 * bob, lift: 0.07 * (1 - bob), lean: 0.3, head: -0.12 + 0.03 * bob, sq: -0.035 * bob, aU: -1.05 * s + 0.1, aL: 1.5, bU: 1.05 * s + 0.1, bL: 1.5, ax: a[0], ay: a[1], af: a[2], bx: b[0], by: b[1], bf: b[2] });
    } },
    sneak: { cycle: 1.1, stance: 0.62, speed: 0.62, build(u) {
      const a = gaitFoot(u, 1.1, 0.62, 0.3), b = gaitFoot(u + 0.5, 1.1, 0.62, 0.3), bob = Math.cos(2 * TAU * u);
      return P({ y: 0.27 + 0.045 * bob, lean: 0.3 + 0.03 * bob, head: -0.2, aU: 0.75 + 0.12 * Math.cos(TAU * u), aL: 1.35, aH: -0.5, bU: 0.95 - 0.12 * Math.cos(TAU * u), bL: 1.25, bH: -0.5, ax: a[0], ay: a[1], af: a[2], bx: b[0], by: b[1], bf: b[2] });
    } },
  };

  const breathe = (t, seed, k = 1) => ({ sq: 0.009 * k * Math.sin(t * 2.1 + seed), head: 0.018 * noise(t * 0.7, seed), arm: 0.03 * k * Math.sin(t * 2.1 + seed - 0.7) });
  function still(o) { return (lt, a) => { const b = breathe(a.t, a.seed, o.breath || 1), p = P(o); p.sq += b.sq; p.head += b.head; p.aU += b.arm; p.bU += b.arm; return p; }; }
  const shiver = (p, a, k) => { p.lean += 0.012 * k * Math.sin(a.t * 47); p.head += 0.016 * k * Math.sin(a.t * 53 + 1); p.aU += 0.03 * k * Math.sin(a.t * 49 + 2); return p; };

  // Whole-body actions. Each gives a pose for the time since the action started.
  const BODY = {
    idle: still({}),
    proud: still({ lean: -0.07, head: -0.08, sq: 0.015, aU: -0.5, aL: 1.75, bU: -0.42, bL: 1.7, ax: -0.2, bx: 0.24 }),
    slump: still({ y: 0.08, lean: 0.2, head: 0.34, aU: 0.2, aL: 0.08, bU: 0.24, bL: 0.08, sq: -0.02 }),
    crouch: still({ y: 0.44, lean: 0.42, head: -0.3, aU: 0.55, aL: 0.75, bU: 0.75, bL: 0.7, ax: -0.26, af: 0.3, bx: 0.3 }),
    kneel: still({ y: 0.5, lean: 0.12, head: 0.1, aU: 0.35, aL: 0.7, bU: 0.45, bL: 0.7, ax: -0.62, ay: 0.02, af: 1.2, bx: 0.36 }),
    sit: still({ y: 0.5, lean: -0.05, aU: 0.42, aL: 0.5, bU: 0.5, bL: 0.5, ax: 0.62, bx: 0.8 }),
    sleep: still({ y: 0.5, lean: 0.3, head: 0.62, aU: 0.3, aL: 0.5, bU: 0.4, bL: 0.5, ax: 0.62, bx: 0.8, breath: 2.2 }),
    peek: still({ y: 0.1, lean: 0.34, head: -0.14, aU: 0.9, aL: 0.9, aH: -0.7, bU: 0.2, bL: 0.5, ax: -0.28, af: 0.35, bx: 0.26 }),
    tense: (lt, a) => shiver(still({ y: 0.11, lean: -0.1, head: 0.06, aU: 0.62, aL: 1.75, aH: -0.3, bU: 0.76, bL: 1.7, bH: -0.3, ax: -0.24, bx: 0.2 })(lt, a), a, 0.7),
    cower: (lt, a) => shiver(still({ y: 0.42, lean: 0.36, head: 0.3, aU: 2.05, aL: 1.5, bU: 2.2, bL: 1.5, ax: -0.12, bx: 0.2 })(lt, a), a, 1),
    // Squash, jump back with wide arms, land, and stay tense
    startle: (lt, a) => {
      const squash = P({ y: 0.3, lean: 0.16, head: 0.2, sq: -0.09, aU: 0.3, aL: 1.2, bU: 0.4, bL: 1.2 });
      const up = P({ y: 0, lift: 0.3, lean: -0.26, head: -0.2, sq: 0.1, aU: -1.35, aL: -0.55, aH: -0.5, bU: 1.75, bL: 0.55, bH: 0.5, ax: 0.18, ay: 0.1, af: 0.3, bx: 0.42, by: 0.16, bf: -0.2 });
      const land = P({ y: 0.27, lean: -0.08, sq: -0.07, aU: 1.0, aL: 1.3, bU: 1.2, bL: 1.2, ax: -0.24, bx: 0.26 });
      let p = mixPose(REST, squash, ease.out(lt / 0.09));
      p = mixPose(p, up, ease.out((lt - 0.09) / 0.13));
      p = mixPose(p, land, ease.inOut((lt - 0.27) / 0.11));
      return mixPose(p, BODY.tense(lt, a), ease.inOut((lt - 0.42) / 0.3));
    },
    jump: (lt) => {
      const down = P({ y: 0.36, lean: 0.24, sq: -0.08, aU: -0.8, aL: 0.4, bU: -0.7, bL: 0.4 });
      const fly = P({ lift: 0.62 * Math.sin(PI * clamp((lt - 0.2) / 0.5)), sq: 0.05, lean: 0.06, aU: -2.1, aL: -0.25, bU: 2.15, bL: 0.25, ax: -0.2, ay: 0.16, af: 0.5, bx: 0.16, by: 0.26, bf: 0.3 });
      const land = P({ y: 0.32, lean: 0.14, sq: -0.08, aU: 0.7, aL: 0.6, bU: 0.8, bL: 0.6 });
      let p = mixPose(REST, down, ease.out(lt / 0.18));
      p = mixPose(p, fly, ease.out((lt - 0.18) / 0.1)); p.lift = fly.lift;
      p = mixPose(p, land, ease.out((lt - 0.68) / 0.08));
      return mixPose(p, REST, ease.back((lt - 0.8) / 0.35));
    },
    cheer: (lt, a) => { const h = Math.abs(Math.sin(a.t * 7.5)); return P({ y: 0.16 * (1 - h), lift: 0.16 * h, sq: 0.05 * h - 0.03, lean: -0.05, head: -0.14, aU: -2.0 - 0.25 * h, aL: -0.35, bU: 2.05 + 0.2 * h, bL: 0.35, ax: -0.18, ay: 0.05 * h, bx: 0.2, by: 0.09 * h }); },
    laugh: (lt, a) => { const h = Math.sin(a.t * 17); return P({ y: 0.08, lean: -0.13 + 0.05 * h, head: -0.24 + 0.05 * h, sq: 0.014 * h, aU: 0.42, aL: 1.9, bU: 0.5, bL: 1.85 }); },
    fall: (lt) => { const w = ease.in(lt / 0.42), b = Math.max(0, 1 - (lt - 0.42) / 0.25); return P({ rot: -1.45 * w, y: 0.05, lift: 0.04 * Math.sin(PI * clamp((lt - 0.42) / 0.2)) * b, lean: -0.1, head: -0.2, aU: 1.9, aL: 0.3, bU: 2.2, bL: 0.3, ax: 0.1, bx: 0.36, by: 0.2 }); },
    float: (lt, a) => P({ lift: 0.35 + 0.08 * Math.sin(a.t * 1.7), rot: 0.06 * Math.sin(a.t * 0.9), aU: 1.15 + 0.12 * Math.sin(a.t * 1.3), aL: 0.35, bU: 1.35 - 0.12 * Math.sin(a.t * 1.3), bL: 0.35, ax: -0.18, ay: 0.02, af: 0.7, bx: 0.1, by: 0.12, bf: 0.7 }),
    climb: (lt, a) => { const s = Math.sin(a.t * 5); return P({ lean: 0.06, head: -0.3, aU: 2.45 + 0.42 * s, aL: 0.5 - 0.3 * s, bU: 2.45 - 0.42 * s, bL: 0.5 + 0.3 * s, ax: 0.16, ay: 0.2 + 0.16 * s, af: 0.2, bx: 0.2, by: 0.2 - 0.16 * s, bf: 0.2 }); },
  };
  // Arm and head actions. They go on top of a body action, so a character can walk and point.
  // Puts the hand at a place on the head, for every arm and head size: x and y in parts of the head, y = 0 is the chin
  function toHead(d, x, y, side, angle) {
    const L = d.arm.len, px = x * d.head.w, py = d.torso.h * 0.1 + (d.neck || 0) + y * d.head.h, r = clamp(Math.hypot(px, py), L * 0.25, L * 0.98), bend = 2 * Math.acos(r / L), a = side > 0 ? Math.atan2(px, -py) : Math.atan2(px, -py) - (px >= 0 ? TAU : 0), aU = a - (side * bend) / 2;
    return { aU, aL: side * bend, aH: angle - (aU + side * bend) };
  }
  const GESTURES = {
    point: (lt, a, g) => ({ aU: mix(1.05, 1.52, ease.back(lt / 0.24)) + (g.up || 0), aL: mix(1.2, 0.04, ease.back(lt / 0.24)), aH: 0, lean: 0.07, hand: "point" }),
    wave: (lt, a) => ({ aU: 1.62, aL: 0.62 + 0.42 * Math.sin(lt * 13), aH: 0.25 * Math.sin(lt * 13 - 0.6), hand: "open" }),
    reach: (lt, a, g) => ({ aU: 1.42 + (g.up || 0), aL: 0.12, aH: -0.15, lean: 0.14, hand: "open" }),
    push: () => ({ aU: 1.36, aL: 0.22, aH: -1.1, bU: 1.5, bL: 0.2, bH: -1.1, lean: 0.24, hand: "open" }),
    hold: () => ({ aU: 0.5, aL: 1.08, aH: 0.1, hand: "fist" }),
    raise: () => ({ aU: 1.42, aL: 0.5, aH: -1.6, hand: "fist" }),
    think: (lt) => ({ aU: 0.72, aL: 2.05, aH: 0.35 + 0.08 * Math.sin(lt * 6), bU: 0.5, bL: 1.62, head: 0.12, hand: "point" }),
    shrug: () => ({ aU: 0.62, aL: 1.42, aH: 0.9, bU: 0.7, bL: 1.4, bH: 0.9, head: 0.12, sq: 0.03, hand: "open" }),
    cover: () => ({ aU: 0.95, aL: 2.0, aH: 0.2, bU: 1.1, bL: 1.95, bH: 0.2, lean: -0.05, hand: "open" }),
    whisper: (lt, a, g, d) => Object.assign(toHead(d, 0.72, 0.12, 1, 2.75), { lean: 0.12, head: 0.1, hand: "open" }),
    listen: (lt, a, g, d) => Object.assign(toHead(d, -0.42, 0.3, -1, -3.3), { head: 0.16, lean: 0.1, hand: "open" }),
  };

  /* ---------- Faces ----------
   * bh brow height, ba brow angle (+ worried, - angry), bd one brow higher, eo eyes open, es eye size, ps pupil size,
   * lo lower lid, mc mouth curve, mo mouth open, mw mouth width, ma crooked mouth, ck blush */
  const F0 = { bh: 0, ba: 0, bd: 0, eo: 1, es: 1, ps: 1, lo: 0, mc: 0.12, mo: 0, mw: 1, ma: 0, ck: 0 };
  const F = (o) => Object.assign({}, F0, o);
  const FACES = {
    neutral: F({}), happy: F({ bh: 0.25, mc: 0.9, mo: 0.16, mw: 1.25, lo: 0.3, ck: 0.6 }), laughing: F({ bh: 0.4, eo: 0.06, mc: 1, mo: 0.85, mw: 1.4, lo: 0.5, ck: 1 }),
    curious: F({ bh: 0.4, bd: 0.65, eo: 1.08, ps: 1.12, mc: 0.12, mw: 0.6, ma: 0.4 }), amazed: F({ bh: 0.95, eo: 1.2, es: 1.12, ps: 1.3, mc: 0.35, mo: 0.55, mw: 0.72 }),
    worried: F({ bh: 0.3, ba: 0.65, eo: 0.98, ps: 0.92, mc: -0.5, mw: 0.8 }), scared: F({ bh: 0.7, ba: 0.85, eo: 1.2, es: 1.1, ps: 0.55, mc: -0.75, mo: 0.24, mw: 1.1 }),
    shocked: F({ bh: 1.1, ba: 0.25, eo: 1.28, es: 1.2, ps: 0.42, mc: 0, mo: 1, mw: 0.72 }), sad: F({ bh: 0.05, ba: 0.95, eo: 0.72, ps: 1.1, mc: -0.8, mw: 0.85 }),
    angry: F({ bh: -0.35, ba: -0.95, eo: 0.78, ps: 0.8, mc: -0.6, mw: 1, lo: 0.25 }), determined: F({ bh: -0.2, ba: -0.55, eo: 0.88, mc: -0.12, mw: 0.9, ma: 0.25 }),
    sly: F({ bh: 0, ba: -0.4, bd: 0.6, eo: 0.6, lo: 0.3, mc: 0.55, ma: 0.9, mw: 1 }), sleepy: F({ bh: -0.05, ba: 0.25, eo: 0.32, mc: -0.05, mw: 0.7 }), asleep: F({ eo: 0, mc: 0.1, mw: 0.6, bh: -0.05 }),
    relieved: F({ bh: 0.35, ba: 0.4, eo: 0.55, mc: 0.6, mw: 1.05, ck: 0.4 }),
  };
  const mixFace = (p, q, w) => { const r = {}; for (const k in F0) r[k] = mix(p[k], q[k], w); return r; };

  // Distance covered with a soft start and stop
  function travel(lt, T, L) {
    if (T <= 0) return L;
    const r = Math.min(0.28, T / 3), v = L / (T - r); lt = clamp(lt, 0, T);
    if (lt < r) return (v * lt * lt) / (2 * r);
    if (lt > T - r) return L - (v * (T - lt) ** 2) / (2 * r);
    return v * (lt - r / 2);
  }

  const cache = new WeakMap();
  // Turns the short list of actions of an actor into fixed start and end times and places
  function plan(actor, design) {
    let p = cache.get(actor); if (p) return p;
    const leg = design.leg.len * (actor.scale || 1); let x = actor.x || 0, dir = actor.dir || 1;
    const body = [], gestures = [], turns = [{ at: -9, dir, turn: actor.turn ?? 0.62 }];
    const list = (actor.do || []).map((a) => Object.assign({}, a)).sort((a, b) => a.at - b.at);
    list.forEach((a) => {
      if (GESTURES[a.is]) { gestures.push(a); return; }
      if (a.is === "turn") { dir = a.dir ?? -dir; turns.push({ at: a.at, dir, turn: a.turn ?? actor.turn ?? 0.62 }); return; }
      if (GAITS[a.is]) {
        const L = Math.abs(a.to - x), T = a.for ?? L / ((a.speed || 1) * GAITS[a.is].speed * leg), d = Math.sign(a.to - x) || dir;
        if (!a.back && d !== dir) { dir = d; turns.push({ at: a.at - 0.06, dir, turn: a.turn ?? actor.turn ?? 0.62 }); }
        body.push(Object.assign(a, { x0: x, x1: a.to, T, sign: a.back ? -1 : 1, blend: a.blend ?? 0.16 })); x = a.to;
        body.push({ at: a.at + T - 0.1, is: a.then || "idle", blend: 0.26, auto: true, x0: x });
        return;
      }
      if (a.x !== undefined) x = a.x;
      body.push(Object.assign(a, { x0: x, blend: a.blend ?? (a.is === "startle" ? 0.03 : 0.3) }));
      if (a.for) body.push({ at: a.at + a.for, is: a.then || "idle", blend: 0.3, auto: true, x0: x });
    });
    body.sort((a, b) => a.at - b.at);
    const clean = body.filter((a, i) => !(a.auto && body.some((b, j) => j !== i && !b.auto && b.at >= a.at - 0.4 && b.at <= a.at + 0.02)));
    if (!clean.length || clean[0].at > 0) clean.unshift({ at: -9, is: actor.start || "idle", x0: actor.x || 0, blend: 0 });
    p = { body: clean, gestures, turns, leg }; cache.set(actor, p); return p;
  }
  function place(pl, t, x) {
    let run = 0; for (const a of pl.body) { if (t < a.at) break; if (GAITS[a.is]) { const s = travel(t - a.at, a.T, Math.abs(a.x1 - a.x0)); x = a.x0 + Math.sign(a.x1 - a.x0) * s; run = s; } else x = a.x0 ?? x; }
    return [x, run];
  }

  // The full state of one actor at one moment of a shot
  function act(actor, design, t, talk) {
    const pl = plan(actor, design), seed = seedOf(actor.id || actor.who), info = { t: t + seed % 7, seed };
    const raw = (a) => {
      const lt = t - a.at, g = GAITS[a.is];
      if (g) return g.build(0.05 + (a.sign * travel(lt, a.T, Math.abs(a.x1 - a.x0))) / (g.cycle * pl.leg), a.energy ?? 1);
      return (BODY[a.is] || BODY.idle)(lt, info);
    };
    let pose = null; for (const a of pl.body) { if (t < a.at) break; pose = pose ? mixPose(pose, raw(a), (a.is === "idle" ? ease.inOut : ease.back)((t - a.at) / (a.blend || 0.001))) : raw(a); }
    let hand = "open"; if (actor.holds) { const h = GESTURES[actor.carry || "hold"](t, info, {}, design); pose = Object.assign({}, pose, { aU: h.aU + (pose.aU - 0.08) * 0.22, aL: h.aL, aH: h.aH }); hand = "fist"; }
    for (const g of pl.gestures) {
      const end = g.at + (g.for ?? 1.2), w = ease.inOut((t - g.at) / 0.2) * (1 - ease.inOut((t - end) / 0.26)); if (w <= 0) continue;
      const q = GESTURES[g.is](t - g.at, info, g, design);
      for (const k in q) { if (k === "hand") { if (w > 0.5) hand = q[k]; } else if (k === "lean" || k === "head" || k === "sq") pose[k] += q[k] * w; else pose[k] = mix(pose[k], q[k], w); }
    }
    // Turning goes through the front view
    let turn = 0; pl.turns.forEach((k, i) => { const v = k.dir * k.turn; turn = i ? mix(turn, v, ease.inOut((t - k.at) / 0.24)) : v; });
    turn = clamp(turn + pose.turn, -1, 1);
    // Face
    let face = FACES[(actor.face && actor.face[0] && actor.face[0].is) || "neutral"] || F0;
    (actor.face || []).slice(1).forEach((k) => { if (t >= k.at) face = mixFace(face, FACES[k.is] || F0, ease.back((t - k.at) / (k.in ?? 0.16))); });
    face = Object.assign({}, face);
    if (talk) { face.mo = Math.max(face.mo * 0.4, talk.open); face.mw *= mix(1, talk.wide, talk.open); pose.head += 0.05 * noise(t * 3.1, seed) * talk.level; pose.sq += 0.01 * noise(t * 4, seed + 3) * talk.level; pose.lean += 0.02 * noise(t * 2, seed + 5) * talk.level; }
    // Blink every 2 to 5 seconds, and when a character turns
    let blink = 0; if (face.eo > 0.3 && face.es < 1.1 && actor.blink !== false) { let b = 0.7 + 2 * hash(seed); for (let i = 1; b < t + 0.3; i++) { const d = Math.abs(t - b - 0.07); if (d < 0.09) blink = 1 - d / 0.09; b += 1.9 + 2.9 * hash(seed + i); } pl.turns.slice(1).forEach((k) => { const d = Math.abs(t - k.at - 0.1); if (d < 0.1) blink = Math.max(blink, 1 - d / 0.1); }); }
    face.eo *= 1 - ease.inOut(blink * 1.4);
    // Look: [x, y] from -1 to 1, + is where the character faces
    let look = [0.25, 0]; (actor.look || []).forEach((k) => { if (t >= k.at) { const w = ease.out((t - k.at) / 0.1); look = [mix(look[0], k.to[0], w), mix(look[1], k.to[1], w)]; } });
    look = [look[0] + 0.05 * noise(Math.floor(t * 1.3 + seed), seed), look[1]];
    pose.head += look[1] * 0.1;
    const [x] = place(pl, t, actor.x || 0), [x1] = place(pl, t - 0.1, actor.x || 0), [x2] = place(pl, t - 0.24, actor.x || 0);
    // Loose parts (scarf, hair, coat) follow a little later
    const drag = [clamp((x - x1) / 60, -1.6, 1.6), clamp((x1 - x2) / 90, -1.6, 1.6)];
    return { x, y: actor.y, scale: actor.scale || 1, turn, pose, face, look, hand, drag, seed, t };
  }

  // Every moment a foot touches the ground: used for the sound of footsteps
  function footsteps(film) {
    const out = [];
    for (const s of film.shots) for (const actor of s.actors || []) {
      const d = film.characters[actor.who]; if (!d || actor.silent) continue; const pl = plan(actor, d);
      for (const a of pl.body) { const g = GAITS[a.is]; if (!g) continue; let last = null; const L = Math.abs(a.x1 - a.x0);
        for (let lt = 0; lt <= a.T; lt += 1 / 120) { const u = Math.floor((0.05 + travel(lt, a.T, L) / (g.cycle * pl.leg)) * 2); if (last !== null && u !== last && a.at + lt >= 0 && a.at + lt < s.dur) out.push({ t: s.from + a.at + lt, who: actor.who, gait: a.is, shot: s.id, surface: s.surface || film.sets?.[s.set]?.surface || "wood" }); last = u; } }
    }
    return out.sort((a, b) => a.t - b.t);
  }

  /* ---------- Words and film time ---------- */
  const wordsOf = (text) => text.replace(/[“”"]/g, "").split(/\s+/).filter(Boolean);
  function guessWords(text, rate = 1) {
    let t = 0; return wordsOf(text).map((w) => { const d = (0.13 + 0.052 * w.replace(/[^\p{L}\p{N}]/gu, "").length) / rate, s = t; t += d; const e = t; t += /[.!?…]$/.test(w) ? 0.34 : /[,;:–—]$/.test(w) ? 0.17 : 0.02; return [w, +s.toFixed(3), +e.toFixed(3)]; });
  }
  function resolve(film, voice) {
    if (film.ready) return film;
    voice = voice || {}; let t = 0; film.lines = film.lines || [];
    film.lines.forEach((l) => { const v = voice[l.id]; l.real = !!v; l.env = v && v.env; l.raw = v ? v.words : guessWords(l.text, l.rate); l.length = l.raw.length ? l.raw[l.raw.length - 1][2] : 0; });
    // Shots can follow the voice: without dur, a shot lasts until its last line ends plus hold
    film.shots.forEach((s) => {
      s.from = t; let end = 0;
      film.lines.filter((l) => l.shot === s.id).forEach((l) => { l.start = 0; l.start = t + (typeof l.at === "string" ? moment(film, l.at) - t : l.at || 0); l.words = l.raw.map(([w, a, b]) => [w, l.start + a, l.start + b]); l.end = l.start + l.length; if (!l.runsOn) end = Math.max(end, l.end - t); });
      s.free = !s.dur; s.dur = Math.round((s.dur || Math.max(s.min || 1, end + (s.hold ?? 0.35))) * (film.fps || 30)) / (film.fps || 30); t = +(t + s.dur).toFixed(4); s.to = t;
    });
    film.length = t;
    // Replaces every mark such as "w1:eight" by a time in this shot
    const walk = (o, from) => { if (!o || typeof o !== "object") return; for (const k in o) { if ((k === "at" || k === "until") && typeof o[k] === "string") o[k] = moment(film, o[k]) - from; else if (typeof o[k] === "object") walk(o[k], from); } };
    film.shots.forEach((s) => ["actors", "camera", "layers", "lights", "flash", "card"].forEach((k) => walk(s[k], s.from)));
    [...(film.sounds || []), ...(film.music || [])].forEach((s) => { const shot = film.shots.find((q) => q.id === s.shot); s.t = typeof s.at === "string" ? moment(film, s.at) : (shot ? shot.from : 0) + (s.at || 0); });
    film.ready = true; return film;
  }
  // "w1" = start of line w1, "w1:end" = its end, "w1:eight" = that word, "w1:eight-0.1" = a little earlier
  function moment(film, mark) {
    const m = /^([^:+-]+)(?::([^+]*?))?([+-]\d*\.?\d+)?$/.exec(mark), l = m && film.lines.find((q) => q.id === m[1].trim()); if (!l || !l.words) throw new Error(`Unknown mark "${mark}": no spoken line with this id before this moment`);
    const plus = Number(m[3] || 0), norm = (w) => w.toLowerCase().replace(/[^\p{L}\p{N}']/gu, ""); if (!m[2]) return l.start + plus; if (m[2] === "end") return l.end + plus;
    const w = l.words.find((q) => norm(q[0]) === norm(m[2])); if (!w) throw new Error(`Unknown mark "${mark}": the word is not in line ${l.id}`); return w[1] + plus;
  }
  // How far the mouth is open for a speaking character
  function talking(film, who, T) {
    for (const l of film.lines || []) {
      if (l.who !== who || T < l.start - 0.05 || T > l.end + 0.1) continue;
      let level = 0; if (l.env) { const i = (T - l.start) * 30, k = Math.floor(i); level = mix(l.env[k] || 0, l.env[k + 1] || 0, i - k); }
      else for (const [w, a, b] of l.words) if (T >= a && T < b) level = 0.35 + 0.65 * Math.abs(Math.sin(((T - a) / (b - a)) * PI * Math.max(1, Math.round(w.length / 3))));
      const w = l.words.find((q) => T >= q[1] && T < q[2]), c = w ? w[0][Math.floor(((T - w[1]) / (w[2] - w[1])) * w[0].length)] || "a" : "a";
      return { open: clamp(level * (/[mbp]/i.test(c) ? 0.12 : 0.85)), wide: /[ouw]/i.test(c) ? 0.62 : /[ei]/i.test(c) ? 1.25 : 1, level };
    }
    return null;
  }

  root.Acting = { PI, TAU, clamp, mix, ease, hash, noise, seedOf, REST, GAITS, BODY, GESTURES, FACES, act, plan, footsteps, wordsOf, guessWords, resolve, moment, talking };
})(typeof window !== "undefined" ? window : globalThis);
