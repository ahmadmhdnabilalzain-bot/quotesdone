// NO TWO TRACKED FILES DIFFER ONLY BY CASE (it_engineer, 1 Dec 2026).
// src/components/portal/supplier held ServiceQuestions.tsx (the component) and serviceQuestions.ts (its logic). On a case-insensitive disk
// (the founder's Windows laptop, a Mac) the second import resolves to the first file; on the Actions runner esbuild did the same, and the
// supplier-services proof failed with "No matching export ... for import advance" for every name the component takes from the logic.
// The logic file is serviceQuestionState.ts now. This fails when any two tracked paths are equal once lower-cased.
//   node --test scripts/checks/no_two_files_differ_only_by_case.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';

test('no two tracked paths are the same path in another case', () => {
  const files = execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8', maxBuffer: 1 << 28 }).split('\0').filter(Boolean);
  const seen = new Map(); const clashes = [];
  for (const f of files) {
    const k = f.toLowerCase();
    if (seen.has(k) && seen.get(k) !== f) clashes.push(`${seen.get(k)}  <->  ${f}`);
    else seen.set(k, f);
  }
  assert.deepEqual(clashes, [], 'two files differ only by case: rename one (a case-insensitive disk or bundler reads them as one file)');
});
