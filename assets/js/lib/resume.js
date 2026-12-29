// The résumé without the browser: checking the content module, reading its text back, and
// working out where an entry that belongs to a project on this site leads.
//
// Shape of the content (assets/js/content/resume.js):
//
//   { name, contact: [{ label, text, href }], pdf, sections: [{ id, title, entries: [Entry] }] }
//
//   Entry    every field is optional; an entry has at least a title or a text
//     marker    "i.", "ii.": the number the résumé puts before a title
//     title     plain text
//     subtitle  plain text: the degree, the institution, the level of an award
//     date      "Sep. 2022 – Jul. 2026": a range with an en dash and a space either side
//     text      Rich: a run of text that is not a bullet (the citation, a list of skills)
//     points    Rich[]: the bullets
//     project   id of the project on this site that the entry is about
//     link      an address outside the site (https)
//
//   Rich     a list of pieces, each a plain string or { text, bold?: true, italic?: true }.
//            Never markup: the interface builds elements from the pieces and sets their
//            textContent.

import { formatHash } from './route.js';

export const SECTION_IDS = ['education', 'publication', 'research', 'experience', 'honors', 'skills'];
const ENTRY_FIELDS = ['marker', 'title', 'subtitle', 'date', 'text', 'points', 'project', 'link'];
const PIECE_FIELDS = ['text', 'bold', 'italic'];
const MONTH = '(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\\. \\d{4}';
const DATE = new RegExp(`^${MONTH} – (?:${MONTH}|Present)(?: \\(expected\\))?$`);

const filled = value => typeof value === 'string' && value.trim() !== '';
const tidy = value => value === value.trim() && !/\s{2,}|[\t\n\r]/.test(value);

/** A Rich value as plain text. */
export function richText(rich) {
  return rich.map(piece => (typeof piece === 'string' ? piece : piece.text)).join('');
}

function richErrors(rich, where) {
  if (!Array.isArray(rich) || rich.length === 0) return [`${where}: expected a list of text pieces`];
  const errors = [];
  for (const piece of rich) {
    if (typeof piece === 'string') { if (piece === '') errors.push(`${where}: has an empty piece`); continue; }
    if (!piece || typeof piece !== 'object' || !filled(piece.text)) { errors.push(`${where}: a piece must be a string or { text, bold, italic }`); continue; }
    for (const key of Object.keys(piece)) if (!PIECE_FIELDS.includes(key)) errors.push(`${where}: a piece has an unknown field "${key}"`);
    for (const key of ['bold', 'italic']) if (key in piece && piece[key] !== true) errors.push(`${where}: ${key} is either true or left out`);
    if (piece.bold !== true && piece.italic !== true) errors.push(`${where}: a piece without bold or italic should be a plain string`);
  }
  const text = richText(rich.filter(piece => typeof piece === 'string' || filled(piece?.text)));
  if (/<\/?[a-z][^>]*>/i.test(text)) errors.push(`${where}: contains an HTML tag; emphasis is written as pieces, not markup`);
  if (!tidy(text)) errors.push(`${where}: has a space at an end, a double space or a line break`);
  return errors;
}

/**
 * Problems in the résumé, as readable sentences. Empty when it can be shown.
 * @param {object} resume
 * @param {string[]} projectIds   the projects of the site; `project` fields must name one of them
 */
export function validateResume(resume, projectIds) {
  if (!resume || typeof resume !== 'object') return ['resume: expected { name, contact, pdf, sections }'];
  const errors = [];
  const plain = (value, where) => {
    if (!filled(value)) errors.push(`${where}: has no text`);
    else if (!tidy(value)) errors.push(`${where}: has a space at an end, a double space or a line break`);
  };
  plain(resume.name, 'resume: name');
  if (!filled(resume.pdf) || !/^assets\/[\w./-]+\.pdf$/.test(resume.pdf) || resume.pdf.includes('..')) {
    errors.push('resume: pdf must be the path of a PDF file inside assets/');
  }
  if (!Array.isArray(resume.contact) || resume.contact.length === 0) errors.push('resume: contact must be a list');
  for (const [i, item] of (Array.isArray(resume.contact) ? resume.contact : []).entries()) {
    const where = `resume: contact ${item?.label || i + 1}`;
    plain(item?.label, `${where} label`);
    plain(item?.text, `${where} text`);
    if (!filled(item?.href) || !/^(?:https:\/\/|mailto:)\S+$/.test(item.href)) errors.push(`${where}: href must be an https or mailto address`);
  }

  if (!Array.isArray(resume.sections)) return [...errors, 'resume: sections must be a list'];
  const seen = new Set();
  for (const [s, section] of resume.sections.entries()) {
    const name = section?.id || `section ${s + 1}`;
    if (!SECTION_IDS.includes(section?.id)) errors.push(`resume: ${name}: id must be one of ${SECTION_IDS.join(', ')}`);
    else if (seen.has(section.id)) errors.push(`resume: ${name}: appears twice`);
    seen.add(section?.id);
    plain(section?.title, `resume: ${name}: title`);
    if (filled(section?.title) && section.title === section.title.toUpperCase()) errors.push(`resume: ${name}: the title is stored in ordinary case, not in capitals`);
    if (!Array.isArray(section?.entries) || section.entries.length === 0) { errors.push(`resume: ${name}: has no entries`); continue; }
    for (const [e, entry] of section.entries.entries()) {
      const where = `resume: ${name}: ${entry?.title || `entry ${e + 1}`}`;
      if (!entry || typeof entry !== 'object') { errors.push(`${where}: expected an entry`); continue; }
      for (const key of Object.keys(entry)) if (!ENTRY_FIELDS.includes(key)) errors.push(`${where}: unknown field "${key}"`);
      if (!('title' in entry) && !('text' in entry)) errors.push(`${where}: needs a title or a text`);
      for (const key of ['marker', 'title', 'subtitle']) if (key in entry) plain(entry[key], `${where}: ${key}`);
      if ('date' in entry && (typeof entry.date !== 'string' || !DATE.test(entry.date))) {
        errors.push(`${where}: the date must read like "Sep. 2022 – Jul. 2026" (en dash, one space either side)`);
      }
      if ('text' in entry) errors.push(...richErrors(entry.text, `${where}: text`));
      if ('points' in entry) {
        if (!Array.isArray(entry.points) || entry.points.length === 0) errors.push(`${where}: points must be a list of bullets`);
        else for (const [p, point] of entry.points.entries()) errors.push(...richErrors(point, `${where}: point ${p + 1}`));
      }
      if ('project' in entry && !projectIds.includes(entry.project)) errors.push(`${where}: project "${entry.project}" is not a project of this site`);
      if ('link' in entry && (!filled(entry.link) || !/^https:\/\/\S+$/.test(entry.link))) errors.push(`${where}: link must be an https address`);
    }
  }
  for (const id of SECTION_IDS) if (!seen.has(id)) errors.push(`resume: the section "${id}" is missing`);
  return errors;
}

/** Every string of the résumé, addresses included, as { where, text, visible }. */
export function resumeStrings(resume) {
  const found = [];
  const add = (where, text, visible = true) => { if (typeof text === 'string') found.push({ where, text, visible }); };
  add('name', resume.name);
  add('pdf', resume.pdf, false);
  for (const item of resume.contact ?? []) {
    add(`contact ${item.label} label`, item.label);
    add(`contact ${item.label}`, item.text);
    add(`contact ${item.label} address`, item.href, false);
  }
  for (const section of resume.sections ?? []) {
    add(`${section.id} title`, section.title);
    for (const [e, entry] of (section.entries ?? []).entries()) {
      const where = `${section.id}: ${entry.title || `entry ${e + 1}`}`;
      for (const key of ['marker', 'title', 'subtitle', 'date']) add(`${where} ${key}`, entry[key]);
      if (Array.isArray(entry.text)) add(`${where} text`, richText(entry.text));
      for (const [p, point] of (entry.points ?? []).entries()) if (Array.isArray(point)) add(`${where} point ${p + 1}`, richText(point));
      add(`${where} link`, entry.link, false);
    }
  }
  return found;
}

// The résumé on the site is the web version: no telephone number, no street address.
// These catch the full version being pasted back in.
const PRIVATE = [
  [/\btel(?:ephone)?\b|\b(?:phone|mobile)\s*:/i, 'a telephone label'],
  [/\+\s?65\b/, 'a telephone country code'],
  [/\baddress\s*:/i, 'an address label'],
];
const TEL_LINK = /^tel:/i;
const PHONE = /(?:\+|\b)\d(?:[\s-]?\d){7,}\b/; // eight or more digits in a row, spaces and hyphens allowed
const POSTCODE = /\b\d{6}\b/;

/** What looks like a telephone number or a postal address, as readable sentences. */
export function privateDetails(resume) {
  const found = [];
  for (const { where, text, visible } of resumeStrings(resume)) {
    for (const [pattern, what] of PRIVATE) if (pattern.test(text)) found.push(`resume: ${where}: looks like ${what} ("${text.match(pattern)[0]}")`);
    if (!visible && TEL_LINK.test(text)) found.push(`resume: ${where}: is a telephone link`);
    // Addresses of pages may hold long numbers (a profile id); what is read on the page may not.
    if (visible && PHONE.test(text))found.push(`resume: ${where}: looks like a telephone number`);
    else if (visible && POSTCODE.test(text)) found.push(`resume: ${where}: looks like a postal code`);
  }
  return found;
}

/**
 * The piece of an entry's text that names its address outside the site: the one whose words
 * are the end of `link` (the DOI number at the end of "https://doi.org/…"). The page makes
 * that piece the link. −1 when no piece does; the address is then shown on a line of its own.
 * A piece shorter than MIN_LINK_PIECE never counts: a full stop is not a link.
 */
export const MIN_LINK_PIECE = 7;
export function linkPiece(rich, link) {
  if (!Array.isArray(rich) || typeof link !== 'string' || link === '') return -1;
  return rich.findIndex(piece => {
    const text = typeof piece === 'string' ? piece : piece?.text;
    return typeof text === 'string' && text.length >= MIN_LINK_PIECE && link.endsWith(text);
  });
}

/** An address outside the site as it is shown when it stands on a line of its own: without "https://". */
export function bareAddress(link) {
  return String(link).replace(/^https:\/\//, '').replace(/\/$/, '');
}

/** Entries that lead to a project of this site, as { section, entry }. */
export function projectEntries(resume) {
  return resume.sections.flatMap(section => section.entries.filter(entry => 'project' in entry).map(entry => ({ section: section.id, entry })));
}

/** Where an entry with a `project` leads, in the language of the page: "#/en/engineer/unicycle". Null without one. */
export function projectHash(entry, lang) {
  return entry.project ? formatHash({ lang, view: 'engineer', project: entry.project }) : null;
}
