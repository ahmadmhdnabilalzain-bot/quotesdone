// The website's origins are written twice: src/lib/domains.ts (the Next app) and
// supabase/functions/_shared/site_origins.ts (the edge functions). They cannot import each other (two
// runtimes), so this check fails the moment the two lists, or the canonical and legacy constants,
// differ. OWNER, 3 Dec 2026: quotesdone.ae is the one canonical address.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = (p) => fs.readFileSync(new URL('../../' + p, import.meta.url), 'utf8');
const next = read('src/lib/domains.ts');
const edge = read('supabase/functions/_shared/site_origins.ts');

const constant = (src, name) => (src.match(new RegExp(`export const ${name}\\b[^=]*=\\s*'([^']+)'`)) || [])[1];
const list = (src) => {
  const m = src.match(/export const SITE_ORIGINS\b[^=]*=\s*\[([\s\S]*?)\]/);
  return m ? [...m[1].matchAll(/'([^']+)'/g)].map((x) => x[1]) : null;
};

test('canonical origin is https://quotesdone.ae in both runtimes', () => {
  assert.equal(constant(next, 'CANONICAL_ORIGIN'), 'https://quotesdone.ae');
  assert.equal(constant(edge, 'CANONICAL_ORIGIN'), 'https://quotesdone.ae');
});
test('the legacy origin is the same in both runtimes', () => {
  assert.equal(constant(next, 'LEGACY_ORIGIN'), 'https://quotesdone.com');
  assert.equal(constant(edge, 'LEGACY_ORIGIN'), constant(next, 'LEGACY_ORIGIN'));
});
test('SITE_ORIGINS is the same four hosts, in the same order, in both runtimes', () => {
  const a = list(next), b = list(edge);
  assert.ok(a && b, 'SITE_ORIGINS not found');
  assert.deepEqual(a, b);
  assert.deepEqual([...a].sort(), ['https://quotesdone.ae', 'https://quotesdone.com', 'https://www.quotesdone.ae', 'https://www.quotesdone.com']);
});
