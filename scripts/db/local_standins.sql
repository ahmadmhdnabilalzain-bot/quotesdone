-- THE STAND-INS A LOCAL POSTGRES 16 NEEDS BEFORE THE SCHEMA MIRROR LOADS (it_engineer, 13 Nov 2026).
-- Used by scripts/db/local_pg16.mjs (runbook: docs/runbooks/local-database.md). Production is Supabase: roles, the auth,
-- storage, cron, net and vault schemas and their routines come with the platform, and the mirror (supabase/schema/full_schema/)
-- names them without defining them. These are the smallest shapes the mirror and the probes use. Nothing here can reach a
-- person: net.http_post only queues a row, cron.schedule only records a job (local_from_mirror switches each one off), and the
-- vault holds no real secret. Worked out by the independent review of 13 Nov 2026 (808 tables, 2,175 routines, 374 policies,
-- 403 triggers and 110 inactive cron jobs after four passes).
do $$ begin create role anon; exception when others then null; end $$;
do $$ begin create role authenticated; exception when others then null; end $$;
do $$ begin create role service_role; exception when others then null; end $$;
do $$ begin create role authenticator; exception when others then null; end $$;
do $$ begin create role supabase_admin; exception when others then null; end $$;
do $$ begin create role supabase_auth_admin; exception when others then null; end $$;
do $$ begin create role supabase_storage_admin; exception when others then null; end $$;
do $$ begin create role dashboard_user; exception when others then null; end $$;
do $$ begin create role pgbouncer; exception when others then null; end $$;
create schema if not exists extensions; create schema if not exists auth; create schema if not exists storage;
create schema if not exists cron; create schema if not exists net; create schema if not exists vault;
create extension if not exists pgcrypto with schema extensions;
create extension if not exists "uuid-ossp" with schema extensions;
create extension if not exists pg_trgm with schema public;
create extension if not exists pg_stat_statements with schema extensions;
create table if not exists auth.users (id uuid primary key default gen_random_uuid(), email text, phone text, raw_user_meta_data jsonb, raw_app_meta_data jsonb, created_at timestamptz default now(), last_sign_in_at timestamptz, email_confirmed_at timestamptz, deleted_at timestamptz, banned_until timestamptz, is_anonymous boolean default false, updated_at timestamptz);
create table if not exists auth.audit_log_entries (id uuid, payload json, created_at timestamptz, ip_address text, instance_id uuid);
create or replace function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true),'')::uuid $$;
create or replace function auth.role() returns text language sql stable as $$ select nullif(current_setting('request.jwt.claim.role', true),'') $$;
create or replace function auth.email() returns text language sql stable as $$ select nullif(current_setting('request.jwt.claim.email', true),'') $$;
create or replace function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims', true),'')::jsonb,'{}') $$;
create table if not exists storage.buckets (id text primary key, name text, public boolean, created_at timestamptz default now(), file_size_limit bigint, allowed_mime_types text[]);
create table if not exists storage.objects (id uuid default gen_random_uuid() primary key, bucket_id text, name text, owner uuid, metadata jsonb, created_at timestamptz default now(), updated_at timestamptz, last_accessed_at timestamptz, path_tokens text[]);
create or replace function storage.foldername(name text) returns text[] language sql immutable as $$ select (string_to_array(name,'/'))[1:array_length(string_to_array(name,'/'),1)-1] $$;
create or replace function storage.filename(name text) returns text language sql immutable as $$ select (string_to_array(name,'/'))[array_length(string_to_array(name,'/'),1)] $$;
create or replace function storage.extension(name text) returns text language sql immutable as $$ select reverse(split_part(reverse(name),'.',1)) $$;
create table if not exists cron.job (jobid bigserial primary key, jobname text unique, schedule text, command text, active boolean default true, nodename text, nodeport int, database text, username text);
create table if not exists cron.job_run_details (jobid bigint, runid bigserial, job_pid int, database text, username text, command text, status text, return_message text, start_time timestamptz, end_time timestamptz);
create or replace function cron.schedule(p_name text, p_schedule text, p_command text) returns bigint language plpgsql as $f$
declare v bigint; begin insert into cron.job (jobname, schedule, command) values (p_name, p_schedule, p_command)
  on conflict (jobname) do update set schedule = excluded.schedule, command = excluded.command returning jobid into v; return v; end $f$;
create or replace function cron.unschedule(p_name text) returns boolean language sql as $$ delete from cron.job where jobname=p_name returning true $$;
create or replace function cron.unschedule(p_id bigint) returns boolean language sql as $$ delete from cron.job where jobid=p_id returning true $$;
create or replace function cron.alter_job(job_id bigint, schedule text default null, command text default null, database text default null, username text default null, active boolean default null) returns void language sql as $$ update cron.job set active=coalesce(alter_job.active, cron.job.active), schedule=coalesce(alter_job.schedule, cron.job.schedule), command=coalesce(alter_job.command, cron.job.command) where jobid=job_id $$;
create table if not exists net._http_response (id bigint, status_code int, content_type text, headers jsonb, content text, timed_out boolean, error_msg text, created timestamptz default now());
create table if not exists net.http_request_queue (id bigserial, method text, url text, headers jsonb, body bytea, timeout_milliseconds int);
create or replace function net.http_post(url text, body jsonb default '{}', params jsonb default '{}', headers jsonb default '{}', timeout_milliseconds int default 5000) returns bigint language sql as $$ insert into net.http_request_queue(method,url,headers,body) values ('POST',url,headers,convert_to(body::text,'utf8')) returning id $$;
create or replace function net.http_get(url text, params jsonb default '{}', headers jsonb default '{}', timeout_milliseconds int default 5000) returns bigint language sql as $$ insert into net.http_request_queue(method,url,headers) values ('GET',url,headers) returning id $$;
create table if not exists vault.secrets (id uuid default gen_random_uuid(), name text, secret text, description text, created_at timestamptz default now());
create or replace view vault.decrypted_secrets as select id, name, secret as decrypted_secret, description, created_at from vault.secrets;
create or replace function vault.create_secret(new_secret text, new_name text default null, new_description text default '') returns uuid language sql as $$ insert into vault.secrets(name,secret,description) values (new_name,new_secret,new_description) returning id $$;
-- PGVECTOR, STOOD IN (15 Nov 2026, review 2 of the certificate branch, item 11). A plain Postgres 16 has no pgvector, and the loader
-- writes every vector(N) column as real[] (local_pg16.mjs). A routine that says `p_embedding vector DEFAULT NULL::vector` or orders by
-- `embedding <=> p_embedding` then failed ("type vector does not exist", "operator does not exist: real[] <=> real[]": 13 subtests of
-- a_ready_request alone), and a red local gate is what tempts a session to replay on production. So: a domain `vector` over real[]
-- (a value is written '{0.1,0.2}', not pgvector's '[0.1,0.2]') and the three distance operators as SQL on real[] (cosine <=>,
-- Euclidean <->, negative inner product <#>), with pgvector's meanings; no index method (an hnsw index is simply not built here).
do $$ begin create domain public.vector as real[]; exception when duplicate_object then null; end $$;
create or replace function public.qd_local_cosine_distance(a real[], b real[]) returns double precision language sql immutable as $$
  select 1 - sum(x * y) / nullif(sqrt(sum(x * x)) * sqrt(sum(y * y)), 0) from unnest(a, b) as t(x, y) $$;
create or replace function public.qd_local_l2_distance(a real[], b real[]) returns double precision language sql immutable as $$
  select sqrt(sum((x - y) * (x - y))) from unnest(a, b) as t(x, y) $$;
create or replace function public.qd_local_negative_inner_product(a real[], b real[]) returns double precision language sql immutable as $$
  select -sum(x * y) from unnest(a, b) as t(x, y) $$;
do $$ begin create operator public.<=> (leftarg = real[], rightarg = real[], function = public.qd_local_cosine_distance, commutator = operator(public.<=>));
  exception when duplicate_function or duplicate_object then null; end $$;
do $$ begin create operator public.<-> (leftarg = real[], rightarg = real[], function = public.qd_local_l2_distance, commutator = operator(public.<->));
  exception when duplicate_function or duplicate_object then null; end $$;
do $$ begin create operator public.<#> (leftarg = real[], rightarg = real[], function = public.qd_local_negative_inner_product, commutator = operator(public.<#>));
  exception when duplicate_function or duplicate_object then null; end $$;
-- @@ SEEDS: run AFTER the schema has loaded @@
-- The rows the probes read before they act: a project_ref, a database credential and the key credentials are hashed with (dummy
-- values: the local database holds no secret), and the six seats in org_role and org_agents, so a seat-owned routine finds its seat.
insert into public.app_secrets (key, value) values ('project_ref', 'localpg16localpg16lo'), ('cred_db_internal', 'local-not-a-secret'),
  ('internal_credential_hmac_key', 'local-not-a-secret-either')
  on conflict (key) do nothing;
insert into public.org_role (role_id, display_name, runtime_mode, responsibilities, activation_conditions, authority_level)
select s, initcap(replace(s, '_', ' ')), 'persistent_manager', 'local stand-in for the ' || s || ' seat', 'local database', 'execute_medium'
  from unnest(array['ceo','customer_support','sales_engineer','accountant','it_engineer','marketing']) s
on conflict (role_id) do nothing;
insert into public.org_agents (agent_key, department, role, title, active, available)
select s, null, s, initcap(replace(s, '_', ' ')), true, true
  from unnest(array['ceo','customer_support','sales_engineer','accountant','it_engineer','marketing']) s
on conflict (agent_key) do nothing;
-- The four it.finding conversations of the IT seat (scripts/sql/the_it_engineer_closes_every_loop_it_opens.sql), whose 4-hour reply
-- window fn_it_ceo_silence_watch and fn_it_loop_reverify read and raise without (review 2, item 11). The mirror holds the table, not
-- its rows.
insert into public.seat_handoff_kind (type, from_seat, to_seat, meaning, handler, reply_within, originator_closes, owner_file)
select 'it.finding', 'it_engineer', s, 'local stand-in: the IT engineer found a fault in something ' || s || ' owns', 'fn_seat_answers_it_finding',
       interval '4 hours', true, 'scripts/sql/the_it_engineer_closes_every_loop_it_opens.sql'
  from unnest(array['sales_engineer','accountant','customer_support','ceo']) s
on conflict (type, from_seat, to_seat) do nothing;
-- The live-fault conversation of the self-healing path (support.root_cause customer_support -> it_engineer, owned by
-- scripts/sql/customer_support_finds_the_root_cause_each_week_and_measures_the_fix.sql; production holds the row, SELECT 15 Nov 2026).
insert into public.seat_handoff_kind (type, from_seat, to_seat, meaning, handler, reply_within, originator_closes, owner_file)
values ('support.root_cause', 'customer_support', 'it_engineer', 'local stand-in: a support cause, or a live fault a person reported, for the IT engineer',
        'fn_seat_takes_support_root_cause', null, true, 'scripts/sql/customer_support_finds_the_root_cause_each_week_and_measures_the_fix.sql')
on conflict (type, from_seat, to_seat) do nothing;
-- The IT engineer's escalation grant as the 9 Sep file wrote it (the_company_gets_an_it_engineer_who_watches_everything_and_answers_to_the_founder.sql;
-- production holds it, SELECT 15 Nov 2026), so the_it_engineer_repairs_within_its_guardrails.sql has the row it rewrites under ruling 1696.
insert into public.ceo_standing_grant (grant_key, grantee_role_id, action_class, scope_note, limit_note, active)
values ('it.escalation', 'it_engineer', 'escalation', 'local stand-in: Email the founder directly when something is wrong (9 Sep 2026).',
        'local stand-in: routed through public.founder_mail_policy.', true)
on conflict (grant_key) do nothing;
-- The database's own credential (context db.internal), hashed as production hashes it, for the dummy cred_db_internal above, scoped
-- to every edge function in this checkout (local_pg16.mjs passes their names as :fn_names), so a probe that asks "may db.internal
-- call X" finds the row it finds on production. The local database holds no secret: the value is the dummy above.
insert into public.internal_credential (context, label, secret_hash, scope, is_legacy, active)
select 'db.internal', 'local stand-in', public.fn_internal_credential_hash('local-not-a-secret'), string_to_array(:'fn_names', ','), false, true
 where not exists (select 1 from public.internal_credential where context = 'db.internal');

-- THE HEARTBEAT'S STEPS, as production schedules them (1 Dec 2026, it_engineer). resilience_step is reference data that the apply files insert; the
-- mirror carries no rows, so the clock probe's "the heartbeat schedules seatClocks" read an empty table. Step, cadence, budget, place, rank and
-- owner are production's of 1 Dec 2026 (45 rows); the free-text note is a one-line stand-in.
insert into public.resilience_step (step, every, budget_ms, place, rank, note, owner_seat)
select v.step, v.every, v.budget_ms, v.place, v.rank, 'local stand-in: see production', v.owner_seat
  from (values
  ('accountantDuties', interval '00:30:00', 4500, 'plan', 0, 'accountant'),
  ('backup', interval '00:15:00', 1000, 'plan', 0, 'it_engineer'),
  ('backupPrune', interval '06:00:00', 15000, 'plan', 0, 'it_engineer'),
  ('backupVerify', interval '06:00:00', 25000, 'plan', 0, 'it_engineer'),
  ('caseCatchup', interval '00:15:00', 1500, 'plan', 0, 'customer_support'),
  ('caseMemory', interval '00:15:00', 4000, 'plan', 0, 'it_engineer'),
  ('ceoDecisions', interval '01:00:00', 1000, 'plan', 0, 'ceo'),
  ('ceoPlan', interval '01:00:00', 3000, 'plan', 0, 'ceo'),
  ('ceoWeekly', interval '02:00:00', 1000, 'plan', 0, 'ceo'),
  ('ceoWeeklyReview', interval '00:15:00', 5000, 'plan', 0, 'ceo'),
  ('deliveryCanary', interval '00:15:00', 800, 'plan', 0, 'customer_support'),
  ('digest', interval '01:00:00', 1000, 'plan', 0, 'ceo'),
  ('dropboxHealth', interval '02:00:00', 10000, 'plan', 0, 'it_engineer'),
  ('itdetect', interval '00:15:00', 8000, 'plan', 0, 'it_engineer'),
  ('itduties', interval '00:30:00', 17000, 'plan', 0, 'it_engineer'),
  ('itintegrations', interval '00:15:00', 6000, 'plan', 0, 'it_engineer'),
  ('itlater', interval '00:30:00', 3000, 'plan', 0, 'it_engineer'),
  ('itscheduled', interval '00:30:00', 4000, 'plan', 0, 'it_engineer'),
  ('ladder', interval '00:15:00', 800, 'plan', 0, 'sales_engineer'),
  ('launchpath', interval '01:00:00', 8000, 'plan', 0, 'it_engineer'),
  ('learningDistil', interval '7 days', 20000, 'plan', 0, 'it_engineer'),
  ('learningGroup', interval '01:00:00', 5000, 'plan', 0, 'it_engineer'),
  ('learningMeasure', interval '1 day', 3000, 'plan', 0, 'it_engineer'),
  ('marketing', interval '00:30:00', 3000, 'plan', 0, 'marketing'),
  ('marketingChannels', interval '00:15:00', 3000, 'plan', 0, 'marketing'),
  ('marketingOutreach', interval '00:30:00', 3000, 'plan', 0, 'marketing'),
  ('mlEmbed', interval '00:15:00', 8000, 'plan', 0, 'it_engineer'),
  ('orgtasks', interval '00:15:00', 1500, 'plan', 0, 'ceo'),
  ('orphans', interval '00:15:00', 12000, 'plan', 0, 'it_engineer'),
  ('ratings', interval '00:15:00', 1500, 'plan', 0, 'customer_support'),
  ('refunds', interval '00:15:00', 4500, 'plan', 0, 'accountant'),
  ('seatClocks', interval '00:30:00', 1500, 'plan', 0, 'ceo'),
  ('seatDuties', interval '00:15:00', 6000, 'plan', 0, 'it_engineer'),
  ('specoffer', interval '00:15:00', 4000, 'plan', 0, 'sales_engineer'),
  ('supportCampaignList', interval '00:15:00', 3000, 'plan', 0, 'customer_support'),
  ('supportVoice', interval '00:15:00', 1500, 'plan', 0, 'customer_support'),
  ('tableExport', interval '00:30:00', 1000, 'plan', 0, 'it_engineer'),
  ('vat', interval '01:00:00', 1000, 'plan', 0, 'accountant'),
  ('vercelSnapshot', interval '1 day', 8000, 'plan', 0, 'it_engineer'),
  ('waSenderQuality', interval '12:00:00', 9000, 'plan', 0, 'ceo'),
  ('weekly', interval '02:00:00', 20000, 'plan', 0, 'accountant'),
  ('whatsapp', interval '00:15:00', 8800, 'plan', 0, 'customer_support'),
  ('it', interval '00:15:00', 1000, 'last', 1, 'it_engineer'),
  ('outbox', interval '00:15:00', 9500, 'last', 2, 'customer_support'),
  ('archive', interval '00:15:00', 18000, 'last', 3, 'customer_support')
  ) as v(step, every, budget_ms, place, rank, owner_seat)
on conflict do nothing;

-- THE SEATS REPORT TO THE CEO (1 Dec 2026, it_engineer). Production's org_reporting_edge: the five other seats report to ceo. fn_support_report_to_ceo reads the
-- parent and refuses when there is none ("No active reporting parent"), so the complaint clock's report to the CEO could not be rehearsed locally.
insert into public.org_reporting_edge (child_role_id, parent_role_id, established_by, reason)
select s, 'ceo', 'local stand-in', 'the seat reports to the CEO, as on production'
  from unnest(array['customer_support','sales_engineer','accountant','it_engineer','marketing']) s
 where not exists (select 1 from public.org_reporting_edge e where e.child_role_id = s);

-- THE REFERENCE ROWS THE SEAT-CLOCK REHEARSAL READS (1 Dec 2026, it_engineer): the four clock settings of public.decision_policy and the one conversation kind
-- 'complaint.due' of public.seat_handoff_kind, with production's values of that day. The apply files insert them; the mirror carries no rows. Only these
-- are seeded because only these are read by scripts/sql/complaints_quotes_reveals_and_support_replies_each_run_on_a_clock_probe.sql.
insert into public.decision_policy (key, value) values
  ('complaint_seat_warning_working_days', '2'), ('rfq_short_sweep_hours_before_deadline', '8'), ('reveal_outcome_check_days', '7'), ('support_first_reply_sla_hours', '24')
on conflict (key) do nothing;
insert into public.seat_handoff_kind (type, from_seat, to_seat, meaning, handler, reply_within, originator_closes, owner_file)
select 'complaint.due', 'customer_support', 'customer_support',
  'A complaint ticket is within complaint_seat_warning_working_days of its due date (Complaints Policy: acknowledge in 2, respond in 10 working days). Open until the final response is given; past the due date the CEO also gets a report.',
  'fn_complaint_due_waits_for_the_response', null, false, 'scripts/sql/complaints_quotes_reveals_and_support_replies_each_run_on_a_clock.sql'
 where not exists (select 1 from public.seat_handoff_kind where type = 'complaint.due');
