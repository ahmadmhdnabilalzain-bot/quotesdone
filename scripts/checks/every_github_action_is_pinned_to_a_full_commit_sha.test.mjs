// EVERY GITHUB ACTION IS PINNED TO A FULL COMMIT SHA (pre-launch audit, 3 Dec 2026; supply-chain baseline).
//
//   node --test scripts/checks/every_github_action_is_pinned_to_a_full_commit_sha.test.mjs
//
// A tag such as actions/checkout@v7 can be moved by whoever controls the repository; a 40-character commit cannot. Every
// third-party `uses:` in .github/workflows is `owner/repo@<40 hex> # <version>`, so the version a reader sees is the version that
// runs and the pin is reviewable. Local actions (./...) are the repository's own code and need no pin.
// To refresh a pin: git ls-remote https://github.com/<owner>/<repo> refs/tags/<tag>   (add ^{} for an annotated tag).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const DIR = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '.github', 'workflows');
const files = readdirSync(DIR).filter((f) => /\.ya?ml$/.test(f));

test('the workflows were read', () => assert.ok(files.length > 5, `read ${files.length} workflow files`));

test('every third-party action is pinned to a 40-hex commit with the version in a trailing comment', () => {
  const bad = [];
  for (const f of files) {
    readFileSync(join(DIR, f), 'utf8').split(/\r?\n/).forEach((line, i) => {
      const m = /^\s*(?:-\s*)?uses:\s*([^\s#]+)(.*)$/.exec(line);
      if (!m || m[1].startsWith('./')) return;
      const ok = /^[\w.-]+\/[\w./-]+@[0-9a-f]{40}$/.test(m[1]) && /^\s+#\s*v?\d/.test(m[2]);
      if (!ok) bad.push(`${f}:${i + 1}: ${line.trim()}`);
    });
  }
  assert.deepEqual(bad, [], `not pinned to a full commit with a version comment:\n${bad.join('\n')}`);
});
