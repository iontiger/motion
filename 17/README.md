# motion/17 · 한 장씩 넘겼어 · 피싱 피해 가족의 기록

A public-interest kinetic lyric video about a voice/messenger phishing case in the author's family, built from the author's own comic (panels 99–129) and song `audio/song.mp3` (「한 장씩 넘겼어」, 아울러 · made with Suno, 3:13).

Privacy: names, account numbers, phone numbers and the scammers' identities are left out. Panels 118, 127 and 128 are not used. The chat messages drawn on screen are generic examples, not the real ones.

## Timing

- 99.7 BPM, beat 0 at 0.27 s (kick on beats 0 & 2), in `js/lyrics.js` (`BPM`, `BEAT0`).
- `LYRICS` rows are `[section, line, [[word, t0, t1, [per-syllable times]], …]]`, timed offline per syllable (vocal separation + SenseVoice / Whisper ASR + a monotonic alignment over the onset envelope, then checked on the spectrogram).
- Each line is either a comic page (`k: 'page'`, a panel image or a drawn panel, with the line typed into the caption box) or a full scene (`k: 'big'`, choruses / bridge / outro, the line as big sticker letters). The plan is `PLAN` in `js/scenes.js`; the practical sticky notes are `NOTES`; the closing checklist is `CHECK` (from `END_T` = 177.2 s).

| Time | Section |
| --- | --- |
| 0:03 | Verse 1: the message that looked like a son, the calls, evidence, paperwork |
| 0:40 | Chorus 1: winter night, the refund that only half came back |
| 0:59 | Verse 2: 사건사고사실확인원, 2-month notice, 14 days, the arithmetic |
| 1:18 | Chorus 2 |
| 1:37 | Verse 3: the small-claims lawsuit (2026-09-10) and garnishment |
| 1:58 | Bridge: drawing the comic on a tablet; AI / deepfake voices |
| 2:16 | Final chorus at dawn: call your parents, pause before a link |
| 2:40 | Outro: closing the tablet, "안녕", the checklist and credits |

Guidance shown on screen (2026): 112 / the bank's call center for 지급정지 right away, 1332 (금융감독원) for 피해구제 상담, keep chats and call recordings (airplane mode, don't delete), 사건사고사실확인원 within 3 business days, 채권소멸 notice for 2 months then refund within 14 days.

## Tools

`tools/qa.mjs <out> <sec,…>` (contact sheets; `QS='?noaudio'`, `--full` for full frames), `tools/check.mjs <step>` (renders the whole timeline and reports exceptions), `tools/render-mp4.mjs out.mp4 30 f0 f1` (headless export by frame range), `tools/subset-font.py` (re-run after changing on-screen text; usage line at the top).
