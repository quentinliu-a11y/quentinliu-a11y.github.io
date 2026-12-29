// Entry point: decides language and view from the address, wires the pieces together.

import { STRINGS, LANGUAGE_NAMES } from './content/strings.js';
import { PROJECTS } from './content/projects.js';
import { NOTES } from './content/notes.js';
import { VIDEOS } from './content/videos.js';
import { RESUME } from './content/resume.js';
import { GUESTBOOK } from './content/guestbook.js';
import { LANGS, HTML_LANG, chooseLang, translate, plain } from './lib/i18n.js';
import { parseHash, formatHash } from './lib/route.js';
import { indexOfProject } from './lib/projects.js';
import { keepsSideArrows } from './lib/sheets.js';
import { createGuestbook } from './lib/guestbook.js';
import { $, $$, h, wait } from './ui/dom.js';
import { BRAND, renderBrandSlot } from './ui/brand.js';
import { Drawer } from './ui/drawer.js';
import { createEngineer } from './ui/engineer.js';
import { createSheet } from './ui/sheet.js';
import { createLightbox } from './ui/lightbox.js';
import { createPlayer } from './ui/player.js';
import { mountFigure, watchWidth } from './ui/figures.js';
import { notesCanvas } from './ui/leaves.js';
import { playIntro } from './ui/intro.js';
import { createResumePage } from './ui/resume.js';
import { createGuestbookPage } from './ui/guestbook.js';
import { createPlaces } from './ui/places.js';

const root = document.documentElement;
const ids = PROJECTS.map(p => p.id);
const pages = Object.fromEntries($$('[data-page]').map(el => [el.dataset.page, el]));
// Same query as the "handle mode" block in site.css.
const handleMode = matchMedia('(max-width: 767px), (max-width: 1199px) and (pointer: coarse)');

const storage = {
  get(area, key) { try { return area.getItem(key); } catch { return null; } },
  set(area, key, value) { try { area.setItem(key, value); } catch { /* private mode: carry on without */ } },
};

/* ---------- state ---------- */
const first = parseHash(location.hash, ids);
const state = {
  lang: chooseLang({ url: first.lang, stored: storage.get(localStorage, 'lang'), preferred: navigator.languages }),
  view: first.view,   // the view the address names
};
let shown = first.view; // the view on screen; lags behind `state.view` while the old one fades out
const t = (key, vars) => translate(STRINGS, key, state.lang, vars);
// How far down each history entry was scrolled; not recorded while one view gives way to another.
const places = createPlaces(() => shown === state.view);

/* ---------- pieces ---------- */
renderBrandSlot($('.name-slot'), BRAND.name);

const langButtons = LANGS.map(lang => {
  const name = LANGUAGE_NAMES[lang];
  return h('button', {
    type: 'button', lang: HTML_LANG[lang], 'data-lang': lang, 'aria-label': name.label,
    'data-reserve': name.full, 'data-reserve-short': name.short,
  }, h('span', { class: 'full' }, name.full), h('span', { class: 'short' }, name.short));
});
$('.lang').append(...langButtons);

$('[data-drawer="empty"]').append(new Drawer(0).el);

const sheet = createSheet();
const player = createPlayer({ t, lang: () => state.lang });
const engineer = createEngineer({
  projects: PROJECTS,
  notes: NOTES,
  videos: VIDEOS,
  lang: () => state.lang,
  t,
  // syncAddress also rewrites the links. A video never outlives the project it belongs to.
  onChange() { player.close({ animate: false, restoreFocus: false }); syncAddress(); renderTitle(); renderSheetName(); lightbox.refresh(); },
  onTurn() { syncAddress(); renderSheetName(); },
  onSheetPick(index) { engineer.select(index); sheet.closeSoon(); },
  onPlay(clip, button) { player.open(clip, button); },
});

const resumePage = createResumePage({ resume: RESUME, projects: PROJECTS, lang: () => state.lang, t });
const guestbookPage = createGuestbookPage({
  book: createGuestbook({ config: GUESTBOOK }),
  lang: () => state.lang,
  t,
  announce(text) { $('#status').textContent = text; },
});

/** The sheet on top, enlarged: the figure, or "flaws and fixes" laid out the same way as on the page. */
function drawEnlarged(mount) {
  const words = $('.lb-words');
  if (engineer.sheet === 'notes') {
    mount.dataset.request = 'notes'; // a figure still on its way must not land here
    watchWidth(mount);
    mount.removeAttribute('aria-hidden'); // this sheet is text: it is read where it stands
    mount.replaceChildren(h('div', { class: 'canvas-box' }, notesCanvas(NOTES[engineer.project.id], state.lang, t)));
    words.textContent = '';
  } else {
    mount.setAttribute('aria-hidden', 'true');
    mountFigure(mount, engineer.project, state.lang, { detail: 'zoom', describe: words });
  }
}
const lightbox = createLightbox({
  source: () => engineer.top,
  sourceHolder: $('.paper'),
  opener: () => engineer.opener,
  draw: drawEnlarged,
  zoomLabel: zoomed => t(zoomed ? 'a11y.zoomOut' : 'a11y.zoomIn'),
  onSwipe: turnEnlarged,
});
$('.paper').addEventListener('click', event => { if (event.target.closest('.paper-open')) lightbox.open(); });

/**
 * Turn the enlarged sheet (§7.7). Only sheets that can be enlarged take part; the stack on
 * the page follows, so the sheet flies back to the right place when the lightbox closes.
 */
function turnEnlarged(delta) {
  const sheets = engineer.enlargeable;
  const next = sheets.indexOf(engineer.sheet) + delta;
  if (next < 0 || next >= sheets.length) { lightbox.bump(delta); return; }
  engineer.showSheet(sheets[next]);
  lightbox.refresh({ turned: true });
}

/* ---------- rendering ---------- */
function renderTitle() {
  document.title = state.view === 'engineer' ? t('title.page', { page: plain(engineer.project.short[state.lang]) })
    : state.view === 'indie' ? t('title.page', { page: t('facet.indie') })
    : state.view === 'resume' || state.view === 'guestbook' ? t('title.page', { page: t(`nav.${state.view}`) })
    : t('title.home');
}

/** The enlarged sheet is named after what it shows. */
function renderSheetName() {
  $('.lightbox').setAttribute('aria-label', engineer.sheet === 'notes' ? t('notes.heading')
    : t('a11y.sheet', { title: plain(engineer.project.title[state.lang]) }));
}

/** Write every text of the page in the current language. */
function renderLanguage() {
  root.lang = HTML_LANG[state.lang];
  for (const el of $$('[data-t]')) {
    el.textContent = t(el.dataset.t);
    if (el.hasAttribute('data-reserve')) el.dataset.reserve = el.textContent;
  }
  for (const el of $$('[data-t-aria]')) el.setAttribute('aria-label', t(el.dataset.tAria));
  for (const button of langButtons) button.setAttribute('aria-pressed', String(button.dataset.lang === state.lang));
  renderSheetName();
  engineer.relabel();
  resumePage.relabel();
  guestbookPage.relabel();
  renderLinks();
  renderTitle();
}

/** Links between views carry the language, and the engineer link the project last looked at. */
function renderLinks() {
  for (const a of $$('[data-view-link]')) {
    const view = a.dataset.viewLink;
    a.href = formatHash({ lang: state.lang, view, project: view === 'engineer' ? engineer.project.id : null });
  }
}

function renderView() {
  shown = state.view;
  document.body.dataset.view = state.view;
  for (const [view, page] of Object.entries(pages)) page.hidden = view !== state.view;
  for (const a of $$('.facets a, .pages a')) {
    if (a.dataset.viewLink === state.view) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  }
  renderTitle();
}

/** Keep the address in step with what is shown, without adding history entries. */
function syncAddress() {
  const inFolder = state.view === 'engineer';
  const hash = formatHash({ lang: state.lang, view: state.view, project: inFolder ? engineer.project.id : null, page: inFolder ? engineer.sheet : null });
  // The state of the entry stays: it says which entry this is (ui/places.js).
  if (location.hash !== hash) history.replaceState(history.state, '', location.pathname + location.search + hash);
  renderLinks();
}

/* ---------- moving between views (§8.2) ---------- */
let viewRun = 0;
/**
 * @param {string} view
 * @param {number} [top]   how far down the view is scrolled once it is shown: where the visitor
 *                         left it when coming back to it, the top otherwise
 */
async function showView(view, top = 0) {
  const run = ++viewRun;
  if (shown === 'guestbook' && view !== 'guestbook') guestbookPage.leave(); // gives up a request still under way
  sheet.close({ restoreFocus: false });
  lightbox.close({ restoreFocus: false, animate: false });
  player.close({ restoreFocus: false, animate: false });
  state.view = view;
  if (view !== shown) {
    pages[shown].classList.add('leaving');
    await wait(shown === 'home' ? 180 : 160);
    if (run !== viewRun) return;
  }
  for (const page of Object.values(pages)) page.classList.remove('leaving', 'entering');
  renderView();
  scrollTo(0, top);
  void pages[view].offsetWidth; // restart the entrance animation
  pages[view].classList.add('entering');
  // Screen-reader and keyboard users continue from the top of the new view.
  $('h1', pages[view])?.focus({ preventScroll: true });
  if (view === 'engineer') engineer.enter();
  if (view === 'guestbook') guestbookPage.enter();
  // Afterwards the page is back under plain CSS (no lingering animation fill).
  setTimeout(() => { if (run === viewRun) pages[view].classList.remove('entering'); }, 800);
}

/* ---------- language (§7.2) ---------- */
let langRun = 0;
async function setLanguage(lang, { remember = false, fade = true } = {}) {
  if (remember) storage.set(localStorage, 'lang', lang);
  if (lang === state.lang) return;
  const run = ++langRun;
  player.close({ animate: false, restoreFocus: false });
  state.lang = lang;
  for (const button of langButtons) button.setAttribute('aria-pressed', String(button.dataset.lang === lang));
  if (fade) {
    root.classList.remove('lang-in');
    root.classList.add('lang-out');
    await wait(100);
    if (run !== langRun) return;
  }
  renderLanguage();
  lightbox.refresh();
  syncAddress();
  warmFonts();
  if (fade) {
    root.classList.replace('lang-out', 'lang-in');
    await wait(160);
    if (run === langRun) root.classList.remove('lang-in');
  }
}
$('.lang').addEventListener('click', event => {
  const button = event.target.closest('button[data-lang]');
  if (button) setLanguage(button.dataset.lang, { remember: true });
});

/**
 * The fonts another view of this language sets its text in, fetched while the visitor looks at
 * this one, so that the next view does not appear in a stand-in face first
 * (docs/design/typography.md §7). Fonts already there are not fetched again.
 */
function warmFonts() {
  const wanted = state.lang === 'zh' ? ['500 16px "Site Song"', '的'] : ['300 40px "Site Display"', 'A'];
  try { document.fonts.load(...wanted).catch(() => {}); } catch { /* no font loading API: they come when used */ }
}

/* ---------- address changes: links, back, forward, edited by hand ---------- */
addEventListener('hashchange', () => {
  const route = parseHash(location.hash, ids);
  const sameView = route.view === state.view;
  const top = places.arrive(); // before anything below rewrites the address
  // Back, forward, or an address typed by hand: whatever was playing belongs to the old address (§7.11).
  player.close({ animate: false, restoreFocus: false });
  state.view = route.view; // first, so that nothing below writes the old view back into the address
  if (route.lang && route.lang !== state.lang) setLanguage(route.lang, { fade: false });
  if (route.view === 'engineer' && route.project) {
    // A sheet named in the address is simply there, not turned to (§8.2). A name the project
    // has no sheet for is its first sheet; syncAddress then drops the name from the address.
    engineer.select(indexOfProject(PROJECTS, route.project), { animate: sameView, sheet: route.page ?? 'figure' });
    if (lightbox.isOpen) {
      if (engineer.enlargeable.includes(engineer.sheet)) lightbox.refresh();
      else lightbox.close({ restoreFocus: false, animate: false });
    }
  }
  syncAddress();
  if (!sameView || shown !== state.view) showView(route.view, top);
});

/* ---------- keyboard (§7.5) ---------- */
// The arrow keys work wherever the focus is. For someone using the mouse, the focus is on
// whatever they clicked last, and browsers would ring it at the first key press; drop that
// focus instead. Keyboard users (anyone who has pressed Tab since) keep theirs.
let usingPointer = false;
addEventListener('pointerdown', () => { usingPointer = true; }, true);
addEventListener('keydown', event => { if (event.key === 'Tab') usingPointer = false; }, true);

// ↑ ↓ Home End move between the folders in the drawer, ← → between the sheets in the open folder.
const FOLDER_KEYS = { ArrowUp: ['up', -1], ArrowDown: ['down', 1], Home: [null, -Infinity], End: [null, Infinity] };
const SHEET_KEYS = { ArrowLeft: ['left', -1], ArrowRight: ['right', 1] };

/** The focused element and its ancestors, the way lib/sheets.js wants to be asked. */
function focusChain() {
  const chain = [];
  for (let el = document.activeElement; el && el !== document.body; el = el.parentElement) {
    chain.push({ tag: el.localName, role: el.getAttribute('role'), editable: el.isContentEditable });
  }
  return chain;
}

addEventListener('keydown', event => {
  if (event.defaultPrevented) return;
  if (event.key === 'Escape') {
    // The layer on top. (A video shown full screen: the browser takes this Escape itself.)
    if (player.isOpen) player.close();
    else if (lightbox.isOpen) lightbox.close();
    else if (sheet.isOpen) sheet.close();
    return;
  }
  if (state.view !== 'engineer' || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  if (player.isOpen) return; // every key belongs to the video player (§7.11)
  const folder = FOLDER_KEYS[event.key];
  const turn = SHEET_KEYS[event.key];
  if (!folder && !turn) return;
  // ← → are left to a control that uses them itself, and to the bottom sheet while it is open.
  if (turn && (sheet.isOpen || keepsSideArrows(focusChain()))) return;
  event.preventDefault();
  if (usingPointer) document.activeElement?.blur?.(); // inside a dialog, Tab brings the focus back in
  const [cap, delta] = folder ?? turn;
  if (cap) engineer.pressKey(cap);
  if (folder) engineer.step(delta);
  else if (lightbox.isOpen) turnEnlarged(delta);
  else engineer.turn(delta);
});
addEventListener('keyup', event => {
  if (event.key.startsWith('Arrow')) engineer.releaseKeys();
});
addEventListener('blur', () => engineer.releaseKeys()); // the key-up may never arrive

// The skip link must not change the address (the fragment is the route).
$('.skip').addEventListener('click', event => {
  event.preventDefault();
  $('h1', pages[state.view])?.focus();
});

handleMode.addEventListener('change', () => { if (!handleMode.matches) sheet.close({ restoreFocus: false }); });

/* ---------- start ---------- */
if (first.view === 'engineer' && first.project) {
  engineer.select(indexOfProject(PROJECTS, first.project), { animate: false, announce: false, sheet: first.page ?? 'figure' });
}
renderLanguage();
renderView();
syncAddress();
if (places.start) scrollTo(0, places.start); // a reload: back to the line the visitor was on

clearTimeout(window.__bootTimer);
const intro = root.classList.contains('intro-pending') && state.view === 'home';
if (!intro) root.classList.remove('intro-pending');
storage.set(sessionStorage, 'intro', '1'); // the opening belongs to the start of a session only
root.classList.remove('booting');

if (intro) {
  await playIntro();
} else {
  const page = pages[state.view];
  page.classList.add('entering');
  setTimeout(() => { if (viewRun === 0) page.classList.remove('entering'); }, 800);
  if (state.view === 'engineer') engineer.enter();
  if (state.view === 'guestbook') guestbookPage.enter();
}
// Not in the way of the first view: once the page has been idle for a moment.
setTimeout(warmFonts, 1500);
