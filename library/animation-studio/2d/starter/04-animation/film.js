/*
 * The film: shots, spoken lines, sounds and music. Times are in seconds from the start of the shot.
 * A shot without dur follows the voice. at: "w1:eight" means: when that word in line w1 is spoken.
 * This is a short sample. Replace all of it with your own story.
 * All options: library/animation-studio/2d/guides/animation.md and audio.md
 */
window.FILM = {
  title: "The Eighth Door (sample)",
  format: { w: 1080, h: 1920 },
  fps: 30,
  characters: window.CHARACTERS,
  sets: window.SETS,
  shots: [
    {
      id: "count", min: 2.4, set: "street", note: "HOOK: a strange rule, a child alone in the rain",
      camera: { on: "wren", size: "wide", from: { zoom: 0.94 }, to: { zoom: 1.12 } },
      actors: [{ who: "wren", x: -300, holds: "lantern", do: [{ at: 0, is: "walk", to: 60 }], look: [{ at: 0, to: [0.8, -0.5] }], face: [{ is: "curious" }] }],
    },
    {
      id: "listen", hold: 0.7, set: "street", camera: { on: "wren", size: "close", to: { zoom: 1.08 } },
      actors: [{ who: "wren", x: 60, holds: "lantern", look: [{ at: 0, to: [0.7, -0.6] }, { at: 0.9, to: [-0.7, -0.4] }, { at: 1.5, to: [0.6, -0.5] }], face: [{ is: "curious" }, { at: 1.35, is: "worried", in: 0.3 }] }],
    },
    {
      id: "eighth", hold: 1.1, set: "street", camera: { on: "wren", size: "full", dx: 150, dy: -120, shake: [{ at: "w1:eight", k: 0.7, for: 0.4 }] },
      layers: [["door", { p: 1, x: 350, y: -40, w: 250, h: 520, color: "#8e3340", glow: "#ff5a4a", open: (t, e) => Math.min(0.55, Math.max(0, (t - e.at("w1:eight")) * 2.2)) }]],
      lights: [{ x: 350, y: -280, r: 460, color: "#ff6a50", k: (t, e) => 0.25 + 0.7 * Math.min(1, Math.max(0, (t - e.at("w1:eight")) * 2.5)) }],
      actors: [{ who: "wren", x: 0, do: [{ at: 0.15, is: "point", for: 1 }, { at: "w1:eight", is: "startle" }], look: [{ at: 0, to: [0.9, -0.2] }], face: [{ is: "worried" }, { at: "w1:eight", is: "shocked", in: 0.08 }] }],
    },
    {
      id: "legend", set: "legend", in: { is: "flash", for: 0.3 }, camera: { x: 0, y: -520, zoom: 0.86, to: { zoom: 1.14, y: -60 } },
      card: { title: "THE NIGHT CLERK", sub: "never forgets a name", at: 0.7, y: 0.13 },
      wide: { camera: { x: -330, y: -470, zoom: 0.72, to: { zoom: 1.12 } }, card: { title: "THE NIGHT CLERK", sub: "never forgets a name", at: 0.7, x: 0.3, y: 0.32 } },
      actors: [{ who: "clerk", x: 0, y: 20, light: { eyes: "#fbe6b8" }, holds: { is: "book", size: 0.42 }, turn: 0.7, do: [{ at: "n3:writes", is: "reach", for: 2 }] }],
    },
    {
      id: "run", dur: 2.4, set: "street", in: { is: "flash", for: 0.2 }, mood: "storm", camera: { on: "wren", size: "full", dx: 90, from: { zoom: 1 }, to: { zoom: 1.12 }, hand: 1.6 }, flash: [{ at: 0.75 }],
      actors: [
        { who: "clerk", id: "shadow", x: -560, y: -20, silhouette: true, light: { eyes: "#ff6a50" }, noShadow: true, silent: true, do: [{ at: 0, is: "walk", to: 700 }] },
        { who: "wren", x: -700, do: [{ at: 0, is: "run", to: 1100, for: 2.6 }], face: [{ is: "scared" }], look: [{ at: 0, to: [0.6, 0] }, { at: 0.7, to: [-1, -0.1] }, { at: 1.3, to: [0.8, 0] }] },
      ],
    },
    {
      id: "question", hold: 0.45, set: "mapRoom", camera: { on: ["ilse", "odo"], size: "medium", to: { zoom: 1.06 } },
      actors: [
        { who: "odo", x: -190, y: 40, do: [{ at: 0.9, is: "think", for: 1.9 }], face: [{ is: "worried" }], look: [{ at: 0, to: [0.8, -0.1] }, { at: 1.7, to: [0.2, 0.7] }] },
        { who: "ilse", x: 190, y: 40, dir: -1, scale: 0.86, do: [{ at: 0.2, is: "reach", for: 1.5 }], face: [{ is: "scared" }], look: [{ at: 0, to: [0.7, 0.3] }] },
      ],
    },
    {
      id: "answer", hold: 1.5, set: "mapRoom", camera: { on: "wren", size: "medium", to: { on: "wren", size: "close" }, ease: "inOut" }, out: { for: 0.5 }, note: "TWIST",
      actors: [{ who: "wren", x: 40, y: 60, holds: "book", carry: "hold", face: [{ is: "worried" }, { at: "w2:his", is: "sly", in: 0.25 }], look: [{ at: 0, to: [0.1, 0.6] }, { at: "w2:I", to: [0.3, 0] }] }],
    },
  ],
  lines: [
    { id: "n1", who: "narrator", shot: "count", at: 0.25, text: "When a street lamp blinks, count the doors." },
    { id: "n2", who: "narrator", shot: "listen", at: 0.1, text: "There must be seven." },
    { id: "w1", who: "wren", shot: "eighth", at: 0.15, text: "Six… seven… eight?" },
    { id: "n3", who: "narrator", shot: "legend", at: 0.2, text: "Behind the eighth door, someone writes down your name." },
    { id: "i1", who: "ilse", shot: "question", at: 0.2, text: "Wren! Did he write down your name?" },
    { id: "w2", who: "wren", shot: "answer", at: 0.35, text: "No. I wrote down his." },
  ],
  sounds: [
    { shot: "count", is: "rain", until: "legend", gain: 0.7 }, { shot: "listen", at: 0.85, is: "flicker" }, { at: "w1:eight-0.1", is: "creak" }, { at: "w1:eight", is: "sting" },
    { shot: "legend", at: 0, is: "whoosh" }, { shot: "legend", at: 0.7, is: "stamp" }, { shot: "run", is: "rain" }, { shot: "run", at: 0.75, is: "thunder" },
    { shot: "question", at: 0, is: "door" }, { shot: "question", is: "fire", until: "end", gain: 0.6 }, { at: "w2:his", is: "chime" },
  ],
  music: [{ shot: "count", mood: "mystery" }, { at: "w1:eight", mood: "tense" }, { shot: "run", mood: "chase" }, { shot: "question", mood: "tense", gain: 0.6 }, { at: "w2:his", mood: "wonder" }],
};
