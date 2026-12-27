'use strict';
/* ============================================================
   PLAN: the cut list. [start beat, scene, options, lyric line index]
   Edit here to change how a line looks. Breaks sit exactly on BREAKS in core.js.
   ============================================================ */
const LOOKS = { // light dance: c lights, a room, k film, col words, flat = no floor
  white: { c: C.candle, col: PAPER },
  neg: { c: C.white, k: { inv: 1, vig: 0, halo: 0, grain: 0.04 }, a: { gloss: 0, haze: 0.5, bg0: [0.01, 0.01, 0.01], bg1: [0.02, 0.02, 0.02] }, col: INK, flat: 1 },
  red: { c: C.white, a: { ...TWO('#FF2A14', '#B80C06', 1.0, 0.6), haze: 0.7 }, k: { shade: 0.1 }, col: PAPER },
  ember: { c: C.red, a: { bg0: [0.03, 0.001, 0.002], bg1: [0.01, 0, 0.001], haze: 1.3 }, col: PAPER },
  noon: { c: C.white, a: { ...TWO('#3F8CFF', '#FFB08A', 0.95, 1.1), haze: 0.7, gloss: 0.6 }, k: { shade: 0.1, vig: 0.2 }, col: PAPER },
  page: { c: C.red, a: { ...WHITE, core: 1, haze: 0.3, bg0: [1.3, 1.24, 1.18], bg1: [1.24, 1.14, 1.04] }, k: { ...FILMW }, col: INK, flat: 1 },
  sky: { c: C.red, a: { key: 1, haze: 0.35, ...TWO('#6FB4FF', '#FFE6D6', 1.5, 1.7) }, k: { shade: 0, halo: 0, vig: 0.1, expo: 1.35 }, col: INK, flat: 1 },
};
const PLAN = [
  [0, intro, {}],
  [16, calendar, {}, 0],
  [22.5, bowl, {}, 1],
  [32, heavy, {}, 2],
  [38.6, shore, {}, 3],
  [46.3, domino, {}, 4],
  [54.4, road, {}, 5],
  // chorus 1: red
  [63.8, hook, {}, 6],
  [66.35, lookUp, {}, 6],
  [68, near, {}, 7],
  [71.9, bars, {}, 8],
  [76, glass, {}, 9],
  [80.4, echo, {}, 10],
  [83.15, touch, {}, 10],
  [88, door, { gap: 1 }, 11],
  [96, dance, { looks: LOOKS, bars: [['turn', 'neg', 'count'], ['up', 'ember', 'name'], ['oct', 'white', 'mid'], ['canon', 'red', 'name']] }],
  // verse 2: paper, then teal
  [112, paper, {}, 12],
  [116, list, {}, 13],
  [120.2, far, {}, 14],
  [124.4, trail, {}, 15],
  [128.4, rest, {}, 16],
  [136.4, corridor, {}, 17],
  // chorus 2: cobalt and lime
  [143.8, eightLamps, {}, 18],
  [148, rings, {}, 19],
  [151.9, strike, {}, 20],
  [156, glass, { cs: [C.cobalt, C.lime, C.lilac], a: { bg0: [0.004, 0.006, 0.05], bg1: [0.006, 0.004, 0.03] } }, 21],
  [160.4, echo, { c: C.lime, a: { ...TWO('#1B2BFF', '#0A12B8', 0.6, 0.4) } }, 22],
  [163.4, touch, { up: 1, c: C.lime, a: { ...TWO('#0A12B8', '#2233FF', 0.35, 0.8) } }, 22],
  [168, gates, {}, 23],
  // bridge: the crowd, one light, a stair
  [176, stands, {}],
  [181.5, stands, {}, 24],
  [192.4, spark, {}, 25],
  [199.7, stairs, {}, 26],
  [208, air, {}, 27],
  [214, midnight, {}],
  // final chorus: the sky gets lighter with every line
  [215.9, hook, { c: C.candle, a: { ...RISE(), gloss: 0.9 }, k: { shade: 0.2, vig: 0.3 } }, 28],
  [217.9, smile, {}, 28],
  [220, near, { wide: 1.1, a: { ...TWO('#5F7FE6', '#FF9272', 0.85, 1.05) }, c: C.candle, k: { shade: 0.2, vig: 0.25 } }, 29],
  [223.9, toEnd, {}, 30],
  [228.1, glass, { cs: [C.sky, C.peach, rgb('#FF8AB8')], g: 2.2, col: INK, w: 540, a: { ...WHITE, soft: 1.0, haze: 0.8, bg0: [1.2, 1.17, 1.2], bg1: [1.2, 1.1, 1.06] }, k: { ...FILMW, disp: 0.001 } }, 31],
  [232.4, echo, { c: C.candle, a: { ...TWO('#2C6BD6', '#5A7FD8', 0.75, 0.9) } }, 32],
  [235.35, sunRing, {}, 32],
  [241.2, door, { gap: 1, c: C.candle, a: { ...TWO('#14306E', '#C0607A', 0.5, 0.5) } }, 33],
  [247.95, hook, { c: C.white, col: INK, a: { ...TWO('#3F8CFF', '#FFB08A', 0.9, 1.1), gloss: 0.7 }, k: { shade: 0.3, vig: 0.2 } }, 34],
  [252, dance, { looks: LOOKS, bars: [['star', 'noon', 'name', INK]] }],
  [255.9, shout, {}, 34],
  [260, dance, { looks: LOOKS, bars: [['eight', 'page', 'count']] }],
  [264, dawn, {}, 35],
  [272, dance, { looks: LOOKS, bars: [['turn', 'sky', 'name'], ['oct', 'noon', 'mid'], ['up', 'sky', 'name'], ['rays', 'noon', 'mid']] }],
  [286.6, ending, {}],
];

/* ---------------- shots ---------------- */
const SHOTS = PLAN.map(([b0, fn, o, li], i) => ({ b0, b1: i + 1 < PLAN.length ? PLAN[i + 1][0] : BEATS.length - 1, fn, o, L: li == null ? null : LINES[li] }));
{ const seen = new Set(PLAN.map((p) => p[3]).filter((x) => x != null)); LINES.forEach((L) => { if (!seen.has(L.i)) throw new Error('line without a shot: ' + L.words.join(' ')); }); }
const SECTS = [['Intro', 0], ['Verse 1', 16], ['Chorus 1', 64], ['Dance', 96], ['Verse 2', 112], ['Chorus 2', 144], ['Bridge', 176], ['Break · Final', 208], ['Dance', 272]].map(([name, b]) => ({ name, t: b ? timeOf(b) : 0 }));
const PART = [[0, 'Intro'], [16, 'Verse 1'], [46.3, 'Pre-chorus'], [63.8, 'Chorus'], [96, 'Dance'], [112, 'Verse 2'], [128.4, 'Pre-chorus'], [143.8, 'Chorus'], [176, 'Bridge'], [208, 'Break'], [214, 'Final'], [264, 'Dawn'], [272, 'Dance']];
// the drums come back: [beat, how much the lights overexpose]
const HITS = [[16, 0.5], [20, 0.55], [24, 0.55], [28, 0.5], [36, 0.55], [63.95, 0.8], [68, 1], [96, 1], [116, 0.6], [123.25, 0.6], [144, 0.7], [148, 1.1], [184, 0.5], [214, 1.5], [220, 1], [248, 1.2], [272, 1.4]];

/* ---------------- small print: name, clock, line number, part, and the kick pattern of the bar ---------------- */
// The clock is real: beat 214, the biggest drum return, is midnight. It stands still in every break and catches up after it.
const MIDNIGHT = timeOf(214);
function clockAt(t, cs = 1) {
  const s = 86400 + (t - MIDNIGHT) + (t >= MIDNIGHT - 1e-6 ? 1e-6 : 0), d = mod(s, 86400), p = (v) => String(Math.floor(v)).padStart(2, '0');
  return `${p(d / 3600)}:${p((d / 60) % 60)}:${p(d % 60)}${cs ? '.' + p((d % 1) * 100) : ''}`;
}
function clockNow(t, B) { for (const [a, b, kind] of BREAKS) { if (kind === 'air') continue; const t0 = timeOf(a), t1 = timeOf(b); if (B >= a && B < b) return t0; if (B >= b && t < t1 + 0.6) return lerp(t0, t, outCubic((t - t1) / 0.6)); } return t; }
function hud(q, h) {
  const { t, B, L } = q, col = h.col || PAPER, still = h.still || (q.br && q.br[2] !== 'dawn'); let part = ''; for (const [b, n] of PART) if (B >= b) part = n;
  if (!h.noclock) print(clockAt(clockNow(t, B)), 1848, 84, { al: 'r', col, a: still ? 0.9 : 0.62 }); if (still) return;
  print('OCTET UP', 72, 84, { col }); if (L) print(String(L.i + 1).padStart(2, '0'), 72, 1016, { col }); print(h.sec || part, 1848, 1016, { al: 'r', col });
  const bar = Math.floor(B / 4 + 1e-6) * 16, now = Math.floor(B * 4 + 1e-6) - bar; g.fillStyle = col;
  for (let i = 0; i < 16; i++) { const on = +KICK[bar + i] >= 5; g.globalAlpha = i === now ? 0.95 : 0.24; g.fillRect(CX + (i - 7.5) * 15 - 1, on ? 1001 : 1006, 2, on ? 15 : 5); } g.globalAlpha = 1;
}

/* ---------------- frame ---------------- */
function drawFrame(t) {
  const B = beatOf(t); let i = 0; while (i + 1 < SHOTS.length && SHOTS[i + 1].b0 <= B + 1e-6) i++;
  const s = SHOTS[i], br = breakAt(B), q = { t, B, b0: s.b0, b1: s.b1, l: B - s.b0, L: s.L, o: s.o, k: drum(KICK, B, 3, 5), s: drum(CLAP, B, 4, 7), br, brk: BREAKS.find((b) => b[1] > B) || [999, 999], dark: br ? smooth((B - br[0]) / 0.12) : 0 };
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, W, H);
  const r = s.fn(q), a = r.a || {}, c = (r.c = { ...r.c });
  if (br && br[2] === 'mini' && !r.own) { for (const v of r.tubes) v.i *= lerp(1, v.keep, q.dark); r.a = { ...a, bg0: mul(a.bg0 || [0, 0, 0], 1 - 0.85 * q.dark), bg1: mul(a.bg1 || [0, 0, 0], 1 - 0.85 * q.dark) }; } // drums out: lights out, the words stay
  let fl = 0; for (const [b, k] of HITS) if (B >= b && B < b + 3) fl = Math.max(fl, k * Math.exp(-(B - b) * 3)); // drums back: every light at once, overexposed, then it settles
  if (fl > 0.004 && c.inv) for (const v of r.tubes) v.r *= 1 + 2.2 * fl; // a negative cannot overexpose: its lines come back thick
  else if (fl > 0.004) { // the wash is in the colour of the lights, only midnight goes to pure white
    const tint = r.tubes.length ? r.tubes[0].c : C.white; c.expo = (c.expo || 1) * (1 + 1.7 * fl); if (!(r.a && r.a.key) && !r.fx) c.wash = mix3(c.wash || [0, 0, 0], tint, clamp(0.5 * fl * fl)); if (fl > 1.2) c.white = Math.max(c.white || 0, clamp((fl - 1.2) / 0.25));
  }
  const fin = pr(t, DUR - 0.7, DUR - 0.08); if (fin > 0) c.white = Math.max(c.white || 0, smooth(fin));
  if (!drawFrame.bare) hud(q, r.hud || {}); return r;
}
