// Take the proof-read "flaws and fixes" texts, one Markdown file per language, and write them
// into assets/js/content/notes.js: the one place the site keeps them.
//
//   node tools/import-notes.mjs --zh <file.md> --en <file.md> --de <file.md>
//   node tools/import-notes.mjs --zh <file.md> --en <file.md> --de <file.md> --check
//
// Nothing is typed over by hand, so non-breaking spaces and hyphens arrive as the proofreaders
// wrote them. With --check nothing is written; the exit code says whether the file is in step.
//
// What is read from each file, and nothing else:
//
//   ## unicycle …            a heading that starts with a project id opens that project
//   U1   or   **U1**         a line with a letter and a number opens a note
//   - <label>: <sentence>    the next two list items are its flaw and its fix, in that order
//
// Any other heading closes the project, so tables, remarks and change lists further down are
// ignored. The label may be in any language, with ":" or "：".

import { readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { LANGS } from '../assets/js/lib/i18n.js';
import { PROJECTS } from './sync-figures.mjs';

export const TARGET = 'assets/js/content/notes.js';
const PARTS = ['flaw', 'fix'];

/**
 * @param {string} markdown
 * @param {string[]} projectIds
 * @returns {Record<string, { id: string, flaw: string, fix: string }[]>}
 */
export function parseNotes(markdown, projectIds) {
  const notes = {};
  const labels = [new Set(), new Set()];
  let project = null;
  let note = null;
  const closeNote = line => {
    if (note && note.parts.length < PARTS.length) throw new Error(`line ${line}: note ${note.id} has ${note.parts.length} of its two sentences`);
    note = null;
  };
  const lines = markdown.replace(/^\ufeff/, '').split(/\r?\n/);
  for (const [index, raw] of lines.entries()) {
    const number = index + 1;
    const line = raw.replace(/^[ \t]+|[ \t]+$/g, ''); // not \s: a non-breaking space is content
    const heading = /^#{1,6}[ \t]+(.*)$/.exec(line);
    if (heading) {
      closeNote(number);
      const name = /^[a-z][a-z0-9-]*/.exec(heading[1])?.[0];
      project = projectIds.includes(name) ? name : null;
      if (project) {
        if (notes[project]) throw new Error(`line ${number}: project ${project} appears twice`);
        notes[project] = [];
      }
      continue;
    }
    if (!project) continue;
    const opener = /^\**([A-Z]\d+)\**$/.exec(line);
    if (opener) {
      closeNote(number);
      if (Object.values(notes).some(list => list.some(n => n.id === opener[1]))) throw new Error(`line ${number}: note ${opener[1]} appears twice`);
      note = { id: opener[1], parts: [] };
      notes[project].push(note);
      continue;
    }
    const item = /^-[ \t]+([^:：]{1,24})[:：][ \t]*(.*)$/.exec(line);
    if (item && note && note.parts.length < PARTS.length) {
      if (item[2] === '') throw new Error(`line ${number}: note ${note.id} has an empty sentence`);
      labels[note.parts.length].add(item[1]);
      note.parts.push(item[2]);
    }
  }
  closeNote(lines.length);
  // The same label must open every flaw, and another one every fix: a pair written the other
  // way round would otherwise go unnoticed.
  if (labels[0].size > 1 || labels[1].size > 1 || [...labels[0]].some(label => labels[1].has(label))) {
    throw new Error(`the labels are not used consistently: first sentence ${[...labels[0]].join(' / ')}, second sentence ${[...labels[1]].join(' / ')}`);
  }
  return Object.fromEntries(Object.entries(notes).map(([id, list]) =>
    [id, list.map(n => ({ id: n.id, flaw: n.parts[0], fix: n.parts[1] }))]));
}

/** Put the languages side by side. They must hold the same notes in the same order. */
export function mergeNotes(byLang, projectIds) {
  const merged = {};
  const [base, ...others] = LANGS;
  for (const project of projectIds) {
    const list = byLang[base][project];
    if (!list) throw new Error(`${base}: no notes for ${project}`);
    const order = list.map(n => n.id).join(' ');
    for (const lang of others) {
      const theirs = (byLang[lang][project] ?? []).map(n => n.id).join(' ');
      if (theirs !== order) throw new Error(`${project}: ${lang} has the notes "${theirs}", ${base} has "${order}"`);
    }
    merged[project] = list.map((note, i) => ({
      id: note.id,
      ...Object.fromEntries(PARTS.map(part => [part, Object.fromEntries(LANGS.map(lang => [lang, byLang[lang][project][i][part]]))])),
    }));
  }
  return merged;
}

/** The module text. */
export function notesModule(notes) {
  const q = value => JSON.stringify(value);
  const lines = [
    '// Flaws and fixes: for every project, what went wrong and how to put it right.',
    '// This file is the only copy on the site.',
    '//',
    '// Written by tools/import-notes.mjs from the proof-read texts, one sentence per language.',
    '// To correct a sentence, change it in the proof-read text and import again; do not retype',
    '// it here, the texts contain non-breaking spaces and hyphens that look like ordinary ones.',
    '//',
    '//   id     the proofreaders\' name for the pair; not shown',
    '//   flaw   what was wrong          fix   what to do about it',
    '',
    'export const NOTES = {',
  ];
  for (const [project, list] of Object.entries(notes)) {
    lines.push(`  ${q(project)}: [`);
    for (const note of list) {
      lines.push('    {', `      id: ${q(note.id)},`);
      for (const part of PARTS) {
        lines.push(`      ${part}: {`, ...LANGS.map(lang => `        ${lang}: ${q(note[part][lang])},`), '      },');
      }
      lines.push('    },');
    }
    lines.push('  ],');
  }
  lines.push('};', '');
  return lines.join('\n');
}

async function main(argv) {
  const check = argv.includes('--check');
  const files = {};
  for (const lang of LANGS) {
    const at = argv.indexOf(`--${lang}`);
    if (at < 0 || !argv[at + 1]) throw new Error(`Give the ${lang} text with --${lang} <file.md>`);
    files[lang] = argv[at + 1];
  }
  const ids = PROJECTS.map(([id]) => id);
  const byLang = {};
  for (const lang of LANGS) {
    try { byLang[lang] = parseNotes(await readFile(files[lang], 'utf8'), ids); }
    catch (error) { throw new Error(`${lang}: ${error.message}`); }
  }
  const notes = mergeNotes(byLang, ids);
  const content = notesModule(notes);
  const target = new URL(`../${TARGET}`, import.meta.url);
  const count = Object.values(notes).reduce((sum, list) => sum + list.length, 0);
  const summary = `${count} notes in ${Object.keys(notes).length} projects (${Object.entries(notes).map(([id, list]) => `${id} ${list.length}`).join(', ')})`;
  const current = await readFile(target, 'utf8').catch(() => null);
  if (check) {
    if (current === content) { console.log(`${TARGET} matches the proof-read texts: ${summary}.`); return; }
    console.error(`${TARGET} is behind the proof-read texts (run again without --check).`);
    process.exit(1);
  }
  if (current === content) { console.log(`unchanged  ${TARGET}: ${summary}.`); return; }
  await writeFile(target, content);
  console.log(`wrote  ${TARGET}: ${summary}.`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2)).catch(error => { console.error(error.message); process.exit(2); });
}
