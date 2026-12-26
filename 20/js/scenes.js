'use strict';
/* ============================================================
   SCENES: stage, lyric layouts, break shots. q = {t, B, w (body clock), c (confetti clock), b0, b1, l (beats into the shot), L (lyric line), o}
   ============================================================ */
const kickE = (B) => drum(KICK, B, 3), clapE = (B) => drum(CLAP, B, 4, 6);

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

/* ---------------- stage ---------------- */
function floor(col, line, zb = -4) {
  const a = proj([-14, 0, zb]), b = proj([14, 0, zb]);
  g.fillStyle = col; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo(W + 900, H + 500); g.lineTo(-900, H + 500); g.closePath(); g.fill();
  g.strokeStyle = line; g.lineWidth = 2.5; g.beginPath();
  for (let i = -12; i <= 12; i++) { const p = proj([i * 1.1, 0, zb]), r = proj([i * 1.1, 0, 4.4]); g.moveTo(p[0], p[1]); g.lineTo(r[0], r[1]); }
  for (let z = zb; z <= 4.4; z += 1.1) { const p = proj([-13.2, 0, z]), r = proj([13.2, 0, z]); g.moveTo(p[0], p[1]); g.lineTo(r[0], r[1]); }
  g.stroke();
}
function crew(B, o) {
  // o: form, from (previous formation), l beats into the shot, seq, canon, n members, yaw, flat, refl
  const mv = o.from ? smooth((o.l || 0) / 1.2) : 1, list = [];
  for (let i = 0; i < 8; i++) {
    if (o.only && !o.only.includes(i)) continue;
    const a = o.center ? [0, 0.5] : FORM[o.form](i), p = o.from ? FORM[o.from](i) : a, x = lerp(p[0], a[0], mv), z = lerp(p[1], a[1], mv), k = o.spin ? o.spin : 0;
    const X = x * Math.cos(k) + z * Math.sin(k), Z = -x * Math.sin(k) + z * Math.cos(k);
    list.push({ i, p: [X, 0, Z], d: proj([X, 0.9, Z])[3], pose: o.pose ? PO[o.pose] : mv < 0.9 && mv > 0.02 ? lerpPose(poseAt(o.seq, B, (o.canon || 0) * i), poseAt('walk', B), Math.sin(mv * Math.PI) * 0.8) : poseAt(o.seq, B, (o.canon || 0) * i) });
  }
  list.sort((a, b) => a.d - b.d);
  const yaw = (i) => (o.face === 'out' ? Math.atan2(list.find((q) => q.i === i).p[0], list.find((q) => q.i === i).p[2]) : 0) + (o.yaw || 0);
  if (o.refl !== 0 && !o.flat) { g.save(); g.globalAlpha = 0.2; for (const q of list) dancer(q.i, q.p, yaw(q.i), q.pose, { flat: MC[q.i], mirror: 1, sway: B }); g.restore(); }
  g.fillStyle = 'rgba(0,0,0,.32)'; for (const q of list) { const s = proj([q.p[0], 0, q.p[2]]); g.beginPath(); g.ellipse(s[0], s[1], 0.42 * s[2], 0.1 * s[2], 0, 0, TAU); g.fill(); }
  for (const q of list) dancer(q.i, q.p, yaw(q.i), q.pose, { flat: o.flat, sway: B, top: o.top });
}
// the full stage: LED wall, lyric on the wall, eight dancers in front
function stage(q) {
  const { t, B, l, o } = q, w = q.w, k = kickE(B), sw = Math.sin(B * 0.2 + (o.cam || 0)) * 0.16;
  backdrop(o.bg, B);
  setCam({ ty: 0.95, yaw: sw, pitch: o.pitch == null ? 0.13 : o.pitch, dist: 9, scale: (o.scale || 250) * (1 + 0.025 * k + 0.012 * Math.min(l, 8)), oy: o.oy || 800 });
  floor(o.fl || K.ink, o.fline || 'rgba(255,255,255,.16)');
  if (q.L) text(q, o.box || [56, 44, W - 112, 560], { in: o.in || 'slam', col: o.col || K.paper, exc: o.exc, rows: o.rows, depth: 18, swell: o.swell });
  crew(w, { form: o.form || 'vee', from: o.from, l, seq: o.seq || 'chorus', canon: o.canon });
  if (o.conf) confetti(q.c, null, o.conf);
}

/* ---------------- lyric layouts ---------------- */
// mosaic: every syllable owns a coloured tile that swells while it is sung
function tiles(q) {
  const { t, L, o } = q; fill(K.ink);
  const sd = o.who == null ? 0 : 470, lf = o.x0 < CX; if (sd) { fill(MC[o.who], lf ? 0 : W - sd, 0, sd, H); }
  const cells = layout(L, t, sd && lf ? sd : 0, 0, W - sd, H, { rows: o.rows, gap: 0, swell: 1.1, space: 0, asp: 0 });
  for (const c of cells) {
    const on1 = t - c.s.t + 0.02, col = MC[(c.s.i * 3 + (o.k || 0)) % 8], e = outExpo(on1 / 0.2);
    if (on1 < 0) { g.strokeStyle = 'rgba(255,255,255,.16)'; g.lineWidth = 2; g.strokeRect(c.x + 1, c.y + 1, c.w - 2, c.h - 2); continue; }
    g.save(); g.beginPath(); g.rect(c.x, c.y, c.w + 0.6, c.h + 0.6); g.clip();
    g.fillStyle = col; const ax = c.s.i % 4; g.fillRect(ax === 0 ? c.x : ax === 1 ? c.x + c.w * (1 - e) : c.x, ax === 2 ? c.y + c.h * (1 - e) : c.y, (ax < 2 ? c.w * e : c.w) + 1, (ax < 2 ? c.h : c.h * e) + 1);
    const p = Math.min(c.w, c.h) * 0.09; syl({ ...c, x: c.x + p, y: c.y + p, w: c.w - 2 * p, h: c.h - 2 * p }, t, { in: o.in || (c.s.i % 2 ? 'rise' : 'drop'), col: on(col), depth: 0, noflash: 1 });
    g.restore();
  }
  if (o.who != null) { // the soloist crosses in front
    dancer2D(o.who, o.x0 < CX ? 235 : W - 235, 1090, 800, 0, poseAt(o.seq || 'groove', q.w), { sway: q.w, top: K.paper });
  }
}
// words one after another, each filling the screen
function groupsOf(L, min = 2) { const G = []; let c = null; L.words.forEach((w, i) => { if (!c) c = [i, i + 1]; else c[1] = i + 1; if (L.words.slice(c[0], c[1]).join('').length >= min) { G.push(c); c = null; } }); if (c) { if (G.length) G[G.length - 1][1] = c[1]; else G.push(c); } return G; }
function cut(q) {
  const { t, L, o } = q, G = o.g || groupsOf(L), T0 = (k) => L.syl.find((s) => s.w >= G[k][0]).t; let k = 0; while (k + 1 < G.length && T0(k + 1) - 0.03 <= t) k++;
  const pal = o.pal || [K.pink, K.lime, K.blue, K.orange], bg = pal[k % pal.length], fg = on(bg), S = L.syl.filter((s) => s.w >= G[k][0] && s.w < G[k][1]), d = t - T0(k);
  if (o.hook) o.hook(q, k, bg, fg, d); else { fill(bg); }
  const sub = { syl: S, words: L.words }, mx = o.pad || 60, side = o.who != null ? 560 : 0, left = k % 2, bx = mx + (side && left ? side : 0), n = S.length, bw = Math.min(W - mx * 2 - side, n * 900);
  const cells = layout(sub, t, bx + (W - mx * 2 - side - bw) / 2, 70, bw, H - 140, { split: [[G[k][0], G[k][1]]], swell: 0.5, gap: 16, space: 0.15 });
  for (const c of cells) syl(c, t, { in: o.in || ['slam', 'slide', 'rise', 'pop'][(k + (o.k || 0)) % 4], col: fg, depth: o.depth == null ? 20 : o.depth, exc: o.exc || mix(bg, K.ink, 0.45), ghost: mix(bg, fg, 0.22), noflash: 1 });
  if (o.who != null) dancer2D(o.who, left ? 330 : W - 330, 1100, 900, left ? 0.25 : -0.25, poseAt(o.seq || 'groove', q.w), { sway: q.w, top: fg === K.ink ? K.ink : K.paper });
}
// a ring of syllables turning around the soloist
function ring(q) {
  const { t, L, o, w } = q, n = L.syl.length; if (o.sea) sea(q.B, o.sea); else backdrop(o.bg, q.B);
  let idx = 0; for (const s of L.syl) if (t > s.t) idx = s.i + smooth((t - s.t) / 0.25); const step = 0.5, cur = idx - 1;
  const R = 830, y0 = o.y || 590, items = L.syl.map((s) => ({ s, a: (s.i - cur) * step + 0.46 })).filter((x) => Math.abs(x.a) < 2.9); // the sung syllable sits right of centre, the line trails off to the left
  const drawI = (it) => { const c = Math.cos(it.a), x = CX + Math.sin(it.a) * R, dp = 0.76 + 0.24 * c, d = t - it.s.t, sz = 400 * dp, sq = Math.max(0.05, Math.abs(c)), y = y0 + 210 * c;
    if (d < -0.02) return; const e = 1 + 0.35 * Math.exp(-Math.max(0, d) * 8); g.save(); glyph(it.s.c, x - (sz * sq * e) / 2, y - (sz * e) / 2, sz * sq * e, sz * e, { col: c < 0 ? o.back || mix(o.col, K.ink, 0.38) : o.col, ex: [8 * dp, 18 * dp], exc: o.exc || K.ink }); g.restore(); };
  items.sort((a, b) => Math.cos(a.a) - Math.cos(b.a)); for (const it of items) if (Math.cos(it.a) < 0.05) drawI(it);
  if (o.who != null) dancer2D(o.who, CX, 1075, 980, 0.3 * Math.sin(w * 0.4), poseAt(o.seq || 'cool', w), { sway: w });
  for (const it of items) if (Math.cos(it.a) >= 0.05) drawI(it);
}
// a staircase of words; the camera and the soloist climb it
function steps(q) {
  const { t, L, o, w } = q, N = L.words.length, DX = 1000, DY = 430; let c = 0; for (let i = 0; i < N; i++) { const s = L.syl.find((x) => x.w === i); c += i ? inOut((t - s.t + 0.22) / 0.34) : 0; }
  fill(o.bg); const cx = c * DX, cy = -c * DY; g.save(); g.translate(CX - cx - 60, 560 - cy);
  for (let i = -2; i < N + 3; i++) { const x = i * DX - DX / 2, y = -i * DY, col = MC[mod(i * 3 + (o.k || 0), 8)]; g.fillStyle = mix(col, K.ink, 0.35); g.fillRect(x, y + 26, DX, 3000); g.fillStyle = col; g.fillRect(x, y, DX, 40); }
  for (let i = N - 1; i >= 0; i--) {
    const S = L.syl.filter((s) => s.w === i), y = -i * DY, m = S.length, ww = Math.min(860, m * 330), cells = layout({ syl: S, words: L.words }, t, i * DX - ww / 2 - (o.who != null ? 0 : 0), y + 62, ww, 340, { split: [[i, i + 1]], swell: 0.4, gap: 14 });
    for (const x of cells) syl(x, t, { in: 'rise', col: K.paper, depth: 12, exc: K.ink });
  }
  g.restore();
  const hop = Math.abs(Math.sin(fract(c) * Math.PI)); dancer2D(o.who || 0, CX - 60, 562 - hop * 90, 500, 0.55, lerpPose(poseAt('walk', w * 2), PO.sky, c > N - 1.05 ? smooth((t - L.syl[L.syl.length - 1].t) / 0.3) : 0), { sway: w });
}
// the whole composition trips over, then stands up again
function fall(q) {
  const { t, L, o, w, B } = q; const td = L.syl.filter((s) => s.w === 0).pop().t + (o.late || 0), tu = L.syl.find((s) => s.w === 3).t, d = t - td, u = t - tu;
  const a = (d < 0 ? 0 : 0.2 * spring(d, 7, 14)) * (1 - spring(u, 9, 13)), up = smooth(u / 0.25);
  fill(mix(o.bg, o.bg2, up)); g.save(); g.translate(180, 1000); g.rotate(a); g.translate(-180, -1000); g.fillStyle = mix(o.bg2, o.bg, up); g.fillRect(-600, 1000, 3200, 900);
  text(q, [70, 60, 1260, 900], { rows: 3, in: 'drop', col: K.paper, exc: mix(o.bg, K.ink, 0.6), depth: 16 });
  dancer2D(o.who, 1630, 1006, 860, -0.2, lerpPose(lerpPose(PO.wide, PO.sit, d < 0 ? 0 : smooth(d / 0.25)), poseAt('chorus', w), up), { sway: w }); g.restore();
}
// diagonal poster
function slant(q) {
  const { t, L, o, w, B } = q; backdrop(o.bg, B); g.save(); g.translate(CX, CY); g.rotate(-0.105); g.translate(-CX, -CY);
  text(q, [o.who != null ? 40 : 60, 130, o.who != null ? 1330 : W - 120, 820], { rows: o.rows || 2, in: 'slide', col: o.col, exc: o.exc || K.ink, depth: 26 }); g.restore();
  if (o.who != null) dancer2D(o.who, 1610, 1110, 960, -0.3, poseAt(o.seq || 'cool', w), { sway: w, top: o.top });
}
// words grow from a spark
function growT(q) {
  const { t, L, o, B, w } = q; sea(B, 0.9); const p = pr(t, L.t0, L.t1), s = lerp(0.3, 1, smooth(p));
  glow(CX, 480, 300 + 900 * s, o.c || K.yellow, 0.55); g.save(); g.translate(CX, 470); g.scale(s, s); text(q, [-820, -400, 1640, 780], { rows: 2, in: 'pop', col: K.paper, exc: '#3A1BB0', depth: 16 }); g.restore();
}

/* ---------------- light-stick sea ---------------- */
function sea(B, a = 1) {
  const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#070518'); gr.addColorStop(0.6, '#1A0B45'); gr.addColorStop(1, '#090416'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  g.save(); g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 6; i++) { const an = Math.sin(B * 0.22 + i * 1.3) * 0.5, x = 160 + i * 320; g.fillStyle = `rgba(140,90,255,${0.09 * a})`; g.beginPath(); g.moveTo(x, -40); g.lineTo(x + Math.tan(an - 0.09) * 1200, 1160); g.lineTo(x + Math.tan(an + 0.09) * 1200, 1160); g.fill(); }
  g.restore();
  for (let r = 0; r < 11; r++) { const y = 610 + r * r * 4.2 + r * 5, s = 9 + r * 4.4, n = Math.ceil(W / (s * 3)) + 2; for (let i = 0; i < n; i++) { const j = rnd(i, r), sw = Math.sin(B * Math.PI * 0.5 + r * 0.25) * s * 0.9, x = (i + j * 0.6) * s * 3 - s + sw; glow(x, y + rnd(i, r + 40) * s * 1.6 - Math.abs(sw) * 0.3, s * (1.1 + 0.5 * j), MC[(i * 5 + r * 3 + Math.floor(j * 3)) % 8], (0.35 + r * 0.045) * a); } }
}

/* ---------------- break shots ---------------- */
// one syllable per screen
function solo(q, S, inv = 0, cols = null) { // the ground never flickers, only the letter changes
  const { t } = q; let k = 0; while (k + 1 < S.length && S[k + 1].t - 0.02 <= t) k++; if (t < S[0].t - 0.02) { fill(inv ? K.paper : K.ink); return -1; }
  fill(inv ? K.paper : K.ink); const d = t - S[k].t + 0.02, z = 1 + 0.5 * (1 - outExpo(d / 0.16)) + d * 0.1, w = 1150 * z, h = 900 * z; glyph(S[k].c, CX - w / 2, CY - h / 2, w, h, { col: cols ? cols[k % cols.length] : inv ? K.ink : K.paper }); return k;
}
// everything stops mid-move and the camera walks around the frozen crew
function freeze(q) {
  const { t, B, L, o, b0, b1 } = q, p = (B - b0) / (b1 - b0), bg = o.bg || K.paper; fill(bg);
  const S = L ? L.syl.filter((s) => s.w >= o.from) : null;
  if (S) { const cells = layout({ syl: S, words: L.words }, t, 50, 30, W - 100, 600, { split: o.split || [[o.from, L.words.length]], swell: 0.35, gap: 22 }); for (const c of cells) syl(c, t, { in: 'slam', col: o.col || K.pink, depth: 0, noflash: 1 }); }
  setCam({ ty: 1.0, yaw: lerp(o.y0 == null ? -0.42 : o.y0, o.y1 == null ? 0.38 : o.y1, p), pitch: lerp(-0.12, 0.02, p), dist: 6.4, scale: o.scale || 285, oy: 770 });
  crew(q.w, { form: 'tight', pose: o.pose || 'look', refl: 0 }); confetti(q.c, null, 90);
}
// two giant doors; every syllable of the drum-out pushes them open
function door(q) {
  const { t, B, L, o } = q, b = q.brk, A = L.syl.filter((s) => s.w < o.split), S = L.syl.filter((s) => s.w >= o.split); let op = 0; for (const s of S) op += outExpo((t - s.t) / 0.3);
  const leak = 6 + 26 * pr(B, q.b0, b[0]), hw = leak + (op / S.length) * 860 + 700 * inExpo(pr(B, b[1] - 0.35, b[1])), stop = B >= b[0];
  rays('#FFFDF4', o.lt || '#FFE98A', CX, CY, 18, B * 0.05); let k = -1; S.forEach((s, i) => { if (t >= s.t - 0.02) k = i; });
  if (k >= 0) { const d = t - S[k].t, z = 1 + 0.35 * (1 - outExpo(d / 0.18)), w0 = Math.min(1080, hw * 1.74), w = w0 * z, h = Math.min(860, w0 * 1.3) * z; glyph(S[k].c, CX - w / 2, CY - h / 2, w, h, { col: K.ink }); }
  const c1 = stop ? '#0B0A12' : o.c1, c2 = stop ? '#0B0A12' : o.c2; // the colour drains out of the doors when the drums stop
  g.save(); g.translate(-hw, 0); fill(c1, -900, 0, CX + 900, H); if (!stop || op < 0.02) { const m = A.filter((s) => s.w < o.dw), cells = layout({ syl: m, words: L.words }, t, 50, 90, CX - 110, 900, { split: o.ls || [[0, o.dw]], swell: 0.5 }); for (const c of cells) syl(c, t, { in: 'rise', col: stop ? '#3B3850' : on(c1), depth: 0, noflash: 1 }); } g.fillStyle = K.yellow; g.fillRect(CX - 34, CY - 90, 12, 180); g.restore();
  g.save(); g.translate(hw, 0); fill(c2, CX, 0, CX + 900, H); if (!stop || op < 0.02) { const m = A.filter((s) => s.w >= o.dw), cells = layout({ syl: m, words: L.words }, t, CX + 60, 90, CX - 110, 900, { split: o.rs || [[o.dw, o.split]], swell: 0.5 }); for (const c of cells) syl(c, t, { in: 'rise', col: stop ? '#3B3850' : on(c2), depth: 0, noflash: 1 }); } g.fillStyle = K.yellow; g.fillRect(CX + 22, CY - 90, 12, 180); g.restore();
}
// weightless: one dancer hangs in the air among still confetti
function air(q) {
  const { t, B, L, b0, b1 } = q, p = (B - b0) / (b1 - b0); const G = [[0, 1], [1, 2], [2, 3], [3, 4]], T0 = (k) => L.syl.find((s) => s.w >= G[k][0]).t; let k = 0; while (k + 1 < 4 && T0(k + 1) - 0.02 <= t) k++;
  fill(K.paper); const S = L.syl.filter((s) => s.w === k), n = S.length, bw = Math.min(W - 80, n * 760), cells = layout({ syl: S, words: L.words }, t, CX - bw / 2, 60, bw, H - 120, { split: [G[k]], swell: 0.25, gap: 20 });
  for (const c of cells) syl(c, t, { in: 'slam', col: MC[[0, 1, 4, 0][k]], depth: 0, noflash: 1 });
  confetti(q.c, null, 200); const hold = inExpo(pr(B, b1 - 0.8, b1));
  setCam({ ty: 1.45, yaw: lerp(-1.0, 0.9, smooth(p)), pitch: -0.1, dist: 7, scale: 420 * (1 + 0.12 * p + hold * 1.6), ox: CX + 300, oy: CY }); dancer(0, [0, 0.12 * Math.sin(p * Math.PI), 0], 0, PO.fly, { sway: q.w });
}

/* ---------------- title, intro, dance breaks ---------------- */
const NAME = ['O', 'C', 'T', 'E', 'T', 'U', 'P', '^'];
function arrow(x, y, w, h, col) { g.fillStyle = col; g.beginPath(); g.moveTo(x + w / 2, y); g.lineTo(x + w, y + h * 0.48); g.lineTo(x + w * 0.68, y + h * 0.48); g.lineTo(x + w * 0.68, y + h); g.lineTo(x + w * 0.32, y + h); g.lineTo(x + w * 0.32, y + h * 0.48); g.lineTo(x, y + h * 0.48); g.closePath(); g.fill(); }
const barE = (x, y, w, h, col) => { g.fillStyle = col; const s = h * 0.27; g.fillRect(x, y, w * 0.34, h); g.fillRect(x, y, w, s); g.fillRect(x, y + (h - s) / 2, w * 0.93, s); g.fillRect(x, y + h - s, w, s); };
const letter = (c, x, y, w, h, col) => (c === '^' ? arrow(x, y, w, h, col) : c === 'E' ? barE(x, y, w, h, col) : glyph(c, x, y, w, h, { f: 'U', col }));
// eight characters on two rows, one member colour each
function title(x, y, w, h, B, o = {}) {
  const r1 = 5, r2 = 3, gp = 14, rh = (h - gp) / 2;
  NAME.forEach((c, i) => { const z = o.z ? o.z(i) : 1; if (!z) return; const top = i < 5, n = top ? r1 : r2, k = top ? i : i - 5, cw = (w - gp * (n - 1)) / n, b = o.still ? 0 : drum(KICK, B - i * 0.06, 3) * 0.12, X = x + k * (cw + gp), Y = y + (top ? 0 : rh + gp); letter(c, X - (cw * (z - 1)) / 2, Y + rh * b - (rh * (z - 1)) / 2, cw * z, rh * (1 - b) * z, o.col || MC[(i + (o.k || 0)) % 8]); });
}
const CARD = ['chin', 'cross', 'sky', 'hip', 'heart', 'point', 'kick', 'vee'];
function intro(q) {
  const { B, t } = q;
  if (B < 4) { // eight lines of light
    fill(K.ink); for (let i = 0; i < 8; i++) { const a = B * 2 - i, e = outExpo(a / 1.2); if (a < 0) continue; const x = (i + 0.5) * (W / 8), hh = H * e, w = 6 + 60 * Math.exp(-a * 1.6) + 150 * inExpo(pr(B, 3.3, 4)); g.fillStyle = MC[i]; g.fillRect(x - w / 2, i % 2 ? 0 : H - hh, w, hh); glow(x, i % 2 ? hh : H - hh, 190, MC[i], 0.7 * Math.exp(-a * 0.6)); }
  } else if (B < 12) { // one member per beat
    const i = Math.floor(B) - 4, d = fract(B), e = outExpo(d * 2.2), c = MC[i]; fill(c); const lf = i % 2;
    glyph(String(i + 1), lf ? W - 1010 + 140 * (1 - e) : 70 - 140 * (1 - e), 60, 940, H - 120, { f: 'U', col: mix(c, K.ink, 0.16) });
    dancer2D(i, (lf ? 660 : 1260) + (lf ? -1 : 1) * 420 * (1 - e), 1515 - 40 * d, 1480, (lf ? 0.3 : -0.3) * (1 - d * 0.6), PO[(lf ? '-' : '') + CARD[i]], { sway: B, top: on(c) === K.ink ? K.ink : K.paper });
  } else if (B < 14) { // line-up against the light
    const p = (B - 12) / 2; fill('#12071F'); for (let i = 0; i < 8; i++) glow(CX + (i - 3.5) * 235, 470, 330 + 240 * p, MC[i], 0.5 + 0.4 * p);
    setCam({ ty: 0.95, pitch: 0.06, dist: 9, scale: lerp(330, 262, outCubic(p)), oy: 660 }); crew(B, { form: 'line', pose: 'stand', flat: '#05030A' });
  } else { // OCTET UP, one letter per 16th
    const s = (B - 14) * 4; fill(K.ink); title(50, 50, W - 100, H - 100, B, { still: 1, z: (i) => (s < i ? 0 : 1 + 1.5 * (1 - outExpo((s - i) / 1.3))) });
  }
}
function logoHit(q) { fill(K.ink); const e = spring(q.t - timeOf(q.b0), 12, 16), s = 1.35 - 0.35 * e; g.save(); g.translate(CX, CY); g.scale(s, s); title(-W / 2 + 50, -H / 2 + 50, W - 100, H - 100, q.B); g.restore(); }

// eight panels, eight members, moves in canon
function panels(q, seq, canon) {
  const { B, w } = q; for (let i = 0; i < 8; i++) { const x = (i % 4) * 480, y = i < 4 ? 0 : 540, lit = Math.floor(B * 2 + 1e-6) % 8 === i,  c = MC[i]; g.save(); g.beginPath(); g.rect(x, y, 480.5, 540.5); g.clip(); fill(lit ? K.paper : c, x, y, 481, 541); dancer2D(i, x + 240, y + 600, 560, 0, poseAt(seq, B, canon * i), { sway: B, top: lit ? c : on(c) === K.ink ? K.ink : K.paper }); g.restore(); }
}
// shots of one bar each: every pose lands on the 3-3-3-3-4 kick
function dance(q) {
  const { B, l, o } = q, bar = Math.floor(l / 4), lb = l - bar * 4, k = kickE(B), cl = clapE(B), fin = o.fin, A = o.bars[bar % o.bars.length], cnt = (Math.floor(l) % 8) + 1;
  if (A === 'count') { // the dancers' eight-count on the wall
    const c = MC[cnt - 1]; fill(c); const e = outExpo(fract(B) * 2.4); const nw = Math.min(1500, ratio(String(cnt), 'U') * 660 * 1.5) + 400 * (1 - e); glyph(String(cnt), CX - nw / 2, 30, nw, 660, { f: 'U', col: K.ink });
    setCam({ ty: 0.95, yaw: Math.sin(B * 0.3) * 0.2, pitch: 0.12, dist: 7.4, scale: 300 * (1 + 0.05 * k), oy: 730 }); floor(K.ink, 'rgba(255,255,255,.2)'); crew(B, { form: 'vee', seq: 'drop' });
  } else if (A === 'low') { // low angle, three in front
    const c = Math.floor(B / 2) % 2; stripes(c ? K.pink : K.blue, c ? K.ink : K.paper, 130, B * 260); setCam({ ty: 1.1, yaw: lerp(-0.45, 0.45, lb / 4), pitch: -0.2, dist: 5, scale: 460 * (1 + 0.05 * k), oy: 620 }); crew(B, { form: 'tight', seq: 'drop2', refl: 0 });
  } else if (A === 'panels') panels(q, 'drop', 0.0 + (lb > 2 ? 0.125 : 0));
  else if (A === 'orbit') { // the camera runs around a circle of eight
    checker(K.lime, K.ink, 240, B * 60, 0); setCam({ ty: 0.9, yaw: lb * 0.7, pitch: 0.42, dist: 8, scale: 245 * (1 + 0.04 * k), oy: 600 });
    const p = proj([0, 0, 0]); g.fillStyle = K.ink; g.beginPath(); g.ellipse(p[0], p[1], 3.3 * p[2], 3.3 * p[2] * 0.41, 0, 0, TAU); g.fill(); g.lineWidth = 16; g.strokeStyle = K.pink; g.stroke(); crew(B, { form: 'ring', seq: 'drop2', face: 'out', canon: 0 });
  } else if (A === 'title') { fill(K.ink); title(50, 40, W - 100, 640, B, { k: Math.floor(B) }); setCam({ ty: 0.95, yaw: Math.sin(B * 0.4) * 0.12, pitch: 0.1, dist: 9, scale: 262 * (1 + 0.04 * k), oy: 790 }); floor('#17142A', 'rgba(255,255,255,.18)'); crew(B, { form: 'line', seq: 'drop', canon: 0 }); }
  else if (A === 'star') { rays(K.yellow, K.red, CX, 560, 16, B * 0.12); setCam({ ty: 0.95, pitch: 0.12, dist: 8, scale: 290 * (1 + 0.05 * k), oy: 720 }); floor(K.ink, 'rgba(255,255,255,.2)'); crew(B, { form: 'duo', seq: 'drop2' }); }
  if (fin) confetti(q.c, l < 9 ? l : null, 240);
}
