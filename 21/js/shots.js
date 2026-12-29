'use strict';
/* ============================================================
   SHOTS: where the viewer stands. Every cut falls on a bar line of the recording.
   ============================================================ */
const bar = (n) => BARS[n + 2]; // bar 0 starts at 5.5 s
function camera(p, look, o = {}) {
  const f = norm(sub(look, p)), up0 = o.up || [0, 1, 0]; let r = norm(cross(f, up0)), u = cross(r, f);
  if (o.roll) { const c = Math.cos(o.roll), s = Math.sin(o.roll), r1 = add(r.map((v) => v * c), u, s); u = add(u.map((v) => v * c), r, -s); r = r1; }
  return { p, r, u, f, foc: o.foc || 2, ap: o.ap ?? 0.03, zf: Math.max(0.6, o.focus ? dot(sub(o.focus, p), f) : len(sub(look, p))) };
}
const spin = (v, a) => { const c = Math.cos(a), s = Math.sin(a); return [v[0] * c + v[2] * s, v[1], -v[0] * s + v[2] * c]; };
// beside a partner, on the side where the music reads left to right. az turns towards the front (+) or the back (-)
function beside(k, t, { d = 5, h = 0.6, az = 0, lead = -0.8, y = 0, ...o } = {}) {
  const w = where(k, t), look = add(add(w.p, w.T, lead), [0, 1, 0], y), dir = spin(w.N, az), focus = xz3(k, t - 0.25);
  return { ...camera(add(add(look, dir, d), [0, 1, 0], h), look, { focus, ...o }), solo: k };
}
const xz3 = (k, t) => { const q = clamp(t, -2.9, T.end), [x, z] = xz(k, PATH[k].S(q)); return [x, LIFT[k](q), z]; };
const both = (t) => { const a = where(0, t).p, b = where(1, t).p; return a.map((v, i) => (v + b[i]) / 2); };
function orbit(t, { r = 9, h = 4, a = 0, w = 0.04, t0 = 0, look = [0, 0.8, 0], ...o }) { const q = a + w * (t - t0); return camera([look[0] + r * Math.sin(q), h, look[2] + r * Math.cos(q)], look, o); }
const above = (t, { h = 17, a = 0, w = 0.02, t0 = 0, x = 0, z = 0, ...o }) => camera([x, h, z + 0.01], [x, 0, z], { up: [Math.sin(a + w * (t - t0)), 0, -Math.cos(a + w * (t - t0))], ap: 0.01, ...o });

const SHOTS = [
  // the page: two staves, one above the other
  [0, (t) => { const u = smoother(t / 5.5), x = lerp(-9.6, -7.0, u); return camera([x, 2.3, lerp(12.2, 11.4, u)], [x, 2.3, 3.4], { foc: 2, ap: 0.01 }); }],
  [bar(0), (t) => { const w = where(0, t, 1.8, 0.2), u = pr(t, bar(0), bar(4)), look = add([w.p[0], 1.2, w.p[2]], w.T, -1.6); return camera(add(add(look, spin([0, 0, 1], lerp(-0.55, 0.15, smooth(u))), 6.4), [0, 1, 0], 0.5), look, { ap: 0.05, focus: xz3(0, t - 0.3) }); }],
  [bar(4), (t) => { const u = pr(t, bar(4), bar(6)), m = both(t); return camera([lerp(-1, 1, u), lerp(3.2, 4.4, u), lerp(10.6, 12, u)], [m[0] * 0.5, 0.9, m[2] * 0.4], { ap: 0.03, foc: 1.9 }); }],
  // Z
  [bar(6), (t) => orbit(t, { r: 11.5, h: 8.6, a: -0.25, w: 0.025, t0: bar(6), look: [0, 0, 0.6], foc: 1.75, ap: 0.02 })],
  [bar(9), (t) => beside(0, t, { d: 4.6, h: 0.35, az: 0.3, lead: -1.1, y: 0.25, ap: 0.06 })],
  [bar(12), (t) => beside(1, t, { d: 4.6, h: 0.9, az: -0.35, lead: -0.9, y: -0.2, ap: 0.06 })],
  [bar(14), (t) => orbit(t, { r: 8.4, h: 1.0, a: 0.7, w: -0.05, t0: bar(14), look: [0, 1.4, 0], foc: 1.8, ap: 0.05 })],
  [bar(17), (t) => above(t, { h: 15.5, a: -0.15, w: 0.02, t0: bar(17), foc: 1.9 })],
  // right hands
  [bar(20), (t) => beside(0, t, { d: 5.2, h: 0.7, az: 0.55, lead: -1.2, y: 0.25, ap: 0.06 })],
  [bar(23), (t) => orbit(t, { r: 8.2, h: 4.4, a: 0.2, w: -0.07, t0: bar(23), look: [0, 0.9, 0], foc: 1.8, ap: 0.04 })],
  [bar(27), (t) => beside(1, t, { d: 4.4, h: 0.5, az: 0.35, lead: -0.9, y: -0.15, ap: 0.07 })],
  [bar(30), (t) => orbit(t, { r: 7.4, h: 9.6, a: -0.4, w: 0.06, t0: bar(30), look: [0, 0.6, 0], foc: 1.95, ap: 0.03 })],
  [bar(33), (t) => beside(0, t, { d: 4.8, h: -0.2, az: 0.25, lead: -1.1, y: 0.55, ap: 0.07 })],
  // lights out
  [T.out - 0.03, (t) => { const w = where(1, t, 1.6, 0.6); return beside(1, t, { d: 5.4, h: 0.5, az: -0.2, lead: -1.2, ap: 0.05, y: 0 }); }],
  [bar(40), (t) => { const m = both(t); return orbit(t, { r: 10.6, h: 3, a: 0.5, w: 0.03, t0: bar(40), look: [0, 1, 0], foc: 1.8, ap: 0.03 }); }],
  // left hands
  [bar(42), (t) => orbit(t, { r: 11, h: 4.4, a: -0.9, w: 0.05, t0: bar(42), look: [0, 1.0, 0], foc: 1.8, ap: 0.04 })],
  [bar(45), (t) => beside(0, t, { d: 4.8, h: 0.6, az: 0.3, lead: -1.1, y: 0.2, ap: 0.07 })],
  [bar(48), (t) => orbit(t, { r: 10.5, h: 6.4, a: -0.3, w: 0.03, t0: bar(48), look: [0, 0.2, 0.4], foc: 1.8, ap: 0.03 })],
  [bar(51), (t) => beside(1, t, { d: 4.6, h: 0.3, az: 0.3, lead: -1.0, y: 0.05, ap: 0.07 })],
  // both hands
  [bar(54), (t) => orbit(t, { r: 10.2, h: 4.6, a: 0.1, w: -0.06, t0: bar(54), look: [0, 0.8, 0], foc: 1.8, ap: 0.04 })],
  [bar(57), (t) => beside(0, t, { d: 4.6, h: 0.5, az: 0.3, lead: -1.1, y: 0.25, ap: 0.07 })],
  [bar(59), (t) => orbit(t, { r: 6.4, h: 12.2, a: 0.2, w: 0.05, t0: bar(59), look: [0, 0.4, 0], foc: 1.95, ap: 0.03 })],
  [bar(62), (t) => beside(1, t, { d: 4.4, h: 0.6, az: 0.3, lead: -1.0, y: 0, ap: 0.07 })],
  [bar(64), (t) => orbit(t, { r: 9.4, h: 2.8, a: 0.9, w: -0.06, t0: bar(64), look: [0, 1.3, 0], foc: 1.7, ap: 0.05 })],
  [bar(66), (t) => orbit(t, { r: 11.5, h: 7.2, a: 0.4, w: 0.04, t0: bar(66), look: [0, 0.3, 0], foc: 1.8, ap: 0.03 })],
  // breath
  [T.rest - 0.03, (t) => beside(1, t, { d: 5.6, h: 0.5, az: 0.1, lead: -1.2, ap: 0.05 })],
  [bar(71), (t) => beside(0, t, { d: 5.6, h: 0.4, az: 0.1, lead: -1.2, y: 0.2, ap: 0.05 })],
  // daylight: the whole dance on the floor, then back to one page
  [T.day - 0.02, (t) => above(t, { h: 19.5, a: 0, w: 0.012, t0: T.day, foc: 1.9 })],
  [bar(75), (t) => { const u = smoother(pr(t, bar(75), 189.6)), x = lerp(-3.4, 1.8, u); return camera([x, 1.9, lerp(15.0, 17.4, u)], [x, 1.9, 7.5], { foc: 2, ap: 0.012 }); }],
];
const cam = (t) => { let i = SHOTS.length - 1; while (i > 0 && t < SHOTS[i][0]) i--; return SHOTS[i][1](t); };
