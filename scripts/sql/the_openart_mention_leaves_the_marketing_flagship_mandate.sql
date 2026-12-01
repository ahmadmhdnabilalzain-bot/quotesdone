-- the_openart_mention_leaves_the_marketing_flagship_mandate.sql
-- Assigned: marketing (the knowledge row is the marketing seat's), applied by it_engineer. Founder ledger 1759, 1 Dec 2026, in his words:
--   "openart api is in the code. i stopped using it you can remove it totally"
--
-- MEASURED 1 Dec 2026: no function, script, registry entry or secret names OpenArt. The only live trace is ONE sentence in ONE
-- agent_knowledge row (id 3559, marketing, "FLAGSHIP MANDATE - the first three posts"), which tells the marketing agent to use
-- "custom imagery via the OpenArt connection where it beats the in-house SVG cards". An agent reads that row, so it would keep
-- reaching for a service the founder no longer uses. This takes the clause out; the rest of the mandate is untouched.
-- The repository seed (ai-organization/org-as-code/agent_knowledge.json) carries the same edit.
--
-- WHAT THIS DOES NOT CHANGE: applied SQL files and the real invoices in docs/reports are history and stay as they are.
-- Idempotent: a re-run finds no row that still names OpenArt and changes nothing. Ends with a verdict row.
-- prevented by: scripts/checks/no_code_names_a_service_the_founder_stopped_using.test.mjs
update public.agent_knowledge
   set content = replace(content, ', custom imagery via the OpenArt connection where it beats the in-house SVG cards;', ', in-house SVG cards;'),
       updated_at = now()
 where content like '%OpenArt%';

select case when (select count(*) from public.agent_knowledge where content ilike '%openart%') = 0
             and (select count(*) from public.agent_knowledge where id = 3559 and content like '%premium typographic cards, in-house SVG cards;%') = 1
       then 'PROBE OK' else 'PROBE FAILED: an agent_knowledge row still names OpenArt, or the flagship mandate row is not the edited text' end as verdict;
