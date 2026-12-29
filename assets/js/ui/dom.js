// Small DOM helpers shared by the UI modules.

export const $ = (selector, root = document) => root.querySelector(selector);
export const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

/** Create an element: h('a', { class: 'x', href: '#' }, 'text', childNode) */
export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [name, value] of Object.entries(attrs)) {
    if (value === false || value == null) continue;
    el.setAttribute(name, value === true ? '' : value);
  }
  el.append(...children.filter(child => child != null));
  return el;
}

const SVG_NS = 'http://www.w3.org/2000/svg';
const ICONS = {
  // name: [size, stroke width, path]; a width of 0 is a filled shape
  external: [14, 1.5, 'M4 10l6-6M5 4h5v5'],
  right: [16, 1.5, 'M3 8h10M9 4l4 4-4 4'],
  play: [16, 0, 'M4 2.6v10.8a.6.6 0 0 0 .92.5l8.4-5.4a.6.6 0 0 0 0-1L4.92 2.1a.6.6 0 0 0-.92.5z'],
  download: [14, 1.5, 'M7 2v7.5M3.5 6.5 7 10l3.5-3.5M2.5 12h9'],
  refresh: [14, 1.5, 'M11.5 7A4.5 4.5 0 1 1 10 3.65M10.2 1.5v2.4H7.8'],
};

/** A decorative icon, hidden from assistive technology. */
export function icon(name) {
  const [size, width, path] = ICONS[name];
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', `0 0 ${size} ${size}`);
  if (width) {
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', width);
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
  } else {
    svg.setAttribute('fill', 'currentColor');
  }
  svg.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS(SVG_NS, 'path');
  p.setAttribute('d', path);
  svg.append(p);
  return svg;
}

const reducedQuery = matchMedia('(prefers-reduced-motion: reduce)');
export const reducedMotion = () => reducedQuery.matches;

export const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

/** The value of a CSS time token such as --t-3, in milliseconds. */
export function token(name) {
  const raw = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return raw.endsWith('ms') ? parseFloat(raw) : parseFloat(raw) * 1000;
}

export const EASE = {
  out: 'cubic-bezier(.22, 1, .36, 1)',
  in: 'cubic-bezier(.55, 0, .9, .4)',
};

/**
 * Animate opacity and transform to `to` (missing properties end at their resting value),
 * replacing whatever script-driven animation was running. Starts from `from`, or, when that is
 * left out, from wherever the element is at this instant, so an interrupted animation carries on
 * smoothly. Resolves true when it ran to the end, false when something else took over.
 */
export function animateTo(el, to, options, from) {
  const now = getComputedStyle(el);
  const start = from ?? { opacity: now.opacity, transform: now.transform };
  release(el);
  const animation = el.animate([start, { opacity: 1, transform: 'none', ...to }], { fill: 'both', ...options });
  return animation.finished.then(() => true, () => false);
}

/** Drop finished script-driven animations so the element is back under plain CSS. */
export function release(el) {
  for (const running of el.getAnimations()) {
    if (!(running instanceof CSSAnimation)) running.cancel();
  }
}

/**
 * Keep the page behind an open layer from scrolling (§7.7). Returns the function that lets it
 * scroll again. Several layers may hold the page at once; it is free when the last lets go.
 */
let holds = 0;
export function lockScroll() {
  const root = document.documentElement;
  if (holds++ === 0) {
    // Where the page has a scrollbar that takes room, keep that room: otherwise everything
    // moves sideways by its width, and a sheet flying back would land beside its place.
    const bar = innerWidth - root.clientWidth;
    root.style.setProperty('--bar', `${bar}px`);
    root.classList.toggle('gutter', bar > 0);
    root.classList.add('locked');
  }
  let held = true;
  return () => {
    if (!held) return;
    held = false;
    if (--holds > 0) return;
    root.classList.remove('locked', 'gutter');
    root.style.removeProperty('--bar');
  };
}

/** Keep Tab inside `container` while it is open. Returns a function that stops doing so. */
export function trapFocus(container) {
  const focusable = () => $$('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])', container)
    .filter(el => el.getClientRects().length > 0);
  const onKey = event => {
    if (event.key !== 'Tab') return;
    const items = focusable();
    if (items.length === 0) { event.preventDefault(); return; }
    const first = items[0];
    const last = items.at(-1);
    const inside = container.contains(document.activeElement);
    if (event.shiftKey && (!inside || document.activeElement === first)) {
      event.preventDefault(); last.focus();
    } else if (!event.shiftKey && (!inside || document.activeElement === last)) {
      event.preventDefault(); first.focus();
    }
  };
  document.addEventListener('keydown', onKey, true);
  return () => document.removeEventListener('keydown', onKey, true);
}
