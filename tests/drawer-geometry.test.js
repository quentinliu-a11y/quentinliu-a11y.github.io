import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DRAWER, pitchFor, layoutDrawer, drawerCss } from '../assets/js/lib/drawer-geometry.js';

const near = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) <= eps, `${a} ≠ ${b}`);

test('five folders reproduce the accepted preview: tops at 155 + 106 × i, +100 in front of the opening', () => {
  // assets/drawer/README.md: "每层图片框顶部为 155 + 106 × i + (p < a 时加 100)"
  for (let selected = 0; selected < 5; selected++) {
    const { folders, pitch } = layoutDrawer(5, selected);
    assert.equal(pitch, 106);
    assert.equal(folders.length, 5);
    folders.forEach((f, i) => {
      assert.equal(f.index, i);
      assert.equal(f.top, 155 + 106 * i + (i > selected ? 100 : 0), `selected ${selected}, folder ${i}`);
      assert.equal(f.kind, i < selected ? 'back' : i === selected ? 'selected' : 'front');
    });
  }
});

test('exactly one folder is red in every state, and the opening is right in front of it', () => {
  for (const count of [1, 2, 3, 5, 7, 9]) {
    for (let selected = 0; selected < count; selected++) {
      const { folders, pitch } = layoutDrawer(count, selected);
      assert.equal(folders.filter(f => f.kind === 'selected').length, 1);
      for (let i = 1; i < count; i++) {
        const step = folders[i].top - folders[i - 1].top;
        near(step, i === selected + 1 ? pitch + DRAWER.gap : pitch);
      }
    }
  }
});

test('folders behind the opening never move; only the group in front of it shifts', () => {
  const base = layoutDrawer(5, 4).folders.map(f => f.top); // nothing shifted
  for (let selected = 0; selected < 5; selected++) {
    layoutDrawer(5, selected).folders.forEach((f, i) => {
      assert.equal(f.top - base[i], i > selected ? DRAWER.gap : 0);
    });
  }
});

test('the row spacing follows the number of projects and never exceeds the preview spacing', () => {
  assert.equal(pitchFor(5), 106);
  assert.equal(pitchFor(1), 106);
  assert.equal(pitchFor(3), 106, 'fewer folders keep the spacing and leave room at the handle end');
  near(pitchFor(6), 424 / 5);
  near(pitchFor(9), 53);
  assert.ok(pitchFor(12) < pitchFor(9));
});

test('with more folders the last one still ends up where the fifth one was', () => {
  for (const count of [5, 6, 8, 11]) {
    const { folders } = layoutDrawer(count, count - 1);
    near(folders.at(-1).top, DRAWER.lastTop);
    const shifted = layoutDrawer(count, 0).folders;
    near(shifted.at(-1).top, DRAWER.lastTop + DRAWER.gap);
  }
});

test('rows: one per folder, as tall as the spacing, centred between this tab and the next', () => {
  const { rows, folders, pitch } = layoutDrawer(5, 2);
  assert.equal(rows.length, 5);
  rows.forEach((row, i) => {
    assert.equal(row.height, pitch);
    assert.equal(row.center, folders[i].top + DRAWER.tabTop + pitch / 2);
    assert.equal(row.shifted, i > 2);
  });
});

test('rows of neighbouring folders never overlap', () => {
  for (const count of [2, 5, 8]) {
    for (let selected = 0; selected < count; selected++) {
      const { rows } = layoutDrawer(count, selected);
      for (let i = 1; i < count; i++) {
        assert.ok(rows[i].center - rows[i - 1].center >= rows[i].height - 1e-9);
      }
    }
  }
});

test('layoutDrawer rejects selections outside the list', () => {
  assert.throws(() => layoutDrawer(5, 5));
  assert.throws(() => layoutDrawer(5, -1));
  assert.throws(() => layoutDrawer(0, 0));
  assert.throws(() => layoutDrawer(5, 1.5));
});

test('an empty drawer has no folders and no rows', () => {
  assert.deepEqual(layoutDrawer(0, null), { pitch: 106, folders: [], rows: [] });
});

test('drawerCss: the picture frame is placed so the visible drawer fills its box', () => {
  const css = drawerCss(5, 0);
  const visibleW = DRAWER.body.right - DRAWER.body.left;
  const visibleH = DRAWER.body.bottom - DRAWER.body.top;
  near(css.aspect, visibleW / visibleH);
  near(css.frame.widthPct, 100 * DRAWER.frame.width / visibleW);
  near(css.frame.leftPct, -100 * DRAWER.body.left / visibleW);
  near(css.frame.topPct, -100 * DRAWER.body.top / visibleH);
  // 6 : 7 picture
  near(DRAWER.frame.width / DRAWER.frame.height, 6 / 7);
  // the folders are cut off where the front panel begins (preview: inset 0 0 39.04%)
  near(css.insideBottomPct, 39.04, 0.01);
});

test('drawerCss: folder boxes match the preview (72.76 % wide, 13.57 % from the left, 24.31cqw tall)', () => {
  const css = drawerCss(5, 2);
  near(css.folder.widthPct, 72.76, 0.01);
  near(css.folder.leftPct, 13.57, 0.01);
  near(css.folder.heightPct, 100 * 282 / DRAWER.frame.height, 0.05);
  css.folders.forEach((f, i) => {
    // translateY is a percentage of the folder's own height
    near(f.translatePct, 100 * (155 + 106 * i + (i > 2 ? 100 : 0)) / DRAWER.folder.height);
  });
});

test('drawerCss: row centres are percentages of the visible drawer height', () => {
  const css = drawerCss(5, 1);
  const visibleH = DRAWER.body.bottom - DRAWER.body.top;
  css.rows.forEach((row, i) => {
    const center = 155 + 106 * i + DRAWER.tabTop + 53; // unshifted centre
    near(row.centerPct, 100 * (center - DRAWER.body.top) / visibleH);
    near(row.heightPct, 100 * 106 / visibleH);
    near(row.shiftPct, i > 1 ? 100 * DRAWER.gap / 106 : 0); // percentage of the row's own height
  });
});

test('drawerCss: every row lies inside the visible drawer, above the front panel', () => {
  for (const count of [1, 3, 5, 8]) {
    for (let selected = 0; selected < count; selected++) {
      for (const row of drawerCss(count, selected).rows) {
        const center = row.centerPct + row.shiftPct * row.heightPct / 100;
        assert.ok(center - row.heightPct / 2 > 0, 'row starts below the back wall');
        const panelTop = 100 * (DRAWER.insideBottom - DRAWER.body.top) / (DRAWER.body.bottom - DRAWER.body.top);
        assert.ok(center < panelTop, 'row centre is above the front panel');
      }
    }
  }
});
