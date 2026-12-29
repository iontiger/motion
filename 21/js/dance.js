'use strict';
/* ============================================================
   DANCE: the floor track of the two partners.
   Hand 0 is the pianist's right hand (treble staff), hand 1 the left (bass staff).
   Seen from above: x runs right, z runs towards the viewer.
   ============================================================ */
const neg = (q) => q.map(([x, z]) => [-x, -z]);
const turn = (a0, a1, r, n = 60) => Array.from({ length: n + 1 }, (_, i) => { const u = i / n, a = lerp(a0, a1, u), R = r(u, a); return [R * Math.cos(a), R * Math.sin(a)]; });
const Q = Math.PI / 2;

// one crossing of the Z: along an edge, round the corner, across the middle passing right shoulders, round, along the far edge
const Z_AB = [[5, 4.2], [1, 4.3], [-3, 4.3], [-5.4, 4.2], [-6.7, 3.4], [-6.5, 2.4], [-5, 1.9], [-2, 0.2], [0.55, -0.75], [3, -2.2], [5, -3.1], [6.6, -3.3], [7.0, -4.3], [5.4, -5.0], [2, -4.8], [-2, -4.7], [-5, -4.6]];
const turnBack = [[-6.6, -4.7], [-7.6, -5.4], [-7.2, -6.4], [-5.6, -6.3]];
const Z_BA = [[-3.5, -5.6], [0, -5.2], [4, -5.2], [6.4, -4.8], [7.3, -3.7], [6.6, -2.7], [4.6, -2.2], [2, -0.9], [-0.55, 0.75], [-3, 2.0], [-5, 2.9], [-6.3, 3.9], [-5.8, 5.0], [-3.6, 5.2], [0, 5.0], [4, 4.9]];

const FIG = [
  { t: T.walk, a: [[-15, 3.4], [-12, 3.4], [-9, 3.4], [-6, 3.4], [-3, 3.4]], b: [[-15, 3.4], [-12, 3.4], [-9, 3.4], [-6, 3.4], [-3, 3.4]] },
  { t: T.z1, // side by side, then apart to opposite corners
    a: [[0, 3.4], [3, 3.2], [5.2, 1.8], [5.6, -0.6], [4, -2.6], [1.2, -3.2], [-1.6, -2.4], [-2.6, -0.4], [-1.6, 1.4], [0.8, 2.2], [3.4, 2.4], [6, 2.4], [7.4, 3.2], [6.8, 4.2]],
    b: [[-0.5, 3.4], [1.4, 2.8], [2.4, 1.2], [1.8, -0.8], [-0.4, -1.6], [-3, -0.8], [-4.6, 0.6], [-6.6, 0.4], [-7.6, -1.4], [-6.4, -3], [-4.4, -2.6], [-4.2, -1.6], [-5.6, -1.6], [-7.2, -2.6], [-7.4, -3.8], [-6.4, -4.2]] },
  { t: T.right, z: [...Z_AB, ...turnBack, ...Z_BA] },
  { t: T.out, z: [[6, 4.9], [7.2, 5.4], [7, 6.5], [5, 6.6], [2.6, 5.4], ...turn(Q, Q + TAU * 4.25, (u) => 1.55 + 2.9 * Math.pow(Math.abs(u - 0.42) / 0.58, 1.4), 90)] },
  { t: T.left, z: [[-4.6, -2], [-4.6, -4.4], [-3, -6], [0, -6.2], [3, -6.2], [5.8, -5.6], [7.4, -3.6], [7.6, -1], [7.4, 1.6]] },
  { t: T.z2, z: [[7, 3.6], [5.6, 4.6], [4.4, 3.6], ...turn(0.35, 0.35 - TAU * 2.1, (u) => 1.6 + 2.4 * Math.pow(Math.abs(u - 0.5) / 0.5, 1.5), 50)] },
  { t: T.both, z: [[5.6, -2.4], [6.4, -3.8], [4.6, -4.7], [1, -4.6], [-3, -4.6], [-5.6, -4.4], [-6.9, -3.4], [-6.3, -2.3], [-4.4, -2.1], [-1.6, -1.1], [0.55, 0.75], [3, 2.1], [5, 3.0], [6.6, 3.6], [6.4, 4.9], [4, 5.1], [1.5, 5.0]] },
  { t: T.rest, z: turn(Q + 0.2, Q + 0.2 + TAU * 3, (u, a) => 3.15 + 2.15 * Math.cos(((a - Q - 0.2) * 5) / 3), 220) },
  { t: T.day, z: [[-3, 5.8], [-6, 4.6], [-7.6, 2], [-7.6, -1], [-6.8, -3.4], [-8.4, -4.8], [-10, -3.2], [-10.2, 0]],
    b: [[-1.6, -6.0], [-5, -6.4], [-8.4, -6.4], [-11.2, -5], [-12.2, -2.4], [-12.2, 0.4]] },
  // back on one line, bar under bar
  { t: T.page, a: [[-10.4, 3], [-10.2, 6], [-8.8, 7.4], [-6.5, 7.5]], b: [[-12.3, 4], [-11.6, 6.6], [-9.6, 7.5], [-6.5, 7.5]] },
  { t: T.end, a: [[-4, 7.5], [-1, 7.5], [2, 7.5], [5, 7.5], [8, 7.5]], b: [[-4, 7.5], [-1, 7.5], [2, 7.5], [5, 7.5], [8, 7.5]] },
];

const DS = 0.05;
function buildPath(k) {
  // control polygon with figure ends marked -> three rounds of corner cutting -> even spacing
  let pts = [], ends = [];
  for (const f of FIG) { const q = f.z ? (k ? (f.b || neg(f.z)) : f.z) : (k ? f.b : f.a); pts.push(...q); ends.push(pts.length - 1); }
  let P = pts.map(([x, z], i) => [x, z, i]);
  for (let r = 0; r < 4; r++) { const o = [P[0]]; for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1]; o.push(a.map((v, j) => v * 0.75 + b[j] * 0.25), a.map((v, j) => v * 0.25 + b[j] * 0.75)); } o.push(P[P.length - 1]); P = o; }
  const L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  const n = Math.floor(L[L.length - 1] / DS), X = new Float32Array(n + 1), Zz = new Float32Array(n + 1), id = new Float32Array(n + 1);
  for (let i = 0, j = 0; i <= n; i++) { const s = i * DS; while (j < L.length - 2 && L[j + 1] < s) j++; const u = (s - L[j]) / (L[j + 1] - L[j] || 1); X[i] = lerp(P[j][0], P[j + 1][0], u); Zz[i] = lerp(P[j][1], P[j + 1][1], u); id[i] = lerp(P[j][2], P[j + 1][2], u); }
  const at = (e) => { let i = 0; while (i < n && id[i] < e) i++; return i * DS; };
  const xs = [-3], ys = [0]; FIG.forEach((f, i) => { xs.push(f.t); ys.push(i === FIG.length - 1 ? n * DS : at(ends[i])); });
  return { X, Z: Zz, n, S: pchip(xs, ys), xs, ys, len: n * DS };
}
const PATH = [buildPath(0), buildPath(1)];
const speedReport = () => PATH.map((p) => p.xs.slice(1).map((t, i) => +((p.ys[i + 1] - p.ys[i]) / (t - p.xs[i])).toFixed(2)));

function xz(k, s) { const p = PATH[k], f = clamp(s / DS, 0, p.n - 0.001), i = Math.floor(f), u = f - i; return [lerp(p.X[i], p.X[i + 1], u), lerp(p.Z[i], p.Z[i + 1], u)]; }
function tan2(k, s, w = 0.35) { const a = xz(k, s - w), b = xz(k, s + w), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; }
// how high the middle line of the staff hangs: one above the other as on the page, then both at the same height
const LIFT = [pchip([-3, 9, 17, 178.2, 183.6, 192], [2.32, 2.32, 1.5, 1.5, 2.32, 2.32]), pchip([-3, 9, 17, 178.2, 183.6, 192], [0.98, 0.98, 1.32, 1.32, 0.98, 0.98])];
const flatness = (tau) => 1 - smooth(pr(tau, 6.5, 13)) + smooth(pr(tau, 180, 184.5)); // 1 = a flat page, 0 = silk
const SP = 0.19; // one staff space

/* The staff as silk. at(k, s, y, t): world point of track position s, y staff spaces above the middle line, seen at time t */
function silk(k, s, tau, t) {
  const [x, z] = xz(k, s), [tx, tz] = tan2(k, s), flat = clamp(flatness(tau)), age = Math.max(0, t - tau), w = 1 - flat;
  const c0 = tan2(k, s - 0.9), c1 = tan2(k, s + 0.9), curl = c0[0] * c1[1] - c0[1] * c1[0];
  const lean = w * (0.3 * Math.sin(s * 0.33 + k * 2.1 + t * 0.22) + 0.5 * curl), cl = Math.cos(lean), sl = Math.sin(lean);
  const N = [-tz, 0, tx]; // points to the side from which the music reads left to right
  const U = [N[0] * sl, cl, N[2] * sl];
  const sway = w * (0.05 + 0.022 * Math.min(age, 9)) * Math.sin(s * 0.62 - t * 0.9 + k * 1.7), bob = w * 0.09 * Math.sin(s * 0.41 + t * 0.55 + k);
  return { P: [x + N[0] * sway, LIFT[k](tau) + bob, z + N[2] * sway], T: [tx, 0, tz], N, U, sway: w * (0.03 + 0.016 * Math.min(age, 9)) * Math.sin(s * 0.9 - t * 1.25 + 1.3 * k) };
}
function on(f, y, dx = 0, dn = 0) { const v = y * SP, n = f.sway * y * 0.35 + dn; return [f.P[0] + f.U[0] * v + f.T[0] * dx + f.N[0] * n, f.P[1] + f.U[1] * v, f.P[2] + f.U[2] * v + f.T[2] * dx + f.N[2] * n]; }
// average position and heading of a partner around time t (for the camera)
function where(k, t, back = 1.3, fwd = 0.5) {
  let x = 0, z = 0, a = 0, b = 0, h = 0; const n = 9;
  for (let i = 0; i < n; i++) { const q = clamp(t - back + ((back + fwd) * i) / (n - 1), -2.9, T.end), s = PATH[k].S(q), p = xz(k, s), d = tan2(k, s, 0.8); x += p[0] / n; z += p[1] / n; a += d[0]; b += d[1]; h += LIFT[k](q) / n; }
  const l = Math.hypot(a, b) || 1; return { p: [x, h, z], T: [a / l, 0, b / l], N: [-b / l, 0, a / l] };
}
