// Turning the layout data of an A3 figure into markup. No browser needed: everything here is
// strings and numbers, so it is tested in Node (tests/figure-build.test.js).
//
// The canvas is 297 × 420 units (1 unit = 1 mm on the A3 sheet). Shapes are drawn in one <svg>
// in canvas units; text is HTML laid over it at a fixed 4 px per unit (docs/design/figure-spec.md
// §12), and the whole sheet is scaled to whatever size it is shown at.
//
// The data of each figure is generated from docs/design/figures/layout/*.json by
// tools/sync-figures.mjs; its shape is described there.

export const UNIT = 4;                      // px per canvas unit in the fixed layout
export const CANVAS = [297, 420];
/** Type sizes of the spec, §5: level → [font size, line height] in canvas units. */
export const LEVELS = { 1: [9, 11], 2: [6.75, 8.5], 3: [5.6, 7], 4: [4.5, 6] };
export const INK = '#111111';
export const INK2 = '#3c3c43';
export const INK3 = '#6e6e73';
export const SURFACE = '#f5f5f7';
export const RED = '#d2161e';
export const PLACEHOLDER = { fill: '#d9d9de', stroke: '#9a9aa2' };
export const HTML_LANG = { zh: 'zh-CN', en: 'en', de: 'de' };

const n = value => String(+value.toFixed(3));      // canvas units
const px = value => `${+(value * UNIT).toFixed(2)}px`;
const esc = value => String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
/** The text of an item in one language: texts that are the same everywhere are stored once. */
export const textIn = (text, lang) => (typeof text === 'string' ? text : text?.[lang] ?? '');

/* Continuous-curvature corner (figure-spec.md §4): three cubic curves per corner. */
const K = { a: 1.528665, b: 1.08849296, c: 0.86840694, d: 0.63149379, e: 0.07491139, f: 0.37282383, g: 0.16905956 };

/**
 * Rounded rectangle with continuous-curvature corners.
 * `r` is the apparent radius: one number, or [top-left, top-right, bottom-right, bottom-left].
 */
export function squirclePath(x, y, w, h, r) {
  const limit = Math.min(w, h) / 3.06;
  const radii = (Array.isArray(r) ? r : [r, r, r, r]).map(v => Math.min(v, limit));
  const [tl, tr, br, bl] = radii.map(v => Object.fromEntries(Object.entries(K).map(([key, k]) => [key, k * v])));
  const X = x + w;
  const Y = y + h;
  return [
    `M${n(x + tl.a)} ${n(y)}`, `H${n(X - tr.a)}`,
    `C${n(X - tr.b)} ${n(y)} ${n(X - tr.c)} ${n(y)} ${n(X - tr.d)} ${n(y + tr.e)}`,
    `C${n(X - tr.f)} ${n(y + tr.g)} ${n(X - tr.g)} ${n(y + tr.f)} ${n(X - tr.e)} ${n(y + tr.d)}`,
    `C${n(X)} ${n(y + tr.c)} ${n(X)} ${n(y + tr.b)} ${n(X)} ${n(y + tr.a)}`, `V${n(Y - br.a)}`,
    `C${n(X)} ${n(Y - br.b)} ${n(X)} ${n(Y - br.c)} ${n(X - br.e)} ${n(Y - br.d)}`,
    `C${n(X - br.g)} ${n(Y - br.f)} ${n(X - br.f)} ${n(Y - br.g)} ${n(X - br.d)} ${n(Y - br.e)}`,
    `C${n(X - br.c)} ${n(Y)} ${n(X - br.b)} ${n(Y)} ${n(X - br.a)} ${n(Y)}`, `H${n(x + bl.a)}`,
    `C${n(x + bl.b)} ${n(Y)} ${n(x + bl.c)} ${n(Y)} ${n(x + bl.d)} ${n(Y - bl.e)}`,
    `C${n(x + bl.f)} ${n(Y - bl.g)} ${n(x + bl.g)} ${n(Y - bl.f)} ${n(x + bl.e)} ${n(Y - bl.d)}`,
    `C${n(x)} ${n(Y - bl.c)} ${n(x)} ${n(Y - bl.b)} ${n(x)} ${n(Y - bl.a)}`, `V${n(y + tl.a)}`,
    `C${n(x)} ${n(y + tl.b)} ${n(x)} ${n(y + tl.c)} ${n(x + tl.e)} ${n(y + tl.d)}`,
    `C${n(x + tl.g)} ${n(y + tl.f)} ${n(x + tl.f)} ${n(y + tl.g)} ${n(x + tl.d)} ${n(y + tl.e)}`,
    `C${n(x + tl.c)} ${n(y)} ${n(x + tl.b)} ${n(y)} ${n(x + tl.a)} ${n(y)}Z`,
  ].join('');
}

/* Stage tags (§4): 8 high, as wide as their text needs. */
export const TAG = { height: 8, radii: [4, 0, 3, 0], width: 40, pad: 4 };
/** Width of a stage tag whose text ends at `textRight`, for a stage whose left edge is `x`. */
export const tagWidth = (textRight, x) => Math.ceil((textRight - x + TAG.pad) * 2) / 2;
export const tagPath = (x, y, width = TAG.width) => squirclePath(x, y, width, TAG.height, TAG.radii);

/* Lines (§8): [colour, width, dashes, head length, head width]. */
const LINES = {
  sig: [INK, 0.6, '', 2.6, 2.2],
  fb: [INK3, 0.45, '1.6 1.2', 2.2, 1.8],
  dim: [INK3, 0.35, '', 0, 0],
};
const FLOW = { shaft: 1.2, headHalf: 2.7, headLength: 3.4, stroke: 0.45 };
const BEND = 2;

/** One arrow or line: { style: 'flow' | 'sig' | 'fb' | 'dim', points, red?, both?, nohead? }. */
export function arrowMarkup(arrow) {
  const P = arrow.points;
  const last = P.length - 1;
  if (arrow.style === 'flow') { // a hollow block arrow from the first point to the last
    const [x1, y1] = P[0];
    const [x2, y2] = P[last];
    const length = Math.hypot(x2 - x1, y2 - y1);
    const angle = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI;
    const { shaft: s, headHalf: hw, headLength: hl } = FLOW;
    const d = `M0 ${n(-s)}H${n(length - hl)}V${n(-hw)}L${n(length)} 0L${n(length - hl)} ${n(hw)}V${n(s)}H0Z`;
    return `<path d="${d}" transform="translate(${n(x1)} ${n(y1)}) rotate(${n(angle)})" fill="#fff" stroke="${INK2}" stroke-width="${FLOW.stroke}" stroke-linejoin="round"/>`;
  }
  const [ink, width, dash, hl, hw] = LINES[arrow.style];
  const colour = arrow.red && arrow.style === 'sig' ? RED : ink;
  const pts = P.map(p => p.slice());
  const head = (tip, from) => {
    const a = Math.atan2(tip[1] - from[1], tip[0] - from[0]);
    const c = Math.cos(a);
    const s = Math.sin(a);
    const bx = tip[0] - hl * c;
    const by = tip[1] - hl * s;
    return `<path d="M${n(tip[0])} ${n(tip[1])}L${n(bx - hw / 2 * s)} ${n(by + hw / 2 * c)}L${n(bx + hw / 2 * s)} ${n(by - hw / 2 * c)}Z" fill="${colour}"/>`;
  };
  // The line stops a little inside the head, so that its round end does not show at the tip.
  const cut = (i, j) => {
    const a = Math.atan2(pts[i][1] - pts[j][1], pts[i][0] - pts[j][0]);
    pts[i] = [pts[i][0] - hl * 0.85 * Math.cos(a), pts[i][1] - hl * 0.85 * Math.sin(a)];
  };
  let heads = '';
  if (hl && !arrow.nohead) { heads += head(P[last], P[last - 1]); cut(last, last - 1); }
  if (hl && arrow.both) { heads += head(P[0], P[1]); cut(0, 1); }
  let d = `M${n(pts[0][0])} ${n(pts[0][1])}`;
  for (let i = 1; i <= last; i++) {
    if (i === last) { d += `L${n(pts[i][0])} ${n(pts[i][1])}`; continue; }
    const [bx, by] = pts[i - 1];
    const [cx, cy] = pts[i];
    const [ax, ay] = pts[i + 1];
    const r = Math.min(BEND, Math.hypot(cx - bx, cy - by) / 2, Math.hypot(ax - cx, ay - cy) / 2);
    const a1 = Math.atan2(cy - by, cx - bx);
    const a2 = Math.atan2(ay - cy, ax - cx);
    d += `L${n(cx - r * Math.cos(a1))} ${n(cy - r * Math.sin(a1))}Q${n(cx)} ${n(cy)} ${n(cx + r * Math.cos(a2))} ${n(cy + r * Math.sin(a2))}`;
  }
  return `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${width}"${dash ? ` stroke-dasharray="${dash}"` : ''} stroke-linecap="round" stroke-linejoin="round"/>${heads}`;
}

/* The mark in front of a chip's text says which sensor a value comes from. */
const GLYPHS = {
  tri: fill => `<path d="M0 -1.55L1.6 1.2H-1.6Z" fill="${fill}"/>`,
  dot: fill => `<circle r="1.4" fill="${fill}"/>`,
  sqr: fill => `<rect x="-1.25" y="-1.25" width="2.5" height="2.5" fill="${fill}"/>`,
};
const glyphMarkup = (kind, fill) => `<svg class="fig-g" viewBox="-2 -2 4 4" aria-hidden="true">${GLYPHS[kind](fill)}</svg>`;

/* Legend (§8): a short arrow of each kind in front of its name, on the footer line. */
const LEGEND = { gap: 11, length: 9, y: 404.5 };

function filters(uid, tints) {
  return `<defs>`
    + `<filter id="${uid}-sh" x="-10%" y="-15%" width="120%" height="140%"><feDropShadow dx="0" dy="0.45" stdDeviation="0.8" flood-color="#111" flood-opacity="0.14"/></filter>`
    + `<filter id="${uid}-glow" x="-60%" y="-60%" width="220%" height="220%"><feDropShadow dx="0" dy="0" stdDeviation="1.1" flood-color="${RED}" flood-opacity="0.5"/></filter>`
    + `<filter id="${uid}-halo" x="-60%" y="-60%" width="220%" height="220%"><feDropShadow dx="0" dy="0" stdDeviation="1.2" flood-color="${tints.t3}" flood-opacity="0.9"/></filter>`
    + `</defs>`;
}

/**
 * Markup of one figure in one language.
 *
 * @param {object} data    figure data (see tools/sync-figures.mjs)
 * @param {'zh'|'en'|'de'} lang
 * @param {object} o
 * @param {string} o.uid     prefix for ids inside the svg
 * @param {object} [o.assets]  illustration id → address, or [quick, sharp] addresses. An
 *                             illustration that is not listed is drawn as a labelled grey block.
 * @returns {{ svg: string, html: string }}  the drawing, and the text boxes that go on top of it
 */
export function buildFigure(data, lang, { uid, assets = {} } = {}) {
  const { tints } = data;
  let back = '';
  let middle = '';
  let front = '';
  let html = '';

  const tagged = new Set(data.texts.filter(t => t.tag).map(t => t.tag));
  for (const c of data.containers) {
    if (c.level === 'panel') {
      back += `<path d="${squirclePath(c.x, c.y, c.w, c.h, 5)}" fill="${SURFACE}"/>`
        + `<path d="${squirclePath(c.x, c.y, c.w, 11, [5, 5, 0, 0])}" fill="${tints.t2}"/>`;
    } else if (c.level === 'stage') {
      back += `<path d="${squirclePath(c.x, c.y, c.w, c.h, 4)}" fill="${tints.t1}"/>`;
      if (tagged.has(c.id)) {
        back += `<path data-tag="${esc(c.id)}" data-x="${n(c.x)}" data-y="${n(c.y)}" d="${tagPath(c.x, c.y)}" fill="${tints.t2}"/>`;
        if (c.number) back += `<circle cx="${n(c.x + 5.5)}" cy="${n(c.y + 4)}" r="2.75" fill="#fff"/>`;
      }
    } else if (c.level === 'card') {
      back += `<path d="${squirclePath(c.x, c.y, c.w, c.h, 3)}" fill="#fff" filter="url(#${uid}-sh)"${c.key ? ` stroke="${RED}" stroke-width="0.8"` : ''}/>`;
    }
  }

  for (const s of data.shapes) {
    if (s.type === 'block') {
      middle += `<path d="${squirclePath(s.x, s.y, s.w, s.h, 2)}" fill="#fff" stroke="${s.key ? RED : INK}" stroke-width="${s.key ? 0.8 : 0.5}"${s.key ? ` filter="url(#${uid}-glow)"` : ''}/>`;
    } else if (s.type === 'chip') {
      const tinted = s.fill === 'tint';
      middle += `<rect x="${n(s.x)}" y="${n(s.y)}" width="${n(s.w)}" height="${n(s.h)}" rx="${n(Math.min(s.h / 2, 3.25))}" fill="${tinted ? tints.t2 : '#fff'}" stroke="${tinted ? 'none' : tints.t3}" stroke-width="0.35"/>`;
    }
  }
  for (const d of data.drawings) {
    const svg = d.svg.replace(/url\(#(sh|glow|halo)\)/g, `url(#${uid}-$1)`);
    middle += `<g transform="translate(${n(d.x)} ${n(d.y)})">${svg}</g>`;
  }

  for (const a of data.arrows) front += arrowMarkup(a);
  const box = (o, extra = '') => `style="left:${px(o.x)};top:${px(o.y)};width:${px(o.w)};height:${px(o.h)}${extra}"`;
  for (const a of data.assets) {
    const found = assets[a.id];
    const place = `x="${n(a.x)}" y="${n(a.y)}" width="${n(a.w)}" height="${n(a.h)}"`;
    if (found) {
      for (const href of [].concat(found)) front += `<image href="${esc(href)}" ${place} preserveAspectRatio="xMidYMid meet"/>`;
    } else {
      front += `<rect ${place} rx="2" fill="${PLACEHOLDER.fill}" stroke="${PLACEHOLDER.stroke}" stroke-width="0.35" stroke-dasharray="1.5 1"/>`;
      html += `<div class="fig-t l4 w6 al-c c-ink3" data-id="${esc(a.id)}-ph" ${box(a, `;font-size:${px(Math.min(LEVELS[4][0], a.w / 3.4))}`)}><span>${esc(a.id)}</span></div>`;
    }
  }

  for (const t of data.texts) {
    if (t.legend) {
      const x = t.x - LEGEND.gap;
      front += arrowMarkup({ style: t.legend, points: [[x, LEGEND.y], [x + LEGEND.length, LEGEND.y]] });
    }
    const mark = t.glyph ? glyphMarkup(t.glyph, tints.t4) : '';
    html += `<div class="fig-t l${t.level} w${t.weight / 100} al-${t.align} c-${t.color}" data-id="${esc(t.id)}"${t.tag ? ` data-tag="${esc(t.tag)}"` : ''} ${box(t)}><span>${mark}${esc(textIn(t.text, lang))}</span></div>`;
  }

  const svg = `<svg viewBox="0 0 ${CANVAS[0]} ${CANVAS[1]}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${filters(uid, tints)}${back}${middle}${front}</svg>`;
  return { svg, html };
}

/**
 * The description of a figure for people who cannot see it (figure-spec.md §14):
 * one sentence about the project, then the headings of the three panels.
 */
export function describeFigure(data, lang, intro = '') {
  const lead = String(intro || (lang === 'zh' ? data.brief : '') || '').trim();
  const stop = lang === 'zh' ? '。' : '.';
  const titles = data.texts.filter(t => t.panel).map(t => textIn(t.text, lang).replace(/\s*\n\s*/g, ' ').trim()).filter(Boolean)
    .map(title => (/[.。!?！？]$/.test(title) ? title : title + stop));
  return [lead, ...titles].filter(Boolean).join(lang === 'zh' ? '' : ' ');
}
