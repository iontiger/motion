# Re-subset the page fonts to the glyphs in use. usage: python3 tools/subset-font.py <srcdir>
# srcdir holds PretendardVariable.woff2 (npm pretendard@1.3.9), BM.ttf and BMI.ttf (Bodoni Moda + Italic, github.com/google/fonts ofl/bodonimoda)
import glob, os, sys
from fontTools import subset
from fontTools.ttLib import TTFont

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
text = ''.join(open(p, encoding='utf8').read() for p in [os.path.join(root, 'js', n) for n in ('app.js', 'scenes.js')] + [os.path.join(root, 'index.html')])
ascii_ = {chr(c) for c in range(0x20, 0x7f)}
for fn, name, chars in [('PretendardVariable.woff2', 'pretendard-sub', set(text) | ascii_ | set('‘’“”·←→')), ('BM.ttf', 'bodoni-sub', ascii_), ('BMI.ttf', 'bodoni-italic-sub', ascii_)]:
    f = TTFont(os.path.join(sys.argv[1], fn)); cmap = f.getBestCmap()
    opts = subset.Options(); opts.flavor = 'woff2'; opts.layout_features = ['*']; opts.name_IDs = ['*']
    s = subset.Subsetter(opts); s.populate(text=''.join(c for c in chars if ord(c) in cmap)); s.subset(f)
    out = os.path.join(root, 'fonts', name + '.woff2'); f.flavor = 'woff2'; f.save(out); print(name, os.path.getsize(out) // 1024, 'KB')
