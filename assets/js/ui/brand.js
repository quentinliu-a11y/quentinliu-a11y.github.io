// Fills a lettering slot with what content/brand.js says: live text, or an image.

import { BRAND } from '../content/brand.js';
import { h } from './dom.js';

export { BRAND };

/** `slot` keeps its box (height set in CSS); only what is inside changes. */
export function renderBrandSlot(slot, config) {
  if (config.kind === 'image') {
    // Decorative for assistive technology: the link around the name carries the accessible name.
    slot.replaceChildren(h('img', {
      src: new URL(`../../../${config.src}`, import.meta.url).href,
      srcset: config.srcset?.split(',').map(part => {
        const [url, density] = part.trim().split(/\s+/);
        return `${new URL(`../../../${url}`, import.meta.url).href} ${density}`;
      }).join(', '),
      width: config.width, height: config.height, alt: '', draggable: 'false',
    }));
  } else {
    slot.textContent = config.text;
  }
}
