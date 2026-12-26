# Sound library

Ten short interface sounds for product videos. They are WAV files: 44.1 kHz, 16-bit, stereo.

## Which sound to use

| File | Use it when | Do not use it for |
| --- | --- | --- |
| [tap.wav](tap.wav) | A link, row or small control is clicked | Main buttons: use Press |
| [press.wav](press.wav) | A button or keyboard shortcut is pressed | Typing |
| [type.wav](type.wav) | One letter is typed. Use one clip per letter | Shortcuts: use Press |
| [select.wav](select.wav) | A highlight or tab moves to another item | The final choice: use Check |
| [open.wav](open.wav) | A menu, window or palette opens | Scene changes |
| [navigate.wav](navigate.wav) | The video moves to another screen or scene | Small movements |
| [pop.wav](pop.wav) | A label, badge or tooltip appears | Large windows: use Open |
| [notify.wav](notify.wav) | A new message or notification arrives | The viewer's own action |
| [check.wav](check.wav) | A task is ticked or a choice is confirmed | Together with Success |
| [success.wav](success.wav) | The final result is ready, at most once per video | Small steps: use Check |

## Volume

`data-volume` is the setting on the audio clip. A value of 1 plays the file unchanged.

| Sound | Peak in the file | Target peak | `data-volume` | With voice-over |
| --- | --- | --- | --- | --- |
| Tap | -3.0 dB | -11 dB | 0.40 | 0.20 |
| Press | -3.1 dB | -9 dB | 0.51 | 0.25 |
| Type | -12.0 dB | -14 dB | 0.79 | 0.40 |
| Select | -6.3 dB | -14 dB | 0.41 | 0.21 |
| Open | -14.9 dB | -12 dB | 1.40 | 0.70 |
| Navigate | -13.5 dB | -13 dB | 1.06 | 0.53 |
| Pop | -6.6 dB | -13 dB | 0.48 | 0.24 |
| Notify | -3.7 dB | -11 dB | 0.43 | 0.22 |
| Check | -7.2 dB | -8 dB | 0.91 | 0.46 |
| Success | -5.5 dB | -8 dB | 0.75 | 0.38 |

Change repeated sounds by 1 to 3 dB each time, so they do not sound like a machine.

## Timing

- Start the sound on the first frame that shows the action.
- Every file starts with 5 ms of silence. Set `data-start` 0.005 s before that frame.
- Use at most 3 sounds per second. Typing does not count.
- Every file has 0.35 s of soft room sound at the end. For fast repeats, use a shorter `data-duration` and `data-fade-out="0.03"`.

Example for an action that is first visible at 0.9 s:

```html
<audio id="sfx-open" class="clip" src="assets/sounds/open.wav" data-start="0.895" data-duration="0.3" data-track-index="20" data-volume="1.4" data-fade-out="0.03" data-audio-group="sfx" preload="auto"></audio>
```

Copy a sound into the video project before you use it. Clips on the same `data-track-index` must not overlap.

## Acknowledgements

The sounds come from [beUI](https://beui.dev/sounds) ([source code](https://github.com/starc007/ui-components)) and have the MIT license, Copyright (c) 2026 Saurabh Chauhan. The full text is in [LICENSE](LICENSE). Keep this file when you share the sounds.

The original sound code was rendered to WAV with its default pitch and volume. All ten files were then made 14 dB louder by the same amount, so their balance did not change. The original code adds a little random variation. Each file is one fixed recording of it.
