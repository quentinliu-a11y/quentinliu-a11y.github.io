// Does the résumé on the site say what the résumé says?
//
//   node tools/check-resume.mjs --text <cv-text.md>
//
// Compares assets/js/content/resume.js, line by line, with a text export of the résumé that
// is kept outside the repository. A sentence that is missing, one that is not in the
// résumé, a changed word, another link, and bold or italic in another place inside a bullet
// are all reported. (A title is bold and a subtitle italic by their place; that is not compared.)
// Exit code 0: the same. 1: differences (listed). 2: the comparison could not be made.
//
// The export marks **bold**, *italic*, [text](address) and bullets ("- "); "‖" stands for
// the gap between a title and its right-aligned date. Everything before the first line that
// starts with "**" is a note about the export and is skipped. A line like "**EDUCATION",
// with its bold never closed, is a section heading.
//
// Before comparing, both sides are tidied the way the site may tidy the résumé, and in no
// other way: runs of spaces become one space, and a hyphen or en dash with a space on either
// side (the one in a date range) becomes " – ". Section headings are compared without regard
// to capitals, because the résumé prints them in capitals and the site stores "Education".

import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const GAP = '‖';
const tidy = text => text.replace(/[ \t]+/g, ' ').replace(/ [-–] /g, ' – ').trim();

/** One line of the export as pieces: { text, bold?, italic?, href? }. An unpaired * stays in the text. */
export function parseInline(line) {
  const pieces = [];
  const push = (text, style = {}) => {
    const last = pieces.at(-1);
    if (last && !style.bold && !style.italic && !style.href && !last.bold && !last.italic && !last.href) last.text += text;
    else pieces.push({ text, ...style });
  };
  let at = 0;
  while (at < line.length) {
    const rest = line.slice(at);
    const link = /^\[([^\]]+)\]\(([^)\s]+)\)/.exec(rest);
    if (link) { push(link[1], { href: link[2] }); at += link[0].length; continue; }
    if (rest.startsWith('**')) {
      const end = rest.indexOf('**', 2);
      if (end > 2) { push(rest.slice(2, end), { bold: true }); at += end + 2; continue; }
      push('**'); at += 2; continue;
    }
    if (rest[0] === '*') {
      const end = /^\*([^*]+)\*(?!\*)/.exec(rest);
      if (end) { push(end[1], { italic: true }); at += end[0].length; continue; }
    }
    push(rest[0]); at += 1;
  }
  return pieces;
}

const plainOf = pieces => pieces.map(piece => piece.text).join('');
/** The wording with bold and italic written out; a space at the edge of a marked piece goes outside the marks. */
const markedOf = pieces => tidy(pieces.map(piece => {
  if (!piece.bold && !piece.italic) return piece.text;
  const mark = piece.bold ? '**' : '*';
  const [, lead, core, trail] = /^(\s*)(.*?)(\s*)$/s.exec(piece.text);
  return `${lead}${mark}${core}${mark}${trail}`;
}).join(''));

/**
 * The export as comparable lines:
 *   { kind: 'heading' | 'line' | 'bullet', text, marked, links }
 * `text` is the tidied wording, `marked` the same with bold and italic written out,
 * `links` the addresses of the links on the line.
 */
export function referenceLines(markdown) {
  const lines = [];
  let started = false;
  for (const raw of markdown.replace(/^\ufeff/, '').split(/\r?\n/)) {
    const line = raw.trim();
    if (!started && !line.startsWith('**')) continue;
    started = true;
    if (line === '') continue;
    const heading = /^\*\*([^*]+)$/.exec(line);
    if (heading) { lines.push({ kind: 'heading', text: tidy(heading[1]).toUpperCase(), marked: null, links: [] }); continue; }
    const bullet = /^-\s+(.*)$/.exec(line);
    const pieces = parseInline(bullet ? bullet[1] : line);
    lines.push({
      kind: bullet ? 'bullet' : 'line',
      text: tidy(plainOf(pieces)),
      marked: markedOf(pieces),
      links: pieces.filter(piece => piece.href).map(piece => piece.href),
    });
  }
  return lines;
}

const richMarked = rich => markedOf(rich.map(piece => (typeof piece === 'string' ? { text: piece } : piece)));
const richPlain = rich => rich.map(piece => (typeof piece === 'string' ? piece : piece.text)).join('');

/**
 * The module as the lines the export should have, in the same form as referenceLines.
 * `marked` is null where bold or italic is not the module's to decide: a title is bold and a
 * subtitle italic by their place, whatever the export marks.
 */
export function resumeLines(resume) {
  const lines = [];
  const add = (kind, text, { marked = null, links = [], where }) => lines.push({ kind, text: tidy(text), marked, links, where });
  add('line', resume.name, { where: 'name' });
  add('line', resume.contact.map(item => `${item.label}: ${item.text}`).join(' | '), { links: resume.contact.map(item => item.href), where: 'contact' });
  for (const section of resume.sections) {
    lines.push({ kind: 'heading', text: tidy(section.title).toUpperCase(), marked: null, links: [], where: `${section.id}: title` });
    for (const [position, entry] of section.entries.entries()) {
      const where = `${section.id}: ${entry.title || `entry ${position + 1}`}`;
      const title = [entry.marker, entry.title].filter(Boolean).join(' ');
      if (entry.title && entry.text) {
        // "Software: SolidWorks, …": a named line of text is one bullet
        add('bullet', `${title}: ${richPlain(entry.text)}`, { where });
      } else {
        if (entry.title && entry.date) add('line', `${title} ${GAP} ${entry.date}`, { where });
        else if (entry.title && entry.subtitle) add('line', `${title} – ${entry.subtitle}`, { where });
        else if (entry.title) add('line', title, { where });
        if (entry.subtitle && (entry.date || !entry.title)) add('line', entry.subtitle, { where: `${where}, subtitle` });
        if (entry.text) add('bullet', richPlain(entry.text), { marked: richMarked(entry.text), where: `${where}, text` });
      }
      for (const [p, point] of (entry.points ?? []).entries()) add('bullet', richPlain(point), { marked: richMarked(point), where: `${where}, point ${p + 1}` });
    }
  }
  return lines;
}

/** Longest common subsequence of two lists of keys, as pairs of indices. */
function align(a, b) {
  const rows = a.length + 1;
  const cols = b.length + 1;
  const table = Array.from({ length: rows }, () => new Uint16Array(cols));
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) table[i][j] = a[i] === b[j] ? table[i + 1][j + 1] + 1 : Math.max(table[i + 1][j], table[i][j + 1]);
  }
  const pairs = [];
  for (let i = 0, j = 0; i < a.length && j < b.length;) {
    if (a[i] === b[j]) { pairs.push([i, j]); i++; j++; } else if (table[i + 1][j] >= table[i][j + 1]) i++; else j++;
  }
  return pairs;
}

const firstDifference = (a, b) => { let i = 0; while (i < a.length && i < b.length && a[i] === b[i]) i++; return i; };
const around = (text, at) => `${at > 20 ? '…' : ''}${text.slice(Math.max(0, at - 20), at + 40)}${at + 40 < text.length ? '…' : ''}`;

/**
 * Differences between the module and the export, as readable sentences. Empty when the
 * module says exactly what the export says.
 */
export function compareResume(resume, markdown) {
  const mine = resumeLines(resume);
  const theirs = referenceLines(markdown);
  const key = line => `${line.kind}\u0000${line.text}`;
  const pairs = align(mine.map(key), theirs.map(key));
  const differences = [];
  const show = line => `${line.kind === 'bullet' ? '- ' : ''}${line.text}`;

  let i = 0;
  let j = 0;
  for (const [pi, pj] of [...pairs, [mine.length, theirs.length]]) {
    // Between two matching lines: what only one side has. Pair them up as changes while both have some.
    const extra = mine.slice(i, pi);
    const missing = theirs.slice(j, pj);
    while (extra.length && missing.length) {
      const m = extra.shift();
      const t = missing.shift();
      const at = firstDifference(m.text, t.text);
      differences.push(`changed (${m.where}):\n      résumé: ${around(show(t), at + (t.kind === 'bullet' ? 2 : 0))}\n      site:   ${around(show(m), at + (m.kind === 'bullet' ? 2 : 0))}`);
    }
    for (const m of extra) differences.push(`not in the résumé (${m.where}): ${show(m)}`);
    for (const t of missing) differences.push(`missing on the site: ${show(t)}`);
    if (pi < mine.length) {
      const m = mine[pi];
      const t = theirs[pj];
      if (m.marked !== null && m.marked !== t.marked) differences.push(`bold or italic differs (${m.where}):\n      résumé: ${t.marked}\n      site:   ${m.marked}`);
      if (m.links.join(' ') !== t.links.join(' ') && (m.links.length || t.links.length)) {
        differences.push(`links differ (${m.where}):\n      résumé: ${t.links.join(' ') || '(none)'}\n      site:   ${m.links.join(' ') || '(none)'}`);
      }
    }
    i = pi + 1;
    j = pj + 1;
  }
  return differences;
}

async function main(argv) {
  const at = argv.indexOf('--text');
  if (at < 0 || !argv[at + 1]) throw new Error('Give the text export of the résumé with --text <file.md>');
  const markdown = await readFile(argv[at + 1], 'utf8');
  const { RESUME } = await import(new URL('../assets/js/content/resume.js', import.meta.url));
  const reference = referenceLines(markdown);
  if (reference.length === 0) throw new Error('The text export holds no résumé (no line starts with "**")');
  const differences = compareResume(RESUME, markdown);
  if (differences.length === 0) {
    const bullets = reference.filter(line => line.kind === 'bullet').length;
    console.log(`The résumé on the site matches the text export: ${reference.length} lines (${reference.filter(line => line.kind === 'heading').length} headings, ${bullets} bullets), word for word; bold and italic inside the bullets and the citation too.`);
    return;
  }
  console.error(`The résumé on the site differs from the text export in ${differences.length} place(s):`);
  for (const difference of differences) console.error(`  - ${difference}`);
  process.exit(1);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2)).catch(error => { console.error(error.message); process.exit(2); });
}
