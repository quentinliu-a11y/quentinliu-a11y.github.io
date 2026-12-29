// The sheets under the figure (§7.10, §7.11): "flaws and fixes", and the demo videos.
//
// Each is built as one element, `.canvas`. On a tablet or desktop it is laid out like the
// figure, at a fixed 1188 × 1680 px, and scaled as a whole to the sheet (it reads
// --sheet-width, see ui/figures.js); on a phone held upright the same element is ordinary
// running text. Which of the two is decided by the style sheet alone.
//
// Texts come from content files and are put in as text, never as markup.

import { HTML_LANG, plain } from '../lib/i18n.js';
import { formatDuration, videoFiles } from '../lib/extras.js';
import { h, icon } from './dom.js';

const VIDEO_BASE = new URL('../../video/', import.meta.url).href;

/** Addresses of a video and of its cover. */
export function videoAddresses(clip) {
  const files = videoFiles(clip.file);
  return { video: VIDEO_BASE + files.video, poster: VIDEO_BASE + files.poster };
}

/**
 * "Flaws and fixes" of one project.
 * @param {object[]} notes   [{ flaw: { zh, en, de }, fix: { zh, en, de } }]
 * @param {(key: string, vars?: object) => string} t   interface strings in `lang`
 */
export function notesCanvas(notes, lang, t) {
  // Each sentence starts with a word only screen readers get, so the pair reads
  // "Issue: … Fix: …" whatever the layout (§10).
  const item = note => h('li', { class: 'doc-item' },
    h('p', { class: 'n-flaw' }, h('span', { class: 'vh' }, t('notes.flaw')), note.flaw[lang]),
    h('p', { class: 'n-fix' }, icon('right'), h('span', { class: 'vh' }, t('notes.fix')), note.fix[lang]));
  return h('div', { class: 'canvas doc', lang: HTML_LANG[lang] },
    h('h2', { class: 'doc-h' }, t('notes.heading')),
    // Side by side, the heading is these two words above the two columns.
    h('div', { class: 'doc-cols', 'aria-hidden': 'true' }, h('span', {}, t('notes.col.flaw')), h('span', {}, t('notes.col.fix'))),
    h('ul', {}, ...notes.map(item)));
}

/**
 * The demo videos of one project: one button per video, showing its cover. Nothing here
 * touches the video files; they are fetched when a cover is pressed (ui/player.js).
 * @param {object[]} clips   [{ file, seconds, caption: { zh, en, de } }]
 */
export function reelCanvas(clips, lang, t) {
  const item = (clip, index) => {
    const caption = clip.caption[lang];
    return h('li', {},
      h('button', {
        type: 'button', class: 'clip', 'data-clip': index, 'aria-haspopup': 'dialog',
        'aria-label': t('a11y.play', { caption: plain(caption), n: clip.seconds }),
      },
      h('span', { class: 'clip-cover sq' },
        h('img', { src: videoAddresses(clip).poster, alt: '', width: 1280, height: 720, decoding: 'async', fetchpriority: 'low', draggable: 'false' }),
        h('span', { class: 'clip-play' }, icon('play'))),
      h('span', { class: 'clip-text' },
        h('span', { class: 'clip-cap' }, caption),
        h('span', { class: 'clip-time' }, formatDuration(clip.seconds)))));
  };
  return h('div', { class: 'canvas reel', lang: HTML_LANG[lang] },
    h('ul', { class: 'clips', 'aria-label': t('a11y.videos') }, ...clips.map(item)));
}
