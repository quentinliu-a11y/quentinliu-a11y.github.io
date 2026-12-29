// Which text does the site show, in which language, and in which font?
//
//   node tools/font-text.mjs           a summary: characters per language and use
//   node tools/font-text.mjs --json    the same as data, read by tools/build-fonts.py
//
// tools/build-fonts.py cuts the font files down to the characters found here, and
// tools/check-fonts.mjs checks the files against them. Nobody keeps a list of characters by
// hand: when a text changes, run tools/build-fonts.py again.
//
// WHERE THE TEXT COMES FROM
//
//   assets/js/content/*.js   every module in the directory, every export, every string in it,
//                            however deep. A new file or a new key is picked up by itself.
//   assets/js/figures/*.js   the `data` export of every figure: the texts on the A3 sheets
//   *.html in the root       the text written into the pages themselves (inside <body>)
//   dates                    the twelve month names as assets/js/lib/guestbook.js writes them
//                            ("2026年12月29日"), which no file contains
//   the scripts              Chinese characters and Chinese punctuation inside the string
//                            literals of assets/js/** (outside content/ and figures/), such as
//                            the "月" and "日" that a function puts around numbers. Comments are
//                            not read. Other characters in scripts are not collected: there is
//                            no telling which of them reach the page, and the Latin range of
//                            the fonts is fixed and generous. A character written as an escape
//                            (\u6708) is not seen either.
//   assets/css/*.css         the strings of `content:` declarations
//
// Left out: addresses and file names (the keys href, link, url, src, srcset, pdf, file), the
// markup of drawings (key svg: formulas there use system fonts, typography.md §11), everything
// in brand.js except the two words, and what visitors write in the guestbook (it is set in
// system fonts, typography.md §6.3).
//
// WHICH LANGUAGE
//
//   An object whose keys are all languages ({ zh, en, de }) gives each language its own text.
//   A string outside such an object is shown in all three languages, except
//     - the résumé (content/resume.js): English, set as English on every page;
//     - `brief` of a figure: Chinese only (lib/figure-build.js reads it for Chinese);
//     - `label` in LANGUAGE_NAMES: an aria-label, counted for its own language only.
//   The other names in LANGUAGE_NAMES are shown on every page. Their Chinese characters are
//   the only ones an English or German page may contain; they get a font file of their own.
//
// WHICH FONT (docs/design/typography.md §4 and §5). Each text has one or more uses:
//
//   ui        interface, headings, text on figures       var(--font-ui)
//   text      content sentences                          var(--font-text)
//   display   the question on the home page and the      var(--font-display) in English and
//             "coming soon" heading                      German, var(--font-ui) in Chinese
//   hello     the word of the opening                    "Site Hello"
//   name      the name in the header                     "Site Name"
//
//   Everything is `ui` unless a rule below says otherwise. So a text that nobody has
//   classified ends up in the interface fonts; if the style sheet sets it in var(--font-text),
//   tools/check-fonts.mjs notices (it compares TEXT_CLASSES with the style sheets).
//
//     text      strings.js   soon.body                         .soon-body
//                            resume.note, guestbook.note       .x-note
//                            guestbook.empty.text, guestbook.limited.text,
//                            guestbook.error.text              .gb-sub
//                            guestbook.stale, guestbook.staleLimited   .gb-notice
//                            guestbook.partial                 .gb-tail-text
//               projects.js  summary, facts                    .p-sum, .facts
//               notes.js     flaw, fix                         .n-flaw, .n-fix
//     display   strings.js   home.question, soon.title         .q, .soon h1
//     hello     brand.js     BRAND.hello.text
//     name      brand.js     BRAND.name.text; resume.js RESUME.name (also `ui`, see below)
//     ui+text   videos.js    desc (read out only today; a sentence, so content once shown)
//
//   The name at the top of the résumé is counted for both `ui` and `name`, so that either
//   font can be used for it (typography.md §11 suggests "Site Name").

import { readFile, readdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

export const LANGS = ['zh', 'en', 'de'];
export const USES = ['ui', 'text', 'display', 'hello', 'name'];

/** The classes that site.css sets in var(--font-text) (typography.md §5, and the same rule on the
 *  résumé and the guestbook). Keep in step with the rules below. */
export const TEXT_CLASSES = ['p-sum', 'facts', 'soon-body', 'n-flaw', 'n-fix', 'x-note', 'gb-sub', 'gb-notice', 'gb-tail-text'];

const DISPLAY_STRINGS = ['home.question', 'soon.title'];
const TEXT_STRINGS = ['soon.body', 'resume.note', 'guestbook.note', 'guestbook.empty.text', 'guestbook.limited.text',
  'guestbook.error.text', 'guestbook.stale', 'guestbook.staleLimited', 'guestbook.partial'];
const ADDRESS_KEYS = new Set(['href', 'link', 'url', 'src', 'srcset', 'pdf', 'file']);

const HAN = /\p{Script=Han}/u;
export const isHan = char => HAN.test(char);

/**
 * The rules. `file` is relative to the root, `path` the keys that lead to the string
 * (export name first; the language key is not part of it).
 * @returns {{ uses?: string[], lang?: string, skip?: boolean }}
 */
export function classify(file, path) {
  const name = file.split('/').pop();
  const has = key => path.includes(key);
  if (file.startsWith('assets/js/figures/')) return { uses: ['ui'], lang: path[1] === 'brief' && path.length === 2 ? 'zh' : undefined };
  if (!file.startsWith('assets/js/content/')) return { uses: ['ui'] };
  switch (name) {
    case 'strings.js':
      if (path[0] === 'STRINGS' && DISPLAY_STRINGS.includes(path[1])) return { uses: ['display'] };
      if (path[0] === 'STRINGS' && TEXT_STRINGS.includes(path[1])) return { uses: ['text'] };
      return { uses: ['ui'] };
    case 'projects.js': return { uses: has('summary') || has('facts') ? ['text'] : ['ui'] };
    case 'notes.js': return { uses: has('flaw') || has('fix') ? ['text'] : ['ui'] };
    case 'videos.js': return { uses: has('desc') ? ['ui', 'text'] : ['ui'] };
    case 'resume.js': return { uses: path.join('.') === 'RESUME.name' ? ['ui', 'name'] : ['ui'], lang: 'en' };
    case 'brand.js':
      if (path.join('.') === 'BRAND.hello.text') return { uses: ['hello'] };
      if (path.join('.') === 'BRAND.name.text') return { uses: ['name'] };
      return { skip: true };
    default: return { uses: ['ui'] };
  }
}

/** Every string in `value`, with the keys that lead to it and the language it is written in. */
export function walk(value, visit, path = [], lang = null) {
  if (typeof value === 'string') { visit(value, path, lang); return; }
  if (Array.isArray(value)) { value.forEach((item, i) => walk(item, visit, [...path, i], lang)); return; }
  if (!value || typeof value !== 'object') return;
  const keys = Object.keys(value);
  const byLanguage = keys.length > 0 && keys.every(key => LANGS.includes(key));
  for (const key of keys) {
    if (byLanguage) walk(value[key], visit, path, key);
    else if (!ADDRESS_KEYS.has(key) && key !== 'svg') walk(value[key], visit, [...path, key], lang);
  }
}

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0', shy: '\u00ad' };

/**
 * The text nodes of a page, and the placeholders of its form fields.
 * `open` is the tag right in front of a text, when that is an opening tag.
 * @returns {{ text: string, open: string|null }[]}
 */
export function htmlTexts(html, problems = [], file = 'page') {
  const body = (html.match(/<body\b[^>]*>([\s\S]*)<\/body>/i)?.[1] ?? html)
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<(script|style|svg)\b[\s\S]*?<\/\1\s*>/gi, '<x-removed>');
  const decode = text => text.replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (all, code) => {
    if (/^#x/i.test(code)) return String.fromCodePoint(parseInt(code.slice(2), 16));
    if (code[0] === '#') return String.fromCodePoint(Number(code.slice(1)));
    if (code in ENTITIES) return ENTITIES[code];
    problems.push(`${file}: the entity ${all} is not understood here; write the character itself`);
    return all;
  });
  const out = [];
  let open = null;
  for (const token of body.split(/(<[^>]*>)/)) {
    if (token.startsWith('<')) {
      open = /^<[a-z]/i.test(token) ? token : null;
      const placeholder = token.match(/\splaceholder="([^"]*)"/i);
      if (placeholder?.[1].trim()) out.push({ text: decode(placeholder[1]), open: null });
    } else {
      if (token.trim()) out.push({ text: decode(token), open });
      open = null;
    }
  }
  return out;
}

const REGEX_AFTER_WORD = new Set(['return', 'typeof', 'case', 'in', 'of', 'delete', 'void', 'throw', 'new', 'do', 'else', 'yield', 'await']);

/**
 * The string and template literals of a script, without comments and regular expressions.
 * Not a parser: good enough to tell a literal from a comment.
 * @returns {{ text: string, line: number }[]}  the raw text between the quotes (escapes are not resolved)
 */
export function codeStrings(source) {
  const out = [];
  const end = source.length;
  let i = 0;
  let line = 1;
  let prev = '';   // the last character of code that was not white space
  let word = '';   // the identifier it belongs to, if any

  function string(quote) {
    const at = line;
    let text = '';
    while (i < end) {
      const c = source[i];
      if (c === '\\') { if (source[i + 1] === '\n') line++; text += source.slice(i, i + 2); i += 2; continue; }
      if (c === '\n') line++;
      if (quote === '`' && c === '$' && source[i + 1] === '{') { i += 2; out.push({ text, line: at }); text = ''; code(true); continue; }
      i++;
      if (c === quote) break;
      text += c;
    }
    out.push({ text, line: at });
  }

  function regex() {
    const start = i++;
    let inClass = false;
    while (i < end && source[i] !== '\n') {
      const c = source[i];
      if (c === '\\') { i += 2; continue; }
      if (c === '[') inClass = true;
      else if (c === ']') inClass = false;
      else if (c === '/' && !inClass) { i++; return; }
      i++;
    }
    i = start + 1; // no closing slash on the line: it was a division after all
  }

  function code(inTemplate) {
    let depth = 0;
    let gap = true;
    while (i < end) {
      const c = source[i];
      const next = source[i + 1];
      if (c === '\n') { line++; i++; gap = true; continue; }
      if (c === '/' && next === '/') { while (i < end && source[i] !== '\n') i++; continue; }
      if (c === '/' && next === '*') {
        const close = source.indexOf('*/', i + 2);
        const stop = close < 0 ? end : close + 2;
        line += source.slice(i, stop).split('\n').length - 1;
        i = stop; gap = true;
        continue;
      }
      if (c === '"' || c === "'" || c === '`') { i++; string(c); prev = ')'; word = ''; gap = true; continue; }
      if (c === '/') {
        const operand = prev === ')' || prev === ']' || prev === '}' || (/[\w$]/.test(prev) && !REGEX_AFTER_WORD.has(word));
        if (operand) i++; else regex();
        prev = operand ? '/' : ')'; word = ''; gap = true;
        continue;
      }
      if (inTemplate && c === '{') depth++;
      if (inTemplate && c === '}') { if (depth === 0) { i++; return; } depth--; }
      if (/\s/.test(c)) gap = true;
      else {
        word = /[\w$]/.test(c) ? (gap || !/[\w$]/.test(prev) ? c : word + c) : '';
        prev = c; gap = false;
      }
      i++;
    }
  }

  code(false);
  return out;
}

/** The strings of the `content:` declarations of a style sheet, with their escapes resolved. */
export function cssContentStrings(css) {
  const out = [];
  const plain = css.replace(/\/\*[\s\S]*?\*\//g, '');
  for (const declaration of plain.matchAll(/(?<![-\w])content\s*:\s*([^;}]*)/g)) {
    for (const quoted of declaration[1].matchAll(/"((?:[^"\\]|\\.)*)"|'((?:[^'\\]|\\.)*)'/g)) {
      const text = (quoted[1] ?? quoted[2]).replace(/\\([0-9a-f]{1,6})\s?|\\(.)/gi, (_, hex, char) => (hex ? String.fromCodePoint(parseInt(hex, 16)) : char));
      if (text) out.push(text);
    }
  }
  return out;
}

const CJK = /[\p{Script=Han}\u3000-\u303f\uff00-\uffef]/gu;

async function list(root, dir, pattern) {
  const names = await readdir(new URL(dir, root)).catch(() => []);
  return names.filter(name => pattern.test(name)).sort().map(name => dir + name);
}

async function listDeep(root, dir, pattern, skip) {
  const entries = await readdir(new URL(dir, root), { withFileTypes: true }).catch(() => []);
  const out = [];
  for (const entry of entries.sort((a, b) => (a.name < b.name ? -1 : 1))) {
    const path = dir + entry.name;
    if (entry.isDirectory()) { if (!skip.includes(`${path}/`)) out.push(...await listDeep(root, `${path}/`, pattern, skip)); }
    else if (pattern.test(entry.name)) out.push(path);
  }
  return out;
}

/**
 * Everything the site shows.
 * @param {URL} [root]  the repository
 * @returns {Promise<{ items: { lang: string, use: string, where: string, text: string }[],
 *                     label: string, sources: string[], problems: string[] }>}
 *   `label`: the Chinese characters that every page shows (the language switcher).
 */
export async function collect(root = new URL('../', import.meta.url)) {
  const items = [];
  const problems = [];
  const sources = [];
  const add = (langs, uses, where, text) => {
    for (const lang of langs) for (const use of uses) items.push({ lang, use, where, text });
  };
  const visitor = file => (text, path, lang) => {
    const rule = classify(file, path);
    if (rule.skip) return;
    const langs = lang ? [lang] : rule.lang ? [rule.lang] : LANGS;
    add(langs, rule.uses, `${file} › ${path.join(' › ')}${lang ? ` (${lang})` : ''}`, text);
  };

  let label = '';
  for (const file of await list(root, 'assets/js/content/', /\.js$/)) {
    sources.push(file);
    const module = await import(new URL(file, root));
    for (const [name, value] of Object.entries(module)) {
      if (file.endsWith('/strings.js') && name === 'LANGUAGE_NAMES') {
        // The switcher: every name on every page, written in its own language.
        for (const [own, names] of Object.entries(value)) {
          for (const [key, text] of Object.entries(names)) {
            if (typeof text !== 'string') continue;
            const where = `${file} › LANGUAGE_NAMES › ${own} › ${key}`;
            if (key === 'label') add([own], ['ui'], where, text);
            else { add(LANGS, ['ui'], where, text); label += [...text].filter(isHan).join(''); }
          }
        }
      } else walk(value, visitor(file), [name]);
    }
  }

  for (const file of await list(root, 'assets/js/figures/', /\.js$/)) {
    const module = await import(new URL(file, root));
    if (!module.data) continue; // a figure without data has no text (blank.js)
    sources.push(file);
    walk(module.data, visitor(file), ['data']);
  }

  // Pages: until the scripts have run, a page shows the English text written into it.
  let strings = null;
  try { ({ STRINGS: strings } = await import(new URL('assets/js/content/strings.js', root))); } catch { /* reported above */ }
  for (const file of await list(root, '', /\.html$/)) {
    sources.push(file);
    for (const { text, open } of htmlTexts(await readFile(new URL(file, root), 'utf8'), problems, file)) {
      const key = open?.match(/\sdata-t="([^"]+)"/)?.[1];
      const brand = open?.match(/\sdata-brand="([^"]+)"/)?.[1];
      const where = `${file} › "${text.trim().slice(0, 40)}"`;
      if (brand === 'hello' || brand === 'name') add(LANGS, [brand], where, text);
      else if (key && strings?.[key]) add(['en'], classify('assets/js/content/strings.js', ['STRINGS', key]).uses, where, text);
      else add(LANGS, ['ui'], where, text);
    }
  }

  // Dates are written by the browser: take the words from the function the site uses.
  const guestbook = await import(new URL('assets/js/lib/guestbook.js', root)).catch(() => null);
  if (typeof guestbook?.formatDate === 'function') {
    sources.push('assets/js/lib/guestbook.js (formatDate)');
    for (const lang of LANGS) {
      for (let month = 0; month < 12; month++) {
        add([lang], ['ui'], `dates, as assets/js/lib/guestbook.js writes them (${lang})`,
          guestbook.formatDate(new Date(Date.UTC(2026, month, 28, 12)), lang, { timeZone: 'UTC' }));
      }
    }
  }

  // What the scripts themselves write: Chinese characters in their string literals.
  const scripts = await listDeep(root, 'assets/js/', /\.js$/, ['assets/js/content/', 'assets/js/figures/']);
  if (scripts.length) sources.push('assets/js/** (string literals)');
  for (const file of scripts) {
    for (const { text, line } of codeStrings(await readFile(new URL(file, root), 'utf8'))) {
      const chars = text.match(CJK);
      if (chars) add(['zh'], ['ui'], `${file}, line ${line}`, chars.join(''));
    }
  }

  // Text that a style sheet writes into the page. fonts.css is generated and has none.
  for (const file of await list(root, 'assets/css/', /\.css$/)) {
    if (file.endsWith('/fonts.css')) continue;
    sources.push(`${file} (content)`);
    for (const text of cssContentStrings(await readFile(new URL(file, root), 'utf8'))) {
      const chinese = (text.match(CJK) ?? []).join('');
      const rest = text.replace(CJK, '');
      if (chinese) add(['zh'], ['ui'], `${file} › content: "${text}"`, chinese);
      if (rest) add(LANGS, ['ui'], `${file} › content: "${text}"`, rest);
    }
  }

  label = [...new Set(label)].sort().join('');
  return { items, label, sources, problems };
}

const codePoint = char => `U+${char.codePointAt(0).toString(16).toUpperCase().padStart(4, '0')}`;
export { codePoint };

/**
 * The characters of each language and use, and where each of them occurs first.
 * @returns {{ sets: object, where: object, label: string, sources: string[], problems: string[], items: number }}
 */
export function summarize({ items, label, sources, problems }) {
  const sets = {};
  const where = {};
  for (const { lang, use, text, where: place } of items) {
    const seen = ((where[lang] ??= {})[use] ??= {});
    for (const char of text) {
      if (char === '\n' || char === '\r' || char === '\t') continue; // line breaks are not drawn
      seen[char] ??= place;
    }
  }
  for (const lang of Object.keys(where)) {
    sets[lang] = {};
    for (const use of Object.keys(where[lang])) sets[lang][use] = Object.keys(where[lang][use]).sort().join('');
  }
  return { sets, where, label, sources, problems, items: items.length };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const summary = summarize(await collect());
  if (process.argv.includes('--json')) {
    process.stdout.write(JSON.stringify(summary));
  } else {
    console.log(`${summary.items} texts from ${summary.sources.length} sources`);
    for (const lang of LANGS) {
      for (const use of USES) {
        const chars = [...(summary.sets[lang]?.[use] ?? '')];
        if (chars.length) console.log(`  ${lang} ${use.padEnd(8)}${String(chars.length).padStart(5)} characters, ${chars.filter(isHan).length} of them Chinese`);
      }
    }
    console.log(`  on every page: ${summary.label}`);
    for (const problem of summary.problems) console.error(`  ! ${problem}`);
  }
  if (summary.problems.length) process.exitCode = 1;
}
