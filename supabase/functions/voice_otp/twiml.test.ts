// Every caller hears quotesdone.ae, whatever country they ring from.
//
// Owner decision of 3 Dec 2026: quotesdone.ae is the ONE web address (it replaces the TDRA split of
// 14 Sep, where a UAE caller heard .ae and everyone else .com).
//
//   deno test supabase/functions/voice_otp/twiml.test.ts
import { assert, assertEquals, assertStringIncludes } from 'jsr:@std/assert@1';
import { twiml } from './twiml.ts';

Deno.test('both languages carry the one domain, quotesdone.ae, and never the old .com host', () => {
  const x = twiml();
  assertStringIncludes(x, 'contact page on quotesdone.ae;');
  assertStringIncludes(x, 'موقعنا quotesdone.ae،');
  assertEquals(x.includes('quotesdone.com'), false, 'no caller may hear the .com host');
});

Deno.test('it is TwiML that hangs up, and it is no longer the 410', () => {
  for (const x of [twiml()]) {
    assert(x.startsWith('<?xml version="1.0" encoding="UTF-8"?><Response>'));
    assertStringIncludes(x, '<Say language="en-US" loop="2">');
    assertStringIncludes(x, 'Send a WhatsApp message to this same number');
    assertStringIncludes(x, '<Say language="ar-AE" voice="Polly.Hala" loop="2">');
    assert(x.trimEnd().endsWith('<Hangup/></Response>'));
    assertEquals(x.includes('This service is unavailable'), false);
    // No stray & < > from the interpolated domain — Twilio refuses malformed TwiML outright.
    assertEquals(/&(?!amp;|lt;|gt;)/.test(x), false);
  }
});
