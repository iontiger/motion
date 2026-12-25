'use strict';
/* ============================================================
   SCENES: every shot is type from edge to edge. PLAN (bottom) says how each sung line is cut into shots.
   ============================================================ */
const LEAD = 0.05;           // type starts moving this long before the syllable, so it lands on it
const M = 18, RG = 16;       // outer margin, gap between rows (px)

/* ---------------- edges between rows ---------------- */
const beatNoise = (B, i, s) => { const b = Math.floor(B), e = spring(fract(B) * 0.57, 11, 16); return lerp(rnd(b - 1, i * 7 + s), rnd(b, i * 7 + s), e); };
const EDGE = { // -1..1 over x 0..1; + is lower on screen
  flat: () => 0,
  sin: (x, r, t, o) => Math.sin(x * TAU * (o.wk || 1) + r * 1.9 + t * (o.ws || 2.2)),
  smile: (x) => 1 - 2 * Math.pow(2 * x - 1, 2),
  arch: (x) => 2 * Math.pow(2 * x - 1, 2) - 1,
  roof: (x) => 2 * Math.abs(2 * x - 1) - 1,
  up: (x) => 1 - 2 * x,
  down: (x) => 2 * x - 1,
  cross: (x, r) => (r % 2 ? 1 - 2 * x : 2 * x - 1),
  steps: (x, r, t, o, B) => { const n = o.sn || 4, f = x * n, i = clamp(Math.floor(f), 0, n - 1), q = f - i, hh = (k) => beatNoise(B, clamp(k, 0, n - 1), r) * 2 - 1; return q > 0.93 ? lerp(hh(i), hh(i + 1), smooth((q - 0.93) / 0.14)) : q < 0.07 ? lerp(hh(i - 1), hh(i), smooth((q + 0.07) / 0.14)) : hh(i); },
};

/* ---------------- screen-space warps ---------------- */
const bulge = (b) => () => { const dx = (MX - CX) / CX, dy = (MY - CY) / CY; MX = CX + dx * CX * (1 + b * (1 - dx * dx)); MY = CY + dy * CY * (1 + b * (1 - dy * dy)); };
const hall = (q) => () => { MY = CY + (MY - CY) * lerp(1, 0.2 + 0.8 * Math.abs(MX - CX) / CX, q); };
const grin = (q) => () => { const x = clamp(MX / W), c = 1 - Math.pow(2 * x - 1, 2), v = MY / H; MY = lerp(MY, lerp(430 * c + 14, H * (0.56 + 0.44 * c) - 6, v), q); };
const lensWarp = (x, y, R, prev) => () => { if (prev) prev(); const dx = MX - x, dy = MY - y, d = Math.hypot(dx, dy) / R; if (d < 1) { const k = 1.6 - 0.6 * d; MX = x + dx * k; MY = y + dy * k; } };

/* ---------------- FLEX: elastic rows; the word being sung takes the room ---------------- */
function sizeOf(w, t, foc) {
  const p = t - w.t + LEAD;
  if (p <= 0) return 0;
  return spring(p, 10, 14) * (1 - foc * smooth((t - w.next + LEAD) / 0.35));
}
// letters open like an accordion, then keep breathing in a travelling wave
function letterF(w, t, B, acc) {
  const p = t - w.t + LEAD, st = Math.min(0.045, 0.28 / w.s.length);
  return (i) => Math.max(0.015, spring(p - i * st, 9, 13)) * (1 + acc * Math.sin(B * Math.PI * 0.5 - i * 0.95));
}
function flex(sh, t, pal, o) {
  const B = beatOf(t), rot = o.rot, VW = rot ? H : W, VH = (rot ? W : H) - (o.foot || 0), foc = o.foc == null ? 0.42 : o.foc, acc = o.acc == null ? 0.16 : o.acc;
  const rows = [];
  for (const r of sh.rows) {
    let k = 0, nat = 0; const ws = [];
    for (const w of r.words) { const a = sizeOf(w, t, foc); nat += w.nat; if (a > 0.002) { ws.push([w, a]); k = Math.max(k, a); } }
    if (k > 0.002) rows.push({ r, ws, k: k * Math.pow(1 / nat, o.hp == null ? 0.42 : o.hp) * (r.h || 1) });
  }
  if (!rows.length) return;
  const n = rows.length, tot = rows.reduce((a, r) => a + r.k, 0), Y = [M - RG / 2], room = VH - 2 * M + RG;
  for (const r of rows) { r.H = (r.k / tot) * room; Y.push(Y[Y.length - 1] + r.H); }
  const shape = EDGE[o.edge || 'flat'], amp = o.a || 0, hit = 1 + 0.35 * pulse(B, 4);
  const edge = (r, x) => (r <= 0 || r >= n || !amp ? Y[clamp(r, 0, n)] : Y[r] + shape(x / VW, r, t, o, B) * amp * 0.5 * Math.min(rows[r - 1].H, rows[r].H) * (o.edge === 'sin' ? hit * 0.8 : 1));
  const fin = rot ? () => { const x = MX; MX = MY; MY = H - x; } : null;
  if (o.blk) for (let r = 0; r < n; r++) {
    const c = PAL[o.blk[rows[r].r.i % o.blk.length]][0];
    g.beginPath();
    for (let i = 0; i <= 48; i++) { MX = -10 + (i / 48) * (VW + 20); MY = r === 0 ? -20 : edge(r, MX); if (fin) fin(); if (WARP) WARP(); i ? g.lineTo(MX, MY) : g.moveTo(MX, MY); }
    for (let i = 48; i >= 0; i--) { MX = -10 + (i / 48) * (VW + 20); MY = r === n - 1 ? VH + 20 : edge(r + 1, MX) + 1; if (fin) fin(); if (WARP) WARP(); g.lineTo(MX, MY); }
    g.closePath(); g.fillStyle = c; g.fill();
  }
  rows.forEach((row, r) => {
    const p = o.blk ? PAL[o.blk[row.r.i % o.blk.length]] : pal;
    const share = row.ws.map(([w, a]) => a * Math.pow(w.nat, 0.8)), sum = share.reduce((a, b) => a + b, 0), wg = clamp(row.H * 0.2, 34, 78), wroom = VW - 2 * M - wg * (row.ws.length - 1);
    let x = M;
    row.ws.forEach(([w], j) => {
      const x0 = x, cw = (share[j] / sum) * wroom; x += cw + wg;
      if (cw < 3) return;
      const map = (u, v) => { MX = x0 + u * cw; const yt = edge(r, MX) + RG / 2, yb = edge(r + 1, MX) - RG / 2; MY = yb + (yt - yb) * v; if (fin) fin(); };
      word(w.s, map, { f: w.f, w: clamp(autoW(cw / row.H / w.nat) + 0.16 * pulse(B, 6)), gap: 9 / cw, eq: o.eq, lf: letterF(w, t, B, acc), col: paint(w.f === 'I' ? p[2] : p[1]),
        box: o.zoomO && w.s.includes('O') ? (i, u0, u1) => { if (w.s[i] === 'O') { const s = WARP; WARP = null; map((u0 + u1) / 2, 0.5); WARP = s; sh.o_ = [MX, MY, (u1 - u0) * cw]; } } : null });
    });
  });
}

/* ---------------- MARQ: rows of a phrase running edge to edge in opposite directions ---------------- */
function marq(sh, t, pal, o) {
  // a fixed stack of rows: rows not sung yet repeat the newest phrase, then switch to their own when it is sung
  const B = beatOf(t), src = sh.rows, sung = src.filter((r) => t > r.words[0].t - LEAD).length;
  if (!sung) return;
  const nr = Math.max(o.n || 4, src.length), rows = [], sz = [];
  for (let i = 0; i < nr; i++) { const k = i % src.length, r = src[k < sung ? k : sung - 1], p = t - r.words[0].t + LEAD; rows.push(r); sz.push(1 + 0.5 * (spring(p, 9, 12) - smooth(p / 0.6))+ (k === sung - 1 ? 0.35 * (1 - smooth(p / 0.9)) : 0)); }
  const tot = sz.reduce((a, b) => a + b, 0);
  const ang = o.ang || 0, HH = ang ? H * 1.26 : H, WW = ang ? W * 1.14 : W, y00 = (H - HH) / 2, x00 = (W - WW) / 2;
  g.save(); if (ang) { g.translate(CX, CY); g.rotate(ang); g.translate(-CX, -CY); }
  let y = y00 + (ang ? 0 : M - RG / 2);
  const room = HH - (ang ? 0 : 2 * M - RG);
  rows.forEach((r, i) => {
    const h = (sz[i] / tot) * room; if (h < 4) { y += h; return; }
    const y0 = y, p = o.blk ? PAL[o.blk[i % o.blk.length]] : pal; y += h;
    if (o.blk) { g.fillStyle = p[0]; g.fillRect(x00 - 20, y0 - 1, WW + 40, h + 2); }
    const s = r.words.map((w) => w.s).join(' ') + ' ', asp = clamp(1420 / (natW(s, r.words[0].f) * (h - RG)), 0.34, 1), cw = natW(s, r.words[0].f) * (h - RG) * asp;
    const mv = (step(B, 0.55) * (o.sp || 150) + t * 60) * (i % 2 ? 1 : -1) + i * 370;
    let x = x00 - cw + ((mv % cw) + cw) % cw, c = 0;
    for (; x < x00 + WW; x += cw, c++) {
      const x0 = x;
      word(s, (u, v) => { MX = x0 + u * cw; MY = lerp(y0 + h - RG / 2, y0 + RG / 2, v); }, { f: r.words[0].f, w: clamp(autoW(asp) + 0.2 * pulse(B, 5)), gap: 9 / cw, col: paint((c + (i % 2)) % 2 && !o.mono ? p[2] : p[1]) });
    }
  });
  g.restore();
}

/* ---------------- polar maps: FAN (half burst from the floor) and RINGS (full turn) ---------------- */
// distance from (cx,cy) to a rounded frame (superellipse of half-axes a, b), so letters bend around the corners instead of breaking
const rayLen = (th, a, b, n) => Math.pow(Math.pow(Math.abs(Math.cos(th)) / a, n) + Math.pow(Math.abs(Math.sin(th)) / b, n), -1 / n);
function fan(sh, t, pal, o) {
  const B = beatOf(t), cx = CX, cy = H + 6, rin = (o.rin || 150) * (1 + 0.12 * pulse(B, 5));
  const rows = sh.rows.map((r) => { let k = 0; const ws = []; for (const w of r.words) { const a = sizeOf(w, t, 0.35); if (a > 0.002) { ws.push([w, a]); k = Math.max(k, a); } } return { ws, k: k * (r.h || 1) }; }).filter((r) => r.k > 0.002);
  if (!rows.length) return;
  const tot = rows.reduce((a, r) => a + r.k, 0), ga = 0.018, sway = 0.05 * Math.sin(B * Math.PI / 2);
  // rays behind the type
  if (o.rays) { g.fillStyle = o.rays; for (let i = 0; i < 26; i += 2) { const a0 = Math.PI * (i / 26) + fract(t * 0.05) * (Math.PI / 13), a1 = a0 + Math.PI / 26; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a0) * 2400, cy - Math.sin(a0) * 2400); g.lineTo(cx + Math.cos(a1) * 2400, cy - Math.sin(a1) * 2400); g.fill(); } }
  let s1 = 1;
  rows.forEach((row) => {
    const ds = row.k / tot, top = s1, bot = s1 - ds; s1 = bot;
    const share = row.ws.map(([w, a]) => a * Math.pow(w.nat, 0.8)), sum = share.reduce((a, b) => a + b, 0);
    let q = 0;
    row.ws.forEach(([w], j) => {
      const q0 = q, dq = share[j] / sum; q += dq;
      word(w.s, (u, v) => {
        const uu = q0 + 0.01 + u * (dq - 0.02), th = Math.PI - 0.03 - uu * (Math.PI - 0.06) + sway * Math.sin(uu * Math.PI), R = rayLen(th, CX - M, H - M, 2.9), s = lerp(bot + ga / 2, top - ga / 2, v), d = rin + (R - rin) * s;
        MX = cx + Math.cos(th) * d; MY = cy - Math.sin(th) * d;
      }, { f: w.f, w: 0.55 + 0.25 * pulse(B, 5), gap: 0.012, lf: letterF(w, t, B, 0.22), eq: 0.6, col: paint(w.f === 'I' ? pal[2] : pal[1]) });
    });
  });
  glint(cx, cy, rin * 0.92, paint(pal[2]), B * 0.2);
}
function rings(sh, t, pal, o) {
  const B = beatOf(t), rows = sh.rows.map((r, i) => ({ s: r.words.map((w) => w.s).join(' ') + ' ', f: r.words[0].f, k: spring(t - r.words[0].t + LEAD, 9, 12), i })).filter((r) => r.k > 0.002);
  if (!rows.length) return;
  const tot = rows.reduce((a, r) => a + r.k, 0), rin = 70 + 20 * pulse(B, 5);
  let s1 = 1;
  rows.forEach((r) => {
    const ds = r.k / tot, top = s1, bot = s1 - ds; s1 = bot;
    const mid = lerp(rin, 780, (top + bot) / 2), n = clamp(Math.round((TAU * mid) / (natW(r.s, r.f) * ds * 640 * 0.8)), 1, 8), dir = r.i % 2 ? 1 : -1, ph = dir * (step(B, 0.6) * 0.26 + t * 0.12) + Math.PI / 2 + Math.PI / n;
    for (let c = 0; c < n; c++) word(r.s, (u, v) => {
      const th = ph - ((c + u) / n) * TAU, R = rayLen(th, CX - M, CY - M, 5), d = rin + (R - rin) * lerp(bot + 0.012, top - 0.012, v);
      MX = CX + Math.cos(th) * d; MY = CY - Math.sin(th) * d;
    }, { f: r.f, w: 0.6 + 0.2 * pulse(B, 5), gap: 0.012, eq: 0.7, col: paint(r.f === 'I' ? pal[2] : pal[1]) });
  });
  glint(CX, CY, rin * 0.95, paint(pal[2]), step(B) * 0.4);
}

/* ---------------- ROLL: year digits on drums, each stops on its own syllable ---------------- */
function roll(sh, t, pal, o) {
  const ws = sh.words, digits = o.digits, n = digits.length, R = 925, cw = W / n, B = beatOf(t);
  for (let c = 0; c < n; c++) {
    const p = t - o.land(ws, c) + LEAD, v = 15, tg = +digits[c], pos = p < 0 ? tg + v * p : tg + (v / 19) * Math.exp(-9 * p) * Math.sin(19 * p);
    const pp = PAL[o.blk[c % o.blk.length]], x0 = c * cw;
    g.fillStyle = pp[0]; g.fillRect(x0, 0, cw + 1, H);
    g.save(); g.beginPath(); g.rect(x0, 0, cw, H); g.clip();
    for (let d = Math.floor(pos) - 1; d <= Math.ceil(pos) + 1; d++) {
      const psi = (d - pos) * 1.32; if (Math.abs(psi) > 2) continue;
      word(String(((d % 10) + 10) % 10), (u, vv) => { const a = clamp(psi + (0.5 - vv) * 1.2, -Math.PI / 2, Math.PI / 2); MX = x0 + 16 + u * (cw - 32) + (u - 0.5) * (1 - Math.cos(a)) * -60; MY = CY + R * Math.sin(a); }, { w: clamp(0.5 + 0.3 * pulse(B, 5) * (p > 0 ? 1 : 0)), col: paint(pp[1]) });
    }
    g.restore();
  }
}

/* ---------------- TREE: rows as the tiers of a tree ---------------- */
function tree(sh, t, pal, o) {
  const B = beatOf(t), rows = sh.rows.map((r, i) => { let k = 0; const ws = []; for (const w of r.words) { const a = sizeOf(w, t, 0.15); if (a > 0.002) { ws.push([w, a]); k = Math.max(k, a); } } return { ws, i, k: k * (0.8 + 0.12 * i) }; }).filter((r) => r.k > 0.002);
  if (o.tone) { // tone-on-tone type behind, so the frame stays full
    const s = 'NOEL '; for (let r = 0; r < 5; r++) { const h = H / 5, cw = natW(s) * h * 0.9, mv = (step(B, 0.6) * 60 + t * 40) * (r % 2 ? 1 : -1); for (let x = -cw + (((mv % cw) + cw) % cw); x < W; x += cw) { const x0 = x; word(s, (u, v) => { MX = x0 + u * cw; MY = lerp((r + 1) * h - 8, r * h + 8, v); }, { w: 0.5, gap: 0.01, col: o.tone }); } }
  }
  if (!rows.length) return;
  const n = rows.length, tot = rows.reduce((a, r) => a + r.k, 0), top = 118, bot = H - 26;
  let y = top;
  rows.forEach((row, r) => {
    const h = (row.k / tot) * (bot - top), y0 = y; y += h;
    const hw1 = lerp(n === 1 ? 900 : 470, 938, n === 1 ? 1 : r / (n - 1)), hw0 = hw1 * (r === 0 ? 0.3 : 0.7);
    const share = row.ws.map(([w, a]) => a * Math.pow(w.nat, 0.8)), sum = share.reduce((a, b) => a + b, 0); let q = 0;
    row.ws.forEach(([w], j) => {
      const q0 = q, dq = share[j] / sum; q += dq; const pad = row.ws.length > 1 ? 0.026 : 0;
      word(w.s, (u, v) => {
        const uu = (q0 + pad + u * (dq - 2 * pad)) * 2 - 1, vv = 1 - v, hw = lerp(hw0, hw1, vv);
        MX = CX + uu * hw + Math.sin(B * Math.PI / 2 + y0 * 0.003) * 5; MY = y0 + 6 + vv * (h - 12) + 30 * (1 - uu * uu) * (r === 0 ? vv : 1) - 24;
      }, { f: w.f, w: 0.5 + 0.2 * pulse(B, 5), gap: 0.016, eq: 0.75, lf: letterF(w, t, B, 0.12), col: paint(w.f === 'I' ? pal[2] : pal[1]) });
    });
  });
  glint(CX, 72, 66 * (1 + 0.35 * pulse(B, 4)), paint(o.star || 'foil'), 0); glint(CX, 72, 34, paint(o.star || 'foil'), Math.PI / 4);
  for (let i = 0; i < 9; i++) { // lights: each one opens on a half beat and fades over the next four
    const id = Math.floor(B * 2) - i, age = (fract(B * 2) + i) / 9, yy = 0.15 + 0.82 * rnd(id, 5), xx = (rnd(id, 3) * 2 - 1) * lerp(150, 850, yy);
    glint(CX + xx, yy * H, 46 * Math.sin(Math.PI * Math.sqrt(age)), paint(o.star || 'foil'));
  }
}

/* ---------------- RIBBON: satin bands that unroll, the back side shows ahead of the words ---------------- */
function ribbon(sh, t, pal, o) {
  const B = beatOf(t), n = sh.rows.length, hh = H / n;
  sh.rows.forEach((row, r) => {
    const t0 = row.words[0].t - 0.18, tl = row.words[row.words.length - 1].t, dir = r % 2 ? -1 : 1, prog = clamp((t - t0) / Math.max(0.55, tl - t0 + 0.4)), fx = lerp(-520, W + 420, outCubic(prog)), pp = PAL[o.blk[r % o.blk.length]];
    if (t < t0) return;
    const th = (x) => Math.PI * smooth((x - fx) / 420 + 0.5) + 0.42 * Math.sin(x * 0.0032 * dir + t * 2.4 + r) * (1 - 0.5 * r / n);
    const yc = (x) => hh * (r + 0.5) + 26 * Math.sin(x * 0.0026 + t * 1.9 + r * 2) * (1 - Math.abs(r - (n - 1) / 2) / n);
    const HW = hh * 0.56, xEnd = Math.min(W + 40, fx + 260 + 1200 * prog);
    const N = 120;
    for (let i = 0; i < N; i++) {
      const xa = -30 + (i / N) * (W + 60), xb = xa + (W + 60) / N + 1; if (xa > xEnd) break;
      const c0 = Math.cos(th(xa)), c1 = Math.cos(th(xb)), y0 = yc(xa), y1 = yc(xb);
      g.beginPath(); g.moveTo(xa, y0 - HW * c0); g.lineTo(xb, y1 - HW * c1); g.lineTo(xb, y1 + HW * c1); g.lineTo(xa, y0 + HW * c0); g.closePath();
      g.fillStyle = c0 > 0 ? pp[0] : pp[3] || pp[2]; g.fill();
      const sl = clamp(Math.abs(Math.sin(th(xa)))); g.fillStyle = `rgba(30,0,8,${0.42 * sl * sl})`; g.fill();
    }
    // the words, clipped to the part whose front faces us
    g.save(); g.beginPath(); g.rect(-20, -40, fx + 20, H + 80); g.clip();
    const sum = row.words.reduce((a, w) => a + Math.pow(w.nat, 0.85), 0); let x = M + 14; const gp = 40, room = W - 2 * M - 28 - gp * (row.words.length - 1);
    for (const w of row.words) {
      const cw = (Math.pow(w.nat, 0.85) / sum) * room, x0 = x; x += cw + gp;
      word(w.s, (u, v) => { MX = x0 + u * cw; const c = Math.max(0, Math.cos(th(MX))); MY = yc(MX) + (0.5 - v) * 2 * (HW - 34) * c; }, { f: w.f, w: clamp(autoW(cw / hh / w.nat) + 0.15 * pulse(B, 5)), gap: 10 / cw, lf: (i) => 1 + 0.12 * Math.sin(B * Math.PI / 2 - i * 0.9), col: paint(w.f === 'I' ? pp[2] : pp[1]) });
    }
    g.restore();
  });
}

/* ---------------- GROW: rows that start as a hairline and swell toward the viewer ---------------- */
function grow(sh, t, pal, o) {
  const B = beatOf(t), b0 = beatOf(sh.t0), n = 6, adv = (step(B, 0.6) - b0) * (o.sp || 1), s = fract(adv), fl = Math.floor(adv), P = o.pow || 1.9;
  const txt = sh.words.filter((w) => t > w.t - LEAD);
  if (!txt.length) return;
  const str = txt.map((w) => w.s).join(' '), idx = []; txt.forEach((w, k) => { for (let i = 0; i < w.s.length; i++) idx.push(w); if (k < txt.length - 1) idx.push(txt[k + 1]); });
  for (let r = -1; r < n; r++) {
    const a = clamp((r + s) / n), b = clamp((r + 1 + s) / n), y0 = H * Math.pow(a, P), y1 = H * Math.pow(b, P), h = y1 - y0; if (h < 5) continue;
    const id = r - fl, c = ((id % 2) + 2) % 2, blk = o.blk ? PAL[o.blk[((id % o.blk.length) + o.blk.length) % o.blk.length]] : null, gp = Math.min(RG, h * 0.2);
    if (blk) { g.fillStyle = blk[0]; g.fillRect(0, y0, W, h + 1); }
    word(str, (u, v) => { MX = M + u * (W - 2 * M); MY = lerp(y1 - gp / 2, y0 + gp / 2, v); }, { w: autoW((W / h) / natW(str)), gap: 0.005, eq: 0.9, lf: (i) => Math.max(0.01, spring(t - idx[i].t + LEAD, 9, 13)) * (1 + 0.16 * Math.sin(B * Math.PI / 2 - i * 0.7)), col: paint(blk ? blk[1] : c ? pal[2] : pal[1]) });
  }
}

/* ---------------- FLAKE: snowflakes cut from letters ---------------- */
function flake(sh, t, pal, o) {
  const B = beatOf(t), b0 = beatOf(sh.t0), sc = (o.sc || 1) * (1 + 0.05 * pulse(B, 4)) * lerp(0.92, 1.1, clamp((t - sh.t0) / (sh.t1 - sh.t0))), txt = o.txt;
  g.save(); g.translate(CX, CY); g.rotate((o.r0 || 0) + 0.10 * step(B, 0.7) * (o.dir || 1) + t * 0.03); g.scale(sc, sc);
  // [letter index, radius, off-axis x, size, rotation, beat it opens on, colour]
  const parts = [[0, 0.62, 0, 190, 0, 0, 1], [1, 1.75, 0, 230, 0, 0.5, 1], [2, 1.72, 0.92, 170, 0.62, 1, 2], [3, 3.05, 0, 300, 0, 1.5, 1], [4, 2.85, 1.32, 230, 0.95, 2, 1], [5, 4.5, 0.62, 260, 0.4, 2.5, 2], [6, 4.35, 2.05, 300, 0.9, 3, 1], [7, 6.0, 0, 340, 0, 3.4, 1], [0, 5.9, 1.75, 300, 0.5, 3.6, 2]];
  for (const [k, r, x, size, rot, b, c] of parts) {
    const e = o.full ? spring((B - b0) * 0.57 + 0.12 - b * 0.03, 10, 13) : spring((B - b0 - b * (o.rate || 1)) * 0.57, 8, 12); if (e <= 0.01) continue;
    const ch = txt[k % txt.length], P = glyphPath(o.f || 'R', ch, clamp(0.45 + 0.35 * pulse(B, 4))); g.fillStyle = flat(pal[c]);
    for (let a = 0; a < 6; a++) for (const m of [-1, 1]) {
      g.save(); g.rotate((a * Math.PI) / 3); g.scale(m, 1); g.translate(x === 0 ? size * 0.30 * e : x * 150, -r * 150 * lerp(0.7, 1, e)); g.rotate(rot); g.scale(size * 0.82 * e * (x === 0 ? 0.62 : 0.8), size * 0.82 * e); g.fill(P); g.restore();
    }
  }
  g.restore();
  glint(CX, CY, 60 * sc * (1 + 0.4 * pulse(B, 4)), flat(pal[2]), -B * 0.1);
}

const KIND = { flex, marq, fan, rings, roll, tree, ribbon, grow, flake };

/* ---------------- one shot: background, warp, lens, slices, zoom ---------------- */
let TRANS = false; // true while two shots share the frame
const tmp = document.createElement('canvas'); tmp.width = W; tmp.height = H;
const tg = tmp.getContext('2d', { alpha: false });
function drawShot(sh, t) {
  const o = sh.o, pal = PAL[sh.pal], B = beatOf(t), fn = KIND[sh.k];
  g.fillStyle = flat(pal[0]); g.fillRect(0, 0, W, H);
  g.save();
  const punch = 1 + 0.012 * pulse(B, 6); g.translate(CX, CY); g.scale(punch, punch); g.translate(-CX, -CY);
  if (o.warp === 'breath') WARP = bulge(0.34 * Math.sin(clamp((t - sh.t0) / (sh.t1 - sh.t0)) * Math.PI));
  else if (o.warp === 'pump') WARP = bulge(0.05 + 0.22 * pulse(B, 3));
  else if (o.warp === 'hall') WARP = hall(outCubic((t - sh.t0) / 0.7));
  else if (o.warp === 'smile') WARP = grin(spring(t - sh.words[1].t + LEAD, 7, 11));
  const base = WARP;
  if (o.zoomO) {
    const z = pr(t, sh.t1 - 0.62, sh.t1 - 0.01);
    fn(sh, t, pal, o);
    if (z > 0 && sh.o_) {
      const [ox, oy, ow] = sh.o_, s = Math.exp(z * z * Math.log(W / (ow * 0.3))); // ends when the counter of the O is as wide as the frame
      g.restore(); g.save(); g.fillStyle = flat(pal[0]); g.fillRect(0, 0, W, H);
      g.translate(lerp(ox, CX, Math.min(1, z * 1.4)), lerp(oy, CY, Math.min(1, z * 1.4))); g.scale(s, s); g.translate(-ox, -oy); fn(sh, t, pal, o);
    }
  } else fn(sh, t, pal, o);
  if (o.lens) { // a glass bauble: the same type seen through it, magnified, colours swapped
    const L = o.lens, e = spring(t - sh.t0 - (L.d || 0), 5, 8), R = (L.R || 330) * (1 + 0.02 * pulse(B, 5)), a = (L.amp || 0.42) * Math.sin(B * Math.PI / 4 + (L.ph || 0)), len = 1500, px = CX + (L.x || 0) + Math.sin(a) * len * 0.9, py = lerp(-R * 1.3, CY + (L.y || 60), e) - (1 - Math.cos(a)) * len * 0.5;
    const lp = PAL[L.pal];
    g.strokeStyle = flat(K.gold); g.lineWidth = 4; g.beginPath(); g.moveTo(CX + (L.x || 0), -R * 2); g.lineTo(px, py - R); g.stroke();
    g.save(); g.beginPath(); g.arc(px, py, R, 0, TAU); g.clip();
    g.fillStyle = flat(lp[0]); g.fillRect(px - R, py - R, 2 * R, 2 * R);
    WARP = lensWarp(px, py, R, base); fn(sh, t, lp, { ...o, blk: null }); WARP = base;
    const gr = g.createRadialGradient(px - R * 0.35, py - R * 0.4, R * 0.2, px, py, R); gr.addColorStop(0, 'rgba(255,255,255,0.10)'); gr.addColorStop(0.72, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(20,0,6,0.42)'); g.fillStyle = gr; g.fillRect(px - R, py - R, 2 * R, 2 * R);
    g.restore();
    g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.arc(px, py, R * 0.86, Math.PI * 1.12, Math.PI * 1.36); g.stroke(); g.lineCap = 'butt';
    g.save(); g.translate(px, py); g.rotate(Math.atan2(px - CX - (L.x || 0), py + R * 2) * -0.5); g.fillStyle = paint('foil'); g.beginPath(); g.roundRect(-44, -R - 40, 88, 52, 8); g.fill(); g.strokeStyle = K.gold; g.lineWidth = 7; g.beginPath(); g.arc(0, -R - 54, 20, 0, TAU); g.stroke(); g.restore();
  }
  WARP = null;
  g.restore();
  if (o.slice && !TRANS) { // horizontal cuts that slip on every hit
    let last = -9; for (const w of sh.words) if (w.t - LEAD <= t) last = w.t - LEAD;
    const a = Math.exp(-(t - last) * 9) * 260; if (a > 1.5) { tg.drawImage(g.canvas, 0, 0); const n = 9; for (let i = 0; i < n; i++) { const y0 = Math.round((i * H) / n), y1 = Math.round(((i + 1) * H) / n), dx = (rnd(i, Math.round(last * 100)) * 2 - 1) * a; g.drawImage(tmp, 0, y0, W, y1 - y0, dx, y0, W, y1 - y0); g.drawImage(tmp, 0, y0, W, y1 - y0, dx - Math.sign(dx) * W, y0, W, y1 - y0); } }
  }
  if (o.sparks) for (let i = 0; i < o.sparks; i++) { const q = (B * 2 + i * 0.37) / 3, c = Math.floor(q), e = Math.sin(Math.PI * fract(q)); glint(W * rnd(c, i + 11), H * rnd(c, i + 47), (30 + 70 * rnd(c, i)) * e * e, i % 3 ? '#FFF6DE' : K.gold); }
}

/* ---------------- transitions: the new shot squeezes the old one off the frame ---------------- */
function drawFrame(t) {
  NOW = t; WARP = null;
  let i = 0; while (i + 1 < SHOTS.length && SHOTS[i + 1].t0 <= t) i++;
  const sh = SHOTS[i], pv = SHOTS[i - 1], p = pr(t, sh.t0, sh.t0 + (sh.tr === 'star' ? 0.36 : Math.min(0.3, 0.5 * (sh.t1 - sh.t0))));
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; TRANS = !!pv && p < 1 && sh.tr !== 'cut';
  if (!pv || p >= 1 || sh.tr === 'cut') drawShot(sh, t);
  else if (sh.tr === 'star') {
    drawShot(pv, t);
    g.save(); g.beginPath(); const R = 4200 * p * p * p + 460 * outCubic(p); g.translate(CX, CY); g.moveTo(0, -R);
    for (let k = 0; k < 8; k++) { const a = ((k + 1) * Math.PI) / 4, r = k % 2 ? R : R * 0.45, m = a - Math.PI / 8; g.quadraticCurveTo(Math.sin(m) * R * 0.18, -Math.cos(m) * R * 0.18, Math.sin(a) * r, -Math.cos(a) * r); }
    g.closePath(); g.translate(-CX, -CY); g.clip(); if (p < 0.995) drawShot(sh, t); g.restore();
  } else {
    const e = outExpo(p), v = sh.tr === 'U' || sh.tr === 'D', near = sh.tr === 'U' || sh.tr === 'L'; // U: grows from the bottom, L: from the right
    const part = (s, f, start) => { if (f < 0.002) return; g.save(); if (v) { g.translate(0, start ? 0 : H * (1 - f)); g.scale(1, f); } else { g.translate(start ? 0 : W * (1 - f), 0); g.scale(f, 1); } g.beginPath(); g.rect(0, 0, W, H); g.clip(); drawShot(s, t); g.restore(); };
    part(pv, 1 - e, near); part(sh, e, !near);
  }
  if (sh.o.credit) { // the only small type in the piece
    g.globalAlpha = smooth((t - sh.t0 - 0.9) / 0.5); g.textBaseline = 'middle'; g.fillStyle = 'rgba(247,239,226,0.86)';
    g.font = '500 27px "PretendardV", sans-serif'; g.letterSpacing = '1px'; g.textAlign = 'left'; g.fillText('S-Leader Dental Hospital', M + 4, H - 40);
    g.textAlign = 'right'; g.fillText('노래 아울러 · made with Suno', W - M - 4, H - 40); g.letterSpacing = '0px'; g.globalAlpha = 1;
  }
  const fin = pr(t, DUR - 0.7, DUR - 0.05); if (fin > 0) { g.fillStyle = `rgba(74,10,27,${fin})`; g.fillRect(0, 0, W, H); }
  return { flash: 0 };
}
