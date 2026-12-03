// render every 0.25 s headless and report exceptions (no encode)
import { launch } from './cdp.mjs';
import { serve } from './serve.mjs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const step = Number(process.argv[2] || 0.25);
const web = await serve(root); const b = await launch();
try {
  await b.navigate(web.url + '?noaudio');
  await b.waitFor('window.__fontsReady', 30000);
  const r = await b.evaluate(`(() => { const errs = []; const t0 = performance.now(); let n = 0;
    for (let t = 0; t < DUR; t += ${step}) { try { window.__renderAt(t); n++; } catch (e) { errs.push(t.toFixed(2) + ': ' + e.message); for (let i = 0; i < 64; i++) g.restore(); } }
    return { n, ms: (performance.now() - t0) / n, errs: errs.slice(0, 20), nerr: errs.length }; })()`);
  console.log(JSON.stringify(r, null, 1));
} finally { await b.close(); web.close(); process.exit(0); }
