# Contact-detail audit, 3 December 2026

Owner's decision (final): no phone number is shown anywhere. The company has no landline and the owner will not
publish his mobile. Contact is through the website contact form. The one public e-mail address is info@quotesdone.com.
The owner's personal e-mail and the management e-mail must not be printed. Numbers and personal addresses are NOT
written in this file: they are described as "phone number", "personal e-mail", "management e-mail".

Status key: DONE = changed on this branch and verified by a check run; OPEN = still to change; FUNCTIONAL = used by code
to send or route, not displayed; HISTORY = applied migration or signed text kept as evidence.

## 1. Legal texts (src/content/legal.json) and the facts registry

| Document | Was | Now | Status |
|---|---|---|---|
| Customer Terms | v11, 19 Oct 2026 | v12, 3 Dec 2026 (contact line and complaints address only) | DONE in legal.json; carry added (customer_terms_carries_from) |
| Supplier Agreement | v18, 15 Nov 2026 | v19, 3 Dec 2026 (contact line and clause 35 notices only) | DONE in legal.json and supplier_agreement.ts; carries v18 |
| Privacy Policy | 1.9 | 1.10 | DONE |
| Cookie Policy | 1.5 | 1.6 | DONE |
| Refund & Cancellation | 1.9 | 1.10 | DONE |
| Acceptable Use | 1.4 | 1.5 | DONE |
| Complaints & Disputes | 1.4 | 1.5 | DONE |
| Disclaimer | 1.4 | unchanged (carries no contact detail) | n/a |
| Terms v11 (archive, signed) | kept byte-exact | kept; route /terms/v11 added | HISTORY: still prints the old management e-mail and the old phone line of the signed text |
| Supplier Agreement v18 (archive, signed) | kept byte-exact | kept; route /supplier-agreement/v18 added | HISTORY: still prints the old phone and WhatsApp numbers and the management e-mail. Owner decision needed (see section 5) |
| Privacy 1.6 archive (unsigned) | existing | unchanged | OPEN: prints the old mobile when opened by URL. Founder's word needed to remove (repo rule) |

Sentences changed in each live text are in the PR description (numbers redacted).

## 2. Displayed copy, server side (from the read-only audit)

Counts are line hits in the scope searched (supabase/functions, supabase/seeds, scripts/sql, knowledge, messages,
src/content, the agent-facing docs). Full detail in the audit agent's report, kept out of the repo.

| Area | Hits (class A: displayed or sent to a person) | Status |
|---|---|---|
| supabase/functions/_shared/supplier_agreement.ts (supplier copy) | 2 lines | DONE (regenerated from legal.json, v19) |
| supabase/functions/_shared/ai_reply.ts (supplier assistant text) | 3 | OPEN |
| _shared/doc_template.ts (quote and contract footers) | 4 | OPEN |
| _shared/brand_assets/letterhead.html | 2 | OPEN |
| _shared/whatsapp_offer.ts (supplier WhatsApp opt-in text) | 2 | OPEN: DECISION NEEDED. The opt-in flow asks the supplier to send a code to the sender number. Removing the printed number breaks that flow; it is a product change, not a text swap |
| _shared/brief.generated.ts (generated from knowledge/brief/company.md) | 4 | OPEN: edit the source, then regenerate |
| _shared/licence_extract.ts, duplicate_company.ts, sanctioned.ts | 4 | OPEN |
| claim_lookup, supplier_api (create_company, account) | 4 | OPEN |
| site_assistant (index.ts, visitor_scope.ts) | 6 | OPEN |
| my_data_pdf/document.ts (customer data export) | 10 | OPEN |
| wa_inbound (compose.ts, model_says.ts) | 2 | OPEN |
| wa_inbound/menu.ts (a customer's own number in a team notification) | 1 | DECISION NEEDED (owner ruling) |
| supabase/seeds/agent_knowledge.seed.sql (letterhead, signature, one knowledge fact about the owner) | 10 | OPEN |
| knowledge/brief/company.md, press_and_legal.md | 7 | OPEN |
| src/components/portal/supplier/core/Agreement.tsx, serverCopy.ts, core/Login.tsx | 8 | OPEN |
| docs/SUPPORT_AGENT_DELIVERY_v1_2.md, docs/KNOWLEDGE_PLAN_2026-09-06.md | 2 | OPEN (confirm whether agents read them) |

## 3. Personal data in code comments and constants (not displayed; scrub)

login_otp/index.ts (comments with the owner's mobile, personal e-mail and management e-mail); kyc/index.ts (landline in a
comment); messages_api/index.ts (personal e-mail in a comment); _shared/inbox_placement.ts and _shared/oauth_connect.ts
(personal e-mail as a seed mailbox constant); src/lib/arabicDoc.ts, blogBidi.ts, ltrDirection.ts (comments). Status: OPEN.

## 4. Functional, not displayed (keep)

- Sender and webhook identifiers for WhatsApp and SMS (twilio_status.ts and the send functions).
- Phone normalisers, UAE mobile regexes, foreign-number guards (ai_reply, whatsapp_offer, uae_mobile, kyc, login_otp,
  mobile_otp, send_sms, send_whatsapp, messages_api).
- Output guards that stop a reply containing the number from going out (wa_inbound/model_says.ts).
- Fallback internal recipients that default to the management e-mail (wa_templates_watch, accountant expenses,
  resend_inbound, supplier_api profile, marketing_social_comments, m365_reply_inbox, inbox_placement, email_triage).
  FUNCTIONAL, but the owner's rule may want these to read from configuration with no default. Owner decision.
- Mailbox lists for reply pipelines and the placement tests.
- Dynamic counterparty phone links (src/components/me/requests/Contact.tsx, portal Projects.tsx): show the other
  party's stored number, not a company number. Confirm no company or owner number can reach those fields.
- Placeholder examples in portal form text (whatsappChoiceText.ts, copy.ts): sample numbers, not real. Owner to accept.

## 5. History and evidence (leave; owner decisions listed)

- 224 applied migrations in scripts/sql. They are the apply record and are not rewritten. Several bodies carry displayed
  contact text that a later migration may have replaced: live state is NOT verified (see section 6).
- Signed archived agreements (Terms v11, Supplier Agreement v18 and older): kept byte-exact because suppliers and customers
  accepted those hashes. They still show the old numbers when opened by URL. OWNER DECISION: keep them served, or stop
  serving the signed texts while keeping the hashes.
- _shared/request_fit.journey_a.report.txt: evidence report whose footer carries the old numbers and management e-mail.
  Owner to decide whether it stays in the functions tree.

## 6. Not verified (no database access in this session)

Live database state was not read: app_secrets rows for the public WhatsApp number and the admin e-mail, site content and
knowledge rows named by the legacy and corporate-kit migrations, live routine bodies for the supplier reply, widget and
WhatsApp fallback, and mailbox rows holding a personal e-mail. A seat with read access must confirm these before the
registry SQL is applied.

## 7. Owner decisions needed

1. Supplier WhatsApp opt-in: the code is sent to the sender number. Choose: enter the code on the website, or keep the
   number as a functional sender identifier that is never shown to people.
2. The customer number in the team notification (wa_inbound/menu.ts): literal rule or keep as the customer's own number.
3. Signed archives: keep served, or stop serving while keeping the hashes.
4. Privacy 1.6 archive, which prints the old mobile: remove on the founder's word.
5. supplier@quotesdone.com: the Terms (clause 5 and the complaints evidence rule) tell customers to copy it as evidence.
   It is an operating mailbox, not the owner's personal or management address, and changing it changes the evidence
   route. Left unchanged; the owner's "one public e-mail is info@" rule may apply to it too.
6. Fallback recipients that default to the management e-mail (section 4).

## 8. Private registry row (company_registration) — decision of 3 Dec 2026

The row holds the private registration record: `registered_email` (local part "management") and `registered_mobile`.
It STAYS AS IT IS in the database. Nothing displayed reads it for contact any more.

| Where it is read | Audience | Status |
|---|---|---|
| `_shared/doc_template.ts` `docIdentity` (every generated PDF footer and letterhead) | customers, suppliers | DONE: reads only trade name, licence and number; the e-mail is `PUBLIC_CONTACT_EMAIL` (`_shared/brand.ts`, info@quotesdone.com). Test: `_shared/doc_identity_public_email.test.ts` |
| `pdf_native/render.ts` letterhead | customers, suppliers | DONE: takes the identity from doc_template (info@) |
| `public.fn_company_context(…, 'public')` (canonical body at `supabase/schema/full_schema/04_functions_fn_c.sql` ~line 9582) | the site assistant and the WhatsApp model prompt, both answering strangers | OPEN: prints "Registered contact: <registry e-mail> / <registry mobile>". Must switch to info@quotesdone.com. Needs a CREATE OR REPLACE script with a probe, not written here |
| "REGISTERED CONTACT" lines in nightly refund-ladder and routine knowledge (scripts/sql: every_employee_knows_the_refund_ladder, every_routine_that_still_addressed_a_seat_nobody_holds, no_rival_price_can_be_worked_out…, the_company_knowledge…, the_company_knows_its_own_brand, the_company_renderers…, the_founder_alert…, the_live_routines…, the_nonresponse_charge…, the_sanctions_screen…, the_company_knows_its_own_licence…, the_company_records…) | seat knowledge read by agents, one of which answers customers | OPEN: audience not verified. Treat as customer-reachable until read. Switch to info@ unless the reader is an internal or authority record |
| Internal company blocks (`every_seat_carries…`, `internal_seats_read…`, `the_company_block_default_budget…`) | internal seats | internal, not displayed to the public: leave, listed here |

## 9. Do the legal reissues need database rows?

Yes. The signed and served texts are mirrored into the database: `pages.legal_terms_body` and `pages.legal_supplier_body`
(trigger `trg_pages_legal_sync` carries them to `legal_documents` and `app_secrets.supplier_terms_html`), with version,
date, SHA-256 pins and labels in `app_secrets`. The carry lists are `supplier_terms_carries_from` = 'v18' and the new
`customer_terms_carries_from` = 'v11'. The generator is `node scripts/legal/sync_company_facts.mjs --emit-sql <file>`, which
reads production (knowledge rows), so it was NOT run here. Its output is the registry script still to be written; apply
with `node scripts/apply_sql.mjs <file> --apply --ddl` after the functions are deployed. Other legal pages (privacy, cookie,
refund, acceptable use, complaints) are served from the repository only.

## 10. Routines, stored rows and the legal reissue (3 Dec 2026, second round)

### 10a. Routines that print the registry contact (live, lead's probe)
- `public.fn_company_context(integer, text)`: the "Registered contact" lines in the shared core block (every audience).
  FIXED in the repo: canonical body `supabase/schema/full_schema/04_functions_fn_c.sql` (~line 9582) now names info@quotesdone.com.
  Live fix: `scripts/sql/the_company_context_names_the_public_contact_and_never_the_registry_row.sql` (exact replacement on the
  live definition, asserts both audiences print no registry value, no management address, no phone-shaped string, and info@).
- Every other public routine whose live definition holds the old "REGISTERED CONTACT" fragment: the exact fragment is replaced
  by `scripts/sql/the_registry_contact_leaves_every_routine_that_writes_knowledge.sql`, which asserts none remain. The routines
  named in the repository scripts (not verified against production; the script finds them by their live text):
  fn_company_self_knowledge_sync (the knowledge writer; the main one), fn_company_org_directory_sync, fn_refund_amount_aed,
  fn_sales_engineer_acts_on_handoff, fn_customer_terms_accept, fn_refund_founder_decision_only and the refund-ladder and
  nightly routines in the eleven scripts listed in section 8. Audience: customer-reachable (seats write to customers and suppliers).

### 10b. Stored rows that already hold the registry contact (NOT changed; read-only SELECTs for the lead)
Run these and report the counts. Do not print the matched text; the rows hold the registry values.
```sql
select 'agent_knowledge' t, count(*) from public.agent_knowledge where content ~* 'REGISTERED CONTACT'
union all select 'company_faq', count(*) from public.company_faq where answer ~* 'REGISTERED CONTACT'
union all select 'support_knowledge', count(*) from public.support_knowledge where body ~* 'REGISTERED CONTACT'
union all select 'sales_knowledge', count(*) from public.sales_knowledge where content ~* 'REGISTERED CONTACT'
union all select 'dept_library', count(*) from public.dept_library where content ~* 'REGISTERED CONTACT'
union all select 'templates', count(*) from public.templates where content ~* 'REGISTERED CONTACT'
union all select 'kb_chunks', count(*) from public.kb_chunks where content ~* 'REGISTERED CONTACT'
union all select 'pages', count(*) from public.pages where html ~* 'REGISTERED CONTACT';
```

### 10c. Legal reissue (contact-only, 3 Dec 2026): database rows
The served legal texts are mirrored in the database. The contact-only reissue needs the database updated, and the repo did
NOT write that script (it would have needed production values). The lead must answer these read-only queries first:
```sql
select slug, length(html) len, md5(html) h from public.pages where slug in ('legal_terms_body','legal_supplier_body');
select slug, version, effective_date, content_sha256 from public.legal_documents where slug in ('customer-terms','supplier-agreement');
select key, case when key like '%html' then md5(value) else value end v from public.app_secrets
 where key in ('customer_terms_version','customer_terms_label','terms_version','supplier_terms_version','supplier_terms_label',
   'terms_sha256_customer_version','terms_sha256_customer','terms_sha256_supplier_version','terms_sha256_supplier',
   'supplier_terms_carries_from','customer_terms_carries_from','supplier_terms_html');
```
Values to confirm before the reissue script can be written: the current versions (`customer_terms_version` should be v11,
`terms_version` v18), the carry lists (`supplier_terms_carries_from` should be 'v17' and the new v19 must carry 'v18';
`customer_terms_carries_from` does not yet exist), and whether `pages.legal_terms_body` holds the v11 body. Scripts to copy the
pattern from: `scripts/sql/the_supplier_agreement_v18_lets_a_quotation_be_valid_for_the_period_the_supplier_states.sql`
(carry and pins) and `scripts/sql/the_founders_mobile_leaves_the_current_legal_texts.sql` (the contact-only registry move).

## 11. Owner's final rulings of 3 Dec 2026 (supersede sections 8 and 10a where they differ)

1. **Chat assistants may give the registered contact when someone asks in a chat** (owner: "no that's fine if during the
   chat someone asks"). So `fn_company_context` and the "REGISTERED CONTACT" lines in the knowledge routines are KEPT as they
   were. Their canonical body is unchanged, and no script for them exists on this branch. The two scripts written earlier
   for them were removed in the revert commit.
2. **Generated PDFs and the letterhead keep the company contact line** (owner: "on pdfs its fine"). `_shared/doc_template.ts`,
   `pdf_native/render.ts`, `_shared/brand_assets/letterhead.html` and their tests are restored to their state before this
   branch. The registry e-mail and phone in document footers are kept by the owner's decision.
3. **Everything else stands:** nothing DISPLAYED on pages, the portals, e-mails, legal texts, structured data or chat widget
   static text shows a phone number or the management address. Those print info@quotesdone.com.
4. Still open: the legal reissue database rows (section 10c, read-only SELECTs for the lead; the script is not written).
   Stored knowledge rows holding the registry contact (section 10b) are NOT changed, per ruling 1.

## 12. Legal reissue script (written, NOT run)

`scripts/sql/the_legal_texts_lose_the_phone_and_the_management_address_and_nobody_signs_again.sql`: customer Terms v12 and
Supplier Agreement v19 (effective 3 Dec 2026). Guarded by the values the lead read on production at 05:04Z (section 10c).
Archives customer-terms-v11 and supplier-agreement-v18 byte-identical; pins computed in SQL; carry lists
supplier_terms_carries_from = 'v17,v18' and customer_terms_carries_from = 'v11' (the customer carry is read by
_shared/customer_terms.ts on this branch and must be deployed first). A probe inside the DO block raises on any mismatch.
Values for the lead to confirm before running: the stored label is 'Customer Terms & Conditions — Version 11' with a bare ampersand (read on
production; the script writes the same form for v12 and guards on v11); the three archived rows do not already exist; `trg_pages_legal_sync` behaves as the v18
script assumes.
Not run: no SQL was run against any database from this session.

## 13. Review round and the owner's answers (3 Dec 2026)

### 13a. Owner's decided items (recorded as decided, 3 Dec 2026)
1. Old signed archive pages (terms v9 to v11, supplier-agreement v10 to v18, privacy 1.6): LEFT AS THEY ARE. They still show old numbers when opened by URL. Decided.
2. The suppliers mailbox named in the live Terms (clause 5 and the complaints rule): KEPT. Not changed to info@. Decided.
3. "final contact attempt by phone, WhatsApp or email" (terms, supplier agreement, refund policy): KEPT. Decided.
4. `.claude/memory` files with the founder's personal details: LEFT. The repository is to be made private. Paths only (12 tracked files):
   a-contact-only-terms-version-asks-nobody-to-sign-again.md, a-phone-may-confirm-never-select.md, all-conversations-are-kept-for-sales.md,
   checkpoint-14-sep-night-what-is-live-and-what-carries.md, checkpoint-22-sep-marketing-seat-live.md, checkpoint-9-sep-the-accountant-and-the-books.md,
   founder-landline-and-mobile.md, no-test-email-to-the-founders-own-inboxes.md, the-door-is-open-second-customer.md,
   the-founder-command-channel-is-proved-end-to-end.md, the-meta-business-portfolio-and-the-licence-facts.md, whatsapp-reply-model-was-never-shown-the-conversation.md.

### 13b. Review items (lead's review of d94fe36), status on this branch
1. Supplier portal change note (`src/components/portal/supplier/core/Agreement.tsx`): REWRITTEN for v19: info@quotesdone.com and the contact form, no numbers. DONE.
   A v19 entry was added to the change-note map, and v18 was added to ARCHIVED_AGREEMENTS.
2. Supplier portal copy with the management address: `core/Login.tsx` (2) and `serverCopy.ts` (5): management address replaced by info@quotesdone.com. DONE.
   Functional or placeholder, not changed: `whatsappChoiceText.ts` and `core/copy.ts` (example numbers in form hints), `mobileChange.ts` and `uaeMobile.ts` (formatters and comments).
3. Three pinned checks failing on the branch: fixed by successor pins, not weakened (see 13c).
4. Versioning of unsigned texts: the repo's practice is that a signed text is archived byte-identical (terms, supplier agreement), and an unsigned text is
   archived only where it was archived before (privacy 1.6 and refund 1.8 are the only archived unsigned texts). The founders-mobile reissue (privacy 1.8, cookie 1.5)
   and the 3 Dec reissue (privacy 1.10, cookie 1.6, refund 1.10, acceptable use 1.5, complaints 1.5) followed that rule: no archive. The reversal helpers
   (scripts/lib/privacy_1_10.mjs, scripts/lib/cookie_1_6.mjs) keep the earlier checks reconstructable from the current text instead.
5. The customer carry key: `customer_terms_carries_from`, read by `_shared/customer_terms.ts` (customerTermsCarriedFrom) and used by
   `customer_api/actions/inquiry_create.ts`. The reissue script creates it with the value 'v11'. Confirmed against the code.
6. Privacy and Cookie contact-form line: the duplicated wording is fixed in English and Arabic ("Contact form: on our website").
7. `quote_documents.test.ts` and `every_document_we_issue.test.ts`: byte-identical to b87d989 (checked with git diff).
8. Personal data in code comments: REPLACED with placeholders in `supabase/functions/login_otp/index.ts` (8 comment lines) and `supabase/functions/kyc/index.ts` (1 comment line). No code changed.

### 13c. Checks (legal-related, 19 test files, 108 tests)
- On b87d989: 103 pass, 0 fail (exit 0).
- On this branch: 103 pass, 0 fail (exit 0).
- What changed in the checks, and why (no assertion removed or weakened):
  - `company_facts_agree_everywhere`: v18 added to the portal ARCHIVED_AGREEMENTS list (the archive is served).
  - `the_supplier_agreement_v18_...`: the v18 text checks read the byte-exact archive `supplier-agreement-v18`; the registry and module checks now pin v19 (3 Dec 2026) and v19 carries v18; the v18 SQL file keeps its historical pins; the archived-list regex accepts v17 anywhere in the list.
  - `the_founders_mobile_...`: the reconstruction runs through the 1.10 and 1.6 reversals; the first test asserts the new rule on the CURRENT text (no calling number, no WhatsApp number, info@ present); the facts pin is 1.10 and 1.6.
  - `an_invitation_open_...`: the facts pin is 1.10; the 1.9 text is rebuilt from 1.10; the 1.9 registry SQL is compared with the 1.9 page.
  - `the_site_basics_of_the_10_november_audit_...`: the render count is 20 (v19 current and archives v10 to v18, both languages); the old count was 18.
- Deno-based checks were not run here.

### 13d. Still open
- Legal reissue database script: written, not run (see section 12). Needs the confirmations listed there.
- Stored knowledge rows and the knowledge routines: unchanged (section 10 and 11 of this audit).
- Nothing has been applied to any database.


## 14. Lead's review of 2d71205 (3 Dec 2026)
- Supplier carry corrected to 'v17,v18' (today v17 acceptances stand; they must stand under v19 too). Customer carry stays 'v11' (under the strict rule today only v11 is current).
- Person-facing management addresses changed to info@: create_company, claim_lookup, duplicate_company, sanctioned, licence_extract. Left: owner's rulings (doc_template, letterhead, brief, ai_reply, site_assistant, my_data_pdf) and internal fallbacks or evidence (resend_inbound, accountant, supplier_api profile, wa_templates_watch, marketing_social_comments, m365_reply_inbox, email_triage, inbox_placement, the request_fit report).
- Archives: LegalDoc reads legal.json keys (terms-v11, supplier-agreement-v18), never the database slugs. No reader of the database archive rows by slug was found.
- The new reissue check and the Deno carry test are in the commit; the Deno tests could not run here.

## 15. Third review of c03478d (3 Dec 2026)
- Verdict contract: the reissue script's final row now starts with PROBE OK in both outcomes ('PROBE OK: applied and verified' on a fresh apply, 'PROBE OK: already applied, nothing changed' on a re-run). The pre-state is recorded before the DO block in a transaction-local setting, so a fresh apply does not report that it was already applied. Checked by scripts/checks/the_legal_reissue_verdict_is_read_by_the_applier.test.mjs, which applies apply_sql.mjs's rule (startsWith 'PROBE OK') to the script's own verdict literals.
- Management address in person-facing text now info@: supplier_api/actions/account.ts (claim link), with the earlier five (create_company, claim_lookup, duplicate_company, sanctioned, licence_extract). The licence-slot Deno tests (a_company_profile, a_wrong_document, the_reader) expect the new address.
- `supabase/functions/_shared/request_fit.journey_a.report.txt` (committed report, functions folder): carries the management address and both numbers in its footers. Not person-facing and not changed here; for the owner to decide whether it stays in the functions tree.
- Stored policy rows (legal_documents): readers in the schema are fn_accountant_dispute_evidence, fn_company_org_directory_sync, fn_customer_terms_accept, and one view counting policies_published. The served pages come from legal.json. A sibling script for privacy, cookie-policy, refund-policy, acceptable-use and complaints-policy is to follow the privacy 1.9 precedent (archive the previous row, update body_html, version, date and content_sha256 under guards). Guard values are being read on production.

## 16. Stored policy rows (3 Dec 2026)
- Live rows read on production (lead, 05:43Z): privacy 1.9, cookie-policy 1.5, refund-policy 1.9, acceptable-use 1.4, complaints-policy 1.4. The repo's registryBody, applied to the pre-edit legal.json, reproduces every live body: md5 and sha256 match for all five.
- Script (NOT run): `scripts/sql/the_public_policies_lose_the_phone_and_the_management_address_and_are_stored_at_their_new_versions.sql`. Guards on each row's version and content_sha256; archives each previous row as '<slug>-v<old version>' (as privacy 1.9 did for privacy-v1.8); writes the new registry body at privacy 1.10, cookie-policy 1.6, refund-policy 1.10, acceptable-use 1.5, complaints-policy 1.5, effective 3 December 2026; content_sha256 is computed in SQL; the probe rejects any row that names a phone number or the management address. Verdict starts with PROBE OK on both outcomes.
- Test: the bodies in the script equal registryBody of the current English texts (scripts/checks/the_legal_reissue_of_3_dec_2026_carries_the_versions_and_names_no_phone.test.mjs).

## 17. Fourth review of ca3bdfa (3 Dec 2026)
- **Chat fallback texts (site_assistant):** the fixed strings shown in the website chat when the assistant is busy or rate-limited no longer print a phone number or the management address. They give info@quotesdone.com and the contact form (quotesdone.com/contact). Changed: `RL_REPLY` in index.ts (English and Arabic) and `busyReply` in visitor_scope.ts (English and Arabic). Not changed, per the owner's ruling: the prompt, `PERSON_CONTACT`, ai_reply, wa_inbound and the knowledge.
  - Arabic wording for the owner to read (before, then after):
    - Rate-limit reply: "تواصل معنا مباشرة: +1 218 316 6814 (واتساب، ...) management@quotesdone.com" becomes "تواصل معنا مباشرة: info@quotesdone.com، أو نموذج التواصل على موقعنا: quotesdone.com/contact".
    - Busy reply: "للتواصل مع أحد أعضاء الفريق: +1 218 316 6814 (واتساب، ...) management@quotesdone.com" becomes "للتواصل معنا: info@quotesdone.com، أو نموذج التواصل على موقعنا: quotesdone.com/contact".
  - Tests: turn_outcome.test.ts expects info@ and its reply-check fixture names the new contact (same assertion strength); limit_chain and a_capped_visitor pass unchanged.
- **Hardening of the two reissue scripts:** both re-run paths now verify the stored state (versions, pins, bodies, carry lists, archive rows matched to their old hashes, no phone or management address) before printing 'PROBE OK: already applied and verified', and raise otherwise. Both fresh paths check each archive row against its old hash, so an `on conflict do nothing` collision fails the apply rather than passing silently.
- **Run command:** `node scripts/apply_sql.mjs <file> --apply --ddl` (both files; --ddl is required, see the headers).
- **Title and summary of the five policy rows:** left as they are, as the privacy 1.9 script left them (it changed body_html, version, date, content_sha256 and updated_at). Still to read on production: that no summary holds a phone number or the management address.
- **Runbook (lead):** both files are applied with `--apply --ddl`. The edge functions customer_api, supplier_api, kyc, compliance_archive and site_assistant are deployed before the scripts. legal_kpis.policies_published will rise by five, because it counts archived rows (existing behaviour, not changed here).
- **Deno and checks:** site_assistant turn_outcome 4/0, limit_chain 4/0, a_capped 2/0. Legal node checks, 20 files on this branch: 118 tests, 113 pass, 0 fail, 5 skipped. On b87d989, the 18 legacy files: 108 tests, 103 pass, 0 fail, 5 skipped.
