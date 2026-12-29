import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { PROJECTS as SOURCES, convertFigure, convertProject, generate } from '../tools/sync-figures.mjs';
import { PROJECTS } from '../assets/js/content/projects.js';
import { FIGURE_ASSETS } from '../assets/js/content/figure-assets.js';
import { buildFigure, describeFigure, textIn, INK, INK2, INK3, RED, SURFACE, LEVELS } from '../assets/js/lib/figure-build.js';

const root = new URL('../', import.meta.url);
const three = (zh, en = zh, de = zh) => ({ zh, en, de });
const layout = (over = {}) => ({
  id: 'sample', hue: 255, canvas: [297, 420], year: '2024', brief: '一句话。',
  tints: { t1: '#e4f0ff', t2: '#c4dbfa', t3: '#80a7d9', t4: '#2e517d' },
  page: {
    title: three('标题', 'Title', 'Titel'), short: three('短名', 'Short', 'Kurz'), blurb: three('简介', 'Blurb', 'Kurztext'),
    facts: [three('2024'), three('甲 · 乙', 'A · B', 'A · B')],
    links: [{ kind: 'code', url: 'https://example.org/code' }, { kind: 'paper', url: '' }],
  },
  containers: [
    { id: 'P1', level: 'panel', parent: null, x: 12, y: 43, w: 273, h: 80 },
    { id: 'S1', level: 'stage', parent: 'P1', x: 16.5, y: 58.5, w: 120, h: 60, number: '2' },
    { id: 'K', level: 'card', parent: 'P1', x: 150, y: 60, w: 30, h: 40, key: true },
  ],
  shapes: [
    { id: 'B', type: 'block', x: 20, y: 70, w: 40, h: 16 },
    { id: 'C1', type: 'chip', x: 20, y: 90, w: 30, h: 6.5, note: '白底，第 3 级描边；行首记号 三角' },
    { id: 'C2', type: 'chip', x: 60, y: 90, w: 30, h: 13, note: '填第 2 级' },
  ],
  texts: [
    { id: 'P1-t', role: '面板标题', x: 18, y: 43, w: 261, h: 11, level: 2, weight: 600, align: 'l', color: 'ink', text: three('面板', 'Panel', 'Feld') },
    { id: 'S1-n', role: '编号', x: 19.25, y: 59.5, w: 5.5, h: 6, level: 4, weight: 600, align: 'c', color: 'ink', text: three('2') },
    { id: 'S1-t', role: '阶段标签', x: 26.5, y: 58.5, w: 106, h: 8, level: 3, weight: 600, align: 'l', color: 'ink', text: three('阶段', 'Stage', 'Stufe') },
    { id: 'S1-t', x: 20, y: 100, w: 100, h: 12, level: 4, weight: 400, align: 'l', color: 'ink2', text: three('正文', 'Body', 'Text') },
    { id: 'C1', role: '标签文字', x: 22.5, y: 90, w: 25, h: 6.5, level: 4, weight: 500, align: 'c', color: 'ink', text: three('ax') },
    { id: 'F-sig', role: '图例', x: 23, y: 401.5, w: 30, h: 6, level: 4, weight: 400, align: 'l', color: 'ink3', text: three('信号', 'signal', 'Signal') },
    { id: 'F-sig', role: '署名', x: 165, y: 401.5, w: 120, h: 6, level: 4, weight: 400, align: 'r', color: 'ink3', text: three('Qiming Liu · 2024') },
  ],
  arrows: [{ id: 'A1', style: 'sig', points: [[10, 10], [20, 10]], red: true }],
  drawings: [{ id: 'D1', x: 10, y: 20, w: 5, h: 5, description: '说明', svg: '<path d="M2.5 1.45L4.1 4.2H0.8999999999999999Z" fill="#2e517d" filter="url(#halo)"/><text>1.23456</text>' }],
  assets: [{ id: 'U-01', x: 16.5, y: 300, w: 50, h: 60 }],
  footer: { signature: 'Qiming Liu · 2024', legend: ['sig'] },
  ...over,
});

test('convertFigure keeps what is drawn and drops what only documents', () => {
  const data = convertFigure(layout());
  assert.deepEqual(Object.keys(data), ['id', 'tints', 'brief', 'containers', 'shapes', 'texts', 'arrows', 'drawings', 'assets']);
  assert.deepEqual(data.containers[1], { id: 'S1', level: 'stage', x: 16.5, y: 58.5, w: 120, h: 60, number: 2 });
  assert.deepEqual(data.containers[2], { id: 'K', level: 'card', x: 150, y: 60, w: 30, h: 40, key: true });
  assert.deepEqual(data.drawings[0], { id: 'D1', x: 10, y: 20, svg: '<path d="M2.5 1.45L4.1 4.2H0.9Z" fill="#2e517d" filter="url(#halo)"/><text>1.23456</text>'.replace('1.23456', '1.235') });
});

test('the notes on shapes become how they are drawn; an unknown note stops the sync', () => {
  const data = convertFigure(layout());
  assert.deepEqual(data.shapes.map(s => [s.id, s.fill ?? null, s.key ?? null]), [['B', null, null], ['C1', null, null], ['C2', 'tint', null]]);
  assert.equal(data.texts.find(t => t.id === 'C1').glyph, 'tri');
  const keyed = convertFigure(layout({ shapes: [{ id: 'B', type: 'block', x: 1, y: 1, w: 9, h: 9, note: '关键（红）' }], texts: [] , footer: { legend: [] } }));
  assert.equal(keyed.shapes[0].key, true);
  assert.throws(() => convertFigure(layout({ shapes: [{ id: 'B', type: 'chip', x: 1, y: 1, w: 9, h: 9, note: '虚线描边' }] })), /虚线描边.*not understood/);
});

test('texts are told apart by their role, not by their id', () => {
  const { texts } = convertFigure(layout());
  assert.deepEqual(texts.filter(t => t.id === 'S1-t').map(t => t.tag ?? null), ['S1', null]);
  assert.deepEqual(texts.filter(t => t.id === 'F-sig').map(t => t.legend ?? null), ['sig', null]);
  assert.deepEqual(texts.filter(t => t.panel).map(t => t.id), ['P1-t']);
});

test('the sync does not depend on how the texts are numbered', () => {
  const renamed = layout();
  renamed.texts.forEach((t, i) => { t.id = `T${i + 1}`; });
  const strip = data => ({ ...data, texts: data.texts.map(({ id, ...rest }) => rest) });
  assert.deepEqual(strip(convertFigure(renamed)), strip(convertFigure(layout())));
  const twoTags = layout();
  twoTags.texts[3].role = '阶段标签';
  assert.throws(() => convertFigure(twoTags), /two tags/);
});

test('the signature may be one string or one per language: it is drawn from the texts either way', () => {
  const perLanguage = layout({ footer: { signature: three('刘 · 2024', 'Liu · 2024', 'Liu · 2024'), legend: ['sig'] } });
  assert.deepEqual(convertFigure(perLanguage), convertFigure(layout()));
});

test('a text that is the same in the three languages is stored once', () => {
  const { texts } = convertFigure(layout());
  assert.equal(texts.find(t => t.id === 'C1').text, 'ax');
  assert.deepEqual(texts.find(t => t.id === 'P1-t').text, three('面板', 'Panel', 'Feld'));
});

test('convertFigure refuses data the renderer cannot draw', () => {
  const broken = change => { const l = layout(); change(l); return () => convertFigure(l); };
  assert.throws(broken(l => { l.texts[0].level = 5; }), /P1-t.*level/);
  assert.throws(broken(l => { l.texts[0].color = 'blue'; }), /P1-t.*colour/);
  assert.throws(broken(l => { l.texts[0].text.de = ''; }), /P1-t.*no text for de/);
  assert.throws(broken(l => { l.arrows[0].style = 'wavy'; }), /A1.*style/);
  assert.throws(broken(l => { l.canvas = [210, 297]; }), /canvas/);
  assert.throws(broken(l => { l.drawings[0].svg = '<g id="a"/>'; }), /D1.*id/);
  assert.throws(broken(l => { l.drawings[0].svg = '<path filter="url(#blur)"/>'; }), /D1.*#blur/);
  assert.throws(broken(l => { l.drawings[0].svg = '<a href="x"/>'; }), /D1/);
  assert.throws(broken(l => { l.footer.legend = ['sig', 'fb']; }), /legend.*fb/);
  assert.throws(broken(l => { l.containers[1].x = '16.5'; }), /S1.*x/);
});

test('convertProject takes the page texts and names the figure after the project', () => {
  const p = convertProject('sample-2024', layout());
  assert.deepEqual(p, {
    id: 'sample-2024', year: '2024',
    short: three('短名', 'Short', 'Kurz'), title: three('标题', 'Title', 'Titel'), summary: three('简介', 'Blurb', 'Kurztext'),
    facts: { zh: ['2024', '甲 · 乙'], en: ['2024', 'A · B'], de: ['2024', 'A · B'] },
    links: [{ kind: 'code', href: 'https://example.org/code' }, { kind: 'paper', href: '' }],
    figure: 'sample-2024',
  });
});

/* ---------- the real thing ---------- */

test('the generated files are in step with the layout data (otherwise: node tools/sync-figures.mjs)', async () => {
  for (const [path, content] of await generate(root)) {
    const current = await readFile(new URL(path, root), 'utf8').catch(() => null);
    assert.ok(current === content, `${path} is out of date`);
  }
});

test('one project per layout file, one figure per project', () => {
  assert.deepEqual(PROJECTS.map(p => p.id), SOURCES.map(([id]) => id));
  assert.deepEqual(PROJECTS.map(p => p.figure), SOURCES.map(([id]) => id));
});

const figures = await Promise.all(SOURCES.map(async ([id, file]) => ({
  id,
  module: await import(`../assets/js/figures/${id}.js`),
  layout: JSON.parse(await readFile(new URL(`docs/design/figures/layout/${file}.json`, root), 'utf8')),
})));

test('every figure module offers render, describe and its data, and loads without a page', () => {
  for (const { id, module } of figures) {
    assert.equal(typeof module.default, 'function', id);
    assert.equal(typeof module.describe, 'function', id);
    assert.equal(module.data.assets.length > 0, true, id);
  }
});

test('every text of every figure arrives on the sheet word for word, in each language', () => {
  for (const { id, module, layout: source } of figures) {
    for (const lang of ['zh', 'en', 'de']) {
      const { html } = buildFigure(module.data, lang, { uid: 'u', assets: FIGURE_ASSETS });
      const shown = [...html.matchAll(/<span>(?:<svg.*?<\/svg>)?(.*?)<\/span>/gs)].map(m => m[1].replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&'));
      const expected = source.texts.map(t => t.text[lang]);
      const missing = source.assets.filter(a => !FIGURE_ASSETS[a.id]).map(a => a.id);
      assert.deepEqual(shown, [...missing, ...expected], `${id} ${lang}`);
    }
  }
});

test('positions and sizes are those of the layout', () => {
  for (const { id, module, layout: source } of figures) {
    for (const kind of ['containers', 'shapes', 'texts', 'assets']) {
      assert.deepEqual(module.data[kind].map(({ x, y, w, h }) => [x, y, w, h]), source[kind].map(({ x, y, w, h }) => [x, y, w, h]), `${id} ${kind}`);
    }
    assert.deepEqual(module.data.arrows.map(a => a.points), source.arrows.map(a => a.points), id);
    assert.deepEqual(module.data.drawings.map(d => [d.x, d.y]), source.drawings.map(d => [d.x, d.y]), id);
  }
});

test('trimming the numbers of a drawing moves nothing by more than a thousandth of a unit', () => {
  const numbers = svg => (svg.replace(/#[0-9a-f]{3,8}\b/gi, '').match(/-?\d*\.?\d+(?:e-?\d+)?/g) ?? []).map(Number);
  for (const { id, module, layout: source } of figures) {
    source.drawings.forEach((drawing, i) => {
      const before = numbers(drawing.svg);
      const after = numbers(module.data.drawings[i].svg);
      assert.equal(after.length, before.length, `${id} ${drawing.id}`);
      before.forEach((value, k) => assert.ok(Math.abs(value - after[k]) <= 0.0005 + 1e-9, `${id} ${drawing.id}: ${value} → ${after[k]}`));
      const words = svg => svg.replace(/<[^>]*>/g, '');
      assert.equal(words(module.data.drawings[i].svg), words(drawing.svg), `${id} ${drawing.id}: the lettering of a formula changed`);
    });
  }
});

test('colours come from the palette of the spec only (§6): the neutrals, the red and the four tints of the figure', () => {
  for (const { id, module } of figures) {
    const { svg } = buildFigure(module.data, 'en', { uid: 'u', assets: FIGURE_ASSETS });
    const allowed = new Set([INK, INK2, INK3, SURFACE, RED, '#ffffff', '#fff', '#111', ...Object.values(module.data.tints)]);
    const used = new Set([...svg.matchAll(/(?:fill|stroke|flood-color|stop-color)="(#[^"]*)"/g)].map(m => m[1].toLowerCase()));
    assert.ok(used.size > 4, id);
    for (const colour of used) assert.ok(allowed.has(colour), `${id}: ${colour} is not in the palette`);
    assert.deepEqual(svg.match(/(?:fill|stroke|flood-color|stop-color)="(?!#|none")[^"]*"/g) ?? [], [], `${id}: a colour is not written as a hex value`);
    assert.ok(!/\sstyle=/.test(svg), `${id}: colours could hide in a style attribute`);
  }
});

test('type on the sheet uses the four sizes and three weights of the spec (§5)', () => {
  for (const { id, module } of figures) {
    for (const t of module.data.texts) {
      assert.ok(LEVELS[t.level], `${id} ${t.id}`);
      assert.ok([400, 500, 600].includes(t.weight), `${id} ${t.id}`);
    }
  }
});

test('every figure can be described in the three languages', () => {
  for (const { id, module } of figures) {
    const project = PROJECTS.find(p => p.id === id);
    for (const lang of ['zh', 'en', 'de']) {
      const words = module.describe({ lang, project });
      const lead = lang === 'zh' ? module.data.brief : project.summary[lang];
      assert.ok(words.startsWith(lead), `${id} ${lang}`);
      const titles = module.data.texts.filter(t => t.panel).map(t => textIn(t.text, lang));
      assert.equal(titles.length, 3, `${id}: three panels`);
      for (const title of titles) assert.ok(words.includes(title), `${id} ${lang}: ${title}`);
      assert.equal(words, describeFigure(module.data, lang, lang === 'zh' ? '' : project.summary[lang]));
    }
  }
});

test('the illustrations listed as available exist as files', () => {
  for (const [id, files] of Object.entries(FIGURE_ASSETS)) {
    assert.equal(files.length, 2, id);
    for (const file of files) assert.ok(existsSync(new URL(`assets/img/figures/${file}`, root)), `${id}: ${file}`);
  }
});
