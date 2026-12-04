// THE 3 DECEMBER 2026 LEGAL REISSUE: THE SCRIPT CARRIES THE RIGHT VERSIONS, LABELS AND BODIES, AND THE CURRENT TEXTS NAME NO PHONE.
//   node --test scripts/checks/the_legal_reissue_of_3_dec_2026_carries_the_versions_and_names_no_phone.test.mjs
// ceo, 3 Dec 2026. The script is not run here (it is guarded by production state, see the audit section 12).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { signedBody } from '../legal/company_facts.mjs';
import { registryBody } from '../lib/privacy_1_9.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const SQL = 'scripts/sql/the_legal_texts_lose_the_phone_and_the_management_address_and_nobody_signs_again.sql';
const sql = read(SQL);
const legal = JSON.parse(read('src/content/legal.json'));
const block = (tag) => new RegExp(`\\$${tag}\\$([\\s\\S]*?)\\$${tag}\\$`).exec(sql)?.[1];

test('the script names the versions and labels it moves to, and the bare ampersand the database stores', () => {
  assert.ok(sql.includes("'Customer Terms & Conditions — Version 12'"), 'customer label v12');
  assert.ok(sql.includes("'Supplier Agreement — Version 19'"), 'supplier label v19');
  assert.doesNotMatch(sql.split('\n').filter((l) => /_label/.test(l) && /Version (11|12)/.test(l)).join('\n'), /&amp;/, 'a label carries an entity');
  assert.ok(sql.includes("version = 'v12'") && sql.includes("version = 'v19'"), 'versions v12 and v19');
});

test('the carry lists keep every acceptance that stands today: suppliers v17 and v18, customers v11', () => {
  assert.ok(sql.includes("('supplier_terms_carries_from', 'v17,v18', now())"), 'supplier carry must be v17,v18');
  assert.ok(sql.includes("('customer_terms_carries_from', 'v11', now())"), 'customer carry must be v11');
  assert.ok(sql.includes("'supplier_terms_carries_from') <> 'v17,v18'"), 'the probe pins the supplier carry');
});

test('the guards cover both labels, and a re-run prints a PROBE OK verdict that says it was already applied', () => {
  assert.ok(sql.includes("key = 'customer_terms_label') is distinct from 'Customer Terms & Conditions — Version 11'"));
  assert.ok(sql.includes("key = 'supplier_terms_label') is distinct from 'Supplier Agreement — Version 18'"));
  assert.ok(sql.includes("'PROBE OK: already applied and verified'"), 'a re-run prints a PROBE OK verdict that says it was already applied');
});

test('the bodies in the script are the bodies the repository generates from legal.json', () => {
  assert.equal(block('qd_terms'), signedBody(legal['terms'], null), 'the customer body is not the legal.json body');
  assert.equal(block('qd_supplier'), signedBody(legal['supplier-agreement'], '19'), 'the supplier body is not the legal.json v19 body');
});

test('no current legal text names a phone number or the management address, in English or Arabic', () => {
  const keys = ['terms', 'privacy', 'cookie-policy', 'refund-policy', 'supplier-agreement', 'acceptable-use', 'complaints'];
  for (const k of keys) for (const g of ['en', 'ar']) {
    const h = legal[k][g].html;
    assert.doesNotMatch(h, /management@quotesdone/i, `${k}/${g} names the management address`);
    assert.doesNotMatch(h, /\+971|\+1 218/, `${k}/${g} names a phone number`);
  }
});

test('the five policy rows in the sibling scripts are the registry body of each current English text', () => {
  const P = read('scripts/sql/the_public_policies_lose_the_phone_and_the_management_address_and_are_stored_at_their_new_versions.sql');
  // 3 Dec 2026, second reissue: privacy 1.11 and cookie 1.7 are stored by their own script (the_privacy_notice_names_anthropic_...),
  // checked by the_privacy_and_cookie_policies_name_what_the_code_does.test.mjs; the three others are still this script's.
  const pairs = [['refund-policy', 'refu'], ['acceptable-use', 'acc'], ['complaints', 'comp']];
  for (const [key, tag] of pairs) {
    const m = new RegExp(`v_${tag} text := \\$qd_pol_${tag}\\$([\\s\\S]*?)\\$qd_pol_${tag}\\$`).exec(P);
    assert.ok(m, `${tag} body is missing`);
    assert.equal(m[1], registryBody(legal[key].en.html), `${key}: the stored body is not the current English registry body`);
  }
  const N = read('scripts/sql/the_privacy_notice_names_anthropic_and_the_cookie_policy_lists_the_language_cookie.sql');
  for (const [key, tag] of [['privacy', 'priv'], ['cookie-policy', 'cook']]) {
    const m = new RegExp(`v_${tag} text := \\$qd_pol_${tag}\\$([\\s\\S]*?)\\$qd_pol_${tag}\\$`).exec(N);
    assert.ok(m, `${tag} body is missing from the second script`);
    assert.equal(m[1], registryBody(legal[key].en.html), `${key}: the second script's body is not the current English registry body`);
  }
});

test('both paths assert both legal_documents versions: customer terms v12 and supplier agreement v19', () => {
  // The fresh path and the re-run path share one probe block, so each assertion must appear once per path.
  assert.equal(sql.split("slug = 'customer-terms') is distinct from 'v12'").length - 1, 2, 'customer-terms v12 is not asserted on both paths');
  assert.equal(sql.split("slug = 'supplier-agreement') is distinct from 'v19'").length - 1, 2, 'supplier-agreement v19 is not asserted on both paths');
});
