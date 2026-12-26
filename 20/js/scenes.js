'use strict';
/* ============================================================
   SCENES. While the drums play, the verses are flat posters and the choruses are a studio where the letters dance.
   When the drums stop, time stops: the camera walks off the axis and every letter turns out to be a solid block.
   q = {t, B, w (letter clock), c (confetti clock), b0, b1, l (beats into the shot), L (lyric line), o, brk (next break)}
   ============================================================ */
const kickE = (B) => drum(KICK, B, 3), clapE = (B) => drum(CLAP, B, 4, 6);
function kickNo(B) { let n = 0; for (let j = 0; j <= Math.floor(B * 4 + 0.05); j++) if (+KICK[j] >= 4) n++; return n; } // kicks so far: a counter that steps on every hit

/* ---------------- backgrounds ---------------- */
function rays(c1, c2, cx, cy, n, rot) {
  fill(c1); g.fillStyle = c2; g.beginPath();
  for (let i = 0; i < n; i++) { const a = rot + (i / n) * TAU, b = a + Math.PI / n; g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * 2400, cy + Math.sin(a) * 2400); g.lineTo(cx + Math.cos(b) * 2400, cy + Math.sin(b) * 2400); g.closePath(); }
  g.fill();
}
function stripes(c1, c2, w, off, ang = -0.35) {
  fill(c1); g.save(); g.translate(CX, CY); g.rotate(ang); g.fillStyle = c2; const o = mod(off, w * 2);
  for (let x = -1400 - w * 2 + o; x < 1400; x += w * 2) g.fillRect(x, -1300, w, 2600);
  g.restore();
}
function checker(c1, c2, s, ox, oy) {
  fill(c1); g.fillStyle = c2; const a = mod(ox, s * 2), b = mod(oy, s * 2);
  for (let j = -2; j * s + b < H; j++) for (let i = -2; i * s + a < W; i++) if ((i + j) % 2 === 0) g.fillRect(i * s + a, j * s + b, s + 0.5, s + 0.5);
}
function dots(c1, c2, B) {
  fill(c1); g.fillStyle = c2; g.beginPath();
  const k = kickE(B);
  for (let j = 0; j < 10; j++) for (let i = 0; i < 17; i++) { const x = i * 120 + (j % 2) * 60, y = j * 120, r = 10 + 34 * clamp(0.5 + 0.5 * Math.sin(i * 0.5 + j * 0.7 - B * Math.PI * 0.5)) * (0.6 + 0.6 * k); g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); }
  g.fill();
}
function backdrop(p, B) {
  const [kind, a, b] = p;
  if (kind === 'rays') rays(a, b, CX, 620, 14, B * 0.06 + 0.05 * outExpo(fract(B) * 2));
  else if (kind === 'stripes') stripes(a, b, 110, (Math.floor(B) + outExpo(fract(B) * 2)) * 55);
  else if (kind === 'check') checker(a, b, 180, (Math.floor(B) + outExpo(fract(B) * 2)) * 45, B * 10);
  else if (kind === 'dots') dots(a, b, B);
  else fill(a);
}

/* ---------------- syllable entrances ---------------- */
function syl(c, t, o = {}) {
  const s = c.s, d = t - s.t + 0.02; if (d < 0) { if (o.ghost) glyph(s.c, c.x, c.y, c.w, c.h, { f: o.f, col: o.ghost, line: 3 }); return; }
  let { x, y, w, h } = c, rot = 0, piv = 0.5; const e = outExpo(d / 0.22), m = o.in || 'slam', col = typeof o.col === 'function' ? o.col(s) : o.col || K.paper;
  if (m === 'slam') { const k = 1 + 0.9 * (1 - e); x += (w - w * k) / 2; y += (h - h * k) / 2; w *= k; h *= k; }
  else if (m === 'pop') { const k = Math.max(0.02, spring(d, 13, 18)); x += (w - w * k) / 2; y += (h - h * k) / 2; w *= k; h *= k; rot = (1 - e) * (s.i % 2 ? 0.3 : -0.3); }
  else if (m === 'drop') { const q = d < 0.13 ? (d / 0.13) * (d / 0.13) : 1, sq = d < 0.13 ? 1.12 : 1 - 0.34 * Math.exp(-(d - 0.13) * 11) * Math.cos((d - 0.13) * 24); y += h - h * sq - (1 - q) * 900; h *= sq; }
  else if (m === 'rise') { const k = Math.max(0.02, spring(d, 12, 15)); y += h - h * k; h *= k; }
  else if (m === 'hinge') { const k = Math.cos((1 - spring(d, 9, 13)) * 1.45); h *= k; }
  else if (m === 'slide') { x += (1 - e) * (c.r % 2 ? -900 : 900); }
  const dep = o.depth == null ? 14 : o.depth;
  glyph(s.c, x, y, w, h, { f: o.f, col: d < 0.05 && !o.noflash ? '#FFFFFF' : col, rot, piv, ex: dep ? [dep * 0.6, dep] : null, exc: o.exc || K.ink });
}
function text(q, box, o = {}) {
  const cells = layout(q.L, q.t, box[0], box[1], box[2], box[3], o);
  if (o.from || o.to) { const a = o.from || 0, b = o.to == null ? 99 : o.to; for (const c of cells) if (c.s.w >= a && c.s.w < b) syl(c, q.t, o); } else for (const c of cells) syl(c, q.t, o);
}

/* ---------------- confetti on the world clock ---------------- */
function confetti(w, since, n = 230, o = {}) {
  // since: world beats after the burst; before that (undefined) it is an endless fall
  g.save();
  for (let i = 0; i < n; i++) {
    const a = rnd(i, 1), b = rnd(i, 2), c = rnd(i, 3), z = 0.5 + b * 1.4; let x, y;
    if (since == null) { x = a * W + Math.sin(w * 0.8 + c * 9) * 60; y = mod(c * 1400 + w * (90 + 90 * b), 1400) - 150; }
    else { const v = 1 - Math.exp(-since * 1.5), ang = -Math.PI / 2 + (a - 0.5) * 2.7, r = v * (500 + 1300 * c); x = CX + (i % 2 ? -1 : 1) * 480 * (1 - v) + Math.cos(ang) * r + Math.sin(w + c * 9) * 40; y = 1000 + Math.sin(ang) * r * 0.95 + since * since * 14 * z + since * 26; }
    if (y > H + 60 || y < -160) continue;
    const s = 9 * z + 6, rt = w * (1.2 + c * 2) + a * 9, fl = Math.cos(w * (2 + b * 3) + c * 20);
    g.setTransform(1, 0, 0, 1, 0, 0); if (VIEW) g.transform(...VIEW); g.translate(x, y); g.rotate(rt); g.scale(1, Math.abs(fl) < 0.12 ? 0.12 : fl);
    g.fillStyle = o.col || MC[i % 8]; g.fillRect(-s, -s * 0.55, s * 2, s * 1.1);
  }
  g.restore();
}
let VIEW = null; // outer camera punch, so confetti can rebuild its matrix
// the same paper in the 3D world, so the camera can walk around it while it hangs still
function confetti3(c, n, o = {}) {
  for (let i = 0; i < n; i++) {
    const z = -1300 + rnd(i, 2) * 2700; if (o.front != null && (z > 60) !== o.front) continue;
    const x = (rnd(i, 1) - 0.5) * 4600, y = (o.y0 || 0) + 2300 - mod(rnd(i, 3) * 2500 + c * (110 + 90 * rnd(i, 4)), 2500), a = c * (1.2 + 2 * rnd(i, 5)) + i, e = c * (2 + 3 * rnd(i, 6)) + i * 2.4, s = 13 + 13 * rnd(i, 7);
    const ux = Math.cos(a) * s, uy = Math.sin(a) * s * 0.4, uz = Math.sin(a) * s, vx = -Math.sin(a) * Math.sin(e) * s * 0.55, vy = Math.cos(e) * s * 0.55, vz = Math.cos(a) * Math.sin(e) * s * 0.55;
    const p = proj(x, y, z); if (CAM.dist - p[3] < NEAR * 2 || p[0] < -60 || p[0] > W + 60 || p[1] < -60 || p[1] > H + 60) continue;
    poly(o.cols ? o.cols[i % o.cols.length] : MC[i % 8], [x - ux - vx, y - uy - vy, z - uz - vz], [x + ux - vx, y + uy - vy, z + uz - vz], [x + ux + vx, y + uy + vy, z + uz + vz], [x - ux + vx, y - uy + vy, z - uz + vz]);
  }
}

/* ---------------- the studio: one colour, a plain floor, hard shadows ---------------- */
const YAW = [-0.32, 0.27, -0.15, 0.36, -0.38, 0.14];
// the camera whips to a new angle every two beats and drifts in between
function swing(B, seed = 0) { const b = B / 2 + seed, i = Math.floor(b), f = b - i; return lerp(YAW[mod(i - 1, 6)], YAW[mod(i, 6)], outExpo(f * 2.4)) + (f - 0.5) * 0.06; }
function ground(col, z = -760) { poly(col, [-9000, 0, z], [9000, 0, z], [9000, 0, 1500], [-9000, 0, 1500]); }
// how a syllable arrives; d = seconds since it is sung (the slam starts early so that it LANDS on the voice)
const LEAD = { slam: 0.11, stand: 0.05, spin: 0.05, pop: 0.03, near: 0.1 };
function arrive(m, d, i = 0) {
  const e = d + LEAD[m]; if (e < 0) return null;
  if (m === 'slam') { const q = Math.min(1, e / 0.11), sq = d > 0 ? 0.42 * Math.exp(-d * 11) * Math.cos(d * 22) : 0; return { dy: (1 - q * q) * 1300, sy: 1 - sq, sx: 1 + sq * 0.4 }; }
  if (m === 'stand') return { rx: -1.5 * (1 - spring(e, 10, 14)) };
  if (m === 'spin') { const s = spring(e, 11, 13); return { ry: (i % 2 ? 1 : -1) * 2.4 * (1 - s), sx: 0.3 + 0.7 * s, sy: 0.3 + 0.7 * s }; }
  if (m === 'near') return { dz: 1500 * (1 - outExpo(e / 0.22)) };
  const s = Math.max(0.03, spring(e, 13, 17)); return { sx: s, sy: s };
}
const join = (P, A) => ({ dx: (P.dx || 0) + (A.dx || 0), dy: (P.dy || 0) + (A.dy || 0), dz: (P.dz || 0) + (A.dz || 0), rx: (P.rx || 0) + (A.rx || 0), ry: (P.ry || 0) + (A.ry || 0), rz: (P.rz || 0) + (A.rz || 0), sx: (P.sx || 1) * (A.sx || 1), sy: (P.sy || 1) * (A.sy || 1), pv: P.pv || A.pv || 0, px: P.px || 0 });
// caught in the air: where every letter hangs when the drums stop
const CAUGHT = (i, s = 0) => ({ dx: (rnd(i, s + 1) - 0.5) * 0.12, dy: 0.12 + 0.62 * rnd(i, s + 2), dz: (rnd(i, s + 3) - 0.4) * 0.9, rx: (rnd(i, s + 4) - 0.5) * 0.7, ry: (rnd(i, s + 5) - 0.5) * 1.3, rz: (rnd(i, s + 6) - 0.5) * 0.7, sx: 1, sy: 1.06, pv: 0.5 });
// a lyric line as rows of standing blocks: the last row on the floor, the others on risers behind it
function cast(L, t, o = {}) {
  const Wd = o.w || 1790, C = layout(L, t, -Wd / 2, 0, Wd, o.h || 900, { rows: o.rows, split: o.split, gap: o.gap || 20, swell: o.swell == null ? 0.4 : o.swell, asp: o.asp || 1.5, space: o.space }), R = C[C.length - 1].r, out = [];
  let y = 0; for (let r = R; r >= 0; r--) { const row = C.filter((c) => c.r === r), z = -(R - r) * (o.zs || 340), k = 1 - z / 2600; row.forEach((c, i) => out.push({ s: c.s, r, i, n: row.length, ch: c.s.c, x: (c.x + c.w / 2) * k, y: y + (o.y || 0), z: z + (o.z || 0), w: c.w * k, h: c.h * k, d: o.d || 130, col: o.col, side: o.side, fy: y })); y += row[0].h * k + (o.gap || 20); }
  return out;
}
// the riser under the upper rows: the name runs across it, stage bulbs along the edges run with the beat
function riser(list, w, col) {
  const up = [...new Set(list.map((b) => b.fy))].filter((y) => y > 0).sort((a, b) => b - a), ke = kickE(w), hi = mix(col, '#FFFFFF', 0.13);
  for (const y of up) {
    const b = list.find((q) => q.fy === y), z1 = b.z + 190, z0 = b.z - 230, h = y * 0.6, adv = h * 0.98, tot = adv * 9; box(-1300, 1300, 0, y, z0, z1, col, mix(col, '#FFFFFF', 0.16));
    for (let r = -2; r < 3; r++) NAME.forEach((ch, i) => { const x = r * tot + i * adv - mod(w * 95, tot); if (Math.abs(x) < 1300 - h * 0.45) solid({ ch, f: 'U', x, y: y * 0.2, z: z1, w: h * 0.88, h, d: 0, col: hi, flat: 1 }); });
    g.fillStyle = mix(col, '#FFFFFF', 0.72); g.beginPath(); for (const e of [0.065, 0.935]) for (let i = 0; i < 27; i++) { const p = proj(-1248 + i * 96, y * e, z1), r = ((i + Math.floor(w * 4 + 0.05)) % 4 === 0 ? 13 + 5 * ke : 6) * p[2]; g.moveTo(p[0] + r, p[1]); g.arc(p[0], p[1], r, 0, TAU); } g.fill();
  }
}
// the letters of a line dance in the studio
function dancing(list, q, seq) {
  const { t, B, w, o } = q, k = kickE(w), b = q.brk, air = b && b[2] === 'look' ? outCubic(pr(B, b[0] - 0.42, b[0])) : 0, res = [];
  for (const c of list) {
    const d = t - c.s.t, A = arrive(o.in || 'slam', d, c.s.i); if (!A) continue;
    let P = toPx(moveAt(seq, w, c.i, c.n), c, (o.amp || 1) * smooth((d - 0.1) / 0.22)); if (c.fy && !c.r) P.dy *= 0.55; if (air) P = blend(P, toPx(CAUGHT(c.s.i, o.seed || 0), c), air); // the top row jumps less, so it stays in the picture
    c.P = join(P, A); c.P.sy *= 1 - 0.07 * k; res.push(c);
  }
  return res;
}
// the drums are back: the words that hung overhead hit the floor on the downbeat, then jump clear for the next line
function landing(q, L) {
  const { t, l, o } = q, S = { syl: L.syl.filter((s) => s.w > 2).map((s) => ({ ...s, w: s.w - 3 })), words: L.words.slice(3) }, d = t - timeOf(q.b0), e = clamp((l - 0.2) / 0.5), sq = 0.42 * Math.exp(-d * 10) * Math.cos(d * 20);
  return cast(S, 1e9, { split: [[0, 1], [1, 3]], w: 1560, h: 870, col: o.col, side: o.side }).map((c) => { const sg = c.i % 2 ? 1 : -1; return { ...c, P: { dy: e * e * 2300, dx: sg * e * 160, rz: sg * e * 0.9, ry: sg * e * 2.2, sy: 1 - sq, sx: 1 + 0.4 * sq, pv: e > 0 ? 0.5 : 0 } }; });
}
function stage(q) {
  const { t, B, w, l, L, o } = q, k = kickE(B), base = o.bg[1], b = q.brk, air = b && b[2] === 'look' ? outCubic(pr(B, b[0] - 0.42, b[0])) : 0; backdrop(o.bg, w);
  cam({ ty: 440 + 90 * air, oy: 574, yaw: swing(w, o.cam || 0) * 0.82, pitch: 0.07, zoom: 0.94 * (1 - 0.18 * air) * (1 + 0.022 * k + 0.008 * Math.min(l, 5)) }); ground(o.fl || mix(base, K.ink, 0.2));
  const A = cast(L, t, { w: o.w || 1720, h: o.h || 870, rows: o.rows, split: o.split, col: o.col, side: o.side }); riser(A, w, o.rs || mix(base, K.ink, 0.45)); const D = dancing(A, q, o.seq || 'chorus'); if (o.land != null && l < 0.7) D.push(...landing(q, LINES[o.land]));
  if (o.conf) confetti3(q.c, o.conf, { front: false }); blocks(D); if (o.conf) confetti3(q.c, o.conf, { front: true });
}
// slow lines: one word at a time, as large as the studio allows
function hero(q) {
  const { t, B, w, L, o } = q, G = o.g || L.words.map((_, i) => [i, i + 1]), T0 = (k) => L.syl.find((s) => s.w >= G[k][0]).t; let k = 0; while (k + 1 < G.length && T0(k + 1) - 0.03 <= t) k++;
  const [bg, col, side] = o.pal[k % o.pal.length], S = L.syl.filter((s) => s.w >= G[k][0] && s.w < G[k][1]), n = S.length, lw = Math.min(800, 1700 / n), ke = kickE(B), d = t - T0(k); backdrop(['rays', bg, mix(bg, '#FFFFFF', 0.16)], w);
  cam({ ty: 400, oy: 590, yaw: swing(w, k + (o.cam || 0)) * 0.95, pitch: 0.05, zoom: 0.96 + 0.025 * ke + 0.02 * d }); ground(mix(bg, K.ink, 0.2));
  const A = []; S.forEach((s, i) => { const P = arrive('slam', t - s.t); if (!P) return; const b = { ch: s.c, x: (i - (n - 1) / 2) * lw, y: 0, z: 0, w: lw - 30, h: Math.min(780, lw * 1.35), d: 190, col, side }; b.P = join(toPx(moveAt(o.seq || 'chorus', w, i, n), b, 0.8 * smooth((t - s.t - 0.1) / 0.25)), P); b.P.sy *= 1 - 0.06 * ke; A.push(b); }); blocks(A);
}

/* ---------------- flat posters that turn solid in the short stops ---------------- */
// inside a short stop: e = how far the camera has walked off, p = 0..1 through the stop
const stopped = (B) => { const b = breakAt(B); return b && b[2] === 'mini' ? { e: outExpo((B - b[0]) / 0.42), p: (B - b[0]) / (b[1] - b[0]), n: BREAKS.indexOf(b), sg: BREAKS.indexOf(b) % 2 ? -1 : 1 } : null; };
const offAxis = (st, roll = 0) => cam({ ty: 540, yaw: st.sg * st.e * (0.44 + 0.34 * st.p), pitch: st.e * (0.2 - 0.14 * st.p), roll, dist: 2300, zoom: 1 - 0.14 * st.e });
// the cells of a poster as blocks, each hanging at its own depth
function lift(cells, t, st, col, side, wire) {
  const out = []; for (const c of cells) { const d = t - c.s.t, A = arrive('near', d), z = (rnd(c.s.i, st.n) * 520 - 130) * st.e; if (!A) { solid({ ch: c.s.c, x: c.x + c.w / 2 - CX, y: H - c.y - c.h, z, w: c.w, h: c.h, d: 0, flat: 1, line: wire }); continue; } out.push({ ch: c.s.c, x: c.x + c.w / 2 - CX, y: H - c.y - c.h, z: z - 70, w: c.w, h: c.h, d: 20 + 150 * st.e, col, side, P: A }); }
  blocks(out, { shadow: 0 });
}
// mosaic: every syllable owns a coloured tile that swells while it is sung; once the line is complete the kicks push the tiles around
function tiles(q) {
  const { t, B, L, o } = q, st = stopped(B), kn = kickNo(q.w), ke = st ? 0 : kickE(B); fill(K.ink);
  const push = (s) => (t > L.t1 + 0.3 && (s.i + kn) % 3 === 0 ? 0.9 * ke : 0), cells = layout(L, t, 0, 0, W, H, { rows: o.rows, gap: 0, swell: 1.1, space: 0, asp: 0, push }), colOf = (s) => MC[(s.i * 3 + (o.k || 0)) % 8];
  if (st) { // the tiles stand up as a city of blocks
    offAxis(st); for (const c of cells) c.d = proj(c.x + c.w / 2 - CX, H - c.y - c.h / 2, 0)[3]; cells.sort((a, b) => a.d - b.d);
    for (const c of cells) {
      const d = t - c.s.t + 0.02, x0 = c.x - CX, y0 = H - c.y - c.h, z = d < 0 ? 4 : (60 + 460 * rnd(c.s.i, st.n + 3)) * st.e * outExpo(d / 0.2), col = d < 0 ? '#16131F' : colOf(c.s), p = Math.min(c.w, c.h) * 0.09;
      box(x0 + 5, x0 + c.w - 5, y0 + 5, y0 + c.h - 5, -20, z, col, mix(col, '#FFFFFF', 0.35), mix(col, K.ink, 0.45)); if (d >= 0) solid({ ch: c.s.c, x: x0 + c.w / 2, y: y0 + p, z: z + 1, w: c.w - 2 * p, h: c.h - 2 * p, d: 0, col: on(col), flat: 1 });
    }
    return;
  }
  for (const c of cells) {
    const on1 = t - c.s.t + 0.02, col = colOf(c.s), e = outExpo(on1 / 0.2);
    if (on1 < 0) { g.strokeStyle = 'rgba(255,255,255,.16)'; g.lineWidth = 2; g.strokeRect(c.x + 1, c.y + 1, c.w - 2, c.h - 2); continue; }
    g.save(); g.beginPath(); g.rect(c.x, c.y, c.w + 0.6, c.h + 0.6); g.clip();
    g.fillStyle = col; const ax1 = c.s.i % 4; g.fillRect(ax1 === 0 ? c.x : ax1 === 1 ? c.x + c.w * (1 - e) : c.x, ax1 === 2 ? c.y + c.h * (1 - e) : c.y, (ax1 < 2 ? c.w * e : c.w) + 1, (ax1 < 2 ? c.h : c.h * e) + 1);
    const p = Math.min(c.w, c.h) * 0.09; syl({ ...c, x: c.x + p, y: c.y + p, w: c.w - 2 * p, h: c.h - 2 * p }, t, { in: o.in || (c.s.i % 2 ? 'rise' : 'drop'), col: on(col), depth: 0, noflash: 1 });
    g.restore();
  }
}
// words one after another, each filling the screen
function groupsOf(L, min = 2) { const G = []; let c = null; L.words.forEach((w, i) => { if (!c) c = [i, i + 1]; else c[1] = i + 1; if (L.words.slice(c[0], c[1]).join('').length >= min) { G.push(c); c = null; } }); if (c) { if (G.length) G[G.length - 1][1] = c[1]; else G.push(c); } return G; }
// the same syllables, grouped differently
function regroup(L, sizes) { let i = 0; const syl = [], words = []; sizes.forEach((n, w) => { const S = L.syl.slice(i, i + n); words.push(S.map((s) => s.c).join('')); S.forEach((s) => syl.push({ ...s, w })); i += n; }); return { ...L, syl, words }; }
function cut(q) {
  const { t, B, o } = q, L = o.re ? regroup(q.L, o.re) : q.L, G = o.g || groupsOf(L), T0 = (k) => L.syl.find((s) => s.w >= G[k][0]).t; let k = 0; while (k + 1 < G.length && T0(k + 1) - 0.03 <= t) k++;
  const pal = o.pal || [K.pink, K.lime, K.blue, K.orange], bg = pal[k % pal.length], fg = on(bg), S = L.syl.filter((s) => s.w >= G[k][0] && s.w < G[k][1]), d = t - T0(k), st = stopped(B);
  if (o.hook) o.hook(q, k, bg, fg, d); else fill(bg);
  const n = S.length, bw = Math.min(W - 100, n * 960), ke = st ? 0 : kickE(B), kn = kickNo(q.w), push = (s) => (t > S[n - 1].t + 0.2 && (s.i + kn) % 2 === 0 ? 0.35 * ke : 0);
  const cells = layout({ syl: S, words: L.words }, t, (W - bw) / 2, 56, bw, H - 112, { split: [[G[k][0], G[k][1]]], swell: 0.5, gap: 16, space: 0.15, asp: 1.6, push });
  if (st) { offAxis(st); lift(cells, t, st, fg, mix(bg, fg, 0.42), mix(bg, fg, 0.4)); return; }
  for (const c of cells) syl(c, t, { in: o.in || ['slam', 'slide', 'rise', 'pop'][(k + (o.k || 0)) % 4], col: fg, depth: o.depth == null ? 20 : o.depth, exc: o.exc || mix(bg, K.ink, 0.45), ghost: mix(bg, fg, 0.22), noflash: 1 });
}
// diagonal poster, edge to edge
function slant(q) {
  const { t, B, L, o } = q, st = stopped(B), ke = st ? 0 : kickE(B), kn = kickNo(q.w); backdrop(o.bg, q.w); const push = (s) => (t > L.t1 + 0.25 && (s.i + kn) % 3 === 0 ? 0.7 * ke : 0), bx1 = [30, 96, W - 60, 888], lo = { rows: o.rows || 3, asp: 1.6, push };
  if (st) { offAxis(st, -0.085); lift(layout(L, t, ...bx1, lo), t, st, o.col, o.exc, mix(o.bg[1], o.col, 0.5)); return; }
  g.save(); g.translate(CX, CY); g.rotate(-0.085); g.translate(-CX, -CY); text(q, bx1, { ...lo, in: 'slide', col: o.col, exc: o.exc || K.ink, depth: 26, ghost: mix(o.bg[1], o.col, 0.2) }); g.restore();
}

/* ---------------- light-stick sea ---------------- */
function sea(B, a = 1) {
  const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#070518'); gr.addColorStop(0.6, '#1A0B45'); gr.addColorStop(1, '#090416'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  g.save(); g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 6; i++) { const an = Math.sin(B * 0.22 + i * 1.3) * 0.5, x = 160 + i * 320; g.fillStyle = `rgba(140,90,255,${0.09 * a})`; g.beginPath(); g.moveTo(x, -40); g.lineTo(x + Math.tan(an - 0.09) * 1200, 1160); g.lineTo(x + Math.tan(an + 0.09) * 1200, 1160); g.fill(); }
  g.restore();
  for (let r = 0; r < 11; r++) { const y = 610 + r * r * 4.2 + r * 5, s = 9 + r * 4.4, n = Math.ceil(W / (s * 3)) + 2; for (let i = 0; i < n; i++) { const j = rnd(i, r), sw = Math.sin(B * Math.PI * 0.5 + r * 0.25) * s * 0.9, x = (i + j * 0.6) * s * 3 - s + sw; glow(x, y + rnd(i, r + 40) * s * 1.6 - Math.abs(sw) * 0.3, s * (1.1 + 0.5 * j), MC[(i * 5 + r * 3 + Math.floor(j * 3)) % 8], (0.35 + r * 0.045) * a); } }
}
// words grow from a spark
function growT(q) {
  const { t, L, o, B, w } = q; sea(B, 0.9); const p = pr(t, L.t0, L.t1), s = lerp(0.3, 1, smooth(p));
  glow(CX, 480, 300 + 900 * s, o.c || K.yellow, 0.55); g.save(); g.translate(CX, 470); g.scale(s, s); text(q, [-820, -400, 1640, 780], { rows: 2, in: 'pop', col: K.paper, exc: '#3A1BB0', depth: 16 }); g.restore();
}

/* ---------------- lines that need a place ---------------- */
// a carousel of syllables: the sung one comes to the front, the line trails off to the left and around the back
function ring(q) {
  const { t, B, w, L, o } = q; if (o.sea) sea(B, o.sea); else backdrop(o.bg, w);
  let idx = 0; for (const s of L.syl) if (t > s.t) idx = s.i + smooth((t - s.t) / 0.25); const R = 830, step = 0.5, cur = idx - 1, k = kickE(w), y = o.sea ? 40 : 0;
  cam({ ty: 292, oy: 545, pitch: 0.17, yaw: 0.1 * Math.sin(w * 0.35), roll: 0.035 * Math.sin(w * 0.22), zoom: 0.88 + 0.015 * k });
  if (!o.sea) { // turntable
    const disc = (r, col, yy = 0) => { g.fillStyle = col; g.beginPath(); for (let i = 0; i < 72; i++) { const p = proj(Math.sin(i / 72 * TAU) * r, yy, Math.cos(i / 72 * TAU) * r); if (i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); } g.closePath(); g.fill(); }, base = o.bg[1];
    disc(1190, mix(base, K.ink, 0.62), -70); disc(1190, mix(base, K.ink, 0.38)); disc(1090, mix(base, K.ink, 0.5)); disc(470, mix(base, K.ink, 0.38)); g.fillStyle = K.paper; g.beginPath(); for (let i = 0; i < 40; i++) { const a = i / 40 * TAU - cur * step, p = proj(Math.sin(a) * 1140, 0, Math.cos(a) * 1140), r = ((i + Math.floor(B * 4)) % 5 === 0 ? 17 : 7) * p[2]; g.moveTo(p[0] + r, p[1]); g.ellipse(p[0], p[1], r, r * 0.5, 0, 0, TAU); } g.fill();
  }
  const A = []; for (const s of L.syl) {
    const d = t - s.t, a = (s.i - cur) * step + 0.4, P = arrive('spin', d, 0); if (!P || Math.abs(a) > 3.3) continue; const hop = Math.max(0, Math.cos(a)) * 0.16 * k * ((s.i + kickNo(w)) % 2);
    A.push({ ch: s.c, x: Math.sin(a) * R, y, z: Math.cos(a) * R, w: 400, h: 560, d: 140, col: o.col, side: o.side, back: o.back, P: join({ dy: hop * 560, ry: a }, P) });
  }
  blocks(A, { shadow: o.sea ? 0 : undefined });
}
// a staircase of words: the camera climbs it, then steps back to show the whole way up
function steps(q) {
  const { t, B, w, L, o } = q, N = L.words.length, DX = 1300, DY = 470, DZ = 460; let c = 0; for (let i = 0; i < N; i++) { const s = L.syl.find((x) => x.w === i); c += i ? inOut((t - s.t + 0.22) / 0.34) : 0; }
  const rev = o.wide ? inOut((B - beatOf(L.t1) - 0.5) / 1.6) : 0, at = lerp(c, (N - 1) / 2, rev), k = kickE(w); backdrop(o.bg, w);
  cam({ tx: at * DX, ty: at * DY + lerp(225, 120, rev), tz: -at * DZ, oy: 575, yaw: lerp(-0.36, -0.14, rev), pitch: 0.13, zoom: lerp(1.16, 0.37, rev) * (1 + 0.015 * k) });
  for (let i = N + 2; i >= -2; i--) {
    const S = L.syl.filter((s) => s.w === i), on1 = S.length ? outExpo((t - S[0].t + 0.1) / 0.25) : 0, base = MC[mod(i * 3 + (o.k || 0), 8)], col = mix(mix(base, K.ink, 0.66), base, i < 0 ? 1 : on1), x = i * DX, y = i * DY, z = -i * DZ;
    box(x - DX / 2, x + DX / 2, y - 3200, y, z - 340, z + 260, mix(col, K.ink, 0.28), col, mix(col, K.ink, 0.5));
    const m = S.length, ww = Math.min(440, 1220 / Math.max(1, m)), list = []; S.forEach((s, j) => { const P = arrive('slam', t - s.t); if (!P) return; const b = { ch: s.c, x: x + (j - (m - 1) / 2) * ww, y, z, w: ww - 18, h: 560, d: 150, col: K.paper, side: mix(base, K.ink, 0.35) }; b.P = join(toPx(moveAt('chorus', w, s.i, L.syl.length, rev > 0.5 ? 0.125 : 0), b, 0.7 * smooth((t - s.t - 0.1) / 0.3)), P); list.push(b); });
    if (list.length) { g.save(); g.beginPath(); for (const p of [[x - DX / 2, y, z + 260], [x + DX / 2, y, z + 260], [x + DX / 2, y, z - 340], [x - DX / 2, y, z - 340]]) { const r = proj(...p); g.lineTo(r[0], r[1]); } g.clip(); shadows(list, 'rgba(11,10,18,.3)', y); g.restore(); blocks(list, { shadow: 0 }); }
  }
}
// the first phrase trips over like dominoes (or lies down for a rest), the comfort appears behind it, then everybody is back up
function fall(q) {
  const { t, B, w, L, o } = q, A = L.syl.filter((s) => s.w < o.a), M = L.syl.filter((s) => s.w >= o.a && s.w < o.b), Z = L.syl.filter((s) => s.w >= o.b), n = A.length, td = A[n - 1].t + (o.late || 0.2), tu = Z[0].t - 0.05, up = t >= tu, k = kickE(w), bg = up ? o.bg2 : o.bg, base = bg[1];
  const lie = o.rest, go = lie && up ? smooth((t - tu) / 0.3) * (B - beatOf(tu)) * 46 : 0; backdrop(bg, w); const down = clamp((t - td) / 0.4) * (up ? 1 - outExpo((t - tu) / 0.35) : 1);
  const open = inOut((t - M[0].t + 0.3) / 0.4); cam({ tx: lie ? 0 : 100 * down, ty: lerp(262, 450, open), oy: lerp(574, 594, open), yaw: lerp(swing(w, 1) * 0.7, -0.2, down), pitch: 0.08 + (lie ? 0.24 : 0.05) * down, zoom: lerp(1.02, 0.9, open) + 0.02 * k }); ground(mix(base, K.ink, 0.2));
  if (lie) { g.fillStyle = mix(base, K.ink, 0.32); for (let i = -7; i < 8; i++) { const x = mod(i * 420 - go * 5 + 3150, 6300) - 3150; poly(mix(base, K.ink, 0.28), [x, 0, 1400], [x + 150, 0, 1400], [x + 150, 0, -760], [x, 0, -760]); } }
  const pw = 1740 / n, list = A.map((s, i) => {
    const d = t - s.t, P = arrive('slam', d); if (!P) return null; const b = { ch: s.c, x: (i - (n - 1) / 2) * pw - (lie ? 0 : 150 * down), y: 0, z: 40, w: pw - 22, h: 455, d: 140, col: o.col, side: o.side }, e = clamp((t - td - i * 0.085) / 0.24), r = up ? spring(t - tu - i * 0.05, 10, 14) : 0, f = e * e * (1 - r);
    const F = lie ? { rx: -1.12 * f, dz: 120 * f, sy: 1 + 0.03 * Math.sin(w * 2 + i) * f } : { rz: -(i === n - 1 ? 1.5 : 1.12) * f, px: 0.5 }, D = toPx(moveAt(up ? 'chorus' : 'groove', w, i, n), b, up ? smooth((t - tu - 0.3) / 0.3) : (1 - e) * smooth((d - 0.1) / 0.2) * 0.7);
    b.P = join({ ...D, px: f > 0.01 ? F.px || 0 : D.px }, F); b.P = { ...join(b.P, P), px: b.P.px, dx: b.P.dx + (up && lie ? 30 * Math.sin(B * Math.PI) : 0), dy: b.P.dy + P.dy * 1 + (up ? 210 * Math.max(0, Math.sin(clamp((t - tu - i * 0.05) / 0.34) * Math.PI)) : 0) }; return b;
  }).filter(Boolean);
  const row = up ? Z : M, m = row.length, rw = 1740 * 1.08 / m, back = row.map((s, i) => { const d = t - s.t, P = arrive(up ? 'slam' : 'pop', d); if (!P) return null; const b = { ch: s.c, x: (i - (m - 1) / 2) * rw + (lie || up ? 0 : 130), y: 478, fy: 478, z: -380, w: Math.min(rw - 24, 760), h: 470, d: 140, col: up ? o.col : o.col2 || K.paper, side: up ? o.side : o.side2 || K.ink }; b.P = join(toPx(moveAt(up ? 'chorus' : 'groove', w, i, m), b, smooth((d - 0.1) / 0.3) * (up ? 1 : 0.5)), P); return b; }).filter(Boolean);
  riser([{ fy: 478, z: -380 }], w, mix(base, K.ink, 0.45)); blocks([...back, ...list]);
}

/* ---------------- the big stops ---------------- */
// the letters are caught in the air, the camera whips up to the new words and walks around everything
function freeze(q) {
  const { t, B, L, o, b0, b1 } = q, p = (B - b0) / (b1 - b0), e = outExpo((B - b0) / 0.5), bg = o.bg || K.ink; fill(bg); const dark = lum(bg) < 0.5, gy = (i) => mix(dark ? '#3A3550' : '#D9D3C6', dark ? '#5B5478' : '#BDB5A6', rnd(i, 5));
  cam({ ty: lerp(530, o.ty || 1640, e), oy: 552, yaw: lerp(o.y0 == null ? -0.5 : o.y0, o.y1 == null ? 0.42 : o.y1, smooth(p)), pitch: lerp(0.05, o.pitch == null ? -0.2 : o.pitch, e), roll: (o.roll || 0.06) * (p - 0.5), dist: 2300, zoom: lerp(0.78, 0.86, e) + 0.06 * p });
  const old = cast({ syl: L.syl.filter((s) => s.w < o.from), words: L.words }, 1e9, { split: o.old }).map((c) => ({ ...c, col: gy(c.s.i), side: dark ? '#1D1930' : '#8F8778', rim: dark ? '#8E86B5' : '#FFFFFF', P: toPx(CAUGHT(c.s.i, o.seed || 0), c) }));
  if (o.floor !== 0) shadows(old, dark ? 'rgba(80,70,130,.25)' : 'rgba(120,110,90,.25)');
  const S = { syl: L.syl.filter((s) => s.w >= o.from).map((s) => ({ ...s, w: s.w - o.from })), words: L.words.slice(o.from) }, neu = cast(S, t, { split: o.split, w: 1520, y: o.y || 1200, z: 60, zs: 0, gap: 92, col: o.col, side: o.side, d: 170, h: 900 });
  const N = []; for (const c of neu) { const A = arrive('near', t - c.s.t); if (!A) continue; const v = c.n > 1 ? c.i / (c.n - 1) * 2 - 1 : 0, C = CAUGHT(c.s.i, 7), P = o.smile ? { rz: 0.12 * v, dy: 70 * v * v - 30, ry: -0.2 * v, pv: 0.5 } : { rz: C.rz * 0.2, ry: C.ry * 0.3, rx: C.rx * 0.26, dz: C.dz * 160, dy: C.dy * 40, pv: 0.5 }; N.push({ ...c, P: join(P, A) }); }
  const cols = dark ? ['#5B5478', '#8E86B5', '#3A3550', '#B9B2D6'] : ['#CFC8B8', '#B5AC9B', '#E4DED2']; confetti3(q.c, 200, { front: false, cols, y0: 300 }); blocks([...old, ...N], { shadow: 0 }); confetti3(q.c, 200, { front: true, cols, y0: 300 });
}
// weightless: the camera glides from word to word through paper that hangs still
function air(q) {
  const { t, B, L, b1 } = q, DZ = 3000, T = L.words.map((_, k) => L.syl.find((s) => s.w === k).t); let c = 0; for (let k = 1; k < T.length; k++) c += inOut((t - T[k] + 0.28) / 0.42);
  const mid = L.words.map((_, k) => { const S = L.syl.filter((s) => s.w === k), m = S.length, w = Math.min(820, 1760 / m) + 26; let x = -(m - 1) / 2; S.forEach((s, i) => { if (i) x += 0.5 * smooth((t - s.t + 0.12) / 0.3); }); return x * w; }), j = Math.min(T.length - 1, Math.floor(c + 0.5)), dr = clamp((t - T[j]) / 1.2), hold = inExpo(pr(B, b1 - 0.7, b1)); fill(K.paper);
  cam({ tx: lerp(mid[Math.floor(c)], mid[Math.min(3, Math.floor(c) + 1)], c - Math.floor(c)), ty: 0, tz: -c * DZ + 200 * dr + hold * 1500, yaw: 0.3 * Math.sin(t * 0.9 + 1), pitch: 0.12 * Math.sin(t * 0.7), roll: 0.12 * Math.sin(t * 0.55), dist: 2300 });
  const cz = CAM.tz, A = []; L.syl.forEach((s) => {
    const D = arrive('pop', t - s.t); if (!D) return; const S = L.syl.filter((x) => x.w === s.w), m = S.length, i = S.indexOf(s), w = Math.min(820, 1760 / m), out = Math.max(0, c - s.w) * (i - (m - 1) / 2 || 0.35) * 2600; // the camera flies through the gap
    A.push({ ch: s.c, x: (i - (m - 1) / 2) * (w + 26) + out, y: -400 + 70 * (rnd(s.i, 3) - 0.5), z: -s.w * DZ + 260 * (rnd(s.i, 4) - 0.5), w, h: 800, d: 200, col: [K.pink, K.blue, K.violet, K.red][s.w], side: [K.yellow, K.sky, K.pink, K.orange][s.w], P: join({ rx: 0.24 * (rnd(s.i, 5) - 0.5) + 0.05 * Math.sin(t + s.i), ry: 0.5 * (rnd(s.i, 6) - 0.5) + 0.16 * Math.sin(t * 0.8 + s.i), rz: 0.2 * (rnd(s.i, 7) - 0.5), pv: 0.5 }, D) });
  });
  const bits = (fr) => { for (let i = 0; i < 420; i++) { const z = cz + 1900 - mod(rnd(i, 2) * 9000 + cz, 9000); if ((z > cz) !== fr) continue; const x = (rnd(i, 1) - 0.5) * 5200, y = (rnd(i, 3) - 0.5) * 3000, a = i + q.c * 2, s = 24 + 20 * rnd(i, 7), p = proj(x, y, z); if (CAM.dist - p[3] < 420 || p[0] < -80 || p[0] > W + 80 || p[1] < -80 || p[1] > H + 80) continue; const ux = Math.cos(a) * s, uz = Math.sin(a) * s, e = i * 2.4, vx = -Math.sin(a) * Math.sin(e) * s * 0.55, vy = Math.cos(e) * s * 0.55, vz = Math.cos(a) * Math.sin(e) * s * 0.55; poly(MC[i % 8], [x - ux - vx, y - vy, z - uz - vz], [x + ux - vx, y - vy, z + uz - vz], [x + ux + vx, y + vy, z + uz + vz], [x - ux + vx, y + vy, z - uz + vz]); } };
  bits(false); blocks(A, { shadow: 0 }); bits(true); if (hold > 0) fill(`rgba(255,255,255,${0.85 * hold})`);
}
// one syllable per screen
function solo(q, S, inv = 0, cols = null) { // the ground never flickers, only the letter changes
  const { t } = q; let k = 0; while (k + 1 < S.length && S[k + 1].t - 0.02 <= t) k++; if (t < S[0].t - 0.02) { fill(inv ? K.paper : K.ink); return -1; }
  fill(inv ? K.paper : K.ink); const d = t - S[k].t + 0.02, z = 1 + 0.5 * (1 - outExpo(d / 0.16)) + d * 0.1, w = 1150 * z, h = 900 * z; glyph(S[k].c, CX - w / 2, CY - h / 2, w, h, { col: cols ? cols[k % cols.length] : inv ? K.ink : K.paper }); return k;
}
// two giant doors; every syllable of the drum-out pushes them open
function door(q) {
  const { t, B, L, o } = q, b = q.brk, A = L.syl.filter((s) => s.w < o.split), S = L.syl.filter((s) => s.w >= o.split); let op = 0; for (const s of S) op += outExpo((t - s.t) / 0.3);
  const leak = 6 + 26 * pr(B, q.b0, b[0]), hw = leak + (op / S.length) * 860 + 700 * inExpo(pr(B, b[1] - 0.35, b[1])), stop = B >= b[0];
  rays('#FFFDF4', o.lt || '#FFE98A', CX, CY, 18, B * 0.05); let k = -1; S.forEach((s, i) => { if (t >= s.t - 0.02) k = i; });
  if (k >= 0) { const d = t - S[k].t, z = 1 - 0.3 * (1 - outExpo(d / 0.16)), w0 = Math.min(1080, hw * 1.74), w = w0 * z, h = Math.min(860, w0 * 1.3) * z; glyph(S[k].c, CX - w / 2, CY - h / 2, w, h, { col: K.ink }); }
  const c1 = stop ? '#0B0A12' : o.c1, c2 = stop ? '#0B0A12' : o.c2; // the colour drains out of the doors when the drums stop
  g.save(); g.translate(-hw, 0); fill(c1, -900, 0, CX + 900, H); if (!stop || op < 0.02) { const m = A.filter((s) => s.w < o.dw), cells = layout({ syl: m, words: L.words }, t, 50, 90, CX - 110, 900, { split: o.ls || [[0, o.dw]], swell: 0.5 }); for (const c of cells) syl(c, t, { in: 'rise', col: stop ? '#3B3850' : on(c1), depth: 0, noflash: 1 }); } g.fillStyle = K.yellow; g.fillRect(CX - 34, CY - 90, 12, 180); g.restore();
  g.save(); g.translate(hw, 0); fill(c2, CX, 0, CX + 900, H); if (!stop || op < 0.02) { const m = A.filter((s) => s.w >= o.dw), cells = layout({ syl: m, words: L.words }, t, CX + 60, 90, CX - 110, 900, { split: o.rs || [[o.dw, o.split]], swell: 0.5 }); for (const c of cells) syl(c, t, { in: 'rise', col: stop ? '#3B3850' : on(c2), depth: 0, noflash: 1 }); } g.fillStyle = K.yellow; g.fillRect(CX + 22, CY - 90, 12, 180); g.restore();
}

/* ---------------- title, flat ---------------- */
const NAME = ['O', 'C', 'T', 'E', 'T', 'U', 'P', '^'];
function arrow(x, y, w, h, col) { g.fillStyle = col; g.beginPath(); g.moveTo(x + w / 2, y); g.lineTo(x + w, y + h * 0.48); g.lineTo(x + w * 0.68, y + h * 0.48); g.lineTo(x + w * 0.68, y + h); g.lineTo(x + w * 0.32, y + h); g.lineTo(x + w * 0.32, y + h * 0.48); g.lineTo(x, y + h * 0.48); g.closePath(); g.fill(); }
const barE = (x, y, w, h, col) => { g.fillStyle = col; const s = h * 0.27; g.fillRect(x, y, w * 0.34, h); g.fillRect(x, y, w, s); g.fillRect(x, y + (h - s) / 2, w * 0.93, s); g.fillRect(x, y + h - s, w, s); };
const letter = (c, x, y, w, h, col) => (c === '^' ? arrow(x, y, w, h, col) : c === 'E' ? barE(x, y, w, h, col) : glyph(c, x, y, w, h, { f: 'U', col }));
// eight characters on two rows, one member colour each
function title(x, y, w, h, B, o = {}) {
  const r1 = 5, r2 = 3, gp = 14, rh = (h - gp) / 2;
  NAME.forEach((c, i) => { const z = o.z ? o.z(i) : 1; if (!z) return; const top = i < 5, n = top ? r1 : r2, k = top ? i : i - 5, cw = (w - gp * (n - 1)) / n, b = o.still ? 0 : drum(KICK, B - i * 0.06, 3) * 0.12, X = x + k * (cw + gp), Y = y + (top ? 0 : rh + gp); letter(c, X - (cw * (z - 1)) / 2, Y + rh * b - (rh * (z - 1)) / 2, cw * z, rh * (1 - b) * z, o.col || MC[(i + (o.k || 0)) % 8]); });
}
function logoHit(q) { fill(K.ink); const e = spring(q.t - timeOf(q.b0), 12, 16), s = 1.35 - 0.35 * e; g.save(); g.translate(CX, CY); g.scale(s, s); title(-W / 2 + 50, -H / 2 + 50, W - 100, H - 100, q.B); g.restore(); }

/* ---------------- the eight letters of the name are the eight members ---------------- */
// formations: [x, y, z, w, h]
const FORM = {
  two: (i) => (i < 5 ? [(i - 2) * 372, 478, 0, 348, 440] : [(i - 6) * 622, 0, 0, 598, 452]),
  line: (i) => [(i - 3.5) * 236, 0, 0, 212, 300],
  vee: (i) => [(i - 3.5) * 224, 0, 190 - Math.abs(i - 3.5) * 130, 204, 290],
  ring: (i) => [Math.sin((i / 8) * TAU) * 760, 0, Math.cos((i / 8) * TAU) * 760, 400, 500],
};
const EIGHT = (form, o = {}) => NAME.map((ch, i) => { const [x, y, z, w, h] = FORM[form](i); return { i, ch, f: 'U', x, y, z, w, h, d: o.d || 120, col: o.col ? o.col(i) : MC[(i + (o.k || 0)) % 8], side: o.side ? o.side(i) : undefined, rim: o.rim, fy: y }; });
const DUO = [[K.pink, K.yellow, '#C2003F'], [K.blue, K.lime, K.pink], [K.lime, K.pink, K.blue], [K.orange, K.paper, K.violet], [K.violet, K.lime, K.blue], [K.sky, K.red, K.yellow], [K.red, K.yellow, K.blue], [K.yellow, K.blue, K.pink]]; // ground, letter, side

function intro(q) {
  const { B } = q;
  if (B < 4) { // eight lines of light
    fill(K.ink); for (let i = 0; i < 8; i++) { const a = B * 2 - i, e = outExpo(a / 1.2); if (a < 0) continue; const x = (i + 0.5) * (W / 8), hh = H * e, w = 6 + 60 * Math.exp(-a * 1.6) + 150 * inExpo(pr(B, 3.3, 4)); g.fillStyle = MC[i]; g.fillRect(x - w / 2, i % 2 ? 0 : H - hh, w, hh); glow(x, i % 2 ? hh : H - hh, 190, MC[i], 0.7 * Math.exp(-a * 0.6)); }
  } else if (B < 12) { // one member per beat: a letter whips around, then hits a second pose on the half beat
    const i = Math.floor(B) - 4, d = fract(B), [c, col, side] = DUO[i], sg = i % 2 ? -1 : 1, a = spring(d * 0.61, 11, 12), b2 = d > 0.5 ? spring((d - 0.5) * 0.61, 13, 15) : 0; fill(c);
    glyph(String(i + 1), sg > 0 ? 70 : W - 760, 60, 690, H - 120, { f: 'U', col: mix(c, K.ink, 0.14) });
    cam({ ty: 480, oy: 570, yaw: sg * (0.12 + 0.12 * d), pitch: 0.04, dist: 2100, zoom: 1 + 0.05 * d }); const w = NAME[i] === '^' ? 1000 : 1060;
    const L = [{ ch: NAME[i], f: 'U', x: sg * 210, y: 20, z: 0, w, h: 900, d: 260, col, side, P: { ry: sg * (-2.5 * (1 - a) + 0.42 - 0.9 * b2), rz: sg * 0.13 * b2, sx: 0.4 + 0.6 * a, sy: (0.4 + 0.6 * a) * (1 - 0.12 * Math.sin(b2 * Math.PI)), pv: 0.5 } }]; blocks(L, { shadow: 0 });
  } else if (B < 14) { // the line-up against the light
    const p = (B - 12) / 2; fill('#12071F'); for (let i = 0; i < 8; i++) glow(CX + (i - 3.5) * 236, 560, 330 + 260 * p, MC[i], 0.55 + 0.4 * p);
    cam({ ty: 230, oy: 640, pitch: 0.05, yaw: lerp(-0.5, 0, outCubic(p)), zoom: lerp(1.75, 0.95, outCubic(p)) }); ground('#0A0514', -500);
    const A = EIGHT('line', { col: () => '#0B0714', side: (i) => MC[i], rim: 0 }); A.forEach((b, i) => { b.h = 420; b.rim = MC[i]; b.rw = 5; b.P = { dy: 0, sy: 1 - 0.1 * kickE(B) }; }); g.save(); g.globalAlpha = 0.35; for (const b of A) { g.beginPath(); silhouette(b, (x, y, z) => proj(x, -y, z)); g.fillStyle = mix(MC[b.i], K.ink, 0.5); g.fill('nonzero'); } g.restore(); blocks(A, { shadow: 0 });
  } else { // OCTET UP, one letter per 16th
    const s = (B - 14) * 4; fill(K.ink); title(50, 50, W - 100, H - 100, B, { still: 1, z: (i) => (s < i ? 0 : 1 + 1.5 * (1 - outExpo((s - i) / 1.3))) });
  }
}

// shots of one bar each: every pose lands on the 3-3-3-3-4 kick
function dance(q) {
  const { B, l, o } = q, bar = Math.floor(l / 4), lb = l - bar * 4, k = kickE(B), A = o.bars[bar % o.bars.length], cnt = (Math.floor(l) % 8) + 1, go = (L, seq, stag = 0, a = 1) => { for (const b of L) { b.P = toPx(moveAt(seq, B, b.i, 8, stag), b, a); b.P.sy *= 1 - 0.08 * k; } return L; };
  if (A === 'count') { // the eight-count on the wall, the eight letters in front
    const c = MC[cnt - 1], e = outExpo(fract(B) * 2.4); fill(c); cam({ ty: 440, tz: -70, oy: 560, yaw: swing(B, 2) * 0.9, pitch: 0.09, zoom: 1.01 + 0.03 * k }); ground(mix(c, K.ink, 0.22));
    const nw = Math.min(1500, ratio(String(cnt), 'U') * 1180), N = { ch: String(cnt), f: 'U', x: 0, y: 40, z: -520, w: nw * 1.2, h: 1010, d: 200, col: K.ink, side: mix(c, K.ink, 0.55), rim: 0, P: { ry: 0.9 * (1 - e) * (cnt % 2 ? 1 : -1), dy: 260 * (1 - e), pv: 0.5 } };
    blocks([N], { shadow: 0 }); blocks(go(EIGHT('vee', { col: () => K.paper, side: (i) => (MC[i] === c ? K.ink : MC[i]) }), 'drop', 0, 1.15));
  } else if (A === 'low') { // from the floor: UP and its arrow tower over the camera
    const c = Math.floor(B / 2) % 2; stripes(c ? K.pink : K.blue, c ? '#FF5CA3' : '#4C5BFF', 150, B * 200); cam({ ty: 470, oy: 590, yaw: lerp(-0.62, 0.62, smooth(lb / 4)), pitch: -0.3, dist: 1900, zoom: 0.9 + 0.04 * k });
    const L = [5, 6, 7].map((i, j) => ({ i: j, ch: NAME[i], f: 'U', x: (j - 1) * 640, y: 0, z: j === 1 ? 120 : -60, w: 600, h: 780, d: 260, col: c ? [K.yellow, K.paper, K.lime][j] : [K.lime, K.yellow, K.paper][j], side: c ? K.blue : K.pink })); for (const b of L) { b.P = toPx(moveAt('drop2', B, b.i, 3), b, 0.9); b.P.sy *= 1 - 0.08 * k; } blocks(L, { shadow: 0 });
  } else if (A === 'panels') { // eight panels, eight letters, moves in canon after the first half
    for (let i = 0; i < 8; i++) { const x = (i % 4) * 480, y = i < 4 ? 0 : 540, lit = Math.floor(B * 2 + 1e-6) % 8 === i, c = MC[i], bg = lit ? K.paper : c; g.save(); g.beginPath(); g.rect(x, y, 480.5, 540.5); g.clip(); fill(bg, x, y, 481, 541); cam({ ty: 165, ox: x + 240, oy: y + 300, dist: 1300, yaw: 0.34 * Math.sin(B * 0.8 + i * 0.7), pitch: 0.1 }); poly(mix(bg, K.ink, 0.16), [-900, 0, -260], [900, 0, -260], [900, 0, 700], [-900, 0, 700]); const b = { i, ch: NAME[i], f: 'U', x: 0, y: 0, z: 0, w: 330, h: 350, d: 120, col: lit ? c : on(c), side: lit ? K.ink : mix(c, on(c), 0.45) }; b.P = toPx(moveAt('drop', B, i, 8, lb > 2 ? 0.125 : 0), b, 0.9); blocks([b]); g.restore(); }
  } else if (A === 'orbit') { // the camera runs around a circle of eight
    checker(K.lime, mix(K.lime, K.ink, 0.12), 240, B * 60, 0); cam({ ty: 250, oy: 570, yaw: lb * 0.75, pitch: 0.36, zoom: 0.92 + 0.02 * k }); const disc = (r, col) => { g.fillStyle = col; g.beginPath(); for (let i = 0; i < 64; i++) { const p = proj(Math.sin((i / 64) * TAU) * r, 0, Math.cos((i / 64) * TAU) * r); if (i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); } g.closePath(); g.fill(); }; disc(1240, K.pink); disc(1180, K.ink); disc(420, '#1F1B33');
    const L = EIGHT('ring', { d: 130 }); for (const b of L) { const a = (b.i / 8) * TAU, wave = Math.max(0, Math.sin((B * 1 - b.i / 8) * TAU)); b.P = join(toPx(moveAt('drop2', B, b.i, 8), b, 0.35), { ry: a, dy: 230 * wave * wave }); b.P.px = 0; } blocks(L, { shadow: 'rgba(0,0,0,.5)' });
  } else if (A === 'title') { fill(K.ink); cam({ ty: 465, oy: 556, yaw: swing(B, 3) * 0.75, pitch: 0.05, zoom: 0.925 + 0.02 * k }); ground('#17142A', -900); const L = go(EIGHT('two', { k: Math.floor(B) % 8, d: 150 }), 'drop', 0, 0.6); reflections(L.filter((b) => !b.fy), 0.22); blocks(L, { shadow: 0 }); }
  else if (A === 'star') { // the arrow in the middle, seven letters flung around it on every hit
    rays(K.yellow, '#FFE45C', CX, CY, 16, B * 0.12); const s = B * 4, hit = 0.5 + 0.5 * Math.cos(Math.min(1, fract(B) * 1.6) * Math.PI); cam({ ty: 0, oy: CY, yaw: 0.3 * Math.sin(B * 0.7), pitch: 0.1 * Math.sin(B * 0.5), roll: 0.04 * Math.sin(B), zoom: 1 + 0.03 * k });
    const L = [{ ch: '^', f: 'U', x: 0, y: -240, z: 160, w: 470, h: 480, d: 200, col: K.red, side: K.blue, P: { sy: 1 + 0.22 * k, sx: 1 - 0.08 * k, ry: 0.3 * Math.sin(s * 0.4), pv: 0.5 } }]; for (let i = 0; i < 7; i++) { const a = -(i - 3) * (TAU / 7) - Math.floor(B) * 0.22 - 0.22 * outExpo(fract(B) * 2.2), r = 470 + 170 * hit; L.push({ ch: NAME[i], f: 'U', x: Math.sin(-a) * r * 1.32, y: Math.cos(a) * r * 0.86 - 185, z: 0, w: 370, h: 370, d: 150, col: [K.pink, K.blue, K.violet, K.sky, K.red, K.blue, K.violet][i], side: K.ink, P: { rz: a, pv: 0.5, ry: 0.35 * Math.sin(B * 1.3 + i) } }); } blocks(L, { shadow: 0 });
  }
  if (o.fin) confetti(q.c, l < 9 ? l : null, 240);
}
