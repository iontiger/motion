'use strict';
/* ============================================================
   SCENES — every frame is a pure function of time t.
   B = beatOf(t): beats on the track's grid (103.14 BPM, 4 per bar).
   Every entrance sits on a whole or half beat.

   Track map (beats): intro 0–32 (no kick) · groove 32–160 ·
   breakdown 160–176 · build 176–208 · peak 208–256 (hit on 252) ·
   quiet tail 256–281.
   ============================================================ */

/* ---------------- source data: 「주요 글로벌 셀사이드·바이사이드 2027 자산별 뷰 비교」 (작성 Grit) ---------------- */
const HOUSES = [
  { k: 'GS', name: '골드만삭스', short: '골드만', date: '11/12~16', col: '#4A8FD8', side: 0 },
  { k: 'MS', name: '모건스탠리', short: '모건', date: '11/15~30', col: '#7A35B0', side: 0 },
  { k: 'JPM', name: 'JP모건', short: 'JP모건', date: '11/24~12/7', col: '#17602C', side: 0 },
  { k: 'FID', name: '피델리티', short: '피델리티', date: '12월 멀티에셋', col: '#3C8C3F', side: 1 },
  { k: 'BLK', name: '블랙록', short: '블랙록', date: '12월 2027 전망', col: '#111111', side: 1 },
];
// stance per house: + 긍정, 0 중립, - 부정, n 의견 없음
const ASSET = {
  eq: { name: '주식 전체', st: '+++++' },
  us: { name: '미국 S&P 500', row: '미국 S&P', st: '+++++' },
  eu: { name: '유럽', st: '-++-0' },
  jp: { name: '일본 TOPIX', row: '일본', st: '++++0' },
  kr: { name: '한국 KOSPI', row: '한국', st: '+++0n', notes: { 4: 'EM은 비중확대' } },
  cn: { name: '중국', st: '+0+00' },
  ust: { name: '미 국채 10년', row: '미 국채 10Y', st: '+-000' },
  usd: { name: '달러', st: '-+++n', notes: { 4: '언급 없음' } },
  gold: { name: '금', st: '++++n', notes: { 4: '포지션 의견 없음' } },
  oil: { name: '원유 브렌트', row: '원유', st: '---+n', notes: { 3: '원자재 전체', 4: '전망치 없음' } },
};
const ORDER = ['eq', 'us', 'eu', 'jp', 'kr', 'cn', 'ust', 'usd', 'gold', 'oil'];

/* chapters (beats) */
const CH = [
  { n: '01', k: 'eq', b: 32, e: 48 },
  { n: '02', k: 'us', b: 48, e: 64 },
  { n: '03', k: 'eu', b: 64, e: 80 },
  { n: '04', k: 'jp', b: 80, e: 92 },
  { n: '05', k: 'kr', b: 92, e: 116 },
  { n: '06', k: 'cn', b: 116, e: 128 },
  { n: '07', k: 'ust', b: 128, e: 144 },
  { n: '08', k: 'usd', b: 144, e: 160 },
  { n: '09', k: 'gold', b: 176, e: 192 },
  { n: '10', k: 'oil', b: 192, e: 208 },
];
const BREAK = 160, MATRIX = 208, OUTRO = 256, END = 281.5;
const SECTS = [{ t: 0, name: '인트로' }]
  .concat(CH.slice(0, 8).map((c) => ({ t: timeOf(c.b), name: ASSET[c.k].row || ASSET[c.k].name })))
  .concat([{ t: timeOf(BREAK), name: '리스크' }])
  .concat(CH.slice(8).map((c) => ({ t: timeOf(c.b), name: ASSET[c.k].row || ASSET[c.k].name })))
  .concat([{ t: timeOf(MATRIX), name: '한 장 요약' }, { t: timeOf(OUTRO), name: '정리' }, { t: DUR, name: '', kind: 'end' }]);
const isDark = (B) => B < 32 || (B >= BREAK && B < 176) || (B >= MATRIX && B < OUTRO);

let ENERGY = null;
const energyAt = (t) => { if (!ENERGY) return 0.5; const i = clamp(Math.floor(t * 60), 0, ENERGY.length - 1); return ENERGY[i]; };
function loadImages() { return Promise.resolve(); }
let LAYOUTS = null;

/* beat envelope: the pulse sits on every beat */
const beatEnv = (B) => (B < 0 ? 0 : Math.exp(-fract(B) * SPB * 8));
const IMPACTS = [];
const impact = (...bs) => IMPACTS.push(...bs);
function impactEnv(B) { let v = 0; for (const b of IMPACTS) { const d = (B - b) * SPB; if (d >= 0 && d < 1) v = Math.max(v, Math.exp(-d * 6)); } return v; }
impact(4, 24, 32, 177, 178, 208, 252);
CH.forEach((c) => impact(c.b));

/* ---------------- type helpers ---------------- */
function fitSize(s, maxW, maxSize, w = 900, f = null) { return Math.min(maxSize, (maxW / textW(s, 100, w, null, f)) * 100); }
function slamIn(s, x, y, o, B, b0, from = 2.0) {
  if (B < b0) return 0;
  const p = pr(B, b0, b0 + 0.9), e = Ease.outExpo(p);
  const sc = lerp(from, 1, e);
  setFont(o.size, o.w || 800, o.ls, o.f);
  const L = layout(s), ox = o.align === 'left' ? L.w / 2 : o.align === 'right' ? -L.w / 2 : 0;
  g.save(); g.translate(x + ox, y); g.scale(sc, sc); g.rotate((1 - e) * (o.rot0 || -0.04));
  g.globalAlpha *= Math.min(1, p * 5);
  const w = text(s, 0, 0, Object.assign({}, o, { align: 'center' }));
  g.restore();
  return w;
}
function popIn(s, x, y, o, B, b0, dur = 0.9) {
  if (B < b0) return 0;
  const p = pr(B, b0, b0 + dur), sc = Ease.outBack(p, 2.2);
  setFont(o.size, o.w || 800, o.ls, o.f);
  const L = layout(s), ox = o.align === 'left' ? L.w / 2 : o.align === 'right' ? -L.w / 2 : 0;
  g.save(); g.translate(x + ox, y); g.scale(sc, sc);
  g.globalAlpha *= Math.min(1, p * 4);
  const w = text(s, 0, 0, Object.assign({}, o, { align: 'center' }));
  g.restore();
  return w;
}
function riseIn(s, x, y, o, B, b0, dur = 1) {
  if (B < b0) return 0;
  const e = Ease.outCubic(pr(B, b0, b0 + dur));
  return text(s, x, y + (1 - e) * (o.size || 40) * 0.5, Object.assign({}, o, { alpha: (o.alpha != null ? o.alpha : 1) * e }));
}
// highlighter stroke behind a span (x0..x1), sweeping in from the left
function marker(x0, x1, y, h, p, col = C.hi, a = 0.85) {
  if (p <= 0) return;
  const w = (x1 - x0 + 16) * Ease.outCubic(clamp(p));
  g.save(); g.globalAlpha *= a; g.fillStyle = col;
  g.beginPath();
  g.moveTo(x0 - 8, y - h * 0.42); g.lineTo(x0 - 8 + w, y - h * 0.48); g.lineTo(x0 - 8 + w + 4, y + h * 0.40); g.lineTo(x0 - 10, y + h * 0.46);
  g.closePath(); g.fill(); g.restore();
}
// text with highlighted substrings (marker sweeps at bm)
function hlText(s, x, y, o, B, b0, keys = [], bm = null, col = C.hi) {
  if (B < b0) return 0;
  const e = Ease.outCubic(pr(B, b0, b0 + 0.8));
  const yy = y + (1 - e) * o.size * 0.4;
  g.save(); g.globalAlpha *= e;
  const mb = bm == null ? b0 + 0.5 : bm;
  for (const k of keys) { const [a, z] = subRange(s, k, x, o); marker(a, z, yy + o.size * 0.04, o.size * 1.05, pr(B, mb, mb + 0.6), col); }
  const w = text(s, x, yy, o);
  g.restore();
  return w;
}
function wrapLines(s, maxW, size, w = 700, f = null) {
  setFont(size, w, null, f);
  const words = s.split(' '), out = [];
  let cur = '';
  for (const wd of words) {
    const tryS = cur ? cur + ' ' + wd : wd;
    if (layout(tryS).w > maxW && cur) { out.push(cur); cur = wd; } else cur = tryS;
  }
  if (cur) out.push(cur);
  return out;
}
// paragraph that reveals line by line
function para(s, x, y, maxW, o, B, b0, step = 0.25) {
  const lines = wrapLines(s, maxW, o.size, o.w || 700, o.f);
  const lh = o.lh || o.size * 1.38;
  lines.forEach((ln, i) => riseIn(ln, x, y + i * lh, Object.assign({ align: 'left' }, o), B, b0 + i * step, 0.8));
  return lines.length * lh;
}
function stamp(s, x, y, o, B, b0) {
  if (B < b0) return 0;
  const size = o.size || 60, f = o.f || 'han';
  const tw = textW(s, size, o.w || 800, o.ls, f), w = tw + size * 0.9, h = size * 1.5;
  const p = pr(B, b0, b0 + 0.6), e = Ease.outExpo(p), sc = lerp(1.9, 1, e);
  g.save(); g.translate(x, y); g.rotate(o.rot != null ? o.rot : -0.05); g.scale(sc, sc);
  g.globalAlpha *= Math.min(1, p * 4);
  const col = o.color || C.up;
  if (o.fill) { g.fillStyle = o.fill; rr(-w / 2, -h / 2, w, h, 12); g.fill(); }
  g.lineWidth = size * 0.08; g.strokeStyle = col; rr(-w / 2, -h / 2, w, h, 12); g.stroke();
  text(s, 0, f === 'han' ? size * 0.04 : 2, { size, w: o.w || 800, f, color: o.tc || col });
  g.restore();
  return w;
}
function chipIn(s, x, y, o, B, b0) {
  if (B < b0) return 0;
  const p = pr(B, b0, b0 + 0.7), sc = Ease.outBack(p, 2.4);
  setFont(o.size || 30, o.w || 700, o.ls, o.f);
  const L = layout(s), padX = o.padX != null ? o.padX : (o.size || 30) * 0.75, w = L.w + padX * 2 + (o.dot ? (o.size || 30) * 0.85 : 0);
  const cx = o.align === 'left' ? x + w / 2 : o.align === 'right' ? x - w / 2 : x;
  g.save(); g.translate(cx, y); g.scale(sc, sc); g.globalAlpha *= Math.min(1, p * 4);
  pill(s, 0, 0, Object.assign({}, o, { align: 'center' }));
  g.restore();
  return w;
}
// fade group in at a, out at z (beats)
function group(B, a, z, fn, o = {}) {
  if (B < a || B >= z) return;
  const ein = Ease.outExpo(pr(B, a, a + (o.din || 1)));
  const eout = Ease.inCubic(pr(B, z - (o.dout || 0.5), z));
  g.save();
  g.globalAlpha *= Math.min(1, ein * 1.5) * (1 - eout);
  g.translate((1 - ein) * (o.dx || 0) + eout * (o.dxo || 0), (1 - ein) * (o.dy != null ? o.dy : 40) - eout * (o.dyo != null ? o.dyo : 30));
  fn(ein, eout);
  g.restore();
}
const houseName = (i) => HOUSES[i].name;
// small house tag: coloured square + name
function houseTag(i, x, y, o = {}) {
  const size = o.size || 26, col = o.color || C.ink;
  g.fillStyle = HOUSES[i].col; rr(x, y - size * 0.42, size * 0.84, size * 0.84, 4); g.fill();
  if (o.dark) { g.strokeStyle = C.pS; g.lineWidth = 1.5; rr(x, y - size * 0.42, size * 0.84, size * 0.84, 4); g.stroke(); }
  return size * 1.2 + text(o.label || HOUSES[i].name, x + size * 1.2, y + 1, { size, w: o.w || 800, align: 'left', color: col });
}

/* ---------------- stance glyphs ---------------- */
const SCOL = { '+': C.up, '-': C.down, '0': C.neu, n: null };
const SWORD = { '+': '긍정', '-': '부정', '0': '중립', n: '의견 없음' };
function glyph(st, x, y, s, col) {
  g.fillStyle = col; g.strokeStyle = col;
  if (st === '+') { g.beginPath(); g.moveTo(x, y - s * 0.5); g.lineTo(x + s * 0.55, y + s * 0.42); g.lineTo(x - s * 0.55, y + s * 0.42); g.closePath(); g.fill(); }
  else if (st === '-') { g.beginPath(); g.moveTo(x, y + s * 0.5); g.lineTo(x + s * 0.55, y - s * 0.42); g.lineTo(x - s * 0.55, y - s * 0.42); g.closePath(); g.fill(); }
  else if (st === '0') { g.fillRect(x - s * 0.42, y - s * 0.14, s * 0.84, s * 0.28); }
  else { g.lineWidth = 3; g.setLineDash([5, 5]); g.beginPath(); g.arc(x, y, s * 0.4, 0, TAU); g.stroke(); g.setLineDash([]); }
}
function tally(st) { const t = { '+': 0, '0': 0, '-': 0, n: 0 }; for (const c of st) t[c]++; return t; }
function tallyLine(st) {
  const t = tally(st), parts = [];
  if (t['+']) parts.push(`긍정 ${t['+']}`); if (t['0']) parts.push(`중립 ${t['0']}`); if (t['-']) parts.push(`부정 ${t['-']}`); if (t.n) parts.push(`의견 없음 ${t.n}`);
  return parts.join(' · ');
}

/* ---------------- chapter header + house strip ---------------- */
const SX = (i) => 842 + i * 192 + (i >= 3 ? 36 : 0);
const SY = 118, SW = 180, SHH = 186;
function houseChip(i, st, x, y, B, b0, note, dark = false) {
  if (B < b0) return;
  const p = pr(B, b0, b0 + 0.7), sc = Ease.outBack(p, 2.0);
  g.save(); g.translate(x + SW / 2, y + SHH / 2); g.scale(sc, sc); g.translate(-(x + SW / 2), -(y + SHH / 2));
  g.globalAlpha *= Math.min(1, p * 4);
  g.fillStyle = dark ? C.inkL : C.white; rr(x, y, SW, SHH, 16); g.fill();
  g.strokeStyle = dark ? C.pF : C.inkF; g.lineWidth = 2; rr(x, y, SW, SHH, 16); g.stroke();
  g.fillStyle = HOUSES[i].col; rr(x + 18, y + 22, 18, 18, 4); g.fill();
  text(HOUSES[i].short, x + 46, y + 32, { size: 26, w: 800, align: 'left', color: dark ? C.paper : C.ink });
  // stance block wipes in half a beat later
  const q = Ease.outCubic(pr(B, b0 + 0.35, b0 + 0.85));
  const bx = x + 14, by = y + 62, bw = SW - 28, bh = 84;
  if (st === 'n') {
    g.strokeStyle = dark ? C.pS : C.inkS; g.lineWidth = 2.5; g.setLineDash([7, 6]); rr(bx, by, bw, bh, 10); g.stroke(); g.setLineDash([]);
    g.globalAlpha *= q;
    text('의견 없음', x + SW / 2, by + bh / 2, { size: 28, w: 700, color: dark ? C.pD : C.inkS });
  } else {
    g.save(); g.beginPath(); g.rect(bx, by, bw * q, bh); g.clip();
    g.fillStyle = SCOL[st]; rr(bx, by, bw, bh, 10); g.fill();
    glyph(st, bx + 40, by + bh / 2, 30, C.white);
    text(SWORD[st], bx + 70, by + bh / 2 + 1, { size: 38, w: 900, align: 'left', color: C.white });
    g.restore();
  }
  if (note) text(note, x + SW / 2, y + SHH - 20, { size: 21, w: 700, color: dark ? C.pD : C.inkD, alpha: q });
  g.restore();
}
function strip(B, k, b0, dark = false) {
  const a = ASSET[k];
  const la = Ease.outCubic(pr(B, b0 - 0.5, b0 + 0.5));
  g.save(); g.globalAlpha *= la;
  const lc = dark ? C.pD : C.inkD;
  text('셀사이드 · 글로벌 IB', SX(0), SY - 28, { size: 22, w: 800, align: 'left', color: lc });
  text('바이사이드 · 운용사', SX(3), SY - 28, { size: 22, w: 800, align: 'left', color: lc });
  g.fillStyle = dark ? C.pF : C.inkF; g.fillRect(SX(0), SY - 12, SX(2) + SW - SX(0), 2); g.fillRect(SX(3), SY - 12, SX(4) + SW - SX(3), 2);
  g.restore();
  for (let i = 0; i < 5; i++) houseChip(i, a.st[i], SX(i), SY, B, b0 + i * 0.5, a.notes && a.notes[i], dark);
}
function header(B, c) {
  const a = ASSET[c.k], b = c.b;
  // chapter number on a highlighter block
  const p = Ease.outExpo(pr(B, b, b + 0.6));
  marker(100, 100 + 118, 118, 64, p, C.hi, 1);
  text(c.n, 104, 120, { size: 58, f: 'ant', align: 'left', color: C.ink, alpha: p });
  text('/ 10', 186, 128, { size: 26, f: 'ant', align: 'left', color: C.inkS, alpha: p });
  const ns = fitSize(a.name, 680, 124, 800, 'han');
  slam(a.name, 100, 236, { size: ns, f: 'han', align: 'left', color: C.ink }, B, b, 0.4, 0.06, 2.2);
  // tally bar: one segment per house, sorted + 0 - n
  const st = a.st.split('').sort((x, y) => '+0-n'.indexOf(x) - '+0-n'.indexOf(y));
  st.forEach((s, i) => {
    const q = Ease.outExpo(pr(B, b + 2.5 + i * 0.12, b + 3.2 + i * 0.12));
    if (q <= 0) return;
    const x = 100 + i * 58, y = 318;
    if (s === 'n') { g.strokeStyle = C.inkS; g.lineWidth = 2; g.setLineDash([5, 4]); rr(x, y - 13, 50 * q, 26, 6); g.stroke(); g.setLineDash([]); }
    else { g.fillStyle = SCOL[s]; rr(x, y - 13, 50 * q, 26, 6); g.fill(); }
  });
  riseIn(tallyLine(a.st), 100 + 5 * 58 + 14, 320, { size: 28, w: 800, align: 'left', color: C.inkD }, B, b + 3);
}
// the shared frame of an asset chapter: header + strip, details drawn by fn
function chapter(B, c, fn) {
  group(B, c.b, c.e, () => {
    header(B, c);
    strip(B, c.k, c.b + 0.5);
    fn(c.b);
  }, { dy: 0, din: 0.01, dout: 0.5, dyo: 40 });
}

/* ---------------- detail components ---------------- */
// quote card: house tag, big line, small sub
function quoteCard(x, y, w, hi, big, sub, B, b0, o = {}) {
  if (B < b0) return;
  const p = pr(B, b0, b0 + 0.8), e = Ease.outBack(p, 1.6);
  const subL = sub ? wrapLines(sub, w - 56, 27, 600) : [];
  const bs = o.bs || fitSize(big, w - 56, 58, 800, 'han');
  const h = o.h || 96 + bs * 1.1 + subL.length * 38 + 26;
  g.save(); g.translate(x + w / 2, y + h / 2); g.scale(lerp(0.9, 1, e), lerp(0.9, 1, e)); g.rotate((1 - Ease.outExpo(p)) * 0.03); g.translate(-(x + w / 2), -(y + h / 2));
  g.globalAlpha *= Math.min(1, p * 4);
  g.fillStyle = 'rgba(23,21,15,0.12)'; rr(x + 8, y + 10, w, h, 18); g.fill();
  g.fillStyle = C.white; rr(x, y, w, h, 18); g.fill();
  g.fillStyle = o.edge || C.up; rr(x, y, 10, h, 5); g.fill();
  houseTag(hi, x + 30, y + 44, { size: 25 });
  if (o.tag) text(o.tag, x + w - 26, y + 45, { size: 23, w: 700, align: 'right', color: C.inkS });
  const mb = b0 + 0.5;
  if (o.keys) for (const k of o.keys) { const [a, z] = subRange(big, k, x + 28, { size: bs, f: 'han', align: 'left' }); marker(a, z, y + 98 + bs * 0.45, bs * 1.0, pr(B, mb, mb + 0.6), o.mcol || C.hi); }
  revealUp(big, x + 28, y + 98 + bs * 0.42, { size: bs, f: 'han', align: 'left', color: C.ink }, B, b0 + 0.15, 0.6, 0.025);
  subL.forEach((ln, i) => riseIn(ln, x + 30, y + 98 + bs * 1.1 + 18 + i * 38, { size: 27, w: 600, align: 'left', color: C.inkD }, B, b0 + 0.6 + i * 0.15, 0.8));
  g.restore();
}
// big target number with house label
function target(x, y, hi, num, sub, B, b0, o = {}) {
  if (B < b0) return;
  const p = pr(B, b0, b0 + 1.2), v = num * Ease.outExpo(p);
  const size = o.size || 150;
  const la = Ease.outCubic(pr(B, b0, b0 + 0.5));
  g.save(); g.globalAlpha *= la;
  houseTag(hi, x, y - size * 0.95, { size: 28 });
  g.restore();
  const pop = 1 + 0.08 * Math.exp(-Math.max(0, B - b0 - 1.0) * SPB * 10) * (B > b0 + 1 ? 1 : 0);
  g.save(); g.translate(x, y); g.scale(pop, pop);
  if (o.pre) text(o.pre, 0, -size * 0.28, { size: size * 0.42, f: 'ant', align: 'left', color: o.color || C.ink, alpha: la });
  numText(fmt(v, o.d || 0), o.pre ? size * 0.3 : 0, 0, { size, f: 'ant', align: 'left', color: o.color || C.ink, alpha: la });
  g.restore();
  if (sub) riseIn(sub, x, y + 46, { size: 28, w: 700, align: 'left', color: C.inkD }, B, b0 + 0.6);
}
// small "label: text" line with an ink tag
function tagLine(tag, s, x, y, B, b0, o = {}) {
  if (B < b0) return 0;
  const e = Ease.outExpo(pr(B, b0, b0 + 0.8));
  g.save(); g.globalAlpha *= Math.min(1, e * 1.5); g.translate((1 - e) * -60, 0);
  const tw = pill(tag, x, y, { size: o.ts || 26, w: 800, fill: o.tfill || C.ink, color: o.tcol || C.paper, align: 'left' });
  const sx = x + tw + 18;
  if (o.keys) for (const k of o.keys) { const [a, z] = subRange(s, k, sx, { size: o.size || 32, w: o.w || 700, align: 'left' }); marker(a, z, y + 2, (o.size || 32) * 1.1, pr(B, b0 + 0.5, b0 + 1.1), o.mcol || C.hi); }
  text(s, sx, y + 1, { size: o.size || 32, w: o.w || 700, align: 'left', color: o.color || C.ink });
  g.restore();
  return tw;
}
// two-sided split (긍정 vs 부정/중립)
function sidePanel(x, y, w, h, title, col, colL, items, B, b0, o = {}) {
  if (B < b0) return;
  const e = Ease.outExpo(pr(B, b0, b0 + 0.9));
  g.save(); g.globalAlpha *= Math.min(1, e * 1.4); g.translate((1 - e) * (o.from || -120), 0);
  const pulse = o.pulse ? 1 + 0.012 * beatEnv(B) : 1;
  g.translate(x + w / 2, y + h / 2); g.scale(pulse, pulse); g.translate(-(x + w / 2), -(y + h / 2));
  g.fillStyle = colL; rr(x, y, w, h, 22); g.fill();
  g.fillStyle = col; rr(x, y, w, 78, [22, 22, 0, 0]); g.fill();
  glyph(o.st || '+', x + 44, y + 39, 30, C.white);
  text(title, x + 78, y + 41, { size: 38, f: 'han', align: 'left', color: C.white });
  let yy = y + 124;
  items.forEach(([hi, big, sub], i) => {
    const a = b0 + 1 + i * (o.step || 1);
    const bs = fitSize(big, w - 68, o.bs || 46, 800, 'han');
    const L = sub ? wrapLines(sub, w - 68, 26, 600) : [];
    const ih = 44 + bs * 0.62 + (L.length ? 20 + L.length * 34 : 0) + (o.gap || 34);
    if (B >= a) {
      const q = Ease.outExpo(pr(B, a, a + 0.8));
      g.save(); g.globalAlpha *= q; g.translate((1 - q) * 40, 0);
      houseTag(hi, x + 34, yy, { size: 25 });
      text(big, x + 34, yy + 44, { size: bs, f: 'han', align: 'left', color: C.ink });
      L.forEach((ln, j) => text(ln, x + 36, yy + 44 + bs * 0.62 + 18 + j * 34, { size: 26, w: 600, align: 'left', color: C.inkD }));
      g.restore();
    }
    yy += ih;
  });
  g.restore();
}

/* ---------------- background: spreadsheet paper + beat cells + flute line ---------------- */
function background(B, t, F) {
  // light ↔ dark with a one-beat crossfade
  const d0 = isDark(B - 0.5), d1 = isDark(B);
  let k = d1 ? 1 : 0;
  if (d0 !== d1) {
    // find the switch beat
    const sw = [32, BREAK, 176, MATRIX, OUTRO].find((x) => B >= x && B < x + 0.5);
    if (sw != null) { const q = pr(B, sw, sw + 0.5); k = d1 ? q : 1 - q; }
  }
  fillAll(C.paper);
  if (k > 0) { g.globalAlpha = k; fillAll(C.night); g.globalAlpha = 1; }
  const gridCol = k > 0.5 ? 'rgba(242,237,227,0.045)' : 'rgba(23,21,15,0.05)';
  g.fillStyle = gridCol;
  for (let x = 40; x < W; x += 80) g.fillRect(x, 0, 1.5, H);
  for (let y = 20; y < H; y += 60) g.fillRect(0, y, W, 1.5);
  // one spreadsheet cell lights up on every beat
  if (B >= 0 && B < END) {
    const bi = Math.floor(B), e = Math.exp(-fract(B) * SPB * 5);
    for (let j = 0; j < 2; j++) {
      const cx = 40 + Math.floor(rnd(bi, 7 + j) * 23) * 80, cy = 20 + Math.floor(rnd(bi, 11 + j) * 17) * 60;
      g.fillStyle = k > 0.5 ? `rgba(255,216,74,${0.10 * e})` : `rgba(255,216,74,${0.32 * e})`;
      g.fillRect(cx, cy, 80, 60);
    }
  }
  // the flute: a thin breathing line along the bottom
  const amp = 6 + 26 * F.energy * (0.6 + 0.4 * F.beat);
  g.strokeStyle = k > 0.5 ? 'rgba(255,216,74,0.35)' : 'rgba(224,67,43,0.30)';
  g.lineWidth = 2.5; g.beginPath();
  for (let x = 0; x <= W; x += 12) {
    const y = H - 92 + Math.sin(x * 0.006 + t * 2.1) * amp * Math.sin(x * 0.0016 + 0.3) + Math.sin(x * 0.017 - t * 3.3) * amp * 0.25;
    x ? g.lineTo(x, y) : g.moveTo(x, y);
  }
  g.stroke();
}

/* ---------------- camera ---------------- */
function camera(B, t, F) {
  const imp = impactEnv(B);
  const z = 1 + F.beat * 0.003 + imp * 0.012;
  const sx = Math.sin(t * 0.23) * 4 + vnoise(t * 18, 1) * imp * 12, sy = Math.cos(t * 0.19) * 3 + vnoise(t * 18, 2) * imp * 12 + F.beat * 1.5;
  return { sx, sy, z, r: vnoise(t * 6, 3) * imp * 0.005 };
}

/* ---------------- HUD + beat bar ---------------- */
function drawHUD(B) {
  if (B < 32 || B >= END - 6) return;
  const dark = isDark(B);
  const a = Math.min(pr(B, 32, 34), 1 - pr(B, END - 8, END - 6));
  g.save(); g.globalAlpha = a * 0.75;
  text('2027 시장전망 · 셀사이드 3 × 바이사이드 2', 64, H - 42, { size: 22, w: 700, align: 'left', color: dark ? C.paper : C.ink });
  text('자료 정리 Grit', W - 64, H - 42, { size: 22, w: 700, align: 'right', color: dark ? C.paper : C.ink });
  g.restore();
}
function drawBeatBar(B) {
  if (B < 0 || B >= END - 2) return;
  const dark = isDark(B), y = H - 14;
  g.save();
  g.globalAlpha = 0.18; g.fillStyle = dark ? C.paper : C.ink; g.fillRect(0, y, W, 4);
  g.globalAlpha = 0.9; g.fillStyle = dark ? C.hi : C.up; g.fillRect(0, y, W * clamp(B / END), 4);
  const beat = Math.floor(B) % 4, fr = B - Math.floor(B);
  for (let i = 0; i < 4; i++) {
    const on = i === beat, s = on ? 1 + 0.7 * Math.exp(-fr * 6) : 1;
    g.globalAlpha = on ? 0.95 : 0.25;
    circle(W / 2 - 39 + i * 26, H - 44, 6 * s, on && i === 0 ? (dark ? C.hi : C.up) : dark ? C.paper : C.ink);
  }
  g.restore();
}

/* ============================================================
   INTRO (0–32): 2027 · five houses · ten assets · the legend
   ============================================================ */
function sIntro(B, t, F) {
  // 0–8: 2027, one digit a beat, then 시장전망
  group(B, 0, 8, () => {
    const s = '2027', size = 330;
    setFont(size, 900, null, 'ant');
    const L = layout(s), x0 = CX - L.w / 2;
    chars(s, CX, CY - 60, { size, f: 'ant', color: C.paper }, (i) => {
      const a = i, p = pr(B, a, a + 0.6);
      if (p <= 0) return false;
      return { y: (1 - Ease.outExpo(p)) * -260, s: lerp(1.6, 1, Ease.outExpo(p)), a: Math.min(1, p * 4), c: i === 3 ? C.hi : C.paper };
    });
    if (B >= 4) {
      const e = Ease.outExpo(pr(B, 4, 4.8));
      marker(CX - 250, CX + 250, CY + 190, 120, e, C.up, 1);
      slam('시장전망', CX, CY + 192, { size: 110, f: 'han', color: C.white }, B, 4, 0.35, 0.08, 2.4);
    }
    riseIn('주요 글로벌 셀사이드 · 바이사이드의 자산별 뷰 비교', CX, CY + 320, { size: 34, w: 700, color: C.pD }, B, 5.5);
  }, { dy: 0, din: 0.01, dout: 0.6, dyo: 60 });
  // 8–16: five houses
  group(B, 8, 16, () => {
    riseIn('누가 봤나', 160, 200, { size: 46, f: 'han', align: 'left', color: C.hi }, B, 8);
    riseIn('셀사이드 (글로벌 IB)', 160, 300, { size: 30, w: 800, align: 'left', color: C.pD }, B, 8.5);
    riseIn('바이사이드 (자산운용사)', 160 + 3 * 330 + 50, 300, { size: 30, w: 800, align: 'left', color: C.pD }, B, 11.5);
    HOUSES.forEach((h, i) => {
      const a = 9 + i * (i < 3 ? 1 : 1) + (i >= 3 ? 0.5 : 0), x = 160 + i * 330 + (i >= 3 ? 50 : 0), y = 360;
      if (B < a) return;
      const p = pr(B, a, a + 0.8), e = Ease.outBack(p, 1.8);
      g.save(); g.translate(x + 150, y + 160); g.scale(e, e); g.rotate((1 - Ease.outExpo(p)) * (i % 2 ? 0.08 : -0.08)); g.translate(-(x + 150), -(y + 160));
      g.globalAlpha *= Math.min(1, p * 4);
      g.fillStyle = h.col; rr(x, y, 300, 320, 22); g.fill();
      if (h.k === 'BLK') { g.strokeStyle = C.pS; g.lineWidth = 2; rr(x, y, 300, 320, 22); g.stroke(); }
      text(h.k, x + 28, y + 70, { size: 64, f: 'ant', align: 'left', color: 'rgba(255,255,255,0.35)' });
      const ns = fitSize(h.name, 250, 50, 800, 'han');
      text(h.name, x + 28, y + 190, { size: ns, f: 'han', align: 'left', color: C.white });
      text(h.date, x + 28, y + 262, { size: 28, w: 700, align: 'left', color: 'rgba(255,255,255,0.85)' });
      g.restore();
    });
    riseIn('2026년 11월 중순 ~ 12월에 나온 2027 전망', 160, 790, { size: 32, w: 700, align: 'left', color: C.pD }, B, 13.5);
  }, { dy: 0, din: 0.01, dout: 0.6, dyo: 60 });
  // 16–24: ten assets
  group(B, 16, 24, () => {
    riseIn('무엇을 봤나', 160, 200, { size: 46, f: 'han', align: 'left', color: C.hi }, B, 16);
    ORDER.forEach((k, i) => {
      const a = 16.5 + i * 0.5, col = i % 5, row = Math.floor(i / 5);
      const x = 160 + col * 330, y = 370 + row * 210;
      if (B < a) return;
      const p = pr(B, a, a + 0.6), e = Ease.outExpo(p);
      g.save(); g.globalAlpha *= Math.min(1, p * 4); g.translate(0, (1 - e) * 60);
      g.fillStyle = C.pF; g.fillRect(x, y - 70, 300, 3);
      text(String(i + 1).padStart(2, '0'), x, y - 30, { size: 30, f: 'ant', align: 'left', color: C.hi });
      const nm = ASSET[k].name, ns = fitSize(nm, 290, 60, 800, 'han');
      text(nm, x, y + 40, { size: ns, f: 'han', align: 'left', color: C.paper });
      g.restore();
    });
    riseIn('주식 · 채권 · 통화 · 원자재', 160, 830, { size: 32, w: 700, align: 'left', color: C.pD }, B, 21.5);
  }, { dy: 0, din: 0.01, dout: 0.6, dyo: 60 });
  // 24–32: 5 × 10 = 50 opinions + legend
  group(B, 24, 32, () => {
    const y = 380;
    popIn('5', CX - 420, y, { size: 220, f: 'ant', color: C.paper }, B, 24, 0.6);
    popIn('×', CX - 210, y - 10, { size: 120, w: 300, color: C.pS }, B, 24.5, 0.5);
    popIn('10', CX, y, { size: 220, f: 'ant', color: C.paper }, B, 25, 0.6);
    popIn('=', CX + 210, y - 10, { size: 120, w: 300, color: C.pS }, B, 25.5, 0.5);
    popIn('50', CX + 420, y, { size: 220, f: 'ant', color: C.hi }, B, 26, 0.6);
    riseIn('하우스 다섯 곳', CX - 420, y + 150, { size: 30, w: 700, color: C.pD }, B, 24.5);
    riseIn('자산 열 개', CX, y + 150, { size: 30, w: 700, color: C.pD }, B, 25.5);
    riseIn('개의 의견', CX + 420, y + 150, { size: 30, w: 700, color: C.pD }, B, 26.5);
    slam('어디서 같고, 어디서 갈리나', CX, 700, { size: 84, f: 'han', color: C.paper }, B, 27.5, 0.35, 0.04, 2);
    // legend
    [['+', '긍정'], ['0', '중립'], ['-', '부정'], ['n', '의견 없음']].forEach(([s, w], i) => {
      const a = 29.5 + i * 0.5, x = CX - 470 + i * 250;
      if (B < a) return;
      const e = Ease.outBack(pr(B, a, a + 0.6), 2.4);
      g.save(); g.translate(x, 860); g.scale(e, e);
      if (s === 'n') glyph('n', 0, 0, 40, C.pD); else { g.fillStyle = SCOL[s]; rr(-28, -28, 56, 56, 10); g.fill(); glyph(s, 0, 0, 30, C.white); }
      text(w, 46, 2, { size: 34, w: 800, align: 'left', color: C.paper });
      g.restore();
    });
  }, { dy: 0, din: 0.01, dout: 0.5, dyo: 40 });
}

/* ============================================================
   01 주식 전체 (32–48)
   ============================================================ */
function sEquity(B) {
  chapter(B, CH[0], (b) => {
    quoteCard(100, 400, 545, 1, '‘위험을 포용할 해’', '최대 비중확대 · 27년 EPS +13% · 선행 PER 약 15배', B, b + 4, { keys: ['위험을 포용할 해'] });
    quoteCard(687, 400, 545, 2, '‘AI 슈퍼사이클’', '최근 급락은 수요 균열이 아닌 심리 · 디레버리징', B, b + 5, { keys: ['AI 슈퍼사이클'] });
    quoteCard(1274, 400, 545, 4, '‘희소와 풍요 사이’', '미국 · EM 주식 비중확대, 메가캡 집중은 관리할 리스크', B, b + 6, { keys: ['희소와 풍요 사이'] });
    // AI: 구축 → 도입
    const y = 770;
    riseIn('공통 키워드', 100, y - 70, { size: 28, w: 800, align: 'left', color: C.inkS }, B, b + 8);
    slamIn('AI 수혜', 100, y, { size: 76, f: 'han', align: 'left', color: C.ink }, B, b + 8);
    slamIn('구축', 520, y, { size: 76, f: 'han', align: 'left', color: C.inkS }, B, b + 8.5);
    arrow(700, y, 900, y, C.ink, 10, 30, Ease.inOutCubic(pr(B, b + 9, b + 9.8)));
    if (B >= b + 10) { const [a, z] = subRange('도입', '도입', 940, { size: 76, f: 'han', align: 'left' }); marker(a, z, y + 4, 86, pr(B, b + 10.3, b + 10.9), C.up, 0.9); }
    slamIn('도입', 940, y, { size: 76, f: 'han', align: 'left', color: C.ink }, B, b + 10);
    riseIn('하이퍼스케일러', 522, y + 70, { size: 26, w: 700, align: 'left', color: C.inkS }, B, b + 9);
    riseIn('AI를 실제로 쓰는 기업', 942, y + 70, { size: 26, w: 700, align: 'left', color: C.inkD }, B, b + 10.5);
    riseIn('모건스탠리 · 블랙록', 1240, y + 6, { size: 28, w: 700, align: 'left', color: C.inkD }, B, b + 11);
    tagLine('단,', '27년 상반기 AI capex 증가율 정점 → 울퉁불퉁한 순환매, 분산 권고 (골드만)', 100, 930, B, b + 12.5, { size: 30, tfill: C.down, keys: ['AI capex 증가율 정점'] });
  });
}

/* ============================================================
   02 미국 S&P 500 (48–64)
   ============================================================ */
function sUS(B) {
  chapter(B, CH[1], (b) => {
    riseIn('S&P 500 목표치', 100, 400, { size: 30, w: 800, align: 'left', color: C.inkS }, B, b + 3.5);
    target(100, 610, 0, 8700, '12개월 · +14%', B, b + 4);
    target(640, 610, 1, 8700, '12개월 · +15%', B, b + 5);
    target(1180, 610, 2, 8200, '27년 말 · +14% · IB 중 하단', B, b + 6);
    hlText('27년 EPS $420 ~ $430', 100, 760, { size: 46, f: 'han', align: 'left', color: C.ink }, B, b + 8, ['$420 ~ $430']);
    riseIn('모건스탠리 · JP모건 · 목표 PER 18.5 ~ 19배', 640, 762, { size: 28, w: 700, align: 'left', color: C.inkD }, B, b + 8.5);
    const chips = ['경기연동 퀄리티 · 산업재', '동일가중 S&P 500', 'AI 도입 상위 26개사'];
    const who = ['모건', '모건 · 피델리티', '블랙록'];
    pillRow('선호', chips, who, 100, 860, B, b + 10);
    tagLine('리스크', 'AI capex 증가율 정점 (골드만) · 긴축 연준이 상단 제약 (JP모건)', 100, 950, B, b + 12.5, { size: 30, tfill: C.down });
  });
}
function pillRow(tag, items, who, x, y, B, b0) {
  if (B < b0) return;
  const e = Ease.outExpo(pr(B, b0, b0 + 0.8));
  g.save(); g.globalAlpha *= e;
  let xx = x + pill(tag, x, y, { size: 26, w: 800, fill: C.up, color: C.white, align: 'left' }) + 18;
  g.restore();
  items.forEach((s, i) => {
    const a = b0 + 0.5 + i * 0.5;
    const w = chipIn(s + (who ? '  ' + who[i] : ''), xx, y, { size: 28, w: 700, fill: C.white, color: C.ink, stroke: C.inkF, lw: 2, align: 'left' }, B, a);
    xx += (w || textW(s + (who ? '  ' + who[i] : ''), 28, 700) + 42) + 14;
  });
}

/* ============================================================
   03 유럽 (64–80): 의견이 갈린다
   ============================================================ */
function sEurope(B) {
  chapter(B, CH[2], (b) => {
    sidePanel(100, 390, 840, 470, '긍정 2', C.up, 'rgba(224,67,43,0.10)', [
      [1, 'MSCI Europe 3,030 (+15%)', 'AI 도입 수익 · 에너지 가격 정점 · 밸류에이션 확장, 비중확대로 상향'],
      [2, '유로스톡스50 6,800 (약 +12%)', '기존 6,350에서 상향'],
    ], B, b + 4, { st: '+', from: -140, pulse: true });
    sidePanel(980, 390, 840, 470, '부정 2', C.down, 'rgba(40,88,214,0.10)', [
      [0, 'STOXX 600 700 (+6%) · 비중축소', '에너지 · 프랑스 재정 부담. 단, AI 급락 땐 분산처'],
      [3, '에너지 비용 · ECB 추가 긴축', '이익 모멘텀 · 밸류 매력 부족, 영국도 비중축소'],
    ], B, b + 5, { st: '-', from: 140, pulse: true });
    tagLine('중립', '블랙록 · 견조한 성장 기대, 다만 밸류에이션이 호재를 상당 부분 반영', 100, 910, B, b + 9, { size: 30, tfill: C.neu });
    stamp('변수: 27년 봄 프랑스 대선', 1480, 960, { size: 40, color: C.ink, rot: -0.04, fill: C.hi }, B, b + 12);
  });
}

/* ============================================================
   04 일본 TOPIX (80–92)
   ============================================================ */
function sJapan(B) {
  chapter(B, CH[3], (b) => {
    riseIn('TOPIX 목표치', 100, 400, { size: 30, w: 800, align: 'left', color: C.inkS }, B, b + 3.5);
    target(100, 610, 0, 4500, '+15% · EPS +9%, PER 15.5배', B, b + 4);
    target(640, 610, 1, 4800, '+22% · 비중확대 상향', B, b + 4.5);
    target(1180, 610, 2, 4600, '27년 말 · 약 +19%', B, b + 5);
    const kw = ['리플레이션', '임금 상승', '기업 개혁 · M&A', '민간 capex 사이클', '엔화 강세 수혜'];
    let xx = 100;
    kw.forEach((s, i) => { const w = chipIn(s, xx, 770, { size: 32, w: 800, fill: C.ink, color: C.paper, align: 'left' }, B, b + 6.5 + i * 0.5); xx += (w || textW(s, 32, 800) + 48) + 16; });
    stamp('피델리티: 미국과 함께 최선호', 1480, 870, { size: 40, color: C.up, rot: -0.05, fill: C.white }, B, b + 8.5);
    tagLine('리스크', '일본은행 2.0%까지 인상 (골드만) · AI 수요 둔화 (JP모건)', 100, 950, B, b + 9.5, { size: 30, tfill: C.down });
  });
}

/* ============================================================
   05 한국 KOSPI (92–116): range of targets, then why, then the caution
   ============================================================ */
const KX = (v) => 220 + ((v - 4500) / 6000) * 1480, KY = 700;
function sKorea(B) {
  const c = CH[4], b = c.b;
  chapter(B, c, () => {
    // A: targets on one axis (b+3.5 .. b+12)
    group(B, b + 3.5, b + 12, () => {
      riseIn('KOSPI 전망 · IB 셋 모두 긍정', 100, 410, { size: 30, w: 800, align: 'left', color: C.inkS }, B, b + 3.5);
      const y = KY, ax = Ease.inOutCubic(pr(B, b + 3.5, b + 4.5));
      g.fillStyle = C.ink; g.fillRect(KX(4500), y - 2, (KX(10500) - KX(4500)) * ax, 4);
      for (let v = 5000; v <= 10000; v += 1000) {
        if (KX(v) > KX(4500) + (KX(10500) - KX(4500)) * ax) continue;
        g.fillStyle = C.inkS; g.fillRect(KX(v) - 1, y - 10, 2, 20);
        text(fmt(v), KX(v), y + 34, { size: 22, w: 700, color: C.inkS });
      }
      // JPM range band
      const rb = Ease.outExpo(pr(B, b + 8.5, b + 9.5));
      if (rb > 0) { g.fillStyle = 'rgba(23,96,44,0.14)'; g.fillRect(KX(5000), y - 26, (KX(9000) - KX(5000)) * rb, 52); text('JP모건 시나리오 범위', KX(5000) + 10, y - 40, { size: 22, w: 800, align: 'left', color: '#17602C', alpha: rb }); }
      kMark(5000, '5,000', 'JP모건 약세', 2, -1, B, b + 5, C.down);
      kMark(7200, '7,200', 'JP모건 기본 (기존 12,500)', 2, 1, B, b + 6, C.ink);
      kMark(7500, '7,500', '골드만 12개월 · 약 +35% (기존 9,000)', 0, -1, B, b + 7, C.up, true);
      kMark(9000, '9,000', 'JP모건 강세', 2, 1, B, b + 8, C.ink);
      kMark(10000, '10,000+', '모건스탠리 · 장기', 1, -1, B, b + 9, C.up);
      stamp('골드만: 지역 내 최선호', 450, 900, { size: 38, color: C.up, rot: -0.04, fill: C.white }, B, b + 10);
    }, { dy: 0, din: 0.01, dout: 0.5 });
    // B: why (b+12 .. b+17)
    group(B, b + 12, b + 17.5, () => {
      riseIn('왜 긍정인가', 100, 410, { size: 30, w: 800, align: 'left', color: C.inkS }, B, b + 12);
      quoteCard(100, 450, 545, 0, 'P/B 0.7배', '메모리 가격 70% 하락을 가정해도 (FY3 기준)', B, b + 12.5, { keys: ['0.7배'] });
      quoteCard(687, 450, 545, 1, 'ROE 8% → 14%+', '과거 8% 안팎이던 기업 ROE가 2030년까지 14% 이상으로', B, b + 13.5, { keys: ['14%+'] });
      quoteCard(1274, 450, 545, 1, '대만보다 한국', '밸류에이션 근거, 장기 10,000+ 지속 가능', B, b + 14.5, { keys: ['한국'] });
      riseIn('AI 상승 국면은 2028년까지 가능 (JP모건)', 100, 860, { size: 34, w: 800, align: 'left', color: C.ink }, B, b + 15.5);
    }, { dy: 30, din: 0.6, dout: 0.5 });
    // C: the caution (b+17.5 .. end)
    group(B, b + 17.5, c.e, () => {
      riseIn('운용사는 변동성을 본다', 100, 410, { size: 30, w: 800, align: 'left', color: C.inkS }, B, b + 17.5);
      quoteCard(100, 450, 545, 3, '중립 · 비중확대 청산', 'AI 민감도 높은 시장 비중을 줄이며 한국 · 대만 비중확대 청산 (EM 전체는 유지)', B, b + 18, { edge: C.neu });
      quoteCard(687, 450, 545, 4, '레버리지 ETF 변동성', '삼성전자 · SK하이닉스 단기 변동성이 장기 평균의 수 배. 과거 변동성만 보면 위험 과소평가', B, b + 19, { edge: C.neu, tag: '참고' });
      quoteCard(1274, 450, 545, 2, 'VKOSPI 40대', '높은 변동성 · 개인 심리 약화로 자금 유입이 더딤', B, b + 20, { edge: C.ink });
      stamp('IB는 긍정, 운용사는 신중', CX, 930, { size: 54, color: C.ink, rot: -0.03, fill: C.hi }, B, b + 21.5);
    }, { dy: 30, din: 0.6, dout: 0.5 });
  });
}
function kMark(v, label, sub, hi, side, B, b0, col, big = false) {
  if (B < b0) return;
  const x = KX(v), y = KY, p = pr(B, b0, b0 + 0.7), e = Ease.outBack(p, 2.4);
  const len = big ? 150 : 110, dir = side;
  g.save(); g.globalAlpha *= Math.min(1, p * 4);
  g.strokeStyle = col; g.lineWidth = 3;
  line(x, y, x, y + dir * len * Ease.outExpo(p));
  circle(x, y, 13 * e, col); circle(x, y, 5 * e, C.paper);
  const ty = y + dir * (len + (dir < 0 ? 44 : 50));
  const sz = big ? 92 : 62;
  g.save(); g.translate(x, ty); g.scale(e, e);
  numText(label, 0, dir < 0 ? 0 : sz * 0.7, { size: sz, f: 'ant', align: 'center', color: col });
  g.restore();
  text(sub, x, ty + (dir < 0 ? -sz - 14 : sz * 0.7 + 38), { size: 24, w: 700, color: C.inkD, alpha: pr(B, b0 + 0.3, b0 + 0.9) });
  g.restore();
}

/* ============================================================
   06 중국 (116–128): 선별
   ============================================================ */
function sChina(B) {
  chapter(B, CH[5], (b) => {
    sidePanel(100, 390, 840, 470, '긍정 2', C.up, 'rgba(224,67,43,0.10)', [
      [0, '27년까지 비중확대 · 위안화 강세', 'USD/CNY 6.70 → 6.30 동반'],
      [2, 'MSCI China 77 (약 +17%)', '성장률 4.5%, 다만 주택지표 20~30% 추가 하락 위험'],
    ], B, b + 3.5, { st: '+', from: -140 });
    sidePanel(980, 390, 840, 470, '중립 3', C.neu, 'rgba(163,157,144,0.16)', [
      [1, '디플레이션이 주가 부담', null],
      [3, '이익 하향이 이어져 전환 근거 제한', '부동산 지원책은 방향이 맞지만 (주식팀)'],
      [4, '피지컬 AI · 첨단 제조에서 선별', '약한 내수 · 기술 규제 강화'],
    ], B, b + 4.5, { st: '0', from: 140, step: 0.75, gap: 26, bs: 38 });
    stamp('키워드: 선별', 1480, 950, { size: 46, color: C.ink, rot: -0.05, fill: C.hi }, B, b + 9);
  });
}

/* ============================================================
   07 미 국채 10년 (128–144)
   ============================================================ */
const RY = (v) => 890 - ((v - 4.5) / 0.7) * 470;   // 4.5% .. 5.2%
function sTreasury(B) {
  chapter(B, CH[6], (b) => {
    chipIn('국채 ‘긍정’ = 금리 하락 (채권 가격 상승) 쪽', 100, 400, { size: 26, w: 800, fill: C.hiL, color: C.ink, align: 'left' }, B, b + 3);
    // axes
    const x0 = 180, x1 = 560, x2 = 1000;
    const ax = Ease.inOutCubic(pr(B, b + 3.5, b + 4.5));
    g.save(); g.globalAlpha *= ax;
    for (const v of [4.5, 4.75, 5.0]) {
      g.fillStyle = v === 5.0 ? C.inkS : C.inkF; g.fillRect(x0, RY(v) - 1, (x2 + 90 - x0) * ax, v === 5.0 ? 3 : 2);
      text(v.toFixed(2).replace(/0$/, '') + '%', x0 - 16, RY(v), { size: 24, w: 700, align: 'right', color: C.inkS });
    }
    text('상반기 · 1분기 정점', x1, 940, { size: 26, w: 800, color: C.inkD });
    text('27년 말 · 4분기', x2, 940, { size: 26, w: 800, color: C.inkD });
    g.restore();
    rPath([[x1, 5.05], [x2, 5.0]], C.down, '모건 5.05% → 5.0%', B, b + 5, 1);
    rPath([[x1, 5.10], [x2, 4.95]], C.ink, 'JP모건 5.10% → 4.95%', B, b + 6, -1);
    // GS: end point only
    if (B >= b + 7) {
      const e = Ease.outBack(pr(B, b + 7, b + 7.7), 2.6);
      circle(x2, RY(4.6), 16 * e, C.up); circle(x2, RY(4.6), 6 * e, C.white);
      riseIn('골드만 4.6% · 채권 비중확대', x2 - 30, RY(4.6) + 4, { size: 28, w: 800, align: 'right', color: C.up }, B, b + 7.3);
      riseIn('금리 하락 국면에서 주식 헤지 기능 회복', x2 - 30, RY(4.6) + 44, { size: 24, w: 600, align: 'right', color: C.inkD }, B, b + 7.8);
    }
    // right column notes
    const X = 1210;
    tagNote(X, 470, '연준', '추가 인상이 기본 경로', '모건 2회 · 골드만 12월 · 3월 인상 후 27년 4분기 인하', B, b + 8.5);
    tagNote(X, 620, '블랙록', '10년물 5% 상회 지속', 'AI 투자 둔화 땐 하락, 물가 · 재정 우려 땐 상승 · 양방향', B, b + 9.5);
    tagNote(X, 770, '피델리티', '실질금리↑ vs 재정 · 발행', '밸류는 개선, 인플레 고착 · 대규모 발행이 부담', B, b + 10.5);
    stamp('5% 안팎 · 양방향 위험', 1500, 950, { size: 44, color: C.ink, rot: -0.04, fill: C.hi }, B, b + 12.5);
  });
}
function rPath(pts, col, label, B, b0, side) {
  if (B < b0) return;
  const p = Ease.inOutCubic(pr(B, b0, b0 + 0.9));
  const P = pts.map(([x, v]) => [x, RY(v)]);
  g.strokeStyle = col; g.lineWidth = 6; g.lineCap = 'round';
  const head = polyPartial(P, p);
  g.lineCap = 'butt';
  circle(P[0][0], P[0][1], 11, col);
  if (p >= 1) circle(P[1][0], P[1][1], 11, col);
  else circle(head[0], head[1], 8, col);
  text(label, P[0][0] - 24, P[0][1] + side * 4, { size: 27, w: 800, align: 'right', color: col, alpha: pr(B, b0 + 0.3, b0 + 0.9) });
}
function tagNote(x, y, tag, big, sub, B, b0) {
  if (B < b0) return;
  const e = Ease.outExpo(pr(B, b0, b0 + 0.8));
  g.save(); g.globalAlpha *= e; g.translate((1 - e) * 60, 0);
  pill(tag, x, y, { size: 24, w: 800, fill: C.ink, color: C.paper, align: 'left' });
  const bs = fitSize(big, 600, 46, 800, 'han');
  text(big, x, y + 56, { size: bs, f: 'han', align: 'left', color: C.ink });
  wrapLines(sub, 600, 25, 600).forEach((ln, i) => text(ln, x, y + 100 + i * 32, { size: 25, w: 600, align: 'left', color: C.inkD }));
  g.restore();
}

/* ============================================================
   08 달러 (144–160)
   ============================================================ */
function sDollar(B) {
  chapter(B, CH[7], (b) => {
    chipIn('달러 ‘긍정’ = 달러 강세', 100, 400, { size: 26, w: 800, fill: C.hiL, color: C.ink, align: 'left' }, B, b + 3);
    // 강세 3
    sidePanel(100, 450, 1080, 440, '강세 3', C.up, 'rgba(224,67,43,0.10)', [
      [1, 'DXY 105 (27년 4분기, 소폭 강세)', null],
      [2, 'EUR/USD 1.05 · USD/JPY 164', '연준 인상으로 미국 금리차가 1980년대 이후 최대'],
      [3, '탄력적 성장 · 금리차 · 지정학', '유로 · 파운드 비중축소, 엔 중립'],
    ], B, b + 4, { st: '+', from: -140, step: 1, gap: 24, bs: 40 });
    sidePanel(1220, 450, 600, 440, '약세 1', C.down, 'rgba(40,88,214,0.10)', [
      [0, '약 3% 약세', '원화 1,297 (27년 말), 위험회피 헤지는 엔화 우위'],
    ], B, b + 7, { st: '-', from: 140 });
    tagLine('단,', '골드만도: AI 조정이 주식 전반으로 번지면 달러는 안전자산으로 강세', 100, 940, B, b + 10.5, { size: 30, tfill: C.ink, keys: ['안전자산으로 강세'] });
    stamp('강세 우위 3 : 1', 1520, 380, { size: 46, color: C.up, rot: -0.05, fill: C.white }, B, b + 12.5);
  });
}

/* ============================================================
   BREAKDOWN (160–176): 공통 리스크 셋
   ============================================================ */
function sBreak(B) {
  const b = BREAK;
  group(B, b, b + 15.5, () => {
    riseIn('잠깐,', 160, 220, { size: 64, f: 'pen', align: 'left', color: C.hi }, B, b);
    riseIn('하우스들이 함께 꼽은 변수', 160, 300, { size: 60, f: 'han', align: 'left', color: C.paper }, B, b + 1);
    const R = [
      ['AI 투자 사이클 둔화', '골드만: capex 증가율 정점 · JP모건: AI 수요 둔화'],
      ['연준 추가 긴축', '모건스탠리 · JP모건 · 피델리티 채권팀'],
      ['27년 봄 프랑스 대선', '골드만 · JP모건 · 블랙록'],
    ];
    R.forEach(([h, s], i) => {
      const a = b + 3 + i * 3, y = 470 + i * 170;
      if (B < a) return;
      const e = Ease.outExpo(pr(B, a, a + 1));
      g.save(); g.globalAlpha *= e; g.translate((1 - e) * -80, 0);
      text(String(i + 1), 170, y + 6, { size: 110, f: 'ant', align: 'left', color: C.hi });
      text(h, 290, y - 10, { size: 70, f: 'han', align: 'left', color: C.paper });
      text(s, 292, y + 56, { size: 30, w: 600, align: 'left', color: C.pD });
      g.restore();
    });
    riseIn('이제 원자재로', W - 160, 980, { size: 40, f: 'han', align: 'right', color: C.hi }, B, b + 13);
  }, { dy: 0, din: 0.01, dout: 0.5, dyo: 40 });
}

/* ============================================================
   09 금 (176–192): bars climb with the build
   ============================================================ */
const GY = (v) => 880 - ((v - 3000) / 3000) * 420;  // $3,000 .. $6,000
function sGold(B) {
  chapter(B, CH[8], (b) => {
    riseIn('금 가격 전망 ($/oz)', 100, 400, { size: 30, w: 800, align: 'left', color: C.inkS }, B, b + 3);
    const ax = Ease.inOutCubic(pr(B, b + 3, b + 4));
    g.save(); g.globalAlpha *= ax;
    for (const v of [3000, 4000, 5000, 6000]) { g.fillStyle = C.inkF; g.fillRect(170, GY(v) - 1, 920 * ax, 2); text('$' + fmt(v), 154, GY(v), { size: 22, w: 700, align: 'right', color: C.inkS }); }
    g.restore();
    gBar(220, 4500, 2, 'JP모건', '27년 4분기 (평균 $4,100)', B, b + 4);
    gBar(440, 4650, 0, '골드만', '27년 말 · +19%', B, b + 5);
    gBar(660, 5250, 1, '모건', '27년 4분기 · 최선호 원자재', B, b + 6);
    gBar(880, 5600, 0, '골드만', '28년 말', B, b + 7, true);
    const X = 1200;
    tagNote(X, 470, '피델리티', '지정학 · 재정 · 중앙은행', '불확실성과 중앙은행 수요가 지지, 높은 금리는 역풍', B, b + 8.5);
    tagNote(X, 640, '골드만', '2022년과 비슷한 셋업', '하방 시나리오도 $4,265~4,585, 은보다 금', B, b + 9.5);
    tagNote(X, 810, '블랙록 · 참고', '분산 효과는 의문', '위험자산 매도 국면에서 금 · 비트코인 모두 분산 효과를 못 냈다', B, b + 10.5);
    stamp('IB 셋 모두 상승', 760, 400, { size: 46, color: C.up, rot: -0.05, fill: C.white }, B, b + 12.5);
  });
}
function gBar(x, v, hi, who, sub, B, b0, ghost = false) {
  if (B < b0) return;
  const p = Ease.outExpo(pr(B, b0, b0 + 1)), vv = 3000 + (v - 3000) * p;
  const w = 150, top = GY(vv);
  if (ghost) { g.strokeStyle = C.up; g.lineWidth = 4; g.setLineDash([10, 8]); rr(x, top, w, GY(3000) - top, [12, 12, 0, 0]); g.stroke(); g.setLineDash([]); g.fillStyle = 'rgba(224,67,43,0.12)'; rr(x, top, w, GY(3000) - top, [12, 12, 0, 0]); g.fill(); }
  else { g.fillStyle = C.up; rr(x, top, w, GY(3000) - top, [12, 12, 0, 0]); g.fill(); }
  numText('$' + fmt(vv), x + w / 2, top - 18, { size: 44, f: 'ant', align: 'center', color: C.ink });
  g.save(); g.globalAlpha *= pr(B, b0 + 0.4, b0 + 1);
  houseTag(hi, x + 4, GY(3000) + 36, { size: 22, label: who });
  wrapLines(sub, w + 50, 21, 600).forEach((ln, i) => text(ln, x + 4, GY(3000) + 70 + i * 26, { size: 21, w: 600, align: 'left', color: C.inkD }));
  g.restore();
}

/* ============================================================
   10 원유 (192–208): price tags fall in the dip, tail risk spikes
   ============================================================ */
const OY = (v) => 850 - ((v - 60) / 40) * 380;   // $60 .. $100
function sOil(B) {
  chapter(B, CH[9], (b) => {
    riseIn('브렌트 유가 전망 ($/배럴)', 100, 400, { size: 30, w: 800, align: 'left', color: C.inkS }, B, b + 3);
    const ax = Ease.inOutCubic(pr(B, b + 3, b + 4));
    g.save(); g.globalAlpha *= ax;
    for (const v of [60, 70, 80, 90, 100]) { g.fillStyle = C.inkF; g.fillRect(170, OY(v) - 1, 930 * ax, 2); text('$' + v, 154, OY(v), { size: 22, w: 700, align: 'right', color: C.inkS }); }
    g.restore();
    oTag(270, 88, '골드만', '27년 평균', 0, B, b + 4);
    oTag(500, 80, '골드만', '27년 4분기', 0, B, b + 5);
    oTag(730, 75, '모건', '27년 4분기', 1, B, b + 6);
    oTag(960, 72, 'JP모건', '27년 평균 · 공급과잉 하루 160만 배럴', 2, B, b + 7);
    // tail risk: a spike off the top
    if (B >= b + 9) {
      const p = Ease.outExpo(pr(B, b + 9, b + 9.8));
      g.strokeStyle = C.up; g.lineWidth = 5; g.setLineDash([12, 9]);
      line(270, OY(88) - 40, 270, OY(88) - 40 - (OY(88) - 40 - 420) * p); g.setLineDash([]);
      arrow(270, 470, 270, 430, C.up, 5, 22, p);
      riseIn('긴장 고조 시 $120+ (골드만)', 300, 440, { size: 30, w: 800, align: 'left', color: C.up }, B, b + 9.3);
    }
    const X = 1200;
    tagNote(X, 500, '피델리티', '원자재 전체는 비중확대', '유가 목표치는 미제시, 구리 · 우라늄 · 희토류 생산업체 선호', B, b + 10);
    tagNote(X, 680, '블랙록 · 참고', '걸프 확전 위험은 남아', '운임 상승이 도착 원유가를 끌어올림, 에너지 안보 · 방산은 투자 테마', B, b + 11);
    stamp('IB 셋 모두 유가 하락', 1500, 950, { size: 44, color: C.down, rot: -0.04, fill: C.white }, B, b + 13);
  });
}
function oTag(x, v, who, sub, hi, B, b0) {
  if (B < b0) return;
  const p = pr(B, b0, b0 + 0.9), fall = p < 0.75 ? Ease.inQuad(p / 0.75) : 1;
  const after = Math.max(0, (B - b0 - 0.675) * SPB);
  const bounce = p >= 0.75 ? Math.exp(-after * 8) * Math.sin(after * 26) * 14 : 0;
  const y = lerp(330, OY(v), fall) - bounce;
  g.save(); g.globalAlpha *= Math.min(1, p * 4);
  // price tag
  g.fillStyle = C.down; rr(x - 90, y - 44, 180, 88, 14); g.fill();
  g.beginPath(); g.moveTo(x - 14, y + 44); g.lineTo(x, y + 62); g.lineTo(x + 14, y + 44); g.closePath(); g.fill();
  numText('$' + v, x, y + 22, { size: 64, f: 'ant', align: 'center', color: C.white });
  g.restore();
  if (p >= 0.75) {
    g.save(); g.globalAlpha *= pr(B, b0 + 0.7, b0 + 1.2);
    houseTag(hi, x - 86, 896, { size: 22, label: who });
    wrapLines(sub, 190, 21, 600).forEach((ln, i) => text(ln, x - 86, 928 + i * 26, { size: 21, w: 600, align: 'left', color: C.inkD }));
    g.restore();
  }
}

/* ============================================================
   PEAK (208–256): the whole table on one page
   ============================================================ */
const MX0 = 470, MCW = 196, MY0 = 250, MRH = 70;
function sMatrix(B, t) {
  const b = MATRIX;
  const out = Ease.inCubic(pr(B, OUTRO - 0.5, OUTRO));
  g.save(); g.globalAlpha *= 1 - out;
  // title
  slam('한 장으로 보는 2027', 100, 140, { size: 76, f: 'han', align: 'left', color: C.paper }, B, b, 0.35, 0.04, 2.2);
  riseIn('10개 자산 × 5개 하우스', 100, 200, { size: 28, w: 700, align: 'left', color: C.pD }, B, b + 1);
  // column heads
  HOUSES.forEach((h, j) => {
    const a = b + 1 + j * 0.25, x = MX0 + j * MCW + (j >= 3 ? 24 : 0);
    if (B < a) return;
    const e = Ease.outExpo(pr(B, a, a + 0.6));
    g.save(); g.globalAlpha *= e;
    g.fillStyle = h.col; rr(x + 8, MY0 - 66, 16, 16, 3); g.fill();
    text(h.short, x + 32, MY0 - 57, { size: 26, w: 800, align: 'left', color: C.paper });
    g.restore();
  });
  const focus = matrixFocus(B);
  ORDER.forEach((k, i) => {
    const a = b + 2 + i * 2, y = MY0 + i * MRH;
    if (B < a) return;
    const A = ASSET[k];
    const dim = focus ? (focus.rows.includes(i) ? 1 : 0.22) : 1;
    g.save(); g.globalAlpha *= dim;
    const e = Ease.outExpo(pr(B, a, a + 0.6));
    g.save(); g.globalAlpha *= e; g.translate((1 - e) * -50, 0);
    text(A.row || A.name, 100, y + MRH / 2, { size: 34, f: 'han', align: 'left', color: C.paper });
    g.restore();
    for (let j = 0; j < 5; j++) {
      const ca = a + 0.25 + j * 0.25, x = MX0 + j * MCW + (j >= 3 ? 24 : 0);
      if (B < ca) continue;
      const q = Ease.outBack(pr(B, ca, ca + 0.5), 2.6), s = A.st[j];
      g.save(); g.translate(x + MCW / 2 - 4, y + MRH / 2); g.scale(q, q);
      const cw = MCW - 16, ch = MRH - 12;
      if (s === 'n') { g.strokeStyle = C.pS; g.lineWidth = 2; g.setLineDash([6, 5]); rr(-cw / 2, -ch / 2, cw, ch, 10); g.stroke(); g.setLineDash([]); text('—', 0, 1, { size: 26, w: 700, color: C.pS }); }
      else {
        g.fillStyle = SCOL[s]; rr(-cw / 2, -ch / 2, cw, ch, 10); g.fill();
        glyph(s, -cw / 2 + 34, 0, 22, C.white);
        text(SWORD[s], -cw / 2 + 58, 1, { size: 28, w: 900, align: 'left', color: C.white });
      }
      g.restore();
    }
    // tally bar at the right
    const ta = a + 1.5;
    if (B >= ta) {
      const q = Ease.outExpo(pr(B, ta, ta + 0.6)), T = tally(A.st);
      let x = 1520;
      for (const s of ['+', '0', '-']) { const w = T[s] * 64 * q; if (w > 0) { g.fillStyle = SCOL[s]; g.fillRect(x, y + MRH / 2 - 12, w - 4, 24); x += w; } }
    }
    g.restore();
  });
  // focus caption, top right
  if (focus && focus.label) {
    const e = Ease.outBack(pr(B, focus.b, focus.b + 0.6), 2);
    g.save(); g.translate(1820, 140); g.scale(e, e); g.globalAlpha *= Math.min(1, e * 2);
    const w = pill(focus.label, 0, 0, { size: 40, w: 900, fill: focus.col, color: focus.tc || C.white, align: 'right', h: 72 });
    text(focus.what, -w - 24, 2, { size: 32, w: 800, align: 'right', color: C.paper });
    g.restore();
  }
  // 252: the hit — three-word verdict over the table
  if (B >= 252) {
    const e = Ease.outExpo(pr(B, 252, 252.6));
    g.save(); g.globalAlpha *= Math.min(1, e * 2);
    g.fillStyle = 'rgba(18,17,16,0.78)'; g.fillRect(0, 0, W, H);
    g.restore();
    const items = [['주식', '+'], ['금', '+'], ['원유', '-']];
    items.forEach(([s, st], i) => {
      const x = CX - 560 + i * 560, a = 252 + i * 0.5;
      if (B < a) return;
      const q = Ease.outBack(pr(B, a, a + 0.6), 2.2);
      g.save(); g.translate(x, CY - 20); g.scale(q, q);
      text(s, 0, 0, { size: 190, f: 'han', color: C.paper });
      glyph(st, 0, 170, 80, SCOL[st]);
      g.restore();
    });
    riseIn('금리 · 달러 · 유럽은 갈림', CX, CY + 330, { size: 44, f: 'han', color: C.hi }, B, 253.5);
  }
  g.restore();
}
function matrixFocus(B) {
  const y = (i) => MY0 + i * MRH + MRH / 2;
  if (B >= 232 && B < 236) return { rows: [0, 1, 8], label: '모두 긍정', what: '주식 전체 · 미국 · 금', col: C.up, b: 232 };
  if (B >= 236 && B < 240) return { rows: [9], label: 'IB 셋 다 부정', what: '원유', col: C.down, b: 236 };
  if (B >= 240 && B < 244) return { rows: [2, 6, 7], label: '의견 갈림', what: '유럽 · 미 국채 · 달러', col: C.hi, tc: C.ink, b: 240 };
  if (B >= 244 && B < 248) return { rows: [3, 5], label: '긍정 4 vs 긍정 2', what: '일본 · 중국', col: C.paper, tc: C.ink, b: 244 };
  if (B >= 248 && B < 252) return { rows: [4], label: 'IB 긍정 · 운용사 신중', what: '한국', col: C.up, b: 248 };
  return null;
}

/* ============================================================
   OUTRO (256–281.5): three takeaways, credits
   ============================================================ */
function sOutro(B) {
  const b = OUTRO;
  group(B, b, b + 15, () => {
    slamIn('정리하면', 100, 170, { size: 84, f: 'han', align: 'left', color: C.ink }, B, b);
    const T = [
      ['주식은 다수가 비중확대', 'AI 수혜가 ‘구축’에서 ‘도입’ 기업으로 넓어진다는 시각', ['비중확대']],
      ['금은 위, 원유는 아래', '금은 IB 셋 모두 상승, 브렌트는 IB 셋 모두 하락', ['금은 위', '원유는 아래']],
      ['유럽 · 금리 · 달러는 갈린다', '연준 추가 긴축, 27년 봄 프랑스 대선이 변수', ['갈린다']],
    ];
    T.forEach(([h, s, keys], i) => {
      const a = b + 2 + i * 3, y = 360 + i * 200;
      if (B < a) return;
      text(String(i + 1), 110, y + 8, { size: 96, f: 'ant', align: 'left', color: C.up, alpha: Ease.outCubic(pr(B, a, a + 0.6)) });
      hlText(h, 220, y - 14, { size: 66, f: 'han', align: 'left', color: C.ink }, B, a, keys, a + 0.6);
      riseIn(s, 222, y + 58, { size: 30, w: 600, align: 'left', color: C.inkD }, B, a + 0.8);
    });
  }, { dy: 0, din: 0.01, dout: 0.8, dyo: 40 });
  if (B >= b + 15) {
    const a = b + 15;
    g.save(); g.globalAlpha *= 1 - pr(B, END - 1.5, END);
    popIn('2027 시장전망', CX, 330, { size: 110, f: 'han', color: C.ink }, B, a);
    riseIn('자료 · 「주요 글로벌 셀사이드 · 바이사이드 2027 자산별 뷰 비교」 작성 Grit', CX, 500, { size: 32, w: 700, color: C.ink, alpha: 0.85 }, B, a + 1);
    riseIn('골드만삭스 · 모건스탠리 · JP모건 · 피델리티 · 블랙록 (2026년 11~12월 발표 기준)', CX, 560, { size: 28, w: 600, color: C.ink, alpha: 0.7 }, B, a + 1.5);
    riseIn('음악 · Flute Pulse', CX, 640, { size: 30, w: 700, color: C.ink, alpha: 0.85 }, B, a + 2);
    riseIn('각 사 전망을 요약한 정보 제공용 영상이며 투자 권유가 아닙니다', CX, 740, { size: 26, w: 600, color: C.ink, alpha: 0.6 }, B, a + 3);
    g.restore();
  }
}

/* ---------------- engine ---------------- */
const SCENES = [
  { b0: 0, b1: 32, f: sIntro },
  { b0: 32, b1: 48, f: sEquity },
  { b0: 48, b1: 64, f: sUS },
  { b0: 64, b1: 80, f: sEurope },
  { b0: 80, b1: 92, f: sJapan },
  { b0: 92, b1: 116, f: sKorea },
  { b0: 116, b1: 128, f: sChina },
  { b0: 128, b1: 144, f: sTreasury },
  { b0: 144, b1: 160, f: sDollar },
  { b0: BREAK, b1: 176, f: sBreak },
  { b0: 176, b1: 192, f: sGold },
  { b0: 192, b1: 208, f: sOil },
  { b0: MATRIX, b1: OUTRO, f: sMatrix },
  { b0: OUTRO, b1: END + 2, f: sOutro },
];
function drawFrame(t) {
  const B = beatOf(t);
  const F = { beat: beatEnv(B), energy: energyAt(t) };
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  g.setLineDash([]); g.lineCap = 'butt'; g.lineJoin = 'miter';
  background(B, t, F);
  const cam = camera(B, t, F);
  g.save();
  g.translate(CX + cam.sx, CY + cam.sy); g.rotate(cam.r); g.scale(cam.z, cam.z); g.translate(-CX, -CY);
  for (const s of SCENES) if (B >= s.b0 && B < s.b1) s.f(B, t, F);
  g.restore();
  drawHUD(B);
  drawBeatBar(B);
  let flash = 0;
  for (const x of [32, 176, MATRIX, 252]) { const d = (B - x) * SPB; if (d >= 0 && d < 0.5) flash = Math.max(flash, (x === 252 ? 0.35 : 0.18) * Math.exp(-d * 8)); }
  return { flash };
}
