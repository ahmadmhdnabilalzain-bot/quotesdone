// THE CONTACT FORM ASKS FOR CONSENT AND IS SAFE WITHOUT JAVASCRIPT (pre-launch audit, 3 Dec 2026).
//
//   node --test scripts/checks/the_contact_form_asks_consent_and_is_safe_without_javascript.test.mjs
//
// 1. Both languages carry a required, unticked `consent` checkbox that links to the Privacy Policy.
// 2. Without JavaScript the form cannot put the visitor's details in the address bar: method="post", a submit button that ships
//    disabled (blocks implicit submission too) and a visible <noscript> line that names info@quotesdone.com.
// 3. With JavaScript the component enables the button and sends consent as the boolean the function demands.
// 4. contact_submit refuses a post without consent: the Deno tests in supabase/functions/contact_submit pin the 422.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const contact = JSON.parse(read('src/content/marketing.json')).contact;
const form = (g) => /<form id="cform"[\s\S]*?<\/form>/.exec(contact[g].html)[0];

for (const [g, privacy] of [['en', '/privacy/'], ['ar', '/ar/privacy/']]) {
  test(`${g}: a required consent checkbox links to the Privacy Policy and starts unticked`, () => {
    const f = form(g);
    const box = /<input type="checkbox" name="consent"([^>]*)>/.exec(f);
    assert.ok(box, 'no consent checkbox');
    assert.match(box[1], /\brequired\b/);
    assert.doesNotMatch(box[1], /\bchecked\b/, 'the box must start unticked');
    assert.ok(new RegExp(`<label[^>]*>\\s*<input type="checkbox" name="consent"[\\s\\S]*?<a href="${privacy}"[\\s\\S]*?</label>`).test(f), 'the label does not link to the privacy page');
  });
  test(`${g}: without JavaScript the form posts, cannot be sent and says why`, () => {
    const f = form(g);
    assert.match(f, /^<form id="cform" method="post" action="\/contact\/"/);
    assert.match(f, /<button class="btn" type="submit" disabled /);
    assert.match(f, /<noscript>[^]*info@quotesdone\.com[^]*<\/noscript>/);
    assert.ok(f.indexOf('<noscript>') < f.indexOf('</form>'), 'the noscript line is outside the form');
  });
}

test('the component enables the button and sends consent as a boolean', () => {
  const c = read('src/components/ContactInner.tsx');
  assert.match(c, /if \(Sub\) Sub\.disabled = false;/);
  assert.match(c, /data\.consent = data\.consent === 'on';/);
});

test('contact_submit answers 422 without consent, after the honeypot', () => {
  const s = read('supabase/functions/contact_submit/index.ts');
  const honeypot = s.indexOf("String(b.company||'').trim() !== ''");
  const consent = s.indexOf('b.consent !== true');
  assert.ok(honeypot > 0 && consent > honeypot, 'consent must be checked after the honeypot');
  assert.match(s, /b\.consent !== true\) return J\(\{[^}]*error_ar[^}]*\}, 422\)/);
});
