/*
 * Characters. Each one is a small set of measurements, colors and options.
 * The same data is used in every scene, so a character always looks the same.
 * All options: library/animation-studio/2d/guides/characters.md
 */
window.CHARACTERS = {
  // Main character: small, big head, one bright color that no one else has
  wren: {
    name: "Wren", role: "A curious child who asks one question too many",
    head: { w: 216, h: 224, shape: "round" }, neck: 8,
    torso: { w: 122, h: 142, shape: "coat", hem: 0.42 }, arm: { len: 156, w: 35 }, leg: { len: 126, w: 37 }, foot: { l: 64, h: 28 }, boots: 0.55,
    colors: { skin: "#c98a62", hair: "#3a2130", hat: "#f2b632", top: "#f2b632", bottom: "#3d4a7a", shoe: "#c8453b", accent: "#2f7f86", scarf: "#2f8f8c" },
    hair: "curls", hat: "rainhat", face: { eye: 0.135, nose: "button", iris: "#6b3f22", freckles: true, blush: 0.4 }, extras: ["seam", "pocket", "scarf"], caption: "#ffc94a",
  },
  // Helper: heavy and round, slow, warm
  odo: {
    name: "Odo", role: "An old ferryman who knows more than he says",
    head: { w: 208, h: 206, shape: "pear" }, neck: 4,
    torso: { w: 236, h: 218, shape: "round" }, arm: { len: 214, w: 54 }, leg: { len: 128, w: 56 }, foot: { l: 84, h: 36 }, boots: 0.5,
    colors: { skin: "#e8b08c", hair: "#e9e3d6", hat: "#5d6b4a", top: "#7d3f3a", bottom: "#4a4250", shoe: "#33283a", accent: "#caa25a" },
    hair: "wisps", hat: "flatcap", face: { eye: 0.1, nose: "round", noseSize: 1.25, moustache: "#efe9dc", eyeY: 0.5, mouthY: 0.16, browW: 0.07, brow: "#e9e3d6" }, extras: ["buttons", "belt"], caption: "#9fd8a8",
  },
  // Adult: tall, neat, hides something
  ilse: {
    name: "Ilse", role: "The map maker who has drawn a street that does not exist",
    head: { w: 172, h: 214, shape: "egg" }, neck: 24,
    torso: { w: 138, h: 206, shape: "dress", hem: 0.72 }, arm: { len: 232, w: 34 }, leg: { len: 236, w: 38 }, foot: { l: 66, h: 26 },
    colors: { skin: "#8a5a44", hair: "#2b1c2e", top: "#3f6f73", bottom: "#2b2a44", shoe: "#2b1c2e", accent: "#e3b04b" },
    hair: "bun", face: { eye: 0.125, nose: "button", glasses: "#e3b04b", lashes: true, browW: 0.036 }, extras: ["seam", "belt"], caption: "#8fd3e8",
  },
  // Antagonist: very tall, long arms, cold colors, calm. Different outline from everyone else
  clerk: {
    name: "The Night Clerk", role: "Writes down every promise and collects the broken ones",
    head: { w: 168, h: 238, shape: "square" }, neck: 46,
    torso: { w: 168, h: 330, shape: "coat", hem: 0.62 }, arm: { len: 470, w: 36 }, leg: { len: 400, w: 36 }, foot: { l: 92, h: 26 }, hand: 27,
    colors: { skin: "#a9c3c9", hair: "#22203a", top: "#2a2547", bottom: "#1c1a33", shoe: "#12101f", accent: "#b8433f" },
    hair: "swoop", face: { eye: 0.105, white: "#f6efc2", nose: "long", noseSize: 0.95, browW: 0.03, ears: true, gap: 0.19 }, extras: ["seam", "lapels"], caption: "#d9a8ff",
  },
};
