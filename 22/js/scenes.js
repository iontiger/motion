'use strict';
/* ============================================================
   SCENES: what is said on which beat. l = beats since the scene began.
   under() is drawn below the line, over() above it.
   ============================================================ */
const X0 = 120, X1 = 1800;
const head = (s, l, sub, at = 1.5) => { kin(s, X0, 168, 66, l); if (sub) txt(sub, X0, 226, 30, { col: dim(0.72), a: smooth((l - at) / 0.8) }); };
const inA = (l, b, d = 0.6) => smooth((l - b) / d);

/* a chart frame: value axis on the right, time along the bottom */
function frame({ x0 = X0, x1 = 1560, y0 = 300, y1 = 880, v0, v1, ticks, fmt = (v) => v, marks = [] }) {
  const Y = (v) => lerp(y1, y0, (v - v0) / (v1 - v0));
  return { x0, x1, y0, y1, Y, draw(a) { fade(a, () => { for (const v of ticks) { seg(x0, Y(v), x1, Y(v), dim(0.16), 1.5); txt(fmt(v), x1 + 18, Y(v) + 9, 28, { col: dim(0.66) }); } for (const [x, s] of marks) txt(s, x, y1 + 44, 28, { col: dim(0.66), al: 'center' }); }); } };
}
function wash(P, base, p, col) { // the area under the line, up to share p of the points
  const n = Math.floor(p * (N - 1)); if (n < 2) return; g.save(); g.fillStyle = col; g.beginPath(); g.moveTo(P[0], base); for (let i = 0; i <= n; i++) g.lineTo(P[i * 2], P[i * 2 + 1]); g.lineTo(P[n * 2], base); g.closePath(); g.fill(); g.restore();
}
function headDot(P, p, K, l) { const i = Math.round(p * (N - 1)), x = P[i * 2], y = P[i * 2 + 1]; fade(inA(l, 1, 0.3), () => { dot(x, y, 14 + 22 * K, 'rgba(20,24,33,.13)'); dot(x, y, 12, LIME, ink()); }); return [x, y]; }
function note(x, y, big, small, a, { al = 'center', up = true, len = 46, size = 34 } = {}) { // a value pinned to a point of the line
  fade(a, () => { const s = up ? -1 : 1; seg(x, y + s * 14, x, y + s * len, dim(0.7), 2); const ty = up ? y - len - 14 : y + len + size * 0.85; txt(big, x, up ? ty - (small ? 32 : 0) : ty, size, { w: 700, al }); if (small) txt(small, x, up ? ty : ty + 34, 28, { col: dim(0.75), al }); });
}

/* month and year positions measured on the source charts */
const MX10 = [0, 45, 104.5, 173, 238, 301, 366, 435, 500, 565, 631, 690.5], MXSP = [0, 60, 118, 186, 251, 313, 377.5, 446, 511, 576, 643.5, 706];
const months = (xs, n, F) => xs.map((x, i) => { const b = i < 11 ? xs[i + 1] : n; return [lerp(F.x0, F.x1, (x + b) / 2 / n), `${i + 1}월`]; });
const yrs = (n, off, F) => [2021, 2022, 2023, 2024, 2025, 2026].map((y, i) => [lerp(F.x0, F.x1, clamp((i * 12 + 6 - off) / n)), String(y)]);

/* ---------- 0 · title ---------- */
const S0 = {
  b: 0, n: 8, name: '연말 시장 점검', dark: true,
  line: (l) => { const o = flat(690); for (let i = 0; i < N; i++) { const x = o[i * 2], c = (x - lerp(-300, 2300, l / 8)) / 330; o[i * 2 + 1] = 690 + Math.sin(x * 0.021 - l * 2.1) * 62 * Math.exp(-c * c) * smooth(l / 1.5); } return o; },
  over(l) {
    txt('2026년 12월 31일', X0, 330, 32, { col: dim(0.75), a: inA(l, 0, 1) });
    kin('연말 시장 점검', X0 - 6, 478, 128, l - 0.5, { w: 700, w0: 150, gap: 0.5, dur: 1.6 });
    txt('연준, 금리, 주가, 달러, 그리고 한국 물가', X0, 556, 38, { col: dim(0.85), a: inA(l, 2.5, 1) });
  },
};
/* ---------- 1 · four things ---------- */
const GX0 = 1130, GX1 = 1740, gl4 = [
  () => poly([[GX0, 700], [1270, 700], [1270, 600], [1430, 600], [1430, 500], [1590, 500], [1590, 400], [GX1, 400]]),
  () => poly([[GX0, 380], [1260, 400], [1330, 510], [1400, 480], [1480, 610], [1550, 580], [1640, 720], [GX1, 710]]),
  (l) => { const p = []; for (let i = 0; i <= 200; i++) { const u = i / 200; p.push([lerp(GX0, GX1, u), 550 + Math.sin(u * 40 + l * 1.5) * lerp(7, 7 + 190 * smooth((u - 0.62) / 0.38), smooth(l / 2))]); } return poly(p); },
  () => poly(KCPI.slice(-26).map((v, i) => [lerp(GX0, GX1, i / 25), lerp(720, 380, (v - 1.3) / 2)])),
].map((f, i) => (i === 2 ? f : memo(f)));
const FOUR = [['연준', '긴축을 *더* 이어가겠다는 뜻이 분명하다'], ['미국 증시', '얇은 수급 속에 *사흘 연속* 하락'], ['변동성', '저렴해진 상태, 연초에 *큰 방향*이 나올 듯'], ['한국 물가', '다시 *고개를* 든다. 추가 인상 논의도 커질 듯']];
const S1 = {
  b: 8, n: 16, name: '연말 시장 점검',
  over(l) {
    const k = Math.floor(l / 4);
    FOUR.forEach(([a, b], i) => { const q = l - i * 4; if (q <= 0) return; const y = 300 + i * 165, old = i < k ? 0.6 + 0.4 * (1 - smooth(q - 4)) : 1; fade(old, () => { txt(a, X0, y, 30, { w: 600, col: dim(0.72), a: inA(q, 0, 0.5) }); kin(b, X0, y + 58, 44, q, { gap: 0.2, hi: 0.6 }); }); });
  },
};
/* ---------- 2 · the minutes ---------- */
const WHO = [['전원', '기준금리 4.25%로 인상에 찬성', 1700], ['거의 모든 위원', '추가 인상이 적절할 가능성이 크다', 1500], ['거의 모든 위원', '인플레이션 위험은 높고, 위쪽으로 기울었다', 1500], ['대부분', '물가를 2%로 낮추는 진전이 멈췄다', 1270], ['일부', '노동시장이 다소 약해져도 감수한다', 1010], ['두어 명', '25bp보다 큰 인상, 빅스텝도 적절할 수 있다', 890]];
const RY = 300, RH = 104;
const S2 = {
  b: 24, n: 16, name: '연준 의사록',
  line: memo(() => { const p = []; WHO.forEach((r, i) => { p.push([r[2], RY + i * RH], [r[2], RY + (i + 1) * RH]); }); return poly([[1700, RY], ...p, [X0, RY + 6 * RH]]); }),
  under(l) { WHO.forEach((r, i) => { const e = outExpo((l - 1 - i * 1.75) / 1.1); g.fillStyle = i % 2 ? 'rgba(20,24,33,.045)' : 'rgba(20,24,33,.085)'; g.fillRect(X0, RY + i * RH, (r[2] - X0) * e, RH); }); },
  over(l) {
    head('의사록 속 위원들은 *긴축* 쪽에 모여 있다', l);
    WHO.forEach((r, i) => { const q = l - 1 - i * 1.75, y = RY + i * RH + 65; txt(r[0], X0 + 28, y, 38, { w: 700, a: inA(q, 0) }); txt(r[1], X0 + 330 - (i > 3 ? 90 : 0), y, i === 5 ? 28 : 33, { w: 500, a: inA(q, 0.3) }); });
    txt('칸의 길이는 의사록 표현의 순서이며 실제 인원수가 아님', X0, 976, 28, { col: dim(0.7), a: inA(l, 3) });
  },
};
/* ---------- 3 · dot plot and path ---------- */
const F3 = frame({ x0: X0, x1: 1080, y0: 330, y1: 880, v0: 4, v1: 5.1, ticks: [4.25, 4.5, 4.75, 5], fmt: (v) => v.toFixed(2) + '%' });
const P3 = { now: 120, jan: 380, mar: 620, end: 1080 };
const S3 = {
  b: 40, n: 15.2, name: '연준 의사록',
  line: memo(() => { const y = F3.Y; return poly([[P3.now, y(4.25)], [P3.jan, y(4.25)], [P3.jan, y(4.5)], [P3.mar, y(4.5)], [P3.mar, y(4.75)], [P3.end, y(4.75)]]); }),
  under(l) {
    F3.draw(inA(l, 0.5)); const y = F3.Y, e = outExpo((l - 6) / 1.4);
    for (const [x, s] of [[P3.now + 60, '지금'], [P3.jan, '1월'], [P3.mar, '3월'], [P3.end - 60, '2027년 말']]) txt(s, x, 924, 28, { al: 'center', col: dim(0.7), a: inA(l, 0.7) });
    if (e > 0) { seg(850, y(4.75), 850, lerp(y(4.75), y(5), e), dim(0.75), 4, [10, 9]); seg(850, y(5), lerp(850, P3.end, e), y(5), dim(0.75), 4, [10, 9]); }
  },
  over(l) {
    head('2027년에도 *50bp* 더, 8명은 75bp', l);
    const y = F3.Y; txt('금리선물은 1월과 3월에', P3.jan + 18, y(4.33), 30, { w: 600, a: inA(l, 2.2) }); txt('각각 25bp 인상을 이미 반영', P3.jan + 18, y(4.33) + 38, 30, { w: 600, a: inA(l, 2.5) });
    txt('점도표 중간값', P3.end - 10, y(4.75) + 44, 30, { w: 700, al: 'right', a: inA(l, 3.5) }); txt('75bp를 본 위원들', P3.end - 10, y(5) - 20, 30, { w: 600, al: 'right', a: inA(l, 6.6) });
    // 18 participants
    const ox = 1290, oy = 392, s = 88; txt('점도표를 낸 18명', ox - 26, 330, 30, { w: 600, a: inA(l, 4) });
    for (let i = 0; i < 18; i++) { const q = l - 4 - i * 0.09, x = ox + (i % 6) * s, yy = oy + Math.floor(i / 6) * s, e = outExpo(q / 0.7), f = i < 8 ? outExpo((l - 6 - i * 0.1875) / 0.5) : 0; if (e > 0) fade(e, () => { dot(x, yy, 25, null, dim(0.55)); if (f > 0) dot(x, yy, 26.5 * f, ink()); }); }
    fade(inA(l, 7.6), () => { txt('18명 중 8명', ox - 26, 672, 48, { w: 700 }); txt('2027년 75bp 인상을 예상', ox - 26, 716, 30, { col: dim(0.8) }); });
    fade(inA(l, 9.5), () => { seg(ox - 26, 762, X1, 762); txt('11월 근원 PCE', ox - 26, 808, 30, { col: dim(0.8) }); txt('3.4%', X1, 814, 48, { w: 700, al: 'right' }); txt('전년 대비, 2023년 말 이후 최고', ox - 26, 846, 28, { col: dim(0.72) }); });
    txt('로젠그렌 전 보스턴 연은 총재는 세 차례 인상이 더 유력하다고 봤다', X0, 976, 30, { col: dim(0.78), a: inA(l, 11) });
  },
};
/* ---------- 4 · break: zero ---------- */
const ring = memo(() => { const o = new Float32Array(N * 2); for (let i = 0; i < N; i++) { const a = Math.PI * 0.5 + (i / (N - 1)) * TAU; o[i * 2] = 540 + Math.cos(a) * 185; o[i * 2 + 1] = 520 + Math.sin(a) * 265; } return o; });
const S4 = {
  b: 56, n: 8, name: '연준 의사록', dark: true, line: ring,
  over(l) {
    txt('명', 768, 780, 84, { w: 600, a: inA(l, 1) });
    txt('주식시장이 조정을 받았는데도', 960, 370, 34, { col: dim(0.8), a: inA(l, 0.5, 1) });
    kin('금융여건이 제약적이라고 본 위원', 960, 436, 50, l - 1, { w: 600, gap: 0.3, dur: 1.2 });
    kin('주가가 빠져도 연준이 구해 주는', 960, 610, 44, l - 3.6, { w: 500, gap: 0.25, dur: 1.2 });
    kin('*‘연준 풋’은* 당분간 기대하기 어렵다', 960, 680, 56, l - 4.4, { w: 700, gap: 0.3, dur: 1.2, hi: 0.5 });
  },
};
const S5 = {
  b: 64, n: 7, name: '연준 의사록', dark: true, line: memo(() => flat(560, X0, X1)),
  over(l) {
    txt('새해에 바뀌는 투표권', X0, 300, 32, { col: dim(0.78), a: inA(l, 0) });
    kin('카시카리, 로건, 해맥', X0, 420, 72, l - 0.3, { gap: 0.4, w: 600 }); txt('강경 매파가 내려놓는다', X0, 486, 32, { col: dim(0.8), a: inA(l, 1.2) });
    kin('새로 들어오는 위원들도 모두 *매파* 쪽', X0, 690, 60, l - 2, { gap: 0.2 });
    kin('1분기에 완화로 돌아설 가능성은 없다고 보고 대응', X0, 800, 44, l - 3.6, { gap: 0.16, w: 500 });
  },
};
/* ---------- 5 · the 10-year ---------- */
const F6 = frame({ x1: 1440, v0: 3.6, v1: 5.45, ticks: [4, 4.4, 4.8, 5.2], fmt: (v) => v.toFixed(1) + '%' }); const M6 = months(MX10, 759, F6);
const L6 = memo(() => series(Y10, (p) => lerp(F6.x0, F6.x1, p / 759), F6.Y)), ptOf = (P, u) => { const i = Math.round(u * (N - 1)); return [P[i * 2], P[i * 2 + 1]]; };
const S6 = {
  b: 72, n: 16, name: '금리', line: L6,
  under(l, B) { F6.draw(inA(l, 0.4)); fade(inA(l, 0.4), () => M6.forEach(([x, s]) => txt(s, x, 924, 28, { al: 'center', col: dim(0.66) }))); wash(L6(), F6.y1, ride(l, 1, 2.4), 'rgba(20,24,33,.10)'); },
  over(l, B, K) {
    head('미국 10년물, 여전히 *5% 위*에 있다', l, '2026년 미국 국채 10년물 금리');
    const p = ride(l, 1, 2.4), P = L6(), i = Math.round(p * (Y10.length - 1)), [x, y] = headDot(P, p, K, l);
    const lo = ptOf(P, 0.137), hi = ptOf(P, 0.76); note(lo[0], lo[1], '3.94%', null, inA(p, 0.15, 0.06), { up: false, len: 30 }); note(hi[0], hi[1], '5.30%', '10월 고점', inA(p, 0.78, 0.05), { up: true, len: 22, size: 32 });
    num(Y10[i], X1, 420, 62, { dec: 2, suf: '%', al: 'right', w: 700, a: inA(l, 1) }); 
    if (l > 11) { txt('지금', X1, 486, 30, { al: 'right', col: dim(0.8), a: inA(l, 11.2) }); txt('5.06~5.07%', X1, 526, 34, { w: 700, al: 'right', a: inA(l, 11.2) }); txt('헤드라인 물가가 6년 가까이 2%를 넘었으니 장기금리에 프리미엄이 붙는 것은 자연스럽다', X0, 976, 30, { col: dim(0.78), a: inA(l, 11.5) }); }
  },
};
/* ---------- 6 · how far rates have moved, and the curve ---------- */
const BP = [['2년물', '올해 상승폭', 140, '약 +140bp', '내년 상반기 두 차례 인상을 이미 반영'], ['30년물', '5년 평균과의 차이', 100, '+100bp 넘게', '현재 5.5% 부근']];
const B7 = 850, bx = (i) => 240 + i * 640, bw = 300, bh = (v) => v * 3.5;
const S7 = {
  b: 88, n: 8, name: '금리',
  line: memo(() => { const p = [[X0, B7]]; BP.forEach((r, i) => p.push([bx(i), B7], [bx(i), B7 - bh(r[2])], [bx(i) + bw, B7 - bh(r[2])], [bx(i) + bw, B7])); p.push([X1, B7]); return poly(p); }),
  under(l) { BP.forEach((r, i) => { const e = outExpo((l - 0.6 - i * 1.5) / 1); g.fillStyle = 'rgba(20,24,33,.12)'; g.fillRect(bx(i), B7 - bh(r[2]) * e, bw, bh(r[2]) * e); }); },
  over(l) {
    head('짧은 금리도, 긴 금리도 *높다*', l);
    BP.forEach((r, i) => { const q = l - 0.8 - i * 1.5, x = bx(i) + bw + 34, y = B7 - bh(r[2]); txt(r[0], bx(i) + bw / 2, B7 + 48, 32, { w: 700, al: 'center', a: inA(q, 0) }); txt(r[1], x, y + 34, 30, { col: dim(0.78), a: inA(q, 0) }); txt(r[3], x, y + 88, 46, { w: 700, a: inA(q, 0.2) }); const t = r[4].length > 14 ? ['내년 상반기 두 차례', '인상을 이미 반영'] : [r[4]]; t.forEach((s, k) => txt(s, x, y + 138 + k * 38, 30, { a: inA(q, 0.5), col: dim(0.82) })); });
    txt('막대 높이는 bp, 같은 눈금', X0, 976, 28, { col: dim(0.7), a: inA(l, 2) });
  },
};
const curve = (y0, y1, k) => { const p = []; for (let i = 0; i <= 80; i++) { const u = i / 80; p.push([lerp(X0 + 40, 1060, u), lerp(y0, y1, 1 - Math.pow(1 - u, k))]); } return poly(p); };
const cvF = memo(() => curve(640, 560, 1.8)), cvS = memo(() => curve(680, 400, 1.8));
const S8 = {
  b: 96, n: 7, name: '금리', line: (l) => (l < 2 ? cvF() : morph(cvF(), cvS(), l - 2, 1.4, 0)),
  under(l) { fade(inA(l, 0.3), () => { seg(X0, 800, 1090, 800, dim(0.35)); txt('단기', X0 + 40, 844, 30, { col: dim(0.75) }); txt('장기', 1060, 844, 30, { col: dim(0.75), al: 'right' }); }); if (l > 2) { g.save(); g.setLineDash([10, 10]); g.globalAlpha *= 0.55; const P = cvF(); g.strokeStyle = ink(); g.lineWidth = 3; g.beginPath(); for (let i = 0; i < N; i++) g.lineTo(P[i * 2], P[i * 2 + 1]); g.stroke(); g.restore(); } },
  over(l) {
    head('평탄해질 줄 알았던 곡선이 *가팔라졌다*', l);
    txt('시장의 예상', 1076, 570, 30, { col: dim(0.75), a: inA(l, 0.6) }); txt('실제 12월', 1076, 410, 32, { w: 700, a: inA(l, 2.6) }); txt('수익률곡선 개념도, 수치가 아님', X0, 976, 28, { col: dim(0.7), a: inA(l, 1) });
    fade(inA(l, 3.4), () => { seg(1330, 330, 1330, 850); txt('투기세력 포지션 (CFTC)', 1376, 358, 30, { col: dim(0.78) }); });
    [['미국채 5년물 숏', '4월 이후', '최대', 3.6], ['달러 롱', '11월 초 이후', '최대', 4.6]].forEach(([a, b, c, t], i) => { const y = 460 + i * 220; txt(a, 1376, y, 34, { w: 600, a: inA(l, t) }); txt(`${b} ${c}`, 1376, y + 64, 50, { w: 700, a: inA(l, t + 0.15) }); });
  },
};
/* ---------- 7 · stocks: down, but thin ---------- */
const IDX = [['S&P 500', -0.8, '사흘 연속 하락'], ['나스닥 100', -0.7, ''], ['필라델피아 반도체', -1.5, '']], Z9 = 400, ix = (i) => 210 + i * 260;
const S9 = {
  b: 104, n: 12, name: '주식', line: memo(() => flat(Z9, X0, 940)),
  under(l) { IDX.forEach((r, i) => { const e = outExpo((l - 0.5 - i * 0.75) / 1); bar(ix(i), Z9, 130, -r[1] * 250 * e, BLUE, 6, 'b'); }); },
  over(l) {
    head('내렸지만, 거래가 *얇았다*', l);
    IDX.forEach((r, i) => { const q = l - 0.5 - i * 0.75, x = ix(i) + 65; txt(r[0], x, Z9 - 28, 30, { w: 600, al: 'center', a: inA(q, 0) }); num(r[1] * outExpo(q / 1), x, Z9 + -r[1] * 250 + 52, 42, { dec: 1, suf: '%', al: 'center', w: 700, a: inA(q, 0.1) }); if (r[2]) txt(r[2], x, Z9 + -r[1] * 250 + 90, 29, { al: 'center', col: dim(0.78), a: inA(q, 0.4) }); });
    // volume against its 20-day average
    const x = 1080, w = 720, e = outExpo((l - 3.5) / 1.2); fade(inA(l, 3), () => { txt('거래량', x, 330, 30, { w: 600 }); g.fillStyle = 'rgba(20,24,33,.10)'; g.fillRect(x, 356, w, 58); txt('20일 평균', x + w, 446, 28, { al: 'right', col: dim(0.72) }); });
    bar(x, 356, w * 0.41 * e, 58, INK, 6); num(41 * e, x + w * 0.41 + 22, 402, 44, { suf: '%', w: 700, a: inA(l, 3.5) });
    // share of stocks down more than 2%
    fade(inA(l, 5.5), () => txt('2% 넘게 빠진 종목', x, 540, 30, { w: 600 })); const c = 30; for (let i = 0; i < 100; i++) { const q = outExpo((l - 5.5 - i * 0.012) / 0.5), xx = x + 12 + Math.floor(i / 10) * c, yy = 584 + (i % 10) * c; if (q > 0) dot(xx, yy, 11 * q, i < 14 && l > 6.75 + i * 0.05 ? BLUE : 'rgba(20,24,33,.15)'); }
    num(14 * outExpo((l - 6.75) / 1), x + 350, 690, 110, { suf: '%', w: 700, a: inA(l, 6.75) });
    txt('과도하게 해석할 필요는 없다', x + 350, 760, 32, { col: dim(0.85), a: inA(l, 8) });
  },
};
/* ---------- 8 · S&P 500 and the 200-day ---------- */
const F10 = frame({ x1: 1180, v0: 6000, v1: 7950, ticks: [6400, 6800, 7200, 7600], fmt: (v) => v.toLocaleString('en-US') }), M10 = months(MXSP, 774, F10);
const L10 = memo(() => series(SPX, (p) => lerp(F10.x0, F10.x1, p / 774), F10.Y)), A10 = memo(() => series(MA200, (p) => lerp(F10.x0, F10.x1, ((p / 159) * 771) / 774), F10.Y));
const S10 = {
  b: 116, n: 15.2, name: '주식', line: L10,
  under(l) { F10.draw(inA(l, 0.4)); fade(inA(l, 0.4), () => M10.forEach(([x, s]) => txt(s, x, 924, 28, { al: 'center', col: dim(0.66) }))); const p = ride(l, 1, 1.8); wash(L10(), F10.y1, p, 'rgba(20,24,33,.09)'); const A = A10(), n = Math.floor(p * (N - 1)); if (n > 1) { g.save(); g.strokeStyle = '#B4531A'; g.lineWidth = 4; g.setLineDash([12, 8]); g.beginPath(); for (let i = 0; i <= n; i++) g.lineTo(A[i * 2], A[i * 2 + 1]); g.stroke(); g.restore(); } },
  over(l, B, K) {
    head('S&P 500, *200일선*에서 오락가락', l, '2026년 S&P 500 지수');
    const p = ride(l, 1, 1.8), P = L10(), [x, y] = headDot(P, p, K, l), hi = ptOf(P, 0.763), lo = ptOf(P, 0.237);
    note(lo[0], lo[1], '3월 말 저점', null, inA(p, 0.27, 0.05), { up: false, len: 26, size: 30 }); note(hi[0], hi[1], '10월 고점', null, inA(p, 0.78, 0.05), { up: true, len: 20, size: 30 });
    txt('200일선', ptOf(A10(), 0.5)[0] + 10, ptOf(A10(), 0.5)[1] + 48, 30, { w: 700, a: inA(p, 0.5, 0.08) });
    // correlation meter
    fade(inA(l, 8), () => {
      const cx = 1376, cy = 560, w = 400; seg(1330, 330, 1330, 880);
      txt('2년물 금리와 S&P 500', cx, cy - 170, 32, { w: 600 }); txt('30일 상관계수', cx, cy - 126, 30, { col: dim(0.75) }); num(0.79 * outExpo((l - 8.5) / 1.4), cx, cy + 6, 120, { dec: 2, w: 700 }); txt('5년 만에 가장 높다', cx, cy + 66, 32, { w: 600 });
      seg(cx, cy + 170, cx + w, cy + 170, dim(0.4), 4); seg(cx + w / 2, cy + 158, cx + w / 2, cy + 182, dim(0.5), 2); const m = lerp(0.5, 0.895, outExpo((l - 8.5) / 1.4)); dot(cx + w * m, cy + 170, 13, LIME, ink()); [['-1', 0], ['0', 0.5], ['+1', 1]].forEach(([s, u]) => txt(s, cx + w * u, cy + 222, 28, { al: 'center', col: dim(0.75) }));
    });
    txt('며칠 남았지만, 4년 연속 연간 상승으로 한 해를 마칠 전망', X0, 976, 30, { col: dim(0.78), a: inA(l, 11.5) });
  },
};
const S11 = { b: 132, n: 4, name: '주식', dark: true, line: (l) => { const o = flat(640, X0, X1); for (let i = 0; i < N; i++) { const u = i / N; o[i * 2 + 1] += Math.sin(u * 22 - l * 2.4) * 34 * Math.sin(u * Math.PI); } return o; }, over(l) { kin('그동안 주가는 실적보다', X0, 400, 60, l, { w: 400, gap: 0.2 }); kin('*금리에* 끌려 움직였다', X0, 496, 84, l - 0.7, { w: 700, gap: 0.3, hi: 0.5 }); } };
/* ---------- 9, 10 · growth stocks ---------- */
const TR = 34, TY = 268, ZX = 760, day = STOCKS.map((r, i) => i), yr = STOCKS.map((r, i) => i).filter((i) => STOCKS[i][4] !== null).sort((a, b) => STOCKS[b][4] - STOCKS[a][4]);
function table(l, turn, m0 = l) { // turn: 0 yesterday, 1 the year
  STOCKS.forEach((r, i) => {
    const gone = r[4] === null, t = gone ? turn : outExpo((turn * 3 - i * 0.05) / 1.9), slot = lerp(i, gone ? i : yr.indexOf(i), t), y = TY + slot * TR, e = outExpo((l - 0.3 - i * 0.13) / 0.8), v = lerp(r[1], r[4] || 0, t), px = lerp(r[1] * 62, (r[4] || 0) * 1.75, t) * e, a = (gone ? 1 - smooth(turn * 3) : 1) * inA(l, 0.2 + i * 0.13, 0.4);
    fade(a, () => {
      const mk = turn < 0.5 ? r[5] === 's' : r[5] === 'c'; if (mk) { const m = (turn < 0.5 ? outExpo((m0 - 4) / 0.8) : outExpo((m0 - 4.2) / 0.8)); if (m > 0) { const w = width(r[0], 25, 600) + 14; g.fillStyle = LIME; g.fillRect(X0 - 6, y + 2, w * m, TR - 5); } }
      txt(r[0], X0, y + 26, 25, { w: 600 }); bar(ZX, y + 5, px, TR - 10, px < 0 ? BLUE : RED, 4, px < 0 ? 'l' : 'r'); num(v, px < 0 ? ZX + px - 10 : ZX + px + 10, y + 26, 25, { dec: 1, sign: true, w: 600, al: px < 0 ? 'right' : 'left' });
    });
  });
}
const vline = memo(() => poly([[ZX, TY - 14], [ZX, TY + 22 * TR + 8]])), RX = 1230;
const legend = (a, mark) => fade(a, () => { bar(RX, 268, 34, 22, RED); txt('상승', RX + 46, 289, 29); bar(RX + 130, 268, 34, 22, BLUE); txt('하락', RX + 176, 289, 29); g.fillStyle = LIME; g.fillRect(RX + 260, 268, 34, 22); txt(mark, RX + 306, 289, 29); });
function facts(l, rows) { rows.forEach(([t, a, b, c], i) => { const y = 400 + i * 190; fade(inA(l, t), () => { seg(RX, y - 44, X1, y - 44); txt(a, RX, y, 30, { col: dim(0.78) }); txt(b, RX, y + 54, 37, { w: 700 }); if (c) txt(c, RX, y + 98, 30, { col: dim(0.82) }); }); }); }
const S12 = {
  b: 136, n: 15, name: '성장주', line: vline,
  under(l) { table(l, 0); },
  over(l) {
    head('보안은 *오르고,* 반도체는 내렸다', l); txt('주요 성장주 전일 등락, %', X0, 226, 30, { col: dim(0.72), a: inA(l, 1) }); legend(inA(l, 1), '보안, 팔란티어');
    facts(l, [[5, '이번 주말 발효', '미국의 대중 반도체 규제', '엔비디아, 메타 등이 약세를 보인 배경'], [7.5, '중국의 대응', '제한적 대응부터', '큰 보복 카드는 아껴 둘 것으로 알려졌다'], [10, '팔란티어, 사상 최고가', '메이븐 연간반복매출 10억 달러 초과', '국방부 AI 플랫폼 계약에 대한 분석']]);
  },
};
const S13 = { b: 152, n: 14, name: '성장주', line: vline, under: (l) => table(9, clamp(l / 3), l) };
S13.over = (l) => {
  head('한 해로 넓히면 *그림이* 다르다', l); txt('주요 성장주 2026년 등락, %', X0, 226, 30, { col: dim(0.72), a: inA(l, 1) }); legend(1, '반도체');
  facts(l, [[4.5, '반도체 안에서도 갈렸다', '샌디스크 +188%, 마이크론 +145%', '엔비디아는 -26%'], [7, '보안은 한 해로 봐도 강했다', '팔로알토 +184%', '클라우드플레어 +112%'], [9, '소프트웨어는 부진했다', '-41%에서 -47%', '서비스나우, 어도비, 세일즈포스, 오라클']]);
  ['SK하이닉스ADR과 스페이스X는', '원문에 2026년 수치가 없어 제외'].forEach((q, i) => txt(q, RX, 944 + i * 36, 27, { col: dim(0.7), a: inA(l, 3) }));
};
/* ---------- 11 · factors and free cash flow ---------- */
const beam = (k) => poly([[330, 560 - 130 * k], [960, 560], [1590, 560 + 130 * k]]);
const S14 = {
  b: 166, n: 8, name: '성장주', line: (l) => beam(outExpo((l - 1) / 2)),
  under(l) { g.save(); g.globalAlpha *= inA(l, 0.3); g.fillStyle = dim(0.16); g.beginPath(); g.moveTo(960, 566); g.lineTo(1040, 740); g.lineTo(880, 740); g.closePath(); g.fill(); g.restore(); },
  over(l) {
    head('올해 강했던 것은 성장이 아니라 *가치였다*', l, '2026년 미국 증시의 팩터 성과, 방향만 나타낸 그림', 1); const k = outExpo((l - 1) / 2);
    fade(inA(l, 0.6), () => { txt('가치', 330, 560 - 130 * k - 78, 60, { w: 700, al: 'center' }); txt('배당, 이익수익률', 330, 560 - 130 * k - 34, 30, { al: 'center', col: dim(0.8) }); txt('성장', 1590, 560 + 130 * k + 84, 60, { w: 700, al: 'center' }); txt('가장 부진했던 팩터', 1590, 560 + 130 * k + 128, 30, { al: 'center', col: dim(0.8) }); });
    kin('이익 성장도 중요하지만, 돈을 대고 나서 얼마나 현금이 남느냐', CX, 900, 40, l - 3.5, { w: 600, gap: 0.12, al: 'center' });
  },
};
const FB = 820, FW = 300, FX = [330, 780, 1230], FCF = [[FB, 420], [420, 650], [FB, 650]];
const S15 = {
  b: 174, n: 9, name: '성장주',
  line: memo(() => poly([[X0, FB], [FX[0], FB], [FX[0], 420], [FX[1] + FW, 420], [FX[1] + FW, 650], [FX[2] + FW, 650], [FX[2] + FW, FB], [X1, FB]])),
  under(l) { [[0, 'rgba(20,24,33,.13)', 0.3], [1, 'rgba(20,24,33,.32)', 1.3], [2, LIME, 2.5]].forEach(([i, c, t]) => { const e = outExpo((l - t) / 1), [a, b] = FCF[i]; g.fillStyle = c; g.fillRect(FX[i], Math.min(a, lerp(a, b, e)), FW, Math.abs(b - a) * e); }); },
  over(l) {
    head('내년 성장주는 PER보다 *FCF에서* 갈린다', l);
    [['벌어들인 이익', 0.4, 500, INK], ['CAPEX', 1.4, 548, INK], ['남는 현금, FCF', 2.6, 748, INK]].forEach(([s, t, y, c], i) => txt(s, FX[i] + FW / 2, y, 34, { w: 700, al: 'center', col: c, a: inA(l, t) }));
    txt('개념도, 수치가 아님', X0, 876, 28, { col: dim(0.7), a: inA(l, 1) }); txt('AI 투자가 옛 통신 버블 같다면 성장주의 겨울은 길겠지만, 그건 너무 나간 얘기라고 본다', X0, 960, 31, { w: 600, a: inA(l, 4.2) });
  },
};
/* ---------- 12 · dollar ---------- */
const F16 = frame({ x1: 1180, v0: 88, v1: 114, ticks: [90, 95, 100, 105, 110] }), L16 = memo(() => series(DXY, (p) => lerp(F16.x0, F16.x1, p / 72), F16.Y));
const S16 = {
  b: 184, n: 16, name: '달러', line: L16,
  under(l) { F16.draw(inA(l, 0.4)); fade(inA(l, 0.4), () => yrs(72, 0, F16).forEach(([x, s]) => txt(s, x, 924, 28, { al: 'center', col: dim(0.66) }))); wash(L16(), F16.y1, outExpo(l / 2 - 0.3) * 0.5 + 0.5 * outExpo((l - 2) / 1.6), 'rgba(20,24,33,.10)'); },
  over(l, B, K) {
    head('달러는 *2024년 이후* 가장 좋은 한 해', l, '달러지수, 월간'); const P = L16(), p = outExpo(l / 2 - 0.3) * 0.5 + 0.5 * outExpo((l - 2) / 1.6), [x, y] = headDot(P, p, K, l);
    txt('약 107', x - 26, y - 6, 34, { w: 700, al: 'right', a: inA(l, 3.4) });
    fade(inA(l, 4), () => seg(1330, 330, 1330, 880));
    fade(inA(l, 4), () => { txt('엔화', 1376, 380, 30, { w: 600, col: dim(0.8) }); txt('달러당 162엔을 넘었다', 1376, 436, 42, { w: 700 }); txt('계속 약세', 1376, 482, 30, { col: dim(0.8) }); });
    fade(inA(l, 6), () => { txt('원화', 1376, 590, 30, { w: 600, col: dim(0.8) }); txt('나홀로 강세', 1376, 646, 42, { w: 700 }); txt('랠리가 언제 꺾일지는 모른다', 1376, 692, 30, { col: dim(0.8) }); });
    fade(inA(l, 8), () => { txt('내년', 1376, 800, 30, { w: 600, col: dim(0.8) }); txt('당분간 강달러 지속', 1376, 856, 42, { w: 700 }); });
  },
};
/* ---------- 13 · Korea CPI ---------- */
const F17 = frame({ x1: 1180, v0: 0, v1: 6.6, ticks: [0, 2, 4, 6], fmt: (v) => v + '%' }), L17 = memo(() => series(KCPI, (p) => lerp(F17.x0, F17.x1, p / 71), F17.Y));
const S17 = {
  b: 200, n: 11, name: '한국 물가', line: L17,
  under(l) { F17.draw(inA(l, 0.4)); fade(inA(l, 0.4), () => yrs(71, 1, F17).forEach(([x, s]) => txt(s, x, 924, 28, { al: 'center', col: dim(0.66) }))); wash(L17(), F17.y1, ride(l, 0.75, 1.2), 'rgba(20,24,33,.10)'); },
  over(l, B, K) {
    head('한국 물가, 12월에 *예상을* 웃돌았다', l, '한국 소비자물가, 전년 대비'); const P = L17(), p = ride(l, 0.75, 1.2), [x, y] = headDot(P, p, K, l), hi = ptOf(P, 18 / 71); note(hi[0], hi[1], '6.3%', null, inA(p, 0.27, 0.05), { len: 8, size: 30 });
    // forecast against actual, then core
    fade(inA(l, 4), () => seg(1330, 330, 1330, 880));
    [['12월 소비자물가', '예상', 2.7, '실제', 2.9, 4.2], ['근원물가', '11월', 2.9, '12월', 3.0, 6]].forEach(([t, a, va, b, vb, q], i) => { const oy = 380 + i * 270, X = (v) => lerp(1400, 1760, (v - 2.6) / 0.5), e = outExpo((l - q - 0.5) / 0.8); fade(inA(l, q), () => { txt(t, 1376, oy, 32, { w: 700 }); seg(X(va), oy + 104, lerp(X(va), X(vb), e), oy + 104, ink(), 5); dot(X(va), oy + 104, 13, CUR, ink()); txt(`${a} ${va.toFixed(1)}%`, X(va), oy + 72, 30, { al: 'center', col: dim(0.8) }); }); fade(e, () => { dot(X(vb), oy + 104, 15, LIME, ink()); txt(`${b} ${vb.toFixed(1)}%`, X(vb), oy + 158, 34, { w: 700, al: 'center' }); }); });
    txt('에너지 영향을 빼도 기조적인 물가 압력이 남아 있다', X0, 976, 30, { col: dim(0.78), a: inA(l, 7) });
  },
};
const S18 = { b: 212, n: 4, name: '한국은행', dark: true, line: memo(() => flat(610, X0, X1)), over(l) { kin('1월 14일 금통위가', X0, 420, 64, l, { w: 400, gap: 0.25 }); kin('*고민스러운* 이유', X0, 530, 96, l - 0.8, { w: 700, gap: 0.3, hi: 0.5 }); } };
/* ---------- 14 · the rate gap ---------- */
const F19 = frame({ x0: X0, x1: 1100, y0: 320, y1: 880, v0: 3, v1: 5.1, ticks: [3.25, 4.25, 5], fmt: (v) => v.toFixed(2) + '%' }), G19 = { m: 480, e: 1100 };
const S19 = {
  b: 216, n: 12, name: '한국은행', line: memo(() => poly([[X0, F19.Y(4.25)], [G19.m, F19.Y(4.25)], [G19.m + 160, F19.Y(4.75)], [G19.e, F19.Y(4.75)]])),
  under(l) {
    F19.draw(inA(l, 0.4)); const y = F19.Y, e = outExpo((l - 1.5) / 1.4), x = lerp(X0, G19.e, e), up = (q, r) => (q < G19.m ? 4.25 : q > G19.m + 160 ? r : lerp(4.25, r, (q - G19.m) / 160));
    g.save(); g.beginPath(); g.rect(X0, 0, x - X0, H); g.clip(); g.fillStyle = 'rgba(20,24,33,.09)'; g.beginPath(); g.moveTo(X0, y(3.25)); g.lineTo(X0, y(4.25)); g.lineTo(G19.m, y(4.25)); g.lineTo(G19.m + 160, y(4.75)); g.lineTo(G19.e, y(4.75)); g.lineTo(G19.e, y(3.25)); g.closePath(); g.fill();
    seg(X0, y(3.25), G19.e, y(3.25), ink(), 6); g.strokeStyle = dim(0.7); g.lineWidth = 4; g.setLineDash([10, 9]); g.beginPath(); g.moveTo(G19.m, y(4.25)); g.lineTo(G19.m + 160, y(5)); g.lineTo(G19.e, y(5)); g.stroke(); g.restore();
    fade(inA(l, 0.6), () => { txt('지금', X0 + 40, 924, 28, { col: dim(0.7) }); txt('2027년', G19.e, 924, 28, { al: 'right', col: dim(0.7) }); });
  },
  over(l) {
    head('한은이 멈추면 *금리차가* 벌어진다', l); const y = F19.Y;
    txt('미국 4.25%', X0 + 24, y(4.25) - 24, 30, { w: 700, a: inA(l, 0.8) }); txt('한국 3.25%, 동결한다면', X0 + 24, y(3.25) + 44, 30, { w: 700, a: inA(l, 1.6) }); txt('+75bp', G19.e - 12, y(5) + 40, 30, { al: 'right', col: dim(0.8), a: inA(l, 2.6) }); txt('+50bp', G19.e - 12, y(4.75) + 42, 30, { al: 'right', w: 700, a: inA(l, 2.6) });
    const gap = (x, a, s, q) => fade(inA(l, q), () => { seg(x, y(3.25) - 8, x, y(a) + 8, ink(), 3); for (const [yy, d] of [[y(3.25) - 8, -1], [y(a) + 8, 1]]) { seg(x, yy, x - 9, yy + d * 12, ink(), 3); seg(x, yy, x + 9, yy + d * 12, ink(), 3); } txt(s, x + 22, y(3.72), 38, { w: 700 }); });
    gap(300, 4.25, '1.00%p', 1.8); gap(760, 4.75, '1.50~1.75%p', 3);
    const c = ['한미 금리차 확대', '달러 강세까지 겹친다', '원화 약세', '수입물가 상승', '다시 물가 자극'], cx = 1330; c.forEach((s, i) => { const q = l - 4 - i * 0.75, yy = 372 + i * 122; fade(inA(q, 0, 0.4), () => { dot(cx, yy - 13, 13, i === 4 ? LIME : CUR, ink()); txt(s, cx + 44, yy, i === 4 ? 42 : 36, { w: i === 4 ? 700 : 600 }); }); if (i) { const e = outExpo((q + 0.3) / 0.6); if (e > 0) seg(cx, yy - 122 + 4, cx, lerp(yy - 118, yy - 30, e), dim(0.6), 3); } });
    txt('올해 세 차례 인상, 금통위원의 6개월 전망 중간값은 3.5%. 다만 ‘추가 인상 가능성’ 문구는 뺐다', X0, 970, 28, { a: inA(l, 7) }); txt('반도체 수출은 기록적인데 가계 소비는 부진한, 불균형한 회복을 의식한 것으로 보인다', X0, 1006, 28, { col: dim(0.78), a: inA(l, 8) });
  },
};
/* ---------- 15 · January ---------- */
const CW = 240, CH = 104, CY0 = 290, cell = (d) => { const k = d + 5; return [X0 + (k % 7) * CW, CY0 + Math.floor(k / 7) * CH]; };
const EV = [[2, '반도체 규제 발효', 0.75], [3, '이번 주말', 0.95], [6, 'JOLTS 구인구직', 1.5], [8, '넌팜, 실업률', 2.25], [13, '미국 물가', 3], [14, '한국 금통위', 4], [28, 'FOMC', 4.75]];
const S20 = {
  b: 228, n: 12, name: '1월 일정', line: memo(() => poly([[X0, CY0 - 14], [X1, CY0 - 14]])),
  under(l) {
    for (let r = 0; r <= 6; r++) seg(X0, CY0 + r * CH, X1, CY0 + r * CH, dim(0.16 * inA(l, 0.2)));
    EV.forEach(([d, s, t]) => { const e = outExpo((l - t) / 0.7), [x, y] = cell(d - 1); if (e > 0) { g.fillStyle = d === 28 || d === 14 ? INK : LIME; g.fillRect(x + 3, y + 3, (CW - 6) * e, CH - 6); } });
  },
  over(l) {
    head('방향은 *1월* 물가와 고용이 가를 것', l, null); ['일', '월', '화', '수', '목', '금', '토'].forEach((s, i) => txt(s, X0 + i * CW + 16, CY0 - 32, 28, { col: dim(0.72), a: inA(l, 0.3) }));
    for (let d = 1; d <= 31; d++) { const [x, y] = cell(d - 1), ev = EV.find((q) => q[0] === d), on = ev && l > ev[2] + 0.1, c = on && (d === 28 || d === 14) ? BONE : ink(); txt(String(d), x + 16, y + 42, 32, { w: on ? 700 : 500, col: on ? c : dim(ev ? 0.9 : 0.5), a: inA(l, 0.1 + d * 0.02) }); if (ev) txt(ev[1], x + 16, y + 82, 30, { w: 700, col: c, a: inA(l, ev[2] + 0.15, 0.4) }); }
  },
};
/* ---------- 16 · close ---------- */
const S21 = {
  b: 240, n: 9, name: '연말 시장 점검', dark: true, line: (l) => { const o = flat(640); for (let i = 0; i < N; i++) { const x = o[i * 2]; o[i * 2 + 1] += Math.sin(x * 0.012 - l * 1.4) * 46 * Math.exp(-Math.pow((x - CX) / 520, 2)) * (1 - smooth((l - 3.5) / 3)); } return o; },
  over(l) {
    kin('어느 쪽이든, *연초에*', X0, 400, 60, l, { w: 400, gap: 0.3 }); kin('큰 방향성을 예상한다', X0, 510, 96, l - 0.9, { w: 700, gap: 0.3 });
    fade(inA(l, 3, 1), () => { txt('원문: 「같이 걸을까」에 실린 시장 글 (2026.12.31)', X0, 790, 30, { col: dim(0.8) }); txt('음악: Octet Up, 아울러 (made with Suno)', X0, 834, 30, { col: dim(0.8) }); txt('정보를 정리한 영상이며 투자 권유가 아닙니다', X0, 878, 30, { col: dim(0.8) }); });
  },
};

const SCENES = [S0, S1, S2, S3, S4, S5, S6, S7, S8, S9, S10, S11, S12, S13, S14, S15, S16, S17, S18, S19, S20, S21];
/* the grounds: [beat, colour]. On the last beat before each stop the light goes and the line is pulled taut. */
const GROUND = [[-9, NIGHT], [8, '#E5E9EB'], [55.2, NIGHT], [72, '#E2E1F0'], [103, NIGHT], [104, '#E9E6DD'], [131.2, NIGHT], [136, '#DCE8E6'], [151, NIGHT], [152, '#DCE8E6'], [183, NIGHT], [184, '#DDEBDD'], [200, '#F1E2DF'], [211, NIGHT], [216, '#F1E2DF'], [228, '#E5E9EB'], [240, NIGHT]];
const SHAPES = [];
for (const s of SCENES) { if (s === S1) gl4.forEach((f, i) => SHAPES.push([8 + i * 4, f])); else SHAPES.push([s.b, s.line]); }
for (const b of [71, 103, 151, 183, 211]) SHAPES.push([b, memo(() => flat(CY))]);
SHAPES.sort((a, b) => a[0] - b[0]);
let CUR = '#fff'; // the ground under the current scene
