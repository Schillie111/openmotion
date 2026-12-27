# 3D workflow with Blender: plan

This folder is reserved. There is no 3D workflow yet, and nothing here is installed.

The 3D films get their own style handbook, characters, scenes and skill (`3d-animation-studio`). They do not change the 2D engine or old 2D films.

## Shared with 2D

| Part | How 3D uses it |
| --- | --- |
| Story guide | The same steps, with a faster rhythm: about one picture every 1.7 seconds |
| Voices | The same files and word times in `05-audio/voice` and `05-audio/voice-times.js` |
| Music, effects and mix | `shared/tools/audio.mjs` exports `mix(folder, plan)` and `master(stems)`. Blender must deliver the same plan as `05-audio/mix/plan.json`: `length`, `lines`, `sounds`, `steps` and `music`, with times in seconds |
| Captions | `srt(film)`, and the same look as in the 2D handbook |
| Checks after the export | Size, frames, sound, loudness and black pictures |

## To build later

```text
3d/
├── STYLE.md      rounded, original cartoon figures. No figures that look like an existing game
├── guides/       modelling, bones, faces, light, camera and render settings
├── blender/      Python scripts that build characters and scenes from data
└── starter/      the same six folders as a 2D film
```

## Before the start

1. The user gives permission to install Blender.
2. One picture and one clip of 5 seconds show the quality and the render time on that computer.
3. Only then this workflow is built.
