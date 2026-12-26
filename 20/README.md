# motion/20 · Octet Up

K-pop kinetic typography on the song `audio/song.mp3` (Octet Up; 아울러 · made with Suno, 2:58, about 98 BPM). Eight original vinyl-toy dancers, one colour each, dance on the kick while the lyrics fill the screen. When the drums drop out, time stops: bodies and confetti hang still (in the short stop-time bars the colour drains too), only the voice and the camera keep moving, and everything slams back on the downbeat.

## Files

- `js/lyrics.js`: sung syllables with onset times, tracked beats, and `KICK` / `CLAP` / `LEVEL` per 16th note, measured from the song.
- `js/core.js`: maths, beat clock, `BREAKS` (the drum-outs, in beats) and the clocks that stop in them (`danceB` for bodies, `worldB` for confetti), stretch-to-fit type, colours.
- `js/dancers.js`: camera, poses (`PO`), choreography (`SEQ`, in 16ths), formations (`FORM`), outfits (`MEM`), IK and drawing.
- `js/scenes.js`: the shot kinds: `stage`, `tiles`, `cut`, `ring`, `steps`, `fall`, `slant`; for the breaks `freeze`, `door`, `solo`, `air`; and `dance` for the two dance breaks.
- `js/plan.js`: the cut list. **Edit this to change a line**: `[start beat, scene, options, lyric line]`.

## Tools

`tools/qa.mjs <out> <sec,…>` (contact sheets; `QS='?noaudio'`, `--full` for full frames), `tools/check.mjs [step] [from] [to]` (renders the timeline, reports exceptions and frame cost), `tools/render-mp4.mjs out.mp4 60 [f0 f1]` (headless export), `tools/subset-font.py <srcdir>`.
