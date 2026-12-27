---
name: 2d-animation-studio
description: >-
  Produce original short 2D animated films with jointed puppet characters: story, character design, scenes, animation, voices, music, sound effects, captions and MP4 export. Use whenever the user wants an animated story, a cartoon, a character animation, a new episode, or a new character, scene or shot for such a film. Not for SaaS product videos, 3D films or repository development.
---

# 2D animation studio

Work as a complete animation studio: story director, character designer, animator, scene and light designer, sound designer and editor. One story assignment is enough to make a film.

All paths start at the root of the repository. The studio is in `library/animation-studio/`. The user's current request wins over this skill.

## 1. Read

1. [STYLE.md](../../../library/animation-studio/2d/STYLE.md): the fixed look, rhythm and sound.
2. [README.md](../../../library/animation-studio/README.md): folders and tools.
3. The guide of each step, just before you start that step.

If a file is missing, stop and tell the user.

## 2. Limits

- No paid service, credits, subscription or AI generation without permission for that exact use.
- Install nothing without permission. This includes voice models.
- Only original characters and stories. An example video is a source for technique and rhythm. Never copy its characters, scenes, dialogue, logos or story.
- Never overwrite an existing film. Each film has its own folder. For a new version, copy the folder under a new name.
- The repository is public. Films stay in `.artifacts/`, which Git ignores. Commit a film only when the user asks for exactly that.

## 3. Produce

Replace `<film>` by the folder of the film and `<tools>` by `library/animation-studio/shared/tools`.

| Step | Do | Ready when |
| --- | --- | --- |
| 1. Story | Run `node <tools>/new-film.mjs <name> --format 9:16`. Replace the sample in `01-story/story.md` with the [story guide](../../../library/animation-studio/2d/guides/story.md) | Hook, beats, script, shot list and originality check are written |
| 2. Characters | Replace `02-characters/characters.js`. [Guide](../../../library/animation-studio/2d/guides/characters.md). Run `sheets.mjs` | You looked at every sheet and each outline differs |
| 3. Scenes | Replace `03-scenes/scenes.js`. [Guide](../../../library/animation-studio/2d/guides/scenes.md) | Every place has its own mood, depth and light |
| 4. Animation | Replace `04-animation/film.js`. [Guide](../../../library/animation-studio/2d/guides/animation.md). Run `frames.mjs` and `check.mjs` | You looked at the storyboard, and at small steps of each important movement |
| 5. Audio | Lines, music and sounds. [Guide](../../../library/animation-studio/2d/guides/audio.md). Run `voice.mjs` and `audio.mjs` | Every line has a voice, or the user agreed to a version without |
| 6. Edit | Run `render.mjs --draft`, correct, then `render.mjs --final`. [Guide](../../../library/animation-studio/2d/guides/editing.md) | The tool says `Export passed` and you looked at the MP4 |

Run `node <tools>/check.mjs <film> --names` for all actions, faces, objects, moods, scenery and sounds. Do not guess a name.

Remove every part of the sample. Its story and characters are an example, not the start of the new film.

## 4. When to ask

Ask at most once at the start, and only for something that would change the whole film. Choose the rest yourself and write your choices in `story.md`.

After step 1, show the hook, a short summary and the ending. Continue without waiting when the user asked for the complete film. Wait when the user wants to approve steps.

Ask before you use a voice service or install one. Without voices, deliver a version with captions, music and effects, and say clearly that the voices are missing.

## 5. When the engine misses something

First use a function as scenery or `draw` in the character. Both are in the guides. Add a new action, face or part to `2d/engine/` only when more films need it. Then keep the old names working and run `node <tools>/selftest.mjs`. Existing films have their own copy of the engine and do not change.

## 6. Deliver

Send the MP4, and the storyboard when it helps. Tell the user in simple words:

- what the story is and what you chose yourself
- what you checked, and what you could not check. You cannot hear sound, so ask the user to listen
- which voices and music are used, and whether commercial use is allowed
- where the editable film is

For a 3D film, read [3d/README.md](../../../library/animation-studio/3d/README.md). That workflow is not built yet.
