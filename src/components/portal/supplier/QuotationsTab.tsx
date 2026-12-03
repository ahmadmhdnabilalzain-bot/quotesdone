'use client';
// QUOTATIONS SUBMITTED (founder, 15 Sep 2026). The same inquiries, by job number; opening one opens the
// conversation with the sales engineer (./QuoteReviewChat) where the quotation is attached, reviewed,
// adjusted and submitted. A quote the hold desk is holding for exact details shows its panel here too
// (./SpecHold — the two ways out: fill in the details, or send a revised quotation in the chat).
import { useCallback, useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { categoryLabel } from '@/lib/categoryLabel';
import { emirateLabel, srvMsg } from './serverCopy';
import { SpecHoldPanel } from './SpecHold';
import { QuoteReviewChat } from './QuoteReviewChat';
import { failed, openPdf, qr, REVIEW_STATE, type InquiryListItem, type Lang } from './quoteReviewApi';
import { quotedAmount } from './money';
import { Ltr } from '@/lib/Ltr';

const COPY = {
  en: {
    title: 'Quotations submitted', sub: 'Open a job to send your quotation to our sales engineer, answer their review, and submit it.',
    empty: 'No inquiries to quote yet', emptySub: 'Each inquiry you receive appears here by its job number, ready for your quotation.',
    job: 'Job No.', notStarted: 'No quotation yet', open: 'Open conversation', close: 'Close', inquiry: 'Read the inquiry',
    option: (n: number) => `Option ${n}`, loading: 'Loading…', err: 'Something went wrong. Please try again.',
    pdf: 'Your quotation (PDF)', pdfEn: 'English', pdfAr: 'Arabic', preparing: 'Preparing…', pdfHeld: 'The Arabic version is being prepared by our sales engineer and will be ready shortly. The English version is available now.', pdfFailed: 'The document could not be prepared. Please try again.',
    lost: (o: string) => `Why ${o} was not chosen`, thisQuote: 'this quotation',
    withdraw: 'Withdraw', confirmWithdraw: 'Confirm withdraw', cancel: 'Cancel', withdrawFailed: 'The quotation could not be withdrawn. Please try again.',
    qst: { draft: 'Held — not sent yet', submitted: 'Sent to the customer', accepted: 'Customer revealed you', withdrawn: 'Withdrawn', expired: 'Expired' } as Record<string, string>,
  },
  ar: {
    title: 'عروض الأسعار المقدَّمة', sub: 'افتحوا أي طلب لإرسال عرض سعركم إلى مهندس المبيعات، والرد على مراجعته، ثم تقديمه.',
    empty: 'لا توجد طلبات للتسعير بعد', emptySub: 'يظهر هنا كل طلب يصلكم برقمه، جاهزًا لتقديم عرض سعركم.',
    job: 'رقم الطلب', notStarted: 'لا يوجد عرض بعد', open: 'فتح المحادثة', close: 'إغلاق', inquiry: 'قراءة الطلب',
    option: (n: number) => `الخيار ${n}`, loading: 'جارٍ التحميل…', err: 'حدث خطأ. يُرجى المحاولة مرة أخرى.',
    pdf: 'عرض سعركم (PDF)', pdfEn: 'بالإنجليزية', pdfAr: 'بالعربية', preparing: 'جارٍ التحضير…', pdfHeld: 'يُعدّ مهندس المبيعات لدينا النسخة العربية وستكون جاهزة قريبًا. النسخة الإنجليزية متاحة الآن.', pdfFailed: 'تعذّر تحضير المستند. يُرجى المحاولة مرة أخرى.',
    // Suppliers are English only (founder, 28 Sep 2026): the loss reasons are English, so is their label.
    lost: (o: string) => `Why ${o} was not chosen`, thisQuote: 'this quotation',
    withdraw: 'Withdraw', confirmWithdraw: 'Confirm withdraw', cancel: 'Cancel', withdrawFailed: 'The quotation could not be withdrawn. Please try again.',
    qst: { draft: 'محجوز — لم يُرسل بعد', submitted: 'أُرسل إلى العميل', accepted: 'كشف العميل عن عرضكم', withdrawn: 'مسحوب', expired: 'منتهي الصلاحية' } as Record<string, string>,
  },
};

// THE SUPPLIER SEES THE QUOTATION ISSUED IN ITS NAME (21 Sep 2026). Measured: quote_pdf existed in
// supplier_api and was reachable only from one attachment button inside the review chat; the
// "Quotations submitted" list itself offered no document. Each option now offers the standardised
// quotation in English and in Arabic, from the same supplier_api quote_pdf (cached there). It carries
// no customer identity — letter 'S', no request text — so it needs no reveal gate.
// WITHDRAW BEFORE THE REVEAL (QA walk, 19 Oct 2026): the status "Withdrawn" existed with no way to reach it.
// Two presses, because a withdrawn quotation leaves the customer's comparison. Suppliers are English (ruling 1008).
function Withdraw({ token, lang, quoteId, title, onDone }: { token: string; lang: Lang; quoteId: string; title: string | null; onDone: () => void }) {
  const t = COPY[lang];
  const [ask, setAsk] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const go = async () => { setBusy(true); setErr(''); const j = await qr.withdraw(token, quoteId); setBusy(false); if (j && j.ok) { setAsk(false); onDone(); } else setErr(srvMsg(lang, j, t.withdrawFailed)); };
  return (
    <div className="mt-2 flex flex-wrap items-center gap-2 text-[12.5px]" lang="en" dir="ltr">
      {title ? <span className="text-muted-foreground">{title}</span> : null}
      {!ask
        ? <Button size="sm" variant="ghost" onClick={() => setAsk(true)}>{t.withdraw}</Button>
        : <><Button size="sm" variant="destructive" disabled={busy} onClick={go}>{t.confirmWithdraw}</Button><Button size="sm" variant="ghost" disabled={busy} onClick={() => setAsk(false)}>{t.cancel}</Button></>}
      {err ? <span role="alert" className="basis-full text-[12px] text-danger-fg">{err}</span> : null}
    </div>
  );
}

function QuotePdf({ token, lang, quoteId, title }: { token: string; lang: Lang; quoteId: string; title: string | null }) {
  const t = COPY[lang];
  const [busy, setBusy] = useState<Lang | null>(null);
  const [err, setErr] = useState<boolean | 'held'>(false);
  const open = async (l: Lang) => { setBusy(l); setErr(false); const ok = await openPdf(() => qr.quotePdf(token, quoteId, l)); setBusy(null); if (ok !== true) setErr(ok === 'held' ? 'held' : true); };
  return (
    <div className="mt-2 flex flex-wrap items-center gap-2 text-[12.5px]">
      <span className="text-muted-foreground">{title ? `${title} · ` : ''}{t.pdf}</span>
      <Button size="sm" variant="ghost" disabled={!!busy} onClick={() => open('en')} lang="en">{busy === 'en' ? t.preparing : t.pdfEn}</Button>
      {err ? <span role="alert" className="basis-full text-[12px] text-danger-fg">{t.pdfFailed}</span> : null}
    </div>
  );
}

export function QuotationsTab({ token, lang, focus = null, onFocused, openInquiry }: { token: string; lang: Lang; focus?: string | null; onFocused?: () => void; openInquiry: (id: string) => void }) {
  const t = COPY[lang];
  const [list, setList] = useState<InquiryListItem[] | null>(null);
  const [err, setErr] = useState('');
  const [open, setOpen] = useState<string | null>(null);
  const reduce = useReducedMotion();
  const alive = useRef(true);
  const load = useCallback(() => qr.inquiries(token).then((j) => { if (!alive.current) return; if (failed(j)) setErr(srvMsg(lang, j, t.err)); else setList(j.inquiries); }), [token, lang, t.err]);
  useEffect(() => { alive.current = true; load(); return () => { alive.current = false; }; }, [load]);
  // A HOLD THAT ARRIVES AFTER THE LIST IS STILL SHOWN (10 Nov 2026, supplier_full_walk on production, mobile). An uploaded
  // quotation is a draft at once (15:19:13Z) and the sales engineer's hold opens when the review finishes (15:19:34Z,
  // 21 s later). The list was read once, so the card said "Held — not sent yet" with no "Fill in the missing details":
  // the one way to release the quote did not appear until the supplier reloaded. While a live draft has no hold yet, the
  // list is read again every 5 s, at most 24 times (2 minutes) per visit; a hold, a send or a withdrawal ends it.
  const recheck = useRef(0);
  useEffect(() => {
    if (!list || recheck.current >= 24) return;
    const waiting = list.some((i) => !i.revealed && !i.concluded && i.quotes.some((q) => q.status === 'draft' && !q.on_hold));
    if (!waiting) return;
    const id = setTimeout(() => { recheck.current += 1; load(); }, 5000);
    return () => clearTimeout(id);
  }, [list, load]);
  useEffect(() => {
    if (!focus || !list) return;
    setOpen(focus);
    // reduce ? 'auto' : 'smooth' — the same gate every other scrollIntoView in the portal uses
    // (CustomerPortal, NewRequest). A supplier who asked the OS for reduced motion was still given a
    // smooth-scrolled page here (a11y review, 18 Sep 2026).
    requestAnimationFrame(() => document.getElementById('qd-qt-' + focus)?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }));
    onFocused?.();
  }, [focus, list, onFocused, reduce]);

  if (err) return <Card role="alert" className="qd-panel p-5 text-[13px]">{err}</Card>;
  if (!list) return <Card className="qd-panel p-5 text-[13px] text-muted-foreground" aria-busy="true">{t.loading}</Card>;
  if (!list.length) return <Card className="qd-panel p-5"><h2 className="text-[15.5px] font-bold text-foreground">{t.empty}</h2><p className="mt-1 max-w-[68ch] text-[13px] leading-relaxed text-muted-foreground">{t.emptySub}</p></Card>;
  return (
    <section aria-labelledby="qd-qt-h">
      <div className="mb-3">
        <h2 id="qd-qt-h" className="text-[15.5px] font-bold tracking-[-.018em] text-foreground">{t.title}</h2>
        <p className="mt-0.5 max-w-[68ch] text-[13px] text-muted-foreground">{t.sub}</p>
      </div>
      <ul className="flex flex-col gap-2.5">
        {list.map((i) => {
          const on = open === i.id;
          const st = i.review ? REVIEW_STATE[i.review.state] : null;
          return (
            <li key={i.id} id={'qd-qt-' + i.id} className={cn('qd-panel overflow-hidden px-4 py-3.5 sm:px-5', on && 'border-primary/40')}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                {/* PHONE STACK (review of 3 Dec 2026, S3/S5): side by side at 390 px the job number broke into
                    three lines and the amount into two. Below sm the job number sits above the trade line. */}
                <div className="flex min-w-0 flex-col gap-1.5 sm:flex-row sm:items-start sm:gap-4">
                  <span>
                    <span className="block font-mono text-[10.5px] uppercase text-muted-foreground">{t.job}</span>
                    <span className="block whitespace-nowrap font-mono text-[14px] font-semibold tabular-nums text-primary"><Ltr>{i.job_no}</Ltr></span>
                  </span>
                  <span className="min-w-0">
                    <span className="block break-words text-[14.5px] font-semibold text-foreground">{categoryLabel(i.category || '', lang) || '—'} <span className="font-normal text-muted-foreground">· {emirateLabel(lang, i.emirate || '')}</span></span>
                    <span className="mt-1 flex flex-wrap gap-1.5">
                      {st ? <Badge variant={st.tone}>{lang === 'ar' ? st.ar : st.en}</Badge> : null}
                      {i.quotes.map((q) => (
                        <span key={q.id} className="inline-flex items-center gap-1.5 rounded-chip border border-(--line2) px-2 py-0.5 text-[11.5px] text-foreground">
                          {i.quotes.length > 1 ? t.option(q.option_no) + ' · ' : ''}<span className="whitespace-nowrap font-mono tabular-nums"><Ltr>{quotedAmount(lang, q)}</Ltr></span>
                          <span className="text-muted-foreground">· {t.qst[q.status] || q.status}</span>
                        </span>
                      ))}
                      {!st && !i.quotes.length ? <span className="text-[12px] text-muted-foreground">{t.notStarted}</span> : null}
                    </span>
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="ghost" onClick={() => openInquiry(i.id)}>{t.inquiry}</Button>
                  <Button size="sm" variant={on ? 'outline' : 'default'} aria-expanded={on} aria-controls={'qd-qt-c-' + i.id} onClick={() => setOpen(on ? null : i.id)}>{on ? t.close : t.open}</Button>
                </div>
              </div>
              {i.quotes.map((q) => <QuotePdf key={'pdf-' + q.id} token={token} lang={lang} quoteId={q.id} title={i.quotes.length > 1 ? t.option(q.option_no) : null} />)}
              {!i.revealed && !i.concluded ? i.quotes.filter((q) => q.status === 'draft' || q.status === 'submitted').map((q) => (
                <Withdraw key={'wd-' + q.id} token={token} lang={lang} quoteId={q.id} title={i.quotes.length > 1 ? t.option(q.option_no) : null} onDone={load} />
              )) : null}
              {i.quotes.filter((q) => q.loss_feedback?.length).map((q) => (
                <div key={'lf-' + q.id} lang="en" dir="ltr" className="mt-2 rounded-chip border border-[var(--line2)] px-3 py-2 text-[12.5px]">
                  <p className="font-semibold text-foreground">{t.lost(i.quotes.length > 1 ? `Option ${q.option_no}` : t.thisQuote)}</p>
                  <ul className="mt-1 list-disc ps-4 text-muted-foreground">{(q.loss_feedback || []).map((r) => <li key={r.code}>{r.text}</li>)}</ul>
                </div>
              ))}
              {i.quotes.filter((q) => q.on_hold).map((q) => (
                <SpecHoldPanel key={q.id} quoteId={q.id} lang={lang} token={token} onChanged={load} onResubmit={() => setOpen(i.id)} title={i.quotes.length > 1 ? t.option(q.option_no) : null} />
              ))}
              {on ? <div id={'qd-qt-c-' + i.id}><QuoteReviewChat token={token} lang={lang} inquiryId={i.id} onChanged={load} /></div> : null}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
