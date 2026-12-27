# 6. Edit and export

## Rhythm

Run `check.mjs <film>`. It measures the time per picture, the first words, the time without speech and equal camera sizes in a row.

- Cut away as soon as the viewer has seen it. A close face can stay longer than an empty place.
- Make pictures shorter towards the turn, then let one picture last.
- Remove a shot when the story still works without it.

## Transitions

`in: { is: "fade", for: 0.4 }` at the start of a shot, `out: { for: 0.5 }` at the end. Kinds: `fade`, `flash`, `dissolve`, `iris`, `slide` (`dir: -1` goes the other way). Without `in` it is a cut. Use at most one special transition in five shots.

## Captions

- They are on by default, with 2 or 3 words and the spoken word in the color of the character.
- Settings of the film: `captions: { words: 2, size: 84, y: 0.76, color: "#ff8a7a" }` or `captions: { off: true }`.
- `hidden: true` on a line hides the caption.
- `05-audio/captions.srt` is for YouTube and translations. Do not use both on the same video.

## Export

```sh
node library/animation-studio/shared/tools/render.mjs <film> --draft
node library/animation-studio/shared/tools/render.mjs <film> --final
```

The tool stops at a mistake. After the export it checks size, frames, sound, loudness, peaks, read errors and black pictures. On a slow computer use `--workers 2`.

## Last look

Watch the MP4 itself, not the preview:

1. First 3 seconds without sound: do you want to know more?
2. Whole film with sound: is every word clear and is every mouth on time?
3. Storyboard: does everyone look the same in every picture?
4. The last 5 seconds: does the ending answer the hook?
5. On a phone: are captions easy to read and free from the buttons of the app?

Correct the story first, then the rhythm, then small details.
