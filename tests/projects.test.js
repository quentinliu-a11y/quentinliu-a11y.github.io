import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import {
  LIMITS, textLength, validateProjects, findPlaceholders, hiddenLinks, stepSelection, indexOfProject, visibleLinks, figurePath, projectActions,
} from '../assets/js/lib/projects.js';
import { readFileSync } from 'node:fs';
import { VIDEOS } from '../assets/js/content/videos.js';
import { PROJECTS } from '../assets/js/content/projects.js';

const text = (zh, en = zh, de = en) => ({ zh, en, de });
const valid = (over = {}) => ({
  id: 'demo',
  year: '2024',
  short: text('演示', 'Demo'),
  title: text('演示项目', 'Demo project'),
  summary: text('一句话。', 'One sentence.'),
  facts: { zh: ['2024'], en: ['2024'], de: ['2024'] },
  links: [],
  figure: null,
  ...over,
});

test('a well-formed project passes', () => {
  assert.deepEqual(validateProjects([valid()]), []);
});

test('ids must be present, unique and usable in an address', () => {
  assert.match(validateProjects([valid({ id: '' })]).join('\n'), /id/);
  assert.match(validateProjects([valid({ id: 'Has Space' })]).join('\n'), /id/);
  assert.match(validateProjects([valid({ id: '3' })]).join('\n'), /id/, 'a bare number would clash with addressing by position');
  assert.match(validateProjects([valid(), valid()]).join('\n'), /demo.*twice|duplicate/i);
});

test('every text needs all three languages', () => {
  const errors = validateProjects([valid({ title: { zh: '标题', en: 'Title' } })]);
  assert.equal(errors.length, 1);
  assert.match(errors[0], /demo.*title.*de/);
  assert.match(validateProjects([valid({ short: text('', 'x') })]).join('\n'), /short.*zh/);
  assert.match(validateProjects([valid({ facts: { zh: ['a'], en: ['a'] } })]).join('\n'), /facts.*de/);
});

test('text lengths follow the content budget of the visual spec (§9.2)', () => {
  assert.deepEqual(LIMITS.short, { zh: 9, en: 24, de: 24 });
  assert.deepEqual(LIMITS.title, { zh: 22, en: 80, de: 80 });
  assert.deepEqual(LIMITS.summary, { zh: 90, en: 260, de: 260 });
  assert.equal(LIMITS.facts, 3);
  assert.equal(LIMITS.links, 2);
  assert.match(validateProjects([valid({ short: text('一二三四五六七八九十', 'ok') })]).join('\n'), /short.*zh.*10.*9/);
  assert.match(validateProjects([valid({ short: text('好', 'x'.repeat(25)) })]).join('\n'), /short.*en.*25.*24/);
  assert.match(validateProjects([valid({ facts: { zh: ['a', 'b', 'c', 'd'], en: ['a'], de: ['a'] } })]).join('\n'), /facts/);
  assert.match(validateProjects([valid({ links: [{ kind: 'paper', href: 'a' }, { kind: 'code', href: 'b' }, { kind: 'code', href: 'c' }] })]).join('\n'), /links/);
});

test('soft hyphens and zero-width spaces do not count towards the length', () => {
  assert.equal(textLength('selbst\u00adbalancierendes'), 20);
  assert.equal(textLength('一个\u200b我'), 3);
  assert.equal(textLength('𝒜b'), 2, 'counts code points, not UTF-16 units');
});

test('links need a known kind; the target may still be missing', () => {
  assert.deepEqual(validateProjects([valid({ links: [{ kind: 'paper', href: '' }] })]), []);
  assert.match(validateProjects([valid({ links: [{ kind: 'video', href: 'x' }] })]).join('\n'), /links.*video/);
  assert.match(validateProjects([valid({ links: [{ kind: 'paper', href: 'javascript:alert(1)' }] })]).join('\n'), /links.*href/);
});

test('visibleLinks drops links without a target', () => {
  const p = valid({ links: [{ kind: 'paper', href: '' }, { kind: 'code', href: 'https://example.org/x' }] });
  assert.deepEqual(visibleLinks(p), [{ kind: 'code', href: 'https://example.org/x' }]);
});

test('the placeholder list may only name real fields', () => {
  assert.deepEqual(validateProjects([valid({ placeholder: ['title', 'figure'] })]), []);
  assert.match(validateProjects([valid({ placeholder: ['titel'] })]).join('\n'), /placeholder.*titel/);
});

test('findPlaceholders lists what is still provisional', () => {
  const projects = [valid({ id: 'a', placeholder: ['title', 'summary'] }), valid({ id: 'b' }), valid({ id: 'c', placeholder: [] })];
  assert.deepEqual(findPlaceholders(projects), [{ id: 'a', fields: ['title', 'summary'] }]);
});

test('findPlaceholders also catches what was never filled in, marked or not', () => {
  const projects = [valid({ id: 'a', figure: null }), valid({ id: 'b', links: [{ kind: 'paper', href: '' }], figure: 'b' })];
  assert.deepEqual(findPlaceholders(projects, { strict: true }), [{ id: 'a', fields: ['figure'] }]);
});

test('a link without an address is not a placeholder: it is simply not shown, and can be listed', () => {
  const projects = [
    valid({ id: 'a', figure: 'a', links: [{ kind: 'paper', href: '' }, { kind: 'code', href: 'https://example.org/x' }] }),
    valid({ id: 'b', figure: 'b', links: [] }),
    valid({ id: 'c', figure: 'c', links: [{ kind: 'paper', href: '' }, { kind: 'code', href: '' }] }),
  ];
  assert.deepEqual(findPlaceholders(projects, { strict: true }), []);
  assert.deepEqual(hiddenLinks(projects), [{ id: 'a', kinds: ['paper'] }, { id: 'c', kinds: ['paper', 'code'] }]);
});

test('stepSelection moves within the list and reports hitting either end', () => {
  assert.deepEqual(stepSelection(0, 1, 5), { index: 1, edge: 0 });
  assert.deepEqual(stepSelection(3, -1, 5), { index: 2, edge: 0 });
  assert.deepEqual(stepSelection(0, -1, 5), { index: 0, edge: -1 });
  assert.deepEqual(stepSelection(4, 1, 5), { index: 4, edge: 1 });
  assert.deepEqual(stepSelection(2, -Infinity, 5), { index: 0, edge: 0 }, 'Home');
  assert.deepEqual(stepSelection(2, Infinity, 5), { index: 4, edge: 0 }, 'End');
  assert.deepEqual(stepSelection(0, -Infinity, 5), { index: 0, edge: 0 }, 'Home at the start is not a bump');
  assert.deepEqual(stepSelection(0, 1, 1), { index: 0, edge: 1 });
});

test('indexOfProject finds by id and falls back to the first', () => {
  const projects = [valid({ id: 'a' }), valid({ id: 'b' })];
  assert.equal(indexOfProject(projects, 'b'), 1);
  assert.equal(indexOfProject(projects, 'zzz'), 0);
  assert.equal(indexOfProject(projects, null), 0);
});

test('the site manifest is valid', () => {
  assert.deepEqual(validateProjects(PROJECTS), []);
  assert.ok(PROJECTS.length >= 1);
});

test('the site manifest keeps the order agreed in the spec', () => {
  assert.deepEqual(PROJECTS.map(p => p.id).slice(0, 5), ['unicycle', 'mcm-2024', 'mcm-2025', 'cumcm-2024', 'pcaai-2025']);
});

test('figurePath maps a figure name to its module, relative to assets/js/', () => {
  assert.equal(figurePath('pcaai-2025'), 'figures/pcaai-2025.js');
  assert.throws(() => figurePath('../evil'));
  assert.throws(() => figurePath(''));
});

test('every figure named in the manifest exists as a module', () => {
  for (const p of PROJECTS) {
    if (!p.figure) continue;
    const url = new URL('../assets/js/' + figurePath(p.figure), import.meta.url);
    assert.ok(existsSync(url), `${p.id}: ${url.pathname} is missing`);
  }
});

/* ---------- the line of links under a project's facts ---------- */

test('a link without an address is not on the line; a project with nothing to show has no line', () => {
  const none = { links: [{ kind: 'paper', href: '' }] };
  assert.deepEqual(projectActions(none), [], 'an empty list: the page leaves the line out');
  assert.deepEqual(projectActions(none, false), []);
  assert.deepEqual(projectActions({ links: [] }), []);
  assert.deepEqual(projectActions(none, true), [{ kind: 'demo' }], 'the way to the demo videos is there without any link');
  assert.deepEqual(projectActions({ links: [{ kind: 'paper', href: '' }, { kind: 'code', href: 'https://example.org/code' }] }, true),
    [{ kind: 'code', href: 'https://example.org/code' }, { kind: 'demo' }], 'links first, in their order; the demos last');
});

test('nothing but real entries ever reaches the line: no null, no empty address', () => {
  // Once a missing demo link was passed on as `null`, and the page printed the word "null".
  for (const p of PROJECTS) {
    for (const demos of [false, true]) {
      const actions = projectActions(p, demos);
      for (const action of actions) {
        assert.ok(action && typeof action === 'object', `${p.id}: an entry is ${action}`);
        assert.ok(typeof action.kind === 'string' && action.kind !== '', p.id);
        if (action.kind !== 'demo') assert.ok(typeof action.href === 'string' && action.href !== '', `${p.id}: ${action.kind} has no address`);
      }
      assert.equal(actions.length, visibleLinks(p).length + (demos ? 1 : 0), p.id);
    }
  }
});

test('the projects whose links have no address yet show no line of links', () => {
  const bare = PROJECTS.filter(p => visibleLinks(p).length === 0 && !VIDEOS[p.id]?.length);
  assert.ok(bare.some(p => p.id === 'mcm-2025'), 'mcm-2025 is the project the fault was seen on');
  for (const p of bare) assert.deepEqual(projectActions(p, Boolean(VIDEOS[p.id]?.length)), [], p.id);
});

test('the page builds that line from the list, and hides it when the list is empty', () => {
  const source = readFileSync(new URL('../assets/js/ui/engineer.js', import.meta.url), 'utf8');
  assert.match(source, /projectActions\(p, sheets\.includes\('demos'\)\)/);
  assert.match(source, /line\.hidden = actions\.length === 0/);
  // A conditional child that may be null must not be handed to replaceChildren: it prints "null".
  for (const call of source.matchAll(/replaceChildren\(([^;]*)\);/gs)) {
    assert.ok(!/\?[^:]*:\s*null\s*\)?\s*$/.test(call[1].trim()), `replaceChildren may be given null: ${call[0].slice(0, 80)}`);
  }
});
