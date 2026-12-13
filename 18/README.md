# motion/18 · 2027 시장전망 · 셀사이드 vs 바이사이드

Kinetic typography on the one-page table 「주요 글로벌 셀사이드·바이사이드 2027 자산별 뷰 비교」 (작성 Grit): Goldman Sachs, Morgan Stanley, JP Morgan (sell side) and Fidelity, BlackRock (buy side) on ten assets, set to the instrumental `audio/song.mp3` (Flute Pulse, 2:44).

## Timing

Steady 103.14 BPM, beat 0 at 0.205 s (comb search over the onset envelope; the same track as motion16). `js/core.js` has `BPM`, `BEAT0`, `beatOf(t)`; every entrance in `js/scenes.js` is on a whole or half beat.

| Beats | Time | Section |
| --- | --- | --- |
| 0–32 | 0:00 | intro (no kick): 2027 · five houses · ten assets · 5 × 10 = 50 · legend |
| 32–160 | 0:19 | 01 주식 전체 · 02 미국 · 03 유럽 · 04 일본 · 05 한국 (24 beats) · 06 중국 · 07 미 국채 10년 · 08 달러 |
| 160–176 | 1:33 | breakdown: 함께 꼽은 변수 셋 |
| 176–208 | 1:43 | build: 09 금 (bars climb) · 10 원유 (price tags fall in the dip at 192–200) |
| 208–256 | 2:01 | peak: the full 10 × 5 table fills row by row, then consensus / split rows; hit on 252 = 주식 ▲ 금 ▲ 원유 ▼ |
| 256–281 | 2:29 | quiet tail: three takeaways, credits |

Each chapter = header (`ASSET[k].st` gives the five stances, `+ 0 - n`) + house strip + details. Stances are as written in the source (국채 긍정 = 금리 하락 쪽, 달러 긍정 = 강세).

## Tools

`tools/qa.mjs <out> <sec,…>` (contact sheets; `QS='?noaudio'`), `tools/render-mp4.mjs out.mp4 30 f0 f1`, `tools/subset-font.py <font dir>` (re-run after changing on-screen text).
