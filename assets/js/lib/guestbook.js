// The guestbook without the page: reading the comments of one GitHub issue, turning them into
// entries the interface can show, and keeping them for a few minutes.
//
// SECURITY. Anybody with a GitHub account can write a comment, so every entry is untrusted.
// `text` is the comment exactly as it was typed (Markdown source, possibly with HTML in it),
// cleaned of control characters and nothing else. It is NOT escaped, because it must never be
// parsed: the interface may put it on the page with `textContent` only. Never `innerHTML`,
// never a Markdown renderer, never turn what looks like a link in it into a link.
// `author` is untrusted in the same way. `url` and `authorUrl` are safe to use as `href`:
// they are checked or built here and always start with https://github.com/.
//
// Nothing here touches the network, the storage or the clock by itself: `fetch`, `storage` and
// `now` are parameters (with the browser's own as defaults), so all of it runs under Node.
// The only address ever requested is https://api.github.com/. No avatars are loaded.
//
// Fields and limits follow GitHub's REST documentation, "Issue comments" and "Rate limits for
// the REST API" (read 2026-12-29): comments come in ascending order of id, at most 100 a page,
// further pages through the `Link` header; without a token an address gets 60 requests an hour.

export const API = 'https://api.github.com';
export const SITE = 'https://github.com';
export const BODY_LIMIT = 600;             // characters of a comment that are shown
export const CACHE_TTL = 5 * 60 * 1000;    // entries are reused for this long
export const REFRESH_GAP = 10 * 1000;      // a forced refresh sooner than this after the last one is answered from the cache
export const PER_PAGE = 100;
export const MAX_PAGES = 3;                // the newest 300 comments; every page is one of the 60 requests
const RETRY_UNKNOWN = 60 * 1000;           // rate-limited without a time: GitHub asks for at least a minute
const LOCALES = { zh: 'zh-CN', en: 'en-US', de: 'de-DE' };

/* ---------- configuration ---------- */

const OWNER = /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i;
const REPO = /^(?!\.{1,2}$)[\w.-]{1,100}$/;
const unset = value => value === null || value === undefined || value === '';

/** Problems in the configuration, as readable sentences. An issue that is not set yet is not a problem. */
export function validateConfig(config) {
  const errors = [];
  if (!config || typeof config !== 'object') return ['guestbook: expected { owner, repo, issue }'];
  if (typeof config.owner !== 'string' || !OWNER.test(config.owner)) errors.push('guestbook: owner must be a GitHub account name');
  if (typeof config.repo !== 'string' || !REPO.test(config.repo)) errors.push('guestbook: repo must be a repository name');
  if (!unset(config.issue) && !(Number.isInteger(config.issue) && config.issue > 0)) {
    errors.push('guestbook: issue must be the number of the issue (a whole number above zero), or null while there is none');
  }
  return errors;
}

/** Is there an issue to read? False while the configuration is incomplete or malformed. */
export function isOpen(config) {
  return validateConfig(config).length === 0 && !unset(config.issue);
}

/** The page where visitors write: the issue itself. Null while the guestbook is not open. */
export function writeUrl(config) {
  return isOpen(config) ? `${SITE}/${config.owner}/${config.repo}/issues/${config.issue}` : null;
}

/** The address of one page of comments. */
export function apiUrl(config, page = 1) {
  if (!isOpen(config)) throw new Error('The guestbook has no issue yet');
  return `${API}/repos/${config.owner}/${config.repo}/issues/${config.issue}/comments?per_page=${PER_PAGE}&page=${page}`;
}

/* ---------- one comment ---------- */

// C0 and C1 control characters except the line feed, the byte-order mark, and the characters
// that reorder text on screen (bidirectional embeddings, overrides and isolates), which can make
// a line read differently from what was typed.
const CONTROL = /[\u0000-\u0009\u000b-\u001f\u007f-\u009f\ufeff\u202a-\u202e\u2066-\u2069]/g;

/**
 * A comment body as plain text: line ends unified, control characters removed, blank lines
 * collapsed to one, no space at either end, and cut after `limit` characters.
 * Whatever markup the text contains stays in it as text.
 * @returns {{ text: string, truncated: boolean }}
 */
export function cleanBody(raw, limit = BODY_LIMIT) {
  if (typeof raw !== 'string') return { text: '', truncated: false };
  const text = raw
    .replace(/\r\n?|[\u2028\u2029\u0085\u000b\u000c]/g, '\n')
    .replace(/\t/g, ' ')
    .replace(CONTROL, '')
    .replace(/[^\S\n]+$/gm, '')      // space at the end of a line; a line of spaces becomes a blank line
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  const characters = [...text];      // code points, so that no emoji is cut in half
  if (characters.length <= limit) return { text, truncated: false };
  return { text: characters.slice(0, limit).join('').trimEnd(), truncated: true };
}

const githubUrl = value => {
  if (typeof value !== 'string') return null;
  try { return new URL(value).origin === SITE ? value : null; } catch { return null; }
};

/**
 * One comment from the API as an entry for the interface, or null when it is not shown:
 * written by a bot, hidden by a maintainer on GitHub, or empty.
 *
 *   id         number
 *   author     login name. Untrusted text.
 *   authorUrl  the author's page on GitHub
 *   url        this comment on GitHub (or the issue, should the API give no usable address)
 *   date       when it was written, as GitHub gives it: "2026-12-29T05:12:44Z". Null if unusable.
 *   text       the body as plain text. Untrusted: `textContent` only.
 *   truncated  the body was longer than BODY_LIMIT; `text` is its beginning
 *   owner      written by the owner of the repository
 */
export function toEntry(comment, fallbackUrl = null) {
  if (!comment || typeof comment !== 'object') return null;
  if (comment.user?.type === 'Bot') return null;
  if (comment.minimized) return null;
  if (!Number.isSafeInteger(comment.id)) return null;
  const { text, truncated } = cleanBody(comment.body);
  if (text === '') return null;
  // A deleted account has no user; GitHub shows such comments under the name "ghost".
  const login = typeof comment.user?.login === 'string' ? comment.user.login.replace(CONTROL, '').trim().slice(0, 60) : '';
  const author = login || 'ghost';
  const time = typeof comment.created_at === 'string' ? Date.parse(comment.created_at) : NaN;
  return {
    id: comment.id,
    author,
    authorUrl: `${SITE}/${encodeURIComponent(author)}`,
    url: githubUrl(comment.html_url) ?? fallbackUrl,
    date: Number.isNaN(time) ? null : comment.created_at,
    text,
    truncated,
    owner: comment.author_association === 'OWNER',
  };
}

/** All comments as entries, newest first. */
export function toEntries(comments, fallbackUrl = null) {
  const time = entry => (entry.date ? Date.parse(entry.date) : -Infinity);
  return comments.map(comment => toEntry(comment, fallbackUrl)).filter(Boolean)
    .sort((a, b) => time(b) - time(a) || b.id - a.id);
}

/* ---------- talking to the API ---------- */

/** The `Link` header: { next, last, … } → address. */
export function parseLink(header) {
  const links = {};
  for (const part of typeof header === 'string' ? header.split(',') : []) {
    const match = /^\s*<([^>]+)>\s*;.*\brel="?([\w-]+)"?/.exec(part);
    if (match) links[match[2]] = match[1];
  }
  return links;
}

/**
 * Was this response a refusal for having asked too often? Then: when asking is allowed again,
 * in milliseconds since 1970. Otherwise null.
 */
export function rateLimited(status, headers, now) {
  if (status !== 403 && status !== 429) return null;
  const retry = Number(headers.get('retry-after'));
  if (headers.get('retry-after') !== null && Number.isFinite(retry) && retry >= 0) return now + retry * 1000;
  if (headers.get('x-ratelimit-remaining') === '0') {
    const reset = Number(headers.get('x-ratelimit-reset')); // UTC epoch seconds
    return Number.isFinite(reset) && reset > 0 ? Math.max(reset * 1000, now) : now + RETRY_UNKNOWN;
  }
  return status === 429 ? now + RETRY_UNKNOWN : null;
}

class RateLimitError extends Error {
  constructor(resetAt) { super('GitHub: too many requests'); this.resetAt = resetAt; }
}

const onApi = address => { try { return new URL(address).origin === API; } catch { return false; } };

/** Every comment of the issue (the newest MAX_PAGES pages of them), as the API gives them. */
async function fetchComments(config, { fetch, now, signal, fresh }) {
  const get = async address => {
    if (!onApi(address)) throw new Error('GitHub pointed to an address outside its API');
    const response = await fetch(address, {
      headers: { Accept: 'application/vnd.github+json' },
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      cache: fresh ? 'no-cache' : 'default',
      signal,
    });
    if (response.status !== 200) {
      const resetAt = rateLimited(response.status, response.headers, now());
      throw resetAt === null ? new Error(`GitHub answered ${response.status}`) : new RateLimitError(resetAt);
    }
    const list = await response.json();
    if (!Array.isArray(list)) throw new Error('GitHub answered with something that is not a list');
    return { list, links: parseLink(response.headers.get('link')) };
  };

  let partial = false;
  let page = await get(apiUrl(config, 1));
  // Comments come oldest first. Should there ever be more than MAX_PAGES pages, read the last
  // ones: a guestbook shows what is new.
  const last = page.links.last && onApi(page.links.last) ? new URL(page.links.last) : null;
  const pages = Number(last?.searchParams.get('page'));
  if (Number.isInteger(pages) && pages > MAX_PAGES) {
    partial = true;
    last.searchParams.set('page', String(pages - MAX_PAGES + 1));
    page = await get(last.href);
  }
  const comments = [...page.list];
  for (let read = 1; read < MAX_PAGES && page.links.next; read++) {
    page = await get(page.links.next);
    comments.push(...page.list);
  }
  return { comments, partial };
}

/* ---------- keeping the entries for a while ---------- */

const cacheKey = config => `guestbook:1:${config.owner}/${config.repo}#${config.issue}`;

const usableEntry = entry => entry && typeof entry === 'object'
  && Number.isSafeInteger(entry.id) && typeof entry.author === 'string' && typeof entry.text === 'string'
  && typeof entry.truncated === 'boolean' && typeof entry.owner === 'boolean'
  && (entry.date === null || typeof entry.date === 'string')
  && githubUrl(entry.authorUrl) !== null && (entry.url === null || githubUrl(entry.url) !== null);

/** What was stored, or null: nothing there, storage unavailable, or not what this module wrote. */
function readCache(storage, key) {
  try {
    const record = JSON.parse(storage.getItem(key));
    if (!record || typeof record !== 'object') return null;
    const entries = Array.isArray(record.entries) && record.entries.every(usableEntry) && Number.isFinite(record.at) ? record.entries : null;
    return {
      at: entries ? record.at : null,
      entries,
      partial: entries ? record.partial === true : false,
      limitedUntil: Number.isFinite(record.limitedUntil) ? record.limitedUntil : 0,
    };
  } catch {
    return null;
  }
}

function writeCache(storage, key, record) {
  try { storage.setItem(key, JSON.stringify(record)); } catch { /* no storage (private mode, quota): carry on without */ }
}

/** The browser's session storage, or null where it may not be used. */
export function sessionStore() {
  try { return globalThis.sessionStorage ?? null; } catch { return null; }
}

/* ---------- the state the interface shows ---------- */

/**
 * What the interface is given. `status` says which of its pictures to show:
 *
 *   'closed'    there is no issue yet: "not open yet". Nothing was requested.
 *   'loading'   only from `initial()`: a request is needed before anything can be shown
 *   'ready'     `entries` holds at least one entry, newest first
 *   'empty'     nobody has written yet
 *   'limited'   GitHub refuses further requests for now and there is nothing older to show;
 *               `resetAt` says when it will answer again
 *   'error'     the request failed (offline, GitHub down, the issue does not exist) and there
 *               is nothing older to show
 *
 *   entries     the entries (see toEntry); [] unless status is 'ready'
 *   fetchedAt   when `entries` came from GitHub, ms since 1970; null without data
 *   stale       true: the latest request failed and `entries` is what an earlier one brought.
 *               Then `problem` says why, and status is still 'ready' or 'empty'.
 *   problem     null | 'limited' | 'error': why the latest request brought nothing
 *   resetAt     with problem 'limited': when requests are allowed again, ms since 1970
 *   partial     there are more comments than are read; `entries` holds the newest
 *   writeUrl    the issue on GitHub, where visitors write; null when closed
 */
function state(config, over) {
  return {
    status: 'closed', entries: [], fetchedAt: null, stale: false, problem: null, resetAt: null, partial: false,
    writeUrl: writeUrl(config), ...over,
  };
}
const shown = (config, record, over = {}) => state(config, {
  status: record.entries.length ? 'ready' : 'empty', entries: record.entries, fetchedAt: record.at, partial: record.partial, ...over,
});

/**
 * Read the guestbook.
 *
 * @param {object} o
 * @param {{ owner: string, repo: string, issue: number | null }} o.config
 * @param {boolean} [o.force]     ask GitHub even if the entries at hand are younger than CACHE_TTL
 *                                (the refresh button). Still answered from the cache within
 *                                REFRESH_GAP of the last request, and while GitHub's limit lasts.
 * @param {typeof fetch} [o.fetch]
 * @param {Storage | null} [o.storage]   getItem / setItem; may be null, may throw
 * @param {() => number} [o.now]
 * @param {AbortSignal} [o.signal]
 * @returns {Promise<object>}  never rejects; see `state` above
 */
export async function loadGuestbook({
  config, force = false, fetch = globalThis.fetch, storage = sessionStore(), now = Date.now, signal,
}) {
  if (!isOpen(config)) return state(config, { status: 'closed' });
  const key = cacheKey(config);
  const record = readCache(storage, key);
  const at = now();
  if (record?.entries && at - record.at < (force ? REFRESH_GAP : CACHE_TTL) && at >= record.at) return shown(config, record);

  const failed = (problem, resetAt = null) => (record?.entries
    ? shown(config, record, { stale: true, problem, resetAt })
    : state(config, { status: problem, problem, resetAt }));
  // GitHub said when to come back. Asking before that only prolongs the refusal.
  if (record && record.limitedUntil > at) return failed('limited', record.limitedUntil);

  try {
    const { comments, partial } = await fetchComments(config, { fetch, now, signal, fresh: force });
    const fresh = { at: now(), entries: toEntries(comments, writeUrl(config)), partial, limitedUntil: 0 };
    writeCache(storage, key, fresh);
    return shown(config, fresh);
  } catch (error) {
    if (error instanceof RateLimitError) {
      writeCache(storage, key, { at: record?.at ?? null, entries: record?.entries ?? null, partial: record?.partial ?? false, limitedUntil: error.resetAt });
      return failed('limited', error.resetAt);
    }
    return failed('error');
  }
}

/**
 * The guestbook for the interface: the same options as loadGuestbook, given once.
 *
 *   open       is there an issue to read
 *   writeUrl   where visitors write, or null
 *   initial()  what can be shown at once, without waiting: 'closed', the entries at hand if
 *              they are still fresh, otherwise 'loading'
 *   load({ force })  → Promise of the state. Calls made while one is under way share its answer.
 */
export function createGuestbook({ config, fetch, storage = sessionStore(), now = Date.now }) {
  let running = null;
  return {
    open: isOpen(config),
    writeUrl: writeUrl(config),
    initial() {
      if (!isOpen(config)) return state(config, { status: 'closed' });
      const record = readCache(storage, cacheKey(config));
      const at = now();
      return record?.entries && at - record.at < CACHE_TTL && at >= record.at ? shown(config, record) : state(config, { status: 'loading' });
    },
    load({ force = false, signal } = {}) {
      running ??= loadGuestbook({ config, force, fetch, storage, now, signal }).finally(() => { running = null; });
      return running;
    },
  };
}

/* ---------- dates ---------- */

/**
 * The day an entry was written, in the words of the language: "2026年12月29日",
 * "December 29, 2026", "29. Dezember 2026". No time of day. The day is the visitor's own
 * calendar day unless `timeZone` says otherwise. '' for a date that cannot be read.
 */
export function formatDate(date, lang, { timeZone } = {}) {
  const time = typeof date === 'string' || typeof date === 'number' ? new Date(date) : date;
  if (!(time instanceof Date) || Number.isNaN(time.getTime())) return '';
  const locale = LOCALES[lang];
  if (!locale) throw new Error(`No date format for language "${lang}"`);
  return new Intl.DateTimeFormat(locale, { year: 'numeric', month: 'long', day: 'numeric', timeZone }).format(time);
}

const sameDay = (a, b) => a.year === b.year && a.month === b.month && a.day === b.day;

/**
 * A moment as the interface says it ("loaded at …", "again after …"): hours and minutes on a
 * 24-hour clock, with the day in front when that is not today.
 *
 *   today       14:32            14:32            14:32
 *   another day 12月28日 14:32    Dec 28, 14:32    28.12., 14:32
 *
 * German sentences write "Uhr" themselves; it is not added here. '' for a time that cannot be read.
 * @param {number|string|Date} time
 * @param {string} lang
 * @param {object} [o]
 * @param {number} [o.now]        what counts as today, ms since 1970
 * @param {string} [o.timeZone]   the visitor's own unless given
 */
export function formatClock(time, lang, { now = Date.now(), timeZone } = {}) {
  const moment = typeof time === 'string' || typeof time === 'number' ? new Date(time) : time;
  if (!(moment instanceof Date) || Number.isNaN(moment.getTime())) return '';
  if (!LOCALES[lang]) throw new Error(`No time format for language "${lang}"`);
  // Read the parts in one fixed locale and put them together by hand: the three forms above
  // are the ones the sentences were proofread with, whatever a browser's own habits are.
  const format = new Intl.DateTimeFormat('en-US', {
    year: 'numeric', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone,
  });
  const read = date => Object.fromEntries(format.formatToParts(date).filter(part => part.type !== 'literal').map(part => [part.type, part.value]));
  const at = read(moment);
  const clock = `${at.hour.padStart(2, '0')}:${at.minute.padStart(2, '0')}`;
  if (sameDay(at, read(new Date(now)))) return clock;
  if (lang === 'zh') return `${at.month}月${at.day}日 ${clock}`;
  if (lang === 'de') return `${at.day}.${at.month}., ${clock}`;
  const month = new Intl.DateTimeFormat('en-US', { month: 'short', timeZone }).format(moment);
  return `${month} ${at.day}, ${clock}`;
}
