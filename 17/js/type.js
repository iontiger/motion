'use strict';
/* ============================================================
   TYPE — the lyrics, one syllable at a time on the beat it is sung.
   Two looks:
   · caption — the comic's own narration box: "12. 그날 처음 배웠네",
     bold gothic on white, the key word in red (verses, bridge, outro)
   · sticker — big inked sticker letters over a full scene (choruses)
     styles: pop · drop · slide · wave · label · stamp
   ============================================================ */
// one key word per line (coloured)
const KEY = [
  '초겨울,', '아들이라', '익숙해서', '답했을지',
  '전화하고', '비행기', '경찰서', '쌓였네',
  '도움을', '증거를', '무게를', '배웠네',
  '카톡에서', '겨울을', '끝나지', '마음', '넘겼어', '끝까지',
  '확인원,', '공고,', '석', '마음은', '오천만', '선명했지', '남동생과', '괜찮아졌다는',
  '카톡에서', '겨울을', '끝나지', '마음', '넘겼어', '끝까지',
  '소송을', '판결문에', '삼백칠십삼만', '없다는', '급여를', '돌려받지', '숨은', '곁에',
  '칸을', '엄마', '목소리', '두려워졌지만', '손은',
  '카톡에서', '세', '혼자만의', '내일에도', '안부를', '링크', '마지막', '끝이네',
  '애매한', '덮는다', '안녕',
];
const isKey = (li, w) => { const k = KEY[li] || ''; return k && (w === k || w.replace(/[,.]/g, '') === k.replace(/[,.]/g, '')); };

/* ---------------- caption (narration box) ---------------- */
const CAPF = { size: 58, lh: 74, pad: 34 };
const _CAPL = new Map();
function capLayout(li, w) {
  const key = li + '|' + w;
  if (_CAPL.has(key)) return _CAPL.get(key);
  const L = LN[li];
  let size = CAPF.size, res;
  for (let tries = 0; tries < 8; tries++) {
    setFont(size, 800, -size * 0.03);
    const num = `${li + 1}.`, numW = layout(num).w + size * 0.32, sp = size * 0.3;
    const maxW = w - CAPF.pad * 2;
    const rows = [[]]; let x = numW;
    L.words.forEach((wd, k) => {
      const ww = layout(wd[0]).w;
      if (rows[rows.length - 1].length && x + sp + ww > maxW) { rows.push([]); x = 0; }
      const r = rows[rows.length - 1], ix = r.length ? x + sp : x;
      r.push({ k, x: ix, ww });
      x = ix + ww;
    });
    if (rows.length <= 2 || size < 40) {
      const lh = size * 1.28, chars = [];
      rows.forEach((r, ri) => r.forEach((it) => {
        const [txt, , , ts] = L.words[it.k], Lw = layout(txt), key2 = isKey(li, txt);
        for (let i = 0; i < txt.length; i++) if (txt[i] !== ' ') chars.push({ ch: txt[i], x: CAPF.pad + it.x + Lw.xs[i] + Lw.ws[i] / 2, y: CAPF.pad + size * 0.55 + ri * lh, t: ts[i], key: key2, n: chars.length });
      }));
      res = { size, lh, rows: rows.length, chars, num, h: CAPF.pad * 2 + size * 1.1 + (rows.length - 1) * lh };
      break;
    }
    size *= 0.92;
  }
  _CAPL.set(key, res);
  return res;
}
// draw the caption text inside a box whose top-left is (x, y)
function drawCaptionText(li, t, x, y, w, o = {}) {
  const lay = capLayout(li, w), size = lay.size;
  setFont(size, 800, 0);
  g.textAlign = 'left'; g.textBaseline = 'middle';
  g.fillStyle = 'rgba(29,30,36,0.55)'; g.fillText(lay.num, x + CAPF.pad, y + CAPF.pad + size * 0.55);
  g.textAlign = 'center';
  const done = o.frozen;
  for (const c of lay.chars) {
    const dt = done ? 9 : t - c.t + 0.07;
    if (dt < 0) continue;
    const p = clamp(dt / 0.26), s = Ease.outBack(p, 2.6), a = clamp(dt / 0.08);
    g.save(); g.translate(x + c.x, y + c.y - (1 - Ease.outCubic(p)) * size * 0.25); g.scale(s, s);
    g.globalAlpha *= a;
    g.fillStyle = c.key ? P.red : P.ink; g.fillText(c.ch, 0, 0);
    g.restore();
  }
}

/* ---------------- sticker (big type) ---------------- */
const SLOTS = {
  T: { x: 960, y: 190, w: 1500, size: 112, rows: 2 },
  B: { x: 960, y: 880, w: 1500, size: 112, rows: 2 },
  C: { x: 960, y: 540, w: 1500, size: 150, rows: 2 },
  L: { x: 520, y: 540, w: 860, size: 100, rows: 3 },
  R: { x: 1400, y: 540, w: 860, size: 100, rows: 3 },
};
const rngLine = (li) => mulberry32(li * 7919 + 13);
function stickText(s, x, y, size, fill, f = 'jua', ink = P.ink) {
  setFont(size, 400, -size * 0.01, f);
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  g.fillStyle = ink; g.fillText(s, x + size * 0.06, y + size * 0.08);
  g.lineWidth = size * 0.07; g.strokeStyle = ink; g.strokeText(s, x + size * 0.06, y + size * 0.08);
  g.lineWidth = size * 0.17; g.strokeText(s, x, y);
  g.fillStyle = fill; g.fillText(s, x, y);
}
const _BIGL = new Map();
function bigLayout(li, slotName, st) {
  const key = li + '|' + slotName + '|' + st;
  if (_BIGL.has(key)) return _BIGL.get(key);
  const L = LN[li], slot = SLOTS[slotName];
  const f = st === 'stamp' ? 'disp' : 'jua';
  const label = st === 'label';
  const gap = label ? 0.42 : 0.3;
  let size = slot.size, rows;
  for (let tries = 0; tries < 12; tries++) {
    setFont(size, 400, -size * 0.01, f);
    const sp = size * gap;
    const wsz = L.words.map((wd) => layout(wd[0]).w + (label ? size * 0.5 : 0));
    const total = wsz.reduce((a, b) => a + b, 0) + sp * (wsz.length - 1);
    const nr = Math.max(1, Math.ceil(total / slot.w)), lim = Math.min(slot.w, (total / nr) * 1.1 + size * 0.5);
    rows = [[]]; let w = 0;
    wsz.forEach((ww, k) => {
      if (rows[rows.length - 1].length && w + sp + ww > lim) { rows.push([]); w = 0; }
      rows[rows.length - 1].push(k); w += (rows[rows.length - 1].length > 1 ? sp : 0) + ww;
    });
    if (rows.length <= slot.rows) break;
    size *= 0.92;
  }
  setFont(size, 400, -size * 0.01, f);
  const sp = size * gap, lh = size * (label ? 1.42 : 1.22);
  const chars = [], words = [];
  rows.forEach((r, ri) => {
    const ws = r.map((k) => layout(L.words[k][0]).w + (label ? size * 0.5 : 0));
    const tot = ws.reduce((a, b) => a + b, 0) + sp * (r.length - 1);
    let x = slot.x - tot / 2;
    const y = slot.y + (ri - (rows.length - 1) / 2) * lh;
    r.forEach((k, j) => {
      const [txt, t0, t1, ts] = L.words[k];
      const Lw = layout(txt), pad = label ? size * 0.25 : 0, key2 = isKey(li, txt);
      words.push({ k, x, y, w: ws[j], t0, t1, txt, key: key2, row: ri });
      for (let i = 0; i < txt.length; i++) {
        if (txt[i] === ' ') continue;
        chars.push({ ch: txt[i], x: x + pad + Lw.xs[i] + Lw.ws[i] / 2, y, t: ts[i], wi: words.length - 1, n: chars.length, key: key2 });
      }
      x += ws[j] + sp;
    });
  });
  const res = { size, f, rows: rows.length, chars, words, lh, slot };
  _BIGL.set(key, res);
  return res;
}
function stickChar(c, x, y, size, fill, o = {}) {
  g.save(); g.translate(x, y);
  if (o.r) g.rotate(o.r);
  if (o.sx != null || o.sy != null) g.scale(o.sx == null ? 1 : o.sx, o.sy == null ? 1 : o.sy);
  if (o.a != null) g.globalAlpha *= o.a;
  const ink = o.ink || P.ink;
  if (!o.flat) {
    g.fillStyle = ink; g.fillText(c, size * 0.06, size * 0.08);
    g.lineWidth = size * 0.17; g.strokeStyle = ink; g.strokeText(c, size * 0.06, size * 0.08);
    g.lineWidth = size * 0.17; g.strokeText(c, 0, 0);
  }
  g.fillStyle = fill; g.fillText(c, 0, 0);
  g.restore();
}
// big sticker lyric for line li. q = exit progress 0..1
function drawBig(li, t, slotName = 'B', st = 'pop', o = {}) {
  const L = LN[li], lay = bigLayout(li, slotName, st), size = lay.size;
  const kc = o.key || P.yellow, base = o.fill || P.white;
  const q = o.q || 0;
  setFont(size, 400, 0, lay.f);
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  if (st === 'label') {
    const cols = o.cols || [P.white, P.yellow, P.sky, P.pink];
    lay.words.forEach((w, j) => {
      const p = Ease.outBack(clamp((t - w.t0 + 0.06) / 0.3), 2.4);
      if (p <= 0) return;
      const rot = (rnd(j, li) - 0.5) * 0.12, fy = Ease.inCubic(clamp(q * 1.3 - j * 0.05)) * -900;
      g.save(); g.translate(w.x + w.w / 2, w.y + fy); g.rotate(rot); g.scale(p, p);
      const bh = size * 1.25;
      hardShadow(() => { g.beginPath(); g.roundRect(-w.w / 2, -bh / 2, w.w, bh, size * 0.24); g.fill(); }, 10, 10);
      inked(pRR(-w.w / 2, -bh / 2, w.w, bh, size * 0.24), w.key ? P.red : cols[j % cols.length], LW);
      g.restore();
      w._p = p; w._rot = rot; w._fy = fy;
    });
  }
  for (const c of lay.chars) {
    const dt = t - c.t + 0.06;
    if (dt < 0) continue;
    const p = clamp(dt / 0.3);
    let x = c.x, y = c.y, sx = 1, sy = 1, rr = 0, a = 1, fill = c.key ? kc : base, flat = false;
    if (st === 'pop') { const s = Ease.outBack(p, 2.6); sx = sy = s; rr = (rnd(c.n, li) - 0.5) * 0.3 * (1 - p); }
    else if (st === 'drop') {
      const fall = clamp(dt / 0.2); y -= (1 - Ease.inQuad(fall)) * 120;
      const land = clamp((dt - 0.2) / 0.25);
      if (fall >= 1 && land < 1) { const sq = Math.sin(land * Math.PI) * (1 - land); sx = 1 + sq * 0.35; sy = 1 - sq * 0.3; y += sq * size * 0.12; }
      a = clamp(dt / 0.06);
    } else if (st === 'slide') { const e = Ease.outExpo(p); x += (1 - e) * 240; a = clamp(p * 3); rr = (1 - e) * 0.25; sx = lerp(1.4, 1, e); }
    else if (st === 'wave') { const s = Ease.outBack(p, 2); sx = sy = s; y += Math.sin(t * 3.2 - c.n * 0.55) * size * 0.07; rr = Math.sin(t * 3.2 - c.n * 0.55 + 1) * 0.05; }
    else if (st === 'stamp') { const e = Ease.outExpo(clamp(dt / 0.22)); sx = sy = lerp(2.4, 1, e); a = clamp(dt / 0.08); fill = c.key ? P.yellow : P.red; rr = -0.05; }
    else if (st === 'label') {
      const w = lay.words[c.wi]; if (!w._p) continue;
      const s = Ease.outBack(clamp(dt / 0.25), 2.2);
      g.save(); g.translate(w.x + w.w / 2, w.y + w._fy); g.rotate(w._rot); g.scale(w._p, w._p);
      stickChar(c.ch, c.x - (w.x + w.w / 2), 0, size, w.key ? P.white : P.ink, { sx: s, sy: s, flat: !w.key });
      g.restore();
      continue;
    }
    if (q > 0) { const e = Ease.inCubic(clamp(q * 1.4 - (c.n / lay.chars.length) * 0.4)); sx *= 1 - e; sy *= 1 - e; }
    if (sx <= 0.01 || sy <= 0.01 || a <= 0.01) continue;
    stickChar(c.ch, x, y, size, fill, { sx, sy, r: rr, a, flat });
  }
}
