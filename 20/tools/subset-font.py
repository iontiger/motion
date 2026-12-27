# Re-subset the page fonts to the glyphs in use. usage: python3 tools/subset-font.py <srcdir>   (needs fonttools, brotli)
# srcdir holds PretendardVariable.woff2 (npm pretendard@1.3.9) and NotoSerifKR.ttf, GeistMono.ttf, Anybody.ttf (github.com/google/fonts ofl/)
import glob, os, sys
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
read = lambda p: open(p, encoding='utf8').read()
lyric = {c for c in read(os.path.join(root, 'js', 'lyrics.js')).split('const LYRICS')[1].split('const BEATS')[0] if ord(c) > 0x7f}
page = set(''.join(map(read, glob.glob(os.path.join(root, 'js', '*.js')) + [os.path.join(root, 'index.html')])))
ascii_ = {chr(c) for c in range(0x20, 0x7f)}
JOBS = [  # source, output, glyphs, axis limits
    ('PretendardVariable.woff2', 'pretendard-sub', page | ascii_, {}),
    ('NotoSerifKR.ttf', 'notoserif-sub', lyric | ascii_, {'wght': (200, 600)}),
    ('GeistMono.ttf', 'geistmono-sub', ascii_, {'wght': 400}),
    ('Anybody.ttf', 'anybody-sub', set('OCTETUP0123456789 '), {'wdth': 150, 'wght': 300}),
]
for fn, name, chars, axes in JOBS:
    f = TTFont(os.path.join(sys.argv[1], fn)); cmap = f.getBestCmap()
    opts = subset.Options(); opts.flavor = 'woff2'; opts.layout_features = ['kern', 'liga']
    s = subset.Subsetter(opts); s.populate(text=''.join(sorted(c for c in chars if ord(c) in cmap))); s.subset(f)
    if axes: f = instancer.instantiateVariableFont(f, axes)
    out = os.path.join(root, 'fonts', name + '.woff2'); f.flavor = 'woff2'; f.save(out); print(name, os.path.getsize(out) // 1024, 'KB')
