// node --test scripts/checks/the_canonical_redirect_and_the_matcher_agree.test.mjs
//
// The one-main-address rule lives in two places that must say the same thing: canonicalRedirectTarget()
// in src/lib/domains.ts (what to redirect) and the matcher in src/middleware.ts (which requests reach it
// at all). A request the matcher skips is never redirected, however right the function is, and a path
// the function exempts but the matcher runs is only wasted work. Found in review, 3 Dec 2026:
//   - the function's generic "any dot at the end" exemption served /privacy/v1.6 and /ar/privacy/v1.10
//     (versioned legal pages) on quotesdone.com instead of redirecting them;
//   - the matcher's `(?!api|...)` had no slash, so /apiary and /api-docs never reached the middleware.
// This compiles the matcher with Next's own compiler (as a_wrong_url_gets_the_designed_404 does) and asks
// both halves about the same paths. domains.ts has no imports and only erasable types, so node reads it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { canonicalRedirectTarget, STATIC_FILE_EXTENSIONS } from '../../src/lib/domains.ts';

const ROOT = join(import.meta.dirname, '..', '..');
const require = createRequire(join(ROOT, 'package.json'));
const { getMiddlewareMatchers } = require('next/dist/build/analysis/get-page-static-info.js');

const src = readFileSync(join(ROOT, 'src', 'middleware.ts'), 'utf8');
const block = src.slice(src.indexOf('matcher:'), src.indexOf('\n  ]', src.indexOf('matcher:')));
const patterns = [...block.replace(/\/\/.*$/gm, '').matchAll(/'([^']+)'/g)].map((m) => m[1].replace(/\\\\/g, '\\'));
const matchers = getMiddlewareMatchers(patterns, { basePath: '' }).map((m) => new RegExp(m.regexp));
const runs = (path) => matchers.some((re) => re.test(path));
const redirects = (pathname, host = 'quotesdone.com') => canonicalRedirectTarget({ host, method: 'GET', pathname, search: '' }) !== null;

const PAGES = ['/privacy/v1.6', '/cookie-policy/v1.5', '/ar/privacy/v1.10', '/services/x.y', '/apiary', '/api-docs', '/universal', '/zz-nope', '/about'];
const MACHINERY = ['/api/x', '/api', '/u/abc', '/m/brand/x.png', '/_next/static/a.js', '/_vercel/insights/script.js',
  '/robots.txt', '/sitemap.xml', '/favicon.ico', '/llms.txt', '/brand/pwa-512.png', '/manifest.webmanifest', '/ocr/lang/eng.traineddata.gz', '/en/opengraph-image'];

test('a dotted page path is a page: the function redirects it and the matcher runs for it', () => {
  for (const p of PAGES) {
    assert.ok(redirects(p), `${p} is a page and must be redirected on quotesdone.com`);
    assert.ok(runs(p), `${p} never reaches the middleware, so it would not be redirected`);
  }
});

test('machinery and static files: not redirected, and the matcher leaves them alone', () => {
  for (const p of MACHINERY) assert.ok(!redirects(p), `${p} must not be redirected`);
  // bare /u and /m are left out of MACHINERY: the matcher's `u/` and `m/` need the slash, the function exempts both forms
  for (const p of MACHINERY) assert.ok(!runs(p), `${p} must not run the middleware`);
});

test('the matcher exempts a whole segment, not a prefix: /apiary and /api-docs run, /api and /api/x do not', () => {
  for (const p of ['/apiary', '/api-docs', '/_nextra', '/_vercelish']) assert.ok(runs(p), `${p} is a page, the middleware must see it`);
  for (const p of ['/api', '/api/x', '/_next', '/_next/static/a.js', '/_vercel/x', '/u/abc', '/m/brand/x.png']) assert.ok(!runs(p), `${p} is machinery`);
});

test('the matcher and the function use the same extension list', () => {
  const catchAll = patterns.find((p) => p.startsWith('/((?!'));
  const m = catchAll.match(/\.\*\\\.\(\?:([^)]*)\)\$/);
  assert.ok(m, 'the catch-all entry no longer names the static-file extensions');
  assert.deepEqual(m[1].split('|'), [...STATIC_FILE_EXTENSIONS]);
});

test('for every listed extension and for none other: both halves exempt the file, both halves keep the page', () => {
  for (const ext of STATIC_FILE_EXTENSIONS) {
    const p = `/some/file.${ext}`;
    assert.ok(!redirects(p), `.${ext} must not redirect`);
    assert.ok(!matchers.some((re, i) => patterns[i].startsWith('/((?!') && re.test(p)), `.${ext} must not run the catch-all`);
  }
  for (const ext of ['6', '10', 'y', 'html', 'php']) {
    const p = `/some/page.${ext}`;
    assert.ok(redirects(p), `.${ext} is not a static file: ${p} redirects`);
    assert.ok(runs(p), `.${ext} is not a static file: the catch-all must run for ${p}`);
  }
});

test('whatever the matcher skips, the function would not have redirected (no silently lost redirect)', () => {
  const corpus = [...PAGES, ...MACHINERY, '/', '/en', '/ar/me', '/terms/v9', '/me', '/portal', '/a.b/c', '/x.css/y', '/x/y.css'];
  for (const host of ['quotesdone.com', 'www.quotesdone.com', 'www.quotesdone.ae'])
    for (const p of corpus) if (!runs(p)) assert.ok(!redirects(p, host), `${p} on ${host}: matcher skips it but the function would redirect it`);
});
