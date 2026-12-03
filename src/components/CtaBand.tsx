import { useTranslations } from 'next-intl';
import { HeroCtas } from '@/components/HeroCtas';
import { MeasuredMedian } from '@/components/Counters';

// ONE TIMELINE. The sub states the FAQ's operational figure (3–5 working days) and the measured
// median appears only when the counters endpoint has one (website audit §1 finding 27).
// Set on ink by the page (the closing ask is a product moment); no decoration around the words.
export function CtaBand() {
  const t = useTranslations();
  return (
    <section className="container-x py-beat-s text-center md:py-beat">
      <div className="reveal">
        <h2 className="text-h2 mx-auto max-w-[18ch] text-balance font-head font-semibold text-paper">{t('cta.title')}</h2>
        <p className="mx-auto mt-6 max-w-[56ch] text-pretty text-[clamp(16px,1.6vw,18px)] leading-relaxed text-muted">{t('cta.sub')}</p>
        <MeasuredMedian template={t.raw('cta.median') as string} />
        <div className="mt-10">
          <HeroCtas
            align="center"
            labels={{ getQuotes: t('hero.ctaPrimary'), joinSupplier: t('cta.supplier'), myPortal: t('hero.myPortal'), supplierPortal: t('hero.supplierPortal') }}
          />
        </div>
      </div>
    </section>
  );
}
