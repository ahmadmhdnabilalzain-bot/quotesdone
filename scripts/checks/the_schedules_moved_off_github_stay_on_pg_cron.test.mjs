// THE SCHEDULES MOVED OFF GITHUB STAY ON PG_CRON, AND EVERY AUTOMATIC WORKFLOW STARTS ITSELF (it_engineer, 26 Oct 2026; reversed 1 Dec 2026, ledger 1758).
// Founder, 26 Oct 2026: no paid CI service; 1 Dec 2026 (ledger 1758): GitHub Actions on, GitHub-hosted runners only.
// Fails if: a workflow loses its founder note, an automatic workflow has no automatic trigger, a workflow loses
// workflow_dispatch (it could not be run by hand), the
// pg_cron file stops scheduling the two moved jobs, or production lacks them once the file is applied.
//   node --test scripts/checks/the_schedules_moved_off_github_stay_on_pg_cron.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { homedir } from 'node:os';

// 1 Dec 2026 (ledger 1758, superseding 1564 and 1757): "github actions ... nothing should be manual". GitHub Actions is ON. Every workflow
// carries the note below directly above `on:`, and every workflow that is not on-demand by design has an automatic trigger: a
// schedule, a push, a pull request, a workflow_run, a check_suite or a status. Before ledger 1564 these were all automatic; the
// session-run stand-ins (Claude cloud routines, the release by hand) are retired with this change. The ON_DEMAND set below is the
// workflows that never had an automatic trigger because a person (or the release train) starts them on purpose.
const NOTE = '# founder 1 Dec (ledger 1758): GitHub Actions is ON; no workflow is manual-only unless it is on-demand by design (see the check)';
const ON_DEMAND = new Set(['apply-sql.yml', 'conversation-continuity.yml', 'conversation-quality.yml', 'document-reading-qualification.yml',
  'supplier-document-walk.yml', 'wa-exchange-real.yml']);
const AUTOMATIC = ['schedule', 'push', 'pull_request', 'workflow_run', 'check_suite', 'status'];
const FILE = 'scripts/sql/the_github_schedules_that_can_move_run_on_pg_cron_while_actions_are_off.sql';
const JOBS = ['dropbox_backup_second_scheduler', 'kb_embed_daily'];
// 3 Nov 2026: kb_embed_daily was replaced in production by 'kb_embed' every 10 minutes (pg_net keeps answers 6 hours, so a
// daily harvest found none): scripts/sql/a_knowledge_chunk_is_never_left_without_its_vector.sql, guarded by its own check.
const LIVE_JOBS = ['dropbox_backup_second_scheduler', 'kb_embed'];
const WF = '.github/workflows';

// The `on:` block of a workflow: the lines after `on:` up to the next top-level key.
const onBlock = (src) => {
  const lines = src.split(/\r?\n/); const at = lines.findIndex((l) => /^on:\s*$/.test(l));
  assert.ok(at >= 0, 'no block-style on:');
  const out = [];
  for (let i = at + 1; i < lines.length && (lines[i] === '' || /^\s/.test(lines[i]) || lines[i].startsWith('#')); i++) out.push(lines[i]);
  return { before: lines[at - 1], keys: out.map((l) => l.match(/^ {2}([a-z_]+):/)?.[1]).filter(Boolean) };
};

test('GitHub Actions is on: the founder note (ledger 1758) stands above every on:, and nothing automatic is left manual-only', () => {
  const files = readdirSync(WF).filter((f) => f.endsWith('.yml'));
  assert.ok(files.length > 0);
  for (const f of files) {
    const { before, keys } = onBlock(readFileSync(join(WF, f), 'utf8'));
    assert.ok(keys.includes('workflow_dispatch'), `${f}: no workflow_dispatch, so nobody can run it by hand`);
    assert.equal(before, NOTE, `${f}: the founder's note (ledger 1758) is not directly above on:`);
    if (ON_DEMAND.has(f)) assert.deepEqual(keys.filter((k) => AUTOMATIC.includes(k)), [], `${f}: on-demand by design, yet it starts itself`);
    else assert.ok(keys.some((k) => AUTOMATIC.includes(k)), `${f}: manual-only while GitHub Actions is on (ledger 1758); give it its trigger or list it as on-demand`);
  }
});

test('the pg_cron file schedules both moved jobs and the heartbeat counts the pg_cron kick', () => {
  const src = readFileSync(FILE, 'utf8');
  for (const j of JOBS) assert.match(src, new RegExp(`cron\\.schedule\\('${j}'`), `${j} is not scheduled`);
  assert.match(src, /counts->>'reason' in \('github_actions', 'pg_cron_second_scheduler'\)/, 'dropbox_kick ignores the pg_cron kick');
  assert.match(src, /fn_kb_embed_scheduled_run\(\)[\s\S]*if coalesce\(\(v_t->'dispatch'->>'ok'\)::boolean, false\) then\s+perform public\.fn_it_duty_ran\('kb_embed'/,
    'the daily kb run beats without checking its dispatch');
  const manifest = readFileSync('scripts/sql/MANIFEST.txt', 'utf8').split(/\r?\n/).includes(FILE);
  const pending = existsSync(`scripts/sql/pending/${FILE.split('/').pop().replace(/\.sql$/, '.txt')}`);
  assert.ok(manifest !== pending, `${FILE}: exactly one of a pending note and a MANIFEST line`);
});

const hasToken = !!process.env.SUPABASE_ACCESS_TOKEN || existsSync(join(homedir(), '.supabase', 'access-token'));
const applied = readFileSync('scripts/sql/MANIFEST.txt', 'utf8').split(/\r?\n/).includes(FILE);

test('production: both moved jobs are scheduled and active', { skip: !hasToken ? 'no Supabase management token' : !applied ? 'file still pending' : false }, async () => {
  const { sql } = await import('../lib/db.mjs');
  const rows = await sql(`select jobname from cron.job where active and jobname in (${LIVE_JOBS.map((j) => `'${j}'`).join(',')})`);
  assert.deepEqual(rows.map((r) => r.jobname).sort(), [...LIVE_JOBS].sort());
});
