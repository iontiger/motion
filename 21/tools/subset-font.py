# Re-subset the page fonts to the glyphs in use. usage: python3 tools/subset-font.py <srcdir>   (needs fonttools, brotli)
# srcdir: NotoSerifKR.ttf (github.com/google/fonts ofl/notoserifkr), PretendardVariable.woff2 (npm pretendard),
#         fell-italic.woff2 (npm @fontsource/im-fell-french-canon, latin italic), bravura.woff2 (npm @vexflow-fonts/bravura)
import glob, os, sys
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
read = lambda p: open(p, encoding='utf8').read()
words = set(read(os.path.join(root, 'js', 'type.js')))
page = set(read(os.path.join(root, 'index.html')) + read(os.path.join(root, 'js', 'app.js')) + read(os.path.join(root, 'js', 'core.js')))
ascii_ = {chr(c) for c in range(0x20, 0x7f)}
music = {chr(c) for c in (0xE050, 0xE062, 0xE260, 0xE261, 0xE262, 0xE083, 0xE084)}
JOBS = [('NotoSerifKR.ttf', 'notoserif-sub', words | ascii_, {'wght': (200, 600)}), ('PretendardVariable.woff2', 'pretendard-sub', page | ascii_, {}),
        ('fell-italic.woff2', 'fell-italic-sub', ascii_ | set('éèêàç'), {}), ('bravura.woff2', 'bravura-sub', music, {})]
for fn, name, chars, axes in JOBS:
    f = TTFont(os.path.join(sys.argv[1], fn)); cmap = f.getBestCmap()
    opts = subset.Options(); opts.flavor = 'woff2'; opts.layout_features = ['kern', 'liga']
    s = subset.Subsetter(opts); s.populate(text=''.join(sorted(c for c in chars if ord(c) in cmap))); s.subset(f)
    if axes: f = instancer.instantiateVariableFont(f, axes)
    out = os.path.join(root, 'fonts', name + '.woff2'); f.flavor = 'woff2'; f.save(out); print(name, os.path.getsize(out) // 1024, 'KB')
