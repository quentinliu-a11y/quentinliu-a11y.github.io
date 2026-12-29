// The engineer view: project names beside the drawer, the drawer itself, the key caps,
// the text column, the stack of sheets on the table, and the phone handle.

import { drawerCss } from '../lib/drawer-geometry.js';
import { stepSelection, projectActions } from '../lib/projects.js';
import { sheetsOf, sheetIndex, SHEET_NAME } from '../lib/sheets.js';
import { plain } from '../lib/i18n.js';
import { formatHash } from '../lib/route.js';
import { $, $$, h, icon, reducedMotion, animateTo, release, EASE } from './dom.js';
import { Drawer } from './drawer.js';
import { mountFigure, preloadFigure, watchWidth } from './figures.js';
import { notesCanvas, reelCanvas } from './leaves.js';
import { createStack } from './stack.js';

const pct = value => `${value.toFixed(4)}%`;
const KEY_HINT = 'keyhint';
// Same queries as in site.css: below 768 px the second and third sheet are running text and
// cannot be enlarged; below 1200 px the page scrolls.
const flow = matchMedia('(max-width: 767px)');
const scrolls = matchMedia('(max-width: 1199px)');
const finePointer = matchMedia('(hover: hover) and (pointer: fine)');

/**
 * @param {object} o
 * @param {object[]} o.projects   the manifest
 * @param {Record<string, object[]>} o.notes    "flaws and fixes" per project (content/notes.js)
 * @param {Record<string, object[]>} o.videos   demo videos per project (content/videos.js)
 * @param {() => string} o.lang   current language
 * @param {(key: string, vars?: object) => string} o.t
 * @param {(project: object) => void} o.onChange   after the selection changed
 * @param {(sheet: string) => void} o.onTurn       after another sheet of the same project came on top
 * @param {(index: number) => void} o.onSheetPick  a row or folder in the bottom sheet was chosen
 * @param {(clip: object, button: HTMLElement) => void} o.onPlay   a video cover was pressed
 */
export function createEngineer({ projects, notes, videos, lang, t, onChange, onTurn, onSheetPick, onPlay }) {
  const page = $('.page.eng');
  const labels = $('.labels', page);
  const paper = $('.paper', page);
  const art = $('.sheet-art', page);
  const words = $('.sheet-words', page);
  const texts = [$('.info-top', page), $('.info-bottom', page)];
  const keys = Object.fromEntries($$('.key', page).map(key => [key.dataset.key, key]));
  const rows = $('.rows');
  const status = $('#status');

  const drawer = new Drawer(projects.length);
  const sheetDrawer = new Drawer(projects.length);
  $('[data-drawer="files"]').append(drawer.el);
  $('[data-drawer="sheet"]').append(sheetDrawer.el);

  let index = 0;
  let swapRun = 0;
  let live = false; // the view has been shown: only then are figures and covers fetched and drawn
  // While the old stack is still fading away, the sheet the new project will open on. The
  // address and the enlarged sheet go by this; the stack on screen catches up in a moment.
  let landing = null;
  let quiet = false; // a sheet is being put on top without the visitor having asked: nothing is read out

  const sheetName = sheet => t(SHEET_NAME[sheet]);
  const stack = createStack({
    root: paper,
    nameOf: sheetName,
    t,
    onTurn({ to }) {
      renderKeys();
      if (!quiet) status.textContent = t('a11y.sheetStatus', { n: to + 1, m: stack.sheets.length, name: sheetName(stack.sheet) });
      onTurn(stack.sheet);
    },
  });
  const notesBody = $('.leaf-body', stack.leaf('notes'));
  const demosBody = $('.leaf-body', stack.leaf('demos'));
  // Everything laid out at the fixed size of a sheet is scaled by this one width.
  watchWidth(stack.el);

  /* ---------- build once: one link, one sheet row and one hit zone per project ---------- */
  const links = projects.map((_, i) => {
    const a = h('a', { 'data-index': i },
      h('span', { class: 'l-name' }), h('i', { class: 'l-dash' }), h('span', { class: 'l-row' }));
    a.addEventListener('pointerenter', () => drawer.hover(i));
    a.addEventListener('pointerleave', () => drawer.hover(null));
    return a;
  });
  labels.replaceChildren(...links.map(a => h('li', {}, a)));

  const rowButtons = projects.map((_, i) => h('button', { type: 'button', class: 'row', 'data-index': i },
    h('span', { class: 'mark', 'aria-hidden': 'true' }), h('span', { class: 'row-name' })));
  rows.replaceChildren(...rowButtons.map(b => h('li', {}, b)));

  const hits = projects.map((_, i) => h('div', { class: 'drawer-hit', 'data-index': i }));
  sheetDrawer.el.append(...hits);

  /* ---------- rendering ---------- */
  function renderNames() {
    projects.forEach((p, i) => {
      const name = p.short[lang()];
      links[i].firstElementChild.textContent = name;
      links[i].href = formatHash({ lang: lang(), view: 'engineer', project: p.id });
      rowButtons[i].lastElementChild.textContent = name;
    });
  }

  /** The key caps are dim where there is nowhere to go (§7.4). */
  function renderKeys() {
    keys.up.disabled = index === 0;
    keys.down.disabled = index === projects.length - 1;
    keys.left.disabled = !stack.hasPrev;
    keys.right.disabled = !stack.hasNext;
  }

  /** Everything that shows which project is selected, apart from the text and the sheets. */
  function renderSelection(animate) {
    const css = drawerCss(projects.length, index);
    drawer.select(index, { animate });
    sheetDrawer.select(index, { animate });
    css.rows.forEach((row, i) => {
      for (const el of [links[i], hits[i]]) {
        el.style.setProperty('--y', pct(row.centerPct));
        el.style.setProperty('--h', pct(row.heightPct));
        el.style.setProperty('--shift', pct(row.shiftPct));
      }
      const current = i === index;
      if (current) { links[i].setAttribute('aria-current', 'true'); rowButtons[i].setAttribute('aria-current', 'true'); }
      else { links[i].removeAttribute('aria-current'); rowButtons[i].removeAttribute('aria-current'); }
    });
    renderBar();
  }

  function renderBar() {
    $('.bar-name', page).textContent = projects[index].short[lang()];
    $('.bar-count', page).textContent = t('count', { n: index + 1, m: projects.length });
  }

  /**
   * The text column and the sheets of the selected project.
   * @param {string|null} sheet   the sheet to put on top: a name, or null for "leave it as it is"
   *                              (the language changed, the project did not)
   */
  function renderProject(sheet) {
    const p = projects[index];
    const l = lang();
    $('.p-title', page).textContent = p.title[l];
    $('.p-sum', page).textContent = p.summary[l];
    $('.facts', page).replaceChildren(...p.facts[l].map(fact => h('li', {}, fact)));
    const sheets = sheetsOf(p.id, notes, videos);
    // Links that have an address, and the way to the demo videos. A project with neither has
    // no such line at all.
    const actions = projectActions(p, sheets.includes('demos'));
    const line = $('.links', page);
    line.hidden = actions.length === 0;
    line.replaceChildren(...actions.map(action => (action.kind === 'demo'
      // A button, not a link: the fragment of the address is the route (§7.9).
      ? h('button', { type: 'button', class: 'to-demos' }, h('span', {}, t('link.demo')), icon('right'))
      : h('a', { href: action.href }, h('span', {}, t(`link.${action.kind}`)), icon('external')))));
    if (sheet === null) stack.relabel();
    else stack.set(sheets, sheetIndex(sheets, sheet));
    landing = null;
    renderKeys();
    drawSheets();
  }

  /**
   * What is on the sheets. Figures and covers are fetched when the view is first shown, not
   * while the visitor is still on the home page. The covers come with the project, not with
   * the turn to their sheet: otherwise that sheet would arrive as three grey blocks (§7.6).
   */
  function drawSheets() {
    if (!live) return;
    const p = projects[index];
    const l = lang();
    mountFigure(art, p, l, { describe: words });
    notesBody.replaceChildren(...(notes[p.id]?.length ? [notesCanvas(notes[p.id], l, t)] : []));
    demosBody.replaceChildren(...(videos[p.id]?.length ? [reelCanvas(videos[p.id], l, t)] : []));
    for (const near of [index - 1, index + 1]) if (projects[near]) preloadFigure(projects[near]);
  }

  /* ---------- switching project (§7.6) ---------- */
  async function swap() {
    const run = ++swapRun;
    const reduced = reducedMotion();
    const pile = stack.el; // the sheet on top together with the edges under it
    stack.finish();        // a turn in progress jumps to its end
    // 1 + 2: the old stack goes back towards the drawer, the text fades.
    const out = reduced
      ? animateTo(pile, { opacity: 0 }, { duration: 100, easing: 'linear' })
      : animateTo(pile, { opacity: 0, transform: 'translateX(16px)' }, { duration: 160, easing: EASE.in });
    for (const el of texts) animateTo(el, { opacity: 0 }, { duration: reduced ? 100 : 120, easing: 'linear' });
    await out;
    if (run !== swapRun) return; // a newer switch took over, or the new stack was needed at once
    // 3: at this instant nothing is visible, so the jump to the top of the page is not seen.
    renderProject('figure');
    if (scrolls.matches && scrollY > 0) scrollTo(0, 0);
    // 4 + 5: the new stack is pulled out of the drawer, the text rises.
    const done = reduced
      ? [pile, ...texts].map(el => animateTo(el, {}, { duration: 200, easing: 'linear' }))
      : [
        animateTo(pile, {}, { duration: 380, easing: EASE.out }, { opacity: 0, transform: 'translateX(28px)' }),
        ...texts.map(el => animateTo(el, {}, { duration: 240, easing: EASE.out }, { opacity: 0, transform: 'translateY(6px)' })),
      ];
    await Promise.all(done);
    if (run === swapRun) [pile, ...texts].forEach(release);
  }

  /**
   * @param {number} next
   * @param {object} [o]
   * @param {string} [o.sheet]   the sheet to land on. A new project opens on its first sheet
   *                             unless the address names another; for the project that is
   *                             already open, nothing changes unless a sheet is given.
   */
  function select(next, { animate = true, announce = true, sheet } = {}) {
    if (next === index) {
      if (sheet !== undefined) {
        quiet = !announce;
        stack.show(sheetIndex(stack.sheets, sheet), { animate: false });
        quiet = false;
      }
      return false;
    }
    index = next;
    landing = sheetIndex(sheetsOf(projects[index].id, notes, videos), sheet ?? 'figure') ? sheet : 'figure';
    renderSelection(animate);
    onChange(projects[index]);
    if (announce) {
      status.textContent = t('a11y.status', { n: index + 1, m: projects.length, title: plain(projects[index].title[lang()]) });
    }
    // Someone moving through the list with the keyboard keeps their place in it.
    if (labels.contains(document.activeElement)) links[index].focus({ preventScroll: true });
    else if (rows.contains(document.activeElement)) rowButtons[index].focus({ preventScroll: true });
    if (animate && landing === 'figure') swap();
    else arrive();
    return true;
  }

  /** The new project is simply there, without the old stack leaving and the new one coming. */
  function arrive() {
    swapRun++;
    [stack.el, ...texts].forEach(release);
    renderProject(landing ?? 'figure');
  }

  /** Previous / next / first / last. At either end the red folder nudges the wall instead. */
  function step(delta) {
    const { index: next, edge } = stepSelection(index, delta, projects.length);
    if (edge) { drawer.bump(edge); sheetDrawer.bump(edge); return; }
    select(next);
  }

  /** Previous (−1) or next (1) sheet of the open folder. At either end the sheet nudges instead. */
  function turn(delta) {
    if (landing !== null) arrive(); // pressed right after ↑ or ↓: it is the new folder that is meant
    return stack.step(delta, { by: 'key' });
  }

  /* The key caps move with the real arrow keys, so the visitor sees they are the same thing. */
  const KEY_MIN = 140; // a tap on the keyboard is shorter than the eye needs
  let pressedAt = 0;
  let releaseTimer = 0;
  let keysUsed = false;
  /** @param {'up'|'down'|'left'|'right'} name */
  function pressKey(name, { hint = false } = {}) {
    clearTimeout(releaseTimer); // a release still pending from the previous press must not lift this one
    if (!hint) keysUsed = true;
    for (const [key, el] of Object.entries(keys)) el.classList.toggle('down', key === name);
    pressedAt = performance.now();
  }
  function releaseKeys() {
    clearTimeout(releaseTimer);
    releaseTimer = setTimeout(() => Object.values(keys).forEach(key => key.classList.remove('down')), Math.max(0, KEY_MIN - (performance.now() - pressedAt)));
  }

  /* ---------- events ---------- */
  labels.addEventListener('click', event => {
    const a = event.target.closest('a[data-index]');
    if (!a || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return; // let "open in new tab" through
    event.preventDefault();
    select(Number(a.dataset.index));
  });
  for (const key of Object.values(keys)) {
    key.addEventListener('click', () => {
      keysUsed = true;
      if (key.dataset.step) step(Number(key.dataset.step));
      else turn(Number(key.dataset.turn));
    });
  }
  rows.addEventListener('click', event => {
    const row = event.target.closest('.row');
    if (row) onSheetPick(Number(row.dataset.index));
  });
  sheetDrawer.el.addEventListener('click', event => {
    const hit = event.target.closest('.drawer-hit');
    if (hit) onSheetPick(Number(hit.dataset.index));
  });
  // "Watch the demos": turn to that sheet and put the focus on the first cover (§7.9).
  $('.links', page).addEventListener('click', event => {
    if (!event.target.closest('.to-demos')) return;
    if (landing !== null) arrive();
    stack.show('demos', { by: 'link' });
    stack.focusFirst();
  });
  demosBody.addEventListener('click', event => {
    const button = event.target.closest('.clip');
    const clip = button && videos[projects[index].id]?.[Number(button.dataset.clip)];
    if (clip) onPlay(clip, button);
  });

  /* ---------- first render ---------- */
  renderNames();
  renderSelection(false);
  renderProject('figure');

  return {
    page,
    get index() { return index; },
    get project() { return projects[index]; },
    /** Name of the sheet on top: 'figure', 'notes' or 'demos'. */
    get sheet() { return landing ?? stack.sheet; },
    /** The element of the sheet on top, and the button on it that enlarges it (if it can be). */
    get top() { return stack.top; },
    get opener() { return $('.paper-open', stack.top); },
    /** The sheets that can be shown enlarged, in order. Running text (phones) is read where it is. */
    get enlargeable() { return stack.sheets.filter(sheet => sheet === 'figure' || (sheet === 'notes' && !flow.matches)); },
    select,
    step,
    /** Previous (−1) or next (1) sheet of the open folder; at an end the sheet nudges. */
    turn,
    /** Put a sheet on top without any movement. */
    showSheet(sheet) {
      if (landing !== null) arrive();
      return stack.show(sheet, { animate: false });
    },
    pressKey,
    releaseKeys,
    /** The language changed: every text is rewritten, the sheets are drawn again. The sheet on top stays. */
    relabel() { renderNames(); renderBar(); renderProject(null); },
    /** The view has just been shown. */
    enter() {
      if (!live) { live = true; drawSheets(); }
      // Once per session: the ↓ cap presses itself, then the → cap while the edge of the next
      // sheet reaches out, to say "these are your arrow keys" and "there is more underneath"
      // (§7.4). Without key caps (touch) only the edge moves.
      let hinted = true;
      try { hinted = sessionStorage.getItem(KEY_HINT) === '1'; } catch { /* storage unavailable: skip the hint */ }
      if (hinted || reducedMotion()) return;
      try { sessionStorage.setItem(KEY_HINT, '1'); } catch { return; }
      const caps = finePointer.matches;
      const tap = name => { if (caps && !keys[name].disabled) { pressKey(name, { hint: true }); releaseKeys(); } };
      setTimeout(() => {
        // Not for someone who is already using the arrow keys.
        if (page.hidden || keysUsed) return;
        tap('down');
        setTimeout(() => {
          if (page.hidden || keysUsed) return;
          tap('right');
          stack.hint();
        }, 500);
      }, 600 + 900);
    },
  };
}
