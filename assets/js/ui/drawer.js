// The drawer picture: one fixed photograph of the empty drawer with a stack of folder layers
// on top. The photograph never moves; only folders do. Positions come from
// lib/drawer-geometry.js, the pictures from tools/build_drawer_assets.py.

import { drawerCss } from '../lib/drawer-geometry.js';
import { h, reducedMotion, EASE } from './dom.js';

const BASE = new URL('../../img/drawer/', import.meta.url).href;
const srcset = (name, widths) => widths.map(w => `${BASE}${name}-${w}.webp ${w}w`).join(', ');
const EMPTY_WIDTHS = [400, 800, 1160];
const FOLDER_WIDTHS = [280, 560, 840];
const KINDS = ['back', 'front', 'selected'];
const pct = value => `${value.toFixed(4)}%`;

function picture(name, widths, sizes, className) {
  return h('img', {
    class: className, alt: '', draggable: 'false', decoding: 'async',
    srcset: srcset(name, widths), sizes, src: `${BASE}${name}-${widths[1]}.webp`,
  });
}

export class Drawer {
  /** @param {number} count  number of folders; 0 gives the empty drawer */
  constructor(count = 0) {
    this.count = -1;
    this.selected = null;
    this.inside = h('div', { class: 'drawer-inside' });
    this.frame = h('div', { class: 'drawer-frame' },
      // The picture is at most 384 CSS px wide (see the tool for how the sizes were chosen).
      picture('empty', EMPTY_WIDTHS, '384px', 'drawer-base'), this.inside);
    this.el = h('div', { class: 'drawer', 'aria-hidden': 'true' }, this.frame);
    this.folders = [];
    this.setCount(count);
  }

  setCount(count) {
    if (count === this.count) return;
    this.count = count;
    const css = drawerCss(count, count ? Math.min(this.selected ?? 0, count - 1) : null);
    const set = (name, value) => this.el.style.setProperty(name, value);
    set('--aspect', css.aspect.toFixed(5));
    set('--frame-left', pct(css.frame.leftPct));
    set('--frame-top', pct(css.frame.topPct));
    set('--frame-w', pct(css.frame.widthPct));
    set('--inside-bottom', pct(css.insideBottomPct));
    set('--folder-left', pct(css.folder.leftPct));
    set('--folder-w', pct(css.folder.widthPct));
    set('--folder-aspect', css.folder.aspect.toFixed(5));
    set('--back-h', pct(css.folder.backHeightPct));
    set('--front-h', pct(css.folder.frontHeightPct));
    set('--selected-left', pct(css.folder.selectedLeftPct));
    set('--selected-w', pct(css.folder.selectedWidthPct));

    this.folders = Array.from({ length: count }, () => {
      // Every folder carries all three pictures, so changing colour never waits for a download.
      const lift = h('div', { class: 'folder-lift' },
        ...KINDS.map(kind => picture(kind, FOLDER_WIDTHS, '280px', `k k-${kind}`)));
      return h('div', { class: 'folder' }, lift);
    });
    this.inside.replaceChildren(...this.folders);
    if (count) this.select(Math.min(this.selected ?? 0, count - 1), { animate: false });
  }

  /** Make folder `index` the red one. Folders in front of it move towards the handle. */
  select(index, { animate = true } = {}) {
    this.selected = index;
    if (!animate) this.el.classList.add('still');
    for (const f of drawerCss(this.count, index).folders) {
      const el = this.folders[f.index];
      el.dataset.kind = f.kind;
      el.style.setProperty('--ty', pct(f.translatePct));
    }
    if (!animate) {
      void this.el.offsetWidth; // apply without transitions, then allow them again
      this.el.classList.remove('still');
    }
  }

  /** The red folder nudges against the end of the drawer: −1 towards the back, 1 towards the handle. */
  bump(direction) {
    if (reducedMotion() || this.selected == null) return;
    const lift = this.folders[this.selected].firstElementChild;
    lift.getAnimations().forEach(a => a.cancel());
    lift.animate([{ translate: '0 0' }, { translate: `0 ${4 * direction}px`, offset: .4 }, { translate: '0 0' }],
      { duration: 260, easing: EASE.out });
  }

  /** Lift the folder under the pointer a little, or none (null). */
  hover(index) {
    this.folders.forEach((el, i) => el.classList.toggle('hover', i === index));
  }
}
