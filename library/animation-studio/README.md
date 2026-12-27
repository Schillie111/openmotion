# Animation studio

Makes original short films from one story idea: characters that move, scenes with depth and light, voices, music, sound effects, captions and an MP4 in 1080p.

Everything is drawn and calculated with code. A film needs no paid AI images or AI video, and a character looks the same in every scene.

| Workflow | Status | Start here |
| --- | --- | --- |
| **2D puppets** | Ready to use | [Style handbook](2d/STYLE.md) and the Claude Code skill `2d-animation-studio` |
| **3D with Blender** | Planned, not built | [3D plan](3d/README.md) |

## Start a film

In Claude Code, give one story assignment:

> /2d-animation-studio Make a film of 60 seconds for Reels about a lighthouse keeper who hears someone knock from inside the lamp.

Claude then writes the story, designs the characters, builds the scenes, animates, adds sound and exports. To work by hand, run these commands from the root of the repository. `npm ci` is needed only once.

```sh
npm ci
node library/animation-studio/shared/tools/new-film.mjs my-film --format 9:16
```

The new film is in `.artifacts/films/my-film`. Git ignores that folder, so a film is not published by accident.

## Folders of a film

```text
my-film/
├── 01-story/story.md            brief, hook, story beats, script and shot list
├── 02-characters/characters.js  measurements, colors and options of every character
│   └── sheets/                  views, faces, poses and walk frames (made by a tool)
├── 03-scenes/scenes.js          places with mood, layers, light and weather
├── 04-animation/film.js         shots, actions, camera, lines, sounds and music
│   └── storyboard.jpg           two pictures of every shot (made by a tool)
├── 05-audio/voice/              one recording per line, named after the line
├── 05-audio/mix/                voice, music and effects (made by a tool)
├── 05-audio/captions.srt        captions for YouTube (made by a tool)
├── 06-export/                   the MP4
├── engine/, fonts/, licenses/   copied into every film, so an old film never changes
└── index.html                   the OpenMotion project page
```

## Tools

Replace `<film>` by the folder of the film. The tools are in `library/animation-studio/shared/tools/`.

| Command | What it does |
| --- | --- |
| `node …/new-film.mjs <name> --format 9:16` | Starts a film. Also `16:9` and `1:1`. Never overwrites a folder |
| `node …/sheets.mjs <film>` | Draws the character sheets |
| `node …/frames.mjs <film>` | Draws the storyboard. `--from 4 --to 6 --every 0.1` shows one movement |
| `node …/check.mjs <film>` | Finds mistakes in names, timing, pace and overlapping lines. `--names` lists everything you can use |
| `node …/voice.mjs <film> --list` | Lists the lines to record. Without `--list` it reads the recordings |
| `node …/audio.mjs <film>` | Makes music, effects, footsteps, mix and captions |
| `node …/render.mjs <film>` | Does voice, check, sound, export and control of the MP4. `--draft` is quicker, `--final` requires every voice |
| `node …/selftest.mjs` | Tests the studio itself |

They need Node 22.18 or newer, FFmpeg and Chrome, Edge or Chromium. To edit or play a film, use `node_modules/.bin/hyperframes preview <film>`.

## How the parts fit together

```text
library/animation-studio/
├── 2d/engine/    acting.js (movement), puppet.js (characters), stage.js (places, light, camera, captions)
├── 2d/guides/    one guide for each production step
├── 2d/starter/   the example that new-film.mjs copies
├── 3d/           reserved for Blender
└── shared/       sound, music, mix, voice timing, check and export
```

`shared/audio` does not know anything about 2D. It reads an audio plan: a list of lines, sounds, footsteps and music with times. The Blender workflow can deliver the same list later.

## Origin and licenses

| Part | License |
| --- | --- |
| Engine, tools, guides, example story and characters | Made for this project, [Apache-2.0](../../LICENSE) |
| Music and sound effects | Calculated by `shared/audio`. There are no recordings or samples |
| Albert Sans font | SIL Open Font License 1.1, [text](2d/starter/licenses/Albert-Sans-OFL.txt) |
| GSAP 3.15.0 | Copied from the installed npm package into a new film. GSAP Standard "No Charge" License |

Voices and music that you add yourself keep their own license. Check it before you publish.
