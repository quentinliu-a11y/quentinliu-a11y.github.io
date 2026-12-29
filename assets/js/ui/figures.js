// Mounting figures.
//
// THE FIGURE INTERFACE
//
// A figure is a module assets/js/figures/<name>.js, named by `figure: '<name>'` in the project
// manifest. Its default export draws the A3 sheet of that project:
//
//     export default function render({ lang, project, uid, detail }) { … return node; }
//
//   lang     'zh' | 'en' | 'de'. The function is called again whenever the language changes,
//            so text inside the figure follows the site language.
//   project  the manifest entry (id, year, title, …).
//   uid      a string unique to this call. The same figure is on the page and in the lightbox
//            at the same time, so ids inside the node (gradients, clip paths, aria references)
//            must be prefixed with it.
//   detail   'page' for the sheet on the page, 'zoom' for the enlarged sheet, which can be
//            magnified to 4×: the place to switch to larger bitmaps. May be ignored.
//   returns  one DOM node: an <svg> (recommended: viewBox="0 0 297 420", i.e. millimetres) or
//            an HTML element. It is stretched to fill a box that is always exactly 297 : 420.
//            That box is a size container, so HTML figures can size everything in cqw/cqh
//            (1cqw = 2.97 mm) and scale with the sheet. An <img> works too.
//
// A module may also export what the figure shows, in words, for people who cannot see it
// (docs/design/figure-spec.md §14). The node itself is hidden from screen readers.
//
//     export function describe({ lang, project }) { … return 'One or two sentences.'; }
//
// The five project figures are generated: tools/sync-figures.mjs writes one module per project
// from the layout data, and all of them are drawn by ui/figure.js.
//
// A figure that is laid out at one fixed size and scaled as a whole (the way
// docs/design/figure-spec.md §12 describes) reads the custom property --sheet-width: the width
// of the box in CSS px, as a plain number, kept up to date when the box changes size.
//
//     .fig { width: 1188px; height: 1680px; transform-origin: 0 0;
//            transform: scale(calc(var(--sheet-width) / 1188)); }
//
// The returned node itself is stretched to the box, so such a figure returns a wrapper with the
// fixed-size element inside. Zooming in the lightbox is a transform on an ancestor and does not
// change --sheet-width.
//
// Rules a figure must keep:
//   - Paint nothing outside the box and bring no page background, border or shadow: the white
//     sheet and its shadow are drawn by the page.
//   - No fixed pixel sizes. The sheet is shown from about 280 px wide up to 4× its lightbox
//     size, and is scaled with a CSS transform while zooming.
//   - No work at import time that needs the page (`document`, `window`): tools and tests import
//     the modules in Node. Everything happens inside render().
//   - No pointer or keyboard handling: the sheet is covered by the button that opens the
//     lightbox, and in the lightbox by the zoom surface.
//
// The stage and the lightbox only ever see "a node that fills a 297 : 420 box"; they never
// assume a bitmap.

import { figurePath } from '../lib/projects.js';
import blank from '../figures/blank.js';

const BLANK = { default: blank };
const loaded = new Map(); // figure name → Promise<module>
let serial = 0;

// --sheet-width on every mount (see above). The other sheets of a project are laid out the same
// way (ui/leaves.js) and use it too.
const setWidth = (mount, width) => mount.style.setProperty('--sheet-width', String(Math.round(width * 100) / 100));
const watched = new WeakSet();
const watcher = typeof ResizeObserver === 'function'
  ? new ResizeObserver(entries => { for (const entry of entries) setWidth(entry.target, entry.contentRect.width); })
  : null;
export function watchWidth(mount) {
  if (watched.has(mount)) return; // the observer keeps it current, to the fraction of a pixel
  setWidth(mount, mount.clientWidth); // now, so that the first frame is already right
  if (!watcher) return;
  watched.add(mount);
  watcher.observe(mount);
}

function load(project) {
  if (!project.figure) return Promise.resolve(BLANK);
  if (!loaded.has(project.figure)) {
    const url = new URL(`../${figurePath(project.figure)}`, import.meta.url).href;
    loaded.set(project.figure, import(url).catch(error => {
      console.error(`Figure "${project.figure}" could not be loaded`, error);
      return BLANK;
    }));
  }
  return loaded.get(project.figure);
}

/** Start fetching a project's figure so that switching to it does not wait. */
export function preloadFigure(project) {
  load(project);
}

/**
 * Draw `project`'s figure for `lang` into `mount`, replacing what was there.
 * Each call gets a fresh node, so the same figure can be on the page and in the lightbox at once.
 * If another figure is requested for the same mount before this one has loaded, this one is dropped.
 *
 * @param {object} [o]
 * @param {'page'|'zoom'} [o.detail]   see the interface above
 * @param {HTMLElement} [o.describe]   element that receives the description of the figure
 */
export async function mountFigure(mount, project, lang, { detail = 'page', describe = null } = {}) {
  const request = ++serial;
  mount.dataset.request = request;
  watchWidth(mount);
  const module = await load(project);
  if (mount.dataset.request !== String(request)) return;
  let node;
  let words = '';
  try {
    node = module.default({ lang, project, uid: `fig${request}`, detail });
    words = module.describe?.({ lang, project }) ?? '';
  } catch (error) {
    console.error(`Figure "${project.figure}" failed to draw`, error);
    node = blank();
  }
  mount.replaceChildren(node);
  if (describe) describe.textContent = words;
}
