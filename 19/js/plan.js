'use strict';
/* ============================================================
   PLAN: how each sung line is cut into shots.
   [kind, palette, 'ROW / ROW' (words in sung order, *word = italic), options]
   options: tr U D L R star cut (how it enters) · edge + a (shape of the line between rows) · acc (letter accordion)
            blk (row colours) · rot (vertical type) · lens · slice · warp · zoomO · sparks · rh (row height factors)
   ============================================================ */
const LINES = [
  /* Verse 1 */
  [['flex', 'red', 'AT / S-LEADER', { tr: 'U' }], ['flex', 'ivory', 'DENTAL / HOSPITAL', { tr: 'L', edge: 'cross', a: 0.5 }], ['flex', 'pine', 'THE *SEASON\'S / DRAWING / NEAR', { tr: 'D', edge: 'sin', a: 0.55 }]],
  [['flex', 'blush', 'A LITTLE / *EXTRA / KINDNESS', { tr: 'R', edge: 'smile', a: 0.6 }], ['flex', 'red', 'MAKES THE / BUSIEST / DAY', { tr: 'U', slice: 1, blk: ['red', 'ivory', 'bord'] }], ['flex', 'ice', 'FEEL / CLEAR', { tr: 'star', acc: 0.4 }]],
  [['marq', 'bord', 'FOR EVERY PATIENT / *EVERY *HAND / THAT HELPS / ALONG THE WAY', { tr: 'L', ang: -0.16 }]],
  [['ribbon', 'ivory', 'WE\'RE *SENDING / THANKS', { tr: 'U', blk: ['red', 'pine'] }], ['flex', 'red', 'AND / CHRISTMAS / *CHEER', { tr: 'R', edge: 'arch', a: 0.55, sparks: 7 }], ['fan', 'gold', 'TO BRIGHTEN', { tr: 'star', rays: '#E9C87C', rin: 210 }], ['flex', 'pine', '*UP / YOUR DAY', { tr: 'U', edge: 'up', a: 0.6 }]],
  /* Pre-chorus */
  [['flex', 'blush', 'TAKE A / BREATH', { tr: 'D', warp: 'breath', acc: 0.08 }], ['rings', 'noir', 'THE YEAR / *TURNS / ROUND', { tr: 'L' }]],
  [['ribbon', 'ice', 'GOOD / *WISHES', { tr: 'U', blk: ['red', 'pine'] }], ['flex', 'pine', 'TRAVEL / THROUGH', { tr: 'L', edge: 'up', a: 0.8, blk: ['pine', 'ivory'] }], ['flex', 'bord', 'THIS / TOWN', { tr: 'U', edge: 'steps', sn: 4, a: 1.1, blk: ['blush', 'bord'], rh: [0.8, 1.2], sparks: 6 }]],
  /* Chorus 1 */
  [['flex', 'red', 'MERRY', { tr: 'star', acc: 0.62 }], ['flex', 'ivory', 'CHRISTMAS', { tr: 'L', acc: 0.62 }], ['flex', 'pine', '*HAPPY / NEW / YEAR', { tr: 'U', edge: 'sin', a: 0.6, wk: 1.2, sparks: 8 }]],
  [['flex', 'blush', 'MAY GOOD / HEALTH', { tr: 'R', edge: 'down', a: 0.6, blk: ['blush', 'red'] }], ['flex', 'ivory', 'AND JOY / BE HERE', { tr: 'D', lens: { pal: 'red', d: 0.15, amp: 0.55 } }]],
  [['flex', 'noir', 'S-LEADER', { tr: 'U', acc: 0.5, sparks: 9 }], ['fan', 'gold', 'SHINE', { tr: 'star', rays: '#EBCB82', rin: 230 }], ['flex', 'bord', 'WITH *HEARTS / SINCERE', { tr: 'L', edge: 'smile', a: 0.7 }]],
  [['flex', 'red', 'BIG / HOPE / FOR', { tr: 'D', edge: 'cross', a: 0.5 }], ['roll', 'ivory', 'TWENTY TWENTY SEVEN', { tr: 'U', digits: '2027', blk: ['ivory', 'red', 'pine', 'gold'] }], ['flex', 'ivory', 'LET\'S / BEGIN / *AGAIN', { tr: 'L', edge: 'sin', a: 0.5, wk: 0.8 }]],
  [['tree', 'red', 'MERRY / CHRISTMAS / *HAPPY / NEW YEAR', { tr: 'star', tone: '#B70F2A' }]],
  [['flex', 'pine', '*HOPE / IS', { tr: 'U', zoomO: 1, rh: [1.5, 0.8] }], ['grow', 'pine', 'GROWING', { tr: 'cut', sp: 1 }], ['grow', 'blush', 'YEAR BY YEAR', { tr: 'D', blk: ['blush', 'red', 'ivory', 'bord'] }]],
  /* Verse 2 */
  [['flex', 'ice', 'THROUGH / *CAREFUL / WORK', { tr: 'L', edge: 'up', a: 0.45 }], ['flex', 'bord', 'AND / *THOUGHTFUL / WORDS', { tr: 'U', edge: 'smile', a: 0.5 }], ['flex', 'gold', 'WE\'VE MADE / IT THROUGH / *TOGETHER', { tr: 'R', edge: 'sin', a: 0.6 }]],
  [['flex', 'red', 'NOW LET / THE / *HOLIDAYS', { tr: 'D', slice: 1 }], ['flex', 'ivoryP', 'BRING / REST', { tr: 'star', warp: 'breath', acc: 0.3 }], ['flex', 'blush', 'AND / *WARMER', { tr: 'U', edge: 'sin', a: 0.6, rh: [0.7, 1] }], ['fan', 'red', 'DAYS', { tr: 'star', rays: '#D02A44', rin: 230 }], ['marq', 'pine', 'AHEAD / *FOREVER', { tr: 'L', ang: 0.13, sp: 240, blk: ['pine', 'ivory'] }]],
  [['flex', 'red', 'A SMILE', { tr: 'U', warp: 'smile', acc: 0.1, foc: 0.75 }], ['flex', 'noir', 'SHARED IN / THE / HALLWAY', { tr: 'star', warp: 'hall' }], ['ribbon', 'blush', 'A *PROMISE / KEPT / WITH CARE', { tr: 'R', blk: ['red', 'ivory', 'pine'] }]],
  [['flex', 'red', 'MAY EVERY / HOME', { tr: 'D', edge: 'roof', a: 1.05, blk: ['bord', 'red'], rh: [1, 1.25] }], ['flex', 'ice', 'FIND / PEACE', { tr: 'L', acc: 0.4 }], ['flex', 'red', 'AND / JOY', { tr: 'U', warp: 'pump', blk: ['ivory', 'red'], rh: [0.45, 1.4], sparks: 8 }], ['marq', 'pineB', 'WITH / *PLENTY / LEFT TO / SHARE', { tr: 'R', sp: 260 }]],
  /* Pre-chorus 2 */
  [['flex', 'gold', 'TAKE A / BREATH', { tr: 'star', warp: 'breath', acc: 0.08 }], ['rings', 'red', 'THE YEAR / *TURNS / ROUND', { tr: 'U' }]],
  [['ribbon', 'bord', 'GOOD / *WISHES', { tr: 'L', blk: ['ivory', 'red'] }], ['flex', 'blush', 'TRAVEL / THROUGH', { tr: 'R', edge: 'down', a: 0.8, blk: ['blush', 'pine'] }], ['flex', 'pine', 'THIS / TOWN', { tr: 'U', edge: 'steps', sn: 4, a: 1.1, blk: ['gold', 'pine'], rh: [0.8, 1.2], sparks: 6 }]],
  /* Chorus 2 */
  [['flex', 'ivory', 'MERRY', { tr: 'star', acc: 0.62, rot: 0 }], ['flex', 'red', 'CHRIST|MAS', { tr: 'D', acc: 0.5, edge: 'cross', a: 0.4 }], ['fan', 'pine', '*HAPPY', { tr: 'R', rays: '#154A3B', rin: 210 }], ['flex', 'blush', 'NEW / YEAR', { tr: 'U', edge: 'cross', a: 0.6, blk: ['blush', 'red'] }]],
  [['flex', 'gold', 'MAY GOOD / HEALTH', { tr: 'U', edge: 'sin', a: 0.7 }], ['flex', 'pine', 'AND JOY / BE HERE', { tr: 'L', lens: { pal: 'blush', d: 0.15, ph: 2, amp: 0.55 } }]],
  [['flex', 'red', 'S-LEADER', { tr: 'D', acc: 0.5, slice: 1 }], ['rings', 'gold', 'SHINE', { tr: 'star' }], ['flex', 'ivory', 'WITH *HEARTS / SINCERE', { tr: 'R', edge: 'arch', a: 0.7 }]],
  [['flex', 'blush', 'BIG / *HOPE / FOR', { tr: 'U', edge: 'smile', a: 0.5 }], ['roll', 'red', 'TWENTY TWENTY SEVEN', { tr: 'L', digits: '2027', blk: ['red', 'blush', 'bord', 'ivory'] }], ['flex', 'pine', 'LET\'S / BEGIN / *AGAIN', { tr: 'D', edge: 'cross', a: 0.6 }]],
  [['tree', 'ivoryP', 'MERRY / *CHRISTMAS / MERRY / *CHRISTMAS / HAPPY NEW YEAR', { tr: 'star', tone: '#F1E6D4', star: '#C4122F' }]],
  [['flex', 'red', 'HOPE / IS', { tr: 'U', zoomO: 1, rh: [1.5, 0.8] }], ['grow', 'red', 'GROWING', { tr: 'cut' }], ['grow', 'pine', 'YEAR BY YEAR', { tr: 'L', blk: ['pine', 'gold', 'bord', 'blush'] }]],
  /* Bridge */
  [['flex', 'noir', 'FOR EVERY / NEW', { tr: 'star', acc: 0.1 }], ['flex', 'ivory', '*BEGINNING', { tr: 'L', acc: 0.55 }]],
  [['flex', 'noir', 'FOR EVERY / *DREAM', { tr: 'U', edge: 'sin', a: 0.7, wk: 0.7, ws: 1.2 }], ['flex', 'bord', 'IN VIEW', { tr: 'D', lens: { pal: 'gold', R: 360, x: 200, ph: 1 } }]],
  [['flex', 'red', 'MAY', { tr: 'L', acc: 0.3 }], ['roll', 'ivory', 'TWENTY SEVEN', { tr: 'U', digits: '27', blk: ['ivory', 'pine'] }], ['ribbon', 'gold', 'BRING US', { tr: 'R', blk: ['bord'] }]],
  [['flex', 'pine', 'MORE / *GOOD', { tr: 'D', edge: 'cross', a: 0.7, blk: ['pine', 'blush'] }], ['flex', 'red', 'WE CAN / DO', { tr: 'U', zoomO: 1, rh: [0.7, 1.4] }]],
  /* Final chorus */
  [['flex', 'red', 'MERRY / *CHRISTMAS', { tr: 'cut', acc: 0.4, edge: 'sin', a: 0.6 }], ['flex', 'ivory', '*MERRY / CHRISTMAS', { tr: 'R', acc: 0.4, edge: 'cross', a: 0.6 }], ['flex', 'pine', 'HAPPY / NEW YEAR', { tr: 'D', edge: 'sin', a: 0.7, sparks: 9 }], ['flex', 'gold', '*HAPPY / NEW YEAR', { tr: 'star', edge: 'arch', a: 0.6 }]],
  [['marq', 'bord', 'MAY GOOD / *HEALTH', { tr: 'U', ang: -0.12, sp: 300, blk: ['bord', 'blush'] }], ['flex', 'red', 'AND JOY / BE HERE', { tr: 'L', lens: { pal: 'ivory', d: 0.1, ph: 1, amp: 0.55 }, sparks: 5 }]],
  [['flex', 'ivory', 'S-LEADER', { tr: 'U', acc: 0.55 }], ['fan', 'red', 'SHINE', { tr: 'star', rays: '#D02A44', rin: 230 }], ['ribbon', 'pine', 'WITH *HEARTS / SINCERE', { tr: 'R', blk: ['red', 'ivory'] }]],
  [['flex', 'noir', 'BIG / HOPE / *FOR', { tr: 'D', edge: 'sin', a: 0.6 }], ['roll', 'gold', 'TWENTY TWENTY SEVEN', { tr: 'U', digits: '2027', blk: ['gold', 'pine', 'ivory', 'red'] }], ['flex', 'red', 'LET\'S / BEGIN / *AGAIN', { tr: 'star', warp: 'pump' }]],
  [['tree', 'pine', 'MERRY / *CHRISTMAS / HAPPY / NEW YEAR', { tr: 'star', tone: '#134536' }]],
  [['flex', 'blush', '*HOPE / IS', { tr: 'L', zoomO: 1, rh: [1.5, 0.8] }], ['grow', 'blush', 'GROWING', { tr: 'cut' }], ['grow', 'red', 'YEAR BY YEAR', { tr: 'U', blk: ['red', 'ivory', 'pine', 'gold'] }]],
  /* Outro */
  [['flex', 'noir', 'S- / LEADER', { tr: 'star', acc: 0.4, rh: [0.9, 1], sparks: 10 }], ['flex', 'red', 'MERRY / *CHRISTMAS', { tr: 'D', edge: 'sin', a: 0.7, acc: 0.3, lens: { pal: 'ivory', d: 1.2, amp: 0.55 } }]],
  [['flex', 'pine', '*HAPPY / NEW / YEAR', { tr: 'L', edge: 'cross', a: 0.6 }], ['flex', 'ivory', 'BIG / *HOPE', { tr: 'U', edge: 'smile', a: 0.8 }], ['marq', 'red', 'AHEAD', { tr: 'star', ang: -0.14, sp: 260, n: 5 }]],
];

/* ---------------- build the shot list ---------------- */
const SHOTS = [];
function addShot(k, pal, rows, words, t0, o) { // rows: 'A B / C'; words: [t, …] in reading order
  const sh = { k, pal, o, tr: o.tr || 'U', t0, t1: DUR, words: [], rows: [] };
  let n = 0;
  rows.split(' / ').forEach((r, i) => {
    const row = { i, h: (o.rh || [])[i] || 1, words: [] };
    for (const tok of r.split(' ')) { const f = tok[0] === '*' ? 'I' : 'R', s = f === 'I' ? tok.slice(1) : tok, w = { s, f, t: words[n++], next: Infinity, nat: natW(s, f) }; row.words.push(w); sh.words.push(w); }
    sh.rows.push(row);
  });
  if (n !== words.length) throw new Error(`plan: ${rows} has ${n} words, got ${words.length}`);
  sh.words.forEach((w, i) => { if (sh.words[i + 1]) w.next = sh.words[i + 1].t; });
  if (k === 'roll') o.land = (ws, c) => (ws.length === 3 ? ws[Math.max(0, c - 1)].t : ws[c].t);
  SHOTS.push(sh);
}
const tb = timeOf;
/* Intro: beats 0-20 */
addShot('flake', 'pine', 'S', [0], 0, { tr: 'cut', txt: 'SLEADER*'.replace('*', 'S'), sc: 1.05, rate: 1.05 });
addShot('flake', 'red', 'S', [tb(4)], tb(4) - LEAD, { tr: 'star', txt: 'MERRYXMAS', sc: 1.12, full: 1, dir: -1, r0: 0.26 });
addShot('flake', 'ivory', 'S', [tb(6)], tb(6) - LEAD, { tr: 'star', txt: 'JOYNOELS', sc: 1.25, full: 1, f: 'I' });
addShot('flex', 'bord', 'M E R R Y', [8, 9, 10, 11, 11.5].map(tb), tb(8) - LEAD, { tr: 'U', foc: 0.6 });
addShot('flex', 'ivory', 'C H R I S T / M A S', [12, 12.5, 13, 13.5, 14, 14.5, 15, 15.25, 15.5].map(tb), tb(12) - LEAD, { tr: 'L', foc: 0.45, edge: 'sin', a: 0.4 });
addShot('flex', 'gold', '& *HAPPY / NEW / YEAR', [16, 16.5, 17.5, 18.5].map(tb), tb(16) - LEAD, { tr: 'D', edge: 'sin', a: 0.5 });

LINES.forEach((line, li) => {
  const row = LYRICS[li].slice(1).map(([s, t]) => ({ s: s.toUpperCase(), t })); let i = 0;
  for (const [k, pal, rowsIn, o] of line) {
    let rows = rowsIn, times = [];
    for (const tok of rows.replace(/ \/ /g, ' ').split(' ')) {
      const parts = tok.replace('*', '').split('|'), src = row[i++];
      if (!src || src.s !== parts.join('')) throw new Error(`plan line ${li}: "${tok}" vs "${src && src.s}"`);
      const nx = row[i] ? row[i].t : src.t + 0.8; parts.forEach((_, q) => times.push(src.t + q * Math.min(0.42, (nx - src.t) * 0.5)));
    }
    rows = rows.replace(/\|/g, ' / ');
    addShot(k, pal, rows, times, times[0] - (o.tr === 'star' ? 0.2 : LEAD), o); // a star opens a little early so the word lands in full view
  }
  if (i !== row.length) throw new Error(`plan line ${li}: ${row.length - i} words left`);
});

/* Finale: the voice holds "ahead" to 165 s, then sings without words to 172.7 s */
const F0 = 287; // beat 287 = 164.3 s
addShot('flake', 'pine', 'S', [tb(F0 + 4)], tb(F0 + 4) - LEAD, { tr: 'star', txt: 'HOPEJOYS', sc: 1.2, full: 1 });
addShot('flake', 'red', 'S', [tb(F0 + 5)], tb(F0 + 5) - LEAD, { tr: 'star', txt: 'MERRYXMAS', sc: 1.2, full: 1, dir: -1, r0: 0.26, f: 'I' });
addShot('flake', 'gold', 'S', [tb(F0 + 6)], tb(F0 + 6) - LEAD, { tr: 'star', txt: 'SLEADERS', sc: 1.25, full: 1 });
addShot('tree', 'red', 'MERRY / *CHRISTMAS / HAPPY / NEW YEAR / 2027', [7, 7.5, 8, 8.5, 8.75, 9].map((b) => tb(F0 + b)), tb(F0 + 7) - LEAD, { tr: 'U', tone: '#B70F2A' });
addShot('flex', 'noir', 'S-LEADER / *MERRY *CHRISTMAS / & HAPPY NEW YEAR / 2027', [11, 11.5, 12, 12.5, 12.75, 13, 13.25, 13.5].map((b) => tb(F0 + b)), tb(F0 + 11) - LEAD, { tr: 'star', foc: 0.12, acc: 0.1, edge: 'sin', a: 0.35, foot: 66, credit: 1, sparks: 8 });
SHOTS.sort((a, b) => a.t0 - b.t0);
SHOTS.forEach((s, i) => { if (SHOTS[i + 1]) s.t1 = SHOTS[i + 1].t0; });

/* chapter marks for the scrubber */
const SECTS = []; { let last = ''; LYRICS.forEach((l) => { if (l[0] !== last && l[0] !== 'Pre-Chorus') { last = l[0]; SECTS.push({ name: l[0], t: l[1][1] }); } }); SECTS.unshift({ name: 'Intro', t: 0 }); }
