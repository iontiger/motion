// Render the timeline at a fixed step and report exceptions and frame cost.
// usage: node tools/check.mjs [stepSeconds] [from] [to]
import { launch } from './cdp.mjs';
import { serve } from './serve.mjs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const [step, from, to] = [Number(process.argv[2] || 0.1), Number(process.argv[3] || 0), Number(process.argv[4] || 1e9)];
const web = await serve(root), b = await launch();
try {
  await b.navigate(web.url + '?noaudio');
  await b.waitFor('window.__fontsReady', 30000);
  console.log(JSON.stringify(await b.evaluate(`(() => {
    const bad = [], cost = []; const px = document.getElementById('out').getContext('2d');
    for (let t = ${from}; t < Math.min(DUR, ${to}); t += ${step}) {
      const a = performance.now();
      try { __renderAt(t); px.getImageData(0, 0, 1, 1); } catch (e) { bad.push([+t.toFixed(2), String(e)]); }
      cost.push([performance.now() - a, +t.toFixed(2)]);
    }
    const s = cost.map((c) => c[0]).sort((x, y) => x - y);
    return { frames: cost.length, errors: bad.length, firstErrors: bad.slice(0, 5), msMedian: +s[s.length >> 1].toFixed(1), ms95: +s[Math.floor(s.length * 0.95)].toFixed(1), slowest: cost.sort((x, y) => y[0] - x[0]).slice(0, 5).map(([c, t]) => [t, Math.round(c)]) };
  })()`), null, 1));
} finally { await b.close(); web.close(); process.exit(0); }
