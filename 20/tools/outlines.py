"""Letter outlines for the 3D type: every glyph flattened to polylines and scaled so its ink fills a 0..1000 box (y up).
usage: python3 tools/outlines.py <dir with GasoekOne-Regular.ttf and Unbounded.ttf>   (needs fonttools, skia-pathops)
Writes js/glyphs.js. Outer contours run counter-clockwise, holes clockwise."""
import json, re, sys
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
import pathops

root, src = Path(__file__).resolve().parent.parent, Path(sys.argv[1])
hangul = sorted({c for c in (root / 'js/lyrics.js').read_text('utf-8').split('const BEATS')[0].split('LYRICS')[1] if '가' <= c <= '힣'})
gasoek = TTFont(src / 'GasoekOne-Regular.ttf')
unb = instantiateVariableFont(TTFont(src / 'Unbounded.ttf'), {'wght': 900})


def flat(font, ch, tol=0.9):
    gs, name = font.getGlyphSet(), font.getBestCmap()[ord(ch)]
    p = pathops.Path()
    gs[name].draw(p.getPen(glyphSet=gs))
    p.simplify(fix_winding=True, keep_starting_points=False)
    k, out, cur, pt = 1000 / font['head'].unitsPerEm, [], [], (0, 0)
    for verb, pts in p.segments:
        if pts and pts[-1] is None:  # a contour without on-curve points starts between its last and first control point
            pts = [*pts[:-1], ((pts[-2][0] + pts[0][0]) / 2, (pts[-2][1] + pts[0][1]) / 2)]
            cur = [(pts[-1][0] * k, pts[-1][1] * k)]
        q = [(x * k, y * k) for x, y in pts]
        if verb == 'moveTo':
            cur = [q[0]]
        elif verb == 'lineTo':
            cur.append(q[0])
        elif verb in ('qCurveTo', 'curveTo'):
            # TrueType splines may carry implied on-curve points
            if verb == 'qCurveTo':
                off, on = q[:-1], q[-1]
                segs = []
                for i, c in enumerate(off):
                    e = on if i == len(off) - 1 else ((c[0] + off[i + 1][0]) / 2, (c[1] + off[i + 1][1]) / 2)
                    segs.append((c, e))
                for c, e in segs:
                    a = cur[-1]
                    dev = abs((a[0] - 2 * c[0] + e[0])) + abs((a[1] - 2 * c[1] + e[1]))
                    n = max(1, min(24, round((dev / (8 * tol)) ** 0.5 * 1.4 + 0.5)))
                    for j in range(1, n + 1):
                        t = j / n
                        cur.append(tuple((1 - t) ** 2 * a[m] + 2 * t * (1 - t) * c[m] + t * t * e[m] for m in (0, 1)))
            else:
                a, (c1, c2, e) = cur[-1], q
                n = 12
                for j in range(1, n + 1):
                    t = j / n
                    cur.append(tuple((1 - t) ** 3 * a[m] + 3 * t * (1 - t) ** 2 * c1[m] + 3 * t * t * (1 - t) * c2[m] + t ** 3 * e[m] for m in (0, 1)))
        elif verb in ('closePath', 'endPath'):
            if len(cur) > 2:
                out.append(cur)
            cur = []
    return out


def area(c):
    return sum(c[i][0] * c[(i + 1) % len(c)][1] - c[(i + 1) % len(c)][0] * c[i][1] for i in range(len(c))) / 2


def inside(p, c):
    r = False
    for i in range(len(c)):
        (x1, y1), (x2, y2) = c[i], c[i - 1]
        if (y1 > p[1]) != (y2 > p[1]) and p[0] < (x2 - x1) * (p[1] - y1) / (y2 - y1) + x1:
            r = not r
    return r


def pack(cs):
    xs, ys = [x for c in cs for x, _ in c], [y for c in cs for _, y in c]
    x0, y0, w, h = min(xs), min(ys), max(xs) - min(xs), max(ys) - min(ys)
    res = []
    for i, c in enumerate(cs):
        depth = sum(inside(c[0], d) for j, d in enumerate(cs) if j != i)
        if (area(c) > 0) != (depth % 2 == 0):
            c = c[::-1]
        q = []
        for x, y in c:
            v = (round((x - x0) / w * 1000), round((y - y0) / h * 1000))
            if not q or q[-1] != v:
                q.append(v)
        while len(q) > 1 and q[0] == q[-1]:
            q.pop()
        # drop points that lie on a straight line
        keep = [q[i] for i in range(len(q)) if abs((q[i][0] - q[i - 1][0]) * (q[(i + 1) % len(q)][1] - q[i][1]) - (q[i][1] - q[i - 1][1]) * (q[(i + 1) % len(q)][0] - q[i][0])) > 40]
        if len(keep) > 2:
            res.append(' '.join(f'{x} {y}' for x, y in keep))
    return [round(w / h, 3), *res]


G = {c: pack(flat(gasoek, c)) for c in hangul}
U = {c: pack(flat(unb, c)) for c in 'OCTUP12345678'}
s = "'use strict';\n/* Letter outlines for the 3D type, made by tools/outlines.py from Gasoek One and Unbounded 900 (both SIL OFL 1.1).\n   char: [width / height, 'x y x y …' per contour] in a 0..1000 ink box, y up. */\n"
s += 'const OUTLINE = {\n G: ' + json.dumps(G, ensure_ascii=False, separators=(',', ':')) + ',\n U: ' + json.dumps(U, ensure_ascii=False, separators=(',', ':')) + ',\n};\n'
(root / 'js/glyphs.js').write_text(s, 'utf-8')
n = [sum(len(c.split()) // 2 for c in v[1:]) for v in [*G.values(), *U.values()]]
print(len(G), 'hangul', len(U), 'latin', len(s) // 1024, 'KB; points per glyph: median', sorted(n)[len(n) // 2], 'max', max(n))
