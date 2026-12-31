// Render the piece to MP4: headless Chrome draws every frame, ffmpeg (libx264) encodes it.
// The browser's own encoder falls apart for a few frames after each flash of light; constant quality does not.
// usage: node tools/render-mp4.mjs out.mp4 [fps] [firstFrame] [endFrame]
// A frame range gives a silent segment. Four can run side by side; join them with ffmpeg concat and add audio/song.mp3.
import { launch } from './cdp.mjs';
import { serve } from './serve.mjs';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const outPath = resolve(process.argv[2] || join(root, 'year-end-check.mp4')), fps = Number(process.argv[3] || 60), ranged = process.argv.length > 4;

process.env.CDP_QUIET = '1';
const web = await serve(root), b = await launch();
try {
  await b.navigate(web.url + '?noaudio');
  await b.waitFor('window.__fontsReady', 60000);
  const total = Math.round((await b.evaluate('DUR')) * fps), f0 = Number(process.argv[4] || 0), f1 = Math.min(total, Number(process.argv[5] || total)), t0 = Date.now();
  const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(fps), '-i', '-', ...(ranged ? [] : ['-i', join(root, 'audio', 'song.mp3'), '-c:a', 'aac', '-b:a', '256k', '-t', String(total / fps)]),
    '-vf', 'scale=in_color_matrix=bt601:in_range=pc:out_color_matrix=bt709:out_range=tv:flags=bicubic+accurate_rnd+full_chroma_int,format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-profile:v', 'high', '-level', '4.2', '-crf', process.env.CRF || '22', '-maxrate', '45M', '-bufsize', '60M', '-g', String(fps * 2),
    // no mbtree and nearly equal I/P/B quality: otherwise the film grain fades between key frames and jumps back every two seconds
    '-x264-params', 'mbtree=0:qcomp=0.75:deadzone-inter=6:deadzone-intra=6:aq-mode=3:aq-strength=0.5:psy-rd=1.0,0.2:ipratio=1.1:pbratio=1.1:deblock=-2,-2:colorprim=bt709:transfer=bt709:colormatrix=bt709', '-movflags', '+faststart', outPath], { stdio: ['pipe', 'inherit', 'inherit'] });
  const done = once(ff, 'close');
  for (let f = f0; f < f1; f++) {
    const jpg = Buffer.from((await b.evaluate(`__frame(${f} / ${fps}, 0.97)`)).split(',')[1], 'base64');
    if (!ff.stdin.write(jpg)) await once(ff.stdin, 'drain');
    if ((f - f0) % 100 === 99) console.log(`frame ${f + 1 - f0} of ${f1 - f0} (${((Date.now() - t0) / 1000).toFixed(0)}s)`);
  }
  ff.stdin.end();
  const [code] = await done; if (code) throw new Error('ffmpeg ended with ' + code);
  console.log(`wrote ${outPath}: ${f1 - f0} frames in ${((Date.now() - t0) / 1000).toFixed(0)}s`);
} catch (e) {
  console.error('render failed:', e.message);
  process.exitCode = 1;
} finally {
  await b.close();
  web.close();
  process.exit(process.exitCode || 0);
}
