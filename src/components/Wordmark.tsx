/**
 * The QuotesDone logo: the full word, "Quotes" bold and "Done" light, in the heading typeface.
 * Founder, 3 Dec 2026: the full word is the logo everywhere, small squares included; there is no
 * symbol and no single-letter form. One colour: it takes the text colour around it. The word is
 * never translated or mirrored, so it is set left to right in Arabic too.
 */
export function Wordmark({ className = '' }: { className?: string }) {
  return (
    <span dir="ltr" className={`font-head font-bold tracking-tight ${className}`}>
      Quotes<span className="font-light">Done</span>
    </span>
  );
}
