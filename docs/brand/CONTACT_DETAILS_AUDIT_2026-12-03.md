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
