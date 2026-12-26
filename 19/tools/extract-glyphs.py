#!/usr/bin/env python3
"""Bodoni Moda (OFL) outlines -> js/glyphs.js, two weight masters per glyph so the page can blend wght live.
usage: extract-glyphs.py BodoniModa.ttf BodoniModa-Italic.ttf out.js
Row per glyph: [advance400, advance900, ops, pts400, pts900]; ops M/L/Q/Z, points in 1/1000 of the cap height, y up."""
import sys, json
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.recordingPen import DecomposingRecordingPen

OPSZ = 18  # sturdier hairlines, they get stretched and video-compressed
CAPS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'’-&.,!"
SETS = {'R': (sys.argv[1], CAPS), 'I': (sys.argv[2], CAPS + 'abcdefghijklmnopqrstuvwxyz')}

def outline(font, ch, k):
    gs, name = font.getGlyphSet(), font.getBestCmap()[ord(ch)]
    pen = DecomposingRecordingPen(gs); gs[name].draw(pen)
    ops, pts = '', []
    def put(p): pts.extend((round(p[0] * k), round(p[1] * k)))
    for op, a in pen.value:
        if op == 'moveTo': ops += 'M'; put(a[0])
        elif op == 'lineTo': ops += 'L'; put(a[0])
        elif op == 'qCurveTo':
            if a[-1] is None: raise SystemExit('contour without on-curve point: ' + ch)
            off, end = a[:-1], a[-1]
            for i, c in enumerate(off):   # expand implied on-curve points
                e = end if i == len(off) - 1 else ((c[0] + off[i + 1][0]) / 2, (c[1] + off[i + 1][1]) / 2)
                ops += 'Q'; put(c); put(e)
        elif op in ('closePath', 'endPath'): ops += 'Z'
        else: raise SystemExit(op)
    return round(gs[name].width * k), ops, pts

res = {}
for key, (path, chars) in SETS.items():
    masters = [instantiateVariableFont(TTFont(path), {'opsz': OPSZ, 'wght': w}) for w in (400, 900)]
    gs = masters[0].getGlyphSet(); top = masters[0]['glyf']['H'].yMax
    res[key] = {}
    for ch in chars:
        a, b = (outline(m, ch, 1000 / top) for m in masters)
        if a[1] != b[1]: raise SystemExit(f'masters differ: {key} {ch}')
        res[key][ch] = [a[0], b[0], a[1], a[2], b[2]]
open(sys.argv[3], 'w').write('/* Bodoni Moda outlines (SIL OFL 1.1), made by tools/extract-glyphs.py */\nconst GLYPH_DATA = ' + json.dumps(res, ensure_ascii=False, separators=(',', ':')) + ';\n')
print({k: len(v) for k, v in res.items()}, 'cap', top)
