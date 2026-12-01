-- the_openrouter_watchers_are_stopped_because_the_account_is_cancelled.sql
-- Assigned: ceo. Founder ledger 1745 and "i am canceling my open router account" (1 Dec 2026).
-- Two cron jobs read OpenRouter state that no longer moves: openrouter_low_balance_hourly (job 772) emailed the founder "TOP UP OPENROUTER NOW"
-- from a stale balance, and seat_duty:it_engineer.openrouter_unattributed (job 662) raised a finding from a meter that stopped. Both were
-- unscheduled on production at 01:2x UTC on 1 Dec 2026; this file is the repository's record of that and is safe to apply again.
-- Their routines (fn_openrouter_low_balance_tick, fn_it_engineer_openrouter_unattributed) stay in the database, unused, until the OpenRouter
-- code in resilience_ping (openrouterMeterTick) and integration_registry.json is removed in a later change.
select cron.unschedule(jobid) from cron.job where jobname in ('openrouter_low_balance_hourly', 'seat_duty:it_engineer.openrouter_unattributed');
