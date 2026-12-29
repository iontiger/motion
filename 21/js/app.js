'use strict';
/* ============================================================
   APP: output, player (audio-clock synced), MP4 export
   ============================================================ */
const out = document.getElementById('out');
out.width = W; out.height = H;

/* ---------------- output ---------------- */
const out2d = out.getContext('2d', { alpha: false });
const stageCv = document.createElement('canvas');
stageCv.width = W; stageCv.height = H;
let STAGE = null;
try { STAGE = new Stage(stageCv); STAGE.onrestore = () => { S.dirty = true; }; } catch (e) { console.warn(e); }
function renderAt(t) {
  if (!STAGE) { out2d.fillStyle = '#E3E6E4'; out2d.fillRect(0, 0, W, H); return; }
  t = clamp(t, 0, DUR - 1e-4); const F = drawFrame(t); F.textKey = drawType(t); F.text = txt; Object.assign(F.post, typeRoom(t)); STAGE.draw(F, t); out2d.drawImage(STAGE.cv, 0, 0);
}

/* ---------------- fonts ---------------- */
async function loadFonts() {
  const faces = [['KoSerif', 'fonts/notoserif-sub.woff2', { weight: '200 600' }], ['Fell', 'fonts/fell-italic-sub.woff2', { style: 'italic', weight: '400' }], ['Bravura', 'fonts/bravura-sub.woff2', {}], ['PretendardV', 'fonts/pretendard-sub.woff2', { weight: '45 920' }]];
  const tasks = faces.map(([fam, url, d]) => {
    try { const ff = new FontFace(fam, `url(${url})`, d); document.fonts.add(ff); return ff.load(); } catch (e) { return Promise.resolve(); }
  });
  await Promise.race([Promise.allSettled(tasks), new Promise((r) => setTimeout(r, 10000))]);
}

/* ---------------- player ---------------- */
const $ = (id) => document.getElementById(id);
const S = { ready: false, buf: null, ac: null, src: null, playing: false, offset: 0, startAt: 0, dirty: true };
function audioNow() {
  const ac = S.ac;
  if (ac.getOutputTimestamp) {
    const ts = ac.getOutputTimestamp();
    if (ts.contextTime > 0 && ts.performanceTime > 0) return ts.contextTime + (performance.now() - ts.performanceTime) / 1000;
  }
  return ac.currentTime - (ac.outputLatency || ac.baseLatency || 0);
}
function curT() { return S.playing ? clamp(S.offset + audioNow() - S.startAt, S.offset, DUR) : S.offset; }
// iPhone/iPad: Web Audio follows the ring/silent switch unless the page asks for media playback.
// navigator.audioSession (Safari 16.4+) does that; for older iOS a silent looping <audio> element
// moves the page onto the media channel the same way.
let unlockEl = null;
function silentWavURL() {
  const n = 4000, buf = new ArrayBuffer(44 + n), v = new DataView(buf);
  const w = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  w(0, 'RIFF'); v.setUint32(4, 36 + n, true); w(8, 'WAVE'); w(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); w(36, 'data'); v.setUint32(40, n, true);
  for (let i = 0; i < n; i++) v.setUint8(44 + i, 128);
  return URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }));
}
function mediaChannel(on) {
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
  if (!/iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent) || !('ontouchend' in document)) return;
  if (!unlockEl) { unlockEl = document.createElement('audio'); unlockEl.src = silentWavURL(); unlockEl.loop = true; unlockEl.setAttribute('playsinline', ''); }
  if (on) unlockEl.play().catch(() => {}); else unlockEl.pause();
}
async function play() {
  if (!S.ready) return;
  mediaChannel(true);
  if (!S.ac) S.ac = new AudioContext({ sampleRate: 48000, latencyHint: 'interactive' });
  await S.ac.resume();
  if (S.offset >= DUR - 0.05) S.offset = 0;
  const src = S.ac.createBufferSource();
  src.buffer = S.buf; src.connect(S.ac.destination);
  S.startAt = S.ac.currentTime + 0.06;
  src.start(S.startAt, S.offset);
  src.onended = () => { if (S.src === src && S.playing) { S.playing = false; S.offset = DUR; S.dirty = true; syncUI(); } };
  S.src = src; S.playing = true;
  document.body.classList.add('playing');
  $('overlay').classList.add('hidden');
  syncUI();
}
function pause() {
  if (!S.playing) return;
  S.offset = curT();
  S.src.onended = null; try { S.src.stop(); } catch (e) {}
  S.src = null; S.playing = false; S.dirty = true;
  document.body.classList.remove('playing');
  mediaChannel(false);
  syncUI();
}
function toggle() { S.playing ? pause() : play(); }
function seek(t) {
  const was = S.playing;
  if (was) pause();
  S.offset = clamp(t, 0, DUR); S.dirty = true;
  if (was) play();
}
const fmtTime = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
let scrubbing = false;
function syncUI(t = curT()) {
  $('btnPlay').dataset.state = S.playing ? 'pause' : 'play';
  $('btnPlay').setAttribute('aria-label', S.playing ? '일시정지' : '재생');
  $('time').textContent = `${fmtTime(t)} / ${fmtTime(DUR)}`;
  if (!scrubbing) $('scrub').value = String(Math.round((t / DUR) * 1000));
  $('scrub').style.setProperty('--p', `${(t / DUR) * 100}%`);
}
function loop() {
  const t = curT();
  if (S.playing || S.dirty) {
    // one bad frame must not stop playback: log it, unwind the canvas state, carry on
    try { renderAt(t); } catch (e) { console.error(e); for (let i = 0; i < 64; i++) g.restore(); }
    S.dirty = false; syncUI(t);
  }
  requestAnimationFrame(loop);
}

/* ---------------- export (WebCodecs → MP4) ---------------- */
async function exportMP4(fps = 60, onProgress = () => {}) {
  if (!window.VideoEncoder || !window.Mp4Muxer) throw new Error('이 브라우저는 WebCodecs MP4 내보내기를 지원하지 않습니다 (Chrome 권장).');
  const { Muxer, ArrayBufferTarget } = Mp4Muxer;
  // H.264 where the browser has it (Chrome); VP9-in-MP4 otherwise (e.g. open-source Chromium builds)
  const base = { width: W, height: H, bitrate: 20e6, bitrateMode: 'variable', framerate: fps };
  let vconf = null, vcodec = 'avc';
  for (const c of ['avc1.640033', 'avc1.64002A', 'vp09.00.40.08']) {
    const cand = c.startsWith('avc') ? { ...base, codec: c, avc: { format: 'avc' } } : { ...base, codec: c };
    if ((await VideoEncoder.isConfigSupported(cand)).supported) { vconf = cand; vcodec = c.startsWith('avc') ? 'avc' : 'vp9'; break; }
  }
  if (!vconf) throw new Error('이 브라우저에서 쓸 수 있는 영상 코덱이 없습니다 (Chrome 권장).');
  let acodec = 'aac', aconf = { codec: 'mp4a.40.2', sampleRate: 48000, numberOfChannels: 2, bitrate: 256000 };
  if (!(await AudioEncoder.isConfigSupported(aconf)).supported) { acodec = 'opus'; aconf = { codec: 'opus', sampleRate: 48000, numberOfChannels: 2, bitrate: 192000 }; }
  const muxer = new Muxer({
    target: new ArrayBufferTarget(),
    video: { codec: vcodec, width: W, height: H, frameRate: fps },
    audio: { codec: acodec, numberOfChannels: 2, sampleRate: 48000 },
    fastStart: 'in-memory',
    firstTimestampBehavior: 'offset',
  });
  let err = null;
  const venc = new VideoEncoder({ output: (c, m) => muxer.addVideoChunk(c, m), error: (e) => (err = e) });
  venc.configure(vconf);
  const aenc = new AudioEncoder({ output: (c, m) => muxer.addAudioChunk(c, m), error: (e) => (err = e) });
  aenc.configure(aconf);
  const buf = S.buf, sr = buf.sampleRate, L = buf.getChannelData(0), R = buf.getChannelData(Math.min(1, buf.numberOfChannels - 1));
  const total = Math.min(buf.length, Math.floor(DUR * sr));
  for (let i = 0; i < total; i += 4800) {
    const n = Math.min(4800, total - i), data = new Float32Array(n * 2);
    data.set(L.subarray(i, i + n), 0); data.set(R.subarray(i, i + n), n);
    const ad = new AudioData({ format: 'f32-planar', sampleRate: sr, numberOfFrames: n, numberOfChannels: 2, timestamp: Math.round((i / sr) * 1e6), data });
    aenc.encode(ad); ad.close();
  }
  const N = Math.round(DUR * fps);
  for (let f = 0; f < N; f++) {
    if (err) throw err;
    do { await STAGE.alive(); renderAt(f / fps); } while (STAGE.lost); // never encode a frame the browser took away
    const vf = new VideoFrame(out, { timestamp: Math.round((f * 1e6) / fps), duration: Math.round(1e6 / fps) });
    venc.encode(vf, { keyFrame: f % (fps * 2) === 0 });
    vf.close();
    if (venc.encodeQueueSize > 6) await new Promise((r) => { const chk = () => (venc.encodeQueueSize <= 2 ? r() : setTimeout(chk, 1)); chk(); });
    if (f % 15 === 0) { onProgress(f / N); await new Promise((r) => setTimeout(r, 0)); }
  }
  await venc.flush(); await aenc.flush();
  if (err) throw err;
  muxer.finalize();
  onProgress(1);
  return new Blob([muxer.target.buffer], { type: 'video/mp4' });
}
async function exportUI() {
  if (!S.ready) return;
  pause();
  const m = $('exportModal'), bar = $('exportBar'), lab = $('exportLabel');
  m.classList.remove('hidden');
  lab.textContent = '프레임 렌더링 중… 0%';
  try {
    const blob = await exportMP4(60, (p) => { bar.style.width = `${p * 100}%`; lab.textContent = `프레임 렌더링 중… ${Math.round(p * 100)}%`; });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'menuet-g-minor.mp4';
    document.body.appendChild(a); a.click(); a.remove();
    lab.textContent = '완료! 다운로드를 확인하세요.';
  } catch (e) {
    lab.textContent = '내보내기 실패: ' + e.message;
  }
  setTimeout(() => m.classList.add('hidden'), 2200);
  S.dirty = true;
}

/* ---------------- headless hooks ---------------- */
window.__renderAt = (t) => { renderAt(t); return true; };
window.__frame = async (t, q = 0.9) => { do { await STAGE.alive(); renderAt(t); } while (STAGE.lost); return out.toDataURL('image/jpeg', q); };
window.__audioStats = () => {
  const b = S.buf, sr = b.sampleRate, L = b.getChannelData(0), R = b.getChannelData(Math.min(1, b.numberOfChannels - 1));
  const res = { duration: b.length / sr, sampleRate: sr, channels: b.numberOfChannels, sections: {} };
  SECTS.forEach((x, k) => {
    const a = x.t, z = k + 1 < SECTS.length ? SECTS[k + 1].t : DUR, n = `${k}:${x.name || 'END'}`;
    let s = 0, pk = 0; const i0 = Math.floor(a * sr), i1 = Math.min(L.length, Math.floor(z * sr));
    for (let i = i0; i < i1; i++) { const m = (L[i] + R[i]) / 2; s += m * m; pk = Math.max(pk, Math.abs(L[i]), Math.abs(R[i])); }
    res.sections[n] = { rmsDb: +(10 * Math.log10(s / (i1 - i0) + 1e-12)).toFixed(1), peak: +pk.toFixed(3) };
  });
  return res;
};
window.__wavChunk = null;

/* ---------------- boot ---------------- */
const POSTER_T = 64.0; // the still preview
async function boot() {
  const qs = new URLSearchParams(location.search);
  if (!STAGE) $('status').textContent = '이 브라우저는 WebGL2를 지원하지 않아 영상을 그릴 수 없습니다.';
  const st = $('status'), still = () => { drawFrame.bare = !qs.has('t'); renderAt(qs.has('t') ? S.offset : POSTER_T); drawFrame.bare = false; };
  st.textContent = '폰트 불러오는 중…';
  await loadFonts();
  S.offset = qs.has('t') ? parseFloat(qs.get('t')) : 0;
  still();
  S.dirty = false; // keep the still preview until the viewer plays or seeks
  window.__fontsReady = true;
  if (qs.has('noaudio')) { window.__ready = true; requestAnimationFrame(loop); return; }
  st.textContent = '음악 불러오는 중…';
  try {
    const res = await fetch('audio/song.mp3');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    S.buf = await new OfflineAudioContext(2, 1, 48000).decodeAudioData(await res.arrayBuffer());
  } catch (e) {
    st.textContent = '음악를 불러오지 못했습니다: ' + e.message;
    return;
  }
  S.ready = true;
  st.textContent = '';
  document.body.classList.add('ready');
  window.__ready = true;
  still();
  S.dirty = false;
  requestAnimationFrame(loop);
}

/* ---------------- UI wiring ---------------- */
$('bigPlay').addEventListener('click', play);
$('btnPlay').addEventListener('click', toggle);
$('btnRestart').addEventListener('click', () => seek(0));
$('btnExport').addEventListener('click', exportUI);
$('btnFull').addEventListener('click', () => {
  const el = $('stage');
  if (document.fullscreenElement) document.exitFullscreen();
  else (el.requestFullscreen || el.webkitRequestFullscreen).call(el);
});
$('scrub').addEventListener('input', (e) => { scrubbing = true; const t = (e.target.value / 1000) * DUR; if (!S.playing) { S.offset = t; S.dirty = true; } $('time').textContent = `${fmtTime(t)} / ${fmtTime(DUR)}`; });
$('scrub').addEventListener('change', (e) => { scrubbing = false; seek((e.target.value / 1000) * DUR); });
out.addEventListener('click', () => { if (S.ready) toggle(); });
window.addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT' && e.key !== ' ') return;
  if (e.key === ' ' || e.key === 'k') { e.preventDefault(); if (S.ready) toggle(); }
  else if (e.key === 'ArrowRight') seek(barStep(1));
  else if (e.key === 'ArrowLeft') seek(barStep(-1));
  else if (e.key === 'f') $('btnFull').click();
  else if (e.key === 'Home' || e.key === '0') seek(0);
});
const marks = $('marks');
function barStep(d) { const t = curT(); if (d > 0) return BARS.find((b) => b > t + 0.05) || DUR; let q = 0; for (const b of BARS) if (b < t - 0.6) q = b; return q; }
SECTS.filter((x) => x.kind !== 'end').forEach((x, k) => {
  const s = document.createElement('button');
  s.className = 'mark'; s.style.left = `${(x.t / DUR) * 100}%`; s.title = x.name; s.textContent = x.name;
  s.addEventListener('click', () => seek(Math.max(0, x.t - 0.2)));
  marks.appendChild(s);
});
boot();
