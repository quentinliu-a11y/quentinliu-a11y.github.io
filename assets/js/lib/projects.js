// The project list without the browser: checking the manifest and moving the selection.

import { LANGS, plain } from './i18n.js';

/** Content budget from the visual spec, §9.2. Lengths are in characters. */
export const LIMITS = {
  short: { zh: 9, en: 24, de: 24 },
  title: { zh: 22, en: 80, de: 80 },
  summary: { zh: 90, en: 260, de: 260 },
  facts: 3,
  links: 2,
};

export const LINK_KINDS = ['paper', 'code'];

/** Fields that can be listed in a project's `placeholder` array. */
export const FIELDS = ['year', 'short', 'title', 'summary', 'facts', 'links', 'figure'];

/** Visible length of a text: code points, ignoring soft hyphens and zero-width spaces. */
export function textLength(text) {
  return [...plain(text)].length;
}

/** Module of a figure, relative to assets/js/. */
export function figurePath(name) {
  if (typeof name !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(name)) {
    throw new Error(`Bad figure name ${JSON.stringify(name)}`);
  }
  return `figures/${name}.js`;
}

// A link target is a path inside the site or an http(s) address; no other schemes.
const safeHref = href => /^https?:\/\//i.test(href) || !/^\s*[a-z][a-z0-9+.-]*:/i.test(href);

/** Problems in the manifest, as readable sentences. Empty when it is usable. */
export function validateProjects(projects) {
  const errors = [];
  const seen = new Set();
  for (const [position, p] of projects.entries()) {
    const where = p?.id || `#${position + 1}`;
    if (typeof p.id !== 'string' || !/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(p.id)) {
      errors.push(`${where}: id must be lower-case letters, digits and hyphens, starting with a letter`);
    } else if (seen.has(p.id)) {
      errors.push(`${where}: id is used twice`);
    }
    seen.add(p.id);

    if (typeof p.year !== 'string') errors.push(`${where}: year must be a string (it may be empty)`);

    for (const field of ['short', 'title', 'summary']) {
      for (const lang of LANGS) {
        const value = p[field]?.[lang];
        if (typeof value !== 'string' || value.trim() === '') {
          errors.push(`${where}: ${field} has no text for ${lang}`);
          continue;
        }
        const length = textLength(value);
        const limit = LIMITS[field][lang];
        if (length > limit) errors.push(`${where}: ${field} in ${lang} is ${length} characters, the limit is ${limit}`);
      }
    }

    for (const lang of LANGS) {
      const facts = p.facts?.[lang];
      if (!Array.isArray(facts)) errors.push(`${where}: facts has no list for ${lang}`);
      else if (facts.length > LIMITS.facts) errors.push(`${where}: facts in ${lang} has ${facts.length} entries, the limit is ${LIMITS.facts}`);
      else if (facts.some(f => typeof f !== 'string' || f.trim() === '')) errors.push(`${where}: facts in ${lang} contains an empty entry`);
    }

    if (!Array.isArray(p.links)) {
      errors.push(`${where}: links must be a list (it may be empty)`);
    } else {
      if (p.links.length > LIMITS.links) errors.push(`${where}: links has ${p.links.length} entries, the limit is ${LIMITS.links}`);
      for (const link of p.links) {
        if (!LINK_KINDS.includes(link?.kind)) errors.push(`${where}: links has an unknown kind "${link?.kind}"`);
        if (typeof link?.href !== 'string' || (link.href !== '' && !safeHref(link.href))) {
          errors.push(`${where}: links has a bad href for "${link?.kind}"`);
        }
      }
    }

    if (p.figure != null) {
      try { figurePath(p.figure); } catch (error) { errors.push(`${where}: ${error.message}`); }
    }

    for (const field of p.placeholder ?? []) {
      if (!FIELDS.includes(field)) errors.push(`${where}: placeholder names an unknown field "${field}"`);
    }
  }
  return errors;
}

/** Links that can be shown: those that lead somewhere. */
export function visibleLinks(project) {
  return project.links.filter(link => link.href !== '');
}

/**
 * What the line of links under a project's facts holds, in order: every link that has an
 * address, then, for a project with demo videos, the way to that sheet (`{ kind: 'demo' }`,
 * which has no address: it turns the stack). An empty list means the line is not there at all.
 * @param {object} project
 * @param {boolean} hasDemos   the project has a sheet of demo videos
 * @returns {{ kind: string, href?: string }[]}
 */
export function projectActions(project, hasDemos = false) {
  const actions = visibleLinks(project).map(({ kind, href }) => ({ kind, href }));
  if (hasDemos) actions.push({ kind: 'demo' });
  return actions;
}

/** Links that are kept in the manifest without an address yet (and therefore not shown), per project. */
export function hiddenLinks(projects) {
  return projects
    .map(p => ({ id: p.id, kinds: p.links.filter(link => link.href === '').map(link => link.kind) }))
    .filter(entry => entry.kinds.length);
}

/**
 * What is still provisional. By default: the fields each project lists under `placeholder`.
 * With `strict`, also what is plainly unfinished even if nobody marked it: a missing figure.
 * (A link without an address is not unfinished: it is not shown. See hiddenLinks.)
 */
export function findPlaceholders(projects, { strict = false } = {}) {
  const found = [];
  for (const p of projects) {
    const fields = new Set(p.placeholder ?? []);
    if (strict && !p.figure) fields.add('figure');
    if (fields.size) found.push({ id: p.id, fields: FIELDS.filter(f => fields.has(f)) });
  }
  return found;
}

/**
 * Move the selection by `delta` (±1, or ±Infinity for Home/End). The list does not wrap:
 * stepping past an end stays put and reports which end was hit (`edge` −1 or 1).
 */
export function stepSelection(index, delta, count) {
  const last = count - 1;
  if (delta === -Infinity) return { index: 0, edge: 0 };
  if (delta === Infinity) return { index: last, edge: 0 };
  const target = index + delta;
  if (target < 0) return { index: 0, edge: -1 };
  if (target > last) return { index: last, edge: 1 };
  return { index: target, edge: 0 };
}

export function indexOfProject(projects, id) {
  const index = projects.findIndex(p => p.id === id);
  return index < 0 ? 0 : index;
}
