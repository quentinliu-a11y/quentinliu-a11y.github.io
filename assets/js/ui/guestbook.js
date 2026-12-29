// The guestbook page: the entries of lib/guestbook.js on one long sheet of paper.
//
// SECURITY. What visitors wrote (`text`) and their login names (`author`) are untrusted. They
// reach the page through `textContent` and nowhere else: no markup is ever built from them, no
// Markdown is rendered, and what looks like an address in a text stays text. The only
// addresses used as links are the ones lib/guestbook.js checked (they start with
// https://github.com/). No avatars. The only requests go to GitHub's API, from that module.
//
// Which picture a state gives is decided in lib/guestbook-view.js; this file builds it.

import { formatDate, formatClock } from '../lib/guestbook.js';
import { firstCount, moreCount, layoutOf, announcementOf, inOneBreath } from '../lib/guestbook-view.js';
import { HTML_LANG, afterName } from '../lib/i18n.js';
import { $, $$, h, icon, wait } from './dom.js';

const MIN_SPIN = 400; // a refresh answered from the cache would otherwise look like a press that missed

/**
 * @param {object} o
 * @param {object} o.book            createGuestbook(…) of lib/guestbook.js
 * @param {() => string} o.lang
 * @param {(key: string, vars?: object) => string} o.t
 * @param {(text: string) => void} o.announce   reads a sentence out (the live region of the page)
 */
export function createGuestbookPage({ book, lang, t, announce }) {
  const page = $('.page.guestbook');
  const paper = $('.gb-paper', page);
  const actions = $('.x-actions', page);
  const writeLink = $('.gb-write', page);
  const refreshButton = $('.gb-refresh', page);
  const fetched = $('.gb-fetched', page);

  let current = book.initial();
  let count = firstCount(current.entries.length); // entries on the paper
  let busy = false;
  let visit = 0;                      // goes up on arriving and on leaving: an answer for an earlier visit is dropped
  let controller = null;
  let settled = Promise.resolve();    // the request before this one has come back (or was given up)

  const clock = time => formatClock(time, lang());
  /** A sentence of lib/guestbook-view.js in words. */
  const say = ({ key, time, n }) => t(key, { ...(time === undefined ? {} : { time: clock(time) }), ...(n === undefined ? {} : { n }) });
  const newTab = () => h('span', { class: 'vh', lang: HTML_LANG[lang()] }, afterName(t('a11y.newTab'), lang()));
  /** A link to GitHub: a new tab, no referrer, and words that say so for a screen reader. */
  const outside = (attrs, ...children) => h('a', { ...attrs, target: '_blank', rel: 'noopener noreferrer' }, ...children);
  const textLink = (cls, href, key) => outside({ class: `tlink ${cls}`, href }, h('span', {}, t(key)), icon('external'), newTab());

  function row(entry) {
    // The login name and the text are set as text, by assignment, and by nothing else.
    const author = outside({
      class: 'gb-author', href: entry.authorUrl, translate: 'no',
      'aria-label': t('a11y.author', { name: entry.author }) + afterName(t('a11y.newTab'), lang()),
    });
    author.textContent = entry.author;
    const text = h('p', { class: 'gb-text', dir: 'auto' }); // the language is not known: no `lang`
    text.textContent = entry.truncated ? `${entry.text}…` : entry.text;
    const day = entry.date ? formatDate(entry.date, lang()) : '';
    return h('li', {},
      h('div', { class: 'gb-meta' },
        author,
        entry.owner ? h('span', { class: 'gb-owner gb-ui' }, t('guestbook.owner')) : null,
        day ? h('time', { class: 'gb-date gb-ui', datetime: entry.date }, day) : null),
      h('div', {},
        text,
        entry.truncated && entry.url ? textLink('gb-readmore gb-ui', entry.url, 'guestbook.readMore') : null));
  }

  const retryButton = () => h('button', { type: 'button', class: 'tlink gb-retry' }, icon('refresh'), h('span', {}, t('guestbook.retry')));

  function drawPaper(layout) {
    if (layout.paper === 'waiting') {
      const bars = () => h('li', {},
        h('div', {}, h('span', { class: 'a' }), h('span', { class: 'b' })),
        h('div', {}, h('span', { class: 'c' }), h('span', { class: 'd' })));
      return [
        h('ol', { class: 'gb-list gb-wait', 'aria-hidden': 'true' }, bars(), bars(), bars()),
        h('p', { class: 'vh' }, t('guestbook.loading')),
      ];
    }
    const notice = layout.notice
      ? h('p', { class: 'gb-notice sq sq-fill gb-ui' },
        inOneBreath([say({ key: 'guestbook.stale', time: layout.notice.fetchedAt }),
          layout.notice.resetAt === null ? null : say({ key: 'guestbook.staleLimited', time: layout.notice.resetAt }),
        ].filter(Boolean), lang()))
      : null;
    if (layout.paper === 'message') {
      return [notice, h('div', { class: 'gb-state gb-ui' },
        h('p', { class: 'big' }, t(layout.title)),
        layout.text ? h('p', { class: 'gb-sub' }, say({ key: layout.text, time: layout.time ?? undefined })) : null,
        layout.retry ? retryButton() : null)];
    }
    const entries = current.entries;
    const more = moreCount(entries.length, count);
    return [
      notice,
      h('ol', { class: 'gb-list' }, ...entries.slice(0, count).map(row)),
      more > 0
        ? h('p', { class: 'gb-more gb-ui' }, h('button', { type: 'button', class: 'tlink gb-show' }, h('span', {}, t('guestbook.showMore', { n: more }))))
        : null,
      // Said once everything that was read is on the paper.
      layout.partial && more === 0 && current.writeUrl
        ? h('p', { class: 'gb-tail gb-ui' }, h('span', { class: 'gb-tail-text' }, t('guestbook.partial')), textLink('gb-all', current.writeUrl, 'guestbook.all'))
        : null,
    ];
  }

  function showBusy() {
    for (const button of [refreshButton, $('.gb-retry', paper)]) {
      if (!button) continue;
      button.classList.toggle('busy', busy);
      // Not `disabled`: the focus would fall off the button (§6).
      if (busy) button.setAttribute('aria-disabled', 'true');
      else button.removeAttribute('aria-disabled');
    }
  }

  function render() {
    const layout = layoutOf(current);
    const hadFocus = paper.contains(document.activeElement);
    actions.hidden = !layout.actions;
    if (current.writeUrl) writeLink.href = current.writeUrl;
    else writeLink.removeAttribute('href');
    for (const span of $$('[data-new-tab]', page)) {
      span.lang = HTML_LANG[lang()];
      span.textContent = afterName(t('a11y.newTab'), lang());
    }
    fetched.hidden = layout.fetchedAt === null;
    fetched.textContent = layout.fetchedAt === null ? '' : say({ key: 'guestbook.fetched', time: layout.fetchedAt });
    paper.replaceChildren(...drawPaper(layout).filter(Boolean));
    showBusy();
    // What had the focus is gone with the old paper: the button that does the same takes it.
    if (hadFocus && !paper.contains(document.activeElement)) {
      ($('.gb-retry', paper) ?? (layout.actions ? refreshButton : $('h1', page))).focus({ preventScroll: true });
    }
  }

  /** Ask GitHub (or the entries at hand, if they are fresh enough) and show the answer. */
  async function refresh({ force }) {
    if (busy || !book.open) return;
    const mine = visit;
    const started = performance.now();
    busy = true;
    showBusy();
    await settled;
    if (mine !== visit) return;
    controller = new AbortController();
    const asked = book.load({ force, signal: controller.signal });
    settled = asked.then(() => {}, () => {});
    const next = await asked;
    // Pressed, and answered at once from what was at hand: let the icon turn for a moment.
    const spun = performance.now() - started;
    if (force && spun < MIN_SPIN && mine === visit) await wait(MIN_SPIN - spun);
    if (mine !== visit) return; // the visitor has left this page: the answer is for nobody
    busy = false;
    controller = null;
    current = next;
    count = firstCount(next.entries.length);
    render(); // the page is not scrolled
    announce(inOneBreath(announcementOf(next).map(say), lang()));
  }

  refreshButton.addEventListener('click', () => refresh({ force: true }));
  paper.addEventListener('click', event => {
    if (event.target.closest('.gb-retry')) { refresh({ force: true }); return; }
    if (!event.target.closest('.gb-show')) return;
    // Another batch; the focus goes to the first entry that has just appeared.
    const from = count;
    count += moreCount(current.entries.length, count);
    render();
    $$('.gb-author', paper)[from]?.focus();
  });

  render();

  return {
    page,
    /** The page has just been shown: what is at hand first, then what GitHub says now. */
    enter() {
      visit++;
      busy = false;
      current = book.initial();
      count = firstCount(current.entries.length);
      render();
      if (book.open) refresh({ force: false });
      else announce(inOneBreath(announcementOf(current).map(say), lang()));
    },
    /** The visitor goes elsewhere: a request still under way is given up. */
    leave() {
      visit++;
      controller?.abort();
      controller = null;
      busy = false;
      showBusy();
    },
    /** The language changed: every word of the site on this page is written again. The entries stay. */
    relabel: render,
  };
}
