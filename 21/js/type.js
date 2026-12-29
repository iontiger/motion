'use strict';
/* ============================================================
   TYPE: a few quiet words. They come into focus where they stand and leave the same way.
   ============================================================ */
const KO = (w = 300) => `${w} `, SERIF = '"KoSerif", "Noto Serif KR", serif', FELL = '"Fell", "KoSerif", serif';
// [in, out, French or German line, Korean line, x, y, align, size]
const WORDS = [
  { a: 0.5, b: 5.3, big: 'Menuet', ko: '헨델, 미뉴에트 G단조', x: 960, y: 232, al: 'center', s: 104 },
  { a: 6.3, b: 11.6, fr: 'Langsam schreitend', ko: '느리게 걷듯이', x: 150, y: 930 },
  { a: T.z1 + 0.4, b: T.z1 + 6.2, fr: 'La figure en Z', ko: '스쳐 지나며 바닥에 Z를 그린다', x: 150, y: 930 },
  { a: T.right + 0.4, b: T.right + 6.2, fr: 'La main droite', ko: '오른손을 내밀고 한 바퀴', x: 150, y: 930 },
  { a: T.out + 1.0, b: T.out + 6.6, ko: '불이 꺼지고 발소리만 남는다', x: 960, y: 930, al: 'center' },
  { a: T.left + 0.4, b: T.left + 6.2, fr: 'La main gauche', ko: '이번에는 왼손을 내밀고', x: 150, y: 930 },
  { a: T.z2 + 0.4, b: T.z2 + 6.0, fr: 'La figure en Z', ko: '어둠 속에서 다시 한 번', x: 150, y: 930 },
  { a: T.both + 0.4, b: T.both + 6.2, fr: 'Les deux mains', ko: '두 손을 맞잡고', x: 150, y: 930 },
  { a: T.rest + 1.0, b: T.rest + 6.4, ko: '잠시 숨을 고르고', x: 960, y: 930, al: 'center' },
  { a: T.day + 0.5, b: bar(75) - 0.15, fr: 'La révérence', ko: '둘이 지나온 길', x: 1500, y: 930 },
  { a: 186.6, b: 191.2, ko: '게오르크 프리드리히 헨델 작곡', ko2: '편곡·연주 아울러, made with Suno', x: 960, y: 868, al: 'center' },
];
const txt = document.createElement('canvas'); txt.width = W; txt.height = H; const tg = txt.getContext('2d');
let txtKey = '';
// letters arrive one after another, each only gaining presence
function set(s, x, y, font, col, al, p, q, track = 0) {
  tg.font = font; tg.letterSpacing = `${track}px`; tg.fillStyle = col; tg.textBaseline = 'alphabetic'; tg.textAlign = 'left';
  const w = tg.measureText(s).width - track, x0 = al === 'center' ? x - w / 2 : x, n = s.length;
  for (let i = 0; i < n; i++) { const a = smooth(p * 2.2 - (i / n) * 1.2) * (1 - smooth(q * 1.6 - (i / n) * 0.6)); if (a <= 0.003 || s[i] === ' ') continue; tg.globalAlpha = a; const pre = i ? tg.measureText(s.slice(0, i + 1)).width - tg.measureText(s[i]).width : 0; tg.fillText(s[i], x0 + pre, y); }
  tg.globalAlpha = 1;
}
// where the words stand, as an ellipse in which the drawing behind them thins out
function typeRoom(t) {
  const w = drawFrame.bare ? null : WORDS.find((q) => t >= q.a && t < q.b); if (!w || w.big) return { tb: [0.5, 0.5, 1, 1], tk: 0 };
  const c = w.al === 'center', k = smooth((t - w.a) / 0.7) * (1 - smooth(pr(t, w.b - 0.7, w.b)));
  return { tb: [(c ? w.x : w.x + 260) / W, 1 - (w.y + (w.ko2 ? 20 : w.fr ? -44 : -14)) / H, 0.27, w.fr || w.ko2 ? 0.15 : 0.1], tk: k };
}
function drawType(t) {
  const w = drawFrame.bare ? null : WORDS.find((q) => t >= q.a && t < q.b), key = w ? `${w.a}:${Math.round(clamp((t - w.a) / 1.1) * 60)}:${Math.round(clamp((t - w.b + 0.8) / 0.8) * 48)}` : 'none';
  if (key === txtKey) return key; txtKey = key; tg.clearRect(0, 0, W, H); if (!w) return key;
  const night = isNight(w.a), c = night ? '#F4EADB' : '#141B33', p = (t - w.a) / 1.1, q = pr(t, w.b - 0.8, w.b), al = w.al || 'left';
  if (w.big) { set(w.big, w.x, w.y, `italic 400 ${w.s}px ${FELL}`, c, al, p, q, 1); set(w.ko, w.x, w.y + 72, `400 42px ${SERIF}`, c, al, p - 0.25, q, 2); return key; }
  if (w.fr) set(w.fr, w.x, w.y - 66, `italic 400 66px ${FELL}`, c, al, p, q, 0);
  set(w.ko, w.x, w.y, `400 ${w.fr ? 42 : 46}px ${SERIF}`, c, al, p - (w.fr ? 0.15 : 0), q, 1);
  if (w.ko2) set(w.ko2, w.x, w.y + 58, `400 36px ${SERIF}`, c, al, p - 0.2, q, 1);
  return key;
}
