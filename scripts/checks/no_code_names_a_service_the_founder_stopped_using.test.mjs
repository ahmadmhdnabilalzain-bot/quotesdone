// NO CODE NAMES A SERVICE THE FOUNDER STOPPED USING (it_engineer, 1 Dec 2026, founder ledger 1759).
// Founder: "openart api is in the code. i stopped using it you can remove it totally", and about unused CI services: "i dont want
// junk in my code". A service he has stopped paying for must not stay in the code, the registry, the checks or the notes an agent reads:
// it sends the next session back to a vendor that no longer exists. Add a name to STOPPED when he stops one.
//
// What is NOT scanned, because it is history and cannot be edited without breaking something: applied SQL (the apply hashes),
// the dated reports and the expense statement (the books), the laptop archive, and node_modules.
//   node --test scripts/checks/no_code_names_a_service_the_founder_stopped_using.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const STOPPED = ['openart'];
const HISTORY = [/^scripts\/sql\//, /^supabase\/migrations_history\//, /^docs\/archive\//, /^docs\/reports\//, /^docs\/laptop-archive/, /^package-lock\.json$/,
  /^scripts\/checks\/no_code_names_a_service_the_founder_stopped_using\.test\.mjs$/];
const BINARY = /\.(png|jpe?g|gif|webp|ico|pdf|woff2?|ttf|otf|zip|mp4|mov|xlsx?|docx?)$/i;

test('no tracked file outside the history names a service the founder stopped using', () => {
  const files = execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8', maxBuffer: 1 << 28 }).split('\0')
    .filter((f) => f && !HISTORY.some((h) => h.test(f)) && !BINARY.test(f));
  const hits = [];
  for (const f of files) {
    let text; try { text = readFileSync(f, 'utf8'); } catch { continue; }
    for (const name of STOPPED) if (text.toLowerCase().includes(name)) hits.push(`${f}: names ${name}`);
  }
  assert.deepEqual(hits, [], 'a stopped service is named in the code, the registry or the notes; remove it (ledger 1759)');
});
