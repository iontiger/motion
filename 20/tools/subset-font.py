# Re-subset the page fonts to the glyphs in use. usage: python3 tools/subset-font.py <srcdir>
# srcdir holds PretendardVariable.woff2 (npm pretendard@1.3.9), GasoekOne-Regular.ttf and Unbounded.ttf (github.com/google/fonts ofl/)
import glob, os, sys
from fontTools import subset
from fontTools.ttLib import TTFont

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
text = set(''.join(open(p, encoding='utf8').read() for p in glob.glob(os.path.join(root, 'js', '*.js')) + [os.path.join(root, 'index.html')]))
ascii_ = {chr(c) for c in range(0x20, 0x7f)}
for fn, name, chars in [('PretendardVariable.woff2', 'pretendard-sub', text | ascii_), ('GasoekOne-Regular.ttf', 'gasoek-sub', text | ascii_), ('Unbounded.ttf', 'unbounded-sub', ascii_)]:
    f = TTFont(os.path.join(sys.argv[1], fn)); cmap = f.getBestCmap()
    opts = subset.Options(); opts.flavor = 'woff2'; opts.layout_features = ['kern', 'liga']
    s = subset.Subsetter(opts); s.populate(text=''.join(sorted(c for c in chars if ord(c) in cmap))); s.subset(f)
    out = os.path.join(root, 'fonts', name + '.woff2'); f.flavor = 'woff2'; f.save(out); print(name, os.path.getsize(out) // 1024, 'KB')
