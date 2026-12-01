-- the_openrouter_only_routines_are_dropped_because_the_account_is_cancelled.sql
-- Assigned: ceo. Founder ledger 1745, "i am canceling my open router account" (1 Dec 2026). The Anthropic API is the only model provider.
--
-- APPLY ORDER (read before applying): APPLY THIS FILE ONLY AFTER resilience_ping IS DEPLOYED WITHOUT the openrouter meter step
-- (ticks/accountant.ts openrouterMeterTick -> fn_accountant_openrouter_tick) and without the model_catalogue step
-- (ticks/it_engineer/later_duties.ts -> fn_model_catalogue_sync). Measured 1 Dec 2026 01:51 UTC on production: the DEPLOYED
-- resilience_ping still makes both calls (openrouter_meter's newest row was read_at 01:30 UTC, 21 minutes earlier, one reading every ~15 minutes).
-- The tick call returns {ok:false, error} when the routine is missing, so applying early is unlikely to take the heartbeat down, but it would make
-- the live tick log a failure every 15 minutes (and the catalogue step a failed step once a day); do not rely on that.
-- Nothing in the DATABASE calls any of the five, so the apply itself is safe at any time; the order is only about the deployed edge function.
--
-- WHAT EACH ROUTINE DID (all five are SECURITY DEFINER, service_role-only, one signature each, no overloads on production):
--   fn_accountant_openrouter_tick(jsonb)            the accountant's daily OpenRouter reconciliation: recorded one meter reading in openrouter_meter
--                                                   every ~15 minutes, closed each past Asia/Dubai day into openrouter_day, and booked a measured day
--                                                   into expense_entries (GL 6000). Fed only by the OpenRouter /credits reading resilience_ping sends it.
--   fn_accountant_openrouter_breakdown(date)        the per-seat / purpose / model split of one day of OpenRouter usage. Called only by the tick above.
--   fn_it_engineer_openrouter_unattributed()        seat duty it_engineer.openrouter_unattributed (job 662, already unscheduled 1 Dec 2026): a finding
--                                                   when more than 5% of the OpenRouter meter had no ai_cost_log row. Reads openrouter_day only.
--   fn_openrouter_low_balance_tick()                hourly job 772 (already unscheduled 1 Dec 2026): emailed the founder when the OpenRouter balance
--                                                   was under USD 10 (v_openrouter_position). The balance can no longer move.
--   fn_model_catalogue_sync(jsonb,text[],text[])    compared model_registry with OpenRouter's public model catalogue once a day and recorded
--                                                   disagreements in model_catalogue_change; it never changed a price (rulings 1217/1218). The
--                                                   Anthropic API is the only provider, so there is nothing for the registry to be compared with.
--
-- PROOF THAT NOTHING ELSE CALLS THEM (production htdblwldjkcgjvmqkbeh, SELECT only, 1 Dec 2026):
--   * pg_proc, every schema: prosrc ilike '%<name>%' -> the only hit is fn_accountant_openrouter_tick naming fn_accountant_openrouter_breakdown,
--     and both go in this file. No other routine names any of the five.
--   * cron.job (active or not): command ilike '%<name>%' -> 0 rows. Jobs 662 and 772 are gone (the_openrouter_watchers_are_stopped_...).
--   * pg_trigger, pg_depend (deptype n/a/i on each routine), pg_views, pg_matviews, pg_policy, pg_constraint -> 0 rows.
--   * every table in public/private/kernel/retired text-searched for the names -> hits only in the four registry rows deleted below, the
--     seat_playbook JSON that fn_seat_playbook_build regenerates from seat_duty, and routine_change_log (the append-only history of their
--     own creation, left alone).
--   * repository HEAD: the callers are exactly two rpc calls in supabase/functions/resilience_ping, both being removed (see APPLY ORDER);
--     no caller in src/, scripts/*.mjs or other edge functions. What else still names them is documentation and the files that defined them.
--
-- WHY FOUR REGISTRY ROWS GO WITH THEM (each names a dropped routine or job; left behind each would raise a finding of its own):
--   seat_duty it_engineer.openrouter_unattributed   fn_seat_duty_health raises "its routine does not exist" every tick for an enabled duty
--                                                   whose routine is gone (and would raise "no successful run" from 2 Dec 17:06 UTC even now,
--                                                   because its job 662 is unscheduled);
--   it_duty_schedule model_catalogue                fn_it_engineer_perimeter_freshness raises a stale-duty finding once last_ok_at is older than
--                                                   2 x every + 1 hour (last_ok_at 30 Nov 11:00 UTC), and fn_it_scheduled_due keeps listing it;
--   cron_registry + writer_seat openrouter_low_balance_hourly   the register of a job that no longer exists.
--
-- NOT DROPPED, deliberately: the data. openrouter_meter (2,489 readings), openrouter_day, model_catalogue_change, the expense_entries rows already
-- booked, ai_cost_log, v_openrouter_call_log, v_openrouter_position and app_secrets are untouched: they are the accountant's record of money already spent.
-- Also left alone, for the founder to decide (each is now called by nothing once this file is applied): fn_model_catalogue_decide() (read only by
-- fn_model_catalogue_sync) and fn_openrouter_balance_band(numeric) (read only by fn_openrouter_low_balance_tick).
-- The three open findings that name OpenRouter (duty:integration:openrouter, duty:model_catalogue:change:...:in and :out) are not closed here.
--
-- prevented by: the verdict row at the end of this file, and scripts/sql/DROPPED.txt, which scripts/checks/canonical_routine_manifest.mjs reads.
set local lock_timeout = '3s';

delete from public.seat_duty where duty = 'it_engineer.openrouter_unattributed' and routine = 'fn_it_engineer_openrouter_unattributed';
delete from public.it_duty_schedule where duty = 'model_catalogue';
delete from public.cron_registry where jobname = 'openrouter_low_balance_hourly';
delete from public.writer_seat where kind = 'cron_job' and name = 'openrouter_low_balance_hourly';

drop function if exists public.fn_accountant_openrouter_tick(jsonb);
drop function if exists public.fn_accountant_openrouter_breakdown(date);
drop function if exists public.fn_it_engineer_openrouter_unattributed();
drop function if exists public.fn_openrouter_low_balance_tick();
drop function if exists public.fn_model_catalogue_sync(jsonb, text[], text[]);

select case
  when exists (select 1 from pg_proc where proname in ('fn_accountant_openrouter_tick', 'fn_accountant_openrouter_breakdown',
                 'fn_it_engineer_openrouter_unattributed', 'fn_openrouter_low_balance_tick', 'fn_model_catalogue_sync'))
    then 'PROBE FAILED: a retired OpenRouter routine is still there'
  when exists (select 1 from pg_proc where prosrc ~ '(fn_accountant_openrouter_tick|fn_accountant_openrouter_breakdown|fn_it_engineer_openrouter_unattributed|fn_openrouter_low_balance_tick|fn_model_catalogue_sync)\(')
    then 'PROBE FAILED: a routine still calls a retired OpenRouter routine'
  when exists (select 1 from cron.job where command ~ '(fn_accountant_openrouter_tick|fn_accountant_openrouter_breakdown|fn_it_engineer_openrouter_unattributed|fn_openrouter_low_balance_tick|fn_model_catalogue_sync)')
    then 'PROBE FAILED: a cron job still calls a retired OpenRouter routine'
  when exists (select 1 from public.seat_duty where routine in ('fn_it_engineer_openrouter_unattributed', 'fn_openrouter_low_balance_tick', 'fn_accountant_openrouter_tick', 'fn_model_catalogue_sync'))
    then 'PROBE FAILED: a seat duty still names a retired OpenRouter routine'
  when exists (select 1 from public.it_duty_schedule where duty = 'model_catalogue')
    then 'PROBE FAILED: the model_catalogue duty is still scheduled'
  else 'PROBE OK: the five OpenRouter-only routines and the four registry rows that named them are gone; the meter data is untouched' end as verdict;
