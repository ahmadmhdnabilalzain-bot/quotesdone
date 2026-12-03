import { setRequestLocale, getTranslations } from 'next-intl/server';
import { buildMeta, howToLd, ldHtml, SITE } from '@/lib/seo';
import { Link } from '@/i18n/routing';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { WorkedCase } from '@/components/WorkedCase';
import { AnonymityFlow } from '@/components/visual/slots';
import { PageHero, CtaPanel } from '@/components/DocFrame';
import { Kicker, LedgerList, SectionHead } from '@/components/ui/sealed';
import { Button } from '@/components/ui/button';

// /how-it-works — the process distilled from the 150-answer FAQ, with the two-way anonymity table
// (website audit "Months" row). The worked-case slot renders only from a real closed deal.
// Founder, 14 Sep 2026: the top three are a technical comparison REPORT; every other quote is still
// listed and can be chosen.
// THE PRODUCT VISUALS ARE GONE (founder instruction 70, 14 Sep 2026: "i dont like the product visuals
// at all. cancel that idea"). The hero mock-up report and the sealed/opened quote pair rendered here
// until 22 Sep 2026; src/components/visual/product.tsx was deleted with them. The page says it in
// words and in the anonymity table instead.
type Step = { title: string; body: string };
type Row = { who: string; before: string; after: string };

const L = {
  en: { stepsKicker: 'The process', maskKicker: 'Anonymity', timeKicker: 'Timing', finalKicker: 'Start' },
  ar: { stepsKicker: 'المراحل', maskKicker: 'السرّية', timeKicker: 'المدد الزمنية', finalKicker: 'ابدأ' },
};

export async function generateMetadata(props: { params: Promise<{ locale: string }> }) {
  const { locale } = await props.params;
  const t = await getTranslations({ locale, namespace: 'howPage' });
  return buildMeta({ locale, path: '/how-it-works', title: t('metaTitle'), description: t('metaDesc') });
}

export default async function Page(props: { params: Promise<{ locale: string }> }) {
  const { locale } = await props.params;
  setRequestLocale(locale);
  const lang = locale === 'ar' ? 'ar' : 'en';
  const x = L[lang];
  const t = await getTranslations({ locale, namespace: 'howPage' });
  const steps = t.raw('steps') as Step[];
  const rows = t.raw('rows') as Row[];
  const time = t.raw('time') as string[];
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={ldHtml(howToLd({ name: t('title'), description: t('metaDesc'),
        url: `${SITE}${lang === 'ar' ? '/ar' : ''}/how-it-works`, steps, locale }))} />
      <SiteHeader />
      <main id="main">
        <PageHero
          kicker={t('kicker')}
          title={t('title')}
          lead={t('sub')}
          actions={<Button asChild size="xl" className="qd-magnet"><Link href="/#brief">{t('finalCta')}</Link></Button>}
        />

        <section className="container-x py-beat-s md:py-beat">
          <SectionHead kicker={x.stepsKicker} title={t('title')} className="sr-only" />
          {/* The steps are a real sequence, so a ledger with display serials, not a grid of boxes. */}
          <LedgerList lg titleAs="h2" className="qd-stagger reveal-stagger" items={steps.map((s) => ({ title: s.title, body: s.body }))} />
        </section>

        <section className="border-y border-line">
          <div className="container-x py-beat-s md:py-beat">
            <SectionHead kicker={x.maskKicker} title={t('maskTitle')} lead={t('maskSub')} />
            <div className="qd-ink mt-10 rounded-frame px-4 py-6">
              <AnonymityFlow locale={lang} />
            </div>
            {/* Below md the three columns do not fit (390 px put "After the reveal" off-canvas, and the
                Arabic cells were clipped at the card edge), so each row stacks: who, then each column
                under its own label. The table returns at md, where the 640 px it needs is there. */}
            <dl className="qd-frame mt-10 divide-y divide-line md:hidden">
              {rows.map((r) => (
                <div key={r.who} className="px-5 py-5">
                  <dt className="font-head text-[15px] font-semibold text-paper">{r.who}</dt>
                  <dd className="mt-4">
                    <p className="font-mono text-label uppercase tracking-caps text-teal-light">{t('before')}</p>
                    <p className="mt-1.5 text-body text-muted">
                      <span className="me-2 inline-block align-middle redact redact-bar h-2! w-8!" aria-hidden />{r.before}
                    </p>
                  </dd>
                  <dd className="mt-4">
                    <p className="font-mono text-label uppercase tracking-caps text-gold-light">{t('after')}</p>
                    <p className="mt-1.5 text-body text-paper/90">{r.after}</p>
                  </dd>
                </div>
              ))}
            </dl>
            <div className="qd-frame mt-10 hidden overflow-x-auto md:block">
              <table className="w-full min-w-[640px] border-collapse text-start text-body">
                <thead>
                  <tr className="border-b border-line2 bg-surf-hi">
                    <th scope="col" className="w-[22%] px-5 py-4" />
                    <th scope="col" className="px-5 py-4 text-start font-mono text-label uppercase tracking-caps text-teal-light">{t('before')}</th>
                    <th scope="col" className="px-5 py-4 text-start font-mono text-label uppercase tracking-caps text-gold-light">{t('after')}</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.who} className="border-t border-line">
                      <th scope="row" className="px-5 py-5 text-start font-head text-[15px] font-semibold text-paper">{r.who}</th>
                      <td className="px-5 py-5 text-muted">
                        <span className="me-2 inline-block align-middle redact redact-bar h-2! w-8!" aria-hidden />{r.before}
                      </td>
                      <td className="px-5 py-5 text-paper/90">{r.after}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        <section className="container-x py-beat-s md:py-beat">
          <div className="grid gap-10 lg:grid-cols-[320px_1fr]">
            <div><Kicker>{x.timeKicker}</Kicker><h2 className="mt-5 font-head text-h2 text-paper">{t('timeTitle')}</h2></div>
            {/* a measured ruler, not three boxes: the ticks run along the rule the days sit under */}
            <ol className="qd-ticks grid border-t border-line2 md:grid-cols-3">
              {time.map((line) => (
                <li key={line} className="relative border-b border-line pb-7 pt-9 md:border-b-0 md:pe-8 md:not-first:border-s md:not-first:ps-8">
                  <p className="text-copy text-paper">{line}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <WorkedCase />

        <CtaPanel kicker={x.finalKicker} title={t('finalTitle')}>
          <Button asChild size="xl" className="qd-magnet"><Link href="/#brief">{t('finalCta')}</Link></Button>
        </CtaPanel>
      </main>
      <SiteFooter />
    </>
  );
}
