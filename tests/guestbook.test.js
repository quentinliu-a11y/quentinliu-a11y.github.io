import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  API, SITE, BODY_LIMIT, CACHE_TTL, REFRESH_GAP, PER_PAGE, MAX_PAGES,
  validateConfig, isOpen, writeUrl, apiUrl, cleanBody, toEntry, toEntries, parseLink, rateLimited,
  loadGuestbook, createGuestbook, formatDate,
} from '../assets/js/lib/guestbook.js';
import { GUESTBOOK } from '../assets/js/content/guestbook.js';

const CONFIG = { owner: 'someone', repo: 'someone.github.io', issue: 7 };
const ISSUE = 'https://github.com/someone/someone.github.io/issues/7';
const T0 = Date.parse('2026-12-29T12:00:00Z');

/* ---------- sample data, in the shape GitHub's "List issue comments" returns ---------- */

let serial = 1000;
function comment(over = {}) {
  const id = over.id ?? ++serial;
  const login = over.login ?? 'visitor';
  const base = {
    url: `${API}/repos/someone/someone.github.io/issues/comments/${id}`,
    html_url: `${ISSUE}#issuecomment-${id}`,
    issue_url: `${API}/repos/someone/someone.github.io/issues/7`,
    id,
    node_id: 'IC_x',
    user: {
      login, id: 1, node_id: 'U_x', avatar_url: 'https://avatars.githubusercontent.com/u/1?v=4', gravatar_id: '',
      url: `${API}/users/${login}`, html_url: `${SITE}/${login}`, type: 'User', user_view_type: 'public', site_admin: false,
    },
    created_at: '2026-12-01T08:00:00Z',
    updated_at: '2026-12-01T08:00:00Z',
    body: 'Hello from a visitor.',
    author_association: 'NONE',
    reactions: { url: 'x', total_count: 0 },
    performed_via_github_app: null,
    minimized: null,
  };
  const { login: _l, userType, ...rest } = over;
  const merged = { ...base, ...rest };
  if (userType) merged.user = { ...merged.user, type: userType };
  return merged;
}

/** A stand-in for fetch: answers from `routes` (address → Response or function), records every call. */
function fakeFetch(routes) {
  const calls = [];
  const fetch = async (address, init) => {
    calls.push({ address, init });
    const route = routes[address] ?? routes['*'];
    if (!route) throw new Error(`unexpected request: ${address}`);
    return typeof route === 'function' ? route(address, init) : route.clone();
  };
  fetch.calls = calls;
  return fetch;
}
const json = (body, { status = 200, headers = {} } = {}) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', ...headers } });

function memoryStorage(initial = {}) {
  const data = new Map(Object.entries(initial));
  return { getItem: key => (data.has(key) ? data.get(key) : null), setItem: (key, value) => { data.set(key, String(value)); }, data };
}
const brokenStorage = { getItem() { throw new Error('SecurityError'); }, setItem() { throw new Error('SecurityError'); } };

const page1 = apiUrl(CONFIG, 1);
const load = options => loadGuestbook({ config: CONFIG, now: () => T0, storage: null, ...options });

/* ---------- configuration ---------- */

test('the configuration names a repository; the issue may still be missing', () => {
  assert.deepEqual(validateConfig(CONFIG), []);
  assert.deepEqual(validateConfig({ ...CONFIG, issue: null }), [], 'no issue yet is not a mistake');
  assert.deepEqual(validateConfig({ ...CONFIG, issue: '' }), []);
  assert.match(validateConfig({ ...CONFIG, owner: '' }).join('\n'), /owner/);
  assert.match(validateConfig({ ...CONFIG, owner: 'a/b' }).join('\n'), /owner/);
  assert.match(validateConfig({ ...CONFIG, owner: '-lead' }).join('\n'), /owner/);
  assert.match(validateConfig({ ...CONFIG, repo: '' }).join('\n'), /repo/);
  assert.match(validateConfig({ ...CONFIG, repo: '../x' }).join('\n'), /repo/);
  assert.match(validateConfig({ ...CONFIG, repo: '..' }).join('\n'), /repo/);
  for (const issue of [0, -1, 1.5, '7', 'abc', true]) assert.match(validateConfig({ ...CONFIG, issue }).join('\n'), /issue/, String(issue));
  assert.match(validateConfig(null).join('\n'), /guestbook/);
});

test('addresses are worked out from the configuration alone', () => {
  assert.equal(writeUrl(CONFIG), ISSUE);
  assert.equal(apiUrl(CONFIG, 2), `${API}/repos/someone/someone.github.io/issues/7/comments?per_page=${PER_PAGE}&page=2`);
  assert.equal(PER_PAGE, 100);
  assert.equal(isOpen(CONFIG), true);
  for (const closed of [{ ...CONFIG, issue: null }, { ...CONFIG, issue: '' }, { ...CONFIG, owner: '' }, { ...CONFIG, issue: 'x' }]) {
    assert.equal(isOpen(closed), false);
    assert.equal(writeUrl(closed), null);
    assert.throws(() => apiUrl(closed), /no issue/);
  }
});

test('the site\'s own configuration is well-formed', () => {
  assert.deepEqual(validateConfig(GUESTBOOK), []);
  assert.deepEqual(Object.keys(GUESTBOOK).sort(), ['issue', 'owner', 'repo']);
});

/* ---------- the body is plain text ---------- */

test('markup in a comment stays text: nothing is parsed, escaped, linked or removed', () => {
  const hostile = '<script>alert(1)</script>\n<img src=x onerror="alert(2)">\n[click](javascript:alert(3)) **bold** https://example.com &lt;b&gt; <!-- hidden -->';
  const { text, truncated } = cleanBody(hostile);
  assert.equal(text, hostile, 'exactly what was typed');
  assert.equal(truncated, false);
  const entry = toEntry(comment({ body: hostile }));
  assert.equal(entry.text, hostile);
  // The entry carries no markup of its own and no rendered form: the interface has only
  // `text` to show, and must show it with textContent.
  assert.deepEqual(Object.keys(entry).sort(), ['author', 'authorUrl', 'date', 'id', 'owner', 'text', 'truncated', 'url']);
  assert.ok(!('html' in entry) && !('body_html' in entry));
});

test('cleaning: no space at the ends, blank lines collapsed, line ends unified', () => {
  assert.equal(cleanBody('  \n\n Hello \r\n\r\n\r\n\r\nworld  \n \t \nagain\n\n').text, 'Hello\n\nworld\n\nagain');
  assert.equal(cleanBody('a\rb\u2028c').text, 'a\nb\nc');
  assert.equal(cleanBody('one\ntwo').text, 'one\ntwo', 'a single line break is kept');
  assert.equal(cleanBody('a\tb').text, 'a b');
});

test('cleaning: control characters and characters that reorder the line are removed', () => {
  assert.equal(cleanBody('a\u0000b\u0007c\u001bd\u007fe\u0085f\u009fg').text, 'abcde\nfg');
  assert.equal(cleanBody('user\u202egnp.exe').text, 'usergnp.exe', 'right-to-left override');
  assert.equal(cleanBody('\ufeffa\u2066b\u2069').text, 'ab');
  assert.equal(cleanBody('中文，Grüße, 👋🏽 👨‍👩‍👧').text, '中文，Grüße, 👋🏽 👨‍👩‍👧', 'ordinary text and emoji are untouched');
});

test('a long body is cut at the limit and marked; an emoji is never cut in half', () => {
  assert.equal(BODY_LIMIT, 600);
  const exact = cleanBody('x'.repeat(600));
  assert.equal(exact.truncated, false);
  const long = cleanBody('x'.repeat(601));
  assert.deepEqual([long.text.length, long.truncated], [600, true]);
  const emoji = cleanBody('😀'.repeat(700));
  assert.equal([...emoji.text].length, 600);
  assert.ok(emoji.text.isWellFormed(), 'no lone surrogate');
  assert.equal(cleanBody('word '.repeat(200)).text.endsWith(' '), false, 'no space left hanging at the cut');
  assert.deepEqual(cleanBody('abcdef', 3), { text: 'abc', truncated: true });
});

test('a body that is missing or empty gives an empty text', () => {
  for (const body of [undefined, null, 42, '', '   \n\t\n ', '\u0000\u200e'.replace('\u200e', '')]) {
    assert.deepEqual(cleanBody(body), { text: '', truncated: false }, JSON.stringify(body));
  }
});

/* ---------- one comment → one entry ---------- */

test('an entry holds what the interface needs and nothing that is fetched from elsewhere', () => {
  const entry = toEntry(comment({ id: 4242, login: 'octo-visitor', body: '  Nice site!\n', created_at: '2026-12-20T09:30:00Z' }));
  assert.deepEqual(entry, {
    id: 4242,
    author: 'octo-visitor',
    authorUrl: 'https://github.com/octo-visitor',
    url: `${ISSUE}#issuecomment-4242`,
    date: '2026-12-20T09:30:00Z',
    text: 'Nice site!',
    truncated: false,
    owner: false,
  });
  assert.ok(!JSON.stringify(entry).includes('avatars'), 'no avatar address');
});

test('the owner of the repository is recognised by author_association', () => {
  assert.equal(toEntry(comment({ author_association: 'OWNER' })).owner, true);
  for (const other of ['NONE', 'MEMBER', 'COLLABORATOR', 'CONTRIBUTOR', undefined]) {
    assert.equal(toEntry(comment({ author_association: other })).owner, false, String(other));
  }
});

test('bots, empty comments and comments hidden on GitHub are dropped', () => {
  assert.equal(toEntry(comment({ userType: 'Bot', login: 'helper[bot]' })), null);
  assert.equal(toEntry(comment({ body: '' })), null);
  assert.equal(toEntry(comment({ body: ' \n\n ' })), null);
  assert.equal(toEntry(comment({ body: null })), null);
  assert.equal(toEntry(comment({ minimized: { reason: 'spam' } })), null);
  assert.equal(toEntry(null), null);
  assert.equal(toEntry({ ...comment(), id: 'not-a-number' }), null);
});

test('links are only ever to github.com', () => {
  const odd = toEntry(comment({ html_url: 'javascript:alert(1)' }), ISSUE);
  assert.equal(odd.url, ISSUE, 'falls back to the issue');
  assert.equal(toEntry(comment({ html_url: 'https://github.com.evil.example/x' }), ISSUE).url, ISSUE);
  assert.equal(toEntry(comment({ html_url: 'https://evil.example/' })).url, null);
  // The author's page is built from the login, not taken from the response.
  const spoofed = comment({ login: 'real-name' });
  spoofed.user.html_url = 'https://evil.example/real-name';
  assert.equal(toEntry(spoofed).authorUrl, 'https://github.com/real-name');
  assert.equal(toEntry(comment({ login: 'a/../b?x#y' })).authorUrl, 'https://github.com/a%2F..%2Fb%3Fx%23y');
});

test('a deleted account appears as "ghost", as on GitHub; an unreadable date is null', () => {
  const orphan = toEntry(comment({ user: null }));
  assert.deepEqual([orphan.author, orphan.authorUrl], ['ghost', 'https://github.com/ghost']);
  assert.equal(toEntry(comment({ created_at: 'yesterday' })).date, null);
  assert.equal(toEntry(comment({ created_at: undefined })).date, null);
});

test('entries are sorted newest first', () => {
  const entries = toEntries([
    comment({ id: 1, created_at: '2026-01-01T00:00:00Z' }),
    comment({ id: 3, created_at: '2026-03-01T00:00:00Z' }),
    comment({ id: 2, created_at: '2026-02-01T00:00:00Z' }),
    comment({ id: 5, created_at: '2026-03-01T00:00:00Z' }),
    comment({ id: 4, userType: 'Bot' }),
    comment({ id: 6, created_at: 'broken' }),
  ]);
  assert.deepEqual(entries.map(e => e.id), [5, 3, 2, 1, 6]);
});

/* ---------- headers ---------- */

test('the Link header is read for the next and the last page', () => {
  const header = '<https://api.github.com/repositories/1/issues/7/comments?per_page=100&page=2>; rel="next", <https://api.github.com/repositories/1/issues/7/comments?per_page=100&page=5>; rel="last"';
  assert.deepEqual(parseLink(header), {
    next: 'https://api.github.com/repositories/1/issues/7/comments?per_page=100&page=2',
    last: 'https://api.github.com/repositories/1/issues/7/comments?per_page=100&page=5',
  });
  assert.deepEqual(parseLink(null), {});
  assert.deepEqual(parseLink(''), {});
});

test('a refusal for asking too often is told apart from other refusals', () => {
  const h = values => new Headers(values);
  const reset = String(T0 / 1000 + 1800);
  assert.equal(rateLimited(403, h({ 'x-ratelimit-remaining': '0', 'x-ratelimit-reset': reset }), T0), T0 + 1800_000);
  assert.equal(rateLimited(429, h({ 'x-ratelimit-remaining': '0', 'x-ratelimit-reset': reset }), T0), T0 + 1800_000);
  assert.equal(rateLimited(403, h({ 'retry-after': '90' }), T0), T0 + 90_000, 'secondary limit');
  assert.equal(rateLimited(429, h({}), T0), T0 + 60_000, 'no time given: at least a minute');
  assert.equal(rateLimited(403, h({ 'x-ratelimit-remaining': '12' }), T0), null, 'forbidden for another reason');
  assert.equal(rateLimited(404, h({ 'x-ratelimit-remaining': '0' }), T0), null);
  assert.equal(rateLimited(500, h({}), T0), null);
});

/* ---------- loading ---------- */

test('not open yet: no issue means no request', async () => {
  const fetch = fakeFetch({});
  for (const issue of [null, '', undefined]) {
    const state = await loadGuestbook({ config: { ...CONFIG, issue }, fetch, storage: memoryStorage(), now: () => T0 });
    assert.deepEqual(state, { status: 'closed', entries: [], fetchedAt: null, stale: false, problem: null, resetAt: null, partial: false, writeUrl: null });
  }
  assert.equal(fetch.calls.length, 0);
  const book = createGuestbook({ config: GUESTBOOK.issue ? { ...GUESTBOOK, issue: null } : GUESTBOOK, fetch, storage: null });
  assert.equal(book.open, false);
  assert.equal(book.initial().status, 'closed');
  assert.equal((await book.load({ force: true })).status, 'closed');
  assert.equal(fetch.calls.length, 0);
});

test('an ordinary list: one request, entries newest first, the state says "ready"', async () => {
  const fetch = fakeFetch({ [page1]: json([
    comment({ id: 11, body: 'first', created_at: '2026-12-01T00:00:00Z' }),
    comment({ id: 12, body: 'second', created_at: '2026-12-02T00:00:00Z', author_association: 'OWNER', login: 'someone' }),
  ]) });
  const state = await load({ fetch });
  assert.equal(state.status, 'ready');
  assert.deepEqual(state.entries.map(e => [e.id, e.text, e.owner]), [[12, 'second', true], [11, 'first', false]]);
  assert.deepEqual([state.fetchedAt, state.stale, state.problem, state.resetAt, state.partial, state.writeUrl], [T0, false, null, null, false, ISSUE]);
  assert.equal(fetch.calls.length, 1);
});

test('the request goes to the GitHub API only, without token, cookies or referrer', async () => {
  const fetch = fakeFetch({ [page1]: json([comment()]) });
  await load({ fetch });
  const { address, init } = fetch.calls[0];
  assert.equal(address, 'https://api.github.com/repos/someone/someone.github.io/issues/7/comments?per_page=100&page=1');
  assert.deepEqual(init.headers, { Accept: 'application/vnd.github+json' });
  assert.equal(init.credentials, 'omit');
  assert.equal(init.referrerPolicy, 'no-referrer');
  assert.ok(!('Authorization' in init.headers));
});

test('two pages: the Link header is followed until there is no next page', async () => {
  const page2 = 'https://api.github.com/repositories/99/issues/7/comments?per_page=100&page=2';
  const fetch = fakeFetch({
    [page1]: json([comment({ id: 1, created_at: '2026-01-01T00:00:00Z' }), comment({ id: 2, created_at: '2026-01-02T00:00:00Z' })],
      { headers: { link: `<${page2}>; rel="next", <${page2}>; rel="last"` } }),
    [page2]: json([comment({ id: 3, created_at: '2026-01-03T00:00:00Z' })],
      { headers: { link: `<${page1}>; rel="prev", <${page1}>; rel="first"` } }),
  });
  const state = await load({ fetch });
  assert.deepEqual(fetch.calls.map(c => c.address), [page1, page2]);
  assert.deepEqual(state.entries.map(e => e.id), [3, 2, 1]);
  assert.equal(state.partial, false);
});

test('more pages than are read: the newest pages are taken and the state says "partial"', async () => {
  const at = n => `https://api.github.com/repositories/99/issues/7/comments?per_page=100&page=${n}`;
  const link = n => [n < 6 && `<${at(n + 1)}>; rel="next"`, `<${at(6)}>; rel="last"`].filter(Boolean).join(', ');
  const routes = { [page1]: json([comment({ id: 1 })], { headers: { link: link(1) } }) };
  for (let n = 2; n <= 6; n++) routes[at(n)] = json([comment({ id: n, created_at: `2026-0${n}-01T00:00:00Z` })], { headers: { link: link(n) } });
  const fetch = fakeFetch(routes);
  const state = await load({ fetch });
  assert.equal(MAX_PAGES, 3);
  assert.deepEqual(fetch.calls.map(c => c.address), [page1, at(4), at(5), at(6)]);
  assert.deepEqual(state.entries.map(e => e.id), [6, 5, 4]);
  assert.equal(state.partial, true);
});

test('a next page outside the API is not followed', async () => {
  const fetch = fakeFetch({ [page1]: json([comment()], { headers: { link: '<https://evil.example/comments?page=2>; rel="next"' } }) });
  const state = await load({ fetch });
  assert.equal(state.status, 'error');
  assert.deepEqual(fetch.calls.map(c => c.address), [page1]);
});

test('an empty list, or one with nothing to show, says "empty"', async () => {
  assert.equal((await load({ fetch: fakeFetch({ [page1]: json([]) }) })).status, 'empty');
  const state = await load({ fetch: fakeFetch({ [page1]: json([comment({ userType: 'Bot' }), comment({ body: '  ' })]) }) });
  assert.deepEqual([state.status, state.entries, state.fetchedAt], ['empty', [], T0]);
});

test('hostile content arrives as the text that was typed', async () => {
  const body = '<script>document.cookie</script><b onclick=x>hi</b> [a](javascript:void 0)';
  const state = await load({ fetch: fakeFetch({ [page1]: json([comment({ body, login: '<img src=x>' })]) }) });
  assert.equal(state.entries[0].text, body);
  assert.equal(state.entries[0].author, '<img src=x>', 'the name is untrusted text too');
  assert.equal(state.entries[0].authorUrl, 'https://github.com/%3Cimg%20src%3Dx%3E');
});

/* ---------- the cache ---------- */

test('within five minutes the entries come from the cache; after that GitHub is asked again', async () => {
  assert.equal(CACHE_TTL, 5 * 60 * 1000);
  const storage = memoryStorage();
  const fetch = fakeFetch({ [page1]: json([comment({ id: 1 })]) });
  let clock = T0;
  const now = () => clock;
  const first = await loadGuestbook({ config: CONFIG, fetch, storage, now });
  clock = T0 + CACHE_TTL - 1;
  const second = await loadGuestbook({ config: CONFIG, fetch, storage, now });
  assert.equal(fetch.calls.length, 1, 'no second request');
  assert.deepEqual(second, first);
  assert.equal(second.fetchedAt, T0);
  clock = T0 + CACHE_TTL;
  const third = await loadGuestbook({ config: CONFIG, fetch, storage, now });
  assert.equal(fetch.calls.length, 2);
  assert.equal(third.fetchedAt, T0 + CACHE_TTL);
});

test('the cache belongs to one issue of one repository', async () => {
  const storage = memoryStorage();
  await loadGuestbook({ config: CONFIG, fetch: fakeFetch({ [page1]: json([comment()]) }), storage, now: () => T0 });
  const other = { ...CONFIG, issue: 8 };
  const fetch = fakeFetch({ [apiUrl(other, 1)]: json([]) });
  assert.equal((await loadGuestbook({ config: other, fetch, storage, now: () => T0 })).status, 'empty');
  assert.equal(fetch.calls.length, 1);
});

test('a forced refresh asks GitHub again, but not within seconds of the last request', async () => {
  const storage = memoryStorage();
  const fetch = fakeFetch({ [page1]: json([comment({ id: 1 })]) });
  let clock = T0;
  const now = () => clock;
  await loadGuestbook({ config: CONFIG, fetch, storage, now });
  clock = T0 + REFRESH_GAP - 1;
  await loadGuestbook({ config: CONFIG, fetch, storage, now, force: true });
  assert.equal(fetch.calls.length, 1, 'too soon: answered from the cache');
  clock = T0 + REFRESH_GAP;
  const state = await loadGuestbook({ config: CONFIG, fetch, storage, now, force: true });
  assert.equal(fetch.calls.length, 2);
  assert.equal(fetch.calls[1].init.cache, 'no-cache', 'past the browser\'s own cache too');
  assert.equal(fetch.calls[0].init.cache, 'default');
  assert.equal(state.fetchedAt, clock);
});

test('without storage everything works, only nothing is kept', async () => {
  for (const storage of [null, brokenStorage]) {
    const fetch = fakeFetch({ [page1]: json([comment({ id: 1 })]) });
    const a = await loadGuestbook({ config: CONFIG, fetch, storage, now: () => T0 });
    const b = await loadGuestbook({ config: CONFIG, fetch, storage, now: () => T0 + 1000 });
    assert.deepEqual([a.status, b.status], ['ready', 'ready']);
    assert.equal(fetch.calls.length, 2);
    assert.equal(createGuestbook({ config: CONFIG, fetch, storage, now: () => T0 }).initial().status, 'loading');
  }
});

test('what is in the storage is not trusted: anything this module did not write is ignored', async () => {
  const key = 'guestbook:1:someone/someone.github.io#7';
  const good = { id: 1, author: 'a', authorUrl: 'https://github.com/a', url: null, date: null, text: 't', truncated: false, owner: false };
  const tampered = [
    'not json',
    JSON.stringify({ at: T0, entries: 'nope' }),
    JSON.stringify({ at: T0, entries: [{ ...good, url: 'javascript:alert(1)' }] }),
    JSON.stringify({ at: T0, entries: [{ ...good, authorUrl: 'https://evil.example/a' }] }),
    JSON.stringify({ at: T0, entries: [{ ...good, text: 5 }] }),
    JSON.stringify({ at: 'now', entries: [good] }),
  ];
  for (const value of tampered) {
    const fetch = fakeFetch({ [page1]: json([comment({ id: 9 })]) });
    const state = await loadGuestbook({ config: CONFIG, fetch, storage: memoryStorage({ [key]: value }), now: () => T0 + 1000 });
    assert.equal(fetch.calls.length, 1, value.slice(0, 40));
    assert.deepEqual(state.entries.map(e => e.id), [9]);
  }
  // …while a well-formed record is used.
  const fetch = fakeFetch({});
  const state = await loadGuestbook({ config: CONFIG, fetch, storage: memoryStorage({ [key]: JSON.stringify({ at: T0, entries: [good] }) }), now: () => T0 + 1000 });
  assert.deepEqual([state.status, state.entries, fetch.calls.length], ['ready', [good], 0]);
});

/* ---------- when it goes wrong ---------- */

const limitedResponse = (status = 403) => json({ message: 'API rate limit exceeded' },
  { status, headers: { 'x-ratelimit-limit': '60', 'x-ratelimit-remaining': '0', 'x-ratelimit-reset': String(T0 / 1000 + 1200) } });

test('over the limit with nothing at hand: "limited", with the time GitHub will answer again', async () => {
  for (const status of [403, 429]) {
    const state = await load({ fetch: fakeFetch({ [page1]: limitedResponse(status) }) });
    assert.deepEqual(state, {
      status: 'limited', entries: [], fetchedAt: null, stale: false, problem: 'limited', resetAt: T0 + 1200_000, partial: false, writeUrl: ISSUE,
    });
  }
});

test('while the limit lasts no further request is sent, not even a forced one', async () => {
  const storage = memoryStorage();
  const fetch = fakeFetch({ [page1]: limitedResponse() });
  let clock = T0;
  const now = () => clock;
  await loadGuestbook({ config: CONFIG, fetch, storage, now });
  clock = T0 + 600_000;
  const waiting = await loadGuestbook({ config: CONFIG, fetch, storage, now, force: true });
  assert.equal(fetch.calls.length, 1);
  assert.deepEqual([waiting.status, waiting.resetAt], ['limited', T0 + 1200_000]);
  clock = T0 + 1200_000;
  await loadGuestbook({ config: CONFIG, fetch, storage, now });
  assert.equal(fetch.calls.length, 2, 'asked again once the time has come');
});

test('over the limit with older entries at hand: they are shown, marked as old', async () => {
  const storage = memoryStorage();
  let clock = T0;
  const now = () => clock;
  await loadGuestbook({ config: CONFIG, fetch: fakeFetch({ [page1]: json([comment({ id: 1, body: 'kept' })]) }), storage, now });
  clock = T0 + CACHE_TTL + 1;
  const state = await loadGuestbook({ config: CONFIG, fetch: fakeFetch({ [page1]: limitedResponse() }), storage, now });
  assert.deepEqual([state.status, state.stale, state.problem, state.resetAt, state.fetchedAt], ['ready', true, 'limited', T0 + 1200_000, T0]);
  assert.deepEqual(state.entries.map(e => e.text), ['kept']);
  // …and they are still there on the next visit during the limit.
  clock += 1000;
  const again = await loadGuestbook({ config: CONFIG, fetch: fakeFetch({}), storage, now });
  assert.deepEqual([again.status, again.stale, again.problem, again.entries.length], ['ready', true, 'limited', 1]);
});

test('network failure with older entries at hand: they are shown, marked as old', async () => {
  const storage = memoryStorage();
  let clock = T0;
  const now = () => clock;
  await loadGuestbook({ config: CONFIG, fetch: fakeFetch({ [page1]: json([comment({ id: 1, body: 'kept' })]) }), storage, now });
  clock = T0 + CACHE_TTL + 1;
  const offline = fakeFetch({ [page1]: () => { throw new TypeError('Failed to fetch'); } });
  const state = await loadGuestbook({ config: CONFIG, fetch: offline, storage, now });
  assert.deepEqual([state.status, state.stale, state.problem, state.resetAt, state.fetchedAt], ['ready', true, 'error', null, T0]);
  assert.deepEqual(state.entries.map(e => e.text), ['kept']);
  // Nothing was lost: once the network is back the next visit gets fresh entries.
  clock += 1000;
  const back = await loadGuestbook({ config: CONFIG, fetch: fakeFetch({ [page1]: json([comment({ id: 2, body: 'new' })]) }), storage, now });
  assert.deepEqual([back.status, back.stale, back.problem, back.entries[0].text], ['ready', false, null, 'new']);
});

test('failures with nothing at hand say "error" and never throw', async () => {
  const cases = {
    offline: () => { throw new TypeError('Failed to fetch'); },
    'not found': json({ message: 'Not Found' }, { status: 404 }),
    gone: json({ message: 'Issues are disabled' }, { status: 410 }),
    'server error': json({ message: 'oops' }, { status: 500 }),
    'forbidden, not a limit': json({ message: 'no' }, { status: 403, headers: { 'x-ratelimit-remaining': '41' } }),
    'not a list': json({ message: 'hello' }),
    'not json': new Response('<html>', { status: 200 }),
  };
  for (const [name, route] of Object.entries(cases)) {
    const state = await load({ fetch: fakeFetch({ [page1]: route }) });
    assert.deepEqual([state.status, state.problem, state.entries, state.resetAt], ['error', 'error', [], null], name);
  }
});

test('a failure on the second page does not leave half a list', async () => {
  const page2 = 'https://api.github.com/repositories/99/issues/7/comments?per_page=100&page=2';
  const fetch = fakeFetch({
    [page1]: json([comment({ id: 1 })], { headers: { link: `<${page2}>; rel="next"` } }),
    [page2]: () => { throw new TypeError('Failed to fetch'); },
  });
  const storage = memoryStorage();
  const state = await loadGuestbook({ config: CONFIG, fetch, storage, now: () => T0 });
  assert.deepEqual([state.status, state.entries], ['error', []]);
  assert.equal(storage.data.size, 0, 'and nothing half-read is kept');
});

/* ---------- the object the interface uses ---------- */

test('the interface can show something at once: cached entries, or "loading"', async () => {
  const storage = memoryStorage();
  let clock = T0;
  const book = createGuestbook({ config: CONFIG, fetch: fakeFetch({ [page1]: json([comment({ id: 1 })]) }), storage, now: () => clock });
  assert.deepEqual([book.open, book.writeUrl], [true, ISSUE]);
  assert.deepEqual(book.initial(), { status: 'loading', entries: [], fetchedAt: null, stale: false, problem: null, resetAt: null, partial: false, writeUrl: ISSUE });
  await book.load();
  assert.deepEqual([book.initial().status, book.initial().entries.length], ['ready', 1]);
  clock = T0 + CACHE_TTL;
  assert.equal(book.initial().status, 'loading', 'too old to show without asking');
});

test('calls made while a request is under way share its answer', async () => {
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  const fetch = fakeFetch({ [page1]: async () => { await gate; return json([comment({ id: 1 })]); } });
  const book = createGuestbook({ config: CONFIG, fetch, storage: null, now: () => T0 });
  const a = book.load();
  const b = book.load({ force: true });
  release();
  assert.equal(await a, await b);
  assert.equal(fetch.calls.length, 1);
  await book.load();
  assert.equal(fetch.calls.length, 2, 'afterwards a new call is a new request');
});

/* ---------- dates ---------- */

test('a date is written out in the language of the page, down to the day', () => {
  const date = '2026-12-29T05:12:44Z';
  assert.equal(formatDate(date, 'zh', { timeZone: 'UTC' }), '2026年12月29日');
  assert.equal(formatDate(date, 'en', { timeZone: 'UTC' }), 'December 29, 2026');
  assert.equal(formatDate(date, 'de', { timeZone: 'UTC' }), '29. Dezember 2026');
  for (const lang of ['zh', 'en', 'de']) assert.ok(!/\d:\d/.test(formatDate(date, lang)), 'no time of day');
});

test('the day is the reader\'s calendar day', () => {
  const late = '2026-12-31T23:30:00Z';
  assert.equal(formatDate(late, 'en', { timeZone: 'UTC' }), 'December 31, 2026');
  assert.equal(formatDate(late, 'en', { timeZone: 'Asia/Shanghai' }), 'January 1, 2027');
  assert.equal(formatDate(late, 'de', { timeZone: 'Europe/Berlin' }), '1. Januar 2027');
});

test('an unreadable date gives nothing rather than "Invalid Date"; an unknown language is a mistake', () => {
  for (const bad of [null, undefined, '', 'yesterday', {}, NaN]) assert.equal(formatDate(bad, 'en'), '', String(bad));
  assert.equal(formatDate(Date.parse('2026-12-29T05:12:44Z'), 'en', { timeZone: 'UTC' }), 'December 29, 2026', 'milliseconds work too');
  assert.throws(() => formatDate('2026-12-29T05:12:44Z', 'fr'), /language/);
});
