// Run: deno test supabase/functions/_shared/customer_terms.test.ts
import { assertEquals } from 'jsr:@std/assert@1';
import { needsReacceptance, customerTermsRecord } from './customer_terms.ts';

const secOf = (m: Record<string, string>) => async (k: string) => m[k] ?? null;

Deno.test('an older accepted version needs re-acceptance; the current one, none, or no current do not', () => {
  assertEquals(needsReacceptance({ tos_accepted_at: '2026-09-01', tos_version: 'v8' }, 'v9'), true);
  assertEquals(needsReacceptance({ tos_accepted_at: '2026-09-01', tos_version: 'v9' }, 'v9'), false);
  assertEquals(needsReacceptance({ tos_accepted_at: null, tos_version: null }, 'v9'), false); // sign-up handles it
  assertEquals(needsReacceptance({ tos_accepted_at: '2026-09-01', tos_version: 'v8' }, null), false);
});

Deno.test('the record carries the SHA only when the pin is for the version accepted', async () => {
  const r1 = await customerTermsRecord(secOf({ customer_terms_version: 'v9', terms_sha256_customer_version: 'v9', terms_sha256_customer: 'abc' }), '1.2.3.4');
  assertEquals([r1?.tos_version, r1?.tos_sha256, r1?.tos_ip], ['v9', 'abc', '1.2.3.4']);
  const r2 = await customerTermsRecord(secOf({ customer_terms_version: 'v10', terms_sha256_customer_version: 'v9', terms_sha256_customer: 'abc' }), '1.2.3.4');
  assertEquals([r2?.tos_version, r2?.tos_sha256], ['v10', null]);
  assertEquals(await customerTermsRecord(secOf({}), 'x'), null);
});

Deno.test('a contact-only version carries the acceptance of the version it names, and nothing else', () => {
  // 3 Dec 2026: Terms v12 differs from v11 in the contact details only; app_secrets customer_terms_carries_from = 'v11'.
  assertEquals(needsReacceptance({ tos_accepted_at: '2026-10-19', tos_version: 'v11' }, 'v12', ['v11']), false);
  assertEquals(needsReacceptance({ tos_accepted_at: '2026-09-23', tos_version: 'v9' }, 'v12', ['v11']), true);
  assertEquals(needsReacceptance({ tos_accepted_at: '2026-10-19', tos_version: 'v11' }, 'v12', []), true);
  assertEquals(needsReacceptance({ tos_accepted_at: '2026-12-03', tos_version: 'v12' }, 'v12', ['v11']), false);
});
