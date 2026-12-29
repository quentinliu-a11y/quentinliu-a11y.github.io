import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SHEETS, SHEET_NAME, MAX_EDGES, sheetsOf, sheetIndex, edgesAt, edgePlan, keepsSideArrows } from '../assets/js/lib/sheets.js';
import { PAGE_NAMES } from '../assets/js/lib/route.js';
import { STRINGS } from '../assets/js/content/strings.js';
import { NOTES } from '../assets/js/content/notes.js';
import { VIDEOS } from '../assets/js/content/videos.js';
import { PROJECTS } from '../assets/js/content/projects.js';
import { LANGS, translate } from '../assets/js/lib/i18n.js';

const note = { flaw: { zh: '一', en: 'a', de: 'a' }, fix: { zh: '二', en: 'b', de: 'b' } };
const clip = { file: 'x', seconds: 3, caption: { zh: '一', en: 'a', de: 'a' } };

/* ---------- which sheets a project has ---------- */

test('every project has the figure; notes and videos add a sheet each, always in the same order', () => {
  assert.deepEqual(sheetsOf('a', {}, {}), ['figure']);
  assert.deepEqual(sheetsOf('a', { a: [note] }, {}), ['figure', 'notes']);
  assert.deepEqual(sheetsOf('a', {}, { a: [clip] }), ['figure', 'demos']);
  assert.deepEqual(sheetsOf('a', { a: [note] }, { a: [clip] }), ['figure', 'notes', 'demos']);
});

test('an empty list, a list of another project, or no data at all adds no sheet', () => {
  assert.deepEqual(sheetsOf('a', { a: [] }, { a: [] }), ['figure']);
  assert.deepEqual(sheetsOf('a', { b: [note] }, { b: [clip] }), ['figure']);
  assert.deepEqual(sheetsOf('a', null, undefined), ['figure']);
  assert.deepEqual(sheetsOf('a', { a: 'notes' }, { a: {} }), ['figure'], 'only lists count');
});

test('the site as it is: three sheets for the unicycle, two for every other project', () => {
  for (const project of PROJECTS) {
    assert.deepEqual(sheetsOf(project.id, NOTES, VIDEOS), project.id === 'unicycle' ? ['figure', 'notes', 'demos'] : ['figure', 'notes'], project.id);
  }
});

test('the sheets after the first are the names the address knows, in the same order', () => {
  assert.deepEqual(SHEETS, ['figure', ...PAGE_NAMES]);
});

test('every sheet has a name in every language', () => {
  assert.deepEqual(Object.keys(SHEET_NAME), SHEETS);
  for (const sheet of SHEETS) {
    for (const lang of LANGS) assert.ok(translate(STRINGS, SHEET_NAME[sheet], lang).length > 0, `${sheet} ${lang}`);
  }
});

test('sheetIndex: a name the project has no sheet for is the first sheet', () => {
  const sheets = ['figure', 'notes'];
  assert.equal(sheetIndex(sheets, 'figure'), 0);
  assert.equal(sheetIndex(sheets, 'notes'), 1);
  assert.equal(sheetIndex(sheets, 'demos'), 0);
  assert.equal(sheetIndex(sheets, null), 0);
  assert.equal(sheetIndex(sheets, undefined), 0);
});

/* ---------- edges at rest ---------- */

test('on the first sheet only later sheets show an edge, on the last only earlier ones', () => {
  assert.deepEqual(edgesAt(0, 3), { before: 0, after: 2 });
  assert.deepEqual(edgesAt(1, 3), { before: 1, after: 1 });
  assert.deepEqual(edgesAt(2, 3), { before: 2, after: 0 });
  assert.deepEqual(edgesAt(0, 2), { before: 0, after: 1 });
  assert.deepEqual(edgesAt(1, 2), { before: 1, after: 0 });
  assert.deepEqual(edgesAt(0, 1), { before: 0, after: 0 }, 'a single sheet has no edges');
});

test('never more than two edges on a side, however thick the stack', () => {
  assert.equal(MAX_EDGES, 2);
  assert.deepEqual(edgesAt(0, 9), { before: 0, after: 2 });
  assert.deepEqual(edgesAt(4, 9), { before: 2, after: 2 });
  assert.deepEqual(edgesAt(8, 9), { before: 2, after: 0 });
});

/* ---------- edges during a turn ---------- */

const sorted = plan => [...plan].sort((a, b) => a.k - b.k);

test('nothing moves when the sheet stays', () => {
  assert.deepEqual(edgePlan(1, 1, 3), []);
});

test('first to second of three: the far edge comes nearer, a new edge appears on the other side', () => {
  assert.deepEqual(sorted(edgePlan(0, 1, 3)), [
    { k: -1, move: 'appear' },
    { k: 1, move: 'slide', from: 2 },
  ]);
});

test('second to third of three: the edge that was there moves back a place, a new one appears in front of it', () => {
  assert.deepEqual(sorted(edgePlan(1, 2, 3)), [
    { k: -2, move: 'slide', from: -1 },
    { k: -1, move: 'appear' },
  ]);
});

test('first to second of two: one edge leaves the right, one appears on the left', () => {
  assert.deepEqual(edgePlan(0, 1, 2), [{ k: -1, move: 'appear' }]);
});

test('straight from the first sheet to the third: both edges on the left are new', () => {
  assert.deepEqual(sorted(edgePlan(0, 2, 3)), [
    { k: -2, move: 'appear' },
    { k: -1, move: 'appear' },
  ]);
});

test('back from the third to the second: the sheet put back becomes the edge, the far edge comes nearer, the near one was the sheet coming back', () => {
  assert.deepEqual(sorted(edgePlan(2, 1, 3)), [
    { k: -2, move: 'leave', at: -1 },
    { k: -1, move: 'slide', from: -2 },
    { k: 1, move: 'wait' },
  ]);
});

test('back from the second to the first of three: the old edge moves away a place', () => {
  assert.deepEqual(sorted(edgePlan(1, 0, 3)), [
    { k: -1, move: 'leave', at: -1 },
    { k: 1, move: 'wait' },
    { k: 2, move: 'slide', from: 1 },
  ]);
});

test('back from the second to the first of two', () => {
  assert.deepEqual(sorted(edgePlan(1, 0, 2)), [
    { k: -1, move: 'leave', at: -1 },
    { k: 1, move: 'wait' },
  ]);
});

test('straight back from the third sheet to the first: the second edge was not there before', () => {
  assert.deepEqual(sorted(edgePlan(2, 0, 3)), [
    { k: -1, move: 'leave', at: -1 },
    { k: 1, move: 'wait' },
    { k: 2, move: 'appear' },
  ]);
});

test('in a thick stack edges only ever move between places that exist', () => {
  for (let count = 1; count <= 7; count++) {
    for (let from = 0; from < count; from++) {
      for (let to = 0; to < count; to++) {
        const was = edgesAt(from, count);
        const now = edgesAt(to, count);
        const plan = edgePlan(from, to, count);
        const label = `${from} → ${to} of ${count}`;
        assert.equal(new Set(plan.map(step => step.k)).size, plan.length, `${label}: an edge is used once`);
        for (const step of plan) {
          assert.ok(Number.isInteger(step.k) && step.k !== 0 && Math.abs(step.k) <= MAX_EDGES, `${label}: edge ${step.k}`);
          const side = step.k < 0 ? 'before' : 'after';
          if (step.move === 'leave') {
            assert.ok(Math.abs(step.k) > now[side], `${label}: only a spare edge is borrowed`);
            assert.ok(Math.abs(step.at) <= was[side], `${label}: it stands in for an edge that was there`);
            continue;
          }
          assert.ok(Math.abs(step.k) <= now[side], `${label}: edge ${step.k} is there afterwards`);
          if (step.move === 'slide') {
            assert.equal(Math.sign(step.from), Math.sign(step.k), `${label}: an edge stays on its side`);
            assert.ok(Math.abs(step.from) <= was[side], `${label}: it comes from a place that was taken`);
            assert.notEqual(step.from, step.k, label);
          }
        }
      }
    }
  }
});

/* ---------- when ← and → are not ours ---------- */

const el = (tag, extra = {}) => ({ tag, role: null, editable: false, ...extra });

test('links and plain buttons do not use ← and →: the sheet turns', () => {
  assert.equal(keepsSideArrows([el('a'), el('li'), el('ol'), el('nav')]), false);
  assert.equal(keepsSideArrows([el('button'), el('div'), el('section'), el('main')]), false);
  assert.equal(keepsSideArrows([el('h1')]), false);
  assert.equal(keepsSideArrows([]), false, 'nothing has the focus');
  assert.equal(keepsSideArrows(undefined), false);
});

test('a video or audio player keeps them, and so does anything inside one', () => {
  assert.equal(keepsSideArrows([el('video'), el('div')]), true);
  assert.equal(keepsSideArrows([el('audio')]), true);
  assert.equal(keepsSideArrows([el('button'), el('div'), el('video')]), true);
  assert.equal(keepsSideArrows([el('VIDEO')]), true, 'whatever the case of the tag name');
});

test('form controls and editable text keep them', () => {
  for (const tag of ['input', 'textarea', 'select']) assert.equal(keepsSideArrows([el(tag), el('form')]), true, tag);
  assert.equal(keepsSideArrows([el('div', { editable: true })]), true);
  assert.equal(keepsSideArrows([el('span'), el('p', { editable: true })]), true, 'inside editable text');
  assert.equal(keepsSideArrows([el('div', { editable: 'true' })]), false, 'only a real true counts');
});

test('controls that are moved with the arrow keys keep them, by their role', () => {
  for (const role of ['slider', 'spinbutton', 'radio', 'tab', 'menuitem', 'option']) {
    assert.equal(keepsSideArrows([el('div', { role })]), true, role);
  }
  assert.equal(keepsSideArrows([el('div', { role: ' Slider ' })]), true);
  assert.equal(keepsSideArrows([el('div', { role: 'button' })]), false);
  assert.equal(keepsSideArrows([el('div', { role: 'dialog' })]), false);
  // The role counts on the focused element itself: a button inside a tab list is still a button.
  assert.equal(keepsSideArrows([el('button'), el('div', { role: 'tab' })]), false);
});

/* ---------- the words that go with the stack ---------- */

test('the six strings of the stack exist in all three languages', () => {
  for (const key of ['a11y.sheets', 'sheet.figure', 'a11y.nextSheet', 'a11y.prevSheet', 'a11y.sheetStatus', 'a11y.zoomNotes']) {
    for (const lang of LANGS) assert.ok(typeof STRINGS[key]?.[lang] === 'string' && STRINGS[key][lang].trim() !== '', `${key} ${lang}`);
  }
});

test('the labels name the sheet they lead to', () => {
  const name = translate(STRINGS, SHEET_NAME.notes, 'de');
  assert.equal(translate(STRINGS, 'a11y.nextSheet', 'de', { name }), 'Nächstes Blatt: Schwächen und Verbesserungen');
  assert.equal(translate(STRINGS, 'a11y.prevSheet', 'de', { name: translate(STRINGS, SHEET_NAME.figure, 'de') }), 'Vorheriges Blatt: Schaubild');
  assert.equal(translate(STRINGS, 'a11y.sheetStatus', 'de', { n: 2, m: 3, name }), 'Blatt 2 von 3: Schwächen und Verbesserungen');
  assert.equal(STRINGS['a11y.sheets'].zh, '项目资料');
  assert.equal(translate(STRINGS, 'a11y.prevSheet', 'zh', { name: translate(STRINGS, SHEET_NAME.figure, 'zh') }), '上一页：示意图');
  assert.equal(translate(STRINGS, 'a11y.sheetStatus', 'en', { n: 3, m: 3, name: translate(STRINGS, SHEET_NAME.demos, 'en') }), 'Page 3 of 3: Demo videos');
  assert.equal(translate(STRINGS, 'a11y.sheetStatus', 'zh', { n: 2, m: 3, name: translate(STRINGS, SHEET_NAME.notes, 'zh') }), '第 2 页，共 3 页：不足与改进');
});

test('the label of the button that enlarges the second sheet quotes that sheet\'s name', () => {
  for (const lang of LANGS) {
    assert.ok(STRINGS['a11y.zoomNotes'][lang].includes(STRINGS['notes.heading'][lang]), lang);
  }
});

test('the two column heads are the two words of the heading', () => {
  for (const lang of LANGS) {
    // (English writes the heading in sentence case: "Issues and fixes", but "Fixes" on its own.)
    const heading = STRINGS['notes.heading'][lang].toLowerCase();
    assert.ok(heading.startsWith(STRINGS['notes.col.flaw'][lang].toLowerCase()), `${lang}: starts with the first column head`);
    assert.ok(heading.endsWith(STRINGS['notes.col.fix'][lang].toLowerCase()), `${lang}: ends with the second`);
  }
});

/* ---------- the page ---------- */

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const css = readFileSync(new URL('../assets/css/site.css', import.meta.url), 'utf8');

test('index.html has one sheet per name, two edges on each side and both turn buttons', () => {
  for (const sheet of SHEETS) assert.equal(html.split(`class="leaf" data-leaf="${sheet}"`).length - 1, 1, sheet);
  for (const k of [-2, -1, 1, 2]) assert.equal(html.split(`data-k="${k}"`).length - 1, 1, `edge ${k}`);
  assert.equal(html.split('data-k=').length - 1, 2 * MAX_EDGES);
  assert.ok(html.includes('class="turn turn-prev"') && html.includes('class="turn turn-next"'));
});

test('only the first sheet is visible before the script has run, and edges are decoration', () => {
  assert.match(html, /class="leaf" data-leaf="notes" hidden/);
  assert.match(html, /class="leaf" data-leaf="demos" hidden/);
  assert.doesNotMatch(html, /class="leaf" data-leaf="figure" hidden/);
  assert.equal(html.split('class="edge ').length - 1, html.split(/class="edge [a-z]+" data-k="-?\d" aria-hidden="true" hidden/).length - 1);
});

test('there is no <video> in the page until a cover is pressed, and nothing is muted', () => {
  const markup = html.replace(/<!--[\s\S]*?-->/g, '');
  assert.doesNotMatch(markup, /<video/i);
  assert.doesNotMatch(markup, /\.mp4/i);
  const player = readFileSync(new URL('../assets/js/ui/player.js', import.meta.url), 'utf8');
  assert.doesNotMatch(player.replace(/\/\/.*$/gm, ''), /muted/, 'the files have no sound track; `muted` would show a speaker that looks usable');
  assert.match(player, /removeAttribute\('src'\)/, 'closing lets go of the file');
});

test('the four key caps are there, two for the folders and two for the sheets', () => {
  for (const [key, attribute] of [['up', 'data-step="-1"'], ['down', 'data-step="1"'], ['left', 'data-turn="-1"'], ['right', 'data-turn="1"']]) {
    assert.ok(html.includes(`data-key="${key}" ${attribute}`), key);
  }
});

test('the distances and shadows of the edges are custom properties of the stack', () => {
  for (const property of ['--sx', '--sy', '--shadow-edge', '--edge-line', '--turn-away']) {
    assert.ok(new RegExp(`\\.paper \\{[^}]*${property}:`).test(css), property);
  }
  assert.doesNotMatch(css, /\.sheet\b[^{]*\{[^}]*--sx/, 'the sheets of the stack are `.leaf`; `.sheet` is the bottom sheet of phones');
});
