import { setRequestLocale, getTranslations } from 'next-intl/server';
import { buildMeta } from '@/lib/seo';
import { SiteHeader } from '@/components/SiteHeader';
import { Hero } from '@/components/Hero';
import { Rules } from '@/components/Rules';
import { ProductShowcase } from '@/components/home/ProductShowcase';
import { PriceSection } from '@/components/PriceSection';
import { Categories } from '@/components/Categories';
import { CtaBand } from '@/components/CtaBand';
import { SiteFooter } from '@/components/SiteFooter';

export async function generateMetadata(props: { params: Promise<{ locale: string }> }) {
  const { locale } = await props.params;
  const t = await getTranslations({ locale, namespace: 'meta' });
  return buildMeta({ locale, path: '/', title: t('siteTitle'), description: t('siteDesc') });
}

// The homepage says each thing once, in the order a buyer decides (founder, 3 Dec 2026: the page
// repeated itself and was one long dark tunnel). On paper: the promise with the job box and the three
// steps (hero), the price guide, the trades (#cats). On ink, the product moments: the sample job
// (#how) and the closing ask. The six rules (#why) are a plain list; the two sides and the licence
// check keep their own pages (/supplier, /how-we-verify).
export default async function HomePage(props: { params: Promise<{ locale: string }> }) {
  const { locale } = await props.params;
  setRequestLocale(locale);
  return (
    <>
      <SiteHeader light />
      <main id="main" className="qd-light bg-navy-deep">
        <Hero />
        <div className="qd-ink bg-navy">
          <ProductShowcase />
        </div>
        <Rules />
        <PriceSection />
        <Categories />
        <div className="qd-ink bg-navy">
          <CtaBand />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
