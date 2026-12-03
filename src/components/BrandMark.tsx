type BrandMarkProps = {
  className?: string;
  title?: string;
};

/**
 * QuotesDone brand mark: a check mark inside an open ring, with a clear gap where the check
 * leaves the ring, in one colour (option A, the founder's pick of 3 Dec 2026).
 * Founder's instruction of 3 Dec 2026: the teal ring and gold check "feels off"; every product
 * shares MubinFlow's two colours (ink #10151c, paper #f4f6f8). The mark takes the text colour of
 * its surroundings. It sits in the same part of the 800 viewBox as the mark it replaces, so the
 * header and footer scale rules still fit. Decorative by default (aria-hidden); pass a `title` to expose a label.
 */
export function BrandMark({ className, title }: BrandMarkProps) {
  return (
    <svg
      viewBox="0 0 800 800"
      className={className}
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      focusable="false"
    >
      {title ? <title>{title}</title> : null}
      {/* One colour, drawn in the text colour around it: paper on ink, ink on paper. */}
      <path d="M533.9 414.9 A113.4 113.4 0 1 1 495.1 323.4" fill="none" stroke="currentColor" strokeWidth="44" />
      <path
        d="M384 409 L429 462 L583 304"
        fill="none"
        stroke="currentColor"
        strokeWidth="44"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
