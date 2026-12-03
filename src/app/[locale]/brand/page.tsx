import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { setRequestLocale } from 'next-intl/server';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { Wordmark } from '@/components/Wordmark';
import { Kicker } from '@/components/ui/sealed';
import { SWATCHES } from '@/lib/brandTokens';

// The brand page: the logo, the colours, the typeface and the usage rules, in plain words. Not for
// search engines, not in the sitemap.
export function generateStaticParams() {
  return [{ locale: 'en' }, { locale: 'ar' }];
}
export const metadata: Metadata = {
  title: 'QuotesDone · Brand',
  robots: { index: false, follow: false, nocache: true },
};

const COVER = { en: 'QuotesDone brand', ar: 'هوية QuotesDone' };

const RULES = [
  'Paper is the ground of every page. Ink is the text.',
  'Ink as a ground is for product moments only, such as the sample job.',
  'Status colours mark status and nothing else.',
  'The logo is the word alone: Quotes in bold, Done in light. No symbol, no icon.',
  'Keep clear space around the logo at least the height of the letter Q.',
  'No phone numbers are shown on the site.',
];

function Section({ title, children, id }: { title: string; children: ReactNode; id: string }) {
  return (
    <section id={id} className="border-t border-line py-beat-s md:py-beat">
      <div className="container-x">
        <div className="grid gap-10 lg:grid-cols-[240px_1fr]">
          <h2 className="font-head text-display-sm text-paper lg:sticky lg:top-28 lg:self-start">{title}</h2>
          <div className="min-w-0">{children}</div>
        </div>
      </div>
    </section>
  );
}

export default async function BrandPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const lang = locale === 'ar' ? 'ar' : 'en';

  return (
    <>
      <SiteHeader />
      <main id="main">
        <section>
          <div className="container-x py-24 md:py-32">
            <Kicker>{COVER[lang]}</Kicker>
            <h1 className="mt-8 text-paper" dir="ltr"><Wordmark className="text-display-xl" /></h1>
          </div>
        </section>

        {/* the usage text is English on both pages: this page carries no Arabic wording of its own */}
        <div lang="en" dir="ltr">
          <Section id="logo" title="Logo">
            <div className="qd-panel grid min-h-48 place-items-center p-10">
              <Wordmark className="text-display text-paper" />
            </div>
            <p className="mt-4 max-w-[60ch] text-copy text-muted">The logo is the word QuotesDone, set in Montserrat. Quotes is bold and Done is light.</p>
          </Section>

          <Section id="colour" title="Colour">
            <div className="flex flex-col gap-10">
              {SWATCHES.map((g) => (
                <div key={g.group}>
                  <div className="font-mono text-label uppercase tracking-caps text-faint">{g.group}</div>
                  <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
                    {g.items.map((s) => (
                      <div key={s.name} className="qd-panel overflow-hidden">
                        <div className="h-24 border-b border-line" style={{ background: s.hex }} />
                        <div className="flex flex-col gap-1 p-4">
                          <span className="text-small font-medium text-paper">{s.name}</span>
                          <span className="font-mono text-label text-muted">{s.hex.toUpperCase()}</span>
                          <span className="text-label text-faint">{s.role}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </Section>

          <Section id="type" title="Typeface">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="qd-panel p-6 md:p-8">
                <Kicker>Montserrat</Kicker>
                <div className="mt-6 font-head text-display-sm text-paper">Only the best one opened.</div>
                <p className="mt-4 text-copy text-muted">Montserrat is the one typeface for headings and text on the English site.</p>
              </div>
              <div className="qd-panel p-6 md:p-8">
                <Kicker>Readex Pro</Kicker>
                <div className="mt-6 font-head text-display-sm text-paper">Readex Pro</div>
                <p className="mt-4 text-copy text-muted">Readex Pro is the typeface of the Arabic site.</p>
              </div>
            </div>
          </Section>

          <Section id="rules" title="Usage">
            <ul className="qd-panel flex max-w-[70ch] flex-col divide-y divide-(--line)">
              {RULES.map((r) => <li key={r} className="p-5 text-copy text-paper">{r}</li>)}
            </ul>
          </Section>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
