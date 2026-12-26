'use strict';
/* ============================================================
   CORE: math, beat clock (with frozen time in the breaks), stretch-to-fit type
   ============================================================ */
const W = 1920, H = 1080, CX = W / 2, CY = H / 2, TAU = Math.PI * 2;
let g = null; // active 2D context

const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const lerp = (a, b, t) => a + (b - a) * t;
const pr = (x, a, b) => clamp((x - a) / (b - a));
const fract = (x) => x - Math.floor(x);
const mod = (a, n) => ((a % n) + n) % n;
const rnd = (a, b = 0) => fract(Math.sin(a * 127.1 + b * 311.7 + 0.123) * 43758.5453);
const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
const outCubic = (x) => 1 - Math.pow(1 - clamp(x), 3);
const outExpo = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 - Math.pow(2, -10 * x));
const inExpo = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : Math.pow(2, 10 * x - 10));
const inOut = (x) => { x = clamp(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
// 0 -> 1 with one snappy overshoot; t in seconds
const spring = (t, k = 11, f = 16) => (t <= 0 ? 0 : 1 - Math.exp(-k * t) * (Math.cos(f * t) + (k / f) * Math.sin(f * t)));

/* ---------------- beats ---------------- */
function beatOf(t) {
  if (t <= BEATS[0]) return (t - BEATS[0]) / (BEATS[1] - BEATS[0]);
  let lo = 0, hi = BEATS.length - 1;
  if (t >= BEATS[hi]) return hi;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (BEATS[m] <= t) lo = m; else hi = m; }
  return lo + (t - BEATS[lo]) / (BEATS[hi] - BEATS[lo]);
}
const timeOf = (b) => { const i = clamp(Math.floor(b), 0, BEATS.length - 2); return lerp(BEATS[i], BEATS[i + 1], b - i); };
// envelope of the last drum hit in a 16th-note track: 1 on the hit, decays
function drum(track, B, k = 3.2, min = 4) {
  const s = B * 4, i = Math.floor(s + 0.05); let v = 0;
  for (let j = i; j > i - 6 && j >= 0; j--) { const a = +track[j]; if (a >= min) v = Math.max(v, (a / 9) * Math.exp(-((s - j) / 4) * k * 2)); }
  return clamp(v);
}

/* The drum-outs of the song, in beats: [start, end, kind]. The drums stop at start and slam back at end. */
const BREAKS = [
  [18.4, 20, 'mini'], [22.5, 24, 'mini'], [26.3, 28, 'mini'], [34.4, 36, 'mini'], // the stop-time bars of verse 1
  [66.35, 68, 'look'],     // 고개 들어 봐
  [94.1, 96, 'door'],      // 함께 열어 봐 -> dance break
  [114.3, 116, 'mini'], [122.3, 123.25, 'mini'],
  [144.7, 148, 'flash'],   // 해피 뉴 이어, 고개 들어 봐
  [208.1, 214, 'air'],     // 마침내 너를 데려갈 거야
  [217.9, 220, 'look'],
  [245.95, 248, 'door'],   // 꼭 얻게 될 거야
  [264.3, 272, 'dawn'],    // 새로운 하루가 시작돼
];
const breakAt = (B) => BREAKS.find((b) => B >= b[0] && B < b[1]) || null;
// body clock: all but stops inside a break, then snaps back onto the beat with the drums
function danceB(B) { const b = breakAt(B); return b && b[2] !== 'dawn' ? b[0] + (B - b[0]) * 0.035 : B; }
// confetti clock: stops the same way but never jumps
function worldB(B) {
  let w = B;
  for (const [a, b, kind] of BREAKS) if (kind !== 'dawn' && B > a) w -= (Math.min(B, b) - a) * 0.965;
  return w;
}

/* ---------------- type ---------------- */
const F = { G: '"GasoekV"', P: '900 {} "PretendardV"', U: '900 {} "UnboundedV"' };
const fontStr = (f, px) => (f === 'G' ? `${px}px "GasoekV"` : f === 'P' ? `900 ${px}px "PretendardV"` : `900 ${px}px "UnboundedV"`);
const _m = new Map();
function ink(ch, f) {
  const k = f + ch; let v = _m.get(k);
  if (!v) { g.save(); g.font = fontStr(f, 400); g.textAlign = 'left'; g.textBaseline = 'alphabetic'; const m = g.measureText(ch); g.restore(); v = { l: -m.actualBoundingBoxLeft / 400, r: m.actualBoundingBoxRight / 400, a: m.actualBoundingBoxAscent / 400, d: m.actualBoundingBoxDescent / 400 }; v.w = Math.max(0.05, v.r - v.l); v.h = Math.max(0.05, v.a + v.d); _m.set(k, v); }
  return v;
}
/* one glyph (or a short string) whose INK fills the box x,y,w,h
   o: f font, col, rot, sk skew, ex extrusion px [dx,dy], exc colour, line stroke width (outline only), piv pivot y (0 top..1 bottom) */
function glyph(ch, x, y, w, h, o = {}) {
  if (w < 1 || Math.abs(h) < 1) return;
  const f = o.f || 'G', m = ink(ch, f), sx = w / m.w, sy = h / m.h, px = 200;
  const pv = o.piv == null ? 0.5 : o.piv;
  g.save();
  g.translate(x + w / 2, y + h * pv);
  if (o.rot) g.rotate(o.rot);
  if (o.sk) g.transform(1, 0, o.sk, 1, 0, 0);
  g.font = fontStr(f, px); g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  const put = (dx, dy, col) => {
    g.save(); g.translate(dx - w / 2, dy - h * pv); g.scale(sx / px, sy / px);
    if (o.line) { g.strokeStyle = col; g.lineWidth = o.line * px / Math.min(sx, sy); g.lineJoin = 'round'; g.strokeText(ch, -m.l * px, m.a * px); }
    else { g.fillStyle = col; g.fillText(ch, -m.l * px, m.a * px); }
    g.restore();
  };
  if (o.ex) { const n = Math.max(2, Math.ceil(Math.hypot(o.ex[0], o.ex[1]) / 1.8)); // fine steps keep the slanted side smooth
    for (let i = n; i > 0; i--) put((o.ex[0] * i) / n, (o.ex[1] * i) / n, o.exc || '#000'); }
  put(0, 0, o.col || '#fff');
  g.restore();
}
// natural width/height ratio of a string
const ratio = (s, f = 'G') => ink(s, f).w / ink(s, f).h;
// a string set inside a box: fills the height, centred, squeezed only when it is too wide
function label(s, cx, cy, h, o = {}) { const w = Math.min(o.max || 1e9, ratio(s, o.f) * h * (o.wide || 1)); glyph(s, cx - w * (o.al == null ? 0.5 : o.al), cy - h / 2, w, h, o); return w; }

/* ---------------- lyrics ---------------- */
const LINES = LYRICS.map(([sec, ...ws], i) => {
  const syl = []; ws.forEach(([w, ts], wi) => [...w].forEach((c, k) => syl.push({ c, t: ts[k], w: wi, k, n: w.length, i: syl.length })));
  return { i, sec, words: ws.map((w) => w[0]), syl, t0: syl[0].t, t1: syl[syl.length - 1].t };
});
LINES.forEach((L, i) => { L.next = i + 1 < LINES.length ? LINES[i + 1].t0 : DUR; });
// contiguous split of the words into n rows, the longest row as short as possible
function rowsOf(L, n) {
  const len = L.words.map((w) => [...w].length), N = len.length; n = Math.min(n, N);
  let best = null, bs = 1e9;
  const rec = (s, k, acc, mx) => {
    if (mx >= bs) return;
    if (k === 1) { const l = len.slice(s).reduce((a, b) => a + b, 0) + (N - s - 1) * 0.3, m = Math.max(mx, l); if (m < bs) { bs = m; best = [...acc, [s, N]]; } return; }
    for (let e = s + 1; e <= N - k + 1; e++) rec(e, k - 1, [...acc, [s, e]], Math.max(mx, len.slice(s, e).reduce((a, b) => a + b, 0) + (e - s - 1) * 0.3));
  };
  rec(0, n, [], 0);
  return best;
}
// cells for every syllable so that each row fills the box; the sung syllable swells, o.push(s) adds weight on top
function layout(L, t, x, y, w, h, o = {}) {
  const n = o.rows || (L.syl.length <= 4 ? 1 : L.syl.length <= (w > h * 2.6 ? 13 : 9) ? 2 : 3), R = o.split || rowsOf(L, n), gap = o.gap == null ? 12 : o.gap, sw = o.swell == null ? 0.6 : o.swell;
  const wt = (s) => { const d = t - s.t; return 1 + sw * (d < 0 ? 0 : Math.exp(-d * 4.5) * Math.min(1, d * 22)) + (o.push ? o.push(s) : 0); };
  const rh = R.map(([a, b]) => { let m = 1; for (const s of L.syl) if (s.w >= a && s.w < b) m = Math.max(m, 1 + (wt(s) - 1) * 0.45); return m; });
  const th = rh.reduce((a, b) => a + b, 0), out = [];
  let yy = y;
  R.forEach(([a, b], r) => {
    const S = L.syl.filter((s) => s.w >= a && s.w < b), H1 = ((h - gap * (R.length - 1)) * rh[r]) / th, sp = o.space == null ? 0.3 : o.space;
    const tot = S.reduce((q, s) => q + wt(s), 0) + (b - a - 1) * sp, u = (w - gap * (S.length - 1)) / tot;
    let xx = x;
    S.forEach((s, k) => { if (k && S[k - 1].w !== s.w) xx += u * sp; const cw = u * wt(s); out.push({ s, x: xx, y: yy, w: cw, h: H1, r }); xx += cw + gap; });
    yy += H1 + gap;
  });
  // narrow letters lose height instead of turning into bars
  if (o.asp !== 0) { const mx = o.asp || 1.42; R.forEach((_, r) => { const C = out.filter((c) => c.r === r), aw = C.reduce((a, c) => a + c.w, 0) / (C.length || 1), H2 = Math.min(C.length ? C[0].h : 0, aw * mx); for (const c of C) { c.y += (c.h - H2) / 2; c.h = H2; } }); }
  return out;
}

/* ---------------- colour ---------------- */
const K = { ink: '#0B0A12', paper: '#F6F3EE', pink: '#FF2D87', blue: '#2436FF', lime: '#C8FF2B', orange: '#FF6418', violet: '#8C3BFF', sky: '#23CDFF', red: '#FF2230', yellow: '#FFD60A' };
const MC = [K.pink, K.blue, K.lime, K.orange, K.violet, K.sky, K.red, K.yellow]; // the eight members
const hex = (c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
const _mx = new Map();
function mix(a, b, t) {
  const q = Math.round(t * 32), k = a + b + q; let v = _mx.get(k);
  if (!v) { const A = hex(a), C = hex(b); v = '#' + A.map((x, i) => Math.round(lerp(x, C[i], q / 32)).toString(16).padStart(2, '0')).join(''); _mx.set(k, v); }
  return v;
}
const lum = (c) => { const [r, q, b] = hex(c); return (r * 0.3 + q * 0.59 + b * 0.11) / 255; };
const on = (c) => (lum(c) > 0.5 ? K.ink : K.paper); // text colour that reads on c
function fill(c, x = 0, y = 0, w = W, h = H) { g.fillStyle = c; g.fillRect(x, y, w, h); }
const _gs = new Map();
function glow(x, y, r, col, a = 1) { // additive light sprite
  let s = _gs.get(col);
  if (!s) { s = document.createElement('canvas'); s.width = s.height = 128; const c = s.getContext('2d'), q = c.createRadialGradient(64, 64, 0, 64, 64, 64); const [R, G, B] = hex(col); q.addColorStop(0, `rgba(${R},${G},${B},1)`); q.addColorStop(0.25, `rgba(${R},${G},${B},.45)`); q.addColorStop(1, `rgba(${R},${G},${B},0)`); c.fillStyle = q; c.fillRect(0, 0, 128, 128); _gs.set(col, s); }
  g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha *= a; g.drawImage(s, x - r, y - r, r * 2, r * 2); g.restore();
}
