-- the_four_pending_document_reviews_get_the_owner_their_mail_already_has.sql
-- Assigned: customer_support (the seat that owns inbound mail), applied by it_engineer. 1 Dec 2026.
--
-- MEASURED on the first GitHub Actions run after the Actions switch-on (founder ledger 1758): scripts/checks/receipts_never_wait_on_the_founder.test.mjs
-- failed with doc_reviews 71, 72, 73 and 74 pending with no owner_role. They are four attachments (a proposal, its revision and an MoU) of a third
-- party's emails of 22-23 Nov (inbound_messages 2226, 2229, 2230, owned by customer_support); the supplier-document step read them as a trade
-- licence and wrote the review rows with no owner, so the founder's Reviews list showed them as his own Approve/Reject work.
-- This gives each pending, ownerless review the owner its inbound mail already has. The step is fixed in the same change
-- (resend_inbound/steps/supplier_docs.ts names the owner on insert). It does NOT decide any review: status stays pending, and nobody is
-- told anything.
-- Idempotent: a re-run finds no pending review without an owner. Ends with a verdict row.
-- prevented by: supabase/functions/resend_inbound/a_document_review_always_has_an_owner.test.ts, scripts/checks/receipts_never_wait_on_the_founder.test.mjs
update public.doc_reviews set owner_role = 'customer_support'
 where coalesce(status, '') = 'pending' and owner_role is null;

select case when (select count(*) from public.doc_reviews where coalesce(status, '') = 'pending' and owner_role is null) = 0
             and (select count(*) from public.doc_reviews where id between 71 and 74 and status = 'pending' and owner_role = 'customer_support') = 4
       then 'PROBE OK' else 'PROBE FAILED: a pending document review still has no owner, or reviews 71-74 are not owned by customer_support' end as verdict;
