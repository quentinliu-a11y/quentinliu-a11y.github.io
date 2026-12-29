// Where things sit in the drawer picture.
//
// All numbers are in the coordinate system of assets/drawer/states/empty.png at its
// nominal 1160 px width (the picture is shown at exactly 6 : 7). They come from
// assets/drawer/README.md and assets/drawer/preview.html, plus two measurements taken
// from the PNGs themselves (`body` and `tabTop`).

export const DRAWER = {
  frame: { width: 1160, height: 1160 * 7 / 6 },
  // Bounding box of the drawer itself (without its contact shadow) inside the picture.
  body: { left: 97, right: 1063, top: 133, bottom: 1176 },
  // Folders are cut off here, where the front panel begins (preview: inset 0 0 39.04 %).
  insideBottom: 1160 * 7 / 6 * (1 - 0.3904),
  folder: {
    left: 0.1357 * 1160, width: 0.7276 * 1160,        // white folders
    selectedLeft: 0.134 * 1160, selectedWidth: 0.731 * 1160, // the red one is a touch wider
    height: 0.2431 * 1160,                             // 24.31cqw
    frontHeight: 0.2355 * 1160,                        // folders in front of the opening lean forward
    whiteVisible: 0.6,                                 // white folders show their top 60 %
  },
  firstTop: 155,   // top of the rearmost folder box
  lastTop: 579,    // top of the frontmost folder box when nothing is shifted (155 + 4 × 106)
  maxPitch: 106,   // spacing of the accepted five-folder layout
  gap: 100,        // how far the folders in front of the red one move towards the handle
  tabTop: 25,      // the tab starts this far below the top of a folder box
};

/** Spacing between neighbouring folders for `count` folders. */
export function pitchFor(count) {
  if (count <= 1) return DRAWER.maxPitch;
  return Math.min(DRAWER.maxPitch, (DRAWER.lastTop - DRAWER.firstTop) / (count - 1));
}

/**
 * Folder `0` is the rearmost. Folders in front of the selected one move towards the handle,
 * which opens the gap a visitor would make with a finger.
 */
export function layoutDrawer(count, selected) {
  const pitch = pitchFor(count);
  if (count === 0 && selected == null) return { pitch, folders: [], rows: [] };
  if (!Number.isInteger(selected) || selected < 0 || selected >= count) {
    throw new RangeError(`selected must be 0…${count - 1}, got ${selected}`);
  }
  const folders = [];
  const rows = [];
  for (let index = 0; index < count; index++) {
    const shifted = index > selected;
    const top = DRAWER.firstTop + pitch * index + (shifted ? DRAWER.gap : 0);
    folders.push({ index, kind: index < selected ? 'back' : index === selected ? 'selected' : 'front', top });
    // A row runs from this folder's tab to the next folder's tab; names line up with its centre.
    rows.push({ index, center: top + DRAWER.tabTop + pitch / 2, height: pitch, shifted });
  }
  return { pitch, folders, rows };
}

/**
 * The same layout as percentages, ready for CSS.
 *  - the element that holds the picture is sized to the visible drawer (`aspect`);
 *  - `frame` places the full 6 : 7 picture relative to that element;
 *  - folder `translatePct` is relative to the folder's own height (CSS translate semantics);
 *  - row `centerPct`/`heightPct` are relative to the visible drawer height, row `shiftPct`
 *    to the row's own height.
 */
export function drawerCss(count, selected) {
  const { frame, body, folder } = DRAWER;
  const visibleW = body.right - body.left;
  const visibleH = body.bottom - body.top;
  const { pitch, folders, rows } = layoutDrawer(count, selected);
  return {
    aspect: visibleW / visibleH,
    frame: {
      widthPct: 100 * frame.width / visibleW,
      leftPct: -100 * body.left / visibleW,
      topPct: -100 * body.top / visibleH,
    },
    insideBottomPct: 100 * (1 - DRAWER.insideBottom / frame.height),
    folder: {
      // the folder box, relative to the picture
      leftPct: 100 * folder.left / frame.width,
      widthPct: 100 * folder.width / frame.width,
      heightPct: 100 * folder.height / frame.height,
      aspect: folder.width / folder.height,
      // the three pictures inside a folder box, relative to that box
      backHeightPct: 100 * folder.whiteVisible,
      frontHeightPct: 100 * folder.whiteVisible * folder.frontHeight / folder.height,
      selectedLeftPct: 100 * (folder.selectedLeft - folder.left) / folder.width,
      selectedWidthPct: 100 * folder.selectedWidth / folder.width,
    },
    folders: folders.map(f => ({ index: f.index, kind: f.kind, translatePct: 100 * f.top / folder.height })),
    rows: rows.map(r => ({
      index: r.index,
      centerPct: 100 * (r.center - (r.shifted ? DRAWER.gap : 0) - body.top) / visibleH,
      heightPct: 100 * pitch / visibleH,
      shiftPct: r.shifted ? 100 * DRAWER.gap / pitch : 0,
    })),
  };
}
