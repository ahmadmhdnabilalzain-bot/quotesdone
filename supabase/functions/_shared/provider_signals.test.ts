// A provider's structured fields decide; its free text never does.
import { assertEquals } from 'jsr:@std/assert@1';
import { twilioVerdict } from './provider_signals.ts';

Deno.test('Twilio: the code decides, not the message', () => {
  assertEquals(twilioVerdict(63016), 'outside_window');   // freeform outside 24h: not "pending approval", a retry never helps
  assertEquals(twilioVerdict('63042'), 'not_yet');
  assertEquals(twilioVerdict(21211), 'rejected');          // invalid number: a real rejection, whatever the prose says
  // no code at all: unknown, retried, never read off "template not approved" in the message
  assertEquals(twilioVerdict(null), 'unknown');
  assertEquals(twilioVerdict('template not approved'), 'unknown');
});

