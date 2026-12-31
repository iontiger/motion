'use strict';
/* ============================================================
   FRAME: ground, scene, line, footer for one moment
   ============================================================ */
const PRE = 0.5; // the wash of a new ground crosses the page in half a beat
function lineAt(B) {
  let k = 0; while (k < SHAPES.length - 1 && B >= SHAPES[k + 1][0]) k++;
  const [b, f] = SHAPES[k], l = B - b, Q = f(Math.max(0, l)); if (!k || l > 1.7) return Q;
  const [pb, pf] = SHAPES[k - 1]; return morph(pf(b - pb), Q, l, SHAPES[k][0] % 4 === 3 ? 0.7 : 1.1, SHAPES[k][0] % 4 === 3 ? 0 : 0.45);
}
function drawFrame(ctx, t) {
  g = ctx; const B = beatOf(t);
  let k = 0; while (k < GROUND.length - 1 && B >= GROUND[k + 1][0]) k++;
  const [gb, gc] = GROUND[k], e = inOut((B - gb) / PRE); g.globalAlpha = 1;
  if (e < 1 && k) { g.fillStyle = GROUND[k - 1][1]; g.fillRect(0, 0, W, H); g.fillStyle = gc; g.fillRect(0, 0, W * e, H); } else { g.fillStyle = gc; g.fillRect(0, 0, W, H); }
  CUR = gc; dark = gc === NIGHT;
  const K = drum(KICK, B, 2.6), S = SCENES.reduce((p, s) => (B >= s.b ? s : p), S0), l = B - S.b, last = S === S21, a = last ? 1 : 1 - smooth((l - S.n + 0.3) / 0.3), vis = B < S.b + S.n || last;
  if (vis && S.under) fade(a, () => S.under(l, B, K));
  // the line takes the colour of the ground it is over
  const P = lineAt(B), lw = 6 + 3.5 * K + 24 * (S === S4 ? outExpo(l / 1.5) : S === S5 ? 1 - outExpo(l / 0.8) : 0), split = e < 1 && k && (GROUND[k - 1][1] === NIGHT) !== dark;
  if (split) { for (const [x, w, d] of [[0, W * e, dark], [W * e, W, !dark]]) { g.save(); g.beginPath(); g.rect(x, 0, w, H); g.clip(); stroke(P, d ? LIME : INK, lw); g.restore(); } } else stroke(P, dark ? LIME : INK, lw);
  if (vis && S.over) fade(a, () => S.over(l, B, K));
  // footer: where we are in the piece
  const fa = clamp((B - 1) / 2) * (last ? 1 - smooth((l - 7) / 1.5) : 1);
  fade(fa, () => { txt(S.name, X0, 1044, 25, { w: 600, col: dim(0.75) }); const x0 = 400; for (let i = 0; i < 62; i++) { const x = lerp(x0, X1, i / 61), q = B / 4 - i, on = q >= 0; seg(x, 1036 - (q >= 0 && q < 1 ? 12 : 5), x, 1036 + 5, on ? ink() : dim(0.28), 3); } });
  if (last) { const z = smooth((t - 166.6) / 1.3); if (z > 0) fade(z, () => { g.fillStyle = NIGHT; g.fillRect(0, 0, W, H); }); }
}
