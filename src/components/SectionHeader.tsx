import '@/components/home/sealed.module.css';

/**
 * The homepage section intro: a plain label (no numbering: the sections are not a sequence), one
 * large h2, an optional sub. Start-aligned by default, centred for the closing sections.
 */
export function SectionHeader({
  eyebrow,
  title,
  sub,
  align = 'start',
  aside,
}: {
  eyebrow: string;
  title: React.ReactNode;
  sub?: string;
  align?: 'center' | 'start';
  aside?: React.ReactNode;
}) {
  const centered = align === 'center';
  return (
    <div
      className={`reveal flex flex-col gap-6 ${
        centered ? 'mx-auto max-w-[68ch] items-center text-center' : 'md:flex-row md:items-end md:justify-between'
      }`}
    >
      <div className={centered ? 'flex flex-col items-center' : 'max-w-[760px]'}>
        <p className="text-[14px] font-semibold text-faint">{eyebrow}</p>
        <h2 className={`text-h2 mt-3 text-balance font-head font-semibold text-paper`}>{title}</h2>
        {sub ? <p className="mt-5 max-w-[58ch] text-pretty text-[clamp(15.5px,1.6vw,18px)] leading-relaxed text-muted">{sub}</p> : null}
      </div>
      {aside ? <div className="shrink-0">{aside}</div> : null}
    </div>
  );
}
