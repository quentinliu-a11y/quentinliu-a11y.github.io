import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseHash, formatHash, isHomeHash, PAGE_NAMES, VIEWS } from '../assets/js/lib/route.js';
import { chooseLang } from '../assets/js/lib/i18n.js';

const ids = ['unicycle', 'mcm-2024', 'pcaai-2025'];

test('an empty address is the home view with no language', () => {
  for (const hash of ['', '#', '#/', '#//']) {
    assert.deepEqual(parseHash(hash, ids), { lang: null, view: 'home', project: null, page: null }, JSON.stringify(hash));
  }
});

test('the first segment may be a language', () => {
  assert.deepEqual(parseHash('#/de', ids), { lang: 'de', view: 'home', project: null, page: null });
  assert.deepEqual(parseHash('#/zh/', ids), { lang: 'zh', view: 'home', project: null, page: null });
  assert.deepEqual(parseHash('#/en/indie', ids), { lang: 'en', view: 'indie', project: null, page: null });
});

test('views work without a language segment', () => {
  assert.deepEqual(parseHash('#/engineer', ids), { lang: null, view: 'engineer', project: null, page: null });
  assert.deepEqual(parseHash('#/indie', ids), { lang: null, view: 'indie', project: null, page: null });
});

test('a project is addressed by its id', () => {
  assert.deepEqual(parseHash('#/en/engineer/pcaai-2025', ids), { lang: 'en', view: 'engineer', project: 'pcaai-2025', page: null });
  assert.deepEqual(parseHash('#/engineer/mcm-2024', ids), { lang: null, view: 'engineer', project: 'mcm-2024', page: null });
});

test('letter case in a hand-typed address does not matter', () => {
  assert.deepEqual(parseHash('#/EN/Engineer/PCAAI-2025', ids), { lang: 'en', view: 'engineer', project: 'pcaai-2025', page: null });
  assert.deepEqual(parseHash('#/De/INDIE', ids), { lang: 'de', view: 'indie', project: null, page: null });
});

test('a project may also be addressed by its position, starting at 1', () => {
  assert.equal(parseHash('#/de/engineer/1', ids).project, 'unicycle');
  assert.equal(parseHash('#/de/engineer/3', ids).project, 'pcaai-2025');
  assert.equal(parseHash('#/de/engineer/0', ids).project, null);
  assert.equal(parseHash('#/de/engineer/4', ids).project, null);
});

test('unknown parts fall back instead of failing', () => {
  assert.deepEqual(parseHash('#/fr/engineer', ids), { lang: null, view: 'home', project: null, page: null });
  assert.deepEqual(parseHash('#/en/nowhere', ids), { lang: 'en', view: 'home', project: null, page: null });
  assert.deepEqual(parseHash('#/en/engineer/nope', ids), { lang: 'en', view: 'engineer', project: null, page: null });
  assert.deepEqual(parseHash('#content', ids), { lang: null, view: 'home', project: null, page: null });
  assert.deepEqual(parseHash('#/en/indie/unicycle', ids), { lang: 'en', view: 'indie', project: null, page: null }, 'only the engineer view has projects');
  assert.deepEqual(parseHash('#/EN/Engineer', ids), { lang: 'en', view: 'engineer', project: null, page: null }, 'case does not matter');
  assert.deepEqual(parseHash('#/en/engineer/%E0%A4%A', ids), { lang: 'en', view: 'engineer', project: null, page: null }, 'broken escapes do not throw');
});

test('formatHash writes the canonical address', () => {
  assert.equal(formatHash({ lang: 'zh', view: 'home' }), '#/zh');
  assert.equal(formatHash({ lang: 'en', view: 'engineer' }), '#/en/engineer');
  assert.equal(formatHash({ lang: 'en', view: 'engineer', project: 'pcaai-2025', page: null }), '#/en/engineer/pcaai-2025');
  assert.equal(formatHash({ lang: 'de', view: 'indie', project: 'pcaai-2025', page: null }), '#/de/indie');
});

test('formatHash and parseHash round-trip', () => {
  for (const lang of ['zh', 'en', 'de']) {
    for (const [view, project, page] of [['home', null, null], ['indie', null, null], ['engineer', null, null],
      ['engineer', 'unicycle', null], ['engineer', 'pcaai-2025', null], ['engineer', 'unicycle', 'notes'], ['engineer', 'unicycle', 'demos']]) {
      const route = { lang, view, project, page };
      assert.deepEqual(parseHash(formatHash(route), ids), route);
    }
  }
});

test('a sheet of a project is a fourth segment, the same word in every language', () => {
  assert.deepEqual(parseHash('#/de/engineer/unicycle/notes', ids), { lang: 'de', view: 'engineer', project: 'unicycle', page: 'notes' });
  assert.deepEqual(parseHash('#/zh/engineer/unicycle/demos', ids), { lang: 'zh', view: 'engineer', project: 'unicycle', page: 'demos' });
  assert.equal(parseHash('#/engineer/mcm-2024/notes', ids).page, 'notes', 'without a language');
  assert.equal(parseHash('#/EN/Engineer/Unicycle/NOTES/', ids).page, 'notes', 'case and a trailing slash do not matter');
  assert.equal(parseHash('#/en/engineer/1/demos', ids).page, 'demos', 'the project may be given by position');
  assert.equal(PAGE_NAMES.join(), 'notes,demos');
});

test('the first sheet has no name; an unknown name is the first sheet', () => {
  for (const hash of ['#/en/engineer/unicycle', '#/en/engineer/unicycle/', '#/en/engineer/unicycle/figure', '#/en/engineer/unicycle/page2',
    '#/en/engineer/unicycle/2', '#/en/engineer/unicycle/%E0%A4%A']) {
    assert.equal(parseHash(hash, ids).page, null, hash);
  }
  // Whether this project has that sheet is not for the address to know.
  assert.equal(parseHash('#/en/engineer/mcm-2024/demos', ids).page, 'demos');
});

test('a sheet needs a project, and only the engineer view has sheets', () => {
  assert.equal(parseHash('#/en/engineer/notes', ids).page, null);
  assert.equal(parseHash('#/en/engineer/nope/notes', ids).page, null);
  assert.equal(parseHash('#/en/indie/unicycle/notes', ids).page, null);
  assert.equal(parseHash('#/en/notes', ids).page, null);
});

test('formatHash writes the sheet only where there is one to name', () => {
  assert.equal(formatHash({ lang: 'de', view: 'engineer', project: 'unicycle', page: 'notes' }), '#/de/engineer/unicycle/notes');
  assert.equal(formatHash({ lang: 'de', view: 'engineer', project: 'unicycle', page: 'demos' }), '#/de/engineer/unicycle/demos');
  assert.equal(formatHash({ lang: 'de', view: 'engineer', project: 'unicycle', page: 'figure' }), '#/de/engineer/unicycle', 'the first sheet has no name');
  assert.equal(formatHash({ lang: 'de', view: 'engineer', project: 'unicycle', page: null }), '#/de/engineer/unicycle');
  assert.equal(formatHash({ lang: 'de', view: 'engineer', project: 'unicycle', page: 'x/../y' }), '#/de/engineer/unicycle', 'nothing but the known names');
  assert.equal(formatHash({ lang: 'de', view: 'engineer', page: 'notes' }), '#/de/engineer', 'no sheet without a project');
  assert.equal(formatHash({ lang: 'de', view: 'indie', page: 'notes' }), '#/de/indie');
  assert.equal(formatHash({ lang: 'de', view: 'home', page: 'notes' }), '#/de');
});

test('the résumé and the guestbook have an address each, with nothing after it', () => {
  for (const view of ['resume', 'guestbook']) {
    assert.ok(VIEWS.includes(view));
    for (const lang of ['zh', 'en', 'de']) {
      assert.equal(formatHash({ lang, view }), `#/${lang}/${view}`);
      assert.deepEqual(parseHash(`#/${lang}/${view}`, ids), { lang, view, project: null, page: null });
    }
    assert.deepEqual(parseHash(`#/${view}`, ids), { lang: null, view, project: null, page: null }, 'the language may be missing');
    assert.deepEqual(parseHash(`#/EN/${view.toUpperCase()}/`, ids), { lang: 'en', view, project: null, page: null });
    // What follows the name means nothing here: no project, no sheet.
    assert.deepEqual(parseHash(`#/de/${view}/${ids[0]}/notes`, ids), { lang: 'de', view, project: null, page: null });
    assert.equal(formatHash({ lang: 'de', view, project: ids[0], page: 'notes' }), `#/de/${view}`);
  }
  assert.equal(parseHash('#/en/resumes', ids).view, 'home', 'only the exact word');
  assert.equal(parseHash('#/en/home', ids).view, 'home');
  assert.equal(formatHash({ lang: 'en', view: 'nowhere' }), '#/en');
});

test('isHomeHash agrees with parseHash', () => {
  const cases = ['', '#', '#/', '#/zh', '#/en/', '#/de', '#/en/engineer', '#/indie', '#/en/indie', '#/engineer/unicycle',
    '#/fr', '#/en/nowhere', '#content', '#/en/engineer/unicycle/notes', '#/engineer/unicycle/demos',
    '#/zh/resume', '#/guestbook', '#/de/guestbook/', '#/en/resumes'];
  for (const hash of cases) {
    assert.equal(isHomeHash(hash), parseHash(hash, ids).view === 'home', JSON.stringify(hash));
  }
});

test('the inline boot script in index.html decides "is this the home view" the same way', () => {
  // The inline script runs before any module loads, so it carries its own copy of the test.
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const match = html.match(/var INNER = (\/.+\/[a-z]*);/);
  assert.ok(match, 'index.html must define `var INNER = /…/;` in its inline script');
  const inner = new RegExp(match[1].slice(1, match[1].lastIndexOf('/')), match[1].slice(match[1].lastIndexOf('/') + 1));
  const cases = ['', '#', '#/', '#/zh', '#/en/', '#/de', '#/DE', '#/en/engineer', '#/indie', '#/en/indie', '#engineer',
    '#/engineer/unicycle', '#/fr', '#/fr/engineer', '#/en/nowhere', '#content', '#/en/engineer/1', '#//en//indie/',
    '#/en/engineering', '#/indiegogo', '#/de/engineer/unicycle/notes', '#/engineer/unicycle/demos',
    '#/zh/resume', '#/resume', '#/RESUME', '#/de/guestbook', '#/guestbook/', '#//en//guestbook', '#/en/resumes', '#/en/guestbooks',
    '#resume', '#/fr/resume'];
  for (const hash of cases) {
    assert.equal(!inner.test(hash), isHomeHash(hash), JSON.stringify(hash));
  }
});

test('the inline boot script in index.html picks the language the way the module does', () => {
  // The fonts of a text depend on the language, so <html lang> is set before the first style
  // is computed, by a copy of parseHash + chooseLang in the inline script.
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const source = html.match(/var bootLang = (function \(hash, stored, preferred\) \{[\s\S]*?\n {2}\});/);
  assert.ok(source, 'index.html must define `var bootLang = function (hash, stored, preferred) { … };`');
  const bootLang = new Function(`return ${source[1]}`)();
  const hashes = ['', '#', '#/', '#/zh', '#/ZH/', '#/de/engineer/unicycle', '#/en/resume', '#//de//guestbook', '#/fr', '#/fr/engineer',
    '#/engineer/unicycle', '#zh', '#/zh-CN', '#/%7A%68/indie', '#/%E0%A4%A/x', '#content', '#/english', '#/de%2Fengineer'];
  const stores = [null, 'zh', 'en', 'de', 'fr', '', 'ZH', 'zh-CN'];
  const preferences = [[], ['zh-CN', 'en'], ['fr-FR', 'de-AT', 'en'], ['ja'], ['EN-us'], [' de '], ['zh-Hant-TW'], undefined, null, [null, 7, 'de']];
  for (const hash of hashes) for (const stored of stores) for (const preferred of preferences) {
    const expected = chooseLang({ url: parseHash(hash).lang, stored, preferred });
    assert.equal(bootLang(hash, stored, preferred), expected, JSON.stringify({ hash, stored, preferred }));
  }
  assert.match(html, /root\.lang = lang === 'zh' \? 'zh-CN' : lang;/, 'and writes it to <html lang>');
});

test('the page loads its own fonts, the generated rules first, and none of the earlier ones', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const fonts = html.indexOf('<link rel="stylesheet" href="assets/css/fonts.css">');
  const site = html.indexOf('<link rel="stylesheet" href="assets/css/site.css">');
  assert.ok(fonts > 0 && site > fonts, 'fonts.css comes before site.css');
  // Every page preloads the Latin face; the others are added by the inline script, by language and view.
  assert.deepEqual([...html.matchAll(/<link rel="preload" href="([^"]+)"/g)].map(m => m[1]), ['assets/fonts/site-sans-latin.woff2']);
  for (const name of ['site-hei', 'site-song-500', 'site-display-latin-300']) assert.ok(html.includes(`'${name}'`), `${name} is preloaded where it is needed`);
  assert.ok(!html.includes('site-hei-label'), 'the two characters of the switcher are not worth a preload');
  const css = readFileSync(new URL('../assets/css/site.css', import.meta.url), 'utf8');
  assert.doesNotMatch(css, /@font-face\s*\{/, 'site.css has no @font-face of its own');
  for (const text of [html, css]) assert.doesNotMatch(text, /inter-latin|cormorant-garamond|"Inter"|"Cormorant Garamond"|https?:\/\/fonts\./i);
});
