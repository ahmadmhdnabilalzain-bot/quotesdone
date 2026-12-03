// A NULL CUSTOMER RAISES IN fn_cancel_inquiry AND fn_edit_inquiry (pre-launch audit, 3 Dec 2026).
// The script scripts/sql/a_null_customer_no_longer_skips_the_ownership_check_on_cancel_and_edit.sql must be a PLAIN
// script (the production runner refuses dynamic SQL): two `create or replace function` statements whose ownership
// check raises on NULL, and whose bodies equal the current canonical ones except for that one line.
//   node --test scripts/checks/a_null_customer_raises_in_cancel_and_edit.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { sqlStatements } from '../lib/sql_text.mjs';

const REPO = fileURLToPath(new URL('../..', import.meta.url));
const SQL = join(REPO, 'scripts/sql');
const FILE = 'a_null_customer_no_longer_skips_the_ownership_check_on_cancel_and_edit.sql';
const SOURCES = {
  fn_cancel_inquiry: 'a_closed_request_is_not_cancelled_edited_or_completed_again_and_a_revealed_one_says_what_to_do.sql',
  fn_edit_inquiry: 'a_change_to_a_sent_request_is_a_revision_every_quote_names_and_every_supplier_is_told.sql',
};
const OLD = '  if p_customer is not null and v.customer_id is distinct from p_customer then';
const NEW = "  if p_customer is null then raise exception 'p_customer is required'; end if;\n  if v.customer_id is distinct from p_customer then";

const text = readFileSync(join(SQL, FILE), 'utf8');
const bodyOf = (sql, fn) => {
  const start = sql.search(new RegExp(`create or replace function public\\.${fn}\\(`, 'i'));
  assert.ok(start >= 0, `${fn} is not defined`);
  const open = sql.indexOf('$function$', start);
  const close = sql.indexOf('$function$', open + 10) + '$function$'.length;
  return sql.slice(start, close);
};

test('the script is plain SQL: no DO block, no dynamic execute, no transaction lines', () => {
  const code = sqlStatements(text).toLowerCase();
  assert.ok(!/\bdo\s+\$/.test(code), 'a DO block is dynamic SQL to the production runner');
  assert.ok(!/\bexecute\s+(replace|format|v_|')/.test(code), 'dynamic execute');
  assert.ok(!/^\s*(begin|commit)\s*;/m.test(code));
});

for (const [fn, src] of Object.entries(SOURCES)) {
  test(`${fn}: the ownership check raises on NULL and the rest equals the canonical body`, () => {
    const mine = bodyOf(text, fn);
    assert.ok(mine.includes(NEW), `${fn} must raise on a NULL customer`);
    assert.ok(!mine.includes('p_customer is not null and'), `${fn} still exempts NULL`);
    const canonical = bodyOf(readFileSync(join(SQL, src), 'utf8'), fn);
    assert.equal(mine.replace(NEW, OLD), canonical, `${fn}: any other difference from ${src} is not allowed`);
  });
}

test('the script ends with its verdict query', () => {
  assert.match(text.trimEnd(), /else 'PROBE OK: [^']+' end as verdict;$/);
});
