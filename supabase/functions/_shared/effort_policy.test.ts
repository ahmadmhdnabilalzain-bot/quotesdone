// Ruling 1630 (11 Nov 2026): effort by consequence. These replay the inputs that were wrong before the policy existed.
import { assert, assertEquals } from 'jsr:@std/assert@1';
import { ALL_EFFORT_HIGH, classEffort, conversationEffort, depthReason, EFFORT_BY_CLASS, effortFor, SURFACES, surfaceEffort, UNKNOWN_CLASS_EFFORT } from './effort_policy.ts';
import { HIGH_EFFORT_HEADROOM, shapeRequest, THINKING_HEADROOM } from './request_shape.ts';

Deno.test('ledger 1747 (1 Dec 2026): ALL effort is high, whatever the class, the surface, the caller or the model', () => {
  assertEquals(ALL_EFFORT_HIGH, true);
  for (const e of Object.values(EFFORT_BY_CLASS)) assertEquals(e, 'high');
  for (const s of Object.keys(SURFACES)) assertEquals(surfaceEffort(s), 'high', s);
  for (const c of ['conversation_reply', 'intent_detection', 'internal_judgement', 'a_class_nobody_classified']) {
    for (const asked of [undefined, null, 'low', 'medium', 'high', 'nonsense']) assertEquals(effortFor(c, asked), 'high', c + ' asked ' + String(asked));
  }
  for (const m of ['hi', 'How does it work?', 'مرحبا']) assertEquals(conversationEffort(m), 'high', m);
});

Deno.test('the six call sites that asked low by literal: none is proven low (HISTORY of ruling 1630: surfaceEffort is high for every one under ledger 1747)', () => {
  if (ALL_EFFORT_HIGH) { for (const s of Object.keys(SURFACES)) assertEquals(SURFACES[s].provenLow, false, s + ' is not proven low'); return; }
  // before 11 Nov every one of these sent 'low' with no side-by-side behind it. Corrected 12 Nov 2026 (ledger 1642): a surface
  // on a person's clock asks the effort that fits the clock (the next test), which is never a proof of low.
  for (const s of Object.keys(SURFACES)) assertEquals(SURFACES[s].provenLow, false, s + ' is not proven low');
  for (const s of Object.keys(SURFACES).filter((k) => !SURFACES[k].clock)) assert(surfaceEffort(s) !== 'low', s + ' is low with no clock');
  assertEquals(surfaceEffort('marketing_social.needs_a_person'), 'high', 'a public comment is answered behind the page: no clock');
  assertEquals(surfaceEffort('wa_inbound.greeting_state'), 'medium', 'menu sorting: medium until proven');
  assertEquals(surfaceEffort('wa_inbound.status_lane'), 'medium', 'a status answer is a conversation');
  assertEquals(surfaceEffort('email_triage.needs_a_person'), 'high', 'an unlabelled surface is treated as deciding');
});

// LEDGER 1642 (12 Nov 2026): "a step a person is waiting on uses the highest effort that finishes inside that wait, measured".
// Before: all four were high, and high did not fit (intake spec reader 0 of 22 inside 21.5 s; WhatsApp reading 3 of 8 over 20 s).
Deno.test('every surface that runs on a person\'s clock keeps its measurement on the record, even though the effort is high (ledger 1747)', () => {
  // Ledger 1642 asked the effort that fits the wait; ledger 1747 asks high for all. The measurement stays so the cost of that choice
  // is on the record. The two tests that asserted the old split were retired here (1 Dec 2026): with the switch on they asserted nothing.
  const clocked = Object.entries(SURFACES).filter(([, x]) => x.clock);
  assert(clocked.length >= 6);
  for (const [s, v] of clocked) assert(/p95|max|of \d+/.test(v.clock!.measured), s + ' keeps its measurement');
});
Deno.test('a conversation that is not straightforward is still NAMED as such by the cheap rule (the reason is kept; the effort is high either way under ledger 1747)', () => {
  const high: [string, string][] = [
    ['You quoted the wrong thing, I asked for 14 windows not 12', 'price_challenge'],
    ['I want a refund, the supplier never responded', 'refund'],
    ['This is unacceptable, nobody has answered me for three days', 'complaint'],
    ['I will raise a chargeback with my bank', 'dispute'],
    ['Why is it so expensive? Can you get a better price?', 'price_challenge'],
    ['How long does verification take? And can I quote in several emirates?', 'multi_part'],
    ['1. the kitchen\n2. the two bathrooms\n3. the balcony', 'multi_part'],
    ['السعر غالي جدا', 'price_challenge'],
    ['أريد استرداد المبلغ', 'refund'],
    ['عندي شكوى على المورد', 'complaint'],
  ];
  for (const [m, why] of high) { assertEquals(depthReason(m), why, m); assertEquals(conversationEffort(m), 'high', m); }
  for (const m of ['hi', 'How does it work?', 'What is the reveal fee?', 'مرحبا', 'Do you cover glass balustrades?']) {
    assertEquals(depthReason(m), null, m);
    assertEquals(conversationEffort(m), ALL_EFFORT_HIGH ? 'high' : 'medium', m);
  }
  assertEquals(conversationEffort('How does it work?', { priorProblems: ['it states a figure the brief does not'] }), 'high', 'a re-draft after a failed check');
  assertEquals(conversationEffort('How does it work?', { flagged: true }), 'high', 'a classifier flagged it');
});

Deno.test('high effort gets the larger thinking headroom on Claude and on a reasoning model of another family', () => {
  const luna = shapeRequest({ model: 'openai/gpt-6-luna-pro', maxTokens: 900, effort: 'high', supported: new Set(['reasoning']) });
  assertEquals(luna.max_tokens, 900 + HIGH_EFFORT_HEADROOM);
  assertEquals((luna.reasoning as { effort: string }).effort, 'high');
  const sonnet = shapeRequest({ model: 'anthropic/claude-sonnet-5.5', maxTokens: 900, effort: 'medium' });
  assertEquals(sonnet.max_tokens, 900 + THINKING_HEADROOM);
  assert(HIGH_EFFORT_HEADROOM > THINKING_HEADROOM);
});
