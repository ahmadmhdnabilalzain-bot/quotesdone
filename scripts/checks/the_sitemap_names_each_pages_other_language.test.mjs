// THE SITEMAP NAMES EACH PAGE'S OTHER LANGUAGE (pre-launch audit, 3 Dec 2026).
//
//   node --test scripts/checks/the_sitemap_names_each_pages_other_language.test.mjs
//
// Every page already declares its en / ar / x-default alternates in <head> (buildMeta in src/lib/seo.ts). The sitemap now says the
// same thing, in Google's sitemap format (xhtml:link rel="alternate" hreflang), so the two agree. Next 16.4.5 offers
// `alternates.languages` only for a sitemap.ts file; this site's sitemap is the route handler src/app/sitemap.xml/route.ts that
// writes the XML itself, so the protocol's own elements are written there, from the pure helper src/lib/sitemapAlternates.ts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { alternateLinks, XHTML_NS } from '../../src/lib/sitemapAlternates.ts';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (p) => readFileSync(join(ROOT, p), 'utf8');

test('a page with both languages names en, ar and x-default (the English page), reciprocally', () => {
  const x = alternateLinks('https://quotesdone.ae/faq', 'https://quotesdone.ae/ar/faq');
  assert.deepEqual([...x.matchAll(/<xhtml:link rel="alternate" hreflang="([^"]+)" href="([^"]+)"\/>/g)].map((m) => [m[1], m[2]]), [
    ['en', 'https://quotesdone.ae/faq'], ['ar', 'https://quotesdone.ae/ar/faq'], ['x-default', 'https://quotesdone.ae/faq']]);
});

test('the namespace is the one Google documents', () => {
  assert.equal(XHTML_NS, 'http://www.w3.org/1999/xhtml');
});

test('the sitemap route declares the namespace and writes the alternates on every language pair it lists', () => {
  const r = read('src/app/sitemap.xml/route.ts');
  assert.match(r, /xmlns:xhtml="\$\{XHTML_NS\}"/);
  assert.match(r, /import \{ alternateLinks, XHTML_NS \} from '@\/lib\/sitemapAlternates'/);
  // push() lists /x and /ar/x; each must carry the pair. A blog post lists its /ar twin only when it has Arabic text.
  assert.match(r, /const pair = alternateLinks\(`\$\{BASE\}\$\{path\}`, `\$\{BASE\}\/ar\$\{path\}`\)/);
  assert.match(r, /if \(p\.ar\?\.title\) \{[\s\S]*alternateLinks\(`\$\{BASE\}\/blog\/\$\{slug\}`, `\$\{BASE\}\/ar\/blog\/\$\{slug\}`\)/);
});

test('the pair matches what buildMeta declares in <head>', () => {
  const seo = read('src/lib/seo.ts');
  assert.match(seo, /languages\['ar-AE'\] = ar; languages\['ar'\] = ar;/);
  assert.match(seo, /languages\['x-default'\] = en;/);
});
