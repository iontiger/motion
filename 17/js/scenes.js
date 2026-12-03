'use strict';
/* ============================================================
   SCENES — "한 장씩 넘겼어": the family's own comic, turned one page
   per sung line. Verses are comic pages (numbered narration box over a
   panel); choruses are full winter scenes with big sticker type; sticky
   notes on the right carry what to actually do about phishing.
   ============================================================ */

/* ---------------- lines & sections ---------------- */
const LN = LYRICS.map(([sec, txt, words], i) => {
  const first = words[0][1], last = words[words.length - 1][2];
  return { i, sec, txt, words, first, last };
});
LN.forEach((l, i) => { l.a = i ? l.first - 0.16 : 0; });
LN.forEach((l, i) => { const nx = LN[i + 1]; l.z = nx ? nx.a : DUR; });
const wt = (L, k) => L.words[Math.min(k, L.words.length - 1)][1];   // start of word k
const SECNAME = { 'Verse 1': '1절', 'Pre-Chorus': '프리코러스', Chorus: '후렴', 'Verse 2': '2절', 'Verse 3': '3절', Bridge: '브리지', 'Final Chorus': '마지막 후렴', Outro: '아웃트로' };
const END_T = 177.2;   // after the last "안녕": the closing checklist
const SECTS = [];
LN.forEach((l, i) => { if (!i || l.sec !== LN[i - 1].sec) SECTS.push({ t: i ? l.a - 0.3 : 0, name: SECNAME[l.sec] || l.sec, sec: l.sec, li: i }); });
SECTS.push({ t: END_T, name: '기억해 주세요', kind: 'sec' });
SECTS.push({ t: DUR, name: null, kind: 'end' });
SECTS.forEach((s) => (s.kind = s.kind || 'sec'));
let ENERGY = null, LAYOUTS = new Map();
const beatOf = (t) => (t - BEAT0) / SPB;
const beatPulse = (t, k = 7) => { const b = beatOf(t); return b < 0 ? 0 : Math.exp(-fract(b) * SPB * k); };
function curLine(t) { let k = 0; for (let i = 0; i < LN.length; i++) if (LN[i].a <= t) k = i; return k; }

/* ---------------- images: the user's own comic panels (art only, captions cropped) ---------------- */
const IMG = {};
const IMG_NAMES = [99, 100, 101, 102, 103, 104, 105, 106, 107, 108, 109, 110, 111, 112, 113, 114, 115, 116, 117, 119, 120, 121, 122, 123, 125, 126, 129].map((n) => 'p' + n);
function loadImages() {
  return Promise.all(IMG_NAMES.map((n) => new Promise((res) => { const im = new Image(); im.onload = () => { IMG[n] = im; res(); }; im.onerror = res; im.src = `img/${n}.jpg`; })));
}
// draw an image to cover the rect (x,y,w,h), keeping focus (fx,fy) in place, zoom z. returns a mapper (u,v)->[x,y]
function drawImgIn(name, x, y, w, h, fx = 0.5, fy = 0.5, z = 1) {
  const im = IMG[name];
  if (!im) { g.fillStyle = P.page3; g.fillRect(x, y, w, h); return (u, v) => [x + u * w, y + v * h]; }
  const s = Math.max(w / im.width, h / im.height) * z, iw = im.width * s, ih = im.height * s;
  const ix = clamp(x + w * fx - fx * iw, x + w - iw, x), iy = clamp(y + h * fy - fy * ih, y + h - ih, y);
  g.drawImage(im, ix, iy, iw, ih);
  return (u, v) => [ix + u * iw, iy + v * ih];
}

/* ---------------- the plan: one entry per sung line ----------------
   k: 'page' (narration box + panel) or 'big' (full scene + sticker lyric)
   img + foc [fx, fy, zoomFrom, zoomTo] | vec: drawn panel   ov: overlay on the panel
   big: scene name, slot/st: sticker placement & style, bg: night | dawn | desk           */
const PLAN = [
  // Verse 1 — a message that looked like a son
  { k: 'page', vec: 'cover' },
  { k: 'page', img: 'p120', foc: [0.3, 0.45, 1.0, 1.18], ov: 'sonTag' },
  { k: 'page', vec: 'chat' },
  { k: 'page', vec: 'meToo' },
  { k: 'page', img: 'p100', foc: [0.75, 0.5, 1.0, 1.08], ov: 'calls' },
  { k: 'page', vec: 'keep3' },
  { k: 'page', img: 'p101', foc: [0.55, 0.6, 1.02, 1.12] },
  { k: 'page', vec: 'paperStack' },
  // Pre-chorus — luck, and its weight
  { k: 'page', img: 'p102', foc: [0.35, 0.6, 1.0, 1.12], ov: 'airMark' },
  { k: 'page', vec: 'handOver' },
  { k: 'page', img: 'p104', foc: [0.62, 0.3, 1.0, 1.25] },
  { k: 'page', img: 'p106', foc: [0.45, 0.5, 1.0, 1.08], ov: 'giveUp' },
  // Chorus 1 — winter night
  { k: 'big', big: 'phoneBig', slot: 'B', st: 'pop', bg: 'night' },
  { k: 'big', big: 'house', slot: 'B', st: 'wave', bg: 'night' },
  { k: 'big', big: 'billsBack', slot: 'B', st: 'slide', bg: 'night' },
  { k: 'big', big: 'clockDocs', slot: 'B', st: 'drop', bg: 'night' },
  { k: 'big', big: 'flip', slot: 'B', st: 'label', bg: 'night', set: ['p107', 'p108', 'p109', 'p110', 'p111', 'p112', 'p113', 'p110'] },
  { k: 'big', big: 'panelBig', img: 'p107', foc: [0.5, 0.55, 1.0, 1.15], slot: 'T', st: 'pop', bg: 'night' },
  // Verse 2 — paperwork and arithmetic
  { k: 'page', img: 'p108', foc: [0.3, 0.6, 1.0, 1.1], ov: 'docs3' },
  { k: 'page', vec: 'timeline' },
  { k: 'page', img: 'p111', foc: [0.25, 0.4, 1.0, 1.12], ov: 'months' },
  { k: 'page', vec: 'numHeart' },
  { k: 'page', img: 'p112', foc: [0.3, 0.3, 1.0, 1.1], ov: 'fiveK' },
  { k: 'page', vec: 'calc' },
  { k: 'page', vec: 'siblings' },
  { k: 'page', img: 'p105', foc: [0.3, 0.55, 1.0, 1.1] },
  // Chorus 2
  { k: 'big', big: 'panelBig', img: 'p120', foc: [0.3, 0.42, 1.05, 1.35], slot: 'B', st: 'pop', bg: 'night', v: 2 },
  { k: 'big', big: 'house', slot: 'B', st: 'wave', bg: 'night', v: 2 },
  { k: 'big', big: 'panelBig', img: 'p110', foc: [0.35, 0.4, 1.0, 1.15], slot: 'B', st: 'slide', bg: 'night', v: 2 },
  { k: 'big', big: 'panelBig', img: 'p111', foc: [0.5, 0.5, 1.0, 1.12], slot: 'B', st: 'drop', bg: 'night', v: 2 },
  { k: 'big', big: 'flip', slot: 'B', st: 'label', bg: 'night', v: 2, set: ['p99', 'p100', 'p101', 'p102', 'p104', 'p107', 'p108', 'p113'] },
  { k: 'big', big: 'footprints', slot: 'T', st: 'pop', bg: 'night', v: 2 },
  // Verse 3 — the lawsuit
  { k: 'page', img: 'p114', foc: [0.3, 0.5, 1.0, 1.1] },
  { k: 'page', vec: 'verdict' },
  { k: 'page', vec: 'bigNumber' },
  { k: 'page', img: 'p115', foc: [0.5, 0.45, 1.0, 1.12] },
  { k: 'page', vec: 'garnish' },
  { k: 'page', vec: 'coins' },
  { k: 'page', img: 'p116', foc: [0.5, 0.5, 1.0, 1.06], ov: 'timeline116' },
  { k: 'page', img: 'p116', foc: [0.68, 0.75, 1.25, 1.4] },
  // Bridge — drawing it
  { k: 'big', big: 'tabletDraw', cap: true, bg: 'desk' },
  { k: 'big', big: 'tabletDraw', cap: true, bg: 'desk', v: 2 },
  { k: 'page', img: 'p121', foc: [0.4, 0.5, 1.0, 1.08], ov: 'aiSwap' },
  { k: 'page', img: 'p119', foc: [0.55, 0.5, 1.0, 1.1] },
  { k: 'page', img: 'p117', foc: [0.45, 0.55, 1.0, 1.12] },
  // Final chorus — dawn
  { k: 'big', big: 'phoneBig', slot: 'B', st: 'pop', bg: 'dawn', v: 3 },
  { k: 'big', big: 'winters', slot: 'B', st: 'wave', bg: 'dawn' },
  { k: 'big', big: 'panelBig', img: 'p123', foc: [0.72, 0.4, 1.0, 1.2], slot: 'B', st: 'slide', bg: 'dawn' },
  { k: 'big', big: 'houses', slot: 'B', st: 'pop', bg: 'dawn' },
  { k: 'page', vec: 'callMom' },
  { k: 'page', vec: 'linkStop' },
  { k: 'page', vec: 'mosaic' },
  { k: 'page', img: 'p129', foc: [0.5, 0.45, 1.0, 1.1] },
  // Outro
  { k: 'page', img: 'p126', foc: [0.5, 0.5, 1.0, 1.1] },
  { k: 'big', big: 'tabletClose', cap: true, bg: 'desk' },
  { k: 'big', big: 'bye', slot: 'C', st: 'stamp', bg: 'page' },
];

/* ---------------- sticky notes: what to do (shown beside the comic pages) ---------------- */
const NOTES = [
  { l0: 1, l1: 3, title: '가족 사칭 메시지', lines: ['“엄마, 폰 고장 났어”', '“이 번호로 연락해”', '→ 답장 전에 원래 번호로', '   직접 전화해 확인하세요'] },
  { l0: 4, l1: 11, title: '돈을 보냈다면, 바로', lines: ['☎ 112 또는 보낸 은행에', '   지급정지 요청', '☎ 1332 금융감독원', '   피해구제 상담'], hot: true },
  { l0: 5, l1: 11, title: '증거는 지키기', lines: ['링크·앱을 눌렀다면', '   비행기 모드나 전원 끄기', '문자·대화·통화 녹음은', '   지우지 말고 캡처'] },
  { l0: 18, l1: 25, title: '지급정지 후 3영업일 안에', lines: ['사건사고사실확인원', '   (경찰서에서 발급)', '피해구제신청서 · 신분증', '   → 은행에 제출'] },
  { l0: 19, l1: 25, title: '돌려받기까지', lines: ['금감원 채권소멸 공고 2개월', '→ 이의 없으면 14일 안에', '   환급금 결정', '※ 계좌에 남은 돈 안에서만'] },
  { l0: 34, l1: 39, title: '판결이 나와도', lines: ['상대에게 재산이 없으면', '   돌려받기 어려워요', '→ 그래서 예방과', '   빠른 지급정지가 먼저'] },
  { l0: 42, l1: 44, title: '더 정교해지는 수법', lines: ['유출된 개인정보', '+ AI 목소리·영상', '→ 아는 목소리여도 끊고', '   내가 다시 걸어 확인'] },
  { l0: 49, l1: 52, title: '오늘 할 일', lines: ['부모님께 안부 전화', '가족만 아는 확인 질문 정하기', '모르는 링크·앱 설치 요청은', '   누르지 않기'], hot: true },
];
NOTES.forEach((n) => { n.a = LN[n.l0].a + 0.05; n.z = LN[n.l1].z; });
const hasNote = (li) => NOTES.some((n) => li >= n.l0 && li <= n.l1);

/* ---------------- page card geometry ---------------- */
const CARD_W = 1240, PANEL_H = 640;
function cardGeo(li) {
  const cap = capLayout(li, CARD_W), ch = cap.h;
  const total = ch + PANEL_H;
  const cx = hasNote(li) ? 680 : 960;
  const x0 = cx - CARD_W / 2, y0 = Math.max(92, (H - total) / 2 + 14);
  return { cx, x0, y0, w: CARD_W, ch, ph: PANEL_H, total, py: y0 + ch };
}

/* ---------------- backgrounds ---------------- */
function bgPage(t) {
  fillAll(P.page);
  const gr = g.createRadialGradient(960, 480, 200, 960, 540, 1250);
  gr.addColorStop(0, 'rgba(255,255,255,0.35)'); gr.addColorStop(1, 'rgba(80,96,120,0.35)');
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  // faint vertical rain-lines like the comic's gloomy panels
  g.strokeStyle = 'rgba(70,86,110,0.10)'; g.lineWidth = 3;
  for (let i = 0; i < 40; i++) { const x = fract(rnd(i, 4) + t * 0.004) * W, y = rnd(i, 5) * H * 0.8; line(x, y, x, y + 80 + rnd(i, 6) * 160); }
}
function bgNight(t, v = 1) {
  const gr = g.createLinearGradient(0, 0, 0, H);
  if (v === 2) { gr.addColorStop(0, '#1A1830'); gr.addColorStop(1, '#3A2E55'); }
  else { gr.addColorStop(0, P.night); gr.addColorStop(1, P.night2); }
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  g.globalAlpha = 0.18; halftone('#FFFFFF', 0, 0, W, H, 34, 1.6); g.globalAlpha = 1;
  // snow drift at the bottom
  inked(() => { g.beginPath(); g.moveTo(-20, H + 20); for (let x = -20; x <= W + 20; x += 20) g.lineTo(x, 1000 - Math.sin(x / 260 + 1) * 22 - Math.sin(x / 90) * 6); g.lineTo(W + 20, H + 20); g.closePath(); }, '#E8EEF6', 6);
  snow(t, 110, 0.9);
}
function bgDawn(t) {
  const gr = g.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, '#2C3A6A'); gr.addColorStop(0.55, '#8C6FA8'); gr.addColorStop(1, '#F4B38A');
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  g.globalAlpha = 0.5; circle(1500, 980, 260, '#FFE2A8'); g.globalAlpha = 1;
  inked(() => { g.beginPath(); g.moveTo(-20, H + 20); for (let x = -20; x <= W + 20; x += 20) g.lineTo(x, 1010 - Math.sin(x / 300 + 2) * 20); g.lineTo(W + 20, H + 20); g.closePath(); }, '#F6EFEA', 6);
  snow(t, 50, 0.7, 11, 0.6);
}
function bgDesk(t) {
  fillAll('#2A2622');
  const gr = g.createRadialGradient(900, 420, 80, 960, 540, 1100);
  gr.addColorStop(0, 'rgba(255,214,150,0.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(0,0,0,0.25)'; for (let i = 0; i < 9; i++) g.fillRect(0, 120 + i * 120, W, 3);
}
function drawBg(kind, t, v) {
  if (kind === 'night') bgNight(t, v);
  else if (kind === 'dawn') bgDawn(t);
  else if (kind === 'desk') bgDesk(t);
  else bgPage(t);
}

/* ---------------- the page card ---------------- */
function drawCard(li, t, o = {}) {
  const L = LN[li], p = PLAN[li], G = cardGeo(li);
  const { x0, y0, w, ch, ph } = G, total = ch + ph;
  // frame + shadow
  g.fillStyle = 'rgba(29,30,36,0.55)'; g.fillRect(x0 + 18, y0 + 18, w, total);
  g.fillStyle = P.ink; g.fillRect(x0 - 7, y0 - 7, w + 14, total + 14);
  g.fillStyle = P.white; g.fillRect(x0, y0, w, total);
  // panel
  g.save(); g.beginPath(); g.rect(x0, y0 + ch, w, ph); g.clip();
  const lt = t - L.a, dur = Math.max(0.5, L.z - L.a), kp = clamp(lt / dur);
  if (p.img) {
    const f = p.foc || [0.5, 0.5, 1, 1.08];
    const map = drawImgIn(p.img, x0, y0 + ch, w, ph, f[0], f[1], lerp(f[2], f[3], Ease.inOutSine(kp)));
    if (p.ov && OV[p.ov]) OV[p.ov](t, L, map, G);
  } else if (p.vec && VEC[p.vec]) {
    g.save(); g.translate(x0, y0 + ch); VEC[p.vec](t, L, w, ph, lt); g.restore();
  }
  g.restore();
  g.strokeStyle = P.ink; g.lineWidth = 7; line(x0, y0 + ch, x0 + w, y0 + ch);
  // narration box text
  drawCaptionText(li, t, x0, y0, w, o);
}
// the back of a page while it turns over
function drawCardBack(li) {
  const { x0, y0, w, total } = cardGeo(li);
  g.fillStyle = P.ink; g.fillRect(x0 - 7, y0 - 7, w + 14, total + 14);
  g.fillStyle = '#F1F3F6'; g.fillRect(x0, y0, w, total);
  g.globalAlpha = 0.08; g.fillStyle = P.ink; for (let i = 0; i < 9; i++) g.fillRect(x0 + 60, y0 + 60 + i * 80, w - 120 - (i % 3) * 120, 18); g.globalAlpha = 1;
}
// turn page li over its left edge; p 0..1
function flipCard(li, t, p) {
  const G = cardGeo(li), ang = Ease.inOutCubic(p) * Math.PI, sx = Math.cos(ang);
  const cy = G.y0 + G.total / 2;
  g.save(); g.translate(G.x0, cy);
  g.transform(sx, -Math.sin(ang) * 0.16, 0, 1, 0, 0);
  g.translate(-G.x0, -cy);
  if (sx > 0) { drawCard(li, t); g.fillStyle = `rgba(20,24,36,${Math.sin(ang) * 0.45})`; g.fillRect(G.x0, G.y0, G.w, G.total); }
  else drawCardBack(li);
  g.restore();
}

/* ---------------- overlays on the user's panels ---------------- */
const OV = {
  // "아들" — the name on the screen, tagged
  sonTag(t, L, map) {
    const [x, y] = map(0.3, 0.32), p = clamp((t - wt(L, 2) + 0.05) / 0.35);
    markCircle(x, y, 210, 120, p, P.red, 11);
    if (p > 0.6) { stamp('아들?', x + 270, y - 120, 64, -0.12, P.red, (t - wt(L, 2) - 0.2) / 0.3); }
    const q = clamp((t - wt(L, 4)) / 0.3);
    if (q > 0) { g.save(); g.translate(map(0.75, 0.2)[0], map(0.75, 0.2)[1]); g.rotate(0.06); g.scale(Ease.outBack(q, 2), Ease.outBack(q, 2)); inked(pRR(-170, -44, 340, 88, 16), P.yellow, 6); text('사칭 메시지', 0, 2, { size: 46, f: 'disp', color: P.ink }); g.restore(); }
  },
  // ring each line of the checklist as it is sung: 은행 · 금감원 · 경찰
  calls(t, L, map, G) {
    const rows = [[0, '은행 콜센터'], [1, '☎ 1332 금감원'], [2, '☎ 112 경찰']];
    rows.forEach(([k, lab], j) => {
      const p = clamp((t - wt(L, k) + 0.05) / 0.3);
      if (p <= 0) return;
      const x = G.x0 + G.w * (0.2 + j * 0.3), y = G.py + G.ph - 78;
      g.save(); g.translate(x, y); g.rotate(Math.sin(t * 34 + j) * 0.12 * (1 - clamp((t - wt(L, k)) / 1.2)));
      g.scale(Ease.outBack(p, 2.4), Ease.outBack(p, 2.4));
      hardShadow(() => { g.beginPath(); g.roundRect(-165, -48, 330, 96, 48); g.fill(); }, 8, 8);
      inked(pRR(-165, -48, 330, 96, 48), [P.blue, P.mint, P.navy][j], 6);
      text(lab, 0, 2, { size: 40, w: 900, color: P.white });
      g.restore();
    });
  },
  airMark(t, L, map) {
    const [x, y] = map(0.6, 0.22), p = clamp((t - wt(L, 1)) / 0.35);
    markCircle(x, y, 120, 110, p, P.red, 10);
  },
  giveUp(t, L, map, G) {
    const p = clamp((t - wt(L, 1)) / 0.35);
    if (p <= 0) return;
    g.save(); g.translate(G.x0 + G.w - 330, G.py + G.ph - 90); g.rotate(-0.03); g.scale(Ease.outBack(p, 2), Ease.outBack(p, 2));
    hardShadow(() => { g.beginPath(); g.roundRect(-300, -60, 600, 120, 18); g.fill(); }, 8, 8);
    inked(pRR(-300, -60, 600, 120, 18), P.white, 6);
    text('많은 피해자가', 0, -22, { size: 34, w: 800, color: P.ink });
    text('신고 단계에서 포기합니다', 0, 24, { size: 38, w: 900, color: P.red });
    g.restore();
  },
  docs3(t, L, map, G) {
    const items = [['사건사고사실확인원', 1, '경찰서'], ['피해구제신청서', 2, '은행'], ['신분증 사본', 3, '']];
    items.forEach(([name, k, sub], j) => {
      const p = clamp((t - wt(L, k) + 0.06) / 0.35);
      if (p <= 0) return;
      const x = G.x0 + G.w - 250 - (2 - j) * 34, y = G.py + 150 + j * 150;
      doc(x, y - (1 - Ease.outBack(p, 1.8)) * 200, 400, 210, name, (j - 1) * 0.06, { ts: 34, lines: 4, s: lerp(0.6, 1, Ease.outBack(p, 2)) });
    });
  },
  months(t, L, map, G) {
    const labels = ['1개월', '2개월', '3개월'];
    labels.forEach((lab, j) => {
      const at = wt(L, 2) + j * 0.24, p = clamp((t - at) / 0.3);
      if (p <= 0) return;
      calendar(G.x0 + G.w - 220 - j * 40, G.py + 210 + j * 28, Ease.outBack(p, 2) * 1.1, lab, '', { rot: 0.08 - j * 0.06, size: 60 });
    });
  },
  fiveK(t, L, map, G) {
    const p = clamp((t - wt(L, 0)) / 0.3), q = clamp((t - wt(L, 2)) / 0.3);
    if (p > 0) stamp('피해 5,000만 원', G.x0 + 330, G.py + G.ph - 110, 56, -0.06, P.red, p);
    if (q > 0) { g.save(); g.translate(G.x0 + G.w - 300, G.py + 120); g.scale(Ease.outBack(q, 2), Ease.outBack(q, 2)); inked(pRR(-230, -46, 460, 92, 46), P.green, 6); text('↩ 일부 회수', 0, 2, { size: 46, f: 'disp', color: P.white }); g.restore(); }
  },
  timeline116(t, L, map, G) {
    const p = clamp((t - wt(L, 3)) / 0.5);
    if (p <= 0) return;
    g.save(); g.translate(G.x0 + 40, G.py + 40);
    inked(pRR(0, 0, 460, 70, 35), P.navy, 5);
    text('약 3년 · 2023 → 2026', 230, 37, { size: 36, w: 900, color: P.white, alpha: p });
    g.restore();
  },
  // "더 정교한 목소리": the panel turns into the AI / deepfake one
  aiSwap(t, L, map, G) {
    const p = clamp((t - wt(L, 3) + 0.05) / 0.4);
    if (p <= 0) return;
    g.save(); g.beginPath(); g.rect(G.x0 + G.w * (1 - Ease.outCubic(p)), G.py, G.w, G.ph); g.clip();
    drawImgIn('p122', G.x0, G.py, G.w, G.ph, 0.55, 0.45, lerp(1.0, 1.1, clamp((t - wt(L, 3)) / 2)));
    g.restore();
    if (p < 1) { g.fillStyle = P.yellow; g.fillRect(G.x0 + G.w * (1 - Ease.outCubic(p)) - 8, G.py, 16, G.ph); }
  },
};

/* ---------------- drawn panels (local coords: 0..w × 0..h) ---------------- */
const VEC = {
  cover(t, L, w, h, lt) {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#22305A'); gr.addColorStop(1, '#5B6D96');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.save(); g.scale(w / W, h / H * 1.0); snow(t, 70, 0.9); g.restore();
    inked(() => { g.beginPath(); g.moveTo(-10, h + 10); for (let x = -10; x <= w + 10; x += 20) g.lineTo(x, h - 70 - Math.sin(x / 200) * 16); g.lineTo(w + 10, h + 10); g.closePath(); }, '#EEF2F8', 6);
    house(250, h - 60, 0.95, { lit: 0.6 + 0.4 * Math.sin(t * 2) ** 2 });
    const p = Ease.outBack(clamp(t / 0.6), 1.6);
    g.save(); g.translate(700, 230); g.rotate(-0.03); g.scale(p, p);
    stickText('한 장씩 넘겼어', 0, 0, 118, P.white);
    g.restore();
    const q = clamp((t - 0.5) / 0.4);
    g.globalAlpha = q;
    g.save(); g.translate(700, 350); inked(pRR(-330, -34, 660, 68, 34), P.yellow, 5); text('피싱 피해, 한 가족의 기록', 0, 2, { size: 38, w: 900, color: P.ink }); g.restore();
    text('실제 이야기 · 이름과 개인정보는 싣지 않았습니다', 700, 425, { size: 26, w: 700, color: '#E3E9F5' });
    g.globalAlpha = 1;
    // a calendar whose date is smudged: "기억은 날짜를 놓쳤고"
    const c = clamp((t - wt(L, 2) + 0.1) / 0.4);
    if (c > 0) {
      calendar(1085, 500 - (1 - Ease.outBack(c, 1.8)) * 60, 0.8, '', '초겨울', { rot: 0.07, top: P.navy });
      g.save(); g.translate(1085, 522); g.rotate(0.07); g.scale(0.8, 0.8);
      for (let k = 0; k < 5; k++) { g.fillStyle = `rgba(80,90,110,${0.28})`; g.beginPath(); g.ellipse(-40 + k * 20 + Math.sin(t * 3 + k) * 4, Math.cos(k) * 10, 40, 26, 0, 0, TAU); g.fill(); }
      text('?', 0, 0, { size: 90, f: 'disp', color: P.ink, alpha: clamp((t - wt(L, 3)) / 0.3) });
      g.restore();
    }
  },
  chat(t, L, w, h, lt) {
    fillAll('#D9E2EC');
    g.globalAlpha = 0.5; halftone('#BFCBD8', 0, 0, w, h, 28, 4); g.globalAlpha = 1;
    const msgs = [
      { text: '엄마 나야', a: (t - L.a - 0.1) / 0.3 },
      { text: '폰 액정이 깨져서\n이 번호로 연락해', a: (t - wt(L, 1)) / 0.3 },
      { text: '급한데 인증 하나만\n대신 해 줄 수 있어?', a: (t - wt(L, 2)) / 0.3 },
    ];
    phone(w * 0.33, h * 0.56, 0.86, -0.05, (fw, fh) => chatScreen(fw, fh, '아들', msgs, t, { typing: t > wt(L, 2) + 0.4 }));
    // "the tone is so familiar"
    const p = clamp((t - wt(L, 2)) / 0.35);
    if (p > 0) { g.save(); g.translate(w * 0.74, h * 0.38); g.rotate(0.04); g.scale(Ease.outBack(p, 2), Ease.outBack(p, 2)); bubble(0, 0, 440, 170, -200, 140); text('평소 말투랑', 0, -28, { size: 46, f: 'jua', color: P.ink }); text('똑같았다', 0, 32, { size: 54, f: 'jua', color: P.red }); g.restore(); }
    g.save(); g.translate(w * 0.33, 70); inked(pRR(-80, -24, 160, 48, 24), P.ink, 0); text('예시 화면', 0, 2, { size: 26, w: 800, color: P.white }); g.restore();
  },
  meToo(t, L, w, h, lt) {
    fillAll('#E7ECF2');
    const alarm = clamp((t - 17.1) / 0.3);
    if (alarm > 0) { g.fillStyle = `rgba(224,71,60,${0.18 * alarm * (0.7 + 0.3 * Math.sin(t * 9))})`; g.fillRect(0, 0, w, h); }
    burst(w * 0.36, h * 0.5, 230, 900, 34, t * 0.4, 'rgba(29,30,36,0.08)', 4);
    bear(w * 0.36, h + 40, 1.45, { face: t > wt(L, 1) ? 'scared' : 'calm', arms: [0.5, 2.1 + Math.sin(t * 7) * 0.05], blink: fract(t * 0.5) < 0.05 ? 1 : 0 });
    phone(w * 0.36 + 160, h * 0.53, 0.36, 0.25, (fw, fh) => chatScreen(fw, fh, '아들', [{ text: '응 알았어', me: true, a: (t - wt(L, 1)) / 0.3 }], t));
    // "나라도" — would I have replied?
    const q = clamp((t - wt(L, 0)) / 0.3);
    if (q > 0) { g.save(); g.translate(w * 0.76, h * 0.3); g.scale(Ease.outBack(q, 2), Ease.outBack(q, 2)); thoughtCloud(0, 0, 420, 230, -230, 180, P.white); text('나였어도…', 0, -10, { size: 60, f: 'jua', color: P.ink }); g.restore(); }
    // the moment it went through
    if (alarm > 0) {
      g.save(); g.translate(w * 0.74, h * 0.7 - (1 - Ease.outBack(alarm, 1.6)) * 200);
      hardShadow(() => { g.beginPath(); g.roundRect(-250, -70, 500, 140, 24); g.fill(); }, 10, 10);
      inked(pRR(-250, -70, 500, 140, 24), P.white, 6);
      inked(pCircle(-185, 0, 38), P.red, 5); text('!', -185, 3, { size: 52, f: 'disp', color: P.white });
      text('이체가 완료되었습니다', 40, -18, { size: 34, w: 900, color: P.ink });
      text('되돌릴 수 없는 순간', 40, 26, { size: 28, w: 700, color: P.red });
      g.restore();
    }
  },
  keep3(t, L, w, h, lt) {
    fillAll('#E9EEF4');
    const cols = [[w * 0.18, '비행기 모드', 0], [w * 0.5, '지워진 앱', 2], [w * 0.82, '남은 기록', 4]];
    cols.forEach(([x, lab, k], j) => {
      const p = clamp((t - wt(L, k) + 0.05) / 0.35);
      inked(pRR(x - 175, 70, 350, h - 140, 26), j === 1 ? '#F6E3E1' : P.white, 6);
      text(lab, x, h - 120, { size: 44, f: 'disp', color: j === 1 ? P.red : P.ink, alpha: 0.35 + 0.65 * clamp(p * 2) });
      if (j === 0) airToggle(x, h * 0.42, 0.95, clamp((t - wt(L, 1)) / 0.3));
      if (j === 1) {
        // the app slides into the bin, crossed out
        const fall = clamp((t - wt(L, 2)) / 0.5);
        inked(() => { g.beginPath(); g.moveTo(x - 80, h * 0.4); g.lineTo(x + 80, h * 0.4); g.lineTo(x + 64, h * 0.62); g.lineTo(x - 64, h * 0.62); g.closePath(); }, '#9AA3AF', 6);
        inked(pRR(x - 96, h * 0.36, 192, 26, 8), '#B7BEC8', 5);
        if (fall < 1) { g.save(); g.translate(x, lerp(h * 0.18, h * 0.42, Ease.inQuad(fall))); g.rotate(fall * 0.8); inked(pRR(-46, -46, 92, 92, 22), P.red, 5); text('앱', 0, 2, { size: 40, f: 'disp', color: P.white }); g.restore(); }
        redX(x, h * 0.3, 70, clamp((t - wt(L, 3)) / 0.3), 16);
      }
      if (j === 2) {
        const items = [['📞 통화 녹음', 0], ['💬 대화 캡처', 1], ['🧾 이체 내역', 2]];
        items.forEach(([s, m]) => {
          const q = clamp((t - wt(L, 4) - m * 0.16) / 0.3);
          if (q <= 0) return;
          g.save(); g.translate(x, h * 0.22 + m * 92); g.scale(Ease.outBack(q, 2), Ease.outBack(q, 2));
          inked(pRR(-140, -34, 280, 68, 14), P.note, 5); text(s.replace(/^\S+ /, ''), 10, 2, { size: 32, w: 800, color: P.ink });
          g.restore();
        });
      }
    });
  },
  paperStack(t, L, w, h, lt) {
    // warm stuffy police-station desk, papers landing one per syllable
    fillAll('#EADCC6');
    g.fillStyle = 'rgba(255,170,90,0.12)'; g.fillRect(0, 0, w, h);
    inked(() => { g.beginPath(); g.rect(-10, h * 0.58, w + 20, h); }, P.desk, 6);
    const labels = ['진술서', '통화 녹음', '대화 캡처', '이체 내역', '신분증', '계좌 내역', '확인서', '메모', '사진', '서류'];
    const ts = [];
    L.words.forEach((wd) => wd[3].forEach((x) => ts.push(x)));
    const base = 6;
    for (let k = 0; k < base; k++) doc(w * 0.5 + Math.sin(k * 2.1) * 14, h * 0.66 - k * 9, 440, 290, '', Math.sin(k * 1.3) * 0.04, { lines: 0, fill: '#F7F7F2' });
    ts.forEach((tt, k) => {
      const p = clamp((t - tt + 0.05) / 0.28);
      if (p <= 0) return;
      const y = h * 0.66 - (base + k) * 9 - (1 - Ease.outCubic(p)) * 420, rot = (rnd(k, 3) - 0.5) * 0.18 + (1 - p) * 0.4;
      doc(w * 0.5 + (rnd(k, 5) - 0.5) * 60, y, 440, 290, labels[k % labels.length], rot, { ts: 36, lines: 5 });
    });
    // heat waves: "더운 경찰서"
    g.strokeStyle = 'rgba(200,110,60,0.35)'; g.lineWidth = 5;
    for (let k = 0; k < 3; k++) { g.beginPath(); for (let y = 0; y < 140; y += 10) g.lineTo(150 + k * 40 + Math.sin(y / 18 + t * 4 + k) * 8, 220 - y); g.stroke(); }
  },
  handOver(t, L, w, h, lt) {
    fillAll('#E3E9F0');
    phone(w * 0.2, h * 0.52, 0.66, -0.08, (fw, fh) => chatScreen(fw, fh, '아들', [{ text: '엄마 나야', a: 1 }, { text: '폰 액정이 깨져서\n이 번호로 연락해', a: 1 }, { text: '인증번호 알려줘', a: 1 }], t));
    // manila folder held out on the right
    g.save(); g.translate(w * 0.76, h * 0.55);
    inked(() => { g.beginPath(); g.moveTo(-230, -150); g.lineTo(-90, -150); g.lineTo(-60, -180); g.lineTo(230, -180); g.lineTo(230, 170); g.lineTo(-230, 170); g.closePath(); }, '#E8C27A', LW);
    text('증거 자료', 0, 120, { size: 52, f: 'disp', color: P.brown2 });
    g.restore();
    const items = ['통화 녹음', '대화 캡처', '이체 내역'];
    items.forEach((s, j) => {
      const at = wt(L, j + 1), p = clamp((t - at + 0.05) / 0.45);
      if (p <= 0) return;
      const e = Ease.inOutCubic(p), x = lerp(w * 0.28, w * 0.74 + (j - 1) * 30, e), y = lerp(h * 0.4, h * 0.42 + j * 26, e) - Math.sin(e * Math.PI) * 140;
      doc(x, y, 300, 190, s, (j - 1) * 0.08 + (1 - e) * 0.5, { ts: 36, lines: 3 });
    });
    const ok = clamp((t - wt(L, 4)) / 0.3);
    if (ok > 0) stamp('보존 완료', w * 0.76, h * 0.2, 54, -0.1, P.green2, ok);
  },
  timeline(t, L, w, h, lt) {
    fillAll(P.white);
    g.globalAlpha = 0.6; halftone('#E3E9EF', 0, 0, w, h, 28, 4); g.globalAlpha = 1;
    const y = h * 0.5, x0 = 90, x1 = w - 90;
    const stops = [[x0, '지급정지', P.navy, -1], [w * 0.36, '채권소멸 공고', P.red, 0], [w * 0.7, '환급금 결정', P.green2, 4], [x1, '입금', P.blue, 5]];
    g.strokeStyle = P.ink; g.lineWidth = 12; g.lineCap = 'round'; line(x0, y, x1, y);
    // two months bar fills on "두 달의 공고"
    const f1 = clamp((t - wt(L, 0)) / (wt(L, 3) - wt(L, 0)));
    g.strokeStyle = P.red; g.lineWidth = 34; g.lineCap = 'butt'; line(w * 0.36, y, lerp(w * 0.36, w * 0.62, Ease.outCubic(f1)), y);
    if (f1 > 0) text('2개월', w * 0.49, y - 70, { size: 54, f: 'disp', color: P.red, alpha: clamp(f1 * 3) });
    // fourteen ticks on "열나흘"
    const f2 = clamp((t - wt(L, 4)) / 0.7);
    for (let k = 0; k < 14; k++) if (f2 * 14 > k) { g.fillStyle = P.green2; g.fillRect(w * 0.62 + k * 13.5, y - 22, 8, 44); }
    if (f2 > 0) text('14일 이내', w * 0.71, y - 70, { size: 46, f: 'disp', color: P.green2, alpha: clamp(f2 * 3) });
    stops.forEach(([x, lab, col, k], j) => {
      const p = k < 0 ? 1 : clamp((t - wt(L, Math.max(0, k)) + 0.1) / 0.3);
      inked(pCircle(x, y, 28 * Ease.outBack(clamp(p + 0.2), 2)), col, 6);
      text(lab, x, y + 84, { size: 38, w: 900, color: P.ink, alpha: clamp(p + 0.3) });
    });
    text('이의 제기가 없으면', w * 0.49, y + 150, { size: 30, w: 700, color: P.grey2 });
  },
  numHeart(t, L, w, h, lt) {
    fillAll('#EEF1F5');
    const p = clamp((t - wt(L, 0)) / 0.35), q = clamp((t - wt(L, 2)) / 0.35);
    g.save(); g.translate(w * 0.28, h * 0.5); g.scale(Ease.outBack(p, 2), Ease.outBack(p, 2));
    doc(0, 0, 420, 460, '정산', -0.04, { lines: 0, body: () => {
      const rows = [['피해', '5,000'], ['회수', '2,700'], ['남은', '2,300']];
      rows.forEach(([a, b], k) => { text(a, -150, -110 + k * 92, { size: 38, w: 800, align: 'left', color: P.ink }); numText(b, 160, -98 + k * 92, { size: 46, w: 900, align: 'right', color: k === 2 ? P.red : P.ink }); });
      g.strokeStyle = P.ink; g.lineWidth = 4; line(-160, 100, 160, 100);
    } });
    check(-190, -215, 1.0, clamp((t - wt(L, 1)) / 0.4));
    g.restore();
    text('=', w * 0.5, h * 0.5, { size: 120, f: 'disp', color: P.grey2, alpha: p });
    if (q > 0) {
      g.save(); g.translate(w * 0.74, h * 0.47 + Math.sin(t * 2) * 6); g.scale(Ease.outBack(q, 2), Ease.outBack(q, 2));
      heart(0, 0, 3.2, '#C9CED6');
      g.strokeStyle = P.ink; g.lineWidth = 7; g.beginPath(); g.moveTo(-6, -70); g.lineTo(14, -20); g.lineTo(-10, 20); g.lineTo(8, 70); g.stroke();
      g.restore();
      text('그대로', w * 0.74, h * 0.84, { size: 54, f: 'disp', color: P.ink, alpha: clamp((t - wt(L, 3)) / 0.3) });
    }
  },
  calc(t, L, w, h, lt) {
    fillAll('#E6EBF1');
    let disp = '0', press = null;
    const ks = [[wt(L, 0), '5000', '5'], [wt(L, 1), '5000−2700', '−'], [wt(L, 3), '2,300', '=']];
    for (const [tt, d, k] of ks) if (t >= tt) { disp = d; press = t - tt < 0.18 ? k : null; }
    calculator(w * 0.3, h * 0.52, 1.18, disp, { press, rot: -0.04 });
    const rows = [['피해', '약 5,000만 원', P.ink, 0], ['회수', '약 2,700만 원', P.green2, 1], ['남은 피해', '약 2,300만 원', P.red, 3]];
    rows.forEach(([a, b, col, k], j) => {
      const p = clamp((t - wt(L, k) + 0.05) / 0.3);
      if (p <= 0) return;
      g.save(); g.translate(w * 0.7, h * 0.24 + j * 150); g.scale(Ease.outBack(p, 2), Ease.outBack(p, 2));
      inked(pRR(-300, -56, 600, 112, 20), j === 2 ? '#FBE3E0' : P.white, 6);
      text(a, -270, 2, { size: 38, w: 800, align: 'left', color: P.ink });
      text(b, 270, 2, { size: 46, f: 'disp', align: 'right', color: col });
      g.restore();
    });
  },
  siblings(t, L, w, h, lt) {
    fillAll('#2C3448');
    const glow = g.createRadialGradient(w * 0.5, h * 0.9, 40, w * 0.5, h * 0.7, 700); glow.addColorStop(0, 'rgba(160,220,255,0.55)'); glow.addColorStop(1, 'rgba(160,220,255,0)');
    g.fillStyle = glow; g.fillRect(0, 0, w, h);
    bear(w * 0.36, h - 20, 1.6, { face: 'meh', arms: [0.2, 0.2], blink: fract(t * 0.4) < 0.05 ? 1 : 0 });
    bear(w * 0.64, h - 20, 1.5, { col: P.yellow2, face: 'meh', arms: [0.2, 0.2], blink: fract(t * 0.4 + 0.3) < 0.05 ? 1 : 0 });
    // the back of a monitor in the foreground
    inked(pRR(w * 0.5 - 330, h - 190, 660, 260, 18), '#3A3F4D', LW);
    g.fillStyle = 'rgba(160,220,255,0.18)'; g.fillRect(w * 0.5 - 330, h - 196, 660, 8);
    const p = clamp((t - wt(L, 0)) / 0.3), q = clamp((t - wt(L, 1)) / 0.3);
    if (p > 0) text('남동생', w * 0.64, 70, { size: 40, f: 'disp', color: P.white, alpha: p });
    if (q > 0) text('나', w * 0.36, 70, { size: 40, f: 'disp', color: P.white, alpha: q });
  },
  verdict(t, L, w, h, lt) {
    fillAll('#E9ECF1');
    const p = clamp((t - L.a) / 0.4);
    doc(w * 0.42, h * 0.53 + (1 - Ease.outCubic(p)) * 300, 560, 600, '판 결', -0.03, { ts: 52, lines: 0, body: (dw, dh) => {
      text('사건 : 손해배상(기)', -230, -170, { size: 30, w: 800, align: 'left', color: P.ink });
      text('선고 : 2026. 9. 10.', -230, -120, { size: 30, w: 800, align: 'left', color: P.ink, alpha: clamp((t - wt(L, 0)) / 0.3) });
      text('주 문', 0, -50, { size: 34, w: 900, color: P.ink });
      g.fillStyle = 'rgba(29,30,36,0.16)'; for (let k = 0; k < 5; k++) g.fillRect(-230, 0 + k * 26, 460 - (k % 2) * 120, 9);
      const q = clamp((t - wt(L, 3)) / 0.35);
      if (q > 0) { g.fillStyle = 'rgba(255,225,90,0.8)'; g.fillRect(-235, 150, 470 * Ease.outCubic(q), 56); }
      text('금 3,730,000원', 0, 178, { size: 40, w: 900, color: P.ink, alpha: clamp(q * 2) });
    } });
    calendar(w * 0.8, h * 0.32, 1.0, '9.10', '2026', { rot: 0.08, size: 66 });
    const s = clamp((t - wt(L, 2)) / 0.3);
    if (s > 0) stamp('판결', w * 0.62, h * 0.78, 60, -0.15, P.red, s);
  },
  bigNumber(t, L, w, h, lt) {
    fillAll(P.white);
    g.globalAlpha = 0.5; halftone('#E3E9EF', 0, 0, w, h, 26, 4); g.globalAlpha = 1;
    const p = clamp((t - wt(L, 0)) / (wt(L, 1) - wt(L, 0) + 0.2));
    const v = Math.round(3730000 * Ease.outCubic(p) / 10000) * 10000;
    numText(fmt(v), w * 0.5, h * 0.52, { size: 210, f: 'num', align: 'center', color: P.ink });
    text('원', w * 0.5 + 520, h * 0.46, { size: 80, f: 'disp', color: P.ink, alpha: clamp((t - wt(L, 1)) / 0.3) });
    const q = clamp((t - wt(L, 2)) / 0.3);
    if (q > 0) { g.save(); g.translate(w * 0.5, h * 0.78); g.scale(Ease.outBack(q, 2), Ease.outBack(q, 2)); inked(pRR(-300, -46, 600, 92, 46), P.navy, 6); text('손해배상 · 소액소송 판결', 0, 2, { size: 40, w: 900, color: P.white }); g.restore(); }
  },
  garnish(t, L, w, h, lt) {
    fillAll('#E9ECF1');
    doc(w * 0.38, h * 0.52, 560, 560, '채권 압류 신청', 0.02, { ts: 42, lines: 0, body: () => {
      const rows = ['급여 · 퇴직금 압류', '대상 : 채무자 급여', '최저생계비 250만 원 제외'];
      rows.forEach((r, k) => {
        const q = clamp((t - wt(L, k === 0 ? 0 : k === 1 ? 1 : 3)) / 0.35);
        if (k !== 1 && q > 0) { g.fillStyle = k === 2 ? 'rgba(255,225,90,0.85)' : 'rgba(150,210,255,0.7)'; g.fillRect(-240, -90 + k * 110 - 30, 480 * Ease.outCubic(q), 60); }
        text(r, -230, -90 + k * 110, { size: 36, w: 800, align: 'left', color: P.ink });
      });
    } });
    // a hand reaching to grab: "붙잡을 수 있을지"
    const p = clamp((t - wt(L, 1)) / 0.4);
    g.save(); g.translate(w * 0.82 - Ease.outCubic(p) * 60, h * 0.5);
    inked(pRR(-60, -150, 200, 300, 70), P.white, LW);
    for (let k = 0; k < 4; k++) inked(pRR(-110, -120 + k * 62, 90, 50, 25), P.white, 6);
    g.restore();
    const q = clamp((t - wt(L, 4)) / 0.3);
    if (q > 0) text('?', w * 0.82, h * 0.18, { size: 120, f: 'disp', color: P.red, alpha: q });
  },
  coins(t, L, w, h, lt) {
    fillAll('#2E3448');
    // an hourglass of coins running out
    const cx = w * 0.32, cy = h * 0.5;
    inked(() => { g.beginPath(); g.moveTo(cx - 170, cy - 250); g.lineTo(cx + 170, cy - 250); g.lineTo(cx + 20, cy); g.lineTo(cx + 170, cy + 250); g.lineTo(cx - 170, cy + 250); g.lineTo(cx - 20, cy); g.closePath(); }, 'rgba(220,235,255,0.25)', LW);
    const run = clamp((t - L.a) / (L.z - L.a));
    g.save(); g.beginPath(); g.moveTo(cx - 170, cy - 250); g.lineTo(cx + 170, cy - 250); g.lineTo(cx, cy); g.closePath(); g.clip();
    g.fillStyle = '#F2C94C'; g.fillRect(cx - 200, cy - 250 + 250 * run, 400, 260); g.restore();
    for (let k = 0; k < 10; k++) { const f = fract(t * 1.4 + k / 10); circle(cx + Math.sin(k) * 4, cy + f * 230, 9, '#F2C94C'); }
    // coins slipping away to the right
    for (let k = 0; k < 9; k++) {
      const at = L.a + 0.3 + k * 0.22, f = clamp((t - at) / 1.4);
      if (f <= 0 || f >= 1) continue;
      g.globalAlpha = 1 - f; circle(lerp(w * 0.5, w * 1.02, f), h * 0.3 + k * 40 + Math.sin(f * 6) * 20, 26, '#F2C94C'); g.globalAlpha = 1;
    }
    const q = clamp((t - wt(L, 2)) / 0.35);
    if (q > 0) { g.save(); g.translate(w * 0.72, h * 0.5); g.rotate(-0.06); g.scale(Ease.outBack(q, 2), Ease.outBack(q, 2)); stickText('회수 0원?', 0, 0, 96, P.white); g.restore(); }
  },
  callMom(t, L, w, h, lt) {
    fillAll('#FBEFE6');
    g.globalAlpha = 0.6; halftone('#F6DCCB', 0, 0, w, h, 28, 4); g.globalAlpha = 1;
    const ring = t > wt(L, 0) ? 1 : 0;
    phone(w * 0.3, h * 0.55, 0.8, -0.05, (fw, fh) => {
      g.fillStyle = '#2E3A5C'; g.fillRect(0, 0, fw, fh);
      text('엄마', fw / 2, 180, { size: 62, w: 900, color: P.white });
      text('통화 연결 중…', fw / 2, 250, { size: 28, w: 700, color: '#C9D3E8' });
      const p = 1 + Math.sin(t * 8) * 0.06 * ring;
      g.save(); g.translate(fw / 2, fh - 140); g.scale(p, p); inked(pCircle(0, 0, 56), P.green, 5); text('☎', 0, 4, { size: 50, w: 800, color: P.white }); g.restore();
    });
    for (let k = 0; k < 3; k++) { const f = fract(t * 1.2 + k / 3); g.globalAlpha = (1 - f) * ring; g.strokeStyle = P.green; g.lineWidth = 8; g.beginPath(); g.arc(w * 0.3, h * 0.45, 260 + f * 140, -0.9, -0.2); g.stroke(); g.globalAlpha = 1; }
    const q = clamp((t - wt(L, 4)) / 0.35);
    if (q > 0) { g.save(); g.translate(w * 0.72, h * 0.42); g.scale(Ease.outBack(q, 2), Ease.outBack(q, 2)); bubble(0, 0, 480, 200, -240, 160); text('엄마, 별일 없지?', 0, -26, { size: 46, f: 'jua', color: P.ink }); text('요즘 이상한 문자 오면 나한테 먼저!', 0, 36, { size: 28, w: 800, color: P.red }); g.restore(); }
    heart(w * 0.86, h * 0.8 + Math.sin(t * 3) * 8, 1.2 * clamp((t - wt(L, 5)) / 0.3), P.red);
  },
  linkStop(t, L, w, h, lt) {
    fillAll('#EEF1F5');
    phone(w * 0.3, h * 0.55, 0.8, 0.04, (fw, fh) => chatScreen(fw, fh, '택배 안내', [
      { text: '[알림] 주소 불일치로\n배송이 보류되었습니다', a: (t - L.a) / 0.3 },
      { text: 'http://bit.ly/x9-dlv\n주소 확인하기 ▶', a: (t - wt(L, 1)) / 0.3, alarm: true },
    ], t));
    const p = clamp((t - wt(L, 1)) / 0.3);
    if (p > 0) markCircle(w * 0.3 - 20, h * 0.42 + 12, 170, 70, p, P.red, 9);
    // a finger hovering… and stopping
    const hov = clamp((t - wt(L, 2)) / 0.5);
    g.save(); g.translate(w * 0.3 + 40, h * 0.62 + (1 - hov) * 160 + Math.sin(t * 5) * 6);
    inked(pRR(-40, 0, 80, 220, 40), P.white, LW); inked(pRR(-32, -10, 64, 70, 30), '#F7F7F7', 5);
    g.restore();
    stopSign(w * 0.74, h * 0.45, 1.25, Ease.outBack(clamp((t - wt(L, 3)) / 0.35), 2.2));
    const q = clamp((t - wt(L, 4)) / 0.3);
    if (q > 0) text('누르기 전에, 잠깐', w * 0.74, h * 0.82, { size: 46, f: 'disp', color: P.ink, alpha: q });
  },
  mosaic(t, L, w, h, lt) {
    fillAll(P.white);
    const set = ['p99', 'p100', 'p101', 'p102', 'p103', 'p104', 'p105', 'p106', 'p107', 'p108', 'p109', 'p110', 'p111', 'p112', 'p113', 'p114', 'p115', 'p116', 'p117', 'p119', 'p121', 'p122', 'p123', 'p126'];
    const cols = 6, rows = 4, gw = (w - 40) / cols, gh = (h - 40) / rows;
    const span = L.last - L.first + 0.4;
    set.forEach((n, k) => {
      const at = L.first - 0.2 + (k / set.length) * span, p = clamp((t - at) / 0.25);
      const x = 20 + (k % cols) * gw, y = 20 + Math.floor(k / cols) * gh;
      g.strokeStyle = 'rgba(29,30,36,0.25)'; g.lineWidth = 3; g.strokeRect(x + 6, y + 6, gw - 12, gh - 12);
      if (p <= 0) return;
      g.save(); g.globalAlpha = p; g.beginPath(); g.rect(x + 6, y + 6, gw - 12, gh - 12); g.clip();
      drawImgIn(n, x + 6, y + 6, gw - 12, gh - 12, 0.5, 0.5, lerp(1.3, 1, Ease.outCubic(p)));
      g.restore();
      g.strokeStyle = P.ink; g.lineWidth = 4; g.strokeRect(x + 6, y + 6, gw - 12, gh - 12);
    });
  },
};

/* ---------------- full scenes (choruses, bridge, outro) ---------------- */
const BIG = {
  phoneBig(t, L, lt, v) {
    const p = Ease.outBack(clamp(lt / 0.5), 1.6);
    const msg = clamp((t - wt(L, 2)) / 0.3);
    if (msg > 0) {
      const r = 520 + beatPulse(t) * 40, gl = g.createRadialGradient(960, 420, 60, 960, 420, r);
      gl.addColorStop(0, `rgba(255,232,120,${0.55 * msg})`); gl.addColorStop(1, 'rgba(255,232,120,0)');
      g.fillStyle = gl; g.fillRect(960 - r, 420 - r, 2 * r, 2 * r);
    }
    phone(960, 420 + (1 - p) * 300, 0.95 * p, Math.sin(t * 1.3) * 0.03, (fw, fh) => chatScreen(fw, fh, v === 3 ? '알 수 없는 번호' : '아들', [{ text: v === 3 ? '엄마 나 폰 고장 났어\n이 번호로 연락해' : '엄마 나야\n폰 액정이 깨졌어', a: msg }], t));
    ring(beatOf(t), beatOf(wt(L, 2)), 960, 420, { r: 600, col: P.yellow, life: 0.8 });
    const q = clamp((t - wt(L, 3)) / 0.3);
    if (q > 0) { g.save(); g.translate(1450, 300); g.rotate(0.12); g.scale(Ease.outBack(q, 2), Ease.outBack(q, 2)); stickText('띵!', 0, 0, 120, P.yellow); g.restore(); }
  },
  house(t, L, lt, v) {
    const p = Ease.outBack(clamp(lt / 0.5), 1.4);
    g.save(); g.translate(960, 780); g.scale(p, p); g.translate(-960, -780);
    house(960, 780, 1.9, { lit: v === 2 ? 0.5 + 0.5 * (fract(t * 0.7) > 0.15 ? 1 : 0) : 0.85 });
    g.restore();
    snow(t * 1.3, 120, 1, 21, 1.4);
    const q = clamp((t - wt(L, 4)) / 0.4);
    if (q > 0) { g.globalAlpha = q * 0.85; text('2023 겨울', 960, 120, { size: 54, f: 'disp', color: '#E3E9F5' }); g.globalAlpha = 1; }
  },
  billsBack(t, L, lt) {
    // an envelope; some notes fly home, the rest never come back
    g.save(); g.translate(960, 560);
    inked(pRR(-260, -150, 520, 300, 18), '#F2E6CC', LW);
    inked(() => { g.beginPath(); g.moveTo(-260, -150); g.lineTo(0, 30); g.lineTo(260, -150); }, null, LW);
    text('환급', 0, 90, { size: 60, f: 'disp', color: P.brown2 });
    g.restore();
    for (let k = 0; k < 12; k++) {
      const back = k < 6, at = L.a + 0.1 + k * 0.14, f = clamp((t - at) / 1.0);
      if (f <= 0) continue;
      const a0 = (k / 12) * TAU, sx = 960 + Math.cos(a0) * 900, sy = 520 + Math.sin(a0) * 520;
      const e = Ease.inOutCubic(f);
      const x = back ? lerp(sx, 960, e) : lerp(960 + Math.cos(a0) * 300, sx * 1.1, e), y = back ? lerp(sy, 520, e) : lerp(520, sy - 200, e);
      if (back && f >= 1) continue;
      bill(x, y, 1.1, t * 3 + k);
    }
    const q = clamp((t - wt(L, 2)) / 0.3);
    if (q > 0) { g.save(); g.translate(1460, 330); g.rotate(-0.1); g.scale(Ease.outBack(q, 2), Ease.outBack(q, 2)); stickText('끝?', 0, 0, 120, P.yellow); g.restore(); }
  },
  clockDocs(t, L, lt) {
    for (let k = 0; k < 8; k++) {
      const a = t * 0.7 + (k / 8) * TAU, r = 420 + Math.sin(t + k) * 30;
      doc(960 + Math.cos(a) * r * 1.25, 450 + Math.sin(a) * r * 0.5, 220, 280, ['서류', '확인원', '신청서', '공고'][k % 4], a * 0.3, { ts: 30, lines: 6 });
    }
    clock(960, 450, 210 * Ease.outBack(clamp(lt / 0.4), 2), t, 6);
    const q = clamp((t - wt(L, 2)) / 0.3);
    if (q > 0) { g.save(); g.translate(960, 450); g.globalAlpha = 0.85; g.strokeStyle = P.red; g.lineWidth = 10; g.setLineDash([24, 18]); g.beginPath(); g.arc(0, 0, 250 + beatPulse(t) * 20, 0, TAU * q); g.stroke(); g.setLineDash([]); g.restore(); g.globalAlpha = 1; }
  },
  // the comic flipping one page per beat: "한 장씩 넘겼어"
  flip(t, L, lt, v, p) {
    const set = p.set, b0 = Math.floor(beatOf(L.a)), b = beatOf(t), k = Math.max(0, Math.floor(b) - b0);
    const cur = set[k % set.length], nxt = set[(k + 1) % set.length], f = fract(b);
    const w = 1072, h = 600, x0 = 960 - w / 2, y0 = 60;
    const frame = (n) => { g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(x0 + 20, y0 + 20, w, h); g.fillStyle = P.ink; g.fillRect(x0 - 8, y0 - 8, w + 16, h + 16); g.save(); g.beginPath(); g.rect(x0, y0, w, h); g.clip(); drawImgIn(n, x0, y0, w, h, 0.5, 0.5, 1); g.restore(); };
    frame(nxt);
    // the turning page (first 40% of each beat)
    const tp = clamp(f / 0.4), ang = Ease.inOutCubic(tp) * Math.PI, sx = Math.cos(ang);
    if (tp < 1) {
      g.save(); g.translate(x0, y0 + h / 2); g.transform(sx, -Math.sin(ang) * 0.16, 0, 1, 0, 0); g.translate(-x0, -(y0 + h / 2));
      if (sx > 0) { frame(cur); g.fillStyle = `rgba(0,0,0,${Math.sin(ang) * 0.4})`; g.fillRect(x0, y0, w, h); }
      else { g.fillStyle = P.ink; g.fillRect(x0 - 8, y0 - 8, w + 16, h + 16); g.fillStyle = '#EEF1F5'; g.fillRect(x0, y0, w, h); }
      g.restore();
    }
    // page counter
    text(`${(k % set.length) + 1} / ${set.length}`, x0 + w + 80, y0 + 30, { size: 30, w: 800, color: '#C9D3E8' });
  },
  panelBig(t, L, lt, v, p) {
    const f = p.foc || [0.5, 0.5, 1, 1.1], kp = clamp(lt / Math.max(0.5, L.z - L.a));
    const ins = Ease.outBack(clamp(lt / 0.45), 1.5);
    const w = 1300, h = 720, top = p.slot === 'T' ? 290 : 60;
    g.save(); g.translate(960, top + h / 2); g.rotate(-0.015 + Math.sin(t * 0.8) * 0.006); g.scale(ins, ins); g.translate(-960, -(top + h / 2));
    g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(960 - w / 2 + 22, top + 22, w, h);
    g.fillStyle = P.ink; g.fillRect(960 - w / 2 - 9, top - 9, w + 18, h + 18);
    g.save(); g.beginPath(); g.rect(960 - w / 2, top, w, h); g.clip();
    drawImgIn(p.img, 960 - w / 2, top, w, h, f[0], f[1], lerp(f[2], f[3], Ease.inOutSine(kp)));
    g.restore(); g.restore();
  },
  footprints(t, L, lt) {
    // two sets of footprints walking away into the snow, one step per syllable
    const ts = []; L.words.forEach((wd) => wd[3].forEach((x) => ts.push(x)));
    const step = (x, y, s, rot, p) => {
      g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s);
      g.globalAlpha = p * 0.9; g.fillStyle = '#8E9FBE';
      g.beginPath(); g.ellipse(0, -16, 24, 36, 0, 0, TAU); g.fill();        // sole
      g.beginPath(); g.ellipse(0, 40, 18, 20, 0, 0, TAU); g.fill();         // heel
      g.globalAlpha = p * 0.35; g.fillStyle = '#FFFFFF';
      g.beginPath(); g.ellipse(-6, -24, 9, 16, 0, 0, TAU); g.fill();
      g.restore(); g.globalAlpha = 1;
    };
    ts.forEach((tt, k) => {
      const p = clamp((t - tt + 0.05) / 0.2);
      if (p <= 0) return;
      const depth = k / Math.max(1, ts.length - 1), y = lerp(1010, 520, Math.pow(depth, 0.8)), s = lerp(1.15, 0.32, depth), side = k % 2 ? 1 : -1;
      const sway = Math.sin(depth * 5) * 90 * (1 - depth);
      [-1, 1].forEach((who) => {
        const x = 960 + who * 150 * s * 1.5 + sway + side * 30 * s;
        step(x, y + (who > 0 ? 18 * s : 0), s, side * 0.12 + who * 0.04, p);
      });
    });
    // two small figures far ahead, where the steps lead
    const q = clamp((t - ts[ts.length - 1]) / 0.6);
    if (q > 0) { g.globalAlpha = q; bear(935, 520, 0.42, { face: 'happy', arms: [0.4, 0.4] }); bear(1000, 520, 0.38, { col: P.yellow2, face: 'happy', arms: [0.4, 0.4] }); g.globalAlpha = 1; }
  },
  // "세 번의 겨울을 건너 여기 왔네": three winters cross by, then spring light
  winters(t, L, lt) {
    const years = ['2023', '2024', '2025'];
    years.forEach((y, j) => {
      const at = wt(L, j), p = clamp((t - at + 0.05) / 0.35);
      if (p <= 0) return;
      const x = 560 + j * 400, yy = 350 + Math.sin(t * 1.6 + j) * 6;
      calendar(x, yy - (1 - Ease.outBack(p, 1.8)) * 120, 1.25, '겨울', y, { rot: (j - 1) * 0.06, top: P.navy, size: 64 });
      // each winter gets ticked off as the bear passes it
      const passT = wt(L, 3) + j * 0.28, c = clamp((t - passT) / 0.3);
      if (c > 0) check(x + 110, yy - 120, 0.9, c);
    });
    // the bear walks across the snow on "건너"
    const w0 = wt(L, 3) - 0.1, wf = clamp((t - w0) / 1.2);
    if (t > w0 - 0.4) {
      const x = lerp(260, 1580, Ease.inOutSine(wf));
      bear(x, 790, 0.95, { face: 'happy', walk: (t - w0) * 11, flip: false });
    }
    const q = clamp((t - wt(L, 4)) / 0.4);
    if (q > 0) { g.save(); g.translate(1620, 560); g.rotate(0.1); g.scale(Ease.outBack(q, 2), Ease.outBack(q, 2)); stickText('2026', 0, 0, 96, P.yellow); g.restore(); }
  },
  // "누군가의 내일에도 닿을 수 있네": windows light up along a row of houses
  houses(t, L, lt) {
    const xs = [250, 580, 910, 1240, 1570], sc = [0.9, 1.05, 1.15, 1.0, 0.92];
    const ts = []; L.words.forEach((wd) => wd[3].forEach((x) => ts.push(x)));
    const ins = Ease.outBack(clamp(lt / 0.5), 1.4);
    xs.forEach((x, j) => {
      const k = Math.min(ts.length - 1, Math.round(j * (ts.length - 1) / (xs.length - 1) * 0.7)), lit = clamp((t - ts[k] + 0.05) / 0.3);
      g.save(); g.translate(x, 760); g.scale(ins, ins); g.translate(-x, -760);
      if (lit > 0) { const r = 260 * sc[j], gl = g.createRadialGradient(x - 55 * sc[j], 760 - 83 * sc[j], 10, x, 700, r); gl.addColorStop(0, `rgba(255,214,140,${0.55 * lit})`); gl.addColorStop(1, 'rgba(255,214,140,0)'); g.fillStyle = gl; g.fillRect(x - r, 700 - r, 2 * r, 2 * r); }
      house(x, 760, sc[j], { lit, wall: ['#E9DCC8', '#DCE6EF', '#F1E2D0', '#E2E9DA', '#EADBD9'][j], roof: ['#8E4B3C', '#4C6A8E', '#A0603E', '#5E7B4E', '#8A5A78'][j] });
      g.restore();
    });
    // a little heart hops from roof to roof
    const hp = clamp((t - wt(L, 0)) / Math.max(0.6, wt(L, 4) - wt(L, 0))), seg = hp * (xs.length - 1), j = Math.min(xs.length - 2, Math.floor(seg)), f = seg - j;
    const hx = lerp(xs[j], xs[j + 1], f), hy = 760 - 300 * lerp(sc[j], sc[j + 1], f) - Math.sin(f * Math.PI) * 120;
    if (t > wt(L, 0) - 0.1) heart(hx, hy, 0.9 + beatPulse(t) * 0.15, P.red);
  },
  tabletDraw(t, L, lt, v) {
    const p = Ease.outCubic(clamp(lt / 0.6));
    tablet(960, 600 + (1 - p) * 200, 0.98, (fw, fh) => {
      const cols = 3, rows = 2, gw = fw / cols, gh = fh / rows;
      // grid lines drawn by the pen (first line), then panels sketched in (second line)
      const L40 = LN[40], gp = v === 2 ? 1 : clamp((t - wt(L40, 2) + 0.2) / 1.0);
      g.strokeStyle = P.ink; g.lineWidth = 8; g.lineCap = 'round';
      const segs = [[[gw, 0], [gw, fh]], [[2 * gw, 0], [2 * gw, fh]], [[0, gh], [fw, gh]]];
      segs.forEach((sg, k) => { const q = clamp(gp * 3 - k); if (q > 0) polyPartial(sg, q); });
      g.strokeRect(6, 6, fw - 12, fh - 12);
      if (v === 2) {
        const cells = [['p99', 0, 0], ['p102', 2, 1], ['p101', 4, 2], ['p104', 1, 3], ['p107', 3, 4], ['p110', 5, 4]];
        cells.forEach(([n, c, k]) => {
          const q = clamp((t - wt(L, k) + 0.1) / 0.6);
          if (q <= 0) return;
          const x = (c % cols) * gw, y = Math.floor(c / cols) * gh;
          g.save(); g.beginPath(); g.rect(x + 14, y + 14, (gw - 28) * Ease.outCubic(q), gh - 28); g.clip();
          drawImgIn(n, x + 14, y + 14, gw - 28, gh - 28, 0.5, 0.5, 1); g.restore();
        });
      }
    }, { rot: -0.02 });
    // the pen follows the drawing
    const sx = 960 + Math.sin(t * 2.3) * 300, sy = 520 + Math.cos(t * 1.7) * 160;
    stylus(sx, sy, 1.1, -0.5);
  },
  tabletClose(t, L, lt) {
    const close = clamp((t - wt(L, 1) + 0.1) / 1.6);
    tablet(960, 600, 0.98, (fw, fh) => {
      const set = ['p99', 'p101', 'p104', 'p107', 'p110', 'p113', 'p116', 'p117', 'p123', 'p126', 'p129', 'p102'];
      const cols = 4, gw = fw / cols, gh = fh / 3;
      set.forEach((n, k) => { const x = (k % cols) * gw, y = Math.floor(k / cols) * gh; g.save(); g.beginPath(); g.rect(x + 8, y + 8, gw - 16, gh - 16); g.clip(); drawImgIn(n, x + 8, y + 8, gw - 16, gh - 16, 0.5, 0.5, 1); g.restore(); g.strokeStyle = P.ink; g.lineWidth = 5; g.strokeRect(x + 8, y + 8, gw - 16, gh - 16); });
      // screen dims as the cover comes down
      g.fillStyle = `rgba(0,0,0,${close * 0.7})`; g.fillRect(0, 0, fw, fh);
    });
    // the cover swings shut from the left
    if (close > 0) {
      const ang = (1 - Ease.inOutCubic(close)) * Math.PI * 0.95, sx = Math.cos(ang);
      g.save(); g.translate(360, 600); g.transform(sx, -Math.sin(ang) * 0.12, 0, 1, 0, 0);
      inked(pRR(0, -410, 1200, 820, 50), sx > 0 ? '#3E5A8A' : '#5F7CAE', LW * 1.3);
      if (sx > 0.2) { g.globalAlpha = sx; text('기록', 600, 0, { size: 90, f: 'disp', color: '#DCE6F5' }); g.globalAlpha = 1; }
      g.restore();
    }
    const dark = clamp((t - 171.2) / 2.5);
    if (dark > 0) { g.fillStyle = `rgba(10,10,14,${dark * 0.65})`; g.fillRect(0, 0, W, H); }
  },
  bye(t, L, lt) {
    const p = Ease.outBack(clamp(lt / 0.5), 1.6);
    g.globalAlpha = 0.5; burst(960, 520, 300, 1500, 40, t, '#DCE4EC', 6); g.globalAlpha = 1;
    bear(960, 1060 + (1 - p) * 300, 1.7, { face: 'happy', arms: [0.4, 2.5 + Math.sin(t * 9) * 0.35], blink: fract(t * 0.4) < 0.04 ? 1 : 0 });
    for (let k = 0; k < 5; k++) { const a = k / 5 * TAU + t; const s = 0.6 + 0.4 * Math.sin(t * 4 + k); g.save(); g.translate(960 + Math.cos(a) * 420, 420 + Math.sin(a) * 200); g.scale(s, s); g.fillStyle = P.yellow; g.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? 10 : 34, b = i / 8 * TAU; g.lineTo(Math.cos(b) * r, Math.sin(b) * r); } g.closePath(); g.fill(); g.restore(); }
  },
};

/* ---------------- sticky notes ---------------- */
function noteLayout(n) {
  if (n._h) return n._h;
  n._h = 92 + n.lines.length * 44 + 24;
  return n._h;
}
// y of note n at time tt: notes stack top-down in order; a leaving note keeps the slot it had
function noteY(n, tt) {
  let y = 112;
  for (const m of NOTES) {
    if (m === n) return y;
    if (tt >= m.a && tt <= m.z) y += noteLayout(m) + 26;
  }
  return y;
}
function drawNotes(t) {
  NOTES.forEach((n, k) => {
    if (t < n.a - 0.01 || t > n.z + 0.5) return;
    const h = noteLayout(n), w = 520, x = 1620;
    const y = noteY(n, Math.min(t, n.z - 0.01));
    const pin = clamp((t - n.a) / 0.45), out = clamp((t - n.z) / 0.45);
    const rot = (rnd(k, 9) - 0.5) * 0.05 + Math.sin(t * 1.4 + k) * 0.006;
    const dy = (1 - Ease.outBack(pin, 1.5)) * -240, dx = Ease.inCubic(out) * 700;
    g.save(); g.translate(x + dx, y + h / 2 + dy); g.rotate(rot + out * 0.3);
    g.globalAlpha = clamp(pin * 3);
    g.fillStyle = 'rgba(20,24,36,0.35)'; g.fillRect(-w / 2 + 12, -h / 2 + 14, w, h);
    inked(() => { g.beginPath(); g.rect(-w / 2, -h / 2, w, h); }, n.hot ? P.note2 : P.note, 5);
    g.fillStyle = 'rgba(255,255,255,0.6)'; g.save(); g.rotate(-0.06); g.fillRect(-70, -h / 2 - 18, 140, 36); g.restore();
    text('알아두세요', -w / 2 + 28, -h / 2 + 36, { size: 22, w: 800, align: 'left', color: 'rgba(29,30,36,0.55)' });
    text(n.title, -w / 2 + 28, -h / 2 + 74, { size: 40, f: 'disp', align: 'left', color: P.red });
    n.lines.forEach((l, j) => {
      const q = clamp((t - n.a - 0.25 - j * 0.12) / 0.3);
      text(l, -w / 2 + 28, -h / 2 + 128 + j * 44, { size: 30, w: 800, align: 'left', color: P.ink, alpha: q });
    });
    g.restore();
    g.globalAlpha = 1;
  });
}

/* ---------------- chrome: badge, closing checklist ---------------- */
function drawBadge(t, li) {
  if (li === 0 || t > END_T - 0.4 || PLAN[li].cap) return;
  g.save(); g.translate(40, 30);
  g.globalAlpha = 0.92;
  inked(pRR(0, 0, 400, 46, 23), P.ink, 0);
  circle(26, 23, 9, P.red);
  text('피싱 예방 · 한 가족의 실제 기록', 44, 25, { size: 22, w: 800, align: 'left', color: P.white });
  g.restore(); g.globalAlpha = 1;
}
const CHECK = [
  ['의심되면 끊고, 내가 다시 걸어 확인', '가족 목소리·메시지도 사칭일 수 있어요'],
  ['보냈다면 즉시 ☎112 · 은행에 지급정지', '☎1332 금융감독원에서 피해구제 상담'],
  ['증거는 지우지 말기', '비행기 모드 · 대화·통화 녹음 캡처'],
  ['명의도용 방지 · 여신거래 안심차단', '미리 신청해 두면 대출·개통 피해를 막아요'],
  ['부모님께 오늘 한 번 더 안부 전화', '가족만 아는 확인 질문도 정해 두세요'],
];
function drawEnd(t) {
  const d = t - END_T;
  bgPage(t);
  const p = Ease.outBack(clamp(d / 0.5), 1.5);
  g.save(); g.translate(960, 540); g.scale(p, p); g.translate(-960, -540);
  g.fillStyle = 'rgba(29,30,36,0.5)'; g.fillRect(260 + 18, 70 + 18, 1400, 860);
  g.fillStyle = P.ink; g.fillRect(260 - 7, 70 - 7, 1414, 874);
  g.fillStyle = P.white; g.fillRect(260, 70, 1400, 860);
  stickText('기억해 주세요', 960, 160, 92, P.yellow);
  CHECK.forEach(([a, b], k) => {
    const at = END_T + 0.6 + k * 4 * SPB, q = clamp((t - at) / 0.35);
    const y = 290 + k * 124;
    if (q <= 0) return;
    inked(pCircle(380, y + 4, 34 * Ease.outBack(clamp(q * 1.4), 2)), k === 1 ? P.red : P.navy, 5);
    text(String(k + 1), 380, y + 6, { size: 38, f: 'num', color: P.white });
    g.globalAlpha = q;
    text(a, 440, y - 14, { size: 44, w: 900, align: 'left', color: k === 1 ? P.red : P.ink });
    text(b, 440, y + 34, { size: 29, w: 700, align: 'left', color: 'rgba(29,30,36,0.7)' });
    g.globalAlpha = 1;
  });
  g.restore();
  bear(1640, 1110, 0.95, { face: 'happy', arms: [0.3, 2.5 + Math.sin(t * 6) * 0.25], blink: fract(t * 0.4) < 0.04 ? 1 : 0 });
  const c = clamp((t - (END_T + 9.5)) / 0.6);
  if (c > 0) {
    g.globalAlpha = c;
    g.fillStyle = 'rgba(29,30,36,0.86)'; g.fillRect(0, 960, W, 120);
    text('실제 피해 가족의 기록을 바탕으로 만든 공익 영상입니다. 이름·계좌 등 개인정보와 범인 신원은 싣지 않았습니다.', 960, 996, { size: 26, w: 700, color: P.white });
    text('만화 · 노래 아울러 (made with Suno)   ·   대응 안내: 경찰청 · 금융감독원 (2026년 기준)', 960, 1040, { size: 26, w: 800, color: P.yellow });
    g.globalAlpha = 1;
  }
  const fade = clamp((t - (DUR - 1.4)) / 1.3);
  if (fade > 0) { g.fillStyle = `rgba(0,0,0,${fade})`; g.fillRect(0, 0, W, H); }
}

/* ---------------- frame ---------------- */
const TURN = 0.38;   // page-turn length (s)
function lineBg(li) { const p = PLAN[li]; return p.k === 'page' ? 'page' : p.bg || 'night'; }
function drawBigLine(li, t, o = {}) {
  const L = LN[li], p = PLAN[li], lt = t - L.a;
  const fn = BIG[p.big];
  if (fn) fn(t, L, lt, p.v || 1, p);
  if (p.cap) {
    // bridge / outro: the narration box floats above the scene
    const w = 1240, lay = capLayout(li, w), x0 = 960 - w / 2, y0 = 40;
    const ins = Ease.outBack(clamp(lt / 0.4), 1.6);
    g.save(); g.translate(960, y0); g.scale(ins, ins); g.translate(-960, -y0);
    g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(x0 + 14, y0 + 14, w, lay.h);
    g.fillStyle = P.ink; g.fillRect(x0 - 6, y0 - 6, w + 12, lay.h + 12);
    g.fillStyle = P.white; g.fillRect(x0, y0, w, lay.h);
    drawCaptionText(li, t, x0, y0, w);
    g.restore();
  } else drawBig(li, t, p.slot || 'B', p.st || 'pop', { q: o.q || 0, key: p.bg === 'page' ? P.red : P.yellow, fill: p.bg === 'page' ? P.white : P.white });
}
function drawFrame(t) {
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalAlpha = 1;
  let flash = 0;
  if (t >= END_T) { drawEnd(t); return { flash: clamp(1 - (t - END_T) / 0.25) * 0.6 }; }
  const li = curLine(t), L = LN[li], p = PLAN[li];
  const prev = li > 0 ? li - 1 : -1, pp = prev >= 0 ? PLAN[prev] : null;
  const dt = t - L.a, turning = prev >= 0 && dt < TURN && pp.k === 'page';
  // background of the current line
  drawBg(lineBg(li), t, p.v || 1);
  if (p.k === 'page') {
    // a new page arriving after a full scene drops onto the desk
    if (pp && pp.k === 'big' && dt < 0.4) {
      const e = Ease.outBack(clamp(dt / 0.4), 1.4), G = cardGeo(li);
      g.save(); g.translate(G.cx, G.y0 + G.total / 2); g.rotate((1 - e) * -0.08); g.scale(lerp(0.8, 1, e), lerp(0.8, 1, e)); g.translate(-G.cx, -(G.y0 + G.total / 2));
      g.globalAlpha = clamp(dt / 0.12); drawCard(li, t); g.restore(); g.globalAlpha = 1;
    } else drawCard(li, t);
  } else {
    const punch = pp && pp.k === 'big' ? clamp(1 - dt / 0.3) : 0;
    if (punch > 0) { g.save(); const s = 1 + punch * 0.06; g.translate(960, 540); g.scale(s, s); g.translate(-960, -540); }
    drawBigLine(li, t);
    if (punch > 0) { g.restore(); flash = Math.max(flash, punch * 0.35); }
  }
  // the previous page turns over on top
  if (turning) {
    if (p.k !== 'page') { // revealing a full scene: the old page lifts off the comic background
      g.save(); g.globalAlpha = 1 - clamp(dt / TURN); bgPage(t); g.restore(); g.globalAlpha = 1;
    }
    flipCard(prev, t, clamp(dt / TURN));
  }
  drawNotes(t);
  drawBadge(t, li);
  return { flash };
}
