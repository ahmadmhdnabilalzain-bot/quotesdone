// node --test src/components/portal/supplier/workspaceCopy.test.mjs
// Walk of 12 Nov 2026 (sales_engineer, built by it_engineer). S5: the supporting-documents line promised sharing that does not exist
// ("Only you see these files until you share them"; no share control, and supporting_documents.ts keeps them from customers by
// design). S12: Insights printed "You were the lowest bid on 0." and "1 inquiries you have not priced" (p1_iphone_a_insights.jpg).
// This fails if either comes back.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ws } from './workspaceCopy.ts';

test('the supporting-documents line promises no sharing', () => {
  assert.doesNotMatch(ws('en', 'sd_sub'), /share|helps a customer/i);
  assert.match(ws('en', 'sd_sub'), /customers never do/);
});

test('English counts say one in the singular, and nothing is said about a lowest price of none', () => {
  assert.equal(ws('en', 'hint_quote_more_t', { unquoted: 1 }), '1 inquiry you have not priced');
  assert.equal(ws('en', 'hint_quote_more_t', { unquoted: 4 }), '4 inquiries you have not priced');
  assert.equal(ws('en', 'days', { n: 1 }), '1 day');
  assert.equal(ws('en', 'hint_doc_expiring_t', { doc: 'ISO certification', days: 1 }), 'ISO certification expires in 1 day');
  assert.equal(ws('en', 'hint_lead_time_t', { days: 9 }), 'Average lead time 9 days');
  const none = ws('en', 'price_detail', { pct: '+3%', n: 4, lowest: 0 });
  // Rulings 1683/1686/1687 (19 Nov 2026, #2070): the price position is on closed requests only and in 5-point steps, and
  // fn_supplier_stats sends times_lowest as null, because "lowest on k of them" lets a supplier re-send his own price and
  // binary-search a rival's. The "lowest" sentence is gone from the copy for every count, so passing one changes nothing;
  // the sentence now says the steps instead. The check keeps its two guards: the singular, and no word about a lowest price.
  assert.equal(none, 'On average your quotes are +3% against the market average, across 4 competitive inquiries, in 5-point steps.');
  assert.doesNotMatch(none, /lowest/);
  const one = ws('en', 'price_detail', { pct: '−2%', n: 1, lowest: 1 });
  assert.equal(one, 'On average your quotes are −2% against the market average, across 1 competitive inquiry, in 5-point steps.');
  assert.doesNotMatch(one, /lowest/);
  assert.doesNotMatch(ws('ar', 'price_detail', { pct: '−2%', n: 1, lowest: 1 }), /الأدنى|أقل سعر/);
});
