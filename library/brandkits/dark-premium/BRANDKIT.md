# Dark Premium brand system

Version 1.0. Rules for SaaS product videos: a quiet dark stage, one accent color, fast starts and soft landings, and small sounds that follow the picture.

All sizes are for a video that is 1080 px high. All times are for 30 FPS. The same values are in [tokens.css](tokens.css). These rules cover authored videos only. The OpenMotion interface has its own [design system](../../../packages/design-system/README.md).

## 1. Colors

### Dark theme (default)

| Role | HEX | Contrast on background |
| --- | --- | --- |
| Primary background | `#0A0B0E` | |
| Secondary background: windows, cards | `#14161B` | |
| Raised surface: keys, chips | `#1D2027` | |
| Text | `#F4F6F8` | 18.2 |
| Calm text | `#A9B0BC` | 9.0 |
| Hint text | `#868E9B` | 6.0 |
| Accent, as a filled surface | `#3565F5` | 4.1 |
| Accent for text and lines | `#8FB0FF` | 9.2 |
| Success | `#4CC38A` | 8.9 |
| Warning | `#F5B04C` | 10.5 |
| Error | `#FF6B6B` | 7.1 |
| Solid border | `#2B2F38` | |

### Light theme

Use it only when the interface of the product is light.

| Role | HEX | Contrast on background |
| --- | --- | --- |
| Primary background | `#FFFFFF` | |
| Secondary background | `#F6F5F2` | |
| Raised surface | `#ECEAE5` | |
| Text | `#1F1E1C` | 16.7 |
| Calm text | `#5F5C57` | 6.7 |
| Hint text | `#736F69` | 5.0 |
| Accent, as a filled surface | `#3565F5` | 4.8 |
| Accent for text and lines | `#2B59E0` | 5.8 |
| Success | `#18794E` | 5.4 |
| Warning | `#8F5F00` | 5.5 |
| Error | `#C93A3A` | 5.1 |
| Solid border | `#E3E1DC` | |

### Rules

- Text needs a contrast of at least 4.5 with the surface behind it. In the light theme, do not put hint or error text on the raised surface: that is 4.2.
- On dark, never use `#3565F5` for text or thin lines. Use `#8FB0FF`. White text on a `#3565F5` button is fine (4.8).
- About 90% of the picture is background and neutral color, about 8% is text, and at most 2% is solid accent. Soft light and a transparent selection do not count.
- Use success, warning and error only for a real status.

### Gradients

- A gradient is only soft light on the background, in the accent color, from above.
- Use one light source per scene, with at most 32% opacity.
- Never put a gradient on interface parts, icons or text.
- Add 3 to 4% grain. It hides color steps in the MP4.
- The light theme has no gradient. Use `#F6F5F2` as the second surface.

## 2. Typography

Geist is for titles and Inter is for everything else. Use JetBrains Mono only for code. All three have the SIL Open Font License.

| Level | 16:9 | 9:16 | 1:1 | Font and weight | Letter spacing | Line height |
| --- | --- | --- | --- | --- | --- | --- |
| Hero | 144 px | 120 px | 104 px | Geist 600 | -4.5% | 1.02 |
| Title | 104 px | 96 px | 88 px | Geist 600 | -4% | 1.05 |
| Heading | 64 px | 72 px | 60 px | Geist 600 | -3% | 1.12 |
| Subtitle | 40 px | 44 px | 40 px | Inter 400 | -1.5% | 1.35 |
| Body | 30 px | 36 px | 32 px | Inter 400 | -0.5% | 1.45 |
| Interface label | 24 px | 32 px | 28 px | Inter 500 | 0% | 1.3 |

- A title has at most 7 words and 2 lines. In 9:16 it can have 3 lines.
- Use a capital letter only at the start of a sentence and for names.
- Important text is never smaller than the subtitle. Labels are only for interface details.
- Always load fonts from local files in the project. The template includes Geist 600, Inter 400 and Inter 500. Inter 600 for buttons is `library/skills/openmotion-design-remix/vendor/fonts/inter-e7a1aaf7eda9.ttf`.

## 3. Spacing and shape

Place everything on an 8 px grid.

| Part | Value |
| --- | --- |
| Radius: key | 12 px |
| Radius: button and row | 16 px |
| Radius: card | 24 px |
| Radius: window | 28 px |
| Radius: status label | Full pill |
| Radius inside another shape | Outer radius minus the gap between them |
| Border, dark | 1.5 px, white at 9% |
| Border, light | 1.5 px, `#1F1E1C` at 10% |
| Shadow, dark | `0 40px 90px -10px rgba(0, 0, 0, 0.7)` |
| Shadow, light | `0 24px 60px -12px rgba(31, 30, 28, 0.16)` |

- Light always comes from above.
- A border has the accent color only when the item is selected.

## 4. Icons and interface parts

- **Icons:** lines only, drawn on a 24 grid, stroke 1.7, round ends. Show them at 32, 44 or 72 px in one color.
- **Buttons:** 80 px high, text 28 px in Inter 600. Use one filled button per scene. The second button has only a border.
- **Cards:** secondary background, 36 px inner space. Never put a card inside a card.
- **Rows:** 72 px high, text 28 px. The selected row has white at 8%. The chosen row has the accent at 28% and an accent border.
- **Window:** secondary background, 28 px radius, border and shadow from the table above.
- **Useful parts:** command palette, task list, sortable list, notification, input field, chart and chat. Rebuild them with fixed timing. Start from the [command palette template](templates/command-palette/TEMPLATE.md).

## 5. Animation

### Speed

| Name | Frames | Seconds | Use |
| --- | --- | --- | --- |
| Tick | 3 | 0.10 | Color change, key press |
| Fast | 6 | 0.20 | Exit, small text |
| Standard | 10 | 0.33 | Selection, button, badge |
| Calm | 16 | 0.53 | Window, card, title |
| Scene | 26 | 0.87 | Scene change, camera |

### Easing

| Movement | GSAP | CSS |
| --- | --- | --- |
| Enter | `expo.out` | `cubic-bezier(0.16, 1, 0.3, 1)` |
| Scene change | `power3.inOut` | `cubic-bezier(0.76, 0, 0.24, 1)` |
| Exit | `power2.in` | `cubic-bezier(0.32, 0, 0.67, 0)` |
| Background and camera | `sine.inOut` | `cubic-bezier(0.37, 0, 0.63, 1)` |

### Interface actions

- **Click:** scale to 95% in 0.07 s, back in 0.33 s.
- **Selection:** the highlight glides to the next row in 0.33 s.
- **Window opens:** moves down 46 px and fades in, 0.53 s.
- **Lists:** 0.06 s between items, at most 6 items.
- **Typing:** 0.07 to 0.10 s per letter, not perfectly regular.
- **Success:** the check mark draws itself in 0.30 s.

### Scene changes

1. **Hand over (first choice):** one element grows or moves into the next scene, 0.87 s.
2. **Cut on action:** a hard cut on a click or key press.
3. **Soft change:** out in 0.20 s, in with 24 px movement in 0.53 s.

Use at most 2 kinds per video. Do not use spin, glitch or 3D transitions.

### Camera

- Calm: 100% to 103% over the whole scene. Emphasis: 100% to 108% in 0.87 s. Detail: at most 160%, with images in double resolution.
- End a push at 100% scale, so the last picture is sharp.
- Put `will-change: transform` on the camera layer. Without it, text can shake during a slow zoom.
- The camera and a large interface part never both move fast. The camera never rotates.

### Reading time and structure

- Text stays still for 0.8 s plus 0.25 s per word. A 4-word title stays for 1.8 s.
- A scene usually takes 2.5 to 4 s. The last picture or logo stays still for at least 1.5 s.
- A 15-second video: opening 2 s, problem 2.5 s, product in action 6.5 s, result 2 s, logo 2 s. For a longer video, add product scenes. Do not slow down existing scenes.

## 6. Sound

The [sound library](sounds/README.md) lists the 10 sounds, when to use each one and the volume settings.

- Every sound belongs to a visible action. Background and camera are silent.
- One action gets one sound.
- The sound starts on the first frame that shows the action. The difference is at most 1 frame.
- Without voice or music, sound peaks are between -14 and -8 dBFS.
- With a voice-over, all effects are 6 dB softer. The voice is always the loudest. Music is about 18 dB softer than the voice.
- A final mix with voice or music is about -14 LUFS, with peaks below -1 dBTP.
- Use other sounds or music only with a clear license for commercial use.

## 7. Video formats

| Format | Size | Use | Safe area |
| --- | --- | --- | --- |
| 16:9 | 1920 x 1080 | Website, YouTube | 120 px left and right, 80 px top and bottom |
| 9:16 | 1080 x 1920 | Social media | 220 px top, 380 px bottom, 64 px left, 140 px right |
| 1:1 | 1080 x 1080 | Square posts | 80 px on all sides |

- Make a new layout for each format. Never just crop the 16:9 video.
- 16:9: text next to or above the interface. 9:16: text above the interface. 1:1: one message per scene.
- Apps put buttons and text over 9:16 videos. The safe area is an estimate, so check it for each platform.

### Export settings

| Setting | Value |
| --- | --- |
| Video | MP4, H.264, 30 FPS, SDR |
| Audio | AAC, stereo, 44.1 kHz, 192 kbps |

OpenMotion exports sound at 48 kHz. The [template guide](templates/command-palette/TEMPLATE.md#render-the-video) has the tested commands, including the conversion to 44.1 kHz.

## 8. A new product

Fill in this profile. Never invent a logo, number, customer or claim.

```text
name:        Example product
promise:     one sentence of at most 7 words
logo_dark:   logo for a dark background
logo_light:  logo for a light background
accent:      #3565F5
theme:       dark
screenshots: folder with images in double resolution
sound:       default
```

| Changes per product | Always stays the same |
| --- | --- |
| Name and texts | Fonts and text sizes |
| Logo | Easing, speed and transitions |
| One accent color | Sounds and volume balance |
| Dark or light theme | Neutral colors, radius and shadows |
| Real screenshots | Structure and safe areas |

### Turn a product color into the accent values

1. `--accent` is the product color.
2. Dark theme: `--accent-text` is the product color, mixed with white in small steps until the contrast with `#14161B` is at least 6.
3. Light theme: `--accent-text` is the product color, mixed with `#0A0B0E` in small steps until the contrast with `#FFFFFF` is at least 4.5.
4. Text on a filled button is white if the contrast is at least 4.5. Otherwise it is `#0A0B0E`.

### Logo

- Show the logo large in the last scene, and at most once small before that.
- Keep free space around it of at least half the logo height.
- Let it only fade in or grow calmly. Never stretch, rotate or recolor it.
- Never copy the logo, font or exact palette of another brand.

## 9. Check before delivery

- [ ] All text has a contrast of at least 4.5 and stays inside the safe area.
- [ ] Still pictures of every scene are checked, and the whole video is played.
- [ ] Every sound starts within 1 frame of its action.
- [ ] No sound clips, and peaks are in the agreed range.
- [ ] Length, frame rate, size and audio format of the MP4 are correct.
- [ ] Fonts, sounds, music and images have a license for this use.

## 10. What is tested

- **Tested in a rendered video:** the dark theme, 16:9, the command palette, and the Press, Open, Type, Select and Check sounds.
- **Not tested in a full video yet:** the light theme, 9:16 and 1:1, the logo scene, the other five sounds, and mixes with voice or music. Treat these values as a starting point and check the result.
- **Missing:** a longer whoosh for large scene changes. Use Navigate or no sound until there is one with a clear license.
