// Touch gestures reduced to decisions.

export const SWIPE_DISTANCE = 48;
export const SWIPE_RATIO = 1.5;

/**
 * A swipe across the sheet (§7.6): +1 for "next sheet" (swipe left), −1 for "previous sheet"
 * (swipe right), 0 when the movement was too short or not clearly sideways: it has to go
 * further than `distance` and more than `ratio` times as far sideways as up or down.
 */
export function swipeStep(dx, dy, { distance = SWIPE_DISTANCE, ratio = SWIPE_RATIO } = {}) {
  if (Math.abs(dx) <= distance || Math.abs(dx) <= Math.abs(dy) * ratio) return 0;
  return dx < 0 ? 1 : -1;
}
