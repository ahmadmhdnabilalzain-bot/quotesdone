// THE LEGAL REISSUE'S VERDICT IS ONE THE APPLIER READS, ON EVERY OUTCOME (ceo, 3 Dec 2026).
//   node --test scripts/checks/the_legal_reissue_verdict_is_read_by_the_applier.test.mjs
// scripts/apply_sql.mjs counts a verdict only when a cell of the LAST result set starts with 'PROBE OK' or 'PROBE FAILED';
// an apply with a verdict marker and no verdict is a failure. This test applies the same rule to the script's final
// select (mirrored from apply_sql.mjs: `v.trim().startsWith('PROBE OK')`), and requires the pre-state to be recorded
// before the DO block, so that a fresh apply reports that it applied. The earlier version of this script printed
// 'ALREADY APPLIED' on a fresh apply (the final select ran after the DO block had written v12), and the applier
// read that as a lost verdict. Both assertions fail on that version.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const sql = readFileSync(join(ROOT, 'scripts/sql/the_legal_texts_lose_the_phone_and_the_management_address_and_nobody_signs_again.sql'), 'utf8');

// Code only: strip block comments and line comments, as apply_sql.mjs does for its own marker check.
const code = sql.replace(/\/\*[\s\S]*?\*\//g, ' ').split('\n').map((l) => l.replace(/--.*$/, '')).join('\n');

test('the final select is the last result set, and every verdict it can return is read as PROBE OK by the applier', () => {
  const tail = code.slice(code.lastIndexOf('select case when current_setting'));
  assert.ok(tail.length > 0, 'the final select is missing');
  const literals = [...tail.matchAll(/'((?:[^']|'')*)'/g)].map((m) => m[1]);
  const verdicts = literals.filter((t) => t.startsWith('PROBE'));
  assert.equal(verdicts.length, 2, `expected two verdict literals, found ${verdicts.length}`);
  for (const v of verdicts) assert.ok(v.trim().startsWith('PROBE OK'), `the applier would not read "${v}" as a verdict`);
});

test('the pre-state is recorded before the DO block, so the final row reports what this apply did', () => {
  const setAt = code.indexOf("select set_config('qd.legal_reissue_already_applied'");
  const doAt = code.indexOf('do $qd$');
  assert.ok(setAt >= 0, 'the pre-state is not recorded');
  assert.ok(setAt < doAt, 'the pre-state is recorded after the DO block has already written v12');
  assert.ok(code.includes("current_setting('qd.legal_reissue_already_applied', true) = 'true'"), 'the final row does not read the recorded pre-state');
});
