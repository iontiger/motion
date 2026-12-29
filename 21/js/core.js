'use strict';
/* ============================================================
   CORE: maths, vectors, sections, colour
   ============================================================ */
const W = 1920, H = 1080, CX = W / 2, CY = H / 2, TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const lerp = (a, b, t) => a + (b - a) * t;
const mixv = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
const pr = (x, a, b) => clamp((x - a) / (b - a));
const mod = (a, n) => ((a % n) + n) % n;
const fract = (x) => x - Math.floor(x);
const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
const smoother = (x) => { x = clamp(x); return x * x * x * (x * (6 * x - 15) + 10); };
const env = (t, a, b, i = 0.6, o = 0.6) => smooth(pr(t, a, a + i)) * (1 - smooth(pr(t, b - o, b)));

const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = (a) => Math.hypot(a[0], a[1], a[2]);
const norm = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

// monotone cubic through (xs, ys): no overshoot, so nothing ever runs backwards
function pchip(xs, ys) {
  const n = xs.length, d = [], m = new Array(n);
  for (let i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]));
  m[0] = d[0]; m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i]);
  return (x) => {
    if (x <= xs[0]) return ys[0] + m[0] * (x - xs[0]);
    if (x >= xs[n - 1]) return ys[n - 1];
    let i = 0; while (x > xs[i + 1]) i++;
    const h = xs[i + 1] - xs[i], u = (x - xs[i]) / h, u2 = u * u, u3 = u2 * u;
    return ys[i] * (2 * u3 - 3 * u2 + 1) + m[i] * h * (u3 - 2 * u2 + u) + ys[i + 1] * (3 * u2 - 2 * u3) + m[i + 1] * h * (u3 - u2);
  };
}

/* ---------------- the dance, section by section (all on the recording's own bars) ---------------- */
const T = { open: 0, walk: 5.47, z1: 19.46, right: 52.04, out: 92.38, left: 104.0, z2: 118.16, both: 132.38, rest: 168.51, day: 178.2, page: 183.0, last: 186.41, end: 189.3 };
const SECTS = [
  { t: 0, name: '인사' }, { t: T.z1, name: 'Z' }, { t: T.right, name: '오른손' }, { t: T.out, name: '쉼' }, { t: T.left, name: '왼손' },
  { t: T.z2, name: 'Z' }, { t: T.both, name: '두 손' }, { t: T.rest, name: '쉼' }, { t: T.day, name: '인사' },
];

/* ---------------- colour ---------------- */
const lin = (h) => [1, 3, 5].map((i) => Math.pow(parseInt(h.slice(i, i + 2), 16) / 255, 2.2));
const ink = (h) => lin(h).map((v) => -Math.log(Math.max(0.004, v))); // optical density of an ink
const DAY = { hand: [ink('#141B33'), ink('#A3202E')], hot: [ink('#2F55E8'), ink('#FF4A2E')], silk: [ink('#7E93C9'), ink('#DE8A86')], glow: [ink('#2F55E8'), ink('#FF4A2E')] };
const NIGHT = { hand: [lin('#FFE3B8'), lin('#FF6B5E')], hot: [lin('#FFFFFF'), lin('#FFE2CF')], silk: [lin('#7FA0FF'), lin('#FF4F6A')], glow: [lin('#FFC274'), lin('#FF5A48')] };
