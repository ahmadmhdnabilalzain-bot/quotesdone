// A GENERATED DOCUMENT PRINTS THE PUBLIC CONTACT, NEVER THE PRIVATE REGISTRY ROW (3 Dec 2026, owner's decision).
// company_registration.registered_email and registered_mobile are the DET record and stay in the database.
// This test feeds docIdentity a registry row carrying a management-style address and a phone number, and asserts
// that neither reaches the identity or the legal footer in either language, and that info@quotesdone.com does.
// Run: deno test supabase/functions/_shared/doc_identity_public_email.test.ts
import { assertEquals, assertStringIncludes } from 'jsr:@std/assert@1';
import { docIdentity, footerLines, footerLinesAr } from './doc_template.ts';

const REGISTRY_EMAIL = 'management@registry.example';
const REGISTRY_PHONE = '+971 50 000 0001';

// deno-lint-ignore no-explicit-any
const fakeAdmin = (registry: any, brand: any): any => ({
  from(table: string) {
    const data = table === 'company_registration' ? registry : brand;
    const chain = {
      select() { return chain; }, order() { return chain; }, limit() { return chain; }, eq() { return chain; },
      maybeSingle: async () => ({ data, error: null }),
    };
    return chain;
  },
});

Deno.test('a generated document prints info@quotesdone.com, never the registry e-mail or phone', async () => {
  const id = await docIdentity(fakeAdmin({
    trade_name: 'QuotesDone Technologies', license_type: 'Trader License', license_no: '1633275',
    registered_email: REGISTRY_EMAIL, registered_mobile: REGISTRY_PHONE,
  }, null));
  assertEquals(id.source, 'company_registration');   // the licence facts still come from the row
  assertEquals(id.email, 'info@quotesdone.com');
  const [l1, l2] = footerLines(id);
  const [a1, a2] = footerLinesAr(id);
  assertStringIncludes(l2, 'info@quotesdone.com');
  assertStringIncludes(a2, 'info@quotesdone.com');
  const printed = [JSON.stringify(id), l1, l2, a1, a2].join(' ');
  assertEquals(printed.includes('registry.example'), false, 'the registry e-mail reached a document');
  assertEquals(printed.includes('management'), false, 'a management-style address reached a document');
  assertEquals(/\+971|\+1 ?218|\b50 ?000 ?0001\b/.test(printed), false, 'a phone number reached a document');
});
