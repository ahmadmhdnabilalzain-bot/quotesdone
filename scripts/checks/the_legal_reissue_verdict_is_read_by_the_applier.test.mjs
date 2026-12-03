// THE LEGAL SCRIPTS' VERDICTS ARE ONES THE APPLIER READS, ON EVERY OUTCOME (ceo, 3 Dec 2026).
//   node --test scripts/checks/the_legal_reissue_verdict_is_read_by_the_applier.test.mjs
// scripts/apply_sql.mjs counts a verdict only when a cell of the LAST result set starts with 'PROBE OK' or 'PROBE FAILED';
// an apply with a verdict marker and no verdict is a failure. Each test applies the same rule to the script's own final
// select (mirrored from apply_sql.mjs: `v.trim().startsWith('PROBE OK')`), and requires the pre-state to be recorded before
// the DO block, so that a fresh apply reports that it applied. The earlier legal script printed 'ALREADY APPLIED' on a
// fresh apply; both assertions fail on that version.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
// Each file records its pre-state in its own setting; the test pins the exact name in both calls.
const FILES = [
  ['scripts/sql/the_legal_texts_lose_the_phone_and_the_management_address_and_nobody_signs_again.sql', 'qd.legal_reissue_already_applied'],
  ['scripts/sql/the_public_policies_lose_the_phone_and_the_management_address_and_are_stored_at_their_new_versions.sql', 'qd.public_policies_already_applied'],
];

for (const [file, setting] of FILES) {
  const sql = readFileSync(join(ROOT, file), 'utf8');
  // Code only: strip block comments and line comments, as apply_sql.mjs does for its own marker check.
  const code = sql.replace(/\/\*[\s\S]*?\*\//g, ' ').split('\n').map((l) => l.replace(/--.*$/, '')).join('\n');
  const name = file.split('/').pop().slice(0, 40);

  test(`${name}: the final select's verdicts are read as PROBE OK by the applier, on both outcomes`, () => {
    const tail = code.slice(code.lastIndexOf('select case when current_setting'));
    assert.ok(tail.length > 0, 'the final select is missing');
    const literals = [...tail.matchAll(/'((?:[^']|'')*)'/g)].map((m) => m[1]);
    const verdicts = literals.filter((t) => t.startsWith('PROBE'));
    assert.equal(verdicts.length, 2, `expected two verdict literals, found ${verdicts.length}`);
    for (const v of verdicts) assert.ok(v.trim().startsWith('PROBE OK'), `the applier would not read "${v}" as a verdict`);
  });

  test(`${name}: the pre-state is recorded before the DO block, so the final row reports what this apply did`, () => {
    const setAt = code.indexOf(`select set_config('${setting}'`);
    const doAt = code.indexOf('do $qd$');
    assert.ok(setAt >= 0, `the pre-state is not recorded under ${setting}`);
    assert.ok(setAt < doAt, 'the pre-state is recorded after the DO block has already written');
    const tail = code.slice(code.lastIndexOf('select case when current_setting'));
    assert.ok(tail.includes(`current_setting('${setting}', true) = 'true'`), `the final row does not read ${setting} by that exact name`);
  });
}
