# motion/15 · 다음 주 시장 대응 · 뉴스에 흔들리지 말고 묵직하게

Kinetic typography on the market note 「시장단상 _ 뉴스에 흔들리지 말고 묵직하게 유지」 (같이 걸을까. plainVanilla, 2026.11.14), set to the instrumental `audio/song.mp3` (Fusion Jazz Base, 아울러 · made with Suno, 3:14).

## Timing

The song runs at a steady 139.955 BPM; beat 0 is at 0.138 s (fitted offline to the onset envelope; kick on beats 1 & 3, snare on 2 & 4). `js/core.js` has `BPM`, `BEAT0`, `beatOf(t)`; every entrance in `js/scenes.js` is placed on a whole or half beat.

| Beats | Bars | Time | Section |
| --- | --- | --- | --- |
| 0–32 | 0–8 | 0:00 | intro: headlines shake, "뉴스에 흔들리지 말고 / 묵직하게 유지" |
| 32–96 | 8–24 | 0:14 | 01 중간선거 2주 성적표 (asset returns, no safe haven, step away from noise) |
| 96–160 | 24–40 | 0:41 | 02 대만 EWT vs 한국 EWY |
| 160–224 | 40–56 | 1:09 | 03 업종 순환, VIX |
| 224–304 | 56–76 | 1:36 | 04 다음 주 캘린더: 18일 07:00 NVIDIA call, 18–19일 Anthropic pricing/listing |
| 304–352 | 76–88 | 2:10 | 05 금리 (10Y line is traced by eye from the chart in the note) |
| 352–392 | 88–98 | 2:31 | 06 한국의 숙제 (10-year total return 570/340/250%) |
| 392–452 | 98–113 | 2:48 | checklist, the line again, credits |

Numbers come from the note's tables (2026.11.13, returns since the 11/3 close).

## Tools

`tools/qa.mjs <out> <sec,…>` (contact sheets; `QS='?noaudio'`), `tools/render-mp4.mjs out.mp4 30 f0 f1` (headless export by frame range), `tools/subset-font.py <font dir>` (re-run after changing on-screen text).
