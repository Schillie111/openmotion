/*
 * Places. Every place has a mood (its colors and light) and layers from far to near.
 * p = depth: 0.05 is the horizon, 1 is where the characters stand, above 1 is close to the lens.
 * All parts and moods: library/animation-studio/2d/guides/scenes.md
 */
window.SETS = {
  street: {
    mood: "night", surface: "stone", weather: { is: "rain", amount: 130 }, reflect: 1,
    layers: [
      ["sky", { p: 0.04, moon: [260, -1130, 64], stars: 0.5 }],
      ["clouds", { p: 0.08, y: -900, k: 0.55 }],
      ["houses", { p: 0.25, y: -250, size: 420, step: 250, tone: "far", lit: 0.35, seed: 2 }],
      ["houses", { p: 0.6, y: -130, size: 620, step: 400, tone: "mid", lit: 0.5, seed: 9 }],
      ["fog", { p: 0.7, y: -170, k: 0.3 }],
      ["ground", { p: 1, y: -60, kind: "stone" }],
      ["lamp", { p: 1, x: -330, y: -10, size: 560 }], ["lamp", { p: 1, x: 620, y: -10, size: 560 }],
      ["fog", { p: 1.2, y: 260, k: 0.22, speed: 40 }],
    ],
    lights: [{ x: -330, y: -600, r: 560, color: "#ffd070", k: 0.75, flicker: 0.05 }, { x: 620, y: -600, r: 560, color: "#ffd070", k: 0.75, flicker: 0.05 }],
  },
  mapRoom: {
    mood: "lamplight", surface: "wood", weather: { is: "dust", amount: 26 },
    layers: [
      ["room", { p: 0.92, y: -120 }],
      ["window", { p: 0.92, x: -270, y: -640, moon: true }],
      ["shelf", { p: 0.92, x: 260, y: -560, w: 420 }], ["shelf", { p: 0.92, x: 260, y: -780, w: 420 }],
      ["table", { p: 1.12, x: 40, y: 330, w: 1050, h: 190 }],
    ],
    lights: [{ x: 60, y: -520, r: 760, color: "#ffc15a", k: 0.9, flicker: 0.06 }],
  },
  legend: {
    mood: "paper", surface: "earth",
    layers: [
      ["sky", { p: 0.04, sun: [0, -760, 210] }],
      ["hills", { p: 0.2, y: -300, amp: 220, tone: "far" }],
      ["houses", { p: 0.5, y: -120, size: 300, step: 250, tone: "mid", lit: 0.8, seed: 4, gap: [-190, 190] }],
      ["ground", { p: 1, y: -50 }],
      ["grass", { p: 1.25, y: 230, size: 110, tone: "near", fill: true }],
      ["frame", { p: 1.5, k: 0.8 }],
    ],
  },
};
