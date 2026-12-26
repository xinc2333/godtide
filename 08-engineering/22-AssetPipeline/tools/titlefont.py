"""titlefont.py [--check]: cut the title font down to the characters the game can show.

The source is 得意黑 / Smiley Sans 2.0.1 by atelierAnchor, SIL Open Font License 1.1. The licence reserves the
names "Smiley" and "得意黑", so the cut-down file carries its own name, Godtide Title. Full text: assets/fonts/OFL.txt.
Without --check it needs fontTools and brotli, and the original font: titlefont.py <SmileySans-Oblique.ttf>.
--check needs neither. It reports characters that were added to the game after the font was cut.
"""
import json, re, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parents[3]
MODULES = [ROOT / name for name in json.loads((ROOT / 'modules.json').read_text('utf-8'))['modules']]
FONTS = next(module for module in MODULES if module.name == '20-UI') / 'assets/fonts'
WIDE = re.compile('[\u2e80-\u9fff\uf900-\ufaff\uff00-\uffef\u3000-\u303f]')


def used():
    found = set(map(chr, range(0x20, 0x7f))) | set('·—…“”‘’「」『』《》、。，！？：；（）％＋→←×≤≥№')
    for module in MODULES:
        for folder in ('src', 'data'):
            for file in (module / folder).rglob('*'):
                if file.suffix in {'.js', '.json', '.html', '.cjs'}:
                    found |= set(WIDE.findall(file.read_text('utf-8')))
    return found


def missing():
    known = set((FONTS / 'title.txt').read_text('utf-8'))
    return sorted(used() - known)


def build(source):
    from fontTools import subset
    from fontTools.ttLib import TTFont
    font = TTFont(source); have = font.getBestCmap(); want = {c for c in used() if ord(c) in have}
    lost = sorted(c for c in used() if ord(c) not in have)
    options = subset.Options(); options.layout_features = ['kern', 'mark', 'ccmp', 'locl']; options.hinting = False; options.name_IDs = ['*']; options.notdef_outline = True
    cutter = subset.Subsetter(options); cutter.populate(unicodes=[ord(c) for c in want]); cutter.subset(font)
    for row in list(font['name'].names):
        if row.nameID in (1, 3, 4, 6, 16, 17, 18, 21, 22, 25): font['name'].removeNames(nameID=row.nameID)
    for number, text in {1: 'Godtide Title', 2: 'Regular', 3: 'Godtide Title 1.0', 4: 'Godtide Title', 6: 'GodtideTitle-Regular'}.items():
        font['name'].setName(text, number, 3, 1, 0x409)
    FONTS.mkdir(parents=True, exist_ok=True); font.flavor = 'woff2'; font.save(FONTS / 'title.woff2')
    (FONTS / 'title.txt').write_text(''.join(sorted(used())), 'utf-8')
    print(f"{len(want)} characters, {(FONTS / 'title.woff2').stat().st_size} bytes, not in the font: {''.join(lost) or 'none'}")


if __name__ == '__main__':
    if '--check' in sys.argv:
        gone = missing(); print('title font: ' + ('PASS' if not gone else 'add these characters: ' + ''.join(gone))); sys.exit(bool(gone))
    build(sys.argv[1])
