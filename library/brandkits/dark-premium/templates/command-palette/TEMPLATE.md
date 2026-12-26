# Command palette template

A 6-second product video in the Dark Premium style. Two keys are pressed, a command palette opens, a search is typed, the highlight moves through the results and one task is marked as done.

![Last picture of the video](poster.webp)

| Setting | Value |
| --- | --- |
| Entry file | `index.html` |
| Format | 1920 x 1080, 30 FPS, 6 seconds, stereo sound |
| Engine | HyperFrames 0.9.7, the version in this repository |
| Internet | Not needed. All fonts, sounds and scripts are in this folder |

## Make your own version

Never edit this folder for one video. Copy it first. `.artifacts/` is ignored by Git, so a video project there is not published by accident.

Run these commands from the root of the repository. `npm ci` is needed only once.

```sh
npm ci
mkdir -p .artifacts
cp -r library/brandkits/dark-premium/templates/command-palette .artifacts/my-video
```

Then change `.artifacts/my-video/index.html`:

| Change | Where |
| --- | --- |
| Product color | The four `--accent` values in `:root`. [BRANDKIT.md](../../BRANDKIT.md#turn-a-product-color-into-the-accent-values) explains how to choose them |
| Title | `#title`, at most 7 words. Longer text needs a new size or position |
| Shortcut | `glyph-cmd` and `glyph-k` for the large keys, `chip-cmd` and `chip-k` for the small keys |
| Search text | The `#q-0` to `#q-4` letters and the `typed` list. Both need the same number of letters |
| Results | The `.row` elements: icon, label and key hint |
| Which results stay after the search | `start`, `found` and the list of rows that fade out at `filterAt` |
| Path of the highlight | The `moves` list: frame, from, to, arrow key |
| Final message | `#done-label` |

Every action starts on a fixed frame. When you move an action, move its sound too: `data-start` is the frame divided by 30, minus 0.005 s.

| Action | Frame | Sound |
| --- | --- | --- |
| ⌘ and K are pressed | 16 and 20 | Press |
| The palette opens | 27 | Open |
| "issue" is typed | 51, 54, 56, 59, 61 | Type |
| The highlight moves | 72, 82, 92, 103, 116 | Select |
| The task is marked as done | 129 | Check |

All movement stops at 4.8 seconds, so the last picture is still for 1.2 seconds. For a final version, use at least 1.5 seconds: make `data-duration` of `#root`, `#palette` and the backdrop longer.

For 9:16 or 1:1, make a new layout with the sizes and safe areas from the brand system. Cropping does not work.

## Check the project

```sh
node_modules/.bin/hyperframes check .artifacts/my-video
```

Fix every error before you render. This template has no errors, but some warnings are normal: three about nested timeline elements, and notes about small interface text, short reading times and an empty first frame. For social media, change the opening so that the first frame already shows something, because apps can use it as the thumbnail.

## Render the video

OpenMotion exports sound at 48 kHz. The second command keeps the picture unchanged and converts the sound to 44.1 kHz.

```sh
node_modules/.bin/hyperframes render .artifacts/my-video -o .artifacts/my-video.mp4 --fps 30 --quality delivery --sdr --strict --no-best-effort
ffmpeg -i .artifacts/my-video.mp4 -c:v copy -c:a aac -b:a 192k -ar 44100 -ac 2 -t 6 -movflags +faststart .artifacts/my-video-final.mp4
```

`-t 6` is the length in seconds. Change it when your video is longer or shorter.

If Chromium is not found, set `HYPERFRAMES_BROWSER_PATH` to an installed Chromium or Chrome.

## Edit it in Studio

Delete the hidden `.hyperframes` folder from your copy if it is there: the check and render commands create it, and Studio refuses a ZIP that contains it. Then compress the copied folder to a ZIP and choose **Import projects** in Studio. See [offline project sharing](../../../../../docs/project-archives.md#import-from-hyperframes). This folder is not listed in the Studio template library.

## Files and licenses

| File | License |
| --- | --- |
| `fonts/Geist-SemiBold.ttf` | SIL Open Font License 1.1, [text](licenses/Geist-OFL.txt) |
| `fonts/inter-400.ttf`, `fonts/inter-500.ttf` | SIL Open Font License 1.1, [text](licenses/Inter-OFL.txt) |
| `assets/gsap.min.js` (GSAP 3.15.0) | GSAP Standard "No Charge" License, [text](licenses/GSAP-LICENSE.txt). It does not allow use in a tool that competes with Webflow's visual animation builder |
| `assets/sounds/*.wav` | MIT, [text](licenses/beui-MIT.txt). The same files as in the [sound library](../../sounds/README.md) |
| `assets/grain.png` | Random noise, made for this project |
| `index.html`, `poster.webp` | Made for this project |

The palette layout, sizes and main easing curve follow the Command Palette component of [beUI](https://github.com/starc007/ui-components), MIT, Copyright (c) 2026 Saurabh Chauhan. They were rebuilt for a fixed timeline. No original component code is included. The names and texts in the video are examples.
