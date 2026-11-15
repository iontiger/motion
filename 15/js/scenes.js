'use strict';
/* ============================================================
   SCENES — every frame is a pure function of time t.
   B = beatOf(t): beats on the song's grid (139.955 BPM, 4 per bar).
   Every entrance is placed on a beat (b0 values are whole or half
   beats), so text lands on the kick (even beats) or snare (odd).
   ============================================================ */

/* chapters (beats). bar n = beat 4n */
const CH = [
  { n: '01', b: 32, e: 96, name: '중간선거 2주 성적표', sub: '피난처도 없고, 큰 수익도 없었다', bg: C.navy, acc: C.brass },
  { n: '02', b: 96, e: 160, name: '대만은 돌아왔고, 한국은 머물렀다', sub: '미국 상장 국가 ETF · 중간선거 이후', bg: C.plum, acc: C.tomato },
  { n: '03', b: 160, e: 224, name: '업종 순환', sub: '기술주에서 방어 · 가치주로', bg: C.teal, acc: C.mint },
  { n: '04', b: 224, e: 304, name: '다음 주 캘린더', sub: '11월 16일 – 20일 · 엔비디아, 그리고 앤트로픽', bg: C.inkL, acc: C.brass },
  { n: '05', b: 304, e: 352, name: '금리', sub: '미국 10년물 5.1%, 버티면 생기는 일', bg: C.navy, acc: C.sky },
  { n: '06', b: 352, e: 392, name: '한국의 숙제', sub: '10년 누적 총수익률의 갭', bg: C.plum, acc: C.brass },
];
const OUTRO = 392, END = 452;
const SECTS = [{ t: 0, name: '인트로' }].concat(CH.map((c) => ({ t: timeOf(c.b), name: c.name.split(',')[0] }))).concat([{ t: timeOf(OUTRO), name: '대응' }, { t: DUR, name: '', kind: 'end' }]);
const SECT = [{ b: 0, bg: C.night }].concat(CH.map((c) => ({ b: c.b, bg: c.bg }))).concat([{ b: OUTRO, bg: C.night }]);
const sectAt = (B) => { let s = SECT[0]; for (const x of SECT) if (B >= x.b) s = x; return s; };

let ENERGY = null;
const energyAt = (t) => { if (!ENERGY) return 0.5; const i = clamp(Math.floor(t * 60), 0, ENERGY.length - 1); return ENERGY[i]; };
function loadImages() { return Promise.resolve(); }
let LAYOUTS = null;

/* beat envelopes straight from the grid: kick on beats 0/2, snare on 1/3 */
const kickEnv = (B) => (B < 0 ? 0 : Math.exp(-(((B % 2) + 2) % 2) * SPB * 9));
const snareEnv = (B) => (B < 1 ? 0 : Math.exp(-((((B - 1) % 2) + 2) % 2) * SPB * 9));
const IMPACTS = [];                                    // beats with a heavy landing (camera thump)
const impact = (...bs) => IMPACTS.push(...bs);
function impactEnv(B) { let v = 0; for (const b of IMPACTS) { const d = (B - b) * SPB; if (d >= 0 && d < 1) v = Math.max(v, Math.exp(-d * 6)); } return v; }

/* ---------------- type helpers ---------------- */
function fitSize(s, maxW, maxSize, w = 900, f = null) { return Math.min(maxSize, (maxW / textW(s, 100, w, null, f)) * 100); }
function ptext(s, x, y, o = {}) {                     // text with a hard offset shadow
  const sd = o.sd != null ? o.sd : Math.max(3, (o.size || 40) * 0.05);
  if (o.sh !== false) text(s, x + sd, y + sd, Object.assign({}, o, { color: o.sh || 'rgba(0,0,0,0.45)', outline: 0 }));
  return text(s, x, y, o);
}
function slamIn(s, x, y, o, B, b0, from = 2.0) {
  if (B < b0) return 0;
  const p = pr(B, b0, b0 + 0.9), e = Ease.outExpo(p);
  const sc = lerp(from, 1, e);
  g.save(); g.translate(x, y); g.scale(sc, sc); g.rotate((1 - e) * (o.rot0 || -0.05));
  g.globalAlpha *= Math.min(1, p * 5);
  const w = ptext(s, 0, 0, o);
  g.restore();
  return w;
}
function popIn(s, x, y, o, B, b0, dur = 0.9) {
  if (B < b0) return 0;
  const p = pr(B, b0, b0 + dur), sc = Ease.outBack(p, 2.2);
  const ax = o.align === 'left' ? 0 : 0;
  g.save(); g.translate(x, y); g.scale(sc, sc);
  g.globalAlpha *= Math.min(1, p * 4);
  const w = (o.plain ? text : ptext)(s, ax, 0, o);
  g.restore();
  return w;
}
function riseIn(s, x, y, o, B, b0, dur = 1) {
  if (B < b0) return 0;
  const e = Ease.outCubic(pr(B, b0, b0 + dur));
  return text(s, x, y + (1 - e) * (o.size || 40) * 0.5, Object.assign({}, o, { alpha: (o.alpha != null ? o.alpha : 1) * e }));
}
function wipeIn(s, x, y, o, B, b0, dur = 1.2) {        // left-to-right reveal under a brass bar
  if (B < b0) return 0;
  setFont(o.size, o.w || 800, o.ls, o.f);
  const L = layout(s), x0 = o.align === 'left' ? x : o.align === 'right' ? x - L.w : x - L.w / 2;
  const p = Ease.inOutCubic(pr(B, b0, b0 + dur));
  g.save(); g.beginPath(); g.rect(x0 - 20, y - o.size, (L.w + 40) * p, o.size * 2); g.clip();
  text(s, x, y, o); g.restore();
  if (p < 1 && p > 0) { g.fillStyle = o.bar || C.brass; g.fillRect(x0 - 20 + (L.w + 40) * p - 8, y - o.size * 0.6, 16, o.size * 1.2); }
  return L.w;
}
// per-character drop with a squash: the "heavy" word
function heavy(s, x, y, o, B, b0, stagger = 0.25) {
  if (B < b0) return 0;
  return chars(s, x, y, o, (i) => {
    const a = b0 + i * stagger, p = pr(B, a, a + 0.5);
    if (B < a) return false;
    const fall = Ease.inQuad(p), after = (B - a - 0.5) * SPB;
    const sq = p < 1 ? 1 : 1 - 0.22 * Math.exp(-after * 9) * Math.cos(after * 30);
    return { y: (1 - fall) * -520, sy: p < 1 ? 1.08 : sq, s: p < 1 ? 0.94 : 2 - sq, a: Math.min(1, p * 3) };
  }).w;
}
// stamp: bordered tilted label that thumps down
function stamp(s, x, y, o, B, b0) {
  if (B < b0) return 0;
  const size = o.size || 60, f = o.f || 'han';
  const tw = textW(s, size, o.w || 800, o.ls, f), w = tw + size * 0.9, h = size * 1.5;
  const p = pr(B, b0, b0 + 0.6), e = Ease.outExpo(p), sc = lerp(1.9, 1, e);
  g.save(); g.translate(x, y); g.rotate(o.rot != null ? o.rot : -0.06); g.scale(sc, sc);
  g.globalAlpha *= Math.min(1, p * 4);
  const col = o.color || C.tomato;
  if (o.fill) { g.fillStyle = o.fill; rr(-w / 2, -h / 2, w, h, 12); g.fill(); }
  g.lineWidth = size * 0.09; g.strokeStyle = col; rr(-w / 2, -h / 2, w, h, 12); g.stroke();
  text(s, 0, f === 'han' ? size * 0.04 : 2, { size, w: o.w || 800, f, color: col });
  g.restore();
  return w;
}
// pill label that pops (wraps core pill)
function chipIn(s, x, y, o, B, b0) {
  if (B < b0) return 0;
  const p = pr(B, b0, b0 + 0.7), sc = Ease.outBack(p, 2.4);
  setFont(o.size || 30, o.w || 700, o.ls, o.f);
  const L = layout(s), padX = o.padX != null ? o.padX : (o.size || 30) * 0.75, w = L.w + padX * 2;
  const cx = o.align === 'left' ? x + w / 2 : o.align === 'right' ? x - w / 2 : x;
  g.save(); g.translate(cx, y); g.scale(sc, sc); g.globalAlpha *= Math.min(1, p * 4);
  pill(s, 0, 0, Object.assign({}, o, { align: 'center' }));
  g.restore();
  return w;
}
// shaky line that freezes on bLock ("흔들리지 말고")
function shakeLine(s, x, y, o, B, b0, bLock, amp = 1) {
  if (B < b0) return 0;
  return chars(s, x, y, o, (i) => {
    const p = pr(B, b0 + i * 0.12, b0 + i * 0.12 + 0.6);
    if (p <= 0) return false;
    const k = B < bLock ? 1 : Math.exp(-(B - bLock) * SPB * 12);
    const tt = B * SPB, a = amp * k * o.size;
    return {
      x: vnoise(tt * 14 + i * 3.1, 1) * a * 0.07,
      y: vnoise(tt * 14 + i * 2.3, 2) * a * 0.09 + (1 - Ease.outCubic(p)) * o.size * 0.4,
      r: vnoise(tt * 11 + i * 1.7, 3) * 0.14 * amp * k,
      a: Ease.outCubic(p),
    };
  }).w;
}
// fade group in at a, out at z (beats)
function group(B, a, z, fn, o = {}) {
  if (B < a || B >= z) return;
  const ein = Ease.outExpo(pr(B, a, a + (o.din || 1)));
  const eout = Ease.inCubic(pr(B, z - (o.dout || 1), z));
  g.save();
  g.globalAlpha *= Math.min(1, ein * 1.5) * (1 - eout);
  g.translate((1 - ein) * (o.dx || 0) + eout * (o.dxo || 0), (1 - ein) * (o.dy != null ? o.dy : 50) - eout * (o.dyo != null ? o.dyo : 40));
  fn(ein, eout);
  g.restore();
}
// paper card with a hard shadow
function card(x, y, w, h, B, b0, fn, o = {}) {
  if (B < b0) return;
  const p = pr(B, b0, b0 + 0.9), sc = lerp(0.86, 1, Ease.outBack(p, 2));
  g.save();
  g.translate(x + w / 2, y + h / 2); g.scale(sc, sc); g.rotate((1 - Ease.outExpo(p)) * (o.rot0 != null ? o.rot0 : -0.04)); g.translate(-(x + w / 2), -(y + h / 2));
  g.globalAlpha *= Math.min(1, p * 4);
  g.fillStyle = 'rgba(0,0,0,0.35)'; rr(x + 12, y + 12, w, h, o.r || 22); g.fill();
  g.fillStyle = o.fill || C.paper; rr(x, y, w, h, o.r || 22); g.fill();
  if (o.stroke) { g.lineWidth = 4; g.strokeStyle = o.stroke; rr(x, y, w, h, o.r || 22); g.stroke(); }
  fn();
  g.restore();
}
const sg = (v, d = 1) => (v > 0 ? '+' : v < 0 ? '-' : '') + Math.abs(v).toFixed(d);
// counting number: eases to v over `dur` beats from b0
function counter(v, B, b0, dur = 2, d = 1) { return v * Ease.outExpo(pr(B, b0, b0 + dur)); }
function valCol(v) { return v > 0.05 ? C.up : v < -0.05 ? C.down : C.cream; }

/* horizontal diverging bars. rows: [label, value, flag]; one row per `step` beats from b0 */
function hbars(B, rows, o) {
  const { x, y, rowH, labW, zero, scale, b0, step } = o;
  setFont(30, 700);
  rows.forEach((r, i) => {
    const a = b0 + i * step;
    if (B < a) return;
    const p = Ease.outExpo(pr(B, a, a + 1.2)), yy = y + i * rowH;
    const dim = o.focus && !o.focus.includes(i) ? 1 - 0.65 * pr(B, o.focusB, o.focusB + 1) : 1;
    g.save(); g.globalAlpha *= Math.min(1, p * 3) * dim;
    text(r[0], x + labW - 24 + (1 - p) * -40, yy, { size: o.ls || 36, w: 700, align: 'right', color: C.cream });
    const v = r[1] * Ease.outExpo(pr(B, a, a + 1.6)), bw = v * scale, h = rowH * 0.62;
    g.fillStyle = r[1] >= 0 ? C.up : C.down;
    if (Math.abs(r[1]) < 0.05) { g.fillStyle = C.dim; g.fillRect(zero - 3, yy - h / 2, 6, h); }
    else { rr(Math.min(zero, zero + bw), yy - h / 2, Math.max(1, Math.abs(bw)), h, 6); g.fill(); }
    const tx = r[1] >= 0 ? zero + Math.max(bw, 0) + 16 : zero + bw - 16;
    numText(sg(v), tx, yy + (o.ns || 34) * 0.36, { size: o.ns || 34, f: 'ant', align: r[1] >= 0 ? 'left' : 'right', color: r[1] >= 0 ? C.up : C.down });
    g.restore();
  });
  // zero axis
  const n = rows.length, a = pr(B, b0 - 1, b0);
  if (a > 0) { g.save(); g.globalAlpha *= a; g.fillStyle = C.dim; g.fillRect(zero - 1.5, y - rowH * 0.6, 3, rowH * n); g.restore(); }
}

/* ---------------- background: night club + vinyl ---------------- */
function background(B, t, F) {
  // section colour with a short crossfade
  let cur = SECT[0], prev = SECT[0];
  for (let i = 0; i < SECT.length; i++) if (B >= SECT[i].b) { cur = SECT[i]; prev = SECT[Math.max(0, i - 1)]; }
  fillAll(prev.bg);
  const k = pr(B, cur.b, cur.b + 2);
  if (k < 1) { g.globalAlpha = k; fillAll(cur.bg); g.globalAlpha = 1; } else fillAll(cur.bg);
  // spotlight
  const gr = g.createRadialGradient(W * 0.35, -120, 50, W * 0.35, -120, 1300);
  gr.addColorStop(0, 'rgba(255,236,190,0.13)'); gr.addColorStop(1, 'rgba(255,236,190,0)');
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  // vinyl record, bottom right, spinning; label breathes on the kick
  const vx = W - 150, vy = H + 120, R = 560, rot = t * 0.9;
  g.save(); g.translate(vx, vy); g.rotate(rot);
  g.fillStyle = 'rgba(0,0,0,0.28)'; g.beginPath(); g.arc(0, 0, R, 0, TAU); g.fill();
  g.strokeStyle = 'rgba(243,232,208,0.05)'; g.lineWidth = 2;
  for (let r = R - 20; r > 170; r -= 13) { g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); }
  g.strokeStyle = 'rgba(243,232,208,0.12)'; g.lineWidth = 6;
  g.beginPath(); g.arc(0, 0, R - 90, -0.5, 0.2); g.stroke();
  g.beginPath(); g.arc(0, 0, R - 260, 2.4, 2.9); g.stroke();
  const lr = 150 * (1 + F.kick * 0.04);
  circle(0, 0, lr, 'rgba(232,181,60,0.35)');
  circle(0, 0, 14, 'rgba(0,0,0,0.5)');
  g.restore();
  // modernist stripes at the left edge, one steps on each snare
  const sn = Math.floor((B - 1) / 2);
  for (let i = 0; i < 7; i++) {
    const on = B >= 0 && ((sn % 7) + 7) % 7 === i;
    g.fillStyle = on ? `rgba(232,181,60,${0.18 + F.snare * 0.4})` : 'rgba(243,232,208,0.05)';
    g.fillRect(0, 300 + i * 70, 26 + (on ? F.snare * 30 : 0), 34);
  }
  // grain-ish dust (deterministic per frame bucket)
  const fb = Math.floor(t * 12);
  g.fillStyle = 'rgba(243,232,208,0.10)';
  for (let i = 0; i < 26; i++) g.fillRect(rnd(i, fb) * W, rnd(i + 50, fb) * H, 2, 2);
}

/* ---------------- camera ---------------- */
function camera(B, t, F) {
  const imp = impactEnv(B);
  const z = 1 + F.kick * 0.004 + imp * 0.012;
  const sx = Math.sin(t * 0.27) * 5 + vnoise(t * 18, 1) * imp * 14, sy = Math.cos(t * 0.21) * 3 + vnoise(t * 18, 2) * imp * 14 + F.kick * 2;
  return { sx, sy, z, r: vnoise(t * 6, 3) * imp * 0.006 };
}

/* ---------------- chapter card, HUD, beat bar ---------------- */
function chapterCard(B, k) {
  const c = CH[k], b = c.b;
  if (B < b - 0.5 || B >= b + 8) return;
  const inn = Ease.outExpo(pr(B, b - 0.5, b + 0.5)), out = Ease.inOutCubic(pr(B, b + 6.8, b + 8));
  g.save();
  g.translate(0, (1 - inn) * H - out * (H + 80));
  g.fillStyle = c.acc; g.fillRect(-100, -100, W + 200, H + 200);
  g.fillStyle = C.ink; g.fillRect(-100, H * 0.72, W + 200, H);
  // piano-key stripes on the beats
  for (let i = 0; i < 4; i++) {
    const p = Ease.outExpo(pr(B, b + i, b + i + 0.8));
    g.fillStyle = i % 2 ? C.cream : C.ink; g.fillRect(160 + i * 64, H * 0.72 - 210 * p, 40, 210 * p);
  }
  slamIn(c.n, 300, 420, { size: 380, f: 'ant', color: C.ink, sh: 'rgba(0,0,0,0.18)', sd: 12 }, B, b);
  const ns = fitSize(c.name, 1250, 150, 800, 'han');
  if (B >= b + 2) {
    const e = Ease.outExpo(pr(B, b + 2, b + 3));
    text(c.name, 560 + (1 - e) * 260, 400, { size: ns, f: 'han', align: 'left', color: C.ink, alpha: e });
  }
  riseIn(c.sub, 566, 400 + ns * 0.8, { size: 48, w: 700, align: 'left', color: C.ink }, B, b + 4);
  riseIn('다음 주 시장 대응 · ' + c.n + ' / 06', 160, H * 0.72 + 90, { size: 30, w: 700, align: 'left', color: C.cream, alpha: 0.75 }, B, b + 1);
  g.restore();
}
function drawHUD(B) {
  if (B < 32 || B >= END - 8) return;
  const a = Math.min(pr(B, 32, 34), 1 - pr(B, END - 10, END - 8));
  g.save(); g.globalAlpha = a;
  text('시장단상 · 다음 주 대응', 64, 56, { size: 26, w: 800, align: 'left', color: C.cream, alpha: 0.8 });
  const k = CH.findIndex((c) => B >= c.b && B < c.e);
  if (k >= 0 && B >= CH[k].b + 8) {
    const c = CH[k], e = Ease.outExpo(pr(B, c.b + 8, c.b + 9));
    g.globalAlpha = a * e;
    const tw = textW(c.name, 28, 800, null, 'han');
    text(c.n, W - 64 - tw - 14, 56, { size: 32, f: 'ant', align: 'right', color: c.acc });
    text(c.name, W - 64, 58, { size: 28, f: 'han', align: 'right', color: C.cream });
  }
  g.restore();
}
function foot(s, B, a, z) {                            // source line, bottom left
  if (B < a || B >= z) return;
  g.save(); g.globalAlpha *= Math.min(pr(B, a, a + 1), 1 - pr(B, z - 1, z));
  text(s, 64, H - 66, { size: 22, w: 600, align: 'left', color: C.cream, alpha: 0.55 });
  g.restore();
}
function drawBeatBar(B) {
  if (B < 0 || B >= END - 6) return;
  const y = H - 30;
  g.save();
  g.globalAlpha = 0.18; g.fillStyle = C.cream; g.fillRect(64, y - 2, W - 128, 3);
  g.globalAlpha = 0.85; g.fillStyle = C.brass; g.fillRect(64, y - 2, (W - 128) * clamp(B / (END - 8)), 3);
  const beat = Math.floor(B) % 4, fr = B - Math.floor(B);
  for (let i = 0; i < 4; i++) {
    const on = i === beat;
    const s = on ? 1 + 0.7 * Math.exp(-fr * 6) : 1;
    g.globalAlpha = on ? 1 : 0.28;
    circle(W / 2 - 39 + i * 26, y - 22, 6 * s, on && i === 0 ? C.brass : C.cream);
  }
  g.restore();
}

/* ============================================================
   INTRO (beats 0–32): headlines shake, then the line holds still
   ============================================================ */
const NEWS = [
  ['중간선거 충격', 0.2, 0.22, 2], ['엔비디아 스캔들', 0.7, 0.18, 4], ['금리 5.1% 급등', 0.28, 0.72, 6], ['앤트로픽 상장', 0.76, 0.66, 8],
  ['VIX 급등락', 0.5, 0.12, 10], ['공매도 제한', 0.13, 0.48, 11], ['12월 FOMC', 0.86, 0.42, 12], ['코스피 -5.4%', 0.52, 0.86, 13],
  ['비트코인 -11.6%', 0.36, 0.36, 14], ['속보', 0.66, 0.3, 15], ['HBM4', 0.9, 0.84, 16], ['SNS 루머', 0.1, 0.84, 17],
];
impact(24, 25, 26, 27, OUTRO + 32, OUTRO + 33, OUTRO + 34, OUTRO + 35);
function newsStorm(B, t, b0, sweep, scale = 1) {
  NEWS.forEach(([s, fx, fy, b], i) => {
    const a = b0 + b;
    if (B < a) return;
    const p = pr(B, a, a + 0.6), sw = Ease.inCubic(pr(B, sweep + i * 0.08, sweep + 1.5 + i * 0.08));
    if (sw >= 1) return;
    const tt = t, amp = 1 + pr(B, b0 + 14, b0 + 20) * 2;
    const x = fx * W + vnoise(tt * 9 + i * 7, 4) * 8 * amp, y = fy * H + vnoise(tt * 9 + i * 5, 5) * 8 * amp + sw * 900;
    g.save(); g.translate(x, y); g.rotate(vnoise(tt * 7 + i, 6) * 0.05 * amp + sw * (i % 2 ? 0.6 : -0.6));
    const sc = Ease.outBack(p, 2.4) * scale; g.scale(sc, sc);
    g.globalAlpha *= Math.min(1, p * 4) * (1 - sw) * 0.9;
    const red = i % 3 === 0;
    pill(s, 0, 0, { size: 44, w: 800, fill: red ? C.tomato : 'rgba(243,232,208,0.12)', color: red ? C.white : C.cream, stroke: red ? null : 'rgba(243,232,208,0.35)', lw: 2 });
    g.restore();
  });
}
function sIntro(B, t, F) {
  // count-in: four beats of a ticking metronome line
  group(B, 0, 4, () => {
    for (let i = 0; i < 4; i++) if (B >= i) popIn(String(i + 1), CX - 150 + i * 100, CY, { size: 90, f: 'ant', color: i === 0 ? C.brass : C.cream, sh: false }, B, i, 0.6);
  }, { dy: 0, din: 0.3, dout: 0.5 });
  newsStorm(B, t, 2, 18);
  if (B >= 20) {
    const y1 = CY - 120, y2 = CY + 110;
    shakeLine('뉴스에 흔들리지 말고', CX, y1, { size: 120, f: 'han', color: C.cream }, B, 20, 23.5, 1.4);
    heavy('묵직하게 유지', CX, y2, { size: 210, f: 'han', color: C.brass }, B, 23.5, 1);
    // floor line that takes the weight
    const fp = Ease.outExpo(pr(B, 24, 25.5));
    g.fillStyle = C.brass; g.fillRect(CX - 560 * fp, y2 + 120, 1120 * fp, 8);
    for (let k = 0; k < 4; k++) confetti(B, 24 + k, CX - 330 + k * 220, y2 + 110, { n: 14, seed: 10 + k, a0: -Math.PI / 2, spread: 2.2, v0: 200, v1: 600, grav: 900, life: 0.9, s0: 5, s1: 11, cols: [C.cream, C.brassL, C.brass] });
    riseIn('시장단상 · 다음 주 대응  |  2026. 11. 15', CX, y2 + 190, { size: 34, w: 700, color: C.cream, alpha: 0.75 }, B, 28);
  }
}

/* ============================================================
   01 · 중간선거 2주 성적표 (32–96)
   ============================================================ */
const ASSETS = [
  ['유로스톡스50', 4.1], ['달러지수', 1.5], ['중국 CSI300', 0.5], ['한국국채 10년', 0.0], ['금 (GLD)', -1.1],
  ['미국 장기국채 (TLT)', -2.1], ['미국 반도체지수', -4.3], ['코스피', -5.4], ['원유 (USO)', -8.0], ['비트코인 (IBIT)', -11.6],
];
function sMidterm(B, t, F) {
  const b = 32, L = B - b;
  // two big index numbers
  group(B, b + 8, b + 22, () => {
    text('중간선거(11/3) 이후 2주 · 수익률', CX, 250, { size: 40, w: 700, color: C.cream, alpha: 0.8 });
    [['S&P500', -0.1, b + 8, CX - 420], ['나스닥100', -0.8, b + 10, CX + 420]].forEach(([n, v, a, x]) => {
      if (B < a) return;
      popIn(n, x, 380, { size: 64, f: 'han', color: C.cream }, B, a);
      const vv = counter(v, B, a, 2.5);
      g.save(); const e = Ease.outBack(pr(B, a + 0.5, a + 1.5), 2); g.translate(x, 600); g.scale(e, e);
      numUnit(sg(vv), '%', 0, 0, { size: 230, f: 'ant', color: C.down, unitSize: 100, uf: 'ant' });
      g.restore();
    });
    stamp('거의 제자리', CX, 790, { size: 92, color: C.brass, rot: -0.05 }, B, b + 14);
  }, { dout: 1.2 });
  // asset bars
  group(B, b + 22, b + 54, () => {
    text('주요 자산 · 중간선거 이후 수익률 %', 180, 170, { size: 40, f: 'han', align: 'left', color: C.cream });
    hbars(B, ASSETS, { x: 100, y: 260, rowH: 70, labW: 470, zero: 1250, scale: 44, b0: b + 23, step: 2, ns: 38, focus: [1, 4, 5, 9], focusB: b + 43 });
    // safe havens
    const hv = [['채권도', 5], ['금도', 4], ['달러도', 1], ['코인도', 9]];
    hv.forEach(([s, row], i) => {
      const a = b + 44 + i;
      if (B < a) return;
      chipIn(s, 1560, 330 + i * 120, { size: 48, w: 900, fill: C.brass, color: C.ink, h: 82, padX: 32 }, B, a);
    });
    stamp('피난처가 아니었다', 1560, 850, { size: 58, color: C.tomato, fill: C.ink }, B, b + 48);
  }, { dy: 30 });
  foot('2026.11.13 기준 · 11/3 종가 대비 · 원문: 같이 걸을까. plainVanilla', B, b + 22, b + 54);
  // noise vs signal
  if (B >= b + 54) {
    const noise = ['매스컴', 'SNS', '속보', '이벤트', '이벤트', '또 이벤트', '루머', '알림'];
    noise.forEach((s, i) => {
      const a = b + 54 + i * 0.5;
      if (B < a) return;
      const fade = 1 - pr(B, b + 58, b + 62);
      const x = CX + Math.cos(i * 2.39) * (520 + (i % 3) * 120), y = CY + Math.sin(i * 2.39) * 330;
      g.save(); g.globalAlpha *= Math.min(1, pr(B, a, a + 0.4)) * fade * 0.8;
      g.translate(x + vnoise(t * 16 + i, 1) * 10, y + vnoise(t * 16 + i, 2) * 10);
      text(s, 0, 0, { size: 44, w: 800, color: C.cream });
      g.restore();
    });
    group(B, b + 56, b + 64, () => {
      wipeIn('소음 속에서', CX, CY - 70, { size: 130, f: 'han', color: C.cream }, B, b + 56, 1.2);
      wipeIn('멀어지기', CX, CY + 100, { size: 150, f: 'han', color: C.brass }, B, b + 58, 1.2);
      riseIn('이벤트는 매초 쏟아지겠지만, 시장의 본질을 흔들지는 못한다', CX, CY + 230, { size: 36, w: 700, color: C.cream, alpha: 0.8 }, B, b + 60);
    }, { dy: 0, dout: 0.8 });
  }
}

/* ============================================================
   02 · 대만 vs 한국 (96–160)
   ============================================================ */
function sTaiwan(B, t, F) {
  const b = 96;
  group(B, b + 8, b + 64, () => {
    const lx = 520, rx = 1400, zy = 250, sc = 28;
    // headers + bars hanging from a zero line
    [['대만 EWT', -0.9, lx, b + 8, C.sky], ['한국 EWY', -7.9, rx, b + 10, C.tomato]].forEach(([n, v, x, a, col]) => {
      if (B < a) return;
      popIn(n, x, 180, { size: 62, f: 'han', color: C.cream }, B, a);
      const vv = counter(v, B, a + 0.5, 2.5), h = -vv * sc;
      g.fillStyle = col; g.fillRect(x - 110, zy, 220, h);
      numUnit(sg(vv), '%', x, zy + h + 105, { size: 110, f: 'ant', color: col, unitSize: 60, uf: 'ant' });
    });
    if (B >= b + 7) { g.fillStyle = C.dim; g.fillRect(lx - 200, zy - 2, rx - lx + 400, 4); }
    // Taiwan: three reasons
    const why = ['증시안정기금 가동 예고', '공매도 한도 30% → 3%', 'TSMC 10월 사상 최대 매출 · 배당 상향'];
    why.forEach((s, i) => {
      const a = b + 18 + i * 4;
      card(lx - 330, 560 + i * 118, 660, 92, B, a, () => {
        text(String(i + 1), lx - 290, 606 + i * 118, { size: 52, f: 'ant', color: C.tomato });
        text(s, lx - 245, 606 + i * 118, { size: s.length > 16 ? 32 : 38, w: 800, align: 'left', color: C.ink });
      }, { r: 16 });
    });
    stamp('일주일 만에 원래 수준', lx, 470, { size: 50, color: C.mint, fill: C.night, rot: -0.04 }, B, b + 30);
    // Korea: hand-written asides
    slamIn('한국은 뭐지?', rx, 700, { size: 96, f: 'han', color: C.cream }, B, b + 36);
    [['밍기적', -170, 0], ['눈치', 130, 1], ['쓸데없이 신중', 0, 2]].forEach(([s, dx, i]) => {
      const a = b + 40 + i * 2;
      popIn(s, rx + dx, 830 + (i === 2 ? 100 : 0), { size: i === 2 ? 92 : 84, f: 'pen', color: C.brassL, sh: false }, B, a);
    });
    riseIn('할 수 있는 게 제한적인 건 알지만, 오를 때와 사뭇 다른 대응', rx, 1010, { size: 28, w: 700, color: C.cream, alpha: 0.7 }, B, b + 48);
  }, { dy: 30 });
  foot('미국 상장 국가 ETF · 2026.11.13 기준, 11/3 종가 대비', B, b + 8, b + 64);
}

/* ============================================================
   03 · 업종 순환 + VIX (160–224)
   ============================================================ */
const SECTORS = [
  ['커뮤니케이션', 5.5], ['필수소비재', 4.0], ['헬스케어', 2.1], ['금융', 2.1], ['S&P500', 0.0],
  ['나스닥100', -0.8], ['소프트웨어', -1.4], ['정보기술', -3.6], ['반도체 (SOXX)', -3.7],
];
function sRotation(B, t, F) {
  const b = 160;
  group(B, b + 8, b + 34, () => {
    // flow: 기술주 → 방어·가치주
    const y = 190;
    popIn('기술주', 520, y, { size: 74, f: 'han', color: C.cream }, B, b + 8);
    if (B >= b + 10) {
      const p = Ease.inOutCubic(pr(B, b + 10, b + 12));
      arrow(700, y, 700 + 480 * p, y, C.mint, 12, 36, 1);
      for (let i = 0; i < 6; i++) { const ph = fract((B - b - 10) / 2 + i / 6); if (B > b + 11) circle(720 + ph * 440, y + Math.sin(ph * TAU + i) * 18, 9, C.brass); }
    }
    popIn('방어 · 가치주', 1420, y, { size: 74, f: 'han', color: C.mint }, B, b + 12);
    hbars(B, SECTORS, { x: 220, y: 330, rowH: 70, labW: 420, zero: 1000, scale: 60, b0: b + 16, step: 1, ns: 36, focus: [7, 8], focusB: b + 27 });
    if (B >= b + 27) {
      const p = Ease.outExpo(pr(B, b + 27, b + 28.5));
      g.strokeStyle = C.brass; g.lineWidth = 5; g.setLineDash([12, 10]);
      rr(560, 330 + 6.5 * 70, 640 * p, 140, 14); g.stroke(); g.setLineDash([]);
      stamp('-3%대로 좁혔다 = 희망적', 1480, 330 + 7.5 * 70, { size: 48, color: C.brass, rot: -0.04 }, B, b + 28);
    }
  }, { dy: 30 });
  group(B, b + 34, b + 64, () => {
    // defensive? not cheap
    slamIn('디펜시브 만세?', 560, 300, { size: 104, f: 'han', color: C.cream }, B, b + 34);
    if (B >= b + 36) { const p = Ease.outExpo(pr(B, b + 36, b + 37)); g.fillStyle = C.tomato; g.fillRect(170, 300, 780 * p, 12); }
    popIn('글쎄', 1040, 300, { size: 96, f: 'pen', color: C.tomato, sh: false }, B, b + 37);
    riseIn('필수소비 · 헬스케어, 연초 이후 +20% 넘어', 560, 430, { size: 40, w: 700, color: C.cream, alpha: 0.85 }, B, b + 39);
    popIn('일단 얘들이 싼 게 아녀', 560, 560, { size: 92, f: 'pen', color: C.brassL, sh: false }, B, b + 42);
    // VIX gauge
    const gx = 1430, gy = 620;
    if (B >= b + 46) {
      const v = lerp(34, 18.4, Ease.inOutCubic(pr(B, b + 47, b + 50)));
      g.save(); g.globalAlpha *= Ease.outExpo(pr(B, b + 46, b + 47));
      arcStroke(gx, gy, 250, Math.PI, TAU, C.faint, 44, 'butt');
      arcStroke(gx, gy, 250, Math.PI, Math.PI + Math.PI * (20 / 40), 'rgba(127,214,184,0.55)', 44, 'butt');
      arcStroke(gx, gy, 250, Math.PI + Math.PI * (20 / 40), TAU, 'rgba(228,87,46,0.45)', 44, 'butt');
      const a = Math.PI + Math.PI * clamp(v / 40);
      g.strokeStyle = C.cream; g.lineWidth = 10; g.lineCap = 'round';
      line(gx, gy, gx + Math.cos(a) * 200, gy + Math.sin(a) * 200); g.lineCap = 'butt';
      circle(gx, gy, 18, C.cream);
      text('VIX', gx, gy - 380, { size: 46, f: 'ant', color: C.cream });
      numText(v.toFixed(1), gx, gy + 110, { size: 110, f: 'ant', align: 'center', color: v < 20 ? C.mint : C.tomato });
      text('20', gx, gy - 305, { size: 28, w: 800, color: C.dim });
      g.restore();
      riseIn('다시 20 아래로', gx, gy + 170, { size: 40, f: 'han', color: C.mint }, B, b + 50);
    }
    chipIn('숏 되감기', 1250, 880, { size: 34, w: 800, fill: C.cream, color: C.ink, h: 64 }, B, b + 52);
    chipIn('볼타겟 펀드 매수', 1590, 880, { size: 34, w: 800, fill: C.cream, color: C.ink, h: 64 }, B, b + 54);
    stamp('긍정적 시그널', 560, 800, { size: 76, color: C.mint, fill: C.night }, B, b + 56);
  }, { dy: 30 });
  foot('미국 섹터 ETF · 2026.11.13 기준, 11/3 종가 대비', B, b + 8, b + 34);
}

/* ============================================================
   04 · 다음 주 캘린더 (224–304)
   ============================================================ */
const DAYS = [['16', '월'], ['17', '화'], ['18', '수'], ['19', '목'], ['20', '금']];
function weekStrip(B, b0, focus, fb) {
  const x0 = 260, w = 280, y = 170;
  DAYS.forEach(([d, wd], i) => {
    const a = b0 + i;
    if (B < a) return;
    const p = Ease.outBack(pr(B, a, a + 0.8), 2), on = focus.includes(i) && B >= fb;
    const x = x0 + i * w + w / 2;
    g.save(); g.translate(x, y); g.scale(p, p);
    g.fillStyle = on ? C.brass : 'rgba(243,232,208,0.08)'; rr(-w / 2 + 10, -70, w - 20, 140, 18); g.fill();
    numText(d, -18, 34, { size: 92, f: 'ant', align: 'right', color: on ? C.ink : C.cream });
    text(wd, 10, 6, { size: 46, f: 'han', align: 'left', color: on ? C.ink : C.dim });
    g.restore();
  });
}
function sCalendar(B, t, F) {
  const b = 224;
  if (B < b + 8 || B >= b + 80) return;
  const fade = 1 - pr(B, b + 79, b + 80);
  g.save(); g.globalAlpha *= fade;
  const focus = B < b + 54 ? [2] : [2, 3];
  weekStrip(B, b + 8, focus, B < b + 54 ? b + 14 : b + 54);
  // NVIDIA earnings call (18 Wed 07:00 KST)
  group(B, b + 14, b + 54, () => {
    card(160, 300, 1600, 150, B, b + 14, () => {
      numText('07:00', 210, 410, { size: 104, f: 'ant', align: 'left', color: C.tomato });
      text('엔비디아 3분기 실적 · 컨퍼런스콜', 520, 362, { size: 54, f: 'han', align: 'left', color: C.ink });
      text('한국시간 18일 아침, 한국장 개시 전', 522, 420, { size: 30, w: 700, align: 'left', color: C.inkD });
    }, { r: 18 });
    // last guidance
    group(B, b + 18, b + 30, () => {
      text('지난 가이던스', 300, 560, { size: 38, w: 800, align: 'left', color: C.dim });
      const v = counter(1080, B, b + 18, 2.5, 0);
      numUnit(fmt(v), '억 달러', 300, 700, { size: 150, f: 'ant', align: 'left', color: C.cream, unitSize: 54, uf: 'han' });
      riseIn('±2%', 1020, 690, { size: 60, f: 'ant', align: 'left', color: C.dim }, B, b + 20);
      text('총마진', 1300, 560, { size: 38, w: 800, align: 'left', color: C.dim, alpha: pr(B, b + 22, b + 23) });
      if (B >= b + 22) numUnit(counter(74, B, b + 22, 2, 0).toFixed(0), '%', 1300, 700, { size: 150, f: 'ant', align: 'left', color: C.cream, unitSize: 70, uf: 'ant' });
      riseIn('±0.5%p', 1300, 770, { size: 34, w: 800, align: 'left', color: C.dim }, B, b + 23);
      riseIn('이번 3분기는 소폭 상회할 가능성 높음 → 주가를 좌지우지하진 않을 것', CX, 880, { size: 36, w: 700, color: C.cream, alpha: 0.85 }, B, b + 25);
    }, { dy: 20, dout: 0.8 });
    group(B, b + 30, b + 54, () => {
      slamIn('관건은 컨피던스', 560, 590, { size: 100, f: 'han', color: C.brass }, B, b + 30);
      riseIn('젠슨 황 없는 컨콜에서 담대한 자신감을 보일까', 560, 690, { size: 34, w: 700, color: C.cream, alpha: 0.85 }, B, b + 32);
      text('귀 기울일 세 가지', 1180, 540, { size: 32, w: 800, align: 'left', color: C.dim, alpha: pr(B, b + 33, b + 34) });
      ['HBM4 조달 비용', '공급 부족 정도', '공급처 다변화'].forEach((s, i) => {
        const a = b + 34 + i * 2;
        if (B < a) return;
        checkMark(1200, 615 + i * 82, 44, C.mint, Ease.outCubic(pr(B, a, a + 0.8)));
        riseIn(s, 1245, 615 + i * 82, { size: 46, f: 'han', align: 'left', color: C.cream }, B, a, 0.8);
      });
      if (B >= b + 40) {
        arrow(1200, 880, 1200 + 90 * Ease.outCubic(pr(B, b + 40, b + 41)), 880, C.brass, 8, 24);
        chipIn('삼성전자 · SK하이닉스', 1320, 880, { size: 40, w: 900, fill: C.brass, color: C.ink, h: 76, align: 'left' }, B, b + 40);
      }
      riseIn('가격은 이미 엔비디아가 끌려가는 상황, 긍정적 내용 예상', 560, 800, { size: 32, w: 700, color: C.mint }, B, b + 42);
      // NVDA drawdown
      if (B >= b + 46) {
        text('엔비디아 고점 대비', 560, 880, { size: 30, w: 800, color: C.dim });
        numUnit(sg(counter(-33, B, b + 46, 2, 0), 0), '%', 560, 985, { size: 110, f: 'ant', color: C.down, unitSize: 54, uf: 'ant' });
      }
      popIn('그냥 귀 막고 지켜보면 됨', 1480, 955, { size: 56, f: 'pen', color: C.brassL, sh: false }, B, b + 50);
    }, { dy: 20 });
  }, { dy: 0, dout: 1 });
  // Anthropic pricing + listing (18–19)
  group(B, b + 54, b + 80, () => {
    card(160 + 2 * 280 + 10, 300, 540, 200, B, b + 54, () => {
      text('앤트로픽', 720 + 270, 360, { size: 70, f: 'han', color: C.ink });
      text('18일 공모가 결정 · 19일 상장', 720 + 270, 440, { size: 34, w: 800, color: C.inkD });
    }, { r: 18, rot0: 0.04 });
    slamIn('빅 이벤트', CX, 620, { size: 120, f: 'han', color: C.brass }, B, b + 58);
    riseIn('수요가 강하면 → 반도체 전반의 회복 탄성도 강해진다', CX, 760, { size: 44, w: 800, color: C.cream }, B, b + 62);
    riseIn('M7 "왕의 귀환"도 상장까지 지켜보고 판단해도 늦지 않다', CX, 840, { size: 36, w: 700, color: C.cream, alpha: 0.75 }, B, b + 66);
    chipIn('반도체 · AI 인프라에 긍정적 기대', CX, 950, { size: 36, w: 800, fill: C.mint, color: C.ink, h: 70 }, B, b + 70);
  }, { dy: 20 });
  g.restore();
}

/* ============================================================
   05 · 금리 (304–352)
   ============================================================ */
// US 10Y yield, traced by eye from the chart in the note (May → 11/13): a sketch, not data
const Y10 = (() => {
  const key = [[0, 4.62], [6, 4.45], [12, 4.50], [20, 4.58], [28, 4.62], [36, 4.66], [44, 4.70], [52, 4.96], [58, 5.18], [63, 5.36], [68, 5.28], [74, 5.12], [80, 4.98], [86, 4.86], [90, 4.82], [93, 4.95], [96, 5.14]];
  const out = [];
  for (let i = 0; i <= 96; i++) {
    let k = 0; while (k < key.length - 2 && key[k + 1][0] < i) k++;
    const [x0, y0] = key[k], [x1, y1] = key[k + 1], f = clamp((i - x0) / (x1 - x0));
    out.push(lerp(y0, y1, Ease.inOutSine(f)) + (i === 96 || i === 0 ? 0 : vnoise(i * 0.9, 7) * 0.035));
  }
  return out;
})();
function sRates(B, t, F) {
  const b = 304;
  group(B, b + 8, b + 48, () => {
    const x0 = 160, x1 = 1220, y0 = 230, y1 = 820, lo = 4.3, hi = 5.6;
    const X = (i) => lerp(x0, x1, i / 96), Y = (v) => lerp(y1, y0, (v - lo) / (hi - lo));
    // axes
    g.strokeStyle = C.faint; g.lineWidth = 2;
    for (const v of [4.4, 4.8, 5.2, 5.6]) { line(x0, Y(v), x1, Y(v)); text(v.toFixed(1) + '%', x1 + 20, Y(v), { size: 24, w: 700, align: 'left', color: C.dim }); }
    ['5월', '6월', '7월', '8월', '9월', '10월', '11월'].forEach((m, i) => text(m, X(i * 14.5 + 4), y1 + 34, { size: 24, w: 700, color: C.dim }));
    // 5.0–5.5 band
    if (B >= b + 28) {
      const p = Ease.outExpo(pr(B, b + 28, b + 29.5));
      g.fillStyle = 'rgba(232,181,60,0.13)'; g.fillRect(x0, Y(5.5), (x1 - x0) * p, Y(5.0) - Y(5.5));
      g.strokeStyle = C.brass; g.setLineDash([10, 8]); g.lineWidth = 3; line(x0, Y(5.5), x0 + (x1 - x0) * p, Y(5.5)); line(x0, Y(5.0), x0 + (x1 - x0) * p, Y(5.0)); g.setLineDash([]);
    }
    // line, drawn over 8 beats
    const p = pr(B, b + 8, b + 16), n = Math.max(1, Math.floor(96 * p));
    g.strokeStyle = C.sky; g.lineWidth = 6; g.lineJoin = 'round';
    g.beginPath(); for (let i = 0; i <= n; i++) { const xx = X(i), yy = Y(Y10[i]); i ? g.lineTo(xx, yy) : g.moveTo(xx, yy); } g.stroke(); g.lineJoin = 'miter';
    circle(X(n), Y(Y10[n]), 11 + F.kick * 4, C.cream);
    if (B >= b + 16) {
      ring(B, b + 16, X(90), Y(4.82), { r: 90, col: C.mint, life: 0.8, lw: 6 });
      chipIn('선거 후 블루웨이브 4.8%대', X(90) - 260, Y(4.82) + 80, { size: 28, w: 800, fill: C.mint, color: C.ink, h: 56 }, B, b + 16);
    }
    if (B >= b + 18) {
      ring(B, b + 18, X(96), Y(5.14), { r: 120, col: C.tomato, life: 0.8, lw: 8 });
      popIn('5.1%', X(96) - 30, Y(5.14) - 80, { size: 90, f: 'ant', color: C.tomato }, B, b + 18);
    }
    text('미국 10년물 국채금리 (%)', x0, 180, { size: 34, f: 'han', align: 'left', color: C.cream });
    pill('원문 차트를 따라 그린 개략', x1 + 60, 180, { size: 20, w: 700, fill: C.faint, color: C.dim, h: 34, padX: 14, align: 'right' });
    // right column
    const rx = 1360;
    chipIn('12월 FOMC 인상, 거의 확정', rx, 330, { size: 34, w: 800, fill: C.cream, color: C.ink, h: 66, align: 'left' }, B, b + 22);
    chipIn('내년 1분기 인상 가능성 ↑', rx, 420, { size: 34, w: 800, fill: 'rgba(243,232,208,0.18)', color: C.cream, h: 66, align: 'left' }, B, b + 24);
    riseIn('5% 밑도, 5.5% 위도 어렵다', rx, 540, { size: 44, f: 'han', align: 'left', color: C.brass }, B, b + 29);
    riseIn('금리가 이 자리에서 버티며', rx, 640, { size: 36, w: 700, align: 'left', color: C.cream }, B, b + 34);
    riseIn('일드커브가 다시 스티프해지면', rx, 690, { size: 36, w: 700, align: 'left', color: C.cream }, B, b + 35);
    riseIn('기술주 → 가치주 순환에 제동', rx, 770, { size: 40, f: 'han', align: 'left', color: C.sky }, B, b + 38);
    stamp('기술주 회복 가능성 ↑', rx + 230, 900, { size: 54, color: C.mint, fill: C.night }, B, b + 40);
  }, { dy: 20 });
}

/* ============================================================
   06 · 한국의 숙제 (352–392)
   ============================================================ */
function sKorea(B, t, F) {
  const b = 352;
  group(B, b + 8, b + 40, () => {
    const base = 880, sc = 0.95;
    [['대만', 570, 330, b + 8, C.sky], ['일본', 340, 620, b + 10, C.cream], ['한국', 250, 910, b + 12, C.tomato]].forEach(([n, v, x, a, col]) => {
      if (B < a) return;
      const vv = counter(v, B, a, 2.5, 0), h = vv * sc;
      g.fillStyle = col; g.fillRect(x - 100, base - h, 200, h);
      numUnit(Math.round(vv) + '', '%', x, base - h - 30, { size: 90, f: 'ant', color: col, unitSize: 46, uf: 'ant' });
      text(n, x, base + 56, { size: 48, f: 'han', color: C.cream });
    });
    text('10년 누적 총수익률', 160, 160, { size: 40, f: 'han', align: 'left', color: C.cream });
    // right column: why
    const rx = 1180;
    riseIn('대만 PBR 2.5배 vs 한국 1배', rx, 300, { size: 44, f: 'han', align: 'left', color: C.cream }, B, b + 16);
    riseIn('배당성향은 대만이 약 3배', rx, 380, { size: 40, w: 800, align: 'left', color: C.cream, alpha: 0.85 }, B, b + 18);
    riseIn('저평가 지표보다 중요한 것', rx, 500, { size: 36, w: 700, align: 'left', color: C.dim }, B, b + 21);
    ['안정적이고 높은 ROE', '투명한 거버넌스', '나눔의 주주환원'].forEach((s, i) => chipIn(s, rx, 590 + i * 92, { size: 40, w: 900, fill: C.brass, color: C.ink, h: 74, align: 'left' }, B, b + 22 + i * 2));
    stamp('밸류업, 고삐를 늦추지 말 것', rx + 330, 930, { size: 50, color: C.brass, fill: C.night }, B, b + 30);
  }, { dy: 20 });
  foot('대만 가권 · 닛케이 225 · 코스피 10년 누적 총수익률 (원문 차트)', B, b + 8, b + 40);
}

/* ============================================================
   OUTRO (392–452): checklist, the line again, credits
   ============================================================ */
const TODO = [
  ['소음과 거리 두기', '이벤트는 계속 쏟아진다, 본질은 흔들리지 않는다'],
  ['18일 07:00 엔비디아 컨콜', '컨피던스, 그리고 HBM4 → 삼성전자 · 하이닉스'],
  ['18 – 19일 앤트로픽', '공모가 결정과 상장 이후 주가 흐름'],
  ['금리 5%대 버티기', '일드커브가 서면 기술주 회복 신호'],
  ['내년 랠리 기대는 여전', '선거 영향은 가라앉는 중'],
];
function sOutro(B, t, F) {
  const b = OUTRO;
  group(B, b, b + 28, () => {
    slamIn('다음 주 대응', 160 + textW('다음 주 대응', 96, 800, null, 'han') / 2, 170, { size: 96, f: 'han', color: C.brass }, B, b);
    TODO.forEach(([h, s], i) => {
      const a = b + 4 + i * 4, y = 330 + i * 140;
      if (B < a) return;
      const e = Ease.outExpo(pr(B, a, a + 1));
      g.save(); g.globalAlpha *= e; g.translate((1 - e) * -80, 0);
      g.strokeStyle = C.cream; g.lineWidth = 4; rr(160, y - 34, 68, 68, 12); g.stroke();
      checkMark(194, y, 56, C.mint, Ease.outCubic(pr(B, a + 1, a + 2)));
      text(h, 270, y - 6, { size: 58, f: 'han', align: 'left', color: C.cream });
      text(s, 270 + textW(h, 58, 800, null, 'han') + 36, y, { size: 32, w: 700, align: 'left', color: C.cream, alpha: 0.65 });
      g.restore();
    });
  }, { dy: 0 });
  if (B >= b + 28 && B < b + 46) {
    const out = Ease.inCubic(pr(B, b + 44.5, b + 46));
    g.save(); g.globalAlpha *= 1 - out;
    shakeLine('뉴스에 흔들리지 말고', CX, CY - 140, { size: 120, f: 'han', color: C.cream }, B, b + 28, b + 31.5, 1.4);
    heavy('묵직하게 유지', CX, CY + 90, { size: 210, f: 'han', color: C.brass }, B, b + 31.5, 1);
    const fp = Ease.outExpo(pr(B, b + 32, b + 33.5));
    g.fillStyle = C.brass; g.fillRect(CX - 560 * fp, CY + 210, 1120 * fp, 8);
    for (let k = 0; k < 4; k++) confetti(B, b + 32 + k, CX - 330 + k * 220, CY + 200, { n: 14, seed: 30 + k, a0: -Math.PI / 2, spread: 2.2, v0: 200, v1: 600, grav: 900, life: 0.9, s0: 5, s1: 11, cols: [C.cream, C.brassL, C.brass] });
    g.restore();
  }
  if (B >= b + 46) {
    const a = b + 46;
    g.save(); g.globalAlpha *= 1 - pr(B, END - 1.5, END);
    popIn('묵직하게', CX, 330, { size: 120, f: 'han', color: C.brass }, B, a);
    riseIn('원문 · 같이 걸을까. plainVanilla 「시장단상 _ 뉴스에 흔들리지 말고 묵직하게 유지」 2026.11.14', CX, 520, { size: 30, w: 700, color: C.cream, alpha: 0.85 }, B, a + 2);
    riseIn('음악 · Fusion Jazz Base (아울러 · made with Suno)', CX, 590, { size: 30, w: 700, color: C.cream, alpha: 0.85 }, B, a + 3);
    riseIn('수치는 2026.11.13 기준 · 정보 제공용이며 투자 권유가 아닙니다', CX, 690, { size: 26, w: 600, color: C.cream, alpha: 0.6 }, B, a + 4);
    g.restore();
  }
}

/* ---------------- engine ---------------- */
const SCENES = [
  { b0: 0, b1: 32, f: sIntro },
  { b0: 32, b1: 96, f: sMidterm },
  { b0: 96, b1: 160, f: sTaiwan },
  { b0: 160, b1: 224, f: sRotation },
  { b0: 224, b1: 304, f: sCalendar },
  { b0: 304, b1: 352, f: sRates },
  { b0: 352, b1: 392, f: sKorea },
  { b0: OUTRO, b1: END + 2, f: sOutro },
];
function drawFrame(t) {
  const B = beatOf(t);
  const F = { kick: kickEnv(B), snare: snareEnv(B), energy: energyAt(t) };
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
  for (let k = 0; k < CH.length; k++) chapterCard(B, k);
  drawBeatBar(B);
  let flash = 0;
  for (const c of CH) { const d = (B - c.b) * SPB; if (d >= 0 && d < 0.5) flash = Math.max(flash, 0.25 * Math.exp(-d * 8)); }
  return { flash };
}
