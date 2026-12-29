// The résumé page: the résumé of content/resume.js on one long sheet of paper.
//
// The résumé is English and is shown word for word in every language of the site; only what
// the site adds changes with the language: the note beside the paper, and the links from an
// entry to its project on this site. Every text is put on the page with textContent; emphasis
// comes from the pieces of the data (<b>, <i>), never from markup in it.

import { projectHash, linkPiece, bareAddress } from '../lib/resume.js';
import { HTML_LANG, plain, afterName } from '../lib/i18n.js';
import { $, $$, h, icon } from './dom.js';

/**
 * @param {object} o
 * @param {object} o.resume        content/resume.js
 * @param {object[]} o.projects    the manifest: the names of the projects come from it
 * @param {() => string} o.lang
 * @param {(key: string, vars?: object) => string} o.t
 */
export function createResumePage({ resume, projects, lang, t }) {
  const page = $('.page.resume');
  const body = $('.cv-body', page);
  const actions = $('.x-actions', page);
  const shortName = id => plain(projects.find(p => p.id === id).short[lang()]);

  /** A link that opens in a new tab, with the words for a screen reader that say so. */
  const outside = (attrs, ...children) => h('a', { ...attrs, target: '_blank', rel: 'noopener noreferrer' },
    ...children, h('span', { class: 'vh', 'data-new-tab': true }));

  /** A run of text with its bold and italic pieces. `linked`: the piece that is the entry's address. */
  function rich(pieces, link = null) {
    const at = link ? linkPiece(pieces, link) : -1;
    return pieces.map((piece, i) => {
      const node = typeof piece === 'string' ? document.createTextNode(piece)
        : h(piece.bold ? 'b' : 'i', {}, piece.text);
      return i === at ? outside({ class: 'cv-ext', href: link }, node, icon('external')) : node;
    });
  }

  function entry(item) {
    const li = h('li', { class: item.marker ? 'cv-entry marked' : 'cv-entry' });
    if (item.title) {
      li.append(h('div', { class: 'cv-head' },
        h('h3', { class: 'cv-title' }, item.marker ? h('span', { class: 'cv-marker' }, item.marker) : null, item.title),
        item.date ? h('span', { class: 'cv-date' }, item.date) : null));
    }
    if (item.subtitle) li.append(h('p', { class: 'cv-sub' }, item.subtitle));
    if (item.text) li.append(h('p', { class: 'cv-text' }, ...rich(item.text, item.link)));
    if (item.points) li.append(h('ul', { class: 'cv-points' }, ...item.points.map(point => h('li', {}, ...rich(point)))));

    // Where the entry leads: to its project on this site, and, when its address outside the
    // site is not already a link in the text, to that address.
    const foot = [];
    if (item.project) {
      foot.push(h('a', { class: 'cv-proj', 'data-project': item.project },
        h('span', { class: 'tab', 'aria-hidden': 'true' }), h('span', { class: 'lbl' }), icon('right')));
    }
    if (item.link && linkPiece(item.text, item.link) < 0) {
      foot.push(outside({ class: 'tlink', href: item.link }, h('span', {}, bareAddress(item.link)), icon('external')));
    }
    if (foot.length) li.append(h('div', { class: 'cv-foot' }, ...foot));
    return li;
  }

  /* ---------- build once: the résumé does not change with the language ---------- */
  // The name is not printed on the paper: it stands in the header, a few lines above (§3.2).
  body.replaceChildren(
    h('dl', { class: 'cv-contact' }, ...resume.contact.map(item => h('div', {},
      h('dt', {}, item.label),
      h('dd', {}, item.href.startsWith('mailto:')
        ? h('a', { href: item.href }, item.text)
        : outside({ href: item.href }, item.text))))),
    ...resume.sections.map(section => h('section', { class: 'cv-sec', 'aria-labelledby': `cv-${section.id}` },
      h('h2', { id: `cv-${section.id}` }, section.title),
      h('ul', {}, ...section.entries.map(entry)))));
  $('.cv-pdf', page).setAttribute('href', resume.pdf);

  /** Everything on this page that is in the language of the site. */
  function relabel() {
    const l = lang();
    // The note says that the résumé is in English. Where that goes without saying there is no
    // note, and no empty element in its place.
    const words = t('resume.note');
    let note = $('.x-note', page);
    if (!words) note?.remove();
    else {
      if (!note) { note = h('p', { class: 'x-note' }); actions.before(note); }
      note.textContent = words;
    }
    for (const a of $$('.cv-proj', body)) {
      const name = shortName(a.dataset.project);
      a.href = projectHash({ project: a.dataset.project }, l);
      // The name of the project is a word of the site, in the site's language, on an English page.
      a.lang = HTML_LANG[l];
      a.setAttribute('aria-label', t('a11y.project', { name }));
      $('.lbl', a).textContent = name;
    }
    for (const span of $$('[data-new-tab]', page)) {
      span.lang = HTML_LANG[l];
      span.textContent = afterName(t('a11y.newTab'), l);
    }
  }

  return { page, relabel };
}
