import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/routing';
import { ScrollProgress } from '@/components/motion/ScrollProgress';
import { PointerLight } from '@/components/ui/pointer-light';
import { AudienceNav, PortalRow, type NavService } from './AudienceNav';

/**
 * The Sealed header: a translucent sealed bar (navy glass over the grain, a teal specular hairline
 * along its foot, the scroll progress on that hairline). Strings resolve here on the server; the
 * audience-specific slot and the Services mega-menu live in AudienceNav (client).
 * The mega-menu reads the SAME taxonomy as the homepage Categories grid (messages cats.items), so the
 * header and the grid can never list different services.
 */
export function SiteHeader({ light = false }: { light?: boolean } = {}) {
  const t = useTranslations('nav');
  const c = useTranslations('cats');
  const labels = {
    how: t('how'), why: t('why'), blog: t('blog'), suppliers: t('suppliers'),
    services: t('services'), categories: t('categories'),
    login: t('login'), getQuotes: t('getQuotes'), menu: t('menu'), closeMenu: t('closeMenu'),
    myPortal: t('myPortal'), supplierPortal: t('supplierPortal'),
    servicesLead: c('sub'),
    about: t('about'), allTrades: c('allTrades'), guides: c('guides'),
  };
  const services = (c.raw('items') as { title: string; slug: string; tags: string | string[] }[]).map<NavService>((s) => ({
    slug: s.slug,
    title: s.title,
    tag: (Array.isArray(s.tags) ? s.tags : String(s.tags ?? '').split('·')).map((x) => x.trim()).filter(Boolean).slice(0, 2).join(' · '),
  }));
  return (
    <header className={`sticky top-0 z-40 ${light ? 'qd-light' : ''}`}>
      <PointerLight />
      {/* The bar is in the page flow, so on a paper page it must be opaque: the body behind it is ink. */}
      <div className={`relative border-b border-line ${light ? 'bg-navy-deep' : 'bg-navy-deep/70 backdrop-blur-xl backdrop-saturate-150 supports-backdrop-filter:bg-navy-deep/55'}`}>
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-noise bg-size-[64px] opacity-[.035]" />
        <div aria-hidden className="pointer-events-none absolute inset-x-0 -bottom-px h-px bg-[linear-gradient(90deg,transparent,rgba(244,246,248,.35)_30%,rgba(244,246,248,.35)_70%,transparent)]" />
        <ScrollProgress />
        <div className="container-x relative flex h-[68px] items-center gap-2 sm:gap-4 lg:gap-8">
          <Link
            href="/"
            aria-label="QuotesDone"
            className="group flex min-h-11 shrink-0 items-center gap-2.5 whitespace-nowrap font-head text-[18px] font-semibold tracking-tight text-paper sm:text-[19px]"
          >
            {/* The logo is the word alone (founder, 3 Dec 2026): "Quotes" bold, "Done" light. */}
            <span className="font-bold">Quotes<span className="font-light">Done</span></span>
          </Link>
          <AudienceNav labels={labels} services={services} />
        </div>
        <PortalRow customer={labels.login} supplier={labels.suppliers} />
      </div>
    </header>
  );
}
