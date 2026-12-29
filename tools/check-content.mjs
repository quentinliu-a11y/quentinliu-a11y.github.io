// Is the content ready to go live?
//
//   node tools/check-content.mjs
//
// Fails (exit code 1) while
//   - the project list or the interface strings are malformed,
//   - a project still carries placeholder content (fields listed under `placeholder`, or no figure),
//   - the generated files are behind the layout data (then: node tools/sync-figures.mjs),
//   - a project has no "flaws and fixes" notes, too few or too many, or a sentence is missing
//     in one language (assets/js/content/notes.js, written by tools/import-notes.mjs),
//   - a demo video is listed without its file or its cover, runs for another time than the
//     data says, has a sound track, or lacks a caption in one language
//     (assets/js/content/videos.js, files in assets/video/),
//   - the guestbook's repository is missing or malformed (assets/js/content/guestbook.js),
//   - the résumé is malformed, links to a project that does not exist, names a PDF that is not
//     there, or contains what looks like a telephone number or a street address
//     (assets/js/content/resume.js; the site shows the version without them),
//   - an illustration of a figure has not been delivered or prepared
//     (then: python tools/build_figure_assets.py). This is reported under its own heading,
//     because it is the one thing that waits for somebody else.
// Links without an address do not fail the check: they are not shown. They are listed.
// So are notes and captions longer than the budget of the visual spec, and a guestbook that
// has no issue number yet: the site then says the guestbook is not open and requests nothing.
//
// What the figures look like in a browser (overflow, overlap) is a separate check:
// node tools/check-figures.mjs
// Whether the résumé still says what the résumé document says is another:
// node tools/check-resume.mjs --text <text export of the résumé>

import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { PROJECTS } from '../assets/js/content/projects.js';
import { STRINGS } from '../assets/js/content/strings.js';
import { FIGURE_ASSETS } from '../assets/js/content/figure-assets.js';
import { NOTES } from '../assets/js/content/notes.js';
import { VIDEOS } from '../assets/js/content/videos.js';
import { GUESTBOOK } from '../assets/js/content/guestbook.js';
import { RESUME } from '../assets/js/content/resume.js';
import { validateStrings } from '../assets/js/lib/i18n.js';
import { validateProjects, findPlaceholders, hiddenLinks, figurePath } from '../assets/js/lib/projects.js';
import { validateNotes, validateVideos, overBudget, videoFiles } from '../assets/js/lib/extras.js';
import { validateConfig, isOpen, writeUrl } from '../assets/js/lib/guestbook.js';
import { validateResume, privateDetails, projectEntries } from '../assets/js/lib/resume.js';
import { generate } from './sync-figures.mjs';
import { mp4Info } from './mp4-info.mjs';

const root = new URL('../', import.meta.url);
const ids = PROJECTS.map(p => p.id);
const errors = [...validateStrings(STRINGS), ...validateProjects(PROJECTS), ...validateNotes(NOTES, ids), ...validateVideos(VIDEOS, ids), ...validateConfig(GUESTBOOK), ...validateResume(RESUME, ids)];
if (!validateResume(RESUME, ids).length) {
  errors.push(...privateDetails(RESUME));
  const pdf = await readFile(new URL(RESUME.pdf, root)).catch(() => null);
  if (!pdf) errors.push(`resume: the file ${RESUME.pdf} does not exist`);
  else if (pdf.subarray(0, 5).toString('latin1') !== '%PDF-') errors.push(`resume: ${RESUME.pdf} is not a PDF file`);
}
const missing = []; // illustrations

for (const p of PROJECTS) {
  if (!p.figure) continue;
  let path;
  try { path = `assets/js/${figurePath(p.figure)}`; } catch { continue; } // a bad name is already reported
  if (!existsSync(new URL(path, root))) { errors.push(`${p.id}: figure module ${path} does not exist`); continue; }
  const { data } = await import(new URL(path, root));
  for (const id of new Set((data?.assets ?? []).map(asset => asset.id))) {
    const files = FIGURE_ASSETS[id];
    if (!files) missing.push(`${p.id}: ${id} (no picture yet; the figure shows a grey block)`);
    else for (const file of files) if (!existsSync(new URL(`assets/img/figures/${file}`, root))) missing.push(`${p.id}: ${id} is listed, but assets/img/figures/${file} does not exist`);
  }
}

/* The video files themselves. */
let clips = 0;
for (const [id, list] of Object.entries(VIDEOS)) {
  for (const clip of Array.isArray(list) ? list : []) {
    let files;
    try { files = videoFiles(clip?.file); } catch { continue; } // a bad name is already reported
    clips++;
    if (!existsSync(new URL(`assets/video/${files.poster}`, root))) errors.push(`${id}: the cover assets/video/${files.poster} does not exist`);
    if (!existsSync(new URL(`assets/video/${files.video}`, root))) { errors.push(`${id}: the video assets/video/${files.video} does not exist`); continue; }
    try {
      const info = mp4Info(await readFile(new URL(`assets/video/${files.video}`, root)));
      if (Math.floor(info.seconds) !== clip.seconds) errors.push(`${id}: ${files.video} runs ${info.seconds.toFixed(2)} s, the data says ${clip.seconds} (write ${Math.floor(info.seconds)})`);
      if (info.tracks.some(kind => kind !== 'vide')) errors.push(`${id}: ${files.video} has a track that is not picture (${info.tracks.join(', ')}); the page says the videos are silent`);
      if (!info.fastStart) errors.push(`${id}: ${files.video} keeps its index at the end, so it cannot start playing while it loads`);
    } catch (error) {
      errors.push(`${id}: ${files.video}: ${error.message}`);
    }
  }
}

const stale = [];
try {
  for (const [path, content] of await generate(root)) {
    if (await readFile(new URL(path, root), 'utf8').catch(() => null) !== content) stale.push(path);
  }
} catch (error) {
  errors.push(`layout data: ${error.message}`);
}

const provisional = findPlaceholders(PROJECTS, { strict: true });
const section = (title, lines) => { if (lines.length) { console.error(title); for (const line of lines) console.error(`  - ${line}`); } };

section(`Malformed content (${errors.length}):`, errors);
section(`Placeholder content in ${provisional.length} of ${PROJECTS.length} projects:`, provisional.map(({ id, fields }) => `${id}: ${fields.join(', ')}`));
section('Generated files are behind docs/design/figures/layout/ (run: node tools/sync-figures.mjs):', stale);
section(`Illustrations missing (${missing.length}) (deliver the PNG to assets/figures/src/, then run: python tools/build_figure_assets.py):`, missing);

const unlinked = hiddenLinks(PROJECTS);
if (unlinked.length) {
  console.log('Links without an address yet (not shown on the page):');
  for (const { id, kinds } of unlinked) console.log(`  - ${id}: ${kinds.join(', ')}`);
}

if (!validateConfig(GUESTBOOK).length) {
  console.log(isOpen(GUESTBOOK)
    ? `Guestbook: reads the comments of ${writeUrl(GUESTBOOK)}`
    : 'Guestbook: no issue number yet (assets/js/content/guestbook.js). The site says it is not open and requests nothing.');
}

const long = overBudget(NOTES, VIDEOS);
if (long.length) {
  console.log('Longer than the budget of the visual spec, §9.2 (listed for the designer; not a failure):');
  for (const { where, lang, length, limit } of long) console.log(`  - ${where}, ${lang}: ${length} characters, budget ${limit}`);
}

if (errors.length || provisional.length || stale.length || missing.length) {
  console.error(missing.length && !errors.length && !provisional.length && !stale.length
    ? '\nNot ready to go live: only illustrations are missing.'
    : '\nNot ready to go live.');
  process.exit(1);
}
const pictures = new Set(Object.keys(FIGURE_ASSETS)).size;
const notes = Object.values(NOTES).reduce((sum, list) => sum + list.length, 0);
console.log(`Content is complete: ${PROJECTS.length} projects with their figures, ${pictures} illustrations, ${notes} notes, ${clips} videos, a résumé with ${RESUME.sections.reduce((sum, section) => sum + section.entries.length, 0)} entries (${projectEntries(RESUME).length} linked to projects), ${Object.keys(STRINGS).length} strings, no placeholders.`);
