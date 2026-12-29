// Bring the designer's layout data into the site.
//
//   node tools/sync-figures.mjs            write the files
//   node tools/sync-figures.mjs --check    write nothing; fail if the files are out of date
//
// Reads   docs/design/figures/layout/<name>.json   (owned by the designer; never edited here)
// Writes  assets/js/figures/<project-id>.js        the data of each A3 figure
//         assets/js/content/projects.js            the project list with its page texts
//
// Every text on a figure and beside it comes from the layout data. To change a text, change it
// there and run this again; the generated files are overwritten as a whole.
//
// To add a project: add its layout file, add one line to PROJECTS below, run this, then run
// tools/build_figure_assets.py if the figure uses illustrations.

import { readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

/** Project id (used in the address and as the name of the figure module) → layout file, in drawer order. */
export const PROJECTS = [
  ['unicycle', 'unicycle'],
  ['mcm-2024', 'mcm2024'],
  ['mcm-2025', 'mcm2025'],
  ['cumcm-2024', 'cumcm2024'],
  ['pcaai-2025', 'pcaai2025'],
];

const LANGS = ['zh', 'en', 'de'];
const HEX = /^#[0-9a-f]{6}$/;
const GLYPHS = { 三角: 'tri', 圆点: 'dot', 方块: 'sqr' };

const fail = (where, message) => { throw new Error(`${where}: ${message}`); };
const box = ({ x, y, w, h }, where) => {
  for (const [key, value] of Object.entries({ x, y, w, h })) {
    if (typeof value !== 'number' || !Number.isFinite(value)) fail(where, `${key} is not a number`);
  }
  return { x, y, w, h };
};
/** Three languages; stored once when they are the same. */
function trilingual(text, where) {
  for (const lang of LANGS) {
    if (typeof text?.[lang] !== 'string' || text[lang] === '') fail(where, `no text for ${lang}`);
  }
  return LANGS.every(lang => text[lang] === text.zh) ? text.zh : { zh: text.zh, en: text.en, de: text.de };
}

/** What a shape's note says about how it is drawn. Anything not understood stops the sync. */
function readNote(shape, where) {
  const out = {};
  for (const part of String(shape.note ?? '').split('；').map(s => s.trim()).filter(Boolean)) {
    const glyph = part.match(/^行首记号 (.+)$/);
    if (part === '填第 2 级') out.fill = 'tint';
    else if (part === '白底，第 3 级描边') { /* the default chip */ }
    else if (part === '关键（红）') out.key = true;
    else if (glyph && GLYPHS[glyph[1]]) out.glyph = GLYPHS[glyph[1]];
    else fail(where, `note "${part}" is not understood by tools/sync-figures.mjs`);
  }
  return out;
}

// Drawings are exported with the full precision of the arithmetic that made them
// ("0.8999999999999999"); three decimals of a millimetre are plenty.
const trimNumbers = svg => svg.replace(/-?\d+\.\d{4,}(?:e-?\d+)?/g, m => String(+Number(m).toFixed(3)));

/** Layout data → the data the figure renderer (assets/js/lib/figure-build.js) draws from. */
export function convertFigure(layout) {
  const at = layout?.id ?? 'figure';
  if (layout.canvas?.[0] !== 297 || layout.canvas?.[1] !== 420) fail(at, 'canvas is not 297 × 420');
  for (const key of ['t1', 't2', 't3', 't4']) if (!HEX.test(layout.tints?.[key] ?? '')) fail(at, `tints.${key} is not a colour`);

  const containers = layout.containers.map(c => {
    const where = `${at} container ${c.id}`;
    if (!['panel', 'stage', 'card'].includes(c.level)) fail(where, `unknown level "${c.level}"`);
    const out = { id: c.id, level: c.level, ...box(c, where) };
    if (c.number != null) out.number = Number(c.number);
    if (c.key) out.key = true;
    return out;
  });
  const stages = containers.filter(c => c.level === 'stage');
  const within = (inner, outer) => inner.x >= outer.x && inner.y >= outer.y && inner.x + inner.w <= outer.x + outer.w && inner.y + inner.h <= outer.y + outer.h;

  const marked = []; // chips whose text starts with a mark
  const shapes = layout.shapes.map(s => {
    const where = `${at} shape ${s.id}`;
    if (!['block', 'chip'].includes(s.type)) fail(where, `unknown type "${s.type}"`);
    const { glyph, ...drawn } = readNote(s, where);
    if (glyph) marked.push({ ...s, glyph });
    return { id: s.id, type: s.type, ...box(s, where), ...drawn };
  });

  // Texts are told apart by their role. Which stage a tag belongs to, which chip a text sits
  // in and which arrow a legend entry explains is read from the id where the ids follow the
  // usual pattern ("S1-t", the chip's own id, "F-flow"), and from position and order otherwise.
  const legend = [...(layout.footer?.legend ?? [])];
  const texts = layout.texts.map(t => {
    const where = `${at} text ${t.id}`;
    if (![1, 2, 3, 4].includes(t.level)) fail(where, `unknown level ${t.level}`);
    if (![400, 500, 600].includes(t.weight)) fail(where, `unknown weight ${t.weight}`);
    if (!['l', 'c', 'r'].includes(t.align)) fail(where, `unknown align "${t.align}"`);
    if (!['ink', 'ink2', 'ink3', 'red'].includes(t.color)) fail(where, `unknown colour "${t.color}"`);
    const out = { id: t.id, ...box(t, where), level: t.level, weight: t.weight, align: t.align, color: t.color, text: trilingual(t.text, where) };
    if (t.role === '面板标题') out.panel = true;
    if (t.role === '阶段标签') {
      const stage = stages.find(c => c.id === t.id.replace(/-t$/, '')) ?? stages.find(c => c.y === t.y && within(t, c));
      if (!stage) fail(where, 'is a stage tag, but no stage has it in its top-left corner');
      out.tag = stage.id;
    }
    if (t.role === '图例') {
      const named = t.id.replace(/^F-/, '');
      const k = legend.includes(named) ? legend.indexOf(named) : 0;
      [out.legend] = legend.splice(k, 1);
      if (!['flow', 'sig', 'fb'].includes(out.legend)) fail(where, 'is a legend entry the footer does not list');
    }
    if (t.role === '标签文字') {
      const k = marked.findIndex(s => s.id === t.id);
      const chip = k >= 0 ? k : marked.findIndex(s => within(t, s));
      if (chip >= 0) [{ glyph: out.glyph }] = marked.splice(chip, 1);
    }
    return out;
  });
  if (legend.length) fail(at, `the footer lists a legend entry without text: ${legend.join(', ')}`);
  if (marked.length) fail(at, `chips with a mark but without text: ${marked.map(s => s.id).join(', ')}`);
  const tags = texts.filter(t => t.tag).map(t => t.tag);
  if (new Set(tags).size !== tags.length) fail(at, 'a stage has two tags');

  const arrows = layout.arrows.map(a => {
    const where = `${at} arrow ${a.id}`;
    if (!['flow', 'sig', 'fb', 'dim'].includes(a.style)) fail(where, `unknown style "${a.style}"`);
    if (!Array.isArray(a.points) || a.points.length < 2 || a.points.some(p => p.length !== 2 || p.some(v => typeof v !== 'number'))) fail(where, 'needs two or more points');
    const out = { id: a.id, style: a.style, points: a.points };
    for (const flag of ['red', 'both', 'nohead']) if (a[flag]) out[flag] = true;
    return out;
  });

  const drawings = layout.drawings.map(d => {
    const where = `${at} drawing ${d.id}`;
    if (typeof d.svg !== 'string' || d.svg === '') fail(where, 'has no svg');
    if (/<script|\son[a-z]+\s*=|href\s*=/i.test(d.svg)) fail(where, 'contains a script, an event handler or a link');
    if (/\sid\s*=/.test(d.svg)) fail(where, 'contains an id; ids would clash when the figure is on the page twice');
    const foreign = (d.svg.match(/url\(#[^)]*\)/g) ?? []).filter(ref => !/^url\(#(sh|glow|halo)\)$/.test(ref));
    if (foreign.length) fail(where, `refers to ${foreign[0]}, which the renderer does not define`);
    return { id: d.id, x: d.x, y: d.y, svg: trimNumbers(d.svg) };
  });

  const assets = layout.assets.map(a => {
    const where = `${at} illustration ${a.id}`;
    if (!/^[A-Z]-\d{2}$/.test(a.id)) fail(where, 'id does not look like "U-01"');
    return { id: a.id, ...box(a, where) };
  });

  if (typeof layout.brief !== 'string') fail(at, 'brief is missing');
  return { id: layout.id, tints: layout.tints, brief: layout.brief, containers, shapes, texts, arrows, drawings, assets };
}

/** Layout data → the entry of the project list (assets/js/content/projects.js). */
export function convertProject(id, layout) {
  const where = `${layout.id} page text`;
  const page = layout.page ?? fail(where, 'missing');
  const each = (text, name) => {
    const out = trilingual(text, `${where} ${name}`);
    return typeof out === 'string' ? { zh: out, en: out, de: out } : out;
  };
  const facts = Object.fromEntries(LANGS.map(lang => [lang, []]));
  for (const [i, fact] of (page.facts ?? []).entries()) {
    const line = each(fact, `fact ${i + 1}`);
    for (const lang of LANGS) facts[lang].push(line[lang]);
  }
  return {
    id,
    year: String(layout.year ?? ''),
    short: each(page.short, 'short'),
    title: each(page.title, 'title'),
    summary: each(page.blurb, 'blurb'),
    facts,
    links: (page.links ?? []).map(link => ({ kind: link.kind, href: link.url ?? '' })),
    figure: id,
  };
}

/* ---------- writing ---------- */
const line = value => JSON.stringify(value);
/** JSON with one item per line: readable diffs, no build step. */
function dataSource(data) {
  const list = (items) => (items.length ? `[\n${items.map(item => `    ${line(item)},`).join('\n')}\n  ]` : '[]');
  return `{\n`
    + `  id: ${line(data.id)},\n  tints: ${line(data.tints)},\n  brief: ${line(data.brief)},\n`
    + ['containers', 'shapes', 'texts', 'arrows', 'drawings', 'assets'].map(key => `  ${key}: ${list(data[key])},\n`).join('')
    + `}`;
}

export function figureModule(data, file) {
  return `// GENERATED by tools/sync-figures.mjs from docs/design/figures/layout/${file}.json. Do not edit:\n`
    + `// change the layout data and run \`node tools/sync-figures.mjs\`.\n\n`
    + `import { defineFigure } from '../ui/figure.js';\n\n`
    + `export const data = ${dataSource(data)};\n\n`
    + `const figure = defineFigure(data);\nexport default figure.render;\nexport const describe = figure.describe;\n`;
}

export function projectsModule(projects) {
  const entry = p => `  {\n${Object.entries(p).map(([key, value]) => `    ${key}: ${
    value && typeof value === 'object' && !Array.isArray(value)
      ? `{\n${Object.entries(value).map(([k, v]) => `      ${k}: ${line(v)},`).join('\n')}\n    }`
      : line(value)},`).join('\n')}\n  },`;
  return `// GENERATED by tools/sync-figures.mjs from docs/design/figures/layout/*.json. Do not edit:\n`
    + `// change the "page" texts there and run \`node tools/sync-figures.mjs\`.\n//\n`
    + `// The projects of the engineer view, in the order they sit in the drawer: the first one is at\n`
    + `// the back and is the one shown first. The order and the ids are set in tools/sync-figures.mjs.\n//\n`
    + `//   id       used in the address (#/en/engineer/<id>): lower-case letters, digits, hyphens\n`
    + `//   year     kept for sorting; shown through \`facts\`\n`
    + `//   short    name next to the drawer, on the phone handle and in the tab title\n`
    + `//            (Chinese ≤ 9 characters, English/German ≤ 24)\n`
    + `//   title    heading of the text column (Chinese ≤ 22, English/German ≤ 80)\n`
    + `//   summary  one short paragraph (Chinese ≤ 90, English/German ≤ 260)\n`
    + `//   facts    up to 3 lines without labels\n`
    + `//   links    up to 2 of { kind: 'paper' | 'code', href }. A link with an empty href is not shown.\n`
    + `//   figure   name of the module in assets/js/figures/ that draws the A3 sheet\n\n`
    + `export const PROJECTS = [\n${projects.map(entry).join('\n')}\n];\n`;
}

/** Everything this tool writes: [path relative to the repository, content]. */
export async function generate(root = new URL('../', import.meta.url)) {
  const files = [];
  const projects = [];
  for (const [id, file] of PROJECTS) {
    const layout = JSON.parse(await readFile(new URL(`docs/design/figures/layout/${file}.json`, root), 'utf8'));
    if (layout.id !== file) fail(file, `the file says it is "${layout.id}"`);
    files.push([`assets/js/figures/${id}.js`, figureModule(convertFigure(layout), file)]);
    projects.push(convertProject(id, layout));
  }
  files.push(['assets/js/content/projects.js', projectsModule(projects)]);
  return files;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const root = new URL('../', import.meta.url);
  const check = process.argv.includes('--check');
  let stale = 0;
  for (const [path, content] of await generate(root)) {
    const target = new URL(path, root);
    const current = await readFile(target, 'utf8').catch(() => null);
    if (current === content) { console.log(`  unchanged  ${path}`); continue; }
    stale++;
    if (check) { console.log(`  OUT OF DATE  ${path}`); continue; }
    await writeFile(target, content);
    console.log(`  written    ${path}  (${(Buffer.byteLength(content) / 1024).toFixed(1)} KB)`);
  }
  if (check && stale) {
    console.error(`\n${stale} generated file(s) differ from the layout data. Run: node tools/sync-figures.mjs`);
    process.exit(1);
  }
  console.log(check ? '\nGenerated files match the layout data.' : '\nDone.');
}
