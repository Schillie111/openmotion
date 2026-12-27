# 4. Animation

Everything that happens is in `04-animation/film.js`.

## A shot

```js
{
  id: "eighth", set: "street", hold: 1.1,
  camera: { on: "wren", size: "full", dx: 150, shake: [{ at: "w1:eight", k: 0.7 }] },
  actors: [{
    who: "wren", x: 0, y: 60, dir: 1,
    do: [{ at: 0.15, is: "point", for: 1 }, { at: "w1:eight", is: "startle" }],
    look: [{ at: 0, to: [0.9, -0.2] }],
    face: [{ is: "worried" }, { at: "w1:eight", is: "shocked", in: 0.08 }],
  }],
}
```

## Time

| Write | Meaning |
| --- | --- |
| `at: 1.5` | 1.5 seconds after the start of the shot |
| `at: "w1"` | When line `w1` starts |
| `at: "w1:eight"` | When the word "eight" in line `w1` is spoken |
| `at: "w1:end+0.2"` | 0.2 seconds after line `w1` |
| `dur: 2.4` | Fixed length of a shot |
| no `dur` | The shot follows the voice: last line plus `hold` seconds (0.35 by default), at least `min` seconds |
| `runsOn: true` in a line | The line continues in the next shot |

Use words, not seconds, for every action that belongs to speech. When you change the voice later, the film stays synchronized.

## Actors

- `x`, `y`, `scale`, `dir` (1 looks right, -1 left), `turn` (0 is front, 1 is side), `back: true`.
- `do` is the list of actions. Body actions follow each other. Arm actions such as `point`, `wave` and `reach` go on top, so someone can walk and point.
- `walk`, `run` and `sneak` need `to`. The speed follows the length of the legs. `back: true` walks backwards. Use `for` only for a fixed time.
- `turn` turns around: `{ at: 1, is: "turn" }`.
- `face`: first item is the start. `in` is the time to change. 0.08 is a shock, 0.3 is a thought.
- `look`: `[1, 0]` is forward, `[-1, 0]` is behind, `[0, -1]` is up. Eyes arrive first.
- `holds: "lantern"` or `{ is: "book", size: 0.5 }`. `carry: "raise"` lifts it.
- `silhouette: true` makes a dark shape. `light: { eyes: "#ff6a50" }` gives it glowing eyes.
- For two copies of one character, give each an `id`.

Blinking, breathing, moving clothes, lip movement and footsteps are automatic.

## Make it feel alive

1. **Eyes, head, body.** Change `look` 0.1 to 0.2 seconds before the action.
2. **Overlap.** Do not start face, arm and camera on the same moment, except in a shock.
3. **Reaction.** After every important action, show a face that reacts, for at least 0.8 seconds.
4. **Contrast.** Quick after slow. Still after busy.
5. **Cut on movement.** Start the next shot while someone still moves.

Look at a movement with small steps:

```sh
node library/animation-studio/shared/tools/frames.mjs <film> --from 5.9 --to 7.9 --every 0.1 --cols 10 --out <film>/04-animation/motion.jpg
```

Check that feet do not slide, arms do not pass through the face, and the pose is clear in one look.
