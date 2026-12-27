'use strict';
/* ============================================================
   CORE: maths, beat clock, the drum-outs, lyric lines, colour
   ============================================================ */
const W = 1920, H = 1080, CX = W / 2, CY = H / 2, TAU = Math.PI * 2;
let g = null; // 2D context of the type layer

const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const lerp = (a, b, t) => a + (b - a) * t;
const mix3 = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
const pr = (x, a, b) => clamp((x - a) / (b - a));
const fract = (x) => x - Math.floor(x);
const mod = (a, n) => ((a % n) + n) % n;
const rnd = (a, b = 0) => fract(Math.sin(a * 127.1 + b * 311.7 + 0.123) * 43758.5453);
// Nothing in this piece overshoots: every move eases out and stops.
const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
const outCubic = (x) => 1 - Math.pow(1 - clamp(x), 3);
const outExpo = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 - Math.pow(2, -10 * x));
const inCubic = (x) => { x = clamp(x); return x * x * x; };
const inOut = (x) => { x = clamp(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };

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
// The groove is 3-3-3-3-4 sixteenths. accents(B, b0): how many accents have passed since beat b0,
// as a number that moves only just after each accent and then stands still; d: beats since the last one.
const GROOVE = [0, 0.75, 1.5, 2.25, 3];
function accents(B, b0, len = 0.62) {
  const l = B - b0; if (l < 0) return { n: 0, d: 9, v: 0 };
  const bar = Math.floor(l / 4), x = l - bar * 4; let k = 0; while (k < 4 && GROOVE[k + 1] <= x + 1e-6) k++;
  const n = bar * 5 + k, d = x - GROOVE[k]; return { n, d, v: n + outExpo(d / len) };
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

/* ---------------- lyrics ---------------- */
const LINES = LYRICS.map(([sec, ...ws], i) => {
  const syl = []; ws.forEach(([w, ts], wi) => [...w].forEach((c, k) => syl.push({ c, t: ts[k], b: beatOf(ts[k]), w: wi, k, n: w.length, i: syl.length })));
  // a word that is sung mostly while the drums are out is set in the thin serif
  const words = ws.map((w, wi) => { const s = syl.filter((x) => x.w === wi), out = s.filter((x) => breakAt(x.b)).length; for (const x of s) x.still = out * 2 > s.length; return w[0]; });
  return { i, sec, words, syl, t0: syl[0].t, t1: syl[syl.length - 1].t };
});

/* ---------------- colour ---------------- */
const PAPER = '#F3F1EC', INK = '#111214';
const rgb = (h) => [1, 3, 5].map((i) => Math.pow(parseInt(h.slice(i, i + 2), 16) / 255, 2.2)); // linear light
const mul = (c, k) => c.map((v) => v * k);
const C = {
  white: [1, 1, 1], candle: rgb('#FFE6CF'), amber: rgb('#FFA04A'), gold: rgb('#FFC98A'), moon: rgb('#BFD3FF'), ice: rgb('#D8E4FF'), indigo: rgb('#8FA6FF'),
  red: rgb('#FF2410'), coral: rgb('#FF9A5A'), purple: rgb('#C21BFF'), teal: rgb('#7FE6D8'), cobalt: rgb('#2A3BFF'), lilac: rgb('#C9B6FF'), lime: rgb('#CFFF3A'),
  dusk: rgb('#2B4F8F'), rose: rgb('#FF7A4A'), sun: rgb('#FFB066'), sky: rgb('#8DB4FF'), peach: rgb('#FFB48A'),
};
