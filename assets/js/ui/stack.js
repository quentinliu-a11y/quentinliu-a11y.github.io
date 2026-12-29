// The stack of sheets on the table (§7.6): the sheet on top, the edges of the ones under it,
// the two buttons that lie over those edges, and the turn from one sheet to another.
//
// What the edges do during a turn is decided in lib/sheets.js; the distances the edges stick
// out and the place a turned sheet is moved to are custom properties of `.paper` in site.css
// (--sx, --sy, --turn-away), so they can be tuned without touching this file.

import { edgesAt, edgePlan } from '../lib/sheets.js';
import { swipeStep } from '../lib/gesture.js';
import { $, $$, reducedMotion, token, EASE } from './dom.js';

// Same query as the "phone" block in site.css: there the sheets are as tall as their text.
const flow = matchMedia('(max-width: 767px)');
const place = k => `calc(${k} * var(--sx)) calc(${k} * var(--sy))`;

/**
 * @param {object} o
 * @param {HTMLElement} o.root                    the `.paper` section
 * @param {(sheet: string) => string} o.nameOf    the name of a sheet in the current language
 * @param {(key: string, vars?: object) => string} o.t
 * @param {(turn: { from: number, to: number, by: string|null }) => void} o.onTurn   after another sheet came on top
 */
export function createStack({ root, nameOf, t, onTurn }) {
  const stack = $('.stack', root);
  const leaves = new Map($$('.leaf', stack).map(el => [el.dataset.leaf, el]));
  const edges = new Map($$('.edge', stack).map(el => [Number(el.dataset.k), el]));
  const prev = $('.turn-prev', stack);
  const next = $('.turn-next', stack);

  let sheets = ['figure'];
  let index = 0;
  let turning = null; // the turn in progress: { finish() }

  const leaf = () => leaves.get(sheets[index]);
  const onScreen = () => root.getClientRects().length > 0;

  function relabel() {
    if (index > 0) prev.setAttribute('aria-label', t('a11y.prevSheet', { name: nameOf(sheets[index - 1]) }));
    if (index < sheets.length - 1) next.setAttribute('aria-label', t('a11y.nextSheet', { name: nameOf(sheets[index + 1]) }));
  }

  /** Everything in its resting place for the sheet now on top. */
  function settle() {
    const shown = edgesAt(index, sheets.length);
    for (const [name, el] of leaves) el.hidden = name !== sheets[index];
    for (const [k, edge] of edges) edge.hidden = k < 0 ? -k > shown.before : k > shown.after;
    prev.hidden = index === 0;
    next.hidden = index === sheets.length - 1;
    prev.style.setProperty('--n', shown.before);
    next.style.setProperty('--n', shown.after);
    // A button that went away under the pointer never hears the pointer leave.
    if (prev.hidden) stack.classList.remove('peek-prev');
    if (next.hidden) stack.classList.remove('peek-next');
    root.dataset.sheet = sheets[index];
    relabel();
  }

  /** Jump a turn that is still running to its end. */
  function finish() {
    turning?.finish();
  }

  function play(from, to, outHeight) {
    const out = leaves.get(sheets[from]);
    const inn = leaves.get(sheets[to]);
    const forward = to > from;
    const running = [];
    const borrowed = [];
    const run = (el, frames, options) => running.push(el.animate(frames, { fill: 'both', ...options }));

    out.hidden = false;
    out.inert = true; // on its way out: not for the keyboard or a screen reader any more
    // Sheets of running text differ in height. The stack already has the height of the new
    // sheet; the old one keeps its own until it is gone.
    if (flow.matches) Object.assign(out.style, { position: 'absolute', inset: '0 0 auto 0', height: `${outHeight}px`, aspectRatio: 'auto' });

    if (reducedMotion()) {
      // §8.4: the two sheets cross-fade, the edges are simply in place.
      const fade = { duration: token('--t-2'), easing: 'linear' };
      out.style.zIndex = 5;
      run(out, [{ opacity: 1 }, { opacity: 0 }], fade);
      run(inn, [{ opacity: 0 }, { opacity: 1 }], fade);
    } else {
      if (forward) {
        // The sheet on top is moved away up and to the left and fades; the next one, which
        // showed its edge down and to the right, takes its place.
        Object.assign(out.style, { zIndex: 5, transformOrigin: '0 100%' });
        run(out, [{ transform: 'none' }, { transform: 'var(--turn-away)' }], { duration: 280, easing: EASE.in });
        run(out, [{ opacity: 1 }, { opacity: 1, offset: .3, easing: EASE.in }, { opacity: 0 }], { duration: 280 });
        run(inn, [{ translate: place(1) }, { translate: '0 0' }], { duration: 320, delay: 60, easing: EASE.out });
      } else {
        // The same, played backwards: the earlier sheet comes back on top, the one that was
        // on top slides down to the right and becomes an edge.
        Object.assign(inn.style, { zIndex: 5, transformOrigin: '0 100%' });
        run(inn, [{ transform: 'var(--turn-away)' }, { transform: 'none' }], { duration: 320, easing: EASE.out });
        run(inn, [{ opacity: 0, easing: EASE.out }, { opacity: 1, offset: .7 }, { opacity: 1 }], { duration: 320 });
        run(out, [{ translate: '0 0' }, { translate: place(1) }], { duration: 320, easing: EASE.out });
      }
      for (const step of edgePlan(from, to, sheets.length)) {
        const edge = edges.get(step.k);
        if (step.move === 'slide') {
          run(edge, [{ translate: place(step.from) }, { translate: place(step.k) }], { duration: 320, delay: forward ? 60 : 0, easing: EASE.out });
        } else if (step.move === 'appear') {
          run(edge, [{ opacity: 0 }, { opacity: 1 }], { duration: 200, delay: forward ? 220 : 120, easing: 'linear' });
        } else if (step.move === 'wait') {
          run(edge, [{ opacity: 0 }, { opacity: 0 }], { duration: 320 });
        } else if (step.move === 'leave') {
          edge.hidden = false;
          borrowed.push(edge);
          run(edge, [{ translate: place(step.at), opacity: 1 }, { translate: place(step.at), opacity: 0 }], { duration: 200, easing: 'linear' });
        }
      }
    }

    const mine = {
      finish() {
        if (turning !== mine) return;
        turning = null;
        for (const animation of running) animation.cancel();
        out.hidden = true;
        out.inert = false;
        out.removeAttribute('style');
        inn.removeAttribute('style');
        for (const edge of borrowed) edge.hidden = true;
      },
    };
    turning = mine;
    Promise.all(running.map(animation => animation.finished)).then(() => mine.finish(), () => {});
  }

  /** The first thing on the sheet on top that can be operated, or else the stack itself. */
  function focusFirst() {
    const target = $$('button, a[href]', leaf()).find(el => !el.disabled && el.getClientRects().length > 0) ?? root;
    target.focus({ preventScroll: true });
  }

  /**
   * Put another sheet on top.
   * @param {number|string} target   its position, or its name
   * @param {object} [o]
   * @param {boolean} [o.animate]    false: it is simply there (an address was opened, or the
   *                                 enlarged sheet was turned and the page follows)
   * @param {string|null} [o.by]     what asked: 'button' (an edge was clicked), 'key', 'swipe', 'link'
   * @returns {boolean} whether anything changed
   */
  function show(target, { animate = true, by = null } = {}) {
    const to = typeof target === 'string' ? sheets.indexOf(target) : target;
    if (to < 0 || to >= sheets.length || to === index) return false;
    finish(); // not queued: the old turn jumps to its end, the new one starts from there
    const from = index;
    const out = leaf();
    const hadFocus = out.contains(document.activeElement);
    const visible = animate && onScreen();
    let outHeight = 0;
    if (visible) {
      // On a page that scrolls, the sheet may be partly out of sight: bring its top back
      // under the header first, at once.
      const top = root.getBoundingClientRect().top;
      if (top < 0) scrollTo(scrollX, Math.max(0, scrollY + top - ($('.top')?.offsetHeight ?? 0)));
      outHeight = out.offsetHeight;
    }
    index = to;
    settle();
    if (visible) play(from, to, outHeight);

    if (by === 'button') {
      // The focus stays on the edge that was clicked; if that was the last sheet on its
      // side, the button is gone and the one on the other side takes the focus.
      const used = to > from ? next : prev;
      if (used.hidden) (to > from ? prev : next).focus({ preventScroll: true });
    } else if (hadFocus) {
      focusFirst(); // the focus was on the sheet that has just been turned away
    }
    onTurn({ from, to, by });
    return true;
  }

  /** The sheet on top nudges against the end of the stack: −1 at the first sheet, 1 at the last (§7.5). */
  function bump(direction) {
    if (reducedMotion() || !onScreen()) return;
    finish();
    const el = leaf();
    el.getAnimations().forEach(animation => animation.cancel());
    el.animate([{ translate: '0 0' }, { translate: `${4 * direction}px 0`, offset: .4 }, { translate: '0 0' }],
      { duration: 260, easing: EASE.out });
  }

  /** Previous (−1) or next (1) sheet. The stack does not wrap: at an end it nudges. */
  function step(delta, options) {
    const to = index + delta;
    if (to < 0 || to >= sheets.length) { bump(delta); return false; }
    return show(to, options);
  }

  /* ---------- the edges, clicked ---------- */
  prev.addEventListener('click', () => step(-1, { by: 'button' }));
  next.addEventListener('click', () => step(1, { by: 'button' }));
  // Under the pointer the edges on that side reach out a little further (the style sheet moves them).
  for (const [button, name] of [[prev, 'peek-prev'], [next, 'peek-next']]) {
    button.addEventListener('pointerenter', event => { if (event.pointerType !== 'touch') stack.classList.add(name); });
    button.addEventListener('pointerleave', () => stack.classList.remove(name));
  }

  /* ---------- a finger, swiped across the sheet ---------- */
  let swipe = null;
  let swallowClick = false;
  root.addEventListener('pointerdown', event => {
    swipe = event.pointerType === 'touch' ? { id: event.pointerId, x: event.clientX, y: event.clientY } : null;
  });
  root.addEventListener('pointerup', event => {
    if (!swipe || swipe.id !== event.pointerId) return;
    const delta = swipeStep(event.clientX - swipe.x, event.clientY - swipe.y);
    swipe = null;
    if (!delta) return;
    swallowClick = true; // the lift at the end of a swipe must not enlarge the sheet or start a video
    setTimeout(() => { swallowClick = false; }, 400);
    step(delta, { by: 'swipe' });
  });
  root.addEventListener('pointercancel', () => { swipe = null; });
  root.addEventListener('click', event => {
    if (!swallowClick) return;
    swallowClick = false;
    event.stopImmediatePropagation();
    event.preventDefault();
  }, true);

  settle();

  return {
    /** The element that moves when the whole stack does (switching project). */
    el: stack,
    get index() { return index; },
    get sheet() { return sheets[index]; },
    get sheets() { return sheets; },
    get hasNext() { return index < sheets.length - 1; },
    get hasPrev() { return index > 0; },
    /** The element of a sheet, by name. */
    leaf: name => leaves.get(name),
    /** The element of the sheet on top. */
    get top() { return leaf(); },
    /** Another folder: these sheets, with sheet `at` on top; nothing moves. */
    set(names, at = 0) {
      finish();
      sheets = names;
      index = Math.min(Math.max(at, 0), names.length - 1);
      settle();
    },
    show,
    step,
    bump,
    finish,
    focusFirst,
    relabel,
    /** Once, to show that there is more underneath: the edges reach out, stay, and go back (§7.4). */
    hint() {
      if (!this.hasNext || reducedMotion() || !onScreen()) return;
      stack.classList.add('hint-next');
      setTimeout(() => stack.classList.remove('hint-next'), token('--t-3') + 300);
    },
  };
}
