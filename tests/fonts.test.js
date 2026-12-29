// The pieces of the font tools that can be tested without font files: how texts are
// classified and found (tools/font-text.mjs) and how a character is looked up through the
// @font-face rules (tools/check-fonts.mjs). Whether today's font files cover today's texts is
// not tested here; that is `node tools/check-fonts.mjs`.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { classify, walk, htmlTexts, codeStrings, cssContentStrings, summarize, TEXT_CLASSES } from '../tools/font-text.mjs';
import { parseRanges, inRanges, parseFontFaces, resolve, contentSelectors, STACKS } from '../tools/check-fonts.mjs';

const strings = (value, start = []) => {
  const out = [];
  walk(value, (text, path, lang) => out.push([path.join('.'), lang, text]), start);
  return out;
};

test('walk: an object keyed by language gives each language its text, at any depth', () => {
  assert.deepEqual(strings({ title: { zh: '标题', en: 'Title', de: 'Titel' } }), [
    ['title', 'zh', '标题'], ['title', 'en', 'Title'], ['title', 'de', 'Titel'],
  ]);
  assert.deepEqual(strings({ facts: { zh: ['甲', '乙'], en: ['A', 'B'] } }), [
    ['facts.0', 'zh', '甲'], ['facts.1', 'zh', '乙'], ['facts.0', 'en', 'A'], ['facts.1', 'en', 'B'],
  ]);
  assert.deepEqual(strings({ text: [{ text: 'Q. Liu', bold: true }, ', plain'] }), [['text.0.text', null, 'Q. Liu'], ['text.1', null, ', plain']]);
});

test('walk: addresses, file names and the markup of drawings are not text', () => {
  assert.deepEqual(strings({ href: 'https://example.org/θ', file: 'clip', pdf: 'a.pdf', svg: '<text>θ</text>', seconds: 29, label: 'E-mail' }), [['label', null, 'E-mail']]);
});

test('classify: content sentences, the display lines, the two words of the brand', () => {
  const uses = (file, ...path) => classify(`assets/js/content/${file}`, path).uses;
  assert.deepEqual(uses('strings.js', 'STRINGS', 'home.question'), ['display']);
  assert.deepEqual(uses('strings.js', 'STRINGS', 'soon.title'), ['display']);
  assert.deepEqual(uses('strings.js', 'STRINGS', 'soon.body'), ['text']);
  assert.deepEqual(uses('strings.js', 'STRINGS', 'a11y.skip'), ['ui']);
  assert.deepEqual(uses('strings.js', 'STRINGS', 'a.key.added.later'), ['ui']);
  assert.deepEqual(uses('projects.js', 'PROJECTS', 0, 'summary'), ['text']);
  assert.deepEqual(uses('projects.js', 'PROJECTS', 0, 'facts', 1), ['text']);
  assert.deepEqual(uses('projects.js', 'PROJECTS', 0, 'title'), ['ui']);
  assert.deepEqual(uses('notes.js', 'NOTES', 'unicycle', 0, 'flaw'), ['text']);
  assert.deepEqual(uses('notes.js', 'NOTES', 'unicycle', 0, 'fix'), ['text']);
  assert.deepEqual(uses('videos.js', 'VIDEOS', 'unicycle', 0, 'caption'), ['ui']);
  assert.deepEqual(uses('videos.js', 'VIDEOS', 'unicycle', 0, 'desc'), ['ui', 'text']);
  assert.deepEqual(uses('brand.js', 'BRAND', 'hello', 'text'), ['hello']);
  assert.deepEqual(uses('brand.js', 'BRAND', 'name', 'text'), ['name']);
  assert.equal(classify('assets/js/content/brand.js', ['BRAND', 'hello', 'kind']).skip, true);
  assert.deepEqual(uses('a-file-added-later.js', 'ANYTHING', 'deep', 3), ['ui']);
  // The sentences of the résumé page and of the guestbook are content too.
  for (const key of ['resume.note', 'guestbook.note', 'guestbook.empty.text', 'guestbook.limited.text', 'guestbook.error.text',
    'guestbook.stale', 'guestbook.staleLimited', 'guestbook.partial']) {
    assert.deepEqual(uses('strings.js', 'STRINGS', key), ['text'], key);
  }
  // Titles, buttons and the note with the time of reading are interface.
  for (const key of ['nav.resume', 'guestbook.empty.title', 'guestbook.write', 'guestbook.fetched', 'guestbook.showMore']) {
    assert.deepEqual(uses('strings.js', 'STRINGS', key), ['ui'], key);
  }
  assert.deepEqual(TEXT_CLASSES, ['p-sum', 'facts', 'soon-body', 'n-flaw', 'n-fix', 'x-note', 'gb-sub', 'gb-notice', 'gb-tail-text']);
});

test('classify: the résumé is English on every page; the brief of a figure is Chinese only', () => {
  assert.deepEqual(classify('assets/js/content/resume.js', ['RESUME', 'sections', 0, 'title']), { uses: ['ui'], lang: 'en' });
  assert.deepEqual(classify('assets/js/content/resume.js', ['RESUME', 'name']), { uses: ['ui', 'name'], lang: 'en' });
  assert.equal(classify('assets/js/figures/unicycle.js', ['data', 'brief']).lang, 'zh');
  assert.equal(classify('assets/js/figures/unicycle.js', ['data', 'texts', 4, 'text']).lang, undefined);
});

test('htmlTexts: text nodes of the body with the tag in front; no scripts, styles, drawings, comments', () => {
  const html = `<!doctype html><html><head><title>Not this</title><script>var a = "nor this";</script></head>
<body><!-- nor this --><a class="skip" data-t="a11y.skip">Skip to content</a>
<span data-brand="name">Qiming Liu</span><svg><text>θ</text></svg><style>.x { content: "y" }</style>
<p>Caf&eacute; &amp; 5&nbsp;&#8451; &#x2011;</p><input placeholder="Search…"><b>bold</b> tail</body></html>`;
  const problems = [];
  const found = htmlTexts(html, problems, 'page.html');
  assert.deepEqual(found.map(f => f.text.trim()), ['Skip to content', 'Qiming Liu', 'Caf&eacute; & 5\u00a0\u2103 \u2011', 'Search…', 'bold', 'tail']);
  assert.match(found[0].open, /data-t="a11y\.skip"/);
  assert.match(found[1].open, /data-brand="name"/);
  assert.equal(found.at(-1).open, null, 'text after a closing tag belongs to no opening tag');
  assert.deepEqual(problems, ['page.html: the entity &eacute; is not understood here; write the character itself']);
});

test('codeStrings: string and template literals, not comments, not regular expressions', () => {
  const source = [
    "// a comment with '月' in quotes",
    '/* and "日" in a block',
    '   over two lines */',
    "const stop = lang === 'zh' ? '。' : '.';",
    'const day = `${at.month}月${at.day}日 ${clock}`;',
    'const re = /[.。"!?]$/.test(title) ? 1 : a / b / c;',
    'return /["\']年/.test(x);',
    'const nested = `a${ { b: `内${1}层` }.b }z`;',
    'const escaped = "say \\"时\\"";',
  ].join('\n');
  const found = codeStrings(source);
  const chinese = found.map(f => f.text).join('').match(/\p{Script=Han}|。/gu);
  assert.deepEqual(chinese, ['。', '月', '日', '内', '层', '时']);
  assert.equal(found.find(f => f.text === '。').line, 4);
  assert.equal(found.find(f => f.text.includes('月')).line, 5);
});

test('cssContentStrings: the strings of content declarations, escapes resolved', () => {
  const css = `/* content: "no" */ .a::after { content: "\\201C" attr(x) ' · '; } .b { --content: "no"; content: "第\\9875"; }`;
  assert.deepEqual(cssContentStrings(css), ['\u201c', ' · ', '第页']);
});

test('summarize: characters per language and use, each with the first place it occurs', () => {
  const { sets, where } = summarize({
    items: [
      { lang: 'zh', use: 'ui', where: 'first', text: '标题\n标' },
      { lang: 'zh', use: 'ui', where: 'second', text: '题目' },
      { lang: 'en', use: 'display', where: 'third', text: 'Hi' },
    ],
    label: '', sources: [], problems: [],
  });
  assert.equal(sets.zh.ui, [...'标题目'].sort().join(''));
  assert.equal(where.zh.ui['题'], 'first');
  assert.equal(where.zh.ui['目'], 'second');
  assert.equal(sets.en.display, 'Hi');
  assert.equal('\n' in where.zh.ui, false);
});

test('parseRanges reads the syntax of unicode-range', () => {
  assert.deepEqual(parseRanges('U+0020-007E, U+00B7,U+4e00-9fff'), [[0x20, 0x7e], [0xb7, 0xb7], [0x4e00, 0x9fff]]);
  assert.equal(inRanges(parseRanges('U+0020-007E, U+00B7'), 0x41), true);
  assert.equal(inRanges(parseRanges('U+0020-007E, U+00B7'), 0xb8), false);
  assert.throws(() => parseRanges('U+00??'), /not a range/);
});

const CSS = `
/* a comment with @font-face { font-family: "No"; } */
@font-face { font-family: "Site Sans"; src: url("../fonts/sans.woff2") format("woff2"); font-weight: 400 600; font-display: swap;
  unicode-range: U+0020-007E, U+2014, U+201C-201D; }
@font-face { font-family: "Site Sans zh"; src: url("../fonts/sans.woff2") format("woff2"); font-weight: 400 600; unicode-range: U+0020-007E; }
@font-face { font-family: "Site Hello"; src: url("data:font/woff2;base64,AAAA") format("woff2"); font-weight: 300; font-display: block; }
@font-face { font-family: "Site Hei"; src: url("../fonts/hei.woff2") format("woff2"); font-weight: 400 600; unicode-range: U+2014, U+201C-201D, U+4E00-9FFF; }
@font-face { font-family: "Site Hei"; src: url("../fonts/label.woff2") format("woff2"); font-weight: 400 600; unicode-range: U+4E2D, U+6587; }
@font-face { font-family: "Site Song"; src: url("../fonts/song.woff2") format("woff2"); font-weight: 500; }
`;

test('parseFontFaces: family, address, weight, display and range of every rule, in order', () => {
  const faces = parseFontFaces(CSS);
  assert.deepEqual(faces.map(f => f.family), ['Site Sans', 'Site Sans zh', 'Site Hello', 'Site Hei', 'Site Hei', 'Site Song']);
  assert.equal(faces[0].url, '../fonts/sans.woff2');
  assert.equal(faces[0].weight, '400 600');
  assert.equal(faces[0].display, 'swap');
  assert.deepEqual(faces[0].ranges, [[0x20, 0x7e], [0x2014, 0x2014], [0x201c, 0x201d]]);
  assert.equal(faces[2].url, 'data:font/woff2;base64,AAAA');
  assert.equal(faces[5].ranges, null);
});

test('resolve: families in order, the last rule of a family first, only inside its unicode-range', () => {
  const faces = parseFontFaces(CSS);
  const files = {
    '../fonts/sans.woff2': 'A—“”',
    '../fonts/hei.woff2': '中文字—“”',
    '../fonts/label.woff2': '中文',
    '../fonts/song.woff2': 'A字。',
  };
  const has = (face, cp) => (files[face.url] ?? '').includes(String.fromCodePoint(cp));
  const file = (lang, use, char) => resolve(faces, STACKS[use][lang], char.codePointAt(0), has)?.url ?? null;

  assert.equal(file('en', 'ui', 'A'), '../fonts/sans.woff2');
  assert.equal(file('en', 'ui', '“'), '../fonts/sans.woff2', 'English quotes are Latin');
  assert.equal(file('zh', 'ui', '“'), '../fonts/hei.woff2', 'Chinese pages leave quotes to the Chinese font');
  assert.equal(file('zh', 'ui', '—'), '../fonts/hei.woff2');
  assert.equal(file('zh', 'ui', 'A'), '../fonts/sans.woff2', 'Latin letters in Chinese headings are Latin');
  assert.equal(file('en', 'ui', '中'), '../fonts/label.woff2', 'the switcher uses the small file');
  assert.equal(file('zh', 'ui', '中'), '../fonts/label.woff2', 'the later rule wins where two ranges overlap');
  assert.equal(file('zh', 'ui', '字'), '../fonts/hei.woff2');
  assert.equal(file('zh', 'text', '字'), '../fonts/song.woff2');
  assert.equal(file('zh', 'text', 'A'), '../fonts/song.woff2', 'content takes its Latin from the Song font');
  assert.equal(file('zh', 'text', '中'), null, 'a character the Song file lacks falls to a system font');
  assert.equal(file('zh', 'ui', '。'), null, 'outside every unicode-range');
  assert.equal(file('en', 'display', 'A'), null, 'no rule for "Site Display" here');
});

test('contentSelectors: which classes a style sheet sets in var(--font-text)', () => {
  const css = `
    :lang(zh-CN) { --font-text: "Site Song", var(--sys-song); --other: var(--font-text); }
    body, [lang] { font-family: var(--font-ui); }
    /* .ghost { font-family: var(--font-text); } */
    :lang(zh-CN) :is(.p-sum, .facts, .soon-body) { font-family: var(--font-text); font-weight: 500; }
    @media (max-width: 700px) { .doc:lang(zh-CN) > .n-flaw, .leaf .n-fix.wide { font: 500 1em/1.7 var(--font-text); } }
  `;
  assert.deepEqual(contentSelectors(css), [
    { selector: ':lang(zh-CN) :is(.p-sum, .facts, .soon-body)', classes: ['p-sum', 'facts', 'soon-body'] },
    { selector: '.doc:lang(zh-CN) > .n-flaw', classes: ['n-flaw'] },
    { selector: '.leaf .n-fix.wide', classes: ['n-fix', 'wide'] },
  ]);
});
