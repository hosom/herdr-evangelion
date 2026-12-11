# herdr × Evangelion UI

Three herdr themes that use the design tokens from [Evangelion UI](https://www.ff.bio/ui/evangelion) (MIT licensed).

| File | Look |
|---|---|
| `original.toml` | Amber live values, vermilion alarms, mint for nominal, on near-black |
| `modern.toml` | Zinc greys, muted-gold live data, red alarms |
| `mono.toml` | Zero-hue greys; red is kept only for blocked agents |

## Install
herdr has no separate theme files, so pick one file and merge its sections into
`~/.config/herdr/config.toml`. If you don't have a config yet, copy the file in:

    mkdir -p ~/.config/herdr && cp original.toml ~/.config/herdr/config.toml
    herdr server reload-config        # or prefix+shift+r

## What carries over from the web kit
- Colors: every `[theme.custom]` token, plus `ui.accent` for borders.
- Boxed panels: `pane_borders = "always"` and pane gaps.
- Readouts: a tab-bar strip of tag // host // clock. Change `text` in `tab_bar_right` to set the tag.
- State colors in the sidebar: blocked = alarm red, working = accent, done = nominal green.

Fonts and animation can't carry over, because the terminal draws the text. To get closer, set
your terminal font to **Share Tech Mono** (Original) or **Geist Mono** (Modern/Mono).

The extra tokens (`peach`, `teal`, `mauve`, `surface1`, `overlay0`) and the row/selection
backgrounds aren't in the source palette. I derived them to match it.

## Herdr desktop app
The desktop app doesn't read `config.toml`. It uses a layout, a mod that draws the
bar, sidebar, pane headers and footer, and JSON themes, all in `~/.config/herdr-app/`.

| Path | What it is |
|---|---|
| `desktop/layouts/evangelion.json` + `.svg` | The Evangelion window layout and its preview |
| `desktop/mods/evangelion/` | The mod that draws the layout's panels, plus its fonts (OFL, licenses included) |
| `desktop/themes/evangelion.json` | Original. Named like the layout, so Herdr offers it only with that layout |
| `desktop/themes/evangelion-modern.json` | Modern, available in any layout |
| `desktop/themes/evangelion-mono.json` | Mono, available in any layout. Terminal ANSI colors are greys too, so red stays reserved for blocked agents |

    cp -R desktop/layouts desktop/mods desktop/themes ~/.config/herdr-app/

Then choose the Evangelion layout, and switch between Original, Modern and Mono from
Herdr's theme menu. The layout and mod take every color from the active theme, so any
other theme recolors them too.

### Kit elements in the desktop layout
- **Emergency hex** (警告板 + 警報閃光): while an agent needs you, a red hexagon warning plate flashes in the top bar on the kit's 500 ms beat. Click it to jump to that agent.
- **Hex field** (六角場): a honeycomb in the sidebar, one hexagon per agent, coloured by state. Click a hexagon to jump to that agent.
- **Countdown** (活動限界): a League Gothic readout in each pane header of how long its agent has been working or waiting.
- **Meter and level bars** (計器, 水位柱): the footer's sync-ratio meter and one vertical level column per agent state.

### Sound effects
The kit's five Web Audio cues (click, select, confirm, alert, cut) are rendered to MP3 in
`desktop/mods/evangelion/sfx/` from the kit's exact recipes by `desktop/tools/synth-sfx.py`
(rebuild: `python3 desktop/tools/synth-sfx.py <out-dir>`, then encode each WAV to MP3 with ffmpeg).
They play on clicks, tab and space switches, and closes. Turn them off with the footer's **SFX** switch.

To use the confirm and alert cues for Herdr's own "done" and "needs you" alerts, add this to
`~/.config/herdr-app/settings.json`:

    "sounds": { "enabled": true, "done": "mods/evangelion/sfx/confirm.mp3", "blocked": "mods/evangelion/sfx/alert.mp3" }
