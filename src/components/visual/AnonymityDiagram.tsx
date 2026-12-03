// The two-way anonymity diagram as pure markup: no hooks, no client JS, so the poster can draw it.
// AnonymityFlow (the live scene) animates it through three phases; the poster in ./posters draws
// phase 2, the reveal, still. Until 3 Dec 2026 the poster was a generic sealed sheet sized only by
// its parent, and the /how-it-works parent had no height, so under reduced motion (where the scene
// never mounts) and before the scene mounted the visitor saw an empty 50 px ink bar. The SVG's
// 600x300 viewBox now reserves the height from the first server paint.
import type { Ref } from 'react';
import type { Locale } from './gate';

export const ANONYMITY_TEXT = {
  en: { customer: 'Customer', platform: 'QuotesDone', supplier: 'Supplier', hidden: 'identity hidden', revealed: 'name · licence · contact', steps: ['Brief goes out, you stay anonymous', 'Quotes come back, suppliers stay anonymous', 'You reveal one — 3% — both sides see each other'],
    alt: 'Diagram: the customer’s brief passes through QuotesDone to several suppliers without the customer’s identity. Quotes return through QuotesDone without the suppliers’ identities. Only when the customer pays the 3% reveal fee for one quote do that customer and that supplier see each other.' },
  ar: { customer: 'العميل', platform: 'QuotesDone', supplier: 'المورّد', hidden: 'الهوية مخفية', revealed: 'الاسم · الرخصة · التواصل', steps: ['يُرسل الطلب وتبقى هويتك مخفية', 'تعود العروض وتبقى هوية المورّدين مخفية', 'تكشف عرضًا واحدًا مقابل 3%، فيتعرّف الطرفان أحدهما على الآخر'],
    alt: 'مخطط: يمرّ طلب العميل عبر QuotesDone إلى عدة مورّدين دون هوية العميل، وتعود العروض عبر QuotesDone دون هوية المورّدين. ولا يتعرّف العميل والمورّد أحدهما على الآخر إلا بعد دفع رسوم الكشف البالغة 3% لعرض واحد.' },
};

const VW = 600;
const SUP_Y = [70, 150, 230];
const CHOSEN = 1;

/** One frame of the diagram. `still` drops the moving packets. In Arabic the diagram mirrors. */
export function AnonymityDiagram({ locale, phase, still, svgRef }: { locale: Locale; phase: number; still: boolean; svgRef?: Ref<SVGSVGElement> }) {
  const t = ANONYMITY_TEXT[locale];
  const rtl = locale === 'ar';
  const X = (x: number) => (rtl ? VW - x : x);
  const custPath = `M${X(118)} 150 C${X(190)} 150 ${X(200)} 150 ${X(262)} 150`;
  const supPath = (y: number) => `M${X(338)} 150 C${X(400)} 150 ${X(410)} ${y} ${X(468)} ${y}`;
  const revealed = phase === 2;
  const gold = (on: boolean) => (on ? '#dfe4ea' : 'rgba(244,246,248,.35)');

  const Packet = ({ d, reverse, delay = 0 }: { d: string; reverse?: boolean; delay?: number }) =>
    still ? null : (
      <circle r="3.4" fill={reverse ? '#dfe4ea' : '#ffffff'}>
        <animateMotion dur="1.4s" begin={`${delay}s`} repeatCount="2" path={d} keyPoints={reverse ? '1;0' : '0;1'} keyTimes="0;1" calcMode="spline" keySplines=".16 1 .3 1" />
      </circle>
    );

  const Label = ({ x, y, title, open }: { x: number; y: number; title: string; open: boolean }) => (
    <g>
      <text x={x} y={y} textAnchor="middle" fill="#f4f6f8" fontSize={rtl ? 13 : 12} fontWeight={600} fontFamily="var(--font-head), system-ui">{title}</text>
      <text x={x} y={y + 16} textAnchor="middle" fill={open ? '#dfe4ea' : '#aab2bc'} fontSize="9.5" fontFamily="var(--font-body), system-ui">{open ? t.revealed : t.hidden}</text>
      <rect x={x - 42} y={y + 7} width="84" height="12" rx="1" fill="#262e3a" style={{ transformBox: 'fill-box', transformOrigin: rtl ? 'right center' : 'left center', transform: open ? 'scaleX(0)' : 'scaleX(1)', transition: 'transform .7s cubic-bezier(.16,1,.3,1)' }} />
    </g>
  );

  return (
    <svg ref={svgRef} key={phase} viewBox={`0 0 ${VW} 300`} className="mx-auto block aspect-2/1 h-auto w-full max-w-[760px]" aria-hidden>
      <path d={custPath} fill="none" stroke={gold(revealed)} strokeWidth="1.4" style={{ transition: 'stroke .6s' }} />
      {SUP_Y.map((y, i) => (
        <path key={y} d={supPath(y)} fill="none" stroke={gold(revealed && i === CHOSEN)} strokeWidth={revealed && i === CHOSEN ? 1.8 : 1.2} strokeDasharray={revealed && i !== CHOSEN ? '3 4' : undefined} style={{ transition: 'stroke .6s' }} />
      ))}

      {/* customer */}
      <circle cx={X(80)} cy="150" r="36" fill="#171d26" stroke={gold(revealed)} />
      <circle cx={X(80)} cy="141" r="8" fill="none" stroke="#ffffff" strokeOpacity=".7" />
      <path d={`M${X(80) - 14} 166a14 11 0 0 1 28 0`} fill="none" stroke="#ffffff" strokeOpacity=".7" />
      <Label x={X(80)} y={212} title={t.customer} open={revealed} />

      {/* platform */}
      <path d={`M${X(300)} 104 l40 23 v46 l-40 23 l-40 -23 v-46 z`} fill="#171d26" stroke="#f4f6f8" strokeWidth="1.4" />
      <path d={`M${X(288)} 150 h24 M${X(300)} 138 v24`} stroke="#ffffff" strokeOpacity=".5" />
      <text x={X(300)} y="224" textAnchor="middle" fill="#ffffff" fontSize="11" fontWeight={600} fontFamily="var(--font-head), system-ui">{t.platform}</text>

      {/* suppliers */}
      {SUP_Y.map((y, i) => {
        const open = revealed && i === CHOSEN;
        return (
          <g key={y} opacity={revealed && !open ? 0.45 : 1} style={{ transition: 'opacity .6s' }}>
            <rect x={X(rtl ? 540 : 468)} y={y - 20} width="72" height="40" rx="8" fill="#171d26" stroke={gold(open)} />
            <text x={X(504)} y={y + 4} textAnchor="middle" fill="#f4f6f8" fontSize="11" fontFamily="var(--font-head), system-ui">{t.supplier} {'ABC'[i]}</text>
            <rect x={X(504) - 26} y={y + 8} width="52" height="6" rx="1" fill="#262e3a" style={{ transformBox: 'fill-box', transformOrigin: 'center', transform: open ? 'scaleX(0)' : 'scaleX(1)', transition: 'transform .7s cubic-bezier(.16,1,.3,1)' }} />
          </g>
        );
      })}

      {phase === 0 && (
        <>
          <Packet d={custPath} />
          {SUP_Y.map((y, i) => <Packet key={y} d={supPath(y)} delay={0.6 + i * 0.12} />)}
        </>
      )}
      {phase === 1 && (
        <>
          {SUP_Y.map((y, i) => <Packet key={y} d={supPath(y)} reverse delay={i * 0.15} />)}
          <Packet d={custPath} reverse delay={0.7} />
        </>
      )}

      {revealed && (
        <g>
          <rect x={X(300) - 34} y="72" width="68" height="20" rx="10" fill="#dfe4ea" />
          <text x={X(300)} y="86" textAnchor="middle" fill="#10151c" fontSize="10" fontWeight={700} fontFamily="var(--font-mono), monospace">{rtl ? 'الكشف · 3%' : 'Reveal · 3%'}</text>
        </g>
      )}
    </svg>
  );
}

/** The caption under the diagram and its text alternative. */
export function AnonymityCaption({ locale, phase }: { locale: Locale; phase: number }) {
  const t = ANONYMITY_TEXT[locale];
  return (
    <>
      <p className="mt-2 text-center text-small text-muted" dir={locale === 'ar' ? 'rtl' : 'ltr'} aria-live="off">{t.steps[phase]}</p>
      <p className="sr-only">{t.alt}</p>
    </>
  );
}
