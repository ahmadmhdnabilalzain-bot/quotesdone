// Pre-launch audit, 3 Dec 2026. The suspension gate read a MUTATING list that missed actions which write (a bill-to company on a
// reveal, a problem report on a job, saved preferences, the language on the profile, the answer to a spec offer) or spend money
// (photo and document analysis queue paid reads). Every one now gets the same 403 as create_inquiry. Reads stay open.
import { assertEquals } from 'jsr:@std/assert@1';
import { invoke, loadFunction } from '../_shared/twilio_free_harness.ts';

const fn = () => loadFunction('customer_api', () => import('./index.ts'));
const banned = { rows: { customers: [{ id: 'c-1', email: 'qd-stub@example.invalid', banned: true, tos_accepted_at: '2026-01-01T00:00:00Z' }] } };
const REFUSAL = 'Your account is suspended. Please contact info@quotesdone.com if you believe this is a mistake.';

const WRITES = ['create_inquiry', 'repeat_inquiry', 'edit_inquiry', 'reveal', 'request_refund', 'rate_supplier', 'decision_reason', 'add_review_photos',
  'complete_inquiry', 'cancel_inquiry', 'rfq_note', 'add_missing_specs',
  // added 3 Dec 2026
  'reveal_bill_to', 'job_problem', 'save_preferences', 'set_locale', 'spec_offer_reply', 'site_photo', 'analyze_boq', 'analyze_document', 'analyze_drawing'];

for (const action of WRITES) {
  Deno.test(`a suspended customer is refused ${action}`, async () => {
    const v = await invoke(await fn(), banned, { action });
    assertEquals([v.status, v.json?.error], [403, REFUSAL]);
  });
}
Deno.test('a suspended customer can still read their account state', async () => {
  const v = await invoke(await fn(), banned, { action: 'me' });
  assertEquals(v.status, 200);
});
