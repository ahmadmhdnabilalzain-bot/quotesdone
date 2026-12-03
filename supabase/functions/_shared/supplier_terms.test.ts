// deno test supabase/functions/_shared/supplier_terms.test.ts
// 24 Sep 2026: the acceptance row kept time, version, IP and hash but never the browser that accepted.
import { assertEquals } from 'jsr:@std/assert';
import { clientIp, supplierTermsRecord } from './supplier_terms.ts';
import { SUPPLIER_AGREEMENT_VERSION } from './supplier_agreement_hash.ts';

const sec = (v: string | null) => (k: string) => Promise.resolve(k === 'supplier_terms_version' ? v : null);

Deno.test('the acceptance row records the user agent beside the IP, clipped to 500', async () => {
  const r = await supplierTermsRecord(sec(SUPPLIER_AGREEMENT_VERSION), '203.0.113.9', ' Mozilla/5.0 ' + 'x'.repeat(600));
  assertEquals(r?.accepted_terms_user_agent?.length, 500);
  assertEquals(r?.accepted_terms_user_agent?.startsWith('Mozilla/5.0 '), true);
  assertEquals(r?.accepted_terms_ip, '203.0.113.9');
  assertEquals(r?.accepted_terms_version, SUPPLIER_AGREEMENT_VERSION);
  assertEquals(r?.accepted_terms_sha256?.length, 64);
});

Deno.test('no User-Agent header records null, never an empty string', async () => {
  assertEquals((await supplierTermsRecord(sec(SUPPLIER_AGREEMENT_VERSION), '', ''))?.accepted_terms_user_agent, null);
});

Deno.test('the accepting address falls back past a missing x-forwarded-for (kyc once read only that header)', () => {
  const rq = (h: Record<string, string>) => new Request('https://x', { headers: h });
  assertEquals(clientIp(rq({ 'x-forwarded-for': '198.51.100.1, 10.0.0.1', 'cf-connecting-ip': '203.0.113.5' })), '198.51.100.1');
  assertEquals(clientIp(rq({ 'cf-connecting-ip': '203.0.113.5' })), '203.0.113.5');
  assertEquals(clientIp(rq({ 'x-real-ip': '192.0.2.7' })), '192.0.2.7');
  assertEquals(clientIp(rq({})), '');
});

// 2 Nov 2026 (ceo; ledger 1482): v17 changed the contact line only, so a v16 acceptance stands and nobody signs again.
import { acceptanceStands, supplierAcceptanceStands, supplierTermsCarriedFrom } from './supplier_terms.ts';

Deno.test('a version the current text carries counts as accepted; any other older version does not', () => {
  assertEquals(acceptanceStands('v16', 'v17', ['v16']), true, 'v16 -> v17 is contact-only');
  assertEquals(acceptanceStands('v17', 'v17', ['v16']), true);
  assertEquals(acceptanceStands('v15', 'v17', ['v16']), false, 'v15 never saw the v16 changes: asked once');
  assertEquals(acceptanceStands('v16', 'v17', []), false, 'a material version publishes an empty list and everyone is asked');
  assertEquals(acceptanceStands(null, 'v17', ['v16']), false, 'nothing accepted is never accepted');
  assertEquals(acceptanceStands('v16', '', ['v16']), false);
  // 15 Nov 2026 (sales_engineer; ledger 1697, the CEO's decision under ruling 1696): v18 changes clause 12 only and carries v17
  assertEquals(acceptanceStands('v17', 'v18', ['v17']), true, 'v17 -> v18 only widens the supplier\'s freedom');
  assertEquals(acceptanceStands('v16', 'v18', ['v17']), false, 'v16 is no longer carried: asked once');
});

Deno.test('the carried list is read from app_secrets, trimmed, and absent means empty', async () => {
  const s = (v: string | null) => (k: string) => Promise.resolve(k === 'supplier_terms_carries_from' ? v : k === 'supplier_terms_version' ? 'v17' : null);
  assertEquals(await supplierTermsCarriedFrom(s(' v16 , v15 ')), ['v16', 'v15']);
  assertEquals(await supplierTermsCarriedFrom(s(null)), []);
  assertEquals(await supplierAcceptanceStands(s('v16'), 'v16'), true);
  assertEquals(await supplierAcceptanceStands(s(null), 'v16'), false);
});

// THE STORED HASH IS THE CONSTANT, AND THE CONSTANT IS THE TEXT'S (16 Nov 2026, it_engineer, DUP item 1). supplier_terms
// hashed the 87,725-byte agreement module on every acceptance only to arrive at SUPPLIER_AGREEMENT_SHA256, which the
// generator already writes; carrying that text put it in supplier_api, customer_api and kyc. It now imports the small
// hash module the same generator writes, and this test holds the two equal.
Deno.test('the recorded hash is the SHA-256 of the exported agreement text, and supplier_terms does not carry the text', async () => {
  const hashMod = await import('./supplier_agreement_hash.ts');
  const text = await import('./supplier_agreement.ts');
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text.SUPPLIER_AGREEMENT_EN + '\n' + text.SUPPLIER_AGREEMENT_AR));
  const sha = Array.from(new Uint8Array(d)).map((b) => b.toString(16).padStart(2, '0')).join('');
  assertEquals(hashMod.SUPPLIER_AGREEMENT_SHA256, sha);
  assertEquals(hashMod.SUPPLIER_AGREEMENT_VERSION, text.SUPPLIER_AGREEMENT_VERSION);
  assertEquals((await supplierTermsRecord(sec(text.SUPPLIER_AGREEMENT_VERSION), '', ''))?.accepted_terms_sha256, sha);
  const src = await Deno.readTextFile(new URL('./supplier_terms.ts', import.meta.url));
  assertEquals(/from '\.\/supplier_agreement\.ts'/.test(src), false, 'supplier_terms.ts imports the 88 KB agreement text again');
});

Deno.test('under v19 an acceptance of v17 and of v18 both stand, as the carry list v17,v18 says; v16 does not', () => {
  // 3 Dec 2026: the reissue sets supplier_terms_carries_from = 'v17,v18'.
  assertEquals(acceptanceStands('v17', 'v19', ['v17', 'v18']), true);
  assertEquals(acceptanceStands('v18', 'v19', ['v17', 'v18']), true);
  assertEquals(acceptanceStands('v16', 'v19', ['v17', 'v18']), false, 'v16 was asked once before v17; it is asked again');
});
