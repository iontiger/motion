'use strict';
/* ============================================================
   CORE: live Bodoni outlines. Every letter is a set of points that is
   blended between two weights, stretched to its cell and pushed through a map (u,v)->(x,y).
   ============================================================ */
const W = 1920, H = 1080, CX = W / 2, CY = H / 2, TAU = Math.PI * 2;
let g = null; // active 2D context

/* ---------------- math ---------------- */
const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const lerp = (a, b, t) => a + (b - a) * t;
const pr = (x, a, b) => clamp((x - a) / (b - a));
const fract = (x) => x - Math.floor(x);
const rnd = (a, b = 0) => fract(Math.sin(a * 127.1 + b * 311.7 + 0.123) * 43758.5453);
const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
const outCubic = (x) => 1 - Math.pow(1 - clamp(x), 3);
const outExpo = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 - Math.pow(2, -10 * x));
const inExpo = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : Math.pow(2, 10 * x - 10));
const inOut = (x) => { x = clamp(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
// elastic settle 0 -> 1 with one visible overshoot; t in seconds
const spring = (t, k = 9, f = 13) => (t <= 0 ? 0 : 1 - Math.exp(-k * t) * (Math.cos(f * t) + (k / f) * Math.sin(f * t)));

/* ---------------- beats (tracked, so every pulse follows the real tempo) ---------------- */
function beatOf(t) {
  if (t <= BEATS[0]) return (t - BEATS[0]) / (BEATS[1] - BEATS[0]);
  let lo = 0, hi = BEATS.length - 1;
  if (t >= BEATS[hi]) return hi + (t - BEATS[hi]) / (BEATS[hi] - BEATS[hi - 1]);
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (BEATS[m] <= t) lo = m; else hi = m; }
  return lo + (t - BEATS[lo]) / (BEATS[hi] - BEATS[lo]);
}
const timeOf = (b) => { const i = clamp(Math.floor(b), 0, BEATS.length - 2); return lerp(BEATS[i], BEATS[i + 1], b - i); };
const pulse = (B, k = 5) => Math.exp(-fract(B) * k);                       // 1 on the beat, decays
const step = (B, dur = 0.45) => Math.floor(B) + outExpo(fract(B) / dur);   // moves on the beat, rests between

/* ---------------- glyphs ---------------- */
const GL = { R: {}, I: {} };
(function build() {
  const lerpP = (P, i, Q, j, t) => [lerp(P[i], Q[j], t), lerp(P[i + 1], Q[j + 1], t)];
  for (const f of ['R', 'I']) for (const ch in GLYPH_DATA[f]) {
    const [aw, bw, ops, pa, pb] = GLYPH_DATA[f][ch];
    const o = [], A = [], B = [];
    let k = 0, cur = null, first = null;
    const pt = (P, i) => [P[i], P[i + 1]];
    const push = (op, a, b) => { o.push(op); for (const p of a) A.push(p[0] / 1000, p[1] / 1000); for (const p of b) B.push(p[0] / 1000, p[1] / 1000); };
    const lineTo = (a1, b1) => {
      const [a0, b0] = cur, len = Math.max(Math.hypot(a1[0] - a0[0], a1[1] - a0[1]), Math.hypot(b1[0] - b0[0], b1[1] - b0[1]));
      const n = Math.max(1, Math.min(10, Math.ceil(len / 110)));
      for (let i = 1; i <= n; i++) push(1, [[lerp(a0[0], a1[0], i / n), lerp(a0[1], a1[1], i / n)]], [[lerp(b0[0], b1[0], i / n), lerp(b0[1], b1[1], i / n)]]);
      cur = [a1, b1];
    };
    const quad = (p0, c, p1, n) => { // split one quadratic into n equal parts
      const out = [], at = (s, t) => { // blossom
        const x = (1 - s) * (1 - t), y = s * (1 - t) + t * (1 - s), z = s * t;
        return [p0[0] * x + c[0] * y + p1[0] * z, p0[1] * x + c[1] * y + p1[1] * z];
      };
      for (let i = 0; i < n; i++) out.push([at(i / n, (i + 1) / n), at((i + 1) / n, (i + 1) / n)]);
      return out;
    };
    for (const op of ops) {
      if (op === 'M') { cur = [pt(pa, k), pt(pb, k)]; first = cur; push(0, [cur[0]], [cur[1]]); k += 2; }
      else if (op === 'L') { const a = pt(pa, k), b = pt(pb, k); k += 2; lineTo(a, b); }
      else if (op === 'Q') {
        const a = [pt(pa, k), pt(pa, k + 2)], b = [pt(pb, k), pt(pb, k + 2)]; k += 4;
        const ext = Math.max(Math.abs(a[1][0] - cur[0][0]), Math.abs(a[1][1] - cur[0][1]));
        const n = ext > 330 ? 3 : ext > 140 ? 2 : 1;
        const qa = quad(cur[0], a[0], a[1], n), qb = quad(cur[1], b[0], b[1], n);
        for (let i = 0; i < n; i++) push(2, qa[i], qb[i]);
        cur = [a[1], b[1]];
      } else { if (Math.hypot(first[0][0] - cur[0][0], first[0][1] - cur[0][1]) > 1) lineTo(first[0], first[1]); push(3, [], []); }
    }
    const ext = (P) => { let x0 = 9, x1 = -9; for (let i = 0; i < P.length; i += 2) { if (P[i] < x0) x0 = P[i]; if (P[i] > x1) x1 = P[i]; } return [x0, x1]; };
    const [ax0, ax1] = ext(A), [bx0, bx1] = ext(B);
    GL[f][ch] = { o: new Uint8Array(o), A: new Float32Array(A), B: new Float32Array(B), ax0, ax1, bx0, bx1, aa: aw / 1000, ba: bw / 1000 };
  }
})();
const glyph = (f, ch) => GL[f][ch] || GL.R[ch];
const inkW = (G, w) => lerp(G.ax1 - G.ax0, G.bx1 - G.bx0, w);

let MX = 0, MY = 0;          // result of the last map call
let WARP = null;             // optional second warp in screen space: sets MX, MY from MX, MY

// append one glyph; its ink box spans u0..u1, cap height is v 0..1
function addGlyph(f, ch, w, u0, u1, map) {
  const G = glyph(f, ch); if (!G) return;
  const x0 = lerp(G.ax0, G.bx0, w), sx = (u1 - u0) / inkW(G, w), A = G.A, B = G.B, o = G.o;
  let k = 0;
  for (let i = 0; i < o.length; i++) {
    const op = o[i];
    if (op === 3) { g.closePath(); continue; }
    map((A[k] + (B[k] - A[k]) * w - x0) * sx + u0, A[k + 1] + (B[k + 1] - A[k + 1]) * w); if (WARP) WARP(); k += 2;
    if (op === 0) g.moveTo(MX, MY);
    else if (op === 1) g.lineTo(MX, MY);
    else { const cx = MX, cy = MY; map((A[k] + (B[k] - A[k]) * w - x0) * sx + u0, A[k + 1] + (B[k + 1] - A[k + 1]) * w); if (WARP) WARP(); k += 2; g.quadraticCurveTo(cx, cy, MX, MY); }
  }
}
// natural width of a word in cap heights (ink + optical gaps)
const _nw = new Map();
function natW(s, f = 'R', gap = 0.07) {
  const key = f + gap + s; let v = _nw.get(key);
  if (v == null) { v = 0; for (const ch of s) v += ch === ' ' ? 0.3 : inkW(glyph(f, ch), 0.5) + gap; v -= gap; _nw.set(key, v); }
  return v;
}
// weight that keeps stems looking even when a letter is squeezed (heavier) or stretched (lighter)
const autoW = (ratio) => clamp(0.6 - 0.42 * Math.log2(Math.max(0.05, ratio)), 0, 1);

// fill a word over u 0..1 of a map. o: f, w, gap (in u), lf(i,n) relative letter width, col
function word(s, map, o) {
  const f = o.f || 'R', w = o.w == null ? 0.6 : o.w, n = s.length, ws = [];
  let sum = 0;
  for (let i = 0; i < n; i++) {
    const v = (s[i] === ' ' ? 0.34 : Math.pow(inkW(glyph(f, s[i]), 0.5), o.eq || 0.85)) * (o.lf ? Math.max(0.0001, o.lf(i, n)) : 1);
    ws.push(v); sum += v;
  }
  const gap = Math.min(o.gap || 0, 0.5 / n), room = 1 - gap * (n - 1);
  let u = 0;
  g.beginPath();
  for (let i = 0; i < n; i++) {
    const du = (ws[i] / sum) * room;
    if (s[i] !== ' ' && du > 0.0008) addGlyph(f, s[i], typeof w === 'function' ? w(i, n) : w, u, u + du, map);
    if (o.box) o.box(i, u, u + du);
    u += du + gap;
  }
  g.fillStyle = o.col; g.fill(); g.strokeStyle = o.col; g.lineWidth = 2; g.lineJoin = 'round'; g.stroke(); // the stroke keeps hairlines alive when squeezed
}

// plain (unwarped) glyph path centred on its ink box, cap height = 1, for the snowflakes
const _gp = new Map();
function glyphPath(f, ch, w) {
  const q = Math.round(w * 20) / 20, key = f + ch + q; let p = _gp.get(key);
  if (!p) {
    p = new Path2D(); const g0 = g; g = p;
    const iw = inkW(glyph(f, ch), q);
    addGlyph(f, ch, q, -iw / 2, iw / 2, (u, v) => { MX = u; MY = 0.5 - v; });
    g = g0; _gp.set(key, p);
  }
  return p;
}

/* ---------------- colour ---------------- */
const K = { red: '#C4122F', deep: '#4A0A1B', ivory: '#F7EFE2', blush: '#F3C3BE', pine: '#0F3D30', gold: '#DDB35A', noir: '#15100F', ice: '#DDE8E3', rose: '#E5586A', moss: '#1C5644', wine: '#6A1026' };
// bg, fg, second colour
const PAL = {
  red: [K.red, K.ivory, K.blush], ivory: [K.ivory, K.red, K.pine], pine: [K.pine, K.ivory, 'foil'], bord: [K.deep, K.blush, K.rose],
  blush: [K.blush, K.deep, K.red], gold: [K.gold, K.deep, K.ivory], noir: [K.noir, 'foil', K.ivory], ice: [K.ice, K.pine, K.red],
  ivoryP: [K.ivory, K.pine, K.red], redG: [K.red, 'foil', K.ivory], pineB: [K.pine, K.blush, K.ivory],
};
let NOW = 0;
function paint(c) { // 'foil' = a champagne sheen that slides with time
  if (c !== 'foil') return c;
  const s = fract(NOW * 0.16) * 1400 - 1400, gr = g.createLinearGradient(s, 0, s + 4200, 900);
  for (let i = 0; i <= 6; i++) gr.addColorStop(i / 6, i % 2 ? '#FFF3CF' : '#D3A24A');
  return gr;
}
function flat(c) { return c === 'foil' ? K.gold : c; }

// thin concave four-point star
function glint(x, y, r, col, rot = 0) {
  if (r < 1) return;
  g.save(); g.translate(x, y); g.rotate(rot); g.beginPath(); g.moveTo(0, -r);
  for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2, b = a + Math.PI / 2; g.quadraticCurveTo(Math.sin(a + Math.PI / 4) * r * 0.09, -Math.cos(a + Math.PI / 4) * r * 0.09, Math.sin(b) * r, -Math.cos(b) * r); }
  g.fillStyle = col; g.fill(); g.restore();
}
