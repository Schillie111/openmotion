# Dark Premium

A complete brand system for professional SaaS product videos: colors, type, motion, sound and a finished example that you can reuse.

![Command palette example in the Dark Premium style](templates/command-palette/poster.webp)

## What is inside

| Part | What it gives you |
| --- | --- |
| [BRANDKIT.md](BRANDKIT.md) | All rules: colors, typography, spacing, interface parts, animation, sound and video formats |
| [tokens.css](tokens.css) | The same values, ready to copy into a video project |
| [sounds/](sounds/README.md) | 10 interface sounds, with advice on when to use each one and how loud |
| [templates/command-palette/](templates/command-palette/TEMPLATE.md) | A 6-second example project that you can copy and change |

## Use it with Claude Code

Open this repository in Claude Code and describe your video. The `dark-premium-video` skill in `.claude/skills/` tells Claude to read this brand system, choose the right sounds, follow the animation rules and use the right export settings. You can also start it yourself:

```text
/dark-premium-video Make a 10-second video about our new search feature.
```

Give this information for the best result:

- the name of the product and one sentence about what it does;
- the logo and one accent color;
- real screenshots, in double resolution if possible;
- where you will publish the video: 16:9, 9:16 or 1:1.

If you name another brand or style, Claude follows that instead.

## Use it by hand

1. Copy the [command palette template](templates/command-palette/TEMPLATE.md) to a new folder.
2. Change the texts, the accent color and the timing.
3. Check, render and play the video. The template guide has the commands.

## Use it for another product

Change the name, texts, logo, accent color, theme and screenshots. Keep the fonts, animation, sounds, neutral colors and layout rules. This way every product has its own look and the videos still belong together. [BRANDKIT.md](BRANDKIT.md#8-a-new-product) has the full list.

## Good to know

- This is a style for videos. It does not change the OpenMotion interface.
- The kit is not listed in the Brand Kit or template library in Studio.
- The dark 16:9 style is tested in a finished video. [What is tested](BRANDKIT.md#10-what-is-tested) lists the parts that still need a real test.
- This repository is public. Do not add private screenshots, customer data or unreleased product information. Keep video projects in `.artifacts/`, which Git ignores.

## Acknowledgements

- The sounds and the design of the command palette come from [beUI](https://github.com/starc007/ui-components), MIT, Copyright (c) 2026 Saurabh Chauhan. See the [license](sounds/LICENSE).
- Geist and Inter have the SIL Open Font License 1.1. GSAP has the GSAP Standard "No Charge" License.
- The [template guide](templates/command-palette/TEMPLATE.md#files-and-licenses) lists the license and origin of every file in the template.
