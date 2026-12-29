// Addresses. The site is served as static files, so the view lives in the fragment:
//   #/en                      home
//   #/en/engineer/wind-farm   one project of the engineer view: the first sheet in its folder
//   #/en/engineer/wind-farm/notes   another sheet of that project, by a name that is the same
//                             in every language (see PAGE_NAMES)
//   #/de/indie                the indie view
//   #/zh/resume               the résumé
//   #/zh/guestbook            the guestbook
// The language segment may be missing (old or hand-typed links); the caller then picks one.

import { LANGS } from './i18n.js';

export const VIEWS = ['home', 'engineer', 'indie', 'resume', 'guestbook'];
/** Sheets after the first one. Whether a project has the sheet is for the caller to check. */
export const PAGE_NAMES = ['notes', 'demos'];

function segments(hash) {
  return String(hash ?? '').replace(/^#/, '').split('/').filter(Boolean).map(part => {
    try { return decodeURIComponent(part); } catch { return ''; }
  });
}

/** @returns {{ lang: string|null, view: string, project: string|null, page: string|null }} */
export function parseHash(hash, projectIds = []) {
  const parts = segments(hash);
  let lang = null;
  if (LANGS.includes(parts[0]?.toLowerCase())) lang = parts.shift().toLowerCase();

  const view = (parts.shift() ?? '').toLowerCase();
  if (view === 'home' || !VIEWS.includes(view)) return { lang, view: 'home', project: null, page: null };
  if (view !== 'engineer') return { lang, view, project: null, page: null };

  const wanted = (parts.shift() ?? '').toLowerCase(); // ids are lower-case by rule (lib/projects.js)
  let project = projectIds.includes(wanted) ? wanted : null;
  if (!project && /^\d+$/.test(wanted)) project = projectIds[Number(wanted) - 1] ?? null;
  // A sheet is always a sheet of a project. An unknown name is the first sheet.
  const named = project ? (parts.shift() ?? '').toLowerCase() : '';
  return { lang, view, project, page: PAGE_NAMES.includes(named) ? named : null };
}

export function formatHash({ lang, view = 'home', project = null, page = null }) {
  if (view === 'engineer') return `#/${lang}/engineer${project ? `/${project}${PAGE_NAMES.includes(page) ? `/${page}` : ''}` : ''}`;
  if (view !== 'home' && VIEWS.includes(view)) return `#/${lang}/${view}`;
  return `#/${lang}`;
}

/** Whether an address shows the home view. index.html carries an inline copy of this test. */
export function isHomeHash(hash) {
  return parseHash(hash).view === 'home';
}
