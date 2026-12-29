# Cut the four typefaces of the site down to the characters the site shows.
# The rules are in docs/design/typography.md (§5 the style sheet, §8 the subsets, §9 the licences).
#
#   python -I tools/build-fonts.py --sources <fonts> --pylib <packages>
#
#   --sources   a directory outside the repository with the unmodified font files, laid out as
#               in the ofl/ directory of github.com/google/fonts:
#                 ibmplexsans/IBMPlexSans[wdth,wght].ttf             + OFL.txt
#                 cormorantgaramond/CormorantGaramond[wght].ttf      + OFL.txt
#                 notosanssc/NotoSansSC[wght].ttf                    + OFL.txt
#                 notoserifsc/NotoSerifSC[wght].ttf                  + OFL.txt
#               The files are compared with the versions the specification was measured with
#               (SHA-256 below); --any-source accepts others.
#   --pylib     a directory with the Python package `brotli`, needed to write WOFF2:
#                 python -m pip install --target <packages> brotli
#               Keep it outside the repository. fontTools itself must be installed
#               (python -m pip install fonttools); 4.65 was used.
#   --node      the Node.js executable (default: node on the PATH). Node reads the texts of the
#               site: tools/font-text.mjs, which also says where they are collected from.
#   --dry-run   plan and build, report, write nothing.
#
#   -I keeps Python from loading code from the environment or the current directory: the font
#   files are downloads. Do not keep them next to scripts.
#
# Run it again whenever a text of the site changes. It writes, and overwrites as a whole:
#
#   assets/fonts/site-sans-latin.woff2           Latin, 400 to 600
#   assets/fonts/site-display-latin-300.woff2    display serif, Latin
#   assets/fonts/site-hei.woff2                  Chinese headings, interface, figures, 400 to 600
#   assets/fonts/site-hei-label.woff2            the Chinese characters every page shows
#   assets/fonts/site-song-500.woff2             Chinese content
#   assets/css/fonts.css                         the @font-face rules, with the opening word
#                                                and the name inlined; no other rules
#   assets/fonts/fonts.json                      what each file contains (tools/check-fonts.mjs)
#   assets/fonts/<Name>-OFL.txt, README.md       licences and origin
#
# Nothing is written unless every character has a font (typography.md §8.3). Afterwards it
# runs tools/check-fonts.mjs. The same input gives the same files, byte for byte.
#
# Not done here: tools/check-figures.mjs (typography.md §8.3, item 5) measures the pages in a
# browser; run it once the style sheet uses these fonts, and after every later run of this tool.

import argparse
import base64
import hashlib
import io
import json
import os
import shutil
import subprocess
import sys

sys.stdout.reconfigure(encoding='utf-8')
sys.stderr.reconfigure(encoding='utf-8')

HERE = os.path.dirname(os.path.abspath(__file__))


def span(*parts):
    out = set()
    for part in parts:
        if isinstance(part, tuple):
            out.update(range(part[0], part[1] + 1))
        else:
            out.add(part)
    return out


# typography.md §5, first @font-face: the Latin range, 214 characters.
LATIN = span((0x20, 0x7E), (0xA0, 0xFF), 0x200B, (0x2010, 0x2011), (0x2013, 0x2014), (0x2018, 0x201A),
             (0x201C, 0x201E), 0x2022, 0x2026, (0x2032, 0x2033), (0x2039, 0x203A), 0x20AC, 0x2212, 0x2248,
             0x2260, (0x2264, 0x2265))
# §4.5 and §5: on Chinese pages these come from the Chinese font, full width.
CHINESE_FORMS = span(0x2014, (0x2018, 0x2019), (0x201C, 0x201D), 0x2026)
# §8.2: punctuation and symbols that both Chinese fonts always carry.
CHINESE_FIXED = span((0x3000, 0x3002), (0x3008, 0x3011), 0xFF01, (0xFF08, 0xFF09), 0xFF0C, (0xFF1A, 0xFF1B), 0xFF1F,
                     0x00B7, 0x2014, (0x2018, 0x2019), (0x201C, 0x201D), 0x2026, 0x2103)
# §5: the unicode-range of "Site Hei".
HEI_RANGE = span(0x00B7, 0x2014, (0x2018, 0x2019), (0x201C, 0x201D), 0x2026, 0x2103, (0x3000, 0x303F), (0x4E00, 0x9FFF),
                 (0xFF00, 0xFFEF))
# §8.2: line-breaking helpers. A font without one borrows the hyphen or the space.
BORROW = {0x2010: 0x2D, 0x2011: 0x2D, 0x00AD: 0x2D, 0x200B: 0x20}

# §8.1 and §9. `reserved`: words the licence keeps for the original; they must not appear in
# the names of a modified font.
SOURCES = {
    'sans': dict(dir='ibmplexsans', file='IBMPlexSans[wdth,wght].ttf', family='IBM Plex Sans', version='3.201',
                 sha256='3b031aa4216174205bd8471f88a49b91f093169e9e87bd5262242bc5967fe2e3',
                 licence='IBMPlexSans-OFL.txt', reserved=['Plex']),
    'serif': dict(dir='cormorantgaramond', file='CormorantGaramond[wght].ttf', family='Cormorant Garamond', version='4.001',
                  sha256='b20b7d9626dd956b2c5e558692ad328b1f19e3275e2782db4fa07670d83f35e0',
                  licence='CormorantGaramond-OFL.txt', reserved=[]),
    'hei': dict(dir='notosanssc', file='NotoSansSC[wght].ttf', family='Noto Sans SC', version='2.004',
                sha256='a3041811a78c361b1de50f953c805e0244951c21c5bd412f7232ef0d899af0da',
                licence='NotoSansSC-OFL.txt', reserved=['Source']),
    'song': dict(dir='notoserifsc', file='NotoSerifSC[wght].ttf', family='Noto Serif SC', version='2.003',
                 sha256='050080d9255a86808f2945bffac582b31ef32bc36411ce29563b4961670c66f9',
                 licence='NotoSerifSC-OFL.txt', reserved=[]),
}

# §8.2: one line per output. `axes`: a number pins an axis, a pair keeps a range.
# `id` is how the plan below refers to the output; `file` None means inlined in the style sheet.
OUTPUTS = [
    dict(id='sans', file='site-sans-latin.woff2', family='Site Sans', source='sans',
         axes={'wdth': 100, 'wght': (400, 600)}, features=['kern', 'liga', 'ccmp', 'locl', 'mark']),
    dict(id='display', file='site-display-latin-300.woff2', family='Site Display', source='serif',
         axes={'wght': 300}, features=['kern', 'liga', 'ccmp', 'locl', 'mark']),
    dict(id='hello', file=None, family='Site Hello', source='serif', axes={'wght': 300}, features=['kern']),
    dict(id='name', file=None, family='Site Name', source='serif', axes={'wght': 500}, features=['kern']),
    dict(id='hei', file='site-hei.woff2', family='Site Hei', source='hei',
         axes={'wght': (400, 600)}, features=['locl', 'ccmp']),
    dict(id='label', file='site-hei-label.woff2', family='Site Hei Label', source='hei',
         axes={'wght': (400, 600)}, features=[]),
    dict(id='song', file='site-song-500.woff2', family='Site Song', source='song',
         axes={'wght': 500}, features=['locl', 'ccmp', 'kern']),
]

# §1: what each kind of page downloads, and the ceiling for a Chinese page.
PAGES = [
    ('English or German, any page', ['sans', 'display', 'label']),
    ('Chinese, home page', ['sans', 'hei', 'label']),
    ('Chinese, engineer and "coming soon" pages', ['sans', 'hei', 'label', 'song']),
]
BUDGET = 300 * 1024


def is_han(cp):
    return (0x4E00 <= cp <= 0x9FFF or 0x3400 <= cp <= 0x4DBF or 0xF900 <= cp <= 0xFAFF or 0x20000 <= cp <= 0x323AF
            or 0x2E80 <= cp <= 0x2FDF or cp in (0x3005, 0x3007))


def is_chinese(cp):
    """Han characters and the two blocks of Chinese punctuation."""
    return is_han(cp) or 0x3000 <= cp <= 0x303F or 0xFF00 <= cp <= 0xFFEF


def u(cp):
    return 'U+%04X' % cp


def show(cp):
    return '%s %s' % (u(cp), chr(cp) if cp > 0x20 and cp not in (0xA0, 0xAD, 0x200B, 0x3000) else '')


def ranges(cps):
    """Sorted code points as "U+0020-007E, U+00A0-00FF": the syntax of unicode-range."""
    out = []
    run = []
    for cp in sorted(cps):
        if run and cp == run[-1] + 1:
            run.append(cp)
        else:
            if run:
                out.append(run)
            run = [cp]
    if run:
        out.append(run)
    return ', '.join(u(r[0]) if len(r) == 1 else '%s-%04X' % (u(r[0]), r[-1]) for r in out)


def wrap(text, indent, width=108):
    lines = ['']
    for token in text.split(', '):
        piece = token + ', '
        if lines[-1] and len(indent) + len(lines[-1]) + len(piece) > width:
            lines.append('')
        lines[-1] += piece
    lines[-1] = lines[-1][:-2]
    return ('\n' + indent).join(line.rstrip() for line in lines)


def kb(size):
    return '%.1f KB' % (size / 1024)


def sha256(data):
    return hashlib.sha256(data).hexdigest()


def fail(lines):
    print('\nNothing was written:', file=sys.stderr)
    for line in lines:
        print('  - ' + line, file=sys.stderr)
    sys.exit(1)


# ---------------------------------------------------------------- the texts of the site

def read_texts(node, root):
    """{ sets: {lang: {use: characters}}, where: {lang: {use: {character: place}}}, label, ... }"""
    script = os.path.join(HERE, 'font-text.mjs')
    done = subprocess.run([node, script, '--json'], cwd=root, capture_output=True)
    if done.returncode != 0 and not done.stdout:
        fail(['tools/font-text.mjs failed: ' + done.stderr.decode('utf-8', 'replace').strip()])
    texts = json.loads(done.stdout.decode('utf-8'))
    if texts['problems']:
        fail(texts['problems'])
    return texts


class Plan:
    """Which character goes into which output: the font stacks of typography.md §5, read backwards."""

    def __init__(self, texts, cmaps):
        self.texts = texts
        self.errors = []
        self.notes = []
        self.label = {ord(c) for c in texts['label']}
        sets = texts['sets']
        used = lambda lang, *uses: {ord(c) for use in uses for c in sets.get(lang, {}).get(use, '')}
        zh_ui = used('zh', 'ui', 'display')
        zh_text = used('zh', 'text')
        western = used('en', 'ui', 'text', 'display') | used('de', 'ui', 'text', 'display')

        # Symbols outside the range of the specification: the Latin font takes those it has.
        self.latin = set(LATIN)
        extra = {cp for cp in zh_ui | zh_text | western if not is_chinese(cp)} - LATIN - CHINESE_FIXED
        self.added = sorted(cp for cp in extra if cp in cmaps['sans'])
        self.latin.update(self.added)
        for cp in self.added:
            self.notes.append('%s is used but is outside the Latin range of typography.md §5: added to the Latin fonts (%s)'
                              % (show(cp), self.place(cp)))
        elsewhere = extra - self.latin  # left to the Chinese fonts, on Chinese pages only

        self.sans = {cp for cp in self.latin if cp in cmaps['sans']}
        self.sans_zh = self.sans - CHINESE_FORMS
        punctuation = {cp for cp in zh_ui | zh_text if is_chinese(cp) and not is_han(cp)} | elsewhere

        self.want = {
            'sans': self.latin,
            'display': self.latin,
            'hello': used('en', 'hello') | used('de', 'hello') | used('zh', 'hello'),
            'name': used('en', 'name') | used('de', 'name') | used('zh', 'name'),
            'hei': {cp for cp in zh_ui if cp not in self.sans_zh} | self.label | CHINESE_FIXED | punctuation,
            'label': set(self.label),
            'song': zh_text | CHINESE_FIXED | punctuation | self.latin,
        }

        # Every character of every text must have its font.
        self.need = {out['id']: {} for out in OUTPUTS}
        for lang, by_use in texts['where'].items():
            for use, places in by_use.items():
                for char, place in places.items():
                    cp = ord(char)
                    target = self.route(lang, use, cp)
                    if lang != 'zh' and is_han(cp) and cp not in self.label:
                        self.errors.append('%s in a text of an English or German page (%s): the page would download the '
                                           'Chinese font (typography.md §8.3, item 2)' % (show(cp), place))
                        continue
                    self.need[target].setdefault(cp, '%s, %s: %s' % (lang, use, place))
        for out in OUTPUTS:
            source = cmaps[out['source']]
            for cp, place in sorted(self.need[out['id']].items()):
                if cp not in self.want[out['id']]:
                    self.errors.append('%s has no font: it would have to be in %s, which does not take it (%s)'
                                       % (show(cp), out['family'], place))
                elif cp not in source and not (cp in BORROW and BORROW[cp] in source):
                    self.errors.append('%s is not in %s, the source of %s (%s)'
                                       % (show(cp), SOURCES[out['source']]['family'], out['family'], place))

    def place(self, cp):
        for by_use in self.texts['where'].values():
            for places in by_use.values():
                if chr(cp) in places:
                    return places[chr(cp)]
        return ''

    def route(self, lang, use, cp):
        if use in ('hello', 'name'):
            return use
        if lang != 'zh':
            if use == 'display':
                return 'display'
            return 'label' if cp in self.label else 'sans'
        if use == 'text':
            return 'song'
        return 'sans' if cp in self.sans_zh else 'hei'


# ---------------------------------------------------------------- the fonts

def build(out, source, path, wanted):
    """One output: subset, narrow the axes, rename, compress. Returns (bytes, facts)."""
    from fontTools.ttLib import TTFont
    from fontTools import subset
    from fontTools.varLib import instancer
    from fontTools.ttLib.tables._n_a_m_e import NameRecordVisitor

    font = TTFont(path, recalcTimestamp=False)
    best = font.getBestCmap()
    borrowed = {}
    for cp, base in BORROW.items():
        if cp in wanted and cp not in best and base in best:
            borrowed[cp] = base
            for table in font['cmap'].tables:
                if table.isUnicode() and table.format != 14 and base in table.cmap:
                    table.cmap[cp] = table.cmap[base]
    best = font.getBestCmap()
    have = sorted(cp for cp in wanted if cp in best)
    absent = sorted(cp for cp in wanted if cp not in best)

    options = subset.Options()
    options.layout_features = list(out['features'])
    options.name_IDs = [0, 13, 14]
    options.name_languages = [0x409]
    options.notdef_outline = True
    options.glyph_names = False
    options.hinting = False
    options.drop_tables += ['DSIG']
    subsetter = subset.Subsetter(options)
    subsetter.populate(unicodes=have)
    subsetter.subset(font)

    font = instancer.instantiateVariableFont(font, dict(out['axes']), inplace=False)

    # Names (§8.2, §9): copyright and licence stay as they are, the font gets the name the style
    # sheet uses, everything else goes. What fvar and STAT point to has to stay.
    family = out['family']
    if 'fvar' in font:
        for instance in font['fvar'].instances:
            instance.postscriptNameID = 0xFFFF
    visitor = NameRecordVisitor()
    visitor.visit(font)
    keep = {0, 13, 14} | {name_id for name_id in visitor.seen if name_id >= 256}
    table = font['name']
    table.names = [record for record in table.names if record.nameID in keep and record.platformID == 3]
    for name_id, value in ((1, family), (2, 'Regular'), (3, '%s;%s;subset' % (family, source['version'])), (4, family),
                           (6, family.replace(' ', ''))):
        table.setName(value, name_id, 3, 1, 0x409)

    font.flavor = 'woff2'
    buffer = io.BytesIO()
    font.save(buffer)
    data = buffer.getvalue()

    # Open the result again: what is really in it?
    check = TTFont(io.BytesIO(data))
    cmap = set(check.getBestCmap())
    problems = []
    if set(have) - cmap:
        problems.append('%s: lost %s while subsetting' % (family, ', '.join(u(cp) for cp in sorted(set(have) - cmap))))
    axes = {axis.axisTag: [round(axis.minValue), round(axis.maxValue)] for axis in check['fvar'].axes} if 'fvar' in check else {}
    expected = {tag: [v[0], v[1]] for tag, v in out['axes'].items() if isinstance(v, tuple)}
    if axes != expected:
        problems.append('%s: axes are %r, expected %r' % (family, axes, expected))
    names = {record.nameID: record.toUnicode() for record in check['name'].names}
    for name_id, value in names.items():
        if name_id in (0, 13, 14):
            continue
        for word in source['reserved'] + [source['family'], source['family'].replace(' ', '')]:
            if word.lower() in value.lower():
                problems.append('%s: name %d still says "%s" ("%s")' % (family, name_id, word, value))
    weight = check['OS/2'].usWeightClass
    return data, dict(cmap=cmap, absent=absent, borrowed=borrowed, axes=axes, names=names, problems=problems,
                      glyphs=check['maxp'].numGlyphs, weight=weight)


def css_weight(out):
    weight = out['axes']['wght']
    return '%d %d' % weight if isinstance(weight, tuple) else '%d' % weight


def style_sheet(built, plan):
    def face(family, src, weight, display, unicode_range=None):
        text = '@font-face {\n  font-family: "%s";\n  src: %s format("woff2");\n' % (family, src)
        text += '  font-weight: %s;\n  font-style: normal;\n  font-display: %s;\n' % (weight, display)
        if unicode_range:
            text += '  unicode-range: %s;\n' % wrap(unicode_range, '                 ')
        return text + '}\n'

    def url(out_id):
        out, data, _ = built[out_id]
        if out['file']:
            return 'url("../fonts/%s")' % out['file']
        return 'url("data:font/woff2;base64,%s")' % base64.b64encode(data).decode('ascii')

    weight = lambda out_id: css_weight(built[out_id][0])
    cmap = lambda out_id: built[out_id][2]['cmap']
    sans = cmap('sans') & plan.latin
    hei = HEI_RANGE | cmap('hei')  # the blocks of the specification, and whatever else the file has
    parts = [
        '/* GENERATED by tools/build-fonts.py. Do not edit: run the tool again.\n'
        '   The fonts of the site (docs/design/typography.md §5). Only @font-face rules; the rules\n'
        '   that use these families are in site.css. Origin and licences: assets/fonts/README.md. */\n',
        '/* Latin: interface, text and figures in all three languages. */\n'
        + face('Site Sans', url('sans'), weight('sans'), 'swap', ranges(sans)),
        '/* The same file for Chinese pages: dashes, quotes and the ellipsis are left to "Site Hei". */\n'
        + face('Site Sans zh', url('sans'), weight('sans'), 'swap', ranges(sans - CHINESE_FORMS)),
        '/* Display serif: the question on the home page and "coming soon", English and German. */\n'
        + face('Site Display', url('display'), weight('display'), 'swap'),
        '/* The word of the opening and the name in the header: inlined, there with the first paint. */\n'
        + face('Site Hello', url('hello'), weight('hello'), 'block')
        + face('Site Name', url('name'), weight('name'), 'block'),
        '/* Chinese headings, interface and figures. */\n'
        + face('Site Hei', url('hei'), weight('hei'), 'swap', ranges(hei)),
        '/* The Chinese characters every page shows (the language switcher). This rule must follow\n'
        '   the one above, and its font-weight must be the same, character for character. */\n'
        + face('Site Hei', url('label'), weight('hei'), 'swap', ranges(cmap('label') - {0x20, 0xA0})),
        '/* Chinese content. */\n'
        + face('Site Song', url('song'), weight('song'), 'swap'),
    ]
    return '\n'.join(parts)


def manifest(built, plan, sources, texts):
    fonts = []
    for out in OUTPUTS:
        _, data, facts = built[out['id']]
        source = SOURCES[out['source']]
        entry = {
            'family': out['family'],
            'file': 'assets/fonts/' + out['file'] if out['file'] else None,
            'inline': None if out['file'] else 'assets/css/fonts.css',
            'bytes': len(data),
            'sha256': sha256(data),
            'source': {'family': source['family'], 'file': source['file'], 'version': source['version'],
                       'sha256': sources[out['source']]['sha256']},
            'weight': css_weight(out),
            'axes': facts['axes'],
            'features': out['features'],
            'glyphs': facts['glyphs'],
            'characters': len(facts['cmap']),
            'codepoints': ranges(facts['cmap']),
        }
        if facts['borrowed']:
            entry['borrowed'] = {u(cp): u(base) for cp, base in sorted(facts['borrowed'].items())}
        if facts['absent']:
            entry['notInSource'] = ranges(facts['absent'])
        fonts.append({key: value for key, value in entry.items() if value is not None})
    size = lambda out_id: len(built[out_id][1])
    return {
        'about': 'GENERATED by tools/build-fonts.py; read by tools/check-fonts.mjs. What each font of the site '
                 'contains. codepoints uses the syntax of unicode-range. Sizes are bytes of WOFF2.',
        'fonts': fonts,
        'pages': [{'page': page, 'fonts': ['assets/fonts/' + built[i][0]['file'] for i in ids],
                   'bytes': sum(size(i) for i in ids)} for page, ids in PAGES],
        'inlineBytes': size('hello') + size('name'),
        'addedToLatinRange': ranges(plan.added),
    }


def readme(built, sources):
    rows = []
    for out in OUTPUTS:
        _, data, facts = built[out['id']]
        source = SOURCES[out['source']]
        weight = out['axes']['wght']
        axes = 'weight kept variable from %d to %d' % weight if isinstance(weight, tuple) else 'weight fixed at %d' % weight
        if 'wdth' in out['axes']:
            axes += ', width fixed at %d' % out['axes']['wdth']
        where = '`%s`' % out['file'] if out['file'] else 'inlined in `assets/css/fonts.css`'
        rows.append('| %s | %s | %s %s | %d | %s; renamed "%s" |' % (
            where, kb(len(data)), source['family'], source['version'], len(facts['cmap']), axes, out['family']))
    licences = '\n'.join(
        '| %s | %s | `ofl/%s/%s` | `%s` |' % (s['family'], s['version'], s['dir'], s['file'], s['licence'])
        for s in SOURCES.values())
    return '''# Fonts

GENERATED by `tools/build-fonts.py`. Do not edit: run the tool again.

The site serves its own fonts and requests none from elsewhere. The files here are modified
versions of four typefaces, each under the SIL Open Font License 1.1. The licence texts are
in this directory, unchanged. The fonts are not sold on their own.

| Original | Version | Taken from github.com/google/fonts | Licence |
|---|---|---|---|
%s

What was changed, for every file:

- cut down to the characters the site shows (`fonts.json` lists them);
- weight narrowed or fixed, hinting removed, layout features reduced to those in use;
- renamed. The files no longer carry the names of the originals; IBM Plex Sans is published
  with the Reserved Font Name "Plex", which a modified version may not use. Copyright and
  licence notices inside the files are kept as they were;
- converted to WOFF2.

| File | Size | Based on | Characters | Changes |
|---|---|---|---|---|
%s

Which rule uses which file is in `assets/css/fonts.css`; why these typefaces, in
`docs/design/typography.md`.
''' % (licences, '\n'.join(rows))


def main():
    parser = argparse.ArgumentParser(description='Build the font files of the site (docs/design/typography.md §8).')
    parser.add_argument('--sources', required=True, help='directory with the original fonts, outside the repository')
    parser.add_argument('--pylib', help='directory with the brotli package')
    parser.add_argument('--node', default=shutil.which('node') or 'node')
    parser.add_argument('--any-source', action='store_true', help='accept font files other than the measured versions')
    parser.add_argument('--dry-run', action='store_true')
    args = parser.parse_args()
    root = os.path.dirname(HERE)  # the repository this file is in

    if args.pylib:
        sys.path.insert(0, os.path.abspath(args.pylib))
    try:
        import brotli  # noqa: F401  (fontTools needs it for WOFF2)
        from fontTools.ttLib import TTFont
    except ImportError as error:
        fail(['%s. fontTools must be installed, and --pylib must name a directory with brotli '
              '(python -m pip install --target <directory> brotli)' % error])

    # The sources, as they were measured.
    sources = {}
    problems = []
    for key, source in SOURCES.items():
        path = os.path.join(args.sources, source['dir'], source['file'])
        licence = os.path.join(args.sources, source['dir'], 'OFL.txt')
        for needed in (path, licence):
            if not os.path.isfile(needed):
                problems.append('missing: %s/%s' % (source['dir'], os.path.basename(needed)))
        if problems:
            continue
        with open(path, 'rb') as handle:
            digest = sha256(handle.read())
        if digest != source['sha256'] and not args.any_source:
            problems.append('%s is not version %s as measured in typography.md §8.1 (SHA-256 %s). '
                            'Use --any-source to build from it anyway.' % (source['file'], source['version'], digest))
        with open(licence, 'rb') as handle:
            sources[key] = dict(path=path, sha256=digest, licence=handle.read())
    if problems:
        fail(problems)

    print('Reading the texts of the site ...', flush=True)
    texts = read_texts(args.node, root)
    cmaps = {key: set(TTFont(source['path'], lazy=True).getBestCmap()) for key, source in sources.items()}
    plan = Plan(texts, cmaps)
    if plan.errors:
        fail(plan.errors)

    built = {}
    for out in OUTPUTS:
        print('Building %s ...' % (out['file'] or out['family'] + ' (inline)'), flush=True)
        data, facts = build(out, SOURCES[out['source']], sources[out['source']]['path'], plan.want[out['id']])
        problems += facts['problems']
        lost = sorted(set(plan.need[out['id']]) - facts['cmap'])
        problems += ['%s: %s is used on the site but is not in the file (%s)'
                     % (out['family'], show(cp), plan.need[out['id']][cp]) for cp in lost]
        built[out['id']] = (out, data, facts)
    if problems:
        fail(problems)

    files = {}
    for out in OUTPUTS:
        if out['file']:
            files['assets/fonts/' + out['file']] = built[out['id']][1]
    files['assets/css/fonts.css'] = style_sheet(built, plan).encode('utf-8')
    files['assets/fonts/fonts.json'] = (json.dumps(manifest(built, plan, sources, texts), ensure_ascii=False, indent=2)
                                        + '\n').encode('utf-8')
    files['assets/fonts/README.md'] = readme(built, sources).encode('utf-8')
    for key, source in SOURCES.items():
        files['assets/fonts/' + source['licence']] = sources[key]['licence']

    print()
    han = lambda out_id: sum(1 for cp in built[out_id][2]['cmap'] if is_han(cp))
    for out in OUTPUTS:
        _, data, facts = built[out['id']]
        axes = ', '.join('%s %g-%g' % (tag, low, high) for tag, (low, high) in facts['axes'].items()) or 'weight %d' % facts['weight']
        print('  %-30s %9s  %4d characters (%d Chinese), %4d glyphs, %s'
              % (out['file'] or out['family'] + ' (inline)', kb(len(data)), len(facts['cmap']), han(out['id']), facts['glyphs'], axes))
        if facts['borrowed']:
            print('  %-30s borrowed: %s' % ('', ', '.join('%s from %s' % (u(a), u(b)) for a, b in sorted(facts['borrowed'].items()))))
        if facts['absent']:
            print('  %-30s not in the source: %s' % ('', ranges(facts['absent'])))
    inline = len(built['hello'][1]) + len(built['name'][1])
    print()
    for page, ids in PAGES:
        total = sum(len(built[i][1]) for i in ids)
        print('  %-44s %9s  + %s inline' % (page, kb(total), kb(inline)))
        if total + inline > BUDGET:
            print('  ! over the %s ceiling for the fonts of a page (typography.md §1)' % kb(BUDGET))
    for note in plan.notes:
        print('  note: ' + note)

    if args.dry_run:
        print('\n--dry-run: nothing written.')
        return 0
    print()
    for relative, data in sorted(files.items()):
        path = os.path.join(root, *relative.split('/'))
        if os.path.isfile(path):
            with open(path, 'rb') as handle:
                if handle.read() == data:
                    print('  unchanged  ' + relative)
                    continue
        os.makedirs(os.path.dirname(path), exist_ok=True)
        with open(path, 'wb') as handle:
            handle.write(data)
        print('  written    ' + relative)

    print('\nChecking (node tools/check-fonts.mjs) ...', flush=True)
    checked = subprocess.run([args.node, os.path.join(HERE, 'check-fonts.mjs')], cwd=root)
    if checked.returncode == 0:
        print('Next: node tools/check-figures.mjs, once the style sheet uses these fonts.')
    return checked.returncode


if __name__ == '__main__':
    sys.exit(main())
