// The sheets in a project's folder, without the browser (visual spec §7.5, §7.6): which
// sheets a project has, how many edges show on either side of the one on top, what each edge
// does while a sheet is turned, and when the ← → keys belong to something else.

/** In this order, always. The first has no name in the address (lib/route.js). */
export const SHEETS = ['figure', 'notes', 'demos'];

/** The interface string that names each sheet. */
export const SHEET_NAME = { figure: 'sheet.figure', notes: 'notes.heading', demos: 'a11y.videos' };

/** However many sheets lie underneath, at most this many edges are drawn on a side. */
export const MAX_EDGES = 2;

/**
 * The sheets of a project: the figure, the notes when it has some, the videos when it has some.
 * @param {string} id
 * @param {Record<string, object[]>} notes    project id → notes
 * @param {Record<string, object[]>} videos   project id → videos
 */
export function sheetsOf(id, notes, videos) {
  const has = list => Array.isArray(list?.[id]) && list[id].length > 0;
  return SHEETS.filter(name => name === 'figure' || (name === 'notes' ? has(notes) : has(videos)));
}

/** Position of a named sheet among a project's sheets; an unknown or missing one is the first. */
export function sheetIndex(sheets, name) {
  const index = sheets.indexOf(name);
  return index < 0 ? 0 : index;
}

/** Edges showing while sheet `index` of `count` is on top: earlier sheets up and to the left, later ones down and to the right. */
export function edgesAt(index, count) {
  return { before: Math.min(Math.max(index, 0), MAX_EDGES), after: Math.min(Math.max(count - 1 - index, 0), MAX_EDGES) };
}

/**
 * What the edges do while the sheet on top changes from `from` to `to`. Edges are numbered by
 * where they end up: 1 and 2 are the first and second edge after the sheet on top, −1 and −2
 * those before it. Returned as a list of
 *
 *   { k, move: 'slide', from }   an edge that was at `from` moves to `k`
 *   { k, move: 'appear' }        an edge that was not there fades in, late
 *   { k, move: 'wait' }          hidden until the turn is over: the sheet that is being put
 *                                back lies there and becomes this edge
 *   { k, move: 'leave', at }     an edge that is no longer there fades out at `at` (drawn with
 *                                the spare edge `k`)
 *
 * An edge that is not listed is simply in place from the start: it was under something.
 */
export function edgePlan(from, to, count) {
  const before = edgesAt(from, count);
  const after = edgesAt(to, count);
  const plan = [];
  if (to === from) return plan;
  const by = Math.abs(to - from);
  if (to > from) {
    // Later sheets come one place nearer; the sheet that was on top joins the earlier ones.
    for (let k = 1; k <= after.after; k++) if (k + by <= before.after) plan.push({ k, move: 'slide', from: k + by });
    for (let k = 1; k <= after.before; k++) {
      const was = k - by;
      plan.push(was >= 1 && was <= before.before ? { k: -k, move: 'slide', from: -was } : { k: -k, move: 'appear' });
    }
  } else {
    // The sheet that was on top is put back as the first edge after; the others move away one place.
    for (let k = 1; k <= after.after; k++) {
      const was = k - by;
      if (k === 1) plan.push({ k, move: 'wait' });
      else if (was >= 1 && was <= before.after) plan.push({ k, move: 'slide', from: was });
      else plan.push({ k, move: 'appear' });
    }
    for (let k = 1; k <= after.before; k++) if (k + by <= before.before) plan.push({ k: -k, move: 'slide', from: -(k + by) });
    // The nearest earlier edge was the sheet that is coming back.
    if (before.before >= 1 && after.before < MAX_EDGES) plan.push({ k: -(after.before + 1), move: 'leave', at: -1 });
  }
  return plan;
}

const EDITABLE_TAGS = ['video', 'audio', 'input', 'textarea', 'select'];
const ARROW_ROLES = ['slider', 'spinbutton', 'radio', 'tab', 'menuitem', 'option'];

/**
 * Whether ← and → belong to the control that has the focus and must not turn the sheet (§7.5).
 * @param {{ tag: string, role?: string|null, editable?: boolean }[]} chain
 *        the focused element and its ancestors, nearest first
 */
export function keepsSideArrows(chain) {
  const [focused, ...ancestors] = chain ?? [];
  if (!focused) return false;
  if (ARROW_ROLES.includes(String(focused.role ?? '').trim().toLowerCase())) return true;
  // Inside a player, a form control or editable text counts too.
  return [focused, ...ancestors].some(el => EDITABLE_TAGS.includes(String(el.tag ?? '').toLowerCase()) || el.editable === true);
}
