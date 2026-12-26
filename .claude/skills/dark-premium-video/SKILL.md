---
name: dark-premium-video
description: >-
  Apply the Dark Premium brand system to SaaS product videos: colors, fonts, motion, interface sounds, formats and export settings. Use whenever a product video, feature demo, launch clip, social cut or interface animation is created, changed, reviewed or exported, unless the user names another brand or style. Not for the OpenMotion interface or other repository development.
---

# Dark Premium video

All paths start at the root of the repository. The brand system is in `library/brandkits/dark-premium/`. Those files are the source of every value: read them, do not work from memory.

The user's current request wins over this skill. If the user names another brand, style, size or sound, follow the user.

## 1. Read the brand system

Read these files completely before you design or change anything:

1. [BRANDKIT.md](../../../library/brandkits/dark-premium/BRANDKIT.md): all rules.
2. [sounds/README.md](../../../library/brandkits/dark-premium/sounds/README.md): which sound, how loud, when.
3. [tokens.css](../../../library/brandkits/dark-premium/tokens.css): values to copy into the project.
4. [TEMPLATE.md](../../../library/brandkits/dark-premium/templates/command-palette/TEMPLATE.md): the example project and the render commands.

If a file is missing, stop and tell the user. Do not guess the values.

## 2. Collect the facts

You need the product name, the message, the logo, the accent color, the theme, real screenshots, the format and the length. Use what the user already gave you. Ask once for what is missing and would change the result. Never invent a logo, number, customer or claim. Say it clearly when you use example text.

## 3. Set up the project

- Work on a copy in `.artifacts/`, or in a new OpenMotion project. Never change the template or an existing video for a new request.
- Start from the command palette template when the video shows search, commands or a list. For another scene, copy the values from `tokens.css` and the fonts from the template.
- For the story, use the `openmotion-director` skill. For a technical edit or a Studio project, use `openmotion-production`. This skill decides the look, the motion, the sound and the export.

## 4. Design and animate

- Use only the colors, sizes, radius, shadows, durations and easing from the brand system.
- Set actions on whole frames at 30 FPS. Animations must give the same picture at the same time: no random values, no CSS transitions, no endless loops.
- Make a separate layout for each format and stay inside the safe area.

## 5. Choose the sounds

- List every visible action with its first visible frame. Choose the sound for each action from the table in `sounds/README.md`.
- Copy only the sounds you use into the project, together with their license.
- Set `data-start` 0.005 s before that frame and use the `data-volume` from the table. With a voice-over, use the lower values.
- No sound fits? Use no sound. Add other sounds or music only with a clear license for commercial use.

## 6. Export

- MP4, H.264, 30 FPS, stereo AAC at 44.1 kHz and 192 kbps, in the size of the chosen format.
- Use the commands from `TEMPLATE.md`. OpenMotion exports 48 kHz, so the conversion step is always needed.

## 7. Check the MP4 and report

Go through the list "Check before delivery" in `BRANDKIT.md` with the final MP4, not only with the preview. Measure the size, length, frame rate, audio format, peaks and the start of each sound. Look at still pictures of every scene and play the whole video.

Tell the user what you checked, what you could not check and which example texts you used. You cannot hear sound, so ask the user to listen.

## Limits

- Ask before you use paid generation or credits.
- This repository is public. Do not commit videos, screenshots, customer data or other private material unless the user asks for exactly that.
