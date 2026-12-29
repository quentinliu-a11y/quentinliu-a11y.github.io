import { test } from 'node:test';
import assert from 'node:assert/strict';
import { INTRO, INTRO_REDUCED, helloFlight, capHeight } from '../assets/js/lib/intro.js';
import { zoomAbout, clampPan, clampScale, flipFrom } from '../assets/js/lib/zoom.js';
import { swipeStep, SWIPE_DISTANCE, SWIPE_RATIO } from '../assets/js/lib/gesture.js';

const near = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) <= eps, `${a} ≠ ${b}`);

/* ---------- opening ---------- */

test('the opening timeline matches the spec (§8.1)', () => {
  assert.equal(INTRO.total, 2450);
  assert.deepEqual(INTRO.hello.fadeIn, { start: 0, end: 400 });
  assert.deepEqual(INTRO.hello.fadeOut, { start: 1200, end: 2000 });
  assert.deepEqual(INTRO.hello.move, { start: 1200, end: 2300 });
  assert.deepEqual(INTRO.lang, { start: 1500, end: 2100 });
  assert.deepEqual(INTRO.name, { start: 1750, end: 2300 });
  assert.deepEqual(INTRO.rise, [{ start: 1500, end: 2200 }, { start: 1650, end: 2350 }, { start: 1750, end: 2450 }]);
  assert.equal(INTRO.riseBy, 12);
  assert.equal(INTRO.fontWait, 600);
});

test('HELLO is fully transparent before it lands, and the name is already appearing', () => {
  assert.ok(INTRO.hello.fadeOut.end < INTRO.hello.move.end);
  assert.ok(INTRO.name.start < INTRO.hello.fadeOut.end);
  assert.equal(INTRO.hello.fadeOut.end - INTRO.name.start, 250);
});

test('with reduced motion the opening takes one second and nothing moves', () => {
  assert.equal(INTRO_REDUCED.total, 1000);
  assert.deepEqual(INTRO_REDUCED.hold, { start: 0, end: 700 });
  assert.deepEqual(INTRO_REDUCED.cross, { start: 700, end: 1000 });
});

test('capHeight: text slots use the font ratio, image slots use the measured value', () => {
  near(capHeight({ kind: 'text', capRatio: 0.727 }, { fontSize: 168, boxHeight: 124 }), 168 * 0.727);
  near(capHeight({ kind: 'text', capRatio: 0.63 }, { fontSize: 30, boxHeight: 32 }), 18.9);
  // an image of HELLO is cropped to the capitals, so its box height is the cap height
  near(capHeight({ kind: 'image', width: 500, height: 100 }, { fontSize: 16, boxHeight: 124 }), 124);
  // the name image keeps ascenders and descenders; its cap height is given as a share of the image height
  near(capHeight({ kind: 'image', width: 137, height: 32, capRatio: 19 / 32 }, { fontSize: 16, boxHeight: 32 }), 19);
});

test('helloFlight: lands left-aligned with the name, centred on it, capitals at the same height', () => {
  const hello = { left: 400, top: 388, width: 640, height: 124 };
  const name = { left: 40, top: 28, width: 137, height: 32 };
  const flight = helloFlight({ hello, name, helloCap: 122.1, nameCap: 18.9 });
  near(flight.scale, 18.9 / 122.1);
  near(flight.dx, 40 - 400);
  near(flight.dy, (28 + 16) - (388 + 62));
  // with transform-origin 0 50 % the left-centre point is what gets moved
  const landedLeft = hello.left + flight.dx;
  const landedCentre = hello.top + hello.height / 2 + flight.dy;
  near(landedLeft, 40);
  near(landedCentre, 44);
});

test('helloFlight at 1440 and 390 wide gives the ratios quoted in the spec', () => {
  const at = (helloSize, nameSize) => helloFlight({
    hello: { left: 0, top: 0, width: 1, height: 1 }, name: { left: 0, top: 0, width: 1, height: 1 },
    helloCap: helloSize * 0.727, nameCap: nameSize * 0.63,
  }).scale;
  near(at(168, 30), 0.155, 0.001);
  near(at(64, 26), 0.352, 0.001);
});

/* ---------- lightbox ---------- */

test('clampScale keeps the zoom between 1 and 4', () => {
  assert.equal(clampScale(0.4), 1);
  assert.equal(clampScale(2.5), 2.5);
  assert.equal(clampScale(9), 4);
});

test('zoomAbout keeps the point under the cursor in place', () => {
  const view = { x: 0, y: 0, scale: 1 };
  const point = { x: 120, y: -200 }; // relative to the centre of the viewport
  const next = zoomAbout(view, point, 2);
  assert.equal(next.scale, 2);
  // the sheet point that was under the cursor before …
  const local = { x: (point.x - view.x) / view.scale, y: (point.y - view.y) / view.scale };
  // … is still under it afterwards
  near(local.x * next.scale + next.x, point.x);
  near(local.y * next.scale + next.y, point.y);
  const again = zoomAbout(next, { x: -50, y: 30 }, 3.5);
  near(((-50 - next.x) / next.scale) * again.scale + again.x, -50);
});

test('zoomAbout respects the scale limits', () => {
  assert.equal(zoomAbout({ x: 0, y: 0, scale: 3 }, { x: 0, y: 0 }, 10).scale, 4);
  assert.deepEqual(zoomAbout({ x: 30, y: 40, scale: 2 }, { x: 10, y: 10 }, 0.2), { x: 0, y: 0, scale: 1 }, 'back at fit size the sheet is centred');
});

test('clampPan: a sheet smaller than the viewport stays centred; a larger one cannot be dragged off', () => {
  const viewport = { width: 1440, height: 900 };
  const sheet = { width: 852 * 297 / 420, height: 852 }; // the A3 sheet at its fit size here: 602 × 852
  assert.deepEqual(clampPan({ x: 300, y: -80, scale: 1 }, sheet, viewport), { x: 0, y: 0, scale: 1 });
  const zoomed = clampPan({ x: 5000, y: -5000, scale: 2 }, sheet, viewport);
  // 2 × 602 = 1205 < 1440 − 16: still narrower than the viewport, so centred horizontally
  assert.equal(zoomed.x, 0);
  // 2 × 852 = 1704 tall: may travel until its top edge reaches the top margin
  near(zoomed.y, -(1704 - (900 - 48)) / 2);
  const inside = clampPan({ x: 0, y: 100, scale: 2 }, sheet, viewport);
  assert.equal(inside.y, 100);
});

test('flipFrom: the transform that makes the lightbox sheet sit exactly on the page sheet', () => {
  const from = { left: 373, top: 88, width: 504, height: 713 };
  const to = { left: 419, top: 24, width: 602, height: 852 };
  const f = flipFrom(from, to);
  near(f.scale, 504 / 602);
  // transform-origin is the centre of the target
  near(f.dx, (373 + 252) - (419 + 301));
  near(f.dy, (88 + 356.5) - (24 + 426));
});

/* ---------- swipe ---------- */

test('swipeStep: a clear sideways swipe turns the sheet, anything else does nothing', () => {
  assert.equal(swipeStep(-80, 10), 1, 'swipe left: next sheet');
  assert.equal(swipeStep(80, -10), -1, 'swipe right: previous sheet');
  assert.equal(swipeStep(-48, 0), 0, 'must exceed 48 px');
  assert.equal(swipeStep(-49, 0), 1);
  assert.equal(swipeStep(-60, 70), 0, 'mostly vertical is a scroll');
  assert.equal(swipeStep(0, 0), 0);
});

test('swipeStep: sideways has to be more than one and a half times the way up or down', () => {
  assert.equal(swipeStep(-90, 60), 0, 'exactly 1.5 times is not enough');
  assert.equal(swipeStep(-91, 60), 1);
  assert.equal(swipeStep(91, -60), -1);
  assert.equal(swipeStep(-70, 60), 0, 'a diagonal is not a swipe');
  assert.equal(swipeStep(-300, 199), 1);
  assert.equal(swipeStep(-300, 200), 0);
  assert.equal(SWIPE_DISTANCE, 48);
  assert.equal(SWIPE_RATIO, 1.5);
  assert.equal(swipeStep(-30, 0, { distance: 20 }), 1, 'the two limits can be set');
  assert.equal(swipeStep(-100, 90, { ratio: 1 }), 1);
});
