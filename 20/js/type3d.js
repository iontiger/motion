'use strict';
/* ============================================================
   TYPE3D: the letters are the performers. Outlines from glyphs.js are extruded into blocks with true
   perspective, lit side walls and floor shadows; MOVE / SEQ is their choreography on the kick.
   World units are pixels at the camera target: x right, y up, z towards the viewer. The floor is y = 0.
   ============================================================ */

/* ---------------- camera ---------------- */
let CAM = null;
function cam({ tx = 0, ty = 500, tz = 0, yaw = 0, pitch = 0, roll = 0, dist = 2600, zoom = 1, ox = CX, oy = CY } = {}) {
  CAM = { tx, ty, tz, cy: Math.cos(yaw), sy: Math.sin(yaw), cp: Math.cos(pitch), sp: Math.sin(pitch), cr: Math.cos(roll), sr: Math.sin(roll), dist, f: dist * zoom, ox, oy };
}
const NEAR = 160;
function proj(x, y, z) { // [screen x, screen y, scale, nearness]
  x -= CAM.tx; y -= CAM.ty; z -= CAM.tz;
  const x1 = x * CAM.cy - z * CAM.sy, z1 = x * CAM.sy + z * CAM.cy, y2 = y * CAM.cp - z1 * CAM.sp, z2 = y * CAM.sp + z1 * CAM.cp;
  const s = CAM.f / Math.max(NEAR, CAM.dist - z2), X = x1 * s, Y = -y2 * s;
  return [CAM.ox + X * CAM.cr - Y * CAM.sr, CAM.oy + X * CAM.sr + Y * CAM.cr, s, z2];
}

/* ---------------- outlines ---------------- */
OUTLINE.U['^'] = [1.05, '320 0 680 0 680 520 1000 520 500 1000 0 520 320 520'];
OUTLINE.U.E = [0.95, '0 0 1000 0 1000 270 340 270 340 365 930 365 930 635 340 635 340 730 1000 730 1000 1000 0 1000'];
const _shape = new Map();
function shape(ch, f = 'G') {
  const k = f + ch; let v = _shape.get(k);
  if (!v) { const [r, ...cs] = OUTLINE[f][ch]; v = { r, cs: cs.map((c) => Float32Array.from(c.split(' '), (n) => n / 1000)) }; v.n = v.cs.reduce((a, c) => a + c.length / 2, 0); _shape.set(k, v); }
  return v;
}

/* ---------------- one block ----------------
   b: ch, f font, x (centre), y (bottom), z, w, h, d depth, col, side, rim, fy (height of the ground under it),
      P pose { dx, dy, dz, rx, ry, rz, sx, sy, pv (pivot height 0..1), px (pivot x -0.5..0.5) } in px and radians */
const LIGHT = [-0.46, 0.8, 0.38];
let SUN = LIGHT; // direction to the light that casts the floor shadows
const MAXP = 420, wx = new Float32Array(MAXP), wy = new Float32Array(MAXP), wz = new Float32Array(MAXP), fx = new Float32Array(MAXP), fy = new Float32Array(MAXP), fd = new Float32Array(MAXP), bx = new Float32Array(MAXP), by = new Float32Array(MAXP), bd = new Float32Array(MAXP);
const _shade = new Map();
function ramp(side) { let v = _shade.get(side); if (!v) { v = []; for (let i = 0; i <= 24; i++) { const s = i / 24; v.push(s < 0.55 ? mix(mix(side, K.ink, 0.62), side, s / 0.55) : mix(side, '#FFFFFF', (s - 0.55) * 0.75)); } _shade.set(side, v); } return v; }
const REST = { dx: 0, dy: 0, dz: 0, rx: 0, ry: 0, rz: 0, sx: 1, sy: 1 };
// world matrix of a block: columns of the local axes and the translation
function frameOf(b) {
  const P = b.P || REST, cz = Math.cos(P.rz || 0), sz = Math.sin(P.rz || 0), cx = Math.cos(P.rx || 0), sx = Math.sin(P.rx || 0), cy = Math.cos(P.ry || 0), sy = Math.sin(P.ry || 0);
  const w = b.w * (P.sx == null ? 1 : P.sx), h = b.h * (P.sy == null ? 1 : P.sy), pv = P.pv || 0, px = P.px || 0;
  // R = Ry * Rx * Rz
  const u = [cy * cz + sy * sx * sz, cx * sz, -sy * cz + cy * sx * sz], v = [-cy * sz + sy * sx * cz, cx * cz, sy * sz + cy * sx * cz], n = [sy * cx, -sx, cy * cx];
  return { u, v, n, w, h, pv, px, t: [b.x + (P.dx || 0) + px * w, b.y + (P.dy || 0) + pv * h, b.z + (P.dz || 0)] };
}
function placeFront(b, S, M) {
  const { u, v, n, w, h, pv, px, t } = M, hd = b.d / 2; let k = 0;
  for (const c of S.cs) for (let i = 0; i < c.length; i += 2, k++) {
    const a = (c[i] - 0.5 - px) * w, e = (c[i + 1] - pv) * h;
    wx[k] = t[0] + a * u[0] + e * v[0] + hd * n[0]; wy[k] = t[1] + a * u[1] + e * v[1] + hd * n[1]; wz[k] = t[2] + a * u[2] + e * v[2] + hd * n[2];
  }
}
function outlinePath(S, X, Y) { let k = 0; g.beginPath(); for (const c of S.cs) { const m = c.length / 2; g.moveTo(X[k], Y[k]); for (let i = 1; i < m; i++) g.lineTo(X[k + i], Y[k + i]); g.closePath(); k += m; } }
const _w = []; for (let i = 0; i < MAXP; i++) _w.push({ i: 0, j: 0, d: 0, s: 0 });
function solid(b) {
  const S = shape(b.ch, b.f), M = frameOf(b); placeFront(b, S, M);
  if (b.flat) { for (let k = 0; k < S.n; k++) { const p = proj(wx[k], wy[k], wz[k]); if (CAM.dist - p[3] < NEAR) return; fx[k] = p[0]; fy[k] = p[1]; } outlinePath(S, fx, fy); if (b.line) { g.strokeStyle = b.line; g.lineWidth = 3; g.lineJoin = 'round'; g.stroke(); } else { g.fillStyle = b.col; g.fill(); } return; }
  const N = S.n, ox = -b.d * M.n[0], oy = -b.d * M.n[1], oz = -b.d * M.n[2], C = CAM; let near = 1e9;
  const vx = ox * C.cy - oz * C.sy, vz1 = ox * C.sy + oz * C.cy, vy = oy * C.cp - vz1 * C.sp, vz = oy * C.sp + vz1 * C.cp; // the depth vector in view space
  for (let k = 0; k < N; k++) {
    const x = wx[k] - C.tx, y = wy[k] - C.ty, z = wz[k] - C.tz, x1 = x * C.cy - z * C.sy, z1 = x * C.sy + z * C.cy, y2 = y * C.cp - z1 * C.sp, z2 = y * C.sp + z1 * C.cp;
    const da = C.dist - z2, db = da - vz; near = Math.min(near, da, db); if (near < NEAR) return;
    let s = C.f / da, X = x1 * s, Y = -y2 * s; fx[k] = C.ox + X * C.cr - Y * C.sr; fy[k] = C.oy + X * C.sr + Y * C.cr; fd[k] = z2;
    s = C.f / db; X = (x1 + vx) * s; Y = -(y2 + vy) * s; bx[k] = C.ox + X * C.cr - Y * C.sr; by[k] = C.oy + X * C.sr + Y * C.cr; bd[k] = z2 + vz;
  }
  // which cap faces the viewer
  let ar = 0, k0 = 0; const c0 = S.cs[0].length / 2; for (let i = 0; i < c0; i++) { const j = (i + 1) % c0; ar += fx[i] * fy[j] - fx[j] * fy[i]; }
  const front = ar < 0, R = ramp(b.side || mix(b.col, K.ink, 0.42)); let m = 0;
  for (const c of S.cs) {
    const q = c.length / 2;
    for (let i = 0; i < q; i++) {
      const a = k0 + i, e = k0 + ((i + 1) % q); // front a -> back a -> back e -> front e, seen from outside
      if ((bx[e] - fx[a]) * (fy[e] - by[a]) - (by[e] - fy[a]) * (fx[e] - bx[a]) >= 0) continue;
      const l = a - k0, r = e - k0, du = (c[r * 2] - c[l * 2]) * M.w, dv = (c[r * 2 + 1] - c[l * 2 + 1]) * M.h, len = Math.hypot(du, dv) || 1, nu = dv / len, nv = -du / len;
      const li = (nu * M.u[0] + nv * M.v[0]) * LIGHT[0] + (nu * M.u[1] + nv * M.v[1]) * LIGHT[1] + (nu * M.u[2] + nv * M.v[2]) * LIGHT[2];
      const o = _w[m++]; o.i = a; o.j = e; o.d = fd[a] + fd[e] + bd[a] + bd[e]; o.s = Math.round((li * 0.5 + 0.5) * 24);
    }
    k0 += q;
  }
  const W1 = _w.slice(0, m).sort((p, q) => p.d - q.d); g.lineWidth = 1.4; g.lineJoin = 'round';
  for (const o of W1) { const c = R[clamp(o.s, 0, 24)]; g.fillStyle = c; g.strokeStyle = c; g.beginPath(); g.moveTo(fx[o.i], fy[o.i]); g.lineTo(bx[o.i], by[o.i]); g.lineTo(bx[o.j], by[o.j]); g.lineTo(fx[o.j], fy[o.j]); g.closePath(); g.fill(); g.stroke(); }
  if (front) outlinePath(S, fx, fy); else outlinePath(S, bx, by);
  g.fillStyle = front ? b.col : b.back || mix(b.col, K.ink, 0.3); g.fill();
  if (b.rim !== 0) { g.strokeStyle = b.rim || mix(b.col, b.side || K.ink, 0.6); g.lineWidth = b.rw || 3.5; g.stroke(); } // the edge line keeps neighbours of one colour apart
}
// the silhouette of a whole block through a point mapping fn(x, y, z) -> screen (shadows, mirror images).
// Both caps and one quad per edge, all wound the same way, so one nonzero fill covers the union.
const ax = new Float32Array(MAXP), ay = new Float32Array(MAXP), cx2 = new Float32Array(MAXP), cy2 = new Float32Array(MAXP);
function silhouette(b, fn) {
  const S = shape(b.ch, b.f), M = frameOf(b); placeFront(b, S, M); const N = S.n, ex = b.d * M.n[0], ey = b.d * M.n[1], ez = b.d * M.n[2];
  for (let k = 0; k < N; k++) { let p = fn(wx[k], wy[k], wz[k]); ax[k] = p[0]; ay[k] = p[1]; p = fn(wx[k] - ex, wy[k] - ey, wz[k] - ez); cx2[k] = p[0]; cy2[k] = p[1]; }
  let ar = 0, k0 = 0; const c0 = S.cs[0].length / 2; for (let i = 0; i < c0; i++) { const j = (i + 1) % c0; ar += ax[i] * ay[j] - ax[j] * ay[i]; }
  const sg = ar < 0 ? -1 : 1;
  for (const c of S.cs) {
    const m = c.length / 2;
    for (const [X, Y] of [[ax, ay], [cx2, cy2]]) { g.moveTo(X[k0], Y[k0]); for (let i = 1; i < m; i++) g.lineTo(X[k0 + i], Y[k0 + i]); g.closePath(); }
    for (let i = 0; i < m; i++) {
      const p = k0 + i, q = k0 + ((i + 1) % m), t = (cx2[q] - ax[p]) * (cy2[p] - ay[q]) - (cy2[q] - ay[p]) * (cx2[p] - ax[q]);
      g.moveTo(ax[p], ay[p]); if (t * sg > 0) { g.lineTo(ax[q], ay[q]); g.lineTo(cx2[q], cy2[q]); g.lineTo(cx2[p], cy2[p]); } else { g.lineTo(cx2[p], cy2[p]); g.lineTo(cx2[q], cy2[q]); g.lineTo(ax[q], ay[q]); } g.closePath();
    }
    k0 += m;
  }
}
function shadows(list, col = 'rgba(11,10,18,.34)', level = 0) {
  const kx = SUN[0] / SUN[1], kz = SUN[2] / SUN[1]; g.beginPath();
  for (const b of list) silhouette(b, (x, y, z) => { const h = Math.max(0, y - level); return proj(x - kx * h, level, z - kz * h); });
  g.fillStyle = col; g.fill('nonzero');
}
function reflections(list, a = 0.2) { g.save(); g.globalAlpha *= a; for (const b of list) { g.beginPath(); silhouette(b, (x, y, z) => proj(x, -y, z)); g.fillStyle = b.col; g.fill('nonzero'); } g.restore(); }
// far blocks first
function blocks(list, o = {}) {
  if (o.shadow !== 0) shadows(list.filter((b) => !b.fy), o.shadow);
  if (o.refl) reflections(list, o.refl);
  for (const b of list) { const P = b.P || REST; b._d = proj(b.x + (P.dx || 0), b.y + (P.dy || 0) + b.h / 2, b.z + (P.dz || 0))[3]; }
  for (const b of [...list].sort((p, q) => p._d - q._d)) solid(b);
}
function poly(col, ...ps) { g.fillStyle = col; g.beginPath(); ps.forEach((p, i) => { const q = proj(...p); if (i) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); }); g.closePath(); g.fill(); }
// an axis-aligned box: only the faces towards the camera
function box(x0, x1, y0, y1, z0, z1, col, top, sd) {
  const C = CAM, ex = C.tx + C.dist * C.sy * C.cp, ey = C.ty + C.dist * C.sp, side = sd || mix(col, K.ink, 0.3);
  if (ex > x1) poly(side, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]); if (ex < x0) poly(side, [x0, y0, z1], [x0, y0, z0], [x0, y1, z0], [x0, y1, z1]);
  if (ey > y1) poly(top || mix(col, '#FFFFFF', 0.25), [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]);
  poly(col, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]);
}

/* ---------------- choreography: what a letter does on a hit ----------------
   v runs -1..1 across the row, odd = every other letter; dx dy dz in letter sizes */
const MOVE = {
  rest: () => ({}),
  low: () => ({ sy: 0.72, sx: 1.08 }),
  up: () => ({ dy: 0.14, sy: 1.08, sx: 0.95 }),
  hop: ({ odd }) => (odd ? { dy: 0.24, sy: 1.06, sx: 0.96 } : { sy: 0.78, sx: 1.06 }),
  '-hop': ({ odd }) => (odd ? { sy: 0.78, sx: 1.06 } : { dy: 0.24, sy: 1.06, sx: 0.96 }),
  lean: () => ({ rz: -0.22, dx: 0.06 }), '-lean': () => ({ rz: 0.22, dx: -0.06 }),
  turn: () => ({ ry: 0.72 }), '-turn': () => ({ ry: -0.72 }),
  zig: ({ odd }) => ({ rz: odd ? 0.24 : -0.24, dy: odd ? 0.1 : 0 }), '-zig': ({ odd }) => ({ rz: odd ? -0.24 : 0.24, dy: odd ? 0 : 0.1 }),
  fan: ({ v }) => ({ rz: -0.28 * v, dy: 0.2 * (1 - v * v) }),
  bowl: ({ v }) => ({ rz: 0.22 * v, dy: 0.2 * v * v }),
  deep: ({ odd }) => ({ dz: odd ? 0.9 : -0.6 }), '-deep': ({ odd }) => ({ dz: odd ? -0.6 : 0.9 }),
  out: ({ v }) => ({ ry: 0.8 * v, dx: 0.12 * v }), in: ({ v }) => ({ ry: -0.8 * v }),
  spin: ({ v }) => ({ ry: v < 0 ? -TAU : TAU, dy: 0.1 }),
  flip: () => ({ rx: -TAU, pv: 0.5 }),
  star: ({ odd }) => ({ dy: 0.3, rz: odd ? 0.28 : -0.28, sy: 1.06 }),
  bow: () => ({ rx: 0.5, sy: 0.96 }), back: () => ({ rx: -0.42 }),
};
/* [16th, move, 16th, move, …] over one or two bars */
const SEQ = {
  // on the 3-3-3-3-4 kick of the dance breaks
  drop: [0, 'low', 3, 'hop', 6, '-hop', 9, 'spin', 12, 'fan', 14, 'low', 16, 'lean', 19, '-lean', 22, 'deep', 25, '-deep', 28, 'star', 30, 'low'],
  drop2: [0, 'star', 3, 'low', 6, 'turn', 9, '-turn', 12, 'up', 14, 'low', 16, 'bowl', 19, 'spin', 22, 'zig', 25, '-zig', 28, 'flip', 30, 'low'],
  chorus: [0, 'up', 4, 'lean', 8, 'hop', 10, '-hop', 12, 'fan', 14, 'low', 16, 'bowl', 20, 'spin', 24, 'zig', 26, '-zig', 28, 'up', 31, 'low'],
  chorus2: [0, 'hop', 4, '-hop', 8, 'turn', 12, '-turn', 14, 'low', 16, 'bowl', 20, 'fan', 24, 'spin', 28, 'lean', 30, '-lean'],
  groove: [0, 'lean', 4, '-lean', 8, 'hop', 12, '-hop', 16, 'turn', 20, '-turn', 24, 'fan', 28, 'up', 31, 'low'],
};
const wrapA = (a) => a - TAU * Math.round((a || 0) / TAU);
function blend(p, q, e) { // from pose p (whole turns dropped) to pose q
  const o = {}; for (const k in REST) { const a = p[k] == null ? REST[k] : k[0] === 'r' ? wrapA(p[k]) : p[k], b = q[k] == null ? REST[k] : q[k]; o[k] = a + (b - a) * e; } o.pv = q.pv || 0; return o;
}
function moveAt(seq, B, i, n, stag = 0) {
  const c = { i, n, odd: i % 2 === 1, v: n > 1 ? (i / (n - 1)) * 2 - 1 : 0 }, S = SEQ[seq]; if (!S) return { ...REST, ...MOVE[seq](c) };
  const len = S[S.length - 2] >= 16 ? 32 : 16, q = mod((B - stag * i) * 4 + 1e-6, len); let k = 0; while (k + 2 < S.length && S[k + 2] <= q) k += 2;
  const cur = S[k + 1], turn = cur === 'spin' || cur === 'flip', d = (q - S[k]) * 0.153, e = turn ? outCubic(d / 0.4) : spring(d, 12, 15), P = blend(MOVE[S[k ? k - 1 : S.length - 1]](c), MOVE[cur](c), e);
  P.turn = turn; if (cur === 'flip') P.dy += 0.5 * Math.sin(clamp(d / 0.4) * Math.PI);
  return P;
}
// scale a pose from letter sizes to pixels; a = how much of the move (a full turn is never cut short). A leaning letter tips over its own corner.
function toPx(P, b, a = 1) { const r = P.turn ? 1 : a; return { dx: P.dx * b.w * a, dy: P.dy * b.h * a, dz: P.dz * b.h * a, rx: P.rx * r, ry: P.ry * r, rz: P.rz * a, sx: 1 + (P.sx - 1) * a, sy: 1 + (P.sy - 1) * a, pv: P.pv || 0, px: P.rz < 0 ? 0.5 : P.rz > 0 ? -0.5 : 0 }; }
