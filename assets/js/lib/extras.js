// What a project has besides its sheet, without the browser: the "flaws and fixes" notes and
// the demo videos. Checking the two content files, and the small formatting the page needs.

import { LANGS } from './i18n.js';
import { textLength } from './projects.js';

/** Content budget from the visual spec, §9.2. Lengths are in characters. */
export const NOTE_COUNT = { min: 3, max: 5 };
export const NOTE_LENGTH = { zh: 64, en: 180, de: 190 };
export const CAPTION_LENGTH = { zh: 14, en: 36, de: 40 };
export const DESC_LENGTH = { zh: 60, en: 160, de: 160 };

const NOTE_PARTS = ['flaw', 'fix'];
const FILE_NAME = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const missingLangs = entry => LANGS.filter(lang => typeof entry?.[lang] !== 'string' || entry[lang].trim() === '');

/** "0:35": minutes and whole seconds, the way the player's own clock writes it. */
export function formatDuration(seconds) {
  if (!Number.isInteger(seconds) || seconds < 0) throw new Error(`Bad duration ${JSON.stringify(seconds)}`);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

/** The two files of a video, inside assets/video/. */
export function videoFiles(name) {
  if (typeof name !== 'string' || !FILE_NAME.test(name)) throw new Error(`Bad video name ${JSON.stringify(name)}`);
  return { video: `${name}.mp4`, poster: `${name}.webp` };
}

/**
 * Problems in the notes, as readable sentences. Empty when they can go on the page.
 * @param {Record<string, object[]>} notes   project id → [{ id?, flaw: { zh, en, de }, fix: { zh, en, de } }]
 * @param {string[]} projectIds              every project needs notes; nothing else may have any
 */
export function validateNotes(notes, projectIds) {
  const errors = [];
  if (!notes || typeof notes !== 'object') return ['notes: expected one list per project'];
  for (const id of Object.keys(notes)) {
    if (!projectIds.includes(id)) errors.push(`notes: "${id}" is not a project`);
  }
  for (const id of projectIds) {
    const list = notes[id];
    if (!Array.isArray(list)) { errors.push(`${id}: has no notes`); continue; }
    if (list.length < NOTE_COUNT.min || list.length > NOTE_COUNT.max) {
      errors.push(`${id}: has ${list.length} notes, there must be ${NOTE_COUNT.min} to ${NOTE_COUNT.max}`);
    }
    for (const [position, note] of list.entries()) {
      const where = `${id}: note ${note?.id ?? position + 1}`;
      for (const part of NOTE_PARTS) {
        for (const lang of missingLangs(note?.[part])) errors.push(`${where}: ${part} has no text for ${lang}`);
      }
    }
  }
  return errors;
}

/**
 * Problems in the video list, as readable sentences.
 * @param {Record<string, object[]>} videos   project id → [{ file, seconds, caption: { zh, en, de }, desc?: { zh, en, de } }]
 */
export function validateVideos(videos, projectIds) {
  const errors = [];
  if (!videos || typeof videos !== 'object') return ['videos: expected one list per project that has videos'];
  const seen = new Set();
  for (const [id, list] of Object.entries(videos)) {
    if (!projectIds.includes(id)) errors.push(`videos: "${id}" is not a project`);
    if (!Array.isArray(list) || list.length === 0) { errors.push(`${id}: the video list is empty (leave the project out instead)`); continue; }
    for (const [position, clip] of list.entries()) {
      const where = `${id}: video ${position + 1}`;
      try { videoFiles(clip?.file); } catch (error) { errors.push(`${where}: ${error.message}`); }
      if (seen.has(clip?.file)) errors.push(`${where}: "${clip.file}" is listed twice`);
      seen.add(clip?.file);
      if (!Number.isInteger(clip?.seconds) || clip.seconds <= 0) errors.push(`${where}: seconds must be a whole number above zero`);
      for (const lang of missingLangs(clip?.caption)) errors.push(`${where}: caption has no text for ${lang}`);
      if (clip?.desc != null) for (const lang of missingLangs(clip.desc)) errors.push(`${where}: desc has no text for ${lang}`);
    }
  }
  return errors;
}

/**
 * Texts longer than the budget (§9.2). Not errors: a long text is still shown in full.
 * Returned as { where, lang, length, limit }.
 */
export function overBudget(notes, videos) {
  const found = [];
  const measure = (where, entry, limits) => {
    for (const lang of LANGS) {
      if (typeof entry?.[lang] !== 'string') continue;
      const length = textLength(entry[lang]);
      if (length > limits[lang]) found.push({ where, lang, length, limit: limits[lang] });
    }
  };
  for (const [id, list] of Object.entries(notes ?? {})) {
    if (!Array.isArray(list)) continue;
    for (const [position, note] of list.entries()) {
      for (const part of NOTE_PARTS) measure(`${id}: note ${note?.id ?? position + 1} ${part}`, note?.[part], NOTE_LENGTH);
    }
  }
  for (const [id, list] of Object.entries(videos ?? {})) {
    if (!Array.isArray(list)) continue;
    for (const [position, clip] of list.entries()) {
      measure(`${id}: video ${position + 1} caption`, clip?.caption, CAPTION_LENGTH);
      measure(`${id}: video ${position + 1} desc`, clip?.desc, DESC_LENGTH);
    }
  }
  return found;
}
