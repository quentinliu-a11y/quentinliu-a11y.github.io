// Do the font files cover the text of the site?
//
//   node tools/check-fonts.mjs
//
// Reads the texts of the site (tools/font-text.mjs says from where), the list of what each
// font file contains (assets/fonts/fonts.json) and the @font-face rules (assets/css/fonts.css),
// and looks every character up the way a browser does: through the font stack of its language
// and use (docs/design/typography.md §5), one family after the other, a rule applying only to
// the characters of its unicode-range.
//
// Fails (exit code 1) when
//   - a character of a text ends up in no font of the site: the browser would draw it in a
//     system font, in the middle of a sentence. The character and where it occurs are listed;
//   - an English or German page would download a Chinese font (typography.md §8.3, item 2);
//   - on a Chinese page a dash, a quote or the ellipsis would come from the Latin font (§4.5);
//   - a font file is missing, or is not the file the list describes (size, SHA-256);
//   - the two rules of "Site Hei" do not have the same font-weight, or a rule names a file
//     that is not in the list, or fonts.css contains anything but @font-face rules;
//   - the style sheets set other classes in var(--font-text) than tools/font-text.mjs counts as
//     content (TEXT_CLASSES there): the two Chinese fonts would be cut for the wrong texts.
//     While no style sheet uses var(--font-text) at all, this is only mentioned.
// Then: run tools/build-fonts.py again (its first lines say how), or correct the text.
//
// It does not open a browser. Whether the pages really use these fonts is a separate matter:
// typography.md §8.3 describes that check.

import { createHash } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { collect, isHan, codePoint, LANGS, TEXT_CLASSES } from './font-text.mjs';

/** typography.md §5: the families tried for a text, in order. After them come system fonts. */
const UI = { zh: ['Site Sans zh', 'Site Hei'], en: ['Site Sans', 'Site Hei'], de: ['Site Sans', 'Site Hei'] };
export const STACKS = {
  ui: UI,
  text: { ...UI, zh: ['Site Song'] },
  display: { zh: UI.zh, en: ['Site Display'], de: ['Site Display'] },
  hello: { zh: ['Site Hello'], en: ['Site Hello'], de: ['Site Hello'] },
  name: { zh: ['Site Name'], en: ['Site Name'], de: ['Site Name'] },
};
/** §4.5: on Chinese pages these belong to the Chinese font. */
const CHINESE_FORMS = new Set([0x2014, 0x2018, 0x2019, 0x201c, 0x201d, 0x2026]);
const BUDGET = 300 * 1024; // §1: the fonts of one page

/** "U+0020-007E, U+00B7" → [[0x20, 0x7e], [0xb7, 0xb7]] */
export function parseRanges(text) {
  const out = [];
  for (const part of text.split(',').map(s => s.trim()).filter(Boolean)) {
    const m = part.match(/^U\+([0-9a-f]{1,6})(?:-([0-9a-f]{1,6}))?$/i);
    if (!m) throw new Error(`"${part}" is not a range of code points`);
    out.push([parseInt(m[1], 16), parseInt(m[2] ?? m[1], 16)]);
  }
  return out;
}
export const inRanges = (ranges, cp) => ranges.some(([from, to]) => cp >= from && cp <= to);

/**
 * The @font-face rules of a style sheet, in order.
 * @returns {{ family: string, url: string, weight: string, display: string, ranges: number[][]|null }[]}
 */
export function parseFontFaces(css) {
  const faces = [];
  for (const [, body] of css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/@font-face\s*\{([^}]*)\}/g)) {
    const value = name => body.match(new RegExp(`(?:^|;)\\s*${name}\\s*:\\s*([^;]*)`))?.[1].trim() ?? '';
    faces.push({
      family: value('font-family').replace(/^["']|["']$/g, ''),
      url: body.match(/url\(\s*["']?([^"')]+)["']?\s*\)/)?.[1] ?? '',
      weight: value('font-weight'),
      display: value('font-display'),
      ranges: value('unicode-range') ? parseRanges(value('unicode-range')) : null,
    });
  }
  return faces;
}

/**
 * The rule that draws a character: the families in order; within a family the last rule
 * first; a rule only for the characters of its unicode-range, and only if its file has the
 * character. null: no font of the site has it.
 * @param {(face: object, cp: number) => boolean} has
 */
export function resolve(faces, families, cp, has) {
  for (const family of families) {
    for (let i = faces.length - 1; i >= 0; i--) {
      const face = faces[i];
      if (face.family === family && (!face.ranges || inRanges(face.ranges, cp)) && has(face, cp)) return face;
    }
  }
  return null;
}

/** Top-level parts of a selector list: "a, :is(b, c)" → ["a", ":is(b, c)"]. */
function splitTop(text, separator) {
  const out = [''];
  let depth = 0;
  for (const char of text) {
    if (char === '(' || char === '[') depth++;
    if (char === ')' || char === ']') depth--;
    if (depth === 0 && separator.test(char)) out.push('');
    else out[out.length - 1] += char;
  }
  return out.map(s => s.trim()).filter(Boolean);
}

/**
 * The selectors of the rules that set their text in var(--font-text), each with the classes
 * of its subject (the last compound selector).
 * @returns {{ selector: string, classes: string[] }[]}
 */
export function contentSelectors(css) {
  const out = [];
  for (const [, selectors, body] of css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (!/(?<![-\w])font(?:-family)?\s*:[^;]*var\(\s*--font-text\s*[,)]/.test(body)) continue;
    for (const selector of splitTop(selectors.replace(/^[\s\S]*;/, ''), /,/)) {
      const subject = splitTop(selector, /[\s>+~]/).pop() ?? '';
      out.push({ selector, classes: [...subject.matchAll(/\.(-?[_a-z][\w-]*)/gi)].map(m => m[1]) });
    }
  }
  return out;
}

const kb = bytes => `${(bytes / 1024).toFixed(1)} KB`;
const sha256 = data => createHash('sha256').update(data).digest('hex');

export async function check(root = new URL('../', import.meta.url)) {
  const errors = [];
  const notes = [];
  const read = path => readFile(new URL(path, root)).catch(() => null);

  const listText = await read('assets/fonts/fonts.json');
  const cssText = await read('assets/css/fonts.css');
  if (!listText) errors.push('assets/fonts/fonts.json does not exist (run tools/build-fonts.py)');
  if (!cssText) errors.push('assets/css/fonts.css does not exist (run tools/build-fonts.py)');
  if (errors.length) return { errors, notes, pages: [] };

  const fonts = JSON.parse(listText.toString('utf8')).fonts;
  const css = cssText.toString('utf8');
  const faces = parseFontFaces(css);
  if (css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/@font-face\s*\{[^}]*\}/g, '').trim()) {
    errors.push('assets/css/fonts.css contains something that is not an @font-face rule');
  }

  /* The files: there, and the ones the list describes. */
  const byUrl = new Map(); // address as written in fonts.css → entry of the list
  for (const font of fonts) {
    font.set = new Set(parseRanges(font.codepoints).flatMap(([from, to]) => Array.from({ length: to - from + 1 }, (_, i) => from + i)));
    font.name = font.file ?? `${font.family} (inlined in ${font.inline})`;
    let data;
    if (font.file) {
      byUrl.set(`../fonts/${font.file.split('/').pop()}`, font);
      data = await read(font.file);
      if (!data) { errors.push(`${font.file} does not exist`); continue; }
    } else {
      const face = faces.find(f => f.family === font.family && f.url.startsWith('data:'));
      if (!face) { errors.push(`${font.family} is not inlined in assets/css/fonts.css`); continue; }
      data = Buffer.from(face.url.slice(face.url.indexOf(',') + 1), 'base64');
      byUrl.set(face.url, font);
    }
    if (data.length !== font.bytes) errors.push(`${font.name} is ${data.length} bytes, the list says ${font.bytes}`);
    else if (sha256(data) !== font.sha256) errors.push(`${font.name} is not the file the list describes (SHA-256 differs)`);
    else if (data.subarray(0, 4).toString('latin1') !== 'wOF2') errors.push(`${font.name} is not a WOFF2 file`);
  }
  for (const face of faces) {
    face.font = byUrl.get(face.url);
    if (!face.font) errors.push(`assets/css/fonts.css: "${face.family}" uses ${face.url.slice(0, 60)}, which assets/fonts/fonts.json does not list`);
    else if (face.weight !== face.font.weight) errors.push(`assets/css/fonts.css: "${face.family}" declares font-weight ${face.weight}, ${face.font.name} has ${face.font.weight}`);
  }
  for (const font of fonts) {
    if (!faces.some(face => face.font === font)) errors.push(`${font.name} is not used by any rule of assets/css/fonts.css`);
  }
  for (const family of new Set(Object.values(STACKS).flatMap(stack => Object.values(stack)).flat())) {
    const own = faces.filter(face => face.family === family);
    if (!own.length) errors.push(`assets/css/fonts.css has no @font-face for "${family}"`);
    // Rules with different weights form different fonts; the browser then uses only one of them.
    if (new Set(own.map(face => face.weight)).size > 1) errors.push(`assets/css/fonts.css: the rules of "${family}" must have the same font-weight (typography.md §5)`);
  }

  /* The texts: every character through its font stack. */
  const { items, label, problems } = await collect(root);
  errors.push(...problems);
  const has = (face, cp) => face.font?.set.has(cp) ?? false;
  const reported = new Set();
  const usedBy = {}; // language → use → fonts
  const count = {};
  for (const { lang, use, where, text } of items) {
    const fontsUsed = ((usedBy[lang] ??= {})[use] ??= new Set());
    for (const char of text) {
      if (char === '\n' || char === '\r' || char === '\t') continue;
      const cp = char.codePointAt(0);
      const key = `${lang} ${use} ${cp}`;
      if (reported.has(key)) continue;
      count[lang] = (count[lang] ?? 0) + 1;
      reported.add(key);
      const face = resolve(faces, STACKS[use][lang], cp, has);
      const shown = `${codePoint(char)}${/\s|\u00ad|\u200b/.test(char) ? '' : ` ${char}`}`;
      if (!face) {
        errors.push(`${shown} (${lang}, ${use}) is in none of ${STACKS[use][lang].map(f => `"${f}"`).join(', ')}: ${where}`);
        continue;
      }
      fontsUsed.add(face.font);
      if (lang !== 'zh' && [...face.font.set].some(c => isHan(String.fromCodePoint(c)) && !label.includes(String.fromCodePoint(c)))) {
        errors.push(`${shown} makes ${lang === 'en' ? 'English' : 'German'} pages download ${face.font.name}: ${where}`);
      }
      if (lang === 'zh' && CHINESE_FORMS.has(cp) && face.family !== 'Site Hei' && face.family !== 'Site Song') {
        errors.push(`${shown} comes from "${face.family}" on Chinese pages; it belongs to the Chinese font (typography.md §4.5): ${where}`);
      }
    }
  }

  /* What each kind of page downloads. */
  const sum = set => [...set].filter(font => font.file).reduce((total, font) => total + font.bytes, 0);
  const union = (lang, uses) => new Set(uses.flatMap(use => [...(usedBy[lang]?.[use] ?? [])]));
  const inline = fonts.filter(font => !font.file).reduce((total, font) => total + font.bytes, 0);
  const pages = [
    ['English', union('en', ['ui', 'text', 'display'])],
    ['German', union('de', ['ui', 'text', 'display'])],
    ['Chinese, home page', union('zh', ['ui', 'display'])],
    ['Chinese, with content', union('zh', ['ui', 'display', 'text'])],
  ].map(([page, set]) => ({ page, bytes: sum(set), files: [...set].filter(font => font.file).map(font => font.file.split('/').pop()).sort() }));
  for (const { page, bytes } of pages) {
    if (bytes + inline > BUDGET) notes.push(`${page}: ${kb(bytes + inline)} of fonts, over the ${kb(BUDGET)} of typography.md §1`);
  }

  /* The style sheets and the collection must agree on what is content (§8.3, item 4). */
  const sheets = (await readdir(new URL('assets/css/', root)).catch(() => [])).filter(name => name.endsWith('.css') && name !== 'fonts.css');
  const content = [];
  for (const name of sheets) content.push(...contentSelectors((await read(`assets/css/${name}`)).toString('utf8')).map(found => ({ ...found, sheet: name })));
  if (!content.length) {
    notes.push('no style sheet sets anything in var(--font-text) yet: the fonts are not wired into the pages');
  } else {
    for (const { selector, classes, sheet } of content) {
      if (!classes.some(name => TEXT_CLASSES.includes(name))) {
        errors.push(`assets/css/${sheet} sets "${selector}" in var(--font-text), but tools/font-text.mjs does not count its text as content: add a rule there (and to TEXT_CLASSES), then build the fonts again`);
      }
    }
    const styled = new Set(content.flatMap(found => found.classes));
    for (const name of TEXT_CLASSES) {
      if (!styled.has(name)) errors.push(`tools/font-text.mjs counts the text of .${name} as content, but no style sheet sets .${name} in var(--font-text)`);
    }
  }

  return { errors, notes, pages, inline, fonts, characters: count };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { errors, notes, pages, inline, fonts, characters } = await check();
  if (errors.length) {
    console.error(`Fonts: ${errors.length} problem${errors.length === 1 ? '' : 's'}`);
    for (const error of errors) console.error(`  - ${error}`);
    process.exitCode = 1;
  } else {
    console.log(`Fonts: every character has its font (${LANGS.map(lang => `${lang} ${characters[lang]}`).join(', ')} characters, counted per use; ${fonts.length} fonts).`);
  }
  for (const { page, bytes, files } of pages) console.log(`  ${page.padEnd(24)}${kb(bytes).padStart(9)}  ${files.join(', ')}`);
  if (pages.length) console.log(`  inlined in fonts.css    ${kb(inline).padStart(9)}  on every page`);
  for (const note of notes) console.log(`  note: ${note}`);
}
