'use strict';
/* ============================================================
   PLAN: the cut list. [start beat, scene, options, lyric line index]
   Edit here to change how a line looks. Breaks sit exactly on BREAKS in core.js.
   ============================================================ */
const bowl = (q, k, bg, fg, d) => { // 떡국: rice-cake ovals and steam behind the words
  fill(bg); if (k !== 1 && k !== 2) return; const y = 560; g.fillStyle = K.paper; g.beginPath(); g.ellipse(CX, y, 900, 500, 0, 0, TAU); g.fill(); g.fillStyle = '#FFE9A8'; g.beginPath(); g.ellipse(CX, y, 800, 425, 0, 0, TAU); g.fill();
  for (let i = 0; i < 22; i++) { const a = i * 2.4 + q.w * 0.12, r = Math.sqrt((i + 0.5) / 22); g.save(); g.translate(CX + Math.cos(a) * r * 700, y + Math.sin(a) * r * 360); g.rotate(a); g.fillStyle = i % 6 === 5 ? '#3FAE5A' : '#FFFFFF'; g.beginPath(); g.ellipse(0, 0, i % 6 === 5 ? 44 : 78, i % 6 === 5 ? 12 : 46, 0, 0, TAU); g.fill(); g.strokeStyle = 'rgba(190,140,40,.35)'; g.lineWidth = 4; g.stroke(); g.restore(); }
};
const PLAN = [
  [0, intro, {}],
  [16, logoHit, {}],
  [16.55, tiles, { rows: 3, k: 0, in: 'hinge' }, 0],
  [22.6, cut, { hook: bowl, pal: [K.orange, K.red, K.orange, K.red], g: [[0, 2], [2, 3], [3, 4], [4, 6]] }, 1],
  [32, slant, { bg: ['flat', '#1B1740'], col: K.violet, exc: K.lime, rows: 3 }, 2],
  [38.6, cut, { re: [2, 3, 2, 3], pal: [K.lime, K.sky, K.pink, K.yellow] }, 3],
  [46.3, fall, { a: 1, b: 2, bg: ['flat', K.blue], bg2: ['rays', K.pink, '#FF5CA3'], col: K.paper, side: K.ink, col2: K.lime, side2: K.violet }, 4],
  [54.4, steps, { bg: ['rays', '#2B1078', '#34178C'], k: 1, wide: 1 }, 5],
  // chorus 1
  [63.8, stage, { bg: ['rays', K.pink, '#FF5CA3'], seq: 'chorus', split: [[0, 1], [1, 3]], w: 1560, col: K.paper, side: K.blue, words: 3 }, 6],
  [66.35, freeze, { from: 3, old: [[0, 1], [1, 3]], split: [[0, 1], [1, 3]], col: K.lime, side: K.pink }, 6],
  [68, stage, { bg: ['dots', K.blue, '#3F4FFF'], seq: 'chorus2', rows: 2, col: K.lime, side: K.violet, cam: 1, land: 6 }, 7],
  [71.9, slant, { bg: ['stripes', K.yellow, '#FFE45C'], col: K.ink, exc: K.red, rows: 3 }, 8],
  [76, stage, { bg: ['check', K.orange, '#FF7730'], seq: 'chorus', rows: 2, col: K.paper, side: K.violet, cam: 2 }, 9],
  [80.4, ring, { bg: ['rays', K.violet, '#9F5CFF'], col: K.yellow, side: K.pink, back: '#4B1AA0' }, 10],
  [88, door, { split: 2, dw: 1, c1: K.pink, c2: K.blue }, 11],
  [96, dance, { bars: ['count', 'low', 'panels', 'orbit'] }],
  // verse 2
  [112, tiles, { rows: 3, k: 3 }, 12],
  [116, cut, { pal: [K.sky, K.ink, K.yellow, K.pink] }, 13],
  [120.4, slant, { bg: ['flat', K.red], col: K.paper, exc: '#5E0010', rows: 3 }, 14],
  [124.5, stage, { bg: ['dots', '#20105A', '#33188A'], seq: 'groove', rows: 2, col: K.sky, side: K.pink, cam: 3 }, 15],
  [128.4, fall, { a: 2, b: 3, rest: 1, bg: ['flat', K.violet], bg2: ['rays', K.orange, '#FF8A3D'], col: K.paper, side: K.ink, col2: K.yellow, side2: K.pink }, 16],
  [136.4, steps, { bg: ['rays', '#7A1048', '#8C1856'], k: 4 }, 17],
  [141.6, tunnel, {}],
  // chorus 2
  [143.8, flash, {}, 18],
  [148, stage, { bg: ['rays', K.lime, '#D8FF66'], seq: 'chorus2', rows: 2, col: K.ink, side: K.pink, land: 18 }, 19],
  [152, cut, { pal: [K.red, K.ink, K.sky, K.yellow], k: 1 }, 20],
  [156.2, stage, { bg: ['stripes', K.pink, '#FF4D9A'], seq: 'chorus', rows: 2, col: K.yellow, side: K.blue, cam: 1 }, 21],
  [160.4, ring, { bg: ['check', K.blue, '#3040FF'], col: K.lime, side: K.pink, back: '#101A80' }, 22],
  [168, hero, { g: [[0, 1], [1, 2], [2, 3], [3, 5]], pal: [[K.orange, K.paper, K.blue], [K.violet, K.lime, K.pink], [K.sky, K.red, K.yellow], [K.pink, K.yellow, K.violet]] }, 23],
  // breakdown and bridge
  [176, stands, {}],
  [181.5, ring, { sea: 1, col: K.paper, side: K.violet, back: '#4A35A8' }, 24],
  [192.4, growT, {}, 25],
  [199.8, steps, { bg: ['rays', '#0E1C78', '#14268C'], k: 6 }, 26],
  [206.4, tunnel, {}],
  [207.9, air, {}, 27],
  [214, burst, {}],
  // final chorus
  [215.9, stage, { bg: ['rays', K.sky, '#6BE0FF'], seq: 'chorus', split: [[0, 1], [1, 3]], w: 1560, col: K.paper, side: K.blue, conf: 120, words: 3, seed: 20 }, 28],
  [217.9, freeze, { from: 3, old: [[0, 1], [1, 3]], split: [[0, 1], [1, 3]], bg: K.yellow, col: K.red, side: K.blue, y0: 0.5, y1: -0.42, seed: 20, smile: 1 }, 28],
  [220, stage, { bg: ['dots', K.pink, '#FF4A98'], seq: 'chorus2', rows: 2, col: K.lime, side: K.blue, conf: 120, cam: 1, land: 28 }, 29],
  [224, slant, { bg: ['stripes', K.ink, '#1F1B33'], col: K.lime, exc: K.violet, rows: 3 }, 30],
  [228.2, tiles, { rows: 3, k: 5, in: 'slam' }, 31],
  [232.4, ring, { bg: ['rays', K.red, '#FF4A55'], col: K.paper, side: K.blue, back: '#7A0010' }, 32],
  [241, door, { split: 2, dw: 1, c1: K.violet, c2: K.orange, lt: '#C9F7FF' }, 33],
  [248, stage, { bg: ['rays', K.pink, '#FF5CA3'], seq: 'chorus', split: [[0, 1], [1, 3]], w: 1560, col: K.yellow, side: K.violet, conf: 150, words: 3 }, 34],
  [252, dance, { bars: ['low'] }],
  [255.8, stage, { bg: ['check', K.blue, '#3040FF'], seq: 'chorus', split: [[0, 1], [1, 3]], w: 1560, col: K.lime, side: K.pink, conf: 120, from1: 3, cam: 2 }, 34],
  [260, dance, { bars: ['panels'] }],
  [264, dawn, {}, 35],
  [272, dance, { bars: ['title', 'low', 'orbit', 'star'], fin: 1 }],
  [286.6, ending, {}],
];

/* ---------------- one-off scenes ---------------- */
function tunnel(q) { // drum-roll riser: a flight through rings of the eight letters, faster and faster
  const { B, l } = q, p = l / (q.b1 - q.b0), go = 900 * l + 5200 * p * p * p; fill(K.ink); cam({ ty: 0, oy: CY, roll: 0.25 * p + 0.5 * p * p, dist: 1500 });
  for (let r = 11; r >= 0; r--) { const z = 1100 - mod(r * 620 - go, 7440), id = Math.floor((r * 620 - go) / 7440), f = clamp((z + 6300) / 4200); if (f <= 0.02) continue; for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + r * 0.39, c = MC[mod(i + r + id * 12, 8)]; solid({ ch: NAME[i], f: 'U', x: Math.sin(a) * 760, y: Math.cos(a) * 760 - 170, z, w: 330, h: 340, d: 0, col: mix(K.ink, c, f), flat: 1, P: { rz: -a, pv: 0.5 } }); } }
  glow(CX, CY, 300 + 1500 * p * p, '#FFFFFF', 0.25 + 0.6 * p * p);
}
function flash(q) { // 해피 뉴 이어: stop-time, a cut on every syllable, then the five letters hang behind 고개 들어 봐
  const L = q.L; if (q.B >= 146.25) { freeze({ ...q, b0: 146.25, b1: 148, o: { from: 3, old: [[0, 1], [1, 3]], split: [[0, 1], [1, 3]], col: K.yellow, side: K.red, y0: 0.5, y1: -0.42, seed: 40 } }); return; }
  solo(q, L.syl.filter((s) => s.w < 3), 0, [K.pink, K.lime, K.sky, K.yellow, K.orange]);
}
// the stands spell the name in light sticks, over the crowd in front
let _card = null;
function card(nx, ny) { // which stick belongs to which letter
  if (_card) return _card; const c = document.createElement('canvas'); c.width = nx; c.height = ny; const G = g; g = c.getContext('2d', { willReadFrequently: true }); _card = new Int8Array(nx * ny).fill(-1); const wd = [11, 11, 10, 10, 10, 11, 10, 12]; let x = 1;
  NAME.forEach((n, i) => { if (i === 5) x += 3; g.clearRect(0, 0, nx, ny); letter(n, x, 1, wd[i], ny - 2, '#fff'); const D = g.getImageData(0, 0, nx, ny).data; for (let k = 0; k < nx * ny; k++) if (D[k * 4 + 3] > 110) _card[k] = i; x += wd[i] + 2; }); g = G; return _card;
}
function stands(q) {
  const { B, l } = q, nx = 104, ny = 22, M = card(nx, ny), a = smooth(l / 1.5), rv = (l - 0.5) * 40, k = kickE(B); sea(B, a);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const m = M[j * nx + i], x = (i + 0.5 + (j % 2) * 0.5) * (W / nx) + 3 * Math.sin(B * Math.PI + i * 0.3), y = 56 + j * 23.5 + 0.00012 * (x - CX) * (x - CX), e = clamp((rv - i) / 8), on1 = m >= 0 && e > 0; glow(x, y, on1 ? 23 + 6 * k + 16 * (1 - e) : 10, on1 ? MC[m] : '#5A46C8', (on1 ? 1 : 0.32) * a); if (on1) glow(x, y, 9 + 3 * k, '#FFFFFF', 0.75 * a); }
}
function burst(q) { // the drums are back: the name is thrown at the viewer
  const { B, l } = q, e = 1 - Math.exp(-l * 3.2), k = kickE(B); rays(K.pink, K.yellow, CX, CY, 18, B * 0.2); cam({ ty: 0, oy: CY, yaw: 0.16 * Math.sin(B), roll: 0.05 * Math.sin(B * 1.3), zoom: 0.94 + 0.14 * Math.exp(-l * 3) + 0.03 * k });
  const T = EIGHT('two', { d: 160, col: (i) => [K.blue, K.violet, K.paper, K.sky, K.red, K.blue, K.paper, K.violet][i], side: () => K.ink }); for (const b of T) { const f = 1 - outExpo((l - 0.02) / 0.9), sp = 1 - e; b.y -= 455; b.P = { dx: -b.x * f, dy: -(b.y + b.h / 2) * f, dz: 900 * Math.sin(clamp(l / 0.9) * Math.PI) * sp, rx: 2.4 * sp * (b.i % 2 ? 1 : -1), ry: 3.4 * sp * (b.i % 3 - 1), rz: 1.8 * sp * (b.i % 2 ? -1 : 1), sx: 0.25 + 0.75 * (1 - f), sy: (0.25 + 0.75 * (1 - f)) * (1 - 0.1 * k), pv: 0.5 }; } blocks(T, { shadow: 0 }); confetti(q.c, l, 300);
}
function dawn(q) { // 새로운 하루가 / 시작돼: the drums leave, a sun comes up behind the words, then three syllables in silence
  const { t, B, L } = q, S = L.syl.filter((s) => s.w === 2); if (t >= S[0].t - 0.35) { const k = solo(q, S, 1); if (k < 0) fill(K.ink); return; }
  const p = pr(B, 264, 270.3), sky = mix('#1A0B45', '#2FC4FF', p), low = mix('#FF5A6E', '#FFE9A8', p), gr = g.createLinearGradient(0, 0, 0, 840); gr.addColorStop(0, sky); gr.addColorStop(0.7, mix('#7A2B8F', '#FFD0A0', p)); gr.addColorStop(1, low); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  const sy = lerp(1010, 330, outCubic(p)); glow(CX, sy, 1300, K.yellow, 0.7); g.fillStyle = mix('#FF7A2A', '#FFF7D0', p); g.beginPath(); g.arc(CX, sy, 430, 0, TAU); g.fill();
  cam({ ty: 420, oy: 545, yaw: lerp(-0.2, 0.16, p), pitch: 0.055, zoom: 0.9 + 0.05 * p }); poly(mix('#3A1145', '#F0A860', p), [-9000, 0, -2600], [9000, 0, -2600], [9000, 0, 1500], [-9000, 0, 1500]);
  const A = cast({ syl: L.syl.filter((s) => s.w < 2), words: L.words.slice(0, 2) }, t, { split: [[0, 1], [1, 2]], w: 1560, h: 880, zs: 0, gap: 14, swell: 0.2, col: mix('#1B0A33', '#5B1B66', p), side: mix('#FF6A3D', '#FFD27A', p) }), D = []; for (const b of A) { const P = arrive('stand', t - b.s.t); if (!P) continue; b.fy = 0; b.rim = mix('#FF9A5A', '#FFF2C4', p); b.rw = 4; b.P = P; D.push(b); }
  SUN = [lerp(0.25, -0.2, p), lerp(0.24, 0.62, p), -1]; blocks(D, { shadow: `rgba(30,8,50,${lerp(0.55, 0.36, p)})` }); SUN = LIGHT;
}
function ending(q) { // the ending pose, held
  const { l, B } = q, e = outExpo(l / 1.2), a = spring(l * 0.61, 9, 12); fill(K.ink); cam({ ty: 465, oy: 548, yaw: lerp(-0.42, 0.2, 1 - Math.exp(-l * 0.5)), pitch: 0.06, zoom: 0.9 + 0.05 * e }); ground('#17142A', -900);
  const L = EIGHT('two', { d: 150 }); for (const b of L) { const v = b.i < 5 ? (b.i - 2) / 2 : b.i - 6; b.P = { rz: -0.1 * v * a, dy: (b.i < 5 ? 40 : 0) * (1 - v * v) * a, sy: 1 - 0.25 * (1 - a), ry: -0.12 * v * a, pv: 0 }; } reflections(L.filter((b) => !b.fy), 0.22); blocks(L, { shadow: 0 }); confetti(286 + (B - 286) * 0.25, null, 170);
  g.globalAlpha = smooth((l - 0.5) / 0.5); g.fillStyle = K.paper; g.font = '700 28px "PretendardV", sans-serif'; g.textBaseline = 'alphabetic'; g.textAlign = 'right'; g.fillText('노래 아울러 · made with Suno', W - 50, H - 34); g.globalAlpha = 1;
}

/* ---------------- shots ---------------- */
const SHOTS = PLAN.map(([b0, fn, o, li], i) => ({ b0, b1: i + 1 < PLAN.length ? PLAN[i + 1][0] : BEATS.length - 1, fn, o, L: li == null ? null : LINES[li] }));
for (const s of SHOTS) if (s.L && (s.o.words || s.o.from1)) { const a = s.o.from1 || 0, b = s.o.words || 99, L = s.L; s.L = { ...L, syl: L.syl.filter((x) => x.w >= a && x.w < b).map((x) => ({ ...x, w: x.w - a })), words: L.words.slice(a, b) }; }
{ const seen = new Set(PLAN.map((p) => p[3]).filter((x) => x != null)); LINES.forEach((L) => { if (!seen.has(L.i)) throw new Error('line without a shot: ' + L.words.join(' ')); }); }
const SECTS = [['Intro', 0], ['Verse 1', 16], ['Chorus 1', 64], ['Dance', 96], ['Verse 2', 112], ['Chorus 2', 144], ['Bridge', 176], ['Break · Final', 208], ['Dance', 272]].map(([name, b]) => ({ name, t: b ? timeOf(b) : 0 }));
const HITS = [[16, 1], [20, 0.35, 0], [24, 0.35, 0], [28, 0.35, 0], [36, 0.35, 0], [68, 1], [96, 1.4], [116, 0.6], [148, 1.1], [184, 0.8], [214, 1.6, 0.2], [220, 1], [248, 1.4], [272, 1.6]]; // the drums come back: [beat, zoom kick, white flash 0..1]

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
