type BrandMarkProps = {
  className?: string;
  title?: string;
};

/**
 * QuotesDone monogram: the capital Q of the wordmark, for small squares where the word cannot be
 * read (portal rails, badges). Founder, 3 Dec 2026: the logo is text only; the ring and check
 * are retired. The full logo is the word "QuotesDone" (Montserrat, "Quotes" bold, "Done" light),
 * set as text where it is used. One colour: it takes the text colour around it.
 * Decorative by default (aria-hidden); pass a `title` to expose a label.
 */
export function BrandMark({ className, title }: BrandMarkProps) {
  return (
    <svg
      viewBox="0 0 100 100"
      className={className}
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      focusable="false"
    >
      {title ? <title>{title}</title> : null}
      <text
        x="50"
        y="52"
        textAnchor="middle"
        dominantBaseline="central"
        fontFamily="var(--font-head)"
        fontWeight="700"
        fontSize="92"
        fill="currentColor"
      >
        Q
      </text>
    </svg>
  );
}
