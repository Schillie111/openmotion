# 5. Voice, music and sound

## Voices

```js
lines: [
  { id: "n1", who: "narrator", shot: "count", at: 0.25, text: "When a street lamp blinks, count the doors." },
  { id: "w1", who: "wren", shot: "eighth", at: 0.15, text: "Six… seven… eight?" },
]
```

1. `voice.mjs <film> --list` shows every line and who says it.
2. Make one file for each line: `05-audio/voice/n1.wav`. MP3, M4A and OGG also work. The voice must say exactly the text.
3. If the voice tool gives word times, save them as `n1.json`: `[["When", 0.02, 0.21], ...]`.
4. `voice.mjs <film>` cuts the silence, finds the words and measures the mouth movement.

Without a JSON file the word times are an estimate. That is good enough for most captions, but check actions that depend on one word.

Until there are recordings, the film uses estimated times, so you can animate first. Captions and mouths already move.

A film with only captions, music and effects: keep the lines, and add `voices: false` to the film. The check then accepts that there are no recordings.

| Source of voices | Cost | Note |
| --- | --- | --- |
| Your own recording | Free | A quiet room and a phone are enough |
| Kokoro, with `hyperframes tts` | Free, runs on the computer | It must be installed first. Ask the user for permission. Not tested in this studio yet |
| ElevenLabs | Uses credits | Ask first. Free accounts have no commercial rights |

Choose voices that differ in age, pitch and pace. Never imitate the voice of a real person.

## Music

`music: [{ shot: "count", mood: "mystery" }, { at: "w1:eight", mood: "tense" }]`. Each part plays until the next one starts. `gain` changes the volume, `seed` the melody, `bpm` the speed and `key` the pitch. `mood: "silence"` stops the music.

The music is calculated and free to use. It is simple film music. For a track of your own, use `{ shot: "count", file: "05-audio/music/track.wav" }` and save its license in `licenses/`.

## Sound effects

`sounds: [{ shot: "count", is: "rain", until: "legend" }, { at: "w1:eight", is: "sting" }]`

- `until` is a shot, a mark or `"end"`. `for` is a length in seconds. `gain` 1 is normal, `pan` goes from -1 to 1.
- Your own file: `{ shot: "run", at: 1, file: "05-audio/effects/bark.wav" }`.
- Footsteps come from the walk, on the frame where the foot touches the floor. `silent: true` on an actor turns them off.

Give every place its own lasting sound. Give an action a sound when the viewer sees it, or when they must imagine it.

## Mix

`audio.mjs <film>` does the mix. Music and effects become softer when someone speaks. The result is -14 LUFS with peaks at or below -1.5 dBTP. The three files in `05-audio/mix` together are exactly the final sound.

Claude cannot hear the result. Ask the user to listen with headphones: is every word clear, is a sound too sharp, does the music fit?
