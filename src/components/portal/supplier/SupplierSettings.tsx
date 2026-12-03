'use client';
// ROW #5 §24 — SETTINGS. Language, notification preferences, and the account facts underneath them.
//
// ── WHAT IS SETTABLE HERE AND WHAT IS DELIBERATELY NOT ──────────────────────────────────────────
// The controls here save themselves: availability (SupplierAvailability), the WhatsApp question - same number / a
// different number verified by code / I don't use WhatsApp - and the privacy requests. (14 Sep 2026, #322: the
// WhatsApp alerts switch is gone; it saved wa_optin, which nothing that routes WhatsApp reads any more.)
// 12 Nov 2026 (founder ruling 1668, "the whole concept of this app is about being anonymous ... otherwise no one
// will pay a reveal fee"): the e-mail sharing switch is gone, and with it the Preferences panel and its Save button,
// which saved nothing else. A supplier's contact reaches a customer through the paid reveal only. Prevented by
// scripts/checks/nothing_a_supplier_sets_shares_their_contact_with_a_customer.test.mjs. Everything else on this screen is READ-ONLY and says so, because
// it is not a preference — verification state, approval state and the terms version are facts the
// platform decides, and a settings screen that appeared to let a supplier edit them would be
// offering a control that silently does nothing.
//
// 12 Oct 2026 (founder ruling 1008, suppliers are always English): the interface-language select is
// gone and save_settings no longer sends a locale; supplier_api stores 'en' whatever arrives.
// Prevented by scripts/checks/the_supplier_portal_is_always_english.test.mjs.
//
// 14 Sep 2026: the interface language saved here now also SWITCHES the interface (it only stored the
// preference, so "Interface language: العربية → Save" left the page in English); the approval and
// registration states render as words instead of raw codes ("action_required", "not_due"); the
// e-mail, phone and dates are LTR-isolated; the hard-coded dark colours are gone so the light theme
// reads; and the fetch is the portal's shared call() rather than a second copy.
import React, { useEffect, useState } from 'react';
import { call } from './api';
import { PrivacyControls } from '../PrivacyControls';
import { firstRead } from './tabPrefetch';
import { WhatsAppChoice } from '../WhatsAppChoice';
import type { WaState } from '../whatsappChoiceText';
import { mobileStatus, type KycState } from './mobileState';
import { Ltr } from '@/lib/Ltr';
import SupplierAvailability, { type Availability } from './SupplierAvailability';
import SupplierTeam from './SupplierTeam';

type Lang = 'en' | 'ar';
type Settings = {
  company_name?: string; locale?: string | null;
  claimed_by?: string | null; phone?: string | null; approval_status?: string | null;
  registration_status?: string | null; owner_email_verified?: boolean | null;
  owner_phone_verified?: boolean | null; accepted_terms_at?: string | null;
  accepted_terms_version?: string | null; license_expiry?: string | null;
};

const T = {
  en: {
    // "Please reload the page" was the only way out while this failure could not resolve. It now
    // resolves into this message WITH a retry, so the copy names the button instead of the browser.
    title: 'Settings', loading: 'Loading your settings…', loadErr: 'We could not load your settings.', retry: 'Try again',
    language: 'Interface language', langNote: 'The portal follows your account language. Changing it here updates your account (EN/AR).', english: 'English', arabic: 'العربية',
    waNumber: 'WhatsApp number',
    waNumberNote: 'Where your WhatsApp messages go. Choose “I do not use WhatsApp” to receive them by email instead.',
    account: 'Account', accountNote: 'These are set by the platform, not here.',
    email: 'E-mail', phone: 'Mobile number', approval: 'Approval', registration: 'Registration',
    verified: 'verified', verifiedWa: 'verified by WhatsApp code', checking: 'checking…', unverified: 'not verified', terms: 'Terms accepted', licence: 'Licence expires',
    none: 'not set', never: 'not yet accepted',
  },
  ar: {
    title: 'الإعدادات', loading: 'جارٍ تحميل إعداداتكم…', loadErr: 'تعذّر تحميل إعداداتكم.', retry: 'إعادة المحاولة',
    language: 'لغة الواجهة', langNote: 'تعتمد البوابة لغة حسابكم، وتغييرها هنا يحدّث لغة الحساب.', english: 'English', arabic: 'العربية',
    waNumber: 'رقم WhatsApp',
    waNumberNote: 'على هذا الرقم تصلكم رسائل WhatsApp. اختاروا «لا أستخدم WhatsApp» لتصلكم عبر البريد الإلكتروني بدلًا منها.',
    account: 'الحساب', accountNote: 'تحدّدها المنصة، ولا تُعدَّل من هنا.',
    email: 'البريد الإلكتروني', phone: 'رقم الجوال', approval: 'الاعتماد', registration: 'التسجيل',
    verified: 'موثّق', verifiedWa: 'موثّق برمز عبر WhatsApp', checking: 'جارٍ التحقق…', unverified: 'غير موثّق', terms: 'الشروط المقبولة', licence: 'انتهاء الرخصة',
    none: 'غير محدد', never: 'لم تُقبل بعد',
  },
};
const t = (lang: Lang, k: keyof typeof T.en): string => (T[lang] || T.en)[k] || T.en[k] || String(k);

// leads.approval_status and leads.registration_status as words (fn_derive_supplier_registration_state
// and the licence gate write these codes).
const STATE: Record<string, [string, string]> = {
  approved: ['Approved', 'معتمد'], pending: ['Pending review', 'قيد المراجعة'], action_required: ['Action required', 'إجراء مطلوب'],
  rejected: ['Not approved', 'غير معتمد'], not_due: ['Nothing to pay', 'لا رسوم مستحقة'], exempt: ['Free — founding supplier', 'مجاني — مورّد مؤسس'],
  due: ['Yearly fee due', 'الرسوم السنوية مستحقة'], paid: ['Paid', 'مدفوعة'], expired: ['Expired', 'منتهية'],
};
const stateLabel = (lang: Lang, s?: string | null) => (s ? (STATE[s] ? STATE[s][lang === 'ar' ? 1 : 0] : (lang === 'ar' ? 'حالة أخرى' : s.replace(/_/g, ' '))) : t(lang, 'none'));
const date = (lang: Lang, d?: string | null) => (d ? new Date(d).toLocaleDateString(lang === 'ar' ? 'ar-AE' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '');

// A fact the platform decides. Rendered as text, never as a control.
function Fact({ k, children, tone }: { k: string; children: React.ReactNode; tone?: string }) {
  return (
    <div className="flex justify-between gap-3 py-1.5 border-b border-border last:border-0">
      <span className="text-[12px] text-muted-foreground shrink-0">{k}</span>
      <span className={'text-[12px] text-end wrap-break-word text-foreground ' + (tone || '')}>{children}</span>
    </div>
  );
}

export default function SupplierSettings({ token, lang = 'en' }: { token?: string | null; lang?: Lang }) {
  const [s, setS] = useState<Settings | null>(null);
  const [avail, setAvail] = useState<Availability | null>(null);
  const [err, setErr] = useState('');
  // The WhatsApp route is kyc's (whatsapp_*); undefined hides the section until kyc serves it.
  const [waState, setWaState] = useState<WaState | undefined>(undefined);
  // A tab switch unmounts this; an answer arriving afterwards must not write state. Declared here,
  // above the first fetch that reads it, so the order on the page is the order it is used in.
  const live = React.useRef(true);
  useEffect(() => { live.current = true; return () => { live.current = false; }; }, []);
  // kyc's own answer, read on mount and after every WhatsApp change: the Account card's mobile line follows it (mobileState.mobileStatus)
  const [kyc, setKyc] = useState<KycState>(null);
  // The mobile line is drawn once kyc has answered (or failed, when the settings answer stands): drawn from the settings answer first,
  // it changed under his eyes 190-380 ms later (review of #1984, c3).
  const [kycDone, setKycDone] = useState(false);
  const loadWa = () => call('kyc', { action: 'state' }, token).then((k) => { if (live.current) { setWaState(k && k.whatsapp ? k.whatsapp : undefined); if (k && k.ok) setKyc(k); setKycDone(true); } }).catch(() => { if (live.current) setKycDone(true); });
  useEffect(() => { loadWa(); }, [token]);   // oxlint-disable-line react-hooks/exhaustive-deps

  // A TAB THAT COULD LOAD FOR EVER. The `else` below looked total because `call()` answers a
  // refusal as { ok:false } at HTTP 200 — but a dropped connection REJECTS instead, and with no
  // catch neither `s` nor `err` was ever set, so the `if (!s)` return further down kept rendering
  // its aria-busy panel with nothing left that could ever resolve it.
  //
  // #736 rule 4 (docs/CONVENTIONS_LOADING.md): a failure resolves the indicator into a visible
  // error. Its 30 s ceiling does NOT cover this and was never going to — the ceiling lives inside
  // useBusy().run(), which guards a PRESS. This is a first-load region fetch that never goes
  // through run(), which is exactly how a tab reached "still busy" past a 30 s ceiling.
  // The live-ref shape is SupplierInsightsSummary.tsx's, so the two read the same way.
  const first = React.useRef(true);
  const load = React.useCallback(() => {
    setErr('');
    const f = first.current; first.current = false;
    return (f ? firstRead(token, 'sup_tab:settings') : call('supplier_api', { action: 'settings' }, token)).then((j) => {
      if (!live.current) return;
      if (j && j.ok) {
        const x: Settings = j.settings || {};
        setS(x);
        setAvail(j.availability ?? null);
      } else setErr(t(lang, 'loadErr'));
    }).catch(() => { if (live.current) setErr(t(lang, 'loadErr')); });
  }, [token, lang]);
  // `load` is deliberately NOT a dependency here: it changes identity when `lang` does, and a
  // language switch must not refetch the settings — `lang` only picks which error string to show.
  // oxlint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, [token]);

  // The resolved state of the load above. It carries a retry because the failure it now catches is
  // usually transient — without one the only way out of a dropped connection is a full reload.
  if (err && !s) return (
    <div className="qd-panel p-5 text-[13px] text-muted-foreground" role="alert">
      {err}
      <button type="button" onClick={load}
        className="ms-2 inline-flex min-h-11 min-w-11 items-center underline rounded outline-hidden focus-visible:ring-1 focus-visible:ring-ring">{t(lang, 'retry')}</button>
    </div>
  );
  if (!s) return <div className="qd-panel p-5 text-[13px] text-muted-foreground" aria-busy="true">{t(lang, 'loading')}</div>;

  // The settings answer may have been warmed before he verified (tabPrefetch); kyc's fresh answer wins (ruling 1670).
  const mobile = mobileStatus({ settingsVerified: s.owner_phone_verified, kyc, phone: s.phone });
  const yn = (v?: boolean | null) => (v ? t(lang, 'verified') : t(lang, 'unverified'));
  const tone = (v?: boolean | null) => (v ? 'text-ok-fg' : 'text-warn-fg');

  return (
    // TWO COLUMNS FROM lg (review of 3 Dec 2026, S9): at 1440 every panel sat in a 560 px column with the rest of the
    // canvas empty. The controls keep a readable column (the first track) and the Account facts — a summary, not a
    // control — stand beside them. Below lg it is one column in the order the panels are written.
    <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(280px,340px)] lg:[&>*]:col-start-1">

      <SupplierAvailability token={token} initial={avail} />

      {waState && <section className="qd-panel p-5" aria-labelledby="qd-set-wa">
        <h3 id="qd-set-wa" className="text-xs uppercase tracking-wide text-muted-foreground mb-1">{t(lang, 'waNumber')}</h3>
        <p className="mb-3 text-[11.5px] text-muted-foreground">{t(lang, 'waNumberNote')}</p>
        <WhatsAppChoice token={token} lang={lang} mode="settings" current={waState} mobile={s.phone} onDone={loadWa} />
      </section>}

      <section className="qd-panel p-5 lg:col-start-2! lg:row-span-5 lg:row-start-1" aria-label={t(lang, 'account')}>
        {/* stacked heading and note (review of 3 Dec 2026, S6): side by side at 390 px "ACCOUNT" ran straight into the sentence */}
        <div className="mb-2 flex flex-col gap-0.5">
          <h3 className="text-xs uppercase tracking-wide text-muted-foreground">{t(lang, 'account')}</h3>
          <span className="text-[11.5px] text-muted-foreground">{t(lang, 'accountNote')}</span>
        </div>
        <Fact k={t(lang, 'email')} tone={tone(s.owner_email_verified)}><bdi dir="ltr">{s.claimed_by || t(lang, 'none')}</bdi> · {yn(s.owner_email_verified)}</Fact>
        <Fact k={t(lang, 'phone')} tone={kycDone ? tone(mobile !== 'unverified') : 'text-muted-foreground'}><bdi dir="ltr">{s.phone || t(lang, 'none')}</bdi> · {kycDone
          ? t(lang, mobile === 'verified_wa' ? 'verifiedWa' : mobile === 'verified' ? 'verified' : 'unverified')
          : <span aria-busy="true">{t(lang, 'checking')}</span>}</Fact>
        <Fact k={t(lang, 'approval')}>{stateLabel(lang, s.approval_status)}</Fact>
        <Fact k={t(lang, 'registration')}>{stateLabel(lang, s.registration_status)}</Fact>
        <Fact k={t(lang, 'licence')}>{s.license_expiry ? <Ltr>{date(lang, s.license_expiry)}</Ltr> : t(lang, 'none')}</Fact>
        <Fact k={t(lang, 'terms')}>{s.accepted_terms_at
          ? <><Ltr>{date(lang, s.accepted_terms_at)}</Ltr>{s.accepted_terms_version ? <> · <bdi dir="ltr">v{String(s.accepted_terms_version).replace(/^v/i, '')}</bdi></> : null}</>
          : t(lang, 'never')}</Fact>
      </section>
      {/* the company's people and its account (16 Nov 2026, SUPPLIER holes 4 and 6) */}
      <SupplierTeam token={token} />
      {/* Suppliers are English only on every channel (standing rule), whatever the interface language. */}
      <PrivacyControls token={token} lang="en" party="supplier" />
    </div>
  );
}
