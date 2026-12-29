import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  LANGS, HTML_LANG, DEFAULT_LANG, matchLang, chooseLang, translate, validateStrings, plain, afterName, EMPTY_ON_PURPOSE,
} from '../assets/js/lib/i18n.js';
import { STRINGS, LANGUAGE_NAMES } from '../assets/js/content/strings.js';

test('three languages, each with an html lang tag', () => {
  assert.deepEqual(LANGS, ['zh', 'en', 'de']);
  assert.deepEqual(HTML_LANG, { zh: 'zh-CN', en: 'en', de: 'de' });
  assert.equal(DEFAULT_LANG, 'en');
});

test('matchLang maps browser language tags onto site languages', () => {
  assert.equal(matchLang('zh-CN'), 'zh');
  assert.equal(matchLang('zh-Hant-TW'), 'zh');
  assert.equal(matchLang('ZH'), 'zh');
  assert.equal(matchLang('de-AT'), 'de');
  assert.equal(matchLang('en-GB'), 'en');
  assert.equal(matchLang('fr-FR'), null);
  assert.equal(matchLang(''), null);
  assert.equal(matchLang(undefined), null);
  assert.equal(matchLang('den'), null, 'a prefix match must end at a subtag boundary');
});

test('chooseLang: address beats stored choice beats browser preference', () => {
  assert.equal(chooseLang({ url: 'de', stored: 'zh', preferred: ['en-US'] }), 'de');
  assert.equal(chooseLang({ url: null, stored: 'zh', preferred: ['en-US'] }), 'zh');
  assert.equal(chooseLang({ url: null, stored: null, preferred: ['de-DE', 'en'] }), 'de');
  assert.equal(chooseLang({ url: null, stored: null, preferred: ['fr', 'zh-CN'] }), 'zh');
});

test('chooseLang falls back to English', () => {
  assert.equal(chooseLang({ url: null, stored: null, preferred: ['fr', 'ja'] }), 'en');
  assert.equal(chooseLang({ url: null, stored: null, preferred: [] }), 'en');
  assert.equal(chooseLang({}), 'en');
  assert.equal(chooseLang({ url: 'xx', stored: 'yy', preferred: undefined }), 'en', 'unknown values are ignored');
});

test('translate looks a key up and fills placeholders', () => {
  const strings = {
    plain: { zh: '关闭', en: 'Close', de: 'Schließen' },
    status: { zh: '第 {n} 项，共 {m} 项：{title}', en: 'Project {n} of {m}: {title}', de: 'Projekt {n} von {m}: {title}' },
  };
  assert.equal(translate(strings, 'plain', 'de'), 'Schließen');
  assert.equal(translate(strings, 'status', 'en', { n: 2, m: 5, title: 'MCM' }), 'Project 2 of 5: MCM');
  assert.equal(translate(strings, 'status', 'zh', { n: 2, m: 5, title: '美赛' }), '第 2 项，共 5 项：美赛');
});

test('translate refuses unknown keys, unknown languages and unfilled placeholders', () => {
  const strings = { a: { zh: '甲', en: 'A {x}', de: 'A' } };
  assert.throws(() => translate(strings, 'missing', 'en'), /missing/);
  assert.throws(() => translate(strings, 'a', 'fr'), /fr/);
  assert.throws(() => translate(strings, 'a', 'en'), /x/);
});

test('plain removes soft hyphens and zero-width spaces, keeps everything else', () => {
  assert.equal(plain('selbst\u00adbalancierendes'), 'selbstbalancierendes');
  assert.equal(plain('你想认识一个\u200b怎样的我？'), '你想认识一个怎样的我？');
  assert.equal(plain('self\u2011balancing'), 'self\u2011balancing');
});

test('validateStrings reports missing and empty translations', () => {
  assert.deepEqual(validateStrings({ ok: { zh: '好', en: 'ok', de: 'ok' } }), []);
  const errors = validateStrings({ a: { zh: '甲', en: '' }, b: 'nope' });
  assert.equal(errors.length, 3);
  assert.match(errors.join('\n'), /a.*en/);
  assert.match(errors.join('\n'), /a.*de/);
  assert.match(errors.join('\n'), /b/);
});

test('validateStrings reports placeholders that differ between languages', () => {
  const errors = validateStrings({ s: { zh: '{n} 项', en: '{n} of {m}', de: '{n} von {m}' } });
  assert.equal(errors.length, 1);
  assert.match(errors[0], /s/);
});

test('the site strings are complete in all three languages', () => {
  assert.deepEqual(validateStrings(STRINGS), []);
});

test('the wording the owner decided on is in place', () => {
  assert.equal(translate(STRINGS, 'home.question', 'de'), 'Welche Seite von mir darf es sein?');
  assert.equal(translate(STRINGS, 'facet.engineer', 'de'), 'Luft- und Raumfahrttechnik');
  assert.equal(translate(STRINGS, 'facet.indie', 'de'), 'Indie-Entwicklung');
  assert.equal(translate(STRINGS, 'facet.engineer', 'zh'), '航空航天工程师');
  assert.equal(translate(STRINGS, 'facet.indie', 'zh'), '独立开发者');
  assert.equal(translate(STRINGS, 'facet.engineer', 'en'), 'Aerospace engineer');
  assert.equal(translate(STRINGS, 'facet.indie', 'en'), 'Indie developer');
  assert.equal(plain(translate(STRINGS, 'home.question', 'zh')), '你想认识一个怎样的我？');
});

test('English and German strings use typographic quotes and apostrophes', () => {
  for (const [key, entry] of Object.entries(STRINGS)) {
    for (const lang of ['en', 'de']) {
      assert.doesNotMatch(entry[lang], /["']/, `${key}.${lang} contains a straight quote`);
    }
  }
});

test('every language has a name for the switcher', () => {
  for (const lang of LANGS) {
    const name = LANGUAGE_NAMES[lang];
    assert.ok(name.full && name.short && name.label, lang);
  }
  assert.equal(LANGUAGE_NAMES.zh.label, '简体中文');
  assert.equal(LANGUAGE_NAMES.en.short, 'EN');
  assert.equal(LANGUAGE_NAMES.de.short, 'DE');
});

/* ---------- texts that are empty on purpose ---------- */

test('a text may be empty only where the list says so, and then it must be empty', () => {
  const table = { note: { zh: '只有英文版。', en: '', de: 'Nur auf Englisch.' } };
  assert.deepEqual(validateStrings(table, {}), ['note: no text for en']);
  assert.deepEqual(validateStrings(table, { note: ['en'] }), []);
  assert.deepEqual(validateStrings(table, { note: ['de'] }), ['note: no text for en', 'note: listed as empty on purpose in de, but it has text; take it off the list']);
  // A space is not "empty on purpose".
  assert.deepEqual(validateStrings({ note: { ...table.note, en: ' ' } }, { note: ['en'] }),
    ['note: no text for en', 'note: listed as empty on purpose in en, but it has text; take it off the list']);
  // The other languages must still agree on their placeholders.
  assert.deepEqual(validateStrings({ note: { zh: '{n} 条', en: '', de: 'Nichts' } }, { note: ['en'] }), ['note: the languages use different {placeholders}']);
});

test('the one empty text of the site is the English note on the résumé page', () => {
  assert.deepEqual(EMPTY_ON_PURPOSE, { 'resume.note': ['en'] });
  assert.equal(STRINGS['resume.note'].en, '');
  assert.equal(translate(STRINGS, 'resume.note', 'en'), '', 'looking it up gives nothing, not an error');
  assert.ok(STRINGS['resume.note'].zh && STRINGS['resume.note'].de);
  const empty = Object.entries(STRINGS).flatMap(([key, entry]) => LANGS.filter(lang => entry[lang] === '').map(lang => `${key} ${lang}`));
  assert.deepEqual(empty, ['resume.note en']);
});

/* ---------- the words of the résumé and guestbook pages ---------- */

const EXTRA_KEYS = [
  'nav.resume', 'nav.guestbook', 'resume.note', 'resume.pdf',
  'guestbook.note', 'guestbook.write', 'guestbook.refresh', 'guestbook.fetched', 'guestbook.loading',
  'guestbook.empty.title', 'guestbook.empty.text', 'guestbook.closed.title', 'guestbook.limited.title', 'guestbook.limited.text',
  'guestbook.error.title', 'guestbook.error.text', 'guestbook.retry', 'guestbook.stale', 'guestbook.staleLimited',
  'guestbook.partial', 'guestbook.all', 'guestbook.owner', 'guestbook.readMore', 'guestbook.showMore',
  'a11y.pages', 'a11y.resume', 'a11y.project', 'a11y.newTab', 'a11y.author', 'a11y.guestbookLoaded',
];

test('every word of the two pages is there', () => {
  for (const key of EXTRA_KEYS) assert.ok(key in STRINGS, key);
  assert.equal(EXTRA_KEYS.length, 30);
});

test('placeholders of the two pages: {time} where a moment is named, {n} where something is counted', () => {
  const uses = (key, name) => LANGS.every(lang => STRINGS[key][lang].includes(`{${name}}`));
  for (const key of ['guestbook.fetched', 'guestbook.limited.text', 'guestbook.stale', 'guestbook.staleLimited']) assert.ok(uses(key, 'time'), key);
  for (const key of ['guestbook.showMore', 'a11y.guestbookLoaded']) assert.ok(uses(key, 'n'), key);
  for (const key of ['a11y.project', 'a11y.author']) assert.ok(uses(key, 'name'), key);
});

test('German writes "Uhr" after a time itself, held to it by a no-break space; nobody else does', () => {
  for (const key of ['guestbook.fetched', 'guestbook.limited.text', 'guestbook.stale', 'guestbook.staleLimited']) {
    assert.ok(STRINGS[key].de.includes('{time}\u00a0Uhr'), key);
    assert.ok(!/Uhr/.test(STRINGS[key].en + STRINGS[key].zh), key);
  }
  assert.equal(STRINGS['guestbook.loading'].de, 'Einträge werden geladen\u00a0…');
  assert.equal(STRINGS['guestbook.partial'].de, 'Hier stehen nur die neuesten 300\u00a0Einträge.');
  // The marker "[NBSP]" of the proofread list is never left in a text.
  for (const [key, entry] of Object.entries(STRINGS)) for (const lang of LANGS) assert.ok(!/\[NBSP\]/i.test(entry[lang]), `${key} ${lang}`);
});

test('what follows the name of a link that leaves the site', () => {
  assert.equal(afterName(STRINGS['a11y.newTab'].zh, 'zh'), '（在新标签页打开）');
  assert.equal(afterName(STRINGS['a11y.newTab'].en, 'en'), ' (opens in a new tab)');
  assert.equal(afterName(STRINGS['a11y.newTab'].de, 'de'), ' (öffnet in neuem Tab)');
});
