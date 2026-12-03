import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/routing';
import { SectionHeader } from '@/components/SectionHeader';

// The six rules every job goes through, set as a plain ruled list: the words are the proof, so
// nothing is drawn around them. Anchor #why is kept: the header's "Why anonymous" links to /#why.
type Rule = { title: string; body: string };

export function Rules() {
  const t = useTranslations('engine');
  const tv = useTranslations('verify');
  const rules = t.raw('cells') as Rule[];
  return (
    <section id="why" className="container-x scroll-mt-20 py-beat-s md:py-beat">
      <SectionHeader
        eyebrow={t('eyebrow')}
        title={t('title')}
        sub={t('sub')}
        aside={
          <Link href="/how-we-verify" className="text-small font-semibold text-paper underline-offset-4 hover:underline">
            {tv('eyebrow')} <span aria-hidden className="inline-block rtl:rotate-180">&rarr;</span>
          </Link>
        }
      />
      <ul className="reveal mt-12 grid border-t border-(--line2) md:grid-cols-2 md:gap-x-16">
        {rules.map((rule) => (
          <li key={rule.title} className="border-b border-(--line) py-7">
            <h3 className="font-head text-[clamp(18px,1.7vw,21px)] font-semibold tracking-[-0.02em] text-paper rtl:tracking-normal">
              {rule.title}
            </h3>
            <p className="mt-2 max-w-[52ch] text-pretty text-[16px] leading-relaxed text-muted">{rule.body}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
