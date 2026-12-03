// THE PRIVACY NOTICE AND THE COOKIE POLICY NAME WHAT THE CODE DOES (pre-launch audit, 3 Dec 2026).
//
//   node --test scripts/checks/the_privacy_and_cookie_policies_name_what_the_code_does.test.mjs
//
// 1. Privacy 1.11: section 6 names Anthropic (every model call goes to api.anthropic.com, supabase/functions/ai_gateway) and no longer
//    names OpenRouter as a provider, which was cancelled on 1 Dec 2026 (founder ledger 1745).
// 2. Cookie Policy 1.7: the NEXT_LOCALE cookie the platform sets is listed, in both languages, and matches the code.
// 3. Each reissue differs from the version it replaces only in the pairs of scripts/lib/privacy_1_11.mjs and cookie_1_7.mjs: undoing
//    them reproduces, byte for byte, the 1.10 and 1.6 bodies that scripts/sql/the_public_policies_lose_the_phone_... stored.
// 4. scripts/sql/the_privacy_notice_names_anthropic_and_the_cookie_policy_lists_the_language_cookie.sql guards on those stored
//    copies, archives them, stores the English registry body of the current texts and is in MANIFEST.txt.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { registryBody } from '../lib/privacy_1_9.mjs';
import { privacyAt110 } from '../lib/privacy_1_11.mjs';
import { cookieAt16 } from '../lib/cookie_1_7.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const legal = JSON.parse(read('src/content/legal.json'));
const facts = JSON.parse(read('src/content/company_facts.json'));
const sha = (s) => createHash('sha256').update(s, 'utf8').digest('hex');
const NEW_SQL = 'scripts/sql/the_privacy_notice_names_anthropic_and_the_cookie_policy_lists_the_language_cookie.sql';
const OLD_SQL = 'scripts/sql/the_public_policies_lose_the_phone_and_the_management_address_and_are_stored_at_their_new_versions.sql';
const block = (sql, tag) => new RegExp(`\\$${tag}\\$([\\s\\S]*?)\\$${tag}\\$`).exec(sql)?.[1];

test('the code calls Anthropic only: the gateway has one provider URL and no OpenRouter address', () => {
  assert.match(read('supabase/functions/ai_gateway/anthropic_direct.ts'), /ANTHROPIC_URL = 'https:\/\/api\.anthropic\.com\//);
  assert.doesNotMatch(read('supabase/functions/ai_gateway/handle.ts'), /openrouter\.ai/i, 'the gateway calls OpenRouter again: name it in the privacy notice');
});

test('privacy 1.11 names Anthropic and not OpenRouter as a provider, in both languages, and the version is pinned', () => {
  for (const g of ['en', 'ar']) {
    const h = legal.privacy[g].html;
    const items = [...h.matchAll(/<li>([^<]*Anthropic[^<]*)<\/li>/g)].map((m) => m[1]);
    assert.equal(items.length, 1, `${g}: exactly one service-provider line names Anthropic`);
    assert.doesNotMatch(items[0], /OpenRouter|Google/, `${g}: the Anthropic line still names another provider`);
    assert.ok(!/<li>[^<]*OpenRouter/.test(h), `${g}: a list item still names OpenRouter as a provider`);
  }
  assert.ok(legal.privacy.en.html.includes('Version 1.11 · Last updated 3 December 2026'));
  assert.ok(legal.privacy.ar.html.includes('الإصدار 1.11 · آخر تحديث 3 ديسمبر 2026'));
  assert.equal(facts.documents.privacy.version, '1.11');
});

test('cookie policy 1.7 lists NEXT_LOCALE as an essential cookie in both languages, and the version is pinned', () => {
  for (const g of ['en', 'ar']) {
    assert.match(legal['cookie-policy'][g].html, /<li>[^<]*NEXT_LOCALE[^<]*<\/li>/, `${g}: no list item names the language cookie`);
  }
  assert.ok(legal['cookie-policy'].en.html.includes('Version 1.7 · Last updated 3 December 2026'));
  assert.ok(legal['cookie-policy'].ar.html.includes('الإصدار 1.7 · آخر تحديث 3 ديسمبر 2026'));
  assert.equal(facts.documents['cookie-policy'].version, '1.7');
});

test('the cookie the policy lists is the cookie the code sets: its name and the one-year sign-in lifetime', () => {
  const src = read('src/lib/documentLocale.ts');
  assert.match(src, /LOCALE_COOKIE = 'NEXT_LOCALE'/);
  assert.match(src, /\$\{LOCALE_COOKIE\}=\$\{lang\};path=\/;max-age=31536000;samesite=lax/, 'the sign-in cookie is no longer one year: change the policy');
  assert.match(legal['cookie-policy'].en.html, /for one year/);
});

test('undoing the 1.11 and 1.7 edits reproduces the stored 1.10 and 1.6 bodies byte for byte', () => {
  const old = read(OLD_SQL);
  assert.equal(registryBody(privacyAt110(legal.privacy.en.html, 'en')), block(old, 'qd_pol_priv'));
  assert.equal(registryBody(cookieAt16(legal['cookie-policy'].en.html, 'en')), block(old, 'qd_pol_cook'));
});

test('the script guards on the stored 1.10 / 1.6, archives them, stores the current English bodies and prints a verdict', () => {
  const s = read(NEW_SQL);
  const old = read(OLD_SQL);
  assert.equal(block(s, 'qd_pol_priv'), registryBody(legal.privacy.en.html), 'privacy body is not the current English registry body');
  assert.equal(block(s, 'qd_pol_cook'), registryBody(legal['cookie-policy'].en.html), 'cookie body is not the current English registry body');
  assert.ok(s.includes(sha(block(old, 'qd_pol_priv'))), 'the guard does not pin the sha256 of the stored 1.10 body');
  assert.ok(s.includes(sha(block(old, 'qd_pol_cook'))), 'the guard does not pin the sha256 of the stored 1.6 body');
  for (const needle of ["'1.11'", "'1.7'", "'1.10'", "'1.6'", 'privacy-v1.10', 'cookie-policy-v1.6', "'archived'",
    "'PROBE OK: applied and verified'", "'PROBE OK: already applied and verified'"]) assert.ok(s.includes(needle), `the script lacks ${needle}`);
  assert.doesNotMatch(s, /\bexecute\s+(format|replace|'|v_)/i, 'dynamic SQL');
  assert.ok(s.trimEnd().endsWith('end as verdict;'), 'the verdict select is not last');
  assert.ok(read('scripts/sql/MANIFEST.txt').split(/\r?\n/).includes(NEW_SQL), 'the script is not in MANIFEST.txt');
  for (const tag of ['qd_pol_priv', 'qd_pol_cook']) assert.ok(!/\+971|\+1 218|management@/.test(block(s, tag)), `${tag}: a stored body carries a phone number or the management address`);
});
