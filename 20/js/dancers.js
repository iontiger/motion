'use strict';
/* ============================================================
   DANCERS: eight glossy vinyl figures. A pose gives hip, chest, hands and feet;
   elbows and knees come from two-bone IK, bodies are tapered capsules in 3D.
   ============================================================ */
/* ---------------- camera ---------------- */
let CAM = null;
// orbit camera around a target; scale = px per metre at the target
function setCam({ tx = 0, ty = 1, tz = 0, yaw = 0, pitch = 0.08, dist = 9, scale = 300, ox = CX, oy = CY, roll = 0 }) {
  CAM = { tx, ty, tz, cy: Math.cos(yaw), sy: Math.sin(yaw), cp: Math.cos(pitch), sp: Math.sin(pitch), dist, f: scale * dist, ox, oy, cr: Math.cos(roll), sr: Math.sin(roll) };
}
function proj(p) {
  const x = p[0] - CAM.tx, y = p[1] - CAM.ty, z = p[2] - CAM.tz;
  const x1 = x * CAM.cy - z * CAM.sy, z1 = x * CAM.sy + z * CAM.cy;
  const y2 = y * CAM.cp - z1 * CAM.sp, z2 = y * CAM.sp + z1 * CAM.cp, d = Math.max(0.3, CAM.dist - z2), s = CAM.f / d;
  const X = x1 * s, Y = -y2 * s;
  return [CAM.ox + X * CAM.cr - Y * CAM.sr, CAM.oy + X * CAM.sr + Y * CAM.cr, s, z2];
}

/* ---------------- poses (facing the viewer; a = viewer's right, b = viewer's left) ----------------
   h hip offset, c chest lean [x,z], tw shoulder twist, n head offset [x,y,z], a/b hands from the chest, fa/fb feet */
const PO = {
  stand: { a: [0.25, -0.46, 0.06], b: [-0.25, -0.46, 0.06], fa: [0.13, 0, 0], fb: [-0.13, 0, 0] },
  wide: { h: [0, -0.07, 0], a: [0.36, -0.36, 0.1], b: [-0.36, -0.36, 0.1], fa: [0.34, 0, 0.05], fb: [-0.34, 0, 0.05] },
  sky: { h: [-0.1, -0.06, 0], c: [-0.08, 0], n: [0.03, 0, 0.02], a: [0.4, 0.4, 0.06], b: [-0.24, -0.24, 0.16], fa: [0.38, 0, 0], fb: [-0.2, 0, 0.05] },
  hip: { h: [0.12, -0.03, 0], c: [-0.06, 0], n: [-0.05, 0, 0], a: [0.27, -0.26, 0.1], b: [-0.27, -0.26, 0.1], fa: [0.16, 0, 0], fb: [-0.3, 0, 0.12] },
  cross: { h: [0, -0.05, 0], c: [0, 0.05], n: [0, -0.03, 0.05], a: [-0.13, 0.04, 0.27], b: [0.13, -0.05, 0.3], fa: [0.27, 0, 0], fb: [-0.27, 0, 0] },
  tee: { h: [0, -0.1, 0], a: [0.68, 0.06, 0.02], b: [-0.68, 0.06, 0.02], fa: [0.36, 0, 0], fb: [-0.36, 0, 0] },
  vee: { h: [0, 0.01, 0], n: [0, 0.02, -0.04], a: [0.34, 0.42, 0.03], b: [-0.34, 0.42, 0.03], fa: [0.22, 0, 0], fb: [-0.22, 0, 0] },
  point: { h: [-0.06, -0.09, 0], c: [0.05, 0.1], tw: 0.5, a: [0.14, 0.06, 0.55], b: [-0.3, -0.2, -0.05], fa: [0.24, 0, 0.22], fb: [-0.3, 0, -0.12] },
  low: { h: [0, -0.32, -0.03], c: [0, 0.14], n: [0, -0.02, 0.06], a: [0.36, -0.36, 0.26], b: [-0.36, -0.36, 0.26], fa: [0.44, 0, 0.05], fb: [-0.44, 0, 0.05] },
  lunge: { h: [0.2, -0.24, 0], c: [0.1, 0.05], a: [0.5, -0.1, 0.2], b: [-0.46, 0.3, 0], fa: [0.52, 0, 0.1], fb: [-0.52, 0, -0.05] },
  bow: { h: [-0.02, -0.02, 0], c: [0.12, 0.06], n: [0.06, -0.04, 0.03], tw: -0.2, a: [0.62, 0.28, 0], b: [0.2, 0.16, 0.24], fa: [0.3, 0, 0], fb: [-0.24, 0, 0] },
  heart: { h: [0.05, -0.02, 0], c: [-0.03, 0], n: [-0.03, 0, 0.02], a: [0.05, 0.5, 0.06], b: [-0.05, 0.5, 0.06], fa: [0.2, 0, 0], fb: [-0.2, 0, 0.05] },
  kick: { h: [-0.1, 0.02, 0], c: [-0.12, -0.02], a: [0.5, -0.1, 0.2], b: [-0.5, 0.2, 0.05], fa: [0.62, 0.52, 0.2], fb: [-0.1, 0, 0] },
  star: { h: [0, 0.42, 0], c: [0, -0.04], n: [0, 0.02, -0.05], a: [0.46, 0.34, 0], b: [-0.46, 0.34, 0], fa: [0.5, 0.42, -0.1], fb: [-0.5, 0.42, -0.1] },
  fly: { h: [0, 0.5, 0], c: [0.1, -0.06], n: [0.04, 0.03, -0.06], tw: -0.3, a: [0.42, 0.42, 0.05], b: [-0.5, -0.12, -0.05], fa: [0.24, 0.52, -0.34], fb: [-0.3, 0.3, 0.12] },
  chin: { h: [0.08, 0, 0], c: [-0.05, 0.02], n: [-0.05, 0, 0.03], a: [0.1, 0.13, 0.22], b: [-0.12, -0.16, 0.2], fa: [0.13, 0, 0], fb: [-0.24, 0, 0.12] },
  look: { h: [0, 0, 0], c: [0, -0.05], n: [0, -0.01, -0.09], a: [0.3, -0.42, -0.04], b: [-0.3, -0.42, -0.04], fa: [0.2, 0, 0], fb: [-0.2, 0, 0] },
  sit: { h: [0, -0.52, -0.05], c: [0, 0.16], n: [0, -0.05, 0.1], a: [0.16, -0.32, 0.34], b: [-0.16, -0.32, 0.34], fa: [0.2, 0, 0.2], fb: [-0.2, 0, 0.2] },
  walkA: { h: [0.03, -0.02, 0], tw: 0.25, a: [0.24, -0.4, -0.16], b: [-0.24, -0.36, 0.22], fa: [0.1, 0, 0.24], fb: [-0.1, 0.07, -0.24] },
  walkB: { h: [-0.03, -0.02, 0], tw: -0.25, a: [0.24, -0.36, 0.22], b: [-0.24, -0.4, -0.16], fa: [0.1, 0.07, -0.24], fb: [-0.1, 0, 0.24] },
  waveA: { h: [0.14, -0.05, 0], c: [-0.1, 0], n: [-0.06, 0, 0], a: [0.5, 0.26, 0.05], b: [-0.66, -0.08, 0.05], fa: [0.3, 0, 0], fb: [-0.3, 0, 0] },
};
const D0 = { h: [0, 0, 0], c: [0, 0], tw: 0, n: [0, 0, 0] };
for (const k in PO) PO[k] = { ...D0, ...PO[k] };
const flipP = (p) => ({ h: [-p.h[0], p.h[1], p.h[2]], c: [-p.c[0], p.c[1]], tw: -p.tw, n: [-p.n[0], p.n[1], p.n[2]], a: [-p.b[0], p.b[1], p.b[2]], b: [-p.a[0], p.a[1], p.a[2]], fa: [-p.fb[0], p.fb[1], p.fb[2]], fb: [-p.fa[0], p.fa[1], p.fa[2]] });
for (const k of Object.keys(PO)) PO['-' + k] = flipP(PO[k]);
const lA = (a, b, t) => a.map((x, i) => lerp(x, b[i], t));
const lerpPose = (p, q, t) => ({ h: lA(p.h, q.h, t), c: lA(p.c, q.c, t), tw: lerp(p.tw, q.tw, t), n: lA(p.n, q.n, t), a: lA(p.a, q.a, t), b: lA(p.b, q.b, t), fa: lA(p.fa, q.fa, t), fb: lA(p.fb, q.fb, t) });

/* ---------------- choreography: [16th, pose, 16th, pose, ...] over 16 or 32 sixteenths ---------------- */
const SEQ = {
  // on the 3-3-3-3-4 kick of the dance breaks
  drop: [0, 'low', 3, 'sky', 6, '-sky', 9, 'cross', 12, 'tee', 14, 'low', 16, 'lunge', 19, '-lunge', 22, 'point', 25, '-point', 28, 'vee', 30, 'wide'],
  drop2: [0, 'tee', 3, 'low', 6, 'bow', 9, '-bow', 12, 'kick', 14, 'wide', 16, '-kick', 19, 'cross', 22, 'low', 25, 'vee', 28, 'heart', 30, 'low'],
  chorus: [0, 'sky', 4, '-sky', 8, 'waveA', 10, '-waveA', 12, 'heart', 16, 'point', 20, '-point', 24, 'cross', 26, 'tee', 28, 'vee'],
  chorus2: [0, 'bow', 4, '-bow', 8, 'hip', 10, '-hip', 12, 'vee', 16, 'lunge', 20, '-lunge', 24, 'low', 28, 'sky', 30, '-sky'],
  groove: [0, 'hip', 4, '-hip', 8, 'waveA', 12, '-hip', 16, 'chin', 20, 'wide', 24, '-waveA', 28, 'hip'],
  cool: [0, 'wide', 6, 'cross', 8, '-hip', 14, 'point', 16, 'chin', 22, '-chin', 24, 'sky', 28, 'hip'],
  walk: [0, 'walkA', 4, 'walkB', 8, 'walkA', 12, 'walkB'],
};
function poseAt(seq, B, stag = 0) {
  const S = SEQ[seq]; if (!S) return PO[seq] || PO.stand;
  const len = S[S.length - 2] >= 16 ? 32 : 16, s = (B - stag) * 4, q = mod(s, len);
  let k = 0; while (k + 2 < S.length && S[k + 2] <= q) k += 2;
  const cur = PO[S[k + 1]], prev = PO[S[k ? k - 1 : S.length - 1]], since = q - S[k];
  if (seq === 'walk') return lerpPose(prev, cur, smooth(since / 4));
  const e = spring(since * 0.153, 13, 15);
  const p = lerpPose(prev, cur, e);
  p.h[1] -= 0.05 * Math.sin(Math.min(1, since / 2.2) * Math.PI); // a dip on every hit
  return p;
}

/* ---------------- members: outfit and hair ---------------- */
const SKIN = ['#FFE3D3', '#F2C3A2', '#FFDCC4', '#D99A74', '#FFE7DA', '#F6CDB0', '#E9B18E', '#FFDFCB'];
const MEM = [
  { hair: 'long', hc: '#1A1220', leg: 'skirt', pc: '#17141F', sh: '#F6F3EE' },
  { hair: 'short', hc: '#E8E4F4', leg: 'wide', pc: '#F6F3EE', sh: '#15131C' },
  { hair: 'bun', hc: '#2A1A14', leg: 'wide', pc: '#1B1922', sh: '#FF2D87', visor: 1 },
  { hair: 'cap', hc: '#17141F', leg: 'wide', pc: '#F6F3EE', sh: '#15131C' },
  { hair: 'pony', hc: '#FF7FC0', leg: 'shorts', pc: '#17141F', sh: '#F6F3EE' },
  { hair: 'short', hc: '#17141F', leg: 'wide', pc: '#1B1922', sh: '#F6F3EE', visor: 1 },
  { hair: 'bob', hc: '#15131C', leg: 'skirt', pc: '#F6F3EE', sh: '#15131C' },
  { hair: 'cap', hc: '#F6F3EE', leg: 'wide', pc: '#1B1922', sh: '#F6F3EE' },
];

const V = { add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len: (a) => Math.hypot(a[0], a[1], a[2]) };
function ik(A, T, l1, l2, hint) {
  let d = V.sub(T, A), L = V.len(d) || 1e-4; const u = V.mul(d, 1 / L), D = Math.min(L, l1 + l2 - 0.002);
  const a = (l1 * l1 - l2 * l2 + D * D) / (2 * D), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  let p = V.sub(hint, V.mul(u, V.dot(hint, u))); const pl = V.len(p) || 1; p = V.mul(p, 1 / pl);
  return [V.add(V.add(A, V.mul(u, a)), V.mul(p, h)), V.add(A, V.mul(u, D))];
}
// hull of two circles
function capsule(x0, y0, r0, x1, y1, r1) {
  const dx = x1 - x0, dy = y1 - y0, d = Math.hypot(dx, dy);
  if (d <= Math.abs(r0 - r1) + 0.01) { const b = r0 > r1; g.moveTo((b ? x0 : x1) + Math.max(r0, r1), b ? y0 : y1); g.arc(b ? x0 : x1, b ? y0 : y1, Math.max(r0, r1), 0, TAU); g.closePath(); return; }
  const a = Math.atan2(dy, dx), k = Math.acos((r0 - r1) / d);
  g.moveTo(x0 + Math.cos(a + k) * r0, y0 + Math.sin(a + k) * r0);
  g.arc(x0, y0, r0, a + k, a - k + TAU); g.arc(x1, y1, r1, a - k, a + k); g.closePath();
}

/* draw one dancer. o: flat (one-colour silhouette), mirror (floor reflection), sway (world beat, for hair), top (jacket colour) */
function dancer(m, pos, yaw, pose, o = {}) {
  const M = MEM[m], P = pose, c = Math.cos(yaw), s = Math.sin(yaw), mir = o.mirror ? -1 : 1;
  const Hp = [P.h[0], 0.93 + P.h[1], P.h[2]], cl = Math.hypot(P.c[0], 0.41, P.c[1]), C = [Hp[0] + (P.c[0] * 0.41) / cl, Hp[1] + (0.41 * 0.41) / cl, Hp[2] + (P.c[1] * 0.41) / cl];
  const ct = Math.cos(P.tw), st = Math.sin(P.tw), up = [(P.c[0] / cl), 0.41 / cl, P.c[1] / cl];
  const Sa = [C[0] + 0.175 * ct, C[1] + 0.02, C[2] - 0.175 * st], Sb = [C[0] - 0.175 * ct, C[1] + 0.02, C[2] + 0.175 * st];
  const Hd = [C[0] + up[0] * 0.27 + P.n[0], C[1] + up[1] * 0.27 + P.n[1], C[2] + up[2] * 0.27 + P.n[2] + 0.015];
  const [Ea, Ha] = ik(Sa, V.add(C, P.a), 0.27, 0.26, [0.7, -0.6, -0.5]), [Eb, Hb] = ik(Sb, V.add(C, P.b), 0.27, 0.26, [-0.7, -0.6, -0.5]);
  const Ja = [Hp[0] + 0.09, Hp[1] - 0.03, Hp[2]], Jb = [Hp[0] - 0.09, Hp[1] - 0.03, Hp[2]];
  const [Na, Aa] = ik(Ja, [P.fa[0], P.fa[1] + 0.09, P.fa[2]], 0.43, 0.43, [0.35, 0.1, 1]), [Nb, Ab] = ik(Jb, [P.fb[0], P.fb[1] + 0.09, P.fb[2]], 0.43, 0.43, [-0.35, 0.1, 1]);
  const T = (p) => [pos[0] + p[0] * c + p[2] * s, (pos[1] || 0) + p[1] * mir, pos[2] - p[0] * s + p[2] * c];
  // segments of one limb share a group, so no seam shows at the joints
  const parts = []; let grp = null;
  const add = (A, ra, Bq, rb, col, z = 0) => { const p = proj(T(A)), q = proj(T(Bq)), c1 = [p[0], p[1], ra * p[2], q[0], q[1], rb * q[2]], dz = (p[3] + q[3]) / 2 + z; if (grp && grp.col === col) { grp.c.push(c1); grp.z = (grp.z * (grp.c.length - 1) + dz) / grp.c.length; return; } const G = { col, c: [c1], z: dz }; parts.push(G); if (grp) grp = G; };
  const join = (fn) => { grp = {}; fn(); grp = null; };
  const top = o.top || MC[m], sk = SKIN[m], dn = [0, -1, 0], F3 = (p, x, y, z) => [p[0] + x, p[1] + y, p[2] + z];
  // legs
  for (const [J, N, A, sd] of [[Ja, Na, Aa, 1], [Jb, Nb, Ab, -1]]) {
    if (M.leg === 'wide') join(() => { add(J, 0.098, N, 0.088, M.pc); add(N, 0.088, F3(A, 0, 0.02, 0), 0.112, M.pc); });
    else if (M.leg === 'shorts') { add(J, 0.1, V.add(J, V.mul(V.sub(N, J), 0.6)), 0.108, M.pc); join(() => { add(J, 0.072, N, 0.056, sk, -0.02); add(N, 0.056, A, 0.045, sk); }); add(V.add(N, V.mul(V.sub(A, N), 0.35)), 0.066, A, 0.066, M.sh, 0.01); }
    else { join(() => { add(J, 0.075, N, 0.056, sk, -0.03); add(N, 0.056, A, 0.045, sk); }); add(V.add(N, V.mul(V.sub(A, N), 0.1)), 0.068, A, 0.066, M.sh, 0.01); }
    add(F3(A, 0, -0.045, -0.02), 0.052, F3(A, sd * 0.03, -0.05, 0.13), 0.046, M.sh, 0.02);
  }
  if (M.leg === 'skirt') add(F3(Hp, 0, 0.04, 0), 0.115, V.add(Hp, [((Na[0] + Nb[0]) / 2 - Hp[0]) * 0.45, -0.17, ((Na[2] + Nb[2]) / 2 - Hp[2]) * 0.45]), 0.19, M.pc, 0.07);
  else add(F3(Hp, 0.03, 0, 0), 0.118, F3(Hp, -0.03, 0, 0), 0.118, M.pc, 0.02);
  // torso: cropped jacket
  add(V.add(Hp, V.mul(up, 0.12)), 0.1, V.add(Hp, V.mul(up, 0.2)), 0.1, sk, 0.01);
  join(() => { add(V.add(Hp, V.mul(up, 0.2)), 0.118, F3(C, 0, -0.02, 0), 0.15, top, 0.04); add(Sa, 0.092, Sb, 0.092, top, 0.03); });
  add(V.add(C, V.mul(up, 0.08)), 0.05, V.add(C, V.mul(up, 0.17)), 0.048, sk, 0.02);
  // arms
  for (const [S1, E, Hh] of [[Sa, Ea, Ha], [Sb, Eb, Hb]]) { join(() => { add(S1, 0.088, E, 0.075, top, 0.05); add(E, 0.075, V.add(E, V.mul(V.sub(Hh, E), 0.82)), 0.07, top, 0.055); }); add(V.add(E, V.mul(V.sub(Hh, E), 0.9)), 0.045, V.add(E, V.mul(V.sub(Hh, E), 1.16)), 0.05, sk, 0.06); }
  // head
  const hx = P.n[0] * 1.2, R = 0.128, sw = Math.sin((o.sway || 0) * Math.PI) * 0.05;
  add(F3(Hd, 0, -0.02, 0.012), R * 0.93, F3(Hd, 0, 0.03, 0), R, sk, 0.06);
  if (!M.visor) { add(F3(Hd, 0.048, 0, 0.118), 0.013, F3(Hd, 0.048, -0.012, 0.118), 0.013, K.ink, 0.2); add(F3(Hd, -0.048, 0, 0.118), 0.013, F3(Hd, -0.048, -0.012, 0.118), 0.013, K.ink, 0.2); add(F3(Hd, 0.014, -0.058, 0.118), 0.007, F3(Hd, -0.014, -0.058, 0.118), 0.007, '#C5384E', 0.2); }
  else add(F3(Hd, 0.075, 0.012, 0.098), 0.032, F3(Hd, -0.075, 0.012, 0.098), 0.032, K.ink, 0.2);
  const h = M.hc;
  if (M.hair === 'cap') { join(() => { add(F3(Hd, 0, 0.06, -0.045), R * 1.06, F3(Hd, 0, 0.09, -0.03), R * 1.0, h, 0.0); }); add(F3(Hd, 0.075, 0.095, 0.05), 0.06, F3(Hd, -0.075, 0.095, 0.05), 0.06, h, 0.14); add(F3(Hd, 0.06, 0.062, 0.14), 0.024, F3(Hd, -0.06, 0.062, 0.14), 0.024, top, 0.22); }
  else {
    add(F3(Hd, 0, 0.055, -0.045), R * 1.06, F3(Hd, 0, 0.075, -0.03), R * 1.02, h, 0.0);
    add(F3(Hd, 0.085, 0.09, 0.055), 0.05, F3(Hd, -0.06, 0.115, 0.07), 0.052, h, 0.14); // fringe
    if (M.hair === 'long') { add(F3(Hd, 0.09, 0, -0.04), 0.06, F3(Hd, 0.13 + sw, -0.36, -0.07), 0.045, h, -0.02); add(F3(Hd, -0.09, 0, -0.04), 0.06, F3(Hd, -0.13 + sw, -0.36, -0.07), 0.045, h, -0.02); add(F3(Hd, 0, 0, -0.08), 0.1, F3(Hd, sw, -0.32, -0.12), 0.08, h, -0.1); }
    if (M.hair === 'bob') { add(F3(Hd, 0.1, 0.03, 0), 0.052, F3(Hd, 0.115 + sw * 0.4, -0.1, 0.01), 0.045, h, 0.09); add(F3(Hd, -0.1, 0.03, 0), 0.052, F3(Hd, -0.115 + sw * 0.4, -0.1, 0.01), 0.045, h, 0.09); add(F3(Hd, 0, 0, -0.07), 0.11, F3(Hd, 0, -0.08, -0.07), 0.1, h, -0.05); }
    if (M.hair === 'pony') { add(F3(Hd, 0, 0.13, -0.1), 0.05, F3(Hd, 0.1 + sw, 0.2, -0.18), 0.055, h, -0.02); add(F3(Hd, 0.1 + sw, 0.2, -0.18), 0.055, F3(Hd, 0.2 + sw * 3, -0.12, -0.16), 0.025, h, -0.02); }
    if (M.hair === 'bun') { add(F3(Hd, 0.1, 0.16, -0.02), 0.058, F3(Hd, 0.105, 0.165, -0.02), 0.058, h, 0.02); add(F3(Hd, -0.1, 0.16, -0.02), 0.058, F3(Hd, -0.105, 0.165, -0.02), 0.058, h, 0.02); }
  }
  parts.sort((x, y) => x.z - y.z);
  if (o.flat) { g.beginPath(); for (const q of parts) for (const k of q.c) capsule(...k); g.fillStyle = o.flat; g.fill('nonzero'); return; }
  for (const q of parts) {
    const base = q.col, dark = mix(base, '#1B0B33', 0.42), lite = mix(base, '#FFFFFF', 0.45), E = q.c.map((k) => Math.max(1, Math.min(k[2], k[5]) * 0.16));
    g.beginPath(); for (const k of q.c) capsule(...k); g.fillStyle = dark; g.fill('nonzero');
    g.beginPath(); q.c.forEach((k, i) => { const e = E[i]; capsule(k[0] - e * 0.5, k[1] - e * 0.5, Math.max(0.5, k[2] - e * 0.85), k[3] - e * 0.5, k[4] - e * 0.5, Math.max(0.5, k[5] - e * 0.85)); }); g.fillStyle = base; g.fill('nonzero');
    if (q.c[0][2] > 5 && base !== K.ink) { const k = q.c[0]; g.beginPath(); capsule(k[0] - k[2] * 0.42, k[1] - k[2] * 0.36, k[2] * 0.15, k[3] - k[5] * 0.42, k[4] - k[5] * 0.3, k[5] * 0.13); g.fillStyle = lite; g.fill(); }
  }
}
// a dancer placed by screen position: feet at x,y, standing height hp px
function dancer2D(m, x, y, hp, yaw, pose, o = {}) {
  const keep = CAM; setCam({ ty: 0, dist: 14, scale: hp / 1.75, pitch: o.pitch == null ? 0.04 : o.pitch, ox: x, oy: y, roll: o.roll || 0 });
  dancer(m, [0, 0, 0], yaw, pose, o); CAM = keep;
}

/* ---------------- formations: member -> [x, z] ---------------- */
const FORM = {
  line: (i) => [(i - 3.5) * 0.86, 0],
  vee: (i) => { const s = i % 2 ? 1 : -1, k = i >> 1; return [s * (0.42 + k * 0.78), 0.9 - k * 0.62]; },
  rows: (i) => (i < 4 ? [(i - 1.5) * 1.35, 0.6] : [(i - 5.5) * 1.35 + 0.35, -0.9]),
  ring: (i) => [Math.cos((i / 8) * TAU + 0.39) * 1.9, Math.sin((i / 8) * TAU + 0.39) * 1.9],
  diag: (i) => [(i - 3.5) * 0.76 + 0.1, (i - 3.5) * -0.45],
  duo: (i) => { const s = i % 2 ? 1 : -1, k = i >> 1; return [s * (0.9 + k * 0.72), 0.6 - k * 0.55]; },
  tight: (i) => [[-0.42, 0.8], [0.42, 0.8], [-1.2, 0.2], [1.2, 0.2], [-0.84, -0.9], [0.84, -0.9], [-1.95, -0.5], [1.95, -0.5]][i],
};
