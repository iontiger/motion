# Re-subset the page font to the glyphs in use. usage: python3 tools/subset-font.py <SUIT-Variable.ttf>   (needs fonttools, brotli)
# source: npm @sun-typeface/suit@2.0.5, fonts/variable/ttf/. SUIT is a reserved font name, so the subset is renamed.
import glob, os, sys
from fontTools import subset
from fontTools.ttLib import TTFont
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
page = set(''.join(open(p, encoding='utf8').read() for p in glob.glob(os.path.join(root, 'js', '*.js')) + [os.path.join(root, 'index.html')])) | {chr(c) for c in range(0x20, 0x7f)}
f = TTFont(sys.argv[1]); cmap = f.getBestCmap()
print('not in the font:', ''.join(sorted(c for c in page if ord(c) not in cmap and c not in '\n')))
o = subset.Options(); o.layout_features = ['kern']; s = subset.Subsetter(o); s.populate(text=''.join(c for c in page if ord(c) in cmap)); s.subset(f)
for n in f['name'].names:
    if n.nameID in (1, 3, 4, 6, 16): n.string = 'YearendSans' if n.nameID == 6 else 'Yearend Sans'
f.flavor = 'woff2'; out = os.path.join(root, 'fonts', 'yearend-sans.woff2'); f.save(out); print(os.path.getsize(out) // 1024, 'KB')
