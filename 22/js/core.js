'use strict';
/* ============================================================
   CORE: maths, beat clock, colour, type, the one line
   ============================================================ */
const W = 1920, H = 1080, CX = W / 2, CY = H / 2, TAU = Math.PI * 2;
let g = null; // the 2D context being drawn on

const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const lerp = (a, b, t) => a + (b - a) * t;
const pr = (x, a, b) => clamp((x - a) / (b - a));
const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
const outExpo = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 - Math.pow(2, -10 * x));
const outCubic = (x) => 1 - Math.pow(1 - clamp(x), 3);
const inOut = (x) => { x = clamp(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };

/* ---------------- beats: a steady 89 BPM, 62 bars ---------------- */
const BPM = 89, BEAT = 60 / BPM, T0 = 0.544, DUR = 168;
const beatOf = (t) => (t - T0) / BEAT, timeOf = (b) => T0 + b * BEAT;
// envelope of the last drum hit in a 16th-note track: 1 on the hit, decays
function drum(track, B, k = 3.2, min = 4) {
  const s = B * 4, i = Math.floor(s + 0.05); let v = 0;
  for (let j = i; j > i - 6 && j >= 0; j--) { const a = +track[j]; if (a >= min) v = Math.max(v, (a / 9) * Math.exp(-((s - j) / 4) * k * 2)); }
  return clamp(v);
}
// The groove is 3-3-3-3-4 sixteenths. steps(l): accents passed since beat 0, moving just after each accent and then standing still.
const GROOVE = [0, 0.75, 1.5, 2.25, 3];
function steps(l, len = 0.6) {
  if (l < 0) return 0;
  const bar = Math.floor(l / 4), x = l - bar * 4; let k = 0; while (k < 4 && GROOVE[k + 1] <= x + 1e-6) k++;
  return bar * 5 + k + outExpo((x - GROOVE[k]) / len);
}
// 0..1 over n bars from beat a, advancing on the accents
const ride = (l, a, bars) => clamp(steps(l - a) / (bars * 5));

/* ---------------- colour ---------------- */
const INK = '#141821', NIGHT = '#10141D', BONE = '#F1F4F2', LIME = '#CBEF43', RED = '#CF3327', BLUE = '#1F55D0';
let dark = false;
const ink = () => (dark ? BONE : INK);
const dim = (a = 0.66) => (dark ? `rgba(241,244,242,${a})` : `rgba(20,24,33,${a})`);

/* ---------------- type ---------------- */
const FAM = '"Yearend","Pretendard","Apple SD Gothic Neo",sans-serif';
const font = (size, w = 500) => { g.font = `${w} ${size}px ${FAM}`; };
const width = (s, size, w = 500) => { font(size, w); return g.measureText(s).width; };
const fade = (a, fn) => { if (a <= 0.003) return; g.save(); g.globalAlpha *= clamp(a); fn(); g.restore(); };
function txt(s, x, y, size, { w = 500, col = ink(), al = 'left', a = 1 } = {}) {
  if (a <= 0.003) return;
  g.save(); g.globalAlpha *= clamp(a); font(size, w); g.fillStyle = col; g.textAlign = al; g.textBaseline = 'alphabetic'; g.fillText(s, x, y); g.restore();
}
// a line of text that settles word by word: thin to bold, out of a small blur of transparency. '*word*' gets the highlighter.
function kin(s, x, y, size, l, { w = 700, w0 = 250, gap = 0.25, dur = 0.9, al = 'left', col = ink(), hi = 0.9 } = {}) {
  if (l <= 0) return;
  const parts = s.split(' ').map((q) => { const m = q.includes('*'); return { s: q.replace(/\*/g, ''), open: q.startsWith('*'), close: q.lastIndexOf('*') > 0, tail: (q.match(/\*([^*]*)$/) || [, ''])[1], m }; });
  let on = false; for (const p of parts) { if (p.open) on = true; p.on = on; if (p.close) on = false; }
  font(size, w); const sp = g.measureText(' ').width; let cx = 0; for (const p of parts) { p.x = cx; p.w = g.measureText(p.s).width; p.mw = p.close && p.tail ? g.measureText(p.s.slice(0, -p.tail.length)).width : p.w; cx += p.w + sp; }
  const ox = al === 'center' ? x - (cx - sp) / 2 : al === 'right' ? x - (cx - sp) : x;
  // highlighter first, one run at a time
  parts.forEach((p, i) => {
    if (!p.on) return; const next = parts[i + 1] && parts[i + 1].on && !p.close, e = outExpo((l - i * gap - hi) / 0.8);
    if (e <= 0) return; g.save(); g.fillStyle = LIME; const pad = size * 0.09;
    g.fillRect(ox + p.x - (p.open ? pad : 0), y - size * 0.86, ((next ? p.w + sp : p.mw + pad) + (p.open ? pad : 0)) * e, size * 1.12); g.restore();
  });
  parts.forEach((p, i) => {
    const e = outExpo((l - i * gap) / dur); if (e <= 0) return;
    const ww = Math.round(lerp(w0, w, e) / 10) * 10; font(size, ww); const cw = g.measureText(p.s).width;
    g.save(); g.globalAlpha *= clamp(e * 1.3); g.fillStyle = p.on && dark && l - i * gap > hi + 0.1 ? INK : col; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    g.fillText(p.s, ox + p.x + (p.w - cw) / 2, y); g.restore();
  });
}
// a number on fixed digit cells, so counting does not shake
function num(v, x, y, size, { dec = 0, w = 600, pre = '', suf = '', al = 'left', col = ink(), sign = false, a = 1, comma = false } = {}) {
  if (a <= 0.003) return;
  let s = Math.abs(v).toFixed(dec); if (comma) s = s.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  s = pre + (v < -1e-9 && +Math.abs(v).toFixed(dec) ? '-' : sign && +v.toFixed(dec) > 0 ? '+' : '') + s + suf;
  font(size, w); const cell = g.measureText('0').width, cw = [...s].map((c) => (/\d/.test(c) ? cell : g.measureText(c).width)), tot = cw.reduce((p, q) => p + q, 0);
  let cx = al === 'right' ? x - tot : al === 'center' ? x - tot / 2 : x;
  g.save(); g.globalAlpha *= clamp(a); g.fillStyle = col; g.textBaseline = 'alphabetic'; g.textAlign = 'center';
  [...s].forEach((c, i) => { g.fillText(c, cx + cw[i] / 2, y); cx += cw[i]; }); g.restore();
}
function seg(x0, y0, x1, y1, col = dim(0.2), lw = 1.5, dash = null) { g.save(); g.strokeStyle = col; g.lineWidth = lw; if (dash) g.setLineDash(dash); g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.restore(); }
function dot(x, y, r, fill, ring) { g.save(); g.beginPath(); g.arc(x, y, Math.max(0, r), 0, TAU); if (fill) { g.fillStyle = fill; g.fill(); } if (ring) { g.strokeStyle = ring; g.lineWidth = 3; g.stroke(); } g.restore(); }
function bar(x, y, w, h, col, r = 4, side = 'r') { // rounded at the data end only
  if (Math.abs(w) < 0.5 || Math.abs(h) < 0.5) return; if (w < 0) { x += w; w = -w; } if (h < 0) { y += h; h = -h; } r = Math.min(r, w, h);
  g.save(); g.fillStyle = col; g.beginPath(); g.roundRect(x, y, w, h, side === 'r' ? [0, r, r, 0] : side === 'l' ? [r, 0, 0, r] : side === 't' ? [r, r, 0, 0] : [0, 0, r, r]); g.fill(); g.restore();
}

/* ---------------- the one line: every chart is the same 600 points ---------------- */
const N = 600;
function poly(pts) { // resample a polyline evenly by length
  const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const T = L[L.length - 1] || 1, o = new Float32Array(N * 2); let k = 0;
  for (let i = 0; i < N; i++) { const d = (i / (N - 1)) * T; while (k < pts.length - 2 && L[k + 1] < d) k++; const u = clamp((d - L[k]) / (L[k + 1] - L[k] || 1)); o[i * 2] = lerp(pts[k][0], pts[k + 1][0], u); o[i * 2 + 1] = lerp(pts[k][1], pts[k + 1][1], u); }
  return o;
}
function series(a, X, Y) { const o = new Float32Array(N * 2); for (let i = 0; i < N; i++) { const p = (i / (N - 1)) * (a.length - 1), k = Math.min(a.length - 2, Math.floor(p)); o[i * 2] = X(p); o[i * 2 + 1] = Y(lerp(a[k], a[k + 1], p - k)); } return o; }
const flat = (y = CY, x0 = -20, x1 = W + 20) => poly([[x0, y], [x1, y]]);
const memo = (fn) => { let v; return () => v || (v = fn()); };
function morph(P, Q, l, dur = 1.0, wave = 0.5) {
  const o = new Float32Array(N * 2);
  for (let i = 0; i < N; i++) { const e = outExpo((l - (i / N) * wave) / dur); o[i * 2] = lerp(P[i * 2], Q[i * 2], e); o[i * 2 + 1] = lerp(P[i * 2 + 1], Q[i * 2 + 1], e); }
  return o;
}
function stroke(P, col, lw) { g.save(); g.strokeStyle = col; g.lineWidth = lw; g.lineJoin = 'round'; g.lineCap = 'round'; g.beginPath(); g.moveTo(P[0], P[1]); for (let i = 1; i < N; i++) g.lineTo(P[i * 2], P[i * 2 + 1]); g.stroke(); g.restore(); }
