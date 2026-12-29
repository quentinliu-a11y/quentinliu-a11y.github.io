// A sheet, enlarged (§7.7): flies up from its place on the page, can be zoomed to 2× with a
// click and between 1× and 4× with pinch or Ctrl + wheel, panned by dragging, and flies back.
// Which sheet that is, the caller knows: the figure, or "flaws and fixes".

import { clampPan, clampScale, flipFrom, zoomAbout } from '../lib/zoom.js';
import { swipeStep } from '../lib/gesture.js';
import { $, lockScroll, reducedMotion, trapFocus, token, EASE } from './dom.js';

const CLICK_SLOP = 4;       // movement below this is a click, not a drag
const DOUBLE_TAP = 300;     // a second tap this soon after a zoom toggle is ignored
const CLICK_ZOOM = 2;

/**
 * @param {object} o
 * @param {() => HTMLElement} o.source     the sheet on the page, as it is now (its rectangle is where the flight starts and ends)
 * @param {HTMLElement} o.sourceHolder     gets the class `lifted` while the sheet is enlarged
 * @param {() => HTMLElement|null} o.opener   the button on that sheet that enlarges it; focus returns to it
 * @param {(mount: HTMLElement) => void} o.draw   draws the current sheet into `mount`
 * @param {(zoomed: boolean) => string} o.zoomLabel
 * @param {(delta: number) => void} o.onSwipe   a finger was swiped across the sheet at its fit size: 1 next, −1 previous
 */
export function createLightbox({ source, sourceHolder, opener, draw, zoomLabel, onSwipe }) {
  const root = $('.lightbox');
  const viewEl = $('.lb-view', root);
  const paper = $('.lb-paper', root);
  const art = $('.sheet-art', root);
  const zoomButton = $('.lb-zoom', root);
  const closeButton = $('.lb-close', root);

  let open = false;
  let untrap = null;
  let unlock = null;
  let run = 0;
  let view = { x: 0, y: 0, scale: 1 };

  const viewport = () => ({ width: viewEl.clientWidth, height: viewEl.clientHeight });
  const sheetSize = () => ({ width: paper.offsetWidth, height: paper.offsetHeight });
  const fromCentre = event => {
    const box = viewEl.getBoundingClientRect();
    return { x: event.clientX - box.left - box.width / 2, y: event.clientY - box.top - box.height / 2 };
  };
  const css = v => (v.scale === 1 && v.x === 0 && v.y === 0 ? 'none' : `translate(${v.x}px, ${v.y}px) scale(${v.scale})`);

  function apply(next, { animate = false } = {}) {
    view = clampPan(next, sheetSize(), viewport());
    paper.getAnimations().forEach(a => a.cancel());
    if (animate && !reducedMotion()) {
      paper.animate([{ transform: getComputedStyle(paper).transform }, { transform: css(view) }],
        { duration: token('--t-3'), easing: EASE.out });
    }
    paper.style.transform = css(view);
    const zoomed = view.scale > 1;
    root.classList.toggle('zoomed', zoomed);
    zoomButton.setAttribute('aria-label', zoomLabel(zoomed));
  }

  function toggleZoom(point) {
    apply(view.scale > 1 ? { x: 0, y: 0, scale: 1 } : zoomAbout(view, point, CLICK_ZOOM), { animate: true });
  }

  /** The transform that puts the enlarged sheet exactly on top of the one on the page. */
  function onPage() {
    const from = source().getBoundingClientRect();
    const box = viewEl.getBoundingClientRect();
    const size = sheetSize();
    const to = { left: box.left + (box.width - size.width) / 2, top: box.top + (box.height - size.height) / 2, ...size };
    const f = flipFrom(from, to);
    return `translate(${f.dx}px, ${f.dy}px) scale(${f.scale})`;
  }

  function show() {
    if (open) return;
    open = true;
    const mine = ++run;
    root.hidden = false;
    unlock = lockScroll();
    draw(art);
    apply({ x: 0, y: 0, scale: 1 });
    root.getAnimations().forEach(a => a.cancel());
    if (reducedMotion()) {
      root.animate([{ opacity: 0 }, { opacity: 1 }], { duration: token('--t-2'), easing: 'linear' });
    } else {
      // The sheet leaves the page and comes closer; the page behind it fades to white.
      paper.animate([{ transform: onPage() }, { transform: 'none' }], { duration: 380, easing: EASE.out });
      root.animate([{ backgroundColor: 'rgba(255, 255, 255, 0)' }, { backgroundColor: '#fff' }], { duration: token('--t-2'), easing: 'linear' });
      closeButton.animate([{ opacity: 0 }, { opacity: 1 }], { duration: token('--t-2'), easing: 'linear' });
    }
    sourceHolder.classList.add('lifted');
    untrap = trapFocus(root);
    closeButton.focus({ preventScroll: true });
    return mine;
  }

  async function hide({ restoreFocus = true, animate = true } = {}) {
    if (!open) return;
    open = false;
    const mine = ++run;
    untrap?.();
    untrap = null;
    if (animate && !reducedMotion()) {
      const fade = { duration: token('--t-2'), delay: 60, easing: 'linear', fill: 'forwards' };
      root.animate([{ backgroundColor: '#fff' }, { backgroundColor: 'rgba(255, 255, 255, 0)' }], fade);
      closeButton.animate([{ opacity: 1 }, { opacity: 0 }], { ...fade, delay: 0 });
      const start = getComputedStyle(paper).transform;
      paper.getAnimations().forEach(a => a.cancel());
      await paper.animate([{ transform: start }, { transform: onPage() }],
        { duration: 260, easing: EASE.in, fill: 'forwards' }).finished.catch(() => {});
    } else if (animate) {
      await root.animate([{ opacity: 1 }, { opacity: 0 }], { duration: token('--t-2'), easing: 'linear', fill: 'forwards' }).finished.catch(() => {});
    }
    if (mine !== run) return; // reopened in the meantime
    for (const el of [root, paper, closeButton]) el.getAnimations().forEach(a => a.cancel());
    root.hidden = true;
    root.classList.remove('zoomed');
    view = { x: 0, y: 0, scale: 1 };
    paper.style.transform = 'none';
    art.replaceChildren();
    sourceHolder.classList.remove('lifted');
    unlock?.();
    unlock = null;
    if (restoreFocus) opener()?.focus({ preventScroll: true });
  }

  /* ---------- pointer: click to zoom, drag to pan, pinch to zoom ---------- */
  const pointers = new Map(); // id → { x, y } relative to the centre of the viewport
  let gesture = null;
  let lastToggle = 0;

  const spread = () => {
    const [a, b] = [...pointers.values()];
    return { distance: Math.hypot(a.x - b.x, a.y - b.y), mid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } };
  };

  viewEl.addEventListener('pointerdown', event => {
    if (event.button > 0) return;
    pointers.set(event.pointerId, fromCentre(event));
    try { viewEl.setPointerCapture(event.pointerId); } catch { /* pointer already gone */ }
    if (pointers.size === 1) {
      gesture = { kind: 'press', start: fromCentre(event), view, moved: false, onSheet: paper.contains(event.target), type: event.pointerType };
    } else if (pointers.size === 2) {
      gesture = { kind: 'pinch', ...spread(), view, moved: true };
    }
  });

  viewEl.addEventListener('pointermove', event => {
    if (!pointers.has(event.pointerId) || !gesture) return;
    const point = fromCentre(event);
    pointers.set(event.pointerId, point);
    if (gesture.kind === 'pinch' && pointers.size === 2) {
      const now = spread();
      const scaled = zoomAbout(gesture.view, gesture.mid, clampScale(gesture.view.scale * now.distance / gesture.distance));
      apply(scaled.scale === 1 ? scaled : { ...scaled, x: scaled.x + now.mid.x - gesture.mid.x, y: scaled.y + now.mid.y - gesture.mid.y });
    } else if (gesture.kind === 'press') {
      const dx = point.x - gesture.start.x;
      const dy = point.y - gesture.start.y;
      if (!gesture.moved && Math.hypot(dx, dy) < CLICK_SLOP) return;
      gesture.moved = true;
      if (gesture.view.scale > 1) {
        root.classList.add('dragging');
        apply({ ...gesture.view, x: gesture.view.x + dx, y: gesture.view.y + dy });
      }
    }
  });

  const release = event => {
    if (!pointers.delete(event.pointerId)) return;
    const done = gesture;
    if (pointers.size === 0) gesture = null;
    else if (pointers.size === 1) gesture = { kind: 'press', start: [...pointers.values()][0], view, moved: true, onSheet: true };
    root.classList.remove('dragging');
    if (event.type !== 'pointerup' || !done || done.kind !== 'press') return;
    if (done.moved) {
      // At its fit size the sheet cannot be dragged; a finger moved sideways across it turns it.
      if (done.type === 'touch' && done.view.scale === 1 && view.scale === 1) {
        const end = fromCentre(event);
        const delta = swipeStep(end.x - done.start.x, end.y - done.start.y);
        if (delta) onSwipe?.(delta);
      }
      return;
    }
    // A click or tap.
    if (!done.onSheet) { if (view.scale === 1) hide(); return; }
    const now = performance.now();
    if (done.type === 'touch' && now - lastToggle < DOUBLE_TAP) return; // a double tap counts once
    lastToggle = now;
    toggleZoom(done.start);
  };
  viewEl.addEventListener('pointerup', release);
  viewEl.addEventListener('pointercancel', release);

  // Keyboard: Enter or Space on the sheet zooms about its centre. (Pointer clicks are handled above.)
  zoomButton.addEventListener('click', event => {
    if (event.detail === 0) toggleZoom({ x: view.x, y: view.y });
  });

  // Ctrl + wheel (which is also what a trackpad pinch sends) zooms; a plain wheel pans when zoomed.
  viewEl.addEventListener('wheel', event => {
    event.preventDefault();
    if (event.ctrlKey || event.metaKey) {
      apply(zoomAbout(view, fromCentre(event), view.scale * Math.exp(-event.deltaY * 0.01)));
    } else if (view.scale > 1) {
      apply({ ...view, x: view.x - event.deltaX, y: view.y - event.deltaY });
    }
  }, { passive: false });

  closeButton.addEventListener('click', () => hide());
  addEventListener('resize', () => { if (open) apply(view); });

  return {
    get isOpen() { return open; },
    open: show,
    close: hide,
    /**
     * What is shown changed while the lightbox is open: another project or language, or, with
     * `turned`, another sheet of the same project. Zoom goes back to the fit size.
     */
    async refresh({ turned = false } = {}) {
      if (!open) return;
      const mine = run;
      apply({ x: 0, y: 0, scale: 1 }, { animate: turned });
      art.getAnimations().forEach(a => a.cancel());
      if (turned) {
        // There is one sheet here, not a stack: the old one fades out, the new one in (--t-2 in all).
        const total = token('--t-2');
        await art.animate([{ opacity: 1 }, { opacity: 0 }], { duration: total * 0.4, easing: 'linear', fill: 'forwards' }).finished.catch(() => {});
        if (!open || mine !== run) return;
        draw(art);
        art.getAnimations().forEach(a => a.cancel());
        art.animate([{ opacity: 0 }, { opacity: 1 }], { duration: total * 0.6, easing: 'linear' });
        return;
      }
      draw(art);
      if (!reducedMotion()) art.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 240, easing: EASE.out });
    },
    /** There is no sheet in that direction: the sheet nudges that way and comes back (§7.5). */
    bump(direction) {
      if (!open || reducedMotion()) return;
      paper.getAnimations().forEach(a => a.cancel());
      paper.animate([{ translate: '0 0' }, { translate: `${4 * direction}px 0`, offset: .4 }, { translate: '0 0' }],
        { duration: 260, easing: EASE.out });
    },
  };
}
