'use strict';
/* ============================================================
   FRAME: everything visible at time t, as light (night) or ink (day)
   ============================================================ */
const GLYPHS = [{ g: 'treble', px: 120, dy: 28 }, { g: 'bass', px: 190, dy: -30 }, { g: 'b', px: 200, dy: 28 }, { g: 'n', px: 180, dy: 0 }, { g: '#', px: 180, dy: 0 }, { g: '3', px: 210, dy: 0 }, { g: '4', px: 210, dy: 0 }];
const gi = (g) => GLYPHS.findIndex((q) => q.g === g);
// 1 em = 4 staff spaces in a SMuFL font, so a 256 px cell covers 256/px*4 spaces
const cell = (g) => (256 / GLYPHS[gi(g)].px) * 4 * SP * 0.5;
const isNight = (t) => t >= T.out - 0.03 && t < T.day - 0.02;
const isRest = (t) => (t >= T.out - 0.03 && t < T.left - 0.02) || (t >= T.rest - 0.03 && t < T.day - 0.02);
const TRAIL = pchip([0, 8, 19, 24, 52, 60, 92, 104, 118, 132, 140, 168, 178.2, 185, 192], [12, 12, 9, 11, 12, 10, 10, 9, 11, 11, 10, 11, 9, 6.4, 8.2]);

const lines = new Strips(), silks = new Strips(), quads = new Quads();
const FLOOR = {};
function floorTrack(night) {
  const key = night ? 'n' : 'd'; if (FLOOR[key]) return FLOOR[key];
  const F = new Strips(), P = night ? NIGHT : DAY;
  for (const k of [0, 1]) {
    const pts = [], tau = []; for (let q = -2.6; q <= T.end; q += 0.045) { const [x, z] = xz(k, PATH[k].S(q)); pts.push([x, 0, z]); tau.push(q); }
    const w = (q) => (q > T.day ? 0.18 : q > T.both ? 1 : isRest(q) ? 0.12 : q < T.z1 ? 0.22 : 0.42) * (night ? 0.16 : 0.62);
    F.line(pts, 0.013, P.hand[k], (i) => w(tau[i]), (i) => tau[i]);
    for (const b of BARLINES) { const s = PATH[k].S(b), [x, z] = xz(k, s), [tx, tz] = tan2(k, s); F.line([[x - tz * 0.13, 0, z + tx * 0.13], [x + tz * 0.13, 0, z - tx * 0.13]], 0.012, P.hand[k], () => w(b), () => b); }
  }
  return (FLOOR[key] = F);
}

// when the lights go out, everything danced before goes dark at once
const restAt = (t) => (t >= T.out - 0.03 && t < T.left - 0.02 ? T.out - 0.03 : t >= T.rest - 0.03 && t < T.day - 0.02 ? T.rest - 0.03 : -1);
function buildRibbon(k, t, P, night) {
  const r0 = restAt(t), solo = CAMR.solo === undefined || CAMR.solo === k ? 1 : 0.17;
  const old = (q) => solo * (r0 > 0 && q < r0 ? 0.55 * Math.exp(-(t - r0) * 1.5) : 1);
  const L = TRAIL(t), end = Math.min(t + 0.05, T.end + 0.12), t0 = Math.max(-2.75, t - L), dt = 0.034, n = Math.ceil((end - t0) / dt) + 1, S = PATH[k].S;
  const act = MARKS[k].heads.filter((h) => h.t <= t && h.t > t - 1.5).map((h) => ({ s: S(h.t), y: h.y, v: h.v, d: t - h.t }));
  const fr = [], tau = [], sv = [], al = [], loc = [];
  for (let i = 0; i < n; i++) {
    const q = i === n - 1 ? end : Math.floor(t0 / dt) * dt + i * dt, s = S(q), u = clamp((t - q) / L);
    if (q > end) break;
    tau.push(q); sv.push(s); fr.push(silk(k, s, q, t));
    const rest = isRest(q) ? 0 : 1, fade = (1 - smooth(pr(u, 0.55, 1))) * smooth(pr(q, -2.75, -2.5));
    let near = 0; for (const a of act) { const e = (s - a.s) / 0.75; if (e * e < 9) near += a.v * Math.exp(-e * e - a.d * 2.6); }
    al.push(fade * rest * old(q)); loc.push(near * solo);
  }
  if (fr.length < 2) return;
  const base = night ? 0.42 : 1.0;
  for (let y = -2; y <= 2; y++) {
    const pts = fr.map((f, i) => {
      const u = clamp((t - tau[i]) / L), fray = (1 - clamp(flatness(tau[i]))) * Math.pow(clamp((u - 0.35) / 0.65), 2);
      let dn = fray * 0.7 * Math.sin(sv[i] * 0.55 + y * 1.9 + k), dy = fray * 1.7 * Math.sin(sv[i] * 0.42 + y * 2.7 + t * 0.3);
      for (const a of act) { const e = sv[i] - a.s; if (e < 2 && e > -2) dn += 0.055 * a.v * Math.exp(-e * e * 1.6 - a.d * 3.2 - (y - a.y) * (y - a.y) * 0.18) * Math.sin(a.d * 40 - Math.abs(e) * 5); }
      return on(f, y + dy, 0, dn);
    });
    lines.line(pts, 0.0105, P.hand[k], (i) => al[i] * base + (night ? loc[i] * 0.9 : 0));
  }
  // the silk between the outer lines
  const sk = night ? 0.05 : 0.055; let first = silks.n > 0;
  fr.forEach((f, i) => { const u = clamp((t - tau[i]) / L), a = al[i] * (1 - smooth(pr(u, 0.3, 0.9))) * sk * (1 - 0.75 * clamp(flatness(tau[i]))) * (night ? 1 + loc[i] * 3 : 1), lo = on(f, -2.6), hi = on(f, 2.6), N = norm(cross(f.T, sub(hi, lo))); if (first) { silks.dup(); silks.v(lo, N, -1, 0, 0, P.silk[k], a); first = false; } silks.v(lo, N, -1, 0, 0, P.silk[k], a); silks.v(hi, N, 1, 0, 0, P.silk[k], a); });
  // shadow on the paper
  if (!night) { const sh = ink('#8FA3AE'), endFade = (i) => smooth(pr(t - tau[i], 0, 0.5)) * smooth(pr(tau[i], -2.7, -1.9)); lines.line(fr.map((f) => [f.P[0] + 0.5, 0, f.P[2] + 0.3]), 0.03, sh, (i) => al[i] * 0.3 * endFade(i), () => -100.05); lines.line(fr.map((f) => [f.P[0] + 0.55, 0.0, f.P[2] + 0.35]), 0.16, sh, (i) => al[i] * 0.13 * endFade(i), () => -100.34); }

  const cache = new Map(), at = (q) => { let f = cache.get(q); if (!f) { f = silk(k, S(q), q, t); cache.set(q, f); } return f; };
  const life = (q) => { const u = clamp((t - q) / L), r = isRest(q); return old(q) * (r ? Math.exp(-Math.max(0, t - q - 0.25) * 0.85) : 1 - smooth(pr(u, 0.5, 0.92))); };
  const hot = (q) => Math.exp(-(t - q) * (night ? 2.6 : 3.4));
  const col = (q) => mixv(P.hand[k], P.hot[k], clamp(hot(q) * 1.1));
  const M = MARKS[k], inWin = (q) => q <= t && q > t - L;
  const V = (f, dy) => [f.U[0] * dy, f.U[1] * dy, f.U[2] * dy], H_ = (f, d) => [f.T[0] * d, 0, f.T[2] * d];
  for (const h of M.heads) {
    if (h.t > t) break; if (!inWin(h.t)) continue;
    const f = at(h.t), e = hot(h.t), a = life(h.t), p = on(f, h.y, h.dx), c = col(h.t), born = smooth((t - h.t) / 0.07);
    // a tilted oval in the plane of the staff
    const ca = Math.cos(0.38), sa = Math.sin(0.38), rx = SP * 0.66, ry = SP * 0.45, A = add(H_(f, rx * ca), V(f, rx * sa)), B = add(H_(f, -ry * sa), V(f, ry * ca));
    quads.q(p, A, B, c, a * born * (night ? 0.62 + 1.3 * e * h.v : 1.25), h.open ? 1 : 0);
    if (night || e > 0.04) quads.q(p, CAMR.r.map((v) => v * (0.4 + 0.5 * h.v)), CAMR.u.map((v) => v * (0.4 + 0.5 * h.v)), P.glow[k], a * born * e * h.v * (night ? 0.26 : 0.16), 3);
    // while the key is down the note is drawn out along the staff
    const held = Math.min(t - h.t, h.d); if (h.d > 0.3 && held > 0.05) { const pts = []; for (let i = 0; i <= 8; i++) { const q = h.t + (held * i) / 8, g = at(+q.toFixed(3)); pts.push(on(g, h.y)); } const off = Math.exp(-Math.max(0, t - h.t - h.d) * 2.2); lines.line(pts, 0.02, P.hot[k], (i) => a * h.v * off * (night ? 0.7 : 0.55) * (0.25 + (0.75 * i) / 8)); }
  }
  for (const s of M.stems) { if (s.t > t) break; if (!inWin(s.t)) continue; const f = at(s.t), g = smooth((t - s.t) / 0.16), b = lerp(s.a, s.b, g); lines.line([on(f, s.a + 0.12 * Math.sign(s.b - s.a), s.dx), on(f, (s.a + b) / 2, s.dx), on(f, b, s.dx)], 0.012, col(s.t), () => life(s.t) * (night ? 0.5 : 1.1)); }
  for (const b of M.beams) { if (b.t1 > t) break; if (!inWin(b.t0)) continue; const pts = []; const g = smooth((t - b.t1) / 0.14); for (let i = 0; i <= 4; i++) { const u = (i / 4) * g, q = +lerp(b.t0, b.t1, u).toFixed(3); pts.push(on(at(q), lerp(b.y0, b.y1, u), b.dx)); } lines.line(pts, SP * 0.2, col(b.t1), () => life(b.t0) * (night ? 0.42 : 1.1)); }
  for (const l of M.ledgers) { if (l.t > t) break; if (!inWin(l.t)) continue; const f = at(l.t); lines.line([on(f, l.y, -SP * 1.0), on(f, l.y, SP * 1.0)], 0.0115, P.hand[k], () => life(l.t) * (night ? 0.6 : 1)); }
  for (const a of M.accs) { if (a.t > t) break; if (!inWin(a.t)) continue; glyph(at(a.t), a.c, a.y, a.dx, P.hand[k], life(a.t) * (night ? 0.8 : 1.2) * smooth((t - a.t) / 0.1)); }
  for (const b of BARLINES) { if (b > t) break; if (!inWin(b) || isRest(b)) continue; const f = at(+(b - 0.1).toFixed(3)); lines.line([on(f, -2), on(f, 0), on(f, 2)], 0.011, P.hand[k], () => life(b) * (night ? 0.4 : 0.8)); }
  if (t > T.end) { const f = at(T.end + 0.1), a = smooth((t - T.end - 0.1) / 0.3); lines.line([on(f, -2), on(f, 0), on(f, 2)], 0.045, P.hand[k], () => a * 1.2); lines.line([on(f, -2, -0.13), on(f, 0, -0.13), on(f, 2, -0.13)], 0.012, P.hand[k], () => a); }
  // clef, two flats, three-four: only at the head of the page
  if (t < 14) {
    const a = smooth(pr(t, 0.05, 0.9)) * life(-1), c = P.hand[k], K = PATH[k].S, q = (dx) => silk(k, dx, -2, t);
    glyph(q(0.62), k ? 'bass' : 'treble', k ? 1 : -1, 0, c, a * 1.25);
    glyph(q(1.12), 'b', k ? -1 : 0, 0, c, a * 1.25); glyph(q(1.28), 'b', k ? 0.5 : 1.5, 0, c, a * 1.25);
    glyph(q(1.62), '3', 1, 0, c, a * 1.25); glyph(q(1.62), '4', -1, 0, c, a * 1.25);
  }
}
function glyph(f, g, y, dx, c, k) { const s = cell(g); quads.q(on(f, y, dx), [f.T[0] * s, 0, f.T[2] * s], [f.U[0] * s, f.U[1] * s, f.U[2] * s], c, k, 2, gi(g)); }

let CAMR = null;
const paperAt = pchip([0, 19, 26, 52, 60, 92, 178, 192], [0, 0, 1, 1, 2, 2, 3, 3]);
const PAPERS = ['#E3E6E4', '#D5DFE1', '#E2D9D9', '#E6E6E2'].map(lin), WALLS = ['#EBEDEB', '#DFE7E9', '#EBE3E3', '#EDEDE9'].map(lin);
const pick = (a, x) => { const i = Math.min(a.length - 2, Math.floor(x)); return mixv(a[i], a[i + 1], x - i); };
function drawFrame(t) {
  const r0 = restAt(t);
  const night = isNight(t), P = night ? NIGHT : DAY; lines.reset(); silks.reset(); quads.reset(); CAMR = cam(t);
  buildRibbon(0, t, P, night); buildRibbon(1, t, P, night);
  const a = xz3(0, t), b = xz3(1, t), la = loud(0, t), lb = loud(1, t), rest = isRest(t), x = paperAt(t);
  const day = smooth(pr(t, T.day - 0.02, T.day + 1.6)), end = smooth(pr(t, 190.6, 191.8));
  return {
    cam: CAMR, night: night ? 1 : 0, fl: t >= bar(75) ? 0 : rest ? 0.22 + 0.78 * Math.exp(-(t - r0) * 1.6) : 1, lines, silk: silks, quads, floor: floorTrack(night), mirror: night ? 0.3 : 0.05,
    post: {
      wall: night ? lin('#0B1022').map((v) => v * (rest ? 0.45 : 1)) : pick(WALLS, x), floorc: night ? lin('#0D1428').map((v) => v * (rest ? 0.45 : 1)) : pick(PAPERS, x),
      glowA: lin('#FFC98A').map((v) => v * 0.11), glowB: lin('#FF5A52').map((v) => v * 0.11), la: [a[0], 0, a[2], night ? 0.15 + la : 0], lb: [b[0], 0, b[2], night ? 0.15 + lb : 0],
      win: night ? 0 : 1, winx: t * 0.035, bloom: night ? 0.9 : 0.5, gain: 1, dark: end, flash: t > T.day - 0.02 && t < 182 ? 0.16 * (1 - day) : 0,
    },
  };
}
