// "Request again" is offered only on a request that has ended (lead review round 4, R4). It sat above the progress
// tracker on requests still collecting quotes ("Quotes in", "Matching"), in English and Arabic, in the request list, on
// the dashboard and in the opened request. offersRepeat is the one rule; the card draws the link through it.
//
//   node --test src/components/me/requestStatus.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CLOSED_REQUEST_STATUSES, offersRepeat } from './requestStatus.ts';

test('every ended status offers Request again', () => {
  for (const status of CLOSED_REQUEST_STATUSES) assert.equal(offersRepeat({ status, can_repeat: true }), true, status);
  // "expired" by name: the request that reached no supplier in 14 days is the one most worth posting again
  assert.equal(offersRepeat({ status: 'expired', can_repeat: true }), true);
});

test('a request the lifecycle ended by its stage offers it, whatever the status still says', () => {
  for (const pipeline_stage of ['cancelled', 'lost', 'closed']) assert.equal(offersRepeat({ status: 'open', pipeline_stage, can_repeat: true }), true, pipeline_stage);
});

test('a request still running never offers it: matching, quotes in, revealed, hired', () => {
  // Matching: open with no quotes; Quotes in: open or quoted with quotes; the card's pill reads these from status and stage
  for (const status of ['draft', 'open', 'sent', 'quoted', 'matching', '', null, undefined]) {
    assert.equal(offersRepeat({ status, can_repeat: true }), false, String(status));
  }
  for (const pipeline_stage of ['revealed', 'won', null]) assert.equal(offersRepeat({ status: 'open', pipeline_stage, can_repeat: true }), false, String(pipeline_stage));
  assert.equal(offersRepeat(null), false);
  assert.equal(offersRepeat(undefined), false);
});

test('an ended request the repeat door would refuse does not offer it; a server that predates can_repeat does', () => {
  assert.equal(offersRepeat({ status: 'closed', can_repeat: false }), false);
  assert.equal(offersRepeat({ status: 'closed' }), true);
});

test('the card draws the link through offersRepeat', () => {
  const card = readFileSync(new URL('./requests/InquiryCard.tsx', import.meta.url), 'utf8');
  const at = card.indexOf("t(lang, 'rc_repeat')");
  assert.ok(at > 0, 'the card prints rc_repeat');
  // the condition that opens the block holding the link
  const open = card.lastIndexOf('{!editing && !rDraft', at);
  assert.ok(open > 0 && /offersRepeat\(inq\)/.test(card.slice(open, at)), 'the Request again block must be gated on offersRepeat(inq)');
});
