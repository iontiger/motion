'use strict';
/* ============================================================
   ART — cartoon palette, inked shapes, the white bear, props
   Everything is drawn with a thick ink outline, flat fills and a
   hard offset shadow, like the comic the song comes from.
   ============================================================ */
// palette: the colours of the comic this piece is built on (blue-grey page,
// white bear, navy police, the red X, messenger yellow)
const P = {
  ink: '#1D1E24', white: '#FFFFFF', paper: '#F7F8FA', shadow: 'rgba(29,30,36,0.9)',
  page: '#C9D3DD', page2: '#B4C0CC', page3: '#E3E9EF',               // the comic's blue-grey page
  navy: '#2C3A5E', navy2: '#1B2440', night: '#141B30', night2: '#22305A', // police blue / winter night
  red: '#E0473C', red2: '#B8322A', redX: 'rgba(214,72,62,0.92)',        // the red X, alarm, stamps
  yellow: '#FFE15A', yellow2: '#F6CF5B', note: '#FFF0A6', note2: '#FFE476', // messenger yellow, the brother bear, sticky notes
  hair: '#E9D3A8', brown: '#8A5E3C', brown2: '#6E4A2E', black: '#26262C',
  blue: '#3D7BE0', sky: '#9FC9F2', mint: '#59C9A5', green: '#58B35B', green2: '#3F9B4A',
  pink: '#FF9DB0', blush: 'rgba(255,128,150,0.5)', grey: '#B9C0C7', grey2: '#8E969E', snow: '#FFFFFF',
  desk: '#C9A27A', desk2: '#9E7A55', warm: '#FFD9A0', orange: '#FF8A3D',
};
const LW = 7; // base ink width at scale 1

/* ---------------- ink helpers ---------------- */
// draw a path twice: ink stroke (outline) then the fill
function inked(path, fill, lw = LW, ink = P.ink) {
  path(); g.lineJoin = 'round'; g.lineCap = 'round';
  if (lw > 0) { g.strokeStyle = ink; g.lineWidth = lw; g.stroke(); }
  if (fill) { g.fillStyle = fill; g.fill(); }
}
// union of several shapes: all outlines first, then all fills (no inner seams)
function union(paths, fill, lw = LW) {
  g.lineJoin = 'round'; g.lineCap = 'round';
  g.strokeStyle = P.ink; g.lineWidth = lw * 2;
  for (const p of paths) { p(); g.stroke(); }
  g.fillStyle = fill;
  for (const p of paths) { p(); g.fill(); }
}
const pCircle = (x, y, r) => () => { g.beginPath(); g.arc(x, y, Math.max(0.1, r), 0, TAU); };
const pEllipse = (x, y, rx, ry, rot = 0) => () => { g.beginPath(); g.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, TAU); };
const pRR = (x, y, w, h, r) => () => { g.beginPath(); g.roundRect(x, y, w, h, r); };
// capsule from (x1,y1) to (x2,y2) with radius r
const pCap = (x1, y1, x2, y2, r) => () => {
  const a = Math.atan2(y2 - y1, x2 - x1);
  g.beginPath(); g.arc(x1, y1, r, a + Math.PI / 2, a - Math.PI / 2); g.arc(x2, y2, r, a - Math.PI / 2, a + Math.PI / 2); g.closePath();
};
function hardShadow(fn, dx = 12, dy = 12, col = P.shadow) {
  g.save(); g.translate(dx, dy); const a = g.globalAlpha; g.globalAlpha = a * 0.9;
  g.fillStyle = col; fn(true); g.restore();
}
function inkLine(x1, y1, x2, y2, lw = LW) { g.strokeStyle = P.ink; g.lineWidth = lw; g.lineCap = 'round'; line(x1, y1, x2, y2); }

/* ---------------- halftone & patterns ---------------- */
const _PAT = new Map();
function dotPattern(col, bg, step = 22, r = 4.2) {
  const key = col + bg + step + r;
  if (_PAT.has(key)) return _PAT.get(key);
  const c = document.createElement('canvas'); c.width = step; c.height = step;
  const x = c.getContext('2d');
  if (bg) { x.fillStyle = bg; x.fillRect(0, 0, step, step); }
  x.fillStyle = col;
  x.beginPath(); x.arc(step / 4, step / 4, r, 0, TAU); x.arc(step * 3 / 4, step * 3 / 4, r, 0, TAU); x.fill();
  const p = g.createPattern(c, 'repeat'); _PAT.set(key, p); return p;
}
function halftone(col, x, y, w, h, step, r, ox = 0, oy = 0) {
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  g.translate(ox % step, oy % step);
  g.fillStyle = dotPattern(col, null, step, r); g.fillRect(x - step, y - step, w + step * 2, h + step * 2);
  g.restore();
}

/* ---------------- manga speed / burst lines ---------------- */
function burst(cx, cy, r0, r1, n, t, col = P.ink, seed = 3, lw = 6) {
  g.fillStyle = col;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + rnd(i, seed) * 0.12 + t * 0.15;
    const w = (0.012 + rnd(i, seed + 1) * 0.02);
    const rr0 = r0 * (0.9 + rnd(i + Math.floor(t * 12), seed + 2) * 0.35);
    g.beginPath();
    g.moveTo(cx + Math.cos(a - w) * r1, cy + Math.sin(a - w) * r1);
    g.lineTo(cx + Math.cos(a) * rr0, cy + Math.sin(a) * rr0);
    g.lineTo(cx + Math.cos(a + w) * r1, cy + Math.sin(a + w) * r1);
    g.fill();
  }
}
function speedLines(x0, y0, x1, y1, n, t, col = P.ink, seed = 5) {
  g.strokeStyle = col; g.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const y = lerp(y0, y1, rnd(i, seed));
    const len = lerp(80, 260, rnd(i, seed + 1));
    const sp = lerp(1400, 2600, rnd(i, seed + 2));
    const x = x1 - fract(t * sp / (x1 - x0 + 400) + rnd(i, seed + 3)) * (x1 - x0 + 400);
    g.lineWidth = lerp(3, 8, rnd(i, seed + 4));
    line(x, y, x + len, y);
  }
}

/* ---------------- comic shapes ---------------- */
// spiky shout balloon
function spiky(cx, cy, rx, ry, n = 14, seed = 1, fill = P.white, lw = LW) {
  inked(() => {
    g.beginPath();
    for (let i = 0; i <= n * 2; i++) {
      const a = (i / (n * 2)) * TAU;
      const k = i % 2 ? 0.74 + rnd(i, seed) * 0.08 : 1 + rnd(i, seed + 1) * 0.12;
      const x = cx + Math.cos(a) * rx * k, y = cy + Math.sin(a) * ry * k;
      i ? g.lineTo(x, y) : g.moveTo(x, y);
    }
    g.closePath();
  }, fill, lw);
}
// round speech bubble with a tail pointing at (tx,ty)
function bubble(cx, cy, w, h, tx, ty, fill = P.white, lw = LW) {
  const path = () => {
    g.beginPath(); g.roundRect(cx - w / 2, cy - h / 2, w, h, Math.min(h / 2, 60));
    if (tx != null) {
      const bx = clamp(tx, cx - w / 2 + 50, cx + w / 2 - 50), by = ty > cy ? cy + h / 2 - 4 : cy - h / 2 + 4;
      g.moveTo(bx - 26, by); g.lineTo(tx, ty); g.lineTo(bx + 26, by);
    }
  };
  hardShadow(() => { path(); g.fill(); }, 10, 10);
  path(); g.strokeStyle = P.ink; g.lineWidth = lw * 2; g.lineJoin = 'round'; g.stroke();
  g.fillStyle = fill; path(); g.fill();
}
// puffy thought cloud
function cloudShape(cx, cy, w, h, seed = 2) {
  g.beginPath();
  const n = 11;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    const r = Math.min(w, h) * (0.22 + rnd(i, seed) * 0.06);
    g.moveTo(cx + Math.cos(a) * (w / 2 - r * 0.6) + r, cy + Math.sin(a) * (h / 2 - r * 0.6));
    g.arc(cx + Math.cos(a) * (w / 2 - r * 0.6), cy + Math.sin(a) * (h / 2 - r * 0.6), r, 0, TAU);
  }
  g.moveTo(cx + w * 0.42, cy); g.ellipse(cx, cy, w * 0.42, h * 0.36, 0, 0, TAU);
}
function thoughtCloud(cx, cy, w, h, tx, ty, fill = P.white, seed = 2) {
  hardShadow(() => { cloudShape(cx, cy, w, h, seed); g.fill(); }, 10, 10);
  g.strokeStyle = P.ink; g.lineWidth = LW * 2; cloudShape(cx, cy, w, h, seed); g.stroke();
  g.fillStyle = fill; cloudShape(cx, cy, w, h, seed); g.fill();
  if (tx != null) for (let k = 0; k < 3; k++) {
    const f = (k + 1) / 4, r = 18 - k * 5;
    inked(pCircle(lerp(cx, tx, 0.55 + f * 0.45), lerp(cy + h * 0.35, ty, 0.55 + f * 0.45), r), fill, 5);
  }
}
// rubber stamp label
function stamp(s, x, y, size, rot, col = P.red, p = 1, f = 'disp') {
  if (p <= 0) return;
  const sc = lerp(2.6, 1, Ease.outExpo(clamp(p))), a = clamp(p * 4);
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(sc, sc); g.globalAlpha *= a;
  setFont(size, 400, 0, f); const w = layout(s).w;
  const bw = w + size * 0.8, bh = size * 1.35;
  g.strokeStyle = col; g.lineWidth = size * 0.1; g.lineJoin = 'round';
  g.beginPath(); g.roundRect(-bw / 2, -bh / 2, bw, bh, size * 0.18); g.stroke();
  g.lineWidth = size * 0.04; g.beginPath(); g.roundRect(-bw / 2 + size * 0.12, -bh / 2 + size * 0.12, bw - size * 0.24, bh - size * 0.24, size * 0.12); g.stroke();
  g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, 0, size * 0.04);
  g.restore();
}

/* ---------------- the white bear ----------------
   (x,y) = point between the feet; s = scale (1 → about 250 px tall)
   o: walk (phase, 0 = still), run, arms ([left, right] angles), face, vest, cap, hat, pack, col, blink, look */
function bear(x, y, s, o = {}) {
  const col = o.col || P.white, lw = LW / Math.max(0.35, s) * Math.min(1, 0.55 + s * 0.45);
  const ph = o.walk || 0, run = o.run || 0, amp = o.walkAmp != null ? o.walkAmp : (run ? 0.9 : 0.45);
  const bob = o.walk != null ? Math.abs(Math.sin(ph)) * (run ? 14 : 7) : 0;
  g.save(); g.translate(x, y); g.scale(s, s);
  if (o.flip) g.scale(-1, 1);
  g.rotate((o.lean || 0) + (run ? 0.14 : 0));
  g.translate(0, -bob);
  const legA = o.walk != null ? Math.sin(ph) * amp : 0;
  const armA = o.arms || [0.3 + legA * 0.9, 0.3 - legA * 0.9];
  const parts = [];
  // legs
  const leg = (sx, a) => { const hx = sx * 17, hy = -22; parts.push(pCap(hx, hy, hx + Math.sin(a) * 24, hy + Math.cos(a) * 22, 15)); };
  if (!o.noLegs) { leg(-1, legA); leg(1, -legA); }
  // body + head + ears
  parts.push(pEllipse(0, -62, 54, 56));
  const hy = -160, hr = 74;
  parts.push(pCircle(-hr * 0.66, hy - hr * 0.72, 18), pCircle(hr * 0.66, hy - hr * 0.72, 18));
  parts.push(pEllipse(0, hy, hr * 1.04, hr * 0.92));
  if (o.pack) inked(pRR(-60, -120, 44, 82, 18), P.brown2, lw); // backpack peeking behind
  union(parts, col, lw);
  // vest
  // arms (each inked so they read in front of the body)
  const arm = (sx, a) => { // a: 0 = hanging down, PI/2 = straight out, PI = straight up
    const ax = sx * 46, ay = -96, L = o.armLen || 48;
    const p = pCap(ax, ay, ax + sx * Math.sin(a) * L, ay + Math.cos(a) * L, 14);
    inked(p, null, lw * 2); g.fillStyle = col; p(); g.fill();
  };
  if (!o.noArms) { arm(-1, armA[0]); arm(1, armA[1]); }
  // accessories on the head
  if (o.cap) { inked(() => { g.beginPath(); g.ellipse(0, hy - 20, hr * 1.02, hr * 0.7, 0, Math.PI * 1.02, Math.PI * 1.98); g.closePath(); }, o.cap === true ? '#F3DDB5' : o.cap, lw); }
  if (o.hat) {
    inked(pEllipse(0, hy - hr * 0.62, hr * 1.25, 16), '#B48A55', lw);
    inked(() => { g.beginPath(); g.ellipse(0, hy - hr * 0.62, hr * 0.78, hr * 0.62, 0, Math.PI, TAU); g.closePath(); }, '#C9A06A', lw);
    g.fillStyle = '#7A5530'; g.fillRect(-hr * 0.78, hy - hr * 0.62 - 14, hr * 1.56, 10);
  }
  if (o.grad) {
    inked(() => { g.beginPath(); g.moveTo(-hr * 0.95, hy - hr * 0.95); g.lineTo(0, hy - hr * 1.3); g.lineTo(hr * 0.95, hy - hr * 0.95); g.lineTo(0, hy - hr * 0.62); g.closePath(); }, '#2B2B33', lw);
    g.strokeStyle = P.yellow; g.lineWidth = 5; line(hr * 0.5, hy - hr * 0.95, hr * 0.62, hy - hr * 0.45);
  }
  g.save(); g.translate(0, hy + 6); g.scale(1.1, 1.1); face(0, 0, o.face || 'calm', o.blink || 0, o.look || 0, col === P.white); g.restore();
  g.restore();
}
function face(x, y, kind, blink, look, blush) {
  g.save(); g.translate(x + look * 10, y);
  g.fillStyle = P.ink; g.strokeStyle = P.ink; g.lineCap = 'round'; g.lineJoin = 'round';
  const ex = 24, ey = -6;
  const dots = (r = 6.5) => {
    if (blink > 0.5) { g.lineWidth = 5; line(-ex - 7, ey, -ex + 7, ey); line(ex - 7, ey, ex + 7, ey); return; }
    circle(-ex, ey, r, P.ink); circle(ex, ey, r, P.ink);
  };
  const mouthW = () => { // ω
    g.lineWidth = 5; g.beginPath(); g.arc(-7, 18, 7, 0.1, Math.PI - 0.1); g.stroke(); g.beginPath(); g.arc(7, 18, 7, 0.1, Math.PI - 0.1); g.stroke();
  };
  const nose = () => { g.beginPath(); g.ellipse(0, 9, 7, 5, 0, 0, TAU); g.fill(); };
  if (kind === 'scared') {
    for (const sx of [-1, 1]) { inked(pCircle(sx * ex, ey - 2, 14), P.white, 4); circle(sx * ex + 2, ey, 5, P.ink); }
    g.lineWidth = 4.5; g.beginPath(); for (let i = 0; i <= 6; i++) { const xx = -16 + i * 5.3; i ? g.lineTo(xx, 26 + (i % 2 ? -4 : 3)) : g.moveTo(xx, 26); } g.stroke();
    nose();
    g.fillStyle = '#8FD0FF'; g.strokeStyle = P.ink; g.lineWidth = 3;
    for (const [dx, dy] of [[-58, -30], [52, -40]]) { g.beginPath(); g.moveTo(dx, dy - 12); g.quadraticCurveTo(dx + 9, dy + 4, dx, dy + 8); g.quadraticCurveTo(dx - 9, dy + 4, dx, dy - 12); g.fill(); g.stroke(); }
  } else if (kind === 'happy') {
    g.lineWidth = 5; g.beginPath(); g.arc(-ex, ey + 4, 8, Math.PI * 1.15, Math.PI * 1.85); g.stroke(); g.beginPath(); g.arc(ex, ey + 4, 8, Math.PI * 1.15, Math.PI * 1.85); g.stroke();
    nose();
    inked(() => { g.beginPath(); g.moveTo(-12, 17); g.quadraticCurveTo(0, 40, 12, 17); g.closePath(); }, '#FF6F7F', 4);
  } else if (kind === 'meh') {
    g.lineWidth = 5; line(-ex - 9, ey, -ex + 7, ey + 2); line(ex - 7, ey + 2, ex + 9, ey);
    g.lineWidth = 3; line(-ex - 10, ey - 10, -ex + 6, ey - 13); line(ex - 6, ey - 13, ex + 10, ey - 10);
    nose(); g.lineWidth = 4.5; line(-6, 22, 6, 22);
  } else if (kind === 'firm') {
    g.lineWidth = 5; line(-ex - 10, ey - 16, -ex + 8, ey - 10); line(ex - 8, ey - 10, ex + 10, ey - 16);
    dots(6); nose(); mouthW();
  } else if (kind === 'shout') {
    dots(6.5); nose();
    inked(pEllipse(0, 28, 11, 13), '#FF6F7F', 4);
  } else { dots(); nose(); mouthW(); }
  if (blush && kind !== 'scared' && kind !== 'meh') { g.fillStyle = P.blush; g.beginPath(); g.ellipse(-ex - 16, 16, 11, 7, 0, 0, TAU); g.ellipse(ex + 16, 16, 11, 7, 0, 0, TAU); g.fill(); }
  g.restore();
}
// orange life vest over the bear's body (bear-local coords)
function heart(x, y, s, fill = P.red) {
  inked(() => {
    g.beginPath(); g.moveTo(x, y + 30 * s);
    g.bezierCurveTo(x - 60 * s, y - 10 * s, x - 30 * s, y - 50 * s, x, y - 22 * s);
    g.bezierCurveTo(x + 30 * s, y - 50 * s, x + 60 * s, y - 10 * s, x, y + 30 * s); g.closePath();
  }, fill, LW * Math.min(1, s));
}
function check(x, y, s, p) {
  if (p <= 0) return;
  inked(pCircle(x, y, 46 * s * Ease.outBack(clamp(p * 1.6), 2)), P.green2, LW);
  const q = clamp((p - 0.2) / 0.5);
  if (q > 0) { g.strokeStyle = P.white; g.lineWidth = 12 * s; g.lineCap = 'round'; g.lineJoin = 'round'; polyPartial([[x - 20 * s, y + 2 * s], [x - 5 * s, y + 18 * s], [x + 22 * s, y - 16 * s]], q); }
}

/* ============================================================
   PROPS for this piece — phone & messenger, documents, calendar,
   calculator, snow, house, banknotes, tablet, call buttons, link card
   ============================================================ */
// falling snow over the whole frame (deterministic)
function snow(t, n = 90, a = 1, seed = 7, sp = 1) {
  g.fillStyle = `rgba(255,255,255,${0.85 * a})`;
  for (let i = 0; i < n; i++) {
    const r = lerp(2.5, 7, rnd(i, seed)), v = lerp(40, 120, rnd(i, seed + 1)) * (r / 5) * sp;
    const y = fract(rnd(i, seed + 2) + (t * v) / (H + 40)) * (H + 40) - 20;
    const x = fract(rnd(i, seed + 3) + Math.sin(t * 0.6 + i) * 0.01) * W + Math.sin(t * 1.3 + i * 1.7) * 18;
    g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
  }
}
// smartphone. content(fw, fh) draws the screen in local coords (0,0)-(fw,fh)
function phone(x, y, s, rot, content, o = {}) {
  g.save(); g.translate(x, y); g.rotate(rot || 0); g.scale(s, s);
  const w = 360, h = 720;
  hardShadow(() => { g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 54); g.fill(); }, 16, 16);
  inked(pRR(-w / 2, -h / 2, w, h, 54), o.body || '#2B2D36', LW * 1.2);
  g.save(); g.beginPath(); g.roundRect(-w / 2 + 16, -h / 2 + 16, w - 32, h - 32, 40); g.clip();
  g.translate(-w / 2 + 16, -h / 2 + 16);
  g.fillStyle = o.screen || '#B9CCE0'; g.fillRect(0, 0, w - 32, h - 32);
  if (content) content(w - 32, h - 32);
  g.restore();
  g.fillStyle = '#111'; g.beginPath(); g.roundRect(-46, -h / 2 + 26, 92, 22, 11); g.fill();
  g.restore();
}
// messenger screen: header with a name, then bubbles [{me, text, a}] stacked from the top
function chatScreen(fw, fh, name, msgs, t, o = {}) {
  g.fillStyle = '#B9CCE0'; g.fillRect(0, 0, fw, fh);
  g.fillStyle = '#A8BDD3'; g.fillRect(0, 0, fw, 92);
  text('‹', 26, 58, { size: 44, w: 500, color: P.ink });
  text(name, fw / 2, 60, { size: 30, w: 800, color: P.ink });
  let y = 118;
  for (const m of msgs) {
    if (m.a <= 0) continue;
    setFont(25, 700, 0);
    const lines = m.text.split('\n');
    const bw = Math.min(fw - 90, Math.max(...lines.map((l) => g.measureText(l).width)) + 34), bh = lines.length * 33 + 22;
    const bx = m.me ? fw - 18 - bw : 70, sc = Ease.outBack(clamp(m.a), 2);
    g.save(); g.translate(bx + (m.me ? bw : 0), y); g.scale(sc, sc); g.translate(-(bx + (m.me ? bw : 0)), -y);
    if (!m.me) { inked(pCircle(40, y + 22, 21), '#E7EDF4', 3); g.fillStyle = '#8B9BB0'; g.beginPath(); g.arc(40, y + 16, 7, 0, TAU); g.fill(); g.beginPath(); g.arc(40, y + 34, 12, Math.PI, TAU); g.fill(); }
    g.fillStyle = m.me ? P.yellow : P.white; g.beginPath(); g.roundRect(bx, y, bw, bh, 18); g.fill();
    if (m.alarm) { g.strokeStyle = P.red; g.lineWidth = 4; g.stroke(); }
    lines.forEach((l, k) => text(l, bx + 17, y + 27 + k * 33, { size: 25, w: 700, align: 'left', color: P.ink }));
    g.restore();
    y += bh + 16;
  }
  if (o.typing) { // typing dots
    const bx = 70; g.fillStyle = P.white; g.beginPath(); g.roundRect(bx, y, 90, 44, 18); g.fill();
    for (let k = 0; k < 3; k++) circle(bx + 24 + k * 21, y + 22, 6, `rgba(30,30,36,${0.3 + 0.6 * clamp(Math.sin(t * 8 - k) * 0.5 + 0.5)})`);
  }
  // input bar
  g.fillStyle = '#F4F6F9'; g.fillRect(0, fh - 70, fw, 70);
  g.fillStyle = P.white; g.beginPath(); g.roundRect(54, fh - 56, fw - 120, 42, 21); g.fill();
}
// a sheet of paper with a title and grey text lines
function doc(x, y, w, h, title, rot = 0, o = {}) {
  g.save(); g.translate(x, y); g.rotate(rot);
  if (o.s != null) g.scale(o.s, o.s);
  hardShadow(() => { g.fillRect(-w / 2, -h / 2, w, h); }, 10, 10);
  inked(() => { g.beginPath(); g.rect(-w / 2, -h / 2, w, h); }, o.fill || P.white, 5);
  const ts = o.ts || Math.min(34, w * 0.1);
  if (title) text(title, 0, -h / 2 + ts * 1.25, { size: ts, w: 800, color: P.ink });
  g.fillStyle = 'rgba(29,30,36,0.18)';
  const n = o.lines == null ? Math.floor((h - ts * 2.6) / 22) : o.lines;
  for (let i = 0; i < n; i++) g.fillRect(-w / 2 + 26, -h / 2 + ts * 2.4 + i * 22, (w - 52) * (i % 4 === 3 ? 0.6 : 1), 8);
  if (o.body) o.body(w, h);
  g.restore();
}
// desk calendar: binder rings, red top, a big label
function calendar(x, y, s, big, small, o = {}) {
  g.save(); g.translate(x, y); g.rotate(o.rot || 0); g.scale(s, s);
  hardShadow(() => { g.beginPath(); g.roundRect(-110, -100, 220, 220, 16); g.fill(); }, 10, 10);
  inked(pRR(-110, -100, 220, 220, 16), P.white, 6);
  g.save(); g.beginPath(); g.roundRect(-110, -100, 220, 220, 16); g.clip(); g.fillStyle = o.top || P.red; g.fillRect(-110, -100, 220, 56); g.restore();
  inked(pRR(-110, -100, 220, 220, 16), null, 6);
  for (let k = -1; k <= 1; k += 2) { g.fillStyle = P.ink; g.beginPath(); g.roundRect(k * 55 - 8, -118, 16, 38, 8); g.fill(); }
  if (small) text(small, 0, -70, { size: 28, w: 800, color: P.white });
  text(big, 0, 34, { size: o.size || 76, f: 'disp', color: P.ink });
  g.restore();
}
// calculator with a display string
function calculator(x, y, s, disp, o = {}) {
  g.save(); g.translate(x, y); g.rotate(o.rot || 0); g.scale(s, s);
  hardShadow(() => { g.beginPath(); g.roundRect(-160, -230, 320, 460, 30); g.fill(); }, 12, 12);
  inked(pRR(-160, -230, 320, 460, 30), '#3A3F4D', LW);
  inked(pRR(-130, -200, 260, 100, 14), '#C9E8C0', 5);
  numText(disp, 115, -128, { size: disp.length > 7 ? 46 : 60, w: 800, align: 'right', color: '#16301A' });
  const keys = ['7', '8', '9', '−', '4', '5', '6', '+', '1', '2', '3', '=', '0', '.', 'C', '÷'];
  keys.forEach((k, i) => {
    const cx = -100 + (i % 4) * 67, cy = -40 + Math.floor(i / 4) * 64, on = o.press === k;
    inked(pRR(cx - 26, cy - 24 + (on ? 4 : 0), 52, 46, 10), k === '=' ? P.orange : on ? P.yellow : '#E8EAF0', 4);
    text(k, cx, cy + (on ? 4 : 0), { size: 26, w: 800, color: P.ink });
  });
  g.restore();
}
// small house with a snowy roof and a lit window
function house(x, y, s, o = {}) {
  g.save(); g.translate(x, y); g.scale(s, s);
  inked(() => { g.beginPath(); g.rect(-120, -150, 240, 150); }, o.wall || '#E9DCC8', LW);
  inked(() => { g.beginPath(); g.moveTo(-160, -140); g.lineTo(0, -270); g.lineTo(160, -140); g.closePath(); }, o.roof || '#8E4B3C', LW);
  inked(() => { g.beginPath(); g.moveTo(-168, -136); g.quadraticCurveTo(-90, -175, 0, -280); g.quadraticCurveTo(90, -175, 168, -136); g.quadraticCurveTo(80, -165, 0, -250); g.quadraticCurveTo(-80, -165, -168, -136); g.closePath(); }, P.white, LW * 0.8);
  const lit = o.lit == null ? 1 : o.lit;
  inked(pRR(-90, -115, 70, 64, 6), `rgba(255,${200 + 30 * lit},${110 + 40 * lit},${0.35 + 0.65 * lit})`, 5);
  inked(pRR(30, -100, 56, 100, 6), '#6E4A2E', 5);
  g.strokeStyle = P.ink; g.lineWidth = 4; line(-55, -115, -55, -51); line(-90, -83, -20, -83);
  if (lit > 0.3) { g.globalAlpha = 0.25 * lit; circle(-55, -83, 70, P.warm); g.globalAlpha = 1; }
  g.restore();
}
// a banknote
function bill(x, y, s, rot) {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s);
  inked(pRR(-80, -40, 160, 80, 8), '#9ED39A', 4);
  inked(pCircle(0, 0, 22), '#C9EBC5', 3);
  text('₩', 0, 2, { size: 28, w: 900, color: '#2E6B33' });
  g.restore();
}
// tablet with a stylus; content(fw, fh) draws the screen
function tablet(x, y, s, content, o = {}) {
  g.save(); g.translate(x, y); g.rotate(o.rot || 0); g.scale(s, s);
  const w = 1200, h = 820;
  hardShadow(() => { g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 50); g.fill(); }, 18, 18);
  inked(pRR(-w / 2, -h / 2, w, h, 50), '#2B2D36', LW * 1.3);
  g.save(); g.beginPath(); g.rect(-w / 2 + 40, -h / 2 + 40, w - 80, h - 80); g.clip();
  g.translate(-w / 2 + 40, -h / 2 + 40);
  g.fillStyle = P.white; g.fillRect(0, 0, w - 80, h - 80);
  if (content) content(w - 80, h - 80);
  g.restore();
  g.restore();
}
function stylus(x, y, s, rot = -0.6) {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s);
  inked(() => { g.beginPath(); g.moveTo(0, 0); g.lineTo(16, -40); g.lineTo(16, -330); g.lineTo(-16, -330); g.lineTo(-16, -40); g.closePath(); }, '#F2F2F5', 5);
  g.fillStyle = P.ink; g.beginPath(); g.moveTo(0, 0); g.lineTo(6, -16); g.lineTo(-6, -16); g.closePath(); g.fill();
  g.restore();
}
// round call button: label inside, caption under, rings when ring>0
function callButton(x, y, s, num, cap, col, ring = 0, t = 0) {
  g.save(); g.translate(x, y); g.scale(s, s);
  if (ring > 0) for (let k = 0; k < 2; k++) {
    const f = fract(t * 1.6 + k * 0.5); g.globalAlpha = ring * (1 - f) * 0.7;
    g.strokeStyle = col; g.lineWidth = 8; g.beginPath(); g.arc(0, 0, 90 + f * 70, 0, TAU); g.stroke();
  }
  g.globalAlpha = 1;
  hardShadow(() => { g.beginPath(); g.arc(0, 0, 88, 0, TAU); g.fill(); }, 8, 8);
  inked(pCircle(0, 0, 88), col, LW);
  const wob = ring > 0 ? Math.sin(t * 40) * 0.12 * ring : 0;
  g.save(); g.rotate(wob); text('☎', 0, -34, { size: 40, w: 800, color: P.white }); g.restore();
  text(num, 0, 22, { size: num.length > 4 ? 44 : 58, f: 'num', color: P.white });
  if (cap) text(cap, 0, 130, { size: 34, w: 800, color: P.ink, outline: 10, ocol: P.white });
  g.restore();
}
// airplane-mode toggle
function airToggle(x, y, s, on) {
  g.save(); g.translate(x, y); g.scale(s, s);
  hardShadow(() => { g.beginPath(); g.roundRect(-150, -70, 300, 140, 70); g.fill(); }, 8, 8);
  inked(pRR(-150, -70, 300, 140, 70), on > 0.5 ? P.orange : '#C8CDD6', LW);
  const kx = lerp(-80, 80, Ease.outBack(clamp(on), 1.6));
  inked(pCircle(kx, 0, 56), P.white, LW);
  text('✈', kx, 2, { size: 54, w: 800, color: on > 0.5 ? P.orange : P.grey2 });
  g.restore();
}
// a red no-entry / stop hand sign
function stopSign(x, y, s, p = 1) {
  if (p <= 0) return;
  g.save(); g.translate(x, y); g.scale(s * p, s * p);
  hardShadow(() => { g.beginPath(); for (let i = 0; i < 8; i++) { const a = Math.PI / 8 + i * Math.PI / 4; g.lineTo(Math.cos(a) * 120, Math.sin(a) * 120); } g.closePath(); g.fill(); }, 10, 10);
  inked(() => { g.beginPath(); for (let i = 0; i < 8; i++) { const a = Math.PI / 8 + i * Math.PI / 4; g.lineTo(Math.cos(a) * 120, Math.sin(a) * 120); } g.closePath(); }, P.red, LW);
  text('멈춤', 0, 4, { size: 62, f: 'disp', color: P.white });
  g.restore();
}
// red X drawn with two strokes, progress p
function redX(x, y, r, p, lw = 26) {
  if (p <= 0) return;
  g.strokeStyle = P.redX; g.lineWidth = lw; g.lineCap = 'round';
  const a = clamp(p * 2), b = clamp(p * 2 - 1);
  line(x - r, y - r, x - r + 2 * r * a, y - r + 2 * r * a);
  if (b > 0) line(x + r, y - r, x + r - 2 * r * b, y - r + 2 * r * b);
}
// highlighter circle drawn around a point (hand-drawn ellipse), progress p
function markCircle(x, y, rx, ry, p, col = P.red, lw = 10) {
  if (p <= 0) return;
  g.strokeStyle = col; g.lineWidth = lw; g.lineCap = 'round';
  g.beginPath();
  const n = 48, end = Math.floor(n * 1.15 * clamp(p));
  for (let i = 0; i <= end; i++) { const a = -2.2 + (i / n) * TAU; const k = 1 + i / n * 0.08; i ? g.lineTo(x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k) : g.moveTo(x + Math.cos(a) * rx, y + Math.sin(a) * ry); }
  g.stroke();
}
// clock face with a spinning hand
function clock(x, y, r, t, sp = 1) {
  inked(pCircle(x, y, r), P.white, LW);
  g.strokeStyle = P.ink; g.lineCap = 'round';
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; g.lineWidth = 6; line(x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.8, x + Math.cos(a) * r * 0.9, y + Math.sin(a) * r * 0.9); }
  g.lineWidth = 12; const a1 = t * sp * 2 - Math.PI / 2; line(x, y, x + Math.cos(a1) * r * 0.7, y + Math.sin(a1) * r * 0.7);
  g.lineWidth = 14; const a2 = t * sp * 0.2 - Math.PI / 2; line(x, y, x + Math.cos(a2) * r * 0.45, y + Math.sin(a2) * r * 0.45);
  circle(x, y, 10, P.ink);
}
