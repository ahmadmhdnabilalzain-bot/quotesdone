#!/usr/bin/env node
// THE ROUTING AND POLICY TABLES, COPIED FROM PRODUCTION INTO THE LOCAL DATABASE (it_engineer, 1 Dec 2026).
// The matrix check (scripts/checks/every_model_class_is_on_the_founders_matrix.test.mjs) replays the pending model files on the local database and
// then reads the model routing tables; the mirror carries no rows, so on a database built from nothing it found no class and no route and failed
// on every case. These twelve tables are reference data (a few hundred rows in all, no customer data, no secret): the failure classes a tripped breaker
// names (llm_route_health.opened_class is a foreign key to them; without the rows the breaker-trip tests failed 1 Dec 2026), the model registry and its
// prices, each class's route, the fallback chains, the seats' catch-alls, the review pool, the route health, the handoff kinds and the decision policy.
// READ-ONLY on production (one SELECT per table, through scripts/lib/db.mjs and the management token); every write goes to the local cluster.
//   node scripts/db/local_pg16.mjs start && node scripts/db/local_seed_routing_from_production.mjs
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { sql } from '../lib/db.mjs';

const DIR = process.env.QD_LOCAL_PG_DIR || '/tmp/pg-qd';
const PORT = process.env.QD_LOCAL_PG_PORT || '55433';
const BIN = process.env.QD_PG_BIN || '/usr/lib/postgresql/16/bin';
const TABLES = ['llm_failure_class', 'model_fallback_chain', 'it_model_consumer', 'seat_handoff_kind', 'fn_task_class', 'model_registry', 'model_rate', 'model_policy',
  'model_policy_by_identity', 'review_pool', 'llm_route_health', 'decision_policy'];
const psql = (input) => spawnSync(join(BIN, 'psql'), ['-X', '-q', '-v', 'ON_ERROR_STOP=0', '-h', DIR, '-p', PORT, '-U', 'postgres', '-d', 'postgres'], { input, encoding: 'utf8' });
const esc = (x) => String(x).replace(/'/g, "''");

let failed = 0;
for (const t of TABLES) {
  const rows = await sql(`select * from public.${t}`, { readOnly: true });
  if (!rows.length) { console.log(`${t}: 0 rows`); continue; }
  const cols = Object.keys(rows[0]);
  const types = Object.fromEntries((await sql(`select column_name, udt_name from information_schema.columns where table_schema = 'public' and table_name = '${t}'`, { readOnly: true }))
    .map((x) => [x.column_name, x.udt_name]));
  const lit = (c, v) => {
    if (v === null || v === undefined) return 'null';
    const u = types[c];
    if (u === 'jsonb' || u === 'json') return `'${esc(JSON.stringify(v))}'::${u}`;
    if (u && u.startsWith('_')) return `'{${(v ?? []).map((e) => '"' + String(e).replace(/(["\\])/g, '\\$1') + '"').join(',')}}'::${u.slice(1)}[]`;
    return `'${esc(v)}'`;
  };
  const q = 'set session_replication_role = replica;\n' + rows.map((r) =>
    `insert into public.${t} (${cols.map((c) => '"' + c + '"').join(',')}) values (${cols.map((c) => lit(c, r[c])).join(',')}) on conflict do nothing;`).join('\n');
  const r = psql(q);
  const bad = (r.stderr || '').split('\n').filter((l) => /ERROR/.test(l));
  if (bad.length) failed++;
  console.log(`${t}: ${rows.length} rows${bad.length ? ', ' + bad.length + ' errors: ' + bad.slice(0, 2).join(' | ').slice(0, 240) : ''}`);
}
process.exit(failed ? 1 : 0);
