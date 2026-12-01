-- the_openrouter_heartbeat_step_and_secrets_are_removed_because_the_account_is_cancelled.sql
-- Assigned: ceo. Founder ledger 1745 ("i am canceling my open router account", 1 Dec 2026).
--
-- 1. resilience_step 'openrouter' (hourly, plan, 4 s): the heartbeat's daily OpenRouter meter reading. The code that ran it
--    (resilience_ping/ticks/accountant.ts openrouterMeterTick) is deleted in the same release, and a step the handler does not
--    have FAILS EVERY TICK ("schedule names steps the handler does not have"), so this row goes BEFORE the new heartbeat deploys.
--    Applying it earlier than the deploy is safe: the old handler simply stops being asked for a step.
-- 2. app_secrets openrouter_api_key (the revoked key) and openrouter_min_usd (its low-balance threshold). Nothing reads either after
--    this release, and scripts/checks/every_external_host_and_secret_is_registered.test.mjs fails on a stored key no registry entry names.
--
-- NOT touched: the meter data (openrouter_meter, openrouter_day) and every cost table. History stays.
-- prevented by: scripts/checks/every_tick_step_is_scheduled.mjs, scripts/checks/every_external_host_and_secret_is_registered.test.mjs

delete from public.resilience_step where step = 'openrouter';
delete from public.app_secrets where key in ('openrouter_api_key', 'openrouter_min_usd');

select case
  when exists (select 1 from public.resilience_step where step = 'openrouter')
    or exists (select 1 from public.app_secrets where key in ('openrouter_api_key', 'openrouter_min_usd'))
  then 'PROBE FAILED: an OpenRouter heartbeat step or secret is still there'
  else 'PROBE OK: no OpenRouter heartbeat step and no OpenRouter secret remain' end as verdict;
