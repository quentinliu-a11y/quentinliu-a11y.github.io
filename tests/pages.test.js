// The résumé page and the guestbook page: what can be decided without a browser.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { formatClock } from '../assets/js/lib/guestbook.js';
import { BATCH, firstCount, moreCount, layoutOf, announcementOf, inOneBreath } from '../assets/js/lib/guestbook-view.js';
import { linkPiece, bareAddress, projectEntries, projectHash, MIN_LINK_PIECE } from '../assets/js/lib/resume.js';
import { LANGS, translate } from '../assets/js/lib/i18n.js';
import { STRINGS } from '../assets/js/content/strings.js';
import { RESUME } from '../assets/js/content/resume.js';
import { PROJECTS } from '../assets/js/content/projects.js';

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const html = read('index.html').replace(/<!--[\s\S]*?-->/g, '');

/* ---------- the time in "loaded at …" and "again after …" ---------- */

const SGT = { timeZone: 'Asia/Singapore' };
const NOW = Date.parse('2026-12-29T06:40:00Z'); // 14:40 in Singapore

test('today: hours and minutes on a 24-hour clock, the same in every language', () => {
  for (const lang of LANGS) {
    assert.equal(formatClock(Date.parse('2026-12-29T06:32:00Z'), lang, { now: NOW, ...SGT }), '14:32', lang);
    assert.equal(formatClock(Date.parse('2026-12-28T16:05:00Z'), lang, { now: NOW, ...SGT }), '00:05', `${lang}: just after midnight is today, and is not "24:05"`);
    assert.equal(formatClock(Date.parse('2026-12-29T01:07:00Z'), lang, { now: NOW, ...SGT }), '09:07', `${lang}: two digits`);
  }
});

test('another day: the day in front, each language in its own way, never the year', () => {
  const yesterday = Date.parse('2026-12-28T06:32:00Z');
  assert.equal(formatClock(yesterday, 'zh', { now: NOW, ...SGT }), '12月28日 14:32');
  assert.equal(formatClock(yesterday, 'en', { now: NOW, ...SGT }), 'Dec 28, 14:32');
  assert.equal(formatClock(yesterday, 'de', { now: NOW, ...SGT }), '28.12., 14:32');
  const january = Date.parse('2026-01-03T01:05:00Z');
  assert.equal(formatClock(january, 'zh', { now: NOW, timeZone: 'UTC' }), '1月3日 01:05');
  assert.equal(formatClock(january, 'en', { now: NOW, timeZone: 'UTC' }), 'Jan 3, 01:05');
  assert.equal(formatClock(january, 'de', { now: NOW, timeZone: 'UTC' }), '3.1., 01:05');
  // Tomorrow (GitHub's limit may lift after midnight) is another day too.
  assert.equal(formatClock(Date.parse('2026-12-29T16:10:00Z'), 'en', { now: NOW, ...SGT }), 'Dec 30, 00:10');
  // The same day of the month in another month or year is not today.
  assert.equal(formatClock(Date.parse('2026-11-29T06:32:00Z'), 'de', { now: NOW, ...SGT }), '29.11., 14:32');
  assert.equal(formatClock(Date.parse('2025-12-29T06:32:00Z'), 'zh', { now: NOW, ...SGT }), '12月29日 14:32');
});

test('"today" is the reader\'s own day', () => {
  const moment = Date.parse('2026-12-28T23:30:00Z');
  assert.equal(formatClock(moment, 'en', { now: Date.parse('2026-12-29T00:30:00Z'), timeZone: 'UTC' }), 'Dec 28, 23:30');
  assert.equal(formatClock(moment, 'en', { now: Date.parse('2026-12-29T00:30:00Z'), timeZone: 'Europe/Berlin' }), '00:30');
});

test('the time never says "Uhr", "AM" or "PM"; the sentences are written around the bare time', () => {
  for (const lang of LANGS) {
    for (const hour of [0, 9, 12, 13, 23]) {
      const said = formatClock(Date.UTC(2026, 11, 20, hour, 4), lang, { now: NOW, timeZone: 'UTC' });
      assert.ok(!/Uhr|AM|PM|上午|下午/i.test(said), `${lang}: ${said}`);
      assert.ok(said.endsWith(`${String(hour).padStart(2, '0')}:04`), `${lang}: ${said}`);
    }
  }
  const time = formatClock(Date.parse('2026-12-28T06:32:00Z'), 'de', { now: NOW, ...SGT });
  assert.equal(translate(STRINGS, 'guestbook.fetched', 'de', { time }), 'Stand: 28.12., 14:32\u00a0Uhr');
  assert.equal(translate(STRINGS, 'guestbook.fetched', 'en', { time: '14:32' }), 'Loaded 14:32');
  assert.equal(translate(STRINGS, 'guestbook.limited.text', 'zh', { time: '14:55' }), 'GitHub 限制了读取次数，14:55 之后可以再试。');
});

test('a time that cannot be read gives nothing; an unknown language is a mistake', () => {
  for (const bad of [null, undefined, '', 'soon', {}, NaN]) assert.equal(formatClock(bad, 'en'), '', String(bad));
  assert.equal(formatClock('2026-12-29T06:32:00Z', 'en', { now: NOW, ...SGT }), '14:32', 'a date as GitHub writes it works too');
  assert.throws(() => formatClock(NOW, 'fr'), /language/);
});

/* ---------- entries, a batch at a time ---------- */

test('twenty entries at first, twenty more at a press, and the button says how many', () => {
  assert.equal(BATCH, 20);
  assert.equal(firstCount(0), 0);
  assert.equal(firstCount(7), 7);
  assert.equal(firstCount(20), 20);
  assert.equal(firstCount(21), 20);
  assert.equal(moreCount(7, 7), 0, 'everything is shown: no button');
  assert.equal(moreCount(20, 20), 0);
  assert.equal(moreCount(21, 20), 1);
  assert.equal(moreCount(45, 20), 20);
  assert.equal(moreCount(45, 40), 5, 'the last batch is what is left');
  assert.equal(moreCount(45, 45), 0);
  assert.equal(moreCount(3, 20), 0, 'never negative');
});

test('pressing "show more" until nothing is left shows every entry exactly once', () => {
  for (const total of [0, 1, 19, 20, 21, 40, 41, 300]) {
    let shown = firstCount(total);
    let presses = 0;
    for (let more = moreCount(total, shown); more > 0; more = moreCount(total, shown)) { shown += more; presses++; }
    assert.equal(shown, total, `${total} entries`);
    assert.equal(presses, Math.max(0, Math.ceil(total / BATCH) - 1), `${total} entries`);
  }
});

/* ---------- which picture a state gives ---------- */

const entry = id => ({ id, author: `guest-${id}`, authorUrl: `https://github.com/guest-${id}`, url: null, date: null, text: 'hello', truncated: false, owner: false });
const state = over => ({ status: 'closed', entries: [], fetchedAt: null, stale: false, problem: null, resetAt: null, partial: false, writeUrl: 'https://github.com/o/r/issues/1', ...over });
const T = Date.parse('2026-12-29T06:32:00Z');

test('not open yet: one line, and nothing to press', () => {
  const layout = layoutOf(state({ writeUrl: null }));
  assert.deepEqual(layout, { paper: 'message', title: 'guestbook.closed.title', text: null, time: null, retry: false, actions: false, fetchedAt: null, notice: null, partial: false });
  assert.deepEqual(layoutOf(undefined), layout, 'whatever is not understood is shown as closed, never as an error to retry');
  assert.deepEqual(layoutOf({ status: 'something new' }), layout);
});

test('waiting for the first answer: placeholders, the buttons already there, no "loaded at"', () => {
  const layout = layoutOf(state({ status: 'loading' }));
  assert.equal(layout.paper, 'waiting');
  assert.equal(layout.actions, true);
  assert.equal(layout.fetchedAt, null);
  assert.deepEqual(announcementOf(state({ status: 'loading' })), [], 'nothing is read out while waiting');
});

test('entries: the list, when it was read, and how many are read out', () => {
  const ready = state({ status: 'ready', entries: [entry(2), entry(1)], fetchedAt: T });
  assert.deepEqual(layoutOf(ready), { paper: 'list', title: null, text: null, time: null, retry: false, actions: true, fetchedAt: T, notice: null, partial: false });
  assert.deepEqual(announcementOf(ready), [{ key: 'a11y.guestbookLoaded', n: 2 }]);
  assert.equal(layoutOf({ ...ready, partial: true }).partial, true);
});

test('nobody has written yet: two sentences, and still "loaded at"', () => {
  const empty = state({ status: 'empty', fetchedAt: T });
  const layout = layoutOf(empty);
  assert.equal(layout.paper, 'message');
  assert.equal(layout.title, 'guestbook.empty.title');
  assert.equal(layout.text, 'guestbook.empty.text');
  assert.equal(layout.fetchedAt, T);
  assert.equal(layout.retry, false);
  assert.deepEqual(announcementOf(empty), [{ key: 'guestbook.empty.title' }, { key: 'guestbook.empty.text' }]);
});

test('GitHub refuses for now: says until when, offers no "try again" on the paper, shows no "loaded at"', () => {
  const limited = state({ status: 'limited', problem: 'limited', resetAt: T + 23 * 60000 });
  const layout = layoutOf(limited);
  assert.equal(layout.title, 'guestbook.limited.title');
  assert.equal(layout.text, 'guestbook.limited.text');
  assert.equal(layout.time, T + 23 * 60000);
  assert.equal(layout.retry, false);
  assert.equal(layout.actions, true);
  assert.equal(layout.fetchedAt, null);
  assert.deepEqual(announcementOf(limited), [{ key: 'guestbook.limited.title' }, { key: 'guestbook.limited.text', time: T + 23 * 60000 }]);
  // Without a time the sentence that names one is left out rather than printed with a hole in it.
  assert.equal(layoutOf(state({ status: 'limited', problem: 'limited' })).text, null);
  assert.deepEqual(announcementOf(state({ status: 'limited', problem: 'limited' })), [{ key: 'guestbook.limited.title' }]);
});

test('the request failed: two sentences and "try again" on the paper', () => {
  const failed = state({ status: 'error', problem: 'error' });
  const layout = layoutOf(failed);
  assert.equal(layout.title, 'guestbook.error.title');
  assert.equal(layout.text, 'guestbook.error.text');
  assert.equal(layout.retry, true);
  assert.equal(layout.fetchedAt, null);
  assert.deepEqual(announcementOf(failed), [{ key: 'guestbook.error.title' }, { key: 'guestbook.error.text' }]);
});

test('old entries after a refresh that failed: a line above them says from when, and it is what is read out', () => {
  const old = state({ status: 'ready', entries: [entry(1)], fetchedAt: T, stale: true, problem: 'error' });
  assert.deepEqual(layoutOf(old).notice, { fetchedAt: T, resetAt: null });
  assert.equal(layoutOf(old).paper, 'list');
  assert.equal(layoutOf(old).fetchedAt, T, 'the note beside the paper carries the time of the old entries');
  assert.deepEqual(announcementOf(old), [{ key: 'guestbook.stale', time: T }]);

  const refused = { ...old, problem: 'limited', resetAt: T + 600000 };
  assert.deepEqual(layoutOf(refused).notice, { fetchedAt: T, resetAt: T + 600000 });
  assert.deepEqual(announcementOf(refused), [{ key: 'guestbook.stale', time: T }, { key: 'guestbook.staleLimited', time: T + 600000 }]);

  // "Nobody has written yet" can be old news as well.
  const oldEmpty = state({ status: 'empty', fetchedAt: T, stale: true, problem: 'error' });
  assert.equal(layoutOf(oldEmpty).paper, 'message');
  assert.deepEqual(layoutOf(oldEmpty).notice, { fetchedAt: T, resetAt: null });
});

test('every sentence a state can ask for exists, with the placeholders it is given', () => {
  const states = [
    state(), state({ status: 'loading' }), state({ status: 'ready', entries: [entry(1)], fetchedAt: T }),
    state({ status: 'empty', fetchedAt: T }), state({ status: 'limited', problem: 'limited', resetAt: T }),
    state({ status: 'error', problem: 'error' }),
    state({ status: 'ready', entries: [entry(1)], fetchedAt: T, stale: true, problem: 'limited', resetAt: T }),
  ];
  for (const s of states) {
    const layout = layoutOf(s);
    for (const lang of LANGS) {
      if (layout.title) assert.ok(translate(STRINGS, layout.title, lang));
      if (layout.text) assert.ok(translate(STRINGS, layout.text, lang, layout.time === null ? {} : { time: '14:32' }));
      for (const said of announcementOf(s)) {
        const vars = { ...('time' in said ? { time: '14:32' } : {}), ...('n' in said ? { n: said.n } : {}) };
        assert.ok(translate(STRINGS, said.key, lang, vars), `${s.status} ${said.key} ${lang}`);
      }
    }
  }
});


test('sentences read out one after the other are told apart by a full stop', () => {
  assert.equal(inOneBreath(['No messages yet', 'Be the first to write one.'], 'en'), 'No messages yet. Be the first to write one.');
  assert.equal(inOneBreath(['Noch keine Einträge', 'Schreiben Sie den ersten.'], 'de'), 'Noch keine Einträge. Schreiben Sie den ersten.');
  assert.equal(inOneBreath(['暂时读不到留言', '15:13 之后可以再试。'], 'zh'), '暂时读不到留言。15:13 之后可以再试。');
  // a sentence that ends by itself is left as it is, and so is the last one
  assert.equal(inOneBreath(['上次刷新没有成功。', '15:13 之后可以再刷新。'], 'zh'), '上次刷新没有成功。15:13 之后可以再刷新。');
  assert.equal(inOneBreath(['Refresh failed.', 'Try after 15:13.'], 'en'), 'Refresh failed. Try after 15:13.');
  assert.equal(inOneBreath(['Das Gästebuch ist noch nicht eröffnet'], 'de'), 'Das Gästebuch ist noch nicht eröffnet');
  assert.equal(inOneBreath([], 'en'), '');
});

/* ---------- the DOI in the citation ---------- */

test('the piece of a citation that is the end of the address is the link', () => {
  const text = ['Q. Liu, “A study,” ', { text: 'Some Conference', italic: true }, ', 2025. DOI: ', { text: '10.1000/12.3456789', bold: true }];
  assert.equal(linkPiece(text, 'https://doi.org/10.1000/12.3456789'), 3);
  assert.equal(linkPiece(text, 'https://example.org/elsewhere'), -1, 'no piece names that address: it gets a line of its own');
  assert.equal(linkPiece(['see 10.1000/12.3456789'], 'https://doi.org/10.1000/12.3456789'), -1, 'a piece that only contains it is not the address');
  assert.equal(linkPiece(['10.1000/12.3456789'], 'https://doi.org/10.1000/12.3456789'), 0, 'a plain piece counts as well');
  assert.equal(linkPiece([{ text: '10.1000/12.3456789', bold: true }, ' and again ', '10.1000/12.3456789'], 'https://doi.org/10.1000/12.3456789'), 0, 'the first one');
});

test('a piece too short to be an address is never the link', () => {
  assert.equal(MIN_LINK_PIECE, 7);
  assert.equal(linkPiece(['Read it at ', { text: '/', bold: true }], 'https://example.org/'), -1);
  assert.equal(linkPiece(['.org/a'], 'https://example.org/a'), -1, 'six characters');
  assert.equal(linkPiece(['e.org/a'], 'https://example.org/a'), 0, 'seven');
});

test('odd input gives "no piece", not an error', () => {
  assert.equal(linkPiece(undefined, 'https://example.org/a'), -1);
  assert.equal(linkPiece(['text'], undefined), -1);
  assert.equal(linkPiece(['text'], ''), -1);
  assert.equal(linkPiece([null, 5, { bold: true }], 'https://example.org/abcdefg'), -1);
});

test('an address on a line of its own is shown without "https://"', () => {
  assert.equal(bareAddress('https://doi.org/10.1000/12.3456789'), 'doi.org/10.1000/12.3456789');
  assert.equal(bareAddress('https://example.org/'), 'example.org');
});

test('in the résumé itself: the paper\'s DOI is found, and it is the only address outside the site among the entries', () => {
  const linked = RESUME.sections.flatMap(section => section.entries).filter(e => 'link' in e);
  assert.equal(linked.length, 1);
  const [paper] = linked;
  const at = linkPiece(paper.text, paper.link);
  assert.ok(at >= 0, 'the DOI stands in the citation');
  const piece = paper.text[at];
  assert.equal(piece.bold, true, 'it is printed bold, and stays bold as a link');
  assert.equal(paper.link, `https://doi.org/${piece.text}`);
  assert.ok(paper.project, 'the same entry also leads to its project on this site');
});

test('six entries lead to a project, in every language to an address of this site', () => {
  const entries = projectEntries(RESUME);
  assert.equal(entries.length, 6);
  for (const { entry: e } of entries) {
    const project = PROJECTS.find(p => p.id === e.project);
    assert.ok(project, e.project);
    for (const lang of LANGS) {
      assert.equal(projectHash(e, lang), `#/${lang}/engineer/${e.project}`);
      assert.ok(project.short[lang], `${e.project} has a short name in ${lang}`);
    }
  }
});

/* ---------- the pages in index.html ---------- */

test('the header: name, the two sides, the two pages, the languages, in that order', () => {
  const header = html.match(/<header class="top">([\s\S]*?)<\/header>/)[1];
  const order = ['class="name"', 'class="facets"', 'class="pages"', 'class="lang"'].map(mark => header.indexOf(mark));
  assert.ok(order.every(at => at >= 0), 'all four groups are there');
  assert.deepEqual([...order].sort((a, b) => a - b), order);
  const pages = header.match(/<nav class="pages"[^>]*>([\s\S]*?)<\/nav>/);
  assert.match(pages[0], /data-t-aria="a11y\.pages"/);
  assert.deepEqual([...pages[1].matchAll(/data-view-link="(\w+)"/g)].map(m => m[1]), ['resume', 'guestbook']);
  assert.deepEqual([...pages[1].matchAll(/data-t="([\w.]+)"/g)].map(m => m[1]), ['nav.resume', 'nav.guestbook']);
});

test('each of the two pages is a <main> of its own with one <h1>', () => {
  for (const view of ['resume', 'guestbook']) {
    const main = html.match(new RegExp(`<main class="page xpage ${view}" data-page="${view}" hidden>([\\s\\S]*?)</main>`));
    assert.ok(main, view);
    assert.equal(main[1].match(/<h1\b/g).length, 1, view);
    assert.match(main[1], new RegExp(`<h1[^>]*data-t="nav\\.${view}"`));
    assert.match(main[1], /class="long-paper/);
  }
});

test('the résumé: English text on a sheet named in the language of the page, and a PDF to download', () => {
  const main = html.match(/<main class="page xpage resume"[\s\S]*?<\/main>/)[0];
  assert.match(main, /<article class="long-paper cv[^"]*"[^>]*data-t-aria="a11y\.resume"/);
  assert.ok(!/<article[^>]*\blang=/.test(main), 'the label of the sheet is in the language of the page');
  assert.match(main, /<div class="cv-body" lang="en">/);
  assert.match(main, /<a class="tlink cv-pdf" download>/);
  assert.ok(!/data-t="resume\.note"/.test(main), 'the note is added by the script only where there is one: no empty element in English');
});

test('the guestbook: a section named by the heading; the button to GitHub opens a new tab', () => {
  const main = html.match(/<main class="page xpage guestbook"[\s\S]*?<\/main>/)[0];
  assert.match(main, /<h1 id="gb-title"/);
  assert.match(main, /<section class="long-paper gb-paper[^"]*"[^>]*aria-labelledby="gb-title"/);
  assert.match(main, /<a class="btn[^"]*gb-write"[^>]*target="_blank"[^>]*rel="noopener noreferrer"/);
  assert.match(main, /<button type="button" class="tlink quiet gb-refresh">/);
  assert.ok(!/\bdisabled\b/.test(main.replace(/aria-disabled/g, '')), 'the refresh button is never `disabled`: the focus would fall off it');
});

/* ---------- what visitors wrote never becomes markup ---------- */

test('the two page modules build elements and set text; they never parse a string as markup', () => {
  for (const file of ['assets/js/ui/guestbook.js', 'assets/js/ui/resume.js']) {
    const source = read(file).replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
    for (const banned of ['innerHTML', 'outerHTML', 'insertAdjacentHTML', 'document.write', 'DOMParser', 'createContextualFragment', 'srcdoc', 'eval(']) {
      assert.ok(!source.includes(banned), `${file} uses ${banned}`);
    }
  }
  const book = read('assets/js/ui/guestbook.js');
  assert.match(book, /author\.textContent = entry\.author;/);
  assert.match(book, /text\.textContent = entry\.truncated \? `\$\{entry\.text\}…` : entry\.text;/);
  assert.ok(!/<img|avatar/i.test(book.replace(/\/\/.*$/gm, '')), 'no avatars');
  assert.ok(!/fetch\(/.test(book), 'the page module itself requests nothing; lib/guestbook.js does');
});

test('the guestbook holds no sample entries and no switch for trying its states', () => {
  for (const file of ['assets/js/ui/guestbook.js', 'assets/js/lib/guestbook-view.js', 'assets/js/main.js', 'assets/js/content/guestbook.js']) {
    const source = read(file);
    assert.ok(!/\b(?:demo|mock|fake|sample)\b/i.test(source.replace(/demo videos?|to-demos|'demos?'|link\.demo|\.demos\b/gi, '')), `${file} mentions sample data`);
    assert.ok(!/URLSearchParams|location\.search\s*\.|[?&]gb=/.test(source), `${file} reads a switch from the address`);
  }
});
