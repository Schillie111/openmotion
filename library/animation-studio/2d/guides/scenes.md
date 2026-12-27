# 3. Places, light and camera

Places are in `03-scenes/scenes.js`. The camera is part of each shot in `04-animation/film.js`.

## Build a place

```js
street: {
  mood: "night", surface: "stone", weather: { is: "rain", amount: 130 }, reflect: 1,
  layers: [
    ["sky", { p: 0.04, moon: [260, -1130, 64] }],
    ["houses", { p: 0.25, y: -250, size: 420, step: 250, tone: "far" }],
    ["houses", { p: 0.6, y: -130, size: 620, step: 400, tone: "mid" }],
    ["ground", { p: 1, y: -60, kind: "stone" }],
    ["lamp", { p: 1, x: -330, size: 560 }],
    ["frame", { p: 1.5 }],
  ],
  lights: [{ x: -330, y: -600, r: 560, color: "#ffd070", k: 0.75, flicker: 0.05 }],
}
```

- The floor is `y: 0`, up is negative. Characters stand at `y: 20` to `120`. A higher number is closer to the viewer.
- `p` is depth. 0.04 is the sky, 1 is where the characters stand, above 1 is in front of them. Layers move at different speeds when the camera moves.
- Scenery such as houses, trees, water and hills repeats to both sides, so the camera never sees an edge. `gap: [-200, 200]` keeps a part open.
- `tone` is `far`, `mid` or `near`. The mood gives the color.
- `surface` is the floor for the sound of footsteps.

| Part | Useful options |
| --- | --- |
| `sky` | `moon` or `sun: [x, y, size]`, `stars`, `colors` |
| `clouds`, `fog` | `y`, `k` (strength), `speed`, `color` |
| `hills`, `trees`, `houses` | `y`, `size`, `step`, `seed`, `tone`, `gap`. Trees: `kind` is `round`, `pine`, `bare` or `tall`. Hills: `amp`, `sharp`. Houses: `lit` |
| `water` | `y`, `glint` (place of the reflected light) |
| `ground` | `kind` is `earth`, `stone`, `planks`, `snow` or `sand` |
| `room` | `pattern` is `planks` or `none`, `floor` color. Add `window`, `door`, `shelf`, `bed` and `table` |
| `door` | `open` 0 to 1, `glow` color of the light behind it |
| `lamp`, `fence`, `pier`, `boat`, `rock`, `crate`, `sign`, `path`, `grass` | `x`, `y`, `size` |
| `shaft`, `frame` | Falling light, dark leaves close to the lens |

An option can change in time: `open: (t) => Math.min(1, t)`. `t` is the time in the shot. `(t, e) => t - e.at("w1:eight")` counts from a spoken word.

## Light

- `lights` in the place or in the shot: `x`, `y`, `r` (size), `color`, `k` (strength), `flicker`. With `on: "wren"` the light follows that character.
- A lantern in someone's hand is a light by itself.
- `dark` in a shot sets the darkness around the lights: 0 is none, 0.6 is very dark. Each mood has its own value. Give a night picture a lower value, such as `dark: 0.15`, when it must be clear at once, for example the first picture.
- Change colors of one place with `colors: { ... }`. The names are the same as in `MOODS` in `engine/stage.js`.

## Camera

| Setting | Meaning |
| --- | --- |
| `on`, `size` | Follow one character or a list. `wide`, `full`, `medium`, `close` or `eyes` |
| `dx`, `dy` | Move the picture. Leave space where someone looks |
| `x`, `y`, `zoom` | A free camera without a character |
| `from`, `to` | Small changes: `{ x, y, zoom }`. `to: { on: "odo", size: "close" }` goes to another person |
| `ease` | `inOut`, `in`, `out`, `glide`, `linear` |
| `at`, `for` | Start and length of the movement |
| `hand` | 0.35 is normal, 0 is a tripod, 1.5 is running |
| `shake` | `[{ at, k, for }]` |

Other settings of a shot: `look: "keyhole"`, `flash: [{ at }]`, `card: { title, sub, at }`, `weather`, `mood`, `layers`, `vignette`.

`wide: { ... }` in a shot replaces settings in 16:9 and 1:1. Use it when a card or free camera does not fit the wider picture.

## Your own drawing

A part can be a function. Use this for a creature, a machine or an object that the story needs.

```js
[(g, view, o, mood, t, e) => { Puppet.oval(g, 0, -200, 80, 60); g.fillStyle = mood.near; g.fill(); }, { p: 1 }]
```

Calculate every position from `t`. Never use `Math.random()`, `Date` or a timer: the export would differ from the preview.

## Look at it

Run `frames.mjs <film>` and check the storyboard: is the face easy to find, do the pictures vary, is there one warm light, do captions cover hands or objects that matter?
