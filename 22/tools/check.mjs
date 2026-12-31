// Text check: every quarter beat, no words outside the page and none on top of each other. usage: node tools/check.mjs
import { launch } from './cdp.mjs';
import { serve } from './serve.mjs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const web = await serve(resolve(dirname(fileURLToPath(import.meta.url)), '..')), b = await launch({ width: 1280, height: 800 });
try {
  await b.navigate(web.url + '?noaudio'); await b.waitFor('window.__fontsReady', 30000);
  const r = await b.evaluate(`(() => {
    const bad = new Map(), P = CanvasRenderingContext2D.prototype, ft = P.fillText; let L = [];
    P.fillText = function (s, x, y) { if (this.globalAlpha > 0.55 && String(s).trim()) { const m = this.measureText(s); L.push([s, x - m.actualBoundingBoxLeft, y - m.actualBoundingBoxAscent, x + m.actualBoundingBoxRight, y + m.actualBoundingBoxDescent]); } return ft.call(this, s, x, y); };
    for (let q = 0; q < 248 * 4; q++) { L = []; renderAt(timeOf(q / 4 + 0.05));
      L.forEach((a, i) => { if (a[1] < 100 || a[3] > 1822 || a[4] > 1062) { const k = 'out: ' + a[0]; bad.set(k, [...(bad.get(k) || []), q / 4]); }
        for (let j = i + 1; j < L.length; j++) { const c = L[j], w = Math.min(a[3], c[3]) - Math.max(a[1], c[1]), h = Math.min(a[4], c[4]) - Math.max(a[2], c[2]); if (w > 2 && h > 2) { const k = a[0] + ' / ' + c[0]; bad.set(k, [...(bad.get(k) || []), q / 4]); } } }); }
    P.fillText = ft; return [...bad].map(([k, v]) => k + '  @' + v[0] + '..' + v[v.length - 1]); })()`);
  console.log(r.length ? r.join('\n') : 'no text outside the page, none overlapping');
} finally { await b.close(); web.close(); process.exit(0); }
