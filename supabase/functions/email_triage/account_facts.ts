// THE SENDER'S OWN ACCOUNT, ON E-MAIL TOO (customer_support, 19 Oct 2026). A registered customer e-mailed about their
// request and was told we cannot see its status, while the portal and WhatsApp read it. The sender is matched on the
// EXACT address (fn_mail_sender_known's rule), and only that account's rows are read, or for a supplier the jobs sent to it
// and its OWN quote on each. Never another party's name, contact or case text (#1441). Unknown sender: nothing.
// 16 Nov 2026 (ledger 1711): a customer's requests are the ONE reading every channel gives (fn_customer_inquiry_facts: what
// he asked, each quote's letter and price as his portal shows it), with the same rule (_shared/own_request_facts.ts). It read
// fn_customer_stats before: a status and a count per request, under the request's uuid instead of the number he quotes.
import { customerIdOf, whereAddress } from '../_shared/address_filter.ts';
import { generaliseOwnRequestFacts, OWN_REQUEST_RULE } from '../_shared/own_request_facts.ts';
// deno-lint-ignore no-explicit-any
type Db = any;

export interface SupplierJob { inquiry_id: unknown; category?: string | null; emirate?: string | null; status?: string | null; my_quote_status?: string | null; sent_at?: string | null }

const day = (s?: string | null) => (s ? String(s).slice(0, 10) : '');

/** A customer's own requests as fn_customer_inquiry_facts reads them (newest first), with the one rule for answering them. */
export function customerFacts(requests: unknown[], money: unknown = null): string {
  const m = moneyCasesFact(money);
  if (!requests.length) return 'THE SENDER IS A REGISTERED CUSTOMER (matched on their exact e-mail address). They have no requests yet.' + m;
  return 'THE SENDER IS A REGISTERED CUSTOMER (matched on their exact e-mail address). Their own requests, newest first, each by its '
    + 'request number (`ref`); answer about their requests from this and never say you cannot see their status:\n'
    + JSON.stringify(generaliseOwnRequestFacts(requests.slice(0, 10))) + '\n' + OWN_REQUEST_RULE + m;
}

/** HIS MONEY CASES (wave C release, 16 Nov 2026; fn_customer_money_cases, a_paid_reveal_asks_the_customer_...sql): his open refunds,
 *  disputes, a message being read and each revealed job's refund ladder, the same reading WhatsApp and the widget carry in
 *  fn_wa_context. '' when there is none (or the read failed). */
export function moneyCasesFact(money: unknown): string {
  const m = money && typeof money === 'object' ? money as Record<string, unknown> : null;
  if (!m) return '';
  const lists = ['refunds', 'disputes', 'being_read', 'revealed_jobs'].filter((k) => Array.isArray(m[k]) && (m[k] as unknown[]).length);
  if (!lists.length) return '';
  return '\nHIS MONEY CASES (refunds, disputes and revealed jobs, newest first; answer about them from this, never promise an outcome or a date it does not show):\n'
    + JSON.stringify(Object.fromEntries(lists.map((k) => [k, (m[k] as unknown[]).slice(0, 10)]))).slice(0, 4000);
}

export function supplierFacts(company: string, jobs: SupplierJob[]): string {
  const head = `THE SENDER IS A REGISTERED SUPPLIER${company ? ' (' + company + ')' : ''}, matched on their exact e-mail address.`;
  if (!jobs.length) return head + ' No jobs have been sent to them yet. ' + SEPARATE_COMPANY_FACT;
  return SEPARATE_COMPANY_FACT + '\n' + head + ' Jobs sent to them, newest first, with THEIR OWN quote only (never another supplier\'s quote or the customer\'s identity):\n'
    + jobs.slice(0, 15).map((j) => `- Job #${j.inquiry_id}: ${j.category || 'job'}${j.emirate ? ' in ' + j.emirate : ''}${j.sent_at ? ', sent ' + day(j.sent_at) : ''}, job status ${j.status || 'unknown'}, their quote: ${j.my_quote_status || 'not submitted'}`).join('\n');
}

// (imported here, below the customer half, so the supplier half's change stays its own: registeredSupplierFacts, below)
import { readSupplier, recentJobs, supplierStanding, type SupplierReading } from '../_shared/supplier_known.ts';
import { CANONICAL_ORIGIN } from '../_shared/site_origins.ts';

// AN INVITED SUPPLIER WHO SAYS "YES" IS NOT YET A REGISTERED SUPPLIER (sales_engineer, 28 Oct 2026, ledger 1375:
// "tomorrow morning i need suppliers receiving invitations and registering"). Traced that night: the invitation (variant
// A, no link) asks "Would your company like to receive ... requests?"; the reply reaches resend_inbound through the
// Microsoft 365 reader, and email_triage answers it. fn_mail_sender_known calls ANY lead 'supplier' (20k directory rows,
// claimed or not), and the facts below then said "THE SENDER IS A REGISTERED SUPPLIER ... No jobs have been sent to
// them yet" -- to a company with no account, with no word of how to register. The yes was answered with a falsehood
// and a dead end. A lead that has not claimed its listing now gets the truth and its own registration link: the same
// /portal?t=<claim_token> link the old invitation carried, which names the company and opens on "Create account".
// The reply goes only to the address the mail came from (fn_inbox_send), which is the lead's own address, so the link
// reaches nobody the invitation itself would not have reached.
export const SITE = CANONICAL_ORIGIN;
// WHAT REGISTRATION NEEDS IS THE SIX, AND NOBODY REGISTERS FOR THEM (it_engineer audit of the supplier journey, 28 Oct
// 2026, founder ledger 1401). Replayed through the real reply path that day, eight supplier replies: every answer listed
// the steps without the company profile and without accepting the supplier terms (two of the founder's six, ruling of
// 7 Sep 2026; fn_supplier_mandatory_six refuses approval without them), and every answer that explained registration
// ended "reply with the trades you cover and our team will set up the page for you". Nothing performs that: the
// invite.reply handoff it files is answered by fn_sales_engineer_takes_invite_reply with 'waiting' and nothing more,
// and the six need the supplier's own verified e-mail and mobile, uploads and acceptance in any case. So the facts name
// the six and forbid the offer. The live invitation (variant A) makes no such offer; the WhatsApp draft still does.
export const SIX_ITEMS = 'the company\'s licensed name, a UAE mobile number verified with a code, the verified work e-mail, '
  + 'the trade licence (uploaded), the company profile (uploaded) and their acceptance of the supplier terms';
export const NO_SETUP_FOR_THEM = 'Never offer to register them, to set up their company page or to do any step for them, and never say '
  + 'our team will: only they can verify their e-mail and mobile, upload their documents and accept the terms.';
const LINK_LEAD = "open their company's own registration link ";
// A SECOND COMPANY (2 Nov 2026, customer_support; a supplier asked to register its subsidiary). Read from
// supplier_api/create_company.ts and the indexes on leads, measured on production: an account manages one company
// (company_exists), an address holding a claimed lead is refused (email_already_registered; uq_leads_email_lower,
// leads_claimed_by_lower_uidx), and a claimed licence or name cannot repeat. Nothing links two companies to one login.
export const SEPARATE_COMPANY_FACT = 'IF THEY ASK TO REGISTER ANOTHER COMPANY (a subsidiary or sister company with its own trade licence): it registers as its own '
  + 'separate company at quotesdone.ae/portal with "Create account", with its own trade licence and details and a different work e-mail that has no '
  + 'account with us, because one e-mail manages exactly one company and it cannot be added under their existing account. '
  + `It needs all six of: ${SIX_ITEMS}. Any registration link given above is for the company named above only, never for the other company. ` + NO_SETUP_FOR_THEM;
// 2 Nov 2026 (it_engineer, ledger 1445): Microsoft and Yahoo file our first mail to a company in Junk, and a message the
// company wrote first or a sender it added as a contact is what its mailbox trusts. So the first reply asks, once and in English.
// 17 Nov 2026 (sales_engineer; Shine Carpets, inbound_messages 2214, notification 149799): the sentence said "or write to that
// address first" to a company that had just written to it, and the founder read it as "you can reach Ahmad at supplier@": the
// address they wrote to, offered as the way forward. Every reply here answers a mail they sent us, so they never are told to write to
// it; code also strips such a sentence (withoutWriteToUs) in case the model writes one anyway.
export const OUR_MAILBOX = 'supplier@quotesdone.com';
export const ADD_CONTACT_FACT = `END THE REPLY WITH ONE PLAIN SENTENCE IN ENGLISH ASKING THEM TO ADD ${OUR_MAILBOX} TO THEIR CONTACTS, `
  + 'so that our messages reach their inbox rather than their junk folder. Say it once, as a request, with no explanation of mail filters. '
  + `They have already written to us: never ask them to write to, e-mail or contact ${OUR_MAILBOX} (or "that address"), and never give it as the way to reach us.`;
// WHAT A SUPPLIER PAYS, FROM THE LIVE TERMS (17 Nov 2026, sales_engineer; Powder Coating asked for "the plans" and was answered
// without them). Read from pricing_config (supplier_free_count, supplier_reg_fee, supplier_reg_currency, supplier_reg_period,
// standard_reveal_rate; measured 18 Nov 2026: 1000, 1000, AED, yearly, 0.03), never typed into the prompt. No row: '' (the reply
// then states no figure). The non-response charge is the Supplier Agreement's (pricing_config.supplier_nonresponse_admin_fee_aed).
export type SupplierTerms = { supplier_free_count?: unknown; supplier_reg_fee?: unknown; supplier_reg_currency?: unknown; supplier_reg_period?: unknown;
  standard_reveal_rate?: unknown; refund_window_working_days?: unknown; supplier_nonresponse_admin_fee_aed?: unknown };
// Every figure and every condition below is read from the row (review of #2051: no "permanently", no "no other plans", no "5 days"
// typed here); a figure the row does not hold is not stated.
export function supplierTermsFact(t: SupplierTerms | null | undefined): string {
  const free = Number(t?.supplier_free_count), fee = Number(t?.supplier_reg_fee), rate = Number(t?.standard_reveal_rate);
  const days = Number(t?.refund_window_working_days), admin = Number(t?.supplier_nonresponse_admin_fee_aed);
  if (!t || !Number.isFinite(free) || !Number.isFinite(fee) || free <= 0) return '';
  const cur = String(t.supplier_reg_currency || 'AED'), per = String(t.supplier_reg_period || '') === 'yearly' ? 'a year' : String(t.supplier_reg_period || '').trim();
  return 'WHAT A SUPPLIER PAYS (the live terms; if they ask about plans, prices, fees or how it works, answer it plainly from this and state no other figure): '
    + `registration is free for the first ${free.toLocaleString('en-US')} suppliers to register; after that it is ${cur} ${fee.toLocaleString('en-US')}${per ? ' ' + per : ''}. `
    + 'There is no commission on work they win'
    + (Number.isFinite(rate) && rate > 0 ? `: the customer pays QuotesDone a ${+(rate * 100).toFixed(2)}% fee to reveal the supplier he chooses` : '') + '.'
    + (Number.isFinite(days) && days > 0
      ? ` The Supplier Agreement charges a supplier when a customer has paid to reveal him and he does not respond within ${days} working days`
        + (Number.isFinite(admin) && admin > 0 ? ` (an administration fee of AED ${admin.toLocaleString('en-US')} with the charge)` : '') + '.'
      : '');
}
/** The live terms row, or null (a failed read states no figure). Never throws. */
export async function readSupplierTerms(admin: Db): Promise<SupplierTerms | null> {
  try {
    const { data, error } = await admin.from('pricing_config')
      .select('supplier_free_count,supplier_reg_fee,supplier_reg_currency,supplier_reg_period,standard_reveal_rate,refund_window_working_days,supplier_nonresponse_admin_fee_aed').eq('id', 1).maybeSingle();
    return error ? null : (data as SupplierTerms | null) ?? null;
  } catch (_e) { return null; }
}
export function unregisteredSupplierFacts(company: string, link: string, terms = ''): string {
  return `THE SENDER IS A SUPPLIER COMPANY WE INVITED${company ? ' (' + company + ')' : ''}, matched on their exact e-mail address. `
    + 'THEY HAVE NOT REGISTERED YET: never call them registered and never mention jobs or quotes sent to them. '
    + 'If they say yes, want to join, ask how, or ask for details or an overview, tell them registration is free for our first 1,000 suppliers and takes a few minutes: '
    + `${LINK_LEAD}${link} , choose "Create account" with their work e-mail and type the 6-digit code we e-mail them. `
    + `To be verified they need all six of: ${SIX_ITEMS}. The trades they cover are confirmed in the Services tab of their portal. `
    + 'Give the link exactly as written, on its own line. END WITH ONE CLEAR NEXT STEP: registering with that link. '
    + (terms ? terms + ' ' : '') + NO_SETUP_FOR_THEM + ' ' + SEPARATE_COMPANY_FACT + ' ' + ADD_CONTACT_FACT;
}
// THE LINK IS NOT LEFT TO THE MODEL (supplier journey audit, 28 Oct 2026, docs/reports/supplier_journey_audit_28_oct/
// sales_agent): the facts above ask for the link on its own line, and the model still dropped it in 3 of 8 replies to
// an invited, unregistered supplier (c2 cost, c5 Arabic, c8 documents; both the reasoned and the direct path). A reply
// that tells them what to do with no way to do it is a dead end. So after the model writes, the facts' own link line is
// appended when the link is not already on a line of its own. Only the facts' link counts: no facts link, no change.
export function claimLinkOf(facts: string): string | null {
  const i = facts.indexOf(LINK_LEAD);
  if (i < 0) return null;
  const m = /^(https:\/\/quotesdone\.(?:ae|com)\/portal\S*)/.exec(facts.slice(i + LINK_LEAD.length));
  return m ? m[1] : null;
}
// THE NEXT STEP IS CODE'S TOO (17 Nov 2026, sales_engineer; Shine Carpets, notification 149799): the link was appended under a bare
// "Your company's registration link:" with no word of what to do with it, after a sentence telling them to write to the address
// they wrote to. Now: a sentence telling them to write to, contact or reach us at supplier@ is removed (withoutWriteToUs), and the
// appended block says the one next step. A registered supplier gets his portal link the same way (PORTAL_LEAD in his facts).
export const PORTAL_LEAD = 'Their supplier portal, where they see and answer requests, is ';
export const PORTAL_URL = SITE + '/portal';
export const NEXT_STEP_REGISTER = 'Next step: register your company. It is free and takes a few minutes: open your company\'s own registration link below, '
  + 'choose "Create account" with your work e-mail and type the 6-digit code we e-mail you.';
export const NEXT_STEP_PORTAL = 'Your supplier portal:';
const OUR_MAILBOX_RE = OUR_MAILBOX.replace(/[.@]/g, (c) => '\\' + c);
/** In a reply to an unregistered prospect: the model's sentences that tell him to write to, e-mail, contact or reach us AT
 *  supplier@quotesdone.com (the address he wrote from), and the clause "or write to that address first", are removed. Nothing else:
 *  "add supplier@... to your contacts" and any other sentence (e.g. "We'll send the quote to this address") stay (review of #2051). */
export function withoutWriteToUs(body: string): string {
  const toUs = new RegExp('\\b(write|e-?mail|contact|reach|message)\\b[^.!?\\n]{0,40}\\b(to|at|on|via)\\s+' + OUR_MAILBOX_RE + '\\b', 'i');
  const out = body
    .replace(/,?\s+or\s+(to\s+)?write\s+to\s+that\s+address(\s+first)?/gi, '')
    .split('\n').map((line) => (toUs.test(line) ? line.split(/(?<=[.!?])\s+/).filter((sen) => !toUs.test(sen)).join(' ') : line)).join('\n');
  return out === body ? body : out.replace(/\n{3,}/g, '\n\n').trim();
}
export function withClaimLink(body: string, facts: string): string {
  const bare = (l: string) => l.trim().replace(/^[\s<("'*_\-:]+|[\s>)"'*_.,;:]+$/g, '');
  const link = claimLinkOf(facts);
  if (link) {
    // only a reply to an unregistered prospect is cleaned (a customer's or a registered supplier's reply is never edited here)
    const cleaned = withoutWriteToUs(body);
    if (cleaned.split(/\r?\n/).some((l) => bare(l) === link)) return cleaned;
    return cleaned.trimEnd() + '\n\n' + NEXT_STEP_REGISTER + '\n' + link;
  }
  if (facts.includes(PORTAL_LEAD)) {
    if (body.includes(PORTAL_URL)) return body;
    return body.trimEnd() + '\n\n' + NEXT_STEP_PORTAL + '\n' + PORTAL_URL;
  }
  return body;
}
// An UNVERIFIED sender who is a lead: no account is read (the spoof rule below), and the sign-in line alone would send
// a supplier with no account to a sign-in box. Both routes are named, without a personal link.
export const SUPPLIER_SIGN_IN_FACT = 'THE SENDER\'S E-MAIL COULD NOT BE VERIFIED AS COMING FROM THEIR ADDRESS, so no account details may be given. '
  + 'If they ask about their jobs, quotes or account, say that for their security they can see them by signing in at quotesdone.ae/portal. '
  + 'If they are not registered yet and want to join, they can register at quotesdone.ae/portal with "Create account" and their work e-mail; '
  + `to be verified they need all six of: ${SIX_ITEMS}. ` + NO_SETUP_FOR_THEM + ' ' + SEPARATE_COMPANY_FACT + ' ' + ADD_CONTACT_FACT;

/** The verified sender's own records as reply facts, or '' for anyone else (or when a read fails). */
export async function accountFacts(admin: Db, email: string, relation: unknown): Promise<string> {
  const e = String(email || '').trim().toLowerCase();
  if (!e) return '';
  try {
    if (relation === 'customer') {
      const customerId = await customerIdOf(admin, e);   // exactly one account, or nothing; exact, never a pattern
      if (!customerId) return '';
      const [{ data: facts, error }, money] = await Promise.all([
        admin.rpc('fn_customer_inquiry_facts', { p_customer: customerId, p_limit: 10 }),
        // his money cases beside his requests; a failed read adds nothing (never a reason to leave the requests out)
        Promise.resolve(admin.rpc('fn_customer_money_cases', { p_customer: customerId })).then((x: { data?: unknown; error?: unknown }) => (x?.error ? null : x?.data ?? null), () => null),
      ]);
      if (error) return '';
      return customerFacts(Array.isArray(facts) ? facts : [], money);
    }
    if (relation === 'supplier') {
      let { data: leads } = await whereAddress(admin.from('leads').select('id,company_name,claimed,claim_token'), 'email', e).limit(2);
      // the account holder's address may differ from the listing's (fn_mail_sender_known reads claimed_by too)
      if (leads && !leads.length) ({ data: leads } = await admin.from('leads').select('id,company_name,claimed,claim_token').eq('claimed_by', e).limit(2));
      if (!leads || leads.length !== 1) return '';
      const sup = leads[0];
      if (!sup.claimed) return unregisteredSupplierFacts(String(sup.company_name || ''), sup.claim_token ? `${SITE}/portal?t=${sup.claim_token}` : `${SITE}/portal`,
        supplierTermsFact(await readSupplierTerms(admin)));
      return registeredSupplierFacts(String(sup.company_name || ''), await readSupplier(admin, e));
    }
  } catch (_e) { /* an unread account leaves the reply ungrounded, never the mail unanswered */ }
  return '';
}

// A REGISTERED SUPPLIER IS ANSWERED FROM THE ONE READING (customer_support, 16 Nov 2026; founder ledgers 1711-1713, audit item
// 6). This branch read leads and inquiry_matches itself, so a supplier writing "why is my account not approved?" or "why do I
// get no jobs?" was answered blind to his approval, licence, holds, trades and emirates while WhatsApp read them. It now reads
// fn_wa_context('supplier', his address), the reading WhatsApp and the widget give (_shared/supplier_known.ts): his jobs by
// job number with HIS OWN quote (recent_jobs), then his standing and why not more. A read that fails states nothing about him.
export function registeredSupplierFacts(company: string, r: SupplierReading | null): string {
  const head = `THE SENDER IS A REGISTERED SUPPLIER${company ? ' (' + company + ')' : ''}, matched on their exact e-mail address.`;
  if (!r) return head + ' Their account could not be read just now: state nothing about their jobs, licence or status, and point them to their supplier portal for it. ' + SEPARATE_COMPANY_FACT + '\n' + PORTAL_LEAD + PORTAL_URL + '.';
  const jobs = recentJobs(r);
  const listed = jobs ? supplierFacts(company, jobs.map((j) => ({ inquiry_id: j.job, category: j.trade, emirate: j.emirate,
    status: j.job_status, my_quote_status: j.my_quote ?? null, sent_at: j.sent_at }))) : head + ' ' + SEPARATE_COMPANY_FACT;
  return listed + '\n' + supplierStanding(r) + '\n' + PORTAL_LEAD + PORTAL_URL + ' (give it on its own line when you point them anywhere).';
}

// SPOOF-PROOF (review of #1498): a From header is free text. The account is read only when resend_inbound recorded
// that the receiving server authenticated the From domain (raw.sender_authenticated, an aligned DMARC/DKIM/SPF pass).
// Missing or false: no account data, and the reply invites them to sign in to see their requests.
export const SIGN_IN_FACT = 'THE SENDER\'S E-MAIL COULD NOT BE VERIFIED AS COMING FROM THEIR ADDRESS, so no account details may be given. '
  + 'If they ask about their requests, quotes or account, say that for their security they can see the status by signing in to their account on quotesdone.ae.';
export function senderVerified(raw: unknown): boolean {
  return !!raw && typeof raw === 'object' && (raw as { sender_authenticated?: unknown }).sender_authenticated === true;
}
/** THE TIMELINE REACHES THE REPLY (16 Nov 2026, who-knows-what audit gap 4). email_triage read the sender's case timeline
 *  (fn_contact_timeline: refunds, WhatsApp messages, earlier mails, every seat) and gave it only to the classifier, so "following
 *  up on what your colleague said on WhatsApp about my refund" was answered blind. The same text now rides in the reply's facts,
 *  under the same spoof rule as the account: only for a known sender whose From domain was authenticated. */
export function timelineReplyFacts(tlText: string, relation: unknown, raw: unknown): string {
  if (relation !== 'customer' && relation !== 'supplier') return '';
  return senderVerified(raw) ? String(tlText || '').trim() : '';
}
/** The facts for this mail: the account when the sender is verified, the sign-in line when a known sender is not. */
export async function mailFacts(admin: Db, email: string, relation: unknown, raw: unknown): Promise<string> {
  if (relation !== 'customer' && relation !== 'supplier') return '';
  return senderVerified(raw) ? await accountFacts(admin, email, relation) : (relation === 'supplier' ? SUPPLIER_SIGN_IN_FACT : SIGN_IN_FACT);
}
