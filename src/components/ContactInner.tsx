'use client';
import { useEffect } from 'react';
import { useLocale } from 'next-intl';
import mk from '@/content/marketing.json';
// See supaEnv: the contact form posted to whatever this inline fallback resolved to, which on an
// unconfigured preview deployment was production.
import { SUPA_ANON as ANON, fnUrl } from '@/lib/supaEnv';
import { arDoc } from '@/lib/arabicDoc';
import { CompanyIdentity } from '@/components/CompanyIdentity';
import { PageHero, splitHero } from '@/components/DocFrame';
export function ContactInner() {
  const locale = useLocale();
  const entry = (mk as any).contact; const d = entry[locale] || entry.en;
  const html = arDoc(d.html as string, locale); // styles: globals.css §9 (.mk)
  useEffect(() => {
    const F = document.getElementById('cform') as HTMLFormElement | null;
    const Mg = document.getElementById('cmsg') as HTMLElement | null;
    if (!F) return;
    // Mirrors CONTACT_MESSAGE_MAX in supabase/functions/_shared/contact_limits.ts (the server enforces it).
    // A visible counter, so the cap is never a silent cut: the visitor sees it before reaching it.
    const MAX = 4000;
    const Ta = F.querySelector<HTMLTextAreaElement>('textarea[name="message"]');
    let Ct: HTMLElement | null = null;
    const count = () => { if (Ta && Ct) { const n = [...Ta.value].length; Ct.textContent = n + ' / ' + MAX; Ct.style.color = n >= MAX ? 'hsl(var(--danger-fg))' : 'var(--muted)'; } };
    if (Ta) {
      Ta.maxLength = MAX;
      Ct = Object.assign(document.createElement('div'), { id: 'cmsg-count' });
      Ct.setAttribute('aria-live', 'polite'); Ct.style.fontSize = '12px'; Ct.style.textAlign = 'end'; Ct.style.marginTop = '4px';
      Ta.setAttribute('aria-describedby', 'cmsg-count'); Ta.after(Ct); count(); Ta.addEventListener('input', count);
    }
    // The form's markup comes from marketing.json, so the busy state is applied imperatively here.
    // It follows the same rules as ui/busy.tsx: the submit is locked from the first millisecond
    // (this form had NO guard at all — a second press filed a second ticket), the ring appears
    // only after 150ms, and a failure resolves it into the error message below.
    const Sub = F.querySelector<HTMLButtonElement | HTMLInputElement>('[type="submit"]');
    // The markup ships the button disabled, so a browser without JavaScript cannot post the form (it would put the visitor's details
    // in the address bar and send nothing). Running this effect is the proof that scripts work: enable it.
    if (Sub) Sub.disabled = false;
    let sending = false; let showTimer: ReturnType<typeof setTimeout>;
    const setBusy = (on: boolean) => {
      sending = on;
      clearTimeout(showTimer);
      if (Sub) Sub.disabled = on;
      F.setAttribute('aria-busy', on ? 'true' : 'false');
      if (on) showTimer = setTimeout(() => { if (Mg && sending) Mg.prepend(Object.assign(document.createElement('span'), { className: 'qd-spin me-2' })); }, 150);
    };
    const onsub = async (e: Event) => {
      e.preventDefault();
      if (sending) return;
      setBusy(true);
      if (Mg) { Mg.style.color = 'var(--muted)'; Mg.textContent = locale === 'ar' ? 'جارٍ الإرسال…' : 'Sending…'; }
      const data: any = {}; new FormData(F).forEach((v, k) => { data[k] = v; });
      // A checkbox posts as the string 'on'; the function accepts only the boolean true.
      data.consent = data.consent === 'on';
      try {
        const r = await fetch(fnUrl('contact_submit'), { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: ANON, Authorization: 'Bearer ' + ANON }, body: JSON.stringify(data) });
        const j = await r.json().catch(() => ({} as any));
        const ar = locale === 'ar';
        if (r.ok && j && j.ok !== false) {
          if (Mg) {
            Mg.style.color = 'var(--paper)';
            if (j.ticket) {
              // A complaint: show the ticket number and the way to watch it (built with DOM nodes, not html).
              Mg.textContent = ar ? 'تم استلام شكواك. رقم التذكرة: ' : 'Complaint received. Ticket number: ';
              const b = document.createElement('bdi'); b.dir = 'ltr'; b.textContent = String(j.ticket); Mg.append(b);
              Mg.append(ar ? ' — نؤكّد الاستلام خلال يومَي عمل، ونوافيكم بالرد خلال 10 أيام عمل. ' : ' — we acknowledge within 2 working days and respond within 10 working days. ');
              const a = document.createElement('a'); a.href = (ar ? '/ar' : '') + '/complaints/status?t=' + encodeURIComponent(String(j.ticket));
              a.textContent = ar ? 'تابع حالة الشكوى' : 'Track its status'; a.style.textDecoration = 'underline'; Mg.append(a);
            } else Mg.textContent = ar ? 'شكرًا — سنتواصل معك قريبًا.' : 'Thanks — we will be in touch shortly.';
          }
          F.reset(); count();
        }
        else { if (Mg) { Mg.style.color = 'hsl(var(--danger-fg))'; Mg.textContent = ar ? ((j && j.error_ar) || 'تعذّر الإرسال. يُرجى مراسلتنا على info@quotesdone.com.') : ((j && j.error) || 'Could not send. Please email info@quotesdone.com.'); } }
      } catch (_e) { if (Mg) { Mg.style.color = 'hsl(var(--danger-fg))'; Mg.textContent = locale === 'ar' ? 'تعذّر الإرسال. يُرجى مراسلتنا على info@quotesdone.com.' : 'Could not send. Please email info@quotesdone.com.'; } }
      finally { setBusy(false); }
    };
    F.addEventListener('submit', onsub);
    return () => { clearTimeout(showTimer); F.removeEventListener('submit', onsub); Ta?.removeEventListener('input', count); Ct?.remove(); };
  }, [locale]);
  const hero = splitHero(html);
  return (
    <>
      <main id="main" dir={locale === 'ar' ? 'rtl' : 'ltr'}>
        <PageHero
          kicker={hero.kicker ? <span className="[&_a]:text-inherit [&_a:hover]:text-paper" dangerouslySetInnerHTML={{ __html: hero.kicker }} /> : undefined}
          title={<span dangerouslySetInnerHTML={{ __html: hero.title ?? d.title }} />}
          lead={hero.lead ? <span dangerouslySetInnerHTML={{ __html: hero.lead }} /> : undefined}
        />
        {/* ONE GRID: the form card (CMS html, keeps its ids; .mk styles it) and "Who you are dealing with"
            side by side, tops aligned (review 3 Dec 2026: the form sat in a ~316 px column with half the
            row empty and the identity card on a different grid below). The CMS .wrap/.steps box model is
            neutralised here so this grid alone sets the widths. */}
        <div className="container-x grid gap-6 pb-beat-s pt-6 md:pt-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-start lg:gap-8">
          <div className="mk mk-contact min-w-0 [&_.step]:m-0! [&_.step]:min-w-0! [&_.step]:p-7! [&_.steps]:block! [&_.steps]:p-0! [&_.wrap]:max-w-none! [&_.wrap]:px-0!" dangerouslySetInnerHTML={{ __html: hero.rest }} />
          <div className="min-w-0 [&>section]:m-0! [&>section]:max-w-none! [&>section]:p-7!"><CompanyIdentity locale={locale} /></div>
        </div>
      </main>
    </>
  );
}
