// Lightbox maths. A "view" is { x, y, scale }: the sheet sits centred in the viewport at its
// fit size (set in site.css: .lb-paper), then is scaled about its centre and moved by (x, y).
// Points are measured from the centre of the viewport.

export const MIN_SCALE = 1;
export const MAX_SCALE = 4;
export const MARGIN_X = 16; // total: 8 px left and right
export const MARGIN_Y = 48; // total: 24 px above and below

export function clampScale(scale) {
  return Math.min(MAX_SCALE, Math.max(MIN_SCALE, scale));
}

/** Change the scale so that the sheet point under `point` stays under it. */
export function zoomAbout(view, point, nextScale) {
  const scale = clampScale(nextScale);
  if (scale === MIN_SCALE) return { x: 0, y: 0, scale };
  const k = scale / view.scale;
  return { x: point.x - (point.x - view.x) * k, y: point.y - (point.y - view.y) * k, scale };
}

/** Keep the sheet in reach: centred while it fits, otherwise its edges stop at the margins. */
export function clampPan(view, sheet, viewport) {
  const limit = (size, available) => Math.max(0, (size * view.scale - available) / 2);
  const lx = limit(sheet.width, viewport.width - MARGIN_X);
  const ly = limit(sheet.height, viewport.height - MARGIN_Y);
  const clamp = (v, l) => (l === 0 ? 0 : Math.min(l, Math.max(-l, v)));
  return { x: clamp(view.x, lx), y: clamp(view.y, ly), scale: view.scale };
}

/**
 * The transform (about the centre of `to`) that makes an element laid out at `to`
 * appear exactly at `from`. Both are { left, top, width, height }.
 */
export function flipFrom(from, to) {
  return {
    dx: (from.left + from.width / 2) - (to.left + to.width / 2),
    dy: (from.top + from.height / 2) - (to.top + to.height / 2),
    scale: from.width / to.width,
  };
}
