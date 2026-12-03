import { useLocale, useTranslations } from 'next-intl';
import { Link } from '@/i18n/routing';
import { Wordmark } from '@/components/Wordmark';
import { CompanyIdentity } from '@/components/CompanyIdentity';
import { Reveal } from '@/components/motion/reveal';
import C from '@/content/company.json';
import { Ltr } from '@/lib/Ltr';
import { SOCIALS } from '@/lib/socials';

// Sealed footer: the ground drops to navy-deep under a ruled edge (measurement ticks), the lockup
// sits on a key-lit plane, and the columns read as an index — mono caps heads, quiet links that
// light teal. The oversized wordmark at the foot is the brand signing off, not navigation.
export function SiteFooter() {
  const t = useTranslations();
  const locale = useLocale();
  const l = locale === 'ar' ? 'ar' : 'en';
  const col = 'font-mono text-label font-medium uppercase tracking-caps text-faint';
  const link = 'inline-flex min-h-[28px] items-center text-copy text-muted transition-colors duration-base hover:text-teal-light';
  const cols: [string, [string, string][]][] = [
    [t('footer.company'), [['/about', t('footer.about')], ['/contact', t('footer.contact')], ['/faq', t('footer.faq')], ['/services', t('footer.services')], ['/blog/', t('nav.blog')]]],
    [t('footer.legal'), [['/terms', t('footer.terms')], ['/privacy', t('footer.privacy')], ['/cookie-policy', t('footer.cookies')], ['/refund-policy', t('footer.refunds')]]],
    [t('footer.more'), [['/supplier-agreement', t('footer.supplier')], ['/acceptable-use', t('footer.aup')], ['/disclaimer', t('footer.disclaimer')], ['/complaints', t('footer.complaints')], ['/accessibility', t('footer.accessibility')]]],
  ];
  return (
    <footer className="qd-ticks relative mt-beat-s overflow-hidden border-t border-line bg-navy-deep/70 pt-16 md:mt-beat">
      <div className="container-x relative">
        <Reveal className="grid gap-12 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1fr] lg:gap-10">
          <div>
            <Link href="/" aria-label="QuotesDone" className="group inline-flex items-center text-[21px] text-paper">
              <Wordmark />
            </Link>
            <p className="mt-5 max-w-[36ch] text-copy text-muted">{t('footer.tagline')}</p>
            {/* Founder, 14 Sep 2026: "our trade license number and details should show in the footer as
                it adds credibility". Measured before: the licence line existed only in the fine print at
                the very bottom. Facts from the DET licence he supplied (src/content/company.json). */}
            <dl className="mt-6 max-w-[40ch] rounded-panel border border-line2 bg-surf/50 px-4 py-3.5 shadow-key">
              <dt className="font-mono text-label uppercase tracking-caps text-teal-light rtl:font-sans rtl:tracking-normal">{C.licensed_heading[l]}</dt>
              <dd className="mt-2 text-copy text-paper/90">
                <span className="font-semibold">{C.legal_name}</span>
                <span className="block text-muted">{C.licence[l]} <bdi dir="ltr" className="tabular font-mono text-paper">{C.licence_no}</bdi></span>
                <span className="block text-muted">{C.licence_authority[l]} · {C.valid_until[l]} <Ltr className="tabular">{new Date(C.licence_expiry + 'T00:00:00Z').toLocaleDateString(l === 'ar' ? 'ar-AE' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })}</Ltr></span>
                {/* TDRA No Objection Letter for the e-activity, received 14 Sep 2026 (Nol Report.pdf). */}
                <span className="mt-1.5 block text-muted">{C.tdra_nol[l]} <bdi dir="ltr" className="tabular font-mono text-paper">{C.tdra_nol_no}</bdi> · {C.valid_until[l]} <Ltr className="tabular">{new Date(C.tdra_nol_expiry + 'T00:00:00Z').toLocaleDateString(l === 'ar' ? 'ar-AE' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })}</Ltr></span>
                <a href={C.licence_verify.url} target="_blank" rel="noopener noreferrer" className="mt-1.5 inline-flex min-h-[28px] items-center text-copy font-semibold text-teal-light underline-offset-4 hover:underline">{C.licence_verify.label[l]} <span aria-hidden className="ms-1 inline-block rtl:-scale-x-100">↗</span></a>
              </dd>
            </dl>
            <div className="mt-7 flex items-center gap-2" style={{ direction: 'ltr' }}>
              {SOCIALS.map((s) => (
                <a
                  key={s.name}
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={t(`footer.social.${s.key}`)}
                  title={t(`footer.social.${s.key}`)}
                  className="qd-hoverlit qd-magnet grid h-11 w-11 place-items-center rounded-btn border border-line2 bg-surf/60 text-muted shadow-key transition-colors duration-base hover:border-teal hover:text-teal-light"
                >
                  <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true" focusable="false"><path d={s.d} /></svg>
                </a>
              ))}
            </div>
          </div>
          {cols.map(([head, links]) => (
            <nav key={head} aria-label={head}>
              <div className={col}>{head}</div>
              <ul className="mt-4 space-y-1.5">
                {links.map(([href, label]) => <li key={href}><Link className={link} href={href}>{label}</Link></li>)}
              </ul>
            </nav>
          ))}
        </Reveal>
        {/* .qd-chat-clear keeps this last row clear of the fixed chat launcher below sm (ChatWidget:
            54px at bottom 18px = 72px, plus the safe area; globals.css). pb-10 elsewhere. */}
        <div className="qd-chat-clear mt-14 border-t border-line pb-10 pt-6 font-mono text-label leading-relaxed text-faint">
          <CompanyIdentity locale={locale} variant="footer" rights={t('footer.rights')} />
        </div>
      </div>
    </footer>
  );
}
