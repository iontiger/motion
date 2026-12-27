'use strict';
/* ============================================================
   TYPE: small, exact, never bouncing. Syllables come into focus, change weight, close up, or are simply there.
   Gothic (Pretendard) while the drums play, thin serif (Noto Serif KR) while they are out.
   ============================================================ */
const FACE = { P: ['PretendardV', 0.8643, -0.035, 0.244], N: ['SerifV', 0.966, -0.055, 0.258], M: ['MonoV', 0.6, 0, 0.6] }; // family, Hangul advance, tracking, word space (em)
const font = (f, w, px) => `${Math.round(w / 20) * 20} ${px}px "${FACE[f][0]}"`;

/* ---------------- focus: blurred copies of a glyph, made once per size and blur step ---------------- */
const _soft = new Map(), SIG = [1.41, 2.8, 5.6, 11.3, 22.6, 45];
function boxBlur(a, w, h, r) { // three passes of a running mean, rows then columns
  const b = new Float32Array(a.length), n = 2 * r + 1;
  for (let p = 0; p < 3; p++) {
    for (let y = 0; y < h; y++) { let s = 0; for (let x = -r; x < w; x++) { s += x + r < w ? a[y * w + x + r] : 0; if (x - r - 1 >= 0) s -= a[y * w + x - r - 1]; if (x >= 0) b[y * w + x] = s / n; } }
    for (let x = 0; x < w; x++) { let s = 0; for (let y = -r; y < h; y++) { s += y + r < h ? b[(y + r) * w + x] : 0; if (y - r - 1 >= 0) s -= b[(y - r - 1) * w + x]; if (y >= 0) a[y * w + x] = s / n; } }
  }
}
// id names the drawing; draw(ctx) paints it in black around the origin inside bw x bh px
function softSprite(id, draw, bw, bh, lv, col) {
  const key = `${id}|${lv}|${col}`; let s = _soft.get(key); if (s) return s;
  const sg = SIG[lv], d = lv ? sg / 2.45 : 1, m = sg * 3.2, w = Math.ceil((bw + 2 * m) / d), h = Math.ceil((bh + 2 * m) / d), c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d', { willReadFrequently: true }); x.translate(w / 2, h / 2); x.scale(1 / d, 1 / d); x.fillStyle = '#000'; draw(x);
  const im = x.getImageData(0, 0, w, h), D = im.data, a = new Float32Array(w * h); for (let i = 0; i < a.length; i++) a[i] = D[i * 4 + 3];
  boxBlur(a, w, h, lv ? 2 : 1);
  const [R, G, B] = [1, 3, 5].map((i) => parseInt(col.slice(i, i + 2), 16)); for (let i = 0; i < a.length; i++) { D[i * 4] = R; D[i * 4 + 1] = G; D[i * 4 + 2] = B; D[i * 4 + 3] = a[i]; }
  x.putImageData(im, 0, 0); s = { c, w: w * d, h: h * d }; if (_soft.size > 1400) _soft.clear(); _soft.set(key, s); return s;
}
// paint(ctx) at x, y with blur b (px) and opacity a; sharp and blurred copies cross-fade
function focus(id, paint, bw, bh, x, y, b, a, col, sc = 1) {
  const put = (lv, k) => { if (k <= 0.003) return; const s = softSprite(id, paint, bw, bh, lv, col); g.globalAlpha = k; g.drawImage(s.c, x - (s.w * sc) / 2, y - (s.h * sc) / 2, s.w * sc, s.h * sc); };
  const A = g.globalAlpha, q = Math.log2(Math.max(b / sc, 0.7) / SIG[0]) + 1, i = Math.floor(q), m = clamp(q - i); // 0 = sharp, 1.. = SIG steps
  if (i <= 0) { if (m < 0.98) { g.globalAlpha = A * a * (1 - m); g.save(); g.translate(x, y); g.scale(sc, sc); g.fillStyle = col; paint(g); g.restore(); } put(0, A * a * m); }
  else { put(Math.min(i - 1, 5), A * a * (1 - m)); put(Math.min(i, 5), A * a * m); }
  g.globalAlpha = A;
}

/* ---------------- one syllable, a row of them ---------------- */
// x is the centre, y the baseline; o: w weight, col, a opacity, b blur px, hot extra light while it is struck
function put(ch, f, px, x, y, o = {}) {
  const a = o.a == null ? 1 : o.a; if (a <= 0.003) return;
  const w = Math.round((o.w || 500) / 20) * 20, col = o.col || PAPER, q = Math.max(24, Math.round(px / 4) * 4), sc = px / q, paint = (c) => { c.font = font(f, w, q); c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillText(ch, 0, q * 0.36); };
  if ((o.b || 0) < 0.7) { const A = g.globalAlpha; g.globalAlpha = A * a; g.fillStyle = col; g.font = font(f, w, px); g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillText(ch, x, y); g.globalAlpha = A; }
  else focus(`${ch}${f}${w}/${q}`, paint, q * 1.1, q * 1.2, x, y - px * 0.36, o.b, a, col, sc);
  if (o.hot > 0.01 && col !== INK) { g.globalCompositeOperation = 'lighter'; focus(`${ch}${f}${w}/${q}`, paint, q * 1.1, q * 1.2, x, y - px * 0.36, 11, o.hot * a, col, sc); g.globalCompositeOperation = 'source-over'; }
}
// words a..b of line L on one baseline. al: l (x = left edge), c, r. Returns the syllables with their places.
function row(L, a, b, x, y, px, o = {}) {
  const out = []; let e = 0;
  for (const s of L.syl) {
    if (s.w < a || s.w >= b) continue;
    const f = o.f || (s.still ? 'N' : 'P'), [, adv, tr, sp] = FACE[f], k = adv + tr + (o.tr || 0);
    if (out.length && s.k === 0) e += sp + (o.sp || 0);
    out.push({ s, f, px, y, u: e + k / 2, i: out.length }); e += k;
  }
  const x0 = o.al === 'c' ? x - (e * px) / 2 : o.al === 'r' ? x - e * px : x;
  for (const c of out) { c.x = x0 + c.u * px; c.n = out.length; } out.x0 = x0; out.x1 = x0 + e * px; return out;
}
// draws the syllables of one or more rows; look(d, c) gives { a, b, w, dx, dy, hot, sc } at d seconds after the syllable is sung, or null
function sing(t, rows, look, o = {}) {
  for (const c of rows.flat()) { const v = look(t - c.s.t, c); if (v) put(c.s.c, v.f || c.f, c.px * (v.sc || 1), c.x + (v.dx || 0), c.y + (v.dy || 0), { col: o.col, ...v, a: (v.a == null ? 1 : v.a) * (o.a == null ? 1 : o.a) }); }
}
const base = (c, w = 500) => (c.f === 'N' ? 300 : w);
const LOOK = {
  // out of the dark and into focus, just as it is sung
  focus: (w = 500, b = 20, len = 0.75) => (d, c) => { const e = outExpo((d + 0.07) / len); return d < -0.07 ? null : { a: smooth((d + 0.07) / 0.14), b: b * (1 - e), w: base(c, w) }; },
  // there on the syllable; heavy while it is sung, then it hands the weight on
  carry: (w0 = 360, w1 = 760, hot = 0.5) => (d, c) => (d < -0.01 ? null : { w: c.f === 'N' ? 300 : lerp(w1, w0, smooth((d - 0.1) / 0.42)), hot: hot * Math.exp(-Math.max(d, 0) * 9) }),
  // rises out of its own baseline (clip the row first)
  lift: (w = 500, len = 0.6) => (d, c) => (d < -0.05 ? null : { dy: c.px * 1.05 * (1 - outExpo((d + 0.05) / len)), w: base(c, w) }),
  plain: (w = 500) => (d, c) => (d < -0.01 ? null : { w: base(c, w) }),
};
// clip to the band of a row, so that LOOK.lift comes out of nothing
function band(R, fn, up = 0.92, down = 0.16) { const c = R[0]; g.save(); g.beginPath(); g.rect(0, c.y - c.px * up, W, c.px * (up + down)); g.clip(); fn(); g.restore(); }

/* ---------------- small print ---------------- */
function print(s, x, y, o = {}) {
  const px = o.px || 20, A = g.globalAlpha; g.globalAlpha = A * (o.a == null ? 0.62 : o.a); g.fillStyle = o.col || PAPER; g.font = font(o.f || 'M', o.w || 400, px); g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  const ls = (o.ls || 0) * px, ch = [...s], ws = ch.map((c) => g.measureText(c).width + ls), all = ws.reduce((a, b) => a + b, 0) - ls; let q = o.al === 'r' ? x - all : o.al === 'c' ? x - all / 2 : x;
  ch.forEach((c, i) => { g.fillText(c, q, y); q += ws[i]; }); g.globalAlpha = A; return all;
}

/* ---------------- the title letters, any width and weight ---------------- */
const wideAdv = (ch, w, h) => { const k = WIDE[ch][0]; return lerp(lerp(k[0], k[1], w), lerp(k[2], k[3], w), h) / 1000; };
function widePath(c, ch, w, h, em, x = 0, y = 0) {
  const s = em / 1000, k = [(1 - w) * (1 - h) * s, w * (1 - h) * s, (1 - w) * h * s, w * h * s]; c.beginPath();
  for (const p of WIDE[ch][1]) {
    let i = 0; const v = () => { const q = [x + p[i] * k[0] + p[i + 2] * k[1] + p[i + 4] * k[2] + p[i + 6] * k[3], y + p[i + 1] * k[0] + p[i + 3] * k[1] + p[i + 5] * k[2] + p[i + 7] * k[3]]; i += 8; return q; };
    c.moveTo(...v()); while (i < p.length) { const a = v(), b = v(); c.quadraticCurveTo(a[0], a[1], b[0], b[1]); } c.closePath();
  }
}
/* A word in the title letters, centred on cx. o: em, h weight 0..1, tr tracking (em), col, a, b blur, w width 0..1 (number or per letter),
   total: fixed length in px, shared out by the per-letter widths (one letter opens, the others make room) */
function wide(word, cx, y, o = {}) {
  const ch = [...word], em = o.em || 100, h = o.h == null ? 0.2 : o.h, tr = o.tr == null ? 0.06 : o.tr, sp = o.sp == null ? 0.42 : o.sp, wi = ch.map((c, i) => (Array.isArray(o.w) ? o.w[i] : o.w == null ? 1 : o.w));
  const len = (k) => ch.reduce((s, c, i) => s + (c === ' ' ? sp : wideAdv(c, clamp(wi[i] + k), h) + tr), -tr) * em; let k = 0;
  if (o.total) { let lo = -1, hi = 1; for (let i = 0; i < 18; i++) { k = (lo + hi) / 2; if (len(k) > o.total) hi = k; else lo = k; } }
  let x = cx - len(k) / 2; const at = [];
  ch.forEach((c, i) => {
    if (c === ' ') { x += sp * em; at.push(x); return; }
    const w = clamp(wi[i] + k), adv = wideAdv(c, w, h) * em, a = (Array.isArray(o.a) ? o.a[i] : o.a == null ? 1 : o.a), b = Array.isArray(o.b) ? o.b[i] : o.b || 0; at.push(x + adv / 2);
    if (a > 0.003) { if (b < 0.7) { const A = g.globalAlpha; g.globalAlpha = A * a; g.fillStyle = o.col || PAPER; widePath(g, c, w, h, em, x, y); g.fill(); g.globalAlpha = A; } else { const q = Math.round(w * 12) / 12; focus(`W${c}${q}/${h.toFixed(2)}/${Math.round(em)}`, (z) => { widePath(z, c, q, h, em, (-wideAdv(c, q, h) * em) / 2, em * 0.34); z.fill(); }, adv * 1.05, em * 0.8, x + adv / 2, y - em * 0.34, b, a, o.col || PAPER); } }
    x += adv + tr * em;
  });
  return at;
}
