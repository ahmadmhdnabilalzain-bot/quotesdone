// THE ACCESSIBILITY STATEMENT IS A LINKED, LISTED, HONEST PAGE (pre-launch audit, 3 Dec 2026).
//
//   node --test scripts/checks/the_accessibility_statement_is_a_linked_listed_honest_page.test.mjs
//
// /accessibility and /ar/accessibility exist, are routed by the middleware, linked from the footer in both languages and listed in
// the sitemap (the sitemap lists every key of marketing.json; buildMeta gives each page one canonical on the main address and the
// reciprocal hreflang set). The statement aims at WCAG 2.2 AA, claims no conformance or certification, and says how to report a
// barrier. Its title is 50 to 60 characters as search engines show it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { fitTitle } from '../../src/lib/titleFit.ts';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const page = JSON.parse(read('src/content/marketing.json')).accessibility;

test('the page exists, is built like the other marketing pages and is routed with and without /ar', () => {
  assert.ok(page, 'marketing.json has no accessibility entry');
  const src = read('src/app/[locale]/accessibility/page.tsx');
  assert.match(src, /mkMeta\('accessibility', locale\)/);
  assert.match(src, /<MarketingDoc slug="accessibility" locale=\{locale\} \/>/);
  const m = read('src/middleware.ts');
  assert.ok(m.includes("'/accessibility', '/(ar|en)/accessibility'"), 'the matcher does not route /accessibility');
});

test('the sitemap lists it from marketing.json (both languages) and buildMeta gives one canonical and the hreflang set', () => {
  const sm = read('src/app/sitemap.xml/route.ts');
  assert.match(sm, /for \(const slug of Object\.keys\(marketing as Record<string, unknown>\)\) push\('\/' \+ slug/);
  const seo = read('src/lib/seo.ts');
  assert.match(seo, /const canonical = locale === 'ar' && bilingual \? ar : en;/);
  assert.match(seo, /languages\['x-default'\] = en;/);
});

test('both footers link to it', () => {
  assert.match(read('src/components/SiteFooter.tsx'), /\['\/accessibility', t\('footer\.accessibility'\)\]/);
  assert.equal(JSON.parse(read('messages/en.json')).footer.accessibility, 'Accessibility');
  assert.equal(JSON.parse(read('messages/ar.json')).footer.accessibility, 'إمكانية الوصول');
});

test('the title as shown is 50 to 60 characters in both languages', () => {
  for (const g of ['en', 'ar']) {
    const n = [...fitTitle(page[g].title)].length;
    assert.ok(n >= 50 && n <= 60, `${g}: title is ${n} characters`);
  }
});

test('the statement aims at WCAG 2.2 AA, claims neither conformance nor certification, and says how to report a barrier', () => {
  const en = page.en.html, ar = page.ar.html;
  assert.match(en, /WCAG\) 2\.2 at level AA/);
  assert.match(en, /We do not claim that QuotesDone conforms to WCAG 2\.2 AA, and it holds no accessibility certification/);
  assert.doesNotMatch(en, /\b(fully|is|are) (compliant|conformant)\b|is certified/i);
  assert.match(ar, /<bdi dir="ltr">WCAG 2\.2<\/bdi> عند المستوى <bdi dir="ltr">AA<\/bdi>/);
  assert.match(ar, /لا ندّعي أن QuotesDone مطابق/);
  for (const [h, contact] of [[en, '/contact/'], [ar, '/ar/contact/']]) {
    assert.ok(h.includes(`<a href="${contact}">`), 'no contact-form link');
    assert.ok(h.includes('info@quotesdone.com'), 'no info@quotesdone.com');
  }
  assert.match(en, /Last updated 3 December 2026/);
  assert.match(ar, /آخر تحديث 3 ديسمبر 2026/);
  assert.ok(en.includes('<a href="/">Home</a>') && ar.includes('<a href="/ar/">'), 'crumb links');
});
