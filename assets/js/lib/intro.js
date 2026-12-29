// The opening: timings from the visual spec (§8.1) and the geometry of HELLO's flight.
// Times are milliseconds from the moment the fonts (or images) are ready.

export const INTRO = {
  total: 2450,
  fontWait: 600, // start anyway if the fonts are not ready by then
  hello: {
    fadeIn: { start: 0, end: 400 },
    fadeOut: { start: 1200, end: 2000 },
    move: { start: 1200, end: 2300 },
  },
  lang: { start: 1500, end: 2100 },
  name: { start: 1750, end: 2300 },
  // the question, the first tile, the second tile
  rise: [{ start: 1500, end: 2200 }, { start: 1650, end: 2350 }, { start: 1750, end: 2450 }],
  riseBy: 12,
  ease: {
    out: 'cubic-bezier(.22, 1, .36, 1)',
    inOut: 'cubic-bezier(.65, 0, .35, 1)',
    helloOut: 'cubic-bezier(.4, 0, .9, .6)',
  },
};

/** With "reduce motion": HELLO appears, holds, then cross-fades with the page. Nothing moves. */
export const INTRO_REDUCED = {
  total: 1000,
  hold: { start: 0, end: 700 },
  cross: { start: 700, end: 1000 },
};

/**
 * Height of the capital letters in a brand slot, in px.
 *  - text: font size × the font's cap-height ratio;
 *  - image of HELLO: the image is cropped to the capitals, so the box height is the cap height;
 *  - image of the name: `capRatio` = cap height ÷ image height, measured when exporting.
 */
export function capHeight(slot, { fontSize, boxHeight }) {
  if (slot.kind === 'image') return boxHeight * (slot.capRatio ?? 1);
  return fontSize * slot.capRatio;
}

/**
 * How HELLO has to move so that it lands on the name: left edges together, vertical centres
 * together, capitals the same height. Assumes `transform-origin: 0 50%`.
 */
export function helloFlight({ hello, name, helloCap, nameCap }) {
  return {
    dx: name.left - hello.left,
    dy: (name.top + name.height / 2) - (hello.top + hello.height / 2),
    scale: nameCap / helloCap,
  };
}
