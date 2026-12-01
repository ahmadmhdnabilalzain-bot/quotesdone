// A DOCUMENT REVIEW ALWAYS HAS AN OWNER (it_engineer, 1 Dec 2026). A review row written with no owner_role is shown to the founder as his
// Approve/Reject work. Four of them (a third party's proposal and MoU, read as a trade licence) sat that way from 22 Nov, and the check
// receipts_never_wait_on_the_founder found them on the first GitHub Actions run of 1 Dec. The insert in steps/supplier_docs.ts names
// the owner; this fails if it stops.
import { assert } from 'jsr:@std/assert@1';

Deno.test('the supplier-document step inserts doc_reviews with the inbound-mail owner seat', async () => {
  const src = await Deno.readTextFile(new URL('./steps/supplier_docs.ts', import.meta.url));
  const insert = src.match(/from\('doc_reviews'\)\.insert\(\{[^}]*\}/s)?.[0] ?? '';
  assert(insert, 'the doc_reviews insert was not found');
  assert(/owner_role:\s*'customer_support'/.test(insert), 'a doc_reviews row is written with no owner_role');
});
