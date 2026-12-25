# motion/19 · Merry Christmas · S-Leader

Full-bleed kinetic typography on the song `audio/song.mp3` (S-Leader, Merry Christmas; 아울러 · made with Suno, 2:57). Nothing is drawn but letters: Bodoni outlines are blended between two weights, stretched to fill their cell and pushed through a map every frame, so words become rows, ribbons, a fan, rings, baubles, snowflakes and trees that fill the screen from edge to edge.

## Files

- `js/lyrics.js`: sung words with onset times and the tracked beats (the song speeds up from 103 to 107 BPM, so there is no fixed grid).
- `js/glyphs.js`: outlines, made by `tools/extract-glyphs.py`.
- `js/core.js`: maths, beats, glyph drawing (`word(text, map, options)`), palettes (`PAL`).
- `js/scenes.js`: the shot kinds: `flex` (elastic rows), `marq`, `fan`, `rings`, `roll` (year drums), `ribbon`, `grow`, `tree`, `flake`; row edges (`EDGE`), warps, lens, transitions.
- `js/plan.js`: how each line is cut into shots. **Edit this to change a line**: `[kind, palette, 'ROW / ROW', options]`; words must stay in sung order (the page throws if they do not match the lyrics).

## Tools

`tools/qa.mjs <out> <sec,…>` (contact sheets; `QS='?noaudio'`, `--full` for full frames), `tools/check.mjs [step] [from] [to]` (renders the timeline, reports exceptions and frame cost), `tools/render-mp4.mjs out.mp4 60 [f0 f1]` (headless export), `tools/subset-font.py`.
