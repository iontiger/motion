'use strict';
/* ============================================================
   SCORE: engraves the recorded notes (heads, stems, beams, ledger lines, accidentals).
   Positions are in staff spaces: y = 0 is the middle line, +2 / -2 the outer lines.
   ============================================================ */
// spelling in G minor: pitch class -> [letter step from C, accidental to print ('' when the key signature has it)]
const SPELL = [[0, ''], [0, '#'], [1, ''], [2, ''], [2, 'n'], [3, ''], [3, '#'], [4, ''], [5, 'b'], [5, ''], [6, ''], [6, 'n']];
const MID = [6 + 4 * 7, 1 + 3 * 7]; // B4 and D3 sit on the middle lines
const GLYPH = { treble: '\uE050', bass: '\uE062', b: '\uE260', n: '\uE261', '#': '\uE262', 3: '\uE083', 4: '\uE084' };

const MARKS = [0, 1].map((k) => {
  const src = NOTES.filter((n) => (n[2] >= 60 ? 0 : 1) === k).map(([t, d, p, v]) => { const [l, acc] = SPELL[p % 12]; return { k, t, d, p, v, acc, y: (l + (Math.floor(p / 12) - 1) * 7 - MID[k]) / 2 }; }).filter((n) => Math.abs(n.y) < 7);
  const groups = []; for (const n of src) { const g = groups[groups.length - 1]; if (g && n.t - g.t < 0.06) g.n.push(n); else groups.push({ t: n.t, n: [n] }); }
  const heads = src, stems = [], beams = [], ledgers = [], accs = [];
  let prevBar = {}, bi = 0;
  for (const g of groups) {
    g.n.sort((a, b) => a.y - b.y); g.lo = g.n[0].y; g.hi = g.n[g.n.length - 1].y; g.long = Math.max(...g.n.map((n) => n.d));
    g.n.forEach((n, i) => { n.dx = i && n.y - g.n[i - 1].y < 0.75 && !g.n[i - 1].dx ? SP * 1.12 : 0; n.open = n.d > 0.85; });
    for (let y = 3; y <= g.hi + 0.01; y++) ledgers.push({ t: g.t, y }); for (let y = -3; y >= g.lo - 0.01; y--) ledgers.push({ t: g.t, y });
    while (bi < BARS.length && BARS[bi] <= g.t + 0.05) { bi++; prevBar = {}; }
    g.n.forEach((n) => { if (n.acc && prevBar[n.y] !== n.acc) { accs.push({ t: g.t, y: n.y, dx: -SP * (1.35 + (accs.length && accs[accs.length - 1].t === g.t ? 1 : 0)), c: n.acc }); prevBar[n.y] = n.acc; } });
  }
  // beam together what falls inside one beat (a quarter of the recorded bar)
  const cell = (t) => { let i = BARS.findIndex((b) => b > t + 0.05); if (i < 0) i = BARS.length; const a = BARS[Math.max(0, i - 1)], z = BARS[i] || a + 2.4; return i * 4 + Math.floor(((t + 0.05 - a) / (z - a)) * 4); };
  for (let i = 0; i < groups.length;) {
    let j = i + 1; const c = cell(groups[i].t); while (j < groups.length && cell(groups[j].t) === c && j - i < 4) j++;
    const q = groups.slice(i, j), up = q.reduce((s, g) => s + g.lo + g.hi, 0) / q.length < 0, sg = up ? 1 : -1, x = SP * 0.6 * sg;
    const tip = (g) => (up ? g.hi : g.lo) + sg * 3.2;
    if (q.length === 1) { if (q[0].long < 1.6) stems.push({ t: q[0].t, dx: x, a: up ? q[0].lo : q[0].hi, b: tip(q[0]) }); } else {
      const A = q[0], B = q[q.length - 1]; let y0 = tip(A), y1 = tip(B); const m = clamp(y1 - y0, -1.2, 1.2); if (up) { y0 = Math.max(y0, y1 - m); y1 = y0 + m; } else { y0 = Math.min(y0, y1 - m); y1 = y0 + m; }
      let push = 0; q.forEach((g) => { const u = (g.t - A.t) / (B.t - A.t); push = Math.max(push, sg * ((up ? g.hi : g.lo) + sg * 2.4 - lerp(y0, y1, u))); }); y0 += sg * push; y1 += sg * push;
      q.forEach((g, n) => { const y = lerp(y0, y1, (g.t - A.t) / (B.t - A.t)); stems.push({ t: g.t, dx: x, a: up ? g.lo : g.hi, b: y }); if (n) { const p = q[n - 1]; beams.push({ t0: p.t, t1: g.t, dx: x, y0: lerp(y0, y1, (p.t - A.t) / (B.t - A.t)), y1: y }); } });
    }
    i = j;
  }
  return { heads, stems, beams, ledgers, accs };
});
// the dance bar is 3/4: two of them in each recorded bar
const BARLINES = BARS.flatMap((b, i) => [b, (b + (BARS[i + 1] || b + 2.4)) / 2]).filter((t) => t < 186.2);
// how loud each hand is sounding (0..1), for the light on the floor
function loud(k, t) { let v = 0; for (const n of MARKS[k].heads) { if (n.t > t) break; if (t - n.t < 1.6) v += n.v * Math.exp(-(t - n.t) * 3.4); } return clamp(v / 2.2); }
