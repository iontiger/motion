'use strict';
/* ============================================================
   SCENES: eight lights perform, the words stay small.
   A scene draws its words on the type layer (g) and returns the lights: { tubes, cam, a, c, fx, hud }.
   q: t, B beat, l beats into the shot, L line, o options, k kick 0..1, s snare/clap 0..1, br break, dark 0..1 inside a break
   ============================================================ */
const T8 = (fn) => Array.from({ length: 8 }, (_, i) => fn(i, i - 3.5));
const tube = (a, b, c = C.white, i = 0.5, r = 0.022, keep = 0) => ({ a, b, c, i, r, keep });
const at = (b, B, d = 0.7) => outExpo((B - b) / d);          // 0 -> 1 from beat b, fast then still
const beatsOf = (L, w, k = 0) => L.syl.find((s) => s.w === w && s.k === k).b;
// The lights go out at beat b, but a word that was sung just before it glows on for a moment, so that it can be read.
const afterglow = (B, b, draw, len = 0.3) => { const a = 1 - smooth(pr(B, b, b + len)); if (B < b || a <= 0) return; g.save(); g.globalAlpha = a; draw(); g.restore(); };
const BLACK = { bg0: [0.002, 0.002, 0.003], bg1: [0.001, 0.001, 0.002] };
const TWO = (top, low, k0 = 1, k1 = 1) => ({ bg0: mul(rgb(top), k0), bg1: mul(rgb(low), k1) });
const WHITE = { key: 1, core: 0, gloss: 0, bg0: [1.22, 1.22, 1.23], bg1: [1.08, 1.08, 1.1] }, FILMW = { vig: 0.1, halo: 0, expo: 1.5, shade: 0, grain: 0.04 };

/* ---------------- flat screen space: lights placed in pixels ---------------- */
const SC = { pos: [0, 0, 0], foc: 1.9 }, sc = (x, y, z = 10) => unproj(x, y, z, SC);

/* ---------------- formations: eight lines around (0, 0) ---------------- */
const F = {
  turn: (a, h = 1.25, sp = 1.75) => T8((i, u) => { const r = Array.isArray(a) ? a[i] : a, s = Math.sin(r) * h, c = Math.cos(r) * h; return [[u * sp - s, -c, 0], [u * sp + s, c, 0]]; }),
  oct: (R = 2.5, rot = 0, gap = 0.05) => T8((i) => { const p = (k) => [Math.sin(k) * R, Math.cos(k) * R, 0], a = ((i - 0.5) / 8) * TAU + rot, b = ((i + 0.5) / 8) * TAU + rot; return [mix3(p(a), p(b), gap), mix3(p(b), p(a), gap)]; }),
  star: (r0 = 0.7, R = 2.9, rot = 0) => T8((i) => { const a = (i / 8) * TAU + rot; return [[Math.sin(a) * r0, Math.cos(a) * r0, 0], [Math.sin(a) * R, Math.cos(a) * R, 0]]; }),
  eight: (w = 1.05, h = 1.3) => { const k = 0.06, S = (y) => [[[-w, y - h + k, 0], [-w, y - k, 0]], [[-w + k, y, 0], [w - k, y, 0]], [[w, y - k, 0], [w, y - h + k, 0]], [[w - k, y - h, 0], [-w + k, y - h, 0]]]; return [...S(h + 0.06), ...S(-0.06)]; },
  chev: (v = 0, w = 2.5, sp = 1.35) => T8((i) => { const j = i >> 1, y = mod(j * sp + v * sp, 4 * sp) - 2 * sp, m = i % 2 ? 1 : -1; return [[0.03 * m, y + 0.75, 0], [w * m, y - 0.75, 0]]; }),
  // two groups of four that leave the middle free for the words; lean > 0 opens outwards
  gate: (lean = 0, h = 5.8, x0 = 4.2, sp = 1.7) => T8((i, u) => { const m = Math.sign(u), x = m * (x0 + (Math.abs(u) - 0.5) * sp), a = lean * m; return [[x, -2.7, 0], [x + Math.sin(a) * h, -2.7 + Math.cos(a) * h, 0]]; }),
};
const lights = (P, [x, y, z], c, i, r = 0.024) => P.map(([a, b], k) => tube([a[0] + x, a[1] + y, a[2] + z], [b[0] + x, b[1] + y, b[2] + z], typeof c === 'function' ? c(k) : c, typeof i === 'function' ? i(k) : i, r));
// a light that starts like an old fluorescent lamp
const flicker = (d) => (d < 0 ? 0 : d < 0.04 ? 0.9 : d < 0.08 ? 0.06 : d < 0.13 ? 0.7 : d < 0.19 ? 0.14 : 0.55 + 0.45 * outCubic((d - 0.19) / 0.3));
// how bright light i is: a floor, the kick, and a chase that hands the light on at every accent
const pulse = (q, i, lo = 0.3, k = 0.42, ch = 0.35) => { const a = accents(q.B, q.b0); return lo + k * q.k + ch * ((i * 3 + a.n) % 8 < 3 ? Math.exp(-a.d * 2.6) : 0); };
const box = (z, w, h, c, i, y = 0.05, r = 0.02) => [tube([-w, y, z], [-w, h, z], c, i, r), tube([-w, h, z], [w, h, z], c, i, r), tube([w, h, z], [w, y, z], c, i, r)];

/* ---------------- extra soft lights (bokeh, gaps of light), added before the film ---------------- */
const fxc = document.createElement('canvas'); fxc.width = 960; fxc.height = 540; const fx = fxc.getContext('2d', { alpha: false });
const fxClear = () => { fx.globalCompositeOperation = 'source-over'; fx.globalAlpha = 1; fx.fillStyle = '#000'; fx.fillRect(0, 0, 960, 540); fx.globalCompositeOperation = 'lighter'; };
const _bk = new Map();
function bokeh(x, y, r, col, a) { // a defocused lamp: flat disc, slightly brighter rim
  let s = _bk.get(col); if (!s) { s = document.createElement('canvas'); s.width = s.height = 128; const c = s.getContext('2d'), G = c.createRadialGradient(64, 64, 0, 64, 64, 62), h = (k) => col + Math.round(k * 255).toString(16).padStart(2, '0'); G.addColorStop(0, h(0.62)); G.addColorStop(0.8, h(0.72)); G.addColorStop(0.93, h(0.95)); G.addColorStop(1, h(0)); c.fillStyle = G; c.fillRect(0, 0, 128, 128); _bk.set(col, s); }
  fx.globalAlpha = clamp(a); fx.drawImage(s, (x - r) / 2, (y - r) / 2, r, r);
}
function gap(x0, x1, soft = 40, a = 1) { // an upright gap of light
  const G = fx.createLinearGradient((x0 - soft) / 2, 0, (x1 + soft) / 2, 0), w = x1 - x0 + 2 * soft, k = soft / w; G.addColorStop(0, 'rgba(255,255,255,0)'); G.addColorStop(clamp(k), '#fff'); G.addColorStop(clamp(1 - k), '#fff'); G.addColorStop(1, 'rgba(255,255,255,0)');
  fx.globalAlpha = a; fx.fillStyle = G; fx.fillRect((x0 - soft) / 2, 0, w / 2, 540);
}

/* ============================================================ INTRO, VERSE 1 */
function intro(q) { // eight lamps start one by one, each with its letter; then the letters close up and the arrow leaves upwards
  const { B, t } = q, on = [0, 2, 4, 6, 8, 10, 11, 12], join = inOut(pr(B, 12.8, 14.6)), cam = { pos: [0, 1.5, lerp(-9.1, -7.9, smooth(B / 16))], pitch: 0.02 }, roll = pr(B, 14, 16);
  const slot = wide('OCTET UP', CX, 868, { em: 58, w: 1, h: 0.25, tr: 0.1, a: 0 }).filter((_, i) => i !== 5);
  T8((i, u) => {
    const d = t - timeOf(on[i]); if (d < 0) return; const e = outExpo(d / 1.1), x0 = proj([u * 1.12, 0, 4], cam)[0], x = i < 7 ? lerp(x0, slot[i], join) : x0, y = 868 - (i === 7 ? 260 * inCubic(pr(B, 12.6, 14.4)) : 0), a = smooth(d / 0.2) * (i === 7 ? 1 - pr(B, 13.4, 14.4) : 1);
    if (i < 7) wide('OCTETUP'[i], x, y, { em: lerp(46, 58, join), w: e, h: 0.25, b: 16 * (1 - e), a }); else put('↑', 'P', 38, x, y + 2, { w: 300, a, b: 16 * (1 - e) });
  });
  return { cam, tubes: T8((i, u) => tube([u * 1.12, 0.25, 4], [u * 1.12, 4.3, 4], C.candle, flicker(t - timeOf(on[i])) * (0.3 + 0.16 * q.k + 0.1 * Math.exp(-Math.max(0, B - on[i]) * 1.4) + roll * roll * (0.15 + 0.5 * (mod(Math.floor(B * 4) * 3 - i, 8) < 3))), 0.018)), a: { ...BLACK, gloss: 0.9 }, hud: { sec: '2026.12.31' } };
}
function calendar(q) { // 달력 한 장 넘기는 소리: one page of light turns in the silence; its sound spreads as frames
  const { t, B, L } = q, w = 1.2, h = 2.9, y1 = 3.75, x0 = -2.9, z = 3.6, th = 2.75 * inOut(pr(B, 18.1, 19.95)), cam = { pos: [0, 1.75, lerp(-7.3, -6.6, q.l / 6.6)], yaw: lerp(-0.05, 0.02, q.l / 6.6), pitch: 0.03 };
  const fr = (k, c, i, keep) => { const X = w * k, H0 = y1 - h / 2 - (h / 2) * k, H1 = y1 - h / 2 + (h / 2) * k; return [[[x0 - X, H1, z], [x0 + X, H1, z]], [[x0 + X, H1, z], [x0 + X, H0, z]], [[x0 + X, H0, z], [x0 - X, H0, z]], [[x0 - X, H0, z], [x0 - X, H1, z]]].map(([a, b]) => tube(a, b, c, i, 0.018, keep)); };
  const by = y1 - h * Math.cos(th), bz = z - h * Math.sin(th), pg = [[[x0 - w, y1, z], [x0 - w, by, bz]], [[x0 - w, by, bz], [x0 + w, by, bz]], [[x0 + w, by, bz], [x0 + w, y1, z]], [[x0 - w, y1, z], [x0 + w, y1, z]]].map(([a, b]) => tube(a, b, C.moon, 0.42 * (1 - smooth((th - 2.1) / 0.6)), 0.018, 1));
  const tubes = [...fr(1, C.moon, pulse(q, 0, 0.3, 0.3, 0.1) * at(16, B, 0.3), 0.18), ...(th < 2.7 ? pg : [])];
  if (B >= 20) for (const b of [20, 20.75, 21.5, 22.25]) { const d = B - b; if (d >= 0 && d < 1.3) tubes.push(...fr(1 + 1.1 * outCubic(d / 1.3), C.moon, 0.34 * Math.pow(1 - d / 1.3, 2))); }
  const m = proj([x0, y1 - h / 2, z], cam), month = (s, a, b) => wide(s, m[0], m[1] + 27, { em: 78, w: 0.55, h: 0.12, a, b }); month('12', 1 - smooth(th / 0.5), 14 * smooth(th / 0.5)); month('1', smooth((th - 1.1) / 0.8), 16 * (1 - smooth((th - 1.1) / 0.8)));
  sing(t, [row(L, 0, 3, 1040, 500, 88), row(L, 3, 5, 1040, 612, 88)], LOOK.focus()); return { cam, tubes, a: { ...BLACK, gloss: 0.9, bg0: [0.004, 0.006, 0.014] }, c: {} };
}
function bowl(q) { // 식탁 위 따뜻한 떡국 한 그릇: a warm ring on a dark table
  const { t, B, L } = q, N = 36, p = (k) => { const a = (k / N) * TAU - 1.2; return [-2.75 + Math.cos(a) * 2.05, 0.32, 3.4 + Math.sin(a) * 2.05]; }, a = accents(B, 24), lit = pr(B, 24, 25.1) * (N + 2), cam = { pos: [lerp(0.25, -0.1, q.l / 9.4), 2.5, -6], pitch: -0.12 };
  const tubes = B < 24 ? [tube([-9, 0.05, 5], [9, 0.05, 5], C.amber, 0.13 * smooth(q.l / 0.6), 0.012, 1)] : Array.from({ length: N }, (_, i) => tube(p(i), p(i + 1), C.amber, clamp(lit - i) * (0.07 + 0.067 * q.k + (B > 28 ? 0.133 * (mod(i - a.v * 7.2, 36) < 12 ? 1 : 0) * Math.exp(-a.d * 1.2) : 0)), 0.02, 0.22));
  sing(t, [row(L, 0, 2, 1040, 474, 88), row(L, 2, 6, 1040, 586, 88)], LOOK.focus()); return { cam, tubes, a: { gloss: 1.3, rough: 0.35, haze: 1.6, bg0: [0.007, 0.0035, 0.002], bg1: [0.004, 0.002, 0.001] } };
}
function heavy(q) { // 지난날의 무거운 마음도: lights come down beside the words, one on top of the other, and stay
  const { t, B, L } = q, when = [32, 32.75, 33.5, 34.25, 36, 36.75, 37.5, 38.2], cam = { pos: [0, 1.7, lerp(-7.2, -6.8, q.l / 6.6)], pitch: 0.05 };
  const tubes = T8((i) => { const p = pr(B, when[i] - 0.55, when[i]), y = lerp(6.6, 0.18 + i * 0.17, p * p), d = B - when[i]; return tube([-2.9, y, 4], [5.9, y, 4], C.indigo, p <= 0 ? 0 : 0.3 + (d > 0 ? 0.6 * Math.exp(-d * 2.4) : 0) + 0.12 * q.k, 0.024, i === 3 ? 0.35 : 0.1); });
  const f = LOOK.focus(); sing(t, [row(L, 0, 2, 72, 452, 88), row(L, 2, 3, 72, 564, 88)], (d, c) => { const v = f(d, c); if (v && c.f === 'N') v.w = lerp(200, 600, smooth(d / 1.3)); return v; });
  return { cam, tubes, a: { gloss: 1.2, rough: 0.4, bg0: [0.003, 0.004, 0.013], bg1: [0.002, 0.002, 0.006] } };
}
function shore(q) { // 오늘만큼은 잠시 내려놔: one horizon; what is put down sinks below it, the drums are waves
  const { t, B, L } = q, sink = inOut(pr(B, 43.6, 46)), tubes = [tube([-16, 0.16, 6.4], [16, 0.16, 6.4], C.indigo, 0.5 + 0.35 * q.k, 0.018)], cam = { pos: [0, 1.5, lerp(-7, -6.2, q.l / 7.7)] };
  for (let n = 0; n < 60; n++) { const b = q.b0 - 4.6 + Math.floor(n / 5) * 4 + GROOVE[n % 5], d = B - b; if (d < 0 || d > 5 || (n % 5) % 2) continue; const z = 6 - 11 * Math.pow(d / 5, 1.3); if (z > -5) tubes.push(tube([-16, 0.02, z], [16, 0.02, z], C.indigo, 0.17 * Math.pow(1 - d / 5, 1.5) * smooth(d / 0.5), 0.01)); }
  const f = LOOK.focus(), A = row(L, 0, 2, 72, 560, 88), Z = row(L, 2, 3, 1848, 560, 88, { al: 'r' }); sing(t, [A], f); sing(t, [Z], (d, c) => { const v = f(d, c); if (v) { v.dy = 200 * sink; v.w = lerp(500, 260, sink); v.a *= 1 - 0.35 * sink; } return v; });
  return { cam, tubes, a: { gloss: 1.2, rough: 0.5, haze: 1.4, bg0: [0.003, 0.004, 0.013], bg1: [0.002, 0.002, 0.005] } };
}
function domino(q) { // 넘어져도 괜찮아, 다시 서면 돼
  const { t, B, L } = q, h = 3.3, cam = { pos: [0.2, 1.5, -7], pitch: 0.055, yaw: lerp(0.03, -0.03, q.l / 8) };
  const tubes = T8((i) => { const x = -7.4 + i * 1.02, f = pr(B, 46.5 + i * 0.2, 47.5 + i * 0.2), an = 1.4 * Math.pow(f, 2.4) * (1 - inOut(pr(B, 50.35 + i * 0.2, 51.5 + i * 0.2))); return tube([x, 0.05, 4], [x + Math.sin(an) * h, 0.05 + Math.cos(an) * h, 4], C.ice, 0.2 + 0.24 * (1 - an / 1.4) + (B > 52 ? 0.5 * pulse(q, i, 0, 0.5, 0.6) : 0.15 * q.k), 0.02); });
  sing(t, [row(L, 0, 2, 1180, 372, 88), row(L, 2, 5, 1180, 484, 88)], LOOK.focus()); return { cam, tubes, a: { gloss: 1, bg0: [0.006, 0.009, 0.022], bg1: [0.003, 0.004, 0.009] } };
}
function road(q) { // 느린 걸음도 길을 만들 테니: a slow walk between lamps, the words stand on the way
  const { t, B, L } = q, walk = (b) => -7 + (b - 54.4) * 1.3 + 10 * Math.pow(pr(b, 60.2, 63.8), 3), z0 = walk(B), cam = { pos: [0.25 * Math.sin(B * 0.4), 1.35, z0], yaw: 0.015 * Math.sin(B * 0.5) }, tubes = [], n0 = Math.ceil((z0 + 0.6) / 3.4);
  for (let n = n0; n < n0 + 4; n++) for (const s of [-1, 1]) { const z = n * 3.4, d = z - z0; tubes.push(tube([s * 6, 0.02, z], [s * 6, 4.6, z], C.gold, (0.3 + 0.3 * q.k) * clamp((13.6 - d) / 4) * clamp((d - 0.3) / 1.5), 0.02)); }
  [[0, 2, -1.5], [2, 3, 1.7], [3, 5, -0.9]].forEach(([a, b, x]) => { const s = beatsOf(L, a), end = L.syl.filter((v) => v.w < b).pop().b, p = proj([x, 1.35, walk(end) + 8.2], cam), k = 8.8 / p[2]; if (B < s - 0.2 || p[2] < 5) return; const f = LOOK.focus(); sing(t, [row(L, a, b, p[0], p[1] + 30 * k, 92 * k, { al: 'c' })], (d, c) => { const v = f(d, c); if (v) { v.b = Math.max(v.b, Math.max(0, 7 - p[2]) * 9); v.a *= clamp((p[2] - 5) / 1.9); } return v; }); });
  return { cam, tubes, a: { gloss: 1.1, haze: 1.3, bg0: [0.008, 0.005, 0.016], bg1: [0.012, 0.005, 0.004] }, c: { expo: 1 + 5 * Math.pow(pr(B, 61.5, 63.8), 4), wash: mul(C.gold, 4 * Math.pow(pr(B, 62.6, 63.8), 6)) } };
}

/* ============================================================ CHORUS */
function hook(q) { // 해피 뉴 이어: three words, three pictures
  const { t, B, L, o } = q, w = [0, 1, 2].map((i) => beatsOf(L, i)), k = B < w[1] - 0.02 ? 0 : B < w[2] - 0.02 ? 1 : 2, lean = [0, 0.36, -0.2], a = k ? lerp(lean[k - 1], lean[k], at(w[k], B, 0.45)) : lean[0];
  sing(t, [row(L, 0, 3, CX, 586, 120, { al: 'c' })], LOOK.carry(340, 760, 0.7), { col: o.col });
  return { cam: { pos: [0, 1.5, -7.4 + 0.12 * q.l], pitch: 0.07 }, tubes: lights(F.gate(a, 5.8, 4.9), [0, 2.75, 5.2], o.c || C.red, () => 0.32 + 0.5 * q.k + 0.35 * Math.exp(-(B - w[k]) * 2.4), 0.03), a: { gloss: 1.2, rough: 0.35, soft: 0.07, haze: 1.3, bg0: [0.04, 0.002, 0.002], bg1: [0.012, 0, 0.001], ...o.a }, c: { ...o.k }, hud: { col: o.col } };
}
function lookUp(q) { // 고개 들어 봐: everything goes out; one line climbs, the words climb with it
  const { t, B, L } = q, S = L.syl.filter((s) => s.w >= 3), w = [3, 4, 5].map((i) => beatsOf(L, i)), Y = [806, 556, 306], y0 = 1180, k = w.reduce((a, b, i) => (B >= b - 0.12 ? lerp(a, Y[i] - 96, outExpo((B - b + 0.12) / 0.55)) : a), y0), lift = 26 * smooth(q.l / 1.7);
  [3, 4, 5].forEach((i, n) => sing(t, [row(L, i, i + 1, 1004, Y[n] + lift, 88, { f: 'N' })], LOOK.focus(300, 16, 0.6)));
  afterglow(B, q.b0, () => sing(t, [row(L, 0, 3, CX, 586, 120, { al: 'c' })], LOOK.carry(340, 760, 0)));
  return { cam: SC, tubes: [tube(sc(960, 1300), sc(960, k + lift), C.candle, 0.42, 0.011, 1)], a: { ...BLACK, soft: 0.03, haze: 0.6 }, c: { halo: 0.4 }, hud: { still: 1 } };
}
function near(q) { // 네가 바라던 날이 가까워져: the lights come closer, the letters close up
  const { t, B, L, o } = q, a = accents(B, q.b0), last = L.words.length - 1, w = beatsOf(L, last), go = 1 + (o.wide || 1.45) * (1 - inOut(pr(B, w - 0.05, w + 1.35))), tubes = T8((i) => { const j = i >> 1, s = i % 2 ? 1 : -1, z = -1.5 + mod(j * 4 - a.v * 2, 16), f = clamp((14.5 - z) / 5) * clamp((z + 1.5) / 1.4); return tube([s * 6.2, 0, z], [s * 6.2, 5.6, z], o.c || C.white, (0.34 + 0.5 * q.k) * f, 0.034); });
  sing(t, [row(L, 0, last, CX, 508, 96, { al: 'c' })], LOOK.carry(360, 720, 0.5)); const R = row(L, last, last + 1, CX, 622, 96, { al: 'c' }); for (const c of R) c.x = CX + (c.x - CX) * go; sing(t, [R], LOOK.carry(500, 720, 0.5));
  return { cam: { pos: [0, 1.5, -7], pitch: 0.06 }, tubes, a: { gloss: 0.9, rough: 0.35, haze: 0.8, ...TWO('#FF2A14', '#C4100A', 1.05, 0.75), ...o.a }, c: { shade: 0.15, vig: 0.4, ...o.k } };
}
function bars(q) { // 좌절하지 마 / 끝난 게 아냐: ink on paper, red bars that keep their ground
  const { t, B, L, o } = q, a = accents(B, q.b0), SP = [0.6, 0.36, 0.74, 0.46, 0.66, 0.3], s = lerp(SP[mod(a.n - 1, 6)], SP[mod(a.n, 6)], a.v - a.n), x0 = 5.0, R = [row(L, 0, o.cut || 2, 72, 520, 108), row(L, o.cut || 2, 9, 72, 650, 108)];
  for (const r of R) band(r, () => sing(t, [r], LOOK.lift(620, 0.55), { col: INK }));
  return { cam: { pos: [0, 1.6, -7], pitch: 0.06 }, tubes: T8((i, u) => tube([x0 + u * s, -8, 4], [x0 + u * s, 12, 4], o.c || C.red, (0.8 + 0.5 * q.k) * at(q.b0 + i * 0.06, B, 0.4), 0.05)), a: { ...WHITE, core: 1, haze: 0.4, bg0: [1.25, 1.24, 1.21], bg1: [1.04, 1.02, 0.99], ...o.a }, c: { ...FILMW, expo: 1.6, ...o.k }, hud: { col: INK } };
}
function glass(q) { // 반드시 좋은 일이 찾아올 거야: something bright behind reeded glass; the pane slides away from the words
  const { t, B, L, o } = q, sl = inOut(pr(B, q.b0 + 0.5, q.b0 + 2.3)), m = q.l * 0.32, c = o.cs || [C.red, C.coral, C.purple], x = lerp(0.47, -0.12, sl);
  sing(t, [row(L, 0, 3, 1060, 508, 90), row(L, 3, 9, 1060, 622, 90)], LOOK.focus(o.w || 500, 14, 0.55), { col: o.col });
  return { cam: { pos: [0, 1.8, -7] }, tubes: [tube([-7.4 + m, -2, 5], [-5.4 + m * 1.4, 6, 5], c[0], (2.1 + 0.9 * q.k) * (o.g || 1), 0.5), tube([-4.6 + m * 1.6, -1.4, 5], [-2.9 + m, 1.9, 5], c[1], (1.9 + 0.7 * q.s) * (o.g || 1), 0.4), tube([-2.6 + m, 3.2 - m * 0.4, 5], [-0.6 + m * 1.3, 6.2, 5], c[2], (1.4 + 0.4 * q.k) * (o.g || 1), 0.4), tube([4.6 - m, 5, 6], [8.2 - m, 7.4, 6], c[2], 0.7 * (1 - sl), 0.4)], a: { soft: 0.8, core: 0, haze: 0.9, bg0: [0.008, 0.002, 0.004], bg1: [0.012, 0.002, 0.003], ...o.a }, c: { ribs: 46, bend: 5.5, gx: [x, x + 0.63], disp: 0.0016, grain: 0.06, shade: 0.3, ...o.k }, hud: { col: o.col } };
}
function echo(q) { // 뭐든 뭐든: a list of anything; it turns by one every time the word is sung
  const { t, B, L, o } = q, S = L.syl.filter((s) => s.w < 2 && s.k === 0).map((s) => s.t), p = S.reduce((a, s) => a + outExpo((t - s + 0.03) / 0.5), 0), px = 64, sp = 116, hit = S.reduce((a, s) => (t >= s ? Math.exp(-(t - s) * 5) : a), 0), col = o.col || PAPER, X = o.x || CX;
  if (p > 0) for (let r = -5; r <= 7; r++) { const d = r - p + 1, k = Math.exp(-d * d * 0.55), y = CY + 24 + d * sp; if (Math.abs(d) > 4.2) continue; [...L.words[0]].forEach((ch, i) => put(ch, 'P', px, X + (i - 0.5) * px * 0.83, y, { w: lerp(200, 760, k), a: (0.13 + 0.87 * k) * clamp((4.2 - Math.abs(d)) / 1.4), col })); }
  const y = [CY - 57, CY + 57], w = lerp(150, 330, hit); return { cam: SC, tubes: y.map((v) => tube(sc(X - w, v), sc(X + w, v), o.c || C.red, 0.2 + 0.5 * hit + 0.12 * q.k, 0.012)), a: { haze: 0.9, soft: 0.05, bg0: [0.014, 0.001, 0.002], bg1: [0.014, 0.001, 0.002], ...o.a }, c: { shade: 0.2, ...o.k }, hud: { col: o.col } };
}
function touch(q) { // 네 손에 닿을 거야: a light comes down to every syllable and stops just short of it
  const { t, B, L, o } = q, up = o.up, px = 96, y = up ? 520 : 640, R = row(L, 2, 9, CX, y, px, { al: 'c' }), col = o.col || PAPER, tubes = R.map((c) => { const d = t - c.s.t, e = outExpo((d + 0.34) / 0.42), y1 = up ? y + 46 : y - px * 0.98; return tube(sc(c.x, up ? 1300 : -220), sc(c.x, lerp(up ? 1180 : -120, y1, e)), o.c || C.white, d < -0.34 ? 0 : 0.2 + 0.18 * q.k + 0.75 * Math.exp(-Math.max(0, d) * 4), 0.014); });
  sing(t, [R], (d) => (d < -0.02 ? { a: 0.12, w: 300 } : { w: lerp(720, 480, smooth((d - 0.1) / 0.5)), hot: 0.8 * Math.exp(-Math.max(0, d) * 6) }), { col }); return { cam: SC, tubes, a: { haze: 0.9, soft: 0.05, bg0: [0.02, 0.002, 0.003], bg1: [0.004, 0.001, 0.001], ...o.a }, c: { shade: 0.2, ...o.k }, hud: { col: o.col } };
}
function door(q) { // 새해의 문을 함께 열어 봐: a closed door, light behind it; it opens on three syllables, in silence
  const { t, B, L, o } = q, still = B >= q.brk[0], n = L.words.length, open = L.syl.filter((s) => s.w >= n - 2), G = [0, 0.13, 0.3, 0.56]; let w = 0;
  if (o.gap) open.forEach((s, i) => { w = lerp(w, G[Math.min(3, i + 1)], outExpo((t - s.t + 0.02) / 0.5)); });
  const T = L.syl.filter((s) => s.w < n - 2), left = row(L, 0, 1, CX - 210, 560, 88, { al: 'r' }), right = row(L, 1, 2, CX + 210, 560, 88), f = LOOK.focus(), late = right[0].s.b > q.brk[0] - 1; // 꼭 is sung right before the lights go: it comes at once and stays past the cut
  g.save(); g.globalAlpha = 1 - smooth(pr(B, q.brk[0] - 0.45, q.brk[0] - 0.1)); sing(t, late ? [left] : [left, right], f, {}); g.restore();
  if (late && B < q.brk[0]) sing(t, [right], LOOK.focus(620, 10, 0.25), {}); else if (late) afterglow(B, q.brk[0], () => sing(t, [right], LOOK.focus(620, 10, 0.25), {}));
  const k = accents(B, q.b0), c = o.c || C.white, glow = still ? 0.55 : 0.22 + 0.5 * Math.exp(-k.d * 2.2), W2 = w * 960; if (n > 3 && still) { const H2 = [...L.words[2]]; row(L, 2, 3, CX, 560, 88, { f: 'N' }).forEach((s, i) => { s.x = CX + (i ? 1 : -1) * (120 + W2); const v = LOOK.focus(300, 14)(t - s.s.t, s); if (v) put(s.s.c, 'N', 88, s.x, 560, { ...v, col: PAPER }); }); }
  fxClear(); if (w > 0.002) gap(CX - W2, CX + W2, 26 + 60 * w); if (w > 0.02) open.forEach((s, i) => { const v = LOOK.focus(400, 10, 0.4)(t - s.t, { f: 'N' }); if (v) put(s.c, 'N', 104, CX, CY + 38 + (i - 1) * 150, { ...v, w: 400, col: INK }); });
  const x = 1.7, H1 = 4.6; return { cam: { pos: [0, 1.75, lerp(-7.4, -6.4, q.l / 8)], pitch: 0.055 }, fx: fxc, fxg: 5, tubes: [...(still ? [] : box(4, x, H1, c, 0.16 + 0.22 * q.k)), ...(w > 0.01 ? [] : [tube([0, 0.02, 4], [0, still ? 9 : H1, 4], c, glow, 0.016 + 0.03 * glow, 1)])], a: { gloss: 1.2, haze: 1.2, ...BLACK, ...(o.a ? { bg0: mul(o.a.bg0, 1 - 0.94 * q.dark), bg1: mul(o.a.bg1, 1 - 0.94 * q.dark) } : {}) }, c: { shade: 0, halo: 0.2 * (1 - w), ...o.k }, hud: still ? { still: 1 } : {} };
}

/* ============================================================ LIGHT DANCE */
const STEP = { // v counts the accents of the 3-3-3-3-4 groove: it moves, stops dead, moves
  turn: (v) => F.turn((v * Math.PI) / 4),                                               // all eight turn as one
  canon: (v, B, b0) => F.turn(T8((i) => (accents(B - i * 0.07, b0).v * Math.PI) / 4)),    // the same, one after the other
  up: (v) => F.chev(v * 0.5),
  oct: (v) => F.oct(lerp(2.05, 2.75, 0.5 - 0.5 * Math.cos(v * Math.PI)), (v * Math.PI) / 8),
  star: (v) => F.star(lerp(0.5, 1.5, 0.5 - 0.5 * Math.cos(v * Math.PI)), 3.0, (v * Math.PI) / 8),
  rays: (v) => F.star(3.1 + 0.5 * Math.sin(v * Math.PI * 0.5) ** 2, 14, (v * Math.PI) / 8),
  eight: (v) => { const a = v * Math.PI, c = Math.cos(a), s = Math.sin(a); return F.eight().map((l) => l.map(([x, y]) => [x * c, y, x * s])); }, 
};
function dance(q) { // bars: [move, look, words, colour of the words]; the words are the name, or the count 1..8
  const { B, o } = q, n = clamp(Math.floor((B - q.b0) / 4), 0, o.bars.length - 1), b0 = q.b0 + n * 4, [mv, look, say, ink] = o.bars[n], a = accents(B, b0), S = o.looks[look], col = ink || S.col, l = B - b0, flat = S.flat;
  const P = STEP[mv](a.v, B, b0), hit = Math.exp(-a.d * 2.4), eight = Math.floor(l * 2) % 8;
  const e = T8((i) => (mv === 'up' ? Math.pow(Math.sin(Math.PI * clamp((P[i][0][1] + 2.7) / 5.4)), 0.7) : 1) * (0.3 + 0.32 * q.k + 0.6 * hit * ((i * 3 + a.n * 2) % 8 < 4 ? 1 : 0.25)));
  if (say === 'name' || say === 'mid') { const W8 = T8((i) => 0.12 + 0.88 * (i === mod(a.n * 3, 8) ? hit : i === mod(a.n * 3 - 3, 8) && a.n ? 1 - outExpo(a.d / 0.5) : 0)); const mid = say === 'mid'; wide('OCTET UP', CX, mid ? 514 : 902, { em: mid ? 50 : 92, total: mid ? 266 : 590, w: W8, h: 0.3, tr: 0.07, col }); }
  if (say === 'count') T8((i, u) => print(String(i + 1), CX + u * 92, 890, { px: 30, al: 'c', col, a: i === eight ? 1 : 0.22 }));
  return { cam: { pos: [Math.sin(l * 0.12) * (flat ? 0 : 1.2), 2.2 + (flat ? 0.6 : 0), lerp(-7.6, -7.1, l / 4)], yaw: flat ? 0 : -Math.sin(l * 0.12) * 0.1, pitch: flat ? -0.03 : 0.015 }, tubes: lights(P, [0, flat ? 3.1 : 2.75, 4.2], S.c, (i) => e[i], S.r || 0.026), a: { ...BLACK, gloss: flat ? 0 : 1.1, rough: 0.3, haze: 1.1, ...S.a }, c: { ...S.k }, hud: { col: S.col } };
}

/* ============================================================ VERSE 2 */
function paper(q) { // 작은 계획을 종이에 적고: ruled paper, a cursor that writes; in the break only the cursor is lit
  const { t, B, L } = q, off = q.dark, R = [row(L, 0, 2, 420, 500, 84), row(L, 2, 4, 420, 620, 84)], all = R.flat(), col = off > 0.5 ? PAPER : INK; let cur = { x: 420, y: 500 };
  for (const c of all) if (t >= c.s.t - 0.02) { const e = outExpo((t - c.s.t + 0.02) / 0.22), h = c.px * (c.f === 'N' ? 0.46 : 0.42); cur = { x: lerp(c.x - h, c.x + h + 6, e), y: c.y }; }
  sing(t, R, LOOK.plain(420), { col }); const blink = t > L.t1 + 0.5 ? (fract(t * 1.6) < 0.5 ? 1 : 0) : 1; if (off < 0.5) { g.fillStyle = INK; g.globalAlpha = blink; g.fillRect(cur.x, cur.y - 72, 3, 88); g.globalAlpha = 1; }
  const k = 1 - off; return { cam: SC, tubes: [...(off > 0.5 ? [tube(sc(cur.x + 2, cur.y - 76), sc(cur.x + 2, cur.y + 18), C.ice, 0.5 * blink, 0.012, 1)] : T8((i) => tube(sc(-300, 162 + i * 120), sc(2220, 162 + i * 120), C.sky, 0.055, 0.012)))], a: { ...WHITE, key: off > 0.5 ? 0 : 1, core: 1, soft: 0.03, haze: off > 0.5 ? 0.5 : 0.1, bg0: mul(WHITE.bg0, k).map((v) => v + 0.002), bg1: mul(WHITE.bg1, k).map((v) => v + 0.002) }, c: off > 0.5 ? { shade: 0 } : FILMW, hud: { col, still: off > 0.5 }, own: 1 };
}
function list(q) { // 오늘 / 할 일을 / 하나씩 / 해내: a line for every word, drawn one by one
  const { t, B, L } = q, Y = [332, 456, 580, 704], G = [[0, 1], [1, 3], [3, 4], [4, 5]], tubes = [];
  G.forEach(([a, b], i) => { const b0 = beatsOf(L, a), e = at(b0 - 0.05, B, 0.9); if (e <= 0) return; tubes.push(tube(sc(420, Y[i] + 32), sc(lerp(420, 2100, e), Y[i] + 32), C.cobalt, 0.42 + 0.5 * Math.exp(-(B - b0) * 1.8) + 0.12 * q.k, 0.013)); print(String(i + 1), 420, Y[i], { px: 22, a: 0.6 * e, col: INK }); band([{ y: Y[i], px: 76 }], () => sing(t, [row(L, a, b, 500, Y[i], 76)], LOOK.lift(500, 0.5), { col: INK })); });
  return { cam: SC, tubes, a: { ...WHITE, core: 1, soft: 0.04, haze: 0.5 }, c: FILMW, hud: { col: INK } };
}
function far(q) { // 아직 멀어 보여도 괜찮아: a light far away; after the pause it is here
  const { t, B, L } = q, here = B >= 123.25, e = here ? at(123.25, B, 1.6) : 0, cam = { pos: [0, 1.5, -7 + 0.15 * q.l] }, z = here ? lerp(30, 6, e) : 42, tubes = here ? T8((i, u) => tube([(u * 1.5 + Math.sign(u) * 1.7) * lerp(2.4, 1, e), 0.05, z], [(u * 1.5 + Math.sign(u) * 1.7) * lerp(2.4, 1, e), 5.4, z], C.sky, 0.3 + 0.35 * q.k, 0.026)) : [tube([0, 0.9, z], [0, 2.3, z], C.ice, 0.85 + 0.3 * q.k, 0.05, 1)];
  sing(t, [row(L, 0, 3, CX, 474, 54, { al: 'c', f: 'P', tr: 0.03 })], LOOK.focus(400, 8, 0.6), { a: here ? 0 : 1 }); sing(t, [row(L, 3, 4, CX, 586, 96, { al: 'c' })], LOOK.focus(560, 26, 0.7));
  return { cam, tubes, a: { gloss: 1.2, rough: 0.4, haze: 1.2, bg0: [0.002, 0.005, 0.014], bg1: [0.001, 0.003, 0.007] } };
}
function trail(q) { // 너의 노력은 사라지지 않아: a long exposure, nothing that moved is gone
  const { t, B, L } = q, p = q.l / 3.9, open = 62 * outCubic(q.l / 3.2), tubes = []; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const a = -0.5 + p * 0.9 + i * 0.36 - j * 0.09, x = 2.1 + i * 1.6; tubes.push(tube([x - Math.sin(a) * 1.2, 1.9 - Math.cos(a) * 1.2, 5 + i * 0.4], [x + Math.sin(a) * 3.8, 1.9 + Math.cos(a) * 3.8, 5 + i * 0.4], C.teal, (0.36 + 0.4 * q.k) * Math.pow(0.42, j), 0.022)); }
  const R = row(L, 0, 4, 72, 430, 84); for (let j = 6; j >= 1; j--) sing(t - j * 0.05, [R.map((c) => ({ ...c, y: c.y + open * j }))], (d) => (d < -0.01 ? null : { w: 480 - j * 40, a: smooth(d / 0.25) }), { a: 0.5 * Math.pow(0.68, j) }); sing(t, [R], LOOK.focus(560, 10, 0.4));
  return { cam: { pos: [0, 1.7, -7], pitch: 0.05 }, tubes, a: { gloss: 0.9, haze: 1.2, bg0: [0.001, 0.008, 0.01], bg1: [0.001, 0.004, 0.006] }, c: { shade: 0.5 } };
}
function rest(q) { // 잠깐 쉬어도 괜찮아, 다시 가면 돼: the lights sit down and breathe, then stand up and go
  const { t, B, L } = q, tubes = T8((i, u) => { const dn = inOut(pr(B, 128.4 + i * 0.1, 129.8 + i * 0.1)), up = outExpo((B - 132.6 - i * 0.12) / 1.2), h = lerp(4.4, 0.42, dn) + (4.4 - 0.42) * up, br = 0.5 + 0.5 * Math.sin((B - i * 0.35) * 1.4); return tube([u * 1.45, 0.05, 4], [u * 1.45, h * 0.74, 4], C.amber, lerp(0.36, 0.17 + 0.1 * br, dn) * (1 - up) + up * pulse(q, i, 0.24, 0.4, 0.4), 0.022); });
  sing(t, [row(L, 0, 3, CX, 352, 84, { al: 'c' })], LOOK.focus(260, 24, 1), { a: 1 - pr(B, 132.2, 132.7) }); sing(t, [row(L, 3, 6, CX, 352, 84, { al: 'c' })], LOOK.focus(600, 16, 0.5)); return { cam: { pos: [0, 1.6, lerp(-7.6, -6.9, q.l / 8)], pitch: 0.05 }, tubes, a: { gloss: 1.2, haze: 1.3, bg0: [0.01, 0.004, 0.003], bg1: [0.006, 0.002, 0.001] } };
}
function corridor(q) { // 네가 고른 꿈이 널 기다리니: frames of light, one behind the other; then a run through them
  const { t, B, L, o } = q, run = pr(B, 141.4, 143.8), z0 = -4 + (B - 136.4) * 0.9 + 46 * run * run * run, tubes = [], n0 = Math.ceil((z0 + 0.5) / 4), c = C.teal; for (let n = n0; n < n0 + 5; n++) { const z = n * 4, d = z - z0; tubes.push(...box(z, 2.0, 3.8, c, (0.26 + 0.34 * (mod(n, 2) === Math.floor(B) % 2 ? q.k : q.s * 0.6) + 0.3 * run) * clamp((20 - d) / 6) * lerp(clamp((d - 5.05) / 1.2), clamp(d / 1.2), smooth(run * 3)))); }
  const f = LOOK.focus(), out = 1 - pr(B, 141.25, 141.7), s = 500 * run; g.globalAlpha = out; sing(t, [row(L, 0, 3, 72 - s, 560, 86), row(L, 3, 5, 1848 + s, 560, 86, { al: 'r' })], f); g.globalAlpha = 1;
  return { cam: { pos: [0, 1.75, z0], roll: 0.5 * run * run }, tubes: tubes.slice(0, 16), a: { gloss: 1.1, haze: 1.2, soft: 0.045, bg0: [0.001, 0.007, 0.008], bg1: [0.001, 0.004, 0.005] }, c: { expo: 1 + 6 * Math.pow(run, 5), wash: mul(C.teal, 5 * Math.pow(run, 12)) } };
}

/* ============================================================ CHORUS 2 */
function eightLamps(q) { // 해피 | 뉴 이 어 고 개 들 어 봐: the drums stop after the first word; every syllable starts its own lamp, eight in all
  const { t, B, L } = q, S = L.syl.filter((s) => s.w >= 1), cam = { pos: [0, 1.5, -8.2 + 0.1 * q.l], pitch: 0.02 };
  if (B < 144.7) { sing(t, [row(L, 0, 1, CX, 586, 120, { al: 'c' })], LOOK.carry(500, 760, 0.7)); return { cam: { pos: [0, 1.4, -7], pitch: 0.1 }, tubes: lights(F.gate(0), [0, 2.75, 5.2], C.lime, 0.4 + 0.6 * q.k, 0.03), a: { gloss: 1.1, haze: 1.1, ...TWO('#1B2BFF', '#0A12B8', 0.8, 0.5) }, c: { shade: 0.3 } }; }
  afterglow(B, 144.7, () => sing(t, [row(L, 0, 1, CX, 586, 120, { al: 'c' })], LOOK.carry(500, 760, 0)));
  S.forEach((s, i) => { const x = proj([(i - 3.5) * 1.22, 0, 4], cam)[0], v = LOOK.focus(300, 12, 0.5)(t - s.t, { f: 'N' }); if (v) put(s.c, 'N', 62, x, 884, v); });
  return { cam, tubes: T8((i, u) => { const d = t - S[i].t; return tube([u * 1.22, 0.3, 4], [u * 1.22, 4.3, 4], C.ice, d < 0 ? 0 : 0.26 + 0.7 * Math.exp(-d * 5), 0.017, 1); }), a: { ...BLACK, gloss: 0.9 }, hud: { still: 1 } };
}
function rings(q) { // 네가 바라던 날이 가까워져: eight-sided rings come towards us
  const { t, B, L, o } = q, a = accents(B, q.b0), last = L.words.length - 1, w = beatsOf(L, last), go = 1 + 1.45 * (1 - inOut(pr(B, w - 0.05, w + 1.35))), tubes = []; for (let j = 0; j < 2; j++) { const z = 0.4 + mod(j * 5.5 - a.v * 2.2, 11), f = clamp((11.4 - z) / 4) * clamp((z - 0.4) / 1.4); tubes.push(...lights(F.oct(6.9, a.v * 0.13 + j * 0.39, 0.02), [0, 1.8, z], o.c || C.lime, (0.36 + 0.55 * q.k) * f, 0.034)); }
  sing(t, [row(L, 0, last, CX, 508, 96, { al: 'c' })], LOOK.carry(360, 720, 0.5)); const R = row(L, last, last + 1, CX, 622, 96, { al: 'c' }); for (const c of R) c.x = CX + (c.x - CX) * go; sing(t, [R], LOOK.carry(500, 720, 0.5));
  return { cam: { pos: [0, 1.8, -6] }, tubes, a: { haze: 0.9, ...TWO('#2233FF', '#0B17D8', 0.95, 0.7), ...o.a }, c: { shade: 0.2, vig: 0.4, ...o.k } };
}
function strike(q) { // 좌절하지 마 / 끝난 게 아냐: the word 좌절 is crossed out
  const { t, B, L } = q, R = [row(L, 0, 2, 72, 520, 108), row(L, 2, 5, 72, 650, 108)], c0 = R[0][0], c1 = R[0][1], e = at(beatsOf(L, 1) - 0.05, B, 0.7), k = e > 0 ? lerp(1, 0.34, e) : 1, f = LOOK.carry(420, 760, 0); sing(t, R, (d, c) => { const v = f(d, c); if (v && c.s.w === 0 && c.s.k < 2) v.a = k; return v; }, { col: INK });
  if (e > 0) { g.fillStyle = INK; g.fillRect(c0.x - 50, 480, (c1.x - c0.x + 104) * e, 5); } const a = accents(B, q.b0); return { cam: { pos: [0, 1.6, -7], pitch: 0.06 }, tubes: T8((i, u) => { const p = mod(i * 1.05 - a.v * 0.42, 8.4) - 1.4; return tube([3.4, p, 4], [12, p + 1.5, 4], C.cobalt, (1.0 + 0.5 * q.k) * at(q.b0 + i * 0.05, B, 0.4), 0.05); }), a: { ...WHITE, core: 1, haze: 0.25, bg0: mul(C.lime, 1.5), bg1: mul(C.lime, 1.25) }, c: { ...FILMW, expo: 1.35 }, hud: { col: INK } };
}
function gates(q) { // 새해의 문을 함께 열어 봐: gate after gate opens in front of us
  const { t, B, L } = q, run = pr(B, 174.6, 176), a = accents(B, q.b0), z0 = -5 + a.v * 1.5 + 8 * run * run, tubes = [], n0 = Math.ceil((z0 + 0.8) / 4.2); for (let n = n0; n < n0 + 5; n++) { const z = n * 4.2, d = z - z0; tubes.push(...box(z, 4.7, 6.2, n % 2 ? C.lime : C.lilac, (0.34 + 0.45 * q.k) * clamp((17 - d) / 6) * clamp(d / 1.6), 0.02, 0.03)); }
  const f = LOOK.focus(560, 16, 0.5), c = LOOK.carry(420, 740, 0.6), b = beatsOf(L, 2) - 0.1; if (B < b) sing(t, [row(L, 0, 2, CX, 570, 92, { al: 'c' })], f); else sing(t, [row(L, 2, 5, CX, 570, 92, { al: 'c' })], c);
  return { cam: { pos: [0, 1.9, z0] }, tubes: tubes.slice(0, 16), a: { gloss: 1.1, haze: 1.1, ...TWO('#1424D0', '#3A1BB8', 0.55, 0.5) }, c: { shade: 0.45, expo: 1 + 5 * Math.pow(run, 4), wash: mul(C.lilac, 4 * Math.pow(run, 10)) } };
}

/* ============================================================ BRIDGE */
const CROWD = Array.from({ length: 230 }, (_, i) => { // light sticks: the floor in front, the stands behind
  const k = (n) => rnd(i, n), c = ['#FFC98A', '#FFE0B8', '#8FA6FF', '#FFB07A', '#FFD9A0'][Math.floor(k(6) * 5)], p = k(4), on = k(5);
  if (i < 80) return { x: (k(1) - 0.5) * 30, y: -0.6 + 1.6 * k(3), z: 2.5 + 15 * k(2), p, c, on };
  const n = i - 80, tier = n % 6, a = ((Math.floor(n / 6) + 0.5 + (k(1) - 0.5) * 0.9) / 25 - 0.5) * 2.0, R = 21 + 2.7 * tier; return { x: Math.sin(a) * R, y: 1.5 + tier * 2.5 + k(3) * 0.9, z: Math.cos(a) * R - 4, p, c, on };
});
function crowd(B, cam, focusAt, a = 1, on = 1) { // all of them sway together, sharp only at the depth the lens is set to
  fxClear();
  for (const s of CROWD) {
    if (s.on > on) continue; const x = s.x + 0.3 * Math.sin((B - s.p * 0.4) * Math.PI * 0.5), p = proj([x, s.y, s.z], cam); if (p[2] < 1.2 || p[0] < -160 || p[0] > 2080) continue;
    const r = 5 + 330 * Math.abs(1 / p[2] - 1 / focusAt); bokeh(p[0], p[1], r, s.c, a * clamp((on - s.on) * 8 + 0.2) * clamp(11 / r, 0.1, 0.9));
  }
}
function stands(q) { // instrumental, then 오늘의 너를 믿어 줘: a sea of light sticks comes into focus, one light rises in the middle
  const { t, B, L } = q, l = B - 176, cam = { pos: [0, 2.2, lerp(-8.4, -5.8, l / 16.4)], pitch: 0.1 }, one = L ? at(181.6, B, 2) : 0, pt = (y) => unproj(960, y, 10, cam); crowd(B, cam, lerp(3.6, 11.5, smooth(l / 9)), (L ? lerp(1, 0.8, one) : 1) * (0.85 + 0.35 * q.k), 1);
  if (L) sing(t, [row(L, 0, 2, CX, 470, 88, { al: 'c', f: 'N' }), row(L, 2, 4, CX, 586, 88, { al: 'c', f: 'N' })], LOOK.focus(300, 20, 0.9));
  return { cam, tubes: L ? [tube(pt(1300), pt(lerp(1240, 700, one)), C.candle, 0.3 * one, 0.01)] : [], fx: fxc, fxg: 1.7, a: { haze: 0.8, soft: 0.04, bg0: [0.004, 0.006, 0.024], bg1: [0.016, 0.007, 0.006] }, c: { shade: 0.75 } };
}
function spark(q) { // 작은 용기도 충분해: one small light is enough for all the others
  const { t, B, L } = q, full = beatsOf(L, 2), cam = { pos: [0, 1.6, lerp(-7.6, -6.6, q.l / 7.4)], pitch: 0.03 }, tubes = T8((i, u) => { const d = Math.abs(u) - 0.5, me = i === 3, e = me ? at(192.5, B, 0.6) : outExpo((B - full - d * 0.35) / 0.9); return tube([(u + 0.5) * 1.5, 0.05, 4], [(u + 0.5) * 1.5, lerp(me ? 0.5 : 0.05, 3.3, me ? outExpo((B - full) / 0.9) : e), 4], C.gold, me ? 0.42 + 0.2 * q.k : e * (0.3 + 0.35 * q.k), 0.02); });
  sing(t, [row(L, 0, 2, CX, 352, 88, { al: 'c', f: 'N' })], LOOK.focus(300, 20, 0.9), { a: 1 - pr(B, full - 0.35, full - 0.05) }); sing(t, [row(L, 2, 3, CX, 352, 88, { al: 'c', f: 'N' })], LOOK.focus(400, 20, 0.7)); return { cam, tubes, a: { gloss: 1.2, haze: 1.3, bg0: [0.004, 0.005, 0.018], bg1: [0.006, 0.003, 0.004] } };
}
function stairs(q) { // 한 걸음씩 쌓아 온 시간이: a step of light for every step; then all of it rises
  const { t, B, L } = q, when = [199.8, 200.75, 201.55, 202.05, 202.8, 203.3, 204.25, 205.05], run = pr(B, 206.2, 208), cam = { pos: [0, 1.9 + 4.5 * run * run, lerp(-7.2, -6.4, q.l / 8)], pitch: 0.06 + 0.1 * run };
  const tubes = T8((i) => { const e = at(when[i], B, 0.6), x = 0.4 + i * 0.36 + 0.6 * (1 - e), y = 0.12 + i * 0.52 + run * run * (2 + i * 0.6); return tube([x, y, 3 + i], [x + 4.9, y, 3 + i], C.gold, e * (0.26 + 0.5 * Math.exp(-Math.max(0, B - when[i]) * 1.6) + 0.22 * q.k + run * 0.6), 0.02); });
  g.globalAlpha = 1 - pr(B, 206.6, 207.4); sing(t, [row(L, 0, 2, 72, 452, 88, { f: 'N' }), row(L, 2, 5, 72, 568, 88, { f: 'N' })], LOOK.focus(300, 20, 0.8)); g.globalAlpha = 1; return { cam, tubes, a: { gloss: 1, rough: 0.35, haze: 1.2, bg0: [0.004, 0.005, 0.016], bg1: [0.003, 0.003, 0.008] }, c: { expo: 1 + 6 * Math.pow(run, 4), wash: mul(C.candle, 7 * Math.pow(run, 9)) } };
}
function air(q) { // 마침내 / 너를 / 데려갈 거야: white silence, a clock that counts down to the new year
  const { t, B, L } = q, w = [0, 1, 2].map((i) => beatsOf(L, i)), k = w.filter((b) => B >= b - 0.1).length - 1, m = q.l * 0.12, end = pr(B, 213.0, 214), wd = Math.max(0, k);
  if (k >= 0) { const nx = k < 2 ? w[k + 1] - 0.08 : 214, out = smooth((B - nx + 0.22) / 0.22), f = LOOK.focus(300, 14, 0.55); g.globalAlpha = 1 - out; sing(t, [row(L, wd, wd < 2 ? wd + 1 : 4, CX, 548, 84, { al: 'c', f: 'N' })], (d, c) => { const v = f(d, c); if (v) v.b = Math.max(v.b, 10 * out); return v; }, { col: INK }); g.globalAlpha = 1; }
  print(clockAt(t, 0), CX, 646, { px: 26, al: 'c', col: INK, a: 0.75 * smooth((q.l - 0.4) / 0.6), ls: 0.04 });
  return { cam: { pos: [0, 1.8, -7] }, tubes: [tube([-9 + m, 0, 6], [-5 + m, 7, 6], C.sky, 2.6, 0.1), tube([5 - m, -2, 6], [9 - m, 4, 6], C.peach, 2.6 + 2 * end, 0.1)], a: { ...WHITE, soft: 1.1, haze: 0.7 }, c: { ...FILMW, ribs: 40, bend: 4, gx: [-0.1, 1.1] }, hud: { col: INK, still: 1, noclock: 1 } };
}

/* ============================================================ MIDNIGHT, FINAL CHORUS */
const RISE = (k = 1, s = 1) => ({ bg0: mul(C.dusk, 0.8 * k), bg1: mul(C.rose, 0.9 * k), sun: [0, -0.62, 0, 0.7 * s], sunc: C.sun });
function midnight(q) { // 2027: the drums are back
  const e = outExpo(q.l / 1.5), u8 = (u) => u * 1.5 + Math.sign(u) * lerp(0.4, 3.2, e); wide('2027', CX, 598, { em: 168, w: e, h: lerp(0, 0.22, e), tr: lerp(-0.02, 0.03, e), col: '#FFFDF8' }); print('00:00:00', CX, 690, { px: 26, al: 'c', a: 0.85 * smooth(q.l / 0.4), ls: 0.04, col: '#FFFDF8' });
  return { cam: { pos: [0, 1.6, -7 + 0.2 * q.l], pitch: 0.05 }, tubes: T8((i, u) => tube([u8(u), 0, 6], [u8(u), 9, 6], C.candle, 0.4 + 0.5 * q.k, 0.03)), a: { gloss: 0.8, rough: 0.35, soft: 0.09, haze: 1.2, ...RISE() }, c: { shade: 0.2, vig: 0.3 }, hud: { sec: '2027.01.01' } };
}
function smile(q) { // 크게 웃어 봐: the sky holds its breath, a smile is drawn with one stroke
  const { t, B, L } = q, S = L.syl.filter((s) => s.w >= 3), p = S.reduce((a, s) => a + outExpo((t - s.t + 0.04) / 0.3), 0) / S.length, half = 0.155; afterglow(B, q.b0, () => sing(t, [row(L, 0, 3, CX, 586, 120, { al: 'c' })], LOOK.carry(340, 760, 0)), 0.25); sing(t, [row(L, 3, 6, CX, 566, 92, { al: 'c', f: 'N' })], LOOK.focus(300, 16, 0.6));
  return { cam: SC, tubes: [], a: { haze: 0.8, soft: 0.04, ...TWO('#0B1A44', '#3A1C4E', 0.5, 0.5), arc: [0, 0.02, 0.58, p * 2 * half], arcs: [0.5 + half - p * 2 * half, 0.34, 0.012], arcc: C.candle }, c: { shade: 0.2 }, hud: { still: 1 } };
}
const CORAL = rgb('#FF6250');
function toEnd(q) { // 좌절하지 마 / 끝까지 가 봐: a line leaves the words, goes to the very edge, and everything it passes stands up
  const { t, B, L } = q, R = [row(L, 0, 2, 72, 508, 104), row(L, 2, 5, 72, 636, 104)], b = beatsOf(L, 2), x0 = R[1].x1 + 36, X = lerp(x0, 2000, inOut(pr(B, b, b + 1.35))), Y = 599; for (const r of R) band(r, () => sing(t, [r], LOOK.lift(620, 0.55), { col: INK }));
  const pass = (x) => { let lo = b, hi = b + 1.35; for (let i = 0; i < 14; i++) { const m = (lo + hi) / 2; if (lerp(x0, 2000, inOut(pr(m, b, b + 1.35))) < x) lo = m; else hi = m; } return lo; };
  return { cam: SC, tubes: [...T8((i) => { const x = 980 + i * 112, e = at(pass(x), B, 0.8), hgt = 16 + 14 * q.k + e * (150 + 56 * i); return tube(sc(x, Y), sc(x, Y - hgt), CORAL, 0.8 + 0.5 * q.k, 0.03); }), ...(B > b ? [tube(sc(x0, Y), sc(X, Y), C.red, 1.3 + 0.6 * q.k, 0.034)] : [])], a: { ...WHITE, core: 1, haze: 0.5, bg0: [1.3, 1.18, 1.06], bg1: [1.26, 1.04, 0.86] }, c: { ...FILMW, expo: 1.4 }, hud: { col: INK } };
}
function sunRing(q) { // 네 마음에 그린 걸: the picture in your mind is drawn, a stroke for every syllable, and it is the sun
  const { t, B, L } = q, S = L.syl.filter((s) => s.w >= 2), p = S.reduce((a, s) => a + outExpo((t - s.t + 0.05) / 0.4), 0) / S.length, done = at(S[S.length - 1].b, B, 1.2);
  sing(t, [row(L, 2, 4, CX, 520, 88, { al: 'c' }), row(L, 4, 6, CX, 630, 88, { al: 'c' })], LOOK.focus(520, 16, 0.6));
  return { cam: SC, tubes: [], a: { haze: 1, soft: 0.06, ...TWO('#2C6BD6', '#FF9A6A', 0.75, 0.95), sun: [0, 0, 0, 0.5 * done], sunc: C.sun, arc: [0, 0, 0.69, p], arcs: [0, 0.36 + 0.3 * q.k + 0.3 * done, 0.018], arcc: C.candle }, c: { shade: 0.2, vig: 0.25 } };
}
function shout(q) { // 함께 외쳐 봐: the call goes out, line by line
  const { t, B, L, o } = q, R = row(L, 3, 6, CX, 572, 96, { al: 'c' }), T = L.syl.filter((s) => s.w >= 3), last = T[T.length - 1], a = accents(B, 256); for (let j = 3; j >= 1; j--) { const e = outExpo((t - last.t - j * 0.12) / 0.55); if (e <= 0) continue; for (const s of [-1, 1]) for (const c of R) put(c.s.c, 'P', 96, c.x, 572 + s * j * 118 * e, { w: 480 - j * 80, a: smooth((e - 0.55) / 0.45) * 0.55 * Math.pow(0.55, j - 1) * (0.75 + 0.5 * q.k) }); }
  sing(t, [R], LOOK.carry(560, 780, 0.6)); return { cam: { pos: [0, 1.5, -7], pitch: 0.08 }, tubes: lights(F.gate(lerp(0.1, 0.62, at(257.5, B, 1)), 7), [0, 2.75, 5.2], C.white, 0.3 + 0.45 * q.k, 0.032), a: { gloss: 0.7, haze: 0.9, ...TWO('#2F78E8', '#FF8A5A', 0.8, 1) }, c: { shade: 0.35, vig: 0.25 } };
}

/* ============================================================ DAWN, ENDING */
function dawn(q) { // 새로운 하루가 / 시작돼: dark, a horizon, and the sun; the last three syllables in full silence
  const { t, B, L } = q, S = L.syl.filter((s) => s.w === 2), p = smooth(pr(B, 264.4, 270.6)), k = S.filter((s) => t >= s.t - 0.02).length, y = lerp(-1.5, -0.5, p), up = 0.02 + 0.98 * Math.pow(p, 1.6), wh = [0, 0.1, 0.35, 0.95][k];
  if (k === 0) sing(t, [row(L, 0, 2, CX, 470, 88, { al: 'c', f: 'N' })], LOOK.focus(300, 26, 1.1), { col: '#FFF7EC', a: 1 - pr(B, 270.2, 270.8) }); else sing(t, [row(L, 2, 3, CX, 480, 120, { al: 'c', f: 'N' })], (d) => (d < -0.02 ? null : { w: 400 }), { col: INK });
  return { cam: { pos: [0, 1.5, -7] }, tubes: [tube([-16, 0.02, 9], [16, 0.02, 9], C.sun, 0.5 * (1 - pr(p, 0.25, 0.7)) * smooth(q.l / 1), 0.016, 1)], a: { haze: 1, gloss: 0, bg0: mul(rgb('#3D6FA8'), 1.1 * up), bg1: mul(rgb('#FF8A5C'), 1.3 * up), sun: [0, y, 0.55, 0.9 * Math.pow(p, 0.7) + 0.02], sunc: rgb('#FF9A4A') }, c: { vig: 0.3, shade: 0.1, expo: 1 + 0.5 * k, wash: [wh, wh * 0.95, wh * 0.9] }, hud: { still: 1, col: k ? INK : PAPER } };
}
function ending(q) { // a clear morning: eight short lines turn once more and become one
  const e = outExpo(q.l / 1.6), P = F.turn((inOut((q.l - 0.35) / 1.5) * Math.PI) / 2, 0.35, 0.7); wide('OCTET UP', CX, 556, { em: 78, w: lerp(0.2, 1, e), h: 0.22, tr: lerp(0.02, 0.12, e), col: INK, a: smooth(q.l / 0.4) }); g.globalAlpha = smooth((q.l - 0.9) / 0.6); text('노래 아울러 · made with Suno', CX, 734, 26, INK); g.globalAlpha = 1;
  return { cam: SC, tubes: P.map(([a, b]) => tube([a[0], a[1] - 0.9, 10], [b[0], b[1] - 0.9, 10], C.red, 0.9, 0.018)), a: { ...WHITE, core: 1, haze: 0.4, bg0: mul(rgb('#CFE3FF'), 1.8), bg1: mul(rgb('#FFE6D4'), 1.75) }, c: { ...FILMW, expo: 1.35 }, hud: { col: INK, sec: '2027.01.01' } };
}
function text(s, x, y, px, col, w = 500) { g.font = font('P', w, px); g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = col; g.fillText(s, x, y); }
