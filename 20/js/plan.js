'use strict';
/* ============================================================
   PLAN: the cut list. [start beat, scene, options, lyric line index]
   Edit here to change how a line looks. Breaks sit exactly on BREAKS in core.js.
   ============================================================ */
const bowl = (q, k, bg, fg, d) => { // 떡국: rice-cake ovals and steam behind the words
  fill(bg); if (k !== 1 && k !== 2) return; const y = 560; g.fillStyle = K.paper; g.beginPath(); g.ellipse(CX, y, 900, 500, 0, 0, TAU); g.fill(); g.fillStyle = '#FFE9A8'; g.beginPath(); g.ellipse(CX, y, 800, 425, 0, 0, TAU); g.fill();
  for (let i = 0; i < 22; i++) { const a = i * 2.4 + q.B * 0.12, r = Math.sqrt((i + 0.5) / 22); g.save(); g.translate(CX + Math.cos(a) * r * 700, y + Math.sin(a) * r * 360); g.rotate(a); g.fillStyle = i % 6 === 5 ? '#3FAE5A' : '#FFFFFF'; g.beginPath(); g.ellipse(0, 0, i % 6 === 5 ? 44 : 78, i % 6 === 5 ? 12 : 46, 0, 0, TAU); g.fill(); g.strokeStyle = 'rgba(190,140,40,.35)'; g.lineWidth = 4; g.stroke(); g.restore(); }
};
const PLAN = [
  [0, intro, {}],
  [16, logoHit, {}],
  [16.55, tiles, { rows: 3, k: 0, in: 'hinge', who: 0, x0: 1640 }, 0],
  [22.6, cut, { hook: bowl, pal: [K.orange, K.red, K.orange, K.red], g: [[0, 2], [2, 3], [3, 4], [4, 6]] }, 1],
  [32, slant, { bg: ['flat', '#1B1740'], col: K.violet, exc: '#070512', who: 4, rows: 3, seq: 'cool' }, 2],
  [38.6, cut, { pal: [K.lime, K.sky, K.lime], who: 5 }, 3],
  [46.3, fall, { bg: K.blue, bg2: K.pink, who: 3 }, 4],
  [54.4, steps, { bg: K.ink, who: 6, k: 1 }, 5],
  // chorus 1
  [63.8, stage, { bg: ['rays', K.pink, '#FF5CA3'], form: 'vee', seq: 'chorus', box: [56, 40, W - 112, 560], rows: 1, words: 3 }, 6],
  [66.35, freeze, { from: 3, pose: 'look', col: K.pink }, 6],
  [68, stage, { bg: ['dots', K.blue, '#4C5BFF'], form: 'rows', from: 'vee', seq: 'chorus2', col: K.lime }, 7],
  [71.9, slant, { bg: ['stripes', K.yellow, '#FFE45C'], col: K.ink, exc: K.red, who: 7, rows: 3, seq: 'chorus' }, 8],
  [76, stage, { bg: ['check', K.orange, '#FF7F3D'], form: 'diag', seq: 'chorus', col: K.paper, rows: 2, cam: 2 }, 9],
  [80.4, ring, { bg: ['rays', K.violet, '#9F5CFF'], col: K.paper, who: 2, seq: 'chorus' }, 10],
  [88, door, { split: 2, dw: 1, c1: K.pink, c2: K.blue }, 11],
  [96, dance, { bars: ['count', 'low', 'panels', 'orbit'] }],
  // verse 2
  [112, tiles, { rows: 3, k: 3, who: 1, x0: 300 }, 12],
  [116, cut, { pal: [K.sky, K.ink, K.yellow, K.pink], who: 6, seq: 'cool' }, 13],
  [120.4, slant, { bg: ['flat', K.red], col: K.paper, exc: '#5E0010', who: 5, rows: 3 }, 14],
  [124.5, stage, { bg: ['dots', '#20105A', '#3A1D96'], form: 'duo', seq: 'groove', col: K.lime }, 15],
  [128.4, fall, { bg: K.violet, bg2: K.orange, who: 0 }, 16],
  [136.4, steps, { bg: '#1D0B3E', who: 2, k: 4 }, 17],
  [141.6, intro2, {}],
  // chorus 2
  [143.8, flash, {}, 18],
  [148, stage, { bg: ['rays', K.lime, '#DBFF74'], form: 'vee', from: 'tight', seq: 'chorus2', col: K.ink, exc: K.pink }, 19],
  [152, cut, { pal: [K.red, K.ink, K.sky, K.yellow], k: 1 }, 20],
  [156.2, stage, { bg: ['stripes', K.pink, '#FF4D9A'], form: 'rows', seq: 'chorus', col: K.yellow, rows: 2, cam: 1 }, 21],
  [160.4, ring, { bg: ['check', K.blue, '#3A4BFF'], col: K.lime, who: 7, seq: 'chorus2' }, 22],
  [168, stage, { bg: ['rays', K.orange, '#FF8A3D'], form: 'diag', from: 'rows', seq: 'chorus', col: K.paper }, 23],
  // breakdown and bridge
  [176, seaWalk, {}],
  [181.5, ring, { sea: 1, col: K.paper, back: '#6B55C8', exc: '#2B168A', who: 0, seq: 'chin' }, 24],
  [192.4, growT, {}, 25],
  [199.8, steps, { bg: '#0C1140', who: 1, k: 6 }, 26],
  [206.4, intro2, {}],
  [207.9, air, {}, 27],
  [214, burst, {}],
  // final chorus
  [215.9, stage, { bg: ['rays', K.sky, '#6BE0FF'], form: 'vee', seq: 'chorus', col: K.paper, exc: K.blue, conf: 120, words: 3, rows: 1 }, 28],
  [217.9, freeze, { from: 3, pose: 'heart', bg: K.yellow, col: K.red, y0: 0.42, y1: -0.36 }, 28],
  [220, stage, { bg: ['dots', K.pink, '#FF62A8'], form: 'duo', from: 'vee', seq: 'chorus2', col: K.paper, conf: 120 }, 29],
  [224, slant, { bg: ['stripes', K.ink, '#1F1B33'], col: K.lime, exc: K.violet, who: 4, rows: 3, seq: 'chorus' }, 30],
  [228.2, tiles, { rows: 3, k: 5, in: 'slam' }, 31],
  [232.4, ring, { bg: ['rays', K.red, '#FF5560'], col: K.yellow, exc: '#6A000C', who: 6, seq: 'chorus' }, 32],
  [241, door, { split: 2, dw: 1, c1: K.violet, c2: K.orange, lt: '#C9F7FF' }, 33],
  [248, stage, { bg: ['rays', K.pink, '#FF5CA3'], form: 'line', seq: 'drop', col: K.yellow, conf: 150, words: 3, rows: 1 }, 34],
  [252, dance, { bars: ['low'] }],
  [255.8, stage, { bg: ['check', K.blue, '#3A4BFF'], form: 'vee', seq: 'chorus', col: K.lime, conf: 120, from1: 3, rows: 1 }, 34],
  [260, dance, { bars: ['panels'] }],
  [264, dawn, {}, 35],
  [272, dance, { bars: ['title', 'low', 'orbit', 'star'], fin: 1 }],
  [286.6, ending, {}],
];

/* ---------------- one-off scenes that need the plan's neighbours ---------------- */
function intro2(q) { // drum-roll riser: eight silhouettes, cutting faster and faster
  const { B, l } = q, p = l / (q.b1 - q.b0), n = Math.floor(l * (p > 0.5 ? 4 : 2)), c = MC[mod(Math.floor(B) * 3, 8)]; fill(K.ink);
  setCam({ ty: 1.0, yaw: (n % 3 - 1) * 0.3, pitch: 0.02, dist: 7, scale: 300 + 260 * p, oy: 600 }); crew(B, { form: 'tight', pose: ['cross', 'sky', 'low', '-sky', 'tee', 'heart'][n % 6], flat: c });
}
function flash(q) { // 해피 뉴 이어: stop-time, a cut on every syllable, then the crew looks up
  const L = q.L, S = L.syl; if (q.B >= 146.25) { freeze({ ...q, b0: 146.25, o: { from: 3, pose: 'look', bg: K.ink, col: K.paper, y0: 0.42, y1: -0.38 } }); return; }
  solo(q, S.filter((s) => s.w < 3), 0, [K.pink, K.lime, K.sky, K.yellow, K.orange]);
}
function seaWalk(q) { const { B, l } = q; sea(B, smooth(l / 1.5)); const p = l / 6; glow(CX, 620, 620, K.violet, 0.5 * smooth(l / 2)); setCam({ ty: 0.95, pitch: 0.05, dist: 9, scale: 420 + 60 * p, oy: 610 }); g.save(); g.globalAlpha = smooth(l); crew(B, { form: 'tight', only: [0], pose: 'look', center: 1, refl: 0, yaw: Math.PI, flat: '#05030F' }); g.restore(); }
function burst(q) { rays(K.pink, K.yellow, CX, 600, 18, q.B * 0.2); setCam({ ty: 0.95, pitch: 0.12, dist: 8, scale: 285 * (1 + 0.12 * Math.exp(-q.l * 3)), oy: 730 }); floor(K.ink, 'rgba(255,255,255,.2)'); crew(q.B, { form: 'vee', pose: q.l < 0.9 ? 'star' : 'vee' }); confetti(q.c, q.l, 300); }
function dawn(q) { // 새로운 하루가 / 시작돼: the drums leave, a sun comes up, then three words in silence
  const { t, B, L } = q, S = L.syl.filter((s) => s.w === 2); if (t >= S[0].t - 0.35) { const k = solo(q, S, 1); if (k < 0) fill(K.ink); return; }
  const p = pr(B, 264, 270.3), gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, mix('#1A0B45', '#23CDFF', p)); gr.addColorStop(0.75, mix('#7A2B8F', '#FFD9A0', p)); gr.addColorStop(1, mix('#FF5A6E', '#FFF2C4', p)); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  const sy = lerp(1250, 520, outCubic(p)); glow(CX, sy, 1100, K.yellow, 0.6); g.fillStyle = mix('#FF6418', '#FFF7D0', p); g.beginPath(); g.arc(CX, sy, 330, 0, TAU); g.fill();
  const cells = layout({ syl: L.syl.filter((s) => s.w < 2), words: L.words }, t, 60, 50, W - 120, 620, { split: [[0, 1], [1, 2]], swell: 0.3, gap: 22 }); for (const c of cells) syl(c, t, { in: 'rise', col: K.paper, depth: 14, exc: '#8B1D5B', noflash: 1 });
  setCam({ ty: 0.95, pitch: 0.05, dist: 9, scale: 235, oy: 860, yaw: 0 }); g.fillStyle = '#160A2C'; const f = proj([0, 0, 0]); g.fillRect(0, f[1] - 4, W, H); crew(q.w, { form: 'line', pose: 'look', flat: '#160A2C', yaw: Math.PI });
}
function ending(q) { // the ending pose, held
  const { l, t } = q; fill(K.ink); const e = outExpo(l / 1.2); title(50, 40, W - 100, 630, q.B, { still: 1 }); setCam({ ty: 0.95, yaw: 0.1 * Math.sin(l * 0.5), pitch: 0.06, dist: 8, scale: 222 + 12 * e, oy: 868 }); floor('#17142A', 'rgba(255,255,255,.14)');
  crew(q.B, { form: 'line', pose: l < 0.4 ? 'low' : 'heart' }); confetti(286 + (q.B - 286) * 0.25, null, 170);
  g.globalAlpha = smooth((l - 0.5) / 0.5); g.fillStyle = K.paper; g.font = '700 28px "PretendardV", sans-serif'; g.textBaseline = 'alphabetic'; g.textAlign = 'right'; g.fillText('노래 아울러 · made with Suno', W - 50, H - 40); g.globalAlpha = 1;
}

/* ---------------- shots ---------------- */
const SHOTS = PLAN.map(([b0, fn, o, li], i) => ({ b0, b1: i + 1 < PLAN.length ? PLAN[i + 1][0] : BEATS.length - 1, fn, o, L: li == null ? null : LINES[li] }));
for (const s of SHOTS) if (s.L && (s.o.words || s.o.from1)) { const a = s.o.from1 || 0, b = s.o.words || 99, L = s.L; s.L = { ...L, syl: L.syl.filter((x) => x.w >= a && x.w < b).map((x) => ({ ...x, w: x.w - a })), words: L.words.slice(a, b) }; }
{ const seen = new Set(PLAN.map((p) => p[3]).filter((x) => x != null)); LINES.forEach((L) => { if (!seen.has(L.i)) throw new Error('line without a shot: ' + L.words.join(' ')); }); }
const SECTS = [['Intro', 0], ['Verse 1', 16], ['Chorus 1', 64], ['Dance break', 96], ['Verse 2', 112], ['Chorus 2', 144], ['Bridge', 176], ['Break · Final', 208], ['Dance break', 272]].map(([name, b]) => ({ name, t: b ? timeOf(b) : 0 }));
const HITS = [[16, 1], [20, 0.35, 0], [24, 0.35, 0], [28, 0.35, 0], [36, 0.35, 0], [68, 1], [96, 1.4], [116, 0.6], [148, 1.1], [184, 0.8], [214, 1.6], [220, 1], [248, 1.4], [272, 1.6]]; // the drums come back

function glitch(B, a, b) { // torn picture on the stutter fills
  if (B < a || B >= b) return; const n = Math.floor(B * 4), y0 = []; for (let i = 0; i < 9; i++) y0.push(i * 120); g.setTransform(1, 0, 0, 1, 0, 0);
  for (const y of y0) { const r = rnd(y, n); if (r < 0.5) g.drawImage(g.canvas, 0, y, W, 120, (r - 0.25) * 760, y, W, 120); }
}
function drawFrame(t) {
  const B = beatOf(t); let i = 0; while (i + 1 < SHOTS.length && SHOTS[i + 1].b0 <= B + 1e-6) i++;
  const s = SHOTS[i], q = { t, B, w: danceB(B), c: worldB(B), b0: s.b0, b1: s.b1, l: B - s.b0, L: s.L, o: s.o, brk: BREAKS.find((b) => b[1] > B) };
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  let pz = 0, fl = 0; for (const [b, a, f = 1] of HITS) if (B >= b && B < b + 2) { pz += a * 0.13 * Math.exp(-(B - b) * 5); fl = Math.max(fl, f * a * 0.62 * Math.exp(-(B - b) * 9)); }
  const z = 1 + pz, dx = pz * 90 * Math.sin(t * 90), dy = pz * 70 * Math.cos(t * 77); VIEW = [z, 0, 0, z, CX - CX * z + dx, CY - CY * z + dy];
  g.save(); g.transform(...VIEW); s.fn(q); g.restore();
  const br = breakAt(B); if (br && br[2] === 'mini') { g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'saturation'; g.fillStyle = '#808080'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; } // drums out: the colour goes too
  glitch(B, 111.35, 112); glitch(B, 174.6, 176); glitch(B, 128.0, 128.4);
  g.setTransform(1, 0, 0, 1, 0, 0);
  if (fl > 0.01) { g.fillStyle = `rgba(255,255,255,${clamp(fl)})`; g.fillRect(0, 0, W, H); }
  const fin = pr(t, DUR - 0.5, DUR - 0.05); if (fin > 0) { g.fillStyle = `rgba(0,0,0,${fin})`; g.fillRect(0, 0, W, H); }
}
