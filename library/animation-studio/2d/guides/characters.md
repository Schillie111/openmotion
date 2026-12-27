# 2. Character design

Characters are data in `02-characters/characters.js`. The same data is used in every shot, so clothes, colors and proportions cannot change by accident.

## Design a character

1. **One sentence**: who is this, what do they want, what do they hide?
2. **Outline**: choose the body so that it differs from everyone else. Short and round, tall and thin, square, bent.
3. **Head and eyes**: a big head and big eyes feel young and open. A long head with small eyes feels cold.
4. **One color** that only this character has.
5. **One thing that moves**: scarf, cape, coat or hair.
6. **Two fixed details**, such as glasses and a belt. Write them in `story.md`.

```js
wren: {
  name: "Wren", role: "A curious child who asks one question too many",
  head: { w: 216, h: 224, shape: "round" }, neck: 8,
  torso: { w: 122, h: 142, shape: "coat", hem: 0.42 },
  arm: { len: 156, w: 35 }, leg: { len: 126, w: 37 }, foot: { l: 64, h: 28 }, boots: 0.55,
  colors: { skin, hair, hat, top, bottom, shoe, accent, scarf },
  hair: "curls", hat: "rainhat",
  face: { eye: 0.135, nose: "button", iris: "#6b3f22", freckles: true, blush: 0.4 },
  extras: ["seam", "pocket", "scarf"], caption: "#ffc94a",
}
```

| Option | Meaning |
| --- | --- |
| `head`, `torso`, `arm`, `leg`, `foot`, `neck` | Sizes. A child is about 490 high in total, an adult 640 to 700, a threat 900 or more |
| `torso.shape` | `shirt`, `coat`, `dress` or `round`. `hem` is how far a coat or dress covers the legs |
| `arm.bare`, `boots`, `hand` | Bare arms, height of the boots (0 to 1), size of the hands |
| `colors` | Also `sleeve`, `glove` and `cape` |
| `face` | `eye`, `white`, `iris`, `gap`, `eyeY`, `mouthY`, `nose` (`button`, `round`, `long`), `noseSize`, `brow`, `browW`, `glasses`, `moustache`, `beard`, `lashes`, `freckles`, `blush`, `ears` |
| `caption` | Color of the spoken word in the captions |
| `sound` | Room of the voice: `dry`, `hall`, `cave` or `memory` |
| `draw` | Your own drawing on the character, see below |

Run `check.mjs <film> --names` for every head, hair, hat, extra and object.

## Your own drawing on a character

```js
draw: {
  body(g, k, d) { },       // apron, badge, wings
  headBack(g, e, d) { },   // behind the head: ears, a long hat
  headFront(g, e, d) { },  // in front of the face: mask, beak
  headTop(g, e, d) { },    // on the head, also seen from the back: chef's hat, horns, crown
}
```

- Head: `0, 0` is the middle of the chin, up is negative. The top of the head is at `-e.h`, the sides at `-e.w / 2` and `e.w / 2`.
- Body: `0, 0` is the middle of the hips. The neck is at `-k.h`, the sides at `-k.w / 2` and `k.w / 2`.
- `e.T` and `k.T` go from 0 (front view) to 1 (side view). Move details that sit on the front a little to the right: `x + e.T * e.w * 0.17`.
- `Puppet.paint(g, color)` fills a path with the right outline. `Puppet.oval(g, x, y, rx, ry)` makes an oval. The light falls on the drawing by itself.

## Animals, creatures and robots

The puppet has two arms, two legs and one head. For ears, horns, a tail or a mask, use `draw`. For something with another body, such as a dog or a snake, draw it as your own part of the scene: see [scenes](scenes.md#your-own-drawing).

## Approve the design

Run `sheets.mjs <film>` and look at every picture in `02-characters/sheets`:

- Line-up: is each outline different?
- Views: is it the same person from every side?
- Faces: can you name the emotion without the label?
- Poses: do hands reach the head, do sleeves and hair cover the face?
- Walk: does each foot stay on the floor?

Do not change a design after the storyboard is approved. For another outfit, copy the character and change only the clothes.
