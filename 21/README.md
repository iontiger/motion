# motion/21 · 헨델 미뉴에트 G단조

오선 두 가닥(위는 오른손, 아래는 왼손)이 비단 리본이 되어 18세기 무도회 미뉴에트의 순서대로 바닥에 길을 그립니다. 음표는 녹음에서 뽑은 시각과 높이에 찍힙니다.

- `js/notes.js`: 음표 [시작, 길이, MIDI, 세기]와 마디 첫 박. 음원은 첨부된 켐프 편곡 악보를 그대로 연주한 것이 아니라 자유로운 편곡이라, 악보가 아닌 녹음에서 채보한 값입니다.
- `js/core.js`: 구간 시각(`T`)과 색
- `js/dance.js`: 바닥 길(`FIG`)과 리본 모양
- `js/score.js`: 음표머리, 기둥, 빔, 덧줄, 임시표 조판
- `js/shots.js`: 카메라(마디 첫 박에서만 컷)
- `js/frame.js`: 한 프레임의 빛과 잉크
- `js/gl.js`: WebGL2 렌더러
- `js/type.js`: 화면의 글자. 새 글자를 넣으면 `tools/subset-font.py`를 다시 실행하세요.

`node tools/qa.mjs <폴더> <초,초,…>`로 장면 모음을, `node tools/render-mp4.mjs out.mp4 60`으로 MP4를 만듭니다.
