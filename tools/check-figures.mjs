// Measure the A3 figures in a real browser: no text outside its box, nothing overlapping,
// every stage tag as wide as its text, every illustration there
// (docs/design/figure-spec.md §15, items 3, 9, 10 and 12).
// And the other sheets of each project ("flaws and fixes", the demo videos), for every project
// in every language: at the fixed size of a sheet, 1188 × 1680, the content must end at or
// above 1596 and nothing may be wider than its column (docs/design/visual-spec.md §7.10, §9.2).
// A sheet does not grow: what is too much would be cut off.
//
//   node tools/check-figures.mjs                 fails (exit code 1) on any problem, including a line
//                                                that fills more than 94 % of its box (§15.3)
//   node tools/check-figures.mjs --allow-tight   lists such lines without failing
//
// Run it again whenever the texts or the illustrations change (after tools/sync-figures.mjs,
// tools/build_figure_assets.py or tools/import-notes.mjs). The measuring is done by tools/figure-check.html, which can
// also be opened by hand; this script serves the repository on a local port, opens that page
// in a headless Chrome or Edge and reads the report back. Nothing is installed.
//
// The browser is looked for in the usual places; set BROWSER to the path of a Chromium-based
// browser to choose one.

import { createServer } from 'node:http';
import { readFile, mkdtemp, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, extname, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml',
  '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2',
};

function findBrowser() {
  const env = process.env;
  const candidates = [
    env.BROWSER, env.CHROME_PATH,
    ...[env.PROGRAMFILES, env['PROGRAMFILES(X86)'], env.LOCALAPPDATA].filter(Boolean).flatMap(base => [
      join(base, 'Google', 'Chrome', 'Application', 'chrome.exe'),
      join(base, 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
      join(base, 'Chromium', 'Application', 'chrome.exe'),
    ]),
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/microsoft-edge',
  ];
  return candidates.find(path => path && existsSync(path));
}

/** The repository over http on a free local port; only files inside it are served. */
function serve() {
  const server = createServer(async (request, response) => {
    try {
      const path = normalize(join(root, decodeURIComponent(new URL(request.url, 'http://x').pathname)));
      if (!path.startsWith(root.endsWith(sep) ? root : root + sep)) throw new Error('outside');
      const body = await readFile(path);
      response.writeHead(200, { 'content-type': TYPES[extname(path)] ?? 'application/octet-stream', 'cache-control': 'no-store' });
      response.end(body);
    } catch {
      response.writeHead(404).end('not found');
    }
  });
  return new Promise(resolve => server.listen(0, '127.0.0.1', () => resolve(server)));
}

/** The page after its scripts have finished, as the browser would save it. */
function dumpDom(browser, url, profile) {
  return new Promise((resolve, reject) => {
    const child = spawn(browser, [
      '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--disable-extensions',
      '--hide-scrollbars', '--force-device-scale-factor=1', '--window-size=1300,900',
      `--user-data-dir=${profile}`, '--virtual-time-budget=60000', '--dump-dom', url,
    ], { stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '';
    let err = '';
    child.stdout.on('data', chunk => { out += chunk; });
    child.stderr.on('data', chunk => { err += chunk; });
    const timer = setTimeout(() => { child.kill(); reject(new Error('the browser did not finish within two minutes')); }, 120000);
    child.on('error', error => { clearTimeout(timer); reject(error); });
    child.on('close', () => { clearTimeout(timer); out ? resolve(out) : reject(new Error(`the browser printed nothing. ${err.slice(0, 400)}`)); });
  });
}

const allowTight = process.argv.includes('--allow-tight');
const browser = findBrowser();
if (!browser) {
  console.error('No Chrome, Edge or Chromium found. Set BROWSER to the path of one, or open tools/figure-check.html by hand over a local server.');
  process.exit(2);
}
const server = await serve();
const profile = await mkdtemp(join(tmpdir(), 'figure-check-'));
let code = 1;
try {
  const url = `http://127.0.0.1:${server.address().port}/tools/figure-check.html`;
  const dom = await dumpDom(browser, url, profile);
  const found = dom.match(/<script type="application\/json" id="result">(.*?)<\/script>/s);
  if (!found) throw new Error('the page did not finish measuring (no result in the page)');
  const result = JSON.parse(found[1]);
  const report = dom.match(/<pre id="report"[^>]*>(.*?)<\/pre>/s)?.[1] ?? '';
  console.log(report.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&'));
  const missing = [...new Set(result.results.flatMap(r => r.missing ?? []))];
  if (missing.length) console.log(`Illustrations not delivered yet (grey blocks): ${missing.join(', ')}`);
  code = result.failed || (result.tight && !allowTight) ? 1 : 0;
} catch (error) {
  console.error(`The check could not be run: ${error.message}`);
  code = 2;
} finally {
  server.close();
  await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }).catch(() => {});
}
process.exit(code);
