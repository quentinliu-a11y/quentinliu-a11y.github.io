// The drawer as a bottom sheet (§7.8): opened from the handle on phones and touch tablets.

import { $, lockScroll, reducedMotion, trapFocus } from './dom.js';

const DISMISS_DISTANCE = 80; // drag the sheet down further than this to close it
const DRAG_SLOP = 6;

export function createSheet() {
  const layer = $('.sheet-layer');
  const sheet = $('.sheet', layer);
  const scroller = $('.sheet-scroll', layer);
  const scrim = $('.scrim', layer);
  const bar = $('.bar');

  let open = false;
  let untrap = null;
  let unlock = null;
  let closeTimer = 0;

  layer.hidden = false; // from here on CSS decides (visibility), so the slide can be animated

  function show() {
    if (open) return;
    open = true;
    clearTimeout(closeTimer);
    layer.classList.add('open');
    // If everything fits, the whole sheet can be dragged; if the list has to scroll,
    // only the grab handle and the picture can (CSS), and the list scrolls natively.
    sheet.style.touchAction = scroller.scrollHeight > scroller.clientHeight ? '' : 'none';
    bar.setAttribute('aria-expanded', 'true');
    unlock = lockScroll();
    untrap = trapFocus(sheet);
    ($('.row[aria-current]', sheet) ?? sheet).focus({ preventScroll: true });
  }

  function hide({ restoreFocus = true } = {}) {
    if (!open) return;
    open = false;
    clearTimeout(closeTimer);
    layer.classList.remove('open');
    sheet.style.translate = '';
    bar.setAttribute('aria-expanded', 'false');
    unlock?.();
    unlock = null;
    untrap?.();
    untrap = null;
    if (restoreFocus) bar.focus({ preventScroll: true });
  }

  bar.addEventListener('click', show);
  scrim.addEventListener('click', () => hide());

  /* Drag down to close. The list may need to scroll on short screens, so a drag only starts
     when the sheet is scrolled to its top, and only downwards. */
  let drag = null;
  sheet.addEventListener('pointerdown', event => {
    if (!open || event.button > 0 || scroller.scrollTop > 0) { drag = null; return; }
    drag = { id: event.pointerId, y: event.clientY, active: false };
  });
  sheet.addEventListener('pointermove', event => {
    if (!drag || drag.id !== event.pointerId) return;
    const dy = event.clientY - drag.y;
    if (!drag.active) {
      if (dy < DRAG_SLOP) return;
      drag.active = true;
      try { sheet.setPointerCapture(event.pointerId); } catch { /* pointer already gone */ }
      sheet.classList.add('dragging');
    }
    sheet.style.translate = `-50% ${Math.max(0, dy)}px`;
  });
  const endDrag = event => {
    if (!drag || drag.id !== event.pointerId) return;
    const { active } = drag;
    const dy = event.clientY - drag.y;
    drag = null;
    if (!active) return;
    sheet.classList.remove('dragging');
    // A drag is not a tap: keep the click that follows from choosing a row.
    sheet.addEventListener('click', swallow, { capture: true, once: true });
    setTimeout(() => sheet.removeEventListener('click', swallow, true), 300);
    if (event.type === 'pointerup' && dy > DISMISS_DISTANCE) hide();
    else sheet.style.translate = '';
  };
  const swallow = event => { event.stopPropagation(); event.preventDefault(); };
  sheet.addEventListener('pointerup', endDrag);
  sheet.addEventListener('pointercancel', endDrag);

  return {
    get isOpen() { return open; },
    open: show,
    close: hide,
    /** Close a moment after a choice, so the visitor sees the red folder arrive first. */
    closeSoon() {
      clearTimeout(closeTimer);
      closeTimer = setTimeout(() => hide(), reducedMotion() ? 0 : 340);
    },
  };
}
