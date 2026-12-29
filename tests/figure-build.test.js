import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  UNIT, LEVELS, INK, RED, squirclePath, tagWidth, arrowMarkup, buildFigure, describeFigure,
} from '../assets/js/lib/figure-build.js';

const tints = { t1: '#e4f0ff', t2: '#c4dbfa', t3: '#80a7d9', t4: '#2e517d' };
const sample = () => ({
  id: 'sample', tints, brief: '一句话。',
  containers: [
    { id: 'P1', level: 'panel', x: 12, y: 43, w: 273, h: 80 },
    { id: 'S1', level: 'stage', x: 16.5, y: 58.5, w: 120, h: 60, number: 2 },
    { id: 'K', level: 'card', x: 150, y: 60, w: 30, h: 40, key: true },
  ],
  shapes: [
    { id: 'B1', type: 'block', x: 91, y: 70, w: 40, h: 16 },
    { id: 'C1', type: 'chip', x: 20, y: 90, w: 30, h: 6.5, glyph: 'tri' },
    { id: 'C2', type: 'chip', x: 60, y: 90, w: 30, h: 13, fill: 'tint' },
  ],
  texts: [
    { id: 'H1', x: 12, y: 12, w: 273, h: 11, level: 1, weight: 600, align: 'l', color: 'ink', text: { zh: '标题', en: 'Title <1>', de: 'Titel & mehr' } },
    { id: 'S1-t', tag: 'S1', x: 26.5, y: 58.5, w: 106, h: 8, level: 3, weight: 600, align: 'l', color: 'ink', text: { zh: '阶段', en: 'Stage', de: 'Stufe' } },
    { id: 'C1', glyph: 'tri', x: 22.5, y: 90, w: 25, h: 6.5, level: 4, weight: 500, align: 'c', color: 'ink', text: 'ax' },
    { id: 'P1-t', panel: true, x: 18, y: 43, w: 261, h: 11, level: 2, weight: 600, align: 'l', color: 'ink', text: { zh: '第一块', en: 'First panel', de: 'Erstes Feld' } },
    { id: 'P2-t', panel: true, x: 18, y: 129, w: 261, h: 11, level: 2, weight: 600, align: 'l', color: 'ink', text: { zh: '第二块？', en: 'Second panel?', de: 'Zweites Feld?' } },
    { id: 'F-flow', legend: 'flow', x: 23, y: 401.5, w: 24, h: 6, level: 4, weight: 400, align: 'l', color: 'ink3', text: { zh: '主流程', en: 'main flow', de: 'Hauptfluss' } },
    { id: 'F-sig', legend: 'sig', x: 63, y: 401.5, w: 30, h: 6, level: 4, weight: 400, align: 'l', color: 'ink3', text: { zh: '信号', en: 'signal', de: 'Signal' } },
  ],
  arrows: [{ style: 'sig', points: [[10, 10], [20, 10]], red: true }],
  drawings: [{ id: 'D1', x: 100, y: 200, svg: '<circle r="2" fill="#2e517d" filter="url(#halo)"/><path d="M0 0" filter="url(#glow)"/>' }],
  assets: [{ id: 'U-01', x: 16.5, y: 300, w: 50, h: 60 }, { id: 'U-02', x: 80, y: 300, w: 10, h: 10 }],
});

test('the sheet is laid out at four pixels to the canvas unit, with the four type sizes of the spec', () => {
  assert.equal(UNIT, 4);
  assert.deepEqual(LEVELS, { 1: [9, 11], 2: [6.75, 8.5], 3: [5.6, 7], 4: [4.5, 6] });
});

test('squirclePath draws the continuous-curvature corner of the visual spec', () => {
  const d = squirclePath(0, 0, 100, 50, 5);
  assert.ok(d.startsWith('M7.643 0H92.357C'), d);
  assert.ok(d.endsWith('Z'));
  assert.equal((d.match(/C/g) || []).length, 12, 'three curves per corner');
});

test('squirclePath limits the radius to the short side / 3.06 and takes one radius per corner', () => {
  assert.equal(squirclePath(0, 0, 100, 6, 5), squirclePath(0, 0, 100, 6, 6 / 3.06));
  const tag = squirclePath(10, 20, 40, 8, [4, 0, 3, 0]);
  assert.ok(tag.startsWith('M13.997 20H50'), tag); // the top-right corner is square: the path runs to the corner
});

test('tagWidth is the right end of the text plus 4, rounded up to a half', () => {
  assert.equal(tagWidth(40.1, 10), 34.5);
  assert.equal(tagWidth(40, 10), 34);
  assert.equal(tagWidth(40.5, 10), 34.5);
  assert.equal(tagWidth(40.51, 10), 35);
});

test('a main-flow arrow is a hollow block arrow of the spec dimensions', () => {
  const s = arrowMarkup({ style: 'flow', points: [[192.7, 88.5], [199.3, 88.5]] });
  assert.match(s, /d="M0 -1\.2H3\.2V-2\.7L6\.6 0L3\.2 2\.7V1\.2H0Z"/);
  assert.match(s, /transform="translate\(192\.7 88\.5\) rotate\(0\)"/);
  assert.match(s, /fill="#fff" stroke="#3c3c43" stroke-width="0\.45"/);
  assert.match(arrowMarkup({ style: 'flow', points: [[10, 10], [10, 16.6]] }), /rotate\(90\)/);
});

test('a signal arrow ends in a solid head and the line stops inside the head', () => {
  const s = arrowMarkup({ style: 'sig', points: [[10, 10], [20, 10]] });
  assert.match(s, /<path d="M10 10L17\.79 10" fill="none" stroke="#111111" stroke-width="0\.6"/);
  assert.match(s, /<path d="M20 10L17\.4 11\.1L17\.4 8\.9Z" fill="#111111"\/>/);
  assert.ok(!s.includes('stroke-dasharray'));
});

test('feedback arrows are dashed and lighter; red and double-headed variants exist', () => {
  const fb = arrowMarkup({ style: 'fb', points: [[0, 10], [0, 0]] });
  assert.match(fb, /stroke="#6e6e73" stroke-width="0\.45" stroke-dasharray="1\.6 1\.2"/);
  assert.match(fb, /M0 0L0\.9 2\.2L-0\.9 2\.2Z/);
  assert.match(arrowMarkup({ style: 'sig', points: [[0, 0], [9, 0]], red: true }), new RegExp(`stroke="${RED}"`));
  assert.equal((arrowMarkup({ style: 'sig', points: [[0, 0], [9, 0]], both: true }).match(/Z"/g) || []).length, 2);
  assert.ok(!arrowMarkup({ style: 'sig', points: [[0, 0], [9, 0]], nohead: true }).includes('Z"'));
});

test('bends in a line are rounded with radius 2', () => {
  const s = arrowMarkup({ style: 'sig', points: [[0, 0], [10, 0], [10, 10]] });
  assert.match(s, /M0 0L8 0Q10 0 10 2L10 7\.79/);
});

test('buildFigure writes one svg and one text layer in the requested language', () => {
  const { svg, html } = buildFigure(sample(), 'en', { uid: 'u1' });
  assert.ok(svg.startsWith('<svg viewBox="0 0 297 420"'));
  assert.match(svg, /aria-hidden="true"/);
  assert.ok(html.includes('Title &lt;1&gt;'), 'text is escaped');
  assert.ok(!html.includes('标题') && !html.includes('Titel'));
  assert.ok(buildFigure(sample(), 'de', { uid: 'u1' }).html.includes('Titel &amp; mehr'));
});

test('ids inside the figure carry the uid, also where drawings refer to the shared filters', () => {
  const { svg } = buildFigure(sample(), 'zh', { uid: 'u7' });
  for (const id of ['sh', 'glow', 'halo']) assert.ok(svg.includes(`<filter id="u7-${id}"`), id);
  assert.ok(svg.includes('filter="url(#u7-halo)"') && svg.includes('filter="url(#u7-glow)"') && svg.includes('filter="url(#u7-sh)"'));
  assert.ok(!/url\(#(sh|glow|halo)\)/.test(svg));
});

test('containers: panel with title bar, stage with tag and number, key card with red outline', () => {
  const { svg } = buildFigure(sample(), 'zh', { uid: 'u' });
  assert.ok(svg.includes(`<path d="${squirclePath(12, 43, 273, 80, 5)}" fill="#f5f5f7"/>`));
  assert.ok(svg.includes(`<path d="${squirclePath(12, 43, 273, 11, [5, 5, 0, 0])}" fill="${tints.t2}"/>`));
  assert.ok(svg.includes(`<path d="${squirclePath(16.5, 58.5, 120, 60, 4)}" fill="${tints.t1}"/>`));
  assert.ok(svg.includes(`data-tag="S1" data-x="16.5" data-y="58.5" d="${squirclePath(16.5, 58.5, 40, 8, [4, 0, 3, 0])}" fill="${tints.t2}"`));
  assert.ok(svg.includes('<circle cx="22" cy="62.5" r="2.75" fill="#fff"/>'));
  assert.ok(svg.includes(`fill="#fff" filter="url(#u-sh)" stroke="${RED}" stroke-width="0.8"/>`));
});

test('shapes: blocks are white with an ink outline, chips are pills, white or tinted', () => {
  const { svg, html } = buildFigure(sample(), 'zh', { uid: 'u' });
  assert.ok(svg.includes(`<path d="${squirclePath(91, 70, 40, 16, 2)}" fill="#fff" stroke="${INK}" stroke-width="0.5"/>`));
  assert.ok(svg.includes(`<rect x="20" y="90" width="30" height="6.5" rx="3.25" fill="#fff" stroke="${tints.t3}" stroke-width="0.35"/>`));
  assert.ok(svg.includes(`<rect x="60" y="90" width="30" height="13" rx="3.25" fill="${tints.t2}" stroke="none" stroke-width="0.35"/>`));
  assert.match(html, /data-id="C1"[^>]*><span><svg class="fig-g"[^>]*><path d="M0 -1\.55L1\.6 1\.2H-1\.6Z" fill="#2e517d"\/><\/svg>ax<\/span>/);
});

test('text boxes are placed in pixels at the fixed layout size and carry their style as classes', () => {
  const { html } = buildFigure(sample(), 'zh', { uid: 'u' });
  assert.ok(html.includes('<div class="fig-t l1 w6 al-l c-ink" data-id="H1" style="left:48px;top:48px;width:1092px;height:44px"><span>标题</span></div>'), html.slice(0, 300));
  assert.ok(html.includes('class="fig-t l3 w6 al-l c-ink" data-id="S1-t" data-tag="S1"'));
});

test('an illustration that is not there yet shows the placeholder of the spec, one that is there an image', () => {
  const none = buildFigure(sample(), 'zh', { uid: 'u', assets: {} });
  assert.ok(none.svg.includes('<rect x="16.5" y="300" width="50" height="60" rx="2" fill="#d9d9de" stroke="#9a9aa2" stroke-width="0.35" stroke-dasharray="1.5 1"/>'));
  assert.match(none.html, /data-id="U-01-ph" style="left:66px;top:1200px;width:200px;height:240px;font-size:18px"><span>U-01<\/span>/);
  assert.match(none.html, /data-id="U-02-ph" style="[^"]*font-size:11\.76px"/); // small boxes get smaller lettering
  const some = buildFigure(sample(), 'zh', { uid: 'u', assets: { 'U-01': 'img/U-01.webp' } });
  assert.ok(some.svg.includes('<image href="img/U-01.webp" x="16.5" y="300" width="50" height="60" preserveAspectRatio="xMidYMid meet"/>'));
  assert.ok(!some.html.includes('U-01-ph') && some.html.includes('U-02-ph'));
});

test('an illustration may come in two sizes; the sharper one is laid over the quick one', () => {
  const { svg } = buildFigure(sample(), 'zh', { uid: 'u', assets: { 'U-01': ['s.webp', 'l.webp'] } });
  assert.ok(svg.indexOf('href="s.webp"') > 0 && svg.indexOf('href="s.webp"') < svg.indexOf('href="l.webp"'));
});

test('the legend shows one short arrow per kind in front of its name', () => {
  const { svg } = buildFigure(sample(), 'zh', { uid: 'u' });
  assert.ok(svg.includes(arrowMarkup({ style: 'flow', points: [[12, 404.5], [21, 404.5]] })));
  assert.ok(svg.includes(arrowMarkup({ style: 'sig', points: [[52, 404.5], [61, 404.5]] })));
});

test('layers: containers, then shapes and drawings, then lines and illustrations', () => {
  const { svg } = buildFigure(sample(), 'zh', { uid: 'u', assets: { 'U-01': 'a.webp' } });
  const at = s => { const i = svg.indexOf(s); assert.ok(i > 0, s); return i; };
  assert.ok(at('fill="#f5f5f7"') < at('<g transform="translate(100 200)">'));
  assert.ok(at('<g transform="translate(100 200)">') < at('<image'));
  assert.ok(at('stroke-width="0.5"/>') < at(`stroke="${RED}" stroke-width="0.6"`));
});

test('the description for screen readers is one sentence about the project and the panel headings', () => {
  assert.equal(describeFigure(sample(), 'zh'), '一句话。第一块。第二块？');
  assert.equal(describeFigure(sample(), 'en', 'What it is.'), 'What it is. First panel. Second panel?');
  assert.equal(describeFigure(sample(), 'de'), 'Erstes Feld. Zweites Feld?'); // the sentence exists in Chinese only
});
